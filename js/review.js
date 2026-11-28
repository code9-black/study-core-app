// 문제 점검표: 모든 개념의 문제 · 그림 · 정답 · 해설을 한 페이지에.
// 문제마다 '괜찮음 / 수정 필요' + 메모를 남기고, 수정 필요한 것만 모아 복사할 수 있다.
const NAMES = { math: '수학', english: '영어', korean_history: '한국사', world_history: '세계사' };
const COLORS = { math: 'var(--math)', english: 'var(--english)', korean_history: 'var(--khistory)', world_history: 'var(--whistory)' };
const SETS = [['practice_q', '직접'], ['variants', '변형'], ['challenge', '도전']];
const KEY = 'studycore.review';
const root = document.getElementById('review');
let marks = JSON.parse(localStorage.getItem(KEY) || '{}');
let filter = 'all';
let cards = [];

const saveMarks = () => localStorage.setItem(KEY, JSON.stringify(marks));

function answerHtml(q) {
  const t = Checks.typeOf(q);
  const right = (c) => (q.answer || []).some((a) => Checks.norm(a) === Checks.norm(c));
  if (t === 'choice') return `<ul class="rv-choices">${q.choices.map((c) => `<li class="${right(c) ? 'right' : ''}">${right(c) ? '✓ ' : ''}${rich(c)}</li>`).join('')}</ul>`;
  if (t === 'order') return `<ol class="rv-list">${q.items.map((v) => `<li>${rich(v)}</li>`).join('')}</ol>`;
  if (t === 'match') return `<ul class="rv-list">${q.pairs.map(([l, r]) => `<li>${rich(l)} → ${rich(r)}</li>`).join('')}</ul>`;
  if (t === 'point') return `<p class="rv-answer">정답 점: (${q.point.join(', ')})</p>`;
  return `<p class="rv-answer">정답: ${q.answer.map(rich).join(' · ')}</p>`;
}

function questionHtml(card, q, setLabel) {
  const key = `${card.id}/${q.id}`;
  const m = marks[key] || {};
  const { issues, warn } = Checks.question(q);
  const t = Checks.typeOf(q);
  const typeName = { input: '입력', choice: '객관식', order: '순서', match: '짝짓기', point: '점 찍기' }[t];
  return `
    <div class="rv-q ${m.state || ''}" data-key="${esc(key)}">
      <div class="rv-q-head"><span class="pill">${setLabel}</span><span class="pill">${typeName}</span><span class="muted small">${esc(q.id)}</span></div>
      <div class="rv-q-text">${rich(q.q)}</div>
      ${q.figure || t === 'point' ? `<div class="q-figure rv-fig" data-fig="${esc(key)}"></div>` : ''}
      ${answerHtml(q)}
      ${q.hint ? `<p class="small"><b>힌트</b> ${rich(q.hint)}</p>` : ''}
      <p class="small"><b>해설</b> ${rich(q.explain || '')}</p>
      ${issues.map((x) => `<p class="rv-issue">✗ ${esc(x)}</p>`).join('')}
      ${warn.map((x) => `<p class="rv-warn">! ${esc(x)}</p>`).join('')}
      <div class="rv-mark">
        <button class="mchip ${m.state === 'ok' ? 'on' : ''}" data-state="ok" type="button">괜찮음</button>
        <button class="mchip ${m.state === 'fix' ? 'on fix' : ''}" data-state="fix" type="button">수정 필요</button>
        <input class="rv-note" placeholder="메모 (무엇을 어떻게 고칠지)" value="${esc(m.note || '')}" />
      </div>
    </div>`;
}

