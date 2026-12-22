#!/usr/bin/env node
/* tools/tribe-build.js — 우호부족 정리 데이터(data/tribe/tribe.json) 만들기
 *
 *   node tools/tribe-build.js <자료 폴더>
 *
 * 자료 폴더가 비어 있으면 한섭 게임 데이터 CSV 를 받아 둔다 (curl · UA Mozilla/5.0).
 *   https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/<시트>.csv
 * 받은 파일은 믿지 않는 자료로 다룬다: 숫자 칸은 숫자로만 읽고, 글은 이름 칸에서만 가져온다.
 *
 * 쓰는 시트: BeastTribe · BeastReputationRank · ExVersion · Quest · Level · Map · PlaceName ·
 *           ENpcResident · ENpcBase · Item · ItemAction · ItemUICategory · SpecialShop ·
 *           ClassJobCategory · JournalGenre · JournalCategory
 *
 * 칸 번호는 한섭 시트의 실제 값으로 맞춘 것 (머리줄 이름이 한 칸씩 밀린 시트가 있음 — 아래 check() 로 확인).
 *   BeastTribe : 머리줄이 9번부터 한 칸 밀림 → 9 Level · 10 CurrencyItem · 11 DisplayOrder · 12 Name
 *   Quest      : 1~49 는 머리줄 그대로 · 뒤쪽은 밀림 → 1642 PlaceName · 1643 JournalGenre · 1645 Icon
 *
 * 만드는 것: 부족마다 이름 · 확장팩 · 최대 우호도 · 화폐 · 첫 퀘스트(받는 사람 · 곳 · 좌표 · 레벨) ·
 *   선행 퀘스트 줄(메인 퀘스트에 닿으면 멈춤) · 우호도 퀘스트 · 반복 퀘스트 수 · 반복 퀘스트 받는 곳 ·
 *   화폐 교환 상인 · 교환품(화폐로 사는 것: 이름 · 아이콘 · 값 · 필요한 퀘스트).
 * 지어내지 않는다: 시트에서 못 찾은 칸은 비워 둔다.
 */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');

const DIR = process.argv[2];
if (!DIR) { console.error('사용법: node tools/tribe-build.js <자료 폴더>'); process.exit(1); }
const BASE = 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/';
const SHEETS = ['BeastTribe', 'BeastReputationRank', 'ExVersion', 'Quest', 'Level', 'Map', 'PlaceName', 'ENpcResident', 'ENpcBase',
  'Item', 'ItemAction', 'ItemUICategory', 'SpecialShop', 'ClassJobCategory', 'JournalGenre', 'JournalCategory'];
fs.mkdirSync(DIR, { recursive: true });
for (const s of SHEETS) {
  const f = path.join(DIR, s + '.csv');
  if (fs.existsSync(f) && fs.statSync(f).size > 0) continue;
  console.log('받는 중', s);
  execFileSync('curl', ['-sSfL', '-A', 'Mozilla/5.0', '-o', f, BASE + s + '.csv'], { stdio: 'inherit' });
}

/* ---------- CSV ---------- */
function csv(name) {
  const t = fs.readFileSync(path.join(DIR, name + '.csv'), 'utf8').replace(/^\uFEFF/, '');
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; continue; }
    if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; } else if (c === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; } else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const head = rows[1] || [];
  const body = rows.slice(3); // 머리 3줄: key · 이름 · 형식
  const map = new Map(); for (const r of body) if (r[0] !== '' && /^\d+$/.test(r[0])) map.set(+r[0], r);
  return { head, map };
}
const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
// 게임 글꼴 아이콘(개인 영역 글자) · 앞뒤 빈칸 지우기
const txt = v => String(v == null ? '' : v).replace(/[\uE000-\uF8FF]/g, '').replace(/\s+/g, ' ').trim();
function check(cond, msg) { if (!cond) { console.error('칸 확인 실패:', msg); process.exit(2); } }

