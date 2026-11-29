import React, { lazy, Suspense, useEffect, useId, useRef, useState } from 'react';
import { Check, Crosshair, Loader2, MapPin, Search } from 'lucide-react';
import { apartmentApi, GeoPlace } from '../../api/apartmentApi.js';

const MiniMapPreview = lazy(() => import('./MiniMapPreview.js').then((m) => ({ default: m.MiniMapPreview })));

const DEBOUNCE_MS = 350;
// Link Google Maps / Plus Code → giải mã 1 lần (Story 20.4), không gợi ý theo từng phím
// Story 23.2: so không dấu ("my an 2" khớp "Mỹ An 2") — mỗi ký tự gập thành đúng 1 ký tự → vị trí khớp giữ nguyên
const fold = (char: string) => char.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').toLowerCase();
const Highlight: React.FC<{ text: string; query: string }> = ({ text, query }) => {
  const folded = [...text].map(fold).join('');
  const needle = [...query.trim()].map(fold).join('');
  const at = needle ? folded.indexOf(needle) : -1;
  if (at < 0 || folded.length !== text.length) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <strong className="font-bold text-slate-950">{text.slice(at, at + needle.length)}</strong>
      {text.slice(at + needle.length)}
    </>
  );
};
const isLinkOrPlusCode = (text: string) => /^https?:\/\//i.test(text) || /^[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3}/i.test(text);

interface AddressSearchFieldProps {
  onPick: (place: GeoPlace, query: string) => void; // Điền sẵn ô trống (đường / phường / khu vực / link)
  // Không truyền 2 hàm dưới → không hiện bản đồ thu nhỏ xác nhận (VD ô tìm trên bản đồ Bảng hàng — Story 22.6)
  onConfirm?: (coordinates: [number, number]) => void; // "Đúng vị trí" → vị trí chính xác
  onAdjust?: (coordinates: [number, number]) => void; // Mở bản đồ lớn để chỉnh
  placeholder?: string;
  kind?: 'street'; // Story 23.2: trang Bản đồ — chỉ gợi ý đường / kiệt / số nhà
  minChars?: number;
}

/**
 * Story 21.1: tìm địa chỉ ngay trong form — gợi ý khi ngừng gõ 350ms (Photon), chọn → điền ô + bản đồ thu nhỏ để xác nhận.
 * Combobox chuẩn ARIA (↑ ↓ Enter, Esc). Enter luôn bị chặn vì ô nằm trong form Thêm căn.
 */
export const AddressSearchField: React.FC<AddressSearchFieldProps> = ({ onPick, onConfirm, onAdjust, placeholder = 'Tìm địa chỉ: tên đường, tòa nhà hoặc dán link Google Maps', kind, minChars = 3 }) => {
  const listId = useId();
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState<GeoPlace[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [picked, setPicked] = useState<GeoPlace | null>(null);
  const skipNext = useRef(false); // Vừa chọn gợi ý → ô hiện tên gợi ý, không gợi ý lại

  useEffect(() => {
    const text = query.trim();
    if (skipNext.current || text.length < minChars || isLinkOrPlusCode(text)) {
      skipNext.current = false;
      setOpen(false);
      setLoading(false); // Request cũ có thể vừa bị hủy giữa chừng
      return;
    }
    const controller = new AbortController(); // Gõ tiếp → hủy request cũ, kết quả cũ không đè kết quả mới
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const found = await apartmentApi.suggestGeo(text, controller.signal, kind);
        setPlaces(found);
        setActive(-1);
        setMessage(found.length ? '' : 'Không thấy — thử tên đường khác, hoặc đặt ghim trên bản đồ');
        setOpen(true);
      } catch (err: any) {
        if (controller.signal.aborted) return;
        setMessage(err.response?.data?.message || 'Không tải được gợi ý — bạn vẫn nhập tay được');
        setOpen(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, kind, minChars]);

  const pick = (place: GeoPlace) => {
    skipNext.current = true;
    setQuery(place.label);
    setOpen(false);
    if (onConfirm) setPicked(place);
    onPick(place, query.trim());
  };

  // Link / Plus Code: giải mã khi bấm Enter
  const resolveLink = async () => {
    setLoading(true);
    setMessage('');
    try {
      const [place] = await apartmentApi.searchGeo(query.trim());
      if (place) return pick(place);
      setMessage('Không đọc được vị trí từ link — hãy đặt ghim trên bản đồ');
      setOpen(true);
    } catch (err: any) {
      setMessage(err.response?.data?.message || 'Dịch vụ bản đồ đang bận, thử lại sau');
      setOpen(true);
    } finally {
      setLoading(false);
    }
  };

  // Bấm 1 trong 2 nút dưới bản đồ thu nhỏ → báo form rồi ẩn bản đồ thu nhỏ
  const finish = (action?: (coordinates: [number, number]) => void) => {
    if (!picked || !action) return;
    action(picked.coordinates);
    setPicked(null);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setOpen(false);
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (places.length) setActive((i) => (i + (e.key === 'ArrowDown' ? 1 : places.length - 1)) % places.length);
      setOpen(true);
    } else if (e.key === 'Enter') {
      e.preventDefault(); // Không gửi form Thêm căn
      if (isLinkOrPlusCode(query.trim())) resolveLink();
      else if (open && places[active >= 0 ? active : 0]) pick(places[active >= 0 ? active : 0]);
    }
  };

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" aria-hidden />
        <input
          type="search"
          role="combobox"
          aria-label="Tìm địa chỉ"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          enterKeyHint="search"
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPicked(null);
          }}
          onKeyDown={onKeyDown}
          onBlur={() => setTimeout(() => setOpen(false), 150)} // Chờ chạm vào gợi ý kịp xử lý
          placeholder={placeholder}
          className="w-full h-11 pl-9 pr-10 text-base text-slate-900 placeholder:text-slate-500 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        {loading && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 animate-spin motion-reduce:animate-none" aria-label="Đang tìm" />}

        {open && (
          <ul id={listId} role="listbox" className="absolute z-20 inset-x-0 top-full mt-1 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
            {places.map((place, index) => (
              <li
                key={`${place.label}-${place.coordinates.join(',')}`}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === active}
                onMouseDown={(e) => e.preventDefault()} // Giữ focus ô nhập, không đóng danh sách trước khi chọn
                onClick={() => pick(place)}
                className={`min-h-[44px] flex items-start gap-2 px-3 py-2 cursor-pointer ${index === active ? 'bg-indigo-50' : 'active:bg-slate-100'}`}
              >
                <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-slate-500" aria-hidden />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-slate-800 truncate">
                    <Highlight text={place.label.replace(/^Đường\s+/i, '')} query={query} />
                  </span>
                  {place.detail && <span className="block text-xs text-slate-600 truncate">{place.detail}</span>}
                </span>
              </li>
            ))}
            {message && <li role="status" className="px-3 py-2.5 text-sm text-slate-700">{message}</li>}
          </ul>
        )}
      </div>

      {picked && (
        <div className="space-y-2">
          <Suspense fallback={<div className="h-40 rounded-xl bg-slate-100 animate-pulse motion-reduce:animate-none" />}>
            <MiniMapPreview coordinates={picked.coordinates} />
          </Suspense>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => finish(onConfirm)} className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold active:bg-indigo-700 transition-colors duration-100">
              <Check className="w-4 h-4" aria-hidden /> Đúng vị trí
            </button>
            <button type="button" onClick={() => finish(onAdjust)} className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 active:bg-slate-100 transition-colors duration-100">
              <Crosshair className="w-4 h-4" aria-hidden /> Chỉnh trên bản đồ
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
