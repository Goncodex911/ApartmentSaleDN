import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/modules/health/service-health.js', () => ({ record: vi.fn(), outcomeOf: () => 'error' }));

const { AiError, aiErrorFromResponse } = await import('../src/modules/ingestion/gemini-errors.js');
const { groqModels, groqParseJson, markAsFallback, withGroqFallback } = await import('../src/modules/ingestion/groq.service.js');

// Nội dung lỗi thật Google trả cho máy chủ Render Singapore (nhật ký 02–05/12/2026)
const REGION_BODY = '{ "error": { "code": 400, "message": "User location is not supported for the API use.", "status": "FAILED_PRECONDITION" } }';
const ok = (content: object) => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(content) } }] }), { status: 200 });

beforeEach(() => {
  vi.stubEnv('GROQ_API_KEY', 'gsk_test');
  vi.stubEnv('GROQ_MODEL', '');
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('AI_REGION (Story 29.2 AC1)', () => {
  it('Google chặn vùng → AI_REGION 503, không nhầm thành lỗi kết nối', () => {
    const err = aiErrorFromResponse(400, REGION_BODY);
    expect(err.code).toBe('AI_REGION');
    expect(err.status).toBe(503);
  });
});

describe('withGroqFallback (AC2)', () => {
  it('Gemini lỗi → dùng kết quả Groq', async () => {
    const result = await withGroqFallback(() => Promise.reject(new AiError('AI_REGION')), async () => 'groq');
    expect(result).toBe('groq');
  });

  it('chưa cấu hình GROQ_API_KEY → giữ nguyên lỗi Gemini, không gọi Groq', async () => {
    vi.stubEnv('GROQ_API_KEY', '');
    const fallback = vi.fn();
    await expect(withGroqFallback(() => Promise.reject(new AiError('AI_REGION')), fallback)).rejects.toMatchObject({ code: 'AI_REGION' });
    expect(fallback).not.toHaveBeenCalled();
  });

  it('cả 2 lỗi: Groq hết lượt → báo AI_BUSY (tin nền tạm nghỉ); lỗi khác → báo lỗi gốc Gemini', async () => {
    const gemini = () => Promise.reject(new AiError('AI_REGION'));
    await expect(withGroqFallback(gemini, () => Promise.reject(new AiError('AI_BUSY')))).rejects.toMatchObject({ code: 'AI_BUSY' });
    await expect(withGroqFallback(gemini, () => Promise.reject(new AiError('AI_ERROR')))).rejects.toMatchObject({ code: 'AI_REGION' });
  });

  it('lỗi không phải AiError (lỗi lập trình) → không che bằng Groq', async () => {
    const fallback = vi.fn();
    await expect(withGroqFallback(() => Promise.reject(new TypeError('bug')), fallback)).rejects.toThrow('bug');
    expect(fallback).not.toHaveBeenCalled();
  });
});

describe('groqParseJson', () => {
  it('model chính hết lượt (429) → thử model phụ', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response('rate limit', { status: 429 })).mockResolvedValueOnce(ok({ isRentalListing: true }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(groqParseJson('prompt')).resolves.toEqual({ isRentalListing: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).model).toBe(groqModels()[1]);
  });

  it('key sai (401) → dừng ngay, không thử model khác', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('invalid key', { status: 401 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(groqParseJson('prompt')).rejects.toMatchObject({ code: 'AI_CONFIG' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('hết hạn chót → không gọi thêm', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(groqParseJson('prompt', Date.now() + 1000)).rejects.toMatchObject({ code: 'AI_TIMEOUT' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('GROQ_MODEL đặt riêng → thử trước, không trùng lặp', () => {
    vi.stubEnv('GROQ_MODEL', 'openai/gpt-oss-120b');
    expect(groqModels()).toEqual(['openai/gpt-oss-120b', 'qwen/qwen3.8-27b']);
  });
});

describe('markAsFallback (AC2)', () => {
  it('kết quả Groq luôn "Cần kiểm tra", giữ lý do cũ', () => {
    const result = markAsFallback({ isRentalListing: true, rejectReason: null, extracted: { needsReview: false, reviewReason: 'Không tìm thấy mức giá cụ thể' } as any });
    expect(result.extracted).toMatchObject({ needsReview: true, reviewReason: 'Phân tích bằng AI dự phòng (Groq) · Không tìm thấy mức giá cụ thể' });
  });

  it('tin bị loại (không phải tin cho thuê) → giữ nguyên', () => {
    const rejected = { isRentalListing: false, rejectReason: 'Tin bán' };
    expect(markAsFallback(rejected)).toBe(rejected);
  });
});
