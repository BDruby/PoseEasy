import type { ApiConfigMap, ApiProvider, ContactSheetTemplate } from '../types';

export const UPSTREAM_ORIGIN = 'https://ai-pose-gallery.anhao.app';
export const MCP_ENDPOINT = 'https://ai-pose-gallery.anhao.app/mcp';

export function resolveImageUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return '';
  if (/^(https?:|data:|blob:)/.test(pathOrUrl)) return pathOrUrl;
  const clean = pathOrUrl.replace(/^\/+/, '');
  return `${UPSTREAM_ORIGIN}/${clean}`;
}

/**
 * Returns a same-origin proxied URL during local dev (so Canvas export never gets tainted by CORS),
 * with direct URL fallback for production hosts without a proxy.
 */
export function resolveCorsSafeImageUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return '';
  if (pathOrUrl.startsWith('data:') || pathOrUrl.startsWith('blob:')) return pathOrUrl;
  if (/^https?:\/\//.test(pathOrUrl)) {
    return `/api/asset?url=${encodeURIComponent(pathOrUrl)}`;
  }
  const clean = pathOrUrl.replace(/^\/+/, '');
  return `/api/asset?path=${encodeURIComponent(clean)}`;
}

export function resolveDataUrl(filename: string): string {
  return `/api/asset?path=${encodeURIComponent(`data/${filename}`)}`;
}

export const NSFW_POSE_SYSTEMS = new Set(['全身单人・性感系', '双人缠绵']);
export const NSFW_COSTUME_CATEGORIES = new Set(['内衣・睡衣', '性感穿搭', '内衣睡衣', '性感']);

export const ANGLE_ORDER = ['正面', '斜侧', '侧面', '俯视', '仰视', '背面'];

export interface ColorSwatchDef {
  key: string;
  label: string;
  hex: string;
  matchTerms: string[];
}

export const COLOR_SWATCHES: ColorSwatchDef[] = [
  { key: 'white', label: '纯白 / 米白', hex: '#f4f0e8', matchTerms: ['白', '米白', '象牙', '奶油', '珍珠白', '月白', '燕麦', 'ivory', 'white', 'cream'] },
  { key: 'black', label: '曜黑 / 炭灰', hex: '#23201e', matchTerms: ['黑', '炭', '暗黑', '乌', '墨', 'black', 'charcoal'] },
  { key: 'red', label: '绯红 / 酒红', hex: '#b83227', matchTerms: ['红', '绯', '酒红', '酒', '玫瑰', '砖红', 'red', 'crimson', 'burgundy', 'wine'] },
  { key: 'pink', label: '樱粉 / 莓粉', hex: '#de8ca1', matchTerms: ['粉', '樱', '玫', '桃', 'pink', 'rose'] },
  { key: 'blue', label: '雾蓝 / 藏青', hex: '#3e6c96', matchTerms: ['蓝', '青', '藏青', '牛仔', '雾霾蓝', '靛', 'blue', 'navy', 'denim'] },
  { key: 'green', label: '森绿 / 薄荷', hex: '#4a7f64', matchTerms: ['绿', '薄荷', '墨绿', '橄榄', '青绿', 'green', 'mint', 'olive', 'sage'] },
  { key: 'beige', label: '焦糖 / 驼棕', hex: '#b28458', matchTerms: ['驼', '焦糖', '棕', '咖', '米', '卡其', 'beige', 'brown', 'camel', 'khaki'] },
  { key: 'purple', label: '香芋 / 紫罗兰', hex: '#7f629e', matchTerms: ['紫', '香芋', '薰衣草', 'purple', 'lavender', 'violet'] },
  { key: 'gold', label: '香槟 / 姜黄', hex: '#d4a84f', matchTerms: ['黄', '金', '香槟', '鹅黄', 'yellow', 'gold', 'champagne'] },
  { key: 'gray', label: '银灰 / 雾灰', hex: '#8e8a84', matchTerms: ['灰', '银', '烟灰', 'gray', 'grey', 'silver'] },
];

