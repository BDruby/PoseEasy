import type { IncomingMessage, ServerResponse } from 'node:http';

const UPSTREAM_ORIGIN = 'https://ai-pose-gallery.anhao.app';
const ALLOWED_PROXY_HOSTS = new Set([
  'ai-pose-gallery.anhao.app',
  'charadb-2fi.pages.dev',
  'ai-costume-anime-gallery.pages.dev',
  'ai-costume-gallery.pages.dev',
  'ai-pose-gallery.pages.dev',
  'ai-pose-depth-gallery.pages.dev',
  'ai-portrait-gallery.pages.dev',
]);

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.end();
    return;
  }

  try {
    const reqUrl = new URL(req.url || '/', 'http://localhost');
    const pathParam = reqUrl.searchParams.get('path') || '';
    const externalUrl = reqUrl.searchParams.get('url') || '';

    let target: URL;
    if (externalUrl) {
      target = new URL(externalUrl);
      if (!['https:', 'http:'].includes(target.protocol) || !ALLOWED_PROXY_HOSTS.has(target.hostname)) {
        res.statusCode = 403;
        res.end('Host not allowed');
        return;
      }
    } else {
      const clean = pathParam.replace(/^\/+/, '');
      if (!clean || clean.includes('..')) {
        res.statusCode = 400;
        res.end('Invalid path');
        return;
      }
      target = new URL(`${UPSTREAM_ORIGIN}/${clean}`);
    }

    const upstream = await fetch(target.toString(), {
      headers: {
        Accept: typeof req.headers.accept === 'string' ? req.headers.accept : '*/*',
        'User-Agent': 'PoseEasy-Atelier/1.0',
      },
    });

    const isJson = target.pathname.endsWith('.json');
    const contentType = upstream.headers.get('content-type') || (isJson ? 'application/json' : 'application/octet-stream');
    const buf = Buffer.from(await upstream.arrayBuffer());

    res.statusCode = upstream.status;
    res.setHeader('Content-Type', contentType);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader(
      'Cache-Control',
      upstream.ok
        ? isJson
          ? 'public, s-maxage=3600, stale-while-revalidate=86400'
          : 'public, max-age=86400, s-maxage=604800, immutable'
        : 'no-store',
    );
    res.end(buf);
  } catch (err) {
    res.statusCode = 502;
    res.end(err instanceof Error ? err.message : 'Proxy error');
  }
}
