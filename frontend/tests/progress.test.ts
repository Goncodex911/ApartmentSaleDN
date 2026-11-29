import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { progress, SHOW_DELAY_MS } from '../src/utils/progress.js';

// Story 24.2: thanh chờ chỉ hiện khi có việc chạy quá 300ms, không kẹt khi lỗi / gọi thừa
describe('progress (thanh chờ)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers()); // Mỗi test tự kết thúc với bộ đếm về 0

  it('việc xong trước 300ms → không hiện', () => {
    progress.start();
    vi.advanceTimersByTime(SHOW_DELAY_MS - 50);
    progress.done();
    vi.advanceTimersByTime(500);
    expect(progress.isVisible()).toBe(false);
  });

  it('việc quá 300ms → hiện; nhiều việc chồng nhau → chỉ tắt khi xong hết', () => {
    progress.start();
    progress.start();
    vi.advanceTimersByTime(SHOW_DELAY_MS);
    expect(progress.isVisible()).toBe(true);
    progress.done();
    expect(progress.isVisible()).toBe(true);
    progress.done();
    expect(progress.isVisible()).toBe(false);
  });

  it('gọi done thừa không làm đếm âm (lần sau vẫn hiện đúng)', () => {
    progress.done();
    progress.done();
    progress.start();
    vi.advanceTimersByTime(SHOW_DELAY_MS);
    expect(progress.isVisible()).toBe(true);
    progress.done();
    expect(progress.isVisible()).toBe(false);
  });
});
