#!/usr/bin/env node
/* 제작수첩 도우미 데이터 빌드 — data/craft/*.json 생성 (book-craft.js 가 읽음)
 *
 * 사용법:
 *   node tools/craft-build.js <캐시 폴더> [--offline]
 *
 * - 캐시 폴더에 원본 CSV 를 내려받아 두고(이미 있으면 재사용) 거기서 JSON 을 만듭니다.
 * - 내려받기는 curl (프록시 환경변수를 그대로 따르게). npm 의존성 없음. 내려받은 내용은 데이터로만 읽습니다.
 *
 * 원본: Ra-Workspace/ffxiv-datamining-ko (csv) — 한국 서버 시트만 씁니다 (영문 시트 필요 없음)
 *   Recipe · RecipeLevelTable · RecipeNotebookList · NotebookDivision · Item · GilShopItem
 *   GatheringItem · GatheringItemLevelConvertTable · GatheringPointBase · FishParameter · SpearfishingItem · ClassJob
 *
 * 제작수첩 구간 = RecipeNotebookList 의 행 (제작 종류 × 40 + 구간 번호, 구간 이름은 NotebookDivision 0~39: "1-5" …)
 *   비전서 · 단골 거래 · 우호부족 등 특수 수첩(행 1000+)은 넣지 않습니다.
 *
 * 열 확인 (헤더가 밀린 시트가 있어 값으로 확인함):
 *   Recipe: [2]CraftType [3]RecipeLevelTable [5]결과 아이템 [6]결과 개수 [7..22] 재료(아이템, 개수)×8 · [35]SecretRecipeBook
 *     · 1번 = 청동 주괴(5056) ← 구리 광석(5106)×2 · 주석 광석(5107)×1 · 불 샤드(2)×1, 대장일(1)
 *   RecipeLevelTable: [1]ClassJobLevel [2]Stars
 *   Item: [10]이름 [11]아이콘 [16]ItemUICategory(59 = 크리스탈) [26]Price{Mid} — 불 샤드(2) 아이콘 20001 · 분류 59 로 확인
 *   GilShopItem: 키 "가게.순번" · [1]아이템
 *   GatheringItem: [1]아이템 [2]GatheringItemLevelConvertTable  · GatheringItemLevelConvertTable: [1]레벨 [2]별
 *   GatheringPointBase: [1]GatheringType(0·1 광부, 2·3 원예가, 4·5 작살) [2]레벨 [3..10] GatheringItem 행
 *   FishParameter: [5]아이템 [6]GatheringItemLevelConvertTable · SpearfishingItem: [2]아이템 [3]레벨표
 *   (행 배열의 [0] 은 키, [k] 는 k-1 번 열)
 *
 * 결과:
 *   data/craft/index.json   { v, J:[[직업 id, 이름]×8], B:[구간 이름×20], N:[[직업마다 구간별 레시피 수]] }
 *   data/craft/items.json   { v, I:{아이템: [이름, 아이콘, 가격(살 수 있으면, 아니면 0), 채집(16 광부 · 17 원예가 · 0), 채집 레벨, 채집 별, 낚시 레벨(+1000 = 작살), 크리스탈 1]},
 *                             S:{만들 수 있는 재료: [직업 0~7, 레벨, 별, 개수, 재료, 개수, …]} }
 *   data/craft/r-<0..7>.json { v, R:[[레시피, 구간, 결과 아이템, 레벨, 별, 개수, 재료, 개수, …]] }
 *   data/craft/where.json   지도 길안내용 채집 위치 (아래 buildWhere 설명 · --where 로 이것만 다시 만듦)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const UA = 'Mozilla/5.0';
const KO = 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv';
const SHEETS = ['Recipe', 'RecipeLevelTable', 'RecipeNotebookList', 'NotebookDivision', 'Item', 'GilShopItem', 'GatheringItem',
  'GatheringItemLevelConvertTable', 'GatheringPointBase', 'FishParameter', 'SpearfishingItem', 'ClassJob'];
const OUT = path.join(__dirname, '..', 'data', 'craft');

const argv = process.argv.slice(2);
const cache = argv.find(a => !a.startsWith('--'));
const offline = argv.includes('--offline');

/* ---------- where.json: 재료를 어디서 모으는지 (지도 길안내용) ----------
 * 채집 도우미 데이터(data/gather/log.json · nodes.json · fish.json)와 items.json 에서 제작수첩 재료만 골라 작게 만듭니다.
 *   node tools/craft-build.js --where     ← CSV 없이 이것만 다시 만듦 (전체 빌드 끝에도 같이 만듦)
 * 결과: { v, Z:{지역: [이름, 지도 id, 배율, [[에테라이트, x, y]…]]},
 *         W:{아이템: [종류(n 일반 · h 숨은 품목 · u 미지 · l 전설 · e 환상), [[지역, x, y, 레벨, 채집터 id]…]]},   ← 최대 4곳, 레벨 낮은 순(log.json 순서)
 *         T:{채집터 id: [[출현 ET 시…], 유지 ET 분]},   ← 시간제(u·l·e) 채집터만 (nodes.json 그대로)
 *         F:{아이템: [[지역, x, y, 레벨, 낚시터 이름, 미끼 이름, ET 시작, ET 끝, 날씨 조건 1]…]} }   ← 최대 3곳
 */
