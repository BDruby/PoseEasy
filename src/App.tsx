import { Toaster } from 'sonner';
import { AppProvider, useApp } from './store/AppContext';
import { TopNav } from './components/TopNav';
import { LightboxModal } from './components/LightboxModal';
import { CommandPalette } from './components/CommandPalette';
import { RecipeDrawer } from './components/RecipeDrawer';
import { SfwDialog } from './components/SfwDialog';
import { HomeView } from './views/HomeView';
import { CharactersView } from './views/CharactersView';
import { PosesView } from './views/PosesView';
import { CostumesView } from './views/CostumesView';
import { PortraitsView } from './views/PortraitsView';
import { Mannequin3DView } from './views/Mannequin3DView';
import { StudioView } from './views/StudioView';
import { SavedView } from './views/SavedView';
import { McpView } from './views/McpView';

function Shell() {
  const { route, catalog } = useApp();

  return (
    <>
      <TopNav />
      {catalog.errors.length > 0 && (
        <div className="mx-auto mt-3 max-w-[1440px] px-4 md:px-6">
          <div className="rounded-xl border border-[var(--warn)]/35 bg-[var(--warn-soft)] px-4 py-2 text-[12px] text-[var(--warn)]">
            部分远端索引加载失败：{catalog.errors.join('；')}。可稍后刷新页面重试。
          </div>
        </div>
      )}
      <main className="flex-1">
        {route === 'home' && <HomeView />}
        {route === 'characters' && <CharactersView />}
        {route === 'poses' && <PosesView />}
        {route === 'costumes' && <CostumesView />}
        {route === 'portraits' && <PortraitsView />}
        {route === 'mannequin' && <Mannequin3DView />}
        {route === 'studio' && <StudioView />}
        {route === 'saved' && <SavedView />}
        {route === 'mcp' && <McpView />}
      </main>
      <LightboxModal />
      <CommandPalette />
      <RecipeDrawer />
      <SfwDialog />
      <Toaster position="bottom-right" richColors closeButton />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
