import React, { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { apartmentApi, LeaseInput } from '../../api/apartmentApi.js';
import { LeaseFormSheet } from './LeaseFormSheet.js';
import { STATUS_ORDER, STATUS_STYLE } from '../../utils/statusStyle.js';
import { animateSpring, prefersReducedMotion, rubberband } from '../../utils/spring.js';
import { nearestSegment } from '../../utils/statusSlider.js';
import { Button } from '../ui/Button.js';
import { Input } from '../ui/Input.js';

type Status = 'AVAILABLE' | 'UPCOMING' | 'DEPOSITED' | 'RENTED';

interface StatusBadgeProps {
  apartmentId: string;
  status: Status;
  availableDate?: string;
  canEdit: boolean; // Chỉ Manager hoặc Admin mới đổi được trạng thái
  onStatusUpdated?: (newStatus: Status, newDate?: string) => void;
}

const TAP_SLOP_PX = 6; // Dịch ít hơn → coi là chạm, không phải kéo
const toDateInput = (iso?: string) => (iso ? new Date(iso).toISOString().split('T')[0] : '');
const upcomingText = (date?: string) => (date ? `Trống từ ${new Date(date).toLocaleDateString('vi-VN')}` : '');

/**
 * Đổi trạng thái căn (Story 2.2 → 28.1 AC7): thanh trượt 4 ô "Trống | Sắp trống | Đã cọc | Đã thuê".
 * Chạm 1 ô = đổi ngay; hoặc kéo nút bám tay 1:1, thả ra chạy lò xo về ô gần nhất (có tính quán tính).
 * Sắp trống cần ngày, Đã thuê mở form hợp đồng — bấm Hủy thì nút trượt về chỗ cũ. Đổi xong có "Hoàn tác" 5 giây.
 */
export const StatusBadge: React.FC<StatusBadgeProps> = ({ apartmentId, status, availableDate, canEdit, onStatusUpdated }) => {
  const [current, setCurrent] = useState({ status, date: toDateInput(availableDate) });
  const [position, setPositionState] = useState(STATUS_ORDER.indexOf(status)); // Đơn vị: ô (0..3), số lẻ khi đang kéo
  const positionRef = useRef(position); // Vị trí đang hiện — lò xo / cử chỉ luôn bắt đầu từ đây
  const [pending, setPending] = useState<'UPCOMING' | 'RENTED' | null>(null);
  const [upcomingDate, setUpcomingDate] = useState(current.date);
  const [saving, setSaving] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const stopSpring = useRef<() => void>();
  const gesture = useRef<{ startX: number; startPos: number; onThumb: boolean; moved: boolean; samples: { x: number; t: number }[] } | null>(null);

  const setPosition = (value: number) => {
    positionRef.current = value;
    setPositionState(value);
  };
  // Đo theo vùng bên trong thanh (bỏ viền 1px + đệm 4px mỗi bên) — khớp đúng 4 ô của grid
  const segmentWidth = () => ((trackRef.current?.clientWidth ?? 8) - 8) / STATUS_ORDER.length;
  const localX = (e: React.PointerEvent<HTMLDivElement>) => e.clientX - e.currentTarget.getBoundingClientRect().left - 5;

  // Chạy lò xo từ vị trí đang hiện → ô đích; giảm chuyển động thì nhảy thẳng
  const glideTo = (index: number, velocityPxPerMs = 0) => {
    stopSpring.current?.();
    const width = segmentWidth();
    if (width <= 0 || prefersReducedMotion()) return setPosition(index);
    stopSpring.current = animateSpring(positionRef.current * width, index * width, velocityPxPerMs, (px) => setPosition(px / width), undefined, 0.3);
  };

  // Trạng thái đổi từ máy khác (Story 11.4)
  useEffect(() => {
    setCurrent({ status, date: toDateInput(availableDate) });
    if (!gesture.current) glideTo(STATUS_ORDER.indexOf(status));
  }, [status, availableDate]);
  useEffect(() => () => stopSpring.current?.(), []);

  const save = async (next: Status, date?: string, lease?: LeaseInput, isUndo = false) => {
    const previous = current;
    setSaving(true);
    try {
      await apartmentApi.updateStatus(apartmentId, { status: next, availableDate: date ? new Date(date).toISOString() : undefined, lease });
      setCurrent({ status: next, date: date ?? '' });
      setPending(null);
      glideTo(STATUS_ORDER.indexOf(next));
      onStatusUpdated?.(next, date);
      if (!isUndo) {
        toast.success(`Đã đổi sang "${STATUS_STYLE[next].label}"`, {
          duration: 5000,
          action: { label: 'Hoàn tác', onClick: () => save(previous.status, previous.date || undefined, undefined, true) },
        });
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Lỗi cập nhật trạng thái');
      glideTo(STATUS_ORDER.indexOf(previous.status));
    } finally {
      setSaving(false);
    }
  };

  // Chọn 1 ô: Sắp trống / Đã thuê cần nhập thêm, ô khác lưu ngay
  const choose = (index: number, velocityPxPerMs = 0) => {
    const next = STATUS_ORDER[index];
    glideTo(index, velocityPxPerMs);
    if (next === current.status && next !== 'UPCOMING') return setPending(null);
    if (next === 'UPCOMING' || next === 'RENTED') return setPending(next); // Chọn lại Sắp trống = đổi ngày
    setPending(null);
    save(next);
  };

  const cancelPending = () => {
    setPending(null);
    glideTo(STATUS_ORDER.indexOf(current.status));
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (saving || e.button !== 0) return;
    stopSpring.current?.(); // Chụp lại giữa chừng: kéo tiếp từ chỗ nút đang đứng
    const width = segmentWidth();
    const x = localX(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = {
      startX: e.clientX,
      startPos: positionRef.current,
      onThumb: x >= positionRef.current * width && x <= (positionRef.current + 1) * width,
      moved: false,
      samples: [{ x: e.clientX, t: e.timeStamp }],
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g) return;
    const dx = e.clientX - g.startX;
    if (!g.moved && Math.abs(dx) < TAP_SLOP_PX) return;
    g.moved = true;
    g.samples = [...g.samples.slice(-4), { x: e.clientX, t: e.timeStamp }];
    if (!g.onThumb) return; // Kéo từ ô khác: chỉ chọn ô nơi thả tay
    const width = segmentWidth();
    const max = (STATUS_ORDER.length - 1) * width;
    const raw = g.startPos * width + dx;
    // Quá 2 đầu → đi chậm dần như dây chun thay vì dừng cứng
    const px = raw < 0 ? rubberband(raw, width) : raw > max ? max + rubberband(raw - max, width) : raw;
    setPosition(px / width);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    const width = segmentWidth();
    const x = localX(e);
    const underFinger = Math.min(STATUS_ORDER.length - 1, Math.max(0, Math.floor(x / width)));
    if (!g.moved || !g.onThumb) return choose(underFinger);
    const first = g.samples[0];
    const last = g.samples[g.samples.length - 1];
    // Dừng tay > 80ms rồi mới thả → không còn quán tính
    const velocity = last.t > first.t && e.timeStamp - last.t < 80 ? (last.x - first.x) / (last.t - first.t) : 0;
    choose(nearestSegment(positionRef.current * width, velocity, width, STATUS_ORDER.length), velocity);
  };

  // Bàn phím: mũi tên trái / phải đổi ô (radiogroup chuẩn)
  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step || saving) return;
    e.preventDefault();
    const index = Math.min(STATUS_ORDER.length - 1, Math.max(0, STATUS_ORDER.indexOf(pending ?? current.status) + step));
    choose(index);
    (e.currentTarget.parentElement?.children[index + 1] as HTMLElement | undefined)?.focus(); // +1: bỏ qua nút trượt
  };

  if (!canEdit) {
    const style = STATUS_STYLE[current.status];
    return (
      <span className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full border text-sm font-semibold ${style.soft}`}>
        <span className={`w-2 h-2 rounded-full ${style.dot}`} aria-hidden />
        {current.status === 'UPCOMING' && current.date ? upcomingText(current.date) : style.label}
      </span>
    );
  }

  const activeIndex = Math.min(STATUS_ORDER.length - 1, Math.max(0, Math.round(position)));
  const checked = pending ?? current.status;

  return (
    <div className="w-full max-w-md space-y-2">
      <div
        ref={trackRef}
        role="radiogroup"
        aria-label="Trạng thái phòng"
        aria-busy={saving || undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          gesture.current = null;
          glideTo(STATUS_ORDER.indexOf(checked));
        }}
        className={`relative grid grid-cols-4 h-11 p-1 rounded-full bg-slate-100 border border-slate-200 select-none touch-pan-y cursor-pointer ${saving ? 'opacity-60' : ''}`}
      >
        {/* Nút trượt: chỉ đổi transform → mượt 60fps; màu theo ô đang nằm dưới */}
        <span
          aria-hidden
          className={`absolute top-1 bottom-1 left-1 rounded-full shadow-sm transition-colors duration-150 ${STATUS_STYLE[STATUS_ORDER[activeIndex]].solid}`}
          style={{ width: 'calc((100% - 0.5rem) / 4)', transform: `translateX(${position * 100}%)` }}
        />
        {STATUS_ORDER.map((key, index) => (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={checked === key}
            tabIndex={checked === key ? 0 : -1}
            disabled={saving}
            onKeyDown={onKeyDown}
            onClick={(e) => e.detail === 0 && choose(index)} // Chỉ nhận Enter / Space; chạm & chuột đã xử lý ở pointerup
            className={`relative z-10 rounded-full text-sm font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ${
              index === activeIndex ? STATUS_STYLE[key].solid.split(' ')[1] : 'text-slate-700'
            }`}
          >
            {STATUS_STYLE[key].label}
          </button>
        ))}
      </div>

      {current.status === 'UPCOMING' && current.date && pending !== 'UPCOMING' && <p className="text-sm text-amber-900">{upcomingText(current.date)}</p>}

      {pending === 'UPCOMING' && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-2 animate-in fade-in duration-200 motion-reduce:animate-none">
          <Input
            label="Ngày dự kiến khách cũ chuyển đi"
            type="date"
            autoFocus
            value={upcomingDate}
            min={toDateInput(new Date().toISOString())}
            onChange={(e) => setUpcomingDate(e.target.value)}
          />
          <div className="flex gap-2">
            <Button className="flex-1" disabled={!upcomingDate} loading={saving} onClick={() => save('UPCOMING', upcomingDate)}>Xác nhận Sắp trống</Button>
            <Button variant="outline" onClick={cancelPending}>Hủy</Button>
          </div>
        </div>
      )}
      {/* Story 11.5: Đã cho thuê → nhập hợp đồng để hệ thống nhắc tái ký (có thể Bỏ qua); đóng form = trả nút về chỗ cũ */}
      {pending === 'RENTED' && <LeaseFormSheet onSubmit={(lease) => save('RENTED', undefined, lease)} onClose={cancelPending} />}
    </div>
  );
};
