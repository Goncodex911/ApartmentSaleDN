/**
 * Story 26.3: lọc sơ tin Telegram KHÔNG cần AI — tin không có giá và không có từ khóa cho thuê
 * (chào hỏi, hỏi giá, "ib em"…) thì bỏ qua, không tốn lượt Gemini.
 * Chỉ dùng cho tin tự động (cào / bot); người dùng tự dán tin thì không lọc.
 */
const fold = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();

// Giá: "8tr", "8 triệu", "8,5tr", "8.000.000", "8m", "$400", "400 usd", "15k"... (sau khi bỏ dấu)
const PRICE = /\d+([.,]\d+)?\s*(tr\b|trieu|m\b|k\b|usd|\$|d\/thang|vnd)|\$\s*\d|\d{1,3}([.,]\d{3}){2,}/;
// Từ khóa tin cho thuê (Việt + Anh), đã bỏ dấu
const KEYWORDS = /cho thue|can ho|chung cu|studio|phong ngu|\b\d\s*(pn|n|br)\b|\d\s*n\s*\d\s*k|\d+\s*m2\b|for rent|bedroom|apartment|nha nguyen can|phong tro|homestay|villa|penthouse|duplex/;

export function looksLikeRental(text: string): boolean {
  const folded = fold(text);
  return PRICE.test(folded) || KEYWORDS.test(folded);
}
