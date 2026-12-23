#!/usr/bin/env node
/* 🗡️ 절 무기 자료 만들기 → data/quest/ult.json (퀘스트 페이지 「절 무기」 탭)
 *   node tools/ult-build.js <한국 서버 게임 데이터 CSV 폴더>
 *   필요한 표: ContentFinderCondition · ContentFinderConditionTransient · TerritoryType · ExVersion · Item
 *              SpecialShop · TopicSelect · PreHandler · CustomTalk · ENpcBase · ENpcResident · Level · Map · PlaceName
 *              ClassJob · ClassJobCategory
 *   (한국 서버 CSV: 1번째 줄 = 번호, 2번째 줄 = 칸 이름, 3번째 줄 = 형식, 4번째 줄부터 자료)
 *
 *   절 = ContentFinderCondition.ContentType 28 (SortKey 순서 = 나온 순서)
 *   무기 = 「○○의 우상」(SpecialShop 에서 그 우상 1개로 받는 무기 · 방패) — 우상은 그 절 상점에서만 쓰이는 것으로 고름
 *          직업 = 그 아이템의 ClassJobCategory 에 들어 있는 직업 (기본 클래스는 뺌)
 *   교환처 = SpecialShop 을 여는 NPC (ENpcBase · TopicSelect · PreHandler · CustomTalk) · 자리 = Level 표
 *            Level 표에 자리가 없는 NPC 는 아래 NPC_AT (게임 지도 자료에서 확인한 지역 번호 · 좌표) 로 채움
 *   착용 모습 사진: assets/ult/<아이템 번호>.webp (280×280) — 있으면 look:1
 *     (만든 방법: 아이템 영어 이름 문서의 착용 모습 그림(280px)을 받아 webp 로 바꿈 · 고대무기 착용 모습과 같은 방법)
 *   패치 번호는 게임 데이터에 없어서 PATCH 표(공식 패치 노트)로 채움 — 모르는 절은 비워 둠
 */
'use strict';
const fs = require('fs');
const path = require('path');

const DIR = process.argv[2];
if (!DIR) { console.error('사용법: node tools/ult-build.js <한국 서버 CSV 폴더>'); process.exit(1); }
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'data/quest/ult.json');

// 절마다 키 (화면에는 안 보임 · ContentFinderCondition 번호 → 키)
const KEY = { 280: 'ucob', 539: 'uwu', 694: 'tea', 788: 'dsr', 908: 'top', 1006: 'fru' };
// 공식 패치 노트 기준 (게임 데이터에 없음)
const PATCH = { 280: '4.11', 539: '4.31', 694: '5.11', 788: '6.11', 908: '6.31', 1006: '7.11' };
// Level 표에 자리가 없는 교환 NPC: [PlaceName 번호, X, Y]
const NPC_AT = { 1015578: [2082, 5.9, 5.2], 1037302: [3707, 10.6, 10.1], 1049080: [4503, 8.7, 13.5] };
// 화면에 쓰는 전투 직업 (탱커 → 근딜 → 원딜 → 캐스터 → 힐러 · quest.js ROLE_ORD 와 같음)
const JOBS = ['나이트', '전사', '암흑기사', '건브레이커', '몽크', '용기사', '닌자', '사무라이', '리퍼', '바이퍼', '음유시인', '기공사', '무도가', '흑마도사', '소환사', '적마도사', '픽토맨서', '백마도사', '학자', '점성술사', '현자'];

/* ---------- CSV ---------- */
function parseCSV(s) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
    if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else if (c !== '\r') f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
