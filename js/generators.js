// 문제 생성기: 틀 + 무작위 숫자·단어 → 정답과 해설은 프로그램이 계산한다.
// 만든 문제는 바로 Checks로 점검해서, 통과한 것만 학생에게 보여준다. (API 없이 무료 · 무한)
// 단계: 0 기본 · 1 응용 · 2 도전
const Generators = (() => {
  const LEVELS = ['기본', '응용', '도전'];
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const sgn = (n) => (n < 0 ? `- ${-n}` : `+ ${n}`);
  // 숫자 뒤 조사: 3(삼)·6(육)처럼 받침이 있으면 '으로', 2·4·5·9나 ㄹ받침(1·7·8)이면 '로'
  const ro = (n) => (/[036]$/.test(String(Math.abs(n))) ? '으로' : '로');

  // ---------- 수학: 일차방정식 (이항) ----------
  function linearEq(level) {
    if (level === 0) {
      const a = rnd(1, 9), x = rnd(1, 12), b = x + a;
      return {
        q: `$x + ${a} = ${b}$`, answer: [String(x)], hint: `'=' 다리를 건너면 +${a} → -${a}`,
        explain: `다리를 건너면 +${a} → -${a}. $x = ${b} - ${a} = ${x}$`,
      };
    }
    if (level === 1) {
      const kind = pick(['minus', 'negative', 'right']);
      if (kind === 'minus') {
        const a = rnd(1, 9), x = rnd(a + 1, 15), b = x - a;
        return { q: `$x - ${a} = ${b}$`, answer: [String(x)], inputmode: 'text', hint: `다리를 건너면 -${a} → +${a}`,
          explain: `이번엔 빼기가 건너가요! -${a} → +${a}. $x = ${b} + ${a} = ${x}$` };
      }
      if (kind === 'negative') {
        const a = rnd(2, 9), x = -rnd(1, 9), b = x + a;
        return { q: `$x + ${a} = ${b}$`, answer: [String(x)], inputmode: 'text', hint: '답이 음수일 수도 있어요',
          explain: `다리를 건너면 +${a} → -${a}. $x = ${b} - ${a} = ${x}$. 답이 음수여도 괜찮아요!` };
      }
      const a = rnd(1, 9), x = rnd(1, 12), b = x + a;
      return { q: `$${b} = x + ${a}$`, answer: [String(x)], inputmode: 'text', hint: '$x$가 오른쪽에 있어도 똑같이!',
        explain: `왼쪽으로 넘기면 +${a} → -${a}. $${b} - ${a} = ${x}$ 이니까 $x = ${x}$` };
    }
    const a = rnd(2, 5), x = rnd(-6, 9) || 2, b = rnd(1, 9), c = a * x + b;
    return {
      q: `$${a}x + ${b} = ${c}$`, answer: [String(x)], inputmode: 'text', hint: `① +${b} → -${b} 로 넘기고 ② 양변을 ${a}${ro(a)} 나눠요`,
      explain: `① 넘기면 +${b} → -${b}: $${a}x = ${c} ${sgn(-b)} = ${c - b}$ ② 양변을 ${a}${ro(a)} 나누면 $x = ${x}$`,
    };
  }

  // ---------- 영어: 일반동사 3인칭 단수 ----------
  const SINGULAR = ['He', 'She', 'Tom', 'Mina', 'My mom', 'My brother', 'Our teacher'];
  const NOT_THIRD = ['I', 'You'];
  const PLURAL = ['They', 'We', 'My friends', 'The students', 'Tom and Mina'];
  const VERBS = {
    s: [['play', 'soccer'], ['like', 'pizza'], ['read', 'books'], ['eat', 'bread'], ['cook', 'dinner'], ['drink', 'milk'], ['walk', 'to school'], ['make', 'cookies'], ['sing', 'well'], ['clean', 'the room']],
    es: [['watch', 'TV'], ['go', 'to school'], ['wash', 'the dishes'], ['teach', 'English'], ['do', 'homework'], ['fix', 'the bike'], ['pass', 'the ball']],
    ies: [['study', 'math'], ['carry', 'a bag'], ['try', 'hard'], ['fly', 'a kite']],
    has: [['have', 'a cat']],
  };
  const third = (v) => (v === 'have' ? 'has' : /(s|sh|ch|x|o|z)$/.test(v) ? `${v}es` : /[^aeiou]y$/.test(v) ? `${v.slice(0, -1)}ies` : `${v}s`);
  const naive = (v) => `${v}s`; // 학생이 자주 하는 실수: 무조건 s
  // 영어 주어 뒤 조사: Tom, My mom처럼 소리가 받침으로 끝나면 '은', 아니면 '는'
  const eun = (sub) => (/m$/.test(sub) ? '은' : '는');
  const ing = (v) => (/[^e]e$/.test(v) ? `${v.slice(0, -1)}ing` : `${v}ing`); // make → making
  const why = (v) => (v === 'have' ? 'have는 has로 모양이 바뀌어요.'
    : /(s|sh|ch|x|o|z)$/.test(v) ? `-${v.match(/(sh|ch|s|x|o|z)$/)[1]}로 끝나서 es를 붙여요.`
      : /[^aeiou]y$/.test(v) ? '자음 + y로 끝나서 y를 i로 바꾸고 es를 붙여요.' : '');
  // 문장 가운데로 가면 대명사·한정사는 소문자로 (Does she…, Does my mom…)
  const LOWER_IN_MIDDLE = ['He', 'She', 'They', 'We', 'My', 'Our', 'The'];
  const mid = (sub) => (LOWER_IN_MIDDLE.includes(sub.split(' ')[0]) ? sub[0].toLowerCase() + sub.slice(1) : sub);

  function thirdPerson(level) {
    if (level === 2) {
      const negative = Math.random() < 0.5;
      const [v, o0] = pick([...VERBS.s, ...VERBS.es, ...VERBS.ies]);
      const plural = Math.random() < 0.4;
      const sub = plural ? pick(PLURAL) : pick(SINGULAR);
      const o = o0;
      const aux = plural ? 'do' : 'does';
      if (negative) {
        const right = `${plural ? "don't" : "doesn't"} ${v}`;
        return { q: `${sub} (not ${v}) ${o}.`, choices: [`don't ${v}`, `doesn't ${v}`, `doesn't ${third(v)}`], answer: [right],
          explain: plural ? `${sub}${eun(sub)} 여러 명이라 don't + 동사원형!` : `${sub}${eun(sub)} 딱 1명이라 doesn't. doesn't 뒤에는 동사원형 ${v}! (s는 doesn't가 이미 가져갔어요)` };
      }
      const cap = aux[0].toUpperCase() + aux.slice(1);
      return { q: `( ? ) ${mid(sub)} ${v} ${o}?`, choices: ['Do', 'Does', 'Is'], answer: [cap],
        explain: plural ? `${sub}${eun(sub)} 여러 명이라 Do로 물어요.` : `${sub}${eun(sub)} 딱 1명이라 Does로 물어요. 뒤의 동사는 원형 ${v} 그대로!` };
    }
    const group = level === 0 ? pick(['s', 's', 's', 'not']) : pick(['es', 'ies', 'has', 'plural', 's']);
    if (group === 'not' || group === 'plural') {
      const [v, o0] = pick(level === 0 ? VERBS.s : [...VERBS.s, ...VERBS.es, ...VERBS.ies]);
      const sub = group === 'not' ? pick(NOT_THIRD) : pick(PLURAL);
      const o = o0;
      const wrong = level === 0 ? [third(v), ing(v)] : [third(v), naive(v) !== third(v) ? naive(v) : ing(v)];
      return { q: `${sub} (${v}) ${o}.`, choices: [v, ...wrong], answer: [v],
        explain: group === 'not' ? `${sub}${eun(sub)} '${sub === 'I' ? '나' : '너'}'예요. 나와 너에게는 s를 붙이지 않아요. 그래서 ${v} 그대로!` : `${sub}${eun(sub)} 여러 명! s는 딱 1명일 때만 붙여요. 그래서 ${v} 그대로.` };
    }
    const [v, o0] = pick(VERBS[group]);
    const sub = pick(SINGULAR);
    const o = o0;
    const right = third(v);
    const wrong = naive(v) !== right ? naive(v) : ing(v);
    return { q: `${sub} (${v}) ${o}.`, choices: [v, right, wrong], answer: [right],
      explain: `${sub}${eun(sub)} 딱 1명이라 동사에 꼬리를 붙여요. ${why(v)} 그래서 ${right}!`.replace('  ', ' ') };
  }

  const GENS = { 'linear-eq': linearEq, 'third-person': thirdPerson };

  // n개를 만들어 점검을 통과한 것만 돌려준다 (같은 문제는 빼고)
  function make(name, level, n = 8, avoid = new Set()) {
    const gen = GENS[name];
    const items = [];
    let rejected = 0;
    const seen = new Set(avoid);
    for (let tries = 0; items.length < n && tries < n * 20; tries++) {
      const q = gen(level);
      if (seen.has(q.q)) continue;
      q.id = `g${level}-${items.length}-${Math.random().toString(36).slice(2, 6)}`;
      q.generated = true;
      if (Checks.question(q).issues.length) { rejected++; continue; }
      seen.add(q.q);
      items.push(q);
    }
    return { items, rejected };
  }

  return { LEVELS, make, has: (name) => !!GENS[name] };
})();
