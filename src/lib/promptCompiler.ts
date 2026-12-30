import type { PromptFormat, RecipeState } from '../types';
import { LENS_OPTIONS, LIGHTING_OPTIONS, STYLE_PRESETS } from './constants';

const ANGLE_EN: Record<string, string> = {
  正面: 'front view',
  斜侧: 'three-quarter view',
  侧面: 'side profile view',
  俯视: 'high-angle overhead view',
  仰视: 'low-angle upward view',
  背面: 'back view',
};

export function compilePrompt(recipe: RecipeState, format: PromptFormat): string {
  const style = STYLE_PRESETS.find((s) => s.id === recipe.stylePreset) || STYLE_PRESETS[0];
  const lighting = LIGHTING_OPTIONS.find((l) => l.id === recipe.lighting) || LIGHTING_OPTIONS[0];
  const lens = LENS_OPTIONS.find((l) => l.id === recipe.lens) || LENS_OPTIONS[2];

  const isChar = recipe.mode === 'character';
  const activeCostume = isChar ? recipe.characterCostumeOverride : recipe.costume;

  if (format === 'json') {
    return JSON.stringify(
      {
        mode: recipe.mode,
        aspect_ratio: recipe.aspectRatio,
        style_preset: style.id,
        lighting: lighting.id,
        lens: lens.id,
        anti_grid_lock: recipe.antiGridLock,
        references: {
          character_card: isChar && recipe.character ? {
            id: recipe.character.id,
            name: recipe.character.name,
            title: recipe.character.title,
            outfit: recipe.character.outfitSummary,
            palette: recipe.character.palette,
            image: recipe.character.fullUrl,
          } : null,
          portrait: !isChar && recipe.portrait ? {
            id: recipe.portrait.id,
            hairstyle: recipe.portrait.hairstyle,
            hair_length: recipe.portrait.hairLength,
            image: recipe.portrait.fullUrl,
          } : null,
          costume: activeCostume ? {
            id: activeCostume.id,
            title: activeCostume.title,
            en_prompt: activeCostume.enPrompt,
            source: activeCostume.source,
            image: activeCostume.fullUrl,
          } : null,
          pose: recipe.customPose
            ? {
                type: '3d-mannequin',
                label: recipe.customPose.label,
                render_pass: recipe.customPose.renderMode,
                lens_mm: recipe.customPose.lensMm,
              }
            : recipe.pose
              ? {
                  id: recipe.pose.id,
                  name: recipe.pose.name,
                  angle: recipe.pose.angle,
                  use_depth: recipe.poseUseDepth,
                  image: recipe.poseUseDepth ? recipe.pose.depthFullUrl : recipe.pose.fullUrl,
                }
              : null,
          extra_count: recipe.extras.length,
        },
        notes: recipe.customNotes.trim() || undefined,
      },
      null,
      2,
    );
  }

  if (format === 'tags') {
    const tags: string[] = ['masterpiece', 'best quality', 'highres'];
    if (style.tags) tags.push(style.tags);
    if (isChar && recipe.character) {
      tags.push(recipe.character.gender === '男' ? '1boy, solo' : '1girl, solo');
      if (recipe.character.style === '二次元') tags.push('anime character');
      if (!activeCostume) tags.push('consistent character design');
    } else if (recipe.portrait) {
      tags.push('1girl, solo, detailed face');
    }
    if (activeCostume?.enPrompt) {
      tags.push(activeCostume.enPrompt);
    }
    if (recipe.pose) {
      tags.push(ANGLE_EN[recipe.pose.angle] || 'dynamic angle');
      tags.push('dynamic pose');
    }
    if (recipe.customPose) {
      tags.push('custom 3d pose reference');
    }
    tags.push(lens.id === '24mm' ? 'wide angle, foreshortening' : lens.id === '85mm' || lens.id === '135mm' ? 'portrait, depth of field' : 'natural perspective');
    if (recipe.antiGridLock) {
      tags.push('single image, full scene, no grid, no turnaround sheet, no text');
    }
    if (recipe.customNotes.trim()) tags.push(recipe.customNotes.trim());
    return tags.join(', ');
  }

  if (format === 'en') {
    const lines: string[] = [];
    let idx = 1;
    lines.push('Generate one single cohesive finished image by strictly combining the attached reference images:');
    if (isChar && recipe.character) {
      lines.push(
        `${idx}. Identity & Outfit Reference (Image ${idx}): keep exact face, hair (${recipe.character.hairstyle}), body proportions (${recipe.character.height || 'natural'}), and ${
          activeCostume ? 'core facial identity' : `full outfit (${recipe.character.outfitSummary || recipe.character.title})`
        } from character sheet ${recipe.character.id} (${recipe.character.name}).`,
      );
      idx++;
    } else if (recipe.portrait) {
      lines.push(
        `${idx}. Face & Hair Reference (Image ${idx}): strictly match facial features, expression vibe, and ${recipe.portrait.hairLength} hairstyle (${recipe.portrait.hairstyle}) from portrait ${recipe.portrait.id}.`,
      );
      idx++;
    }
    if (activeCostume) {
      lines.push(
        `${idx}. Wardrobe Reference (Image ${idx}): dress the subject in ${activeCostume.enPrompt || activeCostume.title}, accurately preserving silhouette, layering, colors, and fabric textures.`,
      );
      idx++;
    }
    if (recipe.customPose) {
      lines.push(
        `${idx}. Pose & Framing Reference (Image ${idx}): follow the exact 3D mannequin pose (${recipe.customPose.label}, ${recipe.customPose.angleLabel}, ${recipe.customPose.renderMode} pass) captured at ${recipe.customPose.lensMm}mm.`,
      );
      idx++;
    } else if (recipe.pose) {
      lines.push(
        `${idx}. Pose & Camera Reference (Image ${idx}): follow the exact body pose (${recipe.pose.name}, ${ANGLE_EN[recipe.pose.angle] || recipe.pose.angle}) from the ${recipe.poseUseDepth ? 'depth map' : 'mannequin wireframe'} ${recipe.pose.poseNo || recipe.pose.id}.`,
      );
      idx++;
    }
    if (recipe.extras.length > 0) {
      lines.push(`Additional visual references (${recipe.extras.length}): integrate mood, props, or background elements naturally.`);
    }
    lines.push('');
    lines.push(`Style: ${style.en}.`);
    lines.push(`Lighting & Lens: ${lighting.en}, ${lens.en}. Target aspect ratio ${recipe.aspectRatio}.`);
    if (recipe.antiGridLock) {
      lines.push('Output rules: Render ONE unified full-frame artwork ONLY. Do NOT reproduce multi-view turnaround grids, flat-lay outfit breakdowns, color swatch bars, white mannequin lines, depth grayscale shading, labels, or watermarks.');
    }
    if (recipe.customNotes.trim()) {
      lines.push(`Extra direction: ${recipe.customNotes.trim()}`);
    }
    return lines.join('\n');
  }

  // Default: zh
  const lines: string[] = [];
  let idx = 1;
  lines.push('请严格参考以下输入图像，融合生成一张完整、自然、统一的单幅成品画面：');
  if (isChar && recipe.character) {
    lines.push(
      `${idx}. 角色设定主参考（图 ${idx}｜${recipe.character.id} ${recipe.character.name}）：保持面部五官、气质与发型（${recipe.character.hairstyle}）高度一致${
        activeCostume ? '；本次服装改用下方叠加穿搭参考替换。' : `，完整穿戴其套装穿搭：${recipe.character.outfitSummary || recipe.character.title}，配色遵循 ${recipe.character.palette.join(' / ')}。`
      }`,
    );
    idx++;
  } else if (recipe.portrait) {
    lines.push(
      `${idx}. 人像与发型参考（图 ${idx}｜${recipe.portrait.id}）：严格还原人物五官辨识度、神态氛围及「${recipe.portrait.hairLength} · ${recipe.portrait.hairstyle}」发型轮廓。`,
    );
    idx++;
  }
  if (activeCostume) {
    lines.push(
      `${idx}. 服装穿搭参考（图 ${idx}｜${activeCostume.id}）：准确还原「${activeCostume.title}」的版型层次、材质光泽、配色细节与鞋履配饰。`,
    );
    idx++;
  }
  if (recipe.customPose) {
    lines.push(
      `${idx}. 自定义 3D 素体姿势参考（图 ${idx}｜${recipe.customPose.label} · ${recipe.customPose.angleLabel} · ${recipe.customPose.lensMm}mm）：严格按照参考图的躯干扭转、四肢角度、手势与镜头透视构图。`,
    );
    idx++;
  } else if (recipe.pose) {
    lines.push(
      `${idx}. 动作姿势参考（图 ${idx}｜${recipe.pose.poseNo || recipe.pose.id} ${recipe.pose.name} · ${recipe.pose.angle} · ${recipe.poseUseDepth ? 'Depth 深度图' : '素体白模'}）：严格匹配身体重心、四肢透视、头颈朝向与镜头机位。`,
    );
    idx++;
  }
  if (recipe.extras.length > 0) {
    lines.push(`附加参考图（共 ${recipe.extras.length} 张）：自然融合其中的道具、光影氛围或环境元素。`);
  }
  lines.push('');
  lines.push(`画面风格：${style.zh}。`);
  lines.push(`布光与镜头：${lighting.zh}；${lens.zh}；画幅比例 ${recipe.aspectRatio}。`);
  if (recipe.antiGridLock) {
    lines.push('成片约束：仅输出唯一一幅完整场景成片，严禁出现三视图分格、服装拆解人台、色卡条、白模线稿、深度灰阶、编号文字或水印边框。');
  }
  if (recipe.customNotes.trim()) {
    lines.push(`补充要求：${recipe.customNotes.trim()}`);
  }
  return lines.join('\n');
}
