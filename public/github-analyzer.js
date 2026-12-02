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

    const cacheKey = `reposaga_gh_v4_${ref.owner.toLowerCase()}/${ref.repo.toLowerCase()}`;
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
    const cast = global.StoryCraft.buildStoryCast(authors, commits, worldName);

    const directorState = global.StoryCraft.createDirectorState();
    let globalPanelIdx = 0;
    const castFallbackPaths = characters.map((c) => c.path);

    const chapters = rawChapters.map((chCommits, chIdx) => {
      const chNum = chIdx + 1;
      const scored = chCommits.map((c, idx) => ({
        c,
        idx,
        score: (c.body ? 45 : 0) + (c.files.length > 0 ? 35 : 0) + (c.isFix || c.isRevert || c.isLateNight || c.isRefactor ? 20 : 0) + Math.sqrt(c.churn || 1),
      }));
      scored.sort((a, b) => b.score - a.score);
      const desired = chCommits.length >= 3 ? (chIdx === 0 || chIdx === rawChapters.length - 1 ? 3 : 2) : chCommits.length;
      const chosenSet = new Set(scored.slice(0, desired).map((s) => s.idx));
      if (chNum === 1) chosenSet.add(0);
      if (chNum === rawChapters.length) chosenSet.add(chCommits.length - 1);
      const picked = Array.from(chosenSet)
        .sort((a, b) => a - b)
        .slice(0, 3)
        .map((i) => chCommits[i]);

      const panels = picked.map((c, pIdx) => {
        let topFiles = c.files.slice(0, 3).map((f) => f.path);
        if (topFiles.length === 0 && castFallbackPaths.length > 0) {
          const a = castFallbackPaths[(globalPanelIdx) % castFallbackPaths.length];
          const b = castFallbackPaths[(globalPanelIdx + 1) % castFallbackPaths.length];
          topFiles = b && b !== a ? [a, b] : [a];
        }
        const isFirstPanel = chNum === 1 && pIdx === 0;
        const isFinalPanel = chNum === rawChapters.length && pIdx === picked.length - 1;

        const crafted = global.StoryCraft.craftPanelStory(
          c,
          {
            worldName,
            cast,
            actNum: chNum,
            totalActs: rawChapters.length,
            isFirstPanel,
            isFinalPanel,
            topFiles,
            panelIndex: globalPanelIdx++,
          },
          directorState
        );

        const pid = `panel-${chNum}-${pIdx + 1}`;
        panelByCommit.set(c.shortHash, pid);

        return {
          id: pid,
          chapterNumber: chNum,
          type: crafted.sceneType,
          scene: crafted.scene,
          layout: picked.length === 1 || (picked.length === 3 && pIdx === 0) ? 'wide' : 'normal',
          sfx: crafted.sfx,
          badge: crafted.badge,
          narratorBox: crafted.narratorBox,
          headline: crafted.headline,
          caption: crafted.caption,
          speechBubble: crafted.speechBubble,
          dialogue: crafted.dialogue,
          speakerFile: topFiles[0] || null,
          commitHash: c.shortHash,
          author: c.author,
          date: c.dateLabel,
          hour: c.hour,
          added: c.added,
          deleted: c.deleted,
          filesChanged: c.files.length || 1,
          featuredFiles: topFiles,
          rawMessage: c.subject,
          commitBody: c.body || '',
        };
      });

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

  async function rewriteStoryInBrowser(story, config, onProgress) {
    const out = JSON.parse(JSON.stringify(story));
    const commitsByCh = new Map();
    for (const t of story.timeline || []) {
      const k = t.chapterNumber || 1;
      if (!commitsByCh.has(k)) commitsByCh.set(k, []);
      commitsByCh.get(k).push(`${t.date}: ${t.subject}`);
    }

    const BATCH = 2;
    const total = out.chapters.length;
    let storySoFar = '';
    let runningJoke = '';
    let lastModel = config.model || 'openrouter/free';

    const cast = out.cast || {
      builder: { name: 'Builder', role: 'The Builder' },
      sidekick: { name: 'Ducky', role: 'Rubber Duck Critic' },
      villain: { name: 'Glitch', role: 'The Bug Gremlin' },
    };
    const cat = global.ComicEngine?.CATALOG || {};
    const sysPrompt = `You are BOTH a Comedy Graphic-Novel Writer (Calvin & Hobbes x XKCD x Spider-Verse) AND a Comic Art Director.
Tone: ${config.tone || 'witty indie graphic novel'}.
STRICT CAST LOCK — ONLY use these 3 speakers: "${cast.builder.name}" (The Builder), "${cast.sidekick.name}" (${cast.sidekick.role}), or "${cast.villain.name}" (Bug Gremlin, only for real bugs/crashes). NEVER use filenames as speakers!
STRICT STORY RULES:
- Use the REAL README and commit details provided so the project's actual world & concrete incidents drive EVERY joke and dialogue!
- Every 2-line dialogue MUST be a direct Call-and-Response (Line 2 directly answers Line 1!).
- ZERO git/tech slop: NEVER write "pushed to main", "refactored the codebase", "tectonic shift", "milestone", "enhanced functionality", or file extensions!
- Keep narratorBox <= 44 chars, each dialogue line <= 12 words, caption <= 18 words.
- Direct EVERY panel with a unique "scene" (NEVER repeat setting, mood, or camera on consecutive panels!):
  setting: ${(cat.settings || []).join(', ')}
  mood: ${(cat.moods || []).join(', ')}
  camera: ${(cat.cameras || []).join(', ')}
  pose/pose2: ${(cat.poses || []).join(', ')}
  prop: ${(cat.props || []).join(', ')}
Output strictly valid JSON only.`;

    for (let s = 0; s < total; s += BATCH) {
      const batch = out.chapters.slice(s, s + BATCH);
      const isFirst = s === 0;
      if (onProgress) onProgress(`✨ Directing Arcs ${s + 1}–${Math.min(total, s + BATCH)} of ${total}...`);

      const digest = {
        repoName: story.meta.repoName,
        whatThisProjectIs: story.context?.worldPitch || story.meta.tagline,
        ...(isFirst && story.context?.readme ? { readmeExcerpt: story.context.readme.slice(0, 1200) } : {}),
        cast: { builder: cast.builder.name, sidekick: cast.sidekick.name, villain: cast.villain.name },
        ...(storySoFar ? { storySoFar, runningJoke } : {}),
        arcs: batch.map((ch) => ({
          id: ch.id,
          arcNumber: ch.number,
          allCommitsInArc: (commitsByCh.get(ch.number) || []).slice(0, 24),
          panels: ch.panels.map((p) => ({
            id: p.id, date: p.date, hour: p.hour, author: p.author, commitTitle: p.rawMessage,
            ...(p.commitBody ? { commitDetails: p.commitBody.slice(0, 260) } : {}),
            added: p.added, deleted: p.deleted,
          })),
        })),
      };

      const schema = isFirst
        ? '{"issueTitle":"","genre":"","tagline":"","runningJoke":"","storySoFar":"","chapters":[{"id":"","title":"","subtitle":""}],"panels":[{"id":"","narratorBox":"","headline":"","sfx":"","dialogue":[{"speaker":"","text":""}],"caption":"","scene":{"setting":"","mood":"","camera":"","pose":"","pose2":"","prop":""}}],"characterBios":{"path":""}}'
        : '{"storySoFar":"","chapters":[{"id":"","title":"","subtitle":""}],"panels":[{"id":"","narratorBox":"","headline":"","sfx":"","dialogue":[{"speaker":"","text":""}],"caption":"","scene":{"setting":"","mood":"","camera":"","pose":"","pose2":"","prop":""}}]}';

      const { content, modelUsed } = await callBrowserAi(config, [
        { role: 'system', content: sysPrompt },
        { role: 'user', content: `Script Arcs ${s + 1}-${Math.min(total, s + BATCH)} of ${total}. Return ONLY valid JSON matching ${schema}\nContext:\n${JSON.stringify(digest)}` },
      ], 2800);
      lastModel = modelUsed;

      const script = repairAndParseJson(content);
      if (isFirst) {
        if (script.issueTitle) out.meta.issueTitle = String(script.issueTitle).slice(0, 80);
        if (script.genre) out.meta.genre = String(script.genre).toUpperCase().slice(0, 32);
        if (script.tagline) out.meta.tagline = String(script.tagline).slice(0, 200);
        if (script.runningJoke) runningJoke = String(script.runningJoke).slice(0, 180);
        if (script.characterBios) {
          for (const c of out.characters) {
            const b = script.characterBios[c.path] || script.characterBios[c.basename];
            if (b) c.bio = b;
          }
        }
      }
      if (script.storySoFar) storySoFar = String(script.storySoFar).slice(0, 320);

      const chMap = new Map((script.chapters || []).map((c) => [c.id, c]));
      const pnlMap = new Map((script.panels || []).map((p) => [p.id, p]));
      for (const ch of batch) {
        const ac = chMap.get(ch.id);
        if (ac?.title) ch.title = ac.title;
        if (ac?.subtitle) ch.subtitle = ac.subtitle;
        for (const p of ch.panels) {
          const ap = pnlMap.get(p.id);
          if (!ap) continue;
          if (ap.narratorBox) p.narratorBox = ap.narratorBox;
          if (ap.headline) p.headline = ap.headline;
          if (ap.sfx) p.sfx = String(ap.sfx).toUpperCase().slice(0, 14);
          if (ap.caption) p.caption = ap.caption;
          if (Array.isArray(ap.dialogue) && ap.dialogue.length) p.dialogue = ap.dialogue.slice(0, 2);
          if (ap.scene && typeof ap.scene === 'object') p.scene = { ...p.scene, ...ap.scene };
        }
      }
    }

    out.meta.aiScripted = true;
    out.meta.aiModel = lastModel;
    out.meta.aiProvider = config.provider === 'openrouter' ? 'OpenRouter (:free)' : config.provider;
    return out;
  }

  // Built-in Demo Story so GitHub Pages loads instantaneously
  function getStaticDemoStory() {
    return {
      meta: {
        repoName: 'project-phoenix',
        issueTitle: 'THE RISE OF PROJECT PHOENIX',
        repoPath: 'demo://project-phoenix',
        totalCommits: 48,
        totalAuthors: 4,
        totalFiles: 37,
        totalPanels: 9,
        totalAdded: 14820,
        totalDeleted: 6390,
        dateStart: '2026-06-04',
        dateEnd: '2026-11-28',
        genre: 'REFACTOR ODYSSEY',
        tagline: 'Six months of midnight hotfixes, heroic rewrites, and one legendary emergency revert.',
        issueNumber: 1,
        isDemo: true,
      },
      authors: [
        { name: 'Maya Chen', commits: 21, added: 7420, deleted: 3180, title: 'Lead Author' },
        { name: 'Devon Park', commits: 14, added: 4210, deleted: 1890, title: 'Bug Hunter' },
        { name: 'Sora Patel', commits: 9, added: 2640, deleted: 980, title: 'Night Owl' },
        { name: 'Alex Rivera', commits: 4, added: 550, deleted: 340, title: 'Contributor' },
      ],
      characters: [
        { path: 'src/engine/syncWorker.ts', basename: 'syncWorker.ts', archetype: 'Core Weaver', archetypeIcon: 'spark', commits: 24, added: 3420, deleted: 1940, fixCommits: 9, lateNightCommits: 5, isDeleted: false, isProtagonist: true, fixRatio: 0.38, traits: ['PROTAGONIST', 'BATTLE-SCARRED', 'NIGHT OWL'], bio: 'The beating heart of project-phoenix: 24 commits, 9 bug skirmishes, and 5 midnight rewrites.', chapterActivity: [6, 11, 7], seed: 918273 },
        { path: 'src/ui/CanvasBoard.tsx', basename: 'CanvasBoard.tsx', archetype: 'UI Illusionist', archetypeIcon: 'wand', commits: 18, added: 2890, deleted: 1120, fixCommits: 5, lateNightCommits: 3, isDeleted: false, isProtagonist: false, fixRatio: 0.28, traits: ['HOTSPOT', 'NIGHT OWL'], bio: 'Painted every frame of the product across 18 commits (+2,890 / -1,120).', chapterActivity: [5, 7, 6], seed: 445192 },
        { path: 'src/legacy/v1Parser.js', basename: 'v1Parser.js', archetype: 'Core Weaver', archetypeIcon: 'spark', commits: 11, added: 1410, deleted: 1410, fixCommits: 6, lateNightCommits: 1, isDeleted: true, isProtagonist: false, fixRatio: 0.55, traits: ['FALLEN HERO', 'BATTLE-SCARRED'], bio: 'Fought through 11 commits and 6 hotfixes before vanishing in Act II.', chapterActivity: [7, 4, 0], seed: 773104 },
        { path: 'db/schema.sql', basename: 'schema.sql', archetype: 'Data Vault-Keeper', archetypeIcon: 'vault', commits: 12, added: 960, deleted: 210, fixCommits: 2, lateNightCommits: 1, isDeleted: false, isProtagonist: false, fixRatio: 0.17, traits: ['STEADY ALLY'], bio: 'Guarded the data model silently across all three acts.', chapterActivity: [4, 4, 4], seed: 204819 },
        { path: 'styles/zineTheme.css', basename: 'zineTheme.css', archetype: 'Style Artist', archetypeIcon: 'brush', commits: 14, added: 1580, deleted: 640, fixCommits: 2, lateNightCommits: 3, isDeleted: false, isProtagonist: false, fixRatio: 0.14, traits: ['NIGHT OWL'], bio: 'Reinvented the entire visual identity twice under neon studio lamps.', chapterActivity: [4, 5, 5], seed: 619044 },
        { path: 'tests/syncWorker.test.ts', basename: 'syncWorker.test.ts', archetype: 'Test Sentinel', archetypeIcon: 'shield', commits: 13, added: 1640, deleted: 310, fixCommits: 3, lateNightCommits: 0, isDeleted: false, isProtagonist: false, fixRatio: 0.23, traits: ['STEADY ALLY'], bio: 'Recruited in Act II after the cache race condition; held the line ever since.', chapterActivity: [0, 6, 7], seed: 338912 },
        { path: 'server/gateway.py', basename: 'gateway.py', archetype: 'Backend Knight', archetypeIcon: 'sword', commits: 10, added: 1290, deleted: 440, fixCommits: 4, lateNightCommits: 2, isDeleted: false, isProtagonist: false, fixRatio: 0.4, traits: ['BATTLE-SCARRED', 'NIGHT OWL'], bio: 'Defended the API perimeter through 4 urgent production patches.', chapterActivity: [3, 4, 3], seed: 551029 },
        { path: 'package.json', basename: 'package.json', archetype: 'Config Architect', archetypeIcon: 'gear', commits: 9, added: 185, deleted: 112, fixCommits: 1, lateNightCommits: 0, isDeleted: false, isProtagonist: false, fixRatio: 0.11, traits: ['STEADY ALLY'], bio: 'Quietly orchestrated dependencies through every pivot.', chapterActivity: [3, 3, 3], seed: 102938 },
      ],
      duos: [
        { fileA: 'src/engine/syncWorker.ts', fileB: 'tests/syncWorker.test.ts', baseA: 'syncWorker.ts', baseB: 'syncWorker.test.ts', coChanges: 11, bondStrength: 85, label: 'TWIN SOULS' },
        { fileA: 'src/ui/CanvasBoard.tsx', fileB: 'styles/zineTheme.css', baseA: 'CanvasBoard.tsx', baseB: 'zineTheme.css', coChanges: 9, bondStrength: 64, label: 'PARTNERS IN CRIME' },
        { fileA: 'src/engine/syncWorker.ts', fileB: 'server/gateway.py', baseA: 'syncWorker.ts', baseB: 'gateway.py', coChanges: 6, bondStrength: 60, label: 'PARTNERS IN CRIME' },
      ],
      chapters: [
        {
          id: 'chapter-1', number: 1, title: 'ACT I: THE SPARK OF GENESIS', subtitle: 'Where a weekend prototype caught fire and refused to slow down', dateStart: '2026-06-04', dateEnd: '2026-07-19', commitCount: 15, added: 5120, deleted: 840,
          panels: [
            { id: 'panel-1-1', chapterNumber: 1, type: 'GENESIS', layout: 'wide', sfx: 'KRA-ZAP!', badge: 'ORIGIN STORY', narratorBox: 'JUNE 4TH. AN EMPTY DIRECTORY... UNTIL MAYA HIT GIT INIT!', headline: 'In the Beginning, There Was git init', caption: 'Maya Chen ignited the repository with 5 founding files (+1,240 lines).', dialogue: [{ speaker: 'syncWorker.ts', text: 'Core engine online! 1,240 fresh lines ready to roll!' }, { speaker: 'CanvasBoard.tsx', text: 'Give me a frame buffer and watch me paint!' }], speakerFile: 'src/engine/syncWorker.ts', commitHash: 'a1b2c3d', author: 'Maya Chen', date: '2026-06-04', hour: 14, added: 1240, deleted: 0, filesChanged: 5, featuredFiles: ['src/engine/syncWorker.ts', 'src/ui/CanvasBoard.tsx'], rawMessage: 'feat: initial prototype with live canvas & rough sync worker' },
            { id: 'panel-1-2', chapterNumber: 1, type: 'MIDNIGHT_OIL', layout: 'normal', sfx: '02:41 AM!', badge: 'AFTER HOURS', narratorBox: 'MEANWHILE, AT 2:41 AM WHILE THE CITY SLEPT...', headline: 'Coded While the City Slept', caption: 'Sora Patel pushed a 02:41 AM visual overhaul with ink & halftone glow.', dialogue: [{ speaker: 'zineTheme.css', text: 'Just one more halftone tweak before sunrise...' }], speakerFile: 'styles/zineTheme.css', commitHash: 'e4f5a6b', author: 'Sora Patel', date: '2026-06-18', hour: 2, added: 680, deleted: 120, filesChanged: 3, featuredFiles: ['styles/zineTheme.css', 'src/ui/CanvasBoard.tsx'], rawMessage: 'style: ink outlines, halftone grain, and snapping guides' },
            { id: 'panel-1-3', chapterNumber: 1, type: 'BOSS_FIGHT', layout: 'normal', sfx: 'KRA-POW!', badge: 'BUG BOSS FIGHT', narratorBox: 'SUDDENLY! A PHANTOM RACE CONDITION SMASHED THROUGH THE SOCKET!', headline: 'The Phantom Race Condition Strikes', caption: 'Devon Park hunted down a duplicate queue-flush bug inside v1Parser.js.', dialogue: [{ speaker: 'v1Parser.js', text: 'Hold it back! Duplicate packets are flooding the queue!' }], speakerFile: 'src/legacy/v1Parser.js', commitHash: '9c8d7e6', author: 'Devon Park', date: '2026-07-12', hour: 19, added: 195, deleted: 140, filesChanged: 2, featuredFiles: ['src/legacy/v1Parser.js', 'server/gateway.py'], rawMessage: 'fix: stop duplicate queue flush when socket reconnects twice' },
          ],
        },
        {
          id: 'chapter-2', number: 2, title: 'ACT II: THE REFACTOR TEMPEST', subtitle: 'Tearing out the legacy engine mid-flight — and hitting rewind once', dateStart: '2026-08-03', dateEnd: '2026-10-05', commitCount: 19, added: 5890, deleted: 4320,
          panels: [
            { id: 'panel-2-1', chapterNumber: 2, type: 'REFACTOR_STORM', layout: 'wide', sfx: 'KA-BOOM!', badge: 'REFACTOR STORM', narratorBox: 'AUGUST 19TH. MAYA PULLED THE PIN ON A 3,120-LINE REWRITE...', headline: 'Tectonic Shift: 3,120 Lines Reshaped', caption: 'Maya Chen replaced polling with immutable state snapshots across 11 files.', dialogue: [{ speaker: 'syncWorker.ts', text: 'Out with polling! Immutable snapshots take over now!' }, { speaker: 'schema.sql', text: 'Easy!! My tables are shaking down here!' }], speakerFile: 'src/engine/syncWorker.ts', commitHash: 'f1e2d3c', author: 'Maya Chen', date: '2026-08-19', hour: 16, added: 1980, deleted: 1140, filesChanged: 11, featuredFiles: ['src/engine/syncWorker.ts', 'db/schema.sql'], rawMessage: 'refactor: rewrite syncWorker around immutable state snapshots' },
            { id: 'panel-2-2', chapterNumber: 2, type: 'REVERT_TWIST', layout: 'normal', sfx: 'CTRL+Z!', badge: 'PLOT TWIST', narratorBox: 'TWO WEEKS LATER — LATENCY SPIKED 4X IN PRODUCTION!', headline: 'Wait — Turn the Ship Around!', caption: 'Devon Park slammed the emergency brake and reverted the binary codec.', dialogue: [{ speaker: 'gateway.py', text: 'ABORT! Roll back that binary packer RIGHT NOW!' }], speakerFile: 'server/gateway.py', commitHash: '7a6b5c4', author: 'Devon Park', date: '2026-09-02', hour: 11, added: 210, deleted: 540, filesChanged: 4, featuredFiles: ['server/gateway.py', 'src/engine/syncWorker.ts'], rawMessage: 'Revert "perf: experimental zero-copy binary frame packer"' },
            { id: 'panel-2-3', chapterNumber: 2, type: 'MASS_PURGE', layout: 'normal', sfx: 'SNAP!', badge: 'MASS DELETION', narratorBox: 'AND SO, A FOUNDING HERO VANISHED FOREVER...', headline: '1,640 Lines Vanished Into Dust', caption: 'Farewell, v1Parser.js. Retired after 11 heroic commits.', dialogue: [{ speaker: 'v1Parser.js', text: 'Tell the main branch... I parsed my best...' }], speakerFile: 'src/legacy/v1Parser.js', commitHash: '3b2a1c9', author: 'Maya Chen', date: '2026-09-28', hour: 15, added: 95, deleted: 1640, filesChanged: 6, featuredFiles: ['src/legacy/v1Parser.js', 'tests/syncWorker.test.ts'], rawMessage: 'chore: delete legacy v1Parser and dead fallback adapters' },
          ],
        },
        {
          id: 'chapter-3', number: 3, title: 'ACT III: THE V1.0.0 MILESTONE', subtitle: 'Armored with tests, polished at 3 AM, and launched to the world', dateStart: '2026-10-14', dateEnd: '2026-11-28', commitCount: 14, added: 3810, deleted: 1230,
          panels: [
            { id: 'panel-3-1', chapterNumber: 3, type: 'BOSS_FIGHT', layout: 'normal', sfx: 'CRUNCH!', badge: 'FINAL BOSS', narratorBox: 'BEFORE LAUNCH, 42 FUZZ TESTS STOOD GUARD AT THE GATE!', headline: 'The Test Sentinel Holds the Gate', caption: 'Devon Park forged 42 integration tests to lock down every sync edge case.', dialogue: [{ speaker: 'syncWorker.test.ts', text: 'None shall merge without 42 green assertions!' }], speakerFile: 'tests/syncWorker.test.ts', commitHash: '5d4e3f2', author: 'Devon Park', date: '2026-10-29', hour: 17, added: 890, deleted: 110, filesChanged: 3, featuredFiles: ['tests/syncWorker.test.ts', 'src/engine/syncWorker.ts'], rawMessage: 'test: fuzz concurrent offline edits & conflict resolution' },
            { id: 'panel-3-2', chapterNumber: 3, type: 'MIDNIGHT_OIL', layout: 'normal', sfx: '03:17 AM!', badge: 'LAUNCH EVE', narratorBox: 'HOURS BEFORE LAUNCH — ONE FINAL 60FPS TUNING PASS...', headline: 'One Last Polish Before Dawn', caption: 'Sora Patel batched canvas draw calls at 3:17 AM for silky 60fps zoom.', dialogue: [{ speaker: 'CanvasBoard.tsx', text: '60fps locked! Somebody hide the espresso machine!' }], speakerFile: 'src/ui/CanvasBoard.tsx', commitHash: '8e7d6c5', author: 'Sora Patel', date: '2026-11-24', hour: 3, added: 430, deleted: 260, filesChanged: 3, featuredFiles: ['src/ui/CanvasBoard.tsx', 'styles/zineTheme.css'], rawMessage: 'perf: batch canvas layer draws for buttery 60fps zoom' },
            { id: 'panel-3-3', chapterNumber: 3, type: 'MILESTONE_RELEASE', layout: 'wide', sfx: 'SHIP IT!', badge: 'RELEASE V1.0.0', narratorBox: 'NOVEMBER 28TH. 48 COMMITS LATER — PHOENIX TAKES FLIGHT!', headline: 'Victory Lap: v1.0.0 Goes Live', caption: 'After 48 commits, 1 revert, and 1,640 deleted legacy lines, v1.0.0 shipped.', dialogue: [{ speaker: 'syncWorker.ts', text: 'Tag v1.0.0 is LIVE! Not a single console error!' }, { speaker: 'CanvasBoard.tsx', text: 'Best sequel hook ever — see you in v2.0!' }], speakerFile: 'src/engine/syncWorker.ts', commitHash: '1a9b8c7', author: 'Maya Chen', date: '2026-11-28', hour: 10, added: 310, deleted: 45, filesChanged: 4, featuredFiles: ['src/engine/syncWorker.ts', 'src/ui/CanvasBoard.tsx'], rawMessage: 'release: v1.0.0 — Phoenix takes flight!' },
          ],
        },
      ],
      timeline: [
        { index: 0, hash: 'a1b2c3d', date: '2026-06-04', author: 'Maya Chen', subject: 'feat: initial prototype with live canvas', added: 1240, deleted: 0, churn: 1240, isFix: false, isLateNight: false, isRelease: false, panelId: 'panel-1-1' },
        { index: 1, hash: 'e4f5a6b', date: '2026-06-18', author: 'Sora Patel', subject: 'style: ink outlines, halftone grain, and snapping guides', added: 680, deleted: 120, churn: 800, isFix: false, isLateNight: true, isRelease: false, panelId: 'panel-1-2' },
        { index: 2, hash: '9c8d7e6', date: '2026-07-12', author: 'Devon Park', subject: 'fix: stop duplicate queue flush on reconnect', added: 195, deleted: 140, churn: 335, isFix: true, isLateNight: false, isRelease: false, panelId: 'panel-1-3' },
        { index: 3, hash: 'f1e2d3c', date: '2026-08-19', author: 'Maya Chen', subject: 'refactor: rewrite syncWorker around immutable snapshots', added: 1980, deleted: 1140, churn: 3120, isFix: false, isLateNight: false, isRelease: false, panelId: 'panel-2-1' },
        { index: 4, hash: '7a6b5c4', date: '2026-09-02', author: 'Devon Park', subject: 'Revert "perf: experimental zero-copy binary frame packer"', added: 210, deleted: 540, churn: 750, isFix: false, isLateNight: false, isRelease: false, panelId: 'panel-2-2' },
        { index: 5, hash: '3b2a1c9', date: '2026-09-28', author: 'Maya Chen', subject: 'chore: delete legacy v1Parser and dead fallback adapters', added: 95, deleted: 1640, churn: 1735, isFix: false, isLateNight: false, isRelease: false, panelId: 'panel-2-3' },
        { index: 6, hash: '5d4e3f2', date: '2026-10-29', author: 'Devon Park', subject: 'test: fuzz concurrent offline edits & conflict resolution', added: 890, deleted: 110, churn: 1000, isFix: true, isLateNight: false, isRelease: false, panelId: 'panel-3-1' },
        { index: 7, hash: '8e7d6c5', date: '2026-11-24', author: 'Sora Patel', subject: 'perf: batch canvas layer draws for buttery 60fps zoom', added: 430, deleted: 260, churn: 690, isFix: false, isLateNight: true, isRelease: false, panelId: 'panel-3-2' },
        { index: 8, hash: '1a9b8c7', date: '2026-11-28', author: 'Maya Chen', subject: 'release: v1.0.0 — Phoenix takes flight!', added: 310, deleted: 45, churn: 355, isFix: false, isLateNight: false, isRelease: true, panelId: 'panel-3-3' },
      ],
    };
  }

  global.GitHubComicBridge = {
    parseGitHubRef,
    analyzeGitHubRepo,
    callBrowserAi,
    rewriteStoryInBrowser,
    getStaticDemoStory,
  };
})(typeof window !== 'undefined' ? window : globalThis);
