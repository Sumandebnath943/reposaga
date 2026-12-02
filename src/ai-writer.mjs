// RepoSaga v3 — Reliable Chunked AI Comic Writer & Visual Director
// Supports OpenRouter (:free), Cloudflare Workers AI, Local Ollama, Custom OpenAI-Compatible.
// Uses sequential contextual batching (3-4 arcs/call) + bulletproof JSON repair + auto-retry.

export const AI_PROVIDERS = {
  openrouter: {
    name: 'OpenRouter (:free)',
    defaultModel: 'openrouter/free',
    suggestedModels: [
      'openrouter/free',
      'meta-llama/llama-3.3-70b-instruct:free',
      'qwen/qwen3-coder:free',
      'mistralai/mistral-small-3.1-24b-instruct:free',
    ],
    requiresKey: true,
  },
  cloudflare: {
    name: 'Cloudflare Workers AI',
    defaultModel: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    suggestedModels: [
      '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
      '@cf/qwen/qwen2.5-coder-32b-instruct',
    ],
    requiresKey: true,
    requiresAccountId: true,
  },
  ollama: {
    name: 'Ollama (Local & Free)',
    defaultModel: 'llama3.2',
    defaultBaseUrl: 'http://127.0.0.1:11434/v1',
    suggestedModels: ['llama3.2', 'qwen2.5-coder:7b', 'mistral'],
    requiresKey: false,
  },
  custom: {
    name: 'Custom OpenAI-Compatible',
    defaultModel: 'gpt-4o-mini',
    defaultBaseUrl: 'http://127.0.0.1:1234/v1',
    suggestedModels: [],
    requiresKey: false,
  },
};

const VALID_SETTINGS = new Set([
  'rooftop_sunrise', 'midnight_desk', 'neon_cyber_alley', 'blueprint_lab',
  'server_bunker', 'storm_cliff', 'cosmic_space', 'pixel_arcade',
  'harbor_ocean', 'forest_trail', 'volcano_forge', 'city_highway',
  'launch_pad', 'time_vortex', 'shattered_void', 'command_bridge',
]);
const VALID_MOODS = new Set([
  'golden_hour', 'midnight_neon', 'crimson_alert', 'electric_violet',
  'mint_fresh', 'sunset_coral', 'noir_ink', 'acid_cyber', 'ocean_breeze', 'amber_workshop',
]);
const VALID_CAMERAS = new Set(['wide', 'closeup', 'split_vs', 'dutch_tilt', 'low_angle', 'two_shot', 'action_leap']);
const VALID_POSES = new Set(['heroic', 'battle', 'pointing', 'running', 'thinking', 'victory', 'shocked', 'desk', 'facepalm', 'ghost']);
const VALID_PROPS = new Set(['none', 'bug_kaiju', 'rocket', 'car_headlights', 'blueprint_holo', 'giant_clock', 'paint_splatter', 'trophy_crown', 'server_fire', 'glitch_portal']);

function resolveEndpoint(config) {
  const provider = config.provider || 'openrouter';
  const apiKey = (config.apiKey || '').trim();
  const model = (config.model || process.env.OPENROUTER_MODEL || AI_PROVIDERS[provider]?.defaultModel || 'openrouter/free').trim();

  if (provider === 'openrouter') {
    const key = apiKey || process.env.OPENROUTER_API_KEY || '';
    if (!key) throw new Error('OpenRouter API key is required. Paste it in D:\\project\\reposaga\\.env or the AI Writer modal.');
    return {
      url: 'https://openrouter.ai/api/v1/chat/completions',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
        'HTTP-Referer': 'http://127.0.0.1:4173',
        'X-Title': 'RepoSaga Comic Engine',
      },
      model,
    };
  }

  if (provider === 'cloudflare') {
    const accountId = (config.accountId || process.env.CLOUDFLARE_ACCOUNT_ID || '').trim();
    const token = apiKey || process.env.CLOUDFLARE_API_TOKEN || '';
    if (!accountId || !token) {
      throw new Error('Cloudflare Workers AI requires Account ID and API Token.');
    }
    return {
      url: `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/v1/chat/completions`,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      model,
    };
  }

  if (provider === 'ollama') {
    const base = (config.baseUrl || process.env.OLLAMA_URL || 'http://127.0.0.1:11434/v1').replace(/\/+$/, '');
    return { url: `${base}/chat/completions`, headers: { 'Content-Type': 'application/json' }, model };
  }

  const base = (config.baseUrl || '').trim().replace(/\/+$/, '');
  if (!base) throw new Error('Custom provider requires a Base URL.');
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  return { url: base.endsWith('/chat/completions') ? base : `${base}/chat/completions`, headers, model };
}

