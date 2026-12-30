import { MCP_ENDPOINT } from './constants';

export interface McpCallResponse {
  ok: boolean;
  latencyMs: number;
  status: number;
  rawRequest: unknown;
  rawResponse: unknown;
  parsedTextJson: unknown | null;
  previewImages: { mimeType: string; data: string }[];
  error?: string;
}

export async function callMcpTool(name: string, args: Record<string, unknown>): Promise<McpCallResponse> {
  const rawRequest = {
    jsonrpc: '2.0',
    id: Date.now(),
    method: 'tools/call',
    params: {
      name,
      arguments: args,
    },
  };
  const started = performance.now();
  try {
    const res = await fetch(MCP_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify(rawRequest),
    });
    const latencyMs = Math.round(performance.now() - started);
    const text = await res.text();
    let json: Record<string, unknown> | null = null;
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      const dataLine = text.split('\n').find((l) => l.startsWith('data:'));
      if (dataLine) json = JSON.parse(dataLine.slice(5).trim()) as Record<string, unknown>;
    }

    const result = json?.result as { content?: Array<{ type: string; text?: string; data?: string; mimeType?: string }> } | undefined;
    const content = Array.isArray(result?.content) ? result.content : [];
    const textBlock = content.find((c) => c.type === 'text' && typeof c.text === 'string');
    let parsedTextJson: unknown | null = null;
    if (textBlock?.text) {
      try {
        parsedTextJson = JSON.parse(textBlock.text);
      } catch {
        parsedTextJson = textBlock.text;
      }
    }
    const previewImages = content
      .filter((c) => c.type === 'image' && c.data && c.mimeType)
      .map((c) => ({ mimeType: c.mimeType as string, data: c.data as string }));

    return {
      ok: res.ok && !json?.error,
      latencyMs,
      status: res.status,
      rawRequest,
      rawResponse: json ?? text,
      parsedTextJson,
      previewImages,
      error: json?.error ? JSON.stringify(json.error) : (!res.ok ? `HTTP ${res.status}` : undefined),
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Math.round(performance.now() - started),
      status: 0,
      rawRequest,
      rawResponse: null,
      parsedTextJson: null,
      previewImages: [],
      error: err instanceof Error ? err.message : '网络请求失败',
    };
  }
}

export async function pingMcpMeta(): Promise<{ ok: boolean; latencyMs: number; meta: unknown }> {
  const started = performance.now();
  try {
    const res = await fetch(MCP_ENDPOINT, { method: 'GET' });
    const meta = await res.json();
    return { ok: res.ok, latencyMs: Math.round(performance.now() - started), meta };
  } catch (err) {
    return { ok: false, latencyMs: Math.round(performance.now() - started), meta: { error: String(err) } };
  }
}