function buildWhere() {
  const G = path.join(__dirname, '..', 'data', 'gather');
  const rj = f => JSON.parse(fs.readFileSync(f, 'utf8'));
  const CI = rj(path.join(OUT, 'items.json')).I, LG = rj(path.join(G, 'log.json')), ND = rj(path.join(G, 'nodes.json')), FI = rj(path.join(G, 'fish.json'));
  const want = id => { const r = CI[id]; return r && !r[7] && (r[3] || r[6]); }; // 크리스탈은 뺌 (어디서나 나와서)
  const Z = {}, W = {}, T = {}, F = {};
  const zone = zid => {
    if (Z[zid]) return;
    const z = LG.zones[zid] || ND.zones[zid] || FI.zones[zid]; if (!z) return;
    const ae = (z.ae || (ND.zones[zid] || {}).ae || (FI.zones[zid] || {}).ae || []).map(a => [a.ko, a.x, a.y]);
    Z[zid] = [z.ko, z.map, z.sf || 100, ae];
  };
  const TN = new Map(ND.nodes.map(n => [n.id, n]));
  let nW = 0, nT = 0, nF = 0;
  LG.items.forEach(x => {
    const id = x[1]; if (!want(id)) return;
    const w = W[id] || (W[id] = [x[6], []]);
    x[9].forEach(nid => {
      const n = LG.nodes[nid]; if (!n || w[1].length >= 4 || w[1].some(p => p[4] === +nid)) return;
      zone(n[0]); w[1].push([n[0], n[1], n[2], n[3], +nid]);
      const t = TN.get(+nid); if (t && t.t && t.t.length) T[nid] = [t.t.slice(), t.up];
    });
  });
  const bait = id => (FI.items[id] || [])[0] || ((FI.fish.find(f => f.id === id) || {}).ko) || '';
  FI.fish.forEach(f => {
    if (!want(f.id)) return;
    const L = [];
    f.s.slice(0, 3).forEach(s => { const sp = FI.spots[s.s]; if (!sp) return; zone(sp.z); const b = s.b && s.b[0] && s.b[0][0]; L.push([sp.z, sp.x, sp.y, sp.lv || 0, sp.ko, b ? bait(b) : '', s.t ? s.t[0] : -1, s.t ? s.t[1] : -1, s.w ? 1 : 0]); });
    if (L.length) F[f.id] = L;
  });
  Object.values(W).forEach(w => { if (w[1].length) nW++; }); nT = Object.keys(T).length; nF = Object.keys(F).length;
  for (const k of Object.keys(W)) if (!W[k][1].length) delete W[k];
  fs.writeFileSync(path.join(OUT, 'where.json'), JSON.stringify({ v: 1, Z, W, T, F }));
  console.log('where.json 채집', nW, '· 시간제 채집터', nT, '· 낚시', nF, '· 지역', Object.keys(Z).length, '· 크기', fs.statSync(path.join(OUT, 'where.json')).size);
}
if (argv.includes('--where')) { buildWhere(); process.exit(0); }

if (!cache) { console.error('사용법: node tools/craft-build.js <캐시 폴더> [--offline] · 길안내 데이터만: node tools/craft-build.js --where'); process.exit(1); }
fs.mkdirSync(cache, { recursive: true });

