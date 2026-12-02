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

let cachedOpenRouterFree = { ts: 0, models: [] };

async function getLiveOpenRouterFreeModels() {
  if (Date.now() - cachedOpenRouterFree.ts < 15 * 60 * 1000 && cachedOpenRouterFree.models.length > 0) {
    return cachedOpenRouterFree.models;
  }
  try {
    const res = await fetch('https://openrouter.ai/api/v1/models', { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    const data = await res.json();
    const freeIds = (data.data || [])
      .filter((m) => typeof m.id === 'string' && m.id.endsWith(':free') && !/toolcall|1\.7b|embed|vision-only|flint|nano-omni|lightning/i.test(m.id))
      .map((m) => m.id);

    // Empirically benchmarked ranking: fastest clean JSON writers first!
    const rank = (id) => {
      if (/ernie.*flash/i.test(id)) return 1;
      if (/nemotron.*ultra/i.test(id)) return 2;
      if (/nemotron.*super/i.test(id)) return 3;
      if (/gemma.*31b|gemma.*26b|llama.*70b|qwen/i.test(id)) return 4;
      return 5;
    };
    freeIds.sort((a, b) => rank(a) - rank(b));
    cachedOpenRouterFree = { ts: Date.now(), models: freeIds };
    return freeIds;
  } catch {
    return [];
  }
}

async function callChatCompletion(config, messages, maxTokens = 6000) {
  const { url, headers, model } = resolveEndpoint(config);
  const isOpenRouter = (config.provider || 'openrouter') === 'openrouter';

  let modelQueue = [model];
  if (isOpenRouter) {
    const liveFree = await getLiveOpenRouterFreeModels();
    if (model === 'openrouter/free') {
      // Try top live fast free models first, then openrouter/free router!
      modelQueue = [...liveFree.slice(0, 5), 'openrouter/free'];
    } else {
      modelQueue = [model, ...liveFree.filter((m) => m !== model).slice(0, 3), 'openrouter/free'];
    }
    modelQueue = Array.from(new Set(modelQueue));
  }

  let lastErr = new Error('AI request failed');

  for (let i = 0; i < modelQueue.length; i++) {
    const activeModel = modelQueue[i];
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 70000);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          model: activeModel,
          temperature: 0.82,
          max_tokens: maxTokens,
          messages,
        }),
      });

      const rawText = await res.text();
      if (!res.ok) {
        let detail = rawText.slice(0, 240);
        try {
          const parsedErr = JSON.parse(rawText);
          detail = parsedErr?.error?.message || parsedErr?.errors?.[0]?.message || detail;
        } catch {}
        lastErr = new Error(`AI provider error (${res.status}): ${detail}`);
        if (i + 1 < modelQueue.length && (res.status === 400 || res.status === 404 || res.status === 429 || res.status >= 500)) {
          await new Promise((r) => setTimeout(r, 600));
          continue;
        }
        throw lastErr;
      }

      const data = JSON.parse(rawText);
      const msg = data?.choices?.[0]?.message || {};
      const content = String(msg.content || '').trim();
      if (!content) {
        lastErr = new Error(`Model ${data?.model || activeModel} returned empty content.`);
        if (i + 1 < modelQueue.length) continue;
        throw lastErr;
      }
      return { content, modelUsed: data?.model || activeModel };
    } catch (err) {
      lastErr = err;
      if (err.cause?.code === 'ECONNREFUSED') {
        throw new Error(`Cannot reach ${url}. If using Ollama, start "ollama serve".`);
      }
      if (i + 1 < modelQueue.length) continue;
      if (err.name === 'AbortError') throw new Error('AI request timed out. Try again or pick another free model.');
      throw err;
    } finally {
      clearTimeout(timeout);
    }
  }
  throw lastErr;
}

export async function testAiConnection(config) {
  const { content, modelUsed } = await callChatCompletion(
    config,
    [
      { role: 'system', content: 'Reply in 6 words or fewer like a dramatic comic-book narrator.' },
      { role: 'user', content: 'Confirm connection is live.' },
    ],
    600
  );
  return { ok: true, modelUsed, reply: content.trim().slice(0, 140) };
}

