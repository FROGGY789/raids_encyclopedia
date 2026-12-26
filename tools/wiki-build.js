/* 「검색」 화면의 아이템 자료 → data/wiki/*.json (wiki.js 가 읽음)
 *
 *   node tools/craftall-build.js <받을 폴더> --wiki      (상점 · 교환 · 채집 · 드랍을 찾는 방법은 그 도구 그대로 · 여기는 묶어서 쓰기만)
 *   앞서 python3 -I tools/find-build.py 를 돌려 둘 것 (찾을 수 있는 아이템 = data/find 의 아이템)
 *
 * 지어내지 않는다: 이름 · 값 · 개수 · 좌표 · 조건은 한국 서버 게임 데이터 번호로 맞춘 것만. 못 찾은 것은 칸이 없음 → 화면에 「확인되지 않음」
 *
 *   ix.json   처음 한 번 { v, w:[w 조각의 첫 번호], u:[u 조각의 첫 번호], J:[직업 9], R:[우호도 단계], Z:{지도: [지역, 지도 id, 배율, [[에테라이트, x, y, 먼저 텔레포할 큰 에테라이트(도시 안 에테라이트만)]…]]},
 *             P:[[상인, 지도, x, y]…], C:[조건 글 | [부족, 단계]…], M:[[쓰이는 재료 번호(차이)…], 쓰이는 가짓수의 log2 글자(0~7)], K:[분류…], E:[착용 직업…], N:{번호: [이름, 아이콘]} (검색 목차에 없는 화폐 · 상자 등) }
 *   w-<k>.json  { 아이템: { c 분류, l 아이템 레벨, e 착용 레벨, j 착용 직업, d 설명, h 1 = HQ 있음, t 1 = 장터에 없음,
 *                r:[레시피 …(직업마다)], p 상점 값, s:[[P, 조건?]…], x:[[화폐, 개수, 받는 개수, [[P, 조건?]…], [[같이 내는 것, 개수]…]?]…],
 *                g:[['g'|'f'|'m'|'d'|'o' …] craftall 과 같음 · 'd' 의 네 번째 = 공략 번호 · 'o' 의 세 번째 = 글 | { i:[아이템…], n 모두 } | { q:[[퀘스트, 이름]…], n } | { a:[[업적, 이름]…] }] } }
 *     레시피 = { j, l, s?, y, i:[재료, 개수 …], q? 퀘스트, sp? 전문가, b? 비전서 }
 *   u-<k>.json  { 재료: { r:[만드는 것, 직업, 레벨, 드는 개수, …], x:[바꿀 수 있는 것, 드는 개수, 받는 개수, …] } }
 */
'use strict';
const fs = require('fs'), path = require('path');
const und = l => { let p = 0; return l.map(v => (p += v)); };
let IDS = [];
exports.ids = DATA => { const J = f => JSON.parse(fs.readFileSync(path.join(DATA, 'find', f), 'utf8')); return (IDS = [...und(J('a.json').it.i), ...und(J('b.json').it.i)]); };

