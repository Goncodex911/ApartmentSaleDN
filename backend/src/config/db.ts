import mongoose from 'mongoose';
import { record } from '../modules/health/service-health.js';

export async function connectDB(): Promise<void> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables');
  }

  // Story 26.5: mất kết nối giữa chừng → trang Sức khỏe hệ thống thấy ngay (driver tự kết nối lại)
  mongoose.connection.on('disconnected', () => {
    console.error('[MongoDB] Mất kết nối CSDL — đang thử kết nối lại');
    record('mongo', 'error', 'Mất kết nối CSDL');
  });
  mongoose.connection.on('reconnected', () => {
    console.log('[MongoDB] Đã kết nối lại CSDL');
    record('mongo', 'ok');
  });

  try {
    // Story 26.5: báo lỗi sau 10 giây thay vì treo request (mặc định 30 giây); Atlas M0 giới hạn số kết nối → pool 10
    const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000, socketTimeoutMS: 45_000, maxPoolSize: 10 });
    console.log(`[MongoDB] Kết nối thành công tới Cluster: ${conn.connection.host}`);
  } catch (error) {
    console.error('[MongoDB] Lỗi kết nối CSDL:', error);
    process.exit(1);
  }
}
