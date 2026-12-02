import axios, { AxiosError, AxiosInstance } from 'axios';
import { toast } from 'sonner';

/**
 * Story 26.6: máy chủ Render vừa ngủ dậy / đang deploy → Netlify trả 502/504 (không phải JSON của backend)
 * hoặc mất kết nối giữa chừng. Request ĐỌC (GET) tự thử lại 3 lần (3s → 6s → 10s) kèm thông báo "đang khởi động".
 * KHÔNG thử lại POST/PUT/PATCH/DELETE (tránh tạo trùng căn, gửi trùng tin) và lỗi có code của backend (VD AI_BUSY).
 */
const RETRY_DELAYS_MS = [3000, 6000, 10000];
const WAKE_TOAST_ID = 'server-waking';

type RetryConfig = { method?: string; _retryCount?: number };

export function shouldRetry(error: AxiosError<{ code?: string }>, online = navigator.onLine): boolean {
  const config = error.config as RetryConfig | undefined;
  if (!config || (config.method ?? 'get').toLowerCase() !== 'get' || axios.isCancel(error)) return false;
  if ((config._retryCount ?? 0) >= RETRY_DELAYS_MS.length) return false;
  if (!error.response) return online; // Mất kết nối giữa chừng (mạng còn) = máy chủ khởi động lại; mất mạng thì đã có bản offline
  return [502, 503, 504].includes(error.response.status) && !error.response.data?.code;
}

export const retryDelay = (attempt: number) => RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)];

export function attachWakeRetry(client: AxiosInstance) {
  client.interceptors.response.use(
    (response) => {
      if ((response.config as RetryConfig)._retryCount) toast.dismiss(WAKE_TOAST_ID); // Thử lại thành công → ẩn thông báo
      return response;
    },
    async (error: AxiosError<{ code?: string }>) => {
      const config = error.config as RetryConfig | undefined;
      if (!config || !shouldRetry(error)) {
        if (config?._retryCount) toast.error('Không kết nối được máy chủ, vui lòng thử lại sau.', { id: WAKE_TOAST_ID });
        return Promise.reject(error);
      }
      const attempt = config._retryCount ?? 0;
      config._retryCount = attempt + 1;
      // Cùng 1 id → nhiều request cùng chờ vẫn chỉ hiện 1 thông báo
      toast.loading('Máy chủ đang khởi động, đợi vài giây…', { id: WAKE_TOAST_ID });
      await new Promise((resolve) => setTimeout(resolve, retryDelay(attempt)));
      return client(config);
    }
  );
}
