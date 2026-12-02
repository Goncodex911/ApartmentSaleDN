import React from 'react';
import { CalendarClock } from 'lucide-react';
import { Lead } from '../../api/leadApi.js';
import { groupAppointments } from '../../utils/appointments.js';
import { EmptyState } from '../ui/EmptyState.js';
import { AppointmentCard } from './AppointmentCard.js';

interface AppointmentListProps {
  leads: Lead[];
  now: number;
  onOpen: (lead: Lead) => void;
  onReschedule: (lead: Lead) => void;
  onUpdated: (lead: Lead) => void;
}

/** Tab "Lịch hẹn": Quá giờ chưa xong / Hôm nay / Ngày mai & sắp tới (Story 27.2 AC1). */
const AppointmentList: React.FC<AppointmentListProps> = ({ leads, now, ...cardProps }) => {
  const groups = groupAppointments(leads, now);
  const sections = [
    { key: 'overdue', title: 'Quá giờ chưa xong', items: groups.overdue, tone: 'text-rose-700' },
    { key: 'today', title: 'Hôm nay', items: groups.today, tone: 'text-amber-800' },
    { key: 'upcoming', title: 'Ngày mai & sắp tới', items: groups.upcoming, tone: 'text-slate-700' },
  ].filter((section) => section.items.length);

  if (!sections.length) {
    return <EmptyState icon={CalendarClock} title="Chưa có lịch hẹn" description='Chuyển khách sang "Hẹn xem phòng" để đặt lịch và nhận nhắc giờ.' />;
  }
  return (
    <div className="space-y-5 max-w-2xl">
      {sections.map((section) => (
        <section key={section.key} className="space-y-2">
          <h2 className={`text-xs font-bold uppercase ${section.tone}`}>
            {section.title} ({section.items.length})
          </h2>
          {section.items.map((lead) => (
            <AppointmentCard key={lead._id} lead={lead} now={now} {...cardProps} />
          ))}
        </section>
      ))}
    </div>
  );
};

export default AppointmentList; // Tải lười từ LeadsPage
