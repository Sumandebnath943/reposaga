// RepoSaga Frontend Controller (works in both Live Server & Standalone HTML Export mode)

(function () {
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

  function showStatus(msg, isInfo = false) {
    const el = $('#statusBanner');
    if (!el) return;
    if (!msg) {
      el.className = 'status-banner';
      el.textContent = '';
      return;
    }
    el.className = `status-banner visible ${isInfo ? 'info' : ''}`;
    el.textContent = msg;
  }

  function renderStory(story) {
    stopPlayback();
    currentStory = story;
    flatPanels = [];

    const charMap = new Map();
    (story.characters || []).forEach((c) => charMap.set(c.path, c));

    // 1. Cover Header
    $('#coverIssue').textContent = `ISSUE #${story.meta.issueNumber || 1} • ${story.meta.dateStart} → ${story.meta.dateEnd}`;
    $('#coverGenre').textContent = story.meta.genre || 'CODE CHRONICLE';
    $('#coverTitle').textContent = story.meta.repoName || 'Untitled Repo';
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

    // 3. Comic Chapters & Panels
    const chaptersEl = $('#chaptersContainer');
    chaptersEl.innerHTML = (story.chapters || [])
      .map((ch) => {
        const panelsHtml = (ch.panels || [])
          .map((p) => {
            flatPanels.push(p);
            const svg = window.ComicEngine.renderComicPanelArt(p, charMap);
            return `
              <article class="comic-panel ${p.layout === 'wide' ? 'wide' : ''}" id="${esc(p.id)}" data-panel-id="${esc(p.id)}">
                <div class="panel-caption-strip">
                  <span class="panel-badge">${esc(p.badge)}</span>
                  <h3 class="panel-headline">${esc(p.headline)}</h3>
                </div>
                <div class="panel-art-wrap">${svg}</div>
                <div class="speech-bubble">"${esc(p.speechBubble)}"</div>
                <div class="panel-footer">
                  <p class="panel-narration">${esc(p.caption)}</p>
                  <div class="panel-meta">
                    <span>#${esc(p.commitHash)} • ${esc(p.author)} • ${esc(p.date)}</span>
                    <span class="diff-pills">
                      <span class="diff-add">+${(p.added || 0).toLocaleString()}</span>
                      <span class="diff-del">-${(p.deleted || 0).toLocaleString()}</span>
                    </span>
                  </div>
                </div>
              </article>
            `;
          })
          .join('');

        return `
          <section class="chapter-block" id="${esc(ch.id)}">
            <header class="chapter-banner">
              <div>
                <h2>${esc(ch.title)}</h2>
                <p class="chapter-subtitle">${esc(ch.subtitle)}</p>
              </div>
              <div class="chapter-dates">${esc(ch.dateStart)} → ${esc(ch.dateEnd)} • ${ch.commitCount} commits</div>
            </header>
            <div class="comic-grid">${panelsHtml}</div>
          </section>
        `;
      })
      .join('');

    // Attach panel inspector click listeners
    $$('.comic-panel').forEach((node) => {
      node.addEventListener('click', () => {
        const pid = node.getAttribute('data-panel-id');
        const panel = flatPanels.find((p) => p.id === pid);
        if (panel) openInspector(panel, charMap);
      });
    });

    // 4. Cast of Characters & Inseparable Duos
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
        <span>${esc(item.author)} • <strong class="diff-add">+${item.added}</strong> / <strong class="diff-del">-${item.deleted}</strong></span>
      `;
    };

    if (items.length > 0) updateReadout(items[0]);

    $$('.t-bar').forEach((bar) => {
      bar.addEventListener('mouseenter', () => {
        const idx = Number(bar.getAttribute('data-idx'));
        updateReadout(items[idx]);
      });
      bar.addEventListener('click', () => {
        const idx = Number(bar.getAttribute('data-idx'));
        const item = items[idx];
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
    }, 2800);
  }

  function openInspector(panel, charMap) {
    $('#modalTitle').textContent = `${panel.badge} — ${panel.headline}`;
    const filesList = (panel.featuredFiles || [])
      .map((fp) => `<li><code>${esc(fp)}</code></li>`)
      .join('');

    $('#modalBody').innerHTML = `
      <div style="border:3px solid var(--ink);margin-bottom:14px;overflow:hidden;">
        ${window.ComicEngine.renderComicPanelArt({ ...panel, layout: 'wide' }, charMap)}
      </div>
      <p style="font-size:1rem;font-weight:600;margin-top:0">${esc(panel.caption)}</p>
      <div style="background:var(--surface);border:2px solid var(--ink);padding:10px 12px;font-family:var(--font-mono);font-size:0.84rem;margin-bottom:12px;">
        <div><strong>Commit:</strong> ${esc(panel.commitHash)}</div>
        <div><strong>Author:</strong> ${esc(panel.author)}</div>
        <div><strong>Date:</strong> ${esc(panel.date)} (${String(panel.hour).padStart(2, '0')}:00)</div>
        <div><strong>Message:</strong> ${esc(panel.rawMessage)}</div>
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

  async function loadDemo() {
    showStatus('Loading sample chronicle...', true);
    try {
      const res = await fetch('/api/demo');
      const data = await res.json();
      renderStory(data);
      showStatus('');
    } catch (err) {
      showStatus(`Failed to load demo: ${err.message}`);
    }
  }

  async function analyzeLocalRepo(repoPath) {
    const trimmed = (repoPath || '').trim();
    if (!trimmed) {
      showStatus('Paste a local Git repository folder path first (e.g. C:\\projects\\my-app).');
      return;
    }
    showStatus(`Reading Git history for ${trimmed}...`, true);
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
    showStatus('Packaging standalone HTML comic book...', true);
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
      showStatus(`Exported standalone comic: reposaga-${slug}.html (opens anywhere offline!)`, true);
      setTimeout(() => showStatus(''), 4000);
    } catch (err) {
      showStatus(err.message);
    }
  }

  function init() {
    // Tabs
    $$('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
    });

    // Theme Switcher
    const themeSel = $('#themeSelect');
    if (themeSel) {
      themeSel.addEventListener('change', () => {
        document.documentElement.setAttribute('data-theme', themeSel.value);
      });
    }

    // Playback
    $('#playStoryBtn')?.addEventListener('click', togglePlayback);

    // Modal close
    $('#modalCloseBtn')?.addEventListener('click', () => $('#inspectorModal').classList.remove('open'));
    $('#inspectorModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'inspectorModal') $('#inspectorModal').classList.remove('open');
    });

    // Standalone Exported HTML mode vs Live Server mode
    if (window.__REPOSAGA_EMBEDDED_STORY__) {
      $('#repoForm')?.remove();
      $('#demoBtn')?.remove();
      $('#exportBtn')?.remove();
      renderStory(window.__REPOSAGA_EMBEDDED_STORY__);
      return;
    }

    $('#repoForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      analyzeLocalRepo($('#repoPathInput').value);
    });
    $('#demoBtn')?.addEventListener('click', loadDemo);
    $('#exportBtn')?.addEventListener('click', exportStandaloneHtml);

    // Check if server passed an initial repo via /api/initial
    fetch('/api/initial')
      .then((r) => r.json())
      .then((story) => renderStory(story))
      .catch(() => loadDemo());
  }

  document.addEventListener('DOMContentLoaded', init);
})();
