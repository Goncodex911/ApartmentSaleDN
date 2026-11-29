import React, { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { apartmentApi } from '../../api/apartmentApi.js';
import { APARTMENTS_CHANGED } from '../../hooks/useApartmentSearch.js';

interface MissingInfoBannerProps {
  active: boolean; // Đang bật bộ lọc "Thiếu thông tin"
  onToggle: (on: boolean) => void;
  refreshKey: unknown; // Danh sách đổi → đếm lại
}

/**
 * Story 21.4: dải nhắc đầu Bảng hàng "12 căn còn thiếu thông tin · Xem" — đếm theo quyền xem của người dùng.
 * Không còn căn thiếu → ẩn; đang lọc → "Đang xem căn thiếu thông tin · Bỏ lọc".
 */
export const MissingInfoBanner: React.FC<MissingInfoBannerProps> = ({ active, onToggle, refreshKey }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let disposed = false;
    const load = () => apartmentApi.getMissingCount().then((result) => !disposed && setCount(result.total)).catch(() => undefined);
    load();
    window.addEventListener(APARTMENTS_CHANGED, load);
    return () => {
      disposed = true;
      window.removeEventListener(APARTMENTS_CHANGED, load);
    };
  }, [refreshKey]);

  if (!active && !count) return null;
  return (
    <button
      type="button"
      onClick={() => onToggle(!active)}
      className="w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-amber-200 bg-amber-50 text-left text-sm text-amber-900 cursor-pointer active:bg-amber-100 transition-colors duration-150"
    >
      <span className="flex items-center gap-1.5 font-medium">
        <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden />
        {active ? 'Đang xem căn thiếu thông tin' : `${count} căn còn thiếu thông tin`}
      </span>
      <span className="shrink-0 font-semibold underline underline-offset-2">{active ? 'Bỏ lọc' : 'Xem'}</span>
    </button>
  );
};
