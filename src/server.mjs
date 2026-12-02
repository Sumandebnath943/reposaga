import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadEnvFile } from './env.mjs';
import { analyzeRepository } from './analyzer.mjs';
import { getDemoStory } from './demo-story.mjs';
import { buildStandaloneHtml } from './exporter.mjs';
import { AI_PROVIDERS, scriptComicWithAi, scriptSingleArcWithAi, testAiConnection } from './ai-writer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

let cachedGhToken = undefined;
function getLocalGitHubToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN.trim();
  if (cachedGhToken !== undefined) return cachedGhToken;
  try {
    cachedGhToken = execFileSync('gh', ['auth', 'token'], { encoding: 'utf8', windowsHide: true, timeout: 4000 }).trim();
  } catch {
    cachedGhToken = '';
  }
  return cachedGhToken;
}

// Authenticated GitHub proxy for local server mode (5,000 req/hr instead of 60 req/hr!)
async function fetchGitHubRepoDeep(owner, repo) {
  const token = getLocalGitHubToken();
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'RepoSaga-Local',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const [repoRes, readmeRes, pkgRes, page1Res] = await Promise.all([
    fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers }),
    fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, { headers }).catch(() => null),
    fetch(`https://api.github.com/repos/${owner}/${repo}/contents/package.json`, { headers }).catch(() => null),
    fetch(`https://api.github.com/repos/${owner}/${repo}/commits?per_page=100&page=1`, { headers }),
  ]);

  if (!repoRes.ok) {
    if (repoRes.status === 404) throw new Error(`GitHub repo not found: ${owner}/${repo}`);
    if (repoRes.status === 403) throw new Error('GitHub API rate limit reached.');
    throw new Error(`GitHub API error (${repoRes.status})`);
  }
  if (!page1Res.ok) throw new Error(`Could not load commits (${page1Res.status})`);

  const repoInfo = await repoRes.json();
  let commits = await page1Res.json();
  if (!Array.isArray(commits) || commits.length === 0) throw new Error('This repository has no commits.');

  // Paginate up to 500 commits
  if (commits.length === 100) {
    for (let page = 2; page <= 5; page++) {
      const r = await fetch(`https://api.github.com/repos/${owner}/${repo}/commits?per_page=100&page=${page}`, { headers });
      if (!r.ok) break;
      const chunk = await r.json();
      if (!Array.isArray(chunk) || chunk.length === 0) break;
      commits = commits.concat(chunk);
      if (chunk.length < 100) break;
    }
  }

  let readme = '';
  if (readmeRes && readmeRes.ok) {
    try {
      const rd = await readmeRes.json();
      if (rd.content) readme = Buffer.from(rd.content, 'base64').toString('utf8').slice(0, 2600);
    } catch {}
  }

  let pkgDescription = '';
  let frameworks = [];
  if (pkgRes && pkgRes.ok) {
    try {
      const pd = await pkgRes.json();
      if (pd.content) {
        const pkg = JSON.parse(Buffer.from(pd.content, 'base64').toString('utf8'));
        pkgDescription = pkg.description || '';
        frameworks = Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) }).slice(0, 12);
      }
    } catch {}
  }

  // Fetch diff stats for up to 10 evenly spread key commits (fast & well within 5,000 req/hr!)
  const ordered = commits.slice().reverse();
  const keyIndices = new Set([0, ordered.length - 1]);
  const step = Math.max(1, Math.floor(ordered.length / 9));
  for (let i = 0; i < ordered.length && keyIndices.size < Math.min(10, ordered.length); i += step) {
    keyIndices.add(i);
  }

  const details = {};
  await Promise.all(
    Array.from(keyIndices).map(async (idx) => {
      const sha = ordered[idx].sha;
      try {
        const r = await fetch(`https://api.github.com/repos/${owner}/${repo}/commits/${sha}`, { headers });
        if (r.ok) {
          const d = await r.json();
          details[sha] = {
            stats: d.stats || {},
            files: (d.files || []).slice(0, 10).map((f) => ({
              filename: f.filename,
              additions: f.additions || 0,
              deletions: f.deletions || 0,
              status: f.status,
            })),
          };
        }
      } catch {}
    })
  );

  return {
    repoInfo: {
      name: repoInfo.name,
      full_name: repoInfo.full_name,
      description: repoInfo.description,
      language: repoInfo.language,
      default_branch: repoInfo.default_branch,
    },
    readme,
    pkgDescription,
    frameworks,
    commits,
    details,
  };
}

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

      if (req.method === 'POST' && pathname === '/api/github') {
        loadEnvFile();
        const raw = await readBody(req);
        const parsed = JSON.parse(raw || '{}');
        if (!parsed.owner || !parsed.repo) {
          return sendJson(res, 400, { error: 'Missing owner/repo' });
        }
        try {
          const data = await fetchGitHubRepoDeep(parsed.owner, parsed.repo);
          return sendJson(res, 200, data);
        } catch (err) {
          return sendJson(res, 400, { error: err.message });
        }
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

      if (req.method === 'POST' && pathname === '/api/ai/arc') {
        loadEnvFile();
        const raw = await readBody(req);
        const parsed = JSON.parse(raw || '{}');
        if (!parsed.story || typeof parsed.arcIndex !== 'number') {
          return sendJson(res, 400, { error: 'Missing story or arcIndex.' });
        }
        try {
          const result = await scriptSingleArcWithAi(parsed.story, parsed.arcIndex, parsed.config || {}, parsed.continuity || {});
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
