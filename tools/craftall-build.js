#!/usr/bin/env node
/* 제작 도우미 자료 만들기 → data/craftall/*.json (craft-helper.js 가 읽음)
 *
 *   node tools/craftall-build.js <받을 폴더> [--report]
 *     <받을 폴더>/csv/*.csv = 한국 서버 게임 데이터 (없으면 받음) · <받을 폴더>/pub/*.json = 공개 자료 (없으면 받음)
 *
 * 만들 수 있는 모든 것: Recipe 표 전부(비전서 · 단골 거래 · 우호부족 · 우주 개척 포함) + 부대 제작(CompanyCraftSequence · 재료만 다 더함)
 *   같은 물건 레시피가 여럿이면 하나만: 제작수첩에 있는 것 > 비전서 아닌 것 > 낮은 레벨 > 낮은 번호 (craft-build.js 와 같음)
 *   재료와 개수가 똑같은 다른 직업 레시피는 직업만 같이 적음(a)
 *
 * 지어내지 않는다: 이름 · 값 · 개수 · 좌표는 게임 데이터 번호로 맞춘 것만. 상점을 여는 상인 · 자리는 coll-src.js 와 같은 방법.
 *   채집 · 낚시 = data/gather (log · nodes · fish) · 사냥 = data/mob (없으면 공개 자료 위치) · 던전 = data/drops + 공개 자료 임무 번호 → 한섭 임무 이름
 *   어디서도 못 찾은 재료는 비워 둠 → 화면에 「모름」
 *
 * 결과 (처음 받는 것은 index.json · 나머지는 고른 물건 것만)
 *   index.json  { v, J:[직업 이름 9], i:[번호 차이], n:'이름|…', c:[아이콘], l:[직업×1000 + 레벨], ps:[p 조각의 첫 번호], ms:[m 조각의 첫 번호] }
 *   base.json   { v, Z:{지도: [지역, 지도 id, 배율, [[에테라이트, x, y, 이어진 큰 에테라이트?]…], 거구주로 가는 도시?]}, C:{크리스탈: [이름, 아이콘]}, K:{화폐: [이름, 아이콘]}, B:[[비전서, 교환 …]] , R:[우호도 단계] }
 *   p-<k>.json  { 물건: { r: 레시피, h: 'm 조각 번호들' } }
 *   m-<k>.json  { 재료: { n, i, r?: 레시피, p?: 상점 값, s?: [[상인, 지도, x, y, 조건?]…], x?: [[화폐, 개수, 받는 개수, 상인, 지도, x, y, 조건?]…], g?: [구하기 …], t?: 1 장터에 없음 } }
 *     레시피 = { j 직업(0~7 · 8 부대), l 레벨, s? 별, y 나오는 개수, i:[재료, 개수 …], a?:[다른 직업], b? 비전서 번호, q? 퀘스트, sp? 전문가 }
 *     조건 = [부족, 단계] | '글'
 *     구하기 = ['g', 지도, x, y, 레벨, 별, 직업(0 광부 · 1 원예가), 채집터 번호, [ET 시…]|0, 유지 분, 전승록?, 정제할 재료?]
 *            | ['f', 지도, x, y, 레벨, 낚시터, 미끼, ET 시작(-1 언제나), ET 끝, 날씨 조건 1, 작살 1]
 *            | ['m', 지도, x, y, 레벨, 마물] | ['d', 임무, 누구에게서] | ['o', 종류, 자세히]
 */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ARG = process.argv.slice(2).filter(a => a[0] !== '-'), REPORT = process.argv.includes('--report');
if (!ARG[0]) { console.error('사용법: node tools/craftall-build.js <받을 폴더> [--report]'); process.exit(1); }
const DIR = path.resolve(ARG[0]), CSV = path.join(DIR, 'csv'), PUBD = path.join(DIR, 'pub'), ROOT = path.join(__dirname, '..'), DATA = path.join(ROOT, 'data'), OUT = path.join(DATA, 'craftall');
const KO = 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/';
const TC = 'https://raw.githubusercontent.com/ffxiv-teamcraft/ffxiv-teamcraft/staging/libs/data/src/lib/';
const PUB = { npcs: TC + 'json/npcs.json', extracts: TC + 'extracts/extracts.json' };
[CSV, PUBD, OUT].forEach(d => fs.mkdirSync(d, { recursive: true }));
const need = (f, url) => { if (!fs.existsSync(f) || fs.statSync(f).size < 20) { console.log('받는 중', path.basename(f)); execFileSync('curl', ['-sSfL', '-A', 'Mozilla/5.0', '-o', f + '.part', url]); fs.renameSync(f + '.part', f); } return f; };
function parse(t) {
  const R = []; let r = [], f = '', q = false;
  for (let i = t.charCodeAt(0) === 0xFEFF ? 1 : 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ',') { r.push(f); f = ''; } else if (c === '\n') { r.push(f); R.push(r); r = []; f = ''; } else if (c !== '\r') f += c;
  }
  if (f || r.length) { r.push(f); R.push(r); } return R;
}
const sheet = n => { const r = parse(fs.readFileSync(need(path.join(CSV, n + '.csv'), KO + n + '.csv'), 'utf8')), rows = r.slice(3).filter(x => x.length > 1), by = {}; rows.forEach(x => { by[x[0]] = x; }); return { h: r[1], rows, by, c: k => { const i = r[1].indexOf(k); if (i < 0) throw new Error(n + ': 칸 없음 ' + k); return i; } }; };
const pub = n => JSON.parse(fs.readFileSync(need(path.join(PUBD, n + '.json'), PUB[n]), 'utf8'));
const J = f => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const must = (c, m) => { if (!c) throw new Error('확인 실패: ' + m); };
const clean = s => String(s || '').replace(/<[^>]*>|[\ue000-\uf8ff\u200b-\u200f\u00ad]/g, '').replace(/\s+/g, ' ').trim();
const rng = (n, f) => Array.from({ length: n }, (_, i) => f(i)), r1 = v => Math.round(v * 10) / 10;

