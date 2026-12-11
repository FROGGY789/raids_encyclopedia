#!/usr/bin/env node
/* 채집 수첩(도감) 데이터 빌드 — data/gather/log.json 생성 (채집 도우미 「도감」 탭의 광부 · 원예가)
 *
 * 사용법:
 *   node tools/gatherlog-build.js <캐시 폴더> [--also <읽기 전용 캐시 폴더>]… [--built 2026-12-11] [--out data/gather/log.json] [--offline] [--report]
 *
 * - 파일은 <캐시 폴더> → --also 폴더들(gather-build.js · crystal-build.js 의 캐시) 순서로 찾고,
 *   없으면 <캐시 폴더> 로 내려받습니다(curl, 프록시 환경변수 그대로, 일반 User-Agent, 요청 사이 0.25초). npm 의존성은 없습니다.
 * - 내려받은 내용은 데이터로만 읽습니다. 실행하지 않습니다.
 *
 * 원본:
 *   xivapi/ffxiv-datamining (csv/en)  GatheringNotebookList(게임 채집 수첩 목록 = 기준), GatheringItem, GatheringItemLevelConvertTable(레벨 · 별),
 *                                     GatheringPointBase(채집터 8칸), Item(아이콘 · 소장품), TerritoryType/Map/MapMarker/Aetheryte/PlaceName(지역 · 지도 · 에테라이트)
 *   garlandtools.org  browse/en/2/node.json, node/en/2/<id>.json  → 채집터 좌표 · 레벨 · 종류(미지/전설/환상) · 숨은 품목 · 지역
 *                     core/en/3/data.json                         → 지역 상하 관계
 *   Ra-Workspace/ffxiv-datamining-ko  → 한글 Item/PlaceName 이름
 *   don-duruwa.pages.dev/data/track/items.json → 사이트가 쓰는 한글 품목 이름(우선)
 *
 * 수첩 줄(GatheringNotebookList #): 0~159 는 40줄씩 채광 · 채석 · 벌목 · 수확(그 안에서 5레벨 단위), 2000 이후는 특별 쪽(줄 번호 % 4 = 같은 순서).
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
const EN_SHEETS = ['Item', 'Map', 'MapMarker', 'Aetheryte', 'TerritoryType', 'PlaceName', 'GatheringPointBase', 'GatheringItem', 'GatheringNotebookList', 'GatheringItemLevelConvertTable'];
const KO_SHEETS = ['Item', 'PlaceName'];

// ---------- 인자 ----------
const argv = process.argv.slice(2);
const opt = { cache: null, also: [], built: null, out: path.join(__dirname, '..', 'data', 'gather', 'log.json'), offline: false, report: false };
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
  console.error('사용법: node tools/gatherlog-build.js <캐시 폴더> [--also 폴더] [--built YYYY-MM-DD] [--out 경로] [--offline] [--report]');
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
const loc = core.locationIndex;
const en = {}, ko = {};
for (const s of EN_SHEETS) en[s] = loadSheet('en-' + s + '.csv', EN + '/' + s + '.csv', 1);
for (const s of KO_SHEETS) ko[s] = loadSheet('ko-' + s + '.csv', KO + '/' + s + '.csv', 3);
need(en.Item, 'en Item', 'Name', 'Icon', 'IsCollectable');
need(en.GatheringItem, 'en GatheringItem', 'Item', 'GatheringItemLevel', 'IsHidden');
need(en.GatheringItemLevelConvertTable, 'en GatheringItemLevelConvertTable', 'GatheringItemLevel', 'Stars');
need(en.GatheringPointBase, 'en GatheringPointBase', 'GatheringType', 'Item[0]', 'Item[7]');
need(en.TerritoryType, 'en TerritoryType', 'PlaceName', 'Map', 'TerritoryIntendedUse', 'ExVersion');
need(en.Map, 'en Map', 'Id', 'SizeFactor', 'OffsetX', 'OffsetY', 'MapMarkerRange');
need(en.MapMarker, 'en MapMarker', 'X', 'Y', 'DataType', 'DataKey');
need(en.Aetheryte, 'en Aetheryte', 'PlaceName', 'IsAetheryte');
need(ko.Item, 'ko Item', 'Name'); need(ko.PlaceName, 'ko PlaceName', 'Name');
const track = new Map(readJson('ko-items-track.json', TRACK).map(p => [String(p[0]), p[1]]));

const koItem = id => track.get(String(id)) || (ko.Item.map.get(String(id)) || [])[ko.Item.col.Name] || null;
const enItem = id => (en.Item.map.get(String(id)) || [])[en.Item.col.Name] || null;
const koPlace = id => { const r = ko.PlaceName.map.get(String(id)); return (r && r[ko.PlaceName.col.Name]) || null; };
const enPlace = id => { const r = en.PlaceName.map.get(String(id)); return (r && r[en.PlaceName.col.Name]) || (loc[id] && loc[id].name) || null; };
const r1 = v => Math.round(v * 10) / 10;

// ---------- 수첩 목록 → 채집 품목(GatheringItem) · 직업 ----------
// 줄 번호 → 채집 방식(0 채광 1 채석 2 벌목 3 수확)
const typeOfRow = r => r < 160 ? Math.floor(r / 40) : r % 4;
const NB = en.GatheringNotebookList, gis = new Map(); // gi → Set(type)
for (const r of NB.rows) {
  const row = +r[0];
  for (let k = 0; k < 100; k++) {
    const c = NB.col['GatheringItem[' + k + ']']; if (c == null) break;
    const v = +r[c]; if (v > 0) { if (!gis.has(v)) gis.set(v, new Set()); gis.get(v).add(typeOfRow(row)); }
  }
}

// ---------- 채집터: GatheringPointBase(8칸) + garland 노드 문서 ----------
const BASE = en.GatheringPointBase, gi2b = new Map();
for (const r of BASE.rows) for (let k = 0; k < 8; k++) { const v = +r[BASE.col['Item[' + k + ']']]; if (v > 0) { if (!gi2b.has(v)) gi2b.set(v, []); gi2b.get(v).push(+r[0]); } }
const gb = new Map(browse.filter(n => n.t >= 0 && n.t <= 3).map(n => [n.i, n]));
const KIND = { Unspoiled: 'u', Legendary: 'l', Ephemeral: 'e' };
const zones = {}, nodeDoc = new Map();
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
function node(id) {
  if (nodeDoc.has(id)) return nodeDoc.get(id);
  let o = null;
  if (gb.has(id)) {
    const n = readJson('node-' + id + '.json', GT + '/node/en/2/' + id + '.json').node;
    if (!zones[n.zoneid]) zones[n.zoneid] = buildZone(n.zoneid);
    o = { id, z: n.zoneid, lv: n.lvl, ty: n.type, k: KIND[n.limitType] || (n.limitType ? 'u' : 'n'), area: koPlace(n.areaid), areaEn: enPlace(n.areaid) || n.name, stars: n.stars || 0,
      hid: new Set((n.items || []).filter(it => it.slot === '?').map(it => it.id)), items: new Set((n.items || []).map(it => it.id)) };
    if (Array.isArray(n.coords) && n.coords.length === 2) { o.x = r1(n.coords[0]); o.y = r1(n.coords[1]); }
    if (n.unlockId) o.fl = koItem(n.unlockId);
  }
  nodeDoc.set(id, o); return o;
}

// garland 노드 문서의 품목(숨은 품목 포함 · 8칸 밖) → 채집터
const it2n = new Map();
for (const id of gb.keys()) { const n = node(id); if (n) for (const it of n.items) { if (!it2n.has(it)) it2n.set(it, []); it2n.get(it).push(id); } }

// ---------- 품목 ----------
const GI = en.GatheringItem, CV = en.GatheringItemLevelConvertTable, IT = en.Item;
const KORD = { n: 0, h: 1, u: 2, e: 3, l: 4 }; // 일반 · 숨은 품목 · 미지 · 환상 · 전설 (앞일수록 쉬움)
const stats = { noKo: [], noNode: [], noCoord: 0, perJob: {}, perExp: {}, perKind: {} };
const items = [], usedNodes = new Set();
const expOfLv = lv => lv <= 50 ? 0 : lv <= 60 ? 1 : lv <= 70 ? 2 : lv <= 80 ? 3 : lv <= 90 ? 4 : 5;
for (const [gi, types] of gis) {
  const g = GI.map.get(String(gi)); if (!g) continue;
  const itemId = +g[GI.col.Item]; if (!itemId) continue;
  const cv = CV.map.get(g[GI.col.GatheringItemLevel]) || [];
  const lv = +cv[CV.col.GatheringItemLevel] || 0, stars = +cv[CV.col.Stars] || 0;
  const ir = IT.map.get(String(itemId)) || [];
  const name = koItem(itemId);
  if (!name) stats.noKo.push(itemId + ' ' + enItem(itemId));
  for (const job of [0, 1]) { // 0 광부(채광 · 채석) 1 원예가(벌목 · 수확)
    const jt = [...types].filter(t => (t <= 1 ? 0 : 1) === job); if (!jt.length) continue;
    // 이 품목이 나오는 그 직업 채집터들
    const cands = [...new Set((gi2b.get(gi) || []).concat(it2n.get(itemId) || []))].map(node).filter(n => n && (n.ty <= 1 ? 0 : 1) === job);
    const kOf = n => n.k === 'n' && (n.hid.has(itemId) || GI.map.get(String(gi))[GI.col.IsHidden] === 'True') ? 'h' : n.k;
    let best = null;
    for (const n of cands) { const k = kOf(n); if (best == null || KORD[k] < KORD[best]) best = k; }
    const ns = cands.filter(n => kOf(n) === best).sort((a, b) => (a.x == null) - (b.x == null) || a.lv - b.lv || a.id - b.id).slice(0, 6);
    ns.forEach(n => usedNodes.add(n.id));
    const z0 = ns[0] && zones[ns[0].z];
    const exp = z0 && z0.exp != null ? z0.exp : expOfLv(lv);
    const fl = (ir[IT.col.IsCollectable] === 'True' ? 1 : 0);
    // [직업, 품목 id, 한글 이름, 아이콘, 레벨, 별, 종류, 확장팩, 채집 방식, [채집터 id…], 소장품]
    const row = [job, itemId, name, +ir[IT.col.Icon] || 0, lv, stars, best || '', exp, jt[0], ns.map(n => n.id)];
    if (fl) row.push(fl);
    items.push(row);
    if (!ns.length) stats.noNode.push((job ? '원예 ' : '광부 ') + itemId + ' ' + (name || enItem(itemId)));
    const jk = job ? 'btn' : 'min';
    stats.perJob[jk] = (stats.perJob[jk] || 0) + 1;
    stats.perExp[jk + '/' + exp] = (stats.perExp[jk + '/' + exp] || 0) + 1;
    stats.perKind[jk + '/' + (best || '-')] = (stats.perKind[jk + '/' + (best || '-')] || 0) + 1;
  }
}
items.sort((a, b) => a[0] - b[0] || a[4] - b[4] || a[1] - b[1]);

// ---------- 쓰기 ----------
const N = {};
for (const id of [...usedNodes].sort((a, b) => a - b)) {
  const n = nodeDoc.get(id);
  if (n.x == null) stats.noCoord++;
  // [지역, x, y, 레벨, 채집 방식, 종류, 채집터 이름, 별, (전설) 필요한 전승록]
  const r = [n.z, n.x == null ? null : n.x, n.y == null ? null : n.y, n.lv, n.ty, n.k, n.area || '', n.stars];
  if (n.fl) r.push(n.fl);
  N[id] = r;
}
const Z = {};
for (const [id, z] of Object.entries(zones)) { const o = { ko: z.ko || z.en }; if (z.region) o.region = { ko: z.region.ko || z.region.en }; for (const k of ['exp', 'map', 'sf', 'ox', 'oy']) if (z[k] != null) o[k] = z[k]; if (z.ae) o.ae = z.ae.map(a => ({ ko: a.ko || a.en, x: a.x, y: a.y })); Z[id] = o; }
const out = { v: 1, built: opt.built || new Date().toISOString().slice(0, 10), zones: Z, nodes: N, items };
fs.mkdirSync(path.dirname(opt.out), { recursive: true });
fs.writeFileSync(opt.out, JSON.stringify(out));
console.log('저장: ' + opt.out + ' (' + fs.statSync(opt.out).size + ' bytes), 품목 ' + items.length + '줄, 채집터 ' + usedNodes.size + '곳, 지역 ' + Object.keys(Z).length + '곳');
if (opt.report) {
  console.log('직업', stats.perJob);
  console.log('직업/확장팩', stats.perExp);
  console.log('직업/종류', stats.perKind);
  console.log('한글 이름 없는 품목', stats.noKo.length, stats.noKo.slice(0, 20));
  console.log('채집터 없는 품목', stats.noNode.length, stats.noNode.slice(0, 80));
  console.log('좌표 없는 채집터', stats.noCoord);
  console.log('한글 이름 없는 지역', Object.values(zones).filter(z => !z.ko).map(z => z.en));
  console.log('한글 이름 없는 채집터 지명(지역 이름만 보여 줌)', [...usedNodes].filter(id => !nodeDoc.get(id).area).map(id => id + ' ' + nodeDoc.get(id).areaEn));
  console.log('파일 크기', fs.statSync(opt.out).size, 'bytes');
}
