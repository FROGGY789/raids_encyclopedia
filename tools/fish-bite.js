/* 물고기 입질 시간 넣기 — data/gather/fish.json 의 낚시터 칸마다 bt: [빠른 초, 늦은 초]
 * 사용법: node tools/fish-bite.js <입질 기록 파일.json> [--in data/gather/fish.json] [--min 8]
 * 입질 기록 파일: 공개 낚시 통계에서 받은 [{ itemId, spot, flooredBiteTime, occurences }, …] (물고기 · 낚시터 · 초마다 몇 번 잡혔는지)
 * 범위: 기록 중 아래 3% · 위 3% 를 뺀 구간 (드물게 튀는 값 제외). 기록이 --min 번보다 적으면 넣지 않아요. */
'use strict';
const fs = require('fs');
const a = process.argv.slice(2), src = a[0];
if (!src) { console.error('사용법: node tools/fish-bite.js <입질 기록 파일.json> [--in 파일] [--min 8]'); process.exit(1); }
const opt = (k, d) => { const i = a.indexOf(k); return i > 0 ? a[i + 1] : d; };
const IN = opt('--in', 'data/gather/fish.json'), MIN = +opt('--min', 8);
const rows = JSON.parse(fs.readFileSync(src, 'utf8'));
const H = new Map();
for (const r of rows) { const k = r.itemId + ':' + r.spot; if (!H.has(k)) H.set(k, []); H.get(k).push([+r.flooredBiteTime, +r.occurences]); }
function range(h) {
  h.sort((x, y) => x[0] - y[0]); const n = h.reduce((s, x) => s + x[1], 0); let acc = 0, lo = null, hi = null;
  for (const [t, c] of h) { acc += c; if (lo == null && acc >= n * 0.03) lo = t; if (hi == null && acc >= n * 0.97) hi = t; }
  return [lo, hi + 1, n];
}
const D = JSON.parse(fs.readFileSync(IN, 'utf8'));
let set = 0, none = 0;
for (const f of D.fish) for (const s of f.s || []) {
  delete s.bt; const h = H.get(f.id + ':' + s.s); if (!h) { none++; continue; }
  const [lo, hi, n] = range(h); if (n < MIN) { none++; continue; }
  s.bt = [lo, hi]; set++;
}
fs.writeFileSync(IN, JSON.stringify(D));
console.log('입질 시간 넣음', set, '· 없음', none);
