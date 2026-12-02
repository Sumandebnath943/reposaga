import { execFileSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const MAX_COMMITS = 1200;

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function classifyArchetype(filePath) {
  const lower = filePath.toLowerCase();
  const base = path.basename(lower);
  const ext = path.extname(lower);

  if (base.includes('test') || base.includes('spec') || lower.includes('__tests__')) {
    return { role: 'Test Sentinel', icon: 'shield', color: '#2B8A3E' };
  }
  if (['.css', '.scss', '.sass', '.less', '.styl'].includes(ext)) {
    return { role: 'Style Artist', icon: 'brush', color: '#D6336C' };
  }
  if (['.tsx', '.jsx', '.vue', '.svelte', '.html'].includes(ext)) {
    return { role: 'UI Illusionist', icon: 'wand', color: '#1C7ED6' };
  }
  if (['.sql', '.prisma', '.graphql', '.gql', '.db'].includes(ext) || lower.includes('schema') || lower.includes('migration')) {
    return { role: 'Data Vault-Keeper', icon: 'vault', color: '#7048E8' };
  }
  if (['.json', '.yaml', '.yml', '.toml', '.env', '.ini'].includes(ext) || base.startsWith('dockerfile') || base.includes('config')) {
    return { role: 'Config Architect', icon: 'gear', color: '#E67700' };
  }
  if (['.md', '.mdx', '.txt', '.rst'].includes(ext)) {
    return { role: 'Lore Chronicler', icon: 'scroll', color: '#5C940D' };
  }
  if (['.py', '.go', '.rs', '.java', '.cs', '.rb', '.php', '.cpp', '.c'].includes(ext)) {
    return { role: 'Backend Knight', icon: 'sword', color: '#C92A2A' };
  }
  if (['.ts', '.js', '.mjs', '.cjs'].includes(ext)) {
    return { role: 'Core Weaver', icon: 'spark', color: '#1971C2' };
  }
  return { role: 'Mystery Artifact', icon: 'orb', color: '#495057' };
}

function normalizeRenamedPath(raw) {
  // Handle git rename formats like "src/{old.js => new.js}" or "old.js => new.js"
  if (!raw.includes('=>')) return raw.trim();
  const braceMatch = raw.match(/^(.*)\{(.*)\s=>\s(.*)\}(.*)$/);
  if (braceMatch) {
    return `${braceMatch[1]}${braceMatch[3]}${braceMatch[4]}`.replace(/\/+/g, '/').trim();
  }
  const parts = raw.split('=>');
  return parts[parts.length - 1].trim();
}

function runGit(repoPath, args) {
  return execFileSync('git', ['-c', 'safe.directory=*', ...args], {
    cwd: repoPath,
    encoding: 'utf8',
    maxBuffer: 50 * 1024 * 1024,
    windowsHide: true,
  });
}

function parseGitLog(repoPath) {
  const sep = '---REPOSAGA_COMMIT---';
  const fieldSep = '|||';
  const format = `${sep}%n%H${fieldSep}%h${fieldSep}%an${fieldSep}%aI${fieldSep}%D${fieldSep}%s`;

  const output = runGit(repoPath, [
    'log',
    '--reverse',
    `-n`,
    String(MAX_COMMITS),
    `--format=${format}`,
    '--numstat',
  ]);

  const rawCommits = output.split(sep).map((s) => s.trim()).filter(Boolean);
  const commits = [];

  for (const block of rawCommits) {
    const lines = block.split(/\r?\n/);
    const header = lines[0];
    if (!header) continue;
    const [hash, shortHash, author, isoDate, refsRaw, ...subjectParts] = header.split(fieldSep);
    const subject = subjectParts.join(fieldSep).trim();
    const date = new Date(isoDate);
    const hour = isNaN(date.getTime()) ? 12 : date.getHours();

    // Parse tags from refs
    const tags = [];
    if (refsRaw) {
      const tagMatches = refsRaw.matchAll(/tag:\s*([^,]+)/g);
      for (const m of tagMatches) {
        tags.push(m[1].trim());
      }
    }

    const files = [];
    let added = 0;
    let deleted = 0;

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const parts = line.split('\t');
      if (parts.length < 3) continue;
      const addVal = parts[0] === '-' ? 0 : parseInt(parts[0], 10) || 0;
      const delVal = parts[1] === '-' ? 0 : parseInt(parts[1], 10) || 0;
      const filePath = normalizeRenamedPath(parts.slice(2).join('\t'));
      if (!filePath) continue;
      added += addVal;
      deleted += delVal;
      files.push({ path: filePath, added: addVal, deleted: delVal });
    }

    const lowerSub = subject.toLowerCase();
    const isFix = /\b(fix|bug|hotfix|patch|crash|broken|issue|error|oops|typo|wtf|urgent)\b/.test(lowerSub);
    const isRevert = /\brevert\b/.test(lowerSub);
    const isRefactor = /\b(refactor|rewrite|overhaul|restructure|migrate|cleanup|clean up|redesign|v2)\b/.test(lowerSub);
    const isMerge = /^merge\b/i.test(subject);
    const isLateNight = hour >= 0 && hour < 5;
    const isRelease = tags.length > 0 || /\b(release|v\d+\.\d+|launch|ship|deploy)\b/.test(lowerSub);

    commits.push({
      hash,
      shortHash,
      author: author || 'Anonymous Dev',
      isoDate,
      timestamp: date.getTime() || 0,
      dateLabel: isoDate.slice(0, 10),
      hour,
      tags,
      subject: subject || '(no commit message)',
      files,
      added,
      deleted,
      churn: added + deleted,
      isFix,
      isRevert,
      isRefactor,
      isMerge,
      isLateNight,
      isRelease,
    });
  }

  return commits;
}

