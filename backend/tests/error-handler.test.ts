import { describe, expect, it, vi } from 'vitest';
import { errorHandler } from '../src/middlewares/error.js';
import { AiError } from '../src/modules/ingestion/gemini-errors.js';

const run = (err: unknown) => {
  const res: any = { status: vi.fn(() => res), json: vi.fn(() => res) };
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  errorHandler(err as Error, {} as any, res, () => undefined);
  return { status: res.status.mock.calls[0][0], body: res.json.mock.calls[0][0] };
};

describe('errorHandler (Story 26.2, 26.5)', () => {
  it('mất kết nối MongoDB → 503 rõ ràng, không phải 500', () => {
    const err = Object.assign(new Error('Server selection timed out after 10000 ms'), { name: 'MongoServerSelectionError' });
    expect(run(err)).toMatchObject({ status: 503, body: { message: expect.stringContaining('Cơ sở dữ liệu') } });
  });

  it('mongoose chờ kết nối quá lâu → 503', () => {
    expect(run(new Error('Operation `apartments.find()` buffering timed out after 10000ms')).status).toBe(503);
  });

  it('lỗi AI → đúng status + code để giao diện gợi ý Nhập tay', () => {
    expect(run(new AiError('AI_QUOTA'))).toMatchObject({ status: 429, body: { code: 'AI_QUOTA', success: false } });
  });

  it('lỗi lạ → 500 chung, không lộ chi tiết', () => {
    const { status, body } = run(new Error('secret stack detail'));
    expect(status).toBe(500);
    expect(body.message).not.toContain('secret');
  });
});
