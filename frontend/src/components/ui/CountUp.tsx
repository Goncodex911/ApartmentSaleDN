import React, { useEffect, useRef, useState } from 'react';

const DURATION_MS = 360; // = --dur-slow
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/**
 * Story 24.4: số chạy từ giá trị cũ tới mới khi đổi (VD "87 căn hộ" khi lọc); lần đầu hiện thẳng.
 * `tabular-nums` để chữ số không nhảy bề ngang; giảm chuyển động → đổi ngay.
 */
export const CountUp: React.FC<{ value: number }> = ({ value }) => {
  const [shown, setShown] = useState(value);
  const from = useRef(value);

  useEffect(() => {
    const start = from.current;
    from.current = value;
    if (start === value || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setShown(value);
    const began = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - began) / DURATION_MS);
      setShown(Math.round(start + (value - start) * easeOut(t)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <span className="tabular-nums">{shown}</span>;
};