function render() {
  const all = cards.flatMap((c) => SETS.flatMap(([k]) => (c[k] || []).map((q) => ({ c, q }))));
  const issueCount = all.filter(({ q }) => Checks.question(q).issues.length).length;
  const ok = all.filter(({ c, q }) => marks[`${c.id}/${q.id}`]?.state === 'ok').length;
  const fix = all.filter(({ c, q }) => marks[`${c.id}/${q.id}`]?.state === 'fix').length;
  const shown = cards.filter((c) => filter === 'all' || c.subject === filter);

  root.innerHTML = `
    <header class="hero">
      <p class="muted"><a href="./">← 앱으로</a></p>
      <h1>문제 점검표</h1>
      <p class="muted">개념 ${cards.length}개 · 문제 ${all.length}개 · 자동 점검 ${issueCount ? `<b class="rv-bad">문제 ${issueCount}개</b>` : '<b class="ok-text">이상 없음</b>'}</p>
      <p class="muted">확인 ${ok + fix}/${all.length} · 괜찮음 ${ok} · 수정 필요 <b>${fix}</b></p>
      <div class="chips">${[['all', '전체'], ...Object.entries(NAMES)].map(([k, n]) => `<button class="mchip ${filter === k ? 'on' : ''}" data-filter="${k}" type="button">${n}</button>`).join('')}</div>
      <button class="btn soft" data-act="copy" type="button" ${fix ? '' : 'disabled'}>수정 필요 ${fix}개 메모 복사</button>
    </header>
    ${shown.map((c) => `
      <section class="rv-card" style="--c:${COLORS[c.subject]}">
        <p class="eyebrow">${[NAMES[c.subject], c.grade, c.track].filter(Boolean).map(esc).join(' · ')}</p>
        <h2>${esc(c.title)}</h2>
        ${aiCheckHtml(c)}
        <div class="rv-core"><b>핵심</b> ${rich(c.rule_card?.rule)}<br><b>신호</b> ${rich(c.rule_card?.signal)}</div>
        <ol class="rv-list">${(c.worked_example?.steps || []).map((s) => `<li>${rich(s)}</li>`).join('')}</ol>
        ${SETS.map(([k, label]) => (c[k] || []).map((q) => questionHtml(c, q, label)).join('')).join('')}
        ${c.generator ? generatorHtml(c) : ''}
        ${c.keywords ? `<p class="small"><b>떠올려 쓰기 핵심어</b> ${c.keywords.map((k) => esc(k.split('|')[0])).join(', ')}</p>` : ''}
      </section>`).join('')}`;

  typeset(root);
  root.querySelectorAll('[data-fig]').forEach((el) => {
    const [cid, qid] = el.dataset.fig.split('/');
    const c = cards.find((x) => x.id === cid);
    const q = SETS.flatMap(([k]) => c[k] || []).find((x) => x.id === qid) || genCache[el.dataset.fig];
    if (!q) return;
    if (Checks.typeOf(q) === 'point') Figures.pointPicker(el, q.graph || {}, { answered: { given: q.point, correct: q.point } });
    else Figures.graph(q.figure, el);
  });
  bind();
}

// ---------- AI 점검 (AI가 연결돼 있을 때) ----------
const aiResults = {};
const REVIEWER = `너는 중학교 교과 문제를 검수하는 전문가야. 아래 문제들을 공부가 어려운 학생 입장에서 꼼꼼히 검토해.
찾을 것: ① 풀이에 꼭 필요한 조건이나 기호 설명이 문제에 빠짐 (예: 'a'가 무엇인지 안 씀)
② 정답이 틀렸거나 정답이 둘 이상 가능함 ③ 교과서 기준 사실 오류 ④ 헷갈리는 표현 · 오타 ⑤ 해설이 정답과 맞지 않음.
문제가 없는 문항은 넣지 마. 확실하지 않으면 problem에 '확인 필요'라고 써.
JSON 형식: {"issues": [{"id": "문항 id", "problem": "무엇이 문제인지", "suggestion": "이렇게 고치면 됨"}]}`;

function questionsForAI(c) {
  return SETS.flatMap(([k, label]) => (c[k] || []).map((q) => {
    const t = Checks.typeOf(q);
    const ans = t === 'choice' ? `보기: ${q.choices.join(' / ')} · 정답: ${q.answer.join(', ')}`
      : t === 'order' ? `정답 순서: ${q.items.join(' → ')}`
        : t === 'match' ? `정답 짝: ${q.pairs.map((p) => p.join(' = ')).join(' / ')}`
          : t === 'point' ? `정답 점: (${q.point.join(', ')})` : `정답: ${q.answer.join(', ')}`;
    const fig = q.figure ? ` · 그림: ${JSON.stringify(q.figure)}` : '';
    return `[${q.id}] (${label}, ${t}) ${q.q}${fig}\n  ${ans}\n  해설: ${q.explain || ''}`;
  })).join('\n');
}

