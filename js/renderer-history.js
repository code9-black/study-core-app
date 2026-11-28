// 국사: 타임라인 → 원인·사건·결과 흐름도(Mermaid) → 핵심 키워드
const HistoryRenderer = (() => {
  let seq = 0;
  if (window.mermaid) {
    mermaid.initialize({ startOnLoad: false, theme: 'neutral', flowchart: { curve: 'basis' } });
  }

  function buildFlow(c) {
    const shape = {
      cause: (id, t) => `${id}(["${t}"])`,
      event: (id, t) => `${id}["${t}"]`,
      result: (id, t) => `${id}{{"${t}"}}`,
    };
    const lines = ['flowchart TD'];
    (c.causality || []).forEach((n) => {
      const label = String(n.label).replace(/"/g, "'");
      lines.push(`  ${(shape[n.kind] || shape.event)(n.id, label)}:::${n.kind || 'event'}`);
    });
    (c.links || []).forEach((l) => lines.push(`  ${l.from} --> ${l.to}`));
    lines.push('  classDef cause fill:#eef2ff,stroke:#3b6ef5,color:#1d2330');
    lines.push('  classDef event fill:#fff1e8,stroke:#c2410c,color:#1d2330');
    lines.push('  classDef result fill:#f0fdf4,stroke:#16a34a,color:#1d2330');
    return lines.join('\n');
  }

  async function render(c, el) {
    el.innerHTML = `
      <h2>시기</h2>
      <div class="panel guide">${esc(c.period)}</div>

      <h2>타임라인</h2>
      <div class="panel">
        <ul class="timeline">
          ${(c.timeline || []).map((t) => `<li><span class="year">${esc(t.year)}</span>${esc(t.event)}</li>`).join('')}
        </ul>
      </div>

      <h2>흐름 (원인 → 사건 → 결과)</h2>
      <div class="panel flow" id="flow"><span class="muted">흐름도 그리는 중…</span></div>

      <h2>핵심 키워드</h2>
      <div class="panel keywords">
        ${(c.keywords || []).map((k) => `<span class="keyword">${esc(k)}</span>`).join('')}
      </div>`;

    const box = el.querySelector('#flow');
    if (!window.mermaid) {
      box.innerHTML = '<span class="muted">흐름도 라이브러리를 불러오지 못했습니다 (인터넷 연결 확인).</span>';
      return;
    }
    try {
      const { svg } = await mermaid.render(`flow-${++seq}`, buildFlow(c));
      box.innerHTML = svg;
    } catch (err) {
      box.innerHTML = `<span class="muted">흐름도 오류: ${esc(err.message)}</span>`;
    }
  }

  return { render };
})();
