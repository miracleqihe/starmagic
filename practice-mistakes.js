(() => {
  const promotion = window.StarmagicPromotion;
  const study = window.StarmagicStudy;
  if (!promotion || !study) return;

  const bookHref = study.correctionHref();
  const dateFormatter = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' });
  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
  const esc = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');

  function renderDetails(mistake) {
    return `<p class="promotion-mistake-prompt">${esc(mistake.prompt)}</p>
      <dl class="promotion-mistake-answers">
        <div><dt>你的作答</dt><dd>${esc(mistake.chosen)}</dd></div>
        <div><dt>正确答案</dt><dd>${esc(mistake.expected)}</dd></div>
      </dl>
      <p class="promotion-mistake-reason">${esc(mistake.explanation)}</p>`;
  }

  function topicTitle(group) {
    return study.examLesson(group.entries[0].mistake, group.level)?.title || '未关联课程的旧题';
  }

  function status(practice) {
    if (!practice) return '历史记录';
    if (practice.mastered) return '已掌握';
    return practice.studied ? '待巩固' : '待补学';
  }

  function renderGroup(group) {
    const { key, level, lesson, entries, practice } = group;
    const href = lesson ? (practice.studied ? study.correctionHref(lesson.id) : study.remedyHref(lesson.id)) : study.stageHref(level);
    const action = !lesson ? '查看本阶课程' : practice.mastered ? '查看掌握结果' : practice.studied ? '巩固本知识点' : '去补学';

    return `<article class="mistake-topic quiz-card" data-mistake-topic="${esc(key)}">
      <div class="mistake-topic-head">
        <div>
          <p class="mistake-meta">${promotion.levelNames[level]} · 累计答错 ${entries.length} 次</p>
          <h3>${esc(topicTitle(group))}</h3>
        </div>
        <span class="mistake-status${practice?.mastered ? ' is-mastered' : ''}">${status(practice)}</span>
      </div>
      <a class="${practice?.mastered || !lesson ? 'btn-outline' : 'btn-primary btn-sm'}" href="${esc(href)}">${action} →</a>
      <details class="mistake-topic-history">
        <summary>历次错题 · ${entries.length} 条</summary>
        <ol role="list">${entries.map(({ mistake, round, score, submittedAt }) => {
          const date = new Date(submittedAt);
          const dateLabel = submittedAt !== null && Number.isFinite(date.getTime()) ? dateFormatter.format(date) : '旧版留存记录';
          return `<li class="promotion-mistake" data-archived-question="${esc(mistake.id)}">
            <h4>第 ${round} 份记录 · 考核 ${score} 分 · 第 ${esc(mistake.number)} 题</h4>
            <p class="mistake-meta">${esc(dateLabel)}</p>
            ${renderDetails(mistake)}
          </li>`;
        }).join('')}</ol>
      </details>
    </article>`;
  }

  function renderExercise(practice) {
    const { question, exercise, mastered, hasFresh } = practice;
    const answered = exercise.choice !== null;
    return `<article class="quiz-card correction-question" data-topic-question="${esc(question.id)}">
      <span class="quiz-topic">${exercise.repeat ? '本课变式复练' : '补学变式'}</span>
      <h3 class="quiz-prompt" id="topic-question-heading" tabindex="-1">${esc(question.prompt)}</h3>
      <div class="quiz-options" role="group" aria-label="选择答案">
        ${question.options.map((option, index) => {
          const isCorrect = answered && index === question.answer;
          const isWrong = answered && !isCorrect && index === exercise.choice;
          const style = isCorrect ? ' is-correct' : isWrong ? ' is-wrong' : answered ? ' is-dim' : '';
          const mark = isCorrect ? '正确答案' : isWrong ? '你的选择' : '';
          return `<button type="button" class="quiz-option${style}" data-topic-choice="${index}" ${answered ? 'disabled' : ''}>
            <span class="quiz-opt-key">${letters[index]}</span><span class="quiz-opt-text">${esc(option)}</span>
            ${mark ? `<span class="quiz-opt-mark">${mark}</span>` : ''}
          </button>`;
        }).join('')}
      </div>
      ${answered ? `<div class="quiz-explain ${mastered ? 'is-ok' : 'is-err'}">
        <h4 id="topic-answer-result" tabindex="-1">${mastered ? '答对了，本知识点已掌握' : '这题答错了，知识点仍待巩固'}</h4>
        <p>${esc(question.explanation)}</p>
        <div class="study-banner-links correction-actions">
          ${mastered ? `<a class="btn-primary btn-sm" href="${bookHref}">返回错题本 →</a>`
            : `<button type="button" class="btn-primary btn-sm" id="next-topic-exercise">${hasFresh ? '再做一道新变式' : '复练本知识点'} →</button>`}
        </div>
      </div>` : ''}
    </article>`;
  }

  function renderTopic(group) {
    const { level, lesson, practice } = group;
    const lessonHref = esc(study.remedyHref(lesson.id));
    return `<section data-correction-topic="${esc(lesson.id)}" data-correction-level="${level}" data-topic-exercise="${esc(practice.exercise?.id)}" aria-labelledby="topic-exercise-title">
      <header class="promotion-exam-head">
        <div>
          <p>${promotion.levelNames[level]} · ${status(practice)}</p>
          <h2 id="topic-exercise-title" tabindex="-1">${esc(topicTitle(group))}</h2>
        </div>
        <div class="study-banner-links">
          ${practice.studied ? `<a class="btn-outline" href="${lessonHref}">再看本课</a>` : ''}
          <a class="btn-outline" href="${bookHref}">返回错题本</a>
        </div>
      </header>
      ${practice.question ? renderExercise(practice) : `<div class="quiz-card promotion-result">
        ${practice.studied ? `<button type="button" class="btn-primary btn-sm" id="next-topic-exercise">${practice.hasFresh ? '练一道新变式' : '复练本知识点'} →</button>`
          : `<p>先补习本课的术语和练法，再做巩固题。</p><a class="btn-primary btn-sm" href="${lessonHref}">去补学 →</a>`}
      </div>`}
    </section>`;
  }

  function render(progress, topic) {
    const groups = promotion.mistakeGroups(progress);
    const selected = topic && groups.find(group => group.lesson?.id === topic);
    if (selected) return renderTopic(selected);
    const learnable = groups.filter(group => group.lesson);
    const mastered = learnable.filter(group => group.practice.mastered).length;
    const mistakes = groups.reduce((total, group) => total + group.entries.length, 0);
    return `<section aria-labelledby="mistake-book-title" data-mistake-book>
      <header class="promotion-exam-head">
        <div>
          <h2 id="mistake-book-title" tabindex="-1">考核错题本</h2>
          ${groups.length ? `<p>累计答错 ${mistakes} 次${learnable.length ? ` · 已掌握 ${mastered} / ${learnable.length} 个知识点` : ''}</p>` : ''}
        </div>
        <a class="btn-outline" href="#/practice?tab=quiz&amp;mode=wrong">查看普通练习错题</a>
      </header>
      ${groups.length ? `<div class="mistake-topics">${groups.map(renderGroup).join('')}</div>`
        : `<div class="empty-state"><p>考核交卷后，答错的题会收在这里。</p><a class="btn-outline" href="#/practice?tab=quiz">查看晋级考核 →</a></div>`}
    </section>`;
  }

  function bind(section, refresh) {
    const { correctionLevel: level, correctionTopic: lessonId, topicExercise: exercise } = section.dataset;
    section.addEventListener('click', async event => {
      const button = event.target.closest('button');
      if (!button || button.disabled) return;
      const { topicChoice } = button.dataset;
      if (topicChoice !== undefined) {
        await promotion.answerTopicExercise(level, lessonId, exercise, Number(topicChoice));
      } else if (button.id === 'next-topic-exercise') {
        await promotion.nextTopicExercise(level, lessonId);
      } else {
        return;
      }
      if (!section.isConnected) return;
      refresh();
      document.getElementById(topicChoice !== undefined ? 'topic-answer-result' : 'topic-question-heading')?.focus();
    });
  }

  window.StarmagicMistakes = { render, renderDetails, bind };
})();
