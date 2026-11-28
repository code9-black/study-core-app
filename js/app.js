// 화면 전환과 전체 흐름: 홈(학년·과목 선택) → 개념 목록 → 개념 상세 + 이해도 체크
const SUBJECTS = {
  math: { name: '수학', desc: '공식 · 원리 · 예제 · 실수', color: 'var(--math)', renderer: () => MathRenderer },
  english: { name: '영어', desc: '규칙 · 패턴 · 예문 · 비교', color: 'var(--english)', renderer: () => EnglishRenderer },
  history: { name: '국사', desc: '타임라인 · 인과관계 · 키워드', color: 'var(--history)', renderer: () => HistoryRenderer },
};
const GRADES = ['전체', '중1', '중2', '중3', '예비고1'];

const state = { concepts: [], grade: '전체' };
const app = document.getElementById('app');

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

async function loadData() {
  const manifest = await fetch('data/manifest.json').then((r) => r.json());
  const files = await Promise.all(
    manifest.files.map((f) =>
      fetch(f).then((r) => {
        if (!r.ok) throw new Error(`${f} (${r.status})`);
        return r.json();
      })
    )
  );
  state.concepts = files.flatMap((f) => f.concepts || []);
}

function visible(subject) {
  return state.concepts.filter((c) => (!subject || c.subject === subject) && (state.grade === '전체' || c.grade === state.grade));
}

function statusBadge(id) {
  const rec = StudyEngine.get(id);
  if (!rec) return '<span class="badge">처음</span>';
  const due = rec.due <= Date.now() ? ' · 복습할 때' : '';
  return `<span class="badge ${rec.rating}">${StudyEngine.RATINGS[rec.rating].label}${due}</span>`;
}

// ---------- 화면: 홈 ----------
function showHome() {
  const dueList = visible().filter((c) => StudyEngine.isDue(c.id));
  app.innerHTML = `
    <h1>무엇을 공부할까?</h1>
    <p class="muted">학년을 고르고 과목을 선택하세요.</p>
    <div class="chips">
      ${GRADES.map((g) => `<button class="chip ${g === state.grade ? 'active' : ''}" data-grade="${g}" type="button">${g}</button>`).join('')}
    </div>
    <div class="subject-grid">
      ${Object.entries(SUBJECTS).map(([key, s]) => {
        const list = visible(key);
        const known = list.filter((c) => StudyEngine.get(c.id)?.rating === 'know').length;
        const pct = list.length ? Math.round((known / list.length) * 100) : 0;
        return `
          <button class="subject-card" data-subject="${key}" style="--c:${s.color}" type="button">
            <div class="name">${s.name}</div>
            <div class="desc">${s.desc}</div>
            <div class="stat">개념 ${list.length}개 · 알겠다 ${known}개</div>
            <div class="progress"><span style="width:${pct}%"></span></div>
          </button>`;
      }).join('')}
    </div>
    <div class="review-box">
      <strong>오늘 볼 개념 ${dueList.length}개</strong>
      <span class="muted">(처음 보는 개념 + 복습일이 된 개념)</span>
      ${dueList.length ? `<ul class="concept-list" style="margin-top:10px">${dueList.map(itemHtml).join('')}</ul>` : '<p class="muted">오늘 할 복습을 모두 마쳤어요!</p>'}
    </div>`;

  app.querySelectorAll('[data-grade]').forEach((b) =>
    b.addEventListener('click', () => { state.grade = b.dataset.grade; showHome(); })
  );
  app.querySelectorAll('[data-subject]').forEach((b) =>
    b.addEventListener('click', () => showList(b.dataset.subject))
  );
  bindItems();
}

// ---------- 화면: 개념 목록 ----------
function itemHtml(c) {
  return `
    <li><button class="concept-item" data-id="${esc(c.id)}" type="button">
      <span><strong>${esc(c.title)}</strong><br><span class="meta">${esc(c.grade)} · ${esc(SUBJECTS[c.subject]?.name)} · ${esc(c.unit)}</span></span>
      ${statusBadge(c.id)}
    </button></li>`;
}

function bindItems(back) {
  app.querySelectorAll('[data-id]').forEach((b) =>
    b.addEventListener('click', () => showConcept(b.dataset.id, back))
  );
}

function showList(subject) {
  const s = SUBJECTS[subject];
  const list = visible(subject);
  app.innerHTML = `
    <button class="back" type="button">← 처음으로</button>
    <h1 style="color:${s.color}">${s.name}</h1>
    <p class="muted">${state.grade} · 개념 ${list.length}개</p>
    ${list.length ? `<ul class="concept-list">${list.map(itemHtml).join('')}</ul>` : '<p class="muted">이 학년에는 아직 등록된 개념이 없어요.</p>'}`;
  app.querySelector('.back').addEventListener('click', showHome);
  bindItems(() => showList(subject));
}

// ---------- 화면: 개념 상세 ----------
function showConcept(id, back = showHome) {
  const c = state.concepts.find((x) => x.id === id);
  const s = SUBJECTS[c.subject];
  app.innerHTML = `
    <button class="back" type="button">← 목록으로</button>
    <div class="concept-head" style="--c:${s.color}">
      <div class="tag">${esc(c.grade)} · ${s.name} · ${esc(c.unit)}</div>
      <h1>${esc(c.title)}</h1>
      <p class="summary">${esc(c.summary)}</p>
    </div>
    <div id="body" style="--c:${s.color}"></div>
    <div class="check">
      <strong>이 개념, 얼마나 이해했나요?</strong>
      <div class="check-buttons">
        ${Object.entries(StudyEngine.RATINGS).map(([k, r]) => `<button class="check-btn ${k}" data-rate="${k}" type="button">${r.label}</button>`).join('')}
      </div>
      <div class="check-result" id="check-result"></div>
    </div>`;

  app.querySelector('.back').addEventListener('click', back);
  s.renderer().render(c, app.querySelector('#body'));

  const showResult = (rec) => {
    app.querySelectorAll('[data-rate]').forEach((b) => b.classList.toggle('selected', b.dataset.rate === rec?.rating));
    if (!rec) return;
    const when = rec.intervalDays === 0 ? '오늘 다시' : `${rec.intervalDays}일 뒤`;
    app.querySelector('#check-result').textContent = `저장됨 · ${when} 복습 (총 ${rec.reviewCount}회 학습)`;
  };
  showResult(StudyEngine.get(c.id));
  app.querySelectorAll('[data-rate]').forEach((b) =>
    b.addEventListener('click', () => showResult(StudyEngine.rate(c.id, b.dataset.rate)))
  );
  window.scrollTo(0, 0);
}

// ---------- 시작 ----------
document.getElementById('btn-home').addEventListener('click', showHome);

loadData()
  .then(showHome)
  .catch((err) => {
    app.innerHTML = `
      <h1>데이터를 불러오지 못했어요</h1>
      <p class="muted">${esc(err.message)}</p>
      <p>index.html을 더블클릭으로 열었다면, 폴더에서 <code>python -m http.server 8000</code> 실행 후 http://localhost:8000 으로 접속하세요.</p>`;
  });
