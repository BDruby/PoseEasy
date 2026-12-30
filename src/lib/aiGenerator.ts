import type { ApiProvider, ApiProviderConfig } from '../types';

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

function proxyTarget(url: string): string {
  return `/api/ai-proxy?target=${encodeURIComponent(url)}`;
}

export async function runImageGeneration(req: GenerateRequest): Promise<string> {
  const { provider, config, prompt, compositeDataUrl, aspectRatio } = req;

  if (provider !== 'comfyui' && !config.apiKey.trim()) {
    throw new Error(`请先填写 ${provider.toUpperCase()} API Key，或直接免费复制 Prompt / 导出参考拼图使用`);
  }

  if (provider === 'gemini') {
    const endpoint = `${config.baseUrl.replace(/\/$/, '')}/v1beta/models/${config.model}:generateContent?key=${encodeURIComponent(config.apiKey.trim())}`;
    const img = dataUrlToBase64(compositeDataUrl);
    const res = await fetch(proxyTarget(endpoint), {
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
          imageConfig: { aspectRatio },
        },
      }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || `Gemini HTTP ${res.status}`);
    const parts = json?.candidates?.[0]?.content?.parts || [];
    const inline = parts.find((p: { inlineData?: { data: string; mimeType?: string }; inline_data?: { data: string; mime_type?: string } }) => p.inlineData || p.inline_data);
    const data = inline?.inlineData?.data || inline?.inline_data?.data;
    const mime = inline?.inlineData?.mimeType || inline?.inline_data?.mime_type || 'image/png';
    if (!data) throw new Error('模型未返回图像数据，请检查模型名与权限');
    return `data:${mime};base64,${data}`;
  }

  if (provider === 'openai') {
    const endpoint = `${config.baseUrl.replace(/\/$/, '')}/v1/images/edits`;
    const blob = await (await fetch(compositeDataUrl)).blob();
    const form = new FormData();
    form.append('model', config.model);
    form.append('prompt', prompt);
    form.append('image', blob, 'reference-sheet.png');
    form.append('size', aspectRatio === '16:9' || aspectRatio === '3:2' ? '1536x1024' : aspectRatio === '1:1' ? '1024x1024' : '1024x1536');
    const res = await fetch(proxyTarget(endpoint), {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.apiKey.trim()}` },
      body: form,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || `OpenAI HTTP ${res.status}`);
    const item = json?.data?.[0];
    if (item?.b64_json) return `data:image/png;base64,${item.b64_json}`;
    if (item?.url) return item.url;
    throw new Error('OpenAI 未返回图像结果');
  }

  if (provider === 'qwen') {
    const endpoint = `${config.baseUrl.replace(/\/$/, '')}/api/v1/services/aigc/multimodal-generation/generation`;
    const res = await fetch(proxyTarget(endpoint), {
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
        parameters: { watermark: false },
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
    const res = await fetch(proxyTarget(endpoint), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: config.model,
        prompt,
        image: compositeDataUrl,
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
  const base = config.baseUrl.replace(/\/$/, '') || '/comfy';
  const stats = await fetch(`${base}/system_stats`);
  if (!stats.ok) {
    throw new Error(`未检测到本地 ComfyUI 服务（${base}），请先启动 ComfyUI 并开启 --enable-cors-header "*"`);
  }
  throw new Error('已检测到本地 ComfyUI 在线！请导出参考拼图或复制 Prompt 接入您的本地工作流。');
}
