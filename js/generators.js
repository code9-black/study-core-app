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
  // 숫자 뒤 으로/로: 0·3·6으로 끝나면 '으로' (영·삼·육·십·백), 나머지는 '로' (1·7·8은 ㄹ받침이라 '로')
  // 숫자 뒤 이에요/예요
  const ieyo = (n) => (/[013678]$/.test(String(Math.abs(n))) ? '이에요' : '예요');
  const ro = (n) => (/[036]$/.test(String(Math.abs(n))) ? '으로' : '로');

  // ---------- 수학: 일차방정식 (이항) ----------
  // 기본 = 한 번 옮기기 · 응용 = 정리하고 옮기기, 바르게 옮긴 식 고르기, 문장으로 식 세우기 · 도전 = 두 단계 (양변의 x, 괄호, 문장으로 양변 식 세우기)
  // 이 개념은 '이항'까지라서 x 앞의 수로 나누는 문제는 만들지 않는다 (정리하면 x의 계수가 1).
  const flip = (n) => (n < 0 ? `+${-n}` : `-${n}`); // +3 → -3, -3 → +3
  const signed = (n) => (n < 0 ? `${n}` : `+${n}`);
  const J = (n, a, b) => `${n}${jo(String(Math.abs(n)), a, b)}`; // 3을, 4를 ...
  function linearEq(level) {
    if (level === 0) {
      const kind = pick(['plus', 'plus', 'minus', 'right']);
      const a = rnd(1, 9), x = rnd(1, 12);
      if (kind === 'minus') {
        const b = x - a;
        if (b <= 0) return linearEq(0);
        return { q: `$x - ${a} = ${b}$`, answer: [String(x)], hint: `-${J(a, '이', '가')} '=' 너머로 가면 +${a}`,
          explain: `-${J(a, '이', '가')} '=' 다리를 건너면 +${a}${ro(a)} 바뀌어요. $x = ${b} + ${a} = ${x}$` };
      }
      const b = x + a;
      if (kind === 'right') {
        return { q: `$${b} = x + ${a}$`, answer: [String(x)], hint: '$x$가 오른쪽에 있어도 똑같아요.',
          explain: `+${J(a, '을', '를')} 왼쪽으로 넘기면 -${a}. $${b} - ${a} = ${x}$, 그래서 $x = ${x}$` };
      }
      return { q: `$x + ${a} = ${b}$`, answer: [String(x)], hint: `+${J(a, '이', '가')} '=' 너머로 가면 -${a}`,
        explain: `+${J(a, '이', '가')} '=' 다리를 건너면 -${a}${ro(a)} 바뀌어요. $x = ${b} - ${a} = ${x}$` };
    }
    if (level === 1) {
      const kind = pick(['collect', 'collect', 'pick', 'word', 'word']);
      if (kind === 'collect') {
        // 숫자가 여러 개: 정리하고 옮기기
        let a, c, x;
        do { a = rnd(2, 9); c = rnd(1, 9); x = rnd(-5, 12); } while (a === c || x === 0);
        if (Math.random() < 0.5) {
          const d = x + a + c;
          return { q: `$x + ${a} = ${d} - ${c}$`, answer: [String(x)], inputmode: 'text', check_eq: `x + ${a} = ${d} - ${c}`,
            hint: '오른쪽부터 계산해 두면 쉬워요.',
            explain: `① 오른쪽 먼저: $${d} - ${c} = ${d - c}$ ② +${J(a, '을', '를')} 넘기면 -${a}: $x = ${d - c} - ${a} = ${x}$` };
        }
        const b = x + a - c;
        return { q: `$x + ${a} - ${c} = ${b}$`, answer: [String(x)], inputmode: 'text', check_eq: `x + ${a} - ${c} = ${b}`,
          hint: '왼쪽의 숫자를 하나씩 모두 넘겨요. 넘길 때마다 부호가 바뀌어요!',
          explain: `+${J(a, '은', '는')} -${a}${ro(a)}, -${J(c, '은', '는')} +${c}${ro(c)} 넘어가요. $x = ${b} - ${a} + ${c} = ${x}$` };
      }
      if (kind === 'pick') {
        // 바르게 옮긴 식 고르기. 오답 = 부호를 안 바꿈, 빼는 순서를 뒤집음, 오른쪽 수 부호까지 바꿈
        const a = pick([-9, -8, -7, -6, -5, -4, -3, 2, 3, 4, 5, 6, 7, 8, 9]);
        let b;
        do { b = rnd(-9, 12); } while (b === 0 || Math.abs(b) === Math.abs(a));
        const A = Math.abs(a);
        const ok = `$x = ${b} ${a < 0 ? '+' : '-'} ${A}$`;
        const noFlip = `$x = ${b} ${a < 0 ? '-' : '+'} ${A}$`;
        const swapped = `$x = ${a < 0 ? `-${A}` : A} - ${b < 0 ? `(${b})` : b}$`;
        const both = `$x = ${-b} ${a < 0 ? '+' : '-'} ${A}$`;
        return { q: `$x ${a < 0 ? '-' : '+'} ${A} = ${b}$ 에서 숫자를 오른쪽으로 바르게 옮긴 식은?`, choices: shuffle([ok, noFlip, swapped, both]), answer: [ok], prompt: '알맞은 식을 고르세요',
          hint: '옮기는 숫자만 부호가 바뀌어요. 원래 오른쪽에 있던 수는 그대로!',
          explain: `${signed(a)}${jo(String(A), '이', '가')} 넘어가면 ${flip(a)}. 오른쪽의 ${J(b, '은', '는')} 그대로 두고 뒤에 ${flip(a)}${jo(String(A), '을', '를')} 붙여요. 그래서 ${ok}` };
      }
      // 문장을 읽고 식 세우기
      const t = pick(['add', 'sub', 'money']);
      if (t === 'add') {
        const a = rnd(3, 15), x = rnd(2, 20);
        return { q: `어떤 수 $x$에 ${J(a, '을', '를')} 더했더니 ${J(x + a, '이', '가')} 되었어요. $x$는?`, answer: [String(x)], check_eq: `x + ${a} = ${x + a}`,
          hint: `식으로 쓰면 $x + ${a} = ${x + a}$`, explain: `식: $x + ${a} = ${x + a}$. +${J(a, '을', '를')} 넘기면 -${a}. $x = ${x + a} - ${a} = ${x}$` };
      }
      if (t === 'sub') {
        const a = rnd(3, 15), x = rnd(a + 1, a + 20);
        return { q: `어떤 수 $x$에서 ${J(a, '을', '를')} 뺐더니 ${J(x - a, '이', '가')} 되었어요. $x$는?`, answer: [String(x)], check_eq: `x - ${a} = ${x - a}`,
          hint: `식으로 쓰면 $x - ${a} = ${x - a}$`, explain: `식: $x - ${a} = ${x - a}$. -${J(a, '을', '를')} 넘기면 +${a}. $x = ${x - a} + ${a} = ${x}$` };
      }
      const spent = pick([500, 700, 800, 1000, 1200, 1500, 2000]), left = pick([300, 500, 1000, 1500, 2000, 2500]);
      return { q: `가지고 있던 돈 $x$원에서 ${spent}원짜리 간식을 사고 나니 ${left}원이 남았어요. 처음 가진 돈 $x$는?`,
        answer: [String(spent + left), `${spent + left}원`], check_eq: `x - ${spent} = ${left}`, suffix: '원',
        hint: `식으로 쓰면 $x - ${spent} = ${left}$`,
        explain: `식: $x - ${spent} = ${left}$. -${J(spent, '을', '를')} 넘기면 +${spent}. $x = ${left} + ${spent} = ${spent + left}$, 그래서 ${spent + left}원이에요.` };
    }
    // 도전: 두 단계
    const kind = pick(['both', 'both', 'paren', 'word2']);
    if (kind === 'paren') {
      // k(x + b) = (k-1)x + c → 괄호 풀기 → 양변 이항
      let k, b, x, c;
      do { k = rnd(2, 4); b = rnd(1, 6); x = rnd(-4, 9); c = x + k * b; } while (c <= 0 || x === 0);
      const rx = k - 1 === 1 ? 'x' : `${k - 1}x`;
      return { q: `$${k}(x + ${b}) = ${rx} + ${c}$`, answer: [String(x)], inputmode: 'text', check_eq: `${k}(x + ${b}) = ${rx} + ${c}`,
        hint: '괄호부터 풀어요. 앞의 수를 괄호 안 모두에 곱해요.',
        explain: `① 괄호 풀기: $${k}x + ${k * b} = ${rx} + ${c}$ ② $${rx}$${jo(rx, '은', '는')} 왼쪽으로, +${J(k * b, '은', '는')} 오른쪽으로 이항: $${k}x - ${rx} = ${c} - ${k * b}$ ③ 정리하면 $x = ${x}$` };
    }
    if (kind === 'word2') {
      const a = rnd(1, 9), x = rnd(2, 12), b = x + a;
      return { q: `어떤 수 $x$의 2배에 ${J(a, '을', '를')} 더한 값은, $x$에 ${J(b, '을', '를')} 더한 값과 같아요. $x$는?`, answer: [String(x)], check_eq: `2x + ${a} = x + ${b}`,
        hint: `식으로 쓰면 $2x + ${a} = x + ${b}$`,
        explain: `① 식: $2x + ${a} = x + ${b}$ ② $x$는 왼쪽으로, +${J(a, '은', '는')} 오른쪽으로 이항: $2x - x = ${b} - ${a}$ ③ $x = ${x}$` };
    }
    let a, x, b, c;
    do { a = rnd(2, 6); x = rnd(-6, 9); b = rnd(1, 9); c = x + b; } while (c === 0 || x === 0);
    const rx = a - 1 === 1 ? 'x' : `${a - 1}x`;
    return {
      q: `$${a}x + ${b} = ${rx} ${sgn(c)}$`, answer: [String(x)], inputmode: 'text',
      hint: '$x$가 있는 항은 왼쪽으로, 숫자는 오른쪽으로 옮겨요. 옮기면 부호가 바뀌어요!',
      explain: `① $${rx}$${jo(rx, '은', '는')} 왼쪽으로, +${J(b, '은', '는')} 오른쪽으로 이항: $${a}x - ${rx} = ${c} - ${b}$ ② 정리하면 $x = ${x}$`,
    };
  }

  // ---------- 수학: 소수와 합성수 ----------
  // 기본 = 약수 세기, 네 수 중 소수 · 합성수 고르기 (30 이하)
  // 응용 = 범위 안 소수 세기, 조건에 맞는 소수 찾기 (가장 큰 · 가장 작은), 쪼개지는 게 잘 안 보이는 수, 옳은 · 옳지 않은 설명
  // 도전 = 두 단계 (합이 홀수인 두 소수, 합성수 세기 = 전체 - 1 - 소수, 약수가 3개인 수)
  const divisors = (n) => { const d = []; for (let i = 1; i <= n; i++) if (n % i === 0) d.push(i); return d; };
  const isPrime = (n) => n > 1 && divisors(n).length === 2;
  const primesIn = (a, b) => { const p = []; for (let i = a; i <= b; i++) if (isPrime(i)) p.push(i); return p; };
  // 쪼개는 곱셈 하나: 15 → '3 \times 5' (1이 아닌 가장 작은 약수로)
  const split = (n) => { const d = divisors(n)[1]; return `${d} \\times ${n / d}`; };
  // 쪼갠 곱셈 뒤 조사: '2 × 10'으로 / '2 × 7'이라서 (뒤의 수 받침 기준)
  const tail = (n) => n / divisors(n)[1];
  const raseo = (n) => (/[013678]$/.test(String(n)) ? '이라서' : '라서');
  const pairsOf = (n) => divisors(n).filter((d) => d * d <= n).map((d) => `$${d} \\times ${n / d}$`).join(', ');
  const PRIME_FACTS = {
    true: ['2는 소수예요.', '1은 소수도 합성수도 아니에요.', '소수의 약수는 2개예요.', '합성수의 약수는 3개 이상이에요.', '가장 작은 소수는 2예요.',
      '가장 작은 합성수는 4예요.', '짝수인 소수는 2 하나뿐이에요.', '9는 합성수예요.'],
    false: ['1은 소수예요.', '소수는 모두 홀수예요.', '합성수는 모두 짝수예요.', '가장 작은 소수는 1이에요.', '2는 합성수예요.',
      '약수가 2개인 수는 합성수예요.', '자연수는 소수 아니면 합성수예요.', '홀수는 모두 소수예요.'],
  };
  const WHY_FACT = {
    '1은 소수예요.': '1은 약수가 1 하나뿐이라 소수가 아니에요.',
    '소수는 모두 홀수예요.': '2는 짝수인데 소수예요.',
    '합성수는 모두 짝수예요.': '9, 15처럼 홀수인 합성수도 있어요.',
    '가장 작은 소수는 1이에요.': '1은 소수가 아니에요. 가장 작은 소수는 2예요.',
    '2는 합성수예요.': '2의 약수는 1, 2로 2개라서 소수예요.',
    '약수가 2개인 수는 합성수예요.': '약수가 2개이면 소수예요.',
    '자연수는 소수 아니면 합성수예요.': '1은 소수도 합성수도 아니에요.',
    '홀수는 모두 소수예요.': '$9 = 3 \\times 3$처럼 홀수인 합성수도 있어요.',
  };
  function primeComposite(level) {
    const kind = pick([
      ['count', 'pickPrime', 'pickComp'],
      ['range', 'edge', 'tricky', 'facts'],
      ['oddSum', 'compCount', 'three', 'sumRange'],
    ][level]);
    if (kind === 'count') {
      const n = rnd(2, 30);
      const d = divisors(n);
      return { q: `${n}의 약수는 몇 개일까요?`, answer: [String(d.length), `${d.length}개`], suffix: '개',
        hint: `곱해서 ${J(n, '이', '가')} 되는 두 수를 모두 찾아요.`,
        explain: `곱해서 ${J(n, '이', '가')} 되는 것: ${pairsOf(n)}. 약수는 ${d.join(', ')} → ${d.length}개. 그래서 ${n}${jo(String(n), '은', '는')} ${d.length === 2 ? '소수' : '합성수'}예요.` };
    }
    if (kind === 'pickPrime' || kind === 'pickComp') {
      const wantPrime = kind === 'pickPrime';
      const P = primesIn(2, 30);
      const C = []; for (let i = 4; i <= 30; i++) if (!isPrime(i)) C.push(i);
      // 짝수 합성수만 있으면 너무 쉬워서 홀수 합성수를 섞는다
      const oddC = C.filter((n) => n % 2);
      const right = wantPrime ? pick(P) : pick(C);
      const others = wantPrime ? sample([...new Set([...sample(oddC, 2), ...sample(C, 3)])].filter((n) => n !== right), 3) : sample(P.filter((n) => n !== right), 3);
      const choices = [right, ...others].sort((a, b) => a - b).map(String);
      const comps = (wantPrime ? others : [right]).sort((a, b) => a - b);
      return { q: `다음 중 ${wantPrime ? '소수' : '합성수'}는?`, choices, answer: [String(right)],
        hint: wantPrime ? '더 작은 두 수의 곱으로 쪼개지는지 확인해요.' : '1과 자기 자신 말고 다른 약수가 있는 수를 찾아요.',
        explain: wantPrime
          ? `${comps.map((n) => `$${n} = ${split(n)}$`).join(', ')}${ro(tail(comps[comps.length - 1]))} 쪼개져요. ${right}${jo(String(right), '은', '는')} $1 \\times ${right}$뿐이라 약수가 2개 → 소수!`
          : `$${right} = ${split(right)}$${raseo(tail(right))} 약수가 ${divisors(right).join(', ')}로 ${divisors(right).length}개 → 합성수. ${others.sort((a, b) => a - b).join(', ')}${jo(String(others[others.length - 1]), '은', '는')} 약수가 2개뿐인 소수예요.` };
    }
    if (kind === 'range') {
      const a = rnd(1, 40), b = a + rnd(8, 12);
      const p = primesIn(a, b);
      return { q: `${a}부터 ${b}까지의 자연수 중에서 소수는 몇 개일까요?`, answer: [String(p.length), `${p.length}개`], suffix: '개',
        hint: '짝수(2 빼고)와 5의 배수(5 빼고)를 먼저 지우면 빨라요.',
        explain: `소수는 ${p.join(', ')} → ${p.length}개.${a === 1 ? ' 1은 소수가 아니에요.' : ''} 나머지는 더 작은 두 수의 곱으로 쪼개져요.` };
    }
    if (kind === 'edge') {
      // 어떤 수보다 작은 가장 큰 소수 / 큰 가장 작은 소수
      const below = Math.random() < 0.5;
      const n = rnd(12, 60);
      let p = below ? n - 1 : n + 1;
      const skipped = [];
      while (!isPrime(p)) { skipped.push(p); p += below ? -1 : 1; }
      if (!skipped.length) return primeComposite(1); // 바로 옆이 소수면 너무 쉬움
      return { q: `${n}보다 ${below ? '작은 자연수 중에서 가장 큰' : '큰 자연수 중에서 가장 작은'} 소수는?`, answer: [String(p)],
        hint: `${n}에서 ${below ? '하나씩 내려가며' : '하나씩 올라가며'} 쪼개지는지 확인해요.`,
        explain: `${skipped.map((m) => `$${m} = ${split(m)}$`).join(', ')}${ro(tail(skipped[skipped.length - 1]))} 쪼개져요. ${p}${jo(String(p), '은', '는')} $1 \\times ${p}$뿐이라 소수! 그래서 ${p}${ieyo(p)}.` };
    }
    if (kind === 'tricky') {
      // 쪼개지는 게 잘 안 보이는 홀수 합성수 (3 · 7 · 11 · 13의 배수)
      const T = [39, 51, 57, 69, 77, 87, 91, 93, 49, 63, 81, 33];
      const P = primesIn(31, 97);
      const asPrime = Math.random() < 0.5;
      const right = asPrime ? pick(P) : pick(T);
      const others = asPrime ? sample(T, 3) : sample(P, 3);
      const choices = [right, ...others].sort((a, b) => a - b).map(String);
      const comps = (asPrime ? others : [right]).sort((a, b) => a - b);
      return { q: `다음 중 ${asPrime ? '소수' : '합성수'}는?`, choices, answer: [String(right)],
        hint: '3으로 나누어떨어지는지 (각 자리 숫자의 합이 3의 배수인지), 7로 나누어떨어지는지 확인해 봐요.',
        explain: `${comps.map((n) => `$${n} = ${split(n)}$`).join(', ')}${asPrime ? `${ro(tail(comps[comps.length - 1]))} 쪼개져요.` : `${raseo(tail(right))} 합성수예요.`} ${asPrime ? `${right}${jo(String(right), '은', '는')} 어떤 수로도 나누어떨어지지 않는 소수예요.` : `나머지 ${others.sort((a, b) => a - b).join(', ')}${jo(String(Math.max(...others)), '은', '는')} 소수예요.`}` };
    }
    if (kind === 'facts') {
      const askTrue = Math.random() < 0.5;
      const right = pick(PRIME_FACTS[askTrue]);
      const others = sample(PRIME_FACTS[!askTrue], 3);
      const wrongs = askTrue ? others : [right];
      return { q: `다음 중 ${askTrue ? '옳은' : '옳지 않은'} 것은?`, choices: shuffle([right, ...others]), answer: [right],
        hint: '1과 2를 떠올려 봐요. 둘 다 특별한 수예요.',
        explain: `${askTrue ? `'${right}'가 옳아요. ` : ''}${wrongs.map((w) => `'${w}' → ${WHY_FACT[w]}`).join(' ')}` };
    }
    if (kind === 'oddSum') {
      // 두 소수의 합이 홀수 → 하나는 반드시 2
      const big = pick([3, 5, 11, 17, 29, 41, 47, 59, 71].filter((p) => isPrime(p)));
      const n = big + 2;
      return { q: `두 소수를 더했더니 ${J(n, '이', '가')} 되었어요. 두 소수 중 큰 수는?`, answer: [String(big)],
        hint: '홀수 + 홀수 = 짝수예요. 합이 홀수가 되려면?',
        explain: `① 2를 빼면 소수는 모두 홀수이고, 홀수 + 홀수는 짝수예요. ② 합 ${J(n, '이', '가')} 홀수이니까 한 수는 짝수인 소수 2! ③ 다른 수는 $${n} - 2 = ${big}$ (소수 맞음). 그래서 ${big}${ieyo(big)}.` };
    }
    if (kind === 'compCount') {
      const n = pick([10, 12, 15, 20, 25, 30]);
      const p = primesIn(1, n);
      const c = n - 1 - p.length;
      return { q: `1부터 ${n}까지의 자연수 중에서 합성수는 몇 개일까요?`, answer: [String(c), `${c}개`], suffix: '개',
        hint: '소수를 먼저 세고, 전체에서 소수와 1을 빼요.',
        explain: `① 소수: ${p.join(', ')} → ${p.length}개 ② 1은 소수도 합성수도 아니에요. ③ 합성수 = $${n} - 1 - ${p.length} = ${c}$, 그래서 ${c}개예요.` };
    }
    if (kind === 'sumRange') {
      const a = rnd(2, 30), b = a + rnd(6, 10);
      const p = primesIn(a, b);
      if (p.length < 2) return primeComposite(2);
      const sum = p.reduce((x, y) => x + y, 0);
      return { q: `${a}부터 ${b}까지의 자연수 중에서 소수를 모두 더하면?`, answer: [String(sum)],
        hint: '먼저 소수를 모두 찾고, 그다음 더해요.',
        explain: `① 소수 찾기: ${p.join(', ')} ② 모두 더하면 $${p.join(' + ')} = ${sum}$` };
    }
    // three: 약수가 3개인 수 = 소수를 두 번 곱한 수
    const n = pick([10, 20, 30, 50, 60, 100]);
    const sq = primesIn(2, 10).map((p) => p * p).filter((v) => v < n);
    return { q: `${n}보다 작은 자연수 중에서 약수가 정확히 3개인 수는 몇 개일까요?`, answer: [String(sq.length), `${sq.length}개`], suffix: '개',
      hint: '4의 약수는 1, 2, 4로 3개예요. 4는 2 × 2! 비슷한 수를 찾아봐요.',
      explain: `약수가 3개인 수는 소수를 두 번 곱한 수예요: ${sq.map((v) => `$${v} = ${Math.sqrt(v)} \\times ${Math.sqrt(v)}$`).join(', ')}. 예를 들어 ${sq[sq.length - 1]}의 약수는 ${divisors(sq[sq.length - 1]).join(', ')}. ${n}보다 작은 것은 ${sq.length}개예요.` };
  }

  // ---------- 수학: 소인수분해 (거듭제곱 포함) ----------
  // 기본 = 거듭제곱으로 쓰기 · 값 구하기, 작은 수 소인수분해 고르기
  // 응용 = 거꾸로 (소인수분해 → 수), 지수 읽기, 소인수 모두 고르기, 큰 수 소인수분해
  // 도전 = 두 단계 (제곱수 만들기: 곱하기 · 나누기, 빈칸을 나눗셈으로 찾아 거듭제곱으로)
  const factorize = (n) => {
    const f = [];
    for (let p = 2; n > 1; p++) {
      let e = 0;
      while (n % p === 0) { n /= p; e++; }
      if (e) f.push([p, e]);
    }
    return f;
  };
  const powTex = (p, e) => (e === 1 ? `${p}` : `${p}^${e}`);
  const facTex = (f) => f.map(([p, e]) => powTex(p, e)).join(' \\times ');
  const valueOf = (f) => f.reduce((v, [p, e]) => v * p ** e, 1);
  const repeatTex = (p, e) => Array(e).fill(p).join(' \\times ');
  // 나눗셈 과정: 60 → 2로 30, 2로 15, 3으로 5
  const ladder = (n) => {
    const steps = [];
    let m = n;
    for (const [p, e] of factorize(n)) for (let i = 0; i < e; i++) { if (m === p) break; steps.push(`${m} \\div ${p} = ${m / p}`); m /= p; }
    return steps;
  };
  // 소인수분해 보기 4개: 정답 + 학생 실수 (소수가 아닌 수가 섞임, 지수를 빼먹음, 지수를 바꿔 씀, 하나 더 곱함)
  function factorChoices(n) {
    const f = factorize(n);
    const ok = `$${facTex(f)}$`;
    const cands = [];
    const p0 = f[0][0];
    if (!isPrime(n / p0)) cands.push(`$${p0} \\times ${n / p0}$`);
    if (f.some(([, e]) => e > 1)) cands.push(`$${f.map(([p]) => p).join(' \\times ')}$`);
    if (f.length > 1 && f[0][1] !== f[1][1]) cands.push(`$${facTex([[f[0][0], f[1][1]], [f[1][0], f[0][1]], ...f.slice(2)])}$`);
    cands.push(`$${facTex(f.map(([p, e], i) => [p, i === f.length - 1 ? e + 1 : e]))}$`);
    cands.push(`$${facTex(f.map(([p, e], i) => [p, i === 0 ? e + 1 : e]))}$`);
    const d = divisors(n).filter((x) => x > 3 && x < n && !isPrime(x) && !isPrime(n / x));
    if (d.length) cands.push(`$${d[0]} \\times ${n / d[0]}$`);
    const choices = [ok];
    for (const c of cands) if (choices.length < 4 && !choices.includes(c)) choices.push(c);
    return { ok, choices: shuffle(choices), f };
  }
  const SMALL_N = [12, 18, 20, 24, 28, 36, 40, 44, 45, 48, 50, 54, 56, 63, 72, 75, 80];
  const BIG_N = [84, 90, 96, 108, 120, 126, 135, 140, 150, 168, 180, 196, 200, 225, 252];
  function primeFactor(level) {
    const kind = pick([
      ['powWrite', 'powValue', 'factorPick', 'factorPick'],
      ['reverse', 'exponent', 'factorsList', 'bigPick'],
      ['squareMul', 'squareDiv', 'missing'],
    ][level]);
    if (kind === 'powWrite') {
      const p = pick([2, 3, 5, 7]), e = rnd(3, 5); // 2번 곱하기는 보기 4개를 만들기 어려워 3번부터
      const cands = [`$${p}^${e}$`, `$${e}^${p}$`, `$${p} \\times ${e}$`, `$${p}^${e + 1}$`, `$${p}^${e - 1}$`];
      const choices = [];
      for (const c of cands) if (choices.length < 4 && !choices.includes(c) && !(c === `$${p}^${e - 1}$` && e - 1 < 2)) choices.push(c);
      return { q: `$${repeatTex(p, e)}$${jo(String(p), '을', '를')} 거듭제곱으로 나타내면?`, choices: shuffle(choices), answer: [`$${p}^${e}$`],
        hint: '곱한 수가 아래(밑), 곱한 횟수가 오른쪽 위(지수)!',
        explain: `${p}${jo(String(p), '을', '를')} ${e}번 곱했으니 밑은 ${p}, 지수는 ${e} → $${p}^${e}$. ${p} × ${e}${jo(String(e), '이', '가')} 아니라 ${p}${jo(String(p), '을', '를')} ${e}번 곱한 거예요.`,
        prompt: '거듭제곱으로 나타내기' };
    }
    if (kind === 'powValue') {
      let p, e;
      do { p = rnd(2, 5); e = rnd(2, 4); } while (p ** e > 125);
      return { q: `$${p}^${e}$의 값은?`, answer: [String(p ** e)],
        hint: `${p}${jo(String(p), '을', '를')} ${e}번 곱해요. ${p} × ${e}${jo(String(e), '이', '가')} 아니에요!`,
        explain: `$${p}^${e} = ${repeatTex(p, e)} = ${p ** e}$. $${p} \\times ${e} = ${p * e}$${jo(String(p * e), '은', '는')} 흔한 실수예요.` };
    }
    if (kind === 'factorPick' || kind === 'bigPick') {
      const n = pick(kind === 'factorPick' ? SMALL_N : BIG_N);
      const { ok, choices } = factorChoices(n);
      const steps = ladder(n);
      return { q: `${n}${jo(String(n), '을', '를')} 소인수분해한 것은?`, choices, answer: [ok],
        hint: '가장 작은 소수 2부터 나누어 봐요. 몫이 소수가 될 때까지!',
        explain: `① 소수로 계속 나누기: $${steps.join('$, $')}$ ② 나눈 소수와 마지막 몫을 모두 곱하면 $${n} = ${factorize(n).map(([p, e]) => repeatTex(p, e)).join(' \\times ')}$ ③ 같은 수는 거듭제곱으로: ${ok}. 소인수분해는 소수끼리만 곱해야 해요.`,
        prompt: '소인수분해' };
    }
    if (kind === 'reverse') {
      const n = pick([...SMALL_N, ...BIG_N.slice(0, 6)]);
      const f = factorize(n);
      // 조사는 마지막 소리 기준: '…× 3은', '…× 3의 제곱은'(지수가 있으면 항상 '은')
      const [lp, le] = f[f.length - 1];
      return { q: `$${facTex(f)}$${le > 1 ? '은' : jo(String(lp), '은', '는')} 어떤 수를 소인수분해한 것일까요?`, answer: [String(n)],
        hint: '거듭제곱을 먼저 계산하고, 모두 곱해요.',
        explain: `① 거듭제곱 먼저: ${f.filter(([, e]) => e > 1).map(([p, e]) => `$${powTex(p, e)} = ${p ** e}$`).join(', ')} ② 모두 곱하면 $${f.map(([p, e]) => p ** e).join(' \\times ')} = ${n}$` };
    }
    if (kind === 'exponent') {
      const n = pick([...SMALL_N, ...BIG_N].filter((v) => factorize(v).length >= 2));
      const f = factorize(n);
      const [p, e] = pick(f);
      return { q: `${n}${jo(String(n), '을', '를')} 소인수분해했을 때, 소인수 ${p}의 지수는?`, answer: [String(e)],
        hint: `${n}${jo(String(n), '을', '를')} ${p}${ro(p)} 몇 번 나눌 수 있는지 세어 봐요.`,
        explain: `$${n} = ${facTex(f)}$. ${p}${jo(String(p), '이', '가')} ${e}번 곱해져 있으니 지수는 ${e}${ieyo(e)}.` };
    }
    if (kind === 'factorsList') {
      const n = pick([...SMALL_N, ...BIG_N].filter((v) => factorize(v).some(([, e]) => e > 1)));
      const f = factorize(n);
      const ok = f.map(([p]) => p).join(', ');
      const repeated = f.flatMap(([p, e]) => Array(e).fill(p)).join(', ');
      const withOne = `1, ${ok}`;
      const divs = divisors(n).filter((d) => d > 1 && d < n).slice(0, f.length + 2).join(', ');
      const cands = [repeated, withOne, divs, f.map(([p]) => p).concat([f[f.length - 1][0] + (f[f.length - 1][0] === 2 ? 1 : 2)]).filter((v, i, a) => a.indexOf(v) === i).join(', ')];
      const choices = [ok];
      for (const c of cands) if (choices.length < 4 && !choices.includes(c)) choices.push(c);
      return { q: `${n}의 소인수를 모두 고르면?`, choices: shuffle(choices), answer: [ok],
        hint: '소인수 = 약수 중에서 소수인 것. 같은 수는 한 번만 써요.',
        explain: `$${n} = ${facTex(f)}$. 소인수는 이 식에 나오는 서로 다른 소수 ${ok}${ieyo(f[f.length - 1][0])}. 1은 소수가 아니고, 같은 수는 한 번만 써요.` };
    }
    if (kind === 'squareMul' || kind === 'squareDiv') {
      // n = k × m², k = 지수가 홀수인 소인수들의 곱
      let n, f, k;
      do { n = pick([12, 18, 20, 24, 27, 28, 45, 48, 50, 54, 63, 72, 75, 80, 90, 98, 108, 112, 120, 147, 150]); f = factorize(n); k = f.filter(([, e]) => e % 2).reduce((v, [p]) => v * p, 1); } while (k === 1);
      const mul = kind === 'squareMul';
      const result = mul ? n * k : n / k;
      const r = Math.round(Math.sqrt(result));
      return { q: `${mul ? `${n}에 될 수 있는 대로 작은 자연수를 곱해서` : `${n}${jo(String(n), '을', '를')} 될 수 있는 대로 작은 자연수로 나누어서`} 어떤 자연수의 제곱이 되게 하려고 해요. ${mul ? '곱할' : '나눌'} 수는?`, answer: [String(k)],
        hint: '먼저 소인수분해! 어떤 수의 제곱이 되려면 모든 지수가 짝수여야 해요.',
        explain: `① $${n} = ${facTex(f)}$ ② 제곱수가 되려면 지수가 모두 짝수여야 해요. 지수가 홀수인 소인수: ${f.filter(([, e]) => e % 2).map(([p]) => p).join(', ')} ③ 그래서 ${mul ? '곱할' : '나눌'} 수는 ${k}${ieyo(k)}. $${n} ${mul ? '\\times' : '\\div'} ${k} = ${result} = ${r}^2$` };
    }
    // missing: □ × 3² = 72 → □ = 8 = 2³
    let n, f;
    do { n = pick([24, 40, 48, 54, 56, 72, 80, 88, 96, 108, 135, 200]); f = factorize(n); } while (f.length < 2);
    const known = f[f.length - 1];
    const rest = f.slice(0, -1);
    const restVal = valueOf(rest);
    const okTex = `$${facTex(rest)}$`;
    // 오답: 지수를 하나 더 씀, 나누지 않고 전체를 소인수분해함, 밑과 지수를 바꿔 씀, 하나 덜 씀
    const cands = [`$${facTex(rest.map(([p, e]) => [p, e + 1]))}$`, `$${facTex(f)}$`,
      ...rest.filter(([p, e]) => e > 1 && e !== p).map(() => `$${facTex(rest.map(([p, e]) => (e > 1 ? [e, p] : [p, e])))}$`),
      `$${facTex(rest.map(([p, e]) => [p, Math.max(1, e - 1)]))}$`, `$${facTex([...rest, [known[0], 1]])}$`];
    const choices = [okTex];
    for (const c of cands) if (choices.length < 4 && !choices.includes(c)) choices.push(c);
    if (choices.length < 4) return primeFactor(2);
    return { q: `$\\square \\times ${powTex(known[0], known[1])} = ${n}$ 에서 $\\square$에 알맞은 수를 소인수분해한 꼴로 나타내면?`, choices: shuffle(choices), answer: [okTex],
      hint: '먼저 나눗셈으로 □를 구하고, 그 수를 소인수분해해요.',
      explain: `① ${known[1] > 1 ? `$${powTex(known[0], known[1])} = ${known[0] ** known[1]}$ 이니까 ` : ''}$\\square = ${n} \\div ${known[0] ** known[1]} = ${restVal}$ ② $${restVal} = ${facTex(rest)}$. 그래서 ${okTex}`,
      prompt: '알맞은 것 고르기' };
  }

  // ---------- 수학: 최대공약수 ----------
  // 기본 = 두 수의 최대공약수, 공약수가 아닌 것 고르기
  // 응용 = 소인수분해 꼴의 최대공약수, 세 수의 최대공약수, 공약수의 개수, 서로소 고르기
  // 도전 = 문장제 두 단계 (남김없이 나누어 주기 → 한 명이 받는 수, 가장 큰 정사각형 → 몇 장)
  const gcd2 = (a, b) => (b ? gcd2(b, a % b) : a);
  const wa = (n) => jo(String(n), '과', '와'); // 12와, 18과
  // 소인수분해 식 뒤 조사: 마지막이 거듭제곱이면 '제곱'으로 읽혀서 받침 있음
  const joF = (f, withFinal, without) => (f[f.length - 1][1] > 1 ? withFinal : jo(String(f[f.length - 1][0]), withFinal, without));
  // 최대공약수가 g가 되도록 두 수 만들기: g × m, g × k (m, k는 서로소)
  function gcdPair(gMin, gMax, maxN) {
    for (;;) {
      const g = rnd(gMin, gMax), m = rnd(1, 6), k = rnd(2, 7);
      if (m === k || gcd2(m, k) !== 1 || g * Math.max(m, k) > maxN) continue;
      const [a, b] = m < k ? [g * m, g * k] : [g * k, g * m];
      if (a === b || a === g && Math.random() < 0.7) continue; // 한 수가 최대공약수 자체인 경우는 가끔만
      return [a, b, g];
    }
  }
  // 나눗셈으로 최대공약수 구하는 과정: 공통 소수로 함께 나누기
  function gcdLadder(nums) {
    const steps = [];
    const used = [];
    let cur = [...nums];
    for (let p = 2; p <= Math.min(...cur); p++) {
      while (isPrime(p) && cur.every((v) => v % p === 0)) {
        cur = cur.map((v) => v / p);
        steps.push(`${p}${ro(p)} 함께 나누기 → ${cur.join(', ')}`);
        used.push(p);
      }
    }
    const prod = used.reduce((x, y) => x * y, 1);
    // 해설 한 줄: ① 2로 함께 나누기 → 6, 9 ② 3으로 … 더 함께 나눌 수 없어요. 나눈 수를 곱하면 2 × 3 = 6
    const text = `${steps.map((s, i) => `${'①②③④⑤⑥'[i]} ${s}`).join(' ')}. 더 함께 나눌 수 있는 수가 없어요. ${used.length > 1 ? `나눈 수를 모두 곱하면 $${used.join(' \\times ')} = ${prod}$` : `나눈 수는 ${prod}`}`;
    return { steps, prod, text };
  }
  function gcdGen(level) {
    const kind = pick([
      ['two', 'two', 'notCommon'],
      ['factored', 'three', 'count', 'coprime'],
      ['shareEach', 'shareMax', 'tile'],
    ][level]);
    if (kind === 'two') {
      const [a, b, g] = gcdPair(2, 9, 60);
      return { q: `${a}${wa(a)} ${b}의 최대공약수는?`, answer: [String(g)],
        hint: '두 수를 함께 나눌 수 있는 소수로 계속 나누어 봐요.',
        explain: `${gcdLadder([a, b]).text}. 최대공약수는 ${g}${ieyo(g)}.` };
    }
    if (kind === 'notCommon') {
      let a, b, g, common;
      do { [a, b, g] = gcdPair(6, 12, 72); common = divisors(g).filter((d) => d > 1); } while (common.length < 3);
      const onlyOne = [...divisors(a), ...divisors(b)].filter((d) => d > 1 && g % d !== 0 && d !== a && d !== b);
      if (!onlyOne.length) return gcdGen(0);
      const wrong = pick(onlyOne);
      const choices = [...sample(common, 3), wrong].sort((x, y) => x - y).map(String);
      const inA = a % wrong === 0;
      return { q: `다음 중 ${a}${wa(a)} ${b}의 공약수가 아닌 것은?`, choices, answer: [String(wrong)],
        hint: '공약수는 두 수를 모두 나누어떨어지게 하는 수예요. 보기마다 두 수로 나누어 봐요.',
        explain: `$${inA ? a : b} \\div ${wrong}$${jo(String(wrong), '은', '는')} 나누어떨어지지만 $${inA ? b : a} \\div ${wrong}$${jo(String(wrong), '은', '는')} 나누어떨어지지 않아요. 그래서 ${wrong}${jo(String(wrong), '은', '는')} 공약수가 아니에요. 공약수는 최대공약수 ${g}의 약수 ${divisors(g).join(', ')}뿐이에요.` };
    }
    if (kind === 'factored') {
      // 공통 소인수를 작은 지수로. 오답 = 큰 지수(최소공배수와 헷갈림), 모든 소인수, 지수를 더함
      const ps = sample([2, 3, 5, 7], rnd(2, 3)).sort((x, y) => x - y);
      const ea = ps.map(() => rnd(1, 3)), eb = ps.map(() => rnd(1, 3));
      if (ps.every((_, i) => ea[i] === eb[i])) return gcdGen(1);
      // 한 소인수는 한쪽에만 있게 해서 '공통'을 고르게 만든다
      const only = ps.length === 3 ? rnd(0, 2) : -1, side = Math.random() < 0.5; // 소인수가 셋일 때만 하나를 한쪽에서 뺀다
      const fa = ps.map((p, i) => [p, side && i === only ? 0 : ea[i]]).filter(([, e]) => e);
      const fb = ps.map((p, i) => [p, !side && i === only ? 0 : eb[i]]).filter(([, e]) => e);
      const common = ps.filter((p) => fa.some(([q]) => q === p) && fb.some(([q]) => q === p));
      if (!common.length) return gcdGen(1);
      const ex = (f, p) => (f.find(([q]) => q === p) || [p, 0])[1];
      const g = common.map((p) => [p, Math.min(ex(fa, p), ex(fb, p))]);
      const big = common.map((p) => [p, Math.max(ex(fa, p), ex(fb, p))]);
      const all = ps.map((p) => [p, Math.min(ex(fa, p) || 9, ex(fb, p) || 9)]);
      const sum = common.map((p) => [p, ex(fa, p) + ex(fb, p)]);
      const ok = `$${facTex(g)}$`;
      const choices = [ok];
      for (const f of [big, all, sum, common.map((p) => [p, Math.min(ex(fa, p), ex(fb, p)) + 1])]) {
        const c = `$${facTex(f)}$`;
        if (choices.length < 4 && !choices.includes(c) && valueOf(f) !== valueOf(g)) choices.push(c);
      }
      if (choices.length < 4) return gcdGen(1);
      return { q: `$${facTex(fa)}$${joF(fa, '과', '와')} $${facTex(fb)}$의 최대공약수는?`, choices: shuffle(choices), answer: [ok],
        hint: '두 식에 모두 있는 소인수만 골라서, 지수가 작은 쪽으로!',
        explain: `① 둘 다 있는 소인수: ${common.join(', ')}${ps.length > common.length ? ` (${ps.filter((p) => !common.includes(p)).join(', ')}${jo(String(ps.find((p) => !common.includes(p))), '은', '는')} 한쪽에만 있어서 빼요)` : ''} ② 지수는 작은 쪽: ${g.map(([p, e]) => `$${powTex(p, e)}$`).join(', ')} ③ 최대공약수는 ${ok}. 지수가 큰 쪽을 고르면 최소공배수와 헷갈린 거예요.` };
    }
    if (kind === 'three') {
      let g, ms;
      do { g = rnd(2, 8); ms = sample([1, 2, 3, 4, 5, 6, 7], 3).sort((x, y) => x - y); } while (gcd2(gcd2(ms[0], ms[1]), ms[2]) !== 1 || g * ms[2] > 72);
      const ns = ms.map((m) => g * m);
      return { q: `${ns[0]}, ${ns[1]}, ${ns[2]}의 최대공약수는?`, answer: [String(g)],
        hint: '세 수를 모두 함께 나눌 수 있는 소수로 나누어요.',
        explain: `${gcdLadder(ns).text}. 최대공약수는 ${g}${ieyo(g)}.` };
    }
    if (kind === 'count') {
      let a, b, g;
      do { [a, b, g] = gcdPair(4, 18, 90); } while (divisors(g).length < 3);
      const d = divisors(g);
      return { q: `${a}${wa(a)} ${b}의 공약수는 모두 몇 개일까요?`, answer: [String(d.length), `${d.length}개`], suffix: '개',
        hint: '공약수는 최대공약수의 약수예요. 먼저 최대공약수를 구해요.',
        explain: `① ${a}${wa(a)} ${b}의 최대공약수는 ${g} ② 공약수는 최대공약수의 약수: ${d.join(', ')} → ${d.length}개` };
    }
    if (kind === 'coprime') {
      // 서로소 = 최대공약수가 1
      const okPair = (() => { for (;;) { const x = rnd(4, 20), y = rnd(5, 27); if (x < y && gcd2(x, y) === 1 && !isPrime(x) && !isPrime(y)) return [x, y]; } })();
      const bad = [];
      while (bad.length < 3) {
        const g = pick([2, 3, 5]), x = g * rnd(2, 7), y = g * rnd(2, 9);
        if (x < y && !bad.some(([p, q]) => p === x && q === y)) bad.push([x, y]);
      }
      const fmt = ([x, y]) => `${x}, ${y}`;
      return { q: '다음 중 두 수가 서로소인 것은?', choices: shuffle([okPair, ...bad].map(fmt)), answer: [fmt(okPair)],
        hint: '서로소 = 최대공약수가 1. 두 수를 함께 나눌 수 있는 수(1 빼고)가 있는지 봐요.',
        explain: `${okPair[0]}${wa(okPair[0])} ${okPair[1]}${jo(String(okPair[1]), '은', '는')} 1 말고는 함께 나누는 수가 없어서 최대공약수가 1 → 서로소예요. ${bad.map(([x, y]) => `${x}, ${y}${jo(String(y), '은', '는')} ${gcd2(x, y)}${ro(gcd2(x, y))} 함께 나누어져요`).join('. ')}.` };
    }
    if (kind === 'shareEach' || kind === 'shareMax') {
      const [a, b, g] = gcdPair(3, 12, 96);
      const [x, y] = pick([['사과', '귤'], ['연필', '지우개'], ['초콜릿', '사탕'], ['빵', '우유']]);
      const max = kind === 'shareMax';
      const ask = max ? `최대 몇 명에게 나누어 줄 수 있을까요?` : `최대한 많은 학생에게 나누어 줄 때, 한 학생이 받는 ${x}${jo(x, '은', '는')} 몇 개일까요?`;
      const ans = max ? g : a / g;
      return { q: `${x} ${a}개와 ${y} ${b}개를 학생들에게 남김없이 똑같이 나누어 주려고 해요. ${ask}`, answer: [String(ans), `${ans}${max ? '명' : '개'}`], suffix: max ? '명' : '개',
        hint: '남김없이 똑같이, 최대한 많이 → 최대공약수!',
        explain: max
          ? `① 학생 수는 ${a}${wa(a)} ${b}${jo(String(b), '을', '를')} 모두 나누어떨어지게 하는 수 → 공약수 ② 최대한 많이 → 최대공약수 ${g} ③ 그래서 ${g}명이에요.`
          : `① 학생 수는 최대공약수: ${a}${wa(a)} ${b}의 최대공약수는 ${g}, 그래서 ${g}명 ② 한 학생이 받는 ${x}${jo(x, '은', '는')} $${a} \\div ${g} = ${a / g}$, ${a / g}개예요.` };
    }
    // tile: 가로 a, 세로 b 직사각형을 가장 큰 정사각형으로 빈틈없이 → 몇 장
    const [a, b, g] = gcdPair(2, 8, 48);
    const n = (a / g) * (b / g);
    return { q: `가로 ${b} cm, 세로 ${a} cm인 직사각형 종이를 남는 부분 없이 똑같은 크기의 정사각형으로 자르려고 해요. 정사각형을 가장 크게 자르면 모두 몇 장이 될까요?`, answer: [String(n), `${n}장`], suffix: '장',
      hint: '가장 큰 정사각형의 한 변 = 가로와 세로의 최대공약수',
      explain: `① 한 변은 ${b}${wa(b)} ${a}${jo(String(a), '을', '를')} 모두 나누어떨어지게 해야 하고, 가장 크게 → 최대공약수 ${g} cm ② 가로로 $${b} \\div ${g} = ${b / g}$장, 세로로 $${a} \\div ${g} = ${a / g}$장 ③ 모두 $${b / g} \\times ${a / g} = ${n}$장`,
      // 그림은 직사각형만 (잘린 칸을 그리면 답이 보인다)
      figure: (() => { const f = rectFig(b / g, a / g); f.shapes[1].label = `${b} cm`; f.shapes[2].label = `${a} cm`; return f; })() };
  }

  // ---------- 수학: 최소공배수 ----------
  // 기본 = 두 수의 최소공배수, 공배수가 아닌 것 고르기
  // 응용 = 소인수분해 꼴의 최소공배수, 세 수의 최소공배수, 범위 안 공배수 개수, 최대공약수 · 최소공배수 함께 고르기
  // 도전 = 문장제 두 단계 (동시에 출발하는 시각, 가장 작은 정사각형 → 카드 몇 장, 톱니바퀴 몇 바퀴)
  const lcm2 = (a, b) => (a / gcd2(a, b)) * b;
  // 나눗셈: 함께 나눈 소수 × 남은 몫
  function lcmLadder(nums) {
    const used = [];
    let cur = [...nums];
    const steps = [];
    for (let p = 2; p <= Math.max(...cur); p++) {
      // 세 수일 때는 두 수 이상을 나누는 소수로 나눈다 (못 나누는 수는 그대로 내려씀)
      while (isPrime(p) && cur.filter((v) => v % p === 0).length >= 2) {
        cur = cur.map((v) => (v % p === 0 ? v / p : v));
        steps.push(`${p}${ro(p)} 나누기 → ${cur.join(', ')}`);
        used.push(p);
      }
    }
    const all = [...used, ...cur.filter((v) => v > 1)];
    const prod = all.reduce((x, y) => x * y, 1);
    const text = `${steps.map((s, i) => `${'①②③④⑤⑥'[i]} ${s}`).join(' ')}. 더 함께 나눌 수 없어요. 최소공배수는 나눈 수와 남은 몫을 모두 곱해요: $${all.join(' \\times ')} = ${prod}$`;
    return { prod, text };
  }
  function lcmPair(maxL) {
    for (;;) {
      const g = rnd(2, 6), m = rnd(1, 5), k = rnd(2, 7);
      if (m === k || gcd2(m, k) !== 1) continue;
      const [a, b] = m < k ? [g * m, g * k] : [g * k, g * m];
      if (a === g && Math.random() < 0.7) continue;
      if (g * m * k <= maxL) return [a, b, g * m * k, g];
    }
  }
  function lcmGen(level) {
    const kind = pick([
      ['two', 'two', 'notMultiple'],
      ['factored', 'three', 'countUpTo', 'both'],
      ['bus', 'card', 'gear'],
    ][level]);
    if (kind === 'two') {
      const [a, b, L] = lcmPair(90);
      return { q: `${a}${wa(a)} ${b}의 최소공배수는?`, answer: [String(L)],
        hint: '함께 나눌 수 있는 소수로 나누고, 나눈 수와 남은 몫을 모두 곱해요.',
        explain: `${lcmLadder([a, b]).text}. 최소공배수는 ${L}${ieyo(L)}.` };
    }
    if (kind === 'notMultiple') {
      const [a, b, L] = lcmPair(36);
      const commons = [L, 2 * L, 3 * L, 4 * L];
      // 오답 후보: 한 수의 배수지만 다른 수의 배수는 아닌 것
      const onlyOne = [];
      for (let v = Math.min(a, b) * 2; v <= 4 * L; v += 1) if ((v % a === 0) !== (v % b === 0) && v !== a && v !== b) onlyOne.push(v);
      if (!onlyOne.length) return lcmGen(0);
      const wrong = pick(onlyOne);
      const choices = [...sample(commons, 3), wrong].sort((x, y) => x - y).map(String);
      const inA = wrong % a === 0;
      return { q: `다음 중 ${a}${wa(a)} ${b}의 공배수가 아닌 것은?`, choices, answer: [String(wrong)],
        hint: '공배수는 두 수로 모두 나누어떨어지는 수예요. 최소공배수의 배수만 공배수!',
        explain: `$${wrong} \\div ${inA ? a : b}$${jo(String(inA ? a : b), '은', '는')} 나누어떨어지지만 $${wrong} \\div ${inA ? b : a}$${jo(String(inA ? b : a), '은', '는')} 나누어떨어지지 않아요. 공배수는 최소공배수 ${L}의 배수 ${commons.join(', ')}, …예요.` };
    }
    if (kind === 'factored') {
      // 모든 소인수를 큰 지수로. 오답 = 작은 지수(최대공약수와 헷갈림), 공통 소인수만, 지수를 더함
      const ps = sample([2, 3, 5, 7], rnd(2, 3)).sort((x, y) => x - y);
      const only = ps.length === 3 ? rnd(0, 2) : -1, side = Math.random() < 0.5; // 소인수가 셋일 때만 하나를 한쪽에서 뺀다
      const fa = ps.map((p, i) => [p, side && i === only ? 0 : rnd(1, 3)]).filter(([, e]) => e);
      const fb = ps.map((p, i) => [p, !side && i === only ? 0 : rnd(1, 3)]).filter(([, e]) => e);
      const ex = (f, p) => (f.find(([q]) => q === p) || [p, 0])[1];
      const common = ps.filter((p) => ex(fa, p) && ex(fb, p));
      if (!common.length || common.every((p) => ex(fa, p) === ex(fb, p))) return lcmGen(1);
      const L = ps.map((p) => [p, Math.max(ex(fa, p), ex(fb, p))]);
      const small = common.map((p) => [p, Math.min(ex(fa, p), ex(fb, p))]);
      const commonBig = common.map((p) => [p, Math.max(ex(fa, p), ex(fb, p))]);
      const sum = ps.map((p) => [p, ex(fa, p) + ex(fb, p)]);
      const ok = `$${facTex(L)}$`;
      const choices = [ok];
      for (const f of [small, commonBig, sum, ps.map((p) => [p, Math.min(ex(fa, p) || 9, ex(fb, p) || 9)])]) {
        const c = `$${facTex(f)}$`;
        if (choices.length < 4 && !choices.includes(c) && valueOf(f) !== valueOf(L)) choices.push(c);
      }
      if (choices.length < 4) return lcmGen(1);
      return { q: `$${facTex(fa)}$${joF(fa, '과', '와')} $${facTex(fb)}$의 최소공배수는?`, choices: shuffle(choices), answer: [ok],
        hint: '두 식에 나오는 소인수를 모두, 지수는 큰 쪽으로!',
        explain: `① 나오는 소인수는 모두: ${ps.join(', ')} ② 지수는 큰 쪽: ${L.map(([p, e]) => `$${powTex(p, e)}$`).join(', ')} ③ 최소공배수는 ${ok}. 공통인 것만 작은 지수로 고르면 최대공약수예요.` };
    }
    if (kind === 'three') {
      let ns, L;
      do { ns = sample([2, 3, 4, 5, 6, 8, 9, 10, 12, 15], 3).sort((x, y) => x - y); L = lcm2(lcm2(ns[0], ns[1]), ns[2]); } while (L > 120 || L === ns[2]);
      return { q: `${ns[0]}, ${ns[1]}, ${ns[2]}의 최소공배수는?`, answer: [String(L)],
        hint: '두 수 이상을 나눌 수 있는 소수로 나눠요. 못 나누는 수는 그대로 내려써요.',
        explain: `${lcmLadder(ns).text}. 최소공배수는 ${L}${ieyo(L)}.` };
    }
    if (kind === 'countUpTo') {
      const [a, b, L] = lcmPair(40);
      const lim = pick([100, 150, 200]);
      const n = Math.floor(lim / L);
      if (n < 2) return lcmGen(1);
      return { q: `${a}${wa(a)} ${b}의 공배수 중에서 ${lim} 이하인 수는 모두 몇 개일까요?`, answer: [String(n), `${n}개`], suffix: '개',
        hint: '공배수는 최소공배수의 배수예요. 먼저 최소공배수를 구해요.',
        explain: `① 최소공배수는 ${L} ② 공배수는 ${L}의 배수: ${Array.from({ length: Math.min(n, 4) }, (_, i) => L * (i + 1)).join(', ')}${n > 4 ? ', …' : ''} ③ $${lim} \\div ${L}$의 몫이 ${n}이니까 ${n}개예요.` };
    }
    if (kind === 'both') {
      const [a, b, L, g] = lcmPair(90);
      if (g === 1) return lcmGen(1);
      const fmt = (x, y) => `${x}, ${y}`;
      const ok = fmt(g, L);
      const cands = [fmt(L, g), fmt(g, a * b), fmt(g === 2 ? 1 : g / (divisors(g)[1]), L), fmt(g, L * 2)];
      const choices = [ok];
      for (const c of cands) if (choices.length < 4 && !choices.includes(c)) choices.push(c);
      return { q: `${a}${wa(a)} ${b}의 최대공약수와 최소공배수를 차례로 쓴 것은?`, choices: shuffle(choices), answer: [ok], prompt: '최대공약수, 최소공배수 순서로',
        hint: '함께 나눈 수만 곱하면 최대공약수, 남은 몫까지 곱하면 최소공배수!',
        explain: `${lcmLadder([a, b]).text.replace(/ 최소공배수는 나눈 수와.*$/, '')} 최대공약수는 나눈 수만 곱한 ${g}, 최소공배수는 남은 몫까지 곱한 ${L}. 두 수를 그냥 곱한 ${a * b}${jo(String(a * b), '은', '는')} 최소공배수가 아니에요.` };
    }
    if (kind === 'bus') {
      const [a, b, L] = lcmPair(150);
      if (L < 20) return lcmGen(2);
      const h = pick([7, 8, 9]);
      const time = (min) => { const hh = h + Math.floor(min / 60), mm = min % 60; return `오전 ${hh}시${mm ? ` ${mm}분` : ''}`; };
      const ok = time(L);
      const choices = [ok];
      for (const m of [gcd2(a, b), a + b, L + gcd2(a, b), 2 * L, a * b]) if (choices.length < 4 && m !== L && h + Math.floor(m / 60) < 12 && !choices.includes(time(m))) choices.push(time(m));
      if (choices.length < 4) return lcmGen(2);
      return { q: `버스 가는 ${a}분마다, 버스 나는 ${b}분마다 출발해요. 오전 ${h}시에 두 버스가 동시에 출발했다면, 다음에 처음으로 다시 동시에 출발하는 시각은?`, choices: shuffle(choices), answer: [ok],
        hint: "'동시에 다시' → 두 수의 공배수 중 가장 작은 수!",
        explain: `① 가는 ${a}분, 나는 ${b}분마다 출발하니까, 다시 같이 출발하는 때는 ${a}${wa(a)} ${b}의 공배수 ② 처음으로 → 최소공배수 ${L}분 ③ 오전 ${h}시에서 ${L}분 뒤는 ${ok}${L >= 60 ? ` (${L}분 = ${Math.floor(L / 60)}시간${L % 60 ? ` ${L % 60}분` : ''})` : ''}이에요.` };
    }
    if (kind === 'card') {
      const [a, b, L] = lcmPair(36);
      const n = (L / a) * (L / b);
      return { q: `가로 ${b} cm, 세로 ${a} cm인 카드를 같은 방향으로 빈틈없이 늘어놓아 가장 작은 정사각형을 만들려고 해요. 카드는 모두 몇 장 필요할까요?`, answer: [String(n), `${n}장`], suffix: '장',
        hint: '가장 작은 정사각형의 한 변 = 가로와 세로의 최소공배수',
        explain: `① 정사각형의 한 변은 ${b}의 배수이면서 ${a}의 배수, 가장 작게 → 최소공배수 ${L} cm ② 가로로 $${L} \\div ${b} = ${L / b}$장, 세로로 $${L} \\div ${a} = ${L / a}$장 ③ 모두 $${L / b} \\times ${L / a} = ${n}$장`,
        figure: (() => { const f = rectFig(b / gcd2(a, b), a / gcd2(a, b)); f.shapes[1].label = `${b} cm`; f.shapes[2].label = `${a} cm`; return f; })() };
    }
    // gear: 톱니 a개, b개가 맞물려 돌 때 처음 맞물린 톱니가 다시 만나려면 A는 몇 바퀴
    const [a, b, L] = lcmPair(120);
    const askA = Math.random() < 0.5;
    return { q: `톱니가 ${a}개인 톱니바퀴 가와 ${b}개인 톱니바퀴 나가 맞물려 돌아요. 처음에 맞물렸던 톱니끼리 다시 처음으로 맞물리려면, 톱니바퀴 ${askA ? '가' : '나'}는 몇 바퀴 돌아야 할까요?`, answer: [String(askA ? L / a : L / b), `${askA ? L / a : L / b}바퀴`], suffix: '바퀴',
      hint: '맞물린 톱니의 수가 처음으로 같아질 때 → 최소공배수!',
      explain: `① 두 바퀴가 맞물린 톱니 수는 늘 같아요. 그 수가 ${a}의 배수이면서 ${b}의 배수일 때 다시 만나요 → 최소공배수 ${L}개 ② 톱니바퀴 ${askA ? '가' : '나'}는 $${L} \\div ${askA ? a : b} = ${askA ? L / a : L / b}$바퀴` };
  }

  // ---------- 수학: 정수와 유리수 (수직선 포함) ----------
  // 기본 = 상황을 부호로, 정수 · 음수 고르기, 수직선의 정수 점 읽기
  // 응용 = 정수가 아닌 유리수 고르기, 옳은 설명, 수직선의 분수 · 소수 점 읽기, 종류별 개수 세기
  // 도전 = 두 단계 (두 점의 한가운데, 어떤 점에서 거리가 같은 두 수, 개수 두 가지를 세어 더하기)
  // 수: { tex, v(값), int(정수인지) }
  const N = {
    int: (v) => ({ tex: v > 0 ? `+${v}` : `${v}`, v, int: true }),
    frac: (n, d) => ({ tex: `${n < 0 ? '-' : '+'}\\dfrac{${Math.abs(n)}}{${d}}`, v: n / d, int: false }),
    dec: (v) => ({ tex: v > 0 ? `+${v}` : `${v}`, v, int: false }),
  };
  const zero = { tex: '0', v: 0, int: true };
  const randInt = (lo = -9, hi = 9) => { let v; do { v = rnd(lo, hi); } while (v === 0); return N.int(v); };
  const randFrac = () => { const d = pick([2, 3, 4, 5]); let n; do { n = rnd(-d * 2 + 1, d * 2 - 1); } while (n === 0 || n % d === 0 || gcd2(Math.abs(n), d) !== 1); return N.frac(n, d); };
  const randDec = () => N.dec(pick([-3.5, -2.5, -1.5, -0.5, -0.3, 0.5, 1.5, 2.5, 0.7, -1.2, 3.4]));
  const T = (x) => `$${x.tex}$`;
  // 수직선 그림: lo ~ hi 정수 눈금, 점들 [{ v, name }]
  function numLine(lo, hi, pts) {
    const shapes = [{ segment: [[lo - 0.6, 0], [hi + 0.6, 0]] }];
    for (let i = lo; i <= hi; i++) {
      shapes.push({ segment: [[i, -0.18], [i, 0.18]] });
      shapes.push(lab(String(i), i, -0.6));
    }
    pts.forEach((p) => shapes.push({ dot: [p.v, 0] }, lab(p.name, p.v, 0.65)));
    return { type: 'geometry', box: [lo - 0.9, 1.3, hi + 0.9, -1.2], shapes };
  }
  const INT_FACTS = {
    true: ['0은 양수도 음수도 아니에요.', '모든 정수는 유리수예요.', '음의 정수 중 가장 큰 수는 -1이에요.', '자연수는 양의 정수예요.', '$-\\dfrac{1}{2}$은 정수가 아닌 유리수예요.', '$1.5$는 분수로 나타낼 수 있어서 유리수예요.'],
    false: ['0은 양수예요.', '음수는 모두 정수예요.', '가장 작은 정수는 -1이에요.', '유리수는 모두 정수예요.', '$-3$은 유리수가 아니에요.', '$+\\dfrac{4}{2}$는 정수가 아니에요.'],
  };
  const WHY_INT = {
    '0은 양수예요.': '0은 양수도 음수도 아니에요.',
    '음수는 모두 정수예요.': '$-\\dfrac{1}{2}$, $-0.5$처럼 정수가 아닌 음수도 있어요.',
    '가장 작은 정수는 -1이에요.': '-2, -3, … 처럼 더 작은 정수가 끝없이 있어요.',
    '유리수는 모두 정수예요.': '$\\dfrac{1}{2}$처럼 정수가 아닌 유리수도 있어요.',
    '$-3$은 유리수가 아니에요.': '정수도 분수로 나타낼 수 있어서 유리수예요 ($-3 = -\\dfrac{3}{1}$).',
    '$+\\dfrac{4}{2}$는 정수가 아니에요.': '$\\dfrac{4}{2} = 2$라서 정수예요.',
  };
  function integerRational(level) {
    const kind = pick([
      ['sign', 'pickInt', 'pickNeg', 'lineInt'],
      ['pickNonInt', 'facts', 'lineFrac', 'count'],
      ['middle', 'distance', 'countSum'],
    ][level]);
    if (kind === 'sign') {
      // 기준 상황이 +이면 반대 상황은 -. 오답 = 부호 반대, 기준 수를 그대로 씀
      const S = pick([
        // ga: 단위를 읽은 소리 뒤 조사 (도가, 원이, 층이, 미터가, 킬로그램이)
        { base: 5, unit: ' °C', ga: '가', q: (k) => `영상 5 °C를 $+5$ °C로 나타낼 때, 영하 ${k} °C는?`, ks: [1, 2, 3, 4, 6, 7, 8] },
        { base: 1000, unit: '원', ga: '이', q: (k) => `1000원 이익을 $+1000$원으로 나타낼 때, ${k}원 손해는?`, ks: [300, 500, 700, 2000] },
        { base: 3, unit: '층', ga: '이', q: (k) => `지상 3층을 $+3$층으로 나타낼 때, 지하 ${k}층은?`, ks: [1, 2, 4] },
        { base: 200, unit: ' m', ga: '가', q: (k) => `해발 200 m를 $+200$ m로 나타낼 때, 해수면 아래 ${k} m는?`, ks: [10, 30, 50, 100] },
        { base: -5, unit: ' kg', ga: '이', q: (k) => `5 kg 감소를 $-5$ kg으로 나타낼 때, ${k} kg 증가는?`, ks: [1, 2, 3, 4, 6, 8] },
      ]);
      const k = pick(S.ks);
      const v = S.base > 0 ? -k : k;
      const fmt = (x) => `$${x > 0 ? '+' : ''}${x}$${S.unit}`;
      return { q: S.q(k), choices: shuffle([fmt(v), fmt(-v), fmt(S.base), fmt(-S.base)]), answer: [fmt(v)],
        hint: '서로 반대되는 상황은 부호를 반대로 붙여요.',
        explain: `${fmt(S.base)}${S.ga} 기준이에요. 반대 상황이니까 부호를 반대로: ${fmt(v)}` };
    }
    if (kind === 'pickInt' || kind === 'pickNeg') {
      const neg = kind === 'pickNeg';
      const right = neg ? pick([randInt(-9, -1), N.frac(-1, pick([2, 3, 4])), N.dec(pick([-0.5, -1.5, -2.5]))]) : pick([randInt(), randInt(), zero]);
      const pool = neg ? [randInt(1, 9), zero, N.frac(1, pick([2, 3, 5])), N.dec(pick([0.5, 1.5, 2.5])), randInt(1, 9)] : [randFrac(), randFrac(), randDec(), randDec(), randFrac()];
      const others = pool.filter((x, i, a) => a.findIndex((y) => y.tex === x.tex) === i && x.tex !== right.tex).slice(0, 3);
      if (others.length < 3) return integerRational(0);
      const choices = shuffle([right, ...others]).map(T);
      return { q: `다음 중 ${neg ? '음수' : '정수'}인 것은?`, choices, answer: [T(right)],
        hint: neg ? '-가 붙은 수가 음수예요. 0은 음수가 아니에요.' : '정수 = 양의 정수, 0, 음의 정수. 분수나 소수로만 나타나는 수는 정수가 아니에요.',
        explain: neg ? `-가 붙은 ${T(right)}${jo(right.tex.replace(/\D/g, '').slice(-1), '이', '가')} 0보다 작은 음수예요. ${others.some((o) => o.v === 0) ? '0은 양수도 음수도 아니고, ' : ''}나머지는 양수예요.`
          : `${T(right)}${right.v === 0 ? '은 정수예요 (0도 정수!).' : `${jo(String(Math.abs(right.v)), '은', '는')} 정수예요.`} 나머지는 분수나 소수라서 정수가 아닌 유리수예요.` };
    }
    if (kind === 'lineInt' || kind === 'lineFrac') {
      const frac = kind === 'lineFrac';
      const v = frac ? pick([-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5]) : pick([-4, -3, -2, -1, 1, 2, 3, 4]);
      const right = frac ? (Number.isInteger(v * 2) ? N.frac(v * 2, 2) : N.dec(v)) : N.int(v);
      const near = frac ? [N.frac(-v * 2, 2), N.int(Math.trunc(v)), N.int(Math.trunc(v) + Math.sign(v))].filter((x) => x.v !== 0)
        : [N.int(-v), N.int(v + 1), N.int(v - 1)].filter((x) => x.v !== 0);
      const choices = [T(right)];
      for (const x of near) if (choices.length < 4 && !choices.includes(T(x)) && x.v !== right.v) choices.push(T(x));
      while (choices.length < 4) { const x = N.int(rnd(-5, 5) || 5); if (!choices.includes(T(x)) && x.v !== right.v) choices.push(T(x)); }
      return { q: '수직선 위의 점 A가 나타내는 수는?', figure: numLine(-5, 5, [{ v, name: 'A' }]), choices: shuffle(choices), answer: [T(right)],
        hint: frac ? '두 눈금 사이 한가운데에 있어요.' : '0에서 오른쪽은 +, 왼쪽은 -',
        explain: frac ? `점 A는 ${Math.trunc(v)}${wa(Math.trunc(v))} ${Math.trunc(v) + Math.sign(v)} 사이의 한가운데예요. 그래서 ${T(right)}${v < 0 ? ' (0의 왼쪽이라 음수)' : ' (0의 오른쪽이라 양수)'}.`
          : `점 A는 0에서 ${v > 0 ? '오른쪽' : '왼쪽'}으로 ${Math.abs(v)}칸. 그래서 ${T(right)}예요.`.replace(`${T(right)}예요`, `${T(right)}${ieyo(Math.abs(v))}`) };
    }
    if (kind === 'pickNonInt') {
      const right = pick([randFrac(), randDec()]);
      const others = [];
      while (others.length < 3) {
        const x = pick([randInt(), zero, N.frac(pick([2, -2, 3, -3]) * 2, 2), N.frac(pick([3, -3, 6]) * 3, 3)]);
        if (!others.some((o) => o.tex === x.tex)) others.push(x);
      }
      const tricky = others.filter((o) => /dfrac/.test(o.tex));
      return { q: '다음 중 정수가 아닌 유리수는?', choices: shuffle([right, ...others]).map(T), answer: [T(right)],
        hint: '분수가 약분되어 정수가 되는지 확인해요!',
        explain: `${T(right)}${jo(right.tex.replace(/\D/g, '').slice(-1) || '0', '은', '는')} 정수로 나타낼 수 없어요.${tricky.length ? ` ${tricky.map((x) => `$${x.tex} = ${x.v}$`).join(', ')}처럼 약분하면 정수가 되는 분수는 정수예요.` : ''} 0도 정수예요.` };
    }
    if (kind === 'facts') {
      const askTrue = Math.random() < 0.5;
      const right = pick(INT_FACTS[askTrue]);
      const others = sample(INT_FACTS[!askTrue], 3);
      const wrongs = askTrue ? others : [right];
      return { q: `다음 중 ${askTrue ? '옳은' : '옳지 않은'} 것은?`, choices: shuffle([right, ...others]), answer: [right],
        hint: '0, 정수, 분수가 어디에 속하는지 떠올려 봐요.',
        explain: `${askTrue ? `'${right}' 이 말이 옳아요. ` : ''}${wrongs.map((w) => `'${w}' → ${WHY_INT[w]}`).join(' ')}` };
    }
    if (kind === 'count' || kind === 'countSum') {
      const list = shuffle([randInt(-9, -1), randInt(1, 9), zero, randFrac(), randDec(), pick([randInt(), randFrac()])]).filter((x, i, a) => a.findIndex((y) => y.tex === x.tex) === i);
      const negs = list.filter((x) => x.v < 0), ints = list.filter((x) => x.int);
      const listTex = list.map(T).join(', ');
      if (kind === 'count') {
        const askNeg = Math.random() < 0.5;
        const n = (askNeg ? negs : ints).length;
        return { q: `다음 수 중에서 ${askNeg ? '음수' : '정수'}는 모두 몇 개일까요?\n${listTex}`, answer: [String(n), `${n}개`], suffix: '개',
          hint: askNeg ? '-가 붙은 수를 세요. 0은 음수가 아니에요.' : '양의 정수, 0, 음의 정수를 세요.',
          explain: `${askNeg ? '음수' : '정수'}: ${(askNeg ? negs : ints).map(T).join(', ') || '없음'} → ${n}개${askNeg ? '' : '. 0도 정수예요'}.` };
      }
      const a = ints.length, b = negs.length;
      return { q: `다음 수 중에서 정수의 개수를 $a$, 음수의 개수를 $b$라고 할 때, $a + b$의 값은?\n${listTex}`, answer: [String(a + b)],
        hint: '정수와 음수를 따로 세어요. 둘 다에 속하는 수(음의 정수)는 양쪽에서 다 세요.',
        explain: `① 정수: ${ints.map(T).join(', ')} → $a = ${a}$ ② 음수: ${negs.map(T).join(', ') || '없음'} → $b = ${b}$ ③ $a + b = ${a + b}$` };
    }
    if (kind === 'middle') {
      let p, q;
      do { p = rnd(-6, 2); q = rnd(-2, 6); } while (q - p < 2 || (q - p) % 2 || p === 0 && q === 0);
      const m = (p + q) / 2;
      return { q: `수직선에서 ${p}${wa(p)} ${q}${jo(String(Math.abs(q)), '을', '를')} 나타내는 두 점의 한가운데에 있는 점이 나타내는 수는?`, answer: [String(m)], inputmode: 'text',
        figure: numLine(-6, 6, [{ v: p, name: '' }, { v: q, name: '' }]),
        hint: '두 점 사이가 몇 칸인지 세고, 그 절반만큼 가요.',
        explain: `① 두 점 사이는 ${p}부터 ${q}까지 ${q - p}칸 ② 절반은 ${(q - p) / 2}칸 ③ ${p}에서 오른쪽으로 ${(q - p) / 2}칸 가면 ${m}${ieyo(Math.abs(m))}.` };
    }
    if (kind === 'distance') {
      const c = rnd(-4, 4), d = rnd(2, 5);
      const ok = `${c - d}, ${c + d}`;
      const choices = [ok];
      for (const s of [`${c - d}, ${c + d - 1}`, `${-c - d}, ${-c + d}`, `${c}, ${c + d}`, `${c - d + 1}, ${c + d}`, `${-d}, ${d}`]) if (choices.length < 4 && !choices.includes(s)) choices.push(s);
      return { q: `수직선에서 ${c}${jo(String(Math.abs(c)), '을', '를')} 나타내는 점 P로부터 거리가 ${d}인 점이 나타내는 두 수는?`, choices: shuffle(choices), answer: [ok],
        figure: numLine(c - d - 1, c + d + 1, [{ v: c, name: 'P' }]),
        hint: `${c}에서 왼쪽으로 ${d}칸, 오른쪽으로 ${d}칸 가 봐요.`,
        explain: `① 왼쪽으로 ${d}칸: $${c} - ${d} = ${c - d}$ ② 오른쪽으로 ${d}칸: $${c} + ${d} = ${c + d}$ ③ 그래서 ${ok}${ieyo(Math.abs(c + d))}.` };
    }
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
  // 영어 주어 뒤 조사: Tom, My mom, Everyone, This book, My bag, It처럼 소리가 받침으로 끝나면 '은', 아니면 '는'
  const eunT = (t) => (/(m|k|g|one)$|(^|\s)it$/i.test(t) ? '은' : '는');
  const eun = (sub) => eunT(sub.s);
  const who = (sub) => `${sub.s}${eun(sub)}`;
  // 문장 가운데로 가면 대명사·한정사는 소문자로 (Does she…, Does my mom…)
  const LOWER_IN_MIDDLE = ['He', 'She', 'It', 'They', 'We', 'You', 'My', 'Our', 'The', 'This', 'Everyone', 'Each'];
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

  // ---------- 영어: be동사 am / is / are (Basic Grammar 1. 현재 Unit 1~2) ----------
  // 기본 = 주어 보고 am · is · are 고르기, 줄임말, be + not 빈칸, 의문문 첫 단어
  // 응용 = 문장 바꾸기(부정문 · 의문문), 짧은 대답, 빈칸에 들어갈 말이 다른 것, 바른 문장 고르기
  // 도전 = 두 단계 (헷갈리는 주어로 문장 바꾸기, 질문과 대답 두 빈칸, 헷갈리는 주어로 바른 문장 고르기)
  // 주어: n(0 = I·You, 1 = 딱 1명/1개, 2 = 여러 명/개), who(kid · adult · any · thing), p(대답할 때 대명사, null이면 대답 문제에 안 씀)
  const BE_SUBJ = [
    { s: 'I', n: 0, who: 'any', p: null }, { s: 'You', n: 0, who: 'any', p: 'I' },
    { s: 'He', n: 1, who: 'any', p: 'he' }, { s: 'She', n: 1, who: 'any', p: 'she' },
    { s: 'Tom', n: 1, who: 'kid', p: 'he' }, { s: 'Mina', n: 1, who: 'kid', p: 'she' },
    { s: 'My brother', n: 1, who: 'kid', p: 'he' }, { s: 'My sister', n: 1, who: 'kid', p: 'she' },
    { s: 'My mom', n: 1, who: 'adult', p: 'she' }, { s: 'My dad', n: 1, who: 'adult', p: 'he' },
    { s: 'Our teacher', n: 1, who: 'adult', p: null },
    { s: 'We', n: 2, who: 'any', p: null }, { s: 'They', n: 2, who: 'any', p: 'they' },
    { s: 'My friends', n: 2, who: 'kid', p: 'they' }, { s: 'The students', n: 2, who: 'kid', p: 'they' },
    { s: 'It', n: 1, who: 'thing', p: 'it' }, { s: 'This book', n: 1, who: 'thing', p: 'it' },
    { s: 'My bag', n: 1, who: 'thing', p: 'it' }, { s: 'The cups', n: 2, who: 'thing', p: 'they' },
  ];
  // 헷갈리는 주어 (도전용). noNeg: 부정문에 쓰면 뜻이 애매해짐
  const BE_TRICKY = [
    { s: 'Everyone', n: 1, who: 'any', p: null, noNeg: true, why: '딱 1명처럼', note: "Everyone(모두)은 뜻은 여러 명 같지만, 문법에서는 '딱 1명'처럼 써요." },
    { s: 'Each student', n: 1, who: 'kid', p: null, why: '한 명 한 명', note: "Each student(학생 한 명 한 명)는 '딱 1명'처럼 써요." },
    { s: 'Tom and Mina', n: 2, who: 'kid', p: 'they', why: '두 명', note: 'Tom and Mina는 Tom과 Mina 두 명이에요.' },
    { s: 'My sister and I', n: 2, who: 'kid', p: null, why: '두 명', note: "My sister and I는 '언니(누나)와 나' 두 명이에요. I가 있어도 am이 아니에요." },
    { s: 'My parents', n: 2, who: 'adult', p: 'they', why: '두 명', note: 'My parents(우리 부모님)는 엄마와 아빠 두 명이에요.' },
  ];
  // 뒷말: [말, 어울리는 주어(person = 사람 누구나), 수(0 = 아무나, 1 = 1명만, 2 = 여러 명만)]
  const BE_COMP = [
    ['hungry', 'person', 0], ['tired', 'person', 0], ['happy', 'person', 0], ['busy', 'person', 0], ['kind', 'person', 0],
    ['tall', 'person', 0], ['late', 'person', 0], ['ready', 'person', 0], ['at home', 'person', 0], ['from Korea', 'person', 0],
    ['at school', 'kid', 0], ['in the classroom', 'kid', 0], ['in the library', 'kid', 0],
    ['a student', 'kid', 1], ['a teacher', 'adult', 1], ['students', 'kid', 2], ['good friends', 'kid', 2],
    ['on the desk', 'thing', 0], ['in my bag', 'thing', 0], ['new', 'thing', 0], ['very big', 'thing', 0],
  ];
  const STOP = ['my', 'the', 'a', 'in', 'at', 'on', 'very', 'from', 'and', 'our', 'this', 'each'];
  const words = (t) => t.toLowerCase().split(' ').filter((w) => !STOP.includes(w)).map((w) => w.replace(/s$/, ''));
  function beFits(sub, c) {
    const [, who2, num] = c;
    if (who2 === 'thing' ? sub.who !== 'thing' : sub.who === 'thing') return false;
    if (who2 === 'kid' && sub.who === 'adult') return false;
    if (who2 === 'adult' && sub.who === 'kid') return false;
    if (num === 1 && (sub.n === 2 || sub.s === 'Everyone')) return false;
    if (num === 2 && sub.n !== 2) return false;
    const w = words(sub.s);
    return !words(c[0]).some((x) => w.includes(x)); // The students are students. 같은 문장은 빼기
  }
  function beComp(sub) {
    const ok = BE_COMP.filter((c) => beFits(sub, c));
    return ok.length ? pick(ok)[0] : null;
  }
  const beOf = (sub) => (sub.s === 'I' ? 'am' : sub.n === 1 ? 'is' : 'are');
  const NEG = { am: 'am not', is: "isn't", are: "aren't" };
  const CONTR = { am: "'m", is: "'s", are: "'re" };
  const cap = (t) => t[0].toUpperCase() + t.slice(1);
  const doOf = (sub) => (sub.n === 1 ? 'does' : 'do');
  // 질문할 때는 '너의 ~'로: My mom → your mom, Our teacher → your teacher
  const yourOf = (sub) => mid(sub).replace(/^(my|our) /, 'your ');
  // 주어에 맞는 be동사를 고르는 이유 (끝이 '그래서 is!' 꼴)
  function beWhy(sub, shown = sub.s) {
    const b = beOf(sub);
    if (sub.note && shown === sub.s) return `${sub.note} 그래서 ${b}!`;
    if (sub.s === 'I') return "I는 '나'예요. I 뒤에는 언제나 am!";
    if (sub.s === 'You') return `${shown}${eunT(shown)} '너'예요. you 뒤에는 are!`;
    if (sub.who === 'thing') return `${shown}${eunT(shown)} ${sub.n === 1 ? '사람이 아닌 1개라 is' : '여러 개라 are'}!`;
    return `${shown}${eunT(shown)} ${sub.n === 1 ? '딱 1명이라 is' : '여러 명이라 are'}!`;
  }
  const beHint = (sub) => (sub.n === 0 ? "I는 '나', You는 '너'예요." : `주어 ${who(sub)} 몇 ${sub.who === 'thing' ? '개' : '명'}일까요?`);
  // 대답의 대명사와 be동사
  const pBe = (p) => (p === 'I' ? 'am' : p === 'they' ? 'are' : 'is');
  const shortNo = (p) => (p === 'I' ? "I'm not" : `${p} ${NEG[pBe(p)]}`);
  const wrongP = (sub) => (sub.p === 'I' ? 'you' : sub.p === 'they' ? (sub.who === 'thing' ? 'it' : 'he') : 'they');
  const pBeW = (p) => (p === 'you' || p === 'they' ? 'are' : 'is');
  // 짧은 대답 보기 4개 (첫 번째가 정답)
  function shortChoices(sub, yes) {
    const p = sub.p, b = pBe(p), w = wrongP(sub);
    if (yes) return [`${p} ${b}`, `${p}${CONTR[b]}`, `${p} ${p === 'I' || p === 'they' ? 'do' : 'does'}`, `${w} ${pBeW(w)}`];
    return [shortNo(p), `${p} ${p === 'I' || p === 'they' ? "don't" : "doesn't"}`, `${w} ${NEG[pBeW(w)]}`, p === 'I' ? "I amn't" : `${p} not ${b}`];
  }
  function shortWhy(sub, yes, qs) {
    const p = sub.p, b = pBe(p);
    const first = qs.toLowerCase() === p ? `대답에서도 주어는 ${p}.` : `대답할 때 주어는 ${qs} → ${p}${p === 'I' ? ' (나)' : ''}.`;
    const second = yes ? `${p} 뒤에는 ${b}. Yes로 대답할 때는 줄여 쓰지 않아서 Yes, ${p} ${b}.`
      : `${p} 뒤에는 ${b}, No니까 not을 붙여서 No, ${shortNo(p)}.`;
    return [first, second];
  }
  // 주어 + 어울리는 뒷말 고르기
  function beSentence(pool) {
    for (let i = 0; i < 60; i++) {
      const sub = pick(pool), c = beComp(sub);
      if (c) return [sub, c];
    }
    return [BE_SUBJ[2], 'happy'];
  }
  const BE_PICK = ['am', 'is', 'are', 'be'];

  const BE = {
    blank(pool) {
      const [sub, c] = beSentence(pool);
      return { q: `${sub.s} ( ? ) ${c}.`, choices: BE_PICK, answer: [beOf(sub)], prompt: '알맞은 be동사를 고르세요', hint: beHint(sub), explain: beWhy(sub) };
    },
    contr() {
      const sub = pick(BE_SUBJ.filter((x) => /^(I|You|He|She|It|We|They)$/.test(x.s)));
      const b = beOf(sub), S = sub.s;
      const others = ['am', 'is', 'are'].filter((x) => x !== b).map((x) => `${S}${CONTR[x]}`);
      return {
        q: `**${S} ${b}**${b === 'am' ? '을' : '를'} 줄여 쓰면?`, choices: [`${S}${CONTR[b]}`, ...others, `${S}${CONTR[b].slice(1)}`], answer: [`${S}${CONTR[b]}`],
        prompt: '줄임말을 고르세요', hint: "be동사의 첫 글자를 빼고 '(아포스트로피)를 붙여요.",
        explain: `${b}의 ${b[0]}를 빼고 '(아포스트로피)를 붙여요. ${S} ${b} → ${S}${CONTR[b]}!`,
      };
    },
    neg(pool) {
      const [sub, c] = beSentence(pool.filter((x) => !x.noNeg));
      const b = beOf(sub);
      const choices = { am: ['am not', "isn't", "don't", 'not am'], is: ["isn't", "aren't", "doesn't", 'not is'], are: ["aren't", "isn't", "don't", 'not are'] }[b];
      return {
        q: `${sub.s} (be + not) ${c}.`, choices, answer: [NEG[b]], prompt: '부정문이 되도록 알맞은 말을 고르세요', hint: beHint(sub),
        explain: `${beWhy(sub)} 부정문은 ${b} 뒤에 not → ${b} not${b === 'am' ? ' (amn\'t로는 줄이지 않아요)' : `, 줄이면 ${NEG[b]}`}!`,
      };
    },
    ask(pool) {
      const [sub, c] = beSentence(pool.filter((x) => x.s !== 'I'));
      const b = beOf(sub);
      return {
        q: `( ? ) ${mid(sub)} ${c}?`, choices: ['Am', 'Is', 'Are', cap(doOf(sub))], answer: [cap(b)], check_be: { s: mid(sub) },
        prompt: '의문문이 되도록 알맞은 말을 고르세요', hint: beHint(sub),
        explain: `${beWhy(sub)} 의문문은 ${b}를 주어 앞으로 → ${cap(b)} ${mid(sub)} ${c}?`,
      };
    },
    rewrite(pool, two) {
      const negative = Math.random() < 0.5;
      const [sub, c] = beSentence(pool.filter((x) => (negative ? !x.noNeg : x.s !== 'I')));
      const b = beOf(sub), S = sub.s, m = mid(sub);
      const wb = b === 'is' ? 'are' : 'is';
      let choices;
      if (negative) choices = [`${S} ${NEG[b]} ${c}.`, `${S} ${doOf(sub)}n't ${c}.`, `${S} not ${b} ${c}.`, `${S} ${NEG[wb]} ${c}.`];
      else choices = [`${cap(b)} ${m} ${c}?`, `${cap(doOf(sub))} ${m} ${c}?`, `${S} ${b} ${c}?`, `${cap(wb)} ${m} ${c}?`];
      const how = negative ? `부정문은 ${b} 뒤에 not` : `의문문은 ${b}를 주어 앞으로`;
      return {
        q: `다음 문장을 ${negative ? '부정문' : '의문문'}으로 바꾼 것은?\n${S} ${b} ${c}.`, choices, answer: [choices[0]], check_be: { s: S },
        prompt: '문장을 바꿔 보세요', hint: two ? '주어가 몇 명인지 먼저 세어 보세요.' : (negative ? 'not은 be동사 바로 뒤에!' : 'be동사를 주어 앞으로!'),
        explain: `① ${beWhy(sub)} ② ${how} → ${choices[0]}`,
      };
    },
    short() {
      const sub = pick(BE_SUBJ.filter((x) => x.p));
      const c = beComp(sub);
      if (!c) return null;
      const yes = Math.random() < 0.5, qs = yourOf(sub);
      const choices = shortChoices(sub, yes);
      const [a, b] = shortWhy(sub, yes, qs);
      return {
        q: `${cap(beOf(sub))} ${qs} ${c}? — ${yes ? 'Yes' : 'No'}, ( ? ).`, choices, answer: [choices[0]], check_be: { s: qs },
        prompt: '대답의 빈칸에 알맞은 말을 고르세요', hint: yes ? 'Yes 대답은 줄여 쓸 수 있을까요?' : '대답할 때 주어를 대명사(he, she, it, they, I)로 바꿔요.',
        explain: `① ${a} ② ${b}`,
      };
    },
    odd() {
      // 세 문장은 같은 be동사, 한 문장만 다른 be동사
      const major = pick(['is', 'are']);
      const minor = pick(['am', 'is', 'are'].filter((x) => x !== major));
      const used = new Set();
      const one = (b) => {
        for (let i = 0; i < 80; i++) {
          const [sub, c] = beSentence(BE_SUBJ.filter((x) => beOf(x) === b && !used.has(x.s)));
          if (!used.has(sub.s)) { used.add(sub.s); return [sub, c]; }
        }
        return null;
      };
      const odd = one(minor), rest = [one(major), one(major), one(major)];
      if (!odd || rest.some((r) => !r)) return null;
      const line = ([sub, c]) => `${sub.s} ( ? ) ${c}.`;
      return {
        q: '빈칸에 들어갈 말이 나머지와 다른 것은?', choices: [line(odd), ...rest.map(line)], answer: [line(odd)],
        prompt: '알맞은 be동사를 떠올려 보세요', hint: '문장마다 주어가 몇 명인지 보세요.',
        explain: `${beWhy(odd[0])} 나머지 셋은 모두 ${major}예요.`,
      };
    },
    pick(pool, two) {
      // 바른 문장 1 + 틀린 문장 3 (be동사를 잘못 고름, not 자리 틀림)
      const used = new Set();
      const take = (f) => {
        for (let i = 0; i < 80; i++) {
          const [sub, c] = beSentence(pool.filter((x) => !used.has(x.s) && f(x)));
          if (!used.has(sub.s) && f(sub)) { used.add(sub.s); return [sub, c]; }
        }
        return null;
      };
      const hard = (x) => !two || !!x.note;
      const right = take(hard);
      const w1 = take(hard), w2 = take(() => true), w3 = take((x) => !x.noNeg);
      if (!right || !w1 || !w2 || !w3) return null;
      const wrongBe = (sub) => (beOf(sub) === 'are' ? (sub.s.endsWith(' I') ? 'am' : 'is') : sub.s === 'I' ? 'is' : 'are');
      const lines = [
        `${right[0].s} ${beOf(right[0])} ${right[1]}.`,
        `${w1[0].s} ${wrongBe(w1[0])} ${w1[1]}.`,
        `${w2[0].s} ${wrongBe(w2[0])} ${w2[1]}.`,
        `${w3[0].s} not ${beOf(w3[0])} ${w3[1]}.`,
      ];
      const fix = (sub) => `${sub.s} → ${beOf(sub)}${sub.why ? ` (${sub.why})` : ''}`;
      return {
        q: '다음 중 바른 문장은?', choices: lines, answer: [lines[0]], check_be: { s: [right, w1, w2, w3].map((x) => x[0].s) },
        prompt: '바른 문장을 고르세요', hint: two ? '헷갈리는 주어가 몇 명인지 세어 보세요.' : '주어와 be동사가 맞는지 하나씩 보세요.',
        explain: `${beWhy(right[0])} 나머지는 이렇게 고쳐요: ${fix(w1[0])}, ${fix(w2[0])}. not은 be동사 뒤에: ${w3[0].s} ${beOf(w3[0])} not.`,
      };
    },
    pair() {
      // 질문의 be동사 + 짧은 대답 두 빈칸
      const sub = pick([...BE_SUBJ, ...BE_TRICKY].filter((x) => x.p));
      const c = beComp(sub);
      if (!c) return null;
      const yes = Math.random() < 0.5, qs = yourOf(sub), b = beOf(sub);
      const [ra, rb, rc, rd] = shortChoices(sub, yes);
      const wb = b === 'is' ? 'Are' : 'Is';
      // 정답 · 질문의 be동사 실수 · do를 씀 · 대답 실수(Yes면 줄임말, No면 대명사)
      const choices = [`${cap(b)} … ${ra}`, `${wb} … ${ra}`, `${cap(doOf(sub))} … ${yes ? rc : rb}`, `${cap(b)} … ${yes ? rb : rc}`];
      const [a, s2] = shortWhy(sub, yes, qs);
      return {
        q: `( ? ) ${qs} ${c}? — ${yes ? 'Yes' : 'No'}, ( ? ).`, choices, answer: [choices[0]], check_be: { s: qs },
        prompt: '빈칸 두 곳에 차례로 들어갈 말을 고르세요', hint: '먼저 질문의 주어가 몇 명인지 보고, 대답의 주어를 대명사로 바꿔요.',
        explain: `① ${beWhy(sub, qs)} 의문문은 ${cap(b)}로 시작해요. ② ${a} ${s2}`,
      };
    },
  };
  function beVerb(level) {
    if (level === 0) return pick([() => BE.blank(BE_SUBJ), () => BE.blank(BE_SUBJ), BE.contr, () => BE.neg(BE_SUBJ), () => BE.ask(BE_SUBJ)])();
    if (level === 1) return pick([() => BE.rewrite(BE_SUBJ), BE.short, BE.odd, () => BE.pick(BE_SUBJ)])();
    return pick([() => BE.rewrite(BE_TRICKY, true), BE.pair, () => BE.pick([...BE_TRICKY, ...BE_SUBJ.filter((x) => x.n !== 0)], true)])();
  }

  // ---------- 역사: 검수한 카드 자료를 조합 ----------
  // 재료: 표(figures의 table + combo), 연표(timeline), 순서(sequences · 인과 흐름 causality/links), 짝(pairs)
  // 새 사실을 지어내지 않는다. 카드에 이미 있는 자료만 골라 섞는다.
  function shuffle(a) {
    const b = [...a];
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  }
  const sample = (arr, n) => shuffle(arr).slice(0, n);
  const splitCell = (v) => String(v).split(/,\s*/).map((s) => s.trim()).filter(Boolean);
  const fillTpl = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  // 받침에 맞는 조사: jo('문명', '과', '와') → '과', jo('대표 문화', '을', '를') → '를'
  const jo = (word, withFinal, withoutFinal) => {
    const ch = String(word).trim().slice(-1);
    const code = ch.charCodeAt(0) - 0xac00;
    if (code < 0 || code > 11171) return /[013678lmnrLMNR]$/.test(ch) ? withFinal : withoutFinal;
    return code % 28 ? withFinal : withoutFinal;
  };

  function sequencesOf(card) {
    const out = [...(card.sequences || [])];
    if ((card.timeline || []).length >= 3) {
      out.push({ q: '일어난 순서대로 놓아 보세요.', items: card.timeline.map((t) => t.event), years: card.timeline.map((t) => t.year) });
    }
    if (card.causality && card.links) {
      // links를 따라 원인 → 결과를 한 줄로 잇는다
      const next = Object.fromEntries(card.links.map((l) => [l.from, l.to]));
      const targets = new Set(card.links.map((l) => l.to));
      let id = card.causality.find((n) => !targets.has(n.id))?.id;
      const chain = [];
      const seen = new Set();
      while (id && !seen.has(id)) {
        seen.add(id);
        const node = card.causality.find((n) => n.id === id);
        if (node) chain.push(node.label);
        id = next[id];
      }
      if (chain.length >= 3) out.push({ q: '원인부터 결과까지 순서대로 놓아 보세요.', items: chain });
    }
    return out;
  }
  const tableOf = (card) => (card.figures || []).find((f) => f.type === 'table');
  const rowText = (t, row) => `${row[0]} — ${t.head.slice(1).map((h, i) => `${h}: ${row[i + 1]}`).join(' / ')}`;

  // 문제 만드는 도구들: 재료가 부족하면 null
  const H = {
    order(card, size) {
      const seqs = sequencesOf(card).filter((s) => s.items.length >= 3);
      if (!seqs.length) return null;
      const s = pick(seqs);
      const n = Math.min(size, s.items.length);
      const start = rnd(0, s.items.length - n);
      const items = s.items.slice(start, start + n);
      const years = s.years?.slice(start, start + n);
      return {
        type: 'order', q: s.q, items, hint: '무엇이 먼저 일어나야 다음 일이 생길까요?',
        explain: years ? items.map((v, i) => `${years[i]} ${v}`).join(' → ') : `${items.join(' → ')} 순서예요.`,
      };
    },
    gap(card) {
      const seqs = sequencesOf(card).filter((s) => s.items.length >= 4);
      if (!seqs.length) return null;
      const s = pick(seqs);
      const i = rnd(1, s.items.length - 2);
      // 오답 보기: 문제에 이미 보이는 앞·뒤 항목은 보기가 모자랄 때만 쓴다
      const far = s.items.filter((_, k) => Math.abs(k - i) > 1);
      const near = [s.items[i - 1], s.items[i + 1]];
      const wrongs = [...sample(far, 3), ...sample(near, 3)].slice(0, 3);
      return {
        q: `빈칸에 알맞은 것은?\n${s.items[i - 1]} → ( ? ) → ${s.items[i + 1]}`,
        choices: shuffle([s.items[i], ...wrongs]), answer: [s.items[i]],
        hint: '앞의 일이 원인, 뒤의 일이 결과예요.',
        explain: `${s.items[i - 1]} → ${s.items[i]} → ${s.items[i + 1]}`,
      };
    },
    tableChoice(card) {
      const t = tableOf(card);
      const tqs = card.combo?.table_questions;
      if (!t || !tqs?.length) return null;
      const tpl = pick(tqs);
      const row = pick(t.rows);
      const right = row[tpl.ask];
      return {
        q: fillTpl(tpl.q, { given: pick(splitCell(row[tpl.given])) }),
        choices: shuffle([right, ...sample(t.rows.filter((r) => r !== row).map((r) => r[tpl.ask]), 3)]), answer: [right],
        hint: `표를 떠올려 보세요: ${t.head.join(' · ')}`, explain: rowText(t, row),
      };
    },
    tableMatch(card, n) {
      const t = tableOf(card);
      const cols = card.combo?.match_columns;
      if (!t || !cols?.length || t.rows.length < n) return null;
      const col = pick(cols);
      const pairs = sample(t.rows, n).map((r) => [r[0], pick(splitCell(r[col]))]);
      return {
        type: 'match', q: `${t.head[0]}${jo(t.head[0], '과', '와')} ${t.head[col]}${jo(t.head[col], '을', '를')} 짝지어 보세요.`, pairs,
        hint: `표의 '${t.head[col]}' 칸을 떠올려 보세요.`, explain: pairs.map(([l, r]) => `${l} → ${r}`).join(' · '),
      };
    },
    tableNot(card) {
      const t = tableOf(card);
      const tpl = card.combo?.not_question;
      if (!t || !tpl) return null;
      const items = (r) => r.slice(1).flatMap(splitCell);
      const rows = t.rows.filter((r) => items(r).length >= 3);
      if (!rows.length) return null;
      const row = pick(rows);
      const other = pick(t.rows.filter((r) => r !== row));
      const wrong = pick(items(other).filter((x) => !items(row).includes(x)));
      if (!wrong) return null;
      return {
        q: fillTpl(tpl, { row: row[0] }), choices: shuffle([...sample(items(row), 3), wrong]), answer: [wrong],
        hint: `${row[0]}${jo(row[0], '과', '와')} 관련 있는 것들을 먼저 떠올려 보세요.`,
        explain: `'${wrong}'${jo(wrong, '은', '는')} ${other[0]}${jo(other[0], '과', '와')} 관련 있어요. ${rowText(t, row)}`,
      };
    },
    pairChoice(card) {
      const groups = (card.pairs || []).filter((g) => g.items.length >= 3);
      if (!groups.length) return null;
      const g = pick(groups);
      const [left, right] = pick(g.items);
      const others = g.items.filter(([l]) => l !== left).map(([l]) => l);
      return {
        q: fillTpl(g.q, { right }), choices: shuffle([left, ...sample(others, 3)]), answer: [left],
        hint: '따라하기에서 본 내용을 떠올려 보세요.', explain: `${left} — ${right}`,
      };
    },
    pairMatch(card, n) {
      const groups = (card.pairs || []).filter((g) => g.items.length >= n);
      if (!groups.length) return null;
      const g = pick(groups);
      const pairs = sample(g.items, n);
      return {
        type: 'match', q: `${g.name}: 알맞게 짝지어 보세요.`, pairs,
        hint: '하나씩 확실한 것부터 짝지어 보세요.', explain: pairs.map(([l, r]) => `${l} — ${r}`).join(' · '),
      };
    },
  };

  // ---------- 수학: 정비례 y = ax의 그래프 ----------
  const coef = (a) => (a === 1 ? '' : a === -1 ? '-' : String(a));
  const eqTex = (a) => `$y = ${coef(a)}x$`;
  const par = (n) => (n < 0 ? `(${n})` : String(n));
  const nonzero = (arr) => arr.filter((v) => v !== 0);
  function eqChoices(a, extra = []) {
    // 헷갈리기 쉬운 것(부호 반대, 하나 차이, 두 배)부터, 모자라면 작은 수로 채운다 → 보기는 항상 4개
    const near = [...new Set([-a, a + 1, a - 1, 2 * a, ...extra])].filter((v) => v !== 0 && v !== a);
    const fill = [1, -1, 2, -2, 3, -3, 4, -4].filter((v) => v !== a && !near.includes(v));
    return shuffle([a, ...sample(near, 3), ...fill].slice(0, 4)).map(eqTex);
  }

  // 기본 = 한 번 넣어 보기 · 그래프 읽기 (양수만)
  // 응용 = 거꾸로 구하기, 점을 지나는 식, 그래프 위의 점 고르기, 상황을 식으로, 음수
  // 도전 = 두 단계 (a를 먼저 구하고 다시 쓰기), 그래프가 지나는 사분면, 두 그래프 비교
  function proportion(level) {
    const kind = pick([
      ['value', 'value', 'pickEq', 'point'],
      ['reverse', 'through', 'onGraph', 'word', 'point'],
      ['twoStep', 'findK', 'quadrant', 'compare'],
    ][level]);
    if (kind === 'value') {
      const a = rnd(2, 5), x = rnd(1, 5);
      return {
        q: `${eqTex(a)} 에서 $x = ${x}$ 일 때 $y$ 의 값은?`, answer: [String(a * x)], inputmode: 'decimal',
        hint: `$x$ 자리에 ${J(x, '을', '를')} 넣어요.`,
        explain: `$x$ 자리에 ${J(x, '을', '를')} 넣으면 $y = ${a} \\times ${x} = ${a * x}$`,
      };
    }
    if (kind === 'pickEq') {
      const a = rnd(1, 4);
      const px = 2 * a <= 4 && Math.random() < 0.5 ? 2 : 1;
      const py = a * px;
      return {
        q: '이 그래프는 정비례 $y = ax$ 의 그래프예요. 식은?', figure: { type: 'graph', functions: [{ fn: `${a}*x` }], points: [{ at: [px, py], label: `(${px}, ${py})` }] },
        choices: eqChoices(a), answer: [eqTex(a)],
        hint: '그래프 위의 점에서 $x$와 $y$를 읽어 봐요.',
        explain: `점 $(${px}, ${py})$ 에서 $x = ${px}$ 일 때 $y = ${py}$. $a = ${py} \\div ${px} = ${a}$ 이니까 식은 ${eqTex(a)}`,
      };
    }
    if (kind === 'point') {
      let a;
      let x;
      do {
        a = pick(level === 0 ? [1, 2, 3] : [-3, -2, -1]);
        x = pick(level === 0 ? [1, 2] : [-2, -1, 1, 2]);
      } while (Math.abs(a * x) > 4);
      return {
        type: 'point', q: `${eqTex(a)}의 그래프 위의 점 중에서 $x = ${x}$ 인 점을 찍어 보세요.`, graph: {}, point: [x, a * x],
        hint: `$x$ 자리에 ${J(x, '을', '를')} 넣어 $y$ 를 구해요.`,
        explain: `$y = ${a} \\times ${par(x)} = ${a * x}$ 이니까 점 $(${x}, ${a * x})$`,
      };
    }
    if (kind === 'reverse') {
      // y를 주고 x를 구하기: y = a × x 에서 x = y ÷ a
      const a = pick([-5, -4, -3, -2, 2, 3, 4, 5]);
      const x = pick(nonzero([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]));
      const y = a * x;
      return {
        q: `${eqTex(a)} 에서 $y = ${y}$ 일 때 $x$ 의 값은?`, answer: [String(x)], inputmode: 'text', prefix: '$x =$',
        hint: `이번엔 $y$ 자리에 ${J(y, '을', '를')} 넣어요. $${y} = ${a} \\times x$`,
        explain: `$y$ 자리에 ${J(y, '을', '를')} 넣으면 $${y} = ${a} \\times x$. 어떤 수에 ${J(a, '을', '를')} 곱해서 ${y}${jo(String(Math.abs(y)), '이', '가')} 되었으니 $x = ${y} \\div ${par(a)} = ${x}$`,
      };
    }
    if (kind === 'through') {
      let a;
      let k;
      do { a = pick([-3, -2, -1, 1, 2, 3]); k = pick([-2, -1, 2, 3]); } while (Math.abs(a * k) > 9);
      const m = a * k;
      return {
        q: `점 $(${k}, ${m})$ ${jo(String(Math.abs(m)), '을', '를')} 지나는 정비례 $y = ax$ 의 그래프의 식은?`,
        choices: eqChoices(a, [m]), answer: [eqTex(a)],
        hint: '$y = ax$ 에 점의 $x$, $y$ 를 넣어 $a$ 를 구해요.',
        explain: `$y = ax$ 에 $x = ${k}$, $y = ${m}$${jo(String(Math.abs(m)), '을', '를')} 넣으면 $${m} = a \\times ${par(k)}$. 그래서 $a = ${m} \\div ${par(k)} = ${a}$, 식은 ${eqTex(a)}`,
      };
    }
    if (kind === 'onGraph') {
      // 그래프 위의 점 고르기. 오답 = 부호 실수, x·y를 바꿔 씀, 곱하지 않고 더함
      let a;
      let k;
      let wrong;
      for (;;) {
        a = pick([-4, -3, -2, 2, 3, 4]);
        k = pick([-3, -2, -1, 1, 2, 3]);
        wrong = [[k, -a * k], [a * k, k], [k, a + k]];
        const keys = new Set([`${k},${a * k}`, ...wrong.map((p) => `${p[0]},${p[1]}`)]);
        if (keys.size === 4 && wrong.every(([x, y]) => y !== a * x)) break;
      }
      const pt = ([x, y]) => `$(${x}, ${y})$`;
      return {
        q: `다음 중 ${eqTex(a)}의 그래프 위에 있는 점은?`, choices: shuffle([pt([k, a * k]), ...wrong.map(pt)]), answer: [pt([k, a * k])],
        hint: '점의 $x$ 를 식에 넣었을 때 $y$ 가 똑같이 나오는지 확인해요.',
        explain: `$x = ${k}$${jo(String(Math.abs(k)), '을', '를')} 넣으면 $y = ${a} \\times ${par(k)} = ${a * k}$. 그래서 ${pt([k, a * k])}${jo(String(Math.abs(a * k)), '이', '가')} 그래프 위에 있어요. ${pt([a * k, k])}${jo(String(Math.abs(k)), '은', '는')} $x$ 와 $y$ 를 바꿔 쓴 실수예요.`,
      };
    }
    if (kind === 'word') {
      const t = pick([
        { what: '연필 한 자루에 {a}원이에요. 연필 $x$자루의 값을 $y$원이라고 할 때', a: pick([300, 500, 700, 800]) },
        { what: '1분에 물이 {a} L씩 일정하게 나와요. $x$분 동안 나온 물의 양을 $y$ L라고 할 때', a: rnd(2, 9) },
        { what: '한 시간에 {a} km를 가는 속력으로 $x$시간 동안 간 거리를 $y$ km라고 할 때', a: pick([4, 5, 40, 60, 80]) },
      ]);
      const a = t.a;
      const ok = `$y = ${a}x$`;
      return {
        q: `${t.what.replace('{a}', a)}, $x$ 와 $y$ 사이의 관계를 식으로 나타내면?`,
        choices: shuffle([ok, `$y = x + ${a}$`, `$x = ${a}y$`, `$y = \\dfrac{x}{${a}}$`]), answer: [ok],
        hint: '$x$ 가 1, 2, 3일 때 $y$ 를 차례로 구해 봐요.',
        explain: `$x$ 가 1, 2, 3이면 $y$ 는 ${a}, ${2 * a}, ${3 * a}. $y$ 는 항상 $x$ 의 ${a}배이니까 ${ok}. 정비례예요!`,
      };
    }
    if (kind === 'twoStep') {
      // ① 점으로 a 구하기 → ② 다른 x를 넣기
      let a;
      let k;
      let x;
      do { a = pick([-4, -3, -2, 2, 3, 4]); k = pick([1, 2, 3]); x = pick([-4, -3, -2, 2, 4, 5]); } while (x === k || Math.abs(a * k) > 12);
      const m = a * k;
      return {
        q: `정비례 $y = ax$ 의 그래프가 점 $(${k}, ${m})$${jo(String(Math.abs(m)), '을', '를')} 지나요. $x = ${x}$ 일 때 $y$ 의 값은?`,
        answer: [String(a * x)], inputmode: 'text', prefix: '$y =$',
        hint: '먼저 점을 넣어 $a$ 를 구하고, 그다음 $x$ 를 넣어요.',
        explain: `① 점을 넣으면 $${m} = a \\times ${k}$, 그래서 $a = ${a}$ ② 식 ${eqTex(a)}에 $x = ${x}$${jo(String(Math.abs(x)), '을', '를')} 넣으면 $y = ${a} \\times ${par(x)} = ${a * x}$`,
      };
    }
    if (kind === 'findK') {
      // 두 점 (p, ap), (k, ak)를 지날 때 k 구하기
      let a;
      let p;
      let k;
      do { a = pick([-4, -3, -2, 2, 3, 4]); p = pick([1, 2, 3]); k = pick([-3, -2, -1, 2, 3, 4]); } while (k === p || Math.abs(a * p) > 12 || Math.abs(a * k) > 16);
      return {
        q: `정비례 $y = ax$ 의 그래프가 두 점 $(${p}, ${a * p})$, $(k, ${a * k})$ 를 지나요. $k$ 의 값은?`.replace(' 를 ', ` ${jo(String(Math.abs(a * k)), '을', '를')} `),
        answer: [String(k)], inputmode: 'text', prefix: '$k =$',
        hint: '첫 번째 점으로 $a$ 를 구하고, 두 번째 점의 $y$ 를 넣어요.',
        explain: `① $(${p}, ${a * p})$${jo(String(Math.abs(a * p)), '을', '를')} 넣으면 $a = ${a * p} \\div ${p} = ${a}$ ② ${eqTex(a)}에 $y = ${a * k}$${jo(String(Math.abs(a * k)), '을', '를')} 넣으면 $${a * k} = ${a} \\times k$, 그래서 $k = ${a * k} \\div ${par(a)} = ${k}$`,
      };
    }
    if (kind === 'quadrant') {
      const a = pick([-4, -3, -2, -1, 1, 2, 3, 4]);
      const Q = ['제1사분면과 제3사분면', '제2사분면과 제4사분면', '제1사분면과 제2사분면', '제3사분면과 제4사분면'];
      const ok = a > 0 ? Q[0] : Q[1];
      return {
        q: `${eqTex(a)}의 그래프가 지나는 곳은? (원점은 빼고 생각해요)`, choices: Q, answer: [ok],
        hint: '$x = 1$ 과 $x = -1$ 을 넣어 점 두 개를 찾아봐요.',
        explain: `$x = 1$ 이면 $y = ${a}$, $x = -1$ 이면 $y = ${-a}$. 점 $(1, ${a})$${jo(String(Math.abs(a)), '은', '는')} ${a > 0 ? '제1' : '제4'}사분면, $(-1, ${-a})$${jo(String(Math.abs(a)), '은', '는')} ${a > 0 ? '제3' : '제2'}사분면이에요. $a$ 가 ${a > 0 ? '양수이면 오른쪽 위로 올라가서 제1, 3사분면' : '음수이면 오른쪽 아래로 내려가서 제2, 4사분면'}을 지나요.`,
      };
    }
    // compare: 두 그래프 중 a가 더 큰 것
    const negative = Math.random() < 0.6;
    const [p, q] = sample([1, 2, 3], 2).map((v) => (negative ? -v : v));
    const bigger = p > q ? '①' : '②';
    return {
      q: '①, ②는 모두 정비례 $y = ax$ 의 그래프예요. $a$ 의 값이 더 큰 것은?',
      figure: { type: 'graph', functions: [{ fn: `${p}*x`, label: '①', color: '#0f9a82' }, { fn: `${q}*x`, label: '②', color: '#cf643b' }] },
      choices: ['①', '②', '같다', '알 수 없다'], answer: [bigger],
      hint: '$x = 1$ 일 때의 $y$ 값이 바로 $a$ 예요.',
      explain: `$x = 1$ 일 때 ①은 $y = ${p}$, ②는 $y = ${q}$. 그래서 ${bigger}의 $a$ 가 더 커요.${negative ? ' $a$ 가 음수일 때는 더 가파른 쪽이 오히려 더 작아요!' : ''}`,
    };
  }

  // ---------- 수학: 평면도형의 넓이 ----------
  const cm2 = (n) => [String(n), `${n}cm²`, `${n}cm2`, `${n}㎠`];
  const piTex = (n) => `$${n === 1 ? '' : n}\\pi$ cm²`;
  const lab = (text, x, y) => ({ label: text, at: [x, y] });
  const rectFig = (w, h, filled = true) => ({
    type: 'geometry', box: [-1, h + 1.2, w + 1.9, -1.2],
    shapes: [{ polygon: [[0, 0], [w, 0], [w, h], [0, h]], fill: filled }, lab(`${w} cm`, w / 2, -0.55), lab(`${h} cm`, w + 0.85, h / 2)],
  });
  const circleFig = (r, diameter) => ({
    type: 'geometry', box: [-r - 0.7, r + 0.7, r + 0.7, -r - 0.7],
    shapes: [{ circle: [0, 0], r }, { segment: diameter ? [[-r, 0], [r, 0]] : [[0, 0], [r, 0]] }, { dot: [0, 0] },
      lab(`${diameter ? 2 * r : r} cm`, diameter ? -r / 2 : r / 2, Math.max(0.4, r * 0.12))],
  });

  // 기본 = 공식에 바로 넣기 (직사각형 · 정사각형 · 삼각형)
  // 응용 = 거꾸로 구하기 (넓이 → 길이), 원 (지름이면 반지름부터), 두 직사각형으로 나누기
  // 도전 = 두 단계 (전체에서 빼기, 원의 일부, 직사각형 안의 삼각형)
  const cmAns = (n) => [String(n), `${n}cm`];
  function planeArea(level) {
    const kind = pick([
      ['rect', 'square', 'rightTri', 'tri'],
      ['reverseRect', 'reverseTri', 'circle', 'diameter', 'lshape'],
      ['cut', 'sector', 'triInRect', 'lshapeCut'],
    ][level]);
    if (kind === 'rect') {
      const w = rnd(3, 9), h = rnd(2, 6);
      return { q: '직사각형의 넓이는 몇 cm²일까요?', figure: rectFig(w, h), answer: cm2(w * h), suffix: 'cm²', hint: '가로 × 세로',
        explain: `가로 × 세로 = $${w} \\times ${h} = ${w * h}$, 그래서 ${w * h} cm²예요.` };
    }
    if (kind === 'square') {
      const n = rnd(2, 7);
      const f = rectFig(n, n);
      f.shapes = [f.shapes[0], { right: [[n, 0], [0, 0], [0, n]] }, f.shapes[1]];
      return { q: '정사각형의 넓이는 몇 cm²일까요?', figure: f, answer: cm2(n * n), suffix: 'cm²', hint: '정사각형은 가로와 세로가 같아요.',
        explain: `가로와 세로가 모두 ${n} cm. $${n} \\times ${n} = ${n * n}$, 그래서 ${n * n} cm²예요.` };
    }
    if (kind === 'rightTri') {
      let b;
      let h;
      do { b = rnd(2, 8); h = rnd(2, 6); } while ((b * h) % 2);
      return {
        q: '직각삼각형의 넓이는 몇 cm²일까요?', suffix: 'cm²', answer: cm2((b * h) / 2), hint: '밑변 × 높이 ÷ 2',
        figure: { type: 'geometry', box: [-1.2, h + 0.8, b + 0.8, -1.1],
          shapes: [{ polygon: [[0, 0], [b, 0], [0, h]] }, { right: [[b, 0], [0, 0], [0, h]] }, lab(`${b} cm`, b / 2, -0.55), lab(`${h} cm`, -0.6, h / 2)] },
        explain: `직각을 낀 두 변이 밑변과 높이예요. $${b} \\times ${h} = ${b * h}$, 반쪽이니까 $${b * h} \\div 2 = ${(b * h) / 2}$. 그래서 ${(b * h) / 2} cm²예요.`,
      };
    }
    if (kind === 'tri' || kind === 'triInRect') {
      let b;
      let h;
      do { b = rnd(4, 8); h = rnd(2, 6); } while ((b * h) % 2);
      const apex = rnd(1, b - 1);
      const inRect = kind === 'triInRect';
      const shapes = inRect
        ? [{ polygon: [[0, 0], [b, 0], [b, h], [0, h]], fill: false }, { polygon: [[0, 0], [b, 0], [apex, h]] }, lab(`${b} cm`, b / 2, -0.55), lab(`${h} cm`, b + 0.85, h / 2)]
        : [{ polygon: [[0, 0], [b, 0], [apex, h]] }, { segment: [[apex, h], [apex, 0]], dash: true }, { right: [[b, 0], [apex, 0], [apex, h]] },
          lab(`${b} cm`, b / 2, -0.55), lab(`${h} cm`, apex + 0.6, h / 2)];
      return {
        q: inRect ? '직사각형 안에 색칠한 삼각형의 넓이는 몇 cm²일까요?' : '삼각형의 넓이는 몇 cm²일까요?', suffix: 'cm²', answer: cm2((b * h) / 2),
        hint: inRect ? '삼각형의 높이는 직사각형의 세로와 같아요.' : '밑변 × 높이 ÷ 2',
        figure: { type: 'geometry', box: [-0.9, h + 1.0, b + (inRect ? 1.9 : 1.0), -1.1], shapes },
        explain: inRect
          ? `① 밑변은 ${b} cm, 높이는 꼭짓점에서 밑변까지의 거리라서 직사각형의 세로와 같은 ${h} cm ② $${b} \\times ${h} \\div 2 = ${(b * h) / 2}$, 그래서 ${(b * h) / 2} cm²예요. 직사각형 넓이의 딱 절반이에요!`
          : `$${b} \\times ${h} \\div 2 = ${(b * h) / 2}$, 그래서 ${(b * h) / 2} cm²예요.`,
      };
    }
    if (kind === 'reverseRect') {
      const w = rnd(3, 9), h = rnd(2, 7);
      const f = rectFig(w, h);
      f.shapes[2] = lab('? cm', w + 0.85, h / 2);
      return { q: `넓이가 ${w * h} cm²인 직사각형이에요. 세로는 몇 cm일까요?`, figure: f, answer: cmAns(h), suffix: 'cm',
        hint: '가로 × 세로 = 넓이. 가로에 무엇을 곱하면 넓이가 될까요?',
        explain: `가로 × 세로 = 넓이니까 $${w} \\times (세로) = ${w * h}$. 그래서 세로 $= ${w * h} \\div ${w} = ${h}$, ${h} cm예요.` };
    }
    if (kind === 'reverseTri') {
      let b;
      let h;
      do { b = rnd(3, 8); h = rnd(2, 7); } while ((b * h) % 2);
      const apex = rnd(1, b - 1);
      return {
        q: `넓이가 ${(b * h) / 2} cm²인 삼각형이에요. 높이는 몇 cm일까요?`, answer: cmAns(h), suffix: 'cm',
        figure: { type: 'geometry', box: [-0.9, h + 1.0, b + 1.0, -1.1],
          shapes: [{ polygon: [[0, 0], [b, 0], [apex, h]] }, { segment: [[apex, h], [apex, 0]], dash: true }, { right: [[b, 0], [apex, 0], [apex, h]] },
            lab(`${b} cm`, b / 2, -0.55), lab('? cm', apex + 0.7, h / 2)] },
        hint: '밑변 × 높이 ÷ 2 = 넓이. ÷ 2를 하기 전에는 얼마였을까요?',
        explain: `① 밑변 × 높이 ÷ 2 = ${(b * h) / 2} 이니까, 2로 나누기 전 밑변 × 높이는 $${(b * h) / 2} \\times 2 = ${b * h}$ ② $${b} \\times (높이) = ${b * h}$, 그래서 높이 $= ${b * h} \\div ${b} = ${h}$, ${h} cm예요.`,
      };
    }
    if (kind === 'lshape' || kind === 'lshapeCut') {
      // ㄱ자 모양: 큰 직사각형 w × h에서 오른쪽 위 (w - w2) × (h - h1)이 빠진 모양
      let w, h, w2, h1;
      do { w = rnd(5, 9); h = rnd(4, 7); w2 = rnd(2, w - 2); h1 = rnd(2, h - 2); } while (w * h > 60);
      const cut = kind === 'lshapeCut';
      const area = w * h - (w - w2) * (h - h1);
      // 응용: 네 변의 길이를 모두 보여 주고 두 직사각형으로 나누기. 도전: 바깥 길이와 빠진 부분 길이를 보여 주고 큰 직사각형에서 빼기
      const labels = cut
        ? [lab(`${w} cm`, w / 2, -0.55), lab(`${h} cm`, -0.75, h / 2), lab(`${w - w2} cm`, (w + w2) / 2, h + 0.45), lab(`${h - h1} cm`, w + 0.85, (h + h1) / 2)]
        : [lab(`${w} cm`, w / 2, -0.55), lab(`${h} cm`, -0.75, h / 2), lab(`${w2} cm`, w2 / 2, h + 0.45), lab(`${h1} cm`, w + 0.85, h1 / 2)];
      const shapes = [{ polygon: [[0, 0], [w, 0], [w, h1], [w2, h1], [w2, h], [0, h]] }, ...labels];
      if (cut) shapes.unshift({ polygon: [[w2, h1], [w, h1], [w, h], [w2, h]], fill: false, dash: true });
      return {
        q: '색칠한 도형의 넓이는 몇 cm²일까요? (모든 모서리는 직각이에요)', suffix: 'cm²', answer: cm2(area),
        figure: { type: 'geometry', box: [-1.6, h + 1.0, w + 1.9, -1.1], shapes },
        hint: cut ? '큰 직사각형 전체에서 빠진 직사각형을 빼요.' : '직사각형 두 개로 나누어 생각해요.',
        explain: cut
          ? `① 큰 직사각형: $${w} \\times ${h} = ${w * h}$ ② 빠진 부분: $${w - w2} \\times ${h - h1} = ${(w - w2) * (h - h1)}$ ③ $${w * h} - ${(w - w2) * (h - h1)} = ${area}$, 그래서 ${area} cm²예요.`
          : `가로로 잘라 두 직사각형으로 나눠요. ① 아래: $${w} \\times ${h1} = ${w * h1}$ ② 위: 가로 ${w2}, 세로 $${h} - ${h1} = ${h - h1}$ 이니까 $${w2} \\times ${h - h1} = ${w2 * (h - h1)}$ ③ 더하면 $${w * h1} + ${w2 * (h - h1)} = ${area}$, 그래서 ${area} cm²예요.`,
      };
    }
    if (kind === 'cut') {
      // 직사각형에서 모서리 삼각형을 잘라낸 모양
      let w, h, p, q;
      do { w = rnd(5, 9); h = rnd(4, 7); p = rnd(2, w - 2); q = rnd(2, h - 2); } while ((p * q) % 2);
      const area = w * h - (p * q) / 2;
      return {
        q: '직사각형에서 모서리의 직각삼각형을 잘라 냈어요. 남은 색칠한 부분의 넓이는 몇 cm²일까요?', suffix: 'cm²', answer: cm2(area),
        figure: { type: 'geometry', box: [-1.6, h + 1.0, w + 1.9, -1.1],
          shapes: [{ polygon: [[w - p, h], [w, h], [w, h - q]], fill: false, dash: true }, { polygon: [[0, 0], [w, 0], [w, h - q], [w - p, h], [0, h]] },
            lab(`${w} cm`, w / 2, -0.55), lab(`${h} cm`, -0.75, h / 2), lab(`${p} cm`, w - p / 2, h + 0.45), lab(`${q} cm`, w + 0.85, h - q / 2)] },
        hint: '직사각형 전체에서 잘라 낸 삼각형을 빼요.',
        explain: `① 직사각형 전체: $${w} \\times ${h} = ${w * h}$ ② 잘라 낸 직각삼각형: $${p} \\times ${q} \\div 2 = ${(p * q) / 2}$ ③ $${w * h} - ${(p * q) / 2} = ${area}$, 그래서 ${area} cm²예요.`,
      };
    }
    if (kind === 'circle' || kind === 'diameter') {
      const r = rnd(2, 6);
      const d = 2 * r;
      // 오답 후보: 둘레와 헷갈림(2r), π 빠뜨림, 지름을 그대로 넣음(d²) 등. 겹치면 다음 후보로 채운다.
      const cands = kind === 'circle' ? [piTex(2 * r), `$${r * r}$ cm²`, piTex(r), piTex(2 * r * r)] : [piTex(d * d), piTex(d), piTex(2 * r * r), piTex(r)];
      const choices = [piTex(r * r)];
      cands.forEach((c) => { if (choices.length < 4 && !choices.includes(c)) choices.push(c); });
      return {
        q: kind === 'circle' ? '원의 넓이는?' : `지름이 ${d} cm인 원의 넓이는?`, figure: circleFig(r, kind === 'diameter'),
        choices: shuffle(choices), answer: [piTex(r * r)], hint: kind === 'circle' ? '$\\pi$ × 반지름 × 반지름' : '지름을 2로 나누면 반지름!',
        explain: kind === 'circle'
          ? `$\\pi \\times ${r} \\times ${r} = ${r * r}\\pi$. $${2 * r}\\pi$는 원의 둘레($2 \\times \\pi \\times ${r}$)와 헷갈린 거예요.`
          : `지름이 ${d}이면 반지름은 ${r}! $\\pi \\times ${r} \\times ${r} = ${r * r}\\pi$. $${d * d}\\pi$는 지름을 그대로 넣은 실수예요.`,
      };
    }
    // sector: 4분의 1 원 또는 반원 (반지름은 짝수라 답이 자연수)
    const r = pick([2, 4, 6]);
    const half = Math.random() < 0.4;
    const full = r * r;
    const right = half ? full / 2 : full / 4;
    const choices = [];
    [right, full, half ? full / 4 : full / 2, 2 * r, r, 3 * r].forEach((v) => { if (choices.length < 4 && v > 0 && !choices.includes(v)) choices.push(v); });
    choices.forEach((v, i) => { choices[i] = piTex(v); });
    return {
      q: `반지름 ${r} cm인 원을 ${half ? '반으로 나눈 반원' : '4등분한 부채꼴'}의 넓이는?`,
      figure: { type: 'geometry', box: [-r - 0.6, r + 0.6, r + 0.6, -r - 0.6],
        shapes: [{ circle: [0, 0], r, fill: false, dash: true }, { sector: [0, 0], r, from: 0, to: half ? 180 : 90 },
          ...(half ? [] : [{ right: [[r, 0], [0, 0], [0, r]] }]), lab(`${r} cm`, r / 2, -0.45)] },
      choices: shuffle(choices), answer: [piTex(right)], hint: '원 전체의 넓이부터 구해요.',
      explain: `① 원 전체는 $\\pi \\times ${r} \\times ${r} = ${full}\\pi$ ② 그중 ${half ? '2분의 1' : '4분의 1'}이니까 $${full}\\pi \\div ${half ? 2 : 4} = ${right}\\pi$예요.`,
    };
  }

  const RECIPES = [
    [(c) => H.tableChoice(c), (c) => H.pairChoice(c), (c) => H.order(c, 3)],
    [(c) => H.tableMatch(c, 3), (c) => H.pairMatch(c, 3), (c) => H.gap(c), (c) => H.order(c, 4)],
    [(c) => H.tableNot(c), (c) => H.tableMatch(c, 4), (c) => H.pairMatch(c, 4), (c) => H.order(c, 5), (c) => H.gap(c)],
  ];
  function historyCombo(level, card) {
    if (!card) return null;
    for (let i = 0; i < 12; i++) {
      const q = pick(RECIPES[level])(card);
      if (q) return q;
    }
    return H.order(card, 3);
  }

  const GENS = {
    'linear-eq': linearEq, proportion, 'plane-area': planeArea, 'prime-composite': primeComposite, 'prime-factor': primeFactor, 'gcd': gcdGen, 'lcm': lcmGen, 'integer-rational': integerRational,
    'be-verb': beVerb, 'third-person': thirdPerson, 'do-does': doDoes, 'history-combo': historyCombo,
  };

  // 같은 문제인지 판단하는 열쇠: 문장이 같아도 순서·짝·정답이 다르면 다른 문제
  const key = (q) => `${q.q}|${JSON.stringify(q.items || q.pairs || q.answer || [])}`;

  // n개를 만들어 점검을 통과한 것만 돌려준다 (같은 문제는 빼고). 역사 생성기는 card 자료가 필요하다.
  function make(name, level, n = 8, avoid = new Set(), card = null) {
    const gen = GENS[name];
    const items = [];
    let rejected = 0;
    const seen = new Set(avoid);
    for (let tries = 0; items.length < n && tries < n * 20; tries++) {
      const q = gen(level, card);
      if (!q || seen.has(key(q))) continue;
      q.id = `g${level}-${items.length}-${Math.random().toString(36).slice(2, 6)}`;
      q.generated = true;
      if (Checks.question(q).issues.length) { rejected++; continue; }
      seen.add(key(q));
      items.push(q);
    }
    return { items, rejected };
  }

  return { LEVELS, make, key, has: (name) => !!GENS[name] };
})();
