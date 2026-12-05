import React, { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { toast } from 'sonner';
import { usePressGestures } from '../../hooks/usePressGestures.js';
import { fieldClass } from '../ui/Input.js';

const HINT_KEY = 'inline-edit-hint-seen';

interface InlineEditableProps {
  label: string; // "Tiêu đề" / "SĐT chủ" — đọc cho trình đọc màn hình + nhãn ô nhập
  initialValue: string; // Giá trị đặt sẵn trong ô khi mở (CTV sửa SĐT: '' để không lộ số đã che)
  inputMode?: 'text' | 'tel';
  suggest?: boolean; // CTV: Lưu = gửi đề xuất cho Quản lý duyệt
  onSubmit: (value: string) => Promise<void>; // Lỗi ném ra → hiện dưới ô, giữ chữ đang gõ
  children: React.ReactNode; // Nội dung hiển thị khi không sửa
}

/**
 * Story 30.1: nhấp / chạm 2 lần vào chính dòng chữ → sửa ngay tại chỗ. Enter = lưu, Esc = hủy.
 * Nhấp 1 lần không làm gì → vẫn chọn / sao chép chữ được trên máy tính.
 */
export const InlineEditable: React.FC<InlineEditableProps> = ({ label, initialValue, inputMode = 'text', suggest, onSubmit, children }) => {
  const [draft, setDraft] = useState<string | null>(null); // null = đang hiển thị
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const open = () => {
    setDraft(initialValue);
    setError('');
  };
  const { props: pressProps } = usePressGestures({ onDoubleTap: open });

  // Gợi ý 1 lần trên mỗi máy
  useEffect(() => {
    if (localStorage.getItem(HINT_KEY)) return;
    localStorage.setItem(HINT_KEY, '1');
    toast('Mẹo: nhấp 2 lần vào Tiêu đề / SĐT chủ để sửa nhanh', { id: HINT_KEY, duration: 4000 });
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = draft?.trim() ?? '';
    if (!value || saving) return;
    setSaving(true);
    try {
      await onSubmit(value);
      setDraft(null);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Không lưu được, vui lòng thử lại');
    } finally {
      setSaving(false);
    }
  };

  if (draft === null)
    return (
      // Bàn phím: Tab tới rồi Enter để sửa (thay cho nhấp 2 lần)
      <div
        {...pressProps}
        role="button"
        tabIndex={0}
        aria-label={`${label}. Nhấp 2 lần hoặc Enter để sửa`}
        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), open())}
        className="-mx-1.5 px-1.5 py-0.5 rounded-lg touch-manipulation cursor-text transition-colors duration-150 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        {children}
      </div>
    );

  const iconButton = 'shrink-0 w-11 h-11 flex items-center justify-center rounded-xl';
  return (
    <form onSubmit={submit} className="space-y-1" onKeyDown={(e) => e.key === 'Escape' && setDraft(null)}>
      <div className="flex items-center gap-1.5">
        <input
          autoFocus
          onFocus={(e) => e.currentTarget.select()}
          aria-label={label}
          type={inputMode === 'tel' ? 'tel' : 'text'}
          inputMode={inputMode}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={inputMode === 'tel' ? 'VD 0905 123 456' : undefined}
          aria-invalid={Boolean(error) || undefined}
          className={fieldClass}
        />
        <button type="submit" disabled={saving || !draft.trim()} aria-label={suggest ? 'Gửi đề xuất' : 'Lưu'} className={`${iconButton} bg-indigo-600 text-white disabled:opacity-50`}>
          <Check className="w-5 h-5" aria-hidden />
        </button>
        <button type="button" onClick={() => setDraft(null)} aria-label="Hủy" className={`${iconButton} border border-slate-300 text-slate-700`}>
          <X className="w-5 h-5" aria-hidden />
        </button>
      </div>
      {error ? <p role="alert" className="text-xs text-rose-700">{error}</p> : <p className="text-xs text-slate-600">{suggest ? 'Enter để gửi đề xuất — Quản lý sẽ duyệt' : 'Enter để lưu · Esc để hủy'}</p>}
    </form>
  );
};
