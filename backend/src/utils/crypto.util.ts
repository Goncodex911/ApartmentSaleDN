import crypto from 'crypto';
import { JWT_SECRET, SESSION_ENCRYPTION_KEY } from '../config/env.js';

const ALGORITHM = 'aes-256-gcm';
const deriveKey = (secret: string) => crypto.scryptSync(secret, 'salt_telegram_userbot_session', 32);

// Story 32.2: phiên mã hóa bằng khóa riêng; khóa cũ (dẫn xuất từ JWT_SECRET) chỉ còn để đọc phiên lưu trước đây
const LEGACY_KEY = deriveKey(JWT_SECRET);
const CURRENT_KEY = SESSION_ENCRYPTION_KEY ? deriveKey(SESSION_ENCRYPTION_KEY) : LEGACY_KEY;

/**
 * Mã hóa chuỗi sessionString Telegram bằng thuật toán AES-256-GCM
 */
export function encryptSession(plainText: string): { encrypted: string; iv: string; tag: string } {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, CURRENT_KEY, iv);
  let encrypted = cipher.update(plainText, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const tag = cipher.getAuthTag().toString('hex');
  return {
    encrypted,
    iv: iv.toString('hex'),
    tag,
  };
}

function decryptWith(key: Buffer, encrypted: string, ivHex: string, tagHex: string): string {
  const decipher = crypto.createDecipheriv(ALGORITHM, key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  return decipher.update(encrypted, 'hex', 'utf8') + decipher.final('utf8');
}

/**
 * Giải mã chuỗi sessionString Telegram. `legacy: true` = phiên còn mã hóa bằng khóa cũ → nơi gọi nên mã hóa lại.
 * Sai cả 2 khóa (dữ liệu hỏng / đã đổi khóa) → ném lỗi.
 */
export function decryptSession(encrypted: string, ivHex: string, tagHex: string): { plain: string; legacy: boolean } {
  try {
    return { plain: decryptWith(CURRENT_KEY, encrypted, ivHex, tagHex), legacy: false };
  } catch (err) {
    if (CURRENT_KEY === LEGACY_KEY) throw err;
    return { plain: decryptWith(LEGACY_KEY, encrypted, ivHex, tagHex), legacy: true };
  }
}
