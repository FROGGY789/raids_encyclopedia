#!/usr/bin/env node
/* 날씨 탭 검산:  node tools/weather/check.js [예전 gath-alarm.js]
 *   ① 0~99 값: gath-alarm · field · gath-sslog 세 식이 같은지   ② 지역 날씨 확률표: 물고기 · 탐험수첩 · 특수필드 자료와 같은지
 *   ③ 열리는 때: 595줄을 에오르제아 1분씩 따로 세어 본 것과 같은지   ④ (예전 파일을 주면) 물고기 전부의 다음 시각이 예전과 같은지 */
const fs = require('fs'), path = require('path'), vm = require('vm'), { engine, cut, ROOT } = require('./engine.js');
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8')), E = engine(), J = rd('gather/weather.json'), Z = new Map(J.Z.map(z => [z.t, z]));
let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? '✓ ' : '✗ ') + t); };
const fn = (f, a) => { const t = fs.readFileSync(path.join(ROOT, f), 'utf8'), i = t.indexOf(a); return vm.runInNewContext('(' + t.slice(i, t.indexOf('\n', i)).replace(/\s*\/\/.*$/, '') + ')'); };
const F = [E.wxVal, fn('field.js', 'function wChance(ms)'), fn('gath-sslog.js', 'function target(ms)')];
{ const N = 60000, a = Date.UTC(2013, 7, 27), b = Date.UTC(2032, 0, 1), d = [0, 0]; for (let i = 0; i < N; i++) { const t = Math.floor(a + (b - a) * i / N + i * 7919 % 1400000), v = F[0](t); if (F[1](t) !== v) d[0]++; if (F[2](t) !== v) d[1]++; } say(!d[0] && !d[1], `0~99 값 ${N}번 (2013~2032): 특수필드와 다름 ${d[0]} · 탐험수첩과 다름 ${d[1]}`); }
{
  // 구간 확률이 같으면 같은 표 (0% 칸은 뺌)
  const nz = L => { let p = 0; return JSON.stringify(L.filter(([, c]) => { const k = c > p; p = c; return k; })); }, W = w => J.W[w][0];
  const fish = rd('gather/fish.json'), ss = rd('gather/sslog.json'), eu = rd('field/eureka.json'); let n = 0, m = 0; const df = [];
  for (const z of J.Z) { const g = fish.zones[z.p] && fish.wr[fish.zones[z.p].wr]; if (g && z.k !== 'house') { n++; if (nz(g) !== nz(J.R[z.wr])) df.push(z.ko); } }
  say(!df.length, `물고기 자료의 지역 확률표 ${n}곳 · 다름 ${df.length} ${df.join(', ')}`);
  const d2 = []; for (const z of eu.zones) { let a = 0; const L = z.weather.map(([w, r]) => [w, a += r]); m++; const o = J.R[Z.get(z.territory).wr].map(([w, c]) => [W(w), c]); if (nz(L) !== nz(o)) d2.push(z.ko); }
  say(!d2.length, `특수필드 자료 ${m}곳 · 다름 ${d2.length} ${d2.join(', ')}`);
  let k = 0; const d3 = []; for (const [t, z] of Object.entries(ss.Z)) if (Z.has(+t) && ss.R[z.wr]) { let a = 0; k++; if (nz(ss.R[z.wr].map(([w, r]) => [w, a += r])) !== nz(J.R[Z.get(+t).wr])) d3.push(z.ko); }
  say(!d3.length, `탐험수첩 자료 ${k}곳 · 다름 ${d3.length} ${d3.join(', ')}`);
}
{
  const now = Date.UTC(2026, 11, 23, 4, 37, 11), D = 3, EM = 175000 / 60; let steps = 0; const no = [];
  for (const u of J.U) {
    const f = { t: u.tm, w: u.w, pw: u.pw, wr: J.R[Z.get(u.z).wr], hold: u.hold }, L = E.calcWins(f, now, 1e5, D).list; let hs = null, wr = 0;
    const at = P => E.wxAt(f.wr, P); let lp = -1, okW = false;
    for (let t = Math.floor((now - (u.hold ? 5 * 864e5 : 0)) / EM) * EM + EM / 2; t < now + D * 864e5; t += EM) {
      const P = Math.floor(t / 1400000) * 1400000; if (P !== lp) { lp = P; okW = (!u.w || u.w.includes(at(P))) && (!u.pw || u.pw.includes(at(P - 1400000))); if (okW && u.hold) { if (hs == null) hs = P; } else hs = null; }
      if (t < now) continue; const h = t / EM % 1440 / 60, T = !u.tm || (u.tm[0] < u.tm[1] ? h >= u.tm[0] && h < u.tm[1] : h >= u.tm[0] || h < u.tm[1]);
      const open = okW && T && (!u.hold || t >= hs + u.hold * 60000), mine = L.some(w => t >= w[0] && t < w[1]); steps++; if (open !== mine) wr++;
    }
    if (wr) no.push([u.k, u.nm, wr]);
  }
  say(!no.length, `열리는 때 ${J.U.length}줄 · ${D}일을 에오르제아 1분씩 (${steps}번) 따로 셈 · 다른 줄 ${no.length} ${JSON.stringify(no.slice(0, 5))}`);
}
if (process.argv[2]) {
  const mk = () => vm.runInNewContext(`(() => { const EM = 175000 / 60, MIN = 60000; ${(t => t.slice(t.indexOf('const WP = 1400000'), t.indexOf('/* ---------- 채집터 시각')))(fs.readFileSync(process.argv[2], 'utf8'))} return { fishWins }; })()`), OLD = new Map(); // 날짜마다 새로 (예전 것은 기억해 둔 답이 30일을 넘기면 빈 답을 주던 오류가 있었음)
  const fish = rd('gather/fish.json'), hr = v => typeof v === 'string' ? (([h, m]) => +h + (+m || 0) / 60)(v.split(':')) : v; let n = 0, d = 0;
  for (const f of fish.fish) for (const s of f.s) { if (!s.t && !s.w && !s.pw) continue; const wr = fish.wr[(fish.zones[(fish.spots[s.s] || {}).z] || {}).wr]; if (!wr) continue; const g = { t: s.t ? s.t.map(hr) : null, w: s.w, pw: s.pw, wr }; for (const t of [Date.UTC(2026, 11, 23, 4), Date.UTC(2027, 3, 2, 11, 7)]) { n++; if (!OLD.has(t)) OLD.set(t, mk()); if (JSON.stringify(OLD.get(t).fishWins(g, t, 4)) !== JSON.stringify(E.fishWins(g, t, 4))) d++; } }
  say(!d, `물고기 알람의 다음 4번 ${n}가지 · 예전 계산과 다름 ${d}`);
}
process.exit(bad ? 1 : 0);
