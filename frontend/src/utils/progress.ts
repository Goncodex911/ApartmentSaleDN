/**
 * Story 24.2: bộ đếm việc đang tải (request API + trang tải lười) cho thanh chờ trên cùng.
 * Chỉ "hiện" khi có việc chạy quá SHOW_DELAY_MS → tải nhanh không làm thanh nháy. Không thư viện.
 */
export const SHOW_DELAY_MS = 300;

let active = 0;
let visible = false;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export const progress = {
  start() {
    active += 1;
    if (active === 1) {
      timer = setTimeout(() => {
        visible = true;
        emit();
      }, SHOW_DELAY_MS);
    }
  },
  done() {
    if (active === 0) return; // Gọi thừa (lỗi lồng nhau) không làm đếm âm
    active -= 1;
    if (active > 0) return;
    clearTimeout(timer);
    if (visible) {
      visible = false;
      emit();
    }
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  isVisible: () => visible,
};
