// 화면 전환: #/ 홈 · #/s/과목 목록 · #/c/개념ID 학습 (주소 기반이라 폰의 뒤로가기도 동작)
const SUBJECTS = {
  math: { name: '수학', mark: 'x²', color: 'var(--math)' },
  english: { name: '영어', mark: 'Aa', color: 'var(--english)' },
  korean_history: { name: '한국사', mark: '韓', color: 'var(--khistory)' },
  world_history: { name: '세계사', mark: '世', color: 'var(--whistory)' },
};
const GRADES = ['중1', '중2', '중3', '예비고1'];
const STATUS = { new: '처음', learning: '학습 중', passed: '통과', due: '복습할 때' };
const TODAY_LIMIT = 3; // 하루에 보여줄 개념 수 (짧게!)

const app = document.getElementById('app');
let concepts = [];
let backTo = '#/';

const byId = (id) => concepts.find((c) => c.id === id);
const isPractice = (c) => Array.isArray(c.practice_q) && c.practice_q.length > 0;
const go = (hash) => { location.hash = hash; };

async function loadData() {
  // no-cache: 문제를 고쳐 올리면 폰도 바로 새 자료를 받도록 (바뀌지 않았으면 서버가 304로 짧게 답함)
  const manifest = await fetch('data/manifest.json', { cache: 'no-cache' }).then((r) => r.json());
  const files = await Promise.all(
    manifest.files.map((f) => fetch(f, { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error(`${f} (${r.status})`);
      return r.json();
    }))
  );
  concepts = files.flatMap((f) => f.concepts || []);
}

// 오늘 할 것: 복습 → 이어서 → 새 개념 순서
function todoList() {
  const practice = concepts.filter(isPractice);
  // 과목이 골고루 섞이게: 과목별로 한 개씩 번갈아 뽑는다
  const mix = (list) => {
    const groups = Object.keys(SUBJECTS).map((k) => list.filter((c) => c.subject === k));
    const out = [];
    while (groups.some((g) => g.length)) groups.forEach((g) => g.length && out.push(g.shift()));
    return out;
  };
  const by = (st) => mix(practice.filter((c) => StudyEngine.status(c.id) === st));
  return [
    ...by('due').map((c) => ({ c, kind: '복습' })),
    ...by('learning').map((c) => ({ c, kind: '이어서' })),
    ...by('new').map((c) => ({ c, kind: '새 개념' })),
  ].slice(0, TODAY_LIMIT);
}

function itemHtml(c, kind) {
  const s = SUBJECTS[c.subject];
  const st = StudyEngine.status(c.id);
  const n = StudyEngine.stars(c.id);
  const label = kind || (st === 'passed' ? `${'★'.repeat(n)}${'☆'.repeat(3 - n)}` : STATUS[st]);
  return `
    <li><button class="item" data-go="#/c/${esc(c.id)}" style="--c:${s.color}" type="button">
      <span class="mark">${s.mark}</span>
      <span class="item-text"><b>${esc(c.title)}</b><small>${[c.grade, s.name, c.track || c.unit].filter(Boolean).map(esc).join(' · ')}</small></span>
      <span class="pill ${kind ? 'kind' : st}">${label}</span>
    </button></li>`;
}

function bindGo() {
  app.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));
  app.querySelectorAll('[data-session]').forEach((b) => b.addEventListener('click', () => startSession(b.dataset.session)));
}