export const PALETTE_TEXT_TO_HEX: Record<string, string> = {
  米白: '#f2ece1', 象牙白: '#f5f1e6', 奶油白: '#f7f0df', 珍珠白: '#f0eee9', 月白: '#dde4ea',
  纯白: '#faf9f6', 浅燕麦: '#ded4c2', 燕麦色: '#d3c5b0', 米色: '#d9cbb4', 卡其: '#b8a483',
  焦糖棕: '#a86538', 焦糖: '#ad683a', 深棕: '#4e3528', 栗棕: '#6a4430', 咖啡: '#5b3b2e',
  炭黑: '#262423', 玄黑: '#1b1918', 纯黑: '#141312', 暗黑: '#201c1c', 墨黑: '#1f2123',
  雾霾蓝: '#738ea1', 藏青: '#23314b', 深蓝: '#1e3354', 宝蓝: '#254fa3', 湖蓝: '#4a8ea6',
  冰蓝: '#b5d2e2', 牛仔蓝: '#547696', 青黛: '#3a556a', 靛蓝: '#31446e', 浅蓝: '#9cbcd4',
  绯红: '#b62d2a', 酒红: '#6d232b', 正红: '#c42e28', 朱红: '#cc452a', 暗红: '#5c1f24',
  玫瑰金: '#cfa08e', 珊瑚粉: '#e2887b', 樱花粉: '#f2c3ce', 干枯玫瑰: '#b87678', 粉红: '#e59fb0',
  香槟金: '#d9be92', 织金: '#c9a34e', 古金: '#b89242', 暖金: '#cca24a', 琥珀: '#c47d32',
  墨绿: '#264438', 松绿: '#2f5344', 薄荷绿: '#9bcab7', 橄榄绿: '#6a7249', 灰绿: '#809180',
  香芋紫: '#b69ec9', 暮光紫: '#634d7a', 深紫: '#462c5e', 烟紫: '#7a6378', 藕粉: '#cfaeb2',
  银灰: '#b7b9bc', 烟灰: '#6c6e70', 浅灰: '#d1d1ce', 深灰: '#4a4a48', 暖灰: '#9b948b',
  奶油: '#f5ebd6', 杏色: '#e6c9a8', 浅粉: '#f2ced6', 珍珠灰: '#c8c7c2', 铂银: '#c5ccd1',
};