function getCurrentTrackedFiles(repoPath) {
  try {
    const out = runGit(repoPath, ['ls-files']);
    return new Set(out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean));
  } catch {
    return new Set();
  }
}

function detectChapters(commits) {
  if (commits.length === 0) return [];
  if (commits.length <= 6) {
    return [{ commits, reason: 'origin' }];
  }

  // Compute day gaps
  const targetChapters = Math.min(6, Math.max(2, Math.ceil(commits.length / 18)));
  const splitIndices = new Set([0]);

  // Split on tags or large time gaps (> 10 days)
  const TEN_DAYS = 10 * 24 * 60 * 60 * 1000;
  for (let i = 1; i < commits.length; i++) {
    const gap = commits[i].timestamp - commits[i - 1].timestamp;
    if (gap > TEN_DAYS && i - Math.max(...splitIndices) >= 3) {
      splitIndices.add(i);
    } else if (commits[i - 1].tags.length > 0 && i - Math.max(...splitIndices) >= 4) {
      splitIndices.add(i);
    }
  }

  let splits = Array.from(splitIndices).sort((a, b) => a - b);

  // If too many chapters, keep the largest gaps + evenly spaced
  if (splits.length > 6) {
    const scored = splits.slice(1).map((idx) => ({
      idx,
      score:
        (commits[idx].timestamp - commits[idx - 1].timestamp) +
        (commits[idx - 1].tags.length > 0 ? TEN_DAYS * 3 : 0),
    }));
    scored.sort((a, b) => b.score - a.score);
    splits = [0, ...scored.slice(0, 5).map((s) => s.idx).sort((a, b) => a - b)];
  }

  // If only 1 chapter and enough commits, split into 3-4 acts
  if (splits.length === 1 && commits.length >= 10) {
    const acts = Math.min(4, Math.max(2, Math.round(commits.length / 8)));
    splits = [];
    for (let a = 0; a < acts; a++) {
      splits.push(Math.floor((a * commits.length) / acts));
    }
  }

  const chapters = [];
  for (let i = 0; i < splits.length; i++) {
    const start = splits[i];
    const end = i + 1 < splits.length ? splits[i + 1] : commits.length;
    const slice = commits.slice(start, end);
    if (slice.length > 0) {
      chapters.push({ commits: slice });
    }
  }
  return chapters;
}

