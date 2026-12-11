#!/usr/bin/env node
/* 크리스탈 루트 데이터 빌드 — data/gather/crystal.json 생성 (채집 도우미 5단계)
 *
 * 사용법:
 *   node tools/crystal-build.js <캐시 폴더> [--also <읽기 전용 캐시 폴더>]… [--built 2026-12-11] [--out data/gather/crystal.json] [--offline] [--report]
 *
 * - 파일은 <캐시 폴더> 에서 먼저 찾고, 없으면 --also 폴더들(예: gather-build.js 의 캐시)에서 찾고,
 *   그래도 없으면 <캐시 폴더> 로 내려받습니다(curl, 프록시 환경변수 그대로). npm 의존성은 없습니다.
 * - 내려받은 내용은 데이터로만 읽습니다. 실행하지 않습니다.
 *
 * 원본:
 *   garlandtools.org  browse/en/2/node.json, node/en/2/<id>.json  → 전체 채집터(시간제 아닌 것 포함) 좌표·시간·품목·숨은 품목·정제 결과·채집량 보너스
 *                     item/en/3/<2~19>.json                       → 크리스탈별 reducedFrom(정제하면 그 크리스탈이 나오는 품목)
 *                     item/en/3/<정제 재료>.json                  → 정제 재료의 낚시터(fishingSpots) 확인용
 *                     core/en/3/data.json                         → 지역 상하 관계, 채집터 보너스 조건(nodeBonusIndex)
 *   xivapi/ffxiv-datamining (csv/en)  → Item 아이콘·소장품 여부, Map/MapMarker/Aetheryte/TerritoryType/PlaceName, GatheringPointBase/GatheringItem(기본 8칸)
 *   Ra-Workspace/ffxiv-datamining-ko  → 한글 Item/PlaceName/BaseParam 이름
 *   don-duruwa.pages.dev/data/track/items.json → 사이트가 쓰는 한글 품목 이름(우선)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const UA = 'Mozilla/5.0 (compatible; data-fetch/1.0)';
const GT = 'https://garlandtools.org/db/doc';
const EN = 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en';
const KO = 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv';
const TRACK = 'https://don-duruwa.pages.dev/data/track/items.json';
const EN_SHEETS = ['Item', 'Map', 'MapMarker', 'Aetheryte', 'TerritoryType', 'PlaceName', 'GatheringPointBase', 'GatheringItem'];
const KO_SHEETS = ['Item', 'PlaceName', 'BaseParam'];
const BANDS = [50, 60, 70];
const SKIP_ZONES = new Set([1647]); // 디아뎀(별도 콘텐츠) 제외
const ELS = ['fire', 'ice', 'wind', 'earth', 'lightning', 'water'];
const EL_EN = ['Fire', 'Ice', 'Wind', 'Earth', 'Lightning', 'Water'];
const KINDS = ['Shard', 'Crystal', 'Cluster'];

// ---------- 인자 ----------
const argv = process.argv.slice(2);
const opt = { cache: null, also: [], built: null, out: path.join(__dirname, '..', 'data', 'gather', 'crystal.json'), offline: false, report: false };
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--built') opt.built = argv[++i];
  else if (a === '--also') opt.also.push(path.resolve(argv[++i]));
  else if (a === '--out') opt.out = path.resolve(argv[++i]);
  else if (a === '--offline') opt.offline = true;
  else if (a === '--report') opt.report = true;
  else if (!opt.cache) opt.cache = path.resolve(a);
}
if (!opt.cache) {
  console.error('사용법: node tools/crystal-build.js <캐시 폴더> [--also 폴더] [--built YYYY-MM-DD] [--out 경로] [--offline] [--report]');
  process.exit(2);
}
fs.mkdirSync(opt.cache, { recursive: true });

// ---------- 내려받기(캐시) ----------
function sleep(ms) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); }
function get(name, url) {
  for (const d of [opt.cache].concat(opt.also)) {
    const f = path.join(d, name);
    if (fs.existsSync(f) && fs.statSync(f).size > 0) return f;
  }
  const f = path.join(opt.cache, name);
  if (opt.offline) throw new Error('캐시에 없습니다(--offline): ' + name);
  const tmp = f + '.part';
  execFileSync('curl', ['-sS', '--fail', '--retry', '2', '-A', UA, '-o', tmp, url], { stdio: ['ignore', 'ignore', 'inherit'] });
  fs.renameSync(tmp, f);
  sleep(250);
  return f;
}
const readJson = (name, url) => JSON.parse(fs.readFileSync(get(name, url), 'utf8'));

// ---------- CSV ----------
function parseCsv(text) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows = [];
  let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (c !== '\r') cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
function loadSheet(name, url, headerRows) {
  const rows = parseCsv(fs.readFileSync(get(name, url), 'utf8'));
  const head = rows[headerRows === 3 ? 1 : 0];
  const col = {};
  head.forEach((h, i) => { if (h && !(h in col)) col[h] = i; });
  const map = new Map();
  for (let i = headerRows; i < rows.length; i++) { const r = rows[i]; if (r.length > 1) map.set(r[0], r); }
  return { col, map, rows: rows.slice(headerRows) };
}
function need(sheet, name, ...cols) {
  for (const c of cols) if (!(c in sheet.col)) throw new Error(name + ' 시트에 열이 없습니다: ' + c);
}

// ---------- 원본 읽기 ----------
const browse = readJson('node-browse.json', GT + '/browse/en/2/node.json').browse;
const core = readJson('core.json', GT + '/core/en/3/data.json');
const loc = core.locationIndex, bonusIdx = core.nodeBonusIndex || {};
const en = {}, ko = {};
for (const s of EN_SHEETS) en[s] = loadSheet('en-' + s + '.csv', EN + '/' + s + '.csv', 1);
for (const s of KO_SHEETS) ko[s] = loadSheet('ko-' + s + '.csv', KO + '/' + s + '.csv', 3);
need(en.Item, 'en Item', 'Name', 'Icon', 'IsCollectable');
need(en.Map, 'en Map', 'Id', 'SizeFactor', 'OffsetX', 'OffsetY', 'MapMarkerRange');
need(en.MapMarker, 'en MapMarker', 'X', 'Y', 'DataType', 'DataKey');
need(en.Aetheryte, 'en Aetheryte', 'PlaceName', 'IsAetheryte');
need(en.TerritoryType, 'en TerritoryType', 'PlaceName', 'Map', 'TerritoryIntendedUse', 'ExVersion');
need(en.PlaceName, 'en PlaceName', 'Name');
need(en.GatheringItem, 'en GatheringItem', 'Item');
need(ko.Item, 'ko Item', 'Name');
need(ko.PlaceName, 'ko PlaceName', 'Name');
need(ko.BaseParam, 'ko BaseParam', 'Name');
const track = new Map(readJson('ko-items-track.json', TRACK).map(p => [String(p[0]), p[1]]));

// ---------- 이름 ----------
const stats = { itemsNoKo: new Map(), zonesNoKo: [], placesNoKo: new Set(), gtOnly: [], gpbOnly: [] };
function koItem(id) { id = String(id); const r = ko.Item.map.get(id); return track.get(id) || (r && r[ko.Item.col.Name]) || null; }
function enItem(id) { const r = en.Item.map.get(String(id)); return r ? r[en.Item.col.Name] : null; }
function koPlace(id) { const r = ko.PlaceName.map.get(String(id)); return (r && r[ko.PlaceName.col.Name]) || null; }
function enPlace(id) { const r = en.PlaceName.map.get(String(id)); return (r && r[en.PlaceName.col.Name]) || (loc[id] && loc[id].name) || null; }
// BaseParam 72 = Gathering(획득력), 73 = Perception(감별력) — 한글 이름은 ko BaseParam 에서
const koParam = id => { const r = ko.BaseParam.map.get(String(id)); return (r && r[ko.BaseParam.col.Name]) || null; };

// ---------- 크리스탈 품목 확인(지어내지 않으려고 영문 이름으로 검증) ----------
const CRY = {}; // id → { el, k }
for (let k = 0; k < 3; k++) for (let e = 0; e < 6; e++) {
  const id = 2 + k * 6 + e, want = EL_EN[e] + ' ' + KINDS[k];
  const name = enItem(id);
  if (!name || name.toLowerCase() !== want.toLowerCase()) throw new Error('크리스탈 id 확인 실패: ' + id + ' ' + name + ' ≠ ' + want);
  CRY[id] = { el: e, k };
}

const items = {};
function useItem(id) {
  id = +id;
  if (items[id]) return items[id];
  const o = { ko: koItem(id), en: enItem(id) };
  const r = en.Item.map.get(String(id));
  if (r) { o.icon = +r[en.Item.col.Icon]; if (r[en.Item.col.IsCollectable] === 'True') o.c = 1; }
  if (!o.ko) stats.itemsNoKo.set(id, o.en);
  return (items[id] = o);
}

// ---------- 지역 ----------
const r1 = v => Math.round(v * 10) / 10;
const zones = {};
function buildZone(zid) {
  const T = en.TerritoryType, c = T.col;
  let terr = null;
  for (const r of T.rows) {
    if (r[c.PlaceName] !== String(zid) || r[c.Map] === '0') continue;
    if (r[c.TerritoryIntendedUse] === '1') { terr = r; break; }
    if (!terr) terr = r;
  }
  const z = { ko: koPlace(zid), en: enPlace(zid) };
  const parent = loc[zid] && loc[zid].parentId;
  if (parent) z.region = koPlace(parent) || enPlace(parent);
  if (!terr) return z;
  z.exp = +terr[c.ExVersion];
  const m = en.Map.map.get(terr[c.Map]);
  if (m) {
    const mc = en.Map.col;
    z.map = m[mc.Id]; z.sf = +m[mc.SizeFactor];
    const range = m[mc.MapMarkerRange], K = en.MapMarker.col, A = en.Aetheryte, list = [];
    for (const r of en.MapMarker.rows) {
      if (r[0].split('.')[0] !== range || r[K.DataType] !== '3') continue;
      const a = A.map.get(r[K.DataKey]);
      if (!a || a[A.col.IsAetheryte] !== 'True') continue;
      const pid = a[A.col.PlaceName], scale = z.sf / 100;
      list.push({ ko: koPlace(pid), x: r1(41 / scale * (+r[K.X] / 2048) + 1), y: r1(41 / scale * (+r[K.Y] / 2048) + 1) });
    }
    if (list.length) z.ae = list;
  }
  return z;
}

// ---------- 전체 채집터 읽기 ----------
const KIND = { Unspoiled: 'unspoiled', Legendary: 'legendary', Ephemeral: 'ephemeral' };
const all = new Map(); // id → { doc, cry: [[id, hidden]], has: Set(itemId), ... }
const list = browse.filter(b => b.t >= 0 && b.t <= 3 && !SKIP_ZONES.has(b.z));
for (const b of list) {
  const n = readJson('node-' + b.i + '.json', GT + '/node/en/2/' + b.i + '.json').node;
  // 기본 8칸(GatheringPointBase)
  const gpb = new Set();
  const base = en.GatheringPointBase.map.get(String(n.id));
  if (base) for (let k = 0; k < 8; k++) {
    const gi = en.GatheringItem.map.get(base[en.GatheringPointBase.col['Item[' + k + ']']]);
    if (gi && gi[en.GatheringItem.col.Item] !== '0') gpb.add(+gi[en.GatheringItem.col.Item]);
  }
  const gt = new Map((n.items || []).map(x => [+x.id, x]));
  const cry = [];
  for (const id of new Set([...gpb, ...gt.keys()])) {
    if (!CRY[id]) continue;
    const g = gt.get(id), hidden = !gpb.has(id) && g && g.slot === '?';
    if (!gpb.has(id) && !hidden) stats.gtOnly.push(n.id + ':' + id);
    if (gpb.has(id) && !g) stats.gpbOnly.push(n.id + ':' + id);
    cry.push([id, hidden ? 1 : 0]);
  }
  all.set(n.id, { n, cry, gt });
}

// 채집량 보너스(Gathering Yield +N) — 조건이 획득력/감별력일 때만
const PARAM = { Gathering: 72, Perception: 73 };
function yieldBonus(n) {
  const out = [];
  for (const bid of n.bonus || []) {
    const b = bonusIdx[bid]; if (!b) continue;
    const y = /^Gathering Yield \+(\d+)$/.exec(String(b.bonus).trim());
    const c = /^(Gathering|Perception) ≥ (\d+)$/.exec(String(b.condition).trim());
    if (y && c) out.push([PARAM[c[1]], +c[2], +y[1]]);
  }
  return out;
}

const nodesOut = {};
function useNode(id) {
  if (nodesOut[id]) return nodesOut[id];
  const { n } = all.get(id);
  if (!zones[n.zoneid]) zones[n.zoneid] = buildZone(n.zoneid);
  const z = zones[n.zoneid];
  const o = { job: n.type <= 1 ? 'min' : 'btn', type: n.type, lv: n.lvl, z: n.zoneid };
  if (n.limitType) o.kind = KIND[n.limitType] || String(n.limitType).toLowerCase();
  if (n.stars) o.stars = n.stars;
  o.name = koPlace(n.areaid);
  if (!o.name) { stats.placesNoKo.add(n.name); o.name = null; }
  if (Array.isArray(n.coords) && n.coords.length === 2) { o.x = r1(n.coords[0]); o.y = r1(n.coords[1]); }
  if (o.x != null && z.ae) {
    let bi = -1, bd = Infinity;
    z.ae.forEach((a, i) => { const d = Math.hypot(a.x - o.x, a.y - o.y); if (d < bd) { bd = d; bi = i; } });
    o.ae = bi; // zones[z].ae 의 번호 — 직선거리로 가장 가까운 에테라이트
  }
  if (n.time && n.time.length) { o.t = n.time.slice().sort((a, b) => a - b); o.up = n.uptime; }
  if (n.unlockId) { useItem(n.unlockId); o.folk = n.unlockId; }
  const yb = yieldBonus(n); if (yb.length) o.yb = yb;
  o.cry = all.get(id).cry;
  for (const [cid] of o.cry) useItem(cid);
  return (nodesOut[id] = o);
}

// ---------- 정제: 크리스탈 문서의 reducedFrom ----------
const redFrom = {}; // 크리스탈 id → [재료 id]
const redTo = new Map(); // 재료 id → Set(크리스탈 id)
for (const id of Object.keys(CRY)) {
  const d = readJson('item-' + id + '.json', GT + '/item/en/3/' + id + '.json').item;
  redFrom[id] = (d.reducedFrom || []).map(Number);
  for (const r of redFrom[id]) { if (!redTo.has(r)) redTo.set(r, new Set()); redTo.get(r).add(+id); }
}
// 재료 → 채집터(전체 채집터 문서의 items 에서 찾기), 낚시터 여부
const srcNodes = new Map(), srcFish = new Map(), srcMain = new Map();
for (const [r] of redTo) {
  for (const [id, a] of all) { const g = a.gt.get(r); if (g) { (srcNodes.get(r) || srcNodes.set(r, []).get(r)).push(id); if (g.reduceId) srcMain.set(r, +g.reduceId); } }
  const d = readJson('item-' + r + '.json', GT + '/item/en/3/' + r + '.json').item;
  if (d.fishingSpots && d.fishingSpots.length) srcFish.set(r, d.fishingSpots.length);
}

// ---------- 순위 ----------
// 레벨 구간 B: 채집터 Lv ≤ B 만 씁니다. 같은 무리 안에서는
//   ① Lv 가 B−10 ~ B 안에 있는 것 먼저  ② 그 레벨의 확장팩(50 신생 · 60 창천 · 70 홍련) 이하 지역 먼저
//   ③ Lv 높은 것(B 에 가까운 것) 먼저  ④ 별 적은 것  ⑤ 숨은 품목 아닌 것  ⑥ 채집량 보너스 있는 것  ⑦ id
// 무리 순서: 상시 채집터(n) → 시간제 채집터(t: 미지·전설·환상) → 정제(r: 소장품 재료를 캐서 정제)
// 시간제 카드에 뽑힌 채집터가 같은 크리스탈로 정제되는 재료도 주면 그 카드에 재료를 붙이고(t 의 세 번째 값), 정제 무리에서는 뺍니다.
const isTimed = n => !!(n.limitType);
const BAND_EXP = { 50: 0, 60: 1, 70: 2 };
function rankKey(B, n, hidden) {
  const ze = (zones[n.zoneid] || (zones[n.zoneid] = buildZone(n.zoneid))).exp;
  return [n.lvl >= B - 10 ? 0 : 1, ze != null && ze > BAND_EXP[B] ? 1 : 0, -n.lvl, n.stars || 0, hidden ? 1 : 0, yieldBonus(n).length ? 0 : 1, n.id];
}
const cmp = (a, b) => { for (let i = 0; i < a.k.length; i++) if (a.k[i] !== b.k[i]) return a.k[i] - b.k[i]; return 0; };

const routes = {};
const cnt = { n: 0, t: 0, r: 0, empty: [] };
for (const B of BANDS) {
  routes[B] = {};
  for (const cid of Object.keys(CRY).map(Number)) {
    const N = [], T = [], R = [];
    for (const [id, a] of all) {
      const n = a.n; if (n.lvl > B) continue;
      const c = a.cry.find(x => x[0] === cid); if (!c) continue;
      (isTimed(n) ? T : N).push({ m: isTimed(n) ? 't' : 'n', id, k: rankKey(B, n, c[1]) });
    }
    const seenR = new Map(); // 채집터 하나에 재료 하나만(먼저 나온 재료)
    for (const r of redFrom[cid]) for (const id of srcNodes.get(r) || []) {
      const n = all.get(id).n; if (n.lvl > B || seenR.has(id)) continue;
      const o = { m: 'r', id, src: r, k: rankKey(B, n, 0) }; seenR.set(id, o); R.push(o);
    }
    [N, T].forEach(L => L.sort(cmp));
    // 시간제 채집터가 정제 재료도 주면 같은 카드로 합침
    for (const t of T) { const r = seenR.get(t.id); if (r) { t.src = r.src; R.splice(R.indexOf(r), 1); } }
    R.sort(cmp);
    // 2~4장: 상시 2 + 시간제 1 + 정제 1, 모자라면 남는 자리를 같은 순서로 채움
    const pick = [N.slice(0, 2), T.slice(0, 1), R.slice(0, 1)];
    const rest = [N.slice(2), T.slice(1), R.slice(1)];
    let total = pick.reduce((s, l) => s + l.length, 0);
    for (let g = 0; g < 3 && total < 4; g++) {
      for (let gi of [1, 2, 0]) { while (total < 4 && rest[gi].length) { pick[gi].push(rest[gi].shift()); total++; } }
    }
    const opts = [].concat(...pick).map(o => (o.src ? [o.m, o.id, o.src] : [o.m, o.id]));
    for (const o of opts) { useNode(o[1]); cnt[o[0]]++; if (o[2]) { useItem(o[2]); const mn = srcMain.get(o[2]); if (mn) useItem(mn); } }
    const more = { n: N.length, t: T.length, r: R.length };
    if (!opts.length) cnt.empty.push(B + ':' + cid);
    routes[B][cid] = { o: opts, all: more };
  }
}

// 정제 재료 정보: 정제하면 나오는 크리스탈 목록(+ 주 결과물)
const reduce = {};
for (const [r, set] of redTo) {
  if (!items[r]) continue;
  reduce[r] = { to: [...set].sort((a, b) => a - b) };
  const mn = srcMain.get(r); if (mn) reduce[r].main = mn;
  if (srcFish.has(r)) reduce[r].fish = 1;
}
for (const id of Object.keys(CRY)) useItem(id);
const usedZ = new Set(Object.values(nodesOut).map(n => String(n.z)));
for (const id of Object.keys(zones)) if (!usedZ.has(id)) delete zones[id];
for (const [id, z] of Object.entries(zones)) if (!z.ko) stats.zonesNoKo.push(id + ' ' + z.en);
for (const z of Object.values(zones)) delete z.en;

const params = { 72: koParam(72), 73: koParam(73) };
const out = { v: 1, built: opt.built || new Date().toISOString().slice(0, 10), src: { garland: core.patch && core.patch.current }, bands: BANDS, params, cry: CRY, items, reduce, zones, nodes: nodesOut, routes };
fs.mkdirSync(path.dirname(opt.out), { recursive: true });
fs.writeFileSync(opt.out, JSON.stringify(out));
console.log('저장: ' + opt.out + ' (' + fs.statSync(opt.out).size + ' bytes) · 읽은 채집터 ' + all.size + '개 · 쓰인 채집터 ' + Object.keys(nodesOut).length + '개 · 지역 ' + Object.keys(zones).length + '개');

if (opt.report) {
  const byCry = {};
  for (const [id, a] of all) for (const [c, h] of a.cry) { const k = c; byCry[k] = byCry[k] || { n: 0, t: 0, h: 0 }; byCry[k][isTimed(a.n) ? 't' : 'n']++; if (h) byCry[k].h++; }
  console.log('크리스탈별 채집터 수(상시/시간제/숨은)', JSON.stringify(byCry));
  console.log('reducedFrom', JSON.stringify(redFrom));
  console.log('정제 재료 → 채집터 있음', [...srcNodes.keys()].length, '/', redTo.size, '| 낚시 재료', JSON.stringify([...srcFish.keys()]));
  console.log('경로 칸 수', JSON.stringify(cnt));
  console.log('GPB 에 없고 garland 에만(숨김 아님)', stats.gtOnly.length, stats.gtOnly.slice(0, 20).join(' '));
  console.log('GPB 에만', stats.gpbOnly.length, stats.gpbOnly.slice(0, 20).join(' '));
  console.log('한글 이름 없는 품목', stats.itemsNoKo.size, JSON.stringify([...stats.itemsNoKo]));
  console.log('한글 이름 없는 지역', stats.zonesNoKo);
  console.log('한글 이름 없는 지명', [...stats.placesNoKo]);
  console.log('BaseParam', JSON.stringify(params));
}
