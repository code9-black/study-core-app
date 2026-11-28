// 학습 기록: 상태(처음/학습 중/통과/복습할 때), 도전 횟수, 틀린 답 메모, 하루 기록, 연속 학습일.
// 복습 간격은 통과할 때마다 1 → 3 → 7 → 14 → 30일. 복습 중 틀리면 1일부터 다시.
// Phase 4에서 markPassed()의 간격 계산만 FSRS로 바꾸면 된다.
const StudyEngine = (() => {
  const KEY = 'studycore.v2';
  const DAY = 24 * 60 * 60 * 1000;
  const INTERVALS = [1, 3, 7, 14, 30];
  const DAILY_GOAL = 2;

  let db = load();

  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d && d.cards && d.days) return d;
    } catch {}
    return { cards: {}, days: {} };
  }
  const save = () => localStorage.setItem(KEY, JSON.stringify(db));
  const dayKey = (t = Date.now()) => new Date(t).toLocaleDateString('sv-SE');
  const day = () => (db.days[dayKey()] ||= { answered: 0, correct: 0, passed: 0 });
  const card = (id) =>
    (db.cards[id] ||= { status: 'new', attempts: 0, correct: 0, reviewCount: 0, due: null, passedAt: null, wrongLog: [] });

  // 과목별 하루 기록: 공부한 시간(초) · 푼 문제 · 맞힌 문제
  const subj = (subject) => ((day().subj ||= {})[subject] ||= { sec: 0, answered: 0, correct: 0 });

  function recordAnswer(id, qid, ok, given, subject) {
    const c = card(id);
    c.attempts++;
    if (ok) c.correct++;
    else c.wrongLog = [...c.wrongLog, { qid, given, at: Date.now() }].slice(-20);
    if (c.status === 'new') c.status = 'learning';
    const d = day();
    d.answered++;
    if (ok) d.correct++;
    if (subject) {
      const sj = subj(subject);
      sj.answered++;
      if (ok) sj.correct++;
    }
    save();
  }

  // 공부 시간: 화면을 보고 있는 동안 1초씩 더한다 (자주 저장하지 않도록 5초마다 저장)
  let unsaved = 0;
  function addTime(subject, sec = 1) {
    subj(subject).sec += sec;
    unsaved += sec;
    if (unsaved >= 5) { save(); unsaved = 0; }
  }
  const subjectToday = (subject) => ({ sec: 0, answered: 0, correct: 0, ...(db.days[dayKey()]?.subj?.[subject] || {}) });

  // clean: 이번 세션에서 한 번도 안 틀렸는지
  function markPassed(id, clean) {
    const c = card(id);
    const wasPassed = c.status === 'passed';
    c.reviewCount = wasPassed && !clean ? 1 : c.reviewCount + 1;
    c.status = 'passed';
    c.passedAt = Date.now();
    c.due = Date.now() + INTERVALS[Math.min(c.reviewCount - 1, INTERVALS.length - 1)] * DAY;
    day().passed++;
    save();
    return c;
  }

  // 별: 통과 · 도전 · 떠올리기 (최고 기록 유지)
  function setStars(id, n) {
    const c = card(id);
    c.stars = Math.max(c.stars || 0, n);
    save();
  }
  const stars = (id) => db.cards[id]?.stars || 0;

  // 난이도 (0 기본 · 1 응용 · 2 도전) — 학생이 고른 단계를 기억
  const level = (id) => db.cards[id]?.level || 0;
  function setLevel(id, n) {
    card(id).level = n;
    save();
  }

  // 떠올려 쓰기 기록 (나중에 AI 피드백 · 자료 보충에 활용)
  function saveRecall(id, text, found, total) {
    const c = card(id);
    c.recalls = [...(c.recalls || []), { text, found, total, at: Date.now() }].slice(-5);
    save();
  }

  function status(id) {
    const c = db.cards[id];
    if (!c) return 'new';
    if (c.status === 'passed' && c.due <= Date.now()) return 'due';
    return c.status;
  }

  function streak() {
    let n = 0;
    let t = Date.now();
    if (!db.days[dayKey(t)]?.answered) t -= DAY; // 오늘 아직 안 했어도 어제까지의 연속은 유지
    while (db.days[dayKey(t)]?.answered) { n++; t -= DAY; }
    return n;
  }

  function week() {
    return Array.from({ length: 7 }, (_, i) => {
      const t = Date.now() - (6 - i) * DAY;
      return { label: '일월화수목금토'[new Date(t).getDay()], active: (db.days[dayKey(t)]?.answered || 0) > 0, today: i === 6 };
    });
  }

  const today = () => ({ ...(db.days[dayKey()] || { answered: 0, correct: 0, passed: 0 }), goal: DAILY_GOAL });

  return {
    recordAnswer, markPassed, setStars, stars, level, setLevel, saveRecall, status, streak, week, today,
    addTime, subjectToday, flush: () => { save(); unsaved = 0; },
  };
})();
