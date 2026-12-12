// Consistent engraved marks even when the host maps the zodiac to a colour emoji font.
(() => {
  const signs = {
    '♈': ['白羊座', 'M4.5 11C.4 4 8 1 10 6Q12 10 12 21Q12 10 14 6C16 1 23.6 4 19.5 11'],
    '♉': ['金牛座', 'M2 3C6 3 5 9 12 9S18 3 22 3M18 15a6 6 0 1 1-12 0 6 6 0 1 1 12 0Z'],
    '♊': ['双子座', 'M4 3Q12 6.1 20 3M4 21Q12 17.9 20 21M8.5 4.5v15M15.5 4.5v15'],
    '♋': ['巨蟹座', 'M21 7C16 3 3 4 3 10a3.6 3.6 0 1 0 7.2 0 3.6 3.6 0 1 0-7.2 0M3 17c5 4 18 3 18-3a3.6 3.6 0 1 0-7.2 0 3.6 3.6 0 1 0 7.2 0'],
    '♌': ['狮子座', 'M10 14.3a3.8 3.8 0 1 1-7.6 0 3.8 3.8 0 1 1 7.6 0ZM9.6 12.5C4 2 19 0 18 8c-.45 3.6-4.1 8.1-2.8 11.1 1 2.5 5 2 6-1.2'],
    '♍': ['处女座', 'M2 5q2-3 3 1v11M5 6c2-4 5-4 5 0v11M10 6c2-4 5-4 5 0v8q0 5 6.5 7M15 11c4-8 7-3 5 1q-2 5-8 9'],
    '♎': ['天秤座', 'M2 19h20M2 14h7c-5-3-2.7-10 3-10s8 7 3 10h7'],
    '♏': ['天蝎座', 'M2 5q2-3 3 1v11M5 6c2-4 5-4 5 0v11M10 6c2-4 5-4 5 0v9q0 3 3 3h4M19 15l3 3-3 3'],
    '♐': ['射手座', 'M3 21 20 4M10 4h10v10M4 10l10 10'],
    '♑': ['摩羯座', 'M1.5 6C4 1 6 6 7 15L10 6c1-4 4-3 4 0v7q0 6 4 6a3.8 3.8 0 1 0-3.4-5.5Q12 20 7 21'],
    '♒': ['水瓶座', 'M2 10l5-4 3 4 5-4 3 4 4-3M2 18l5-4 3 4 5-4 3 4 4-3'],
    '♓': ['双鱼座', 'M4 3q9 9 0 18M20 3q-9 9 0 18M3 12h18'],
    '☉': ['太阳', 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11.1a.9.9 0 1 1 0 1.8.9.9 0 1 1 0-1.8Z'],
    '☽': ['月亮', 'M7 2.5a9.7 9.7 0 1 1 0 19Q19.5 12 7 2.5Z'],
    '☿': ['水星', 'M7 2q5 7 10 0M17 10.5a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 15.5V22M8.5 19h7'],
    '♀': ['金星', 'M18 8.5a6 6 0 1 1-12 0 6 6 0 1 1 12 0ZM12 14.5V22M8.5 18.5h7'],
    '♂': ['火星', 'M15 14.5a6 6 0 1 1-12 0 6 6 0 1 1 12 0ZM13.3 10.2 21 2.5M14 2.5h7v7'],
    '♃': ['木星', 'M4 8C2 1 13 1 11 8q-1 4-8 8h18M16 2v20'],
    '♄': ['土星', 'M4 6h9M8 2v13c3-8 12-7 9-1l-2 4q-1.5 4 3 3'],
  };

  const drawings = Object.fromEntries(Object.entries(signs).map(([key, [name, d]]) => [
    key, `<svg class="astral-glyph" role="img" aria-label="${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`
  ]));
  // Called only on escaped text, never on a URL, an HTML attribute, or a form value.
  function typeset(escaped) {
    return escaped.replace(/[♈-♓☉☽☿♀♂♃♄][\uFE0E\uFE0F]?/gu, match => drawings[match[0]]);
  }
  const icons = {
    book: '<path d="M12 6Q7 2.5 2 4.5v14Q7 16 12 20q5-4 10-1.5v-14Q17 2.5 12 6v14M5 8q2.2-.5 4 1m6 0q1.8-1.5 4-1"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18m-14 4h1m3.5 0h1m3.5 0h1M7 17h1m3.5 0h1"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10.5" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5M12 15v2"/>',
    feather: '<path d="M2 22 15.5 8.5M6 18c-1-5 2-11 6-13s8-2.5 9-2.5q0 5-3 9l-5 1 3 1c-3 3-5 4-10 4.5Z"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    hourglass: '<path d="M5 3h14M5 21h14M7 3c0 7 5 6 5 9s-5 2-5 9M17 3c0 7-5 6-5 9s5 2 5 9M9 7h6m-5 11h4"/>',
    seal: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6.5"/><path d="m8.5 12 2.5 2.5L16 9.5"/>',
    compass: '<circle cx="12" cy="12" r="8.5"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4M7 17l3-7 7-3-3 7Z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1"/>'
  };
  const icon = key => `<svg class="folio-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[key]}</svg>`;

  // Three distinct engraved seals. Angles are measured about the centre of the plate.
  const around = (n, draw) => Array.from({ length: n }, (_, i) =>
    `<g transform="rotate(${360 * i / n})">${draw(i)}</g>`).join('');
  const glint = '<path d="M0 -8 1.5 -1.5 6 0 1.5 1.5 0 8 -1.5 1.5 -6 0 -1.5 -1.5Z" fill="currentColor" stroke="none"/>';
  const bodies = {
    L1: `<path d="M5 -19a20 20 0 1 0 14 25A17.4 17.4 0 0 1 5 -19Z" fill="currentColor" fill-opacity=".16" stroke-width="1.7"/>
      <path d="M-5 -15Q-19 0-5 15M-12 12q7 10 21 5" opacity=".65" stroke-width=".8"/>
      <g transform="translate(11 -8) scale(1.16)">${glint}</g><g transform="translate(21 -17) scale(.45)">${glint}</g>`,
    L2: `<circle r="20.5"/><path d="M0-23 13.5 18.6-21.9-7.1H21.9L-13.5 18.6Z" stroke-width="1.55"/>
      <circle r="5.4"/><circle r="2" fill="currentColor" stroke="none"/>`,
    L3: `${around(16, i => `<path d="M0 -13 0 ${i % 2 ? -19 : -24}" stroke-width="1.5"/><path d="M-1 -15L0 -20 1 -15" stroke-width=".65"/>`)}
      <circle r="10.5" stroke-width="1.5"/><circle r="7" fill="currentColor" fill-opacity=".25"/>${glint}`
  };
  const seals = Object.fromEntries(Object.entries(bodies).map(([level, body]) => [
    level, `<svg class="grade-seal" viewBox="-40 -40 80 80" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
      <circle r="33" stroke-opacity=".75"/><circle r="27" stroke-opacity=".6"/>
      <circle r="30" stroke-width=".9" stroke-dasharray=".6 3.327" opacity=".65"/>
      ${around(4, () => '<path d="M0 -39 2.6 -33 0 -28 -2.6 -33Z" fill="currentColor" stroke-width=".5"/>')}
      ${body}</svg>`
  ]));

  const chart = `<svg class="folio-orrery" viewBox="-130 -130 260 260" fill="none" stroke="currentColor" aria-hidden="true">
    <circle r="112" opacity=".36"/><circle r="97" opacity=".7"/><circle r="80" opacity=".5" stroke-dasharray="1 4"/>
    <circle r="70" opacity=".5"/>
    ${around(12, () => '<path d="M0 -79V-106m9 17v-8m8 11v-10m8 13v-11m8 14v-11" stroke-width=".85" opacity=".68"/>')}
    <g transform="rotate(-28)"><ellipse rx="129" ry="51" opacity=".52"/><ellipse rx="122" ry="42" opacity=".3"/></g>
    <path d="M0 -92 80 46H-80Z M0 92 -80 -46H80Z" stroke-width=".8" opacity=".48"/>
    <g transform="rotate(20)">${around(4, () => '<circle cy="-112" r="3.5" fill="currentColor" stroke="none"/>')}</g>
    <g transform="translate(-86 -50) scale(1.3)">${glint}</g>
    <g transform="translate(68 68)">${glint}</g>
  </svg>`;
  const artIndex = { Astral: 1, Solomonic: 2, Icelandic: 3, Chaos: 4 };
  const plate = tradition => `<div class="folio-art" aria-hidden="true">
    ${chart}<img src="assets/art-${artIndex[tradition] || 0}.webp" width="142" height="142" alt="" />
  </div>`;

  // The same engraved rim surrounds the archive's three instruments.
  const centres = {
    glossary: `<circle r="63"/><circle r="49" opacity=".55"/>
      ${around(12, () => '<path d="M0 -62V-48"/>')}
      ${Object.values(signs).slice(0, 12).map(([, d], i) =>
        `<g transform="rotate(${i*30+15}) translate(0 -80) rotate(${-i*30-15}) scale(.8) translate(-12 -12)"><path d="${d}" stroke-width="1.7"/></g>`).join('')}
      <path d="M-33 -33 0 -12 33 -33 12 0 33 33 0 12-33 33-12 0Z" opacity=".68"/>
      <g transform="scale(5.7)">${glint}</g><circle r="6" fill="var(--bg-book)"/>`,
    practice: `<g transform="rotate(22)" opacity=".56">
      <ellipse rx="134" ry="42"/><ellipse rx="128" ry="37"/>
      <circle cx="-98" cy="28.6" r="3" fill="currentColor"/></g>
      <circle r="74" stroke-dasharray="2 5"/>
      <path d="M-48 65Q-12-3 60-64M-39 49Q-29-13 17-40L20-30 24-44Q43-56 68-70L51-28 33-19 47-20Q38-1 25 8L7 11 16 15Q-11 36-39 49Z"
        stroke-width="2" fill="var(--bg-book)"/>
      <path d="M-33 39-25 7M-22 26-11-14M-6 8 6-28M15-13 30-45M-28 38 5 18M-12 17 30-5M3 0 45-24M21-21 55-46"/>
      <g transform="translate(-42 -31) scale(1.7)">${glint}</g><g transform="translate(33 38)">${glint}</g>`,
    books: `<circle r="76" stroke-dasharray="1 5"/><path d="M-64-31Q-30-43 0-22Q30-43 64-31V49Q32 42 0 55Q-32 42-64 49Z" fill="var(--bg-book)" stroke-width="2"/>
      <path d="M-57-37Q-26-43 0-22Q26-43 57-37V41Q28 38 0 55Q-28 38-57 41ZM0-22V55M-48-20Q-28-21-12-10M-48-9Q-28-10-12 1M-48 3Q-28 2-12 13M-48 15Q-28 14-12 25M11 25Q22 17 45 16"/>
      <g transform="translate(32 -5) scale(1.9)">${glint}</g><g transform="translate(0 -52) scale(1.3)">${glint}</g>`
  };
  function mast(kind) {
    const { counts, pdfSources } = window.STARMAGIC_DATA;
    const [title, en, note, links] = {
      practice: ['题库演练', 'Practice', '推星时　·　辨符印　·　考源流', [['book', '每日学习', '#/study'], ['list','术语表','#/library?kind=03_Lexicon']]],
      glossary: ['术语表', 'Lexicon', `术语 ${counts.lexicon} 条　·　星曜与月宿 ${counts.lookups} 项`, [['book','每日学习','#/study'], ['compass','排算与速查','#/practice?tab=lookup']]],
      books: ['典籍书目','Bibliotheca', `书志与精读 ${counts.corpus} 篇　·　${window.STARMAGIC_DATA.edition === "public" ? `参读版本 ${pdfSources.length} 种` : `原典书影 ${pdfSources.length} 册`}`, [['book','历代书志','#books-catalog'],['list','全库总目','#/atlas?tab=all']]]
    }[kind];
    return `<header class="study-mast archive-mast mast-${kind}">
      <div class="container archive-title">
        <div class="study-heading">
          <span class="section-eyebrow">${en}</span><h1 class="page-banner-title">${title}</h1>
          <p>${note}</p>
        </div>
        <nav class="study-links">${links.map(([glyph,label,href])=>`<a href="${href}">${icon(glyph)}${label}</a>`).join('')}</nav>
        <svg class="archive-instrument" aria-hidden="true" viewBox="-136 -132 272 264" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <circle r="110" opacity=".45"/><circle r="95"/><circle r="99" opacity=".5"/>
          <path d="M0-115V-97M0 115V97M-115 0H-97M115 0H97"/>
          ${around(36,()=>'<path d="M0-98V-107m4 8v-4m4 4v-4m4 5v-4" opacity=".6"/>')}
          ${centres[kind]}
        </svg>
      </div>
    </header>`;
  }

  window.StarmagicAstral = { typeset, icon, seals, plate, mast };
})();
