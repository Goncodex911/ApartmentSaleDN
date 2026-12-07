import { afterEach, describe, expect, it, vi } from 'vitest';

// Story 32.2: khóa được tính lúc nạp module → mỗi cấu hình khóa nạp lại module riêng
async function loadCrypto(sessionKey: string) {
  vi.resetModules();
  vi.stubEnv('JWT_SECRET', 'jwt-secret-for-tests');
  vi.stubEnv('SESSION_ENCRYPTION_KEY', sessionKey);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  return import('../src/utils/crypto.util.js');
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const NEW_KEY = 'k'.repeat(64);

describe('Mã hóa phiên Telegram (Story 32.2)', () => {
  it('mã hóa rồi giải mã lại đúng, không phải khóa cũ', async () => {
    const { encryptSession, decryptSession } = await loadCrypto(NEW_KEY);
    const { encrypted, iv, tag } = encryptSession('phien-telegram');
    expect(decryptSession(encrypted, iv, tag)).toEqual({ plain: 'phien-telegram', legacy: false });
  });

  it('đọc được phiên mã hóa bằng khóa cũ (từ JWT_SECRET) và báo legacy', async () => {
    const legacy = (await loadCrypto('')).encryptSession('phien-cu');
    const { decryptSession } = await loadCrypto(NEW_KEY);
    expect(decryptSession(legacy.encrypted, legacy.iv, legacy.tag)).toEqual({ plain: 'phien-cu', legacy: true });
  });

  it('sai cả 2 khóa → ném lỗi', async () => {
    const other = (await loadCrypto('x'.repeat(64))).encryptSession('phien-khac');
    const { decryptSession } = await loadCrypto(NEW_KEY);
    expect(() => decryptSession(other.encrypted, other.iv, other.tag)).toThrow();
  });

  it('khóa ngắn hơn 32 ký tự → không khởi động', async () => {
    await expect(loadCrypto('ngan')).rejects.toThrow('SESSION_ENCRYPTION_KEY');
  });
});
