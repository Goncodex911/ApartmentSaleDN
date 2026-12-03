import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, WifiOff } from 'lucide-react';
import { toast } from 'sonner';
import { Lead, leadApi } from '../api/leadApi.js';
import { LeadFormFields } from '../components/leads/LeadFormFields.js';
import { LeadDraft, draftFromLead, isDraftDirty, requirementsOf } from '../components/leads/leadForm.js';
import { isVnPhone } from '../components/leads/leadStages.js';
import { Button } from '../components/ui/Button.js';
import { EmptyState } from '../components/ui/EmptyState.js';
import { useConfirm } from '../components/layout/ConfirmProvider.js';

/**
 * Trang Thêm khách (/leads/new) & Sửa khách (/leads/:id/edit) — Story 28.2, thay bảng trượt LeadFormModal.
 * Thanh đầu kính mờ kiểu iOS: tiêu đề lớn trong trang, cuộn qua thì tiêu đề nhỏ hiện trên thanh.
 */
export const LeadFormPage: React.FC = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const location = useLocation();
  const confirm = useConfirm();
  const [lead, setLead] = useState<Lead | null>(null);
  const [loadState, setLoadState] = useState<'loading' | 'error' | 'ready'>(isEdit ? 'loading' : 'ready');
  const [initial, setInitial] = useState<LeadDraft>(() => draftFromLead());
  const [draft, setDraft] = useState<LeadDraft>(initial);
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const title = isEdit ? 'Sửa khách' : 'Khách mới';

  const load = () => {
    if (!id) return;
    setLoadState('loading');
    leadApi
      .getById(id)
      .then((found) => {
        const start = draftFromLead(found);
        setLead(found);
        setInitial(start);
        setDraft(start);
        setLoadState('ready');
      })
      .catch(() => setLoadState('error'));
  };
  useEffect(load, [id]); // Chỉ tải lại khi đổi khách

  // Tiêu đề lớn cuộn khuất dưới thanh đầu → hiện tiêu đề nhỏ + viền mảnh (apple-design §12)
  useEffect(() => {
    const target = titleRef.current;
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting), { rootMargin: '-56px 0px 0px 0px' });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  // Tải lại / đóng tab khi đang nhập dở → trình duyệt hỏi trước
  const dirty = isDraftDirty(draft, initial);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  // Mở từ trong app → lùi 1 bước (giữ tab / bộ lọc cũ); mở thẳng link → về danh sách
  const goBack = () => (location.key !== 'default' ? navigate(-1) : navigate('/leads', { replace: true }));

  const leave = async () => {
    if (dirty && !(await confirm({ title: 'Bỏ khách đang nhập?', description: 'Thông tin vừa nhập sẽ không được lưu.', confirmText: 'Bỏ', tone: 'danger' }))) return;
    goBack();
  };

  const save = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (saving) return;
    const nextErrors = {
      name: draft.name.trim() ? undefined : 'Nhập tên khách',
      phone: draft.phone.trim() && !isVnPhone(draft.phone) ? 'Số điện thoại chưa đúng (VD: 0905 123 456)' : undefined,
    };
    setErrors(nextErrors);
    if (nextErrors.name || nextErrors.phone) {
      nameRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      if (nextErrors.name) nameRef.current?.focus({ preventScroll: true });
      return;
    }
    setSaving(true);
    setApiError('');
    try {
      const requirements = requirementsOf(draft, isEdit);
      const saved = lead
        ? await leadApi.update(lead._id, { name: draft.name.trim(), phone: draft.phone.trim(), requirements })
        : await leadApi.create({ name: draft.name.trim(), phone: draft.phone.trim() || undefined, requirements, note: draft.note.trim() || undefined });
      toast.success(lead ? `Đã lưu ${saved.name}` : `Đã thêm khách ${saved.name}`);
      // Sửa → mở lại chi tiết khách; thêm mới → về tab "Mới". replace: Back không mở lại form
      navigate(lead ? `/leads?openLeadId=${saved._id}` : '/leads', { replace: true });
    } catch (err: any) {
      setApiError(err.response?.data?.message || 'Không lưu được khách, vui lòng thử lại');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-slate-100">
      <header className={`glass-bar sticky top-0 z-30 pt-[env(safe-area-inset-top)] transition-[border-color] duration-150 border-b ${scrolled ? 'border-slate-200/80' : 'border-transparent'}`}>
        <div className="max-w-xl mx-auto h-14 px-1 grid grid-cols-[1fr_auto_1fr] items-center">
          <button type="button" onClick={leave} className="justify-self-start h-11 pl-1 pr-3 flex items-center gap-0.5 rounded-xl text-base text-indigo-700 cursor-pointer hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40">
            <ChevronLeft className="w-6 h-6" aria-hidden /> Khách hàng
          </button>
          <span aria-hidden className={`text-base font-semibold text-slate-900 transition-opacity duration-150 ${scrolled ? 'opacity-100' : 'opacity-0'}`}>{title}</span>
          <button
            type="submit"
            form="lead-form"
            disabled={saving || loadState !== 'ready'}
            className="justify-self-end h-11 px-3 rounded-xl text-base font-semibold text-indigo-700 cursor-pointer hover:bg-indigo-50 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            Lưu
          </button>
        </div>
      </header>

      {/* Vào trang: trượt nhẹ từ phải + mờ dần; giảm chuyển động → chỉ mờ dần */}
      <main className="max-w-xl mx-auto px-4 pt-2 pb-[calc(7rem+env(safe-area-inset-bottom))] animate-in fade-in slide-in-from-right-4 duration-200 motion-reduce:slide-in-from-right-0">
        <h1 ref={titleRef} className="px-1 pb-4 text-3xl font-bold tracking-tight text-slate-900">{title}</h1>
        {apiError && <p role="alert" className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">{apiError}</p>}

        {loadState === 'loading' && (
          <div className="space-y-6" aria-busy="true" aria-label="Đang tải thông tin khách">
            <div className="skeleton h-24 rounded-2xl" />
            <div className="skeleton h-40 rounded-2xl" />
            <div className="skeleton h-48 rounded-2xl" />
          </div>
        )}
        {loadState === 'error' && (
          <EmptyState icon={WifiOff} title="Không tải được thông tin khách" description="Khách có thể đã bị xóa, hoặc mạng đang chập chờn." action={<Button onClick={load}>Thử lại</Button>} />
        )}
        {loadState === 'ready' && (
          <form id="lead-form" onSubmit={save} noValidate>
            <LeadFormFields draft={draft} onChange={(patch) => setDraft((current) => ({ ...current, ...patch }))} isEdit={isEdit} errors={errors} onErrors={setErrors} nameRef={nameRef} />
          </form>
        )}
      </main>

      {/* Nút Lưu dính đáy — trong tầm ngón cái; 100dvh → bàn phím mở thì vẫn nằm trên bàn phím */}
      {loadState === 'ready' && (
        <div className="glass-bar fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/70 pb-bottom-nav">
          <div className="max-w-xl mx-auto px-4 py-3">
            <Button type="submit" form="lead-form" size="lg" className="w-full" loading={saving}>
              {isEdit ? 'Lưu thay đổi' : 'Lưu khách'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
