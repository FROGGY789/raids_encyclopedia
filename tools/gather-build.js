#!/usr/bin/env node
/* 채집 도우미 데이터 빌드 — data/gather/nodes.json 생성
 *
 * 사용법:
 *   node tools/gather-build.js <캐시 폴더> [--built 2026-12-11] [--out data/gather/nodes.json] [--offline] [--report]
 *
 * - 캐시 폴더에 원본을 내려받아 두고(이미 있으면 재사용) 거기서 nodes.json 을 만듭니다.
 * - 내려받기는 curl 을 씁니다(프록시 환경변수를 그대로 따르게 하려고). npm 의존성은 없습니다.
 * - 내려받은 내용은 데이터로만 읽습니다. 실행하지 않습니다.
 *
 * 원본:
 *   garlandtools.org  browse/node, node/<id>, core data  → 시간제 채집터 목록·좌표·시간·품목
 *   xivapi/ffxiv-datamining (csv/en)                      → 글로벌 Item/Map/MapMarker/Aetheryte/TerritoryType/PlaceName/GatheringPointBase/GatheringItem
 *   Ra-Workspace/ffxiv-datamining-ko (csv)                → 한국 서버 Item/PlaceName 이름
 *   don-duruwa.pages.dev/data/track/items.json            → 사이트가 이미 쓰는 거래 가능 품목 한글 이름(우선 적용)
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
const KO_SHEETS = ['Item', 'PlaceName'];

// ---------- 인자 ----------
const argv = process.argv.slice(2);
const opt = { cache: null, built: null, out: path.join(__dirname, '..', 'data', 'gather', 'nodes.json'), offline: false, report: false };
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--built') opt.built = argv[++i];
  else if (a === '--out') opt.out = path.resolve(argv[++i]);
  else if (a === '--offline') opt.offline = true;
  else if (a === '--report') opt.report = true;
  else if (!opt.cache) opt.cache = path.resolve(a);
}
if (!opt.cache) {
  console.error('사용법: node tools/gather-build.js <캐시 폴더> [--built YYYY-MM-DD] [--out 경로] [--offline] [--report]');
  process.exit(2);
}
fs.mkdirSync(opt.cache, { recursive: true });

// ---------- 내려받기(캐시) ----------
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
// 글로벌 CSV: 머리글 1줄(#,이름…). 한국 CSV: 3줄(key / #,이름… / 자료형).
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
const loc = core.locationIndex;

const en = {}, ko = {};
for (const s of EN_SHEETS) en[s] = loadSheet('en-' + s + '.csv', EN + '/' + s + '.csv', 1);
for (const s of KO_SHEETS) ko[s] = loadSheet('ko-' + s + '.csv', KO + '/' + s + '.csv', 3);
need(en.Item, 'en Item', 'Name', 'Icon', 'IsUntradable', 'IsCollectable');
need(en.Map, 'en Map', 'Id', 'SizeFactor', 'OffsetX', 'OffsetY', 'MapMarkerRange');
need(en.MapMarker, 'en MapMarker', 'X', 'Y', 'DataType', 'DataKey');
need(en.Aetheryte, 'en Aetheryte', 'PlaceName', 'IsAetheryte');
need(en.TerritoryType, 'en TerritoryType', 'PlaceName', 'Map', 'TerritoryIntendedUse', 'ExVersion');
need(en.PlaceName, 'en PlaceName', 'Name');
need(en.GatheringItem, 'en GatheringItem', 'Item');
need(ko.Item, 'ko Item', 'Name');
need(ko.PlaceName, 'ko PlaceName', 'Name');

const track = new Map(readJson('ko-items-track.json', TRACK).map(p => [String(p[0]), p[1]]));

// ---------- 이름 ----------
const stats = { trackVsCsvDiff: [], itemsNoKo: new Map(), zonesNoKo: [], placesNoKo: new Set() };
function koItem(id) {
  id = String(id);
  const r = ko.Item.map.get(id);
  const csv = r ? r[ko.Item.col.Name] : '';
  const t = track.get(id);
  if (t && csv && t !== csv) stats.trackVsCsvDiff.push([id, t, csv]);
  return t || csv || null; // 없으면 null — 지어내지 않습니다
}
function enItem(id) { const r = en.Item.map.get(String(id)); return r ? r[en.Item.col.Name] : null; }
function koPlace(id) { const r = ko.PlaceName.map.get(String(id)); return (r && r[ko.PlaceName.col.Name]) || null; }
function enPlace(id) { const r = en.PlaceName.map.get(String(id)); return (r && r[en.PlaceName.col.Name]) || (loc[id] && loc[id].name) || null; }

// ---------- 지역(zone) → 지도·확장팩·에테라이트 ----------
const r1 = v => Math.round(v * 10) / 10;
function buildZone(zid) {
  const T = en.TerritoryType, c = T.col;
  // 같은 PlaceName 을 쓰는 TerritoryType 중 필드(TerritoryIntendedUse 1)를 고릅니다.
  let terr = null;
  for (const r of T.rows) {
    if (r[c.PlaceName] !== String(zid) || r[c.Map] === '0') continue;
    if (r[c.TerritoryIntendedUse] === '1') { terr = r; break; }
    if (!terr) terr = r;
  }
  const z = { ko: koPlace(zid), en: enPlace(zid) };
  const parent = loc[zid] && loc[zid].parentId;
  if (parent) z.region = { ko: koPlace(parent), en: enPlace(parent) };
  if (!terr) return z;
  z.exp = +terr[c.ExVersion];
  const m = en.Map.map.get(terr[c.Map]);
  if (m) {
    const mc = en.Map.col;
    z.map = m[mc.Id]; z.sf = +m[mc.SizeFactor]; z.ox = +m[mc.OffsetX]; z.oy = +m[mc.OffsetY];
    // 지도 표식 중 DataType 3 = 에테라이트. 표식 X/Y 는 2048 픽셀 지도 위 좌표입니다.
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

// ---------- 채집터 ----------
const KIND = { Unspoiled: 'unspoiled', Legendary: 'legendary', Ephemeral: 'ephemeral' };
const timed = browse.filter(n => Array.isArray(n.ti) && n.ti.length && n.t >= 0 && n.t <= 3);
const zones = {}, nodes = [];

function itemInfo(id) {
  const o = { id: +id, ko: koItem(id), en: enItem(id) };
  const r = en.Item.map.get(String(id));
  if (r) {
    o.icon = +r[en.Item.col.Icon];
    if (r[en.Item.col.IsUntradable] === 'True') o.untradable = 1;
    if (r[en.Item.col.IsCollectable] === 'True') o.collectable = 1;
  }
  if (!o.ko) stats.itemsNoKo.set(+id, o.en);
  return o;
}

for (const b of timed) {
  const n = readJson('node-' + b.i + '.json', GT + '/node/en/2/' + b.i + '.json').node;
  if (!zones[n.zoneid]) zones[n.zoneid] = buildZone(n.zoneid);
  const z = zones[n.zoneid];

  // 칸 번호: GatheringPointBase(노드 id 와 같음)의 Item[0..7] 순서 = 1~8번 칸
  const slotOf = {};
  const base = en.GatheringPointBase.map.get(String(n.id));
  if (base) for (let k = 0; k < 8; k++) {
    const gi = en.GatheringItem.map.get(base[en.GatheringPointBase.col['Item[' + k + ']']]);
    if (gi && gi[en.GatheringItem.col.Item] !== '0') slotOf[gi[en.GatheringItem.col.Item]] = k + 1;
  }

  const o = {
    id: n.id,
    job: n.type <= 1 ? 'min' : 'btn',
    type: n.type, // 0 채광 1 채석 2 벌목 3 수확
    kind: KIND[n.limitType] || String(n.limitType || '').toLowerCase(),
    lv: n.lvl,
    stars: n.stars || 0,
    patch: n.patch,
    z: n.zoneid,
    t: (n.time || b.ti).slice().sort((a, c) => a - c),
    up: n.uptime,
    name: { ko: koPlace(n.areaid), en: enPlace(n.areaid) || n.name },
  };
  if (z.exp != null) o.exp = z.exp;
  if (!o.name.ko) stats.placesNoKo.add(o.name.en);
  if (Array.isArray(n.coords) && n.coords.length === 2) { o.x = r1(n.coords[0]); o.y = r1(n.coords[1]); }
  if (o.x != null && z.ae) {
    let best = null, bd = Infinity;
    for (const a of z.ae) { const d = Math.hypot(a.x - o.x, a.y - o.y); if (d < bd) { bd = d; best = a; } }
    o.ae = best; // 직선거리 기준 가장 가까운 에테라이트
  }
  if (n.unlockId) o.folklore = { id: n.unlockId, ko: koItem(n.unlockId), en: enItem(n.unlockId) };
  o.items = n.items.map(it => {
    const x = itemInfo(it.id);
    const s = typeof it.slot === 'number' ? it.slot : slotOf[String(it.id)];
    if (s) x.slot = s;
    if (it.slot === '?' || (!s && it.slot != null)) x.hidden = 1;
    if (it.reduceId) { const r = itemInfo(it.reduceId); x.reduce = [{ id: r.id, ko: r.ko, en: r.en, icon: r.icon }]; }
    return x;
  });
  nodes.push(o);
}
nodes.sort((a, b) => a.id - b.id);
for (const [id, z] of Object.entries(zones)) if (!z.ko) stats.zonesNoKo.push(id + ' ' + z.en);

// ---------- 쓰기 ----------
const out = { v: 1, built: opt.built || new Date().toISOString().slice(0, 10), src: { garland: core.patch && core.patch.current }, zones, nodes };
fs.mkdirSync(path.dirname(opt.out), { recursive: true });
fs.writeFileSync(opt.out, JSON.stringify(out));
console.log('저장: ' + opt.out + ' (' + fs.statSync(opt.out).size + ' bytes), 채집터 ' + nodes.length + '개, 지역 ' + Object.keys(zones).length + '개');

if (opt.report) {
  const cnt = (f) => { const m = {}; for (const n of nodes) { const k = f(n); m[k] = (m[k] || 0) + 1; } return m; };
  console.log('job', cnt(n => n.job));
  console.log('kind', cnt(n => n.kind));
  console.log('exp(zone)', cnt(n => n.exp));
  console.log('job×kind', cnt(n => n.job + '/' + n.kind));
  console.log('좌표 없음', nodes.filter(n => n.x == null).length,
    '| 지도 없음', nodes.filter(n => !zones[n.z].map).length,
    '| 에테라이트 없음', nodes.filter(n => !n.ae).length,
    '| exp 없음', nodes.filter(n => n.exp == null).length,
    '| 에테라이트 한글 없음', nodes.filter(n => n.ae && !n.ae.ko).length);
  const ids = new Set(); let slots = 0, tot = 0;
  for (const n of nodes) for (const it of n.items) { ids.add(it.id); tot++; if (it.slot) slots++; if (it.reduce) for (const r of it.reduce) ids.add(r.id); }
  console.log('품목 항목', tot, '(칸 번호 있음 ' + slots + ')', '| 고유 품목', ids.size);
  console.log('한글 이름 없는 품목', stats.itemsNoKo.size, JSON.stringify([...stats.itemsNoKo].slice(0, 30)));
  console.log('한글 이름 없는 지역', stats.zonesNoKo.length, stats.zonesNoKo);
  console.log('한글 이름 없는 채집터 지명', stats.placesNoKo.size, [...stats.placesNoKo].slice(0, 30));
  console.log('한글 이름 없는 전승록', nodes.filter(n => n.folklore && !n.folklore.ko).map(n => n.folklore.en).filter((v, i, a) => a.indexOf(v) === i));
  const diff = new Map(stats.trackVsCsvDiff.map(d => [d[0], d]));
  console.log('track 이름 ≠ CSV 이름', diff.size, JSON.stringify([...diff.values()].slice(0, 10)));
}
