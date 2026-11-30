import { describe, expect, it } from 'vitest';
import { bucketOf } from '../src/modules/search/price-stats.service.js';

describe('bucketOf (Story 25.5)', () => {
  it.each([
    [0, 0],
    [999_999, 0],
    [1_000_000, 1],
    [13_000_000, 13],
    [29_999_999, 29],
    [30_000_000, 29], // ≥ 30 triệu dồn vào cột cuối
    [80_000_000, 29],
  ])('%i đ → cột %i', (price, bucket) => expect(bucketOf(price)).toBe(bucket));
});