// Bulletproof JSON extraction & truncation repair so free models NEVER crash with Unexpected end of JSON input!
export function repairAndParseJson(raw) {
  let text = String(raw || '').trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();
  else text = text.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();

  const start = text.indexOf('{');
  if (start === -1) throw new Error('Model returned no JSON object.');
  text = text.slice(start);

  // Try direct parse first
  try {
    return JSON.parse(text);
  } catch {
    // Strip trailing commas before ] or }
    const noTrailing = text.replace(/,\s*([}\]])/g, '$1');
    try {
      return JSON.parse(noTrailing);
    } catch {
      // Repair truncated JSON by tracking quote & bracket stack
      let repaired = noTrailing;
      // Cut off any dangling incomplete key/value at the very end after the last complete element
      const stack = [];
      let inStr = false;
      let escaped = false;
      let lastSafePos = 0;

      for (let i = 0; i < repaired.length; i++) {
        const ch = repaired[i];
        if (inStr) {
          if (escaped) escaped = false;
          else if (ch === '\\') escaped = true;
          else if (ch === '"') inStr = false;
          continue;
        }
        if (ch === '"') inStr = true;
        else if (ch === '{' || ch === '[') stack.push(ch);
        else if (ch === '}' || ch === ']') {
          stack.pop();
          lastSafePos = i;
        } else if (ch === ',') {
          lastSafePos = i - 1;
        }
      }

      if (inStr) {
        repaired = repaired.slice(0, lastSafePos + 1);
      }
      repaired = repaired.replace(/[,:\s]+$/, '');

      // Recompute unclosed brackets and close them cleanly
      const openStack = [];
      inStr = false;
      escaped = false;
      for (let i = 0; i < repaired.length; i++) {
        const ch = repaired[i];
        if (inStr) {
          if (escaped) escaped = false;
          else if (ch === '\\') escaped = true;
          else if (ch === '"') inStr = false;
        } else {
          if (ch === '"') inStr = true;
          else if (ch === '{') openStack.push('}');
          else if (ch === '[') openStack.push(']');
          else if (ch === '}' || ch === ']') openStack.pop();
        }
      }
      if (inStr) repaired += '"';
      repaired = repaired.replace(/,\s*([}\]])/g, '$1');
      while (openStack.length) repaired += openStack.pop();

      return JSON.parse(repaired);
    }
  }
}

