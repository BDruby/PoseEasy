import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Heart,
  Layers,
  Plus,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../store/AppContext';
import { guessSwatchHex, resolveCorsSafeImageUrl } from '../lib/constants';
import { attachLightDismissFallback } from '../lib/dialogUtils';
import { SplitCompare } from './SplitCompare';

export function LightboxModal() {
  const {
    lightbox,
    closeLightbox,
    stepLightbox,
    setCharacter,
    setPose,
    setCostume,
    setPortrait,
    toggleFavorite,
    isFavorite,
  } = useApp();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [poseView, setPoseView] = useState<'compare' | 'side' | 'white' | 'depth'>('compare');
  const [activePoseId, setActivePoseId] = useState<string>('');
  const [activeCostumeViewIdx, setActiveCostumeViewIdx] = useState(0);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    const detach = attachLightDismissFallback(dlg);
    return detach;
  }, []);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (lightbox) {
      if (lightbox.type === 'pose') setActivePoseId(lightbox.item.id);
      if (lightbox.type === 'costume') setActiveCostumeViewIdx(0);
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [lightbox]);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      else if (e.key === 'ArrowRight') stepLightbox(1);
      else if (e.key.toLowerCase() === 'd' && lightbox.type === 'pose') {
        setPoseView((v) => (v === 'depth' ? 'white' : 'depth'));
      } else if (e.key.toLowerCase() === 'f') {
        const k = lightbox.type === 'character' ? 'characters' : lightbox.type === 'pose' ? 'poses' : lightbox.type === 'costume' ? 'costumes' : 'portraits';
        toggleFavorite(k, lightbox.item.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox, stepLightbox, toggleFavorite]);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).then(() => toast.success(`已复制${label}`));
  };

  const handleDownload = async (url: string, rawPath: string | undefined, filename: string) => {
    try {
      const safe = resolveCorsSafeImageUrl(rawPath || url);
      const res = await fetch(safe);
      if (!res.ok) throw new Error('proxy fail');
      const blob = await res.blob();
      const obj = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = obj;
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(obj), 1500);
      toast.success('已开始下载高清原图');
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  if (!lightbox) {
    return <dialog ref={dialogRef} {...({ closedby: 'any' } as Record<string, string>)} />;
  }

  const favKind =
    lightbox.type === 'character'
      ? 'characters'
      : lightbox.type === 'pose'
        ? 'poses'
        : lightbox.type === 'costume'
          ? 'costumes'
          : 'portraits';
  const faved = isFavorite(favKind, lightbox.item.id);

  const poseItem =
    lightbox.type === 'pose'
      ? lightbox.group?.angles.find((a) => a.id === activePoseId) || lightbox.item
      : null;

  const costumeViews = lightbox.type === 'costume' ? lightbox.item.views : undefined;
  const activeCostumeView = costumeViews?.[activeCostumeViewIdx];

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="lightbox-title"
      onClose={closeLightbox}
      className="w-[min(96vw,1260px)]"
    >
      <div className="flex max-h-[92dvb] flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-modal)] lg:grid lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Media Stage */}
        <div className="relative flex min-h-[340px] lg:min-h-[580px] flex-col bg-[#f5f2ec] dark:bg-[#100f0d]">
          {/* Nav arrows */}
          <button
            type="button"
            onClick={() => stepLightbox(-1)}
            aria-label="上一张"
            className="absolute left-3 top-1/2 z-30 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)]/90 text-[var(--text-ink)] shadow-md hover:border-[var(--accent)] cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => stepLightbox(1)}
            aria-label="下一张"
            className="absolute right-3 top-1/2 z-30 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)]/90 text-[var(--text-ink)] shadow-md hover:border-[var(--accent)] cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {/* Pose mode bar */}
          {lightbox.type === 'pose' && poseItem && (
            <div className="z-20 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hair)] bg-[var(--bg-surface)]/90 px-4 py-2.5 backdrop-blur-sm">
              <div className="flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] p-1">
                {([
                  ['compare', '擦除对比'],
                  ['side', '并排对比'],
                  ['white', '素体白模'],
                  ['depth', '深度图'],
                ] as const).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setPoseView(k)}
                    className={`rounded-full px-3 py-1 text-[12px] font-medium transition-colors cursor-pointer ${
                      poseView === k ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]' : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              {lightbox.group && lightbox.group.angles.length > 1 && (
                <div className="flex flex-wrap items-center gap-1">
                  {lightbox.group.angles.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setActivePoseId(a.id)}
                      className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-medium cursor-pointer ${
                        a.id === poseItem.id
                          ? 'bg-[var(--accent)] text-white'
                          : 'border border-[var(--border-hair)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                      }`}
                    >
                      {a.angle}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Stage content */}
          <div className="relative flex flex-1 items-center justify-center overflow-auto p-4 md:p-6">
            {lightbox.type === 'character' && (
              <img
                src={lightbox.item.fullUrl}
                alt={`${lightbox.item.name} · ${lightbox.item.title}`}
                className="max-h-[76dvb] w-auto max-w-full rounded-xl object-contain shadow-sm"
              />
            )}

            {lightbox.type === 'pose' && poseItem && poseView === 'compare' && (
              <div className="h-[min(70dvb,640px)] w-full max-w-[540px] rounded-xl border border-[var(--border-hair)] bg-white dark:bg-[#1a1816] overflow-hidden shadow-sm">
                <SplitCompare
                  whiteSrc={poseItem.fullUrl}
                  depthSrc={poseItem.depthFullUrl}
                  alt={poseItem.name}
                  className="h-full w-full"
                />
              </div>
            )}

            {lightbox.type === 'pose' && poseItem && poseView === 'side' && (
              <div className="grid w-full max-w-[820px] grid-cols-2 gap-3">
                <figure className="overflow-hidden rounded-xl border border-[var(--border-hair)] bg-white dark:bg-[#1a1816] p-2">
                  <img src={poseItem.fullUrl} alt="素体白模" className="h-[min(64dvb,560px)] w-full object-contain" />
                  <figcaption className="mt-1.5 text-center font-mono-tech text-[11px] text-[var(--text-muted)]">
                    WHITE MANNEQUIN
                  </figcaption>
                </figure>
                <figure className="overflow-hidden rounded-xl border border-[var(--border-hair)] bg-black p-2">
                  <img src={poseItem.depthFullUrl} alt="深度图" className="h-[min(64dvb,560px)] w-full object-contain" />
                  <figcaption className="mt-1.5 text-center font-mono-tech text-[11px] text-[#9ec4ce]">
                    CONTROLNET DEPTH
                  </figcaption>
                </figure>
              </div>
            )}

            {lightbox.type === 'pose' && poseItem && (poseView === 'white' || poseView === 'depth') && (
              <img
                src={poseView === 'depth' ? poseItem.depthFullUrl : poseItem.fullUrl}
                alt={poseItem.name}
                className="max-h-[72dvb] w-auto max-w-full rounded-xl object-contain"
              />
            )}

            {lightbox.type === 'costume' && (
              <div className="flex flex-col items-center gap-3">
                <img
                  src={activeCostumeView?.fullUrl || lightbox.item.fullUrl}
                  alt={lightbox.item.title}
                  className="max-h-[70dvb] w-auto max-w-full rounded-xl object-contain"
                />
                {costumeViews && costumeViews.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {costumeViews.map((v, idx) => (
                      <button
                        key={v.label}
                        type="button"
                        onClick={() => setActiveCostumeViewIdx(idx)}
                        className={`rounded-full px-3 py-1 text-[12px] font-medium cursor-pointer ${
                          idx === activeCostumeViewIdx
                            ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]'
                            : 'border border-[var(--border-hair)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                        }`}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {lightbox.type === 'portrait' && (
              <img
                src={lightbox.item.fullUrl}
                alt={lightbox.item.title}
                className="max-h-[76dvb] w-auto max-w-full rounded-xl object-contain"
              />
            )}
          </div>
        </div>

        {/* Side Metadata & Action Rail */}
        <aside className="flex max-h-[42dvb] lg:max-h-[92dvb] flex-col overflow-y-auto border-t lg:border-t-0 lg:border-l border-[var(--border-hair)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[var(--accent)]">
                {lightbox.type} · {lightbox.type === 'pose' && poseItem ? poseItem.poseNo || poseItem.id : lightbox.item.id}
              </p>
              <h1 id="lightbox-title" className="mt-1 font-display text-[26px] leading-tight text-[var(--text-ink)]">
                {lightbox.type === 'character'
                  ? lightbox.item.name
                  : lightbox.type === 'pose'
                    ? poseItem?.name
                    : lightbox.type === 'costume'
                      ? lightbox.item.title
                      : lightbox.item.hairstyle}
              </h1>
            </div>
            <button
              type="button"
              onClick={closeLightbox}
              aria-label="关闭灯箱"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-hair)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-ink)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 flex-1 space-y-4 text-[13px] text-[var(--text-muted)]">
            {lightbox.type === 'character' && (
              <>
                <p className="text-[var(--text-ink)]">{lightbox.item.title}</p>
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11.5px] text-[var(--text-ink)]">{lightbox.item.category}</span>
                  <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11.5px]">{lightbox.item.style}</span>
                  <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11.5px]">{lightbox.item.gender} · {lightbox.item.height}</span>
                </div>
                <div>
                  <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">发型与穿搭</h2>
                  <p className="mt-1 leading-relaxed text-[var(--text-ink)]">{lightbox.item.hairstyle}</p>
                  <p className="mt-1 leading-relaxed">{lightbox.item.outfitSummary}</p>
                </div>
                {lightbox.item.palette.length > 0 && (
                  <div>
                    <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">色卡 Palette（点击复制）</h2>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {lightbox.item.palette.map((c) => {
                        const hex = guessSwatchHex(c);
                        return (
                          <button
                            key={c}
                            type="button"
                            onClick={() => handleCopy(`${c} ${hex}`, '色卡')}
                            className="flex items-center gap-1.5 rounded-full border border-[var(--border-hair)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11.5px] text-[var(--text-ink)] hover:border-[var(--accent)] cursor-pointer"
                          >
                            <span className="h-3 w-3 rounded-full border border-black/10" style={{ backgroundColor: hex }} />
                            {c}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {lightbox.item.tags.map((t) => (
                    <span key={t} className="font-mono-tech text-[11px] text-[var(--text-faint)]">#{t}</span>
                  ))}
                </div>
              </>
            )}

            {lightbox.type === 'pose' && poseItem && (
              <>
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11.5px] text-[var(--text-ink)]">{poseItem.system}</span>
                  <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11.5px]">{poseItem.category}</span>
                  <span className="rounded-full bg-[var(--depth-soft)] px-2.5 py-0.5 text-[11.5px] text-[var(--depth)]">{poseItem.angle}</span>
                </div>
                <p className="leading-relaxed">
                  支持 <strong className="text-[var(--text-ink)]">素体白模</strong> 与 <strong className="text-[var(--depth)]">Depth 深度图</strong> 一一对应。点击大图内滑块可实时对比，键盘 <kbd className="rounded bg-[var(--bg-subtle)] px-1 font-mono-tech text-[10px]">D</kbd> 一键切换。
                </p>
              </>
            )}

            {lightbox.type === 'costume' && (
              <>
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11.5px] text-[var(--text-ink)]">{lightbox.item.sourceLabel}</span>
                  <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11.5px]">{lightbox.item.category}</span>
                </div>
                {lightbox.item.enPrompt && (
                  <div>
                    <div className="flex items-center justify-between">
                      <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">英文关键词 / Prompt</h2>
                      <button
                        type="button"
                        onClick={() => handleCopy(lightbox.item.enPrompt, '英文词')}
                        className="flex items-center gap-1 text-[11px] text-[var(--accent)] hover:underline cursor-pointer"
                      >
                        <Copy className="h-3 w-3" /> 复制
                      </button>
                    </div>
                    <p className="mt-1.5 rounded-xl border border-[var(--border-hair)] bg-[var(--bg-canvas)] p-2.5 font-mono-tech text-[11.5px] leading-relaxed text-[var(--text-ink)]">
                      {lightbox.item.enPrompt}
                    </p>
                  </div>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {lightbox.item.tags.slice(0, 14).map((t) => (
                    <span key={t} className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px]">#{t}</span>
                  ))}
                </div>
                {lightbox.item.licenseNote && (
                  <p className="rounded-lg bg-[var(--bg-canvas)] p-2 text-[11px] text-[var(--text-faint)]">
                    来源说明：{lightbox.item.licenseNote}
                  </p>
                )}
              </>
            )}

            {lightbox.type === 'portrait' && (
              <>
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11.5px] text-[var(--text-ink)]">{lightbox.item.section}</span>
                  <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11.5px]">{lightbox.item.hairLength}</span>
                  <span className="rounded-full bg-[var(--ok-soft)] px-2.5 py-0.5 text-[11.5px] text-[var(--ok)]">CC0 1.0</span>
                </div>
                <p className="text-[var(--text-ink)]">{lightbox.item.title}</p>
                <p className="text-[12px] leading-relaxed">适合用于锁脸、发型发量与氛围打光参考；严禁未经授权的真人换脸用途。</p>
              </>
            )}
          </div>

          {/* Action Buttons */}
          <div className="mt-5 flex flex-col gap-2 border-t border-[var(--border-hair)] pt-4">
            <button
              type="button"
              onClick={() => {
                if (lightbox.type === 'character') setCharacter(lightbox.item);
                else if (lightbox.type === 'pose' && poseItem) setPose(poseItem, poseView === 'depth');
                else if (lightbox.type === 'costume') setCostume(lightbox.item);
                else if (lightbox.type === 'portrait') setPortrait(lightbox.item);
              }}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] text-[13.5px] font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              加入角色配方槽
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => toggleFavorite(favKind, lightbox.item.id)}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-xl border text-[12.5px] font-medium cursor-pointer ${
                  faved
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-hair)] bg-[var(--bg-canvas)] text-[var(--text-ink)] hover:border-[var(--border-strong)]'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${faved ? 'fill-current' : ''}`} />
                {faved ? '已收藏' : '收藏'}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (lightbox.type === 'pose' && poseItem) {
                    const useD = poseView === 'depth';
                    void handleDownload(
                      useD ? poseItem.depthFullUrl : poseItem.fullUrl,
                      useD ? poseItem.rawDepthFullPath : poseItem.rawFullPath,
                      `${poseItem.id}${useD ? '_depth' : ''}.${useD ? 'webp' : 'png'}`,
                    );
                  } else if (lightbox.type === 'character') {
                    void handleDownload(lightbox.item.fullUrl, lightbox.item.rawFullPath, `${lightbox.item.id}.webp`);
                  } else if (lightbox.type === 'portrait') {
                    void handleDownload(lightbox.item.fullUrl, lightbox.item.rawFullPath, `${lightbox.item.id}.webp`);
                  } else if (lightbox.type === 'costume') {
                    void handleDownload(
                      activeCostumeView?.fullUrl || lightbox.item.fullUrl,
                      activeCostumeView?.rawFullPath || lightbox.item.rawFullPath,
                      `${lightbox.item.id}.webp`,
                    );
                  }
                }}
                className="flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hair)] bg-[var(--bg-canvas)] text-[12.5px] font-medium text-[var(--text-ink)] hover:border-[var(--border-strong)] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                下载原图
              </button>
            </div>

            {lightbox.type === 'pose' && poseItem && (
              <button
                type="button"
                onClick={() => {
                  setPose(poseItem, true);
                  closeLightbox();
                }}
                className="flex h-8.5 items-center justify-center gap-1.5 rounded-xl border border-[var(--depth)]/35 bg-[var(--depth-soft)] text-[12px] font-medium text-[var(--depth)] hover:bg-[var(--depth)] hover:text-white transition-colors cursor-pointer"
              >
                <Layers className="h-3.5 w-3.5" />
                以 Depth 深度图加入配方
              </button>
            )}
          </div>
        </aside>
      </div>
    </dialog>
  );
}
