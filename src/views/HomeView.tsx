import { useMemo } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  IdCard,
  PersonStanding,
  Shirt,
  Sparkles,
  Terminal,
  UserRound,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { COLOR_SWATCHES, guessSwatchHex } from '../lib/constants';
import { SplitCompare } from '../components/SplitCompare';

export function HomeView() {
  const {
    catalog,
    loading,
    navigate,
    openLightbox,
    setCharacter,
    setJumpFilter,
  } = useApp();

  const spotlightPose = useMemo(
    () =>
      catalog.poses.find((p) => !p.nsfw && p.poseNo === 'P001' && p.angle === '正面') ||
      catalog.poses.find((p) => !p.nsfw) ||
      null,
    [catalog.poses],
  );

  const featuredChars = useMemo(() => {
    const preferredIds = ['char_057', 'char_101', 'char_039', 'char_201', 'char_006', 'char_093', 'char_002', 'char_231'];
    const picked = preferredIds
      .map((id) => catalog.characters.find((c) => c.id === id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
    return picked.length >= 4 ? picked : catalog.characters.slice(0, 8);
  }, [catalog.characters]);

  const sampleCostumes = useMemo(
    () => catalog.costumes.filter((c) => c.source === 'gia-real' && !c.nsfw).slice(0, 4),
    [catalog.costumes],
  );

  const samplePortraits = useMemo(
    () => catalog.hairstyles.slice(0, 4).map((h) => h.sample),
    [catalog.hairstyles],
  );

  const samplePoses = useMemo(
    () => catalog.poseGroups.filter((g) => !g.nsfw).slice(0, 4).map((g) => g.defaultPose),
    [catalog.poseGroups],
  );

  const totalCount =
    catalog.loadedCounts.characters +
    catalog.loadedCounts.poses +
    catalog.loadedCounts.costumes +
    catalog.loadedCounts.portraits;

  return (
    <div className="mx-auto max-w-[1440px] px-4 md:px-6 pb-24 lg:pb-16">
      {/* Editorial Asymmetric Hero */}
      <section className="grid gap-10 py-10 md:py-14 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)] lg:items-center reveal-up">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] px-3 py-1 font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[var(--accent)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            POSE & CHARACTER ATELIER · V1
          </div>

          <h1 className="font-display text-[clamp(2.35rem,4.6vw,4.05rem)] leading-[1.08] tracking-[-0.02em] text-[var(--text-ink)]">
            告别死磕提示词，<br />
            用<span className="text-[var(--accent)]">真实参考</span>创作每一帧。
          </h1>

          <p className="max-w-[54ch] text-[15.5px] leading-relaxed text-[var(--text-muted)]">
            聚合 <strong className="text-[var(--text-ink)] font-semibold">{totalCount > 0 ? totalCount.toLocaleString() : '7,162'}</strong> 条角色卡、素体白模与 Depth 深度图、中外穿搭与 CC0 人像参考，并原生融合
            <strong className="text-[var(--text-ink)] font-semibold"> 3D 可调人偶工坊</strong>、
            <strong className="text-[var(--text-ink)] font-semibold">可视化拼板合成台</strong>与
            <strong className="text-[var(--text-ink)] font-semibold">实时 Remote MCP</strong>。
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => navigate('characters')}
              className="flex h-11 items-center gap-2 rounded-full bg-[var(--text-ink)] px-6 text-[13.5px] font-semibold text-[var(--bg-canvas)] shadow-sm transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              探索参考图库
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('mannequin')}
              className="flex h-11 items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 text-[13.5px] font-medium text-[var(--text-ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
            >
              <Box className="h-4 w-4 text-[var(--depth)]" />
              打开 3D 人偶工坊
            </button>
            <button
              type="button"
              onClick={() => navigate('mcp')}
              className="flex h-11 items-center gap-1.5 px-3 text-[13px] font-medium text-[var(--text-muted)] hover:text-[var(--text-ink)] cursor-pointer"
            >
              <Terminal className="h-4 w-4" />
              直连 MCP 接口
            </button>
          </div>

          {/* Crisp Single-Line Metrics Bar (no duplicate card clutter) */}
          <div className="flex flex-wrap items-baseline gap-x-8 gap-y-3 border-t border-[var(--border-hair)] pt-5">
            <div>
              <span className="font-display text-[32px] leading-none text-[var(--text-ink)]">
                {catalog.loadedCounts.characters || 1000}
              </span>
              <span className="ml-2 text-[12px] text-[var(--text-muted)]">原创角色卡</span>
            </div>
            <div>
              <span className="font-display text-[32px] leading-none text-[var(--text-ink)]">
                {catalog.loadedCounts.poses || 1439}
              </span>
              <span className="ml-2 text-[12px] text-[var(--text-muted)]">白模 / Depth 姿势</span>
            </div>
            <div>
              <span className="font-display text-[32px] leading-none text-[var(--text-ink)]">
                {catalog.loadedCounts.costumes || 3224}
              </span>
              <span className="ml-2 text-[12px] text-[var(--text-muted)]">现实 / 动漫服装</span>
            </div>
            <div>
              <span className="font-display text-[32px] leading-none text-[var(--text-ink)]">
                {catalog.loadedCounts.portraits || 1499}
              </span>
              <span className="ml-2 text-[12px] text-[var(--text-muted)]">CC0 人像发型</span>
            </div>
          </div>
        </div>

        {/* Interactive Split-Curtain Showcase Card */}
        <div className="relative mx-auto w-full max-w-[440px]">
          <div className="atelier-card overflow-hidden p-3">
            <div className="mb-2.5 flex items-center justify-between px-1">
              <span className="font-mono-tech text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
                拖动滑块 · 实时对比白模 & 深度图
              </span>
              <span className="font-mono-tech rounded-full bg-[var(--depth-soft)] px-2 py-0.5 text-[10px] text-[var(--depth)]">
                {spotlightPose?.poseNo || 'P001'}
              </span>
            </div>
            <div className="aspect-[3/4] w-full overflow-hidden rounded-xl border border-[var(--border-hair)] bg-[var(--bg-subtle)]">
              {spotlightPose ? (
                <SplitCompare
                  whiteSrc={spotlightPose.fullUrl}
                  depthSrc={spotlightPose.depthFullUrl}
                  alt={spotlightPose.name}
                  className="h-full w-full"
                  eager
                  onImageClick={() => openLightbox({ type: 'pose', item: spotlightPose })}
                />
              ) : (
                <div className="flex h-full items-center justify-center text-[13px] text-[var(--text-faint)]">
                  {loading ? '正在同步高清参考索引…' : '暂无预览'}
                </div>
              )}
            </div>
            <div className="mt-3 flex items-center justify-between px-1">
              <div>
                <p className="text-[13px] font-semibold text-[var(--text-ink)]">
                  {spotlightPose ? spotlightPose.name : '后仰坐・单膝立起'}
                </p>
                <p className="text-[11.5px] text-[var(--text-muted)]">
                  支持鼠标横向扫过卡片瞬切 5 视角 · 3D 实时导出
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('poses')}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-hair)] text-[var(--text-ink)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                aria-label="进入姿势库"
              >
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Original Character Sheets Rail */}
      <section className="mt-8 space-y-4">
        <div className="flex items-end justify-between gap-4 border-b border-[var(--border-hair)] pb-3">
          <div>
            <p className="font-mono-tech text-[10.5px] uppercase tracking-[0.16em] text-[var(--accent)]">
              CURATED SHEETS
            </p>
            <h2 className="mt-1 font-display text-[32px] leading-none text-[var(--text-ink)]">
              精选原创角色设定卡
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('characters')}
            className="flex items-center gap-1 text-[13px] font-medium text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer"
          >
            浏览全部 1,000 张 <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featuredChars.slice(0, 8).map((c) => (
            <article key={c.id} className="atelier-card group flex flex-col overflow-hidden">
              <button
                type="button"
                onClick={() => openLightbox({ type: 'character', item: c })}
                className="relative aspect-[3/2] w-full overflow-hidden bg-[var(--bg-subtle)] cursor-zoom-in"
              >
                <img
                  src={c.thumbUrl}
                  alt={`${c.name} · ${c.title}`}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute left-2.5 top-2.5 rounded-full bg-[var(--bg-surface)]/90 px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-ink)] backdrop-blur-sm">
                  {c.category}
                </span>
              </button>
              <div className="flex flex-1 flex-col justify-between gap-2 p-3.5">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-[14px] font-semibold text-[var(--text-ink)]">{c.name}</h3>
                    <span className="font-mono-tech text-[10.5px] text-[var(--text-faint)]">{c.id}</span>
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-[12px] text-[var(--text-muted)]">{c.title}</p>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center -space-x-1">
                    {c.palette.slice(0, 5).map((sw) => (
                      <span
                        key={sw}
                        title={sw}
                        className="h-3.5 w-3.5 rounded-full border border-[var(--bg-surface)] shadow-xs"
                        style={{ backgroundColor: guessSwatchHex(sw) }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setCharacter(c)}
                    className="rounded-full px-2.5 py-1 text-[11px] font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)] cursor-pointer"
                  >
                    + 加入配方
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Four Reference Portals Bento */}
      <section className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[
          {
            route: 'characters' as const,
            icon: IdCard,
            title: '原创角色卡',
            count: '1,000 张',
            desc: '正/侧/背三视图 + 隐形人台拆解 + 5 色色卡',
            thumbs: featuredChars.slice(0, 2).map((c) => c.thumbUrl),
            aspect: 'aspect-[3/2]',
          },
          {
            route: 'poses' as const,
            icon: PersonStanding,
            title: '动作姿势库',
            count: '1,439 组',
            desc: '白模 / Depth 实时滑块对比 + 悬浮 5 视角扫帧',
            thumbs: samplePoses.slice(0, 2).map((p) => p.thumbUrl),
            aspect: 'aspect-[3/4]',
          },
          {
            route: 'costumes' as const,
            icon: Shirt,
            title: '服装穿搭库',
            count: '3,224 套',
            desc: '写实 · 中国历代 · ギア动漫 · CharaDB 二次元',
            thumbs: sampleCostumes.slice(0, 2).map((c) => c.thumbUrl),
            aspect: 'aspect-[3/4]',
          },
          {
            route: 'portraits' as const,
            icon: UserRound,
            title: '人像颜值库',
            count: '1,499 位',
            desc: 'CC0 1.0 协议 · 51 款发型智能分组去重',
            thumbs: samplePortraits.slice(0, 2).map((p) => p.thumbUrl),
            aspect: 'aspect-[3/4]',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.route}
              type="button"
              onClick={() => navigate(card.route)}
              className="atelier-card group flex flex-col overflow-hidden p-4 text-left cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--text-ink)] group-hover:bg-[var(--accent)] group-hover:text-white transition-colors">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="font-mono-tech text-[11px] text-[var(--text-faint)]">{card.count}</span>
              </div>
              <h3 className="mt-3 font-display text-[25px] leading-tight text-[var(--text-ink)]">
                {card.title}
              </h3>
              <p className="mt-1 text-[12px] leading-relaxed text-[var(--text-muted)]">{card.desc}</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {card.thumbs.map((src, i) => (
                  <div
                    key={i}
                    className={`${card.aspect} overflow-hidden rounded-lg border border-[var(--border-hair)] bg-[var(--bg-canvas)]`}
                  >
                    <img
                      src={src}
                      alt=""
                      loading="lazy"
                      className={`h-full w-full ${card.route === 'poses' ? 'object-contain bg-white' : 'object-cover'}`}
                    />
                  </div>
                ))}
              </div>
            </button>
          );
        })}
      </section>

      {/* Outfit Color Mood Quick Jump */}
      <section className="mt-12 rounded-2xl border border-[var(--border-hair)] bg-[var(--bg-surface)] p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono-tech text-[10.5px] uppercase tracking-[0.16em] text-[var(--accent)]">
              COLOR MOOD FILTER
            </p>
            <h2 className="mt-1 font-display text-[26px] text-[var(--text-ink)]">
              按色调灵感直达穿搭
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {COLOR_SWATCHES.slice(0, 9).map((sw) => (
              <button
                key={sw.key}
                type="button"
                onClick={() => {
                  setJumpFilter({ costumeColor: sw.key });
                  navigate('costumes');
                }}
                className="flex items-center gap-2 rounded-full border border-[var(--border-hair)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-ink)] hover:border-[var(--accent)] transition-colors cursor-pointer"
              >
                <span
                  className="h-3.5 w-3.5 rounded-full border border-black/15"
                  style={{ backgroundColor: sw.hex }}
                />
                {sw.label.split(' / ')[0]}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow Upgrade Strip */}
      <section className="mt-10 grid gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => navigate('mannequin')}
          className="atelier-card flex flex-col gap-2 p-5 text-left cursor-pointer"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--depth-soft)] text-[var(--depth)]">
            <Box className="h-4.5 w-4.5" />
          </span>
          <h3 className="mt-1 font-semibold text-[15px] text-[var(--text-ink)]">3D 可调素体人偶</h3>
          <p className="text-[12.5px] leading-relaxed text-[var(--text-muted)]">
            浏览器原生 Three.js 骨骼人偶，实时切换白模 / Depth / 法线 / OpenPose 并一键拍入配方槽。
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('studio')}
          className="atelier-card flex flex-col gap-2 p-5 text-left cursor-pointer"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <Sparkles className="h-4.5 w-4.5" />
          </span>
          <h3 className="mt-1 font-semibold text-[15px] text-[var(--text-ink)]">五套拼板 & 四格式 Prompt</h3>
          <p className="text-[12.5px] leading-relaxed text-[var(--text-muted)]">
            实时生成三联 / 杂志 / 电影 / ControlNet 四格参考板，同步输出中文、英文、Danbooru Tags 与 JSON。
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('mcp')}
          className="atelier-card flex flex-col gap-2 p-5 text-left cursor-pointer"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--text-ink)]">
            <Terminal className="h-4.5 w-4.5" />
          </span>
          <h3 className="mt-1 font-semibold text-[15px] text-[var(--text-ink)]">在线 Remote MCP 调试台</h3>
          <p className="text-[12.5px] leading-relaxed text-[var(--text-muted)]">
            网页内直接实测调用公开 MCP 接口并查看返回预览图，复制配置即可接入 Codex / Claude / Cursor。
          </p>
        </button>
      </section>

      {/* Respectful Attribution Footer */}
      <footer className="mt-14 border-t border-[var(--border-hair)] pt-6 text-[12px] text-[var(--text-muted)]">
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-[var(--text-ink)]">
            <span>PoseEasy Atelier · 参考数据来源与合规使用声明</span>
            <span className="font-mono-tech text-[11px] text-[var(--text-faint)] group-open:hidden">展开详情 +</span>
            <span className="font-mono-tech text-[11px] text-[var(--text-faint)] hidden group-open:inline">收起 −</span>
          </summary>
          <div className="mt-3 space-y-2 leading-relaxed text-[var(--text-muted)]">
            <p>
              本工坊通过公开只读接口与外链实时索引参考资产（不重新分发原始图包），致谢原作者：
              <strong className="text-[var(--text-ink)]"> ギア (@giaaibusi)</strong>（素体白模 / Depth 姿势 / 写实与动漫服装 / CC0 人像）、
              <strong className="text-[var(--text-ink)]"> たき AI (@taki_auto · CharaDB)</strong>（二次元服装元数据）、
              <strong className="text-[var(--text-ink)]"> Shisei (wquguru)</strong>（中国历代服装 CC0），以及
              <strong className="text-[var(--text-ink)]"> Anhao (@anhao_ai · ai-pose-gallery-zh)</strong>（中文索引、1,000 张原创角色卡与公开 Remote MCP 接口）。
            </p>
            <p>
              所有素材仅供个人学习、人体动态研究与合法艺术创作使用；默认开启 SFW 安全模式，未满 18 周岁请勿解锁。严禁用于未经授权的真人换脸、色情或违法用途。
            </p>
          </div>
        </details>
      </footer>
    </div>
  );
}
