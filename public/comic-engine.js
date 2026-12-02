// RepoSaga v2 — Graphic Novel Procedural SVG Comic Engine
// Cel-shaded characters, dynamic action poses, illustrated multi-layer scenes,
// in-scene comic speech bubbles, narrator caption boxes, and 3D inked SFX.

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
    let s = (seed >>> 0) || 4242;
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

  // Word-wrap helper for crisp in-scene comic speech bubbles & narrator boxes
  function wrapText(text, maxChars, maxLines = 3) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    const lines = [];
    let current = '';
    for (const w of words) {
      const next = current ? `${current} ${w}` : w;
      if (next.length > maxChars && current) {
        lines.push(current);
        current = w;
        if (lines.length >= maxLines - 1) break;
      } else {
        current = next;
      }
    }
    if (current) lines.push(current);
    // Append ellipsis if truncated
    const usedWords = lines.join(' ').split(/\s+/).length;
    if (usedWords < words.length && lines.length > 0) {
      lines[lines.length - 1] = lines[lines.length - 1].replace(/[.,!?]*$/, '') + '…';
    }
    return lines.slice(0, maxLines);
  }

  const SUIT_PALETTES = [
    { main: '#E63946', dark: '#9D0208', light: '#FFCCD5', accent: '#FFB703' },
    { main: '#1D6FD8', dark: '#0D3B66', light: '#BDE0FE', accent: '#FFD166' },
    { main: '#06A77D', dark: '#005F4B', light: '#B7F4E0', accent: '#FFD166' },
    { main: '#7209B7', dark: '#3A0CA3', light: '#E0AAFF', accent: '#4CC9F0' },
    { main: '#F77F00', dark: '#B54708', light: '#FFE5B4', accent: '#00B4D8' },
    { main: '#D62872', dark: '#880E4F', light: '#FFCCE1', accent: '#FFD166' },
    { main: '#0096C7', dark: '#023E8A', light: '#CAF0F8', accent: '#FF9F1C' },
    { main: '#588157', dark: '#344E41', light: '#DAD7CD', accent: '#FF6B6B' },
  ];

  const SKIN_TONES = [
    { base: '#FFDFC4', shade: '#E5B293' },
    { base: '#F1C27D', shade: '#D49A57' },
    { base: '#E0AC69', shade: '#BC8444' },
    { base: '#C68642', shade: '#9C6228' },
    { base: '#FCE1D5', shade: '#DFB1A0' },
  ];

  const HAIR_COLORS = ['#1B1B2F', '#4A2C2A', '#B5651D', '#2D3142', '#7F1D1D', '#1E3A8A'];

  function fallbackCharacter(filePath) {
    const clean = filePath || 'index.ts';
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
      archetype: 'Core Hero',
      archetypeIcon: icon,
      commits: 1,
      fixCommits: 0,
      fixRatio: 0,
      lateNightCommits: 0,
      isDeleted: false,
      isProtagonist: false,
      traits: [],
      seed: hashPath(clean),
    };
  }

  // Draw an illustrated cel-shaded comic book hero inside a 180x210 local frame
  // pose: 'heroic' | 'battle' | 'shocked' | 'victory' | 'ghost' | 'desk'
  function drawComicHero(char, { x = 0, y = 0, scale = 1, flip = false, pose = 'heroic', emotion = null } = {}) {
    const c = char || fallbackCharacter('main.ts');
    const seed = (c.seed || hashPath(c.path || 'hero')) >>> 0;
    const pal = SUIT_PALETTES[seed % SUIT_PALETTES.length] || SUIT_PALETTES[0];
    const skin = SKIN_TONES[(seed >>> 3) % SKIN_TONES.length] || SKIN_TONES[0];
    const hair = HAIR_COLORS[(seed >>> 5) % HAIR_COLORS.length] || HAIR_COLORS[0];
    const ink = '#121216';

    const isGhost = !!c.isDeleted || pose === 'ghost';
    const isScarred = (c.fixRatio >= 0.3 && (c.fixCommits || 0) >= 2) || (c.traits || []).includes('BATTLE-SCARRED');
    const isNight = (c.lateNightCommits || 0) >= 2 || (c.traits || []).includes('NIGHT OWL');
    const isKing = !!c.isProtagonist;
    const icon = c.archetypeIcon || 'spark';

    const suitMain = isGhost ? '#A5D8FF' : pal.main;
    const suitDark = isGhost ? '#74C0FC' : pal.dark;
    const capeCol = isGhost ? '#D0EBFF' : pal.accent;
    const skinBase = isGhost ? '#E7F5FF' : skin.base;
    const skinShade = isGhost ? '#BAE6FD' : skin.shade;

    const tilt = pose === 'battle' ? 8 : pose === 'shocked' ? -10 : 0;
    const opacity = isGhost ? '0.82' : '1';

    let p = [];

    // Ground comic ink shadow
    if (!isGhost && pose !== 'desk') {
      p.push(`<ellipse cx="90" cy="196" rx="46" ry="9" fill="#121216" opacity="0.28"/>`);
    }

    // Ghost ethereal glow + golden halo
    if (isGhost) {
      p.push(`
        <ellipse cx="90" cy="106" rx="64" ry="82" fill="#74C0FC" opacity="0.2"/>
        <ellipse cx="90" cy="14" rx="25" ry="6.5" fill="none" stroke="#FFD166" stroke-width="4"/>
      `);
    }

    // Billowing multi-fold Comic Cape (cel-shaded!)
    const capePath = pose === 'battle'
      ? 'M60 96 C26 112 6 144 4 176 C36 162 62 172 90 166 C116 172 138 158 154 170 C142 136 130 112 118 96 Z'
      : 'M58 96 C32 122 18 156 14 186 C46 176 70 184 90 176 C110 184 134 176 166 186 C162 156 148 122 122 96 Z';
    p.push(`
      <path d="${capePath}" fill="${capeCol}" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M58 96 C40 126 30 156 26 181 C42 175 56 178 68 176 C66 146 68 118 72 96 Z" fill="#121216" opacity="0.16"/>
    `);

    // Legs & Boots (or Ghost Wispy Tail)
    if (isGhost) {
      p.push(`
        <path d="M58 144 L122 144 L132 192 Q114 176 100 192 Q86 176 72 192 Q58 176 48 192 Z"
          fill="${suitMain}" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round"/>
      `);
    } else if (pose !== 'desk') {
      p.push(`
        <!-- Left & Right legs in dynamic stance -->
        <path d="M66 146 L54 192 L74 192 L84 154 Z" fill="${suitDark}" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M114 146 L126 192 L106 192 L96 154 Z" fill="${suitMain}" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round"/>
        <!-- Hero boots -->
        <path d="M50 182 L75 182 L75 196 L44 196 Q44 184 50 182 Z" fill="${ink}"/>
        <path d="M105 182 L130 182 Q136 184 136 196 L105 196 Z" fill="${ink}"/>
        <rect x="52" y="182" width="22" height="5" fill="${pal.accent}"/>
        <rect x="106" y="182" width="22" height="5" fill="${pal.accent}"/>
      `);
    }

    // Athletic Comic Torso with Cel-Shading & Shoulder Pauldrons
    p.push(`
      <path d="M54 96 L126 96 L118 152 L62 152 Z" fill="${suitMain}" stroke="${ink}" stroke-width="3.8" stroke-linejoin="round"/>
      <!-- Cel-shaded left torso shadow -->
      <path d="M54 96 L82 96 L78 152 L62 152 Z" fill="${suitDark}" opacity="0.55"/>
      <!-- Highlight rib crease -->
      <path d="M104 104 L116 104 L112 132 L104 132 Z" fill="#FFF" opacity="0.18"/>
      <!-- Shoulder pads -->
      <ellipse cx="55" cy="100" rx="14" ry="10" fill="${suitDark}" stroke="${ink}" stroke-width="3.2"/>
      <ellipse cx="125" cy="100" rx="14" ry="10" fill="${suitMain}" stroke="${ink}" stroke-width="3.2"/>
      <!-- Utility Belt -->
      <rect x="61" y="138" width="58" height="12" fill="${ink}"/>
      <polygon points="81,135 99,135 103,144 99,153 81,153 77,144" fill="${pal.accent}" stroke="${ink}" stroke-width="2.5"/>
    `);

    // Chest Emblem by Archetype
    const emblems = {
      spark: `<polygon points="90,101 82,116 91,116 86,130 100,112 91,112" fill="${pal.accent}" stroke="${ink}" stroke-width="2"/>`,
      shield: `<path d="M79 103 L101 103 L98 122 L90 129 L82 122 Z" fill="${pal.accent}" stroke="${ink}" stroke-width="2.2"/>`,
      wand: `<polygon points="90,101 94,111 104,111 96,118 99,128 90,122 81,128 84,118 76,111 86,111" fill="${pal.accent}" stroke="${ink}" stroke-width="2"/>`,
      brush: `<circle cx="90" cy="115" r="10" fill="${pal.accent}" stroke="${ink}" stroke-width="2.2"/><circle cx="90" cy="115" r="3.5" fill="${ink}"/>`,
      vault: `<circle cx="90" cy="111" r="6" fill="${pal.accent}" stroke="${ink}" stroke-width="2"/><polygon points="86,115 94,115 96,127 84,127" fill="${pal.accent}" stroke="${ink}" stroke-width="2"/>`,
      gear: `<circle cx="90" cy="115" r="9" fill="none" stroke="${pal.accent}" stroke-width="5" stroke-dasharray="5 3"/>`,
      sword: `<polygon points="90,101 95,121 90,128 85,121" fill="${pal.accent}" stroke="${ink}" stroke-width="2"/>`,
      scroll: `<rect x="79" y="105" width="22" height="18" rx="2" fill="#FFF9DB" stroke="${ink}" stroke-width="2.2"/>`,
      orb: `<circle cx="90" cy="115" r="9" fill="${pal.light}" stroke="${ink}" stroke-width="2.2"/>`,
    };
    p.push(emblems[icon] || emblems.spark);

    // Expressive Arms + Held Archetype Prop
    if (pose === 'victory') {
      p.push(`
        <path d="M54 102 L32 68 L44 54" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M54 102 L32 68 L44 54" fill="none" stroke="${suitDark}" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="44" cy="52" r="9" fill="${pal.accent}" stroke="${ink}" stroke-width="3"/>
        <path d="M126 102 L148 68 L136 54" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M126 102 L148 68 L136 54" fill="none" stroke="${suitMain}" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="136" cy="52" r="9" fill="${pal.accent}" stroke="${ink}" stroke-width="3"/>
      `);
    } else if (pose === 'shocked') {
      p.push(`
        <path d="M54 104 L30 88 L34 68" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M54 104 L30 88 L34 68" fill="none" stroke="${suitDark}" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M126 104 L152 88 L146 68" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M126 104 L152 88 L146 68" fill="none" stroke="${suitMain}" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
      `);
    } else if (pose === 'battle') {
      // Back arm braced, front arm thrusting weapon/tool forward!
      p.push(`
        <path d="M54 102 L30 120 L40 134" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M54 102 L30 120 L40 134" fill="none" stroke="${suitDark}" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M126 102 L156 108 L166 96" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M126 102 L156 108 L166 96" fill="none" stroke="${suitMain}" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Glowing Energy Blade / Shield Buster -->
        <polygon points="164,96 206,66 196,86 172,102" fill="#4CC9F0" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="166" cy="96" r="8" fill="${pal.accent}" stroke="${ink}" stroke-width="2.8"/>
      `);
    } else {
      // Confident heroic pose (left hand on hip, right hand holding signature prop or mug)
      p.push(`
        <path d="M54 102 L36 122 L54 138" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M54 102 L36 122 L54 138" fill="none" stroke="${suitDark}" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M126 102 L146 122 L138 140" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M126 102 L146 122 L138 140" fill="none" stroke="${suitMain}" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="138" cy="140" r="8" fill="${pal.accent}" stroke="${ink}" stroke-width="2.6"/>
      `);
      // Prop in right hand based on archetype / night owl
      if (isNight && !isGhost) {
        p.push(`
          <g transform="translate(132, 122)">
            <rect x="0" y="6" width="18" height="20" rx="3" fill="#FFF9DB" stroke="${ink}" stroke-width="2.8"/>
            <path d="M18 11 C25 11 25 21 18 21" fill="none" stroke="${ink}" stroke-width="2.8"/>
            <path d="M6 2 Q9 -4 6 -8 M12 2 Q15 -4 12 -8" fill="none" stroke="#FFF" stroke-width="2.2" stroke-linecap="round"/>
          </g>
        `);
      } else if (icon === 'shield') {
        p.push(`
          <g transform="translate(128, 114)">
            <path d="M0 0 L28 0 L26 26 L14 38 L2 26 Z" fill="${pal.accent}" stroke="${ink}" stroke-width="3"/>
            <path d="M8 16 L13 22 L22 10" fill="none" stroke="#06A77D" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
          </g>
        `);
      } else if (icon === 'brush') {
        p.push(`
          <g transform="translate(136, 108) rotate(24)">
            <rect x="0" y="14" width="7" height="28" rx="2" fill="#8D5524" stroke="${ink}" stroke-width="2.2"/>
            <path d="M-2 14 C-4 2 11 2 9 14 Z" fill="#4CC9F0" stroke="${ink}" stroke-width="2.2"/>
          </g>
        `);
      }
    }

    // Comic Neck & Jawed Head with Cel-Shadow
    p.push(`<rect x="81" y="84" width="18" height="14" fill="${skinShade}" stroke="${ink}" stroke-width="3"/>`);

    if (icon === 'orb') {
      p.push(`
        <line x1="90" y1="22" x2="90" y2="38" stroke="${ink}" stroke-width="4"/>
        <circle cx="90" cy="19" r="6" fill="${pal.accent}" stroke="${ink}" stroke-width="3"/>
        <rect x="54" y="36" width="72" height="54" rx="12" fill="${pal.light}" stroke="${ink}" stroke-width="3.8"/>
        <rect x="62" y="45" width="56" height="34" rx="6" fill="#121216"/>
      `);
    } else {
      // Sculpted comic hero head (cheekbones + chin, NOT a plain circle!)
      p.push(`
        <path d="M58 58 C58 32 122 32 122 58 L119 76 C117 87 104 94 90 94 C76 94 63 87 61 76 Z"
          fill="${skinBase}" stroke="${ink}" stroke-width="3.8" stroke-linejoin="round"/>
        <!-- Cel-shaded left cheek shadow -->
        <path d="M58 58 C58 38 76 34 84 34 C76 46 74 72 86 93 C74 92 63 86 61 76 Z" fill="${skinShade}" opacity="0.65"/>
        <!-- Ears -->
        <path d="M58 62 C52 62 52 74 59 75" fill="${skinShade}" stroke="${ink}" stroke-width="3"/>
        <path d="M122 62 C128 62 128 74 121 75" fill="${skinBase}" stroke="${ink}" stroke-width="3"/>
      `);
    }

    // Dynamic Hair & Archetype Headgear
    if (icon === 'wand') {
      p.push(`
        <path d="M44 48 Q90 36 136 48 L96 4 Z" fill="${suitMain}" stroke="${ink}" stroke-width="3.8" stroke-linejoin="round"/>
        <path d="M58 43 Q90 36 122 43" fill="none" stroke="${pal.accent}" stroke-width="5"/>
      `);
    } else if (icon === 'brush') {
      p.push(`
        <path d="M52 46 C48 20 118 14 130 40 C114 48 68 50 52 46 Z" fill="${suitMain}" stroke="${ink}" stroke-width="3.8"/>
        <path d="M90 24 L95 14" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>
      `);
    } else if (icon === 'shield' || icon === 'sword') {
      p.push(`
        <path d="M56 58 C54 24 126 24 124 58 L114 49 L90 56 L66 49 Z" fill="${suitMain}" stroke="${ink}" stroke-width="3.8" stroke-linejoin="round"/>
        <path d="M84 28 Q90 4 112 18 Q100 28 96 32 Z" fill="${pal.accent}" stroke="${ink}" stroke-width="3"/>
      `);
    } else if (icon === 'gear') {
      p.push(`
        <path d="M56 54 C58 26 122 26 124 54 L112 42 L90 46 L68 42 Z" fill="${hair}" stroke="${ink}" stroke-width="3"/>
        <rect x="54" y="34" width="72" height="12" rx="4" fill="#343A40" stroke="${ink}" stroke-width="2.8"/>
        <circle cx="74" cy="40" r="11" fill="#FFB703" stroke="${ink}" stroke-width="3"/>
        <circle cx="106" cy="40" r="11" fill="#FFB703" stroke="${ink}" stroke-width="3"/>
        <circle cx="74" cy="40" r="6" fill="#90E0EF"/>
        <circle cx="106" cy="40" r="6" fill="#90E0EF"/>
      `);
    } else if (icon === 'vault') {
      p.push(`
        <path d="M50 78 C46 22 134 22 130 78 C120 48 108 38 90 38 C72 38 60 48 50 78 Z" fill="${suitMain}" stroke="${ink}" stroke-width="3.8"/>
      `);
    } else if (icon !== 'orb') {
      // Spiky indie-comic hair with highlight streak
      p.push(`
        <path d="M55 56 C52 28 76 18 94 22 C112 20 128 32 125 56 L116 44 L106 50 L96 38 L82 48 L72 40 Z"
          fill="${hair}" stroke="${ink}" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M74 28 Q92 22 108 30" fill="none" stroke="#FFF" stroke-width="2.5" opacity="0.35" stroke-linecap="round"/>
      `);
    }

    // Golden Protagonist Crown
    if (isKing && !isGhost) {
      p.push(`
        <polygon points="68,30 72,9 84,22 90,5 96,22 108,9 112,30"
          fill="#FFD166" stroke="${ink}" stroke-width="3.2" stroke-linejoin="round"/>
        <circle cx="90" cy="21" r="3.5" fill="#E63946"/>
      `);
    }

    // Expressive Comic Face (eyes, brows, nose bridge, mouth)
    const emo = emotion || (isGhost ? 'ghost' : pose === 'battle' || isScarred ? 'fierce' : pose === 'shocked' ? 'shocked' : 'confident');
    const eyeFill = icon === 'orb' ? '#4CC9F0' : ink;

    if (emo === 'ghost') {
      p.push(`
        <path d="M72 62 Q78 55 84 62" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M96 62 Q102 55 108 62" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/>
        <ellipse cx="90" cy="78" rx="6" ry="5" fill="${ink}"/>
      `);
    } else if (emo === 'shocked') {
      p.push(`
        <circle cx="77" cy="63" r="6.5" fill="#FFF" stroke="${ink}" stroke-width="2.8"/>
        <circle cx="77" cy="63" r="2.2" fill="${ink}"/>
        <circle cx="103" cy="63" r="6.5" fill="#FFF" stroke="${ink}" stroke-width="2.8"/>
        <circle cx="103" cy="63" r="2.2" fill="${ink}"/>
        <path d="M70 52 Q77 48 84 53 M96 53 Q103 48 110 52" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="90" cy="80" rx="7" ry="8.5" fill="${ink}"/>
        <path d="M129 44 Q138 56 129 63 Q120 56 129 44 Z" fill="#4CC9F0" stroke="${ink}" stroke-width="2.2"/>
      `);
    } else if (emo === 'fierce') {
      p.push(`
        <polygon points="69,59 85,63 73,68" fill="#FFF" stroke="${ink}" stroke-width="2.2"/>
        <circle cx="77" cy="64" r="2.6" fill="${eyeFill}"/>
        <polygon points="111,59 95,63 107,68" fill="#FFF" stroke="${ink}" stroke-width="2.2"/>
        <circle cx="103" cy="64" r="2.6" fill="${eyeFill}"/>
        <line x1="68" y1="54" x2="86" y2="60" stroke="${ink}" stroke-width="3.8" stroke-linecap="round"/>
        <line x1="112" y1="54" x2="94" y2="60" stroke="${ink}" stroke-width="3.8" stroke-linecap="round"/>
        <path d="M78 80 Q90 73 102 80 L98 83 Q90 78 82 83 Z" fill="#FFF" stroke="${ink}" stroke-width="2.4"/>
      `);
    } else if (emo === 'tired') {
      p.push(`
        <rect x="70" y="61" width="14" height="5" rx="2" fill="${eyeFill}"/>
        <rect x="96" y="61" width="14" height="5" rx="2" fill="${eyeFill}"/>
        <path d="M71 70 Q77 73 83 70 M97 70 Q103 73 109 70" fill="none" stroke="#6C757D" stroke-width="2" stroke-linecap="round"/>
        <path d="M80 81 Q90 79 100 82" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>
      `);
    } else {
      // Confident heroic smirk
      p.push(`
        <ellipse cx="77" cy="63" rx="4.5" ry="5.5" fill="${eyeFill}"/>
        <ellipse cx="103" cy="63" rx="4.5" ry="5.5" fill="${eyeFill}"/>
        <circle cx="78.5" cy="61" r="1.7" fill="#FFF"/>
        <circle cx="104.5" cy="61" r="1.7" fill="#FFF"/>
        <path d="M70 55 Q77 52 84 55 M96 55 Q103 52 110 55" fill="none" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M77 77 Q90 86 105 76" fill="none" stroke="${icon === 'orb' ? '#4CC9F0' : ink}" stroke-width="3.2" stroke-linecap="round"/>
      `);
    }

    // Scholar Glasses
    if (icon === 'scroll') {
      p.push(`
        <rect x="67" y="56" width="19" height="14" rx="4" fill="none" stroke="${ink}" stroke-width="2.8"/>
        <rect x="94" y="56" width="19" height="14" rx="4" fill="none" stroke="${ink}" stroke-width="2.8"/>
        <line x1="86" y1="63" x2="94" y2="63" stroke="${ink}" stroke-width="2.8"/>
      `);
    }

    // Battle-Scarred Band-Aid
    if (isScarred && icon !== 'orb') {
      p.push(`
        <g transform="translate(107, 72) rotate(-20)">
          <rect x="-10" y="-4" width="20" height="8" rx="2.5" fill="#FFF3BF" stroke="${ink}" stroke-width="2"/>
          <line x1="-3" y1="-3.5" x2="-3" y2="3.5" stroke="#E67700" stroke-width="1.4"/>
          <line x1="3" y1="-3.5" x2="3" y2="3.5" stroke="#E67700" stroke-width="1.4"/>
        </g>
      `);
    }

    const baseTransform = flip
      ? `translate(${x + 180 * scale}, ${y}) scale(${-scale}, ${scale})`
      : `translate(${x}, ${y}) scale(${scale})`;

    return `<g transform="${baseTransform}" opacity="${opacity}"><g transform="rotate(${tilt} 90 120)">${p.join('')}</g></g>`;
  }

  // In-scene Comic Speech Bubble with curved comic tail & speaker tag!
  function drawSpeechBubble({ x, y, width, text, speaker, tailX, tailY, align = 'left' }) {
    const lines = wrapText(text, Math.max(16, Math.floor((width - 26) / 7.2)), 3);
    const lineH = 16;
    const padY = 12;
    const hasSpeaker = !!speaker;
    const h = padY * 2 + lines.length * lineH + (hasSpeaker ? 12 : 0);
    const rx = x;
    const ry = y;
    const baseTailX = Math.max(rx + 22, Math.min(rx + width - 22, align === 'right' ? rx + width - 40 : rx + 40));

    const textEls = lines
      .map((ln, idx) => {
        const ty = ry + padY + (hasSpeaker ? 13 : 0) + 12 + idx * lineH;
        return `<text x="${rx + 14}" y="${ty}" font-family="'Comic Neue', 'Trebuchet MS', 'Segoe UI', sans-serif" font-size="13.5" font-weight="700" fill="#121216">${esc(ln)}</text>`;
      })
      .join('');

    return `
      <g class="svg-speech-bubble">
        <!-- Ink Drop Shadow -->
        <rect x="${rx + 4}" y="${ry + 4}" width="${width}" height="${h}" rx="16" fill="#121216"/>
        <!-- Curved Comic Tail -->
        <path d="M${baseTailX - 10} ${ry + h - 4} Q${(baseTailX + tailX) / 2 - 4} ${(ry + h + tailY) / 2} ${tailX} ${tailY} Q${(baseTailX + tailX) / 2 + 12} ${(ry + h + tailY) / 2 - 6} ${baseTailX + 12} ${ry + h - 4} Z"
          fill="#FFFFFF" stroke="#121216" stroke-width="3" stroke-linejoin="round"/>
        <!-- Bubble Body -->
        <rect x="${rx}" y="${ry}" width="${width}" height="${h}" rx="16" fill="#FFFFFF" stroke="#121216" stroke-width="3"/>
        <!-- Cover seam where tail meets bubble -->
        <rect x="${baseTailX - 9}" y="${ry + h - 7}" width="20" height="6" fill="#FFFFFF"/>
        ${hasSpeaker ? `<text x="${rx + 14}" y="${ry + 18}" font-family="'Bangers', 'Impact', sans-serif" font-size="11.5" letter-spacing="0.9" fill="#E63946">${esc(speaker.toUpperCase())}:</text>` : ''}
        ${textEls}
      </g>
    `;
  }

  // Yellow Comic Narrator Caption Box pinned inside top-left of the panel!
  function drawNarratorBox(text, maxW) {
    if (!text) return '';
    const lines = wrapText(text.toUpperCase(), Math.max(24, Math.floor((maxW - 24) / 7.5)), 2);
    const boxW = Math.min(maxW, Math.max(190, Math.max(...lines.map((l) => l.length)) * 7.6 + 26));
    const boxH = 14 + lines.length * 16;
    const tEls = lines
      .map(
        (ln, i) =>
          `<text x="20" y="${26 + i * 16}" font-family="'Comic Neue', 'Trebuchet MS', sans-serif" font-size="12" font-weight="900" letter-spacing="0.4" fill="#121216">${esc(ln)}</text>`
      )
      .join('');
    return `
      <g>
        <rect x="12" y="12" width="${boxW}" height="${boxH}" fill="#121216"/>
        <rect x="8" y="8" width="${boxW}" height="${boxH}" fill="#FFE066" stroke="#121216" stroke-width="3"/>
        ${tEls}
      </g>
    `;
  }

  // 3D Extruded Comic SFX Starburst
  function drawComicSFX(cx, cy, text, { fill = '#FFD166', strokeText = '#121216', burstFill = '#FF4D4F', rotate = -9, scale = 1 } = {}) {
    const spikes = 11;
    const rOut = 58 * scale;
    const rIn = 35 * scale;
    const pts = [];
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? rOut : rIn;
      const a = (Math.PI * i) / spikes - Math.PI / 2;
      pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
    }
    const label = String(text || 'POW!').toUpperCase();
    const fSize = Math.round((label.length > 7 ? 17 : 22) * scale);
    return `
      <g transform="rotate(${rotate} ${cx} ${cy})">
        <polygon points="${pts.join(' ')}" fill="#121216" transform="translate(5,5)"/>
        <polygon points="${pts.join(' ')}" fill="${burstFill}" stroke="#121216" stroke-width="3.2" stroke-linejoin="round"/>
        <!-- 3D Extruded Comic Text -->
        <text x="${cx + 2.5}" y="${cy + fSize * 0.34 + 2.5}" text-anchor="middle" font-family="'Bangers', 'Impact', 'Arial Black', sans-serif" font-size="${fSize}" letter-spacing="1.4" fill="#121216">${esc(label)}</text>
        <text x="${cx}" y="${cy + fSize * 0.34}" text-anchor="middle" font-family="'Bangers', 'Impact', 'Arial Black', sans-serif" font-size="${fSize}" letter-spacing="1.4" fill="${fill}" stroke="${strokeText}" stroke-width="1.4" paint-order="stroke">${esc(label)}</text>
      </g>
    `;
  }

  // Detailed Cel-Shaded Bug Kaiju Monster for BOSS_FIGHT
  function drawBugKaiju(x, y, scale = 1) {
    const ink = '#121216';
    return `
      <g transform="translate(${x}, ${y}) scale(${scale})">
        <!-- Spiky armored legs -->
        <path d="M32 76 L0 56 L-6 82 M28 98 L-4 98 L-6 122 M36 118 L8 136 L14 156" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M128 76 L160 56 L166 82 M132 98 L164 98 L166 122 M124 118 L152 136 L146 156" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Crackling Antennae -->
        <path d="M58 34 Q42 4 18 14 M102 34 Q118 4 142 14" fill="none" stroke="${ink}" stroke-width="5.5" stroke-linecap="round"/>
        <circle cx="18" cy="14" r="7" fill="#FF3366" stroke="${ink}" stroke-width="3"/>
        <circle cx="142" cy="14" r="7" fill="#FF3366" stroke="${ink}" stroke-width="3"/>
        <!-- Armored Carapace with Cel-Shading -->
        <ellipse cx="80" cy="92" rx="54" ry="56" fill="#23253A" stroke="${ink}" stroke-width="4.5"/>
        <path d="M36 62 C52 38 108 38 124 62 C104 50 56 50 36 62 Z" fill="#43486B"/>
        <path d="M28 84 Q80 68 132 84" fill="none" stroke="#FF3366" stroke-width="5"/>
        <line x1="80" y1="68" x2="80" y2="146" stroke="${ink}" stroke-width="4"/>
        <!-- Glitch Pixels on shell -->
        <rect x="42" y="88" width="22" height="9" fill="#FF3366" stroke="${ink}" stroke-width="2.2"/>
        <rect x="96" y="106" width="20" height="9" fill="#FFD166" stroke="${ink}" stroke-width="2.2"/>
        <rect x="102" y="84" width="12" height="7" fill="#4CC9F0" stroke="${ink}" stroke-width="2"/>
        <!-- Glowing Crimson Compound Eyes -->
        <polygon points="44,48 73,59 50,68" fill="#FF3366" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
        <polygon points="116,48 87,59 110,68" fill="#FF3366" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
        <polygon points="52,54 62,58 55,61" fill="#FFF"/>
        <polygon points="108,54 98,58 105,61" fill="#FFF"/>
        <!-- Serrated Mandibles -->
        <path d="M52 126 L62 115 L71 128 L80 115 L89 128 L98 115 L108 126" fill="#FFF" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
      </g>
    `;
  }

  function drawCitySkyline(W, H, seed, baseColor = '#181A2A', windowColor = '#FFD166') {
    const rand = seededRand(seed);
    let out = '';
    let x = -8;
    while (x < W + 10) {
      const bw = 28 + Math.floor(rand() * 40);
      const bh = 55 + Math.floor(rand() * 98);
      out += `<rect x="${x}" y="${H - bh}" width="${bw}" height="${bh}" fill="${baseColor}" stroke="#121216" stroke-width="2.2"/>`;
      // Rooftop antenna or water tower occasionally
      if (rand() > 0.65) {
        out += `<line x1="${x + bw * 0.5}" y1="${H - bh}" x2="${x + bw * 0.5}" y2="${H - bh - 18}" stroke="#121216" stroke-width="2.5"/>`;
      }
      // Lit comic windows
      for (let wy = H - bh + 12; wy < H - 24; wy += 16) {
        for (let wx = x + 6; wx < x + bw - 10; wx += 11) {
          if (rand() > 0.45) {
            out += `<rect x="${wx}" y="${wy}" width="5" height="8" fill="${windowColor}" opacity="${(0.45 + rand() * 0.5).toFixed(2)}"/>`;
          }
        }
      }
      x += bw - 3;
    }
    return out;
  }

  function drawSpeedLines(W, H, cx, cy, count, color = '#121216', opacity = 0.16) {
    let out = '';
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r1 = 80 + (i % 3) * 28;
      const r2 = Math.max(W, H) * 1.15;
      out += `<line x1="${(cx + Math.cos(a) * r1).toFixed(1)}" y1="${(cy + Math.sin(a) * r1).toFixed(1)}" x2="${(cx + Math.cos(a) * r2).toFixed(1)}" y2="${(cy + Math.sin(a) * r2).toFixed(1)}" stroke="${color}" stroke-width="${i % 3 === 0 ? 3 : 1.3}" opacity="${opacity}"/>`;
    }
    return out;
  }

  // =========================================================================
  // FULL GRAPHIC-NOVEL PANEL SCENE COMPOSER
  // =========================================================================
  function renderComicPanelArt(panel, charactersByPath) {
    const id = uid('gp');
    const isWide = panel.layout === 'wide';
    const W = isWide ? 760 : 460;
    const H = 350;
    const seed = hashPath((panel.commitHash || '') + (panel.headline || ''));
    const rand = seededRand(seed);

    const featured = (panel.featuredFiles || []).map((fp) => charactersByPath.get(fp) || fallbackCharacter(fp));
    const hero1 = featured[0] || fallbackCharacter(panel.speakerFile || 'main.ts');
    const hero2 = featured[1] || null;

    // Normalize dialogue lines
    const dialogue = Array.isArray(panel.dialogue) && panel.dialogue.length > 0
      ? panel.dialogue
      : [{ speaker: hero1.basename, text: panel.speechBubble || panel.rawMessage || '' }];

    let bg = '';
    let midground = '';
    let actors = '';
    let sfx = '';
    let bubbles = '';

    // Hero anchor points so speech bubble tails aim right at them!
    let h1HeadX = isWide ? 245 : 145;
    let h1HeadY = 175;
    let h2HeadX = isWide ? 555 : 335;
    let h2HeadY = 185;

    switch (panel.type) {
      case 'GENESIS': {
        bg = `
          <defs>
            <linearGradient id="${id}_sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#FF6B35"/>
              <stop offset="48%" stop-color="#FFB703"/>
              <stop offset="100%" stop-color="#FFF3B0"/>
            </linearGradient>
            <pattern id="${id}_ht" width="8" height="8" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="1.6" fill="#9D0208" opacity="0.16"/>
            </pattern>
          </defs>
          <rect width="${W}" height="${H}" fill="url(#${id}_sky)"/>
          <rect width="${W}" height="${H}" fill="url(#${id}_ht)"/>
          <circle cx="${W * 0.5}" cy="${H * 0.85}" r="145" fill="#FFF9DB" stroke="#121216" stroke-width="4"/>
          ${drawSpeedLines(W, H, W * 0.5, H * 0.85, 32, '#E85D04', 0.22)}
        `;
        midground = `
          ${drawCitySkyline(W, H - 24, seed, '#2B2D42', '#FFD166')}
          <!-- Rooftop concrete parapet + glowing terminal hologram -->
          <rect x="0" y="${H - 42}" width="${W}" height="42" fill="#1B1D29" stroke="#121216" stroke-width="3.5"/>
          <polygon points="${W * 0.5 - 70},${H - 42} ${W * 0.5 - 110},135 ${W * 0.5 + 110},135 ${W * 0.5 + 70},${H - 42}" fill="#4CC9F0" opacity="0.18"/>
          <text x="${W - 18}" y="${H - 16}" text-anchor="end" font-family="monospace" font-size="13" font-weight="bold" fill="#63E6BE">&gt; git init &amp;&amp; commit #1 (+${(panel.added || 0).toLocaleString()} lines)</text>
        `;
        h1HeadX = isWide ? 245 : 150;
        h2HeadX = isWide ? 525 : 325;
        actors = `
          ${drawComicHero(hero1, { x: h1HeadX - 90, y: 138, scale: 1.0, pose: 'heroic', emotion: 'confident' })}
          ${hero2 ? drawComicHero(hero2, { x: h2HeadX - 85, y: 150, scale: 0.92, flip: true, pose: 'heroic' }) : ''}
        `;
        sfx = drawComicSFX(W - 92, 82, panel.sfx || 'KRA-ZAP!', { fill: '#FFF', burstFill: '#E63946', rotate: 10, scale: 0.95 });
        break;
      }

      case 'MIDNIGHT_OIL': {
        bg = `
          <defs>
            <linearGradient id="${id}_night" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#070B1E"/>
              <stop offset="60%" stop-color="#14213D"/>
              <stop offset="100%" stop-color="#1E3A5F"/>
            </linearGradient>
            <pattern id="${id}_ht" width="8" height="8" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="1.4" fill="#4CC9F0" opacity="0.1"/>
            </pattern>
          </defs>
          <rect width="${W}" height="${H}" fill="url(#${id}_night)"/>
          <rect width="${W}" height="${H}" fill="url(#${id}_ht)"/>
        `;
        // Window frame + starry skyline + moon + authentic cluttered dev desk with dual monitors!
        let stars = '';
        for (let i = 0; i < 30; i++) {
          stars += `<circle cx="${(rand() * W).toFixed(1)}" cy="${(rand() * 165).toFixed(1)}" r="${(1 + rand() * 1.8).toFixed(1)}" fill="#FFF9DB" opacity="${(0.45 + rand() * 0.55).toFixed(2)}"/>`;
        }
        midground = `
          ${stars}
          <!-- Giant Moon -->
          <path d="M${W - 68} 28 A28 28 0 1 0 ${W - 36} 72 A21 21 0 1 1 ${W - 68} 28 Z" fill="#FFE066" stroke="#121216" stroke-width="2.5"/>
          ${drawCitySkyline(W, H - 72, seed, '#090D1F', '#FFD166')}
          <!-- Window mullions -->
          <line x1="${W * 0.5}" y1="0" x2="${W * 0.5}" y2="${H - 72}" stroke="#121216" stroke-width="6"/>
          <line x1="0" y1="145" x2="${W}" y2="145" stroke="#121216" stroke-width="5"/>
          <!-- Cyan monitor glow cone onto hero -->
          <polygon points="${W - 145},${H - 68} 105,125 265,125 ${W - 45},${H - 68}" fill="#4CC9F0" opacity="0.2"/>
        `;
        h1HeadX = isWide ? 240 : 145;
        actors = `
          ${drawComicHero({ ...hero1, lateNightCommits: 5 }, { x: h1HeadX - 88, y: 138, scale: 1.0, pose: 'desk', emotion: 'tired' })}
          <!-- Foreground Cluttered Desk + Dual Monitors + Digital Clock -->
          <rect x="0" y="${H - 74}" width="${W}" height="74" fill="#1F2433" stroke="#121216" stroke-width="4"/>
          <rect x="0" y="${H - 74}" width="${W}" height="10" fill="#343A50"/>
          <!-- Glowing Monitor right -->
          <g transform="translate(${W - 165}, ${H - 154})">
            <rect x="0" y="0" width="136" height="82" rx="6" fill="#0B132B" stroke="#121216" stroke-width="4"/>
            <rect x="8" y="8" width="120" height="66" rx="3" fill="#0F2942"/>
            <rect x="16" y="18" width="66" height="5" fill="#4CC9F0"/>
            <rect x="16" y="29" width="96" height="5" fill="#63E6BE"/>
            <rect x="26" y="40" width="74" height="5" fill="#FFD166"/>
            <rect x="16" y="51" width="84" height="5" fill="#FF6B6B"/>
            <rect x="56" y="82" width="24" height="14" fill="#121216"/>
            <rect x="38" y="94" width="60" height="7" rx="2" fill="#121216"/>
          </g>
          <!-- Glowing Red Alarm Clock -->
          <g transform="translate(20, ${H - 62})">
            <rect x="0" y="0" width="116" height="36" rx="5" fill="#121216" stroke="#FF4D4F" stroke-width="2.5"/>
            <text x="58" y="24" text-anchor="middle" font-family="monospace" font-size="16" font-weight="bold" fill="#FF4D4F">${esc(panel.sfx || '02:41 AM')}</text>
          </g>
          <!-- Coffee Mug on desk -->
          <g transform="translate(${W - 210}, ${H - 96})">
            <rect x="0" y="6" width="22" height="24" rx="3" fill="#FFF9DB" stroke="#121216" stroke-width="3"/>
            <path d="M22 12 C30 12 30 24 22 24" fill="none" stroke="#121216" stroke-width="3"/>
            <path d="M7 2 Q10 -6 7 -12 M15 2 Q18 -6 15 -12" fill="none" stroke="#FFF" stroke-width="2.5" stroke-linecap="round"/>
          </g>
        `;
        break;
      }

      case 'BOSS_FIGHT': {
        bg = `
          <defs>
            <pattern id="${id}_ht" width="7" height="7" patternUnits="userSpaceOnUse">
              <circle cx="3.5" cy="3.5" r="1.5" fill="#121216" opacity="0.16"/>
            </pattern>
          </defs>
          <rect width="${W}" height="${H}" fill="#FFE3E3"/>
          <polygon points="0,0 ${W * 0.56},0 ${W * 0.42},${H} 0,${H}" fill="#BDE0FE"/>
          <polygon points="${W * 0.56},0 ${W},0 ${W},${H} ${W * 0.42},${H}" fill="#FFADAD"/>
          <rect width="${W}" height="${H}" fill="url(#${id}_ht)"/>
          ${drawSpeedLines(W, H, W * 0.5, H * 0.62, 34, '#121216', 0.14)}
          <line x1="${W * 0.56}" y1="0" x2="${W * 0.42}" y2="${H}" stroke="#121216" stroke-width="6"/>
        `;
        // Smashed server-wall debris + Bug HP Bar
        midground = `
          <!-- Cracked floor & flying concrete debris -->
          <rect x="0" y="${H - 36}" width="${W}" height="36" fill="#212529" stroke="#121216" stroke-width="3.5"/>
          <polygon points="${W * 0.48},178 ${W * 0.51},166 ${W * 0.54},182" fill="#495057" stroke="#121216" stroke-width="2.5"/>
          <polygon points="${W * 0.43},218 ${W * 0.46},206 ${W * 0.49},222" fill="#868E96" stroke="#121216" stroke-width="2.5"/>
          <g transform="translate(${W - 160}, 14)">
            <rect x="3" y="3" width="146" height="24" rx="4" fill="#121216"/>
            <rect x="0" y="0" width="146" height="24" rx="4" fill="#2B2D42" stroke="#121216" stroke-width="2.8"/>
            <rect x="4" y="4" width="76" height="16" rx="2" fill="#FF3366"/>
            <text x="86" y="16" font-family="'Bangers', sans-serif" font-size="13" letter-spacing="1" fill="#FFF">BUG BOSS</text>
          </g>
        `;
        h1HeadX = isWide ? 185 : 115;
        actors = `
          ${drawComicHero(hero1, { x: h1HeadX - 90, y: 142, scale: 0.98, pose: 'battle', emotion: 'fierce' })}
          ${drawBugKaiju(W - (isWide ? 245 : 178), 152, isWide ? 1.1 : 0.96)}
        `;
        sfx = drawComicSFX(W * 0.5, 195, panel.sfx || 'KRA-POW!', { fill: '#FFD166', burstFill: '#E63946', rotate: -6, scale: 0.92 });
        break;
      }

      case 'REFACTOR_STORM': {
        bg = `
          <defs>
            <linearGradient id="${id}_storm" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#1D3557"/>
              <stop offset="55%" stop-color="#5A189A"/>
              <stop offset="100%" stop-color="#D62872"/>
            </linearGradient>
            <pattern id="${id}_grid" width="28" height="28" patternUnits="userSpaceOnUse">
              <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#4CC9F0" stroke-width="1" opacity="0.22"/>
            </pattern>
          </defs>
          <rect width="${W}" height="${H}" fill="url(#${id}_storm)"/>
          <rect width="${W}" height="${H}" fill="url(#${id}_grid)"/>
          ${drawSpeedLines(W, H, W * 0.5, H * 0.52, 36, '#FFF', 0.16)}
        `;
        const tokens = ['{ AST }', '=>', 'DIFF', 'V2', 'git mv', 'async'];
        const flying = tokens
          .map((tk, i) => {
            const fx = 55 + ((i * 115) % (W - 130));
            const fy = 128 + (i % 3) * 44;
            return `
              <g transform="translate(${fx},${fy}) rotate(${-22 + i * 11})">
                <rect x="3" y="3" width="60" height="26" rx="4" fill="#121216"/>
                <rect x="0" y="0" width="60" height="26" rx="4" fill="#FFF9DB" stroke="#121216" stroke-width="2.5"/>
                <text x="30" y="17" text-anchor="middle" font-family="monospace" font-size="12" font-weight="bold" fill="#121216">${tk}</text>
              </g>
            `;
          })
          .join('');
        midground = `
          <!-- Jagged 3D Comic Lightning Bolt -->
          <polygon points="${W * 0.53},0 ${W * 0.44},148 ${W * 0.52},148 ${W * 0.39},310 ${W * 0.61},130 ${W * 0.52},130 ${W * 0.63},0"
            fill="#FFD166" stroke="#121216" stroke-width="4" stroke-linejoin="round"/>
          ${flying}
          <path d="M0 ${H - 34} L${W * 0.42} ${H - 48} L${W * 0.52} ${H - 26} L${W} ${H - 42} L${W} ${H} L0 ${H} Z" fill="#121216"/>
        `;
        h1HeadX = isWide ? 215 : 135;
        h2HeadX = isWide ? 555 : 330;
        actors = `
          ${drawComicHero(hero1, { x: h1HeadX - 90, y: 142, scale: 0.98, pose: 'battle', emotion: 'fierce' })}
          ${hero2 ? drawComicHero(hero2, { x: h2HeadX - 85, y: 152, scale: 0.9, flip: true, pose: 'shocked' }) : ''}
        `;
        sfx = drawComicSFX(W * 0.5, 162, panel.sfx || 'KA-BOOM!', { fill: '#E63946', strokeText: '#121216', burstFill: '#FFD166', rotate: -10, scale: 0.95 });
        break;
      }

      case 'REVERT_TWIST': {
        bg = `
          <defs>
            <pattern id="${id}_ht" width="8" height="8" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="1.6" fill="#121216" opacity="0.14"/>
            </pattern>
          </defs>
          <rect width="${W}" height="${H}" fill="#FFF4E6"/>
          <polygon points="0,78 ${W},0 ${W},260 0,${H}" fill="#FFC078"/>
          <rect width="${W}" height="${H}" fill="url(#${id}_ht)"/>
          <!-- Time Rewind Concentric Vortex -->
          <circle cx="${W * 0.68}" cy="215" r="108" fill="none" stroke="#E63946" stroke-width="4" stroke-dasharray="18 10" opacity="0.55"/>
          <circle cx="${W * 0.68}" cy="215" r="74" fill="none" stroke="#121216" stroke-width="3" stroke-dasharray="10 8" opacity="0.45"/>
        `;
        midground = `
          <g transform="translate(${W * 0.54}, 170)">
            <polygon points="4,46 64,8 64,84" fill="#121216"/>
            <polygon points="0,42 60,4 60,80" fill="#E63946" stroke="#121216" stroke-width="4" stroke-linejoin="round"/>
            <polygon points="64,46 124,8 124,84" fill="#121216"/>
            <polygon points="60,42 120,4 120,80" fill="#E63946" stroke="#121216" stroke-width="4" stroke-linejoin="round"/>
          </g>
          <rect x="0" y="${H - 30}" width="${W}" height="30" fill="#121216"/>
        `;
        h1HeadX = isWide ? 210 : 135;
        actors = drawComicHero(hero1, { x: h1HeadX - 88, y: 144, scale: 0.98, pose: 'shocked', emotion: 'shocked' });
        sfx = drawComicSFX(W - 86, 86, panel.sfx || 'CTRL+Z!', { fill: '#E63946', strokeText: '#121216', burstFill: '#FFD166', rotate: 10, scale: 0.9 });
        break;
      }

      case 'MASS_PURGE': {
        bg = `
          <defs>
            <linearGradient id="${id}_void" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#2B0914"/>
              <stop offset="55%" stop-color="#7F1D1D"/>
              <stop offset="100%" stop-color="#121216"/>
            </linearGradient>
            <pattern id="${id}_ht" width="8" height="8" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="1.6" fill="#FF6B6B" opacity="0.16"/>
            </pattern>
          </defs>
          <rect width="${W}" height="${H}" fill="url(#${id}_void)"/>
          <rect width="${W}" height="${H}" fill="url(#${id}_ht)"/>
        `;
        let embers = '';
        for (let i = 0; i < 48; i++) {
          const ex = W * 0.36 + rand() * (W * 0.62);
          const ey = 100 + rand() * (H - 120);
          const sz = 5 + rand() * 13;
          const col = i % 3 === 0 ? '#FFD166' : i % 2 === 0 ? '#A5D8FF' : '#FF4D4F';
          embers += `<rect x="${ex.toFixed(1)}" y="${ey.toFixed(1)}" width="${sz.toFixed(1)}" height="${sz.toFixed(1)}" fill="${col}" stroke="#121216" stroke-width="1.2" opacity="${(0.4 + rand() * 0.6).toFixed(2)}" transform="rotate(${Math.floor(rand() * 45)} ${ex.toFixed(1)} ${ey.toFixed(1)})"/>`;
        }
        midground = `
          ${embers}
          <g transform="translate(${W - 156}, ${H - 54})">
            <rect x="3" y="3" width="142" height="34" rx="5" fill="#000"/>
            <rect x="0" y="0" width="142" height="34" rx="5" fill="#121216" stroke="#FF4D4F" stroke-width="2.5"/>
            <text x="71" y="22" text-anchor="middle" font-family="monospace" font-size="14" font-weight="bold" fill="#FF8787">-${(panel.deleted || 0).toLocaleString()} LINES</text>
          </g>
        `;
        h1HeadX = isWide ? 225 : 145;
        actors = drawComicHero({ ...hero1, isDeleted: true }, { x: h1HeadX - 88, y: 140, scale: 1.0, pose: 'ghost', emotion: 'ghost' });
        sfx = drawComicSFX(W - 86, 86, panel.sfx || 'SNAP!', { fill: '#E63946', strokeText: '#121216', burstFill: '#FFD166', rotate: -10, scale: 0.92 });
        break;
      }

      case 'MILESTONE_RELEASE': {
        bg = `
          <defs>
            <linearGradient id="${id}_rel" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#0D3B66"/>
              <stop offset="55%" stop-color="#06A77D"/>
              <stop offset="100%" stop-color="#FFD166"/>
            </linearGradient>
            <pattern id="${id}_ht" width="8" height="8" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="1.4" fill="#FFF" opacity="0.12"/>
            </pattern>
          </defs>
          <rect width="${W}" height="${H}" fill="url(#${id}_rel)"/>
          <rect width="${W}" height="${H}" fill="url(#${id}_ht)"/>
          <!-- Spotlight beams -->
          <polygon points="80,${H} 210,0 280,0 130,${H}" fill="#FFF" opacity="0.12"/>
          <polygon points="${W - 80},${H} ${W - 210},0 ${W - 280},0 ${W - 130},${H}" fill="#FFF" opacity="0.12"/>
        `;
        // Launching Comic Rocket in center + Confetti!
        let confetti = '';
        const cols = ['#FF4D4F', '#FFD166', '#4CC9F0', '#FFF', '#F72585'];
        for (let i = 0; i < 36; i++) {
          const cx = rand() * W;
          const cy = 60 + rand() * 210;
          confetti += `<rect x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" width="11" height="5" fill="${cols[i % cols.length]}" stroke="#121216" stroke-width="1" transform="rotate(${Math.floor(rand() * 180)} ${cx.toFixed(1)} ${cy.toFixed(1)})"/>`;
        }
        midground = `
          ${confetti}
          <!-- Rocket Launching Center -->
          <g transform="translate(${W * 0.5 - 26}, 136)">
            <ellipse cx="26" cy="182" rx="46" ry="22" fill="#FFF" stroke="#121216" stroke-width="3"/>
            <polygon points="26,162 12,118 40,118" fill="#FF6B35"/>
            <polygon points="26,148 18,118 34,118" fill="#FFD166"/>
            <path d="M10 116 L2 132 L14 126 Z M42 116 L50 132 L38 126 Z" fill="#E63946" stroke="#121216" stroke-width="3"/>
            <path d="M12 118 L12 46 Q26 10 40 46 L40 118 Z" fill="#FFF" stroke="#121216" stroke-width="3.5"/>
            <path d="M12 46 Q26 10 40 46 Z" fill="#E63946" stroke="#121216" stroke-width="3"/>
            <circle cx="26" cy="68" r="9" fill="#4CC9F0" stroke="#121216" stroke-width="3"/>
          </g>
          <rect x="0" y="${H - 34}" width="${W}" height="34" fill="#121216"/>
        `;
        h1HeadX = isWide ? 205 : 120;
        h2HeadX = isWide ? 555 : 340;
        actors = `
          ${drawComicHero(hero1, { x: h1HeadX - 88, y: 140, scale: 0.98, pose: 'victory', emotion: 'confident' })}
          ${hero2 ? drawComicHero(hero2, { x: h2HeadX - 88, y: 148, scale: 0.92, flip: true, pose: 'victory' }) : ''}
        `;
        sfx = drawComicSFX(W - 88, 76, panel.sfx || 'SHIP IT!', { fill: '#FFF', burstFill: '#E63946', rotate: 8, scale: 0.95 });
        break;
      }

      default: {
        bg = `
          <defs>
            <linearGradient id="${id}_def" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#CAF0F8"/>
              <stop offset="100%" stop-color="#90E0EF"/>
            </linearGradient>
            <pattern id="${id}_ht" width="8" height="8" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="1.5" fill="#023E8A" opacity="0.16"/>
            </pattern>
          </defs>
          <rect width="${W}" height="${H}" fill="url(#${id}_def)"/>
          <rect width="${W}" height="${H}" fill="url(#${id}_ht)"/>
          ${drawSpeedLines(W, H, W * 0.45, H * 0.62, 28, '#0077B6', 0.18)}
        `;
        midground = `${drawCitySkyline(W, H - 22, seed, '#03045E', '#FFD166')}<rect x="0" y="${H - 26}" width="${W}" height="26" fill="#121216"/>`;
        h1HeadX = isWide ? 225 : 145;
        h2HeadX = isWide ? 545 : 335;
        actors = `
          ${drawComicHero(hero1, { x: h1HeadX - 88, y: 142, scale: 0.98, pose: 'heroic' })}
          ${hero2 ? drawComicHero(hero2, { x: h2HeadX - 85, y: 152, scale: 0.9, flip: true, pose: 'heroic' }) : ''}
        `;
        sfx = drawComicSFX(W - 84, 80, panel.sfx || 'WHOOSH!', { fill: '#E63946', strokeText: '#121216', burstFill: '#FFD166', rotate: 8, scale: 0.9 });
        break;
      }
    }

    // Place In-Scene Comic Speech Bubbles neatly in the upper air band (y = 54..132)
    if (dialogue[0] && dialogue[0].text) {
      const b1W = isWide ? 275 : 235;
      const b1X = isWide ? 22 : 16;
      bubbles += drawSpeechBubble({
        x: b1X,
        y: 54,
        width: b1W,
        speaker: dialogue[0].speaker,
        text: dialogue[0].text,
        tailX: h1HeadX - 10,
        tailY: h1HeadY - 8,
        align: 'left',
      });
    }
    if (isWide && dialogue[1] && dialogue[1].text && hero2) {
      const b2W = 255;
      const b2X = W - b2W - 148;
      bubbles += drawSpeechBubble({
        x: Math.max(312, b2X),
        y: 62,
        width: b2W,
        speaker: dialogue[1].speaker,
        text: dialogue[1].text,
        tailX: h2HeadX + 8,
        tailY: h2HeadY - 8,
        align: 'right',
      });
    }

    // Yellow Comic Narrator Caption Box pinned top-left!
    const narratorSvg = drawNarratorBox(panel.narratorBox || `${panel.badge}: ${panel.headline}`, isWide ? 470 : 320);

    // Subtle newsprint ink border inside SVG
    return `
      <svg viewBox="0 0 ${W} ${H}" class="panel-scene-svg" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
        ${bg}
        ${midground}
        ${actors}
        ${sfx}
        ${bubbles}
        ${narratorSvg}
        <rect x="2" y="2" width="${W - 4}" height="${H - 4}" fill="none" stroke="#121216" stroke-width="4"/>
      </svg>
    `;
  }

  // Character Avatar Card Portrait
  function renderCharacterAvatar(character) {
    const id = uid('av2');
    const pal = SUIT_PALETTES[(character.seed || 7) % SUIT_PALETTES.length];
    return `
      <svg viewBox="0 0 180 180" class="avatar-svg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(character.basename)}">
        <defs>
          <pattern id="${id}_dots" width="7" height="7" patternUnits="userSpaceOnUse">
            <circle cx="3.5" cy="3.5" r="1.4" fill="#121216" opacity="0.14"/>
          </pattern>
        </defs>
        <rect width="180" height="180" fill="${character.isDeleted ? '#E7F5FF' : pal.light}"/>
        <rect width="180" height="180" fill="url(#${id}_dots)"/>
        ${drawSpeedLines(180, 180, 90, 95, 16, pal.main, 0.16)}
        ${drawComicHero(character, { x: 0, y: 12, scale: 1.0, pose: character.isDeleted ? 'ghost' : 'heroic' })}
      </svg>
    `;
  }

  // Inseparable Duo Comic Card Art
  function renderDuoArt(duo, charA, charB) {
    const id = uid('duo2');
    const a = charA || fallbackCharacter(duo.fileA);
    const b = charB || fallbackCharacter(duo.fileB);
    return `
      <svg viewBox="0 0 380 175" class="duo-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="${id}_dots" width="7" height="7" patternUnits="userSpaceOnUse">
            <circle cx="3.5" cy="3.5" r="1.4" fill="#121216" opacity="0.14"/>
          </pattern>
        </defs>
        <polygon points="0,0 200,0 180,175 0,175" fill="#BDE0FE"/>
        <polygon points="200,0 380,0 380,175 180,175" fill="#FFCCD5"/>
        <rect width="380" height="175" fill="url(#${id}_dots)"/>
        <line x1="200" y1="0" x2="180" y2="175" stroke="#121216" stroke-width="4.5"/>
        <polyline points="122,94 162,74 182,102 216,76 258,96" fill="none" stroke="#121216" stroke-width="8" stroke-linejoin="round"/>
        <polyline points="122,94 162,74 182,102 216,76 258,96" fill="none" stroke="#FFD166" stroke-width="4" stroke-linejoin="round"/>
        ${drawComicHero(a, { x: 8, y: 10, scale: 0.86, pose: 'heroic' })}
        ${drawComicHero(b, { x: 218, y: 10, scale: 0.86, flip: true, pose: 'heroic' })}
        <circle cx="190" cy="88" r="26" fill="#121216" transform="translate(3,3)"/>
        <circle cx="190" cy="88" r="26" fill="#FFD166" stroke="#121216" stroke-width="3.5"/>
        <text x="190" y="94" text-anchor="middle" font-family="'Bangers', 'Impact', sans-serif" font-size="18" letter-spacing="0.8" fill="#121216">${duo.bondStrength}%</text>
      </svg>
    `;
  }

  // Comic Book Cover Splash Art (Hero Squad Assembled!)
  function renderCoverTeamArt(characters) {
    const id = uid('cov2');
    const c0 = characters[0] || fallbackCharacter('core.ts');
    const c1 = characters[1] || fallbackCharacter('app.tsx');
    const c2 = characters[2] || fallbackCharacter('styles.css');
    return `
      <svg viewBox="0 0 420 240" class="cover-team-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="${id}_g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FFD166"/>
            <stop offset="50%" stop-color="#FF6B35"/>
            <stop offset="100%" stop-color="#E63946"/>
          </linearGradient>
          <pattern id="${id}_ht" width="7" height="7" patternUnits="userSpaceOnUse">
            <circle cx="3.5" cy="3.5" r="1.5" fill="#121216" opacity="0.16"/>
          </pattern>
        </defs>
        <rect width="420" height="240" fill="url(#${id}_g)"/>
        <rect width="420" height="240" fill="url(#${id}_ht)"/>
        ${drawSpeedLines(420, 240, 210, 125, 32, '#FFF', 0.25)}
        ${drawCitySkyline(420, 220, 777, '#1B1D29', '#FFD166')}
        ${drawComicHero(c1, { x: 8, y: 46, scale: 0.92, pose: 'battle' })}
        ${drawComicHero(c2, { x: 248, y: 46, scale: 0.92, flip: true, pose: 'heroic' })}
        ${drawComicHero(c0, { x: 118, y: 20, scale: 1.06, pose: 'heroic', emotion: 'confident' })}
        <rect x="0" y="214" width="420" height="26" fill="#121216"/>
        <text x="210" y="232" text-anchor="middle" font-family="'Bangers', 'Impact', sans-serif" font-size="14" letter-spacing="1.4" fill="#FFD166">STARRING: ${esc(c0.basename)}  ★  ${esc(c1.basename)}  ★  ${esc(c2.basename)}</text>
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
