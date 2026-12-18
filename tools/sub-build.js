// tools/sub-build.js — 잠수함 루트 도우미 데이터 묶기 (sub.js 가 씀)
// 사용: node tools/sub-build.js <CSV 폴더>
//   <CSV 폴더>/ko/ 에 한국어 게임 데이터 시트 CSV: SubmarineMap · SubmarineExploration · SubmarineRank · SubmarinePart · Item · CompanyCraftSequence · CompanyCraftDraft
//   (있으면) <CSV 폴더>/community.json = { unlock: { 지점 행 번호: 먼저 탐사해야 하는 지점 행 번호 } } — 게임 데이터가 아닌 공개 자료라 「확인 필요」로 표시
// 출력: data/sub.json
//
// 확인된 계산식만 f 에 넣음 (항해 시간 · 필요 항속). 커뮤니티 수치(돈벌이 루트 추천 부품 · 해금 관계 · 아이템이 나오는 곳)는 chk:1 → 화면에 「확인 필요」.
// 내려받은 파일은 데이터로만 읽음 (안의 글은 실행하지 않음).
const fs = require('fs'), path = require('path');
const DIR = process.argv[2];
if (!DIR) { console.error('usage: node tools/sub-build.js <CSV 폴더>'); process.exit(1); }

function csv(p) {
  const t = fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''); const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = ''; } else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
// 시트: 1줄 key, 2줄 칸 이름, 3줄 형식, 4줄부터 값 (첫 칸 = 행 번호)
function sheet(name) {
  const p = path.join(DIR, 'ko', name + '.csv');
  if (!fs.existsSync(p)) throw new Error('없음: ' + p);
  const r = csv(p), h = r[0][0] === 'key' ? r[1] : r[0], start = r[0][0] === 'key' ? 3 : 1;
  return r.slice(start).filter(x => x.length > 1 && /^\d+$/.test(x[0])).map(x => { const o = { '#': +x[0] }; h.forEach((k, i) => { if (k && k !== '#') o[k] = x[i]; }); return o; });
}

/* ---------- 해역 · 지점 ---------- */
const maps = sheet('SubmarineMap').filter(m => m.Name).map(m => ({ id: m['#'], ko: m.Name.trim() }));
const ex = sheet('SubmarineExploration');
for (const r of ex.filter(r => r.StartingPoint === 'True')) { const m = maps.find(x => x.id === +r.Map); if (m) m.s = [+r.X, +r.Y, +r.Z]; }
let unlock = {};
const cj = path.join(DIR, 'community.json');
if (fs.existsSync(cj)) { const j = JSON.parse(fs.readFileSync(cj, 'utf8')); if (j && j.unlock && typeof j.unlock === 'object') unlock = j.unlock; }
const pts = ex.filter(r => +r.RankReq > 0).map(r => {
  const o = { id: r['#'], m: +r.Map, c: r.Location.trim(), ko: r.Destination.replace(/^[A-Z]+[\u3000 ]+/, '').trim(), st: +r.Stars, rk: +r.RankReq,
    sm: +r['SurveyDuration<min>'], sd: +r.SurveyDistance, xp: +r.ExpReward, x: +r.X, y: +r.Y, z: +r.Z };
  const u = unlock[r['#']]; if (typeof u === 'number' && u > 0) o.u = u;
  return o;
});

/* ---------- 랭크 ---------- */
// r[i] = 랭크 i+1 : [부품 용량, 다음 랭크까지 경험치, 감시, 회수, 속도, 항속, 유리 보너스]
const ranks = sheet('SubmarineRank').filter(r => r['#'] > 0 && (+r.Capacity > 0 || +r.ExpToNext > 0)).sort((a, b) => a['#'] - b['#'])
  .map(r => [+r.Capacity, +r.ExpToNext, +r.SurveillanceBonus, +r.RetrievalBonus, +r.SpeedBonus, +r.RangeBonus, +r.FavorBonus]);

/* ---------- 부품 · 아이템 · 설계도 ---------- */
const itemRows = csv(path.join(DIR, 'ko', 'Item.csv')), ih = itemRows[1];
const iN = ih.indexOf('Name'), iIc = ih.indexOf('Icon'), iFg = ih.indexOf('FilterGroup'), iAd = ih.indexOf('AdditionalData');
const itemName = {}, itemIcon = {}, partItem = {};
for (const x of itemRows.slice(3)) {
  const id = +x[0]; if (!id) continue;
  itemName[id] = x[iN]; itemIcon[id] = +x[iIc] || 0;
  if (x[iFg] === '36' && +x[iAd] > 0) partItem[+x[iAd]] = id; // 잠수함 부품: AdditionalData = SubmarinePart 행 번호
}
const seq = {}; for (const s of sheet('CompanyCraftSequence')) if (+s.ResultItem > 0) seq[+s.ResultItem] = +s.CompanyCraftDraft;
const draftRows = {}; for (const d of sheet('CompanyCraftDraft')) draftRows[d['#']] = d;
const CLS = [['신 실러캔스', 'C+'], ['신 철갑게', 'U+'], ['신 실드라', 'Y+'], ['신 상어', 'S+'], ['신 고래', 'W+'], ['실러캔스', 'C'], ['철갑게', 'U'], ['실드라', 'Y'], ['상어', 'S'], ['고래', 'W']];
const parts = sheet('SubmarinePart').filter(p => +p.Rank > 0).map(p => {
  const it = partItem[p['#']], ko = (itemName[it] || '').trim();
  const code = (CLS.find(c => ko.startsWith(c[0])) || [])[1];
  if (!it || !ko || !code) throw new Error('부품 이름 못 찾음: ' + p['#']);
  return { id: p['#'], it, ic: itemIcon[it], ko, c: code, sl: +p.Slot, rk: +p.Rank, cost: +p.Components,
    s: [+p.Surveillance, +p.Retrieval, +p.Speed, +p.Range, +p.Favor], rep: +p.RepairMaterials, dr: seq[it] || 0 };
});
const drafts = {};
for (const id of [...new Set(parts.map(p => p.dr).filter(Boolean))]) {
  const d = draftRows[id]; if (!d) continue; const req = [];
  for (let i = 0; i < 3; i++) { const it = +d[`RequiredItem[${i}]`], n = +d[`RequiredItemCount[${i}]`]; if (it > 0 && n > 0) req.push([(itemName[it] || '').trim(), n]); }
  drafts[id] = { ko: d.Name.trim(), req };
}
const ITEM = id => ({ id, ko: (itemName[id] || '').trim(), ic: itemIcon[id] || 0 });

