// tools/gear-build.js — 장비(BiS) 도우미 데이터 묶기
// 사용: node tools/gear-build.js <CSV 폴더> <BiS 폴더> [획득처.json]
//   <CSV 폴더>/en/<시트>.csv : 영어 게임 데이터 (첫 줄 = 칸 이름) — 수치·구조는 모두 여기서 읽음
//   <CSV 폴더>/ko/<시트>.csv : 한국어 게임 데이터 (1줄 key, 2줄 칸 이름, 3줄 형식) — 이름만 읽음 (아이템 번호로 맞춤)
//     시트: Item ItemLevel BaseParam ClassJob ClassJobCategory Materia ItemFood ItemAction SpecialShop TomestonesItem
//           ENpcBase ENpcResident TopicSelect PreHandler CustomTalk Level Map TerritoryType PlaceName Tribe
//   <BiS 폴더>/manifest.json = { sets:[{ job, file, url, page }] } + 각 file (공개 장비 세트 JSON: sets[].items.<부위>.{id, materia[], relicStats}, food)
//   [획득처.json] = { 아이템 번호: "SavageRaid" | "Tome" | ... } (공개 장비 계산기 자료에서 줄인 것, 없어도 됨)
// 출력: data/gear/items.json · materia.json · food.json · jobs.json · bis.json
//
// 원칙: 게임 데이터에 없는 값은 만들지 않는다. 획득처 분류(src)는 바깥 자료, 교환(x)은 게임 데이터 SpecialShop 에서 읽은 것.
// 내려받은 파일은 데이터로만 읽음 (안의 글은 실행하지 않음).
'use strict';
const fs = require('fs'), path = require('path');
const [DIR, BISDIR, ACQ] = process.argv.slice(2);
if (!DIR || !BISDIR) { console.error('usage: node tools/gear-build.js <CSV 폴더> <BiS 폴더> [획득처.json]'); process.exit(1); }
const OUT = path.join(__dirname, '..', 'data', 'gear');
const MIN_IL = 770;          // 이번 레이드 단계(7.4) 가장 낮은 BiS 후보 = 제작 770
const FOOD_MIN_IL = 740;

/* ---------- CSV ---------- */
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
// 시트를 { 행 번호: {칸 이름: 값} } 으로. 두 형식 모두 받음. cols 를 주면 그 칸만 담음(메모리 절약).
function sheet(lang, name, cols) {
  const p = path.join(DIR, lang, name + '.csv');
  if (!fs.existsSync(p)) throw new Error('없음: ' + p);
  const r = csv(p), old = r[0][0] === 'key', h = old ? r[1] : r[0], start = old ? 3 : 1;
  const idx = []; h.forEach((k, i) => { if (k && k !== '#' && (!cols || cols.includes(k))) idx.push([k, i]); });
  const out = new Map();
  for (const x of r.slice(start)) {
    if (x.length < 2 || !/^\d+$/.test(x[0])) continue;
    const o = {}; for (const [k, i] of idx) o[k] = x[i]; out.set(+x[0], o);
  }
  return out;
}
const N = v => +v || 0;

/* ---------- 게임 데이터 ---------- */
const ITEM_COLS = ['Name', 'LevelItem', 'LevelEquip', 'EquipSlotCategory', 'ClassJobCategory', 'IsPvP', 'CanBeHq', 'MateriaSlotCount',
  'IsAdvancedMeldingPermitted', 'DamagePhys', 'DamageMag', 'Delayms', 'BaseParamModifier', 'Icon', 'ItemUICategory', 'ItemAction', 'IsUntradable'];
for (let j = 0; j < 6; j++) ITEM_COLS.push(`BaseParam[${j}]`, `BaseParamValue[${j}]`, `BaseParamSpecial[${j}]`, `BaseParamValueSpecial[${j}]`);
const it = sheet('en', 'Item', ITEM_COLS);
const kit = sheet('ko', 'Item', ['Name']);
const bp = sheet('en', 'BaseParam'), kbp = sheet('ko', 'BaseParam', ['Name']);
const ilv = sheet('en', 'ItemLevel');
const ilvCols = (() => { const r = csv(path.join(DIR, 'en', 'ItemLevel.csv')); return r[0].slice(1); })(); // 칸 순서 i → BaseParam 번호 i+1
const cj = sheet('en', 'ClassJob'), kcj = sheet('ko', 'ClassJob', ['Name']);
const cjc = sheet('en', 'ClassJobCategory');
const mat = sheet('en', 'Materia');
const ifood = sheet('en', 'ItemFood'), iact = sheet('en', 'ItemAction');
const tribe = sheet('en', 'Tribe'), ktribe = sheet('ko', 'Tribe', ['Masculine', 'Feminine']);
const koName = id => ((kit.get(id) || {}).Name || '').trim();

