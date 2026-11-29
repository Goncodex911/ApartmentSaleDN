import React from 'react';

export type EmptyArtKind = 'empty' | 'offline' | 'success';

// Story 24.8: minh họa SVG nội tuyến (nét theo màu chữ), chuyển động chạy 1 lần — keyframes ở index.css
const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const ART: Record<EmptyArtKind, React.ReactNode> = {
  // Ngôi nhà + kính lúp lia nhẹ
  empty: (
    <>
      <path d="M8 22 20 12l12 10v12a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2z" {...stroke} />
      <path d="M16 36v-8h8v8" {...stroke} />
      <g className="art-sweep">
        <circle cx="30" cy="30" r="7" {...stroke} fill="white" />
        <path d="m35 35 5 5" {...stroke} />
      </g>
    </>
  ),
  // Sóng wifi nhấp nháy 2 lần rồi gạch chéo
  offline: (
    <>
      <g className="art-blink">
        <path d="M6 18a20 20 0 0 1 32 0" {...stroke} />
        <path d="M11 24a13 13 0 0 1 22 0" {...stroke} />
        <path d="M16 30a6 6 0 0 1 12 0" {...stroke} />
      </g>
      <circle cx="22" cy="35" r="1.5" fill="currentColor" />
      <path d="M8 8l28 28" {...stroke} pathLength={1} className="art-draw" style={{ animationDelay: '1s' }} />
    </>
  ),
  // Vòng tròn + dấu ✓ được vẽ ra
  success: (
    <>
      <circle cx="22" cy="22" r="16" {...stroke} pathLength={1} className="art-draw" />
      <path d="m15 22 5 5 9-10" {...stroke} pathLength={1} className="art-draw art-draw-late" />
    </>
  ),
};

export const EmptyArt: React.FC<{ kind: EmptyArtKind }> = ({ kind }) => (
  <svg viewBox="0 0 44 44" className="w-10 h-10" aria-hidden>
    {ART[kind]}
  </svg>
);