const BT = csv('BeastTribe').map, BRR = csv('BeastReputationRank').map, EXV = csv('ExVersion').map;
const QS = csv('Quest'), Q = QS.map;
const LV = csv('Level').map, MP = csv('Map').map, PN = csv('PlaceName').map, NR = csv('ENpcResident').map;
const IT = csv('Item').map, IA = csv('ItemAction').map, IUC = csv('ItemUICategory').map;
const SS = csv('SpecialShop'), CJC = csv('ClassJobCategory').map, JG = csv('JournalGenre').map, JC = csv('JournalCategory').map;

/* ---------- 칸 번호 (실제 값으로 확인) ---------- */
const B = { minLv: 2, iconRep: 4, icon: 5, maxRank: 6, exp: 7, inter: 8, level: 9, cur: 10, order: 11, name: 12, rel: 20 };
check(num(BT.get(1)[B.cur]) === 21076 && txt(IT.get(21076)[10]) === '아말쟈 강철도화', 'BeastTribe 화폐 칸');
check(/^아말쟈/.test(txt(BT.get(1)[B.name])) && num(BT.get(6)[B.maxRank]) === 8, 'BeastTribe 이름 · 최대 우호도 칸');
const QC = { name: 1, exp: 3, cjc: 4, lv: 5, prev: [10, 11, 12, 13], bt: 32, rank: 33, issuer: 40, loc: 41, rep: 44, place: 1642, genre: 1643, icon: 1645 };
check(QS.head[QC.bt] === 'BeastTribe' && QS.head[QC.issuer] === 'Issuer{Start}' && QS.head[QC.prev[0]] === 'PreviousQuest[0]', 'Quest 앞쪽 칸 이름');
check(num(Q.get(66754)[QC.bt]) === 1 && num(Q.get(66217)[QC.loc]) === 4148862 && num(Q.get(66217)[QC.prev[0]]) === 66047, 'Quest 앞쪽 칸 값');
check(num(Q.get(70495)[QC.genre]) === 13 && num(Q.get(66754)[QC.genre]) === 40 && num(Q.get(70495)[QC.icon]) === 101342, 'Quest 뒤쪽 칸(JournalGenre · Icon)');
const IC = { name: 10, icon: 11, uic: 16, action: 31 };
check(num(IT.get(21076)[IC.icon]) === 65050 && num(IT.get(16800)[IC.uic]) === 94 && num(IT.get(16800)[IC.action]) === 2235, 'Item 칸');
check(num(IA.get(2235)[5]) === 25183, 'ItemAction 종류 칸');
// Level: 1 X · 3 Z(지도 세로) · 6 Type · 7 Object · 8 Map / Map: 7 Id · 8 SizeFactor · 9 OffsetX · 10 OffsetY · 11 Region · 12 PlaceName
check(MP.get(2)[7] === 'f1t1/00' && num(MP.get(2)[8]) === 200 && num(MP.get(2)[12]) === 52, 'Map 칸');

// SpecialShop: 머리줄 이름으로 칸 찾기 + 아말쟈 상점(1769627) 0번 줄로 확인
const SH = {}; SS.head.forEach((n, i) => { if (n) SH[n] = i; });
const sCol = (f, i, s) => SH[s == null ? `${f}[${i}]` : `${f}[${i}][${s}]`];
{
  const r = SS.map.get(1769627);
  check(r && num(r[sCol('Item{Receive}', 0, 0)]) === 13582 && num(r[sCol('Item{Cost}', 0, 0)]) === 21076 && num(r[sCol('Count{Cost}', 0, 0)]) === 3, 'SpecialShop 칸');
  check(num(r[sCol('Quest{Item}', 18)]) === 66757 && num(r[sCol('Item{Receive}', 18, 0)]) === 43957, 'SpecialShop 퀘스트 칸');
}

