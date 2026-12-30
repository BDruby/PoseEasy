import { useEffect, useState } from 'react';
import {
  Bookmark,
  Box,
  Dices,
  Layers,
  Moon,
  Search,
  ShieldCheck,
  ShieldOff,
  Sparkles,
  Sun,
  Terminal,
  UserRound,
  Shirt,
  IdCard,
  Compass,
  PersonStanding,
} from 'lucide-react';
import type { AppRoute } from '../types';
import { useApp } from '../store/AppContext';

const NAV_ITEMS: { id: AppRoute; label: string; short: string; icon: typeof Compass }[] = [
  { id: 'home', label: '总览', short: '总览', icon: Compass },
  { id: 'characters', label: '角色卡', short: '角色', icon: IdCard },
  { id: 'poses', label: '姿势库', short: '姿势', icon: PersonStanding },
  { id: 'costumes', label: '服装库', short: '服装', icon: Shirt },
  { id: 'portraits', label: '人像库', short: '人像', icon: UserRound },
  { id: 'mannequin', label: '3D 人偶', short: '3D', icon: Box },
  { id: 'studio', label: '合成台', short: '合成', icon: Sparkles },
  { id: 'saved', label: '收藏夹', short: '收藏', icon: Bookmark },
  { id: 'mcp', label: 'MCP', short: 'MCP', icon: Terminal },
];

export function TopNav() {
  const {
    route,
    navigate,
    theme,
    setTheme,
    sfwMode,
    requestToggleSfw,
    rollRandomRecipe,
    recipeCount,
    setDrawerOpen,
    setPaletteOpen,
    favorites,
  } = useApp();

  const [hidden, setHidden] = useState(false);

  // Subtle auto-hide on scroll down (Modern Web Guidance content-first-noise-reduction)
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - window.innerHeight));
      if (Math.abs(y - lastY) < 8) return;
      setHidden(y > lastY && y > 120);
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const cycleTheme = () => {
    if (theme === 'system') setTheme('dark');
    else if (theme === 'dark') setTheme('light');
    else setTheme('system');
  };

  const favTotal =
    favorites.characters.length +
    favorites.poses.length +
    favorites.costumes.length +
    favorites.portraits.length;

  const isDarkActive =
    theme === 'dark' ||
    (theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  return (
    <>
      <header
        className={`top-bar-shell border-b border-[var(--border-hair)] bg-[var(--bg-canvas)]/88 backdrop-blur-md ${
          hidden ? 'is-hidden' : ''
        }`}
      >
        <div className="mx-auto flex h-[58px] max-w-[1560px] items-center gap-3 px-4 md:px-6">
          {/* Brand mark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex shrink-0 items-center gap-2.5 rounded-lg py-1 pr-2 text-left transition-opacity hover:opacity-80 cursor-pointer"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--text-ink)] text-[var(--bg-canvas)] shadow-sm">
              <Layers className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-display text-[21px] tracking-tight text-[var(--text-ink)]">PoseEasy</span>
              <span className="font-mono-tech text-[9px] uppercase tracking-[0.18em] text-[var(--text-faint)]">
                Atelier
              </span>
            </span>
          </button>

          {/* Desktop Primary Nav */}
          <nav
            aria-label="主导航"
            className="hidden lg:flex flex-1 items-center justify-center gap-0.5 overflow-x-auto no-scrollbar"
          >
            {NAV_ITEMS.map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`relative flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]'
                      : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-ink)]'
                  }`}
                >
                  {item.id === 'mannequin' && (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        active ? 'bg-[var(--accent)]' : 'bg-[var(--accent)]'
                      }`}
                    />
                  )}
                  <span>{item.label}</span>
                  {item.id === 'saved' && favTotal > 0 && (
                    <span
                      className={`font-mono-tech text-[10px] ${
                        active ? 'opacity-80' : 'text-[var(--text-faint)]'
                      }`}
                    >
                      {favTotal}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Action Cluster */}
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="全局检索 (⌘K)"
              className="flex h-8.5 items-center gap-2 rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] px-3 text-[12px] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-ink)] cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">检索 7,162+ 资产</span>
              <kbd className="hidden md:inline rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono-tech text-[10px] text-[var(--text-faint)]">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={requestToggleSfw}
              title={sfwMode ? '安全模式已开启，点击解锁 18+ 敏感内容' : '完整模式，点击恢复 SFW 安全模式'}
              className={`flex h-8.5 items-center gap-1 rounded-full border px-2.5 text-[12px] font-medium transition-colors cursor-pointer ${
                sfwMode
                  ? 'border-[var(--ok)]/30 bg-[var(--ok-soft)] text-[var(--ok)]'
                  : 'border-[var(--warn)]/40 bg-[var(--warn-soft)] text-[var(--warn)]'
              }`}
            >
              {sfwMode ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldOff className="h-3.5 w-3.5" />}
              <span className="hidden xl:inline">{sfwMode ? 'SFW' : '完整'}</span>
            </button>

            <button
              type="button"
              onClick={() => rollRandomRecipe('all')}
              title="随机捏人（抽取新配方）"
              aria-label="随机捏人"
              className="flex h-8.5 w-8.5 items-center justify-center rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--accent)] cursor-pointer"
            >
              <Dices className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={cycleTheme}
              title={`切换外观（当前：${theme === 'system' ? '跟随系统' : theme === 'dark' ? '暗房' : '纸面'}）`}
              aria-label="切换主题"
              className="flex h-8.5 w-8.5 items-center justify-center rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-ink)] cursor-pointer"
            >
              {isDarkActive ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex h-8.5 items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 text-[12px] font-semibold text-white shadow-sm transition-colors hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>配方</span>
              <span className="font-mono-tech rounded-full bg-white/22 px-1.5 py-0.2 text-[10px]">
                {recipeCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Nav Bar */}
      <nav
        aria-label="移动端导航"
        className={`lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border-hair)] bg-[var(--bg-canvas)]/92 backdrop-blur-md transition-transform duration-200 ${
          hidden ? 'translate-y-full' : 'translate-y-0'
        }`}
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="grid grid-cols-6 gap-0.5 px-1 py-1.5">
          {(['home', 'characters', 'poses', 'costumes', 'mannequin', 'studio'] as AppRoute[]).map((id) => {
            const item = NAV_ITEMS.find((n) => n.id === id)!;
            const Icon = item.icon;
            const active = route === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigate(id)}
                className={`flex flex-col items-center gap-0.5 rounded-lg py-1 text-[10px] font-medium transition-colors cursor-pointer ${
                  active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.short}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
