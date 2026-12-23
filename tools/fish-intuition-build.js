/* 어부의 직감 요령 데이터 만들기 — data/gather/fishintu.json
 * 사용법: node tools/fish-intuition-build.js [--built 2026-12-22] [--runs 4000]
 * 읽는 것: data/gather/fish.json (먼저 잡을 물고기 pr · 미끼 사슬 b · 입질 시간 bt · 시간/날씨)
 *          data/gather/fishbait.json (낚시터 · 미끼마다 어떤 물고기가 몇 % 무는지, 낚시꾼들이 남긴 기록)
 *          tools/data/fish-intuition-src.json (직감 시간 · 근거 수 · 소장품 여부 · 물고기별 요령 — 손으로 확인한 값)
 *
 * 「몇 분 전에 도착」 어림: 먼저 잡을 물고기를 다 채울 때까지 던지기를 흉내 내어(runs 번) 입질을 기다린 시간의 합을 셉니다.
 *  - 한 번 던질 때 무는 물고기는 그 미끼의 기록 비율대로 뽑고, 기다린 시간은 그 물고기의 입질 시간(bt) 안에서 고르게 뽑습니다.
 *  - 생미끼 사슬은 사슬의 다음 물고기가 물었을 때만 이어서 던집니다. 먼저 잡을 물고기는 어느 사슬에서 낚이든 셉니다.
 *  - 미끼는 fish.json 사슬과, 기록상 그 물고기를 무는 다른 미끼 · 생미끼 중 평균 던지기 수가 가장 적은 것을 고릅니다.
 *  - 낚아 올리는 동작 · 던지는 동작 시간은 근거 자료가 없어 넣지 않습니다(그래서 실제로는 더 걸립니다).
 *  - 미끼 기록이 30번보다 적거나 비율이 없으면 어림을 만들지 않습니다(est 없음).
 *  lead = 10번 중 8번은 이 안에 끝나는 기다림 합(80%)을 분으로 올림. */
'use strict';
const fs = require('fs');
const path = require('path');
const a = process.argv.slice(2);
const opt = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const ROOT = path.join(__dirname, '..');
const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/gather/fish.json'), 'utf8'));
const B = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/gather/fishbait.json'), 'utf8')).s;
const SRC = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/fish-intuition-src.json'), 'utf8'));
const RUNS = +opt('--runs', 4000), BUILT = opt('--built', new Date().toISOString().slice(0, 10)), MINREC = 30;
const FB = new Map(D.fish.map(f => [f.id, f]));
const at = (id, s) => { const f = FB.get(+id); return f && f.s.find(x => x.s === +s) || null; };

// 같은 결과가 나오게 씨앗 있는 난수
let seed = 20261222; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

