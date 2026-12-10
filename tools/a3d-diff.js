// 두 덤프(a3d-dump-all.js) 비교: 카드마다 바뀐 칸 이름을 모아 출력
// usage: node tools/a3d-diff.js <before.json> <after.json> [--detail]
const fs = require('fs'); const [A, B, det] = process.argv.slice(2).map((f, i) => i < 2 ? JSON.parse(fs.readFileSync(f, 'utf8')) : f);
const J = x => JSON.stringify(x); const groups = {}; let newErr = 0;
for (const id of new Set([...Object.keys(A), ...Object.keys(B)])) {
  const a = A[id] || {}, b = B[id] || {}; const ch = [];
  for (const k of ['n', 'names', 'sqi', 'emph', 'mk', 'tg', 'pdrop', 'lineStep', 'lineOn', 'ent', 'FIRST_SEQ']) if (J(a[k]) !== J(b[k])) ch.push(k);
  if (J(a.pawns) !== J(b.pawns)) ch.push('pawns');
  const ua = (a.units || []).map(u => u.upos), ub = (b.units || []).map(u => u.upos); if (J(ua) !== J(ub)) ch.push('upos');
  const pa = (a.units || []).map(u => u.upaths), pb = (b.units || []).map(u => u.upaths); if (J(pa) !== J(pb)) ch.push('upaths');
  const ea = (a.errors || []).length, eb = (b.errors || []).length; if (eb > ea || (b.err && !a.err)) { ch.push('NEWERR'); newErr++; }
  if (!ch.length) continue; const g = ch.join(','); (groups[g] = groups[g] || []).push(id);
  if (det) console.log(id, g);
}
Object.entries(groups).forEach(([g, ids]) => console.log(`[${g}] ${ids.length}: ${ids.join(' ')}`));
console.log('new errors', newErr);
