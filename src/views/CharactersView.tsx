import { useEffect, useMemo, useState } from 'react';
import { Dices, Heart, Plus, RotateCcw, Search, Shuffle } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { COLOR_SWATCHES, guessSwatchHex } from '../lib/constants';
import type { LightboxTarget } from '../types';

export function CharactersView() {
  const {
    catalog,
    loading,
    setCharacter,
    openLightbox,
    toggleFavorite,
    isFavorite,
    jumpFilter,
    setJumpFilter,
  } = useApp();

  const [category, setCategory] = useState('全部');
  const [styleFilter, setStyleFilter] = useState('全部');
  const [genderFilter, setGenderFilter] = useState('全部');
  const [colorKey, setColorKey] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [visibleCount, setVisibleCount] = useState(36);

  useEffect(() => {
    if (jumpFilter?.characterCategory) {
      setCategory(jumpFilter.characterCategory);
      setJumpFilter(null);
    }
  }, [jumpFilter, setJumpFilter]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    catalog.characters.forEach((c) => counts.set(c.category, (counts.get(c.category) || 0) + 1));
    return [['全部', catalog.characters.length] as const, ...[...counts.entries()].sort((a, b) => b[1] - a[1])];
  }, [catalog.characters]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const swatch = COLOR_SWATCHES.find((s) => s.key === colorKey);
    const list = catalog.characters.filter((c) => {
      if (category !== '全部' && c.category !== category) return false;
      if (styleFilter !== '全部' && c.style !== styleFilter) return false;
      if (genderFilter !== '全部' && c.gender !== genderFilter) return false;
      if (swatch) {
        const hay = `${c.palette.join(' ')} ${c.outfitSummary} ${c.title}`.toLowerCase();
        if (!swatch.matchTerms.some((t) => hay.includes(t))) return false;
      }
      if (q && !c.searchText.includes(q)) return false;
      return true;
    });
    if (shuffleSeed > 0) {
      const copy = [...list];
      let s = shuffleSeed * 9301 + 49297;
      for (let i = copy.length - 1; i > 0; i--) {
        s = (s * 9301 + 49297) % 233280;
        const j = Math.floor((s / 233280) * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }
    return list;
  }, [catalog.characters, category, styleFilter, genderFilter, colorKey, query, shuffleSeed]);

  const shown = filtered.slice(0, visibleCount);
  const lbList: LightboxTarget[] = useMemo(() => filtered.map((item) => ({ type: 'character', item })), [filtered]);

  const reset = () => {
    setCategory('全部');
    setStyleFilter('全部');
    setGenderFilter('全部');
    setColorKey('all');
    setQuery('');
    setShuffleSeed(0);
    setVisibleCount(36);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 md:px-6 py-7 pb-24 lg:pb-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hair)] pb-5">
        <div>
          <p className="font-mono-tech text-[10.5px] uppercase tracking-[0.16em] text-[var(--accent)]">
            ORIGINAL CHARACTER SHEETS
          </p>
          <h1 className="mt-1 font-display text-[clamp(2rem,4vw,3.1rem)] leading-none text-[var(--text-ink)]">
            原创角色卡库 <span className="font-mono-tech text-[18px] text-[var(--text-faint)]">{filtered.length}</span>
          </h1>
          <p className="mt-2 text-[13px] text-[var(--text-muted)]">
            统一 3:2 版式 · 正/侧/背三视图 + 隐形人台服装拆解 + 5 色色卡
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShuffleSeed((s) => s + 1)}
            className="flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] px-3.5 text-[12.5px] font-medium text-[var(--text-ink)] hover:border-[var(--accent)] cursor-pointer"
          >
            <Shuffle className="h-3.5 w-3.5" /> 随机乱序
          </button>
          <button
            type="button"
            onClick={() => {
              const pick = filtered[Math.floor(Math.random() * filtered.length)];
              if (pick) openLightbox({ type: 'character', item: pick }, lbList);
            }}
            className="flex h-9 items-center gap-1.5 rounded-full bg-[var(--text-ink)] px-3.5 text-[12.5px] font-medium text-[var(--bg-canvas)] hover:opacity-90 cursor-pointer"
          >
            <Dices className="h-3.5 w-3.5" /> 手气不错
          </button>
        </div>
      </div>

      {/* Category Pills */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {categories.map(([name, cnt]) => {
          const active = category === name;
          return (
            <button
              key={name}
              type="button"
              onClick={() => {
                setCategory(name);
                setVisibleCount(36);
              }}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]'
                  : 'border border-[var(--border-hair)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-ink)]'
              }`}
            >
              <span>{name}</span>
              <span className={`font-mono-tech text-[10.5px] ${active ? 'opacity-70' : 'text-[var(--text-faint)]'}`}>
                {cnt}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search + Style/Gender/Color Bar */}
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
            placeholder="搜索角色姓名、发型、单品、ID（如 char_057）..."
            className="h-9.5 w-full rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] pl-9 pr-4 text-[13px] text-[var(--text-ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>

        <select
          aria-label="筛选画风"
          value={styleFilter}
          onChange={(e) => setStyleFilter(e.target.value)}
          className="h-9.5 rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] px-3.5 text-[12.5px] text-[var(--text-ink)] outline-none"
        >
          <option value="全部">全部画风</option>
          <option value="写实">写实摄影</option>
          <option value="二次元">二次元 2.5D</option>
        </select>

        <select
          aria-label="筛选性别"
          value={genderFilter}
          onChange={(e) => setGenderFilter(e.target.value)}
          className="h-9.5 rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] px-3.5 text-[12.5px] text-[var(--text-ink)] outline-none"
        >
          <option value="全部">全部性别</option>
          <option value="女">女性</option>
          <option value="男">男性</option>
        </select>

        <div className="flex items-center gap-1 rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] px-2 py-1">
          <button
            type="button"
            onClick={() => setColorKey('all')}
            className={`rounded-full px-2 py-0.5 text-[11px] cursor-pointer ${
              colorKey === 'all' ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]' : 'text-[var(--text-muted)]'
            }`}
          >
            全色
          </button>
          {COLOR_SWATCHES.slice(0, 8).map((sw) => (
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
          className="flex h-9 items-center gap-1 rounded-full px-3 text-[12px] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-ink)] cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" /> 重置
        </button>
      </div>

      {/* Grid */}
      {loading && catalog.characters.length === 0 ? (
        <div className="gallery-grid-cards mt-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[3/2] animate-pulse rounded-2xl bg-[var(--bg-subtle)]" />
          ))}
        </div>
      ) : (
        <div className="gallery-grid-cards mt-6">
          {shown.map((c) => {
            const fav = isFavorite('characters', c.id);
            return (
              <article key={c.id} className="atelier-card gallery-card-contain group flex flex-col overflow-hidden">
                <div className="relative aspect-[3/2] overflow-hidden bg-[var(--bg-subtle)]">
                  <button
                    type="button"
                    onClick={() => openLightbox({ type: 'character', item: c }, lbList)}
                    className="block h-full w-full cursor-zoom-in"
                  >
                    <img
                      src={c.thumbUrl}
                      alt={`${c.name} · ${c.title}`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </button>
                  <div className="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-1.5">
                    <span className="rounded-full bg-[var(--bg-surface)]/92 px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-ink)] backdrop-blur-sm">
                      {c.category}
                    </span>
                    <span className="rounded-full bg-[var(--text-ink)]/78 px-2 py-0.5 text-[10px] text-[var(--bg-canvas)] backdrop-blur-sm">
                      {c.style}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleFavorite('characters', c.id, c.name)}
                    aria-label={fav ? '取消收藏' : '收藏角色卡'}
                    className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border shadow-sm transition-colors cursor-pointer ${
                      fav
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border-hair)] bg-[var(--bg-surface)]/92 text-[var(--text-ink)] hover:border-[var(--accent)]'
                    }`}
                  >
                    <Heart className={`h-3.5 w-3.5 ${fav ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="text-[15px] font-semibold text-[var(--text-ink)]">{c.name}</h2>
                      <span className="font-mono-tech text-[10.5px] text-[var(--text-faint)]">
                        {c.height} · {c.id}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-[12.5px] text-[var(--text-muted)]">{c.title}</p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border-hair)]">
                    <div className="flex items-center -space-x-1">
                      {c.palette.slice(0, 5).map((sw) => (
                        <span
                          key={sw}
                          title={sw}
                          className="h-4 w-4 rounded-full border border-[var(--bg-surface)] shadow-xs"
                          style={{ backgroundColor: guessSwatchHex(sw) }}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setCharacter(c)}
                      className="flex items-center gap-1 rounded-full border border-[var(--border-hair)] bg-[var(--bg-canvas)] px-3 py-1 text-[11.5px] font-medium text-[var(--text-ink)] hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white transition-colors cursor-pointer"
                    >
                      <Plus className="h-3 w-3" /> 加入角色配方
                    </button>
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
            className="h-10 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-7 text-[13px] font-medium text-[var(--text-ink)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
          >
            加载更多（剩余 {filtered.length - visibleCount} 张）
          </button>
        </div>
      )}
    </div>
  );
}
