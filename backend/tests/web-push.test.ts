import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sendNotification = vi.fn();
const model = { find: vi.fn(), updateOne: vi.fn().mockResolvedValue({}), deleteOne: vi.fn().mockResolvedValue({}), deleteMany: vi.fn().mockResolvedValue({}) };
vi.mock('web-push', () => ({ default: { setVapidDetails: vi.fn(), sendNotification } }));
vi.mock('../src/modules/notifications/push-subscription.model.js', () => ({ PushSubscription: model }));

// Chuỗi .sort().skip().select().lean() / .lean() của Mongoose
const query = (rows: unknown[]) => {
  const chain: Record<string, unknown> = {};
  for (const method of ['sort', 'skip', 'select']) chain[method] = () => chain;
  chain.lean = async () => rows;
  return chain;
};
const loadService = async () => (await import('../src/modules/notifications/web-push.service.js')).WebPushService;

describe('WebPushService (Story 27.3)', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    Object.assign(process.env, { VAPID_PUBLIC_KEY: 'pub', VAPID_PRIVATE_KEY: 'priv', VAPID_SUBJECT: 'mailto:admin@example.com' });
  });
  afterEach(() => {
    delete process.env.VAPID_PUBLIC_KEY;
    delete process.env.VAPID_PRIVATE_KEY;
    delete process.env.VAPID_SUBJECT;
  });

  it('thiếu VAPID → tắt êm, không gửi gì', async () => {
    delete process.env.VAPID_PRIVATE_KEY;
    const service = await loadService();
    expect(service.publicKey()).toEqual({ enabled: false, publicKey: null });
    expect(await service.sendToUser('u1', { title: 't', body: 'b' })).toBe(0);
    expect(model.find).not.toHaveBeenCalled();
  });

  it('thiết bị trả 410 → xóa; thiết bị khác vẫn nhận', async () => {
    model.find.mockReturnValue(query([{ _id: 'a', endpoint: 'https://a', keys: {} }, { _id: 'b', endpoint: 'https://b', keys: {} }]));
    sendNotification.mockImplementation(async (sub: { endpoint: string }) => {
      if (sub.endpoint === 'https://a') throw Object.assign(new Error('gone'), { statusCode: 410 });
    });
    const service = await loadService();
    expect(await service.sendToUser('u1', { title: 't', body: 'b' })).toBe(1);
    expect(model.deleteOne).toHaveBeenCalledWith({ _id: 'a' });
    expect(model.deleteOne).toHaveBeenCalledTimes(1);
  });

  it('quá 10 thiết bị → xóa thiết bị cũ nhất', async () => {
    model.find.mockReturnValue(query([{ _id: 'old' }]));
    const service = await loadService();
    await service.subscribe('u1', { endpoint: 'https://new', keys: { p256dh: 'p', auth: 'a' } });
    expect(model.updateOne).toHaveBeenCalledWith({ endpoint: 'https://new' }, expect.anything(), { upsert: true });
    expect(model.deleteMany).toHaveBeenCalledWith({ _id: { $in: ['old'] } });
  });
});

describe('pushSubscribeSchema', () => {
  it('chỉ nhận endpoint https và khóa base64url', async () => {
    const { pushSubscribeSchema } = await import('../src/modules/notifications/web-push.service.js');
    const keys = { p256dh: 'BOr_x-1', auth: 'k9_Z' };
    expect(pushSubscribeSchema.safeParse({ endpoint: 'https://fcm.googleapis.com/x', keys }).success).toBe(true);
    expect(pushSubscribeSchema.safeParse({ endpoint: 'http://evil.test/x', keys }).success).toBe(false);
    expect(pushSubscribeSchema.safeParse({ endpoint: 'https://a.test', keys: { ...keys, auth: 'a b' } }).success).toBe(false);
  });
});
