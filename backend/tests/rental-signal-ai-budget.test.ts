import { afterEach, describe, expect, it, vi } from 'vitest';
import { looksLikeRental } from '../src/modules/ingestion/rental-signal.js';

describe('looksLikeRental — lọc sơ tin Telegram (Story 26.3)', () => {
  it.each([
    'Cho thuê căn 1PN Khuê Mỹ 45m2 full đồ, giá 8tr/tháng. LH 0905123456',
    'CHO THUÊ CĂN HỘ 2 PHÒNG NGỦ VIEW BIỂN MỸ KHÊ',
    'Studio An Thượng 26, thang máy, 6.500.000đ',
    'Căn 2n1k Sơn Trà giá 9 triệu',
    'Brand-new 1BR apartment for rent in My An, $450/month',
    '2 bedroom apartment near the beach, 600 usd',
    'Nhà nguyên căn 3 tầng Hải Châu, 15tr',
    'Phòng trọ mới xây gần ĐH Kinh tế 3,5tr',
    'Duplex Ngũ Hành Sơn 25m view sông',
    '1PN Mỹ An 7tr5',
    'Căn 1N Mỹ An LH 0905123456',
    'Sơn Trà 45m2 full nội thất, LH 0905123456',
  ])('tin cho thuê: %s', (text) => expect(looksLikeRental(text)).toBe(true));

  it.each([
    'Chào cả nhà, chúc mọi người buổi sáng vui vẻ!',
    'Còn phòng không ạ?',
    'ib em nhé',
    'Có ai đi cà phê chiều nay không',
    'Cảm ơn anh đã hỗ trợ',
  ])('không phải tin cho thuê: %s', (text) => expect(looksLikeRental(text)).toBe(false));
});

describe('withBackgroundAi — ngân sách AI tin chạy nền (Story 26.3)', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.resetModules();
  });
  // Mỗi test nạp module mới → bộ đếm bắt đầu từ 0
  const load = () => import('../src/modules/ingestion/ai-budget.js');
  const ok = () => Promise.resolve('ok');

  it('vượt ngân sách ngày → chặn; sang ngày mới (giờ VN) → mở lại', async () => {
    vi.stubEnv('GEMINI_BACKGROUND_DAILY_LIMIT', '2');
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-03T10:00:00+07:00'));
    const { withBackgroundAi } = await load();
    await withBackgroundAi(ok);
    await withBackgroundAi(ok);
    await expect(withBackgroundAi(ok)).rejects.toMatchObject({ code: 'AI_BUDGET' });
    vi.setSystemTime(new Date('2026-12-04T00:01:00+07:00'));
    await expect(withBackgroundAi(ok)).resolves.toBe('ok');
  });

  it('AI báo quá tải → nghỉ 15 phút rồi chạy lại', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-03T10:00:00+07:00'));
    const { withBackgroundAi } = await load();
    await expect(withBackgroundAi(() => Promise.reject({ code: 'AI_BUSY' }))).rejects.toMatchObject({ code: 'AI_BUSY' });
    await expect(withBackgroundAi(ok)).rejects.toMatchObject({ code: 'AI_BUDGET' });
    vi.advanceTimersByTime(15 * 60 * 1000 + 1);
    await expect(withBackgroundAi(ok)).resolves.toBe('ok');
  });

  it('không đặt giới hạn → không chặn', async () => {
    const { withBackgroundAi, backgroundAiStatus } = await load();
    for (let i = 0; i < 50; i++) await withBackgroundAi(ok);
    expect(backgroundAiStatus()).toMatchObject({ used: 50, limit: null, blocked: null });
  });
});
