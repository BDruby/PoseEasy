import type { ContactSheetTemplate, RecipeState } from '../types';
import { CONTACT_TEMPLATES, resolveCorsSafeImageUrl } from './constants';

interface SlotDrawItem {
  label: string;
  tag: string;
  url: string;
  rawPath?: string;
}

function loadImg(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}

async function loadSafeImage(item: SlotDrawItem): Promise<HTMLImageElement | null> {
  const candidates = [
    item.url.startsWith('data:') || item.url.startsWith('blob:')
      ? item.url
      : resolveCorsSafeImageUrl(item.rawPath || item.url),
    item.url,
  ];
  for (const src of candidates) {
    try {
      return await loadImg(src);
    } catch {
      /* try next */
    }
  }
  return null;
}

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawFitted(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  mode: 'cover' | 'contain',
) {
  const ir = img.naturalWidth / Math.max(1, img.naturalHeight);
  const tr = w / Math.max(1, h);
  let dw = w;
  let dh = h;
  let dx = x;
  let dy = y;
  if (mode === 'contain') {
    if (ir > tr) {
      dw = w;
      dh = w / ir;
      dy = y + (h - dh) / 2;
    } else {
      dh = h;
      dw = h * ir;
      dx = x + (w - dw) / 2;
    }
  } else {
    if (ir > tr) {
      dh = h;
      dw = h * ir;
      dx = x + (w - dw) / 2;
    } else {
      dw = w;
      dh = w / ir;
      dy = y + (h - dh) / 2;
    }
  }
  ctx.drawImage(img, dx, dy, dw, dh);
}

export function getRecipeSlotItems(recipe: RecipeState, quality: 'preview' | 'full' = 'full'): SlotDrawItem[] {
  const isFull = quality === 'full';
  const items: SlotDrawItem[] = [];
  if (recipe.mode === 'character') {
    if (recipe.character) {
      items.push({
        label: `${recipe.character.name} · ${recipe.character.title}`,
        tag: `CHARACTER · ${recipe.character.id}`,
        url: isFull ? recipe.character.fullUrl : recipe.character.thumbUrl,
        rawPath: isFull ? recipe.character.rawFullPath : recipe.character.rawThumbPath,
      });
    }
    if (recipe.characterCostumeOverride) {
      items.push({
        label: recipe.characterCostumeOverride.title,
        tag: `COSTUME · ${recipe.characterCostumeOverride.id}`,
        url: isFull ? recipe.characterCostumeOverride.fullUrl : recipe.characterCostumeOverride.thumbUrl,
        rawPath: isFull ? recipe.characterCostumeOverride.rawFullPath : recipe.characterCostumeOverride.rawThumbPath,
      });
    }
  } else {
    if (recipe.portrait) {
      items.push({
        label: `${recipe.portrait.hairLength} · ${recipe.portrait.hairstyle}`,
        tag: `PORTRAIT · ${recipe.portrait.id}`,
        url: isFull ? recipe.portrait.fullUrl : recipe.portrait.thumbUrl,
        rawPath: isFull ? recipe.portrait.rawFullPath : recipe.portrait.rawThumbPath,
      });
    }
    if (recipe.costume) {
      items.push({
        label: recipe.costume.title,
        tag: `COSTUME · ${recipe.costume.id}`,
        url: isFull ? recipe.costume.fullUrl : recipe.costume.thumbUrl,
        rawPath: isFull ? recipe.costume.rawFullPath : recipe.costume.rawThumbPath,
      });
    }
  }

  if (recipe.customPose) {
    items.push({
      label: `${recipe.customPose.label} · ${recipe.customPose.angleLabel}`,
      tag: `3D POSE · ${recipe.customPose.renderMode.toUpperCase()}`,
      url: recipe.customPose.dataUrl,
    });
  } else if (recipe.pose) {
    items.push({
      label: `${recipe.pose.name} · ${recipe.pose.angle}`,
      tag: `POSE · ${recipe.pose.poseNo || recipe.pose.id}${recipe.poseUseDepth ? ' (DEPTH)' : ''}`,
      url: recipe.poseUseDepth
        ? (isFull ? recipe.pose.depthFullUrl : recipe.pose.depthThumbUrl)
        : (isFull ? recipe.pose.fullUrl : recipe.pose.thumbUrl),
      rawPath: recipe.poseUseDepth
        ? (isFull ? recipe.pose.rawDepthFullPath : recipe.pose.rawDepthThumbPath)
        : (isFull ? recipe.pose.rawFullPath : recipe.pose.rawThumbPath),
    });
  }

  for (const ex of recipe.extras.slice(0, 2)) {
    items.push({
      label: ex.label,
      tag: 'EXTRA REF',
      url: ex.dataUrl,
    });
  }
  return items;
}

