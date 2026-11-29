import React, { Suspense, lazy, useState } from 'react';
import { formatVnd } from '../../utils/format.js';
import { imageCors } from '../../utils/offlineCache.js';
import { splitMedia, videoPoster } from '../../utils/media.js';
import { Apartment } from '../../api/apartmentApi.js';
import { User } from '../../api/authApi.js';
import { StatusBadge } from './StatusBadge.js';
import { ListingHealthSection } from './ListingHealthSection.js';
import { LeaseSection } from './LeaseSection.js';
import { DetailActionBar } from './DetailActionBar.js';
import { Lang, getShareLang, setShareLang } from '../../utils/shareLang.js';
import { X, MapPin, Maximize2, AlertTriangle } from 'lucide-react';
import { Button } from '../ui/Button.js';
import { SheetGrabber, SheetModal } from '../layout/SheetModal.js';
import { marketLabels, missingText, roomParts, usdText, zoneText } from '../../utils/apartmentLabels.js';
import { amenityLabels } from '../../utils/amenities.js';

interface ApartmentDetailModalProps {
  apartment: Apartment | null;
  currentUser: User | null;
  canManage: boolean;
  onClose: () => void;
  onStatusUpdated?: (newStatus: any, newDate?: string) => void;
  onEdit?: (apartment: Apartment) => void; // Quản lý/Admin: sửa & xóa (đã chuyển từ thẻ danh sách vào đây)
  onDelete?: (apartmentId: string) => void;
}

// Story 12.4: trình xem ảnh toàn màn hình tải riêng khi chạm ảnh lần đầu
const MediaLightbox = lazy(() => import('../media/MediaLightbox.js'));
const SuggestMissingInfoSheet = lazy(() => import('./SuggestMissingInfoSheet.js').then((m) => ({ default: m.SuggestMissingInfoSheet }))); // Story 21.7

const FURNISHING_LABEL = { FULL: 'Full đồ', BASIC: 'Đồ cơ bản', EMPTY: 'Nhà trống' } as const;

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="text-sm font-semibold text-slate-900 mb-2">{children}</h3>
);