function get(sheet) {
  const f = path.join(cache, sheet + '.csv');
  if (!fs.existsSync(f) || fs.statSync(f).size < 100) {
    if (offline) throw new Error('없음: ' + f);
    execFileSync('curl', ['-sSfL', '-A', UA, '-o', f, `${KO}/${sheet}.csv`], { stdio: 'inherit' });
  }
  return parse(fs.readFileSync(f, 'utf8')).slice(3); // key · 이름 · 형식 줄 건너뜀
}
function parse(t) {
  if (t.charCodeAt(0) === 0xfeff) t = t.slice(1);
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
    if (c === '"' && f === '') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
const byKey = rows => { const m = new Map(); rows.forEach(r => m.set(r[0], r)); return m; };

// ---------- 읽기 ----------
const RC = byKey(get('Recipe'));
const RL = byKey(get('RecipeLevelTable'));
const NL = byKey(get('RecipeNotebookList'));
const ND = byKey(get('NotebookDivision'));
const IT = byKey(get('Item'));
const CJ = byKey(get('ClassJob'));

// 열 확인 — 알려진 행으로 (어긋나면 멈춤)
function must(ok, msg) { if (!ok) { console.error('열 확인 실패: ' + msg); process.exit(2); } }
const r1 = RC.get('1');
must(r1 && r1[2] === '1' && r1[5] === '5056' && r1[7] === '5106' && r1[8] === '2' && r1[19] === '2', 'Recipe 1 (청동 주괴)');
must(IT.get('2')[10] === '불 샤드' && IT.get('2')[11] === '20001' && IT.get('2')[16] === '59', 'Item 2 (불 샤드)');
must(IT.get('5056')[10] === '청동 주괴', 'Item 5056');
must(RL.get('1')[1] === '1', 'RecipeLevelTable 1');

const JOBS = [8, 9, 10, 11, 12, 13, 14, 15].map((id, ct) => [id, CJ.get(String(id))[1], ct]);
must(JOBS[0][1] === '목수' && JOBS[7][1] === '요리사', 'ClassJob 8~15');

// 구간 이름 (NotebookDivision 0~19 = 1-5 … 96-100) — 레시피가 있는 구간까지만
const BANDS = [];
for (let d = 0; d < 40; d++) { const r = ND.get(String(d)); if (!r) break; BANDS.push(r[1]); }

// ---------- 수첩 레시피 ----------
const inLog = new Map(); // 레시피 → [제작 종류, 구간]
for (let ct = 0; ct < 8; ct++) for (let d = 0; d < 40; d++) {
  const r = NL.get(String(ct * 40 + d)); if (!r) continue;
  const n = +r[1];
  for (let k = 0; k < n; k++) { const id = +r[2 + k]; if (id > 0) inLog.set(id, [ct, d]); }
}
function recipeRow(r) {
  const lt = RL.get(r[3]) || [];
  const ings = [];
  for (let k = 0; k < 8; k++) { const it = +r[7 + k * 2], n = +r[8 + k * 2]; if (it > 0 && n > 0) ings.push(it, n); }
  return { id: +r[0], ct: +r[2], item: +r[5], amt: +r[6] || 1, lvl: +lt[1] || 0, st: +lt[2] || 0, sec: +r[35] > 0, ings };
}
const ALL = [];
for (const r of RC.values()) { if (+r[5] > 0 && +r[2] >= 0 && +r[2] < 8) ALL.push(recipeRow(r)); }

// ---------- 재료 출처 ----------
const shop = new Set();
for (const r of get('GilShopItem')) { const it = +r[1]; if (it > 0) shop.add(it); }
const GLV = byKey(get('GatheringItemLevelConvertTable'));
const giRows = byKey(get('GatheringItem'));
const giType = new Map(); // GatheringItem 행 → 16 광부 / 17 원예가 / 0 작살
for (const r of get('GatheringPointBase')) {
  const t = +r[1], job = t <= 1 ? 16 : t <= 3 ? 17 : 0;
  for (let k = 3; k <= 10; k++) { const g = r[k]; if (+g > 0 && !giType.has(g)) giType.set(g, job); else if (+g > 0 && giType.get(g) === 0 && job) giType.set(g, job); }
}
const gather = new Map(); // 아이템 → [직업, 레벨, 별]
for (const [k, r] of giRows) {
  const it = +r[1]; if (!(it > 0)) continue;
  const lv = GLV.get(r[2]) || [], job = giType.has(k) ? giType.get(k) : -1;
  if (job === 0) continue; // 작살로만 나오는 행은 아래 작살 표에서
  const v = [job < 0 ? 0 : job, +lv[1] || 0, +lv[2] || 0];
  const o = gather.get(it);
  if (!o || (o[0] === 0 && v[0]) || (v[0] && (v[1] < o[1]))) gather.set(it, v);
}
const fish = new Map(); // 아이템 → 레벨 (작살 = +1000)
for (const r of get('FishParameter')) { const it = +r[5]; if (it > 0 && !fish.has(it)) fish.set(it, +(GLV.get(r[6]) || [])[1] || 0); }
for (const r of get('SpearfishingItem')) { const it = +r[2]; if (it > 0 && !fish.has(it)) fish.set(it, 1000 + (+(GLV.get(r[3]) || [])[1] || 0)); }

// ---------- 레시피 고르기 (중간 재료 = 아무 제작 직업이나 만들 수 있는 것) ----------
// 같은 아이템을 만드는 레시피가 여럿이면: 수첩에 있는 것 > 비전서 아닌 것 > 낮은 레벨 > 낮은 번호
const best = new Map();
const score = x => [inLog.has(x.id) ? 0 : 1, x.sec ? 1 : 0, x.lvl, x.st, x.id];
const less = (a, b) => { const p = score(a), q = score(b); for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) return p[i] < q[i]; return false; };
for (const x of ALL) { const o = best.get(x.item); if (!o || less(x, o)) best.set(x.item, x); }

