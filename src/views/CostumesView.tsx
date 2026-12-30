import { useEffect, useMemo, useState } from 'react';
import { Copy, Heart, Lock, Plus, RotateCcw, Search } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../store/AppContext';
import { COLOR_SWATCHES } from '../lib/constants';
import type { CostumeSource, LightboxTarget } from '../types';

export function CostumesView() {
  const {
    catalog,
    loading,
    sfwMode,
    requestToggleSfw,
    setCostume,
    setCostumeOverride,
    recipe,
    openLightbox,
    toggleFavorite,
    isFavorite,
    jumpFilter,
    setJumpFilter,
  } = useApp();

  const [tier, setTier] = useState<'all' | 'real' | 'anime'>('all');
  const [source, setSource] = useState<'all' | CostumeSource>('all');
  const [category, setCategory] = useState('全部');
  const [colorKey, setColorKey] = useState('all');
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(36);

  useEffect(() => {
    if (jumpFilter?.costumeColor) {
      setColorKey(jumpFilter.costumeColor);
      setJumpFilter(null);
    }
  }, [jumpFilter, setJumpFilter]);

  const allowed = useMemo(
    () => (sfwMode ? catalog.costumes.filter((c) => !c.nsfw) : catalog.costumes),
    [catalog.costumes, sfwMode],
  );
  const hiddenNsfwCount = catalog.costumes.length - catalog.costumes.filter((c) => !c.nsfw).length;

  const tierFiltered = useMemo(
    () =>
      allowed.filter((c) => {
        if (tier !== 'all' && c.tier !== tier) return false;
        if (source !== 'all' && c.source !== source) return false;
        return true;
      }),
    [allowed, tier, source],
  );

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    tierFiltered.forEach((c) => counts.set(c.category, (counts.get(c.category) || 0) + 1));
    return [['全部', tierFiltered.length] as const, ...[...counts.entries()].sort((a, b) => b[1] - a[1])];
  }, [tierFiltered]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sw = COLOR_SWATCHES.find((s) => s.key === colorKey);
    return tierFiltered.filter((c) => {
      if (category !== '全部' && c.category !== category) return false;
      if (sw && !sw.matchTerms.some((t) => c.searchText.includes(t))) return false;
      if (q && !c.searchText.includes(q)) return false;
      return true;
    });
  }, [tierFiltered, category, colorKey, query]);

  const lbList: LightboxTarget[] = useMemo(() => filtered.map((item) => ({ type: 'costume', item })), [filtered]);

  const reset = () => {
    setTier('all');
    setSource('all');
    setCategory('全部');
    setColorKey('all');
    setQuery('');
    setVisibleCount(36);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 md:px-6 py-7 pb-24 lg:pb-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hair)] pb-5">
        <div>
          <p className="font-mono-tech text-[10.5px] uppercase tracking-[0.16em] text-[var(--accent)]">
            MULTI-SOURCE WARDROBE INDEX
          </p>
          <h1 className="mt-1 font-display text-[clamp(2rem,4vw,3.1rem)] leading-none text-[var(--text-ink)]">
            服装穿搭库 <span className="font-mono-tech text-[18px] text-[var(--text-faint)]">{filtered.length}</span>
          </h1>
          <p className="mt-2 text-[13px] text-[var(--text-muted)]">
            聚合 ギア写实 · Shisei中国历代（多视角）· ギア动漫 · CharaDB二次元四大来源，支持色调筛选与英文关键词一键复制。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-0.5 rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] p-1">
            {([
              ['all', '全部'],
              ['real', '现实'],
              ['anime', '二次元'],
            ] as const).map(([t, label]) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTier(t);
                  setSource('all');
                  setCategory('全部');
                }}
                className={`rounded-full px-3.5 py-1 text-[12px] font-medium cursor-pointer ${
                  tier === t ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]' : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            aria-label="筛选数据来源"
            value={source}
            onChange={(e) => {
              setSource(e.target.value as 'all' | CostumeSource);
              setCategory('全部');
            }}
            className="h-9 rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] px-3.5 text-[12px] text-[var(--text-ink)] outline-none"
          >
            <option value="all">全部来源</option>
            <option value="gia-real">ギア · 写实</option>
            <option value="shisei">Shisei · 中国历代</option>
            <option value="gia-anime">ギア · 动漫（外链）</option>
            <option value="charadb">CharaDB · 二次元（外链）</option>
          </select>
        </div>
      </div>

      {/* Category chips */}
      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        {categories.slice(0, 18).map(([name, cnt]) => (
          <button
            key={name}
            type="button"
            onClick={() => {
              setCategory(name);
              setVisibleCount(36);
            }}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium cursor-pointer ${
              category === name
                ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]'
                : 'border border-[var(--border-hair)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
            }`}
          >
            <span>{name}</span>
            <span className={`font-mono-tech text-[10px] ${category === name ? 'opacity-70' : 'text-[var(--text-faint)]'}`}>{cnt}</span>
          </button>
        ))}
        {sfwMode && hiddenNsfwCount > 0 && (
          <button
            type="button"
            onClick={requestToggleSfw}
            className="flex items-center gap-1 rounded-full border border-[var(--warn)]/40 bg-[var(--warn-soft)] px-3 py-1 text-[12px] font-medium text-[var(--warn)] cursor-pointer"
          >
            <Lock className="h-3 w-3" /> 解锁 18+ 穿搭 ({hiddenNsfwCount})
          </button>
        )}
      </div>

      {/* Search & Color Swatch Mood Filter */}
      <div className="mt-3 flex flex-wrap items-center gap-2.5">
        <label className="relative flex min-w-[220px] flex-1 items-center">
          <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--text-faint)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(36);
            }}
            placeholder="搜索单品、朝代、材质、英文词（如 kimono / lace / 旗袍）..."
            className="h-9.5 w-full rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] pl-9 pr-4 text-[13px] text-[var(--text-ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>

        <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] px-2.5 py-1.5">
          <button
            type="button"
            onClick={() => setColorKey('all')}
            className={`rounded-full px-2 py-0.5 text-[11px] cursor-pointer ${
              colorKey === 'all' ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]' : 'text-[var(--text-muted)]'
            }`}
          >
            全色
          </button>
          {COLOR_SWATCHES.map((sw) => (
            <button
              key={sw.key}
              type="button"
              title={sw.label}
              onClick={() => setColorKey(colorKey === sw.key ? 'all' : sw.key)}
              className={`h-4.5 w-4.5 rounded-full border transition-transform cursor-pointer ${
                colorKey === sw.key
                  ? 'scale-120 border-[var(--accent)] ring-2 ring-[var(--accent)]/40'
                  : 'border-black/15 hover:scale-110'
              }`}
              style={{ backgroundColor: sw.hex }}
            />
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
      {loading && catalog.costumes.length === 0 ? (
        <div className="gallery-grid-tall mt-6">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-[var(--bg-subtle)]" />
          ))}
        </div>
      ) : (
        <div className="gallery-grid-tall mt-6">
          {filtered.slice(0, visibleCount).map((c) => {
            const fav = isFavorite('costumes', c.id);
            return (
              <article key={c.id} className="atelier-card gallery-card-contain group flex flex-col overflow-hidden">
                <div className="relative aspect-[3/4] overflow-hidden bg-[var(--bg-subtle)]">
                  <button
                    type="button"
                    onClick={() => openLightbox({ type: 'costume', item: c }, lbList)}
                    className="block h-full w-full cursor-zoom-in"
                  >
                    <img
                      src={c.thumbUrl}
                      alt={c.title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </button>
                  <span className="font-mono-tech pointer-events-none absolute left-2 top-2 rounded-full bg-[var(--bg-surface)]/90 px-2 py-0.5 text-[9.5px] font-medium text-[var(--text-ink)] backdrop-blur-sm">
                    {c.source === 'shisei' ? '历代多视角' : c.source === 'charadb' ? 'CharaDB' : c.tier === 'anime' ? '动漫' : '写实'}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleFavorite('costumes', c.id, c.title)}
                    aria-label={fav ? '取消收藏' : '收藏服装'}
                    className={`absolute right-2 top-2 flex h-7.5 w-7.5 items-center justify-center rounded-full border shadow-sm cursor-pointer ${
                      fav
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border-hair)] bg-[var(--bg-surface)]/90 text-[var(--text-ink)] hover:border-[var(--accent)]'
                    }`}
                  >
                    <Heart className={`h-3.5 w-3.5 ${fav ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <div className="flex flex-1 flex-col justify-between gap-2 p-3">
                  <div>
                    <p className="font-mono-tech text-[10px] text-[var(--text-faint)]">{c.id} · {c.category}</p>
                    <h3 className="mt-0.5 line-clamp-2 text-[12.5px] font-medium leading-snug text-[var(--text-ink)]">
                      {c.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (recipe.mode === 'character') setCostumeOverride(c);
                        else setCostume(c);
                      }}
                      className="flex h-7.5 flex-1 items-center justify-center gap-1 rounded-lg border border-[var(--border-hair)] bg-[var(--bg-canvas)] text-[11.5px] font-medium text-[var(--text-ink)] hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white transition-colors cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      {recipe.mode === 'character' ? '叠加换装' : '加入配方'}
                    </button>
                    {c.enPrompt && (
                      <button
                        type="button"
                        title="复制英文关键词"
                        onClick={() => {
                          navigator.clipboard?.writeText(c.enPrompt).then(() => toast.success('已复制英文穿搭词'));
                        }}
                        className="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hair)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-ink)] cursor-pointer"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {visibleCount < filtered.length && (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((v) => v + 36)}
            className="h-10 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-7 text-[13px] font-medium text-[var(--text-ink)] hover:border-[var(--accent)] cursor-pointer"
          >
            加载更多（剩余 {filtered.length - visibleCount} 套）
          </button>
        </div>
      )}
    </div>
  );
}
