import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import type {
  ApiConfigMap,
  ApiProvider,
  AppRoute,
  CharacterCard,
  CostumeItem,
  CustomPoseSnapshot,
  ExtraRef,
  FavoritesState,
  GalleryCatalog,
  GeneratedResult,
  LightboxTarget,
  PortraitItem,
  PoseItem,
  PoseRenderMode,
  RecipeMode,
  RecipeState,
  SavedRecipe,
  ThemeMode,
} from '../types';
import { loadGalleryCatalog } from '../lib/dataLoader';
import {
  decodeRecipeHash,
  deleteGeneratedResult,
  encodeRecipeHash,
  loadActiveRecipeIds,
  loadApiConfigs,
  loadFavorites,
  loadGeneratedHistory,
  loadSavedRecipes,
  loadTheme,
  putGeneratedResult,
  saveActiveRecipeIds,
  saveApiConfigs,
  saveFavorites,
  saveRecipes,
  saveTheme,
} from '../lib/storage';

const EMPTY_CATALOG: GalleryCatalog = {
  characters: [],
  poses: [],
  poseGroups: [],
  costumes: [],
  portraits: [],
  hairstyles: [],
  loadedCounts: { characters: 0, poses: 0, costumes: 0, portraits: 0 },
  errors: [],
};

const INITIAL_RECIPE: RecipeState = {
  mode: 'free',
  character: null,
  characterCostumeOverride: null,
  portrait: null,
  costume: null,
  pose: null,
  poseUseDepth: false,
  customPose: null,
  extras: [],
  stylePreset: 'photo-editorial',
  lighting: 'auto',
  lens: '85mm',
  aspectRatio: '3:4',
  antiGridLock: true,
  customNotes: '',
};

