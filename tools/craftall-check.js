#!/usr/bin/env node
/* 제작 도우미 셈 확인 — node tools/craftall-check.js <craftall-build 가 받은 폴더>
 *   1) 만들 수 있는 것 전부: 게임 데이터 레시피 표를 여기서 따로 끝까지 푼 합계 = 화면 코드(craft-helper.js plan)의 합계
 *   2) 제작수첩 자료(data/craft/items.json · r-*.json)와 레시피가 같은지
 *   3) 물건 30개 리스트 셈 시간 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..'), DIR = process.argv[2]; if (!DIR) { console.error('사용법: node tools/craftall-check.js <받은 폴더>'); process.exit(1); }
const D = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/craftall', f), 'utf8')), ix = D('index.json'), base = D('base.json');
const lines = fs.readFileSync(path.join(DIR, 'csv/Recipe.csv'), 'utf8').split(/\r?\n/).slice(3).filter(Boolean).map(l => l.split(',')), rows = new Map(); // Recipe 표에는 따옴표 칸이 없음
for (const r of lines) { const it = +r[5]; if (it > 0) (rows.get(it) || rows.set(it, []).get(it)).push(r); }
const ids = []; ix.i.reduce((a, d) => (ids.push(a + d), a + d), 0); let bad = 0; const no = (...a) => { if (bad++ < 20) console.log('어긋남', ...a); };
const LS = {}, w = { JamAuth: null, addEventListener() {}, matchMedia: () => ({ matches: true }), localStorage: { getItem: k => LS[k] || null, setItem() {} }, fetch: async u => { const f = u.split('?')[0].split('/').pop(); return { ok: true, json: async () => D(f) }; }, document: { currentScript: { src: 'x?v=1' }, addEventListener() {} }, setTimeout, clearTimeout, setInterval, clearInterval, console, performance }; w.window = w; vm.createContext(w);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'craft-helper.js'), 'utf8'), w); const T = w.JamCraftHelp._t;
(async () => {
  await T.loadIdx(); await T.ensure(ids); const P = {}, M = {}; for (const f of fs.readdirSync(path.join(ROOT, 'data/craftall'))) if (/^p-/.test(f)) Object.assign(P, D(f)); else if (/^m-/.test(f)) Object.assign(M, D(f));
  // 레시피 한 줄씩: 표에 똑같은 줄이 있어야 함 (부대 제작은 표가 달라 따로)
  const ing = x => { const L = []; for (let c = 7; c < 23; c += 2) if (+x[c] > 0 && +x[c + 1] > 0) L.push(+x[c], +x[c + 1]); return L.join(); }, same = (it, r) => (rows.get(it) || []).some(x => +x[2] === r.j && +x[6] === r.y && ing(x) === r.i.join());
  // 제작수첩 자료와: 같은 물건 · 같은 직업이면 레벨 · 개수 · 재료가 같아야 함
  let nb = 0; for (let k = 0; k < 8; k++) JSON.parse(fs.readFileSync(path.join(ROOT, `data/craft/r-${k}.json`), 'utf8')).R.forEach(([, , it, l, s, y, ...i]) => { const j = k; const r = P[it] && P[it].r; if (!r) return no('제작수첩에만 있음', it); if (r.j !== j) return; nb++; if (r.l !== l || (r.s || 0) !== s || r.y !== y || r.i.join() !== i.join()) no('제작수첩과 다름', it, JSON.stringify(r), l, s, y, i.join()); });
  let n = 0; for (const it of ids) { const r = P[it].r; if (r.j < 8) { n++; if (!same(it, r)) no('레시피', it); } if (M[it] && M[it].r && JSON.stringify(M[it].r) !== JSON.stringify(r)) no('p · m 다름', it); }
  // 끝까지 풀기: 재료 하나마다 「필요한 곳을 다 더한 뒤」 올림 (위에서 아래로 여러 번)
  const cry = i => !!base.C[i], full = (it, q) => { const need = { [it]: q }, done = {}, out = {}; const users = {}; const walk = (i, S) => { const r = (i === it ? P[i].r : M[i] && M[i].r); if (!r || S.has(i)) return; S.add(i); for (let k = 0; k < r.i.length; k += 2) { (users[r.i[k]] = users[r.i[k]] || new Set()).add(i); walk(r.i[k], S); } }; walk(it, new Set());
    let go = true; const st = [it]; while (st.length) { const i = st.shift(); if (done[i]) continue; if ([...(users[i] || [])].some(u => !done[u])) { st.push(i); if (go++ > 1e5) throw new Error('고리 ' + it); continue; } done[i] = 1; const r = i === it ? P[i].r : M[i] && M[i].r; if (!r) { out[i] = need[i]; continue; } const t = Math.ceil(need[i] / r.y); for (let k = 0; k < r.i.length; k += 2) { need[r.i[k]] = (need[r.i[k]] || 0) + r.i[k + 1] * t; if (!st.includes(r.i[k])) st.push(r.i[k]); } } return out; };
  const W = {}; for (const i in M) if (M[i].r) W[i] = 'craft'; const mk = it => ({ i: 'x', n: 'x', p: 'mix', it, w: W, hv: {}, ck: {} }); let t0 = Date.now();
  for (const it of ids) for (const q of [1, 7]) { const p = T.plan(mk([[it, q]])), a = {}; p.mats.forEach(o => { a[o.id] = o.q; }); p.cry.forEach(o => { a[o.id] = o.q; }); const b = full(it, q), ka = Object.keys(a), kb = Object.keys(b); if (ka.length !== kb.length || kb.some(k => a[k] !== b[k])) no('합계', it, q, JSON.stringify(a), JSON.stringify(b)); }
  console.log('레시피 줄', n, '· 제작수첩과 비교', nb, '· 합계 비교', ids.length * 2, '번 · 어긋남', bad, '·', Date.now() - t0 + 'ms');
  const big = ids.filter(i => P[i].r.l >= 90 && P[i].r.i.length >= 12).slice(-30).map(i => [i, 2]), L = Object.assign(mk(big), { w: {} }); t0 = performance.now(); let p; for (let k = 0; k < 20; k++) p = T.plan(L); console.log('물건', big.length, '· 재료', p.mats.length, '· 중간', p.mid.length, '· 들를 곳', p.tr.length, '· 셈 한 번', ((performance.now() - t0) / 20).toFixed(1) + 'ms');
  process.exit(bad ? 1 : 0);
})();
