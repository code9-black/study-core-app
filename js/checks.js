// 문제 자동 점검: 점검표, 문제 생성기, (나중에) AI가 만든 문제 모두 같은 기준으로 검사한다.
// 형식(정답이 보기에 있는지 등) + 수학 검산 + 자주 하는 실수(기호 설명 누락) 경고
const Checks = (() => {
  const norm = (v) =>
    String(v ?? '').normalize('NFKC').toLowerCase()
      .replace(/[−–—]/g, '-').replace(/\s+/g, '').replace(/^[a-z]=/, '').replace(/[.!]+$/, '');
  const typeOf = (q) => q.type || (q.choices ? 'choice' : 'input');
  const plain = (s) => String(s || '').replace(/\s/g, '');

  // 정답을 직접 다시 계산해 볼 수 있는 수학 문제
  function recompute(q) {
    const t = plain(q.q);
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
    const calc = recompute(q);
    if (calc !== null && (q.answer || []).length && norm(q.answer[0]) !== String(calc)) {
      issues.push(`검산 불일치: 계산하면 ${calc}`);
    }
    // 이번 점검에서 찾은 실수: 문제에 기호 a가 나오는데 무엇인지 말하지 않음
    if (/\$a\$/.test(q.q || '') && !/ax/.test(plain(q.q))) warn.push('기호 a가 무엇인지 문제에 쓰여 있는지 확인');
    return { issues, warn };
  }

  return { question, norm, typeOf };
})();
