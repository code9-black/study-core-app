// 수학: 공식(KaTeX) → 성립 원리 → 대표 예제(풀이 가리기) → 자주 하는 실수
const MathRenderer = (() => {
  function render(c, el) {
    el.innerHTML = `
      <h2>공식</h2>
      <div class="panel formula-box" id="formula"></div>

      <h2>왜 성립할까? (1줄 가이드)</h2>
      <div class="panel guide">${esc(c.principle)}</div>

      <h2>대표 예제</h2>
      <div class="panel">
        ${(c.examples || []).map((ex) => `
          <div class="example">
            <div class="q">${esc(ex.problem)}</div>
            <button class="reveal" type="button">풀이 보기</button>
            <div class="answer" hidden>${esc(ex.solution)}</div>
          </div>`).join('')}
      </div>

      <h2>자주 하는 실수</h2>
      <div class="panel">
        <ul class="mistakes">${(c.mistakes || []).map((m) => `<li>${esc(m)}</li>`).join('')}</ul>
      </div>`;

    if (window.katex) {
      katex.render(c.formula, el.querySelector('#formula'), { displayMode: true, throwOnError: false });
    } else {
      el.querySelector('#formula').textContent = c.formula;
    }
    if (window.renderMathInElement) {
      renderMathInElement(el, { delimiters: [{ left: '$', right: '$', display: false }], throwOnError: false });
    }

    el.querySelectorAll('.reveal').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ans = btn.nextElementSibling;
        ans.hidden = !ans.hidden;
        btn.textContent = ans.hidden ? '풀이 보기' : '풀이 숨기기';
      });
    });
  }

  return { render };
})();
