// Free AI Comic Writer Adapter for RepoSaga
// Supports: OpenRouter (:free), Cloudflare Workers AI, Local Ollama, or Custom OpenAI-Compatible APIs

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
      '@cf/meta/llama-3.1-8b-instruct',
      '@cf/qwen/qwen2.5-coder-32b-instruct',
    ],
    requiresKey: true,
    requiresAccountId: true,
  },
  ollama: {
    name: 'Ollama (Local & Free)',
    defaultModel: 'llama3.2',
    defaultBaseUrl: 'http://127.0.0.1:11434/v1',
    suggestedModels: ['llama3.2', 'qwen2.5-coder:7b', 'mistral', 'gemma2'],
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

function resolveEndpoint(config) {
  const provider = config.provider || 'openrouter';
  const apiKey = (config.apiKey || '').trim();
  const model = (config.model || AI_PROVIDERS[provider]?.defaultModel || 'openrouter/free').trim();

  if (provider === 'openrouter') {
    const key = apiKey || process.env.OPENROUTER_API_KEY || '';
    if (!key) throw new Error('OpenRouter API key is required. Get a free key at openrouter.ai/keys.');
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
      throw new Error('Cloudflare Workers AI requires both your Account ID and API Token (10,000 free Neurons/day).');
    }
    return {
      url: `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/v1/chat/completions`,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      model,
    };
  }

  if (provider === 'ollama') {
    const base = (config.baseUrl || process.env.OLLAMA_URL || 'http://127.0.0.1:11434/v1').replace(/\/+$/, '');
    return {
      url: `${base}/chat/completions`,
      headers: {
        'Content-Type': 'application/json',
      },
      model,
    };
  }

  // Custom OpenAI-compatible
  const base = (config.baseUrl || '').trim().replace(/\/+$/, '');
  if (!base) throw new Error('Custom provider requires a Base URL (e.g. http://127.0.0.1:1234/v1).');
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  return {
    url: base.endsWith('/chat/completions') ? base : `${base}/chat/completions`,
    headers,
    model,
  };
}

function extractJsonObject(text) {
  const cleaned = String(text || '').trim();
  // Try fenced JSON block first
  const fence = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fence ? fence[1].trim() : cleaned;

  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('AI response did not contain a valid JSON object.');
  }
  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
}

