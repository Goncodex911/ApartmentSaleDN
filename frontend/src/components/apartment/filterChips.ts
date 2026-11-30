import { ApartmentFilterValues, AMENITY_KEYS, AREA_RANGES } from '../../hooks/useApartmentSearch.js';
import { ROOM_TYPES, AMENITIES, STATUSES, NEEDS_LOCATION_LABEL } from './FilterSheet.js';
import { propertyTypeLabel, PropertyType } from '../../utils/danang.js';
import { priceRangeLabel } from '../../utils/priceInput.js';

export interface FilterChip {
  key: string;
  label: string;
  clear: Partial<ApartmentFilterValues>;
}

/** Chip các bộ lọc đang bật trên Bảng hàng — bấm × để bỏ từng lọc. */
export function activeChips(f: ApartmentFilterValues): FilterChip[] {
  const label = (list: { id: string; label: string }[], id: string) => list.find((item) => item.id === id)?.label || id;
  const chips: FilterChip[] = [];
  const price = priceRangeLabel(Number(f.minPrice) || 0, Number(f.maxPrice) || 0); // Story 25.6
  if (price) chips.push({ key: 'price', label: price, clear: { minPrice: '', maxPrice: '' } });
  if (f.areaRange) chips.push({ key: 'area', label: `Diện tích ${label(AREA_RANGES, f.areaRange)}`, clear: { areaRange: '' } });
  if (f.roomType) chips.push({ key: 'room', label: label(ROOM_TYPES, f.roomType), clear: { roomType: '' } });
  if (f.status) chips.push({ key: 'status', label: label(STATUSES, f.status), clear: { status: '' } });
  f.zones.forEach((zone) => chips.push({ key: `zone-${zone}`, label: zone, clear: { zones: f.zones.filter((z) => z !== zone) } }));
  f.propertyTypes.forEach((type) =>
    chips.push({ key: `type-${type}`, label: propertyTypeLabel(type as PropertyType) || type, clear: { propertyTypes: f.propertyTypes.filter((t) => t !== type) } })
  );
  if (f.missingInfo) chips.push({ key: 'missing-info', label: 'Thiếu thông tin', clear: { missingInfo: false } });
  if (f.needsLocation) chips.push({ key: 'needs-location', label: NEEDS_LOCATION_LABEL, clear: { needsLocation: false } });
  if (f.place) chips.push({ key: 'place', label: `Gần ${f.place.name} · ${f.radiusKm} km`, clear: { place: null } }); // Story 22.6
  if (f.landmark) chips.push({ key: 'lm', label: `${f.landmarkName || 'Điểm mốc'} · ${f.radiusKm} km`, clear: { landmark: '', landmarkName: '' } });
  AMENITY_KEYS.forEach((key) => {
    if (f[key]) chips.push({ key, label: AMENITIES.find((a) => a.key === key)!.label, clear: { [key]: false } });
  });
  return chips;
}
