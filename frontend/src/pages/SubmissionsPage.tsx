import React, { useState } from 'react';
import { ClipboardList, WifiOff } from 'lucide-react';
import { EmptyState } from '../components/ui/EmptyState.js';
import { Button } from '../components/ui/Button.js';
import { useApp } from '../components/layout/AppShell.js';
import { useConfirm } from '../components/layout/ConfirmProvider.js';
import { PullIndicator } from '../components/layout/PullIndicator.js';
import { usePullToRefresh } from '../hooks/usePullToRefresh.js';
import { ApartmentPayload } from '../api/apartmentApi.js';
import { DuplicateApartment, ListingSubmission, submissionApi } from '../api/submissionApi.js';
import { useSubmissions } from '../hooks/useSubmissions.js';
import { ApartmentModal } from '../components/apartment/ApartmentModal.js';
import { SubmissionCard } from '../components/submissions/SubmissionCard.js';
import { DuplicateDialog, RejectDialog } from '../components/submissions/ReviewDialogs.js';
import { Tabs, TabsList, TabsTrigger } from '@/components/shadcn/tabs';

const REVIEW_TABS = [
  { status: 'PENDING', label: 'Chờ duyệt' },
  { status: '', label: 'Tất cả' },
];


/**
 * Tin đăng (Story 8.6) — CTV: "Tin tôi đăng" + nút Đăng tin; Quản lý: "Duyệt tin" (xem, sửa, duyệt / gộp, từ chối).
 */
export const SubmissionsPage: React.FC = () => {
  const { user: currentUser, openSubmit } = useApp(); // AppShell: người dùng + form Đăng tin dùng chung (Story 9.3)
  const [tab, setTab] = useState('PENDING');
  const [editing, setEditing] = useState<ListingSubmission | null>(null); // Tin đang sửa (còn chờ duyệt); đăng tin mới dùng form chung của AppShell
  const [rejecting, setRejecting] = useState<ListingSubmission | null>(null);
  const [duplicates, setDuplicates] = useState<{ submission: ListingSubmission; items: DuplicateApartment[] } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const confirm = useConfirm();


  const isManager = currentUser?.role === 'MANAGER' || currentUser?.role === 'ADMIN';
  const { items, state, reload } = useSubmissions(currentUser ? (isManager ? 'review' : 'mine') : null, isManager ? tab : '');
  const pullState = usePullToRefresh(reload); // Story 9.4: kéo xuống ở đầu trang để tải lại (app đã cài)

  // Chạy 1 thao tác trên tin: khóa nút của tin đó, báo kết quả, tải lại danh sách
  const run = async (submission: ListingSubmission, action: () => Promise<unknown>, success: string) => {
    setBusyId(submission._id);
    setMessage(null);
    try {
      await action();
      setMessage({ tone: 'ok', text: success });
      reload();
    } catch (err: any) {
      setMessage({ tone: 'error', text: err.response?.data?.message || 'Có lỗi xảy ra, vui lòng thử lại' });
    } finally {
      setBusyId(null);
    }
  };

  const approve = (submission: ListingSubmission, mergeInto?: string) =>
    run(submission, () => submissionApi.approve(submission._id, mergeInto), mergeInto ? 'Đã gộp vào căn có sẵn' : 'Đã duyệt, căn đã vào bảng hàng').then(() =>
      setDuplicates(null)
    );

  // Duyệt: kiểm tra căn trùng trước; có trùng → hỏi Quản lý gộp hay tạo mới
  const startApprove = async (submission: ListingSubmission) => {
    setBusyId(submission._id);
    const found = await submissionApi.duplicates(submission._id).catch(() => []);
    setBusyId(null);
    if (found.length) setDuplicates({ submission, items: found });
    else approve(submission);
  };

  const saveEdit = async (payload: ApartmentPayload) => {
    await submissionApi.update(editing!._id, payload);
    setMessage({ tone: 'ok', text: 'Đã lưu tin' });
    reload();
  };

  const renderList = () => {
    if (state === 'loading') {
      return (
        <div className="space-y-2" aria-busy="true" aria-label="Đang tải tin đăng">
          {[0, 1, 2].map((i) => <div key={i} className="skeleton h-36 rounded-2xl" />)}
        </div>
      );
    }
    if (state === 'error') {
      return <EmptyState icon={WifiOff} title="Không tải được danh sách tin" description="Vui lòng kiểm tra mạng rồi thử lại." action={<Button onClick={reload}>Thử lại</Button>} />;
    }
    if (items.length === 0) {
      return (
        <EmptyState
          icon={ClipboardList}
          title={isManager ? 'Không có tin nào chờ duyệt' : 'Bạn chưa đăng tin nào'}
          description={isManager ? 'Tin CTV gửi lên sẽ hiện ở đây.' : 'Tìm được căn mới? Bấm "Đăng tin" để gửi Quản lý duyệt.'}
        />
      );
    }
    return (
      <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
        {items.map((submission) => (
          <SubmissionCard
            key={submission._id}
            submission={submission}
            busy={busyId === submission._id}
            onEdit={() => setEditing(submission)}
            {...(isManager
              ? { onApprove: () => startApprove(submission), onReject: () => setRejecting(submission) }
              : {
                  onWithdraw: async () => {
                    const ok = await confirm({ title: 'Rút tin này?', description: 'Quản lý sẽ không thấy tin nữa.', confirmText: 'Rút tin', tone: 'danger' });
                    if (ok) run(submission, () => submissionApi.withdraw(submission._id), 'Đã rút tin');
                  },
                })}
          />
        ))}
      </div>
    );
  };

  return (
    <>
      <PullIndicator {...pullState} />
      <main className="max-w-5xl mx-auto px-4 pt-4 pb-app space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-xl font-bold text-slate-900">{isManager ? 'Duyệt tin' : 'Tin tôi đăng'}</h1>
          {currentUser && !isManager && (
            <button onClick={openSubmit} className="hidden md:block h-11 px-4 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700">
              Đăng tin
            </button>
          )}
        </div>

        {isManager && (
          /* Story 22.3: dùng Tabs shadcn cho tab duyệt tin */
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="flex h-auto gap-1 p-1 rounded-xl bg-slate-200/60 w-fit">
              {REVIEW_TABS.map((item) => (
                <TabsTrigger
                  key={item.label}
                  value={item.status}
                  className="min-h-[44px] px-4 rounded-lg text-sm font-medium text-slate-600 data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-sm"
                >
                  {item.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        )}

        {message && (
          <p role={message.tone === 'error' ? 'alert' : 'status'} className={`p-3 rounded-xl text-sm ${message.tone === 'error' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-800'}`}>
            {message.text}
          </p>
        )}
        {renderList()}
      </main>

      {editing && (
        <ApartmentModal initialData={editing.data} heading="Sửa tin đăng" submitLabel="Lưu tin" onSave={saveEdit} onClose={() => setEditing(null)} />
      )}
      {rejecting && (
        <RejectDialog
          title={rejecting.data.title}
          busy={busyId === rejecting._id}
          onClose={() => setRejecting(null)}
          onConfirm={(reason) => run(rejecting, () => submissionApi.reject(rejecting._id, reason), 'Đã từ chối tin').then(() => setRejecting(null))}
        />
      )}
      {duplicates && (
        <DuplicateDialog
          duplicates={duplicates.items}
          busy={busyId === duplicates.submission._id}
          onClose={() => setDuplicates(null)}
          onMerge={(apartmentId) => approve(duplicates.submission, apartmentId)}
          onCreateNew={() => approve(duplicates.submission)}
        />
      )}
    </>
  );
};
