// Astrophysical Ephemeris & Orbital Mechanics Engine (zero dependencies, 1800-2050 AD)
// Sources: JPL Standish J2000.0 Keplerian Elements, Jean Meeus Astronomical Algorithms (Ch. 25, 47),
// GCVS/AAVSO Beta Persei (Algol) elements, and M2+S2 tidal potential superposition.
(() => {
  'use strict';

  const DEG = Math.PI / 180;
  const RAD = 180 / Math.PI;
  const AU_IN_SOLAR_RADII = 215.03215567;

  const norm360 = deg => ((deg % 360) + 360) % 360;
  const norm180 = deg => {
    const x = norm360(deg);
    return x > 180 ? x - 360 : x;
  };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function dateToJD(date) {
    return date.getTime() / 86400000 + 2440587.5;
  }

  function jdToDate(jd) {
    return new Date((jd - 2440587.5) * 86400000);
  }

  // JPL Standish (1800-2050 AD) J2000.0 mean orbital elements + secular rates per Julian century
  // massInv: M_sun / M_body (for Solar System Barycenter vector)
  const PLANET_ELEMENTS = [
    {
      key: 'mercury', name: '水星', nameEn: 'Mercury', symbol: '☿', kind: 'terrestrial',
      periodDays: 87.969, synodicDays: 115.88, massInv: 6023600, color: '#b7c0cc',
      a0: 0.38709927, aDot: 0.00000037,
      e0: 0.20563593, eDot: 0.00001906,
      I0: 7.00497902, IDot: -0.00594749,
      L0: 252.25032350, LDot: 149472.67411175,
      w0: 77.45779628, wDot: 0.16047689,
      O0: 48.33076593, ODot: -0.12534081
    },
    {
      key: 'venus', name: '金星', nameEn: 'Venus', symbol: '♀', kind: 'terrestrial',
      periodDays: 224.701, synodicDays: 583.92, massInv: 408523.7, color: '#e3c083',
      a0: 0.72333566, aDot: 0.00000390,
      e0: 0.00677672, eDot: -0.00004107,
      I0: 3.39467605, IDot: -0.00078890,
      L0: 181.97909950, LDot: 58517.81538729,
      w0: 131.60246718, wDot: 0.00268329,
      O0: 76.67984255, ODot: -0.27769418
    },
    {
      key: 'earth', name: '地球', nameEn: 'Earth', symbol: '⊕', kind: 'terrestrial',
      periodDays: 365.256, synodicDays: null, massInv: 328900.56, color: '#6eb8c9',
      a0: 1.00000261, aDot: 0.00000562,
      e0: 0.01671123, eDot: -0.00004392,
      I0: -0.00001531, IDot: -0.01294668,
      L0: 100.46457166, LDot: 35999.37244981,
      w0: 102.93768193, wDot: 0.32327364,
      O0: 0.0, ODot: 0.0
    },
    {
      key: 'mars', name: '火星', nameEn: 'Mars', symbol: '♂', kind: 'terrestrial',
      periodDays: 686.980, synodicDays: 779.94, massInv: 3098708, color: '#cf7a63',
      a0: 1.52371034, aDot: 0.00001847,
      e0: 0.09339410, eDot: 0.00007882,
      I0: 1.84969142, IDot: -0.00813131,
      L0: -4.55343205, LDot: 19140.30268499,
      w0: -23.94362959, wDot: 0.44441088,
      O0: 49.55953891, ODot: -0.29257343
    },
    {
      key: 'jupiter', name: '木星', nameEn: 'Jupiter', symbol: '♃', kind: 'gas-giant',
      periodDays: 4332.59, synodicDays: 398.88, massInv: 1047.3486, color: '#d8ad78',
      a0: 5.20288700, aDot: -0.00011607,
      e0: 0.04838624, eDot: -0.00013253,
      I0: 1.30439695, IDot: -0.00183714,
      L0: 34.39644051, LDot: 3034.74612775,
      w0: 14.72847983, wDot: 0.21252668,
      O0: 100.47390909, ODot: 0.20469106,
      b: -0.00012452, c: 0.06064060, s: -0.35635438, f: 38.35125000
    },
    {
      key: 'saturn', name: '土星', nameEn: 'Saturn', symbol: '♄', kind: 'gas-giant',
      periodDays: 10759.22, synodicDays: 378.09, massInv: 3497.898, color: '#c8b07a',
      a0: 9.53667594, aDot: -0.00125060,
      e0: 0.05386179, eDot: -0.00050991,
      I0: 2.48599187, IDot: 0.00193609,
      L0: 49.95424423, LDot: 1222.49362201,
      w0: 92.59887831, wDot: -0.41897216,
      O0: 113.66242448, ODot: -0.28867794,
      b: 0.00025899, c: -0.13434469, s: 0.87320147, f: 38.35125000
    },
    {
      key: 'uranus', name: '天王星', nameEn: 'Uranus', symbol: '♅', kind: 'ice-giant',
      periodDays: 30688.5, synodicDays: 369.66, massInv: 22902.98, color: '#7cc5bd',
      a0: 19.18916464, aDot: -0.00196176,
      e0: 0.04725744, eDot: -0.00004397,
      I0: 0.77263783, IDot: -0.00242939,
      L0: 313.23810451, LDot: 428.48202785,
      w0: 170.95427630, wDot: 0.40805281,
      O0: 74.01692503, ODot: 0.04240589,
      b: 0.00058331, c: -0.97731848, s: 0.17689245, f: 7.67025000
    },
    {
      key: 'neptune', name: '海王星', nameEn: 'Neptune', symbol: '♆', kind: 'ice-giant',
      periodDays: 60182.0, synodicDays: 367.49, massInv: 19412.24, color: '#8d8cd6',
      a0: 30.06992276, aDot: 0.00026291,
      e0: 0.00859048, eDot: 0.00005105,
      I0: 1.77004347, IDot: 0.00035372,
      L0: -55.12002969, LDot: 218.45945325,
      w0: 44.96476227, wDot: -0.32241464,
      O0: 131.78422574, ODot: -0.00508664,
      b: -0.00041348, c: 0.68346318, s: -0.10162547, f: 7.67025000
    },
    {
      key: 'pluto', name: '冥王星（柯伊伯带 3:2 矮行星）', nameEn: 'Pluto (KBO)', symbol: '♇', kind: 'kuiper',
      periodDays: 90560.0, synodicDays: 366.73, massInv: 135000000, color: '#a595a8',
      a0: 39.48211675, aDot: -0.00031596,
      e0: 0.24882730, eDot: 0.00005170,
      I0: 17.14001206, IDot: 0.00004818,
      L0: 238.92903833, LDot: 145.20780515,
      w0: 224.06891629, wDot: -0.04062942,
      O0: 110.30393684, ODot: -0.01183482,
      b: -0.01262724, c: 0, s: 0, f: 0
    }
  ];

  // Solve Kepler's Equation M = E - e*sin(E) in radians via Newton-Raphson
  function solveKepler(Mrad, e) {
    let E = Mrad + e * Math.sin(Mrad) * (1 + e * Math.cos(Mrad));
    for (let i = 0; i < 8; i++) {
      const dE = (E - e * Math.sin(E) - Mrad) / (1 - e * Math.cos(E));
      E -= dE;
      if (Math.abs(dE) < 1e-10) break;
    }
    return E;
  }

  function solveHeliocentric(el, T) {
    const a = el.a0 + el.aDot * T;
    const e = el.e0 + el.eDot * T;
    const I = (el.I0 + el.IDot * T) * DEG;
    const L = el.L0 + el.LDot * T;
    const wbar = el.w0 + el.wDot * T;
    const O = (el.O0 + el.ODot * T) * DEG;
    const omega = (wbar - (el.O0 + el.ODot * T)) * DEG;

    let Mdeg = L - wbar;
    if (el.b) Mdeg += el.b * T * T;
    if (el.f) Mdeg += el.c * Math.cos(el.f * T * DEG) + el.s * Math.sin(el.f * T * DEG);
    const Mrad = norm180(Mdeg) * DEG;
    const E = solveKepler(Mrad, e);

    const xPrime = a * (Math.cos(E) - e);
    const yPrime = a * Math.sqrt(1 - e * e) * Math.sin(E);

    const cosO = Math.cos(O), sinO = Math.sin(O);
    const cosW = Math.cos(omega), sinW = Math.sin(omega);
    const cosI = Math.cos(I), sinI = Math.sin(I);

    const x = (cosW * cosO - sinW * sinO * cosI) * xPrime + (-sinW * cosO - cosW * sinO * cosI) * yPrime;
    const y = (cosW * sinO + sinW * cosO * cosI) * xPrime + (-sinW * sinO + cosW * cosO * cosI) * yPrime;
    const z = (sinW * sinI) * xPrime + (cosW * sinI) * yPrime;

    const r = Math.hypot(x, y, z);
    const helioLon = norm360(Math.atan2(y, x) * RAD);
    const helioLat = Math.asin(clamp(z / r, -1, 1)) * RAD;
    const perihelionDist = a * (1 - e);
    const aphelionDist = a * (1 + e);
    const radialPct = clamp((aphelionDist - r) / (aphelionDist - perihelionDist), 0, 1);

    return {
      key: el.key, name: el.name, nameEn: el.nameEn, symbol: el.symbol, kind: el.kind, color: el.color,
      periodDays: el.periodDays, synodicDays: el.synodicDays, massInv: el.massInv,
      a, e, x, y, z, r, helioLon, helioLat, perihelionDist, aphelionDist, radialPct
    };
  }

  function computePlanetsAtJD(jd) {
    const T = (jd - 2451545.0) / 36525.0;
    const raw = PLANET_ELEMENTS.map(el => solveHeliocentric(el, T));
    const earth = raw.find(p => p.key === 'earth');

    // Compute 1-day delta to detect geocentric angular speed, retrograde, and stationary points
    const Tnext = (jd + 1 - 2451545.0) / 36525.0;
    const rawNext = PLANET_ELEMENTS.map(el => solveHeliocentric(el, Tnext));
    const earthNext = rawNext.find(p => p.key === 'earth');

    const sunLon = norm360(Math.atan2(-earth.y, -earth.x) * RAD);

    const planets = raw.map((p, i) => {
      if (p.key === 'earth') {
        return {
          ...p,
          geoLon: null, geoLat: null, delta: 0, elongation: 0,
          dailySpeed: 0, retrograde: false, stationary: false, synodicLabel: '观测原点（日心 1.00 AU）'
        };
      }
      const gx = p.x - earth.x;
      const gy = p.y - earth.y;
      const gz = p.z - earth.z;
      const delta = Math.hypot(gx, gy, gz);
      const geoLon = norm360(Math.atan2(gy, gx) * RAD);
      const geoLat = Math.asin(clamp(gz / delta, -1, 1)) * RAD;

      const pn = rawNext[i];
      const geoLonNext = norm360(Math.atan2(pn.y - earthNext.y, pn.x - earthNext.x) * RAD);
      const dailySpeed = norm180(geoLonNext - geoLon);
      const retrograde = dailySpeed < 0;
      const meanRate = 360 / p.periodDays;
      const stationary = Math.abs(dailySpeed) < Math.max(0.015, meanRate * 0.14);

      const elongation = norm180(geoLon - sunLon);
      const absElong = Math.abs(elongation);
      const isInner = p.a < 1;
      let synodicLabel = '常态运行';
      if (stationary) {
        synodicLabel = '视速归零 · 留位转折';
      } else if (isInner) {
        if (absElong < 10 && delta < 1) synodicLabel = '下合近地窗';
        else if (absElong < 10 && delta >= 1) synodicLabel = '上合远日窗';
        else if ((p.key === 'mercury' && absElong > 18) || (p.key === 'venus' && absElong > 42)) {
          synodicLabel = elongation > 0 ? '东大距（昏星极角）' : '西大距（晨星极角）';
        } else {
          synodicLabel = elongation > 0 ? '昏星阶段' : '晨星阶段';
        }
      } else {
        if (absElong > 168) synodicLabel = '冲日近地峰';
        else if (absElong < 12) synodicLabel = '合日隐伏期';
        else if (Math.abs(absElong - 90) < 8) synodicLabel = elongation > 0 ? '东方照（正交）' : '西方照（正交）';
        else if (retrograde) synodicLabel = '地球超车 · 视逆行期';
      }

      return { ...p, geoLon, geoLat, delta, elongation, dailySpeed, retrograde, stationary, synodicLabel };
    });

    // Solar System Barycenter (SSB) vector in AU and Solar Radii
    let massSum = 0;
    let bx = 0, by = 0, bz = 0;
    for (const p of raw) {
      if (!p.massInv) continue;
      const w = 1 / p.massInv;
      massSum += w;
      bx += w * p.x;
      by += w * p.y;
      bz += w * p.z;
    }
    const denom = 1 + massSum;
    bx /= denom; by /= denom; bz /= denom;
    const distAU = Math.hypot(bx, by, bz);
    const distSolarRadii = distAU * AU_IN_SOLAR_RADII;
    const baryLon = norm360(Math.atan2(by, bx) * RAD);

    const jup = planets.find(p => p.key === 'jupiter');
    const sat = planets.find(p => p.key === 'saturn');
    const ven = planets.find(p => p.key === 'venus');
    const jupSatSep = Math.abs(norm180(jup.helioLon - sat.helioLon));
    const earthVenusSep = norm360(ven.helioLon - earth.helioLon);

    return {
      planets,
      earth,
      sunLon,
      barycenter: {
        x: bx, y: by, z: bz,
        distAU,
        distSolarRadii,
        outsideSun: distSolarRadii > 1.0,
        lon: baryLon
      },
      resonances: {
        jupSatSep,
        jupSatPhaseLabel: jupSatSep < 12 ? '木土大合窗口'
          : Math.abs(jupSatSep - 180) < 12 ? '木土对冲分力'
            : Math.abs(jupSatSep - 90) < 10 ? '木土正交张力'
              : '木土 2:5 移行段',
        earthVenusSep,
        venusPentagramStep: Math.floor((earthVenusSep / 360) * 5) + 1
      }
    };
  }

  function computeSolarMetrics(jd, latDeg, lonDeg, earth) {
    const T = (jd - 2451545.0) / 36525.0;
    const eps = (23.439291 - 0.0130042 * T) * DEG;
    // Precess J2000.0 ecliptic longitude to mean equinox of date (~50.29"/yr)
    const precDeg = 1.396971 * T + 0.0003086 * T * T;
    const sunLon = norm360(Math.atan2(-earth.y, -earth.x) * RAD + precDeg);
    const lam = sunLon * DEG;

    const alpha = norm360(Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)) * RAD);
    const delta = Math.asin(clamp(Math.sin(eps) * Math.sin(lam), -1, 1)) * RAD;

    const gmst = norm360(280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * T * T);
    const lst = norm360(gmst + lonDeg);
    const ha = norm180(lst - alpha);
    const trueSolarHour = ((12 + ha / 15) % 24 + 24) % 24;

    const phi = latDeg * DEG;
    const dec = delta * DEG;
    const haRad = ha * DEG;

    const sinAlt = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(haRad);
    const altitude = Math.asin(clamp(sinAlt, -1, 1)) * RAD;
    const azimuth = norm360(
      Math.atan2(Math.sin(haRad), Math.cos(haRad) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) * RAD + 180
    );

    // Day length and daily rate of change (minutes/day)
    const dayLengthForDec = decRad => {
      const cosH0 = -Math.tan(phi) * Math.tan(decRad);
      if (cosH0 <= -1) return 24;
      if (cosH0 >= 1) return 0;
      return (2 * Math.acos(cosH0) * RAD) / 15;
    };
    const dayLengthHours = dayLengthForDec(dec);
    const lamTomorrow = (sunLon + 0.9856) * DEG;
    const decTomorrow = Math.asin(clamp(Math.sin(eps) * Math.sin(lamTomorrow), -1, 1));
    const dayLengthDeltaMin = (dayLengthForDec(decTomorrow) - dayLengthHours) * 60;

    // Irradiance factor relative to 1 AU mean (1361 W/m^2)
    const irradianceWm2 = 1361 / (earth.r * earth.r);
    const irradiancePct = (1 / (earth.r * earth.r) - 1) * 100;

    // Solar-orbital seasonal phase (true physical basis of tropical zodiac!)
    const seasonSector = Math.floor(sunLon / 45) % 8;
    const seasonNames = [
      '春分升斜段 · 昼长增速峰', '立夏积热段 · 北倾加速',
      '夏至北极段 · 辐照高位', '立秋退斜段 · 倾角回落',
      '秋分降斜段 · 昼长衰减峰', '立冬收敛段 · 南倾加速',
      '冬至南极段 · 谷底转折', '立春复苏段 · 光周期回升'
    ];

    // 6 Photobiological Solar-Altitude Windows (replaces arbitrary 24 Chaldean hours)
    const isMorning = trueSolarHour < 12;
    let windowKey, windowName, windowTag, windowGuidance;
    if (altitude < -18) {
      windowKey = 'deep-night';
      windowName = '真天文暗期 · 深度休眠窗';
      windowTag = '零直射光 · 核心体温低谷区';
      windowGuidance = '严格避免蓝光暴露；只宜静观、梦境记录或深度休眠，不做高耗能决策。';
    } else if (altitude < 0 && isMorning) {
      windowKey = 'dawn-twilight';
      windowName = '天文晨光 · 皮质醇前导窗';
      windowTag = '低照度渐亮 · 节律唤醒前奏';
      windowGuidance = '神经系统由副交感切向交感；适合清点当日唯一主轴，不急于接收杂讯。';
    } else if (altitude >= 0 && altitude < 16 && isMorning) {
      windowKey = 'morning-blue';
      windowName = '低角蓝移窗 · 昼夜锚定黄金期';
      windowTag = 'ipRGC 光敏峰值 · 生物钟校时窗';
      windowGuidance = '真实物理信号最强烈的立意窗口：户外受光 10–15 分钟即可锁定全天昼夜相位，最宜立定当日誓约与启动高难任务。';
    } else if (altitude >= 16 && Math.abs(trueSolarHour - 12) <= 3.0) {
      windowKey = 'zenith-drive';
      windowName = '高辐照直射窗 · 极昼执行期';
      windowTag = '太阳辐照与警觉峰值';
      windowGuidance = '热能与光能通量最高，适合推进外部阻力最大的工作、公开沟通、果断裁决。';
    } else if (altitude >= 0 && !isMorning) {
      windowKey = 'golden-harvest';
      windowName = '午后红移 · 黄金整理窗';
      windowTag = '色温下降 · 能量回落整合';
      windowGuidance = '适合复核细节、关系校准、文档归档与收束战线，避免新开高亢议题。';
    } else {
      windowKey = 'dusk-melatonin';
      windowName = '暮光暗适应 · 褪黑素开启窗';
      windowTag = '交感退场 · 内省与剥离噪声';
      windowGuidance = '调暗室内人工光源，适合写反思日志、符印绘制与情绪剥离，让大脑平稳入夜。';
    }

    // 24-hour altitude curve sampled every 30 min in local apparent solar time
    const curve = [];
    for (let h = 0; h <= 24; h += 0.5) {
      const haSample = (h - 12) * 15 * DEG;
      const altSample = Math.asin(clamp(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(haSample), -1, 1)) * RAD;
      curve.push({ solarHour: h, altitude: altSample });
    }

    // Classical Chaldean comparison for the same local time (to explicitly contrast!)
    const chaldeanOrder = ['土星', '木星', '火星', '太阳', '金星', '水星', '月亮'];
    const weekdayRulerIdx = [3, 6, 2, 5, 1, 4, 0]; // Sun=0..Sat=6 -> index in chaldeanOrder
    const approxDate = jdToDate(jd);
    const localHour = ((approxDate.getUTCHours() + lonDeg / 15) % 24 + 24) % 24;
    const sunriseSolar = dayLengthHours > 0 && dayLengthHours < 24 ? 12 - dayLengthHours / 2 : 6;
    const sunsetSolar = dayLengthHours > 0 && dayLengthHours < 24 ? 12 + dayLengthHours / 2 : 18;
    let chaldeanHourIdx = 0;
    if (trueSolarHour >= sunriseSolar && trueSolarHour < sunsetSolar && dayLengthHours > 0) {
      chaldeanHourIdx = Math.min(11, Math.floor(((trueSolarHour - sunriseSolar) / dayLengthHours) * 12));
    } else {
      const nightLen = Math.max(0.1, 24 - dayLengthHours);
      const sinceSunset = trueSolarHour >= sunsetSolar ? trueSolarHour - sunsetSolar : trueSolarHour + (24 - sunsetSolar);
      chaldeanHourIdx = 12 + Math.min(11, Math.floor((sinceSunset / nightLen) * 12));
    }
    const dayShift = trueSolarHour < sunriseSolar ? -1 : 0;
    const wd = ((approxDate.getUTCDay() + dayShift) % 7 + 7) % 7;
    const classicalDayRuler = chaldeanOrder[weekdayRulerIdx[wd]];
    const classicalHourRuler = chaldeanOrder[(weekdayRulerIdx[wd] + chaldeanHourIdx) % 7];

    return {
      sunLon, alpha, delta, altitude, azimuth, trueSolarHour,
      dayLengthHours, dayLengthDeltaMin, sunriseSolar, sunsetSolar,
      earthDistanceAU: earth.r, irradianceWm2, irradiancePct,
      seasonName: seasonNames[seasonSector],
      windowKey, windowName, windowTag, windowGuidance,
      curve,
      classicalContrast: {
        dayRuler: classicalDayRuler,
        hourRuler: classicalHourRuler,
        hourNumber: chaldeanHourIdx + 1,
        localHourApprox: localHour
      }
    };
  }

  function computeLunarAndTides(jd, sunLon, earthR) {
    const T = (jd - 2451545.0) / 36525.0;
    const Lp = norm360(218.3164477 + 481267.88123421 * T);
    const D = norm360(297.8501921 + 445267.1114034 * T) * DEG;
    const M = norm360(357.5291092 + 35999.0502909 * T) * DEG;
    const Mp = norm360(134.9633964 + 477198.8675055 * T) * DEG;
    const F = norm360(93.2720950 + 483202.0175233 * T) * DEG;

    const dLon =
      6.288774 * Math.sin(Mp) +
      1.274027 * Math.sin(2 * D - Mp) +
      0.658314 * Math.sin(2 * D) +
      0.213618 * Math.sin(2 * Mp) -
      0.185116 * Math.sin(M) -
      0.114332 * Math.sin(2 * F);

    const moonLon = norm360(Lp + dLon);
    const distanceKm =
      385000.56 -
      20905.355 * Math.cos(Mp) -
      3699.111 * Math.cos(2 * D - Mp) -
      2955.968 * Math.cos(2 * D) -
      569.925 * Math.cos(2 * Mp) +
      246.158 * Math.cos(2 * D - 2 * Mp) -
      204.586 * Math.cos(2 * D - M);

    const phaseAngle = norm360(moonLon - sunLon);
    const illumination = (1 - Math.cos(phaseAngle * DEG)) / 2;

    const phaseNames = ['新月·朔', '蛾眉月', '上弦月', '盈凸月', '满月·望', '亏凸月', '下弦月', '残月'];
    const phaseIdx = Math.floor(((phaseAngle + 22.5) % 360) / 45);
    const phaseName = phaseNames[phaseIdx];

    // Real M2 + S2 semi-diurnal tidal envelope superposition
    const lunarTideFactor = Math.pow(384400 / distanceKm, 3);
    const solarTideFactor = 0.4605 * Math.pow(1 / earthR, 3);
    const combinedTide = Math.sqrt(
      lunarTideFactor * lunarTideFactor +
      solarTideFactor * solarTideFactor +
      2 * lunarTideFactor * solarTideFactor * Math.cos(2 * phaseAngle * DEG)
    );
    const tidePct = clamp(((combinedTide - 0.38) / (1.68 - 0.38)) * 100, 0, 100);

    let tidalRegime = '过渡潮势';
    if (combinedTide >= 1.48) tidalRegime = '近地朔望特大潮（Perigean Spring）';
    else if (combinedTide >= 1.26) tidalRegime = '朔望大潮（Spring Tide）';
    else if (combinedTide <= 0.60) tidalRegime = '远地小潮低谷（Apogean Neap）';
    else if (combinedTide <= 0.78) tidalRegime = '弦月小潮（Neap Tide）';

    const apsisState = distanceKm < 366000 ? '近地点强化区' : distanceKm > 401000 ? '远地点缓释区' : '中距过渡区';

    return {
      moonLon, distanceKm, phaseAngle, illumination, phaseName,
      lunarTideFactor, solarTideFactor, combinedTide, tidePct, tidalRegime, apsisState
    };
  }

  // Beta Persei (Algol) real eclipsing binary elements (GCVS/AAVSO)
  // Primary eclipse duration ~9.8h (+/- 4.9h around phase 0), dimming from V=2.12 to V=3.39
  function computeAlgol(jd) {
    const P = 2.8673285;
    const JD0 = 2445641.5135;
    const cycles = (jd - JD0) / P;
    const phase = ((cycles % 1) + 1) % 1;
    const distFromZero = Math.min(phase, 1 - phase);
    const hoursFromMin = distFromZero * P * 24;
    const inEclipse = hoursFromMin <= 4.9;
    const nextMinHours = (1 - phase) * P * 24;

    // Smooth physical-style light curve approximation (mag 2.12 baseline, 3.39 primary, 2.18 secondary)
    function magnitudeAtPhase(phi) {
      const d0 = Math.min(phi, 1 - phi);
      const halfWidth = 4.9 / (P * 24);
      if (d0 < halfWidth) {
        const u = Math.cos((d0 / halfWidth) * (Math.PI / 2));
        return 2.12 + 1.27 * Math.pow(u, 1.55);
      }
      const d5 = Math.abs(phi - 0.5);
      if (d5 < halfWidth * 0.85) {
        const u = Math.cos((d5 / (halfWidth * 0.85)) * (Math.PI / 2));
        return 2.12 + 0.07 * Math.pow(u, 1.5);
      }
      return 2.12;
    }

    const magnitude = magnitudeAtPhase(phase);
    return {
      periodDays: P,
      phase,
      hoursFromMin,
      inEclipse,
      nextMinHours,
      nextMinDate: jdToDate(jd + nextMinHours / 24),
      magnitude,
      statusLabel: inEclipse ? '主食掩蔽进行中（目视变暗）' : nextMinHours < 12 ? '临近主食（12h 内）' : '常亮双星相位',
      magnitudeAtPhase
    };
  }

  // Solar Cycle 25/26 deterministic baseline (Schwabe 11-year & Hale 22-year magnetic cycle)
  function computeSolarCycle(date) {
    const year = date.getUTCFullYear() + (date.getUTCMonth() + date.getUTCDate() / 31) / 12;
    const cycleLen = 11.0;
    const cycle25Start = 2019.95;
    const rawCycles = (year - cycle25Start) / cycleLen;
    const cycleNum = 25 + Math.floor(rawCycles);
    const phase = ((rawCycles % 1) + 1) % 1; // 0 = minimum, ~0.42 = maximum

    // Asymmetric Hathaway-style envelope peaking near phase 0.42
    const x = phase / 0.42;
    const activityIndex = clamp(Math.pow(x, 2.3) * Math.exp(2.3 * (1 - x)), 0, 1);
    const estSunspotNumber = Math.round(8 + activityIndex * 148);
    let phaseLabel = '下降退潮期';
    if (phase < 0.14 || phase > 0.88) phaseLabel = '太阳极小静默期';
    else if (phase < 0.34) phaseLabel = '快速爬升期';
    else if (phase < 0.54) phaseLabel = '极大高发期（耀斑/地磁活跃）';

    const halePolarity = cycleNum % 2 === 1 ? '海尔 22 年磁极 · 正向半周' : '海尔 22 年磁极 · 反向半周';

    return {
      cycleNum,
      phase,
      activityIndex,
      estSunspotNumber,
      phaseLabel,
      halePolarity
    };
  }

  function computeSnapshot(date, latDeg = 39.9042, lonDeg = 116.4074) {
    const jd = dateToJD(date);
    const system = computePlanetsAtJD(jd);
    const solar = computeSolarMetrics(jd, latDeg, lonDeg, system.earth);
    const lunar = computeLunarAndTides(jd, solar.sunLon, system.earth.r);
    const algol = computeAlgol(jd);
    const solarCycle = computeSolarCycle(date);

    return {
      date,
      jd,
      latDeg,
      lonDeg,
      solar,
      lunar,
      planets: system.planets,
      barycenter: system.barycenter,
      resonances: system.resonances,
      algol,
      solarCycle
    };
  }

  // Real Keplerian Harmonices Mundi angular-speed ratio at perihelion vs aphelion: ((1+e)/(1-e))^2
  function keplerHarmonic(planetKey) {
    const el = PLANET_ELEMENTS.find(p => p.key === planetKey) || PLANET_ELEMENTS[0];
    const e = el.e0;
    const omegaRatio = Math.pow((1 + e) / (1 - e), 2);
    const cents = 1200 * Math.log2(omegaRatio);
    // Transpose orbital frequency (1 / periodSeconds) upward by octaves into ~220-440 Hz range
    const freqHz = 1 / (el.periodDays * 86400);
    const octaves = Math.ceil(Math.log2(220 / freqHz));
    const baseHz = freqHz * Math.pow(2, octaves);
    const periHz = baseHz * Math.sqrt(omegaRatio);
    const aphHz = baseHz / Math.sqrt(omegaRatio);
    return {
      key: el.key, name: el.name, nameEn: el.nameEn, e, omegaRatio, cents, octaves,
      baseHz, periHz, aphHz
    };
  }

  // Generate real synodic chord points between two planets over N inner orbits
  function generateSynodicMandala(keyA, keyB, steps = 260, cycles = 8) {
    const pA = PLANET_ELEMENTS.find(p => p.key === keyA) || PLANET_ELEMENTS[1];
    const pB = PLANET_ELEMENTS.find(p => p.key === keyB) || PLANET_ELEMENTS[2];
    const outer = pA.a0 >= pB.a0 ? pA : pB;
    const inner = pA.a0 >= pB.a0 ? pB : pA;
    const rOuter = 100;
    const rInner = clamp((inner.a0 / outer.a0) * 100, 26, 78);
    const totalDays = outer.periodDays * cycles;
    const chords = [];
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * totalDays;
      const a1 = (2 * Math.PI * t) / inner.periodDays - Math.PI / 2;
      const a2 = (2 * Math.PI * t) / outer.periodDays - Math.PI / 2;
      chords.push({
        x1: rInner * Math.cos(a1),
        y1: rInner * Math.sin(a1),
        x2: rOuter * Math.cos(a2),
        y2: rOuter * Math.sin(a2)
      });
    }
    return { inner, outer, rInner, rOuter, totalDays, chords };
  }

  // Scan next 30 days (12h steps) for the 3 cleanest astrophysical windows matching a practical intention
  function scanElectionWindows(startDate, latDeg, lonDeg, goalKey = 'launch') {
    const candidates = [];
    const startMs = startDate.getTime();
    for (let step = 1; step <= 60; step++) {
      const d = new Date(startMs + step * 12 * 3600000);
      const snap = computeSnapshot(d, latDeg, lonDeg);
      let score = 0;
      const reasons = [];

      const { lunar, solar, planets, algol, barycenter } = snap;
      const mercury = planets.find(p => p.key === 'mercury');
      const venus = planets.find(p => p.key === 'venus');
      const mars = planets.find(p => p.key === 'mars');

      if (goalKey === 'launch') {
        // Best for initiating long-arc commitments: waxing moon approaching spring tide, growing/strong daylight, Mercury direct
        const waxing = lunar.phaseAngle > 10 && lunar.phaseAngle < 165;
        if (waxing) { score += 28; reasons.push(`盈月增量相位（${lunar.phaseName}，照度 ${Math.round(lunar.illumination * 100)}%）`); }
        if (lunar.combinedTide >= 1.24) { score += 24; reasons.push(`潮汐势增强（${lunar.combinedTide.toFixed(2)}×，${lunar.tidalRegime.split('（')[0]}）`); }
        if (!mercury.retrograde) { score += 16; reasons.push('水星顺行（信息与执行通道无视逆行折返）'); }
        if (!algol.inEclipse) { score += 10; }
        if (solar.dayLengthDeltaMin > 0) {
          score += 12;
          reasons.push(solar.dayLengthDeltaMin < 0.05 ? '日照触底回升（冬至拐点后转增）' : `日照时长递增（+${solar.dayLengthDeltaMin.toFixed(1)} 分/日）`);
        }
        if (barycenter.outsideSun) { score += 6; reasons.push(`太阳系质心偏离日面（${barycenter.distSolarRadii.toFixed(2)} R☉）`); }
      } else if (goalKey === 'prune') {
        // Best for cutting losses, boundary reset, audit: waning moon / neap or Algol eclipse shadow audit
        const waning = lunar.phaseAngle > 190 && lunar.phaseAngle < 350;
        if (waning) { score += 30; reasons.push(`亏月减量相位（${lunar.phaseName}），天然契合削减与止损`); }
        if (algol.inEclipse || algol.nextMinHours < 6) { score += 28; reasons.push('大陵五 2.87 天主食掩蔽窗口：直面盲区与阴影结构'); }
        if (lunar.combinedTide <= 0.80) { score += 20; reasons.push(`弦月小潮低位（${lunar.combinedTide.toFixed(2)}×），外部扰动低、利于冷静切割`); }
        if (mars.retrograde || mars.stationary) { score += 12; reasons.push(`火星${mars.synodicLabel}：适合回收外耗战线`); }
      } else if (goalKey === 'deepwork') {
        // Best for quiet synthesis, writing, inner work: neap tide + dark/new moon or quarter
        if (lunar.combinedTide <= 0.82) { score += 32; reasons.push(`小潮低势场（${lunar.combinedTide.toFixed(2)}×），节律平稳、低噪声`); }
        if (lunar.illumination < 0.25) { score += 24; reasons.push(`低夜光新月/残月窗（照度 ${Math.round(lunar.illumination * 100)}%），适合深度沉潜`); }
        if (mercury.stationary || mercury.retrograde) { score += 18; reasons.push(`水星${mercury.synodicLabel}：利于回头重读、重构底层逻辑`); }
        if (solar.dayLengthDeltaMin < 0) { score += 10; reasons.push('日照收敛期，利于向内蓄积'); }
      } else if (goalKey === 'publish') {
        // Best for public release, visibility, peak push: near Full Moon spring tide + high illumination
        if (lunar.illumination >= 0.82) { score += 32; reasons.push(`高照度满月窗口（${lunar.phaseName}，${Math.round(lunar.illumination * 100)}%）`); }
        if (lunar.combinedTide >= 1.28) { score += 26; reasons.push(`朔望大潮势峰（${lunar.combinedTide.toFixed(2)}×），物理潮幅极大`); }
        if (!mercury.retrograde && !venus.retrograde) { score += 18; reasons.push('水金双星顺行，外部表达与对接清晰'); }
        if (Math.abs(mars.elongation) > 140) { score += 12; reasons.push('火星近冲高能相位，推进张力强'); }
      } else if (goalKey === 'calibrate') {
        // Relationship, aesthetic & strategic calibration: Venus angular prominence + balanced quadrature
        const venusElong = Math.abs(venus.elongation);
        if (venusElong > 25) { score += 26; reasons.push(`金星距角开阔（${venusElong.toFixed(1)}°，${venus.synodicLabel}）`); }
        if (Math.abs(lunar.combinedTide - 1.0) < 0.22) { score += 24; reasons.push(`潮汐势居中平衡（${lunar.combinedTide.toFixed(2)}×），避免极端摆动`); }
        if (Math.abs(lunar.phaseAngle - 90) < 25 || Math.abs(lunar.phaseAngle - 270) < 25) {
          score += 22; reasons.push(`${lunar.phaseName}正交校验点：检视投入产出失衡`);
        }
        if (venus.stationary) { score += 18; reasons.push('金星留位转折：审美与关系价值重估窗'); }
      } else {
        // Periodic review: syzygy / quarter / stationary turning points
        const nearTurn = [0, 90, 180, 270].some(deg => Math.abs(norm180(lunar.phaseAngle - deg)) < 14);
        if (nearTurn) { score += 30; reasons.push(`月相四分转折点（${lunar.phaseName}），天然的周期边界`); }
        const anyStationary = planets.find(p => p.stationary);
        if (anyStationary) { score += 26; reasons.push(`${anyStationary.name}留位转折（视速归零），适合阶段性复盘`); }
        if (Math.abs(solar.dayLengthDeltaMin) > 1.6) { score += 16; reasons.push(`日照长度快速变迁（${solar.dayLengthDeltaMin > 0 ? '+' : ''}${solar.dayLengthDeltaMin.toFixed(1)} 分/日）`); }
        if (lunar.distanceKm < 368000 || lunar.distanceKm > 400000) { score += 12; reasons.push(`月球处于${lunar.apsisState}（${Math.round(lunar.distanceKm).toLocaleString('en-US')} km）`); }
      }

      if (!reasons.length) {
        reasons.push(`潮汐势 ${lunar.combinedTide.toFixed(2)}× · ${lunar.phaseName} · ${solar.seasonName}`);
      }
      candidates.push({ date: d, score, snap, reasons });
    }

    // Pick top 3 spaced at least 3 days apart so they represent distinct windows
    candidates.sort((a, b) => b.score - a.score);
    const chosen = [];
    for (const c of candidates) {
      if (chosen.every(x => Math.abs(x.date.getTime() - c.date.getTime()) >= 3 * 86400000)) {
        chosen.push(c);
        if (chosen.length === 3) break;
      }
    }
    return chosen.sort((a, b) => a.date - b.date);
  }

  window.StarmagicCosmosEphemeris = {
    PLANET_ELEMENTS,
    dateToJD,
    jdToDate,
    computeSnapshot,
    keplerHarmonic,
    generateSynodicMandala,
    scanElectionWindows
  };
})();