function titleChapter(chapterCommits, index, totalChapters) {
  const added = chapterCommits.reduce((s, c) => s + c.added, 0);
  const deleted = chapterCommits.reduce((s, c) => s + c.deleted, 0);
  const fixes = chapterCommits.filter((c) => c.isFix).length;
  const lateNights = chapterCommits.filter((c) => c.isLateNight).length;
  const refactors = chapterCommits.filter((c) => c.isRefactor).length;
  const tags = chapterCommits.flatMap((c) => c.tags);

  if (index === 0) {
    return {
      title: 'Act I: The Spark of Genesis',
      subtitle: 'Where blank folders became a living codebase',
      mood: 'hopeful',
    };
  }
  if (tags.length > 0) {
    const lastTag = tags[tags.length - 1];
    return {
      title: `Act ${toRoman(index + 1)}: The ${lastTag} Milestone`,
      subtitle: `Shipping pressure peaks as ${lastTag} lands on main`,
      mood: 'triumphant',
    };
  }
  if (deleted > added * 1.15 && deleted > 200) {
    return {
      title: `Act ${toRoman(index + 1)}: The Great Pruning`,
      subtitle: `${deleted.toLocaleString()} lines vanished in a bold simplification`,
      mood: 'dramatic',
    };
  }
  if (fixes / chapterCommits.length >= 0.4 && fixes >= 3) {
    return {
      title: `Act ${toRoman(index + 1)}: Siege of the Bugs`,
      subtitle: `${fixes} fierce bug-squashing skirmishes across the repo`,
      mood: 'tense',
    };
  }
  if (lateNights / chapterCommits.length >= 0.3 && lateNights >= 2) {
    return {
      title: `Act ${toRoman(index + 1)}: The Midnight Grind`,
      subtitle: 'Fuelled by caffeine and after-hours breakthroughs',
      mood: 'nocturnal',
    };
  }
  if (refactors >= 2 || (added > 1000 && deleted > 600)) {
    return {
      title: `Act ${toRoman(index + 1)}: The Refactor Tempest`,
      subtitle: 'Rewiring the engine mid-flight without losing altitude',
      mood: 'chaotic',
    };
  }
  if (index === totalChapters - 1) {
    return {
      title: `Act ${toRoman(index + 1)}: The Current Frontier`,
      subtitle: 'Latest dispatches from the active branch',
      mood: 'triumphant',
    };
  }
  return {
    title: `Act ${toRoman(index + 1)}: Rising Momentum`,
    subtitle: `${chapterCommits.length} commits pushing the architecture forward`,
    mood: 'steady',
  };
}

function toRoman(n) {
  const map = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  return map[n - 1] || String(n);
}

