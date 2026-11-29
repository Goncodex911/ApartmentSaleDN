import React from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/shadcn/tooltip';

/**
 * Story 22.4: chú thích cho nút chỉ có icon — hiện khi rê chuột / focus bàn phím trên máy tính.
 * Radix Tooltip không mở khi chạm trên màn cảm ứng → chạm vẫn là bấm. Cần TooltipProvider (đặt ở AppShell).
 * `children` phải là 1 phần tử nhận ref (nút); `disabled` → trả nguyên nút (VD nút đã có chữ).
 */
export const IconTooltip: React.FC<{ label: string; disabled?: boolean; children: React.ReactElement }> = ({ label, disabled, children }) =>
  disabled ? (
    children
  ) : (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
