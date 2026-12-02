import { afterEach, describe, expect, it, vi } from 'vitest';
import { aiErrorFromResponse } from '../src/modules/ingestion/gemini-errors.js';
import { fetchWithRetry } from '../src/utils/fetch-retry.js';

describe('aiErrorFromResponse (Story 26.2)', () => {
  it.each([
    [429, '{"quotaId":"GenerateRequestsPerDayPerProjectPerModel-FreeTier"}', 'AI_QUOTA', 429],
    [429, '{"quotaId":"GenerateRequestsPerMinutePerProjectPerModel"}', 'AI_BUSY', 503],
    [503, 'The model is overloaded', 'AI_BUSY', 503],
    [403, 'PERMISSION_DENIED', 'AI_CONFIG', 503],
    [400, 'API key not valid. Please pass a valid API key.', 'AI_CONFIG', 503],
    [404, 'models/gemini-x is not found', 'AI_CONFIG', 503],
    [400, 'Invalid argument', 'AI_ERROR', 502],
  ])('HTTP %i %s → %s', (status, body, code, httpStatus) => {
    const err = aiErrorFromResponse(status, body);
    expect(err.code).toBe(code);
    expect(err.status).toBe(httpStatus);
    expect(err.message).not.toMatch(/AIza|key=/); // Không lộ key
  });
});

describe('fetchWithRetry — hạn chót (Story 26.2)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('còn đủ thời gian → thử lại; hết hạn chót → trả kết quả lần cuối, không chờ thêm', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('busy', { status: 503 }));
    vi.stubGlobal('fetch', fetchMock);
    const started = Date.now();
    // Hạn chót 2 giây: lần thử lại đầu cần chờ 10ms + 3s tối thiểu → không đủ → chỉ gọi 1 lần
    const response = await fetchWithRetry('https://example.test', {}, 1000, [10, 10], started + 2000);
    expect(response.status).toBe(503);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('không có hạn chót → thử lại đủ số lần', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('busy', { status: 503 }));
    vi.stubGlobal('fetch', fetchMock);
    await fetchWithRetry('https://example.test', {}, 1000, [5, 5]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