const logRecipes = ALL.filter(x => inLog.has(x.id) && inLog.get(x.id)[0] === x.ct);
// 쓰는 아이템 모으기 (수첩 레시피 결과 + 재료, 재료를 만드는 레시피 재료까지 따라감)
const used = new Set(), seen = new Set(), S = {};
const stack = [];
logRecipes.forEach(x => { used.add(x.item); for (let k = 0; k < x.ings.length; k += 2) stack.push(x.ings[k]); });
while (stack.length) {
  const it = stack.pop(); if (seen.has(it)) continue;
  seen.add(it); used.add(it);
  const b = best.get(it);
  if (b && !isCrystal(it)) {
    S[it] = [b.ct, b.lvl, b.st, b.amt, ...b.ings];
    for (let k = 0; k < b.ings.length; k += 2) stack.push(b.ings[k]);
  }
}
function isCrystal(it) { const r = IT.get(String(it)); return !!r && r[16] === '59'; }

// ---------- 쓰기 ----------
fs.mkdirSync(OUT, { recursive: true });
const I = {};
let nBuy = 0, nGat = 0, nFish = 0, nCry = 0, nOther = 0, nNoName = 0;
for (const it of [...used].sort((a, b) => a - b)) {
  const r = IT.get(String(it)); if (!r || !r[10]) { nNoName++; continue; }
  const cry = r[16] === '59' ? 1 : 0;
  const price = shop.has(it) ? (+r[26] || 0) : 0;
  const g = gather.get(it) || [0, 0, 0];
  const gOk = gather.has(it);
  const f = fish.has(it) ? fish.get(it) : 0;
  // 채집은 있지만 직업을 못 찾은 행은 직업 0 + 레벨만
  const row = [r[10], +r[11] || 0, price, gOk ? (g[0] || 1) : 0, gOk ? g[1] : 0, gOk ? g[2] : 0, f || (fish.has(it) ? 1 : 0), cry];
  while (row.length > 2 && !row[row.length - 1]) row.pop();
  I[it] = row;
  if (cry) nCry++; else if (price) nBuy++; else if (gOk) nGat++; else if (fish.has(it)) nFish++; else if (!S[it]) nOther++;
}
const V = 1;
const N = JOBS.map(() => BANDS.map(() => 0));
for (let ct = 0; ct < 8; ct++) {
  const L = logRecipes.filter(x => x.ct === ct).map(x => [x.id, inLog.get(x.id)[1], x.item, x.lvl, x.st, x.amt, ...x.ings]);
  L.sort((a, b) => a[1] - b[1] || a[3] - b[3] || a[4] - b[4] || a[0] - b[0]);
  L.forEach(x => { N[ct][x[1]]++; });
  fs.writeFileSync(path.join(OUT, `r-${ct}.json`), JSON.stringify({ v: V, R: L }));
}
// 레시피가 하나라도 있는 구간까지만
let lastBand = 0; N.forEach(a => a.forEach((n, d) => { if (n && d > lastBand) lastBand = d; }));
const B = BANDS.slice(0, lastBand + 1).map(s => s.replace('-', '~'));
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ v: V, J: JOBS.map(j => [j[0], j[1]]), B, N: N.map(a => a.slice(0, lastBand + 1)) }));
fs.writeFileSync(path.join(OUT, 'items.json'), JSON.stringify({ v: V, I, S }));
buildWhere();

const sz = f => fs.statSync(path.join(OUT, f)).size;
console.log('수첩 레시피', logRecipes.length, '· 직업별', JOBS.map((j, ct) => j[1] + ' ' + logRecipes.filter(x => x.ct === ct).length).join(', '));
console.log('구간', B.length, B[0], '…', B[B.length - 1]);
console.log('아이템', Object.keys(I).length, '· 이름 없음', nNoName, '· 크리스탈', nCry, '· 구매', nBuy, '· 채집', nGat, '· 낚시', nFish, '· 중간 재료(만들기)', Object.keys(S).length, '· 그 외', nOther);
console.log('크기', ['index.json', 'items.json', ...JOBS.map((j, ct) => `r-${ct}.json`)].map(f => f + ' ' + sz(f)).join(' · '));
