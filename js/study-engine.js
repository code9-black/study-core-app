// 이해도 체크 기록 + 복습 주기 계산.
// 지금은 단순 규칙(알겠다 3일 / 헷갈린다 1일 / 모르겠다 당일, 연속 '알겠다'면 간격 2배).
// Phase 4에서 nextInterval()만 FSRS로 교체하면 나머지 코드는 그대로 쓸 수 있다.
const StudyEngine = (() => {
  const KEY = 'studycore.v1';
  const DAY = 24 * 60 * 60 * 1000;

  const RATINGS = {
    know: { label: '알겠다', baseDays: 3 },
    confused: { label: '헷갈린다', baseDays: 1 },
    dont: { label: '모르겠다', baseDays: 0 },
  };

  function load() {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || {};
    } catch {
      return {};
    }
  }

  function save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  function get(id) {
    return load()[id] || null;
  }

  function nextInterval(prev, rating) {
    if (rating !== 'know') return RATINGS[rating].baseDays;
    if (prev && prev.rating === 'know' && prev.intervalDays > 0) return prev.intervalDays * 2;
    return RATINGS.know.baseDays;
  }

  function rate(id, rating) {
    const data = load();
    const prev = data[id];
    const now = Date.now();
    const intervalDays = nextInterval(prev, rating);
    data[id] = {
      rating,
      intervalDays,
      lastReviewed: now,
      due: now + intervalDays * DAY,
      reviewCount: (prev?.reviewCount || 0) + 1,
      history: [...(prev?.history || []), { rating, at: now }].slice(-50),
    };
    save(data);
    return data[id];
  }

  // 한 번도 안 본 개념 또는 복습일이 지난 개념
  function isDue(id) {
    const rec = get(id);
    return !rec || rec.due <= Date.now();
  }

  return { RATINGS, get, rate, isDue };
})();