/* ---------- 아이템 · 레시피 ---------- */
const I = sheet('Item'), iN = I.c('Name'), nm = i => I.by[i] ? clean(I.by[i][iN]) : '', iIc = I.c('Icon'), icon = i => +I.by[i][iIc] || 0;
const isCry = i => I.by[i] && I.by[i][I.c('ItemUICategory')] === '59';
const onMkt = i => +I.by[i][I.c('ItemSearchCategory')] > 0 && I.by[i][I.c('IsUntradable')] !== 'True';
must(nm(2) === '불 샤드' && icon(2) === 20001 && isCry(2) && nm(5056) === '청동 주괴', 'Item');
const CJ = sheet('ClassJob'), JOBS = rng(8, k => clean(CJ.by[8 + k][CJ.c('Name')])).concat('부대 제작'); must(JOBS[0] === '목수' && JOBS[7] === '요리사', 'ClassJob');
const RC = sheet('Recipe'), RL = sheet('RecipeLevelTable'), NL = sheet('RecipeNotebookList'), QU = sheet('Quest'), SB = sheet('SecretRecipeBook');
const qN = i => QU.by[i] ? clean(QU.by[i][QU.c('Name')]) : '';
const inLog = new Set(); for (let k = 0; k < 320; k++) { const r = NL.by[k]; if (!r) continue; for (let j = 0; j < +r[1]; j++) inLog.add(+r[2 + j]); }
const C = k => RC.c(k), cI = rng(8, k => C(`Item{Ingredient}[${k}]`)), cA = rng(8, k => C(`Amount{Ingredient}[${k}]`));
{ const r = RC.by[1]; must(r[C('Item{Result}')] === '5056' && r[cI[0]] === '5106' && r[cA[0]] === '2', 'Recipe 1 (청동 주괴)'); }
const BK = [], bkI = {}; // 비전서
const ALL = [];
for (const r of RC.rows) {
  const it = +r[C('Item{Result}')], ct = +r[C('CraftType')]; if (!(it > 0) || ct > 7 || !nm(it)) continue;
  const lt = RL.by[r[C('RecipeLevelTable')]] || [], ing = [];
  cI.forEach((c, k) => { const a = +r[c], n = +r[cA[k]]; if (a > 0 && n > 0) ing.push(a, n); }); if (!ing.length || ing.some((x, k) => k % 2 === 0 && !nm(x))) continue;
  const sb = +r[C('SecretRecipeBook')], q = +r[C('Quest')];
  ALL.push({ id: +r[0], it, j: ct, l: +lt[RL.c('ClassJobLevel')] || 0, s: +lt[RL.c('Stars')] || 0, y: +r[C('Amount{Result}')] || 1, i: ing, b: sb, q: q ? qN(q) : '', sp: r[C('IsSpecializationRequired')] === 'True' });
}
// 부대 제작: 단계마다 (한 번에 넣는 개수 × 넣는 횟수) 를 다 더함
{ const S = sheet('CompanyCraftSequence'), P = sheet('CompanyCraftPart'), X = sheet('CompanyCraftProcess'), U = sheet('CompanyCraftSupplyItem'), ix = (t, k) => t.h.map((x, i) => x.startsWith(k) ? i : -1).filter(i => i >= 0);
  const uI = U.c('Item');
  for (const r of S.rows) {
    const it = +r[S.c('ResultItem')]; if (!(it > 0) || !nm(it)) continue; const T = new Map();
    for (const p of ix(S, 'CompanyCraftPart[')) { const pr = +r[p] && P.by[r[p]]; if (!pr) continue;
      for (const c of ix(P, 'CompanyCraftProcess')) { const cr = +pr[c] && X.by[pr[c]]; if (!cr) continue; const a = ix(X, 'SupplyItem'), q = ix(X, 'SetQuantity'), n = ix(X, 'SetsRequired');
        a.forEach((k, z) => { if (+cr[k]) { const m = +U.by[cr[k]][uI]; T.set(m, (T.get(m) || 0) + +cr[q[z]] * +cr[n[z]]); } }); } }
    if (T.size && [...T.keys()].every(nm)) ALL.push({ id: 1e7 + +r[0], it, j: 8, l: 0, s: 0, y: 1, i: [...T].flat(), b: 0, q: '', sp: false });
  } }