// Chi tiết căn hộ: toàn màn hình trên điện thoại, hộp thoại trên máy tính. Nút chia sẻ ghim ở cuối.
export const ApartmentDetailModal: React.FC<ApartmentDetailModalProps> = ({
  apartment,
  currentUser,
  canManage,
  onClose,
  onStatusUpdated,
  onEdit,
  onDelete,
}) => {
  // Hook phải gọi trước mọi lệnh return (Rules of Hooks); trang cha đặt key theo _id nên state reset khi đổi căn
  const [activeImage, setActiveImage] = useState(apartment ? splitMedia(apartment).images[0] || '' : '');
  const [shareLang, setShareLangState] = useState<Lang>(getShareLang); // Story 7.3: nhớ lựa chọn cho lần sau
  const [lightboxAt, setLightboxAt] = useState<number | null>(null); // Story 12.4: ảnh đang mở toàn màn hình
  const [suggest, setSuggest] = useState<'open' | 'sent' | null>(null); // Story 21.7: CTV đề xuất bổ sung
  if (!apartment) return null;

  const { attributes, fees, location, ownerContact } = apartment;
  const isCtv = currentUser?.role === 'COLLABORATOR';
  // Nội bộ: địa chỉ đủ số nhà + phường; Set bỏ tên trùng (khu vực "Ngũ Hành Sơn" = quận Ngũ Hành Sơn)
  const fullAddress = [...new Set([location.address, location.ward, zoneText(location), location.district, location.city].filter(Boolean))].join(', ');
  const { images: photos, videos } = splitMedia(apartment); // Story 10.2: video cũ lỡ nằm trong images → mục Video
  const sendablePhotos = photos.filter((url) => !apartment.hiddenImages?.includes(url)); // Bỏ ảnh có SĐT nguồn cũ (Story 5.2)
  const hiddenImageCount = photos.length - sendablePhotos.length;

  const facts = [
    ...roomParts(attributes),
    `${attributes.bathrooms} WC`,
    attributes.area && `${attributes.area}m²`,
    FURNISHING_LABEL[attributes.furnishing],
    ...amenityLabels(apartment), // Story 8.5: tên tiếng Anh từ danh mục chung
    ...marketLabels(apartment),
  ].filter(Boolean) as string[];
  const feeText = [
    fees?.electricity && `Điện ${formatVnd(fees.electricity)}/kWh`,
    fees?.water && `Nước ${formatVnd(fees.water)}`,
    fees?.service && `Dịch vụ ${formatVnd(fees.service)}/tháng`,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    // Story 24.6: trượt lên / vuốt xuống để đóng trên điện thoại (SheetModal)
    <SheetModal onClose={onClose}>
      {({ handleProps, contentRef, close }) => (
        <>
          <div {...handleProps} className="shrink-0 border-b border-slate-100 touch-none select-none">
            <SheetGrabber />
            <div className="flex items-center justify-between gap-2 px-2 h-12 sm:h-14">
              <button onClick={close} aria-label="Đóng" className="w-11 h-11 flex items-center justify-center text-slate-500 hover:text-slate-800">
                <X className="w-5 h-5" />
              </button>
              {canManage && (
                <div className="flex items-center">
                  {onEdit && (
                    <Button variant="ghost" onClick={() => onEdit(apartment)}>Sửa</Button>
                  )}
                  {onDelete && (
                    <Button variant="ghost" onClick={() => onDelete(apartment._id)} className="text-rose-700 hover:bg-rose-50">Xóa</Button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* min-h-0 / min-w-0: không để ảnh, video lớn đẩy khung rộng hơn màn hình hoặc đẩy thanh nút Gửi khách ra ngoài (Story 10.1) */}
          <div ref={contentRef} className="flex-1 min-h-0 min-w-0 overflow-y-auto overscroll-contain">
            {photos.length > 0 && (
              <div className="bg-slate-100">
                {/* Chạm ảnh → xem toàn màn hình, vuốt / phóng to 2 ngón (Story 12.4) */}
                <button type="button" onClick={() => setLightboxAt(Math.max(0, photos.indexOf(activeImage || photos[0])))} aria-label="Xem ảnh toàn màn hình" className="relative block w-full cursor-zoom-in">
                  <img src={activeImage || photos[0]} alt={apartment.title} crossOrigin={imageCors(activeImage || photos[0])} className="w-full aspect-[4/3] object-cover" style={{ viewTransitionName: 'apartment-photo' }} />
                  <span className="absolute right-2 bottom-2 w-9 h-9 flex items-center justify-center rounded-full bg-black/55 text-white" aria-hidden>
                    <Maximize2 className="w-4 h-4" />
                  </span>
                </button>
                {photos.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto scrollbar-none p-2 bg-white">
                    {photos.map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => setActiveImage(img)}
                        aria-label={`Ảnh ${idx + 1}`}
                        className={`w-14 h-14 shrink-0 rounded-lg overflow-hidden ring-2 ${activeImage === img ? 'ring-brand-accent' : 'ring-transparent opacity-70'}`}
                      >
                        <img src={img} alt="" crossOrigin={imageCors(img)} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {videos.length > 0 && (
              <div className="p-2 space-y-2 bg-white" aria-label="Video căn hộ">
                {videos.map((url) => (
                  // preload="none": chỉ tải video khi bấm phát — tiết kiệm 4G
                  <video key={url} src={url} poster={videoPoster(url)} controls playsInline preload="none" className="block w-full max-w-full aspect-video rounded-xl bg-black" />
                ))}
              </div>
            )}

            <div className="p-4 space-y-5">
              <div className="space-y-1.5">
                <h2 className="text-lg font-bold text-slate-900 leading-snug">{apartment.title}</h2>
                <p className="text-sm text-slate-500">
                  {fullAddress}
                </p>
                {/* Link map nội bộ (Story 8.3): mở app Google Maps để dẫn khách xem phòng.
                    Story 13.8: căn chỉ nhập địa chỉ (không có link) → mở tìm kiếm Google Maps theo địa chỉ */}
                {(location.mapUrl || location.address) && (
                  <a
                    href={location.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 h-11 px-4 rounded-xl border border-slate-200 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
                  >
                    <MapPin className="w-4 h-4" aria-hidden />
                    Mở Google Maps
                  </a>
                )}
                <div className="flex items-center gap-2 pt-1">
                  <StatusBadge
                    apartmentId={apartment._id}
                    status={apartment.status}
                    availableDate={apartment.availableDate}
                    canEdit={canManage}
                    onStatusUpdated={onStatusUpdated}
                  />
                </div>
              </div>

              {canManage && apartment.status === 'RENTED' && <LeaseSection apartment={apartment} onChanged={() => onStatusUpdated?.(apartment.status)} />}

              {/* Story 13.6: Chờ xác minh + Báo lỗi tin + báo lỗi đang mở (Quản lý) */}
              <ListingHealthSection apartment={apartment} isManager={!isCtv} canResolve={canManage} onChanged={() => onStatusUpdated?.(apartment.status)} />

              {/* Story 21.4: thông tin quan trọng còn thiếu — Quản lý bổ sung ngay; CTV đề xuất (Story 21.7) */}
              {apartment.missingFields?.length ? (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200">
                  <p className="flex items-center gap-1.5 text-sm font-medium text-amber-900">
                    <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden /> Còn thiếu: {missingText(apartment.missingFields)}
                  </p>
                  {onEdit ? (
                    <button type="button" onClick={() => onEdit(apartment)} className="shrink-0 min-h-[44px] px-3 rounded-lg text-sm font-semibold text-amber-900 underline underline-offset-2">
                      Bổ sung ngay
                    </button>
                  ) : suggest === 'sent' ? (
                    <span className="shrink-0 text-sm font-medium text-emerald-800">Đã gửi đề xuất</span>
                  ) : (
                    <button type="button" onClick={() => setSuggest('open')} className="shrink-0 min-h-[44px] px-3 rounded-lg text-sm font-semibold text-amber-900 underline underline-offset-2">
                      Đề xuất bổ sung
                    </button>
                  )}
                </div>
              ) : null}

              {apartment.needsReview && (
                <p className="px-3 py-2 rounded-xl bg-amber-50 text-sm text-amber-800">
                  Cần kiểm tra: {apartment.reviewReason || 'AI chưa chắc chắn thông tin của tin này'}. Bấm Sửa rồi Lưu để xác nhận.
                </p>
              )}

              <div>
                <p className="text-2xl font-bold text-slate-900">
                  {formatVnd(apartment.price)}
                  <span className="text-sm font-normal text-slate-500">/tháng</span>
                  {apartment.priceUsd && <span className="ml-2 text-base font-medium text-slate-500">{usdText(apartment.priceUsd)}</span>}
                </p>
                {feeText && <p className="text-sm text-slate-500 mt-1">{feeText}</p>}
              </div>

              <div className="flex flex-wrap gap-2">
                {facts.map((fact) => (
                  <span key={fact} className="px-3 py-1.5 rounded-full bg-slate-100 text-sm text-slate-700">{fact}</span>
                ))}
              </div>

              {apartment.description && (
                <div>
                  <SectionTitle>Mô tả</SectionTitle>
                  <p className="text-sm text-slate-600 whitespace-pre-line leading-relaxed">{apartment.description}</p>
                </div>
              )}

              {/* Thông tin chủ nhà — CTV chỉ thấy SĐT đã che (Story 1.2) */}
              <div>
                <SectionTitle>Chủ nhà / đầu mối</SectionTitle>
                {ownerContact?.phone ? (
                  <p className="text-sm text-slate-700">
                    {[ownerContact.name, ownerContact.phone].filter(Boolean).join(' · ')}
                    {isCtv && <span className="text-slate-500"> (đã ẩn số)</span>}
                  </p>
                ) : (
                  <p className="text-sm text-slate-600">
                    {ownerContact?.name && `${ownerContact.name} · `}Chưa có SĐT chủ (Nguồn liên kết / Đang cập nhật)
                  </p>
                )}
                {!isCtv && ownerContact?.note && <p className="mt-1 text-sm text-rose-700">Ghi chú riêng: {ownerContact.note}</p>}
              </div>

              {apartment.subListings && apartment.subListings.length > 0 && (
                <div>
                  <SectionTitle>Nguồn đăng gom chung ({apartment.subListings.length})</SectionTitle>
                  <ul className="divide-y divide-slate-100 text-sm">
                    {apartment.subListings.map((sub, idx) => (
                      <li key={idx} className="py-2 flex justify-between gap-2">
                        <span className="text-slate-700 truncate">
                          {sub.sourceName || sub.sourceType} · {sub.ownerContact?.phone || 'Chưa rõ SĐT'}
                        </span>
                        <span className="font-medium text-slate-900 shrink-0">{formatVnd(sub.price)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Chia sẻ 1-Click cho CTV (Epic 5) — thanh ghim đáy kính mờ (Story 12.6) */}
          <DetailActionBar
            apartment={apartment}
            currentUser={currentUser}
            sendablePhotos={sendablePhotos}
            hiddenImageCount={hiddenImageCount}
            canCallOwner={canManage}
            shareLang={shareLang}
            onShareLangChange={(lang) => { setShareLang(lang); setShareLangState(lang); }}
          />
          {/* Bảng con render qua portal: click trong đó lan theo cây React lên khung, không chạm nền mờ → không đóng chi tiết */}
          {suggest === 'open' && (
            <Suspense fallback={null}>
              <SuggestMissingInfoSheet apartment={apartment} onSent={() => setSuggest('sent')} onClose={() => setSuggest(null)} />
            </Suspense>
          )}
          {lightboxAt !== null && (
            <Suspense fallback={null}>
              <MediaLightbox items={[...photos, ...videos]} startIndex={lightboxAt} title={apartment.title} onClose={() => setLightboxAt(null)} />
            </Suspense>
          )}
        </>
      )}
    </SheetModal>
  );
};
