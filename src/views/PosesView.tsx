import { useMemo, useState } from 'react';
import { Box, Lock, Plus, RotateCcw, Search } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { PoseCard } from '../components/PoseCard';
import { ANGLE_ORDER } from '../lib/constants';
import type { LightboxTarget, PoseRenderMode } from '../types';

export function PosesView() {
  const {
    catalog,
    loading,
    sfwMode,
    requestToggleSfw,
    poseRenderMode,
    setPoseRenderMode,
    openLightbox,
    setPose,
    navigate,
  } = useApp();

  const [viewMode, setViewMode] = useState<'group' | 'flat'>('group');
  const [system, setSystem] = useState('全部');
  const [category, setCategory] = useState('全部');
  const [angle, setAngle] = useState('全部');
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(32);

  const allowedPoses = useMemo(
    () => (sfwMode ? catalog.poses.filter((p) => !p.nsfw) : catalog.poses),
    [catalog.poses, sfwMode],
  );
  const allowedGroups = useMemo(
    () => (sfwMode ? catalog.poseGroups.filter((g) => !g.nsfw) : catalog.poseGroups),
    [catalog.poseGroups, sfwMode],
  );

  const hiddenNsfwCount = catalog.poses.length - catalog.poses.filter((p) => !p.nsfw).length;

  const systems = useMemo(() => {
    const counts = new Map<string, number>();
    allowedPoses.forEach((p) => counts.set(p.system, (counts.get(p.system) || 0) + 1));
    return [['全部', allowedPoses.length] as const, ...counts.entries()];
  }, [allowedPoses]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    allowedPoses.forEach((p) => {
      if (system === '全部' || p.system === system) set.add(p.category);
    });
    return ['全部', ...set];
  }, [allowedPoses, system]);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allowedGroups.filter((g) => {
      if (system !== '全部' && g.system !== system) return false;
      if (category !== '全部' && g.category !== category) return false;
      if (angle !== '全部' && !g.angles.some((a) => a.angle === angle)) return false;
      if (q && !g.searchText.includes(q)) return false;
      return true;
    });
  }, [allowedGroups, system, category, angle, query]);

  const filteredFlat = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allowedPoses.filter((p) => {
      if (system !== '全部' && p.system !== system) return false;
      if (category !== '全部' && p.category !== category) return false;
      if (angle !== '全部' && p.angle !== angle) return false;
      if (q && !p.searchText.includes(q)) return false;
      return true;
    });
  }, [allowedPoses, system, category, angle, query]);

  const groupLbList: LightboxTarget[] = useMemo(
    () => filteredGroups.map((g) => ({ type: 'pose', item: g.defaultPose, group: g })),
    [filteredGroups],
  );
  const flatLbList: LightboxTarget[] = useMemo(
    () => filteredFlat.map((p) => ({ type: 'pose', item: p })),
    [filteredFlat],
  );

  const reset = () => {
    setSystem('全部');
    setCategory('全部');
    setAngle('全部');
    setQuery('');
    setVisibleCount(32);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 md:px-6 py-7 pb-24 lg:pb-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hair)] pb-5">
        <div>
          <p className="font-mono-tech text-[10.5px] uppercase tracking-[0.16em] text-[var(--depth)]">
            WHITE MANNEQUIN × DEPTH MAP
          </p>
          <h1 className="mt-1 font-display text-[clamp(2rem,4vw,3.1rem)] leading-none text-[var(--text-ink)]">
            动作姿势库{' '}
            <span className="font-mono-tech text-[18px] text-[var(--text-faint)]">
              {viewMode === 'group' ? `${filteredGroups.length} 组` : `${filteredFlat.length} 张`}
            </span>
          </h1>
          <p className="mt-2 text-[13px] text-[var(--text-muted)]">
            擦除模式下可直接拖动滑块对比素体白模与 Depth；白模/深度模式下鼠标横向扫过卡片可瞬切 5 视角。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Global White / Depth / Wipe switch */}
          <div className="flex items-center gap-0.5 rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] p-1">
            {([
              ['compare', '擦除对比'],
              ['white', '素体白模'],
              ['depth', '深度图'],
            ] as [PoseRenderMode, string][]).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setPoseRenderMode(m)}
                className={`rounded-full px-3 py-1 text-[12px] font-medium transition-colors cursor-pointer ${
                  poseRenderMode === m
                    ? m === 'depth'
                      ? 'bg-[var(--depth)] text-white'
                      : 'bg-[var(--text-ink)] text-[var(--bg-canvas)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-0.5 rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] p-1">
            <button
              type="button"
              onClick={() => setViewMode('group')}
              className={`rounded-full px-3 py-1 text-[12px] font-medium cursor-pointer ${
                viewMode === 'group' ? 'bg-[var(--bg-subtle)] text-[var(--text-ink)]' : 'text-[var(--text-muted)]'
              }`}
            >
              分组
            </button>
            <button
              type="button"
              onClick={() => setViewMode('flat')}
              className={`rounded-full px-3 py-1 text-[12px] font-medium cursor-pointer ${
                viewMode === 'flat' ? 'bg-[var(--bg-subtle)] text-[var(--text-ink)]' : 'text-[var(--text-muted)]'
              }`}
            >
              单张
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('mannequin')}
            className="flex h-9 items-center gap-1.5 rounded-full bg-[var(--depth)] px-3.5 text-[12px] font-semibold text-white hover:opacity-90 cursor-pointer"
          >
            <Box className="h-3.5 w-3.5" /> 3D 自定义摆拍
          </button>
        </div>
      </div>

      {/* System Pills + SFW unlock */}
      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        {systems.map(([name, cnt]) => {
          const active = system === name;
          return (
            <button
              key={name}
              type="button"
              onClick={() => {
                setSystem(name);
                setCategory('全部');
                setVisibleCount(32);
              }}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-medium cursor-pointer ${
                active
                  ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]'
                  : 'border border-[var(--border-hair)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
              }`}
            >
              <span>{name}</span>
              <span className={`font-mono-tech text-[10.5px] ${active ? 'opacity-70' : 'text-[var(--text-faint)]'}`}>{cnt}</span>
            </button>
          );
        })}
        {sfwMode && hiddenNsfwCount > 0 && (
          <button
            type="button"
            onClick={requestToggleSfw}
            className="flex items-center gap-1.5 rounded-full border border-[var(--warn)]/40 bg-[var(--warn-soft)] px-3 py-1.5 text-[12px] font-medium text-[var(--warn)] hover:opacity-85 cursor-pointer"
          >
            <Lock className="h-3 w-3" /> 解锁 18+ 性感/双人系 ({hiddenNsfwCount})
          </button>
        )}
      </div>

      {/* Filter Row */}
      <div className="mt-3 flex flex-wrap items-center gap-2.5">
        <label className="relative flex min-w-[220px] flex-1 items-center">
          <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--text-faint)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(32);
            }}
            placeholder="搜索姿势名、编号（如 P001）、分类或视角..."
            className="h-9.5 w-full rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] pl-9 pr-4 text-[13px] text-[var(--text-ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>

        <select
          aria-label="筛选动作分类"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-9.5 rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] px-3.5 text-[12.5px] text-[var(--text-ink)] outline-none"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c === '全部' ? '全部动作分类' : c}
            </option>
          ))}
        </select>

        <div className="flex flex-wrap items-center gap-1 rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] p-1">
          {['全部', ...ANGLE_ORDER.slice(0, 5)].map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setAngle(a)}
              className={`rounded-full px-2.5 py-0.5 text-[11.5px] cursor-pointer ${
                angle === a ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]' : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
              }`}
            >
              {a === '全部' ? '全部视角' : a}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={reset}
          className="flex h-9 items-center gap-1 rounded-full px-3 text-[12px] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" /> 重置
        </button>
      </div>

      {/* Grid */}
      {loading && catalog.poses.length === 0 ? (
        <div className="gallery-grid-tall mt-6">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-[var(--bg-subtle)]" />
          ))}
        </div>
      ) : viewMode === 'group' ? (
        <div className="gallery-grid-tall mt-6">
          {filteredGroups.slice(0, visibleCount).map((g, idx) => (
            <PoseCard
              key={g.groupKey}
              group={g}
              mode={poseRenderMode}
              eager={idx < 12}
              onInspect={(pose, group) => openLightbox({ type: 'pose', item: pose, group }, groupLbList)}
            />
          ))}
        </div>
      ) : (
        <div className="gallery-grid-tall mt-6">
          {filteredFlat.slice(0, visibleCount).map((p) => (
            <article key={p.id} className="atelier-card gallery-card-contain group flex flex-col overflow-hidden">
              <button
                type="button"
                onClick={() => openLightbox({ type: 'pose', item: p }, flatLbList)}
                className="relative aspect-[3/4] w-full overflow-hidden bg-[#faf8f4] dark:bg-[#191714] cursor-zoom-in"
              >
                <img
                  src={poseRenderMode === 'depth' ? p.depthThumbUrl : p.thumbUrl}
                  alt={p.name}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span className="font-mono-tech absolute left-2 top-2 rounded-full bg-[var(--text-ink)]/82 px-2 py-0.5 text-[10px] text-[var(--bg-canvas)]">
                  {p.poseNo}
                </span>
                <span className="absolute right-2 top-2 rounded-full bg-[var(--bg-surface)]/92 px-2 py-0.5 text-[10px] font-medium text-[var(--text-ink)]">
                  {p.angle}
                </span>
              </button>
              <div className="flex flex-1 flex-col justify-between gap-2 p-3">
                <div>
                  <h3 className="line-clamp-1 text-[13px] font-semibold text-[var(--text-ink)]">{p.name}</h3>
                  <p className="text-[11px] text-[var(--text-muted)]">{p.category}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPose(p, poseRenderMode === 'depth')}
                  className="flex h-7.5 w-full items-center justify-center gap-1 rounded-lg border border-[var(--border-hair)] bg-[var(--bg-canvas)] text-[11.5px] font-medium text-[var(--text-ink)] hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white cursor-pointer"
                >
                  <Plus className="h-3 w-3" /> 加入配方
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {visibleCount < (viewMode === 'group' ? filteredGroups.length : filteredFlat.length) && (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((v) => v + 32)}
            className="h-10 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-7 text-[13px] font-medium text-[var(--text-ink)] hover:border-[var(--accent)] cursor-pointer"
          >
            加载更多（剩余 {(viewMode === 'group' ? filteredGroups.length : filteredFlat.length) - visibleCount} 项）
          </button>
        </div>
      )}
    </div>
  );
}