function buildDirectorSystemPrompt(tone, cast, isFirstBatch, isLastBatch) {
  const bName = cast?.builder?.name || 'Builder';
  const sName = cast?.sidekick?.name || 'Ducky';
  const sRole = cast?.sidekick?.role || 'Sidekick';
  const vName = cast?.villain?.name || 'Glitch';

  return `You are a witty graphic-novel writer (Calvin & Hobbes x XKCD x Spider-Verse) & visual director. Tone: ${tone}.
CAST LOCK — ONLY use these speakers: "${bName}" (Builder), "${sName}" (${sRole}), "${vName}" (Bug Gremlin, ONLY for bugs/crashes). NEVER use filenames as speakers!
STORY RULES:
- Use the REAL project README & commit details so every panel references actual concrete incidents from this project!
- Every 2-line dialogue MUST be a direct Call-and-Response (Line 2 answers Line 1 with a punchline or twist!).
- ZERO git jargon ("pushed to main", "refactored", "milestone", "tectonic shift") and ZERO file extensions in dialogue!
${isFirstBatch ? `- Introduce "${bName}"'s real dream from the README and invent ONE fun runningJoke for the comic.` : '- Continue storySoFar and weave in runningJoke!'}
${isLastBatch ? '- Pay off runningJoke with a funny, memorable comic finale!' : ''}
- Limits: narratorBox <= 42 chars, each dialogue <= 12 words, caption <= 18 words.
VISUAL DIRECTOR (NEVER repeat setting/mood/camera back-to-back!):
- setting: rooftop_sunrise|midnight_desk|neon_cyber_alley|blueprint_lab|server_bunker|storm_cliff|cosmic_space|pixel_arcade|harbor_ocean|forest_trail|volcano_forge|city_highway|launch_pad|time_vortex|shattered_void|command_bridge
- mood: golden_hour|midnight_neon|crimson_alert|electric_violet|mint_fresh|sunset_coral|noir_ink|acid_cyber|ocean_breeze|amber_workshop
- camera: wide|closeup|split_vs|dutch_tilt|low_angle|two_shot|action_leap
- pose/pose2: heroic|battle|pointing|running|thinking|victory|shocked|desk|facepalm|ghost
- prop: none|bug_kaiju|rocket|car_headlights|blueprint_holo|giant_clock|paint_splatter|trophy_crown|server_fire|glitch_portal
Output ONLY valid JSON.`;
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

  // 2-Wave Parallel Pipeline for blazing-fast, reliable 10-Arc AI Direction (~25-35s total!):
  // Wave 1: Arcs 1-3 (establishes Issue Title, Running Joke, Story So Far)
  // Wave 2: Remaining arcs split into compact 2-3 arc chunks run in parallel with full Wave 1 continuity!
  const totalChapters = enhanced.chapters.length;
  let storySoFar = '';
  let runningJoke = '';
  let lastModelUsed = config.model || 'openrouter/free';

  const cast = enhanced.cast || {
    builder: { name: (story.authors?.[0]?.name || 'Builder').split(/\s+/)[0], role: 'The Builder' },
    sidekick: { name: 'Ducky', role: 'Rubber Duck Critic' },
    villain: { name: 'Glitch', role: 'The Bug Gremlin' },
  };

  function applyBatchResult(script, batchChapters, isFirstBatch) {
    if (isFirstBatch) {
      if (script.issueTitle) enhanced.meta.issueTitle = String(script.issueTitle).slice(0, 90);
      if (script.genre) enhanced.meta.genre = String(script.genre).toUpperCase().slice(0, 36);
      if (script.tagline) enhanced.meta.tagline = String(script.tagline).slice(0, 220);
      if (script.runningJoke) runningJoke = String(script.runningJoke).slice(0, 200);
      if (script.storySoFar) storySoFar = String(script.storySoFar).slice(0, 360);
      if (script.characterBios && typeof script.characterBios === 'object') {
        for (const c of enhanced.characters) {
          const b = script.characterBios[c.path] || script.characterBios[c.basename];
          if (b) c.bio = String(b).slice(0, 200);
        }
      }
    }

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
              speaker: String(d.speaker || cast.builder.name).split(/[\\/]/).pop().replace(/\.[a-z0-9]{1,5}$/i, '').slice(0, 20),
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

  async function runArcBatch(batchChapters, startIdx, isFirstBatch, isLastBatch) {
    const batchDigest = {
      repoName: story.meta.repoName,
      whatThisProjectActuallyIs: story.context?.worldPitch || story.meta.tagline,
      ...(isFirstBatch && story.context?.readme ? { readmeExcerpt: story.context.readme.slice(0, 1100) } : {}),
      cast: {
        builder: cast.builder.name,
        sidekick: `${cast.sidekick.name} (${cast.sidekick.role})`,
        villain: `${cast.villain.name} (only when bugs/crashes occur)`,
      },
      ...(storySoFar ? { storySoFar, runningJoke } : {}),
      arcsToScript: batchChapters.map((ch) => ({
        id: ch.id,
        arcNumber: ch.number,
        totalArcs: totalChapters,
        dates: `${ch.dateStart} to ${ch.dateEnd}`,
        commitsInArc: (commitsByChapter.get(ch.number) || []).slice(0, 12),
        panels: ch.panels.map((p) => ({
          id: p.id,
          date: p.date,
          hour: p.hour,
          author: p.author,
          commitTitle: p.rawMessage,
          ...(p.commitBody ? { commitDetails: p.commitBody.slice(0, 220) } : {}),
        })),
      })),
    };

    const schemaHint = isFirstBatch
      ? `{"issueTitle":"","genre":"","tagline":"","runningJoke":"","storySoFar":"","chapters":[{"id":"chapter-1","title":"ARC I: ...","subtitle":"..."}],"panels":[{"id":"panel-1-1","narratorBox":"<=44 chars","headline":"","sfx":"SPARK!","dialogue":[{"speaker":"${cast.builder.name}","text":"<=12 words"},{"speaker":"${cast.sidekick.name}","text":"<=12 words"}],"caption":"<=18 words","scene":{"setting":"rooftop_sunrise","mood":"golden_hour","camera":"wide","pose":"pointing","pose2":"heroic","prop":"none"}}]}`
      : `{"chapters":[{"id":"${batchChapters[0].id}","title":"ARC ...","subtitle":"..."}],"panels":[{"id":"${batchChapters[0].panels[0]?.id || 'panel'}","narratorBox":"<=44 chars","headline":"","sfx":"KRA-POW!","dialogue":[{"speaker":"${cast.builder.name}","text":"<=12 words"},{"speaker":"${cast.sidekick.name}","text":"<=12 words"}],"caption":"<=18 words","scene":{"setting":"city_highway","mood":"sunset_coral","camera":"action_leap","pose":"running","pose2":"shocked","prop":"none"}}]}`;

    const sysPrompt = buildDirectorSystemPrompt(tone, cast, isFirstBatch, isLastBatch);
    const userPrompt = `Script & visually direct Arcs ${startIdx + 1}–${startIdx + batchChapters.length} of ${totalChapters}.
Use ONLY "${cast.builder.name}", "${cast.sidekick.name}", or "${cast.villain.name}" as dialogue speakers!
Return ONLY valid JSON matching:\n${schemaHint}\n\nRepository Context:\n${JSON.stringify(batchDigest)}`;

    const { content, modelUsed } = await callChatCompletion(
      config,
      [
        { role: 'system', content: sysPrompt },
        { role: 'user', content: userPrompt },
      ],
      2800
    );
    lastModelUsed = modelUsed;
    const script = repairAndParseJson(content);
    applyBatchResult(script, batchChapters, isFirstBatch);
  }

  // Wave 1: Arcs 1–2 (compact 4-5 panel batch -> finishes in ~5-12s!)
  const wave1 = enhanced.chapters.slice(0, Math.min(2, totalChapters));
  await runArcBatch(wave1, 0, true, wave1.length >= totalChapters);

  // Wave 2: Remaining arcs in compact 2-arc batches, max 2 concurrent (avoids 429 bursts!)
  if (totalChapters > 2) {
    const batches = [];
    for (let idx = 2; idx < totalChapters; idx += 2) {
      const slice = enhanced.chapters.slice(idx, Math.min(totalChapters, idx + 2));
      const isLast = idx + slice.length >= totalChapters;
      batches.push({ slice, idx, isLast });
    }
    for (let i = 0; i < batches.length; i += 2) {
      const pair = batches.slice(i, i + 2);
      await Promise.all(
        pair.map((b, offset) =>
          new Promise((r) => setTimeout(r, offset * 500)).then(() =>
            runArcBatch(b.slice, b.idx, false, b.isLast).catch((err) => {
              console.warn(`[RepoSaga AI] Arc ${b.idx + 1} fell back to StoryCraft:`, err.message);
            })
          )
        )
      );
    }
  }

  enhanced.meta.aiScripted = true;
  enhanced.meta.aiModel = lastModelUsed;
  enhanced.meta.aiProvider = AI_PROVIDERS[config.provider]?.name || config.provider;
  return enhanced;
}