// ---------- 과목별 10분 학습 ----------
// 시간이 다 될 때까지 자동으로 이어진다: 복습 → 배울 개념 → 연습 라운드(그 과목 개념 섞어 풀기)
const SESSION_SEC = 10 * 60;
let session = null; // { subject, baseSec, baseAnswered, baseCorrect, last }
let lastSession = null;
let activeSubject = null; // 지금 학습 화면의 과목 (공부 시간 기록용)
const sessionBar = document.getElementById('session-bar');
const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.max(0, sec) % 60).padStart(2, '0')}`;
const elapsedOf = (sess) => StudyEngine.subjectToday(sess.subject).sec - sess.baseSec;

function startSession(subject) {
  const t = StudyEngine.subjectToday(subject);
  session = { subject, baseSec: t.sec, baseAnswered: t.answered, baseCorrect: t.correct, last: null };
  sessionNext();
}

function sessionPick() {
  const list = concepts.filter((c) => c.subject === session.subject && isPractice(c));
  const by = (st) => list.filter((c) => StudyEngine.status(c.id) === st);
  const due = by('due').find((c) => c.id !== session.last);
  if (due) return { c: due, mode: 'review' };
  const learn = [...by('learning'), ...by('new')].find((c) => c.id !== session.last);
  if (learn) return { c: learn, mode: 'learn' };
  const others = list.filter((c) => c.id !== session.last);
  const pool = others.length ? others : list;
  return { c: pool[Math.floor(Math.random() * pool.length)], mode: 'drill' };
}

function sessionNext() {
  if (!session) return go('#/');
  if (elapsedOf(session) >= SESSION_SEC) return endSession();
  const { c, mode } = sessionPick();
  session.last = c.id;
  const hash = `#/c/${c.id}/${mode}`;
  if (location.hash === hash) route(); else go(hash);
}

function endSession() {
  if (!session) return go('#/');
  StudyEngine.flush();
  lastSession = session;
  session = null;
  updateBar();
  go('#/done');
}

function updateBar() {
  if (!session) {
    sessionBar.hidden = true;
    document.body.classList.remove('has-session');
    return;
  }
  const el = elapsedOf(session);
  const s = SUBJECTS[session.subject];
  const over = el >= SESSION_SEC;
  sessionBar.hidden = false;
  document.body.classList.add('has-session');
  sessionBar.style.setProperty('--c', s.color);
  sessionBar.innerHTML = `
    <div class="sb-inner">
      <span class="sb-name">${s.name} 10분 학습</span>
      <span class="sb-time">${over ? '10분 완료!' : `${mmss(SESSION_SEC - el)} 남음`}</span>
      <button class="sb-end" type="button">${over ? '마무리 ▶' : '그만하기'}</button>
    </div>
    <div class="sb-track"><i style="width:${Math.min(100, (el / SESSION_SEC) * 100)}%"></i></div>`;
  sessionBar.querySelector('.sb-end').onclick = endSession;
}

