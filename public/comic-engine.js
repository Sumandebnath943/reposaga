// RepoSaga v3 — Composable Graphic Novel Procedural SVG Engine
// 16 Illustrated Settings × 10 Lighting Moods × 9 Camera Framings × 10 Poses × 10 Props
// Produces thousands of visually distinct, hand-inked comic book panels!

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
    return h >>> 0;
  }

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
    const usedWords = lines.join(' ').split(/\s+/).length;
    if (usedWords < words.length && lines.length > 0) {
      lines[lines.length - 1] = lines[lines.length - 1].replace(/[.,!?]*$/, '') + '…';
    }
    return lines.slice(0, maxLines);
  }

  const MOODS = {
    golden_hour:    { top: '#FF6B35', mid: '#FFB703', bot: '#FFF3B0', dot: '#9D0208', dark: '#2B2118', glow: '#FFE066', light: '#FFF9DB' },
    midnight_neon:  { top: '#070B1E', mid: '#14213D', bot: '#1E3A5F', dot: '#4CC9F0', dark: '#060914', glow: '#4CC9F0', light: '#90E0EF' },
    crimson_alert:  { top: '#2B0914', mid: '#9D0208', bot: '#E63946', dot: '#121216', dark: '#1A050B', glow: '#FFD166', light: '#FFCCD5' },
    electric_violet:{ top: '#1A103D', mid: '#5A189A', bot: '#C77DFF', dot: '#10002B', dark: '#10002B', glow: '#4CC9F0', light: '#E0AAFF' },
    mint_fresh:     { top: '#006D77', mid: '#2EC4B6', bot: '#CBF3F0', dot: '#023E8A', dark: '#0B2E33', glow: '#FFD166', light: '#E0FBFC' },
    sunset_coral:   { top: '#3D155F', mid: '#DF678C', bot: '#FFBE76', dot: '#2C0E45', dark: '#240B36', glow: '#FFF3B0', light: '#FFE5EC' },
    noir_ink:       { top: '#1A1C22', mid: '#495057', bot: '#DEE2E6', dot: '#121216', dark: '#0E0F12', glow: '#E63946', light: '#F8F9FA' },
    acid_cyber:     { top: '#0B0C1A', mid: '#240046', bot: '#FF006E', dot: '#00F5D4', dark: '#070712', glow: '#00F5D4', light: '#FF99C8' },
    ocean_breeze:   { top: '#03045E', mid: '#0077B6', bot: '#90E0EF', dot: '#023E8A', dark: '#021B3A', glow: '#FFD166', light: '#CAF0F8' },
    amber_workshop: { top: '#3C1E0A', mid: '#B55D1C', bot: '#F4A261', dot: '#2A1205', dark: '#241106', glow: '#FFE066', light: '#FFF1D0' },
  };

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

  const HAIR_COLORS = ['#1B1B2F', '#4A2C2A', '#B5651D', '#2D3142', '#7F1D1D', '#1E3A8A', '#F4A261', '#6D28D9'];

  const ENGINE_CATALOG = {
    settings: [
      'rooftop_sunrise', 'midnight_desk', 'neon_cyber_alley', 'blueprint_lab',
      'server_bunker', 'storm_cliff', 'cosmic_space', 'pixel_arcade',
      'harbor_ocean', 'forest_trail', 'volcano_forge', 'city_highway',
      'launch_pad', 'time_vortex', 'shattered_void', 'command_bridge',
    ],
    moods: Object.keys(MOODS),
    cameras: ['wide', 'closeup', 'split_vs', 'dutch_tilt', 'low_angle', 'two_shot', 'action_leap'],
    poses: ['heroic', 'battle', 'pointing', 'running', 'thinking', 'victory', 'shocked', 'desk', 'facepalm', 'ghost'],
    props: ['none', 'bug_kaiju', 'rocket', 'car_headlights', 'blueprint_holo', 'giant_clock', 'paint_splatter', 'trophy_crown', 'server_fire', 'glitch_portal'],
  };

  function fallbackCharacter(filePath) {
    const clean = filePath || 'hero.ts';
    const base = String(clean).split(/[\\/]/).pop();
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
      path: clean, basename: base, ext, archetype: 'Code Hero', archetypeIcon: icon,
      commits: 1, fixCommits: 0, fixRatio: 0, lateNightCommits: 0, isDeleted: false, isProtagonist: false,
      traits: [], seed: hashPath(clean),
    };
  }

  function drawSpeedLines(W, H, cx, cy, count, color = '#121216', opacity = 0.14) {
    let out = '';
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r1 = 70 + (i % 3) * 28;
      const r2 = Math.max(W, H) * 1.15;
      out += `<line x1="${(cx + Math.cos(a) * r1).toFixed(1)}" y1="${(cy + Math.sin(a) * r1).toFixed(1)}" x2="${(cx + Math.cos(a) * r2).toFixed(1)}" y2="${(cy + Math.sin(a) * r2).toFixed(1)}" stroke="${color}" stroke-width="${i % 3 === 0 ? 2.8 : 1.2}" opacity="${opacity}"/>`;
    }
    return out;
  }

  function drawCitySkyline(W, H, seed, baseColor, windowColor, floorY) {
    const rand = seededRand(seed);
    let out = '';
    let x = -8;
    const baseY = floorY || H;
    while (x < W + 10) {
      const bw = 28 + Math.floor(rand() * 44);
      const bh = 48 + Math.floor(rand() * 105);
      out += `<rect x="${x}" y="${baseY - bh}" width="${bw}" height="${bh}" fill="${baseColor}" stroke="#121216" stroke-width="2.2"/>`;
      if (rand() > 0.65) {
        out += `<line x1="${x + bw * 0.5}" y1="${baseY - bh}" x2="${x + bw * 0.5}" y2="${baseY - bh - 18}" stroke="#121216" stroke-width="2.5"/>`;
      }
      for (let wy = baseY - bh + 12; wy < baseY - 18; wy += 16) {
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

  // =========================================================================
  // 16 DISTINCT ILLUSTRATED COMIC ENVIRONMENTS
  // =========================================================================
  function renderSettingBackdrop(setting, moodKey, W, H, seed, id) {
    const m = MOODS[moodKey] || MOODS.golden_hour;
    const rand = seededRand(seed);

    const skyDefs = `
      <defs>
        <linearGradient id="${id}_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${m.top}"/>
          <stop offset="56%" stop-color="${m.mid}"/>
          <stop offset="100%" stop-color="${m.bot}"/>
        </linearGradient>
        <pattern id="${id}_ht" width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="1.45" fill="${m.dot}" opacity="0.16"/>
        </pattern>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#${id}_sky)"/>
      <rect width="${W}" height="${H}" fill="url(#${id}_ht)"/>
    `;

    switch (setting) {
      case 'rooftop_sunrise':
        return `${skyDefs}
          <circle cx="${W * 0.52}" cy="${H * 0.78}" r="128" fill="${m.light}" stroke="#121216" stroke-width="3.5"/>
          ${drawSpeedLines(W, H, W * 0.52, H * 0.78, 28, m.top, 0.2)}
          ${drawCitySkyline(W, H, seed, m.dark, m.glow, H - 34)}
          <rect x="0" y="${H - 38}" width="${W}" height="38" fill="#1B1D29" stroke="#121216" stroke-width="3.5"/>
          <rect x="26" y="${H - 68}" width="44" height="30" fill="#495057" stroke="#121216" stroke-width="3"/>
          <polygon points="20,${H - 68} 48,${H - 86} 76,${H - 68}" fill="#2B2D42" stroke="#121216" stroke-width="3"/>
        `;

      case 'midnight_desk': {
        let stars = '';
        for (let i = 0; i < 28; i++) {
          stars += `<circle cx="${(rand() * W).toFixed(1)}" cy="${(rand() * 150).toFixed(1)}" r="${(1 + rand() * 1.8).toFixed(1)}" fill="#FFF9DB" opacity="${(0.4 + rand() * 0.6).toFixed(2)}"/>`;
        }
        return `${skyDefs}
          ${stars}
          <path d="M${W - 64} 26 A26 26 0 1 0 ${W - 34} 68 A20 20 0 1 1 ${W - 64} 26 Z" fill="#FFE066" stroke="#121216" stroke-width="2.5"/>
          ${drawCitySkyline(W, H, seed, '#090D1F', '#FFD166', H - 72)}
          <line x1="${W * 0.5}" y1="0" x2="${W * 0.5}" y2="${H - 72}" stroke="#121216" stroke-width="6"/>
          <line x1="0" y1="142" x2="${W}" y2="142" stroke="#121216" stroke-width="5"/>
          <polygon points="${W - 140},${H - 68} 95,120 265,120 ${W - 45},${H - 68}" fill="${m.glow}" opacity="0.18"/>
        `;
      }

      case 'neon_cyber_alley': {
        let rain = '';
        for (let i = 0; i < 36; i++) {
          const rx = rand() * W;
          const ry = rand() * H;
          rain += `<line x1="${rx.toFixed(1)}" y1="${ry.toFixed(1)}" x2="${(rx - 8).toFixed(1)}" y2="${(ry + 24).toFixed(1)}" stroke="#4CC9F0" stroke-width="1.5" opacity="0.38"/>`;
        }
        return `${skyDefs}
          <!-- Towering alley walls in perspective -->
          <polygon points="0,0 ${W * 0.28},54 ${W * 0.28},${H - 44} 0,${H}" fill="#141328" stroke="#121216" stroke-width="3.5"/>
          <polygon points="${W},0 ${W * 0.72},54 ${W * 0.72},${H - 44} ${W},${H}" fill="#1A1733" stroke="#121216" stroke-width="3.5"/>
          <!-- Glowing Neon Signs -->
          <rect x="14" y="108" width="62" height="28" rx="4" fill="#FF006E" stroke="#121216" stroke-width="2.8"/>
          <rect x="${W - 84}" y="94" width="70" height="30" rx="4" fill="#00F5D4" stroke="#121216" stroke-width="2.8"/>
          <rect x="${W - 74}" y="138" width="54" height="22" rx="4" fill="#FFD166" stroke="#121216" stroke-width="2.5"/>
          <!-- Wet street reflection -->
          <polygon points="0,${H} ${W * 0.28},${H - 46} ${W * 0.72},${H - 46} ${W},${H}" fill="#0D0C1D" stroke="#121216" stroke-width="3"/>
          <line x1="${W * 0.5}" y1="${H - 46}" x2="${W * 0.5}" y2="${H}" stroke="#FF006E" stroke-width="4" stroke-dasharray="10 8"/>
          ${rain}
        `;
      }

      case 'blueprint_lab':
        return `${skyDefs}
          <defs>
            <pattern id="${id}_bp" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M24 0 L0 0 0 24" fill="none" stroke="#FFF" stroke-width="1" opacity="0.22"/>
            </pattern>
          </defs>
          <rect width="${W}" height="${H}" fill="url(#${id}_bp)"/>
          <!-- Pinned Technical Blueprint Board -->
          <rect x="${W * 0.14}" y="82" width="${W * 0.72}" height="154" rx="4" fill="#0D3B66" stroke="#121216" stroke-width="4"/>
          <rect x="${W * 0.16}" y="92" width="${W * 0.68}" height="134" fill="url(#${id}_bp)"/>
          <circle cx="${W * 0.36}" cy="160" r="36" fill="none" stroke="#4CC9F0" stroke-width="2.5" stroke-dasharray="6 4"/>
          <rect x="${W * 0.54}" y="124" width="84" height="66" fill="none" stroke="#FFD166" stroke-width="2.5"/>
          <line x1="${W * 0.36}" y1="160" x2="${W * 0.54}" y2="156" stroke="#FFF" stroke-width="2"/>
          <!-- Overhead Workshop Lamp -->
          <line x1="${W * 0.5}" y1="0" x2="${W * 0.5}" y2="48" stroke="#121216" stroke-width="4"/>
          <path d="M${W * 0.5 - 32} 66 Q${W * 0.5} 34 ${W * 0.5 + 32} 66 Z" fill="#FFD166" stroke="#121216" stroke-width="3"/>
          <rect x="0" y="${H - 36}" width="${W}" height="36" fill="#4A2C2A" stroke="#121216" stroke-width="3.5"/>
        `;

      case 'server_bunker': {
        let racks = '';
        for (let rx = 18; rx < W - 40; rx += 84) {
          racks += `
            <rect x="${rx}" y="72" width="66" height="${H - 104}" rx="3" fill="#23253A" stroke="#121216" stroke-width="3.5"/>
            <rect x="${rx + 8}" y="86" width="50" height="14" fill="#121216"/>
            <circle cx="${rx + 18}" cy="93" r="3" fill="#06D6A0"/>
            <circle cx="${rx + 29}" cy="93" r="3" fill="${rand() > 0.4 ? '#FF4D4F' : '#FFD166'}"/>
            <rect x="${rx + 8}" y="112" width="50" height="14" fill="#121216"/>
            <circle cx="${rx + 18}" cy="119" r="3" fill="#4CC9F0"/>
            <rect x="${rx + 8}" y="138" width="50" height="14" fill="#121216"/>
            <circle cx="${rx + 46}" cy="145" r="3" fill="#06D6A0"/>
          `;
        }
        return `${skyDefs}
          ${racks}
          <rect x="0" y="${H - 36}" width="${W}" height="36" fill="#181924" stroke="#121216" stroke-width="3.5"/>
          <line x1="0" y1="${H - 22}" x2="${W}" y2="${H - 22}" stroke="#FFD166" stroke-width="4" stroke-dasharray="16 14"/>
        `;
      }

      case 'storm_cliff': {
        let bolts = `
          <polygon points="${W * 0.56},0 ${W * 0.47},138 ${W * 0.54},138 ${W * 0.43},280 ${W * 0.63},120 ${W * 0.55},120 ${W * 0.66},0"
            fill="#FFD166" stroke="#121216" stroke-width="3.8" stroke-linejoin="round"/>
        `;
        return `${skyDefs}
          ${drawSpeedLines(W, H, W * 0.5, H * 0.45, 30, '#FFF', 0.14)}
          <!-- Dramatic storm clouds -->
          <path d="M0 78 Q70 42 145 70 Q235 28 330 68 Q430 34 540 72 Q650 38 ${W} 68 L${W} 0 L0 0 Z" fill="${m.dark}" stroke="#121216" stroke-width="3.5"/>
          ${bolts}
          <!-- Jagged mountain cliff -->
          <polygon points="0,${H} 0,${H - 64} ${W * 0.34},${H - 96} ${W * 0.54},${H - 42} ${W * 0.78},${H - 86} ${W},${H - 52} ${W},${H}" fill="#1E202C" stroke="#121216" stroke-width="4"/>
        `;
      }

      case 'cosmic_space': {
        let stars = '';
        for (let i = 0; i < 42; i++) {
          stars += `<circle cx="${(rand() * W).toFixed(1)}" cy="${(rand() * H).toFixed(1)}" r="${(1 + rand() * 2.2).toFixed(1)}" fill="${i % 4 === 0 ? '#FFD166' : '#FFF'}" opacity="${(0.45 + rand() * 0.55).toFixed(2)}"/>`;
        }
        return `${skyDefs}
          ${stars}
          <!-- Ringed Comic Planet -->
          <ellipse cx="${W * 0.74}" cy="112" rx="92" ry="22" fill="none" stroke="#FFD166" stroke-width="6" transform="rotate(-16 ${W * 0.74} 112)"/>
          <circle cx="${W * 0.74}" cy="112" r="46" fill="#FF6B6B" stroke="#121216" stroke-width="3.8"/>
          <path d="M${W * 0.74 - 44} 102 Q${W * 0.74} 122 ${W * 0.74 + 44} 102" fill="none" stroke="#FFD166" stroke-width="5"/>
          <!-- Floating Asteroid Platforms -->
          <ellipse cx="${W * 0.25}" cy="${H - 26}" rx="98" ry="24" fill="#3C3E5B" stroke="#121216" stroke-width="3.5"/>
          <ellipse cx="${W * 0.72}" cy="${H - 22}" rx="86" ry="20" fill="#2B2D42" stroke="#121216" stroke-width="3.5"/>
        `;
      }

      case 'pixel_arcade': {
        // Retro synthwave perspective grid + floating pixel blocks!
        let vLines = '';
        for (let i = -5; i <= 5; i++) {
          vLines += `<line x1="${W * 0.5 + i * 32}" y1="${H - 96}" x2="${W * 0.5 + i * 115}" y2="${H}" stroke="#00F5D4" stroke-width="2" opacity="0.7"/>`;
        }
        return `${skyDefs}
          <!-- Retro striped sun -->
          <circle cx="${W * 0.5}" cy="${H - 96}" r="74" fill="#FFD166" stroke="#121216" stroke-width="3.5"/>
          <rect x="${W * 0.5 - 76}" y="${H - 118}" width="152" height="7" fill="${m.mid}"/>
          <rect x="${W * 0.5 - 76}" y="${H - 102}" width="152" height="8" fill="${m.mid}"/>
          <!-- Synthwave Floor -->
          <rect x="0" y="${H - 96}" width="${W}" height="96" fill="#10002B" stroke="#121216" stroke-width="3.5"/>
          <line x1="0" y1="${H - 74}" x2="${W}" y2="${H - 74}" stroke="#FF006E" stroke-width="2"/>
          <line x1="0" y1="${H - 46}" x2="${W}" y2="${H - 46}" stroke="#FF006E" stroke-width="2.5"/>
          ${vLines}
          <!-- Floating Pixel Question Blocks -->
          <rect x="34" y="130" width="32" height="32" fill="#FFD166" stroke="#121216" stroke-width="3"/>
          <text x="50" y="153" text-anchor="middle" font-family="'Bangers',sans-serif" font-size="22" fill="#121216">?</text>
          <rect x="${W - 72}" y="116" width="32" height="32" fill="#00F5D4" stroke="#121216" stroke-width="3"/>
        `;
      }

      case 'harbor_ocean':
        return `${skyDefs}
          <!-- Sun / Horizon -->
          <circle cx="${W * 0.78}" cy="96" r="38" fill="#FFF3B0" stroke="#121216" stroke-width="3"/>
          <!-- Distant Lighthouse on cliff -->
          <polygon points="${W * 0.78},${H - 96} ${W * 0.74},${H - 172} ${W * 0.82},${H - 172} ${W * 0.86},${H - 96}" fill="#FFF" stroke="#121216" stroke-width="3"/>
          <rect x="${W * 0.75}" y="${H - 152}" width="${W * 0.06}" height="16" fill="#E63946"/>
          <rect x="${W * 0.75}" y="${H - 188}" width="${W * 0.06}" height="18" fill="#FFD166" stroke="#121216" stroke-width="2.5"/>
          <!-- Rolling Comic Ocean Waves -->
          <path d="M0 ${H - 102} Q60 ${H - 122} 120 ${H - 102} T240 ${H - 102} T360 ${H - 102} T480 ${H - 102} T600 ${H - 102} T${W + 60} ${H - 102} L${W} ${H} L0 ${H} Z" fill="#0077B6" stroke="#121216" stroke-width="3.5"/>
          <path d="M0 ${H - 64} Q70 ${H - 82} 140 ${H - 64} T280 ${H - 64} T420 ${H - 64} T560 ${H - 64} T${W + 80} ${H - 64} L${W} ${H} L0 ${H} Z" fill="#00B4D8" stroke="#121216" stroke-width="3.5"/>
          <!-- Wooden Harbor Pier -->
          <rect x="0" y="${H - 36}" width="${W}" height="36" fill="#7F4F24" stroke="#121216" stroke-width="3.5"/>
        `;

      case 'forest_trail': {
        let trees = '';
        for (let tx = 14; tx < W; tx += 62) {
          const th = 95 + (hashPath('t' + tx + seed) % 68);
          trees += `
            <rect x="${tx + 18}" y="${H - 66}" width="12" height="36" fill="#582F0E" stroke="#121216" stroke-width="2.5"/>
            <polygon points="${tx + 24},${H - 54 - th} ${tx - 6},${H - 54} ${tx + 54},${H - 54}" fill="${tx % 124 === 14 ? '#2D6A4F' : '#1B4332'}" stroke="#121216" stroke-width="3"/>
          `;
        }
        return `${skyDefs}
          <!-- Diagonal Sunbeams -->
          <polygon points="80,0 160,0 280,${H} 180,${H}" fill="#FFF9DB" opacity="0.16"/>
          <polygon points="${W * 0.55},0 ${W * 0.68},0 ${W * 0.88},${H} ${W * 0.72},${H}" fill="#FFF9DB" opacity="0.14"/>
          ${trees}
          <rect x="0" y="${H - 42}" width="${W}" height="42" fill="#40916C" stroke="#121216" stroke-width="3.5"/>
          <polygon points="${W * 0.38},${H - 42} ${W * 0.62},${H - 42} ${W * 0.74},${H} ${W * 0.26},${H}" fill="#DDA15E" stroke="#121216" stroke-width="3"/>
        `;
      }

      case 'volcano_forge': {
        let sparks = '';
        for (let i = 0; i < 30; i++) {
          sparks += `<circle cx="${(rand() * W).toFixed(1)}" cy="${(60 + rand() * (H - 80)).toFixed(1)}" r="${(2 + rand() * 3.5).toFixed(1)}" fill="${i % 2 === 0 ? '#FFD166' : '#FF6B35'}" stroke="#121216" stroke-width="1"/>`;
        }
        return `${skyDefs}
          <!-- Craggy Cavern Arch -->
          <polygon points="0,0 ${W * 0.22},0 ${W * 0.12},160 0,${H}" fill="#1E1414" stroke="#121216" stroke-width="3.5"/>
          <polygon points="${W},0 ${W * 0.78},0 ${W * 0.88},160 ${W},${H}" fill="#1E1414" stroke="#121216" stroke-width="3.5"/>
          <!-- Glowing Lava River -->
          <path d="M0 ${H - 48} Q${W * 0.28} ${H - 64} ${W * 0.52} ${H - 46} T${W} ${H - 52} L${W} ${H} L0 ${H} Z" fill="#FF6B35" stroke="#121216" stroke-width="3.5"/>
          <path d="M0 ${H - 28} Q${W * 0.35} ${H - 40} ${W * 0.65} ${H - 24} T${W} ${H - 30} L${W} ${H} L0 ${H} Z" fill="#FFD166"/>
          <!-- Obsidian Forge Platform -->
          <rect x="${W * 0.1}" y="${H - 40}" width="${W * 0.8}" height="40" rx="6" fill="#2B2323" stroke="#121216" stroke-width="4"/>
          ${sparks}
        `;
      }

      case 'city_highway':
        return `${skyDefs}
          ${drawCitySkyline(W, H, seed, m.dark, m.glow, H - 86)}
          <!-- Sweeping Perspective Comic Highway -->
          <rect x="0" y="${H - 92}" width="${W}" height="92" fill="#2B2D42" stroke="#121216" stroke-width="3.5"/>
          <polygon points="${W * 0.44},${H - 92} ${W * 0.56},${H - 92} ${W * 0.94},${H} ${W * 0.06},${H}" fill="#1F2233" stroke="#121216" stroke-width="3"/>
          <!-- Dashed Yellow Center Line -->
          <line x1="${W * 0.5}" y1="${H - 86}" x2="${W * 0.5}" y2="${H}" stroke="#FFD166" stroke-width="5" stroke-dasharray="14 10"/>
          <!-- Glowing Headlight Cones -->
          <polygon points="${W * 0.24},${H - 44} ${W * 0.04},${H} ${W * 0.4},${H}" fill="#FFF3B0" opacity="0.32"/>
          <polygon points="${W * 0.76},${H - 44} ${W * 0.6},${H} ${W * 0.96},${H}" fill="#FF4D4F" opacity="0.28"/>
        `;

      case 'launch_pad': {
        let confetti = '';
        const cols = ['#FF4D4F', '#FFD166', '#4CC9F0', '#FFF', '#F72585'];
        for (let i = 0; i < 32; i++) {
          confetti += `<rect x="${(rand() * W).toFixed(1)}" y="${(45 + rand() * 210).toFixed(1)}" width="10" height="5" fill="${cols[i % cols.length]}" stroke="#121216" stroke-width="1" transform="rotate(${Math.floor(rand() * 180)} 200 150)"/>`;
        }
        return `${skyDefs}
          <polygon points="70,${H} 210,0 280,0 130,${H}" fill="#FFF" opacity="0.14"/>
          <polygon points="${W - 70},${H} ${W - 210},0 ${W - 280},0 ${W - 130},${H}" fill="#FFF" opacity="0.14"/>
          <!-- Steel Launch Gantry Tower -->
          <rect x="${W * 0.5 + 48}" y="76" width="22" height="${H - 110}" fill="none" stroke="#121216" stroke-width="4"/>
          <line x1="${W * 0.5 + 48}" y1="115" x2="${W * 0.5 + 70}" y2="145" stroke="#121216" stroke-width="3"/>
          <line x1="${W * 0.5 + 48}" y1="165" x2="${W * 0.5 + 70}" y2="195" stroke="#121216" stroke-width="3"/>
          ${confetti}
          <rect x="0" y="${H - 34}" width="${W}" height="34" fill="#121216"/>
        `;
      }

      case 'time_vortex':
        return `${skyDefs}
          <polygon points="0,72 ${W},0 ${W},260 0,${H}" fill="${m.bot}" opacity="0.5"/>
          <circle cx="${W * 0.65}" cy="195" r="120" fill="none" stroke="${m.glow}" stroke-width="5" stroke-dasharray="20 12" opacity="0.7"/>
          <circle cx="${W * 0.65}" cy="195" r="82" fill="none" stroke="#121216" stroke-width="3.5" stroke-dasharray="10 8" opacity="0.55"/>
          <circle cx="${W * 0.65}" cy="195" r="44" fill="none" stroke="#E63946" stroke-width="4" stroke-dasharray="8 6"/>
          <rect x="0" y="${H - 30}" width="${W}" height="30" fill="#121216"/>
        `;

      case 'shattered_void': {
        let embers = '';
        for (let i = 0; i < 42; i++) {
          const ex = W * 0.3 + rand() * (W * 0.68);
          const ey = 85 + rand() * (H - 100);
          const sz = 5 + rand() * 14;
          embers += `<rect x="${ex.toFixed(1)}" y="${ey.toFixed(1)}" width="${sz.toFixed(1)}" height="${sz.toFixed(1)}" fill="${i % 3 === 0 ? '#FFD166' : i % 2 === 0 ? '#A5D8FF' : '#FF4D4F'}" stroke="#121216" stroke-width="1.2" opacity="${(0.45 + rand() * 0.55).toFixed(2)}" transform="rotate(${Math.floor(rand() * 45)} ${ex.toFixed(1)} ${ey.toFixed(1)})"/>`;
        }
        return `${skyDefs}
          ${drawSpeedLines(W, H, W * 0.72, H * 0.5, 24, '#FF4D4F', 0.16)}
          ${embers}
        `;
      }

      case 'command_bridge':
      default:
        return `${skyDefs}
          <!-- Panoramic Starship Viewport -->
          <polygon points="28,26 ${W - 28},26 ${W - 56},178 56,178" fill="#0B132B" stroke="#121216" stroke-width="5"/>
          <circle cx="${W * 0.3}" cy="86" r="2" fill="#FFF"/><circle cx="${W * 0.62}" cy="64" r="2.5" fill="#FFD166"/><circle cx="${W * 0.78}" cy="112" r="2" fill="#4CC9F0"/>
          <ellipse cx="${W * 0.5}" cy="134" rx="120" ry="22" fill="none" stroke="#4CC9F0" stroke-width="2.5" opacity="0.55"/>
          <!-- Control Console Deck -->
          <polygon points="0,${H} 46,${H - 64} ${W - 46},${H - 64} ${W},${H}" fill="#23253A" stroke="#121216" stroke-width="4"/>
          <rect x="${W * 0.25}" y="${H - 52}" width="${W * 0.5}" height="24" rx="4" fill="#0F2942" stroke="#4CC9F0" stroke-width="2.5"/>
        `;
    }
  }

  // =========================================================================
  // 10 SCENE PROPS & CREATURES
  // =========================================================================
  function renderSceneProp(prop, W, H, isWide) {
    const ink = '#121216';
    switch (prop) {
      case 'bug_kaiju':
        return `
          <g transform="translate(${W - (isWide ? 235 : 172)}, 154) scale(${isWide ? 1.04 : 0.92})">
            <path d="M32 76 L0 56 L-6 82 M28 98 L-4 98 L-6 122 M36 118 L8 136 L14 156" fill="none" stroke="${ink}" stroke-width="6.5" stroke-linecap="round"/>
            <path d="M128 76 L160 56 L166 82 M132 98 L164 98 L166 122 M124 118 L152 136 L146 156" fill="none" stroke="${ink}" stroke-width="6.5" stroke-linecap="round"/>
            <path d="M58 34 Q42 4 18 14 M102 34 Q118 4 142 14" fill="none" stroke="${ink}" stroke-width="5"/>
            <circle cx="18" cy="14" r="6.5" fill="#FF3366" stroke="${ink}" stroke-width="2.8"/>
            <circle cx="142" cy="14" r="6.5" fill="#FF3366" stroke="${ink}" stroke-width="2.8"/>
            <ellipse cx="80" cy="92" rx="52" ry="54" fill="#23253A" stroke="${ink}" stroke-width="4.2"/>
            <path d="M36 62 C52 38 108 38 124 62 C104 50 56 50 36 62 Z" fill="#43486B"/>
            <path d="M28 84 Q80 68 132 84" fill="none" stroke="#FF3366" stroke-width="5"/>
            <polygon points="44,48 73,59 50,68" fill="#FF3366" stroke="${ink}" stroke-width="3"/>
            <polygon points="116,48 87,59 110,68" fill="#FF3366" stroke="${ink}" stroke-width="3"/>
            <path d="M52 126 L62 115 L71 128 L80 115 L89 128 L98 115 L108 126" fill="#FFF" stroke="${ink}" stroke-width="2.8"/>
          </g>
        `;

      case 'rocket':
        return `
          <g transform="translate(${W * 0.5 - 26}, 136)">
            <ellipse cx="26" cy="176" rx="46" ry="20" fill="#FFF" stroke="${ink}" stroke-width="3"/>
            <polygon points="26,158 12,116 40,116" fill="#FF6B35"/>
            <polygon points="26,146 18,116 34,116" fill="#FFD166"/>
            <path d="M10 114 L2 130 L14 124 Z M42 114 L50 130 L38 124 Z" fill="#E63946" stroke="${ink}" stroke-width="3"/>
            <path d="M12 116 L12 46 Q26 10 40 46 L40 116 Z" fill="#FFF" stroke="${ink}" stroke-width="3.5"/>
            <path d="M12 46 Q26 10 40 46 Z" fill="#E63946" stroke="${ink}" stroke-width="3"/>
            <circle cx="26" cy="68" r="9" fill="#4CC9F0" stroke="${ink}" stroke-width="3"/>
          </g>
        `;

      case 'car_headlights':
        return `
          <g transform="translate(${W - 172}, ${H - 102})">
            <rect x="8" y="24" width="128" height="36" rx="10" fill="#E63946" stroke="${ink}" stroke-width="3.5"/>
            <path d="M26 24 L42 4 L102 4 L118 24 Z" fill="#4CC9F0" stroke="${ink}" stroke-width="3.5"/>
            <circle cx="22" cy="40" r="8" fill="#FFF3B0" stroke="${ink}" stroke-width="2.5"/>
            <circle cx="122" cy="40" r="8" fill="#FFF3B0" stroke="${ink}" stroke-width="2.5"/>
            <circle cx="34" cy="62" r="14" fill="#121216"/><circle cx="110" cy="62" r="14" fill="#121216"/>
            <circle cx="34" cy="62" r="6" fill="#ADB5BD"/><circle cx="110" cy="62" r="6" fill="#ADB5BD"/>
          </g>
        `;

      case 'giant_clock':
        return `
          <g transform="translate(${W - 135}, 148)">
            <circle cx="54" cy="54" r="46" fill="#FFF9DB" stroke="${ink}" stroke-width="4"/>
            <circle cx="54" cy="54" r="38" fill="none" stroke="#E63946" stroke-width="2.5" stroke-dasharray="4 6"/>
            <line x1="54" y1="54" x2="54" y2="26" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>
            <line x1="54" y1="54" x2="78" y2="48" stroke="#E63946" stroke-width="3.5" stroke-linecap="round"/>
            <circle cx="54" cy="54" r="5" fill="${ink}"/>
          </g>
        `;

      case 'blueprint_holo':
        return `
          <g transform="translate(${W * 0.5 - 48}, 152)" opacity="0.92">
            <polygon points="48,0 96,26 96,76 48,102 0,76 0,26" fill="#4CC9F0" fill-opacity="0.28" stroke="#4CC9F0" stroke-width="3"/>
            <line x1="48" y1="0" x2="48" y2="102" stroke="#FFF" stroke-width="1.8" opacity="0.7"/>
            <line x1="0" y1="26" x2="96" y2="76" stroke="#FFF" stroke-width="1.8" opacity="0.7"/>
          </g>
        `;

      case 'server_fire':
        return `
          <g transform="translate(${W - 140}, 168)">
            <rect x="20" y="34" width="76" height="106" rx="4" fill="#2B2D42" stroke="${ink}" stroke-width="3.5"/>
            <path d="M22 44 Q42 -10 58 26 Q72 -18 92 40 Q70 52 22 44 Z" fill="#FF6B35" stroke="${ink}" stroke-width="3"/>
            <path d="M36 44 Q52 10 66 34 Q78 8 82 44 Z" fill="#FFD166"/>
          </g>
        `;

      case 'trophy_crown':
        return `
          <g transform="translate(${W * 0.5 - 32}, 158)">
            <path d="M12 10 L52 10 L46 52 Q32 68 18 52 Z" fill="#FFD166" stroke="${ink}" stroke-width="3.5"/>
            <rect x="26" y="60" width="12" height="22" fill="#FFB703" stroke="${ink}" stroke-width="3"/>
            <rect x="14" y="80" width="36" height="12" rx="3" fill="${ink}"/>
          </g>
        `;

      case 'glitch_portal':
        return `
          <g transform="translate(${W - 128}, 152)">
            <ellipse cx="48" cy="64" rx="40" ry="62" fill="#7209B7" stroke="${ink}" stroke-width="4"/>
            <ellipse cx="48" cy="64" rx="26" ry="44" fill="#4CC9F0" stroke="${ink}" stroke-width="3"/>
            <ellipse cx="48" cy="64" rx="12" ry="24" fill="#FFF"/>
          </g>
        `;

      case 'paint_splatter':
        return `
          <g opacity="0.9">
            <circle cx="${W - 76}" cy="176" r="22" fill="#FF006E" stroke="${ink}" stroke-width="3"/>
            <circle cx="${W - 44}" cy="154" r="10" fill="#00F5D4" stroke="${ink}" stroke-width="2.5"/>
            <circle cx="${W - 96}" cy="204" r="12" fill="#FFD166" stroke="${ink}" stroke-width="2.5"/>
          </g>
        `;

      default:
        return '';
    }
  }

  // =========================================================================
  // EXPRESSIVE CEL-SHADED COMIC HERO (10 DISTINCT POSES!)
  // =========================================================================
  function drawComicHero(char, { x = 0, y = 0, scale = 1, flip = false, pose = 'heroic', emotion = null } = {}) {
    const c = char || fallbackCharacter('main.ts');
    const seed = (c.seed || hashPath(c.path || 'hero')) >>> 0;
    const pal = SUIT_PALETTES[seed % SUIT_PALETTES.length] || SUIT_PALETTES[0];
    const skin = SKIN_TONES[(seed >>> 3) % SKIN_TONES.length] || SKIN_TONES[0];
    const hair = HAIR_COLORS[(seed >>> 5) % HAIR_COLORS.length] || HAIR_COLORS[0];
    const ink = '#121216';

    const isGhost = !!c.isDeleted || pose === 'ghost';
    const isScarred = (c.fixRatio >= 0.3 && (c.fixCommits || 0) >= 2) || (c.traits || []).includes('BATTLE-SCARRED');
    const isKing = !!c.isProtagonist;
    const icon = c.archetypeIcon || 'spark';

    const suitMain = isGhost ? '#A5D8FF' : pal.main;
    const suitDark = isGhost ? '#74C0FC' : pal.dark;
    const capeCol = isGhost ? '#D0EBFF' : pal.accent;
    const skinBase = isGhost ? '#E7F5FF' : skin.base;
    const skinShade = isGhost ? '#BAE6FD' : skin.shade;

    const tilt = pose === 'battle' || pose === 'running' ? 11 : pose === 'shocked' ? -11 : pose === 'pointing' ? 5 : 0;
    const opacity = isGhost ? '0.82' : '1';
    let p = [];

    if (!isGhost && pose !== 'desk') {
      p.push(`<ellipse cx="90" cy="196" rx="46" ry="9" fill="#121216" opacity="0.28"/>`);
    }
    if (isGhost) {
      p.push(`<ellipse cx="90" cy="106" rx="64" ry="82" fill="#74C0FC" opacity="0.2"/><ellipse cx="90" cy="14" rx="25" ry="6.5" fill="none" stroke="#FFD166" stroke-width="4"/>`);
    }

    // Dynamic Cape
    const capePath = (pose === 'battle' || pose === 'running')
      ? 'M60 96 C20 108 0 138 0 172 C34 158 62 170 90 164 C116 170 136 156 150 166 C138 134 128 112 118 96 Z'
      : 'M58 96 C32 122 18 156 14 186 C46 176 70 184 90 176 C110 184 134 176 166 186 C162 156 148 122 122 96 Z';
    p.push(`<path d="${capePath}" fill="${capeCol}" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round"/>`);

    // Legs
    if (isGhost) {
      p.push(`<path d="M58 144 L122 144 L132 192 Q114 176 100 192 Q86 176 72 192 Q58 176 48 192 Z" fill="${suitMain}" stroke="${ink}" stroke-width="3.5"/>`);
    } else if (pose === 'running') {
      p.push(`
        <path d="M68 148 L36 184 L54 192 L84 154 Z" fill="${suitDark}" stroke="${ink}" stroke-width="3.5"/>
        <path d="M110 146 L142 178 L124 190 L96 156 Z" fill="${suitMain}" stroke="${ink}" stroke-width="3.5"/>
      `);
    } else if (pose !== 'desk') {
      p.push(`
        <path d="M66 146 L54 192 L74 192 L84 154 Z" fill="${suitDark}" stroke="${ink}" stroke-width="3.5"/>
        <path d="M114 146 L126 192 L106 192 L96 154 Z" fill="${suitMain}" stroke="${ink}" stroke-width="3.5"/>
        <path d="M50 182 L75 182 L75 196 L44 196 Q44 184 50 182 Z" fill="${ink}"/>
        <path d="M105 182 L130 182 Q136 184 136 196 L105 196 Z" fill="${ink}"/>
      `);
    }

    // Torso
    p.push(`
      <path d="M54 96 L126 96 L118 152 L62 152 Z" fill="${suitMain}" stroke="${ink}" stroke-width="3.8" stroke-linejoin="round"/>
      <path d="M54 96 L82 96 L78 152 L62 152 Z" fill="${suitDark}" opacity="0.55"/>
      <ellipse cx="55" cy="100" rx="14" ry="10" fill="${suitDark}" stroke="${ink}" stroke-width="3.2"/>
      <ellipse cx="125" cy="100" rx="14" ry="10" fill="${suitMain}" stroke="${ink}" stroke-width="3.2"/>
      <rect x="61" y="138" width="58" height="12" fill="${ink}"/>
      <polygon points="81,135 99,135 103,144 99,153 81,153 77,144" fill="${pal.accent}" stroke="${ink}" stroke-width="2.5"/>
    `);

    // Arms by Pose!
    if (pose === 'victory') {
      p.push(`
        <path d="M54 102 L32 64 L44 50" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M54 102 L32 64 L44 50" fill="none" stroke="${suitDark}" stroke-width="7.5" stroke-linecap="round"/>
        <path d="M126 102 L148 64 L136 50" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M126 102 L148 64 L136 50" fill="none" stroke="${suitMain}" stroke-width="7.5" stroke-linecap="round"/>
      `);
    } else if (pose === 'pointing') {
      p.push(`
        <path d="M54 102 L38 124 L54 136" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M54 102 L38 124 L54 136" fill="none" stroke="${suitDark}" stroke-width="7.5" stroke-linecap="round"/>
        <path d="M126 102 L166 86 L180 78" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M126 102 L166 86 L180 78" fill="none" stroke="${suitMain}" stroke-width="7.5" stroke-linecap="round"/>
        <circle cx="180" cy="78" r="8" fill="${pal.accent}" stroke="${ink}" stroke-width="2.8"/>
      `);
    } else if (pose === 'thinking') {
      p.push(`
        <path d="M54 102 L40 128 L76 128" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M54 102 L40 128 L76 128" fill="none" stroke="${suitDark}" stroke-width="7.5" stroke-linecap="round"/>
        <path d="M126 102 L134 118 L104 92" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M126 102 L134 118 L104 92" fill="none" stroke="${suitMain}" stroke-width="7.5" stroke-linecap="round"/>
      `);
    } else if (pose === 'facepalm') {
      p.push(`
        <path d="M54 102 L36 126 L54 136" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M54 102 L36 126 L54 136" fill="none" stroke="${suitDark}" stroke-width="7.5" stroke-linecap="round"/>
        <path d="M126 102 L134 80 L98 66" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M126 102 L134 80 L98 66" fill="none" stroke="${suitMain}" stroke-width="7.5" stroke-linecap="round"/>
      `);
    } else if (pose === 'shocked') {
      p.push(`
        <path d="M54 104 L30 84 L36 62" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M54 104 L30 84 L36 62" fill="none" stroke="${suitDark}" stroke-width="7.5" stroke-linecap="round"/>
        <path d="M126 104 L152 84 L144 62" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M126 104 L152 84 L144 62" fill="none" stroke="${suitMain}" stroke-width="7.5" stroke-linecap="round"/>
      `);
    } else if (pose === 'battle') {
      p.push(`
        <path d="M54 102 L30 120 L40 134" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M54 102 L30 120 L40 134" fill="none" stroke="${suitDark}" stroke-width="7.5" stroke-linecap="round"/>
        <path d="M126 102 L156 108 L166 96" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M126 102 L156 108 L166 96" fill="none" stroke="${suitMain}" stroke-width="7.5" stroke-linecap="round"/>
        <polygon points="164,96 206,66 196,86 172,102" fill="#4CC9F0" stroke="${ink}" stroke-width="3"/>
      `);
    } else {
      p.push(`
        <path d="M54 102 L36 122 L54 138" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M54 102 L36 122 L54 138" fill="none" stroke="${suitDark}" stroke-width="7.5" stroke-linecap="round"/>
        <path d="M126 102 L144 122 L126 138" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M126 102 L144 122 L126 138" fill="none" stroke="${suitMain}" stroke-width="7.5" stroke-linecap="round"/>
      `);
    }

    // Neck + Sculpted Head
    p.push(`<rect x="81" y="84" width="18" height="14" fill="${skinShade}" stroke="${ink}" stroke-width="3"/>`);
    p.push(`
      <path d="M58 58 C58 32 122 32 122 58 L119 76 C117 87 104 94 90 94 C76 94 63 87 61 76 Z"
        fill="${skinBase}" stroke="${ink}" stroke-width="3.8"/>
      <path d="M58 58 C58 38 76 34 84 34 C76 46 74 72 86 93 C74 92 63 86 61 76 Z" fill="${skinShade}" opacity="0.62"/>
    `);

    // Headgear / Hair
    if (icon === 'wand') {
      p.push(`<path d="M44 48 Q90 36 136 48 L96 4 Z" fill="${suitMain}" stroke="${ink}" stroke-width="3.8"/><path d="M58 43 Q90 36 122 43" fill="none" stroke="${pal.accent}" stroke-width="5"/>`);
    } else if (icon === 'brush') {
      p.push(`<path d="M52 46 C48 20 118 14 130 40 C114 48 68 50 52 46 Z" fill="${suitMain}" stroke="${ink}" stroke-width="3.8"/>`);
    } else if (icon === 'shield' || icon === 'sword') {
      p.push(`<path d="M56 58 C54 24 126 24 124 58 L114 49 L90 56 L66 49 Z" fill="${suitMain}" stroke="${ink}" stroke-width="3.8"/><path d="M84 28 Q90 4 112 18 Q100 28 96 32 Z" fill="${pal.accent}" stroke="${ink}" stroke-width="3"/>`);
    } else if (icon === 'gear') {
      p.push(`<path d="M56 54 C58 26 122 26 124 54 L112 42 L90 46 L68 42 Z" fill="${hair}" stroke="${ink}" stroke-width="3"/><circle cx="74" cy="40" r="10" fill="#FFB703" stroke="${ink}" stroke-width="3"/><circle cx="106" cy="40" r="10" fill="#FFB703" stroke="${ink}" stroke-width="3"/>`);
    } else if (icon === 'vault') {
      p.push(`<path d="M50 78 C46 22 134 22 130 78 C120 48 108 38 90 38 C72 38 60 48 50 78 Z" fill="${suitMain}" stroke="${ink}" stroke-width="3.8"/>`);
    } else {
      p.push(`<path d="M55 56 C52 28 76 18 94 22 C112 20 128 32 125 56 L116 44 L106 50 L96 38 L82 48 L72 40 Z" fill="${hair}" stroke="${ink}" stroke-width="3.2"/>`);
    }

    if (isKing && !isGhost) {
      p.push(`<polygon points="68,30 72,9 84,22 90,5 96,22 108,9 112,30" fill="#FFD166" stroke="${ink}" stroke-width="3.2"/><circle cx="90" cy="21" r="3.5" fill="#E63946"/>`);
    }

    // Expressions
    const emo = emotion || (isGhost ? 'ghost' : pose === 'battle' || isScarred ? 'fierce' : pose === 'shocked' ? 'shocked' : pose === 'desk' || pose === 'facepalm' ? 'tired' : pose === 'thinking' ? 'smug' : 'confident');
    if (emo === 'ghost') {
      p.push(`<path d="M72 62 Q78 55 84 62 M96 62 Q102 55 108 62" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="90" cy="78" rx="6" ry="5" fill="${ink}"/>`);
    } else if (emo === 'shocked') {
      p.push(`<circle cx="77" cy="63" r="6.5" fill="#FFF" stroke="${ink}" stroke-width="2.8"/><circle cx="77" cy="63" r="2.2" fill="${ink}"/><circle cx="103" cy="63" r="6.5" fill="#FFF" stroke="${ink}" stroke-width="2.8"/><circle cx="103" cy="63" r="2.2" fill="${ink}"/><ellipse cx="90" cy="80" rx="7" ry="8.5" fill="${ink}"/><path d="M129 44 Q138 56 129 63 Q120 56 129 44 Z" fill="#4CC9F0" stroke="${ink}" stroke-width="2.2"/>`);
    } else if (emo === 'fierce') {
      p.push(`<polygon points="69,59 85,63 73,68" fill="#FFF" stroke="${ink}" stroke-width="2.2"/><circle cx="77" cy="64" r="2.6" fill="${ink}"/><polygon points="111,59 95,63 107,68" fill="#FFF" stroke="${ink}" stroke-width="2.2"/><circle cx="103" cy="64" r="2.6" fill="${ink}"/><line x1="68" y1="54" x2="86" y2="60" stroke="${ink}" stroke-width="3.8"/><line x1="112" y1="54" x2="94" y2="60" stroke="${ink}" stroke-width="3.8"/><path d="M78 80 Q90 73 102 80 L98 83 Q90 78 82 83 Z" fill="#FFF" stroke="${ink}" stroke-width="2.4"/>`);
    } else if (emo === 'tired') {
      p.push(`<rect x="70" y="61" width="14" height="5" rx="2" fill="${ink}"/><rect x="96" y="61" width="14" height="5" rx="2" fill="${ink}"/><path d="M80 81 Q90 77 100 82" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`);
    } else if (emo === 'smug') {
      p.push(`<ellipse cx="77" cy="63" rx="4.5" ry="5" fill="${ink}"/><ellipse cx="103" cy="63" rx="4.5" ry="5" fill="${ink}"/><path d="M70 55 L84 57 M96 53 Q104 49 111 54" fill="none" stroke="${ink}" stroke-width="3"/><path d="M78 78 Q92 84 106 73" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>`);
    } else {
      p.push(`<ellipse cx="77" cy="63" rx="4.5" ry="5.5" fill="${ink}"/><ellipse cx="103" cy="63" rx="4.5" ry="5.5" fill="${ink}"/><circle cx="78.5" cy="61" r="1.7" fill="#FFF"/><circle cx="104.5" cy="61" r="1.7" fill="#FFF"/><path d="M77 77 Q90 86 105 76" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>`);
    }

    if (icon === 'scroll') {
      p.push(`<rect x="67" y="56" width="19" height="14" rx="4" fill="none" stroke="${ink}" stroke-width="2.8"/><rect x="94" y="56" width="19" height="14" rx="4" fill="none" stroke="${ink}" stroke-width="2.8"/><line x1="86" y1="63" x2="94" y2="63" stroke="${ink}" stroke-width="2.8"/>`);
    }

    if (isScarred) {
      p.push(`<g transform="translate(107, 72) rotate(-20)"><rect x="-10" y="-4" width="20" height="8" rx="2.5" fill="#FFF3BF" stroke="${ink}" stroke-width="2"/></g>`);
    }

    const baseTransform = flip
      ? `translate(${x + 180 * scale}, ${y}) scale(${-scale}, ${scale})`
      : `translate(${x}, ${y}) scale(${scale})`;
    return `<g transform="${baseTransform}" opacity="${opacity}"><g transform="rotate(${tilt} 90 120)">${p.join('')}</g></g>`;
  }

  function drawSpeechBubble({ x, y, width, text, speaker, tailX, tailY, align = 'left' }) {
    const lines = wrapText(text, Math.max(20, Math.floor((width - 22) / 6.7)), 3);
    const lineH = 15;
    const padY = 10;
    const hasSpeaker = !!speaker;
    const h = padY * 2 + lines.length * lineH + (hasSpeaker ? 12 : 0);
    const baseTailX = Math.max(x + 22, Math.min(x + width - 22, align === 'right' ? x + width - 40 : x + 40));

    const textEls = lines
      .map((ln, idx) => `<text x="${x + 12}" y="${y + padY + (hasSpeaker ? 12 : 0) + 11 + idx * lineH}" font-family="'Comic Neue', 'Trebuchet MS', sans-serif" font-size="13" font-weight="700" fill="#121216">${esc(ln)}</text>`)
      .join('');

    return `
      <g>
        <rect x="${x + 4}" y="${y + 4}" width="${width}" height="${h}" rx="16" fill="#121216"/>
        <path d="M${baseTailX - 10} ${y + h - 4} Q${(baseTailX + tailX) / 2 - 4} ${(y + h + tailY) / 2} ${tailX} ${tailY} Q${(baseTailX + tailX) / 2 + 12} ${(y + h + tailY) / 2 - 6} ${baseTailX + 12} ${y + h - 4} Z"
          fill="#FFFFFF" stroke="#121216" stroke-width="3" stroke-linejoin="round"/>
        <rect x="${x}" y="${y}" width="${width}" height="${h}" rx="16" fill="#FFFFFF" stroke="#121216" stroke-width="3"/>
        <rect x="${baseTailX - 9}" y="${y + h - 7}" width="20" height="6" fill="#FFFFFF"/>
        ${hasSpeaker ? `<text x="${x + 12}" y="${y + 18}" font-family="'Bangers', 'Impact', sans-serif" font-size="11.5" letter-spacing="0.9" fill="#E63946">${esc(speaker.toUpperCase())}:</text>` : ''}
        ${textEls}
      </g>
    `;
  }

  function drawNarratorBox(text, maxW) {
    if (!text) return '';
    const lines = wrapText(text.toUpperCase(), Math.max(30, Math.floor((maxW - 20) / 6.8)), 2);
    const boxW = Math.min(maxW, Math.max(185, Math.max(...lines.map((l) => l.length)) * 7.1 + 24));
    const boxH = 12 + lines.length * 15;
    const tEls = lines
      .map((ln, i) => `<text x="18" y="${24 + i * 15}" font-family="'Comic Neue', 'Trebuchet MS', sans-serif" font-size="11.5" font-weight="900" letter-spacing="0.35" fill="#121216">${esc(ln)}</text>`)
      .join('');
    return `<g><rect x="12" y="12" width="${boxW}" height="${boxH}" fill="#121216"/><rect x="8" y="8" width="${boxW}" height="${boxH}" fill="#FFE066" stroke="#121216" stroke-width="3"/>${tEls}</g>`;
  }

  function drawComicSFX(cx, cy, text, { fill = '#E63946', strokeText = '#121216', burstFill = '#FFD166', rotate = -9, scale = 0.9 } = {}) {
    const spikes = 11;
    const rOut = 56 * scale;
    const rIn = 34 * scale;
    const pts = [];
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? rOut : rIn;
      const a = (Math.PI * i) / spikes - Math.PI / 2;
      pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
    }
    const label = String(text || 'POW!').toUpperCase();
    const fSize = Math.round((label.length > 7 ? 16 : 21) * scale);
    return `
      <g transform="rotate(${rotate} ${cx} ${cy})">
        <polygon points="${pts.join(' ')}" fill="#121216" transform="translate(4.5,4.5)"/>
        <polygon points="${pts.join(' ')}" fill="${burstFill}" stroke="#121216" stroke-width="3" stroke-linejoin="round"/>
        <text x="${cx + 2.5}" y="${cy + fSize * 0.34 + 2.5}" text-anchor="middle" font-family="'Bangers', 'Impact', sans-serif" font-size="${fSize}" letter-spacing="1.4" fill="#121216">${esc(label)}</text>
        <text x="${cx}" y="${cy + fSize * 0.34}" text-anchor="middle" font-family="'Bangers', 'Impact', sans-serif" font-size="${fSize}" letter-spacing="1.4" fill="${fill}" stroke="${strokeText}" stroke-width="1.3" paint-order="stroke">${esc(label)}</text>
      </g>
    `;
  }

  // =========================================================================
  // COMPOSABLE GRAPHIC-NOVEL PANEL RENDERER
  // =========================================================================
  function renderComicPanelArt(panel, charactersByPath) {
    const id = uid('c3');
    const isWide = panel.layout === 'wide';
    const W = isWide ? 760 : 460;
    const H = 350;
    const seed = hashPath((panel.commitHash || '') + (panel.id || '') + (panel.headline || ''));

    // Read directed scene recipe (or deterministically compose one from panel type + seed)
    const dir = panel.scene || {};
    const setting = dir.setting && ENGINE_CATALOG.settings.includes(dir.setting)
      ? dir.setting
      : ENGINE_CATALOG.settings[seed % ENGINE_CATALOG.settings.length];
    const mood = dir.mood && MOODS[dir.mood]
      ? dir.mood
      : ENGINE_CATALOG.moods[(seed >>> 4) % ENGINE_CATALOG.moods.length];
    const camera = dir.camera && ENGINE_CATALOG.cameras.includes(dir.camera)
      ? dir.camera
      : ENGINE_CATALOG.cameras[(seed >>> 7) % ENGINE_CATALOG.cameras.length];
    const pose1 = dir.pose && ENGINE_CATALOG.poses.includes(dir.pose) ? dir.pose : 'heroic';
    const pose2 = dir.pose2 && ENGINE_CATALOG.poses.includes(dir.pose2) ? dir.pose2 : 'thinking';
    const prop = dir.prop && ENGINE_CATALOG.props.includes(dir.prop) ? dir.prop : 'none';

    const featured = (panel.featuredFiles || []).map((fp) => charactersByPath.get(fp) || fallbackCharacter(fp));
    const hero1 = featured[0] || fallbackCharacter(panel.speakerFile || 'core.ts');
    const hero2 = featured[1] || null;

    const dialogue = Array.isArray(panel.dialogue) && panel.dialogue.length > 0
      ? panel.dialogue
      : [{ speaker: hero1.basename, text: panel.speechBubble || panel.rawMessage || '' }];

    let backdrop = renderSettingBackdrop(setting, mood, W, H, seed, id);
    let propSvg = renderSceneProp(prop, W, H, isWide);
    let actors = '';
    let foreground = '';

    // Camera Framing Changes Composition Dramatically!
    let h1HeadX = isWide ? 220 : 140;
    let h1HeadY = 178;
    let h2HeadX = isWide ? 540 : 335;
    let h2HeadY = 182;

    if (setting === 'midnight_desk') {
      h1HeadX = isWide ? 245 : 148;
      actors = drawComicHero(hero1, { x: h1HeadX - 88, y: 138, scale: 1.0, pose: 'desk', emotion: 'tired' });
      const clockText = /\d{2}:\d{2}/.test(panel.sfx || '') ? panel.sfx.replace(/!$/, '') : '02:14 AM';
      foreground = `
        <rect x="0" y="${H - 74}" width="${W}" height="74" fill="#1F2433" stroke="#121216" stroke-width="4"/>
        <rect x="0" y="${H - 74}" width="${W}" height="10" fill="#343A50"/>
        <g transform="translate(${W - 165}, ${H - 154})">
          <rect x="0" y="0" width="136" height="82" rx="6" fill="#0B132B" stroke="#121216" stroke-width="4"/>
          <rect x="8" y="8" width="120" height="66" rx="3" fill="#0F2942"/>
          <rect x="16" y="18" width="66" height="5" fill="#4CC9F0"/>
          <rect x="16" y="30" width="96" height="5" fill="#63E6BE"/>
          <rect x="26" y="42" width="74" height="5" fill="#FFD166"/>
          <rect x="16" y="54" width="84" height="5" fill="#FF6B6B"/>
          <rect x="56" y="82" width="24" height="14" fill="#121216"/>
        </g>
        <g transform="translate(20, ${H - 58})">
          <rect x="0" y="0" width="112" height="34" rx="5" fill="#121216" stroke="#FF4D4F" stroke-width="2.5"/>
          <text x="56" y="22" text-anchor="middle" font-family="monospace" font-size="15" font-weight="bold" fill="#FF4D4F">${esc(clockText)}</text>
        </g>
      `;
    } else if (camera === 'closeup') {
      // Dramatic Close-Up Shot (big expressive shoulder-up portrait!)
      h1HeadX = isWide ? 290 : 175;
      h1HeadY = 170;
      actors = `
        ${drawComicHero(hero1, { x: h1HeadX - 135, y: 122, scale: 1.5, pose: pose1 })}
        ${isWide && hero2 && prop === 'none' ? drawComicHero(hero2, { x: W - 265, y: 158, scale: 1.15, flip: true, pose: pose2 }) : ''}
      `;
    } else if (camera === 'split_vs') {
      // Diagonal Comic VS Split-Screen!
      backdrop += `
        <polygon points="${W * 0.56},0 ${W},0 ${W},${H} ${W * 0.42},${H}" fill="${MOODS[mood]?.dark || '#121216'}" opacity="0.34"/>
        <line x1="${W * 0.56}" y1="0" x2="${W * 0.42}" y2="${H}" stroke="#121216" stroke-width="6"/>
      `;
      h1HeadX = isWide ? 190 : 120;
      h2HeadX = isWide ? 565 : 335;
      actors = `
        ${drawComicHero(hero1, { x: h1HeadX - 88, y: 142, scale: 1.0, pose: pose1 === 'heroic' ? 'battle' : pose1 })}
        ${prop === 'bug_kaiju' ? '' : (hero2 ? drawComicHero(hero2, { x: h2HeadX - 88, y: 144, scale: 0.98, flip: true, pose: pose2 }) : '')}
      `;
    } else if (camera === 'low_angle') {
      // Hero towering up from bottom edge!
      h1HeadX = isWide ? 250 : 165;
      h1HeadY = 158;
      actors = `
        ${drawComicHero(hero1, { x: h1HeadX - 115, y: 120, scale: 1.28, pose: pose1 })}
        ${isWide && hero2 && prop === 'none' ? drawComicHero(hero2, { x: W - 245, y: 162, scale: 0.92, flip: true, pose: pose2 }) : ''}
      `;
    } else if (camera === 'action_leap') {
      // Dynamic diagonal leap across speed-lines!
      backdrop += drawSpeedLines(W, H, W * 0.5, H * 0.55, 24, '#FFF', 0.18);
      h1HeadX = isWide ? 245 : 155;
      h1HeadY = 166;
      actors = `
        <g transform="rotate(-8 ${h1HeadX} 210)">${drawComicHero(hero1, { x: h1HeadX - 88, y: 132, scale: 1.02, pose: pose1 === 'heroic' ? 'running' : pose1 })}</g>
        ${hero2 && prop === 'none' ? `<g transform="rotate(6 ${h2HeadX} 220)">${drawComicHero(hero2, { x: h2HeadX - 85, y: 148, scale: 0.9, flip: true, pose: pose2 })}</g>` : ''}
      `;
    } else {
      // Wide / Two-Shot / Dutch Tilt framing
      h1HeadX = isWide ? 215 : (hero2 && prop === 'none' ? 132 : 152);
      h2HeadX = isWide ? 545 : 332;
      actors = `
        ${drawComicHero(hero1, { x: h1HeadX - 88, y: 142, scale: 0.98, pose: pose1 })}
        ${hero2 && prop === 'none' ? drawComicHero(hero2, { x: h2HeadX - 85, y: 150, scale: 0.92, flip: true, pose: pose2 }) : ''}
      `;
    }

    // SFX Starburst (varied color combo per panel!)
    const sfxStyles = [
      { fill: '#E63946', burstFill: '#FFD166', rotate: -9 },
      { fill: '#FFF', burstFill: '#E63946', rotate: 9 },
      { fill: '#121216', strokeText: 'none', burstFill: '#4CC9F0', rotate: -6 },
      { fill: '#FFD166', burstFill: '#7209B7', rotate: 11 },
    ];
    const st = sfxStyles[seed % sfxStyles.length];
    const sfxSvg = setting === 'midnight_desk'
      ? ''
      : drawComicSFX(W - 84, 80, panel.sfx || 'ZAP!', { ...st, scale: 0.88 });

    // Speech Bubbles (2-way banter on wide panels AND when two heroes are visible!)
    let bubbles = '';
    if (dialogue[0] && dialogue[0].text) {
      const b1W = isWide ? 280 : 240;
      bubbles += drawSpeechBubble({
        x: isWide ? 20 : 14,
        y: 52,
        width: b1W,
        speaker: dialogue[0].speaker,
        text: dialogue[0].text,
        tailX: h1HeadX - 8,
        tailY: h1HeadY - 8,
        align: 'left',
      });
    }
    if (isWide && dialogue[1] && dialogue[1].text && hero2) {
      const b2W = 250;
      bubbles += drawSpeechBubble({
        x: Math.max(316, W - b2W - 148),
        y: 62,
        width: b2W,
        speaker: dialogue[1].speaker,
        text: dialogue[1].text,
        tailX: h2HeadX + 8,
        tailY: h2HeadY - 8,
        align: 'right',
      });
    }

    const narratorSvg = drawNarratorBox(panel.narratorBox || '', isWide ? 540 : 350);
    const dutchWrapStart = camera === 'dutch_tilt' ? `<g transform="rotate(-3.2 ${W / 2} ${H / 2}) scale(1.06) translate(${-W * 0.03}, ${-H * 0.03})">` : '<g>';

    return `
      <svg viewBox="0 0 ${W} ${H}" class="panel-scene-svg" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
        ${dutchWrapStart}
          ${backdrop}
          ${propSvg}
          ${actors}
          ${foreground}
        </g>
        ${sfxSvg}
        ${bubbles}
        ${narratorSvg}
        <rect x="2" y="2" width="${W - 4}" height="${H - 4}" fill="none" stroke="#121216" stroke-width="4"/>
      </svg>
    `;
  }

  function renderCharacterAvatar(character) {
    const id = uid('av3');
    const seed = (character.seed || 7) >>> 0;
    const pal = SUIT_PALETTES[seed % SUIT_PALETTES.length] || SUIT_PALETTES[0];
    return `
      <svg viewBox="0 0 180 180" class="avatar-svg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(character.basename)}">
        <defs><pattern id="${id}_dots" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.4" fill="#121216" opacity="0.14"/></pattern></defs>
        <rect width="180" height="180" fill="${character.isDeleted ? '#E7F5FF' : pal.light}"/>
        <rect width="180" height="180" fill="url(#${id}_dots)"/>
        ${drawSpeedLines(180, 180, 90, 95, 16, pal.main, 0.16)}
        ${drawComicHero(character, { x: 0, y: 12, scale: 1.0, pose: character.isDeleted ? 'ghost' : 'heroic' })}
      </svg>
    `;
  }

  function renderDuoArt(duo, charA, charB) {
    const id = uid('duo3');
    const a = charA || fallbackCharacter(duo.fileA);
    const b = charB || fallbackCharacter(duo.fileB);
    return `
      <svg viewBox="0 0 380 175" class="duo-svg" xmlns="http://www.w3.org/2000/svg">
        <defs><pattern id="${id}_dots" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.4" fill="#121216" opacity="0.14"/></pattern></defs>
        <polygon points="0,0 200,0 180,175 0,175" fill="#BDE0FE"/>
        <polygon points="200,0 380,0 380,175 180,175" fill="#FFCCD5"/>
        <rect width="380" height="175" fill="url(#${id}_dots)"/>
        <line x1="200" y1="0" x2="180" y2="175" stroke="#121216" stroke-width="4.5"/>
        <polyline points="122,94 162,74 182,102 216,76 258,96" fill="none" stroke="#121216" stroke-width="8" stroke-linejoin="round"/>
        <polyline points="122,94 162,74 182,102 216,76 258,96" fill="none" stroke="#FFD166" stroke-width="4" stroke-linejoin="round"/>
        ${drawComicHero(a, { x: 8, y: 10, scale: 0.86, pose: 'pointing' })}
        ${drawComicHero(b, { x: 218, y: 10, scale: 0.86, flip: true, pose: 'heroic' })}
        <circle cx="190" cy="88" r="26" fill="#121216" transform="translate(3,3)"/>
        <circle cx="190" cy="88" r="26" fill="#FFD166" stroke="#121216" stroke-width="3.5"/>
        <text x="190" y="94" text-anchor="middle" font-family="'Bangers', 'Impact', sans-serif" font-size="18" fill="#121216">${duo.bondStrength}%</text>
      </svg>
    `;
  }

  function renderCoverTeamArt(characters, repoTitle) {
    const id = uid('cov3');
    const c0 = characters[0] || fallbackCharacter('core.ts');
    const c1 = characters[1] || fallbackCharacter('ui.tsx');
    const c2 = characters[2] || fallbackCharacter('world.js');
    return `
      <svg viewBox="0 0 760 360" class="cover-splash-svg" xmlns="http://www.w3.org/2000/svg">
        ${renderSettingBackdrop('rooftop_sunrise', 'golden_hour', 760, 360, hashPath(repoTitle || 'cover'), id)}
        ${drawComicHero(c1, { x: 75, y: 145, scale: 1.05, pose: 'battle' })}
        ${drawComicHero(c2, { x: 495, y: 145, scale: 1.05, flip: true, pose: 'pointing' })}
        ${drawComicHero(c0, { x: 275, y: 105, scale: 1.24, pose: 'victory', emotion: 'confident' })}
        ${drawComicSFX(655, 76, 'ISSUE #1!', { fill: '#FFF', burstFill: '#E63946', rotate: 8, scale: 1.05 })}
      </svg>
    `;
  }

  global.ComicEngine = {
    CATALOG: ENGINE_CATALOG,
    renderCharacterAvatar,
    renderComicPanelArt,
    renderDuoArt,
    renderCoverTeamArt,
  };
})(typeof window !== 'undefined' ? window : globalThis);