exports.write = X => {
  const { I, C, nm, icon, isCry, onMkt, ALL, best, recOf, BK, MATS, shopP, pickPlaces, tradeOf, XT2, G, Z, JOBS, RANK, AC, aN, sheet, clean, DATA, inLog, useZ } = X;
  const OUT = path.join(DATA, 'wiki'), known = new Set(IDS); fs.mkdirSync(OUT, { recursive: true }); for (const f of fs.readdirSync(OUT)) if (/^[wu]-\d+\.json$|^ix\.json$/.test(f)) fs.unlinkSync(path.join(OUT, f));
  const N = {}, ref = i => { i = +i; if (!known.has(i) && !N[i] && nm(i)) N[i] = [nm(i), icon(i)]; return i; };
  const tab = () => { const l = [], m = new Map(); return { l, at(v, k = JSON.stringify(v)) { if (!m.has(k)) { m.set(k, l.length); l.push(v); } return m.get(k); } }; }, P = tab(), CO = tab(), K = tab(), E = tab();
  const spot = p => { const o = [P.at([p.n, useZ(p.m), p.x, p.y])]; if (p.c) o.push(CO.at(p.c)); return o; }, uz = new Set();
  const UC = sheet('ItemUICategory'), CJ = sheet('ClassJobCategory'), txt = s => String(s || '').replace(/<[^>]*>|[\ue000-\uf8ff\u200b-\u200f\u00ad]/g, '').replace(/[ \t]+/g, ' ').replace(/\s*\r?\n\s*/g, '\n').trim();
  // 레시피: 가장 알맞은 것 먼저, 다른 직업 것도 (재료 · 개수가 같아도 크리스탈이 다름)
  const by = new Map(); ALL.forEach(x => (by.get(x.it) || by.set(x.it, []).get(x.it)).push(x));
  const recs = it => { const b = best.get(it); if (!b) return []; const seen = new Set([b.j]), l = [b]; [...by.get(it)].sort((x, y) => !inLog.has(x.id) - !inLog.has(y.id) || !!x.b - !!y.b || x.l - y.l || x.id - y.id).forEach(x => { if (x.j < 8 && !seen.has(x.j) && !(inLog.has(b.id) && !inLog.has(x.id))) { seen.add(x.j); l.push(x); } });
    return l.sort((x, y) => (x !== b) - (y !== b) || x.l - y.l).map(x => { const o = recOf(x); delete o.a; if (o.b != null) o.b = ref(BK[o.b]); for (let k = 0; k < o.i.length; k += 2) ref(o.i[k]); return o; }); };
  const ach = {}; AC.rows.forEach(r => { const i = +r[AC.c('Item')]; if (i > 0 && aN(r[0])) (ach[i] = ach[i] || []).push([+r[0], aN(r[0])]); });
  const W = {}, U = {}, use = (i, k) => { const u = U[i] = U[i] || {}; return u[k] = u[k] || []; }, st = { 상점: 0, 교환: 0, 구하기: 0, 만들기: 0, 장터만: 0, 모름: 0 };
  for (const it of MATS) {
    const r = I.by[it], o = { c: K.at(clean(UC.by[r[C('ItemUICategory')]][UC.c('Name')])) }, eq = +r[C('EquipSlotCategory')], d = txt(r[C('Description')]);
    if (+r[C('Level{Item}')] > 1) o.l = +r[C('Level{Item}')]; if (eq) { o.e = +r[C('Level{Equip}')]; const jn = clean((CJ.by[r[C('ClassJobCategory')]] || [])[1]); if (jn) o.j = E.at(jn); }
    if (d) o.d = d; if (r[C('CanBeHq')] === 'True') o.h = 1; if (!onMkt(it) && !isCry(it)) o.t = 1;
    const rc = recs(it), sp = shopP[it] ? pickPlaces(shopP[it], 99) : [], tr = tradeOf(it);
    if (rc.length) o.r = rc;
    if (sp.length) { o.p = +r[C('Price{Mid}')]; o.s = sp.map(spot); }
    const x = tr.map(t => { const e = [ref(t[0]), t[1], t[2], t[3].map(spot)]; if ((t[4] || []).length) e.push(t[4].map(c => [ref(c[0]), c[1]])); return e; }).concat((XT2[it] || []).map(e => [ref(e[0]), e[1], e[2], [spot({ n: e[3], m: e[4], x: e[5], y: e[6], c: e[7] })]])); if (x.length) o.x = x;
    const g = (G[it] || []).map(e => { if (e[0] !== 'o' || typeof e[2] === 'string') return e; const v = e[2]; if (v.ids) { const l = v.ids; l.slice(0, 24).forEach(ref); return [e[0], e[1], { i: l.slice(0, 24), n: l.length }]; } return [e[0], e[1], { q: v.q.slice(0, 12), n: v.q.length }]; });
    if (ach[it]) g.push(['o', '업적', { a: ach[it] }]); if (g.length) o.g = g;
    if (o.s) st.상점++; if (o.x) st.교환++; if (o.g) st.구하기++; if (o.r) st.만들기++; if (!o.s && !o.x && !o.g && !o.r) { if (o.t) st.모름++; else st.장터만++; }
    W[it] = o;
    const seen = new Set(); rc.forEach(q => { for (let k = 0; k < q.i.length; k += 2) if (!seen.has(q.i[k])) { seen.add(q.i[k]); use(q.i[k], 'r').push([it, q.j, q.l, q.i[k + 1]]); } });
    const sx = new Set(); x.forEach(t => [[t[0], t[1]], ...(t[4] || [])].forEach(c => { if (!sx.has(c[0])) { sx.add(c[0]); use(c[0], 'x').push([it, c[1], t[2]]); } }));
  }
  Object.keys(N).forEach(i => { if (!W[i]) { const r = I.by[i], d = txt(r[C('Description')]); W[i] = { c: K.at(clean(UC.by[r[C('ItemUICategory')]][UC.c('Name')])) }; if (d) W[i].d = d; if (!onMkt(i)) W[i].t = 1; } });
  // 중간 재료(다시 쓰이는 것) 먼저, 그다음 레벨 순
  const cnt = i => U[i] && U[i].r ? U[i].r.length : 0;
  for (const i in U) { const u = U[i]; if (u.r) u.r = u.r.map(e => [e, cnt(e[0])]).sort((a, b) => !b[1] - !a[1] && (a[1] ? -1 : 1) || a[0][2] - b[0][2] || b[1] - a[1] || a[0][0] - b[0][0]).flatMap(e => e[0]); if (u.x) u.x = u.x.sort((a, b) => b[0] - a[0]).flat(); }
  const wr = (f, o) => { const s = typeof o === 'string' ? o : JSON.stringify(o); fs.writeFileSync(path.join(OUT, f), s); return Buffer.byteLength(s); }; let tot = 0;
  const cut = (T, pre) => { const S = []; let n = 1e9; Object.keys(T).map(Number).sort((a, b) => a - b).forEach(i => { const v = `"${i}":${JSON.stringify(T[i])}`; if (n > 36e3) { S.push([i, []]); n = 0; } S[S.length - 1][1].push(v); n += Buffer.byteLength(v); }); S.forEach(([, l], k) => { tot += wr(`${pre}-${k}.json`, '{' + l.join(',') + '}'); }); return S.map(s => s[0]); };
  const w = cut(W, 'w'), u = cut(U, 'u');
  P.l.forEach(p => uz.add(p[1])); for (const i in W) (W[i].g || []).forEach(e => { if ('gfm'.includes(e[0])) uz.add(e[1]); }); const Z2 = {}; [...uz].sort((a, b) => a - b).forEach(k => { const z = Z[k]; if (z) Z2[k] = [z[0], z[1], z[2], z[3].map(a => a[3] && a[3] !== a[0] ? a.slice(0, 4) : a.slice(0, 3))]; });
  const ix = wr('ix.json', { v: 1, w, u, M: (l => [l.map((x, k) => x[0] - (k ? l[k - 1][0] : 0)), l.map(x => String.fromCharCode(48 + Math.min(7, Math.floor(Math.log2(x[1]))))).join('')])(Object.keys(U).map(Number).sort((a, b) => a - b).map(i => [i, cnt(i)]).filter(x => x[1] > 3)), J: JOBS, R: RANK, Z: Z2, P: P.l, C: CO.l, K: K.l, E: E.l, N });
  console.log('검색 아이템', Object.keys(W).length, JSON.stringify(st), '· 쓰이는 재료', Object.keys(U).length, '· 상인 자리', P.l.length, '· 목차에 없는 이름', Object.keys(N).length); console.log('크기: ix', ix, '· w', w.length, '조각 · u', u.length, '조각 · 모두', tot + ix);
};