// 1초마다: 학습 화면을 보고 있으면 그 과목 시간에 1초 더하기
setInterval(() => {
  if (activeSubject && document.visibilityState === 'visible') StudyEngine.addTime(activeSubject, 1);
  if (session) updateBar();
}, 1000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') StudyEngine.flush(); });

function viewSessionDone() {
  const sess = lastSession;
  if (!sess) return go('#/');
  const s = SUBJECTS[sess.subject];
  const t = StudyEngine.subjectToday(sess.subject);
  const el = t.sec - sess.baseSec;
  const answered = t.answered - sess.baseAnswered;
  const correct = t.correct - sess.baseCorrect;
  const nextSubj = Object.keys(SUBJECTS).find((k) => k !== sess.subject && StudyEngine.subjectToday(k).sec < SESSION_SEC);
  app.innerHTML = `
    <div class="done session-done" style="--c:${s.color}">
      <div class="lv-badge">${s.name}</div>
      <h1>${el >= SESSION_SEC ? `${s.name} 10분 완료!` : `${s.name} ${Math.max(1, Math.round(el / 60))}분 공부했어요`}</h1>
      <div class="done-stats">
        <div><b>${mmss(el)}</b><span>공부 시간</span></div>
        <div><b>${answered}</b><span>푼 문제</span></div>
        <div><b>${answered ? Math.round((correct / answered) * 100) : 0}%</b><span>정답률</span></div>
      </div>
      <p class="done-note">오늘 ${s.name} 총 ${Math.floor(t.sec / 60)}분 · 오늘 목표 ${subjectsDone()}/${Object.keys(SUBJECTS).length} 과목 완료</p>
      ${nextSubj ? `<button class="btn soft next-subj" data-session="${nextSubj}" type="button" style="--c:${SUBJECTS[nextSubj].color}">다음은 ${SUBJECTS[nextSubj].name} 10분 어때요?</button>` : '<p class="done-goal">오늘 네 과목 모두 끝! 정말 잘했어요</p>'}
    </div>
    <div class="actionbar" style="--c:${s.color}">
      <button class="btn soft narrow" data-go="#/" type="button">홈</button>
      <button class="btn" data-session="${sess.subject}" type="button">${s.name} 10분 더</button>
    </div>`;
  bindGo();
}

const subjectsDone = () => Object.keys(SUBJECTS).filter((k) => StudyEngine.subjectToday(k).sec >= SESSION_SEC).length;

function goalRows() {
  return Object.entries(SUBJECTS).map(([k, s]) => {
    const sec = StudyEngine.subjectToday(k).sec;
    const done = sec >= SESSION_SEC;
    return `
      <div class="goal-row" style="--c:${s.color}">
        <span class="mark">${s.mark}</span>
        <div class="goal-mid">
          <div class="goal-top"><b>${s.name}</b><span class="muted">${done ? '완료 ✓' : `${Math.floor(sec / 60)}분 / 10분`}</span></div>
          <span class="bar"><i style="width:${Math.min(100, (sec / SESSION_SEC) * 100)}%"></i></span>
        </div>
        <button class="btn goal-btn ${done ? 'soft' : ''}" data-session="${k}" type="button">${done ? '더 하기' : '시작'}</button>
      </div>`;
  }).join('');
}

// ---------- 홈 ----------
function viewHome() {
  backTo = '#/';
  const todo = todoList();
  const date = new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' });
  const doneN = subjectsDone();
  const total = Object.keys(SUBJECTS).length;

  app.innerHTML = `
    <header class="hero">
      <p class="muted">${date}</p>
      <h1>${doneN === total ? '오늘 목표 달성!<br>정말 잘했어요' : '오늘은 과목별로<br>10분씩 해볼까요?'}</h1>
    </header>

    <section class="card today">
      <div class="today-head">
        <div><b>오늘의 목표</b><span class="muted"> · 과목별 10분 (${doneN}/${total} 완료)</span></div>
        <div class="streak-num"><b>${StudyEngine.streak()}</b><span>일 연속</span></div>
      </div>
      <div class="goals">${goalRows()}</div>
      <div class="week">${StudyEngine.week().map((w) => `
        <span class="${w.active ? 'on' : ''} ${w.today ? 'today' : ''}"><i></i>${w.label}</span>`).join('')}</div>
    </section>

    <section>
      <div class="sec-head"><h2>오늘 할 것</h2><span class="muted">${todo.length}개</span></div>
      ${todo.length
        ? `<ul class="list">${todo.map(({ c, kind }) => itemHtml(c, kind)).join('')}</ul>
           <button class="btn start" data-go="#/c/${esc(todo[0].c.id)}" type="button">바로 시작</button>`
        : `<div class="card empty">오늘 할 일을 모두 끝냈어요.<br>푹 쉬고 내일 만나요!</div>`}
    </section>

    <section>
      <h2>과목</h2>
      <div class="subjects">${Object.entries(SUBJECTS).map(([key, s]) => {
        const list = concepts.filter((c) => c.subject === key);
        const done = list.filter((c) => ['passed', 'due'].includes(StudyEngine.status(c.id))).length;
        return `
          <button class="subject" data-go="#/s/${key}" style="--c:${s.color}" type="button">
            <span class="mark">${s.mark}</span>
            <b>${s.name}</b>
            <span class="bar"><i style="width:${list.length ? (done / list.length) * 100 : 0}%"></i></span>
            <small class="muted">${done}/${list.length} 통과</small>
          </button>`;
      }).join('')}</div>
    </section>

    <section>
      <h2>도구</h2>
      <ul class="list">
        <li><button class="item" data-go="#/ai" style="--c:var(--accent)" type="button">
          <span class="mark">AI</span>
          <span class="item-text"><b>AI 연결</b><small>${AI.connected() ? `연결됨 · ${esc(AI.label())}` : 'Claude · Gemini · GPT 키를 넣으면 AI 선생님이 켜져요'}</small></span>
          <span class="pill ${AI.connected() ? 'passed' : ''}">${AI.connected() ? '켜짐' : '꺼짐'}</span>
        </button></li>
        <li><a class="item" href="review.html" style="--c:var(--muted)">
          <span class="mark">✓</span>
          <span class="item-text"><b>문제 점검표</b><small>선생님 · 부모님용: 모든 문제와 정답 확인</small></span>
        </a></li>
      </ul>
    </section>`;
  bindGo();
}

// ---------- AI 연결 설정 ----------
function viewAI() {
  let saved = AI.settings();
  let provider = saved?.provider || 'claude';

  const draw = (msg = '') => {
    const P = AI.PROVIDERS[provider];
    const same = saved?.provider === provider;
    app.innerHTML = `
      <div class="page-head"><button class="icon-btn" data-go="#/" type="button" aria-label="홈으로">←</button></div>
      <p class="eyebrow">도구</p>
      <h1>AI 연결</h1>
      <p class="muted">원하는 AI의 API 키를 넣으면 AI 기능이 켜져요. 넣지 않아도 앱은 그대로 쓸 수 있어요.</p>

      <div class="card ai-benefits">
        <b>AI를 연결하면</b>
        <ul>
          <li><b>떠올려 쓰기 AI 선생님</b> · 학생이 쓴 글을 읽고 잘한 점, 빠진 점, 헷갈린 점을 쉬운 말로 알려줘요</li>
          <li><b>문제 AI 점검</b> · 점검표에서 조건 누락, 어색한 표현, 사실 오류를 한 번 더 찾아줘요</li>
          <li><b>다음 단계: 역사 추가 문제</b> · 검수한 자료로 새 문제를 만들고 자동 점검해요</li>
        </ul>
        <p class="small muted">수학 · 영어 생성기 문제는 프로그램이 정답을 직접 계산해 점검하므로 AI 없이도 정확해요.</p>
      </div>

      <h2>AI 고르기</h2>
      <div class="chips">${Object.entries(AI.PROVIDERS).map(([k, p]) => `
        <button class="mchip ${k === provider ? 'on' : ''}" data-provider="${k}" type="button">${p.name} <small>${p.company}</small></button>`).join('')}</div>
      <label class="field"><span>모델</span>
        <input id="ai-model" list="ai-models" value="${esc(same ? saved.model : P.models[0])}" autocomplete="off" autocapitalize="off" />
        <datalist id="ai-models">${P.models.map((m) => `<option value="${m}">`).join('')}</datalist>
      </label>
      <label class="field"><span>API 키</span>
        <input id="ai-key" type="password" value="${esc(same ? saved.key : '')}" placeholder="키를 붙여 넣으세요" autocomplete="off" />
      </label>
      <p class="small muted">키 발급: <a href="${P.site}" target="_blank" rel="noopener">${P.site.replace('https://', '')}</a> · 처음 쓰면 월 사용 한도를 꼭 정해 두세요.</p>
      <div class="ai-msg">${msg}</div>
      <div class="card note-card small">
        <b>키 보관 안내</b><br>키는 이 기기의 브라우저에만 저장되고, 고른 AI 회사로만 보내져요.
        여러 사람이 함께 쓰는 기기에서는 쓰지 말고, 다 쓰면 '연결 끊기'를 눌러 주세요.
      </div>
      <div class="actionbar">
        <button class="btn soft narrow" data-act="clear" type="button" ${AI.connected() ? '' : 'disabled'}>연결 끊기</button>
        <button class="btn" data-act="save" type="button">저장하고 연결 확인</button>
      </div>`;
    bindGo();
    app.querySelectorAll('[data-provider]').forEach((b) => b.addEventListener('click', () => { provider = b.dataset.provider; draw(); }));
    app.querySelector('[data-act="clear"]').addEventListener('click', () => { AI.clear(); go('#/'); });
    app.querySelector('[data-act="save"]').addEventListener('click', async (e) => {
      const key = app.querySelector('#ai-key').value.trim();
      const model = app.querySelector('#ai-model').value.trim() || P.models[0];
      if (!key) return draw('<p class="rv-issue">API 키를 넣어 주세요.</p>');
      AI.save({ provider, model, key });
      e.target.disabled = true;
      e.target.textContent = '확인하는 중…';
      try {
        const reply = await AI.test();
        saved = AI.settings();
        draw(`<p class="ok-text"><b>연결됐어요!</b> AI의 답: “${esc(reply.slice(0, 40))}”</p>`);
      } catch (err) {
        AI.clear(); // 잘못된 키는 남기지 않는다
        draw(`<p class="rv-issue">연결하지 못했어요: ${esc(err.message)}</p>`);
      }
    });
  };
  draw();
}

// ---------- 과목별 목록 ----------
function viewSubject(key) {
  const s = SUBJECTS[key];
  if (!s) return go('#/');
  backTo = `#/s/${key}`;
  const list = concepts.filter((c) => c.subject === key);
  // 학년이 있으면 학년별로, 없으면(한국사 · 세계사) 단원별로 묶는다
  const section = (title, items) => (items.length ? `<section><h2>${esc(title)}</h2><ul class="list">${items.map((c) => itemHtml(c)).join('')}</ul></section>` : '');
  const byGrade = GRADES.map((g) => section(g, list.filter((c) => c.grade === g))).join('');
  const noGrade = list.filter((c) => !c.grade);
  const tracks = [...new Set(noGrade.map((c) => c.track || '기타'))];
  const groups = byGrade + tracks.map((t) => section(t, noGrade.filter((c) => (c.track || '기타') === t))).join('');

  app.innerHTML = `
    <div class="page-head"><button class="icon-btn" data-go="#/" type="button" aria-label="홈으로">←</button></div>
    <p class="eyebrow" style="color:${s.color}">과목</p>
    <h1>${s.name}</h1>
    <div class="card subject-session" style="--c:${s.color}">
      <div><b>오늘 ${s.name}</b> <span class="muted">${Math.floor(StudyEngine.subjectToday(key).sec / 60)}분 / 10분</span>
        <span class="bar"><i style="width:${Math.min(100, (StudyEngine.subjectToday(key).sec / SESSION_SEC) * 100)}%"></i></span></div>
      <button class="btn" data-session="${key}" type="button">10분 학습 시작</button>
    </div>
    ${groups || '<p class="muted">아직 등록된 개념이 없어요.</p>'}`;
  bindGo();
}

// ---------- 개념 학습 ----------
function viewConcept(id, modeOverride) {
  const c = byId(id);
  if (!c) return go('#/');
  const s = SUBJECTS[c.subject];
  // 10분 학습 중 다른 과목을 열면 학습은 끝낸다
  if (session && session.subject !== c.subject) endSession();
  activeSubject = c.subject;
  if (!s || !isPractice(c)) {
    app.innerHTML = `
      <div class="page-head"><button class="icon-btn" data-go="${backTo}" type="button" aria-label="뒤로">←</button></div>
      <h1>${esc(c.title)}</h1><p class="muted">아직 문제가 준비되지 않은 개념이에요.</p>`;
    bindGo();
    return;
  }
  Lesson.start(c, app, {
    mode: ['learn', 'review', 'drill'].includes(modeOverride) ? modeOverride : StudyEngine.status(id) === 'due' ? 'review' : 'learn',
    color: s.color,
    findCard: byId,
    openCard: (next) => go(`#/c/${next}`),
    onExit: () => (session ? endSession() : go(backTo)),
    onNext: () => {
      if (session) return sessionNext(); // 10분 학습: 시간이 남았으면 자동으로 다음 것
      const next = todoList().find((x) => x.c.id !== id);
      go(next ? `#/c/${next.c.id}` : '#/');
    },
  });
}

function route() {
  const [, view, arg, extra] = (location.hash || '#/').split('/');
  window.scrollTo(0, 0);
  activeSubject = null;
  if (view === 'c') return viewConcept(decodeURIComponent(arg || ''), extra);
  // 학습 화면을 떠나 다른 화면으로 가면 10분 학습은 끝 (결과 화면 제외)
  if (session && view !== 'done') endSession();
  if (view === 'done') return viewSessionDone();
  if (view === 'ai') return viewAI();
  if (view === 's') return viewSubject(arg);
  viewHome();
}

window.addEventListener('hashchange', route);
loadData()
  .then(route)
  .catch((err) => {
    app.innerHTML = `
      <h1>데이터를 불러오지 못했어요</h1>
      <p class="muted">${esc(err.message)}</p>
      <p>index.html을 더블클릭으로 열었다면, 폴더에서 <code>python -m http.server 8000</code> 실행 후 http://localhost:8000 으로 접속하세요.</p>`;
  });
