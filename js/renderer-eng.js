// 영어: 문법 규칙 → 패턴 공식 → 긍정/부정/의문 예문(핵심 부분 하이라이트) → 헷갈리는 비교 포인트
const EnglishRenderer = (() => {
  const TYPE_LABEL = { positive: '긍정', negative: '부정', question: '의문' };

  function highlight(sentence, target) {
    const safe = esc(sentence);
    if (!target) return safe;
    const t = esc(target);
    const i = safe.indexOf(t);
    return i < 0 ? safe : `${safe.slice(0, i)}<mark>${t}</mark>${safe.slice(i + t.length)}`;
  }

  function render(c, el) {
    el.innerHTML = `
      <h2>규칙</h2>
      <div class="panel guide">${esc(c.rule)}</div>

      <h2>핵심 패턴</h2>
      <div class="panel">
        <table class="pattern-table">
          ${(c.pattern || []).map((p) => `<tr><th>${esc(p.label)}</th><td>${esc(p.form)}</td></tr>`).join('')}
        </table>
      </div>

      <h2>예문</h2>
      <div class="panel">
        ${(c.examples || []).map((ex) => `
          <div class="example sentence">
            <div class="en"><span class="type ${esc(ex.type)}">${TYPE_LABEL[ex.type] || ''}</span>${highlight(ex.en, ex.highlight)}</div>
            <div class="ko">${esc(ex.ko)}</div>
          </div>`).join('')}
      </div>

      <h2>헷갈리는 비교 포인트</h2>
      <div class="panel">
        <dl class="compare">
          ${(c.compare || []).map((p) => `<dt>${esc(p.point)}</dt><dd>${esc(p.detail)}</dd>`).join('')}
        </dl>
      </div>`;
  }

  return { render };
})();