/* ---------- 상점 판매가 (게임 데이터: Item Price{Low}) ---------- */
const iPL = ih.indexOf('Price{Low}');
const salvage = [22500, 22501, 22502, 22503, 22504, 22505, 22506, 22507].map(id => { const x = itemRows.find(r => +r[0] === id); return [id, (x[iN] || '').trim(), +x[iPL], +x[iIc]]; });

/* ---------- 커뮤니티 자료 (확인 필요) ---------- */
// 돈벌이 루트: 익몰해 고정 루트 (지점 글자). 추천 부품 = 함체·함미·함수·함교 순서 · 기준 랭크 = 그 조합을 쓴 예
const money = [
  { k: 'OJ', m: 1, c: 'OJ', h: 24, rec: [[77, ['W+', 'S+', 'U+', 'C+']]], chk: 1 },
  { k: 'MOJ', m: 1, c: 'MOJ', h: 24, rec: [[127, ['W+', 'S+', 'U+', 'C']]], chk: 1 },
  { k: 'MROJ', m: 1, c: 'MROJ', h: 36, rec: [], chk: 1 },
  { k: 'JORZ', m: 1, c: 'JORZ', h: 36, rec: [[101, ['S+', 'S+', 'U+', 'C']], [145, ['W+', 'S+', 'U+', 'C+']]], chk: 1 },
  { k: 'MROJZ', m: 1, c: 'MROJZ', h: 48, rec: [], chk: 1 }
];
// 레벨업 기본 부품 (커뮤니티에서 많이 쓰는 조합 · 확인 필요): [이 랭크부터, 부품 글자 4개]
const lvBuild = [[1, ['S', 'S', 'S', 'S']], [15, ['S', 'S', 'U', 'S']], [25, ['S', 'S', 'U', 'W']], [50, ['W+', 'S+', 'U+', 'C']]];
// 아이템 → 나오는 지점 (해역 번호, 지점 글자) — 드롭표를 직접 확인하지 못해 전부 확인 필요
const items = [
  { ko: '침몰선 장신구 (반지 · 팔찌 · 귀걸이 · 목걸이)', ic: salvage[0][3], at: [[1, 'J'], [1, 'O'], [1, 'R'], [1, 'Z'], [1, 'M']], chk: 1 },
  { ko: '침몰선 고급 귀걸이', ic: salvage[6][3], at: [[1, 'M']], chk: 1 },
  { ko: '순티타늄 광석', at: [[2, 'M'], [2, 'N']], chk: 1 },
  { ko: '삼나무 원목', at: [[2, 'M'], [2, 'N']], chk: 1 }
];
for (const it of items) { if (it.ko.includes('(')) continue; const hit = Object.entries(itemName).find(([, n]) => n.trim() === it.ko); if (!hit) throw new Error('아이템 이름 없음 ' + it.ko); it.id = +hit[0]; it.ic = itemIcon[hit[0]] || it.ic; }
for (const it of items) for (const [m, c] of it.at) if (!pts.find(p => p.m === m && p.c === c)) throw new Error('아이템 지점 없음 ' + m + c);
for (const r of money) for (const c of r.c) if (!pts.find(p => p.m === r.m && p.c === c)) throw new Error('돈벌이 지점 없음 ' + c);

const out = {
  v: 1,
  // 확인된 계산식 (2곳 이상 대조): 항해 초 = fix + Σ구간 floor(거리×tr÷(속도×100)×60) + Σ지점 floor(탐사분×sv÷(속도×100)×60)
  // 필요 항속 = Σ구간 floor(거리×rg) + 도착 지점 탐사 거리 — rg 는 한 곳에서만 확인 → chk
  f: { fix: 43200, tr: 3990, sv: 7000, rg: 0.035, chk: ['rg'] },
  chk: {
    rg: '필요 항속 계산(거리 × 0.035)은 한 곳에서만 확인했어요',
    max: '랭크 145 가 마지막인지 확인 필요 (데이터에는 다음 경험치가 있어요)',
    unlock: '어느 지점에서 어느 지점이 열리는지는 게임 데이터가 아니라 확인 필요',
    money: '돈벌이 루트 · 추천 부품은 많이 쓰이는 조합이에요 (확인 필요)',
    items: '지점별로 나오는 아이템은 확인 필요',
    bonus: '경험치는 보너스 없는 기본값이에요 (보너스 조건 확인 필요)'
  },
  maps, pts, ranks, parts, drafts, salvage, money, lvBuild, items,
  it: { tank: ITEM(10155), repair: ITEM(10373), credit: ITEM(22317) }
};
const dst = path.join(__dirname, '..', 'data', 'sub.json');
fs.writeFileSync(dst, JSON.stringify(out));
console.log('maps', maps.length, 'points', pts.length, 'ranks', ranks.length, 'parts', parts.length, 'drafts', Object.keys(drafts).length, 'bytes', fs.statSync(dst).size);
