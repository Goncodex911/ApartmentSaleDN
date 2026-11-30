import React, { useEffect, useId, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import { apartmentApi, StreetSuggestion } from '../../api/apartmentApi.js';
import { toAscii } from '../../utils/listingEn.js';

const DEBOUNCE_MS = 250;

interface StreetSearchInputProps {
  value: string;
  onChange: (text: string) => void;
  onPick: (street: string) => void; // Chọn gợi ý → tìm ngay theo tên đường
  className: string;
}

// In đậm phần khớp (không phân biệt dấu): mỗi chữ có dấu đổi ra đúng 1 chữ không dấu → vị trí 2 chuỗi trùng nhau
function Highlight({ text, typed }: { text: string; typed: string }) {
  const plain = [...text].map((ch) => toAscii(ch).toLowerCase()).join('');
  const key = toAscii(typed.trim()).toLowerCase();
  const at = key ? plain.indexOf(key) : -1;
  if (at < 0 || plain.length !== text.length) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <strong className="font-semibold text-slate-900">{text.slice(at, at + key.length)}</strong>
      {text.slice(at + key.length)}
    </>
  );
}

/**
 * Story 25.3: ô tìm Bảng hàng + gợi ý tên đường có trong kho ("An Thượng 26 · 4 căn").
 * Gõ ≥ 2 chữ, ngừng 250ms → gọi API (gõ tiếp thì hủy request cũ); ↑ ↓ Enter chọn, Esc / rời ô là đóng.
 */
export const StreetSearchInput: React.FC<StreetSearchInputProps> = ({ value, onChange, onPick, className }) => {
  const [items, setItems] = useState<StreetSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const typing = useRef(false); // Chỉ gợi ý khi người dùng đang gõ (không bật lại sau khi chọn / xóa)
  const listId = useId();

  useEffect(() => {
    const text = value.trim();
    if (!typing.current || text.length < 2) return setOpen(false);
    const controller = new AbortController();
    const timer = setTimeout(() => {
      apartmentApi
        .suggestStreets(text, controller.signal)
        .then((found) => {
          setItems(found);
          setActive(-1);
          setOpen(found.length > 0); // Không có gợi ý → không hiện khung trống
        })
        .catch(() => setOpen(false)); // Lỗi / bị hủy: ô tìm vẫn dùng bình thường
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  const pick = (street: string) => {
    typing.current = false;
    setOpen(false);
    onPick(street);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open) return;
    if (e.key === 'Escape') setOpen(false);
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length);
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault(); // Không gửi form với chữ đang gõ dở
      pick(items[active].street);
    } else if (e.key === 'Enter') setOpen(false);
  };

  return (
    <>
      <input
        type="search"
        enterKeyHint="search"
        value={value}
        onChange={(e) => {
          typing.current = true;
          onChange(e.target.value);
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
        placeholder="VD: studio Hải Châu dưới 6tr"
        aria-label="Tìm căn hộ"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        className={className}
      />
      {open && (
        <ul id={listId} role="listbox" aria-label="Gợi ý tên đường" className="absolute inset-x-0 top-full mt-1 z-30 py-1 bg-white border border-slate-200 rounded-xl shadow-float animate-fade-in overflow-hidden">
          {items.map((item, i) => (
            <li
              key={item.street}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()} // Giữ con trỏ trong ô → không đóng trước khi chọn
              onClick={() => pick(item.street)}
              className={`min-h-[44px] px-3 flex items-center gap-2 text-sm text-slate-700 cursor-pointer ${i === active ? 'bg-indigo-50' : 'hover:bg-slate-50'}`}
            >
              <MapPin className="w-4 h-4 shrink-0 text-slate-500" aria-hidden />
              <span className="flex-1 truncate">
                <Highlight text={item.street} typed={value} />
              </span>
              <span className="shrink-0 text-xs text-slate-600 tabular-nums">{item.count} căn</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
};