export function guessSwatchHex(name: string): string {
  if (!name) return '#b9b2a7';
  const trimmed = name.trim();
  if (/^#[0-9a-f]{3,8}$/i.test(trimmed)) return trimmed;
  if (PALETTE_TEXT_TO_HEX[trimmed]) return PALETTE_TEXT_TO_HEX[trimmed];
  for (const [key, hex] of Object.entries(PALETTE_TEXT_TO_HEX)) {
    if (trimmed.includes(key)) return hex;
  }
  for (const sw of COLOR_SWATCHES) {
    if (sw.matchTerms.some((t) => trimmed.toLowerCase().includes(t))) return sw.hex;
  }
  return '#a89f92';
}

export interface StylePreset {
  id: string;
  label: string;
  zh: string;
  en: string;
  tags: string;
  desc: string;
}

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'none',
    label: '跟随参考图',
    zh: '保持参考图原有画风与质感',
    en: 'match the exact visual style and texture of the reference images',
    tags: '',
    desc: '不额外施加画风滤镜，忠实还原输入参考图。',
  },
  {
    id: 'photo-editorial',
    label: '写实杂志写真',
    zh: '高端时装杂志写实人像摄影，真实皮肤纹理与自然毛发细节，专业影棚/自然柔光，中画幅镜头景深',
    en: 'editorial high-fashion portrait photography, realistic skin texture, natural hair strands, medium-format lens depth of field, refined studio soft lighting',
    tags: 'photorealistic, editorial fashion photography, realistic skin texture, 85mm lens, shallow depth of field',
    desc: '皮肤与面料质感最自然，适合人像与穿搭还原。',
  },
  {
    id: 'jp-magazine',
    label: '日韩清透画报',
    zh: '日韩清透系时尚画报写真，柔和窗边散射光，低对比奶油色调，通透胶片空气感',
    en: 'soft airy Japanese and Korean fashion lookbook photography, diffused window light, low-contrast creamy color grading, transparent film atmosphere',
    tags: 'lookbook, japanese fashion magazine, soft natural light, airy pastel tone, delicate film grain',
    desc: '日系透明感与轻盈色彩，极搭日常穿搭库。',
  },
  {
    id: 'film-analog',
    label: '复古胶片写真',
    zh: '35mm 复古彩色胶片人像，柯达 Portra 400 温暖肤色，细腻银盐颗粒与轻微高光晕影',
    en: '35mm analog film portrait shot on Kodak Portra 400, warm skin tones, fine silver-halide grain, subtle halation and vintage lens character',
    tags: 'analog film, kodak portra 400, film grain, warm color palette, nostalgic atmosphere',
    desc: '温暖 nostalgic 肤色与柔焦高光。',
  },
  {
    id: 'game-25d',
    label: '2.5D 游戏立绘',
    zh: '精致 2.5D 次世代游戏角色原画立绘，细腻厚涂光影、金属织物材质层次分明，商业级角色概念设计',
    en: 'polished 2.5D next-gen game character concept illustration, rich painterly lighting, crisp fabric and metallic material separation, splash-art quality',
    tags: '2.5d, semi-realistic, game concept art, painterly shading, intricate fabric details, masterpiece',
    desc: '角色设定与幻想服饰表现力最强。',
  },
  {
    id: 'anime-clean',
    label: '日系二次元插画',
    zh: '高质量日系二次元数字插画，精细线稿与清透赛璐璐渐变上色，灵动眼神高光，层次丰富的衣褶表现',
    en: 'high-craft Japanese anime digital illustration, crisp expressive lineart, clean cel-and-gradient shading, luminous eyes, nuanced drapery folds',
    tags: 'anime style, clean lineart, cel shading, vibrant colors, detailed eyes, intricate clothing folds',
    desc: '适配 CharaDB / ギア 动漫服装库。',
  },
  {
    id: 'shinkai',
    label: '动画电影光影',
    zh: '新海诚感剧场版动画电影画面，戏剧性丁达尔光线与通透天空云影，冷暖强烈对照，细腻人物受光边缘',
    en: 'theatrical anime film still, dramatic crepuscular light rays, luminous sky clouds, vivid warm-vs-cool lighting contrast, crisp rim-light on character',
    tags: 'anime film still, makoto shinkai style, dramatic sunlight, rim light, atmospheric perspective, cinematic',
    desc: '逆光通透与情绪张力拉满。',
  },
  {
    id: 'manga-bw',
    label: '日式黑白漫画',
    zh: '专业日本青年漫画黑白原稿，利落蘸水笔线稿，细腻网点纸灰度层次与精准结构排线',
    en: 'professional Japanese monochrome manga page art, crisp G-pen ink linework, refined screentone gradations and expressive cross-hatching',
    tags: 'monochrome, manga, ink lineart, screentone, hatching, high contrast black and white',
    desc: '动作张力与人体透视研究首选。',
  },
  {
    id: 'render-3d',
    label: '3D 次世代渲染',
    zh: 'Unreal Engine 5 / Octane 级 3D 写实角色渲染，次表面散射肌肤，物理精确织物着色器与全局光照',
    en: 'next-gen 3D character render in Octane/UE5, subsurface scattering skin shader, physically accurate fabric micro-detail, global illumination',
    tags: '3d render, octane render, unreal engine 5, subsurface scattering, physically based shading, studio lighting',
    desc: '雕塑级光影与材质精度。',
  },
  {
    id: 'vinyl-toy',
    label: '3D 潮玩手办',
    zh: '哑光软胶潮玩手办质感渲染，微缩比例与细腻磨砂 PVC 涂装，柔光摄影棚微距浅景深',
    en: 'designer matte vinyl figurine photography, stylized collector toy proportions, velvety frosted PVC finish, macro softbox studio lighting',
    tags: 'chibi, vinyl figure, blind box toy, matte pvc texture, macro photography, soft studio light',
    desc: '适合可爱风角色卡手办化。',
  },
  {
    id: 'cyber-neon',
    label: '赛博朋克霓虹',
    zh: '雨夜赛博朋克都市霓虹人像，青橙/洋红高反差轮廓光，湿润地面霓虹倒影与电影感烟雾氛围',
    en: 'rain-slicked cyberpunk night portrait, teal and magenta rim lighting, wet asphalt neon reflections, cinematic atmospheric haze',
    tags: 'cyberpunk, neon lights, night rain, teal and magenta lighting, wet reflections, cinematic portrait',
    desc: '夜拍潮酷街头与科幻服饰绝配。',
  },
  {
    id: 'sheet-white',
    label: '纯白底设定图',
    zh: '干净纯白摄影棚无缝背景角色设定集，均匀无畸变漫反射布光，完整展现服装轮廓与鞋履结构',
    en: 'clean seamless pure white studio backdrop character design sheet, even shadowless diffused lighting, full uncropped outfit silhouette from head to toe',
    tags: 'simple background, white background, character design, full body, even studio lighting, reference sheet',
    desc: '零背景干扰，方便二次二创与抠图。',
  },
];