function pool(s, bait) {
  const r = B[s] && B[s][bait]; if (!r || r[0] < MINREC) return null;
  const list = r[1].map(([id, pc]) => ({ id, pc, bt: (at(id, s) || {}).bt || null }));
  const kn = list.filter(x => x.bt), sw = kn.reduce((t, x) => t + x.pc, 0);
  const mean = sw ? kn.reduce((t, x) => t + x.pc * (x.bt[0] + x.bt[1]) / 2, 0) / sw : null;
  const tot = list.reduce((t, x) => t + x.pc, 0);
  if (tot < 100) list.push({ id: 0, pc: 100 - tot, bt: null });
  return { n: r[0], list, mean };
}
const share = (s, bait, id) => { const p = pool(s, bait); const x = p && p.list.find(y => y.id === +id); return x ? x.pc / 100 : 0; };
// 사슬로 1마리 낚는 데 드는 평균 던지기 수 (마지막 물고기 id): 첫 미끼 c = 1/q0, 생미끼 c = (앞 물고기 c + 1)/q
function cost2(s, ch, id) {
  let c = 0;
  for (let i = 0; i < ch.length; i++) {
    const nx = i + 1 < ch.length ? ch[i + 1] : id, q = share(s, ch[i], nx);
    if (!q) return Infinity;
    c = i ? (c + 1) / q : 1 / q;
  }
  return c;
}
// 고르는 규칙: fish.json 사슬을 먼저 씀. fish.json 사슬이 아예 없을 때만 기록상 무는 미끼(만능 루어 제외)를 씀.
// 다만 fish.json 사슬로 낚은 물고기를 생미끼로 쓰는 길이 기록 300번 이상 · 평균 던지기 수 절반 이하면 그 길을 씀.
// fish.json 사슬이 있는데 기록이 없어 셀 수 없으면 다른 미끼로 바꾸지 않고 어림을 만들지 않음.
const VERSATILE = 29717;
function chains(s, id) {
  const me = at(id, s), data = (me && me.b || []).map(ch => ({ ch: ch.slice(), how: 'd' }));
  data.forEach(o => { o.c = cost2(s, o.ch, id); });
  const der = [];
  for (const k of Object.keys(B[s] || {})) {
    if (+k === VERSATILE || !share(s, k, id)) continue;
    const mo = at(k, s);
    if (FB.has(+k)) { if (mo && mo.b) mo.b.forEach(ch => der.push({ ch: ch.concat(+k), how: 'r', mooch: 1, rec: B[s][k][0] })); }
    else der.push({ ch: [+k], how: 'r', rec: B[s][k][0] });
  }
  der.forEach(o => { o.c = cost2(s, o.ch, id); });
  const okD = data.filter(o => isFinite(o.c)).sort((x, y) => x.c - y.c), okR = der.filter(o => isFinite(o.c)).sort((x, y) => x.c - y.c);
  if (!data.length) return okR;
  if (!okD.length) return [];
  const mo = okR.filter(o => o.mooch && o.rec >= 300 && o.c <= okD[0].c * 0.5);
  return mo.length ? [mo[0]] : okD;
}
const bite = (p, x) => x.bt ? x.bt[0] + rnd() * (x.bt[1] - x.bt[0]) : (p.mean || 15);
function draw(p) { let r = rnd() * 100; for (const x of p.list) { r -= x.pc; if (r <= 0) return x; } return p.list[p.list.length - 1]; }

function simulate(s, pr, pick) {
  const W = [], C = [];
  for (let run = 0; run < RUNS; run++) {
    const need = new Map(pr.map(([id, n]) => [id, n]));
    let w = 0, casts = 0;
    while ([...need.values()].some(v => v > 0) && casts < 20000) {
      const [tid] = pr.find(([id]) => need.get(id) > 0), ch = pick.get(tid).ch;
      for (let i = 0; i < ch.length; i++) {
        const p = pool(s, ch[i]); const x = draw(p); casts++; w += bite(p, x);
        if (need.get(x.id) > 0) need.set(x.id, need.get(x.id) - 1);
        const nx = i + 1 < ch.length ? ch[i + 1] : null;
        if (nx == null || x.id !== +nx) break;
      }
    }
    W.push(w); C.push(casts);
  }
  const q = (L, f) => { const S = L.slice().sort((x, y) => x - y); return S[Math.min(S.length - 1, Math.floor(S.length * f))]; };
  return { c50: q(C, 0.5), c80: q(C, 0.8), w50: Math.round(q(W, 0.5)), w80: Math.round(q(W, 0.8)) };
}

