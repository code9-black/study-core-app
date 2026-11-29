// 데이터 속 텍스트 꾸미기: $수식$ → KaTeX, [[칸]] → 과목 색으로 강조, **굵게**, 빈칸 ( ? )는 한 덩어리로
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function rich(s) {
  return esc(s)
    .replace(/\[\[(.+?)\]\]/g, '<span class="slot">$1</span>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\( \? \)([.?!,]*)/g, '<span class="nobr">( ? )$1</span>') // 빈칸 ( ? )가 줄 끝에서 갈라지지 않게
    .replace(/\n/g, '<br>');
}

function typeset(el) {
  if (window.renderMathInElement) {
    renderMathInElement(el, { delimiters: [{ left: '$', right: '$', display: false }], throwOnError: false });
  }
}
