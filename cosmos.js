// Astrophysical Codex UI (天体新典)
// Harmonizes with STARMAGIC ARCHIVE dark obsidian & light parchment themes.
(() => {
  'use strict';

  const STORAGE_KEY = 'starmagic-cosmos-state-v1';

  const CITIES = [
    { id: 'beijing', name: '北京', lat: 39.9042, lon: 116.4074, tz: 8 },
    { id: 'shanghai', name: '上海', lat: 31.2304, lon: 121.4737, tz: 8 },
    { id: 'guangzhou', name: '广州', lat: 23.1291, lon: 113.2644, tz: 8 },
    { id: 'chengdu', name: '成都', lat: 30.5728, lon: 104.0668, tz: 8 },
    { id: 'london', name: '伦敦', lat: 51.5074, lon: -0.1278, tz: 0 },
    { id: 'reykjavik', name: '雷克雅未克', lat: 64.1466, lon: -21.9426, tz: 0 },
    { id: 'newyork', name: '纽约', lat: 40.7128, lon: -74.0060, tz: -5 },
    { id: 'equator', name: '赤道基多', lat: -0.1807, lon: -78.4678, tz: -5 }
  ];

  const SYNODIC_PRESETS = [
    { id: 'earth-venus', label: '地–金 8:13 五瓣玫瑰（五芒星）', a: 'venus', b: 'earth', cycles: 8, steps: 260, note: '5 次下合在 8 年内自然织出近正五芒星，是太阳系最著名的轨道几何。' },
    { id: 'jup-sat', label: '木–土 2:5 三叶大合结', a: 'jupiter', b: 'saturn', cycles: 2, steps: 240, note: '每 19.86 年相合一次，连续三次合点构成大三角，59.6 年回归近原位。' },
    { id: 'earth-mars', label: '地–火 8:15 七瓣冲日星', a: 'earth', b: 'mars', cycles: 8, steps: 280, note: '约 15 年内发生 7 次冲日，展现高偏心率导致的近距大冲与远距小冲落差。' },
    { id: 'merc-venus', label: '水–金 5:13 密纹共振花', a: 'mercury', b: 'venus', cycles: 5, steps: 260, note: '内太阳系两颗最快轨道交织出的高密度径向包络。' },
    { id: 'nep-pluto', label: '海–冥 3:2 外缘锁结', a: 'neptune', b: 'pluto', cycles: 2, steps: 220, note: '海王星公转 3 圈恰等于冥王星 2 圈，以轨道共振锁防止交轨碰撞。' }
  ];

  const state = {
    tab: 'textbook',
    chapterIdx: 0,
    showRuptureMatrix: false,
    timestampMs: Date.now(),
    cityId: 'beijing',
    lat: 39.9042,
    lon: 116.4074,
    orreryMode: 'inner',
    selectedPlanet: 'earth',
    codexScope: 'solar',
    selectedSolarId: 'sun',
    selectedStarId: 'algol',
    sigilMode: 'synodic',
    sigilPreset: 'earth-venus',
    sigilSteps: 260,
    sigilWaveM: 6,
    sigilWaveAmp: 18,
    sigilKeplerPlanet: 'mercury',
    sigilInscription: '',
    electionGoal: 'launch',
    protocolFilter: 'all',
    drillMode: 'curated',
    drillLevel: 'all',
    drillOnlyWrong: false,
    drillIndex: 0,
    answers: {},
    algoQuestion: null,
    algoSelected: null,
    algoStats: { total: 0, correct: 0 },
    noaa: { status: 'idle', kp: null, time: '', note: '' }
  };

  function loadSaved() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (raw && typeof raw === 'object') {
        if (raw.answers && typeof raw.answers === 'object') state.answers = raw.answers;
        if (raw.algoStats && typeof raw.algoStats === 'object') state.algoStats = raw.algoStats;
        if (typeof raw.cityId === 'string') {
          const city = CITIES.find(c => c.id === raw.cityId);
          if (city) { state.cityId = city.id; state.lat = city.lat; state.lon = city.lon; }
        }
      }
    } catch { /* ignore storage errors */ }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        answers: state.answers,
        algoStats: state.algoStats,
        cityId: state.cityId
      }));
    } catch { /* ignore */ }
  }

  loadSaved();

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const pad2 = n => String(Math.floor(Math.abs(n))).padStart(2, '0');

  function activeCity() {
    return CITIES.find(c => c.id === state.cityId) || CITIES[0];
  }

  function formatTzLabel(tz) {
    return tz === 0 ? 'UTC+0' : tz > 0 ? `UTC+${tz}` : `UTC${tz}`;
  }

  function formatDateTimeLocal(ms) {
    const tz = activeCity().tz;
    const d = new Date(ms + tz * 3600000);
    return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
  }

  function parseCityDateTime(val) {
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(val || ''));
    if (!m) return NaN;
    const tz = activeCity().tz;
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5])) - tz * 3600000;
  }

  function formatZhDate(d) {
    const tz = activeCity().tz;
    const shifted = new Date(d.getTime() + tz * 3600000);
    return `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())} ${pad2(shifted.getUTCHours())}:${pad2(shifted.getUTCMinutes())}`;
  }

  function formatSolarHour(h) {
    const hr = Math.floor(((h % 24) + 24) % 24);
    const min = Math.floor(((((h % 24) + 24) % 24) - hr) * 60);
    return `${pad2(hr)}:${pad2(min)}`;
  }

  function layerBadge(layerKey) {
    const map = {
      physical: ['is-physical', '物理耦合'],
      harmonic: ['is-harmonic', '轨道谐波'],
      cognitive: ['is-cognitive', '认知协议']
    };
    const [cls, label] = map[layerKey] || ['is-harmonic', '轨道谐波'];
    return `<span class="cos-badge ${cls}">${label}</span>`;
  }

  function getData() {
    return window.STARMAGIC_COSMOS_DATA;
  }

  function getEph() {
    return window.StarmagicCosmosEphemeris;
  }

  /* =========================================
     SVG INSTRUMENTS
     ========================================= */
  function renderMastheadArt() {
    return `<svg class="cosmos-mast-svg" viewBox="-140 -140 280 280" fill="none" stroke="currentColor" aria-hidden="true">
      <circle r="126" stroke-opacity="0.22" stroke-dasharray="2 5"/>
      <circle r="102" stroke-opacity="0.45"/>
      <circle r="70" stroke-opacity="0.34"/>
      <circle r="40" stroke-opacity="0.5"/>
      <g transform="rotate(23.44)">
        <line x1="0" y1="-132" x2="0" y2="132" stroke-opacity="0.36" stroke-dasharray="4 4"/>
        <ellipse rx="112" ry="38" stroke-opacity="0.42"/>
      </g>
      <circle r="9" fill="currentColor" fill-opacity="0.22" stroke-width="1.4"/>
      <circle cx="15" cy="-9" r="3" fill="var(--cos-bary)" stroke="none"/>
      <line x1="0" y1="0" x2="15" y2="-9" stroke="var(--cos-bary)" stroke-width="1.4"/>
      <circle cx="70" cy="0" r="3.5" fill="var(--cos-lunar)" stroke="none"/>
      <circle cx="-54" cy="-86" r="4.5" fill="var(--cos-solar)" stroke="none"/>
      <ellipse cx="-54" cy="-86" rx="11" ry="3.5" transform="rotate(-24 -54 -86)" stroke="var(--cos-solar)" stroke-width="1"/>
      <circle cx="92" cy="44" r="3.2" fill="var(--cos-eclipse)" stroke="none"/>
    </svg>`;
  }

  function renderOrrerySVG(snap) {
    const isInner = state.orreryMode === 'inner';
    const visibleKeys = isInner
      ? ['mercury', 'venus', 'earth', 'mars']
      : ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];

    const radiusMap = isInner
      ? { mercury: 44, venus: 74, earth: 108, mars: 146 }
      : { jupiter: 56, saturn: 86, uranus: 116, neptune: 142, pluto: 162 };

    const gridCircles = visibleKeys.map(k => {
      const r = radiusMap[k];
      return `<circle r="${r}" fill="none" stroke="var(--rule-strong)" stroke-width="1" stroke-dasharray="${k === 'earth' ? 'none' : '2 4'}" opacity="${k === 'earth' ? '0.8' : '0.65'}"/>`;
    }).join('');

    // Degree crosshairs (0 deg vernal equinox to the right)
    const axes = `
      <line x1="-172" y1="0" x2="172" y2="0" stroke="var(--rule)" stroke-width="1"/>
      <line x1="0" y1="-172" x2="0" y2="172" stroke="var(--rule)" stroke-width="1"/>
      <text x="166" y="-5" text-anchor="end" fill="var(--ink-muted)" font-size="9.5" font-family="var(--font-mono)">0° 春分向</text>
      <text x="-166" y="-5" text-anchor="start" fill="var(--ink-muted)" font-size="9.5" font-family="var(--font-mono)">180°</text>
      <text x="5" y="-160" fill="var(--ink-muted)" font-size="9.5" font-family="var(--font-mono)">90°</text>
    `;

    // Center: Sun + (in outer view) magnified Solar Photosphere (1 R_sun = 16px) & live SSB vector
    let centerVisual = `
      <circle r="11" fill="var(--cos-solar)" fill-opacity="0.22" stroke="var(--cos-solar)" stroke-width="1.3"/>
      <circle r="4.5" fill="var(--cos-solar)"/>
    `;
    if (!isInner) {
      const sunRpx = 14;
      const bScale = sunRpx; // 1 R_sun = 14px
      const bx = Math.cos(-snap.barycenter.lon * Math.PI / 180) * Math.min(2.6, snap.barycenter.distSolarRadii) * bScale;
      const by = Math.sin(-snap.barycenter.lon * Math.PI / 180) * Math.min(2.6, snap.barycenter.distSolarRadii) * bScale;
      centerVisual = `
        <circle r="${sunRpx}" fill="var(--cos-solar)" fill-opacity="0.18" stroke="var(--cos-solar)" stroke-width="1.2"/>
        <circle r="2.2" fill="var(--cos-solar)"/>
        <line x1="0" y1="0" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="var(--cos-bary)" stroke-width="1.8"/>
        <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="4" fill="var(--cos-bary)" stroke="var(--bg-page)" stroke-width="1.2"/>
        <text x="${(bx + 7).toFixed(1)}" y="${(by - 5).toFixed(1)}" fill="var(--cos-bary)" font-size="9.5" font-family="var(--font-mono)">SSB ${snap.barycenter.distSolarRadii.toFixed(2)}R☉</text>
      `;
    }

    // Planet nodes (counter-clockwise astronomical convention: angle = -helioLon)
    const earth = snap.planets.find(p => p.key === 'earth');
    const nodes = visibleKeys.map(k => {
      const p = snap.planets.find(x => x.key === k);
      if (!p) return '';
      const r = radiusMap[k];
      const rad = -p.helioLon * Math.PI / 180;
      const x = r * Math.cos(rad);
      const y = r * Math.sin(rad);
      const isSelected = state.selectedPlanet === k;
      const dotR = k === 'jupiter' ? 7 : k === 'saturn' ? 6 : k === 'earth' ? 5.8 : 5;
      const extraRing = k === 'saturn'
        ? `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="12" ry="4" transform="rotate(-22 ${x.toFixed(1)} ${y.toFixed(1)})" fill="none" stroke="${p.color}" stroke-width="1.2"/>`
        : k === 'uranus'
          ? `<line x1="${(x - 8).toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + 8).toFixed(1)}" y2="${y.toFixed(1)}" stroke="${p.color}" stroke-width="1.1" opacity="0.8"/>`
          : '';
      const retroHalo = p.retrograde
        ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${dotR + 5}" fill="none" stroke="var(--cos-eclipse)" stroke-width="1.2" stroke-dasharray="2 2"/>`
        : '';
      const selHalo = isSelected
        ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${dotR + 8}" fill="none" stroke="var(--gold)" stroke-width="1.4"/>`
        : '';
      const labelDx = x >= 0 ? (dotR + 11) : -(dotR + 11);
      const anchor = x >= 0 ? 'start' : 'end';
      return `<g class="cos-planet-node" data-pick-planet="${k}" tabindex="0" role="button" aria-label="${esc(p.name)}">
        ${selHalo}${retroHalo}${extraRing}
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${dotR}" fill="${p.color}" stroke="var(--bg-page)" stroke-width="1.4"/>
        <text x="${(x + labelDx).toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${anchor}" fill="var(--ink-primary)" font-size="11" font-family="var(--font-serif-cn)">${esc(p.symbol)} ${esc(p.name.split('（')[0])}</text>
      </g>`;
    }).join('');

    // Earth-Sun vector in inner view
    let earthLine = '';
    if (isInner && earth) {
      const er = radiusMap.earth;
      const rad = -earth.helioLon * Math.PI / 180;
      earthLine = `<line x1="0" y1="0" x2="${(er * Math.cos(rad)).toFixed(1)}" y2="${(er * Math.sin(rad)).toFixed(1)}" stroke="var(--cos-lunar)" stroke-opacity="0.35" stroke-dasharray="3 3"/>`;
    }

    return `<svg class="cos-orrery-svg" viewBox="-182 -182 364 364" role="img" aria-label="实时太阳系日心轨道图">
      ${axes}${gridCircles}${earthLine}${centerVisual}${nodes}
    </svg>`;
  }

  function renderSolarArcSVG(solar) {
    const W = 420, H = 186, padL = 38, padR = 14, padT = 26, padB = 26;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const xOf = h => padL + (h / 24) * plotW;
    const yOf = alt => padT + ((90 - alt) / 180) * plotH;

    const y0 = yOf(0);
    const y16 = yOf(16);
    const yM18 = yOf(-18);

    const pts = solar.curve.map(pt => `${xOf(pt.solarHour).toFixed(1)},${yOf(pt.altitude).toFixed(1)}`).join(' ');
    const curX = xOf(solar.trueSolarHour);
    const curY = yOf(solar.altitude);

    const blueBand = `<rect x="${padL}" y="${y16.toFixed(1)}" width="${(plotW / 2).toFixed(1)}" height="${(y0 - y16).toFixed(1)}" fill="var(--cos-solar)" fill-opacity="0.16"/>`;
    const nightBand = `<rect x="${padL}" y="${yM18.toFixed(1)}" width="${plotW}" height="${(padT + plotH - yM18).toFixed(1)}" fill="var(--cos-bary)" fill-opacity="0.09"/>`;

    const ticks = [0, 6, 12, 18, 24].map(h => {
      const x = xOf(h).toFixed(1);
      return `<line x1="${x}" y1="${padT}" x2="${x}" y2="${padT + plotH}" stroke="var(--rule)" stroke-dasharray="2 3"/>
        <text x="${x}" y="${H - 7}" text-anchor="middle" fill="var(--ink-muted)" font-size="10" font-family="var(--font-mono)">${pad2(h)}:00</text>`;
    }).join('');

    return `<svg class="cos-solar-arc-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="24小时真太阳高度角曲线">
      <rect x="${padL}" y="6" width="10" height="8" fill="var(--cos-solar)" fill-opacity="0.45" stroke="var(--cos-solar)" stroke-width="0.7"/>
      <text x="${padL + 15}" y="13.5" fill="var(--ink-secondary)" font-size="10">阴影带：上午 0°–16° 蓝移锚定窗</text>
      <text x="${W - padR}" y="13.5" text-anchor="end" fill="var(--ink-muted)" font-size="10" font-family="var(--font-mono)">横轴：当地真太阳时</text>
      ${blueBand}${nightBand}${ticks}
      <line x1="${padL}" y1="${y0.toFixed(1)}" x2="${W - padR}" y2="${y0.toFixed(1)}" stroke="var(--gold-hairline)" stroke-width="1.2"/>
      <line x1="${padL}" y1="${yM18.toFixed(1)}" x2="${W - padR}" y2="${yM18.toFixed(1)}" stroke="var(--rule-strong)" stroke-dasharray="3 3"/>
      <text x="${padL - 6}" y="${(y0 + 3).toFixed(1)}" text-anchor="end" fill="var(--gold)" font-size="9.5" font-family="var(--font-mono)">0°</text>
      <text x="${padL - 6}" y="${(yM18 + 6).toFixed(1)}" text-anchor="end" fill="var(--ink-muted)" font-size="9" font-family="var(--font-mono)">-18°</text>
      <polyline fill="none" stroke="var(--cos-solar)" stroke-width="2" points="${pts}"/>
      <line x1="${curX.toFixed(1)}" y1="${padT}" x2="${curX.toFixed(1)}" y2="${padT + plotH}" stroke="var(--gold)" stroke-opacity="0.45" stroke-dasharray="2 2"/>
      <circle cx="${curX.toFixed(1)}" cy="${curY.toFixed(1)}" r="6" fill="var(--cos-solar)" stroke="var(--bg-page)" stroke-width="2"/>
    </svg>`;
  }

  function renderMoonDiscSVG(phaseAngle) {
    const r = 28;
    const rad = phaseAngle * Math.PI / 180;
    const rx = Math.abs(Math.cos(rad)) * r;
    const waxing = phaseAngle <= 180;
    const gibbous = phaseAngle > 90 && phaseAngle < 270;
    // Right semicircle lit when waxing, left when waning
    const outerSweep = waxing ? 1 : 0;
    const innerSweep = waxing ? (gibbous ? 1 : 0) : (gibbous ? 0 : 1);
    const litPath = `M 0 ${-r} A ${r} ${r} 0 0 ${outerSweep} 0 ${r} A ${rx.toFixed(2)} ${r} 0 0 ${innerSweep} 0 ${-r} Z`;
    return `<svg class="cos-moon-svg" viewBox="-34 -34 68 68" aria-hidden="true">
      <circle r="${r}" fill="color-mix(in srgb, var(--ink-muted) 16%, var(--bg-page))" stroke="var(--rule-strong)" stroke-width="1.2"/>
      <path d="${litPath}" fill="var(--cos-lunar)" fill-opacity="0.88"/>
      <circle r="${r}" fill="none" stroke="var(--gold-hairline)" stroke-width="1"/>
    </svg>`;
  }

  function renderAlgolSVG(algol) {
    // Center primary minimum at x = 0.5 (phase offset +0.5) so the V-dip is visually iconic
    const W = 320, H = 92, padX = 14, padY = 12;
    const plotW = W - padX * 2, plotH = H - padY * 2 - 14;
    const pts = [];
    for (let i = 0; i <= 120; i++) {
      const u = i / 120;
      const phi = (u + 0.5) % 1;
      const mag = algol.magnitudeAtPhase(phi); // 2.12 (bright) .. 3.39 (dim)
      const x = padX + u * plotW;
      const y = padY + ((mag - 2.0) / 1.55) * plotH;
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    const curU = (algol.phase + 0.5) % 1;
    const curX = padX + curU * plotW;
    const curY = padY + ((algol.magnitude - 2.0) / 1.55) * plotH;
    return `<svg class="cos-algol-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="大陵五 2.867 天食变光变曲线">
      <line x1="${padX}" y1="${(padY + plotH).toFixed(1)}" x2="${W - padX}" y2="${(padY + plotH).toFixed(1)}" stroke="var(--rule)"/>
      <line x1="${(W / 2).toFixed(1)}" y1="${padY}" x2="${(W / 2).toFixed(1)}" y2="${(padY + plotH).toFixed(1)}" stroke="var(--cos-eclipse)" stroke-opacity="0.4" stroke-dasharray="2 3"/>
      <polyline fill="none" stroke="var(--cos-eclipse)" stroke-width="1.8" points="${pts.join(' ')}"/>
      <circle cx="${curX.toFixed(1)}" cy="${curY.toFixed(1)}" r="4.8" fill="var(--gold-bright)" stroke="var(--bg-page)" stroke-width="1.5"/>
      <text x="${(W / 2).toFixed(1)}" y="${H - 3}" text-anchor="middle" fill="var(--ink-muted)" font-size="9.5" font-family="var(--font-mono)">主食极小 (3.39等 · ±4.9h)</text>
    </svg>`;
  }

  function renderSolarCycleSVG(sc) {
    const W = 320, H = 86, padX = 14, padY = 10;
    const plotW = W - padX * 2, plotH = H - padY * 2 - 14;
    const pts = [];
    for (let i = 0; i <= 80; i++) {
      const p = i / 80;
      const xRatio = p / 0.42;
      const act = Math.max(0, Math.min(1, Math.pow(xRatio, 2.3) * Math.exp(2.3 * (1 - xRatio))));
      pts.push(`${(padX + p * plotW).toFixed(1)},${(padY + (1 - act) * plotH).toFixed(1)}`);
    }
    const curX = padX + sc.phase * plotW;
    const curY = padY + (1 - sc.activityIndex) * plotH;
    return `<svg class="cos-cycle-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="太阳黑子 11 年活动曲线">
      <line x1="${padX}" y1="${(padY + plotH).toFixed(1)}" x2="${W - padX}" y2="${(padY + plotH).toFixed(1)}" stroke="var(--rule)"/>
      <polyline fill="none" stroke="var(--cos-space)" stroke-width="1.8" points="${pts.join(' ')}"/>
      <circle cx="${curX.toFixed(1)}" cy="${curY.toFixed(1)}" r="4.8" fill="var(--cos-solar)" stroke="var(--bg-page)" stroke-width="1.5"/>
      <text x="${padX}" y="${H - 3}" fill="var(--ink-muted)" font-size="9.5" font-family="var(--font-mono)">第 ${sc.cycleNum} 周极小</text>
      <text x="${W - padX}" y="${H - 3}" text-anchor="end" fill="var(--ink-muted)" font-size="9.5" font-family="var(--font-mono)">11 年周期</text>
    </svg>`;
  }

  /* =========================================
     HARMONIC SIGIL SVG GENERATOR (5 REAL ASTROPHYSICS ENGINES)
     ========================================= */
  function buildSigilSVG(snap, standalone = false) {
    const EPH = getEph();
    const ink = standalone ? '#ede6d6' : 'var(--ink-primary)';
    const gold = standalone ? '#c8b07a' : 'var(--gold)';
    const accent = standalone ? '#7eb8c9' : 'var(--cos-lunar)';
    const warm = standalone ? '#e5b869' : 'var(--cos-solar)';
    const crimson = standalone ? '#cf7a63' : 'var(--cos-eclipse)';
    const bg = standalone ? '#0b0c10' : 'transparent';

    const ticks = Array.from({ length: 72 }, (_, i) => {
      const a = i * 5;
      const len = i % 6 === 0 ? 11 : 5;
      return `<line x1="0" y1="-186" x2="0" y2="${-186 + len}" transform="rotate(${a})" stroke="${gold}" stroke-opacity="${i % 6 === 0 ? '0.68' : '0.32'}" stroke-width="${i % 6 === 0 ? '1.1' : '0.7'}"/>`;
    }).join('');

    let innerContent = '';
    let caption = '';

    if (state.sigilMode === 'synodic') {
      const preset = SYNODIC_PRESETS.find(p => p.id === state.sigilPreset) || SYNODIC_PRESETS[0];
      const mandala = EPH.generateSynodicMandala(preset.a, preset.b, state.sigilSteps, preset.cycles);
      const scale = 1.48;
      const lines = mandala.chords.map((c, idx) => {
        const op = (0.16 + 0.34 * (idx / mandala.chords.length)).toFixed(2);
        return `<line x1="${(c.x1 * scale).toFixed(1)}" y1="${(c.y1 * scale).toFixed(1)}" x2="${(c.x2 * scale).toFixed(1)}" y2="${(c.y2 * scale).toFixed(1)}" stroke="${gold}" stroke-opacity="${op}" stroke-width="0.72"/>`;
      }).join('');
      innerContent = `
        <circle r="${(mandala.rOuter * scale).toFixed(1)}" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="1"/>
        <circle r="${(mandala.rInner * scale).toFixed(1)}" fill="none" stroke="${warm}" stroke-opacity="0.55" stroke-width="1"/>
        ${lines}
        <circle r="4.5" fill="${warm}"/>
      `;
      caption = `${preset.label} · ${state.sigilSteps} 条连线`;
    } else if (state.sigilMode === 'roche') {
      const m = state.sigilWaveM;
      const amp = state.sigilWaveAmp;
      const hexPts = [];
      for (let i = 0; i <= 360; i += 2) {
        const th = i * Math.PI / 180;
        const r = 92 + amp * Math.cos(m * th);
        hexPts.push(`${(r * Math.cos(th)).toFixed(1)},${(r * Math.sin(th)).toFixed(1)}`);
      }
      const hexInner = [];
      for (let i = 0; i <= 360; i += 2) {
        const th = i * Math.PI / 180;
        const r = 64 + (amp * 0.65) * Math.cos(m * th + Math.PI / m);
        hexInner.push(`${(r * Math.cos(th)).toFixed(1)},${(r * Math.sin(th)).toFixed(1)}`);
      }
      innerContent = `
        <circle r="154" fill="none" stroke="${gold}" stroke-width="14" stroke-opacity="0.14"/>
        <circle r="144" fill="none" stroke="${gold}" stroke-dasharray="3 3" stroke-opacity="0.55"/>
        <circle r="134" fill="none" stroke="${crimson}" stroke-width="1.3" stroke-dasharray="6 4"/>
        <circle r="118" fill="none" stroke="${gold}" stroke-width="9" stroke-opacity="0.18"/>
        <polygon fill="${accent}" fill-opacity="0.08" stroke="${warm}" stroke-width="1.6" points="${hexPts.join(' ')}"/>
        <polygon fill="none" stroke="${accent}" stroke-width="1.1" stroke-opacity="0.8" points="${hexInner.join(' ')}"/>
        <circle r="22" fill="${gold}" fill-opacity="0.15" stroke="${gold}" stroke-width="1"/>
      `;
      caption = `洛希极限环 & 北极驻波 m=${m} · 振幅 ${amp}`;
    } else if (state.sigilMode === 'algol-seal') {
      const pts = [];
      for (let i = 0; i <= 360; i += 2) {
        const phi = i / 360;
        const mag = snap.algol.magnitudeAtPhase(phi); // 2.12..3.39
        // Brighter -> larger radius; primary eclipse carves a deep inward notch at top (-90 deg)
        const r = 148 - (mag - 2.12) * 68;
        const th = (phi * 2 * Math.PI) - Math.PI / 2;
        pts.push(`${(r * Math.cos(th)).toFixed(1)},${(r * Math.sin(th)).toFixed(1)}`);
      }
      const curTh = (snap.algol.phase * 2 * Math.PI) - Math.PI / 2;
      const curR = 148 - (snap.algol.magnitude - 2.12) * 68;
      innerContent = `
        <circle r="148" fill="none" stroke="${gold}" stroke-opacity="0.3" stroke-dasharray="2 4"/>
        <circle r="62" fill="none" stroke="${crimson}" stroke-opacity="0.45" stroke-dasharray="3 3"/>
        <line x1="0" y1="-162" x2="0" y2="162" stroke="${gold}" stroke-opacity="0.25"/>
        <polygon fill="${crimson}" fill-opacity="0.12" stroke="${crimson}" stroke-width="1.8" points="${pts.join(' ')}"/>
        <circle cx="${(curR * Math.cos(curTh)).toFixed(1)}" cy="${(curR * Math.sin(curTh)).toFixed(1)}" r="6" fill="${warm}" stroke="${ink}" stroke-width="1.4"/>
        <circle r="12" fill="none" stroke="${gold}" stroke-width="1.1"/>
        <circle cx="-18" cy="0" r="5" fill="${accent}"/><circle cx="18" cy="0" r="8" fill="${crimson}" fill-opacity="0.7"/>
      `;
      caption = `大陵五 β Persei 2.8673 天极坐标食变光变印`;
    } else if (state.sigilMode === 'tidal-wave') {
      const pts = [];
      for (let i = 0; i <= 360; i += 1.5) {
        const th = i * Math.PI / 180;
        const m2 = Math.cos(2 * th);
        const s2 = 0.46 * Math.cos(2 * th + (snap.lunar.phaseAngle * 2 * Math.PI / 180));
        const anomalistic = 0.16 * Math.cos(3 * th);
        const r = 104 + 34 * (m2 * 0.65 + s2 * 0.55 + anomalistic);
        pts.push(`${(r * Math.cos(th - Math.PI / 2)).toFixed(1)},${(r * Math.sin(th - Math.PI / 2)).toFixed(1)}`);
      }
      innerContent = `
        <circle r="144" fill="none" stroke="${accent}" stroke-opacity="0.3" stroke-dasharray="2 4"/>
        <circle r="104" fill="none" stroke="${gold}" stroke-opacity="0.45"/>
        <circle r="64" fill="none" stroke="${accent}" stroke-opacity="0.25"/>
        <polygon fill="${accent}" fill-opacity="0.12" stroke="${accent}" stroke-width="1.7" points="${pts.join(' ')}"/>
        <circle r="22" fill="${accent}" fill-opacity="0.18" stroke="${warm}" stroke-width="1.2"/>
      `;
      caption = `M2 + S2 潮汐干涉印 · 当前综合势 ${snap.lunar.combinedTide.toFixed(2)}×`;
    } else {
      const kh = EPH.keplerHarmonic(state.sigilKeplerPlanet);
      const a = 128;
      const eVisual = Math.min(0.72, Math.max(0.12, kh.e * 2.6));
      const b = a * Math.sqrt(1 - eVisual * eVisual);
      const c = a * eVisual;
      const sectorLines = Array.from({ length: 12 }, (_, i) => {
        const E = (i / 12) * Math.PI * 2;
        const px = a * Math.cos(E) - c;
        const py = b * Math.sin(E);
        return `<line x1="0" y1="0" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="${gold}" stroke-opacity="0.35" stroke-width="0.9"/>
          <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2.6" fill="${warm}"/>`;
      }).join('');
      innerContent = `
        <ellipse cx="${(-c).toFixed(1)}" cy="0" rx="${a}" ry="${b.toFixed(1)}" fill="${gold}" fill-opacity="0.06" stroke="${gold}" stroke-width="1.6"/>
        ${sectorLines}
        <circle cx="0" cy="0" r="8" fill="${warm}" stroke="${ink}" stroke-width="1.2"/>
        <circle cx="${(a - c).toFixed(1)}" cy="0" r="5" fill="${crimson}"/>
        <circle cx="${(-a - c).toFixed(1)}" cy="0" r="4.2" fill="${accent}"/>
        <text x="${(a - c).toFixed(1)}" y="-11" text-anchor="middle" fill="${crimson}" font-size="10" font-family="var(--font-mono)">近日 ${kh.periHz.toFixed(0)}Hz</text>
        <text x="${(-a - c).toFixed(1)}" y="-11" text-anchor="middle" fill="${accent}" font-size="10" font-family="var(--font-mono)">远日 ${kh.aphHz.toFixed(0)}Hz</text>
      `;
      caption = `开普勒《世界的和谐》· ${kh.name} e=${kh.e.toFixed(4)} · ω比 ${kh.omegaRatio.toFixed(3)}`;
    }

    const inscription = state.sigilInscription.trim();
    const rimText = inscription
      ? `<defs><path id="cosSigilRim" d="M 0,-196 A 196,196 0 1,1 -0.1,-196 Z"/></defs>
         <text fill="${gold}" font-size="11.5" letter-spacing="3.5" font-family="Georgia, serif">
           <textPath href="#cosSigilRim" startOffset="50%" text-anchor="middle">${esc(inscription)} · ${esc(caption)}</textPath>
         </text>`
      : `<text x="0" y="203" text-anchor="middle" fill="${gold}" font-size="10.5" letter-spacing="1.2" font-family="monospace">${esc(caption)}</text>`;

    return `<svg id="cosSigilSvg" class="cos-sigil-svg" xmlns="http://www.w3.org/2000/svg" viewBox="-214 -214 428 428" role="img" aria-label="${esc(caption)}">
      ${standalone ? `<rect x="-214" y="-214" width="428" height="428" fill="${bg}"/>` : ''}
      <circle r="186" fill="none" stroke="${gold}" stroke-opacity="0.6" stroke-width="1.2"/>
      <circle r="172" fill="none" stroke="${gold}" stroke-opacity="0.32" stroke-width="0.9"/>
      ${ticks}
      ${innerContent}
      ${rimText}
    </svg>`;
  }

  /* =========================================
     TAB RENDERERS
     ========================================= */
  function renderClockTab(snap) {
    const cityOpts = CITIES.map(c => `<option value="${c.id}" ${c.id === state.cityId ? 'selected' : ''}>${esc(c.name)} (${c.lat.toFixed(1)}°N)</option>`).join('');
    const selPlanet = snap.planets.find(p => p.key === state.selectedPlanet) || snap.planets.find(p => p.key === 'earth');
    const retroList = snap.planets.filter(p => p.retrograde || p.stationary);

    const noaaReadout = state.noaa.status === 'ok'
      ? `<strong>NOAA 实测 Kp = ${state.noaa.kp}</strong>（${state.noaa.kp >= 5 ? 'G1+ 地磁暴活跃' : state.noaa.kp >= 4 ? '地磁活跃' : '地磁平静'} · ${esc(state.noaa.time)} UTC）`
      : state.noaa.status === 'loading'
        ? '正在请求 NOAA SWPC 实时地磁数据…'
        : state.noaa.status === 'error'
          ? `离线或网络受限：已自动回退至本地太阳周期模型（${esc(state.noaa.note)}）`
          : '当前使用零外网太阳周期基线；可按需拉取 NOAA 实时 Kp 地磁遥测。';

    return `
      <div class="cos-control-bar">
        <div class="cos-ctrl-group">
          <span class="cos-ctrl-label">观测时刻（${formatTzLabel(activeCity().tz)}）</span>
          <input type="datetime-local" id="cosDateTime" class="cos-input" value="${formatDateTimeLocal(state.timestampMs)}" aria-label="观测日期与时间" />
          <span class="cos-ctrl-label">坐标</span>
          <select id="cosCitySelect" class="cos-select" aria-label="选择观测城市">${cityOpts}</select>
          <button type="button" class="cos-btn" id="cosNowBtn">回到此刻</button>
        </div>
        <div class="cos-step-row" aria-label="时间步进">
          <button type="button" class="cos-step-btn" data-step-hours="-168">−7日</button>
          <button type="button" class="cos-step-btn" data-step-hours="-24">−1日</button>
          <button type="button" class="cos-step-btn" data-step-hours="-6">−6时</button>
          <button type="button" class="cos-step-btn" data-step-hours="6">+6时</button>
          <button type="button" class="cos-step-btn" data-step-hours="24">+1日</button>
          <button type="button" class="cos-step-btn" data-step-hours="168">+7日</button>
          <button type="button" class="cos-step-btn" data-step-hours="708.7">+1朔望月</button>
        </div>
      </div>

      <div class="cos-deck-2">
        <!-- Left: Live Heliocentric Orrery + SSB -->
        <section class="cos-panel">
          <div class="cos-panel-head">
            <div>
              <h2 class="cos-panel-title">日心实时天象仪与太阳系质心（SSB）</h2>
              <p class="cos-panel-sub">JPL J2000 开普勒数值解 · 点选行星查看三维日距、地距与视运动状态</p>
            </div>
            <div class="cos-seg" role="group" aria-label="切换内外太阳系视图">
              <button type="button" data-orrery="inner" class="${state.orreryMode === 'inner' ? 'is-active' : ''}">内太阳系</button>
              <button type="button" data-orrery="outer" class="${state.orreryMode === 'outer' ? 'is-active' : ''}">外太阳系 + 质心</button>
            </div>
          </div>

          <div class="cos-orrery-wrap">
            ${renderOrrerySVG(snap)}
            <div class="cos-orrery-inspector">
              <div class="cos-kv">
                <span>选中天体</span>
                <strong class="is-serif">${esc(selPlanet.symbol)} ${esc(selPlanet.name.split('（')[0])}</strong>
              </div>
              <div class="cos-kv">
                <span>日距 r / 地距 Δ</span>
                <strong>${selPlanet.r.toFixed(3)} / ${selPlanet.key === 'earth' ? '0.000' : selPlanet.delta.toFixed(3)} AU</strong>
              </div>
              <div class="cos-kv">
                <span>日心黄经 / 视速</span>
                <strong>${selPlanet.helioLon.toFixed(1)}° / ${selPlanet.key === 'earth' ? '基准' : `${selPlanet.dailySpeed >= 0 ? '+' : ''}${selPlanet.dailySpeed.toFixed(2)}°/d`}</strong>
              </div>
              <div class="cos-kv">
                <span>动力学状态</span>
                <strong class="is-serif">${esc(selPlanet.synodicLabel)}</strong>
              </div>
            </div>
            <div class="cos-contrast-strip" style="width:100%;">
              <strong>太阳系质心实时偏移：${snap.barycenter.distSolarRadii.toFixed(2)} R☉</strong>（${snap.barycenter.outsideSun ? '此刻质心落在太阳实体之外的太空中' : '此刻质心位于太阳光球层之内'}，方向 ${snap.barycenter.lon.toFixed(1)}°）· 木土夹角 ${snap.resonances.jupSatSep.toFixed(1)}°（${esc(snap.resonances.jupSatPhaseLabel)}）
            </div>
          </div>
        </section>

        <!-- Right: Layer 1 Photobiological Solar Window -->
        <section class="cos-panel">
          <div class="cos-panel-head">
            <div>
              <h2 class="cos-panel-title">第一层 · 光生物太阳窗（取代行星时）</h2>
              <p class="cos-panel-sub">真太阳时 ${formatSolarHour(snap.solar.trueSolarHour)} · ${esc(snap.solar.seasonName)}</p>
            </div>
            ${layerBadge('physical')}
          </div>

          ${renderSolarArcSVG(snap.solar)}

          <div class="cos-window-callout">
            <div class="cos-window-name">${esc(snap.solar.windowName)}</div>
            <div class="cos-window-tag">${esc(snap.solar.windowTag)}</div>
            <p class="cos-window-desc">${esc(snap.solar.windowGuidance)}</p>
          </div>

          <div class="cos-metrics-grid">
            <div class="cos-metric-cell">
              <span>太阳高度角 / 方位角</span>
              <strong>${snap.solar.altitude >= 0 ? '+' : ''}${snap.solar.altitude.toFixed(1)}° / ${snap.solar.azimuth.toFixed(0)}°</strong>
            </div>
            <div class="cos-metric-cell">
              <span>太阳赤纬 δ☉ / 黄经 λ☉</span>
              <strong>${snap.solar.delta >= 0 ? '+' : ''}${snap.solar.delta.toFixed(2)}° / ${snap.solar.sunLon.toFixed(1)}°</strong>
            </div>
            <div class="cos-metric-cell">
              <span>当日昼长 / 每日变率</span>
              <strong>${snap.solar.dayLengthHours.toFixed(2)}h (${snap.solar.dayLengthDeltaMin >= 0 ? '+' : ''}${snap.solar.dayLengthDeltaMin.toFixed(1)} 分/日)</strong>
            </div>
            <div class="cos-metric-cell">
              <span>日地实距 / 太阳总辐照</span>
              <strong>${snap.solar.earthDistanceAU.toFixed(4)} AU (${Math.round(snap.solar.irradianceWm2)} W/m²)</strong>
            </div>
          </div>

          <div class="cos-contrast-strip">
            <strong>古典迦勒底对照</strong>：此刻按传统七曜算法为「${esc(snap.solar.classicalContrast.dayRuler)}日 · 第 ${snap.solar.classicalContrast.hourNumber} 时（${esc(snap.solar.classicalContrast.hourRuler)}时）」。该序列源于 <code>gcd(24, 7) = 1</code> 的数论互质巧合；新典废除强制塞星，改以真实太阳高度角与光生物节律窗择时。
          </div>
        </section>
      </div>

      <!-- Lower 3 Layers: Tidal, Algol & Resonance, Space Weather -->
      <div class="cos-deck-3">
        <section class="cos-panel">
          <div class="cos-panel-head">
            <div>
              <h3 class="cos-panel-title">第二层 · 地月潮汐势</h3>
              <p class="cos-panel-sub">M2 + S2 半日潮叠加 · 1/r³ 实距修正</p>
            </div>
            ${layerBadge('physical')}
          </div>
          <div class="cos-lunar-row">
            ${renderMoonDiscSVG(snap.lunar.phaseAngle)}
            <div style="flex:1;min-width:0;">
              <div style="font-size:17px;font-weight:500;color:var(--ink-primary);">${esc(snap.lunar.phaseName)}</div>
              <div style="font-size:12.5px;color:var(--ink-muted);margin-top:3px;">照度 ${Math.round(snap.lunar.illumination * 100)}% · 月距 ${Math.round(snap.lunar.distanceKm).toLocaleString('en-US')} km</div>
              <div style="font-size:12.5px;color:var(--cos-lunar);margin-top:4px;">${esc(snap.lunar.apsisState)} · 单月因子 ${snap.lunar.lunarTideFactor.toFixed(2)}×</div>
            </div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--ink-secondary);margin-bottom:6px;">
              <span>综合潮汐势</span>
              <strong style="font-family:var(--font-mono);color:var(--ink-primary);">${snap.lunar.combinedTide.toFixed(2)}×（${esc(snap.lunar.tidalRegime.split('（')[0])}）</strong>
            </div>
            <div class="cos-meter"><div class="cos-meter-fill" style="width:${snap.lunar.tidePct.toFixed(1)}%"></div></div>
            <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--ink-muted);margin-top:4px;font-family:var(--font-mono);">
              <span>0.38× 远地小潮</span><span>1.00× 均值</span><span>1.68× 近地大潮</span>
            </div>
          </div>
        </section>

        <section class="cos-panel">
          <div class="cos-panel-head">
            <div>
              <h3 class="cos-panel-title">第三层 · 大陵五食变与视逆行</h3>
              <p class="cos-panel-sub">β Persei 2.8673d 双星掩蔽 · 客观短周期锚</p>
            </div>
            ${snap.algol.inEclipse ? '<span class="cos-badge is-alert">主食进行中</span>' : layerBadge('harmonic')}
          </div>
          ${renderAlgolSVG(snap.algol)}
          <div style="font-size:13px;line-height:1.75;color:var(--ink-secondary);">
            <div>当前状态：<strong style="color:var(--ink-primary);">${esc(snap.algol.statusLabel)}</strong>（目视 ~${snap.algol.magnitude.toFixed(2)} 等）</div>
            <div>距下次主食极小：<strong style="font-family:var(--font-mono);color:var(--gold-bright);">${snap.algol.nextMinHours.toFixed(1)} 小时</strong>（${formatZhDate(snap.algol.nextMinDate)}）</div>
            <div style="margin-top:6px;">当前视逆行 / 留位天体：${retroList.length ? retroList.map(p => `<span class="cos-state-pill ${p.stationary ? 'is-stat' : 'is-retro'}">${esc(p.name.split('（')[0])} ${p.stationary ? '留位' : '视逆行'}</span>`).join(' ') : '<span style="color:var(--ink-muted);">八大行星全员顺行</span>'}</div>
          </div>
        </section>

        <section class="cos-panel">
          <div class="cos-panel-head">
            <div>
              <h3 class="cos-panel-title">第四层 · 空间天气与太阳周期</h3>
              <p class="cos-panel-sub">第 ${snap.solarCycle.cycleNum} 太阳周期 · ${esc(snap.solarCycle.halePolarity)}</p>
            </div>
            ${layerBadge('physical')}
          </div>
          ${renderSolarCycleSVG(snap.solarCycle)}
          <div style="font-size:13px;line-height:1.7;color:var(--ink-secondary);">
            <div>阶段：<strong style="color:var(--ink-primary);">${esc(snap.solarCycle.phaseLabel)}</strong>（估算月均黑子数 ~${snap.solarCycle.estSunspotNumber}）</div>
          </div>
          <div class="cos-noaa-box">
            <div class="cos-noaa-status">${noaaReadout}</div>
            <button type="button" class="cos-btn" id="cosFetchNoaaBtn">${state.noaa.status === 'loading' ? '拉取中…' : '拉取 NOAA 实时 Kp'}</button>
          </div>
        </section>
      </div>

      <!-- Full Kinematic Ephemeris Table -->
      <div class="cos-table-wrap">
        <table class="cos-table">
          <thead>
            <tr>
              <th>天体</th>
              <th>日心黄经</th>
              <th>日心黄纬</th>
              <th>日距 r (AU)</th>
              <th>地距 Δ (AU)</th>
              <th>地心视黄经</th>
              <th>视速度 (°/日)</th>
              <th>实时动力学相位</th>
            </tr>
          </thead>
          <tbody>
            ${snap.planets.map(p => `
              <tr>
                <td><strong style="color:${p.color};margin-right:6px;">${esc(p.symbol)}</strong>${esc(p.name)}</td>
                <td class="num">${p.helioLon.toFixed(2)}°</td>
                <td class="num">${p.helioLat >= 0 ? '+' : ''}${p.helioLat.toFixed(2)}°</td>
                <td class="num">${p.r.toFixed(4)}</td>
                <td class="num">${p.key === 'earth' ? '—' : p.delta.toFixed(4)}</td>
                <td class="num">${p.key === 'earth' ? '—' : `${p.geoLon.toFixed(2)}°`}</td>
                <td class="num">${p.key === 'earth' ? '—' : `${p.dailySpeed >= 0 ? '+' : ''}${p.dailySpeed.toFixed(3)}`}</td>
                <td><span class="cos-state-pill ${p.stationary ? 'is-stat' : p.retrograde ? 'is-retro' : ''}">${esc(p.synodicLabel)}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderManifestoTab(data) {
    return `
      <blockquote class="cos-epigraph">${esc(data.epigraph)}</blockquote>

      <div style="margin-bottom:14px;">
        <span class="cosmos-eyebrow">EPISTEMIC ARCHITECTURE</span>
        <h2 style="font-size:24px;font-weight:500;color:var(--ink-primary);">三层诚实本体界限（不混充物理，不搞量子玄学）</h2>
      </div>
      <div class="cos-layers-grid">
        ${data.epistemicLayers.map(layer => `
          <article class="cos-layer-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              ${layerBadge(layer.key)}
              <span style="font-family:var(--font-display);font-style:italic;font-size:14px;color:var(--ink-muted);">${esc(layer.labelEn)}</span>
            </div>
            <h3>${esc(layer.label)}</h3>
            <p>${esc(layer.summary)}</p>
            <ul class="cos-layer-list">
              ${layer.includes.map(item => `<li>${esc(item)}</li>`).join('')}
            </ul>
            <div class="cos-layer-boundary">边界声明：${esc(layer.boundary)}</div>
          </article>
        `).join('')}
      </div>

      <div style="margin-bottom:16px;">
        <span class="cosmos-eyebrow">SEVEN STRUCTURAL RUPTURES</span>
        <h2 style="font-size:24px;font-weight:500;color:var(--ink-primary);">古典七曜体系 → 天体物理重构七大破立</h2>
      </div>
      <div class="cos-rupture-list">
        ${data.ruptures.map((r, idx) => `
          <article class="cos-rupture-card">
            <div class="cos-rupture-head">
              <h3><span style="font-family:var(--font-mono);color:var(--gold);margin-right:10px;">0${idx + 1}</span>${esc(r.title)}</h3>
              ${layerBadge(r.layer)}
            </div>
            <div class="cos-rupture-grid">
              <div class="cos-rupture-col">
                <h4>古典原貌</h4>
                <p>${esc(r.classical)}</p>
              </div>
              <div class="cos-rupture-col">
                <h4>物理学证伪点</h4>
                <p>${esc(r.falsification)}</p>
              </div>
              <div class="cos-rupture-col">
                <h4>保留的真实内核</h4>
                <p>${esc(r.preserved)}</p>
              </div>
              <div class="cos-rupture-col is-new">
                <h4>新典重构方案</h4>
                <p>${esc(r.reconstruction)}</p>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    `;
  }

  function renderCodexTab(data, snap) {
    const isSolar = state.codexScope === 'solar';
    let dossierHtml = '';

    if (isSolar) {
      const body = data.solarBodies.find(b => b.id === state.selectedSolarId) || data.solarBodies[0];
      const live = body.ephemerisKey ? snap.planets.find(p => p.key === body.ephemerisKey) : null;
      const liveStrip = live
        ? `<div class="cos-contrast-strip" style="margin-top:16px;">
             <strong>此刻实时遥测</strong>：日距 ${live.r.toFixed(4)} AU · ${live.key === 'earth' ? `太阳黄经 ${snap.solar.sunLon.toFixed(1)}° · 赤纬 ${snap.solar.delta >= 0 ? '+' : ''}${snap.solar.delta.toFixed(2)}°` : `地距 ${live.delta.toFixed(4)} AU · 日心黄经 ${live.helioLon.toFixed(1)}° · 视速 ${live.dailySpeed >= 0 ? '+' : ''}${live.dailySpeed.toFixed(3)}°/d · ${esc(live.synodicLabel)}`}
           </div>`
        : body.id === 'sun'
          ? `<div class="cos-contrast-strip" style="margin-top:16px;"><strong>此刻实时遥测</strong>：当地太阳高度角 ${snap.solar.altitude >= 0 ? '+' : ''}${snap.solar.altitude.toFixed(1)}° · 太阳辐照 ${Math.round(snap.solar.irradianceWm2)} W/m² · 质心偏移 ${snap.barycenter.distSolarRadii.toFixed(2)} R☉</div>`
          : '';

      dossierHtml = `
        <div class="cos-codex-pills" role="tablist">
          ${data.solarBodies.map(b => `
            <button type="button" class="cos-entity-pill ${b.id === body.id ? 'is-active' : ''}" data-pick-solar="${b.id}">
              <span>${esc(b.symbol)}</span><span>${esc(b.name.split(' · ')[0])}</span>
            </button>
          `).join('')}
        </div>
        <article class="cos-dossier">
          <div class="cos-dossier-head">
            <div class="cos-dossier-title">
              <div class="cos-dossier-sym">${esc(body.symbol)}</div>
              <div>
                <h2>${esc(body.name)}</h2>
                <p>${esc(body.nameEn)} · ${esc(body.tag)}</p>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              ${layerBadge(body.layer)}
              ${body.contrastClassicalDocId ? `<a class="cosmos-back-link" href="#/doc/${encodeURIComponent(body.contrastClassicalDocId)}">对照古典原典 ↗</a>` : ''}
            </div>
          </div>
          ${liveStrip}
          <div class="cos-dossier-metrics">
            ${body.metrics.map(m => `
              <div class="cos-dossier-metric">
                <span>${esc(m.label)}</span>
                <strong>${esc(m.value)}</strong>
              </div>
            `).join('')}
          </div>
          <div class="cos-dossier-compare">
            <div class="cos-dossier-box">
              <h4>古典象意局限</h4>
              <p>${esc(body.classicalCritique)}</p>
            </div>
            <div class="cos-dossier-box is-modern">
              <h4>天体物理重构原型</h4>
              <p>${esc(body.modernArchetype)}</p>
            </div>
          </div>
          <div class="cos-dossier-foot">
            <div><h4>标志性物理奇观</h4><p>${esc(body.keyPhenomenon)}</p></div>
            <div><h4>实作适用议题</h4><p>${esc(body.actionDomains)}</p></div>
            <div><h4>诚实边界与警示</h4><p>${esc(body.caution)}</p></div>
          </div>
        </article>
      `;
    } else {
      const star = data.deepSky.find(s => s.id === state.selectedStarId) || data.deepSky[0];
      const algolNote = star.id === 'algol'
        ? `<div class="cos-contrast-strip" style="margin-top:16px;"><strong>实时大陵五遥测</strong>：当前相位 ${(snap.algol.phase * 100).toFixed(1)}% · ${esc(snap.algol.statusLabel)}（估算 ${snap.algol.magnitude.toFixed(2)} 等）· 距下次主食极小 ${snap.algol.nextMinHours.toFixed(1)} 小时。</div>`
        : '';

      dossierHtml = `
        <div class="cos-codex-pills" role="tablist">
          ${data.deepSky.map(s => `
            <button type="button" class="cos-entity-pill ${s.id === star.id ? 'is-active' : ''}" data-pick-star="${s.id}">
              <span>${esc(s.name.split('（')[0])}</span>
            </button>
          `).join('')}
        </div>
        <article class="cos-dossier">
          <div class="cos-dossier-head">
            <div class="cos-dossier-title">
              <div class="cos-dossier-sym">✦</div>
              <div>
                <h2>${esc(star.name)}</h2>
                <p>${esc(star.nameEn)} · ${esc(star.constellation)}</p>
              </div>
            </div>
            ${layerBadge(star.layer)}
          </div>
          ${algolNote}
          <div class="cos-dossier-metrics">
            <div class="cos-dossier-metric"><span>三维实距</span><strong>${esc(star.distanceLy)}</strong></div>
            <div class="cos-dossier-metric"><span>天体物理类别</span><strong>${esc(star.spectralClass)}</strong></div>
            <div class="cos-dossier-metric"><span>所在天区</span><strong>${esc(star.constellation)}</strong></div>
            <div class="cos-dossier-metric"><span>认知锚定窗口</span><strong>${esc(star.timingCue.split('：')[0])}</strong></div>
          </div>
          <div class="cos-dossier-compare">
            <div class="cos-dossier-box">
              <h4>真实物理引擎</h4>
              <p>${esc(star.physicalEngine)}</p>
            </div>
            <div class="cos-dossier-box is-modern">
              <h4>重构原型内核</h4>
              <p>${esc(star.modernArchetype)}</p>
            </div>
          </div>
          <div class="cos-dossier-foot" style="grid-template-columns:repeat(2,minmax(0,1fr));">
            <div><h4>与古典十五恒星的呼应与分岔</h4><p>${esc(star.classicalEcho)}</p></div>
            <div><h4>现代使用窗口</h4><p>${esc(star.timingCue)}</p></div>
          </div>
        </article>
      `;
    }

    return `
      <div class="cos-codex-bar">
        <div>
          <span class="cosmos-eyebrow">RECONSTRUCTED ARCHETYPES</span>
          <h2 style="font-size:24px;font-weight:500;color:var(--ink-primary);">从真实物理特性长出的星象法典</h2>
        </div>
        <div class="cos-seg" role="group" aria-label="切换太阳系与深空锚点">
          <button type="button" data-codex-scope="solar" class="${isSolar ? 'is-active' : ''}">太阳系十原型 (10)</button>
          <button type="button" data-codex-scope="stars" class="${!isSolar ? 'is-active' : ''}">深空十二锚点 (12)</button>
        </div>
      </div>
      ${dossierHtml}
    `;
  }

  function renderSigilsTab(snap) {
    const EPH = getEph();
    const kh = EPH.keplerHarmonic(state.sigilKeplerPlanet);
    const activePreset = SYNODIC_PRESETS.find(p => p.id === state.sigilPreset) || SYNODIC_PRESETS[0];

    const modeTabs = [
      ['synodic', '轨道会合玫瑰'],
      ['roche', '土星洛希驻波'],
      ['algol-seal', '大陵五食变印'],
      ['tidal-wave', '潮汐干涉波印'],
      ['kepler-tone', '开普勒八度音程']
    ];

    let paramPanel = '';
    if (state.sigilMode === 'synodic') {
      paramPanel = `
        <div class="cos-field">
          <label for="cosSigilPreset">选择行星共振对</label>
          <select id="cosSigilPreset" class="cos-select">
            ${SYNODIC_PRESETS.map(p => `<option value="${p.id}" ${p.id === state.sigilPreset ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}
          </select>
        </div>
        <div class="cos-field">
          <label for="cosSigilSteps"><span>连线密度</span><strong style="font-family:var(--font-mono);">${state.sigilSteps} 弦</strong></label>
          <input type="range" id="cosSigilSteps" class="cos-range" min="60" max="360" step="10" value="${state.sigilSteps}" />
        </div>
        <p style="font-size:13.5px;line-height:1.75;color:var(--ink-secondary);">${esc(activePreset.note)}</p>
      `;
    } else if (state.sigilMode === 'roche') {
      paramPanel = `
        <div class="cos-field">
          <label for="cosWaveM"><span>极地驻波阶数 m（土星实测 m = 6）</span><strong style="font-family:var(--font-mono);">m = ${state.sigilWaveM}</strong></label>
          <input type="range" id="cosWaveM" class="cos-range" min="3" max="12" step="1" value="${state.sigilWaveM}" />
        </div>
        <div class="cos-field">
          <label for="cosWaveAmp"><span>急流驻波振幅</span><strong style="font-family:var(--font-mono);">${state.sigilWaveAmp}</strong></label>
          <input type="range" id="cosWaveAmp" class="cos-range" min="6" max="30" step="1" value="${state.sigilWaveAmp}" />
        </div>
        <p style="font-size:13.5px;line-height:1.75;color:var(--ink-secondary);">外圈红虚线标示洛希极限（d ≈ 2.44 R(ρp/ρm)^(1/3)），进入其内的卫星会被潮汐撕裂成极薄环系；内部六边形再现土星北极喷流驻波。</p>
      `;
    } else if (state.sigilMode === 'algol-seal') {
      paramPanel = `
        <p style="font-size:13.5px;line-height:1.8;color:var(--ink-secondary);">将大陵五 2.8673 天的光变曲线折叠为 360° 极坐标符印：正上方深凹缺口即 10 小时主食掩蔽（亮度骤减三分之二），正下方微凹为次食，金色圆点标示此时此刻的双星相位。</p>
      `;
    } else if (state.sigilMode === 'tidal-wave') {
      paramPanel = `
        <p style="font-size:13.5px;line-height:1.8;color:var(--ink-secondary);">依据你当前在天象仪选定的时刻，实时叠合月球主半日潮（M2）、太阳半日潮（S2）与近/远地点偏心调制波。朔望大潮呈尖锐双瓣张力，弦月小潮趋近圆润低谷。</p>
      `;
    } else {
      paramPanel = `
        <div class="cos-field">
          <label for="cosKeplerPlanet">选择行星（计算真实近日/远日角速度比）</label>
          <select id="cosKeplerPlanet" class="cos-select">
            ${EPH.PLANET_ELEMENTS.map(p => `<option value="${p.key}" ${p.key === state.sigilKeplerPlanet ? 'selected' : ''}>${esc(p.symbol)} ${esc(p.name)}（e = ${p.e0.toFixed(4)}）</option>`).join('')}
          </select>
        </div>
        <div class="cos-metrics-grid">
          <div class="cos-metric-cell"><span>角速度比 ((1+e)/(1−e))²</span><strong>${kh.omegaRatio.toFixed(4)}×</strong></div>
          <div class="cos-metric-cell"><span>音程跨度（音分）</span><strong>${kh.cents.toFixed(0)} cents</strong></div>
          <div class="cos-metric-cell"><span>八度倍频移调</span><strong>↑ ${kh.octaves} 个八度</strong></div>
          <div class="cos-metric-cell"><span>远日 / 中心 / 近日频</span><strong>${kh.aphHz.toFixed(0)} / ${kh.baseHz.toFixed(0)} / ${kh.periHz.toFixed(0)} Hz</strong></div>
        </div>
        <div class="cos-audio-bar">
          <div style="font-size:12.5px;color:var(--ink-secondary);line-height:1.6;">开普勒 1619 年《世界的和谐》真实音程：以轨道频率倍频至听觉区，依次试听远日→均值→近日三音。</div>
          <button type="button" class="cos-btn is-primary" id="cosPlayKeplerBtn">试听轨道谐波</button>
        </div>
      `;
    }

    return `
      <div style="margin-bottom:20px;">
        <span class="cosmos-eyebrow">ORBITAL GEOMETRY & HARMONICS</span>
        <h2 style="font-size:24px;font-weight:500;color:var(--ink-primary);">谐波符印实验室（取代中世纪 Kamea 幻方）</h2>
        <p style="font-size:14px;color:var(--ink-secondary);margin-top:6px;">不再依赖 3×3–9×9 希伯来数阵，直接从引力共振、流体驻波、双星光变与开普勒定律生成可下载的物理几何符印。</p>
      </div>

      <div class="cos-codex-pills">
        ${modeTabs.map(([k, label]) => `
          <button type="button" class="cos-entity-pill ${state.sigilMode === k ? 'is-active' : ''}" data-sigil-mode="${k}">${esc(label)}</button>
        `).join('')}
      </div>

      <div class="cos-sigil-grid">
        <div class="cos-sigil-stage">
          ${buildSigilSVG(snap, false)}
          <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;">
            <button type="button" class="cos-btn is-primary" id="cosExportSvgBtn">导出独立 SVG 符印</button>
            ${state.sigilMode === 'kepler-tone' ? '' : '<button type="button" class="cos-btn" id="cosPlayKeplerBtn">试听当前轨道和弦</button>'}
          </div>
        </div>

        <div class="cos-sigil-controls">
          <div class="cos-panel-head" style="padding-bottom:10px;">
            <div>
              <h3 class="cos-panel-title">几何参数与外环铭文</h3>
              <p class="cos-panel-sub">实时参数化渲染 · 零外部依赖</p>
            </div>
            ${layerBadge('harmonic')}
          </div>
          ${paramPanel}
          <div class="cos-field">
            <label for="cosSigilInscription">外环个人立意铭文（可选，将铭刻在铜版外环）</label>
            <input type="text" id="cosSigilInscription" class="cos-input" style="font-family:var(--font-serif-cn);" maxlength="36" placeholder="例如：守定边界 · 2026 冬至清盘" value="${esc(state.sigilInscription)}" />
          </div>
          <div class="cos-contrast-strip">
            <strong>与古典 Kamea 的区别</strong>：古典幻方把字母硬折进 1–n² 格子连折线；这里每一根线条都来自可复算的天体力学方程——你凝视它时，理性与审美完全一致。
          </div>
        </div>
      </div>
    `;
  }

  function renderProtocolsTab(data, snap) {
    const EPH = getEph();
    const windows = EPH.scanElectionWindows(new Date(state.timestampMs), state.lat, state.lon, state.electionGoal);
    const activeGoal = data.electionGoals.find(g => g.key === state.electionGoal) || data.electionGoals[0];
    const filteredProtos = state.protocolFilter === 'all'
      ? data.protocols
      : data.protocols.filter(p => p.layer === state.protocolFilter);

    return `
      <section class="cos-election-deck">
        <div class="cos-panel-head">
          <div>
            <span class="cosmos-eyebrow" style="margin-bottom:4px;">30-DAY ASTROPHYSICAL ELECTION</span>
            <h2 class="cos-panel-title" style="font-size:21px;">未来 30 天天体物理择时扫描器</h2>
            <p class="cos-panel-sub">基于实时轨道历算扫描未来 30 日（每 12 小时采样），为你筛出最贴合当前议题的 3 个客观窗口</p>
          </div>
          ${layerBadge('cognitive')}
        </div>

        <div class="cos-goal-pills">
          ${data.electionGoals.map(g => `
            <button type="button" class="cos-btn ${g.key === state.electionGoal ? 'is-active' : ''}" data-goal="${g.key}">${esc(g.label)}</button>
          `).join('')}
        </div>
        <p style="font-size:13px;color:var(--ink-muted);margin-bottom:14px;">筛选逻辑：${esc(activeGoal.hint)}（起点：${formatZhDate(new Date(state.timestampMs))}）</p>

        <div class="cos-windows-grid">
          ${windows.map((w, idx) => `
            <article class="cos-win-card">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <span class="cos-win-rank">WINDOW 0${idx + 1}</span>
                <span style="font-family:var(--font-mono);font-size:11.5px;color:var(--cos-lunar);">潮汐 ${w.snap.lunar.combinedTide.toFixed(2)}×</span>
              </div>
              <div class="cos-win-date">${formatZhDate(w.date)}</div>
              <ul class="cos-win-reasons">
                ${w.reasons.map(r => `<li>${esc(r)}</li>`).join('')}
              </ul>
              <button type="button" class="cos-btn" style="margin-top:auto;" data-jump-ms="${w.date.getTime()}">在天象仪检视该刻 ↗</button>
            </article>
          `).join('')}
        </div>
      </section>

      <div class="cos-codex-bar">
        <div>
          <span class="cosmos-eyebrow">ACTIONABLE PROTOCOLS</span>
          <h2 style="font-size:23px;font-weight:500;color:var(--ink-primary);">八套无内耗现代仪轨手册</h2>
        </div>
        <div class="cos-seg" role="group" aria-label="按本体层级筛选仪轨">
          <button type="button" data-proto-filter="all" class="${state.protocolFilter === 'all' ? 'is-active' : ''}">全部 (${data.protocols.length})</button>
          <button type="button" data-proto-filter="physical" class="${state.protocolFilter === 'physical' ? 'is-active' : ''}">物理耦合</button>
          <button type="button" data-proto-filter="harmonic" class="${state.protocolFilter === 'harmonic' ? 'is-active' : ''}">轨道谐波</button>
          <button type="button" data-proto-filter="cognitive" class="${state.protocolFilter === 'cognitive' ? 'is-active' : ''}">认知协议</button>
        </div>
      </div>

      <div class="cos-proto-grid">
        ${filteredProtos.map(p => `
          <article class="cos-proto-card">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">
              <div>
                <h3 style="font-size:18px;font-weight:500;color:var(--ink-primary);">${esc(p.title)}</h3>
                <div style="font-family:var(--font-display);font-style:italic;font-size:13.5px;color:var(--ink-muted);margin-top:2px;">${esc(p.titleEn)}</div>
              </div>
              ${layerBadge(p.layer)}
            </div>
            <div style="font-size:12.5px;color:var(--gold-bright);">周期：${esc(p.cadence)}</div>
            <div style="font-size:13px;line-height:1.7;color:var(--ink-secondary);padding:10px 12px;border:1px solid var(--rule);background:color-mix(in srgb,var(--bg-page) 60%,transparent);">
              <strong style="color:var(--ink-primary);font-weight:500;">物理与认知依据：</strong>${esc(p.physicsBasis)}
            </div>
            <ol class="cos-proto-steps">
              ${p.steps.map(s => `<li>${esc(s)}</li>`).join('')}
            </ol>
            <div class="cos-proto-avoid">红线提示：${esc(p.avoid)}</div>
          </article>
        `).join('')}
      </div>
    `;
  }

  /* =========================================
     ALGORITHMIC ASTROPHYSICS QUESTION GENERATOR
     ========================================= */
  function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }

  function makeAlgoQuestion() {
    const kind = Math.floor(Math.random() * 4);
    if (kind === 0) {
      // gcd(24, N) planetary hour closure test
      const nChoices = [5, 7, 8, 9, 10, 11, 12];
      const N = nChoices[Math.floor(Math.random() * nChoices.length)];
      const g = gcd(24, N);
      const closes = g === 1;
      const visited = N / g;
      return {
        topic: '数论与行星时循环',
        prompt: `若保留每天 24 小时不变，将迦勒底序列的天体数量改为 ${N} 颗，按「每日第 1 时顺延 24 步」规则推演星期循环，实际能遍历多少颗天体？`,
        options: [
          `全部 ${N} 颗（因 gcd(24, ${N}) = 1，互质闭合）`,
          `仅 ${visited} 颗即陷入死循环（因 gcd(24, ${N}) = ${g}）`,
          `固定 7 颗，与天体数量无关`,
          `每天恰好遍历 24 颗`
        ],
        answer: closes ? 0 : 1,
        explanation: `模 ${N} 加法每次跳步 24，轨道长度等于 ${N} / gcd(24, ${N}) = ${N} / ${g} = ${visited}。只有当 gcd(24, N) = 1（如 N=5, 7, 11）时才能完整遍历全部天体。`
      };
    } else if (kind === 1) {
      // Tidal cubic scaling (r_far / r_near)^3
      const rNear = [356, 360, 363, 368][Math.floor(Math.random() * 4)];
      const rFar = [402, 405, 406][Math.floor(Math.random() * 3)];
      const exact = Math.pow(rFar / rNear, 3);
      const wrongSq = Math.pow(rFar / rNear, 2);
      const wrongLin = rFar / rNear;
      const opts = [
        `${exact.toFixed(2)} 倍（按距离比的立方 (r远/r近)³ 计算）`,
        `${wrongSq.toFixed(2)} 倍（按距离比的平方 (r远/r近)² 计算）`,
        `${wrongLin.toFixed(2)} 倍（按距离比一次方 r远/r近 计算）`,
        `1.00 倍（潮汐力与地月距离无关）`
      ];
      return {
        topic: '潮汐引力三次方律',
        prompt: `假设月球近地点距地 ${rNear},000 km，远地点距地 ${rFar},000 km。近地点处的单月潮汐力约是远地点处的多少倍？`,
        options: opts,
        answer: 0,
        explanation: `万有引力按 1/r² 变化，而潮汐力是引力对距离的梯度（导数），按 1/r³ 衰减。因此比值为 (${rFar}/${rNear})³ ≈ ${exact.toFixed(2)} 倍。`
      };
    } else if (kind === 2) {
      // Kepler angular speed ratio ((1+e)/(1-e))^2
      const EPH = getEph();
      const pool = ['mercury', 'mars', 'jupiter', 'saturn', 'pluto'];
      const key = pool[Math.floor(Math.random() * pool.length)];
      const kh = EPH.keplerHarmonic(key);
      const wrongLin = (1 + kh.e) / (1 - kh.e);
      return {
        topic: '开普勒角速度谐波',
        prompt: `${kh.name}的轨道偏心率约为 e = ${kh.e.toFixed(4)}。根据开普勒第二定律（角动量守恒 r²ω = 常数），其近日点与远日点的角速度比 ω_max / ω_min 约为多少？`,
        options: [
          `约 ${kh.omegaRatio.toFixed(2)} 倍（((1+e)/(1−e))²）`,
          `约 ${wrongLin.toFixed(2)} 倍（(1+e)/(1−e)）`,
          `恒等于 1.00 倍`,
          `约 ${(1 / (1 - kh.e)).toFixed(2)} 倍`
        ],
        answer: 0,
        explanation: `近日距为 a(1−e)，远日距为 a(1+e)。由 r²ω = 常数得 ω_max/ω_min = ((1+e)/(1−e))² ≈ ${kh.omegaRatio.toFixed(3)}（约 ${kh.cents.toFixed(0)} 音分）。`
      };
    } else {
      // Solar altitude window identification
      const scenarios = [
        { alt: '+8°（上午，真太阳时 07:10）', ans: 0, why: '上午 0°–16° 为低角蓝移窗，自然短波天光最有效经 ipRGC 校准视交叉上核昼夜节律。' },
        { alt: '+56°（正午，真太阳时 12:15）', ans: 1, why: '围绕真太阳正午的高太阳高度角对应高辐照直射窗，能量通量与警觉度处于全天峰段。' },
        { alt: '−8°（傍晚日落后，真太阳时 18:40）', ans: 2, why: '日落后 −18° 至 0° 属于暮光暗适应窗，应调暗人工蓝光、让褪黑素平滑启动。' },
        { alt: '−38°（深夜，真太阳时 01:30）', ans: 3, why: '太阳低于地平线 18° 以下即进入真天文暗期，此时核心体温近谷底，宜深度休眠而非蓝光熬夜。' }
      ];
      const sc = scenarios[Math.floor(Math.random() * scenarios.length)];
      return {
        topic: '光生物太阳窗判读',
        prompt: `实时天象仪显示当地太阳高度角为 ${sc.alt}。按新典「第一层物理耦合」，此刻对应哪一个光生物时窗？`,
        options: [
          '低角蓝移窗 · 昼夜锚定黄金期',
          '高辐照直射窗 · 极昼执行期',
          '暮光暗适应 · 褪黑素开启窗',
          '真天文暗期 · 深度休眠窗'
        ],
        answer: sc.ans,
        explanation: sc.why
      };
    }
  }

  function renderDrillsTab(data) {
    const isAlgo = state.drillMode === 'algo';
    if (isAlgo) {
      if (!state.algoQuestion) state.algoQuestion = makeAlgoQuestion();
      const q = state.algoQuestion;
      const picked = state.algoSelected;
      return `
        <div class="cos-codex-bar">
          <div>
            <span class="cosmos-eyebrow">INFINITE ASTROPHYSICS DRILL</span>
            <h2 style="font-size:23px;font-weight:500;color:var(--ink-primary);">实时算理无限演练</h2>
          </div>
          <div class="cos-seg">
            <button type="button" data-drill-mode="curated">精选思辨 (${data.drills.length})</button>
            <button type="button" data-drill-mode="algo" class="is-active">算理无限练</button>
          </div>
        </div>
        <div class="cos-drill-layout">
          <div class="cos-quiz-card">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="cos-badge is-harmonic">${esc(q.topic)}</span>
              <span style="font-family:var(--font-mono);font-size:12.5px;color:var(--ink-muted);">累计答对 ${state.algoStats.correct} / ${state.algoStats.total}</span>
            </div>
            <div class="cos-quiz-prompt">${esc(q.prompt)}</div>
            <div class="cos-options">
              ${q.options.map((opt, idx) => {
                const cls = picked === null ? '' : idx === q.answer ? 'is-correct' : idx === picked ? 'is-wrong' : '';
                return `<button type="button" class="cos-option ${cls}" data-algo-opt="${idx}" ${picked !== null ? 'disabled' : ''}>
                  <span class="cos-option-key">${String.fromCharCode(65 + idx)}</span>
                  <span>${esc(opt)}</span>
                </button>`;
              }).join('')}
            </div>
            ${picked !== null ? `<div class="cos-explain"><strong>解析：</strong>${esc(q.explanation)}</div>` : ''}
            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="cos-btn is-primary" id="cosNextAlgoBtn">再抽一道新算题 →</button>
            </div>
          </div>
          <aside class="cos-panel">
            <h3 class="cos-panel-title">算理生成器涵盖四类核心推导</h3>
            <ul class="cos-layer-list">
              <li>模运算互质判定：gcd(24, N) 与行星时循环闭合条件</li>
              <li>潮汐引力三次方律：(r远 / r近)³ 潮差倍率速算</li>
              <li>开普勒第二定律：((1+e)/(1−e))² 行星角速度谐波比</li>
              <li>太阳高度角判读：六大光生物时窗即时辨识</li>
            </ul>
          </aside>
        </div>
      `;
    }

    const pool = data.drills.filter(q => {
      if (state.drillLevel !== 'all' && q.level !== state.drillLevel) return false;
      if (state.drillOnlyWrong) {
        const a = state.answers[q.id];
        return a !== undefined && a !== q.answer;
      }
      return true;
    });
    if (state.drillIndex >= pool.length) state.drillIndex = 0;
    const q = pool[state.drillIndex];
    const totalDone = data.drills.filter(item => state.answers[item.id] !== undefined).length;
    const totalCorrect = data.drills.filter(item => state.answers[item.id] === item.answer).length;

    return `
      <div class="cos-codex-bar">
        <div>
          <span class="cosmos-eyebrow">CRITICAL EXAM HALL</span>
          <h2 style="font-size:23px;font-weight:500;color:var(--ink-primary);">天体物理星象思辨自测（${totalDone}/${data.drills.length} 已作答 · 正确 ${totalCorrect}）</h2>
        </div>
        <div class="cos-seg">
          <button type="button" data-drill-mode="curated" class="is-active">精选思辨 (${data.drills.length})</button>
          <button type="button" data-drill-mode="algo">算理无限练</button>
        </div>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px;align-items:center;">
        ${['all', 'L1', 'L2', 'L3'].map(lv => `
          <button type="button" class="cos-btn ${state.drillLevel === lv ? 'is-active' : ''}" data-drill-level="${lv}">${lv === 'all' ? '全部难度' : lv}</button>
        `).join('')}
        <button type="button" class="cos-btn ${state.drillOnlyWrong ? 'is-active' : ''}" id="cosOnlyWrongBtn">仅看错题</button>
        <button type="button" class="cos-btn" id="cosResetDrillsBtn" style="margin-left:auto;">清空作答记录</button>
      </div>

      ${!q ? `<div class="cos-panel"><p style="color:var(--ink-secondary);">当前筛选下没有题目（如果开启了「仅看错题」，说明目前零错题）。</p></div>` : `
        <div class="cos-drill-layout">
          <div class="cos-quiz-card">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
              <div style="display:flex;gap:8px;align-items:center;">
                <span class="cos-badge is-physical">${esc(q.level)}</span>
                <span class="cos-badge is-harmonic">${esc(q.topic)}</span>
              </div>
              <span style="font-family:var(--font-mono);font-size:12.5px;color:var(--ink-muted);">${state.drillIndex + 1} / ${pool.length} · ${esc(q.id)}</span>
            </div>
            <div class="cos-quiz-prompt">${esc(q.prompt)}</div>
            <div class="cos-options">
              ${q.options.map((opt, idx) => {
                const picked = state.answers[q.id];
                const answered = picked !== undefined;
                const cls = !answered ? '' : idx === q.answer ? 'is-correct' : idx === picked ? 'is-wrong' : '';
                return `<button type="button" class="cos-option ${cls}" data-curated-opt="${idx}" data-qid="${esc(q.id)}">
                  <span class="cos-option-key">${String.fromCharCode(65 + idx)}</span>
                  <span>${esc(opt)}</span>
                </button>`;
              }).join('')}
            </div>
            ${state.answers[q.id] !== undefined ? `<div class="cos-explain"><strong>考辨解析：</strong>${esc(q.explanation)}</div>` : ''}
            <div style="display:flex;justify-content:space-between;gap:10px;">
              <button type="button" class="cos-btn" id="cosPrevQ" ${state.drillIndex === 0 ? 'disabled' : ''}>← 上一题</button>
              <button type="button" class="cos-btn is-primary" id="cosNextQ" ${state.drillIndex >= pool.length - 1 ? 'disabled' : ''}>下一题 →</button>
            </div>
          </div>

          <aside class="cos-panel">
            <h3 class="cos-panel-title">答题卡</h3>
            <div class="cos-sheet-grid">
              ${pool.map((item, idx) => {
                const ans = state.answers[item.id];
                const cls = idx === state.drillIndex ? 'is-current' : ans === undefined ? '' : ans === item.answer ? 'is-ok' : 'is-bad';
                return `<button type="button" class="cos-sheet-btn ${cls}" data-jump-q="${idx}">${idx + 1}</button>`;
              }).join('')}
            </div>
          </aside>
        </div>
      `}
    `;
  }

  /* =========================================
     TEXTBOOK MARKDOWN + MATH TYPESETTER
     ========================================= */
  function formatMathExpr(raw) {
    let s = esc(raw.trim());
    // Fractions \frac{A}{B} (handles one level of nested braces)
    const fracRe = /\\frac\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g;
    for (let i = 0; i < 3; i++) {
      s = s.replace(fracRe, '<span class="cos-frac"><span>$1</span><span>$2</span></span>');
    }
    // Square root
    s = s.replace(/\\sqrt\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g, '√($1)');
    // Vector & text/bold helpers
    s = s.replace(/\\vec\{([^{}]+)\}/g, '$1⃗');
    s = s.replace(/\\mathbf\{([^{}]+)\}/g, '<strong>$1</strong>');
    s = s.replace(/\\text\{([^{}]+)\}/g, '<span style="font-style:normal;">$1</span>');
    // Symbols
    const symMap = [
      [/\\left\(/g, '('], [/\\right\)/g, ')'], [/\\left/g, ''], [/\\right/g, ''],
      [/\\odot/g, '☉'], [/\\oplus/g, '⊕'], [/\\delta/g, 'δ'], [/\\lambda/g, 'λ'],
      [/\\psi/g, 'ψ'], [/\\omega/g, 'ω'], [/\\theta/g, 'θ'], [/\\pi/g, 'π'],
      [/\\propto/g, ' ∝ '], [/\\approx/g, ' ≈ '], [/\\le/g, ' ≤ '], [/\\ge/g, ' ≥ '],
      [/\\neq/g, ' ≠ '], [/\\sim/g, ' ~ '], [/\\circ/g, '°'], [/\\cdot/g, '·'],
      [/\\times/g, '×'], [/\\sum/g, '∑'], [/\\cos/g, 'cos'], [/\\sin/g, 'sin'],
      [/\\max/g, 'max'], [/\\min/g, 'min'], [/\{,\}/g, ',']
    ];
    for (const [re, rep] of symMap) s = s.replace(re, rep);
    // Subscripts & superscripts
    s = s.replace(/_\{([^{}]+)\}/g, '<sub>$1</sub>').replace(/_([A-Za-z0-9☉⊕])/g, '<sub>$1</sub>');
    s = s.replace(/\^\{([^{}]+)\}/g, '<sup>$1</sup>').replace(/\^([A-Za-z0-9°])/g, '<sup>$1</sup>');
    return s;
  }

  function renderInline(text) {
    // Protect inline math $...$ before escaping
    const mathSlots = [];
    const withSlots = String(text).replace(/\$([^$\n]+)\$/g, (_, expr) => {
      const idx = mathSlots.length;
      mathSlots.push(`<span class="cos-math">${formatMathExpr(expr)}</span>`);
      return `\uE000M${idx}\uE001`;
    });
    let out = esc(withSlots);
    out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    out = out.replace(/\uE000M(\d+)\uE001/g, (_, idx) => mathSlots[Number(idx)] || '');
    return out;
  }

  function renderCosmosMarkdown(md) {
    const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
    const out = [];
    const toc = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();
      if (!trimmed) { i++; continue; }

      if (trimmed === '---' || trimmed === '***') {
        out.push('<hr/>');
        i++;
        continue;
      }

      // Display math block $$...$$
      if (trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length > 4) {
        out.push(`<div class="cos-formula">${formatMathExpr(trimmed.slice(2, -2))}</div>`);
        i++;
        continue;
      }

      // Headings
      const hm = trimmed.match(/^(#{2,3})\s+(.+)$/);
      if (hm) {
        const level = hm[1].length;
        const rawTitle = hm[2].trim();
        const hid = `cos-sec-${toc.length + 1}`;
        toc.push({ id: hid, level, text: rawTitle.replace(/[*`$]/g, '') });
        out.push(`<h${level} id="${hid}">${renderInline(rawTitle)}</h${level}>`);
        i++;
        continue;
      }

      // Table
      if (trimmed.startsWith('|') && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
        const parseRow = r => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
        const headers = parseRow(trimmed);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          rows.push(parseRow(lines[i]));
          i++;
        }
        out.push(`<div class="cos-prose-table-wrap"><table><thead><tr>${headers.map(h => `<th>${renderInline(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${renderInline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
        continue;
      }

      // Blockquote
      if (trimmed.startsWith('>')) {
        const qLines = [];
        while (i < lines.length && lines[i].trim().startsWith('>')) {
          qLines.push(lines[i].trim().replace(/^>\s?/, ''));
          i++;
        }
        out.push(`<blockquote>${qLines.map(renderInline).join('<br/>')}</blockquote>`);
        continue;
      }

      // Unordered list
      if (/^[-*]\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
          items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
          i++;
        }
        out.push(`<ul>${items.map(it => `<li>${renderInline(it)}</li>`).join('')}</ul>`);
        continue;
      }

      // Ordered list
      if (/^\d+\.\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
          i++;
        }
        out.push(`<ol>${items.map(it => `<li>${renderInline(it)}</li>`).join('')}</ol>`);
        continue;
      }

      // Paragraph
      const pLines = [];
      while (i < lines.length) {
        const cur = lines[i].trim();
        if (!cur || cur === '---' || cur.startsWith('#') || cur.startsWith('>') || cur.startsWith('|') || cur.startsWith('$$') || /^[-*]\s+/.test(cur) || /^\d+\.\s+/.test(cur)) break;
        pLines.push(cur);
        i++;
      }
      out.push(`<p>${pLines.map(renderInline).join(' ')}</p>`);
    }

    return { html: out.join('\n'), toc };
  }

  function renderTextbookTab(data) {
    const chapters = data.chapters || [];
    if (!chapters.length) return renderManifestoTab(data);
    if (state.chapterIdx < 0 || state.chapterIdx >= chapters.length) state.chapterIdx = 0;
    const ch = chapters[state.chapterIdx];
    const parsed = renderCosmosMarkdown(ch.body);
    const prevCh = chapters[state.chapterIdx - 1];
    const nextCh = chapters[state.chapterIdx + 1];

    return `
      <div class="cos-book-layout">
        <aside class="cos-book-rail">
          <div class="cos-rail-box">
            <div class="cos-rail-title">全书目录 · 六章成文讲义</div>
            <ol class="cos-ch-list">
              ${chapters.map((item, idx) => `
                <li>
                  <button type="button" class="cos-ch-btn ${!state.showRuptureMatrix && idx === state.chapterIdx ? 'is-active' : ''}" data-pick-chapter="${idx}">
                    <span class="cos-ch-num">${pad2(item.num)}</span>
                    <span>${esc(item.title.split('——')[0])}</span>
                  </button>
                </li>
              `).join('')}
            </ol>
            <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--rule);">
              <button type="button" class="cos-ch-btn ${state.showRuptureMatrix ? 'is-active' : ''}" id="cosToggleMatrixBtn">
                <span class="cos-ch-num">表</span>
                <span>附录：三层界限与七大破立总表</span>
              </button>
            </div>
          </div>

          ${!state.showRuptureMatrix && parsed.toc.length ? `
            <div class="cos-rail-box">
              <div class="cos-rail-title">本章小节</div>
              <ul class="cos-toc-inline">
                ${parsed.toc.map(h => `<li style="padding-left:${h.level === 3 ? 12 : 0}px"><a href="#${h.id}" data-cos-anchor="${h.id}">${esc(h.text)}</a></li>`).join('')}
              </ul>
            </div>
          ` : ''}
        </aside>

        ${state.showRuptureMatrix ? `<div>${renderManifestoTab(data)}</div>` : `
          <article class="cos-book-article">
            <header class="cos-book-head">
              <span class="cosmos-eyebrow">CHAPTER ${pad2(ch.num)} / ${pad2(chapters.length)}</span>
              <h2>第 ${ch.num} 章 · ${esc(ch.title)}</h2>
              ${ch.title_en ? `<div class="cos-book-en">${esc(ch.title_en)}</div>` : ''}
              <p class="cos-book-summary">${esc(ch.summary)}</p>
              <div class="cos-book-meta">
                <span>约 ${ch.readingMinutes} 分钟精读</span>
                <span>全文约 ${ch.body.replace(/\s+/g, '').length.toLocaleString('en-US')} 字</span>
              </div>
            </header>

            <div class="cos-prose">${parsed.html}</div>

            <footer class="cos-book-foot">
              <div style="display:flex;gap:10px;flex-wrap:wrap;">
                ${prevCh ? `<button type="button" class="cos-btn" data-pick-chapter="${state.chapterIdx - 1}">← 上一章：第 ${prevCh.num} 章</button>` : ''}
                ${nextCh ? `<button type="button" class="cos-btn is-primary" data-pick-chapter="${state.chapterIdx + 1}">下一章：第 ${nextCh.num} 章 →</button>` : ''}
              </div>
              ${ch.linkedTab ? `<button type="button" class="cos-btn" data-cos-tab="${esc(ch.linkedTab)}">${esc(ch.linkedLabel || '前往配套工具')} →</button>` : ''}
            </footer>
          </article>
        `}
      </div>
    `;
  }

  /* =========================================
     MAIN SHELL & EVENT BINDING
     ========================================= */
  const TABS = [
    ['textbook', '01', '完整教程'],
    ['clock', '02', '四层天象仪'],
    ['codex', '03', '天体原型谱'],
    ['sigils', '04', '谐波符印台'],
    ['protocols', '05', '新式仪轨与择时'],
    ['drills', '06', '思辨自测']
  ];

  function renderCosmos(params) {
    const data = getData();
    const EPH = getEph();
    if (!data || !EPH) {
      return `<div class="container cosmos-body"><p>天体新典数据尚未加载，请先运行构建脚本。</p></div>`;
    }
    const reqTab = params?.get('tab');
    if (reqTab === 'manifesto') {
      state.tab = 'textbook';
      state.showRuptureMatrix = true;
    } else if (reqTab && TABS.some(([k]) => k === reqTab)) {
      state.tab = reqTab;
    }
    const reqCh = params?.get('ch');
    if (reqCh) {
      const idx = (data.chapters || []).findIndex(c => String(c.num) === reqCh || c.id === reqCh);
      if (idx >= 0) { state.chapterIdx = idx; state.showRuptureMatrix = false; }
    }

    const snap = EPH.computeSnapshot(new Date(state.timestampMs), state.lat, state.lon);

    let panelHtml = '';
    if (state.tab === 'textbook') panelHtml = renderTextbookTab(data);
    else if (state.tab === 'clock') panelHtml = renderClockTab(snap);
    else if (state.tab === 'codex') panelHtml = renderCodexTab(data, snap);
    else if (state.tab === 'sigils') panelHtml = renderSigilsTab(snap);
    else if (state.tab === 'protocols') panelHtml = renderProtocolsTab(data, snap);
    else panelHtml = renderDrillsTab(data);

    return `
      <section class="cosmos-mast">
        <div class="container cosmos-mast-grid">
          <div>
            <span class="cosmos-eyebrow">ASTROPHYSICAL RECONSTRUCTION · MODERN EDITION</span>
            <h1 class="cosmos-title">${esc(data.title)}<span class="cosmos-title-en">${esc(data.titleEn)}</span></h1>
            <p class="cosmos-lead">${esc(data.subtitle)}</p>
            <div class="cosmos-mast-meta">
              ${layerBadge('physical')}
              ${layerBadge('harmonic')}
              ${layerBadge('cognitive')}
              <a class="cosmos-back-link" href="#/practice?tab=lookup">对照古典七曜排盘 ↗</a>
            </div>
          </div>
          <div class="cosmos-mast-art">${renderMastheadArt()}</div>
        </div>
      </section>

      <nav class="cosmos-tabs-bar" aria-label="天体新典分节">
        <div class="container cosmos-tabs">
          ${TABS.map(([k, num, label]) => `
            <button type="button" class="cosmos-tab ${state.tab === k ? 'is-active' : ''}" data-cos-tab="${k}">
              <span class="cosmos-tab-num">${num}</span><span>${esc(label)}</span>
            </button>
          `).join('')}
        </div>
      </nav>

      <div class="container cosmos-body" id="cosmosWorkspace">
        ${panelHtml}
      </div>
    `;
  }

  let activeAudioCtx = null;

  function playKeplerHarmonicChord() {
    const EPH = getEph();
    const key = state.sigilMode === 'kepler-tone' ? state.sigilKeplerPlanet : 'venus';
    const kh = EPH.keplerHarmonic(key);
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!activeAudioCtx) activeAudioCtx = new Ctx();
      if (activeAudioCtx.state === 'suspended') activeAudioCtx.resume();

      const now = activeAudioCtx.currentTime;
      const freqs = [kh.aphHz, kh.baseHz, kh.periHz];
      freqs.forEach((f, idx) => {
        const osc = activeAudioCtx.createOscillator();
        const gain = activeAudioCtx.createGain();
        osc.type = idx === 1 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.42);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.42);
        gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.42 + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.42 + 1.35);
        osc.connect(gain);
        gain.connect(activeAudioCtx.destination);
        osc.start(now + idx * 0.42);
        osc.stop(now + idx * 0.42 + 1.4);
      });
    } catch { /* audio unavailable */ }
  }

  function exportSigilSVG() {
    const EPH = getEph();
    const snap = EPH.computeSnapshot(new Date(state.timestampMs), state.lat, state.lon);
    const svg = buildSigilSVG(snap, true);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `starmagic-cosmos-${state.sigilMode}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function fetchNoaaKp(rerender) {
    state.noaa = { status: 'loading', kp: null, time: '', note: '' };
    rerender();
    try {
      const res = await fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json', { mode: 'cors' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rows = await res.json();
      if (!Array.isArray(rows) || rows.length < 2) throw new Error('数据为空');
      const last = rows[rows.length - 1];
      const kpVal = parseFloat(last[1]);
      if (!Number.isFinite(kpVal)) throw new Error('Kp 解析失败');
      state.noaa = { status: 'ok', kp: kpVal, time: String(last[0]).slice(0, 16), note: '' };
    } catch (err) {
      state.noaa = { status: 'error', kp: null, time: '', note: err.message || '无外网连接' };
    }
    rerender();
  }

  function bindCosmosEvents(cleanupFns) {
    const root = document.getElementById('view');
    if (!root) return;

    const scrollActiveTab = () => {
      requestAnimationFrame(() => {
        const bar = root.querySelector('.cosmos-tabs');
        const active = bar?.querySelector('.cosmos-tab.is-active');
        if (bar && active) {
          bar.scrollLeft = Math.max(0, active.offsetLeft - (bar.clientWidth - active.offsetWidth) / 2);
        }
      });
    };
    scrollActiveTab();
    window.addEventListener('resize', scrollActiveTab);
    if (Array.isArray(cleanupFns)) cleanupFns.push(() => window.removeEventListener('resize', scrollActiveTab));

    const rerender = () => {
      root.innerHTML = renderCosmos();
      scrollActiveTab();
    };

    const onClick = event => {
      const t = event.target;
      if (!(t instanceof Element)) return;

      const tabBtn = t.closest('[data-cos-tab]');
      if (tabBtn) {
        state.tab = tabBtn.dataset.cosTab;
        const targetHash = `#/cosmos?tab=${state.tab}`;
        if (window.location.hash !== targetHash) {
          history.replaceState(null, '', targetHash);
        }
        rerender();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const chBtn = t.closest('[data-pick-chapter]');
      if (chBtn) {
        state.chapterIdx = Number(chBtn.dataset.pickChapter);
        state.showRuptureMatrix = false;
        rerender();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (t.closest('#cosToggleMatrixBtn')) {
        state.showRuptureMatrix = true;
        rerender();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const anchorLink = t.closest('[data-cos-anchor]');
      if (anchorLink) {
        event.preventDefault();
        document.getElementById(anchorLink.dataset.cosAnchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }

      const stepBtn = t.closest('[data-step-hours]');
      if (stepBtn) {
        state.timestampMs += Number(stepBtn.dataset.stepHours) * 3600000;
        rerender();
        return;
      }

      if (t.closest('#cosNowBtn')) {
        state.timestampMs = Date.now();
        rerender();
        return;
      }

      const orreryBtn = t.closest('[data-orrery]');
      if (orreryBtn) {
        state.orreryMode = orreryBtn.dataset.orrery;
        state.selectedPlanet = state.orreryMode === 'inner' ? 'earth' : 'jupiter';
        rerender();
        return;
      }

      const planetNode = t.closest('[data-pick-planet]');
      if (planetNode) {
        state.selectedPlanet = planetNode.dataset.pickPlanet;
        rerender();
        return;
      }

      if (t.closest('#cosFetchNoaaBtn')) {
        fetchNoaaKp(rerender);
        return;
      }

      const scopeBtn = t.closest('[data-codex-scope]');
      if (scopeBtn) {
        state.codexScope = scopeBtn.dataset.codexScope;
        rerender();
        return;
      }

      const solarBtn = t.closest('[data-pick-solar]');
      if (solarBtn) {
        state.selectedSolarId = solarBtn.dataset.pickSolar;
        rerender();
        return;
      }

      const starBtn = t.closest('[data-pick-star]');
      if (starBtn) {
        state.selectedStarId = starBtn.dataset.pickStar;
        rerender();
        return;
      }

      const sigilModeBtn = t.closest('[data-sigil-mode]');
      if (sigilModeBtn) {
        state.sigilMode = sigilModeBtn.dataset.sigilMode;
        rerender();
        return;
      }

      if (t.closest('#cosPlayKeplerBtn')) {
        playKeplerHarmonicChord();
        return;
      }

      if (t.closest('#cosExportSvgBtn')) {
        exportSigilSVG();
        return;
      }

      const goalBtn = t.closest('[data-goal]');
      if (goalBtn) {
        state.electionGoal = goalBtn.dataset.goal;
        rerender();
        return;
      }

      const jumpBtn = t.closest('[data-jump-ms]');
      if (jumpBtn) {
        state.timestampMs = Number(jumpBtn.dataset.jumpMs);
        state.tab = 'clock';
        history.replaceState(null, '', '#/cosmos?tab=clock');
        rerender();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const protoFilterBtn = t.closest('[data-proto-filter]');
      if (protoFilterBtn) {
        state.protocolFilter = protoFilterBtn.dataset.protoFilter;
        rerender();
        return;
      }

      const drillModeBtn = t.closest('[data-drill-mode]');
      if (drillModeBtn) {
        state.drillMode = drillModeBtn.dataset.drillMode;
        if (state.drillMode === 'algo' && !state.algoQuestion) state.algoQuestion = makeAlgoQuestion();
        rerender();
        return;
      }

      const drillLevelBtn = t.closest('[data-drill-level]');
      if (drillLevelBtn) {
        state.drillLevel = drillLevelBtn.dataset.drillLevel;
        state.drillIndex = 0;
        rerender();
        return;
      }

      if (t.closest('#cosOnlyWrongBtn')) {
        state.drillOnlyWrong = !state.drillOnlyWrong;
        state.drillIndex = 0;
        rerender();
        return;
      }

      if (t.closest('#cosResetDrillsBtn')) {
        state.answers = {};
        state.drillOnlyWrong = false;
        state.drillIndex = 0;
        saveState();
        rerender();
        return;
      }

      const curatedOpt = t.closest('[data-curated-opt]');
      if (curatedOpt) {
        const qid = curatedOpt.dataset.qid;
        const idx = Number(curatedOpt.dataset.curatedOpt);
        state.answers[qid] = idx;
        saveState();
        rerender();
        return;
      }

      const algoOpt = t.closest('[data-algo-opt]');
      if (algoOpt && state.algoSelected === null && state.algoQuestion) {
        const idx = Number(algoOpt.dataset.algoOpt);
        state.algoSelected = idx;
        state.algoStats.total += 1;
        if (idx === state.algoQuestion.answer) state.algoStats.correct += 1;
        saveState();
        rerender();
        return;
      }

      if (t.closest('#cosNextAlgoBtn')) {
        state.algoQuestion = makeAlgoQuestion();
        state.algoSelected = null;
        rerender();
        return;
      }

      if (t.closest('#cosPrevQ')) {
        state.drillIndex = Math.max(0, state.drillIndex - 1);
        rerender();
        return;
      }

      if (t.closest('#cosNextQ')) {
        state.drillIndex += 1;
        rerender();
        return;
      }

      const jumpQ = t.closest('[data-jump-q]');
      if (jumpQ) {
        state.drillIndex = Number(jumpQ.dataset.jumpQ);
        rerender();
      }
    };

    const onChange = event => {
      const t = event.target;
      if (!(t instanceof HTMLElement)) return;
      if (t.id === 'cosDateTime') {
        const parsedMs = parseCityDateTime(t.value);
        if (!Number.isNaN(parsedMs)) {
          state.timestampMs = parsedMs;
          rerender();
        }
      } else if (t.id === 'cosCitySelect') {
        const city = CITIES.find(c => c.id === t.value);
        if (city) {
          state.cityId = city.id;
          state.lat = city.lat;
          state.lon = city.lon;
          saveState();
          rerender();
        }
      } else if (t.id === 'cosSigilPreset') {
        state.sigilPreset = t.value;
        rerender();
      } else if (t.id === 'cosKeplerPlanet') {
        state.sigilKeplerPlanet = t.value;
        rerender();
      }
    };

    const onInput = event => {
      const t = event.target;
      if (!(t instanceof HTMLInputElement)) return;
      if (t.id === 'cosSigilSteps') {
        state.sigilSteps = Number(t.value);
        rerender();
      } else if (t.id === 'cosWaveM') {
        state.sigilWaveM = Number(t.value);
        rerender();
      } else if (t.id === 'cosWaveAmp') {
        state.sigilWaveAmp = Number(t.value);
        rerender();
      } else if (t.id === 'cosSigilInscription') {
        state.sigilInscription = t.value;
        const stage = root.querySelector('.cos-sigil-stage svg');
        if (stage) {
          const snap = getEph().computeSnapshot(new Date(state.timestampMs), state.lat, state.lon);
          stage.outerHTML = buildSigilSVG(snap, false);
        }
      }
    };

    root.addEventListener('click', onClick);
    root.addEventListener('change', onChange);
    root.addEventListener('input', onInput);

    if (Array.isArray(cleanupFns)) {
      cleanupFns.push(() => {
        root.removeEventListener('click', onClick);
        root.removeEventListener('change', onChange);
        root.removeEventListener('input', onInput);
      });
    }
  }

  window.StarmagicCosmos = { renderCosmos, bindCosmosEvents };
})();
