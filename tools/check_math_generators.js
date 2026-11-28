// 정비례·넓이 생성기 점검 + 유형별 샘플 출력: node tools/check_math_generators.js
process.chdir(require('path').join(__dirname, '..'));
const fs = require('fs');
const vm = require('vm');
const APP = require('path').join(__dirname, '..') + '/';
const ctx = { console, Math, String, Set, Array, JSON, Object, Number };
vm.createContext(ctx);
for (const f of ['js/checks.js', 'js/generators.js']) {
  vm.runInContext(fs.readFileSync(APP + f, 'utf8').replace(/^const (\w+) =/m, 'globalThis.$1 ='), ctx);
}
const LEVEL = ['기본', '응용', '도전'];
for (const g of ['proportion', 'plane-area']) {
  console.log(`\n######## ${g}`);
  for (let level = 0; level < 3; level++) {
    const { items, rejected } = vm.runInContext(`Generators.make('${g}', ${level}, 200)`, ctx);
    const bad = items.filter((q) => vm.runInContext(`Checks.question(${JSON.stringify(q)}).issues.length`, ctx));
    const odd = items.filter((q) => / {2}|undefined|NaN/.test(q.q + q.explain + (q.hint || '') + JSON.stringify(q.choices || [])));
    const short = items.filter((q) => q.choices && q.choices.length !== 4);
    const shapes = {};
    items.forEach((q) => { const k = (q.type || (q.choices ? 'choice' : 'input')) + ':' + q.q.replace(/\$[^$]*\$/g, '#').replace(/\d+/g, 'n').slice(0, 22); shapes[k] = q; });
    console.log(`\n[${LEVEL[level]}] ${items.length}개 · 불합격 ${rejected} · 점검 실패 ${bad.length} · 이상한 글자 ${odd.length} · 보기≠4 ${short.length}`);
    odd.slice(0, 3).forEach((q) => console.log('   !!', q.q, '|', q.explain));
    for (const q of Object.values(shapes)) {
      const ans = q.type === 'point' ? `점 (${q.point})` : q.answer[0];
      console.log(`  · ${q.q}${q.choices ? `  [${q.choices.join(' / ')}]` : ''}  ✓${ans}\n      해설: ${q.explain}`);
    }
  }
}
