/**
 * Story 26.2: lỗi Gemini có mã + thông điệp tiếng Việt (trước đây ném Error thường → "Lỗi máy chủ nội bộ").
 * errorHandler trả đúng status + message + code; giao diện dựa vào code để gợi ý "Nhập tay".
 */
const AI_ERRORS = {
  AI_QUOTA: { status: 429, message: 'AI đã hết lượt miễn phí hôm nay — hãy nhập tay hoặc thử lại sau.' },
  AI_BUSY: { status: 503, message: 'AI đang quá tải, vui lòng thử lại sau khoảng 1 phút.' },
  AI_TIMEOUT: { status: 504, message: 'AI phản hồi quá lâu — thử lại hoặc rút ngắn nội dung tin.' },
  AI_BAD_OUTPUT: { status: 502, message: 'AI trả kết quả không đọc được, vui lòng thử lại.' },
  AI_CONFIG: { status: 503, message: 'AI chưa được cấu hình đúng (API key / model) — báo Admin kiểm tra.' },
  // Story 29.2: Google từ chối IP máy chủ theo vùng (Render Singapore, 12/2026) — không phải key sai, thử lại vô ích
  AI_REGION: { status: 503, message: 'Google đang chặn AI theo vùng máy chủ — báo Admin. Tạm thời hãy nhập tay.' },
  AI_ERROR: { status: 502, message: 'Không kết nối được AI, vui lòng thử lại sau.' },
} as const;

export type AiErrorCode = keyof typeof AI_ERRORS;

export class AiError extends Error {
  readonly status: number;
  constructor(readonly code: AiErrorCode) {
    super(AI_ERRORS[code].message);
    this.status = AI_ERRORS[code].status;
  }
}

// Netlify cắt request chuyển tiếp sau ~26 giây → AI phải xong trước, chừa thời gian cho khử trùng + lưu DB
export const USER_WAIT_AI_MS = 20_000;

const AUTH_HINT = /API_KEY_INVALID|API key not valid|UNAUTHENTICATED|PERMISSION_DENIED/i;
// Google ghi loại hạn mức trong quotaId, VD "GenerateRequestsPerDayPerProjectPerModel-FreeTier"
const DAILY_QUOTA = /PerDay|per day/i;

export const REGION_BLOCKED = /User location is not supported/i;

/** HTTP lỗi của Gemini → AiError. 404 = model không tồn tại (sai GEMINI_MODEL) → coi là cấu hình. */
export function aiErrorFromResponse(status: number, body = ''): AiError {
  if (status === 400 && REGION_BLOCKED.test(body)) return new AiError('AI_REGION');
  if (status === 401 || status === 403 || status === 404 || AUTH_HINT.test(body)) return new AiError('AI_CONFIG');
  if (status === 429) return new AiError(DAILY_QUOTA.test(body) ? 'AI_QUOTA' : 'AI_BUSY');
  if (status >= 500) return new AiError('AI_BUSY');
  return new AiError('AI_ERROR');
}
