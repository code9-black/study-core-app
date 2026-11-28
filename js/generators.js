// 문제 생성기: 틀 + 무작위 숫자·단어 → 정답과 해설은 프로그램이 계산한다.
// 만든 문제는 바로 Checks로 점검해서, 통과한 것만 학생에게 보여준다. (API 없이 무료 · 무한)
// 단계: 0 기본 · 1 응용 · 2 도전
const Generators = (() => {
  const LEVELS = ['기본', '응용', '도전'];
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const sgn = (n) => (n < 0 ? `- ${-n}` : `+ ${n}`);
  // 숫자 뒤 은/는: 0·1·3·6·7·8은 받침이 있어서 '은', 2·4·5·9는 '는'
  const eunNum = (n) => (/[013678]$/.test(String(Math.abs(n))) ? '은' : '는');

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
    // 도전: 양변 이항 (x항은 왼쪽, 숫자는 오른쪽). 계수로 나누기는 다음 개념에서 배운다.
    let a, x, b, c;
    do { a = rnd(2, 6); x = rnd(-6, 9); b = rnd(1, 9); c = x + b; } while (c === 0);
    const rx = a - 1 === 1 ? 'x' : `${a - 1}x`;
    return {
      q: `$${a}x + ${b} = ${rx} ${sgn(c)}$`, answer: [String(x)], inputmode: 'text',
      hint: '$x$가 있는 항은 왼쪽으로, 숫자는 오른쪽으로 옮겨요. 옮기면 부호가 바뀌어요!',
      explain: `① ${rx}는 왼쪽으로, +${b}${eunNum(b)} 오른쪽으로 이항: $${a}x - ${rx} = ${c} - ${b}$ ② 정리하면 $x = ${x}$`,
    };
  }

  // ---------- 영어 공통 재료 ----------
  // 주어: n(0 = I·You, 1 = 딱 1명, 2 = 여러 명), who(어울리는 동사구: kid 학생·아이, adult 어른, any 누구나)
  const SUBJECTS = [
    { s: 'He', n: 1, who: 'any' }, { s: 'She', n: 1, who: 'any' }, { s: 'Tom', n: 1, who: 'kid' }, { s: 'Mina', n: 1, who: 'kid' },
    { s: 'My brother', n: 1, who: 'kid' }, { s: 'My sister', n: 1, who: 'kid' },
    { s: 'My mom', n: 1, who: 'adult' }, { s: 'My dad', n: 1, who: 'adult' }, { s: 'Our teacher', n: 1, who: 'adult' },
    { s: 'I', n: 0, who: 'any' }, { s: 'You', n: 0, who: 'any' },
    { s: 'They', n: 2, who: 'any' }, { s: 'We', n: 2, who: 'any' }, { s: 'My friends', n: 2, who: 'kid' }, { s: 'The students', n: 2, who: 'kid' },
  ];
  // 헷갈리는 주어 (도전용)
  const TRICKY = [
    { s: 'Everyone', n: 1, who: 'any', note: "Everyone(모두)은 뜻은 여러 명 같지만, 문법에서는 '딱 1명'처럼 써요." },
    { s: 'Each student', n: 1, who: 'kid', note: "Each student(학생 한 명 한 명)는 '딱 1명'처럼 써요." },
    { s: 'Tom and Mina', n: 2, who: 'kid', note: 'Tom and Mina는 Tom과 Mina 두 명이에요.' },
    { s: 'My sister and I', n: 2, who: 'kid', note: "My sister and I는 '언니(누나)와 나' 두 명이에요." },
  ];
  // 동사구: [동사, 뒷말, 어울리는 주어]
  const VERBS = [
    ['play', 'soccer', 'any'], ['like', 'pizza', 'any'], ['read', 'books', 'any'], ['eat', 'bread', 'any'], ['drink', 'milk', 'any'],
    ['walk', 'to school', 'kid'], ['make', 'cookies', 'any'], ['sing', 'well', 'any'], ['clean', 'the room', 'any'], ['cook', 'dinner', 'adult'],
    ['watch', 'TV', 'any'], ['go', 'to school', 'kid'], ['wash', 'the dishes', 'any'], ['teach', 'English', 'adult'], ['do', 'homework', 'kid'],
    ['fix', 'the bike', 'any'], ['pass', 'the ball', 'kid'],
    ['study', 'math', 'kid'], ['carry', 'a bag', 'any'], ['try', 'hard', 'any'], ['fly', 'a kite', 'kid'],
    ['have', 'a cat', 'any'],
  ];
  const kind = (v) => (v === 'have' ? 'has' : /(s|sh|ch|x|o|z)$/.test(v) ? 'es' : /[^aeiou]y$/.test(v) ? 'ies' : 's');
  const third = (v) => ({ has: 'has', es: `${v}es`, ies: `${v.slice(0, -1)}ies`, s: `${v}s` }[kind(v)]);
  const naive = (v) => `${v}s`; // 학생이 자주 하는 실수: 무조건 s
  const ing = (v) => (/[^e]e$/.test(v) ? `${v.slice(0, -1)}ing` : `${v}ing`); // make → making
  const be = (sub) => (sub.s === 'I' ? 'am' : sub.n === 1 ? 'is' : 'are');
  // 영어 주어 뒤 조사: Tom, My mom, Everyone처럼 소리가 받침으로 끝나면 '은', 아니면 '는'
  const eun = (sub) => (/(m|one)$/.test(sub.s) ? '은' : '는');
  const who = (sub) => `${sub.s}${eun(sub)}`;
  // 문장 가운데로 가면 대명사·한정사는 소문자로 (Does she…, Does my mom…)
  const LOWER_IN_MIDDLE = ['He', 'She', 'They', 'We', 'You', 'My', 'Our', 'The', 'Everyone', 'Each'];
  const mid = (sub) => (LOWER_IN_MIDDLE.includes(sub.s.split(' ')[0]) ? sub.s[0].toLowerCase() + sub.s.slice(1) : sub.s);
  const fits = (sub, verb) => verb[2] === 'any' || sub.who === 'any' || sub.who === verb[2];
  function pair(subjects, verbs) {
    for (let i = 0; i < 60; i++) {
      const sub = pick(subjects), verb = pick(verbs);
      if (fits(sub, verb)) return [sub, verb];
    }
    return [subjects[0], verbs[0]];
  }
  const why = (v) => ({
    es: `-${(v.match(/(sh|ch|s|x|o|z)$/) || ['', ''])[1]}로 끝나서 s 대신 es를 붙여요.`,
    ies: '자음 + y로 끝나서 y를 i로 바꾸고 es를 붙여요.',
    s: '',
    has: '',
  }[kind(v)]);
  const numberWord = (sub) => (sub.n === 0 ? `'${sub.s === 'I' ? '나' : '너'}'예요` : sub.n === 1 ? '딱 1명이에요' : '여러 명이에요');

  // ---------- 영어: 일반동사 3인칭 단수 ----------
  function thirdPerson(level) {
    let sub, v, o;
    if (level === 0) {
      [sub, [v, o]] = pair(SUBJECTS.filter((x) => x.n !== 2 || Math.random() < 0.3), VERBS.filter((x) => kind(x[0]) === 's'));
    } else if (level === 1) {
      [sub, [v, o]] = pair(SUBJECTS, VERBS.filter((x) => kind(x[0]) !== 's' || Math.random() < 0.3));
    } else {
      [sub, [v, o]] = pair(TRICKY, VERBS);
    }
    const right = sub.n === 1 ? third(v) : v;
    // 보기 4개: 원형 · 3인칭형 · (틀린 철자 또는 be동사 실수) · -ing
    const third4 = third(v);
    const wrong = naive(v) !== third4 ? naive(v) : `${be(sub)} ${sub.n === 1 ? third4 : v}`;
    const choices = [...new Set([v, third4, wrong, ing(v)])];

    // 해설 = (주어가 몇 명인지) + (그래서 동사는 어떻게). 헷갈리는 주어는 설명(note)으로 앞부분을 대신한다.
    let hint;
    let head;
    let body;
    if (sub.n === 0) {
      hint = "I는 '나', You는 '너'예요.";
      head = `${who(sub)} ${numberWord(sub)}.`;
      body = `나와 너에게는 s를 붙이지 않아요. 그래서 ${v} 그대로!`;
    } else if (sub.n === 2) {
      hint = '주어가 몇 명인지 세어 보세요.';
      head = `${who(sub)} 여러 명!`;
      body = `s는 딱 1명일 때만 붙여요. 그래서 ${v} 그대로.`;
    } else if (kind(v) === 'has') {
      hint = 'have는 모양이 특별하게 바뀌어요.';
      head = `${who(sub)} 딱 1명이에요.`;
      body = 'have는 s를 붙이지 않고 has로 모양이 바뀌어요. 그래서 has!';
    } else if (kind(v) === 's') {
      hint = `주어 ${who(sub)} 몇 명일까요?`;
      head = `${who(sub)} 딱 1명이라`;
      body = `동사에 s를 붙여요. 그래서 ${right}!`;
    } else {
      hint = kind(v) === 'es' ? '동사가 -s · -sh · -ch · -x · -o로 끝나면?' : '자음 + y로 끝나면 y를 어떻게 바꿀까요?';
      head = `${who(sub)} 딱 1명이라`;
      body = `꼬리를 붙여요. ${why(v)} 그래서 ${right}!`;
    }
    const explain = sub.note ? `${sub.note} ${sub.n === 1 && !/[.!]$/.test(head) ? '그래서 ' : ''}${body}` : `${head} ${body}`;
    return { q: `${sub.s} (${v}) ${o}.`, choices, answer: [right], hint, explain };
  }

  // ---------- 영어: 일반동사 부정문 · 의문문 ----------
  function doDoes(level) {
    const negative = level === 0 || (level === 2 && Math.random() < 0.4);
    const pool = level === 2 ? [...SUBJECTS, ...TRICKY] : SUBJECTS;
    const verbs = level === 2 ? VERBS.filter((x) => kind(x[0]) !== 's') : VERBS.filter((x) => kind(x[0]) === 's');
    // 의문문에는 I를 쓰지 않고, 부정문에는 Everyone을 쓰지 않는다 (뜻이 애매해짐)
    const [sub, [v, o]] = pair(pool.filter((x) => (negative ? x.s !== 'Everyone' : x.s !== 'I')), verbs);
    const one = sub.n === 1;
    const note = sub.note ? `${sub.note} ` : '';

    // 도전: Does 뒤에 올 동사 모양 고르기
    if (level === 2 && !negative && one && Math.random() < 0.5) {
      return {
        q: `Does ${mid(sub)} ( ? ) ${o}?`, choices: [...new Set([v, third(v), naive(v) !== third(v) ? naive(v) : `${v}s`, ing(v)])], answer: [v],
        hint: 'Does가 이미 s를 가져갔어요.',
        explain: `${note}Does가 s를 가져갔으니 뒤의 동사는 원형 ${v}!${kind(v) === 'has' ? ' (has가 아니라 have)' : ''}`,
      };
    }
    if (negative) {
      const right = `${one ? "doesn't" : "don't"} ${v}`;
      return {
        q: `${sub.s} (not ${v}) ${o}.`, choices: [`don't ${v}`, `doesn't ${v}`, `doesn't ${third(v)}`, `not ${third(v)}`], answer: [right],
        hint: `주어 ${who(sub)} 몇 명일까요?`,
        explain: one ? `${note || `${who(sub)} 딱 1명이라 `}doesn't. doesn't가 s를 가져가서 뒤에는 원형 ${v}!`
          : `${note || `${who(sub)} ${numberWord(sub)}. `}그래서 don't + 원형 ${v}!`,
      };
    }
    return {
      q: `( ? ) ${mid(sub)} ${v} ${o}?`, choices: ['Do', 'Does', 'Is', 'Are'], answer: [one ? 'Does' : 'Do'],
      hint: '주어가 딱 1명인지 보세요.',
      explain: one ? `${sub.note ? `${sub.note} 그래서 ` : `${who(sub)} 딱 1명이라 `}Does로 물어요. 뒤의 동사는 원형 ${v} 그대로!`
        : `${note || `${who(sub)} ${numberWord(sub)}. `}그래서 Do로 물어요.`,
    };
  }

  const GENS = { 'linear-eq': linearEq, 'third-person': thirdPerson, 'do-does': doDoes };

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
