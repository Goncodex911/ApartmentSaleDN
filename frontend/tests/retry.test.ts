import { describe, expect, it } from 'vitest';
import { AxiosError } from 'axios';
import { retryDelay, shouldRetry } from '../src/api/retry';

// Story 26.6: chỉ GET lỗi do máy chủ đang khởi động (502/503/504 không có code của backend / mất kết nối) mới thử lại
const err = (method: string, status?: number, data?: object, retryCount = 0) => {
  const e = new AxiosError('fail');
  e.config = { method, _retryCount: retryCount, headers: {} } as any;
  if (status) e.response = { status, data: data ?? '<html>Bad gateway</html>' } as any;
  return e as AxiosError<{ code?: string }>;
};

describe('shouldRetry', () => {
  it.each([
    ['GET 504 của Netlify', err('get', 504), true],
    ['GET 502', err('get', 502), true],
    ['GET 503 CSDL chập chờn (không code)', err('get', 503, { message: 'Cơ sở dữ liệu…' }), true],
    ['GET mất kết nối khi còn mạng', err('get'), true],
    ['POST 504 — không gửi lại (tránh tạo trùng)', err('post', 504), false],
    ['GET 503 AI_BUSY — lỗi nghiệp vụ', err('get', 503, { code: 'AI_BUSY' }), false],
    ['GET 500', err('get', 500), false],
    ['GET 404', err('get', 404), false],
    ['đã thử 3 lần', err('get', 504, undefined, 3), false],
  ])('%s → %s', (_label, error, expected) => expect(shouldRetry(error, true)).toBe(expected));

  it('mất mạng → không thử lại (đã có bản lưu offline)', () => expect(shouldRetry(err('get'), false)).toBe(false));
  it('chờ 3s → 6s → 10s', () => expect([0, 1, 2].map(retryDelay)).toEqual([3000, 6000, 10000]));
});