async function callChatCompletion(config, messages, maxTokens = 3200) {
  const { url, headers, model } = resolveEndpoint(config);

  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 65000);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          model,
          temperature: 0.85,
          max_tokens: maxTokens,
          messages,
        }),
      });

      const rawText = await res.text();
      if (!res.ok) {
        if ((res.status === 429 || res.status >= 500) && attempt === 0) {
          await new Promise((r) => setTimeout(r, 1800));
          continue;
        }
        let detail = rawText.slice(0, 260);
        try {
          const parsedErr = JSON.parse(rawText);
          detail = parsedErr?.error?.message || parsedErr?.errors?.[0]?.message || detail;
        } catch {}
        throw new Error(`AI provider error (${res.status}): ${detail}`);
      }

      const data = JSON.parse(rawText);
      const content = data?.choices?.[0]?.message?.content;
      if (!content) throw new Error('AI provider returned an empty response.');
      return { content, modelUsed: data?.model || model };
    } catch (err) {
      if (attempt === 0 && (err.name === 'AbortError' || /timeout|fetch failed/i.test(err.message))) {
        continue;
      }
      if (err.name === 'AbortError') throw new Error('AI request timed out. Try again or pick a faster free model.');
      if (err.cause?.code === 'ECONNREFUSED') throw new Error(`Cannot reach ${url}. If using Ollama, start "ollama serve".`);
      throw err;
    } finally {
      clearTimeout(timeout);
    }
  }
}

export async function testAiConnection(config) {
  const { content, modelUsed } = await callChatCompletion(
    config,
    [
      { role: 'system', content: 'Reply in 6 words or fewer like a dramatic comic-book narrator.' },
      { role: 'user', content: 'Confirm connection is live.' },
    ],
    60
  );
  return { ok: true, modelUsed, reply: content.trim().slice(0, 140) };
}

