// RepoSaga v2 Frontend Controller (Printed Comic Pages + Free AI Comic Writer)

(function () {
  const AI_STORAGE_KEY = 'reposaga_ai_config_v1';

  let currentStory = null;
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

  function renderStory(story) {
    stopPlayback();
    currentStory = story;
    flatPanels = [];

    const charMap = new Map();
    (story.characters || []).forEach((c) => charMap.set(c.path, c));

    // AI Status Pill
    const pill = $('#aiStatusPill');
    if (pill) {
      if (story.meta?.aiScripted) {
        pill.textContent = `✨ AI SCRIPTED (${story.meta.aiProvider || 'AI'})`;
        pill.className = 'ai-status-pill live';
      } else {
        pill.textContent = 'OFFLINE ENGINE';
        pill.className = 'ai-status-pill';
      }
    }

    // 1. Printed Comic Cover
    $('#coverIssueNum').textContent = `#${story.meta.issueNumber || 1}`;
    $('#coverGenre').textContent = story.meta.genre || 'CODE CHRONICLE';
    $('#coverDates').textContent = `${story.meta.dateStart || ''} → ${story.meta.dateEnd || ''}`;
    $('#coverTitle').textContent = story.meta.issueTitle || story.meta.repoName || 'Untitled Repo';
    $('#coverTagline').textContent = story.meta.tagline || '';

    $('#statCommits').textContent = (story.meta.totalCommits || 0).toLocaleString();
    $('#statAuthors').textContent = (story.meta.totalAuthors || 0).toLocaleString();
    $('#statAdded').textContent = `+${(story.meta.totalAdded || 0).toLocaleString()}`;
    $('#statDeleted').textContent = `-${(story.meta.totalDeleted || 0).toLocaleString()}`;

    $('#coverArtFrame').innerHTML = window.ComicEngine.renderCoverTeamArt(story.characters || []);

    const pathInput = $('#repoPathInput');
    if (pathInput && !story.meta.isDemo) {
      pathInput.value = story.meta.repoPath || '';
    }

    // 2. Interactive Drama Timeline
    renderTimeline(story);

    // 3. Printed Comic Book Pages (one printed page per Act/Chapter!)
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
                  <div class="panel-meta">
                    <span>#${esc(p.commitHash)} • ${esc(p.author)} • ${esc(p.date)}</span>
                    <span>
                      <span class="diff-add">+${(p.added || 0).toLocaleString()}</span> /
                      <span class="diff-del">-${(p.deleted || 0).toLocaleString()}</span>
                    </span>
                  </div>
                </div>
              </article>
            `;
          })
          .join('');

        return `
          <section class="comic-page" id="${esc(ch.id)}">
            <header class="page-header">
              <div>
                <h2>${esc(ch.title)}</h2>
                <p class="page-subtitle">${esc(ch.subtitle)}</p>
              </div>
              <span class="page-folio">PAGE ${pageNum} • ${ch.commitCount} COMMITS</span>
            </header>
            <div class="comic-grid">${panelsHtml}</div>
            <footer class="page-footer-bar">
              <span>${esc(story.meta.repoName)} — ${esc(ch.dateStart)} to ${esc(ch.dateEnd)}</span>
              <span>+${(ch.added || 0).toLocaleString()} / -${(ch.deleted || 0).toLocaleString()} LINES</span>
            </footer>
          </section>
        `;
      })
      .join('');

    // Panel Inspector click handlers
    $$('.comic-panel').forEach((node) => {
      node.addEventListener('click', () => {
        const pid = node.getAttribute('data-panel-id');
        const panel = flatPanels.find((p) => p.id === pid);
        if (panel) openInspector(panel, charMap);
      });
    });

    // 4. Cast of Characters & Duos
    const charsEl = $('#charactersGrid');
    charsEl.innerHTML = (story.characters || [])
      .map((c) => {
        const maxAct = Math.max(1, ...(c.chapterActivity || [1]));
        const spark = (c.chapterActivity || [1])
          .map((v, idx) => {
            const pct = Math.max(15, Math.round((v / maxAct) * 100));
            return `<div class="spark-col" style="height:${pct}%" title="Act ${idx + 1}: ${v} commits"></div>`;
          })
          .join('');
        const traits = (c.traits || [])
          .map((t) => {
            const cls = t === 'BATTLE-SCARRED' ? 'danger' : t === 'FALLEN HERO' ? 'ghost' : '';
            return `<span class="trait-badge ${cls}">${esc(t)}</span>`;
          })
          .join('');

        return `
          <div class="char-card">
            <div class="char-card-top">
              ${window.ComicEngine.renderCharacterAvatar(c)}
              <div class="char-id">
                <div class="char-name">${esc(c.basename)}</div>
                <div class="char-role">${esc(c.archetype)}</div>
                <div class="char-path" title="${esc(c.path)}">${esc(c.path)}</div>
              </div>
            </div>
            <div class="char-body">
              <div class="traits-row">${traits}</div>
              <p class="char-bio">${esc(c.bio)}</p>
              <div class="sparkline">${spark}</div>
            </div>
          </div>
        `;
      })
      .join('');

    const duosEl = $('#duosGrid');
    if (story.duos && story.duos.length > 0) {
      duosEl.innerHTML = story.duos
        .map((d) => {
          const svg = window.ComicEngine.renderDuoArt(d, charMap.get(d.fileA), charMap.get(d.fileB));
          return `
            <div class="duo-card">
              ${svg}
              <div class="duo-info">
                <div class="duo-names">${esc(d.baseA)} ⚡ ${esc(d.baseB)}</div>
                <div class="duo-sub"><strong>${esc(d.label)}</strong> — Changed together ${d.coChanges} times (${d.bondStrength}% bond)</div>
              </div>
            </div>
          `;
        })
        .join('');
    } else {
      duosEl.innerHTML = `<p style="color:var(--muted)">Not enough co-change commits yet to form inseparable file duos.</p>`;
    }

    const authorsEl = $('#authorsStrip');
    authorsEl.innerHTML = (story.authors || [])
      .map(
        (a) => `
          <div class="author-pill">
            <strong>${esc(a.name)}</strong> <span class="trait-badge">${esc(a.title)}</span><br/>
            <span style="font-family:var(--font-mono);font-size:0.76rem;color:var(--muted)">
              ${a.commits} commits • +${a.added.toLocaleString()} / -${a.deleted.toLocaleString()}
            </span>
          </div>
        `
      )
      .join('');

    // 5. Raw Timeline Log
    const logBody = $('#rawLogBody');
    logBody.innerHTML = (story.timeline || [])
      .slice()
      .reverse()
      .map(
        (t) => `
          <tr>
            <td style="font-family:var(--font-mono)">${esc(t.hash)}</td>
            <td style="font-family:var(--font-mono);white-space:nowrap">${esc(t.date)}</td>
            <td>${esc(t.author)}</td>
            <td>${esc(t.subject)} ${t.panelId ? '<span class="trait-badge">COMIC BEAT</span>' : ''}</td>
            <td style="font-family:var(--font-mono);white-space:nowrap">
              <span class="diff-add">+${t.added}</span> / <span class="diff-del">-${t.deleted}</span>
            </td>
          </tr>
        `
      )
      .join('');
  }

  function renderTimeline(story) {
    const barsEl = $('#timelineBars');
    const readout = $('#timelineReadout');
    const items = story.timeline || [];
    const maxChurn = Math.max(10, ...items.map((i) => i.churn || 1));

    barsEl.innerHTML = items
      .map((item, idx) => {
        const hPct = Math.max(16, Math.round((Math.sqrt(item.churn || 1) / Math.sqrt(maxChurn)) * 100));
        const classes = ['t-bar'];
        if (item.isFix) classes.push('fix');
        if (item.isLateNight) classes.push('night');
        if (item.isRelease) classes.push('release');
        if (item.panelId) classes.push('has-panel');
        return `<div class="${classes.join(' ')}" style="height:${hPct}%" data-idx="${idx}" title="${esc(item.date)} — ${esc(item.subject)}"></div>`;
      })
      .join('');

    const updateReadout = (item) => {
      if (!item) return;
      readout.innerHTML = `
        <span><strong>#${esc(item.hash)}</strong> (${esc(item.date)}) — ${esc(item.subject)}</span>
        <span>${esc(item.author)} • <span class="diff-add">+${item.added}</span> / <span class="diff-del">-${item.deleted}</span></span>
      `;
    };

    if (items.length > 0) updateReadout(items[0]);

    $$('.t-bar').forEach((bar) => {
      bar.addEventListener('mouseenter', () => updateReadout(items[Number(bar.getAttribute('data-idx'))]));
      bar.addEventListener('click', () => {
        const item = items[Number(bar.getAttribute('data-idx'))];
        updateReadout(item);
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
    if (playTimer) {
      clearInterval(playTimer);
      playTimer = null;
    }
    const btn = $('#playStoryBtn');
    if (btn) btn.textContent = '▶ Auto-Play Saga';
  }

  function togglePlayback() {
    if (playTimer) {
      stopPlayback();
      return;
    }
    if (!flatPanels.length) return;
    switchTab('comic');
    playIndex = 0;
    $('#playStoryBtn').textContent = '⏹ Stop Playback';
    focusPanel(flatPanels[0].id);

    playTimer = setInterval(() => {
      playIndex += 1;
      if (playIndex >= flatPanels.length) {
        stopPlayback();
        return;
      }
      focusPanel(flatPanels[playIndex].id);
    }, 3000);
  }

  function openInspector(panel, charMap) {
    $('#modalTitle').textContent = `${panel.badge} — ${panel.headline}`;
    const filesList = (panel.featuredFiles || []).map((fp) => `<li><code>${esc(fp)}</code></li>`).join('');
    $('#modalBody').innerHTML = `
      <div style="border:3.5px solid var(--ink);margin-bottom:14px;overflow:hidden;">
        ${window.ComicEngine.renderComicPanelArt({ ...panel, layout: 'wide' }, charMap)}
      </div>
      <p style="font-size:1rem;font-weight:700;margin-top:0">${esc(panel.caption)}</p>
      <div style="background:var(--surface);border:2.5px solid var(--ink);padding:10px 12px;font-family:var(--font-mono);font-size:0.83rem;margin-bottom:12px;">
        <div><strong>Commit:</strong> ${esc(panel.commitHash)}</div>
        <div><strong>Author:</strong> ${esc(panel.author)}</div>
        <div><strong>Date:</strong> ${esc(panel.date)} (${String(panel.hour).padStart(2, '0')}:00)</div>
        <div><strong>Raw Commit:</strong> ${esc(panel.rawMessage)}</div>
        <div><strong>Diff:</strong> <span class="diff-add">+${panel.added}</span> / <span class="diff-del">-${panel.deleted}</span> across ${panel.filesChanged} file(s)</div>
      </div>
      ${filesList ? `<div><strong>Starring Files:</strong><ul style="margin:6px 0 0;padding-left:20px">${filesList}</ul></div>` : ''}
    `;
    $('#inspectorModal').classList.add('open');
  }

  function switchTab(tabName) {
    $$('.tab-btn').forEach((b) => b.classList.toggle('active', b.getAttribute('data-tab') === tabName));
    $$('.view-section').forEach((s) => s.classList.toggle('active', s.getAttribute('data-view') === tabName));
  }

  // ======================================================
  // FREE AI COMIC WRITER DRAWER LOGIC
  // ======================================================
  const PROVIDER_UI = {
    openrouter: {
      defaultModel: 'openrouter/free',
      showAccount: false,
      showBaseUrl: false,
      showKey: true,
      keyHint: 'Get a free key at openrouter.ai/keys (50 free req/day, no credit card needed).',
      modelHint: 'Try: openrouter/free, meta-llama/llama-3.3-70b-instruct:free, qwen/qwen3-coder:free',
    },
    cloudflare: {
      defaultModel: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
      showAccount: true,
      showBaseUrl: false,
      showKey: true,
      keyHint: 'Create a Cloudflare Workers AI API token (10,000 free Neurons/day).',
      modelHint: 'Try: @cf/meta/llama-3.3-70b-instruct-fp8-fast or @cf/qwen/qwen2.5-coder-32b-instruct',
    },
    ollama: {
      defaultModel: 'llama3.2',
      defaultBaseUrl: 'http://127.0.0.1:11434/v1',
      showAccount: false,
      showBaseUrl: true,
      showKey: false,
      keyHint: 'No API key required — runs 100% locally on your machine!',
      modelHint: 'Use any installed local Ollama model (e.g. llama3.2, qwen2.5-coder:7b, mistral).',
    },
    custom: {
      defaultModel: 'local-model',
      defaultBaseUrl: 'http://127.0.0.1:1234/v1',
      showAccount: false,
      showBaseUrl: true,
      showKey: true,
      keyHint: 'Optional Bearer API key (leave blank for local LM Studio / vLLM).',
      modelHint: 'Enter the model name served by your OpenAI-compatible endpoint.',
    },
  };

  function loadSavedAiConfig() {
    try {
      return JSON.parse(localStorage.getItem(AI_STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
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
    try {
      localStorage.setItem(AI_STORAGE_KEY, JSON.stringify(cfg));
    } catch {
      // ignore storage errors
    }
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
  }

  function setAiFeedback(msg, isErr = false) {
    const el = $('#aiFeedback');
    if (!msg) {
      el.className = 'ai-feedback';
      el.textContent = '';
      return;
    }
    el.className = `ai-feedback visible ${isErr ? 'err' : 'ok'}`;
    el.textContent = msg;
  }

  async function handleAiTest() {
    const cfg = readAiFormConfig();
    saveAiConfig(cfg);
    setAiFeedback('Testing connection to AI writer...');
    $('#aiTestBtn').disabled = true;
    try {
      const res = await fetch('/api/ai/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cfg),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Connection failed');
      setAiFeedback(`✓ Connected (${data.modelUsed})! Narrator says: "${data.reply}"`, false);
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
    setAiFeedback('✨ Scripting chapters, narrator boxes & character banter from your real commits...');
    $('#aiRewriteBtn').disabled = true;
    try {
      const res = await fetch('/api/ai/rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ story: currentStory, config: cfg }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI scripting failed');
      renderStory(data);
      $('#aiModal').classList.remove('open');
      showStatus(`✨ Comic freshly scripted by ${data.meta.aiProvider} (${data.meta.aiModel})!`, 'success');
      setTimeout(() => showStatus(''), 5500);
    } catch (err) {
      setAiFeedback(`✗ ${err.message}`, true);
    } finally {
      $('#aiRewriteBtn').disabled = false;
    }
  }

  async function loadDemo() {
    showStatus('Loading sample chronicle...', 'info');
    try {
      const res = await fetch('/api/demo');
      renderStory(await res.json());
      showStatus('');
    } catch (err) {
      showStatus(`Failed to load demo: ${err.message}`);
    }
  }

  async function analyzeLocalRepo(repoPath) {
    const trimmed = (repoPath || '').trim();
    if (!trimmed) {
      showStatus('Paste a local Git repository folder path first (e.g. D:\\project\\reposaga).');
      return;
    }
    showStatus(`Reading Git history for ${trimmed}...`, 'info');
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repoPath: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed');
      renderStory(data);
      showStatus('');
    } catch (err) {
      showStatus(err.message);
    }
  }

  async function exportStandaloneHtml() {
    if (!currentStory) return;
    showStatus('Packaging standalone HTML comic book...', 'info');
    try {
      const res = await fetch('/api/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ story: currentStory }),
      });
      if (!res.ok) throw new Error('Export failed');
      const html = await res.text();
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const slug = (currentStory.meta?.repoName || 'reposaga').replace(/[^a-z0-9-_]+/gi, '-').toLowerCase();
      a.href = url;
      a.download = `reposaga-${slug}.html`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showStatus(`Exported standalone comic: reposaga-${slug}.html`, 'success');
      setTimeout(() => showStatus(''), 4000);
    } catch (err) {
      showStatus(err.message);
    }
  }

  function init() {
    $$('.tab-btn').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab'))));

    $('#themeSelect')?.addEventListener('change', (e) => {
      document.documentElement.setAttribute('data-theme', e.target.value);
    });

    $('#playStoryBtn')?.addEventListener('click', togglePlayback);

    $('#modalCloseBtn')?.addEventListener('click', () => $('#inspectorModal').classList.remove('open'));
    $('#inspectorModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'inspectorModal') $('#inspectorModal').classList.remove('open');
    });

    // Standalone HTML mode
    if (window.__REPOSAGA_EMBEDDED_STORY__) {
      $('#repoForm')?.remove();
      $('#demoBtn')?.remove();
      $('#exportBtn')?.remove();
      $('#aiDrawerBtn')?.remove();
      renderStory(window.__REPOSAGA_EMBEDDED_STORY__);
      return;
    }

    // Populate AI drawer from localStorage
    const saved = loadSavedAiConfig();
    if (saved.provider) $('#aiProviderSelect').value = saved.provider;
    syncAiProviderFields(false);
    $('#aiAccountIdInput').value = saved.accountId || '';
    $('#aiBaseUrlInput').value = saved.baseUrl || PROVIDER_UI[$('#aiProviderSelect').value]?.defaultBaseUrl || '';
    $('#aiKeyInput').value = saved.apiKey || '';
    $('#aiModelInput').value = saved.model || PROVIDER_UI[$('#aiProviderSelect').value]?.defaultModel || 'openrouter/free';
    if (saved.tone) $('#aiToneSelect').value = saved.tone;

    $('#aiProviderSelect')?.addEventListener('change', () => syncAiProviderFields(true));
    $('#aiDrawerBtn')?.addEventListener('click', () => {
      setAiFeedback('');
      $('#aiModal').classList.add('open');
    });
    $('#aiModalCloseBtn')?.addEventListener('click', () => $('#aiModal').classList.remove('open'));
    $('#aiModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'aiModal') $('#aiModal').classList.remove('open');
    });
    $('#aiTestBtn')?.addEventListener('click', handleAiTest);
    $('#aiRewriteBtn')?.addEventListener('click', handleAiRewrite);

    $('#repoForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      analyzeLocalRepo($('#repoPathInput').value);
    });
    $('#demoBtn')?.addEventListener('click', loadDemo);
    $('#exportBtn')?.addEventListener('click', exportStandaloneHtml);

    fetch('/api/initial')
      .then((r) => r.json())
      .then((story) => renderStory(story))
      .catch(() => loadDemo());
  }

  document.addEventListener('DOMContentLoaded', init);
})();
