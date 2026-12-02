/**
 * Story 26.3: ngân sách lượt AI cho tin CHẠY NỀN (cào / nghe tin Telegram, bot) — chừa lượt cho Quản lý dán tin tay.
 * - GEMINI_BACKGROUND_DAILY_LIMIT: số lượt / ngày (theo giờ Việt Nam); để trống = không giới hạn.
 * - Gemini báo hết lượt / quá tải → tin nền nghỉ 15 phút (dán tay không bị ảnh hưởng).
 * Đếm trong bộ nhớ: máy chủ khởi động lại thì đếm lại từ 0 (chấp nhận — chỉ là ngưỡng an toàn).
 */
const PAUSE_MS = 15 * 60 * 1000;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const PAUSE_CODES = new Set(['AI_QUOTA', 'AI_BUSY']);

let day = '';
let used = 0;
let pausedUntil = 0;

/** Lỗi khi tin nền bị chặn vì hết ngân sách / đang nghỉ — bên gọi KHÔNG đánh dấu tin đã cào để lần sau lấy lại. */
export class AiBudgetError extends Error {
  readonly code = 'AI_BUDGET';
}

const vnDay = (now: number) => new Date(now + VN_OFFSET_MS).toISOString().slice(0, 10);
const dailyLimit = () => Number(process.env.GEMINI_BACKGROUND_DAILY_LIMIT) || Infinity;
const vnTime = (at: number) => new Date(at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });

/** Lý do tin nền đang bị chặn, hoặc null nếu được gọi AI. */
function blockReason(now = Date.now()): string | null {
  if (vnDay(now) !== day) {
    day = vnDay(now);
    used = 0;
  }
  if (now < pausedUntil) return `AI đang quá tải / hết lượt — cào tin tạm nghỉ tới ${vnTime(pausedUntil)}`;
  if (used >= dailyLimit()) return `Cào tin tạm dừng: đã dùng hết ngân sách AI hôm nay (${used} lượt), tiếp tục từ 0h`;
  return null;
}

/** Chạy 1 lượt AI cho tin nền: chặn khi hết ngân sách / đang nghỉ; AI báo hết lượt / quá tải → nghỉ 15 phút. */
export async function withBackgroundAi<T>(task: () => Promise<T>): Promise<T> {
  const reason = blockReason();
  if (reason) throw new AiBudgetError(reason);
  used++;
  try {
    return await task();
  } catch (err: any) {
    if (PAUSE_CODES.has(err?.code)) pausedUntil = Date.now() + PAUSE_MS;
    throw err;
  }
}

/** Trạng thái cho trang Sức khỏe hệ thống. */
export function backgroundAiStatus() {
  const blocked = blockReason();
  const limit = dailyLimit();
  return { used, limit: Number.isFinite(limit) ? limit : null, blocked };
}