function buildDirectorSystemPrompt(tone, isFirstBatch, isLastBatch) {
  return `You are BOTH an acclaimed Comedy Graphic-Novel Writer (XKCD × Into the Spider-Verse × Arrested Development deadpan narrator) AND a Master Comic Art Director.
Your mission: turn a real Git repository's history into an UNFORGETTABLE, laugh-out-loud, emotionally engaging graphic novel where every single panel feels visually alive, distinct, and fun even for someone who doesn't code.

STYLE & TONE: ${tone}

========================================================
PART 1: STORYTELLING & ANTI-SLOP LAWS (STRICTLY ENFORCED)
========================================================
1. ZERO SLOP & ZERO GIT JARGON:
   - FORBIDDEN phrases: "pushed to main", "refactored the codebase", "tectonic shift", "milestone", "enhanced functionality", "streamlined", "robust", "seamless", "leverages", "git commit", "deployed to production".
   - NEVER copy-paste commit messages or raw filenames with extensions (".tsx", ".js", ".glb", ".md") into speech bubbles!
2. HUMAN DRAMA & COMEDY:
   - Translate every technical beat into relatable human storytelling: hubris before a crash, 2 AM caffeine delusion, feature-creep madness, panic when something breaks right before a demo, petty rivalry between two components, Marie Kondo deletion joy, accidental brilliance, and glorious triumph!
   - Treat the repository as a LIVING WORLD (e.g. "Pixelville" is a real bustling city where traffic jams, shores shimmer, and vehicle headlights flicker!).
   - Give recurring characters distinct personalities and let them BANTER, tease, panic, and high-five across panels.
3. CONTINUITY & RUNNING JOKE:
   - Connect every panel to the previous panel so it reads like ONE gripping comic book, NOT isolated commit recaps!
   ${isFirstBatch ? '- Establish a hilarious RUNNING JOKE (e.g. an obsessed perfectionist, a suspicious coffee count, or a nervous sidekick) that can pay off later!' : '- Continue the Story So Far and weave in the established Running Joke!'}
   ${isLastBatch ? '- PAY OFF the running joke and land a memorable, punchy comic finale!' : ''}
4. LETTERING LENGTH LIMITS (CRITICAL — NEVER OVERFLOW BUBBLES!):
   - "narratorBox": 4 to 9 words MAX (<= 44 chars). Sharp, punchy, sarcastic narrator caption. NEVER repeat phrasing!
   - "dialogue": Array of 1 or 2 speech bubbles. Each "text" MUST be 4 to 12 words MAX — natural spoken comic banter! Use short character nicknames as "speaker" (e.g. "Sky", "Traffic", "Player", "Style").
   - "sfx": 1-2 bold comic sound-effect words (e.g. "KRA-POW!", "SHING!", "SNAP!", "CTRL+Z!", "NYOOM!", "TA-DA!").
   - "caption": 1 short, engaging plain-English story sentence (under 18 words, zero jargon).

========================================================
PART 2: VISUAL ART DIRECTOR CATALOG (VARIETY IS MANDATORY!)
========================================================
For EVERY panel, you MUST pick a visual "scene" object from these EXACT enums.
CRITICAL RULE: NEVER use the same "setting", "mood", or "camera" on two consecutive panels! Match the setting visually to what the commit is actually about!

- "setting" (16 illustrated worlds):
  * "rooftop_sunrise"  — golden sunrise over urban rooftops & water towers (great for beginnings/openings)
  * "midnight_desk"    — 3 AM developer room, glowing dual monitors & coffee (use MAX ONCE per 4 arcs!)
  * "neon_cyber_alley" — rainy magenta/cyan cyberpunk street with neon signs (UI/styling/dark mode/glow-ups)
  * "blueprint_lab"    — inventor workshop with blueprints, gears & hanging lamp (architecture/planning/design)
  * "server_bunker"    — industrial server room with blinking racks & catwalks (backend/APIs/chat/auth/sync)
  * "storm_cliff"      — dramatic cliffside with storm clouds & lightning (rewrites/big crises/drama)
  * "cosmic_space"     — starry space nebula with ringed planet & asteroids (cameras/god-view/dimensions/portals)
  * "pixel_arcade"     — retro synthwave pixel game world with floating ? blocks (game logic/NPCs/shifts/gameplay)
  * "harbor_ocean"     — coastal lighthouse, ocean waves & wooden pier (shores/water/reflections/navigation)
  * "forest_trail"     — sunbeams through stylized comic pine forest (trees/streets/nature/exploration)
  * "volcano_forge"    — molten lava forge & rising sparks (performance/engine/heavy building/forging)
  * "city_highway"     — sweeping highway with glowing headlight cones (traffic/vehicles/headlights/speed)
  * "launch_pad"       — rocket launch tower, spotlights & confetti (releases/big launches/finales)
  * "time_vortex"      — spinning clockwork rewind portal (reverts/undos/time travel)
  * "shattered_void"   — crimson disintegration void with flying debris (deletions/cleanups/retiring legacy)
  * "command_bridge"   — starship bridge with panoramic viewport & holo console (control panels/HUD/dashboards)

- "mood" (10 lighting palettes):
  "golden_hour", "midnight_neon", "crimson_alert", "electric_violet", "mint_fresh", "sunset_coral", "noir_ink", "acid_cyber", "ocean_breeze", "amber_workshop"

- "camera" (7 framings — mix closeups, splits & tilts!):
  "wide", "closeup", "split_vs", "dutch_tilt", "low_angle", "two_shot", "action_leap"

- "pose" & "pose2" (10 character poses):
  "heroic", "battle", "pointing", "running", "thinking", "victory", "shocked", "desk", "facepalm", "ghost"

- "prop" (10 focal props/creatures):
  "none", "bug_kaiju", "rocket", "car_headlights", "blueprint_holo", "giant_clock", "paint_splatter", "trophy_crown", "server_fire", "glitch_portal"

OUTPUT STRICTLY VALID JSON ONLY (no prose outside JSON).`;
}

