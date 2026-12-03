/**
 * Thả tay khi kéo nút trượt trạng thái (Story 28.1 AC7): chiếu theo quán tính (công thức cuộn của Apple)
 * rồi chọn ô gần điểm dừng dự kiến nhất → vuốt nhanh nhẹ cũng sang được ô kế bên.
 * position: mép trái nút trượt (px, 0 = ô đầu); velocity: px/ms; decelerationRate 0.99 = dừng nhanh, hợp thanh ngắn.
 */
export function nearestSegment(position: number, velocity: number, segmentWidth: number, count: number, decelerationRate = 0.99): number {
  const projected = position + (velocity * decelerationRate) / (1 - decelerationRate);
  return Math.min(count - 1, Math.max(0, Math.round(projected / segmentWidth)));
}