const out = { v: 1, built: BUILT, f: {}, items: SRC.items || {} };
const COLL = new Set(SRC.coll || []);
let n = 0, est = 0;
for (const [fidS, src] of Object.entries(SRC.fish)) {
  const fid = +fidS, f = FB.get(fid); if (!f) throw new Error('fish.json 에 없는 물고기 ' + fid);
  const s = src.spot != null ? f.s.find(x => x.s === src.spot) : f.s.find(x => x.pr);
  if (!s) throw new Error('낚시터를 못 찾음 ' + fid);
  const pr = src.pr || s.pr; if (!pr) throw new Error('먼저 잡을 물고기 없음 ' + fid);
  if (src.pr && s.pr && JSON.stringify(src.pr) !== JSON.stringify(s.pr)) throw new Error('먼저 잡을 물고기가 fish.json 과 다름 ' + fid);
  const pick = new Map(), P = [];
  let ok = true;
  for (const [pid, cnt] of pr) {
    const cs = chains(s.s, pid), best = cs.find(c => isFinite(c.c));
    const ps = at(pid, s.s) || {};
    if (best) pick.set(pid, best); else ok = false;
    const row = { id: pid, n: cnt };
    if (best) { row.b = best.ch; row.how = best.how; row.cpc = Math.round(best.c * 10) / 10; }
    else if (ps.b && ps.b.length) { row.b = ps.b.slice().sort((x, y) => x.length - y.length)[0]; row.how = 'd'; }
    if (ps.tg) row.tg = ps.tg; if (ps.hs) row.hs = ps.hs; if (ps.bt) row.bt = ps.bt;
    if (ps.t) row.t = ps.t; if (ps.w && ps.w.length) row.w = ps.w; if (ps.pw && ps.pw.length) row.pw = ps.pw; if (ps.lu) row.lu = ps.lu;
    const fx = (SRC.pfix || {})[pid]; if (fx) for (const k in fx) if (row[k] == null) { row[k] = fx[k]; if (k === 'b') row.how = 'd'; } // 비어 있던 입질 · 미끼 채우기
    if (COLL.has(pid)) row.coll = 1;
    P.push(row);
  }
  const e = { s: s.s, d: src.dur, k: src.n, pr: P };
  if (src.alt) e.alt = src.alt;
  if (src.tool) e.tool = src.tool;
  if (src.bait) e.bait = src.bait;
  if (src.tips) e.tips = src.tips;
  // 목표 물고기를 생미끼로 낚는데 그 생미끼가 먼저 잡을 물고기면 표시 (마지막 1마리를 바로 생미끼로)
  const tch = (s.b || []).slice().sort((x, y) => x.length - y.length)[0];
  if (tch && tch.length > 1) { const mo = tch[tch.length - 1]; if (pr.some(([id]) => id === mo)) e.mo = mo; }
  if (ok) { const r = simulate(s.s, pr, pick); r.lead = Math.max(1, Math.ceil(r.w80 / 60)); r.min = P.reduce((t, x) => t + x.n * (x.b ? x.b.length : 1), 0); e.est = r; est++; }
  out.f[fid] = e; n++;
}
// fish.json 에 직감이 필요한데 src 에 없는 물고기가 있으면 멈춤 (새 패치에서 빠뜨리지 않게)
const miss = D.fish.filter(f => f.s.some(x => x.pr) && !SRC.fish[f.id]).map(f => f.id + ' ' + f.ko);
if (miss.length) throw new Error('직감 시간이 없는 물고기: ' + miss.join(', '));
fs.writeFileSync(path.join(ROOT, 'data/gather/fishintu.json'), JSON.stringify(out));
console.log(`직감 물고기 ${n} · 도착 어림 ${est} · 어림 없음 ${n - est}`);
if (a.includes('--report')) for (const [id, e] of Object.entries(out.f)) console.log(id, FB.get(+id).ko, e.d + '초', e.est ? `던지기 ${e.est.c50}/${e.est.c80}번 · 기다림 ${e.est.w50}/${e.est.w80}초 · ${e.est.lead}분 전` : '어림 없음', e.pr.map(p => `${FB.get(p.id).ko}x${p.n}[${(p.b || []).map(b => (FB.get(b) || { ko: (D.items[b] || [])[0] || (out.items[b] || [])[0] || b }).ko).join('>')}|${p.how || '-'}|${p.cpc || '-'}]`).join(' '));
