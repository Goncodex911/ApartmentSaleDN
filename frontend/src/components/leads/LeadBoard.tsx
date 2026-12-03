import React, { useState } from 'react';
import { Inbox } from 'lucide-react';
import { Lead, LeadStage } from '../../api/leadApi.js';
import { useMediaQuery } from '../../hooks/useMediaQuery.js';
import { EmptyState } from '../ui/EmptyState.js';
import { Tabs, TabsList, TabsTrigger } from '@/components/shadcn/tabs';
import { LeadCard } from './LeadCard.js';
import { LEAD_STAGES } from './leadStages.js';

interface LeadBoardProps {
  leads: Lead[]; // Đã lọc theo ô tìm
  query: string;
  now: number;
  stage: LeadStage; // Tab giai đoạn đang chọn (điện thoại), nhớ trên URL
  onStageChange: (stage: LeadStage) => void;
  onOpen: (lead: Lead) => void;
  onMove: (lead: Lead, stage: LeadStage) => void;
  onEdit: (lead: Lead) => void;
}

const countOf = (leads: Lead[], stage: LeadStage) => leads.filter((lead) => lead.stage === stage).length;

/**
 * Phễu khách (Story 28.1 AC2): điện thoại → tab giai đoạn + danh sách dọc (đổi giai đoạn qua nút ⋯ trên thẻ);
 * màn ≥ 768px → Kanban nhiều cột, kéo-thả thẻ sang cột khác.
 */
export const LeadBoard: React.FC<LeadBoardProps> = ({ leads, query, now, stage, onStageChange, onOpen, onMove, onEdit }) => {
  const wide = useMediaQuery('(min-width: 768px)');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const cardProps = { now, onOpen, onMove, onEdit };
  const emptyText = query.trim() ? `Không có khách khớp "${query.trim()}"` : 'Chưa có khách ở giai đoạn này';

  if (!wide) {
    const items = leads.filter((lead) => lead.stage === stage);
    return (
      <div className="space-y-3">
        <Tabs value={stage} onValueChange={(value) => onStageChange(value as LeadStage)}>
          <TabsList aria-label="Giai đoạn khách" className="flex h-auto w-full justify-start gap-1.5 overflow-x-auto scrollbar-none bg-transparent p-0 -mx-4 px-4 rounded-none">
            {LEAD_STAGES.map((item) => (
              <TabsTrigger
                key={item.key}
                value={item.key}
                className="shrink-0 h-11 px-3.5 gap-1.5 rounded-full border border-slate-200 bg-white text-sm text-slate-700 cursor-pointer data-[state=active]:border-brand-navy data-[state=active]:bg-brand-navy data-[state=active]:text-white data-[state=active]:shadow-none"
              >
                {item.short}
                <span className="min-w-[1.25rem] px-1 rounded-full bg-black/10 text-xs font-bold tabular-nums">{countOf(leads, item.key)}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {/* key theo giai đoạn → danh sách mới mờ dần vào khi đổi tab (tắt khi giảm chuyển động) */}
        <div key={stage} className="space-y-2 animate-in fade-in duration-200 motion-reduce:animate-none">
          {items.length ? items.map((lead) => <LeadCard key={lead._id} lead={lead} {...cardProps} />) : <EmptyState compact icon={Inbox} title={emptyText} />}
        </div>
      </div>
    );
  }

  // Thả thẻ vào cột: cột cần nhập thêm (Hẹn xem / Đã cọc / Hủy) → LeadsPage mở chi tiết, còn lại chuyển ngay
  const drop = (target: LeadStage) => {
    const lead = leads.find((item) => item._id === draggingId);
    setDraggingId(null);
    if (lead && lead.stage !== target) onMove(lead, target);
  };

  return (
    <div className="flex gap-3 overflow-x-auto pb-3 -mx-4 px-4 scrollbar-none" onDragEnd={() => setDraggingId(null)}>
      {LEAD_STAGES.map((item) => {
        const items = leads.filter((lead) => lead.stage === item.key);
        return (
          <section
            key={item.key}
            aria-label={`${item.label}: ${items.length} khách`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => drop(item.key)}
            className={`w-72 xl:w-auto xl:flex-1 shrink-0 rounded-2xl bg-slate-100/80 p-2.5 flex flex-col max-h-[calc(100dvh-14rem)] transition-shadow ${
              draggingId ? 'ring-2 ring-indigo-200' : ''
            }`}
          >
            <h2 className={`mb-2 px-3 py-2 rounded-xl border-l-4 text-sm font-bold flex justify-between ${item.accent}`}>
              {item.label} <span className="tabular-nums">{items.length}</span>
            </h2>
            <div className="space-y-2 overflow-y-auto">
              {items.map((lead) => (
                <LeadCard key={lead._id} lead={lead} {...cardProps} onDragStart={setDraggingId} />
              ))}
              {!items.length && <p className="px-2 py-6 text-center text-sm text-slate-600">{query.trim() ? 'Không có khách khớp' : 'Trống'}</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
};
