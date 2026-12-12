(() => {
  const PRACTICE = window.STARMAGIC_PRACTICE;
  if (!PRACTICE || !PRACTICE.reference) return;

  const REF = PRACTICE.reference;
  const PLANETS = REF.planets || [];
  const STARS = REF.behenianStars || [];
  const planetByKey = new Map(PLANETS.map(p => [p.key, p]));

  const WEEKDAYS = [
    { idx: 0, cn: '星期日', ruler: 'Sun' },
    { idx: 1, cn: '星期一', ruler: 'Moon' },
    { idx: 2, cn: '星期二', ruler: 'Mars' },
    { idx: 3, cn: '星期三', ruler: 'Mercury' },
    { idx: 4, cn: '星期四', ruler: 'Jupiter' },
    { idx: 5, cn: '星期五', ruler: 'Venus' },
    { idx: 6, cn: '星期六', ruler: 'Saturn' }
  ];

  const SIGNS = [
    '白羊座', '金牛座', '双子座', '巨蟹座', '狮子座', '处女座',
    '天秤座', '天蝎座', '射手座', '摩羯座', '水瓶座', '双鱼座'
  ];

  // Exact classical essential dignity lookup table (7 planets × 12 signs)
  const DIGNITY_TABLE = {
    Saturn:  { domicile: ['摩羯座', '水瓶座'], exaltation: ['天秤座'], detriment: ['巨蟹座', '狮子座'], fall: ['白羊座'] },
    Jupiter: { domicile: ['射手座', '双鱼座'], exaltation: ['巨蟹座'], detriment: ['双子座', '处女座'], fall: ['摩羯座'] },
    Mars:    { domicile: ['白羊座', '天蝎座'], exaltation: ['摩羯座'], detriment: ['天秤座', '金牛座'], fall: ['巨蟹座'] },
    Sun:     { domicile: ['狮子座'],           exaltation: ['白羊座'], detriment: ['水瓶座'],           fall: ['天秤座'] },
    Venus:   { domicile: ['金牛座', '天秤座'], exaltation: ['双鱼座'], detriment: ['天蝎座', '白羊座'], fall: ['处女座'] },
    Mercury: { domicile: ['双子座', '处女座'], exaltation: ['处女座'], detriment: ['射手座', '双鱼座'], fall: ['双鱼座'] },
    Moon:    { domicile: ['巨蟹座'],           exaltation: ['金牛座'], detriment: ['摩羯座'],           fall: ['天蝎座'] }
  };

  const SECT_MAP = {
    Saturn: '昼星', Jupiter: '昼星', Sun: '昼星',
    Mars: '夜星', Venus: '夜星', Moon: '夜星',
    Mercury: '中性（随晨昏与相位而定）'
  };

  const PLANET_ROLE_MAIN = {
    Saturn: '定规矩、筑边界、稳固地产与长期契约',
    Jupiter: '拓宽财路、增进声望与争取合法支持',
    Mars: '克服迟疑，果断行事，守护自身',
    Sun: '彰显中心权威、提振心力与澄明方向',
    Venus: '增进和睦、吸引缘分与提升审美亲和',
    Mercury: '理顺文书谈判、精进术业与加速信息往来',
    Moon: '安顿心绪、促成大众共鸣与庇护旅途'
  };

  const PLANET_ROLE_MOD = {
    Saturn: '定下节律，守住长久的约定',
    Jupiter: '放大格局、气度与宽厚余地',
    Mars: '注入干脆利落的决断与执行力',
    Sun: '赋予光明磊落的定力与中心感',
    Venus: '调和锋芒，使其温和悦人、易于接受',
    Mercury: '补足条理、巧思与表达分寸',
    Moon: '使其顺应时势、贴合人心波动'
  };

  const HEBREW_VALS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200, 300, 400];

  const MODULES = [
    { key: 'all', label: '全科混练', space: 12400 },
    { key: 'hours', label: '行星时手算', space: 5400 },
    { key: 'dignities', label: '尊贵与排盘', space: 2400 },
    { key: 'kamea', label: '魔方与元音', space: 1800 },
    { key: 'calls49', label: '四十九呼唤', space: 900, minRank: 2 },
    { key: 'stars', label: '恒星与岁差', space: 900, minRank: 2 },
    { key: 'audit', label: '断代与辨伪', space: 1000, minRank: 2 }
  ];

  const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = arr => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  function fmtMin(m) {
    const w = ((Math.round(m) % 1440) + 1440) % 1440;
    return `${String(Math.floor(w / 60)).padStart(2, '0')}:${String(w % 60).padStart(2, '0')}`;
  }

  function makeChoices(correctText, distractorPool) {
    const unique = [];
    const seen = new Set([correctText]);
    for (const d of shuffle(distractorPool)) {
      if (!d || seen.has(d)) continue;
      seen.add(d);
      unique.push(d);
      if (unique.length === 3) break;
    }
    const all = shuffle([correctText, ...unique]);
    return { options: all, answer: all.indexOf(correctText) };
  }

  function foldVal(val, maxCell, mode) {
    let n = Math.abs(Math.floor(val));
    if (mode === 'nine') {
      while (n > 9) {
        if (n % 10 === 0) n = Math.floor(n / 10);
        else n = String(n).split('').reduce((s, d) => s + Number(d), 0);
      }
      return Math.min(n, maxCell);
    }
    while (n > maxCell) {
      if (n % 10 === 0) n = Math.floor(n / 10);
      else {
        const s = String(n).split('').reduce((a, d) => a + Number(d), 0);
        n = s === n ? ((n - 1) % maxCell) + 1 : s;
      }
    }
    return n;
  }

  /* =========================================
     GENERATOR 1: PLANETARY HOURS (5,400+ combos)
     ========================================= */
  function genHoursQuestion(maxRank) {
    const variant = randInt(0, maxRank === 1 ? 1 : 3);
    const wd = pick(WEEKDAYS);
    const ruler = planetByKey.get(wd.ruler);
    const startIdx = ruler.chaldeanIdx;

    if (variant === 0) {
      // Exact unequal planetary hour & ruler at a concrete time
      const dayLenMin = pick([48, 52, 55, 60, 65, 68, 72]); // clean integer minutes per day hour
      const nightLenMin = 120 - dayLenMin;
      const sr = 720 - 6 * dayLenMin; // symmetric around solar noon 12:00
      const ss = 720 + 6 * dayLenMin;
      const isNight = maxRank > 1 && Math.random() > 0.45;
      const idxInHalf = randInt(1, 12); // 1..12
      const globalIdx = isNight ? 12 + idxInHalf : idxInHalf;
      const startTime = isNight ? ss + (idxInHalf - 1) * nightLenMin : sr + (idxInHalf - 1) * dayLenMin;
      const queryTime = startTime + randInt(5, Math.min(dayLenMin, nightLenMin) - 5);
      const actualPlanet = PLANETS[(startIdx + globalIdx - 1) % 7];
      const halfLabel = isNight ? `夜间第 ${idxInHalf} 时（全天第 ${globalIdx} 时）` : `白昼第 ${idxInHalf} 时`;
      const correct = `${halfLabel} · ${actualPlanet.cn}（${actualPlanet.symbol}）`;

      const wrongReset = PLANETS[(0 + idxInHalf - 1) % 7];
      const wrongNext = PLANETS[(startIdx + globalIdx) % 7];
      const wrongPrev = PLANETS[(startIdx + globalIdx + 5) % 7];
      const wrongHalf = isNight
        ? `夜间第 ${idxInHalf === 12 ? 11 : idxInHalf + 1} 时 · ${wrongNext.cn}（${wrongNext.symbol}）`
        : `白昼第 ${idxInHalf === 12 ? 11 : idxInHalf + 1} 时 · ${wrongNext.cn}（${wrongNext.symbol}）`;

      const { options, answer } = makeChoices(correct, [
        `${halfLabel} · ${wrongNext.cn}（${wrongNext.symbol}）`,
        `${halfLabel} · ${wrongPrev.cn}（${wrongPrev.symbol}）`,
        `${halfLabel} · ${wrongReset.cn}（${wrongReset.symbol}）`,
        wrongHalf
      ]);

      return {
        module: 'hours',
        level: isNight ? 'L2' : 'L1',
        tradition: 'Astral',
        topic: '行星时实算',
        prompt: `${wd.cn}是${ruler.cn}日。当地 ${fmtMin(sr)} 日出，${fmtMin(ss)} 日落。白昼每时 ${dayLenMin} 分钟，夜间每时 ${nightLenMin} 分钟。${queryTime >= 1440 ? '次日凌晨' : '当日'} ${fmtMin(queryTime)} 是第几时，哪颗星当值？`,
        options,
        answer,
        hint: `从${isNight ? '日落' : '日出'}起，算出已经过了几个完整的时段，再往后数一格。七曜每七时轮换一周。`,
        explanation: `从${isNight ? '日落' : '日出'}到 ${fmtMin(queryTime)} 过了 ${queryTime - (isNight ? ss : sr)} 分钟。每段 ${isNight ? nightLenMin : dayLenMin} 分钟，已走完 ${idxInHalf - 1} 段，所以此刻是${halfLabel}。从${ruler.cn}起算，${isNight ? '日落后继续数，' : ''}第 ${globalIdx} 时轮到${actualPlanet.cn}。`,
        refDocId: 'LEX-PLANETARY-HOURS'
      };
    }

    if (variant === 1) {
      // Unequal hour length arithmetic
      const dayLen = pick([44, 46, 48, 50, 54, 56, 64, 66, 68, 70, 72, 74, 76]);
      const nightLen = 120 - dayLen;
      const sr = 720 - 6 * dayLen;
      const ss = 720 + 6 * dayLen;
      const correct = `白昼每时 ${dayLen} 分钟，夜间每时 ${nightLen} 分钟`;
      const { options, answer } = makeChoices(correct, [
        `白昼每时 60 分钟，夜间每时 60 分钟`,
        `白昼每时 ${nightLen} 分钟，夜间每时 ${dayLen} 分钟`,
        `白昼每时 ${dayLen + 5} 分钟，夜间每时 ${nightLen - 5} 分钟`,
        `白昼每时 ${dayLen - 4} 分钟，夜间每时 ${nightLen + 4} 分钟`
      ]);
      return {
        module: 'hours',
        level: 'L1',
        tradition: 'Astral',
        topic: '不等时换算',
        prompt: `当地 ${fmtMin(sr)} 日出，${fmtMin(ss)} 日落，次日也在 ${fmtMin(sr)} 日出。昼夜各分十二时，白昼一时、夜晚一时各有多少分钟？`,
        options,
        answer,
        hint: `先用日落时刻减去日出时刻，算出白昼有多少分钟。再从全天的 1440 分钟里扣掉白昼，余下的就是夜长。`,
        explanation: `白昼有 ${ss - sr} 分钟，平分为十二段，每段 ${dayLen} 分钟。夜晚有 1440 − ${ss - sr} ＝ ${1440 - (ss - sr)} 分钟，同样除以 12，每段 ${nightLen} 分钟。`,
        refDocId: 'LEX-PLANETARY-HOURS'
      };
    }

    if (variant === 2) {
      // Pre-dawn midnight boundary trap
      const prevWd = WEEKDAYS[(wd.idx + 6) % 7];
      const prevRuler = planetByKey.get(prevWd.ruler);
      const hh = randInt(1, 4);
      const mm = pick(['05', '15', '25', '35', '45', '50']);
      const srH = pick(['05:50', '06:10', '06:30', '06:55']);
      const correct = `${prevWd.cn}（${prevRuler.cn}日）的夜间行星时，因为行星日以次日日出为界`;
      const { options, answer } = makeChoices(correct, [
        `${wd.cn}（${ruler.cn}日）的白昼首时，因为民用钟表已过午夜 00:00`,
        `${wd.cn}（${ruler.cn}日）的夜间第 1 时，每天 00:00 准时重置序列`,
        `跨日空白时段，不归属任何行星日管辖`
      ]);
      return {
        module: 'hours',
        level: 'L2',
        tradition: 'Astral',
        topic: '日出换日边界',
        prompt: `钟表已过午夜，眼下是${wd.cn}凌晨 0${hh}:${mm}。当地 ${srH} 才日出。若按行星日记时，此刻还算哪一天？`,
        options,
        answer,
        hint: `行星日以当地日出为起点。`,
        explanation: `此刻尚未日出，仍在${prevWd.cn}（${prevRuler.cn}日）的后半夜。等到 ${srH} 太阳升起，才轮到${wd.cn}的第一时，由${ruler.cn}当值。`,
        refDocId: 'LEX-PLANETARY-HOURS'
      };
    }

    // Variant 3: +7 cycle shortcut
    const targetPlanet = pick(PLANETS);
    const offset = (targetPlanet.chaldeanIdx - startIdx + 7) % 7;
    const h1 = offset + 1;
    const allHours = [h1, h1 + 7, h1 + 14, h1 + 21].filter(h => h <= 24);
    const correct = allHours.map(h => `第 ${h} 时`).join('、');
    const { options, answer } = makeChoices(correct, [
      allHours.map(h => `第 ${Math.min(24, h + 1)} 时`).join('、'),
      allHours.map(h => `第 ${Math.max(1, h - 1)} 时`).join('、'),
      [1, 7, 13, 19].map(h => `第 ${h} 时`).join('、')
    ]);
    return {
      module: 'hours',
      level: 'L2',
      tradition: 'Astral',
      topic: '七时循环律',
      prompt: `${wd.cn}从${ruler.cn}起排。由日出数到次日日出，哪几时归${targetPlanet.cn}（${targetPlanet.symbol}）？`,
      options,
      answer,
      hint: `从${ruler.cn}数到${targetPlanet.cn}，记下它头一次当值是第几时。此后每次加 7，一直数到第二十四时为止。`,
      explanation: `从${ruler.cn}起，沿着土、木、火、日、金、水、月往下数，第 ${h1} 时首次轮到${targetPlanet.cn}。隔七时再轮一次，全天合起来是${correct}。`,
      refDocId: 'LEX-CHALDEAN-ORDER'
    };
  }

  /* =========================================
     GENERATOR 2: DIGNITIES & ELECTION VETOES (2,400+ combos)
     ========================================= */
  function genDignitiesQuestion(maxRank) {
    const variant = maxRank === 1 ? pick([0, 2]) : randInt(0, 2);

    if (variant === 0) {
      // Planet in random sign -> exact dignity status
      const p = pick(PLANETS);
      const sign = pick(SIGNS);
      const tab = DIGNITY_TABLE[p.key];
      let status = '游走（Peregrine，无庙旺失落）';
      if (tab.domicile.includes(sign) && tab.exaltation.includes(sign)) status = '同时入庙且曜升（极强）';
      else if (tab.domicile.includes(sign)) status = '入庙（Domicile）';
      else if (tab.exaltation.includes(sign)) status = '曜升（Exaltation）';
      else if (tab.detriment.includes(sign) && tab.fall.includes(sign)) status = '同时失势且落陷（重弱）';
      else if (tab.detriment.includes(sign)) status = '失势（Detriment）';
      else if (tab.fall.includes(sign)) status = '落陷（Fall）';

      const { options, answer } = makeChoices(status, [
        '入庙（Domicile）',
        '曜升（Exaltation）',
        '失势（Detriment）',
        '落陷（Fall）',
        '游走（Peregrine，无庙旺失落）'
      ]);
      return {
        module: 'dignities',
        level: 'L1',
        tradition: 'Astral',
        topic: '必然尊贵',
        prompt: `按古典占星的尊贵表，${p.cn}（${p.symbol}）落在${sign}，应当怎样读？`,
        options,
        answer,
        hint: `回想${p.cn}的入庙星座（${p.domicile}）与曜升星座（${p.exaltation}），以及各自的对宫。`,
        explanation: `${p.cn}在${p.domicile}入庙、${p.exaltation}曜升，在对宫${p.detriment}失势、${p.fall}落陷。因此落入${sign}判为「${status}」。`,
        refDocId: 'LEX-DIGNITIES'
      };
    }

    if (variant === 1) {
      // Dynamic election chart red-light diagnosis
      const nonLum = PLANETS.filter(p => p.key !== 'Sun' && p.key !== 'Moon');
      const p = pick(nonLum);
      const tab = DIGNITY_TABLE[p.key];
      const goodSign = pick([...tab.domicile, ...tab.exaltation]);
      const badSign = pick([...tab.detriment, ...tab.fall]);
      const scenarios = [
        {
          level: 'L2',
          desc: `${p.cn}在${goodSign}顺行，靠近中天。太阳与它只隔 ${randInt(2, 6)}°。月亮渐盈，正走向与${p.cn}三合的位置。`,
          correct: `另选时刻，${p.cn}受太阳灼烧（Combust）`,
          explain: `${p.cn}在${goodSign}，又靠近中天，原有可取之处。但它与太阳只隔几度，落在灼烧的范围内，离日核又太远。依本题的择时法，仍须另选时刻。`,
          ref: 'LEX-ELECTION'
        },
        {
          level: 'L2',
          desc: `${p.cn}在${goodSign}，合上升点，与太阳相隔 20°。月亮在狮子座 29°12′，离开狮子座前不再与其余六曜形成精确相位。`,
          correct: '另选时刻，月亮空亡（Void of Course）',
          explain: `月亮走出狮子座以前，不再与其余六曜形成精确相位。这正是本题所说的月亮空亡。依这套择时法，应当另选时刻。`,
          ref: 'LEX-MOON-PHASE'
        },
        {
          level: 'L2',
          desc: `${p.cn}在${badSign}合第 1 宫上升点（ASC），且落在${p.weekday.slice(0, 3)}${p.cn}时。`,
          correct: `另选时刻，${p.cn}失势或落陷，靠近角宫也无法改变这一点`,
          explain: `${p.cn}落在${badSign}，正是它失势或落陷的位置。即使恰逢它的日与时，又靠近上升点，也改变不了它所在的星座。`,
          ref: 'LEX-DIGNITIES'
        },
        {
          level: 'L3',
          desc: `${p.cn}在${goodSign}顺行，合上升点，距太阳 0°11′。月亮渐盈，正走向与${p.cn}六合的位置，也未遇土火刑冲。`,
          correct: `可以考虑，${p.cn}入日核（Cazimi），月亮也正与它形成吉相`,
          explain: `先看角分。两者相距 11′，小于本题日核的上限 17′，应按日核来读。再看主星的尊贵、所在的角宫和月亮的相位，这一刻可以保留。`,
          ref: 'LEX-ELECTION'
        }
      ];
      const sc = pick(maxRank === 2 ? scenarios.filter(item => item.level === 'L2') : scenarios);
      const { options, answer } = makeChoices(sc.correct, [
        `可以考虑，只要是${p.cn}日的${p.cn}时，又临角宫，便可略过其余条件`,
        `另选时刻，${p.cn}在${goodSign}落陷`,
        `另选时刻，凡是月亮渐盈的日子都不合适`,
        `另选时刻，${p.cn}落在第十二宫一定比合上升点好`
      ]);
      return {
        module: 'dignities',
        level: sc.level,
        tradition: 'Astral',
        topic: '择时取舍',
        prompt: `为${p.cn}护符择时，读到这样一张盘。${sc.desc} 依本课的规则，这个时刻是否合适？`,
        options,
        answer,
        hint: `先查主星落在哪一宫、哪一座，是否逆行，距太阳多远。再看月亮是否空亡，以及土星、火星有没有刑冲。`,
        explanation: sc.explain,
        refDocId: sc.ref
      };
    }

    // Variant 2: Sect (Day vs Night chart)
    const p = pick(PLANETS.filter(x => x.key !== 'Mercury'));
    const isDayChart = Math.random() > 0.5;
    const isDiurnalPlanet = SECT_MAP[p.key] === '昼星';
    const inSect = isDayChart === isDiurnalPlanet;
    const correct = inSect
      ? `得时（In Sect）：${p.cn}属${SECT_MAP[p.key]}，与${isDayChart ? '白昼盘' : '夜间盘'}相合`
      : `失时（Out of Sect）：${p.cn}属${SECT_MAP[p.key]}，落在${isDayChart ? '白昼盘' : '夜间盘'}不合宗派`;
    const { options, answer } = makeChoices(correct, [
      inSect
        ? `失时（Out of Sect）：${p.cn}与${isDayChart ? '白昼盘' : '夜间盘'}相冲`
        : `得时（In Sect）：${p.cn}与${isDayChart ? '白昼盘' : '夜间盘'}完全相合`,
      `${p.cn}属于中性星，完全不受昼夜宗派影响`,
      `太阳在地平线上下只影响月亮，不影响其他行星`
    ]);
    return {
      module: 'dignities',
      level: 'L1',
      tradition: 'Astral',
      topic: '昼夜宗派',
      prompt: `太阳在地平线${isDayChart ? '上' : '下'}。按昼夜宗派（Sect）的说法，${p.cn}（${p.symbol}）在这张盘上得时吗？`,
      options,
      answer,
      hint: `昼星有太阳、木星、土星。夜星有月亮、金星、火星。`,
      explanation: `太阳在地平线${isDayChart ? '上，读作昼盘' : '下，读作夜盘'}。${p.cn}属${SECT_MAP[p.key]}，与此盘的昼夜${inSect ? '相合，故称得时' : '不合，故称失时'}。`,
      refDocId: 'LEX-SECT'
    };
  }

  /* =========================================
     GENERATOR 3: KAMEA, AIQ BEKAR & GREEK VOWELS (1,800+ combos)
     ========================================= */
  function genKameaQuestion(maxRank) {
    const variant = maxRank === 1 ? 2 : randInt(0, 2);

    if (variant === 0) {
      // Live Aiq Bekar folding drill on a random planet's Kamea
      const p = pick(PLANETS);
      const maxCell = p.kameaOrder * p.kameaOrder;
      const mode = Math.random() > 0.35 ? 'range' : 'nine';
      const seq = [pick(HEBREW_VALS.filter(v => v >= 10)), pick(HEBREW_VALS.filter(v => v >= 30)), pick(HEBREW_VALS.filter(v => v >= 100))];
      const folded = seq.map(v => foldVal(v, maxCell, mode));
      const correct = folded.join(' → ');
      const altMode = mode === 'range' ? 'nine' : 'range';
      const altFolded = seq.map(v => foldVal(v, maxCell, altMode)).join(' → ');
      const wrongMod = seq.map(v => ((v - 1) % maxCell) + 1).join(' → ');
      const wrongShift = folded.map(v => (v % maxCell) + 1).join(' → ');
      const wrongRev = [...folded].reverse().join(' → ');

      const { options, answer } = makeChoices(correct, [altFolded, wrongMod, wrongShift, wrongRev]);
      const modeLabel = mode === 'range' ? `去零折入 1–${maxCell}` : '九宫归约至 1–9';
      return {
        module: 'kamea',
        level: 'L2',
        tradition: 'Astral',
        topic: '九宫折算',
        prompt: `取${p.cn}的 ${p.kameaOrder} × ${p.kameaOrder} 方阵，依「${modeLabel}」的办法，把 ${seq.join('、')} 依次放进方阵。笔尖经过哪几格？`,
        options,
        answer,
        hint: mode === 'range' ? `凡超过 ${maxCell} 的整十/整百数依次去掉末尾 0，直至落入 1–${maxCell}。` : '依次去零或各位相加，将每个数值归约到 1–9。',
        explanation: `把原数和格号上下对齐，逐个核对。按「${modeLabel}」折算，${seq.map((v, i) => `${v} → ${folded[i]}`).join('，')}。日后重画时，照下面一行连线即可。`,
        refDocId: 'LEX-KAMEA'
      };
    }

    if (variant === 1) {
      // Seven Greek Vowels dual-planet mapping (asc or desc)
      const isAsc = Math.random() > 0.5;
      const pair = shuffle(PLANETS).slice(0, 2);
      const v1 = isAsc ? pair[0].vowelAsc : pair[0].vowelDesc;
      const v2 = isAsc ? pair[1].vowelAsc : pair[1].vowelDesc;
      const correct = `${v1}（${pair[0].cn}） + ${v2}（${pair[1].cn}）`;
      const opp1 = isAsc ? pair[0].vowelDesc : pair[0].vowelAsc;
      const opp2 = isAsc ? pair[1].vowelDesc : pair[1].vowelAsc;
      const otherP = PLANETS.filter(x => x.key !== pair[0].key && x.key !== pair[1].key);
      const d1 = `${opp1}（${pair[0].cn}） + ${opp2}（${pair[1].cn}）`;
      const d2 = `${v2}（${pair[0].cn}） + ${v1}（${pair[1].cn}）`;
      const d3 = `${isAsc ? otherP[0].vowelAsc : otherP[0].vowelDesc}（${pair[0].cn}） + ${v2}（${pair[1].cn}）`;
      const d4 = `${v1}（${pair[0].cn}） + ${isAsc ? otherP[1].vowelAsc : otherP[1].vowelDesc}（${pair[1].cn}）`;

      const { options, answer } = makeChoices(correct, [d1, d2, d3, d4]);
      return {
        module: 'kamea',
        level: 'L2',
        tradition: 'Astral',
        topic: '七希腊元音',
        prompt: `翻开七元音表，这次用${isAsc ? '升序，从月亮的 Α 排到土星的 Ω' : '降序，从土星的 Α 排到月亮的 Ω'}。依次查${pair[0].cn}和${pair[1].cn}，会读到哪两个元音？`,
        options,
        answer,
        hint: `依次写下 Α、Ε、Η、Ι、Ο、Υ、Ω。无论从哪一端排起，太阳都在正中的 Ι。`,
        explanation: `${isAsc ? '升序（月 Α、水 Ε、金 Η、日 Ι、火 Ο、木 Υ、土 Ω）' : '降序（土 Α、木 Ε、火 Η、日 Ι、金 Ο、水 Υ、月 Ω）'}下，${pair[0].cn}对应 ${v1}，${pair[1].cn}对应 ${v2}。`,
        refDocId: 'LEX-GREEK-VOWELS'
      };
    }

    // Variant 2: Kamea order / row sum / total / metal / intelligence cross-identification
    const p = pick(PLANETS);
    const correct = `${p.cn}（${p.symbol}） · 金属：${p.metal.split('（')[0]}`;
    const distractors = PLANETS.filter(x => x.key !== p.key).map(x => `${x.cn}（${x.symbol}） · 金属：${x.metal.split('（')[0]}`);
    const { options, answer } = makeChoices(correct, distractors);
    return {
      module: 'kamea',
      level: 'L1',
      tradition: 'Astral',
      topic: '魔方与七金属',
      prompt: `一幅 ${p.kameaOrder} × ${p.kameaOrder} 的方阵，每行之和是 ${p.kameaRowSum}，全阵合计 ${p.kameaTotal}，旁注行星智 ${p.intelligence.name}。查阿格里帕卷二第二十二章，它对应哪一曜、哪种金属？`,
      options,
      answer,
      hint: `从土星的三阶方阵起，沿七曜次序每走一步加一阶，直到月亮的九阶方阵。`,
      explanation: `${p.cn}对应 ${p.kameaOrder} 阶魔方（行和 ${p.kameaRowSum}、总和 ${p.kameaTotal}）、金属为${p.metal}，行星智为 ${p.intelligence.name}，行星灵为 ${p.spirit.name}。`,
      refDocId: 'COR-AGRIPPA'
    };
  }

  /* =========================================
     GENERATOR 4: MILLER 49 DUAL-PLANET CALLS (900+ combos)
     ========================================= */
  function genCalls49Question() {
    const main = pick(PLANETS);
    const mod = pick(PLANETS.filter(p => p.key !== main.key));
    const correct = `${main.cn}（主调） × ${mod.cn}（修饰）`;
    const distractors = [
      `${mod.cn}（主调） × ${main.cn}（修饰）`,
      ...shuffle(PLANETS.filter(p => p.key !== main.key && p.key !== mod.key)).slice(0, 3).map(x => `${x.cn}（主调） × ${mod.cn}（修饰）`)
    ];
    const { options, answer } = makeChoices(correct, distractors);
    return {
      module: 'calls49',
      level: 'L2',
      tradition: 'Astral',
      topic: '四十九呼唤',
      prompt: `读米勒的四十九格表。心愿的主旨是「${PLANET_ROLE_MAIN[main.key]}」，又想借另一颗星「${PLANET_ROLE_MOD[mod.key]}」。哪两颗星最合适，谁主谁辅？`,
      options,
      answer,
      hint: `先找哪颗星最贴近心愿，再看希望用什么方式去做。`,
      explanation: `「${PLANET_ROLE_MAIN[main.key]}」点明心愿，取${main.cn}为主调。「${PLANET_ROLE_MOD[mod.key]}」说的是做法，取${mod.cn}为修饰。两星若换了位置，意思也会随之改变。`,
      refDocId: 'LEX-49-CALLS'
    };
  }

  /* =========================================
     GENERATOR 5: 15 BEHENIAN STARS & PRECESSION (900+ combos)
     ========================================= */
  function genStarsQuestion(maxRank) {
    const variant = maxRank === 2 ? 0 : randInt(0, 1);
    const star = pick(STARS);

    if (variant === 0) {
      const correct = `${star.modernLon} · 秉性：${star.nature}`;
      const distractors = shuffle(STARS.filter(s => s.name !== star.name))
        .slice(0, 4)
        .map(s => `${s.modernLon} · 秉性：${s.nature}`);
      const { options, answer } = makeChoices(correct, distractors);
      return {
        module: 'stars',
        level: 'L2',
        tradition: 'Astral',
        topic: '十五恒星速查',
        prompt: `十六世纪的书把${star.name}（${star.en}）记在 ${star.classicLon} 左右。查十五恒星表，到了 2026 年，它的回归黄经约是多少？传统上又说它兼有怎样的行星秉性？`,
        options,
        answer,
        hint: '16 世纪至今约 500 年，岁差使回归黄经前进约 6°–7°。',
        explanation: `表中${star.name}的回归黄经约为 ${star.modernLon}，传统秉性属${star.nature}。${star.paran}。相关材料有${star.material}。`,
        refDocId: star.refDocId || 'LEX-FIFTEEN-STARS'
      };
    }

    // Precession calculation drill
    const baseYear = pick([1500, 1533, 1600, 1650]);
    const targetYear = pick([2026, 2030, 2050]);
    const deltaDeg = Math.round(((targetYear - baseYear) / 71.6) * 10) / 10;
    const correct = `向前（顺黄道）岁差偏移约 ${deltaDeg.toFixed(1)}°`;
    const { options, answer } = makeChoices(correct, [
      `保持 0° 不变，因为恒星黄经千年固定`,
      `向后（逆黄道）退行约 ${deltaDeg.toFixed(1)}°`,
      `向前岁差偏移约 ${(deltaDeg * 2.5).toFixed(1)}°`
    ]);
    return {
      module: 'stars',
      level: 'L3',
      tradition: 'Astral',
      topic: '岁差推算',
      prompt: `古书记下某颗恒星在 ${baseYear} 年的回归黄经。按每 71.6 年约前进 1° 估算，到 ${targetYear} 年，它的黄经大约变了多少？`,
      options,
      answer,
      hint: `用 (${targetYear} − ${baseYear}) ÷ 71.6 估算，注意回归黄道下恒星岁差方向为顺黄道前进。`,
      explanation: `两年相隔 ${targetYear - baseYear} 年。用 ${targetYear - baseYear} 除以 71.6，约得 ${deltaDeg.toFixed(1)}。照题意，回归黄经沿黄道向前移了约 ${deltaDeg.toFixed(1)}°。`,
      refDocId: 'AUD-COORDINATES'
    };
  }

  /* =========================================
     GENERATOR 6: PROVENANCE, DATING & AUDIT (1,000+ combos)
     ========================================= */
  function genAuditQuestion(maxRank) {
    const scenarios = [
      {
        level: 'L3',
        tradition: 'Solomonic',
        topic: '引文与出处',
        prompt: `札记里有一段据称出自《所罗门之钥》写本的引文。你实际读到的是${pick(['2015 年的入门教材', '2020 年的播客文字稿', '一篇匿名网帖'])}，还没查过 Français 14783 的页图。该怎样注明这段话的出处？`,
        correct: '注明实际读到的转述，写本原文留待查证',
        wrong: [
          '标为 Tier-1，因为原始出处据称是 15 世纪古写本',
          '只要把咒文翻译回拉丁语就能升格为 Tier-1',
          '现代书印数大就比手稿更可靠'
        ],
        hint: `先问自己，亲眼读到的是哪一份材料？`,
        explanation: `你能确认转述里有这句话，却还不知道写本上怎样写。先注明所见的转述，把写本原句留作待核。等找到相应的页图，再补叶码和原文。`,
        refDocId: 'MET-GRADING'
      },
      {
        level: 'L3',
        tradition: 'Icelandic',
        topic: '冰岛断代',
        prompt: `一位创作者把「${pick(['Vegvísir 指南符', '1860 年 Huld 手稿插图', '带拉丁三位一体铭文的 17 世纪符杖'])}」标为「公元 ${pick([880, 930, 990])} 年维京海盗原物」。这犯了哪类史料错误？`,
        correct: '把较晚写本里的图案当成更早时代的出土实物',
        wrong: [
          '年代写晚了，其实它早在公元前 500 年就已经流行',
          '没有错误，冰岛近世符杖都是维京海盗原封不动传下来的',
          '只是拼写差异，不影响历史年代定性'
        ],
        hint: `先把维京时代和写本的年代写在一条时间线上，看看两者相隔多久。`,
        explanation: `近世冰岛符杖见于十六至十九世纪的材料。以指路符为例，能查到的《Huld》写本作于 1860 年。单凭这样的记录，无法把图案的年代上推到维京时代。`,
        refDocId: 'AUD-ICELAND-DATE'
      },
      {
        level: 'L3',
        tradition: 'Solomonic',
        topic: '马瑟斯的删节',
        prompt: `有人读了马瑟斯 1889 年的《所罗门之钥》英译本，便认定中世纪所有传本的内容都一样温和。这一步推论有什么问题？`,
        correct: '从经过编选与删节的译本，推断所有早期写本的面貌',
        wrong: [
          'Mathers 1889 本本来就比中世纪写本增加了大量血祭内容',
          'Mathers 1889 是 15 世纪 BnF fr. 14783 的一字不差直译',
          '中世纪从未流传过《所罗门之钥》手稿'
        ],
        hint: `回看序言。编者用了几份写本，又怎样说明自己的取舍？`,
        explanation: `马瑟斯取材于七份写本，序言里也交代了删节。要判断更早的写本有无某一段落，得回到各本相应的页上逐一比对。`,
        refDocId: 'AUD-MATHERS'
      },
      {
        level: 'L3',
        tradition: 'Cross',
        topic: '科学边界',
        prompt: `一门课程借「量子纠缠」解释${pick(['符印冥想', '行星音频', '仆灵'])}，还承诺可以代替治疗、治愈失眠与焦虑。这两层说法分别有什么问题？`,
        correct: '把物理学比喻当成了证据，又据此承诺可以替代治疗',
        wrong: [
          '只要声明属于 Tier-3 当代混沌魔法就不受医疗安全限制',
          '物理学已经严格证明符印能直接改写生理病变',
          '前半句有待商榷，后半句可以当作日常医疗建议'
        ],
        hint: `先看比喻有没有被当成证据，再看关于疗效的承诺有什么依据。`,
        explanation: `借用物理学名词作比喻，并不能证明某种疗效。读者的个人感受也不足以支持停药或放弃治疗的建议。`,
        refDocId: 'AUD-SCIENCE-BOUNDARY'
      },
      {
        level: 'L2',
        tradition: 'Chaos',
        topic: '仆灵的约定',
        prompt: `一则仆灵（Servitor）练习写道「什么事都能做，随时吸收周围的焦虑，一直运行下去」。照本课的约定，漏写了什么？`,
        correct: '没有约定具体的任务、投入的上限和结束的方法',
        wrong: [
          '仆灵本来就应该永久运行，设定终止日期会让它失效',
          '只要起一个拉丁名字就可以无限扩大职责',
          '仆灵不能由个人设计，必须 50 人以上共同建立'
        ],
        hint: `读完约定，能否说清它只做哪件事、要花多少精力、到哪一步结束？`,
        explanation: `「什么事都能做」让人无从判断任务何时完成，「一直运行」也没有留下收尾的办法。先把任务缩到一件小事，写下愿意投入的时间和精力，再约定何时停笔。`,
        refDocId: 'LEX-SERVITOR'
      }
    ];
    const sc = pick(maxRank === 2 ? scenarios.filter(item => item.level === 'L2') : scenarios);
    const { options, answer } = makeChoices(sc.correct, sc.wrong);
    return {
      module: 'audit',
      level: sc.level,
      tradition: sc.tradition,
      topic: sc.topic,
      prompt: sc.prompt,
      options,
      answer,
      hint: sc.hint,
      explanation: sc.explanation,
      refDocId: sc.refDocId
    };
  }

  function moduleUnlocked(module, maxRank) {
    return (module?.minRank ?? 1) <= maxRank;
  }

  function generateOne(moduleKey = 'all', index = 1, maxRank = 3) {
    const generators = {
      hours: genHoursQuestion,
      dignities: genDignitiesQuestion,
      kamea: genKameaQuestion,
      calls49: genCalls49Question,
      stars: genStarsQuestion,
      audit: genAuditQuestion
    };
    if (!moduleUnlocked(MODULES.find(item => item.key === moduleKey), maxRank)) return null;
    const mix = ['hours', 'hours', 'dignities', 'dignities', 'kamea', 'kamea', 'calls49', 'stars', 'audit'];
    const key = moduleKey === 'all'
      ? pick(mix.filter(key => moduleUnlocked(MODULES.find(item => item.key === key), maxRank)))
      : (Object.hasOwn(generators, moduleKey) ? moduleKey : 'hours');
    const q = generators[key](maxRank);
    return {
      ...q,
      id: `DRILL-${String(index).padStart(3, '0')}`
    };
  }

  function generateBatch(moduleKey = 'all', count = 10, maxRank = 3) {
    const batch = [];
    const seen = new Set();
    let guard = 0;
    while (batch.length < count && guard < count * 8) {
      guard++;
      const q = generateOne(moduleKey, batch.length + 1, maxRank);
      if (!q) break;
      if (seen.has(q.prompt)) continue;
      seen.add(q.prompt);
      batch.push(q);
    }
    return batch;
  }

  window.StarmagicEndless = {
    MODULES,
    moduleUnlocked,
    generateOne,
    generateBatch
  };
})();
