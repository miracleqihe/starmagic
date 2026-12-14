(() => {
  const DATA = window.STARMAGIC_DATA;
  const { icon, seals, plate } = window.StarmagicAstral;
  const PLAN = DATA?.studyPlan;
  const PRACTICE = window.STARMAGIC_PRACTICE;
  const PROMOTION = window.StarmagicPromotion;
  if (!PLAN || !PRACTICE || !PROMOTION) return;

  const docs = new Map(DATA.documents.map(doc => [doc.id, doc]));
  const courses = [...PLAN.lessons, ...PLAN.electives];
  const lessons = new Map(courses.map(lesson => [lesson.id, lesson]));
  const electives = new Set(PLAN.electives.map(lesson => lesson.id));
  const skillLesson = new Map(courses.map(lesson => [lesson.skill, lesson]));
  const cases = new Map(PRACTICE.cases.map(item => [item.id, item]));
  const coreTerms = DATA.documents.filter(doc => doc.kind === '03_Lexicon')
    .map(doc => ({ ...doc, ...PLAN.coreNotes[doc.id], family: 'terms' }));
  const extendedTerms = [...DATA.studyTerms, ...DATA.referenceIndex].flatMap(({ family = 'terms', lessonId, refDocId, entries }) => {
    const source = docs.get(refDocId);
    return entries.map(term => ({
      ...term, lessonId, refDocId, family, kind: '03_Lexicon', tradition: family === 'terms' ? source.tradition : 'Astral',
      id: `term-${term.title}`, evidence: source.evidence, tags: term.aliases || []
    }));
  });
  const glossaryEntries = [...coreTerms, ...extendedTerms];
  const termsById = new Map(coreTerms.map(t => [t.id, t]));
  const collator = new Intl.Collator('zh-CN', { numeric: true });
  const normalize = text => text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replaceAll('æ', 'ae').replaceAll('ð', 'd').replaceAll('þ', 'th').replace(/[’‘]/g, "'");
  const glossaryHref = title => `#/library?kind=03_Lexicon&q=${encodeURIComponent(title)}`;
  const names = term => [term.title, term.title_en, ...(term.aliases || [])].filter(Boolean).map(normalize);
  function lookupTerms(query, tradition, family = 'all') {
    const q = normalize(query.trim());
    const score = term => {
      if (!q) return 1;
      const labels = names(term);
      if (labels.includes(q)) return 3;
      if (labels.some(label => label.includes(q))) return 2;
      return normalize([term.id, term.summary, term.usage, ...(term.tags || [])].join(' ')).includes(q) ? 1 : 0;
    };
    return glossaryEntries.filter(term => (family === 'all' || family === term.family) &&
      (tradition === 'All' || term.tradition === tradition || term.tradition === 'Cross'))
      .map(term => ({ term, rank: score(term) })).filter(item => item.rank)
      .sort((a, b) => b.rank - a.rank || collator.compare(a.term.title, b.term.title)).map(item => item.term);
  }
  const { levels, levelNames, questionsById, passScore, questionCount } = PROMOTION;
  const lessonsByLevel = new Map(levels.map(level => [level, PLAN.lessons.filter(lesson => lesson.level === level)]));
  const reviewByLevel = new Map(levels.map(level => {
    const lessonQuestions = lessonsByLevel.get(level).flatMap(lesson => lesson.questions);
    return [level, [...new Set([...lessonQuestions, ...PLAN.reviewExtras[level]])]];
  }));
  const storageKey = 'starmagic-study-v1';
  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
  const toolNames = { hours: '行星时排算器', kamea: '行星魔方工具', stars: '恒星速查表' };
  let unsavedProgress = null;

  const esc = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');

  const docHref = id => `#/doc/${encodeURIComponent(id)}`;
  const lessonHref = id => `#/study?day=${encodeURIComponent(id)}`;
  const stageHref = level => `#/study?level=${level}`;
  const examHref = level => `#/practice?tab=quiz&exam=${level}`;
  const correctionHref = id => `#/practice?tab=mistakes${id ? `&topic=${encodeURIComponent(id)}` : ''}`;
  const remedyHref = id => `${lessonHref(id)}&remedy=1`;
  const notesHref = (id, section = '') => `${docHref(id)}?view=notes${section ? `&chapter=${encodeURIComponent(section)}` : ''}`;

  function bookGuide(id) {
    return Object.hasOwn(PLAN.books, id) ? PLAN.books[id] : null;
  }

  function bookTitle(id) {
    const localTitle = DATA.pdfSources.find(pdf => pdf.docId === id)?.title_zh;
    return localTitle?.split('（')[0] || docs.get(id).title;
  }

  function practiceScope(id) {
    const level = levels.find(level => id === `review-${level}`);
    if (level) {
      return { id, title: levelNames[level], questions: new Set(reviewQuestionIds(level)), reviewLevel: level, backHref: stageHref(level), backLabel: '返回本阶学习' };
    }
    const lesson = lessons.get(id);
    if (lesson) {
      return { id, title: getLessonTechnique(lesson).title, questions: new Set([...lesson.questions, ...lesson.practice]), backHref: lessonHref(id), backLabel: '返回本课' };
    }
    const guide = bookGuide(id);
    if (!guide) return null;
    const pdfIds = new Set(DATA.pdfSources.filter(pdf => pdf.docId === id).map(pdf => pdf.id));
    const questionIds = new Set(guide.questions);
    for (const skill of guide.skills) {
      const lesson = skillLesson.get(skill.id);
      [...lesson.questions, ...lesson.practice].forEach(q => questionIds.add(q));
    }
    for (const q of PRACTICE.questions) {
      if (q.refDocId === id || pdfIds.has(q.sourcePdfId)) questionIds.add(q.id);
    }
    return { id, title: bookTitle(id), questions: questionIds, backHref: docHref(id), backLabel: '返回导读' };
  }

  function unlockedQuestionCount(scope) {
    const { unlocked } = PROMOTION.progress();
    return Array.from(scope.questions).filter(id => unlocked.includes(questionsById.get(id)?.level)).length;
  }

  function practiceHref(id) {
    return `#/practice?tab=quiz&study=${encodeURIComponent(id)}`;
  }

  function courseLink(lesson, unlocked, label = '') {
    const available = unlocked.includes(lesson.level);
    const title = label || getLessonTechnique(lesson).title;
    return `<a href="${available ? lessonHref(lesson.id) : docHref(lesson.book)}">${esc(title)}${available ? ' →' : ' · 看书中例解'}</a>`;
  }

  function drillLink(lesson, unlocked) {
    const key = Object.keys(PLAN.drills).find(k => Object.values(PLAN.drills[k]).includes(lesson.id));
    const engine = window.StarmagicEndless;
    const module = engine?.MODULES.find(m => m.key === key);
    if (!module || !engine.moduleUnlocked(module, unlocked.length)) return '';
    return `<a href="#/practice?tab=endless&amp;module=${key}">${esc(module.label)} · 算理练习 →</a>`;
  }

  function drillLesson(q) {
    const lesson = lessons.get(PLAN.drills[q.module]?.[q.topic]);
    return lesson ? `<div class="study-reference">${courseLink(lesson, PROMOTION.progress().unlocked)}</div>` : '';
  }

  function relatedLesson(id, preferred = '') {
    const { unlocked } = PROMOTION.progress();
    const links = courses.filter(l => l.questions.includes(id) || l.practice.includes(id) || l.cases.includes(id));
    const lesson = links.find(l => l.id === preferred) || links.find(l => l.questions.includes(id))
      || links.find(l => unlocked.includes(l.level)) || links[0];
    if (!lesson) return '';
    const open = unlocked.includes(lesson.level);
    const target = open ? lessonHref(lesson.id) : docHref(lesson.book);
    const point = questionsById.has(id) ? `${open ? '&' : '?'}point=${encodeURIComponent(id)}` : '';
    return `<div class="study-reference">
      <a href="${esc(target + point)}">${open ? '回到日课' : '查阅精读'} · ${esc(getLessonTechnique(lesson).title)} →</a>
    </div>`;
  }

  function renderWeekLinks(ids) {
    const { unlocked } = PROMOTION.progress();
    return ids.map(id => {
      const lesson = lessons.get(id);
      return `<div class="week-course">
        ${courseLink(lesson, unlocked)}
        ${unlocked.includes(lesson.level) ? `<a href="${practiceHref(id)}">专项练习</a>` : `<span>${levelNames[lesson.level]}解锁</span>`}
      </div>`;
    }).join('');
  }

  const termGroups = { terms: '研习术语', planets: '七曜', stars: '十五恒星', mansions: '二十八月宿' };
  function termNav() {
    const families = { all: '全部', ...termGroups };
    return `<nav class="term-chapters" aria-label="术语分类">${Object.entries(families).map(([key,name]) => {
      const total = key === 'all' ? glossaryEntries.length : glossaryEntries.filter(t => t.family === key).length;
      return `<button type="button" data-family="${key}" aria-pressed="${key==='all'}">${name}<span>${total}</span></button>`;
    }).join('')}</nav>`;
  }

  function renderTermList(termDocs, glossary = false) {
    const unlocked = glossary ? PROMOTION.progress().unlocked : [];
    return `<dl class="study-terms">${termDocs.map(term => {
      const source = term.refDocId || term.id;
      const lesson = lessons.get(term.lessonId);
      return `<div class="study-term" data-lineage="${esc(term.tradition)}">
        <dt>${glossary ? `<small class="term-caption">${termGroups[term.family]}</small>` : ''}<a href="${docHref(source)}">${esc(term.title)}</a>${term.title_en && term.title_en !== term.title ? `<span>${esc(term.title_en)}</span>` : ''}</dt>
        <dd>${esc(term.summary)}
          ${term.usage ? `<p class="term-use">${esc(term.usage)}</p>` : ''}
          ${glossary ? `<div class="study-reference">
            <a href="${docHref(source)}">${term.refDocId ? '出处' : '详解'}</a>
            ${courseLink(lesson, unlocked, levelNames[lesson.level] + ' · ' + getLessonTechnique(lesson).title)}
            ${unlocked.includes(lesson.level) ? `<a href="${practiceHref(lesson.id)}">练习 →</a>` : ''}
          </div>` : ''}
        </dd>
      </div>`;
    }).join('')}</dl>`;
  }

  function renderMoreTerms(list) {
    const groups = new Map();
    for (const term of extendedTerms) {
      if (!list.some(l => l.id === term.lessonId)) continue;
      if (!groups.has(term.family)) groups.set(term.family, []);
      groups.get(term.family).push(term);
    }
    const labels = { terms: '辨析与用例', planets: '七曜速查', stars: '十五恒星速查', mansions: '二十八月宿速查' };
    return [...groups].map(([family, terms]) => `<details class="study-more"><summary>${labels[family]} · ${terms.length} 条</summary>${renderTermList(terms)}</details>`).join('');
  }

  function renderCases(list, unlocked) {
    const entries = [...new Set(list.flatMap(l => l.cases))].map(id => cases.get(id));
    if (!entries.length) return '';
    return `<div class="study-cases">${entries.map(item => unlocked.includes(item.level)
      ? `<a href="#/practice?tab=cases&amp;case=${item.id}">案例 · ${esc(item.title)} →</a>`
      : `<span>${levelNames[item.level]}解锁 · ${esc(item.title)}</span>`).join('')}</div>`;
  }

  const draftKey = id => 'starmagic-work-v1:' + id;
  const drafts = new Map();
  function renderDraft(skill) {
    let note = drafts.get(skill.id);
    if (note === undefined) {
      try { note = localStorage.getItem(draftKey(skill.id)); } catch { note = ''; }
    }
    return `<label class="study-work">
      <span>研习札记 <small>${drafts.has(skill.id) ? '暂未保存' : '仅保存在此浏览器'}</small></span>
      <textarea rows="3" data-study-note="${skill.id}" placeholder="把推算、草图说明或尚存的疑问记在这里。">${esc(note)}</textarea>
    </label>`;
  }

  function bindDrafts(cleanupFns) {
    const view = document.getElementById('view');
    function save(event) {
      const field = event.target;
      const id = field.dataset.studyNote;
      if (!skillLesson.has(id)) return;
      const status = field.closest('label').querySelector('small');
      try {
        if (field.value) localStorage.setItem(draftKey(id), field.value);
        else localStorage.removeItem(draftKey(id));
        drafts.delete(id);
        status.textContent = field.value ? '已保存在此浏览器' : '记录已清空';
      } catch {
        drafts.set(id, field.value);
        status.textContent = '仅本次打开有效，请复制留存';
      }
    }
    view.addEventListener('input', save);
    cleanupFns.push(() => view.removeEventListener('input', save));
  }

  const parallels = DATA.astraia || [];
  function atlasHref(entry) {
    const key = entry.view === 'life' ? 'entry' : 'story';
    return 'https://www.astraialore.com/astraia/?view=' + entry.view + '&amp;' + key + '=' + encodeURIComponent(entry.id);
  }

  function atlasReading(skill) {
    const entry = parallels.find(item => item.skill === skill);
    if (!entry) return '';
    return `<aside class="atlas-reading">
      <a href="${atlasHref(entry)}" target="_blank" rel="noopener noreferrer">
        ${icon('book')} Astraia 对读 · ${esc(entry.title)} ↗</a>
      <p>${esc(entry.question)}</p>
    </aside>`;
  }

  function atlasShelf() {
    if (!parallels.length) return '';
    return `<section class="atlas-shelf container" aria-labelledby="atlas-shelf-heading">
      <div class="section-header">
        <div><span class="section-eyebrow">Astraia · Parallel Readings</span>
          <h2 class="section-title" id="atlas-shelf-heading">星图对读</h2></div>
        <a class="section-link" href="https://www.astraialore.com/astraia/" target="_blank" rel="noopener noreferrer">走进 Astraia 民俗图谱 ↗</a>
      </div>
      <p>从天象、器物与传说之间，择一题，两处参读。并置的篇章可相互发问，各自的来历还要各自寻证。</p>
      <div class="atlas-pairs">${parallels.map((entry, i) => {
        const lesson = skillLesson.get(entry.skill);
        const skill = getLessonTechnique(lesson);
        return `<div class="atlas-pair"><i aria-hidden="true">${String(i + 1).padStart(2,'0')}</i>
          <a href="${atlasHref(entry)}" target="_blank" rel="noopener noreferrer">${esc(entry.title)} ↗</a>
          <a href="${docHref(lesson.book)}?skill=${esc(entry.skill)}">${esc(skill.title)} →</a>
        </div>`;
      }).join('')}</div>
    </section>`;
  }

  function renderTechnique(book, technique, showTitle = true) {
    const lesson = skillLesson.get(technique.id);
    const unlocked = PROMOTION.progress().unlocked;
    const open = unlocked.includes(lesson.level);
    return `<div class="study-technique">
      ${showTitle ? `<h3 id="skill-${esc(technique.id)}" tabindex="-1">${esc(technique.title)}</h3>
        <p class="skill-lead">${esc(technique.lead)}</p>` : ''}
      <p class="study-example"><strong>举例</strong>${esc(technique.example)}</p>
      <div class="study-instruction"><strong>动手试一试</strong>
        <ol>${technique.exercise.split('\n').map(step=>`<li>${esc(step)}</li>`).join('')}</ol>
      </div>
      ${renderDraft(technique)}
      <details class="study-check">
        <summary>做完再展开核对</summary>
        <p>${esc(technique.check)}</p>
      </details>
      <div class="study-reference">
        <a href="${esc(notesHref(book, technique.source))}">依据 · ${esc(technique.source)}</a>
        ${technique.tool ? `<a href="#/practice?tab=lookup&amp;tool=${encodeURIComponent(technique.tool)}">${toolNames[technique.tool]} →</a>` : ''}
        ${drillLink(lesson, unlocked)}
        ${showTitle ? (open ? courseLink(lesson, unlocked, '本课自测') : `<a href="${stageHref(lesson.level)}">${levelNames[lesson.level]}解锁自测</a>`) : ''}
      </div>
      ${atlasReading(technique.id)}
    </div>`;
  }

  function renderReadingList(lesson, inBook = false) {
    const { unlocked } = PROMOTION.progress();
    const topics = [...lesson.questions, ...lesson.practice].map(id => questionsById.get(id));
    return `<details class="study-more study-reading"><summary>随题精读 · ${topics.length} 题</summary>
      <div class="study-reference">${lesson.readings.map(id => `<a href="${docHref(id)}">${esc(docs.get(id).title)}</a>`).join('')}</div>
      <ul>${topics.map(q => `<li data-point="${esc(q.id)}" tabindex="-1">
        <strong>${esc(q.topic)}</strong>${esc(q.hint)}
        <details><summary>展开讲解</summary><p class="source-question">${esc(q.prompt)}</p>
          <p>${esc(q.explanation)}</p>
          ${q.sourceRef ? `<small>${esc(q.sourceRef)}</small>` : ''}
        </details>
        <div class="study-reference">
          ${q.refDocId && q.refDocId !== lesson.book ? `<a href="${docHref(q.refDocId)}">${esc(docs.get(q.refDocId).title)}</a>` : ''}
          ${unlocked.includes(q.level) ? `<a href="${practiceHref(inBook ? lesson.book : lesson.id)}&amp;point=${esc(q.id)}">练这一题 →</a>`
            : `<span>${levelNames[q.level]}解锁练习</span>`}
        </div></li>`).join('')}</ul>
    </details>`;
  }

  function bookContents(id) {
    const guide = bookGuide(id);
    return `<nav class="folio-contents" aria-label="精读目录">
      <h3>${icon('list')} 本书目录</h3>
      <a href="#study-book-heading">开卷</a>
      <a href="#book-full-prose">书志与全章正文</a>
      <a href="#study-book-terms">书中术语</a>
      <a href="#study-book-skills">随书演练</a>
      ${guide.skills.map((s,i)=>`<a class="skill-link" href="#skill-${esc(s.id)}"><i>${String(i+1).padStart(2,'0')}</i>${esc(s.title)}</a>`).join('')}
      <a href="#study-book-questions">书后练习</a>
    </nav>`;
  }

  function renderBook(doc) {
    const guide = bookGuide(doc.id);
    const list = guide.skills.map(skill => skillLesson.get(skill.id));
    const scope = practiceScope(doc.id);
    const unlocked = unlockedQuestionCount(scope);
    return `<div class="study-guide">
      <details class="book-jump">
        <summary>${icon('list')} 本书目录</summary>
        ${bookContents(doc.id)}
      </details>
      <section class="study-book-brief" aria-labelledby="study-book-heading">
        <h2 id="study-book-heading" tabindex="-1">${icon('book')}开卷</h2>
        <p>${esc(guide.intro || doc.summary)}</p>
        <div class="study-banner-links">
          <a class="codex-inline-link" href="#book-full-prose">直读本卷正文 ↓</a>
          <a class="codex-inline-link" href="#study-book-skills">随书演练 · ${guide.skills.length} 节 ↓</a>
        </div>
      </section>
      <section class="study-book-prose" id="book-full-prose" tabindex="-1" aria-labelledby="book-full-prose-heading">
        <div class="study-prose-head">
          <span class="section-eyebrow">Full Reading · 本卷精讲正文</span>
          <h2 id="book-full-prose-heading">${icon('book')}书志与全章正文</h2>
        </div>
        <div class="article">${window.StarmagicMarkdown ? window.StarmagicMarkdown.render(doc.body, doc.path, { stripLeadingH1: true }) : ''}</div>
      </section>
      <section aria-labelledby="study-book-terms">
        <h2 id="study-book-terms" tabindex="-1">${icon("list")}书中术语</h2>
        ${renderTermList(guide.terms.map(id => termsById.get(id)))}
        ${renderMoreTerms(list)}
      </section>
      <section aria-labelledby="study-book-skills">
        <h2 id="study-book-skills" tabindex="-1">${icon("feather")}随书演练</h2>
        ${guide.skills.map(technique => renderTechnique(doc.id, technique) + renderReadingList(skillLesson.get(technique.id), true)).join('')}
        ${renderCases(list, PROMOTION.progress().unlocked)}
      </section>
      ${scope.questions.size ? `<section class="study-book-practice" aria-labelledby="study-book-questions">
        <div>
          <h2 id="study-book-questions" tabindex="-1">${icon("seal")}书后练习</h2>
          <p>已开放 ${unlocked} / ${scope.questions.size} 道相关题</p>
        </div>
        ${unlocked ? `<a class="btn-primary btn-sm" href="${practiceHref(doc.id)}">开始练习 →</a>`
          : '<a class="btn-outline" href="#/practice?tab=quiz">查看晋级考核 →</a>'}
      </section>` : ''}
    </div>`;
  }

  function loadProgress() {
    if (unsavedProgress) return unsavedProgress;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
      return { completed: saved.completed || {}, answers: saved.answers || {} };
    } catch {
      return { completed: {}, answers: {} };
    }
  }

  function updateProgress(change) {
    const apply = () => {
      const progress = loadProgress();
      change(progress);
      try {
        localStorage.setItem(storageKey, JSON.stringify(progress));
        unsavedProgress = null;
      } catch {
        unsavedProgress = progress;
      }
      return progress;
    };
    return navigator.locks ? navigator.locks.request(storageKey, apply) : apply();
  }

  function stageProgress(level, progress = loadProgress(), extra = false) {
    const stageLessons = extra ? PLAN.electives.filter(l => l.level === level) : lessonsByLevel.get(level) || [];
    const total = stageLessons.length;
    const completed = stageLessons.filter(lesson => progress.completed[lesson.id]).length;
    return { level, extra, lessons: stageLessons, total, completed, ready: total > 0 && completed === total };
  }

  function reviewQuestionIds(level) {
    return reviewByLevel.get(level) || [];
  }

  function examLesson(mistake, level) {
    const lesson = PROMOTION.lessonForMistake(mistake, level);
    return lesson ? { title: getLessonTechnique(lesson).title, href: `${lessonHref(lesson.id)}&fromExam=${level}` } : null;
  }

  function lessonComplete(id) {
    return lessons.has(id) && loadProgress().completed[id] === true;
  }

  function getLessonTechnique(lesson) {
    return PLAN.books[lesson.book].skills.find(technique => technique.id === lesson.skill);
  }

  function correctCount(lesson, progress) {
    const answers = progress.answers[lesson.id] || {};
    return lesson.questions.filter(id => answers[id] === questionsById.get(id).answer).length;
  }

  function renderAssessment(lesson, progress) {
    const answers = progress.answers[lesson.id] || {};
    const correct = correctCount(lesson, progress);
    const finished = Boolean(progress.completed[lesson.id]);
    return `
      <div class="study-section-title">
        <h3 id="daily-questions-heading">${icon('seal')}课末自测</h3>
        <span>答对 ${correct} / ${lesson.questions.length} 题</span>
      </div>
      ${lesson.questions.map((id, index) => {
        const q = questionsById.get(id);
        const selected = answers[id];
        const answered = selected !== undefined;
        return `<fieldset class="study-question">
          <legend>${index + 1}. ${esc(q.prompt)}</legend>
          <div class="quiz-options">
            ${q.options.map((option, choice) => {
              const active = selected === choice;
              const result = active ? (choice === q.answer ? ' is-correct' : ' is-wrong') : '';
              return `<button type="button" class="quiz-option${result}" data-study-question="${id}" data-study-choice="${choice}" aria-pressed="${active}" ${finished ? 'disabled' : ''}>
                <span class="quiz-opt-key">${letters[choice]}</span><span class="quiz-opt-text">${esc(option)}</span>
              </button>`;
            }).join('')}
          </div>
          ${answered ? `<p class="study-feedback" role="status"><strong>${selected === q.answer ? '答对了。' : '再试一次。'}</strong>${esc(q.explanation)}</p>` : ''}
        </fieldset>`;
      }).join('')}
      <div class="study-assessment-actions">
        <button type="button" class="btn-primary btn-sm" id="complete-lesson" ${finished || correct !== lesson.questions.length ? 'disabled' : ''}>
          ${finished ? '已完成本课' : '完成本课'}
        </button>
        <a class="btn-outline" href="${practiceHref(lesson.id)}">到题库再练 →</a>
      </div>`;
  }

  function renderLessonLecture(lesson, technique) {
    const md = window.StarmagicMarkdown;
    if (!md) return '';
    if (technique.lecture) {
      return `<section class="study-lesson-section study-lecture" aria-labelledby="daily-lecture-heading">
        <h3 id="daily-lecture-heading">${icon('book')}本课精讲（先读懂，再演练）</h3>
        <div class="article study-lecture-body">${md.render(technique.lecture, '', { stripLeadingH1: true })}</div>
      </section>`;
    }
    const primaryDocs = [...(lesson.terms || []), ...(lesson.readings || [])]
      .map(id => docs.get(id))
      .filter(Boolean)
      .slice(0, 2);
    if (!primaryDocs.length) return '';
    return `<section class="study-lesson-section study-lecture" aria-labelledby="daily-lecture-heading">
      <h3 id="daily-lecture-heading">${icon('book')}本课精讲正文</h3>
      ${primaryDocs.map((doc, idx) => `
        <details class="study-lecture-doc" ${idx === 0 ? 'open' : ''}>
          <summary><span>${esc(doc.title)}</span><small>${doc.kind === '03_Lexicon' ? '核心词条详解' : '配套精读原文'}</small></summary>
          <div class="article study-lecture-body">${md.render(doc.body, doc.path, { stripLeadingH1: true })}</div>
        </details>
      `).join('')}
    </section>`;
  }

  function renderLesson(lesson, stage, progress, examReturnHref, remedy) {
    const index = stage.lessons.indexOf(lesson);
    const next = stage.lessons[index + 1];
    const previous = stage.lessons[index - 1];
    const remaining = stage.lessons.find(item => item !== lesson && !progress.completed[item.id]);
    const technique = getLessonTechnique(lesson);

    const tradition = docs.get(lesson.book).tradition;
    const book = bookTitle(lesson.book);

    return `<div class="study-layout" data-study-lesson="${lesson.id}" data-lineage="${tradition}">
      <article class="study-lesson">
        <header class="study-lesson-head">
          ${plate(tradition)}
          <div class="folio-byline">
            <span>${stage.extra ? '拓展' : '主修'} · 第 ${String(index + 1).padStart(2, '0')} 课</span>
            <span>${icon('hourglass')}约 ${lesson.minutes} 分钟</span>
          </div>
          <h2 id="study-lesson-title" tabindex="-1">${esc(technique.title)}</h2>
          <p class="folio-lead">${esc(technique.lead)}</p>
          <a class="folio-source" href="${docHref(lesson.book)}">${icon('book')} 精读《${esc(book)}》</a>
          ${examReturnHref ? `<a href="${esc(examReturnHref)}" class="btn-outline study-exam-return" id="study-exam-return">返回考核解析</a>`
            : remedy ? `<a href="${esc(correctionHref())}" class="btn-outline study-exam-return" id="study-exam-return">返回错题本</a>` : ''}
        </header>
        <section class="study-lesson-section" aria-labelledby="daily-terms-heading">
          <h3 id="daily-terms-heading">${icon('book')}术语小笺</h3>
          ${renderTermList(lesson.terms.map(id => termsById.get(id)))}
          ${renderMoreTerms([lesson])}
        </section>
        ${renderLessonLecture(lesson, technique)}
        <section class="study-lesson-section" aria-labelledby="daily-skill-heading">
          <h3 id="daily-skill-heading">${icon('feather')}随课演练</h3>
          ${renderTechnique(lesson.book, technique, false)}
          ${renderReadingList(lesson)}
        </section>
        <section class="study-lesson-section" id="daily-assessment" aria-labelledby="daily-questions-heading">
          ${renderAssessment(lesson, progress)}
        </section>
        ${renderCases([lesson], PROMOTION.progress().unlocked)}
        ${remedy ? `<section class="study-lesson-section study-remedy" aria-labelledby="study-remedy-heading">
          <h3 id="study-remedy-heading" tabindex="-1">考核错题补学</h3>
          ${remedy.mastered ? `<p>已掌握本课知识点。</p><a href="${esc(correctionHref(lesson.id))}" class="btn-outline">查看巩固结果 →</a>`
            : `<p>${progress.completed[lesson.id] ? '复习本课的术语和练法后，做一道本知识点的变式。' : '完成上方的本课自测后，可做补学变式。'}</p>
              <button id="finish-remedy" type="button" class="btn-primary btn-sm" ${progress.completed[lesson.id] ? '' : 'disabled'}>完成补学，练变式 →</button>`}
        </section>` : ''}
        <nav class="study-lesson-nav" aria-label="课程顺序">
          ${previous ? `<a href="${lessonHref(previous.id)}" class="btn-outline">← 上一课</a>` : '<span></span>'}
          ${next ? `<a href="${lessonHref(next.id)}" class="btn-outline" id="study-next-lesson">下一课 →</a>`
            : remaining ? `<a href="${lessonHref(remaining.id)}" class="btn-outline" id="study-next-lesson">继续未完成的课程 →</a>` : ''}
        </nav>
      </article>
      <aside class="study-toc">
        <div class="aside-box">
          <div class="study-section-title">
            <h2>${stage.extra ? '拓展' : '主修'}课目</h2>
            <span>已学 ${stage.completed} / ${stage.total}</span>
          </div>
          <label class="mobile-toc">${icon('list')}<span>课目</span>
            <select aria-label="选择课程" class="lesson-picker">${stage.lessons.map((item, i) => `<option value="${item.id}" ${item === lesson ? 'selected' : ''}>${String(i + 1).padStart(2,'0')}　${esc(getLessonTechnique(item).title)}${progress.completed[item.id] ? '（已修）' : ''}</option>`).join('')}</select>
          </label>
          <ol>${stage.lessons.map((item, i) => `<li><a href="${lessonHref(item.id)}" ${item === lesson ? 'aria-current="step"' : ''}>
            <span class="folio-number">${String(i + 1).padStart(2, '0')}</span>
            <span>${esc(getLessonTechnique(item).title)}</span>
            ${progress.completed[item.id] ? `<span class="study-done">${icon('check')}<span class="sr-only">已完成</span></span>` : ''}
          </a></li>`).join('')}</ol>
          <div class="toc-end" aria-hidden="true"></div>
        </div>
      </aside>
    </div>`;
  }

  function renderStages(current, progress, promotion) {
    return `<header class="study-mast">
      <div class="container study-mast-inner">
        <div class="study-heading">
          <span class="section-eyebrow">Daily Study</span>
          <h1 class="page-banner-title">每日学习</h1>
          <div class="study-links">
            <a href="#/library?kind=03_Lexicon">${icon('book')}术语表</a>
            <a href="#/curriculum">${icon('calendar')}24 周研习</a>
          </div>
        </div>
        <nav class="study-stages" aria-label="课程分阶">${levels.map((level, index) => {
          const stage = stageProgress(level, progress);
          const unlocked = promotion.unlocked.includes(level);
          const status = index < promotion.passed ? `${icon('check')}已通过`
            : unlocked ? `主修 ${stage.completed} / ${stage.total}` : `${icon('lock')}待解锁`;
          return `<a class="study-stage" href="${stageHref(level)}" data-course-stage="${level}" ${level === current ? 'aria-current="page"' : ''}>
            ${seals[level]}
            <strong>${levelNames[level]}</strong>
            <span>${status}</span>
          </a>`;
        }).join('')}</nav>
      </div>
    </header>`;
  }

  function renderStageSummary(stage, promotion) {
    const { level, total, completed, ready } = stage;
    const name = levelNames[level];
    if (!promotion.unlocked.includes(level)) {
      const previous = levels[levels.indexOf(level) - 1];
      const available = promotion.unlocked.at(-1);
      return `<section class="study-unlock" aria-labelledby="study-stage-title">
        ${seals[level]}
        <div>
          <h2 id="study-stage-title">${name}课程待解锁</h2>
          <p>通过${levelNames[previous]}考核后，可修习本阶 ${total} 节主修课和 ${stageProgress(level, undefined, true).total} 节拓展课。</p>
          <a class="btn-primary btn-sm" href="${stageHref(available)}">继续${levelNames[available]} →</a>
        </div>
      </section>`;
    }

    const { attempt, lastScore, bestScore } = promotion.records[level];
    const passed = (bestScore ?? 0) >= passScore;
    const examType = level === levels.at(-1) ? '结业考核' : '晋级考核';
    const examLabel = attempt ? '继续考核' : lastScore !== null ? '查看考核成绩' : examType;
    const rule = passed ? `已通过${examType}，最高 ${bestScore} 分`
      : ready ? `${examType}共 ${questionCount} 题，${passScore} 分通过`
        : `修完主修课即可参加${examType}，${passScore} 分通过`;
    return `<section class="folio-progress" aria-label="主修进度与考核">
      <div class="folio-progress-text">
        <span class="folio-meter" role="progressbar" aria-label="${name}主修进度" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${completed}">
          ${stage.lessons.map((_, i) => `<i${i < completed ? ' class="is-done"' : ''}></i>`).join('')}
        </span>
        <p id="study-stage-title">${rule}${lastScore !== null ? ` · 最近 ${lastScore} 分` : ''}</p>
      </div>
      ${ready || attempt || lastScore !== null ? `<div class="study-banner-links">
        ${ready ? `<a class="btn-outline" id="stage-review-action" href="${practiceHref('review-' + level)}">本阶复习 · ${reviewQuestionIds(level).length} 题</a>` : ''}
        <a class="btn-primary btn-sm" href="${examHref(level)}">${examLabel} →</a>
      </div>` : ''}
    </section>`;
  }

  function renderStudyContents(level, lessonId, progress = loadProgress(), fromExam = '', remedyId = '') {
    const promotion = PROMOTION.progress();
    const main = stageProgress(level, progress);
    const extra = stageProgress(level, progress, true);
    const stage = electives.has(lessonId) || lessonId === 'extra' ? extra : main;
    const lesson = stage.lessons.find(item => item.id === lessonId)
      || stage.lessons.find(item => !progress.completed[item.id])
      || stage.lessons.at(-1);
    const record = promotion.records[level];
    const examReturnHref = fromExam === level && record.lastScore !== null && !record.attempt ? `${examHref(level)}&mistakes=1` : '';
    const remedy = lesson?.id === remedyId && PROMOTION.hasLessonMistakes(level, remedyId, record) ? PROMOTION.topicProgress(record, remedyId) : null;
    const open = promotion.unlocked.includes(level);
    return `<div data-study-level="${level}">
      ${renderStages(level, progress, promotion)}
      <div class="container study-inner">
        <div class="study-ledger">
          ${open ? `<nav class="study-tracks" aria-label="课程类别">
            <a href="${stageHref(level)}" ${stage.extra ? '' : 'aria-current="page"'}>主修课 <span>${main.completed} / ${main.total}</span></a>
            <a href="${stageHref(level)}&amp;track=extra" ${stage.extra ? 'aria-current="page"' : ''}>拓展课 <span>${extra.completed} / ${extra.total}</span></a>
          </nav>` : ''}
          ${renderStageSummary(main, promotion)}
        </div>
        ${lesson && open ? renderLesson(lesson, stage, progress, examReturnHref, remedy) : ''}
      </div>
    </div>`;
  }

  function renderDaily(params) {
    const promotion = PROMOTION.progress();
    const lesson = lessons.get(params.get('day'));
    const requestedLevel = params.get('level');
    const level = lesson?.level || (levels.includes(requestedLevel) ? requestedLevel : promotion.unlocked.at(-1));
    const fromExam = lesson?.level === params.get('fromExam') ? lesson.level : '';
    const remedyId = lesson && (fromExam || params.get('remedy') === '1') ? lesson.id : '';
    const selected = lesson?.id || (params.get('track') === 'extra' ? 'extra' : '');
    return `<div id="study-page" data-from-exam="${esc(fromExam)}" data-remedy-id="${esc(remedyId)}">
      ${renderStudyContents(level, selected, loadProgress(), fromExam, remedyId)}
    </div>`;
  }

  function bindDaily(cleanupFns) {
    const page = document.getElementById('study-page');
    if (!page) return;
    const { fromExam, remedyId } = page.dataset;

    page.addEventListener('change', event => {
      if (event.target.matches('.lesson-picker')) location.hash = lessonHref(event.target.value);
    });

    page.addEventListener('click', async event => {
      const button = event.target.closest('button');
      if (!button || button.disabled) return;
      const lessonId = page.querySelector('[data-study-lesson]')?.dataset.studyLesson;
      const lesson = lessons.get(lessonId);
      if (!lesson || !PROMOTION.progress().unlocked.includes(lesson.level)) return;
      const isCurrent = () => page.isConnected && page.querySelector('[data-study-lesson]')?.dataset.studyLesson === lesson.id;

      const { studyQuestion: id, studyChoice } = button.dataset;
      if (lesson.questions.includes(id)) {
        const choice = Number(studyChoice);
        if (!Number.isInteger(choice) || choice < 0 || choice >= questionsById.get(id).options.length) return;
        const progress = await updateProgress(state => {
          if (state.completed[lesson.id]) return;
          state.answers[lesson.id] ??= {};
          state.answers[lesson.id][id] = choice;
        });
        if (!isCurrent()) return;
        const assessment = page.querySelector('#daily-assessment');
        assessment.innerHTML = renderAssessment(lesson, progress);
        assessment.querySelector(`[data-study-question="${id}"][data-study-choice="${choice}"]`)?.focus({ preventScroll: true });
      } else if (button.id === 'complete-lesson') {
        const progress = await updateProgress(state => {
          if (correctCount(lesson, state) === lesson.questions.length) state.completed[lesson.id] = true;
        });
        if (!isCurrent() || !progress.completed[lesson.id]) return;
        page.innerHTML = renderStudyContents(lesson.level, lesson.id, progress, fromExam, remedyId);
        (page.querySelector('#study-remedy-heading') || (!electives.has(lesson.id) && page.querySelector('#stage-review-action')) || page.querySelector('#study-next-lesson') || page.querySelector('#study-lesson-title'))?.focus();
      } else if (button.id === 'finish-remedy' && remedyId === lesson.id) {
        button.disabled = true;
        const record = await PROMOTION.finishTopicStudy(lesson.level, lesson.id);
        if (!isCurrent()) return;
        if (record && PROMOTION.topicProgress(record, lesson.id).studied) location.hash = correctionHref(lesson.id);
        else button.disabled = false;
      }
    });

    const updateFromStorage = event => {
      if (event.key && event.key !== storageKey && !event.key.startsWith(PROMOTION.storagePrefix)) return;
      const level = page.querySelector('[data-study-level]').dataset.studyLevel;
      const lessonId = page.querySelector('[data-study-lesson]')?.dataset.studyLesson;
      page.innerHTML = renderStudyContents(level, lessonId, loadProgress(), fromExam, remedyId);
    };
    window.addEventListener('storage', updateFromStorage);
    cleanupFns.push(() => window.removeEventListener('storage', updateFromStorage));
  }

  window.StarmagicStudy = {
    lookupTerms, extendedTerms, glossaryHref, normalize, relatedLesson, drillLesson, renderWeekLinks, bindDrafts,
    atlasShelf, bookGuide, bookContents, bookTitle, termNav, notesHref, practiceScope, renderTermList, renderBook, renderDaily, bindDaily,
    stageProgress, stageHref, reviewQuestionIds, examLesson, lessonComplete, correctionHref, remedyHref, storageKey
  };
})();
