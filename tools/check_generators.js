// 수학·영어 생성기 대량 점검 (공백·보기 수·점검 실패): node tools/check_generators.js
process.chdir(require('path').join(__dirname, '..'));
const fs = require('fs');
const vm = require('vm');
const ctx = { console, Math, String, Set, Array, JSON, Object, Number };
vm.createContext(ctx);
for (const f of ['js/checks.js', 'js/generators.js']) {
  vm.runInContext(fs.readFileSync(f, 'utf8').replace(/^const (\w+) =/m, 'globalThis.$1 ='), ctx);
}
let total = 0;
const bad = [];
for (const g of ['linear-eq', 'proportion', 'plane-area', 'prime-composite', 'prime-factor', 'gcd', 'lcm', 'integer-rational', 'be-verb', 'third-person', 'do-does']) {
  for (let level = 0; level < 3; level++) {
    const items = vm.runInContext(`Generators.make('${g}', ${level}, 150).items`, ctx);
    total += items.length;
    for (const q of items) {
      for (const field of ['q', 'explain', 'hint']) {
        if (/ {2}|\s$|^\s/.test(q[field] || '')) bad.push(`${g}/${level} ${field}: "${q[field]}"`);
      }
      if ((q.choices || []).length && q.choices.length !== 4) bad.push(`${g}/${level} 보기 ${q.choices.length}개: ${q.q}`);
    }
  }
}
console.log('검사한 문제', total, '| 문제 있는 것', bad.length);
bad.slice(0, 8).forEach((b) => console.log('  ', b));
