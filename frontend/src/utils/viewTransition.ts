import { flushSync } from 'react-dom';

/**
 * Story 24.3: chuyển cảnh mượt bằng View Transitions API của trình duyệt (không thư viện).
 * Trình duyệt không hỗ trợ / bật "giảm chuyển động" → đổi ngay như cũ (không bao giờ chặn chức năng).
 */
type Direction = 'forward' | 'back';
type StartViewTransition = (update: () => void) => { finished: Promise<void> };

const startViewTransition = (): StartViewTransition | null => {
  const start = (document as Document & { startViewTransition?: StartViewTransition }).startViewTransition;
  if (!start || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  return start.bind(document);
};

let active = false;
/** Story 24.6: đang trong 1 chuyển cảnh → hộp mới mở không tự trượt chồng thêm hiệu ứng. */
export const isViewTransitionActive = () => active;

/** Đi sâu (forward) / quay lại (back) → CSS chọn chiều trượt theo `html[data-nav-direction]`; tự gỡ sau khi chuyển xong. */
export function setNavDirection(direction: Direction) {
  document.documentElement.dataset.navDirection = direction;
  setTimeout(() => delete document.documentElement.dataset.navDirection, 600);
}

/** Bọc 1 lần đổi state React (VD mở / đóng chi tiết căn) trong chuyển cảnh; trả Promise khi chuyển xong. */
export function withViewTransition(update: () => void): Promise<void> {
  const start = startViewTransition();
  if (!start) {
    update();
    return Promise.resolve();
  }
  active = true;
  return start(() => flushSync(update))
    .finished.catch(() => undefined)
    .finally(() => (active = false));
}
