import type { IncomingMessage, ServerResponse } from 'node:http';

const ALLOWED_AI_HOSTS = new Set([
  'generativelanguage.googleapis.com',
  'api.openai.com',
  'dashscope.aliyuncs.com',
  'ark.cn-beijing.volces.com',
]);

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
    res.end();
    return;
  }

  try {
    const reqUrl = new URL(req.url || '/', 'http://localhost');
    const targetStr = reqUrl.searchParams.get('target') || '';
    const target = new URL(targetStr);
    if (!['https:'].includes(target.protocol) || !ALLOWED_AI_HOSTS.has(target.hostname)) {
      res.statusCode = 403;
      res.end('Target host not allowed');
      return;
    }

    const chunks: Buffer[] = [];
    for await (const chunk of req) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }

    const forwardHeaders: Record<string, string> = {};
    for (const [k, v] of Object.entries(req.headers)) {
      if (!v || ['host', 'connection', 'origin', 'referer', 'content-length'].includes(k.toLowerCase())) continue;
      forwardHeaders[k] = Array.isArray(v) ? v.join(',') : v;
    }

    const upstream = await fetch(target.toString(), {
      method: req.method || 'POST',
      headers: forwardHeaders,
      body: chunks.length > 0 && req.method !== 'GET' ? Buffer.concat(chunks) : undefined,
    });

    res.statusCode = upstream.status;
    const ct = upstream.headers.get('content-type');
    if (ct) res.setHeader('Content-Type', ct);
    res.setHeader('Access-Control-Allow-Origin', '*');
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.end(buf);
  } catch (err) {
    res.statusCode = 502;
    res.end(err instanceof Error ? err.message : 'AI proxy error');
  }
}