interface AppContextValue {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  theme: ThemeMode;
  setTheme: (t: ThemeMode) => void;
  sfwMode: boolean;
  requestToggleSfw: () => void;
  confirmUnlockNsfw: () => void;
  sfwDialogOpen: boolean;
  setSfwDialogOpen: (open: boolean) => void;
  catalog: GalleryCatalog;
  loading: boolean;
  poseRenderMode: PoseRenderMode;
  setPoseRenderMode: (m: PoseRenderMode) => void;
  recipe: RecipeState;
  recipeCount: number;
  setRecipeMode: (mode: RecipeMode) => void;
  setCharacter: (c: CharacterCard | null) => void;
  setCostumeOverride: (c: CostumeItem | null) => void;
  setPortrait: (p: PortraitItem | null) => void;
  setCostume: (c: CostumeItem | null) => void;
  setPose: (p: PoseItem | null, useDepth?: boolean) => void;
  togglePoseDepth: () => void;
  setCustomPose: (snap: CustomPoseSnapshot | null) => void;
  addExtraRef: (extra: ExtraRef) => void;
  removeExtraRef: (id: string) => void;
  updateRecipeField: <K extends keyof RecipeState>(key: K, val: RecipeState[K]) => void;
  clearRecipe: () => void;
  rollRandomRecipe: (target?: 'all' | 'character' | 'portrait' | 'costume' | 'pose') => void;
  getShareUrl: () => string;
  favorites: FavoritesState;
  toggleFavorite: (kind: keyof FavoritesState, id: string, label?: string) => void;
  isFavorite: (kind: keyof FavoritesState, id: string) => boolean;
  savedRecipes: SavedRecipe[];
  saveCurrentRecipe: (name: string) => void;
  loadSavedRecipe: (r: SavedRecipe) => void;
  deleteSavedRecipe: (id: string) => void;
  lightbox: LightboxTarget | null;
  openLightbox: (target: LightboxTarget, list?: LightboxTarget[]) => void;
  closeLightbox: () => void;
  stepLightbox: (delta: -1 | 1) => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  apiConfigs: ApiConfigMap;
  updateApiConfig: (provider: ApiProvider, patch: Partial<ApiConfigMap[ApiProvider]>) => void;
  generatedHistory: GeneratedResult[];
  addGeneratedResult: (res: GeneratedResult) => Promise<void>;
  removeGeneratedResult: (id: string) => Promise<void>;
  jumpFilter: { costumeColor?: string; portraitHairstyle?: string; characterCategory?: string } | null;
  setJumpFilter: (f: { costumeColor?: string; portraitHairstyle?: string; characterCategory?: string } | null) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function pickRandom<T>(arr: T[]): T | null {
  if (!arr.length) return null;
  return arr[Math.floor(Math.random() * arr.length)];
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<AppRoute>('home');
  const [theme, setThemeState] = useState<ThemeMode>(() => loadTheme());
  const [sfwMode, setSfwMode] = useState(true);
  const [sfwDialogOpen, setSfwDialogOpen] = useState(false);
  const [catalog, setCatalog] = useState<GalleryCatalog>(EMPTY_CATALOG);
  const [loading, setLoading] = useState(true);
  const [poseRenderMode, setPoseRenderMode] = useState<PoseRenderMode>('compare');
  const [recipe, setRecipe] = useState<RecipeState>(INITIAL_RECIPE);
  const [favorites, setFavorites] = useState<FavoritesState>(() => loadFavorites());
  const [savedRecipes, setSavedRecipes] = useState<SavedRecipe[]>(() => loadSavedRecipes());
  const [lightbox, setLightbox] = useState<LightboxTarget | null>(null);
  const lightboxListRef = useRef<LightboxTarget[]>([]);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [apiConfigs, setApiConfigs] = useState<ApiConfigMap>(() => loadApiConfigs());
  const [generatedHistory, setGeneratedHistory] = useState<GeneratedResult[]>([]);
  const [jumpFilter, setJumpFilter] = useState<{
    costumeColor?: string;
    portraitHairstyle?: string;
    characterCategory?: string;
  } | null>(null);
  const hydratedRef = useRef(false);

  const setTheme = useCallback((t: ThemeMode) => {
    setThemeState(t);
    saveTheme(t);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    const apply = () => {
      setRoute(next);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (doc.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      doc.startViewTransition(apply);
    } else {
      apply();
    }
  }, []);

  // Load catalog + IndexedDB history
  useEffect(() => {
    let active = true;
    loadGeneratedHistory().then((h) => {
      if (active) setGeneratedHistory(h);
    });
    loadGalleryCatalog((partial) => {
      if (active) setCatalog(partial);
    })
      .then((full) => {
        if (active) {
          setCatalog(full);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Hydrate initial recipe progressively from URL hash, localStorage, or tasteful default showcase trio
  const hydratedSlotsRef = useRef({ hash: false, char: false, portrait: false, costume: false, pose: false });
  useEffect(() => {
    const hashPayload = decodeRecipeHash(window.location.hash);
    if (hashPayload && !hydratedSlotsRef.current.hash) {
      if (!catalog.characters.length || !catalog.poses.length || !catalog.costumes.length || !catalog.portraits.length) return;
      hydratedSlotsRef.current = { hash: true, char: true, portrait: true, costume: true, pose: true };
      hydratedRef.current = true;
      const ch = hashPayload.ch ? catalog.characters.find((x) => x.id === hashPayload.ch) ?? null : null;
      const co = hashPayload.co ? catalog.costumes.find((x) => x.id === hashPayload.co) ?? null : null;
      const po = hashPayload.po ? catalog.portraits.find((x) => x.id === hashPayload.po) ?? null : null;
      const cs = hashPayload.cs ? catalog.costumes.find((x) => x.id === hashPayload.cs) ?? null : null;
      const ps = hashPayload.ps ? catalog.poses.find((x) => x.id === hashPayload.ps) ?? null : null;
      setRecipe((prev) => ({
        ...prev,
        mode: hashPayload.m === 'c' ? 'character' : 'free',
        character: ch,
        characterCostumeOverride: co,
        portrait: po,
        costume: cs,
        pose: ps,
        poseUseDepth: Boolean(hashPayload.d),
        stylePreset: hashPayload.st || prev.stylePreset,
        lighting: hashPayload.lg || prev.lighting,
        lens: hashPayload.ln || prev.lens,
        aspectRatio: hashPayload.ar || prev.aspectRatio,
      }));
      toast.success('已从分享链接载入角色配方');
      setRoute('studio');
      return;
    }

    const stored = loadActiveRecipeIds();
    const patch: Partial<RecipeState> = {};
    if (!hydratedSlotsRef.current.char && catalog.characters.length > 0) {
      const sid = stored && typeof stored.characterId === 'string' ? stored.characterId : 'char_057';
      patch.character = catalog.characters.find((x) => x.id === sid) || catalog.characters[0] || null;
      hydratedSlotsRef.current.char = true;
    }
    if (!hydratedSlotsRef.current.portrait && catalog.portraits.length > 0) {
      const sid = stored && typeof stored.portraitId === 'string' ? stored.portraitId : '';
      patch.portrait = (sid ? catalog.portraits.find((x) => x.id === sid) : catalog.portraits.find((p) => p.rank === 1)) || catalog.portraits[0] || null;
      hydratedSlotsRef.current.portrait = true;
    }
    if (!hydratedSlotsRef.current.costume && catalog.costumes.length > 0) {
      const sid = stored && typeof stored.costumeId === 'string' ? stored.costumeId : '';
      patch.costume = (sid ? catalog.costumes.find((x) => x.id === sid) : catalog.costumes.find((c) => c.source === 'gia-real' && !c.nsfw)) || catalog.costumes[0] || null;
      hydratedSlotsRef.current.costume = true;
    }
    if (!hydratedSlotsRef.current.pose && catalog.poses.length > 0) {
      const sid = stored && typeof stored.poseId === 'string' ? stored.poseId : '';
      patch.pose = (sid ? catalog.poses.find((x) => x.id === sid) : catalog.poses.find((p) => !p.nsfw && p.poseNo === 'P001' && p.angle === '正面')) || catalog.poses.find((p) => !p.nsfw) || null;
      hydratedSlotsRef.current.pose = true;
    }
    if (Object.keys(patch).length > 0) {
      if (stored && !hydratedRef.current) {
        patch.mode = stored.mode === 'character' ? 'character' : 'free';
        patch.poseUseDepth = Boolean(stored.poseUseDepth);
      }
      if (hydratedSlotsRef.current.portrait && hydratedSlotsRef.current.costume && hydratedSlotsRef.current.pose) {
        hydratedRef.current = true;
      }
      setRecipe((prev) => ({
        ...prev,
        ...patch,
        character: prev.character ?? patch.character ?? null,
        portrait: prev.portrait ?? patch.portrait ?? null,
        costume: prev.costume ?? patch.costume ?? null,
        pose: prev.customPose ? prev.pose : (prev.pose ?? patch.pose ?? null),
      }));
    }
  }, [catalog]);

  // Persist active recipe IDs
  useEffect(() => {
    if (!hydratedRef.current) return;
    saveActiveRecipeIds({
      mode: recipe.mode,
      characterId: recipe.character?.id,
      costumeOverrideId: recipe.characterCostumeOverride?.id,
      portraitId: recipe.portrait?.id,
      costumeId: recipe.costume?.id,
      poseId: recipe.pose?.id,
      poseUseDepth: recipe.poseUseDepth,
    });
  }, [recipe.mode, recipe.character, recipe.characterCostumeOverride, recipe.portrait, recipe.costume, recipe.pose, recipe.poseUseDepth]);

  // Global Cmd/Ctrl+K shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const requestToggleSfw = useCallback(() => {
    if (sfwMode) {
      setSfwDialogOpen(true);
    } else {
      setSfwMode(true);
      toast.success('已重新开启 SFW 安全模式');
    }
  }, [sfwMode]);

  const confirmUnlockNsfw = useCallback(() => {
    setSfwMode(false);
    setSfwDialogOpen(false);
    toast.warning('已解锁完整参考图库（请合规学习使用）');
  }, []);

  const setRecipeMode = useCallback((mode: RecipeMode) => {
    setRecipe((prev) => ({ ...prev, mode }));
  }, []);

  const setCharacter = useCallback((c: CharacterCard | null) => {
    setRecipe((prev) => ({ ...prev, character: c, mode: c ? 'character' : prev.mode }));
    if (c) toast.success(`已加入角色卡：${c.name}`);
  }, []);

  const setCostumeOverride = useCallback((c: CostumeItem | null) => {
    setRecipe((prev) => ({ ...prev, characterCostumeOverride: c }));
    if (c) toast.success(`已设为角色叠加换装：${c.title.slice(0, 18)}`);
  }, []);

  const setPortrait = useCallback((p: PortraitItem | null) => {
    setRecipe((prev) => ({ ...prev, portrait: p, mode: p ? 'free' : prev.mode }));
    if (p) toast.success(`已加入人像参考：${p.hairstyle}`);
  }, []);

  const setCostume = useCallback((c: CostumeItem | null) => {
    setRecipe((prev) => ({ ...prev, costume: c, mode: c ? 'free' : prev.mode }));
    if (c) toast.success(`已加入服装参考：${c.title.slice(0, 18)}`);
  }, []);

  const setPose = useCallback((p: PoseItem | null, useDepth?: boolean) => {
    setRecipe((prev) => ({
      ...prev,
      pose: p,
      customPose: p ? null : prev.customPose,
      poseUseDepth: useDepth !== undefined ? useDepth : prev.poseUseDepth,
    }));
    if (p) toast.success(`已加入姿势：${p.name}（${p.angle}）`);
  }, []);

  const togglePoseDepth = useCallback(() => {
    setRecipe((prev) => ({ ...prev, poseUseDepth: !prev.poseUseDepth }));
  }, []);

  const setCustomPose = useCallback((snap: CustomPoseSnapshot | null) => {
    setRecipe((prev) => ({ ...prev, customPose: snap }));
    if (snap) toast.success(`已将 3D 人偶快照存入配方槽`);
  }, []);

  const addExtraRef = useCallback((extra: ExtraRef) => {
    setRecipe((prev) => ({ ...prev, extras: [...prev.extras, extra] }));
    toast.success(`已添加附加参考图：${extra.label}`);
  }, []);

  const removeExtraRef = useCallback((id: string) => {
    setRecipe((prev) => ({ ...prev, extras: prev.extras.filter((e) => e.id !== id) }));
  }, []);

  const updateRecipeField = useCallback(<K extends keyof RecipeState>(key: K, val: RecipeState[K]) => {
    setRecipe((prev) => ({ ...prev, [key]: val }));
  }, []);

  const clearRecipe = useCallback(() => {
    setRecipe((prev) => ({
      ...INITIAL_RECIPE,
      mode: prev.mode,
      stylePreset: prev.stylePreset,
      lighting: prev.lighting,
      lens: prev.lens,
      aspectRatio: prev.aspectRatio,
    }));
    toast.info('已清空当前配方槽');
  }, []);

  const rollRandomRecipe = useCallback(
    (target: 'all' | 'character' | 'portrait' | 'costume' | 'pose' = 'all') => {
      const safePoses = sfwMode ? catalog.poses.filter((p) => !p.nsfw) : catalog.poses;
      const safeCostumes = sfwMode ? catalog.costumes.filter((c) => !c.nsfw) : catalog.costumes;
      setRecipe((prev) => {
        const next = { ...prev };
        if (target === 'all') {
          if (prev.mode === 'character') {
            next.character = pickRandom(catalog.characters);
            next.pose = pickRandom(safePoses);
            next.customPose = null;
          } else {
            next.portrait = pickRandom(catalog.portraits);
            next.costume = pickRandom(safeCostumes);
            next.pose = pickRandom(safePoses);
            next.customPose = null;
          }
        } else if (target === 'character') {
          next.character = pickRandom(catalog.characters);
        } else if (target === 'portrait') {
          next.portrait = pickRandom(catalog.portraits);
        } else if (target === 'costume') {
          if (prev.mode === 'character') next.characterCostumeOverride = pickRandom(safeCostumes);
          else next.costume = pickRandom(safeCostumes);
        } else if (target === 'pose') {
          next.pose = pickRandom(safePoses);
          next.customPose = null;
        }
        return next;
      });
      toast.success(target === 'all' ? '已随机抽签新角色配方' : '已切换同槽位随机参考');
    },
    [catalog, sfwMode],
  );

  const getShareUrl = useCallback(() => {
    const hash = encodeRecipeHash({
      m: recipe.mode === 'character' ? 'c' : 'f',
      ch: recipe.character?.id,
      co: recipe.characterCostumeOverride?.id,
      po: recipe.portrait?.id,
      cs: recipe.costume?.id,
      ps: recipe.pose?.id,
      d: recipe.poseUseDepth,
      st: recipe.stylePreset,
      lg: recipe.lighting,
      ln: recipe.lens,
      ar: recipe.aspectRatio,
    });
    return `${window.location.origin}${window.location.pathname}${hash}`;
  }, [recipe]);

  const toggleFavorite = useCallback((kind: keyof FavoritesState, id: string, label?: string) => {
    setFavorites((prev) => {
      const has = prev[kind].includes(id);
      const nextList = has ? prev[kind].filter((x) => x !== id) : [id, ...prev[kind]];
      const next = { ...prev, [kind]: nextList };
      saveFavorites(next);
      toast.success(has ? '已取消收藏' : `已收藏${label ? `：${label.slice(0, 14)}` : ''}`);
      return next;
    });
  }, []);

  const isFavorite = useCallback(
    (kind: keyof FavoritesState, id: string) => favorites[kind].includes(id),
    [favorites],
  );

  const saveCurrentRecipe = useCallback(
    (name: string) => {
      const previewUrls: string[] = [];
      if (recipe.mode === 'character') {
        if (recipe.character) previewUrls.push(recipe.character.thumbUrl);
        if (recipe.characterCostumeOverride) previewUrls.push(recipe.characterCostumeOverride.thumbUrl);
      } else {
        if (recipe.portrait) previewUrls.push(recipe.portrait.thumbUrl);
        if (recipe.costume) previewUrls.push(recipe.costume.thumbUrl);
      }
      if (recipe.customPose) previewUrls.push(recipe.customPose.dataUrl);
      else if (recipe.pose) previewUrls.push(recipe.poseUseDepth ? recipe.pose.depthThumbUrl : recipe.pose.thumbUrl);

      const entry: SavedRecipe = {
        id: `rcp_${Date.now()}`,
        name: name.trim() || `未命名方案 ${savedRecipes.length + 1}`,
        createdAt: Date.now(),
        mode: recipe.mode,
        characterId: recipe.character?.id,
        costumeOverrideId: recipe.characterCostumeOverride?.id,
        portraitId: recipe.portrait?.id,
        costumeId: recipe.costume?.id,
        poseId: recipe.pose?.id,
        poseUseDepth: recipe.poseUseDepth,
        stylePreset: recipe.stylePreset,
        lighting: recipe.lighting,
        lens: recipe.lens,
        aspectRatio: recipe.aspectRatio,
        antiGridLock: recipe.antiGridLock,
        customNotes: recipe.customNotes,
        previewUrls,
      };
      const next = [entry, ...savedRecipes];
      setSavedRecipes(next);
      saveRecipes(next);
      toast.success(`已保存配方「${entry.name}」`);
    },
    [recipe, savedRecipes],
  );

  const loadSavedRecipe = useCallback(
    (r: SavedRecipe) => {
      setRecipe((prev) => ({
        ...prev,
        mode: r.mode,
        character: r.characterId ? catalog.characters.find((x) => x.id === r.characterId) ?? null : prev.character,
        characterCostumeOverride: r.costumeOverrideId ? catalog.costumes.find((x) => x.id === r.costumeOverrideId) ?? null : null,
        portrait: r.portraitId ? catalog.portraits.find((x) => x.id === r.portraitId) ?? null : prev.portrait,
        costume: r.costumeId ? catalog.costumes.find((x) => x.id === r.costumeId) ?? null : prev.costume,
        pose: r.poseId ? catalog.poses.find((x) => x.id === r.poseId) ?? null : null,
        customPose: null,
        poseUseDepth: r.poseUseDepth,
        stylePreset: r.stylePreset,
        lighting: r.lighting,
        lens: r.lens,
        aspectRatio: r.aspectRatio,
        antiGridLock: r.antiGridLock,
        customNotes: r.customNotes,
      }));
      navigate('studio');
      toast.success(`已载入配方「${r.name}」`);
    },
    [catalog, navigate],
  );

  const deleteSavedRecipe = useCallback((id: string) => {
    setSavedRecipes((prev) => {
      const next = prev.filter((x) => x.id !== id);
      saveRecipes(next);
      return next;
    });
    toast.info('已删除配方');
  }, []);

  const openLightbox = useCallback((target: LightboxTarget, list?: LightboxTarget[]) => {
    if (list && list.length > 0) lightboxListRef.current = list;
    else lightboxListRef.current = [target];
    setLightbox(target);
  }, []);

  const closeLightbox = useCallback(() => setLightbox(null), []);

  const stepLightbox = useCallback(
    (delta: -1 | 1) => {
      if (!lightbox) return;
      const list = lightboxListRef.current;
      if (list.length <= 1) return;
      const idx = list.findIndex((x) => x.type === lightbox.type && x.item.id === lightbox.item.id);
      if (idx === -1) return;
      const nextIdx = (idx + delta + list.length) % list.length;
      setLightbox(list[nextIdx]);
    },
    [lightbox],
  );

  const updateApiConfig = useCallback((provider: ApiProvider, patch: Partial<ApiConfigMap[ApiProvider]>) => {
    setApiConfigs((prev) => {
      const next = { ...prev, [provider]: { ...prev[provider], ...patch } };
      saveApiConfigs(next);
      return next;
    });
  }, []);

  const addGeneratedResult = useCallback(async (res: GeneratedResult) => {
    await putGeneratedResult(res);
    setGeneratedHistory((prev) => [res, ...prev]);
  }, []);

  const removeGeneratedResult = useCallback(async (id: string) => {
    await deleteGeneratedResult(id);
    setGeneratedHistory((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const recipeCount = useMemo(() => {
    let n = 0;
    if (recipe.mode === 'character') {
      if (recipe.character) n++;
      if (recipe.characterCostumeOverride) n++;
    } else {
      if (recipe.portrait) n++;
      if (recipe.costume) n++;
    }
    if (recipe.customPose || recipe.pose) n++;
    n += recipe.extras.length;
    return n;
  }, [recipe]);

  const value = useMemo<AppContextValue>(
    () => ({
      route,
      navigate,
      theme,
      setTheme,
      sfwMode,
      requestToggleSfw,
      confirmUnlockNsfw,
      sfwDialogOpen,
      setSfwDialogOpen,
      catalog,
      loading,
      poseRenderMode,
      setPoseRenderMode,
      recipe,
      recipeCount,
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
      clearRecipe,
      rollRandomRecipe,
      getShareUrl,
      favorites,
      toggleFavorite,
      isFavorite,
      savedRecipes,
      saveCurrentRecipe,
      loadSavedRecipe,
      deleteSavedRecipe,
      lightbox,
      openLightbox,
      closeLightbox,
      stepLightbox,
      paletteOpen,
      setPaletteOpen,
      drawerOpen,
      setDrawerOpen,
      apiConfigs,
      updateApiConfig,
      generatedHistory,
      addGeneratedResult,
      removeGeneratedResult,
      jumpFilter,
      setJumpFilter,
    }),
    [
      route, navigate, theme, setTheme, sfwMode, requestToggleSfw, confirmUnlockNsfw, sfwDialogOpen,
      catalog, loading, poseRenderMode, recipe, recipeCount, setRecipeMode, setCharacter, setCostumeOverride,
      setPortrait, setCostume, setPose, togglePoseDepth, setCustomPose, addExtraRef, removeExtraRef,
      updateRecipeField, clearRecipe, rollRandomRecipe, getShareUrl, favorites, toggleFavorite, isFavorite,
      savedRecipes, saveCurrentRecipe, loadSavedRecipe, deleteSavedRecipe, lightbox, openLightbox,
      closeLightbox, stepLightbox, paletteOpen, drawerOpen, apiConfigs, updateApiConfig,
      generatedHistory, addGeneratedResult, removeGeneratedResult, jumpFilter,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
