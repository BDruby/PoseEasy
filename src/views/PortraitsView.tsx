import { useEffect, useMemo, useState } from 'react';
import { Flame, Heart, Plus, RotateCcw, Search } from 'lucide-react';
import { useApp } from '../store/AppContext';
import type { LightboxTarget } from '../types';

export function PortraitsView() {
  const {
    catalog,
    loading,
    setPortrait,
    openLightbox,
    toggleFavorite,
    isFavorite,
    jumpFilter,
    setJumpFilter,
  } = useApp();

  const [viewMode, setViewMode] = useState<'families' | 'grid' | 'hot'>('families');
  const [section, setSection] = useState('全部');
  const [hairLength, setHairLength] = useState('全部');
  const [hairstyle, setHairstyle] = useState('全部');
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(40);

  useEffect(() => {
    if (jumpFilter?.portraitHairstyle) {
      setHairstyle(jumpFilter.portraitHairstyle);
      setViewMode('grid');
      setJumpFilter(null);
    }
  }, [jumpFilter, setJumpFilter]);

  const filteredFamilies = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.hairstyles.filter((h) => {
      if (hairLength !== '全部' && h.length !== hairLength) return false;
      if (q && !h.name.toLowerCase().includes(q) && !h.length.includes(q)) return false;
      return true;
    });
  }, [catalog.hairstyles, hairLength, query]);

  const filteredPortraits = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.portraits.filter((p) => {
      if (viewMode === 'hot' && !p.rank) return false;
      if (section !== '全部' && p.section !== section) return false;
      if (hairLength !== '全部' && p.hairLength !== hairLength) return false;
      if (hairstyle !== '全部' && p.hairstyle !== hairstyle) return false;
      if (q && !p.searchText.includes(q)) return false;
      return true;
    });
  }, [catalog.portraits, viewMode, section, hairLength, hairstyle, query]);

  const lbList: LightboxTarget[] = useMemo(
    () => filteredPortraits.map((item) => ({ type: 'portrait', item })),
    [filteredPortraits],
  );

  const reset = () => {
    setSection('全部');
    setHairLength('全部');
    setHairstyle('全部');
    setQuery('');
    setVisibleCount(40);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 md:px-6 py-7 pb-24 lg:pb-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hair)] pb-5">
        <div>
          <p className="font-mono-tech text-[10.5px] uppercase tracking-[0.16em] text-[var(--ok)]">
            CC0 1.0 · 51 HAIRSTYLE FAMILIES
          </p>
          <h1 className="mt-1 font-display text-[clamp(2rem,4vw,3.1rem)] leading-none text-[var(--text-ink)]">
            人像颜值库{' '}
            <span className="font-mono-tech text-[18px] text-[var(--text-faint)]">
              {viewMode === 'families' ? `${filteredFamilies.length} 款发型` : `${filteredPortraits.length} 张`}
            </span>
          </h1>
          <p className="mt-2 text-[13px] text-[var(--text-muted)]">
            默认按 51 款发型家族智能去重聚合，告别重复刷屏；点击任意发型卡片即可展开该款全部变体。
          </p>
        </div>

        <div className="flex items-center gap-0.5 rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] p-1">
          {([
            ['families', '按发型分组'],
            ['grid', '全部平铺'],
            ['hot', '热门精选'],
          ] as const).map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setViewMode(m);
                setVisibleCount(40);
              }}
              className={`flex items-center gap-1 rounded-full px-3.5 py-1 text-[12px] font-medium cursor-pointer ${
                viewMode === m ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]' : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
              }`}
            >
              {m === 'hot' && <Flame className="h-3 w-3" />}
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] p-1">
          {['全部', '短发', '中发', '中长发', '长发'].map((len) => (
            <button
              key={len}
              type="button"
              onClick={() => setHairLength(len)}
              className={`rounded-full px-3 py-1 text-[12px] font-medium cursor-pointer ${
                hairLength === len ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]' : 'text-[var(--text-muted)]'
              }`}
            >
              {len === '全部' ? '全发长' : len}
            </button>
          ))}
        </div>

        {viewMode !== 'families' && (
          <>
            <div className="flex items-center gap-1 rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] p-1">
              {['全部', '正脸参考', '造型氛围'].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSection(sec)}
                  className={`rounded-full px-3 py-1 text-[12px] cursor-pointer ${
                    section === sec ? 'bg-[var(--bg-subtle)] text-[var(--text-ink)] font-medium' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {sec}
                </button>
              ))}
            </div>

            <select
              aria-label="筛选具体发型"
              value={hairstyle}
              onChange={(e) => setHairstyle(e.target.value)}
              className="h-9 max-w-[240px] rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] px-3.5 text-[12px] text-[var(--text-ink)] outline-none"
            >
              <option value="全部">全部发型</option>
              {catalog.hairstyles.map((h) => (
                <option key={h.name} value={h.name}>
                  {h.name} ({h.count})
                </option>
              ))}
            </select>
          </>
        )}

        <label className="relative flex min-w-[200px] flex-1 items-center">
          <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--text-faint)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索发型名称（如 狼尾、波波头、空气刘海）..."
            className="h-9 w-full rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] pl-9 pr-4 text-[13px] text-[var(--text-ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>

        <button
          type="button"
          onClick={reset}
          className="flex h-9 items-center gap-1 rounded-full px-3 text-[12px] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" /> 重置
        </button>
      </div>

      {loading && catalog.portraits.length === 0 ? (
        <div className="gallery-grid-tall mt-6">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-[var(--bg-subtle)]" />
          ))}
        </div>
      ) : viewMode === 'families' ? (
        <div className="gallery-grid-tall mt-6">
          {filteredFamilies.map((fam) => (
            <article key={fam.name} className="atelier-card group flex flex-col overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  setHairstyle(fam.name);
                  setViewMode('grid');
                }}
                className="relative aspect-[4/5] overflow-hidden bg-[var(--bg-subtle)] cursor-pointer"
              >
                <img
                  src={fam.sample.thumbUrl}
                  alt={fam.name}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.04]"
                />
                <span className="font-mono-tech absolute right-2 top-2 rounded-full bg-[var(--text-ink)]/82 px-2.5 py-0.5 text-[10.5px] text-[var(--bg-canvas)]">
                  {fam.count} 张
                </span>
                <span className="absolute left-2 top-2 rounded-full bg-[var(--bg-surface)]/92 px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-ink)]">
                  {fam.length}
                </span>
              </button>
              <div className="flex flex-1 flex-col justify-between gap-2 p-3">
                <h2 className="line-clamp-2 text-[13px] font-semibold leading-snug text-[var(--text-ink)]">
                  {fam.name}
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setHairstyle(fam.name);
                      setViewMode('grid');
                    }}
                    className="flex h-7.5 flex-1 items-center justify-center rounded-lg border border-[var(--border-hair)] bg-[var(--bg-canvas)] text-[11.5px] font-medium text-[var(--text-ink)] hover:border-[var(--accent)] cursor-pointer"
                  >
                    查看全部 {fam.count}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPortrait(fam.sample)}
                    title="用代表图加入配方"
                    className="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hair)] bg-[var(--bg-canvas)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <>
          {hairstyle !== '全部' && (
            <div className="mt-4 flex items-center gap-2 text-[13px]">
              <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 font-medium text-[var(--accent)]">
                当前发型：{hairstyle}
              </span>
              <button
                type="button"
                onClick={() => {
                  setHairstyle('全部');
                  setViewMode('families');
                }}
                className="text-[var(--text-muted)] hover:underline cursor-pointer"
              >
                返回 51 款发型总览
              </button>
            </div>
          )}
          <div className="gallery-grid-tall mt-5">
            {filteredPortraits.slice(0, visibleCount).map((p) => {
              const fav = isFavorite('portraits', p.id);
              return (
                <article key={p.id} className="atelier-card gallery-card-contain group flex flex-col overflow-hidden">
                  <div className="relative aspect-[4/5] overflow-hidden bg-[var(--bg-subtle)]">
                    <button
                      type="button"
                      onClick={() => openLightbox({ type: 'portrait', item: p }, lbList)}
                      className="block h-full w-full cursor-zoom-in"
                    >
                      <img
                        src={p.thumbUrl}
                        alt={p.title}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </button>
                    {p.rank && (
                      <span className="font-mono-tech absolute left-2 top-2 rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10px] font-semibold text-white">
                        HOT #{p.rank}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleFavorite('portraits', p.id, p.hairstyle)}
                      aria-label={fav ? '取消收藏' : '收藏人像'}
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
                      <h3 className="line-clamp-1 text-[12.5px] font-semibold text-[var(--text-ink)]">{p.hairstyle}</h3>
                      <p className="font-mono-tech text-[10.5px] text-[var(--text-faint)]">
                        {p.hairLength} · {p.section} · {p.id.slice(0, 7)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPortrait(p)}
                      className="flex h-7.5 w-full items-center justify-center gap-1 rounded-lg border border-[var(--border-hair)] bg-[var(--bg-canvas)] text-[11.5px] font-medium text-[var(--text-ink)] hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white cursor-pointer"
                    >
                      <Plus className="h-3 w-3" /> 加入配方
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {visibleCount < filteredPortraits.length && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((v) => v + 40)}
                className="h-10 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-7 text-[13px] font-medium text-[var(--text-ink)] hover:border-[var(--accent)] cursor-pointer"
              >
                加载更多（剩余 {filteredPortraits.length - visibleCount} 张）
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