// BaseParam 번호 → 짧은 키
const PK = { 1: 'str', 2: 'dex', 3: 'vit', 4: 'int', 5: 'mnd', 6: 'pie', 19: 'ten', 22: 'dh', 27: 'crt', 44: 'det', 45: 'sks', 46: 'sps' };
const SUBS = [27, 22, 44, 45, 46, 19, 6];
const SLOT = { 1: 'wp', 13: 'wp', 2: 'oh', 3: 'hd', 4: 'bd', 5: 'hn', 7: 'lg', 8: 'ft', 9: 'ea', 10: 'nk', 11: 'wr', 12: 'rg' };
const SLOTPCT = { 1: 'OneHandWeaponPercent', 2: 'OffHandPercent', 3: 'HeadPercent', 4: 'ChestPercent', 5: 'HandsPercent', 7: 'LegsPercent', 8: 'FeetPercent',
  9: 'EarringPercent', 10: 'NecklacePercent', 11: 'BraceletPercent', 12: 'RingPercent', 13: 'TwoHandWeaponPercent' };

/* ---------- 직업 ---------- */
// 역할·속도 종류·상시 가속은 게임 규칙(직업 특성). 가속 수치 근거: 공개 계산기 상수(출처 목록), 게임 툴팁과 같음.
const JOBS = [
  ['PLD', 't'], ['WAR', 't'], ['DRK', 't'], ['GNB', 't'],
  ['WHM', 'h'], ['SCH', 'h'], ['AST', 'h'], ['SGE', 'h'],
  ['MNK', 'm', 20, '특성'], ['DRG', 'm'], ['NIN', 'm', 15, '특성'], ['SAM', 'm', 13, '버프'], ['RPR', 'm'], ['VPR', 'm', 15, '버프'],
  ['BRD', 'r'], ['MCH', 'r'], ['DNC', 'r'],
  ['BLM', 'c'], ['SMN', 'c'], ['RDM', 'c'], ['PCT', 'c'],
];
const MAINKEY = { t: 'str', m: null, r: 'dex', h: 'mnd', c: 'int' };
const cjByAbbr = {}; for (const [id, r] of cj) if (r.Abbreviation) cjByAbbr[r.Abbreviation] = id;
const jobs = JOBS.map(([a, r, hs, hk]) => {
  const id = cjByAbbr[a], row = cj.get(id);
  // 주능력치 = 게임 데이터 ClassJob.PrimaryStat (1 힘 2 민첩 4 지능 5 정신)
  const ms = PK[N(row.PrimaryStat)];
  const o = { a, id, n: (kcj.get(id) || {}).Name || '', r, ms, sp: (r === 'h' || r === 'c') ? 'sps' : 'sks',
    wd: (r === 'h' || r === 'c') ? 'mag' : 'phys',
    mod: { str: N(row.ModifierStrength), dex: N(row.ModifierDexterity), vit: N(row.ModifierVitality), int: N(row.ModifierIntelligence), mnd: N(row.ModifierMind) },
    tm: (r === 'h' || r === 'c') ? 1.3 : r === 'r' ? 1.2 : 1.0 };
  if (hs) { o.hs = hs; o.hk = hk; }
  if (a === 'PLD') o.oh = 1;
  if (!o.n) throw new Error('직업 한국어 이름 없음 ' + a);
  if (!ms || (MAINKEY[r] && MAINKEY[r] !== ms)) throw new Error('주능력치 이상 ' + a + ' ' + ms);
  return o;
});
const jobAbbrs = jobs.map(j => j.a);

/* ---------- 아이템 고르기 ---------- */
const acq = ACQ && fs.existsSync(ACQ) ? JSON.parse(fs.readFileSync(ACQ, 'utf8')) : {};
const SRC = { SavageRaid: 'sv', Tome: 'tm', AugTome: 'ta', Crafted: 'cr', AugCrafted: 'ca', AllianceRaid: 'al', ExtremeTrial: 'ex', Relic: 'rl', Ultimate: 'ul', Dungeon: 'dg', NormalRaid: 'nr', DeepDungeon: 'dd' };

