import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Box, Dices, Search, Sparkles, X } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { attachLightDismissFallback } from '../lib/dialogUtils';

export function CommandPalette() {
  const {
    paletteOpen,
    setPaletteOpen,
    catalog,
    sfwMode,
    navigate,
    openLightbox,
    rollRandomRecipe,
  } = useApp();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    return attachLightDismissFallback(dlg);
  }, []);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (paletteOpen) {
      if (!dlg.open) dlg.showModal();
      setTimeout(() => inputRef.current?.focus(), 20);
    } else if (dlg.open) {
      dlg.close();
      setQuery('');
    }
  }, [paletteOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    const chars = catalog.characters.filter((c) => c.searchText.includes(q)).slice(0, 5);
    const poses = catalog.poses
      .filter((p) => (!sfwMode || !p.nsfw) && p.searchText.includes(q))
      .slice(0, 5);
    const costumes = catalog.costumes
      .filter((c) => (!sfwMode || !c.nsfw) && c.searchText.includes(q))
      .slice(0, 5);
    const portraits = catalog.portraits.filter((p) => p.searchText.includes(q)).slice(0, 4);
    return { chars, poses, costumes, portraits };
  }, [query, catalog, sfwMode]);

  const close = () => setPaletteOpen(false);

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-label="全局检索与快捷指令"
      onClose={close}
      className="w-[min(94vw,680px)]"
    >
      <div className="overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-modal)]">
        <div className="flex items-center gap-3 border-b border-[var(--border-hair)] px-4 py-3.5">
          <Search className="h-4.5 w-4.5 text-[var(--accent)]" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索 7,162+ 资产：旗袍 / P001 / char_057 / bob / 坐姿 / 礼服..."
            className="flex-1 bg-transparent text-[15px] text-[var(--text-ink)] placeholder:text-[var(--text-faint)] outline-none"
          />
          <button
            type="button"
            onClick={close}
            aria-label="关闭搜索"
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-ink)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[64dvb] overflow-y-auto p-3">
          {!results ? (
            <div className="space-y-2 p-1">
              <p className="px-2 font-mono-tech text-[10.5px] uppercase tracking-wider text-[var(--text-faint)]">
                快捷动作
              </p>
              <button
                type="button"
                onClick={() => {
                  rollRandomRecipe('all');
                  navigate('studio');
                  close();
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[13.5px] text-[var(--text-ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Dices className="h-4 w-4 text-[var(--accent)]" />
                  随机抽签一套新角色配方并进入合成台
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[var(--text-faint)]" />
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate('mannequin');
                  close();
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[13.5px] text-[var(--text-ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Box className="h-4 w-4 text-[var(--depth)]" />
                  打开 3D 交互式人偶工坊（白模 / Depth / Normal / OpenPose）
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[var(--text-faint)]" />
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate('studio');
                  close();
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[13.5px] text-[var(--text-ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Sparkles className="h-4 w-4 text-[var(--accent)]" />
                  前往 AI 角色合成台与多平台 Prompt 编译器
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[var(--text-faint)]" />
              </button>
              <div className="pt-2 px-2 flex flex-wrap gap-1.5">
                {['旗袍', 'P001', '坐姿', 'kimono', '晚礼服', '短发', 'char_057', '西装'].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setQuery(chip)}
                    className="rounded-full border border-[var(--border-hair)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[12px] text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--text-ink)] cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {results.chars.length > 0 && (
                <div>
                  <p className="mb-1.5 px-2 font-mono-tech text-[10.5px] uppercase tracking-wider text-[var(--text-faint)]">
                    原创角色卡 ({results.chars.length})
                  </p>
                  {results.chars.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        openLightbox({ type: 'character', item: c });
                        close();
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-[var(--bg-subtle)] cursor-pointer"
                    >
                      <img src={c.thumbUrl} alt={c.name} className="h-10 w-15 rounded-md object-cover bg-[var(--bg-canvas)]" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-medium text-[var(--text-ink)]">{c.name} · {c.category}</p>
                        <p className="truncate text-[11.5px] text-[var(--text-muted)]">{c.title}</p>
                      </div>
                      <span className="font-mono-tech text-[10.5px] text-[var(--text-faint)]">{c.id}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.poses.length > 0 && (
                <div>
                  <p className="mb-1.5 px-2 font-mono-tech text-[10.5px] uppercase tracking-wider text-[var(--text-faint)]">
                    动作姿势 ({results.poses.length})
                  </p>
                  {results.poses.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        openLightbox({ type: 'pose', item: p });
                        close();
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-[var(--bg-subtle)] cursor-pointer"
                    >
                      <img src={p.thumbUrl} alt={p.name} className="h-11 w-9 rounded-md object-contain bg-white" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-medium text-[var(--text-ink)]">{p.name} · {p.angle}</p>
                        <p className="truncate text-[11.5px] text-[var(--text-muted)]">{p.system} · {p.category}</p>
                      </div>
                      <span className="font-mono-tech text-[10.5px] text-[var(--text-faint)]">{p.poseNo}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.costumes.length > 0 && (
                <div>
                  <p className="mb-1.5 px-2 font-mono-tech text-[10.5px] uppercase tracking-wider text-[var(--text-faint)]">
                    服装穿搭 ({results.costumes.length})
                  </p>
                  {results.costumes.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        openLightbox({ type: 'costume', item: c });
                        close();
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-[var(--bg-subtle)] cursor-pointer"
                    >
                      <img src={c.thumbUrl} alt={c.title} className="h-11 w-9 rounded-md object-cover bg-[var(--bg-canvas)]" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-medium text-[var(--text-ink)]">{c.title}</p>
                        <p className="truncate text-[11.5px] text-[var(--text-muted)]">{c.sourceLabel} · {c.category}</p>
                      </div>
                      <span className="font-mono-tech text-[10.5px] text-[var(--text-faint)]">{c.id}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.portraits.length > 0 && (
                <div>
                  <p className="mb-1.5 px-2 font-mono-tech text-[10.5px] uppercase tracking-wider text-[var(--text-faint)]">
                    人像参考 ({results.portraits.length})
                  </p>
                  {results.portraits.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        openLightbox({ type: 'portrait', item: p });
                        close();
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-[var(--bg-subtle)] cursor-pointer"
                    >
                      <img src={p.thumbUrl} alt={p.title} className="h-11 w-9 rounded-md object-cover bg-[var(--bg-canvas)]" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-medium text-[var(--text-ink)]">{p.hairstyle}</p>
                        <p className="truncate text-[11.5px] text-[var(--text-muted)]">{p.section} · {p.hairLength}</p>
                      </div>
                      <span className="font-mono-tech text-[10.5px] text-[var(--text-faint)]">CC0</span>
                    </button>
                  ))}
                </div>
              )}

              {!results.chars.length && !results.poses.length && !results.costumes.length && !results.portraits.length && (
                <p className="py-10 text-center text-[13.5px] text-[var(--text-muted)]">
                  没有找到匹配「{query}」的资产，换个关键词试试
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
