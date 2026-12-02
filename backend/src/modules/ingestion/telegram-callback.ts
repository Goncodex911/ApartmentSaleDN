import { User } from '../auth/user.model.js';
import { LeadService } from '../leads/lead.service.js';
import { appointmentActionSchema } from '../leads/lead.validation.js';

/**
 * Nút bấm dưới tin nhắc lịch hẹn trên Telegram (Story 27.4 AC2): "✅ Đã nhận" / "⏰ Nhắc lại 10p".
 * Chỉ chủ khách (telegramChatId khớp người bấm + khách thuộc CTV đó) mới đổi được dữ liệu.
 */
const CALLBACK_PATTERN = /^appt_(ack|snooze):([a-f0-9]{24})(?::(\d{1,2}))?$/;

interface CallbackQuery {
  id: string;
  data?: string;
  from: { id: number };
  message?: { message_id: number; text?: string; chat: { id: number } };
}

const callBot = (token: string, method: string, body: object) =>
  fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => undefined);

const vnTime = (date: Date) => date.toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hour12: false });

export async function handleCallbackQuery(token: string, query: CallbackQuery): Promise<void> {
  const match = CALLBACK_PATTERN.exec(query.data ?? '');
  if (!match) {
    await callBot(token, 'answerCallbackQuery', { callback_query_id: query.id });
    return;
  }
  const [, kind, leadId, minutes] = match;

  let reply: string;
  try {
    const user = await User.findOne({ telegramChatId: String(query.from.id), status: 'ACTIVE' }).select('_id').lean();
    if (!user) throw { status: 403 };
    const input = appointmentActionSchema.parse(kind === 'ack' ? { action: 'acknowledge' } : { action: 'snooze', snoozeMinutes: Number(minutes) });
    const lead = await LeadService.appointmentAction(leadId, String(user._id), input);
    reply = kind === 'ack' ? `✅ Đã nhận lúc ${vnTime(new Date())}` : `⏰ Sẽ nhắc lại lúc ${vnTime(lead.snoozeUntil!)}`;
  } catch (err) {
    const status = (err as { status?: number }).status;
    // Khách của người khác coi như không tồn tại (404) → cùng 1 câu, không lộ khách có tồn tại hay không
    const message = status === 403 || status === 404 ? 'Không có quyền với lịch hẹn này' : (err as { message?: string }).message || 'Có lỗi, vui lòng thử lại';
    await callBot(token, 'answerCallbackQuery', { callback_query_id: query.id, text: message, show_alert: true });
    return;
  }

  await callBot(token, 'answerCallbackQuery', { callback_query_id: query.id, text: reply });
  // Ghi kết quả vào tin gốc và bỏ nút → không bấm lại nhầm
  if (query.message) {
    await callBot(token, 'editMessageText', {
      chat_id: query.message.chat.id,
      message_id: query.message.message_id,
      text: `${query.message.text ?? ''}\n\n${reply}`.trim(),
      reply_markup: { inline_keyboard: [] },
    });
  }
}
