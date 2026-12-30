import { useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Copy,
  Dices,
  Layers,
  Link2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../store/AppContext';
import { attachLightDismissFallback } from '../lib/dialogUtils';
import { compilePrompt } from '../lib/promptCompiler';

export function RecipeDrawer() {
  const {
    drawerOpen,
    setDrawerOpen,
    recipe,
    setRecipeMode,
    setCharacter,
    setCostumeOverride,
    setPortrait,
    setCostume,
    setPose,
    togglePoseDepth,
    setCustomPose,
    removeExtraRef,
    clearRecipe,
    rollRandomRecipe,
    getShareUrl,
    saveCurrentRecipe,
    navigate,
  } = useApp();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [saveName, setSaveName] = useState('');

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    return attachLightDismissFallback(dlg);
  }, []);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (drawerOpen) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [drawerOpen]);

  const close = () => setDrawerOpen(false);

  const handleCopyPrompt = () => {
    const text = compilePrompt(recipe, 'zh');
    navigator.clipboard?.writeText(text).then(() => toast.success('已复制中文生图提示词'));
  };

  const handleShare = () => {
    const url = getShareUrl();
    navigator.clipboard?.writeText(url).then(() => toast.success('已复制配方分享链接'));
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="recipe-drawer-title"
      onClose={close}
      className="drawer-dialog"
    >
      <div className="flex h-full flex-col border-l border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-modal)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-hair)] px-5 py-4">
          <div>
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[var(--accent)]">
              RECIPE TRAY
            </p>
            <h1 id="recipe-drawer-title" className="font-display text-[24px] leading-none text-[var(--text-ink)]">
              当前角色配方
            </h1>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="关闭配方抽屉"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-hair)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-ink)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode switch */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-subtle)] p-1">
            <button
              type="button"
              onClick={() => setRecipeMode('free')}
              className={`rounded-lg py-2 text-[12.5px] font-medium transition-colors cursor-pointer ${
                recipe.mode === 'free'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-ink)] shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
              }`}
            >
              自由组合（3 槽）
            </button>
            <button
              type="button"
              onClick={() => setRecipeMode('character')}
              className={`rounded-lg py-2 text-[12.5px] font-medium transition-colors cursor-pointer ${
                recipe.mode === 'character'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-ink)] shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
              }`}
            >
              角色卡模式
            </button>
          </div>
        </div>

        {/* Slots */}
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {recipe.mode === 'character' ? (
            <>
              <SlotRow
                tag="角色卡"
                title={recipe.character ? `${recipe.character.name} · ${recipe.character.category}` : '未选择角色卡'}
                subtitle={recipe.character?.title || '前往「角色卡」库挑选'}
                thumb={recipe.character?.thumbUrl}
                onRoll={() => rollRandomRecipe('character')}
                onClear={recipe.character ? () => setCharacter(null) : undefined}
                onPick={() => { close(); navigate('characters'); }}
              />
              <SlotRow
                tag="叠加换装（可选）"
                title={recipe.characterCostumeOverride?.title || '保持角色卡原套装'}
                subtitle={recipe.characterCostumeOverride?.sourceLabel || '可从服装库叠加替换'}
                thumb={recipe.characterCostumeOverride?.thumbUrl}
                onRoll={() => rollRandomRecipe('costume')}
                onClear={recipe.characterCostumeOverride ? () => setCostumeOverride(null) : undefined}
                onPick={() => { close(); navigate('costumes'); }}
              />
            </>
          ) : (
            <>
              <SlotRow
                tag="人像颜值"
                title={recipe.portrait?.hairstyle || '未选择人像'}
                subtitle={recipe.portrait ? `${recipe.portrait.hairLength} · ${recipe.portrait.section}` : '前往「人像库」挑选'}
                thumb={recipe.portrait?.thumbUrl}
                onRoll={() => rollRandomRecipe('portrait')}
                onClear={recipe.portrait ? () => setPortrait(null) : undefined}
                onPick={() => { close(); navigate('portraits'); }}
              />
              <SlotRow
                tag="服装穿搭"
                title={recipe.costume?.title || '未选择服装'}
                subtitle={recipe.costume ? `${recipe.costume.sourceLabel} · ${recipe.costume.category}` : '前往「服装库」挑选'}
                thumb={recipe.costume?.thumbUrl}
                onRoll={() => rollRandomRecipe('costume')}
                onClear={recipe.costume ? () => setCostume(null) : undefined}
                onPick={() => { close(); navigate('costumes'); }}
              />
            </>
          )}

          {/* Pose slot */}
          {recipe.customPose ? (
            <SlotRow
              tag={`3D 人偶快照 · ${recipe.customPose.renderMode.toUpperCase()}`}
              title={recipe.customPose.label}
              subtitle={`${recipe.customPose.angleLabel} · ${recipe.customPose.lensMm}mm`}
              thumb={recipe.customPose.dataUrl}
              onClear={() => setCustomPose(null)}
              onPick={() => { close(); navigate('mannequin'); }}
            />
          ) : (
            <div className="rounded-xl border border-[var(--border-hair)] bg-[var(--bg-canvas)] p-3">
              <div className="flex items-center gap-3">
                {recipe.pose ? (
                  <img
                    src={recipe.poseUseDepth ? recipe.pose.depthThumbUrl : recipe.pose.thumbUrl}
                    alt={recipe.pose.name}
                    className="h-16 w-12 rounded-lg border border-[var(--border-hair)] bg-white object-contain"
                  />
                ) : (
                  <div className="flex h-16 w-12 items-center justify-center rounded-lg border border-dashed border-[var(--border-strong)] text-[10px] text-[var(--text-faint)]">
                    空
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--accent)]">
                      动作姿势
                    </span>
                    {recipe.pose && (
                      <button
                        type="button"
                        onClick={togglePoseDepth}
                        className={`flex items-center gap-1 rounded-full px-2 py-0.5 font-mono-tech text-[10px] font-medium cursor-pointer ${
                          recipe.poseUseDepth
                            ? 'bg-[var(--depth)] text-white'
                            : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                        }`}
                      >
                        <Layers className="h-3 w-3" />
                        {recipe.poseUseDepth ? 'DEPTH' : 'WHITE'}
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[13px] font-medium text-[var(--text-ink)]">
                    {recipe.pose ? `${recipe.pose.name} · ${recipe.pose.angle}` : '未选择姿势'}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2 text-[11px]">
                    <button type="button" onClick={() => { close(); navigate('poses'); }} className="text-[var(--accent)] hover:underline cursor-pointer">
                      去挑姿势
                    </button>
                    <button type="button" onClick={() => { close(); navigate('mannequin'); }} className="text-[var(--depth)] hover:underline cursor-pointer">
                      3D 摆拍
                    </button>
                    <button type="button" onClick={() => rollRandomRecipe('pose')} className="text-[var(--text-muted)] hover:text-[var(--text-ink)] cursor-pointer">
                      换一个
                    </button>
                    {recipe.pose && (
                      <button type="button" onClick={() => setPose(null)} className="ml-auto text-[var(--text-faint)] hover:text-[var(--accent)] cursor-pointer">
                        移除
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {recipe.extras.length > 0 && (
            <div className="space-y-2 pt-1">
              <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
                附加参考图 ({recipe.extras.length})
              </p>
              {recipe.extras.map((ex) => (
                <div key={ex.id} className="flex items-center gap-2.5 rounded-xl border border-[var(--border-hair)] bg-[var(--bg-canvas)] p-2">
                  <img src={ex.dataUrl} alt={ex.label} className="h-10 w-10 rounded-lg object-cover" />
                  <span className="min-w-0 flex-1 truncate text-[12px] text-[var(--text-ink)]">{ex.label}</span>
                  <button
                    type="button"
                    onClick={() => removeExtraRef(ex.id)}
                    className="rounded-lg p-1 text-[var(--text-faint)] hover:text-[var(--accent)] cursor-pointer"
                    aria-label="移除附加参考图"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Save named recipe */}
          <div className="pt-2">
            <label className="flex gap-2">
              <input
                type="text"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                placeholder="输入名称保存当前配方..."
                className="flex-1 rounded-lg border border-[var(--border-hair)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12.5px] text-[var(--text-ink)] outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={() => {
                  saveCurrentRecipe(saveName);
                  setSaveName('');
                }}
                className="flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border-hair)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-ink)] hover:border-[var(--accent)] cursor-pointer"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                保存
              </button>
            </label>
          </div>
        </div>

        {/* Footer actions */}
        <div className="space-y-2 border-t border-[var(--border-hair)] bg-[var(--bg-canvas)] p-4">
          <button
            type="button"
            onClick={() => {
              close();
              navigate('studio');
            }}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] text-[13.5px] font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            进入 AI 合成台与拼板
          </button>

          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() => rollRandomRecipe('all')}
              className="flex h-8.5 items-center justify-center gap-1 rounded-lg border border-[var(--border-hair)] bg-[var(--bg-surface)] text-[11.5px] text-[var(--text-ink)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              <Dices className="h-3.5 w-3.5" /> 随机
            </button>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="flex h-8.5 items-center justify-center gap-1 rounded-lg border border-[var(--border-hair)] bg-[var(--bg-surface)] text-[11.5px] text-[var(--text-ink)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" /> 词
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="flex h-8.5 items-center justify-center gap-1 rounded-lg border border-[var(--border-hair)] bg-[var(--bg-surface)] text-[11.5px] text-[var(--text-ink)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              <Link2 className="h-3.5 w-3.5" /> 分享
            </button>
            <button
              type="button"
              onClick={clearRecipe}
              className="flex h-8.5 items-center justify-center gap-1 rounded-lg border border-[var(--border-hair)] bg-[var(--bg-surface)] text-[11.5px] text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" /> 清空
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}

function SlotRow({
  tag,
  title,
  subtitle,
  thumb,
  onRoll,
  onClear,
  onPick,
}: {
  tag: string;
  title: string;
  subtitle: string;
  thumb?: string;
  onRoll?: () => void;
  onClear?: () => void;
  onPick: () => void;
}) {
  return (
    <div className="rounded-xl border border-[var(--border-hair)] bg-[var(--bg-canvas)] p-3">
      <div className="flex items-center gap-3">
        {thumb ? (
          <img
            src={thumb}
            alt={title}
            className="h-16 w-14 rounded-lg border border-[var(--border-hair)] bg-[var(--bg-surface)] object-cover"
          />
        ) : (
          <div className="flex h-16 w-14 items-center justify-center rounded-lg border border-dashed border-[var(--border-strong)] text-[10px] text-[var(--text-faint)]">
            空
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--accent)]">{tag}</p>
          <p className="mt-0.5 truncate text-[13px] font-medium text-[var(--text-ink)]">{title}</p>
          <p className="truncate text-[11px] text-[var(--text-muted)]">{subtitle}</p>
          <div className="mt-1.5 flex items-center gap-2.5 text-[11px]">
            <button type="button" onClick={onPick} className="text-[var(--accent)] hover:underline cursor-pointer">
              更换
            </button>
            {onRoll && (
              <button type="button" onClick={onRoll} className="text-[var(--text-muted)] hover:text-[var(--text-ink)] cursor-pointer">
                随机
              </button>
            )}
            {onClear && (
              <button type="button" onClick={onClear} className="ml-auto text-[var(--text-faint)] hover:text-[var(--accent)] cursor-pointer">
                移除
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
