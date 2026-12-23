#!/usr/bin/env node
/* 날씨 자료마다 「긴 기간에서 열려 있는 시간 비율」(up, %)을 채움 — build.py 다음에 돌림
 *   node tools/weather/up.js [data/gather/weather.json]     (현실 400일 · 계산은 gath-alarm.js 것을 그대로 꺼내 씀) */
const fs = require('fs'), path = require('path'), { engine } = require('./engine.js');
const p = process.argv[2] || path.join(__dirname, '../../data/gather/weather.json'), J = JSON.parse(fs.readFileSync(p, 'utf8')), E = engine(), Z = new Map(J.Z.map(z => [z.t, z]));
const n = Date.UTC(2026, 11, 23), D = 400; let mx = 0;
for (const u of J.U) {
  const L = E.calcWins({ t: u.tm, w: u.w, pw: u.pw, wr: J.R[Z.get(u.z).wr], hold: u.hold }, n, 1e6, D).list; let s = 0, pv = n;
  for (const [a, b] of L) { s += Math.max(0, Math.min(b, n + D * 864e5) - Math.max(a, n)); mx = Math.max(mx, a - pv); pv = b; }
  u.up = +(s / (D * 864e5) * 100).toFixed(2);
}
fs.writeFileSync(p, JSON.stringify(J)); console.log('가장 긴 기다림', Math.round(mx / 864e5) + '일', '· 0%:', J.U.filter(u => !u.up).map(u => u.nm));
