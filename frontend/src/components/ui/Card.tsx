import React from 'react';
import { cn } from '@/lib/utils';

/** Khung thẻ chuẩn (Story 12.1, token shadcn từ 22.1): nền card, bo rounded-2xl, viền border. `padded={false}` khi bên trong tự canh lề (ảnh tràn viền). */
export const Card: React.FC<React.HTMLAttributes<HTMLDivElement> & { padded?: boolean }> = ({ padded = true, className, ...rest }) => (
  <div className={cn('bg-card text-card-foreground rounded-2xl border border-border shadow-card', padded && 'p-4', className)} {...rest} />
);
