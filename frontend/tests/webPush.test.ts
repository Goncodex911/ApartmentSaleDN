import { describe, expect, it } from 'vitest';
import { base64UrlToUint8Array, isIosBrowserTab } from '../src/utils/webPush';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Version/17.4 Mobile/15E148 Safari/604.1';
const IPAD_AS_MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.4 Safari/605.1.15';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36';

describe('isIosBrowserTab — iPhone chưa cài PWA (Story 27.3)', () => {
  it('iPhone Safari thường → cần hướng dẫn cài', () => expect(isIosBrowserTab(IPHONE, false)).toBe(true));
  it('iPhone đã mở từ Màn hình chính → bật được', () => expect(isIosBrowserTab(IPHONE, true)).toBe(false));
  it('iPad giả làm Mac (có cảm ứng) → cần hướng dẫn cài', () => expect(isIosBrowserTab(IPAD_AS_MAC, false, 5)).toBe(true));
  it('Mac thật / Android → không', () => {
    expect(isIosBrowserTab(IPAD_AS_MAC, false, 0)).toBe(false);
    expect(isIosBrowserTab(ANDROID, false)).toBe(false);
  });
});

describe('base64UrlToUint8Array', () => {
  it('giải mã base64url không đệm', () => {
    expect([...base64UrlToUint8Array('-_8')]).toEqual([251, 255]);
    expect([...base64UrlToUint8Array('AQID')]).toEqual([1, 2, 3]);
  });
});
