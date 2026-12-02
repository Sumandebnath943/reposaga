// RepoSaga v5 — Ensemble Comedy Showrunner & Wally Wood Visual Director
// Supports OpenRouter (:free live discovery), Cloudflare Workers AI, Local Ollama, Custom OpenAI-Compatible.
// Scripts one 5-panel comedic arc page at a time (~5–12s) with zero timeouts and bulletproof JSON repair.

export const AI_PROVIDERS = {
  openrouter: {
    name: 'OpenRouter (:free)',
    defaultModel: 'openrouter/free',
    suggestedModels: ['openrouter/free'],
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

const VALID_SILHOUETTES = new Set([
  'hoodie_dev', 'suit_exec', 'lab_coat', 'detective_trench', 'floating_bot',
  'cube_machine', 'spiky_gremlin', 'ghost_wisp', 'orb_brain', 'shield_knight',
  'document_scroll', 'coin_vault', 'vehicle_box', 'hydra_beast',
]);
const VALID_HEADGEAR = new Set([
  'none', 'glasses', 'crown', 'wizard_hat', 'detective_fedora', 'hard_hat',
  'antenna', 'headphones', 'horns', 'halo', 'chef_toque', 'beanie',
]);
const VALID_PROPS = new Set([
  'none', 'coffee', 'wrench', 'fire', 'warning_sign', 'lightning',
  'magnifying_glass', 'megaphone', 'money_bag', 'clipboard', 'clock', 'whistle',
]);

const VALID_COMPOSITIONS = new Set([
  'establishing_wide', 'extreme_closeup_eyes', 'breaking_news_tv', 'object_spotlight',
  'action_chase', 'silhouette_dramatic', 'reflection_mirror', 'over_shoulder',
  'deadpan_beat', 'vs_clash', 'crowd_chaos', 'two_shot_banter',
]);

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

const VALID_EMOTIONS = new Set([
  'confident', 'shocked', 'fierce', 'tired', 'smug', 'panicked', 'deadpan', 'celebrating',
]);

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
    if (!accountId || !token) throw new Error('Cloudflare Workers AI requires Account ID and API Token.');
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

export function repairAndParseJson(raw) {
  let text = String(raw || '').trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();
  else text = text.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();

  const start = text.indexOf('{');
  if (start === -1) throw new Error('Model returned no JSON object.');
  text = text.slice(start);

  try {
    return JSON.parse(text);
  } catch {
    const noTrailing = text.replace(/,\s*([}\]])/g, '$1');
    try {
      return JSON.parse(noTrailing);
    } catch {
      let repaired = noTrailing;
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
        else if (ch === '}' || ch === ']') lastSafePos = i;
        else if (ch === ',') lastSafePos = i - 1;
      }

      if (inStr) repaired = repaired.slice(0, lastSafePos + 1);
      repaired = repaired.replace(/[,:\s]+$/, '');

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

async function callChatCompletion(config, messages, maxTokens = 3200) {
  const { url, headers, model } = resolveEndpoint(config);
  const isOpenRouter = (config.provider || 'openrouter') === 'openrouter';

  let modelQueue = [model];
  if (isOpenRouter) {
    const liveFree = await getLiveOpenRouterFreeModels();
    if (model === 'openrouter/free') {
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
    const timeout = setTimeout(() => controller.abort(), 55000);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          model: activeModel,
          temperature: 0.88,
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
          await new Promise((r) => setTimeout(r, 500));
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
      { role: 'system', content: 'Reply in 6 words or fewer like a hilarious comic narrator.' },
      { role: 'user', content: 'Confirm connection is live.' },
    ],
    600
  );
  return { ok: true, modelUsed, reply: content.trim().slice(0, 140) };
}

function sanitizeCustomSpec(raw, fallbackSpec) {
  if (!raw || typeof raw !== 'object') return fallbackSpec || null;
  const base = fallbackSpec || {};
  return {
    id: String(raw.id || base.id || raw.name || 'char').slice(0, 20),
    name: String(raw.name || base.name || 'Character').slice(0, 20),
    silhouette: VALID_SILHOUETTES.has(raw.silhouette) ? raw.silhouette : (base.silhouette || 'orb_brain'),
    headgear: VALID_HEADGEAR.has(raw.headgear) ? raw.headgear : (base.headgear || 'none'),
    prop: VALID_PROPS.has(raw.prop) ? raw.prop : (base.prop || 'none'),
    badge: String(raw.badge ?? base.badge ?? '').slice(0, 6),
    color: /^#[0-9a-f]{3,6}$/i.test(raw.color || '') ? raw.color : (base.color || '#2563EB'),
    accent: /^#[0-9a-f]{3,6}$/i.test(raw.accent || '') ? raw.accent : (base.accent || '#FFD166'),
    skin: base.skin || '#E0AC69',
  };
}

function buildV6ShowrunnerPrompt(tone, cast, arcIndex, totalArcs) {
  const genre = cast?.domain?.genreLabel || 'ENSEMBLE COMEDY';
  const voice = cast?.domain?.comedyVoice || 'mockumentary';
  const castRoster = [cast?.builder, cast?.sidekick, ...(cast?.ensembleCards || []), cast?.villain]
    .filter(Boolean)
    .map((c) => `"${c.name}" (${c.role}, silhouette:${c.silhouette})`)
    .join(', ');
  const isFirst = arcIndex === 0;
  const isLast = arcIndex === totalArcs - 1;

  return `You are a HILARIOUS graphic-novel comedy showrunner (${genre} / ${voice} style — Calvin & Hobbes x Scott Pilgrim x XKCD x The Office) & Wally Wood visual director. Tone: ${tone}.
REPO-SPECIFIC ENSEMBLE RULES:
1. NEVER invent unrelated characters (no random cars or villagers unless THIS repo actually has them!).
   Use THIS repo's cast: ${castRoster} — OR invent bespoke characters born strictly from THIS repo's commits via "actor1Spec"/"actor2Spec" ({name, silhouette, headgear, prop, badge, color})!
   - silhouettes: hoodie_dev|suit_exec|lab_coat|detective_trench|floating_bot|cube_machine|spiky_gremlin|ghost_wisp|orb_brain|shield_knight|document_scroll|coin_vault|vehicle_box|hydra_beast
   - headgear: none|glasses|crown|wizard_hat|detective_fedora|hard_hat|antenna|headphones|horns|halo|chef_toque|beanie
   - props: none|coffee|wrench|fire|warning_sign|lightning|magnifying_glass|megaphone|money_bag|clipboard|clock|whistle
2. EVEN IF THE REPO IS DEAD SERIOUS, make the real commit incidents UTTERLY HILARIOUS in "${voice}" comedy style!
3. Tell ONE connected comedic episode across the page's panels (Setup -> Escalation -> Visual Gag / Breaking News -> Reaction -> Punchline). ZERO changelog recaps, ZERO git jargon ("pushed to main", "refactored", filenames).
4. VARIED WALLY WOOD COMPOSITIONS — NEVER repeat back-to-back:
   establishing_wide|extreme_closeup_eyes|breaking_news_tv|object_spotlight|action_chase|silhouette_dramatic|reflection_mirror|over_shoulder|deadpan_beat|vs_clash|crowd_chaos|two_shot_banter
   - settings: rooftop_sunrise|midnight_desk|neon_cyber_alley|blueprint_lab|server_bunker|storm_cliff|cosmic_space|pixel_arcade|harbor_ocean|forest_trail|volcano_forge|city_highway|launch_pad|time_vortex|shattered_void|command_bridge
   - moods: golden_hour|midnight_neon|crimson_alert|electric_violet|mint_fresh|sunset_coral|noir_ink|acid_cyber|ocean_breeze|amber_workshop
   - emotions: confident|shocked|fierce|tired|smug|panicked|deadpan|celebrating
5. Limits: narratorBox <= 42 chars, each dialogue <= 13 words (max 2 lines; 1 line for deadpan_beat/extreme_closeup_eyes/breaking_news_tv/object_spotlight/inset), caption <= 16 words. Use friendly character names in "speaker" (NEVER snake_case IDs!).
${isFirst ? 'Invent a hilarious repo-specific issueTitle, genre, tagline, and ONE runningJoke.' : 'Continue storySoFar and weave in runningJoke!'}
${isLast ? 'Pay off runningJoke with an unforgettable comedic finale!' : ''}
Output ONLY valid JSON.`;
}

export async function scriptSingleArcWithAi(story, arcIndex, config = {}, continuity = {}) {
  const ch = story?.chapters?.[arcIndex];
  if (!ch) throw new Error(`Arc index ${arcIndex} not found.`);

  const total = story.chapters.length;
  const isFirst = arcIndex === 0;
  const cast = story.cast || {
    builder: { name: (story.authors?.[0]?.name || 'Builder').split(/\s+/)[0], actorType: 'builder' },
    sidekick: { name: 'Ducky', actorType: 'duck' },
  };
  const tone = config.tone || 'Hilarious ensemble comedy (Calvin & Hobbes x Scott Pilgrim x XKCD)';

  const arcCommits = (story.timeline || [])
    .filter((t) => (t.chapterNumber || 1) === ch.number)
    .slice(0, 28)
    .map((t) => `${t.date}: ${t.subject}`);

  const digest = {
    repoName: story.meta?.repoName,
    whatThisProjectIs: story.context?.worldPitch || story.meta?.tagline,
    ...(isFirst && story.context?.readme ? { readmeExcerpt: story.context.readme.slice(0, 1000) } : {}),
    ...(continuity?.storySoFar ? { storySoFar: continuity.storySoFar, runningJoke: continuity.runningJoke } : {}),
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
    ? '{"issueTitle":"","genre":"","tagline":"","runningJoke":"","storySoFar":"","chapter":{"title":"","subtitle":""},"panels":[{"id":"","narratorBox":"","headline":"","newsHeadline":"","sfx":"","dialogue":[{"speaker":"","text":""}],"caption":"","scene":{"composition":"","setting":"","mood":"","actor1":"","actor2":"","actor1Spec":{"name":"","silhouette":"","headgear":"","prop":"","badge":"","color":""},"actor2Spec":null,"emotion":"","emotion2":""}}]}'
    : '{"storySoFar":"","chapter":{"title":"","subtitle":""},"panels":[{"id":"","narratorBox":"","headline":"","newsHeadline":"","sfx":"","dialogue":[{"speaker":"","text":""}],"caption":"","scene":{"composition":"","setting":"","mood":"","actor1":"","actor2":"","actor1Spec":{"name":"","silhouette":"","headgear":"","prop":"","badge":"","color":""},"actor2Spec":null,"emotion":"","emotion2":""}}]}';

  const { content, modelUsed } = await callChatCompletion(
    config,
    [
      { role: 'system', content: buildV6ShowrunnerPrompt(tone, cast, arcIndex, total) },
      { role: 'user', content: `Write Arc ${ch.number}/${total} (${ch.panels.length} panels). Return ONLY valid JSON matching ${schema}\nData:\n${JSON.stringify(digest)}` },
    ],
    3200
  );

  const script = repairAndParseJson(content);
  const updatedChapter = structuredClone(ch);
  if (script.chapter?.title) updatedChapter.title = String(script.chapter.title).slice(0, 82);
  if (script.chapter?.subtitle) updatedChapter.subtitle = String(script.chapter.subtitle).slice(0, 140);

  const pnlMap = new Map((script.panels || []).map((p) => [p.id, p]));
  const usedComps = new Set();

  updatedChapter.panels.forEach((p, idx) => {
    const aiP = pnlMap.get(p.id) || (script.panels || [])[idx];
    if (!aiP) return;
    if (aiP.narratorBox) p.narratorBox = String(aiP.narratorBox).slice(0, 72);
    if (aiP.headline) p.headline = String(aiP.headline).slice(0, 72);
    if (aiP.newsHeadline) p.newsHeadline = String(aiP.newsHeadline).slice(0, 86);
    if (aiP.sfx) p.sfx = String(aiP.sfx).toUpperCase().slice(0, 14);
    if (aiP.caption) p.caption = String(aiP.caption).slice(0, 220);

    if (Array.isArray(aiP.dialogue) && aiP.dialogue.length > 0) {
      p.dialogue = aiP.dialogue
        .slice(0, 2)
        .map((d) => ({
          speaker: String(d.speaker || cast.builder.name).split(/[\\/]/).pop().replace(/\.[a-z0-9]{1,5}$/i, '').replace(/_/g, ' ').slice(0, 22),
          text: String(d.text || '').slice(0, 110),
        }))
        .filter((d) => d.text);
      if (p.dialogue[0]) p.speechBubble = p.dialogue[0].text;
    }

    if (aiP.scene && typeof aiP.scene === 'object') {
      let comp = VALID_COMPOSITIONS.has(aiP.scene.composition) ? aiP.scene.composition : p.scene?.composition;
      if (usedComps.has(comp) && p.scene?.composition && !usedComps.has(p.scene.composition)) {
        comp = p.scene.composition;
      }
      usedComps.add(comp);

      p.scene = {
        composition: comp,
        setting: VALID_SETTINGS.has(aiP.scene.setting) ? aiP.scene.setting : p.scene?.setting,
        mood: VALID_MOODS.has(aiP.scene.mood) ? aiP.scene.mood : p.scene?.mood,
        actor1: aiP.scene.actor1 || p.scene?.actor1,
        actor1Spec: aiP.scene.actor1Spec ? sanitizeCustomSpec(aiP.scene.actor1Spec, p.scene?.actor1Spec) : p.scene?.actor1Spec,
        actor2: aiP.scene.actor2 ?? (p.dialogue.length >= 2 ? p.scene?.actor2 : null),
        actor2Spec: aiP.scene.actor2Spec ? sanitizeCustomSpec(aiP.scene.actor2Spec, p.scene?.actor2Spec) : (p.dialogue.length >= 2 ? p.scene?.actor2Spec : null),
        emotion: VALID_EMOTIONS.has(aiP.scene.emotion) ? aiP.scene.emotion : (p.scene?.emotion || 'confident'),
        emotion2: VALID_EMOTIONS.has(aiP.scene.emotion2) ? aiP.scene.emotion2 : (p.scene?.emotion2 || 'smug'),
      };
    }
  });

  updatedChapter.aiDirected = true;

  return {
    chapter: updatedChapter,
    metaPatch: isFirst
      ? {
          issueTitle: script.issueTitle ? String(script.issueTitle).slice(0, 90) : undefined,
          genre: script.genre ? String(script.genre).toUpperCase().slice(0, 36) : undefined,
          tagline: script.tagline ? String(script.tagline).slice(0, 220) : undefined,
        }
      : null,
    continuity: {
      storySoFar: script.storySoFar ? String(script.storySoFar).slice(0, 340) : continuity?.storySoFar || '',
      runningJoke: script.runningJoke ? String(script.runningJoke).slice(0, 180) : continuity?.runningJoke || '',
    },
    modelUsed,
  };
}

export async function scriptComicWithAi(story, config = {}) {
  const enhanced = structuredClone(story);
  let continuity = { storySoFar: '', runningJoke: '' };
  let lastModelUsed = config.model || 'openrouter/free';

  for (let i = 0; i < enhanced.chapters.length; i++) {
    const res = await scriptSingleArcWithAi(enhanced, i, config, continuity);
    enhanced.chapters[i] = res.chapter;
    if (res.metaPatch) {
      if (res.metaPatch.issueTitle) enhanced.meta.issueTitle = res.metaPatch.issueTitle;
      if (res.metaPatch.genre) enhanced.meta.genre = res.metaPatch.genre;
      if (res.metaPatch.tagline) enhanced.meta.tagline = res.metaPatch.tagline;
    }
    continuity = res.continuity;
    lastModelUsed = res.modelUsed;
  }

  enhanced.meta.aiScripted = true;
  enhanced.meta.aiProvider = AI_PROVIDERS[config.provider || 'openrouter']?.name || config.provider || 'AI';
  enhanced.meta.aiModel = lastModelUsed;
  return enhanced;
}
