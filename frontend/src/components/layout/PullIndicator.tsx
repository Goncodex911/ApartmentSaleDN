import React from 'react';

const RADIUS = 9;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * Vòng kéo-để-làm-mới (Story 9.4, 24.8): cung tròn tiến theo độ kéo (0 → đầy ở ngưỡng), thả tay → quay tới khi tải xong.
 * `motion-reduce`: không trượt theo ngón tay, không vẽ cung — chỉ hiện vòng quay khi đang tải.
 */
export const PullIndicator: React.FC<{ pull: number; refreshing: boolean; progress: number }> = ({ pull, refreshing, progress }) => {
  if (!pull && !refreshing) return null;
  return (
    <div
      aria-live="polite"
      className={`fixed left-1/2 top-[calc(3.5rem+env(safe-area-inset-top))] z-40 -translate-x-1/2 w-10 h-10 rounded-full bg-white shadow-float flex items-center justify-center motion-reduce:!transform-none ${refreshing ? '' : 'motion-reduce:hidden'}`}
      style={{ transform: `translate(-50%, ${refreshing ? 16 : pull / 2}px)` }}
    >
      <svg viewBox="0 0 24 24" className={`w-6 h-6 -rotate-90 ${refreshing ? 'animate-spin' : ''}`} aria-label={refreshing ? 'Đang tải lại' : undefined} aria-hidden={!refreshing}>
        <circle cx="12" cy="12" r={RADIUS} fill="none" strokeWidth="2.5" className="stroke-slate-200" />
        <circle
          cx="12" cy="12" r={RADIUS} fill="none" strokeWidth="2.5" strokeLinecap="round"
          className={progress >= 1 || refreshing ? 'stroke-indigo-600' : 'stroke-slate-400'}
          strokeDasharray={CIRCUMFERENCE}
          // Đang tải: cung 3/4 để thấy vòng quay
          strokeDashoffset={CIRCUMFERENCE * (1 - (refreshing ? 0.75 : progress))}
        />
      </svg>
    </div>
  );
};
