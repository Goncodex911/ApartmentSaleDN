import React from 'react';
import { Bot, CalendarClock, MessageSquareText, MoreHorizontal, Pencil, Phone } from 'lucide-react';
import { Lead, LeadStage } from '../../api/leadApi.js';
import { LEAD_STAGES, formatDateTime, initialsOf, stageOf, summarizeRequirements } from './leadStages.js';
import { countdownText, hasOpenAppointment, minutesUntil } from '../../utils/appointments.js';
import { timeAgo } from '../../utils/format.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/shadcn/dropdown-menu';

interface LeadCardProps {
  lead: Lead;
  now: number;
  onOpen: (lead: Lead) => void;
  onMove: (lead: Lead, stage: LeadStage) => void;
  onEdit: (lead: Lead) => void;
  onDragStart?: (leadId: string) => void; // Chỉ Kanban máy tính
}

const menuItemClass = 'min-h-[44px] gap-2 text-sm cursor-pointer';

/**
 * Thẻ khách (Story 28.1 AC3): cả thẻ là nút mở chi tiết (dùng được bằng bàn phím), nút ⋯ đổi giai đoạn / gọi / sửa
 * 1 chạm — thay kéo-thả trên điện thoại (HTML5 drag & drop không chạy với cảm ứng).
 */
export const LeadCard: React.FC<LeadCardProps> = ({ lead, now, onOpen, onMove, onEdit, onDragStart }) => {
  const stage = stageOf(lead.stage);
  const summary = summarizeRequirements(lead.requirements);
  const latestNote = lead.notes[0];
  // Story 27.2 AC4: còn ≤ 60 phút → hổ phách; quá giờ chưa xong → đỏ
  const minutesLeft = hasOpenAppointment(lead) ? minutesUntil(lead.viewingAt!, now) : null;

  return (
    <article
      draggable={Boolean(onDragStart)}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', lead._id);
        onDragStart?.(lead._id);
      }}
      className="relative rounded-2xl bg-white border border-slate-200 shadow-sm transition-shadow duration-200 hover:shadow-md"
    >
      <button
        type="button"
        onClick={() => onOpen(lead)}
        className="w-full flex gap-3 p-3 pr-12 text-left rounded-2xl cursor-pointer transition-transform duration-100 active:scale-[0.98] motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
      >
        <span aria-hidden className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-sm font-bold ${stage.avatar}`}>
          {initialsOf(lead.name)}
        </span>
        <span className="flex-1 min-w-0 space-y-1">
          <span className="flex items-center gap-1.5">
            <span className="text-base font-semibold text-slate-900 truncate">{lead.name}</span>
            {lead.source === 'AI_CHAT' && (
              <span className="shrink-0 inline-flex items-center gap-0.5 px-1.5 rounded-md bg-violet-100 text-violet-800 text-xs font-bold">
                <Bot className="w-3.5 h-3.5" aria-hidden /> AI
              </span>
            )}
          </span>
          <span className="block text-sm text-slate-600 truncate">
            {lead.phone ? `${lead.phone} · ` : ''}
            {timeAgo(lead.lastActivityAt)}
          </span>
          {summary && <span className="block text-sm text-slate-700 line-clamp-2">{summary}</span>}
          {lead.stage === 'VIEWING' && lead.viewingAt && (
            <span className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-amber-900">
              <CalendarClock className="w-4 h-4" aria-hidden /> {formatDateTime(lead.viewingAt)}
              {minutesLeft !== null && minutesLeft < 0 && <span className="px-1.5 rounded-md bg-rose-100 text-rose-800 text-xs">Quá giờ hẹn</span>}
              {minutesLeft !== null && minutesLeft >= 0 && minutesLeft <= 60 && (
                <span className="px-1.5 rounded-md bg-amber-100 text-amber-900 text-xs">{countdownText(lead.viewingAt, now)}</span>
              )}
            </span>
          )}
          {lead.stage === 'LOST' && lead.lostReason && <span className="block text-sm text-slate-600 italic line-clamp-1">{lead.lostReason}</span>}
          {latestNote && (
            <span className="flex items-center gap-1.5 text-sm text-slate-600">
              <MessageSquareText className="w-4 h-4 shrink-0" aria-hidden />
              <span className="truncate">{latestNote.content}</span>
            </span>
          )}
        </span>
      </button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Thao tác với khách ${lead.name}`}
            className="absolute top-1 right-1 w-11 h-11 flex items-center justify-center rounded-xl text-slate-600 cursor-pointer hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <MoreHorizontal className="w-5 h-5" aria-hidden />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel className="text-xs text-slate-600">Chuyển sang giai đoạn</DropdownMenuLabel>
          {LEAD_STAGES.filter((item) => item.key !== lead.stage).map((item) => (
            <DropdownMenuItem key={item.key} onSelect={() => onMove(lead, item.key)} className={menuItemClass}>
              <span aria-hidden className={`w-3 h-3 rounded-full ${item.avatar}`} /> {item.label}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          {lead.phone && (
            <DropdownMenuItem asChild className={menuItemClass}>
              <a href={`tel:${lead.phone}`}>
                <Phone className="w-4 h-4" aria-hidden /> Gọi {lead.phone}
              </a>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => onEdit(lead)} className={menuItemClass}>
            <Pencil className="w-4 h-4" aria-hidden /> Sửa thông tin
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </article>
  );
};
