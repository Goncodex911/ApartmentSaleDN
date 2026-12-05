import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Check } from 'lucide-react';
import { apartmentApi, LeaseInput } from '../../api/apartmentApi.js';
import { LeaseFormSheet } from './LeaseFormSheet.js';
import { STATUS_ORDER, STATUS_STYLE } from '../../utils/statusStyle.js';
import { usePressGestures } from '../../hooks/usePressGestures.js';
import { Button } from '../ui/Button.js';
import { Input } from '../ui/Input.js';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/shadcn/dropdown-menu';

type Status = 'AVAILABLE' | 'UPCOMING' | 'DEPOSITED' | 'RENTED';

interface StatusBadgeProps {
  apartmentId: string;
  status: Status;
  availableDate?: string;
  canEdit: boolean; // Chỉ Manager hoặc Admin mới đổi được trạng thái
  onStatusUpdated?: (newStatus: Status, newDate?: string) => void;
}

const toDateInput = (iso?: string) => (iso ? new Date(iso).toISOString().split('T')[0] : '');
const upcomingText = (date?: string) => (date ? `Trống từ ${new Date(date).toLocaleDateString('vi-VN')}` : '');
const labelOf = (status: Status, date: string) => (status === 'UPCOMING' && date ? upcomingText(date) : STATUS_STYLE[status].label);

/**
 * Đổi trạng thái căn — Story 30.2: 1 nút gọn (thay thanh trượt 4 ô của 28.1).
 * Chạm 2 lần = sang trạng thái kế (Trống → Sắp trống → Đã cọc → Đã thuê → Trống); nhấn giữ 0,6 giây / chuột phải / Enter = chọn trong danh sách.
 * Sắp trống cần ngày, Đã thuê mở form hợp đồng (Hủy = giữ trạng thái cũ). Đổi xong có "Hoàn tác" 5 giây.
 */
export const StatusBadge: React.FC<StatusBadgeProps> = ({ apartmentId, status, availableDate, canEdit, onStatusUpdated }) => {
  const [current, setCurrent] = useState({ status, date: toDateInput(availableDate) });
  const [pending, setPending] = useState<'UPCOMING' | 'RENTED' | null>(null);
  const [upcomingDate, setUpcomingDate] = useState(current.date);
  const [saving, setSaving] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Trạng thái đổi từ máy khác (Story 11.4)
  useEffect(() => setCurrent({ status, date: toDateInput(availableDate) }), [status, availableDate]);

  const save = async (next: Status, date?: string, lease?: LeaseInput, isUndo = false) => {
    const previous = current;
    setSaving(true);
    try {
      await apartmentApi.updateStatus(apartmentId, { status: next, availableDate: date ? new Date(date).toISOString() : undefined, lease });
      setCurrent({ status: next, date: date ?? '' });
      setPending(null);
      onStatusUpdated?.(next, date);
      if (!isUndo) {
        toast.success(`Đã đổi sang "${STATUS_STYLE[next].label}"`, {
          duration: 5000,
          action: { label: 'Hoàn tác', onClick: () => save(previous.status, previous.date || undefined, undefined, true) },
        });
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Lỗi cập nhật trạng thái');
    } finally {
      setSaving(false);
    }
  };

  // Sắp trống / Đã thuê cần nhập thêm, trạng thái khác lưu ngay; chọn lại Sắp trống = đổi ngày
  const choose = (next: Status) => {
    if (saving) return;
    if (next === current.status && next !== 'UPCOMING') return setPending(null);
    if (next === 'UPCOMING' || next === 'RENTED') return setPending(next);
    setPending(null);
    save(next);
  };

  const { holding, props: pressProps } = usePressGestures({
    onDoubleTap: () => choose(STATUS_ORDER[(STATUS_ORDER.indexOf(current.status) + 1) % STATUS_ORDER.length]),
    onLongPress: () => !saving && setMenuOpen(true),
    onTap: () => toast('Chạm 2 lần để đổi trạng thái · Giữ để chọn', { id: 'status-hint', duration: 2000 }),
  });

  const style = STATUS_STYLE[current.status];
  const label = labelOf(current.status, current.date);

  if (!canEdit) {
    return (
      <span className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full border text-sm font-semibold ${style.soft}`}>
        <span className={`w-2 h-2 rounded-full ${style.dot}`} aria-hidden />
        {label}
      </span>
    );
  }

  return (
    <div className="space-y-2">
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Trạng thái: ${label}. Nhấn để chọn trạng thái khác`}
            aria-busy={saving || undefined}
            {...pressProps}
            onPointerDown={(e) => {
              e.preventDefault(); // Không để Radix mở menu ngay khi chạm — chỉ mở khi giữ đủ lâu
              pressProps.onPointerDown(e);
            }}
            className={`relative overflow-hidden inline-flex items-center gap-1.5 h-11 px-4 rounded-full text-sm font-semibold select-none touch-manipulation [-webkit-touch-callout:none] cursor-pointer transition-[colors,transform] duration-150 active:scale-[0.97] motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ${style.solid} ${saving ? 'opacity-60' : ''} ${holding ? 'ring-2 ring-offset-2 ring-slate-400' : ''}`}
          >
            {/* Đang giữ: lớp sáng chạy từ trái sang phải trong 0,6 giây (giảm chuyển động: chỉ viền) */}
            <span
              aria-hidden
              className={`absolute inset-0 bg-white/30 origin-left motion-reduce:hidden ${holding ? 'scale-x-100 transition-transform duration-[600ms] ease-linear' : 'scale-x-0'}`}
            />
            <span className="relative">{label}</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-52">
          {STATUS_ORDER.map((key) => (
            <DropdownMenuItem key={key} onSelect={() => choose(key)} className="min-h-[44px] gap-2 text-sm cursor-pointer">
              <span aria-hidden className={`w-3 h-3 rounded-full ${STATUS_STYLE[key].dot}`} />
              <span className="flex-1">{STATUS_STYLE[key].label}</span>
              {key === current.status && <Check className="w-4 h-4" aria-label="Đang chọn" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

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
            <Button variant="outline" onClick={() => setPending(null)}>Hủy</Button>
          </div>
        </div>
      )}
      {/* Story 11.5: Đã cho thuê → nhập hợp đồng để hệ thống nhắc tái ký (có thể Bỏ qua); đóng form = giữ trạng thái cũ */}
      {pending === 'RENTED' && <LeaseFormSheet onSubmit={(lease) => save('RENTED', undefined, lease)} onClose={() => setPending(null)} />}
    </div>
  );
};