export const LIGHTING_OPTIONS = [
  { id: 'auto', label: '自动柔光', zh: '自然柔和布光', en: 'natural soft lighting' },
  { id: 'golden', label: '黄金时刻', zh: '日落黄金时刻暖色侧逆光', en: 'warm golden-hour side backlighting' },
  { id: 'window', label: '窗边散射', zh: '室内大型落地窗漫射自然光', en: 'diffused daylight from a tall window' },
  { id: 'studio-key', label: '影棚伦勃朗', zh: '影棚单主光伦勃朗立体布光与柔和轮廓光', en: 'dramatic Rembrandt studio key light with subtle rim highlight' },
  { id: 'overcast', label: '阴天高定', zh: '高定外景阴天均匀漫反射光，低饱和高级感', en: 'even overcast editorial daylight with muted luxury tones' },
  { id: 'neon', label: '冷暖霓虹', zh: '青蓝与暖绯双色电影感霓虹轮廓光', en: 'dual-tone cyan and warm crimson cinematic neon rim lighting' },
];

export const LENS_OPTIONS = [
  { id: '24mm', label: '24mm 广角', zh: '24mm 广角镜头低机位张力透视', en: '24mm wide-angle dynamic perspective' },
  { id: '35mm', label: '35mm 人文', zh: '35mm 纪实人文焦段，自然环境叙事', en: '35mm editorial lens, balanced environment framing' },
  { id: '50mm', label: '50mm 标准', zh: '50mm 标准人眼透视，零畸变还原比例', en: '50mm natural eye-level perspective, zero distortion' },
  { id: '85mm', label: '85mm 人像', zh: '85mm f/1.8 经典人像焦段，背景柔美虚化', en: '85mm f/1.8 portrait telephoto, creamy bokeh separation' },
  { id: '135mm', label: '135mm 长焦', zh: '135mm 长焦空间压缩，细腻面部刻画', en: '135mm compressed telephoto fashion portrait' },
];

export const ASPECT_RATIOS = ['2:3', '3:4', '1:1', '4:3', '3:2', '16:9', '9:16'];

export const CONTACT_TEMPLATES: { id: ContactSheetTemplate; label: string; desc: string; size: [number, number] }[] = [
  { id: 'classic3', label: '经典三联', desc: '1800 × 1200 · 横向 3:2 并排', size: [1800, 1200] },
  { id: 'magazine', label: '杂志竖版', desc: '1200 × 1600 · 左主图 + 右双辅图', size: [1200, 1600] },
  { id: 'cinema', label: '电影横幅', desc: '1920 × 1080 · 宽画幅分镜板', size: [1920, 1080] },
  { id: 'controlnet4', label: 'ControlNet 四格', desc: '1600 × 1600 · 含白模 + 深度图', size: [1600, 1600] },
  { id: 'clean', label: '极简无字拼板', desc: '1800 × 1000 · 纯图零标注防干扰', size: [1800, 1000] },
];

export interface ModelPresetOption {
  id: string;
  label: string;
  tier: 'flagship' | 'balanced' | 'fast' | 'legacy';
}

const DEFAULT_COMFY_URL =
  typeof window !== 'undefined' && !/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)
    ? 'http://127.0.0.1:8000'
    : '/comfy';

export const DEFAULT_API_CONFIGS: ApiConfigMap = {
  gemini: {
    apiKey: '',
    baseUrl: 'https://generativelanguage.googleapis.com',
    model: 'gemini-nano-banana-3',
    imageSize: '2K',
  },
  openai: {
    apiKey: '',
    baseUrl: 'https://api.openai.com',
    model: 'gpt-image-2.6-sunburst',
    imageSize: '2K',
    quality: 'high',
  },
  qwen: {
    apiKey: '',
    baseUrl: 'https://dashscope.aliyuncs.com',
    model: 'qwen-image-3.5',
    imageSize: '2K',
  },
  doubao: {
    apiKey: '',
    baseUrl: 'https://ark.cn-beijing.volces.com',
    model: 'doubao-seedream-5-5-261028',
    imageSize: '2K',
  },
  comfyui: {
    apiKey: '',
    baseUrl: DEFAULT_COMFY_URL,
    model: 'local-workflow',
    imageSize: '2K',
  },
};

