(() => {
  const practice = window.STARMAGIC_PRACTICE;
  if (!practice) return;
  const { questions, promotionVariants = [], correctionVariants = [] } = practice;
  const plan = window.STARMAGIC_DATA?.studyPlan;
  const lessons = new Map((plan?.lessons || []).map(lesson => [lesson.id, lesson]));
  const reviewLessons = new Map([
    ...Object.entries(plan?.reviewExtraLessons || {}),
    ...[...lessons.values()].flatMap(lesson => lesson.questions.map(id => [id, lesson.id]))
  ]);

  const levelNames = Object.freeze({ L1: '星象学徒', L2: '仪轨术士', L3: '秘典宗师' });
  const levels = Object.freeze(Object.keys(levelNames));
  const questionCount = 10;
  const passScore = 80;
  const storagePrefix = 'starmagic-promotion-v1:';
  const questionsById = new Map(questions.map(question => [question.id, question]));
  // Original bank IDs remain valid for attempts begun before the variant bank was added.
  const examQuestionsById = new Map(questionsById);
  for (const variant of promotionVariants) examQuestionsById.set(variant.id, variant);
  const correctionsByLesson = new Map();
  for (const variant of correctionVariants) {
    if (!correctionsByLesson.has(variant.lessonId)) correctionsByLesson.set(variant.lessonId, []);
    correctionsByLesson.get(variant.lessonId).push(variant);
  }
  const pendingStorage = new Map();

  function validScore(score) {
    return Number.isInteger(score) && score >= 0 && score <= 100 ? score : null;
  }

  function validAnswer(question, choice) {
    return Number.isInteger(choice) && choice >= 0 && choice < question?.options.length;
  }

  function validReview(review) {
    return Array.isArray(review?.questionIds) && Array.isArray(review.mistakes) && review.mistakes.every(mistake =>
      mistake && Number.isInteger(mistake.number) && ['id', 'prompt', 'chosen', 'expected', 'explanation'].every(key => typeof mistake[key] === 'string')
    );
  }

  function latestReview(history) {
    const latest = history.at(-1);
    return latest ? { questionIds: latest.questionIds, mistakes: latest.mistakes } : null;
  }

  function read(level) {
    let saved = pendingStorage.get(level);
    if (!saved) {
      try { saved = JSON.parse(localStorage.getItem(storagePrefix + level)); } catch {}
    }
    const lastScore = validScore(saved?.lastScore);
    const bestScore = validScore(saved?.bestScore);
    const history = Array.isArray(saved?.history) ? saved.history.filter(round =>
      validReview(round) && validScore(round.score) !== null && (round.submittedAt === null || Number.isFinite(round.submittedAt))
    ) : [];
    if (!history.length && lastScore !== null && validReview(saved?.lastReview)) {
      history.push({ ...saved.lastReview, score: lastScore, submittedAt: null });
    }
    const attempt = saved?.attempt;
    const ids = attempt?.questionIds;
    const validAttempt = typeof attempt?.id === 'string' &&
      Array.isArray(ids) && ids.length === questionCount && new Set(ids).size === questionCount &&
      ids.every(id => examQuestionsById.get(id)?.level === level);

    return {
      lastScore,
      bestScore,
      lastReview: latestReview(history),
      history,
      remediation: saved?.remediation && typeof saved.remediation === 'object' ? saved.remediation : {},
      attempt: validAttempt ? {
        id: attempt.id,
        questionIds: ids,
        answers: Object.fromEntries(ids
          .filter(id => validAnswer(examQuestionsById.get(id), attempt.answers?.[id]))
          .map(id => [id, attempt.answers[id]]))
      } : null
    };
  }

  function progress() {
    const records = Object.fromEntries(levels.map(level => [level, read(level)]));
    let passed = 0;
    while (passed < levels.length && (records[levels[passed]].bestScore ?? -1) >= passScore) passed++;
    return { records, passed, unlocked: levels.slice(0, passed + 1) };
  }

  function canStart(level, current = progress()) {
    if (!current.unlocked.includes(level)) return false;
    const passed = (current.records[level].bestScore ?? -1) >= passScore;
    return passed || Boolean(window.StarmagicStudy?.stageProgress(level).ready);
  }

  async function update(level, change) {
    if (!levels.includes(level)) return null;
    const key = storagePrefix + level;
    const apply = () => {
      const current = progress();
      if (!current.unlocked.includes(level)) return null;
      const record = current.records[level];
      const next = change(record, current);
      if (!next) return record;
      try {
        const { lastReview, ...saved } = next;
        localStorage.setItem(key, JSON.stringify(saved));
        pendingStorage.delete(level);
      } catch {
        pendingStorage.set(level, next);
      }
      return next;
    };
    return navigator.locks ? navigator.locks.request(key, apply) : apply();
  }

  function shuffle(items) {
    const shuffled = [...items];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  function attemptId() {
    return globalThis.crypto?.randomUUID?.() ?? String(Date.now() + Math.random());
  }

  function sampleVariants(level, previousIds) {
    const pool = promotionVariants.filter(question => question.level === level);
    if (pool.length < questionCount) return [];

    const previous = new Set(previousIds);
    const freshFirst = items => shuffle(items).sort((a, b) => Number(previous.has(a.id)) - Number(previous.has(b.id)));
    const byLesson = new Map();
    for (const question of pool) {
      if (!byLesson.has(question.lessonId)) byLesson.set(question.lessonId, []);
      byLesson.get(question.lessonId).push(question);
    }
    const firstPass = shuffle(byLesson.values()).slice(0, questionCount).map(group => freshFirst(group)[0]);
    const used = new Set(firstPass.map(question => question.id));
    const remaining = freshFirst(pool.filter(question => !used.has(question.id)));
    return shuffle([...firstPass, ...remaining.slice(0, questionCount - firstPass.length)]).map(question => question.id);
  }

  function begin(level) {
    return update(level, (record, current) => {
      if (record.attempt || !canStart(level, current)) return null;
      const questionIds = sampleVariants(level, record.lastReview?.questionIds);
      if (!questionIds.length) return null;
      return {
        ...record,
        attempt: { id: attemptId(), questionIds, answers: {} }
      };
    });
  }

  function answer(level, attemptId, questionId, choice) {
    return update(level, record => {
      const attempt = record.attempt;
      if (!attempt || attempt.id !== attemptId || !attempt.questionIds.includes(questionId)) return null;
      if (!validAnswer(examQuestionsById.get(questionId), choice)) return null;
      attempt.answers[questionId] = choice;
      return record;
    });
  }

  function submit(level, attemptId) {
    return update(level, record => {
      const attempt = record.attempt;
      if (!attempt || attempt.id !== attemptId || Object.keys(attempt.answers).length !== questionCount) return null;
      const mistakes = [];
      for (const [index, id] of attempt.questionIds.entries()) {
        const question = examQuestionsById.get(id);
        const selected = attempt.answers[id];
        if (selected === question.answer) continue;
        mistakes.push({
          id,
          number: index + 1,
          lessonId: lessonForMistake(question, level)?.id,
          prompt: question.prompt,
          chosen: question.options[selected],
          expected: question.options[question.answer],
          explanation: question.explanation
        });
      }
      const score = Math.round(100 * (questionCount - mistakes.length) / questionCount);
      const history = [...record.history, { questionIds: attempt.questionIds, mistakes, score, submittedAt: Date.now() }];
      const remediation = { ...record.remediation };
      for (const { lessonId } of mistakes) {
        if (lessonId && Object.hasOwn(remediation, lessonId)) {
          remediation[lessonId] = { studied: false, seen: remediation[lessonId]?.seen, exercise: null };
        }
      }
      return {
        lastScore: score,
        bestScore: Math.max(record.bestScore ?? 0, score),
        lastReview: latestReview(history),
        history,
        remediation,
        attempt: null
      };
    });
  }

  function lessonForMistake(mistake, level) {
    const assigned = lessons.get(mistake.lessonId);
    if (assigned?.level === level) return assigned;
    const reviewLesson = lessons.get(reviewLessons.get(mistake.id));
    return reviewLesson?.level === level ? reviewLesson : null;
  }

  function hasLessonMistakes(level, lessonId, record = read(level)) {
    return record.history.some(round => round.mistakes.some(mistake => lessonForMistake(mistake, level)?.id === lessonId));
  }

  function topicProgress(record, lessonId) {
    const pool = correctionsByLesson.get(lessonId) || [];
    const saved = record.remediation[lessonId];
    const studied = saved?.studied === true;
    const seen = Array.isArray(saved?.seen) ? saved.seen.filter(id => typeof id === 'string') : [];
    const question = studied ? pool.find(item => item.id === saved.exercise?.questionId) : null;
    const exercise = question && typeof saved.exercise.id === 'string' ? {
      id: saved.exercise.id,
      questionId: question.id,
      choice: validAnswer(question, saved.exercise.choice) ? saved.exercise.choice : null,
      repeat: saved.exercise.repeat === true
    } : null;
    return {
      studied, seen, exercise, question: exercise ? question : null,
      mastered: Boolean(exercise && exercise.choice === question.answer),
      hasFresh: pool.some(item => !seen.includes(item.id))
    };
  }

  function mistakeGroups(current = progress()) {
    const groups = new Map();
    for (const level of levels) {
      const record = current.records[level];
      for (const [index, round] of record.history.entries()) {
        for (const mistake of round.mistakes) {
          const lesson = lessonForMistake(mistake, level);
          const key = lesson?.id || `${level}-unassigned`;
          if (!groups.has(key)) {
            groups.set(key, { key, lesson, level, entries: [], practice: lesson ? topicProgress(record, lesson.id) : null });
          }
          groups.get(key).entries.push({ mistake, round: index + 1, score: round.score, submittedAt: round.submittedAt });
        }
      }
    }
    for (const group of groups.values()) group.entries.reverse();
    return [...groups.values()].sort((a, b) => Number(Boolean(a.practice?.mastered)) - Number(Boolean(b.practice?.mastered)) ||
      (b.entries[0].submittedAt ?? 0) - (a.entries[0].submittedAt ?? 0));
  }

  function updateTopic(level, lessonId, change) {
    return update(level, record => {
      if (lessons.get(lessonId)?.level !== level || !hasLessonMistakes(level, lessonId, record)) return null;
      const next = change(topicProgress(record, lessonId));
      return next ? { ...record, remediation: { ...record.remediation, [lessonId]: next } } : null;
    });
  }

  function pickTopicExercise(lessonId, state) {
    if (state.mastered || state.exercise?.choice === null) return null;
    const pool = correctionsByLesson.get(lessonId) || [];
    const fresh = pool.find(question => !state.seen.includes(question.id));
    const questionId = fresh?.id ?? state.seen.find(id => pool.some(question => question.id === id));
    if (!questionId) return null;
    return {
      studied: true,
      seen: [...state.seen.filter(id => id !== questionId), questionId],
      exercise: { id: attemptId(), questionId, choice: null, repeat: !fresh }
    };
  }

  function finishTopicStudy(level, lessonId) {
    return updateTopic(level, lessonId, state => {
      if (!window.StarmagicStudy?.lessonComplete(lessonId)) return null;
      return pickTopicExercise(lessonId, state);
    });
  }

  function nextTopicExercise(level, lessonId) {
    return updateTopic(level, lessonId, state => state.studied ? pickTopicExercise(lessonId, state) : null);
  }

  function answerTopicExercise(level, lessonId, exerciseId, choice) {
    return updateTopic(level, lessonId, state => {
      const { studied, seen, exercise, question } = state;
      if (!exercise || exercise.id !== exerciseId || exercise.choice !== null || !validAnswer(question, choice)) return null;
      return { studied, seen, exercise: { ...exercise, choice } };
    });
  }

  window.StarmagicPromotion = {
    levels, levelNames, questionCount, passScore, storagePrefix, questionsById, examQuestionsById,
    progress, canStart, begin, answer, submit, lessonForMistake, hasLessonMistakes, mistakeGroups,
    topicProgress, finishTopicStudy, nextTopicExercise, answerTopicExercise
  };
})();