// BiS 가 쓰는 번호 (범위 밖이라도 담기)
const manifest = JSON.parse(fs.readFileSync(path.join(BISDIR, 'manifest.json'), 'utf8'));
const bisRaw = manifest.sets.map(m => ({ ...m, data: JSON.parse(fs.readFileSync(path.join(BISDIR, m.file), 'utf8')) }));
const bisIds = new Set();
for (const b of bisRaw) for (const s of (b.data.sets || [b.data])) if (s.items) for (const e of Object.values(s.items)) if (e && e.id) bisIds.add(e.id);

const jcCache = new Map();
function jobsOf(cat) {
  if (jcCache.has(cat)) return jcCache.get(cat);
  const r = cjc.get(cat) || {}; const l = jobAbbrs.filter(a => r[a] === 'True'); jcCache.set(cat, l); return l;
}
function capOf(x, pid) {
  const slot = N(x.EquipSlotCategory), lv = N(x.LevelItem);
  const pct = N(bp.get(pid)[SLOTPCT[slot]]), mp = N(bp.get(pid)[`MeldParam[${N(x.BaseParamModifier)}]`]);
  const base = N((ilv.get(lv) || {})[ilvCols[pid - 1]]);
  return Math.round(Math.floor(Math.floor(base * mp / 100) * pct / 100) / 10);
}
const pick = [];
for (const [id, x] of it) {
  const slot = N(x.EquipSlotCategory);
  if (!SLOT[slot] || x.IsPvP === 'True') continue;
  const inTier = x.LevelEquip === '100' && N(x.LevelItem) >= MIN_IL;
  if (!inTier && !bisIds.has(id)) continue;
  if (!jobsOf(N(x.ClassJobCategory)).length) continue;
  pick.push(id);
}

