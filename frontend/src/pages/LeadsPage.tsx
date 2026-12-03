import React, { Suspense, lazy, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, UserPlus, Users, WifiOff } from 'lucide-react';
import { toast } from 'sonner';
import { Lead, LeadStage, leadApi } from '../api/leadApi.js';
import { useLeads } from '../hooks/useLeads.js';
import { LeadBoard } from '../components/leads/LeadBoard.js';
import { LeadDetailModal } from '../components/leads/LeadDetailModal.js';
import { LeadFormModal } from '../components/leads/LeadFormModal.js';
import { LEAD_STAGES, STAGES_NEED_INPUT, filterLeads, stageLabel } from '../components/leads/leadStages.js';
import { EmptyState } from '../components/ui/EmptyState.js';
import { Button } from '../components/ui/Button.js';
import { fieldClass } from '../components/ui/Input.js';
import { useApp } from '../components/layout/AppShell.js';
import { Tabs, TabsList, TabsTrigger } from '@/components/shadcn/tabs';
import { groupAppointments, useNow } from '../utils/appointments.js';

// Tab Lịch hẹn tải lười → không làm nặng bảng khách (Story 27.2)
const AppointmentList = lazy(() => import('../components/leads/AppointmentList.js'));

const isStage = (value: string | null): value is LeadStage => LEAD_STAGES.some((item) => item.key === value);

