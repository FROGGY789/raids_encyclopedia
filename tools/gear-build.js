// tools/gear-build.js — 장비(BiS) 도우미 데이터 묶기
// 사용: node tools/gear-build.js <CSV 폴더> <BiS 폴더> [획득처.json]
//   <CSV 폴더>/en/<시트>.csv : 영어 게임 데이터 (첫 줄 = 칸 이름) — 수치·구조는 모두 여기서 읽음
//   <CSV 폴더>/ko/<시트>.csv : 한국어 게임 데이터 (1줄 key, 2줄 칸 이름, 3줄 형식) — 이름만 읽음 (아이템 번호로 맞춤)
//     시트: Item ItemLevel BaseParam ClassJob ClassJobCategory Materia ItemFood ItemAction SpecialShop TomestonesItem
//           ENpcBase ENpcResident TopicSelect PreHandler CustomTalk Level Map TerritoryType PlaceName Tribe
//     (+ ContentFinderCondition : 절 · 파생 던전 · 초승달 섬의 한국어 이름과 동기화 레벨 · 아이템 레벨)
//   <BiS 폴더>/manifest.json = { sets:[{ job, file, kind, ult?, var?, skip?, ts?, url, page }] } + 각 file (공개 장비 세트 JSON: level, ilvlSync, sets[].items.<부위>.{id, materia[], relicStats}, food)
//     kind: bis(지금 BiS) · prog(진행용) · w1(1주차) · ult(절, ult=ucob|uwu|tea|dsr|top|fru|dmu) · var(파생 던전, var=amr+aai|ass) · oc(초승달 섬 — 그 안 보너스 능력치 미계산이라 지금은 뺌)
//   [획득처.json] = { 아이템 번호: "SavageRaid" | "Tome" | ... } (공개 장비 계산기 자료에서 줄인 것, 없어도 됨)
// 출력: data/gear/items.json · materia.json · food.json · jobs.json · bis.json  (GEAR_OUT 으로 다른 폴더에 쓸 수 있음)
//
// 절 세트의 가상 아이템(원본 customItems 「동기화 장비 (극대+의지)」)은 같은 부위 · 보조 능력치 · 동기화 뒤 값이 똑같은 실제 장비로 바꾸고 set.ax 에 칸을 적음 (화면: 「같은 능력치면 아무 장비」)
// 원칙: 게임 데이터에 없는 값은 만들지 않는다. 획득처 분류(src)는 바깥 자료, 교환(x)은 게임 데이터 SpecialShop 에서 읽은 것.
// 내려받은 파일은 데이터로만 읽음 (안의 글은 실행하지 않음).
'use strict';
const fs = require('fs'), path = require('path');
const [DIR, BISDIR, ACQ] = process.argv.slice(2);
if (!DIR || !BISDIR) { console.error('usage: node tools/gear-build.js <CSV 폴더> <BiS 폴더> [획득처.json]'); process.exit(1); }
const OUT = process.env.GEAR_OUT || path.join(__dirname, '..', 'data', 'gear');
const CORE = require(path.join(__dirname, '..', 'gear.js')); // 화면과 같은 계산식 (레벨 · 동기화 포함)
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
  'IsAdvancedMeldingPermitted', 'DamagePhys', 'DamageMag', 'Delayms', 'BaseParamModifier', 'Icon', 'ItemUICategory', 'ItemAction', 'IsUntradable', 'IsUnique'];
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
  // 몽크 상시 가속: 레벨 76 특성 전까지 15% (공개 계산 결과의 GCD 와 같음) · 레벨 70 동기화 절(알테마 · 바하무트) 세트에 씀
  if (a === 'MNK') o.hl = { 70: 15 };
  if (a === 'PLD') o.oh = 1;
  if (!o.n) throw new Error('직업 한국어 이름 없음 ' + a);
  if (!ms || (MAINKEY[r] && MAINKEY[r] !== ms)) throw new Error('주능력치 이상 ' + a + ' ' + ms);
  return o;
});
const jobAbbrs = jobs.map(j => j.a);

/* ---------- 아이템 고르기 ---------- */
const acq = ACQ && fs.existsSync(ACQ) ? JSON.parse(fs.readFileSync(ACQ, 'utf8')) : {};
const SRC = { SavageRaid: 'sv', Tome: 'tm', AugTome: 'ta', Crafted: 'cr', AugCrafted: 'ca', AllianceRaid: 'al', ExtremeTrial: 'ex', Relic: 'rl', Ultimate: 'ul', Dungeon: 'dg', NormalRaid: 'nr', DeepDungeon: 'dd', Criterion: 'vd', FieldOperation: 'fd' };

// BiS 가 쓰는 번호 (범위 밖이라도 담기)
const manifest = JSON.parse(fs.readFileSync(path.join(BISDIR, 'manifest.json'), 'utf8'));
const bisRaw = manifest.sets.map(m => ({ ...m, data: JSON.parse(fs.readFileSync(path.join(BISDIR, m.file), 'utf8')) }));
const bisIds = new Set(), bisFood = new Set();
for (const b of bisRaw) for (const s of (b.data.sets || [b.data])) { if (s.items) for (const e of Object.values(s.items)) if (e && e.id) bisIds.add(e.id); if (s.food) bisFood.add(s.food); }
if (bisRaw.some(b => b.data.food)) for (const b of bisRaw) if (b.data.food) bisFood.add(b.data.food);

