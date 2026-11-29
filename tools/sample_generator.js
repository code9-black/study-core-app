// 생성기 단계별 샘플 + 점검: node tools/sample_generator.js linear-eq [단계별 개수]
// 단계마다 유형이 고르게 보이도록 모양이 다른 문제를 골라 보여 주고, 점검 실패 · 검산 안 되는 문제 수를 센다.
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');
const ctx = { console, Math, String, Set, Array, JSON, Object, Number };
vm.createContext(ctx);
for (const f of ['js/checks.js', 'js/generators.js']) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^const (\w+) =/m, 'globalThis.$1 ='), ctx);
}
const name = process.argv[2];
const show = Number(process.argv[3] || 6);
if (!name) { console.log('사용법: node tools/sample_generator.js <생성기 이름> [단계별 개수]'); process.exit(1); }
const LEVEL = ['기본', '응용', '도전'];
let failed = 0;
for (let level = 0; level < 3; level++) {
  const { items, rejected } = ctx.Generators.make(name, level, 300);
  const bad = items.filter((q) => ctx.Checks.question(q).issues.length);
  const odd = items.filter((q) => / {2}|undefined|NaN|null/.test(`${q.q} ${q.explain} ${q.hint || ''} ${(q.choices || []).join(' ')}`));
  const short = items.filter((q) => q.choices && q.choices.length !== 4);
  failed += bad.length + odd.length + short.length;
  // 모양별로 하나씩: 숫자와 수식을 지운 문장을 열쇠로
  const shapes = new Map();
  for (const q of items) {
    const k = (q.type || (q.choices ? 'choice' : 'input')) + q.q.replace(/\$[^$]*\$/g, '#').replace(/-?\d+/g, 'n');
    if (!shapes.has(k)) shapes.set(k, q);
  }
  console.log(`\n[${LEVEL[level]}] ${items.length}개 · 자동 점검 불합격 ${rejected} · 점검 실패 ${bad.length} · 이상한 글자 ${odd.length} · 보기≠4 ${short.length} · 모양 ${shapes.size}가지`);
  [...odd, ...bad].slice(0, 3).forEach((q) => console.log('   !!', q.q, '|', q.explain));
  [...shapes.values()].slice(0, show).forEach((q) => {
    const ans = q.type === 'point' ? `점 (${q.point})` : q.type === 'order' ? q.items.join(' → ') : q.type === 'match' ? q.pairs.map((p) => p.join('-')).join(', ') : q.answer[0];
    console.log(`  · ${q.q}${q.choices ? `\n      [${q.choices.join(' / ')}]` : ''}\n      정답 ${q.prefix ? `${q.prefix} ` : ""}${ans}${q.suffix ? ` ${q.suffix}` : ''}\n      해설: ${q.explain}`);
  });
}
process.exitCode = failed ? 1 : 0;