const best = new Map(), score = x => [x.j === 8 ? 1 : 0, inLog.has(x.id) ? 0 : 1, x.b ? 1 : 0, x.l, x.s, x.id], less = (a, b) => { const p = score(a), q = score(b); for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) return p[i] < q[i]; return false; };
for (const x of ALL) { const o = best.get(x.it); if (!o || less(x, o)) best.set(x.it, x); }
for (const x of ALL) { const o = best.get(x.it); if (o !== x && x.j !== o.j && x.j < 8 && x.y === o.y && x.i.join() === o.i.join() && x.b === 0) (o.a = o.a || new Set()).add(x.j); }
const PRODS = [...best.keys()].filter(i => !isCry(i)).sort((a, b) => a - b);
const MSET = new Set(), CRY = new Set(); PRODS.forEach(p => { const L = best.get(p).i; for (let k = 0; k < L.length; k += 2) (isCry(L[k]) ? CRY : MSET).add(L[k]); });
const MATS = [...MSET].sort((a, b) => a - b), want = MSET;
const recOf = x => { const o = { j: x.j, l: x.l, y: x.y, i: x.i }; if (x.s) o.s = x.s; if (x.a) o.a = [...x.a].sort(); if (x.q) o.q = x.q; if (x.sp) o.sp = 1;
  if (x.b) { if (!(x.b in bkI)) { bkI[x.b] = BK.length; BK.push(+SB.by[x.b][SB.c('Item')]); } o.b = bkI[x.b]; } return o; };
PRODS.forEach(p => recOf(best.get(p))); // 비전서 번호 먼저 매김

/* ---------- 지도 · 에테라이트 ---------- */
const PN = sheet('PlaceName'), pn = i => PN.by[i] ? clean(PN.by[i][PN.c('Name')]) : '', MP = sheet('Map'), TT = sheet('TerritoryType'), LV = sheet('Level'), ER = sheet('ENpcResident'), AT = sheet('Aetheryte'), MM = sheet('MapMarker');
const use = t => TT.by[t] ? +TT.by[t][TT.c('TerritoryIntendedUse')] : 99, mapOf = {}, byId = {};
MP.rows.forEach(r => { const m = { k: +r[0], id: r[MP.c('Id')], sf: +r[MP.c('SizeFactor')] || 100, ox: +r[MP.c('Offset{X}')], oy: +r[MP.c('Offset{Y}')], z: pn(r[MP.c('PlaceName')]), t: r[MP.c('TerritoryType')], mk: r[MP.c('MapMarkerRange')], sub: pn(r[MP.c('PlaceName{Sub}')]) }; mapOf[r[0]] = m; if (m.id && m.z && !(byId[m.id] && byId[m.id].z)) byId[m.id] = m; });
const mxy = (m, x, z) => { const c = m.sf / 100, f = (v, o) => r1(41 / c * (((+v + o) * c + 1024) / 2048) + 1); return [f(x, m.ox), f(z, m.oy)]; };
const grp = {}, shard = {}; // 도시 묶음 → 큰 에테라이트 이름 · 도시 내 에테라이트 이름 번호 → 묶음
AT.rows.forEach(r => { const g = r[AT.c('AethernetGroup')], big = r[AT.c('IsAetheryte')] === 'True', n = pn(r[AT.c('PlaceName')]), a = r[AT.c('AethernetName')]; if (big && +g && n) grp[g] = n; if (!big && +g && +a) (shard[a] = shard[a] || []).push(g); });
const aeOf = {}; const markers = {}; MM.rows.forEach(r => { const k = r[0].split('.')[0]; (markers[k] = markers[k] || []).push(r); });
const HOUSE = { '안갯빛 마을': '림사 로민사 하층 갑판', '라벤더 안식처': '그리다니아 신시가지', '하늘잔 마루': '울다하 날 회랑', '시로가네': '쿠가네', '지고천 거리': '이슈가르드 하층', '창천 거리': '이슈가르드 하층' }; // 주택가로 들어가는 도시 에테라이트
function aes(m) {
  if (aeOf[m.k]) return aeOf[m.k]; const L = [], px = v => r1(v / 2048 * 41 / (m.sf / 100) + 1), seen = new Set();
  for (const r of markers[m.mk] || []) { const t = r[MM.c('Data{Type}')], k = r[MM.c('Data{Key}')], x = px(+r[MM.c('X')]), y = px(+r[MM.c('Y')]); let e = null;
    if (t === '3') { const a = AT.by[k], n = a && a[AT.c('IsAetheryte')] === 'True' && pn(a[AT.c('PlaceName')]); if (n) e = [n, x, y]; }
    else if (t === '4' && shard[k]) { const g = shard[k].map(q => grp[q]).find(Boolean); if (g) e = [pn(k), x, y, g]; }
    if (e && !seen.has(e[0])) { seen.add(e[0]); L.push(e); } }
  for (const r of AT.rows) if (r[AT.c('Invisible')] === 'True') { const l = LV.by[r[AT.c('Level[0]')]], g = grp[r[AT.c('AethernetGroup')]]; if (l && g && +l[LV.c('Map')] === m.k) { const n = pn(r[AT.c('AethernetName')]); if (!seen.has(n)) { seen.add(n); L.push([n, ...mxy(m, l[LV.c('X')], l[LV.c('Z')]), g]); } } } // 도시 성문 → 바로 앞 들판
  return (aeOf[m.k] = L);
}
{ const g = byId['f1t2/00']; must(g.z === '그리다니아 구시가지' && aes(g).some(a => a[3] === '그리다니아 신시가지' && /원예가 길드/.test(a[0])), '도시 내 에테라이트 (그리다니아 구시가지)'); must(aes(byId['s1f1/00']).some(a => a[0] === '여름여울 농장' && Math.hypot(a[1] - 26.1, a[2] - 16.4) < .3), '에테라이트 자리 (여름여울 농장)'); }
const aeDist = (m, x, y) => aes(m).reduce((d, a) => Math.min(d, Math.hypot(a[1] - x, a[2] - y) * (a[3] ? 1 : .9)), 99);
const Z = {}; const useZ = k => { const m = mapOf[k]; if (!Z[k]) { const h = Object.keys(HOUSE).find(n => m.z.startsWith(n)); Z[k] = [m.z, m.id, m.sf, aes(m)]; if (h) Z[k].push(HOUSE[h]); } return +k; };
const zById = id => { const m = byId[id]; if (!m) return 0; return useZ(m.k); };

