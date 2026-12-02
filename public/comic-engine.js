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
  // 5 UNMISTAKABLE ICONIC SILHOUETTES (Scott McCloud Silhouette Test!)
  // Types: 'builder' | 'ai_bot' | 'duck' | 'coauthor' | 'glitch'
  // =========================================================================

  function drawFootNameplate(cx, y, label, bg = '#121216', fg = '#FFE066') {
    const clean = String(label || '').toUpperCase().slice(0, 14);
    if (!clean) return '';
    const w = Math.max(58, clean.length * 7.8 + 18);
    return `
      <g transform="translate(${(cx - w / 2).toFixed(1)}, ${y})">
        <rect x="2" y="2" width="${w}" height="19" rx="4" fill="#000" opacity="0.5"/>
        <rect x="0" y="0" width="${w}" height="19" rx="4" fill="${bg}" stroke="#121216" stroke-width="2"/>
        <text x="${(w / 2).toFixed(1)}" y="13.5" text-anchor="middle" font-family="'Bangers', 'Impact', sans-serif" font-size="12" letter-spacing="1" fill="${fg}">${esc(clean)}</text>
      </g>
    `;
  }

  // 1. FLOATING AI BOT BUDDY (Claude / Copilot / Codex) — 100% distinct silhouette!
  function drawAiBotFigure({ x = 0, y = 0, scale = 1, flip = false, emotion = 'confident' } = {}) {
    const ink = '#121216';
    let eyes = '';
    if (emotion === 'shocked') {
      eyes = `<circle cx="74" cy="72" r="8" fill="#FF4D4F"/><circle cx="106" cy="72" r="8" fill="#FF4D4F"/><circle cx="74" cy="72" r="3" fill="#FFF"/><circle cx="106" cy="72" r="3" fill="#FFF"/>`;
    } else if (emotion === 'fierce') {
      eyes = `<polygon points="64,66 84,72 68,78" fill="#FFD166"/><polygon points="116,66 96,72 112,78" fill="#FFD166"/>`;
    } else if (emotion === 'tired') {
      eyes = `<rect x="66" y="71" width="16" height="4" rx="2" fill="#4CC9F0"/><rect x="98" y="71" width="16" height="4" rx="2" fill="#4CC9F0"/>`;
    } else if (emotion === 'smug') {
      eyes = `<path d="M66 74 Q74 66 82 74" fill="none" stroke="#00F5D4" stroke-width="4" stroke-linecap="round"/><circle cx="106" cy="72" r="6" fill="#00F5D4"/>`;
    } else {
      eyes = `<path d="M66 74 Q74 64 82 74" fill="none" stroke="#4CC9F0" stroke-width="4.5" stroke-linecap="round"/><path d="M98 74 Q106 64 114 74" fill="none" stroke="#4CC9F0" stroke-width="4.5" stroke-linecap="round"/>`;
    }

    const svg = `
      <!-- Hover Thruster Glow -->
      <ellipse cx="90" cy="186" rx="30" ry="7" fill="#4CC9F0" opacity="0.35"/>
      <polygon points="74,146 90,178 106,146" fill="#4CC9F0" opacity="0.85"/>
      <polygon points="80,146 90,168 100,146" fill="#FFF"/>
      <!-- Antenna -->
      <line x1="90" y1="18" x2="90" y2="38" stroke="${ink}" stroke-width="4.5"/>
      <circle cx="90" cy="14" r="7" fill="#FF9F1C" stroke="${ink}" stroke-width="3"/>
      <!-- Compact Rounded Bot Body -->
      <rect x="60" y="106" width="60" height="42" rx="14" fill="#E9ECEF" stroke="${ink}" stroke-width="3.8"/>
      <rect x="60" y="106" width="22" height="42" rx="10" fill="#CED4DA" opacity="0.65"/>
      <circle cx="90" cy="127" r="9" fill="#4CC9F0" stroke="${ink}" stroke-width="2.6"/>
      <!-- Little Expressive Floating Hands -->
      <circle cx="42" cy="120" r="10" fill="#FFD166" stroke="${ink}" stroke-width="3"/>
      <circle cx="138" cy="112" r="10" fill="#FFD166" stroke="${ink}" stroke-width="3"/>
      <!-- Oversized Glossy Visor Head -->
      <rect x="44" y="38" width="92" height="68" rx="22" fill="#F8F9FA" stroke="${ink}" stroke-width="4"/>
      <rect x="54" y="50" width="72" height="44" rx="12" fill="#12182B" stroke="${ink}" stroke-width="3"/>
      ${eyes}
      <path d="M62 56 L78 56" stroke="#FFF" stroke-width="2.5" opacity="0.3" stroke-linecap="round"/>
    `;
    const tr = flip ? `translate(${x + 180 * scale}, ${y}) scale(${-scale}, ${scale})` : `translate(${x}, ${y}) scale(${scale})`;
    return `<g transform="${tr}">${svg}</g>`;
  }

  // 2. ICONIC YELLOW RUBBER DUCK IN GLASSES ("DUCKY") — Unmistakable solo-dev sidekick!
  function drawRubberDuckFigure({ x = 0, y = 0, scale = 1, flip = false, emotion = 'confident' } = {}) {
    const ink = '#121216';
    const brow = emotion === 'shocked'
      ? `<path d="M64 56 Q72 50 80 56 M96 56 Q104 50 112 56" fill="none" stroke="${ink}" stroke-width="3"/>`
      : emotion === 'fierce'
      ? `<line x1="62" y1="54" x2="82" y2="62" stroke="${ink}" stroke-width="3.5"/><line x1="114" y1="54" x2="94" y2="62" stroke="${ink}" stroke-width="3.5"/>`
      : '';
    const svg = `
      <!-- Hover Cushion Shadow -->
      <ellipse cx="90" cy="186" rx="44" ry="9" fill="#121216" opacity="0.28"/>
      <!-- Round Duck Body -->
      <path d="M40 132 C38 102 68 96 102 98 C134 98 152 114 148 144 C144 172 118 182 88 182 C54 182 38 164 40 132 Z"
        fill="#FFD166" stroke="${ink}" stroke-width="4"/>
      <!-- Tail tuft -->
      <path d="M138 118 L158 104 L148 134" fill="#FFD166" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/>
      <!-- Wing -->
      <path d="M68 124 C98 118 118 134 110 154 C96 164 66 156 64 138 Z" fill="#FFB703" stroke="${ink}" stroke-width="3.2"/>
      <!-- Duck Head -->
      <circle cx="84" cy="74" r="34" fill="#FFD166" stroke="${ink}" stroke-width="4"/>
      <!-- Hair feather tuft -->
      <path d="M80 40 Q86 24 96 34 Q90 38 92 42" fill="#FFD166" stroke="${ink}" stroke-width="3.2"/>
      <!-- Expressive Orange Bill -->
      <path d="M42 78 C24 78 24 96 46 96 L64 92 L62 76 Z" fill="#FF6B35" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round"/>
      <line x1="34" y1="87" x2="58" y2="85" stroke="${ink}" stroke-width="2.5"/>
      <!-- Oversized Nerd Glasses! -->
      <circle cx="72" cy="70" r="12" fill="#FFF" stroke="${ink}" stroke-width="3.2"/>
      <circle cx="100" cy="70" r="12" fill="#FFF" stroke="${ink}" stroke-width="3.2"/>
      <line x1="84" y1="70" x2="88" y2="70" stroke="${ink}" stroke-width="3.2"/>
      <circle cx="70" cy="70" r="4.5" fill="${ink}"/>
      <circle cx="98" cy="70" r="4.5" fill="${ink}"/>
      <circle cx="68.5" cy="68.5" r="1.6" fill="#FFF"/>
      <circle cx="96.5" cy="68.5" r="1.6" fill="#FFF"/>
      ${brow}
    `;
    const tr = flip ? `translate(${x + 180 * scale}, ${y}) scale(${-scale}, ${scale})` : `translate(${x}, ${y}) scale(${scale})`;
    return `<g transform="${tr}">${svg}</g>`;
  }

  // 3. HUMAN DEV BUILDER (Hoodie + Headphones around neck — NO weird superhero cape!)
  function drawHumanDevFigure(actor, { x = 0, y = 0, scale = 1, flip = false, pose = 'heroic', emotion = null } = {}) {
    const seed = (actor.seed || hashPath(actor.name || 'builder')) >>> 0;
    const isCo = actor.actorType === 'coauthor';
    const hoodieMain = isCo ? '#06A77D' : '#2563EB';
    const hoodieDark = isCo ? '#047857' : '#1D4ED8';
    const accent = isCo ? '#FFD166' : '#F97316';
    const skin = SKIN_TONES[isCo ? 0 : 2];
    const hair = isCo ? '#4A2C2A' : '#18181B';
    const ink = '#121216';

    const tilt = pose === 'battle' || pose === 'running' ? 8 : pose === 'shocked' ? -9 : pose === 'pointing' ? 4 : 0;
    let p = [];

    if (pose !== 'desk') {
      p.push(`<ellipse cx="90" cy="196" rx="44" ry="8" fill="#121216" opacity="0.25"/>`);
      // Jeans + Sneakers
      p.push(`
        <path d="M66 146 L58 190 L78 190 L86 154 Z" fill="#1E293B" stroke="${ink}" stroke-width="3.5"/>
        <path d="M114 146 L122 190 L102 190 L94 154 Z" fill="#334155" stroke="${ink}" stroke-width="3.5"/>
        <rect x="52" y="182" width="28" height="13" rx="5" fill="#FFF" stroke="${ink}" stroke-width="3"/>
        <rect x="100" y="182" width="28" height="13" rx="5" fill="#FFF" stroke="${ink}" stroke-width="3"/>
      `);
    }

    // Cozy Cel-Shaded Dev Hoodie
    p.push(`
      <path d="M52 96 C52 88 128 88 128 96 L122 152 L58 152 Z" fill="${hoodieMain}" stroke="${ink}" stroke-width="3.8" stroke-linejoin="round"/>
      <path d="M52 96 L84 96 L80 152 L58 152 Z" fill="${hoodieDark}" opacity="0.55"/>
      <!-- Hoodie Pocket + Drawstrings -->
      <path d="M70 128 L110 128 L114 146 L66 146 Z" fill="${hoodieDark}" stroke="${ink}" stroke-width="2.5"/>
      <line x1="82" y1="98" x2="80" y2="120" stroke="#FFF" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="98" y1="98" x2="100" y2="120" stroke="#FFF" stroke-width="2.5" stroke-linecap="round"/>
      <!-- Headphones resting around neck! -->
      <path d="M68 94 Q90 108 112 94" fill="none" stroke="${ink}" stroke-width="5"/>
      <rect x="61" y="92" width="12" height="18" rx="5" fill="${accent}" stroke="${ink}" stroke-width="2.8"/>
      <rect x="107" y="92" width="12" height="18" rx="5" fill="${accent}" stroke="${ink}" stroke-width="2.8"/>
    `);

    // Expressive Arms by Pose
    if (pose === 'victory') {
      p.push(`
        <path d="M54 102 L32 66 L44 52" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M54 102 L32 66 L44 52" fill="none" stroke="${hoodieDark}" stroke-width="7.5" stroke-linecap="round"/>
        <path d="M126 102 L148 66 L136 52" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M126 102 L148 66 L136 52" fill="none" stroke="${hoodieMain}" stroke-width="7.5" stroke-linecap="round"/>
      `);
    } else if (pose === 'pointing') {
      p.push(`
        <path d="M54 102 L40 126 L56 136" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M54 102 L40 126 L56 136" fill="none" stroke="${hoodieDark}" stroke-width="7.5" stroke-linecap="round"/>
        <path d="M126 102 L162 88 L174 82" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M126 102 L162 88 L174 82" fill="none" stroke="${hoodieMain}" stroke-width="7.5" stroke-linecap="round"/>
        <circle cx="174" cy="82" r="7.5" fill="${skin.base}" stroke="${ink}" stroke-width="2.8"/>
      `);
    } else if (pose === 'facepalm') {
      p.push(`
        <path d="M54 102 L38 128 L56 136" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M54 102 L38 128 L56 136" fill="none" stroke="${hoodieDark}" stroke-width="7.5" stroke-linecap="round"/>
        <path d="M126 102 L134 80 L98 66" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M126 102 L134 80 L98 66" fill="none" stroke="${hoodieMain}" stroke-width="7.5" stroke-linecap="round"/>
      `);
    } else if (pose === 'shocked') {
      p.push(`
        <path d="M54 104 L30 84 L38 64" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M54 104 L30 84 L38 64" fill="none" stroke="${hoodieDark}" stroke-width="7.5" stroke-linecap="round"/>
        <path d="M126 104 L150 84 L142 64" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M126 104 L150 84 L142 64" fill="none" stroke="${hoodieMain}" stroke-width="7.5" stroke-linecap="round"/>
      `);
    } else if (pose === 'battle') {
      p.push(`
        <path d="M54 102 L34 122 L46 134" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M54 102 L34 122 L46 134" fill="none" stroke="${hoodieDark}" stroke-width="7.5" stroke-linecap="round"/>
        <path d="M126 102 L156 106 L168 94" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M126 102 L156 106 L168 94" fill="none" stroke="${hoodieMain}" stroke-width="7.5" stroke-linecap="round"/>
        <!-- Giant Wrench / Bug Swatter -->
        <rect x="164" y="64" width="8" height="40" rx="3" fill="#ADB5BD" stroke="${ink}" stroke-width="2.5" transform="rotate(24 168 94)"/>
      `);
    } else {
      // Relaxed gesturing pose with coffee mug in hand
      p.push(`
        <path d="M54 102 L40 124 L56 136" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M54 102 L40 124 L56 136" fill="none" stroke="${hoodieDark}" stroke-width="7.5" stroke-linecap="round"/>
        <path d="M126 102 L144 122 L134 136" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/>
        <path d="M126 102 L144 122 L134 136" fill="none" stroke="${hoodieMain}" stroke-width="7.5" stroke-linecap="round"/>
      `);
    }

    // Neck + Human Head
    p.push(`<rect x="81" y="84" width="18" height="12" fill="${skin.shade}" stroke="${ink}" stroke-width="3"/>`);
    p.push(`
      <path d="M58 56 C58 30 122 30 122 56 L119 74 C117 85 104 92 90 92 C76 92 63 85 61 74 Z"
        fill="${skin.base}" stroke="${ink}" stroke-width="3.8"/>
      <path d="M58 56 C58 36 76 32 84 32 C76 44 74 70 86 91 C74 90 63 84 61 74 Z" fill="${skin.shade}" opacity="0.5"/>
    `);

    // Hair (or Cap for Co-Author)
    if (isCo) {
      p.push(`
        <path d="M54 50 C54 24 126 24 126 50 Z" fill="#E63946" stroke="${ink}" stroke-width="3.5"/>
        <path d="M54 50 L138 50 L132 57 L54 54 Z" fill="#9D0208" stroke="${ink}" stroke-width="3"/>
      `);
    } else {
      p.push(`
        <path d="M55 54 C52 24 78 16 96 20 C114 18 128 30 125 54 L116 42 L106 48 L96 36 L82 46 L70 38 Z"
          fill="${hair}" stroke="${ink}" stroke-width="3.2" stroke-linejoin="round"/>
      `);
    }

    // Human Expressions
    const emo = emotion || (pose === 'battle' ? 'fierce' : pose === 'shocked' ? 'shocked' : pose === 'desk' || pose === 'facepalm' ? 'tired' : pose === 'thinking' ? 'smug' : 'confident');
    if (emo === 'shocked') {
      p.push(`<circle cx="77" cy="62" r="6.5" fill="#FFF" stroke="${ink}" stroke-width="2.8"/><circle cx="77" cy="62" r="2.2" fill="${ink}"/><circle cx="103" cy="62" r="6.5" fill="#FFF" stroke="${ink}" stroke-width="2.8"/><circle cx="103" cy="62" r="2.2" fill="${ink}"/><ellipse cx="90" cy="79" rx="7" ry="8" fill="${ink}"/><path d="M128 42 Q137 54 128 60 Q119 54 128 42 Z" fill="#4CC9F0" stroke="${ink}" stroke-width="2"/>`);
    } else if (emo === 'fierce') {
      p.push(`<ellipse cx="77" cy="62" rx="4.5" ry="5" fill="${ink}"/><ellipse cx="103" cy="62" rx="4.5" ry="5" fill="${ink}"/><line x1="68" y1="53" x2="86" y2="59" stroke="${ink}" stroke-width="3.8"/><line x1="112" y1="53" x2="94" y2="59" stroke="${ink}" stroke-width="3.8"/><path d="M78 79 Q90 73 102 79" fill="none" stroke="${ink}" stroke-width="3.2"/>`);
    } else if (emo === 'tired') {
      p.push(`<rect x="70" y="60" width="14" height="4.5" rx="2" fill="${ink}"/><rect x="96" y="60" width="14" height="4.5" rx="2" fill="${ink}"/><path d="M80 80 Q90 76 100 80" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`);
    } else if (emo === 'smug') {
      p.push(`<ellipse cx="77" cy="62" rx="4.5" ry="5" fill="${ink}"/><ellipse cx="103" cy="62" rx="4.5" ry="5" fill="${ink}"/><path d="M70 54 L84 56 M96 52 Q104 48 111 53" fill="none" stroke="${ink}" stroke-width="3"/><path d="M78 77 Q92 83 105 72" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>`);
    } else {
      p.push(`<ellipse cx="77" cy="62" rx="4.5" ry="5.5" fill="${ink}"/><ellipse cx="103" cy="62" rx="4.5" ry="5.5" fill="${ink}"/><circle cx="78.5" cy="60" r="1.7" fill="#FFF"/><circle cx="104.5" cy="60" r="1.7" fill="#FFF"/><path d="M77 76 Q90 85 104 75" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>`);
    }

    const baseTransform = flip
      ? `translate(${x + 180 * scale}, ${y}) scale(${-scale}, ${scale})`
      : `translate(${x}, ${y}) scale(${scale})`;
    return `<g transform="${baseTransform}"><g transform="rotate(${tilt} 90 120)">${p.join('')}</g></g>`;
  }

  // Unified Actor Dispatcher!
  function drawCastActor(actor, opts = {}) {
    const type = actor?.actorType || 'builder';
    if (type === 'ai_bot') return drawAiBotFigure(opts);
    if (type === 'duck') return drawRubberDuckFigure(opts);
    if (type === 'glitch') {
      const s = (opts.scale || 1) * 1.02;
      return `<g transform="translate(${opts.x || 0}, ${(opts.y || 0) + 12}) scale(${s})">
        <path d="M32 76 L0 56 L-6 82 M28 98 L-4 98 L-6 122 M36 118 L8 136 L14 156" fill="none" stroke="#121216" stroke-width="6.5" stroke-linecap="round"/>
        <path d="M128 76 L160 56 L166 82 M132 98 L164 98 L166 122 M124 118 L152 136 L146 156" fill="none" stroke="#121216" stroke-width="6.5" stroke-linecap="round"/>
        <ellipse cx="80" cy="92" rx="52" ry="54" fill="#23253A" stroke="#121216" stroke-width="4.2"/>
        <path d="M28 84 Q80 68 132 84" fill="none" stroke="#FF3366" stroke-width="5"/>
        <polygon points="44,48 73,59 50,68" fill="#FF3366" stroke="#121216" stroke-width="3"/>
        <polygon points="116,48 87,59 110,68" fill="#FF3366" stroke="#121216" stroke-width="3"/>
        <path d="M52 126 L62 115 L71 128 L80 115 L89 128 L98 115 L108 126" fill="#FFF" stroke="#121216" stroke-width="2.8"/>
      </g>`;
    }
    return drawHumanDevFigure(actor || { actorType: 'builder', name: 'Builder' }, opts);
  }

  // Legacy wrapper for Cast tab file cards
  function drawComicHero(char, opts) {
    return drawCastActor(char && char.actorType ? char : { actorType: 'builder', name: char?.basename || 'Hero', seed: char?.seed }, opts);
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

  // Resolve speaker name -> unmistakable cast actor (Builder, AI Bot, Rubber Duck, Co-Author, or Glitch!)
  function resolveCastActor(speakerName, storyCast, isSecondSlot = false) {
    const cast = storyCast || {};
    const builder = cast.builder || { name: 'Builder', actorType: 'builder' };
    const sidekick = cast.sidekick || { name: 'Ducky', actorType: 'duck' };
    const villain = cast.villain || { name: 'Glitch', actorType: 'glitch' };

    const s = String(speakerName || '').trim().toLowerCase();
    if (!s) return isSecondSlot ? sidekick : builder;
    if (/\b(glitch|bug|error|crash|gremlin|monster)\b/.test(s) || s === villain.name.toLowerCase()) return villain;
    if (s === builder.name.toLowerCase() || s.startsWith(builder.name.toLowerCase().slice(0, 4))) return builder;
    if (s === sidekick.name.toLowerCase() || /\b(ducky|duck|claude|copilot|codex|bot|ai)\b/.test(s)) return sidekick;
    return isSecondSlot ? sidekick : builder;
  }

  // =========================================================================
  // COMPOSABLE GRAPHIC-NOVEL PANEL RENDERER (Scott McCloud Clarity Rules!)
  // - ZERO silent strangers: only characters who actually speak (or Glitch in battle) appear!
  // - Strict Z-Order 2-speaker bubbles on BOTH wide and half panels!
  // - Crisp foot nameplates under every actor!
  // =========================================================================
  function renderComicPanelArt(panel, charactersByPath, storyCast) {
    const id = uid('c4');
    const isWide = panel.layout === 'wide';
    const W = isWide ? 760 : 460;
    const H = 375;
    const seed = hashPath((panel.commitHash || '') + (panel.id || '') + (panel.headline || ''));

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
    const pose1 = dir.pose && ENGINE_CATALOG.poses.includes(dir.pose) ? dir.pose : 'pointing';
    const pose2 = dir.pose2 && ENGINE_CATALOG.poses.includes(dir.pose2) ? dir.pose2 : 'thinking';
    const prop = dir.prop && ENGINE_CATALOG.props.includes(dir.prop) ? dir.prop : 'none';

    const cast = storyCast || {
      builder: { name: 'Builder', actorType: 'builder' },
      sidekick: { name: 'Ducky', actorType: 'duck' },
      villain: { name: 'Glitch', actorType: 'glitch' },
    };

    const rawDialogue = Array.isArray(panel.dialogue) && panel.dialogue.length > 0
      ? panel.dialogue.filter((d) => d && d.text)
      : [{ speaker: cast.builder.name, text: panel.speechBubble || panel.rawMessage || '' }];

    const hasSecondSpeaker = rawDialogue.length >= 2;
    const actor1 = resolveCastActor(rawDialogue[0]?.speaker, cast, false);
    const actor2 = hasSecondSpeaker ? resolveCastActor(rawDialogue[1]?.speaker, cast, true) : null;

    // Avoid prop colliding with Speaker 2
    const effectiveProp = (hasSecondSpeaker && ['bug_kaiju', 'car_headlights', 'server_fire', 'giant_clock', 'glitch_portal'].includes(prop))
      ? 'none'
      : prop;

    let backdrop = renderSettingBackdrop(setting, mood, W, H, seed, id);
    let propSvg = renderSceneProp(effectiveProp, W, H, isWide);
    let actors = '';
    let foreground = '';
    let nameplates = '';

    let h1HeadX = isWide ? 205 : 128;
    let h1HeadY = 200;
    let h2HeadX = isWide ? 555 : 338;
    let h2HeadY = 205;

    if (setting === 'midnight_desk') {
      h1HeadX = isWide ? 225 : 145;
      h1HeadY = 195;
      actors = drawCastActor(actor1, { x: h1HeadX - 88, y: 162, scale: 0.96, pose: 'desk', emotion: 'tired' });
      if (actor2) {
        h2HeadX = isWide ? 470 : 322;
        h2HeadY = 200;
        actors += drawCastActor(actor2, { x: h2HeadX - 75, y: 175, scale: 0.8, flip: true, emotion: 'smug' });
      }
      const clockText = /\d{2}:\d{2}/.test(panel.sfx || '') ? panel.sfx.replace(/!$/, '') : '02:14 AM';
      foreground = `
        <rect x="0" y="${H - 72}" width="${W}" height="72" fill="#1F2433" stroke="#121216" stroke-width="4"/>
        <rect x="0" y="${H - 72}" width="${W}" height="9" fill="#343A50"/>
        <g transform="translate(${W - 158}, ${H - 148})">
          <rect x="0" y="0" width="132" height="78" rx="6" fill="#0B132B" stroke="#121216" stroke-width="4"/>
          <rect x="8" y="8" width="116" height="62" rx="3" fill="#0F2942"/>
          <rect x="16" y="18" width="64" height="5" fill="#4CC9F0"/>
          <rect x="16" y="30" width="90" height="5" fill="#63E6BE"/>
          <rect x="24" y="42" width="72" height="5" fill="#FFD166"/>
          <rect x="16" y="54" width="80" height="5" fill="#FF6B6B"/>
          <rect x="54" y="78" width="24" height="12" fill="#121216"/>
        </g>
        <g transform="translate(18, ${H - 56})">
          <rect x="0" y="0" width="108" height="32" rx="5" fill="#121216" stroke="#FF4D4F" stroke-width="2.5"/>
          <text x="54" y="21" text-anchor="middle" font-family="monospace" font-size="14" font-weight="bold" fill="#FF4D4F">${esc(clockText)}</text>
        </g>
      `;
      nameplates += drawFootNameplate(h1HeadX, H - 24, rawDialogue[0].speaker || actor1.name);
      if (actor2) nameplates += drawFootNameplate(h2HeadX, H - 24, rawDialogue[1].speaker || actor2.name, '#4CC9F0', '#121216');
    } else if (camera === 'closeup' && !actor2) {
      h1HeadX = isWide ? 290 : 195;
      h1HeadY = 186;
      actors = drawCastActor(actor1, { x: h1HeadX - 130, y: 146, scale: 1.42, pose: pose1 });
      nameplates += drawFootNameplate(h1HeadX, H - 26, rawDialogue[0].speaker || actor1.name);
    } else if (camera === 'split_vs') {
      backdrop += `
        <polygon points="${W * 0.54},0 ${W},0 ${W},${H} ${W * 0.44},${H}" fill="${MOODS[mood]?.dark || '#121216'}" opacity="0.32"/>
        <line x1="${W * 0.54}" y1="0" x2="${W * 0.44}" y2="${H}" stroke="#121216" stroke-width="5.5"/>
      `;
      h1HeadX = isWide ? 185 : 118;
      h2HeadX = isWide ? 565 : 342;
      actors = drawCastActor(actor1, { x: h1HeadX - 84, y: 168, scale: 0.96, pose: pose1 === 'heroic' ? 'battle' : pose1 });
      nameplates += drawFootNameplate(h1HeadX, H - 24, rawDialogue[0].speaker || actor1.name);
      if (actor2) {
        actors += drawCastActor(actor2, { x: h2HeadX - 84, y: 170, scale: 0.94, flip: true, pose: pose2 });
        nameplates += drawFootNameplate(h2HeadX, H - 24, rawDialogue[1].speaker || actor2.name, actor2.actorType === 'glitch' ? '#E63946' : '#4CC9F0', actor2.actorType === 'glitch' ? '#FFF' : '#121216');
      }
    } else if (camera === 'low_angle' && !actor2) {
      h1HeadX = isWide ? 280 : 185;
      h1HeadY = 182;
      actors = drawCastActor(actor1, { x: h1HeadX - 110, y: 150, scale: 1.2, pose: pose1 });
      nameplates += drawFootNameplate(h1HeadX, H - 26, rawDialogue[0].speaker || actor1.name);
    } else if (camera === 'action_leap') {
      backdrop += drawSpeedLines(W, H, W * 0.5, H * 0.6, 22, '#FFF', 0.16);
      h1HeadX = isWide ? 200 : 124;
      h2HeadX = isWide ? 550 : 340;
      actors = `<g transform="rotate(-5 ${h1HeadX} 240)">${drawCastActor(actor1, { x: h1HeadX - 84, y: 164, scale: 0.96, pose: pose1 })}</g>`;
      nameplates += drawFootNameplate(h1HeadX, H - 24, rawDialogue[0].speaker || actor1.name);
      if (actor2) {
        actors += `<g transform="rotate(4 ${h2HeadX} 240)">${drawCastActor(actor2, { x: h2HeadX - 82, y: 170, scale: 0.92, flip: true, pose: pose2 })}</g>`;
        nameplates += drawFootNameplate(h2HeadX, H - 24, rawDialogue[1].speaker || actor2.name, actor2.actorType === 'glitch' ? '#E63946' : '#4CC9F0', actor2.actorType === 'glitch' ? '#FFF' : '#121216');
      }
    } else {
      // Clean Staging: 1 centered/left speaker OR 2 speakers facing each other!
      h1HeadX = actor2 ? (isWide ? 200 : 120) : (isWide ? 260 : 175);
      h2HeadX = isWide ? 555 : 342;
      actors = drawCastActor(actor1, { x: h1HeadX - 84, y: 168, scale: 0.96, pose: pose1 });
      nameplates += drawFootNameplate(h1HeadX, H - 24, rawDialogue[0].speaker || actor1.name);
      if (actor2) {
        actors += drawCastActor(actor2, { x: h2HeadX - 82, y: 170, scale: 0.92, flip: true, pose: pose2 });
        nameplates += drawFootNameplate(h2HeadX, H - 24, rawDialogue[1].speaker || actor2.name, actor2.actorType === 'glitch' ? '#E63946' : '#4CC9F0', actor2.actorType === 'glitch' ? '#FFF' : '#121216');
      }
    }

    // SFX Starburst positioned cleanly out of bubble path
    const sfxStyles = [
      { fill: '#E63946', burstFill: '#FFD166', rotate: -8 },
      { fill: '#FFF', burstFill: '#E63946', rotate: 8 },
      { fill: '#121216', strokeText: 'none', burstFill: '#4CC9F0', rotate: -6 },
      { fill: '#FFD166', burstFill: '#7209B7', rotate: 10 },
    ];
    const st = sfxStyles[seed % sfxStyles.length];
    const sfxSvg = (setting === 'midnight_desk' || (!isWide && hasSecondSpeaker))
      ? ''
      : drawComicSFX(W - 76, 62, panel.sfx || 'ZAP!', { ...st, scale: 0.8 });

    // STRICT Z-ORDER SPEECH BUBBLES (Top-Left Bubble 1 -> Mid-Right Bubble 2!)
    // Works cleanly on BOTH wide AND half-width panels!
    let bubbles = '';
    if (rawDialogue[0] && rawDialogue[0].text) {
      const b1W = isWide ? 290 : 246;
      bubbles += drawSpeechBubble({
        x: 14,
        y: 44,
        width: b1W,
        speaker: rawDialogue[0].speaker || actor1.name,
        text: rawDialogue[0].text,
        tailX: h1HeadX - 4,
        tailY: h1HeadY - 4,
        align: 'left',
      });
    }
    if (hasSecondSpeaker && rawDialogue[1] && rawDialogue[1].text && actor2) {
      const b2W = isWide ? 275 : 238;
      const b2X = isWide ? Math.max(324, W - b2W - 144) : W - b2W - 14;
      const b2Y = isWide ? 62 : 106;
      bubbles += drawSpeechBubble({
        x: b2X,
        y: b2Y,
        width: b2W,
        speaker: rawDialogue[1].speaker || actor2.name,
        text: rawDialogue[1].text,
        tailX: h2HeadX + 4,
        tailY: h2HeadY - 4,
        align: 'right',
      });
    }

    const narratorSvg = drawNarratorBox(panel.narratorBox || '', isWide ? 550 : 390);
    const dutchWrapStart = camera === 'dutch_tilt' ? `<g transform="rotate(-2.6 ${W / 2} ${H / 2}) scale(1.05) translate(${-W * 0.025}, ${-H * 0.025})">` : '<g>';

    return `
      <svg viewBox="0 0 ${W} ${H}" class="panel-scene-svg" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
        ${dutchWrapStart}
          ${backdrop}
          ${propSvg}
          ${actors}
          ${foreground}
        </g>
        ${nameplates}
        ${sfxSvg}
        ${bubbles}
        ${narratorSvg}
        <rect x="2" y="2" width="${W - 4}" height="${H - 4}" fill="none" stroke="#121216" stroke-width="4"/>
      </svg>
    `;
  }

  // Portrait for "Meet the Cast" strip on Cover & Cast tab!
  function renderCastPortrait(actor) {
    const id = uid('cp');
    const bg = actor?.actorType === 'ai_bot' ? '#CAF0F8' : actor?.actorType === 'duck' ? '#FFF3BF' : actor?.actorType === 'glitch' ? '#FFCCD5' : '#DBEAFE';
    return `
      <svg viewBox="0 0 180 180" class="cast-portrait-svg" xmlns="http://www.w3.org/2000/svg">
        <defs><pattern id="${id}_d" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.3" fill="#121216" opacity="0.12"/></pattern></defs>
        <rect width="180" height="180" fill="${bg}"/>
        <rect width="180" height="180" fill="url(#${id}_d)"/>
        ${drawCastActor(actor, { x: 0, y: 12, scale: 1.0, pose: 'heroic' })}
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
        <rect x="44" y="34" width="92" height="114" rx="10" fill="#FFF" stroke="#121216" stroke-width="4"/>
        <rect x="44" y="34" width="92" height="28" rx="6" fill="${pal.main}" stroke="#121216" stroke-width="4"/>
        <text x="90" y="53" text-anchor="middle" font-family="monospace" font-size="13" font-weight="bold" fill="#FFF">${esc((character.ext || 'FILE').toUpperCase().slice(0, 6))}</text>
        <rect x="58" y="76" width="64" height="7" rx="3" fill="#121216" opacity="0.22"/>
        <rect x="58" y="92" width="48" height="7" rx="3" fill="${pal.main}" opacity="0.7"/>
        <rect x="58" y="108" width="58" height="7" rx="3" fill="#121216" opacity="0.22"/>
        <rect x="58" y="124" width="36" height="7" rx="3" fill="#121216" opacity="0.22"/>
      </svg>
    `;
  }

  function renderDuoArt(duo, charA, charB) {
    const id = uid('duo3');
    return `
      <svg viewBox="0 0 380 140" class="duo-svg" xmlns="http://www.w3.org/2000/svg">
        <polygon points="0,0 200,0 180,140 0,140" fill="#BDE0FE"/>
        <polygon points="200,0 380,0 380,140 180,140" fill="#FFCCD5"/>
        <line x1="200" y1="0" x2="180" y2="140" stroke="#121216" stroke-width="4"/>
        <polyline points="116,72 158,54 180,82 214,56 264,74" fill="none" stroke="#121216" stroke-width="7" stroke-linejoin="round"/>
        <polyline points="116,72 158,54 180,82 214,56 264,74" fill="none" stroke="#FFD166" stroke-width="3.5" stroke-linejoin="round"/>
        <rect x="18" y="42" width="112" height="54" rx="8" fill="#FFF" stroke="#121216" stroke-width="3.5"/>
        <text x="74" y="74" text-anchor="middle" font-family="monospace" font-size="11.5" font-weight="bold" fill="#121216">${esc((duo.baseA || '').slice(0, 14))}</text>
        <rect x="250" y="42" width="112" height="54" rx="8" fill="#FFF" stroke="#121216" stroke-width="3.5"/>
        <text x="306" y="74" text-anchor="middle" font-family="monospace" font-size="11.5" font-weight="bold" fill="#121216">${esc((duo.baseB || '').slice(0, 14))}</text>
        <circle cx="190" cy="70" r="24" fill="#FFD166" stroke="#121216" stroke-width="3.5"/>
        <text x="190" y="76" text-anchor="middle" font-family="'Bangers', sans-serif" font-size="17" fill="#121216">${duo.bondStrength}%</text>
      </svg>
    `;
  }

  // Cover Splash Art starring THE ACTUAL BUILDER + SIDEKICK (not random file capes!)
  function renderCoverTeamArt(storyCast, repoTitle, coverSetting = 'rooftop_sunrise') {
    const id = uid('cov4');
    const cast = storyCast && storyCast.builder ? storyCast : {
      builder: { name: 'Builder', actorType: 'builder' },
      sidekick: { name: 'Ducky', actorType: 'duck' },
      villain: { name: 'Glitch', actorType: 'glitch' },
    };
    return `
      <svg viewBox="0 0 760 350" class="cover-splash-svg" xmlns="http://www.w3.org/2000/svg">
        ${renderSettingBackdrop(coverSetting, 'golden_hour', 760, 350, hashPath(repoTitle || 'cover'), id)}
        ${drawCastActor(cast.builder, { x: 165, y: 120, scale: 1.18, pose: 'pointing', emotion: 'confident' })}
        ${drawCastActor(cast.sidekick, { x: 430, y: 136, scale: 1.06, flip: true, emotion: 'confident' })}
        ${drawFootNameplate(268, 322, cast.builder.name, '#121216', '#FFE066')}
        ${drawFootNameplate(520, 322, cast.sidekick.name, '#4CC9F0', '#121216')}
        ${drawComicSFX(655, 76, 'ISSUE #1!', { fill: '#FFF', burstFill: '#E63946', rotate: 8, scale: 1.02 })}
      </svg>
    `;
  }

  global.ComicEngine = {
    CATALOG: ENGINE_CATALOG,
    renderCastPortrait,
    renderCharacterAvatar,
    renderComicPanelArt,
    renderDuoArt,
    renderCoverTeamArt,
  };
})(typeof window !== 'undefined' ? window : globalThis);
