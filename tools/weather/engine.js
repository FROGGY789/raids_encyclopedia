/* gath-alarm.js 에서 날씨 계산 부분만 꺼내 씀 (브라우저 없이 · 식을 두 벌 두지 않으려고) */
const fs = require('fs'), path = require('path'), vm = require('vm');
exports.ROOT = path.join(__dirname, '../..');
exports.cut = (f, a, b) => { const t = fs.readFileSync(path.join(exports.ROOT, f), 'utf8'), i = t.indexOf(a); if (i < 0) throw new Error(f + ' 에 없음: ' + a); return t.slice(i, t.indexOf(b, i)); };
exports.engine = () => vm.runInNewContext(`(() => { const EM = 175000 / 60, MIN = 60000; ${exports.cut('gath-alarm.js', 'const WP = 1400000', '/* ---------- 채집터 시각')} return { WP, wxVal, wxAt, fishWins, calcWins }; })()`);