const jcCache = new Map();
function jobsOf(cat) {
  if (jcCache.has(cat)) return jcCache.get(cat);
  const r = cjc.get(cat) || {}; const l = jobAbbrs.filter(a => r[a] === 'True'); jcCache.set(cat, l); return l;
}
function capOf(x, pid) { return capAt(N(x.EquipSlotCategory), N(x.BaseParamModifier), pid, N(x.LevelItem)); }
// 칸 번호 · BaseParamModifier · 능력치 · 아이템 레벨 → 상한 (공개 계산기와 같은 식 · 방패는 「두손 − 한손」 규칙)
function capAt(slot, bm, pid, lv) {
  const b = bp.get(pid); if (!b) return 0;
  const one = (sl) => {
    const pct = N(b[SLOTPCT[sl]]), mp = b[`MeldParam[${bm}]`] != null && b[`MeldParam[${bm}]`] !== '' ? N(b[`MeldParam[${bm}]`]) : 100;
    const base = N((ilv.get(lv) || {})[ilvCols[pid - 1]]);
    return Math.round(Math.floor(Math.floor(base * mp / 100) * pct / 100) / 10);
  };
  if (slot === 2 && N(b.OneHandWeaponPercent) + N(b.OffHandPercent) === N(b.TwoHandWeaponPercent) && N(b.OffHandPercent)) return one(13) - one(1);
  return one(slot);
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
// 절 세트의 가상 아이템(「동기화 장비 (극대+의지)」)을 실제 장비로 바꿀 후보: 같은 부위 · 같은 보조 능력치 둘 · 그 직업이 낄 수 있는 레벨 100 장비
//   이번 단계 장비만으로는 반지 두 칸(유일 반지)이나 일부 조합이 모자라서, 이전 단계 레벨 100 장비도 몇 개 담음 (높은 것부터 4개)
const CSLOT = { Weapon2H: 13, Weapon1H: 1, OffHand: 2, Head: 3, Body: 4, Hand: 5, Legs: 7, Feet: 8, Ears: 9, Neck: 10, Wrist: 11, Ring: 12 };
const CSUB = { crit: 27, dhit: 22, determination: 44, skillspeed: 45, spellspeed: 46, tenacity: 19, piety: 6 };
{
  const have = new Set(pick), want = new Map();
  for (const b of bisRaw) for (const c of (b.data.customItems || [])) {
    const subs = Object.entries(c.stats || {}).filter(([k, v]) => CSUB[k] && v).map(([k]) => CSUB[k]).sort((a, z) => a - z).join(',');
    if (subs && CSLOT[c.slot]) want.set(b.job + '|' + CSLOT[c.slot] + '|' + subs + '|' + (CSLOT[c.slot] === 13 || CSLOT[c.slot] === 1 ? Math.round((c.stats.weaponDelay || 0) * 1000) : 0), 1);
  }
  const cand = new Map();
  for (const [id, x] of it) {
    const slot = N(x.EquipSlotCategory); if (x.IsPvP === 'True' || x.LevelEquip !== '100' || N(x.LevelItem) < 690) continue;
    if (!Object.values(CSLOT).includes(slot)) continue;
    const subs = []; for (let j = 0; j < 6; j++) { const p = N(x[`BaseParam[${j}]`]); if (SUBS.includes(p) && N(x[`BaseParamValue[${j}]`])) subs.push(p); }
    if (subs.length !== 2) continue;
    const sk = subs.sort((a, z) => a - z).join(','), dl = slot === 13 || slot === 1 ? N(x.Delayms) : 0;
    for (const a of jobsOf(N(x.ClassJobCategory))) { const k = a + '|' + slot + '|' + sk + '|' + dl; if (want.has(k)) { if (!cand.has(k)) cand.set(k, []); cand.get(k).push([id, N(x.LevelItem)]); } }
  }
  for (const [, l] of cand) { l.sort((a, z) => z[1] - a[1] || a[0] - z[0]); for (const [id] of l.slice(0, 4)) if (!have.has(id)) { have.add(id); pick.push(id); } }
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
  if (N(x.LevelEquip) !== 100) o.e = N(x.LevelEquip);          // 장착 레벨 (100 이 아닐 때만 · 절 동기화 계산용)
  if (N(x.BaseParamModifier)) o.bm = N(x.BaseParamModifier);   // 상한 계산 줄 번호 (0 이 아닐 때만)
  if (SLOT[slot] === 'wp') { o.wd = [wdP, wdM]; o.dl = N(x.Delayms); }
  if (hq) o.hq = 1;
  if (x.IsAdvancedMeldingPermitted === 'True') o.ov = 1;
  if (x.IsUntradable !== 'True') o.tr = 1;
  if (x.IsUnique === 'True') o.u = 1; // 같은 것을 하나만 낄 수 있음 (반지 두 칸에 같은 것 금지)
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
  for (let j = 0; j < 12; j++) {   // I ~ XII (옛 절 세트는 VI · VIII · X 도 씀 — 화면 고르기는 레벨에 맞는 등급만)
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
  if (x.ItemUICategory !== '46' || (N(x.LevelItem) < FOOD_MIN_IL && !bisFood.has(id))) continue;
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

/* ---------- 레벨 상수 · 동기화 상한 ---------- */
// 레벨별 계산 상수 (공개 계산식 문서 · 공개 계산기 상수 · 레벨 100 은 지금까지 쓰던 값)
const LEVELS = { 70: { MAIN: 292, SUB: 364, DIV: 900, apT: 105, ap: 125 }, 80: { MAIN: 340, SUB: 380, DIV: 1300, apT: 115, ap: 165 },
  90: { MAIN: 390, SUB: 400, DIV: 1900, apT: 156, ap: 195 }, 100: { MAIN: 440, SUB: 420, DIV: 2780, apT: 190, ap: 237 } };
const C = LEVELS[100];
const MAX_IL = Math.max(...items.filter(o => !o.e).map(o => o.l)); // 지금 가장 높은 아이템 레벨 (이 이상 동기화는 뜻이 없음)
const SLOTNUM = { oh: 2, hd: 3, bd: 4, hn: 5, lg: 7, ft: 8, ea: 9, nk: 10, wr: 11, rg: 12 };
const slotNum = o => o.s === 'wp' ? (o.h2 ? 13 : 1) : SLOTNUM[o.s];
const syncIls = new Set();
for (const b of bisRaw) { const sy = N(b.data.ilvlSync); if (sy && sy < MAX_IL) syncIls.add(sy); }
const combos = new Set(items.map(o => slotNum(o) + ':' + (o.bm || 0)));
const sc = {};
for (const il of [...syncIls].sort((a, b) => a - b)) {
  const t = sc[il] = {};
  for (const c of combos) {
    const [sl, bm] = c.split(':').map(Number), o = {};
    for (const pid of [1, 2, 3, 4, 5, ...SUBS]) { const v = capAt(sl, bm, pid, il); if (v) o[PK[pid]] = v; }
    const wp = capAt(sl, bm, 12, il), wm = capAt(sl, bm, 13, il); if (wp) o.wdP = wp; if (wm) o.wdM = wm;
    t[c] = o;
  }
}

/* ---------- 콘텐츠 이름 (게임 데이터 ContentFinderCondition 한국어) ---------- */
const kcfc = sheet('ko', 'ContentFinderCondition', ['Name', 'ClassJobLevel{Sync}', 'ItemLevel{Sync}']);
const cfcRow = id => { const r = kcfc.get(id); return r ? { n: (r.Name || '').trim(), lv: N(r['ClassJobLevel{Sync}']), sy: N(r['ItemLevel{Sync}']) } : null; };
const ULT = { dmu: 1094, fru: 1006, top: 908, dsr: 788, tea: 694, uwu: 539, ucob: 280 }; // 새 절부터
const VAR = { 'amr+aai': [946, 979], ass: [878] };
const gInfo = { ult: [], var: [] }; // 초승달 섬(특수 필드) 세트는 그 안에서만 붙는 보너스 능력치를 아직 계산하지 못해 싣지 않음
for (const [k, id] of Object.entries(ULT)) { const r = cfcRow(id); if (!r || !r.n) throw new Error('절 이름 없음 ' + k); gInfo.ult.push({ k, n: r.n, lv: r.lv, sy: r.sy && r.sy < MAX_IL ? r.sy : 0 }); }
for (const [k, ids] of Object.entries(VAR)) { const rs = ids.map(cfcRow); if (rs.some(r => !r || !r.n)) throw new Error('파생 던전 이름 없음 ' + k); gInfo.var.push({ k, n: rs.map(r => r.n.replace(/^[^:]*:\s*/, '')).join(' · '), lv: rs[0].lv, sy: rs[0].sy }); }

/* ---------- 계산: 화면과 같은 CORE (gear.js) ---------- */
const ver = new Date().toISOString().slice(0, 10);
const LVOUT = {}; for (const l of [70, 80, 90]) LVOUT[l] = LEVELS[l];
const itemsOut = { v: ver, minIl: MIN_IL, maxIl: MAX_IL, jc, it: items, sc, shop: shopTbl, cur };
const jobsOut = { v: ver, c: { MAIN: C.MAIN, SUB: C.SUB, DIV: C.DIV, apT: C.apT, ap: C.ap, pb: 5, lv: LVOUT }, j: jobs,
  tr: [...tribe].filter(([id]) => id > 0).map(([id, r]) => ({ id, n: ((ktribe.get(id) || {}).Masculine || '').trim(), str: N(r.STR), dex: N(r.DEX), vit: N(r.VIT), int: N(r.INT), mnd: N(r.MND), pie: N(r.PIE) })) };
const K = CORE.mk({ items: itemsOut, materia: { m: materia }, food: { f: food }, jobs: jobsOut });

/* ---------- bis.json ---------- */
const RS = { crit: 'crt', dhit: 'dh', determination: 'det', skillspeed: 'sks', spellspeed: 'sps', tenacity: 'ten', piety: 'pie' };
const BSLOT = { Weapon: 'wp', OffHand: 'oh', Head: 'hd', Body: 'bd', Hand: 'hn', Legs: 'lg', Feet: 'ft', Ears: 'ea', Neck: 'nk', Wrist: 'wr', RingLeft: 'r1', RingRight: 'r2' };
const SLOTKO = { wp: '무기', oh: '방패', hd: '머리', bd: '몸통', hn: '손', lg: '다리', ft: '발', ea: '귀걸이', nk: '목걸이', wr: '팔찌', rg: '반지' };
const SRCKO = { fd: '특수 필드', sv: '영식', tm: '석판', ta: '보강 석판', cr: '제작', ca: '보강 제작', ex: '극', ul: '절', rl: '유물', al: '연합', dg: '던전', nr: '일반 레이드', dd: '딥던전', vd: '파생 던전' };
const STATKO = { crt: '극대화', dh: '직격', det: '의지', pie: '신앙', ten: '불굴', sks: '기술 속도', sps: '마법 속도' };
const WLABEL = { rl: '유물 무기', sv: '영식 무기', ul: '절 무기', tm: '석판 무기', ta: '보강 석판 무기', cr: '제작 무기', ca: '보강 제작 무기', ex: '극 토벌전 무기', al: '연합 레이드 무기', fd: '특수 필드 무기', vd: '파생 던전 무기', dg: '던전 무기' };
const sources = []; const bis = {}; const problems = [];
const setStats = (job, set) => {
  const r = K.calc(job, set, {});
  set.g = r.gcd; if (job.hs) set.g25 = r.gcd25; else delete set.g25;
  if (r.waste) set.ws = r.waste; else delete set.ws;
  set.st = { crt: r.raw.crt, dh: r.raw.dh, det: r.raw.det, sks: r.raw.sks, sps: r.raw.sps, ten: r.raw.ten, pie: r.raw.pie };
  return r;
};
// 가상 아이템 → 실제 장비 (위 설명). 고르는 순서: 이번 단계 → 석판 → 제작 → 보강 석판 → 보강 제작 → 영식 → 그 밖 · 같은 곳이면 낮은 아이템 레벨
const CK = { strength: 'str', dexterity: 'dex', vitality: 'vit', intelligence: 'int', mind: 'mnd', crit: 'crt', dhit: 'dh', determination: 'det', skillspeed: 'sks', spellspeed: 'sps', tenacity: 'ten', piety: 'pie' };
const AXORD = { tm: 0, cr: 1, ta: 2, ca: 3, sv: 4 };
function realFor(job, c, sl, lv, sy, used) {
  const want = sl === 'r1' || sl === 'r2' ? 'rg' : sl;
  const cp = {}; for (const [k, v] of Object.entries(c.stats || {})) if (CK[k] && v) cp[CK[k]] = v;
  const subs = Object.keys(cp).filter(k => CORE.SUBK.includes(k)).sort().join(',');
  if (!subs) return null;
  const cx = { lv, sy };
  const L = items.filter(x => x.s === want && !x.e && !used[x.i] && (jc[x.c] || []).includes(job.a) && !x.rl &&
    Object.keys(x.p).filter(k => CORE.SUBK.includes(k) && x.p[k]).sort().join(',') === subs &&
    (want !== 'wp' || (Math.abs(x.dl / 1000 - (c.stats.weaponDelay || 0)) < 0.005 && !!x.h2 === (c.slot === 'Weapon2H'))));
  L.sort((a, b) => (b.l >= MIN_IL) - (a.l >= MIN_IL) || (AXORD[a.src] ?? 9) - (AXORD[b.src] ?? 9) || a.l - b.l || a.i - b.i); // 이번 단계 장비 먼저
  for (const x of L) {
    const real = K.slotStats(x, {}, cx), fake = K.slotStats(Object.assign({}, x, { p: cp, wd: x.wd ? [c.stats.wdPhys || 0, c.stats.wdMag || 0] : null }), {}, cx);
    if (!real.sync || !fake.sync) continue;
    const ks = new Set([...Object.keys(real.base), ...Object.keys(fake.base)]);
    let ok = true; for (const k of ks) if ((real.base[k] || 0) !== (fake.base[k] || 0)) { ok = false; break; }
    if (ok && x.wd && (real.wd[0] !== fake.wd[0] || real.wd[1] !== fake.wd[1])) ok = false;
    if (ok) return x;
  }
  return null;
}
for (const b of bisRaw) {
  const job = jobs.find(j => j.a === b.job); if (!job) { problems.push('직업 없음 ' + b.job); continue; }
  const kind = b.kind || 'bis';
  let lv = N(b.data.level) || 100, sy = N(b.data.ilvlSync); if (sy >= MAX_IL) sy = 0;
  // 절 · 파생 던전 · 초승달 섬: 동기화는 게임 데이터(콘텐츠 동기화 레벨 · 아이템 레벨)를 씀 — 원본 값이 다르면 기록
  if (kind === 'oc') { problems.push(`${b.job} ${b.file}: 초승달 섬 보너스 능력치 미계산 → 뺌`); continue; }
  const gi = kind === 'ult' ? gInfo.ult.find(x => x.k === b.ult) : kind === 'var' ? gInfo.var.find(x => x.k === b.var) : null;
  if ((kind === 'ult' || kind === 'var') && !gi) { problems.push(`${b.file}: 모르는 콘텐츠 ${b.ult || b.var}`); continue; }
  if (gi) { if (gi.lv !== lv || (gi.sy || 0) !== sy) problems.push(`${b.job} ${b.file}: 원본 동기화 Lv${lv}/${sy} → 게임 데이터 Lv${gi.lv}/${gi.sy || 0} 로 계산`); lv = gi.lv; sy = gi.sy || 0; }
  if (!LEVELS[lv]) { problems.push(`${b.job} ${b.file}: 레벨 ${lv} 상수 없음 → 뺌`); continue; }
  const tsv = b.ts || b.data.timestamp;
  const srcI = sources.length; sources.push({ job: b.job, k: kind, ts: tsv ? new Date(tsv).toISOString().slice(0, 10) : undefined });
  const stem = b.file.replace(/\.json$/, '').replace(/^x-/, '').replace('_ultimate_', '_u_').replace(/^[a-z]{3}_/, '');
  const sets = b.data.sets || [b.data];
  sets.forEach((s, si) => {
    if (s.isSeparator || !s.items) return;
    if (b.skip && b.skip.includes(String(s.name || '').trim())) return;
    const slots = {}; let bad = 0; const ax = [];
    // 원본의 가상 아이템(「동기화 장비 (극대+의지)」처럼 게임에 없는 번호): 동기화 콘텐츠에서 「이 보조 능력치 둘을 가진 지금 장비면 아무거나」라는 뜻.
    //   → 같은 부위 · 같은 보조 능력치 둘 · (무기는 같은 공격 간격) 을 가진 실제 레벨 100 장비로 바꾸고, 동기화 뒤 능력치가 원본 값과 같은지 CORE 로 확인.
    //   같지 않으면 세트를 통째로 뺌 (지어낸 장비를 싣지 않음). 바꾼 칸은 set.ax 에 적어 화면에서 「같은 능력치면 아무 장비」로 알림.
    const virt = Object.entries(s.items).filter(([, e]) => e && e.id >= 1e10);
    if (virt.length) {
      if (!sy || kind !== 'ult') { problems.push(`${b.job} ${b.file}#${si}: 동기화 없는 세트의 가상 아이템 → 뺌`); return; }
      const cust = new Map((b.data.customItems || []).map(c => [c.fakeId, c]));
      const used = {};
      let fail = '';
      for (const [k, e] of virt) {
        const c = cust.get(e.id), sl = BSLOT[k]; if (!c || !sl) { fail = '가상 아이템 정보 없음'; break; }
        const r = realFor(job, c, sl, lv, sy, used); if (!r) { fail = `${c.name} 에 맞는 실제 장비 없음`; break; }
        slots[sl] = { i: r.i }; ax.push(sl); if (r.u) used[r.i] = 1;
      }
      if (fail) { problems.push(`${b.job} ${b.file}#${si}: ${fail} → 뺌`); return; }
    }
    for (const [k, e] of Object.entries(s.items)) {
      if (!e || !e.id || !BSLOT[k] || e.id >= 1e10) continue;
      if (!itemById.has(e.id)) { bad++; problems.push(`${b.job} ${b.file}#${si}: 아이템 ${e.id} 없음(한국어 데이터에 없거나 범위 밖)`); continue; }
      const o = { i: e.id };
      const ms = (e.materia || []).map(m => matCode.get(m.id)).filter(Boolean);
      if ((e.materia || []).some(m => m.id > 0 && !matCode.has(m.id))) problems.push(`${b.job} ${b.file}#${si}: 모르는 마테리아`);
      if (ms.length) o.m = ms;
      if (e.relicStats) { const rs = {}; for (const [rk, rv] of Object.entries(e.relicStats)) if (RS[rk] && rv) rs[RS[rk]] = rv; if (Object.keys(rs).length) o.rs = rs; }
      slots[BSLOT[k]] = o;
    }
    if (bad) return;
    if (!slots.wp) { problems.push(`${b.job} ${b.file}#${si}: 무기 없음 → 뺌`); return; }
    const foodId = s.food || b.data.food || 0;
    if (foodId && !foodById.has(foodId)) problems.push(`${b.job} ${b.file}#${si}: 음식 ${foodId} 목록에 없음`);
    const w = itemById.get((slots.wp || {}).i);
    const set = { id: stem + '.' + si, g: 0, sp: job.sp, w: (w && w.src) || null, it: slots, f: (foodId && foodById.has(foodId)) ? foodId : null, src: srcI, si };
    if (kind !== 'bis') set.k = kind;
    if (b.ult) set.u = b.ult; if (b.var) set.u = b.var;
    if (lv !== 100) set.lv = lv; if (sy) set.sy = sy;
    if (ax.length) set.ax = ax;
    setStats(job, set);
    set._wl = w && WLABEL[w.src];
    set._name = s.name;
    (bis[b.job] = bis[b.job] || []).push(set);
  });
}

/* ---------- 무기만 바꾼 세트 (계산으로 만든 세트) ----------
   원본에 아직 유물 무기 · 절 무기 세트가 없는 직업: 영식 무기 BiS 의 방어구 · 마테리아는 그대로 두고 무기만 바꿈.
   유물 무기의 고르는 능력치는 다른 직업 원본이 쓰는 몫(큰 몫 2 · 작은 몫 1)을 그대로 쓰고, 같은 GCD 를 지키는 조합 중 기대값이 가장 큰 것을 고름.
   절 무기의 마테리아 칸도 같은 방식으로 고름. 원본이 생기면 자동으로 만들지 않음. */
const relicShare = (() => { const c = {}; for (const l of Object.values(bis)) for (const s of l) { const e = s.it.wp, x = e && itemById.get(e.i); if (x && x.rl && x.h2 && e.rs && x.l === MAX_IL) { const v = Object.values(e.rs).sort((a, b) => b - a).join(','); c[v] = (c[v] || 0) + 1; } } const best = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return best ? best[0].split(',').map(Number) : null; })();
const COLS = j => ['crt', 'dh', 'det', j.sp].concat(j.r === 'h' ? ['pie'] : j.r === 't' ? ['ten'] : []);
const combosOf = (arr, n) => { const out = []; const f = (st, i) => { if (st.length === n) { out.push(st.slice()); return; } for (let k = i; k < arr.length; k++) { st.push(arr[k]); f(st, k); st.pop(); } }; f([], 0); return out; };
let made = 0;
for (const job of jobs) {
  const list = bis[job.a]; if (!list) continue;
  const base = list.filter(s => !s.k && s.w === 'sv');
  for (const kindW of ['rl', 'ul']) {
    if (list.some(s => !s.k && s.w === kindW)) continue;
    const wx = items.find(o => o.s === 'wp' && o.src === kindW && o.l === MAX_IL && (jc[o.c] || []).includes(job.a) && !o.e);
    if (!wx || (kindW === 'rl' && !relicShare)) { if (base.length) problems.push(`${job.a}: ${kindW} 무기 세트 없음, 바꿀 무기도 못 찾음`); continue; }
    for (const s0 of base) {
      let best = null;
      const tryOne = (wpE) => { const set = JSON.parse(JSON.stringify({ it: s0.it, f: s0.f })); set.it.wp = wpE; const r = K.calc(job, set, {}); const same = Math.abs(r.gcd - s0.g) < 1e-9; const key = [same ? 0 : 1, same ? 0 : Math.abs(r.gcd - s0.g), -r.score]; if (!best || key[0] < best.key[0] || (key[0] === best.key[0] && (key[1] < best.key[1] - 1e-9 || (Math.abs(key[1] - best.key[1]) < 1e-9 && key[2] < best.key[2])))) best = { key, wpE }; };
      const cs = COLS(job);
      if (kindW === 'rl') {
        const [big, , small] = relicShare;
        for (let a = 0; a < cs.length; a++) for (let b = a + 1; b < cs.length; b++) for (const c of cs) { if (c === cs[a] || c === cs[b]) continue; tryOne({ i: wx.i, rs: { [cs[a]]: big, [cs[b]]: big, [c]: small } }); }
      } else {
        const codes = cs.map(k => k + '12').filter(c => K.M[c]);
        for (const m of combosOf(codes, wx.ms || 0)) tryOne({ i: wx.i, m });
      }
      if (!best) continue;
      const set = JSON.parse(JSON.stringify(s0)); set.it.wp = best.wpE; set.w = kindW; set.cx = 1; set.id = s0.id + '.' + kindW;
      set._wl = WLABEL[kindW]; set._name = s0._name; // 원본 이름의 꼬리표(영식 반지 등)는 그대로 물려받음
      setStats(job, set);
      list.push(set); made++;
    }
  }
}

/* ---------- 같은 방어구를 쓰는 직업의 절 세트에서 무기만 바꾼 세트 (계산으로 만든 세트) ----------
   동기화 절에서 이 직업 원본 세트가 없을 때: 같은 역할 · 같은 주능력치이고 방어구 · 장신구를 그대로 낄 수 있는 직업(같은 장비 분류)의
   원본 절 세트를 가져와 방어구 · 장신구 · 마테리아 · 음식은 그대로 두고, 무기만 이 직업 무기로 바꿈.
   무기: 동기화로 깎이는 무기(마테리아 효과 없음) 또는 동기화 레벨 이하 무기(원본 무기와 같은 등급 마테리아를 무기 칸 수만큼, 계산으로 고름).
   원본 세트 GCD 와 같은(없으면 가장 가까운) GCD 중 기대값이 가장 큰 무기 · GCD 마다 하나씩 최대 4세트. 방패가 필요한 직업 · 방패 든 원본은 하지 않음.
   동기화 없는 절은 BiS 묶음을 그대로 쓰면 되므로 만들지 않음 (화면 안내). 원본이 생기면 자동으로 만들지 않음. */
let lent = 0; const lentMiss = [];
const jobKo = Object.fromEntries(jobs.map(j => [j.a, j.n]));
for (const gi of gInfo.ult) {
  if (!gi.sy) continue;
  for (const job of jobs) {
    const list = bis[job.a] = bis[job.a] || [];
    if (list.some(s => s.k === 'ult' && s.u === gi.k) || job.oh) continue;
    const cx = { lv: gi.lv, sy: gi.sy };
    // 같은 값이면 앞의 것: 이번 단계 → 석판 → 제작 → 보강 석판 → 보강 제작 → 영식 → 그 밖 · 같은 곳이면 낮은 아이템 레벨 (가상 아이템 바꾸기와 같은 순서)
    const wps = items.filter(x => x.s === 'wp' && x.h2 && !x.rl && (jc[x.c] || []).includes(job.a))
      .sort((a, b) => (b.l >= MIN_IL) - (a.l >= MIN_IL) || (AXORD[a.src] ?? 9) - (AXORD[b.src] ?? 9) || a.l - b.l || a.i - b.i);
    const out = [];
    for (const [da, dl] of Object.entries(bis)) {
      const dj = jobs.find(j => j.a === da);
      if (da === job.a || !dj || dj.r !== job.r || dj.ms !== job.ms) continue;
      for (const s0 of dl) {
        if (s0.k !== 'ult' || s0.u !== gi.k || s0.cx || s0.it.oh) continue;
        if (!Object.entries(s0.it).every(([sl, e]) => sl === 'wp' || ((jc[(itemById.get(e.i) || {}).c] || []).includes(job.a)))) continue;
        const grade = ((s0.it.wp.m || [])[0] || '').replace(/^\D+/, '');
        const tries = [];
        for (const x of wps) {
          if (K.isSynced(x, cx)) { tries.push({ i: x.i }); continue; }
          if (!grade || !x.ms) { tries.push({ i: x.i }); continue; }
          const codes = COLS(job).map(k => k + grade).filter(c => K.M[c]);
          for (const m of combosOf(codes, x.ms)) tries.push({ i: x.i, m });
        }
        const rs = [];
        for (const wpE of tries) {
          const set = JSON.parse(JSON.stringify({ it: s0.it, f: s0.f, lv: s0.lv, sy: s0.sy }));
          set.it.wp = wpE; const r = K.calc(job, set, {});
          rs.push({ wpE, g: r.gcd, sc: r.score });
        }
        if (!rs.length) continue;
        const dg = Math.min(...rs.map(r => Math.abs(r.g - s0.g)));
        const pick1 = rs.filter(r => Math.abs(Math.abs(r.g - s0.g) - dg) < 1e-9).sort((a, b) => b.sc - a.sc)[0]; // 정렬은 안정 정렬 → 같은 값이면 위 순서
        const set = JSON.parse(JSON.stringify(s0)); set.it.wp = pick1.wpE;
        const wx = itemById.get(pick1.wpE.i);
        set.id = 'l.' + da.toLowerCase() + '.' + s0.id; set.sp = job.sp; set.w = wx.src || null; set.cx = 2; set.dj = da;
        // 깎이는 무기는 같은 보조 능력치면 어느 것이든 값이 같음 → 「동기화 장비」 칸으로 표시
        const ax = (set.ax || []).filter(k => k !== 'wp'); if (K.isSynced(wx, cx)) ax.unshift('wp');
        if (ax.length) set.ax = ax; else delete set.ax;
        set._wl = WLABEL[wx.src]; set._name = '';
        const r = setStats(job, set);
        out.push({ set, sc: r.score, key: JSON.stringify(set.it) + '|' + set.f });
      }
    }
    if (!out.length) { lentMiss.push(`${job.a} ${gi.k}`); continue; }
    const seen = new Set(), byG = new Map();
    for (const o of out.sort((a, b) => b.sc - a.sc)) { if (seen.has(o.key)) continue; seen.add(o.key); if (!byG.has(o.set.g)) byG.set(o.set.g, o); }
    const keep = [...byG.values()].sort((a, b) => b.sc - a.sc).slice(0, 4);
    for (const o of keep) { list.push(o.set); lent++; }
  }
}
if (lentMiss.length) problems.push('같은 장비 직업에도 원본이 없어 못 만든 절 세트: ' + lentMiss.join(', '));

/* ---------- 세트 이름 · 묶음 · 순서 ----------
   묶음: 지금 BiS → 진행용(제작 장비가 많은 BiS 원본 세트 포함) → 1주차 → 절(새 절부터) → 파생 던전 → 초승달 섬
   이름: 「2.50 속도 BiS · 유물 무기」 · 「2.50 진행용」 · 절 · 파생 던전 · 초승달 섬은 「2.50 속도 · 절 무기」(묶음 이름이 콘텐츠 이름)
   원본 이름의 뜻 있는 꼬리말은 한국어 꼬리표로 옮겨 붙임 (없으면 자동 차이 라벨) */
const KW = [
  [/sync[^|]*friendly/i, '동기화 대비'], [/melded speed/i, '속도 마테리아'], [/compatible melds/i, '다른 직업과 공유'], [/caster friendly/i, '다른 마법 직업과 공유'],
  [/economy/i, '저렴한 제작'], [/budget/i, '저렴한 제작'], [/pentameld|\bpenta\b/i, '금단 제작'],
  [/(\d+)\s*weeks?\s*(?:of\s*)?tomes/i, m => `석판 ${m[1]}주차`], [/\bweek\s*(\d+)\b|\bw(\d)\b/i, m => `${m[1] || m[2]}주차`], [/(?:^|\D)(\d{3,4})\s*tomes/i, m => `석판 ${m[1]}개`], [/(?:^|\s)0\s*tomes|zero tome/i, '석판 없이'],
  [/late starters?/i, '늦게 시작'], [/release reference/i, '출시 기준'], [/starter/i, '시작 장비'], [/fresh 100/i, '막 100 레벨'], [/baseline/i, '기본 장비'], [/pre-?savage/i, '영식 전'],
  [/high piety/i, '신앙 많이'], [/mid piety/i, '신앙 중간'], [/min piety/i, '신앙 적게'], [/high crit/i, '극대 많이'], [/high sps/i, '속도 많이'],
  [/double tome ring/i, '석판 반지 두 개'], [/tome ring/i, '석판 반지'], [/savage ring/i, '영식 반지'], [/tome earring/i, '석판 귀걸이'],
  [/no tome weapon/i, '석판 무기 없이'], [/(?<!no )tome weapon/i, '석판 무기'], [/\bex weapon|\+\s*ex\b/i, '극 무기'], [/n\.?\s*raid/i, '일반 레이드 장비'],
  [/no oc(?:cult)? (?:gear|jewelry)|no oc\b/i, '초승달 섬 장비 없이'], [/oc gloves only/i, '초승달 섬 손만'], [/max relic/i, '유물 끝까지'], [/no relic/i, '유물 없이'],
  [/forced 2\.50/i, 'GCD 2.50 고정'], [/tomes wasted/i, '석판 남김'],
];
const kwOf = name => { const out = []; const nm = String(name || ''); for (const [re, t] of KW) { const m = nm.match(re); if (m) { const v = typeof t === 'function' ? t(m) : t; if (!out.includes(v)) out.push(v); } } return out; };
const WRANK = { sv: 0, rl: 1, ul: 2 };
const KRANK = { bis: 0, prog: 1, w1: 2, ult: 3, var: 4, oc: 5 };
const UORD = Object.keys(ULT), VORD = Object.keys(VAR);
const subRank = s => s.k === 'ult' ? UORD.indexOf(s.u) : s.k === 'var' ? VORD.indexOf(s.u) : 0;
for (const [a, list] of Object.entries(bis)) {
  for (const s of list) {
    const arm = Object.entries(s.it).filter(([k]) => k !== 'wp' && k !== 'oh');
    const crN = arm.filter(([, e]) => /^(cr|ca)$/.test((itemById.get(e.i) || {}).src || '')).length;
    if (!s.k && arm.length && crN * 2 >= arm.length) { s.k = 'prog'; s._cr = 1; }
    const kw = kwOf(s._name); if (s.cx === 2) kw.unshift(`${jobKo[s.dj] || s.dj} 세트 · 무기 바꿈`); else if (s.cx) kw.unshift('무기만 바꿈 · 계산');
    if (s.ax && s.ax.length >= 9) kw.unshift('동기화 장비'); // 거의 모든 칸이 「같은 능력치면 아무 장비」인 세트
    s._kw = kw.join(' · ');
  }
  list.sort((x, y) => KRANK[x.k || 'bis'] - KRANK[y.k || 'bis'] || subRank(x) - subRank(y) || (WRANK[x.w] ?? 3) - (WRANK[y.w] ?? 3) || y.g - x.g || String(x.w).localeCompare(String(y.w)) || (x.cx || 0) - (y.cx || 0) || x.src - y.src || x.si - y.si);
  const dedupe = new Map();
  for (const s of list) { const k = (s.k || '') + '|' + (s.u || '') + '|' + s.g + '|' + s.w + '|' + JSON.stringify(s.it) + '|' + s.f; if (dedupe.has(k)) s._dup = 1; else dedupe.set(k, 1); }
  const kept = list.filter(s => !s._dup);
  const isProg = s => s.k === 'prog' || s.k === 'w1';
  // 진행용은 이름을 짧게(카드에서 잘리지 않게): 무기 종류는 괄호 꼬리말 앞으로
  for (const s of kept) if (isProg(s) && s._wl) s._kw = s._wl + (s._kw ? ' · ' + s._kw : '');
  const baseOf = s => isProg(s) ? `${s.g.toFixed(2)} 진행용${s._cr ? ' · 제작 장비' : ''}` : !s.k ? `${s.g.toFixed(2)} 속도 BiS` + (s._wl ? ' · ' + s._wl : '') : `${s.g.toFixed(2)} 속도` + (s._wl ? ' · ' + s._wl : '');
  const groups = {}; for (const s of kept) (groups[(s.k || 'bis') + ':' + (s.u || '')] = groups[(s.k || 'bis') + ':' + (s.u || '')] || []).push(s);
  for (const G of Object.values(groups)) {
    const cnt = {};
    for (const s of G) { s.n = baseOf(s) + (s._kw ? ` (${s._kw})` : ''); cnt[s.n] = (cnt[s.n] || 0) + 1; }
    // 겹치는 이름은 다른 점으로 구분: ① 부위 출처가 다른 곳 → 「반지 석판」 ② 장비가 같으면 가장 많이 다른 능력치 → 「신앙 많이」 ③ 그래도 같으면 번호
    const dup = {}; for (const s of G) if (cnt[s.n] > 1) (dup[s.n] = dup[s.n] || []).push(s);
    for (const gs of Object.values(dup)) {
      const base = baseOf(gs[0]), kw = gs[0]._kw;
      const lab = s => { const o = {}; for (const [k, e] of Object.entries(s.it)) { const kk = k === 'r1' || k === 'r2' ? 'rg' : k; const src = (itemById.get(e.i) || {}).src || '?'; (o[kk] = o[kk] || []).push(s.ax && s.ax.includes(k) ? '동기화' : (SRCKO[src] || '기타')); } /* 가상 아이템을 바꾼 칸은 출처가 뜻이 없어 「동기화」 */ for (const k in o) o[k] = o[k].sort().join('+'); return o; };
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
      const sc2 = {}; for (const s of gs) sc2[s._suf] = (sc2[s._suf] || 0) + 1;
      const seen = {};
      for (const s of gs) { let t = s._suf; if (!t || sc2[t] > 1) { seen[t] = (seen[t] || 0) + 1; t = (t ? t + ' ' : '') + seen[t]; } s.n = `${base} (${kw ? kw + ', ' : ''}${t})`; delete s._suf; }
    }
  }
  // 원본 이름의 숫자(GCD)와 계산 GCD 비교 → 검사 기록만
  for (const s of kept) {
    const m = String(s._name || '').match(/(?:^|[^\d.])([12]\.\d{2})(?!\d)/);
    if (m && !s.cx && Math.abs(+m[1] - s.g) > 0.001 && Math.abs(+m[1] - (s.g25 || 0)) > 0.001) problems.push(`${a}: 원본 이름 ${m[1]} vs 계산 GCD ${s.g}${s.g25 ? '/' + s.g25 : ''} (${s.n})`);
    delete s._wl; delete s._name; delete s._dup; delete s._kw; delete s._cr;
  }
  bis[a] = kept;
}

/* ---------- 쓰기 ---------- */
fs.mkdirSync(OUT, { recursive: true });
const write = (f, o) => { const s = JSON.stringify(o); fs.writeFileSync(path.join(OUT, f), s); return s.length; };
const dts = sources.map(x => x.ts).filter(Boolean).sort();
const sizes = {
  'items.json': write('items.json', itemsOut),
  'materia.json': write('materia.json', { v: ver, m: materia }),
  'food.json': write('food.json', { v: ver, f: food }),
  'jobs.json': write('jobs.json', jobsOut),
  // 출처 주소 · 사이트 이름은 공개 파일에 싣지 않음 (원본 날짜 · 묶음만) · dt = 가장 최근 원본 날짜 (화면의 「자료 기준일」)
  'bis.json': write('bis.json', { v: ver, dt: dts[dts.length - 1] || ver, g: gInfo, s: bis, src: sources.map(x => ({ job: x.job, k: x.k, ts: x.ts })) }),
};
console.log('아이템', items.length, '(한국어 이름 없어 뺀 것', noKo.length, ')', '교환처', shopTbl.length, '재료', Object.keys(cur).length);
console.log('동기화 표', Object.keys(sc).join(','), '계산으로 만든 세트', made, '같은 장비 직업 절 세트', lent);
console.log('마테리아', materia.length, '음식', food.length, '직업', jobs.length, '세트', Object.values(bis).reduce((a, l) => a + l.length, 0), '직업(세트 있음)', Object.keys(bis).length);
console.log('크기', sizes);
if (problems.length) { console.log('확인할 것', problems.length); for (const p of problems) console.log(' -', p); }
if (process.env.GEAR_DEBUG) fs.writeFileSync(path.join(process.env.GEAR_DEBUG, 'gear-debug.json'), JSON.stringify({ noKo, problems }, null, 1));