/* ---------- 교환 (게임 데이터 SpecialShop) ---------- */
const SS_COLS = ['Name', 'UseCurrencyType'];
for (let k = 0; k < 60; k++) for (const c of ['Item[0]', 'Item[1]', 'ReceiveCount[0]', 'ReceiveCount[1]', 'ItemCost[0]', 'ItemCost[1]', 'ItemCost[2]', 'CurrencyCost[0]', 'CurrencyCost[1]', 'CurrencyCost[2]']) SS_COLS.push(`Item[${k}].${c}`);
const ss = sheet('en', 'SpecialShop', SS_COLS);
const kss = sheet('ko', 'SpecialShop', ['Name']);
const tomes = sheet('en', 'TomestonesItem');
const tomeItem = {}; for (const [, r] of tomes) if (N(r.Tomestones)) tomeItem[N(r.Tomestones)] = N(r.Item);
const gives = new Map(); // 받는 아이템 → [{shop, cost:[[id,n]], n}]
for (const [sid, s] of ss) {
  const cur = N(s.UseCurrencyType);
  for (let k = 0; k < 60; k++) {
    const rcvs = [N(s[`Item[${k}].Item[0]`]), N(s[`Item[${k}].Item[1]`])].filter(Boolean); if (!rcvs.length) continue;
    const cost = [];
    for (let c = 0; c < 3; c++) {
      let ci = N(s[`Item[${k}].ItemCost[${c}]`]); const cn = N(s[`Item[${k}].CurrencyCost[${c}]`]);
      if (!ci) continue;
      if ((cur === 2 || cur === 4) && ci < 10) ci = tomeItem[ci] || -ci; // 툼스톤: TomestonesItem.Tomestones 번호 → 아이템
      else if (cur === 16 && ci < 10) ci = -ci;                          // 특수 화폐: 번호 매핑 미확인 → 음수로 표시
      cost.push([ci, cn]);
    }
    if (!cost.length) continue;
    rcvs.forEach((rcv, ri) => {   // 한 번에 두 개를 주는 칸(예: 나이트 검 + 방패)도 있음
      if (!gives.has(rcv)) gives.set(rcv, []);
      gives.get(rcv).push({ shop: sid, cost, n: N(s[`Item[${k}].ReceiveCount[${ri}]`]) || 1 });
    });
  }
}
// 교환 NPC 찾기: ENpcBase.ENpcData → (상점 | TopicSelect → 상점/PreHandler | PreHandler → 상점 | CustomTalk → ScriptArg 상점)
const usedShops = new Set();
const topic = sheet('en', 'TopicSelect'), pre = sheet('en', 'PreHandler', ['Target']);
const ctCols = []; for (let i = 0; i < 30; i++) ctCols.push(`Script[${i}].ScriptArg`);
const ctalk = sheet('en', 'CustomTalk', ctCols);
function shopsBehind(v, depth = 0) {
  if (ss.has(v)) return [v];
  if (depth > 2) return [];
  if (topic.has(v)) { const t = topic.get(v), o = []; for (let i = 0; i < 10; i++) o.push(...shopsBehind(N(t[`Shop[${i}]`]), depth + 1)); return o; }
  if (pre.has(v)) return shopsBehind(N(pre.get(v).Target), depth + 1);
  if (ctalk.has(v)) { const t = ctalk.get(v), o = []; for (const c of ctCols) { const a = N(t[c]); if (ss.has(a)) o.push(a); } return o; }
  return [];
}
const npcCols = []; for (let i = 0; i < 32; i++) npcCols.push(`ENpcData[${i}]`);
const enpc = sheet('en', 'ENpcBase', npcCols);
const shopNpc = new Map();
for (const [nid, r] of enpc) for (const c of npcCols) {
  const v = N(r[c]); if (!v) continue;
  for (const s of shopsBehind(v)) { if (!shopNpc.has(s)) shopNpc.set(s, new Set()); shopNpc.get(s).add(nid); }
}
const kres = sheet('ko', 'ENpcResident', ['Singular', 'Title']);
const lvl = sheet('en', 'Level', ['X', 'Z', 'Object', 'Map', 'Territory', 'Type']);
const npcLvl = new Map(); for (const [, r] of lvl) if (r.Type === '8') { const o = N(r.Object); if (!npcLvl.has(o)) npcLvl.set(o, r); }
const maps = sheet('en', 'Map', ['SizeFactor', 'OffsetX', 'OffsetY', 'PlaceName']);
const terr = sheet('en', 'TerritoryType', ['PlaceName']);
const kplace = sheet('ko', 'PlaceName', ['Name']);
const coord = (v, off, sf) => { const c = sf / 100; return Math.round(((41 / c) * (((v + off) * c + 1024) / 2048) + 1) * 10) / 10; };
function npcInfo(nid) {
  const kr = kres.get(nid) || {}; const n = (kr.Singular || '').trim(); if (!n) return null;
  const L = npcLvl.get(nid); const o = { n }; const t = (kr.Title || '').trim(); if (t) o.t = t;
  if (L) {
    const m = maps.get(N(L.Map)), t = terr.get(N(L.Territory));
    const pn = N((m && m.PlaceName) || (t && t.PlaceName)); const z = ((kplace.get(pn) || {}).Name || '').trim();
    if (z) o.z = z;
    if (m && N(m.SizeFactor)) { o.x = coord(+L.X, N(m.OffsetX), N(m.SizeFactor)); o.y = coord(+L.Z, N(m.OffsetY), N(m.SizeFactor)); }
  }
  return o;
}
const shopTbl = [], shopIdx = new Map();
function shopRef(sid) {
  if (shopIdx.has(sid)) return shopIdx.get(sid);
  const npcs = []; const seen = new Set();
  // 위치(Level 시트)가 없는 NPC 도 이름·직함은 담음 — 위치는 지어내지 않음
  for (const nid of (shopNpc.get(sid) || [])) { const o = npcInfo(nid); if (o) { const k = o.n + (o.z || ''); if (!seen.has(k)) { seen.add(k); npcs.push(o); } } }
  npcs.sort((a, b) => (b.z ? 1 : 0) - (a.z ? 1 : 0));
  const o = { id: sid }; const kn = ((kss.get(sid) || {}).Name || '').trim(); if (kn) o.n = kn;
  if (npcs.length) o.np = npcs.slice(0, 3);
  shopIdx.set(sid, shopTbl.length); shopTbl.push(o); return shopIdx.get(sid);
}
// 화폐·재료 표: 이름·아이콘 + 그 재료를 받는 교환.
//  장비(유물 무기 이전 단계 · 보강 전 장비)는 6단계까지 따라가고, 장비가 아닌 재료(강화약·광석·낱장 등)는 한 단계만 (그 재료를 어디서 바꾸는지까지).
const cur = {};
const GIL = 1;
function curRef(id, depth, matDepth) {
  if (id <= 0 || cur[id] || id === GIL) return;
  const x = it.get(id); if (!x) return;
  const o = cur[id] = { n: koName(id) || null, ic: N(x.Icon) };
  const gear = !!SLOT[N(x.EquipSlotCategory)];
  if (gear) { o.s = SLOT[N(x.EquipSlotCategory)]; o.l = N(x.LevelItem); }
  if (gear ? depth < 6 : matDepth < 1) { const xs = exch(id, depth + 1, gear ? matDepth : matDepth + 1); if (xs) o.x = xs; }
}
function exch(id, depth, matDepth = 0) {
  const g = gives.get(id); if (!g) return null;
  const out = [];
  for (const e of g) {
    // 같은 아이템을 자기 자신(예: 등급 바꾸기)으로 받는 순환은 뺌
    if (e.cost.some(c => c[0] === id)) continue;
    for (const [ci] of e.cost) curRef(ci, depth, matDepth);
    const r = [shopRef(e.shop), e.cost]; if (e.n > 1) r.push(e.n); out.push(r);
  }
  return out.length ? out : null;
}