/* ---------- 상인 자리 ---------- */
const npN = i => ER.by[i] ? clean(ER.by[i][ER.c('Singular')]) : '', npT = i => ER.by[i] ? clean(ER.by[i][ER.c('Title')]) : '', POS = {}, FEST = {};
{ const [lO, lM, lX, lZ, lTy] = ['Object', 'Map', 'X', 'Z', 'Type'].map(k => LV.c(k));
  for (const r of LV.rows) { const m = mapOf[r[lM]]; if (!m || !m.z || !m.id || r[lTy] !== '8') continue; const [x, y] = mxy(m, r[lX], r[lZ]); (POS[r[lO]] = POS[r[lO]] || []).push({ m: m.k, x, y }); }
  const N = pub('npcs'); for (const k in N) { const v = N[k]; if (v.festival) FEST[k] = 1; const p = v.position; if (!POS[k] && p && mapOf[p.map] && mapOf[p.map].z && mapOf[p.map].id) POS[k] = [{ m: +p.map, x: r1(p.x), y: r1(p.y) }]; } }
must(npN('1008145') === '조나서스' && POS['1008145'], '상인 자리 (조나서스)');
delete FEST['1054473']; // 툴라이욜라 가공상인: 늘 있음
const CITY = /^(림사 로민사|그리다니아|울다하)/, UT = { 0: 1, 21: 1, 13: 2, 1: 3, 14: 4, 23: 4, 60: 4 };
const tier = p => { const m = mapOf[p.m]; if (CITY.test(m.z)) return 0; const t = UT[use(m.t)]; return t == null ? 9 : t; };

/* ---------- 상점 → 상인 (coll-src.js 와 같은 방법) ---------- */
const EX = pub('extracts'), SN = {};
{ const TS = sheet('TopicSelect'), PH = sheet('PreHandler'), CT = sheet('CustomTalk'), CN = sheet('CustomTalkNestHandlers'), IS = sheet('InclusionShop'), IC = sheet('InclusionShopCategory'), IR = sheet('InclusionShopSeries'), FS = sheet('FateShop'), GC = sheet('GCShop'), EB = sheet('ENpcBase');
  const topic = {}, pre = {}, talk = {}, iser = {}, icat = {}, incl = {}, fsh = {};
  TS.rows.forEach(r => { topic[r[0]] = rng(10, j => r[TS.c(`Shop[${j}]`)]); }); PH.rows.forEach(r => { pre[r[0]] = r[PH.c('Target')]; });
  { const ca = rng(30, j => CT.c(`Script{Arg}[${j}]`)); CT.rows.forEach(r => { talk[r[0]] = ca.map(c => r[c]).concat(r[CT.c('SpecialLinks')]); }); }
  CN.rows.forEach(r => { const k = r[0].split('.')[0]; (talk[k] = talk[k] || []).push(r[CN.c('NestHandler')]); });
  IR.rows.forEach(r => { const k = r[0].split('.')[0]; (iser[k] = iser[k] || []).push(r[IR.c('SpecialShop')]); }); IC.rows.forEach(r => { icat[r[0]] = r[IC.c('InclusionShopSeries')]; });
  IS.rows.forEach(r => { incl[r[0]] = rng(30, j => r[IS.c(`Category[${j}]`)]); }); FS.rows.forEach(r => { fsh[r[0]] = rng(3, j => r[FS.c(`SpecialShop[${j}]`)]); });
  const isShop = v => (v >= 262144 && v < 327680) || (v >= 1769472 && v < 1835008) || !!GC.by[v];
  const reach = (v, o, d) => { if (d > 4 || !+v) return; if (isShop(+v)) o.add(String(v)); else if (topic[v]) topic[v].forEach(x => reach(x, o, d + 1)); else if (pre[v]) reach(pre[v], o, d + 1); else if (talk[v]) talk[v].forEach(x => reach(x, o, d + 1)); else if (incl[v]) incl[v].forEach(c => (iser[icat[c]] || []).forEach(x => reach(x, o, d + 1))); };
  const dc = rng(32, k => EB.c(`ENpcData[${k}]`));
  EB.rows.forEach(r => { if (!npN(r[0])) return; const o = new Set(); dc.forEach(c => reach(r[c], o, 0)); (fsh[r[0]] || []).forEach(x => reach(x, o, 0)); o.forEach(s => (SN[s] = SN[s] || new Set()).add(r[0])); });
  const add = new Set(); for (const it of Object.values(EX)) for (const s of it.sources || []) if (s.type === 2) for (const d of s.data || []) { const sid = String(d.id); if (SN[sid] && !add.has(sid)) continue; (d.npcs || []).forEach(x => { if (npN(x.id)) { (SN[sid] = SN[sid] || new Set()).add(String(x.id)); add.add(sid); } }); }
  const XT = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'fc-items-extra.json'), 'utf8')); for (const s in XT.shops) if (!SN[s]) XT.shops[s][0].forEach(n => { if (npN(n)) (SN[s] = SN[s] || new Set()).add(String(n)); });
  const gcs = {}; GC.rows.forEach(r => { gcs[r[GC.c('GrandCompany')]] = r[0]; }); SN.gc = gcs; }

