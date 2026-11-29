import React from 'react';
import { Search } from 'lucide-react';
import { fieldClass } from '../ui/Input.js';
import { Tabs, TabsList, TabsTrigger } from '@/components/shadcn/tabs';

/** Ô tìm của trang quản trị (Epic 13): chữ 16px (iPhone không tự phóng to), icon kính lúp. */
export const AdminSearch: React.FC<{ value: string; onChange: (value: string) => void; placeholder: string }> = ({ value, onChange, placeholder }) => (
  <label className="relative block">
    <span className="sr-only">{placeholder}</span>
    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" aria-hidden />
    <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`${fieldClass} pl-10`} />
  </label>
);

/** Hàng tab lọc dạng chip, cuộn ngang trên điện thoại, vùng chạm 44px (Story 22.3). */
export const AdminFilterTabs: React.FC<{ tabs: { id: string; label: string }[]; value: string; onChange: (id: string) => void; label: string }> = ({
  tabs,
  value,
  onChange,
  label,
}) => (
  <Tabs value={value} onValueChange={onChange}>
    <TabsList
      aria-label={label}
      className="flex h-auto justify-start gap-2 overflow-x-auto scrollbar-none -mx-4 px-4 bg-transparent p-0 rounded-none"
    >
      {tabs.map((tab) => (
        <TabsTrigger
          key={tab.id}
          value={tab.id}
          className="shrink-0 min-h-[44px] h-11 px-4 rounded-full border border-slate-200 bg-white text-slate-700 hover:border-slate-300 cursor-pointer data-[state=active]:border-brand-accent data-[state=active]:bg-brand-accent data-[state=active]:text-white data-[state=active]:shadow-none"
        >
          {tab.label}
        </TabsTrigger>
      ))}
    </TabsList>
  </Tabs>
);
