import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ServiceStatus } from '../src/api/adminApi.js';

// Môi trường test không có localStorage / window → giả lập tối thiểu
const store = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
vi.stubGlobal('window', { dispatchEvent: () => true });
vi.stubGlobal('Event', class {});

const { ackOf, acknowledge, clearRecovered, unacknowledge } = await import('../src/components/admin/incidentAck.js');

const status = (state: ServiceStatus['state']) => ({ service: 'gemini', state }) as ServiceStatus;

beforeEach(() => store.clear());

describe('incidentAck (Story 29.3)', () => {
  it('"Đã biết" → ẩn đúng trạng thái đã bấm', () => {
    acknowledge(status('DOWN'));
    expect(ackOf(status('DOWN'))).toBeTruthy();
  });

  it('đổi loại lỗi → báo lại', () => {
    acknowledge(status('DOWN'));
    expect(ackOf(status('KEY_INVALID'))).toBeUndefined();
  });

  it('hồi phục → xóa đánh dấu, lỗi lại thì hiện lại', () => {
    acknowledge(status('DOWN'));
    clearRecovered([status('OK')]);
    expect(ackOf(status('DOWN'))).toBeUndefined();
  });

  it('Bỏ đánh dấu → hiện lại', () => {
    acknowledge(status('DOWN'));
    unacknowledge('gemini');
    expect(ackOf(status('DOWN'))).toBeUndefined();
  });
});