function selectChapterPanels(chapterCommits, chapterNumber, totalChapters, avgChurn) {
  const panels = [];
  const usedHashes = new Set();

  const pickPanel = (commit, type, layout, sfx, badge, headline, caption) => {
    if (!commit || usedHashes.has(commit.hash)) return;
    usedHashes.add(commit.hash);

    const topFiles = [...commit.files]
      .sort((a, b) => (b.added + b.deleted) - (a.added + a.deleted))
      .slice(0, 3)
      .map((f) => f.path);

    const baseFiles = topFiles.map((fp) => path.basename(fp));
    const speaker1 = baseFiles[0] || 'core';
    const speaker2 = baseFiles[1] || null;

    const narratorByType = {
      GENESIS: `DAY ONE — ${commit.dateLabel}. AN EMPTY FOLDER AWAKENS...`,
      REFACTOR_STORM: `WARNING: MASSIVE STRUCTURAL REWIRE IN PROGRESS...`,
      MASS_PURGE: `THE GREAT PRUNING — ${commit.deleted.toLocaleString()} LINES ERASED...`,
      BOSS_FIGHT: `RED ALERT! A BUG BREACHED THE PERIMETER...`,
      MIDNIGHT_OIL: `MEANWHILE, AT ${String(commit.hour).padStart(2, '0')}:XX AM...`,
      REVERT_TWIST: `PLOT TWIST! EMERGENCY ROLLBACK TRIGGERED...`,
      MILESTONE_RELEASE: `COUNTDOWN COMPLETE — RELEASE LOCKED IN...`,
      CHAPTER_CLIMAX: `ACT ${toRoman(chapterNumber)} HEATS UP ON ${commit.dateLabel}...`,
    };

    const replyByType = {
      GENESIS: 'Strap in — this codebase is going places!',
      REFACTOR_STORM: 'Hold onto your imports! Everything is moving!',
      MASS_PURGE: 'Tell the git log... I tried my best.',
      BOSS_FIGHT: 'Patch incoming — cover the edge cases!',
      MIDNIGHT_OIL: 'Is that coffee #4 or #5?',
      REVERT_TWIST: 'Abort! Pretend that commit never happened!',
      MILESTONE_RELEASE: 'Tests green! Pop the confetti!',
      CHAPTER_CLIMAX: `That's +${commit.added} fresh lines on the board!`,
    };

    const dialogue = [{ speaker: speaker1, text: truncate(commit.subject, 76) }];
    if (speaker2) {
      dialogue.push({ speaker: speaker2, text: replyByType[type] || 'Right behind you!' });
    }

    panels.push({
      id: `panel-${chapterNumber}-${panels.length + 1}`,
      chapterNumber,
      type,
      layout,
      sfx,
      badge,
      narratorBox: narratorByType[type] || `MEANWHILE ON ${commit.dateLabel}...`,
      headline,
      caption,
      speechBubble: truncate(commit.subject, 78),
      dialogue,
      speakerFile: topFiles[0] || null,
      commitHash: commit.shortHash,
      author: commit.author,
      date: commit.dateLabel,
      hour: commit.hour,
      added: commit.added,
      deleted: commit.deleted,
      filesChanged: commit.files.length,
      featuredFiles: topFiles,
      rawMessage: commit.subject,
    });
  };

  // 1. Genesis panel for Chapter 1 first commit
  if (chapterNumber === 1 && chapterCommits.length > 0) {
    const first = chapterCommits[0];
    pickPanel(
      first,
      'GENESIS',
      'wide',
      'ZAP!',
      'ORIGIN STORY',
      'In the Beginning, There Was `git init`',
      `${first.author} ignited the repository with ${first.files.length || 1} founding file${first.files.length === 1 ? '' : 's'} (+${first.added.toLocaleString()} lines).`
    );
  }

  // 2. Revert Plot Twist
  const revertCommit = chapterCommits.find((c) => c.isRevert && !usedHashes.has(c.hash));
  if (revertCommit) {
    pickPanel(
      revertCommit,
      'REVERT_TWIST',
      'normal',
      'REWIND!',
      'PLOT TWIST',
      'Wait — Turn the Ship Around!',
      `${revertCommit.author} hit the emergency brake and rolled back history.`
    );
  }

  // 3. Mass Purge (Thanos Snap)
  const purgeCommit = [...chapterCommits]
    .filter((c) => !usedHashes.has(c.hash) && c.deleted >= Math.max(40, c.added * 1.8))
    .sort((a, b) => b.deleted - a.deleted)[0];
  if (purgeCommit) {
    pickPanel(
      purgeCommit,
      'MASS_PURGE',
      'normal',
      'SNAP!',
      'MASS DELETION',
      `${purgeCommit.deleted.toLocaleString()} Lines Vanished Into Dust`,
      `${purgeCommit.author} purged legacy weight across ${purgeCommit.files.length} file${purgeCommit.files.length === 1 ? '' : 's'}.`
    );
  }

  // 4. Refactor Storm (highest churn refactor or biggest churn)
  const refactorCommit = [...chapterCommits]
    .filter((c) => !usedHashes.has(c.hash) && (c.isRefactor || c.churn >= Math.max(80, avgChurn * 1.8)))
    .sort((a, b) => b.churn - a.churn)[0];
  if (refactorCommit) {
    pickPanel(
      refactorCommit,
      'REFACTOR_STORM',
      'wide',
      'BOOM!',
      'REFACTOR STORM',
      `Tectonic Shift: ${refactorCommit.churn.toLocaleString()} Lines Reshaped`,
      `${refactorCommit.author} tore open ${refactorCommit.files.length} files (+${refactorCommit.added} / -${refactorCommit.deleted}).`
    );
  }

  // 5. Boss Fight (biggest fix commit)
  const bossCommit = [...chapterCommits]
    .filter((c) => !usedHashes.has(c.hash) && c.isFix)
    .sort((a, b) => b.churn - a.churn)[0];
  if (bossCommit) {
    const fixCount = chapterCommits.filter((c) => c.isFix).length;
    pickPanel(
      bossCommit,
      'BOSS_FIGHT',
      'normal',
      'POW!',
      'BUG BOSS FIGHT',
      fixCount > 2 ? `Battle #${fixCount} Against the Swarm` : 'A Wild Bug Appears!',
      `${bossCommit.author} struck back in ${bossCommit.files[0]?.path ? path.basename(bossCommit.files[0].path) : 'the codebase'}.`
    );
  }

  // 6. Midnight Oil (late-night commit)
  const midnightCommit = [...chapterCommits]
    .filter((c) => !usedHashes.has(c.hash) && c.isLateNight)
    .sort((a, b) => b.churn - a.churn)[0];
  if (midnightCommit) {
    const hh = String(midnightCommit.hour).padStart(2, '0');
    pickPanel(
      midnightCommit,
      'MIDNIGHT_OIL',
      'normal',
      `${hh}:XX AM!`,
      'AFTER HOURS',
      'Coded While the City Slept',
      `${midnightCommit.author} pushed a ${hh}:00 AM commit touching ${midnightCommit.files.length} files.`
    );
  }

  // 7. Milestone Release
  const releaseCommit = [...chapterCommits]
    .filter((c) => !usedHashes.has(c.hash) && c.isRelease)
    .pop();
  if (releaseCommit) {
    const label = releaseCommit.tags[0] || 'Milestone';
    pickPanel(
      releaseCommit,
      'MILESTONE_RELEASE',
      'wide',
      'SHIP IT!',
      `RELEASE ${label.toUpperCase()}`,
      `Victory Lap: ${label} Goes Live`,
      `${releaseCommit.author} sealed the chapter with a landmark milestone.`
    );
  }

  // Ensure every chapter has at least 2 panels (or 1 if chapter has 1 commit)
  const remaining = chapterCommits
    .filter((c) => !usedHashes.has(c.hash))
    .sort((a, b) => b.churn - a.churn);

  while (panels.length < Math.min(3, chapterCommits.length) && remaining.length > 0) {
    const next = remaining.shift();
    pickPanel(
      next,
      'CHAPTER_CLIMAX',
      panels.length === 0 ? 'wide' : 'normal',
      'WHOOSH!',
      'KEY BEAT',
      `Momentum Surge (+${next.added} / -${next.deleted})`,
      `${next.author} advanced ${next.files.length || 1} file${next.files.length === 1 ? '' : 's'} on ${next.dateLabel}.`
    );
  }

  // Keep panels in chronological order within chapter
  const orderMap = new Map(chapterCommits.map((c, idx) => [c.shortHash, idx]));
  panels.sort((a, b) => (orderMap.get(a.commitHash) ?? 0) - (orderMap.get(b.commitHash) ?? 0));

  // Normalize layouts so rows look crisp in a 2-column comic grid
  if (panels.length === 1) {
    panels[0].layout = 'wide';
  } else if (panels.length === 2) {
    panels[0].layout = 'normal';
    panels[1].layout = 'normal';
  } else if (panels.length % 2 === 1) {
    panels[0].layout = 'wide';
    for (let i = 1; i < panels.length; i++) panels[i].layout = 'normal';
  }

  return panels;
}

