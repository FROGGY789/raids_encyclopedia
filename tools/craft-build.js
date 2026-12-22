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
if (!cache) { console.error('사용법: node tools/craft-build.js <캐시 폴더> [--offline]'); process.exit(1); }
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

const sz = f => fs.statSync(path.join(OUT, f)).size;
console.log('수첩 레시피', logRecipes.length, '· 직업별', JOBS.map((j, ct) => j[1] + ' ' + logRecipes.filter(x => x.ct === ct).length).join(', '));
console.log('구간', B.length, B[0], '…', B[B.length - 1]);
console.log('아이템', Object.keys(I).length, '· 이름 없음', nNoName, '· 크리스탈', nCry, '· 구매', nBuy, '· 채집', nGat, '· 낚시', nFish, '· 중간 재료(만들기)', Object.keys(S).length, '· 그 외', nOther);
console.log('크기', ['index.json', 'items.json', ...JOBS.map((j, ct) => `r-${ct}.json`)].map(f => f + ' ' + sz(f)).join(' · '));