function aiCheckHtml(c) {
  if (!AI.connected()) return '';
  const r = aiResults[c.id];
  if (!r) return `<button class="btn soft ai-btn" data-ai="${esc(c.id)}" type="button">AI로 이 개념 문제 점검 · ${esc(AI.label())}</button>`;
  if (r.loading) return '<p class="muted">AI가 문제를 검토하는 중… (30초 정도 걸려요)</p>';
  if (r.error) return `<p class="rv-issue">${esc(r.error)}</p><button class="btn soft ai-btn" data-ai="${esc(c.id)}" type="button">다시 시도</button>`;
  const issues = r.issues || [];
  return `<div class="ai-card">
    <p class="kw-title">AI 점검 결과 · ${esc(r.by)} · 참고용이에요. 최종 판단은 직접 해 주세요.</p>
    ${issues.length ? `<ul class="ai-list">${issues.map((x) => `<li class="fix"><b>${esc(x.id)}</b> ${rich(x.problem)}<br><span class="muted">→ ${rich(x.suggestion || '')}</span></li>`).join('')}</ul>`
      : '<p class="ok-text">AI가 찾은 문제가 없어요.</p>'}
  </div>`;
}

async function runAICheck(id) {
  const c = cards.find((x) => x.id === id);
  aiResults[id] = { loading: true };
  rerender();
  try {
    const res = await AI.askJSON(REVIEWER, `[개념 자료]\n${AI.cardFacts(c)}\n\n[문제 목록]\n${questionsForAI(c)}`);
    aiResults[id] = { issues: res.issues || [], by: AI.label() };
  } catch (err) {
    aiResults[id] = { error: err.message };
  }
  rerender();
}

function rerender() {
  const y = window.scrollY;
  render();
  window.scrollTo(0, y);
}

// 생성기 미리보기: 단계별로 몇 문제 만들어 보고 자동 점검 결과를 보여준다
const genCache = {};
const genPreview = {};
function generatorHtml(c) {
  genPreview[c.id] ||= Generators.LEVELS.map((_, level) => Generators.make(c.generator, level, 4, new Set(), c));
  return `
    <div class="rv-gen">
      <h3>문제 생성기 미리보기 <span class="muted small">(페이지를 새로 고칠 때마다 다른 문제)</span></h3>
      ${Generators.LEVELS.map((name, level) => {
        const { items, rejected } = genPreview[c.id][level];
        return `<p class="eyebrow">${name} · 자동 점검 통과 ${items.length}개${rejected ? ` (불합격 ${rejected}개는 버림)` : ''}</p>
          ${items.map((q) => {
            genCache[`${c.id}/${q.id}`] = q;
            const t = Checks.typeOf(q);
            return `<div class="rv-q gen"><div class="rv-q-text">${rich(q.q)}</div>${answerHtml(q)}<p class="small"><b>해설</b> ${rich(q.explain)}</p>${t === 'point' ? '' : ''}</div>`;
          }).join('')}`;
      }).join('')}
    </div>`;
}

function bind() {
  root.querySelectorAll('[data-filter]').forEach((b) => b.addEventListener('click', () => { filter = b.dataset.filter; render(); }));
  root.querySelectorAll('[data-ai]').forEach((b) => b.addEventListener('click', () => runAICheck(b.dataset.ai)));
  root.querySelectorAll('.rv-q[data-key]').forEach((box) => {
    const key = box.dataset.key;
    box.querySelectorAll('[data-state]').forEach((b) => b.addEventListener('click', () => {
      marks[key] = { ...(marks[key] || {}), state: marks[key]?.state === b.dataset.state ? null : b.dataset.state };
      saveMarks();
      const y = window.scrollY;
      render();
      window.scrollTo(0, y);
    }));
    box.querySelector('.rv-note').addEventListener('change', (e) => {
      marks[key] = { ...(marks[key] || {}), note: e.target.value, state: marks[key]?.state || 'fix' };
      saveMarks();
      const y = window.scrollY;
      render();
      window.scrollTo(0, y);
    });
  });
  root.querySelector('[data-act="copy"]')?.addEventListener('click', async (e) => {
    const lines = [];
    cards.forEach((c) => SETS.forEach(([k]) => (c[k] || []).forEach((q) => {
      const m = marks[`${c.id}/${q.id}`];
      if (m?.state === 'fix') lines.push(`- [${c.title}] ${q.id}: ${q.q.replace(/\s+/g, ' ')}\n  메모: ${m.note || '(없음)'}`);
    })));
    await navigator.clipboard.writeText(`수정 필요 문제\n${lines.join('\n')}`);
    e.target.textContent = '복사했어요! 대화창에 붙여 넣어 주세요';
  });
}

(async () => {
  const manifest = await fetch('data/manifest.json', { cache: 'no-cache' }).then((r) => r.json());
  const files = await Promise.all(manifest.files.map((f) => fetch(f, { cache: 'no-cache' }).then((r) => r.json())));
  cards = files.flatMap((f) => f.concepts || []);
  render();
})();
