// RepoSaga v5 — Ensemble 5-Panel Comedy Episode Engine
// Built on Wally Wood's 12 Panel Compositions, Scott McCloud's Silhouette Grammar,
// and Watterson / O'Malley 5-Beat Comedic Pacing (Setup → Escalation → Visual Gag → Reaction → Punchline).
// Works in both Browser (window.StoryCraft) and Node ESM!

(function (global) {
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

  function hashStr(s) {
    let h = 2166136261;
    const str = String(s || '');
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function humanizeRepoWorld(repoName) {
    const bare = String(repoName || 'The Project').split('/').pop();
    return bare
      .replace(/[-_]+/g, ' ')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/\b\w/g, (m) => m.toUpperCase())
      .trim();
  }

  function shortWorld(worldName) {
    const words = String(worldName || 'The Project').trim().split(/\s+/);
    if (String(worldName || '').length <= 16) return worldName;
    return words[0];
  }

  function firstName(author) {
    const clean = String(author || 'Builder').trim();
    return clean.split(/\s+/)[0] || 'Builder';
  }

  function extractReadmePitch(readmeRaw, fallbackDesc) {
    if (readmeRaw) {
      const cleaned = String(readmeRaw)
        .replace(/```[\s\S]*?```/g, '')
        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/^#+\s+.*$/gm, '')
        .replace(/^>\s*/gm, '')
        .replace(/[*_`~]/g, '')
        .split(/\r?\n\r?\n/)
        .map((p) => p.replace(/\s+/g, ' ').trim())
        .filter((p) => p.length > 28 && !/^(npm |yarn |pnpm |git |install|run |usage|license)/i.test(p));
      if (cleaned[0]) {
        const s = cleaned[0];
        return s.length > 180 ? s.slice(0, 177).replace(/\s+\S*$/, '') + '…' : s;
      }
    }
    return fallbackDesc || '';
  }

  function extractTopic(rawSubject) {
    let s = String(rawSubject || '').split('\n')[0].trim();
    s = s.replace(/^merge pull request #\d+ from [^\s]+/i, 'a wild side-branch');
    s = s.replace(/^merge branch ['"]?([^'"]+)['"]?.*$/i, 'the $1 branch');
    s = s.replace(/^revert\s+["']?(.+?)["']?$/i, '$1');
    s = s.replace(/^(feat|fix|chore|refactor|style|docs|perf|test|build|ci|wip)(\([^)]*\))?:\s*/i, '');
    s = s.replace(/^milestone\s+\d+[a-z0-9-]*\s*[:—-]\s*/i, '');
    s = s.replace(/^(add|added|implement|implemented|create|created|update|updated|fix|fixed|remove|removed|delete|deleted|make|made)\s+/i, '');
    const clause = s.split(/[,(;—]|\s-\s/)[0].trim();
    if (clause.length >= 6) s = clause;
    s = s.replace(/[`*_#"']/g, '').replace(/\s+/g, ' ').trim();
    if (!s || s.length < 3 || /^initial commit$/i.test(s)) return 'the grand blueprint';
    if (s.length > 26) {
      const cut = s.slice(0, 26).replace(/\s+\S*$/, '').trim();
      s = cut.length >= 6 ? cut : s.slice(0, 24);
    }
    // Strip dangling trailing connector words like "design document and" -> "design document"
    s = s.replace(/\s+(and|or|the|a|an|for|of|in|to|with|on|at|from|by|as|is|are)$/i, '').trim();
    return s || 'the grand blueprint';
  }

  function extractBodySnippet(body) {
    if (!body) return '';
    const cleaned = String(body)
      .replace(/^[-*•]\s*/gm, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleaned.length < 16) return '';
    const firstSentence = cleaned.split(/(?<=[.!?])\s+/)[0] || cleaned;
    return firstSentence.length > 96 ? firstSentence.slice(0, 93).replace(/\s+\S*$/, '') + '…' : firstSentence;
  }

  function formatClock(commit) {
    const hh = String(commit?.hour ?? 2).padStart(2, '0');
    let mm = '14';
    if (commit?.isoDate) {
      const m = String(commit.isoDate).match(/T\d{2}:(\d{2})/);
      if (m) mm = m[1];
    }
    return `${hh}:${mm} AM`;
  }

  // =========================================================================
  // ENSEMBLE CHARACTER DETECTOR (Personifies bugs, vehicles, servers, tests, GPUs, users!)
  // =========================================================================
  const ENSEMBLE_ARCHETYPES = {
    rogue_vehicle: {
      actorType: 'rogue_vehicle',
      name: 'Rogue Bus',
      role: 'Traffic Menace',
      blurb: 'Drives backwards to its own stops and fears no crosswalk.',
    },
    villager_user: {
      actorType: 'villager_user',
      name: 'Local Villager',
      role: 'Chaos Witness',
      blurb: 'Just wants to walk to work without physics exploding.',
    },
    test_inspector: {
      actorType: 'test_inspector',
      name: 'Inspector Test',
      role: 'Strict Auditor',
      blurb: 'Blows a whistle at every edge case nobody thought of.',
    },
    server_box: {
      actorType: 'server_box',
      name: 'Prod Server',
      role: 'Smoking Rack',
      blurb: 'Runs fine locally, immediately catches fire in deployment.',
    },
    gpu_fan: {
      actorType: 'gpu_fan',
      name: 'Sweating GPU',
      role: 'Shader Victim',
      blurb: 'Spinning at 9,000 RPM because somebody added reflections.',
    },
    branch_ghost: {
      actorType: 'branch_ghost',
      name: 'Deleted Code',
      role: 'Haunting Legacy',
      blurb: 'Refuses to stay deleted and floats back during reverts.',
    },
    coffee_goblin: {
      actorType: 'coffee_goblin',
      name: '3AM Espresso',
      role: 'Midnight Enabler',
      blurb: 'Convinces humans that rewriting everything at 2 AM is genius.',
    },
    merge_hydra: {
      actorType: 'merge_hydra',
      name: 'Merge Hydra',
      role: 'Conflict Beast',
      blurb: 'Cut one conflict head off, two more appear in package-lock.',
    },
    camera_eye: {
      actorType: 'camera_eye',
      name: 'Studio Cam',
      role: 'Dramatic Lens',
      blurb: 'Zooms in way too close whenever a UI glow-up happens.',
    },
    clock_boss: {
      actorType: 'clock_boss',
      name: 'The Deadline',
      role: 'Ticking Menace',
      blurb: 'Stares silently while scope creep multiplies.',
    },
    angry_crowd: {
      actorType: 'angry_crowd',
      name: 'The Users',
      role: 'Heckling Mob',
      blurb: 'Noticed the one pixel you hoped nobody would ever see.',
    },
    bug_gremlin: {
      actorType: 'bug_gremlin',
      name: 'Glitch',
      role: 'Chaos Gremlin',
      blurb: 'Waits politely until demo day to eat a semicolon.',
    },
  };

  function detectActorFromText(text, commit, seed = 0) {
    const t = String(text || '').toLowerCase();
    if (/\b(bus|ambulance|car|van|traffic|vehicle|headlight|kerb|parking|lane|road|siren|crash)\b/.test(t)) {
      const name = /\bambulance\b/.test(t) ? 'Ambulance' : /\bbus\b/.test(t) ? 'Rogue Bus' : 'Traffic Car';
      return { actorType: 'rogue_vehicle', name };
    }
    if (/\b(villager|npc|citizen|resident|player|chat|mayor|shift|reputation|crowd|user|walk)\b/.test(t)) {
      const name = /\bchat\b/.test(t) ? 'Chatty NPC' : /\bvillager\b/.test(t) ? 'Villager' : 'Confused User';
      return { actorType: 'villager_user', name };
    }
    if (/\b(test|spec|assert|vitest|jest|playwright|lint|check|ci|audit|suite|coverage)\b/.test(t)) {
      return { actorType: 'test_inspector', name: 'Inspector Test' };
    }
    if (/\b(shader|gpu|fps|flicker|mirror|reflect|water|shadow|sky|hdr|light|bloom|render|webgl|three|quality|perf|frame)\b/.test(t)) {
      return { actorType: 'gpu_fan', name: 'Sweating GPU' };
    }
    if (/\b(server|vercel|api|deploy|esm|import|socket|db|database|auth|login|proxy|http|network|prod|endpoint|backend)\b/.test(t)) {
      return { actorType: 'server_box', name: 'Prod Server' };
    }
    if (commit?.isRevert || (commit?.deleted || 0) >= Math.max(90, (commit?.added || 0) * 1.5) || /\b(revert|delete|remove|legacy|prune|old|dead|cleanup)\b/.test(t)) {
      return { actorType: 'branch_ghost', name: 'Deleted Code' };
    }
    if (/\b(merge|conflict|rebase|branch|pull request|sync)\b/.test(t)) {
      return { actorType: 'merge_hydra', name: 'Merge Hydra' };
    }
    if (/\b(camera|photo|zoom|orbit|view|hud|ui|glass|frosted|css|style|theme|layout|screen)\b/.test(t)) {
      return { actorType: 'camera_eye', name: 'Studio Cam' };
    }
    if (commit?.isLateNight || /\b(midnight|night|3am|2am|sleep|coffee)\b/.test(t)) {
      return { actorType: 'coffee_goblin', name: '3AM Espresso' };
    }
    if (commit?.isRelease || /\b(release|launch|ship|milestone|v\d+\.\d+|deadline)\b/.test(t)) {
      return { actorType: 'clock_boss', name: 'The Deadline' };
    }
    if (commit?.isFix || /\b(fix|bug|error|broken|hole|glitch|fail|panic)\b/.test(t)) {
      return { actorType: 'bug_gremlin', name: 'Glitch' };
    }
    const fallbacks = [
      { actorType: 'bug_gremlin', name: 'Glitch' },
      { actorType: 'test_inspector', name: 'Inspector Test' },
      { actorType: 'server_box', name: 'Prod Server' },
      { actorType: 'coffee_goblin', name: '3AM Espresso' },
      { actorType: 'gpu_fan', name: 'Sweating GPU' },
      { actorType: 'clock_boss', name: 'The Deadline' },
      { actorType: 'villager_user', name: 'Curious User' },
    ];
    return fallbacks[seed % fallbacks.length];
  }

  // Build an ENSEMBLE Cast (Builder + Sidekick + 3 Repo-Specific Scene Stealers!)
  function buildStoryCast(authors, commits, worldName, readmeRaw = '') {
    const leadName = firstName(authors?.[0]?.name || commits?.[0]?.author || 'Builder');
    const allCo = (commits || []).flatMap((c) => c.coAuthors || []);
    const aiMatch = allCo.find((name) => /\b(claude|copilot|codex|gemini|gpt|cursor|ai|bot)\b/i.test(name));

    let sidekick;
    if (aiMatch) {
      const botLabel = /\bclaude\b/i.test(aiMatch)
        ? 'Claude'
        : /\bcodex\b/i.test(aiMatch)
        ? 'Codex'
        : /\bcopilot\b/i.test(aiMatch)
        ? 'Copilot'
        : 'Bot';
      sidekick = {
        name: botLabel,
        actorType: 'ai_bot',
        role: 'AI Co-Pilot',
        blurb: `Enthusiastic floating bot who co-authored commits on ${worldName}.`,
      };
    } else if (authors && authors.length >= 2 && (authors[1].commits || 0) >= 2) {
      const coName = firstName(authors[1].name);
      sidekick = {
        name: coName,
        actorType: 'coauthor',
        role: 'Co-Builder',
        blurb: `Partner-in-chaos across ${authors[1].commits} commits.`,
      };
    } else {
      sidekick = {
        name: 'Ducky',
        actorType: 'duck',
        role: 'Rubber Duck Critic',
        blurb: 'Judges every bold 2 AM architectural decision silently.',
      };
    }

    // Score which personified ensemble characters actually appear in this repo's history!
    const scoreMap = new Map();
    const corpus = `${readmeRaw || ''} ${(commits || []).map((c) => `${c.subject || ''} ${c.body || ''}`).join(' ')}`.toLowerCase();
    const bump = (type, regex, weight = 1) => {
      const matches = corpus.match(regex);
      if (matches && matches.length) scoreMap.set(type, (scoreMap.get(type) || 0) + matches.length * weight);
    };
    bump('rogue_vehicle', /\b(bus|ambulance|car|traffic|vehicle|headlight|road|siren)\b/g, 3);
    bump('villager_user', /\b(villager|npc|user|player|chat|citizen|shift|reputation)\b/g, 3);
    bump('gpu_fan', /\b(shader|gpu|fps|flicker|mirror|reflect|water|shadow|sky|hdr|render|canvas)\b/g, 2);
    bump('test_inspector', /\b(test|spec|assert|lint|ci|audit|vitest|jest)\b/g, 2);
    bump('server_box', /\b(server|api|vercel|deploy|socket|db|auth|http|esm|backend)\b/g, 2);
    bump('camera_eye', /\b(camera|photo|zoom|hud|ui|css|theme|glass)\b/g, 2);
    bump('branch_ghost', /\b(revert|delete|remove|legacy|prune)\b/g, 2);
    bump('coffee_goblin', /\b(midnight|night|3am|2am|coffee)\b/g, 2);
    if ((commits || []).some((c) => c.isLateNight)) scoreMap.set('coffee_goblin', (scoreMap.get('coffee_goblin') || 0) + 4);

    const rankedTypes = Array.from(scoreMap.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([t]) => t);

    const defaults = ['bug_gremlin', 'test_inspector', 'server_box', 'coffee_goblin'];
    const ensembleTypes = Array.from(new Set([...rankedTypes, ...defaults])).slice(0, 4);
    const ensembleCards = ensembleTypes.slice(0, 3).map((t) => ({ ...ENSEMBLE_ARCHETYPES[t] }));

    return {
      builder: {
        name: leadName,
        actorType: 'builder',
        role: 'Lead Builder',
        blurb: `Dreamed up ${worldName} and refused to sleep until it worked.`,
      },
      sidekick,
      villain: { ...ENSEMBLE_ARCHETYPES.bug_gremlin },
      ensemble: ensembleTypes,
      ensembleCards,
    };
  }

  // =========================================================================
  // DIRECTOR ANTI-REPEAT STATE
  // =========================================================================
  const ALL_SETTINGS = [
    'rooftop_sunrise', 'blueprint_lab', 'neon_cyber_alley', 'pixel_arcade',
    'city_highway', 'harbor_ocean', 'forest_trail', 'cosmic_space',
    'server_bunker', 'storm_cliff', 'volcano_forge', 'command_bridge',
    'midnight_desk', 'launch_pad', 'time_vortex', 'shattered_void',
  ];
  const ALL_MOODS = [
    'golden_hour', 'electric_violet', 'mint_fresh', 'sunset_coral',
    'acid_cyber', 'ocean_breeze', 'amber_workshop', 'crimson_alert',
    'midnight_neon', 'noir_ink',
  ];

  function createDirectorState() {
    return {
      lastSetting: null,
      lastMood: null,
      lastComp: null,
      settingCounts: new Map(),
      moodCounts: new Map(),
      compCounts: new Map(),
      actorCounts: new Map(),
      usedGags: new Set(),
      usedActTitles: new Set(),
    };
  }

  function pickLeastUsed(candidates, avoidSet, countsMap, seed) {
    const filtered = candidates.filter((v) => !avoidSet.has(v));
    const pool = filtered.length ? filtered : candidates;
    const sorted = [...pool].sort((a, b) => (countsMap.get(a) || 0) - (countsMap.get(b) || 0));
    const min = countsMap.get(sorted[0]) || 0;
    const best = sorted.filter((v) => (countsMap.get(v) || 0) === min);
    const chosen = best[seed % best.length];
    countsMap.set(chosen, (countsMap.get(chosen) || 0) + 1);
    return chosen;
  }

  function chooseSetting(text, commit, state, pageUsedSettings, seed) {
    const t = String(text || '').toLowerCase();
    const cands = [];
    if (/\b(bus|car|traffic|road|headlight|drive|street|vehicle|ambulance|lane|highway|kerb)\b/.test(t)) cands.push('city_highway');
    if (/\b(shore|water|ocean|wave|sea|mirror|coast|river|lake|harbor|reflect)\b/.test(t)) cands.push('harbor_ocean');
    if (/\b(tree|forest|park|leaf|grass|nature|green|wood|garden|flower|pot)\b/.test(t)) cands.push('forest_trail');
    if (/\b(space|sky|star|moon|dimension|portal|camera|orbit|cloud|planet)\b/.test(t)) cands.push('cosmic_space');
    if (/\b(pixel|game|arcade|npc|villager|player|actor|level|score|shift|quest|play|sprite)\b/.test(t)) cands.push('pixel_arcade');
    if (/\b(neon|glow|dark|night|glass|shadow|theme|style|css|ui|bar|hud|font|design)\b/.test(t)) cands.push('neon_cyber_alley', 'blueprint_lab');
    if (/\b(server|api|chat|socket|auth|db|schema|sync|worker|gateway|network|vercel|live)\b/.test(t)) cands.push('server_bunker', 'command_bridge');
    if (/\b(perf|gpu|shader|fast|engine|build|compile|forge|core|arch|rebind|control)\b/.test(t)) cands.push('volcano_forge', 'blueprint_lab');
    if (commit?.isLateNight) cands.push('midnight_desk');
    if (commit?.isRevert) cands.push('time_vortex');
    if (commit?.isRelease) cands.push('launch_pad');
    if (cands.length < 3) cands.push(...ALL_SETTINGS);

    const avoid = new Set([state.lastSetting, ...pageUsedSettings]);
    const chosen = pickLeastUsed(cands, avoid, state.settingCounts, seed);
    state.lastSetting = chosen;
    pageUsedSettings.add(chosen);
    return chosen;
  }

  function chooseMood(setting, beatRole, state, pageUsedMoods, seed) {
    let cands = ALL_MOODS;
    if (beatRole === 'escalation') cands = ['crimson_alert', 'acid_cyber', 'electric_violet', 'sunset_coral'];
    else if (beatRole === 'reaction') cands = ['noir_ink', 'crimson_alert', 'midnight_neon', 'electric_violet'];
    else if (beatRole === 'punchline') cands = ['golden_hour', 'mint_fresh', 'amber_workshop', 'ocean_breeze'];
    else if (setting === 'harbor_ocean') cands = ['ocean_breeze', 'sunset_coral', 'golden_hour'];
    else if (setting === 'midnight_desk') cands = ['midnight_neon', 'electric_violet', 'acid_cyber'];
    else if (setting === 'forest_trail') cands = ['mint_fresh', 'golden_hour', 'amber_workshop'];

    const avoid = new Set([state.lastMood, ...pageUsedMoods]);
    const chosen = pickLeastUsed(cands, avoid, state.moodCounts, seed);
    state.lastMood = chosen;
    pageUsedMoods.add(chosen);
    return chosen;
  }

  // =========================================================================
  // 5-PANEL COMEDY EPISODE GENERATOR (Setup → Escalation → Visual Gag → Reaction → Punchline)
  // =========================================================================
  function pickEpisodeCommits(arcCommits, panelCount) {
    if (!arcCommits || arcCommits.length === 0) return [];
    if (arcCommits.length >= panelCount) {
      // Score interesting commits, always preserve chronological feel
      const scored = arcCommits.map((c, idx) => ({
        c,
        idx,
        score:
          (c.body ? 50 : 0) +
          (c.isFix || c.isRevert || c.isLateNight || c.isRelease ? 25 : 0) +
          (c.files?.length > 0 ? 18 : 0) +
          Math.sqrt(c.churn || 1),
      }));
      scored.sort((a, b) => b.score - a.score);
      const chosen = new Set(scored.slice(0, panelCount).map((s) => s.idx));
      chosen.add(0);
      chosen.add(arcCommits.length - 1);
      const sortedIdx = Array.from(chosen).sort((a, b) => a - b);
      // Trim to panelCount while keeping first and last
      while (sortedIdx.length > panelCount) {
        sortedIdx.splice(Math.floor(sortedIdx.length / 2), 1);
      }
      return sortedIdx.map((i) => arcCommits[i]);
    }
    // Fewer commits than panels in this arc: distribute commits smoothly across the 5 comedic beats!
    const out = [];
    for (let i = 0; i < panelCount; i++) {
      const idx = Math.min(arcCommits.length - 1, Math.floor((i * arcCommits.length) / panelCount));
      out.push(arcCommits[idx]);
    }
    return out;
  }

  function craftArcEpisode(arcCommits, ctx, directorState) {
    const state = directorState || createDirectorState();
    const cast = ctx.cast || buildStoryCast([], arcCommits, ctx.worldName);
    const builder = cast.builder.name;
    const sidekick = cast.sidekick.name;
    const sidekickType = cast.sidekick.actorType || 'duck';
    const world = shortWorld(ctx.worldName);
    const panelCount = ctx.panelCount || 5;
    const beatCommits = pickEpisodeCommits(arcCommits, panelCount);

    const pageUsedComps = new Set();
    const pageUsedSettings = new Set();
    const pageUsedMoods = new Set();

    // Detect the Arc's primary & secondary personified guest stars from the real commits!
    const arcCorpus = arcCommits.map((c) => `${c.subject || ''} ${c.body || ''}`).join(' ');
    const leadCommit = beatCommits[0] || arcCommits[0];
    const crisisCommit = beatCommits.find((c) => c.isFix || c.isRevert) || beatCommits[1] || leadCommit;
    const guest1 = detectActorFromText(`${crisisCommit?.subject || ''} ${crisisCommit?.body || ''} ${arcCorpus}`, crisisCommit, ctx.actNum * 3);
    let guest2 = detectActorFromText(`${beatCommits[2]?.subject || ''} ${beatCommits[2]?.body || ''}`, beatCommits[2], ctx.actNum * 7 + 2);
    if (guest2.actorType === guest1.actorType) {
      const altType = (cast.ensemble || ['test_inspector', 'server_box', 'coffee_goblin', 'bug_gremlin']).find((t) => t !== guest1.actorType) || 'test_inspector';
      guest2 = { actorType: altType, name: ENSEMBLE_ARCHETYPES[altType]?.name || 'Inspector Test' };
    }

    const pickComp = (cands, seed) => {
      const avoid = new Set([state.lastComp, ...pageUsedComps]);
      const chosen = pickLeastUsed(cands, avoid, state.compCounts, seed);
      state.lastComp = chosen;
      pageUsedComps.add(chosen);
      return chosen;
    };

    const panels = [];
    for (let pIdx = 0; pIdx < panelCount; pIdx++) {
      const c = beatCommits[pIdx] || leadCommit;
      const seed = hashStr(`${c?.shortHash || ''}:${ctx.actNum}:${pIdx}:${ctx.worldName}`);
      const topic = extractTopic(c?.subject);
      const bodySnip = extractBodySnippet(c?.body);
      const clock = formatClock(c);
      const isFirstArcFirstPanel = ctx.actNum === 1 && pIdx === 0;
      const isFinalPanel = ctx.actNum === ctx.totalActs && pIdx === panelCount - 1;
      const beatActor = detectActorFromText(`${c?.subject || ''} ${c?.body || ''}`, c, seed);

      let beatRole, comp, actor1, actor2, emotion1, emotion2, narratorBox, headline, newsHeadline, sfx, badge, dialogue, caption;

      if (pIdx === 0) {
        // BEAT 1: SETUP — Establish the scene & bold overconfidence
        beatRole = 'setup';
        comp = pickComp(['establishing_wide', 'two_shot_banter'], seed);
        const useGuestInSetup = ctx.actNum % 2 === 0;
        actor1 = useGuestInSetup ? guest1.actorType : 'builder';
        actor2 = useGuestInSetup ? 'builder' : sidekickType;
        emotion1 = isFirstArcFirstPanel ? 'celebrating' : 'confident';
        emotion2 = 'smug';
        badge = isFirstArcFirstPanel ? 'ORIGIN' : 'SETUP';
        sfx = isFirstArcFirstPanel ? 'SPARK!' : 'ZOOM!';

        const setupBank = isFirstArcFirstPanel
          ? [
              {
                nar: `DAY ONE IN ${world.toUpperCase()}. ZERO BUGS SO FAR.`,
                hl: `A Suspiciously Calm Start`,
                d1: { speaker: builder, text: `We're building "${topic}"! Totally chill weekend project.` },
                d2: { speaker: sidekick, text: `I am bookmarking that sentence for later.` },
                cap: bodySnip || `${builder} launched ${ctx.worldName} with dangerous levels of optimism.`,
              },
            ]
          : [
              {
                nar: `MEANWHILE, OVER IN ${world.toUpperCase()}...`,
                hl: `What Could Possibly Go Wrong?`,
                d1: { speaker: useGuestInSetup ? guest1.name : builder, text: useGuestInSetup ? `Wait—who approved "${topic}" without asking me?!` : `Quick tiny tweak: "${topic}". Five minutes tops!` },
                d2: { speaker: useGuestInSetup ? builder : sidekick, text: useGuestInSetup ? `Relax! It's 100% safe. Probably.` : `Last time you said five minutes, the sun came up.` },
                cap: bodySnip || `Confidence was sky-high right before "${topic}" entered the chat.`,
              },
              {
                nar: c?.isLateNight ? `${clock}. SLEEP HAS LEFT THE BUILDING.` : `A PERFECTLY NORMAL DAY IN ${world.toUpperCase()}...`,
                hl: `Bold Ideas Only`,
                d1: { speaker: useGuestInSetup ? guest1.name : builder, text: useGuestInSetup ? `Hey! Why is "${topic}" vibrating like that?` : `Hear me out: let's add "${topic}" right now!` },
                d2: { speaker: useGuestInSetup ? builder : sidekick, text: useGuestInSetup ? `That's not vibrating, that's... enthusiasm.` : `My fan speed just doubled just hearing that.` },
                cap: bodySnip || `${builder} pitched "${topic}" while everyone braced for impact.`,
              },
            ];
        const g = setupBank[seed % setupBank.length];
        narratorBox = g.nar; headline = g.hl; dialogue = [g.d1, g.d2]; caption = g.cap;
      } else if (pIdx === 1) {
        // BEAT 2: ESCALATION — Personified Chaos Character Bursts In!
        beatRole = 'escalation';
        comp = pickComp(['action_chase', 'vs_clash', 'crowd_chaos'], seed);
        actor1 = beatActor.actorType;
        actor2 = pIdx % 2 === 1 ? (guest2.actorType !== actor1 ? guest2.actorType : sidekickType) : 'builder';
        const sp1 = beatActor.name;
        const sp2 = actor2 === 'builder' ? builder : actor2 === sidekickType ? sidekick : guest2.name;
        emotion1 = 'fierce';
        emotion2 = 'panicked';
        badge = c?.isFix ? 'CHAOS ERUPTS' : 'ESCALATION';
        sfx = c?.isFix ? 'KRA-POW!' : 'NYOOM!';

        const escBank = [
          {
            nar: `30 SECONDS LATER: TOTAL ENSEMBLE CHAOS.`,
            hl: `${sp1} Enters Uninvited`,
            d1: { speaker: sp1, text: `SURPRISE! "${topic}" just woke me up and I'm furious!` },
            d2: { speaker: sp2, text: `HEY! Get back here—who gave you physics?!` },
            cap: bodySnip || `${sp1} immediately turned "${topic}" into a high-speed emergency.`,
          },
          {
            nar: `PLOT TWIST! NOBODY TESTED THIS PART!`,
            hl: `Red Alert Over "${topic}"`,
            d1: { speaker: sp1, text: `Rules? Where we're going, "${topic}" needs NO rules!` },
            d2: { speaker: sp2, text: `Somebody grab the fire extinguisher and the debugger!` },
            cap: bodySnip || `Things escalated fast once ${sp1} discovered "${topic}".`,
          },
          {
            nar: `AND THEN EVERYTHING HAPPENED AT ONCE.`,
            hl: `The Great "${topic}" Pile-Up`,
            d1: { speaker: sp1, text: `If "${topic}" breaks one more law of nature, I quit!` },
            d2: { speaker: sp2, text: `Too late—the crowd already saw it!` },
            cap: bodySnip || `${sp1} and ${sp2} collided head-first over "${topic}".`,
          },
        ];
        const g = escBank[seed % escBank.length];
        narratorBox = g.nar; headline = g.hl; dialogue = [g.d1, g.d2]; caption = g.cap;
      } else if (pIdx === 2) {
        // BEAT 3: VISUAL GAG / BREAKING NEWS / SPOTLIGHT / MIRROR!
        beatRole = 'gag';
        comp = pickComp(['breaking_news_tv', 'object_spotlight', 'reflection_mirror', 'silhouette_dramatic'], seed);
        actor1 = guest1.actorType === 'builder' ? 'bug_gremlin' : guest1.actorType;
        actor2 = null;
        emotion1 = comp === 'breaking_news_tv' ? 'shocked' : 'smug';
        badge = comp === 'breaking_news_tv' ? 'BREAKING NEWS' : 'PLOT TWIST';
        sfx = comp === 'silhouette_dramatic' ? 'DUN DUN!' : 'WHOA!';

        const headlineTopic = topic.toUpperCase();
        newsHeadline = `${guest1.name.toUpperCase()} CAUGHT IN "${headlineTopic}" SCANDAL!`;
        const isDocDump = /\b(MILESTONES|HANDOFF|GAME_INFO|README|CHANGELOG|TODO)\b|;/.test(bodySnip);
        const gagBank = [
          {
            nar: `FRONT-PAGE DISASTER IN ${world.toUpperCase()}!`,
            hl: `Extra! Extra! "${topic}" Goes Rogue!`,
            d1: { speaker: guest1.name, text: (bodySnip && !isDocDump) ? bodySnip.slice(0, 74) : `Witnesses confirm "${topic}" looked fine until anybody actually watched it!` },
            cap: (bodySnip && !isDocDump) ? bodySnip : `Local press ran a special edition on "${topic}".`,
          },
          {
            nar: `WAIT... LOOK CLOSER AT "${headlineTopic}"...`,
            hl: `Wait, Is That Supposed To Do That?`,
            d1: { speaker: guest1.name, text: `In my defense, nobody explicitly coded me NOT to do this!` },
            cap: bodySnip || `${guest1.name} proudly claimed "${topic}" was a feature, not a bug.`,
          },
          {
            nar: `DRAMATIC SPOTLIGHT ON THE REAL CULPRIT.`,
            hl: `The Culprit Speaks Out`,
            d1: { speaker: guest1.name, text: `One tiny line in "${topic}" and I'm suddenly the main character!` },
            cap: bodySnip || `${guest1.name} stole the entire spotlight during "${topic}".`,
          },
        ];
        const g = gagBank[seed % gagBank.length];
        narratorBox = g.nar; headline = g.hl; dialogue = [g.d1]; caption = g.cap;
      } else if (pIdx === 3) {
        // BEAT 4: DRAMATIC REACTION BEAT (Extreme Close-Up Eyes or Over-the-Shoulder!)
        beatRole = 'reaction';
        comp = pickComp(['extreme_closeup_eyes', 'over_shoulder'], seed);
        const reactor = ctx.actNum % 3 === 0 ? { actorType: sidekickType, name: sidekick }
          : ctx.actNum % 3 === 1 ? { actorType: 'builder', name: builder }
          : guest2;
        actor1 = reactor.actorType;
        actor2 = comp === 'over_shoulder' ? beatActor.actorType : null;
        emotion1 = 'shocked';
        emotion2 = 'smug';
        badge = 'REACTION';
        sfx = 'GASP!';

        const reactBank = [
          {
            nar: `SILENCE. JUST ONE LOUD SWEAT DROP.`,
            hl: `The Moment Of Realization`,
            d1: { speaker: reactor.name, text: `Hold everything... did "${topic}" seriously just do THAT?!` },
            d2: actor2 ? { speaker: beatActor.name, text: `Yep. And I'd do it again.` } : null,
            cap: bodySnip || `${reactor.name} stared directly into the abyss of "${topic}".`,
          },
          {
            nar: c?.isLateNight ? `${clock}. ONE EYE TWITCHING.` : `THE BLINK-AND-YOU-MISS-IT REALIZATION.`,
            hl: `Wait A Second...`,
            d1: { speaker: reactor.name, text: `Wait... I forgot ONE tiny thing in "${topic}", didn't I?` },
            d2: actor2 ? { speaker: beatActor.name, text: `Oh, you noticed? Cute.` } : null,
            cap: bodySnip || `The exact millisecond ${reactor.name} spotted why "${topic}" went sideways.`,
          },
        ];
        const g = reactBank[seed % reactBank.length];
        narratorBox = g.nar; headline = g.hl;
        dialogue = g.d2 ? [g.d1, g.d2] : [g.d1];
        caption = g.cap;
      } else {
        // BEAT 5: DEADPAN PUNCHLINE / EPISODE PAYOFF!
        beatRole = 'punchline';
        comp = pickComp(isFinalPanel ? ['establishing_wide', 'crowd_chaos'] : ['deadpan_beat', 'two_shot_banter', 'establishing_wide'], seed);
        const punchStar = isFinalPanel
          ? { actorType: 'builder', name: builder }
          : (ctx.actNum % 2 === 0 ? { actorType: sidekickType, name: sidekick } : guest2);
        actor1 = punchStar.actorType;
        actor2 = comp === 'deadpan_beat' ? null : (actor1 === 'builder' ? sidekickType : 'builder');
        const sp2 = actor2 === 'builder' ? builder : sidekick;
        emotion1 = isFinalPanel ? 'celebrating' : 'deadpan';
        emotion2 = isFinalPanel ? 'celebrating' : 'tired';
        badge = isFinalPanel ? 'SEASON FINALE' : 'PUNCHLINE';
        sfx = isFinalPanel ? 'SHIP IT!' : 'BA-DUM!';

        const punchBank = isFinalPanel
          ? [
              {
                nar: `EVERYTHING WORKS. NOBODY BREATHE OR TOUCH ANYTHING.`,
                hl: `Ship It Before It Notices!`,
                d1: { speaker: builder, text: `We did it! "${topic}" is live and nothing is on fire!` },
                d2: { speaker: sidekick, text: `Quick—close the laptop before the next 2 AM idea hits!` },
                cap: bodySnip || `${ctx.worldName} crossed the finish line with zero survivors bored.`,
              },
            ]
          : [
              {
                nar: `FIXED. (MOSTLY. DON'T CHECK THE LOGS.)`,
                hl: `Problem "Solved"`,
                d1: { speaker: punchStar.name, text: `Okay, "${topic}" works now. Nobody ask how.` },
                d2: actor2 ? { speaker: sp2, text: `Great! Only 47 side-quests left!` } : null,
                cap: bodySnip || `Crisis patched! ${ctx.worldName} lived to break another day.`,
              },
              {
                nar: `A HARD-EARNED VICTORY IN ${world.toUpperCase()}.`,
                hl: `100% Intentional`,
                d1: { speaker: punchStar.name, text: `Honestly? "${topic}" turned out even funnier than planned.` },
                d2: actor2 ? { speaker: sp2, text: `That's one word for it.` } : null,
                cap: bodySnip || `Another chapter closed in ${ctx.worldName}'s chaotic saga.`,
              },
              {
                nar: `STATUS: WORKING. CONFIDENCE: QUESTIONABLE.`,
                hl: `Ship It & Pray`,
                d1: { speaker: punchStar.name, text: `Zero errors on "${topic}"! Wait—let me not jinx it.` },
                d2: actor2 ? { speaker: sp2, text: `Too late. Next page!` } : null,
                cap: bodySnip || `${punchStar.name} declared victory right before turning the page.`,
              },
            ];
        const g = punchBank[seed % punchBank.length];
        narratorBox = g.nar; headline = g.hl;
        dialogue = g.d2 ? [g.d1, g.d2] : [g.d1];
        caption = g.cap;
      }

      const setting = chooseSetting(`${c?.subject || ''} ${c?.body || ''} ${ctx.worldName}`, c, state, pageUsedSettings, seed >>> 2);
      const mood = chooseMood(setting, beatRole, state, pageUsedMoods, seed >>> 5);
      const topFiles = (c?.files || []).slice(0, 3).map((f) => f.path || f);

      panels.push({
        id: `panel-${ctx.actNum}-${pIdx + 1}`,
        chapterNumber: ctx.actNum,
        beatRole,
        type: beatRole.toUpperCase(),
        scene: {
          composition: comp,
          setting,
          mood,
          actor1,
          actor2,
          emotion: emotion1,
          emotion2,
        },
        newsHeadline: comp === 'breaking_news_tv' ? newsHeadline : undefined,
        sfx,
        badge,
        narratorBox,
        headline,
        caption,
        speechBubble: dialogue[0]?.text || '',
        dialogue,
        speakerFile: topFiles[0] || null,
        commitHash: c?.shortHash || '0000000',
        author: c?.author || builder,
        date: c?.dateLabel || '',
        hour: c?.hour ?? 12,
        added: c?.added || 0,
        deleted: c?.deleted || 0,
        filesChanged: (c?.files || []).length || 1,
        featuredFiles: topFiles,
        rawMessage: c?.subject || '',
        commitBody: c?.body || '',
      });
    }

    return panels;
  }

  // =========================================================================
  // COMEDIC ARC TITLES (Zero dry git jargon!)
  // =========================================================================
  function craftActTitle(actIndex, totalActs, commits, worldName, usedTitles) {
    const roman = ROMAN[actIndex] || String(actIndex + 1);
    const shortW = shortWorld(worldName);
    const fixes = commits.filter((c) => c.isFix).length;
    const late = commits.filter((c) => c.isLateNight).length;
    const deleted = commits.reduce((s, c) => s + (c.deleted || 0), 0);
    const added = commits.reduce((s, c) => s + (c.added || 0), 0);
    const corpus = commits.map((c) => `${c.subject || ''} ${c.body || ''}`).join(' ').toLowerCase();
    const seed = hashStr(`${actIndex}:${worldName}:${commits[0]?.shortHash || ''}`);

    const pick = (list) => {
      for (let i = 0; i < list.length; i++) {
        const item = list[(seed + i) % list.length];
        if (!usedTitles || !usedTitles.has(item.t)) {
          if (usedTitles) usedTitles.add(item.t);
          return item;
        }
      }
      return list[seed % list.length];
    };

    if (actIndex === 0) {
      const c = pick([
        { t: `The "Quick Weekend Idea"`, s: `How ${shortW} began with suspicious optimism` },
        { t: `Day One, Zero Brakes`, s: `Blank canvas, giant dreams, zero sleep scheduled` },
      ]);
      return { title: `ARC ${roman}: ${c.t.toUpperCase()}`, subtitle: c.s };
    }
    if (actIndex === totalActs - 1) {
      const c = pick([
        { t: `Ship It Before It Blinks`, s: `Final polish, dramatic sirens, and victory laps` },
        { t: `The Grand Finale (For Now)`, s: `${shortW} goes live while nobody dares touch main` },
      ]);
      return { title: `ARC ${roman}: ${c.t.toUpperCase()}`, subtitle: c.s };
    }
    if (/\b(bus|traffic|ambulance|vehicle|car|headlight|road)\b/.test(corpus)) {
      const c = pick([
        { t: `License Revoked`, s: `Vehicles learn physics, kerb loops, and questionable manners` },
        { t: `Rush Hour Riot`, s: `Buses, ambulances, and pedestrians negotiate peace` },
      ]);
      return { title: `ARC ${roman}: ${c.t.toUpperCase()}`, subtitle: c.s };
    }
    if (/\b(water|shore|mirror|reflect|sky|cloud|moon|shadow|shader|gpu|flicker)\b/.test(corpus)) {
      const c = pick([
        { t: `Mirror, Mirror, Why The Holes?`, s: `Reflections, skies, and one deeply stressed GPU` },
        { t: `The GPU Screams In 4K`, s: `Visual glow-ups at the expense of laptop fans` },
      ]);
      return { title: `ARC ${roman}: ${c.t.toUpperCase()}`, subtitle: c.s };
    }
    if (deleted > added * 1.1 && deleted > 100) {
      const c = pick([
        { t: `Spring Cleaning With A Chainsaw`, s: `Hundreds of old lines vanish dramatically` },
        { t: `Ghosts Of Branches Past`, s: `Deleting code feels terrifyingly good` },
      ]);
      return { title: `ARC ${roman}: ${c.t.toUpperCase()}`, subtitle: c.s };
    }
    if (late >= 2) {
      const c = pick([
        { t: `The 2 AM Espresso Syndicate`, s: `Questionable choices made while the city snored` },
        { t: `Sleep Is For Tomorrow`, s: `Glowing monitors and suspiciously confident fixes` },
      ]);
      return { title: `ARC ${roman}: ${c.t.toUpperCase()}`, subtitle: c.s };
    }
    if (fixes >= Math.max(2, Math.ceil(commits.length * 0.4))) {
      const c = pick([
        { t: `Whack-A-Bug Championship`, s: `Squash one gremlin, two more demand screen time` },
        { t: `Who Touched Production?!`, s: `Emergency patches, sirens, and suspiciously calm lies` },
      ]);
      return { title: `ARC ${roman}: ${c.t.toUpperCase()}`, subtitle: c.s };
    }
    const general = pick([
      { t: `Scope Creep Enters The Chat`, s: `"Just one small feature" spirals gloriously out of control` },
      { t: `Plot Twist Alley`, s: `New mechanics arrive and immediately break old assumptions` },
      { t: `The Makeover Montage`, s: `${shortW} gets style, attitude, and extra drama` },
      { t: `Inspector Test Arrives`, s: `Edge cases get caught red-handed at the gate` },
      { t: `Hold My Coffee, Watch This`, s: `Ambitious upgrades land with maximum theatrics` },
      { t: `Side-Quest Mania`, s: `Distractions turn into everyone's favorite features` },
    ]);
    return { title: `ARC ${roman}: ${general.t.toUpperCase()}`, subtitle: general.s };
  }

  function craftCharacterBio(charObj, worldName) {
    const shortW = shortWorld(worldName);
    if (charObj.isDeleted) return `Lived fast across ${charObj.commits} commits before getting dramatically written out of ${shortW}.`;
    if (charObj.isProtagonist) return `The main stage of ${shortW} — starred in ${charObj.commits} commits and survived ${charObj.fixCommits} emergencies.`;
    if (charObj.lateNightCommits >= 2) return `Thrives strictly after midnight across ${charObj.commits} commits in ${shortW}.`;
    if (charObj.fixCommits >= 2) return `Magnet for chaos — patched ${charObj.fixCommits} times while keeping ${shortW} standing.`;
    return `Reliable supporting cast member across ${charObj.commits} scenes of ${shortW}.`;
  }

  global.StoryCraft = {
    humanizeRepoWorld,
    extractReadmePitch,
    buildStoryCast,
    createDirectorState,
    detectActorFromText,
    craftArcEpisode,
    craftActTitle,
    craftCharacterBio,
    ENSEMBLE_ARCHETYPES,
  };
})(typeof window !== 'undefined' ? window : globalThis);
