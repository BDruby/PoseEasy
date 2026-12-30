import type { ApiProvider, ApiProviderConfig, ImageResolutionTier } from '../types';
import { OFFICIAL_PROXY_AI_HOSTS } from './constants';

export interface GenerateRequest {
  provider: ApiProvider;
  config: ApiProviderConfig;
  prompt: string;
  compositeDataUrl: string;
  aspectRatio: string;
}

function dataUrlToBase64(dataUrl: string): { mimeType: string; data: string } {
  const m = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!m) throw new Error('无效的图片 Data URL');
  return { mimeType: m[1], data: m[2] };
}

/**
 * Official provider hosts go through our same-origin `/api/ai-proxy` to prevent CORS blocks.
 * Custom third-party relay hosts are fetched directly so the server proxy stays strictly allowlisted (SSRF-safe).
 */
function buildFetchUrl(url: string): { url: string; usedProxy: boolean } {
  try {
    const parsed = new URL(url);
    if (OFFICIAL_PROXY_AI_HOSTS.has(parsed.hostname)) {
      return { url: `/api/ai-proxy?target=${encodeURIComponent(url)}`, usedProxy: true };
    }
  } catch { /* fall through */ }
  return { url, usedProxy: false };
}

function mapOpenAISize(aspectRatio: string, tier: ImageResolutionTier = '2K'): string {
  const isWide = aspectRatio === '16:9' || aspectRatio === '3:2' || aspectRatio === '4:3';
  const isTall = aspectRatio === '9:16' || aspectRatio === '2:3' || aspectRatio === '3:4';
  if (tier === '4K') {
    if (isWide) return '2048x1360';
    if (isTall) return '1360x2048';
    return '2048x2048';
  }
  if (isWide) return '1536x1024';
  if (isTall) return '1024x1536';
  return '1024x1024';
}

function mapQwenSize(aspectRatio: string, tier: ImageResolutionTier = '2K'): string {
  const isWide = aspectRatio === '16:9' || aspectRatio === '3:2' || aspectRatio === '4:3';
  const isTall = aspectRatio === '9:16' || aspectRatio === '2:3' || aspectRatio === '3:4';
  if (tier === '4K') {
    if (isWide) return '2048*1360';
    if (isTall) return '1360*2048';
    return '2048*2048';
  }
  if (tier === '1K') {
    if (isWide) return '1280*854';
    if (isTall) return '854*1280';
    return '1024*1024';
  }
  if (isWide) return '1536*1024';
  if (isTall) return '1024*1536';
  return '1280*1280';
}

export async function probeComfyUI(baseUrl: string): Promise<{ ok: boolean; endpoint: string; detail: string }> {
  const cleaned = baseUrl.trim().replace(/\/$/, '');
  const candidates = [...new Set([cleaned, '/comfy', 'http://127.0.0.1:8000', 'http://127.0.0.1:8188'].filter(Boolean))];
  for (const ep of candidates) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(`${ep}/system_stats`, { signal: controller.signal });
      clearTimeout(timer);
      if (res.ok) {
        const stats = await res.json().catch(() => ({})) as { system?: { comfyui_version?: string } };
        const ver = stats?.system?.comfyui_version ? ` v${stats.system.comfyui_version}` : '';
        return { ok: true, endpoint: ep, detail: `已连接本地 ComfyUI${ver}（${ep}）` };
      }
    } catch {
      /* try next candidate */
    }
  }
  return {
    ok: false,
    endpoint: cleaned || 'http://127.0.0.1:8000',
    detail: '未检测到本地 ComfyUI（已依次探测当前地址、8000、8188）。请启动服务并开启 --enable-cors-header "*"',
  };
}

