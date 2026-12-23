/* 직감 낚시 탭 자료 만들기 — data/gather/intuplan.json (「어부의 직감」이 있어야 낚이는 33종만 모은 작은 묶음)
 * 사용법: node tools/intu-build.js [--built 2026-12-23] [--fish]
 *   --fish: fish.json 의 쿠노 · 스테타칸투스 목표 날씨를 먼저 지움 (여러 번 돌려도 같음 · fish-build.js 의 NOWX 와 같은 일)
 * 읽는 것: data/gather/fish.json · fishintu.json(tools/fish-intuition-build.js 가 만든 것) · tools/data/fish-intuition-src.json(tfix)
 * 먼저 잡을 물고기마다의 어림(lead, 분)은 tools/fish-intuition-build.js 의 흉내 함수를 그대로 불러 씀. 전체 어림은 fishintu.json 의 est.lead 그대로.
 * 화면 계산은 gath-intu.js 의 plan() */
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..') + '/', a = process.argv.slice(2);
const FP = R + 'data/gather/fish.json', D = JSON.parse(fs.readFileSync(FP, 'utf8'));
if (a.includes('--fish')) { let n = 0; D.fish.forEach(f => { if (f.id === 8763 || f.id === 24992) f.s.forEach(s => { if (s.w) { delete s.w; n++; } }); }); if (n) fs.writeFileSync(FP, JSON.stringify(D)); console.log('fish.json 고친 칸', n); }
const I = JSON.parse(fs.readFileSync(R + 'data/gather/fishintu.json', 'utf8')), SRC = JSON.parse(fs.readFileSync(R + 'tools/data/fish-intuition-src.json', 'utf8'));
let src = fs.readFileSync(R + 'tools/fish-intuition-build.js', 'utf8'); src = src.slice(src.indexOf('const fs = require'), src.indexOf('const out = {'));
const T = new Function('require', '__dirname', 'process', src + ';return{chains,simulate}')(require, R + 'tools', { argv: ['', ''] });
// 공개 자료 세 곳이 같은 목표 조건 (fish.json 이 아직 옛것이어도 맞게): 별고래 = 그림자바람 → 자기 폭풍 · 쿠노 · 스테타칸투스 = 날씨 조건 없음
const FIX = { 41412: [149], 24992: null, 8763: null };
const hr = v => typeof v === 'string' ? (([h, m]) => +h + (+m || 0) / 60)(v.split(':')) : v;
const FB = new Map(D.fish.map(f => [f.id, f])), nt = t => t && !(t[0] === 0 && t[1] === 24) ? t.map(hr) : undefined;
const nm = i => FB.has(+i) ? FB.get(+i).ko : (D.items[i] || I.items[i])[0], ic = i => FB.has(+i) ? FB.get(+i).ic : D.items[i] ? D.items[i][2] : I.items[i][1];
const i = a.indexOf('--built'), out = { v: 1, built: i >= 0 ? a[i + 1] : new Date().toISOString().slice(0, 10), n: {}, w: {}, wr: {}, f: [] };
const use = x => { out.n[x] = [nm(x), ic(x)]; if (!out.n[x][0]) throw new Error('이름 없음 ' + x); };
const useW = l => { (l || []).forEach(w => { if (!D.w[w] || !D.w[w][0]) throw new Error('날씨 이름 없음 ' + w); out.w[w] = D.w[w][0]; }); return l && l.length ? l : undefined; };
const lean = o => { for (const k in o) if (o[k] == null) delete o[k]; return o; };
const est = (s, ps) => { const pk = new Map(); for (const p of ps) { const c = T.chains(s, p.id).find(c => isFinite(c.c)); if (c) pk.set(p.id, c); } const kn = ps.filter(p => pk.has(p.id)); return { all: kn.length === ps.length, lead: kn.length ? Math.max(1, Math.ceil(T.simulate(s, kn.map(p => [p.id, p.n]), pk).w80 / 60)) : undefined }; };
for (const [id, e] of Object.entries(I.f)) {
  const f = FB.get(+id), s = f.s.find(x => x.s === e.s), sp = D.spots[e.s], z = D.zones[sp.z], ae = z.ae && sp.ae != null ? z.ae[sp.ae] : null, tf = (SRC.tfix || {})[id] || {};
  use(+id);
  const pr = e.pr.map(p => { use(p.id); (p.b || []).forEach(use); return lean({ id: p.id, n: p.n, b: p.b, tg: p.tg, hs: p.hs, bt: p.bt, t: nt(p.t), w: useW(p.w), pw: useW(p.pw), lu: p.lu, coll: p.coll, lead: est(e.s, [p]).lead }); });
  const free = pr.filter(p => !(p.t || p.w || p.pw)), lf = free.length && free.length < pr.length ? est(e.s, free) : {};
  const b = tf.b || (s.b || []).slice().sort((x, y) => x.length - y.length)[0] || []; b.forEach(use);
  out.wr[z.wr] = D.wr[z.wr];
  out.f.push(lean({ id: +id, exp: f.exp, s: e.s, sp: sp.ko, z: z.ko, x: sp.x, y: sp.y, ae: ae && ae.ko, map: z.map, sf: z.sf && z.sf !== 100 ? z.sf : undefined, wr: z.wr,
    t: nt(s.t), w: useW(+id in FIX ? FIX[id] : s.w), pw: useW(s.pw), b, tg: tf.tg || s.tg, hs: tf.hs || s.hs, bt: s.bt, d: e.d, pr, lead: e.est && e.est.lead, leadF: lf.lead }));
}
fs.writeFileSync(R + 'data/gather/intuplan.json', JSON.stringify(out));
console.log(out.f.length + '종 ·', fs.statSync(R + 'data/gather/intuplan.json').size, 'B · 입질 없는 줄', out.f.flatMap(f => [f, ...f.pr]).filter(x => !x.tg || !x.hs || !x.bt || !x.b).map(x => x.id).join() || 0);
