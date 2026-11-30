import React, { Suspense, lazy, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../components/layout/AppShell.js';
import { PullIndicator } from '../components/layout/PullIndicator.js';
import { StreetSearchInput } from '../components/apartment/StreetSearchInput.js';
import { usePullToRefresh } from '../hooks/usePullToRefresh.js';
import { tapFeedback } from '../utils/haptics.js';
import { Apartment, apartmentApi } from '../api/apartmentApi.js';
import { useApartmentSearch, EMPTY_FILTERS, countActiveFilters, applyRealtime, filtersToSearch } from '../hooks/useApartmentSearch.js';
import { APARTMENT_REALTIME, RealtimeMessage } from '../api/realtimeStream.js';
import { ActiveFilterChips } from '../components/apartment/ActiveFilterChips.js';
import { ApartmentCard } from '../components/apartment/ApartmentCard.js';
import { ApartmentDetailModal } from '../components/apartment/ApartmentDetailModal.js';
import { FilterSheet } from '../components/apartment/FilterSheet.js';
import { Search, SlidersHorizontal, X, Plus, RotateCcw } from 'lucide-react';
import { ListingsHeader, ListingView, readListingView, saveListingView } from '../components/apartment/ListingsHeader.js';
import { ApartmentCardSkeleton } from '../components/ui/Skeleton.js';
import { EmptyState } from '../components/ui/EmptyState.js';
import { useTourSelection } from '../hooks/useTourSelection.js';
import { TourControls } from '../components/tour/TourControls.js';
import { Button } from '../components/ui/Button.js';
import { formatVnd } from '../utils/format.js';
import { AnnouncementBanner } from '../components/layout/AnnouncementBanner.js';
import { MissingInfoBanner } from '../components/apartment/MissingInfoBanner.js';
import { useConfirm } from '../components/layout/ConfirmProvider.js';
import { toast } from 'sonner';
import { setNavDirection, withViewTransition } from '../utils/viewTransition.js';

// Story 19.11: form thêm / sửa căn tải khi mở
const ApartmentModal = lazy(() => import('../components/apartment/ApartmentModal.js').then((m) => ({ default: m.ApartmentModal })));

export const ApartmentsPage: React.FC = () => {
  const { user: currentUser, openQuickPaste, openSubmit } = useApp(); // AppShell: người dùng + hộp Nhập tin AI / Đăng tin dùng chung
  const [view, setView] = useState<ListingView>(readListingView);
  const confirm = useConfirm(); // Story 22.2
  const { apartments, liveTags, pagination, status, query, filters, aiSummary, search, applyFilters, setPage, reload, removeApartment, searchString } =
    useApartmentSearch();
  const pullState = usePullToRefresh(reload); // Story 9.4: kéo xuống ở đầu trang để tải lại (app đã cài)
  const location = useLocation();
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState(query);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedApartment, setSelectedApartment] = useState<Apartment | null>(null);
  const [editingApartment, setEditingApartment] = useState<Apartment | null | undefined>(undefined); // undefined = đóng form
  const tour = useTourSelection(); // Story 11.3: chọn căn dẫn khách (dùng chung danh sách & bản đồ)

  const pickForTour = (id: string, label: string) => {
    tapFeedback();
    if (!tour.toggle({ id, label })) toast.warning('Tối đa 4 căn mỗi lộ trình');
  };
  const changeView = (next: ListingView) => {
    tapFeedback();
    if (next === 'map') {
      setNavDirection('forward'); // Story 24.3: đi sâu → trượt vào từ phải
      return navigate(`/map${searchString}`, { viewTransition: true }); // Story 23.1: trang bản đồ riêng, mang theo bộ lọc
    }
    setView(next);
    saveListingView(next);
  };
  // Story 19.10: hộp chi tiết đang mở nhận cập nhật real-time theo mã căn (kể cả căn mở từ bản đồ, không có trong trang danh sách)
  const openedId = selectedApartment?._id;
  useEffect(() => {
    if (!openedId) return;
    const onRealtime = (event: Event) => {
      const { type, data } = (event as CustomEvent<RealtimeMessage>).detail;
      if (data.id !== openedId || (type !== 'apartment.status' && type !== 'apartment.price' && type !== 'apartment.flagged')) return;
      setSelectedApartment((current) => current && applyRealtime(current, data));
    };
    window.addEventListener(APARTMENT_REALTIME, onRealtime);
    return () => window.removeEventListener(APARTMENT_REALTIME, onRealtime);
  }, [openedId]);
  // Mở chi tiết theo mã căn (ghim bản đồ, thông báo nhắc tái ký): tải đủ thông tin rồi mở hộp chi tiết dùng chung
  const openById = (id: string) =>
    apartmentApi
      .getApartmentById(id)
      .then((res) => setSelectedApartment(res.data))
      .catch(() => toast.error('Không mở được căn hộ, vui lòng thử lại'));
  // Story 13.3: Quản lý mở thẻ → hiện ngay dữ liệu đang có, tải nền bản chi tiết (máy chủ ghi nhật ký xem SĐT chủ nhà)
  // Story 24.3: ảnh thẻ được chạm "phóng" thành ảnh chi tiết — chỉ 1 phần tử mang tên chuyển cảnh tại 1 thời điểm
  const cardPhoto = (id: string) => document.querySelector<HTMLElement>(`[data-photo-id="${CSS.escape(id)}"]`);
  const openApartment = (apartment: Apartment) => {
    const photo = cardPhoto(apartment._id);
    if (photo) photo.style.viewTransitionName = 'apartment-photo';
    withViewTransition(() => {
      if (photo) photo.style.viewTransitionName = '';
      setSelectedApartment(apartment);
    });
    if (!isManager) return;
    apartmentApi
      .getApartmentById(apartment._id)
      .then((res) => setSelectedApartment((current) => (current?._id === apartment._id ? res.data : current)))
      .catch(() => undefined); // Mất mạng: vẫn xem bản trong danh sách
  };
  // Mở sẵn 1 căn: bấm thông báo (Story 11.5, state) hoặc "Xem căn đã có" ở hộp thoại trùng mở tab mới /apartments?id=… (Story 14.8)
  const openApartmentId =
    (location.state as { openApartmentId?: string } | null)?.openApartmentId || new URLSearchParams(location.search).get('id') || undefined;
  useEffect(() => {
    if (!openApartmentId) return;
    // Xoá state & ?id để quay lại / tải lại không mở lần nữa — giữ bộ lọc trên URL (Story 23.1)
    navigate({ pathname: location.pathname, search: filtersToSearch(filters, query).toString() }, { replace: true, state: null });
    openById(openApartmentId);
  }, [openApartmentId]); // Chỉ chạy khi có mã căn mới
  // Story 21.6: bấm thông báo "Còn N căn thiếu thông tin" → bật sẵn bộ lọc
  const fromDigest = Boolean((location.state as { missingInfo?: boolean } | null)?.missingInfo);
  useEffect(() => {
    if (!fromDigest) return;
    applyFilters({ ...filters, missingInfo: true });
  }, [fromDigest]);

  // Đóng chi tiết: ảnh thu về đúng thẻ (nếu thẻ còn trên màn hình), xong thì gỡ tên chuyển cảnh khỏi thẻ
  const closeDetail = () => {
    const id = selectedApartment?._id;
    let photo: HTMLElement | null = null;
    withViewTransition(() => {
      setSelectedApartment(null);
      photo = id ? cardPhoto(id) : null;
      if (photo) photo.style.viewTransitionName = 'apartment-photo';
    }).then(() => photo && (photo.style.viewTransitionName = ''));
  };

  const isManager = currentUser?.role === 'MANAGER' || currentUser?.role === 'ADMIN';
  const gridClass = view === 'cards' ? 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3' : 'grid grid-cols-1 gap-2 lg:grid-cols-2';
  const filterCount = countActiveFilters(filters);

  const handleDelete = async (id: string) => {
    const ok = await confirm({ title: 'Chuyển căn vào Thùng rác?', description: 'Admin có thể khôi phục trong 30 ngày.', confirmText: 'Xóa căn', tone: 'danger' });
    if (!ok) return;
    try {
      await apartmentApi.deleteApartment(id);
      removeApartment(id);
      setSelectedApartment(null);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không xóa được căn hộ');
    }
  };

  const clearSearch = () => {
    setSearchText('');
    search('');
  };

  return (
    <>
      <PullIndicator {...pullState} />
      <main className="max-w-5xl mx-auto px-4 pt-4 pb-app space-y-3">
        <AnnouncementBanner /> {/* Story 16.9: thông báo chung từ Admin */}
        <MissingInfoBanner active={filters.missingInfo} onToggle={(on) => applyFilters({ ...filters, missingInfo: on })} refreshKey={pagination.total} />{/* Story 21.4 */}
        <ListingsHeader
          total={pagination.total}
          view={view}
          onViewChange={changeView}
          tourActive={tour.active}
          onToggleTour={() => (tour.active ? tour.cancel() : tour.setActive(true))}
          role={isManager ? 'manager' : currentUser ? 'ctv' : null}
          onAdd={() => setEditingApartment(null)}
          onQuickPaste={openQuickPaste}
          onSubmit={openSubmit}
        />

        {/* 1 ô tìm kiếm (hiểu câu tự nhiên) + nút Bộ lọc */}
        <div className="flex gap-2">
          <form className="relative flex-1" onSubmit={(e) => { e.preventDefault(); search(searchText); }}>
            <Search className="w-4 h-4 text-slate-600 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden />
            {/* Story 25.3: gợi ý tên đường có trong kho */}
            <StreetSearchInput
              value={searchText}
              onChange={setSearchText}
              onPick={(street) => { setSearchText(street); search(street); }}
              className="w-full h-11 pl-9 pr-9 text-base sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {searchText && (
              <button type="button" onClick={clearSearch} aria-label="Xóa tìm kiếm" className="absolute right-1 top-1/2 -translate-y-1/2 p-2 text-slate-600">
                <X className="w-4 h-4" />
              </button>
            )}
          </form>
          <button
            onClick={() => setIsFilterOpen(true)}
            className={`h-11 px-3.5 flex items-center gap-1.5 rounded-xl border text-sm font-medium ${
              filterCount ? 'border-brand-accent bg-indigo-50 text-indigo-800' : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden />
            Lọc{filterCount > 0 && ` · ${filterCount}`}
          </button>
        </div>

        <ActiveFilterChips filters={filters} query={query} aiSummary={aiSummary} onApply={applyFilters} onClearQuery={clearSearch} />

        {status === 'loading' ? (
          // Story 12.5: khung chờ đúng hình thẻ của kiểu xem đang chọn
          <div className={gridClass} aria-busy="true" aria-label="Đang tải bảng hàng">
            {[0, 1, 2, 3].map((i) => <ApartmentCardSkeleton key={i} layout={view === 'cards' ? 'card' : 'list'} />)}
          </div>
        ) : status === 'error' ? (
          <EmptyState art="offline" title="Không tải được bảng hàng" description="Vui lòng kiểm tra mạng rồi thử lại." action={<Button onClick={reload}>Thử lại</Button>} />
        ) : apartments.length === 0 ? (
          query || filterCount > 0 ? (
            <EmptyState
              art="empty"
              title="Không tìm thấy căn hộ phù hợp với bộ lọc hiện tại"
              description="Hãy thử giảm bớt tiện ích hoặc mở rộng tầm giá / bán kính tìm kiếm."
              action={<Button icon={RotateCcw} onClick={() => { clearSearch(); applyFilters(EMPTY_FILTERS); }}>Xóa tất cả bộ lọc</Button>}
            />
          ) : (
            <EmptyState
              title="Kho chưa có căn nào"
              description={isManager ? 'Thêm căn đầu tiên để CTV bắt đầu chào khách.' : 'Tìm được căn mới? Đăng tin để Quản lý duyệt.'}
              action={isManager ? <Button icon={Plus} onClick={() => setEditingApartment(null)}>Thêm căn</Button> : <Button icon={Plus} onClick={openSubmit}>Đăng tin</Button>}
            />
          )
        ) : (
          <div className={gridClass}>
            {apartments.map((apt, index) => (
              <ApartmentCard
                key={apt._id}
                enterIndex={index}
                apartment={apt}
                currentUser={currentUser}
                onOpen={openApartment}
                layout={view === 'cards' ? 'card' : 'list'}
                liveTag={liveTags[apt._id]}
                selection={
                  tour.active
                    ? {
                        selected: tour.isPicked(apt._id),
                        disabledReason: apt.location.coordinates?.length === 2 ? undefined : 'Chưa có vị trí',
                        onToggle: () => pickForTour(apt._id, formatVnd(apt.price)),
                      }
                    : undefined
                }
              />
            ))}
          </div>
        )}

        {pagination.totalPages > 1 && status === 'ready' && (
          <div className="flex items-center justify-center gap-3 pt-2">
            <Button variant="outline" disabled={pagination.page <= 1} onClick={() => setPage(pagination.page - 1)}>Trước</Button>
            <span className="text-sm text-slate-700">{pagination.page} / {pagination.totalPages}</span>
            <Button variant="outline" disabled={pagination.page >= pagination.totalPages} onClick={() => setPage(pagination.page + 1)}>Sau</Button>
          </div>
        )}
        {tour.active && <div className="h-16" aria-hidden />}
      </main>

      <TourControls tour={tour} />

      {isFilterOpen && (
        <FilterSheet initial={filters} query={query} isManager={isManager} onClose={() => setIsFilterOpen(false)} onApply={(next) => { applyFilters(next); setIsFilterOpen(false); }} />
      )}
      <ApartmentDetailModal
        key={selectedApartment?._id}
        // Lấy bản mới nhất trong danh sách → chi tiết đang mở cũng đổi trạng thái / giá theo thời gian thực (Story 11.4)
        apartment={selectedApartment && (apartments.find((item) => item._id === selectedApartment._id) || selectedApartment)}
        currentUser={currentUser}
        canManage={isManager}
        onClose={closeDetail}
        onStatusUpdated={reload}
        onEdit={(apt) => { setSelectedApartment(null); setEditingApartment(apt); }}
        onDelete={handleDelete}
      />
      {/* Chỉ mount modal khi mở → form reset mỗi lần mở */}
      {editingApartment !== undefined && (
        <Suspense fallback={null}>
          <ApartmentModal initialData={editingApartment} onClose={() => setEditingApartment(undefined)} onSuccess={reload} />
        </Suspense>
      )}
    </>
  );
};