const SH = {};
function sheet(n) {
  if (SH[n]) return SH[n];
  const p = path.join(DIR, n + '.csv');
  if (!fs.existsSync(p)) throw new Error('표가 없어요: ' + p);
  const r = parseCSV(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
  const h = r[1], idx = {};
  h.forEach((x, i) => { if (x && !(x in idx)) idx[x] = i; });
  const rows = new Map();
  for (const row of r.slice(3)) if (row.length > 1) rows.set(row[0], row);
  return (SH[n] = { h, idx, rows });
}
const g = (n, k, col) => { const s = sheet(n), row = s.rows.get(String(k)); return row && s.idx[col] != null ? row[s.idx[col]] : undefined; };
const num = v => +(v || 0) || 0;

/* ---------- 상점 ---------- */
// 받는 아이템 → [{ shop, costs:[[아이템, 개수]] }]
function shopEntries() {
  const { idx, rows } = sheet('SpecialShop'), out = new Map();
  for (const [sid, row] of rows) {
    for (let i = 0; i < 60; i++) for (let r = 0; r < 2; r++) {
      const c = idx[`Item{Receive}[${i}][${r}]`]; if (c == null) continue;
      const it = num(row[c]); if (!it) continue;
      const costs = [];
      for (let j = 0; j < 3; j++) { const ci = idx[`Item{Cost}[${i}][${j}]`]; if (ci == null) continue; const id = num(row[ci]); if (id) costs.push([id, num(row[idx[`Count{Cost}[${i}][${j}]`]])]); }
      if (!out.has(it)) out.set(it, []);
      out.get(it).push({ shop: sid, n: num(row[idx[`Count{Receive}[${i}][${r}]`]]), costs });
    }
  }
  return out;
}
// 상점을 여는 NPC 번호들
function shopNpcs(sid) {
  const T = new Set([String(sid)]);
  const ts = sheet('TopicSelect');
  for (const [id, row] of ts.rows) for (let k = 0; k < 10; k++) if (T.has(row[ts.idx[`Shop[${k}]`]])) T.add(id);
  const ph = sheet('PreHandler');
  for (const [id, row] of ph.rows) if (T.has(row[ph.idx.Target])) T.add(id);
  const ct = sheet('CustomTalk'), ac = ct.h.map((x, i) => x.startsWith('Script{Arg}') ? i : -1).filter(i => i >= 0);
  for (const [id, row] of ct.rows) if (ac.some(i => T.has(row[i]))) T.add(id);
  const eb = sheet('ENpcBase'), dc = Array.from({ length: 32 }, (_, k) => eb.idx[`ENpcData[${k}]`]).filter(x => x != null);
  const out = [];
  for (const [id, row] of eb.rows) if (dc.some(i => T.has(row[i]))) out.push(+id);
  return out.sort((a, b) => a - b);
}
const mapc = (v, sf, off) => { const c = sf / 100; return Math.round(((41 / c) * (((v + off) * c + 1024) / 2048) + 1) * 10) / 10; };
let LV = null;
function npcAt(nid) {
  if (!LV) { LV = new Map(); const l = sheet('Level'); for (const row of l.rows.values()) { const o = row[l.idx.Object]; if (!LV.has(o)) LV.set(o, []); LV.get(o).push(row); } }
  const l = sheet('Level');
  for (const row of LV.get(String(nid)) || []) {
    const m = row[l.idx.Map], sf = num(g('Map', m, 'SizeFactor')); if (!sf) continue;
    return { place: g('PlaceName', g('Map', m, 'PlaceName'), 'Name'), x: mapc(+row[l.idx.X], sf, num(g('Map', m, 'Offset{X}'))), y: mapc(+row[l.idx.Z], sf, num(g('Map', m, 'Offset{Y}'))) };
  }
  const a = NPC_AT[nid];
  return a ? { place: g('PlaceName', a[0], 'Name'), x: a[1], y: a[2] } : null;
}

/* ---------- 직업 ---------- */
const AB2KO = {};
for (const row of sheet('ClassJob').rows.values()) { const ab = row[sheet('ClassJob').idx.Abbreviation]; if (ab) AB2KO[ab] = row[sheet('ClassJob').idx.Name]; }
function jobsOf(cjc) {
  const s = sheet('ClassJobCategory'), row = s.rows.get(String(cjc)); if (!row) return [];
  return s.h.map((ab, i) => row[i] === 'True' && AB2KO[ab]).filter(j => j && JOBS.includes(j));
}

/* ---------- 만들기 ---------- */
const E = shopEntries();
const byCost = new Map(); // 우상 → 받는 아이템들
for (const [it, es] of E) for (const e of es) for (const [c, n] of e.costs) { if (!byCost.has(c)) byCost.set(c, []); byCost.get(c).push({ it, n, shop: e.shop }); }
const isWeapon = id => ['1', '13', '2'].includes(g('Item', id, 'EquipSlotCategory'));

const cfc = sheet('ContentFinderCondition');
const ults = [...cfc.rows.values()].filter(r => r[cfc.idx.ContentType] === '28' && r[cfc.idx.Name]).sort((a, b) => num(a[cfc.idx.SortKey]) - num(b[cfc.idx.SortKey]));
const out = [];
for (const r of ults) {
  const id = +r[0], terr = r[cfc.idx.TerritoryType];
  const ex = g('TerritoryType', terr, 'ExVersion');
  const o = {
    key: KEY[id] || 'u' + id, cfc: id, ko: r[cfc.idx.Name],
    exp: ex != null ? g('ExVersion', ex, 'Name') : '', patch: PATCH[id] || '',
    lv: num(r[cfc.idx['ClassJobLevel{Sync}']]), il: num(r[cfc.idx['ItemLevel{Sync}']]),
    img: num(r[cfc.idx.Image]), arena: g('PlaceName', g('TerritoryType', terr, 'PlaceName'), 'Name') || '',
    about: (g('ContentFinderConditionTransient', id, 'Description') || '').trim() || undefined,
    items: [], none: []
  };
  // 이 절의 무기: 무기 아이템 레벨 = 그 절 동기화 아이템 레벨 · 우상(무기가 아닌 아이템) 1개로 받음 · 우상으로 받는 것은 모두 무기
  const toks = [...byCost.keys()].filter(t => { if (isWeapon(t)) return false; const L = byCost.get(t); return L.length && L.every(x => x.n === 1 && isWeapon(x.it)) && L.some(x => num(g('Item', x.it, 'Level{Item}')) === o.il && o.il > 0); });
  // 동기화 아이템 레벨이 0으로 들어 있는 절(예: 절 요성난무)은 상점 이름 「보상 장비 거래(요성난무)」로 그 절의 우상을 찾는다
  if (!toks.length && !o.il) {
    const short = o.ko.replace(/^절\s*/, '');
    for (const [t, L] of byCost) {
      if (isWeapon(t) || !L.length || !L.every(x => x.n === 1 && isWeapon(x.it))) continue;
      if (short && L.every(x => String(g('SpecialShop', x.shop, 'Name') || '').includes('(' + short + ')'))) toks.push(t);
    }
  }
  if (toks.length > 1) console.warn('우상이 여럿이에요', o.ko, toks);
  const tok = toks[0];
  if (tok) {
    o.token = { id: tok, ko: g('Item', tok, 'Name'), icon: num(g('Item', tok, 'Icon')) };
    const L = byCost.get(tok);
    // 교환처: NPC 가 있는 상점 중 그 우상 전용(받는 것이 모두 이 우상 무기) 상점
    const shops = [...new Set(L.map(x => x.shop))];
    for (const s of shops) {
      const ns = shopNpcs(s); if (!ns.length) continue;
      o.shop = { id: +s, ko: g('SpecialShop', s, 'Name') };
      o.npc = ns.map(n => Object.assign({ id: n, ko: g('ENpcResident', n, 'Singular'), title: g('ENpcResident', n, 'Title') || '' }, npcAt(n) || {}))[0];
      break;
    }
    const seen = new Set();
    for (const x of L) {
      if (seen.has(x.it)) continue; seen.add(x.it);
      const it = x.it, js = jobsOf(g('Item', it, 'ClassJobCategory'));
      const sub = g('Item', it, 'EquipSlotCategory') === '2';
      for (const j of js) o.items.push({
        id: it, ko: g('Item', it, 'Name'), icon: num(g('Item', it, 'Icon')), il: num(g('Item', it, 'Level{Item}')), lv: num(g('Item', it, 'Level{Equip}')),
        job: j, sub: sub ? 1 : undefined, mat: num(g('Item', it, 'MateriaSlotCount')), dye: num(g('Item', it, 'DyeCount')),
        nt: g('Item', it, 'IsUntradable') === 'True' ? 1 : undefined, un: g('Item', it, 'IsUnique') === 'True' ? 1 : undefined,
        look: fs.existsSync(path.join(ROOT, 'assets/ult', it + '.webp')) ? 1 : undefined
      });
    }
    o.items.sort((a, b) => JOBS.indexOf(a.job) - JOBS.indexOf(b.job) || (a.sub || 0) - (b.sub || 0));
  }
  const has = new Set(o.items.map(x => x.job));
  o.none = JOBS.filter(j => !has.has(j));
  out.push(o);
}
fs.writeFileSync(OUT, JSON.stringify({ v: 1, ult: out }) + '\n');
for (const o of out) console.log(`${o.ko} · ${o.exp} · Lv${o.lv} IL${o.il} · 우상 ${o.token ? o.token.ko : '-'} · 무기 ${new Set(o.items.map(x => x.id)).size}개 · 직업 ${new Set(o.items.map(x => x.job)).size}개 · 교환 ${o.npc ? o.npc.ko + ' ' + (o.npc.place || '?') : '-'} · 사진 ${o.items.filter(x => x.look).length}/${o.items.length}`);
console.log('→', path.relative(ROOT, OUT));
