import { describe, expect, it, vi } from 'vitest';
import { createDoubleTapTracker } from '../src/hooks/usePressGestures';

const tap = (tracker: ReturnType<typeof createDoubleTapTracker>, x: number, t: number) => {
  tracker.down(x, 10);
  tracker.up(x, 10, t);
};

describe('createDoubleTapTracker (Story 30.1)', () => {
  it('chạm 2 lần nhanh, gần nhau → gọi 1 lần', () => {
    const onDoubleTap = vi.fn();
    const tracker = createDoubleTapTracker(onDoubleTap);
    tap(tracker, 10, 1000);
    tap(tracker, 12, 1200);
    expect(onDoubleTap).toHaveBeenCalledTimes(1);
  });

  it('cách nhau quá 300ms hoặc quá xa → không tính', () => {
    const onDoubleTap = vi.fn();
    const tracker = createDoubleTapTracker(onDoubleTap);
    tap(tracker, 10, 1000);
    tap(tracker, 10, 1500);
    tap(tracker, 100, 1600);
    expect(onDoubleTap).not.toHaveBeenCalled();
  });

  it('kéo tay (đang cuộn) giữa chừng → bỏ', () => {
    const onDoubleTap = vi.fn();
    const tracker = createDoubleTapTracker(onDoubleTap);
    tap(tracker, 10, 1000);
    tracker.down(10, 10);
    tracker.move(10, 40);
    tracker.up(10, 40, 1100);
    expect(onDoubleTap).not.toHaveBeenCalled();
  });
});
