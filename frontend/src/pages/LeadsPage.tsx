import React, { Suspense, lazy, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Lead, LeadStage, leadApi } from '../api/leadApi.js';
import { useLeads } from '../hooks/useLeads.js';
import { LeadCard } from '../components/leads/LeadCard.js';
import { LeadDetailModal } from '../components/leads/LeadDetailModal.js';
import { LeadFormModal } from '../components/leads/LeadFormModal.js';
import { LEAD_STAGES, STAGES_NEED_INPUT } from '../components/leads/leadStages.js';
import { Users, UserPlus, WifiOff } from 'lucide-react';
import { Input } from '../components/ui/Input.js';
import { toast } from 'sonner';
import { useApp } from '../components/layout/AppShell.js';
import { Tabs, TabsList, TabsTrigger } from '@/components/shadcn/tabs';
import { groupAppointments, useNow } from '../utils/appointments.js';
import { formatTime } from '../components/leads/leadStages.js';

// Tab Lịch hẹn tải lười → không làm nặng bảng Kanban (Story 27.2)
const AppointmentList = lazy(() => import('../components/leads/AppointmentList.js'));
type LeadsView = 'kanban' | 'appointments';
import { EmptyState } from '../components/ui/EmptyState.js';
import { Button } from '../components/ui/Button.js';

// Bảng Kanban phễu khách hàng (Story 6.1): cột cuộn ngang trên điện thoại, kéo-thả trên máy tính
export const LeadsPage: React.FC = () => {
  const { leads, status, reload, upsert, remove } = useLeads();
  const [openLead, setOpenLead] = useState<{ lead: Lead; pendingStage?: LeadStage } | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropError, setDropError] = useState('');
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [query, setQuery] = useState('');
  const [params, setParams] = useSearchParams();
  const openLeadId = params.get('openLeadId');
  const pushAction = params.get('action'); // Story 27.5: bấm nút trên thông báo đẩy (snooze | ack)
  const snoozeMinutes = useApp().user?.reminderPreferences?.snoozeMinutes ?? 10;
  const view: LeadsView = params.get('view') === 'appointments' ? 'appointments' : 'kanban';
  const now = useNow();
  const todayAppointments = groupAppointments(leads, now).today;
  const setView = (next: string) =>
    setParams((current) => {
      if (next === 'appointments') current.set('view', next);
      else current.delete('view');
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

  // Tìm theo tên / SĐT (bỏ dấu cách trong SĐT)
  const keyword = query.trim().toLowerCase();
  const visibleLeads = keyword
    ? leads.filter((lead) => lead.name.toLowerCase().includes(keyword) || lead.phone?.replace(/s/g, '').includes(keyword.replace(/s/g, '')))
    : leads;

  // Thả thẻ vào cột: cột cần thêm thông tin (Hẹn xem / Đã cọc / Hủy) → mở Modal, còn lại chuyển ngay
  const handleDrop = async (stage: LeadStage) => {
    const lead = leads.find((item) => item._id === draggingId);
    setDraggingId(null);
    if (!lead || lead.stage === stage) return;
    if (STAGES_NEED_INPUT.includes(stage)) {
      setOpenLead({ lead, pendingStage: stage });
      return;
    }
    try {
      setDropError('');
      upsert(await leadApi.changeStage(lead._id, { stage }));
    } catch (err: any) {
      setDropError(err.response?.data?.message || 'Không chuyển được giai đoạn, vui lòng thử lại');
    }
  };

  const renderBoard = () => {
    if (status === 'loading') {
      return (
        <div className="flex gap-3 overflow-hidden" aria-busy="true" aria-label="Đang tải khách hàng">
          {LEAD_STAGES.map((stage) => (
            <div key={stage.key} className="skeleton w-[80vw] sm:w-72 shrink-0 h-64 rounded-2xl" />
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
      <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-3 -mx-4 px-4 scrollbar-none">
        {LEAD_STAGES.map((stage) => {
          const items = visibleLeads.filter((lead) => lead.stage === stage.key);
          return (
            <section
              key={stage.key}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(stage.key)}
              className={`w-[80vw] sm:w-72 shrink-0 snap-start rounded-2xl bg-slate-100/80 p-2.5 flex flex-col max-h-[calc(100vh-12rem)] ${
                draggingId ? 'ring-2 ring-indigo-200' : ''
              }`}
            >
              <h2 className={`mb-2 px-2.5 py-1.5 rounded-lg border-l-4 text-xs font-bold uppercase flex justify-between ${stage.accent}`}>
                {stage.label} <span>{items.length}</span>
              </h2>
              <div className="space-y-2 overflow-y-auto">
                {items.map((lead) => (
                  <LeadCard key={lead._id} lead={lead} now={now} onOpen={(item) => setOpenLead({ lead: item })} onDragStart={setDraggingId} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    );
  };

  return (
    <>
      <main className="max-w-7xl mx-auto px-4 pt-4 pb-app space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Khách hàng</h1>
            <p className="text-sm text-slate-500">{leads.length} khách</p>
          </div>
          <Button onClick={() => setIsFormOpen(true)} className="shrink-0 whitespace-nowrap">Thêm khách</Button>
        </div>
        {todayAppointments.length > 0 && (
          <button type="button" onClick={() => setView('appointments')} className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-left text-sm text-amber-900">
            <strong>Hôm nay: {todayAppointments.length} lịch hẹn</strong> · Sắp tới: {formatTime(todayAppointments[0].viewingAt!)} {todayAppointments[0].name}
          </button>
        )}
        {leads.length > 0 && (
          <Tabs value={view} onValueChange={setView}>
            <TabsList aria-label="Chế độ xem khách hàng" className="h-11">
              <TabsTrigger value="kanban" className="min-h-[40px] px-4">Kanban</TabsTrigger>
              <TabsTrigger value="appointments" className="min-h-[40px] px-4">Lịch hẹn</TabsTrigger>
            </TabsList>
          </Tabs>
        )}
        {leads.length > 0 && (
          <Input type="search" aria-label="Tìm khách theo tên hoặc SĐT" placeholder="Tìm theo tên hoặc SĐT" value={query} onChange={(e) => setQuery(e.target.value)} />
        )}
        {dropError && <p className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs">{dropError}</p>}
        {renderBoard()}
      </main>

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