/* ---------- 도움 함수 ---------- */
const placeName = id => { const r = PN.get(num(id)); return r ? txt(r[1]) : ''; };
const npcName = id => { const r = NR.get(num(id)); return r ? txt(r[1]) : ''; };
function coord(v, off, sf) { const s = sf / 100; return Math.round(((41 / s) * (((v + off) * s + 1024) / 2048) + 1) * 10) / 10; }
function levelPlace(levelId) {
  const l = LV.get(num(levelId)); if (!l) return null;
  const m = MP.get(num(l[8])); if (!m) return null;
  const sf = num(m[8]) || 100;
  const o = { z: placeName(m[12]), r: placeName(m[11]), x: coord(num(l[1]), num(m[9]), sf), y: coord(num(l[3]), num(m[10]), sf), map: txt(m[7]), sf };
  const sub = placeName(m[13]); if (sub) o.sub = sub;
  if (!o.z) return null;
  return o;
}
// NPC 가 서 있는 곳 (Level Type 8 · Object = NPC)
const NPC_LV = new Map();
for (const [id, l] of LV) if (num(l[6]) === 8) { const o = num(l[7]); if (!NPC_LV.has(o)) NPC_LV.set(o, []); NPC_LV.get(o).push(id); }
function npcPlace(npc, prefLevel) {
  const nm = npcName(npc); if (!nm) return null;
  const p = prefLevel ? levelPlace(prefLevel) : null;
  const ids = NPC_LV.get(num(npc)) || [];
  const pl = p || (ids.length ? levelPlace(Math.min(...ids)) : null);
  return pl ? Object.assign({ npc: nm }, pl) : { npc: nm };
}
const isMsq = qid => { const q = Q.get(qid); if (!q) return false; const g = JG.get(num(q[QC.genre])); if (!g) return false; const c = JC.get(num(g[2])); return !!c && (num(c[4]) === 0 || num(c[4]) === 1); };
const cjcName = id => { const r = CJC.get(num(id)); return r ? txt(r[1]) : ''; };
function questObj(qid, withPlace) {
  const q = Q.get(qid); if (!q) return null;
  const o = { id: qid, n: txt(q[QC.name]), lv: num(q[QC.lv]) };
  const c = cjcName(q[QC.cjc]); if (c) o.cj = c;
  if (withPlace) { const p = npcPlace(q[QC.issuer], q[QC.loc]); if (p) o.at = p; }
  return o;
}
const prevOf = q => QC.prev.map(i => num(q[i])).filter(x => x && Q.has(x));

/* ---------- 부족 ---------- */
const RANKS = [...BRR].filter(([id]) => id > 0).sort((a, b) => a[0] - b[0]).map(([id, r]) => ({ id, n: txt(r[2]), a: txt(r[3]) }));
const EXP = [...EXV].sort((a, b) => a[0] - b[0]).map(([, r]) => txt(r[1]));
const qByTribe = new Map();
for (const [id, q] of Q) { const b = num(q[QC.bt]); if (!b) continue; if (!qByTribe.has(b)) qByTribe.set(b, []); qByTribe.get(b).push([id, q]); }