/* ---------- 영식 층: 교환에 쓰는 「낱장: 제N편」 번호 ---------- */
const ROMAN = { I: 1, II: 2, III: 3, IV: 4 };
function savageFloor(xs) {
  if (!xs) return 0;
  for (const [, cost] of xs) for (const [ci] of cost) {
    const en = (it.get(ci) || {}).Name || '';
    const m = en.match(/^AAC Illustrated: .* Edition (I{1,3}|IV)$/); if (m) return ROMAN[m[1]];
  }
  return 0;
}

/* ---------- items.json ---------- */
const items = []; const jc = {}; const noKo = [];
for (const id of pick) {
  const x = it.get(id); const n = koName(id);
  if (!n) { noKo.push(id); continue; }
  const slot = N(x.EquipSlotCategory), hq = x.CanBeHq === 'True';
  const p = {};
  for (let j = 0; j < 6; j++) { const k = PK[N(x[`BaseParam[${j}]`])]; if (k) p[k] = (p[k] || 0) + N(x[`BaseParamValue[${j}]`]); }
  let wdP = N(x.DamagePhys), wdM = N(x.DamageMag);
  if (hq) for (let j = 0; j < 6; j++) {          // 고품질(HQ) 보너스를 더한 값으로 저장 (BiS 는 HQ 기준)
    const sp = N(x[`BaseParamSpecial[${j}]`]), sv = N(x[`BaseParamValueSpecial[${j}]`]);
    if (PK[sp]) p[PK[sp]] = (p[PK[sp]] || 0) + sv; else if (sp === 12) wdP += sv; else if (sp === 13) wdM += sv;
  }
  const cat = N(x.ClassJobCategory); if (!jc[cat]) jc[cat] = jobsOf(cat);
  const caps = {}; for (const pid of SUBS) caps[PK[pid]] = capOf(x, pid);
  const cv = [...new Set(Object.values(caps))];
  const o = { i: id, n, s: SLOT[slot], l: N(x.LevelItem), c: cat, p, ms: N(x.MateriaSlotCount), cp: cv.length === 1 ? cv[0] : caps, ic: N(x.Icon) };
  if (slot === 13) o.h2 = 1;
  if (SLOT[slot] === 'wp') { o.wd = [wdP, wdM]; o.dl = N(x.Delayms); }
  if (hq) o.hq = 1;
  if (x.IsAdvancedMeldingPermitted === 'True') o.ov = 1;
  if (x.IsUntradable !== 'True') o.tr = 1;
  if (acq[id] && SRC[acq[id]]) o.src = SRC[acq[id]];
  // 절 무기: 「광대의 우상」(Totem Gear (Kefka) 교환) 1개로 받는 795 무기. 바깥 자료는 영식으로 분류하지만, 교환 비용(우상 1개)과
  // BiS 원본 이름(Kefka Ultimate / DMU / UMAD)이 절 무기임을 가리킴 → ul 로 고침 (data-notes 「확인 필요」에 적음)
  if ((gives.get(id) || []).some(e => ((ss.get(e.shop) || {}).Name || '') === 'Totem Gear (Kefka)')) o.src = 'ul';
  // 특수 필드(초승달 섬): 「열두 도시 백은화」 교환 · 「팬텀 환영 장비」 강화 · 「초승달 탐사대 장비」 바꾸기 상점에서 나오는 장비 (바깥 자료는 연합 레이드로 분류)
  if ((gives.get(id) || []).some(e => /^(Enlightenment Silver Obol Exchange|Phantom Vision Gear Augmentation|Arcanaut's Gear)/.test((ss.get(e.shop) || {}).Name || ''))) o.src = 'fd';
  // 일반 레이드: 「Heavyweight Hologear Exchange」(헤비급 홀로그램 장비 거래) 상점에서 일반 레이드 증표로 바꾸는 장비
  if (!o.src && (gives.get(id) || []).some(e => /^Heavyweight Hologear Exchange/.test((ss.get(e.shop) || {}).Name || ''))) o.src = 'nr';
  const subs = SUBS.filter(pid => p[PK[pid]]);
  if (o.src === 'rl' && !subs.length) o.rl = 1;   // 보조 능력치를 직접 고르는 유물 무기
  const xs = exch(id, 1); if (xs) o.x = xs;
  const f = savageFloor(xs); if (f) o.f = f;
  items.push(o);
}
items.sort((a, b) => b.l - a.l || a.s.localeCompare(b.s) || a.i - b.i);
const itemById = new Map(items.map(o => [o.i, o]));

/* ---------- materia.json ---------- */
const materia = [];
const matCode = new Map(); // 아이템 번호 → 'crt12'
for (const [, m] of mat) {
  const pid = N(m.BaseParam); if (!SUBS.includes(pid)) continue;
  for (let j = 8; j < 12; j++) {   // IX ~ XII
    const iid = N(m[`Item[${j}]`]); if (!iid) continue;
    const code = PK[pid] + (j + 1);
    matCode.set(iid, code);
    materia.push({ k: code, p: PK[pid], g: j + 1, i: iid, n: koName(iid), v: N(m[`Value[${j}]`]), ic: N((it.get(iid) || {}).Icon) });
  }
}
materia.sort((a, b) => b.g - a.g || SUBS.indexOf(+Object.keys(PK).find(k => PK[k] === a.p)) - SUBS.indexOf(+Object.keys(PK).find(k => PK[k] === b.p)));

/* ---------- food.json ---------- */
const food = [];
for (const [id, x] of it) {
  if (x.ItemUICategory !== '46' || N(x.LevelItem) < FOOD_MIN_IL) continue;
  const a = iact.get(N(x.ItemAction)); if (!a || !['844', '845', '846'].includes(a.Action)) continue;
  const fr = ifood.get(N(a['Data[1]'])); if (!fr) continue;
  const e = [];
  for (let j = 0; j < 3; j++) {
    const k = PK[N(fr[`BaseParam[${j}]`])]; if (!k) continue;
    e.push([k, N(fr[`Value[${j}]`]), N(fr[`Max[${j}]`]), N(fr[`ValueHQ[${j}]`]), N(fr[`MaxHQ[${j}]`])]);
  }
  if (!e.length || !e.some(q => q[0] !== 'vit')) continue;
  const n = koName(id); if (!n) continue;
  const o = { i: id, n, l: N(x.LevelItem), ic: N(x.Icon), e }; if (x.CanBeHq === 'True') o.hq = 1;
  food.push(o);
}
food.sort((a, b) => b.l - a.l || a.i - b.i);
const foodById = new Map(food.map(f => [f.i, f]));

/* ---------- 계산 (scratchpad calc.py 와 같은 식) ---------- */
const C = { MAIN: 440, SUB: 420, DIV: 2780 };
const fl = Math.floor;
const MATV = new Map(materia.map(m => [m.k, m]));
const RS = { crit: 'crt', dhit: 'dh', determination: 'det', skillspeed: 'sks', spellspeed: 'sps', tenacity: 'ten', piety: 'pie' };
function calcSet(job, slots, foodId) {
  const g = {}; let waste = 0;
  for (const k of Object.values(PK)) g[k] = 0;
  for (const [sl, e] of Object.entries(slots)) {
    const o = itemById.get(e.i); if (!o) continue;
    for (const [k, v] of Object.entries(o.p)) g[k] += v;
    if (e.rs) for (const [k, v] of Object.entries(e.rs)) g[k] += v;
    const add = {};
    for (const m of (e.m || [])) { const mm = MATV.get(m); if (mm) add[mm.p] = (add[mm.p] || 0) + mm.v; }
    for (const [k, v] of Object.entries(add)) {
      const cap = typeof o.cp === 'number' ? o.cp : o.cp[k];
      const have = (o.p[k] || 0) + ((e.rs && e.rs[k]) || 0);
      const real = Math.max(0, Math.min(v, cap - have)); waste += v - real; g[k] += real;
    }
  }
  const t = {};
  for (const k of Object.keys(g)) {
    if (job.mod[k] !== undefined) t[k] = fl(C.MAIN * job.mod[k] / 100) + g[k];
    else if (k === 'det' || k === 'pie') t[k] = C.MAIN + g[k]; else t[k] = C.SUB + g[k];
  }
  const f = foodById.get(foodId);
  if (f) for (const [k, , , ph, mh] of f.e) t[k] += Math.min(mh, fl(t[k] * ph / 100));
  const spd = t[job.sp];
  const gcd = (hs) => fl(fl(fl((1000 - fl(130 * (spd - C.SUB) / C.DIV)) * 2500 / 1000) * (100 - (hs || 0)) / 100) / 10) / 100;
  return { t, waste, g25: gcd(0), g: gcd(job.hs) };
}

/* ---------- bis.json ---------- */
const BSLOT = { Weapon: 'wp', OffHand: 'oh', Head: 'hd', Body: 'bd', Hand: 'hn', Legs: 'lg', Feet: 'ft', Ears: 'ea', Neck: 'nk', Wrist: 'wr', RingLeft: 'r1', RingRight: 'r2' };
const SLOTKO = { wp: '무기', oh: '방패', hd: '머리', bd: '몸통', hn: '손', lg: '다리', ft: '발', ea: '귀걸이', nk: '목걸이', wr: '팔찌', rg: '반지' };
const SRCKO = { fd: '특수 필드', sv: '영식', tm: '석판', ta: '보강 석판', cr: '제작', ca: '보강 제작', ex: '극', ul: '절', rl: '유물', al: '연합', dg: '던전', nr: '일반 레이드', dd: '딥던전' };
const STATKO = { crt: '극대화', dh: '직격', det: '의지', pie: '신앙', ten: '불굴', sks: '기술 속도', sps: '마법 속도' };
const WLABEL = { rl: '유물 무기', sv: '영식 무기', ul: '절 무기', tm: '석판 무기', ta: '보강 석판 무기', cr: '제작 무기', ca: '보강 제작 무기', ex: '극 토벌전 무기', al: '연합 레이드 무기' };
const sources = []; const bis = {}; const problems = [];
for (const b of bisRaw) {
  const job = jobs.find(j => j.a === b.job); if (!job) { problems.push('직업 없음 ' + b.job); continue; }
  const srcI = sources.length; sources.push({ job: b.job, url: b.url, page: b.page || undefined, ts: b.data.timestamp ? new Date(b.data.timestamp).toISOString().slice(0, 10) : undefined });
  const sets = b.data.sets || [b.data];
  sets.forEach((s, si) => {
    if (s.isSeparator || !s.items) return;
    const slots = {}; let bad = 0;
    for (const [k, e] of Object.entries(s.items)) {
      if (!e || !e.id || !BSLOT[k]) continue;
      if (!itemById.has(e.id)) { bad++; problems.push(`${b.job} ${b.file}#${si}: 아이템 ${e.id} 없음(한국어 데이터에 없거나 범위 밖)`); continue; }
      const o = { i: e.id };
      const ms = (e.materia || []).map(m => matCode.get(m.id)).filter(Boolean);
      if ((e.materia || []).some(m => m.id > 0 && !matCode.has(m.id))) problems.push(`${b.job} ${b.file}#${si}: 모르는 마테리아`);
      if (ms.length) o.m = ms;
      if (e.relicStats) { const rs = {}; for (const [rk, rv] of Object.entries(e.relicStats)) if (RS[rk] && rv) rs[RS[rk]] = rv; if (Object.keys(rs).length) o.rs = rs; }
      slots[BSLOT[k]] = o;
    }
    if (bad) return;
    const foodId = s.food || b.data.food || 0;
    if (foodId && !foodById.has(foodId)) problems.push(`${b.job} ${b.file}#${si}: 음식 ${foodId} 목록에 없음`);
    const r = calcSet(job, slots, foodId);
    const w = itemById.get((slots.wp || {}).i); const wl = w && WLABEL[w.src];
    const set = { g: r.g, sp: job.sp, w: (w && w.src) || null, it: slots, f: foodId || null, src: srcI, si };
    if (job.hs) set.g25 = r.g25;
    if (r.waste) set.ws = r.waste;
    set.st = { crt: r.t.crt, dh: r.t.dh, det: r.t.det, sks: r.t.sks, sps: r.t.sps, ten: r.t.ten, pie: r.t.pie };
    set._wl = wl;
    set._name = s.name;
    (bis[b.job] = bis[b.job] || []).push(set);
  });
}
// 세트 이름: 「2.50 속도 BiS · 유물 무기」. 같은 이름이 겹치면 뒤에 번호.
for (const [a, list] of Object.entries(bis)) {
  list.sort((x, y) => y.g - x.g || String(x.w).localeCompare(String(y.w)));
  const dedupe = new Map();
  for (const s of list) { const k = s.g + '|' + s.w + '|' + JSON.stringify(s.it); if (dedupe.has(k)) s._dup = 1; else dedupe.set(k, 1); }
  const kept = list.filter(s => !s._dup);
  const cnt = {};
  for (const s of kept) { s.n = `${s.g.toFixed(2)} 속도 BiS` + (s._wl ? ' · ' + s._wl : ''); cnt[s.n] = (cnt[s.n] || 0) + 1; }
  // 겹치는 이름은 다른 점으로 구분: ① 부위 출처가 다른 곳 → 「반지 석판」 ② 장비가 같으면 가장 많이 다른 능력치 → 「신앙 많이」 ③ 그래도 같으면 번호
  const groups = {}; for (const s of kept) if (cnt[s.n] > 1) (groups[s.n] = groups[s.n] || []).push(s);
  for (const [base, gs] of Object.entries(groups)) {
    const lab = s => { const o = {}; for (const [k, e] of Object.entries(s.it)) { const kk = k === 'r1' || k === 'r2' ? 'rg' : k; const src = (itemById.get(e.i) || {}).src || '?'; (o[kk] = o[kk] || []).push(SRCKO[src] || '기타'); } for (const k in o) o[k] = o[k].sort().join('+'); return o; };
    const L = gs.map(lab); const diffSlots = Object.keys(SLOTKO).filter(k => new Set(L.map(l => l[k] || '')).size > 1);
    gs.forEach((s, i) => {
      let suf = diffSlots.slice(0, 2).map(k => `${SLOTKO[k]} ${L[i][k] || '없음'}`).join(', ');
      if (!suf) {
        let best = null, bv = 0;
        for (const k of ['crt', 'dh', 'det', 'pie', 'ten', 'sks', 'sps']) { const mn = Math.min(...gs.map(g => g.st[k])); const d = s.st[k] - mn; if (d > bv) { bv = d; best = k; } }
        if (best) suf = `${STATKO[best]} 많이`;
      }
      s._suf = suf;
    });
    const sc = {}; for (const s of gs) sc[s._suf] = (sc[s._suf] || 0) + 1;
    const seen = {};
    for (const s of gs) { let t = s._suf; if (!t || sc[t] > 1) { seen[t] = (seen[t] || 0) + 1; t = (t ? t + ' ' : '') + seen[t]; } s.n = `${base} (${t})`; delete s._suf; }
  }
  // 원본 이름의 숫자(GCD)와 계산 GCD 비교 → 검사 기록만
  for (const s of kept) {
    const m = String(s._name).match(/([12]\.\d{2})/);
    if (m && Math.abs(+m[1] - s.g) > 0.001 && Math.abs(+m[1] - (s.g25 || 0)) > 0.001) problems.push(`${a}: 원본 이름 ${m[1]} vs 계산 GCD ${s.g}${s.g25 ? '/' + s.g25 : ''} (${s.n})`);
    delete s._wl; delete s._name; delete s._dup;
  }
  bis[a] = kept;
}

/* ---------- 쓰기 ---------- */
fs.mkdirSync(OUT, { recursive: true });
const write = (f, o) => { const s = JSON.stringify(o); fs.writeFileSync(path.join(OUT, f), s); return s.length; };
const ver = new Date().toISOString().slice(0, 10);
const sizes = {
  'items.json': write('items.json', { v: ver, minIl: MIN_IL, jc, it: items, shop: shopTbl, cur }),
  'materia.json': write('materia.json', { v: ver, m: materia }),
  'food.json': write('food.json', { v: ver, f: food }),
  'jobs.json': write('jobs.json', { v: ver, c: { MAIN: C.MAIN, SUB: C.SUB, DIV: C.DIV, apT: 190, ap: 237, pb: 5 }, j: jobs,
    tr: [...tribe].filter(([id]) => id > 0).map(([id, r]) => ({ id, n: ((ktribe.get(id) || {}).Masculine || '').trim(), str: N(r.STR), dex: N(r.DEX), vit: N(r.VIT), int: N(r.INT), mnd: N(r.MND), pie: N(r.PIE) })) }),
  'bis.json': write('bis.json', { v: ver, s: bis, sources }),
};
console.log('아이템', items.length, '(한국어 이름 없어 뺀 것', noKo.length, ')', '교환처', shopTbl.length, '재료', Object.keys(cur).length);
console.log('마테리아', materia.length, '음식', food.length, '직업', jobs.length, '세트', Object.values(bis).reduce((a, l) => a + l.length, 0), '직업(세트 있음)', Object.keys(bis).length);
console.log('크기', sizes);
if (problems.length) { console.log('확인할 것', problems.length); for (const p of problems) console.log(' -', p); }
if (process.env.GEAR_DEBUG) fs.writeFileSync(path.join(process.env.GEAR_DEBUG, 'gear-debug.json'), JSON.stringify({ noKo, problems }, null, 1));
