import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSheetDrag } from '../../hooks/useSheetDrag.js';
import { isViewTransitionActive } from '../../utils/viewTransition.js';

interface SheetModalRenderProps {
  handleProps: ReturnType<typeof useSheetDrag>['handleProps'];
  contentRef: React.RefObject<HTMLDivElement>;
  close: () => void; // Đóng có hiệu ứng (nút X / Hủy / sau khi lưu)
}

interface SheetModalProps {
  onClose: () => void; // Gỡ hộp khỏi DOM — gọi sau khi hiệu ứng đóng xong
  confirmClose?: () => Promise<boolean>; // Có thay đổi chưa lưu → hỏi trước khi đóng
  closing?: boolean; // Chuyển sang true → tự đóng có hiệu ứng (VD lưu xong)
  as?: 'div' | 'form';
  onSubmit?: React.FormEventHandler;
  children: (props: SheetModalRenderProps) => React.ReactNode;
}

const desktopQuery = '(min-width: 640px)';

/**
 * Story 24.6: hộp toàn màn hình trên điện thoại, trượt lên / xuống bằng lò xo, vuốt xuống để đóng (dùng chung useSheetDrag).
 * Máy tính: hộp giữa màn hình, scale-in + mờ. Render qua portal — transform khi kéo không làm lệch hộp `fixed` bên trong.
 * Mở bằng chuyển cảnh ảnh (Story 24.3) → không trượt, để ảnh phóng lên và phần còn lại mờ vào (không chồng 2 hiệu ứng).
 */
export const SheetModal: React.FC<SheetModalProps> = ({ onClose, confirmClose, closing, as = 'div', onSubmit, children }) => {
  const sheetRef = useRef<HTMLElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [isMobile] = useState(() => !window.matchMedia(desktopQuery).matches);
  const [morphing] = useState(isViewTransitionActive); // Đọc lúc render, ngay trong lần cập nhật của chuyển cảnh
  const { handleProps, dismiss } = useSheetDrag({
    sheetRef, overlayRef, contentRef, snapPoints: [1], enabled: isMobile, skipOpenAnimation: morphing, confirmClose, onClose,
  });

  // Mở bằng chuyển cảnh ảnh → đóng cũng để chuyển cảnh lo (ảnh thu về thẻ), không trượt; kéo tay thì vẫn trượt
  const close = () => (morphing && !confirmClose ? onClose() : dismiss());

  useEffect(() => {
    if (closing) dismiss();
  }, [closing]); // Chỉ chạy khi được yêu cầu đóng

  // Esc đóng hộp — chỉ khi đây là hộp trên cùng (lightbox / bảng trượt / hộp xác nhận mở sau tự xử lý Esc)
  useEffect(() => {
    const isTopmost = () => [...document.querySelectorAll('[aria-modal="true"]')].pop() === sheetRef.current;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && isTopmost() && close();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }); // Gắn lại mỗi lần render để luôn dùng close mới nhất

  const Panel = as as 'div';
  return createPortal(
    <div className="fixed inset-0 z-50 sm:flex sm:items-center sm:justify-center sm:p-4">
      <div
        ref={overlayRef}
        className="absolute inset-0 bg-black/50 touch-none sm:animate-fade-in"
        style={{ opacity: isMobile && !morphing ? 0 : 1 }}
        onClick={close}
        aria-hidden
      />
      <Panel
        ref={sheetRef as React.RefObject<HTMLDivElement>}
        role="dialog"
        aria-modal="true"
        {...(as === 'form' ? { onSubmit, noValidate: true } : {})}
        // Điện thoại: đặt sẵn ngoài màn hình → hook trượt lên (mở bằng chuyển cảnh ảnh thì đặt sẵn tại chỗ)
        style={isMobile ? { transform: morphing ? 'none' : 'translate3d(0, 100%, 0)' } : undefined}
        className="absolute inset-0 flex flex-col bg-white overflow-hidden max-sm:will-change-transform sm:relative sm:inset-auto sm:h-auto sm:max-h-[90vh] sm:w-full sm:max-w-2xl sm:rounded-2xl sm:shadow-dialog sm:animate-scale-in"
      >
        {children({ handleProps, contentRef, close })}
      </Panel>
    </div>,
    document.body
  );
};

/** Thanh nắm kéo (chỉ hiện trên điện thoại). */
export const SheetGrabber: React.FC = () => <div className="w-10 h-1.5 mx-auto mt-2 rounded-full bg-slate-300 sm:hidden" aria-hidden />;
