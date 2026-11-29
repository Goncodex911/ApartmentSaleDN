import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { cn } from '@/lib/utils';
import { progress } from '../../utils/progress.js';

/**
 * Story 24.2: thanh chờ 3px màu brand sát mép trên (dưới tai thỏ). Đang tải: tiến dần tới ~90% (nhanh rồi chậm);
 * xong: lấp đầy rồi mờ đi. Chỉ animate transform / opacity. Giảm chuyển động → thanh đứng yên, chỉ mờ vào / ra.
 */
export const TopProgressBar: React.FC = () => {
  const visible = useSyncExternalStore(progress.subscribe, progress.isVisible);
  const [phase, setPhase] = useState<'idle' | 'running' | 'done'>('idle');

  useEffect(() => {
    if (visible) setPhase('running');
    else setPhase((current) => (current === 'running' ? 'done' : current));
  }, [visible]);
  useEffect(() => {
    if (phase !== 'done') return;
    const timer = setTimeout(() => setPhase('idle'), 400);
    return () => clearTimeout(timer);
  }, [phase]);

  if (phase === 'idle') return null;
  return (
    <div role="progressbar" aria-label="Đang tải" aria-busy={phase === 'running'} className="fixed inset-x-0 top-[env(safe-area-inset-top)] z-[45] h-[3px] pointer-events-none">
      <div
        className={cn(
          'h-full origin-left rounded-r-full bg-primary shadow-[0_0_8px_hsl(var(--primary)/0.6)]',
          phase === 'running' ? 'animate-progress motion-reduce:animate-none' : 'opacity-0 transition-opacity duration-base'
        )}
      />
    </div>
  );
};
