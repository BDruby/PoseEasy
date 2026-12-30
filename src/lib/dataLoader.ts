import type {
  CharacterCard,
  CostumeItem,
  GalleryCatalog,
  PortraitItem,
  PoseGroup,
  PoseItem,
} from '../types';
import {
  ANGLE_ORDER,
  NSFW_COSTUME_CATEGORIES,
  NSFW_POSE_SYSTEMS,
  resolveDataUrl,
  resolveImageUrl,
} from './constants';
import { idbCacheGet, idbCacheSet } from './storage';

const CACHE_KEY = 'pose-easy-catalog-v1';
const CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours

interface CachedCatalog {
  ts: number;
  characters: CharacterCard[];
  poses: PoseItem[];
  costumes: CostumeItem[];
  portraits: PortraitItem[];
}

async function fetchJsonArray(filename: string): Promise<Record<string, unknown>[]> {
  // Prefer same-origin proxy (zero CORS issues in local dev), fallback to upstream direct
  const urls = [resolveDataUrl(filename), `https://ai-pose-gallery.anhao.app/data/${filename}`];
  let lastErr: unknown = null;
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${filename}`);
      const data = await res.json();
      if (Array.isArray(data)) return data as Record<string, unknown>[];
      throw new Error(`Invalid array payload for ${filename}`);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr ?? new Error(`Failed loading ${filename}`);
}

function normalizeCharacters(rows: Record<string, unknown>[]): CharacterCard[] {
  return rows.map((r) => {
    const id = String(r.id || '');
    const rawThumb = String(r['缩略图'] || `thumbs/character/${id}.webp`);
    const rawFull = String(r['原图'] || `img/character/${id}.webp`);
    const category = String(r['分类'] || '其他');
    const tags = Array.isArray(r['标签']) ? r['标签'].map(String) : [];
    const palette = Array.isArray(r['色卡']) ? r['色卡'].map(String) : [];
    return {
      id,
      name: String(r['姓名'] || id),
      gender: String(r['性别'] || '女'),
      age: String(r['年龄'] || '成年'),
      height: String(r['身高'] || ''),
      style: String(r['画风'] || '写实'),
      category,
      hairstyle: String(r['发型'] || ''),
      title: String(r['标题'] || ''),
      tags,
      outfitSummary: String(r['穿搭摘要'] || ''),
      palette,
      width: Number(r['宽'] || 1536),
      heightPx: Number(r['高'] || 1024),
      thumbUrl: resolveImageUrl(rawThumb),
      fullUrl: resolveImageUrl(rawFull),
      rawThumbPath: rawThumb,
      rawFullPath: rawFull,
      searchText: String(r['检索'] || `${id} ${r['姓名']} ${r['标题']} ${category} ${tags.join(' ')}`).toLowerCase(),
      nsfw: false,
    };
  });
}

function normalizePoses(rows: Record<string, unknown>[]): PoseItem[] {
  return rows.map((r) => {
    const id = String(r.id || '');
    const system = String(r['体系'] || '全身单人・标准系');
    const poseNo = String(r['姿势编号'] || '');
    const rawThumb = String(r['缩略图'] || `thumbs/${id}.jpg`);
    const rawFull = String(r['原图'] || `img/${id}.png`);
    const rawDepthThumb = `thumbs/depth/${id}.webp`;
    const rawDepthFull = `img/depth/${id}.webp`;
    const groupKey = `${system}__${poseNo || id}`;
    return {
      id,
      system,
      poseNo,
      groupKey,
      category: String(r['分类'] || '其他'),
      name: String(r['姿势名称'] || id),
      angle: String(r['角度'] || '正面'),
      thumbUrl: resolveImageUrl(rawThumb),
      fullUrl: resolveImageUrl(rawFull),
      depthThumbUrl: resolveImageUrl(rawDepthThumb),
      depthFullUrl: resolveImageUrl(rawDepthFull),
      rawThumbPath: rawThumb,
      rawFullPath: rawFull,
      rawDepthThumbPath: rawDepthThumb,
      rawDepthFullPath: rawDepthFull,
      searchText: String(r['检索'] || `${id} ${poseNo} ${system} ${r['分类']} ${r['姿势名称']} ${r['角度']}`).toLowerCase(),
      nsfw: NSFW_POSE_SYSTEMS.has(system),
    };
  });
}

export function buildPoseGroups(poses: PoseItem[]): PoseGroup[] {
  const map = new Map<string, PoseItem[]>();
  for (const p of poses) {
    const list = map.get(p.groupKey) || [];
    list.push(p);
    map.set(p.groupKey, list);
  }
  const groups: PoseGroup[] = [];
  for (const [groupKey, items] of map.entries()) {
    items.sort((a, b) => {
      const ia = ANGLE_ORDER.indexOf(a.angle);
      const ib = ANGLE_ORDER.indexOf(b.angle);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    const first = items[0];
    groups.push({
      groupKey,
      poseNo: first.poseNo,
      system: first.system,
      category: first.category,
      name: first.name,
      nsfw: first.nsfw,
      angles: items,
      defaultPose: items.find((x) => x.angle === '正面') || first,
      searchText: items.map((i) => i.searchText).join(' '),
    });
  }
  return groups;
}

function normalizeCostumeReal(rows: Record<string, unknown>[]): CostumeItem[] {
  return rows.map((r) => {
    const id = String(r.id || '');
    const category = String(r['分类'] || '其他');
    const tags = Array.isArray(r['标签']) ? r['标签'].map(String) : [];
    const rawThumb = String(r['缩略图'] || `thumbs/costume/${id}.webp`);
    const rawFull = String(r['原图'] || r['预览图'] || `img/costume/${id}.webp`);
    return {
      id,
      tier: 'real',
      source: 'gia-real',
      sourceLabel: 'ギア · 写实',
      category,
      title: String(r['服装名称'] || id),
      enPrompt: String(r['关键词'] || ''),
      tags,
      colors: tags,
      thumbUrl: resolveImageUrl(rawThumb),
      fullUrl: resolveImageUrl(rawFull),
      rawThumbPath: rawThumb,
      rawFullPath: rawFull,
      searchText: String(r['检索'] || `${id} ${category} ${r['服装名称']} ${r['关键词']}`).toLowerCase(),
      nsfw: NSFW_COSTUME_CATEGORIES.has(category),
    };
  });
}

function normalizeCostumeShisei(rows: Record<string, unknown>[]): CostumeItem[] {
  return rows.map((r) => {
    const id = String(r.id || '');
    const rawThumb = String(r['缩略图'] || '');
    const rawFull = String(r['原图'] || r['预览图'] || rawThumb);
    const viewsRaw = Array.isArray(r.views) ? (r.views as Record<string, unknown>[]) : [];
    const views = viewsRaw.map((v) => {
      const vt = String(v['缩略图'] || '');
      const vf = String(v['原图'] || v['预览图'] || vt);
      return {
        label: String(v.label || v.id || '视角'),
        thumbUrl: resolveImageUrl(vt),
        fullUrl: resolveImageUrl(vf),
        rawFullPath: vf,
      };
    });
    const tags = Array.isArray(r['标签']) ? r['标签'].map(String) : [];
    return {
      id,
      tier: 'real',
      source: 'shisei',
      sourceLabel: 'Shisei · 历代',
      category: String(r['分类'] || '中国历代'),
      title: String(r['服装名称'] || id),
      enPrompt: String(r['关键词'] || ''),
      tags,
      colors: [String(r['服装名称'] || '')],
      thumbUrl: resolveImageUrl(rawThumb),
      fullUrl: resolveImageUrl(rawFull),
      rawThumbPath: rawThumb,
      rawFullPath: rawFull,
      views: views.length > 0 ? views : undefined,
      searchText: `${id} 中国历代 shisei ${r['服装名称']} ${tags.join(' ')} ${r['关键词'] || ''}`.toLowerCase(),
      nsfw: false,
      licenseNote: 'CC0 · wquguru AI 参考（非严谨历史复原）',
    };
  });
}

function normalizeCostumeGiaAnime(rows: Record<string, unknown>[]): CostumeItem[] {
  return rows.map((r) => {
    const id = String(r.id || '');
    const category = String(r['分类'] || '其他');
    const tags = Array.isArray(r['标签']) ? r['标签'].map(String) : [];
    const thumb = String(r['缩略图'] || '');
    const full = String(r['预览图'] || r['原图'] || thumb);
    return {
      id,
      tier: 'anime',
      source: 'gia-anime',
      sourceLabel: 'ギア · 动漫',
      category,
      title: String(r['服装名称'] || id),
      enPrompt: String(r['关键词'] || ''),
      tags,
      colors: tags,
      thumbUrl: resolveImageUrl(thumb),
      fullUrl: resolveImageUrl(full),
      searchText: String(r['检索'] || `${id} ${category} ${r['服装名称']} ${r['关键词']}`).toLowerCase(),
      nsfw: NSFW_COSTUME_CATEGORIES.has(category),
      licenseNote: '外链自 ギア 动漫站，请遵守原站条款',
    };
  });
}

function normalizeCostumeCharadb(rows: Record<string, unknown>[]): CostumeItem[] {
  return rows.map((r) => {
    const id = String(r.id || '');
    const category = String(r['分类'] || '二次元');
    const tags = Array.isArray(r['标签']) ? r['标签'].map(String) : [];
    const thumb = String(r['缩略图'] || '');
    const full = String(r['预览图'] || r['原图'] || thumb);
    return {
      id,
      tier: 'anime',
      source: 'charadb',
      sourceLabel: 'CharaDB · 二次元',
      category,
      title: String(r['服装名称'] || id),
      enPrompt: String(r['关键词'] || ''),
      tags,
      colors: tags,
      thumbUrl: resolveImageUrl(thumb),
      fullUrl: resolveImageUrl(full),
      searchText: String(r['检索'] || `${id} ${category} ${r['服装名称']} ${r['日文名称'] || ''} ${r['关键词']}`).toLowerCase(),
      nsfw: Boolean(r['敏感']) || NSFW_COSTUME_CATEGORIES.has(category),
      licenseNote: 'たき AI · CharaDB 外链图片（标签 CC0，图片禁再分发）',
    };
  });
}

function normalizePortraits(rows: Record<string, unknown>[]): PortraitItem[] {
  let rankIdx = 1;
  return rows.map((r) => {
    const id = String(r.id || '');
    const rawThumb = String(r['缩略图'] || `thumbs/portrait/${id}.webp`);
    const rawFull = String(r['原图'] || `img/portrait/${id}.webp`);
    const isHot = Boolean(r['热门']);
    return {
      id,
      section: String(r['分区'] || '正脸参考'),
      hairLength: String(r['发长'] || '短发'),
      hairstyle: String(r['发型名称'] || '标准基础款'),
      title: String(r['标题'] || r['发型名称'] || id),
      rank: isHot ? rankIdx++ : undefined,
      thumbUrl: resolveImageUrl(rawThumb),
      fullUrl: resolveImageUrl(rawFull),
      rawThumbPath: rawThumb,
      rawFullPath: rawFull,
      searchText: String(r['检索'] || `${id} ${r['分区']} ${r['发长']} ${r['发型名称']}`).toLowerCase(),
    };
  });
}

export function buildHairstyles(portraits: PortraitItem[]) {
  const map = new Map<string, { name: string; length: string; count: number; sample: PortraitItem }>();
  for (const p of portraits) {
    const existing = map.get(p.hairstyle);
    if (existing) {
      existing.count += 1;
      if (!existing.sample.rank && p.rank) existing.sample = p;
    } else {
      map.set(p.hairstyle, { name: p.hairstyle, length: p.hairLength, count: 1, sample: p });
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
}

export async function loadGalleryCatalog(
  onPartial?: (catalog: GalleryCatalog) => void,
): Promise<GalleryCatalog> {
  // 1. Try fast IndexedDB cache first
  const cached = await idbCacheGet<CachedCatalog>(CACHE_KEY);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS && cached.characters?.length > 100 && cached.poses?.length > 100) {
    const out: GalleryCatalog = {
      characters: cached.characters,
      poses: cached.poses,
      poseGroups: buildPoseGroups(cached.poses),
      costumes: cached.costumes,
      portraits: cached.portraits,
      hairstyles: buildHairstyles(cached.portraits),
      loadedCounts: {
        characters: cached.characters.length,
        poses: cached.poses.length,
        costumes: cached.costumes.length,
        portraits: cached.portraits.length,
      },
      errors: [],
    };
    onPartial?.(out);
    return out;
  }

  const errors: string[] = [];
  let characters: CharacterCard[] = [];
  let poses: PoseItem[] = [];
  let costumesReal: CostumeItem[] = [];
  let costumesShisei: CostumeItem[] = [];
  let costumesGiaAnime: CostumeItem[] = [];
  let costumesCharadb: CostumeItem[] = [];
  let portraits: PortraitItem[] = [];

  const emit = () => {
    const allCostumes = [...costumesReal, ...costumesShisei, ...costumesCharadb, ...costumesGiaAnime];
    onPartial?.({
      characters,
      poses,
      poseGroups: buildPoseGroups(poses),
      costumes: allCostumes,
      portraits,
      hairstyles: buildHairstyles(portraits),
      loadedCounts: {
        characters: characters.length,
        poses: poses.length,
        costumes: allCostumes.length,
        portraits: portraits.length,
      },
      errors: [...errors],
    });
  };

  await Promise.all([
    fetchJsonArray('character-zh.json')
      .then((rows) => { characters = normalizeCharacters(rows); emit(); })
      .catch((e) => { errors.push(`角色卡: ${String(e)}`); }),
    fetchJsonArray('pose-zh.json')
      .then((rows) => { poses = normalizePoses(rows); emit(); })
      .catch((e) => { errors.push(`姿势库: ${String(e)}`); }),
    fetchJsonArray('costume-zh.json')
      .then((rows) => { costumesReal = normalizeCostumeReal(rows); emit(); })
      .catch((e) => { errors.push(`写实服装: ${String(e)}`); }),
    fetchJsonArray('costume-shisei-zh.json')
      .then((rows) => { costumesShisei = normalizeCostumeShisei(rows); emit(); })
      .catch((e) => { errors.push(`中国历代服装: ${String(e)}`); }),
    fetchJsonArray('costume-anime-zh.json')
      .then((rows) => { costumesCharadb = normalizeCostumeCharadb(rows); emit(); })
      .catch((e) => { errors.push(`CharaDB 二次元: ${String(e)}`); }),
    fetchJsonArray('costume-gia-anime-zh.json')
      .then((rows) => { costumesGiaAnime = normalizeCostumeGiaAnime(rows); emit(); })
      .catch((e) => { errors.push(`ギア 动漫服装: ${String(e)}`); }),
    fetchJsonArray('portrait-zh.json')
      .then((rows) => { portraits = normalizePortraits(rows); emit(); })
      .catch((e) => { errors.push(`人像库: ${String(e)}`); }),
  ]);

  const allCostumes = [...costumesReal, ...costumesShisei, ...costumesCharadb, ...costumesGiaAnime];
  if (characters.length > 0 && poses.length > 0 && allCostumes.length > 0 && portraits.length > 0) {
    void idbCacheSet(CACHE_KEY, {
      ts: Date.now(),
      characters,
      poses,
      costumes: allCostumes,
      portraits,
    } satisfies CachedCatalog);
  }

  return {
    characters,
    poses,
    poseGroups: buildPoseGroups(poses),
    costumes: allCostumes,
    portraits,
    hairstyles: buildHairstyles(portraits),
    loadedCounts: {
      characters: characters.length,
      poses: poses.length,
      costumes: allCostumes.length,
      portraits: portraits.length,
    },
    errors,
  };
}
