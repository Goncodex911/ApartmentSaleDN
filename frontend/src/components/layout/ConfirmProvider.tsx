import React, { createContext, useCallback, useContext, useState } from 'react';
import * as AlertDialogPrimitive from '@radix-ui/react-alert-dialog';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/shadcn/alert-dialog';
import { Button } from '../ui/Button.js';

interface ConfirmOptions {
  title: string;
  description?: string;
  confirmText?: string;
  tone?: 'default' | 'danger';
}
type Confirm = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<Confirm>(async () => false);

/** Story 22.2: `const ok = await confirm({ ... })` thay `window.confirm` — hộp xác nhận shadcn (AlertDialog). */
export const useConfirm = () => useContext(ConfirmContext);

/**
 * 1 hộp xác nhận dùng chung cho cả app (đặt ở AppShell). Radix tự focus nút Hủy khi mở (tránh xóa nhầm),
 * Esc / bấm nền = Hủy. Điện thoại: 2 nút xếp dọc, nút chính ở dưới cho ngón cái.
 * Dùng Action / Cancel gốc của Radix + Button của app (cao 44px) thay vì bản shadcn (đã gắn sẵn class nút 36px).
 */
export const ConfirmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [pending, setPending] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);
  const confirm = useCallback<Confirm>((options) => new Promise((resolve) => setPending({ ...options, resolve })), []);
  const close = (ok: boolean) => {
    pending?.resolve(ok); // Gọi 2 lần (Action rồi onOpenChange) vô hại: Promise chỉ nhận lần đầu
    setPending(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <AlertDialog open={Boolean(pending)} onOpenChange={(open) => !open && close(false)}>
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-2xl shadow-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>{pending?.title}</AlertDialogTitle>
            {pending?.description && <AlertDialogDescription className="text-base sm:text-sm text-slate-600">{pending.description}</AlertDialogDescription>}
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col gap-2 sm:flex-row">
            <AlertDialogPrimitive.Cancel asChild>
              <Button variant="outline">Hủy</Button>
            </AlertDialogPrimitive.Cancel>
            <AlertDialogPrimitive.Action asChild>
              <Button variant={pending?.tone === 'danger' ? 'danger' : 'primary'} onClick={() => close(true)}>
                {pending?.confirmText || 'Đồng ý'}
              </Button>
            </AlertDialogPrimitive.Action>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ConfirmContext.Provider>
  );
};
