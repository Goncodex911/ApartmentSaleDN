// Lỗi tạm thời từ API bên ngoài (quá tải / giới hạn tần suất) → đáng thử lại
const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);
// Story 26.2: còn ít hơn chừng này thời gian trước hạn chót thì không thử thêm lần nào (không kịp có kết quả)
export const MIN_ATTEMPT_MS = 3000;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * fetch có thời gian chờ cho MỖI lần gọi và tự thử lại khi gặp lỗi tạm thời (VD Gemini báo 503 "high demand").
 * Mặc định thử lại 2 lần, chờ 2 giây rồi 6 giây. Lỗi khác (400, 401, 403...) trả về ngay để bên gọi xử lý.
 * deadlineAt (mốc thời gian, ms): hạn chót chung — người dùng đang chờ thì không thử lại quá hạn này.
 */
export async function fetchWithRetry(url: string, init: RequestInit, timeoutMs: number, retryDelaysMs = [2000, 6000], deadlineAt = Infinity): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const delay = retryDelaysMs[attempt];
    const canRetry = () => delay !== undefined && Date.now() + delay + MIN_ATTEMPT_MS <= deadlineAt;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.max(0, Math.min(timeoutMs, deadlineAt - Date.now())));
    try {
      const response = await fetch(url, { ...init, signal: controller.signal });
      if (!RETRYABLE_STATUS.has(response.status) || !canRetry()) return response;
    } catch (err: any) {
      // Hết thời gian chờ cũng là lỗi tạm thời; lỗi mạng khác hoặc đã hết lượt / hết hạn chót → ném ra
      if (err.name !== 'AbortError' || !canRetry()) throw err;
    } finally {
      clearTimeout(timer);
    }
    await sleep(delay);
  }
}
