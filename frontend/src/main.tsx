import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.js';
import './index.css';
import { apiClient } from './api/client.js';

// Story 26.6: đánh thức máy chủ ngay khi mở app (kể cả màn đăng nhập / trang khách) — chạy nền, lỗi bỏ qua
apiClient.get('/health').catch(() => undefined);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

