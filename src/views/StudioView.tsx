import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Dices,
  Download,
  ImagePlus,
  Layers,
  Link2,
  Loader2,
  Settings2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../store/AppContext';
import {
  ASPECT_RATIOS,
  CONTACT_TEMPLATES,
  DEFAULT_API_CONFIGS,
  LENS_OPTIONS,
  LIGHTING_OPTIONS,
  OFFICIAL_PROXY_AI_HOSTS,
  PROVIDER_META,
  PROVIDER_MODEL_PRESETS,
  STYLE_PRESETS,
} from '../lib/constants';
import { compilePrompt } from '../lib/promptCompiler';
import { renderContactSheetCanvas } from '../lib/canvasComposer';
import { probeComfyUI, runImageGeneration } from '../lib/aiGenerator';
import type { ApiProvider, ContactSheetTemplate, ImageResolutionTier, OpenAIQuality, PromptFormat } from '../types';

export function StudioView() {
  const {
    recipe,
    setRecipeMode,
    setCharacter,
    setCostumeOverride,
    setPortrait,
    setCostume,
    setPose,
    togglePoseDepth,
    setCustomPose,
    addExtraRef,
    removeExtraRef,
    updateRecipeField,
    rollRandomRecipe,
    getShareUrl,
    apiConfigs,
    updateApiConfig,
    generatedHistory,
    addGeneratedResult,
    removeGeneratedResult,
    navigate,
  } = useApp();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [template, setTemplate] = useState<ContactSheetTemplate>('classic3');
  const [showCaptions, setShowCaptions] = useState(true);
  const [canvasDarkBg, setCanvasDarkBg] = useState(false);
  const [renderingBoard, setRenderingBoard] = useState(false);
  const [promptFormat, setPromptFormat] = useState<PromptFormat>('zh');
  const [extraUrlInput, setExtraUrlInput] = useState('');
  const [provider, setProvider] = useState<ApiProvider>('gemini');
  const [showApiPanel, setShowApiPanel] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [probingComfy, setProbingComfy] = useState(false);

  const activeApi = apiConfigs[provider];
  const recommendedModel = DEFAULT_API_CONFIGS[provider].model;
  const presets = PROVIDER_MODEL_PRESETS[provider];
  const isCustomBaseUrl = (() => {
    if (provider === 'comfyui') return false;
    try {
      return !OFFICIAL_PROXY_AI_HOSTS.has(new URL(activeApi.baseUrl).hostname);
    } catch {
      return false;
    }
  })();

  const handleProbeComfy = async () => {
    setProbingComfy(true);
    const res = await probeComfyUI(activeApi.baseUrl);
    setProbingComfy(false);
    if (res.ok) {
      updateApiConfig('comfyui', { baseUrl: res.endpoint });
      toast.success(res.detail);
    } else {
      toast.error(res.detail);
    }
  };

  const compiledPrompt = useMemo(
    () => compilePrompt(recipe, promptFormat),
    [recipe, promptFormat],
  );

  // Redraw Contact Sheet live whenever recipe or template changes (offscreen blit prevents StrictMode flicker)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let alive = true;
    setRenderingBoard(true);
    const offscreen = document.createElement('canvas');
    renderContactSheetCanvas(offscreen, recipe, template, showCaptions, canvasDarkBg, 'preview')
      .then(() => {
        if (!alive) return;
        canvas.width = offscreen.width;
        canvas.height = offscreen.height;
        const ctx = canvas.getContext('2d');
        ctx?.setTransform(1, 0, 0, 1, 0, 0);
        ctx?.drawImage(offscreen, 0, 0);
      })
      .catch(() => { /* ignore */ })
      .finally(() => {
        if (alive) setRenderingBoard(false);
      });
    return () => {
      alive = false;
    };
  }, [recipe, template, showCaptions, canvasDarkBg]);

  // Global paste image support
  const handleFiles = useCallback(
    (files: FileList | null, source: 'upload' | 'paste') => {
      if (!files) return;
      [...files].forEach((file) => {
        if (!file.type.startsWith('image/')) return;
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            addExtraRef({
              id: `ext_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              label: file.name || (source === 'paste' ? '剪贴板图片' : '上传参考图'),
              dataUrl: reader.result,
              source,
            });
          }
        };
        reader.readAsDataURL(file);
      });
    },
    [addExtraRef],
  );

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = e.clipboardData?.files;
      if (files && files.length > 0) handleFiles(files, 'paste');
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleFiles]);

  const handleDownloadBoard = async () => {
    toast.loading('正在合成高清参考拼板…', { id: 'export-sheet' });
    try {
      const offscreen = document.createElement('canvas');
      await renderContactSheetCanvas(offscreen, recipe, template, showCaptions, canvasDarkBg, 'full');
      const url = offscreen.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `poseeasy-sheet-${template}.png`;
      a.click();
      toast.success('已导出高清参考拼板 PNG', { id: 'export-sheet' });
    } catch {
      toast.error('当前画布包含跨域图片，请确保通过本地代理访问', { id: 'export-sheet' });
    }
  };

  const handleGenerate = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setGenerating(true);
    try {
      const compositeDataUrl = canvas.toDataURL('image/png');
      const prompt = compilePrompt(recipe, 'zh');
      const resultUrl = await runImageGeneration({
        provider,
        config: apiConfigs[provider],
        prompt,
        compositeDataUrl,
        aspectRatio: recipe.aspectRatio,
      });
      await addGeneratedResult({
        id: `gen_${Date.now()}`,
        provider,
        model: apiConfigs[provider].model,
        prompt,
        imageDataUrl: resultUrl,
        createdAt: Date.now(),
        aspectRatio: recipe.aspectRatio,
      });
      toast.success('生成完成，已保存到本地历史');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '生图失败');
      if (!apiConfigs[provider].apiKey.trim() && provider !== 'comfyui') {
        setShowApiPanel(true);
      }
    } finally {
      setGenerating(false);
    }
  };

  const addExtraByUrl = () => {
    const u = extraUrlInput.trim();
    if (!/^https?:\/\//i.test(u)) {
      toast.error('请输入有效的 http(s) 图片地址');
      return;
    }
    addExtraRef({
      id: `ext_${Date.now()}`,
      label: u.split('/').pop()?.slice(0, 20) || '外部图片',
      dataUrl: u,
      source: 'url',
    });
    setExtraUrlInput('');
  };

  return (
    <div className="mx-auto max-w-[1500px] px-4 md:px-6 py-7 pb-24 lg:pb-14">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hair)] pb-5">
        <div>
          <p className="font-mono-tech text-[10.5px] uppercase tracking-[0.16em] text-[var(--accent)]">
            DUAL-MODE STUDIO & CONTACT SHEET
          </p>
          <h1 className="mt-1 font-display text-[clamp(2rem,4vw,3.1rem)] leading-none text-[var(--text-ink)]">
            AI 角色合成台
          </h1>
          <p className="mt-2 text-[13px] text-[var(--text-muted)]">
            无需 API Key 即可免费导出五套高清参考拼板与四种格式 Prompt；配置 Key 后亦可在浏览器直连五大生图协议。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => rollRandomRecipe('all')}
            className="flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] px-3.5 text-[12px] font-medium text-[var(--text-ink)] hover:border-[var(--accent)] cursor-pointer"
          >
            <Dices className="h-3.5 w-3.5" /> 随机一套
          </button>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(getShareUrl()).then(() => toast.success('已复制配方分享链接'));
            }}
            className="flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] px-3.5 text-[12px] font-medium text-[var(--text-ink)] hover:border-[var(--accent)] cursor-pointer"
          >
            <Link2 className="h-3.5 w-3.5" /> 分享链接
          </button>
          <button
            type="button"
            onClick={() => setShowApiPanel((v) => !v)}
            className={`flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-medium cursor-pointer ${
              showApiPanel
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-ink)]'
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span>{activeApi.model === 'local-workflow' ? 'ComfyUI' : activeApi.model}</span>
            {provider !== 'comfyui' && (
              <span className="font-mono-tech text-[10px] text-[var(--text-faint)]">
                {activeApi.imageSize || '2K'}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Collapsible API Panel */}
      {showApiPanel && (
        <section className="mt-4 atelier-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(PROVIDER_META) as ApiProvider[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setProvider(p)}
                  className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium cursor-pointer ${
                    provider === p ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]' : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  {PROVIDER_META[p].label}
                </button>
              ))}
            </div>
            <p className="text-[11.5px] text-[var(--text-faint)]">
              Key 仅保存在本地浏览器 localStorage；官方域名自动走同源代理防跨域。
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12.5px] text-[var(--text-muted)]">{PROVIDER_META[provider].note}</p>
            {activeApi.model !== recommendedModel && (
              <button
                type="button"
                onClick={() => updateApiConfig(provider, { model: recommendedModel, imageSize: '2K' })}
                className="rounded-full border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-1 text-[11.5px] font-medium text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white transition-colors cursor-pointer"
              >
                切换最新推荐：{recommendedModel}
              </button>
            )}
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {provider !== 'comfyui' && (
              <label className="space-y-1">
                <span className="text-[11.5px] font-medium text-[var(--text-muted)]">API Key</span>
                <input
                  type="password"
                  value={activeApi.apiKey}
                  onChange={(e) => updateApiConfig(provider, { apiKey: e.target.value })}
                  placeholder={PROVIDER_META[provider].keyHint}
                  className="h-9.5 w-full rounded-lg border border-[var(--border-hair)] bg-[var(--bg-canvas)] px-3 font-mono-tech text-[12px] text-[var(--text-ink)] outline-none focus:border-[var(--accent)]"
                />
              </label>
            )}

            <label className="space-y-1">
              <span className="text-[11.5px] font-medium text-[var(--text-muted)]">
                Base URL {isCustomBaseUrl && <span className="text-[var(--warn)]">（浏览器直连）</span>}
              </span>
              <input
                type="text"
                value={activeApi.baseUrl}
                onChange={(e) => updateApiConfig(provider, { baseUrl: e.target.value })}
                className="h-9.5 w-full rounded-lg border border-[var(--border-hair)] bg-[var(--bg-canvas)] px-3 font-mono-tech text-[12px] text-[var(--text-ink)] outline-none focus:border-[var(--accent)]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[11.5px] font-medium text-[var(--text-muted)]">主流预设模型</span>
              <select
                value={presets.some((m) => m.id === activeApi.model) ? activeApi.model : '__custom__'}
                onChange={(e) => {
                  if (e.target.value !== '__custom__') {
                    updateApiConfig(provider, { model: e.target.value });
                  }
                }}
                className="h-9.5 w-full rounded-lg border border-[var(--border-hair)] bg-[var(--bg-canvas)] px-2.5 text-[12px] text-[var(--text-ink)] outline-none focus:border-[var(--accent)]"
              >
                {presets.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
                {!presets.some((m) => m.id === activeApi.model) && (
                  <option value="__custom__">自定义：{activeApi.model}</option>
                )}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[11.5px] font-medium text-[var(--text-muted)]">自定义模型 ID（可手改）</span>
              <input
                type="text"
                value={activeApi.model}
                onChange={(e) => updateApiConfig(provider, { model: e.target.value })}
                className="h-9.5 w-full rounded-lg border border-[var(--border-hair)] bg-[var(--bg-canvas)] px-3 font-mono-tech text-[12px] text-[var(--text-ink)] outline-none focus:border-[var(--accent)]"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hair)] pt-3">
            {provider === 'comfyui' ? (
              <div className="flex flex-wrap items-center gap-2">
                {([
                  ['http://127.0.0.1:8000', 'Desktop 8000'],
                  ['http://127.0.0.1:8188', '源码版 8188'],
                  ['/comfy', '本地 dev /comfy'],
                ] as const).map(([url, label]) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => updateApiConfig('comfyui', { baseUrl: url })}
                    className={`rounded-full px-3 py-1 font-mono-tech text-[11px] cursor-pointer ${
                      activeApi.baseUrl === url
                        ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]'
                        : 'border border-[var(--border-hair)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={probingComfy}
                  onClick={handleProbeComfy}
                  className="flex h-8 items-center gap-1.5 rounded-full bg-[var(--depth)] px-3.5 text-[12px] font-medium text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  {probingComfy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                  检测连接
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11.5px] font-medium text-[var(--text-muted)]">输出分辨率</span>
                  {(['1K', '2K', '4K'] as ImageResolutionTier[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => updateApiConfig(provider, { imageSize: sz })}
                      className={`rounded-full px-2.5 py-0.5 font-mono-tech text-[11px] cursor-pointer ${
                        (activeApi.imageSize || '2K') === sz
                          ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]'
                          : 'border border-[var(--border-hair)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>

                {provider === 'openai' && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11.5px] font-medium text-[var(--text-muted)]">画质</span>
                    <select
                      value={activeApi.quality || 'high'}
                      onChange={(e) => updateApiConfig('openai', { quality: e.target.value as OpenAIQuality })}
                      className="h-7 rounded-full border border-[var(--border-hair)] bg-[var(--bg-canvas)] px-2.5 text-[11.5px] text-[var(--text-ink)] outline-none"
                    >
                      <option value="auto">Auto</option>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                )}
              </div>
            )}

            {isCustomBaseUrl && (
              <span className="text-[11px] text-[var(--warn)]">
                提示：自定义中转站将从浏览器直接发起请求，请确保目标站已开启 CORS。
              </span>
            )}
          </div>
        </section>
      )}

      {/* Main 2-column Atelier Layout */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[420px_minmax(0,1fr)] items-start">
        {/* LEFT: Slots & Parameters */}
        <div className="space-y-4">
          {/* Dual mode switch */}
          <div className="atelier-card p-4 space-y-3">
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-subtle)] p-1">
              <button
                type="button"
                onClick={() => setRecipeMode('free')}
                className={`rounded-lg py-2 text-[12.5px] font-medium cursor-pointer ${
                  recipe.mode === 'free' ? 'bg-[var(--bg-surface)] text-[var(--text-ink)] shadow-sm' : 'text-[var(--text-muted)]'
                }`}
              >
                自由组合（人像+服装+姿势）
              </button>
              <button
                type="button"
                onClick={() => setRecipeMode('character')}
                className={`rounded-lg py-2 text-[12.5px] font-medium cursor-pointer ${
                  recipe.mode === 'character' ? 'bg-[var(--bg-surface)] text-[var(--text-ink)] shadow-sm' : 'text-[var(--text-muted)]'
                }`}
              >
                角色卡模式（3 视图）
              </button>
            </div>

            {recipe.mode === 'character' ? (
              <>
                <SlotMiniCard
                  label="角色设定卡"
                  title={recipe.character ? `${recipe.character.name} · ${recipe.character.title}` : '未选角色卡'}
                  thumb={recipe.character?.thumbUrl}
                  onBrowse={() => navigate('characters')}
                  onRoll={() => rollRandomRecipe('character')}
                  onClear={recipe.character ? () => setCharacter(null) : undefined}
                />
                <SlotMiniCard
                  label="可选叠加换装"
                  title={recipe.characterCostumeOverride?.title || '保持原卡套装穿搭'}
                  thumb={recipe.characterCostumeOverride?.thumbUrl}
                  onBrowse={() => navigate('costumes')}
                  onRoll={() => rollRandomRecipe('costume')}
                  onClear={recipe.characterCostumeOverride ? () => setCostumeOverride(null) : undefined}
                />
              </>
            ) : (
              <>
                <SlotMiniCard
                  label="人像与发型"
                  title={recipe.portrait ? `${recipe.portrait.hairLength} · ${recipe.portrait.hairstyle}` : '未选人像'}
                  thumb={recipe.portrait?.thumbUrl}
                  onBrowse={() => navigate('portraits')}
                  onRoll={() => rollRandomRecipe('portrait')}
                  onClear={recipe.portrait ? () => setPortrait(null) : undefined}
                />
                <SlotMiniCard
                  label="服装穿搭"
                  title={recipe.costume?.title || '未选服装'}
                  thumb={recipe.costume?.thumbUrl}
                  onBrowse={() => navigate('costumes')}
                  onRoll={() => rollRandomRecipe('costume')}
                  onClear={recipe.costume ? () => setCostume(null) : undefined}
                />
              </>
            )}

            {/* Pose or 3D snapshot slot */}
            {recipe.customPose ? (
              <SlotMiniCard
                label={`3D 人偶快照 · ${recipe.customPose.renderMode.toUpperCase()}`}
                title={`${recipe.customPose.label} · ${recipe.customPose.angleLabel} · ${recipe.customPose.lensMm}mm`}
                thumb={recipe.customPose.dataUrl}
                onBrowse={() => navigate('mannequin')}
                onClear={() => setCustomPose(null)}
              />
            ) : (
              <div className="flex items-center gap-3 rounded-xl border border-[var(--border-hair)] bg-[var(--bg-canvas)] p-2.5">
                {recipe.pose ? (
                  <img
                    src={recipe.poseUseDepth ? recipe.pose.depthThumbUrl : recipe.pose.thumbUrl}
                    alt={recipe.pose.name}
                    className="h-14 w-12 rounded-lg border border-[var(--border-hair)] bg-white object-contain"
                  />
                ) : (
                  <div className="flex h-14 w-12 items-center justify-center rounded-lg border border-dashed border-[var(--border-strong)] text-[10px] text-[var(--text-faint)]">
                    空
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-[10px] uppercase text-[var(--accent)]">动作姿势</span>
                    {recipe.pose && (
                      <button
                        type="button"
                        onClick={togglePoseDepth}
                        className={`flex items-center gap-1 rounded-full px-2 py-0.5 font-mono-tech text-[10px] cursor-pointer ${
                          recipe.poseUseDepth ? 'bg-[var(--depth)] text-white' : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                        }`}
                      >
                        <Layers className="h-3 w-3" /> {recipe.poseUseDepth ? 'DEPTH' : 'WHITE'}
                      </button>
                    )}
                  </div>
                  <p className="truncate text-[12.5px] font-medium text-[var(--text-ink)]">
                    {recipe.pose ? `${recipe.pose.name} · ${recipe.pose.angle}` : '未选姿势'}
                  </p>
                  <div className="mt-1 flex items-center gap-2.5 text-[11px]">
                    <button type="button" onClick={() => navigate('poses')} className="text-[var(--accent)] hover:underline cursor-pointer">图库</button>
                    <button type="button" onClick={() => navigate('mannequin')} className="text-[var(--depth)] hover:underline cursor-pointer">3D 摆拍</button>
                    <button type="button" onClick={() => rollRandomRecipe('pose')} className="text-[var(--text-muted)] cursor-pointer">随机</button>
                    {recipe.pose && (
                      <button type="button" onClick={() => setPose(null)} className="ml-auto text-[var(--text-faint)] hover:text-[var(--accent)] cursor-pointer">移除</button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Extra Refs drop zone */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFiles(e.dataTransfer.files, 'upload');
              }}
              className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3 text-center"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleFiles(e.target.files, 'upload')}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" /> 上传 / 拖拽 / ⌘V 粘贴附加参考图
              </button>
              <div className="mt-2 flex gap-1.5">
                <input
                  type="url"
                  value={extraUrlInput}
                  onChange={(e) => setExtraUrlInput(e.target.value)}
                  placeholder="或粘贴图片 URL..."
                  className="h-7.5 flex-1 rounded-lg border border-[var(--border-hair)] bg-[var(--bg-surface)] px-2.5 text-[11.5px] outline-none"
                />
                <button
                  type="button"
                  onClick={addExtraByUrl}
                  className="flex h-7.5 items-center gap-1 rounded-lg border border-[var(--border-hair)] bg-[var(--bg-surface)] px-2.5 text-[11.5px] text-[var(--text-ink)] hover:border-[var(--accent)] cursor-pointer"
                >
                  <ImagePlus className="h-3 w-3" /> 添加
                </button>
              </div>
              {recipe.extras.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {recipe.extras.map((ex) => (
                    <div key={ex.id} className="relative h-11 w-11 overflow-hidden rounded-lg border border-[var(--border-hair)]">
                      <img src={ex.dataUrl} alt={ex.label} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeExtraRef(ex.id)}
                        className="absolute right-0.5 top-0.5 rounded-full bg-black/70 p-0.5 text-white cursor-pointer"
                        aria-label="删除附加图"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Style / Lighting / Lens / Aspect */}
          <div className="atelier-card space-y-4 p-4">
            <div>
              <p className="font-mono-tech text-[10.5px] uppercase tracking-wider text-[var(--text-faint)]">
                画风预设 · 12 Styles
              </p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {STYLE_PRESETS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    title={s.desc}
                    onClick={() => updateRecipeField('stylePreset', s.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-left text-[12px] transition-colors cursor-pointer ${
                      recipe.stylePreset === s.id
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]'
                        : 'border-[var(--border-hair)] bg-[var(--bg-canvas)] text-[var(--text-ink)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-[var(--text-muted)]">布光 Lighting</span>
                <select
                  value={recipe.lighting}
                  onChange={(e) => updateRecipeField('lighting', e.target.value)}
                  className="h-9 w-full rounded-lg border border-[var(--border-hair)] bg-[var(--bg-canvas)] px-2.5 text-[12px] outline-none"
                >
                  {LIGHTING_OPTIONS.map((l) => (
                    <option key={l.id} value={l.id}>{l.label}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-[var(--text-muted)]">镜头 Lens</span>
                <select
                  value={recipe.lens}
                  onChange={(e) => updateRecipeField('lens', e.target.value)}
                  className="h-9 w-full rounded-lg border border-[var(--border-hair)] bg-[var(--bg-canvas)] px-2.5 text-[12px] outline-none"
                >
                  {LENS_OPTIONS.map((l) => (
                    <option key={l.id} value={l.id}>{l.label}</option>
                  ))}
                </select>
              </label>
            </div>

            <div>
              <span className="text-[11px] font-medium text-[var(--text-muted)]">目标画幅 Ratio</span>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {ASPECT_RATIOS.map((ar) => (
                  <button
                    key={ar}
                    type="button"
                    onClick={() => updateRecipeField('aspectRatio', ar)}
                    className={`rounded-full px-2.5 py-1 font-mono-tech text-[11px] cursor-pointer ${
                      recipe.aspectRatio === ar
                        ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]'
                        : 'border border-[var(--border-hair)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'
                    }`}
                  >
                    {ar}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 text-[12px] text-[var(--text-ink)] cursor-pointer">
              <input
                type="checkbox"
                checked={recipe.antiGridLock}
                onChange={(e) => updateRecipeField('antiGridLock', e.target.checked)}
                className="h-4 w-4 rounded"
              />
              启用防分格 / 防人台拆解 / 防白模残留锁
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[var(--text-muted)]">补充场景或情绪描述</span>
              <input
                type="text"
                value={recipe.customNotes}
                onChange={(e) => updateRecipeField('customNotes', e.target.value)}
                placeholder="例如：东京雨夜街角、柔焦虚化背景、微微回眸..."
                className="h-9 w-full rounded-lg border border-[var(--border-hair)] bg-[var(--bg-canvas)] px-3 text-[12.5px] outline-none focus:border-[var(--accent)]"
              />
            </label>
          </div>
        </div>

        {/* RIGHT: Live Contact Sheet Canvas + Prompt Compiler + Generation */}
        <div className="space-y-5">
          {/* Contact Sheet Board */}
          <section className="atelier-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hair)] px-4 py-3">
              <div className="flex flex-wrap items-center gap-1">
                {CONTACT_TEMPLATES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    title={t.desc}
                    onClick={() => setTemplate(t.id)}
                    className={`rounded-full px-3 py-1 text-[12px] font-medium cursor-pointer ${
                      template === t.id
                        ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]'
                        : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1.5 text-[11.5px] text-[var(--text-muted)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showCaptions}
                    onChange={(e) => setShowCaptions(e.target.checked)}
                    className="h-3.5 w-3.5"
                  />
                  标注文字
                </label>
                <button
                  type="button"
                  onClick={() => setCanvasDarkBg((v) => !v)}
                  className="rounded-full border border-[var(--border-hair)] px-2.5 py-1 text-[11px] text-[var(--text-muted)] cursor-pointer"
                >
                  {canvasDarkBg ? '暗底' : '纸底'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBoard}
                  className="flex h-8 items-center gap-1.5 rounded-full bg-[var(--text-ink)] px-3.5 text-[12px] font-semibold text-[var(--bg-canvas)] hover:opacity-90 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> 导出拼板 PNG
                </button>
              </div>
            </div>

            <div className="relative bg-[var(--bg-canvas)] p-4">
              {renderingBoard && (
                <div className="absolute right-6 top-6 flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)]/90 px-2.5 py-1 text-[11px] text-[var(--text-muted)] shadow-sm">
                  <Loader2 className="h-3 w-3 animate-spin" /> 合成中…
                </div>
              )}
              <canvas
                ref={canvasRef}
                className="mx-auto block max-h-[440px] w-auto max-w-full rounded-xl border border-[var(--border-hair)] shadow-sm"
                style={{ width: 'auto', height: 'auto', maxWidth: '100%', maxHeight: '440px' }}
              />
            </div>
          </section>

          {/* Multi-Target Prompt Compiler */}
          <section className="atelier-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hair)] px-4 py-3">
              <div className="flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] p-1">
                {([
                  ['zh', '中文自然语言'],
                  ['en', 'English Natural'],
                  ['tags', 'Danbooru Tags'],
                  ['json', 'JSON Spec'],
                ] as [PromptFormat, string][]).map(([f, label]) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setPromptFormat(f)}
                    className={`rounded-full px-3 py-1 text-[12px] font-medium cursor-pointer ${
                      promptFormat === f ? 'bg-[var(--bg-surface)] text-[var(--text-ink)] shadow-sm' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(compiledPrompt).then(() => toast.success(`已复制 ${promptFormat.toUpperCase()} 提示词`));
                  }}
                  className="flex h-8 items-center gap-1.5 rounded-full border border-[var(--border-hair)] bg-[var(--bg-canvas)] px-3.5 text-[12px] font-medium text-[var(--text-ink)] hover:border-[var(--accent)] cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" /> 复制 Prompt
                </button>
                <button
                  type="button"
                  disabled={generating}
                  onClick={handleGenerate}
                  className="flex h-8 items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-[12px] font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
                >
                  {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                  {generating ? '生成中…' : `直连 ${PROVIDER_META[provider].label.split(' ')[0]} 生图`}
                </button>
              </div>
            </div>

            <pre className="max-h-[280px] overflow-auto whitespace-pre-wrap break-words bg-[var(--bg-canvas)] p-4 font-mono-tech text-[12px] leading-relaxed text-[var(--text-ink)]">
              {compiledPrompt}
            </pre>
          </section>

          {/* Generated History */}
          {generatedHistory.length > 0 && (
            <section className="atelier-card p-4 space-y-3">
              <p className="font-mono-tech text-[10.5px] uppercase tracking-wider text-[var(--text-faint)]">
                本地生图历史 (IndexedDB · {generatedHistory.length})
              </p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {generatedHistory.map((item) => (
                  <article key={item.id} className="group relative overflow-hidden rounded-xl border border-[var(--border-hair)] bg-[var(--bg-canvas)]">
                    <img src={item.imageDataUrl} alt={item.prompt.slice(0, 30)} className="aspect-[3/4] w-full object-cover" />
                    <div className="flex items-center justify-between gap-2 p-2 text-[11px]">
                      <span className="truncate font-mono-tech text-[var(--text-muted)]">{item.model}</span>
                      <button
                        type="button"
                        onClick={() => removeGeneratedResult(item.id)}
                        className="text-[var(--text-faint)] hover:text-[var(--accent)] cursor-pointer"
                        aria-label="删除生成结果"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function SlotMiniCard({
  label,
  title,
  thumb,
  onBrowse,
  onRoll,
  onClear,
}: {
  label: string;
  title: string;
  thumb?: string;
  onBrowse: () => void;
  onRoll?: () => void;
  onClear?: () => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-[var(--border-hair)] bg-[var(--bg-canvas)] p-2.5">
      {thumb ? (
        <img src={thumb} alt={title} className="h-14 w-12 rounded-lg border border-[var(--border-hair)] bg-[var(--bg-surface)] object-cover" />
      ) : (
        <div className="flex h-14 w-12 items-center justify-center rounded-lg border border-dashed border-[var(--border-strong)] text-[10px] text-[var(--text-faint)]">
          空
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="font-mono-tech text-[10px] uppercase text-[var(--accent)]">{label}</p>
        <p className="truncate text-[12.5px] font-medium text-[var(--text-ink)]">{title}</p>
        <div className="mt-1 flex items-center gap-2.5 text-[11px]">
          <button type="button" onClick={onBrowse} className="text-[var(--accent)] hover:underline cursor-pointer">挑选</button>
          {onRoll && <button type="button" onClick={onRoll} className="text-[var(--text-muted)] cursor-pointer">随机</button>}
          {onClear && <button type="button" onClick={onClear} className="ml-auto text-[var(--text-faint)] hover:text-[var(--accent)] cursor-pointer">移除</button>}
        </div>
      </div>
    </div>
  );
}
