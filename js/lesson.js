// 모든 과목 공통 학습 흐름 (개념 하나에 5~7분)
// ① 핵심 → ② 따라하기 → ③ 직접 풀기: 힌트 없이 연속 3문제 = 통과 ★
// → ④ 도전 문제: 모두 맞히면 ★ (틀린 문제는 마지막에 한 번 더) → ⑤ 떠올려 쓰기: 핵심어 1/3 이상 ★
// 문제 유형: input(입력) · choice(객관식) · order(순서 배열) · match(짝짓기)
const Lesson = (() => {
  const PASS = 3;
  const BREAK_EVERY = 3;
  const DRILL_N = 6; // 연습 라운드에서 한 개념당 문제 수
  const STEP_NAMES = ['핵심', '따라하기', '직접 풀기', '도전', '떠올리기'];
  const RULE_LABEL = { math: '오늘의 공식', english: '오늘의 문법', korean_history: '오늘의 흐름', world_history: '오늘의 흐름' };
  const PRAISE = ['정답!', '맞았어요!', '좋아요, 정답!', '바로 그거예요!'];
  const RECALL_TEACHER = `너는 공부를 어려워하는 중학생을 돕는 다정한 선생님이야.
학생이 방금 배운 개념에 대해 기억나는 것을 자유롭게 썼어.
[근거 자료]에 있는 내용만 기준으로 판단하고, 자료에 없는 사실은 새로 말하지 마.
초등학생도 이해할 쉬운 말로, 문장은 짧게. 꾸짖지 말고 칭찬부터.
JSON 형식: {"good": ["잘 쓴 점 (최대 3개, 학생이 실제로 쓴 내용을 짚어서 칭찬)"],
"missing": ["빠진 핵심 (최대 3개, 한 문장씩 쉽게 설명)"],
"fix": ["틀리거나 헷갈린 부분을 바로잡는 문장 (없으면 빈 배열)"],
"question": "다음에 스스로 떠올려 볼 질문 1개"}`;

  function aiFeedbackHtml(r) {
    if (r.ai) {
      const list = (items, cls) => (items || []).slice(0, 3).map((t) => `<li class="${cls}">${rich(t)}</li>`).join('');
      return `<div class="ai-card">
        <p class="kw-title">AI 선생님 · ${esc(AI.label())}</p>
        <ul class="ai-list">${list(r.ai.good, 'good')}${list(r.ai.missing, 'missing')}${list(r.ai.fix, 'fix')}</ul>
        ${r.ai.question ? `<p class="ai-q"><b>생각해 볼 질문</b> ${rich(r.ai.question)}</p>` : ''}
      </div>`;
    }
    return `<button class="btn soft ai-btn" data-act="ai" type="button" ${r.aiLoading ? 'disabled' : ''}>
      ${r.aiLoading ? 'AI 선생님이 읽는 중…' : 'AI 선생님 피드백 받기'}</button>
      ${r.aiError ? `<p class="rv-issue">${esc(r.aiError)}</p>` : ''}`;
  }

  // 정답 비교용: 띄어쓰기·대소문자·'x=' 무시
  const norm = (v) =>
    String(v ?? '').normalize('NFKC').toLowerCase()
      .replace(/[−–—]/g, '-').replace(/\s+/g, '').replace(/^[a-z]=/, '').replace(/[.!]+$/, '');
  // 떠올려 쓰기용: 띄어쓰기·대소문자만 무시
  const flat = (v) => String(v ?? '').normalize('NFKC').toLowerCase().replace(/\s+/g, '');
  const typeOf = (item) => item.type || (item.choices ? 'choice' : 'input');

  const sample = (arr, n) => shuffle(arr).slice(0, n);
  function shuffle(a) {
    const b = [...a];
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  }

  function start(card, el, opts) {
    const { mode = 'learn', color, onExit, onNext, findCard, openCard } = opts;
    const steps = card.worked_example?.steps || [];
    const gen = card.generator && Generators.has(card.generator) ? card.generator : null;
    const base = [...(card.practice_q || []), ...(card.variants || [])];
    let pool = [...base];
    const s = {
      level: gen ? StudyEngine.level(card.id) : 0,
      reached: gen ? StudyEngine.level(card.id) : 0,
      step: mode === 'learn' ? 1 : 3, shown: 1, view: 'q', idx: 0, cur: null, ui: {},
      streak: 0, wrongs: 0, answered: 0, correct: 0, hint: false, draft: '', given: '', result: null,
      clean: true, earned: { pass: false, challenge: false, recall: false },
      ch: null, recall: null, finished: false, passRec: null, startedAt: Date.now(), lastKey: '',
    };
    const starCount = () => Object.values(s.earned).filter(Boolean).length;

    // ---------- 문제 준비 · 채점 ----------
    function prepare(item) {
      s.cur = item; s.hint = false; s.view = 'q'; s.result = null; s.draft = ''; s.given = '';
      const t = typeOf(item);
      if (t === 'choice') s.ui = { order: shuffle(item.choices) };
      else if (t === 'order') {
        let mixed;
        do { mixed = shuffle(item.items); } while (item.items.length > 1 && mixed.join('|') === item.items.join('|'));
        s.ui = { mixed, picked: [] };
      } else if (t === 'match') s.ui = { rights: shuffle(item.pairs.map((p) => p[1])), sel: {} };
      else if (t === 'point') s.ui = { pt: [0, 0], moved: false };
      else s.ui = {};
    }

    // 문제가 바닥나면: 생성기가 있으면 새 문제를 만들어 붙이고(무한), 없으면 섞어서 다시
    function nextPractice() {
      const prev = pool[s.idx];
      s.idx++;
      if (s.idx >= pool.length) {
        const fresh = gen ? Generators.make(gen, s.level, 8, new Set(pool.map(Generators.key)), card).items : [];
        if (fresh.length) pool = pool.concat(fresh);
        else {
          do { pool = shuffle(pool); } while (pool.length > 1 && pool[0] === prev);
          s.idx = 0;
        }
      }
      prepare(pool[s.idx]);
    }

    // 난이도 바꾸기: 기본은 준비된 문제부터, 응용·도전은 생성기 문제로
    function setLevel(level) {
      s.level = level;
      StudyEngine.setLevel(card.id, level);
      const fresh = Generators.make(gen, level, 8, new Set(base.map(Generators.key)), card).items;
      pool = level === 0 ? [...shuffle(base), ...fresh] : fresh;
      s.idx = 0;
      prepare(pool[0]);
      render();
    }
    if (gen && s.level > 0) pool = Generators.make(gen, s.level, 8, new Set(), card).items;
    // 연습 라운드(drill): 이미 배운 개념을 바로 문제로. 생성기 문제를 섞어서 새 문제 위주로.
    if (mode === 'drill') {
      const fresh = gen ? Generators.make(gen, s.level, 8, new Set(base.map(Generators.key)), card).items : [];
      pool = fresh.length ? (s.level === 0 ? shuffle([...fresh, ...sample(base, 2)]) : fresh) : shuffle(base);
    }

    const isRight = (item, v) => (item.answer || []).some((a) => norm(a) === norm(v));

    function check(item) {
      const t = typeOf(item);
      if (t === 'order') return s.ui.picked.join('|') === item.items.join('|');
      if (t === 'match') return item.pairs.every(([, r], i) => s.ui.sel[i] === r);
      if (t === 'point') return s.ui.pt[0] === item.point[0] && s.ui.pt[1] === item.point[1];
      return isRight(item, s.given);
    }

    function ready(item) {
      const t = typeOf(item);
      if (t === 'point') return s.ui.moved;
      if (t === 'order') return s.ui.picked.length === item.items.length;
      if (t === 'match') return item.pairs.every((_, i) => s.ui.sel[i] != null);
      return true;
    }

    // ---------- 화면 틀 ----------
    function shell(body, actions) {
      const key = `${s.step}-${s.view}-${s.cur?.id || ''}-${s.finished}-${!!s.recall?.result}`;
      const animate = key !== s.lastKey;
      s.lastKey = key;
      Figures.cleanup();
      el.innerHTML = `
        <div class="lesson" style="--c:${color}">
          <div class="lesson-top">
            <button class="icon-btn" data-act="exit" type="button" aria-label="나가기">✕</button>
            <div class="stepbar">${[1, 2, 3, 4, 5].map((i) => `<span class="${s.finished || i <= s.step ? 'on' : ''}"></span>`).join('')}</div>
            <span class="step-name">${s.finished ? '완료' : STEP_NAMES[s.step - 1]}</span>
          </div>
          <div class="lesson-body ${animate ? 'enter' : ''}">${body}</div>
          <div class="actionbar">${actions}</div>
        </div>`;
      typeset(el);
      on('exit', onExit);
    }

    function on(act, fn) {
      el.querySelectorAll(`[data-act="${act}"]`).forEach((b) => b.addEventListener('click', fn));
    }

    function render() {
      if (s.finished) return renderDone();
      if (s.step === 1) return renderRule();
      if (s.step === 2) return renderWorked();
      if (s.step === 5) return renderRecall();
      if (s.view === 'break') return renderBreak();
      if (s.view === 'levelup') return renderLevelUp();
      renderQuestion();
    }

    // ---------- 레벨 업: 한 단계 통과하면 다음 난이도로 ----------
    function renderLevelUp() {
      const L = Generators.LEVELS;
      const next = L[s.level + 1];
      shell(`
        <div class="levelup">
          <div class="lv-badge">${L[s.level]} 통과!</div>
          <h1>레벨 업!<br>${next} 문제에 도전할까요?</h1>
          <p class="muted">${s.level === 0 ? '조금 더 생각해야 하는 문제가 나와요. 여기서도 3문제 연속이면 통과!' : '가장 어려운 단계예요. 여기까지 오면 정말 잘하는 거예요!'}</p>
          <div class="lv-path">${L.map((n, i) => `<span class="${i <= s.level ? 'done' : ''} ${i === s.level + 1 ? 'next' : ''}">${n}</span>`).join('<i>→</i>')}</div>
        </div>`,
        `<button class="btn soft narrow" data-act="finish" type="button">마무리</button>
         <button class="btn" data-act="up" type="button">${next}으로 올라가기 ▲</button>`);
      on('up', () => { s.streak = 0; setLevel(s.level + 1); });
      on('finish', goChallenge);
    }

    // ---------- ① 핵심 ----------
    function renderRule() {
      shell(`
        <p class="eyebrow">${RULE_LABEL[card.subject] || '오늘의 개념'}</p>
        <h1>${esc(card.title)}</h1>
        <div class="rule-card">
          <div class="rule">${rich(card.rule_card.rule)}</div>
          <div class="signal"><span class="signal-tag">이럴 때 쓴다</span>${rich(card.rule_card.signal)}</div>
        </div>
        <p class="muted center">30초만 눈으로 익혀 보세요.</p>`,
        `<button class="btn" data-act="go" type="button">따라하기</button>`);
      on('go', () => { s.step = 2; s.shown = 1; render(); });
    }

    // ---------- ② 따라하기 (한 단계씩 공개, 마지막에 표·흐름도) ----------
    function renderWorked() {
      const more = s.shown < steps.length;
      const figs = !more && card.figures?.length;
      shell(`
        <p class="eyebrow">따라하기</p>
        <div class="problem">${rich(card.worked_example.problem)}</div>
        <ol class="worked">
          ${steps.slice(0, s.shown).map((t, i) => `
            <li class="${i === s.shown - 1 ? 'enter' : ''}"><span class="num">${i + 1}</span><span>${rich(t)}</span></li>`).join('')}
        </ol>
        ${figs ? '<div class="figures enter"></div>' : ''}`,
        more
          ? `<button class="btn soft" data-act="go" type="button">다음 단계 <small>${s.shown}/${steps.length}</small></button>`
          : `<button class="btn" data-act="go" type="button">이제 내가 풀어보기</button>`);
      if (figs) Figures.renderAll(card, el.querySelector('.figures'));
      on('go', () => {
        if (more) s.shown++;
        else { s.step = 3; prepare(pool[s.idx]); }
        render();
      });
    }

    // ---------- ③ 직접 풀기 · ④ 도전 문제 ----------
    function inputHtml(item, answered) {
      const t = typeOf(item);
      if (t === 'choice') {
        return `<div class="choices">${s.ui.order.map((c) => {
          let cls = '';
          if (answered && isRight(item, c)) cls = 'correct';
          else if (answered && norm(c) === norm(s.given)) cls = 'wrong';
          return `<button class="choice ${cls}" data-choice="${esc(c)}" type="button" ${answered ? 'disabled' : ''}>${rich(c)}</button>`;
        }).join('')}</div>`;
      }
      if (t === 'order') {
        return `
          ${answered ? '' : '<p class="how">아래에서 차례대로 눌러요. 잘못 넣었으면 위에서 다시 눌러 빼요.</p>'}
          <ol class="order-slots">${item.items.map((right, i) => {
            const v = s.ui.picked[i];
            const cls = answered ? (v === right ? 'correct' : 'wrong') : (v ? 'filled' : '');
            return `<li><button class="slot-btn ${cls}" data-unpick="${i}" type="button" ${answered || !v ? 'disabled' : ''}>
              <span class="num">${i + 1}</span><span>${v ? rich(v) : ''}</span></button></li>`;
          }).join('')}</ol>
          ${answered ? '' : `<div class="order-pool">${s.ui.mixed.filter((v) => !s.ui.picked.includes(v))
            .map((v) => `<button class="chip-btn" data-pick="${esc(v)}" type="button">${rich(v)}</button>`).join('')}</div>`}`;
      }
      if (t === 'match') {
        return `
          ${answered ? '' : '<p class="how">왼쪽 말에 어울리는 것을 하나씩 골라요.</p>'}
          <div class="match">${item.pairs.map(([left, right], i) => {
            const cls = answered ? (s.ui.sel[i] === right ? 'correct' : 'wrong') : '';
            return `<div class="match-row ${cls}">
              <div class="match-left">${rich(left)}</div>
              <div class="match-opts">${s.ui.rights.map((opt) => `
                <button class="mchip ${s.ui.sel[i] === opt ? 'on' : ''}" data-row="${i}" data-val="${esc(opt)}" type="button" ${answered ? 'disabled' : ''}>${rich(opt)}</button>`).join('')}
              </div></div>`;
          }).join('')}</div>`;
      }
      if (t === 'point') {
        return `${answered ? '' : '<p class="how">좌표평면을 눌러 점을 옮겨요. 점을 끌어도 돼요.</p>'}
          <div class="q-figure point-box"></div>`;
      }
      const im = item.inputmode || (card.subject === 'math' ? 'decimal' : 'text');
      // 입력칸 앞뒤 표시: "x = [   ]", "[   ] cm²" (학생이 단위나 x=를 쓸지 헷갈리지 않게)
      const pre = item.prefix ?? card.answer_prefix;
      const suf = item.suffix ?? card.answer_suffix;
      return `<form class="answer-form"><div class="input-row">
        ${pre ? `<span class="affix">${rich(pre)}</span>` : ''}
        <input class="answer-input ${answered ? (s.result ? 'correct' : 'wrong') : ''}" name="a"
          autocomplete="off" autocapitalize="off" inputmode="${im}" placeholder="${pre || suf ? '답' : '답을 입력하세요'}"
          value="${esc(answered ? s.given : s.draft)}" ${answered ? 'disabled' : ''} aria-label="답" />
        ${suf ? `<span class="affix">${rich(suf)}</span>` : ''}
      </div></form>`;
    }

    function feedbackHtml(item) {
      const t = typeOf(item);
      let title;
      let key = '';
      if (s.result) title = s.hint ? '정답! 다음엔 힌트 없이 해볼까요?' : PRAISE[s.answered % PRAISE.length];
      else if (t === 'order') {
        title = '아깝다! 순서를 다시 볼까요?';
        key = `<ol class="answer-key">${item.items.map((v) => `<li>${rich(v)}</li>`).join('')}</ol>`;
      } else if (t === 'match') {
        title = '아깝다! 짝을 다시 볼까요?';
        key = `<ul class="answer-key">${item.pairs.map(([l, r]) => `<li>${rich(l)} → ${rich(r)}</li>`).join('')}</ul>`;
      } else if (t === 'point') title = `아깝다! 정답은 (${item.point[0]}, ${item.point[1]})`;
      else title = `아깝다! 정답은 ${rich(item.answer[0])}`;
      const again = !s.result && s.step === 4 && !s.ch.queue[0].retried ? '<p class="small">이 문제는 마지막에 한 번 더 나와요.</p>' : '';
      return `<div class="feedback ${s.result ? 'ok' : 'retry'}"><strong>${title}</strong>${key}
        <p>${rich(item.explain || '')}</p>${again}</div>`;
    }

    function stageHeader() {
      if (s.step === 4) {
        return `<div class="streak gold">
          <div class="dots">${Array.from({ length: s.ch.total }, (_, i) => `<span class="${i < s.ch.solved ? 'on' : ''}"></span>`).join('')}</div>
          <span>도전 문제 · 모두 맞히면 ★ 하나 더</span></div>`;
      }
      const levels = gen ? `<div class="level-row"><span class="lv-label">난이도</span>
        <div class="levels" role="group" aria-label="난이도">${Generators.LEVELS.map((name, i) => `
        <button class="lv ${i === s.level ? 'on' : ''}" data-level="${i}" type="button">${i > s.level ? '▲ ' : ''}${name}</button>`).join('')}</div></div>` : '';
      return `${levels}<div class="streak">
        <div class="dots">${Array.from({ length: PASS }, (_, i) => `<span class="${i < s.streak ? 'on' : ''}"></span>`).join('')}</div>
        <span>힌트 없이 ${PASS}문제 연속 정답이면 통과</span></div>`;
    }

    function renderQuestion() {
      const item = s.cur;
      const t = typeOf(item);
      const answered = s.view === 'fb';
      const needsCheck = t !== 'choice';

      let actions;
      if (answered) {
        const label = s.step === 3 && s.streak >= PASS ? '통과!' : '다음';
        actions = `<button class="btn" data-act="next" type="button">${label}</button>`;
      } else {
        const side = s.step === 4
          ? '<button class="btn soft narrow" data-act="skip" type="button">건너뛰기</button>'
          : `<button class="btn soft narrow" data-act="hint" type="button" ${s.hint ? 'disabled' : ''}>힌트</button>`;
        actions = side + (needsCheck ? `<button class="btn" data-act="check" type="button" ${ready(item) ? '' : 'disabled'}>확인</button>` : '');
      }

      shell(`
        ${stageHeader()}
        <p class="eyebrow">${s.step === 4 ? '도전 문제' : mode === 'drill' ? `연습 라운드 · ${esc(card.title)}` : esc(item.prompt || card.practice_prompt || '확인 문제')}</p>
        ${mode === 'drill' && (item.prompt || card.practice_prompt) ? `<p class="small muted drill-prompt">${esc(item.prompt || card.practice_prompt)}</p>` : ''}
        <div class="question ${t === 'input' && card.subject === 'math' ? 'big' : ''}">${rich(item.q)}</div>
        ${item.figure ? '<div class="q-figure figure-box"></div>' : ''}
        ${s.hint && !answered ? `<div class="hint"><span class="signal-tag">힌트</span>${rich(item.hint || card.rule_card.rule)}</div>` : ''}
        ${inputHtml(item, answered)}
        ${answered ? feedbackHtml(item) : ''}`, actions);

      if (item.figure) Figures.graph(item.figure, el.querySelector('.figure-box'));
      if (t === 'point') {
        Figures.pointPicker(el.querySelector('.point-box'), item.graph || {}, {
          start: s.ui.pt,
          answered: answered ? { given: s.ui.pt, correct: item.point } : null,
          onMove: (pt) => {
            s.ui.pt = pt;
            s.ui.moved = true;
            const btn = el.querySelector('[data-act="check"]');
            if (btn) btn.disabled = false;
          },
        });
      }

      el.querySelectorAll('[data-level]').forEach((b) => b.addEventListener('click', () => {
        if (Number(b.dataset.level) !== s.level) setLevel(Number(b.dataset.level));
      }));
      if (answered) {
        on('next', s.step === 4 ? advanceChallenge : advancePractice);
        return;
      }
      const inp = el.querySelector('.answer-input');
      on('hint', () => { if (inp) s.draft = inp.value; s.hint = true; render(); });
      on('skip', goRecall);
      el.querySelectorAll('[data-choice]').forEach((b) => b.addEventListener('click', () => { s.given = b.dataset.choice; submit(); }));
      el.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => { s.ui.picked.push(b.dataset.pick); render(); }));
      el.querySelectorAll('[data-unpick]').forEach((b) => b.addEventListener('click', () => { s.ui.picked.splice(Number(b.dataset.unpick), 1); render(); }));
      el.querySelectorAll('[data-row]').forEach((b) => b.addEventListener('click', () => { s.ui.sel[b.dataset.row] = b.dataset.val; render(); }));
      if (inp) {
        const send = () => {
          if (!inp.value.trim()) return inp.focus();
          s.given = inp.value;
          submit();
        };
        el.querySelector('.answer-form').addEventListener('submit', (e) => { e.preventDefault(); send(); });
        on('check', send);
        inp.focus();
      } else {
        on('check', () => ready(item) && submit());
      }
    }

    function submit() {
      const item = s.cur;
      const t = typeOf(item);
      const ok = check(item);
      const given = t === 'order' ? s.ui.picked.join(' > ')
        : t === 'match' ? JSON.stringify(s.ui.sel)
        : t === 'point' ? `(${s.ui.pt.join(', ')})` : s.given;
      s.answered++; s.view = 'fb'; s.result = ok;
      if (ok) s.correct++;
      StudyEngine.recordAnswer(card.id, item.id, ok, given, card.subject);
      if (s.step === 4) {
        if (ok) s.ch.solved++;
      } else if (ok) {
        if (!s.hint) s.streak++; // 힌트 쓰고 맞히면 칸은 안 채워지지만 연속 기록도 끊기지 않는다
      } else {
        s.streak = 0; s.wrongs++; s.clean = false;
      }
      render();
    }

    function advancePractice() {
      if (s.streak >= PASS) {
        if (!s.earned.pass && mode !== 'drill') {
          s.passRec = StudyEngine.markPassed(card.id, s.clean);
          s.earned.pass = true;
        }
        s.reached = Math.max(s.reached, s.level);
        // 생성기가 있으면 다음 난이도로 이어서 (기본 → 응용 → 도전)
        if (gen && s.level < 2) {
          s.view = 'levelup';
          return render();
        }
        return goChallenge();
      }
      // 연습 라운드는 6문제마다 다른 개념으로 (섞어 풀기)
      if (mode === 'drill' && s.answered >= DRILL_N) return onNext();
      if (!s.result && s.wrongs % BREAK_EVERY === 0) {
        s.view = 'break';
        return render();
      }
      nextPractice();
      render();
    }

    function goChallenge() {
      if (mode === 'drill') return onNext();
      if (mode === 'learn' && card.challenge?.length) {
        s.step = 4;
        s.ch = { queue: card.challenge.map((it) => ({ it, retried: false })), total: card.challenge.length, solved: 0, failed: false };
        prepare(s.ch.queue[0].it);
        return render();
      }
      goRecall();
    }

    function advanceChallenge() {
      const entry = s.ch.queue.shift();
      if (!s.result) {
        if (!entry.retried) { entry.retried = true; s.ch.queue.push(entry); }
        else s.ch.failed = true;
      }
      if (!s.ch.queue.length) {
        if (!s.ch.failed) s.earned.challenge = true;
        return goRecall();
      }
      prepare(s.ch.queue[0].it);
      render();
    }

    // ---------- 막혔을 때 ----------
    function renderBreak() {
      const pre = (card.prerequisites || [])[0];
      const preCard = pre && findCard(pre.id);
      shell(`
        <div class="break">
          <h1>잠깐 쉬어갈까요?</h1>
          <p class="muted">틀려도 괜찮아요. 헷갈렸던 문제가 오히려 제일 오래 기억에 남아요.</p>
          <div class="options">
            <button class="option" data-act="worked" type="button"><b>따라하기 다시 보기</b><small>한 단계씩 다시 따라가요</small></button>
            ${pre ? `<button class="option" data-act="pre" type="button" ${preCard ? '' : 'disabled'}>
              <b>기초부터: ${esc(pre.title)}</b><small>${preCard ? '먼저 익히고 돌아와요' : '곧 추가될 개념이에요'}</small></button>` : ''}
          </div>
        </div>`,
        `<button class="btn" data-act="go" type="button">계속 풀기</button>`);
      on('worked', () => { nextPractice(); s.step = 2; s.shown = steps.length; render(); });
      on('pre', () => preCard && openCard(preCard.id));
      on('go', () => { nextPractice(); render(); });
    }

    // ---------- ⑤ 떠올려 쓰기 ----------
    function goRecall() {
      if (card.keywords?.length) {
        s.step = 5;
        s.recall = { text: '', hints: 0, result: null };
        return render();
      }
      finish();
    }

    function renderRecall() {
      const r = s.recall;
      const kws = card.keywords.map((k) => {
        const parts = String(k).split('|');
        return { label: parts[0], alts: parts.map(flat).filter(Boolean) };
      });
      const need = Math.min(kws.length, Math.max(2, Math.ceil(kws.length / 3)));

      if (r.result) {
        const found = r.result.filter((x) => x.found);
        const missed = r.result.filter((x) => !x.found);
        shell(`
          <p class="eyebrow">떠올려 쓰기</p>
          <h1>${s.earned.recall ? '잘 떠올렸어요!' : '좋은 시작이에요!'}</h1>
          <p class="muted">핵심어 ${kws.length}개 중 <b class="ok-text">${found.length}개</b>를 떠올렸어요.</p>
          <div class="recall-result">
            <p class="kw-title">떠올린 말</p>
            <div class="kw-row">${found.length ? found.map((x) => `<span class="kw found">✓ ${esc(x.label)}</span>`).join('') : '<span class="muted small">다음엔 하나만 떠올려도 충분해요</span>'}</div>
            ${missed.length ? `<p class="kw-title">보충할 말</p>
            <div class="kw-row">${missed.map((x) => `<span class="kw missed">+ ${esc(x.label)}</span>`).join('')}</div>` : ''}
          </div>
          <p class="kw-title">내가 쓴 글</p>
          <blockquote class="my-text">${esc(r.text)}</blockquote>
          ${AI.connected() ? aiFeedbackHtml(r) : ''}`,
          `<button class="btn" data-act="go" type="button">완료</button>`);
        on('go', finish);
        on('ai', async () => {
          r.aiLoading = true; r.aiError = '';
          render();
          const host = el.querySelector('.lesson');
          try {
            r.ai = await AI.askJSON(RECALL_TEACHER, `[근거 자료]\n${AI.cardFacts(card)}\n\n[학생이 쓴 글]\n${r.text}`);
          } catch (err) {
            r.aiError = err.message;
          }
          r.aiLoading = false;
          if (host.isConnected) render(); // 기다리는 동안 다른 화면으로 갔으면 그리지 않는다
        });
        return;
      }

      shell(`
        <p class="eyebrow">떠올려 쓰기</p>
        <h2 class="prompt">${rich(card.recall_prompt || '기억나는 것을 모두 써 보세요.')}</h2>
        <p class="muted small">단어만 써도 괜찮아요. 핵심어 ${need}개 이상 떠올리면 ★ (힌트로 본 말은 빼고 세요)</p>
        <textarea class="recall-input" rows="6" placeholder="생각나는 대로 자유롭게…" aria-label="떠올려 쓰기">${esc(r.text)}</textarea>
        ${r.hints ? `<div class="kw-row">${kws.slice(0, r.hints).map((k) => `<span class="kw hint">${esc(k.label)}</span>`).join('')}</div>` : ''}`,
        `<button class="btn soft narrow" data-act="skip" type="button">건너뛰기</button>
         <button class="btn soft narrow" data-act="hint" type="button" ${r.hints >= kws.length ? 'disabled' : ''}>힌트</button>
         <button class="btn" data-act="check" type="button">확인</button>`);

      const ta = el.querySelector('.recall-input');
      on('skip', finish);
      on('hint', () => { r.text = ta.value; r.hints++; render(); });
      on('check', () => {
        r.text = ta.value;
        if (!r.text.trim()) return ta.focus();
        const text = flat(r.text);
        r.result = kws.map((k, i) => ({ label: k.label, found: k.alts.some((a) => text.includes(a)), hinted: i < r.hints }));
        const got = r.result.filter((x) => x.found && !x.hinted).length;
        if (got >= need) s.earned.recall = true;
        StudyEngine.saveRecall(card.id, r.text, r.result.filter((x) => x.found).length, kws.length);
        render();
      });
    }

    // ---------- 완료 ----------
    function finish() {
      StudyEngine.setStars(card.id, starCount());
      s.finished = true;
      render();
    }

    function renderDone() {
      const sec = Math.round((Date.now() - s.startedAt) / 1000);
      const days = s.passRec ? Math.round((s.passRec.due - Date.now()) / 86400000) : 1;
      const t = StudyEngine.today();
      const n = starCount();
      const goalText = t.passed >= t.goal ? '오늘 목표 달성!' : `오늘 목표까지 ${t.goal - t.passed}개 남았어요`;
      const slots = [['pass', '통과'], ['challenge', '도전'], ['recall', '떠올리기']];
      shell(`
        <div class="done">
          <div class="stars">${slots.map(([k], i) => `<span class="star ${s.earned[k] ? 'on' : ''}" style="animation-delay:${0.15 + i * 0.18}s">★</span>`).join('')}</div>
          <div class="star-labels">${slots.map(([k, label]) => `<span class="${s.earned[k] ? 'on' : ''}">${label}</span>`).join('')}</div>
          <h1>${n === 3 ? '완벽해요!' : '통과!'}</h1>
          <p class="muted">${esc(card.title)}</p>
          ${gen ? `<p class="lv-reached">도달한 난이도 <b>${Generators.LEVELS[s.reached]}</b>${s.reached < 2 ? ' · 다음엔 한 단계 위에서 시작해 봐요' : ' · 최고 단계!'}</p>` : ''}
          <div class="done-stats">
            <div><b>${s.answered}</b><span>푼 문제</span></div>
            <div><b>${s.answered ? Math.round((s.correct / s.answered) * 100) : 0}%</b><span>정답률</span></div>
            <div><b>${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}</b><span>걸린 시간</span></div>
          </div>
          <p class="done-note">${days}일 뒤에 한 번 더 보면 오래 기억돼요.</p>
          <p class="done-goal">${goalText} · ${StudyEngine.streak()}일 연속 학습</p>
        </div>`,
        `<button class="btn soft narrow" data-act="home" type="button">홈</button>
         <button class="btn" data-act="next" type="button">다음으로</button>`);
      on('home', onExit);
      on('next', onNext);
    }

    if (s.step === 3) prepare(pool[0]);
    render();
  }

  return { start };
})();
