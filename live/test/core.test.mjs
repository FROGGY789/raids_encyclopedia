/* 화면(sub-make.js)과 서버(live/src/core.js)의 규칙이 같은지 · 아무 순서로 고쳐도 서로 같은 표가 되는지 */
import fs from 'node:fs'; import { smNew, smOp } from '../src/core.js';
const cut = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8').split('/*core*/')[1].split('/*/core*/')[0].trim(); let bad = 0; const T = (c, m) => { if (!c) { bad++; console.log('✗', m); } };
T(cut('../src/core.js') === cut('../../sub-make.js'), '화면과 서버의 규칙이 달라요');
const R = n => Math.floor(Math.random() * n), A = smNew(), B = smNew(); let ok = 0, no = 0;
for (let k = 0; k < 20000; k++) { const i = 1 + R(12), L = A.a[i] || [], op = [{ o: 'p', i, d: R(7) - 3 }, { o: 'w', i, k: 0, c: R(3), w: 'abc'[R(3)] }, { o: 'w', i, k: (L[R(L.length || 1)] || { i: 9 }).i, c: 0, w: ['', 'x', 'y'][R(3)] }, { o: 'd', i, k: 1 + R(4), v: R(50) }, { o: 'h', i, h: ['b', ''][R(2)] }][R(5)], r = smOp(A, op);
  if (r.e) no++; else ok++; for (const f of ['p', 'a', 'h']) if (r[f]) for (const j in r[f]) { if (r[f][j] === null) delete B[f][j]; else B[f][j] = JSON.parse(JSON.stringify(r[f][j])); }
  if (JSON.stringify(Object.entries(A.a).sort()) !== JSON.stringify(Object.entries(B.a).sort())) { T(0, '표가 어긋남 ' + JSON.stringify(op)); break; } }
for (const L of Object.values(A.a)) T(L.length && L.length <= 9 && new Set(L.map(x => x.i)).size === L.length && L.every(x => x.d >= 0 && (x.w || x.d)), '줄 모양');
console.log(`규칙 시험: 된 것 ${ok} · 거절 ${no} · 실패 ${bad}`); process.exit(bad ? 1 : 0);
