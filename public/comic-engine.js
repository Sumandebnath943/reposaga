// RepoSaga Procedural SVG Comic Art Engine
// 100% Free, Offline, Deterministic Vector Comic Generator

(function (global) {
  let uidCounter = 1;
  function uid(prefix) {
    return `${prefix}_${uidCounter++}`;
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function seededRand(seed) {
    let s = (seed >>> 0) || 1337;
    return () => {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function hashPath(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h >>> 0);
  }

  const SUIT_PALETTES = [
    { main: '#FF4D4F', light: '#FF9E9F', accent: '#FFD43B' },
    { main: '#228BE6', light: '#A5D8FF', accent: '#FFE066' },
    { main: '#12B886', light: '#96F2D7', accent: '#FFD43B' },
    { main: '#7950F2', light: '#D0BFFF', accent: '#63E6BE' },
    { main: '#F76707', light: '#FFD8A8', accent: '#3BC9DB' },
    { main: '#E64980', light: '#FCC2D7', accent: '#FFE066' },
    { main: '#15AABF', light: '#99E9F2', accent: '#FF922B' },
    { main: '#82C91E', light: '#D8F5A2', accent: '#FF6B6B' },
  ];

  const SKIN_TONES = ['#FFE3C2', '#F5CBA7', '#E0AC69', '#C68642', '#B5D8FF', '#D3F9D8'];

  function fallbackCharacter(filePath) {
    const clean = filePath || 'index.js';
    const base = clean.split(/[\\/]/).pop();
    const ext = base.includes('.') ? '.' + base.split('.').pop().toLowerCase() : '';
    let icon = 'spark';
    if (base.toLowerCase().includes('test')) icon = 'shield';
    else if (['.css', '.scss'].includes(ext)) icon = 'brush';
    else if (['.tsx', '.jsx', '.html', '.vue'].includes(ext)) icon = 'wand';
    else if (['.sql', '.prisma'].includes(ext)) icon = 'vault';
    else if (['.json', '.yml', '.yaml'].includes(ext)) icon = 'gear';
    else if (['.py', '.go', '.rs', '.java'].includes(ext)) icon = 'sword';
    else if (['.md', '.txt'].includes(ext)) icon = 'scroll';

    return {
      path: clean,
      basename: base,
      ext,
      archetype: 'Code Hero',
      archetypeIcon: icon,
      commits: 1,
      fixCommits: 0,
      fixRatio: 0,
      lateNightCommits: 0,
      isDeleted: false,
      isProtagonist: false,
      seed: hashPath(clean),
    };
  }

  // Draw an expressive procedural comic character inside a 140x160 local coordinate space
  function drawCharacterFigure(char, { x = 0, y = 0, scale = 1, flip = false, emotion = null } = {}) {
    const c = char || fallbackCharacter('main.ts');
    const seed = c.seed || hashPath(c.path || 'hero');
    const pal = SUIT_PALETTES[seed % SUIT_PALETTES.length];
    const skin = SKIN_TONES[(seed >> 3) % SKIN_TONES.length];
    const ink = '#141414';
    const isGhost = !!c.isDeleted;
    const isScarred = (c.fixRatio >= 0.3 && (c.fixCommits || 0) >= 2) || (c.traits || []).includes('BATTLE-SCARRED');
    const isNight = (c.lateNightCommits || 0) >= 2 || (c.traits || []).includes('NIGHT OWL');
    const isKing = !!c.isProtagonist;
    const icon = c.archetypeIcon || 'spark';

    const opacity = isGhost ? '0.78' : '1';
    const bodyFill = isGhost ? '#D0EBFF' : pal.main;
    const headFill = isGhost ? '#E7F5FF' : skin;
    const capeFill = isGhost ? '#A5D8FF' : pal.accent;

    let parts = [];

    // Ghostly aura
    if (isGhost) {
      parts.push(`
        <ellipse cx="70" cy="88" rx="48" ry="62" fill="#74C0FC" opacity="0.22"/>
        <ellipse cx="70" cy="14" rx="22" ry="6" fill="none" stroke="#FFD43B" stroke-width="3.5"/>
      `);
    }

    // Dynamic Hero Cape behind body
    parts.push(`
      <path d="M40 86 Q20 112 14 142 Q44 134 70 140 Q96 134 126 142 Q120 112 100 86 Z"
        fill="${capeFill}" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round"/>
    `);

    // Body torso (or wispy ghost tail)
    if (isGhost) {
      parts.push(`
        <path d="M42 84 C42 74 98 74 98 84 L104 138 Q92 126 82 138 Q70 126 58 138 Q48 126 36 138 Z"
          fill="${bodyFill}" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round"/>
      `);
    } else {
      parts.push(`
        <rect x="40" y="82" width="60" height="54" rx="16" fill="${bodyFill}" stroke="${ink}" stroke-width="3.5"/>
        <rect x="44" y="106" width="52" height="10" fill="${ink}"/>
        <rect x="61" y="103" width="18" height="16" rx="3" fill="${pal.accent}" stroke="${ink}" stroke-width="2.5"/>
      `);
    }

    // Chest emblem by archetype
    const emblemMap = {
      spark: `<polygon points="70,86 64,96 71,96 67,104 77,93 70,93" fill="${pal.accent}" stroke="${ink}" stroke-width="1.5"/>`,
      shield: `<path d="M62 87 L78 87 L76 99 L70 104 L64 99 Z" fill="${pal.accent}" stroke="${ink}" stroke-width="1.8"/>`,
      wand: `<polygon points="70,85 73,92 80,92 74,97 76,104 70,99 64,104 66,97 60,92 67,92" fill="${pal.accent}" stroke="${ink}" stroke-width="1.6"/>`,
      brush: `<circle cx="70" cy="95" r="7" fill="${pal.accent}" stroke="${ink}" stroke-width="1.8"/><circle cx="70" cy="95" r="2.5" fill="${ink}"/>`,
      vault: `<circle cx="70" cy="92" r="5" fill="${pal.accent}" stroke="${ink}" stroke-width="1.8"/><polygon points="67,95 73,95 75,103 65,103" fill="${pal.accent}" stroke="${ink}" stroke-width="1.5"/>`,
      gear: `<circle cx="70" cy="95" r="7" fill="none" stroke="${pal.accent}" stroke-width="4" stroke-dasharray="4 3"/>`,
      sword: `<path d="M70 85 L73 99 L70 103 L67 99 Z" fill="${pal.accent}" stroke="${ink}" stroke-width="1.5"/>`,
      scroll: `<rect x="62" y="88" width="16" height="13" rx="2" fill="#FFF9DB" stroke="${ink}" stroke-width="1.8"/>`,
      orb: `<circle cx="70" cy="95" r="7" fill="${pal.light}" stroke="${ink}" stroke-width="1.8"/>`,
    };
    parts.push(emblemMap[icon] || emblemMap.spark);

    // Arms
    parts.push(`
      <path d="M41 92 Q24 102 28 118" fill="none" stroke="${ink}" stroke-width="10" stroke-linecap="round"/>
      <path d="M41 92 Q24 102 28 118" fill="none" stroke="${bodyFill}" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M99 92 Q116 102 112 118" fill="none" stroke="${ink}" stroke-width="10" stroke-linecap="round"/>
      <path d="M99 92 Q116 102 112 118" fill="none" stroke="${bodyFill}" stroke-width="4.5" stroke-linecap="round"/>
    `);

    // Head base (robot square for orb/gear, rounded hero head otherwise)
    if (icon === 'orb') {
      parts.push(`
        <line x1="70" y1="22" x2="70" y2="36" stroke="${ink}" stroke-width="3.5"/>
        <circle cx="70" cy="19" r="5" fill="${pal.accent}" stroke="${ink}" stroke-width="2.5"/>
        <rect x="38" y="34" width="64" height="50" rx="12" fill="${pal.light}" stroke="${ink}" stroke-width="3.5"/>
        <rect x="46" y="43" width="48" height="30" rx="6" fill="#1E293B" stroke="${ink}" stroke-width="2.5"/>
      `);
    } else {
      parts.push(`
        <circle cx="70" cy="57" r="29" fill="${headFill}" stroke="${ink}" stroke-width="3.5"/>
      `);
    }

    // Archetype Headgear
    if (icon === 'wand') {
      // Wizard hat
      parts.push(`
        <path d="M32 42 Q70 32 108 42 L74 4 Z" fill="${pal.main}" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M44 38 Q70 32 96 38" fill="none" stroke="${pal.accent}" stroke-width="4"/>
      `);
    } else if (icon === 'brush') {
      // Artist beret
      parts.push(`
        <path d="M36 42 C34 22 92 16 104 38 C90 44 50 46 36 42 Z" fill="${pal.main}" stroke="${ink}" stroke-width="3.5"/>
        <path d="M68 24 L73 16" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/>
      `);
    } else if (icon === 'shield' || icon === 'sword') {
      // Knight helm crest & brow
      parts.push(`
        <path d="M40 50 C40 24 100 24 100 50 L92 44 L70 50 L48 44 Z" fill="${pal.main}" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M66 28 Q70 8 84 18 Q76 26 74 30 Z" fill="${pal.accent}" stroke="${ink}" stroke-width="2.8"/>
      `);
    } else if (icon === 'gear') {
      // Steampunk goggles on forehead
      parts.push(`
        <rect x="40" y="32" width="60" height="10" rx="4" fill="#495057" stroke="${ink}" stroke-width="2.5"/>
        <circle cx="56" cy="37" r="10" fill="#FFD43B" stroke="${ink}" stroke-width="3"/>
        <circle cx="84" cy="37" r="10" fill="#FFD43B" stroke="${ink}" stroke-width="3"/>
        <circle cx="56" cy="37" r="5" fill="#A5D8FF"/>
        <circle cx="84" cy="37" r="5" fill="#A5D8FF"/>
      `);
    } else if (icon === 'vault') {
      // Mystic hood
      parts.push(`
        <path d="M36 66 C34 24 106 24 104 66 C98 42 86 34 70 34 C54 34 42 42 36 66 Z" fill="${pal.main}" stroke="${ink}" stroke-width="3.5"/>
      `);
    } else if (icon === 'spark') {
      // Sleek comic hair + hero visor strip
      parts.push(`
        <path d="M40 48 C42 22 98 20 100 48 L88 38 L78 44 L64 36 L52 44 Z" fill="${ink}" stroke="${ink}" stroke-width="2"/>
      `);
    } else if (icon === 'scroll') {
      // Scholar hair + glasses
      parts.push(`
        <path d="M42 45 C46 24 94 24 98 45 Q70 36 42 45 Z" fill="#5C3D2E" stroke="${ink}" stroke-width="2.5"/>
      `);
    }

    // Golden Crown for Top Protagonist!
    if (isKing && !isGhost) {
      parts.push(`
        <polygon points="48,30 52,11 63,22 70,7 77,22 88,11 92,30"
          fill="#FFD43B" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="70" cy="22" r="3" fill="#FF4D4F"/>
      `);
    }

    // Face / Eyes / Mouth
    const effectiveEmotion = emotion || (isGhost ? 'ghost' : isScarred ? 'fierce' : isKing ? 'proud' : 'happy');
    const eyeColor = icon === 'orb' ? '#63E6BE' : ink;

    if (effectiveEmotion === 'ghost') {
      parts.push(`
        <path d="M55 56 Q60 51 65 56" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>
        <path d="M75 56 Q80 51 85 56" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="70" cy="69" rx="5" ry="4" fill="${ink}"/>
      `);
    } else if (effectiveEmotion === 'shocked') {
      parts.push(`
        <circle cx="59" cy="56" r="5.5" fill="#FFF" stroke="${ink}" stroke-width="2.5"/>
        <circle cx="59" cy="56" r="2" fill="${ink}"/>
        <circle cx="81" cy="56" r="5.5" fill="#FFF" stroke="${ink}" stroke-width="2.5"/>
        <circle cx="81" cy="56" r="2" fill="${ink}"/>
        <ellipse cx="70" cy="70" rx="6" ry="7" fill="${ink}"/>
        <path d="M104 42 Q112 52 104 58 Q96 52 104 42 Z" fill="#74C0FC" stroke="${ink}" stroke-width="2"/>
      `);
    } else if (effectiveEmotion === 'fierce') {
      parts.push(`
        <circle cx="59" cy="57" r="4" fill="${eyeColor}"/>
        <circle cx="81" cy="57" r="4" fill="${eyeColor}"/>
        <line x1="52" y1="49" x2="66" y2="53" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="88" y1="49" x2="74" y2="53" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M60 70 Q70 65 80 70" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>
      `);
    } else {
      parts.push(`
        <circle cx="59" cy="57" r="4.2" fill="${eyeColor}"/>
        <circle cx="81" cy="57" r="4.2" fill="${eyeColor}"/>
        <circle cx="60.5" cy="55.5" r="1.4" fill="#FFF"/>
        <circle cx="82.5" cy="55.5" r="1.4" fill="#FFF"/>
        <path d="M59 68 Q70 77 81 68" fill="none" stroke="${icon === 'orb' ? '#63E6BE' : ink}" stroke-width="3" stroke-linecap="round"/>
      `);
    }

    // Scholar glasses
    if (icon === 'scroll') {
      parts.push(`
        <circle cx="59" cy="57" r="8" fill="none" stroke="${ink}" stroke-width="2.4"/>
        <circle cx="81" cy="57" r="8" fill="none" stroke="${ink}" stroke-width="2.4"/>
        <line x1="67" y1="57" x2="73" y2="57" stroke="${ink}" stroke-width="2.4"/>
      `);
    }

    // Battle-Scarred Band-Aid
    if (isScarred && icon !== 'orb') {
      parts.push(`
        <g transform="translate(83, 62) rotate(-22)">
          <rect x="-8" y="-3.5" width="16" height="7" rx="2" fill="#FFF3BF" stroke="${ink}" stroke-width="1.8"/>
          <line x1="-2" y1="-3" x2="-2" y2="3" stroke="#E67700" stroke-width="1.2"/>
          <line x1="2" y1="-3" x2="2" y2="3" stroke="#E67700" stroke-width="1.2"/>
        </g>
      `);
    }

    // Night Owl Coffee Mug held in hand
    if (isNight && !isGhost) {
      parts.push(`
        <g transform="translate(103, 102)">
          <rect x="0" y="6" width="16" height="17" rx="3" fill="#FFF9DB" stroke="${ink}" stroke-width="2.5"/>
          <path d="M16 10 C22 10 22 19 16 19" fill="none" stroke="${ink}" stroke-width="2.5"/>
          <path d="M5 3 Q7 -2 5 -5 M11 3 Q13 -2 11 -5" fill="none" stroke="#868E96" stroke-width="2" stroke-linecap="round"/>
        </g>
      `);
    }

    const flipTransform = flip ? `translate(${x + 140 * scale}, ${y}) scale(${-scale}, ${scale})` : `translate(${x}, ${y}) scale(${scale})`;
    return `<g transform="${flipTransform}" opacity="${opacity}">${parts.join('')}</g>`;
  }

  // Standalone avatar SVG for Character Cards
  function renderCharacterAvatar(character) {
    const id = uid('av');
    const bgPal = SUIT_PALETTES[(character.seed || 7) % SUIT_PALETTES.length];
    return `
      <svg viewBox="0 0 160 160" class="avatar-svg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(character.basename)}">
        <defs>
          <pattern id="${id}_dots" width="8" height="8" patternUnits="userSpaceOnUse">
            <circle cx="4" cy="4" r="1.6" fill="#141414" opacity="0.12"/>
          </pattern>
        </defs>
        <rect width="160" height="160" fill="${character.isDeleted ? '#E7F5FF' : bgPal.light}"/>
        <rect width="160" height="160" fill="url(#${id}_dots)"/>
        <polygon points="0,126 160,104 160,160 0,160" fill="#141414" opacity="0.08"/>
        ${drawCharacterFigure(character, { x: 10, y: 12, scale: 1 })}
      </svg>
    `;
  }

  // Starburst comic SFX helper
  function drawStarburst(cx, cy, rOuter, rInner, spikes, text, fill = '#FFD43B', textColor = '#141414', rotate = -8) {
    const pts = [];
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? rOuter : rInner;
      const angle = (Math.PI * i) / spikes - Math.PI / 2;
      pts.push(`${(cx + Math.cos(angle) * r).toFixed(1)},${(cy + Math.sin(angle) * r).toFixed(1)}`);
    }
    const fontSize = text.length > 7 ? 13 : 16;
    return `
      <g transform="rotate(${rotate} ${cx} ${cy})">
        <polygon points="${pts.join(' ')}" fill="#141414" transform="translate(4,4)"/>
        <polygon points="${pts.join(' ')}" fill="${fill}" stroke="#141414" stroke-width="3" stroke-linejoin="round"/>
        <text x="${cx}" y="${cy + 5}" text-anchor="middle" font-family="'Bangers', 'Impact', 'Arial Black', sans-serif"
          font-size="${fontSize}" letter-spacing="1" fill="${textColor}" stroke="${textColor === '#FFF' ? '#141414' : 'none'}" stroke-width="0.6">${esc(text)}</text>
      </g>
    `;
  }

  // Speed lines radiating from focal point
  function drawSpeedLines(w, h, cx, cy, count, color = '#141414', opacity = 0.14) {
    const lines = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const r1 = 75 + (i % 3) * 20;
      const r2 = Math.max(w, h) * 1.1;
      const x1 = cx + Math.cos(angle) * r1;
      const y1 = cy + Math.sin(angle) * r1;
      const x2 = cx + Math.cos(angle) * r2;
      const y2 = cy + Math.sin(angle) * r2;
      lines.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${color}" stroke-width="${i % 2 === 0 ? 2.5 : 1.2}" opacity="${opacity}"/>`);
    }
    return lines.join('');
  }

  // Menacing Comic Bug Monster for BOSS_FIGHT panels
  function drawBugMonster(x, y, scale = 1) {
    const ink = '#141414';
    return `
      <g transform="translate(${x}, ${y}) scale(${scale})">
        <!-- Legs -->
        <path d="M26 70 L4 58 L0 74 M24 88 L2 88 L0 104 M30 104 L10 116 L14 130" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M114 70 L136 58 L140 74 M116 88 L138 88 L140 104 M110 104 L130 116 L126 130" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Antennae -->
        <path d="M52 34 Q40 8 24 14 M88 34 Q100 8 116 14" fill="none" stroke="${ink}" stroke-width="4.5" stroke-linecap="round"/>
        <circle cx="24" cy="14" r="5" fill="#FF4D4F" stroke="${ink}" stroke-width="2.5"/>
        <circle cx="116" cy="14" r="5" fill="#FF4D4F" stroke="${ink}" stroke-width="2.5"/>
        <!-- Carapace -->
        <ellipse cx="70" cy="82" rx="46" ry="48" fill="#2B2D42" stroke="${ink}" stroke-width="4"/>
        <path d="M32 64 Q70 50 108 64" fill="none" stroke="#FF4D4F" stroke-width="4"/>
        <line x1="70" y1="57" x2="70" y2="128" stroke="${ink}" stroke-width="3.5"/>
        <!-- Glitch spots -->
        <rect x="40" y="76" width="16" height="8" fill="#FF4D4F" stroke="${ink}" stroke-width="2"/>
        <rect x="84" y="92" width="14" height="8" fill="#FFD43B" stroke="${ink}" stroke-width="2"/>
        <!-- Glowing Angry Eyes -->
        <polygon points="44,44 64,52 48,58" fill="#FF4D4F" stroke="${ink}" stroke-width="2.5"/>
        <polygon points="96,44 76,52 92,58" fill="#FF4D4F" stroke="${ink}" stroke-width="2.5"/>
        <!-- Jagged Fangs -->
        <path d="M48 110 L56 102 L63 112 L70 102 L77 112 L84 102 L92 110" fill="#FFF" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>
      </g>
    `;
  }

  // Skyline of lines added / deleted as graphic city silhouette
  function drawCodeSkyline(w, h, seed, added, deleted, color = '#141414', opacity = 0.16) {
    const rand = seededRand(seed);
    const bars = [];
    const cols = Math.floor(w / 26);
    for (let i = 0; i < cols; i++) {
      const bh = 24 + Math.floor(rand() * 78);
      const bx = i * 26;
      const bw = 20;
      bars.push(`<rect x="${bx}" y="${h - bh}" width="${bw}" height="${bh}" fill="${color}" opacity="${opacity}"/>`);
      if (rand() > 0.45) {
        bars.push(`<rect x="${bx + 4}" y="${h - bh + 8}" width="4" height="4" fill="#FFD43B" opacity="0.6"/>`);
        bars.push(`<rect x="${bx + 12}" y="${h - bh + 18}" width="4" height="4" fill="#FFD43B" opacity="0.5"/>`);
      }
    }
    return bars.join('');
  }

  // Full Comic Scene Panel SVG
  function renderComicPanelArt(panel, charactersByPath) {
    const id = uid('pnl');
    const isWide = panel.layout === 'wide';
    const W = isWide ? 640 : 420;
    const H = 265;
    const seed = hashPath((panel.commitHash || '') + (panel.headline || ''));
    const rand = seededRand(seed);

    const featured = (panel.featuredFiles || []).map((fp) => charactersByPath.get(fp) || fallbackCharacter(fp));
    const hero1 = featured[0] || fallbackCharacter(panel.speakerFile || 'main.ts');
    const hero2 = featured[1] || null;

    let bg = '';
    let midground = '';
    let actors = '';
    let overlay = '';

    switch (panel.type) {
      case 'GENESIS': {
        bg = `
          <defs>
            <linearGradient id="${id}_sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#FF922B"/>
              <stop offset="55%" stop-color="#FFD43B"/>
              <stop offset="100%" stop-color="#FFF9DB"/>
            </linearGradient>
            <pattern id="${id}_ht" width="9" height="9" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="1.7" fill="#D9480F" opacity="0.18"/>
            </pattern>
          </defs>
          <rect width="${W}" height="${H}" fill="url(#${id}_sky)"/>
          <rect width="${W}" height="${H}" fill="url(#${id}_ht)"/>
          <circle cx="${W * 0.5}" cy="${H * 0.78}" r="115" fill="#FFF3BF" stroke="#141414" stroke-width="3.5"/>
          ${drawSpeedLines(W, H, W * 0.5, H * 0.78, 28, '#D9480F', 0.22)}
        `;
        midground = `
          ${drawCodeSkyline(W, H, seed, panel.added, panel.deleted, '#141414', 0.22)}
          <rect x="0" y="${H - 36}" width="${W}" height="36" fill="#212529" stroke="#141414" stroke-width="3"/>
          <text x="${W - 18}" y="${H - 13}" text-anchor="end" font-family="'Courier New', monospace" font-size="13" font-weight="bold" fill="#63E6BE">&gt; git init &amp;&amp; git commit -m "Genesis"</text>
        `;
        actors = `
          ${drawCharacterFigure(hero1, { x: W * 0.5 - 75, y: 76, scale: 1.05, emotion: 'proud' })}
          ${hero2 ? drawCharacterFigure(hero2, { x: W * 0.5 + 78, y: 98, scale: 0.85, flip: true }) : ''}
        `;
        overlay = drawStarburst(W - 88, 64, 52, 32, 10, panel.sfx || 'ZAP!', '#FF4D4F', '#FFF', 10);
        break;
      }

      case 'REFACTOR_STORM': {
        bg = `
          <defs>
            <linearGradient id="${id}_sky" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#3B5BDB"/>
              <stop offset="60%" stop-color="#7048E8"/>
              <stop offset="100%" stop-color="#F06595"/>
            </linearGradient>
            <pattern id="${id}_ht" width="8" height="8" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="1.5" fill="#141414" opacity="0.22"/>
            </pattern>
          </defs>
          <rect width="${W}" height="${H}" fill="url(#${id}_sky)"/>
          <rect width="${W}" height="${H}" fill="url(#${id}_ht)"/>
          ${drawSpeedLines(W, H, W * 0.38, H * 0.5, 32, '#FFF', 0.18)}
        `;
        // Flying code shards + lightning
        const tokens = ['{ }', '=>', 'AST', 'DIFF', 'V2', 'async'];
        const shards = tokens.map((tk, i) => {
          const sx = 50 + ((i * 95) % (W - 110));
          const sy = 34 + (i % 3) * 58;
          const rot = -24 + i * 11;
          return `
            <g transform="translate(${sx},${sy}) rotate(${rot})">
              <rect x="0" y="0" width="52" height="24" rx="4" fill="#FFF9DB" stroke="#141414" stroke-width="2.5"/>
              <text x="26" y="16" text-anchor="middle" font-family="monospace" font-size="12" font-weight="bold" fill="#141414">${tk}</text>
            </g>
          `;
        }).join('');
        midground = `
          <polygon points="${W * 0.58},0 ${W * 0.49},108 ${W * 0.57},108 ${W * 0.44},235 ${W * 0.65},94 ${W * 0.56},94 ${W * 0.67},0"
            fill="#FFD43B" stroke="#141414" stroke-width="3.5" stroke-linejoin="round"/>
          ${shards}
          <path d="M0 ${H - 28} L${W * 0.45} ${H - 42} L${W * 0.52} ${H - 24} L${W} ${H - 38} L${W} ${H} L0 ${H} Z" fill="#141414"/>
        `;
        actors = `
          ${drawCharacterFigure(hero1, { x: isWide ? 115 : 44, y: 84, scale: 1.02, emotion: 'fierce' })}
          ${hero2 ? drawCharacterFigure(hero2, { x: W - 180, y: 96, scale: 0.88, flip: true, emotion: 'fierce' }) : ''}
        `;
        overlay = drawStarburst(W * 0.54, 62, 54, 34, 11, panel.sfx || 'BOOM!', '#FFD43B', '#141414', -10);
        break;
      }

      case 'BOSS_FIGHT': {
        bg = `
          <defs>
            <pattern id="${id}_ht" width="8" height="8" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="1.6" fill="#141414" opacity="0.16"/>
            </pattern>
          </defs>
          <rect width="${W}" height="${H}" fill="#FFF0F6"/>
          <polygon points="0,0 ${W * 0.56},0 ${W * 0.44},${H} 0,${H}" fill="#D0EBFF"/>
          <polygon points="${W * 0.56},0 ${W},0 ${W},${H} ${W * 0.44},${H}" fill="#FFC9C9"/>
          <rect width="${W}" height="${H}" fill="url(#${id}_ht)"/>
          <line x1="${W * 0.56}" y1="0" x2="${W * 0.44}" y2="${H}" stroke="#141414" stroke-width="5"/>
        `;
        // Boss HP bar
        midground = `
          <g transform="translate(${W - 156}, 16)">
            <rect x="0" y="0" width="140" height="22" rx="4" fill="#141414"/>
            <rect x="4" y="4" width="66" height="14" rx="2" fill="#FF4D4F"/>
            <text x="72" y="15" font-family="'Arial Black', sans-serif" font-size="10" fill="#FFF">BUG HP</text>
          </g>
          <rect x="0" y="${H - 26}" width="${W}" height="26" fill="#212529"/>
        `;
        actors = `
          ${drawCharacterFigure(hero1, { x: isWide ? 82 : 20, y: 84, scale: 1.0, emotion: 'fierce' })}
          ${drawBugMonster(W - (isWide ? 220 : 165), 88, 1.05)}
        `;
        overlay = drawStarburst(W * 0.5, 118, 46, 28, 9, panel.sfx || 'POW!', '#FFD43B', '#141414', 6);
        break;
      }

      case 'MASS_PURGE': {
        bg = `
          <defs>
            <linearGradient id="${id}_sky" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#FFF5F5"/>
              <stop offset="55%" stop-color="#FFA8A8"/>
              <stop offset="100%" stop-color="#C92A2A"/>
            </linearGradient>
            <pattern id="${id}_ht" width="8" height="8" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="1.7" fill="#141414" opacity="0.14"/>
            </pattern>
          </defs>
          <rect width="${W}" height="${H}" fill="url(#${id}_sky)"/>
          <rect width="${W}" height="${H}" fill="url(#${id}_ht)"/>
        `;
        // Dissolving pixel dust drifting right
        let dust = '';
        for (let i = 0; i < 36; i++) {
          const dx = W * 0.42 + rand() * (W * 0.55);
          const dy = 28 + rand() * (H - 64);
          const sz = 5 + rand() * 12;
          const fill = i % 3 === 0 ? '#141414' : i % 2 === 0 ? '#FFF' : '#FFD43B';
          dust += `<rect x="${dx.toFixed(1)}" y="${dy.toFixed(1)}" width="${sz.toFixed(1)}" height="${sz.toFixed(1)}" fill="${fill}" opacity="${(0.35 + rand() * 0.6).toFixed(2)}" transform="rotate(${Math.floor(rand() * 45)} ${dx.toFixed(1)} ${dy.toFixed(1)})"/>`;
        }
        midground = `
          ${dust}
          <g transform="translate(18, 18)">
            <rect x="0" y="0" width="128" height="30" rx="5" fill="#141414"/>
            <text x="64" y="20" text-anchor="middle" font-family="monospace" font-size="14" font-weight="bold" fill="#FF8787">-${(panel.deleted || 0).toLocaleString()} LINES</text>
          </g>
        `;
        const ghostHero = { ...hero1, isDeleted: true };
        actors = drawCharacterFigure(ghostHero, { x: isWide ? 140 : 62, y: 78, scale: 1.05, emotion: 'ghost' });
        overlay = drawStarburst(W - 86, 72, 48, 29, 9, panel.sfx || 'SNAP!', '#FFD43B', '#141414', -12);
        break;
      }

      case 'MIDNIGHT_OIL': {
        bg = `
          <defs>
            <linearGradient id="${id}_night" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#0B132B"/>
              <stop offset="65%" stop-color="#1C2541"/>
              <stop offset="100%" stop-color="#3A506B"/>
            </linearGradient>
          </defs>
          <rect width="${W}" height="${H}" fill="url(#${id}_night)"/>
        `;
        // Stars + Moon + Monitor glow
        let stars = '';
        for (let i = 0; i < 28; i++) {
          const sx = rand() * W;
          const sy = rand() * (H * 0.55);
          const sr = 1 + rand() * 2;
          stars += `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${sr.toFixed(1)}" fill="#FFF9DB" opacity="${(0.4 + rand() * 0.6).toFixed(2)}"/>`;
        }
        midground = `
          ${stars}
          <path d="M${W - 72} 28 A26 26 0 1 0 ${W - 44} 68 A20 20 0 1 1 ${W - 72} 28 Z" fill="#FFE066" stroke="#141414" stroke-width="2.5"/>
          ${drawCodeSkyline(W, H, seed, panel.added, panel.deleted, '#0B132B', 0.65)}
          <!-- Glowing monitor beam -->
          <polygon points="${W * 0.14},${H} ${W * 0.32},112 ${W * 0.64},112 ${W * 0.8},${H}" fill="#63E6BE" opacity="0.16"/>
          <rect x="${W - 148}" y="${H - 50}" width="130" height="32" rx="6" fill="#141414" stroke="#63E6BE" stroke-width="2.5"/>
          <text x="${W - 83}" y="${H - 29}" text-anchor="middle" font-family="monospace" font-size="15" font-weight="bold" fill="#63E6BE">${esc(panel.sfx || '02:00 AM')}</text>
        `;
        const nightHero = { ...hero1, lateNightCommits: Math.max(3, hero1.lateNightCommits || 3) };
        actors = drawCharacterFigure(nightHero, { x: isWide ? 140 : 54, y: 82, scale: 1.02 });
        overlay = `
          <text x="48" y="64" font-family="'Arial Black', sans-serif" font-size="22" fill="#A5D8FF" opacity="0.7" transform="rotate(-14 48 64)">Zzz...</text>
        `;
        break;
      }

      case 'REVERT_TWIST': {
        bg = `
          <defs>
            <pattern id="${id}_ht" width="8" height="8" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="1.6" fill="#141414" opacity="0.15"/>
            </pattern>
          </defs>
          <rect width="${W}" height="${H}" fill="#FFF4E6"/>
          <polygon points="0,${H * 0.25} ${W},0 ${W},${H * 0.72} 0,${H}" fill="#FFD8A8"/>
          <rect width="${W}" height="${H}" fill="url(#${id}_ht)"/>
        `;
        // Giant Rewind comic arrows
        midground = `
          <g transform="translate(${W * 0.56}, 76)" opacity="0.92">
            <polygon points="0,46 58,8 58,84" fill="#FF6B6B" stroke="#141414" stroke-width="4" stroke-linejoin="round"/>
            <polygon points="56,46 114,8 114,84" fill="#FF6B6B" stroke="#141414" stroke-width="4" stroke-linejoin="round"/>
          </g>
          <path d="M36 42 A110 110 0 0 1 ${W - 40} 48" fill="none" stroke="#141414" stroke-width="3" stroke-dasharray="10 8"/>
        `;
        actors = drawCharacterFigure(hero1, { x: isWide ? 110 : 38, y: 84, scale: 1.02, emotion: 'shocked' });
        overlay = drawStarburst(W - 92, 54, 48, 30, 10, panel.sfx || 'REWIND!', '#FFD43B', '#141414', 8);
        break;
      }

      case 'MILESTONE_RELEASE': {
        bg = `
          <defs>
            <linearGradient id="${id}_gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#12B886"/>
              <stop offset="50%" stop-color="#38D9A9"/>
              <stop offset="100%" stop-color="#FFE066"/>
            </linearGradient>
            <pattern id="${id}_ht" width="9" height="9" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="1.5" fill="#141414" opacity="0.12"/>
            </pattern>
          </defs>
          <rect width="${W}" height="${H}" fill="url(#${id}_gold)"/>
          <rect width="${W}" height="${H}" fill="url(#${id}_ht)"/>
          ${drawSpeedLines(W, H, W * 0.5, H * 0.45, 24, '#FFF', 0.25)}
        `;
        // Confetti
        let confetti = '';
        const cColors = ['#FF4D4F', '#FFD43B', '#228BE6', '#FFF', '#7950F2'];
        for (let i = 0; i < 32; i++) {
          const cx = rand() * W;
          const cy = rand() * (H * 0.72);
          confetti += `<rect x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" width="10" height="5" fill="${cColors[i % cColors.length]}" stroke="#141414" stroke-width="1" transform="rotate(${Math.floor(rand() * 180)} ${cx.toFixed(1)} ${cy.toFixed(1)})"/>`;
        }
        midground = `
          ${confetti}
          <rect x="0" y="${H - 34}" width="${W}" height="34" fill="#141414"/>
          <g transform="translate(${W * 0.5 - 110}, 18)">
            <rect x="4" y="4" width="220" height="34" rx="6" fill="#141414"/>
            <rect x="0" y="0" width="220" height="34" rx="6" fill="#FFD43B" stroke="#141414" stroke-width="3"/>
            <text x="110" y="23" text-anchor="middle" font-family="'Arial Black', sans-serif" font-size="14" fill="#141414">★ ${esc(panel.badge || 'RELEASE')} ★</text>
          </g>
        `;
        actors = `
          ${drawCharacterFigure(hero1, { x: W * 0.5 - 74, y: 78, scale: 1.05, emotion: 'proud' })}
          ${hero2 ? drawCharacterFigure(hero2, { x: W * 0.5 + 78, y: 96, scale: 0.88, flip: true }) : ''}
        `;
        overlay = drawStarburst(88, 66, 48, 30, 10, panel.sfx || 'SHIP IT!', '#FF4D4F', '#FFF', -10);
        break;
      }

      default: {
        // CHAPTER_CLIMAX / general kinetic beat
        bg = `
          <defs>
            <linearGradient id="${id}_bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#E7F5FF"/>
              <stop offset="100%" stop-color="#A5D8FF"/>
            </linearGradient>
            <pattern id="${id}_ht" width="8" height="8" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="1.5" fill="#1971C2" opacity="0.16"/>
            </pattern>
          </defs>
          <rect width="${W}" height="${H}" fill="url(#${id}_bg)"/>
          <rect width="${W}" height="${H}" fill="url(#${id}_ht)"/>
          ${drawSpeedLines(W, H, W * 0.35, H * 0.55, 22, '#1971C2', 0.16)}
        `;
        midground = drawCodeSkyline(W, H, seed, panel.added, panel.deleted, '#1864AB', 0.22);
        actors = `
          ${drawCharacterFigure(hero1, { x: isWide ? 140 : 64, y: 80, scale: 1.04 })}
          ${hero2 ? drawCharacterFigure(hero2, { x: W - 175, y: 98, scale: 0.85, flip: true }) : ''}
        `;
        overlay = drawStarburst(W - 84, 62, 46, 28, 9, panel.sfx || 'WHOOSH!', '#FFD43B', '#141414', 8);
        break;
      }
    }

    // Floating File Nameplate Ribbon on bottom-left
    const speakerLabel = hero1.basename || 'repo';
    const nameplate = `
      <g transform="translate(14, ${H - 38})">
        <rect x="3" y="3" width="${Math.min(220, Math.max(115, speakerLabel.length * 9 + 26))}" height="26" rx="4" fill="#141414"/>
        <rect x="0" y="0" width="${Math.min(220, Math.max(115, speakerLabel.length * 9 + 26))}" height="26" rx="4" fill="#FFF9DB" stroke="#141414" stroke-width="2.4"/>
        <text x="12" y="17" font-family="monospace" font-size="12" font-weight="bold" fill="#141414">${esc(speakerLabel.slice(0, 22))}</text>
      </g>
    `;

    return `
      <svg viewBox="0 0 ${W} ${H}" class="panel-scene-svg" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
        ${bg}
        ${midground}
        ${actors}
        ${overlay}
        ${nameplate}
      </svg>
    `;
  }

  // Inseparable Duo Comic Card Art
  function renderDuoArt(duo, charA, charB) {
    const id = uid('duo');
    const a = charA || fallbackCharacter(duo.fileA);
    const b = charB || fallbackCharacter(duo.fileB);
    return `
      <svg viewBox="0 0 360 155" class="duo-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="${id}_dots" width="8" height="8" patternUnits="userSpaceOnUse">
            <circle cx="4" cy="4" r="1.4" fill="#141414" opacity="0.14"/>
          </pattern>
        </defs>
        <rect width="360" height="155" fill="#FFF3BF"/>
        <polygon points="0,0 185,0 165,155 0,155" fill="#D0EBFF"/>
        <polygon points="185,0 360,0 360,155 165,155" fill="#FCC2D7"/>
        <rect width="360" height="155" fill="url(#${id}_dots)"/>
        <!-- Electric Bond Lightning between characters -->
        <polyline points="118,86 154,68 172,92 204,70 242,88" fill="none" stroke="#141414" stroke-width="7" stroke-linejoin="round"/>
        <polyline points="118,86 154,68 172,92 204,70 242,88" fill="none" stroke="#FFD43B" stroke-width="3.5" stroke-linejoin="round"/>
        ${drawCharacterFigure(a, { x: 16, y: 12, scale: 0.88 })}
        ${drawCharacterFigure(b, { x: 222, y: 12, scale: 0.88, flip: true })}
        <!-- Center Bond Badge -->
        <circle cx="180" cy="78" r="24" fill="#141414" transform="translate(3,3)"/>
        <circle cx="180" cy="78" r="24" fill="#FFD43B" stroke="#141414" stroke-width="3"/>
        <text x="180" y="83" text-anchor="middle" font-family="'Arial Black', sans-serif" font-size="14" fill="#141414">${duo.bondStrength}%</text>
      </svg>
    `;
  }

  // Team Cover Banner Illustration (Top 3 protagonists assembled!)
  function renderCoverTeamArt(characters) {
    const id = uid('cov');
    const c0 = characters[0] || fallbackCharacter('core.ts');
    const c1 = characters[1] || fallbackCharacter('app.tsx');
    const c2 = characters[2] || fallbackCharacter('styles.css');
    return `
      <svg viewBox="0 0 380 190" class="cover-team-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="${id}_g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FFD43B"/>
            <stop offset="55%" stop-color="#FF922B"/>
            <stop offset="100%" stop-color="#FF4D4F"/>
          </linearGradient>
          <pattern id="${id}_ht" width="8" height="8" patternUnits="userSpaceOnUse">
            <circle cx="4" cy="4" r="1.6" fill="#141414" opacity="0.15"/>
          </pattern>
        </defs>
        <rect width="380" height="190" fill="url(#${id}_g)"/>
        <rect width="380" height="190" fill="url(#${id}_ht)"/>
        ${drawSpeedLines(380, 190, 190, 110, 26, '#FFF', 0.25)}
        ${drawCharacterFigure(c1, { x: 18, y: 42, scale: 0.9 })}
        ${drawCharacterFigure(c2, { x: 236, y: 42, scale: 0.9, flip: true })}
        ${drawCharacterFigure(c0, { x: 118, y: 20, scale: 1.06, emotion: 'proud' })}
        <rect x="0" y="168" width="380" height="22" fill="#141414"/>
        <text x="190" y="183" text-anchor="middle" font-family="monospace" font-size="11" font-weight="bold" fill="#FFD43B">STARRING: ${esc(c0.basename)} • ${esc(c1.basename)} • ${esc(c2.basename)}</text>
      </svg>
    `;
  }

  global.ComicEngine = {
    renderCharacterAvatar,
    renderComicPanelArt,
    renderDuoArt,
    renderCoverTeamArt,
  };
})(typeof window !== 'undefined' ? window : globalThis);
