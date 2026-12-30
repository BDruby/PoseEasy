import { useState } from 'react';
import { MoveHorizontal } from 'lucide-react';

interface SplitCompareProps {
  whiteSrc: string;
  depthSrc: string;
  alt: string;
  initial?: number;
  className?: string;
  compact?: boolean;
  eager?: boolean;
  onImageClick?: () => void;
}

export function SplitCompare({
  whiteSrc,
  depthSrc,
  alt,
  initial = 50,
  className = '',
  compact = false,
  eager = false,
  onImageClick,
}: SplitCompareProps) {
  const [pct, setPct] = useState(initial);

  return (
    <div
      className={`relative select-none overflow-hidden bg-[#f9f8f5] dark:bg-[#1a1816] ${className}`}
      onDoubleClick={onImageClick}
    >
      {/* Base layer: White mannequin */}
      <img
        src={whiteSrc}
        alt={`${alt} 素体白模`}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        className="h-full w-full object-contain pointer-events-none"
      />

      {/* Clipped top layer: Depth map */}
      <img
        src={depthSrc}
        alt={`${alt} 深度图`}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        className="absolute inset-0 h-full w-full object-contain pointer-events-none"
        style={{ clipPath: `inset(0 0 0 ${pct}%)` }}
      />

      {/* Divider line & thumb */}
      <div
        className="pointer-events-none absolute inset-y-0 z-10 w-[1.5px] bg-[var(--accent)] shadow-[0_0_8px_rgba(0,0,0,0.28)]"
        style={{ left: `${pct}%` }}
      >
        <div
          className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full border border-[var(--accent)] bg-[var(--bg-surface)] text-[var(--accent)] shadow-md ${
            compact ? 'h-6 w-6' : 'h-8 w-8'
          }`}
        >
          <MoveHorizontal className={compact ? 'h-3 w-3' : 'h-4 w-4'} />
        </div>
      </div>

      {/* Labels */}
      {!compact && (
        <>
          <span className="pointer-events-none absolute left-2.5 bottom-2.5 z-10 rounded-full bg-[var(--text-ink)]/80 px-2 py-0.5 font-mono-tech text-[10px] text-[var(--bg-canvas)] backdrop-blur-sm">
            WHITE
          </span>
          <span className="pointer-events-none absolute right-2.5 bottom-2.5 z-10 rounded-full bg-[var(--depth)]/90 px-2 py-0.5 font-mono-tech text-[10px] text-white backdrop-blur-sm">
            DEPTH
          </span>
        </>
      )}

      {/* Accessible native range control */}
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={pct}
        aria-label={`拖动对比 ${alt} 的素体白模与深度图`}
        onChange={(e) => setPct(Number(e.target.value))}
        className="compare-range"
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );
}
