#!/usr/bin/env node
/* 보물지도 데이터 빌드 — data/tmap/spots.json (상자 위치) · data/tmap/extra.json (얻는 곳 · 보상 · 업적)
 *
 * 사용법:
 *   node tools/tmap-build.js <캐시 폴더> [--also <읽기 전용 캐시 폴더>]… [--built 2026-12-11] [--out data/tmap] [--offline] [--report]
 *
 * - 파일은 <캐시 폴더> → --also 폴더 순서로 찾고, 없으면 <캐시 폴더> 로 내려받습니다(curl, 프록시 환경변수 그대로,
 *   일반 User-Agent, 요청 사이 0.25초). npm 의존성은 없습니다. 내려받은 내용은 데이터로만 읽고 실행하지 않습니다.
 *
 * 원본:
 *   Ra-Workspace/ffxiv-datamining-ko (csv)  TreasureHuntRank(지도 등급 · 최대 인원 · 보물고 포털), TreasureSpot(등급별 상자 자리 → Level),
 *                                           Level(월드 좌표 · 지도), Map(지도 그림 · 배율 · 오프셋), PlaceName, Item(한글 이름 · 아이콘 · 설명의 권장 레벨),
 *                                           Achievement · AchievementCategory(「보물찾기」 분류) · Title(칭호)
 *   xivapi/ffxiv-datamining (csv/en)        Item(영어 이름 → 아이디), GatheringItem · GatheringItemLevelConvertTable(지도가 나오는 채집 레벨)
 *   ffxiv.consolegameswiki.com (위키 원문)   Treasure_Hunt · 지도별 문서의 Loot(Rare/Common) 목록 → 보상 · 일부 얻는 곳(교환 · 퀘스트 · 지역 제한)
 *
 * 좌표: 지도 좌표 = 41 / c × ((월드 + 오프셋) × c + 1024) / 2048 + 1 (c = SizeFactor / 100)
 *   → 그림 위 비율 (좌표 − 1) × c / 41 = ((월드 + 오프셋) × c + 1024) / 2048 · gath.js 의 핀 계산과 같은 식이라 배율이 100 이 아닌 지도도 맞음.
 * 확률: 공개 자료에 확률이 없어 넣지 않습니다 (화면에는 「확률 정보 없음」).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const UA = 'Mozilla/5.0 (compatible; data-fetch/1.0)';
const KO = 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv';
const EN = 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en';
const WIKI = 'https://ffxiv.consolegameswiki.com/mediawiki/index.php';
const KO_SHEETS = ['TreasureHuntRank', 'TreasureSpot', 'Level', 'Map', 'PlaceName', 'Item', 'Achievement', 'AchievementCategory', 'Title'];
const EN_SHEETS = ['Item', 'GatheringItem', 'GatheringItemLevelConvertTable'];
const EXP = ['신생', '창천', '홍련', '칠흑', '효월', '황금'];

// ---------- 인자 ----------
const argv = process.argv.slice(2);
const opt = { cache: null, also: [], built: null, out: path.join(__dirname, '..', 'data', 'tmap'), offline: false, report: false };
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
  console.error('사용법: node tools/tmap-build.js <캐시 폴더> [--also 폴더] [--built YYYY-MM-DD] [--out 폴더] [--offline] [--report]');
  process.exit(2);
}
fs.mkdirSync(opt.cache, { recursive: true });

// ---------- 내려받기(캐시) ----------
function sleep(ms) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); }
function get(name, url, soft) {
  for (const d of [opt.cache].concat(opt.also)) {
    const f = path.join(d, name);
    if (fs.existsSync(f) && fs.statSync(f).size > 0) return f;
  }
  const f = path.join(opt.cache, name);
  if (opt.offline) { if (soft) return null; throw new Error('캐시에 없습니다(--offline): ' + name); }
  try {
    execFileSync('curl', ['-sSfL', '--retry', '2', '-A', UA, '-o', f, url], { stdio: ['ignore', 'ignore', 'pipe'] });
  } catch (e) { try { fs.unlinkSync(f); } catch (er) {} if (soft) return null; throw new Error('받기 실패: ' + url); }
  sleep(250);
  return f;
}

// ---------- CSV ----------
function parseCsv(t) {
  const rows = []; let r = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { r.push(f); f = ''; }
    else if (c === '\n') { r.push(f); rows.push(r); r = []; f = ''; }
    else if (c !== '\r') f += c;
  }
  if (f || r.length) { r.push(f); rows.push(r); }
  return rows;
}
// 한글 저장소: key / # / 형식 세 줄 머리 · 영어 저장소: # 한 줄 머리
function sheet(file) {
  const R = parseCsv(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
  const ko = R[0][0] === 'key', names = ko ? R[1] : R[0], col = {};
  names.forEach((n, i) => { if (n && !(n in col)) col[n] = i; });
  const rows = new Map();
  for (const r of R.slice(ko ? 3 : 1)) if (r.length > 1) rows.set(r[0], r);
  return { col, rows };
}
function need(s, nm, ...cols) { cols.forEach(c => { if (!(c in s.col)) throw new Error(`${nm}: 칸 「${c}」 이 없습니다 (원본 형식이 바뀐 듯)`); }); }

const ko = {}, en = {};
KO_SHEETS.forEach(n => { ko[n] = sheet(get('ko-' + n + '.csv', `${KO}/${n}.csv`)); });
EN_SHEETS.forEach(n => { en[n] = sheet(get('en-' + n + '.csv', `${EN}/${n}.csv`)); });
need(ko.TreasureHuntRank, 'TreasureHuntRank', 'ItemName', 'InstanceMap', 'MaxPartySize');
need(ko.TreasureSpot, 'TreasureSpot', 'Location');
need(ko.Level, 'Level', 'X', 'Z', 'Map');
need(ko.Map, 'Map', 'Id', 'SizeFactor', 'Offset{X}', 'Offset{Y}', 'PlaceName', 'PlaceName{Sub}');
need(ko.Item, 'Item', 'Name', 'Icon', 'Description', 'IsUntradable', 'ItemSearchCategory');
need(ko.Achievement, 'Achievement', 'AchievementCategory', 'Name', 'Description', 'Points', 'Title', 'Key', 'Order');
need(ko.AchievementCategory, 'AchievementCategory', 'Name');
need(en.Item, 'en Item', 'Name');
need(en.GatheringItem, 'en GatheringItem', 'Item', 'GatheringItemLevel');

const r1 = v => Math.round(v * 10) / 10;
const C = (s, row, c) => (s.rows.get(String(row)) || [])[s.col[c]];
const itemKo = id => (C(ko.Item, id, 'Name') || '').trim();
const itemIcon = id => +C(ko.Item, id, 'Icon') || 0;
// 거래소에 올릴 수 있나 (게임 데이터: 거래 가능 + 거래소 분류가 있음)
const noMarket = id => C(ko.Item, id, 'IsUntradable') === 'True' || !+C(ko.Item, id, 'ItemSearchCategory') ? 1 : 0;
const place = id => (C(ko.PlaceName, id, 'Name') || '').trim();

// ---------- 지도 등급 · 상자 자리 ----------
const spotsOf = {}; // 등급 줄 → [Level 줄…]
for (const [k, r] of ko.TreasureSpot.rows) {
  const m = /^(\d+)\.(\d+)$/.exec(k); if (!m) continue;
  const lv = r[ko.TreasureSpot.col.Location]; if (!lv || lv === '0') continue;
  (spotsOf[m[1]] = spotsOf[m[1]] || []).push([+m[2], lv]);
}
const zones = {}, ranks = [], seen = new Set(), warn = [];
const lvRe = /레벨\s*(\d+)/;
const expOf = lv => lv <= 50 ? 0 : lv <= 60 ? 1 : lv <= 70 ? 2 : lv <= 80 ? 3 : lv <= 90 ? 4 : 5;
for (const [k, r] of ko.TreasureHuntRank.rows) {
  const item = +r[ko.TreasureHuntRank.col.ItemName];
  if (!item || seen.has(item) || !spotsOf[k]) continue; // 0 · 1 줄은 둘 다 1등급 → 상자 자리가 있는 쪽만
  seen.add(item);
  const desc = C(ko.Item, item, 'Description') || '';
  const lm = /\[([^\]]*레벨[^\]]*)\]/.exec(desc), lv = lm && lvRe.exec(lm[1]) ? +lvRe.exec(lm[1])[1] : 0;
  if (!lv) warn.push('권장 레벨 없음: ' + itemKo(item));
  const byMap = new Map();
  spotsOf[k].sort((a, b) => a[0] - b[0]).forEach(([, lvRow]) => {
    const x = +C(ko.Level, lvRow, 'X'), y = +C(ko.Level, lvRow, 'Z'), mp = C(ko.Level, lvRow, 'Map');
    if (!mp || mp === '0' || !ko.Map.rows.has(mp)) { warn.push('지도 없는 자리: ' + lvRow); return; }
    if (!zones[mp]) {
      const sf = +C(ko.Map, mp, 'SizeFactor') || 100, sub = place(C(ko.Map, mp, 'PlaceName{Sub}'));
      zones[mp] = { ko: place(C(ko.Map, mp, 'PlaceName')) + (sub ? ' · ' + sub : ''), map: C(ko.Map, mp, 'Id'), sf, ox: +C(ko.Map, mp, 'Offset{X}'), oy: +C(ko.Map, mp, 'Offset{Y}') };
    }
    const z = zones[mp], c = z.sf / 100;
    const co = v => r1(41 / c * ((v * c + 1024) / 2048) + 1);
    if (!byMap.has(mp)) byMap.set(mp, []);
    byMap.get(mp).push([co(x + z.ox), co(y + z.oy)]);
  });
  const ptOk = /전송 마법문양 발생 확정/.test(desc) ? 2 : +r[ko.TreasureHuntRank.col.InstanceMap] ? 1 : 0;
  ranks.push({ r: +k, id: item, ko: itemKo(item), ic: itemIcon(item), lv, x: expOf(lv), p: +r[ko.TreasureHuntRank.col.MaxPartySize] || 1, pt: ptOk, u: noMarket(item), z: [...byMap].map(([mp, pts]) => [+mp, pts]) });
}

// ---------- 얻는 곳 ----------
const gLv = {}; // 게임 데이터: 지도가 나오는 채집 레벨
const lvConv = new Map([...en.GatheringItemLevelConvertTable.rows].map(([k, r]) => [k, +r[en.GatheringItemLevelConvertTable.col.GatheringItemLevel]]));
for (const [, r] of en.GatheringItem.rows) { const it = +r[en.GatheringItem.col.Item]; if (seen.has(it)) gLv[it] = lvConv.get(r[en.GatheringItem.col.GatheringItemLevel]) || 0; }
// 위키(Treasure_Hunt · 지도별 문서)에 적힌 내용만 한글로 옮김. s: 'g' 게임 데이터 · 'w' 공개 위키
const PLACE_LIMSA = place(29), PLACE_MOR = place(26);
const ACQ_W = {
  8156: [['2 · 4 · 5 · 6 · 7 · 8등급 오래된 지도 보물상자에서 가끔 나와요', 'w']],
  7884: [[`${PLACE_MOR} 「오리아나」(X 22.7 · Y 6.6)에서 교환해요`, 'w'], ['조디악 웨폰 강화 퀘스트 보상으로도 받아요', 'w'], ['지도를 풀면 알렉산드라이트를 얻어요', 'w']],
  9900: [['기간 한정 이벤트(2015) 퀘스트 보상이었어요', 'w'], ['지금은 얻을 수 없는 지도예요', 'w']],
  19770: [['보물고 우즈네어 운하 · 우즈네어 운하 제전 안에서 나와요', 'w'], ['우즈네어 운하 심층으로 들어가는 지도예요', 'w']],
  24794: 'moogle', 33328: 'moogle', 39593: 'moogle', 39918: 'moogle', 44349: 'moogle'
};
const MOOGLE = [[`${PLACE_LIMSA} 「방랑 모그리」(X 9.4 · Y 11.6)에서 희소 석판으로 교환해요`, 'w']];
const REGION = { 39591: '엘피스', 46185: '리빙 메모리' }; // 위키: 이 지역 채집터에서만
const EXTRA = { 46185: [['쿠로의 공상 수첩 보상으로도 받을 수 있어요', 'w']] };
// 특N등급 = 같은 보상인 원래 지도 (위키: functionally identical)
const SAME = { 24794: 17836, 33328: 26745, 39593: 36612, 39918: 39591, 44349: 43557, 46185: 43557 };

// ---------- 보상 (위키 Loot) ----------
const enByName = new Map();
for (const [k, r] of en.Item.rows) { const n = (r[en.Item.col.Name] || '').trim().toLowerCase(); if (n && !enByName.has(n) && itemKo(k)) enByName.set(n, +k); }
const items = {}, miss = new Set(), rw = {};
const addItem = id => { if (!items[id]) items[id] = [itemKo(id), itemIcon(id), noMarket(id)]; return id; };
function loot(txt) {
  const out = { rare: [], com: [] }; let sec = null, stub = false;
  for (const line of txt.split('\n')) {
    const h = /^(=+)\s*([^=]+?)\s*\1\s*$/.exec(line.trim());
    if (h) { const t = h[2].toLowerCase(); sec = t === 'rare' ? 'rare' : t === 'common' ? 'com' : t === 'loot' ? sec : null; if (t === 'loot') sec = 'loot'; continue; }
    if (/section-stub/i.test(line) && sec) stub = true;
    if (sec !== 'rare' && sec !== 'com') continue;
    const m = /\{\{\s*contains\s*\|\s*([^}|]+?)\s*(\||\}\})/i.exec(line); if (!m) continue;
    const name = m[1].replace(/&#39;|&apos;/g, "'").trim(), id = enByName.get(name.toLowerCase());
    if (!id) { miss.add(name); continue; }
    if (!out[sec].includes(id)) out[sec].push(addItem(id));
  }
  out.stub = stub;
  return out;
}
const enName = id => (C(en.Item, id, 'Name') || '').trim();
const acq = {}, wikiUsed = [];
get('wiki-Treasure_Hunt.txt', `${WIKI}?title=Treasure_Hunt&action=raw`, true);
for (const R of ranks) {
  const id = R.id, nm = enName(id);
  let txt = null;
  if (nm) { const f = get(`wiki-${id}.txt`, `${WIKI}?title=${encodeURIComponent(nm.replace(/ /g, '_'))}&action=raw`, true); if (f) { txt = fs.readFileSync(f, 'utf8'); wikiUsed.push(id); } }
  // 얻는 곳
  const L = [];
  if (gLv[id]) {
    L.push([`채집 레벨 ${gLv[id]} 채집터 · 낚시터에서 채집하다 보면 가끔 나와요${REGION[id] ? ` (${REGION[id]} 안에서만)` : ''}`, 'g']);
    if (txt && /Snagging/.test(txt)) L.push(['낚시는 「갈고리 낚시」를 켜야 나와요', 'w']);
    if (txt && /Salvage/.test(txt)) L.push(['작살 낚시는 「인양」을 켜야 나와요', 'w']);
  }
  const w = ACQ_W[id]; if (w === 'moogle') L.push(...MOOGLE); else if (w) L.push(...w);
  if (EXTRA[id]) L.push(...EXTRA[id]);
  acq[id] = L;
  // 보상
  const lt = txt ? loot(txt) : { rare: [], com: [] };
  if (id === 7884) { lt.rare = [addItem(7883)]; } // 위키 본문: 지도 하나에 알렉산드라이트 5개
  const o = {}; if (lt.rare.length) o.r = lt.rare; if (lt.com.length) o.c = lt.com; if (lt.stub) o.inc = 1;
  if (SAME[id] && !o.r && !o.c) o.same = SAME[id];
  rw[id] = o;
}

// ---------- 업적 (보물찾기 분류) ----------
const catId = [...ko.AchievementCategory.rows].find(([, r]) => r[ko.AchievementCategory.col.Name] === '보물찾기');
if (!catId) throw new Error('업적 분류 「보물찾기」를 못 찾았습니다');
const AC = ko.Achievement.col, ach = [];
for (const [k, r] of ko.Achievement.rows) {
  if (r[AC.AchievementCategory] !== catId[0]) continue;
  const n = (r[AC.Name] || '').trim(); if (!n) continue;
  const d = (r[AC.Description] || '').trim(), t = +r[AC.Title];
  const tt = t ? (C(ko.Title, t, 'Masculine') || '').trim() : '', tf = t ? (C(ko.Title, t, 'Feminine') || '').trim() : '';
  const dd = d.replace(/(\d+)\s+등급/, '$1등급'); // 「1등급」이 「11등급」 안에서 맞지 않게 앞 글자를 봄
  const map = ranks.find(R => new RegExp('(^|[^0-9특])' + R.ko.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(dd));
  const a = { id: +k, n, d: d.replace(/(\d+)\s+등급/, '$1등급'), pt: +r[AC.Points] || 0, g: +r[AC.Key] || 0, o: +r[AC.Order] || 0 };
  if (tt) a.t = tt === tf || !tf ? tt : tt + ' / ' + tf;
  if (map) a.m = map.id;
  ach.push(a);
}
ach.sort((a, b) => a.o - b.o || a.id - b.id);

// ---------- 쓰기 ----------
const built = opt.built || new Date().toISOString().slice(0, 10);
fs.mkdirSync(opt.out, { recursive: true });
const Z = {}; for (const [k, z] of Object.entries(zones)) if (ranks.some(R => R.z.some(x => String(x[0]) === k))) Z[k] = [z.ko, z.map, z.sf];
const spots = { v: 1, built, exp: EXP, zones: Z, ranks };
const extra = { v: 1, built, acq, rw, items, ach, notes: [
  ['채집으로 얻는 지도는 현실 시간 18시간에 한 장만 얻을 수 있어요', 'w'],
  ['해독은 몇 장이든 할 수 있고, 해독한 지도는 팔 수 없어요', 'w'],
  ['미지 채집터와 길드 의뢰 채집터에서는 지도가 나오지 않아요', 'w']
] };
const w1 = path.join(opt.out, 'spots.json'), w2 = path.join(opt.out, 'extra.json');
fs.writeFileSync(w1, JSON.stringify(spots));
fs.writeFileSync(w2, JSON.stringify(extra));
const nSpots = ranks.reduce((a, R) => a + R.z.reduce((b, z) => b + z[1].length, 0), 0);
console.log(`등급 ${ranks.length} · 지역 ${Object.keys(Z).length} · 상자 자리 ${nSpots} · 보상 품목 ${Object.keys(items).length} · 업적 ${ach.length}`);
console.log(`${w1} ${fs.statSync(w1).size}B · ${w2} ${fs.statSync(w2).size}B`);
if (opt.report) {
  console.log('위키 문서:', wikiUsed.length, '· 이름을 못 찾은 보상:', [...miss].join(', ') || '없음');
  ranks.forEach(R => console.log(` ${R.r}\t${R.ko}\t레벨 ${R.lv}\t${EXP[R.x]}\t${R.p}명\t포털 ${R.pt}\t지역 ${R.z.length}\t얻는 곳 ${acq[R.id].length}\t보상 ${(rw[R.id].r || []).length}/${(rw[R.id].c || []).length}${rw[R.id].same ? ' =' + rw[R.id].same : ''}`));
  warn.forEach(x => console.log('주의:', x));
}
