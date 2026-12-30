import type {
  ApiConfigMap,
  FavoritesState,
  GeneratedResult,
  SavedRecipe,
  ThemeMode,
} from '../types';
import { DEFAULT_API_CONFIGS } from './constants';

const DB_NAME = 'pose-easy-atelier';
const DB_VERSION = 1;
const STORE_HISTORY = 'generated_history';
const STORE_CACHE = 'catalog_cache';

const KEYS = {
  theme: 'pose-easy-theme',
  favorites: 'pose-easy-favorites',
  recipes: 'pose-easy-saved-recipes',
  apiConfigs: 'pose-easy-api-configs',
  activeRecipeIds: 'pose-easy-active-recipe-ids',
  sfw: 'pose-easy-sfw',
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_HISTORY)) {
        db.createObjectStore(STORE_HISTORY, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_CACHE)) {
        db.createObjectStore(STORE_CACHE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function loadTheme(): ThemeMode {
  try {
    const v = localStorage.getItem(KEYS.theme);
    if (v === 'light' || v === 'dark' || v === 'system') return v;
  } catch { /* ignore */ }
  return 'system';
}

export function saveTheme(mode: ThemeMode) {
  try {
    if (mode === 'system') {
      localStorage.removeItem(KEYS.theme);
      delete document.documentElement.dataset.theme;
      document.documentElement.style.colorScheme = 'light dark';
    } else {
      localStorage.setItem(KEYS.theme, mode);
      document.documentElement.dataset.theme = mode;
      document.documentElement.style.colorScheme = mode;
    }
  } catch { /* ignore */ }
}

export function loadFavorites(): FavoritesState {
  try {
    const raw = localStorage.getItem(KEYS.favorites);
    if (raw) {
      const p = JSON.parse(raw) as Partial<FavoritesState>;
      return {
        characters: Array.isArray(p.characters) ? p.characters : [],
        poses: Array.isArray(p.poses) ? p.poses : [],
        costumes: Array.isArray(p.costumes) ? p.costumes : [],
        portraits: Array.isArray(p.portraits) ? p.portraits : [],
      };
    }
  } catch { /* ignore */ }
  return { characters: [], poses: [], costumes: [], portraits: [] };
}

export function saveFavorites(fav: FavoritesState) {
  try {
    localStorage.setItem(KEYS.favorites, JSON.stringify(fav));
  } catch { /* ignore */ }
}

export function loadSavedRecipes(): SavedRecipe[] {
  try {
    const raw = localStorage.getItem(KEYS.recipes);
    if (raw) return JSON.parse(raw) as SavedRecipe[];
  } catch { /* ignore */ }
  return [];
}

export function saveRecipes(list: SavedRecipe[]) {
  try {
    localStorage.setItem(KEYS.recipes, JSON.stringify(list));
  } catch { /* ignore */ }
}

export function loadApiConfigs(): ApiConfigMap {
  try {
    const raw = localStorage.getItem(KEYS.apiConfigs);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ApiConfigMap>;
      return {
        gemini: { ...DEFAULT_API_CONFIGS.gemini, ...parsed.gemini },
        openai: { ...DEFAULT_API_CONFIGS.openai, ...parsed.openai },
        qwen: { ...DEFAULT_API_CONFIGS.qwen, ...parsed.qwen },
        doubao: { ...DEFAULT_API_CONFIGS.doubao, ...parsed.doubao },
        comfyui: { ...DEFAULT_API_CONFIGS.comfyui, ...parsed.comfyui },
      };
    }
  } catch { /* ignore */ }
  return { ...DEFAULT_API_CONFIGS };
}

export function saveApiConfigs(cfg: ApiConfigMap) {
  try {
    localStorage.setItem(KEYS.apiConfigs, JSON.stringify(cfg));
  } catch { /* ignore */ }
}

export function loadActiveRecipeIds(): Record<string, unknown> | null {
  try {
    const raw = localStorage.getItem(KEYS.activeRecipeIds);
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function saveActiveRecipeIds(payload: Record<string, unknown>) {
  try {
    localStorage.setItem(KEYS.activeRecipeIds, JSON.stringify(payload));
  } catch { /* ignore */ }
}

export async function idbCacheGet<T>(key: string): Promise<T | null> {
  try {
    const db = await openDb();
    return await new Promise<T | null>((resolve) => {
      const tx = db.transaction(STORE_CACHE, 'readonly');
      const req = tx.objectStore(STORE_CACHE).get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function idbCacheSet(key: string, value: unknown): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_CACHE, 'readwrite');
      tx.objectStore(STORE_CACHE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch { /* ignore */ }
}

export async function loadGeneratedHistory(): Promise<GeneratedResult[]> {
  try {
    const db = await openDb();
    return await new Promise<GeneratedResult[]>((resolve) => {
      const tx = db.transaction(STORE_HISTORY, 'readonly');
      const req = tx.objectStore(STORE_HISTORY).getAll();
      req.onsuccess = () => {
        const items = (req.result as GeneratedResult[]) || [];
        items.sort((a, b) => b.createdAt - a.createdAt);
        resolve(items);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function putGeneratedResult(item: GeneratedResult): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_HISTORY, 'readwrite');
    tx.objectStore(STORE_HISTORY).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteGeneratedResult(id: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_HISTORY, 'readwrite');
    tx.objectStore(STORE_HISTORY).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export interface SharedRecipePayload {
  m: 'f' | 'c';
  ch?: string;
  co?: string;
  po?: string;
  cs?: string;
  ps?: string;
  d?: boolean;
  st?: string;
  lg?: string;
  ln?: string;
  ar?: string;
}

export function encodeRecipeHash(payload: SharedRecipePayload): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((b) => { binary += String.fromCharCode(b); });
  return `#recipe=${encodeURIComponent(btoa(binary))}`;
}

export function decodeRecipeHash(hash: string): SharedRecipePayload | null {
  if (!hash.includes('recipe=')) return null;
  try {
    const m = hash.match(/recipe=([^&]+)/);
    if (!m) return null;
    const binary = atob(decodeURIComponent(m[1]));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as SharedRecipePayload;
  } catch {
    return null;
  }
}