export async function scriptComicWithAi(story, config) {
  const enhanced = structuredClone(story);
  const tone = config.tone || 'XKCD meets Into the Spider-Verse (hilarious, emotionally engaging, zero tech jargon)';

  // Build full chronological arc digests (including ALL commit subjects in each arc so the AI sees the entire history!)
  const commitsByChapter = new Map();
  for (const t of story.timeline || []) {
    const chNum = t.chapterNumber || 1;
    if (!commitsByChapter.has(chNum)) commitsByChapter.set(chNum, []);
    commitsByChapter.get(chNum).push(`${t.date}: ${t.subject}`);
  }

  // Chunk arcs into reliable batches of 3 arcs per AI call (prevents output truncation on free models!)
  const BATCH_SIZE = 3;
  const totalChapters = enhanced.chapters.length;
  let storySoFar = '';
  let runningJoke = '';
  let lastModelUsed = config.model || 'openrouter/free';

  for (let startIdx = 0; startIdx < totalChapters; startIdx += BATCH_SIZE) {
    const batchChapters = enhanced.chapters.slice(startIdx, startIdx + BATCH_SIZE);
    const isFirstBatch = startIdx === 0;
    const isLastBatch = startIdx + BATCH_SIZE >= totalChapters;

    const batchDigest = {
      repoName: story.meta.repoName,
      totalCommitsInFullRepo: story.meta.totalCommits,
      repoTagline: story.meta.tagline,
      authors: story.authors.slice(0, 5).map((a) => `${a.name} (${a.commits} commits)`),
      mainCast: story.characters.slice(0, 8).map((c) => ({
        path: c.path,
        name: c.basename,
        role: c.archetype,
        deleted: c.isDeleted,
      })),
      ...(storySoFar ? { storySoFar, runningJoke } : {}),
      arcsToScript: batchChapters.map((ch) => ({
        id: ch.id,
        arcNumber: ch.number,
        totalArcs: totalChapters,
        dates: `${ch.dateStart} to ${ch.dateEnd}`,
        allCommitsInThisArc: (commitsByChapter.get(ch.number) || []).slice(0, 28),
        panels: ch.panels.map((p) => ({
          id: p.id,
          date: p.date,
          hour: p.hour,
          author: p.author,
          commitMessage: p.rawMessage,
          added: p.added,
          deleted: p.deleted,
          files: (p.featuredFiles || []).map((fp) => fp.split(/[\\/]/).pop()),
        })),
      })),
    };

    const schemaHint = isFirstBatch
      ? `{
  "issueTitle": "Catchy Comic Title",
  "genre": "2-3 WORD FUN GENRE",
  "tagline": "One fun plain-English cover blurb",
  "runningJoke": "1 sentence describing the recurring comedy gag for this whole comic",
  "storySoFar": "2-sentence summary of what happened in these arcs for continuity",
  "chapters": [{ "id": "chapter-1", "title": "ARC I: ...", "subtitle": "..." }],
  "panels": [{
    "id": "panel-1-1",
    "narratorBox": "CRISP <= 44 CHAR CAPTION",
    "headline": "Short Title",
    "sfx": "SPARK!",
    "dialogue": [{ "speaker": "ShortName", "text": "Funny <= 12 word comic line!" }],
    "caption": "1 fun plain-English story sentence.",
    "scene": { "setting": "rooftop_sunrise", "mood": "golden_hour", "camera": "wide", "pose": "pointing", "pose2": "heroic", "prop": "none" }
  }],
  "characterBios": { "src/file.ts": "Witty 1-sentence bio" }
}`
      : `{
  "storySoFar": "Updated 2-sentence summary of the story through these arcs",
  "chapters": [{ "id": "chapter-4", "title": "ARC IV: ...", "subtitle": "..." }],
  "panels": [{
    "id": "panel-4-1",
    "narratorBox": "CRISP <= 44 CHAR CAPTION",
    "headline": "Short Title",
    "sfx": "KRA-POW!",
    "dialogue": [{ "speaker": "ShortName", "text": "Funny <= 12 word comic line!" }],
    "caption": "1 fun plain-English story sentence.",
    "scene": { "setting": "city_highway", "mood": "sunset_coral", "camera": "action_leap", "pose": "running", "pose2": "shocked", "prop": "car_headlights" }
  }]
}`;

    const sysPrompt = buildDirectorSystemPrompt(tone, isFirstBatch, isLastBatch);
    const userPrompt = `Script & visually direct Arcs ${startIdx + 1}–${Math.min(totalChapters, startIdx + BATCH_SIZE)} of ${totalChapters}.
Return ONLY valid JSON matching:\n${schemaHint}\n\nRepository Context:\n${JSON.stringify(batchDigest)}`;

    const { content, modelUsed } = await callChatCompletion(
      config,
      [
        { role: 'system', content: sysPrompt },
        { role: 'user', content: userPrompt },
      ],
      3400
    );
    lastModelUsed = modelUsed;

    const script = repairAndParseJson(content);

    if (isFirstBatch) {
      if (script.issueTitle) enhanced.meta.issueTitle = String(script.issueTitle).slice(0, 90);
      if (script.genre) enhanced.meta.genre = String(script.genre).toUpperCase().slice(0, 36);
      if (script.tagline) enhanced.meta.tagline = String(script.tagline).slice(0, 220);
      if (script.runningJoke) runningJoke = String(script.runningJoke).slice(0, 200);
      if (script.characterBios && typeof script.characterBios === 'object') {
        for (const c of enhanced.characters) {
          const b = script.characterBios[c.path] || script.characterBios[c.basename];
          if (b) c.bio = String(b).slice(0, 200);
        }
      }
    }
    if (script.storySoFar) storySoFar = String(script.storySoFar).slice(0, 360);

    const chMap = new Map((script.chapters || []).map((c) => [c.id, c]));
    const pnlMap = new Map((script.panels || []).map((p) => [p.id, p]));

    for (const ch of batchChapters) {
      const aiCh = chMap.get(ch.id);
      if (aiCh) {
        if (aiCh.title) ch.title = String(aiCh.title).slice(0, 80);
        if (aiCh.subtitle) ch.subtitle = String(aiCh.subtitle).slice(0, 140);
      }
      for (const p of ch.panels) {
        const aiP = pnlMap.get(p.id);
        if (!aiP) continue;
        if (aiP.narratorBox) p.narratorBox = String(aiP.narratorBox).slice(0, 72);
        if (aiP.headline) p.headline = String(aiP.headline).slice(0, 70);
        if (aiP.sfx) p.sfx = String(aiP.sfx).toUpperCase().slice(0, 14);
        if (aiP.caption) p.caption = String(aiP.caption).slice(0, 220);
        if (Array.isArray(aiP.dialogue) && aiP.dialogue.length > 0) {
          p.dialogue = aiP.dialogue
            .slice(0, 2)
            .map((d) => ({
              speaker: String(d.speaker || 'Hero').split(/[\\/]/).pop().replace(/\.[a-z0-9]{1,5}$/i, '').slice(0, 20),
              text: String(d.text || '').slice(0, 95),
            }))
            .filter((d) => d.text);
          if (p.dialogue[0]) p.speechBubble = p.dialogue[0].text;
        }
        if (aiP.scene && typeof aiP.scene === 'object') {
          p.scene = {
            setting: VALID_SETTINGS.has(aiP.scene.setting) ? aiP.scene.setting : p.scene?.setting,
            mood: VALID_MOODS.has(aiP.scene.mood) ? aiP.scene.mood : p.scene?.mood,
            camera: VALID_CAMERAS.has(aiP.scene.camera) ? aiP.scene.camera : p.scene?.camera,
            pose: VALID_POSES.has(aiP.scene.pose) ? aiP.scene.pose : p.scene?.pose,
            pose2: VALID_POSES.has(aiP.scene.pose2) ? aiP.scene.pose2 : p.scene?.pose2,
            prop: VALID_PROPS.has(aiP.scene.prop) ? aiP.scene.prop : (p.scene?.prop || 'none'),
          };
        }
      }
    }
  }

  enhanced.meta.aiScripted = true;
  enhanced.meta.aiModel = lastModelUsed;
  enhanced.meta.aiProvider = AI_PROVIDERS[config.provider]?.name || config.provider;
  return enhanced;
}