// Trang Khách hàng (Story 6.1, làm lại giao diện Story 28.1): đầu trang dính kính mờ + phễu khách / lịch hẹn
export const LeadsPage: React.FC = () => {
  const { leads, status, reload, upsert, remove } = useLeads();
  const [openLead, setOpenLead] = useState<{ lead: Lead; pendingStage?: LeadStage } | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [query, setQuery] = useState('');
  const [params, setParams] = useSearchParams();
  const openLeadId = params.get('openLeadId');
  const pushAction = params.get('action'); // Story 27.5: bấm nút trên thông báo đẩy (snooze | ack)
  const snoozeMinutes = useApp().user?.reminderPreferences?.snoozeMinutes ?? 10;
  const view = params.get('view') === 'appointments' ? 'appointments' : 'kanban';
  const stageParam = params.get('stage');
  const stage: LeadStage = isStage(stageParam) ? stageParam : 'NEW';
  const now = useNow();
  const todayCount = groupAppointments(leads, now).today.length;
  const visibleLeads = filterLeads(leads, query);

  // Ghi 1 tham số lên URL (replace → không làm dài lịch sử nút Back)
  const setParam = (key: string, value: string | null) =>
    setParams((current) => {
      if (value) current.set(key, value);
      else current.delete(key);
      return current;
    }, { replace: true });

  // Story 27.1 AC5: mở thẳng khách từ chuông thông báo / thông báo đẩy (?openLeadId=...)
  useEffect(() => {
    if (!openLeadId || status !== 'ready') return;
    const lead = leads.find((item) => item._id === openLeadId);
    if (lead) setOpenLead({ lead });
    if (lead && (pushAction === 'snooze' || pushAction === 'ack')) {
      leadApi
        .appointmentAction(lead._id, pushAction === 'ack' ? 'acknowledge' : 'snooze', pushAction === 'snooze' ? snoozeMinutes : undefined)
        .then((updated) => {
          upsert(updated);
          toast.success(pushAction === 'ack' ? 'Đã nhận lịch hẹn' : `Sẽ nhắc lại sau ${snoozeMinutes} phút`);
        })
        .catch((err) => toast.error(err.response?.data?.message || 'Không cập nhật được lịch hẹn'));
    }
    setParams((current) => {
      current.delete('openLeadId');
      current.delete('action');
      return current;
    }, { replace: true });
  }, [openLeadId, pushAction, snoozeMinutes, status, leads, setParams, upsert]);

  // Đổi giai đoạn (nút ⋯ hoặc kéo-thả): Hẹn xem / Đã cọc / Hủy cần nhập thêm → mở chi tiết, còn lại chuyển ngay
  const moveLead = async (lead: Lead, target: LeadStage) => {
    if (STAGES_NEED_INPUT.includes(target)) {
      setOpenLead({ lead, pendingStage: target });
      return;
    }
    try {
      upsert(await leadApi.changeStage(lead._id, { stage: target }));
      toast.success(`Đã chuyển ${lead.name} sang "${stageLabel(target)}"`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không chuyển được giai đoạn, vui lòng thử lại');
    }
  };

  const renderBody = () => {
    if (status === 'loading') {
      return (
        <div className="space-y-2" aria-busy="true" aria-label="Đang tải khách hàng">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="skeleton h-24 rounded-2xl" />
          ))}
        </div>
      );
    }
    if (status === 'error') {
      return (
        <EmptyState icon={WifiOff} title="Không tải được danh sách khách hàng" description="Vui lòng kiểm tra mạng rồi thử lại." action={<Button onClick={reload}>Thử lại</Button>} />
      );
    }
    if (leads.length === 0) {
      return (
        <EmptyState
          icon={Users}
          title="Chưa có khách hàng nào"
          description='Bấm "Thêm khách" để ghi nhận khách, hoặc gửi link xem phòng — khách chat với trợ lý AI sẽ tự xuất hiện ở đây.'
          action={<Button icon={UserPlus} onClick={() => setIsFormOpen(true)}>Thêm khách</Button>}
        />
      );
    }
    if (view === 'appointments') {
      return (
        <Suspense fallback={<div className="skeleton h-40 rounded-2xl" aria-busy="true" />}>
          <AppointmentList
            leads={visibleLeads}
            now={now}
            onOpen={(lead) => setOpenLead({ lead })}
            onReschedule={(lead) => setOpenLead({ lead, pendingStage: 'VIEWING' })}
            onUpdated={upsert}
          />
        </Suspense>
      );
    }
    return (
      <LeadBoard
        leads={visibleLeads}
        query={query}
        now={now}
        stage={stage}
        onStageChange={(next) => setParam('stage', next === 'NEW' ? null : next)}
        onOpen={(lead) => setOpenLead({ lead })}
        onMove={moveLead}
        onEdit={setEditingLead}
      />
    );
  };

  return (
    <>
      {/* Story 28.1 AC1: đầu trang dính ngay dưới thanh điều hướng, nền kính mờ — nội dung cuộn bên dưới */}
      <div className="glass-bar sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 py-3 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight text-slate-900">Khách hàng</h1>
              <p className="text-sm text-slate-600 tabular-nums">{status === 'ready' ? `${leads.length} khách` : ' '}</p>
            </div>
            <Button icon={UserPlus} onClick={() => setIsFormOpen(true)} className="shrink-0 whitespace-nowrap">
              Thêm khách
            </Button>
          </div>
          {leads.length > 0 && (
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 pointer-events-none" aria-hidden />
                <input
                  type="search"
                  aria-label="Tìm khách theo tên hoặc SĐT"
                  placeholder="Tìm theo tên hoặc SĐT"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className={`${fieldClass} pl-10`}
                />
              </div>
              <Tabs value={view} onValueChange={(next) => setParam('view', next === 'appointments' ? next : null)}>
                <TabsList aria-label="Chế độ xem khách hàng" className="h-11 w-full sm:w-auto">
                  <TabsTrigger value="kanban" className="flex-1 min-h-[40px] px-4 cursor-pointer">Phễu khách</TabsTrigger>
                  <TabsTrigger value="appointments" className="flex-1 min-h-[40px] px-4 gap-1.5 cursor-pointer">
                    Lịch hẹn
                    {todayCount > 0 && (
                      <span aria-label={`${todayCount} lịch hẹn hôm nay`} className="min-w-[1.25rem] px-1 rounded-full bg-amber-500 text-white text-xs font-bold tabular-nums">
                        {todayCount}
                      </span>
                    )}
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          )}
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 pt-3 pb-app">{renderBody()}</main>

      {openLead && (
        <LeadDetailModal
          key={openLead.lead._id}
          lead={leads.find((item) => item._id === openLead.lead._id) ?? openLead.lead}
          pendingStage={openLead.pendingStage}
          onClose={() => setOpenLead(null)}
          onUpdated={upsert}
          onEdit={() => setEditingLead(leads.find((item) => item._id === openLead.lead._id) ?? openLead.lead)}
          onDeleted={(leadId) => {
            remove(leadId);
            setOpenLead(null);
          }}
        />
      )}
      {isFormOpen && <LeadFormModal onClose={() => setIsFormOpen(false)} onSaved={(lead) => { upsert(lead); setIsFormOpen(false); }} />}
      {editingLead && <LeadFormModal key={editingLead._id} lead={editingLead} onClose={() => setEditingLead(null)} onSaved={(lead) => { upsert(lead); setEditingLead(null); }} />}
    </>
  );
};
