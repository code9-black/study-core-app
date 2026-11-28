// 준비된 문제 자동 점검: node tools/check_cards.js
process.chdir(require('path').join(__dirname, '..'));
const fs = require('fs');
const manifest = JSON.parse(fs.readFileSync('data/manifest.json', 'utf8'));
const norm = v => String(v ?? '').normalize('NFKC').toLowerCase().replace(/[−–—]/g,'-').replace(/\s+/g,'').replace(/^[a-z]=/,'').replace(/[.!]+$/,'');
let total = 0; const issues = []; const rows = [];
for (const f of manifest.files) for (const c of JSON.parse(fs.readFileSync(f,'utf8')).concepts) {
  const sets = { practice: c.practice_q||[], variants: c.variants||[], challenge: c.challenge||[] };
  const all = [...sets.practice, ...sets.variants, ...sets.challenge];
  const types = {}; all.forEach(q => { const t = q.type || (q.choices ? 'choice' : 'input'); types[t]=(types[t]||0)+1; });
  rows.push(`${c.subject.padEnd(15)} ${c.title.padEnd(28)} 직접${String(sets.practice.length).padStart(2)} 변형${String(sets.variants.length).padStart(2)} 도전${String(sets.challenge.length).padStart(2)} = ${all.length}  ${JSON.stringify(types)}  핵심어 ${(c.keywords||[]).length}`);
  total += all.length;
  const ids = new Set();
  for (const [set, qs] of Object.entries(sets)) for (const q of qs) {
    const tag = `${c.id}/${q.id}`;
    if (ids.has(q.id)) issues.push(`${tag}: 중복 id`); ids.add(q.id);
    if (!q.explain) issues.push(`${tag}: 해설 없음`);
    const t = q.type || (q.choices ? 'choice' : 'input');
    if (t === 'choice') {
      if (!q.answer?.some(a => q.choices.some(ch => norm(ch) === norm(a)))) issues.push(`${tag}: 정답이 보기에 없음`);
      if (new Set(q.choices.map(norm)).size !== q.choices.length) issues.push(`${tag}: 보기 중복`);
    }
    if (t === 'input' && !q.answer?.length) issues.push(`${tag}: 정답 없음`);
    if (t === 'order' && (q.items?.length || 0) < 3) issues.push(`${tag}: 순서 항목 3개 미만`);
    if (t === 'match') { const r = q.pairs.map(p => p[1]); if (new Set(r).size !== r.length) issues.push(`${tag}: 짝 오른쪽 중복`); }
    if (t === 'point') { const R = (q.graph?.range || 5) - 1; if (q.point.some(v => Math.abs(v) > R)) issues.push(`${tag}: 점이 판 밖`); }
    // 수학 계산 검산
    const m = (q.q||'').replace(/\s/g,'').match(/^\$(?:x([+-])(\d+)=(-?\d+)|(\d+)=x\+(\d+))\$$/);
    if (m) { const ans = m[1] ? (m[1]==='+' ? m[3]-m[2] : +m[3] + +m[2]) : m[4]-m[5]; if (norm(q.answer[0]) !== String(ans)) issues.push(`${tag}: 계산 불일치 (정답 ${q.answer[0]}, 검산 ${ans})`); }
    const p = (q.q||'').replace(/\s/g,'').match(/y=(-?\d*)x위의점중에서\$?x=(-?\d+)/);
    if (p && t === 'point') { const a = p[1]===''?1:p[1]==='-'?-1:+p[1]; const x=+p[2]; if (q.point[0]!==x || q.point[1]!==a*x) issues.push(`${tag}: 점 좌표 불일치`); }
  }
}
console.log(rows.join('\n')); console.log(`\n총 ${total}문제`);
console.log(issues.length ? '\n문제점:\n' + issues.join('\n') : '\n자동 점검: 이상 없음');
