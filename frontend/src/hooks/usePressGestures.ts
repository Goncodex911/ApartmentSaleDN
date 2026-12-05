import React, { useEffect, useRef, useState } from 'react';

/**
 * Story 30.1 / 30.2: nhận "chạm 2 lần" và "nhấn giữ" trên 1 phần tử bằng Pointer Events (điện thoại + chuột như nhau).
 * - Chạm 2 lần: 2 lần nhấc tay cách nhau ≤ 300ms, lệch ≤ 24px.
 * - Nhấn giữ: giữ yên ≥ longPressMs (mặc định 0,6 giây); dịch tay > 10px hoặc buông sớm → hủy.
 * - Chuột phải (máy tính) = nhấn giữ. Trên Android, nhấn giữ cũng bắn "contextmenu" → bỏ qua vì đã tự đếm giờ.
 */
export const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_SLOP_PX = 24;
const MOVE_SLOP_PX = 10;

export interface PressCallbacks {
  onTap?: () => void; // Chạm 1 lần (gọi trễ 300ms để chắc không phải chạm 2 lần)
  onDoubleTap?: () => void;
  onLongPress?: () => void;
  onHoldChange?: (holding: boolean) => void; // Đang giữ → hiện vòng tiến trình
  longPressMs?: number;
}

/** Lõi không phụ thuộc React (dễ test). Toạ độ px, thời gian ms. */
export function createPressTracker(get: () => PressCallbacks) {
  let press: { x: number; y: number; timer: ReturnType<typeof setTimeout>; fired: boolean } | null = null;
  let lastTap: { t: number; x: number; y: number } | null = null;
  let tapTimer: ReturnType<typeof setTimeout> | undefined;

  const endPress = () => {
    if (!press) return;
    clearTimeout(press.timer);
    press = null;
    get().onHoldChange?.(false);
  };

  return {
    down(x: number, y: number) {
      endPress();
      const timer = setTimeout(() => {
        if (!press) return;
        press.fired = true;
        get().onHoldChange?.(false);
        globalThis.navigator?.vibrate?.(10); // Rung nhẹ (Android); iPhone bỏ qua
        get().onLongPress?.();
      }, get().longPressMs ?? 600);
      press = { x, y, timer, fired: false };
      if (get().onLongPress) get().onHoldChange?.(true);
    },
    move(x: number, y: number) {
      if (press && !press.fired && Math.hypot(x - press.x, y - press.y) > MOVE_SLOP_PX) endPress();
    },
    up(x: number, y: number, t: number) {
      const current = press;
      endPress();
      if (!current || current.fired) return;
      const isDouble = lastTap && t - lastTap.t <= DOUBLE_TAP_MS && Math.hypot(x - lastTap.x, y - lastTap.y) <= DOUBLE_TAP_SLOP_PX;
      clearTimeout(tapTimer);
      if (isDouble) {
        lastTap = null;
        get().onDoubleTap?.();
        return;
      }
      lastTap = { t, x, y };
      const onTap = get().onTap;
      if (onTap) tapTimer = setTimeout(onTap, DOUBLE_TAP_MS);
    },
    cancel: endPress,
    /** true = đã xử lý (chuột phải); false = nhấn giữ cảm ứng đang tự đếm giờ. */
    contextMenu(): boolean {
      if (press) return false;
      get().onLongPress?.();
      return Boolean(get().onLongPress);
    },
    dispose() {
      endPress();
      clearTimeout(tapTimer);
    },
  };
}

/** Trả về props gắn thẳng vào phần tử + cờ `holding`. Thêm class `touch-manipulation select-none` để chạm 2 lần không phóng to trang. */
export function usePressGestures(callbacks: PressCallbacks) {
  const [holding, setHolding] = useState(false);
  const latest = useRef(callbacks);
  latest.current = { ...callbacks, onHoldChange: setHolding };
  const tracker = useRef<ReturnType<typeof createPressTracker>>();
  tracker.current ??= createPressTracker(() => latest.current);
  useEffect(() => () => tracker.current?.dispose(), []);

  const t = tracker.current;
  const props = {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button === 0) t.down(e.clientX, e.clientY);
    },
    onPointerMove: (e: React.PointerEvent) => t.move(e.clientX, e.clientY),
    onPointerUp: (e: React.PointerEvent) => t.up(e.clientX, e.clientY, e.timeStamp),
    onPointerCancel: () => t.cancel(),
    onPointerLeave: () => t.cancel(),
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault(); // Không bật menu Sao chép / Lưu ảnh của trình duyệt
      t.contextMenu();
    },
  };
  return { holding, props };
}
