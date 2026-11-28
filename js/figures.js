// 그림 자료 (라이브러리는 필요할 때만 불러옴)
// table: 표 · flow: 원인 → 사건 → 결과 흐름도 (Mermaid) · graph: 좌표평면 그래프 (JSXGraph)
// pointPicker: 좌표평면을 눌러 점을 찍는 문제용
const Figures = (() => {
  const MERMAID_URL = 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js';
  const JSX_JS = 'https://cdn.jsdelivr.net/npm/jsxgraph@1/distrib/jsxgraphcore.js';
  const JSX_CSS = 'https://cdn.jsdelivr.net/npm/jsxgraph@1/distrib/jsxgraph.css';
  let loading = null;
  let jsxLoading = null;
  let seq = 0;
  let boards = [];

  // ---------- 좌표평면 (JSXGraph) ----------
  function loadJSX() {
    if (window.JXG) return Promise.resolve();
    if (!jsxLoading) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = JSX_CSS;
      document.head.appendChild(link);
      jsxLoading = new Promise((resolve, reject) => {
        const tag = document.createElement('script');
        tag.src = JSX_JS;
        tag.onload = resolve;
        tag.onerror = () => reject(new Error('그래프를 불러오지 못했어요 (인터넷 연결 확인).'));
        document.head.appendChild(tag);
      });
    }
    return jsxLoading;
  }

  // 화면이 바뀔 때 이전 그래프 정리
  function cleanup() {
    if (window.JXG) boards.forEach((b) => { try { JXG.JSXGraph.freeBoard(b); } catch {} });
    boards = [];
  }

  function palette(el) {
    const root = getComputedStyle(document.documentElement);
    const v = (n) => root.getPropertyValue(n).trim();
    const accent = getComputedStyle(el).getPropertyValue('--c').trim();
    return { ink: v('--muted'), line: v('--line'), text: v('--text'), ok: v('--ok'), retry: v('--retry'),
      accent: accent.startsWith('var(') ? v(accent.slice(4, -1)) : accent || v('--math') };
  }

  // spec.type === 'geometry'이면 축 없는 도형 판 (spec.box = [왼쪽, 위, 오른쪽, 아래])
  async function makeBoard(el, spec = {}) {
    try { await loadJSX(); } catch (err) { el.innerHTML = `<span class="muted">${esc(err.message)}</span>`; return null; }
    if (!el.isConnected) return null;
    const range = spec.range || 5;
    const axis = spec.type !== 'geometry';
    const box = spec.box || [-range, range, range, -range];
    const ratio = (box[2] - box[0]) / (box[1] - box[3]);
    const id = `jxg-${++seq}`;
    // 도형은 높이 220px 안으로 (폰에서 보기·버튼이 한 화면에 보이게)
    const size = axis ? '' : `;width:min(100%, ${Math.round(220 * ratio)}px)`;
    el.innerHTML = `<div id="${id}" class="jxgbox graph-box ${axis ? '' : 'shape-box'}" style="aspect-ratio:${ratio}${size}"></div>`;
    const c = palette(el);
    const ticks = { strokeColor: c.line, majorHeight: -1, minorTicks: 0, ticksDistance: 1, insertTicks: false,
      drawZero: true, label: { strokeColor: c.ink, fontSize: 11 } };
    const b = JXG.JSXGraph.initBoard(id, {
      boundingbox: box, axis, keepAspectRatio: true,
      showCopyright: false, showNavigation: false, pan: { enabled: false }, zoom: { enabled: false, wheel: false },
      defaultAxes: { x: { strokeColor: c.ink, ticks }, y: { strokeColor: c.ink, ticks } },
    });
    boards.push(b);
    return { b, c, range };
  }

  // 도형: polygon · circle · sector · segment · right(직각 표시) · dot · label
  function drawShapes(b, c, shapes = []) {
    const hidden = (xy) => b.create('point', xy, { visible: false, fixed: true, name: '', withLabel: false });
    const line = (s) => ({ strokeColor: s.color || c.accent, strokeWidth: 2.5, dash: s.dash ? 2 : 0, fixed: true, highlight: false });
    const fill = (s, o) => ({ fillColor: s.color || c.accent, fillOpacity: s.fill === false ? 0 : o, highlightFillOpacity: s.fill === false ? 0 : o });
    const rad = (d) => (d * Math.PI) / 180;
    shapes.forEach((s) => {
      if (s.polygon) {
        b.create('polygon', s.polygon.map(hidden), { ...fill(s, 0.14), fixed: true, highlight: false, vertices: { visible: false }, borders: line(s) });
      } else if (s.circle) {
        b.create('circle', [hidden(s.circle), s.r], { ...line(s), ...fill(s, 0.12) });
      } else if (s.sector) {
        const [x, y] = s.sector;
        const at = (deg) => hidden([x + s.r * Math.cos(rad(deg)), y + s.r * Math.sin(rad(deg))]);
        b.create('sector', [hidden([x, y]), at(s.from), at(s.to)], { ...line(s), ...fill(s, 0.2) });
      } else if (s.segment) {
        b.create('segment', s.segment.map(hidden), line(s));
      } else if (s.right) {
        let [a, v, d] = s.right;
        const cross = (a[0] - v[0]) * (d[1] - v[1]) - (a[1] - v[1]) * (d[0] - v[0]);
        if (cross < 0) [a, d] = [d, a]; // 시계 반대 방향으로 맞춰야 안쪽에 그려진다
        b.create('angle', [hidden(a), hidden(v), hidden(d)], { type: 'square', radius: 0.4, fillOpacity: 0, strokeColor: c.ink, strokeWidth: 1.5, name: '', withLabel: false, fixed: true, highlight: false });
      } else if (s.dot) {
        b.create('point', s.dot, { name: s.name || '', size: 3, fixed: true, highlight: false, showInfobox: false, fillColor: c.text, strokeColor: c.text, label: { strokeColor: c.text, offset: [6, 8], fontSize: 13 } });
      }
      if (s.label && s.at) {
        b.create('text', [s.at[0], s.at[1], s.label], { fontSize: 14, strokeColor: c.text, fixed: true, highlight: false, anchorX: 'middle', anchorY: 'middle' });
      }
    });
  }

  const toFn = (expr) => new Function('x', `return (${expr});`); // 우리 데이터 파일의 식만 넣는다

  function drawGraph(b, c, spec, range) {
    (spec.functions || []).forEach((f) => {
      const fn = toFn(f.fn);
      const color = f.color || c.accent;
      b.create('functiongraph', [fn, -range, range], { strokeColor: color, strokeWidth: 3, fixed: true, highlight: false });
      if (f.label) {
        // 판 안쪽에서 선 끝 가까운 곳을 찾아, 선 오른쪽 옆에 붙인다 (가장자리에서 잘리지 않게)
        let x = range - 1.4;
        while (x > -range && Math.abs(fn(x)) > range - 0.9) x -= 0.1;
        const y = fn(x);
        b.create('text', [x + 0.3, y, f.label], {
          fontSize: 16, strokeColor: color, fixed: true, highlight: false,
          anchorX: 'left', anchorY: y >= 0 ? 'top' : 'bottom',
        });
      }
    });
    (spec.points || []).forEach((p) => b.create('point', p.at, {
      name: p.label || '', size: 4, fixed: true, highlight: false, showInfobox: false,
      fillColor: c.accent, strokeColor: c.accent, label: { strokeColor: c.text, offset: [8, 10], fontSize: 13 },
    }));
  }

  // graph(좌표평면)와 geometry(도형) 모두 여기서 그린다
  async function graph(spec, el) {
    const r = await makeBoard(el, spec);
    if (!r) return;
    drawShapes(r.b, r.c, spec.shapes);
    drawGraph(r.b, r.c, spec, r.range);
  }

  // 점 찍기: 판을 누르거나 점을 끌면 격자에 맞춰 이동. answered가 있으면 결과만 보여준다.
  async function pointPicker(el, spec, { start, onMove, answered }) {
    const r = await makeBoard(el, { ...spec, type: 'graph' });
    if (!r) return;
    const { b, c } = r;
    drawShapes(b, c, spec.shapes);
    drawGraph(b, c, spec, r.range);
    const fixedPt = (at, name, color) => b.create('point', at, {
      name, size: 6, fixed: true, highlight: false, showInfobox: false, fillColor: color, strokeColor: color,
      label: { strokeColor: color, offset: [10, 12], fontSize: 13 },
    });
    if (answered) {
      const [gx, gy] = answered.given;
      const [ax, ay] = answered.correct;
      if (gx !== ax || gy !== ay) fixedPt([gx, gy], `내 점 (${gx}, ${gy})`, c.retry);
      fixedPt([ax, ay], `정답 (${ax}, ${ay})`, c.ok);
      return;
    }
    const p = b.create('point', start, {
      name: '', size: 8, snapToGrid: true, showInfobox: false, fillColor: c.accent, strokeColor: c.accent, highlightFillColor: c.accent,
    });
    const at = () => [Math.round(p.X()), Math.round(p.Y())];
    b.create('text', [() => p.X() + 0.3, () => p.Y() + 0.45, () => `(${at()[0]}, ${at()[1]})`],
      { fontSize: 15, strokeColor: c.text, fixed: true, highlight: false });
    p.on('drag', () => onMove(at()));
    b.on('up', (e) => {
      const [x, y] = b.getUsrCoordsOfMouse(e);
      const lim = r.range - 1;
      p.moveTo([Math.max(-lim, Math.min(lim, Math.round(x))), Math.max(-lim, Math.min(lim, Math.round(y)))]);
      onMove(at());
    });
  }

  function loadMermaid() {
    if (window.mermaid) return Promise.resolve();
    loading ||= new Promise((resolve, reject) => {
      const tag = document.createElement('script');
      tag.src = MERMAID_URL;
      tag.onload = resolve;
      tag.onerror = () => reject(new Error('흐름도를 불러오지 못했어요 (인터넷 연결 확인).'));
      document.head.appendChild(tag);
    }).then(() => {
      const dark = matchMedia('(prefers-color-scheme: dark)').matches;
      mermaid.initialize({ startOnLoad: false, theme: dark ? 'dark' : 'neutral', flowchart: { curve: 'basis' } });
    });
    return loading;
  }

  function flowCode(c) {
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
    lines.push('  classDef cause fill:#eef2ff,stroke:#4f6bed,color:#1e2126');
    lines.push('  classDef event fill:#fff1e8,stroke:#cf643b,color:#1e2126');
    lines.push('  classDef result fill:#ecf8f0,stroke:#1f9d55,color:#1e2126');
    return lines.join('\n');
  }

  function tableHtml(f) {
    return `<div class="table-wrap"><table class="data-table">
      <thead><tr>${f.head.map((h) => `<th>${rich(h)}</th>`).join('')}</tr></thead>
      <tbody>${f.rows.map((r) => `<tr>${r.map((v) => `<td>${rich(v)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
  }

  async function drawFlow(card, box) {
    box.innerHTML = '<div class="flow"><span class="muted">흐름도 그리는 중…</span></div>';
    const target = box.firstElementChild;
    try {
      await loadMermaid();
      const { svg } = await mermaid.render(`flow-${++seq}`, flowCode(card));
      target.innerHTML = svg;
    } catch (err) {
      target.innerHTML = `<span class="muted">${esc(err.message)}</span>`;
    }
  }

  function renderAll(card, el) {
    el.innerHTML = card.figures.map((f, i) => `
      <figure class="figure" data-i="${i}">
        ${f.title ? `<figcaption>${rich(f.title)}</figcaption>` : ''}
        <div class="fig-body"></div>
      </figure>`).join('');
    card.figures.forEach((f, i) => {
      const body = el.querySelector(`[data-i="${i}"] .fig-body`);
      if (f.type === 'table') { body.innerHTML = tableHtml(f); typeset(body); }
      else if (f.type === 'flow') drawFlow(card, body);
      else if (f.type === 'graph' || f.type === 'geometry') graph(f, body);
    });
  }

  return { renderAll, graph, pointPicker, cleanup };
})();
