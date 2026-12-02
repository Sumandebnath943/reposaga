// RepoSaga StoryCraft v3 — 10-Arc Graphic Novel Comedy Engine (32+ Non-Repeating Beats)
// Works in both Browser (window.StoryCraft) and Node ESM!

(function (global) {
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function humanizeToken(raw) {
    return String(raw || '')
      .replace(/[-_]+/g, ' ')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 18);
  }

  function cleanNick(filePath, fallback = 'Hero') {
    if (!filePath) return fallback;
    const base = String(filePath).split(/[\\/]/).pop() || fallback;
    const noExt = base.replace(/\.[a-z0-9]{1,6}$/i, '');
    if (!noExt || /^(index|page|main|app|readme|handoff)$/i.test(noExt)) {
      const parts = String(filePath).split(/[\\/]/).filter(Boolean);
      const parent = parts.length >= 2 ? parts[parts.length - 2] : noExt;
      return humanizeToken(parent || fallback);
    }
    return humanizeToken(noExt);
  }

  function pickBestSpeakers(filePaths, fallbackWorld) {
    if (!Array.isArray(filePaths) || filePaths.length === 0) return [fallbackWorld, null];
    const isBoring = (p) => /(readme|handoff|changelog|license|package-lock|yarn\.lock|\.md$|\.txt$|\.glb$|\.png$|\.jpg$|\.svg$|\.ico$)/i.test(p);
    const ranked = [...filePaths].sort((a, b) => (isBoring(a) ? 1 : 0) - (isBoring(b) ? 1 : 0));
    const s1 = cleanNick(ranked[0], fallbackWorld);
    const s2 = ranked[1] ? cleanNick(ranked[1], null) : null;
    return [s1, s2 && s2 !== s1 ? s2 : null];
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
    if (worldName.length <= 16) return worldName;
    return words[0];
  }

  function firstName(author) {
    const clean = String(author || 'The Creator').trim();
    return clean.split(/\s+/)[0] || 'The Creator';
  }

  function extractTopic(rawSubject) {
    let s = String(rawSubject || '').split('\n')[0].trim();
    s = s.replace(/^merge pull request #\d+ from [^\s]+/i, 'a wild side-quest');
    s = s.replace(/^merge branch ['"]?([^'"]+)['"]?.*$/i, 'the $1 branch');
    s = s.replace(/^revert\s+["']?(.+?)["']?$/i, '$1');
    s = s.replace(/^(feat|fix|chore|refactor|style|docs|perf|test|build|ci|wip)(\([^)]*\))?:\s*/i, '');
    s = s.replace(/^milestone\s+\d+\s*[:—-]\s*/i, '');
    s = s.replace(/^(add|added|implement|implemented|create|created|update|updated|fix|fixed|remove|removed|delete|deleted|make|made)\s+/i, '');
    const clause = s.split(/[,(;—]|\s-\s/)[0].trim();
    if (clause.length >= 6) s = clause;
    s = s.replace(/[`*_#]/g, '').replace(/\s+/g, ' ').trim();
    if (!s || s.length < 3 || /^initial commit$/i.test(s)) return 'the grand plan';
    if (s.length <= 28) return s;
    const cut = s.slice(0, 28).replace(/\s+\S*$/, '').trim();
    return cut.length >= 6 ? cut : s.slice(0, 26);
  }

  function formatClock(commit) {
    const hh = String(commit.hour ?? 2).padStart(2, '0');
    let mm = '14';
    if (commit.isoDate) {
      const m = String(commit.isoDate).match(/T\d{2}:(\d{2})/);
      if (m) mm = m[1];
    }
    return `${hh}:${mm} AM`;
  }

  function pickUnique(pool, usedSet, seed) {
    for (let i = 0; i < pool.length; i++) {
      const idx = (seed + i) % pool.length;
      const item = pool[idx];
      const key = item.id || item.narrator;
      if (!usedSet.has(key)) {
        usedSet.add(key);
        return item;
      }
    }
    return pool[seed % pool.length];
  }

  function classifyBeat(c, ctx) {
    const lower = String(c.subject || '').toLowerCase();
    const churn = (c.added || 0) + (c.deleted || 0);

    if (ctx.isFirstPanel) return 'GENESIS_DREAM';
    if (ctx.isFinalPanel && (c.isRelease || ctx.actNum === ctx.totalActs)) return 'FINALE_LAUNCH';
    if (c.isRevert || /\brevert\b|\bundo\b|\brollback\b/.test(lower)) return 'EMERGENCY_REWIND';
    if ((c.deleted || 0) >= Math.max(80, (c.added || 0) * 1.6)) return 'THANOS_DELETE';
    if (c.isLateNight) return 'LATE_NIGHT_DELUSION';
    if (c.isFix && churn <= 30) return 'TINY_PANIC_FIX';
    if (c.isFix) return 'BOSS_BUG';
    if (/\b(css|style|ui|theme|color|layout|pixel|anim|sprite|visual|design|font|dark|glow|look|shadow|glass|water|tree|street|polish|hud|bar|sky)\b/.test(lower)) return 'GLOW_UP';
    if (c.isRefactor || ((c.added || 0) > 400 && (c.deleted || 0) > 250)) return 'REWRITE_MADNESS';
    if ((c.added || 0) >= 500) return 'MEGA_DROP';
    if (/\b(test|spec|check|lint|type|perf|fast|optimi|speed)\b/.test(lower)) return 'SAFETY_NET';
    return 'ADVENTURE_BEAT';
  }

  const BEAT_TO_SCENE = {
    GENESIS_DREAM: 'GENESIS',
    MEGA_DROP: 'REFACTOR_STORM',
    GLOW_UP: 'CHAPTER_CLIMAX',
    LATE_NIGHT_DELUSION: 'MIDNIGHT_OIL',
    BOSS_BUG: 'BOSS_FIGHT',
    TINY_PANIC_FIX: 'BOSS_FIGHT',
    REWRITE_MADNESS: 'REFACTOR_STORM',
    THANOS_DELETE: 'MASS_PURGE',
    EMERGENCY_REWIND: 'REVERT_TWIST',
    SAFETY_NET: 'BOSS_FIGHT',
    FINALE_LAUNCH: 'MILESTONE_RELEASE',
    ADVENTURE_BEAT: 'CHAPTER_CLIMAX',
  };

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
  const ALL_CAMERAS = ['wide', 'closeup', 'action_leap', 'low_angle', 'dutch_tilt', 'two_shot', 'split_vs'];
  const ALL_POSES = ['pointing', 'heroic', 'running', 'thinking', 'battle', 'victory', 'shocked', 'facepalm'];

  function pickNotLast(candidates, lastVal, usedCounts, seed) {
    const filtered = candidates.filter((v) => v !== lastVal);
    const pool = filtered.length ? filtered : candidates;
    // Prefer least-used item so all 16 worlds & 10 moods appear across a 10-arc comic!
    pool.sort((a, b) => (usedCounts.get(a) || 0) - (usedCounts.get(b) || 0));
    const minCount = usedCounts.get(pool[0]) || 0;
    const leastUsed = pool.filter((v) => (usedCounts.get(v) || 0) === minCount);
    const chosen = leastUsed[seed % leastUsed.length];
    usedCounts.set(chosen, (usedCounts.get(chosen) || 0) + 1);
    return chosen;
  }

  // Semantic Visual Director: picks setting, mood, camera, pose, prop from commit meaning + anti-repeat state!
  function directScene(commit, beat, ctx, state) {
    const text = `${commit.subject || ''} ${(ctx.topFiles || []).join(' ')} ${ctx.worldName || ''}`.toLowerCase();
    const seed = hashStr((commit.shortHash || '') + text + ctx.panelIndex);

    // 1. Semantic setting candidates based on what the commit is actually about!
    let settingCandidates = [];
    if (beat === 'GENESIS_DREAM') settingCandidates = ['rooftop_sunrise', 'blueprint_lab'];
    else if (beat === 'FINALE_LAUNCH') settingCandidates = ['launch_pad', 'rooftop_sunrise', 'cosmic_space'];
    else if (beat === 'EMERGENCY_REWIND') settingCandidates = ['time_vortex', 'storm_cliff'];
    else if (beat === 'THANOS_DELETE') settingCandidates = ['shattered_void', 'volcano_forge'];
    else if (beat === 'LATE_NIGHT_DELUSION') settingCandidates = ['midnight_desk', 'neon_cyber_alley', 'cosmic_space'];
    else if (beat === 'BOSS_BUG' || beat === 'TINY_PANIC_FIX') settingCandidates = ['server_bunker', 'storm_cliff', 'neon_cyber_alley', 'volcano_forge'];
    else if (beat === 'REWRITE_MADNESS') settingCandidates = ['storm_cliff', 'volcano_forge', 'blueprint_lab', 'time_vortex'];
    else {
      if (/\b(car|traffic|road|headlight|drive|street|vehicle|ambulance|lane|highway|bus)\b/.test(text)) settingCandidates.push('city_highway');
      if (/\b(shore|water|ocean|wave|sea|mirror|coast|river|lake|harbor|boat)\b/.test(text)) settingCandidates.push('harbor_ocean');
      if (/\b(tree|forest|park|leaf|grass|nature|green|wood|garden)\b/.test(text)) settingCandidates.push('forest_trail');
      if (/\b(space|sky|star|god view|dimension|portal|camera|orbit|fly|planet)\b/.test(text)) settingCandidates.push('cosmic_space');
      if (/\b(pixel|game|arcade|npc|player|actor|level|score|shift|quest|play|sprite)\b/.test(text)) settingCandidates.push('pixel_arcade');
      if (/\b(neon|glow|dark|night|glass|shadow|theme|style|css|ui|bar|hud|font|design)\b/.test(text)) settingCandidates.push('neon_cyber_alley', 'blueprint_lab');
      if (/\b(server|api|chat|socket|auth|db|schema|sync|worker|gateway|network|live)\b/.test(text)) settingCandidates.push('server_bunker', 'command_bridge');
      if (/\b(perf|fast|engine|build|compile|forge|core|arch|rebind|control)\b/.test(text)) settingCandidates.push('volcano_forge', 'blueprint_lab', 'command_bridge');
      if (settingCandidates.length < 3) {
        settingCandidates.push(...ALL_SETTINGS.filter((s) => s !== 'midnight_desk' && s !== 'shattered_void' && s !== 'time_vortex'));
      }
    }

    const setting = pickNotLast(settingCandidates, state.lastSetting, state.settingCounts, seed);
    state.lastSetting = setting;

    // 2. Mood matched to setting/beat but strictly never same as previous panel
    let moodCandidates = ALL_MOODS;
    if (setting === 'midnight_desk' || beat === 'LATE_NIGHT_DELUSION') moodCandidates = ['midnight_neon', 'electric_violet', 'acid_cyber'];
    else if (beat === 'BOSS_BUG' || beat === 'THANOS_DELETE') moodCandidates = ['crimson_alert', 'noir_ink', 'electric_violet', 'sunset_coral'];
    else if (setting === 'harbor_ocean') moodCandidates = ['ocean_breeze', 'sunset_coral', 'golden_hour'];
    else if (setting === 'forest_trail') moodCandidates = ['mint_fresh', 'golden_hour', 'amber_workshop'];
    else if (setting === 'pixel_arcade' || setting === 'neon_cyber_alley') moodCandidates = ['acid_cyber', 'electric_violet', 'sunset_coral'];
    else if (setting === 'volcano_forge') moodCandidates = ['crimson_alert', 'amber_workshop', 'golden_hour'];
    const mood = pickNotLast(moodCandidates, state.lastMood, state.moodCounts, seed >>> 3);
    state.lastMood = mood;

    // 3. Camera Angle varied aggressively (closeups, splits, dutch tilts, low angles!)
    let camCandidates = ALL_CAMERAS;
    if (beat === 'BOSS_BUG') camCandidates = ['split_vs', 'dutch_tilt', 'action_leap'];
    else if (beat === 'TINY_PANIC_FIX') camCandidates = ['closeup', 'dutch_tilt'];
    else if (beat === 'FINALE_LAUNCH' || beat === 'GENESIS_DREAM') camCandidates = ['wide', 'low_angle'];
    const camera = pickNotLast(camCandidates, state.lastCamera, state.cameraCounts, seed >>> 6);
    state.lastCamera = camera;

    // 4. Poses varied across panels
    let poseCandidates = ALL_POSES;
    if (beat === 'BOSS_BUG') poseCandidates = ['battle', 'shocked'];
    else if (beat === 'FINALE_LAUNCH') poseCandidates = ['victory', 'pointing'];
    else if (beat === 'EMERGENCY_REWIND' || beat === 'TINY_PANIC_FIX') poseCandidates = ['shocked', 'facepalm'];
    else if (beat === 'GLOW_UP') poseCandidates = ['pointing', 'victory', 'thinking'];
    else if (beat === 'LATE_NIGHT_DELUSION') poseCandidates = setting === 'midnight_desk' ? ['desk'] : ['thinking', 'facepalm'];
    const pose = pickNotLast(poseCandidates, state.lastPose, state.poseCounts, seed >>> 9);
    state.lastPose = pose;
    const pose2 = ALL_POSES[(seed >>> 11) % ALL_POSES.length];

    // 5. Contextual Prop
    let prop = 'none';
    if (beat === 'BOSS_BUG') prop = (seed % 2 === 0) ? 'bug_kaiju' : 'server_fire';
    else if (beat === 'FINALE_LAUNCH') prop = setting === 'launch_pad' ? 'rocket' : 'trophy_crown';
    else if (setting === 'city_highway') prop = 'car_headlights';
    else if (beat === 'EMERGENCY_REWIND') prop = 'giant_clock';
    else if (beat === 'GLOW_UP' && camera !== 'closeup') prop = 'paint_splatter';
    else if (setting === 'blueprint_lab' && seed % 2 === 0) prop = 'blueprint_holo';
    else if (setting === 'cosmic_space' && seed % 2 === 0) prop = 'glitch_portal';

    return { setting, mood, camera, pose, pose2, prop };
  }

  function createDirectorState() {
    return {
      lastSetting: null,
      lastMood: null,
      lastCamera: null,
      lastPose: null,
      settingCounts: new Map(),
      moodCounts: new Map(),
      cameraCounts: new Map(),
      poseCounts: new Map(),
      usedTemplates: new Set(),
      usedActTitles: new Set(),
    };
  }

  // Extract clean plain-English pitch from README.md (strips markdown headings, links, badges, code blocks)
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

  // Build the Crystal-Clear 3-Role Cast for ANY repo (Builder + AI Bot/Co-Author/Ducky + Glitch!)
  function buildStoryCast(authors, commits, worldName) {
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
        blurb: `Floating coding sidekick who co-authored commits on ${worldName}.`,
      };
    } else if (authors && authors.length >= 2 && (authors[1].commits || 0) >= 2) {
      const coName = firstName(authors[1].name);
      sidekick = {
        name: coName,
        actorType: 'coauthor',
        role: 'Co-Builder',
        blurb: `Teammate helping build ${worldName} (${authors[1].commits} commits).`,
      };
    } else {
      sidekick = {
        name: 'Ducky',
        actorType: 'duck',
        role: 'Rubber Duck Critic',
        blurb: 'Sarcastic desk duck who questions every bold 2 AM decision.',
      };
    }

    return {
      builder: {
        name: leadName,
        actorType: 'builder',
        role: 'The Builder',
        blurb: `Creator of ${worldName}.`,
      },
      sidekick,
      villain: {
        name: 'Glitch',
        actorType: 'glitch',
        role: 'The Bug Gremlin',
        blurb: 'Shows up uninvited right when everything finally works.',
      },
    };
  }

  // Pull a real human detail from commit.body if available!
  function extractBodyDetail(body) {
    if (!body) return '';
    const cleaned = String(body)
      .replace(/^[-*•]\s*/gm, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleaned.length < 16) return '';
    const firstSentence = cleaned.split(/(?<=[.!?])\s+/)[0] || cleaned;
    return firstSentence.length > 110 ? firstSentence.slice(0, 107).replace(/\s+\S*$/, '') + '…' : firstSentence;
  }

  function craftPanelStory(commit, ctx, usedTemplatesOrState) {
    const state = usedTemplatesOrState && usedTemplatesOrState.usedTemplates
      ? usedTemplatesOrState
      : { ...createDirectorState(), usedTemplates: usedTemplatesOrState || new Set() };
    const usedTemplates = state.usedTemplates;
    const beat = classifyBeat(commit, ctx);
    const sceneType = BEAT_TO_SCENE[beat] || 'CHAPTER_CLIMAX';
    const scene = directScene(commit, beat, ctx, state);
    const topic = extractTopic(commit.subject);
    const bodyDetail = extractBodyDetail(commit.body);
    const cast = ctx.cast || buildStoryCast([{ name: commit.author }], [commit], ctx.worldName);
    const creator = cast.builder.name;
    const buddy = cast.sidekick.name;
    const world = shortWorld(ctx.worldName);
    const h1 = creator;
    const h2 = beat === 'BOSS_BUG' ? cast.villain.name : buddy;
    const seed = hashStr((commit.shortHash || '') + topic + ctx.panelIndex);
    const clock = formatClock(commit);

    // 32+ non-repeating comic beats so even a 10-arc (25+ panel) epic stays fresh!
    const templates = {
      GENESIS_DREAM: [
        {
          id: 'gen1',
          narrator: `DAY ONE. ZERO CODE. HIGH AMBITION.`,
          sfx: 'SPARK!',
          badge: 'ORIGIN',
          headline: `Welcome to ${world}`,
          line1: `We're building "${topic}"! How hard can it be?`,
          line2: `Famous last words... count me in!`,
          caption: `${creator} kicked off ${ctx.worldName} with bold energy and "${topic}".`,
        },
        {
          id: 'gen2',
          narrator: `IT ALL BEGAN WITH A "QUICK IDEA"...`,
          sfx: 'POOF!',
          badge: 'BEGINNING',
          headline: `The Birth of ${world}`,
          line1: `Behold—"${topic}" is officially alive!`,
          line2: `And so our peaceful lives ended forever.`,
          caption: `One fresh spark from ${creator} brought ${ctx.worldName} to life.`,
        },
      ],

      MEGA_DROP: [
        {
          id: 'mega1',
          narrator: `ZERO CHILL. ONE GIGANTIC UPDATE.`,
          sfx: 'WHAM!',
          badge: 'POWER SURGE',
          headline: `The Giant Leap`,
          line1: `Boom! Built "${topic}" in one sitting!`,
          line2: `Whoa—did you even stop to blink?!`,
          caption: `${creator} went full throttle and dropped "${topic}" all at once.`,
        },
        {
          id: 'mega2',
          narrator: `THE SCOPE-CREEP METER JUST EXPLODED.`,
          sfx: 'KABLAM!',
          badge: 'LEVEL UP',
          headline: `Go Big or Go Home`,
          line1: `Small step? Nope. Meet "${topic}"!`,
          line2: `I'm impressed—and slightly terrified.`,
          caption: `${ctx.worldName} leveled up overnight thanks to "${topic}".`,
        },
        {
          id: 'mega3',
          narrator: `SOMEBODY LOCKED IN AND REFUSED TO BLINK.`,
          sfx: 'BOOM!',
          badge: 'MEGA DROP',
          headline: `Unstoppable Momentum`,
          line1: `Stand back—dropping "${topic}" right now!`,
          line2: `Wait, you built ALL of that today?!`,
          caption: `${creator} unleashed a massive new chapter with "${topic}".`,
        },
      ],

      GLOW_UP: [
        {
          id: 'glow1',
          narrator: `MAKEOVER MONTAGE! ${world.toUpperCase()} GOT STYLE.`,
          sfx: 'SHING!',
          badge: 'GLOW-UP',
          headline: `Looking Ridiculously Good`,
          line1: `Check out "${topic}" now!`,
          line2: `Okay, that looks absurdly cool.`,
          caption: `${creator} gave ${ctx.worldName} a serious visual glow-up with "${topic}".`,
        },
        {
          id: 'glow2',
          narrator: `IF IT DOESN'T SHINE, DOES IT COUNT?`,
          sfx: 'DAZZLE!',
          badge: 'STYLE ARC',
          headline: `Aesthetic Upgrade`,
          line1: `Polished "${topic}" until it sparkles!`,
          line2: `Finally—we're ready for the premiere!`,
          caption: `Fresh polish from ${creator} made "${topic}" pop off the screen.`,
        },
        {
          id: 'glow3',
          narrator: `SUDDENLY, THE ART BUDGET TRIPLED.`,
          sfx: 'FLASH!',
          badge: 'REDESIGN',
          headline: `Main-Character Energy`,
          line1: `Gave "${topic}" the VIP treatment!`,
          line2: `Look at those pixels—cinema!`,
          caption: `${creator} dialed up the craft with "${topic}".`,
        },
        {
          id: 'glow4',
          narrator: `NO UGLY CORNERS ALLOWED IN ${world.toUpperCase()}!`,
          sfx: 'SPARKLE!',
          badge: 'POLISH',
          headline: `Detail Obsession`,
          line1: `Tweaked "${topic}" by two pixels. Perfection.`,
          line2: `Nobody else sees it, yet I respect it.`,
          caption: `${creator} tuned every detail of "${topic}" to perfection.`,
        },
      ],

      LATE_NIGHT_DELUSION: [
        {
          id: 'night1',
          narrator: `${clock}. SLEEP HAS LEFT THE CHAT.`,
          sfx: `${clock}!`,
          badge: 'NIGHT SHIFT',
          headline: `Coded Under Moonlight`,
          line1: `Tweaking "${topic}"... wait, is that the sun?`,
          line2: `Go to bed! Wait—that's actually genius.`,
          caption: `While the city snored at ${clock}, ${creator} conjured "${topic}".`,
        },
        {
          id: 'night2',
          narrator: `${clock}. PURE CAFFEINE & WILLPOWER.`,
          sfx: 'YAWN!',
          badge: 'AFTER DARK',
          headline: `Midnight Breakthrough`,
          line1: `No sleep until "${topic}" works!`,
          line2: `That's cup four... hang in there!`,
          caption: `Late-night inspiration struck ${creator} to pull off "${topic}".`,
        },
        {
          id: 'night3',
          narrator: `${clock}. "JUST ONE MORE MINUTE..."`,
          sfx: 'ZZZAP!',
          badge: 'NIGHT OWL',
          headline: `The 2 AM Genius Hour`,
          line1: `Trust me—"${topic}" makes total sense at ${clock}!`,
          line2: `Future us is gonna have questions.`,
          caption: `${creator} refused to log off until "${topic}" landed.`,
        },
        {
          id: 'night4',
          narrator: `${clock}. ONLY OWLS & CODERS AWAKE.`,
          sfx: 'SIP!',
          badge: 'LATE SHIFT',
          headline: `Nocturnal Magic`,
          line1: `Finished "${topic}" before dawn!`,
          line2: `Legendary. Now please close the laptop.`,
          caption: `Under glowing monitors at ${clock}, ${creator} shipped "${topic}".`,
        },
      ],

      BOSS_BUG: [
        {
          id: 'bug1',
          narrator: `PEACE LASTED FIVE MINUTES. THEN...`,
          sfx: 'KRA-POW!',
          badge: 'BUG BATTLE',
          headline: `Ambush in ${world}`,
          line1: `Nobody panic! Wrestling "${topic}" now!`,
          line2: `Watch out—it's fighting back!`,
          caption: `Chaos hit "${topic}" until ${creator} jumped in to squash the glitch.`,
        },
        {
          id: 'bug2',
          narrator: `SURELY NOTHING CAN GO WRONG. (IT DID.)`,
          sfx: 'SMASH!',
          badge: 'PLOT TWIST',
          headline: `Attack of the Glitch`,
          line1: `Found what broke "${topic}"! Take THIS!`,
          line2: `Please tell me that's the last one...`,
          caption: `A sneaky bug ambushed "${topic}", sparking a rescue mission by ${creator}.`,
        },
        {
          id: 'bug3',
          narrator: `RED ALERT! GREMLINS IN THE MACHINE!`,
          sfx: 'BONK!',
          badge: 'RESCUE OP',
          headline: `Emergency Bug Hunt`,
          line1: `Gotcha! "${topic}" is behaving again!`,
          line2: `Act natural—nobody saw a thing.`,
          caption: `${creator} hunted down the gremlin messing with "${topic}".`,
        },
        {
          id: 'bug4',
          narrator: `IT WORKED ON MY MACHINE! UNTIL NOW.`,
          sfx: 'WHACK!',
          badge: 'GLITCH DUEL',
          headline: `Squash & Roll`,
          line1: `Caught the sneaky bug in "${topic}"!`,
          line2: `Wait—did we check the other corner too?`,
          caption: `${creator} cornered a stubborn glitch inside "${topic}".`,
        },
      ],

      TINY_PANIC_FIX: [
        {
          id: 'tiny1',
          narrator: `TINY OOPSIE. NINJA-FAST RESCUE.`,
          sfx: 'SNIP!',
          badge: 'QUICK SAVE',
          headline: `Shhh... Tell No One`,
          line1: `Tiny slip in "${topic}". Fixed it fast!`,
          line2: `Your secret is safe. Mostly.`,
          caption: `${creator} pulled off a lightning-quick rescue on "${topic}".`,
        },
        {
          id: 'tiny2',
          narrator: `ONE STUBBORN LINE. MAXIMUM DRAMA.`,
          sfx: 'ZING!',
          badge: 'CLUTCH FIX',
          headline: `Surgical Precision`,
          line1: `THAT was what broke "${topic}"?!`,
          line2: `Classic. Let's never speak of it again.`,
          caption: `One surgical tweak by ${creator} saved "${topic}".`,
        },
      ],

      REWRITE_MADNESS: [
        {
          id: 'rew1',
          narrator: `REBUILDING THE PLANE MID-FLIGHT!`,
          sfx: 'KA-BOOM!',
          badge: 'OVERHAUL',
          headline: `Tearing Down the Walls`,
          line1: `Hold on—rebuilding "${topic}" right now!`,
          line2: `Shouldn't we land the plane first?!`,
          caption: `Bold move: ${creator} shook up the blueprint to reinvent "${topic}".`,
        },
        {
          id: 'rew2',
          narrator: `OUT WITH THE OLD. BRACE FOR IMPACT!`,
          sfx: 'WHOOSH!',
          badge: 'REINVENTION',
          headline: `The Great Rewire`,
          line1: `Trust me—"${topic}" is about to fly!`,
          line2: `Everything is floating!! Good luck!`,
          caption: `${creator} fearlessly reshaped "${topic}" mid-flight.`,
        },
        {
          id: 'rew3',
          narrator: `BLUEPRINTS TORN UP. ROUND TWO BEGINS!`,
          sfx: 'CRACK!',
          badge: 'REBOOT',
          headline: `Bigger, Faster, Cleaner`,
          line1: `We can do "${topic}" ten times smarter!`,
          line2: `Hold my coffee—I'm grabbing a helmet!`,
          caption: `${creator} tore up the first draft to supercharge "${topic}".`,
        },
      ],

      THANOS_DELETE: [
        {
          id: 'del1',
          narrator: `MARIE KONDO WALKED IN & CHOSE VIOLENCE.`,
          sfx: 'SNAP!',
          badge: 'THE PURGE',
          headline: `Does This Spark Joy? Nope.`,
          line1: `Bye, dead weight! "${topic}" travels light.`,
          line2: `Wait—am I safe?! Tell me I'm safe!`,
          caption: `${creator} fearlessly swept away old baggage around "${topic}".`,
        },
        {
          id: 'del2',
          narrator: `SPRING CLEANING WITH A CHAINSAW.`,
          sfx: 'POOF!',
          badge: 'TRIMMED',
          headline: `Vanished Into Thin Air`,
          line1: `Trimmed the clutter out of "${topic}"!`,
          line2: `So much room for activities now!`,
          caption: `${creator} ruthlessly pruned old weight from "${topic}".`,
        },
      ],

      EMERGENCY_REWIND: [
        {
          id: 'rev1',
          narrator: `RECORD SCRATCH. PRETEND THAT NEVER HAPPENED.`,
          sfx: 'CTRL+Z!',
          badge: 'PLOT TWIST',
          headline: `Turn the Car Around!`,
          line1: `ABORT! Hit rewind on "${topic}" NOW!`,
          line2: `Backing up at 90 miles per hour!`,
          caption: `Plot twist! ${creator} slammed the brakes and rewound "${topic}".`,
        },
      ],

      SAFETY_NET: [
        {
          id: 'safe1',
          narrator: `FOOL ME ONCE, BUG. RAISE THE SHIELDS!`,
          sfx: 'CLANG!',
          badge: 'ARMOR UP',
          headline: `Locking the Gates`,
          line1: `Armoring "${topic}"—nothing gets past us!`,
          line2: `Finally, some peace and quiet!`,
          caption: `${creator} reinforced ${ctx.worldName} around "${topic}".`,
        },
        {
          id: 'safe2',
          narrator: `TURBO BOOSTERS ENGAGED!`,
          sfx: 'NYOOM!',
          badge: 'TURBO',
          headline: `Need for Speed`,
          line1: `Tuned "${topic}"—watch how smooth it flies!`,
          line2: `Whoa, my cape is flapping!`,
          caption: `${creator} tuned "${topic}" for silky-smooth performance.`,
        },
      ],

      FINALE_LAUNCH: [
        {
          id: 'fin1',
          narrator: `AGAINST ALL ODDS... IT ACTUALLY WORKED!`,
          sfx: 'SHIP IT!',
          badge: 'FINALE',
          headline: `Mission Accomplished`,
          line1: `"${topic}" is LIVE! Pop the confetti!`,
          line2: `Zero fires?! We really pulled it off!`,
          caption: `What a ride—${creator} capped this saga with "${topic}".`,
        },
      ],

      ADVENTURE_BEAT: [
        {
          id: 'adv1',
          narrator: `PLOT TWIST—A NEW POWER UNLOCKED!`,
          sfx: 'ZOOM!',
          badge: 'NEW POWER',
          headline: `Unlocking New Powers`,
          line1: `Check this out—just unlocked "${topic}"!`,
          line2: `Now things are getting interesting!`,
          caption: `${creator} pushed the story forward by adding "${topic}".`,
        },
        {
          id: 'adv2',
          narrator: `NO BRAKES ON THIS TRAIN!`,
          sfx: 'BAM!',
          badge: 'MOMENTUM',
          headline: `Full Steam Ahead`,
          line1: `Wired up "${topic}"—ready to test it?`,
          line2: `Floor it! Let's see what happens!`,
          caption: `Momentum surged as ${creator} dropped "${topic}" into ${ctx.worldName}.`,
        },
        {
          id: 'adv3',
          narrator: `MEANWHILE, A WILD IDEA STRUCK...`,
          sfx: 'DING!',
          badge: 'EUREKA',
          headline: `The Lightbulb Moment`,
          line1: `Wait—what if we add "${topic}"?!`,
          line2: `Honestly? Best idea all week.`,
          caption: `A spark of inspiration from ${creator} introduced "${topic}".`,
        },
        {
          id: 'adv4',
          narrator: `THE STORY JUST LEVELED UP AGAIN!`,
          sfx: 'WHOOSH!',
          badge: 'PLOT BEAT',
          headline: `Next Stop: Greatness`,
          line1: `Stepping up our game with "${topic}"!`,
          line2: `Look at us—actually looking like pros!`,
          caption: `${creator} kept the streak alive with "${topic}".`,
        },
        {
          id: 'adv5',
          narrator: `NEW CHARACTER ENTERED THE ARENA!`,
          sfx: 'TA-DA!',
          badge: 'NEW ALLY',
          headline: `Expanding the Cast`,
          line1: `Say hello to "${topic}"!`,
          line2: `Ooh, this changes everything!`,
          caption: `${ctx.worldName} grew richer as ${creator} brought in "${topic}".`,
        },
        {
          id: 'adv6',
          narrator: `WAIT A SECOND—IT ACTUALLY CLICKED!`,
          sfx: 'CLICK!',
          badge: 'BREAKTHROUGH',
          headline: `Pieces Falling Into Place`,
          line1: `Hooked up "${topic}" on the first try!`,
          line2: `First try?! Buy a lottery ticket!`,
          caption: `Everything clicked into place as ${creator} wired up "${topic}".`,
        },
        {
          id: 'adv7',
          narrator: `ANOTHER SIDE-QUEST BECOMES MAIN PLOT.`,
          sfx: 'SWOOSH!',
          badge: 'SIDE QUEST',
          headline: `The Detour That Worked`,
          line1: `Got distracted and built "${topic}"!`,
          line2: `Best distraction we've had all month.`,
          caption: `A playful detour by ${creator} gifted ${ctx.worldName} "${topic}".`,
        },
        {
          id: 'adv8',
          narrator: `THE CROWD GOES WILD!`,
          sfx: 'WOO!',
          badge: 'CROWD PLEASER',
          headline: `Fan Favorite Drop`,
          line1: `Everyone asked for "${topic}"—here it is!`,
          line2: `Standing ovation from the whole team!`,
          caption: `${creator} delivered a crowd-pleasing upgrade with "${topic}".`,
        },
        {
          id: 'adv9',
          narrator: `DEEP IN THE WORKSHOP, SPARKS FLEW...`,
          sfx: 'BZZT!',
          badge: 'INVENTION',
          headline: `Mad Scientist Hour`,
          line1: `Beheld my latest gadget: "${topic}"!`,
          line2: `Does it explode? No? Then I love it!`,
          caption: `${creator} tinkered up a clever upgrade for "${topic}".`,
        },
        {
          id: 'adv10',
          narrator: `THE FINAL STRETCH IS IN SIGHT!`,
          sfx: 'DASH!',
          badge: 'SPRINT',
          headline: `Eyes on the Prize`,
          line1: `One step closer—"${topic}" is locked in!`,
          line2: `Keep pushing, we're almost there!`,
          caption: `${creator} kept the sprint rolling with "${topic}".`,
        },
      ],
    };

    const chosen = pickUnique(templates[beat] || templates.ADVENTURE_BEAT, usedTemplates, seed);
    const dialogue = [{ speaker: h1, text: chosen.line1 }];
    if (h2) dialogue.push({ speaker: h2, text: chosen.line2 });
    const richCaption = bodyDetail && bodyDetail.length > 22
      ? `${chosen.caption} (${bodyDetail})`
      : chosen.caption;

    return {
      sceneType,
      scene,
      sfx: chosen.sfx,
      badge: chosen.badge,
      narratorBox: chosen.narrator,
      headline: chosen.headline,
      caption: richCaption,
      speechBubble: chosen.line1,
      dialogue,
    };
  }

  // Distinct, escalating Arc Titles for up to 12 full Comic Arcs!
  const ARC_FLAVORS = [
    { name: 'THE RISING SPARK', sub: 'Early experiments start catching real momentum' },
    { name: 'INTO THE WILD', sub: 'New features multiply faster than anyone planned' },
    { name: 'PLOT TWIST VALLEY', sub: 'Unexpected detours that somehow made it better' },
    { name: 'THE WORKSHOP MONTAGE', sub: 'Sparks flying, ideas clicking into place' },
    { name: 'THE TURNING POINT', sub: 'When a side project starts feeling unstoppable' },
    { name: 'CHAOS & COFFEE', sub: 'Bold bets, late nights, and fearless tweaks' },
    { name: 'THE GLOW-UP ARC', sub: 'Sharpening the look, feel, and magic' },
    { name: 'THE FINAL GAUNTLET', sub: 'Last-minute surprises before the finish line' },
    { name: 'ALL HANDS ON DECK', sub: 'Pulling every thread together for launch' },
    { name: 'BEYOND THE HORIZON', sub: 'Pushing past the original dream' },
  ];

  function craftActTitle(actIdx, totalActs, commits, worldName, usedActTitles = new Set()) {
    const short = shortWorld(worldName).toUpperCase();
    const roman = ROMAN[actIdx] || String(actIdx + 1);
    const fixes = commits.filter((c) => c.isFix).length;
    const nights = commits.filter((c) => c.isLateNight).length;
    const deleted = commits.reduce((s, c) => s + (c.deleted || 0), 0);
    const added = commits.reduce((s, c) => s + (c.added || 0), 0);

    if (actIdx === 0) {
      return {
        title: `ARC ${roman}: WELCOME TO ${short}`,
        subtitle: 'Big dreams, bold experiments, and the first spark of magic',
      };
    }
    if (actIdx === totalActs - 1) {
      return {
        title: `ARC ${roman}: THE GRAND SHOWDOWN`,
        subtitle: 'Everything clicks together—with just enough chaos to keep it thrilling',
      };
    }

    // Use dynamic thematic arc titles without repeating them!
    if (deleted > added * 0.9 && deleted > 100 && !usedActTitles.has('declutter')) {
      usedActTitles.add('declutter');
      return { title: `ARC ${roman}: THE GREAT DECLUTTERING`, subtitle: 'Old ideas vanished so the real hero could shine' };
    }
    if (fixes >= 2 && !usedActTitles.has('glitches')) {
      usedActTitles.add('glitches');
      return { title: `ARC ${roman}: REVENGE OF THE GLITCHES`, subtitle: 'Just when it seemed safe, the bugs fought back' };
    }
    if (nights >= 2 && !usedActTitles.has('midnight')) {
      usedActTitles.add('midnight');
      return { title: `ARC ${roman}: AFTER-HOURS MADNESS`, subtitle: 'Late-night plots, questionable sleep schedules, brilliant twists' };
    }

    const flavor = ARC_FLAVORS[(actIdx - 1) % ARC_FLAVORS.length];
    return {
      title: `ARC ${roman}: ${flavor.name}`,
      subtitle: flavor.sub,
    };
  }

  function craftCharacterBio(char, worldName) {
    const nick = cleanNick(char.path, char.basename);
    if (char.isDeleted) {
      return `A brave legend of ${worldName} who gave everything before riding off into the sunset.`;
    }
    if (char.isProtagonist) {
      return `The undisputed star of ${worldName}—always in the middle of the action (${char.commits} scenes!).`;
    }
    if ((char.fixCommits || 0) >= 2) {
      return `${nick} survived ${char.fixCommits} wild bug battles and wears every Band-Aid with pride.`;
    }
    if ((char.lateNightCommits || 0) >= 2) {
      return `Does its best work after midnight. Runs on pure caffeine and sheer willpower.`;
    }
    return `Trusted scene-stealer in ${worldName}, showing up whenever the plot heats up.`;
  }

  const api = {
    createDirectorState,
    extractReadmePitch,
    buildStoryCast,
    cleanNick,
    humanizeRepoWorld,
    extractTopic,
    craftPanelStory,
    craftActTitle,
    craftCharacterBio,
  };

  global.StoryCraft = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
