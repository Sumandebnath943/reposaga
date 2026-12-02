// RepoSaga v5 — Master Graphic-Novel SVG Engine
// 16 Personified Character Archetypes × 12 Wally Wood Panel Compositions × 16 Illustrated Worlds × 10 Lighting Moods
// Designed around Scott McCloud's Silhouette Clarity, Wally Wood's 22 Panels, and Watterson/O'Malley Comedic Pacing.

(function (global) {
  let uidCounter = 1;
  const uid = (p) => `${p}_${uidCounter++}`;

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
    let cur = '';
    for (const w of words) {
      const nxt = cur ? `${cur} ${w}` : w;
      if (nxt.length > maxChars && cur) {
        lines.push(cur);
        cur = w;
        if (lines.length >= maxLines - 1) break;
      } else {
        cur = nxt;
      }
    }
    if (cur) lines.push(cur);
    const used = lines.join(' ').split(/\s+/).length;
    if (used < words.length && lines.length) {
      lines[lines.length - 1] = lines[lines.length - 1].replace(/[.,!?]*$/, '') + '…';
    }
    return lines.slice(0, maxLines);
  }

  const MOODS = {
    golden_hour:     { top: '#FF6B35', mid: '#FFB703', bot: '#FFF3B0', dot: '#9D0208', dark: '#2B2118', glow: '#FFE066', light: '#FFF9DB' },
    midnight_neon:   { top: '#070B1E', mid: '#14213D', bot: '#1E3A5F', dot: '#4CC9F0', dark: '#060914', glow: '#4CC9F0', light: '#90E0EF' },
    crimson_alert:   { top: '#2B0914', mid: '#9D0208', bot: '#E63946', dot: '#121216', dark: '#1A050B', glow: '#FFD166', light: '#FFCCD5' },
    electric_violet: { top: '#1A103D', mid: '#5A189A', bot: '#C77DFF', dot: '#10002B', dark: '#10002B', glow: '#4CC9F0', light: '#E0AAFF' },
    mint_fresh:      { top: '#006D77', mid: '#2EC4B6', bot: '#CBF3F0', dot: '#023E8A', dark: '#0B2E33', glow: '#FFD166', light: '#E0FBFC' },
    sunset_coral:    { top: '#3D155F', mid: '#DF678C', bot: '#FFBE76', dot: '#2C0E45', dark: '#240B36', glow: '#FFF3B0', light: '#FFE5EC' },
    noir_ink:        { top: '#1A1C22', mid: '#495057', bot: '#DEE2E6', dot: '#121216', dark: '#0E0F12', glow: '#E63946', light: '#F8F9FA' },
    acid_cyber:      { top: '#0B0C1A', mid: '#240046', bot: '#FF006E', dot: '#00F5D4', dark: '#070712', glow: '#00F5D4', light: '#FF99C8' },
    ocean_breeze:    { top: '#03045E', mid: '#0077B6', bot: '#90E0EF', dot: '#023E8A', dark: '#021B3A', glow: '#FFD166', light: '#CAF0F8' },
    amber_workshop:  { top: '#3C1E0A', mid: '#B55D1C', bot: '#F4A261', dot: '#2A1205', dark: '#241106', glow: '#FFE066', light: '#FFF1D0' },
  };

  const ENGINE_CATALOG = {
    actors: [
      'builder', 'ai_bot', 'duck', 'coauthor',
      'bug_gremlin', 'rogue_vehicle', 'villager_user', 'test_inspector',
      'server_box', 'gpu_fan', 'branch_ghost', 'coffee_goblin',
      'clock_boss', 'camera_eye', 'merge_hydra', 'angry_crowd',
    ],
    compositions: [
      'establishing_wide', 'extreme_closeup_eyes', 'breaking_news_tv', 'object_spotlight',
      'action_chase', 'silhouette_dramatic', 'reflection_mirror', 'over_shoulder',
      'deadpan_beat', 'vs_clash', 'crowd_chaos', 'two_shot_banter',
    ],
    settings: [
      'rooftop_sunrise', 'midnight_desk', 'neon_cyber_alley', 'blueprint_lab',
      'server_bunker', 'storm_cliff', 'cosmic_space', 'pixel_arcade',
      'harbor_ocean', 'forest_trail', 'volcano_forge', 'city_highway',
      'launch_pad', 'time_vortex', 'shattered_void', 'command_bridge',
    ],
    moods: Object.keys(MOODS),
    emotions: ['confident', 'shocked', 'fierce', 'tired', 'smug', 'panicked', 'deadpan', 'celebrating'],
  };

  function drawSpeedLines(W, H, cx, cy, count, color = '#121216', opacity = 0.14) {
    let out = '';
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r1 = 60 + (i % 3) * 24;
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
      const bw = 26 + Math.floor(rand() * 42);
      const bh = 42 + Math.floor(rand() * 98);
      out += `<rect x="${x}" y="${baseY - bh}" width="${bw}" height="${bh}" fill="${baseColor}" stroke="#121216" stroke-width="2.2"/>`;
      for (let wy = baseY - bh + 12; wy < baseY - 16; wy += 16) {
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
  // 16 ILLUSTRATED BACKDROPS
  // =========================================================================
  function renderSettingBackdrop(setting, moodKey, W, H, seed, id) {
    const m = MOODS[moodKey] || MOODS.golden_hour;
    const rand = seededRand(seed);
    const sky = `
      <defs>
        <linearGradient id="${id}_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${m.top}"/>
          <stop offset="56%" stop-color="${m.mid}"/>
          <stop offset="100%" stop-color="${m.bot}"/>
        </linearGradient>
        <pattern id="${id}_ht" width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="3.5" cy="3.5" r="1.4" fill="${m.dot}" opacity="0.16"/>
        </pattern>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#${id}_sky)"/>
      <rect width="${W}" height="${H}" fill="url(#${id}_ht)"/>
    `;

    switch (setting) {
      case 'city_highway':
        return `${sky}
          ${drawCitySkyline(W, H, seed, m.dark, m.glow, H - 88)}
          <rect x="0" y="${H - 92}" width="${W}" height="92" fill="#2B2D42" stroke="#121216" stroke-width="3.5"/>
          <polygon points="${W * 0.44},${H - 92} ${W * 0.56},${H - 92} ${W * 0.94},${H} ${W * 0.06},${H}" fill="#1F2233" stroke="#121216" stroke-width="3"/>
          <line x1="${W * 0.5}" y1="${H - 86}" x2="${W * 0.5}" y2="${H}" stroke="#FFD166" stroke-width="5" stroke-dasharray="14 10"/>
        `;
      case 'harbor_ocean':
        return `${sky}
          <circle cx="${W * 0.78}" cy="84" r="34" fill="#FFF3B0" stroke="#121216" stroke-width="3"/>
          <polygon points="${W * 0.78},${H - 92} ${W * 0.74},${H - 166} ${W * 0.82},${H - 166} ${W * 0.86},${H - 92}" fill="#FFF" stroke="#121216" stroke-width="3"/>
          <rect x="${W * 0.75}" y="${H - 148}" width="${W * 0.06}" height="15" fill="#E63946"/>
          <path d="M0 ${H - 96} Q60 ${H - 116} 120 ${H - 96} T240 ${H - 96} T360 ${H - 96} T480 ${H - 96} T${W + 80} ${H - 96} L${W} ${H} L0 ${H} Z" fill="#0077B6" stroke="#121216" stroke-width="3.5"/>
          <path d="M0 ${H - 58} Q70 ${H - 76} 140 ${H - 58} T280 ${H - 58} T420 ${H - 58} T${W + 80} ${H - 58} L${W} ${H} L0 ${H} Z" fill="#00B4D8" stroke="#121216" stroke-width="3.5"/>
          <rect x="0" y="${H - 32}" width="${W}" height="32" fill="#7F4F24" stroke="#121216" stroke-width="3.5"/>
        `;
      case 'forest_trail': {
        let trees = '';
        for (let tx = 8; tx < W; tx += 58) {
          const th = 86 + (hashPath('f' + tx + seed) % 62);
          trees += `<rect x="${tx + 18}" y="${H - 60}" width="12" height="32" fill="#582F0E" stroke="#121216" stroke-width="2.5"/><polygon points="${tx + 24},${H - 50 - th} ${tx - 6},${H - 50} ${tx + 54},${H - 50}" fill="${tx % 116 === 8 ? '#2D6A4F' : '#1B4332'}" stroke="#121216" stroke-width="3"/>`;
        }
        return `${sky}
          <polygon points="70,0 140,0 250,${H} 160,${H}" fill="#FFF9DB" opacity="0.16"/>
          ${trees}
          <rect x="0" y="${H - 38}" width="${W}" height="38" fill="#40916C" stroke="#121216" stroke-width="3.5"/>
          <polygon points="${W * 0.36},${H - 38} ${W * 0.64},${H - 38} ${W * 0.76},${H} ${W * 0.24},${H}" fill="#DDA15E" stroke="#121216" stroke-width="3"/>
        `;
      }
      case 'blueprint_lab':
        return `${sky}
          <defs><pattern id="${id}_bp" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0 L0 0 0 22" fill="none" stroke="#FFF" stroke-width="1" opacity="0.22"/></pattern></defs>
          <rect width="${W}" height="${H}" fill="url(#${id}_bp)"/>
          <rect x="${W * 0.12}" y="76" width="${W * 0.76}" height="150" rx="4" fill="#0D3B66" stroke="#121216" stroke-width="3.8"/>
          <rect x="${W * 0.14}" y="86" width="${W * 0.72}" height="130" fill="url(#${id}_bp)"/>
          <circle cx="${W * 0.36}" cy="150" r="34" fill="none" stroke="#4CC9F0" stroke-width="2.5" stroke-dasharray="6 4"/>
          <rect x="${W * 0.54}" y="118" width="76" height="60" fill="none" stroke="#FFD166" stroke-width="2.5"/>
          <rect x="0" y="${H - 34}" width="${W}" height="34" fill="#4A2C2A" stroke="#121216" stroke-width="3.5"/>
        `;
      case 'neon_cyber_alley': {
        let rain = '';
        for (let i = 0; i < 28; i++) {
          const rx = rand() * W, ry = rand() * H;
          rain += `<line x1="${rx.toFixed(1)}" y1="${ry.toFixed(1)}" x2="${(rx - 7).toFixed(1)}" y2="${(ry + 22).toFixed(1)}" stroke="#4CC9F0" stroke-width="1.5" opacity="0.4"/>`;
        }
        return `${sky}
          <polygon points="0,0 ${W * 0.28},50 ${W * 0.28},${H - 42} 0,${H}" fill="#141328" stroke="#121216" stroke-width="3.5"/>
          <polygon points="${W},0 ${W * 0.72},50 ${W * 0.72},${H - 42} ${W},${H}" fill="#1A1733" stroke="#121216" stroke-width="3.5"/>
          <rect x="12" y="102" width="58" height="24" rx="4" fill="#FF006E" stroke="#121216" stroke-width="2.8"/>
          <rect x="${W - 76}" y="90" width="64" height="26" rx="4" fill="#00F5D4" stroke="#121216" stroke-width="2.8"/>
          <polygon points="0,${H} ${W * 0.28},${H - 44} ${W * 0.72},${H - 44} ${W},${H}" fill="#0D0C1D" stroke="#121216" stroke-width="3"/>
          ${rain}
        `;
      }
      case 'server_bunker': {
        let racks = '';
        for (let rx = 16; rx < W - 36; rx += 82) {
          racks += `<rect x="${rx}" y="68" width="64" height="${H - 98}" rx="3" fill="#23253A" stroke="#121216" stroke-width="3.2"/>
            <rect x="${rx + 8}" y="82" width="48" height="12" fill="#121216"/><circle cx="${rx + 18}" cy="88" r="3" fill="#06D6A0"/><circle cx="${rx + 30}" cy="88" r="3" fill="${rand() > 0.4 ? '#FF4D4F' : '#FFD166'}"/>
            <rect x="${rx + 8}" y="106" width="48" height="12" fill="#121216"/><circle cx="${rx + 18}" cy="112" r="3" fill="#4CC9F0"/>`;
        }
        return `${sky}${racks}<rect x="0" y="${H - 34}" width="${W}" height="34" fill="#181924" stroke="#121216" stroke-width="3.5"/>`;
      }
      case 'storm_cliff':
        return `${sky}
          ${drawSpeedLines(W, H, W * 0.5, H * 0.45, 24, '#FFF', 0.14)}
          <path d="M0 72 Q70 36 145 64 Q235 24 330 62 Q430 30 ${W} 64 L${W} 0 L0 0 Z" fill="${m.dark}" stroke="#121216" stroke-width="3.5"/>
          <polygon points="${W * 0.54},0 ${W * 0.45},132 ${W * 0.53},132 ${W * 0.42},265 ${W * 0.61},114 ${W * 0.54},114 ${W * 0.64},0" fill="#FFD166" stroke="#121216" stroke-width="3.5"/>
          <polygon points="0,${H} 0,${H - 60} ${W * 0.34},${H - 90} ${W * 0.54},${H - 38} ${W * 0.78},${H - 80} ${W},${H - 48} ${W},${H}" fill="#1E202C" stroke="#121216" stroke-width="3.8"/>
        `;
      case 'pixel_arcade': {
        let vl = '';
        for (let i = -5; i <= 5; i++) vl += `<line x1="${W * 0.5 + i * 28}" y1="${H - 92}" x2="${W * 0.5 + i * 110}" y2="${H}" stroke="#00F5D4" stroke-width="2" opacity="0.65"/>`;
        return `${sky}
          <circle cx="${W * 0.5}" cy="${H - 92}" r="68" fill="#FFD166" stroke="#121216" stroke-width="3.5"/>
          <rect x="0" y="${H - 92}" width="${W}" height="92" fill="#10002B" stroke="#121216" stroke-width="3.5"/>
          <line x1="0" y1="${H - 68}" x2="${W}" y2="${H - 68}" stroke="#FF006E" stroke-width="2"/>
          <line x1="0" y1="${H - 40}" x2="${W}" y2="${H - 40}" stroke="#FF006E" stroke-width="2.5"/>
          ${vl}
        `;
      }
      case 'volcano_forge':
        return `${sky}
          <polygon points="0,0 ${W * 0.2},0 ${W * 0.1},150 0,${H}" fill="#1E1414" stroke="#121216" stroke-width="3.5"/>
          <polygon points="${W},0 ${W * 0.8},0 ${W * 0.9},150 ${W},${H}" fill="#1E1414" stroke="#121216" stroke-width="3.5"/>
          <path d="M0 ${H - 44} Q${W * 0.3} ${H - 60} ${W * 0.55} ${H - 42} T${W} ${H - 48} L${W} ${H} L0 ${H} Z" fill="#FF6B35" stroke="#121216" stroke-width="3.5"/>
          <rect x="${W * 0.1}" y="${H - 36}" width="${W * 0.8}" height="36" rx="5" fill="#2B2323" stroke="#121216" stroke-width="3.8"/>
        `;
      case 'cosmic_space': {
        let st = '';
        for (let i = 0; i < 36; i++) st += `<circle cx="${(rand() * W).toFixed(1)}" cy="${(rand() * H).toFixed(1)}" r="${(1 + rand() * 2).toFixed(1)}" fill="${i % 4 === 0 ? '#FFD166' : '#FFF'}" opacity="0.8"/>`;
        return `${sky}${st}
          <ellipse cx="${W * 0.74}" cy="108" rx="84" ry="20" fill="none" stroke="#FFD166" stroke-width="5.5" transform="rotate(-16 ${W * 0.74} 108)"/>
          <circle cx="${W * 0.74}" cy="108" r="42" fill="#FF6B6B" stroke="#121216" stroke-width="3.5"/>
          <ellipse cx="${W * 0.28}" cy="${H - 22}" rx="96" ry="22" fill="#3C3E5B" stroke="#121216" stroke-width="3.5"/>
          <ellipse cx="${W * 0.72}" cy="${H - 20}" rx="84" ry="18" fill="#2B2D42" stroke="#121216" stroke-width="3.5"/>
        `;
      }
      case 'midnight_desk': {
        let st = '';
        for (let i = 0; i < 24; i++) st += `<circle cx="${(rand() * W).toFixed(1)}" cy="${(rand() * 140).toFixed(1)}" r="1.6" fill="#FFF9DB" opacity="0.8"/>`;
        return `${sky}${st}
          <path d="M${W - 60} 26 A24 24 0 1 0 ${W - 32} 66 A19 19 0 1 1 ${W - 60} 26 Z" fill="#FFE066" stroke="#121216" stroke-width="2.5"/>
          ${drawCitySkyline(W, H, seed, '#090D1F', '#FFD166', H - 68)}
          <rect x="0" y="${H - 68}" width="${W}" height="68" fill="#1F2433" stroke="#121216" stroke-width="4"/>
          <rect x="${W - 144}" y="${H - 134}" width="118" height="68" rx="5" fill="#0B132B" stroke="#121216" stroke-width="3.5"/>
          <rect x="${W - 136}" y="${H - 126}" width="102" height="52" rx="2" fill="#0F2942"/>
          <rect x="${W - 128}" y="${H - 116}" width="58" height="4.5" fill="#4CC9F0"/>
          <rect x="${W - 128}" y="${H - 104}" width="80" height="4.5" fill="#63E6BE"/>
          <rect x="${W - 120}" y="${H - 92}" width="64" height="4.5" fill="#FFD166"/>
        `;
      }
      case 'launch_pad': {
        let cf = '';
        const cols = ['#FF4D4F', '#FFD166', '#4CC9F0', '#FFF', '#F72585'];
        for (let i = 0; i < 28; i++) cf += `<rect x="${(rand() * W).toFixed(1)}" y="${(45 + rand() * 200).toFixed(1)}" width="10" height="5" fill="${cols[i % cols.length]}" stroke="#121216" stroke-width="1"/>`;
        return `${sky}
          <polygon points="70,${H} 200,0 260,0 130,${H}" fill="#FFF" opacity="0.14"/>
          <polygon points="${W - 70},${H} ${W - 200},0 ${W - 260},0 ${W - 130},${H}" fill="#FFF" opacity="0.14"/>
          ${cf}
          <rect x="0" y="${H - 32}" width="${W}" height="32" fill="#121216"/>
        `;
      }
      case 'time_vortex':
        return `${sky}
          <circle cx="${W * 0.55}" cy="${H * 0.55}" r="126" fill="none" stroke="${m.glow}" stroke-width="5" stroke-dasharray="18 12" opacity="0.7"/>
          <circle cx="${W * 0.55}" cy="${H * 0.55}" r="82" fill="none" stroke="#121216" stroke-width="3.5" stroke-dasharray="10 8" opacity="0.55"/>
          <circle cx="${W * 0.55}" cy="${H * 0.55}" r="42" fill="none" stroke="#E63946" stroke-width="4" stroke-dasharray="8 6"/>
          <rect x="0" y="${H - 28}" width="${W}" height="28" fill="#121216"/>
        `;
      case 'shattered_void': {
        let emb = '';
        for (let i = 0; i < 34; i++) emb += `<rect x="${(rand() * W).toFixed(1)}" y="${(60 + rand() * (H - 80)).toFixed(1)}" width="${(6 + rand() * 12).toFixed(1)}" height="${(6 + rand() * 12).toFixed(1)}" fill="${i % 2 === 0 ? '#FFD166' : '#FF4D4F'}" stroke="#121216" stroke-width="1.2" opacity="0.75"/>`;
        return `${sky}${drawSpeedLines(W, H, W * 0.5, H * 0.5, 22, '#FF4D4F', 0.16)}${emb}`;
      }
      case 'command_bridge':
        return `${sky}
          <polygon points="24,24 ${W - 24},24 ${W - 50},170 50,170" fill="#0B132B" stroke="#121216" stroke-width="4.5"/>
          <ellipse cx="${W * 0.5}" cy="120" rx="110" ry="20" fill="none" stroke="#4CC9F0" stroke-width="2.5" opacity="0.55"/>
          <polygon points="0,${H} 42,${H - 60} ${W - 42},${H - 60} ${W},${H}" fill="#23253A" stroke="#121216" stroke-width="4"/>
        `;
      case 'rooftop_sunrise':
      default:
        return `${sky}
          <circle cx="${W * 0.5}" cy="${H * 0.78}" r="118" fill="${m.light}" stroke="#121216" stroke-width="3.5"/>
          ${drawSpeedLines(W, H, W * 0.5, H * 0.78, 24, m.top, 0.2)}
          ${drawCitySkyline(W, H, seed, m.dark, m.glow, H - 34)}
          <rect x="0" y="${H - 36}" width="${W}" height="36" fill="#1B1D29" stroke="#121216" stroke-width="3.5"/>
        `;
    }
  }

  // =========================================================================
  // 16 UNMISTAKABLE PERSONIFIED COMIC CHARACTERS!
  // Every character has a 100% distinct silhouette (Scott McCloud rule!)
  // =========================================================================
  function drawNameplate(cx, y, label, bg = '#121216', fg = '#FFE066') {
    const clean = String(label || '').toUpperCase().slice(0, 15);
    if (!clean) return '';
    const w = Math.max(54, clean.length * 7.2 + 16);
    return `
      <g transform="translate(${(cx - w / 2).toFixed(1)}, ${y})">
        <rect x="2" y="2" width="${w}" height="18" rx="4" fill="#000" opacity="0.45"/>
        <rect x="0" y="0" width="${w}" height="18" rx="4" fill="${bg}" stroke="#121216" stroke-width="2"/>
        <text x="${(w / 2).toFixed(1)}" y="13" text-anchor="middle" font-family="'Bangers', 'Impact', sans-serif" font-size="11.5" letter-spacing="0.9" fill="${fg}">${esc(clean)}</text>
      </g>
    `;
  }

  function drawActor(actorType, { x = 0, y = 0, scale = 1, flip = false, emotion = 'confident', silhouette = false } = {}) {
    const ink = '#121216';
    let inner = '';

    switch (actorType) {
      // 1. SENTIENT ROGUE BUS / VEHICLE WITH PANICKED WINDSHIELD EYES!
      case 'rogue_vehicle':
        inner = `
          <!-- Motion clouds behind wheels -->
          <circle cx="164" cy="166" r="14" fill="#FFF" stroke="${ink}" stroke-width="3" opacity="0.9"/>
          <circle cx="182" cy="158" r="10" fill="#FFF" stroke="${ink}" stroke-width="2.5" opacity="0.8"/>
          <!-- Bus / Van Body -->
          <rect x="16" y="66" width="144" height="92" rx="16" fill="#FFB703" stroke="${ink}" stroke-width="4.2"/>
          <rect x="16" y="122" width="144" height="14" fill="#E63946" stroke="${ink}" stroke-width="2.5"/>
          <!-- Windshield with HUGE Googly Panicked Eyes! -->
          <rect x="26" y="76" width="62" height="38" rx="7" fill="#CAF0F8" stroke="${ink}" stroke-width="3.2"/>
          <circle cx="45" cy="95" r="11" fill="#FFF" stroke="${ink}" stroke-width="2.8"/>
          <circle cx="71" cy="95" r="11" fill="#FFF" stroke="${ink}" stroke-width="2.8"/>
          <circle cx="42" cy="95" r="4.5" fill="${ink}"/><circle cx="68" cy="95" r="4.5" fill="${ink}"/>
          <!-- Side passenger windows -->
          <rect x="96" y="78" width="24" height="28" rx="4" fill="#90E0EF" stroke="${ink}" stroke-width="2.8"/>
          <rect x="126" y="78" width="24" height="28" rx="4" fill="#90E0EF" stroke="${ink}" stroke-width="2.8"/>
          <!-- Screaming Bumper Mouth -->
          <rect x="26" y="138" width="38" height="14" rx="5" fill="#121216"/>
          <rect x="30" y="140" width="30" height="5" fill="#FFF"/>
          <!-- Glowing Headlight -->
          <circle cx="18" cy="128" r="8" fill="#FFF3B0" stroke="${ink}" stroke-width="2.8"/>
          <!-- Wheels -->
          <circle cx="50" cy="162" r="18" fill="#212529" stroke="${ink}" stroke-width="3.5"/><circle cx="50" cy="162" r="7" fill="#CED4DA"/>
          <circle cx="132" cy="162" r="18" fill="#212529" stroke="${ink}" stroke-width="3.5"/><circle cx="132" cy="162" r="7" fill="#CED4DA"/>
          <!-- Sweat drops! -->
          <path d="M10 66 Q4 78 10 84 Q16 78 10 66 Z" fill="#4CC9F0" stroke="${ink}" stroke-width="2"/>
        `;
        break;

      // 2. INNOCENT VILLAGER / USER (Scarf + Beanie + Expressive Panic/Joy!)
      case 'villager_user':
        inner = `
          <ellipse cx="90" cy="192" rx="34" ry="7" fill="#121216" opacity="0.25"/>
          <rect x="70" y="144" width="16" height="44" rx="6" fill="#495057" stroke="${ink}" stroke-width="3.2"/>
          <rect x="94" y="144" width="16" height="44" rx="6" fill="#343A40" stroke="${ink}" stroke-width="3.2"/>
          <!-- Puffy Winter Coat -->
          <path d="M56 102 C56 90 124 90 124 102 L120 152 L60 152 Z" fill="#E76F51" stroke="${ink}" stroke-width="3.8"/>
          <!-- Cozy Flowing Scarf -->
          <path d="M62 94 Q90 108 118 94 L126 112 Q90 122 56 110 Z" fill="#2A9D8F" stroke="${ink}" stroke-width="3"/>
          <path d="M106 106 L124 134 L108 138 L98 112 Z" fill="#2A9D8F" stroke="${ink}" stroke-width="2.8"/>
          <!-- Flailing Arms -->
          <path d="M56 108 L32 86 M124 108 L148 86" stroke="${ink}" stroke-width="12" stroke-linecap="round"/>
          <path d="M56 108 L32 86 M124 108 L148 86" stroke="#E76F51" stroke-width="6" stroke-linecap="round"/>
          <!-- Head + Pom-Pom Beanie -->
          <circle cx="90" cy="68" r="28" fill="#FFDFC4" stroke="${ink}" stroke-width="3.8"/>
          <path d="M60 60 C62 30 118 30 120 60 Z" fill="#E63946" stroke="${ink}" stroke-width="3.5"/>
          <rect x="58" y="54" width="64" height="10" rx="4" fill="#FFF" stroke="${ink}" stroke-width="3"/>
          <circle cx="90" cy="28" r="9" fill="#FFF" stroke="${ink}" stroke-width="3"/>
          <!-- Huge Expressive Eyes & Mouth -->
          <circle cx="79" cy="72" r="5.5" fill="#FFF" stroke="${ink}" stroke-width="2.4"/><circle cx="79" cy="72" r="2.2" fill="${ink}"/>
          <circle cx="101" cy="72" r="5.5" fill="#FFF" stroke="${ink}" stroke-width="2.4"/><circle cx="101" cy="72" r="2.2" fill="${ink}"/>
          ${emotion === 'shocked' || emotion === 'panicked'
            ? `<ellipse cx="90" cy="86" rx="7" ry="6" fill="${ink}"/>`
            : `<path d="M78 84 Q90 92 102 84" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`}
        `;
        break;

      // 3. STRICT TEST SUITE INSPECTOR (Peaked Cap, Handlebar Mustache, Giant Red FAIL Stamp!)
      case 'test_inspector':
        inner = `
          <ellipse cx="90" cy="194" rx="40" ry="8" fill="#121216" opacity="0.26"/>
          <rect x="64" y="148" width="22" height="44" fill="#1D3557" stroke="${ink}" stroke-width="3.5"/>
          <rect x="94" y="148" width="22" height="44" fill="#1D3557" stroke="${ink}" stroke-width="3.5"/>
          <!-- Inspector Trench Uniform -->
          <path d="M52 98 L128 98 L122 154 L58 154 Z" fill="#264653" stroke="${ink}" stroke-width="3.8"/>
          <polygon points="84,98 96,98 93,134 90,142 87,134" fill="#E63946" stroke="${ink}" stroke-width="2"/>
          <!-- Giant Rubber FAIL Stamp Held Out! -->
          <path d="M126 106 L156 100" stroke="${ink}" stroke-width="13" stroke-linecap="round"/>
          <path d="M126 106 L156 100" stroke="#264653" stroke-width="7" stroke-linecap="round"/>
          <g transform="translate(136, 56) rotate(-14)">
            <rect x="8" y="0" width="20" height="32" rx="6" fill="#8D5524" stroke="${ink}" stroke-width="3"/>
            <rect x="-8" y="30" width="52" height="22" rx="4" fill="#E63946" stroke="${ink}" stroke-width="3"/>
            <text x="18" y="45" text-anchor="middle" font-family="'Bangers',sans-serif" font-size="14" fill="#FFF">FAIL!</text>
          </g>
          <!-- Clipboard in Left Hand -->
          <rect x="20" y="106" width="34" height="44" rx="3" fill="#DDA15E" stroke="${ink}" stroke-width="3"/>
          <rect x="25" y="114" width="24" height="30" fill="#FFF"/>
          <path d="M29 122 L41 134 M41 122 L29 134" stroke="#E63946" stroke-width="3"/>
          <!-- Head + Inspector Peaked Cap + Stern Mustache -->
          <rect x="60" y="44" width="60" height="52" rx="16" fill="#F1C27D" stroke="${ink}" stroke-width="3.8"/>
          <path d="M52 46 L128 46 L120 22 L60 22 Z" fill="#1D3557" stroke="${ink}" stroke-width="3.5"/>
          <rect x="46" y="44" width="88" height="9" rx="3" fill="#121216"/>
          <circle cx="90" cy="34" r="6" fill="#FFD166" stroke="${ink}" stroke-width="2"/>
          <!-- Angry Brows + Monocle + Mustache -->
          <line x1="68" y1="58" x2="86" y2="64" stroke="${ink}" stroke-width="4"/><line x1="112" y1="58" x2="94" y2="64" stroke="${ink}" stroke-width="4"/>
          <circle cx="77" cy="67" r="4" fill="${ink}"/><circle cx="103" cy="67" r="9" fill="#CAF0F8" fill-opacity="0.5" stroke="#FFD166" stroke-width="2.5"/><circle cx="103" cy="67" r="3.5" fill="${ink}"/>
          <path d="M68 82 Q79 74 90 80 Q101 74 112 82 Q101 88 90 84 Q79 88 68 82 Z" fill="#2B2D42" stroke="${ink}" stroke-width="2"/>
        `;
        break;

      // 4. STRESSED DEPLOY SERVER TOWER ON FIRE!
      case 'server_box':
        inner = `
          <!-- Literal Fire Shooting Out Top! -->
          <path d="M52 48 Q66 -4 88 28 Q106 -12 128 48 Z" fill="#FF6B35" stroke="${ink}" stroke-width="3.5"/>
          <path d="M66 48 Q80 14 94 34 Q108 10 116 48 Z" fill="#FFD166"/>
          <!-- Metal Server Chassis -->
          <rect x="40" y="44" width="100" height="142" rx="10" fill="#343A40" stroke="${ink}" stroke-width="4.2"/>
          <rect x="40" y="44" width="30" height="142" rx="6" fill="#212529" opacity="0.6"/>
          <!-- Panicked LED Eyes -->
          <rect x="52" y="62" width="76" height="40" rx="6" fill="#121216" stroke="#495057" stroke-width="2.5"/>
          <circle cx="74" cy="82" r="10" fill="#FFF" stroke="${ink}" stroke-width="2"/><circle cx="74" cy="82" r="4" fill="#FF4D4F"/>
          <circle cx="106" cy="82" r="10" fill="#FFF" stroke="${ink}" stroke-width="2"/><circle cx="106" cy="82" r="4" fill="#FF4D4F"/>
          <!-- Screaming 500 Mouth Vent -->
          <rect x="54" y="114" width="72" height="24" rx="4" fill="#FF4D4F" stroke="${ink}" stroke-width="2.5"/>
          <text x="90" y="131" text-anchor="middle" font-family="monospace" font-size="14" font-weight="bold" fill="#FFF">HTTP 500</text>
          <!-- Blinking Rack Slots -->
          <rect x="54" y="148" width="72" height="10" rx="2" fill="#121216"/><circle cx="64" cy="153" r="3" fill="#FF4D4F"/><circle cx="76" cy="153" r="3" fill="#FFD166"/>
          <rect x="54" y="164" width="72" height="10" rx="2" fill="#121216"/><circle cx="64" cy="169" r="3" fill="#4CC9F0"/>
          <!-- Flailing Cable Arms -->
          <path d="M40 112 Q14 96 18 74 M140 112 Q166 96 162 74" fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>
        `;
        break;

      // 5. OVERWORKED GPU / PERFORMANCE FAN SWEATING BULLETS!
      case 'gpu_fan':
        inner = `
          <!-- GPU Card Body -->
          <rect x="20" y="60" width="140" height="104" rx="12" fill="#212529" stroke="${ink}" stroke-width="4.2"/>
          <!-- Giant Spinning Fan with Dizzy Eyes -->
          <circle cx="90" cy="112" r="42" fill="#495057" stroke="${ink}" stroke-width="3.5"/>
          <path d="M90 70 Q114 94 90 112 Q66 94 90 70 Z M90 154 Q114 130 90 112 Q66 130 90 154 Z M48 112 Q72 88 90 112 Q72 136 48 112 Z M132 112 Q108 88 90 112 Q108 136 132 112 Z" fill="#ADB5BD" stroke="${ink}" stroke-width="2"/>
          <circle cx="90" cy="112" r="20" fill="#FFD166" stroke="${ink}" stroke-width="3"/>
          <!-- Sweating Eyes on Fan Hub -->
          <circle cx="83" cy="109" r="3.5" fill="${ink}"/><circle cx="97" cy="109" r="3.5" fill="${ink}"/>
          <path d="M82 120 Q90 115 98 120" fill="none" stroke="${ink}" stroke-width="2.5"/>
          <!-- Exploding Thermometer on Top! -->
          <rect x="134" y="18" width="16" height="58" rx="8" fill="#FFF" stroke="${ink}" stroke-width="3"/>
          <rect x="138" y="28" width="8" height="44" rx="4" fill="#FF4D4F"/>
          <circle cx="142" cy="72" r="13" fill="#FF4D4F" stroke="${ink}" stroke-width="3"/>
          <!-- 12 FPS Warning Badge -->
          <rect x="26" y="34" width="76" height="24" rx="4" fill="#E63946" stroke="${ink}" stroke-width="2.5"/>
          <text x="64" y="51" text-anchor="middle" font-family="'Bangers',sans-serif" font-size="15" fill="#FFF">99°C / 12FPS</text>
        `;
        break;

      // 6. DRAMATIC GHOST OF DELETED CODE / OLD BRANCH!
      case 'branch_ghost':
        inner = `
          <ellipse cx="90" cy="102" rx="58" ry="74" fill="#A5D8FF" opacity="0.25"/>
          <ellipse cx="90" cy="20" rx="24" ry="6" fill="none" stroke="#FFD166" stroke-width="4"/>
          <path d="M44 86 C44 36 136 36 136 86 L144 178 Q124 162 110 178 Q94 162 78 178 Q62 162 40 178 Z"
            fill="#E7F5FF" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/>
          <!-- Sad Dramatic Ghost Eyes & Tears -->
          <ellipse cx="74" cy="84" rx="7" ry="10" fill="${ink}"/><ellipse cx="106" cy="84" rx="7" ry="10" fill="${ink}"/>
          <circle cx="72" cy="80" r="2.5" fill="#FFF"/><circle cx="104" cy="80" r="2.5" fill="#FFF"/>
          <path d="M74 98 Q70 112 74 118 M106 98 Q110 112 106 118" stroke="#4CC9F0" stroke-width="4" stroke-linecap="round"/>
          <ellipse cx="90" cy="112" rx="9" ry="7" fill="${ink}"/>
          <!-- Tiny RIP Tombstone Held -->
          <path d="M118 118 C118 102 158 102 158 118 L158 156 L118 156 Z" fill="#ADB5BD" stroke="${ink}" stroke-width="3"/>
          <text x="138" y="138" text-anchor="middle" font-family="'Bangers',sans-serif" font-size="14" fill="${ink}">R.I.P.</text>
        `;
        break;

      // 7. MANIC 3 AM COFFEE GOBLIN!
      case 'coffee_goblin':
        inner = `
          <!-- Lightning Steam -->
          <polyline points="72,44 64,28 76,22 68,8" fill="none" stroke="#FFD166" stroke-width="4" stroke-linecap="round"/>
          <polyline points="108,44 116,28 104,22 112,8" fill="none" stroke="#FFD166" stroke-width="4" stroke-linecap="round"/>
          <!-- Giant Mug Body -->
          <path d="M134 74 C166 74 166 134 134 134" fill="none" stroke="${ink}" stroke-width="14"/>
          <path d="M134 74 C166 74 166 134 134 134" fill="none" stroke="#FFF9DB" stroke-width="6"/>
          <rect x="44" y="54" width="94" height="114" rx="14" fill="#FFF9DB" stroke="${ink}" stroke-width="4.2"/>
          <ellipse cx="91" cy="58" rx="43" ry="12" fill="#5C3D2E" stroke="${ink}" stroke-width="3.5"/>
          <!-- Manic Bloodshot Vibrating Eyes! -->
          <circle cx="72" cy="102" r="14" fill="#FFF" stroke="${ink}" stroke-width="3.2"/>
          <circle cx="110" cy="102" r="14" fill="#FFF" stroke="${ink}" stroke-width="3.2"/>
          <circle cx="72" cy="102" r="4" fill="${ink}"/><circle cx="110" cy="102" r="4" fill="${ink}"/>
          <path d="M68 134 Q91 150 114 134 Z" fill="#E63946" stroke="${ink}" stroke-width="3"/>
          <!-- Tiny Running Legs -->
          <path d="M68 168 L56 192 M114 168 L128 192" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>
        `;
        break;

      // 8. ANGRY TICKING DEADLINE CLOCK!
      case 'clock_boss':
        inner = `
          <circle cx="46" cy="48" r="20" fill="#FFD166" stroke="${ink}" stroke-width="3.8"/>
          <circle cx="134" cy="48" r="20" fill="#FFD166" stroke="${ink}" stroke-width="3.8"/>
          <circle cx="90" cy="108" r="58" fill="#E63946" stroke="${ink}" stroke-width="4.5"/>
          <circle cx="90" cy="108" r="46" fill="#FFF9DB" stroke="${ink}" stroke-width="3"/>
          <line x1="90" y1="108" x2="90" y2="72" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>
          <line x1="90" y1="108" x2="120" y2="100" stroke="#E63946" stroke-width="4" stroke-linecap="round"/>
          <!-- Angry Eyes on Clock Face -->
          <line x1="62" y1="86" x2="82" y2="94" stroke="${ink}" stroke-width="4"/><line x1="118" y1="86" x2="98" y2="94" stroke="${ink}" stroke-width="4"/>
          <path d="M70 132 Q90 120 110 132" fill="none" stroke="${ink}" stroke-width="3.5"/>
          <path d="M64 162 L52 190 M116 162 L128 190" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>
        `;
        break;

      // 9. SENTIENT FLOATING CINEMA CAMERA (Perfect for camera/clipping/view/photo commits!)
      case 'camera_eye':
        inner = `
          <ellipse cx="90" cy="186" rx="34" ry="7" fill="#4CC9F0" opacity="0.3"/>
          <!-- Film Reels on Top -->
          <circle cx="62" cy="46" r="22" fill="#2B2D42" stroke="${ink}" stroke-width="3.8"/><circle cx="62" cy="46" r="7" fill="#FFD166"/>
          <circle cx="114" cy="46" r="22" fill="#2B2D42" stroke="${ink}" stroke-width="3.8"/><circle cx="114" cy="46" r="7" fill="#FFD166"/>
          <!-- Camera Box Body -->
          <rect x="42" y="66" width="96" height="76" rx="12" fill="#343A40" stroke="${ink}" stroke-width="4"/>
          <!-- Giant Expressive Glass Lens Eye -->
          <polygon points="18,78 44,88 44,122 18,132" fill="#495057" stroke="${ink}" stroke-width="3.5"/>
          <circle cx="90" cy="104" r="26" fill="#4CC9F0" stroke="${ink}" stroke-width="4"/>
          <circle cx="90" cy="104" r="14" fill="#121216"/>
          <circle cx="84" cy="98" r="5" fill="#FFF"/>
          <!-- Red REC light -->
          <circle cx="124" cy="80" r="6" fill="#FF4D4F"/>
        `;
        break;

      // 10. TWO-HEADED MERGE CONFLICT HYDRA!
      case 'merge_hydra':
        inner = `
          <path d="M90 184 L90 118 Q60 92 48 64 M90 118 Q120 92 132 64" fill="none" stroke="${ink}" stroke-width="26" stroke-linecap="round"/>
          <path d="M90 184 L90 118 Q60 92 48 64 M90 118 Q120 92 132 64" fill="none" stroke="#7209B7" stroke-width="16" stroke-linecap="round"/>
          <!-- Left Angry Head (HEAD) -->
          <circle cx="48" cy="58" r="28" fill="#E63946" stroke="${ink}" stroke-width="3.8"/>
          <circle cx="40" cy="52" r="5" fill="#FFF"/><circle cx="56" cy="52" r="5" fill="#FFF"/>
          <path d="M36 68 L60 68" stroke="#FFF" stroke-width="4"/>
          <!-- Right Angry Head (MAIN) -->
          <circle cx="132" cy="58" r="28" fill="#1D6FD8" stroke="${ink}" stroke-width="3.8"/>
          <circle cx="124" cy="52" r="5" fill="#FFF"/><circle cx="140" cy="52" r="5" fill="#FFF"/>
          <path d="M120 68 L144 68" stroke="#FFF" stroke-width="4"/>
          <!-- Sparks between heads -->
          <polyline points="78,44 90,56 82,66 98,52" fill="none" stroke="#FFD166" stroke-width="4"/>
        `;
        break;

      // 11. ANGRY HECKLING CROWD (3 Tiny Citizens with Signs!)
      case 'angry_crowd':
        inner = `
          <!-- Protest Sign -->
          <line x1="90" y1="36" x2="90" y2="112" stroke="${ink}" stroke-width="5"/>
          <rect x="44" y="20" width="92" height="36" rx="4" fill="#FFF9DB" stroke="${ink}" stroke-width="3.2"/>
          <text x="90" y="44" text-anchor="middle" font-family="'Bangers',sans-serif" font-size="16" fill="#E63946">FIX THIS NOW!</text>
          <!-- 3 Expressive Crowd Silhouettes -->
          <circle cx="44" cy="112" r="22" fill="#FFDFC4" stroke="${ink}" stroke-width="3.5"/><rect x="24" y="134" width="40" height="54" rx="10" fill="#E63946" stroke="${ink}" stroke-width="3.5"/>
          <circle cx="136" cy="112" r="22" fill="#F1C27D" stroke="${ink}" stroke-width="3.5"/><rect x="116" y="134" width="40" height="54" rx="10" fill="#2A9D8F" stroke="${ink}" stroke-width="3.5"/>
          <circle cx="90" cy="102" r="24" fill="#E0AC69" stroke="${ink}" stroke-width="3.5"/><rect x="68" y="126" width="44" height="62" rx="10" fill="#F4A261" stroke="${ink}" stroke-width="3.5"/>
          <circle cx="82" cy="100" r="3" fill="${ink}"/><circle cx="98" cy="100" r="3" fill="${ink}"/><ellipse cx="90" cy="112" rx="6" ry="5" fill="${ink}"/>
        `;
        break;

      // 12. BUG GREMLIN VILLAIN!
      case 'bug_gremlin':
        inner = `
          <path d="M32 76 L0 56 L-4 82 M28 98 L-4 98 L-4 122 M36 118 L8 136 L14 156" fill="none" stroke="${ink}" stroke-width="6.5" stroke-linecap="round"/>
          <path d="M128 76 L160 56 L164 82 M132 98 L164 98 L164 122 M124 118 L152 136 L146 156" fill="none" stroke="${ink}" stroke-width="6.5" stroke-linecap="round"/>
          <path d="M58 34 Q42 6 20 16 M102 34 Q118 6 140 16" fill="none" stroke="${ink}" stroke-width="5"/>
          <circle cx="20" cy="16" r="6.5" fill="#FF3366" stroke="${ink}" stroke-width="2.8"/><circle cx="140" cy="16" r="6.5" fill="#FF3366" stroke="${ink}" stroke-width="2.8"/>
          <ellipse cx="80" cy="96" rx="52" ry="54" fill="#23253A" stroke="${ink}" stroke-width="4.2"/>
          <path d="M28 88 Q80 72 132 88" fill="none" stroke="#FF3366" stroke-width="5"/>
          <polygon points="44,52 73,63 50,72" fill="#FF3366" stroke="${ink}" stroke-width="3"/><polygon points="116,52 87,63 110,72" fill="#FF3366" stroke="${ink}" stroke-width="3"/>
          <path d="M52 130 L62 119 L71 132 L80 119 L89 132 L98 119 L108 130" fill="#FFF" stroke="${ink}" stroke-width="2.8"/>
        `;
        break;

      // 13. YELLOW RUBBER DUCK IN GLASSES!
      case 'duck':
        inner = `
          <ellipse cx="90" cy="186" rx="44" ry="9" fill="#121216" opacity="0.26"/>
          <path d="M40 132 C38 102 68 96 102 98 C134 98 152 114 148 144 C144 172 118 182 88 182 C54 182 38 164 40 132 Z" fill="#FFD166" stroke="${ink}" stroke-width="4"/>
          <path d="M138 118 L158 104 L148 134" fill="#FFD166" stroke="${ink}" stroke-width="4"/>
          <circle cx="84" cy="74" r="34" fill="#FFD166" stroke="${ink}" stroke-width="4"/>
          <path d="M42 78 C24 78 24 96 46 96 L64 92 L62 76 Z" fill="#FF6B35" stroke="${ink}" stroke-width="3.5"/>
          <circle cx="72" cy="70" r="12" fill="#FFF" stroke="${ink}" stroke-width="3.2"/><circle cx="100" cy="70" r="12" fill="#FFF" stroke="${ink}" stroke-width="3.2"/>
          <line x1="84" y1="70" x2="88" y2="70" stroke="${ink}" stroke-width="3.2"/>
          <circle cx="70" cy="70" r="4.5" fill="${ink}"/><circle cx="98" cy="70" r="4.5" fill="${ink}"/>
        `;
        break;

      // 14. FLOATING AI BOT BUDDY!
      case 'ai_bot': {
        const botEyes = emotion === 'shocked' || emotion === 'panicked'
          ? `<circle cx="74" cy="72" r="8" fill="#FF4D4F"/><circle cx="106" cy="72" r="8" fill="#FF4D4F"/>`
          : emotion === 'deadpan' || emotion === 'tired'
          ? `<rect x="66" y="71" width="16" height="4" rx="2" fill="#4CC9F0"/><rect x="98" y="71" width="16" height="4" rx="2" fill="#4CC9F0"/>`
          : `<path d="M66 74 Q74 64 82 74" fill="none" stroke="#4CC9F0" stroke-width="4.5" stroke-linecap="round"/><path d="M98 74 Q106 64 114 74" fill="none" stroke="#4CC9F0" stroke-width="4.5" stroke-linecap="round"/>`;
        inner = `
          <ellipse cx="90" cy="186" rx="30" ry="7" fill="#4CC9F0" opacity="0.35"/>
          <polygon points="74,146 90,178 106,146" fill="#4CC9F0" opacity="0.85"/>
          <line x1="90" y1="18" x2="90" y2="38" stroke="${ink}" stroke-width="4.5"/>
          <circle cx="90" cy="14" r="7" fill="#FF9F1C" stroke="${ink}" stroke-width="3"/>
          <rect x="60" y="106" width="60" height="42" rx="14" fill="#E9ECEF" stroke="${ink}" stroke-width="3.8"/>
          <circle cx="90" cy="127" r="9" fill="#4CC9F0" stroke="${ink}" stroke-width="2.6"/>
          <circle cx="42" cy="120" r="10" fill="#FFD166" stroke="${ink}" stroke-width="3"/><circle cx="138" cy="112" r="10" fill="#FFD166" stroke="${ink}" stroke-width="3"/>
          <rect x="44" y="38" width="92" height="68" rx="22" fill="#F8F9FA" stroke="${ink}" stroke-width="4"/>
          <rect x="54" y="50" width="72" height="44" rx="12" fill="#12182B" stroke="${ink}" stroke-width="3"/>
          ${botEyes}
        `;
        break;
      }

      // 15 & 16. HUMAN BUILDER (hoodie + headphones) OR CO-AUTHOR (cap + varsity jacket)!
      case 'coauthor':
      case 'builder':
      default: {
        const isCo = actorType === 'coauthor';
        const mainC = isCo ? '#06A77D' : '#2563EB';
        const darkC = isCo ? '#047857' : '#1D4ED8';
        const skinB = isCo ? '#FFDFC4' : '#E0AC69';
        const skinS = isCo ? '#E5B293' : '#BC8444';
        const face = emotion === 'shocked' || emotion === 'panicked'
          ? `<circle cx="77" cy="62" r="6.5" fill="#FFF" stroke="${ink}" stroke-width="2.6"/><circle cx="77" cy="62" r="2.2" fill="${ink}"/><circle cx="103" cy="62" r="6.5" fill="#FFF" stroke="${ink}" stroke-width="2.6"/><circle cx="103" cy="62" r="2.2" fill="${ink}"/><ellipse cx="90" cy="79" rx="7" ry="8" fill="${ink}"/><path d="M128 42 Q137 54 128 60 Q119 54 128 42 Z" fill="#4CC9F0" stroke="${ink}" stroke-width="2"/>`
          : emotion === 'fierce'
          ? `<ellipse cx="77" cy="62" rx="4.5" ry="5" fill="${ink}"/><ellipse cx="103" cy="62" rx="4.5" ry="5" fill="${ink}"/><line x1="68" y1="53" x2="86" y2="59" stroke="${ink}" stroke-width="3.8"/><line x1="112" y1="53" x2="94" y2="59" stroke="${ink}" stroke-width="3.8"/><path d="M78 79 Q90 73 102 79" fill="none" stroke="${ink}" stroke-width="3.2"/>`
          : emotion === 'deadpan' || emotion === 'tired'
          ? `<rect x="70" y="60" width="14" height="4.5" rx="2" fill="${ink}"/><rect x="96" y="60" width="14" height="4.5" rx="2" fill="${ink}"/><line x1="79" y1="79" x2="101" y2="79" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`
          : `<ellipse cx="77" cy="62" rx="4.5" ry="5.5" fill="${ink}"/><ellipse cx="103" cy="62" rx="4.5" ry="5.5" fill="${ink}"/><circle cx="78.5" cy="60" r="1.7" fill="#FFF"/><circle cx="104.5" cy="60" r="1.7" fill="#FFF"/><path d="M77 76 Q90 85 104 75" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>`;
        const arms = emotion === 'shocked' || emotion === 'panicked'
          ? `<path d="M54 104 L30 82 L38 62 M126 104 L150 82 L142 62" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/><path d="M54 104 L30 82 L38 62 M126 104 L150 82 L142 62" fill="none" stroke="${mainC}" stroke-width="7.5" stroke-linecap="round"/>`
          : emotion === 'celebrating'
          ? `<path d="M54 102 L32 64 L44 50 M126 102 L148 64 L136 50" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/><path d="M54 102 L32 64 L44 50 M126 102 L148 64 L136 50" fill="none" stroke="${mainC}" stroke-width="7.5" stroke-linecap="round"/>`
          : `<path d="M54 102 L38 124 L54 136 M126 102 L156 90 L168 84" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/><path d="M54 102 L38 124 L54 136 M126 102 L156 90 L168 84" fill="none" stroke="${mainC}" stroke-width="7.5" stroke-linecap="round"/>`;
        inner = `
          <ellipse cx="90" cy="196" rx="44" ry="8" fill="#121216" opacity="0.25"/>
          <path d="M66 146 L58 190 L78 190 L86 154 Z" fill="#1E293B" stroke="${ink}" stroke-width="3.5"/>
          <path d="M114 146 L122 190 L102 190 L94 154 Z" fill="#334155" stroke="${ink}" stroke-width="3.5"/>
          <path d="M52 96 C52 88 128 88 128 96 L122 152 L58 152 Z" fill="${mainC}" stroke="${ink}" stroke-width="3.8"/>
          <path d="M52 96 L84 96 L80 152 L58 152 Z" fill="${darkC}" opacity="0.55"/>
          <path d="M68 94 Q90 108 112 94" fill="none" stroke="${ink}" stroke-width="5"/>
          <rect x="61" y="92" width="12" height="18" rx="5" fill="#F97316" stroke="${ink}" stroke-width="2.8"/>
          <rect x="107" y="92" width="12" height="18" rx="5" fill="#F97316" stroke="${ink}" stroke-width="2.8"/>
          ${arms}
          <rect x="81" y="84" width="18" height="12" fill="${skinS}" stroke="${ink}" stroke-width="3"/>
          <path d="M58 56 C58 30 122 30 122 56 L119 74 C117 85 104 92 90 92 C76 92 63 85 61 74 Z" fill="${skinB}" stroke="${ink}" stroke-width="3.8"/>
          ${isCo
            ? `<path d="M54 50 C54 24 126 24 126 50 Z" fill="#E63946" stroke="${ink}" stroke-width="3.5"/><path d="M54 50 L138 50 L132 57 L54 54 Z" fill="#9D0208" stroke="${ink}" stroke-width="3"/>`
            : `<path d="M55 54 C52 24 78 16 96 20 C114 18 128 30 125 54 L116 42 L106 48 L96 36 L82 46 L70 38 Z" fill="#18181B" stroke="${ink}" stroke-width="3.2"/>`}
          ${face}
        `;
        break;
      }
    }

    const filterAttr = silhouette ? 'filter="brightness(0)"' : '';
    const neverFlipTextActors = new Set(['gpu_fan', 'server_box', 'coffee_goblin', 'test_inspector', 'clock_boss']);
    const effectiveFlip = flip && !neverFlipTextActors.has(actorType);
    const tr = effectiveFlip ? `translate(${x + 180 * scale}, ${y}) scale(${-scale}, ${scale})` : `translate(${x}, ${y}) scale(${scale})`;
    return `<g transform="${tr}" ${filterAttr}>${inner}</g>`;
  }

  // Speech Bubble + Narrator Box + SFX Helpers
  function drawSpeechBubble({ x, y, width, text, speaker, tailX, tailY, align = 'left' }) {
    const lines = wrapText(text, Math.max(16, Math.floor((width - 20) / 6.7)), 3);
    const lineH = 14.5;
    const padY = 9;
    const hasSpeaker = !!speaker;
    const h = padY * 2 + lines.length * lineH + (hasSpeaker ? 12 : 0);
    const baseTailX = Math.max(x + 20, Math.min(x + width - 20, align === 'right' ? x + width - 34 : x + 34));
    const tEls = lines.map((ln, idx) => `<text x="${x + 11}" y="${y + padY + (hasSpeaker ? 12 : 0) + 11 + idx * lineH}" font-family="'Comic Neue', 'Trebuchet MS', sans-serif" font-size="12.5" font-weight="700" fill="#121216">${esc(ln)}</text>`).join('');
    return `
      <g>
        <rect x="${x + 3.5}" y="${y + 3.5}" width="${width}" height="${h}" rx="14" fill="#121216"/>
        <path d="M${baseTailX - 9} ${y + h - 4} Q${(baseTailX + tailX) / 2 - 4} ${(y + h + tailY) / 2} ${tailX} ${tailY} Q${(baseTailX + tailX) / 2 + 10} ${(y + h + tailY) / 2 - 5} ${baseTailX + 10} ${y + h - 4} Z" fill="#FFF" stroke="#121216" stroke-width="2.8"/>
        <rect x="${x}" y="${y}" width="${width}" height="${h}" rx="14" fill="#FFF" stroke="#121216" stroke-width="2.8"/>
        <rect x="${baseTailX - 8}" y="${y + h - 6}" width="18" height="5" fill="#FFF"/>
        ${hasSpeaker ? `<text x="${x + 11}" y="${y + 17}" font-family="'Bangers', 'Impact', sans-serif" font-size="11" letter-spacing="0.9" fill="#E63946">${esc(speaker.toUpperCase())}:</text>` : ''}
        ${tEls}
      </g>
    `;
  }

  function drawNarratorBox(text, maxW) {
    if (!text) return { svg: '', height: 0 };
    const lines = wrapText(text.toUpperCase(), Math.max(22, Math.floor((maxW - 18) / 6.7)), 2);
    const boxW = Math.min(maxW, Math.max(150, Math.max(...lines.map((l) => l.length)) * 7 + 22));
    const boxH = 11 + lines.length * 14.5;
    const tEls = lines.map((ln, i) => `<text x="16" y="${22 + i * 14.5}" font-family="'Comic Neue', 'Trebuchet MS', sans-serif" font-size="11" font-weight="900" letter-spacing="0.3" fill="#121216">${esc(ln)}</text>`).join('');
    return {
      svg: `<g><rect x="11" y="11" width="${boxW}" height="${boxH}" fill="#121216"/><rect x="7" y="7" width="${boxW}" height="${boxH}" fill="#FFE066" stroke="#121216" stroke-width="2.8"/>${tEls}</g>`,
      height: boxH + 12,
    };
  }

  function drawComicSFX(cx, cy, text, { fill = '#E63946', strokeText = '#121216', burstFill = '#FFD166', rotate = -8, scale = 0.78 } = {}) {
    const spikes = 10;
    const rOut = 54 * scale, rIn = 33 * scale;
    const pts = [];
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? rOut : rIn;
      const a = (Math.PI * i) / spikes - Math.PI / 2;
      pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
    }
    const label = String(text || 'POW!').toUpperCase();
    const fSize = Math.round((label.length > 7 ? 15 : 20) * scale);
    return `
      <g transform="rotate(${rotate} ${cx} ${cy})">
        <polygon points="${pts.join(' ')}" fill="#121216" transform="translate(4,4)"/>
        <polygon points="${pts.join(' ')}" fill="${burstFill}" stroke="#121216" stroke-width="2.8"/>
        <text x="${cx + 2}" y="${cy + fSize * 0.34 + 2}" text-anchor="middle" font-family="'Bangers', sans-serif" font-size="${fSize}" letter-spacing="1.2" fill="#121216">${esc(label)}</text>
        <text x="${cx}" y="${cy + fSize * 0.34}" text-anchor="middle" font-family="'Bangers', sans-serif" font-size="${fSize}" letter-spacing="1.2" fill="${fill}" stroke="${strokeText}" stroke-width="1.2" paint-order="stroke">${esc(label)}</text>
      </g>
    `;
  }

  // =========================================================================
  // 12 TRUE WALLY WOOD PANEL COMPOSITIONS!
  // =========================================================================
  function renderComicPanelArt(panel, charactersByPath, storyCast) {
    const id = uid('ww');
    const shape = panel.shape || (panel.layout === 'wide' ? 'wide' : 'normal');
    const W = shape === 'wide' ? 760 : shape === 'narrow' ? 320 : 460;
    const H = shape === 'wide' ? 310 : 340;
    const seed = hashPath((panel.id || '') + (panel.headline || '') + (panel.narratorBox || ''));

    const sc = panel.scene || {};
    const comp = ENGINE_CATALOG.compositions.includes(sc.composition)
      ? sc.composition
      : ENGINE_CATALOG.compositions[seed % ENGINE_CATALOG.compositions.length];
    const setting = ENGINE_CATALOG.settings.includes(sc.setting) ? sc.setting : ENGINE_CATALOG.settings[(seed >>> 3) % ENGINE_CATALOG.settings.length];
    const mood = MOODS[sc.mood] ? sc.mood : ENGINE_CATALOG.moods[(seed >>> 6) % ENGINE_CATALOG.moods.length];
    const emotion1 = sc.emotion || 'confident';
    const emotion2 = sc.emotion2 || 'smug';

    const cast = storyCast || {
      builder: { name: 'Builder', actorType: 'builder' },
      sidekick: { name: 'Ducky', actorType: 'duck' },
    };

    const HUMAN_SPEAKER_MAP = {
      builder: cast.builder?.name || 'Builder',
      ai_bot: cast.sidekick?.name || 'Bot',
      duck: 'Ducky',
      coauthor: cast.sidekick?.name || 'Partner',
      bug_gremlin: 'Glitch',
      rogue_vehicle: 'Rogue Bus',
      villager_user: 'Villager',
      test_inspector: 'Inspector Test',
      server_box: 'Prod Server',
      gpu_fan: 'Sweating GPU',
      branch_ghost: 'Deleted Code',
      coffee_goblin: '3AM Espresso',
      clock_boss: 'The Deadline',
      camera_eye: 'Studio Cam',
      merge_hydra: 'Merge Hydra',
      angry_crowd: 'The Users',
    };
    const cleanSpeaker = (raw, actorFallback) => {
      const s = String(raw || '').trim();
      const key = s.toLowerCase().replace(/\s+/g, '_');
      if (HUMAN_SPEAKER_MAP[key]) return HUMAN_SPEAKER_MAP[key];
      if (!s) return HUMAN_SPEAKER_MAP[actorFallback] || 'Hero';
      return s.replace(/_/g, ' ');
    };

    const dlg = Array.isArray(panel.dialogue) ? panel.dialogue.filter((d) => d && d.text) : [];
    const a1Type = ENGINE_CATALOG.actors.includes(sc.actor1) ? sc.actor1 : (cast.builder?.actorType || 'builder');
    const a2Type = sc.actor2 && ENGINE_CATALOG.actors.includes(sc.actor2) ? sc.actor2 : (dlg.length >= 2 ? (cast.sidekick?.actorType || 'duck') : null);
    const sp1 = cleanSpeaker(dlg[0]?.speaker, a1Type);
    const sp2 = cleanSpeaker(dlg[1]?.speaker, a2Type || cast.sidekick?.actorType);

    const m = MOODS[mood];
    const nar = comp === 'breaking_news_tv' ? { svg: '', height: 0 } : drawNarratorBox(panel.narratorBox || '', W - 28);
    const topY = Math.max(40, nar.height + 4);
    const isNarrow = shape === 'narrow';
    const isWide = shape === 'wide';
    const b2Y = isWide ? topY + 12 : topY + 66;
    const b1W = isNarrow ? Math.min(230, W - 24) : Math.min(255, W * 0.54);
    const b2W = isNarrow ? Math.min(220, W - 24) : Math.min(238, W * 0.5);

    let bodySvg = '';
    let bubbles = '';
    let nameplates = '';
    let sfxSvg = '';

    // --------------------------------------------------------
    // SPECIAL WALLY WOOD COMPOSITIONS (Radically distinct!)
    // --------------------------------------------------------
    if (comp === 'breaking_news_tv') {
      // Wally Wood #20: BREAKING NEWS / NEWSPAPER FRONT PAGE!
      const headline = (panel.newsHeadline || panel.headline || panel.narratorBox || 'BREAKING NEWS IN THE REPO!').toUpperCase();
      const paperW = W - 32;
      const paperH = H - 28;
      const hlFont = isNarrow ? 19 : 24;
      const hlLines = wrapText(headline, Math.max(16, Math.floor((paperW - 24) / (isNarrow ? 10.5 : 13))), 2);
      const subText = dlg[0]?.text || panel.caption || '';
      const photoW = isNarrow ? 104 : 138;
      const colX = photoW + 26;
      const subLines = wrapText(subText, Math.max(14, Math.floor((paperW - colX - 10) / 7.2)), 4);
      bodySvg = `
        <rect width="${W}" height="${H}" fill="#1E202C"/>
        <g transform="translate(16, 14)">
          <rect x="5" y="5" width="${paperW}" height="${paperH}" fill="#000" opacity="0.45"/>
          <rect x="0" y="0" width="${paperW}" height="${paperH}" fill="#FAF3DD" stroke="#121216" stroke-width="4"/>
          <rect x="0" y="0" width="${paperW}" height="38" fill="#E63946" stroke="#121216" stroke-width="3"/>
          <text x="${paperW / 2}" y="26" text-anchor="middle" font-family="'Bangers', Impact, sans-serif" font-size="${isNarrow ? 18 : 23}" letter-spacing="1.6" fill="#FFF">★ EXTRA! BREAKING NEWS ★</text>
          ${hlLines.map((ln, i) => `<text x="${paperW / 2}" y="${66 + i * (isNarrow ? 22 : 26)}" text-anchor="middle" font-family="'Bangers', Impact, sans-serif" font-size="${hlFont}" letter-spacing="0.8" fill="#121216">${esc(ln)}</text>`).join('')}
          <line x1="12" y1="${hlLines.length > 1 ? 104 : 84}" x2="${paperW - 12}" y2="${hlLines.length > 1 ? 104 : 84}" stroke="#121216" stroke-width="3"/>
          <rect x="12" y="${hlLines.length > 1 ? 114 : 96}" width="${photoW}" height="${paperH - (hlLines.length > 1 ? 128 : 110)}" fill="${m.mid}" stroke="#121216" stroke-width="3"/>
          <g clip-path="inset(0)">
            ${drawActor(a1Type, { x: isNarrow ? -2 : 8, y: hlLines.length > 1 ? 118 : 102, scale: isNarrow ? 0.62 : 0.75, emotion: emotion1 })}
          </g>
          ${subLines.map((ln, i) => `<text x="${colX}" y="${(hlLines.length > 1 ? 138 : 122) + i * 19}" font-family="'Comic Neue', sans-serif" font-size="${isNarrow ? 12.5 : 14}" font-weight="700" fill="#121216">${esc(ln)}</text>`).join('')}
          <text x="${colX}" y="${paperH - 18}" font-family="monospace" font-size="10.5" font-weight="bold" fill="#E63946">— ${esc(sp1.toUpperCase())}</text>
        </g>
      `;
    } else if (comp === 'extreme_closeup_eyes') {
      // Wally Wood #2: DRAMATIC ANIME / COMIC EXTREME CLOSE-UP ON EYES + SWEAT BEAD!
      const isBot = a1Type === 'ai_bot';
      const eyeBg = isBot ? '#12182B' : (a1Type === 'duck' ? '#FFD166' : a1Type === 'bug_gremlin' ? '#23253A' : '#E0AC69');
      const eyeScale = isNarrow ? 0.78 : 1;
      bodySvg = `
        <rect width="${W}" height="${H}" fill="${eyeBg}"/>
        ${drawSpeedLines(W, H, W * 0.5, H * 0.58, 34, '#121216', 0.14)}
        <rect x="0" y="0" width="${W}" height="${H * 0.34}" fill="#121216" opacity="0.22"/>
        <g transform="translate(${W * 0.5}, ${H * 0.62}) scale(${eyeScale})">
          <ellipse cx="-72" cy="0" rx="45" ry="29" fill="#FFF" stroke="#121216" stroke-width="5"/>
          <ellipse cx="72" cy="0" rx="45" ry="29" fill="#FFF" stroke="#121216" stroke-width="5"/>
          <circle cx="-66" cy="2" r="14" fill="${a1Type === 'bug_gremlin' ? '#FF3366' : '#121216'}"/>
          <circle cx="66" cy="2" r="14" fill="${a1Type === 'bug_gremlin' ? '#FF3366' : '#121216'}"/>
          <circle cx="-71" cy="-4" r="5" fill="#FFF"/><circle cx="61" cy="-4" r="5" fill="#FFF"/>
          <line x1="-122" y1="${emotion1 === 'fierce' ? -44 : -34}" x2="-22" y2="${emotion1 === 'fierce' ? -24 : -38}" stroke="#121216" stroke-width="9" stroke-linecap="round"/>
          <line x1="122" y1="${emotion1 === 'fierce' ? -44 : -34}" x2="22" y2="${emotion1 === 'fierce' ? -24 : -38}" stroke="#121216" stroke-width="9" stroke-linecap="round"/>
          <path d="M130 -66 Q150 -32 130 -16 Q110 -32 130 -66 Z" fill="#4CC9F0" stroke="#121216" stroke-width="3.5"/>
        </g>
      `;
      nameplates = drawNameplate(W * 0.5, H - 24, sp1);
      if (dlg[0]) {
        bubbles = drawSpeechBubble({ x: 14, y: topY, width: Math.min(280, W - 28), speaker: sp1, text: dlg[0].text, tailX: W * 0.45, tailY: H * 0.5, align: 'left' });
      }
    } else if (comp === 'deadpan_beat') {
      // Wally Wood #11 & #5: STARK BLANK / BEN-DAY DEADPAN COMEDIC PAUSE!
      bodySvg = `
        <defs><pattern id="${id}_bd" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="1.8" fill="${m.mid}" opacity="0.22"/></pattern></defs>
        <rect width="${W}" height="${H}" fill="#FFFDF7"/>
        <rect width="${W}" height="${H}" fill="url(#${id}_bd)"/>
        ${drawActor(a1Type, { x: W * 0.5 - 88, y: H - 198, scale: 0.96, emotion: 'deadpan' })}
      `;
      nameplates = drawNameplate(W * 0.5, H - 22, sp1);
      if (dlg[0]) {
        bubbles = drawSpeechBubble({ x: 14, y: topY, width: Math.min(270, W - 28), speaker: sp1, text: dlg[0].text, tailX: W * 0.5, tailY: H - 176, align: 'left' });
      }
    } else if (comp === 'silhouette_dramatic') {
      // Wally Wood #12 & #18: HIGH-CONTRAST POP-ART SILHOUETTE AGAINST BLAZING HALFTONE!
      bodySvg = `
        <defs><pattern id="${id}_sh" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2" fill="#121216" opacity="0.18"/></pattern></defs>
        <rect width="${W}" height="${H}" fill="${m.mid}"/>
        <rect width="${W}" height="${H}" fill="url(#${id}_sh)"/>
        <circle cx="${W * 0.5}" cy="${H * 0.6}" r="${Math.min(W, H) * 0.4}" fill="${m.glow}" stroke="#121216" stroke-width="4"/>
        ${drawSpeedLines(W, H, W * 0.5, H * 0.6, 30, '#121216', 0.2)}
        ${drawActor(a1Type, { x: W * 0.5 - 90, y: H - 202, scale: 1.0, emotion: emotion1, silhouette: true })}
        <!-- Glowing Anime Suspense Eyes over Pop-Art Silhouette -->
        <polygon points="${W * 0.5 - 24},${H - 134} ${W * 0.5 - 6},${H - 128} ${W * 0.5 - 20},${H - 122}" fill="#FFF"/>
        <polygon points="${W * 0.5 + 24},${H - 134} ${W * 0.5 + 6},${H - 128} ${W * 0.5 + 20},${H - 122}" fill="#FFF"/>
      `;
      nameplates = drawNameplate(W * 0.5, H - 22, sp1, '#E63946', '#FFF');
      if (dlg[0]) bubbles = drawSpeechBubble({ x: 14, y: topY, width: Math.min(265, W - 28), speaker: sp1, text: dlg[0].text, tailX: W * 0.5, tailY: H - 172, align: 'left' });
      sfxSvg = drawComicSFX(W - 58, H - 62, panel.sfx || 'DUN DUN!', { burstFill: '#E63946', fill: '#FFF', scale: 0.66 });
    } else if (comp === 'object_spotlight') {
      // Wally Wood #1 & #6: GIANT FOCAL CHARACTER/OBJECT TAKES CENTER STAGE!
      const scObj = isNarrow ? 1.04 : 1.16;
      bodySvg = `
        ${renderSettingBackdrop(setting, mood, W, H, seed, id)}
        ${drawSpeedLines(W, H, W * 0.5, H * 0.64, 26, '#FFF', 0.2)}
        ${drawActor(a1Type, { x: W * 0.5 - 90 * scObj, y: H - 186 * scObj, scale: scObj, emotion: emotion1 })}
      `;
      nameplates = drawNameplate(W * 0.5, H - 22, sp1, '#FFD166', '#121216');
      if (dlg[0]) bubbles = drawSpeechBubble({ x: 14, y: topY, width: Math.min(275, W - 28), speaker: sp1, text: dlg[0].text, tailX: W * 0.5, tailY: H - 170, align: 'left' });
      sfxSvg = drawComicSFX(W - 58, H - 64, panel.sfx || 'WHOA!', { burstFill: '#FFD166', fill: '#E63946', scale: 0.66 });
    } else if (comp === 'action_chase') {
      // SHOW DON'T TELL: Character 1 frantically CHASING Character 2 across the panel with speed streaks!
      const chaser = a1Type;
      const runner = a2Type || 'bug_gremlin';
      const x1 = W * 0.24, x2 = W * 0.74;
      const aSc = isNarrow ? 0.72 : 0.86;
      bodySvg = `
        ${renderSettingBackdrop(setting, mood, W, H, seed, id)}
        <line x1="10" y1="${H - 115}" x2="${W * 0.42}" y2="${H - 115}" stroke="#FFF" stroke-width="4" opacity="0.65"/>
        <line x1="40" y1="${H - 85}" x2="${W * 0.68}" y2="${H - 85}" stroke="#FFD166" stroke-width="3" opacity="0.7"/>
        <g transform="rotate(9 ${x1} ${H - 105})">${drawActor(chaser, { x: x1 - 90 * aSc, y: H - 192 * aSc - 16, scale: aSc, emotion: 'fierce' })}</g>
        <g transform="rotate(13 ${x2} ${H - 105})">${drawActor(runner, { x: x2 - 90 * aSc, y: H - 192 * aSc - 16, scale: aSc, emotion: 'panicked' })}</g>
      `;
      nameplates = drawNameplate(x1, H - 20, sp1) + drawNameplate(x2, H - 20, sp2, '#E63946', '#FFF');
      if (dlg[0]) bubbles += drawSpeechBubble({ x: 12, y: topY, width: b1W, speaker: sp1, text: dlg[0].text, tailX: x1, tailY: H - 160, align: 'left' });
      if (dlg[1]) bubbles += drawSpeechBubble({ x: W - b2W - 12, y: b2Y, width: b2W, speaker: sp2, text: dlg[1].text, tailX: x2, tailY: H - 160, align: 'right' });
      if (isWide) sfxSvg = drawComicSFX(W * 0.5, 78, panel.sfx || 'NYOOM!', { burstFill: '#FFD166', fill: '#E63946', scale: 0.72 });
    } else if (comp === 'vs_clash') {
      // Diagonal Comic VS Showdown!
      const x1 = W * 0.25, x2 = W * 0.75;
      const aSc = isNarrow ? 0.74 : 0.88;
      bodySvg = `
        ${renderSettingBackdrop(setting, mood, W, H, seed, id)}
        <polygon points="${W * 0.55},0 ${W},0 ${W},${H} ${W * 0.43},${H}" fill="${m.dark}" opacity="0.4"/>
        <line x1="${W * 0.55}" y1="0" x2="${W * 0.43}" y2="${H}" stroke="#FFD166" stroke-width="6"/>
        ${drawActor(a1Type, { x: x1 - 90 * aSc, y: H - 192 * aSc - 16, scale: aSc, emotion: 'fierce' })}
        ${drawActor(a2Type || 'bug_gremlin', { x: x2 - 90 * aSc, y: H - 192 * aSc - 16, scale: aSc, flip: true, emotion: 'panicked' })}
      `;
      nameplates = drawNameplate(x1, H - 20, sp1) + drawNameplate(x2, H - 20, sp2, '#E63946', '#FFF');
      if (dlg[0]) bubbles += drawSpeechBubble({ x: 12, y: topY, width: b1W, speaker: sp1, text: dlg[0].text, tailX: x1, tailY: H - 160, align: 'left' });
      if (dlg[1]) bubbles += drawSpeechBubble({ x: W - b2W - 12, y: b2Y, width: b2W, speaker: sp2, text: dlg[1].text, tailX: x2, tailY: H - 160, align: 'right' });
      sfxSvg = drawComicSFX(W * 0.5, H - 94, panel.sfx || 'POW!', { burstFill: '#E63946', fill: '#FFD166', scale: 0.64 });
    } else if (comp === 'over_shoulder') {
      // Wally Wood #3 & #8: Dark Foreground Shoulder Silhouette Framing the Real Subject!
      const aSc = isNarrow ? 0.82 : 0.92;
      bodySvg = `
        ${renderSettingBackdrop(setting, mood, W, H, seed, id)}
        ${drawActor(a2Type || a1Type, { x: W * 0.62 - 90 * aSc, y: H - 196 * aSc - 16, scale: aSc, flip: true, emotion: emotion2 })}
        <g transform="translate(-44, ${H - 170}) scale(1.3)" opacity="0.96">
          <path d="M18 140 C20 82 100 76 118 140 Z" fill="#121216"/>
          <circle cx="66" cy="54" r="32" fill="#121216"/>
        </g>
      `;
      nameplates = drawNameplate(W * 0.62, H - 20, a2Type ? sp2 : sp1, '#4CC9F0', '#121216');
      if (dlg[0]) bubbles += drawSpeechBubble({ x: 12, y: topY, width: b1W, speaker: sp1, text: dlg[0].text, tailX: 54, tailY: H - 115, align: 'left' });
      if (dlg[1]) bubbles += drawSpeechBubble({ x: W - b2W - 12, y: b2Y, width: b2W, speaker: sp2, text: dlg[1].text, tailX: W * 0.62, tailY: H - 165, align: 'right' });
    } else if (comp === 'reflection_mirror') {
      // Wally Wood #16: VIEWED THROUGH A CRACKED MIRROR / WATER REFLECTION!
      const aSc = isNarrow ? 0.84 : 0.94;
      bodySvg = `
        ${renderSettingBackdrop(setting, mood, W, H, seed, id)}
        <rect x="18" y="${topY - 2}" width="${W - 36}" height="${H - topY - 20}" rx="10" fill="#CAF0F8" fill-opacity="0.22" stroke="#FFF" stroke-width="4"/>
        ${drawActor(a1Type, { x: W * 0.5 - 90 * aSc, y: H - 196 * aSc - 16, scale: aSc, emotion: emotion1 })}
        <polygon points="30,${topY + 4} 82,${topY + 4} 40,${H - 26} 24,${H - 26}" fill="#FFF" opacity="0.22"/>
        <polyline points="${W - 38},${topY + 12} ${W - 76},${topY + 58} ${W - 56},${topY + 90} ${W - 96},${topY + 138}" fill="none" stroke="#FFF" stroke-width="2.5" opacity="0.82"/>
      `;
      nameplates = drawNameplate(W * 0.5, H - 20, sp1);
      if (dlg[0]) bubbles = drawSpeechBubble({ x: 16, y: topY + 4, width: Math.min(265, W - 32), speaker: sp1, text: dlg[0].text, tailX: W * 0.5, tailY: H - 165, align: 'left' });
    } else if (comp === 'crowd_chaos') {
      // 3-Character Ensemble Chaos Panel!
      const aSc = isNarrow ? 0.68 : 0.82;
      bodySvg = `
        ${renderSettingBackdrop(setting, mood, W, H, seed, id)}
        ${drawActor('angry_crowd', { x: W * 0.5 - 90 * aSc, y: H - 196 * aSc - 18, scale: aSc })}
        ${drawActor(a1Type, { x: 4, y: H - 190 * aSc - 14, scale: aSc, emotion: 'panicked' })}
        ${drawActor(a2Type || 'bug_gremlin', { x: W - 180 * aSc - 4, y: H - 190 * aSc - 14, scale: aSc, flip: true, emotion: 'fierce' })}
      `;
      nameplates = drawNameplate(W * 0.22, H - 20, sp1) + drawNameplate(W * 0.78, H - 20, sp2, '#E63946', '#FFF');
      if (dlg[0]) bubbles += drawSpeechBubble({ x: 12, y: topY, width: b1W, speaker: sp1, text: dlg[0].text, tailX: W * 0.22, tailY: H - 155, align: 'left' });
      if (dlg[1]) bubbles += drawSpeechBubble({ x: W - b2W - 12, y: b2Y, width: b2W, speaker: sp2, text: dlg[1].text, tailX: W * 0.78, tailY: H - 155, align: 'right' });
    } else if (comp === 'establishing_wide') {
      // Wide Cinematic World Shot (characters smaller inside rich world so you SEE the world!)
      const x1 = a2Type ? W * 0.28 : W * 0.48;
      const x2 = W * 0.72;
      const aSc = isNarrow ? 0.68 : 0.78;
      bodySvg = `
        ${renderSettingBackdrop(setting, mood, W, H, seed, id)}
        ${drawActor(a1Type, { x: x1 - 90 * aSc, y: H - 194 * aSc - 14, scale: aSc, emotion: emotion1 })}
        ${a2Type ? drawActor(a2Type, { x: x2 - 90 * aSc, y: H - 194 * aSc - 14, scale: aSc, flip: true, emotion: emotion2 }) : ''}
      `;
      nameplates = drawNameplate(x1, H - 20, sp1) + (a2Type ? drawNameplate(x2, H - 20, sp2, '#4CC9F0', '#121216') : '');
      if (dlg[0]) bubbles += drawSpeechBubble({ x: 12, y: topY, width: b1W, speaker: sp1, text: dlg[0].text, tailX: x1, tailY: H - 148, align: 'left' });
      if (dlg[1] && a2Type) bubbles += drawSpeechBubble({ x: W - b2W - 12, y: b2Y, width: b2W, speaker: sp2, text: dlg[1].text, tailX: x2, tailY: H - 148, align: 'right' });
      if (isWide) sfxSvg = drawComicSFX(dlg[1] ? W * 0.5 : W - 62, dlg[1] ? topY + 26 : 54, panel.sfx || 'ZOOM!', { burstFill: '#FFD166', fill: '#E63946', scale: 0.64 });
    } else {
      // Classic Two-Shot Banter (varied ensemble pairs!)
      const x1 = a2Type ? (isWide ? 200 : W * 0.26) : W * 0.5;
      const x2 = isWide ? 560 : W * 0.74;
      const aSc = isNarrow ? 0.72 : 0.86;
      bodySvg = `
        ${renderSettingBackdrop(setting, mood, W, H, seed, id)}
        ${drawActor(a1Type, { x: x1 - 90 * aSc, y: H - 194 * aSc - 16, scale: aSc, emotion: emotion1 })}
        ${a2Type ? drawActor(a2Type, { x: x2 - 90 * aSc, y: H - 194 * aSc - 16, scale: aSc, flip: true, emotion: emotion2 }) : ''}
      `;
      nameplates = drawNameplate(x1, H - 20, sp1) + (a2Type ? drawNameplate(x2, H - 20, sp2, '#4CC9F0', '#121216') : '');
      if (dlg[0]) bubbles += drawSpeechBubble({ x: 12, y: topY, width: b1W, speaker: sp1, text: dlg[0].text, tailX: x1, tailY: H - 158, align: 'left' });
      if (dlg[1] && a2Type) bubbles += drawSpeechBubble({ x: W - b2W - 12, y: b2Y, width: b2W, speaker: sp2, text: dlg[1].text, tailX: x2, tailY: H - 158, align: 'right' });
    }

    return `
      <svg viewBox="0 0 ${W} ${H}" class="panel-scene-svg shape-${shape}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
        ${bodySvg}
        ${nameplates}
        ${sfxSvg}
        ${bubbles}
        ${nar.svg}
        <rect x="2" y="2" width="${W - 4}" height="${H - 4}" fill="none" stroke="#121216" stroke-width="4"/>
      </svg>
    `;
  }

  function renderCastPortrait(actor) {
    const id = uid('cp5');
    const t = actor?.actorType || 'builder';
    const bg = t === 'ai_bot' ? '#CAF0F8' : t === 'duck' ? '#FFF3BF' : t === 'bug_gremlin' ? '#FFCCD5' : t === 'rogue_vehicle' ? '#FFE5B4' : t === 'test_inspector' ? '#E2E8F0' : '#DBEAFE';
    return `
      <svg viewBox="0 0 180 180" class="cast-portrait-svg" xmlns="http://www.w3.org/2000/svg">
        <defs><pattern id="${id}_d" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.3" fill="#121216" opacity="0.12"/></pattern></defs>
        <rect width="180" height="180" fill="${bg}"/><rect width="180" height="180" fill="url(#${id}_d)"/>
        ${drawActor(t, { x: 0, y: 10, scale: 0.96, emotion: 'confident' })}
      </svg>
    `;
  }

  function renderCharacterAvatar(character) {
    const id = uid('av5');
    return `
      <svg viewBox="0 0 180 180" class="avatar-svg" xmlns="http://www.w3.org/2000/svg">
        <rect width="180" height="180" fill="#F1F5F9"/>
        <rect x="44" y="34" width="92" height="114" rx="10" fill="#FFF" stroke="#121216" stroke-width="4"/>
        <rect x="44" y="34" width="92" height="28" rx="6" fill="#2563EB" stroke="#121216" stroke-width="4"/>
        <text x="90" y="53" text-anchor="middle" font-family="monospace" font-size="13" font-weight="bold" fill="#FFF">${esc((character.ext || 'FILE').toUpperCase().slice(0, 6))}</text>
        <rect x="58" y="76" width="64" height="7" rx="3" fill="#121216" opacity="0.22"/>
        <rect x="58" y="92" width="48" height="7" rx="3" fill="#2563EB" opacity="0.7"/>
        <rect x="58" y="108" width="58" height="7" rx="3" fill="#121216" opacity="0.22"/>
      </svg>
    `;
  }

  function renderDuoArt(duo) {
    return `
      <svg viewBox="0 0 380 130" class="duo-svg" xmlns="http://www.w3.org/2000/svg">
        <polygon points="0,0 200,0 180,130 0,130" fill="#BDE0FE"/><polygon points="200,0 380,0 380,130 180,130" fill="#FFCCD5"/>
        <polyline points="116,66 158,48 180,76 214,50 264,68" fill="none" stroke="#121216" stroke-width="7"/>
        <polyline points="116,66 158,48 180,76 214,50 264,68" fill="none" stroke="#FFD166" stroke-width="3.5"/>
        <rect x="16" y="38" width="114" height="50" rx="8" fill="#FFF" stroke="#121216" stroke-width="3.2"/>
        <text x="73" y="68" text-anchor="middle" font-family="monospace" font-size="11" font-weight="bold" fill="#121216">${esc((duo.baseA || '').slice(0, 14))}</text>
        <rect x="250" y="38" width="114" height="50" rx="8" fill="#FFF" stroke="#121216" stroke-width="3.2"/>
        <text x="307" y="68" text-anchor="middle" font-family="monospace" font-size="11" font-weight="bold" fill="#121216">${esc((duo.baseB || '').slice(0, 14))}</text>
        <circle cx="190" cy="65" r="22" fill="#FFD166" stroke="#121216" stroke-width="3.2"/>
        <text x="190" y="71" text-anchor="middle" font-family="'Bangers', sans-serif" font-size="16" fill="#121216">${duo.bondStrength}%</text>
      </svg>
    `;
  }

  // Ensemble Comic Cover Splash (Builder + Sidekick + Ensemble Chaos Characters!)
  function renderCoverTeamArt(storyCast, repoTitle) {
    const id = uid('cov5');
    const cast = storyCast && storyCast.builder ? storyCast : {
      builder: { name: 'Builder', actorType: 'builder' },
      sidekick: { name: 'Ducky', actorType: 'duck' },
      ensemble: ['bug_gremlin', 'server_box', 'coffee_goblin'],
    };
    const ens = cast.ensemble || ['bug_gremlin', 'test_inspector', 'coffee_goblin'];
    return `
      <svg viewBox="0 0 760 350" class="cover-splash-svg" xmlns="http://www.w3.org/2000/svg">
        ${renderSettingBackdrop('rooftop_sunrise', 'golden_hour', 760, 350, hashPath(repoTitle || 'cover'), id)}
        ${drawActor(ens[0] || 'bug_gremlin', { x: 22, y: 158, scale: 0.86, emotion: 'fierce' })}
        ${drawActor(ens[1] || 'test_inspector', { x: 576, y: 156, scale: 0.88, flip: true, emotion: 'panicked' })}
        ${drawActor(cast.builder.actorType || 'builder', { x: 185, y: 122, scale: 1.12, emotion: 'confident' })}
        ${drawActor(cast.sidekick.actorType || 'duck', { x: 405, y: 138, scale: 1.0, flip: true, emotion: 'confident' })}
        ${drawNameplate(284, 322, cast.builder.name, '#121216', '#FFE066')}
        ${drawNameplate(494, 322, cast.sidekick.name, '#4CC9F0', '#121216')}
        ${drawComicSFX(652, 74, 'ISSUE #1!', { fill: '#FFF', burstFill: '#E63946', rotate: 8, scale: 0.96 })}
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
