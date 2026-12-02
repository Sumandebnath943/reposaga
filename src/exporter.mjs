import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../public');

function safeJsonForScript(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

export function buildStandaloneHtml(story) {
  const indexHtml = fs.readFileSync(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
  const stylesCss = fs.readFileSync(path.join(PUBLIC_DIR, 'styles.css'), 'utf8');
  const engineJs = fs.readFileSync(path.join(PUBLIC_DIR, 'comic-engine.js'), 'utf8');
  const storyCraftJs = fs.readFileSync(path.join(PUBLIC_DIR, 'story-craft.js'), 'utf8');
  const ghJs = fs.readFileSync(path.join(PUBLIC_DIR, 'github-analyzer.js'), 'utf8');
  const appJs = fs.readFileSync(path.join(PUBLIC_DIR, 'app.js'), 'utf8');

  const safeTitle = String(story?.meta?.repoName || 'RepoSaga').replace(/[<>]/g, '');

  let bundled = indexHtml.replace(
    /<title>.*?<\/title>/,
    `<title>RepoSaga — ${safeTitle} Chronicle</title>`
  );

  bundled = bundled.replace(
    /<link rel="stylesheet" href="\.?\/styles\.css" \/>/,
    `<style>\n${stylesCss}\n</style>`
  );

  bundled = bundled.replace(
    /<script src="\.?\/comic-engine\.js"><\/script>\s*<script src="\.?\/story-craft\.js"><\/script>\s*<script src="\.?\/github-analyzer\.js"><\/script>\s*<script src="\.?\/app\.js"><\/script>/,
    `<script>window.__REPOSAGA_EMBEDDED_STORY__ = ${safeJsonForScript(story)};</script>\n  <script>\n${engineJs}\n</script>\n  <script>\n${storyCraftJs}\n</script>\n  <script>\n${ghJs}\n</script>\n  <script>\n${appJs}\n</script>`
  );

  return bundled;
}