/* ---------- 우호부족 상점: 필요한 우호도 ---------- */
const TB = J('tribe/tribe.json'), RANK = TB.R.map(r => r.n);
const tribeAt = p => TB.T.find(t => (t.v || []).some(v => v.npc === p.n && v.z === mapOf[p.m].z && Math.hypot(v.x - p.x, v.y - p.y) < 1));
function tcond(it, p, gil) { const t = tribeAt(p); if (!t) return null; const w = (t.rw || []).filter(r => r.i === it && !!r.g === gil && r.rk).map(r => r.rk); return [t.s, w.length ? Math.min(...w) : 0]; }

/* ---------- 상점 (길) ---------- */
const places = shops => { const o = new Map(); for (const [s, cond] of shops) for (const n of SN[s] || []) { if (/기간 한정/.test(npT(n)) || FEST[n]) continue; for (const p of POS[n] || []) { if (tier(p) > 4) continue; const k = [npN(n), p.m, p.x, p.y].join('|'), was = o.get(k); if (!was || (was.c && !cond)) o.set(k, { k, n: npN(n), m: p.m, x: p.x, y: p.y, t: tier(p), c: cond }); } } return [...o.values()]; };
const GSI = sheet('GilShopItem'), GSH = sheet('GilShop'), AC = sheet('Achievement'), aN = i => AC.by[i] ? clean(AC.by[i][AC.c('Name')]) : '', gil = {}, KGIL = new Set(MATS.concat(BK));
GSI.rows.forEach(r => { const it = +r[GSI.c('Item')]; if (!KGIL.has(it) || !(+I.by[it][I.c('Price{Mid}')] > 0)) return; const sid = r[0].split('.')[0], sr = GSH.by[sid];
  const q = [r[GSI.c('Quest{Required}[0]')], r[GSI.c('Quest{Required}[1]')], sr && sr[GSH.c('Quest')]].map(qN).find(Boolean), a = aN(r[GSI.c('Achievement{Required}')]);
  const c = q ? `퀘스트 「${q}」 뒤` : a ? `업적 「${a}」 뒤` : 0, m = gil[it] = gil[it] || new Map(); if (!m.has(sid) || !c) m.set(sid, c); });
const shopP = {}, sells = {};
for (const it of KGIL) { if (!gil[it]) continue; const L = places([...gil[it]]); L.forEach(p => { const t = tcond(it, p, true); if (t) p.c = t; (sells[p.k] = sells[p.k] || new Set()).add(it); }); shopP[it] = L; }
const pickPlaces = (L, n) => { L.sort((a, b) => !!a.c - !!b.c || a.t - b.t || (sells[b.k] ? sells[b.k].size : 0) - (sells[a.k] ? sells[a.k].size : 0) || aeDist(mapOf[a.m], a.x, a.y) - aeDist(mapOf[b.m], b.x, b.y) || (a.k < b.k ? -1 : 1)); const z = new Set(), o = []; for (const p of L) { if (z.has(p.m) || o.length >= n) continue; z.add(p.m); o.push(p); } return o; };
const plc = p => { const r = [p.n, useZ(p.m), p.x, p.y]; if (p.c) r.push(p.c); return r; };

/* ---------- 화폐로 교환 ---------- */
const SS = sheet('SpecialShop'), TI = sheet('TomestonesItem'), tomb = {}; TI.rows.forEach(r => { if (r[TI.c('Tomestones')] !== '0') tomb[r[TI.c('Tomestones')]] = r[TI.c('Item')]; });
const SCR = { 1: 28, 2: 33913, 4: 33914, 6: 41784, 7: 41785 }; // UseCurrencyType 16 의 작은 번호 → 화폐 (coll-src.js 와 같은 표)
const curOf = (id, ty) => { id = +id; if (!id) return null; if ((ty === '2' || ty === '4') && id < 10) return tomb[id] ? +tomb[id] : null; if (ty === '16' && id < 10) return SCR[id] || null; return nm(id) ? id : null; };
const trade = {}, K = {}; { const sR = SS.c('Item{Receive}[0][0]'), sR2 = SS.c('Item{Receive}[0][1]'), nR = SS.c('Count{Receive}[0][0]'), nR2 = SS.c('Count{Receive}[0][1]'), sC = rng(3, j => SS.c(`Item{Cost}[0][${j}]`)), sK = rng(3, j => SS.c(`Count{Cost}[0][${j}]`)), sQ = SS.c('Quest{Item}[0]'), sU = SS.c('Quest{Unlock}');
  for (const r of SS.rows) { if (/테스트|기간 한정/.test(r[SS.c('Name')])) continue; const ty = r[SS.c('UseCurrencyType')];
    for (let i = 0; i < 60; i++) for (const [b, nb] of [[sR, nR], [sR2, nR2]]) { const it = +r[b + i]; if (!KGIL.has(it)) continue; const cs = []; let bad = false;
      for (let j = 0; j < 3; j++) { const c = r[sC[j] + i]; if (!c || c === '0') continue; const u = curOf(c, ty); if (!u || u === it) { bad = true; break; } cs.push([u, +r[sK[j] + i]]); }
      if (bad || cs.length !== 1 || !cs[0][1]) continue; const n = +r[nb + i] || 1, k = cs[0].join('x') + 'x' + n, o = trade[it] = trade[it] || {}, q = qN(r[sQ + i]) || qN(r[sU]); (o[k] = o[k] || { c: cs[0][0], a: cs[0][1], n, s: new Map() }).s.set(r[0], q ? `퀘스트 「${q}」 뒤` : 0); } }
  const GI = sheet('GCScripShopItem'), GK = sheet('GCScripShopCategory'); must(nm(20) === '흑와단 군표', '군표 번호');
  GI.rows.forEach(r => { const it = +r[GI.c('Item')], g = GK.by[r[0].split('.')[0]], n = +r[GI.c('Cost{GCSeals}')]; if (!KGIL.has(it) || !g || !n) return; const gc = +g[GK.c('GrandCompany')]; (trade[it] = trade[it] || {})['gc' + gc] = { c: 19 + gc, a: n, n: 1, s: new Map([[SN.gc[gc], 0]]), gc: 1 }; }); }
