import React, { Suspense, lazy, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { List, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../components/layout/AppShell.js';
import { Apartment, MapPin, apartmentApi } from '../api/apartmentApi.js';
import { countActiveFilters, EMPTY_FILTERS, useFilterParams } from '../hooks/useApartmentSearch.js';
import { useTourSelection } from '../hooks/useTourSelection.js';
import { ActiveFilterChips } from '../components/apartment/ActiveFilterChips.js';
import { ApartmentDetailModal } from '../components/apartment/ApartmentDetailModal.js';
import { FilterSheet } from '../components/apartment/FilterSheet.js';
import { TourControls } from '../components/tour/TourControls.js';
import { tapFeedback } from '../utils/haptics.js';
import { formatVnd } from '../utils/format.js';
import { CountUp } from '../components/ui/CountUp.js';
import { setNavDirection } from '../utils/viewTransition.js';

const MapPanel = lazy(() => import('../components/map/MapPanel.js')); // Leaflet tải khi mở trang
const ApartmentModal = lazy(() => import('../components/apartment/ApartmentModal.js').then((m) => ({ default: m.ApartmentModal })));

/**
 * Story 23.1: trang Bản đồ riêng (/map) — bản đồ chiếm trọn màn hình giữa thanh trên và menu đáy.
 * Bộ lọc dùng chung với Bảng hàng qua URL (useFilterParams): đi / về giữ nguyên, tải lại / gửi link vẫn đúng.
 */
export const MapPage: React.FC = () => {
  const { user } = useApp();
  const isManager = user?.role === 'MANAGER' || user?.role === 'ADMIN';
  const navigate = useNavigate();
  const { filters, query, applyFilters, search, searchString } = useFilterParams();
  const [total, setTotal] = useState(0);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selected, setSelected] = useState<Apartment | null>(null);
  const [editing, setEditing] = useState<Apartment | null>(null);
  const tour = useTourSelection(); // Lựa chọn lưu sessionStorage → giữ khi chuyển Bảng hàng ↔ Bản đồ
  const filterCount = countActiveFilters(filters);

  const openById = (id: string) =>
    apartmentApi
      .getApartmentById(id)
      .then((res) => setSelected(res.data))
      .catch(() => toast.error('Không mở được căn hộ, vui lòng thử lại'));
  const tourAction = (pin: MapPin) => (
    <button
      type="button"
      onClick={() => {
        tapFeedback();
        if (!tour.toggle({ id: pin._id, label: formatVnd(pin.price) })) toast.warning('Tối đa 4 căn mỗi lộ trình');
      }}
      className="w-full h-11 rounded-xl border border-indigo-200 bg-indigo-50 text-sm font-semibold text-indigo-700"
    >
      {tour.isPicked(pin._id) ? 'Bỏ khỏi lộ trình' : 'Thêm vào lộ trình'}
    </button>
  );

  return (
    <>
      <main className="h-map-page flex flex-col">
        <div className="max-w-5xl w-full mx-auto px-4 pt-3 pb-2 space-y-2 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setNavDirection('back'); // Story 24.3: quay lại → trượt ra về phải
                navigate(`/apartments${searchString}`, { viewTransition: true });
              }}
              aria-label="Về Bảng hàng (giữ bộ lọc)"
              className="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 active:bg-slate-100 transition-colors duration-100"
            >
              <List className="w-5 h-5" aria-hidden />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="text-lg font-bold leading-tight text-slate-900">Bản đồ</h1>
              <p className="text-sm text-slate-600"><CountUp value={total} /> căn hộ</p>
            </div>
            <button
              type="button"
              onClick={() => setIsFilterOpen(true)}
              className={`h-11 px-3.5 flex items-center gap-1.5 rounded-xl border text-sm font-medium ${filterCount ? 'border-brand-accent bg-indigo-50 text-indigo-800' : 'border-slate-200 bg-white text-slate-700'}`}
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden />
              Lọc{filterCount > 0 && ` · ${filterCount}`}
            </button>
          </div>
          <ActiveFilterChips filters={filters} query={query} onApply={applyFilters} onClearQuery={() => search('')} />
        </div>

        <div className="flex-1 min-h-0 w-full max-w-5xl mx-auto sm:px-4 sm:pb-3">
          <Suspense fallback={<div className="h-full bg-slate-200/70 animate-pulse motion-reduce:animate-none" aria-busy="true" aria-label="Đang tải bản đồ" />}>
            <MapPanel
              filters={filters}
              query={query}
              hasFilters={filterCount > 0}
              onClearFilters={() => applyFilters(EMPTY_FILTERS)}
              onOpen={openById}
              pinActions={tourAction}
              onCount={setTotal}
              onFiltersChange={applyFilters}
            />
          </Suspense>
        </div>
      </main>

      <TourControls tour={tour} />
      {isFilterOpen && (
        <FilterSheet initial={filters} query={query} isManager={isManager} onClose={() => setIsFilterOpen(false)} onApply={(next) => { applyFilters(next); setIsFilterOpen(false); }} />
      )}
      <ApartmentDetailModal
        key={selected?._id}
        apartment={selected}
        currentUser={user}
        canManage={isManager}
        onClose={() => setSelected(null)}
        onEdit={isManager ? (apartment) => { setSelected(null); setEditing(apartment); } : undefined}
      />
      {editing && (
        <Suspense fallback={null}>
          <ApartmentModal initialData={editing} onClose={() => setEditing(null)} />
        </Suspense>
      )}
    </>
  );
};