export const PROVIDER_MODEL_PRESETS: Record<ApiProvider, ModelPresetOption[]> = {
  gemini: [
    { id: 'gemini-nano-banana-3', label: 'Nano Banana 3（旗舰 · 原生 2K/4K/RGBA）', tier: 'flagship' },
    { id: 'gemini-3-pro-image', label: 'Gemini 3 Pro Image（多图角色一致性）', tier: 'flagship' },
    { id: 'gemini-nano-banana-2.1', label: 'Nano Banana 2.1（均衡主力）', tier: 'balanced' },
    { id: 'gemini-3.1-flash-image', label: 'Gemini 3.1 Flash Image（高速）', tier: 'fast' },
    { id: 'gemini-3.1-flash-lite-image', label: 'Gemini 3.1 Flash Lite Image（低成本）', tier: 'fast' },
    { id: 'gemini-3.1-flash-image-preview', label: '3.1 Flash Image Preview（旧预览）', tier: 'legacy' },
  ],
  openai: [
    { id: 'gpt-image-2.6-sunburst', label: 'GPT Image 2.6 Sunburst（高精度首选）', tier: 'flagship' },
    { id: 'gpt-image-2.6-flare', label: 'GPT Image 2.6 Flare（高速迭代）', tier: 'fast' },
    { id: 'gpt-image-2.5-sunburst', label: 'GPT Image 2.5 Sunburst（上一代精修）', tier: 'balanced' },
    { id: 'gpt-image-2.5-flare', label: 'GPT Image 2.5 Flare（上一代高速）', tier: 'balanced' },
    { id: 'gpt-image-1.5', label: 'GPT Image 1.5（旧 1.x 兼容）', tier: 'legacy' },
  ],
  qwen: [
    { id: 'qwen-image-3.5', label: 'Qwen-Image 3.5（最新 · 多图合成/透明底）', tier: 'flagship' },
    { id: 'qwen-image-3.0-pro', label: 'Qwen-Image 3.0 Pro（复杂排版/高清）', tier: 'flagship' },
    { id: 'qwen-image-3.0', label: 'Qwen-Image 3.0（标准主力）', tier: 'balanced' },
    { id: 'qwen-image-2.1-pro', label: 'Qwen-Image 2.1 Pro', tier: 'balanced' },
    { id: 'qwen-image-2.0-pro', label: 'Qwen-Image 2.0 Pro', tier: 'balanced' },
    { id: 'qwen-image-edit-plus', label: 'Qwen-Image Edit Plus（旧版兼容）', tier: 'legacy' },
  ],
  doubao: [
    { id: 'doubao-seedream-5-5-261028', label: 'Seedream 5.5（最新 · RGBA/多轮稳定）', tier: 'flagship' },
    { id: 'doubao-seedream-5-0-flash-260915', label: 'Seedream 5.0 Flash（高速）', tier: 'fast' },
    { id: 'doubao-seedream-5-0-260128', label: 'Seedream 5.0 标准版', tier: 'balanced' },
    { id: 'doubao-seedream-4-5-251128', label: 'Seedream 4.5（多图融合兼容）', tier: 'balanced' },
    { id: 'doubao-seedream-4-0-250828', label: 'Seedream 4.0（旧版兼容）', tier: 'legacy' },
  ],
  comfyui: [
    { id: 'local-workflow', label: '自动探测本地服务（8000 / 8188）', tier: 'balanced' },
  ],
};

export const OFFICIAL_PROXY_AI_HOSTS = new Set([
  'generativelanguage.googleapis.com',
  'api.openai.com',
  'dashscope.aliyuncs.com',
  'ark.cn-beijing.volces.com',
]);