const CORD = c => /석판/.test(nm(c)) ? 0 : /화폐/.test(nm(c)) ? 1 : /군표/.test(nm(c)) ? 2 : 3;
const tradeOf = it => { const L = Object.values(trade[it] || {}).map(t => { const p = places([...t.s]); p.forEach(q => { const c = tcond(it, q, false); if (c) q.c = c; }); return Object.assign({ p: pickPlaces(p, 1)[0] }, t); }).filter(t => t.p); L.sort((a, b) => !!a.p.c - !!b.p.c || CORD(a.c) - CORD(b.c) || a.a / a.n - b.a / b.n); const seen = new Set(), o = [];
  for (const t of L) { const k = t.gc ? '군표' : t.c; if (seen.has(k) || o.length >= 3) continue; seen.add(k); K[t.c] = [nm(t.c), icon(t.c)]; o.push([t.c, t.a, t.n, ...plc(t.p)]); } return o; };

/* ---------- 구하기 ---------- */
const LG = J('gather/log.json'), ND = J('gather/nodes.json'), FI = J('gather/fish.json'), MI = J('mob/idx.json'), DR = J('mob/drop.json'), MZ = J('mob/zones.json').Z, G = {};
const gadd = (it, e) => { (G[it] = G[it] || []).push(e); };
const TN = new Map(ND.nodes.map(n => [n.id, n])), zi = (tb, z) => { const o = tb.zones[z] || ND.zones[z] || FI.zones[z] || LG.zones[z]; return o ? zById(o.map) : 0; };
const gRow = (n, id, lv, st, job, red) => { const z = zi(LG, n[0]); if (!z) return null; const t = TN.get(id), tm = t && t.t && t.t.length; const e = ['g', z, n[1], n[2], lv, st, job, id, tm ? t.t : 0, tm ? t.up : 0]; const fk = n[8] || (t && t.folklore && t.folklore.ko) || ''; if (fk || red) e.push(fk || 0); if (red) e.push(red); return e; };
LG.items.forEach(x => { if (!want.has(x[1])) return; let k = 0; x[9].forEach(nid => { const n = LG.nodes[nid]; if (!n || k >= 4) return; const e = gRow(n, +nid, x[4], x[5], x[0]); if (e) { gadd(x[1], e); k++; } }); });
ND.nodes.forEach(n => n.items.forEach(x => (x.reduce || []).forEach(r => { if (!want.has(r.id) || !nm(x.id) || (G[r.id] || []).length >= 4) return; const z = zi(ND, n.z); if (z) gadd(r.id, ['g', z, n.x, n.y, n.lv, n.stars || 0, n.job === 'min' ? 0 : 1, n.id, n.t && n.t.length ? n.t : 0, n.up || 0, (n.folklore && n.folklore.ko) || 0, nm(x.id)]); })));
const bait = id => nm(id);
FI.fish.forEach(f => { if (!want.has(f.id)) return; f.s.slice(0, 3).forEach(s => { const sp = FI.spots[s.s]; if (!sp) return; const z = zi(FI, sp.z); if (!z) return; const b = s.b && s.b[0] && s.b[0][0]; gadd(f.id, ['f', z, sp.x, sp.y, sp.lv || f.lv || 0, sp.ko, b ? bait(b) : '', s.t ? s.t[0] : -1, s.t ? s.t[1] : -1, s.w || s.pw ? 1 : 0, sp.cat > 4 ? 1 : 0]); }); });
{ const mn = {}, ks = MI.k.split('|'); let id = 0; MI.i.forEach((d, i) => { id += d; mn[id] = ks[i]; });
  const of = {}; for (const m in DR) DR[m].forEach(d => { if (want.has(d[0])) (of[m] = of[m] || []).push(d[0]); });
  const hit = {}; for (const zm of MZ) { let d; try { d = J(`mob/z/${zm.id}.json`); } catch (e) { continue; } const m = byId[zm.map]; if (!m) continue; const fld = use(m.t) === 1; (d.m || []).forEach(q => { if (of[q[0]] && !q[5]) of[q[0]].forEach(it => (hit[it] = hit[it] || []).push([fld ? 0 : 1, q[4] || 0, m, q, mn[q[0]]])); }); }
  for (const it in hit) { const fl = hit[it].filter(h => !h[0]), seen = new Set(); fl.sort((a, b) => b[1] - a[1]); for (const [, , m, q, n] of fl) { if (!n || seen.size >= 3 || seen.has(m.k)) continue; seen.add(m.k); gadd(it, ['m', useZ(m.k), q[1], q[2], parseInt(q[3]) || 0, n]); }
    if (!fl.length) hit[it].forEach(([, , m, , n]) => { const k = m.z + '|' + n; if (!n || seen.has(k) || seen.size >= 3) return; seen.add(k); gadd(it, ['d', m.z, `「${n}」`]); }); }
  // 우리 자료에 위치가 없는 것만 공개 자료의 지도 번호 · 좌표
  const BN = sheet('BNpcName'); for (const it of MATS) { if (G[it] && G[it].some(e => e[0] === 'm')) continue; const s = ((EX[it] || {}).sources || []).filter(s => s.type === 10).flatMap(s => s.data); const seen = new Set();
    for (const d of s) { const m = mapOf[d.mapid], n = clean(BN.by[d.id] && BN.by[d.id][BN.c('Singular')]), p = d.position; if (!m || !m.z || !m.id || !n || !p || use(m.t) !== 1 || seen.size >= 3 || seen.has(m.k)) continue; seen.add(m.k); gadd(it, ['m', useZ(m.k), r1(p.x), r1(p.y), +p.level || 0, n]); } } }
{ // 던전 · 토벌전 · 레이드: 우리 드랍 자료 → 없으면 공개 자료의 임무 번호
  const CF = sheet('ContentFinderCondition'), dN = i => clean(CF.by[i] && CF.by[i][CF.c('Name')]), icf = {}; CF.rows.forEach(r => { if (r[CF.c('ContentLinkType')] === '1' && dN(r[0])) icf[r[CF.c('Content')]] = r[0]; });
  const DM = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/drops/map.json'), 'utf8')), D = {};
  for (const d of DM) { const f = path.join(DATA, 'drops', d.id + '.json'); if (!fs.existsSync(f) || !dN(d.cfc)) continue; for (const b of J('drops/' + d.id + '.json').box) for (const i of b.it) if (want.has(i)) { const o = D[i] = D[i] || new Map(), n = dN(d.cfc); if (!o.has(n)) o.set(n, new Set()); o.get(n).add(b.k === 'b' ? `「${b.n}」` : b.k === 'c' ? '길목 상자' : '클리어 보상'); } }
  for (const it of MATS) { const L = D[it] ? [...D[it]].map(([n, w]) => ['d', n, [...w].slice(0, 2).join(' · ')]) : [];
    if (!L.length) ((EX[it] || {}).sources || []).filter(s => s.type === 6).flatMap(s => s.data).forEach(i => { const n = dN(icf[i]); if (n && !L.some(x => x[1] === n)) L.push(['d', n, '']); }); L.slice(0, 4).forEach(e => gadd(it, e)); } }
{ // 그 밖: 정제 · 분해 · 보물지도 · 텃밭 · 집사 · 탐사
  const FT = sheet('Fate'), SX = sheet('SubmarineExploration'), AX = sheet('AirshipExplorationPoint'), RT = sheet('RetainerTask'), RR = sheet('RetainerTaskRandom');
  const voN = v => clean((v.type === 1 ? (SX.by[v.id] || [])[SX.c('Destination')] : (AX.by[v.id] || [])[AX.c('Name')]) || '').replace(/^[A-Z]{1,2}\s+/, '');
  for (const it of MATS) for (const s of (EX[it] || {}).sources || []) {
    const nms = L => [...new Set(L.map(nm).filter(Boolean))].slice(0, 2).join(' · ');
    if (s.type === 4) { const t = nms(s.data); if (t && !(G[it] || []).some(e => e[0] === 'g')) gadd(it, ['o', '정제', t]); }
    if (s.type === 5) { const t = nms(s.data); if (t) gadd(it, ['o', '분해', t]); }
    if (s.type === 13) { const t = nms(s.data); if (t) gadd(it, ['o', /지도/.test(t) ? '보물지도' : '상자', t]); }
    if (s.type === 14) { const t = [...new Set(s.data.map(d => clean((FT.by[d.id] || [])[FT.c('Name')])).filter(Boolean))].slice(0, 2).join(' · '); if (t) gadd(it, ['o', '돌발 임무', t]); }
    if (s.type === 18) { const t = [...new Set(s.data.map(qN).filter(Boolean))]; if (t.length) gadd(it, ['o', '퀘스트', `「${t[0]}」` + (t.length > 1 ? ` 외 ${t.length - 1}개` : '')]); }
    if (s.type === 8 && s.data && nm(s.data.seedItemId)) gadd(it, ['o', '텃밭', nm(s.data.seedItemId)]);
    if (s.type === 9) { const t = [...new Set(s.data.map(voN).filter(Boolean))].slice(0, 2).join(' · '); if (t) gadd(it, ['o', '탐사', t]); }
    if (s.type === 15) { const d = s.data[0], r = d && RT.by[d.id]; if (r) { const rn = r[RT.c('IsRandom')] === 'True' && RR.by[r[RT.c('Task')]]; gadd(it, ['o', '집사', rn ? clean(rn[RR.c('Name')]) : '조달 의뢰']); } }
  }
}
const ORD = { g: 0, f: 1, m: 2, d: 3, o: 4 }, OO = ['정제', '돌발 임무', '퀘스트', '보물지도', '상자', '집사', '텃밭', '분해', '탐사'];
for (const it in G) G[it] = G[it].filter((e, i) => e[0] !== 'o' || i === G[it].findIndex(q => q[0] === 'o' && q[1] === e[1])).sort((a, b) => ORD[a[0]] - ORD[b[0]] || (a[0] === 'g' ? !!a[11] - !!b[11] || !!a[8] - !!b[8] : 0) || (a[0] === 'o' ? OO.indexOf(a[1]) - OO.indexOf(b[1]) : 0)).slice(0, 7);

