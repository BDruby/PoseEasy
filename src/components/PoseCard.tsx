import { useState } from 'react';
import { Eye, Heart, Plus } from 'lucide-react';
import type { PoseGroup, PoseItem, PoseRenderMode } from '../types';
import { useApp } from '../store/AppContext';
import { SplitCompare } from './SplitCompare';

interface PoseCardProps {
  group: PoseGroup;
  mode: PoseRenderMode;
  eager?: boolean;
  onInspect: (pose: PoseItem, group: PoseGroup) => void;
}

export function PoseCard({ group, mode, eager = false, onInspect }: PoseCardProps) {
  const { setPose, toggleFavorite, isFavorite } = useApp();
  const [angleIdx, setAngleIdx] = useState(() => {
    const fi = group.angles.findIndex((a) => a.angle === '正面');
    return fi >= 0 ? fi : 0;
  });

  const activePose = group.angles[angleIdx] || group.defaultPose;
  const fav = isFavorite('poses', activePose.id);

  // Smooth horizontal hover angle scrubbing across the pose card!
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode === 'compare' || group.angles.length <= 1 || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(0.999, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const nextIdx = Math.floor(ratio * group.angles.length);
    if (nextIdx !== angleIdx) setAngleIdx(nextIdx);
  };

  return (
    <article className="atelier-card gallery-card-contain group flex flex-col overflow-hidden">
      <div
        className="relative aspect-[3/4] w-full overflow-hidden bg-[#faf8f4] dark:bg-[#191714]"
        onPointerMove={handlePointerMove}
      >
        {mode === 'compare' ? (
          <SplitCompare
            whiteSrc={activePose.thumbUrl}
            depthSrc={activePose.depthThumbUrl}
            alt={`${group.name} · ${activePose.angle}`}
            className="h-full w-full"
            compact
            eager={eager}
            onImageClick={() => onInspect(activePose, group)}
          />
        ) : (
          <button
            type="button"
            onClick={() => onInspect(activePose, group)}
            className="block h-full w-full cursor-zoom-in"
            aria-label={`查看 ${group.name} · ${activePose.angle} 大图`}
          >
            <img
              src={mode === 'depth' ? activePose.depthThumbUrl : activePose.thumbUrl}
              alt={`${group.name} · ${activePose.angle}`}
              loading={eager ? 'eager' : 'lazy'}
              decoding="async"
              className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-[1.02]"
            />
          </button>
        )}

        {/* Top pills */}
        <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-20 flex items-center justify-between gap-1">
          <span className="font-mono-tech rounded-full bg-[var(--text-ink)]/82 px-2 py-0.5 text-[10px] font-medium text-[var(--bg-canvas)] backdrop-blur-sm">
            {group.poseNo || activePose.id}
          </span>
          <div className="flex items-center gap-1">
            {group.nsfw && (
              <span className="font-mono-tech rounded-full bg-[var(--warn)] px-1.5 py-0.5 text-[9px] font-semibold text-white">
                18+
              </span>
            )}
            <span className="rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)]/92 px-2 py-0.5 text-[10px] font-medium text-[var(--text-ink)] backdrop-blur-sm">
              {activePose.angle}
            </span>
          </div>
        </div>

        {/* Quick hover actions */}
        <div className="absolute right-2.5 bottom-2.5 z-20 flex items-center gap-1.5 opacity-95 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onInspect(activePose, group);
            }}
            aria-label="放大对比预览"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)]/95 text-[var(--text-ink)] shadow-sm hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite('poses', activePose.id, group.name);
            }}
            aria-label={fav ? '取消收藏' : '收藏姿势'}
            className={`flex h-8 w-8 items-center justify-center rounded-full border shadow-sm cursor-pointer ${
              fav
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border-hair)] bg-[var(--bg-surface)]/95 text-[var(--text-ink)] hover:border-[var(--accent)]'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${fav ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Clean Angle Scrubber Dots */}
        {group.angles.length > 1 && (
          <div className="pointer-events-auto absolute left-2.5 bottom-2.5 z-20 flex items-center gap-1 rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)]/92 px-1.5 py-1 backdrop-blur-sm">
            {group.angles.map((a, idx) => {
              const active = idx === angleIdx;
              return (
                <button
                  key={a.id}
                  type="button"
                  title={a.angle}
                  aria-label={`切换到${a.angle}视角`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setAngleIdx(idx);
                  }}
                  className={`rounded-full transition-all cursor-pointer ${
                    active
                      ? 'h-2 w-4 bg-[var(--accent)]'
                      : 'h-2 w-2 bg-[var(--border-strong)] hover:bg-[var(--text-muted)]'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Meta footer */}
      <div className="flex flex-1 flex-col justify-between gap-2.5 p-3.5">
        <div>
          <h3 className="line-clamp-1 text-[13.5px] font-semibold text-[var(--text-ink)]">{group.name}</h3>
          <p className="mt-0.5 flex items-center justify-between text-[11.5px] text-[var(--text-muted)]">
            <span>{group.category}</span>
            <span className="font-mono-tech text-[10.5px] text-[var(--text-faint)]">
              {group.angles.length} 视角
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPose(activePose, mode === 'depth')}
          className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hair)] bg-[var(--bg-canvas)] text-[12px] font-medium text-[var(--text-ink)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          加入配方{mode === 'depth' ? '（深度图）' : ''}
        </button>
      </div>
    </article>
  );
}
