// Hàm thuần cho Web Push (Story 27.3)

/** iPhone / iPad đang mở bằng Safari thường (chưa "Thêm vào Màn hình chính") → không nhận được thông báo đẩy. */
export function isIosBrowserTab(userAgent: string, standalone: boolean, maxTouchPoints = 0): boolean {
  const isIos = /iPad|iPhone|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1); // iPadOS giả làm Mac
  return isIos && !standalone;
}

export const isStandaloneApp = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/** Khóa VAPID dạng base64url → Uint8Array cho pushManager.subscribe. */
export function base64UrlToUint8Array(base64Url: string): Uint8Array<ArrayBuffer> {
  const base64 = (base64Url + '='.repeat((4 - (base64Url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}
