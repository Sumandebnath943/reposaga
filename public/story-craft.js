// RepoSaga v6 — Universal Repo-Adaptive Comedy, Cast Synthesizer & Variable Comic-Page Architect
// Zero hardcoded PixelVille casts. Zero uniform 5-box layouts.
// Every repository gets its own detected domain, comedy genre, procedurally composed cast, and variable 1-to-6 panel comic architecture!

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
    let clean = String(author || 'Builder').trim();
    clean = clean.replace(/\[bot\]/gi, '').replace(/[-_]+/g, ' ').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (!parts.length) return 'Builder';
    if (/^(dependabot|renovate|github|actions)$/i.test(parts[0])) return `${parts[0][0].toUpperCase()}${parts[0].slice(1)} Bot`;
    const first = parts[0];
    return first.charAt(0).toUpperCase() + first.slice(1);
  }

  function extractReadmePitch(readmeRaw, fallbackDesc) {
    if (readmeRaw) {
      const cleaned = String(readmeRaw)
        .replace(/```[\s\S]*?```/g, '')
        .replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, '')
        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/<[^>]+>/g, '')
        .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/^#+\s+.*$/gm, '')
        .replace(/^>\s*/gm, '')
        .replace(/\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/gi, '')
        .replace(/[*_`~]/g, '')
        .split(/\r?\n\r?\n/)
        .map((p) => p.replace(/\s+/g, ' ').trim())
        .filter((p) => p.length > 28 && !/https?:\/\/|^\[\]|^(npm |yarn |pnpm |git |install|run |usage|license|table of contents)/i.test(p));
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
    s = s.replace(/\s+(and|or|the|a|an|for|of|in|to|with|on|at|from|by|as|is|are)$/i, '').trim();
    return s || 'the grand blueprint';
  }

  function extractBodySnippet(body) {
    if (!body) return '';
    const cleaned = String(body)
      .replace(/^[-*•]\s*/gm, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleaned.length < 18) return '';
    if (/\b(MILESTONES|HANDOFF|GAME_INFO|README|CHANGELOG|Signed-off-by)\b|;/.test(cleaned)) return '';
    const firstSentence = cleaned.split(/(?<=[.!?])\s+/)[0] || cleaned;
    return firstSentence.length > 94 ? firstSentence.slice(0, 91).replace(/\s+\S*$/, '') + '…' : firstSentence;
  }

  // =========================================================================
  // 1. UNIVERSAL REPO DOMAIN & COMEDY GENRE PROFILER
  // =========================================================================
  const DOMAIN_PROFILES = {
    fintech_vault: {
      id: 'fintech_vault',
      genreLabel: 'HEIST COMEDY',
      comedyVoice: 'heist',
      coverSetting: 'command_bridge',
      coverMood: 'amber_workshop',
      issueTag: 'VAULT #1!',
      builderSilhouette: 'suit_exec',
      builderHeadgear: 'glasses',
      builderProp: 'money_bag',
      sidekickDefault: { name: 'Auditor Bot', silhouette: 'floating_bot', headgear: 'glasses', prop: 'clipboard', color: '#E2E8F0', accent: '#2EC4B6', badge: 'AUDIT', role: 'Paranoid Accountant', blurb: 'Counts every floating-point penny twice.' },
      preferredSettings: ['command_bridge', 'server_bunker', 'blueprint_lab', 'neon_cyber_alley', 'midnight_desk'],
    },
    ai_ml_lab: {
      id: 'ai_ml_lab',
      genreLabel: 'MAD LAB COMEDY',
      comedyVoice: 'mad_lab',
      coverSetting: 'cosmic_space',
      coverMood: 'electric_violet',
      issueTag: 'LAB #1!',
      builderSilhouette: 'lab_coat',
      builderHeadgear: 'glasses',
      builderProp: 'lightning',
      sidekickDefault: { name: 'Tensor Imp', silhouette: 'orb_brain', headgear: 'antenna', prop: 'lightning', color: '#7209B7', accent: '#00F5D4', badge: 'AI', role: 'Overconfident Model', blurb: '99% confident, occasionally hallucinates bananas.' },
      preferredSettings: ['blueprint_lab', 'cosmic_space', 'volcano_forge', 'server_bunker', 'time_vortex'],
    },
    game_sim: {
      id: 'game_sim',
      genreLabel: 'WORLD-BUILDER SITCOM',
      comedyVoice: 'mockumentary',
      coverSetting: 'pixel_arcade',
      coverMood: 'sunset_coral',
      issueTag: 'LEVEL 1!',
      builderSilhouette: 'hoodie_dev',
      builderHeadgear: 'headphones',
      builderProp: 'coffee',
      sidekickDefault: { name: 'Physics Gremlin', silhouette: 'spiky_gremlin', headgear: 'horns', prop: 'warning_sign', color: '#2B2D42', accent: '#FF006E', badge: 'FPS', role: 'Chaos Tester', blurb: 'Immediately tries to clip through every wall.' },
      preferredSettings: ['pixel_arcade', 'city_highway', 'harbor_ocean', 'forest_trail', 'rooftop_sunrise'],
    },
    devops_infra: {
      id: 'devops_infra',
      genreLabel: 'SCI-FI DISASTER',
      comedyVoice: 'scifi_disaster',
      coverSetting: 'server_bunker',
      coverMood: 'crimson_alert',
      issueTag: 'PROD #1!',
      builderSilhouette: 'hoodie_dev',
      builderHeadgear: 'hard_hat',
      builderProp: 'wrench',
      sidekickDefault: { name: 'Pager Drone', silhouette: 'floating_bot', headgear: 'antenna', prop: 'warning_sign', color: '#F8FAFC', accent: '#E63946', badge: 'OPS', role: '3AM Siren', blurb: 'Wakes up the entire team whenever latency twitches.' },
      preferredSettings: ['server_bunker', 'launch_pad', 'command_bridge', 'storm_cliff', 'volcano_forge'],
    },
    creative_media: {
      id: 'creative_media',
      genreLabel: 'ART STUDIO SITCOM',
      comedyVoice: 'mockumentary',
      coverSetting: 'rooftop_sunrise',
      coverMood: 'golden_hour',
      issueTag: 'ISSUE #1!',
      builderSilhouette: 'hoodie_dev',
      builderHeadgear: 'none',
      builderProp: 'coffee',
      sidekickDefault: { name: 'Pixel Critic', silhouette: 'orb_brain', headgear: 'glasses', prop: 'magnifying_glass', color: '#FF6B35', accent: '#FFE066', badge: 'ART', role: 'Picky Director', blurb: 'Spots a 1-pixel alignment crime from across the room.' },
      preferredSettings: ['blueprint_lab', 'rooftop_sunrise', 'neon_cyber_alley', 'pixel_arcade', 'midnight_desk'],
    },
    api_backend: {
      id: 'api_backend',
      genreLabel: 'COURTROOM COMEDY',
      comedyVoice: 'courtroom',
      coverSetting: 'blueprint_lab',
      coverMood: 'ocean_breeze',
      issueTag: 'CASE #1!',
      builderSilhouette: 'suit_exec',
      builderHeadgear: 'none',
      builderProp: 'clipboard',
      sidekickDefault: { name: 'Schema Judge', silhouette: 'shield_knight', headgear: 'crown', prop: 'whistle', color: '#1D3557', accent: '#FFD166', badge: '200', role: 'Strict Validator', blurb: 'Rejects malformed payloads with zero mercy.' },
      preferredSettings: ['command_bridge', 'server_bunker', 'blueprint_lab', 'storm_cliff', 'midnight_desk'],
    },
    cli_devtools: {
      id: 'cli_devtools',
      genreLabel: 'NOIR DETECTIVE',
      comedyVoice: 'noir_detective',
      coverSetting: 'neon_cyber_alley',
      coverMood: 'noir_ink',
      issueTag: 'FILE #1!',
      builderSilhouette: 'detective_trench',
      builderHeadgear: 'detective_fedora',
      builderProp: 'magnifying_glass',
      sidekickDefault: { name: 'Linter Hound', silhouette: 'shield_knight', headgear: 'glasses', prop: 'magnifying_glass', color: '#334155', accent: '#4CC9F0', badge: 'CLI', role: 'Syntax Sleuth', blurb: 'Follows missing semicolons down dark alleys.' },
      preferredSettings: ['neon_cyber_alley', 'midnight_desk', 'shattered_void', 'time_vortex', 'storm_cliff'],
    },
    web_saas: {
      id: 'web_saas',
      genreLabel: 'OFFICE MOCKUMENTARY',
      comedyVoice: 'mockumentary',
      coverSetting: 'rooftop_sunrise',
      coverMood: 'mint_fresh',
      issueTag: 'SPRINT #1!',
      builderSilhouette: 'hoodie_dev',
      builderHeadgear: 'headphones',
      builderProp: 'coffee',
      sidekickDefault: { name: 'PM Clock', silhouette: 'coin_vault', headgear: 'glasses', prop: 'clock', color: '#0077B6', accent: '#FFD166', badge: 'SHIP', role: 'Scope Creep Magnet', blurb: 'Just wants "one tiny button" before Friday.' },
      preferredSettings: ['rooftop_sunrise', 'blueprint_lab', 'midnight_desk', 'command_bridge', 'launch_pad'],
    },
    nature_sim: {
      id: 'nature_sim',
      genreLabel: 'NATURE DOCUMENTARY',
      comedyVoice: 'nature_doc',
      coverSetting: 'forest_trail',
      coverMood: 'mint_fresh',
      issueTag: 'WILD #1!',
      builderSilhouette: 'detective_trench',
      builderHeadgear: 'glasses',
      builderProp: 'magnifying_glass',
      sidekickDefault: { name: 'Field Guide', silhouette: 'document_scroll', headgear: 'none', prop: 'magnifying_glass', color: '#2A9D8F', accent: '#FFE066', badge: 'LOG', role: 'Whispering Narrator', blurb: 'Observes wild edge cases in their natural habitat.' },
      preferredSettings: ['forest_trail', 'harbor_ocean', 'storm_cliff', 'cosmic_space', 'rooftop_sunrise'],
    },
  };

  function profileRepoWorld(repoName, readmeRaw, commits, frameworks = []) {
    const corpus = `${repoName || ''} ${readmeRaw || ''} ${(frameworks || []).join(' ')} ${(commits || []).map((c) => `${c.subject || ''} ${c.body || ''}`).join(' ')}`.toLowerCase();
    const score = (re, w = 1) => ((corpus.match(re) || []).length) * w;

    const scores = [
      ['fintech_vault', score(/\b(stripe|payment|billing|invoice|wallet|bank|ledger|crypto|trading|stock|checkout|currency|fintech|money|transaction)\b/g, 3)],
      ['ai_ml_lab', score(/\b(llm|neural|pytorch|tensorflow|embedding|vector|rag|transformer|inference|token|prompt|agent|openai|openrouter|machine learning|dataset|training)\b/g, 2)],
      ['game_sim', score(/\b(three\.js|webgl|shader|villager|npc|sprite|godot|unity|physics|terrain|gameplay|hitbox|arcade|tilemap|pixelville|3d remake|fps)\b/g, 3)],
      ['devops_infra', score(/\b(docker|kubernetes|k8s|terraform|helm|ansible|nginx|cluster|container|pipeline|ci\/cd|github actions|aws|gcp|cloud|deploy|infra|proxy)\b/g, 2)],
      ['creative_media', score(/\b(comic|svg|canvas|manga|panel|audio|synth|music|video|ffmpeg|editor|animation|illustration|palette|drawing|render)\b/g, 3)],
      ['api_backend', score(/\b(express|fastapi|graphql|rest api|endpoint|middleware|webhook|postgres|mysql|sqlite|prisma|supabase|redis|schema|migration|auth|jwt|oauth)\b/g, 2)],
      ['cli_devtools', score(/\b(cli|compiler|parser|linter|bundler|ast|formatter|git|sdk|plugin|terminal|command-line|shell|transpiler|debugger|package)\b/g, 2)],
      ['web_saas', score(/\b(react|next\.js|vue|svelte|dashboard|saas|crm|landing|component|tailwind|frontend|browser|html|css|modal|form)\b/g, 1.5)],
      ['nature_sim', score(/\b(crawler|scraper|ecology|swarm|colony|biology|genome|protein|molecule|climate|weather|ocean|forest|sensor|iot)\b/g, 3)],
    ];
    scores.sort((a, b) => b[1] - a[1]);
    if (scores[0][1] > 0) return DOMAIN_PROFILES[scores[0][0]];

    // Seeded varied fallback so even tiny blank repos don't look identical
    const keys = Object.keys(DOMAIN_PROFILES);
    return DOMAIN_PROFILES[keys[hashStr(repoName) % keys.length]];
  }

  // =========================================================================
  // 2. DYNAMIC REPO-SPECIFIC ENTITY & CAST SYNTHESIZER (ZERO PIXELVILLE LEAKAGE!)
  // =========================================================================
  const PALETTES = [
    { color: '#2563EB', accent: '#FFD166' },
    { color: '#E63946', accent: '#FFE066' },
    { color: '#7209B7', accent: '#4CC9F0' },
    { color: '#0077B6', accent: '#90E0EF' },
    { color: '#2A9D8F', accent: '#F4A261' },
    { color: '#F77F00', accent: '#003049' },
    { color: '#334155', accent: '#FF3366' },
    { color: '#06D6A0', accent: '#118AB2' },
    { color: '#9B5DE5', accent: '#F15BB5' },
  ];

  // Strict domain-accurate entity extractors — ONLY trigger on genuine domain evidence!
  const ENTITY_CANDIDATES = [
    // Finance / Payments
    { id: 'vault_ledger', regex: /\b(payment|stripe|checkout|wallet|billing|invoice|ledger|currency|price)\b/g, minHits: 2, name: 'Vault Ledger', role: 'Anxious Safe', silhouette: 'coin_vault', headgear: 'glasses', prop: 'money_bag', badge: '$$$', color: '#1B4332', accent: '#FFD166', blurb: 'Hyperventilates whenever a rounding error shows up.' },
    // Auth / Security
    { id: 'auth_bouncer', regex: /\b(auth|oauth|jwt|token|login|session|permission|rbac|security|encrypt|password)\b/g, minHits: 2, name: 'Auth Bouncer', role: 'Paranoid Guard', silhouette: 'shield_knight', headgear: 'glasses', prop: 'warning_sign', badge: '401', color: '#1D3557', accent: '#E63946', blurb: 'Demands three forms of ID before letting any request inside.' },
    // Database / Schema
    { id: 'schema_vault', regex: /\b(sql|postgres|mysql|sqlite|mongo|database|schema|migration|prisma|supabase|table|query)\b/g, minHits: 2, name: 'Schema Vault', role: 'Grumpy Database', silhouette: 'coin_vault', headgear: 'hard_hat', prop: 'clipboard', badge: 'SQL', color: '#3A0CA3', accent: '#4CC9F0', blurb: 'Never forgets a dropped column and holds grudges.' },
    // API / Webhooks / Server
    { id: 'prod_server', regex: /\b(server|api|endpoint|vercel|deploy|socket|http|proxy|webhook|backend|gateway|route)\b/g, minHits: 2, name: 'Prod Server', role: 'Overheated Rack', silhouette: 'cube_machine', headgear: 'none', prop: 'fire', badge: '500', color: '#334155', accent: '#E63946', blurb: 'Swears it worked fine in staging five minutes ago.' },
    // AI / Prompts / Models
    { id: 'ai_oracle', regex: /\b(prompt|llm|model|openrouter|openai|gemini|neural|embedding|inference|token|agent|rag)\b/g, minHits: 2, name: 'The Oracle', role: 'Chaotic Model', silhouette: 'orb_brain', headgear: 'wizard_hat', prop: 'lightning', badge: 'LLM', color: '#5A189A', accent: '#00F5D4', blurb: 'Gives genius answers until rate-limit 429 kicks in.' },
    // Comics / SVG / Canvas / Graphics
    { id: 'canvas_artist', regex: /\b(svg|canvas|comic|panel|sprite|render|css|theme|layout|style|font|animation|ui|modal)\b/g, minHits: 2, name: 'Canvas Gremlin', role: 'Diva Renderer', silhouette: 'orb_brain', headgear: 'glasses', prop: 'magnifying_glass', badge: 'SVG', color: '#F72585', accent: '#FFE066', blurb: 'Throws a tantrum whenever two speech bubbles touch.' },
    // GPU / Shaders / Water / Lighting
    { id: 'shader_gpu', regex: /\b(gpu|shader|webgl|three\.js|fps|flicker|reflection|shadow|hdr|bloom|lighting|sky)\b/g, minHits: 2, name: 'Sweating GPU', role: 'Melting Fan', silhouette: 'cube_machine', headgear: 'none', prop: 'fire', badge: '99°C', color: '#1E293B', accent: '#FF6B35', blurb: 'Spinning at jet-engine RPM because of real-time reflections.' },
    // Tests / Linter / CI
    { id: 'test_judge', regex: /\b(test|spec|vitest|jest|playwright|pytest|assert|lint|eslint|ci|coverage|typecheck)\b/g, minHits: 2, name: 'Inspector Test', role: 'Ruthless Judge', silhouette: 'shield_knight', headgear: 'detective_fedora', prop: 'whistle', badge: 'TEST', color: '#0F766E', accent: '#FFD166', blurb: 'Blows a whistle at the exact edge case you skipped.' },
    // Git / Merge / Branches / Reverts
    { id: 'merge_hydra', regex: /\b(merge|rebase|conflict|branch|git|commit|diff|revert|submodule)\b/g, minHits: 2, name: 'Git Hydra', role: 'Timeline Menace', silhouette: 'hydra_beast', headgear: 'none', prop: 'warning_sign', badge: 'GIT', color: '#7209B7', accent: '#FF006E', blurb: 'Fix one conflict head and two more pop up.' },
    // Docs / Config / YAML / JSON / Export
    { id: 'config_scroll', regex: /\b(yaml|json|toml|config|readme|docs|markdown|export|schema|manifest|env)\b/g, minHits: 2, name: 'Config Scroll', role: 'Fussy Blueprint', silhouette: 'document_scroll', headgear: 'glasses', prop: 'clipboard', badge: 'JSON', color: '#B55D1C', accent: '#FFE066', blurb: 'One missing comma and the whole kingdom freezes.' },
    // STRICT Game/Transit Vehicle (NEVER triggers on "event bus", "crash", or "drive" alone!)
    { id: 'transit_bus', regex: /\b(buses|ambulance|crosswalk|headlights|kerb|traffic|roundabout|parking bay|vehicles)\b/g, minHits: 2, name: 'Rogue Bus', role: 'Traffic Menace', silhouette: 'vehicle_box', headgear: 'none', prop: 'warning_sign', badge: 'BUS', color: '#FFB703', accent: '#E63946', blurb: 'Drives backwards to its own stops with zero shame.' },
    // STRICT Game/Sim NPC (NEVER triggers on generic "user"!)
    { id: 'sim_villager', regex: /\b(villager|villagers|npc|npcs|pixelville|townsfolk|mayor|work shift)\b/g, minHits: 2, name: 'Panicked Villager', role: 'Sim Witness', silhouette: 'hoodie_dev', headgear: 'beanie', prop: 'megaphone', badge: 'NPC', color: '#F97316', accent: '#2EC4B6', blurb: 'Just trying to walk to work while the world gets patched.' },
    // Legacy / Deleted Code Ghost
    { id: 'legacy_ghost', regex: /\b(legacy|deprecated|delete|remove|prune|cleanup|revert|old|v1)\b/g, minHits: 2, name: 'Legacy Ghost', role: 'Haunting V1 Code', silhouette: 'ghost_wisp', headgear: 'halo', prop: 'none', badge: 'OLD', color: '#E0FBFC', accent: '#4CC9F0', blurb: 'Deleted three arcs ago, still haunting the logs.' },
    // Late Night Coffee
    { id: 'midnight_brew', regex: /\b(midnight|3am|2am|sleep|coffee|hotfix|urgent|panic)\b/g, minHits: 2, name: '3AM Espresso', role: 'Bad Influence', silhouette: 'cube_machine', headgear: 'none', prop: 'coffee', badge: '3AM', color: '#7F4F24', accent: '#FFD166', blurb: 'Convinces tired humans to rewrite everything at 2 AM.' },
  ];

  // Dynamically invent bespoke characters from the repo's ACTUAL top folders/modules if needed!
  function synthesizeFromRepoFiles(characters, repoSeed, existingNames) {
    const out = [];
    const silhouettes = ['orb_brain', 'cube_machine', 'shield_knight', 'document_scroll', 'floating_bot', 'coin_vault', 'spiky_gremlin', 'lab_coat', 'suit_exec'];
    const gears = ['glasses', 'crown', 'wizard_hat', 'hard_hat', 'headphones', 'antenna', 'detective_fedora', 'none'];
    const props = ['wrench', 'clipboard', 'lightning', 'magnifying_glass', 'megaphone', 'coffee', 'clock', 'warning_sign'];

    for (const f of (characters || []).slice(0, 6)) {
      const rawName = String(f.basename || f.path || '').replace(/\.[a-z0-9]{1,6}$/i, '');
      if (!rawName || /^(index|main|app|readme|package|license|gitignore)$/i.test(rawName)) continue;
      const cleanName = rawName
        .replace(/[-_]+/g, ' ')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/\b\w/g, (m) => m.toUpperCase())
        .trim()
        .slice(0, 15);
      if (!cleanName || existingNames.has(cleanName.toLowerCase())) continue;
      existingNames.add(cleanName.toLowerCase());

      const h = hashStr(`${repoSeed}:${cleanName}`);
      const pal = PALETTES[h % PALETTES.length];
      out.push({
        id: `mod_${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
        name: cleanName,
        role: f.archetype || 'Core Module',
        silhouette: silhouettes[(h >>> 3) % silhouettes.length],
        headgear: gears[(h >>> 7) % gears.length],
        prop: props[(h >>> 11) % props.length],
        color: pal.color,
        accent: pal.accent,
        badge: cleanName.replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase() || 'MOD',
        blurb: `Starred in ${f.commits || 1} commits and refuses to take the blame.`,
      });
      if (out.length >= 3) break;
    }
    return out;
  }

  function buildStoryCast(authors, commits, worldName, readmeRaw = '', frameworks = [], fileCharacters = []) {
    const domain = profileRepoWorld(worldName, readmeRaw, commits, frameworks);
    const repoSeed = hashStr(worldName + (authors?.[0]?.name || ''));
    const leadName = firstName(authors?.[0]?.name || commits?.[0]?.author || 'Builder');
    const allCo = (commits || []).flatMap((c) => c.coAuthors || []);
    const aiMatch = allCo.find((name) => /\b(claude|copilot|codex|gemini|gpt|cursor|ai|bot)\b/i.test(name));
    const builderPal = PALETTES[repoSeed % PALETTES.length];

    const builder = {
      id: 'builder',
      name: leadName,
      actorType: 'builder',
      silhouette: domain.builderSilhouette || 'hoodie_dev',
      headgear: domain.builderHeadgear || 'none',
      prop: domain.builderProp || 'none',
      color: builderPal.color,
      accent: builderPal.accent,
      skin: '#E0AC69',
      badge: '',
      role: 'Lead Creator',
      blurb: `Dreamed up ${worldName} and refused to leave well enough alone.`,
    };

    let sidekick;
    if (aiMatch) {
      const botLabel = /\bclaude\b/i.test(aiMatch) ? 'Claude' : /\bcodex\b/i.test(aiMatch) ? 'Codex' : /\bcopilot\b/i.test(aiMatch) ? 'Copilot' : 'AI Bot';
      sidekick = {
        id: 'sidekick',
        name: botLabel,
        actorType: 'ai_bot',
        silhouette: 'floating_bot',
        headgear: 'antenna',
        prop: 'none',
        color: '#F8FAFC',
        accent: '#4CC9F0',
        badge: 'AI',
        role: 'AI Co-Pilot',
        blurb: `Co-authored commits on ${worldName} with suspicious enthusiasm.`,
      };
    } else if (authors && authors.length >= 2 && (authors[1].commits || 0) >= 2) {
      const coName = firstName(authors[1].name);
      const coPal = PALETTES[(repoSeed + 3) % PALETTES.length];
      sidekick = {
        id: 'sidekick',
        name: coName,
        actorType: 'coauthor',
        silhouette: 'hoodie_dev',
        headgear: 'headphones',
        prop: 'coffee',
        color: coPal.color,
        accent: coPal.accent,
        skin: '#FFDFC4',
        badge: '',
        role: 'Co-Creator',
        blurb: `Partner-in-chaos across ${authors[1].commits} commits.`,
      };
    } else {
      sidekick = { id: 'sidekick', actorType: 'sidekick', ...domain.sidekickDefault };
    }

    // Score strictly matched domain entities from THIS repo's actual corpus!
    const corpus = `${worldName} ${readmeRaw || ''} ${(frameworks || []).join(' ')} ${(commits || []).map((c) => `${c.subject || ''} ${c.body || ''}`).join(' ')}`.toLowerCase();
    const matched = [];
    for (const cand of ENTITY_CANDIDATES) {
      const hits = (corpus.match(cand.regex) || []).length;
      if (hits >= cand.minHits) {
        matched.push({ hits, cand });
      }
    }
    matched.sort((a, b) => b.hits - a.hits);

    const usedNames = new Set([builder.name.toLowerCase(), sidekick.name.toLowerCase()]);
    const ensembleCards = [];
    for (const m of matched) {
      if (usedNames.has(m.cand.name.toLowerCase())) continue;
      usedNames.add(m.cand.name.toLowerCase());
      const { regex, minHits, ...cleanSpec } = m.cand;
      ensembleCards.push(cleanSpec);
      if (ensembleCards.length >= 4) break;
    }

    // Blend in bespoke characters synthesized from the repo's own top modules so EVERY repo has unique faces!
    const bespoke = synthesizeFromRepoFiles(fileCharacters, repoSeed, usedNames);
    for (const b of bespoke) {
      if (ensembleCards.length < 4) ensembleCards.push(b);
    }

    // Always include a repo-flavored bug villain
    const villain = {
      id: 'villain',
      name: domain.id === 'fintech_vault' ? 'Rounding Gremlin' : domain.id === 'ai_ml_lab' ? 'Hallucination Bug' : domain.id === 'cli_devtools' ? 'Syntax Phantom' : 'Glitch',
      actorType: 'bug_gremlin',
      silhouette: 'spiky_gremlin',
      headgear: 'horns',
      prop: 'lightning',
      color: '#23253A',
      accent: '#FF3366',
      badge: 'BUG',
      role: 'Chaos Gremlin',
      blurb: 'Hides quietly until demo day, then breaks everything.',
    };
    if (ensembleCards.length < 2) ensembleCards.push(villain);

    return {
      domain,
      builder,
      sidekick,
      villain,
      ensembleCards,
    };
  }

  // =========================================================================
  // 3. 12 TRUE COMIC-BOOK PAGE ARCHITECTURES (VARIABLE 1 TO 6 PANELS PER PAGE!)
  // =========================================================================
  const PAGE_ARCHITECTURES = {
    splash_single: {
      id: 'splash_single',
      label: 'Full-Page Poster Splash',
      panelCount: 1,
      slots: [{ area: 'p1', shape: 'splash' }],
    },
    double_widescreen: {
      id: 'double_widescreen',
      label: 'Double Widescreen Showdown',
      panelCount: 2,
      slots: [
        { area: 'p1', shape: 'wide' },
        { area: 'p2', shape: 'wide' },
      ],
    },
    three_cinema_tiers: {
      id: 'three_cinema_tiers',
      label: '3-Tier Cinema Widescreen',
      panelCount: 3,
      slots: [
        { area: 'p1', shape: 'cinema' },
        { area: 'p2', shape: 'cinema' },
        { area: 'p3', shape: 'cinema' },
      ],
    },
    manga_diagonal_action: {
      id: 'manga_diagonal_action',
      label: 'Slanted Action Cuts',
      panelCount: 3,
      slots: [
        { area: 'p1', shape: 'wide' },
        { area: 'p2', shape: 'normal' },
        { area: 'p3', shape: 'normal' },
      ],
    },
    inset_reaction_spread: {
      id: 'inset_reaction_spread',
      label: 'Floating Inset Reaction Spread',
      panelCount: 3,
      slots: [
        { area: 'p1', shape: 'wide' },
        { area: 'p2', shape: 'inset' },
        { area: 'p3', shape: 'wide' },
      ],
    },
    vertical_tower_left: {
      id: 'vertical_tower_left',
      label: 'Vertical Tower Left (Will Eisner)',
      panelCount: 4,
      slots: [
        { area: 'p1', shape: 'tall' },
        { area: 'p2', shape: 'wide' },
        { area: 'p3', shape: 'narrow' },
        { area: 'p4', shape: 'narrow' },
      ],
    },
    vertical_tower_right: {
      id: 'vertical_tower_right',
      label: 'Vertical Tower Right',
      panelCount: 4,
      slots: [
        { area: 'p1', shape: 'wide' },
        { area: 'p2', shape: 'tall' },
        { area: 'p3', shape: 'narrow' },
        { area: 'p4', shape: 'narrow' },
      ],
    },
    four_quad_dynamic: {
      id: 'four_quad_dynamic',
      label: 'Asymmetric 4-Panel Quad',
      panelCount: 4,
      slots: [
        { area: 'p1', shape: 'normal' },
        { area: 'p2', shape: 'narrow' },
        { area: 'p3', shape: 'narrow' },
        { area: 'p4', shape: 'normal' },
      ],
    },
    asymmetric_five_top: {
      id: 'asymmetric_five_top',
      label: '5-Panel Splash Top',
      panelCount: 5,
      slots: [
        { area: 'p1', shape: 'wide' },
        { area: 'p2', shape: 'normal' },
        { area: 'p3', shape: 'narrow' },
        { area: 'p4', shape: 'narrow' },
        { area: 'p5', shape: 'normal' },
      ],
    },
    asymmetric_five_mid: {
      id: 'asymmetric_five_mid',
      label: '5-Panel Center News Splash',
      panelCount: 5,
      slots: [
        { area: 'p1', shape: 'normal' },
        { area: 'p2', shape: 'narrow' },
        { area: 'p3', shape: 'wide' },
        { area: 'p4', shape: 'normal' },
        { area: 'p5', shape: 'normal' },
      ],
    },
    classic_six_comedy: {
      id: 'classic_six_comedy',
      label: '6-Panel Classic Comedy Strip',
      panelCount: 6,
      slots: [
        { area: 'p1', shape: 'narrow' },
        { area: 'p2', shape: 'narrow' },
        { area: 'p3', shape: 'narrow' },
        { area: 'p4', shape: 'narrow' },
        { area: 'p5', shape: 'narrow' },
        { area: 'p6', shape: 'narrow' },
      ],
    },
    six_mix_spread: {
      id: 'six_mix_spread',
      label: '6-Panel Graphic Spread',
      panelCount: 6,
      slots: [
        { area: 'p1', shape: 'wide' },
        { area: 'p2', shape: 'narrow' },
        { area: 'p3', shape: 'narrow' },
        { area: 'p4', shape: 'narrow' },
        { area: 'p5', shape: 'normal' },
        { area: 'p6', shape: 'normal' },
      ],
    },
  };

  function choosePageLayout(actIndex, totalActs, arcCommits, repoSeed, state) {
    const fixes = arcCommits.filter((c) => c.isFix).length;
    const isRelease = arcCommits.some((c) => c.isRelease);
    const totalChurn = arcCommits.reduce((s, c) => s + (c.churn || 0), 0);
    const seed = hashStr(`${repoSeed}:layout:${actIndex}:${arcCommits[0]?.shortHash || ''}`);

    let cands;
    if (actIndex === 0) {
      cands = ['vertical_tower_left', 'asymmetric_five_top', 'inset_reaction_spread', 'four_quad_dynamic'];
    } else if (actIndex === totalActs - 1) {
      cands = isRelease || totalChurn > 1200
        ? ['splash_single', 'double_widescreen', 'vertical_tower_right', 'inset_reaction_spread']
        : ['double_widescreen', 'asymmetric_five_mid', 'three_cinema_tiers'];
    } else if (fixes >= Math.max(2, Math.ceil(arcCommits.length * 0.45))) {
      cands = ['manga_diagonal_action', 'classic_six_comedy', 'asymmetric_five_mid', 'inset_reaction_spread'];
    } else if (arcCommits.length >= 6) {
      cands = ['classic_six_comedy', 'six_mix_spread', 'vertical_tower_left', 'vertical_tower_right', 'asymmetric_five_mid'];
    } else if (arcCommits.length <= 2) {
      cands = ['double_widescreen', 'three_cinema_tiers', 'inset_reaction_spread', 'splash_single'];
    } else {
      cands = [
        'vertical_tower_left', 'vertical_tower_right', 'manga_diagonal_action',
        'inset_reaction_spread', 'three_cinema_tiers', 'four_quad_dynamic',
        'asymmetric_five_top', 'asymmetric_five_mid', 'classic_six_comedy',
      ];
    }

    const filtered = cands.filter((k) => k !== state.lastLayout && !state.usedLayouts.has(k));
    const pool = filtered.length ? filtered : cands.filter((k) => k !== state.lastLayout);
    const pickedKey = pool[seed % pool.length] || 'vertical_tower_left';
    state.lastLayout = pickedKey;
    state.usedLayouts.add(pickedKey);
    if (state.usedLayouts.size >= 9) state.usedLayouts.clear();
    return PAGE_ARCHITECTURES[pickedKey];
  }

  // =========================================================================
  // 4. GENRE-SPECIFIC COMEDY WRITER (8 Distinct Voices — No Recycled Mad-Libs!)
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
      lastLayout: null,
      usedLayouts: new Set(),
      settingCounts: new Map(),
      moodCounts: new Map(),
      compCounts: new Map(),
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

  function pickEpisodeCommits(arcCommits, panelCount) {
    if (!arcCommits || arcCommits.length === 0) return [];
    if (arcCommits.length >= panelCount) {
      const scored = arcCommits.map((c, idx) => ({
        c, idx,
        score: (c.body ? 45 : 0) + (c.isFix || c.isRevert || c.isLateNight || c.isRelease ? 25 : 0) + Math.sqrt(c.churn || 1),
      }));
      scored.sort((a, b) => b.score - a.score);
      const chosen = new Set(scored.slice(0, panelCount).map((s) => s.idx));
      if (panelCount >= 2) { chosen.add(0); chosen.add(arcCommits.length - 1); }
      const sortedIdx = Array.from(chosen).sort((a, b) => a - b);
      while (sortedIdx.length > panelCount) sortedIdx.splice(Math.floor(sortedIdx.length / 2), 1);
      return sortedIdx.map((i) => arcCommits[i]);
    }
    const out = [];
    for (let i = 0; i < panelCount; i++) {
      out.push(arcCommits[Math.min(arcCommits.length - 1, Math.floor((i * arcCommits.length) / panelCount))]);
    }
    return out;
  }

  // Genre-specific funny line generator (different comedy cadence per repo type!)
  function writeGenreBeat(voice, role, { topic, bodySnip, world, sp1, sp2, seed }) {
    const banks = {
      heist: {
        setup: { nar: `THE VAULT BRIEFING. ZERO ROOM FOR ERROR.`, d1: `Step one: slip "${topic}" past the vault lasers.`, d2: `And step two is panicking when the alarm trips?`, cap: bodySnip || `The crew laid out a suspiciously confident plan for "${topic}".` },
        escalation: { nar: `ALARM TRIPPED! RED LIGHTS EVERYWHERE!`, d1: `"${topic}" just triggered every sensor in the building!`, d2: `Act casual! Walk like we belong here!`, cap: bodySnip || `Subtlety vanished the moment "${topic}" hit the floor.` },
        gag: { nar: `THE HEIST MAKES FRONT-PAGE NEWS.`, news: `${sp1.toUpperCase()} CAUGHT RED-HANDED WITH "${topic.toUpperCase()}"!`, d1: `In my defense, the vault door practically invited "${topic}" in!`, cap: bodySnip || `Security footage of "${topic}" immediately went viral.` },
        reaction: { nar: `FREEZE FRAME. ONE TINY DETAIL MISSED.`, d1: `Wait... did nobody double-check "${topic}" before we ran?`, d2: `I thought YOU checked it!`, cap: bodySnip || `The exact heartbeat everyone realized "${topic}" had a catch.` },
        punchline: { nar: `CLEAN GETAWAY. (DO NOT LOOK BACK.)`, d1: `"${topic}" is in the bag. Nobody touch the safe.`, d2: `Until tomorrow's 2 AM heist, obviously.`, cap: bodySnip || `Somehow the crew pulled off "${topic}" without tripping the final laser.` },
      },
      mad_lab: {
        setup: { nar: `EXPERIMENT #${(seed % 89) + 10}. GOGGLES ON.`, d1: `Behold! I fused "${topic}" directly into ${world}!`, d2: `Should it be humming at that frequency?!`, cap: bodySnip || `Science moved faster than safety regulations on "${topic}".` },
        escalation: { nar: `THE SPECIMEN HAS BECOME SELF-AWARE!`, d1: `"${topic}" refuses to obey the laws of thermodynamics!`, d2: `Quick—unplug it before it writes its own PR!`, cap: bodySnip || `Lab alarms blared as "${topic}" escaped containment.` },
        gag: { nar: `PEER REVIEWERS ARE SPEECHLESS.`, news: `LAB EXPERIMENT "${topic.toUpperCase()}" ACHIEVES SENTIENCE!`, d1: `Technically, "${topic}" passed the benchmark—by eating the benchmark.`, cap: bodySnip || `The lab notebook simply read: "do not repeat without coffee."` },
        reaction: { nar: `GOGGLES FOGGING UP IN REAL TIME.`, d1: `Wait... why is "${topic}" glowing neon purple?`, d2: `Relax, that means it's "optimizing."`, cap: bodySnip || `Nobody blinked while waiting for "${topic}" to stabilize.` },
        punchline: { nar: `HYPOTHESIS CONFIRMED. MOSTLY.`, d1: `Write it down: "${topic}" works! Don't ask why.`, d2: `Nobel Prize committee, please hold.`, cap: bodySnip || `${world} survived another bold experiment.` },
      },
      courtroom: {
        setup: { nar: `COURT IS NOW IN SESSION.`, d1: `Your Honor, I present Exhibit A: "${topic}".`, d2: `Objection! That looks dangerously ambitious!`, cap: bodySnip || `The courtroom leaned in as "${topic}" took the stand.` },
        escalation: { nar: `ORDER! ORDER IN THE REPO!`, d1: `You shipped "${topic}" WITHOUT checking the edge cases?!`, d2: `It compiled on my machine, Your Honor!`, cap: bodySnip || `Cross-examination over "${topic}" escalated instantly.` },
        gag: { nar: `THE JURY GASPS IN UNISON.`, news: `VERDICT IN: "${topic.toUpperCase()}" CHARGED WITH CHAOS!`, d1: `I plead "it was a quick refactor," Your Honor!`, cap: bodySnip || `The stenographer ran out of ink covering "${topic}".` },
        reaction: { nar: `THE JUDGE LOWERS THEIR GLASSES.`, d1: `Hold on... "${topic}" actually broke the main contract?`, d2: `Only on Tuesdays. And Wednesdays.`, cap: bodySnip || `A deafening silence fell over the courtroom.` },
        punchline: { nar: `CASE DISMISSED! (ON PROBATION.)`, d1: `"${topic}" is officially compliant. All rise!`, d2: `See you at the next appeal in ten minutes.`, cap: bodySnip || `Order was restored to ${world}—for now.` },
      },
      scifi_disaster: {
        setup: { nar: `STARDATE: RIGHT BEFORE DEPLOY.`, d1: `Engaging "${topic}" thrusters! Full power!`, d2: `Captain, the hull integrity is held by tape!`, cap: bodySnip || `Bridge crew ignored every amber warning light for "${topic}".` },
        escalation: { nar: `RED ALERT! SHIELDS AT 4%!`, d1: `"${topic}" just vented half the memory into deep space!`, d2: `Divert coffee to the main engines NOW!`, cap: bodySnip || `Sparks flew across the bridge as "${topic}" went critical.` },
        gag: { nar: `SUBSPACE EMERGENCY BROADCAST.`, news: `MAYDAY! "${topic.toUpperCase()}" MELTS SECTOR 7!`, d1: `Tell Mission Control everything is nominal while I grab a fire hose.`, cap: bodySnip || `Mission Control received a very sweaty status report.` },
        reaction: { nar: `ONE SINGLE BLINKING RED LED.`, d1: `Wait... did we deploy "${topic}" to production or staging?`, d2: `Define "staging."`, cap: bodySnip || `The entire bridge stared at the terminal in silence.` },
        punchline: { nar: `ORBIT STABILIZED. SOMEHOW.`, d1: `Systems green! "${topic}" is cruising smoothly!`, d2: `Nobody breathe near the control panel.`, cap: bodySnip || `${world} limped out of the asteroid field victorious.` },
      },
      noir_detective: {
        setup: { nar: `RAIN ON THE TERMINAL. A NEW CASE.`, d1: `The client wanted "${topic}". Looked clean on paper.`, d2: `It's never clean, pal. Check the stack trace.`, cap: bodySnip || `Trouble walked into ${world} disguised as "${topic}".` },
        escalation: { nar: `AMBUSH IN STACK-TRACE ALLEY!`, d1: `Found the culprit! "${topic}" was hiding in plain sight!`, d2: `You'll never catch me alive, copper!`, cap: bodySnip || `A high-speed chase erupted over "${topic}".` },
        gag: { nar: `EXTRA! EVENING EDITION ON THE STREETS.`, news: `MYSTERY DEEPENS AROUND "${topic.toUpperCase()}"!`, d1: `Every witness swore "${topic}" was innocent five minutes ago.`, cap: bodySnip || `The midnight papers had a field day with "${topic}".` },
        reaction: { nar: `THE CLUE WAS THERE ALL ALONG.`, d1: `Wait a minute... "${topic}" wasn't a feature—it was a trap!`, d2: `Took you long enough, detective.`, cap: bodySnip || `One squint at the diff cracked the whole case wide open.` },
        punchline: { nar: `CASE CLOSED. COFFEE STILL COLD.`, d1: `"${topic}" is locked up tight. The city sleeps.`, d2: `Until the next bug knocks at midnight.`, cap: bodySnip || `Another gritty chapter closed in ${world}.` },
      },
      nature_doc: {
        setup: { nar: `HERE WE OBSERVE ${world.toUpperCase()} AT DAWN...`, d1: `Watch closely as "${topic}" enters the ecosystem.`, d2: `Remarkable. Zero survival instincts whatsoever.`, cap: bodySnip || `Nature held its breath as "${topic}" appeared.` },
        escalation: { nar: `SUDDENLY, PREDATOR MEETS PREY!`, d1: `"${topic}" has startled the entire herd into stampeding!`, d2: `Run! Save the config files!`, cap: bodySnip || `Chaos rippled across the savanna of ${world}.` },
        gag: { nar: `RARE FOOTAGE CAPTURED ON CAMERA.`, news: `WILD "${topic.toUpperCase()}" SPOTTED BREAKING PHYSICS!`, d1: `Scientists remain baffled how "${topic}" survived this long.`, cap: bodySnip || `Biologists awarded "${topic}" top marks for sheer audacity.` },
        reaction: { nar: `THE CAMERA ZOOMS IN SILENTLY.`, d1: `Wait... is "${topic}" supposed to be eating the RAM?`, d2: `Shhh. Observe the majesty of nature.`, cap: bodySnip || `Even the narrator broke character watching "${topic}".` },
        punchline: { nar: `BALANCE RETURNS TO THE ECOSYSTEM.`, d1: `"${topic}" has finally found peace in the wild.`, d2: `Until the next migration arrives.`, cap: bodySnip || `And so ${world} endured another thrilling season.` },
      },
      mockumentary: {
        setup: { nar: `CONFESSIONAL CAM. EVERYTHING IS FINE.`, d1: `We're adding "${topic}". Super chill, totally under control.`, d2: `[stares directly into the camera]`, cap: bodySnip || `Famous last words right before "${topic}" went live.` },
        escalation: { nar: `FIVE MINUTES LATER IN THE OFFICE...`, d1: `WHO LET "${topic}" LOOSE WITHOUT SUPERVISION?!`, d2: `It said it knew what it was doing!`, cap: bodySnip || `Calm dissolved immediately once "${topic}" showed up.` },
        gag: { nar: `LOCAL PRESS PICKED THIS UP IMMEDIATELY.`, news: `${sp1.toUpperCase()} BLAMES "${topic.toUpperCase()}" ON LIVE TV!`, d1: `Honestly, "${topic}" felt like a great idea when I typed it.`, cap: bodySnip || `HR scheduled a mandatory meeting about "${topic}".` },
        reaction: { nar: `AWKWARD ZOOM-IN. ZERO BLINKING.`, d1: `Hold on... everybody saw "${topic}" just do that, right?`, d2: `Yep. Recorded in 4K.`, cap: bodySnip || `That unmistakable look of instant commit regret.` },
        punchline: { nar: `PROBLEM "SOLVED." ROLL CREDITS.`, d1: `"${topic}" works now! Nobody ask how I fixed it.`, d2: `I am putting my headphones back on.`, cap: bodySnip || `${world} lived to star in another chaotic episode.` },
      },
    };
    const b = banks[voice] || banks.mockumentary;
    return b[role] || b.setup;
  }

  function craftArcEpisode(arcCommits, ctx, directorState) {
    const state = directorState || createDirectorState();
    const cast = ctx.cast || buildStoryCast([], arcCommits, ctx.worldName);
    const domain = cast.domain || DOMAIN_PROFILES.web_saas;
    const repoSeed = hashStr(ctx.worldName || 'repo');
    const layout = choosePageLayout(ctx.actNum - 1, ctx.totalActs, arcCommits, repoSeed, state);
    const panelCount = layout.panelCount;
    const beatCommits = pickEpisodeCommits(arcCommits, panelCount);
    const world = shortWorld(ctx.worldName);

    const ensemblePool = [
      ...(cast.ensembleCards || []),
      cast.villain,
    ].filter(Boolean);

    const pageUsedComps = new Set();
    const pageUsedSettings = new Set();
    const pageUsedMoods = new Set();

    const pickComp = (cands, seed) => {
      const avoid = new Set([state.lastComp, ...pageUsedComps]);
      const chosen = pickLeastUsed(cands, avoid, state.compCounts, seed);
      state.lastComp = chosen;
      pageUsedComps.add(chosen);
      return chosen;
    };

    // Map panel index to comedic beat roles based on variable panelCount (1 to 6!)
    const roleSchedule =
      panelCount === 1 ? ['gag'] :
      panelCount === 2 ? ['setup', 'punchline'] :
      panelCount === 3 ? ['setup', 'reaction', 'punchline'] :
      panelCount === 4 ? ['setup', 'escalation', 'reaction', 'punchline'] :
      panelCount === 5 ? ['setup', 'escalation', 'gag', 'reaction', 'punchline'] :
      ['setup', 'escalation', 'gag', 'reaction', 'escalation', 'punchline'];

    const panels = [];
    for (let pIdx = 0; pIdx < panelCount; pIdx++) {
      const c = beatCommits[pIdx] || arcCommits[0];
      const slot = layout.slots[pIdx] || { area: `p${pIdx + 1}`, shape: 'normal' };
      const beatRole = roleSchedule[pIdx] || 'setup';
      const seed = hashStr(`${c?.shortHash || ''}:${ctx.actNum}:${pIdx}:${ctx.worldName}`);
      const topic = extractTopic(c?.subject);
      const bodySnip = extractBodySnippet(c?.body);

      // Pick actors strictly from THIS repo's cast (rotating builder, sidekick, and repo-synthesized ensemble!)
      const guestA = ensemblePool[(ctx.actNum + pIdx) % ensemblePool.length] || cast.villain;
      const guestB = ensemblePool[(ctx.actNum + pIdx + 1) % ensemblePool.length] || cast.sidekick;

      let comp, actor1Spec, actor2Spec, emotion1, emotion2, sfx, badge;
      if (slot.shape === 'inset') {
        comp = pickComp(['extreme_closeup_eyes', 'deadpan_beat'], seed);
        actor1Spec = pIdx % 2 === 0 ? cast.builder : cast.sidekick;
        actor2Spec = null;
        emotion1 = 'shocked';
        emotion2 = 'deadpan';
        sfx = 'GASP!';
        badge = 'REACTION';
      } else if (slot.shape === 'splash') {
        comp = pickComp(['crowd_chaos', 'vs_clash', 'object_spotlight', 'establishing_wide'], seed);
        actor1Spec = cast.builder;
        actor2Spec = guestA;
        emotion1 = ctx.actNum === ctx.totalActs ? 'celebrating' : 'fierce';
        emotion2 = 'panicked';
        sfx = ctx.actNum === ctx.totalActs ? 'SHIP IT!' : 'BOOM!';
        badge = ctx.actNum === ctx.totalActs ? 'FINALE SPLASH' : 'SPLASH';
      } else if (beatRole === 'setup') {
        comp = pickComp(['establishing_wide', 'two_shot_banter'], seed);
        actor1Spec = pIdx === 0 && ctx.actNum % 2 === 1 ? cast.builder : guestA;
        actor2Spec = actor1Spec === cast.builder ? cast.sidekick : cast.builder;
        emotion1 = 'confident';
        emotion2 = 'smug';
        sfx = 'SPARK!';
        badge = 'SETUP';
      } else if (beatRole === 'escalation') {
        comp = pickComp(['action_chase', 'vs_clash', 'crowd_chaos'], seed);
        actor1Spec = guestA;
        actor2Spec = guestB.name !== guestA.name ? guestB : cast.sidekick;
        emotion1 = 'fierce';
        emotion2 = 'panicked';
        sfx = 'KRA-POW!';
        badge = 'CHAOS';
      } else if (beatRole === 'gag') {
        comp = pickComp(['breaking_news_tv', 'object_spotlight', 'reflection_mirror', 'silhouette_dramatic'], seed);
        actor1Spec = guestA;
        actor2Spec = null;
        emotion1 = comp === 'breaking_news_tv' ? 'shocked' : 'smug';
        emotion2 = 'smug';
        sfx = comp === 'silhouette_dramatic' ? 'DUN DUN!' : 'EXTRA!';
        badge = comp === 'breaking_news_tv' ? 'BREAKING NEWS' : 'TWIST';
      } else if (beatRole === 'reaction') {
        comp = pickComp(['extreme_closeup_eyes', 'over_shoulder'], seed);
        actor1Spec = ctx.actNum % 2 === 0 ? cast.sidekick : cast.builder;
        actor2Spec = comp === 'over_shoulder' ? guestA : null;
        emotion1 = 'shocked';
        emotion2 = 'smug';
        sfx = 'WAIT...';
        badge = 'REACTION';
      } else {
        comp = pickComp(['deadpan_beat', 'two_shot_banter', 'establishing_wide'], seed);
        actor1Spec = ctx.actNum % 2 === 0 ? guestB : cast.sidekick;
        actor2Spec = comp === 'deadpan_beat' ? null : cast.builder;
        emotion1 = 'deadpan';
        emotion2 = 'tired';
        sfx = 'BA-DUM!';
        badge = 'PUNCHLINE';
      }

      const sp1 = actor1Spec?.name || cast.builder.name;
      const sp2 = actor2Spec?.name || cast.sidekick.name;
      const copy = writeGenreBeat(domain.comedyVoice, beatRole, { topic, bodySnip, world, sp1, sp2, seed });
      const dialogue = actor2Spec && copy.d2
        ? [{ speaker: sp1, text: copy.d1 }, { speaker: sp2, text: copy.d2 }]
        : [{ speaker: sp1, text: copy.d1 }];

      const settingPool = [...(domain.preferredSettings || []), ...ALL_SETTINGS];
      const setting = pickLeastUsed(settingPool, new Set([state.lastSetting, ...pageUsedSettings]), state.settingCounts, seed >>> 2);
      state.lastSetting = setting;
      pageUsedSettings.add(setting);

      const mood = pickLeastUsed(ALL_MOODS, new Set([state.lastMood, ...pageUsedMoods]), state.moodCounts, seed >>> 5);
      state.lastMood = mood;
      pageUsedMoods.add(mood);

      const topFiles = (c?.files || []).slice(0, 3).map((f) => f.path || f);

      panels.push({
        id: `panel-${ctx.actNum}-${pIdx + 1}`,
        chapterNumber: ctx.actNum,
        beatRole,
        shape: slot.shape,
        area: slot.area,
        type: beatRole.toUpperCase(),
        scene: {
          composition: comp,
          setting,
          mood,
          actor1: actor1Spec?.id || 'builder',
          actor1Spec,
          actor2: actor2Spec ? (actor2Spec.id || 'sidekick') : null,
          actor2Spec: actor2Spec || null,
          emotion: emotion1,
          emotion2,
        },
        newsHeadline: comp === 'breaking_news_tv' ? (copy.news || `${sp1.toUpperCase()} SHOCKS ${world.toUpperCase()}!`) : undefined,
        sfx,
        badge,
        narratorBox: copy.nar,
        headline: topic,
        caption: copy.cap,
        speechBubble: dialogue[0]?.text || '',
        dialogue,
        speakerFile: topFiles[0] || null,
        commitHash: c?.shortHash || '0000000',
        author: c?.author || cast.builder.name,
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

    return { layoutId: layout.id, panels };
  }

  function craftActTitle(actIndex, totalActs, commits, worldName, usedTitles, domain) {
    const roman = ROMAN[actIndex] || String(actIndex + 1);
    const shortW = shortWorld(worldName);
    const fixes = commits.filter((c) => c.isFix).length;
    const late = commits.filter((c) => c.isLateNight).length;
    const deleted = commits.reduce((s, c) => s + (c.deleted || 0), 0);
    const added = commits.reduce((s, c) => s + (c.added || 0), 0);
    const firstTopic = extractTopic(commits[0]?.subject);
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
        { t: `The "${firstTopic}" Gambit`, s: `How ${shortW} opened with suspiciously high confidence` },
        { t: `Day One, Zero Safety Nets`, s: `Blank folder, giant dreams, questionable optimism` },
      ]);
      return { title: `ARC ${roman}: ${c.t.toUpperCase()}`, subtitle: c.s };
    }
    if (actIndex === totalActs - 1) {
      const c = pick([
        { t: `Ship It Before It Notices`, s: `Final polish, dramatic tension, and the big launch` },
        { t: `Season Finale (Until 2 AM)`, s: `${shortW} hits main while nobody dares blink` },
      ]);
      return { title: `ARC ${roman}: ${c.t.toUpperCase()}`, subtitle: c.s };
    }
    if (deleted > added * 1.1 && deleted > 100) {
      const c = pick([
        { t: `Chainsaw Refactor`, s: `${deleted.toLocaleString()} lines vanish in one dramatic sweep` },
        { t: `Ghosts Of Old Commits`, s: `Deleting legacy code feels terrifyingly good` },
      ]);
      return { title: `ARC ${roman}: ${c.t.toUpperCase()}`, subtitle: c.s };
    }
    if (late >= 2) {
      const c = pick([
        { t: `The 2 AM Espresso Syndicate`, s: `Bold architectural bets made while the city snored` },
        { t: `Sleep Was Never In Scope`, s: `Glowing terminals and midnight breakthroughs` },
      ]);
      return { title: `ARC ${roman}: ${c.t.toUpperCase()}`, subtitle: c.s };
    }
    if (fixes >= Math.max(2, Math.ceil(commits.length * 0.4))) {
      const c = pick([
        { t: `Emergency Damage Control`, s: `${fixes} bug skirmishes erupt back-to-back` },
        { t: `Who Broke Main?!`, s: `Pointing fingers, rapid patches, and dramatic saves` },
      ]);
      return { title: `ARC ${roman}: ${c.t.toUpperCase()}`, subtitle: c.s };
    }
    const general = pick([
      { t: `The "${firstTopic}" Escalation`, s: `"Just one tiny upgrade" spirals gloriously out of hand` },
      { t: `Plot Twist In ${shortW}`, s: `New ideas land and immediately challenge old assumptions` },
      { t: `Hold My Coffee, Watch This`, s: `Ambitious upgrades arrive with maximum theatrics` },
      { t: `The Great Side-Quest`, s: `Detours turn into the star attraction` },
      { t: `Under The Magnifying Glass`, s: `Hidden quirks finally get caught on camera` },
      { t: `Full Throttle Forward`, s: `${commits.length} commits pushing ${shortW} into uncharted territory` },
    ]);
    return { title: `ARC ${roman}: ${general.t.toUpperCase()}`, subtitle: general.s };
  }

  function craftCharacterBio(charObj, worldName) {
    const shortW = shortWorld(worldName);
    if (charObj.isDeleted) return `Lived fast across ${charObj.commits} commits before dramatically exiting ${shortW}.`;
    if (charObj.isProtagonist) return `Center stage of ${shortW} — starred in ${charObj.commits} commits and survived ${charObj.fixCommits} emergencies.`;
    if (charObj.lateNightCommits >= 2) return `Thrives strictly after midnight across ${charObj.commits} commits in ${shortW}.`;
    if (charObj.fixCommits >= 2) return `Chaos magnet — patched ${charObj.fixCommits} times while keeping ${shortW} standing.`;
    return `Key supporting star across ${charObj.commits} scenes of ${shortW}.`;
  }

  global.StoryCraft = {
    DOMAIN_PROFILES,
    PAGE_ARCHITECTURES,
    profileRepoWorld,
    humanizeRepoWorld,
    extractReadmePitch,
    buildStoryCast,
    createDirectorState,
    craftArcEpisode,
    craftActTitle,
    craftCharacterBio,
  };
})(typeof window !== 'undefined' ? window : globalThis);
