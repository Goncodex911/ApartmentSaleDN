import React, { useState } from 'react';
import { AlarmClock } from 'lucide-react';
import { toast } from 'sonner';
import { ReminderPreferences, User } from '../../api/authApi.js';
import { userApi } from '../../api/userApi.js';
import { Switch } from '@/components/shadcn/switch';
import { ToggleChip } from '../apartment/formFields.js';

const DEFAULTS: ReminderPreferences = { telegram: true, sound: true, defaultOffsets: [30, 10], snoozeMinutes: 10 };
const OFFSET_PRESETS = [
  { offsets: [30, 10], label: '30p & 10p' },
  { offsets: [60, 15], label: '60p & 15p' },
  { offsets: [15, 0], label: '15p & đúng giờ' },
  { offsets: [10], label: '10p' },
];
const SNOOZE_CHOICES = [5, 10, 15] as const;
const sameOffsets = (a: number[], b: number[]) => [...a].sort().join() === [...b].sort().join();

/** Khối "Nhắc lịch hẹn" trong Hồ sơ (Story 27.5 AC3): lưu ngay khi đổi. */
export const ReminderSettingsSection: React.FC<{ user: User; onUpdated: (user: User) => void }> = ({ user, onUpdated }) => {
  const [preferences, setPreferences] = useState<ReminderPreferences>({ ...DEFAULTS, ...user.reminderPreferences });

  const save = async (patch: Partial<ReminderPreferences>) => {
    const previous = preferences;
    const next = { ...preferences, ...patch };
    setPreferences(next); // Đổi ngay trên giao diện, lỗi thì trả lại
    try {
      onUpdated((await userApi.updateProfile({ reminderPreferences: next })).data);
    } catch (err: any) {
      setPreferences(previous);
      toast.error(err.response?.data?.message || 'Không lưu được cài đặt nhắc lịch');
    }
  };

  const row = (label: string, hint: string | undefined, checked: boolean, onChange: (value: boolean) => void) => (
    <label className="flex items-center justify-between gap-3 min-h-[44px] cursor-pointer">
      <span>
        <span className="block text-slate-700 font-medium">{label}</span>
        {hint && <span className="block text-slate-500">{hint}</span>}
      </span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );

  return (
    <div className="space-y-2 p-3 rounded-xl border border-slate-200 bg-slate-50/60 text-xs">
      <p className="font-semibold text-slate-700 flex items-center gap-1">
        <AlarmClock className="w-3.5 h-3.5 text-indigo-700" aria-hidden /> Nhắc lịch hẹn
      </p>
      {row('Gửi qua Telegram', user.telegramChatId ? undefined : 'Cần liên kết Telegram ở trên', preferences.telegram, (telegram) => save({ telegram }))}
      {row('Chuông trong app', 'Kêu + rung khi đang mở app', preferences.sound, (sound) => save({ sound }))}
      <fieldset className="space-y-1.5">
        <legend className="text-slate-600 font-medium">Mốc nhắc mặc định khi hẹn khách</legend>
        <div className="flex flex-wrap gap-2">
          {OFFSET_PRESETS.map((preset) => (
            <ToggleChip key={preset.label} checked={sameOffsets(preferences.defaultOffsets, preset.offsets)} onChange={() => save({ defaultOffsets: preset.offsets })}>
              {preset.label}
            </ToggleChip>
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-1.5">
        <legend className="text-slate-600 font-medium">Báo lại sau</legend>
        <div className="flex flex-wrap gap-2">
          {SNOOZE_CHOICES.map((minutes) => (
            <ToggleChip key={minutes} checked={preferences.snoozeMinutes === minutes} onChange={() => save({ snoozeMinutes: minutes })}>
              {minutes} phút
            </ToggleChip>
          ))}
        </div>
      </fieldset>
    </div>
  );
};
