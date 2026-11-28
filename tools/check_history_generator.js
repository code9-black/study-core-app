// 역사 조합 생성기 점검 + 유형별 샘플 출력: node tools/check_history_generator.js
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
for (const f of ['data/korean-history/01_ancient.json', 'data/world-history/01_civilization.json']) {
  const card = JSON.parse(fs.readFileSync(APP + f, 'utf8')).concepts[0];
  console.log(`\n######## ${card.title}`);
  for (let level = 0; level < 3; level++) {
    ctx.__card = card;
    const { items, rejected } = vm.runInContext(`Generators.make('history-combo', ${level}, 300, new Set(), __card)`, ctx);
    const types = {};
    items.forEach((q) => { const t = q.type || 'choice'; types[t] = (types[t] || 0) + 1; });
    const bad = items.filter((q) => vm.runInContext(`Checks.question(${JSON.stringify(q)}).issues.length`, ctx));
    const spaces = items.filter((q) => / {2}/.test(q.q + q.explain + (q.hint || '')));
    console.log(`\n[${LEVEL[level]}] 서로 다른 문제 ${items.length}개 · 불합격 ${rejected} · 점검 실패 ${bad.length} · 공백 문제 ${spaces.length} · 유형 ${JSON.stringify(types)}`);
    const shown = new Set();
    for (const q of items) {
      const t = q.type || 'choice';
      const tag = t + (q.q.startsWith('빈칸') ? '-빈칸' : '') + (/관련 없는/.test(q.q) ? '-아닌것' : '');
      if (shown.has(tag)) continue;
      shown.add(tag);
      const body = t === 'order' ? q.items.join(' → ') : t === 'match' ? q.pairs.map((p) => p.join(' = ')).join(' / ') : `${q.choices.join(' / ')}  ✓${q.answer[0]}`;
      console.log(`  · ${q.q.replace('\n', ' ')}\n      ${body}\n      해설: ${q.explain}\n      힌트: ${q.hint}`);
    }
  }
}