async function callChatCompletion(config, messages, maxTokens = 6000) {
  const { url, headers, model } = resolveEndpoint(config);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 75000);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.82,
        max_tokens: maxTokens,
        messages,
      }),
    });

    const rawText = await res.text();
    if (!res.ok) {
      let detail = rawText.slice(0, 260);
      try {
        const parsedErr = JSON.parse(rawText);
        detail = parsedErr?.error?.message || parsedErr?.errors?.[0]?.message || detail;
      } catch {
        // keep raw snippet
      }
      throw new Error(`AI provider error (${res.status}): ${detail}`);
    }

    const data = JSON.parse(rawText);
    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('AI provider returned an empty response.');
    }
    return { content, modelUsed: data?.model || model };
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('AI request timed out after 55 seconds. Try a faster model or local Ollama.');
    }
    if (err.cause?.code === 'ECONNREFUSED') {
      throw new Error(`Could not connect to ${url}. If using Ollama, make sure "ollama serve" is running.`);
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export async function testAiConnection(config) {
  const { content, modelUsed } = await callChatCompletion(
    config,
    [
      { role: 'system', content: 'Reply in 6 words or fewer like a classic comic book narrator.' },
      { role: 'user', content: 'Confirm connection is live.' },
    ],
    60
  );
  return {
    ok: true,
    modelUsed,
    reply: content.trim().slice(0, 140),
  };
}

export async function scriptComicWithAi(story, config) {
  // Build compact repo digest so even free-tier models with 8k context handle it effortlessly
  const digest = {
    repoName: story.meta.repoName,
    stats: {
      commits: story.meta.totalCommits,
      authors: story.authors.slice(0, 5).map((a) => `${a.name} (${a.commits} commits, ${a.title})`),
      added: story.meta.totalAdded,
      deleted: story.meta.totalDeleted,
      dates: `${story.meta.dateStart} to ${story.meta.dateEnd}`,
    },
    characters: story.characters.slice(0, 8).map((c) => ({
      path: c.path,
      name: c.basename,
      role: c.archetype,
      commits: c.commits,
      fixes: c.fixCommits,
      deleted: c.isDeleted,
      traits: c.traits,
    })),
    chapters: story.chapters.map((ch) => ({
      id: ch.id,
      dates: `${ch.dateStart}..${ch.dateEnd}`,
      commits: ch.commitCount,
      panels: ch.panels.map((p) => ({
        id: p.id,
        type: p.type,
        date: p.date,
        hour: p.hour,
        author: p.author,
        commitMessage: p.rawMessage,
        added: p.added,
        deleted: p.deleted,
        files: p.featuredFiles.map((fp) => fp.split(/[\\/]/).pop()),
      })),
    })),
  };

  const tone = config.tone || 'XKCD meets Into the Spider-Verse (hilarious, relatable, punchy, zero corporate jargon)';

  const systemPrompt = `You are a comedy graphic-novel writer (XKCD × Spider-Verse × Arrested Development deadpan narrator) turning a software project's history into a genuinely FUNNY, human comic book that anyone—even a non-coder—will laugh at.
Style & Tone: ${tone}.

STRICT ANTI-SLOP RULES (DO NOT VIOLATE):
1. NEVER use boring tech/git clichés: FORBIDDEN words/phrases include "pushed to main", "refactored the codebase", "tectonic shift", "milestone", "enhanced functionality", "streamlined", "robust", "seamless", "leverages", "git commit", or raw file extensions (".tsx", ".js", ".py") inside dialogue!
2. NEVER copy-paste raw commit messages into speech bubbles! Translate what happened into HUMAN DRAMA & COMEDY (ambition, hubris, 2 AM caffeine delusion, sudden panic when something breaks, Marie Kondo mass deletions, smug victory).
3. Treat the repo as a living WORLD and the files as quirky CHARACTERS with short nicknames (e.g. "MapCanvas", "Player", "Gateway") who argue, joke, hype each other up, and panic together.
4. Build ONE continuous 3-Act story with escalating stakes and a running joke that pays off on the final panel!
5. Lettering limits (keep it crisp & readable!):
   - "narratorBox": 5-12 words MAX, witty sarcastic comic narrator caption (NEVER repeat the same phrasing across panels!).
   - "dialogue": 1 or 2 short speech bubbles (MAX 13 words each!) sounding like real witty comic characters talking.
   - "sfx": 1-2 punchy comic sound effect words (e.g. "KRA-POW!", "SNIP!", "YAWN!", "KABLAM!", "CTRL+Z!", "TA-DA!").
   - "caption": 1 short fun plain-English sentence (zero jargon!) connecting the beat to the story.

Return ONLY valid JSON matching this exact schema:
{
  "issueTitle": "Catchy Comic Book Cover Title",
  "genre": "2-3 WORD FUN GENRE",
  "tagline": "One playful comic blurb (zero tech jargon)",
  "chapters": [
    { "id": "chapter-1", "title": "ACT I: ...", "subtitle": "..." }
  ],
  "panels": [
    {
      "id": "panel-1-1",
      "narratorBox": "WITTY NARRATOR CAPTION...",
      "headline": "Fun Short Beat Title",
      "sfx": "SPARK!",
      "dialogue": [
        { "speaker": "ShortName", "text": "Funny spoken comic line!" },
        { "speaker": "OtherName", "text": "Witty reply!" }
      ],
      "caption": "One playful plain-English story sentence."
    }
  ],
  "characterBios": {
    "src/example.ts": "Funny 1-sentence personality bio for this character."
  }
}`;

  const { content, modelUsed } = await callChatCompletion(
    config,
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `Script the comic book for this repository:\n${JSON.stringify(digest)}` },
    ],
    6000
  );

  const script = extractJsonObject(content);

  // Merge AI script safely onto a cloned copy of the story
  const enhanced = structuredClone(story);
  if (script.issueTitle) enhanced.meta.issueTitle = String(script.issueTitle).slice(0, 90);
  if (script.genre) enhanced.meta.genre = String(script.genre).toUpperCase().slice(0, 36);
  if (script.tagline) enhanced.meta.tagline = String(script.tagline).slice(0, 220);
  enhanced.meta.aiScripted = true;
  enhanced.meta.aiModel = modelUsed;
  enhanced.meta.aiProvider = AI_PROVIDERS[config.provider]?.name || config.provider;

  const chMap = new Map((script.chapters || []).map((c) => [c.id, c]));
  const pnlMap = new Map((script.panels || []).map((p) => [p.id, p]));

  for (const ch of enhanced.chapters) {
    const aiCh = chMap.get(ch.id);
    if (aiCh) {
      if (aiCh.title) ch.title = String(aiCh.title).slice(0, 80);
      if (aiCh.subtitle) ch.subtitle = String(aiCh.subtitle).slice(0, 140);
    }
    for (const p of ch.panels) {
      const aiP = pnlMap.get(p.id);
      if (aiP) {
        if (aiP.narratorBox) p.narratorBox = String(aiP.narratorBox).slice(0, 110);
        if (aiP.headline) p.headline = String(aiP.headline).slice(0, 80);
        if (aiP.sfx) p.sfx = String(aiP.sfx).toUpperCase().slice(0, 16);
        if (aiP.caption) p.caption = String(aiP.caption).slice(0, 240);
        if (Array.isArray(aiP.dialogue) && aiP.dialogue.length > 0) {
          p.dialogue = aiP.dialogue.slice(0, 2).map((d) => ({
            speaker: String(d.speaker || p.speakerFile || 'hero').split(/[\\/]/).pop().slice(0, 28),
            text: String(d.text || '').slice(0, 110),
          })).filter((d) => d.text);
          if (p.dialogue[0]) p.speechBubble = p.dialogue[0].text;
        }
      }
    }
  }

  if (script.characterBios && typeof script.characterBios === 'object') {
    for (const c of enhanced.characters) {
      const aiBio = script.characterBios[c.path] || script.characterBios[c.basename];
      if (aiBio) c.bio = String(aiBio).slice(0, 200);
    }
  }

  return enhanced;
}