export const PROVIDER_META: Record<ApiProvider, { label: string; note: string; keyHint: string }> = {
  gemini: {
    label: 'Google Gemini',
    note: '默认 Nano Banana 3（原生 2K/4K/多图一致性）；支持填入兼容中转站 Base URL 直连',
    keyHint: 'AIza...',
  },
  openai: {
    label: 'OpenAI GPT Image',
    note: '默认 GPT Image 2.6 Sunburst（JSON 多图 /v1/images/edits，兼容 1.x multipart）',
    keyHint: 'sk-...',
  },
  qwen: {
    label: '阿里云百炼 Qwen',
    note: '默认 Qwen-Image 3.5（官方域名自动走同源代理防跨域，中文穿搭理解极强）',
    keyHint: 'sk-...',
  },
  doubao: {
    label: '火山方舟 Doubao',
    note: '默认 Seedream 5.5（2K/4K 多图融合稳定，官方域名自动走同源代理防跨域）',
    keyHint: 'ark-...',
  },
  comfyui: {
    label: '本地 ComfyUI',
    note: '免 Key 探测本机 ComfyUI：Desktop 默认 127.0.0.1:8000，源码/便携版 127.0.0.1:8188（本地 dev 支持 /comfy 免跨域代理）',
    keyHint: '无需 Key',
  },
};

export const MCP_TOOLS_CATALOG = [
  { name: 'get_gallery_stats', desc: '获取四大图库总数、13 个角色卡分类、姿势体系与 51 款发型目录', args: {} },
  { name: 'search_characters', desc: '中/英文检索 1,000 张 3:2 原创角色设定卡（含色卡与缩略图）', args: { query: '旗袍', limit: 3 } },
  { name: 'search_poses', desc: '检索 1,439 张 5 视角姿势图（含白模与 Depth 深度图链接）', args: { query: '坐姿', limit: 4, use_depth: true } },
  { name: 'search_costumes', desc: '检索 3,224 套现实 / 二次元服装（附英文关键词与来源许可）', args: { query: '连衣裙', limit: 4 } },
  { name: 'search_portraits', desc: '检索 1,499 张 CC0 人像与 51 款发型参考', args: { query: '短发', limit: 4 } },
  { name: 'compose_character_recipe', desc: '一键组装「角色卡+姿势」或「人像+服装+姿势」Prompt 与参考图 URL', args: { random: true, use_depth: true, lang: 'zh' } },
  { name: 'build_character_sheet_prompt', desc: '使用 4 套专业版式生成 2K 角色设定卡结构化 Prompt', args: { template: 'outfit', lang: 'zh', style: '写实摄影' } },
  { name: 'get_item_detail', desc: '按 type + id 查询单条资产完整详情与同组多视角链接', args: { type: 'character', id: 'char_057' } },
];

export const AGENT_SNIPPETS = [
  {
    id: 'codex',
    label: 'Codex',
    desc: 'OpenAI Codex CLI / App / IDE 一键添加：',
    code: `codex mcp add ai-pose-gallery --url ${MCP_ENDPOINT}\n\n# 或写入 ~/.codex/config.toml\n[mcp_servers.ai-pose-gallery]\nurl = "${MCP_ENDPOINT}"`,
  },
  {
    id: 'claude',
    label: 'Claude Code',
    desc: '在终端执行 HTTP 传输模式注册：',
    code: `claude mcp add --transport http ai-pose-gallery ${MCP_ENDPOINT}`,
  },
  {
    id: 'antigravity',
    label: 'Antigravity',
    desc: '写入 ~/.gemini/config/mcp_config.json：',
    code: JSON.stringify({ mcpServers: { 'ai-pose-gallery': { url: MCP_ENDPOINT } } }, null, 2),
  },
  {
    id: 'cursor',
    label: 'Cursor / 通用',
    desc: '适用于 Cursor、Windsurf、Cherry Studio 与 Claude Desktop：',
    code: JSON.stringify({ mcpServers: { 'ai-pose-gallery': { url: MCP_ENDPOINT } } }, null, 2),
  },
  {
    id: 'workbuddy',
    label: 'WorkBuddy',
    desc: '注意 type 必须写 http（不可写 streamableHttp）：',
    code: JSON.stringify({ mcpServers: { 'ai-pose-gallery': { type: 'http', url: MCP_ENDPOINT } } }, null, 2),
  },
  {
    id: 'curl',
    label: 'cURL 调试',
    desc: '无需任何 Key，直接 POST JSON-RPC 调用：',
    code: `curl -s -X POST ${MCP_ENDPOINT} \\\n  -H "Content-Type: application/json" \\\n  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_characters","arguments":{"query":"旗袍","limit":3}}}'`,
  },
];
