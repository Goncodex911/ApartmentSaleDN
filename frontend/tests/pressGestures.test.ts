import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPressTracker } from '../src/hooks/usePressGestures';

const setup = () => {
  const calls = { onTap: vi.fn(), onDoubleTap: vi.fn(), onLongPress: vi.fn(), onHoldChange: vi.fn() };
  return { calls, tracker: createPressTracker(() => calls) };
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('createPressTracker (Story 30.1 / 30.2)', () => {
  it('chạm 2 lần nhanh → onDoubleTap, không gọi onTap', () => {
    const { calls, tracker } = setup();
    tracker.down(10, 10);
    tracker.up(10, 10, 1000);
    tracker.down(12, 10);
    tracker.up(12, 10, 1200);
    vi.advanceTimersByTime(1000);
    expect(calls.onDoubleTap).toHaveBeenCalledTimes(1);
    expect(calls.onTap).not.toHaveBeenCalled();
  });

  it('2 lần chạm cách nhau quá 300ms → 2 lần chạm đơn', () => {
    const { calls, tracker } = setup();
    tracker.up(0, 0, 0); // up khi chưa down → bỏ qua
    tracker.down(10, 10);
    tracker.up(10, 10, 1000);
    vi.advanceTimersByTime(400);
    tracker.down(10, 10);
    tracker.up(10, 10, 1500);
    vi.advanceTimersByTime(400);
    expect(calls.onDoubleTap).not.toHaveBeenCalled();
    expect(calls.onTap).toHaveBeenCalledTimes(2);
  });

  it('giữ đủ 0,6 giây → onLongPress; buông tay sau đó không tính là chạm', () => {
    const { calls, tracker } = setup();
    tracker.down(10, 10);
    vi.advanceTimersByTime(600);
    tracker.up(10, 10, 700);
    vi.advanceTimersByTime(400);
    expect(calls.onLongPress).toHaveBeenCalledTimes(1);
    expect(calls.onTap).not.toHaveBeenCalled();
    expect(calls.onHoldChange).toHaveBeenNthCalledWith(1, true);
  });

  it('buông sớm hoặc kéo tay ra → không mở', () => {
    const { calls, tracker } = setup();
    tracker.down(10, 10);
    vi.advanceTimersByTime(300);
    tracker.up(10, 10, 300);
    tracker.down(10, 10);
    tracker.move(40, 10);
    vi.advanceTimersByTime(1000);
    expect(calls.onLongPress).not.toHaveBeenCalled();
  });

  it('chuột phải → mở ngay; nhấn giữ cảm ứng (Android cũng bắn contextmenu) → không mở 2 lần', () => {
    const { calls, tracker } = setup();
    expect(tracker.contextMenu()).toBe(true);
    tracker.down(10, 10);
    expect(tracker.contextMenu()).toBe(false);
    expect(calls.onLongPress).toHaveBeenCalledTimes(1);
  });
});
