export type AppRoute =
  | 'home'
  | 'characters'
  | 'poses'
  | 'costumes'
  | 'portraits'
  | 'mannequin'
  | 'studio'
  | 'saved'
  | 'mcp';

export type ThemeMode = 'system' | 'light' | 'dark';

export type PoseRenderMode = 'white' | 'depth' | 'compare';

export type RecipeMode = 'free' | 'character';

export type PromptFormat = 'zh' | 'en' | 'tags' | 'json';

export type ContactSheetTemplate = 'classic3' | 'magazine' | 'cinema' | 'controlnet4' | 'clean';

export type ApiProvider = 'gemini' | 'openai' | 'qwen' | 'doubao' | 'comfyui';

export interface CharacterCard {
  id: string;
  name: string;
  gender: string;
  age: string;
  height: string;
  style: string;
  category: string;
  hairstyle: string;
  title: string;
  tags: string[];
  outfitSummary: string;
  palette: string[];
  width: number;
  heightPx: number;
  thumbUrl: string;
  fullUrl: string;
  rawThumbPath: string;
  rawFullPath: string;
  searchText: string;
  nsfw: boolean;
}

export interface PoseItem {
  id: string;
  system: string;
  poseNo: string;
  groupKey: string;
  category: string;
  name: string;
  angle: string;
  thumbUrl: string;
  fullUrl: string;
  depthThumbUrl: string;
  depthFullUrl: string;
  rawThumbPath: string;
  rawFullPath: string;
  rawDepthThumbPath: string;
  rawDepthFullPath: string;
  searchText: string;
  nsfw: boolean;
}

export interface PoseGroup {
  groupKey: string;
  poseNo: string;
  system: string;
  category: string;
  name: string;
  nsfw: boolean;
  angles: PoseItem[];
  defaultPose: PoseItem;
  searchText: string;
}

export type CostumeSource = 'gia-real' | 'shisei' | 'gia-anime' | 'charadb';

export interface CostumeItem {
  id: string;
  tier: 'real' | 'anime';
  source: CostumeSource;
  sourceLabel: string;
  category: string;
  title: string;
  enPrompt: string;
  tags: string[];
  colors: string[];
  thumbUrl: string;
  fullUrl: string;
  rawThumbPath?: string;
  rawFullPath?: string;
  views?: { label: string; thumbUrl: string; fullUrl: string; rawFullPath?: string }[];
  searchText: string;
  nsfw: boolean;
  licenseNote?: string;
}

export interface PortraitItem {
  id: string;
  section: string;
  hairLength: string;
  hairstyle: string;
  title: string;
  rank?: number;
  thumbUrl: string;
  fullUrl: string;
  rawThumbPath: string;
  rawFullPath: string;
  searchText: string;
}

export interface ExtraRef {
  id: string;
  label: string;
  dataUrl: string;
  source: 'upload' | 'paste' | 'url';
}

export interface CustomPoseSnapshot {
  id: string;
  label: string;
  renderMode: 'clay' | 'depth' | 'normal' | 'openpose';
  dataUrl: string;
  angleLabel: string;
  lensMm: number;
  createdAt: number;
}

export interface RecipeState {
  mode: RecipeMode;
  character: CharacterCard | null;
  characterCostumeOverride: CostumeItem | null;
  portrait: PortraitItem | null;
  costume: CostumeItem | null;
  pose: PoseItem | null;
  poseUseDepth: boolean;
  customPose: CustomPoseSnapshot | null;
  extras: ExtraRef[];
  stylePreset: string;
  lighting: string;
  lens: string;
  aspectRatio: string;
  antiGridLock: boolean;
  customNotes: string;
}

export interface SavedRecipe {
  id: string;
  name: string;
  createdAt: number;
  mode: RecipeMode;
  characterId?: string;
  costumeOverrideId?: string;
  portraitId?: string;
  costumeId?: string;
  poseId?: string;
  poseUseDepth: boolean;
  stylePreset: string;
  lighting: string;
  lens: string;
  aspectRatio: string;
  antiGridLock: boolean;
  customNotes: string;
  previewUrls: string[];
}

export interface FavoritesState {
  characters: string[];
  poses: string[];
  costumes: string[];
  portraits: string[];
}

export type ImageResolutionTier = '1K' | '2K' | '4K';

export type OpenAIQuality = 'auto' | 'low' | 'medium' | 'high';

export interface ApiProviderConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
  imageSize?: ImageResolutionTier;
  quality?: OpenAIQuality;
}

export type ApiConfigMap = Record<ApiProvider, ApiProviderConfig>;

export interface GeneratedResult {
  id: string;
  provider: ApiProvider;
  model: string;
  prompt: string;
  imageDataUrl: string;
  createdAt: number;
  aspectRatio: string;
}

export interface GalleryCatalog {
  characters: CharacterCard[];
  poses: PoseItem[];
  poseGroups: PoseGroup[];
  costumes: CostumeItem[];
  portraits: PortraitItem[];
  hairstyles: { name: string; length: string; count: number; sample: PortraitItem }[];
  loadedCounts: {
    characters: number;
    poses: number;
    costumes: number;
    portraits: number;
  };
  errors: string[];
}

export type LightboxTarget =
  | { type: 'character'; item: CharacterCard }
  | { type: 'pose'; item: PoseItem; group?: PoseGroup }
  | { type: 'costume'; item: CostumeItem }
  | { type: 'portrait'; item: PortraitItem };
