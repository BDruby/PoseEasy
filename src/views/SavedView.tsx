import { useMemo, useState } from 'react';
import { Bookmark, Download, Heart, Link2, Play, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../store/AppContext';
import { encodeRecipeHash } from '../lib/storage';

export function SavedView() {
  const {
    catalog,
    favorites,
    savedRecipes,
    loadSavedRecipe,
    deleteSavedRecipe,
    toggleFavorite,
    openLightbox,
  } = useApp();

  const [tab, setTab] = useState<'recipes' | 'characters' | 'poses' | 'costumes' | 'portraits'>('recipes');

  const favChars = useMemo(
    () => catalog.characters.filter((c) => favorites.characters.includes(c.id)),
    [catalog.characters, favorites.characters],
  );
  const favPoses = useMemo(
    () => catalog.poses.filter((p) => favorites.poses.includes(p.id)),
    [catalog.poses, favorites.poses],
  );
  const favCostumes = useMemo(
    () => catalog.costumes.filter((c) => favorites.costumes.includes(c.id)),
    [catalog.costumes, favorites.costumes],
  );
  const favPortraits = useMemo(
    () => catalog.portraits.filter((p) => favorites.portraits.includes(p.id)),
    [catalog.portraits, favorites.portraits],
  );

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify({ favorites, savedRecipes }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `poseeasy-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success('已导出收藏与配方备份 JSON');
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 md:px-6 py-7 pb-24 lg:pb-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hair)] pb-5">
        <div>
          <p className="font-mono-tech text-[10.5px] uppercase tracking-[0.16em] text-[var(--accent)]">
            PERSONAL ARCHIVE & RECIPES
          </p>
          <h1 className="mt-1 font-display text-[clamp(2rem,4vw,3.1rem)] leading-none text-[var(--text-ink)]">
            收藏夹与保存配方
          </h1>
          <p className="mt-2 text-[13px] text-[var(--text-muted)]">
            所有收藏与命名配方均保存在浏览器本地，支持生成分享链接与一键导出 JSON 备份。
          </p>
        </div>

        <button
          type="button"
          onClick={exportBackup}
          className="flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-[12.5px] font-medium text-[var(--text-ink)] hover:border-[var(--accent)] cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" /> 导出备份 JSON
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {([
          ['recipes', `配方方案 (${savedRecipes.length})`],
          ['characters', `角色卡 (${favChars.length})`],
          ['poses', `姿势 (${favPoses.length})`],
          ['costumes', `服装 (${favCostumes.length})`],
          ['portraits', `人像 (${favPortraits.length})`],
        ] as const).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium cursor-pointer ${
              tab === k ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]' : 'border border-[var(--border-hair)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'recipes' && (
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {savedRecipes.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] py-16 text-[var(--text-muted)]">
              <Bookmark className="h-8 w-8 text-[var(--text-faint)]" />
              <p className="mt-3 text-[14px]">还没有保存过配方方案</p>
              <p className="mt-1 text-[12px] text-[var(--text-faint)]">打开右上角「配方」抽屉即可命名保存</p>
            </div>
          ) : (
            savedRecipes.map((r) => (
              <article key={r.id} className="atelier-card flex flex-col gap-3 p-4">
                <div className="grid grid-cols-3 gap-1.5">
                  {r.previewUrls.slice(0, 3).map((url, i) => (
                    <img
                      key={i}
                      src={url}
                      alt=""
                      className="aspect-[3/4] w-full rounded-lg border border-[var(--border-hair)] bg-[var(--bg-canvas)] object-cover"
                    />
                  ))}
                </div>
                <div>
                  <h2 className="text-[14.5px] font-semibold text-[var(--text-ink)]">{r.name}</h2>
                  <p className="mt-0.5 font-mono-tech text-[11px] text-[var(--text-faint)]">
                    {r.mode === 'character' ? '角色卡模式' : '自由组合'} · {r.aspectRatio} · {r.lens}
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => loadSavedRecipe(r)}
                    className="flex h-8.5 flex-1 items-center justify-center gap-1 rounded-lg bg-[var(--accent)] text-[12px] font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer"
                  >
                    <Play className="h-3 w-3" /> 载入合成台
                  </button>
                  <button
                    type="button"
                    title="复制分享链接"
                    onClick={() => {
                      const hash = encodeRecipeHash({
                        m: r.mode === 'character' ? 'c' : 'f',
                        ch: r.characterId,
                        co: r.costumeOverrideId,
                        po: r.portraitId,
                        cs: r.costumeId,
                        ps: r.poseId,
                        d: r.poseUseDepth,
                        st: r.stylePreset,
                        lg: r.lighting,
                        ln: r.lens,
                        ar: r.aspectRatio,
                      });
                      const url = `${window.location.origin}${window.location.pathname}${hash}`;
                      navigator.clipboard?.writeText(url).then(() => toast.success('已复制配方分享链接'));
                    }}
                    className="flex h-8.5 w-8.5 items-center justify-center rounded-lg border border-[var(--border-hair)] text-[var(--text-muted)] hover:border-[var(--accent)] cursor-pointer"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="删除"
                    onClick={() => deleteSavedRecipe(r.id)}
                    className="flex h-8.5 w-8.5 items-center justify-center rounded-lg border border-[var(--border-hair)] text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {tab === 'characters' && (
        <div className="gallery-grid-cards mt-6">
          {favChars.length === 0 ? (
            <EmptyFav label="角色卡" />
          ) : (
            favChars.map((c) => (
              <article key={c.id} className="atelier-card overflow-hidden">
                <button type="button" onClick={() => openLightbox({ type: 'character', item: c })} className="block w-full aspect-[3/2] cursor-zoom-in">
                  <img src={c.thumbUrl} alt={c.name} className="h-full w-full object-cover" />
                </button>
                <div className="flex items-center justify-between p-3">
                  <span className="text-[13.5px] font-semibold">{c.name}</span>
                  <button type="button" onClick={() => toggleFavorite('characters', c.id)} className="text-[var(--accent)] cursor-pointer">
                    <Heart className="h-4 w-4 fill-current" />
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {tab === 'poses' && (
        <div className="gallery-grid-tall mt-6">
          {favPoses.length === 0 ? (
            <EmptyFav label="姿势" />
          ) : (
            favPoses.map((p) => (
              <article key={p.id} className="atelier-card overflow-hidden">
                <button type="button" onClick={() => openLightbox({ type: 'pose', item: p })} className="block w-full aspect-[3/4] bg-white cursor-zoom-in">
                  <img src={p.thumbUrl} alt={p.name} className="h-full w-full object-contain p-2" />
                </button>
                <div className="flex items-center justify-between p-3">
                  <span className="truncate text-[12.5px] font-medium">{p.name}</span>
                  <button type="button" onClick={() => toggleFavorite('poses', p.id)} className="text-[var(--accent)] cursor-pointer">
                    <Heart className="h-4 w-4 fill-current" />
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {tab === 'costumes' && (
        <div className="gallery-grid-tall mt-6">
          {favCostumes.length === 0 ? (
            <EmptyFav label="服装" />
          ) : (
            favCostumes.map((c) => (
              <article key={c.id} className="atelier-card overflow-hidden">
                <button type="button" onClick={() => openLightbox({ type: 'costume', item: c })} className="block w-full aspect-[3/4] cursor-zoom-in">
                  <img src={c.thumbUrl} alt={c.title} className="h-full w-full object-cover" />
                </button>
                <div className="flex items-center justify-between gap-2 p-3">
                  <span className="truncate text-[12px] font-medium">{c.title}</span>
                  <button type="button" onClick={() => toggleFavorite('costumes', c.id)} className="text-[var(--accent)] cursor-pointer">
                    <Heart className="h-4 w-4 fill-current" />
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {tab === 'portraits' && (
        <div className="gallery-grid-tall mt-6">
          {favPortraits.length === 0 ? (
            <EmptyFav label="人像" />
          ) : (
            favPortraits.map((p) => (
              <article key={p.id} className="atelier-card overflow-hidden">
                <button type="button" onClick={() => openLightbox({ type: 'portrait', item: p })} className="block w-full aspect-[4/5] cursor-zoom-in">
                  <img src={p.thumbUrl} alt={p.title} className="h-full w-full object-cover object-top" />
                </button>
                <div className="flex items-center justify-between gap-2 p-3">
                  <span className="truncate text-[12px] font-medium">{p.hairstyle}</span>
                  <button type="button" onClick={() => toggleFavorite('portraits', p.id)} className="text-[var(--accent)] cursor-pointer">
                    <Heart className="h-4 w-4 fill-current" />
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function EmptyFav({ label }: { label: string }) {
  return (
    <div className="col-span-full flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] py-16 text-[var(--text-muted)]">
      <Heart className="h-8 w-8 text-[var(--text-faint)]" />
      <p className="mt-3 text-[14px]">还没有收藏过{label}</p>
    </div>
  );
}
