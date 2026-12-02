// RepoSaga v3 Controller — Interactive Page-Turner Comic Book Reader + Reliable Chunked AI Director

(function () {
  const AI_STORAGE_KEY = 'reposaga_ai_config_v1';

  let currentStory = null;
  let charMap = new Map();
  let currentPage = 0; // 0 = Cover Page, 1..N = Story Arc Pages
  let isLocalServer = false;
  let envKeys = { openrouter: false, cloudflare: false };
  let playTimer = null;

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
    if (!msg) { el.className = 'status-banner'; el.textContent = ''; return; }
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

  function totalPages() {
    return 1 + ((currentStory?.chapters || []).length);
  }

  function goToPage(pageIndex, direction = 'next') {
    if (!currentStory) return;
    const maxPage = totalPages() - 1;
    const clamped = Math.max(0, Math.min(maxPage, pageIndex));
    currentPage = clamped;
    renderActivePage(direction);
    renderPageControls();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderActivePage(direction = 'next') {
    const slot = $('#activePageSlot');
    if (!slot || !currentStory) return;

    const animClass = direction === 'prev' ? 'flip-prev' : direction === 'next' ? 'flip-next' : '';

    // Page 0: Illustrated Comic Book Cover + "MEET THE CAST" intro strip!
    if (currentPage === 0) {
      const m = currentStory.meta || {};
      const arcCount = (currentStory.chapters || []).length;
      const cast = currentStory.cast || {
        builder: { name: (currentStory.authors?.[0]?.name || 'Builder').split(/\s+/)[0], actorType: 'builder', role: 'The Builder', blurb: `Creator of ${m.repoName || 'this project'}.` },
        sidekick: { name: 'Ducky', actorType: 'duck', role: 'Rubber Duck Critic', blurb: 'Questions every bold 2 AM decision.' },
        villain: { name: 'Glitch', actorType: 'glitch', role: 'The Bug Gremlin', blurb: 'Shows up right when everything works.' },
      };
      const castList = [cast.builder, cast.sidekick, cast.villain].filter(Boolean);
      const castHtml = castList
        .map(
          (actor) => `
            <div class="cover-cast-chip">
              ${window.ComicEngine.renderCastPortrait(actor)}
              <div class="cover-cast-text">
                <div class="cover-cast-name">${esc(actor.name)} <span class="cover-cast-role">· ${esc(actor.role)}</span></div>
                <div class="cover-cast-blurb">${esc(actor.blurb || '')}</div>
              </div>
            </div>
          `
        )
        .join('');

      slot.innerHTML = `
        <section class="comic-sheet cover-sheet ${animClass}">
          <div class="cover-top-strip">
            <div class="cover-corner">
              <div style="font-size:1.15rem;">ISSUE #1</div>
              <div style="font-family:var(--font-mono);font-size:0.68rem;">${arcCount} ARCS</div>
            </div>
            <div style="flex:1;min-width:0;">
              <div style="font-family:var(--font-mono);font-size:0.74rem;color:var(--muted);margin-bottom:3px;">
                ${esc(m.repoName || '')} · ${esc(m.dateStart || '')} → ${esc(m.dateEnd || '')}
              </div>
              <h1 class="cover-heading">${esc(m.issueTitle || m.repoName || 'REPOSAGA')}</h1>
            </div>
          </div>

          <div class="cover-splash-frame">
            ${window.ComicEngine.renderCoverTeamArt(cast, m.issueTitle || m.repoName)}
          </div>

          <div class="cover-cast-strip">${castHtml}</div>

          <div class="cover-footer">
            <p class="cover-blurb">${esc(m.tagline || '')}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${!m.aiScripted ? `<button type="button" class="btn btn-ai" id="coverAiBtn">✨ Direct Story with AI</button>` : ''}
              <button type="button" class="btn btn-primary" id="openComicCoverBtn" style="padding:10px 18px;font-size:0.9rem;">
                Open Page 1 →
              </button>
            </div>
          </div>
        </section>
      `;
      $('#openComicCoverBtn')?.addEventListener('click', () => goToPage(1, 'next'));
      $('#coverAiBtn')?.addEventListener('click', () => $('#aiDrawerBtn')?.click());
      return;
    }

    // Pages 1..N: Printed Comic Book Arc Page with Varied Panel Layouts!
    const chIdx = currentPage - 1;
    const ch = currentStory.chapters[chIdx];
    if (!ch) return;

    const isLastPage = chIdx === currentStory.chapters.length - 1;
    const pageNum = String(chIdx + 1).padStart(2, '0');
    const totalArcPages = String(currentStory.chapters.length).padStart(2, '0');

    // Vary comic grid layout across pages so every flip feels visually fresh!
    const panels = ch.panels || [];
    let gridClass = 'comic-grid';
    let orderedPanels = panels.map((p) => ({ ...p }));

    if (orderedPanels.length === 2) {
      orderedPanels[0].layout = 'normal';
      orderedPanels[1].layout = 'normal';
      gridClass += chIdx % 3 === 1 ? ' layout-asym-lr' : chIdx % 3 === 2 ? ' layout-asym-rl' : '';
    } else if (orderedPanels.length === 3) {
      // Alternate between Wide Top Splash (even pages) and Wide Bottom Climax (odd pages)!
      if (chIdx % 2 === 1) {
        orderedPanels[0].layout = 'normal';
        orderedPanels[1].layout = 'normal';
        orderedPanels[2].layout = 'wide';
      } else {
        orderedPanels[0].layout = 'wide';
        orderedPanels[1].layout = 'normal';
        orderedPanels[2].layout = 'normal';
      }
    } else if (orderedPanels.length === 1) {
      orderedPanels[0].layout = 'wide';
    }

    const panelsHtml = orderedPanels
      .map((p) => {
        const svg = window.ComicEngine.renderComicPanelArt(p, charMap, currentStory.cast);
        return `
          <article class="comic-panel ${p.layout === 'wide' ? 'wide' : ''}" data-panel-id="${esc(p.id)}">
            <div class="panel-art-wrap">${svg}</div>
            <div class="panel-strip">
              <p class="panel-narration">${esc(p.caption)}</p>
              <span class="panel-meta">
                #${esc(p.commitHash)}${(p.added || p.deleted) ? ` · <span class="diff-add">+${p.added}</span> <span class="diff-del">-${p.deleted}</span>` : ''}
              </span>
            </div>
          </article>
        `;
      })
      .join('');

    slot.innerHTML = `
      <section class="comic-sheet ${animClass}">
        <header class="page-header">
          <div>
            <h2>${esc(ch.title)}</h2>
            ${ch.subtitle ? `<p class="page-sub">${esc(ch.subtitle)}</p>` : ''}
          </div>
          <span class="page-folio">PAGE ${pageNum} / ${totalArcPages}</span>
        </header>
        <div class="${gridClass}">${panelsHtml}</div>
        ${isLastPage ? `<div class="cliffhanger-stamp">TO BE CONTINUED... NEXT TIME SOMEBODY OPENS THE EDITOR AT 2 AM</div>` : ''}
      </section>
    `;

    $$('.comic-panel').forEach((node) => {
      node.addEventListener('click', () => {
        const pid = node.getAttribute('data-panel-id');
        const panel = ch.panels.find((p) => p.id === pid);
        if (panel) openInspector(panel);
      });
    });
  }

  function renderPageControls() {
    const maxPage = totalPages() - 1;
    const atStart = currentPage <= 0;
    const atEnd = currentPage >= maxPage;

    $('#prevPageBtn').disabled = atStart;
    $('#prevPageEdge').disabled = atStart;
    $('#nextPageBtn').disabled = atEnd;
    $('#nextPageEdge').disabled = atEnd;

    $('#nextPageBtn').textContent = currentPage === 0 ? 'Open Comic →' : atEnd ? 'The End' : 'Next Page →';

    const dotsEl = $('#pageDots');
    if (dotsEl) {
      const buttons = [];
      buttons.push(`<button type="button" class="page-dot ${currentPage === 0 ? 'active' : ''}" data-page="0">Cover</button>`);
      (currentStory.chapters || []).forEach((ch, idx) => {
        const p = idx + 1;
        buttons.push(`<button type="button" class="page-dot ${currentPage === p ? 'active' : ''}" data-page="${p}" title="${esc(ch.title)}">${p}</button>`);
      });
      dotsEl.innerHTML = buttons.join('');
      $$('.page-dot').forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = Number(btn.getAttribute('data-page'));
          goToPage(target, target >= currentPage ? 'next' : 'prev');
        });
      });
    }
  }

  function renderStory(story, keepPage = false) {
    stopPlayback();
    currentStory = story;
    charMap = new Map();
    (story.characters || []).forEach((c) => charMap.set(c.path, c));

    // Sub-bar metadata
    $('#coverGenre').textContent = story.meta.genre || 'COMIC CHRONICLE';
    const aiBadge = $('#aiScriptBadge');
    if (aiBadge) {
      aiBadge.style.display = story.meta.aiScripted ? 'inline-block' : 'none';
      if (story.meta.aiScripted) aiBadge.textContent = `✨ AI · ${story.meta.aiModel || story.meta.aiProvider || 'Directed'}`;
    }
    const chLen = (story.chapters || []).length;
    $('#issueStatsLine').textContent =
      `${story.meta.repoName} · ${chLen} arc${chLen === 1 ? '' : 's'} · ${(story.meta.totalCommits || 0).toLocaleString()} commits`;

    if (!keepPage) currentPage = 0;
    else currentPage = Math.min(currentPage, totalPages() - 1);

    renderActivePage('');
    renderPageControls();

    // Cast & Duos tab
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

  function stopPlayback() {
    if (playTimer) { clearInterval(playTimer); playTimer = null; }
    const btn = $('#playStoryBtn');
    if (btn) btn.textContent = '▶ Auto-Flip';
  }

  function togglePlayback() {
    if (playTimer) { stopPlayback(); return; }
    if (!currentStory) return;
    switchTab('comic');
    $('#playStoryBtn').textContent = '⏹ Stop';
    if (currentPage >= totalPages() - 1) goToPage(0, 'prev');
    else goToPage(currentPage + 1, 'next');

    playTimer = setInterval(() => {
      if (currentPage >= totalPages() - 1) {
        stopPlayback();
        return;
      }
      goToPage(currentPage + 1, 'next');
    }, 4200);
  }

  function openInspector(panel) {
    $('#modalTitle').textContent = `${panel.badge || 'SCENE'} — ${panel.headline || ''}`;
    const filesList = (panel.featuredFiles || []).map((fp) => `<li><code>${esc(fp)}</code></li>`).join('');
    const sc = panel.scene || {};
    $('#modalBody').innerHTML = `
      <div style="border:2.5px solid var(--ink);margin-bottom:12px;overflow:hidden;">
        ${window.ComicEngine.renderComicPanelArt({ ...panel, layout: 'wide' }, charMap, currentStory.cast)}
      </div>
      <p style="font-size:0.94rem;margin-top:0;font-weight:600;">${esc(panel.caption)}</p>
      <div style="background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:10px 12px;font-family:var(--font-mono);font-size:0.79rem;margin-bottom:10px;">
        <div><strong>Commit:</strong> ${esc(panel.commitHash)} · ${esc(panel.author)} · ${esc(panel.date)}</div>
        <div style="margin-top:4px;"><strong>Raw Commit:</strong> ${esc(panel.rawMessage)}</div>
        ${sc.setting ? `<div style="margin-top:4px;"><strong>Scene Spec:</strong> ${esc(sc.setting)} · ${esc(sc.mood)} · ${esc(sc.camera)} · ${esc(sc.pose)}${sc.prop && sc.prop !== 'none' ? ` · ${esc(sc.prop)}` : ''}</div>` : ''}
      </div>
      ${filesList ? `<div style="font-size:0.81rem;"><strong>Starring Files:</strong><ul style="margin:4px 0 0;padding-left:18px">${filesList}</ul></div>` : ''}
    `;
    $('#inspectorModal').classList.add('open');
  }

  function switchTab(tabName) {
    $$('.tab-btn').forEach((b) => b.classList.toggle('active', b.getAttribute('data-tab') === tabName));
    $$('.view-section').forEach((s) => s.classList.toggle('active', s.getAttribute('data-view') === tabName));
  }

  // ======================================================
  // AI DIRECTOR MODAL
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
        ], 450);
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
    const totalArcs = (currentStory.chapters || []).length;
    setAiFeedback(`✨ Directing ${totalArcs} arcs in reliable batches (takes ~15–35s for a full 10-arc epic)...`);
    $('#aiRewriteBtn').disabled = true;
    try {
      let enhanced;
      if (isLocalServer) {
        const res = await fetch('/api/ai/rewrite', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ story: currentStory, config: cfg }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'AI scripting failed');
        enhanced = data;
      } else {
        enhanced = await window.GitHubComicBridge.rewriteStoryInBrowser(currentStory, cfg, (msg) => setAiFeedback(msg));
      }
      renderStory(enhanced, true);
      $('#aiModal').classList.remove('open');
      showStatus(`✨ All ${totalArcs} arcs freshly scripted & visually directed by ${enhanced.meta.aiModel || enhanced.meta.aiProvider}!`, 'ok');
      setTimeout(() => showStatus(''), 5500);
    } catch (err) {
      setAiFeedback(`✗ ${err.message}`, true);
    } finally {
      $('#aiRewriteBtn').disabled = false;
    }
  }

  async function analyzeRepoInput(rawInput) {
    const trimmed = (rawInput || '').trim();
    if (!trimmed) {
      showStatus('Enter a GitHub repo (e.g. Sumandebnath943/pixelville-next-dimension) or a local Git folder path.', 'err');
      return;
    }
    $('#generateBtn').disabled = true;
    showStatus(`Reading full repository history for ${trimmed}...`);
    try {
      const ghRef = window.GitHubComicBridge.parseGitHubRef(trimmed);
      let story;
      if (ghRef) {
        story = await window.GitHubComicBridge.analyzeGitHubRepo(trimmed, isLocalServer);
      } else if (isLocalServer) {
        const res = await fetch('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ repoPath: trimmed }) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Analysis failed');
        story = data;
      } else {
        throw new Error('On GitHub Pages, paste a public GitHub repo like "owner/repo" (or run RepoSaga locally for local folders).');
      }
      renderStory(story, false);
      showStatus('');
    } catch (err) {
      showStatus(err.message, 'err');
      if (!currentStory) {
        renderStory(window.GitHubComicBridge.getStaticDemoStory(), false);
      }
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

    // Page-turner navigation buttons + Arrow Keys!
    $('#prevPageBtn')?.addEventListener('click', () => goToPage(currentPage - 1, 'prev'));
    $('#prevPageEdge')?.addEventListener('click', () => goToPage(currentPage - 1, 'prev'));
    $('#nextPageBtn')?.addEventListener('click', () => goToPage(currentPage + 1, 'next'));
    $('#nextPageEdge')?.addEventListener('click', () => goToPage(currentPage + 1, 'next'));

    document.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if ($('#aiModal')?.classList.contains('open') || $('#inspectorModal')?.classList.contains('open')) {
        if (e.key === 'Escape') {
          $('#aiModal')?.classList.remove('open');
          $('#inspectorModal')?.classList.remove('open');
        }
        return;
      }
      if (e.key === 'ArrowRight') { e.preventDefault(); goToPage(currentPage + 1, 'next'); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goToPage(currentPage - 1, 'prev'); }
    });

    $('#modalCloseBtn')?.addEventListener('click', () => $('#inspectorModal').classList.remove('open'));
    $('#inspectorModal')?.addEventListener('click', (e) => { if (e.target.id === 'inspectorModal') $('#inspectorModal').classList.remove('open'); });

    if (window.__REPOSAGA_EMBEDDED_STORY__) {
      $('#repoForm')?.remove();
      $('#aiDrawerBtn')?.remove();
      $('#exportBtn')?.remove();
      renderStory(window.__REPOSAGA_EMBEDDED_STORY__, false);
      return;
    }

    const saved = loadSavedAiConfig();
    if (saved.provider) $('#aiProviderSelect').value = saved.provider;
    syncAiProviderFields(false);
    $('#aiAccountIdInput').value = saved.accountId || '';
    $('#aiBaseUrlInput').value = saved.baseUrl || PROVIDER_UI[$('#aiProviderSelect').value]?.defaultBaseUrl || '';
    $('#aiKeyInput').value = saved.apiKey || '';
    $('#aiModelInput').value = saved.model || PROVIDER_UI[$('#aiProviderSelect').value]?.defaultModel || 'openrouter/free';
    if (saved.tone) {
      const toneSel = $('#aiToneSelect');
      if (toneSel && Array.from(toneSel.options).some((o) => o.value === saved.tone)) {
        toneSel.value = saved.tone;
      }
    }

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
      renderStory(window.GitHubComicBridge.getStaticDemoStory(), false);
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
        const urlRepo = new URLSearchParams(window.location.search).get('repo');
        if (urlRepo) {
          $('#repoPathInput').value = urlRepo;
          analyzeRepoInput(urlRepo);
        } else {
          renderStory(await initRes.json(), false);
        }
        return;
      }
    } catch {}

    isLocalServer = false;
    updateAiDot();
    $('#repoPathInput').placeholder = 'Paste any public GitHub repo (e.g. Sumandebnath943/pixelville-next-dimension)';
    const urlRepo = new URLSearchParams(window.location.search).get('repo');
    if (urlRepo) {
      $('#repoPathInput').value = urlRepo;
      analyzeRepoInput(urlRepo);
    } else {
      renderStory(window.GitHubComicBridge.getStaticDemoStory(), false);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
