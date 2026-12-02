// RepoSaga v6 — Universal Modular Graphic-Novel SVG Engine
// Procedural Character Composer (14 Silhouettes × 12 Headgear × 12 Props × Dynamic Repo Badges × 8 Emotions)
// × 12 Wally Wood Compositions × 16 Illustrated Worlds × 10 Lighting Moods × 7 True Comic Panel Shapes!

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
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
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
    silhouettes: [
      'hoodie_dev', 'suit_exec', 'lab_coat', 'detective_trench', 'floating_bot',
      'cube_machine', 'spiky_gremlin', 'ghost_wisp', 'orb_brain', 'shield_knight',
      'document_scroll', 'coin_vault', 'vehicle_box', 'hydra_beast',
    ],
    headgear: [
      'none', 'glasses', 'crown', 'wizard_hat', 'detective_fedora', 'hard_hat',
      'antenna', 'headphones', 'horns', 'halo', 'chef_toque', 'beanie',
    ],
    props: [
      'none', 'coffee', 'wrench', 'fire', 'warning_sign', 'lightning',
      'magnifying_glass', 'megaphone', 'money_bag', 'clipboard', 'clock', 'whistle',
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
    shapes: ['splash', 'wide', 'cinema', 'normal', 'narrow', 'tall', 'inset'],
  };

  const SHAPE_DIMS = {
    splash: { W: 780, H: 460 },
    wide:   { W: 760, H: 300 },
    cinema: { W: 780, H: 225 },
    normal: { W: 460, H: 335 },
    narrow: { W: 320, H: 335 },
    tall:   { W: 320, H: 600 },
    inset:  { W: 280, H: 205 },
  };

  // =========================================================================
  // BACKDROP PRIMITIVES (16 Illustrated Comic Worlds)
  // =========================================================================
  function drawSpeedLines(W, H, cx, cy, count, color = '#121216', opacity = 0.14) {
    let out = '';
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r1 = 55 + (i % 3) * 22;
      const r2 = Math.max(W, H) * 1.15;
      out += `<line x1="${(cx + Math.cos(a) * r1).toFixed(1)}" y1="${(cy + Math.sin(a) * r1).toFixed(1)}" x2="${(cx + Math.cos(a) * r2).toFixed(1)}" y2="${(cy + Math.sin(a) * r2).toFixed(1)}" stroke="${color}" stroke-width="${i % 3 === 0 ? 2.6 : 1.2}" opacity="${opacity}"/>`;
    }
    return out;
  }

  function drawCitySkyline(W, H, seed, baseColor, windowColor, floorY) {
    const rand = seededRand(seed);
    let out = '';
    let x = -8;
    const baseY = floorY || H;
    while (x < W + 10) {
      const bw = 26 + Math.floor(rand() * 40);
      const bh = 42 + Math.floor(rand() * Math.min(115, H * 0.42));
      out += `<rect x="${x}" y="${baseY - bh}" width="${bw}" height="${bh}" fill="${baseColor}" stroke="#121216" stroke-width="2.2"/>`;
      for (let wy = baseY - bh + 12; wy < baseY - 14; wy += 16) {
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

  function renderSettingBackdrop(setting, moodKey, W, H, seed, id) {
    const m = MOODS[moodKey] || MOODS.golden_hour;
    const rand = seededRand(seed);
    let bg = `
      <defs>
        <linearGradient id="${id}_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${m.top}"/><stop offset="56%" stop-color="${m.mid}"/><stop offset="100%" stop-color="${m.bot}"/>
        </linearGradient>
        <pattern id="${id}_ht" width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="1.5" fill="${m.dot}" opacity="0.14"/>
        </pattern>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#${id}_sky)"/>
      <rect width="${W}" height="${H}" fill="url(#${id}_ht)"/>
    `;
    const floor = Math.round(H * 0.8);

    switch (setting) {
      case 'rooftop_sunrise':
        bg += `<circle cx="${W * 0.5}" cy="${floor - 10}" r="${Math.min(W, H) * 0.25}" fill="${m.glow}" stroke="#121216" stroke-width="3"/>`;
        bg += drawSpeedLines(W, H, W * 0.5, floor - 10, 20, '#FFF', 0.14);
        bg += drawCitySkyline(W, H, seed, m.dark, m.glow, floor + 14);
        bg += `<rect x="0" y="${floor + 8}" width="${W}" height="${H - floor}" fill="#1E202B" stroke="#121216" stroke-width="3"/>`;
        break;
      case 'midnight_desk':
        bg += `<rect x="0" y="0" width="${W}" height="${H}" fill="#090D1A"/>`;
        for (let i = 0; i < 20; i++) bg += `<circle cx="${(rand() * W).toFixed(0)}" cy="${(rand() * H * 0.5).toFixed(0)}" r="${(1 + rand() * 1.6).toFixed(1)}" fill="#FFF" opacity="0.7"/>`;
        bg += `<circle cx="${W - 58}" cy="56" r="20" fill="#FFE066"/><circle cx="${W - 49}" cy="50" r="17" fill="#090D1A"/>`;
        bg += drawCitySkyline(W, H, seed + 5, '#12182B', '#FFE066', floor - 6);
        bg += `<rect x="0" y="${floor - 8}" width="${W}" height="${H - floor + 10}" fill="#1E2336" stroke="#121216" stroke-width="3"/>`;
        bg += `<rect x="${W - 140}" y="${floor - 68}" width="118" height="60" rx="6" fill="#0B132B" stroke="#121216" stroke-width="3"/>`;
        bg += `<rect x="${W - 126}" y="${floor - 54}" width="64" height="5" rx="2" fill="#4CC9F0"/><rect x="${W - 126}" y="${floor - 42}" width="88" height="5" rx="2" fill="#FFD166"/><rect x="${W - 126}" y="${floor - 30}" width="48" height="5" rx="2" fill="#FF6B6B"/>`;
        break;
      case 'neon_cyber_alley':
        bg += `<polygon points="0,0 ${W * 0.24},${H * 0.24} ${W * 0.24},${H * 0.82} 0,${H}" fill="#140D2A" stroke="#121216" stroke-width="3"/>`;
        bg += `<polygon points="${W},0 ${W * 0.76},${H * 0.24} ${W * 0.76},${H * 0.82} ${W},${H}" fill="#180F33" stroke="#121216" stroke-width="3"/>`;
        bg += `<rect x="${W * 0.24}" y="${H * 0.24}" width="${W * 0.52}" height="${H * 0.58}" fill="#090817" stroke="#121216" stroke-width="2"/>`;
        bg += `<rect x="14" y="${H * 0.34}" width="64" height="24" rx="4" fill="#FF006E" stroke="#121216" stroke-width="2.4"/>`;
        bg += `<rect x="${W - 82}" y="${H * 0.28}" width="66" height="24" rx="4" fill="#00F5D4" stroke="#121216" stroke-width="2.4"/>`;
        bg += `<polygon points="0,${H} ${W * 0.24},${H * 0.82} ${W * 0.76},${H * 0.82} ${W},${H}" fill="#1A1830" stroke="#121216" stroke-width="3"/>`;
        break;
      case 'blueprint_lab':
        bg += `<rect x="0" y="0" width="${W}" height="${H}" fill="#0B525B"/>`;
        for (let gx = 0; gx < W; gx += 26) bg += `<line x1="${gx}" y1="0" x2="${gx}" y2="${H}" stroke="#90E0EF" stroke-width="1" opacity="0.22"/>`;
        for (let gy = 0; gy < H; gy += 26) bg += `<line x1="0" y1="${gy}" x2="${W}" y2="${gy}" stroke="#90E0EF" stroke-width="1" opacity="0.22"/>`;
        bg += `<rect x="26" y="${H * 0.16}" width="${W - 52}" height="${H * 0.56}" fill="#06283D" stroke="#90E0EF" stroke-width="2.4"/>`;
        bg += `<circle cx="${W * 0.34}" cy="${H * 0.44}" r="36" fill="none" stroke="#4CC9F0" stroke-width="2.2" stroke-dasharray="6,4"/>`;
        bg += `<rect x="${W * 0.54}" y="${H * 0.28}" width="72" height="58" fill="none" stroke="#FFD166" stroke-width="2.2"/>`;
        break;
      case 'server_bunker':
        for (let rx = 14; rx < W - 40; rx += 74) {
          bg += `<rect x="${rx}" y="${H * 0.14}" width="56" height="${H * 0.7}" rx="3" fill="#1F2430" stroke="#121216" stroke-width="2.8"/>`;
          for (let ry = H * 0.2; ry < H * 0.74; ry += 20) {
            const led = rand() > 0.3 ? '#2EC4B6' : '#FF3366';
            bg += `<rect x="${rx + 8}" y="${ry}" width="40" height="9" fill="#0F111A"/><circle cx="${rx + 14}" cy="${ry + 4.5}" r="2.5" fill="${led}"/>`;
          }
        }
        bg += `<rect x="0" y="${H * 0.84}" width="${W}" height="${H * 0.16}" fill="#161922" stroke="#121216" stroke-width="3"/>`;
        break;
      case 'storm_cliff':
        bg += `<polyline points="${W * 0.62},0 ${W * 0.55},${H * 0.26} ${W * 0.64},${H * 0.3} ${W * 0.5},${H * 0.68}" fill="none" stroke="#FFF9DB" stroke-width="5"/>`;
        bg += `<polygon points="0,${H} 0,${H * 0.72} ${W * 0.34},${H * 0.68} ${W * 0.48},${H * 0.8} ${W},${H * 0.76} ${W},${H}" fill="#1E202C" stroke="#121216" stroke-width="3.5"/>`;
        break;
      case 'cosmic_space':
        bg += `<rect x="0" y="0" width="${W}" height="${H}" fill="#080B1A"/>`;
        for (let i = 0; i < 36; i++) bg += `<circle cx="${(rand() * W).toFixed(0)}" cy="${(rand() * H).toFixed(0)}" r="${(1 + rand() * 2.1).toFixed(1)}" fill="#FFF" opacity="${(0.35 + rand() * 0.6).toFixed(2)}"/>`;
        bg += `<circle cx="${W * 0.76}" cy="${H * 0.28}" r="38" fill="#FF6B6B" stroke="#121216" stroke-width="3"/><ellipse cx="${W * 0.76}" cy="${H * 0.28}" rx="64" ry="13" fill="none" stroke="#FFD166" stroke-width="4" transform="rotate(-14 ${W * 0.76} ${H * 0.28})"/>`;
        break;
      case 'pixel_arcade':
        bg += `<circle cx="${W * 0.5}" cy="${H * 0.62}" r="60" fill="#FFE066" stroke="#121216" stroke-width="3"/>`;
        bg += `<rect x="0" y="${H * 0.66}" width="${W}" height="${H * 0.34}" fill="#10002B"/>`;
        for (let gy = H * 0.68; gy < H; gy += 16) bg += `<line x1="0" y1="${gy}" x2="${W}" y2="${gy}" stroke="#FF006E" stroke-width="1.8"/>`;
        for (let gx = -W * 0.4; gx <= W * 1.4; gx += 46) bg += `<line x1="${W * 0.5}" y1="${H * 0.66}" x2="${gx}" y2="${H}" stroke="#00F5D4" stroke-width="1.5" opacity="0.7"/>`;
        break;
      case 'harbor_ocean':
        bg += `<circle cx="${W * 0.74}" cy="${H * 0.25}" r="34" fill="#FFF3B0" stroke="#121216" stroke-width="3"/>`;
        bg += `<path d="M0 ${H * 0.64} Q${W * 0.25} ${H * 0.57} ${W * 0.5} ${H * 0.64} T${W} ${H * 0.64} L${W} ${H} L0 ${H} Z" fill="#0096C7" stroke="#121216" stroke-width="3"/>`;
        bg += `<path d="M0 ${H * 0.78} Q${W * 0.3} ${H * 0.72} ${W * 0.6} ${H * 0.78} T${W} ${H * 0.78} L${W} ${H} L0 ${H} Z" fill="#023E8A" stroke="#121216" stroke-width="3"/>`;
        break;
      case 'forest_trail':
        for (let tx = 14; tx < W; tx += 62) {
          const th = 72 + Math.floor(rand() * 52);
          bg += `<polygon points="${tx},${H * 0.8} ${tx + 28},${H * 0.8 - th} ${tx + 56},${H * 0.8}" fill="${rand() > 0.5 ? '#1B4332' : '#2D6A4F'}" stroke="#121216" stroke-width="2.6"/>`;
        }
        bg += `<rect x="0" y="${H * 0.8}" width="${W}" height="${H * 0.2}" fill="#40916C" stroke="#121216" stroke-width="3"/>`;
        break;
      case 'volcano_forge':
        bg += `<polygon points="0,${H * 0.8} ${W * 0.26},${H * 0.32} ${W * 0.56},${H * 0.8}" fill="#2A1205" stroke="#121216" stroke-width="3"/>`;
        bg += `<polygon points="${W * 0.44},${H * 0.8} ${W * 0.76},${H * 0.26} ${W},${H * 0.8}" fill="#3C1E0A" stroke="#121216" stroke-width="3"/>`;
        bg += `<rect x="0" y="${H * 0.8}" width="${W}" height="${H * 0.2}" fill="#FF4800" stroke="#121216" stroke-width="3"/>`;
        break;
      case 'city_highway':
        bg += drawCitySkyline(W, H, seed + 19, m.dark, '#FFD166', H * 0.7);
        bg += `<polygon points="${W * 0.32},${H * 0.7} ${W * 0.68},${H * 0.7} ${W},${H} 0,${H}" fill="#2B2D42" stroke="#121216" stroke-width="3"/>`;
        bg += `<line x1="${W * 0.5}" y1="${H * 0.72}" x2="${W * 0.5}" y2="${H}" stroke="#FFD166" stroke-width="4" stroke-dasharray="14,12"/>`;
        break;
      case 'launch_pad':
        bg += drawSpeedLines(W, H, W * 0.5, H * 0.45, 22, '#FFF', 0.16);
        bg += `<rect x="${W * 0.45}" y="${H * 0.14}" width="16" height="${H * 0.68}" fill="#495057" stroke="#121216" stroke-width="2.8"/>`;
        bg += `<rect x="0" y="${H * 0.82}" width="${W}" height="${H * 0.18}" fill="#212529" stroke="#121216" stroke-width="3"/>`;
        break;
      case 'time_vortex':
        for (let r = Math.min(W, H) * 0.55; r > 22; r -= 26) {
          bg += `<circle cx="${W * 0.5}" cy="${H * 0.54}" r="${r.toFixed(0)}" fill="none" stroke="${r % 52 === 0 ? '#FFE066' : '#FFF'}" stroke-width="3" stroke-dasharray="16,10" opacity="0.5"/>`;
        }
        break;
      case 'shattered_void':
        bg += `<rect x="0" y="0" width="${W}" height="${H}" fill="#14141F"/>`;
        for (let i = 0; i < 10; i++) {
          const sx = rand() * W, sy = rand() * H;
          bg += `<polygon points="${sx},${sy} ${sx + 26},${sy + 10} ${sx + 10},${sy + 30}" fill="${i % 2 === 0 ? '#E63946' : '#4CC9F0'}" stroke="#121216" stroke-width="2" opacity="0.58"/>`;
        }
        break;
      default: // command_bridge
        bg += `<rect x="14" y="16" width="${W - 28}" height="${H * 0.54}" rx="8" fill="#0B132B" stroke="#121216" stroke-width="3"/>`;
        bg += `<polyline points="34,${H * 0.48} ${W * 0.3},${H * 0.38} ${W * 0.55},${H * 0.44} ${W * 0.8},${H * 0.24} ${W - 32},${H * 0.3}" fill="none" stroke="#2EC4B6" stroke-width="4"/>`;
        bg += `<rect x="0" y="${H * 0.76}" width="${W}" height="${H * 0.24}" fill="#1C2541" stroke="#121216" stroke-width="3"/>`;
        break;
    }
    return bg;
  }

  // =========================================================================
  // MODULAR PROCEDURAL CHARACTER COMPOSER (Renders ANY Repo-Invented Character!)
  // =========================================================================
  function drawFace(cx, cy, emotion, ink = '#121216', eyeColor = '#121216', isScreen = false) {
    if (isScreen) {
      const c = emotion === 'panicked' || emotion === 'shocked' ? '#FF4D6D' : emotion === 'fierce' ? '#FFD166' : '#4CC9F0';
      if (emotion === 'shocked' || emotion === 'panicked') {
        return `<circle cx="${cx - 14}" cy="${cy}" r="6" fill="none" stroke="${c}" stroke-width="3.2"/><circle cx="${cx + 14}" cy="${cy}" r="6" fill="none" stroke="${c}" stroke-width="3.2"/><ellipse cx="${cx}" cy="${cy + 12}" rx="6" ry="5" fill="${c}"/>`;
      }
      if (emotion === 'deadpan' || emotion === 'tired') {
        return `<line x1="${cx - 20}" y1="${cy}" x2="${cx - 8}" y2="${cy}" stroke="${c}" stroke-width="3.8"/><line x1="${cx + 8}" y1="${cy}" x2="${cx + 20}" y2="${cy}" stroke="${c}" stroke-width="3.8"/><line x1="${cx - 8}" y1="${cy + 12}" x2="${cx + 8}" y2="${cy + 12}" stroke="${c}" stroke-width="3"/>`;
      }
      if (emotion === 'fierce') {
        return `<line x1="${cx - 22}" y1="${cy - 5}" x2="${cx - 7}" y2="${cy + 2}" stroke="${c}" stroke-width="4"/><line x1="${cx + 22}" y1="${cy - 5}" x2="${cx + 7}" y2="${cy + 2}" stroke="${c}" stroke-width="4"/><path d="M${cx - 10} ${cy + 13} Q${cx} ${cy + 8} ${cx + 10} ${cy + 13}" fill="none" stroke="${c}" stroke-width="3"/>`;
      }
      return `<path d="M${cx - 20} ${cy + 2} Q${cx - 14} ${cy - 7} ${cx - 8} ${cy + 2}" fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round"/><path d="M${cx + 8} ${cy + 2} Q${cx + 14} ${cy - 7} ${cx + 20} ${cy + 2}" fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round"/><path d="M${cx - 9} ${cy + 10} Q${cx} ${cy + 16} ${cx + 9} ${cy + 10}" fill="none" stroke="${c}" stroke-width="3"/>`;
    }

    if (emotion === 'shocked' || emotion === 'panicked') {
      return `
        <circle cx="${cx - 13}" cy="${cy}" r="6.5" fill="#FFF" stroke="${ink}" stroke-width="2.6"/><circle cx="${cx - 13}" cy="${cy}" r="2.2" fill="${eyeColor}"/>
        <circle cx="${cx + 13}" cy="${cy}" r="6.5" fill="#FFF" stroke="${ink}" stroke-width="2.6"/><circle cx="${cx + 13}" cy="${cy}" r="2.2" fill="${eyeColor}"/>
        <ellipse cx="${cx}" cy="${cy + 15}" rx="6.5" ry="7.5" fill="${ink}"/>
        <path d="M${cx + 34} ${cy - 18} Q${cx + 42} ${cy - 6} ${cx + 34} ${cy} Q${cx + 26} ${cy - 6} ${cx + 34} ${cy - 18} Z" fill="#4CC9F0" stroke="${ink}" stroke-width="2"/>
      `;
    }
    if (emotion === 'fierce') {
      return `
        <ellipse cx="${cx - 13}" cy="${cy}" rx="4.5" ry="5" fill="${eyeColor}"/><ellipse cx="${cx + 13}" cy="${cy}" rx="4.5" ry="5" fill="${eyeColor}"/>
        <line x1="${cx - 22}" y1="${cy - 9}" x2="${cx - 4}" y2="${cy - 3}" stroke="${ink}" stroke-width="3.8"/>
        <line x1="${cx + 22}" y1="${cy - 9}" x2="${cx + 4}" y2="${cy - 3}" stroke="${ink}" stroke-width="3.8"/>
        <path d="M${cx - 11} ${cy + 15} Q${cx} ${cy + 9} ${cx + 11} ${cy + 15}" fill="none" stroke="${ink}" stroke-width="3.2"/>
      `;
    }
    if (emotion === 'deadpan' || emotion === 'tired') {
      return `
        <rect x="${cx - 20}" y="${cy - 2}" width="13" height="4.5" rx="2" fill="${ink}"/>
        <rect x="${cx + 7}" y="${cy - 2}" width="13" height="4.5" rx="2" fill="${ink}"/>
        <line x1="${cx - 10}" y1="${cy + 15}" x2="${cx + 10}" y2="${cy + 15}" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>
      `;
    }
    if (emotion === 'smug') {
      return `
        <ellipse cx="${cx - 13}" cy="${cy}" rx="4.5" ry="5" fill="${eyeColor}"/><ellipse cx="${cx + 13}" cy="${cy}" rx="4.5" ry="5" fill="${eyeColor}"/>
        <line x1="${cx - 20}" y1="${cy - 9}" x2="${cx - 6}" y2="${cy - 6}" stroke="${ink}" stroke-width="3.2"/>
        <path d="M${cx + 5} ${cy - 8} Q${cx + 13} ${cy - 13} ${cx + 21} ${cy - 8}" fill="none" stroke="${ink}" stroke-width="3.2"/>
        <path d="M${cx - 9} ${cy + 14} Q${cx + 4} ${cy + 19} ${cx + 14} ${cy + 10}" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
      `;
    }
    return `
      <ellipse cx="${cx - 13}" cy="${cy}" rx="4.5" ry="5.5" fill="${eyeColor}"/><ellipse cx="${cx + 13}" cy="${cy}" rx="4.5" ry="5.5" fill="${eyeColor}"/>
      <circle cx="${cx - 11.5}" cy="${cy - 2}" r="1.7" fill="#FFF"/><circle cx="${cx + 14.5}" cy="${cy - 2}" r="1.7" fill="#FFF"/>
      <path d="M${cx - 12} ${cy + 13} Q${cx} ${cy + 22} ${cx + 13} ${cy + 12}" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
    `;
  }

  function drawHeadgear(gear, ink = '#121216', accent = '#FFD166') {
    switch (gear) {
      case 'glasses':
        return `<rect x="65" y="54" width="21" height="15" rx="4" fill="#FFF" fill-opacity="0.28" stroke="${ink}" stroke-width="3"/><rect x="94" y="54" width="21" height="15" rx="4" fill="#FFF" fill-opacity="0.28" stroke="${ink}" stroke-width="3"/><line x1="86" y1="61" x2="94" y2="61" stroke="${ink}" stroke-width="3"/>`;
      case 'crown':
        return `<polygon points="62,38 66,14 80,28 90,10 100,28 114,14 118,38" fill="#FFD166" stroke="${ink}" stroke-width="3.2"/>`;
      case 'wizard_hat':
        return `<ellipse cx="90" cy="36" rx="42" ry="9" fill="#5A189A" stroke="${ink}" stroke-width="3.2"/><polygon points="60,35 90,2 120,35" fill="#7B2CBF" stroke="${ink}" stroke-width="3.2"/><circle cx="90" cy="21" r="4.5" fill="#FFD166"/>`;
      case 'detective_fedora':
        return `<ellipse cx="90" cy="38" rx="44" ry="8" fill="#6C757D" stroke="${ink}" stroke-width="3.2"/><path d="M62 36 L68 16 Q90 22 112 16 L118 36 Z" fill="#495057" stroke="${ink}" stroke-width="3.2"/><rect x="64" y="29" width="52" height="6" fill="#E63946"/>`;
      case 'hard_hat':
        return `<path d="M56 38 C56 14 124 14 124 38 Z" fill="#FFB703" stroke="${ink}" stroke-width="3.2"/><rect x="50" y="34" width="80" height="7" rx="3" fill="#FB8500" stroke="${ink}" stroke-width="2.8"/>`;
      case 'antenna':
        return `<line x1="90" y1="34" x2="90" y2="12" stroke="${ink}" stroke-width="4"/><circle cx="90" cy="10" r="7" fill="${accent}" stroke="${ink}" stroke-width="3"/>`;
      case 'headphones':
        return `<path d="M54 60 C54 24 126 24 126 60" fill="none" stroke="${ink}" stroke-width="6"/><rect x="46" y="52" width="12" height="22" rx="5" fill="${accent}" stroke="${ink}" stroke-width="2.8"/><rect x="122" y="52" width="12" height="22" rx="5" fill="${accent}" stroke="${ink}" stroke-width="2.8"/>`;
      case 'horns':
        return `<polygon points="60,40 44,14 72,30" fill="#E63946" stroke="${ink}" stroke-width="3"/><polygon points="120,40 136,14 108,30" fill="#E63946" stroke="${ink}" stroke-width="3"/>`;
      case 'halo':
        return `<ellipse cx="90" cy="16" rx="28" ry="7" fill="none" stroke="#FFD166" stroke-width="5"/><ellipse cx="90" cy="16" rx="28" ry="7" fill="none" stroke="${ink}" stroke-width="1.5"/>`;
      case 'chef_toque':
        return `<rect x="64" y="24" width="52" height="14" fill="#FFF" stroke="${ink}" stroke-width="3"/><circle cx="72" cy="18" r="12" fill="#FFF" stroke="${ink}" stroke-width="3"/><circle cx="90" cy="14" r="14" fill="#FFF" stroke="${ink}" stroke-width="3"/><circle cx="108" cy="18" r="12" fill="#FFF" stroke="${ink}" stroke-width="3"/>`;
      case 'beanie':
        return `<path d="M58 42 C58 18 122 18 122 42 Z" fill="#E63946" stroke="${ink}" stroke-width="3.2"/><rect x="55" y="38" width="70" height="8" rx="4" fill="#FFF" stroke="${ink}" stroke-width="2.8"/><circle cx="90" cy="16" r="7" fill="#FFF" stroke="${ink}" stroke-width="2.8"/>`;
      default:
        return '';
    }
  }

  function drawProp(prop, ink = '#121216') {
    switch (prop) {
      case 'coffee':
        return `<g transform="translate(132, 92)"><rect x="0" y="10" width="22" height="24" rx="4" fill="#FFF" stroke="${ink}" stroke-width="2.8"/><path d="M22 15 C30 15 30 27 22 27" fill="none" stroke="${ink}" stroke-width="2.8"/><path d="M6 6 Q9 0 6 -4 M15 6 Q18 0 15 -4" fill="none" stroke="#FFF" stroke-width="2.4"/></g>`;
      case 'wrench':
        return `<g transform="translate(132, 82) rotate(18)"><rect x="8" y="14" width="8" height="32" rx="3" fill="#CBD5E1" stroke="${ink}" stroke-width="2.6"/><circle cx="12" cy="12" r="10" fill="#94A3B8" stroke="${ink}" stroke-width="2.6"/><rect x="8" y="2" width="8" height="10" fill="#1E293B"/></g>`;
      case 'fire':
        return `<g transform="translate(130, 74)"><path d="M16 40 C2 32 4 12 16 2 C18 14 26 10 26 22 C34 14 36 34 16 40 Z" fill="#FF4800" stroke="${ink}" stroke-width="2.6"/><path d="M16 36 C10 30 12 20 18 14 C22 22 24 30 16 36 Z" fill="#FFD166"/></g>`;
      case 'warning_sign':
        return `<g transform="translate(128, 78)"><polygon points="18,0 36,32 0,32" fill="#FFD166" stroke="${ink}" stroke-width="3"/><text x="18" y="26" text-anchor="middle" font-family="sans-serif" font-size="18" font-weight="900" fill="#121216">!</text></g>`;
      case 'lightning':
        return `<polygon points="146,72 132,98 144,98 136,124 160,92 146,92" fill="#FFD166" stroke="${ink}" stroke-width="2.8"/>`;
      case 'magnifying_glass':
        return `<g transform="translate(128, 78)"><circle cx="14" cy="14" r="13" fill="#CAF0F8" fill-opacity="0.7" stroke="${ink}" stroke-width="3.2"/><line x1="23" y1="23" x2="36" y2="36" stroke="${ink}" stroke-width="5.5" stroke-linecap="round"/></g>`;
      case 'megaphone':
        return `<g transform="translate(128, 84)"><polygon points="4,14 34,2 34,28 4,18" fill="#E63946" stroke="${ink}" stroke-width="2.8"/><rect x="8" y="18" width="7" height="14" fill="#1E293B" stroke="${ink}" stroke-width="2.4"/></g>`;
      case 'money_bag':
        return `<g transform="translate(130, 82)"><path d="M8 14 C0 24 0 40 16 40 C32 40 32 24 24 14 Z" fill="#2EC4B6" stroke="${ink}" stroke-width="2.8"/><polygon points="10,4 22,4 18,14 14,14" fill="#2EC4B6" stroke="${ink}" stroke-width="2.6"/><text x="16" y="33" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="900" fill="#FFF">$</text></g>`;
      case 'clipboard':
        return `<g transform="translate(130, 82)"><rect x="2" y="6" width="26" height="34" rx="3" fill="#D4A373" stroke="${ink}" stroke-width="2.6"/><rect x="6" y="11" width="18" height="24" fill="#FFF"/><rect x="9" y="2" width="12" height="7" rx="2" fill="#64748B" stroke="${ink}" stroke-width="2"/><line x1="9" y1="18" x2="21" y2="18" stroke="#E63946" stroke-width="2.4"/><line x1="9" y1="25" x2="21" y2="25" stroke="#2EC4B6" stroke-width="2.4"/></g>`;
      case 'clock':
        return `<g transform="translate(130, 82)"><circle cx="16" cy="18" r="15" fill="#FFF" stroke="#E63946" stroke-width="3.2"/><line x1="16" y1="18" x2="16" y2="9" stroke="${ink}" stroke-width="2.8"/><line x1="16" y1="18" x2="23" y2="18" stroke="${ink}" stroke-width="2.8"/></g>`;
      case 'whistle':
        return `<g transform="translate(130, 92)"><path d="M4 10 L26 6 L26 16 C26 24 14 26 8 20 C2 16 2 10 4 10 Z" fill="#CBD5E1" stroke="${ink}" stroke-width="2.6"/></g>`;
      default:
        return '';
    }
  }

  // Forward-reading dynamic badge (never mirrored even when actor is flipped!)
  function drawBadgeText(cx, cy, text, bgColor, textColor, isFlipped) {
    if (!text) return '';
    const clean = String(text).toUpperCase().slice(0, 7);
    const w = Math.max(36, clean.length * 8.2 + 12);
    const flipFix = isFlipped ? `transform="translate(${cx * 2}, 0) scale(-1, 1)"` : '';
    return `
      <g ${flipFix}>
        <rect x="${cx - w / 2}" y="${cy - 10}" width="${w}" height="19" rx="4" fill="${bgColor}" stroke="#121216" stroke-width="2.2"/>
        <text x="${cx}" y="${cy + 3.5}" text-anchor="middle" font-family="monospace" font-size="10.5" font-weight="900" fill="${textColor}">${esc(clean)}</text>
      </g>
    `;
  }

  // Normalize any character spec or string fallback into a rich composable spec
  function normalizeCharSpec(specOrType, fallbackName = 'Hero') {
    if (specOrType && typeof specOrType === 'object' && specOrType.silhouette) return specOrType;
    const key = String(specOrType || 'hoodie_dev').toLowerCase();
    const map = {
      builder:        { silhouette: 'hoodie_dev', headgear: 'none', prop: 'none', color: '#2563EB', accent: '#F97316', skin: '#E0AC69', badge: '' },
      ai_bot:         { silhouette: 'floating_bot', headgear: 'antenna', prop: 'none', color: '#F8FAFC', accent: '#4CC9F0', badge: 'AI' },
      coauthor:       { silhouette: 'hoodie_dev', headgear: 'headphones', prop: 'coffee', color: '#10B981', accent: '#FFD166', skin: '#FFDFC4', badge: '' },
      duck:           { silhouette: 'orb_brain', headgear: 'crown', prop: 'none', color: '#FFD166', accent: '#FF6B35', badge: 'DUCK' },
      bug_gremlin:    { silhouette: 'spiky_gremlin', headgear: 'horns', prop: 'lightning', color: '#23253A', accent: '#FF3366', badge: 'BUG' },
      server_box:     { silhouette: 'cube_machine', headgear: 'none', prop: 'fire', color: '#334155', accent: '#E63946', badge: '500' },
      gpu_fan:        { silhouette: 'cube_machine', headgear: 'none', prop: 'fire', color: '#1E293B', accent: '#FF6B35', badge: '99°C' },
      test_inspector: { silhouette: 'shield_knight', headgear: 'detective_fedora', prop: 'clipboard', color: '#475569', accent: '#2EC4B6', badge: 'TEST' },
      branch_ghost:   { silhouette: 'ghost_wisp', headgear: 'none', prop: 'none', color: '#E0FBFC', accent: '#4CC9F0', badge: 'OLD' },
      coffee_goblin:  { silhouette: 'cube_machine', headgear: 'none', prop: 'coffee', color: '#7F4F24', accent: '#FFD166', badge: '3AM' },
      clock_boss:     { silhouette: 'coin_vault', headgear: 'crown', prop: 'clock', color: '#E63946', accent: '#FFD166', badge: 'DUE' },
      merge_hydra:    { silhouette: 'hydra_beast', headgear: 'none', prop: 'warning_sign', color: '#7209B7', accent: '#FF006E', badge: 'GIT' },
      rogue_vehicle:  { silhouette: 'vehicle_box', headgear: 'none', prop: 'warning_sign', color: '#FFB703', accent: '#E63946', badge: 'BUS' },
      villager_user:  { silhouette: 'hoodie_dev', headgear: 'beanie', prop: 'none', color: '#F97316', accent: '#2EC4B6', skin: '#FFDFC4', badge: '' },
    };
    if (map[key]) return { name: fallbackName, ...map[key] };
    const h = hashPath(key + fallbackName);
    const pals = ['#2563EB', '#E63946', '#7209B7', '#0081A7', '#2A9D8F', '#F4A261', '#E76F51', '#3A86FF'];
    return {
      name: fallbackName,
      silhouette: ENGINE_CATALOG.silhouettes[h % ENGINE_CATALOG.silhouettes.length],
      headgear: ENGINE_CATALOG.headgear[(h >>> 4) % ENGINE_CATALOG.headgear.length],
      prop: ENGINE_CATALOG.props[(h >>> 8) % ENGINE_CATALOG.props.length],
      color: pals[(h >>> 12) % pals.length],
      accent: pals[(h >>> 16) % pals.length],
      skin: '#E0AC69',
      badge: fallbackName.slice(0, 4).toUpperCase(),
    };
  }

  function drawCustomActor(specInput, { x = 0, y = 0, scale = 1, flip = false, emotion = 'confident', silhouette = false } = {}) {
    const spec = normalizeCharSpec(specInput);
    const ink = '#121216';
    const mainC = spec.color || '#2563EB';
    const accC = spec.accent || '#FFD166';
    const skin = spec.skin || '#E0AC69';
    const s = spec.silhouette || 'hoodie_dev';
    let inner = '';

    const armsHuman = (armColor) => (emotion === 'shocked' || emotion === 'panicked'
      ? `<path d="M54 104 L30 82 L38 62 M126 104 L150 82 L142 62" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/><path d="M54 104 L30 82 L38 62 M126 104 L150 82 L142 62" fill="none" stroke="${armColor}" stroke-width="7.5" stroke-linecap="round"/>`
      : emotion === 'celebrating'
      ? `<path d="M54 102 L32 64 L44 50 M126 102 L148 64 L136 50" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/><path d="M54 102 L32 64 L44 50 M126 102 L148 64 L136 50" fill="none" stroke="${armColor}" stroke-width="7.5" stroke-linecap="round"/>`
      : `<path d="M54 102 L38 124 L54 136 M126 102 L148 94 L158 88" fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round"/><path d="M54 102 L38 124 L54 136 M126 102 L148 94 L158 88" fill="none" stroke="${armColor}" stroke-width="7.5" stroke-linecap="round"/>`);

    switch (s) {
      case 'suit_exec':
      case 'lab_coat':
      case 'detective_trench':
      case 'hoodie_dev': {
        const coatC = s === 'lab_coat' ? '#F8FAFC' : s === 'detective_trench' ? '#C2A378' : mainC;
        const neckDetail = s === 'suit_exec'
          ? `<polygon points="78,94 90,118 102,94" fill="#FFF" stroke="${ink}" stroke-width="2.4"/><polygon points="86,98 94,98 92,134 88,134" fill="${accC}" stroke="${ink}" stroke-width="2"/>`
          : s === 'lab_coat'
          ? `<line x1="90" y1="94" x2="90" y2="152" stroke="${ink}" stroke-width="2.8"/><rect x="100" y="114" width="16" height="14" fill="${accC}" stroke="${ink}" stroke-width="2"/>`
          : s === 'detective_trench'
          ? `<polygon points="64,90 88,112 72,116" fill="#A68A64" stroke="${ink}" stroke-width="2.4"/><polygon points="116,90 92,112 108,116" fill="#A68A64" stroke="${ink}" stroke-width="2.4"/><rect x="58" y="132" width="64" height="8" fill="#5C4033" stroke="${ink}" stroke-width="2"/>`
          : `<path d="M68 94 Q90 108 112 94" fill="none" stroke="${ink}" stroke-width="5"/><rect x="61" y="92" width="11" height="17" rx="5" fill="${accC}" stroke="${ink}" stroke-width="2.6"/><rect x="108" y="92" width="11" height="17" rx="5" fill="${accC}" stroke="${ink}" stroke-width="2.6"/>`;
        inner = `
          <ellipse cx="90" cy="196" rx="44" ry="8" fill="#121216" opacity="0.25"/>
          <path d="M66 146 L58 190 L78 190 L86 154 Z" fill="#1E293B" stroke="${ink}" stroke-width="3.5"/>
          <path d="M114 146 L122 190 L102 190 L94 154 Z" fill="#334155" stroke="${ink}" stroke-width="3.5"/>
          <path d="M52 96 C52 88 128 88 128 96 L122 154 L58 154 Z" fill="${coatC}" stroke="${ink}" stroke-width="3.8"/>
          ${neckDetail}
          ${armsHuman(coatC)}
          <rect x="81" y="84" width="18" height="12" fill="${skin}" stroke="${ink}" stroke-width="3"/>
          <path d="M58 56 C58 30 122 30 122 56 L119 74 C117 85 104 92 90 92 C76 92 63 85 61 74 Z" fill="${skin}" stroke="${ink}" stroke-width="3.8"/>
          <path d="M55 54 C52 26 78 18 96 22 C114 20 128 32 125 54 L116 42 L104 48 L92 36 L78 46 L68 38 Z" fill="#18181B" stroke="${ink}" stroke-width="3"/>
          ${drawFace(90, 63, emotion, ink)}
          ${spec.badge ? drawBadgeText(90, 132, spec.badge, '#121216', '#FFE066', flip) : ''}
        `;
        break;
      }
      case 'floating_bot':
        inner = `
          <ellipse cx="90" cy="194" rx="34" ry="7" fill="${accC}" opacity="0.34"/>
          <polygon points="72,158 90,186 108,158" fill="${accC}" stroke="${ink}" stroke-width="3.2"/>
          <rect x="54" y="106" width="72" height="52" rx="16" fill="${mainC}" stroke="${ink}" stroke-width="3.8"/>
          <circle cx="38" cy="128" r="10" fill="${accC}" stroke="${ink}" stroke-width="3.2"/>
          <circle cx="142" cy="128" r="10" fill="${accC}" stroke="${ink}" stroke-width="3.2"/>
          <rect x="40" y="38" width="100" height="68" rx="22" fill="${mainC}" stroke="${ink}" stroke-width="4.2"/>
          <rect x="52" y="49" width="76" height="46" rx="12" fill="#0F172A" stroke="${ink}" stroke-width="3"/>
          ${drawFace(90, 70, emotion, ink, accC, true)}
          ${spec.badge ? drawBadgeText(90, 134, spec.badge, accC, '#121216', flip) : ''}
        `;
        break;
      case 'cube_machine':
        inner = `
          <ellipse cx="90" cy="195" rx="48" ry="8" fill="#121216" opacity="0.28"/>
          <rect x="64" y="158" width="16" height="32" rx="4" fill="#1E293B" stroke="${ink}" stroke-width="3.4"/>
          <rect x="100" y="158" width="16" height="32" rx="4" fill="#1E293B" stroke="${ink}" stroke-width="3.4"/>
          <rect x="38" y="48" width="104" height="114" rx="14" fill="${mainC}" stroke="${ink}" stroke-width="4"/>
          <rect x="50" y="60" width="80" height="52" rx="8" fill="#0F172A" stroke="${ink}" stroke-width="3"/>
          ${drawFace(90, 84, emotion, ink, accC, true)}
          <circle cx="62" cy="134" r="6" fill="#2EC4B6" stroke="${ink}" stroke-width="2.4"/>
          <circle cx="80" cy="134" r="6" fill="${accC}" stroke="${ink}" stroke-width="2.4"/>
          ${spec.badge ? drawBadgeText(114, 134, spec.badge, accC, '#FFF', flip) : ''}
        `;
        break;
      case 'spiky_gremlin':
        inner = `
          <ellipse cx="90" cy="195" rx="44" ry="8" fill="#121216" opacity="0.32"/>
          <polygon points="36,120 20,86 52,82 40,42 74,56 90,26 106,56 140,42 128,82 160,86 144,120 132,168 90,152 48,168" fill="${mainC}" stroke="${ink}" stroke-width="4.2" stroke-linejoin="round"/>
          ${drawFace(90, 96, emotion, '#FFF', accC, false)}
          <polygon points="62,126 70,136 78,126 86,136 94,126 102,136 110,126 118,136 118,122 62,122" fill="#FFF" stroke="${ink}" stroke-width="2"/>
          ${spec.badge ? drawBadgeText(90, 154, spec.badge, accC, '#FFF', flip) : ''}
        `;
        break;
      case 'ghost_wisp':
        inner = `
          <ellipse cx="90" cy="196" rx="34" ry="6" fill="${accC}" opacity="0.28"/>
          <path d="M46 168 L46 82 C46 36 134 36 134 82 L134 168 L116 154 L98 170 L82 154 L64 170 Z" fill="${mainC}" stroke="${ink}" stroke-width="3.8"/>
          ${drawFace(90, 88, emotion, ink, '#121216', false)}
          ${spec.badge ? drawBadgeText(90, 134, spec.badge, '#121216', '#4CC9F0', flip) : ''}
        `;
        break;
      case 'orb_brain':
        inner = `
          <ellipse cx="90" cy="194" rx="36" ry="7" fill="${accC}" opacity="0.3"/>
          <ellipse cx="90" cy="108" rx="68" ry="20" fill="none" stroke="${accC}" stroke-width="4.5" transform="rotate(-18 90 108)"/>
          <circle cx="90" cy="108" r="52" fill="${mainC}" stroke="${ink}" stroke-width="4.2"/>
          ${drawFace(90, 102, emotion, ink)}
          ${spec.badge ? drawBadgeText(90, 146, spec.badge, '#121216', '#FFE066', flip) : ''}
        `;
        break;
      case 'shield_knight':
        inner = `
          <ellipse cx="90" cy="196" rx="44" ry="8" fill="#121216" opacity="0.26"/>
          <path d="M44 50 L90 34 L136 50 L132 126 C130 160 90 184 90 184 C90 184 50 160 48 126 Z" fill="${mainC}" stroke="${ink}" stroke-width="4.2"/>
          <rect x="58" y="66" width="64" height="34" rx="8" fill="#0F172A" stroke="${ink}" stroke-width="3"/>
          ${drawFace(90, 82, emotion, ink, accC, true)}
          ${spec.badge ? drawBadgeText(90, 132, spec.badge, accC, '#121216', flip) : ''}
        `;
        break;
      case 'document_scroll':
        inner = `
          <ellipse cx="90" cy="195" rx="42" ry="7" fill="#121216" opacity="0.25"/>
          <rect x="48" y="42" width="84" height="132" rx="8" fill="#FFFDF5" stroke="${ink}" stroke-width="4"/>
          <rect x="42" y="34" width="96" height="18" rx="9" fill="${mainC}" stroke="${ink}" stroke-width="3.6"/>
          <rect x="42" y="164" width="96" height="18" rx="9" fill="${mainC}" stroke="${ink}" stroke-width="3.6"/>
          ${drawFace(90, 86, emotion, ink)}
          <line x1="62" y1="120" x2="118" y2="120" stroke="#94A3B8" stroke-width="4" stroke-linecap="round"/>
          ${spec.badge ? drawBadgeText(90, 142, spec.badge, accC, '#121216', flip) : ''}
        `;
        break;
      case 'coin_vault':
        inner = `
          <ellipse cx="90" cy="195" rx="48" ry="8" fill="#121216" opacity="0.28"/>
          <rect x="40" y="50" width="100" height="122" rx="14" fill="${mainC}" stroke="${ink}" stroke-width="4.2"/>
          <rect x="50" y="60" width="80" height="102" rx="8" fill="#E2E8F0" stroke="${ink}" stroke-width="3"/>
          <circle cx="90" cy="128" r="22" fill="${accC}" stroke="${ink}" stroke-width="3.2"/>
          <line x1="90" y1="112" x2="90" y2="144" stroke="${ink}" stroke-width="3.2"/><line x1="74" y1="128" x2="106" y2="128" stroke="${ink}" stroke-width="3.2"/>
          ${drawFace(90, 82, emotion, ink)}
          ${spec.badge ? drawBadgeText(90, 160, spec.badge, '#121216', '#FFE066', flip) : ''}
        `;
        break;
      case 'vehicle_box':
        inner = `
          <ellipse cx="90" cy="188" rx="68" ry="9" fill="#121216" opacity="0.28"/>
          <rect x="20" y="72" width="140" height="84" rx="14" fill="${mainC}" stroke="${ink}" stroke-width="4.2"/>
          <rect x="20" y="118" width="140" height="16" fill="${accC}" stroke="${ink}" stroke-width="2.6"/>
          <rect x="30" y="84" width="46" height="28" rx="5" fill="#CAF0F8" stroke="${ink}" stroke-width="3"/>
          <rect x="86" y="84" width="28" height="28" rx="4" fill="#90E0EF" stroke="${ink}" stroke-width="3"/>
          <rect x="120" y="84" width="30" height="28" rx="4" fill="#90E0EF" stroke="${ink}" stroke-width="3"/>
          <circle cx="44" cy="98" r="8" fill="#FFF" stroke="${ink}" stroke-width="2.6"/><circle cx="44" cy="98" r="3.2" fill="${ink}"/>
          <circle cx="63" cy="98" r="8" fill="#FFF" stroke="${ink}" stroke-width="2.6"/><circle cx="63" cy="98" r="3.2" fill="${ink}"/>
          <circle cx="52" cy="160" r="16" fill="#1E293B" stroke="${ink}" stroke-width="4"/><circle cx="52" cy="160" r="6" fill="#CBD5E1"/>
          <circle cx="130" cy="160" r="16" fill="#1E293B" stroke="${ink}" stroke-width="4"/><circle cx="130" cy="160" r="6" fill="#CBD5E1"/>
          ${spec.badge ? drawBadgeText(118, 126, spec.badge, '#121216', '#FFE066', flip) : ''}
        `;
        break;
      case 'hydra_beast':
        inner = `
          <ellipse cx="90" cy="195" rx="52" ry="8" fill="#121216" opacity="0.3"/>
          <path d="M52 178 C52 126 128 126 128 178 Z" fill="${mainC}" stroke="${ink}" stroke-width="4"/>
          <path d="M74 136 Q48 106 42 74 M90 132 L90 66 M106 136 Q132 106 138 74" fill="none" stroke="${mainC}" stroke-width="16" stroke-linecap="round"/>
          <circle cx="42" cy="68" r="20" fill="${mainC}" stroke="${ink}" stroke-width="3.6"/>
          <circle cx="90" cy="58" r="22" fill="${accC}" stroke="${ink}" stroke-width="3.6"/>
          <circle cx="138" cy="68" r="20" fill="${mainC}" stroke="${ink}" stroke-width="3.6"/>
          <circle cx="38" cy="66" r="4" fill="#FFF"/><circle cx="48" cy="66" r="4" fill="#FFF"/>
          <circle cx="84" cy="56" r="4.5" fill="#FFF"/><circle cx="96" cy="56" r="4.5" fill="#FFF"/>
          <circle cx="132" cy="66" r="4" fill="#FFF"/><circle cx="142" cy="66" r="4" fill="#FFF"/>
          ${spec.badge ? drawBadgeText(90, 154, spec.badge, '#121216', '#FFE066', flip) : ''}
        `;
        break;
    }

    const gearSvg = drawHeadgear(spec.headgear, ink, accC);
    const propSvg = drawProp(spec.prop, ink);
    const filterAttr = silhouette ? 'filter="brightness(0)"' : '';
    const tr = flip ? `translate(${x + 180 * scale}, ${y}) scale(${-scale}, ${scale})` : `translate(${x}, ${y}) scale(${scale})`;
    return `<g transform="${tr}" ${filterAttr}>${inner}${gearSvg}${propSvg}</g>`;
  }

  // =========================================================================
  // COMIC LETTERING HELPERS (Speech Bubbles, Narrator Boxes, In-Panel Captions, SFX)
  // =========================================================================
  function drawNameplate(cx, y, name, bg = '#121216', fg = '#FFE066') {
    const clean = String(name || '').toUpperCase().slice(0, 18);
    const fSize = clean.length > 13 ? 11 : 12.5;
    const w = Math.max(58, clean.length * (fSize * 0.62) + 16);
    return `
      <g>
        <rect x="${cx - w / 2}" y="${y}" width="${w}" height="19" rx="4" fill="${bg}" stroke="#121216" stroke-width="2.2"/>
        <text x="${cx}" y="${y + 13.5}" text-anchor="middle" font-family="'Bangers', sans-serif" font-size="${fSize}" letter-spacing="0.8" fill="${fg}">${esc(clean)}</text>
      </g>
    `;
  }

  function drawSpeechBubble({ x, y, width, text, speaker, tailX, tailY, align = 'left' }) {
    const lines = wrapText(text, Math.max(15, Math.floor((width - 20) / 6.7)), 3);
    const lineH = 14.2;
    const padY = 8;
    const hasSpeaker = !!speaker;
    const h = padY * 2 + lines.length * lineH + (hasSpeaker ? 12 : 0);
    const baseTailX = Math.max(x + 18, Math.min(x + width - 18, align === 'right' ? x + width - 32 : x + 32));
    const clampedTailY = Math.max(y + h + 10, tailY);
    const tEls = lines.map((ln, idx) => `<text x="${x + 10}" y="${y + padY + (hasSpeaker ? 12 : 0) + 11 + idx * lineH}" font-family="'Comic Neue', 'Trebuchet MS', sans-serif" font-size="12.3" font-weight="700" fill="#121216">${esc(ln)}</text>`).join('');
    return `
      <g>
        <rect x="${x + 3}" y="${y + 3}" width="${width}" height="${h}" rx="13" fill="#121216"/>
        <path d="M${baseTailX - 8} ${y + h - 4} Q${(baseTailX + tailX) / 2 - 4} ${(y + h + clampedTailY) / 2} ${tailX} ${clampedTailY} Q${(baseTailX + tailX) / 2 + 9} ${(y + h + clampedTailY) / 2 - 4} ${baseTailX + 9} ${y + h - 4} Z" fill="#FFF" stroke="#121216" stroke-width="2.6"/>
        <rect x="${x}" y="${y}" width="${width}" height="${h}" rx="13" fill="#FFF" stroke="#121216" stroke-width="2.6"/>
        <rect x="${baseTailX - 7}" y="${y + h - 6}" width="16" height="5" fill="#FFF"/>
        ${hasSpeaker ? `<text x="${x + 10}" y="${y + 16}" font-family="'Bangers', 'Impact', sans-serif" font-size="11" letter-spacing="0.9" fill="#E63946">${esc(speaker.toUpperCase())}:</text>` : ''}
        ${tEls}
      </g>
    `;
  }

  function drawNarratorBox(text, maxW) {
    if (!text) return { svg: '', height: 0 };
    const lines = wrapText(text.toUpperCase(), Math.max(20, Math.floor((maxW - 18) / 6.7)), 2);
    const boxW = Math.min(maxW, Math.max(135, Math.max(...lines.map((l) => l.length)) * 7 + 20));
    const boxH = 10 + lines.length * 14;
    const tEls = lines.map((ln, i) => `<text x="15" y="${21 + i * 14}" font-family="'Comic Neue', 'Trebuchet MS', sans-serif" font-size="10.8" font-weight="900" letter-spacing="0.3" fill="#121216">${esc(ln)}</text>`).join('');
    return {
      svg: `<g><rect x="10" y="10" width="${boxW}" height="${boxH}" fill="#121216"/><rect x="6" y="6" width="${boxW}" height="${boxH}" fill="#FFE066" stroke="#121216" stroke-width="2.6"/>${tEls}</g>`,
      height: boxH + 10,
    };
  }

  function drawInPanelCaption(caption, commitHash, W, H, isInset = false) {
    if (isInset) return '';
    const hashPill = commitHash
      ? `<g><rect x="${W - 66}" y="${H - 22}" width="60" height="16" rx="3" fill="#121216" opacity="0.82"/><text x="${W - 36}" y="${H - 10.5}" text-anchor="middle" font-family="monospace" font-size="9.5" font-weight="bold" fill="#FFE066">#${esc(commitHash)}</text></g>`
      : '';
    if (!caption) return hashPill;
    const maxW = Math.min(W - 80, 340);
    if (maxW < 140) return hashPill;
    const lines = wrapText(caption, Math.max(20, Math.floor((maxW - 16) / 6.2)), 2);
    const boxW = Math.min(maxW, Math.max(130, Math.max(...lines.map((l) => l.length)) * 6.4 + 18));
    const boxH = 8 + lines.length * 13;
    const bx = 8;
    const by = H - boxH - 8;
    const tEls = lines.map((ln, i) => `<text x="${bx + 8}" y="${by + 14 + i * 13}" font-family="'Comic Neue', sans-serif" font-size="10.8" font-weight="700" fill="#121216">${esc(ln)}</text>`).join('');
    return `
      <g>
        <rect x="${bx + 2.5}" y="${by + 2.5}" width="${boxW}" height="${boxH}" fill="#121216"/>
        <rect x="${bx}" y="${by}" width="${boxW}" height="${boxH}" fill="#FFFDF5" stroke="#121216" stroke-width="2.2"/>
        ${tEls}
      </g>
      ${hashPill}
    `;
  }

  function drawComicSFX(cx, cy, text, { fill = '#E63946', strokeText = '#121216', burstFill = '#FFD166', rotate = -8, scale = 0.72 } = {}) {
    const spikes = 10;
    const rOut = 52 * scale, rIn = 31 * scale;
    const pts = [];
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? rOut : rIn;
      const a = (Math.PI * i) / spikes - Math.PI / 2;
      pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
    }
    const label = String(text || 'POW!').toUpperCase();
    const fSize = Math.round((label.length > 7 ? 14 : 19) * scale);
    return `
      <g transform="rotate(${rotate} ${cx} ${cy})">
        <polygon points="${pts.join(' ')}" fill="#121216" transform="translate(3.5,3.5)"/>
        <polygon points="${pts.join(' ')}" fill="${burstFill}" stroke="#121216" stroke-width="2.6"/>
        <text x="${cx + 1.5}" y="${cy + fSize * 0.34 + 1.5}" text-anchor="middle" font-family="'Bangers', sans-serif" font-size="${fSize}" letter-spacing="1.2" fill="#121216">${esc(label)}</text>
        <text x="${cx}" y="${cy + fSize * 0.34}" text-anchor="middle" font-family="'Bangers', sans-serif" font-size="${fSize}" letter-spacing="1.2" fill="${fill}" stroke="${strokeText}" stroke-width="1.2" paint-order="stroke">${esc(label)}</text>
      </g>
    `;
  }

  // Resolve actor spec from panel + storyCast dynamically (ZERO hardcoded global buses/villagers!)
  function resolveActorSpec(actorRef, storyCast, fallbackName) {
    if (actorRef && typeof actorRef === 'object' && actorRef.silhouette) return actorRef;
    const castList = [
      storyCast?.builder,
      storyCast?.sidekick,
      ...(storyCast?.ensembleCards || []),
      storyCast?.villain,
    ].filter(Boolean);

    if (typeof actorRef === 'string') {
      const low = actorRef.toLowerCase();
      const found = castList.find(
        (c) =>
          (c.id && c.id.toLowerCase() === low) ||
          (c.name && c.name.toLowerCase() === low) ||
          (c.actorType && c.actorType.toLowerCase() === low)
      );
      if (found) return normalizeCharSpec(found, found.name);
    }
    return normalizeCharSpec(actorRef, fallbackName || 'Hero');
  }

  // =========================================================================
  // 12 TRUE WALLY WOOD PANEL COMPOSITIONS × 7 COMIC SHAPES!
  // =========================================================================
  function renderComicPanelArt(panel, charactersByPath, storyCast) {
    const id = uid('ww6');
    const shape = SHAPE_DIMS[panel.shape] ? panel.shape : (panel.layout === 'wide' ? 'wide' : 'normal');
    const { W, H } = SHAPE_DIMS[shape];
    const seed = hashPath((panel.id || '') + (panel.headline || '') + (panel.narratorBox || ''));

    const sc = panel.scene || {};
    const comp = ENGINE_CATALOG.compositions.includes(sc.composition)
      ? sc.composition
      : ENGINE_CATALOG.compositions[seed % ENGINE_CATALOG.compositions.length];
    const setting = ENGINE_CATALOG.settings.includes(sc.setting)
      ? sc.setting
      : ENGINE_CATALOG.settings[(seed >>> 3) % ENGINE_CATALOG.settings.length];
    const mood = MOODS[sc.mood] ? sc.mood : ENGINE_CATALOG.moods[(seed >>> 6) % ENGINE_CATALOG.moods.length];
    const emotion1 = sc.emotion || 'confident';
    const emotion2 = sc.emotion2 || 'smug';

    const dlg = Array.isArray(panel.dialogue) ? panel.dialogue.filter((d) => d && d.text) : [];
    const spec1 = resolveActorSpec(sc.actor1Spec || sc.actor1, storyCast, dlg[0]?.speaker || storyCast?.builder?.name || 'Hero');
    const hasSecond = Boolean(sc.actor2Spec || sc.actor2 || dlg.length >= 2);
    const spec2 = hasSecond
      ? resolveActorSpec(sc.actor2Spec || sc.actor2, storyCast, dlg[1]?.speaker || storyCast?.sidekick?.name || 'Buddy')
      : null;

    const cleanSpeaker = (raw, spec) => {
      const s = String(raw || '').trim();
      if (!s || /^[a-z]+_[a-z]+$/.test(s)) return spec?.name || 'Hero';
      return s.replace(/_/g, ' ');
    };
    const sp1 = cleanSpeaker(dlg[0]?.speaker, spec1);
    const sp2 = cleanSpeaker(dlg[1]?.speaker, spec2);

    const m = MOODS[mood];
    const isInset = shape === 'inset';
    const isTall = shape === 'tall';
    const isNarrow = shape === 'narrow' || isTall || isInset;
    const isWide = shape === 'wide' || shape === 'splash' || shape === 'cinema';
    const nar = (comp === 'breaking_news_tv' || isInset) ? { svg: '', height: 0 } : drawNarratorBox(panel.narratorBox || '', W - 26);
    const topY = isInset ? 10 : isTall ? Math.max(nar.height + 115, 165) : Math.max(38, nar.height + 4);
    const floorOffset = isInset ? 14 : 44; // Leave clean space for in-panel bottom caption + nameplate!
    const actorBaseY = H - floorOffset;
    const b1W = isInset ? W - 20 : isNarrow ? Math.min(230, W - 22) : Math.min(270, W * 0.48);
    const b2W = isNarrow ? Math.min(218, W - 22) : Math.min(255, W * 0.46);
    const b2Y = isWide ? topY + 10 : topY + 64;

    let bodySvg = '';
    let bubbles = '';
    let nameplates = '';
    let sfxSvg = '';

    if (comp === 'breaking_news_tv' && !isInset) {
      const headline = (panel.newsHeadline || panel.headline || panel.narratorBox || 'BREAKING NEWS!').toUpperCase();
      const paperW = W - 28;
      const paperH = H - 24;
      const hlFont = isNarrow ? 18 : shape === 'splash' ? 28 : 23;
      const hlLines = wrapText(headline, Math.max(15, Math.floor((paperW - 22) / (isNarrow ? 10 : 12.5))), 2);
      const subText = dlg[0]?.text || panel.caption || '';
      const photoW = isNarrow ? 100 : shape === 'cinema' ? 112 : 140;
      const colX = photoW + 24;
      const subLines = wrapText(subText, Math.max(14, Math.floor((paperW - colX - 10) / 7)), 4);
      const headerBottom = hlLines.length > 1 ? 98 : 78;
      const photoH = Math.max(76, paperH - headerBottom - 20);
      const aScale = Math.min(0.76, photoH / 205);

      bodySvg = `
        <rect width="${W}" height="${H}" fill="#1E202C"/>
        <g transform="translate(14, 12)">
          <rect x="4" y="4" width="${paperW}" height="${paperH}" fill="#000" opacity="0.45"/>
          <rect x="0" y="0" width="${paperW}" height="${paperH}" fill="#FAF3DD" stroke="#121216" stroke-width="3.8"/>
          <rect x="0" y="0" width="${paperW}" height="34" fill="#E63946" stroke="#121216" stroke-width="2.8"/>
          <text x="${paperW / 2}" y="23" text-anchor="middle" font-family="'Bangers', Impact, sans-serif" font-size="${isNarrow ? 17 : 22}" letter-spacing="1.5" fill="#FFF">★ EXTRA! BREAKING NEWS ★</text>
          ${hlLines.map((ln, i) => `<text x="${paperW / 2}" y="${60 + i * (isNarrow ? 21 : 25)}" text-anchor="middle" font-family="'Bangers', Impact, sans-serif" font-size="${hlFont}" letter-spacing="0.8" fill="#121216">${esc(ln)}</text>`).join('')}
          <line x1="12" y1="${headerBottom}" x2="${paperW - 12}" y2="${headerBottom}" stroke="#121216" stroke-width="2.8"/>
          <rect x="12" y="${headerBottom + 10}" width="${photoW}" height="${photoH}" fill="${m.mid}" stroke="#121216" stroke-width="2.8"/>
          ${drawCustomActor(spec1, { x: 12 + photoW / 2 - 90 * aScale, y: headerBottom + 12 + (photoH - 196 * aScale) / 2, scale: aScale, emotion: emotion1 })}
          ${subLines.map((ln, i) => `<text x="${colX}" y="${headerBottom + 32 + i * 18}" font-family="'Comic Neue', sans-serif" font-size="${isNarrow ? 12.2 : 14}" font-weight="700" fill="#121216">${esc(ln)}</text>`).join('')}
          <text x="${colX}" y="${paperH - 14}" font-family="monospace" font-size="10.5" font-weight="bold" fill="#E63946">— ${esc(sp1.toUpperCase())}</text>
        </g>
      `;
    } else if (comp === 'extreme_closeup_eyes') {
      const eyeBg = spec1.color || '#E0AC69';
      const eyeScale = isInset ? 0.62 : isNarrow ? 0.78 : shape === 'cinema' ? 0.75 : 1;
      bodySvg = `
        <rect width="${W}" height="${H}" fill="${eyeBg}"/>
        ${drawSpeedLines(W, H, W * 0.5, H * 0.58, 30, '#121216', 0.15)}
        <rect x="0" y="0" width="${W}" height="${H * 0.3}" fill="#121216" opacity="0.22"/>
        <g transform="translate(${W * 0.5}, ${H * 0.6}) scale(${eyeScale})">
          <ellipse cx="-72" cy="0" rx="44" ry="28" fill="#FFF" stroke="#121216" stroke-width="5"/>
          <ellipse cx="72" cy="0" rx="44" ry="28" fill="#FFF" stroke="#121216" stroke-width="5"/>
          <circle cx="-66" cy="2" r="14" fill="#121216"/><circle cx="66" cy="2" r="14" fill="#121216"/>
          <circle cx="-71" cy="-4" r="5" fill="#FFF"/><circle cx="61" cy="-4" r="5" fill="#FFF"/>
          <line x1="-122" y1="${emotion1 === 'fierce' ? -44 : -34}" x2="-22" y2="${emotion1 === 'fierce' ? -24 : -38}" stroke="#121216" stroke-width="9" stroke-linecap="round"/>
          <line x1="122" y1="${emotion1 === 'fierce' ? -44 : -34}" x2="22" y2="${emotion1 === 'fierce' ? -24 : -38}" stroke="#121216" stroke-width="9" stroke-linecap="round"/>
          <path d="M128 -64 Q146 -32 128 -16 Q110 -32 128 -64 Z" fill="#4CC9F0" stroke="#121216" stroke-width="3.5"/>
        </g>
      `;
      if (!isInset) nameplates = drawNameplate(W * 0.5, actorBaseY - 20, sp1);
      if (dlg[0]) bubbles = drawSpeechBubble({ x: 10, y: topY, width: Math.min(270, W - 20), speaker: sp1, text: dlg[0].text, tailX: W * 0.45, tailY: H * 0.52, align: 'left' });
    } else if (comp === 'deadpan_beat') {
      const aSc = isInset ? 0.62 : shape === 'tall' ? 1.1 : shape === 'cinema' ? 0.68 : 0.9;
      bodySvg = `
        <defs><pattern id="${id}_bd" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="1.8" fill="${m.mid}" opacity="0.22"/></pattern></defs>
        <rect width="${W}" height="${H}" fill="#FFFDF7"/>
        <rect width="${W}" height="${H}" fill="url(#${id}_bd)"/>
        ${drawCustomActor(spec1, { x: W * 0.5 - 90 * aSc, y: actorBaseY - 196 * aSc, scale: aSc, emotion: 'deadpan' })}
      `;
      if (!isInset) nameplates = drawNameplate(W * 0.5, actorBaseY - 16, sp1);
      if (dlg[0]) bubbles = drawSpeechBubble({ x: 10, y: topY, width: Math.min(265, W - 20), speaker: sp1, text: dlg[0].text, tailX: W * 0.5, tailY: actorBaseY - 165 * aSc, align: 'left' });
    } else if (comp === 'silhouette_dramatic') {
      const aSc = shape === 'splash' ? 1.25 : shape === 'tall' ? 1.08 : shape === 'cinema' ? 0.7 : 0.92;
      bodySvg = `
        <defs><pattern id="${id}_sh" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2" fill="#121216" opacity="0.18"/></pattern></defs>
        <rect width="${W}" height="${H}" fill="${m.mid}"/>
        <rect width="${W}" height="${H}" fill="url(#${id}_sh)"/>
        <circle cx="${W * 0.5}" cy="${H * 0.56}" r="${Math.min(W, H) * 0.38}" fill="${m.glow}" stroke="#121216" stroke-width="4"/>
        ${drawSpeedLines(W, H, W * 0.5, H * 0.56, 28, '#121216', 0.2)}
        ${drawCustomActor(spec1, { x: W * 0.5 - 90 * aSc, y: actorBaseY - 196 * aSc, scale: aSc, emotion: emotion1, silhouette: true })}
        <polygon points="${W * 0.5 - 22},${actorBaseY - 122 * aSc} ${W * 0.5 - 5},${actorBaseY - 116 * aSc} ${W * 0.5 - 18},${actorBaseY - 110 * aSc}" fill="#FFF"/>
        <polygon points="${W * 0.5 + 22},${actorBaseY - 122 * aSc} ${W * 0.5 + 5},${actorBaseY - 116 * aSc} ${W * 0.5 + 18},${actorBaseY - 110 * aSc}" fill="#FFF"/>
      `;
      nameplates = drawNameplate(W * 0.5, actorBaseY - 16, sp1, '#E63946', '#FFF');
      if (dlg[0]) bubbles = drawSpeechBubble({ x: 12, y: topY, width: Math.min(265, W - 24), speaker: sp1, text: dlg[0].text, tailX: W * 0.5, tailY: actorBaseY - 156 * aSc, align: 'left' });
      sfxSvg = drawComicSFX(W - 56, H - 72, panel.sfx || 'DUN DUN!', { burstFill: '#E63946', fill: '#FFF', scale: 0.62 });
    } else if (comp === 'object_spotlight') {
      const aSc = shape === 'splash' ? 1.32 : shape === 'tall' ? 1.12 : shape === 'cinema' ? 0.72 : 1.02;
      bodySvg = `
        ${renderSettingBackdrop(setting, mood, W, H, seed, id)}
        ${drawSpeedLines(W, H, W * 0.5, H * 0.58, 24, '#FFF', 0.2)}
        ${drawCustomActor(spec1, { x: W * 0.5 - 90 * aSc, y: actorBaseY - 192 * aSc, scale: aSc, emotion: emotion1 })}
      `;
      nameplates = drawNameplate(W * 0.5, actorBaseY - 16, sp1, '#FFD166', '#121216');
      if (dlg[0]) bubbles = drawSpeechBubble({ x: 12, y: topY, width: Math.min(275, W - 24), speaker: sp1, text: dlg[0].text, tailX: W * 0.5, tailY: actorBaseY - 165 * aSc, align: 'left' });
      sfxSvg = drawComicSFX(W - 56, H - 72, panel.sfx || 'WHOA!', { burstFill: '#FFD166', fill: '#E63946', scale: 0.62 });
    } else if (comp === 'action_chase' && spec2) {
      const x1 = W * 0.25, x2 = W * 0.74;
      const aSc = shape === 'splash' ? 1.12 : shape === 'cinema' ? 0.66 : isNarrow ? 0.68 : 0.82;
      bodySvg = `
        ${renderSettingBackdrop(setting, mood, W, H, seed, id)}
        <line x1="10" y1="${actorBaseY - 82}" x2="${W * 0.44}" y2="${actorBaseY - 82}" stroke="#FFF" stroke-width="4" opacity="0.65"/>
        <line x1="36" y1="${actorBaseY - 56}" x2="${W * 0.7}" y2="${actorBaseY - 56}" stroke="#FFD166" stroke-width="3" opacity="0.72"/>
        <g transform="rotate(8 ${x1} ${actorBaseY - 75})">${drawCustomActor(spec1, { x: x1 - 90 * aSc, y: actorBaseY - 192 * aSc, scale: aSc, emotion: 'fierce' })}</g>
        <g transform="rotate(12 ${x2} ${actorBaseY - 75})">${drawCustomActor(spec2, { x: x2 - 90 * aSc, y: actorBaseY - 192 * aSc, scale: aSc, emotion: 'panicked' })}</g>
      `;
      nameplates = drawNameplate(x1, actorBaseY - 16, sp1) + drawNameplate(x2, actorBaseY - 16, sp2, '#E63946', '#FFF');
      if (dlg[0]) bubbles += drawSpeechBubble({ x: 10, y: topY, width: b1W, speaker: sp1, text: dlg[0].text, tailX: x1, tailY: actorBaseY - 150 * aSc, align: 'left' });
      if (dlg[1]) bubbles += drawSpeechBubble({ x: W - b2W - 10, y: b2Y, width: b2W, speaker: sp2, text: dlg[1].text, tailX: x2, tailY: actorBaseY - 150 * aSc, align: 'right' });
      if (isWide) sfxSvg = drawComicSFX(W * 0.5, topY + 26, panel.sfx || 'NYOOM!', { burstFill: '#FFD166', fill: '#E63946', scale: 0.62 });
    } else if (comp === 'vs_clash' && spec2) {
      const x1 = W * 0.25, x2 = W * 0.75;
      const aSc = shape === 'splash' ? 1.15 : shape === 'cinema' ? 0.66 : isNarrow ? 0.7 : 0.84;
      bodySvg = `
        ${renderSettingBackdrop(setting, mood, W, H, seed, id)}
        <polygon points="${W * 0.55},0 ${W},0 ${W},${H} ${W * 0.43},${H}" fill="${m.dark}" opacity="0.4"/>
        <line x1="${W * 0.55}" y1="0" x2="${W * 0.43}" y2="${H}" stroke="#FFD166" stroke-width="6"/>
        ${drawCustomActor(spec1, { x: x1 - 90 * aSc, y: actorBaseY - 192 * aSc, scale: aSc, emotion: 'fierce' })}
        ${drawCustomActor(spec2, { x: x2 - 90 * aSc, y: actorBaseY - 192 * aSc, scale: aSc, flip: true, emotion: 'panicked' })}
      `;
      nameplates = drawNameplate(x1, actorBaseY - 16, sp1) + drawNameplate(x2, actorBaseY - 16, sp2, '#E63946', '#FFF');
      if (dlg[0]) bubbles += drawSpeechBubble({ x: 10, y: topY, width: b1W, speaker: sp1, text: dlg[0].text, tailX: x1, tailY: actorBaseY - 150 * aSc, align: 'left' });
      if (dlg[1]) bubbles += drawSpeechBubble({ x: W - b2W - 10, y: b2Y, width: b2W, speaker: sp2, text: dlg[1].text, tailX: x2, tailY: actorBaseY - 150 * aSc, align: 'right' });
      sfxSvg = drawComicSFX(W * 0.5, actorBaseY - 82, panel.sfx || 'POW!', { burstFill: '#E63946', fill: '#FFD166', scale: 0.6 });
    } else if (comp === 'over_shoulder') {
      const aSc = shape === 'splash' ? 1.18 : shape === 'cinema' ? 0.68 : isNarrow ? 0.78 : 0.88;
      bodySvg = `
        ${renderSettingBackdrop(setting, mood, W, H, seed, id)}
        ${drawCustomActor(spec2 || spec1, { x: W * 0.64 - 90 * aSc, y: actorBaseY - 194 * aSc, scale: aSc, flip: true, emotion: emotion2 })}
        <g transform="translate(-44, ${H - 166}) scale(1.26)" opacity="0.95">
          <path d="M18 140 C20 82 100 76 118 140 Z" fill="#121216"/>
          <circle cx="66" cy="54" r="32" fill="#121216"/>
        </g>
      `;
      nameplates = drawNameplate(W * 0.64, actorBaseY - 16, spec2 ? sp2 : sp1, '#4CC9F0', '#121216');
      if (dlg[0]) bubbles += drawSpeechBubble({ x: 10, y: topY, width: b1W, speaker: sp1, text: dlg[0].text, tailX: 52, tailY: H - 110, align: 'left' });
      if (dlg[1]) bubbles += drawSpeechBubble({ x: W - b2W - 10, y: b2Y, width: b2W, speaker: sp2, text: dlg[1].text, tailX: W * 0.64, tailY: actorBaseY - 155 * aSc, align: 'right' });
    } else if (comp === 'reflection_mirror') {
      const aSc = shape === 'splash' ? 1.15 : shape === 'cinema' ? 0.66 : isNarrow ? 0.78 : 0.88;
      bodySvg = `
        ${renderSettingBackdrop(setting, mood, W, H, seed, id)}
        <rect x="16" y="${topY - 2}" width="${W - 32}" height="${H - topY - 46}" rx="10" fill="#CAF0F8" fill-opacity="0.22" stroke="#FFF" stroke-width="4"/>
        ${drawCustomActor(spec1, { x: W * 0.5 - 90 * aSc, y: actorBaseY - 192 * aSc, scale: aSc, emotion: emotion1 })}
        <polygon points="28,${topY + 4} 80,${topY + 4} 38,${H - 52} 22,${H - 52}" fill="#FFF" opacity="0.22"/>
        <polyline points="${W - 36},${topY + 10} ${W - 72},${topY + 52} ${W - 54},${topY + 82} ${W - 92},${topY + 126}" fill="none" stroke="#FFF" stroke-width="2.5" opacity="0.82"/>
      `;
      nameplates = drawNameplate(W * 0.5, actorBaseY - 16, sp1);
      if (dlg[0]) bubbles = drawSpeechBubble({ x: 14, y: topY + 4, width: Math.min(265, W - 28), speaker: sp1, text: dlg[0].text, tailX: W * 0.5, tailY: actorBaseY - 155 * aSc, align: 'left' });
    } else if (comp === 'crowd_chaos') {
      const aSc = shape === 'splash' ? 1.05 : shape === 'cinema' ? 0.62 : isNarrow ? 0.64 : 0.78;
      const crowdSil = `
        <g opacity="0.88">
          <circle cx="${W * 0.5 - 32}" cy="${actorBaseY - 96 * aSc}" r="${18 * aSc}" fill="#1E293B" stroke="#121216" stroke-width="3"/>
          <circle cx="${W * 0.5}" cy="${actorBaseY - 108 * aSc}" r="${20 * aSc}" fill="#334155" stroke="#121216" stroke-width="3"/>
          <circle cx="${W * 0.5 + 32}" cy="${actorBaseY - 94 * aSc}" r="${18 * aSc}" fill="#1E293B" stroke="#121216" stroke-width="3"/>
          <path d="M${W * 0.5 - 56} ${actorBaseY} Q${W * 0.5} ${actorBaseY - 90 * aSc} ${W * 0.5 + 56} ${actorBaseY} Z" fill="#1E293B" stroke="#121216" stroke-width="3"/>
        </g>
      `;
      bodySvg = `
        ${renderSettingBackdrop(setting, mood, W, H, seed, id)}
        ${crowdSil}
        ${drawCustomActor(spec1, { x: 6, y: actorBaseY - 190 * aSc, scale: aSc, emotion: 'panicked' })}
        ${drawCustomActor(spec2 || spec1, { x: W - 180 * aSc - 6, y: actorBaseY - 190 * aSc, scale: aSc, flip: true, emotion: 'fierce' })}
      `;
      nameplates = drawNameplate(W * 0.22, actorBaseY - 16, sp1) + drawNameplate(W * 0.78, actorBaseY - 16, sp2, '#E63946', '#FFF');
      if (dlg[0]) bubbles += drawSpeechBubble({ x: 10, y: topY, width: b1W, speaker: sp1, text: dlg[0].text, tailX: W * 0.22, tailY: actorBaseY - 145 * aSc, align: 'left' });
      if (dlg[1]) bubbles += drawSpeechBubble({ x: W - b2W - 10, y: b2Y, width: b2W, speaker: sp2, text: dlg[1].text, tailX: W * 0.78, tailY: actorBaseY - 145 * aSc, align: 'right' });
    } else if (comp === 'establishing_wide') {
      const x1 = spec2 ? W * 0.27 : W * 0.5;
      const x2 = W * 0.73;
      const aSc = shape === 'splash' ? 1.12 : shape === 'cinema' ? 0.64 : isNarrow ? 0.66 : 0.78;
      bodySvg = `
        ${renderSettingBackdrop(setting, mood, W, H, seed, id)}
        ${drawCustomActor(spec1, { x: x1 - 90 * aSc, y: actorBaseY - 190 * aSc, scale: aSc, emotion: emotion1 })}
        ${spec2 ? drawCustomActor(spec2, { x: x2 - 90 * aSc, y: actorBaseY - 190 * aSc, scale: aSc, flip: true, emotion: emotion2 }) : ''}
      `;
      nameplates = drawNameplate(x1, actorBaseY - 16, sp1) + (spec2 ? drawNameplate(x2, actorBaseY - 16, sp2, '#4CC9F0', '#121216') : '');
      if (dlg[0]) bubbles += drawSpeechBubble({ x: 10, y: topY, width: b1W, speaker: sp1, text: dlg[0].text, tailX: x1, tailY: actorBaseY - 145 * aSc, align: 'left' });
      if (dlg[1] && spec2) bubbles += drawSpeechBubble({ x: W - b2W - 10, y: b2Y, width: b2W, speaker: sp2, text: dlg[1].text, tailX: x2, tailY: actorBaseY - 145 * aSc, align: 'right' });
      if (isWide) sfxSvg = drawComicSFX(dlg[1] ? W * 0.5 : W - 60, dlg[1] ? topY + 26 : 52, panel.sfx || 'ZOOM!', { burstFill: '#FFD166', fill: '#E63946', scale: 0.62 });
    } else {
      // two_shot_banter
      const x1 = spec2 ? (isWide ? W * 0.27 : W * 0.27) : W * 0.5;
      const x2 = W * 0.73;
      const aSc = shape === 'splash' ? 1.15 : shape === 'cinema' ? 0.66 : isNarrow ? 0.68 : 0.84;
      bodySvg = `
        ${renderSettingBackdrop(setting, mood, W, H, seed, id)}
        ${drawCustomActor(spec1, { x: x1 - 90 * aSc, y: actorBaseY - 190 * aSc, scale: aSc, emotion: emotion1 })}
        ${spec2 ? drawCustomActor(spec2, { x: x2 - 90 * aSc, y: actorBaseY - 190 * aSc, scale: aSc, flip: true, emotion: emotion2 }) : ''}
      `;
      nameplates = drawNameplate(x1, actorBaseY - 16, sp1) + (spec2 ? drawNameplate(x2, actorBaseY - 16, sp2, '#4CC9F0', '#121216') : '');
      if (dlg[0]) bubbles += drawSpeechBubble({ x: 10, y: topY, width: b1W, speaker: sp1, text: dlg[0].text, tailX: x1, tailY: actorBaseY - 148 * aSc, align: 'left' });
      if (dlg[1] && spec2) bubbles += drawSpeechBubble({ x: W - b2W - 10, y: b2Y, width: b2W, speaker: sp2, text: dlg[1].text, tailX: x2, tailY: actorBaseY - 148 * aSc, align: 'right' });
    }

    const bottomCaptionSvg = comp === 'breaking_news_tv'
      ? drawInPanelCaption('', panel.commitHash, W, H, isInset)
      : drawInPanelCaption(panel.caption, panel.commitHash, W, H, isInset);

    return `
      <svg viewBox="0 0 ${W} ${H}" class="panel-scene-svg shape-${shape}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
        ${bodySvg}
        ${nameplates}
        ${sfxSvg}
        ${bubbles}
        ${nar.svg}
        ${bottomCaptionSvg}
        <rect x="2" y="2" width="${W - 4}" height="${H - 4}" fill="none" stroke="#121216" stroke-width="4"/>
      </svg>
    `;
  }

  function renderCastPortrait(actor) {
    const id = uid('cp6');
    const spec = normalizeCharSpec(actor, actor?.name || 'Hero');
    const bg = spec.accent ? `${spec.accent}33` : '#DBEAFE';
    return `
      <svg viewBox="0 0 180 180" class="cast-portrait-svg" xmlns="http://www.w3.org/2000/svg">
        <defs><pattern id="${id}_d" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.3" fill="#121216" opacity="0.12"/></pattern></defs>
        <rect width="180" height="180" fill="#FFFDF6"/><rect width="180" height="180" fill="${bg}"/><rect width="180" height="180" fill="url(#${id}_d)"/>
        ${drawCustomActor(spec, { x: 0, y: 4, scale: 0.92, emotion: 'confident' })}
      </svg>
    `;
  }

  function renderCharacterAvatar(character) {
    return `
      <svg viewBox="0 0 180 180" class="avatar-svg" xmlns="http://www.w3.org/2000/svg">
        <rect width="180" height="180" fill="#F1F5F9"/>
        <rect x="44" y="34" width="92" height="114" rx="10" fill="#FFF" stroke="#121216" stroke-width="4"/>
        <rect x="44" y="34" width="92" height="28" rx="6" fill="${esc(character.accentColor || '#2563EB')}" stroke="#121216" stroke-width="4"/>
        <text x="90" y="53" text-anchor="middle" font-family="monospace" font-size="13" font-weight="bold" fill="#FFF">${esc((character.ext || 'FILE').toUpperCase().slice(0, 6))}</text>
        <rect x="58" y="76" width="64" height="7" rx="3" fill="#121216" opacity="0.22"/>
        <rect x="58" y="92" width="48" height="7" rx="3" fill="${esc(character.accentColor || '#2563EB')}" opacity="0.7"/>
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

  // Repo-Specific Cover Splash (Uses the repo's ACTUAL world setting, mood, and dynamically synthesized cast!)
  function renderCoverTeamArt(storyCast, repoTitle, coverTheme = {}) {
    const id = uid('cov6');
    const builder = normalizeCharSpec(storyCast?.builder, storyCast?.builder?.name || 'Builder');
    const sidekick = normalizeCharSpec(storyCast?.sidekick, storyCast?.sidekick?.name || 'Buddy');
    const ens = (storyCast?.ensembleCards || []).map((c) => normalizeCharSpec(c, c.name));
    const setting = ENGINE_CATALOG.settings.includes(coverTheme.setting) ? coverTheme.setting : 'rooftop_sunrise';
    const mood = MOODS[coverTheme.mood] ? coverTheme.mood : 'golden_hour';

    return `
      <svg viewBox="0 0 760 350" class="cover-splash-svg" xmlns="http://www.w3.org/2000/svg">
        ${renderSettingBackdrop(setting, mood, 760, 350, hashPath(repoTitle || 'cover'), id)}
        ${ens[0] ? drawCustomActor(ens[0], { x: 24, y: 152, scale: 0.84, emotion: 'fierce' }) : ''}
        ${ens[1] ? drawCustomActor(ens[1], { x: 576, y: 152, scale: 0.84, flip: true, emotion: 'panicked' }) : ''}
        ${drawCustomActor(builder, { x: 185, y: 122, scale: 1.1, emotion: 'confident' })}
        ${drawCustomActor(sidekick, { x: 405, y: 132, scale: 1.0, flip: true, emotion: 'confident' })}
        ${drawNameplate(284, 322, builder.name, '#121216', '#FFE066')}
        ${drawNameplate(494, 322, sidekick.name, '#4CC9F0', '#121216')}
        ${ens[0] ? drawNameplate(100, 322, ens[0].name, '#E63946', '#FFF') : ''}
        ${ens[1] ? drawNameplate(652, 322, ens[1].name, '#7209B7', '#FFF') : ''}
        ${drawComicSFX(652, 68, coverTheme.issueTag || 'ISSUE #1!', { fill: '#FFF', burstFill: '#E63946', rotate: 8, scale: 0.92 })}
      </svg>
    `;
  }

  global.ComicEngine = {
    CATALOG: ENGINE_CATALOG,
    SHAPE_DIMS,
    normalizeCharSpec,
    renderCastPortrait,
    renderCharacterAvatar,
    renderComicPanelArt,
    renderDuoArt,
    renderCoverTeamArt,
  };
})(typeof window !== 'undefined' ? window : globalThis);
