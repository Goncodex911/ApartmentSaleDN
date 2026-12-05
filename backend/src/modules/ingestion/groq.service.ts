import { outcomeOf, record } from '../health/service-health.js';
import { MIN_ATTEMPT_MS } from '../../utils/fetch-retry.js';
import { AiError } from './gemini-errors.js';
import type { IParsedResult } from './gemini.service.js';

/**
 * Story 29.2: AI DỰ PHÒNG Groq — chỉ chạy khi Gemini lỗi. Dùng chung prompt + bước làm sạch kết quả với Gemini
 * (GeminiService.parseRealEstatePost gọi vào đây). API chuẩn OpenAI, gọi bằng fetch (không thêm package).
 * Hạn mức miễn phí tính RIÊNG từng model (12/2026: ~8K token/phút, 200K token/ngày) → model chính hết lượt thì thử model phụ.
 */
const URL = 'https://api.groq.com/openai/v1/chat/completions';
const PER_CALL_MS = 15_000;
// qwen: nhanh (~1,5s), ít token (~2,9K / tin) — gpt-oss-120b: dự phòng khi qwen hết lượt (~3,5K token / tin)
const DEFAULT_MODELS = ['qwen/qwen3.8-27b', 'openai/gpt-oss-120b'];

export const isGroqConfigured = () => Boolean(process.env.GROQ_API_KEY);

export function groqModels(): string[] {
  const preferred = process.env.GROQ_MODEL?.trim();
  return [...new Set([preferred, ...DEFAULT_MODELS].filter(Boolean) as string[])];
}

/** HTTP lỗi của Groq → AiError (cùng bộ mã với Gemini để giao diện / ngân sách tin nền xử lý chung). */
function groqError(status: number): AiError {
  if (status === 401) return new AiError('AI_CONFIG');
  if (status === 403) return new AiError('AI_REGION');
  if (status === 429 || status >= 500) return new AiError('AI_BUSY');
  return new AiError('AI_ERROR');
}

/**
 * Gửi prompt, trả JSON đã parse (chưa làm sạch). Thử lần lượt từng model; lỗi không thử lại được (key sai / bị chặn) thì dừng ngay.
 * deadlineAt: hạn chót chung với lượt Gemini trước đó (người dùng đang chờ dán tin).
 */
export async function groqParseJson(prompt: string, deadlineAt = Infinity): Promise<any> {
  let lastError = new AiError('AI_ERROR');
  for (const model of groqModels()) {
    const timeLeft = deadlineAt - Date.now();
    if (timeLeft < MIN_ATTEMPT_MS) throw lastError.code === 'AI_ERROR' ? new AiError('AI_TIMEOUT') : lastError;
    try {
      const response = await fetch(URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, temperature: 0.1, response_format: { type: 'json_object' }, messages: [{ role: 'user', content: prompt }] }),
        signal: AbortSignal.timeout(Math.min(PER_CALL_MS, timeLeft)),
      });
      if (!response.ok) {
        const body = await response.text();
        // 403 = Groq từ chối IP máy chủ (vùng), không phải key sai → ghi "chặn IP" để thông báo Admin nói đúng nguyên nhân
        if (response.status === 403) record('groq', 'error', `Groq chặn IP máy chủ — ${model} HTTP 403: ${body}`);
        else record('groq', outcomeOf(response.status, body), `${model} HTTP ${response.status}: ${body}`);
        lastError = groqError(response.status);
        if (lastError.code === 'AI_BUSY') continue; // Model này hết lượt / quá tải → thử model kế
        throw lastError;
      }
      const data = (await response.json()) as any;
      try {
        const parsed = JSON.parse(data.choices?.[0]?.message?.content);
        record('groq', 'ok');
        return parsed;
      } catch {
        record('groq', 'error', `${model} trả JSON không hợp lệ`);
        lastError = new AiError('AI_BAD_OUTPUT');
      }
    } catch (err: any) {
      if (err instanceof AiError) throw err;
      const timedOut = err?.name === 'TimeoutError' || err?.name === 'AbortError';
      record('groq', 'error', timedOut ? `${model} quá thời gian chờ` : String(err?.message || err));
      lastError = new AiError(timedOut ? 'AI_TIMEOUT' : 'AI_ERROR');
    }
  }
  throw lastError;
}

// Groq hết lượt / quá tải → báo lỗi của Groq (tin chạy nền tạm nghỉ 15 phút — ai-budget); lỗi khác → báo lỗi gốc của Gemini
const SURFACE_GROQ_CODES = new Set(['AI_BUSY', 'AI_QUOTA']);

/** Chạy Gemini; lỗi bất kỳ (AiError) và có GROQ_API_KEY → chạy Groq. Cả 2 cùng lỗi → ném lỗi có ích nhất cho người dùng. */
export async function withGroqFallback<T>(primary: () => Promise<T>, fallback: () => Promise<T>): Promise<T> {
  try {
    return await primary();
  } catch (geminiError) {
    if (!(geminiError instanceof AiError) || !isGroqConfigured()) throw geminiError;
    console.warn(`[AI] Gemini lỗi ${geminiError.code} → chuyển sang Groq dự phòng`); // Không ghi nội dung tin / key
    try {
      return await fallback();
    } catch (groqError) {
      throw groqError instanceof AiError && SURFACE_GROQ_CODES.has(groqError.code) ? groqError : geminiError;
    }
  }
}

const FALLBACK_REASON = 'Phân tích bằng AI dự phòng (Groq)';

/** Kết quả từ Groq luôn "Cần kiểm tra": model mở có thể đọc tiếng lóng BĐS kém hơn Gemini → Quản lý xem lại. */
export function markAsFallback(result: IParsedResult): IParsedResult {
  if (!result.extracted) return result;
  const reason = result.extracted.reviewReason;
  return { ...result, extracted: { ...result.extracted, needsReview: true, reviewReason: reason ? `${FALLBACK_REASON} · ${reason}` : FALLBACK_REASON } };
}
