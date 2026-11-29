import { useEffect, useState } from 'react';
import { MatchedApartment, apartmentApi } from '../api/apartmentApi.js';
import { fromLocationForm, LocationFormValues } from '../components/apartment/LocationSection.js';

interface SoftCheckInput {
  enabled: boolean; // Chỉ CTV đăng tin mới (Quản lý có hộp xác nhận riêng khi lưu)
  title: string;
  price: string;
  location: LocationFormValues;
  propertyType: string;
  bedrooms: number | '';
  ownerPhone: string;
}

/**
 * Story 13.10 — AC1: CTV đang điền form → kiểm tra trùng lặp ngầm (chờ ngừng gõ 600ms) và trả căn nghi trùng để cảnh báo mềm.
 * CE-03.3: dữ liệu đổi → ẩn cảnh báo cũ ngay, hủy lần kiểm tra trước để kết quả cũ không ghi đè kết quả mới.
 * (Story 24.5: tách khỏi ApartmentModal để form giữ ≤ 300 dòng.)
 */
export function useSoftDuplicateCheck({ enabled, title, price, location, propertyType, bedrooms, ownerPhone }: SoftCheckInput) {
  const [softWarning, setSoftWarning] = useState<MatchedApartment | null>(null);

  useEffect(() => {
    setSoftWarning(null);
    const numPrice = Number(price);
    if (!enabled || !location.street.trim() || !(numPrice > 0)) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await apartmentApi.checkDuplicate({
          title: title.trim() || undefined,
          price: numPrice,
          location: fromLocationForm(location, undefined),
          attributes: { propertyType: propertyType || undefined, bedrooms: bedrooms !== '' ? bedrooms : undefined },
          ownerContact: { phone: ownerPhone.trim() || undefined },
        }, controller.signal);
        setSoftWarning(res.isDuplicate && res.matchedApartment ? res.matchedApartment : null);
      } catch {
        // Bị hủy hoặc lỗi mạng: kiểm tra ngầm không ảnh hưởng form
      }
    }, 600);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [enabled, location.street, location.houseNumber, location.zone, location.district, price, propertyType, bedrooms, title, ownerPhone]);

  return softWarning;
}