export async function renderContactSheetCanvas(
  canvas: HTMLCanvasElement,
  recipe: RecipeState,
  template: ContactSheetTemplate,
  showCaptions: boolean,
  darkBg = false,
  quality: 'preview' | 'full' = 'preview',
): Promise<void> {
  const tpl = CONTACT_TEMPLATES.find((t) => t.id === template) || CONTACT_TEMPLATES[0];
  const scale = quality === 'preview' ? 0.65 : 1;
  const W = Math.round(tpl.size[0] * scale);
  const H = Math.round(tpl.size[1] * scale);
  const logicalW = tpl.size[0];
  const logicalH = tpl.size[1];

  const bg = darkBg ? '#141210' : '#f6f2ea';
  const cardBg = darkBg ? '#1e1b17' : '#fffdf9';
  const border = darkBg ? '#322c25' : '#e2d9c9';
  const ink = darkBg ? '#f2ede3' : '#181512';
  const muted = darkBg ? '#a69c8e' : '#645c52';
  const accent = darkBg ? '#e46346' : '#c24228';

  let slots = getRecipeSlotItems(recipe, quality);
  // ControlNet 4-up automatically adds both White & Depth pose panels when a gallery pose is selected
  if (template === 'controlnet4' && recipe.pose && !recipe.customPose) {
    const base = slots.filter((s) => !s.tag.startsWith('POSE'));
    const isFull = quality === 'full';
    slots = [
      ...base.slice(0, 2),
      {
        label: `${recipe.pose.name} · 素体白模`,
        tag: `POSE WHITE · ${recipe.pose.poseNo || recipe.pose.id}`,
        url: isFull ? recipe.pose.fullUrl : recipe.pose.thumbUrl,
        rawPath: isFull ? recipe.pose.rawFullPath : recipe.pose.rawThumbPath,
      },
      {
        label: `${recipe.pose.name} · 深度图`,
        tag: `POSE DEPTH · ${recipe.pose.poseNo || recipe.pose.id}`,
        url: isFull ? recipe.pose.depthFullUrl : recipe.pose.depthThumbUrl,
        rawPath: isFull ? recipe.pose.rawDepthFullPath : recipe.pose.rawDepthThumbPath,
      },
    ];
  }

  // Load images BEFORE mutating the target canvas so concurrent React renders never interleave ctx transforms!
  const countCap = template === 'magazine' ? slots.length : 4;
  const loaded = await Promise.all(slots.slice(0, countCap).map((s) => loadSafeImage(s)));

  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, logicalW, logicalH);

  const pad = template === 'clean' ? 28 : 44;
  const headerH = showCaptions && template !== 'clean' ? 68 : 0;
  const gap = template === 'clean' ? 16 : 24;

  if (headerH > 0) {
    ctx.fillStyle = accent;
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('POSEEASY ATELIER · REFERENCE CONTACT SHEET', pad, pad + 18);
    ctx.fillStyle = muted;
    ctx.font = '500 16px "DM Sans", "Noto Sans SC", sans-serif';
    const metaText = `${recipe.mode === 'character' ? '角色卡模式' : '自由组合模式'} · ${recipe.aspectRatio} · ${slots.length} Refs`;
    const mw = ctx.measureText(metaText).width;
    ctx.fillText(metaText, logicalW - pad - mw, pad + 18);
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad, pad + 38);
    ctx.lineTo(logicalW - pad, pad + 38);
    ctx.stroke();
  }

  const innerX = pad;
  const innerY = pad + headerH;
  const innerW = logicalW - pad * 2;
  const innerH = logicalH - pad * 2 - headerH;

  if (slots.length === 0) {
    ctx.fillStyle = muted;
    ctx.font = '500 28px "DM Sans", "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('请先在图库或 3D 人偶工坊加入参考图', logicalW / 2, logicalH / 2);
    ctx.textAlign = 'left';
    return;
  }

  // Compute boxes for each template
  const boxes: { x: number; y: number; w: number; h: number }[] = [];
  if (template === 'magazine' && slots.length >= 2) {
    const leftW = Math.floor((innerW - gap) * 0.56);
    const rightW = innerW - gap - leftW;
    boxes.push({ x: innerX, y: innerY, w: leftW, h: innerH });
    const rest = slots.slice(1);
    const cellH = (innerH - gap * (rest.length - 1)) / rest.length;
    rest.forEach((_, idx) => {
      boxes.push({ x: innerX + leftW + gap, y: innerY + idx * (cellH + gap), w: rightW, h: cellH });
    });
  } else if (template === 'controlnet4') {
    const cols = 2;
    const rows = 2;
    const cw = (innerW - gap) / cols;
    const ch = (innerH - gap) / rows;
    for (let i = 0; i < Math.min(4, slots.length); i++) {
      boxes.push({ x: innerX + (i % 2) * (cw + gap), y: innerY + Math.floor(i / 2) * (ch + gap), w: cw, h: ch });
    }
  } else {
    const count = Math.min(4, slots.length);
    const cw = (innerW - gap * (count - 1)) / count;
    for (let i = 0; i < count; i++) {
      boxes.push({ x: innerX + i * (cw + gap), y: innerY, w: cw, h: innerH });
    }
  }

  boxes.forEach((box, idx) => {
    const slot = slots[idx];
    const img = loaded[idx];
    ctx.save();
    drawRoundedRect(ctx, box.x, box.y, box.w, box.h, template === 'clean' ? 8 : 18);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.lineWidth = template === 'clean' ? 1 : 2;
    ctx.strokeStyle = border;
    ctx.stroke();
    ctx.clip();

    const captionH = showCaptions && template !== 'clean' ? 76 : 0;
    const imgAreaH = box.h - captionH;
    if (img) {
      const isPoseOrChar = slot.tag.startsWith('POSE') || slot.tag.startsWith('3D POSE') || slot.tag.startsWith('CHARACTER');
      drawFitted(ctx, img, box.x + 8, box.y + 8, box.w - 16, imgAreaH - 16, isPoseOrChar ? 'contain' : 'cover');
    } else {
      ctx.fillStyle = muted;
      ctx.font = '500 20px "DM Sans", "Noto Sans SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('图片加载失败 (CORS)', box.x + box.w / 2, box.y + imgAreaH / 2);
      ctx.textAlign = 'left';
    }

    if (captionH > 0) {
      ctx.fillStyle = cardBg;
      ctx.fillRect(box.x, box.y + imgAreaH, box.w, captionH);
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(box.x, box.y + imgAreaH);
      ctx.lineTo(box.x + box.w, box.y + imgAreaH);
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.fillText(slot.tag, box.x + 18, box.y + imgAreaH + 28);

      ctx.fillStyle = ink;
      ctx.font = '500 17px "DM Sans", "Noto Sans SC", sans-serif';
      const maxChars = Math.max(8, Math.floor((box.w - 36) / 16));
      const truncated = slot.label.length > maxChars ? `${slot.label.slice(0, maxChars - 1)}…` : slot.label;
      ctx.fillText(truncated, box.x + 18, box.y + imgAreaH + 54);
    }
    ctx.restore();
  });
}