// 상점: 화폐 → 상점 id 목록 · 상점 → 파는 NPC
const curTribe = new Map(); for (const [id, r] of BT) if (id && num(r[B.cur])) curTribe.set(num(r[B.cur]), id);
const shopsOf = new Map();
for (const [sid, r] of SS.map) {
  let hit = 0;
  for (let i = 0; i < 60; i++) for (let s = 0; s < 3; s++) { const c = num(r[sCol('Item{Cost}', i, s)]); if (curTribe.has(c)) hit = curTribe.get(c); }
  if (hit) { if (!shopsOf.has(hit)) shopsOf.set(hit, []); shopsOf.get(hit).push(sid); }
}
const shopNpc = new Map();
{
  const want = new Set([].concat(...shopsOf.values()));
  for (const [npc, r] of csv('ENpcBase').map) for (let i = 3; i <= 34; i++) { const v = num(r[i]); if (want.has(v)) { if (!shopNpc.has(v)) shopNpc.set(v, []); if (!shopNpc.get(v).includes(npc)) shopNpc.get(v).push(npc); } }
}
const KIND = { 1322: 'm', 853: 'p', 25183: 'o', 29459: 'pt' }; // 탈것 · 꼬마 친구 · 오케스트리온 · 초상화
function itemKind(it) {
  const a = IA.get(num(it[IC.action])), t = a ? num(a[5]) : 0;
  if (KIND[t]) return KIND[t];
  if (num(it[IC.uic]) === 81) return 'p';
  if (num(it[IC.uic]) === 94) return 'o';
  return '';
}

