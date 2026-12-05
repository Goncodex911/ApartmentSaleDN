import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertOctagon } from 'lucide-react';
import { ServiceStatus, adminApi } from '../../api/adminApi.js';
import { HEALTH_CHANGED } from './adminNav.js';
import { SERVICE_INFO } from './serviceGuides.js';
import { ackOf, acknowledge, clearRecovered } from './incidentAck.js';

// Story 29.2/29.3: lỗi do nhà cung cấp chặn IP máy chủ theo vùng — thay key không giúp được
const REGION_BLOCKED = /location is not supported|chặn IP|chặn vùng/i;

function incidentText(item: ServiceStatus, all: ServiceStatus[]): string {
  if (item.state === 'KEY_INVALID') return 'API key không hợp lệ hoặc hết hạn. Kiểm tra và thay key để tránh gián đoạn.';
  if (!REGION_BLOCKED.test(item.message ?? '')) return 'không kết nối được. Kiểm tra cấu hình để tránh gián đoạn.';
  const groqCovers = item.service === 'gemini' && all.some((other) => other.service === 'groq' && other.state === 'OK');
  return `bị nhà cung cấp chặn theo vùng máy chủ (Render), không phải lỗi key.${groqCovers ? ' AI dự phòng Groq đang xử lý thay.' : ''}`;
}

/**
 * Story 16.8a: dải cảnh báo đỏ đầu khu Quản trị khi có dịch vụ Lỗi / Cần thay key. Tự ẩn khi dịch vụ hết lỗi.
 * Story 29.3: bấm "Đã biết" → ẩn dòng đó (vẫn xem / xử lý ở trang Sức khỏe hệ thống); sự cố mới → hiện lại.
 */
export const IncidentBanner: React.FC = () => {
  const [services, setServices] = useState<ServiceStatus[]>([]);
  useEffect(() => {
    const load = () =>
      adminApi
        .healthStatus()
        .then(({ services: list }) => {
          clearRecovered(list);
          setServices(list); // Mảng mới mỗi lần tải → bấm "Đã biết" (phát HEALTH_CHANGED) cũng vẽ lại
        })
        .catch(() => undefined); // Lỗi tải trạng thái không chặn trang quản trị
    load();
    window.addEventListener(HEALTH_CHANGED, load);
    return () => window.removeEventListener(HEALTH_CHANGED, load);
  }, []);

  const incidents = services.filter((item) => (item.state === 'DOWN' || item.state === 'KEY_INVALID') && !ackOf(item));
  if (!incidents.length) return null;
  return (
    <div role="alert" className="mx-4 mt-3 p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 max-w-5xl lg:mx-auto">
      <AlertOctagon className="w-5 h-5 mt-0.5 text-rose-700 shrink-0" aria-hidden />
      <div className="flex-1 min-w-0 text-sm text-rose-900 space-y-1">
        {incidents.map((item) => (
          <div key={item.service} className="flex flex-wrap items-center justify-between gap-x-3">
            <p className="min-w-0 flex-1">
              <strong>{SERVICE_INFO[item.service].label}</strong> {incidentText(item, services)}
            </p>
            <button
              type="button"
              onClick={() => acknowledge(item)}
              className="min-h-[44px] px-3 rounded-xl font-semibold text-rose-800 hover:bg-rose-100 active:bg-rose-200 transition-colors duration-100"
            >
              Đã biết
            </button>
          </div>
        ))}
        <Link to="/admin/health" className="inline-flex items-center min-h-[44px] font-semibold text-rose-800 underline">Xem Sức khỏe hệ thống</Link>
      </div>
    </div>
  );
};
