import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { Readable } from 'node:stream';

const UPSTREAM_ORIGIN = 'https://ai-pose-gallery.anhao.app';
const ALLOWED_PROXY_HOSTS = new Set([
  'ai-pose-gallery.anhao.app',
  'charadb-2fi.pages.dev',
  'ai-costume-anime-gallery.pages.dev',
  'ai-costume-gallery.pages.dev',
  'ai-pose-gallery.pages.dev',
  'ai-pose-depth-gallery.pages.dev',
  'ai-portrait-gallery.pages.dev',
  'generativelanguage.googleapis.com',
  'api.openai.com',
  'dashscope.aliyuncs.com',
  'ark.cn-beijing.volces.com',
]);

const jsonMemCache = new Map<string, { body: Buffer; contentType: string; ts: number }>();
const JSON_CACHE_TTL_MS = 1000 * 60 * 30;

function poseEasyProxyPlugin(): Plugin {
  return {
    name: 'pose-easy-proxy',
    configureServer(server) {
      server.middlewares.use('/api/asset', async (req, res) => {
        try {
          const url = new URL(req.url || '/', 'http://localhost');
          const path = url.searchParams.get('path') || '';
          const externalUrl = url.searchParams.get('url') || '';

          let target: URL;
          if (externalUrl) {
            target = new URL(externalUrl);
            if (!['https:', 'http:'].includes(target.protocol) || !ALLOWED_PROXY_HOSTS.has(target.hostname)) {
              res.statusCode = 403;
              res.end('Host not allowed');
              return;
            }
          } else {
            const clean = path.replace(/^\/+/, '');
            if (!clean || clean.includes('..')) {
              res.statusCode = 400;
              res.end('Invalid path');
              return;
            }
            target = new URL(`${UPSTREAM_ORIGIN}/${clean}`);
          }

          const cacheKey = target.toString();
          const isJson = target.pathname.endsWith('.json');
          if (isJson) {
            const hit = jsonMemCache.get(cacheKey);
            if (hit && Date.now() - hit.ts < JSON_CACHE_TTL_MS) {
              res.statusCode = 200;
              res.setHeader('Content-Type', hit.contentType);
              res.setHeader('Cache-Control', 'public, max-age=3600');
              res.setHeader('Access-Control-Allow-Origin', '*');
              res.end(hit.body);
              return;
            }
          }

          const upstream = await fetch(target.toString(), {
            headers: {
              Accept: req.headers.accept || '*/*',
              'User-Agent': 'PoseEasy-Atelier/1.0',
            },
          });

          const contentType = upstream.headers.get('content-type') || (isJson ? 'application/json' : 'application/octet-stream');
          if (isJson && upstream.ok) {
            const buf = Buffer.from(await upstream.arrayBuffer());
            jsonMemCache.set(cacheKey, { body: buf, contentType, ts: Date.now() });
            res.statusCode = 200;
            res.setHeader('Content-Type', contentType);
            res.setHeader('Cache-Control', 'public, max-age=3600');
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.end(buf);
            return;
          }

          res.statusCode = upstream.status;
          res.setHeader('Content-Type', contentType);
          const cacheControl = upstream.headers.get('cache-control');
          res.setHeader('Cache-Control', cacheControl || 'public, max-age=86400');
          res.setHeader('Access-Control-Allow-Origin', '*');

          if (!upstream.body) {
            res.end();
            return;
          }
          const stream = Readable.fromWeb(upstream.body as never);
          stream.on('error', () => {
            if (!res.headersSent) res.statusCode = 502;
            res.end();
          });
          res.on('close', () => {
            stream.destroy();
          });
          stream.pipe(res);
        } catch (err) {
          res.statusCode = 502;
          res.end(err instanceof Error ? err.message : 'Proxy error');
        }
      });

      server.middlewares.use('/api/ai-proxy', async (req, res) => {
        if (req.method === 'OPTIONS') {
          res.statusCode = 204;
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.setHeader('Access-Control-Allow-Headers', '*');
          res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
          res.end();
          return;
        }
        try {
          const url = new URL(req.url || '/', 'http://localhost');
          const targetStr = url.searchParams.get('target') || '';
          const target = new URL(targetStr);
          if (!ALLOWED_PROXY_HOSTS.has(target.hostname)) {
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
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), poseEasyProxyPlugin()],
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          react: ['react', 'react-dom'],
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/comfy': {
        target: process.env.COMFYUI_URL || 'http://127.0.0.1:8000',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/comfy/, ''),
      },
    },
  },
});
