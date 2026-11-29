// 엑셀 점검표용 데이터 뽑기: node tools/dump_review.js review_data.json  →  python tools/build_review_xlsx.py review_data.json 점검표/새파일.xlsx
process.chdir(require('path').join(__dirname, '..'));
// 점검표 엑셀용 데이터 추출: 모든 문제 + 자동 점검 결과 + 생성기 샘플
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const APP = require('path').join(__dirname, '..') + '/';

const ctx = { console, Math, String, Set, Array, JSON, Object, Number };
vm.createContext(ctx);
for (const f of ['js/checks.js', 'js/generators.js']) {
  vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8').replace(/^const (\w+) =/m, 'globalThis.$1 ='), ctx);
}

const manifest = JSON.parse(fs.readFileSync(path.join(APP, 'data/manifest.json'), 'utf8'));
// 세 번째 인자로 과목이나 개념 ID(쉼표로 여러 개)를 주면 그것만: node tools/dump_review.js out.json math
const only = process.argv[3] ? process.argv[3].split(',') : null;
const cards = manifest.files.flatMap((f) => JSON.parse(fs.readFileSync(path.join(APP, f), 'utf8')).concepts)
  .filter((c) => !only || only.includes(c.subject) || only.includes(c.id));

const check = (q) => vm.runInContext(`Checks.question(${JSON.stringify(q)})`, ctx);
const typeOf = (q) => q.type || (q.choices ? 'choice' : 'input');

const out = { cards: [], generators: [] };
for (const c of cards) {
  const qs = [];
  for (const [key, label] of [['practice_q', '직접'], ['variants', '변형'], ['challenge', '도전']]) {
    for (const q of c[key] || []) qs.push({ set: label, type: typeOf(q), q, check: check(q) });
  }
  out.cards.push({ card: c, questions: qs });
  if (c.generator) {
    for (let level = 0; level < 3; level++) {
      ctx.__card = c;
      const { items, rejected } = vm.runInContext(`Generators.make(${JSON.stringify(c.generator)}, ${level}, ${Number(process.env.PER_LEVEL || 5)}, new Set(), __card)`, ctx);
      items.forEach((q) => out.generators.push({ card: c.title, generator: c.generator, level, q, check: check(q), rejected }));
    }
  }
}
fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
console.log('cards', out.cards.length, 'questions', out.cards.reduce((n, c) => n + c.questions.length, 0), 'generator samples', out.generators.length);
