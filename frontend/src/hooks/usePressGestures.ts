import React, { useRef } from 'react';

/**
 * Story 30.1: nhận "chạm 2 lần" trên 1 phần tử bằng Pointer Events (điện thoại + chuột như nhau):
 * 2 lần nhấc tay cách nhau ≤ 300ms, lệch ≤ 24px. Giữa 2 lần mà kéo tay > 10px (đang cuộn) → bỏ.
 * (Story 31.2 trả lại thanh trượt trạng thái → bỏ phần nhấn giữ của Story 30.2.)
 */
export const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_SLOP_PX = 24;
const MOVE_SLOP_PX = 10;

/** Lõi không phụ thuộc React (dễ test). Toạ độ px, thời gian ms. */
export function createDoubleTapTracker(onDoubleTap: () => void) {
  let press: { x: number; y: number } | null = null;
  let lastTap: { t: number; x: number; y: number } | null = null;
  return {
    down(x: number, y: number) {
      press = { x, y };
    },
    move(x: number, y: number) {
      if (press && Math.hypot(x - press.x, y - press.y) > MOVE_SLOP_PX) press = null;
    },
    up(x: number, y: number, t: number) {
      if (!press) return;
      press = null;
      if (lastTap && t - lastTap.t <= DOUBLE_TAP_MS && Math.hypot(x - lastTap.x, y - lastTap.y) <= DOUBLE_TAP_SLOP_PX) {
        lastTap = null;
        onDoubleTap();
      } else lastTap = { t, x, y };
    },
    cancel() {
      press = null;
    },
  };
}

/** Props gắn thẳng vào phần tử. Thêm class `touch-manipulation` để chạm 2 lần không phóng to trang. */
export function usePressGestures({ onDoubleTap }: { onDoubleTap: () => void }) {
  const latest = useRef(onDoubleTap);
  latest.current = onDoubleTap;
  const tracker = useRef<ReturnType<typeof createDoubleTapTracker>>();
  tracker.current ??= createDoubleTapTracker(() => latest.current());
  const t = tracker.current;
  return {
    props: {
      onPointerDown: (e: React.PointerEvent) => e.button === 0 && t.down(e.clientX, e.clientY),
      onPointerMove: (e: React.PointerEvent) => t.move(e.clientX, e.clientY),
      onPointerUp: (e: React.PointerEvent) => t.up(e.clientX, e.clientY, e.timeStamp),
      onPointerCancel: () => t.cancel(),
    },
  };
}