const tribes = [];
const stat = { tribes: 0, first: 0, firstAt: 0, pre: 0, dailyAt: 0, vendors: 0, rewards: 0, rewardQuest: 0, mounts: 0, minions: 0 };
for (const [id, r] of [...BT].filter(([id]) => id > 0).sort((a, b) => num(a[1][B.exp]) - num(b[1][B.exp]) || num(a[1][B.order]) - num(b[1][B.order]))) {
  const full = txt(r[B.name]); if (!full) continue;
  const cur = num(r[B.cur]), ci = IT.get(cur);
  const T = { id, n: full, s: full.split(':')[0].trim(), x: num(r[B.exp]), mr: num(r[B.maxRank]), ic: num(r[B.icon]) };
  if (ci) T.cur = { id: cur, n: txt(ci[IC.name]), ic: num(ci[IC.icon]) };
  const QL = qByTribe.get(id) || [];
  const rep = QL.filter(([, q]) => q[QC.rep] === 'True'), story = QL.filter(([, q]) => q[QC.rep] !== 'True');
  // 첫 퀘스트: 반복 아닌 부족 퀘스트 가운데 선행이 부족 퀘스트가 아닌 것 (우호도 낮은 순 → 번호 순)
  const inTribe = new Set(QL.map(([qid]) => qid));
  const roots = story.filter(([, q]) => !prevOf(q).some(p => inTribe.has(p))).sort((a, b) => num(a[1][QC.rank]) - num(b[1][QC.rank]) || a[0] - b[0]);
  if (roots.length) {
    const fq = roots[0][0]; T.first = questObj(fq, true); stat.first++; if (T.first.at && T.first.at.z) stat.firstAt++;
    // 선행 퀘스트 줄: 첫 선행부터 거슬러 올라감 (메인 퀘스트를 만나면 그 퀘스트까지 넣고 멈춤 · 최대 25개)
    const chain = []; const seen = new Set([fq]); let cur2 = prevOf(Q.get(fq));
    while (cur2.length && chain.length < 25) {
      const p = cur2[0]; if (seen.has(p)) break; seen.add(p);
      const o = questObj(p, true); if (!o) break;
      if (isMsq(p)) { o.msq = 1; chain.push(o); break; }
      if (cur2.length > 1) o.more = cur2.slice(1).map(x => txt(Q.get(x)[QC.name])).filter(Boolean);
      chain.push(o); cur2 = prevOf(Q.get(p));
    }
    if (chain.length) { T.pre = chain; stat.pre++; }
  }
  // 우호도 퀘스트 (반복 아님) — 필요한 우호도 순
  T.st = story.sort((a, b) => num(a[1][QC.rank]) - num(b[1][QC.rank]) || a[0] - b[0]).map(([qid, q]) => { const o = { id: qid, n: txt(q[QC.name]), rk: num(q[QC.rank]) }; return o; });
  // 반복 퀘스트: 수 · 우호도별 수 · 받는 곳(가장 많이 주는 사람)
  if (rep.length) {
    T.dn = rep.length;
    const byRank = {}; rep.forEach(([, q]) => { const k = num(q[QC.rank]); byRank[k] = (byRank[k] || 0) + 1; }); T.dr = byRank;
    const cj = [...new Set(rep.map(([, q]) => cjcName(q[QC.cjc])).filter(Boolean))]; if (cj.length) T.cj = cj;
    const cnt = new Map(); rep.forEach(([, q]) => { const k = num(q[QC.issuer]) + ':' + num(q[QC.loc]); cnt.set(k, (cnt.get(k) || 0) + 1); });
    const top = [...cnt].sort((a, b) => b[1] - a[1])[0];
    if (top) { const [npc, loc] = top[0].split(':').map(Number); const p = npcPlace(npc, loc); if (p) { T.dg = p; if (p.z) stat.dailyAt++; } }
  }
  // 화폐 상점 · 상인 · 교환품
  const shops = shopsOf.get(id) || [], vend = [], rw = [], seenItem = new Set();
  for (const sid of shops) {
    for (const npc of shopNpc.get(sid) || []) { const p = npcPlace(npc); if (p && !vend.some(v => v.npc === p.npc && v.z === p.z)) vend.push(p); }
    const s = SS.map.get(sid);
    for (let i = 0; i < 60; i++) {
      const iid = num(s[sCol('Item{Receive}', i, 0)]); if (!iid) continue;
      const costs = [0, 1, 2].map(k => [num(s[sCol('Item{Cost}', i, k)]), num(s[sCol('Count{Cost}', i, k)])]).filter(([c, n]) => c && n);
      const mine = costs.find(([c]) => c === cur); if (!mine) continue;
      const it = IT.get(iid); if (!it || !txt(it[IC.name])) continue;
      const key = iid + ':' + mine[1]; if (seenItem.has(key)) continue; seenItem.add(key);
      const o = { i: iid, n: txt(it[IC.name]), ic: num(it[IC.icon]), c: mine[1] };
      const cnt2 = num(s[sCol('Count{Receive}', i, 0)]); if (cnt2 > 1) o.q = cnt2;
      const other = costs.filter(([c]) => c !== cur).map(([c, n]) => { const x = IT.get(c); return x ? { n: txt(x[IC.name]), ic: num(x[IC.icon]), c: n } : null; }).filter(Boolean);
      if (other.length) o.oc = other;
      const k = itemKind(it); if (k) o.k = k;
      const uc = IUC.get(num(it[IC.uic])); if (uc && txt(uc[1])) o.u = txt(uc[1]);
      const gq = num(s[sCol('Quest{Item}', i)]);
      if (gq && Q.has(gq)) { o.gq = txt(Q.get(gq)[QC.name]); const rk = num(Q.get(gq)[QC.rank]); if (num(Q.get(gq)[QC.bt]) === id && rk) o.gr = rk; stat.rewardQuest++; }
      rw.push(o);
    }
  }
  if (vend.length) { T.v = vend; stat.vendors++; }
  // 탈것 · 꼬마 친구 먼저, 그다음 상점 순서 그대로
  const pri = o => (o.k === 'm' ? 0 : o.k === 'p' ? 1 : 2);
  T.rw = rw.map((o, i) => [o, i]).sort((a, b) => pri(a[0]) - pri(b[0]) || a[1] - b[1]).map(a => a[0]);
  stat.rewards += rw.length; stat.mounts += rw.filter(o => o.k === 'm').length; stat.minions += rw.filter(o => o.k === 'p').length;
  tribes.push(T); stat.tribes++;
}

const out = { v: 1, X: EXP, R: RANKS, T: tribes };
const dst = path.join(__dirname, '..', 'data', 'tribe', 'tribe.json');
fs.mkdirSync(path.dirname(dst), { recursive: true });
fs.writeFileSync(dst, JSON.stringify(out));
console.log(JSON.stringify(stat), 'bytes', fs.statSync(dst).size);