/* ---------- 쓰기 ---------- */
for (const f of fs.readdirSync(OUT)) if (/^(p|m)-\d+\.json$/.test(f)) fs.unlinkSync(path.join(OUT, f));
const M = {}, st = { 상점: 0, 교환: 0, 구하기: 0, 만들기: 0, 장터만: 0, 모름: 0 }, lost = [], only = [];
for (const it of MATS) {
  const o = { n: nm(it), i: icon(it) }, b = best.get(it), sp = shopP[it] ? pickPlaces(shopP[it], 5) : [], tr = tradeOf(it);
  if (b && b.j < 8) o.r = recOf(b); if (sp.length) { o.p = +I.by[it][I.c('Price{Mid}')]; o.s = sp.map(plc); } if (tr.length) o.x = tr; if (G[it]) o.g = G[it]; if (!onMkt(it)) o.t = 1;
  if (o.s) st.상점++; if (o.x) st.교환++; if (o.g) st.구하기++; if (o.r) st.만들기++; if (!o.s && !o.x && !o.g && !o.r) { if (o.t) { st.모름++; lost.push(o.n); } else { st.장터만++; only.push(o.n); } }
  M[it] = o;
}
const cut = (ids, row, size) => { const S = []; let cur = null, n = 0; for (const id of ids) { const v = JSON.stringify(row(id)); if (!cur || n > size) { cur = []; n = 0; S.push(cur); } cur.push([id, v]); n += Buffer.byteLength(v) + 9; } return S; };
const wr = (f, s) => { fs.writeFileSync(path.join(OUT, f), s); return Buffer.byteLength(s); }; let tot = 0;
const mS = cut(MATS, id => M[id], 24e3), mAt = new Map(); mS.forEach((L, k) => { L.forEach(([id]) => mAt.set(id, k)); tot += wr(`m-${k}.json`, '{' + L.map(([id, v]) => `"${id}":${v}`).join(',') + '}'); });
const shards = p => { const S = new Set(), seen = new Set(), go = r => { for (let k = 0; k < r.i.length; k += 2) { const i = r.i[k]; if (seen.has(i) || !mAt.has(i)) continue; seen.add(i); S.add(mAt.get(i)); if (M[i].r) go(M[i].r); } }; go(best.get(p)); return [...S].sort((a, b) => a - b); };
const pS = cut(PRODS, id => ({ r: recOf(best.get(id)), h: shards(id) }), 24e3); pS.forEach((L, k) => { tot += wr(`p-${k}.json`, '{' + L.map(([id, v]) => `"${id}":${v}`).join(',') + '}'); });
let last = 0; const di = PRODS.map(i => { const d = i - last; last = i; return d; });
const B = BK.map(id => { const x = tradeOf(id), s = shopP[id] ? pickPlaces(shopP[id], 1).map(plc) : []; const o = { n: nm(id), i: icon(id) }; if (s.length) { o.p = +I.by[id][I.c('Price{Mid}')]; o.s = s; } if (x.length) o.x = x; return o; });
const idx = wr('index.json', JSON.stringify({ v: 1, J: JOBS, i: di, n: PRODS.map(nm).join('|'), c: PRODS.map(icon), l: PRODS.map(i => best.get(i).j * 1000 + best.get(i).l), ps: pS.map(L => L[0][0]), ms: mS.map(L => L[0][0]) }));
const bs = wr('base.json', JSON.stringify({ v: 1, Z, C: Object.fromEntries([...CRY].sort((a, b) => a - b).map(i => [i, [nm(i), icon(i)]])), K, B, R: RANK }));
console.log('만들 수 있는 것', PRODS.length, '(레시피', ALL.length + ')', '· 재료', MATS.length, JSON.stringify(st), '· 비전서', B.length, '(파는 곳 모름', B.filter(b => !b.s && !b.x).length + ')', '· 지도', Object.keys(Z).length, '(에테라이트 없음', Object.values(Z).filter(z => !z[3].length && !z[4]).map(z => z[0]).join(' · ') + ')');
console.log('크기: index', idx, '· base', bs, '· p', pS.length, '조각 · m', mS.length, '조각 · 모두', tot + idx + bs);
if (REPORT) console.log('모름:', lost.join(' · '), '\n장터만:', only.join(' · '));
