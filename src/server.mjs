import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnvFile } from './env.mjs';
import { analyzeRepository } from './analyzer.mjs';
import { getDemoStory } from './demo-story.mjs';
import { buildStandaloneHtml } from './exporter.mjs';
import { AI_PROVIDERS, scriptComicWithAi, testAiConnection } from './ai-writer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 20 * 1024 * 1024) {
        reject(new Error('Request payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

export function startServer({ port = 4173, initialRepoPath = null } = {}) {
  let initialStory = getDemoStory();
  if (initialRepoPath) {
    try {
      initialStory = analyzeRepository(initialRepoPath);
    } catch (err) {
      console.warn(`[RepoSaga] Could not analyze initial repo (${err.message}); falling back to Demo Chronicle.`);
    }
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = url.pathname;

      if (req.method === 'GET' && pathname === '/api/initial') {
        return sendJson(res, 200, initialStory);
      }

      if (req.method === 'GET' && pathname === '/api/demo') {
        return sendJson(res, 200, getDemoStory());
      }

      if (req.method === 'POST' && pathname === '/api/analyze') {
        const raw = await readBody(req);
        const parsed = JSON.parse(raw || '{}');
        if (!parsed.repoPath || typeof parsed.repoPath !== 'string') {
          return sendJson(res, 400, { error: 'Please provide a local repository path.' });
        }
        try {
          const story = analyzeRepository(parsed.repoPath);
          return sendJson(res, 200, story);
        } catch (err) {
          return sendJson(res, 400, { error: err.message });
        }
      }

      if (req.method === 'GET' && pathname === '/api/ai/providers') {
        loadEnvFile();
        return sendJson(res, 200, {
          providers: AI_PROVIDERS,
          envKeys: {
            openrouter: Boolean(process.env.OPENROUTER_API_KEY),
            cloudflare: Boolean(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN),
          },
          defaultModel: process.env.OPENROUTER_MODEL || 'openrouter/free',
        });
      }

      if (req.method === 'POST' && pathname === '/api/ai/test') {
        loadEnvFile();
        const raw = await readBody(req);
        const parsed = JSON.parse(raw || '{}');
        try {
          const result = await testAiConnection(parsed);
          return sendJson(res, 200, result);
        } catch (err) {
          return sendJson(res, 400, { error: err.message });
        }
      }

      if (req.method === 'POST' && pathname === '/api/ai/rewrite') {
        loadEnvFile();
        const raw = await readBody(req);
        const parsed = JSON.parse(raw || '{}');
        if (!parsed.story) {
          return sendJson(res, 400, { error: 'No story provided to rewrite.' });
        }
        try {
          const enhanced = await scriptComicWithAi(parsed.story, parsed.config || {});
          return sendJson(res, 200, enhanced);
        } catch (err) {
          return sendJson(res, 400, { error: err.message });
        }
      }

      if (req.method === 'POST' && pathname === '/api/export') {
        const raw = await readBody(req);
        const parsed = JSON.parse(raw || '{}');
        const story = parsed.story || initialStory;
        const html = buildStandaloneHtml(story);
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
        });
        return res.end(html);
      }

      // Static files from public/
      const targetFile = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const fullPath = path.resolve(PUBLIC_DIR, targetFile);
      if (!fullPath.startsWith(PUBLIC_DIR) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Not found');
      }

      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      fs.createReadStream(fullPath).pipe(res);
    } catch (err) {
      sendJson(res, 500, { error: err.message || 'Internal server error' });
    }
  });

  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(port, '127.0.0.1', () => {
      const addr = server.address();
      const actualPort = typeof addr === 'object' && addr ? addr.port : port;
      resolve({ server, port: actualPort, url: `http://127.0.0.1:${actualPort}` });
    });
  });
}
