// RepoSaga Controller — Works seamlessly on Local Node Server, GitHub Pages (Static), & Standalone HTML Exports

(function () {
  const AI_STORAGE_KEY = 'reposaga_ai_config_v1';

  let currentStory = null;
  let isLocalServer = false;
  let envKeys = { openrouter: false, cloudflare: false };
  let playTimer = null;
  let playIndex = -1;
  let flatPanels = [];

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showStatus(msg, variant = '') {
    const el = $('#statusBanner');
    if (!el) return;
    if (!msg) {
      el.className = 'status-banner';
      el.textContent = '';
      return;
    }
    el.className = `status-banner visible ${variant}`;
    el.textContent = msg;
  }

  function updateAiDot() {
    const dot = $('#aiDot');
    const saved = loadSavedAiConfig();
    const ready = Boolean(envKeys.openrouter || envKeys.cloudflare || saved.apiKey || saved.provider === 'ollama');
    if (dot) dot.classList.toggle('ready', ready);
    const badge = $('#envKeyBadge');
    if (badge) {
      badge.classList.toggle('visible', isLocalServer && envKeys.openrouter && $('#aiProviderSelect')?.value === 'openrouter');
    }
  }

  function renderStory(story) {
    stopPlayback();
    currentStory = story;
    flatPanels = [];

    const charMap = new Map();
    (story.characters || []).forEach((c) => charMap.set(c.path, c));

    // Minimal Issue Header
    $('#coverGenre').textContent = story.meta.genre || 'CODE CHRONICLE';
    const aiBadge = $('#aiScriptBadge');
    if (aiBadge) {
      aiBadge.style.display = story.meta.aiScripted ? 'inline-block' : 'none';
      if (story.meta.aiScripted) aiBadge.textContent = `✨ AI · ${story.meta.aiModel || story.meta.aiProvider || 'Scripted'}`;
    }
    $('#issueStatsLine').textContent =
      `${(story.meta.totalCommits || 0).toLocaleString()} commits · ${story.meta.totalAuthors || 1} author${story.meta.totalAuthors === 1 ? '' : 's'} · +${(story.meta.totalAdded || 0).toLocaleString()} / -${(story.meta.totalDeleted || 0).toLocaleString()} · ${story.meta.dateStart || ''} → ${story.meta.dateEnd || ''}`;
    $('#coverTitle').textContent = story.meta.issueTitle || story.meta.repoName || 'Untitled Repo';
    $('#coverTagline').textContent = story.meta.tagline || '';

    // Slim Timeline
    renderTimeline(story);

    // Clean Arc Jump Bar (for 4+ arcs)
    const arcNav = $('#arcNav');
    if (arcNav) {
      const chs = story.chapters || [];
      if (chs.length >= 4) {
        arcNav.style.display = 'flex';
        arcNav.innerHTML = chs
          .map((ch, i) => `<a class="arc-pill" href="#${esc(ch.id)}" title="${esc(ch.title)}">Arc ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][i] || i + 1}</a>`)
          .join('');
      } else {
        arcNav.style.display = 'none';
        arcNav.innerHTML = '';
      }
    }

    // Printed Comic Book Pages
    const chaptersEl = $('#chaptersContainer');
    chaptersEl.innerHTML = (story.chapters || [])
      .map((ch, idx) => {
        const pageNum = String(idx + 1).padStart(2, '0');
        const panelsHtml = (ch.panels || [])
          .map((p) => {
            flatPanels.push(p);
            const svg = window.ComicEngine.renderComicPanelArt(p, charMap);
            return `
              <article class="comic-panel ${p.layout === 'wide' ? 'wide' : ''}" id="${esc(p.id)}" data-panel-id="${esc(p.id)}">
                <div class="panel-art-wrap">${svg}</div>
                <div class="panel-strip">
                  <p class="panel-narration">${esc(p.caption)}</p>
                  <span class="panel-meta">
                    #${esc(p.commitHash)} · <span class="diff-add">+${(p.added || 0).toLocaleString()}</span> <span class="diff-del">-${(p.deleted || 0).toLocaleString()}</span>
                  </span>
                </div>
              </article>
            `;
          })
          .join('');

        const isLastPage = idx === (story.chapters || []).length - 1;
        return `
          <section class="comic-page" id="${esc(ch.id)}">
            <header class="page-header">
              <h2>${esc(ch.title)}</h2>
              <span class="page-folio">PAGE ${pageNum}</span>
            </header>
            <div class="comic-grid">${panelsHtml}</div>
            ${isLastPage ? `<div class="cliffhanger-stamp">TO BE CONTINUED... NEXT TIME SOMEBODY OPENS THE EDITOR AT 2 AM</div>` : ''}
          </section>
        `;
      })
      .join('');

    $$('.comic-panel').forEach((node) => {
      node.addEventListener('click', () => {
        const pid = node.getAttribute('data-panel-id');
        const panel = flatPanels.find((p) => p.id === pid);
        if (panel) openInspector(panel, charMap);
      });
    });

    // Cast & Duos
    $('#charactersGrid').innerHTML = (story.characters || [])
      .map((c) => {
        const traits = (c.traits || []).map((t) => `<span class="trait-badge">${esc(t)}</span>`).join('');
        return `
          <div class="char-card">
            <div class="char-card-top">
              ${window.ComicEngine.renderCharacterAvatar(c)}
              <div class="char-id">
                <div class="char-name" title="${esc(c.path)}">${esc(c.basename)}</div>
                <div class="char-role">${esc(c.archetype)}</div>
              </div>
            </div>
            <div class="char-body">
              <div class="traits-row">${traits}</div>
              <p class="char-bio">${esc(c.bio)}</p>
            </div>
          </div>
        `;
      })
      .join('');

    const duosEl = $('#duosGrid');
    if (story.duos && story.duos.length > 0) {
      duosEl.innerHTML = story.duos
        .map((d) => `
          <div class="duo-card">
            ${window.ComicEngine.renderDuoArt(d, charMap.get(d.fileA), charMap.get(d.fileB))}
            <div class="duo-info">
              <div class="duo-names">${esc(d.baseA)} ⚡ ${esc(d.baseB)}</div>
              <div class="duo-sub">${esc(d.label)} · ${d.coChanges} co-changes (${d.bondStrength}%)</div>
            </div>
          </div>
        `)
        .join('');
    } else {
      duosEl.innerHTML = `<p style="color:var(--muted);font-size:0.86rem;">No frequent co-change pairs found in this commit window.</p>`;
    }

    $('#authorsStrip').innerHTML = (story.authors || [])
      .map((a) => `<div class="author-pill"><strong>${esc(a.name)}</strong> · ${esc(a.title)} · ${a.commits} commits</div>`)
      .join('');

    // Raw Commit Log
    $('#rawLogBody').innerHTML = (story.timeline || [])
      .slice()
      .reverse()
      .map((t) => `
        <tr>
          <td style="font-family:var(--font-mono)">${esc(t.hash)}</td>
          <td style="font-family:var(--font-mono);white-space:nowrap">${esc(t.date)}</td>
          <td>${esc(t.author)}</td>
          <td>${esc(t.subject)}</td>
          <td style="font-family:var(--font-mono);white-space:nowrap"><span class="diff-add">+${t.added}</span> <span class="diff-del">-${t.deleted}</span></td>
        </tr>
      `)
      .join('');
  }

  function renderTimeline(story) {
    const barsEl = $('#timelineBars');
    const readout = $('#timelineReadout');
    const items = story.timeline || [];
    const maxChurn = Math.max(10, ...items.map((i) => i.churn || 1));

    barsEl.innerHTML = items
      .map((item, idx) => {
        const hPct = Math.max(20, Math.round((Math.sqrt(item.churn || 1) / Math.sqrt(maxChurn)) * 100));
        const cls = ['t-bar'];
        if (item.isFix) cls.push('fix');
        else if (item.isLateNight) cls.push('night');
        else if (item.isRelease) cls.push('release');
        else if (item.panelId) cls.push('has-panel');
        return `<div class="${cls.join(' ')}" style="height:${hPct}%" data-idx="${idx}" title="${esc(item.date)} — ${esc(item.subject)}"></div>`;
      })
      .join('');

    const showItem = (item) => {
      if (!item) return;
      readout.textContent = `#${item.hash} · ${item.date} · ${item.subject}`;
    };
    if (items[0]) showItem(items[0]);

    $$('.t-bar').forEach((bar) => {
      bar.addEventListener('mouseenter', () => showItem(items[Number(bar.getAttribute('data-idx'))]));
      bar.addEventListener('click', () => {
        const item = items[Number(bar.getAttribute('data-idx'))];
        showItem(item);
        $$('.t-bar').forEach((b) => b.classList.remove('active'));
        bar.classList.add('active');
        if (item.panelId) {
          switchTab('comic');
          focusPanel(item.panelId);
        }
      });
    });
  }

  function focusPanel(panelId) {
    $$('.comic-panel.spotlight').forEach((el) => el.classList.remove('spotlight'));
    const target = document.getElementById(panelId);
    if (!target) return;
    target.classList.add('spotlight');
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function stopPlayback() {
    if (playTimer) { clearInterval(playTimer); playTimer = null; }
    const btn = $('#playStoryBtn');
    if (btn) btn.textContent = '▶ Play';
  }

  function togglePlayback() {
    if (playTimer) { stopPlayback(); return; }
    if (!flatPanels.length) return;
    switchTab('comic');
    playIndex = 0;
    $('#playStoryBtn').textContent = '⏹ Stop';
    focusPanel(flatPanels[0].id);
    playTimer = setInterval(() => {
      playIndex += 1;
      if (playIndex >= flatPanels.length) { stopPlayback(); return; }
      focusPanel(flatPanels[playIndex].id);
    }, 3000);
  }

  function openInspector(panel, charMap) {
    $('#modalTitle').textContent = `${panel.badge} — ${panel.headline}`;
    const filesList = (panel.featuredFiles || []).map((fp) => `<li><code>${esc(fp)}</code></li>`).join('');
    $('#modalBody').innerHTML = `
      <div style="border:2.5px solid var(--ink);margin-bottom:14px;overflow:hidden;">
        ${window.ComicEngine.renderComicPanelArt({ ...panel, layout: 'wide' }, charMap)}
      </div>
      <p style="font-size:0.95rem;margin-top:0">${esc(panel.caption)}</p>
      <div style="background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:10px 12px;font-family:var(--font-mono);font-size:0.8rem;margin-bottom:10px;">
        <div><strong>Commit:</strong> ${esc(panel.commitHash)} · ${esc(panel.author)} · ${esc(panel.date)}</div>
        <div style="margin-top:4px;"><strong>Message:</strong> ${esc(panel.rawMessage)}</div>
        <div style="margin-top:4px;"><strong>Diff:</strong> <span class="diff-add">+${panel.added}</span> / <span class="diff-del">-${panel.deleted}</span> (${panel.filesChanged} file${panel.filesChanged === 1 ? '' : 's'})</div>
      </div>
      ${filesList ? `<div style="font-size:0.82rem;"><strong>Files:</strong><ul style="margin:4px 0 0;padding-left:18px">${filesList}</ul></div>` : ''}
    `;
    $('#inspectorModal').classList.add('open');
  }

  function switchTab(tabName) {
    $$('.tab-btn').forEach((b) => b.classList.toggle('active', b.getAttribute('data-tab') === tabName));
    $$('.view-section').forEach((s) => s.classList.toggle('active', s.getAttribute('data-view') === tabName));
  }

  // ======================================================
  // AI WRITER MODAL (works via local .env OR browser OpenRouter on GitHub Pages)
  // ======================================================
  const PROVIDER_UI = {
    openrouter: { defaultModel: 'openrouter/free', showAccount: false, showBaseUrl: false, showKey: true, keyHint: 'Free key at openrouter.ai/keys. Leave blank locally if set in .env.', modelHint: 'openrouter/free, meta-llama/llama-3.3-70b-instruct:free, qwen/qwen3-coder:free' },
    cloudflare: { defaultModel: '@cf/meta/llama-3.3-70b-instruct-fp8-fast', showAccount: true, showBaseUrl: false, showKey: true, keyHint: '10,000 free Neurons/day via local server mode.', modelHint: '@cf/meta/llama-3.3-70b-instruct-fp8-fast' },
    ollama: { defaultModel: 'llama3.2', defaultBaseUrl: 'http://127.0.0.1:11434/v1', showAccount: false, showBaseUrl: true, showKey: false, keyHint: '100% local, zero key required.', modelHint: 'llama3.2, qwen2.5-coder:7b, mistral' },
    custom: { defaultModel: 'local-model', defaultBaseUrl: 'http://127.0.0.1:1234/v1', showAccount: false, showBaseUrl: true, showKey: true, keyHint: 'Optional Bearer token.', modelHint: 'Model ID served by your endpoint' },
  };

  function loadSavedAiConfig() {
    try { return JSON.parse(localStorage.getItem(AI_STORAGE_KEY) || '{}'); } catch { return {}; }
  }

  function readAiFormConfig() {
    return {
      provider: $('#aiProviderSelect').value,
      accountId: $('#aiAccountIdInput').value.trim(),
      baseUrl: $('#aiBaseUrlInput').value.trim(),
      apiKey: $('#aiKeyInput').value.trim(),
      model: $('#aiModelInput').value.trim(),
      tone: $('#aiToneSelect').value,
    };
  }

  function saveAiConfig(cfg) {
    try { localStorage.setItem(AI_STORAGE_KEY, JSON.stringify(cfg)); } catch {}
    updateAiDot();
  }

  function syncAiProviderFields(resetDefaults = false) {
    const prov = $('#aiProviderSelect').value;
    const meta = PROVIDER_UI[prov] || PROVIDER_UI.openrouter;
    $('#aiAccountIdGroup').style.display = meta.showAccount ? 'block' : 'none';
    $('#aiBaseUrlGroup').style.display = meta.showBaseUrl ? 'block' : 'none';
    $('#aiKeyGroup').style.display = meta.showKey ? 'block' : 'none';
    $('#aiKeyHint').textContent = meta.keyHint;
    $('#aiModelHint').textContent = meta.modelHint;
    if (resetDefaults) {
      $('#aiModelInput').value = meta.defaultModel || '';
      if (meta.defaultBaseUrl) $('#aiBaseUrlInput').value = meta.defaultBaseUrl;
    }
    updateAiDot();
  }

  function setAiFeedback(msg, isErr = false) {
    const el = $('#aiFeedback');
    if (!msg) { el.className = 'ai-feedback'; el.textContent = ''; return; }
    el.className = `ai-feedback visible ${isErr ? 'err' : 'ok'}`;
    el.textContent = msg;
  }

  async function handleAiTest() {
    const cfg = readAiFormConfig();
    saveAiConfig(cfg);
    setAiFeedback('Testing connection...');
    $('#aiTestBtn').disabled = true;
    try {
      if (isLocalServer) {
        const res = await fetch('/api/ai/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cfg) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Connection failed');
        setAiFeedback(`✓ Connected (${data.modelUsed}): "${data.reply}"`, false);
      } else {
        const res = await window.GitHubComicBridge.callBrowserAi(cfg, [
          { role: 'system', content: 'Reply in 6 words like a comic narrator.' },
          { role: 'user', content: 'Confirm live.' },
        ], 60);
        setAiFeedback(`✓ Connected (${res.modelUsed}): "${res.content.trim()}"`, false);
      }
    } catch (err) {
      setAiFeedback(`✗ ${err.message}`, true);
    } finally {
      $('#aiTestBtn').disabled = false;
    }
  }

  async function handleAiRewrite() {
    if (!currentStory) return;
    const cfg = readAiFormConfig();
    saveAiConfig(cfg);
    setAiFeedback('✨ Scripting your comic from real commit history...');
    $('#aiRewriteBtn').disabled = true;
    try {
      let enhanced;
      if (isLocalServer) {
        const res = await fetch('/api/ai/rewrite', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ story: currentStory, config: cfg }) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'AI scripting failed');
        enhanced = data;
      } else {
        enhanced = await window.GitHubComicBridge.rewriteStoryInBrowser(currentStory, cfg);
      }
      renderStory(enhanced);
      $('#aiModal').classList.remove('open');
      showStatus(`✨ Comic scripted by ${enhanced.meta.aiModel || enhanced.meta.aiProvider}`, 'ok');
      setTimeout(() => showStatus(''), 4500);
    } catch (err) {
      setAiFeedback(`✗ ${err.message}`, true);
    } finally {
      $('#aiRewriteBtn').disabled = false;
    }
  }

  // Analyze either GitHub "owner/repo" OR local directory path
  async function analyzeRepoInput(rawInput) {
    const trimmed = (rawInput || '').trim();
    if (!trimmed) {
      showStatus('Enter a GitHub repo (e.g. vitejs/vite) or a local Git folder path.', 'err');
      return;
    }
    $('#generateBtn').disabled = true;
    showStatus(`Reading repository history for ${trimmed}...`);
    try {
      const ghRef = window.GitHubComicBridge.parseGitHubRef(trimmed);
      let story;
      if (ghRef) {
        story = await window.GitHubComicBridge.analyzeGitHubRepo(trimmed);
      } else if (isLocalServer) {
        const res = await fetch('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ repoPath: trimmed }) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Analysis failed');
        story = data;
      } else {
        throw new Error('On GitHub Pages, paste a public GitHub repo like "owner/repo" (or run RepoSaga locally for local folders).');
      }
      renderStory(story);
      showStatus('');
    } catch (err) {
      showStatus(err.message, 'err');
    } finally {
      $('#generateBtn').disabled = false;
    }
  }

  async function exportStandaloneHtml() {
    if (!currentStory) return;
    const slug = (currentStory.meta?.repoName || 'reposaga').replace(/[^a-z0-9-_]+/gi, '-').toLowerCase();
    try {
      let html;
      if (isLocalServer) {
        const res = await fetch('/api/export', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ story: currentStory }) });
        if (!res.ok) throw new Error('Export failed');
        html = await res.text();
      } else {
        // Static GitHub Pages export: snapshot current rendered comic cleanly!
        const [cssText, engineText, craftText, ghText, appText] = await Promise.all([
          fetch('./styles.css').then((r) => r.text()),
          fetch('./comic-engine.js').then((r) => r.text()),
          fetch('./story-craft.js').then((r) => r.text()),
          fetch('./github-analyzer.js').then((r) => r.text()),
          fetch('./app.js').then((r) => r.text()),
        ]);
        const safeStory = JSON.stringify(currentStory).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
        html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/><title>RepoSaga — ${esc(currentStory.meta.repoName)}</title><style>${cssText}</style></head><body>${document.body.innerHTML}<script>window.__REPOSAGA_EMBEDDED_STORY__=${safeStory};<\/script><script>${engineText}<\/script><script>${craftText}<\/script><script>${ghText}<\/script><script>${appText}<\/script></body></html>`;
      }
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `reposaga-${slug}.html`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showStatus(`Exported reposaga-${slug}.html`, 'ok');
      setTimeout(() => showStatus(''), 3500);
    } catch (err) {
      showStatus(err.message, 'err');
    }
  }

  async function init() {
    $$('.tab-btn').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab'))));
    $('#themeSelect')?.addEventListener('change', (e) => document.documentElement.setAttribute('data-theme', e.target.value));
    $('#playStoryBtn')?.addEventListener('click', togglePlayback);

    $('#modalCloseBtn')?.addEventListener('click', () => $('#inspectorModal').classList.remove('open'));
    $('#inspectorModal')?.addEventListener('click', (e) => { if (e.target.id === 'inspectorModal') $('#inspectorModal').classList.remove('open'); });

    // Embedded offline export mode
    if (window.__REPOSAGA_EMBEDDED_STORY__) {
      $('#repoForm')?.remove();
      $('#aiDrawerBtn')?.remove();
      $('#exportBtn')?.remove();
      renderStory(window.__REPOSAGA_EMBEDDED_STORY__);
      return;
    }

    // Load saved AI config
    const saved = loadSavedAiConfig();
    if (saved.provider) $('#aiProviderSelect').value = saved.provider;
    syncAiProviderFields(false);
    $('#aiAccountIdInput').value = saved.accountId || '';
    $('#aiBaseUrlInput').value = saved.baseUrl || PROVIDER_UI[$('#aiProviderSelect').value]?.defaultBaseUrl || '';
    $('#aiKeyInput').value = saved.apiKey || '';
    $('#aiModelInput').value = saved.model || PROVIDER_UI[$('#aiProviderSelect').value]?.defaultModel || 'openrouter/free';
    if (saved.tone) $('#aiToneSelect').value = saved.tone;

    $('#aiProviderSelect')?.addEventListener('change', () => syncAiProviderFields(true));
    $('#aiDrawerBtn')?.addEventListener('click', async () => {
      setAiFeedback('');
      if (isLocalServer) {
        try {
          const r = await fetch('/api/ai/providers');
          if (r.ok) {
            const info = await r.json();
            envKeys = info.envKeys || envKeys;
            if (info.defaultModel && !loadSavedAiConfig().model) $('#aiModelInput').value = info.defaultModel;
          }
        } catch {}
      }
      updateAiDot();
      $('#aiModal').classList.add('open');
    });
    $('#aiModalCloseBtn')?.addEventListener('click', () => $('#aiModal').classList.remove('open'));
    $('#aiModal')?.addEventListener('click', (e) => { if (e.target.id === 'aiModal') $('#aiModal').classList.remove('open'); });
    $('#aiTestBtn')?.addEventListener('click', handleAiTest);
    $('#aiRewriteBtn')?.addEventListener('click', handleAiRewrite);

    $('#repoForm')?.addEventListener('submit', (e) => { e.preventDefault(); analyzeRepoInput($('#repoPathInput').value); });
    $('#exportBtn')?.addEventListener('click', exportStandaloneHtml);
    $('#brandReset')?.addEventListener('click', (e) => {
      e.preventDefault();
      $('#repoPathInput').value = '';
      renderStory(window.GitHubComicBridge.getStaticDemoStory());
    });

    // Detect Local Node Server vs Static GitHub Pages
    try {
      const [initRes, provRes] = await Promise.all([fetch('/api/initial'), fetch('/api/ai/providers')]);
      if (initRes.ok && initRes.headers.get('content-type')?.includes('application/json')) {
        isLocalServer = true;
        if (provRes.ok) {
          const info = await provRes.json();
          envKeys = info.envKeys || envKeys;
        }
        updateAiDot();
        renderStory(await initRes.json());
        return;
      }
    } catch {
      // Static GitHub Pages mode
    }

    isLocalServer = false;
    updateAiDot();
    $('#repoPathInput').placeholder = 'Paste a public GitHub repo (e.g. vitejs/vite or Sumandebnath943/reposaga)';

    // Support ?repo=owner/repo query parameter on GitHub Pages!
    const urlRepo = new URLSearchParams(window.location.search).get('repo');
    if (urlRepo) {
      $('#repoPathInput').value = urlRepo;
      analyzeRepoInput(urlRepo);
    } else {
      renderStory(window.GitHubComicBridge.getStaticDemoStory());
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
