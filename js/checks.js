// 문제 자동 점검: 점검표, 문제 생성기, (나중에) AI가 만든 문제 모두 같은 기준으로 검사한다.
// 형식(정답이 보기에 있는지 등) + 수학 검산 + 자주 하는 실수(기호 설명 누락) 경고
const Checks = (() => {
  const norm = (v) =>
    String(v ?? '').normalize('NFKC').toLowerCase()
      .replace(/[−–—]/g, '-').replace(/\s+/g, '').replace(/^[a-z]=/, '').replace(/[.!]+$/, '');
  const typeOf = (q) => q.type || (q.choices ? 'choice' : 'input');
  const plain = (s) => String(s || '').replace(/\s/g, '');

  // x에 대한 일차식을 [x의 계수, 상수]로 읽는다. 숫자 · x · + - · 곱하기(2x, 3(x+1), ×) · 괄호만. 못 읽으면 null
  function linear(src) {
    const s = src.replace(/\\times|\\cdot|×/g, '*').replace(/[−–]/g, '-').replace(/\s+/g, '');
    let i = 0;
    const peek = () => s[i];
    function factor() {
      if (peek() === '-') { i++; const f = factor(); return f && [-f[0], -f[1]]; }
      if (peek() === '(') { i++; const e = expr(); if (peek() !== ')') return null; i++; return e; }
      if (peek() === 'x') { i++; return [1, 0]; }
      const m = s.slice(i).match(/^\d+(\.\d+)?/);
      if (!m) return null;
      i += m[0].length;
      return [0, +m[0]];
    }
    function term() {
      let t = factor();
      while (t && (peek() === '*' || peek() === 'x' || peek() === '(')) {
        if (peek() === '*') i++;
        const f = factor();
        if (!f || (t[0] && f[0])) return null; // x × x는 일차식이 아님
        t = t[0] ? [t[0] * f[1], t[1] * f[1]] : [f[0] * t[1], f[1] * t[1]];
      }
      return t;
    }
    function expr() {
      let e = term();
      while (e && (peek() === '+' || peek() === '-')) {
        const op = s[i++];
        const t = term();
        if (!t) return null;
        e = op === '+' ? [e[0] + t[0], e[1] + t[1]] : [e[0] - t[0], e[1] - t[1]];
      }
      return e;
    }
    const r = expr();
    return r && i === s.length ? r : null;
  }
  // 'ax + b = cx + d' 꼴 방정식의 해. 해가 하나가 아니면 null
  function solve(eq) {
    const sides = String(eq).split('=');
    if (sides.length !== 2) return null;
    const [l, r] = sides.map(linear);
    if (!l || !r || l[0] === r[0]) return null;
    return (r[1] - l[1]) / (l[0] - r[0]);
  }

  const isPrime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
  // '2^3 \times 3^2' → [[2, 3], [3, 2]]. 곱셈 모양이 아니면 null
  function factors(tex) {
    const parts = String(tex).replace(/\$/g, '').replace(/\s/g, '').split(/\\times|×/);
    const out = [];
    for (const p of parts) {
      const m = p.match(/^(\d+)(?:\^\{?(\d+)\}?)?$/);
      if (!m) return null;
      out.push([+m[1], m[2] ? +m[2] : 1]);
    }
    return out;
  }
  // '$-\dfrac{3}{4}$', '$+2.5$', '$0$', '-3' → 수. 수 하나가 아니면 null
  function numOf(s) {
    const x = String(s).replace(/\$/g, '').replace(/\s/g, '').replace(/[−–]/g, '-');
    let m = x.match(/^([+-]?)\\d?frac\{(\d+)\}\{(\d+)\}$/);
    if (m) return (m[1] === '-' ? -1 : 1) * (+m[2] / +m[3]);
    m = x.match(/^[+-]?\d+(\.\d+)?$/);
    return m ? +x : null;
  }
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const lcm = (a, b) => (a / gcd(a, b)) * b;
  const isFactorization = (tex, n) => {
    const f = factors(tex);
    return !!f && f.every(([p]) => isPrime(p)) && f.reduce((v, [p, e]) => v * p ** e, 1) === n;
  };

  // 정답을 직접 다시 계산해 볼 수 있는 수학 문제
  function recompute(q) {
    // 문장제 · 괄호 문제는 생성기가 식(check_eq)을 함께 넘긴다. 문제 전체가 방정식 하나이면 그 식을 푼다
    if (q.check_eq) return solve(q.check_eq);
    const whole = String(q.q || '').match(/^\$([^$]*=[^$]*)\$$/);
    if (whole && /x/.test(whole[1])) {
      const v = solve(whole[1]);
      if (v !== null) return v;
    }
    const t = plain(q.q);
    const nDiv = (n) => { let c = 0; for (let i = 1; i <= n; i++) if (n % i === 0) c++; return c; };
    const dm = t.match(/^(\d+)의약수는몇개/);
    if (dm) return nDiv(+dm[1]);
    const pw = t.match(/^\$(\d+)\^(\d+)\$의값은/);
    if (pw) return (+pw[1]) ** (+pw[2]);
    const rv = t.match(/^\$([^$]+)\$[은는]어떤수를소인수분해한것/);
    if (rv) { const f = factors(rv[1]); if (f) return f.reduce((v, [p, e]) => v * p ** e, 1); }
    // 최대공약수: '12와 18의 최대공약수는?', '12, 18, 30의 최대공약수는?', '…의 공약수는 모두 몇 개'
    const gm = t.match(/^(\d+)(?:[와과]|,)(\d+)(?:,(\d+))?의최대공약수는\?$/);
    if (gm) return gm.slice(1).filter(Boolean).map(Number).reduce(gcd);
    const gc = t.match(/^(\d+)[와과](\d+)의공약수는모두몇개/);
    if (gc) return nDiv(gcd(+gc[1], +gc[2]));
    // 최소공배수: '4와 6의 최소공배수는?', '2, 6, 10의 최소공배수는?', '…의 공배수 중에서 100 이하인 수는 모두 몇 개'
    const lm = t.match(/^(\d+)(?:[와과]|,)(\d+)(?:,(\d+))?의최소공배수는\?$/);
    if (lm) return lm.slice(1).filter(Boolean).map(Number).reduce(lcm);
    const lc = t.match(/^(\d+)[와과](\d+)의공배수중에서(\d+)이하인수는모두몇개/);
    if (lc) return Math.floor(+lc[3] / lcm(+lc[1], +lc[2]));
    // 정수와 유리수: 줄바꿈 뒤 수 목록에서 개수 세기, 수직선의 한가운데
    const listed = String(q.q || '').split('\n')[1];
    const nums = listed ? listed.split(/,\s*/).map(numOf) : [];
    if (nums.length && nums.every((v) => v !== null)) {
      const cnt = (f) => nums.filter(f).length;
      if (/음수는모두몇개/.test(t)) return cnt((v) => v < 0);
      if (/정수는모두몇개/.test(t)) return cnt(Number.isInteger);
      if (/정수의개수를\$a\$,음수의개수를\$b\$/.test(t)) return cnt(Number.isInteger) + cnt((v) => v < 0);
    }
    const mid = t.match(/^수직선에서(-?\d+)[와과](-?\d+)[을를]나타내는두점의한가운데/);
    if (mid) return (+mid[1] + +mid[2]) / 2;
    let m = t.match(/^\$x([+-])(\d+)=(-?\d+)\$$/);
    if (m) return m[1] === '+' ? m[3] - m[2] : +m[3] + +m[2];
    m = t.match(/^\$(-?\d+)=x\+(\d+)\$$/);
    if (m) return m[1] - m[2];
    m = t.match(/^\$(\d+)\+x=(-?\d+)\$$/);
    if (m) return m[2] - m[1];
    m = t.match(/^\$(\d+)x\+(\d+)=(-?\d+)\$$/);
    if (m) return (m[3] - m[2]) / m[1];
    // 양변 이항: ax + b = cx ± d
    m = t.match(/^\$(\d+)x\+(\d+)=(\d*)x([+-]\d+)\$$/);
    if (m) return (+m[4] - +m[2]) / (+m[1] - (m[3] === '' ? 1 : +m[3]));
    return null;
  }

  // be동사: 주어 글자만 보고 am · is · are를 직접 정한다 (생성기의 주어 표와 따로 계산)
  const NEG_BE = { am: 'am not', is: "isn't", are: "aren't" };
  const CONTR_BE = { am: "'m", is: "'s", are: "'re" };
  function beOf(subject) {
    const t = String(subject).trim().toLowerCase();
    if (t === 'i') return 'am';
    if (/\band\b/.test(t) || /^(you|we|they)$/.test(t)) return 'are';
    if (/^(everyone|everybody|each )/.test(t)) return 'is';
    const last = t.split(' ').pop();
    return /s$/.test(last) && !/^(this|his|its|bus|class)$/.test(last) ? 'are' : 'is';
  }
  // 짧은 대답이 질문의 주어(s)와 맞는지: 'she is', "they aren't", "I'm not"
  function beShortOk(s, ans, yes) {
    const m = String(ans).match(/^(I|he|she|it|they) (.+)$/) || String(ans).match(/^(I)('m not)$/);
    if (!m) return false;
    const p = m[1], b = beOf(p);
    const subj = String(s).toLowerCase();
    if (subj === 'you' ? p !== 'I' : (p === 'I' || beOf(p) !== beOf(subj))) return false;
    if (/^(he|she|it|they)$/.test(subj) && p !== subj) return false;
    return yes ? ans === `${p} ${b}` : ans === (p === 'I' ? "I'm not" : `${p} ${NEG_BE[b]}`);
  }
  function beIssues(q, t) {
    const out = [];
    const ch = q.choices || [];
    const ans = (q.answer || [])[0];
    const s = q.check_be?.s;
    const bad = (why) => out.push(`검산 불일치(be동사): ${why}`);
    const has = (x) => ch.some((c) => norm(c) === norm(x));
    if (t !== 'choice') return out;
    let m = String(q.q).match(/^(.+?) \( \? \) .+\.$/);
    if (m && ['am', 'is', 'are'].every(has)) { if (norm(ans) !== beOf(m[1])) bad(`주어 ${m[1]} → ${beOf(m[1])}`); return out; }
    m = String(q.q).match(/^(.+?) \(be \+ not\) .+\.$/);
    if (m) { if (norm(ans) !== norm(NEG_BE[beOf(m[1])])) bad(`주어 ${m[1]} → ${NEG_BE[beOf(m[1])]}`); return out; }
    m = String(q.q).match(/^\*\*(.+) (am|is|are)\*\*[을를] 줄여 쓰면\?$/);
    if (m) {
      if (beOf(m[1]) !== m[2]) bad(`${m[1]} 뒤에는 ${beOf(m[1])}`);
      if (ans !== m[1] + CONTR_BE[m[2]]) bad(`정답은 ${m[1]}${CONTR_BE[m[2]]}`);
      return out;
    }
    if (q.q === '빈칸에 들어갈 말이 나머지와 다른 것은?') {
      const bs = ch.map((c) => beOf(c.split(' ( ? ) ')[0]));
      const odd = ch.filter((c, i) => bs.filter((b) => b === bs[i]).length === 1);
      if (odd.length !== 1 || odd[0] !== ans || new Set(bs).size !== 2) bad(`be동사가 다른 보기는 ${odd.join(', ') || '없음'}`);
      return out;
    }
    if (!s) return out;
    if (q.q === '다음 중 바른 문장은?' && Array.isArray(s)) {
      const ok = ch.filter((c, i) => c.startsWith(`${s[i]} ${beOf(s[i])} `) && !/\bnot\b/.test(c));
      if (ok.length !== 1 || ok[0] !== ans) bad(`바른 보기는 ${ok.join(' / ') || '없음'}`);
      return out;
    }
    m = String(q.q).match(/^다음 문장을 (의문문|부정문)으로 바꾼 것은\?\n(.+)\.$/);
    if (m) {
      const b = beOf(s), head = `${s} ${b} `;
      if (!m[2].startsWith(head)) { bad(`처음 문장의 be동사는 ${b}`); return out; }
      const rest = m[2].slice(head.length);
      const right = m[1] === '의문문' ? `${b[0].toUpperCase()}${b.slice(1)} ${s} ${rest}?` : `${s} ${NEG_BE[b]} ${rest}.`;
      if (norm(ans) !== norm(right) || !has(right)) bad(`정답은 ${right}`);
      return out;
    }
    m = String(q.q).match(/^(Am|Is|Are|\( \? \)) (.+?) .+\? — (Yes|No), \( \? \)\.$/);
    if (m) {
      const B = beOf(s);
      const two = m[1] === '( ? )';
      const [qb, short] = two ? String(ans).split(' … ') : [m[1], ans];
      if (norm(qb) !== B) bad(`질문의 주어 ${s} → ${B[0].toUpperCase()}${B.slice(1)}`);
      if (!String(m[2] + String(q.q).slice(String(q.q).indexOf(m[2]) + m[2].length)).toLowerCase().startsWith(s.toLowerCase())) bad('check_be 주어가 문장과 다름');
      if (!beShortOk(s, short, m[3] === 'Yes')) bad(`대답 ${short}이(가) 주어 ${s}와 맞지 않음`);
      return out;
    }
    m = String(q.q).match(/^\( \? \) (.+)\?$/);
    if (m && ['Am', 'Is', 'Are'].every(has)) {
      if (!m[1].toLowerCase().startsWith(`${s.toLowerCase()} `)) bad('check_be 주어가 문장과 다름');
      if (norm(ans) !== beOf(s)) bad(`주어 ${s} → ${beOf(s)}`);
    }
    return out;
  }

  function question(q) {
    const issues = [];
    const warn = [];
    const t = typeOf(q);
    if (!q.id) issues.push('번호(id) 없음');
    if (!q.q) issues.push('문제 문장 없음');
    if (!q.explain) issues.push('해설 없음');

    if (t === 'choice') {
      if (!Array.isArray(q.choices) || q.choices.length < 2) issues.push('보기가 2개 미만');
      else {
        const right = q.choices.filter((c) => (q.answer || []).some((a) => norm(a) === norm(c)));
        if (!right.length) issues.push('정답이 보기에 없음');
        if (right.length > 1) issues.push('정답인 보기가 2개 이상');
        if (new Set(q.choices.map(norm)).size !== q.choices.length) issues.push('보기 중복');
      }
    }
    if (t === 'input' && !(q.answer || []).length) issues.push('정답 없음');
    if (t === 'order') {
      if ((q.items || []).length < 3) issues.push('순서 항목이 3개 미만');
      else if (new Set(q.items).size !== q.items.length) issues.push('순서 항목 중복');
    }
    if (t === 'match') {
      if ((q.pairs || []).length < 2) issues.push('짝이 2개 미만');
      else if (new Set(q.pairs.map((p) => p[1])).size !== q.pairs.length) issues.push('짝 오른쪽 중복');
    }
    if (t === 'point') {
      const lim = (q.graph?.range || 5) - 1;
      if (!Array.isArray(q.point) || q.point.length !== 2) issues.push('정답 점 없음');
      else if (q.point.some((v) => Math.abs(v) > lim)) issues.push('정답 점이 판 밖');
      const m = plain(q.q).match(/y=(-?\d*)x\$?(?:의그래프)?위의점중에서\$?x=(-?\d+)/);
      if (m && Array.isArray(q.point)) {
        const a = m[1] === '' ? 1 : m[1] === '-' ? -1 : +m[1];
        if (q.point[0] !== +m[2] || q.point[1] !== a * +m[2]) issues.push(`검산 불일치: 정답 점은 (${+m[2]}, ${a * +m[2]})`);
      }
    }
    // 소수 · 합성수 고르기: 보기 중 조건에 맞는 수가 정답 하나뿐인지 직접 확인
    const pm = plain(q.q).match(/^다음중(소수|합성수)는\?$/);
    if (pm && t === 'choice' && (q.choices || []).every((c) => /^\d+$/.test(c))) {
      const fit = q.choices.filter((c) => (pm[1] === '소수' ? isPrime(+c) : +c > 1 && !isPrime(+c)));
      if (fit.length !== 1 || norm(fit[0]) !== norm((q.answer || [])[0])) issues.push(`검산 불일치: 조건에 맞는 보기는 ${fit.join(', ') || '없음'}`);
    }
    // 소인수분해 고르기: 소수끼리의 곱이면서 값이 맞는 보기가 정답 하나뿐인지
    const fm = plain(q.q).match(/^(\d+)[을를]소인수분해한것은\?$/);
    if (fm && t === 'choice') {
      const fit = (q.choices || []).filter((c) => isFactorization(c, +fm[1]));
      if (fit.length !== 1 || fit[0] !== (q.answer || [])[0]) issues.push(`검산 불일치: 올바른 소인수분해 보기는 ${fit.join(', ') || '없음'}`);
    }
    // 공약수가 아닌 것 고르기: 두 수를 모두 나누는 보기가 정확히 3개
    const nc = plain(q.q).match(/^다음중(\d+)[와과](\d+)의공약수가아닌것은\?$/);
    if (nc && t === 'choice') {
      const not = (q.choices || []).filter((c) => +nc[1] % +c !== 0 || +nc[2] % +c !== 0);
      if (not.length !== 1 || not[0] !== (q.answer || [])[0]) issues.push(`검산 불일치: 공약수가 아닌 보기는 ${not.join(', ') || '없음'}`);
    }
    // 서로소 고르기: 최대공약수가 1인 짝이 정확히 하나
    if (/^다음중두수가서로소인것은\?$/.test(plain(q.q)) && t === 'choice') {
      const co = (q.choices || []).filter((c) => { const [x, y] = c.split(',').map(Number); return gcd(x, y) === 1; });
      if (co.length !== 1 || co[0] !== (q.answer || [])[0]) issues.push(`검산 불일치: 서로소인 보기는 ${co.join(' / ') || '없음'}`);
    }
    // 소인수분해 꼴 두 수의 최대공약수 · 최소공배수 고르기: 값이 맞는 보기가 정답 하나
    const fg = String(q.q || '').match(/^\$([^$]+)\$[와과] \$([^$]+)\$의 (최대공약수|최소공배수)는\?$/);
    if (fg && t === 'choice') {
      const val = (tex) => { const f = factors(tex); return f ? f.reduce((v, [p, e]) => v * p ** e, 1) : NaN; };
      const g = (fg[3] === '최대공약수' ? gcd : lcm)(val(fg[1]), val(fg[2]));
      const fit = (q.choices || []).filter((c) => val(c) === g);
      if (fit.length !== 1 || fit[0] !== (q.answer || [])[0]) issues.push(`검산 불일치: ${fg[3]}(${g})${fit.length ? `와 같은 보기 ${fit.join(', ')}` : '인 보기가 없음'}`);
    }
    // 공배수가 아닌 것 고르기: 두 수로 모두 나누어떨어지는 보기가 정확히 3개
    const nm = plain(q.q).match(/^다음중(\d+)[와과](\d+)의공배수가아닌것은\?$/);
    if (nm && t === 'choice') {
      const not = (q.choices || []).filter((c) => +c % +nm[1] !== 0 || +c % +nm[2] !== 0);
      if (not.length !== 1 || not[0] !== (q.answer || [])[0]) issues.push(`검산 불일치: 공배수가 아닌 보기는 ${not.join(', ') || '없음'}`);
    }
    // 정수 · 음수 · 정수가 아닌 유리수 고르기: 조건에 맞는 보기가 정답 하나
    const im = plain(q.q).match(/^다음중(정수인것|음수인것|정수가아닌유리수)[은는]\?$/);
    if (im && t === 'choice' && (q.choices || []).every((c) => numOf(c) !== null)) {
      const test = { 정수인것: Number.isInteger, 음수인것: (v) => v < 0, 정수가아닌유리수: (v) => !Number.isInteger(v) }[im[1]];
      const fit = q.choices.filter((c) => test(numOf(c)));
      if (fit.length !== 1 || fit[0] !== (q.answer || [])[0]) issues.push(`검산 불일치: 조건에 맞는 보기는 ${fit.join(', ') || '없음'}`);
    }
    // 수직선에서 c로부터 거리가 d인 두 수
    const dm2 = plain(q.q).match(/^수직선에서(-?\d+)[을를]나타내는점P로부터거리가(\d+)인점이나타내는두수는\?$/);
    if (dm2 && t === 'choice') {
      const right = `${+dm2[1] - +dm2[2]}, ${+dm2[1] + +dm2[2]}`;
      if ((q.answer || [])[0] !== right || !(q.choices || []).includes(right)) issues.push(`검산 불일치: 정답은 ${right}`);
    }
    // 최대공약수와 최소공배수를 차례로: 정답 보기가 'G, L'
    const bm = plain(q.q).match(/^(\d+)[와과](\d+)의최대공약수와최소공배수를차례로쓴것은\?$/);
    if (bm && t === 'choice') {
      const right = `${gcd(+bm[1], +bm[2])}, ${lcm(+bm[1], +bm[2])}`;
      if ((q.answer || [])[0] !== right || !(q.choices || []).includes(right)) issues.push(`검산 불일치: 정답은 ${right}`);
    }
    issues.push(...beIssues(q, t));
    const calc = recompute(q);
    if (calc !== null && (q.answer || []).length && norm(q.answer[0]) !== String(calc)) {
      issues.push(`검산 불일치: 계산하면 ${calc}`);
    }
    // 이번 점검에서 찾은 실수: 문제에 기호 a가 나오는데 무엇인지 말하지 않음
    if (/\$a\$/.test(q.q || '') && !/ax/.test(plain(q.q))) warn.push('기호 a가 무엇인지 문제에 쓰여 있는지 확인');
    return { issues, warn };
  }

  return { question, norm, typeOf, solve, beOf };
})();
