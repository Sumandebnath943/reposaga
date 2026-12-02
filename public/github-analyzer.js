// RepoSaga Browser-Side Public GitHub Analyzer + Static Demo Fallback + Direct OpenRouter AI Client
// Enables RepoSaga to run 100% statically on GitHub Pages with zero backend!

(function (global) {
  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h >>> 0);
  }

  function basename(p) {
    return String(p || '').split(/[\\/]/).pop() || 'file';
  }

  function extname(p) {
    const b = basename(p);
    const idx = b.lastIndexOf('.');
    return idx > 0 ? b.slice(idx).toLowerCase() : '';
  }

  function truncate(text, max) {
    if (!text) return '';
    return text.length > max ? text.slice(0, max - 1) + '…' : text;
  }

  function toRoman(n) {
    return ['I', 'II', 'III', 'IV', 'V', 'VI'][n - 1] || String(n);
  }

  function classifyArchetype(filePath) {
    const lower = filePath.toLowerCase();
    const base = basename(lower);
    const ext = extname(lower);
    if (base.includes('test') || base.includes('spec')) return { role: 'Test Sentinel', icon: 'shield', color: '#2B8A3E' };
    if (['.css', '.scss', '.sass', '.less'].includes(ext)) return { role: 'Style Artist', icon: 'brush', color: '#D6336C' };
    if (['.tsx', '.jsx', '.vue', '.svelte', '.html'].includes(ext)) return { role: 'UI Illusionist', icon: 'wand', color: '#1C7ED6' };
    if (['.sql', '.prisma', '.graphql'].includes(ext) || lower.includes('schema')) return { role: 'Data Vault-Keeper', icon: 'vault', color: '#7048E8' };
    if (['.json', '.yaml', '.yml', '.toml'].includes(ext) || base.includes('config')) return { role: 'Config Architect', icon: 'gear', color: '#E67700' };
    if (['.md', '.mdx', '.txt'].includes(ext)) return { role: 'Lore Chronicler', icon: 'scroll', color: '#5C940D' };
    if (['.py', '.go', '.rs', '.java', '.cs', '.rb', '.cpp', '.c'].includes(ext)) return { role: 'Backend Knight', icon: 'sword', color: '#C92A2A' };
    if (['.ts', '.js', '.mjs', '.cjs'].includes(ext)) return { role: 'Core Weaver', icon: 'spark', color: '#1971C2' };
    return { role: 'Mystery Artifact', icon: 'orb', color: '#495057' };
  }

  function parseGitHubRef(input) {
    const trimmed = String(input || '').trim();
    if (!trimmed) return null;
    // Ignore Windows drive paths or relative paths
    if (/^[a-zA-Z]:[\\/]/.test(trimmed) || trimmed.startsWith('.') || trimmed.startsWith('/') || trimmed.includes('\\')) {
      return null;
    }
    const urlMatch = trimmed.match(/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git|\/|$)/i);
    if (urlMatch) return { owner: urlMatch[1], repo: urlMatch[2] };
    const slugMatch = trimmed.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
    if (slugMatch) return { owner: slugMatch[1], repo: slugMatch[2] };
    return null;
  }

  async function analyzeGitHubRepo(input, useLocalProxy = false) {
    const ref = parseGitHubRef(input);
    if (!ref) throw new Error('Enter a GitHub repo like "owner/repo" or "https://github.com/owner/repo".');

    const cacheKey = `reposaga_gh_v5b_${ref.owner.toLowerCase()}/${ref.repo.toLowerCase()}`;
    try {
      const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
      if (cached && Date.now() - cached.ts < 60 * 60 * 1000 && cached.story) {
        return cached.story;
      }
    } catch {}

    let repoInfo, rawList, readme = '', pkgDescription = '', frameworks = [], detailMap = new Map();

    if (useLocalProxy) {
      const pRes = await fetch('/api/github', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ owner: ref.owner, repo: ref.repo }),
      });
      const pData = await pRes.json();
      if (!pRes.ok) throw new Error(pData.error || 'Local GitHub proxy failed');
      repoInfo = pData.repoInfo;
      rawList = pData.commits;
      readme = pData.readme || '';
      pkgDescription = pData.pkgDescription || '';
      frameworks = pData.frameworks || [];
      for (const [sha, det] of Object.entries(pData.details || {})) detailMap.set(sha, det);
    } else {
      const headers = { Accept: 'application/vnd.github+json' };
      const [repoRes, readmeRes, page1Res] = await Promise.all([
        fetch(`https://api.github.com/repos/${ref.owner}/${ref.repo}`, { headers }),
        fetch(`https://api.github.com/repos/${ref.owner}/${ref.repo}/readme`, { headers }).catch(() => null),
        fetch(`https://api.github.com/repos/${ref.owner}/${ref.repo}/commits?per_page=100&page=1`, { headers }),
      ]);

      if (!repoRes.ok) {
        if (repoRes.status === 404) throw new Error(`GitHub repo not found (or private): ${ref.owner}/${ref.repo}`);
        if (repoRes.status === 403) throw new Error('GitHub public API rate limit reached (60 req/hr). Try again shortly or run locally.');
        throw new Error(`GitHub API error (${repoRes.status})`);
      }
      if (!page1Res.ok) throw new Error(`Could not load commits (${page1Res.status})`);

      repoInfo = await repoRes.json();
      rawList = await page1Res.json();
      if (!Array.isArray(rawList) || rawList.length === 0) {
        throw new Error('This repository has no commits.');
      }

      if (readmeRes && readmeRes.ok) {
        try {
          const rd = await readmeRes.json();
          if (rd.content) {
            const bin = atob(rd.content.replace(/\s+/g, ''));
            readme = new TextDecoder('utf-8').decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))).slice(0, 2600);
          }
        } catch {}
      }

      if (rawList.length === 100) {
        for (let page = 2; page <= 5; page++) {
          try {
            const nextRes = await fetch(`https://api.github.com/repos/${ref.owner}/${ref.repo}/commits?per_page=100&page=${page}`, { headers });
            if (!nextRes.ok) break;
            const chunk = await nextRes.json();
            if (!Array.isArray(chunk) || chunk.length === 0) break;
            rawList = rawList.concat(chunk);
            if (chunk.length < 100) break;
          } catch { break; }
        }
      }

      const orderedTmp = rawList.slice().reverse();
      const keyIndices = new Set([0, orderedTmp.length - 1]);
      const step = Math.max(1, Math.floor(orderedTmp.length / 5));
      for (let i = 0; i < orderedTmp.length && keyIndices.size < Math.min(6, orderedTmp.length); i += step) {
        keyIndices.add(i);
      }
      await Promise.all(
        Array.from(keyIndices).map(async (idx) => {
          const sha = orderedTmp[idx].sha;
          try {
            const r = await fetch(`https://api.github.com/repos/${ref.owner}/${ref.repo}/commits/${sha}`, { headers });
            if (r.ok) detailMap.set(sha, await r.json());
          } catch {}
        })
      );
    }

    const ordered = rawList.slice().reverse();

    const commits = ordered.map((c) => {
      const detail = detailMap.get(c.sha);
      const isoDate = c.commit?.author?.date || new Date().toISOString();
      const d = new Date(isoDate);
      const hour = isNaN(d.getTime()) ? 12 : d.getHours();
      const fullMsg = String(c.commit?.message || '(no message)');
      const msgLines = fullMsg.split(/\r?\n/);
      const subject = msgLines[0].trim() || '(no message)';
      const rawBody = msgLines.slice(1).join('\n').trim();
      const coAuthors = [];
      for (const m of rawBody.matchAll(/Co-Authored-By:\s*([^<\r\n]+)/gi)) coAuthors.push(m[1].trim());
      const body = rawBody.replace(/Co-Authored-By:[^\r\n]*/gi, '').replace(/\s+/g, ' ').trim().slice(0, 360);
      const lower = `${subject} ${body}`.toLowerCase();
      const files = (detail?.files || []).map((f) => ({
        path: f.filename,
        added: f.additions || 0,
        deleted: f.deletions || 0,
        status: f.status,
      }));
      const added = detail?.stats?.additions ?? files.reduce((s, f) => s + f.added, 0);
      const deleted = detail?.stats?.deletions ?? files.reduce((s, f) => s + f.deleted, 0);

      return {
        hash: c.sha,
        shortHash: c.sha.slice(0, 7),
        author: c.commit?.author?.name || c.author?.login || 'Contributor',
        coAuthors,
        isoDate,
        dateLabel: isoDate.slice(0, 10),
        hour,
        subject,
        body,
        files,
        added,
        deleted,
        churn: added + deleted,
        isFix: /\b(fix|bug|hotfix|patch|crash|error|fail|500|broken)\b/.test(lower),
        isRevert: /\brevert\b/.test(subject.toLowerCase()),
        isRefactor: /\b(refactor|rewrite|overhaul|migrate|clean|redesign)\b/.test(lower),
        isLateNight: hour >= 0 && hour < 5,
        isRelease: /\b(release|v\d+\.\d+|launch|ship)\b/.test(subject.toLowerCase()),
      };
    });

    // Split into up to 10 epic Story Arcs!
    const actCount = commits.length >= 20 ? 10 : Math.max(1, Math.min(10, Math.ceil(commits.length / 2.5)));
    const rawChapters = [];
    for (let a = 0; a < actCount; a++) {
      const start = Math.floor((a * commits.length) / actCount);
      const end = Math.floor(((a + 1) * commits.length) / actCount);
      if (end > start) rawChapters.push(commits.slice(start, end));
    }

    // Aggregate authors, characters, duos
    const authorMap = new Map();
    const fileMap = new Map();
    const pairMap = new Map();
    let totalAdded = 0;
    let totalDeleted = 0;

    rawChapters.forEach((chCommits, chIdx) => {
      const chNum = chIdx + 1;
      for (const c of chCommits) {
        totalAdded += c.added;
        totalDeleted += c.deleted;
        if (!authorMap.has(c.author)) {
          authorMap.set(c.author, { name: c.author, commits: 0, added: 0, deleted: 0, lateNightCommits: 0, fixCommits: 0 });
        }
        const a = authorMap.get(c.author);
        a.commits += 1;
        a.added += c.added;
        a.deleted += c.deleted;
        if (c.isLateNight) a.lateNightCommits += 1;
        if (c.isFix) a.fixCommits += 1;

        const touched = [];
        for (const f of c.files) {
          if (!fileMap.has(f.path)) {
            fileMap.set(f.path, {
              path: f.path,
              basename: basename(f.path),
              ext: extname(f.path) || 'file',
              commits: 0,
              added: 0,
              deleted: 0,
              fixCommits: 0,
              lateNightCommits: 0,
              isDeleted: false,
              chapterActivity: new Array(rawChapters.length).fill(0),
            });
          }
          const fm = fileMap.get(f.path);
          fm.commits += 1;
          fm.added += f.added;
          fm.deleted += f.deleted;
          if (c.isFix) fm.fixCommits += 1;
          if (c.isLateNight) fm.lateNightCommits += 1;
          if (f.status === 'removed') fm.isDeleted = true;
          fm.chapterActivity[chIdx] += 1;
          touched.push(f.path);
        }

        if (touched.length >= 2 && touched.length <= 12) {
          const uniq = Array.from(new Set(touched)).sort();
          for (let i = 0; i < uniq.length; i++) {
            for (let j = i + 1; j < uniq.length; j++) {
              const k = `${uniq[i]}|||${uniq[j]}`;
              pairMap.set(k, (pairMap.get(k) || 0) + 1);
            }
          }
        }
      }
    });

    const authors = Array.from(authorMap.values())
      .sort((a, b) => b.commits - a.commits)
      .slice(0, 6)
      .map((a, idx) => ({ ...a, title: idx === 0 ? 'Lead Author' : a.fixCommits >= 2 ? 'Bug Hunter' : 'Contributor' }));

    const worldName = global.StoryCraft ? global.StoryCraft.humanizeRepoWorld(ref.repo) : ref.repo;

    const characters = Array.from(fileMap.values())
      .sort((a, b) => (b.commits * 35 + Math.sqrt(b.added + b.deleted)) - (a.commits * 35 + Math.sqrt(a.added + a.deleted)))
      .slice(0, 10)
      .map((f, idx) => {
        const arch = classifyArchetype(f.path);
        const fixRatio = f.fixCommits / Math.max(1, f.commits);
        const traits = [];
        if (idx === 0) traits.push('STAR');
        if (f.isDeleted) traits.push('FALLEN LEGEND');
        if (fixRatio >= 0.3 && f.fixCommits >= 1) traits.push('BATTLE-SCARRED');
        if (f.lateNightCommits >= 1) traits.push('NIGHT OWL');
        if (traits.length === 0) traits.push('SCENE STEALER');
        const charObj = {
          ...f,
          archetype: arch.role,
          archetypeIcon: arch.icon,
          accentColor: arch.color,
          isProtagonist: idx === 0,
          fixRatio,
          traits,
          seed: hashString(f.path),
        };
        charObj.bio = global.StoryCraft
          ? global.StoryCraft.craftCharacterBio(charObj, worldName)
          : `Starring hero across ${f.commits} big scenes.`;
        return charObj;
      });

    const duos = Array.from(pairMap.entries())
      .filter(([, count]) => count >= 2)
      .map(([key, count]) => {
        const [fileA, fileB] = key.split('|||');
        const cA = fileMap.get(fileA)?.commits || 1;
        const cB = fileMap.get(fileB)?.commits || 1;
        const bondStrength = Math.min(100, Math.round((count / Math.min(cA, cB)) * 100));
        return {
          fileA,
          fileB,
          baseA: basename(fileA),
          baseB: basename(fileB),
          coChanges: count,
          bondStrength,
          label: bondStrength >= 75 ? 'TWIN SOULS' : 'PARTNERS IN CRIME',
        };
      })
      .sort((a, b) => b.coChanges - a.coChanges)
      .slice(0, 3);

    const panelByCommit = new Map();
    const chapterByCommit = new Map();
    rawChapters.forEach((chCommits, chIdx) => {
      chCommits.forEach((c) => chapterByCommit.set(c.shortHash, chIdx + 1));
    });

    const worldPitch = global.StoryCraft.extractReadmePitch(readme, repoInfo.description || pkgDescription);
    const cast = global.StoryCraft.buildStoryCast(authors, commits, worldName, readme);

    const directorState = global.StoryCraft.createDirectorState();

    const chapters = rawChapters.map((chCommits, chIdx) => {
      const chNum = chIdx + 1;
      const panels = global.StoryCraft.craftArcEpisode(
        chCommits,
        {
          worldName,
          cast,
          actNum: chNum,
          totalActs: rawChapters.length,
          panelCount: chCommits.length >= 2 ? 5 : 4,
        },
        directorState
      );
      for (const p of panels) {
        panelByCommit.set(p.commitHash, p.id);
      }

      const actMeta = global.StoryCraft.craftActTitle(chIdx, rawChapters.length, chCommits, worldName, directorState.usedActTitles);
      return {
        id: `chapter-${chNum}`,
        number: chNum,
        title: actMeta.title,
        subtitle: actMeta.subtitle,
        dateStart: chCommits[0].dateLabel,
        dateEnd: chCommits[chCommits.length - 1].dateLabel,
        commitCount: chCommits.length,
        added: chCommits.reduce((s, c) => s + c.added, 0),
        deleted: chCommits.reduce((s, c) => s + c.deleted, 0),
        panels,
      };
    });

    const storyResult = {
      meta: {
        repoName: `${ref.owner}/${ref.repo}`,
        issueTitle: `THE ${worldName.toUpperCase()} CHRONICLES`,
        repoPath: `https://github.com/${ref.owner}/${ref.repo}`,
        totalCommits: commits.length,
        totalAuthors: authorMap.size,
        totalFiles: fileMap.size,
        totalPanels: chapters.reduce((s, ch) => s + ch.panels.length, 0),
        totalAdded,
        totalDeleted,
        dateStart: commits[0].dateLabel,
        dateEnd: commits[commits.length - 1].dateLabel,
        genre: 'COMIC CHRONICLE',
        tagline: worldPitch || `How ${cast.builder.name} & ${cast.sidekick.name} built ${worldName} from scratch.`,
        issueNumber: 1,
        generatedAt: new Date().toISOString(),
        isDemo: false,
      },
      cast,
      context: { worldPitch, readme, frameworks },
      authors,
      characters,
      duos,
      chapters,
      timeline: commits.map((c, idx) => ({
        index: idx,
        hash: c.shortHash,
        date: c.dateLabel,
        author: c.author,
        subject: truncate(c.subject, 70),
        added: c.added,
        deleted: c.deleted,
        churn: c.churn,
        isFix: c.isFix,
        isLateNight: c.isLateNight,
        isRelease: c.isRelease,
        isRevert: c.isRevert,
        chapterNumber: chapterByCommit.get(c.shortHash) || 1,
        panelId: panelByCommit.get(c.shortHash) || null,
      })),
    };
    try { localStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), story: storyResult })); } catch {}
    return storyResult;
  }

  let browserLiveFree = [];
  async function getBrowserOpenRouterFree() {
    if (browserLiveFree.length) return browserLiveFree;
    try {
      const r = await fetch('https://openrouter.ai/api/v1/models');
      const d = await r.json();
      const ids = (d.data || [])
        .filter((m) => typeof m.id === 'string' && m.id.endsWith(':free') && !/toolcall|1\.7b|flint|nano-omni|lightning/i.test(m.id))
        .map((m) => m.id);
      const rank = (id) => (/ernie.*flash/i.test(id) ? 1 : /nemotron.*ultra/i.test(id) ? 2 : /nemotron.*super/i.test(id) ? 3 : 4);
      ids.sort((a, b) => rank(a) - rank(b));
      browserLiveFree = ids;
    } catch {}
    return browserLiveFree;
  }

  // Direct browser-side AI call for GitHub Pages static hosting (OpenRouter supports CORS!)
  async function callBrowserAi(config, messages, maxTokens = 6000) {
    const provider = config.provider || 'openrouter';
    let url = 'https://openrouter.ai/api/v1/chat/completions';
    const headers = { 'Content-Type': 'application/json' };
    const reqModel = (config.model || 'openrouter/free').trim();

    let queue = [reqModel];
    if (provider === 'openrouter') {
      if (!config.apiKey) throw new Error('Paste your free OpenRouter API key (openrouter.ai/keys) to script comics on GitHub Pages.');
      headers.Authorization = `Bearer ${config.apiKey.trim()}`;
      headers['HTTP-Referer'] = window.location.href;
      headers['X-Title'] = 'RepoSaga';
      const live = await getBrowserOpenRouterFree();
      queue = reqModel === 'openrouter/free'
        ? Array.from(new Set([...live.slice(0, 5), 'openrouter/free']))
        : Array.from(new Set([reqModel, ...live.slice(0, 3), 'openrouter/free']));
    } else if (provider === 'ollama') {
      const base = (config.baseUrl || 'http://127.0.0.1:11434/v1').replace(/\/+$/, '');
      url = `${base}/chat/completions`;
    } else if (provider === 'custom') {
      const base = (config.baseUrl || '').replace(/\/+$/, '');
      if (!base) throw new Error('Enter a Base URL for your custom endpoint.');
      url = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;
      if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey.trim()}`;
    } else {
      throw new Error('Cloudflare Workers AI blocks direct browser CORS — use OpenRouter (:free) on GitHub Pages, or run RepoSaga locally for Cloudflare.');
    }

    let lastErr = new Error('AI call failed');
    for (let i = 0; i < queue.length; i++) {
      const activeModel = queue[i];
      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({ model: activeModel, temperature: 0.82, max_tokens: maxTokens, messages }),
      });
      const raw = await res.text();
      if (!res.ok) {
        let msg = raw.slice(0, 220);
        try { msg = JSON.parse(raw)?.error?.message || msg; } catch {}
        lastErr = new Error(`AI error (${res.status}): ${msg}`);
        if (i + 1 < queue.length && (res.status === 400 || res.status === 404 || res.status === 429 || res.status >= 500)) continue;
        throw lastErr;
      }
      const data = JSON.parse(raw);
      const content = String(data?.choices?.[0]?.message?.content || '').trim();
      if (!content) {
        lastErr = new Error(`Model ${activeModel} returned empty content.`);
        if (i + 1 < queue.length) continue;
        throw lastErr;
      }
      return { content, modelUsed: data?.model || activeModel };
    }
    throw lastErr;
  }

  function repairAndParseJson(raw) {
    let text = String(raw || '').trim();
    const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence) text = fence[1].trim();
    else text = text.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
    const start = text.indexOf('{');
    if (start === -1) throw new Error('Model returned no JSON object.');
    text = text.slice(start);
    try { return JSON.parse(text); } catch {}
    const noTrailing = text.replace(/,\s*([}\]])/g, '$1');
    try { return JSON.parse(noTrailing); } catch {}

    let repaired = noTrailing;
    let inStr = false, escaped = false, lastSafe = 0;
    for (let i = 0; i < repaired.length; i++) {
      const ch = repaired[i];
      if (inStr) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') inStr = false;
      } else {
        if (ch === '"') inStr = true;
        else if (ch === '}' || ch === ']') lastSafe = i;
        else if (ch === ',') lastSafe = i - 1;
      }
    }
    if (inStr) repaired = repaired.slice(0, lastSafe + 1);
    repaired = repaired.replace(/[,:\s]+$/, '');
    const stack = [];
    inStr = false; escaped = false;
    for (let i = 0; i < repaired.length; i++) {
      const ch = repaired[i];
      if (inStr) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') inStr = false;
      } else {
        if (ch === '"') inStr = true;
        else if (ch === '{') stack.push('}');
        else if (ch === '[') stack.push(']');
        else if (ch === '}' || ch === ']') stack.pop();
      }
    }
    if (inStr) repaired += '"';
    repaired = repaired.replace(/,\s*([}\]])/g, '$1');
    while (stack.length) repaired += stack.pop();
    return JSON.parse(repaired);
  }

  function buildV5ComedyPrompt(tone, cast, arcIndex, totalArcs) {
    const bName = cast?.builder?.name || 'Builder';
    const sName = cast?.sidekick?.name || 'Ducky';
    const sType = cast?.sidekick?.actorType || 'duck';
    const isFirst = arcIndex === 0;
    const isLast = arcIndex === totalArcs - 1;
    return `You are a HILARIOUS graphic-novel comedy writer (Calvin & Hobbes x Scott Pilgrim x XKCD x The Office) & Wally Wood visual director. Tone: ${tone}.
CRITICAL COMEDY & ENSEMBLE RULES:
1. NEVER make a boring 2-character talking-head comic! Every 5-panel page MUST star AT LEAST 3 DIFFERENT character archetypes from:
   builder ("${bName}"), ${sType} ("${sName}"), bug_gremlin, rogue_vehicle, villager_user, test_inspector, server_box, gpu_fan, branch_ghost, coffee_goblin, clock_boss, camera_eye, merge_hydra, angry_crowd.
   PERSONIFY real things from the commits! Bugs talk smack! Backwards buses argue! Smoking servers panic! Sweating GPUs beg for mercy! Panicked users/villagers heckle! Deleted code haunts!
2. EVEN IF THE REPO IS DEAD SERIOUS, turn the real commit incidents into UTTERLY HILARIOUS visual comedy!
3. Every 5-panel page MUST tell ONE connected comedic mini-episode: Panel 1 Setup -> Panel 2 Chaos Escalation -> Panel 3 Visual Gag / Breaking News Front Page -> Panel 4 Dramatic Eye Close-Up / Over-Shoulder Reaction -> Panel 5 Deadpan Punchline!
4. NEVER recite changelogs or write git jargon ("pushed to main", "refactored", "milestone", filenames). Use the REAL README & commit incidents for specific, relatable jokes!
5. VARIED WALLY WOOD COMPOSITIONS — use AT LEAST 4 DIFFERENT compositions per page from:
   establishing_wide, extreme_closeup_eyes, breaking_news_tv, object_spotlight, action_chase, silhouette_dramatic, reflection_mirror, over_shoulder, deadpan_beat, vs_clash, crowd_chaos, two_shot_banter.
   - Include at least ONE breaking_news_tv (with a funny tabloid "newsHeadline"!), ONE extreme_closeup_eyes or deadpan_beat, and ONE action_chase/vs_clash/crowd_chaos!
   - settings: rooftop_sunrise|midnight_desk|neon_cyber_alley|blueprint_lab|server_bunker|storm_cliff|cosmic_space|pixel_arcade|harbor_ocean|forest_trail|volcano_forge|city_highway|launch_pad|time_vortex|shattered_void|command_bridge
   - moods: golden_hour|midnight_neon|crimson_alert|electric_violet|mint_fresh|sunset_coral|noir_ink|acid_cyber|ocean_breeze|amber_workshop
   - emotions: confident|shocked|fierce|tired|smug|panicked|deadpan|celebrating
6. Limits: narratorBox <= 44 chars, each dialogue <= 13 words (max 2 lines per panel; 1 line for deadpan_beat/extreme_closeup_eyes/breaking_news_tv/object_spotlight), caption <= 18 words. Use friendly character names in dialogue "speaker" (e.g. "Rogue Bus", "Inspector Test", "Sweating GPU", "Villager", "Deleted Code", "Prod Server", "Studio Cam"), NEVER raw snake_case enum IDs!
${isFirst ? `Invent a hilarious issueTitle, tagline, and ONE runningJoke for the whole comic.` : `Continue storySoFar and sneak in runningJoke!`}
${isLast ? `Pay off runningJoke with an unforgettable comedic finale!` : ''}
Output strictly valid JSON only.`;
  }

  async function scriptSingleArcInBrowser(story, arcIndex, config, continuity = {}) {
    const ch = story.chapters[arcIndex];
    if (!ch) throw new Error('Invalid arc index');
    const total = story.chapters.length;
    const isFirst = arcIndex === 0;
    const cast = story.cast || {
      builder: { name: 'Builder', actorType: 'builder' },
      sidekick: { name: 'Ducky', actorType: 'duck' },
    };

    const arcCommits = (story.timeline || [])
      .filter((t) => (t.chapterNumber || 1) === ch.number)
      .slice(0, 28)
      .map((t) => `${t.date}: ${t.subject}`);

    const digest = {
      repoName: story.meta.repoName,
      whatThisProjectIs: story.context?.worldPitch || story.meta.tagline,
      ...(isFirst && story.context?.readme ? { readmeExcerpt: story.context.readme.slice(0, 1000) } : {}),
      ...(continuity.storySoFar ? { storySoFar: continuity.storySoFar, runningJoke: continuity.runningJoke } : {}),
      arcNumber: ch.number,
      totalArcs: total,
      allCommitsInArc: arcCommits,
      panelsToScript: ch.panels.map((p, idx) => ({
        id: p.id,
        beat: idx + 1,
        commitTitle: p.rawMessage,
        ...(p.commitBody ? { commitDetails: p.commitBody.slice(0, 280) } : {}),
        date: p.date,
        hour: p.hour,
      })),
    };

    const schema = isFirst
      ? '{"issueTitle":"","genre":"","tagline":"","runningJoke":"","storySoFar":"","chapter":{"title":"","subtitle":""},"panels":[{"id":"","narratorBox":"","headline":"","newsHeadline":"","sfx":"","dialogue":[{"speaker":"","text":""}],"caption":"","scene":{"composition":"","setting":"","mood":"","actor1":"","actor2":"","emotion":"","emotion2":""}}]}'
      : '{"storySoFar":"","chapter":{"title":"","subtitle":""},"panels":[{"id":"","narratorBox":"","headline":"","newsHeadline":"","sfx":"","dialogue":[{"speaker":"","text":""}],"caption":"","scene":{"composition":"","setting":"","mood":"","actor1":"","actor2":"","emotion":"","emotion2":""}}]}';

    const { content, modelUsed } = await callBrowserAi(config, [
      { role: 'system', content: buildV5ComedyPrompt(config.tone || 'Hilarious ensemble comedy graphic novel', cast, arcIndex, total) },
      { role: 'user', content: `Write Arc ${ch.number}/${total} (${ch.panels.length} panels). Return ONLY JSON matching ${schema}\nData:\n${JSON.stringify(digest)}` },
    ], 3200);

    const script = repairAndParseJson(content);
    const cat = global.ComicEngine?.CATALOG || {};
    const valid = (arr, val, fb) => (Array.isArray(arr) && arr.includes(val) ? val : fb);

    const updatedChapter = JSON.parse(JSON.stringify(ch));
    if (script.chapter?.title) updatedChapter.title = String(script.chapter.title).slice(0, 82);
    if (script.chapter?.subtitle) updatedChapter.subtitle = String(script.chapter.subtitle).slice(0, 140);

    const pnlMap = new Map((script.panels || []).map((p) => [p.id, p]));
    updatedChapter.panels.forEach((p, idx) => {
      const ap = pnlMap.get(p.id) || (script.panels || [])[idx];
      if (!ap) return;
      if (ap.narratorBox) p.narratorBox = String(ap.narratorBox).slice(0, 72);
      if (ap.headline) p.headline = String(ap.headline).slice(0, 72);
      if (ap.newsHeadline) p.newsHeadline = String(ap.newsHeadline).slice(0, 86);
      if (ap.sfx) p.sfx = String(ap.sfx).toUpperCase().slice(0, 14);
      if (ap.caption) p.caption = String(ap.caption).slice(0, 220);
      if (Array.isArray(ap.dialogue) && ap.dialogue.length) {
        p.dialogue = ap.dialogue.slice(0, 2).map((d) => ({
          speaker: String(d.speaker || cast.builder.name).slice(0, 22),
          text: String(d.text || '').slice(0, 110),
        })).filter((d) => d.text);
        if (p.dialogue[0]) p.speechBubble = p.dialogue[0].text;
      }
      if (ap.scene && typeof ap.scene === 'object') {
        p.scene = {
          composition: valid(cat.compositions, ap.scene.composition, p.scene?.composition),
          setting: valid(cat.settings, ap.scene.setting, p.scene?.setting),
          mood: valid(cat.moods, ap.scene.mood, p.scene?.mood),
          actor1: valid(cat.actors, ap.scene.actor1, p.scene?.actor1),
          actor2: ap.scene.actor2 ? valid(cat.actors, ap.scene.actor2, p.scene?.actor2) : null,
          emotion: valid(cat.emotions, ap.scene.emotion, p.scene?.emotion || 'confident'),
          emotion2: valid(cat.emotions, ap.scene.emotion2, p.scene?.emotion2 || 'smug'),
        };
      }
    });
    updatedChapter.aiDirected = true;

    return {
      chapter: updatedChapter,
      metaPatch: isFirst ? {
        issueTitle: script.issueTitle ? String(script.issueTitle).slice(0, 90) : undefined,
        genre: script.genre ? String(script.genre).toUpperCase().slice(0, 36) : undefined,
        tagline: script.tagline ? String(script.tagline).slice(0, 220) : undefined,
      } : null,
      continuity: {
        storySoFar: script.storySoFar ? String(script.storySoFar).slice(0, 340) : continuity.storySoFar,
        runningJoke: script.runningJoke ? String(script.runningJoke).slice(0, 180) : continuity.runningJoke,
      },
      modelUsed,
    };
  }

  async function rewriteStoryInBrowser(story, config, onProgress, onArcReady) {
    const out = JSON.parse(JSON.stringify(story));
    let continuity = { storySoFar: '', runningJoke: '' };
    let lastModel = config.model || 'openrouter/free';

    for (let i = 0; i < out.chapters.length; i++) {
      if (onProgress) onProgress(`✨ Directing Arc ${i + 1} of ${out.chapters.length}...`);
      const res = await scriptSingleArcInBrowser(out, i, config, continuity);
      out.chapters[i] = res.chapter;
      if (res.metaPatch) {
        if (res.metaPatch.issueTitle) out.meta.issueTitle = res.metaPatch.issueTitle;
        if (res.metaPatch.genre) out.meta.genre = res.metaPatch.genre;
        if (res.metaPatch.tagline) out.meta.tagline = res.metaPatch.tagline;
      }
      continuity = res.continuity;
      lastModel = res.modelUsed;
      out.meta.aiScripted = true;
      out.meta.aiModel = lastModel;
      out.meta.aiProvider = config.provider === 'openrouter' ? 'OpenRouter (:free)' : config.provider;
      if (onArcReady) onArcReady(out, i);
    }
    return out;
  }

  // Built-in v5 Ensemble 5-Panel Demo Story so GitHub Pages opens with instant graphic-novel punch!
  function getStaticDemoStory() {
    const cast = {
      builder: { name: 'Maya', actorType: 'builder', role: 'Lead Builder', blurb: 'Swore this would be a chill weekend project.' },
      sidekick: { name: 'Ducky', actorType: 'duck', role: 'Rubber Duck Critic', blurb: 'Judges every bold 2 AM rewrite silently.' },
      villain: { name: 'Glitch', actorType: 'bug_gremlin', role: 'Chaos Gremlin', blurb: 'Only wakes up during live demos.' },
      ensemble: ['server_box', 'test_inspector', 'coffee_goblin', 'branch_ghost'],
      ensembleCards: [
        { name: 'Prod Server', actorType: 'server_box', role: 'Smoking Rack', blurb: 'Runs fine locally, catches fire in prod.' },
        { name: 'Inspector Test', actorType: 'test_inspector', role: 'Strict Auditor', blurb: 'Blows a whistle at every edge case.' },
        { name: '3AM Espresso', actorType: 'coffee_goblin', role: 'Midnight Enabler', blurb: 'Whispered "rewrite the engine" at 2:41 AM.' },
      ],
    };
    return {
      meta: {
        repoName: 'project-phoenix',
        issueTitle: 'PHOENIX: NOTHING IS ON FIRE (YET)',
        repoPath: 'demo://project-phoenix',
        totalCommits: 48,
        totalAuthors: 4,
        totalFiles: 37,
        totalPanels: 10,
        totalAdded: 14820,
        totalDeleted: 6390,
        dateStart: '2026-06-04',
        dateEnd: '2026-11-28',
        genre: 'ENSEMBLE COMEDY',
        tagline: 'Six months of overconfident commits, smoking servers, angry test inspectors, and one glorious 3 AM espresso hallucination.',
        issueNumber: 1,
        isDemo: true,
      },
      cast,
      authors: [
        { name: 'Maya Chen', commits: 21, added: 7420, deleted: 3180, title: 'Lead Author' },
        { name: 'Devon Park', commits: 14, added: 4210, deleted: 1890, title: 'Bug Hunter' },
        { name: 'Sora Patel', commits: 9, added: 2640, deleted: 980, title: 'Night Owl' },
      ],
      characters: [
        { path: 'src/engine/syncWorker.ts', basename: 'syncWorker.ts', ext: '.ts', archetype: 'Core Weaver', archetypeIcon: 'spark', commits: 24, added: 3420, deleted: 1940, fixCommits: 9, lateNightCommits: 5, isDeleted: false, isProtagonist: true, fixRatio: 0.38, traits: ['STAR', 'BATTLE-SCARRED', 'NIGHT OWL'], bio: 'Starred in 24 commits, 9 bug emergencies, and 5 midnight rewrites.', chapterActivity: [12, 12], seed: 918273 },
        { path: 'server/gateway.py', basename: 'gateway.py', ext: '.py', archetype: 'Backend Knight', archetypeIcon: 'sword', commits: 14, added: 1290, deleted: 440, fixCommits: 6, lateNightCommits: 2, isDeleted: false, isProtagonist: false, fixRatio: 0.42, traits: ['BATTLE-SCARRED'], bio: 'Survived 6 urgent production patches while emitting light smoke.', chapterActivity: [7, 7], seed: 551029 },
        { path: 'tests/syncWorker.test.ts', basename: 'syncWorker.test.ts', ext: '.ts', archetype: 'Test Sentinel', archetypeIcon: 'shield', commits: 13, added: 1640, deleted: 310, fixCommits: 3, lateNightCommits: 0, isDeleted: false, isProtagonist: false, fixRatio: 0.23, traits: ['SCENE STEALER'], bio: 'Recruited after the duplicate-packet scandal and never relaxed again.', chapterActivity: [5, 8], seed: 338912 },
      ],
      duos: [
        { fileA: 'src/engine/syncWorker.ts', fileB: 'tests/syncWorker.test.ts', baseA: 'syncWorker.ts', baseB: 'syncWorker.test.ts', coChanges: 11, bondStrength: 85, label: 'TWIN SOULS' },
      ],
      chapters: [
        {
          id: 'chapter-1', number: 1, title: 'ARC I: THE "CHILL WEEKEND" LIE', subtitle: 'How a 5-minute prototype woke up Prod Server and Inspector Test', dateStart: '2026-06-04', dateEnd: '2026-08-19', commitCount: 24, added: 8120, deleted: 1940,
          panels: [
            { id: 'panel-1-1', chapterNumber: 1, beatRole: 'setup', sfx: 'SPARK!', badge: 'ORIGIN', narratorBox: 'JUNE 4TH. ZERO BUGS. DANGEROUS OPTIMISM.', headline: 'Famous Last Words', dialogue: [{ speaker: 'Maya', text: 'Tiny weekend sync app! Clean, calm, zero drama.' }, { speaker: 'Ducky', text: 'I am recording this for the tribunal.' }], caption: 'Maya kicked off Project Phoenix while Ducky quietly braced for impact.', scene: { composition: 'establishing_wide', setting: 'rooftop_sunrise', mood: 'golden_hour', actor1: 'builder', actor2: 'duck', emotion: 'celebrating', emotion2: 'deadpan' }, commitHash: 'a1b2c3d', author: 'Maya Chen', date: '2026-06-04', hour: 14, added: 1240, deleted: 0, rawMessage: 'feat: initial prototype with live canvas & sync worker' },
            { id: 'panel-1-2', chapterNumber: 1, beatRole: 'escalation', sfx: 'KRA-POW!', badge: 'CHAOS ERUPTS', narratorBox: 'TWO HOURS LATER IN PRODUCTION...', headline: 'Duplicate Packet Stampede', dialogue: [{ speaker: 'Glitch', text: 'Reconnect twice?! Free infinite packets for everyone!' }, { speaker: 'Prod Server', text: 'MY RACK IS MELTING! CALL AN ADULT!' }], caption: 'One double-reconnect sent Glitch sprinting straight through Prod Server.', scene: { composition: 'action_chase', setting: 'server_bunker', mood: 'crimson_alert', actor1: 'bug_gremlin', actor2: 'server_box', emotion: 'fierce', emotion2: 'panicked' }, commitHash: '9c8d7e6', author: 'Devon Park', date: '2026-07-12', hour: 19, added: 195, deleted: 140, rawMessage: 'fix: stop duplicate queue flush when socket reconnects twice' },
            { id: 'panel-1-3', chapterNumber: 1, beatRole: 'gag', sfx: 'EXTRA!', badge: 'BREAKING NEWS', narratorBox: 'FRONT PAGE SCANDAL', headline: 'Server Caught Smoking', newsHeadline: 'LOCAL SERVER DEMANDS HAZARD PAY AFTER 4X LATENCY SPIKE!', dialogue: [{ speaker: 'Prod Server', text: '"They called it a zero-copy binary packer. It copied my soul straight into the sun."' }], caption: 'The experimental binary packer made front-page news for all the wrong reasons.', scene: { composition: 'breaking_news_tv', setting: 'command_bridge', mood: 'amber_workshop', actor1: 'server_box', actor2: null, emotion: 'panicked' }, commitHash: '7a6b5c4', author: 'Devon Park', date: '2026-09-02', hour: 11, added: 210, deleted: 540, rawMessage: 'Revert "perf: experimental zero-copy binary frame packer"' },
            { id: 'panel-1-4', chapterNumber: 1, beatRole: 'reaction', sfx: 'GASP!', badge: 'REACTION', narratorBox: '02:41 AM. ONE SINGLE SWEAT DROP.', headline: 'The Realization', dialogue: [{ speaker: 'Maya', text: 'Wait... I pushed the experimental branch to main, didn’t I?' }], caption: 'The exact second Maya noticed the deploy banner turning neon red.', scene: { composition: 'extreme_closeup_eyes', setting: 'midnight_desk', mood: 'midnight_neon', actor1: 'builder', actor2: null, emotion: 'shocked' }, commitHash: 'e4f5a6b', author: 'Sora Patel', date: '2026-06-18', hour: 2, added: 680, deleted: 120, rawMessage: 'style: ink outlines, halftone grain, and snapping guides' },
            { id: 'panel-1-5', chapterNumber: 1, beatRole: 'punchline', sfx: 'BA-DUM!', badge: 'PUNCHLINE', narratorBox: 'MEANWHILE, AT THE COFFEE MACHINE.', headline: 'Not Helping', dialogue: [{ speaker: '3AM Espresso', text: 'Drink another cup. Rewriting the parser at 3 AM is a GREAT idea.' }], caption: '3AM Espresso never gives good advice, yet somehow always wins.', scene: { composition: 'deadpan_beat', setting: 'midnight_desk', mood: 'electric_violet', actor1: 'coffee_goblin', actor2: null, emotion: 'smug' }, commitHash: 'f1e2d3c', author: 'Maya Chen', date: '2026-08-19', hour: 3, added: 1980, deleted: 1140, rawMessage: 'refactor: rewrite syncWorker around immutable state snapshots' },
          ],
        },
        {
          id: 'chapter-2', number: 2, title: 'ARC II: INSPECTOR TEST & LAUNCH DAY', subtitle: '42 green tests, one haunted legacy file, and a dramatic v1.0 liftoff', dateStart: '2026-09-28', dateEnd: '2026-11-28', commitCount: 24, added: 6700, deleted: 4450,
          panels: [
            { id: 'panel-2-1', chapterNumber: 2, beatRole: 'setup', sfx: 'BOO!', badge: 'HAUNTING', narratorBox: '1,640 LEGACY LINES REFUSE TO LEAVE QUIETLY.', headline: 'Ghost Of v1Parser', dialogue: [{ speaker: 'Deleted Code', text: 'You deleted me, yet my TODO comments haunt you forever!' }, { speaker: 'Maya', text: 'Please just cross over into git history already.' }], caption: 'Retiring v1Parser.js was emotional—mostly for v1Parser.js.', scene: { composition: 'two_shot_banter', setting: 'shattered_void', mood: 'noir_ink', actor1: 'branch_ghost', actor2: 'builder', emotion: 'fierce', emotion2: 'tired' }, commitHash: '3b2a1c9', author: 'Maya Chen', date: '2026-09-28', hour: 15, added: 95, deleted: 1640, rawMessage: 'chore: delete legacy v1Parser and dead fallback adapters' },
            { id: 'panel-2-2', chapterNumber: 2, beatRole: 'escalation', sfx: 'WHISTLE!', badge: 'INSPECTION', narratorBox: 'INSPECTOR TEST LOCKS THE MERGE GATE!', headline: '42 Fuzz Tests Demand Tribute', dialogue: [{ speaker: 'Inspector Test', text: 'Nobody merges until all 42 offline edge cases pass!' }, { speaker: 'Glitch', text: 'Aw man, you checked concurrency too?! Unfair!' }], caption: 'Inspector Test cornered Glitch with 42 ruthless fuzz tests.', scene: { composition: 'vs_clash', setting: 'blueprint_lab', mood: 'mint_fresh', actor1: 'test_inspector', actor2: 'bug_gremlin', emotion: 'fierce', emotion2: 'panicked' }, commitHash: '5d4e3f2', author: 'Devon Park', date: '2026-10-29', hour: 17, added: 890, deleted: 110, rawMessage: 'test: fuzz concurrent offline edits & conflict resolution' },
            { id: 'panel-2-3', chapterNumber: 2, beatRole: 'gag', sfx: 'WHIRR!', badge: 'GPU CHECK', narratorBox: '60FPS ZOOM OPTIMIZATION AT 3:17 AM.', headline: 'Finally Cool', dialogue: [{ speaker: 'Sweating GPU', text: 'Batched draw calls?! I can feel my fans slowing down! Tears of joy!' }], caption: 'Batching canvas draws saved Sweating GPU from achieving orbit.', scene: { composition: 'object_spotlight', setting: 'pixel_arcade', mood: 'acid_cyber', actor1: 'gpu_fan', actor2: null, emotion: 'celebrating' }, commitHash: '8e7d6c5', author: 'Sora Patel', date: '2026-11-24', hour: 3, added: 430, deleted: 260, rawMessage: 'perf: batch canvas layer draws for buttery 60fps zoom' },
            { id: 'panel-2-4', chapterNumber: 2, beatRole: 'reaction', sfx: 'TICK!', badge: 'COUNTDOWN', narratorBox: 'LAUNCH DAY. THE DEADLINE STAIRS DOWN.', headline: 'Zero Minutes Left', dialogue: [{ speaker: 'The Deadline', text: 'Five seconds to v1.0.0. Still feeling lucky?' }, { speaker: 'Ducky', text: 'Hide the console tab. Nobody blink.' }], caption: 'The Deadline loomed overhead while Ducky whispered launch prayers.', scene: { composition: 'over_shoulder', setting: 'launch_pad', mood: 'sunset_coral', actor1: 'clock_boss', actor2: 'duck', emotion: 'fierce', emotion2: 'shocked' }, commitHash: '1a9b8c7', author: 'Maya Chen', date: '2026-11-28', hour: 10, added: 310, deleted: 45, rawMessage: 'release: v1.0.0 — Phoenix takes flight!' },
            { id: 'panel-2-5', chapterNumber: 2, beatRole: 'punchline', sfx: 'SHIP IT!', badge: 'SEASON FINALE', narratorBox: 'V1.0.0 IS LIVE. ZERO ERRORS. MAXIMUM CHAOS.', headline: 'Victory Lap', dialogue: [{ speaker: 'Maya', text: 'IT SHIPPED! Everybody act natural!' }, { speaker: 'The Users', text: 'Cool! Can you add dark mode and 3D multiplayer by tonight?' }], caption: 'v1.0.0 launched cleanly—right as feature requests kicked down the door.', scene: { composition: 'crowd_chaos', setting: 'rooftop_sunrise', mood: 'golden_hour', actor1: 'builder', actor2: 'angry_crowd', emotion: 'celebrating', emotion2: 'fierce' }, commitHash: '1a9b8c7', author: 'Maya Chen', date: '2026-11-28', hour: 10, added: 310, deleted: 45, rawMessage: 'release: v1.0.0 — Phoenix takes flight!' },
          ],
        },
      ],
      timeline: [
        { index: 0, hash: 'a1b2c3d', date: '2026-06-04', author: 'Maya Chen', subject: 'feat: initial prototype with live canvas', added: 1240, deleted: 0, churn: 1240, chapterNumber: 1, panelId: 'panel-1-1' },
        { index: 1, hash: '9c8d7e6', date: '2026-07-12', author: 'Devon Park', subject: 'fix: stop duplicate queue flush on reconnect', added: 195, deleted: 140, churn: 335, chapterNumber: 1, panelId: 'panel-1-2' },
        { index: 2, hash: '7a6b5c4', date: '2026-09-02', author: 'Devon Park', subject: 'Revert "perf: experimental zero-copy binary frame packer"', added: 210, deleted: 540, churn: 750, chapterNumber: 1, panelId: 'panel-1-3' },
        { index: 3, hash: '3b2a1c9', date: '2026-09-28', author: 'Maya Chen', subject: 'chore: delete legacy v1Parser and dead fallback adapters', added: 95, deleted: 1640, churn: 1735, chapterNumber: 2, panelId: 'panel-2-1' },
        { index: 4, hash: '5d4e3f2', date: '2026-10-29', author: 'Devon Park', subject: 'test: fuzz concurrent offline edits & conflict resolution', added: 890, deleted: 110, churn: 1000, chapterNumber: 2, panelId: 'panel-2-2' },
        { index: 5, hash: '1a9b8c7', date: '2026-11-28', author: 'Maya Chen', subject: 'release: v1.0.0 — Phoenix takes flight!', added: 310, deleted: 45, churn: 355, chapterNumber: 2, panelId: 'panel-2-5' },
      ],
    };
  }

  global.GitHubComicBridge = {
    parseGitHubRef,
    analyzeGitHubRepo,
    callBrowserAi,
    scriptSingleArcInBrowser,
    rewriteStoryInBrowser,
    getStaticDemoStory,
  };
})(typeof window !== 'undefined' ? window : globalThis);