function truncate(text, max) {
  if (!text) return '';
  return text.length > max ? text.slice(0, max - 1) + '…' : text;
}

function detectGenre(commits, totalAdded, totalDeleted) {
  const fixRatio = commits.filter((c) => c.isFix).length / Math.max(1, commits.length);
  const nightRatio = commits.filter((c) => c.isLateNight).length / Math.max(1, commits.length);
  const refactorRatio = commits.filter((c) => c.isRefactor).length / Math.max(1, commits.length);

  if (nightRatio >= 0.28) return { genre: 'MIDNIGHT THRILLER', tagline: 'Forged under glowing monitors after dark.' };
  if (fixRatio >= 0.38) return { genre: 'ACTION SURVIVAL', tagline: 'A relentless war against edge cases and regressions.' };
  if (totalDeleted > totalAdded * 0.7 || refactorRatio >= 0.2) {
    return { genre: 'REFACTOR ODYSSEY', tagline: 'No sacred cows — constant reinvention in motion.' };
  }
  if (commits.length >= 100) return { genre: 'EPIC SAGA', tagline: 'A sprawling chronicle of architecture, drama, and evolution.' };
  return { genre: 'INDIE ORIGIN STORY', tagline: 'Fast moves, bold bets, and clean commits.' };
}

export function analyzeRepository(inputPath) {
  const resolvedPath = path.resolve(inputPath);
  if (!fs.existsSync(resolvedPath)) {
    throw new Error(`Directory not found: ${resolvedPath}`);
  }

  // Verify it is a git repo
  let gitRoot;
  try {
    gitRoot = runGit(resolvedPath, ['rev-parse', '--show-toplevel']).trim();
  } catch {
    throw new Error(`Not a Git repository: ${resolvedPath}`);
  }

  const commits = parseGitLog(gitRoot);
  if (commits.length === 0) {
    throw new Error(`This Git repository has no commits yet: ${gitRoot}`);
  }

  const trackedNow = getCurrentTrackedFiles(gitRoot);
  const repoName = path.basename(gitRoot);

  const totalAdded = commits.reduce((s, c) => s + c.added, 0);
  const totalDeleted = commits.reduce((s, c) => s + c.deleted, 0);
  const avgChurn = commits.reduce((s, c) => s + c.churn, 0) / commits.length;

  // Detect chapters
  const rawChapters = detectChapters(commits);
  const commitChapterMap = new Map();
  rawChapters.forEach((ch, idx) => {
    ch.commits.forEach((c) => commitChapterMap.set(c.hash, idx + 1));
  });

  // Author stats
  const authorMap = new Map();
  for (const c of commits) {
    if (!authorMap.has(c.author)) {
      authorMap.set(c.author, {
        name: c.author,
        commits: 0,
        added: 0,
        deleted: 0,
        lateNightCommits: 0,
        fixCommits: 0,
      });
    }
    const a = authorMap.get(c.author);
    a.commits += 1;
    a.added += c.added;
    a.deleted += c.deleted;
    if (c.isLateNight) a.lateNightCommits += 1;
    if (c.isFix) a.fixCommits += 1;
  }

  const authors = Array.from(authorMap.values())
    .sort((a, b) => b.commits - a.commits)
    .slice(0, 8)
    .map((a, idx) => {
      let title = 'Contributor';
      if (idx === 0) title = 'Lead Author';
      else if (a.lateNightCommits >= 3) title = 'Night Owl';
      else if (a.fixCommits / Math.max(1, a.commits) >= 0.4) title = 'Bug Hunter';
      else if (a.deleted > a.added) title = 'The Minimalist';
      return { ...a, title };
    });

  // File Character stats + Co-change coupling
  const fileMap = new Map();
  const pairMap = new Map();

  for (const c of commits) {
    const chapNum = commitChapterMap.get(c.hash) || 1;
    const touchedInCommit = [];

    for (const f of c.files) {
      // Skip lockfiles / noise from starring as main characters unless tiny repo
      if (!fileMap.has(f.path)) {
        fileMap.set(f.path, {
          path: f.path,
          basename: path.basename(f.path),
          ext: path.extname(f.path).toLowerCase() || 'file',
          commits: 0,
          added: 0,
          deleted: 0,
          fixCommits: 0,
          lateNightCommits: 0,
          firstChapter: chapNum,
          lastChapter: chapNum,
          chapterActivity: new Array(rawChapters.length).fill(0),
        });
      }
      const stat = fileMap.get(f.path);
      stat.commits += 1;
      stat.added += f.added;
      stat.deleted += f.deleted;
      if (c.isFix) stat.fixCommits += 1;
      if (c.isLateNight) stat.lateNightCommits += 1;
      stat.lastChapter = Math.max(stat.lastChapter, chapNum);
      stat.chapterActivity[chapNum - 1] += 1;
      touchedInCommit.push(f.path);
    }

    // Track co-changes (cap commits with > 15 files so huge formatting commits don't pollute duos)
    if (touchedInCommit.length >= 2 && touchedInCommit.length <= 15) {
      const unique = Array.from(new Set(touchedInCommit)).sort();
      for (let i = 0; i < unique.length; i++) {
        for (let j = i + 1; j < unique.length; j++) {
          const key = `${unique[i]}|||${unique[j]}`;
          pairMap.set(key, (pairMap.get(key) || 0) + 1);
        }
      }
    }
  }

  const isNoisyFile = (p) => /(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|\.min\.js|\.map)$/.test(p);

  const rankedFiles = Array.from(fileMap.values())
    .sort((a, b) => {
      const noiseA = isNoisyFile(a.path) ? 0.1 : 1;
      const noiseB = isNoisyFile(b.path) ? 0.1 : 1;
      const scoreA = (a.commits * 40 + Math.sqrt(a.added + a.deleted) * 3) * noiseA;
      const scoreB = (b.commits * 40 + Math.sqrt(b.added + b.deleted) * 3) * noiseB;
      return scoreB - scoreA;
    })
    .slice(0, 12);

  const characters = rankedFiles.map((f, idx) => {
    const archetype = classifyArchetype(f.path);
    const isDeleted = trackedNow.size > 0 && !trackedNow.has(f.path);
    const isProtagonist = idx === 0;
    const fixRatio = f.fixCommits / Math.max(1, f.commits);
    const traits = [];

    if (isProtagonist) traits.push('PROTAGONIST');
    if (isDeleted) traits.push('FALLEN HERO');
    if (fixRatio >= 0.3 && f.fixCommits >= 2) traits.push('BATTLE-SCARRED');
    if (f.lateNightCommits >= 2) traits.push('NIGHT OWL');
    if (f.commits >= Math.max(5, commits.length * 0.2)) traits.push('HOTSPOT');
    if (f.lastChapter === 1 && rawChapters.length > 2) traits.push('ANCIENT RELIC');
    if (traits.length === 0) traits.push('STEADY ALLY');

    let bio = `Touched in ${f.commits} commit${f.commits === 1 ? '' : 's'} (+${f.added.toLocaleString()} / -${f.deleted.toLocaleString()}).`;
    if (isDeleted) {
      bio = `Fought through ${f.commits} commits before vanishing in Act ${toRoman(f.lastChapter)}.`;
    } else if (fixRatio >= 0.35 && f.fixCommits >= 2) {
      bio = `Survived ${f.fixCommits} bug battles across ${f.commits} commits — scarred but standing.`;
    } else if (isProtagonist) {
      bio = `The beating heart of ${repoName}: ${f.commits} commits and ${(f.added + f.deleted).toLocaleString()} total churn.`;
    }

    return {
      ...f,
      netLines: f.added - f.deleted,
      archetype: archetype.role,
      archetypeIcon: archetype.icon,
      accentColor: archetype.color,
      isDeleted,
      isProtagonist,
      fixRatio: Number(fixRatio.toFixed(2)),
      traits,
      bio,
      seed: hashString(f.path),
    };
  });

  // Inseparable Duos
  const duos = Array.from(pairMap.entries())
    .map(([key, count]) => {
      const [fileA, fileB] = key.split('|||');
      const commitsA = fileMap.get(fileA)?.commits || 1;
      const commitsB = fileMap.get(fileB)?.commits || 1;
      const bondStrength = Math.round((count / Math.min(commitsA, commitsB)) * 100);
      return {
        fileA,
        fileB,
        baseA: path.basename(fileA),
        baseB: path.basename(fileB),
        coChanges: count,
        bondStrength: Math.min(100, bondStrength),
        label: bondStrength >= 75 ? 'TWIN SOULS' : bondStrength >= 45 ? 'PARTNERS IN CRIME' : 'FREQUENT ALLIES',
      };
    })
    .filter((d) => d.coChanges >= 2 && !isNoisyFile(d.fileA) && !isNoisyFile(d.fileB))
    .sort((a, b) => b.coChanges - a.coChanges || b.bondStrength - a.bondStrength)
    .slice(0, 4);

  // Build chapters & comic panels
  const panelByCommit = new Map();
  const chapters = rawChapters.map((ch, idx) => {
    const chNum = idx + 1;
    const { title, subtitle, mood } = titleChapter(ch.commits, idx, rawChapters.length);
    const panels = selectChapterPanels(ch.commits, chNum, rawChapters.length, avgChurn);
    for (const p of panels) {
      panelByCommit.set(p.commitHash, p.id);
    }
    const chAdded = ch.commits.reduce((s, c) => s + c.added, 0);
    const chDeleted = ch.commits.reduce((s, c) => s + c.deleted, 0);
    return {
      id: `chapter-${chNum}`,
      number: chNum,
      title,
      subtitle,
      mood,
      dateStart: ch.commits[0].dateLabel,
      dateEnd: ch.commits[ch.commits.length - 1].dateLabel,
      commitCount: ch.commits.length,
      added: chAdded,
      deleted: chDeleted,
      panels,
    };
  });

  const totalPanels = chapters.reduce((s, ch) => s + ch.panels.length, 0);
  const { genre, tagline } = detectGenre(commits, totalAdded, totalDeleted);

  // Timeline points (downsample gently if > 160 commits)
  const timeline = commits.map((c, idx) => ({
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
    chapterNumber: commitChapterMap.get(c.hash) || 1,
    panelId: panelByCommit.get(c.shortHash) || null,
  }));

  return {
    meta: {
      repoName,
      repoPath: gitRoot,
      totalCommits: commits.length,
      totalAuthors: authorMap.size,
      totalFiles: fileMap.size,
      totalPanels,
      totalAdded,
      totalDeleted,
      dateStart: commits[0].dateLabel,
      dateEnd: commits[commits.length - 1].dateLabel,
      genre,
      tagline,
      issueNumber: Math.max(1, chapters.length),
      generatedAt: new Date().toISOString(),
      isDemo: false,
    },
    authors,
    characters,
    duos,
    chapters,
    timeline,
  };
}
