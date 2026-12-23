#!/usr/bin/env node
/* 채집 도우미 낚시 데이터 빌드 — data/gather/fish.json 생성
 *
 * 사용법:
 *   node tools/fish-build.js <캐시 폴더> [--built 2026-12-11] [--out data/gather/fish.json] [--offline] [--report]
 *
 * - tools/gather-build.js 와 같은 방식: 캐시 폴더에 원본을 받아 두고(있으면 재사용) 거기서 만듭니다. curl 사용, npm 의존성 없음.
 * - 내려받은 내용은 데이터로만 읽습니다. 실행하지 않습니다.
 *
 * 원본:
 *   garlandtools.org  browse/fishing, fishing/<id>, item/<id>, core data → 낚시터 · 물고기 조건(시간 · 날씨 · 미끼 · 입질 · 낚아채기 · 전승록 · 선행 물고기) · 미끼 상인 · 날씨 표
 *   xivapi/ffxiv-datamining (csv/en)  → Item/Map/MapMarker/Aetheryte/TerritoryType/PlaceName/Weather/FishParameter/ENpcResident
 *   Ra-Workspace/ffxiv-datamining-ko (csv) → 한국 서버 Item/PlaceName/Weather/ENpcResident/FishParameter 이름 · 설명
 *   don-duruwa.pages.dev/data/track/items.json → 사이트가 이미 쓰는 한글 품목 이름(우선 적용)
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
const EN_SHEETS = ['Item', 'Map', 'MapMarker', 'Aetheryte', 'TerritoryType', 'PlaceName', 'Weather', 'FishParameter', 'ENpcResident'];
const KO_SHEETS = ['Item', 'PlaceName', 'Weather', 'ENpcResident', 'FishParameter'];

// ---------- 인자 ----------
const argv = process.argv.slice(2);
const opt = { cache: null, built: null, out: path.join(__dirname, '..', 'data', 'gather', 'fish.json'), offline: false, report: false };
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--built') opt.built = argv[++i];
  else if (a === '--out') opt.out = path.resolve(argv[++i]);
  else if (a === '--offline') opt.offline = true;
  else if (a === '--report') opt.report = true;
  else if (!opt.cache) opt.cache = path.resolve(a);
}
if (!opt.cache) {
  console.error('사용법: node tools/fish-build.js <캐시 폴더> [--built YYYY-MM-DD] [--out 경로] [--offline] [--report]');
  process.exit(2);
}
fs.mkdirSync(opt.cache, { recursive: true });

// ---------- 내려받기(캐시 · 이어받기) ----------
function sleep(ms) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); }
function get(name, url) {
  const f = path.join(opt.cache, name);
  if (fs.existsSync(f) && fs.statSync(f).size > 0) return f;
  if (opt.offline) throw new Error('캐시에 없습니다(--offline): ' + name);
  const tmp = f + '.part';
  execFileSync('curl', ['-sS', '--fail', '--retry', '2', '-A', UA, '-o', tmp, url], { stdio: ['ignore', 'ignore', 'inherit'] });
  fs.renameSync(tmp, f);
  sleep(150);
  return f;
}
const readJson = (name, url) => JSON.parse(fs.readFileSync(get(name, url), 'utf8'));

// ---------- CSV (gather-build.js 와 같음) ----------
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

// ---------- 원본 ----------
const browse = readJson('fishing-browse.json', GT + '/browse/en/2/fishing.json').browse;
const core = readJson('core.json', GT + '/core/en/3/data.json');
const loc = core.locationIndex, sky = core.skywatcher;
const en = {}, ko = {};
for (const s of EN_SHEETS) en[s] = loadSheet('en-' + s + '.csv', EN + '/' + s + '.csv', 1);
for (const s of KO_SHEETS) ko[s] = loadSheet('ko-' + s + '.csv', KO + '/' + s + '.csv', 3);
need(en.Item, 'en Item', 'Name', 'Icon');
need(en.Map, 'en Map', 'Id', 'SizeFactor', 'OffsetX', 'OffsetY', 'MapMarkerRange');
need(en.MapMarker, 'en MapMarker', 'X', 'Y', 'DataType', 'DataKey');
need(en.Aetheryte, 'en Aetheryte', 'PlaceName', 'IsAetheryte');
need(en.TerritoryType, 'en TerritoryType', 'PlaceName', 'Map', 'TerritoryIntendedUse', 'ExVersion');
need(en.PlaceName, 'en PlaceName', 'Name');
need(en.Weather, 'en Weather', 'Name', 'Icon');
need(en.FishParameter, 'en FishParameter', 'Item', 'IsHidden', 'IsInLog');
need(en.ENpcResident, 'en ENpcResident', 'Singular');
need(ko.Item, 'ko Item', 'Name');
need(ko.PlaceName, 'ko PlaceName', 'Name');
need(ko.Weather, 'ko Weather', 'Name');
need(ko.ENpcResident, 'ko ENpcResident', 'Singular');
need(ko.FishParameter, 'ko FishParameter', 'Text', 'Item');
const track = new Map(readJson('ko-items-track.json', TRACK).map(p => [String(p[0]), p[1]]));

// ---------- 이름 ----------
const stats = { itemsNoKo: new Map(), placesNoKo: new Set(), npcNoKo: new Set(), noFishDoc: [], baitNoShop: new Map(), baitNoSource: new Map(), weatherUnknown: new Set() };
function koItem(id) { id = String(id); const r = ko.Item.map.get(id); return track.get(id) || (r && r[ko.Item.col.Name]) || null; }
function enItem(id) { const r = en.Item.map.get(String(id)); return r ? r[en.Item.col.Name] : null; }
function iconOf(id) { const r = en.Item.map.get(String(id)); return r ? +r[en.Item.col.Icon] : 0; }
function koPlace(id) { const r = ko.PlaceName.map.get(String(id)); return (r && r[ko.PlaceName.col.Name]) || null; }
function enPlace(id) { const r = en.PlaceName.map.get(String(id)); return (r && r[en.PlaceName.col.Name]) || (loc[id] && loc[id].name) || null; }
function koNpc(id) { const r = ko.ENpcResident.map.get(String(id)); return (r && r[ko.ENpcResident.col.Singular]) || null; }
function enNpc(id) { const r = en.ENpcResident.map.get(String(id)); return (r && r[en.ENpcResident.col.Singular]) || null; }

// ---------- 지역 (gather-build.js 와 같은 규칙) ----------
const r1 = v => Math.round(v * 10) / 10;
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
  if (parent) z.region = { ko: koPlace(parent), en: enPlace(parent) };
  if (loc[zid] && loc[zid].weatherRate != null) z.wr = loc[zid].weatherRate;
  if (!terr) return z;
  z.exp = +terr[c.ExVersion];
  const m = en.Map.map.get(terr[c.Map]);
  if (m) {
    const mc = en.Map.col;
    z.map = m[mc.Id]; z.sf = +m[mc.SizeFactor]; z.ox = +m[mc.OffsetX]; z.oy = +m[mc.OffsetY];
    const range = m[mc.MapMarkerRange], K = en.MapMarker.col, A = en.Aetheryte, list = [];
    for (const r of en.MapMarker.rows) {
      if (r[0].split('.')[0] !== range || r[K.DataType] !== '3') continue;
      const a = A.map.get(r[K.DataKey]);
      if (!a || a[A.col.IsAetheryte] !== 'True') continue;
      const pid = a[A.col.PlaceName], scale = z.sf / 100;
      list.push({ ko: koPlace(pid), en: enPlace(pid), x: r1(41 / scale * (+r[K.X] / 2048) + 1), y: r1(41 / scale * (+r[K.Y] / 2048) + 1) });
    }
    if (list.length) z.ae = list;
  }
  return z;
}
const zones = {};
const zoneOf = zid => zones[zid] || (zones[zid] = buildZone(zid));

// ---------- 날씨 ----------
// garland skywatcher.weatherIndex 는 영어 이름 배열(같은 이름이 여러 id 에 있음) → 지역의 날씨 표 안에서 이름으로 id 를 찾습니다.
// 단, weatherIndex 는 뒤쪽 번호가 하나씩 밀려 있음(148 이 Moon Dust 가 아니라 Astromagnetic Storms) → 이름은 게임 데이터 Weather 시트를 먼저 씀.
//   (예전에 이것 때문에 달모래먼지 · 자기 폭풍 조건 물고기 8마리의 날씨가 통째로 빠졌음)
const WR = sky.weatherRateIndex, W = sky.weatherIndex.map((nm, id) => { const r = en.Weather.map.get(String(id)); return (r && r[en.Weather.col.Name]) || nm; });
const wTable = {}; // rateId → [[weatherId, 누적 확률 상한]]
const wUsed = new Set();
function rateTable(rid) {
  if (!wTable[rid]) wTable[rid] = WR[rid].rates.map(x => [x.weather, x.rate]);
  return wTable[rid];
}
function weatherIds(names, zid) {
  const z = zoneOf(zid), out = [];
  const tab = z.wr != null ? rateTable(z.wr) : [];
  for (const nm of names || []) {
    let id = tab.map(x => x[0]).find(w => W[w] === nm);
    // 그 지역에 오지 않는 날씨(원본 오류)는 빼고 셉니다
    if (id == null) { stats.weatherUnknown.add(nm + ' @' + (z.en || zid) + ' #' + curFish); continue; }
    if (!out.includes(id)) { out.push(id); wUsed.add(id); }
  }
  return out;
}

// 터주왕: 게임 데이터에 따로 표시가 없어 위키 「Legendary Fish」 표의 물고기 번호를 적어 둠 (새 확장팩이 나오면 여기에 더함)
const KING = new Set([8754, 8756, 8763, 8768, 8772, 8775, 17588, 17589, 17590, 17591, 17592, 17593, 24990, 24991, 24992, 24993, 24994, 24995, 33239, 33240, 33241, 33242, 33243, 33244, 41407, 41408, 41409, 41410, 41411, 41412]);
// ---------- 큰 물고기(터주) ----------
// FishParameter.IsHidden = 낚시 수첩에서 「터주」(Big Fish) 로 따로 숨겨 두는 물고기. 아래 README 참고. (데이터 키는 big)
const fp = new Map();
for (const r of en.FishParameter.rows) { const it = r[en.FishParameter.col.Item]; if (it && it !== '0') fp.set(it, { hidden: r[en.FishParameter.col.IsHidden] === 'True', row: r[0] }); }
const koGuide = new Map();
for (const r of ko.FishParameter.rows) { const it = r[ko.FishParameter.col.Item]; const t = r[ko.FishParameter.col.Text]; if (it && it !== '0' && t) koGuide.set(it, t); }

// ---------- 낚시터 ----------
// 10000 이상은 작살 낚시, 지도가 없는 지역(오션 피싱 바다)은 일반 낚시가 아니므로 뺌
const SPOTS = browse.filter(s => s.i < 10000 && s.x != null && zoneOf(s.z).map);
const spots = {}, fishSpots = new Map(); // itemId → [spotId]
for (const b of SPOTS) {
  const s = readJson('fishing-' + b.i + '.json', GT + '/fishing/en/2/' + b.i + '.json').fishing;
  const zid = s.zoneid || b.z;
  const z = zoneOf(zid);
  const o = { ko: koPlace(s.areaid), en: enPlace(s.areaid) || s.name, z: +zid, x: r1(s.x != null ? s.x : b.x), y: r1(s.y != null ? s.y : b.y), lv: s.lvl, cat: s.category };
  if (!o.ko) stats.placesNoKo.add(o.en);
  if (s.radius) o.r = s.radius;
  if (z.ae) { let best = null, bd = Infinity; for (const a of z.ae) { const d = Math.hypot(a.x - o.x, a.y - o.y); if (d < bd) { bd = d; best = a; } } o.ae = z.ae.indexOf(best); }
  o.f = [];
  for (const it of s.items) { o.f.push(it.id); const l = fishSpots.get(it.id) || fishSpots.set(it.id, []).get(it.id); if (!l.includes(b.i)) l.push(b.i); }
  spots[b.i] = o;
}

// ---------- 보충 데이터: 낚시 추적표 (시간 · 날씨가 비어 있는 물고기만 채움) ----------
// garlandtools 는 효월 · 황금 물고기 대부분의 시간 · 날씨 조건이 비어 있어서(weatherRestricted 표시만 있음)
// ff14-fish-tracker-app 의 private/fishData.yaml 로 채웁니다. 둘 다 있으면 garlandtools 를 씁니다.
const FT = 'https://raw.githubusercontent.com/icykoneko/ff14-fish-tracker-app/master/private/fishData.yaml';
// 이 파일 모양(목록 · 키: 값 · 들여쓴 목록/사전)만 읽는 작은 YAML 해석기
function parseFishYaml(text) {
  const out = []; let cur = null, key = null;
  const val = v => { v = v.replace(/\s+#.*$/, '').trim(); if (v === '' || v === '~' || v === 'null') return null; if (v === '[]') return []; if (v === '{}') return {}; if (v === 'true') return true; if (v === 'false') return false; if (/^-?\d+(\.\d+)?$/.test(v)) return +v; const m = /^(['"])(.*)\1$/.exec(v); return m ? (m[1] === "'" ? m[2].replace(/''/g, "'") : m[2]) : v; };
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim() || /^\s*#/.test(raw)) continue;
    let m;
    if ((m = /^- (\w+):\s*(.*)$/.exec(raw))) { cur = {}; out.push(cur); cur[m[1]] = val(m[2]); key = m[1]; continue; }
    if (!cur) continue;
    if ((m = /^  (\w+):\s*(.*)$/.exec(raw))) { key = m[1]; cur[key] = val(m[2]); continue; }
    // 「- - A / - B」 = 첫 칸에 고를 수 있는 미끼 여러 개
    if ((m = /^  - - (.*)$/.exec(raw))) { if (!Array.isArray(cur[key])) cur[key] = []; cur[key].push([val(m[1])]); continue; }
    if ((m = /^    - (.*)$/.exec(raw)) && Array.isArray(cur[key]) && Array.isArray(cur[key][cur[key].length - 1])) { cur[key][cur[key].length - 1].push(val(m[1])); continue; }
    if ((m = /^  (?:  )?- (.*)$/.exec(raw))) { if (!Array.isArray(cur[key])) cur[key] = []; cur[key].push(val(m[1])); continue; }
    if ((m = /^    (.+?):\s*(.*)$/.exec(raw))) { if (!cur[key] || typeof cur[key] !== 'object' || Array.isArray(cur[key])) cur[key] = {}; cur[key][val(m[1])] = val(m[2]); continue; }
  }
  return out;
}
const ft = new Map();
for (const x of parseFishYaml(fs.readFileSync(get('ft-fishData.yaml', FT), 'utf8'))) if (x.name) ft.set(String(x.name).trim().toLowerCase(), x);
// 영어 품목 이름 → id (같은 이름이 여럿이면 낚시터에 나오는 물고기 · 미끼 종류를 먼저)
const enByName = new Map();
for (const r of en.Item.rows) { const nm = (r[en.Item.col.Name] || '').trim().toLowerCase(); if (!nm) continue; const l = enByName.get(nm) || enByName.set(nm, []).get(nm); l.push(+r[0]); }
function idByName(nm) { const l = enByName.get(String(nm).trim().toLowerCase()); if (!l) return null; return l.find(id => fishSpots.has(id)) || l[l.length - 1]; }
const TUG2 = { light: 1, medium: 2, heavy: 3, legendary: 3 };
const HS2 = { powerful: 1, precision: 2 };
const LURE = { ambitious: 1, modest: 2 };
const sup = { cond: 0, tAdd: 0, tDiff: 0, wAdd: 0, wDiff: 0, gOnly: [], bait: 0, tug: 0, hs: 0, pred: 0, lure: 0, unresolved: new Set() };
function supplement(o, tr, zid, f) {
  const tt = tr.startHour != null && tr.endHour != null && !(tr.startHour === 0 && tr.endHour === 24) ? [tr.startHour, tr.endHour] : null;
  const tw = Array.isArray(tr.weatherSet) ? tr.weatherSet : [], tp = Array.isArray(tr.previousWeatherSet) ? tr.previousWeatherSet : [];
  // 시간 · 날씨 · 바로 전 날씨는 칸마다 추적표 값을 먼저 씀 (garlandtools 에는 시간 창이 빠진 물고기가 많음)
  const before = JSON.stringify([o.t || null, o.w || [], o.pw || []]);
  if (tt) { if (o.t && JSON.stringify(o.t) !== JSON.stringify(tt)) sup.tDiff++; else if (!o.t) sup.tAdd++; o.t = tt; }
  if (tw.length) { const w = weatherIds(tw, zid); if (o.w && o.w.slice().sort().join() !== w.slice().sort().join()) sup.wDiff++; else if (!o.w) sup.wAdd++; if (w.length) o.w = w; }
  if (tp.length) { const w = weatherIds(tp, zid); if (o.pw && o.pw.slice().sort().join() !== w.slice().sort().join()) sup.wDiff++; else if (!o.pw) sup.wAdd++; if (w.length) o.pw = w; }
  if (!tt && !tw.length && !tp.length && (o.t || o.w || o.pw)) sup.gOnly.push(f.id + ' ' + f.en);
  if (before !== JSON.stringify([o.t || null, o.w || [], o.pw || []])) sup.cond++;
  if (!o.b && Array.isArray(tr.bestCatchPath) && tr.bestCatchPath.length) {
    const path = tr.bestCatchPath.map(x => Array.isArray(x) ? x[0] : x); // 고를 수 있으면 첫 번째
    const ids = path.map(idByName);
    if (ids.every(Boolean)) { o.b = [ids.map(addItem)]; baitIds.add(ids[0]); sup.bait++; } else path.forEach(n => { if (!idByName(n)) sup.unresolved.add(n); });
  }
  if (!o.tg && tr.tug && TUG2[String(tr.tug).toLowerCase()]) { o.tg = TUG2[String(tr.tug).toLowerCase()]; sup.tug++; }
  if (!o.hs && tr.hookset && HS2[String(tr.hookset).toLowerCase()]) { o.hs = HS2[String(tr.hookset).toLowerCase()]; sup.hs++; }
  if (!o.pr && tr.predators && typeof tr.predators === 'object' && !Array.isArray(tr.predators) && Object.keys(tr.predators).length) {
    const pr = Object.entries(tr.predators).map(([n, c]) => [idByName(n), +c]);
    if (pr.every(p => p[0])) { o.pr = pr.map(p => [addItem(p[0]), p[1]]); sup.pred++; } else Object.keys(tr.predators).forEach(n => { if (!idByName(n)) sup.unresolved.add(n); });
  }
  if (tr.lure && LURE[String(tr.lure).toLowerCase()]) { o.lu = LURE[String(tr.lure).toLowerCase()]; sup.lure++; }
}

// ---------- 물고기 ----------
const items = {}; // 미끼 · 생미끼 물고기 · 전승록 · 선행 물고기 이름 사전 [ko, en, icon]
function addItem(id) {
  if (!items[id]) { items[id] = [koItem(id), enItem(id), iconOf(id)]; if (!items[id][0]) stats.itemsNoKo.set(+id, items[id][1]); }
  return +id;
}
const TUG = { Light: 1, Medium: 2, Heavy: 3 };
const HS = { 'Powerful Hookset': 1, 'Precision Hookset': 2 };
const baitIds = new Set(), spotKeys = new Map();
const fish = [];
const NOWX = new Set([8763, 24992]); // 쿠노 · 스테타칸투스: 원본은 먼저 잡을 물고기의 날씨가 목표에도 붙어 있음 (공개 자료 세 곳이 같음 · 2026-12-23)
let curFish = 0;
for (const [id, sl] of [...fishSpots].sort((a, b) => a[0] - b[0])) {
  curFish = id;
  const doc = readJson('item-' + id + '.json', GT + '/item/en/3/' + id + '.json').item;
  const f = { id, ko: koItem(id), en: enItem(id) || doc.name, ic: iconOf(id) || doc.icon, lv: 0 };
  if (!f.ko) stats.itemsNoKo.set(id, f.en);
  const p = fp.get(String(id));
  if (p && p.hidden) f.big = 1;
  if (KING.has(+f.id)) f.kg = 1; // 터주왕 (확장팩마다 6마리 · 위키 Legendary Fish 표)
  const g = koGuide.get(String(id)); if (g) f.g = g;
  const exps = sl.map(s => zoneOf(spots[s].z).exp).filter(v => v != null);
  f.exp = exps.length ? Math.min(...exps) : null;
  f.lv = Math.min(...sl.map(s => spots[s].lv));
  if (doc.patch) f.p = doc.patch;
  const fd = doc.fish;
  if (fd && fd.folklore) f.fl = addItem(fd.folklore);
  const byS = new Map(((fd && fd.spots) || []).map(x => [x.spot, x]));
  f.s = sl.map(sid => {
    const x = byS.get(sid), o = { s: sid };
    if (!x) return o;
    for (const k of Object.keys(x)) spotKeys.set(k, (spotKeys.get(k) || 0) + 1);
    const zid = spots[sid].z;
    if (x.baits && x.baits.length) o.b = x.baits.map(ch => ch.map(addItem));
    for (const ch of o.b || []) if (ch.length) baitIds.add(ch[0]);
    if (TUG[x.tug]) o.tg = TUG[x.tug];
    if (HS[x.hookset]) o.hs = HS[x.hookset];
    if (x.during && !(x.during.start === 0 && x.during.end === 24)) o.t = [x.during.start, x.during.end];
    if (x.weather && x.weather.length) o.w = weatherIds(x.weather, zid);
    if (x.transition && x.transition.length) o.pw = weatherIds(x.transition, zid);
    if (x.predator && x.predator.length) o.pr = x.predator.map(q => [addItem(q.id), q.amount]);
    if (x.note) o.nt = x.note;
    if (x.gatheringReq) o.gr = x.gatheringReq;
    if (x.snagging) o.sn = 1;
    if (x.fishEyes) o.fe = 1;
    return o;
  });
  if (!fd) stats.noFishDoc.push(id + ' ' + f.en);
  const tr = ft.get(String(f.en).trim().toLowerCase());
  if (tr && !tr.dataMissing) for (const o of f.s) {
    const sp = spots[o.s];
    if (f.s.length > 1 && tr.location && String(tr.location).toLowerCase() !== String(sp.en).toLowerCase()) continue;
    supplement(o, tr, sp.z, f);
  }
  if (NOWX.has(+id)) for (const o of f.s) delete o.w; // 날씨는 먼저 잡을 물고기 조건 (목표는 날씨를 안 봄)
  fish.push(f);
}

// ---------- 미끼 파는 곳 ----------
const shops = {};
for (const bid of baitIds) {
  if (fishSpots.has(bid)) continue; // 물고기를 미끼로 쓰는 경우는 상점이 아님
  let doc;
  try { doc = readJson('item-' + bid + '.json', GT + '/item/en/3/' + bid + '.json'); } catch (e) { stats.baitNoShop.set(bid, 'doc 없음'); continue; }
  const it = doc.item, npcs = new Map((doc.partials || []).filter(p => p.type === 'npc').map(p => [+p.id, p.obj]));
  const v = [];
  for (const nid of it.vendors || []) {
    const n = npcs.get(nid); if (!n || !n.l || !Array.isArray(n.c)) continue;
    const z = zoneOf(n.l);
    const k = koNpc(nid); if (!k) stats.npcNoKo.add(nid + ' ' + (enNpc(nid) || n.n));
    v.push({ n: k, e: enNpc(nid) || n.n, z: n.l, x: r1(n.c[0]), y: r1(n.c[1]), ex: z.exp });
  }
  const o = {};
  if (it.price && (it.vendors || []).length) o.g = it.price; // 상점 판매가(길)
  if (it.tradeable) o.t = 1; // 장터에서 사고팔 수 있음
  if (v.length) o.v = v;
  else if (it.tradeShops && it.tradeShops.length) {
    const ts = it.tradeShops[0], cur = ts.listings && ts.listings[0] && ts.listings[0].currency && ts.listings[0].currency[0];
    o.x = { shop: ts.shop || null };
    if (cur) { o.x.c = addItem(cur.id); o.x.n = cur.amount; }
    const n = ts.npcs && npcs.get(ts.npcs[0]);
    if (n && n.l && Array.isArray(n.c)) { zoneOf(n.l); o.x.v = { n: koNpc(ts.npcs[0]), e: enNpc(ts.npcs[0]) || n.n, z: n.l, x: r1(n.c[0]), y: r1(n.c[1]) }; }
  }
  // 제작 미끼: garland item.craft[] (job = ClassJob id 8~15, lvl = 제작 레벨) → [직업 id, 레벨], 가장 낮은 레벨 하나
  const cr = (it.craft || []).filter(c => c && c.job >= 8 && c.job <= 15 && c.lvl).sort((a, b) => a.lvl - b.lvl)[0];
  if (cr) o.c = [cr.job, cr.lvl];
  if (!o.v && !o.x) stats.baitNoShop.set(bid, it.name);
  if (!o.v && !o.x && !o.c && !o.t) stats.baitNoSource.set(bid, it.name);
  shops[bid] = o;
}
// 상인은 물고기 확장팩과 가까운 순서로 3명만 (지역이 같은 상인이 앞)
const fishZonesByBait = new Map();
for (const f of fish) for (const s of f.s) for (const ch of s.b || []) if (shops[ch[0]]) { const l = fishZonesByBait.get(ch[0]) || fishZonesByBait.set(ch[0], new Set()).get(ch[0]); l.add(spots[s.s].z); }
for (const [bid, o] of Object.entries(shops)) {
  if (!o.v) continue;
  const fz = fishZonesByBait.get(+bid) || new Set();
  const seen = new Set();
  o.v = o.v.sort((a, b) => (fz.has(b.z) - fz.has(a.z)) || ((a.ex == null ? 9 : a.ex) - (b.ex == null ? 9 : b.ex)))
    .filter(v => { const k = v.z; if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, 3).map(v => [v.n, v.e, v.z, v.x, v.y]);
}

// ---------- 날씨 사전 ----------
const weathers = {};
for (const id of wUsed) {
  const re = en.Weather.map.get(String(id)), rk = ko.Weather.map.get(String(id));
  weathers[id] = [(rk && rk[ko.Weather.col.Name]) || null, (re && re[en.Weather.col.Name]) || W[id], re ? +re[en.Weather.col.Icon] : 0];
}
// 지역 날씨 표: 조건이 있는 물고기의 지역만
const wr = {};
for (const z of Object.values(zones)) if (z.wr != null) wr[z.wr] = rateTable(z.wr);
// 모든 날씨 표에 나오는 날씨 이름도 (상세 화면 「지금 날씨」 표시용)
for (const t of Object.values(wr)) for (const [id] of t) if (!weathers[id]) {
  const re = en.Weather.map.get(String(id)), rk = ko.Weather.map.get(String(id));
  weathers[id] = [(rk && rk[ko.Weather.col.Name]) || null, (re && re[en.Weather.col.Name]) || W[id], re ? +re[en.Weather.col.Icon] : 0];
}

// ---------- 쓰기 ----------
// 지역 중 낚시터 · 상인이 없는 것은 없음(zoneOf 로만 만들어짐)
const out = { v: 1, built: opt.built || new Date().toISOString().slice(0, 10), src: { garland: core.patch && core.patch.current }, wr, w: weathers, zones, spots, items, shops, fish };
fs.mkdirSync(path.dirname(opt.out), { recursive: true });
fs.writeFileSync(opt.out, JSON.stringify(out));
console.log('저장: ' + opt.out + ' (' + fs.statSync(opt.out).size + ' bytes), 물고기 ' + fish.length + ', 낚시터 ' + Object.keys(spots).length + ', 지역 ' + Object.keys(zones).length);

if (opt.report) {
  const lim = f => f.s.some(s => s.t || s.w || s.pw);
  const cnt = (L, fn) => { const m = {}; for (const x of L) { const k = fn(x); m[k] = (m[k] || 0) + 1; } return m; };
  console.log('확장팩별', cnt(fish, f => f.exp));
  console.log('시간·날씨 제한', fish.filter(lim).length, cnt(fish.filter(lim), f => f.exp));
  console.log('터주(IsHidden)', fish.filter(f => f.big).length, cnt(fish.filter(f => f.big), f => f.exp));
  console.log('조건 데이터 없음(garland fish 없음)', stats.noFishDoc.length, stats.noFishDoc.slice(0, 10));
  console.log('전승록 필요', fish.filter(f => f.fl).length, '| 선행 물고기', fish.filter(f => f.s.some(s => s.pr)).length, '| 생미끼', fish.filter(f => f.s.some(s => (s.b || []).some(c => c.length > 1))).length);
  console.log('낚시터 키 사용 수', JSON.stringify([...spotKeys]));
  console.log('한글 이름 없는 품목', stats.itemsNoKo.size, JSON.stringify([...stats.itemsNoKo].slice(0, 20)));
  console.log('한글 이름 없는 낚시터', stats.placesNoKo.size, [...stats.placesNoKo].slice(0, 20));
  console.log('한글 이름 없는 상인', stats.npcNoKo.size, [...stats.npcNoKo].slice(0, 10));
  console.log('한글 이름 없는 지역', Object.entries(zones).filter(([, z]) => !z.ko).map(([k, z]) => k + ' ' + z.en));
  console.log('한글 이름 없는 날씨', Object.entries(weathers).filter(([, w]) => !w[0]).map(([k, w]) => k + ' ' + w[1]));
  console.log('보충(추적표)', JSON.stringify({ 조건바뀐물고기칸: sup.cond, 시간추가: sup.tAdd, 시간다름: sup.tDiff, 날씨추가: sup.wAdd, 날씨다름: sup.wDiff, 미끼: sup.bait, 입질: sup.tug, 낚아채기: sup.hs, 선행: sup.pred, 루어: sup.lure }), '| 추적표엔 조건 없고 garland 에만', sup.gOnly.length, sup.gOnly.slice(0, 8), '| 추적표에 없는 물고기', fish.filter(f => !ft.has(String(f.en).toLowerCase())).length, '| 이름 못 찾음', [...sup.unresolved]);
  console.log('미끼 파는 곳 없음', stats.baitNoShop.size, JSON.stringify([...stats.baitNoShop]));
  const S = Object.values(shops), sold = s => s.v || s.x;
  console.log('미끼: 상인', S.filter(s => s.v).length, '| 교환', S.filter(s => s.x).length, '| 제작', S.filter(s => s.c).length, '(상점+제작', S.filter(s => sold(s) && s.c).length, '| 제작만', S.filter(s => !sold(s) && s.c).length + ')', '| 장터만', S.filter(s => !sold(s) && !s.c && s.t).length, '| 구하는 곳 없음', stats.baitNoSource.size, JSON.stringify([...stats.baitNoSource]), '| 미끼 전체', S.length);
  console.log('날씨 이름 못 찾음', [...stats.weatherUnknown]);
  console.log('지도 없는 지역', Object.entries(zones).filter(([, z]) => !z.map).map(([k, z]) => k + ' ' + z.en));
  console.log('날씨 표 없는 지역(물고기 조건)', [...new Set(fish.filter(lim).flatMap(f => f.s.filter(s => s.w || s.pw).map(s => spots[s.s].z)).filter(z => zones[z].wr == null))]);
}
