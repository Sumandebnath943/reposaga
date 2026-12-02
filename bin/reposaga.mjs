#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { loadEnvFile } from '../src/env.mjs';
import { analyzeRepository } from '../src/analyzer.mjs';
import { getDemoStory } from '../src/demo-story.mjs';
import { buildStandaloneHtml } from '../src/exporter.mjs';
import { startServer } from '../src/server.mjs';

loadEnvFile();

const args = process.argv.slice(2);
let repoPath = null;
let exportPath = null;
let port = 4173;

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--export' || arg === '-o') {
    exportPath = args[++i];
  } else if (arg === '--port' || arg === '-p') {
    port = parseInt(args[++i], 10) || 4173;
  } else if (arg === '--help' || arg === '-h') {
    console.log(`
RepoSaga — Explain It Like My Repo (100% Free Procedural Git Comic)

Usage:
  node bin/reposaga.mjs [repo-path] [--port 4173]
  node bin/reposaga.mjs [repo-path] --export story.html

Examples:
  node bin/reposaga.mjs                       # Start interactive UI with Demo Chronicle
  node bin/reposaga.mjs C:\\code\\my-app         # Start UI preloaded with your repo
  node bin/reposaga.mjs . --export comic.html # Export a single offline HTML comic book
`);
    process.exit(0);
  } else if (!arg.startsWith('-')) {
    repoPath = arg;
  }
}

if (exportPath) {
  const story = repoPath ? analyzeRepository(repoPath) : getDemoStory();
  const html = buildStandaloneHtml(story);
  const out = path.resolve(exportPath);
  fs.writeFileSync(out, html, 'utf8');
  console.log(`✓ Exported standalone RepoSaga comic (${story.meta.repoName}) to: ${out}`);
  process.exit(0);
}

const { url } = await startServer({ port, initialRepoPath: repoPath });
console.log(`\n★ RepoSaga is running at ${url}`);
console.log(`  100% free & offline procedural comic engine. Press Ctrl+C to stop.\n`);
