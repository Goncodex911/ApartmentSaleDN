import React, { Suspense, createContext, lazy, useContext, useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { User, authApi } from '../../api/authApi.js';
import { submissionApi } from '../../api/submissionApi.js';
import { Apartment, apartmentApi } from '../../api/apartmentApi.js';
import { useCurrentUser } from '../../hooks/useCurrentUser.js';
import { notifySubmissionsChanged, usePendingSubmissionCount } from '../../hooks/useSubmissions.js';
import { APARTMENTS_CHANGED } from '../../hooks/useApartmentSearch.js';
import { clearOfflineData } from '../../utils/offlineCache.js';
import { Navbar } from './Navbar.js';
import { BottomNav } from './BottomNav.js';
import { AccountMenu } from './AccountMenu.js';
import { BottomSheet } from './BottomSheet.js';
import { InstallPrompt } from './InstallPrompt.js';
import { ChangePasswordSheet } from '../profile/ChangePasswordSheet.js';
import { LiveToast } from './LiveToast.js';
import { useRealtimeInventory } from '../../hooks/useRealtimeInventory.js';
import { saveAdminMode } from '../admin/adminNav.js';
import { ConfirmProvider } from './ConfirmProvider.js';
import { TopProgressBar } from './TopProgressBar.js';
import { Toaster } from '@/components/shadcn/sonner';
import { TooltipProvider } from '@/components/shadcn/tooltip';

// Story 19.11: hộp chỉ mở khi bấm (Hồ sơ, Nhập tin AI, Đăng tin) tải khi cần → bundle chính nhẹ hơn
const ProfileModal = lazy(() => import('../profile/ProfileModal.js').then((m) => ({ default: m.ProfileModal })));
const QuickPasteModal = lazy(() => import('../apartment/QuickPasteModal.js').then((m) => ({ default: m.QuickPasteModal })));
// Story 27.5: hộp báo thức lịch hẹn — tải lười để không làm nặng bundle chính
const AppointmentAlarmModal = lazy(() => import('../leads/AppointmentAlarmModal.js'));
const ApartmentModal = lazy(() => import('../apartment/ApartmentModal.js').then((m) => ({ default: m.ApartmentModal })));

interface AppContextValue {
  user: User | null;
  openQuickPaste: () => void;
  openSubmit: () => void;
  openAccount: () => void; // Story 16.1: menu "Thêm" của khu Quản trị mở hộp Tài khoản
}
const noop = () => undefined;
const AppContext = createContext<AppContextValue>({ user: null, openQuickPaste: noop, openSubmit: noop, openAccount: noop });
export const useApp = () => useContext(AppContext);

type Panel = 'account' | 'profile' | 'password' | 'quickPaste' | 'manualAdd' | 'submit' | null;

/**
 * Khung chung của các trang sau đăng nhập (Story 9.3): tải người dùng 1 lần, thanh trên, menu đáy (điện thoại)
 * và các hộp dùng chung — Tài khoản, Hồ sơ, Nhập tin AI (Quản lý), Đăng tin (CTV).
 */
export const AppShell: React.FC = () => {
  const navigate = useNavigate();
  const pathname = useLocation().pathname;
  const adminArea = pathname.startsWith('/admin'); // Story 16.1: khu Quản trị có menu riêng (AdminLayout)
  // Story 28.2: trang Thêm / Sửa khách có thanh đầu + nút Lưu riêng → ẩn thanh điều hướng chung
  const focusPage = /^\/leads\/(new|[^/]+\/edit)$/.test(pathname);
  const { user, setUser } = useCurrentUser();
  const [panel, setPanel] = useState<Panel>(null);
  const isManager = user?.role === 'ADMIN' || user?.role === 'MANAGER';
  const pendingCount = usePendingSubmissionCount(isManager);
  const liveUpdates = useRealtimeInventory(user); // Story 11.4: kho phòng cập nhật tức thì
  const close = () => setPanel(null);
  // Story 21.3: nhập tin AI xong → mở form sửa căn vừa tạo để thêm ảnh (lỗi tải căn → hộp Nhập tin tự báo)
  const [editing, setEditing] = useState<{ apartment: Apartment; notice?: string } | null>(null);
  const openEdit = async (apartmentId: string, fromAi: boolean) => {
    const { data } = await apartmentApi.getApartmentById(apartmentId);
    setEditing({ apartment: data, notice: fromAi ? 'Căn vừa nhập bằng AI — thêm ảnh và kiểm tra thông tin' : undefined });
    setPanel(null);
  };
  // Story 13.9: đang dùng mật khẩu tạm Admin cấp → mỗi lần mở app tự mở bảng Đổi mật khẩu (đóng tạm được, không khóa app)
  const mustChangePassword = Boolean(user?.mustChangePassword);
  useEffect(() => {
    if (mustChangePassword) setPanel('password');
  }, [mustChangePassword]);
  // Story 16.1: Admin mở lại app ("/") vào chế độ dùng gần nhất
  const isAdmin = user?.role === 'ADMIN';
  useEffect(() => {
    if (isAdmin) saveAdminMode(adminArea ? 'admin' : 'app');
  }, [isAdmin, adminArea]);

  const logout = async () => {
    await authApi.logout().catch(() => undefined); // Lỗi mạng khi đăng xuất thì vẫn xóa phiên ở máy
    await clearOfflineData(); // Không để dữ liệu Bảng hàng (có SĐT chủ nhà) lại trên máy
    localStorage.clear();
    navigate('/login');
  };

  const context = useMemo(
    () => ({ user, openQuickPaste: () => setPanel('quickPaste'), openSubmit: () => setPanel('submit'), openAccount: () => setPanel('account') }),
    [user]
  );
  const accountMenu = user && (
    <AccountMenu user={user} onProfile={() => setPanel('profile')} onNavigate={(path) => {
        close();
        navigate(path);
      }} onLogout={logout} />
  );

  return (
    <AppContext.Provider value={context}>
      <TooltipProvider delayDuration={300}>
      <ConfirmProvider>
      {/* Story 22.2: thông báo nổi thay alert(); trên-giữa để không che menu đáy; nền sáng như app */}
      <Toaster position="top-center" theme="light" richColors closeButton />
      <TopProgressBar /> {/* Story 24.2 */}
      <div className="min-h-screen bg-slate-50">
        {!focusPage && <Navbar user={user} pendingCount={pendingCount} accountMenu={accountMenu} adminArea={adminArea} />}
        <Outlet />
        <LiveToast
          toast={liveUpdates.toast}
          onDismiss={liveUpdates.dismiss}
          onView={() => {
            window.dispatchEvent(new Event(APARTMENTS_CHANGED));
            navigate('/apartments');
          }}
        />
        {user && !panel && <InstallPrompt />}
        {user && (
          <Suspense fallback={null}>
            <AppointmentAlarmModal preferences={user.reminderPreferences} />
          </Suspense>
        )}
        {user && !adminArea && !focusPage && (
          <BottomNav
            isManager={isManager}
            isAdmin={isAdmin}
            pendingCount={pendingCount}
            onMainAction={() => setPanel(isManager ? 'quickPaste' : 'submit')}
            onAccount={() => setPanel('account')}
          />
        )}
      </div>

      {panel === 'account' && accountMenu && <BottomSheet title="Tài khoản" onClose={close}>{accountMenu}</BottomSheet>}
      <Suspense fallback={null}>
      {panel === 'profile' && user && <ProfileModal user={user} onClose={close} onProfileUpdated={setUser} onChangePassword={() => setPanel('password')} />}
      {panel === 'password' && <ChangePasswordSheet forced={mustChangePassword} onDone={setUser} onClose={close} />}
      {panel === 'quickPaste' && (
        <QuickPasteModal
          onClose={close}
          onSuccess={() => {
            window.dispatchEvent(new Event(APARTMENTS_CHANGED));
            navigate('/apartments');
          }}
          onEdit={openEdit}
          onManual={() => setPanel('manualAdd')}
        />
      )}
      {panel === 'manualAdd' && ( // Story 26.2: AI hết lượt → Thêm căn tay vào kho
        <ApartmentModal
          onClose={close}
          onSuccess={() => { // Form tự đóng sau "Đã lưu ✓" (Story 24.5) → gọi onClose
            window.dispatchEvent(new Event(APARTMENTS_CHANGED));
            navigate('/apartments');
          }}
        />
      )}
      {editing && (
        <ApartmentModal
          initialData={editing.apartment}
          notice={editing.notice}
          onClose={() => {
            setEditing(null);
            window.dispatchEvent(new Event(APARTMENTS_CHANGED)); // Đóng không lưu: căn đã tạo vẫn hiện trong Bảng hàng
          }}
        />
      )}
      {panel === 'submit' && (
        <ApartmentModal
          heading="Đăng tin"
          submitLabel="Gửi Quản lý duyệt"
          onSave={async (payload) => {
            await submissionApi.create(payload);
            notifySubmissionsChanged();
            navigate('/submissions'); // Xem tin vừa gửi ở trạng thái Chờ duyệt
          }}
          onClose={close}
        />
      )}
      </Suspense>
      </ConfirmProvider>
      </TooltipProvider>
    </AppContext.Provider>
  );
};
