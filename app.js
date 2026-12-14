(() => {
  'use strict';

  const DATA = window.STARMAGIC_DATA;
  const online = DATA?.edition === 'public';
  const sourceLabel = online ? '出处' : '书影';
  const STUDY = window.StarmagicStudy;
  const { typeset, plate, mast } = window.StarmagicAstral;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));

  const THEME_KEY = 'starmagic-theme-v2';

  const categories = {
    '01_Corpus_Notes': {
      title: '典籍书目',
      en: 'CANON & MANUSCRIPTS',
      desc: '历代古钞、初印典籍与现代注本的书志提要与版本来历。'
    },
    '02_Epistemology': {
      title: '源流专论',
      en: 'GENEALOGY & THOUGHT',
      desc: '分梳四套传统各自的立身之本：天时感应、神名法权、极北民俗与现代转向。'
    },
    '03_Lexicon': {
      title: '核心词条',
      en: 'LEXICON & TERMS',
      desc: '逐条讲清古今术语的来历、做法与常见误读，备随时翻检。'
    },
    '04_Comparative_Atlas': {
      title: '四脉对照',
      en: 'COMPARATIVE ATLAS',
      desc: '把星象、所罗门、冰岛与混沌并列来看，比其同异，辨其边界。'
    },
    '05_Curriculum': {
      title: '24 周研习',
      en: '24-WEEK SYLLABUS',
      desc: '二十四周循序读书，每周列明必读书影、动手练习与过关自查。'
    },
    '06_Source_Audit': {
      title: '版本考辨',
      en: 'SOURCE CRITICISM',
      desc: '专查伪史断代、译本删改、恒星岁差与转引失真。'
    },
    '07_Methodology': {
      title: '治学体例',
      en: 'METHODOLOGY',
      desc: '记笔记、做对校、查页图与写引文的几条笨办法。'
    }
  };

  const traditions = {
    Astral: {
      key: 'astral',
      num: '01',
      name: '天球与星象',
      en: 'Astral Magic',
      mech: '候天时 · 顺星气',
      art: 'assets/art-1.webp',
      alt: '天球与星象晶体星仪意象',
      rotSpeed: 90,
      motif: `<circle cx="90" cy="90" r="76" /><circle cx="90" cy="90" r="54" stroke-dasharray="3 5" /><polygon points="90,22 149,124 31,124" /><polygon points="90,158 149,56 31,56" />`
    },
    Solomonic: {
      key: 'solomonic',
      num: '02',
      name: '所罗门秘典',
      en: 'Solomonic',
      mech: '仗圣名 · 立界域',
      art: 'assets/art-2.webp',
      alt: '所罗门秘典五芒星金印意象',
      rotSpeed: 90,
      motif: `<circle cx="90" cy="90" r="76" /><circle cx="90" cy="90" r="68" stroke-opacity="0.55" /><polygon points="90,22 130,145 25,69 155,69 50,145" />`
    },
    Icelandic: {
      key: 'icelandic',
      num: '03',
      name: '冰岛符杖',
      en: 'Icelandic Galdr',
      mech: '绘符杖 · 杂民俗',
      art: 'assets/art-3.webp',
      alt: '冰岛符杖卢恩符号杖意象',
      rotSpeed: 18,
      motif: `<circle cx="90" cy="90" r="76" stroke-dasharray="2 6" /><line x1="90" y1="18" x2="90" y2="162" /><line x1="18" y1="90" x2="162" y2="90" /><line x1="39" y1="39" x2="141" y2="141" /><line x1="141" y1="39" x2="39" y2="141" /><polygon points="90,34 130,50 146,90 130,130 90,146 50,130 34,90 50,50" />`
    },
    Chaos: {
      key: 'chaos',
      num: '04',
      name: '当代混沌',
      en: 'Chaos Magick',
      mech: '借意念 · 换心法',
      art: 'assets/art-4.webp',
      alt: '当代混沌八芒符印意象',
      rotSpeed: 18,
      motif: `<circle cx="90" cy="90" r="74" stroke-opacity="0.5" /><line x1="90" y1="22" x2="90" y2="158" /><line x1="22" y1="90" x2="158" y2="90" /><line x1="42" y1="42" x2="138" y2="138" /><line x1="138" y1="42" x2="42" y2="138" /><circle cx="90" cy="90" r="26" />`
    }
  };

  const featuredCanon = [
    {
      docId: 'COR-BNF14783',
      art: 'assets/art-5.webp',
      tier: 'Tier-1 古写本',
      titleCn: '《所罗门之钥》',
      titleOrig: 'BnF Ms. Français 14783',
      meta: '15 世纪法语钞本 · Tier-1 古写本'
    },
    {
      docId: 'COR-PICATRIX',
      art: 'assets/art-6.webp',
      tier: 'Tier-1 古写本',
      titleCn: '《贤者之目的》',
      titleOrig: 'Picatrix / Ghāyat al-Ḥakīm',
      meta: '中世纪星象总源 · Tier-1 古写本'
    },
    {
      docId: 'COR-GALDRASTAFIR-FLOWERS',
      art: 'assets/art-7.webp',
      tier: 'Tier-1 古写本',
      titleCn: '《冰岛魔法书》',
      titleOrig: 'Galdrabók & Lbs 2413',
      meta: '极北符杖写本 · Tier-1 古写本'
    },
    {
      docId: 'COR-THIS-IS-CHAOS',
      art: 'assets/art-8.webp',
      tier: 'Tier-3 当代方法',
      titleCn: '《此即混沌》',
      titleOrig: 'This Is Chaos',
      meta: '2025 当代文集 · Tier-3 当代方法'
    }
  ];

  const pdfsByDocId = new Map();
  for (const source of DATA.pdfSources) {
    if (!source.docId) continue;
    if (!pdfsByDocId.has(source.docId)) pdfsByDocId.set(source.docId, []);
    pdfsByDocId.get(source.docId).push(source);
  }

  function findPairedPdfs(docId) {
    return pdfsByDocId.get(docId) || [];
  }

  function pdfKindLabel(kind) {
    if (kind === 'digital-manuscript') return '馆藏写本';
    if (kind === 'public-domain-edition') return '公版原典';
    if (kind === 'translated-book') return online ? '现代译著' : '本地译著';
    return '本地原件';
  }

  function loadReaderMode() {
    try {
      const saved = localStorage.getItem('starmagic-reader-mode');
      return saved === 'protocol' ? 'protocol' : 'full';
    } catch {
      return 'full';
    }
  }

  const ICON_SEARCH = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><line x1="20" y1="20" x2="16.2" y2="16.2" /></svg>`;
  const ICON_CHEVRON = `<svg class="week-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9" /></svg>`;

  const state = {
    route: '',
    query: '',
    tradition: 'All',
    evidence: 'All',
    sort: 'default',
    onlyPdf: false,
    cardMode: 'compact',
    readerMode: loadReaderMode(),
    atlasTab: '02_Epistemology',
    searchIndex: [],
    searchSelection: 0,
    pdfSearchResults: [],
    searchRequest: 0,
    searchTimer: null,
    completed: new Set(loadProgress()),
    weekChecks: loadWeekChecks(),
    activePhase: 0,
    cleanupFns: []
  };

  function loadProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem('starmagic-progress') || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }

  function loadWeekChecks() {
    try {
      const saved = JSON.parse(localStorage.getItem('starmagic-week-checks') || '{}');
      return saved && typeof saved === 'object' ? saved : {};
    } catch {
      return {};
    }
  }

  function runCleanups() {
    while (state.cleanupFns.length) {
      const fn = state.cleanupFns.pop();
      try { fn(); } catch {}
    }
  }

  function parseHash() {
    const raw = location.hash.replace(/^#/, '') || '/';
    const [pathname, query = ''] = raw.split('?');
    return { pathname, params: new URLSearchParams(query) };
  }

  function navigate(href) {
    location.hash = href;
  }

  function docHref(id) {
    return `#/doc/${encodeURIComponent(id)}`;
  }

  function tierPlaqueClass(evidence) {
    if (evidence === 'Tier-1') return 'tier-1';
    if (evidence === 'Tier-2') return 'tier-2';
    if (evidence === 'Tier-3') return 'tier-3';
    return 'tier-ref';
  }

  function tierLabel(evidence) {
    const labels = {
      'Tier-1': 'Tier-1 古写本',
      'Tier-2': 'Tier-2 现代重构',
      'Tier-3': 'Tier-3 当代方法',
      Reference: '参考规范'
    };
    return labels[evidence] || evidence;
  }

  function traditionName(tradition) {
    if (traditions[tradition]) return traditions[tradition].name;
    if (tradition === 'Cross') return '跨体系';
    return tradition || '综合';
  }

  function wordCount(doc) {
    const text = (doc.body || '').replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '').replace(/[#*`>\-\[\]()|]/g, '').replace(/\s+/g, '');
    return text.length;
  }

  function formatWordCount(count) {
    if (count >= 1000) return `约 ${(count / 1000).toFixed(1)}k 字`;
    return `约 ${count} 字`;
  }

  function protocolText(protocol) {
    if (!protocol) return '';
    return [protocol.hook, protocol.gate, ...(protocol.steps || []), ...(protocol.params || []), protocol.redline].filter(Boolean).join(' ');
  }

  function codexCard(doc) {
    const chars = wordCount(doc);
    const pdfs = findPairedPdfs(doc.id);
    const proto = doc.protocol;
    const pdfBadge = pdfs.length
      ? `<span class="pdf-plaque">${online ? "版本" : "PDF"}${pdfs.length > 1 ? ` ×${pdfs.length}` : ''}</span>`
      : '';

    if (state.cardMode === 'protocol' && proto) {
      return `<article class="codex-card codex-card-protocol reveal">
        <div class="codex-top">
          <span class="codex-id">${esc(doc.id)}</span>
          <div class="codex-badges">
            ${pdfBadge}
            <span class="tier-plaque ${tierPlaqueClass(doc.evidence)}">${esc(tierLabel(doc.evidence))}</span>
          </div>
        </div>
        <h3 class="codex-title"><a href="${docHref(doc.id)}">${esc(doc.title)}</a></h3>
        ${doc.title_en ? `<p class="codex-en">${esc(doc.title_en)}</p>` : ''}
        <p class="codex-proto-hook">${esc(proto.hook)}</p>
        ${proto.gate ? `<div class="codex-proto-gate"><span>条件</span>${esc(proto.gate)}</div>` : ''}
        ${proto.steps?.length ? `<ol class="codex-proto-steps">${proto.steps.map((step, i) => `<li><span>0${i + 1}</span><p>${esc(step)}</p></li>`).join('')}</ol>` : ''}
        ${proto.params?.length ? `<div class="codex-proto-params">${proto.params.map(item => `<span>${typeset(esc(item))}</span>`).join('')}</div>` : ''}
        ${proto.redline ? `<p class="codex-proto-redline"><strong>忌讳</strong>${esc(proto.redline)}</p>` : ''}
        <div class="codex-foot">
          <span class="codex-trad trad-color-${esc(doc.tradition)}">${esc(traditionName(doc.tradition))}</span>
          <div class="codex-proto-links">
            ${pdfs.map((pdf, idx) => `<a href="${pdf.href}" target="_blank" rel="noopener noreferrer" class="codex-inline-link">${sourceLabel}${pdfs.length > 1 ? ` ${idx + 1}` : ''} ↗</a>`).join('')}
            <a href="${STUDY?.bookGuide(doc.id) ? STUDY.notesHref(doc.id) : docHref(doc.id)}" class="codex-inline-link is-strong">读全文 →</a>
          </div>
        </div>
      </article>`;
    }

    return `<a href="${docHref(doc.id)}" class="codex-card reveal">
      <div class="codex-top">
        <span class="codex-id">${esc(doc.id)}</span>
        <div class="codex-badges">
          ${pdfBadge}
          <span class="tier-plaque ${tierPlaqueClass(doc.evidence)}">${esc(tierLabel(doc.evidence))}</span>
        </div>
      </div>
      <h3 class="codex-title">${esc(doc.title)}</h3>
      ${doc.title_en ? `<p class="codex-en">${esc(doc.title_en)}</p>` : ''}
      <p class="codex-summary">${esc(proto?.hook || doc.summary)}</p>
      <div class="codex-foot">
        <span class="codex-trad trad-color-${esc(doc.tradition)}">${esc(traditionName(doc.tradition))}</span>
        <span class="codex-foot-right">
          ${proto?.steps?.length ? `<span class="codex-step-pill">${proto.steps.length} 步要诀</span>` : ''}
          <span>${formatWordCount(chars)}</span>
        </span>
      </div>
    </a>`;
  }

  function emptyState(title, text) {
    return `<div class="empty-state"><h3>${esc(title)}</h3><p>${esc(text)}</p></div>`;
  }

  /* =========================================
     VIEW 1: HOME SANCTUARY (1:1 Juice-1 v2)
     ========================================= */
  function renderHome() {
    const corpusCount = DATA.counts.corpus;
    return `
      <!-- Stage 1: Immersive Sanctuary Hero -->
      <section class="hero" aria-label="首页">
        <canvas class="hero-canvas" id="celestialCanvas" aria-hidden="true"></canvas>

        <div class="container">
          <div class="hero-grid">
            <div class="hero-copy">
              <span class="hero-kicker">Starmagic Archive · Four Esoteric Lineages</span>

              <h1 class="hero-title">
                <span class="line"><span>观星象，校古钞</span></span>
                <span class="line"><span>考四脉之源流</span></span>
              </h1>

              <p class="hero-subtitle">
                合星象护符、所罗门秘典、冰岛符杖与当代混沌于一室，辨版本，习算理
              </p>

              <div class="hero-actions">
                <a href="#/study" class="btn-primary">
                  <span>开始今日学习</span>
                </a>
                <a href="#/practice" class="btn-ghost-link">
                  <span>进题库练算理</span>
                  <span aria-hidden="true">→</span>
                </a>
              </div>
            </div>

            <div class="hero-visual">
              <div class="astrolabe-frame">
                <svg class="astrolabe-ring-svg" viewBox="0 0 420 420" fill="none" stroke="currentColor" aria-hidden="true">
                  <circle cx="210" cy="210" r="204" stroke-width="0.75" stroke-dasharray="2 6" />
                  <circle cx="210" cy="210" r="186" stroke-width="0.9" />
                  <circle cx="210" cy="210" r="168" stroke-width="0.6" stroke-opacity="0.55" />
                  <ellipse cx="210" cy="210" rx="186" ry="72" stroke-width="0.75" transform="rotate(-23.5 210 210)" />
                  <line x1="210" y1="6" x2="210" y2="28" stroke-width="1" />
                  <line x1="210" y1="392" x2="210" y2="414" stroke-width="1" />
                  <line x1="6" y1="210" x2="28" y2="210" stroke-width="1" />
                  <line x1="392" y1="210" x2="414" y2="210" stroke-width="1" />
                </svg>

                <img
                  src="assets/art-0.webp"
                  alt="古铜鎏金浑天仪星盘"
                  class="hero-armillary-img"
                />

                <span class="astrolabe-caption">Sphaera Armillaris · Tabula I</span>
              </div>
            </div>
          </div>

          <div class="hero-colophon">
            <p class="colophon-text">
              <span class="colophon-item"><strong>${DATA.counts.total}</strong> 篇藏书与考辨</span>
              <span class="colophon-sep">·</span>
              <span class="colophon-item"><strong>${DATA.counts.lexicon}</strong> 条研习术语</span>
              <span class="colophon-sep">·</span>
              <span class="colophon-item"><strong>24</strong> 周细纲</span>
              <span class="colophon-sep">·</span>
              <span class="colophon-item"><strong>${DATA.pdfSources.length}</strong> ${online ? "种参读版本" : "册原典书影"}</span>
            </p>
            <span class="colophon-edition">Tier-1 — Tier-3 Provenance Graded</span>
          </div>
        </div>
      </section>

      <!-- Stage 2: Four Esoteric Traditions -->
      <section class="section" id="traditions" aria-labelledby="traditions-heading">
        <div class="container">
          <div class="section-header centered reveal">
            <span class="section-eyebrow">Four Lineages</span>
            <h2 class="section-title" id="traditions-heading">四脉源流</h2>
          </div>

          <div class="traditions-grid">
            ${Object.entries(traditions).map(([tradKey, item], index) => `
              <a href="#/library?kind=03_Lexicon&tradition=${tradKey}" class="tradition-card reveal" data-trad="${item.key}" style="transition-delay: ${index * 110}ms;">
                <span class="trad-num">${item.num}</span>

                <div class="trad-visual-wrap">
                  <svg class="trad-motif" data-rot-speed="${item.rotSpeed}" viewBox="0 0 180 180" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true">
                    ${item.motif}
                  </svg>
                  <img src="${item.art}" alt="${esc(item.alt)}" class="trad-cutout" />
                </div>

                <div class="trad-meta">
                  <h3 class="trad-name-cn">${esc(item.name)}</h3>
                  <p class="trad-name-en">${esc(item.en)}</p>
                  <div class="trad-rule"></div>
                  <p class="trad-mech">${esc(item.mech)}</p>
                </div>
              </a>`).join('')}
          </div>
        </div>
      </section>

      <!-- Stage 3: Featured Canon Texts -->
      ${STUDY.atlasShelf()}

      <section class="section section-canon" id="canon" aria-labelledby="canon-heading">
        <div class="container">
          <div class="section-header reveal">
            <div>
              <span class="section-eyebrow">Curated Canon Shelf</span>
              <h2 class="section-title" id="canon-heading">典藏书目精选</h2>
            </div>
            <a href="#/books" class="section-link">进入全部 ${corpusCount} 部典籍书目 →</a>
          </div>

          <div class="books-grid">
            ${featuredCanon.map((book, idx) => `
              <a href="${docHref(book.docId)}" class="book-card reveal" style="transition-delay: ${idx * 100}ms;">
                <div class="book-stage">
                  <span class="book-tier-badge">${esc(book.tier)}</span>
                  <div class="book-volume">
                    <img src="${book.art}" alt="${esc(book.titleCn)}" />
                  </div>
                </div>
                <div class="book-info">
                  <h3 class="book-title-cn">${esc(book.titleCn)}</h3>
                  <p class="book-title-orig">${esc(book.titleOrig)}</p>
                  <p class="book-meta-line">${esc(book.meta)}</p>
                </div>
              </a>`).join('')}
          </div>
        </div>
      </section>
    `;
  }

  /* =========================================
     VIEW 2: BOOKS & LOCAL CODICES (#/books, #/sources)
     ========================================= */
  function filterDocs(kind, query, tradition, evidence, sort, onlyPdf = false) {
    if (kind === '03_Lexicon' && STUDY) return STUDY.lookupTerms(query, tradition, state.termFamily);
    let docs = kind ? DATA.documents.filter(doc => doc.kind === kind) : [...DATA.documents];
    if (onlyPdf) {
      docs = docs.filter(doc => findPairedPdfs(doc.id).length > 0);
    }
    if (tradition !== 'All') {
      docs = docs.filter(doc => doc.tradition === tradition || doc.tradition === 'Cross');
    }
    if (evidence !== 'All') {
      docs = docs.filter(doc => doc.evidence === evidence);
    }
    const q = query.trim().toLowerCase();
    if (q) {
      docs = docs.filter(doc => {
        const alias = doc.kind === '01_Corpus_Notes' ? (STUDY?.bookTitle(doc.id) || '') : '';
        const label = `${doc.id} ${doc.title} ${doc.title_en} ${alias} ${doc.summary} ${(doc.tags || []).join(' ')}`;
        const searchable = `${label} ${protocolText(doc.protocol)} ${doc.search}`;
        return searchable.toLowerCase().includes(q);
      });
    }
    if (sort === 'title') docs.sort((a, b) => a.title.localeCompare(b.title, 'zh-CN'));
    if (sort === 'evidence') docs.sort((a, b) => a.evidence.localeCompare(b.evidence));
    if (sort === 'length') docs.sort((a, b) => wordCount(b) - wordCount(a));
    return docs;
  }

  function renderBooks(params) {
    state.query = params.get('q') || '';
    state.tradition = params.get('tradition') || 'All';
    state.evidence = params.get('evidence') || 'All';
    state.sort = params.get('sort') || 'default';
    state.onlyPdf = params.get('pdf') === '1';
    const docs = filterDocs('01_Corpus_Notes', state.query, state.tradition, state.evidence, state.sort, state.onlyPdf);
    const pdCount = DATA.pdfSources.filter(s => s.kind !== 'translated-book').length;
    const trCount = DATA.pdfSources.length - pdCount;

    return `
      ${mast('books')}

      <section class="section-compact">
        <div class="container">
          <div class="section-header" style="margin-bottom: 32px;">
            <div>
              <span class="section-eyebrow">${online ? "Selected Editions" : "Local Vault"} · ${DATA.pdfSources.length} Volumes</span>
              <h2 class="section-title" style="font-size: clamp(26px, 2.8vw, 34px);">${online ? "参读版本" : "架上原典"}</h2>
            </div>
          </div>

          <div class="notice-bar">
            ${online ? `<strong>版本说明</strong>这里选列 ${pdCount} 种馆藏与旧版、${trCount} 种现代著述。站内可读精要、查术语、做练习。查阅原书请循各卷出处，馆藏开放范围以原站为准。` : `
            <strong>藏本说明</strong>
            这里收有 ${pdCount} 册海外馆藏书影和 ${trCount} 册译本，可检索全文。其余典籍可读书志和精读，查阅各章要义。
            <details class="import-guide">
              <summary>手头有自购 PDF，怎么添到架上？</summary>
              <p>若您自己买过其余现代版权书的电子版（如《Picatrix》《Lesser Key》《Liber Null》《Condensed Chaos》《Galdrabók》等），三步即可挂进本站：</p>
              <ol>
                <li>把 PDF 放进 <code>refs/</code> 文件夹；</li>
                <li>在 <code>tools/source-map.json</code> 添一条记录并填上对应 <code>docId</code>（如 <code>COR-PICATRIX</code>）；</li>
                <li>运行 <code>npm run extract &amp;&amp; npm run build</code>，阅读器直链与全文搜词会自动接上。</li>
              </ol>
            </details>`}
          </div>

          <div class="local-books-grid">
            ${DATA.pdfSources.map(source => {
              const studyDoc = source.docId ? DATA.documents.find(d => d.id === source.docId) : null;
              const artSrc = source.art || 'assets/art-5.webp';
              return `<article class="local-book-card reveal">
                <div class="local-book-cover">
                  <div class="book-volume">
                    <img src="${esc(artSrc)}" alt="${esc(source.title_zh)}" />
                  </div>
                </div>
                <div class="local-book-body">
                  <div class="local-book-meta">
                    <span class="tier-plaque ${tierPlaqueClass(source.evidence)}">${esc(tierLabel(source.evidence))}</span>
                    <span class="pdf-plaque">${esc(pdfKindLabel(source.kind))}</span>
                    <span class="trad-color-${esc(source.tradition)}">${esc(traditionName(source.tradition))}</span>
                    ${source.pages ? `<span>${source.pages} 页</span>` : ''}
                    ${online ? '' : `<span>${source.textLength ? '可搜全文' : '扫图影印'}</span>`}
                  </div>
                  <h3>${esc(source.title_zh)}</h3>
                  <p class="local-book-en">${esc(source.title)}</p>
                  <p class="local-book-note">${esc(source.note)}</p>
                  ${studyDoc?.protocol?.hook ? `<p class="local-book-hook"><span>核心要诀</span>${esc(studyDoc.protocol.hook)}</p>` : ''}
                  <div class="local-book-actions">
                    ${studyDoc ? `<a class="btn-primary btn-sm" href="${docHref(studyDoc.id)}">翻开精读</a>` : ''}
                    ${online ? "" : `<a class="btn-outline" href="${source.href}" target="_blank" rel="noopener noreferrer">翻开书影 ↗</a>`}
                    <a class="btn-outline" href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${online && source.kind === "translated-book" ? "版本出处" : "原藏出处"} ↗</a>
                  </div>
                </div>
              </article>`;
            }).join('')}
          </div>

          <div class="section-header" id="books-catalog" tabindex="-1">
            <div>
              <span class="section-eyebrow">Complete Bibliography · ${DATA.counts.corpus} Texts</span>
              <h2 class="section-title" style="font-size: clamp(26px, 2.8vw, 34px);">历代书志总目</h2>
            </div>
          </div>

          ${renderFilterBar(docs.length, '搜书名、写本号、作者或书中词句…', { allowPdfFilter: true })}

          <div class="codex-grid${state.cardMode === 'protocol' ? ' is-protocol-mode' : ''}" id="library-results">
            ${docs.length ? docs.map(codexCard).join('') : emptyState('没有找到对应书目', '放宽筛选条件，或按 Ctrl+K 搜全库。')}
          </div>
        </div>
      </section>
    `;
  }

  function renderFilterBar(count, placeholder, opts = {}) {
    return `<div class="filter-bar">
      <label class="filter-search">
        ${ICON_SEARCH}
        <input id="library-search" type="search" value="${esc(state.query)}" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}" />
      </label>
      <select id="tradition-filter" class="filter-select" aria-label="按传统筛选">
        <option value="All">全部脉络</option>
        ${Object.entries(traditions).map(([key, item]) => `<option value="${key}" ${state.tradition === key ? 'selected' : ''}>${esc(item.name)}</option>`).join('')}
      </select>
      ${opts.glossary ? `<select id="term-family-filter" class="filter-select" aria-label="按术语或速查类别筛选">
        <option value="all">术语与速查</option>
        <option value="terms">研习术语</option>
        <option value="planets">七曜</option>
        <option value="stars">十五恒星</option>
        <option value="mansions">二十八月宿</option>
      </select>` : `<select id="evidence-filter" class="filter-select" aria-label="按版本层级筛选">
        <option value="All">全部层级</option>
        ${['Tier-1', 'Tier-2', 'Tier-3', 'Reference'].map(tier => `<option value="${tier}" ${state.evidence === tier ? 'selected' : ''}>${esc(tierLabel(tier))}</option>`).join('')}
      </select>
      <select id="sort-filter" class="filter-select" aria-label="排序">
        <option value="default">默认排序</option>
        <option value="length" ${state.sort === 'length' ? 'selected' : ''}>按篇幅</option>
        <option value="title" ${state.sort === 'title' ? 'selected' : ''}>按书名</option>
        <option value="evidence" ${state.sort === 'evidence' ? 'selected' : ''}>按层级</option>
      </select>`}
      ${opts.allowPdfFilter ? `<button type="button" id="pdf-only-toggle" class="filter-toggle-btn ${state.onlyPdf ? 'is-active' : ''}" aria-pressed="${state.onlyPdf}">${online ? "有参读版本" : "有书影"}</button>` : ''}
      ${opts.glossary ? '' : `<div class="mode-switch" role="group" aria-label="显示方式">
        <button type="button" class="mode-switch-btn ${state.cardMode === 'compact' ? 'is-active' : ''}" data-card-mode="compact" aria-pressed="${state.cardMode === 'compact'}">条目</button>
        <button type="button" class="mode-switch-btn ${state.cardMode === 'protocol' ? 'is-active' : ''}" data-card-mode="protocol" aria-pressed="${state.cardMode === 'protocol'}">提要</button>
      </div>`}
      <span class="filter-count" id="library-count">${count} ${opts.glossary ? '条' : '篇'}</span>
    </div>`;
  }

  /* =========================================
     VIEW 3: LIBRARY / LEXICON / ATLAS
     ========================================= */
  function renderLibrary(kind, params) {
    state.termFamily = 'all';
    const category = categories[kind];
    if (!category) return renderNotFound();
    state.query = params.get('q') || '';
    state.tradition = params.get('tradition') || 'All';
    state.evidence = params.get('evidence') || 'All';
    state.sort = params.get('sort') || 'default';
    state.onlyPdf = false;
    const docs = filterDocs(kind, state.query, state.tradition, state.evidence, state.sort);
    const glossary = kind === '03_Lexicon' && Boolean(STUDY);

    return `
      ${glossary ? mast('glossary') : `<header class="page-banner">
        <div class="container page-banner-inner">
          <div>
            <span class="section-eyebrow">${esc(category.en)}</span>
            <h1 class="page-banner-title">${esc(category.title)}</h1>
            <p class="section-desc">${esc(category.desc)}</p>
          </div>
          <a href="#/atlas?tab=all" class="btn-outline">全库索引</a>
        </div>
      </header>`}

      <section class="section-compact${glossary ? ' lexicon' : ''}">
        <div class="container">
          ${glossary ? STUDY.termNav() : ''}
          ${renderFilterBar(docs.length, glossary ? '查中文、原名或别名' : '检索标题、拉丁/英文原词、操作步骤或参数…', { glossary })}
          ${glossary ? `<nav class="glossary-shortcuts" aria-label="常查术语">
            <span>常查</span>
            ${['入庙','行星时','日核','轩辕十四','第3宿','五角星','卢恩','符印','托名'].map(word => `<a href="${STUDY.glossaryHref(word)}">${word}</a>`).join('')}
            <a href="#/library?kind=03_Lexicon" class="clear-terms">清除筛选</a>
          </nav>` : ''}
          <div class="${glossary ? 'glossary-results' : `codex-grid${state.cardMode === 'protocol' ? ' is-protocol-mode' : ''}`}" id="library-results">
            ${docs.length ? (glossary ? STUDY.renderTermList(docs, true) : docs.map(codexCard).join('')) : emptyState('没有匹配的文档', '尝试调整筛选条件，或按 Ctrl+K 检索全库。')}
          </div>
        </div>
      </section>
    `;
  }

  function renderAtlas(params) {
    const tabs = [
      { id: '02_Epistemology', label: '源流专论', count: DATA.counts.epistemology },
      { id: '04_Comparative_Atlas', label: '四脉对照', count: DATA.counts.atlas },
      { id: '06_Source_Audit', label: '版本考辨', count: DATA.counts.audit },
      { id: '07_Methodology', label: '治学体例', count: DATA.counts.methodology },
      { id: 'all', label: '全库总目', count: DATA.counts.total }
    ];
    const requestedTab = params.get('tab') || state.atlasTab || '02_Epistemology';
    const activeTab = tabs.some(t => t.id === requestedTab) ? requestedTab : '02_Epistemology';
    state.atlasTab = activeTab;
    state.query = params.get('q') || '';
    state.tradition = params.get('tradition') || 'All';
    state.evidence = params.get('evidence') || 'All';
    state.sort = params.get('sort') || 'default';
    state.onlyPdf = false;

    const kind = activeTab === 'all' ? '' : activeTab;
    const docs = filterDocs(kind, state.query, state.tradition, state.evidence, state.sort);
    const meta = activeTab === 'all'
      ? { en: 'COMPLETE ARCHIVE INDEX', title: '专题图谱与全库总目', desc: `收源流专论、四脉对照、版本考辨与治学体例，凡 ${DATA.counts.total} 篇。` }
      : categories[activeTab];

    return `
      <header class="page-banner">
        <div class="container page-banner-inner">
          <div>
            <span class="section-eyebrow">${esc(meta.en)}</span>
            <h1 class="page-banner-title">${esc(activeTab === 'all' ? '专题图谱与全库索引' : meta.title)}</h1>
            <p class="section-desc">${esc(meta.desc)}</p>
          </div>
          <button type="button" class="btn-outline" id="export-notes">导出 JSON 索引</button>
        </div>
      </header>

      <section class="section-compact">
        <div class="container">
          <div class="sub-tabs" role="tablist" aria-label="专题分类">
            ${tabs.map(t => `
              <a href="#/atlas?tab=${encodeURIComponent(t.id)}" class="sub-tab ${t.id === activeTab ? 'is-active' : ''}" role="tab" aria-selected="${t.id === activeTab}">
                ${esc(t.label)} <span>${t.count}</span>
              </a>`).join('')}
          </div>

          ${renderFilterBar(docs.length, '检索专题、图谱参数或关键词…')}

          <div class="codex-grid${state.cardMode === 'protocol' ? ' is-protocol-mode' : ''}" id="library-results">
            ${docs.length ? docs.map(codexCard).join('') : emptyState('没有匹配内容', '尝试切换分类或清空筛选词。')}
          </div>
        </div>
      </section>
    `;
  }

  /* =========================================
     VIEW 4: 24-WEEK CURRICULUM (#/curriculum)
     ========================================= */
  function getStages() {
    return DATA.documents
      .filter(d => d.kind === '05_Curriculum' && d.week_start)
      .sort((a, b) => a.week_start - b.week_start);
  }

  function parseWeeks(stage) {
    const lines = stage.body.split(/\r?\n/);
    const weeks = [];
    let current = null;
    for (const line of lines) {
      const match = line.match(/^(#{2,4})\s*第\s*(\d+)(?:[–—-](\d+))?\s*周\s*[｜|：:]?\s*(.*)$/);
      if (match) {
        if (current) weeks.push(current);
        current = {
          level: match[1].length,
          number: Number(match[2]),
          title: match[4].replace(/[*_]/g, '').replace(/^[：:|]\s*/, '').trim() || `第 ${match[2]} 周`,
          lines: []
        };
      } else if (current) {
        const heading = line.match(/^(#{1,6})\s+/);
        if (heading && heading[1].length <= current.level) {
          weeks.push(current);
          current = null;
        } else {
          current.lines.push(line);
        }
      }
    }
    if (current) weeks.push(current);
    return weeks;
  }

  function doneNext() {
    for (let i = 1; i <= 24; i++) if (!state.completed.has(i)) return i;
    return 24;
  }

  function progressRingSvg(done, pct) {
    const radius = 58;
    const circumference = 2 * Math.PI * radius;
    const dash = (pct / 100) * circumference;
    const ticks = Array.from({ length: 24 }, (_, idx) => {
      const angle = idx * 15;
      const doneTick = state.completed.has(idx + 1);
      return `<line x1="78" y1="7" x2="78" y2="${doneTick ? 13 : 11}" transform="rotate(${angle} 78 78)" stroke="${doneTick ? 'var(--gold-bright)' : 'var(--rule-strong)'}" stroke-width="${doneTick ? 1.4 : 0.9}" />`;
    }).join('');
    return `<svg class="progress-ring" viewBox="0 0 156 156" role="img" aria-label="已完成 ${done} 周，共 24 周">
      ${ticks}
      <circle cx="78" cy="78" r="${radius}" fill="none" stroke="var(--rule)" stroke-width="1.5" />
      <circle cx="78" cy="78" r="${radius}" fill="none" stroke="var(--gold)" stroke-width="2.6" stroke-dasharray="${dash.toFixed(1)} ${circumference.toFixed(1)}" transform="rotate(-90 78 78)" />
      <text x="78" y="76" text-anchor="middle" dominant-baseline="central" class="progress-ring-pct">${pct}%</text>
      <text x="78" y="102" text-anchor="middle" class="progress-ring-sub">${done} / 24 WEEKS</text>
    </svg>`;
  }

  function renderCurriculum() {
    const guide = DATA.curriculumGuide;
    const stages = guide?.stages || [];
    if (!stages.length) {
      return `<section class="section-compact"><div class="container">${emptyState('课纲尚未生成', '请先运行 npm run build。')}</div></section>`;
    }
    const done = state.completed.size;
    const pct = Math.round((done / 24) * 100);
    const stageIdx = Math.min(state.activePhase, stages.length - 1);
    const stage = stages[stageIdx];
    const stageWeeks = (guide.weeks || []).filter(w => w.stageIdx === stageIdx);
    const nextOpen = Math.min(doneNext(), 24);
    const docLookup = new Map(DATA.documents.map(d => [d.id, d]));
    const pdfLookup = new Map(DATA.pdfSources.map(s => [s.id, s]));

    return `
      <header class="page-banner">
        <div class="container page-banner-inner">
          <div>
            <span class="section-eyebrow">24-Week Guided Study</span>
            <h1 class="page-banner-title">24 周研习细纲</h1>
            <p class="section-desc">每周围绕一个问题选读原典、动手练习，再按清单自查。周进度单独保存在本机。</p>
          </div>
          <a href="#/practice" class="btn-outline">进题库与排算台 →</a>
        </div>
      </header>

      <section class="section-compact">
        <div class="container">
          <div class="phase-tabs" role="tablist" aria-label="研习阶段">
            ${stages.map((item, index) => `
              <button type="button" class="phase-tab ${index === stageIdx ? 'is-active' : ''}" data-phase="${index}" role="tab" aria-selected="${index === stageIdx}">
                <span class="phase-tab-title">${esc(item.title)}</span>
                <span class="phase-tab-span">${esc(item.span)}</span>
              </button>`).join('')}
          </div>

          <div class="stage-goal-bar">
            <strong>${esc(stage.num)} · ${esc(stage.title)}（${esc(stage.span)}）</strong>
            <p>${esc(stage.goal)}</p>
          </div>

          <div class="curriculum-layout">
            <section class="week-list" aria-label="${esc(stage.title)}">
              ${stageWeeks.map(w => {
                const complete = state.completed.has(w.week);
                const checkedList = state.weekChecks[w.week] || [];
                const checkedCount = (w.checklist || []).filter((_, i) => checkedList.includes(i)).length;
                const totalChecks = (w.checklist || []).length;
                const isOpen = w.week === nextOpen || (stageWeeks.every(item => item.week !== nextOpen) && w.week === stageWeeks[0].week);
                return `<details class="week-card" data-week-num="${w.week}" ${isOpen ? 'open' : ''}>
                  <summary>
                    <span class="week-number">第 ${String(w.week).padStart(2, '0')} 周</span>
                    <span class="week-title">${esc(w.title)}</span>
                    <span class="week-status ${complete ? 'is-done' : ''}">${complete ? '✓ 已过关' : `自查 ${checkedCount}/${totalChecks}`}</span>
                    ${ICON_CHEVRON}
                  </summary>
                  <div class="week-content">
                    <div class="week-block">
                      <span class="protocol-label">本周要点与任务</span>
                      <ul class="week-core-list">
                        ${(w.core || []).map(item => `<li>${esc(item)}</li>`).join('')}
                      </ul>
                    </div>

                    ${w.readings?.length ? `<div class="week-block">
                      <span class="protocol-label">选读章节与${online ? "版本出处" : "原典书影"}</span>
                      <div class="week-reading-grid">
                        ${w.readings.map(r => {
                          const d = docLookup.get(r.docId);
                          const pdf = r.pdfId ? pdfLookup.get(r.pdfId) : null;
                          return `<div class="week-reading-item">
                            <div>
                              <a href="${docHref(r.docId)}" class="week-reading-title">${esc(d?.title || r.docId)} →</a>
                              <p>${esc(r.note)}</p>
                            </div>
                            ${pdf ? `<a href="${pdf.href}" target="_blank" rel="noopener noreferrer" class="pdf-plaque">${online ? "查出处" : "翻书影"} ↗</a>` : ''}
                          </div>`;
                        }).join('')}
                      </div>
                    </div>` : ''}

                    ${w.lessons?.length ? `<div class="week-block">
                      <span class="protocol-label">本周课程与练习</span>
                      ${STUDY?.renderWeekLinks(w.lessons) || ''}
                      <div class="week-drill-links">
                        ${w.drills.map(dr => `<a href="${dr.href}" class="btn-outline">${esc(dr.label)}</a>`).join('')}
                      </div>
                    </div>` : ''}

                    ${w.checklist?.length ? `<div class="week-block">
                      <span class="protocol-label">本周自查 · 全部勾选后记为完成</span>
                      <div class="week-checklist">
                        ${w.checklist.map((item, idx) => {
                          const isChecked = checkedList.includes(idx);
                          return `<label class="week-check-item${isChecked ? ' is-checked' : ''}">
                            <input type="checkbox" data-week-check="${w.week}" data-check-idx="${idx}" ${isChecked ? 'checked' : ''} />
                            <span>${esc(item)}</span>
                          </label>`;
                        }).join('')}
                      </div>
                    </div>` : ''}

                    <div class="week-actions">
                      <button type="button" class="${complete ? 'btn-outline' : 'btn-primary btn-sm'}" data-complete-week="${w.week}">
                        ${complete ? '取消本周过关标记' : '直接标记本周过关'}
                      </button>
                    </div>
                  </div>
                </details>`;
              }).join('')}
            </section>

            <aside class="progress-panel">
              <div class="progress-head">
                <h3>研习星环</h3>
                <span>${done} / 24 周</span>
              </div>
              ${progressRingSvg(done, pct)}
              <p class="progress-caption">${done === 24 ? '二十四周已全数读完' : `当前读至：第 ${nextOpen} 周`}</p>
              <div class="phase-note">
                <strong>${esc(stage.num)} · ${esc(stage.span)}</strong>
                ${esc(stage.goal)}
              </div>
              <div class="progress-actions">
                <a class="btn-primary btn-sm" href="${docHref(stage.id)}">查看阶段原始讲义</a>
                <button type="button" class="btn-outline" id="reset-progress">清空本机进度</button>
              </div>
            </aside>
          </div>
        </div>
      </section>
    `;
  }

  /* =========================================
     VIEW 5: READER (#/doc/:id)
     ========================================= */
  function renderProtocolPanel(doc, chars, mode) {
    const p = doc.protocol;
    if (!p) return '';
    return `
      <section class="protocol-card" aria-label="要诀提要">
        <div class="protocol-card-head">
          <div>
            <span class="section-eyebrow">Summary · 要诀提要</span>
            <p class="protocol-hook">${esc(p.hook)}</p>
          </div>
          <div class="mode-switch" role="group" aria-label="阅读切换">
            <button type="button" class="mode-switch-btn ${mode === 'protocol' ? 'is-active' : ''}" data-reader-mode="protocol" aria-pressed="${mode === 'protocol'}">先看提要</button>
            <button type="button" class="mode-switch-btn ${mode === 'full' ? 'is-active' : ''}" data-reader-mode="full" aria-pressed="${mode === 'full'}">读全文</button>
          </div>
        </div>

        ${p.gate ? `<div class="protocol-gate">
          <span class="protocol-label">入手条件</span>
          <p>${esc(p.gate)}</p>
        </div>` : ''}

        ${p.steps?.length ? `<div class="protocol-block">
          <span class="protocol-label">推演步骤</span>
          <ol class="protocol-steps">
            ${p.steps.map((step, i) => `<li>
              <span class="protocol-step-num">${String(i + 1).padStart(2, '0')}</span>
              <p>${esc(step)}</p>
            </li>`).join('')}
          </ol>
        </div>` : ''}

        ${p.params?.length ? `<div class="protocol-block">
          <span class="protocol-label">常用参量</span>
          <div class="protocol-params">
            ${p.params.map(item => `<div class="protocol-param-chip">${typeset(esc(item))}</div>`).join('')}
          </div>
        </div>` : ''}

        ${p.redline ? `<div class="protocol-redline">
          <span class="protocol-label">忌讳与辨伪</span>
          <p>${esc(p.redline)}</p>
        </div>` : ''}
      </section>

      <div class="protocol-expand-bar${mode === 'full' ? ' is-hidden' : ''}" id="protocol-expand-bar">
        <span>欲看源流考辨与全文细论，可展读下篇。</span>
        <button type="button" class="btn-outline" id="expand-full-article">展读全文 ↓（${formatWordCount(chars)}）</button>
      </div>
    `;
  }

  function renderReader(id, params) {
    const doc = DATA.documents.find(item => item.id === id);
    if (!doc) return renderNotFound();
    const index = DATA.documents.indexOf(doc);
    const prev = DATA.documents[index - 1];
    const next = DATA.documents[index + 1];
    const links = (doc.cross_links || []).map(linkId => DATA.documents.find(item => item.id === linkId)).filter(Boolean);
    const toc = [...doc.body.matchAll(/^(#{2,3})\s+(.+)$/gm)].map(match => ({
      level: match[1].length,
      text: match[2].replace(/[*_`]/g, ''),
      id: slug(match[2])
    }));
    const pairedPdfs = findPairedPdfs(doc.id);
    const cat = categories[doc.kind];
    const backHref = doc.kind === '01_Corpus_Notes' ? '#/books' : doc.kind === '03_Lexicon' ? '#/library?kind=03_Lexicon' : `#/atlas?tab=${encodeURIComponent(doc.kind)}`;
    const chars = wordCount(doc);
    const hasGuide = Boolean(STUDY?.bookGuide(id));
    const showGuide = hasGuide && params.get('view') !== 'notes';
    const readerTitle = showGuide ? STUDY.bookTitle(id) : doc.title;
    const readerSubtitle = readerTitle === doc.title ? doc.title_en : doc.title;
    const effectiveMode = doc.protocol && !hasGuide ? state.readerMode : 'full';
    const pdfBanner = pairedPdfs.length ? `<div class="reader-pdf-banner">
      ${pairedPdfs.map(pdf => `<div class="reader-pdf-row">
        <span><strong>${online ? "参读版本" : "架上藏有原件"}</strong> · ${esc(pdf.title_zh)}${pdf.pages ? `（${pdf.pages} 页）` : ''}</span>
        <a href="${pdf.href}" target="_blank" rel="noopener noreferrer" class="btn-primary btn-sm">${online ? "查阅出处" : "翻开书影"} ↗</a>
      </div>`).join('')}
    </div>` : '';

    return `
      <section class="reader-section${showGuide ? ' book-folio' : (hasGuide || doc.kind==='03_Lexicon' ? ' notes-folio' : '')}" data-lineage="${esc(doc.tradition)}">
        <div class="container">
          <nav class="reader-breadcrumb" aria-label="面包屑导航">
            <a href="#/">星魔知识库</a>
            <span>›</span>
            <a href="${backHref}">${esc(cat?.title || doc.kind)}</a>
            <span>›</span>
            <span style="color: var(--ink-primary);">${esc(readerTitle)}</span>
          </nav>

          <div class="reader-grid">
            <article>
              <header class="reader-header">
                ${showGuide ? plate(doc.tradition) : ''}
                <span class="section-eyebrow">${showGuide ? `典籍精读 · ${esc(traditionName(doc.tradition))}` : `${esc(cat?.en || doc.kind)} · ${esc(doc.id)}`}</span>
                <h1>${esc(readerTitle)}</h1>
                ${(showGuide ? doc.title_en : readerSubtitle) ? `<div class="reader-en">${esc(showGuide ? doc.title_en : readerSubtitle)}</div>` : ''}
                <div class="reader-meta-bar">
                  <span class="tier-plaque ${tierPlaqueClass(doc.evidence)}">${esc(tierLabel(doc.evidence))}</span>
                  ${showGuide ? `<span>书中术语 ${STUDY.bookGuide(id).terms.length} 则</span>` : `<span class="trad-color-${esc(doc.tradition)}">${esc(traditionName(doc.tradition))}</span>`}
                  <span>${showGuide ? '书志 ' : ''}${formatWordCount(chars)}</span>
                  ${doc.week_start ? `<span>第 ${doc.week_start}–${doc.week_end} 周</span>` : ''}
                  ${showGuide ? '' : (doc.tags || []).slice(0, 4).map(tag => `<span># ${esc(tag)}</span>`).join('')}
                </div>

                ${showGuide ? '' : pdfBanner}
              </header>

              ${showGuide ? `${STUDY.renderBook(doc)}${pdfBanner}` : `
                ${hasGuide ? `<a class="btn-outline reader-to-guide" href="${docHref(id)}">← 返回精读导览</a>` : ''}
                ${renderProtocolPanel(doc, chars, effectiveMode)}

                <div class="article${effectiveMode === 'protocol' ? ' is-collapsed' : ''}" id="reader-full-article">${renderMarkdown(doc.body, doc.path, { stripLeadingH1: true })}</div>
              `}

              <nav class="reader-nav" aria-label="上一篇与下一篇">
                ${prev ? `<a class="reader-nav-link" href="${docHref(prev.id)}"><span class="reader-nav-label">← 上一篇</span><span class="reader-nav-title">${esc(prev.title)}</span></a>` : '<span></span>'}
                ${next ? `<a class="reader-nav-link is-next" href="${docHref(next.id)}"><span class="reader-nav-label">下一篇 →</span><span class="reader-nav-title">${esc(next.title)}</span></a>` : '<span></span>'}
              </nav>
            </article>

            <aside class="reader-aside">
              ${showGuide ? `${STUDY.bookContents(id)}<div class="aside-box"><h3>相关日课</h3>
                ${STUDY.renderWeekLinks(DATA.studyPlan.lessons.concat(DATA.studyPlan.electives).filter(l => l.book === doc.id).map(l => l.id))}
              </div>` : ''}
              <div class="aside-box">
                <h3>书志小记</h3>
                <div class="aside-row"><span>站内编号</span><strong>${esc(doc.id)}</strong></div>
                <div class="aside-row"><span>所属传统</span><strong class="trad-color-${esc(doc.tradition)}">${esc(traditionName(doc.tradition))}</strong></div>
                <div class="aside-row"><span>证据层级</span><strong>${esc(doc.evidence)}</strong></div>
                <div class="aside-row"><span>篇幅</span><strong>${formatWordCount(chars)}</strong></div>
                ${pairedPdfs.length ? `<div class="aside-row"><span>${online ? "参读版本" : "本地 PDF"}</span><strong>${pairedPdfs.length} ${online ? "种" : "份已入库"}</strong></div>` : ''}
                ${doc.source ? `<div class="aside-row"><span>核心来源</span><strong>${esc(doc.source)}</strong></div>` : ''}
                ${doc.url ? `<div class="aside-row"><span>馆藏出处</span><strong><a href="${esc(doc.url)}" target="_blank" rel="noopener noreferrer" style="color:var(--gold-bright);text-decoration:underline;text-underline-offset:3px">外部访问 ↗</a></strong></div>` : ''}
              </div>

              ${!showGuide && toc.length ? `<div class="aside-box">
                <h3>章节目录</h3>
                ${toc.slice(0, 16).map(item => `<a class="cross-link aside-toc-link" href="#${item.id}" data-toc-target="${item.id}" style="padding-left:${item.level === 3 ? 12 : 0}px">${esc(item.text)}</a>`).join('')}
              </div>` : ''}

              <div class="aside-box">
                <h3>参读 · ${links.length}</h3>
                ${links.length
                  ? links.map(link => `<a class="cross-link" href="${docHref(link.id)}">${esc(link.title)}</a>`).join('')
                  : '<p style="font-size:12.5px;color:var(--ink-muted)">暂无参读篇目。</p>'}
              </div>

              <a class="btn-outline" href="${backHref}" style="width:100%">返回「${esc(cat?.title || '书目')}」</a>
            </aside>
          </div>
        </div>
      </section>
    `;
  }

  function renderNotFound() {
    return `<section class="section-compact"><div class="container">
      <div class="empty-state">
        <h3>未找到该典籍页面</h3>
        <p>链接可能已变更，或文档尚未纳入索引。</p>
        <div style="margin-top:24px"><a class="btn-primary btn-sm" href="#/">返回圣殿总览</a></div>
      </div>
    </div></section>`;
  }

  /* =========================================
     MARKDOWN RENDERING + RELATIVE .md LINK RESOLUTION
     ========================================= */
  function slug(text) {
    return String(text).toLowerCase().trim().replace(/[^\p{Letter}\p{Number}]+/gu, '-').replace(/^-|-$/g, '');
  }

  function resolveDocLink(rawHref, basePath = '') {
    if (/^https?:\/\//i.test(rawHref) || rawHref.startsWith('#/')) return rawHref;
    const clean = rawHref.split('#')[0].trim();
    if (!clean.endsWith('.md')) return null;
    const baseParts = basePath ? basePath.split('/').slice(0, -1) : [];
    for (const seg of decodeURIComponent(clean).split('/')) {
      if (!seg || seg === '.') continue;
      if (seg === '..') baseParts.pop();
      else baseParts.push(seg);
    }
    const targetPath = baseParts.join('/');
    const doc = DATA.documents.find(d => d.path === targetPath)
      || DATA.documents.find(d => d.path.endsWith('/' + clean.split('/').pop()));
    return doc ? docHref(doc.id) : null;
  }

  function inlineMarkdown(text, basePath = '') {
    const escaped = esc(text);
    // Keep link destinations intact. The reference tables contain plain-text symbols.
    return (escaped.includes('](') ? escaped : typeset(escaped))
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
        const resolved = resolveDocLink(url, basePath);
        if (!resolved) return label;
        const external = /^https?:\/\//i.test(resolved);
        return `<a href="${esc(resolved)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`;
      })
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  function renderMarkdown(markdown, basePath = '', options = {}) {
    const lines = markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '').split(/\r?\n/);
    const out = [];
    let i = 0;
    let skippedLeadingH1 = false;
    while (i < lines.length) {
      const line = lines[i];
      if (!line.trim()) { i++; continue; }
      if (line.startsWith('```')) {
        const code = [];
        i++;
        while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]);
        i++;
        out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`);
        continue;
      }
      const heading = line.match(/^(#{1,6})\s+(.*)$/);
      if (heading) {
        const level = heading[1].length;
        if (options.stripLeadingH1 && level === 1 && !skippedLeadingH1 && out.length === 0) {
          skippedLeadingH1 = true;
          i++;
          continue;
        }
        const id = slug(heading[2]);
        out.push(`<h${level} id="${id}">${inlineMarkdown(heading[2], basePath)}<a class="anchor" href="#${id}" aria-label="锚点">#</a></h${level}>`);
        i++;
        continue;
      }
      if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
        out.push('<hr>');
        i++;
        continue;
      }
      if (/^\s*>\s?/.test(line)) {
        const quote = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) quote.push(lines[i++].replace(/^\s*>\s?/, ''));
        out.push(`<blockquote>${inlineMarkdown(quote.join(' '), basePath)}</blockquote>`);
        continue;
      }
      if (/^\s*\|.*\|\s*$/.test(line)) {
        const rows = [];
        while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) rows.push(lines[i++]);
        const cells = row => row.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
        const headers = cells(rows.shift() || '');
        if (rows.length && rows[0].replace(/\|/g, '').trim().split('').every(c => c === '-' || c === ':' || /\s/.test(c))) rows.shift();
        out.push('<div class="table-wrap"><table><thead><tr>' + headers.map(h => `<th>${inlineMarkdown(h, basePath)}</th>`).join('') + '</tr></thead><tbody>');
        for (const row of rows) out.push('<tr>' + cells(row).map(c => `<td>${inlineMarkdown(c, basePath)}</td>`).join('') + '</tr>');
        out.push('</tbody></table></div>');
        continue;
      }
      if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
        const ordered = /^\s*\d+\./.test(line);
        const items = [];
        while (i < lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*([-*+]|\d+\.)\s+/, ''));
        const tag = ordered ? 'ol' : 'ul';
        out.push(`<${tag}>` + items.map(item => `<li>${inlineMarkdown(item, basePath)}</li>`).join('') + `</${tag}>`);
        continue;
      }
      const paragraph = [line];
      i++;
      while (i < lines.length && lines[i].trim() && !/^(#{1,6})\s|^\s*([-*+]|\d+\.)\s+|^\s*([-*_])(?:\s*\1){2,}\s*$|^\s*>|^\s*```|^\s*\|/.test(lines[i])) {
        paragraph.push(lines[i++]);
      }
      out.push(`<p>${inlineMarkdown(paragraph.join(' '), basePath)}</p>`);
    }
    return out.join('\n');
  }

  /* =========================================
     HOME ANIMATIONS: CELESTIAL CANVAS & SCROLL MOTIFS
     ========================================= */
  function initHomeAtmosphere() {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Scroll-driven rotating tradition motifs
    const tradSection = $('#traditions');
    const motifs = $$('.trad-motif');
    if (!reducedMotion && tradSection && motifs.length) {
      let ticking = false;
      const updateMotifs = () => {
        const rect = tradSection.getBoundingClientRect();
        const vh = window.innerHeight || 900;
        const progress = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));
        motifs.forEach(motif => {
          const deg = parseFloat(motif.getAttribute('data-rot-speed') || '45');
          motif.style.transform = `rotate(${(progress * deg).toFixed(2)}deg)`;
        });
        ticking = false;
      };
      const onScroll = () => {
        if (!ticking) {
          requestAnimationFrame(updateMotifs);
          ticking = true;
        }
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      updateMotifs();
      state.cleanupFns.push(() => window.removeEventListener('scroll', onScroll));
    }

    // 2. Ambient Celestial Astrolabe Canvas
    const canvas = $('#celestialCanvas');
    if (!canvas) return;
    try {
      const ctx = canvas.getContext('2d');
      let w = 0, h = 0, dpr = 1;
      let stars = [];
      let animId = null;
      let pointerX = 0, pointerY = 0;
      let active = true;

      const initStars = () => {
        const count = w < 760 ? 36 : 72;
        stars = Array.from({ length: count }, (_, i) => ({
          x: (((i * 137.508) % 100) / 100) * w,
          y: (((i * 73.13) % 100) / 100) * h,
          r: 0.6 + (i % 3) * 0.45,
          alpha: 0.18 + (i % 5) * 0.11,
          speed: 0.004 + (i % 4) * 0.002,
          phase: i * 0.7
        }));
      };

      const resize = () => {
        if (!canvas.parentElement) return;
        const rect = canvas.parentElement.getBoundingClientRect();
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = rect.width;
        h = rect.height;
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        initStars();
      };

      const draw = t => {
        if (!active) return;
        ctx.clearRect(0, 0, w, h);
        const isLight = document.documentElement.getAttribute('data-theme') === 'light';
        const goldRgb = isLight ? '156, 134, 79' : '200, 176, 122';

        const cx = w * 0.72 + pointerX * 10;
        const cy = h * 0.48 + pointerY * 8;
        ctx.strokeStyle = `rgba(${goldRgb}, ${isLight ? 0.12 : 0.09})`;
        ctx.lineWidth = 0.8;
        [240, 340, 460].forEach((radius, idx) => {
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.stroke();
          if (idx === 1) {
            const angle = t * 0.00008 + idx;
            const px = cx + Math.cos(angle) * radius;
            const py = cy + Math.sin(angle) * radius;
            ctx.fillStyle = `rgba(${goldRgb}, ${isLight ? 0.42 : 0.55})`;
            ctx.beginPath();
            ctx.arc(px, py, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        });

        stars.forEach(s => {
          const twinkle = 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
          ctx.fillStyle = `rgba(${goldRgb}, ${(s.alpha * twinkle * (isLight ? 0.65 : 1)).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        });

        if (!reducedMotion && !document.hidden) {
          animId = requestAnimationFrame(draw);
        }
      };

      resize();
      draw(0);

      let ro = null;
      if ('ResizeObserver' in window && canvas.parentElement) {
        ro = new ResizeObserver(() => {
          resize();
          if (reducedMotion) draw(0);
        });
        ro.observe(canvas.parentElement);
      }

      const onPointer = e => {
        pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
        pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
      };
      window.addEventListener('pointermove', onPointer, { passive: true });

      state.cleanupFns.push(() => {
        active = false;
        if (animId) cancelAnimationFrame(animId);
        ro?.disconnect();
        window.removeEventListener('pointermove', onPointer);
      });
    } catch {}
  }

  function observeReveals(root = $('#view')) {
    const targets = $$('.reveal', root);
    if (!targets.length) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) {
      targets.forEach(el => el.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.04, rootMargin: '220px 0px' });
    targets.forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 1.15) el.classList.add('is-visible');
      else observer.observe(el);
    });
    const safetyTimer = setTimeout(() => {
      targets.forEach(el => el.classList.add('is-visible'));
      observer.disconnect();
    }, 550);
    state.cleanupFns.push(() => {
      clearTimeout(safetyTimer);
      observer.disconnect();
    });
  }

  /* =========================================
     ROUTING & VIEW EVENTS
     ========================================= */
  function setActiveNav(key) {
    $$('[data-nav]').forEach(el => {
      const active = el.dataset.nav === key;
      el.classList.toggle('is-active', active);
      if (active) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    });
  }

  function updateReadingProgress() {
    const bar = $('#readingProgress');
    if (!bar) return;
    if (!state.route.startsWith('/doc/')) {
      bar.style.width = '0%';
      return;
    }
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.min(100, Math.max(0, (window.scrollY / max) * 100));
    bar.style.width = `${pct.toFixed(1)}%`;
  }

  function render() {
    runCleanups();
    const { pathname, params } = parseHash();
    state.route = pathname;
    $('#mobileDrawer')?.classList.remove('is-open');
    $('#mobileMenuBtn')?.setAttribute('aria-expanded', 'false');
    $('#toast')?.classList.remove('is-visible');

    let html = '';
    let title = '总览';
    let nav = 'home';

    if (pathname === '/' || pathname === '') {
      html = renderHome();
      title = '总览';
      nav = 'home';
    } else if (pathname === '/books' || pathname === '/sources') {
      html = renderBooks(params);
      title = '典籍书目';
      nav = 'books';
    } else if (pathname === '/curriculum') {
      html = renderCurriculum();
      title = '24 周研习';
      nav = 'study';
    } else if (pathname === '/study') {
      html = STUDY ? STUDY.renderDaily(params) : renderNotFound();
      title = '每日学习';
      nav = 'study';
    } else if (pathname === '/practice') {
      html = window.StarmagicPractice ? window.StarmagicPractice.renderPractice(params) : renderNotFound();
      title = '题库演练';
      nav = 'practice';
    } else if (pathname === '/cosmos') {
      html = window.StarmagicCosmos ? window.StarmagicCosmos.renderCosmos(params) : renderNotFound();
      title = '天体新典';
      nav = 'cosmos';
    } else if (pathname === '/atlas') {
      html = renderAtlas(params);
      title = '专题图谱';
      nav = 'atlas';
    } else if (pathname === '/library') {
      const kind = params.get('kind');
      if (kind === '01_Corpus_Notes') {
        html = renderBooks(params);
        title = '典籍书目';
        nav = 'books';
      } else if (kind === '03_Lexicon') {
        html = renderLibrary(kind, params);
        title = '术语表';
        nav = 'lexicon';
      } else if (kind && categories[kind]) {
        const nextParams = new URLSearchParams(params);
        nextParams.set('tab', kind);
        html = renderAtlas(nextParams);
        title = categories[kind].title;
        nav = 'atlas';
      } else {
        const nextParams = new URLSearchParams(params);
        nextParams.set('tab', 'all');
        html = renderAtlas(nextParams);
        title = '全库总览';
        nav = 'atlas';
      }
    } else if (pathname.startsWith('/doc/')) {
      const id = decodeURIComponent(pathname.slice(5));
      const doc = DATA.documents.find(item => item.id === id);
      html = renderReader(id, params);
      title = doc?.title || '阅读';
      nav = doc?.kind === '01_Corpus_Notes' ? 'books'
        : doc?.kind === '03_Lexicon' ? 'lexicon'
        : doc?.kind === '05_Curriculum' ? 'study'
        : 'atlas';
    } else {
      html = renderNotFound();
      title = '未找到';
      nav = '';
    }

    $('#view').innerHTML = html;
    setActiveNav(nav);
    document.title = pathname === '/' || pathname === ''
      ? '星魔知识库 · STARMAGIC ARCHIVE'
      : `${title} · 星魔知识库`;

    bindViewEvents(pathname, params);
    observeReveals($('#view'));
    if (pathname === '/' || pathname === '') initHomeAtmosphere();

    window.scrollTo({ top: 0, behavior: 'instant' });
    const chapter = params.get('chapter');
    if (pathname.startsWith('/doc/') && chapter) {
      document.getElementById(slug(chapter))?.scrollIntoView({ behavior: 'instant', block: 'start' });
    }
    const point = params.get('point');
    const item = point && Array.from(document.querySelectorAll('[data-point]')).find(node => node.dataset.point === point);
    if (item) {
      item.closest('details').open = true;
      item.querySelector('details').open = true;
    }
    const skill = pathname.startsWith('/doc/') && params.get('skill');
    const lessonHeading = skill && document.getElementById('skill-' + skill);
    const continuation = item || lessonHeading || (pathname === '/study' && params.has('day') ? $('#study-lesson-title')
      : pathname === '/practice' && params.has('case') ? $('.case-header')
      : pathname === '/practice' && params.has('study') ? $('#study-practice-title')
      : pathname === '/practice' && params.get('mistakes') === '1' ? $('#exam-mistakes-heading')
        : pathname === '/practice' && params.get('tab') === 'mistakes' ? $('#topic-exercise-title') || $('#mistake-book-title') : null);
    continuation?.focus({ preventScroll: true });
    const continuationTop = continuation?.closest('.study-lesson-head') || continuation;
    continuationTop?.scrollIntoView({ behavior: 'instant', block: 'start' });
    updateReadingProgress();
  }

  function bindViewEvents(pathname, params) {
    if (pathname === '/study' || pathname.startsWith('/doc/')) STUDY?.bindDrafts(state.cleanupFns);
    if (pathname === '/study') {
      STUDY?.bindDaily(state.cleanupFns);
      return;
    }
    if (pathname === '/practice') {
      window.StarmagicPractice?.bindPracticeEvents(state.cleanupFns);
      return;
    }
    if (pathname === '/cosmos') {
      window.StarmagicCosmos?.bindCosmosEvents(state.cleanupFns);
      return;
    }

    const filterKind = pathname === '/books' || pathname === '/sources' || params.get('kind') === '01_Corpus_Notes'
      ? '01_Corpus_Notes'
      : pathname === '/library' && params.get('kind')
        ? params.get('kind')
        : state.atlasTab === 'all' ? '' : state.atlasTab;

    const updateList = () => {
      const docs = filterDocs(filterKind, state.query, state.tradition, state.evidence, state.sort, state.onlyPdf);
      const glossary = filterKind === '03_Lexicon' && Boolean(STUDY);
      const grid = $('#library-results');
      const count = $('#library-count');
      if (grid) {
        grid.classList.toggle('is-protocol-mode', !glossary && state.cardMode === 'protocol');
        grid.innerHTML = docs.length ? (glossary ? STUDY.renderTermList(docs, true) : docs.map(codexCard).join('')) : emptyState('没有匹配的文档', '尝试调整筛选条件，或按 Ctrl+K 检索全库。');
        observeReveals(grid);
      }
      if (count) count.textContent = `${docs.length} ${glossary ? '条' : '篇'}`;
    };

    const pdfToggle = $('#pdf-only-toggle');
    if (pdfToggle) {
      pdfToggle.addEventListener('click', () => {
        state.onlyPdf = !state.onlyPdf;
        pdfToggle.classList.toggle('is-active', state.onlyPdf);
        pdfToggle.setAttribute('aria-pressed', String(state.onlyPdf));
        updateList();
      });
    }

    $$('[data-card-mode]').forEach(btn => btn.addEventListener('click', () => {
      const nextMode = btn.dataset.cardMode === 'protocol' ? 'protocol' : 'compact';
      if (state.cardMode === nextMode) return;
      state.cardMode = nextMode;
      $$('[data-card-mode]').forEach(b => {
        const active = b.dataset.cardMode === nextMode;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      updateList();
    }));

    const applyReaderMode = (nextMode) => {
      state.readerMode = nextMode === 'full' ? 'full' : 'protocol';
      try { localStorage.setItem('starmagic-reader-mode', state.readerMode); } catch {}
      const articleEl = $('#reader-full-article');
      const expandBar = $('#protocol-expand-bar');
      if (articleEl) articleEl.classList.toggle('is-collapsed', state.readerMode === 'protocol');
      if (expandBar) expandBar.classList.toggle('is-hidden', state.readerMode === 'full');
      $$('[data-reader-mode]').forEach(b => {
        const active = b.dataset.readerMode === state.readerMode;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      updateReadingProgress();
    };

    $$('[data-reader-mode]').forEach(btn => btn.addEventListener('click', () => {
      applyReaderMode(btn.dataset.readerMode);
    }));

    $('#expand-full-article')?.addEventListener('click', () => {
      applyReaderMode('full');
      const articleEl = $('#reader-full-article');
      if (articleEl) articleEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    $$('.aside-toc-link').forEach(link => link.addEventListener('click', (event) => {
      const targetId = link.dataset.tocTarget;
      if (!targetId) return;
      event.preventDefault();
      if (state.readerMode === 'protocol') applyReaderMode('full');
      const heading = document.getElementById(targetId);
      if (heading) heading.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));

    const search = $('#library-search');
    if (search) {
      let timer;
      state.cleanupFns.push(() => clearTimeout(timer));
      search.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          state.query = search.value;
          updateList();
        }, 100);
      });
    }

    $('#term-family-filter')?.addEventListener('change', event => {
      state.termFamily = event.target.value;
      $$('[data-family]').forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.family === state.termFamily)));
      updateList();
    });
    $$('[data-family]').forEach(btn => btn.addEventListener('click', () => {
      const select = $('#term-family-filter');
      select.value = btn.dataset.family;
      select.dispatchEvent(new Event('change'));
    }));
    $('.clear-terms')?.addEventListener('click', event => {
      if (location.hash !== event.currentTarget.getAttribute('href')) return;
      event.preventDefault();
      render();
    });
    ['tradition-filter', 'evidence-filter', 'sort-filter'].forEach((id, index) => {
      const el = $('#' + id);
      if (!el) return;
      el.addEventListener('change', () => {
        const key = ['tradition', 'evidence', 'sort'][index];
        state[key] = el.value;
        updateList();
      });
    });

    $$('[data-phase]').forEach(button => button.addEventListener('click', () => {
      state.activePhase = Number(button.dataset.phase);
      render();
    }));

    $$('[data-week-check]').forEach(checkbox => checkbox.addEventListener('change', () => {
      const y = window.scrollY;
      const week = Number(checkbox.dataset.weekCheck);
      const idx = Number(checkbox.dataset.checkIdx);
      const cur = new Set(state.weekChecks[week] || []);
      if (checkbox.checked) cur.add(idx);
      else cur.delete(idx);
      state.weekChecks[week] = [...cur];
      localStorage.setItem('starmagic-week-checks', JSON.stringify(state.weekChecks));
      const weekObj = (DATA.curriculumGuide?.weeks || []).find(w => w.week === week);
      if (weekObj && cur.size >= (weekObj.checklist?.length || 0) && cur.size > 0) {
        state.completed.add(week);
        localStorage.setItem('starmagic-progress', JSON.stringify([...state.completed]));
        toast(`第 ${week} 周自查全清，已记过关`);
      }
      render();
      const targetDetails = $(`details[data-week-num="${week}"]`);
      if (targetDetails) targetDetails.open = true;
      window.scrollTo({ top: y, behavior: 'instant' });
    }));

    $$('[data-complete-week]').forEach(button => button.addEventListener('click', () => {
      const y = window.scrollY;
      const week = Number(button.dataset.completeWeek);
      if (state.completed.has(week)) state.completed.delete(week);
      else state.completed.add(week);
      localStorage.setItem('starmagic-progress', JSON.stringify([...state.completed]));
      render();
      const targetDetails = $(`details[data-week-num="${week}"]`);
      if (targetDetails) targetDetails.open = true;
      window.scrollTo({ top: y, behavior: 'instant' });
      toast(state.completed.has(week) ? `第 ${week} 周已记过关` : `已取消第 ${week} 周过关标记`);
    }));

    $('#reset-progress')?.addEventListener('click', () => {
      if (confirm('确定清空本机保存的研习进度与自查勾选项吗？')) {
        state.completed.clear();
        state.weekChecks = {};
        localStorage.removeItem('starmagic-progress');
        localStorage.removeItem('starmagic-week-checks');
        render();
        toast('研习进度已清空');
      }
    });

    $('#export-notes')?.addEventListener('click', exportIndex);
  }

  function exportIndex() {
    const payload = DATA.documents.map(({ id, title, title_en, tradition, evidence, kind, tags, summary, path, source, url }) => ({
      id, title, title_en, tradition, evidence, kind, tags, summary, path, source, url
    }));
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'starmagic-index.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('已导出结构化索引');
  }

  /* =========================================
     COMMAND-K SEARCH MODAL
     ========================================= */
  function buildSearchIndex() {
    state.searchIndex = [
      ...DATA.documents.map(doc => ({
        id: doc.id,
        title: doc.title_en ? `${doc.title} (${doc.title_en.split(',')[0]})` : doc.title,
        subtitle: `${doc.id} · ${categories[doc.kind]?.title || doc.kind}`,
        preview: doc.protocol?.hook || doc.summary || doc.search,
        bodyText: `${protocolText(doc.protocol)} ${doc.search || doc.summary}`,
        text: `${doc.id} ${doc.title} ${doc.title_en} ${doc.summary} ${protocolText(doc.protocol)} ${(doc.tags || []).join(' ')} ${doc.search}`,
        href: docHref(doc.id),
        evidence: doc.evidence
      })),
      ...(STUDY?.extendedTerms || []).map(term => ({
        id: term.id,
        title: `${term.title} (${term.title_en})`,
        subtitle: '术语表 · 辨析与用例',
        preview: term.summary,
        bodyText: term.usage,
        text: [term.title, term.title_en, ...term.tags, term.summary, term.usage].join(' '),
        href: STUDY.glossaryHref(term.title),
        evidence: term.evidence
      })),
      ...DATA.pdfSources.map(source => ({
        id: source.id,
        title: source.title_zh,
        subtitle: `${online ? "版本出处" : "本地 PDF"} · ${source.pages ? source.pages + ' 页' : ''}`,
        preview: source.note,
        bodyText: source.note,
        text: `${source.title_zh} ${source.title} ${source.note}`,
        href: source.href,
        evidence: source.evidence,
        external: true
      }))
    ];
  }

  function openSearch() {
    const modal = $('#searchModal');
    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    $('#searchInput').value = '';
    state.searchSelection = 0;
    state.pdfSearchResults = [];
    state.searchRequest++;
    renderSearchResults('');
    setTimeout(() => $('#searchInput')?.focus(), 30);
  }

  function closeSearch() {
    $('#searchModal')?.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  function searchResults(query) {
    const q = query.trim().toLowerCase();
    if (!q) return state.searchIndex.slice(0, 8);
    const normalize = STUDY?.normalize || (s => s.toLowerCase());
    const terms = normalize(q).split(/\s+/).filter(Boolean);
    const documentResults = state.searchIndex.map(item => {
      const title = normalize(item.title);
      const lowerText = normalize(item.text);
      let score = 0;
      for (const term of terms) {
        if (title.includes(term)) score += 8;
        if (lowerText.includes(term)) score += 2;
      }
      return { ...item, score };
    }).filter(item => item.score > 0);
    const pdfResults = state.pdfSearchResults
      .filter(item => terms.every(term => `${item.title} ${item.subtitle} ${item.snippet}`.toLowerCase().includes(term)))
      .map(item => ({ ...item, score: 5, preview: item.snippet, bodyText: item.snippet, text: item.snippet }));
    return [...documentResults, ...pdfResults].sort((a, b) => b.score - a.score).slice(0, 20);
  }

  async function searchPdfBackend(query) {
    const q = query.trim();
    if (online || !q || location.protocol === 'file:') {
      state.pdfSearchResults = [];
      return;
    }
    const request = ++state.searchRequest;
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      if (!response.ok) throw new Error('search failed');
      const data = await response.json();
      if (request !== state.searchRequest) return;
      state.pdfSearchResults = data.results || [];
    } catch {
      if (request === state.searchRequest) state.pdfSearchResults = [];
    }
  }

  function snippet(preview, bodyText, query) {
    const q = query.trim().toLowerCase();
    const base = String(preview || bodyText || '');
    if (!q || base.toLowerCase().includes(q)) return base.length > 86 ? base.slice(0, 86) + '…' : base;
    const body = String(bodyText || base);
    const index = body.toLowerCase().indexOf(q);
    if (index === -1) return base.length > 86 ? base.slice(0, 86) + '…' : base;
    const start = Math.max(0, index - 24);
    return (start > 0 ? '…' : '') + body.slice(start, start + 86) + (body.length > start + 86 ? '…' : '');
  }

  function highlight(text, query) {
    const safe = esc(text);
    const q = query.trim();
    if (!q) return safe;
    const regex = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return safe.replace(regex, '<mark>$1</mark>');
  }

  function renderSearchResults(query) {
    const results = searchResults(query);
    state.searchSelection = Math.min(state.searchSelection, Math.max(0, results.length - 1));
    $('#searchResults').innerHTML = results.length
      ? results.map((item, index) => `
          <button type="button" class="search-item ${index === state.searchSelection ? 'is-selected' : ''}" data-result-index="${index}" data-href="${esc(item.href)}">
            <span class="search-item-main">
              <div class="search-item-title">${highlight(item.title, query)}</div>
              <div class="search-item-sub">${esc(item.subtitle)} — ${typeset(esc(snippet(item.preview, item.bodyText, query)))}</div>
            </span>
            <span class="search-item-tag">${esc(item.evidence)}</span>
          </button>`).join('')
      : `<div class="search-item"><div class="search-item-sub">未检索到匹配条目，请尝试输入「星象」「Tier-1」「Picatrix」或「行星时」。</div></div>`;
    $$('[data-result-index]').forEach(btn => btn.addEventListener('click', () => activateSearchResult(btn.dataset.href)));
  }

  function activateSearchResult(href) {
    closeSearch();
    if (href.startsWith('#')) navigate(href.slice(1));
    else window.open(href, '_blank', 'noopener,noreferrer');
  }

  /* =========================================
     THEME, TOAST & GLOBAL EVENTS
     ========================================= */
  let toastTimer;
  function toast(message) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  function applyTheme(theme) {
    const isLight = theme === 'light';
    document.documentElement.setAttribute('data-theme', isLight ? 'light' : 'dark');
    localStorage.setItem(THEME_KEY, isLight ? 'light' : 'dark');
    const sun = $('#themeIconSun');
    const moon = $('#themeIconMoon');
    if (sun) sun.style.display = isLight ? 'none' : 'block';
    if (moon) moon.style.display = isLight ? 'block' : 'none';
  }

  function bindGlobalEvents() {
    window.addEventListener('hashchange', render);
    window.addEventListener('scroll', updateReadingProgress, { passive: true });

    $('#themeToggleBtn')?.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
    });

    const mobileBtn = $('#mobileMenuBtn');
    const mobileDrawer = $('#mobileDrawer');
    mobileBtn?.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('is-open');
      mobileBtn.setAttribute('aria-expanded', String(open));
    });
    mobileDrawer?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      mobileDrawer.classList.remove('is-open');
      mobileBtn?.setAttribute('aria-expanded', 'false');
    }));

    $('#openSearchBtn')?.addEventListener('click', openSearch);
    $('#mobileSearchBtn')?.addEventListener('click', () => {
      mobileDrawer?.classList.remove('is-open');
      openSearch();
    });
    $('#closeSearchBtn')?.addEventListener('click', closeSearch);
    $('#searchModal')?.addEventListener('click', e => {
      if (e.target.id === 'searchModal') closeSearch();
    });

    $('#searchInput')?.addEventListener('input', event => {
      state.searchSelection = 0;
      renderSearchResults(event.target.value);
      clearTimeout(state.searchTimer);
      state.searchTimer = setTimeout(async () => {
        await searchPdfBackend(event.target.value);
        renderSearchResults(event.target.value);
      }, 180);
    });

    $('#searchInput')?.addEventListener('keydown', event => {
      const results = searchResults(event.target.value);
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        state.searchSelection = Math.min(state.searchSelection + 1, Math.max(0, results.length - 1));
        renderSearchResults(event.target.value);
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        state.searchSelection = Math.max(state.searchSelection - 1, 0);
        renderSearchResults(event.target.value);
      }
      if (event.key === 'Enter' && results[state.searchSelection]) {
        event.preventDefault();
        activateSearchResult(results[state.searchSelection].href);
      }
    });

    window.addEventListener('keydown', event => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if ($('#searchModal').classList.contains('is-open')) closeSearch();
        else openSearch();
      } else if (event.key === 'Escape') {
        closeSearch();
        mobileDrawer?.classList.remove('is-open');
      }
    });

    document.addEventListener('click', event => {
      const anchor = event.target.closest('a[href^="#"]');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (/^#[\p{Letter}\p{Number}]/u.test(href) && (location.hash.startsWith('#/doc/') || href === '#books-catalog')) {
        event.preventDefault();
        const menu = anchor.closest('.book-jump');
        if (menu) menu.open = false;
        const target = document.getElementById(href.slice(1));
        if (target?.hasAttribute('tabindex')) target.focus({ preventScroll: true });
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  function init() {
    if (!DATA) {
      $('#view').innerHTML = `<section class="section-compact"><div class="container">${emptyState('数据尚未构建', '请在项目目录运行 npm run build，然后刷新页面。')}</div></section>`;
      return;
    }
    const footerMeta = $('#footer-meta');
    if (footerMeta) footerMeta.textContent = `史料分级知识库 · ${DATA.counts.total} 篇典籍研究`;
    applyTheme(localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark');
    buildSearchIndex();
    bindGlobalEvents();
    render();
  }

  window.StarmagicMarkdown = { render: renderMarkdown };
  init();
})();
