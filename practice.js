(() => {
  const DATA = window.STARMAGIC_DATA;
  const online = DATA?.edition === 'public';
  const PRACTICE = window.STARMAGIC_PRACTICE;
  const { typeset, mast, seals, icon } = window.StarmagicAstral;
  const signed = value => typeset(esc(value));
  const PROMOTION = window.StarmagicPromotion;
  const STUDY = window.StarmagicStudy;
  const MISTAKES = window.StarmagicMistakes;
  if (!DATA || !PRACTICE || !PROMOTION || !STUDY || !MISTAKES) return;

  const { levels: LEVELS, levelNames: LEVEL_NAMES, questionCount: EXAM_SIZE, passScore: PASS_SCORE, questionsById, examQuestionsById } = PROMOTION;

  const STORAGE_KEY = 'starmagic-practice-v1';
  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
  const WEEKDAYS = [
    { idx: 0, label: '星期日（太阳日）', rulerKey: 'Sun' },
    { idx: 1, label: '星期一（月亮日）', rulerKey: 'Moon' },
    { idx: 2, label: '星期二（火星日）', rulerKey: 'Mars' },
    { idx: 3, label: '星期三（水星日）', rulerKey: 'Mercury' },
    { idx: 4, label: '星期四（木星日）', rulerKey: 'Jupiter' },
    { idx: 5, label: '星期五（金星日）', rulerKey: 'Venus' },
    { idx: 6, label: '星期六（土星日）', rulerKey: 'Saturn' }
  ];

  const LEVEL_META = {
    L1: { name: LEVEL_NAMES.L1, rank: '一阶', stars: 1, cls: 'lvl-1', description: '识七曜 · 辨符印' },
    L2: { name: LEVEL_NAMES.L2, rank: '二阶', stars: 2, cls: 'lvl-2', description: '候星时 · 明仪轨' },
    L3: { name: LEVEL_NAMES.L3, rank: '三阶', stars: 3, cls: 'lvl-3', description: '校异本 · 辨源流' }
  };
  const LEVEL_FILTERS = ['All', ...LEVELS];

  const TRAD_LABELS = {
    Astral: '星象护符',
    Solomonic: '所罗门秘典',
    Icelandic: '冰岛符杖',
    Chaos: '混沌魔法',
    Cross: '史料与方法'
  };

  const esc = v => String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

  const docById = new Map(DATA.documents.map(d => [d.id, d]));
  const pdfsByDocId = new Map();
  for (const s of DATA.pdfSources || []) {
    if (!s.docId) continue;
    if (!pdfsByDocId.has(s.docId)) pdfsByDocId.set(s.docId, []);
    pdfsByDocId.get(s.docId).push(s);
  }
  const planetByKey = new Map((PRACTICE.reference.planets || []).map(p => [p.key, p]));
  const planetsChaldean = PRACTICE.reference.planets || [];

  function loadStore() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      const answers = raw.answers && typeof raw.answers === 'object' ? raw.answers : {};
      const wrongIds = new Set(Array.isArray(raw.wrongIds) ? raw.wrongIds : []);
      // Answer keys may be corrected between editions. Keep each original selection.
      for (const [id, entry] of Object.entries(answers)) {
        const q = questionsById.get(id);
        if (!q || !Number.isInteger(entry?.selected)) continue;
        const correct = entry.selected === q.answer;
        if (correct === entry.correct) continue;
        entry.correct = correct;
        if (correct) wrongIds.delete(id);
        else wrongIds.add(id);
      }
      return {
        answers,
        wrongIds: [...wrongIds],
        streak: Number(raw.streak) || 0,
        bestStreak: Number(raw.bestStreak) || 0,
        endlessTotal: Number(raw.endlessTotal) || 0,
        endlessCorrect: Number(raw.endlessCorrect) || 0,
        caseProgress: raw.caseProgress && typeof raw.caseProgress === 'object' ? raw.caseProgress : {}
      };
    } catch {
      return { answers: {}, wrongIds: [], streak: 0, bestStreak: 0, endlessTotal: 0, endlessCorrect: 0, caseProgress: {} };
    }
  }

  let store = loadStore();
  function saveStore() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); } catch {}
  }

  const pdfById = new Map((DATA.pdfSources || []).map(s => [s.id, s]));
  const SOURCE_GROUPS = [
    { key: 'All', label: '全部典籍与词条' },
    { key: 'LOCAL-WARNOCK', label: '《行星魔法秘典》Warnock', pdfIds: ['LOCAL-WARNOCK'] },
    { key: 'LOCAL-MILLER', label: '《进阶行星魔法》Miller', pdfIds: ['LOCAL-MILLER'] },
    { key: 'LOCAL-THIS-IS-CHAOS', label: '《此即混沌》2025 全集', pdfIds: ['LOCAL-THIS-IS-CHAOS'] },
    { key: 'LOCAL-SPARE-1913', label: '《愉悦之书》Spare 1913', pdfIds: ['LOCAL-SPARE-1913'] },
    { key: 'AGRIPPA', label: '《隐秘哲学三书》Agrippa 1533/1898', pdfIds: ['LOCAL-AGRIPPA-1533', 'LOCAL-AGRIPPA-1898'] },
    { key: 'LOCAL-FICINO-1489', label: '《三重生命书》Ficino 1489', pdfIds: ['LOCAL-FICINO-1489'] },
    { key: 'SOLOMON', label: '《所罗门之钥》双本对校 (BnF/Mathers)', pdfIds: ['LOCAL-SOLOMON-1889', 'LOCAL-BNF14783'] },
    { key: 'LIBRARY', label: '全库词条、冰岛符杖与图谱（非 PDF）' }
  ];

  function matchesSourceGroup(q, groupKey) {
    if (!groupKey || groupKey === 'All') return true;
    if (groupKey === 'LIBRARY') return !q.sourcePdfId;
    const g = SOURCE_GROUPS.find(item => item.key === groupKey);
    if (!g?.pdfIds) return true;
    return g.pdfIds.includes(q.sourcePdfId);
  }

  const pState = {
    tab: 'quiz',
    // Quiz state
    studyScope: null,
    level: 'All',
    tradition: 'All',
    sourceGroup: 'All',
    unansweredOnly: false,
    mode: 'order', // order | random | wrong
    qIndex: 0,
    shuffledIds: null,
    showHint: false,
    retryIds: new Set(),
    // Promotion exam view
    examLevel: null,
    examIndex: 0,
    mistakeTopic: '',
    // Lookup state
    tool: 'hours', // hours | kamea | stars | protocols
    weekdayIdx: new Date().getDay(),
    sunrise: '06:00',
    sunset: '18:00',
    selectedPlanet: 'Jupiter',
    highlightTimeMin: null,
    kameaPlanet: 'Sun',
    kameaFoldMode: 'range', // range (<=n^2) | nine (1..9)
    kameaInput: '60, 6, 200, 400',
    kameaPresetLabel: 'Sorath（סורת · 666）',
    starQuery: '',
    protoQuery: '',
    protoTradition: 'All',
    // Cases state
    caseLevel: 'All',
    activeCaseId: PRACTICE.cases[0]?.id || '',
    // Endless algorithmic drill state (12,400+ combos)
    endlessModule: 'all',
    endlessMode: '10', // '10' | '30' | 'infinite'
    endlessQueue: [],
    endlessIdx: 0,
    endlessAnswers: {},
    endlessShowHint: false,
    endlessStreak: 0,
    endlessFinished: false
  };

  function ensureEndlessSession(forceReset = false, unlocked = PROMOTION.progress().unlocked) {
    const E = window.StarmagicEndless;
    if (!E) return;
    const maxRank = unlocked.length;
    const module = E.MODULES.find(item => item.key === pState.endlessModule);
    if (!E.moduleUnlocked(module, maxRank)) pState.endlessModule = 'all';
    if (!forceReset && pState.endlessQueue.length && pState.endlessQueue.every(q => unlocked.includes(q.level))) return;
    const count = pState.endlessMode === '30' ? 30 : pState.endlessMode === '10' ? 10 : 1;
    pState.endlessQueue = E.generateBatch(pState.endlessModule, count, maxRank);
    pState.endlessIdx = 0;
    pState.endlessAnswers = {};
    pState.endlessShowHint = false;
    pState.endlessStreak = 0;
    pState.endlessFinished = false;
  }

  function docHref(id) {
    return `#/doc/${encodeURIComponent(id)}`;
  }

  function docTitle(id) {
    return docById.get(id)?.title || id;
  }

  /* =========================================
     HELPERS: QUIZ QUEUE & STATS
     ========================================= */
  function getFilteredQuestions(unlocked = PROMOTION.progress().unlocked) {
    const reviewLevel = pState.studyScope?.reviewLevel;
    if (reviewLevel && !STUDY.stageProgress(reviewLevel).ready) return [];
    let list = PRACTICE.questions.filter(q => unlocked.includes(q.level));
    if (pState.studyScope) {
      const order = new Map([...pState.studyScope.questions].map((id, index) => [id, index]));
      list = list.filter(q => order.has(q.id)).sort((a, b) => order.get(a.id) - order.get(b.id));
    }
    if (pState.level !== 'All') list = list.filter(q => q.level === pState.level);
    if (pState.tradition !== 'All') list = list.filter(q => q.tradition === pState.tradition);
    if (pState.sourceGroup !== 'All') list = list.filter(q => matchesSourceGroup(q, pState.sourceGroup));
    if (pState.unansweredOnly) list = list.filter(q => !store.answers[q.id]);
    if (pState.mode === 'wrong') {
      const wrongSet = new Set(store.wrongIds);
      list = list.filter(q => wrongSet.has(q.id));
    } else if (pState.mode === 'random') {
      if (!pState.shuffledIds) {
        pState.shuffledIds = PRACTICE.questions.map(q => q.id).sort(() => Math.random() - 0.5);
      }
      const orderMap = new Map(pState.shuffledIds.map((id, i) => [id, i]));
      list.sort((a, b) => (orderMap.get(a.id) ?? 999) - (orderMap.get(b.id) ?? 999));
    }
    return list;
  }

  function computeStats(unlocked) {
    const total = PRACTICE.questions.length;
    const entries = Object.entries(store.answers);
    const answered = entries.length;
    const correct = entries.filter(([, v]) => v.correct).length;
    const accuracy = answered ? Math.round((correct / answered) * 100) : 0;
    const byLevel = LEVELS.map(lvl => {
      const qs = PRACTICE.questions.filter(q => q.level === lvl);
      const ok = qs.filter(q => store.answers[q.id]?.correct).length;
      return { lvl, total: qs.length, ok };
    });
    const wrong = store.wrongIds.filter(id => unlocked.includes(questionsById.get(id)?.level)).length;
    const casesDone = PRACTICE.cases.filter(c => store.caseProgress[c.id]?.completed).length;
    return { total, answered, accuracy, wrong, byLevel, casesDone };
  }

  /* =========================================
     HELPERS: PLANETARY HOURS & KAMEA MATH
     ========================================= */
  function parseTimeMin(str, fallback) {
    const m = String(str || '').match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return fallback;
    return Math.min(23, Number(m[1])) * 60 + Math.min(59, Number(m[2]));
  }

  function fmtMin(totalMin) {
    const wrapped = ((Math.round(totalMin) % 1440) + 1440) % 1440;
    const hh = String(Math.floor(wrapped / 60)).padStart(2, '0');
    const mm = String(wrapped % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function computePlanetaryHours(weekdayIdx, sunriseStr, sunsetStr) {
    const dayMeta = WEEKDAYS[weekdayIdx] || WEEKDAYS[4];
    const startIdx = planetByKey.get(dayMeta.rulerKey)?.chaldeanIdx ?? 1;
    const sr = parseTimeMin(sunriseStr, 360);
    let ss = parseTimeMin(sunsetStr, 1080);
    if (ss <= sr + 60) ss = sr + 720;
    const dayLen = (ss - sr) / 12;
    const nightLen = (1440 - (ss - sr)) / 12;

    const dayHours = [];
    const nightHours = [];
    for (let i = 0; i < 12; i++) {
      const planet = planetsChaldean[(startIdx + i) % 7];
      const start = sr + i * dayLen;
      const end = sr + (i + 1) * dayLen;
      dayHours.push({ idx: i + 1, globalIdx: i + 1, start, end, planet });
    }
    for (let i = 0; i < 12; i++) {
      const planet = planetsChaldean[(startIdx + 12 + i) % 7];
      const start = ss + i * nightLen;
      const end = ss + (i + 1) * nightLen;
      nightHours.push({ idx: i + 1, globalIdx: 13 + i, start, end, planet });
    }
    return { dayMeta, sr, ss, dayLen, nightLen, dayHours, nightHours };
  }

  function foldAiqBekar(val, maxCell, mode) {
    let n = Math.abs(Math.floor(Number(val) || 0));
    if (n === 0) return null;
    if (mode === 'nine') {
      while (n > 9) {
        if (n % 10 === 0) n = Math.floor(n / 10);
        else n = String(n).split('').reduce((s, d) => s + Number(d), 0);
      }
      return Math.min(n, maxCell);
    }
    while (n > maxCell) {
      if (n % 10 === 0) {
        n = Math.floor(n / 10);
      } else {
        const sum = String(n).split('').reduce((s, d) => s + Number(d), 0);
        n = sum === n ? ((n - 1) % maxCell) + 1 : sum;
      }
    }
    return n;
  }

  function parseKameaTrace(inputStr, planet, foldMode) {
    const rawNums = String(inputStr || '')
      .split(/[\s,，;；、]+/)
      .map(s => Number(s.trim()))
      .filter(n => Number.isFinite(n) && n > 0);
    const maxCell = planet.kameaOrder * planet.kameaOrder;
    const posMap = new Map();
    planet.kameaMatrix.forEach((row, r) => row.forEach((v, c) => posMap.set(v, { r, c })));
    const trace = [];
    for (const raw of rawNums.slice(0, 24)) {
      const folded = foldAiqBekar(raw, maxCell, foldMode);
      if (!folded || !posMap.has(folded)) continue;
      const pos = posMap.get(folded);
      trace.push({ raw, folded, r: pos.r, c: pos.c });
    }
    return trace;
  }

  /* =========================================
     TAB 1: TIERED QUIZ TRAINING
     ========================================= */
  function renderLevelBadge(level) {
    const meta = LEVEL_META[level];
    return meta ? `<span class="level-plaque practice-level-badge ${meta.cls}">${meta.name}</span>` : '';
  }

  function renderQuizLevels(byLevel, progress) {
    const showAll = pState.level === 'All';
    return `
      <section class="practice-levels" aria-labelledby="practice-level-heading">
        <div class="practice-level-heading">
          <div>
            <h2 id="practice-level-heading" tabindex="-1">分阶与晋级</h2>
            <p class="practice-level-overview">已通过 <strong>${progress.passed} / ${LEVELS.length}</strong> 阶 · 每阶 ${EXAM_SIZE} 题</p>
          </div>
          <button type="button" class="filter-toggle-btn${showAll ? ' is-active' : ''}" data-quiz-level="All" aria-pressed="${showAll}" aria-controls="quiz-results">直接答题 ↓</button>
        </div>
        <div class="practice-level-list" role="group" aria-label="分阶练习">
          ${byLevel.map(({ lvl, total, ok }, index) => {
            const { name, rank, stars, cls, description } = LEVEL_META[lvl];
            const { lastScore, bestScore, attempt } = progress.records[lvl];
            const locked = !progress.unlocked.includes(lvl);
            const passed = index < progress.passed;
            const selected = pState.level === lvl;
            const answered = attempt ? Object.keys(attempt.answers).length : lastScore === null ? 0 : EXAM_SIZE;
            const examLabel = attempt ? '继续考核' : lastScore === null ? '参加考核' : '查看成绩';
            const studyStage = STUDY.stageProgress(lvl);
            const examAvailable = attempt || lastScore !== null || studyStage.ready;
            const previousLevel = LEVELS[index - 1];
            return `<article class="practice-level ${cls}" data-practice-level="${lvl}" data-locked="${locked}" data-selected="${selected}" aria-labelledby="practice-${lvl}-name">
              <span class="practice-level-scale">
                <span>${rank} <span class="practice-level-status${passed ? ' is-passed' : ''}">${passed ? '已通过' : locked ? '未解锁' : '已开放'}</span></span>
                <span class="practice-level-stars" aria-hidden="true">${[1, 2, 3].map(i => `<svg class="rank-star${i > stars ? ' is-empty' : ''}" viewBox="0 0 20 20"><path d="M10 1 12 8 19 10 12 12 10 19 8 12 1 10 8 8Z"/></svg>`).join('')}</span>
              </span>
              <div class="rank-emblem">${seals[lvl]}</div>
              <h3 class="practice-level-name" id="practice-${lvl}-name">${name}</h3>
              <p class="practice-level-desc">${description}</p>
              <dl class="practice-level-scores">
                <div><dt>${index === LEVELS.length - 1 ? '结业线' : '晋级线'}</dt><dd>${PASS_SCORE} 分</dd></div>
                <div><dt>最近成绩</dt><dd data-score="last">${formatScore(lastScore)}</dd></div>
                <div><dt>最高成绩</dt><dd data-score="best">${formatScore(bestScore)}</dd></div>
              </dl>
              <span class="practice-level-foot">
                <span>考核进度</span><strong data-exam-progress>${answered} / ${EXAM_SIZE} 题</strong>
              </span>
              <span class="practice-level-meter" aria-hidden="true"><span style="width:${100 * answered / EXAM_SIZE}%"></span></span>
              <p class="practice-level-record" id="practice-${lvl}-progress">练习答对 ${ok} / ${total} 题${locked ? '' : ` · 主修 ${studyStage.completed} / ${studyStage.total} 课`}</p>
              ${locked ? `<p class="practice-level-unlock">通过${LEVEL_META[previousLevel].name}考核后解锁</p>` : `
                <div class="practice-level-actions">
                  <button type="button" class="btn-outline" data-quiz-level="${lvl}" aria-pressed="${selected}" aria-controls="quiz-results" aria-label="${name}练习">开始练习</button>
                  ${examAvailable ? `<button type="button" class="btn-primary btn-sm" data-start-exam="${lvl}" aria-label="${name}${examLabel}">${examLabel} →</button>`
                    : `<a class="btn-primary btn-sm" href="${STUDY.stageHref(lvl)}">继续主修 →</a>`}
                </div>`}
            </article>`;
          }).join('')}
        </div>
      </section>
    `;
  }

  function formatScore(score) {
    return score === null ? '—' : `${score} 分`;
  }

  function renderQuizTab(stats, progress) {
    const unlockedQuestions = PRACTICE.questions.filter(q => progress.unlocked.includes(q.level));
    const queue = getFilteredQuestions(progress.unlocked);
    const scope = pState.studyScope;
    const reviewNeedsStudy = scope?.reviewLevel && !STUDY.stageProgress(scope.reviewLevel).ready;
    if (pState.qIndex >= queue.length) pState.qIndex = Math.max(0, queue.length - 1);
    const q = queue[pState.qIndex] || null;
    const saved = q && !pState.retryIds.has(q.id) ? store.answers[q.id] : null;
    const wrongBookEmpty = pState.mode === 'wrong' && stats.wrong === 0;

    return `
      ${scope ? `<section class="study-practice-scope" aria-labelledby="study-practice-title">
        <div>
          <p>${scope.reviewLevel ? '本阶复习' : '专项练习'} · 已开放 ${queue.length} / ${scope.questions.size} 道题</p>
          <h2 id="study-practice-title" tabindex="-1">${esc(scope.title)}</h2>
        </div>
        <div class="study-banner-links">
          <a class="btn-outline" href="${esc(scope.backHref)}">${esc(scope.backLabel)}</a>
          <a class="btn-outline" href="#/practice?tab=quiz">全部练习</a>
          ${scope.reviewLevel && queue.length ? `<a class="btn-primary btn-sm" href="#/practice?tab=quiz&amp;exam=${scope.reviewLevel}">进入考核 →</a>` : ''}
        </div>
      </section>` : `
      ${renderQuizLevels(stats.byLevel, progress)}

      <div class="practice-stats-grid quiz-stats-grid">
        <div class="pstat-card">
          <span class="pstat-label">题库进度</span>
          <div class="pstat-value">${stats.answered} <span>/ ${stats.total} 题</span></div>
          <div class="pstat-bar"><span style="width:${Math.round((stats.answered / Math.max(1, stats.total)) * 100)}%"></span></div>
        </div>
        <div class="pstat-card">
          <span class="pstat-label">正确率</span>
          <div class="pstat-value">${stats.accuracy}% <span>连对 ${store.streak} · 最佳 ${store.bestStreak}</span></div>
          <div class="pstat-bar"><span style="width:${stats.accuracy}%"></span></div>
        </div>
        <div class="pstat-card">
          <span class="pstat-label">错题回顾</span>
          <div class="pstat-value">${stats.wrong} <span>道练习错题</span></div>
          <div class="pstat-actions">
            ${stats.wrong ? `<button type="button" class="pstat-mini-btn${pState.mode === 'wrong' ? ' is-active' : ''}" data-quiz-mode="wrong">专练错题 →</button>` : ''}
            <a class="pstat-mini-btn" href="${STUDY.correctionHref()}">考核错题 →</a>
          </div>
        </div>
      </div>

      <div class="filter-bar practice-filter-bar">
        <select id="quiz-tradition-select" class="filter-select" aria-label="按传统筛选题目">
          <option value="All">全部传统</option>
          ${Object.entries(TRAD_LABELS).map(([k, label]) => `<option value="${k}" ${pState.tradition === k ? 'selected' : ''}>${esc(label)}</option>`).join('')}
        </select>

        <select id="quiz-source-select" class="filter-select" aria-label="按原典来源筛选题目">
          ${SOURCE_GROUPS.map(g => {
            const cnt = unlockedQuestions.filter(item => matchesSourceGroup(item, g.key)).length;
            if (g.key !== 'All' && cnt === 0) return '';
            return `<option value="${esc(g.key)}" ${pState.sourceGroup === g.key ? 'selected' : ''}>${esc(g.label)} (${cnt})</option>`;
          }).join('')}
        </select>

        <button type="button" class="filter-toggle-btn${pState.unansweredOnly ? ' is-active' : ''}" id="quiz-unanswered-btn" aria-pressed="${pState.unansweredOnly}">仅看未做</button>

        <div class="mode-switch" role="group" aria-label="答题模式">
          <button type="button" class="mode-switch-btn${pState.mode === 'order' ? ' is-active' : ''}" data-quiz-mode="order">顺序练习</button>
          <button type="button" class="mode-switch-btn${pState.mode === 'random' ? ' is-active' : ''}" data-quiz-mode="random">随机抽题</button>
          <button type="button" class="mode-switch-btn${pState.mode === 'wrong' ? ' is-active' : ''}" data-quiz-mode="wrong">练习错题 (${stats.wrong})</button>
        </div>

        <button type="button" class="filter-toggle-btn" id="quiz-reset-btn" style="margin-left:auto;">重置练习记录</button>
      </div>
      `}

      ${!q ? `<div class="empty-state" id="quiz-results">
        <h3 id="quiz-current" tabindex="-1">${reviewNeedsStudy ? '完成本阶课程后开放复习' : scope ? '这组题尚无已解锁题目' : wrongBookEmpty ? '暂无错题' : '当前筛选下暂无题目'}</h3>
        <p>${scope?.reviewLevel ? '返回本阶学习可查看课程进度。' : scope ? '可先做导读里的动手练习，学完本阶再参加晋级考核。' : wrongBookEmpty ? '可返回题库继续练习。' : '可清除筛选，回到已解锁的题目。'}</p>
        ${scope ? '' : '<div style="margin-top:20px;"><button type="button" class="btn-primary btn-sm" id="quiz-clear-filters">返回已解锁题目</button></div>'}
      </div>` : `
        <div class="quiz-layout" id="quiz-results">
          <article class="quiz-card" data-lineage="${esc(q.tradition)}">
            <div class="quiz-head">
              <div class="quiz-badges">
                ${renderLevelBadge(q.level)}
                <span class="tier-plaque">${esc(TRAD_LABELS[q.tradition] || q.tradition)}</span>
                ${q.sourcePdfId ? `<span class="pdf-plaque">${online ? '典籍' : 'PDF 原典'}</span>` : ''}
                <span class="quiz-topic">${esc(q.topic)}</span>
              </div>
              <span class="quiz-counter">${esc(q.id)} · 第 <strong>${pState.qIndex + 1}</strong> / ${queue.length} 题</span>
            </div>

            <h2 class="quiz-prompt" id="quiz-current" tabindex="-1">${signed(q.prompt)}</h2>

            ${q.hint && !saved ? `<div class="quiz-hint-wrap">
              <button type="button" class="quiz-hint-btn" id="quiz-hint-toggle">${icon('compass')} ${pState.showHint ? '收起提示' : '看一点提示'}</button>
              ${pState.showHint ? `<p class="quiz-hint-text">${signed(q.hint)}</p>` : ''}
            </div>` : ''}

            <div class="quiz-options" role="radiogroup" aria-label="题目选项">
              ${q.options.map((opt, idx) => {
                let cls = 'quiz-option';
                let mark = '';
                if (saved) {
                  if (idx === q.answer) { cls += ' is-correct'; mark = '正确答案'; }
                  else if (idx === saved.selected && !saved.correct) { cls += ' is-wrong'; mark = '你的选择'; }
                  else { cls += ' is-dim'; }
                }
                return `<button type="button" class="${cls}" data-quiz-option="${idx}" ${saved ? 'disabled' : ''}>
                  <span class="quiz-opt-key">${LETTERS[idx]}</span>
                  <span class="quiz-opt-text">${signed(opt)}</span>
                  ${mark ? `<span class="quiz-opt-mark">${mark}</span>` : ''}
                </button>`;
              }).join('')}
            </div>

            ${saved ? `<div class="quiz-explain ${saved.correct ? 'is-ok' : 'is-err'}">
              <div class="quiz-explain-head">
                <strong>${saved.correct ? '答对了' : `应选 ${LETTERS[q.answer]} · 已记入练习错题`}</strong>
                <button type="button" class="quiz-retry-link" id="quiz-retry-one">重做本题</button>
              </div>
              <p>${signed(q.explanation)}</p>
              ${STUDY.relatedLesson(q.id, pState.studyScope?.id)}
              ${q.sourceRef ? `<div class="quiz-explain-source"><span>原典出处　</span><strong>${esc(q.sourceRef)}</strong></div>` : ''}
              ${(q.refDocId || q.sourcePdfId) ? `<div class="quiz-explain-ref">
                ${q.refDocId ? `<span>参读　</span><a href="${docHref(q.refDocId)}" class="codex-inline-link is-strong">${esc(docTitle(q.refDocId))} →</a>` : ''}
                ${q.sourcePdfId && pdfById.get(q.sourcePdfId) ? `<a href="${pdfById.get(q.sourcePdfId).href}" target="_blank" rel="noopener noreferrer" class="pdf-plaque" style="margin-left:8px;">${online ? "查阅出处" : "翻开书影"} ↗</a>` : ''}
              </div>` : ''}
            </div>` : ''}

            <div class="quiz-foot">
              <button type="button" class="btn-outline" id="quiz-prev-btn" ${pState.qIndex === 0 ? 'disabled' : ''}>← 上一题</button>
              <span class="quiz-kbd-tip">按字母或数字选答，按 Enter 到下一题</span>
              <button type="button" class="btn-primary btn-sm" id="quiz-next-btn">${pState.qIndex < queue.length - 1 ? '下一题 →' : '回到第 1 题 ↺'}</button>
            </div>
          </article>

          <aside class="quiz-sheet">
            <div class="aside-box">
              <h3>${icon('list')}答题卡 · ${queue.length} 题</h3>
              <div class="quiz-sheet-grid">
                ${queue.map((item, i) => {
                  const ans = store.answers[item.id];
                  const cls = [
                    'sheet-dot',
                    i === pState.qIndex ? 'is-current' : '',
                    ans ? (ans.correct ? 'is-ok' : 'is-err') : ''
                  ].filter(Boolean).join(' ');
                  return `<button type="button" class="${cls}" data-quiz-jump="${i}" title="${esc(item.id)} ${esc(item.topic)}">${i + 1}</button>`;
                }).join('')}
              </div>
              <div class="sheet-legend">
                <span><i class="dot-ok"></i>答对</span>
                <span><i class="dot-err"></i>错题</span>
                <span><i class="dot-cur"></i>当前</span>
              </div>
            </div>
          </aside>
        </div>
      `}
    `;
  }

  function renderPromotionMistakes(level, review) {
    const mistakes = review?.mistakes;
    return `<section class="quiz-card promotion-mistakes" aria-labelledby="exam-mistakes-heading">
      <div class="study-section-title">
        <h3 id="exam-mistakes-heading" tabindex="-1">错题解析</h3>
        <div class="study-banner-links exam-mistake-actions">
          ${mistakes ? `<span>${mistakes.length} 道错题</span>` : ''}
          <a href="${STUDY.correctionHref()}" class="btn-outline">考核错题本 →</a>
        </div>
      </div>
      ${!mistakes ? '<p>这份历史成绩留存了分数。后续交卷会保存逐题解析。</p>'
        : !mistakes.length ? '<p>本轮全部答对。</p>'
        : `<ol role="list">${mistakes.map(mistake => {
          const lesson = STUDY.examLesson(mistake, level);
          const href = lesson?.href || STUDY.stageHref(level);
          return `<li class="promotion-mistake" data-exam-mistake="${esc(mistake.id)}">
            <h4>第 ${esc(mistake.number)} 题</h4>
            ${MISTAKES.renderDetails(mistake)}
            <a class="btn-outline" href="${esc(href)}"><span>${lesson ? `补学「${esc(lesson.title)}」` : '查看本阶课程'}</span><span aria-hidden="true">→</span></a>
          </li>`;
        }).join('')}</ol>`}
    </section>`;
  }

  function renderPromotionExam(level, progress) {
    const { name } = LEVEL_META[level];
    const next = LEVELS[LEVELS.indexOf(level) + 1];
    const { lastScore, bestScore, lastReview, attempt } = progress.records[level];
    const title = next ? '晋级考核' : '结业考核';
    const header = `
      <header class="promotion-exam-head">
        <div>
          ${renderLevelBadge(level)}
          <h2 id="exam-title" tabindex="-1">${name}${title}</h2>
          <p>共 ${EXAM_SIZE} 题，满分 100 分，${PASS_SCORE} 分通过。</p>
        </div>
        <div class="study-banner-links">
          <a class="btn-outline" href="${STUDY.stageHref(level)}">返回本阶学习</a>
          <button type="button" class="btn-outline" id="exam-back">${attempt ? '暂离考核' : '返回题库'}</button>
        </div>
      </header>
    `;

    if (!attempt) {
      const passed = lastScore !== null && lastScore >= PASS_SCORE;
      const openNext = next && progress.unlocked.includes(next);
      const result = passed ? (next ? `已解锁${LEVEL_META[next].name}` : '三阶考核全部通过') : '本次未达通过线';
      const canStart = PROMOTION.canStart(level, progress);
      const stage = STUDY.stageProgress(level);
      return `
        <section data-exam-level="${level}" aria-labelledby="exam-title">
          ${header}
          ${lastScore === null ? `<div class="quiz-card promotion-result">
            <div>
              <h3>${canStart ? '本阶考核已开放' : '先完成本阶课程'}</h3>
              <p>${canStart ? `从本阶主修课抽取 ${EXAM_SIZE} 道变式。全部作答后交卷，可查看错题解析。` : `主修已学 ${stage.completed} / ${stage.total} 课，学完主修后即可参加考核。`}</p>
            </div>
            ${canStart ? '<button type="button" class="btn-primary btn-sm" id="exam-retake">开始答题 →</button>'
              : `<a class="btn-primary btn-sm" href="${STUDY.stageHref(level)}">继续学习 →</a>`}
          </div>` : `
            <div class="quiz-card promotion-result">
              <div>
                <h3 id="exam-result-title" tabindex="-1">${result}</h3>
                <div class="promotion-result-score" data-exam-score="${lastScore}">${lastScore}<span> / 100 分</span></div>
                <p>答对 ${Math.round(lastScore * EXAM_SIZE / 100)} / ${EXAM_SIZE} 题 · 本阶最高 ${formatScore(bestScore)}</p>
              </div>
              <div class="promotion-result-actions">
                ${canStart ? '<button type="button" class="btn-outline" id="exam-retake">再考一次</button>'
                  : `<a class="btn-outline" href="${STUDY.stageHref(level)}">学完本阶再考核</a>`}
                ${openNext ? `<button type="button" class="btn-outline" data-exam-next="${next}">练习${LEVEL_META[next].name}</button>
                  <a class="btn-primary btn-sm" href="${STUDY.stageHref(next)}">开始${LEVEL_META[next].name}课程 →</a>` : ''}
              </div>
            </div>${renderPromotionMistakes(level, lastReview)}`}
        </section>
      `;
    }

    const index = Math.min(pState.examIndex, EXAM_SIZE - 1);
    const q = examQuestionsById.get(attempt.questionIds[index]);
    const selected = attempt.answers[q.id];
    const answered = Object.keys(attempt.answers).length;

    return `
      <section data-exam-level="${level}" data-exam-attempt="${esc(attempt.id)}" aria-labelledby="exam-title">
        ${header}
        <div class="quiz-layout" id="quiz-results">
          <article class="quiz-card">
            <div class="quiz-head">
              <div class="quiz-badges">
                <span class="tier-plaque">${esc(TRAD_LABELS[q.tradition] || q.tradition)}</span>
                <span class="quiz-topic">${esc(q.topic)}</span>
              </div>
              <span class="quiz-counter">第 <strong>${index + 1}</strong> / ${EXAM_SIZE} 题</span>
            </div>
            <h3 class="quiz-prompt" id="quiz-current" tabindex="-1">${signed(q.prompt)}</h3>
            <div class="quiz-options" role="group" aria-label="选择考核答案">
              ${q.options.map((option, i) => `
                <button type="button" class="quiz-option exam-option" data-exam-answer="${i}" data-exam-question="${esc(q.id)}" aria-pressed="${selected === i}">
                  <span class="quiz-opt-key">${LETTERS[i]}</span>
                  <span class="quiz-opt-text">${esc(option)}</span>
                  ${selected === i ? '<span class="quiz-opt-mark">已选</span>' : ''}
                </button>`).join('')}
            </div>
            <div class="quiz-foot exam-controls">
              <button type="button" class="btn-outline" data-exam-jump="${index - 1}" ${index > 0 ? '' : 'disabled'}>上一题</button>
              <button type="button" class="btn-outline" data-exam-jump="${index + 1}" ${index + 1 < EXAM_SIZE ? '' : 'disabled'}>下一题</button>
              <button type="button" class="btn-primary btn-sm" id="exam-submit" ${answered === EXAM_SIZE ? '' : 'disabled'}>交卷评分</button>
            </div>
          </article>
          <aside class="quiz-sheet">
            <div class="aside-box">
              <h3>考核进度 · ${answered} / ${EXAM_SIZE} 题</h3>
              <div class="quiz-sheet-grid">
                ${attempt.questionIds.map((id, i) => {
                  const done = attempt.answers[id] !== undefined;
                  return `<button type="button" class="sheet-dot${done ? ' is-answered' : ''}${i === index ? ' is-current' : ''}" data-exam-jump="${i}" aria-current="${i === index}" aria-label="第 ${i + 1} 题，${done ? '已作答' : '未作答'}">${i + 1}</button>`;
                }).join('')}
              </div>
              <p class="promotion-exam-note">答完全部题目后可交卷。交卷前可返回修改。</p>
            </div>
          </aside>
        </div>
      </section>
    `;
  }

  /* =========================================
     TAB 2: INTERACTIVE REFERENCE WORKBENCH
     ========================================= */
  function renderHoursTool() {
    const calc = computePlanetaryHours(pState.weekdayIdx, pState.sunrise, pState.sunset);
    const activePlanet = planetByKey.get(pState.selectedPlanet) || planetsChaldean[1];

    const isHighlighted = (h) => {
      if (pState.highlightTimeMin === null) return false;
      const m = pState.highlightTimeMin;
      if (h.end <= 1440) return m >= h.start && m < h.end;
      // wraps midnight
      return (m >= h.start && m < 1440) || (m < (h.end - 1440));
    };

    const rowHtml = (h) => {
      const hit = isHighlighted(h);
      const selected = h.planet.key === activePlanet.key;
      return `<tr class="${hit ? 'is-now' : ''} ${selected ? 'is-picked' : ''}" data-select-planet="${h.planet.key}">
        <td>${h.globalIdx < 13 ? `昼 ${String(h.idx).padStart(2, '0')}` : `夜 ${String(h.idx).padStart(2, '0')}`}</td>
        <td class="mono-cell">${fmtMin(h.start)}–${fmtMin(h.end)}</td>
        <td><span class="planet-sym">${signed(h.planet.symbol)}</span> <strong>${h.planet.cn}</strong> ${hit ? '<span class="now-tag">当前</span>' : ''}</td>
      </tr>`;
    };

    return `
      <div class="tool-controls">
        <label class="tool-field">
          <span>行星日（星期）</span>
          <select id="hours-weekday" class="filter-select">
            ${WEEKDAYS.map(w => `<option value="${w.idx}" ${pState.weekdayIdx === w.idx ? 'selected' : ''}>${esc(w.label)}</option>`).join('')}
          </select>
        </label>
        <label class="tool-field">
          <span>当日日出</span>
          <input type="time" id="hours-sunrise" class="tool-input" value="${esc(pState.sunrise)}" />
        </label>
        <label class="tool-field">
          <span>当日日落</span>
          <input type="time" id="hours-sunset" class="tool-input" value="${esc(pState.sunset)}" />
        </label>
        <button type="button" class="btn-outline" id="hours-now-btn">用当前时间定位</button>
      </div>

      <div class="tool-summary-strip">
        <span>日主：<strong>${esc(calc.dayMeta.label)}</strong></span>
        <span>白昼单时：<strong>${calc.dayLen.toFixed(1)} 分钟</strong></span>
        <span>夜间单时：<strong>${calc.nightLen.toFixed(1)} 分钟</strong></span>
        <span>选一颗行星，查其尊贵、金属与元音。</span>
      </div>

      <div class="planet-pills">
        ${planetsChaldean.map(p => `<button type="button" class="planet-pill${p.key === activePlanet.key ? ' is-active' : ''}" data-select-planet="${p.key}">
          <span>${signed(p.symbol)}</span> ${p.cn}
        </button>`).join('')}
      </div>

      <div class="planet-dossier">
        <div class="planet-dossier-head">
          <div>
            <span class="section-eyebrow">${esc(activePlanet.en)} · ${esc(activePlanet.weekday)}<span class="planet-sect">${esc(activePlanet.sect)}</span></span>
            <h3>${signed(activePlanet.symbol)} ${esc(activePlanet.cn)} · 星曜志</h3>
          </div>
          <a href="${docHref(activePlanet.refDocId)}" class="btn-outline">查阅词条 →</a>
        </div>
        <dl class="dignity-table">
          ${[
            ['入庙', 'Domicile', activePlanet.domicile],
            ['曜升', 'Exaltation', activePlanet.exaltation],
            ['失势', 'Detriment', activePlanet.detriment],
            ['落陷', 'Fall', activePlanet.fall]
          ].map(([name, latin, value]) => `<div>
            <dt>${name} <i lang="en">${latin}</i></dt>
            <dd>${value.split(' · ').map(s => `<span>${signed(s)}</span>`).join('')}</dd>
          </div>`).join('')}
        </dl>
        <div class="dossier-grid">
          <div><span>金属与颜色</span><strong>${esc(activePlanet.metal)} · ${esc(activePlanet.color)}</strong></div>
          <div><span>宝石与熏香</span><strong>${esc(activePlanet.stone)} · ${esc(activePlanet.incense)}</strong></div>
          <div><span>Kamea 魔方</span><strong>${activePlanet.kameaOrder}×${activePlanet.kameaOrder}（行和 ${activePlanet.kameaRowSum} / 总 ${activePlanet.kameaTotal}）</strong></div>
          <div><span>七希腊元音</span><strong>升序 ${activePlanet.vowelAsc} · 降序 ${activePlanet.vowelDesc}</strong></div>
          <div><span>行星智 / 行星灵</span><strong>${esc(activePlanet.intelligence.name)} (${activePlanet.intelligence.value}) / ${esc(activePlanet.spirit.name)} (${activePlanet.spirit.value})</strong></div>
        </div>
        <p class="dossier-domain"><strong>所主</strong> ${esc(activePlanet.domain)}</p>
      </div>

      <div class="hours-tables-grid">
        <div class="hours-table-box">
          <h4>白昼十二时（日出 ${esc(pState.sunrise)} → 日落 ${esc(pState.sunset)}）</h4>
          <table class="hours-table">
            <thead><tr><th>时序</th><th>起止时刻</th><th>主司行星</th></tr></thead>
            <tbody>${calc.dayHours.map(rowHtml).join('')}</tbody>
          </table>
        </div>
        <div class="hours-table-box">
          <h4>夜间十二时（日落起续排第 13 至 24 时）</h4>
          <table class="hours-table">
            <thead><tr><th>时序</th><th>起止时刻</th><th>主司行星</th></tr></thead>
            <tbody>${calc.nightHours.map(rowHtml).join('')}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderKameaTool() {
    const planet = planetByKey.get(pState.kameaPlanet) || planetByKey.get('Sun');
    const n = planet.kameaOrder;
    const trace = parseKameaTrace(pState.kameaInput, planet, pState.kameaFoldMode);
    const activeCells = new Set(trace.map(t => t.folded));
    const cellStep = 100 / n;
    const pts = trace.map(t => ({
      x: (t.c + 0.5) * cellStep,
      y: (t.r + 0.5) * cellStep
    }));
    const polyPoints = pts.map(p => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
    const startPt = pts[0];
    const endPt = pts[pts.length - 1];

    return `
      <div class="planet-pills">
        ${planetsChaldean.map(p => `<button type="button" class="planet-pill${p.key === planet.key ? ' is-active' : ''}" data-kamea-planet="${p.key}">
          <span>${signed(p.symbol)}</span> ${p.cn} ${p.kameaOrder}×${p.kameaOrder}
        </button>`).join('')}
      </div>

      <div class="kamea-layout">
        <div class="kamea-board-wrap">
          <div class="kamea-board-meta">
            <span><strong>${signed(planet.symbol)} ${planet.cn}魔方（${n}×${n}）</strong></span>
            <span>行/列/对角幻和 <strong>${planet.kameaRowSum}</strong> · 总和 <strong>${planet.kameaTotal}</strong></span>
          </div>
          <div class="kamea-stage" style="--kamea-n:${n};">
            ${pts.length ? `<svg class="kamea-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="Kamea 连线轨迹">
              ${pts.length > 1 ? `<polyline points="${polyPoints}" fill="none" stroke="var(--gold)" stroke-opacity="0.72" stroke-width="${n >= 8 ? 0.55 : 0.72}" stroke-linecap="round" stroke-linejoin="round" />` : ''}
              ${startPt ? `<circle cx="${startPt.x}" cy="${startPt.y}" r="${n >= 8 ? 3.9 : 5.2}" fill="none" stroke="var(--gold-bright)" stroke-width="${n >= 8 ? 0.65 : 0.85}" />` : ''}
              ${endPt && pts.length > 1 ? `<line x1="${endPt.x - (n >= 8 ? 2.8 : 3.6)}" y1="${endPt.y + (n >= 8 ? 3.8 : 4.8)}" x2="${endPt.x + (n >= 8 ? 2.8 : 3.6)}" y2="${endPt.y + (n >= 8 ? 3.8 : 4.8)}" stroke="var(--gold-bright)" stroke-width="${n >= 8 ? 0.75 : 0.95}" stroke-linecap="round" />` : ''}
            </svg>` : ''}
            <div class="kamea-grid">
              ${planet.kameaMatrix.flat().map(val => `<div class="kamea-cell${activeCells.has(val) ? ' is-hit' : ''}">${val}</div>`).join('')}
            </div>
          </div>
          <p class="kamea-caption">从空心金环起笔，沿线走到短横处。方阵据阿格里帕《隐秘哲学》卷二第 22 章。</p>
        </div>

        <div class="kamea-panel">
          <span class="section-eyebrow">Aiq Bekar · 数值折算与连线模拟器</span>
          <h3>推导 ${planet.cn} 魔方印章路径</h3>
          <p class="kamea-desc">先选「行星智」或「行星灵」，看看名字怎样换成一串数。也可以自己输入数字，用逗号隔开，再到方阵里逐格找出它们的位置。</p>

          <div class="kamea-presets">
            <button type="button" class="btn-outline" data-kamea-preset="intel">载入行星智：${esc(planet.intelligence.name)} (${planet.intelligence.value})</button>
            <button type="button" class="btn-outline" data-kamea-preset="spirit">载入行星灵：${esc(planet.spirit.name)} (${planet.spirit.value})</button>
          </div>

          <label class="tool-field" style="margin-top:16px;">
            <span>数值序列（逗号或空格分隔）</span>
            <input type="text" id="kamea-seq-input" class="tool-input" value="${esc(pState.kameaInput)}" placeholder="例如 60, 6, 200, 400" />
          </label>

          <div class="kamea-fold-row">
            <span>折算规则：</span>
            <div class="mode-switch">
              <button type="button" class="mode-switch-btn${pState.kameaFoldMode === 'range' ? ' is-active' : ''}" data-kamea-fold="range">去零折入 1–${n * n}</button>
              <button type="button" class="mode-switch-btn${pState.kameaFoldMode === 'nine' ? ' is-active' : ''}" data-kamea-fold="nine">九宫归约 1–9</button>
            </div>
          </div>

          <div class="kamea-trace-box">
            <span class="protocol-label">折算轨迹 · FOLDING TRACE（${trace.length} 节点）</span>
            ${trace.length
              ? `<div class="kamea-trace-chips">${trace.map((t, i) => `<span><strong>#${i + 1}</strong> ${t.raw === t.folded ? t.raw : `${t.raw} → ${t.folded}`}</span>`).join('')}</div>`
              : '<p style="font-size:13px;color:var(--ink-muted)">请输入至少 1 个正整数查看连线。</p>'}
          </div>

          <div style="margin-top:18px;display:flex;gap:12px;flex-wrap:wrap;">
            <a href="${docHref('LEX-KAMEA')}" class="codex-inline-link is-strong">看《行星魔方》全文 →</a>
            <a href="${docHref('COR-AGRIPPA')}" class="codex-inline-link">对照 Agrippa 1533 书影 →</a>
          </div>
        </div>
      </div>
    `;
  }

  function renderStarsTool() {
    const q = pState.starQuery.trim().toLowerCase();
    const list = (PRACTICE.reference.behenianStars || []).filter(s =>
      !q || `${s.name} ${s.en} ${s.nature} ${s.classicLon} ${s.modernLon} ${s.material} ${s.focus} ${s.paran}`.toLowerCase().includes(q)
    );

    return `
      <div class="tool-controls">
        <label class="filter-search" style="flex:1 1 320px;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><line x1="20" y1="20" x2="16.2" y2="16.2" /></svg>
          <input type="search" id="star-search-input" value="${esc(pState.starQuery)}" placeholder="检索恒星中文/拉丁名、行星秉性、宝石、草药或 Paran…" />
        </label>
        <span class="filter-count">${list.length} / 15 颗贝赫尼恒星</span>
      </div>

      <div class="notice-bar" style="margin-bottom:24px;">
        <strong>岁差与 Paran 提醒</strong>
        下表「2026 近似回归黄经」仅供对照岁差偏移方向（岁差约 71.6 年前进 1°），实务排盘请以当年度星历表与观测地经纬度计算为准；高黄纬恒星（如天狼、大角、织女、五车二）须核查共升/中天（Paran）。
      </div>

      <div class="stars-grid">
        ${list.map(s => `<article class="star-card">
          <div class="star-card-head">
            <div>
              <h3>${esc(s.name)}</h3>
              <p class="codex-en" style="margin:2px 0 0;">${esc(s.en)}</p>
            </div>
            <span class="tier-plaque">${esc(s.nature)}</span>
          </div>
          <div class="star-lons">
            <div><span>16 世纪古籍参考</span><strong>${esc(s.classicLon)}</strong></div>
            <div><span>2026 回归黄经近似</span><strong class="star-modern">${esc(s.modernLon)}</strong></div>
          </div>
          <p class="star-paran"><strong>黄纬 / Paran：</strong>${esc(s.paran)}</p>
          <p class="star-meta"><strong>传统材质：</strong>${esc(s.material)}</p>
          <p class="star-meta"><strong>所主事项：</strong>${esc(s.focus)}</p>
          <div class="star-foot">
            <a href="${docHref(s.refDocId)}" class="codex-inline-link is-strong">看恒星专条 →</a>
          </div>
        </article>`).join('')}
      </div>
    `;
  }

  function renderProtocolsLookupTool() {
    const q = pState.protoQuery.trim().toLowerCase();
    const docs = DATA.documents.filter(d => {
      if (!d.protocol) return false;
      if (pState.protoTradition !== 'All' && d.tradition !== pState.protoTradition) return false;
      if (!q) return true;
      const p = d.protocol;
      return `${d.id} ${d.title} ${d.title_en} ${p.hook} ${p.gate} ${(p.steps || []).join(' ')} ${(p.params || []).join(' ')} ${p.redline}`.toLowerCase().includes(q);
    });
    const shown = docs.slice(0, 12);

    return `
      <div class="redlines-block">
        <span class="section-eyebrow">Provenance &amp; Caution</span>
        <h3 class="lookup-subhead">六条辨伪常识</h3>
        <div class="redlines-grid">
          ${(PRACTICE.reference.redlines || []).map(r => `<article class="redline-mini-card">
            <div class="redline-mini-top">
              <span class="level-plaque lvl-3">${esc(r.tag)}</span>
              <a href="${docHref(r.refDocId)}" class="codex-inline-link">看出处 →</a>
            </div>
            <h4>${esc(r.title)}</h4>
            <p>${esc(r.rule)}</p>
          </article>`).join('')}
        </div>
      </div>

      <div class="proto-lookup-block">
        <span class="section-eyebrow">Archive Quick Search · 120 Entries</span>
        <h3 class="lookup-subhead">书志与词条提要</h3>
        <div class="tool-controls">
          <label class="filter-search" style="flex:1 1 300px;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><line x1="20" y1="20" x2="16.2" y2="16.2" /></svg>
            <input type="search" id="proto-search-input" value="${esc(pState.protoQuery)}" placeholder="搜古词、参量或忌讳（如 空亡、九宫、五芒星、仆灵、369、Mathers）…" />
          </label>
          <select id="proto-tradition-select" class="filter-select" aria-label="按脉络筛选条目">
            <option value="All">全部脉络</option>
            ${Object.entries(TRAD_LABELS).map(([k, label]) => `<option value="${k}" ${pState.protoTradition === k ? 'selected' : ''}>${esc(label)}</option>`).join('')}
          </select>
          <span class="filter-count">找到 ${docs.length} 篇${docs.length > 12 ? '（先列前 12 篇）' : ''}</span>
        </div>

        <div class="codex-grid is-protocol-mode">
          ${shown.length ? shown.map(doc => {
            const p = doc.protocol;
            const pdfs = pdfsByDocId.get(doc.id) || [];
            return `<article class="codex-card codex-card-protocol">
              <div class="codex-top">
                <span class="codex-id">${esc(doc.id)}</span>
                <div class="codex-badges">
                  ${pdfs.length ? `<span class="pdf-plaque">${online ? "版本" : "PDF"}${pdfs.length > 1 ? ` ×${pdfs.length}` : ''}</span>` : ''}
                  <span class="tier-plaque">${esc(TRAD_LABELS[doc.tradition] || doc.tradition)}</span>
                </div>
              </div>
              <h3 class="codex-title"><a href="${docHref(doc.id)}">${esc(doc.title)}</a></h3>
              <p class="codex-proto-hook">${esc(p.hook)}</p>
              ${p.gate ? `<div class="codex-proto-gate"><span>条件</span>${esc(p.gate)}</div>` : ''}
              ${p.params?.length ? `<div class="codex-proto-params">${p.params.slice(0, 5).map(item => `<span>${signed(item)}</span>`).join('')}</div>` : ''}
              ${p.redline ? `<p class="codex-proto-redline"><strong>忌讳</strong>${esc(p.redline)}</p>` : ''}
              <div class="codex-foot">
                <span>${p.steps?.length || 0} 步要诀</span>
                <div class="codex-proto-links">
                  ${pdfs.map((pdf, i) => `<a href="${pdf.href}" target="_blank" rel="noopener noreferrer" class="codex-inline-link">${online ? "出处" : "书影"}${pdfs.length > 1 ? ` ${i + 1}` : ''} ↗</a>`).join('')}
                  <a href="${docHref(doc.id)}" class="codex-inline-link is-strong">读全文 →</a>
                </div>
              </div>
            </article>`;
          }).join('') : '<div class="empty-state" style="grid-column:1/-1;"><h3>没找到对应条目</h3><p>换个更短的词试试，比如「木星」「五芒星」「符印」「岁差」。</p></div>'}
        </div>
      </div>
    `;
  }

  function renderLookupTab() {
    const tools = [
      { id: 'hours', label: '行星时与七政' },
      { id: 'kamea', label: 'Kamea 魔方折算' },
      { id: 'stars', label: '十五恒星与岁差' },
      { id: 'protocols', label: '提要与辨伪' }
    ];
    let body = '';
    if (pState.tool === 'hours') body = renderHoursTool();
    else if (pState.tool === 'kamea') body = renderKameaTool();
    else if (pState.tool === 'stars') body = renderStarsTool();
    else body = renderProtocolsLookupTool();

    return `
      <div class="lookup-tool-tabs" role="tablist" aria-label="交互速查工具">
        ${tools.map(t => `<button type="button" class="lookup-tool-btn${pState.tool === t.id ? ' is-active' : ''}" data-lookup-tool="${t.id}" role="tab" aria-selected="${pState.tool === t.id}">${esc(t.label)}</button>`).join('')}
      </div>
      <div class="lookup-stage">${body}</div>
    `;
  }

  /* =========================================
     TAB 3: MULTI-LEVEL PRACTICAL CASES
     ========================================= */
  function renderCasesTab(stats, unlocked) {
    const available = PRACTICE.cases.filter(c => unlocked.includes(c.level));
    const filtered = available.filter(c => pState.caseLevel === 'All' || c.level === pState.caseLevel);
    let activeCase = filtered.find(c => c.id === pState.activeCaseId) || filtered[0] || null;
    if (activeCase) pState.activeCaseId = activeCase.id;

    const cp = activeCase ? (store.caseProgress[activeCase.id] || { stepAnswers: {}, completed: false }) : null;
    const stepAnswers = cp?.stepAnswers || {};
    const totalSteps = activeCase?.steps?.length || 0;
    const answeredSteps = Object.keys(stepAnswers).length;
    const correctSteps = Object.values(stepAnswers).filter(x => x.correct).length;

    return `
      <div class="filter-bar practice-filter-bar">
        <div class="mode-switch case-level-switch" role="group" aria-label="案例难度筛选">
          ${LEVEL_FILTERS.map(lvl => {
            const selected = pState.caseLevel === lvl;
            const locked = lvl !== 'All' && !unlocked.includes(lvl);
            const label = lvl === 'All' ? `已解锁实例 (${available.length})` : `${LEVEL_META[lvl].name} (${locked ? '未解锁' : available.filter(c => c.level === lvl).length})`;
            return `<button type="button" class="mode-switch-btn${selected ? ' is-active' : ''}" data-case-level="${lvl}" aria-pressed="${selected}" ${locked ? 'disabled' : ''}>${label}</button>`;
          }).join('')}
        </div>
        <span class="filter-count">已通关 <strong>${stats.casesDone}</strong> / ${PRACTICE.cases.length} 例</span>
      </div>

      <div class="cases-layout">
        <aside class="cases-rail" aria-label="实战案例目录">
          ${filtered.map(c => {
            const prog = store.caseProgress[c.id];
            const doneCount = Object.keys(prog?.stepAnswers || {}).length;
            return `<button type="button" class="case-nav-card${activeCase?.id === c.id ? ' is-active' : ''}" data-select-case="${c.id}">
              <div class="case-nav-top">
                ${renderLevelBadge(c.level)}
                <span class="case-nav-status${prog?.completed ? ' is-done' : ''}">${prog?.completed ? '已完成' : `${doneCount}/${c.steps.length} 步`}</span>
              </div>
              <h4>${esc(c.title)}</h4>
              <p>${esc(c.subtitle)}</p>
            </button>`;
          }).join('')}
        </aside>

        ${activeCase ? `<div class="case-stage">
          <div class="case-header" tabindex="-1">
            <div class="quiz-badges">
              ${renderLevelBadge(activeCase.level)}
              <span class="tier-plaque">${esc(TRAD_LABELS[activeCase.tradition] || activeCase.tradition)}</span>
              <span class="quiz-topic">${esc(activeCase.id)}</span>
            </div>
            <h2>${esc(activeCase.title)}</h2>
            <p class="case-subtitle">${esc(activeCase.subtitle)}</p>
            ${STUDY.relatedLesson(activeCase.id)}
          </div>

          <div class="case-brief">
            <span class="protocol-label">案例情境</span>
            ${activeCase.brief.map(line => `<p>${signed(line)}</p>`).join('')}
          </div>

          <div class="case-steps">
            ${activeCase.steps.map((step, idx) => {
              const ans = stepAnswers[idx];
              const unlocked = idx === 0 || Boolean(stepAnswers[idx - 1]);
              if (!unlocked) {
                return `<section class="case-step is-locked">
                  <div class="case-step-head">
                    <span class="case-step-num">0${idx + 1}</span>
                    <h3>${esc(step.title)}</h3>
                    <span class="case-lock-tag">完成上一步后解锁</span>
                  </div>
                </section>`;
              }
              return `<section class="case-step">
                <div class="case-step-head">
                  <span class="case-step-num">0${idx + 1}</span>
                  <h3>${esc(step.title)}</h3>
                  ${ans ? `<span class="case-step-state ${ans.correct ? 'is-ok' : 'is-err'}">${ans.correct ? '答对了' : '再读解析'}</span>` : '<span class="case-step-state">待作答</span>'}
                </div>
                <p class="case-step-q">${signed(step.question)}</p>
                <div class="quiz-options">
                  ${step.options.map((opt, optIdx) => {
                    let cls = 'quiz-option';
                    let mark = '';
                    if (ans) {
                      if (optIdx === step.answer) { cls += ' is-correct'; mark = '参考答案'; }
                      else if (optIdx === ans.selected && !ans.correct) { cls += ' is-wrong'; mark = '你的选择'; }
                      else { cls += ' is-dim'; }
                    }
                    return `<button type="button" class="${cls}" data-case-step="${idx}" data-case-option="${optIdx}" ${ans ? 'disabled' : ''}>
                      <span class="quiz-opt-key">${LETTERS[optIdx]}</span>
                      <span class="quiz-opt-text">${signed(opt)}</span>
                      ${mark ? `<span class="quiz-opt-mark">${mark}</span>` : ''}
                    </button>`;
                  }).join('')}
                </div>
                ${ans ? `<div class="quiz-explain ${ans.correct ? 'is-ok' : 'is-err'}">
                  <p>${signed(step.explanation)}</p>
                </div>` : ''}
              </section>`;
            }).join('')}
          </div>

          ${answeredSteps === totalSteps ? `<div class="case-summary-box">
            <div class="case-summary-head">
              <div>
                <span class="section-eyebrow">Case Synthesis · 实例复盘</span>
                <h3>本例共 ${totalSteps} 步，答对 ${correctSteps} 步</h3>
              </div>
              <button type="button" class="btn-outline" id="case-redo-btn">重做本例 ↺</button>
            </div>
            <p class="case-summary-text">${esc(activeCase.summary)}</p>
            <div class="case-refs">
              <span>${online ? "关联典籍与出处" : "关联典籍与本地原件"}</span>
              ${(activeCase.refDocIds || []).map(id => {
                const pdfs = pdfsByDocId.get(id) || [];
                return `<a href="${docHref(id)}" class="codex-inline-link is-strong">${esc(docTitle(id))} →</a>${pdfs.map(pdf => `<a href="${pdf.href}" target="_blank" rel="noopener noreferrer" class="pdf-plaque">${online ? "出处" : "PDF"} ↗</a>`).join('')}`;
              }).join('')}
            </div>
          </div>` : ''}
        </div>` : ''}
      </div>
    `;
  }

  /* =========================================
     TAB 1B: ENDLESS ALGORITHMIC DRILLS (12,400+ COMBOS)
     ========================================= */
  function renderEndlessTab(unlocked) {
    const E = window.StarmagicEndless;
    if (!E) return '<div class="empty-state"><h3>算理演练模块未加载</h3></div>';
    ensureEndlessSession(false, unlocked);

    const modMeta = E.MODULES.find(m => m.key === pState.endlessModule) || E.MODULES[0];
    const isInf = pState.endlessMode === 'infinite';
    const totalRound = pState.endlessQueue.length;
    const answeredEntries = Object.entries(pState.endlessAnswers);
    const roundAnswered = answeredEntries.length;
    const roundCorrect = answeredEntries.filter(([, a]) => a.correct).length;
    const roundAcc = roundAnswered ? Math.round((roundCorrect / roundAnswered) * 100) : 0;
    const lifeAcc = store.endlessTotal ? Math.round((store.endlessCorrect / store.endlessTotal) * 100) : 0;

    let mainHtml = '';
    if (pState.endlessFinished && !isInf) {
      const byMod = {};
      pState.endlessQueue.forEach((item, idx) => {
        const k = item.module || 'other';
        if (!byMod[k]) byMod[k] = { total: 0, ok: 0 };
        byMod[k].total += 1;
        if (pState.endlessAnswers[idx]?.correct) byMod[k].ok += 1;
      });
      const wrongItems = pState.endlessQueue.filter((_, idx) => pState.endlessAnswers[idx] && !pState.endlessAnswers[idx].correct);
      mainHtml = `
        <div class="endless-report">
          <div class="case-summary-head">
            <div>
              <span class="section-eyebrow">Session Report · 本轮成绩单</span>
              <h3>答对 ${roundCorrect} / ${totalRound} 题（${roundAcc}%）</h3>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              ${wrongItems.length ? `<button type="button" class="btn-outline" id="endless-retry-wrong">仅重练本轮 ${wrongItems.length} 道错题</button>` : ''}
              <button type="button" class="btn-primary btn-sm" id="endless-new-round">再出一组新题 ↺</button>
            </div>
          </div>
          <div class="endless-breakdown">
            ${Object.entries(byMod).map(([k, v]) => {
              const label = (E.MODULES.find(m => m.key === k) || { label: k }).label;
              const pct = Math.round((v.ok / Math.max(1, v.total)) * 100);
              return `<div class="endless-break-item">
                <span>${esc(label)}</span>
                <strong>${v.ok} / ${v.total}（${pct}%）</strong>
              </div>`;
            }).join('')}
          </div>
        </div>
      `;
    } else {
      const q = pState.endlessQueue[pState.endlessIdx];
      const saved = pState.endlessAnswers[pState.endlessIdx] || null;
      const isLastFixed = !isInf && pState.endlessIdx >= pState.endlessQueue.length - 1;
      mainHtml = q ? `
        <article class="quiz-card">
          <div class="quiz-head">
            <div class="quiz-badges">
              ${renderLevelBadge(q.level)}
              <span class="tier-plaque">${esc(modMeta.label)}</span>
              <span class="quiz-topic">${esc(q.topic)}</span>
            </div>
            <span class="quiz-counter">${isInf ? `无尽模式 · 第 <strong>${pState.endlessIdx + 1}</strong> 题` : `第 <strong>${pState.endlessIdx + 1}</strong> / ${totalRound} 题`}</span>
          </div>

          <h2 class="quiz-prompt">${signed(q.prompt)}</h2>

          ${q.hint && !saved ? `<div class="quiz-hint-wrap">
            <button type="button" class="quiz-hint-btn" id="endless-hint-toggle">${pState.endlessShowHint ? '收起提示' : '看解题思路'}</button>
            ${pState.endlessShowHint ? `<p class="quiz-hint-text">${signed(q.hint)}</p>` : ''}
          </div>` : ''}

          <div class="quiz-options" role="radiogroup" aria-label="算理选项">
            ${q.options.map((opt, idx) => {
              let cls = 'quiz-option';
              let mark = '';
              if (saved) {
                if (idx === q.answer) { cls += ' is-correct'; mark = '正确'; }
                else if (idx === saved.selected && !saved.correct) { cls += ' is-wrong'; mark = '误选'; }
                else { cls += ' is-dim'; }
              }
              return `<button type="button" class="${cls}" data-endless-option="${idx}" ${saved ? 'disabled' : ''}>
                <span class="quiz-opt-key">${LETTERS[idx]}</span>
                <span class="quiz-opt-text">${signed(opt)}</span>
                ${mark ? `<span class="quiz-opt-mark">${mark}</span>` : ''}
              </button>`;
            }).join('')}
          </div>

          ${saved ? `<div class="quiz-explain ${saved.correct ? 'is-ok' : 'is-err'}">
            <div class="quiz-explain-head">
              <strong>${saved.correct ? '答对了' : `这一题应选 ${LETTERS[q.answer]}`}</strong>
            </div>
            <p>${signed(q.explanation)}</p>
            ${STUDY.drillLesson(q)}
            ${q.refDocId ? `<div class="quiz-explain-ref">
              <span>对应条目：</span>
              <a href="${docHref(q.refDocId)}" class="codex-inline-link is-strong">${esc(docTitle(q.refDocId))} →</a>
            </div>` : ''}
          </div>` : ''}

          <div class="quiz-foot">
            <button type="button" class="btn-outline" id="endless-new-round">重抽本组</button>
            <span class="quiz-kbd-tip">快捷键：A–D / 1–4 作答 · Enter 下一题</span>
            <button type="button" class="btn-primary btn-sm" id="endless-next-btn">${isLastFixed ? '查看成绩单 →' : '下一题 →'}</button>
          </div>
        </article>
      ` : '';
    }

    return `
      <div class="practice-stats-grid">
        <div class="pstat-card">
          <span class="pstat-label">已开放难度</span>
          <div class="pstat-value">${LEVEL_META[unlocked.at(-1)].name}</div>
          <div class="pstat-bar"><span style="width:${100 * unlocked.length / LEVELS.length}%"></span></div>
        </div>
        <div class="pstat-card">
          <span class="pstat-label">本轮表现 · ROUND</span>
          <div class="pstat-value">${roundCorrect}/${roundAnswered} <span>正确率 ${roundAcc}%</span></div>
          <div class="pstat-bar"><span style="width:${roundAcc}%"></span></div>
        </div>
        <div class="pstat-card">
          <span class="pstat-label">本轮连对 · STREAK</span>
          <div class="pstat-value">${pState.endlessStreak} <span>题连中</span></div>
          <div class="pstat-bar"><span style="width:${Math.min(100, pState.endlessStreak * 10)}%"></span></div>
        </div>
        <div class="pstat-card">
          <span class="pstat-label">累计实练 · LIFETIME</span>
          <div class="pstat-value">${store.endlessTotal} <span>总正确率 ${lifeAcc}%</span></div>
          <div class="pstat-bar"><span style="width:${lifeAcc}%"></span></div>
        </div>
      </div>

      <div class="filter-bar practice-filter-bar">
        <div class="planet-pills" style="margin:0;">
          ${E.MODULES.map(m => {
            const locked = !E.moduleUnlocked(m, unlocked.length);
            return `<button type="button" class="planet-pill${pState.endlessModule === m.key ? ' is-active' : ''}" data-endless-module="${m.key}" ${locked ? 'disabled' : ''}>${esc(m.label)}${locked ? ' · 未解锁' : ''}</button>`;
          }).join('')}
        </div>
        <div class="mode-switch" style="margin-left:auto;" role="group" aria-label="演练轮次">
          <button type="button" class="mode-switch-btn${pState.endlessMode === '10' ? ' is-active' : ''}" data-endless-mode="10">10 题小测</button>
          <button type="button" class="mode-switch-btn${pState.endlessMode === '30' ? ' is-active' : ''}" data-endless-mode="30">30 题模考</button>
          <button type="button" class="mode-switch-btn${pState.endlessMode === 'infinite' ? ' is-active' : ''}" data-endless-mode="infinite">无尽刷题</button>
        </div>
      </div>

      ${mainHtml}
    `;
  }

  /* =========================================
     MAIN RENDER & EVENT BINDING
     ========================================= */
  function renderPracticeBody(progress = PROMOTION.progress()) {
    const { unlocked } = progress;
    if (pState.tab === 'mistakes') return MISTAKES.render(progress, pState.mistakeTopic);
    if (pState.tab === 'endless') return renderEndlessTab(unlocked);
    if (pState.tab === 'lookup') return renderLookupTab();

    const stats = computeStats(unlocked);
    if (pState.tab === 'cases') {
      if (pState.caseLevel !== 'All' && !unlocked.includes(pState.caseLevel)) pState.caseLevel = 'All';
      return renderCasesTab(stats, unlocked);
    }
    if (unlocked.includes(pState.examLevel)) return renderPromotionExam(pState.examLevel, progress);

    pState.examLevel = null;
    if (pState.level !== 'All' && !unlocked.includes(pState.level)) pState.level = 'All';
    return renderQuizTab(stats, progress);
  }

  function renderPractice(params) {
    const reqTab = params?.get('tab');
    if (reqTab && ['quiz', 'mistakes', 'endless', 'lookup', 'cases'].includes(reqTab)) pState.tab = reqTab;
    pState.mistakeTopic = pState.tab === 'mistakes' ? params?.get('topic') || '' : '';
    const progress = PROMOTION.progress();
    if (pState.tab === 'endless' && params?.has('module')) {
      const engine = window.StarmagicEndless;
      const module = engine?.MODULES.find(m => m.key === params.get('module'));
      if (module && engine.moduleUnlocked(module, progress.unlocked.length) && module.key !== pState.endlessModule) {
        pState.endlessModule = module.key;
        ensureEndlessSession(true, progress.unlocked);
      }
    }
    const examLevel = params?.get('exam');
    pState.examLevel = pState.tab === 'quiz' && progress.unlocked.includes(examLevel) ? examLevel : null;
    pState.examIndex = nextUnanswered(progress.records[pState.examLevel]?.attempt);
    const scope = pState.tab === 'quiz' && !pState.examLevel ? STUDY.practiceScope(params?.get('study')) : null;
    if (scope || pState.studyScope) resetQuizFilters();
    pState.studyScope = scope || null;
    if (scope && params.has('point')) {
      const index = getFilteredQuestions(progress.unlocked).findIndex(q => q.id === params.get('point'));
      if (index >= 0) pState.qIndex = index;
    }
    if (pState.tab === 'quiz' && !scope && params?.get('mode') === 'wrong') {
      resetQuizFilters();
      pState.mode = 'wrong';
    }
    const reqTool = params?.get('tool');
    if (reqTool && ['hours', 'kamea', 'stars', 'protocols'].includes(reqTool)) pState.tool = reqTool;
    const reqCase = pState.tab === 'cases' && PRACTICE.cases.find(c => c.id === params?.get('case') && progress.unlocked.includes(c.level));
    if (reqCase) {
      pState.activeCaseId = reqCase.id;
      pState.caseLevel = 'All';
    }
    const reqLevel = scope ? null : params?.get('level');
    if (LEVEL_FILTERS.includes(reqLevel)) {
      if (pState.tab === 'cases') pState.caseLevel = reqLevel;
      else if (pState.tab === 'quiz') Object.assign(pState, { level: reqLevel, qIndex: 0, showHint: false });
    }

    return `
      ${mast('practice')}
      <section class="section-compact practice-folio">
        <div class="container">
          <div class="sub-tabs practice-tabs" role="tablist" aria-label="演练模块">
            <button type="button" class="sub-tab${pState.tab === 'quiz' ? ' is-active' : ''}" data-practice-tab="quiz" role="tab" aria-selected="${pState.tab === 'quiz'}">
              分阶练习 <span>${PRACTICE.counts.questions}</span>
            </button>
            <button type="button" class="sub-tab${pState.tab === 'mistakes' ? ' is-active' : ''}" data-practice-tab="mistakes" role="tab" aria-selected="${pState.tab === 'mistakes'}">错题本</button>
            <button type="button" class="sub-tab${pState.tab === 'endless' ? ' is-active' : ''}" data-practice-tab="endless" role="tab" aria-selected="${pState.tab === 'endless'}">
              算理变式
            </button>
            <button type="button" class="sub-tab${pState.tab === 'lookup' ? ' is-active' : ''}" data-practice-tab="lookup" role="tab" aria-selected="${pState.tab === 'lookup'}">
              排算与速查
            </button>
            <button type="button" class="sub-tab${pState.tab === 'cases' ? ' is-active' : ''}" data-practice-tab="cases" role="tab" aria-selected="${pState.tab === 'cases'}">
              实例演练 <span>${PRACTICE.counts.cases} 例</span>
            </button>
          </div>

          <div id="practice-body">${renderPracticeBody(progress)}</div>
        </div>
      </section>
    `;
  }

  function rerenderPracticeBody(cleanupFns) {
    const body = document.getElementById('practice-body');
    if (!body) return;
    body.innerHTML = renderPracticeBody();

    document.querySelectorAll('[data-practice-tab]').forEach(btn => {
      const active = btn.dataset.practiceTab === pState.tab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    bindBodyEvents(cleanupFns);
  }

  function bindBodyEvents(cleanupFns) {
    const body = document.getElementById('practice-body');
    if (!body) return;

    const exam = body.querySelector('[data-exam-level]');
    if (exam) {
      bindPromotionExam(body, exam, cleanupFns);
      return;
    }
    if (pState.tab === 'mistakes') {
      const topic = body.querySelector('[data-correction-topic]');
      if (topic) MISTAKES.bind(topic, () => rerenderPracticeBody(cleanupFns));
      return;
    }
    body.querySelectorAll('[data-start-exam]').forEach(btn => btn.addEventListener('click', () => {
      openPromotionExam(btn.dataset.startExam, body, cleanupFns);
    }));

    // Quiz filters & mode
    body.querySelectorAll('[data-quiz-level]').forEach(btn => btn.addEventListener('click', () => {
      const level = btn.dataset.quizLevel;
      if (level !== 'All' && !PROMOTION.progress().unlocked.includes(level)) return;
      if (pState.level !== level) {
        pState.level = level;
        pState.qIndex = 0;
        pState.showHint = false;
        rerenderPracticeBody(cleanupFns);
      }
      focusQuizPrompt(body);
    }));

    body.querySelector('#quiz-clear-filters')?.addEventListener('click', () => {
      resetQuizFilters();
      syncPracticeHash();
      rerenderPracticeBody(cleanupFns);
      focusQuizPrompt(body);
    });

    body.querySelector('#quiz-tradition-select')?.addEventListener('change', e => {
      pState.tradition = e.target.value;
      pState.qIndex = 0;
      pState.showHint = false;
      rerenderPracticeBody(cleanupFns);
    });

    body.querySelector('#quiz-source-select')?.addEventListener('change', e => {
      pState.sourceGroup = e.target.value;
      pState.qIndex = 0;
      pState.showHint = false;
      rerenderPracticeBody(cleanupFns);
    });

    body.querySelector('#quiz-unanswered-btn')?.addEventListener('click', () => {
      pState.unansweredOnly = !pState.unansweredOnly;
      pState.qIndex = 0;
      pState.showHint = false;
      rerenderPracticeBody(cleanupFns);
    });

    body.querySelectorAll('[data-quiz-mode]').forEach(btn => btn.addEventListener('click', () => {
      const next = btn.dataset.quizMode;
      pState.mode = next;
      if (next === 'random') pState.shuffledIds = null;
      pState.qIndex = 0;
      pState.showHint = false;
      syncPracticeHash();
      rerenderPracticeBody(cleanupFns);
    }));

    body.querySelector('#quiz-reset-btn')?.addEventListener('click', () => {
      if (confirm('确定清空原典题库的练习和错题记录吗？')) {
        store.answers = {};
        store.wrongIds = [];
        store.streak = 0;
        pState.retryIds.clear();
        pState.qIndex = 0;
        saveStore();
        rerenderPracticeBody(cleanupFns);
      }
    });

    body.querySelector('#quiz-hint-toggle')?.addEventListener('click', () => {
      pState.showHint = !pState.showHint;
      rerenderPracticeBody(cleanupFns);
    });

    // Quiz answering
    const queue = getFilteredQuestions();
    const currentQ = queue[pState.qIndex];
    body.querySelectorAll('[data-quiz-option]').forEach(btn => btn.addEventListener('click', () => {
      if (!currentQ) return;
      const selected = Number(btn.dataset.quizOption);
      const correct = selected === currentQ.answer;
      store.answers[currentQ.id] = { selected, correct };
      pState.retryIds.delete(currentQ.id);
      if (correct) {
        store.streak += 1;
        if (store.streak > store.bestStreak) store.bestStreak = store.streak;
        store.wrongIds = store.wrongIds.filter(id => id !== currentQ.id);
      } else {
        store.streak = 0;
        if (!store.wrongIds.includes(currentQ.id)) store.wrongIds.push(currentQ.id);
      }
      saveStore();
      rerenderPracticeBody(cleanupFns);
    }));

    body.querySelector('#quiz-retry-one')?.addEventListener('click', () => {
      if (!currentQ) return;
      pState.retryIds.add(currentQ.id);
      pState.showHint = false;
      rerenderPracticeBody(cleanupFns);
    });

    body.querySelector('#quiz-prev-btn')?.addEventListener('click', () => {
      if (pState.qIndex > 0) {
        pState.qIndex -= 1;
        pState.showHint = false;
        rerenderPracticeBody(cleanupFns);
      }
    });

    body.querySelector('#quiz-next-btn')?.addEventListener('click', () => {
      if (!queue.length) return;
      pState.qIndex = (pState.qIndex + 1) % queue.length;
      pState.showHint = false;
      rerenderPracticeBody(cleanupFns);
    });

    body.querySelectorAll('[data-quiz-jump]').forEach(btn => btn.addEventListener('click', () => {
      pState.qIndex = Number(btn.dataset.quizJump);
      pState.showHint = false;
      rerenderPracticeBody(cleanupFns);
    }));

    // Lookup tool switching
    body.querySelectorAll('[data-lookup-tool]').forEach(btn => btn.addEventListener('click', () => {
      pState.tool = btn.dataset.lookupTool;
      rerenderPracticeBody(cleanupFns);
    }));

    // Tool A: Planetary hours
    body.querySelector('#hours-weekday')?.addEventListener('change', e => {
      pState.weekdayIdx = Number(e.target.value);
      pState.highlightTimeMin = null;
      rerenderPracticeBody(cleanupFns);
    });
    body.querySelector('#hours-sunrise')?.addEventListener('change', e => {
      pState.sunrise = e.target.value || '06:00';
      rerenderPracticeBody(cleanupFns);
    });
    body.querySelector('#hours-sunset')?.addEventListener('change', e => {
      pState.sunset = e.target.value || '18:00';
      rerenderPracticeBody(cleanupFns);
    });
    body.querySelector('#hours-now-btn')?.addEventListener('click', () => {
      const now = new Date();
      const sr = parseTimeMin(pState.sunrise, 360);
      const nowMin = now.getHours() * 60 + now.getMinutes();
      pState.weekdayIdx = nowMin < sr ? (now.getDay() + 6) % 7 : now.getDay();
      pState.highlightTimeMin = nowMin;
      rerenderPracticeBody(cleanupFns);
    });
    body.querySelectorAll('[data-select-planet]').forEach(el => el.addEventListener('click', () => {
      pState.selectedPlanet = el.dataset.selectPlanet;
      rerenderPracticeBody(cleanupFns);
    }));

    // Tool B: Kamea
    body.querySelectorAll('[data-kamea-planet]').forEach(btn => btn.addEventListener('click', () => {
      pState.kameaPlanet = btn.dataset.kameaPlanet;
      const p = planetByKey.get(pState.kameaPlanet);
      if (p) pState.kameaInput = p.intelligence.seq.join(', ');
      rerenderPracticeBody(cleanupFns);
    }));
    body.querySelectorAll('[data-kamea-preset]').forEach(btn => btn.addEventListener('click', () => {
      const p = planetByKey.get(pState.kameaPlanet);
      if (!p) return;
      const target = btn.dataset.kameaPreset === 'spirit' ? p.spirit : p.intelligence;
      pState.kameaInput = target.seq.join(', ');
      rerenderPracticeBody(cleanupFns);
    }));
    body.querySelectorAll('[data-kamea-fold]').forEach(btn => btn.addEventListener('click', () => {
      pState.kameaFoldMode = btn.dataset.kameaFold;
      rerenderPracticeBody(cleanupFns);
    }));
    const kameaInputEl = body.querySelector('#kamea-seq-input');
    if (kameaInputEl) {
      let t;
      kameaInputEl.addEventListener('input', () => {
        clearTimeout(t);
        t = setTimeout(() => {
          pState.kameaInput = kameaInputEl.value;
          const pos = kameaInputEl.selectionStart;
          rerenderPracticeBody(cleanupFns);
          const nextEl = document.getElementById('kamea-seq-input');
          if (nextEl) { nextEl.focus(); nextEl.setSelectionRange(pos, pos); }
        }, 160);
      });
    }

    // Tool C: Stars search
    const starInputEl = body.querySelector('#star-search-input');
    if (starInputEl) {
      let t;
      starInputEl.addEventListener('input', () => {
        clearTimeout(t);
        t = setTimeout(() => {
          pState.starQuery = starInputEl.value;
          const pos = starInputEl.selectionStart;
          rerenderPracticeBody(cleanupFns);
          const nextEl = document.getElementById('star-search-input');
          if (nextEl) { nextEl.focus(); nextEl.setSelectionRange(pos, pos); }
        }, 120);
      });
    }

    // Tool D: Protocols search
    const protoInputEl = body.querySelector('#proto-search-input');
    if (protoInputEl) {
      let t;
      protoInputEl.addEventListener('input', () => {
        clearTimeout(t);
        t = setTimeout(() => {
          pState.protoQuery = protoInputEl.value;
          const pos = protoInputEl.selectionStart;
          rerenderPracticeBody(cleanupFns);
          const nextEl = document.getElementById('proto-search-input');
          if (nextEl) { nextEl.focus(); nextEl.setSelectionRange(pos, pos); }
        }, 120);
      });
    }
    body.querySelector('#proto-tradition-select')?.addEventListener('change', e => {
      pState.protoTradition = e.target.value;
      rerenderPracticeBody(cleanupFns);
    });

    // Endless algorithmic drills bindings
    body.querySelectorAll('[data-endless-module]').forEach(btn => btn.addEventListener('click', () => {
      pState.endlessModule = btn.dataset.endlessModule;
      syncPracticeHash();
      ensureEndlessSession(true);
      rerenderPracticeBody(cleanupFns);
    }));
    body.querySelectorAll('[data-endless-mode]').forEach(btn => btn.addEventListener('click', () => {
      pState.endlessMode = btn.dataset.endlessMode;
      ensureEndlessSession(true);
      rerenderPracticeBody(cleanupFns);
    }));
    body.querySelector('#endless-hint-toggle')?.addEventListener('click', () => {
      pState.endlessShowHint = !pState.endlessShowHint;
      rerenderPracticeBody(cleanupFns);
    });
    body.querySelectorAll('[data-endless-option]').forEach(btn => btn.addEventListener('click', () => {
      const q = pState.endlessQueue[pState.endlessIdx];
      if (!q || pState.endlessAnswers[pState.endlessIdx]) return;
      const selected = Number(btn.dataset.endlessOption);
      const correct = selected === q.answer;
      pState.endlessAnswers[pState.endlessIdx] = { selected, correct };
      store.endlessTotal += 1;
      if (correct) {
        store.endlessCorrect += 1;
        pState.endlessStreak += 1;
      } else {
        pState.endlessStreak = 0;
      }
      saveStore();
      rerenderPracticeBody(cleanupFns);
    }));
    body.querySelector('#endless-next-btn')?.addEventListener('click', () => {
      if (pState.endlessMode === 'infinite') {
        const maxRank = PROMOTION.progress().unlocked.length;
        const nextQ = window.StarmagicEndless?.generateOne(pState.endlessModule, pState.endlessQueue.length + 1, maxRank);
        if (nextQ) {
          pState.endlessQueue.push(nextQ);
          pState.endlessIdx = pState.endlessQueue.length - 1;
          pState.endlessShowHint = false;
        }
      } else if (pState.endlessIdx < pState.endlessQueue.length - 1) {
        pState.endlessIdx += 1;
        pState.endlessShowHint = false;
      } else {
        pState.endlessFinished = true;
      }
      rerenderPracticeBody(cleanupFns);
    });
    body.querySelector('#endless-new-round')?.addEventListener('click', () => {
      ensureEndlessSession(true);
      rerenderPracticeBody(cleanupFns);
    });
    body.querySelector('#endless-retry-wrong')?.addEventListener('click', () => {
      const wrongOnes = pState.endlessQueue.filter((_, idx) => pState.endlessAnswers[idx] && !pState.endlessAnswers[idx].correct);
      if (!wrongOnes.length) return;
      pState.endlessQueue = wrongOnes;
      pState.endlessIdx = 0;
      pState.endlessAnswers = {};
      pState.endlessShowHint = false;
      pState.endlessFinished = false;
      rerenderPracticeBody(cleanupFns);
    });

    // Cases tab
    body.querySelectorAll('[data-case-level]').forEach(btn => btn.addEventListener('click', () => {
      const level = btn.dataset.caseLevel;
      if (level !== 'All' && !PROMOTION.progress().unlocked.includes(level)) return;
      pState.caseLevel = level;
      rerenderPracticeBody(cleanupFns);
      syncPracticeHash();
      body.querySelector(`[data-case-level="${level}"]`)?.focus();
    }));
    body.querySelectorAll('[data-select-case]').forEach(btn => btn.addEventListener('click', () => {
      pState.activeCaseId = btn.dataset.selectCase;
      rerenderPracticeBody(cleanupFns);
      syncPracticeHash();
      body.querySelector('.case-header')?.scrollIntoView({ block: 'start' });
    }));
    body.querySelectorAll('[data-case-option]').forEach(btn => btn.addEventListener('click', () => {
      const c = PRACTICE.cases.find(item => item.id === pState.activeCaseId);
      if (!c) return;
      const stepIdx = Number(btn.dataset.caseStep);
      const optIdx = Number(btn.dataset.caseOption);
      const step = c.steps[stepIdx];
      if (!step) return;
      const cur = store.caseProgress[c.id] || { stepAnswers: {}, completed: false };
      cur.stepAnswers[stepIdx] = { selected: optIdx, correct: optIdx === step.answer };
      if (Object.keys(cur.stepAnswers).length >= c.steps.length) cur.completed = true;
      store.caseProgress[c.id] = cur;
      saveStore();
      rerenderPracticeBody(cleanupFns);
    }));
    body.querySelector('#case-redo-btn')?.addEventListener('click', () => {
      if (!pState.activeCaseId) return;
      delete store.caseProgress[pState.activeCaseId];
      saveStore();
      rerenderPracticeBody(cleanupFns);
    });
  }

  function resetQuizFilters(level = 'All') {
    Object.assign(pState, {
      level, tradition: 'All', sourceGroup: 'All', unansweredOnly: false,
      mode: 'order', qIndex: 0, showHint: false
    });
  }

  function nextUnanswered(attempt) {
    return attempt ? Math.max(0, attempt.questionIds.findIndex(id => attempt.answers[id] === undefined)) : 0;
  }

  function syncPracticeHash() {
    const params = new URLSearchParams({ tab: pState.tab });
    if (pState.examLevel) params.set('exam', pState.examLevel);
    else if (pState.tab === 'quiz') {
      if (pState.studyScope) params.set('study', pState.studyScope.id);
      if (pState.level !== 'All') params.set('level', pState.level);
      if (!pState.studyScope && pState.mode === 'wrong') params.set('mode', 'wrong');
    }
    if (pState.tab === 'mistakes' && pState.mistakeTopic) params.set('topic', pState.mistakeTopic);
    if (pState.tab === 'cases') {
      if (pState.caseLevel !== 'All') params.set('level', pState.caseLevel);
      if (pState.activeCaseId) params.set('case', pState.activeCaseId);
    }
    if (pState.tab === 'lookup') params.set('tool', pState.tool);
    if (pState.tab === 'endless') params.set('module', pState.endlessModule);
    history.replaceState(history.state, '', `#/practice?${params}`);
  }

  async function openPromotionExam(level, body, cleanupFns, retake = false) {
    const progress = PROMOTION.progress();
    if (!progress.unlocked.includes(level)) return;

    let record = progress.records[level];
    if (retake || (!record.attempt && record.lastScore === null)) record = await PROMOTION.begin(level);
    if (!record || !body.isConnected || pState.tab !== 'quiz') return;

    pState.examLevel = level;
    pState.examIndex = nextUnanswered(record.attempt);
    syncPracticeHash();
    rerenderPracticeBody(cleanupFns);
    (body.querySelector('#exam-result-title') || body.querySelector('#exam-title'))?.focus();
  }

  function bindPromotionExam(body, exam, cleanupFns) {
    const { examLevel: level, examAttempt: attemptId } = exam.dataset;
    const isCurrentExam = () => body.isConnected && pState.tab === 'quiz' && pState.examLevel === level;

    exam.querySelector('#exam-back').addEventListener('click', () => {
      pState.examLevel = null;
      syncPracticeHash();
      rerenderPracticeBody(cleanupFns);
      body.querySelector('[data-start-exam="' + level + '"]')?.focus();
    });

    exam.querySelector('#exam-retake')?.addEventListener('click', () => {
      openPromotionExam(level, body, cleanupFns, true);
    });

    exam.querySelector('[data-exam-next]')?.addEventListener('click', event => {
      const next = event.currentTarget.dataset.examNext;
      if (!PROMOTION.progress().unlocked.includes(next)) return;
      pState.examLevel = null;
      resetQuizFilters(next);
      syncPracticeHash();
      rerenderPracticeBody(cleanupFns);
      focusQuizPrompt(body);
    });

    exam.querySelectorAll('[data-exam-jump]').forEach(btn => btn.addEventListener('click', () => {
      const index = Number(btn.dataset.examJump);
      if (!Number.isInteger(index) || index < 0 || index >= EXAM_SIZE) return;
      pState.examIndex = index;
      rerenderPracticeBody(cleanupFns);
      focusQuizPrompt(body);
    }));

    exam.querySelectorAll('[data-exam-answer]').forEach(btn => btn.addEventListener('click', async () => {
      const { examQuestion, examAnswer } = btn.dataset;
      await PROMOTION.answer(level, attemptId, examQuestion, Number(examAnswer));
      if (!isCurrentExam()) return;
      rerenderPracticeBody(cleanupFns);
      body.querySelectorAll('[data-exam-question]').forEach(option => {
        if (option.dataset.examQuestion === examQuestion && option.dataset.examAnswer === examAnswer) {
          option.focus({ preventScroll: true });
        }
      });
    }));

    exam.querySelector('#exam-submit')?.addEventListener('click', async () => {
      await PROMOTION.submit(level, attemptId);
      if (!isCurrentExam()) return;
      rerenderPracticeBody(cleanupFns);
      body.querySelector('#exam-result-title')?.focus();
    });
  }

  function focusQuizPrompt(body) {
    body.querySelector('#quiz-current')?.focus({ preventScroll: true });
    body.querySelector('#quiz-results')?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  function bindPracticeEvents(cleanupFns) {
    document.querySelectorAll('[data-practice-tab]').forEach(btn => btn.addEventListener('click', () => {
      pState.examLevel = null;
      pState.mistakeTopic = '';
      pState.tab = btn.dataset.practiceTab;
      syncPracticeHash();
      rerenderPracticeBody(cleanupFns);
    }));

    // Keyboard shortcuts inside Quiz & Endless tabs
    const onKey = (e) => {
      if (pState.examLevel) return;
      if (pState.tab !== 'quiz' && pState.tab !== 'endless') return;
      const focused = document.activeElement;
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || focused?.matches('input, textarea, select, [contenteditable]')) return;
      if (document.getElementById('searchModal')?.classList.contains('is-open')) return;
      const k = e.key.toUpperCase();
      const map = { '1': 0, '2': 1, '3': 2, '4': 3, A: 0, B: 1, C: 2, D: 3 };
      const attr = pState.tab === 'endless' ? 'data-endless-option' : 'data-quiz-option';
      const nextId = pState.tab === 'endless' ? 'endless-next-btn' : 'quiz-next-btn';
      if (k in map) {
        const optBtn = document.querySelector(`#practice-body [${attr}="${map[k]}"]`);
        if (optBtn && !optBtn.disabled) optBtn.click();
      } else if (e.key === 'Enter' && !focused?.closest('button, a, summary')) {
        const nextBtn = document.getElementById(nextId);
        const hasExplain = Boolean(document.querySelector('#practice-body .quiz-explain'));
        if (nextBtn && hasExplain) nextBtn.click();
      }
    };
    window.addEventListener('keydown', onKey);
    const onPromotionStorage = event => {
      if (pState.tab === 'lookup') return;
      if (event.key === null || event.key === STUDY.storageKey || event.key.startsWith(PROMOTION.storagePrefix)) rerenderPracticeBody(cleanupFns);
    };
    window.addEventListener('storage', onPromotionStorage);
    if (Array.isArray(cleanupFns)) cleanupFns.push(() => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('storage', onPromotionStorage);
    });

    bindBodyEvents(cleanupFns);
  }

  window.StarmagicPractice = { renderPractice, bindPracticeEvents };
})();
