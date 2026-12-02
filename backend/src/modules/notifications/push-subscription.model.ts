import { Schema, model, Types } from 'mongoose';

// Thiết bị đã bật thông báo đẩy (Web Push) của từng người (Story 27.3)
export interface IPushSubscription {
  userId: Types.ObjectId;
  endpoint: string;
  keys: { p256dh: string; auth: string };
  userAgent?: string;
  lastSuccessAt?: Date;
  createdAt: Date;
}

const pushSubscriptionSchema = new Schema<IPushSubscription>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    endpoint: { type: String, required: true, unique: true },
    keys: {
      p256dh: { type: String, required: true },
      auth: { type: String, required: true },
    },
    userAgent: { type: String, maxlength: 300 },
    lastSuccessAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'push_subscriptions' }
);

export const PushSubscription = model<IPushSubscription>('PushSubscription', pushSubscriptionSchema);