export async function runImageGeneration(req: GenerateRequest): Promise<string> {
  const { provider, config, prompt, compositeDataUrl, aspectRatio } = req;
  const imageSize = config.imageSize || '2K';

  if (provider !== 'comfyui' && !config.apiKey.trim()) {
    throw new Error(`请先填写 ${provider.toUpperCase()} API Key，或直接免费复制 Prompt / 导出参考拼图使用`);
  }

  if (provider === 'gemini') {
    const endpoint = `${config.baseUrl.replace(/\/$/, '')}/v1beta/models/${config.model}:generateContent?key=${encodeURIComponent(config.apiKey.trim())}`;
    const img = dataUrlToBase64(compositeDataUrl);
    const { url } = buildFetchUrl(endpoint);
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              { inline_data: { mime_type: img.mimeType, data: img.data } },
            ],
          },
        ],
        generationConfig: {
          responseModalities: ['IMAGE', 'TEXT'],
          imageConfig: { aspectRatio, imageSize },
        },
      }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || `Gemini HTTP ${res.status}`);
    const parts = json?.candidates?.[0]?.content?.parts || [];
    const inline = parts.find(
      (p: { inlineData?: { data: string; mimeType?: string }; inline_data?: { data: string; mime_type?: string } }) =>
        p.inlineData || p.inline_data,
    );
    const data = inline?.inlineData?.data || inline?.inline_data?.data;
    const mime = inline?.inlineData?.mimeType || inline?.inline_data?.mime_type || 'image/png';
    if (!data) throw new Error('模型未返回图像数据，请检查模型名与 Key 权限');
    return `data:${mime};base64,${data}`;
  }

  if (provider === 'openai') {
    const endpoint = `${config.baseUrl.replace(/\/$/, '')}/v1/images/edits`;
    const { url } = buildFetchUrl(endpoint);
    const isLegacyV1 = /^gpt-image-1/.test(config.model);

    let res: Response;
    if (isLegacyV1) {
      const blob = await (await fetch(compositeDataUrl)).blob();
      const form = new FormData();
      form.append('model', config.model);
      form.append('prompt', prompt);
      form.append('image', blob, 'reference-sheet.png');
      form.append('size', mapOpenAISize(aspectRatio, '2K'));
      if (config.quality && config.quality !== 'auto') form.append('quality', config.quality);
      res = await fetch(url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${config.apiKey.trim()}` },
        body: form,
      });
    } else {
      // GPT Image 2.5 / 2.6 JSON API format
      res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: config.model,
          prompt,
          images: [{ image_url: compositeDataUrl }],
          size: mapOpenAISize(aspectRatio, imageSize),
          quality: config.quality || 'high',
          background: 'auto',
        }),
      });
    }

    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || `OpenAI HTTP ${res.status}`);
    const item = json?.data?.[0];
    if (item?.b64_json) return `data:image/png;base64,${item.b64_json}`;
    if (item?.url) return item.url;
    throw new Error('OpenAI 未返回图像结果');
  }

  if (provider === 'qwen') {
    const endpoint = `${config.baseUrl.replace(/\/$/, '')}/api/v1/services/aigc/multimodal-generation/generation`;
    const { url } = buildFetchUrl(endpoint);
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: config.model,
        input: {
          messages: [
            {
              role: 'user',
              content: [{ image: compositeDataUrl }, { text: prompt }],
            },
          ],
        },
        parameters: {
          watermark: false,
          size: mapQwenSize(aspectRatio, imageSize),
        },
      }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.message || `Qwen HTTP ${res.status}`);
    const imgUrl = json?.output?.choices?.[0]?.message?.content?.find((c: { image?: string }) => c.image)?.image;
    if (!imgUrl) throw new Error('Qwen 未返回图像 URL');
    return imgUrl;
  }

  if (provider === 'doubao') {
    const endpoint = `${config.baseUrl.replace(/\/$/, '')}/api/v3/images/generations`;
    const { url } = buildFetchUrl(endpoint);
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: config.model,
        prompt,
        image: compositeDataUrl,
        size: imageSize,
        watermark: false,
        response_format: 'b64_json',
      }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || `Doubao HTTP ${res.status}`);
    const item = json?.data?.[0];
    if (item?.b64_json) return `data:image/png;base64,${item.b64_json}`;
    if (item?.url) return item.url;
    throw new Error('Doubao 未返回图像结果');
  }

  // ComfyUI probe
  const probe = await probeComfyUI(config.baseUrl);
  if (!probe.ok) {
    throw new Error(probe.detail);
  }
  throw new Error(`${probe.detail}。当前网页端已确认服务在线，可导出高清参考拼板或复制 Prompt 接入您的本地工作流。`);
}
