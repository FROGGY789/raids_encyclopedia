#!/usr/bin/env node
/* tools/tribe-build.js — 우호부족 정리 데이터(data/tribe/tribe.json) 만들기
 *
 *   node tools/tribe-build.js <자료 폴더>
 *
 * 자료 폴더가 비어 있으면 한섭 게임 데이터 CSV 를 받아 둔다 (curl · UA Mozilla/5.0).
 *   https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/<시트>.csv
 * 받은 파일은 믿지 않는 자료로 다룬다: 숫자 칸은 숫자로만 읽고, 글은 이름 칸에서만 가져온다.
 *
 * 쓰는 시트: BeastTribe · BeastReputationRank · BeastRankBonus · ExVersion · Quest · QuestClassJobReward ·
 *           Level · Map · PlaceName · ENpcResident · ENpcBase · Item · ItemAction · ItemUICategory ·
 *           SpecialShop · GilShop · GilShopItem · TopicSelect · PreHandler · ClassJobCategory ·
 *           JournalGenre · JournalCategory · TomestonesItem · Emote · Title · Achievement
 *
 * 칸 번호는 한섭 시트의 실제 값으로 맞춘 것 (머리줄 이름이 한 칸씩 밀린 시트가 있음 — 아래 check() 로 확인).
 *   BeastTribe : 머리줄이 9번부터 한 칸 밀림 → 9 Level · 10 CurrencyItem · 11 DisplayOrder · 12 Name
 *   Quest      : 1~49 는 머리줄 그대로 · 뒤쪽은 128칸 밀림 → 1571 길 · 1574~1579 크리스탈 보상 · 1580 보상 종류 ·
 *                1581~1594 아이템 보상 · 1609~1618 선택 보상 · 1629 감정 표현 · 1639/1640 석판 · 1641 우호도 ·
 *                1642 PlaceName · 1643 JournalGenre · 1645 Icon
 *   GilShopItem · QuestClassJobReward : 줄 번호가 「번호.작은번호」 꼴 (sub() 로 읽음)
 *
 * 만드는 것: 부족마다 이름 · 확장팩 · 최대 우호도 · 화폐 · 첫 퀘스트(받는 사람 · 곳 · 좌표 · 레벨) ·
 *   선행 퀘스트 줄(메인 퀘스트에 닿으면 멈춤) · 우호도 퀘스트 · 반복 퀘스트 수 · 반복 퀘스트 받는 곳 ·
 *   교환 상인 · 교환품 전부(화폐 상점 + 길 상점: 값 · 화폐 · 개수 · 종류 · 살 수 있는 우호도 단계) ·
 *   퀘스트 보상(반복 퀘스트 단계별 화폐 · 우호도 · 석판 · 아이템 / 우호도 퀘스트 한 번 보상 / 업적 칭호) ·
 *   최고 단계에 닿는 길 · 확장팩별 외전(맹우) 퀘스트 줄(순서 · 받는 곳 · 조건 · 보상).
 * 지어내지 않는다: 시트에서 못 찾은 칸은 비워 둔다.
 *   우호도 단계 = 그 퀘스트를 끝냈을 때의 단계 (다음 우호도 퀘스트가 요구하는 단계 · 마지막은 +1).
 *   외전 퀘스트의 받는 조건은 선행 퀘스트 칸에 적힌 것만 넣는다 (신생 · 창천은 칸이 비어 있어 비워 둠).
 */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');

const DIR = process.argv[2];
if (!DIR) { console.error('사용법: node tools/tribe-build.js <자료 폴더>'); process.exit(1); }
const BASE = 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/';
const SHEETS = ['BeastTribe', 'BeastReputationRank', 'BeastRankBonus', 'ExVersion', 'Quest', 'QuestClassJobReward', 'Level', 'Map', 'PlaceName',
  'ENpcResident', 'ENpcBase', 'Item', 'ItemAction', 'ItemUICategory', 'SpecialShop', 'GilShop', 'GilShopItem', 'TopicSelect', 'PreHandler',
  'ClassJobCategory', 'JournalGenre', 'JournalCategory', 'TomestonesItem', 'Emote', 'Title', 'Achievement'];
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
  const map = new Map(), subs = new Map();
  for (const r of body) {
    if (/^\d+$/.test(r[0])) map.set(+r[0], r);
    else { const m = /^(\d+)\.(\d+)$/.exec(r[0]); if (m) { if (!subs.has(+m[1])) subs.set(+m[1], []); subs.get(+m[1]).push(r); } }
  }
  return { head, map, subs };
}
const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
// 게임 글꼴 아이콘(개인 영역 글자) · 앞뒤 빈칸 지우기
const txt = v => String(v == null ? '' : v).replace(/[\uE000-\uF8FF]/g, '').replace(/\s+/g, ' ').trim();
function check(cond, msg) { if (!cond) { console.error('칸 확인 실패:', msg); process.exit(2); } }

const BT = csv('BeastTribe').map, BRR = csv('BeastReputationRank').map, BRB = csv('BeastRankBonus').map, EXV = csv('ExVersion').map;
const QS = csv('Quest'), Q = QS.map, QCR = csv('QuestClassJobReward').subs;
const LV = csv('Level').map, MP = csv('Map').map, PN = csv('PlaceName').map, NR = csv('ENpcResident').map;
const IT = csv('Item').map, IA = csv('ItemAction').map, IUC = csv('ItemUICategory').map;
const SS = csv('SpecialShop'), GS = csv('GilShop').map, GSI = csv('GilShopItem').subs, TS = csv('TopicSelect').map, PH = csv('PreHandler').map;
const CJC = csv('ClassJobCategory').map, JG = csv('JournalGenre').map, JC = csv('JournalCategory').map;
const TMI = csv('TomestonesItem').map, EM = csv('Emote').map, TI = csv('Title').map, AC = csv('Achievement').map;

/* ---------- 칸 번호 (실제 값으로 확인) ---------- */
// BeastTribe: 3 BeastRankBonus · 8 외전 퀘스트 줄의 마지막 퀘스트(없으면 0)
const B = { minLv: 2, bonus: 3, iconRep: 4, icon: 5, maxRank: 6, exp: 7, allied: 8, level: 9, cur: 10, order: 11, name: 12, rel: 20 };
const IC = { name: 10, icon: 11, fg: 14, uic: 16, slot: 18, price: 26, action: 31 };
check(num(BT.get(1)[B.cur]) === 21076 && txt(IT.get(21076)[IC.name]) === '아말쟈 강철도화', 'BeastTribe 화폐 칸');
check(/^아말쟈/.test(txt(BT.get(1)[B.name])) && num(BT.get(6)[B.maxRank]) === 8, 'BeastTribe 이름 · 최대 우호도 칸');
check(num(BT.get(6)[B.allied]) === 67921 && num(BT.get(8)[B.bonus]) === 2 && num(BT.get(12)[B.allied]) === 0, 'BeastTribe 외전 퀘스트 · 단계 보너스 칸');
// BeastReputationRank: 1 그 단계를 채우는 우호도 · 2 이름 · 3 창천부터 쓰는 이름 (8단계만 다름: 맹우 / 맹약)
check(num(BRR.get(1)[1]) === 150 && num(BRR.get(7)[1]) === 1730 && txt(BRR.get(8)[2]) !== txt(BRR.get(8)[3]) && txt(BRR.get(7)[2]) === txt(BRR.get(7)[3]), 'BeastReputationRank 칸');
// BeastRankBonus: 9 아이템 · 10~17 단계별 개수 (모그리 = 장식용 쿠뽀 열매 1·1·1·2·2·2·3·3)
check(num(BRB.get(2)[9]) === 21080 && num(BRB.get(2)[10]) === 1 && num(BRB.get(2)[17]) === 3, 'BeastRankBonus 칸');
const QC = {
  name: 1, id: 2, exp: 3, cjc: 4, lv: 5, prev: [10, 11, 12, 13], lock: [15, 16], bt: 32, rank: 33, issuer: 40, loc: 41, rep: 44,
  ins: 51, gil: 1571, cat: 1574, catN: 1577, rtype: 1580, item: 1581, itemN: 1588, opt: 1609, optN: 1614, emote: 1629, tome: 1639, tomeN: 1640, repN: 1641,
  place: 1642, genre: 1643, icon: 1645
};
check(QS.head[QC.bt] === 'BeastTribe' && QS.head[QC.issuer] === 'Issuer{Start}' && QS.head[QC.prev[0]] === 'PreviousQuest[0]' && QS.head[QC.lock[0]] === 'QuestLock[0]' && QS.head[QC.ins] === 'Script{Instruction}[0]', 'Quest 앞쪽 칸 이름');
check(num(Q.get(66754)[QC.bt]) === 1 && num(Q.get(66217)[QC.loc]) === 4148862 && num(Q.get(66217)[QC.prev[0]]) === 66047, 'Quest 앞쪽 칸 값');
check(num(Q.get(70495)[QC.genre]) === 13 && num(Q.get(66754)[QC.genre]) === 40 && num(Q.get(70495)[QC.icon]) === 101342, 'Quest 뒤쪽 칸(JournalGenre · Icon)');
// 보상 칸: 머리줄 이름 + 128 (GilReward 1443 → 1571 …) · 아는 퀘스트로 확인
check(QS.head[QC.gil - 128] === 'GilReward' && QS.head[QC.rtype - 128] === 'ItemRewardType' && QS.head[QC.item - 128] === 'Item{Reward}[0]' && QS.head[QC.itemN - 128] === 'ItemCount{Reward}[0]'
  && QS.head[QC.opt - 128] === 'OptionalItem{Reward}[0]' && QS.head[QC.optN - 128] === 'OptionalItemCount{Reward}[0]' && QS.head[QC.emote - 128] === 'Emote{Reward}'
  && QS.head[QC.tome - 128] === 'Tomestone{Reward}' && QS.head[QC.repN - 128] === 'ReputationReward' && QS.head[QC.cat - 128] === 'Item{Catalyst}[0]', 'Quest 보상 칸 이름');
check(num(Q.get(66758)[QC.item]) === 21072 && num(Q.get(66758)[QC.itemN]) === 1 && num(Q.get(66758)[QC.tome]) === 1 && num(Q.get(66758)[QC.tomeN]) === 5 && num(Q.get(66758)[QC.repN]) === 10, 'Quest 보상 칸 값(반복 퀘스트)');
check(num(Q.get(67009)[QC.gil]) === 3000 && num(Q.get(67009)[QC.item]) === 8562 && num(Q.get(67921)[QC.emote]) === 145 && num(Q.get(70324)[QC.item + 1]) === 41457
  && num(Q.get(67826)[QC.rtype]) === 7 && num(Q.get(67826)[QC.cat]) === 8 && num(Q.get(67826)[QC.catN]) === 20 && num(Q.get(66787)[QC.opt]) === 5672, 'Quest 보상 칸 값(외전 · 모그리 · 선택 보상)');
check(num(IT.get(21076)[IC.icon]) === 65050 && num(IT.get(16800)[IC.uic]) === 94 && num(IT.get(16800)[IC.action]) === 2235, 'Item 칸');
check(num(IT.get(6991)[IC.price]) === 120000 && num(IT.get(15452)[IC.slot]) > 0 && num(IT.get(6686)[IC.fg]) === 14 && num(IT.get(5057)[IC.fg]) === 12 && num(IT.get(5057)[IC.slot]) === 0, 'Item 값 · 장비 칸 · 묶음 칸');
check(num(IA.get(2235)[5]) === 25183 && num(IA.get(num(IT.get(6991)[IC.action]))[5]) === 1322 && num(IA.get(num(IT.get(6984)[IC.action]))[5]) === 853, 'ItemAction 종류 칸');
// Level: 1 X · 3 Z(지도 세로) · 6 Type · 7 Object · 8 Map / Map: 7 Id · 8 SizeFactor · 9 OffsetX · 10 OffsetY · 11 Region · 12 PlaceName
check(MP.get(2)[7] === 'f1t1/00' && num(MP.get(2)[8]) === 200 && num(MP.get(2)[12]) === 52, 'Map 칸');

// SpecialShop: 머리줄 이름으로 칸 찾기 + 아말쟈 상점(1769627) 0번 줄로 확인
const SH = {}; SS.head.forEach((n, i) => { if (n) SH[n] = i; });
const sCol = (f, i, s) => SH[s == null ? `${f}[${i}]` : `${f}[${i}][${s}]`];
{
  const r = SS.map.get(1769627);
  check(r && num(r[sCol('Item{Receive}', 0, 0)]) === 13582 && num(r[sCol('Item{Cost}', 0, 0)]) === 21076 && num(r[sCol('Count{Cost}', 0, 0)]) === 3, 'SpecialShop 칸');
  check(num(r[sCol('Quest{Item}', 18)]) === 66757 && num(r[sCol('Item{Receive}', 18, 0)]) === 43957, 'SpecialShop 퀘스트 칸');
  check(SH['Quest{Unlock}'] > 0 && num(SS.map.get(1770890)[SH['Quest{Unlock}']]) === 70729, 'SpecialShop 상점 여는 퀘스트 칸');
}
// GilShop: 1 이름 · 3 여는 퀘스트 / GilShopItem: 1 아이템 · 5·6 필요한 퀘스트 (값은 Item 의 Price{Mid})
check(num(GS.get(262692)[3]) === 66754 && txt(GS.get(262692)[1]) !== '', 'GilShop 칸');
{
  const r = (GSI.get(262692) || [])[13];
  check(r && r[0] === '262692.13' && num(r[1]) === 6991 && num(r[5]) === 66757 && num(GSI.get(262692)[17][5]) === 67009, 'GilShopItem 칸');
}
// TopicSelect: 5~14 상점 / PreHandler: 3 대상 · 4 여는 퀘스트
check(num(PH.get(3539046)[3]) === 1770285 && [5, 6, 7].every(i => GS.has(num(TS.get(3276805 + 0)[i])) || SS.map.has(num(TS.get(3276805)[i]))), 'PreHandler · TopicSelect 칸');
// QuestClassJobReward: 1 클래스 · 2~5 아이템 · 6~9 개수 / TomestonesItem: 1 아이템 · 3 석판 묶음
check(num(QCR.get(11)[0][2]) === 22525 && num(QCR.get(11)[0][6]) === 1 && num(QCR.get(11)[0][7]) === 20 && num(QCR.get(11)[0][1]) === 9, 'QuestClassJobReward 칸');
check(num(TMI.get(3)[1]) === 28 && num(TMI.get(3)[3]) === 1, 'TomestonesItem 칸');
// Achievement: 2 이름 · 7 칭호 · 14 종류(6 퀘스트 · 15 우호도 단계) · 15 대상 · 16 값 / Title: 1 · 2 / Emote: 1 이름 · 21 아이콘
check(num(AC.get(866)[14]) === 15 && num(AC.get(866)[15]) === 1 && num(AC.get(866)[16]) === 4 && num(AC.get(866)[7]) === 145 && num(AC.get(1627)[14]) === 6 && num(AC.get(1627)[15]) === 67921, 'Achievement 칸');
check(txt(TI.get(145)[1]) !== '' && txt(EM.get(145)[1]) !== '' && num(EM.get(145)[21]) > 0, 'Title · Emote 칸');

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
const hasIns = (q, name) => { for (let i = 0; i < 50; i++) if (q[QC.ins + i] === name) return true; return false; };

/* ---------- 아이템 표 (교환품 · 보상이 함께 씀) ---------- */
// 종류: m 탈것 · p 꼬마 친구 · o 오케스트리온 · pt 초상화 · em 감정 표현 · fa 패션 소품 · tt 카드 · d 염료 · e 장비 · mt 마테리아 · h 가구 · t 재료
const KIND = { 1322: 'm', 853: 'p', 25183: 'o', 29459: 'pt', 2633: 'em', 20086: 'fa', 3357: 'tt' };
function itemKind(it) {
  const a = IA.get(num(it[IC.action])), t = a ? num(a[5]) : 0, u = num(it[IC.uic]), fg = num(it[IC.fg]);
  if (KIND[t]) return KIND[t];
  if (u === 81) return 'p';
  if (u === 94) return 'o';
  if (u === 55) return 'd';
  if (num(it[IC.slot]) > 0) return 'e';
  if (u === 58) return 'mt';
  if (fg === 14) return 'h';
  if (fg === 12) return 't';
  return '';
}
check(txt(IUC.get(55)[1]) === '염료' && txt(IUC.get(58)[1]) === '마테리아' && txt(IUC.get(59)[1]) === '크리스탈', 'ItemUICategory 번호(염료 · 마테리아 · 크리스탈)');
const ITEMS = {}, UCAT = [];
function useItem(id) {
  id = num(id); const it = IT.get(id); if (!it || !txt(it[IC.name])) return 0;
  if (!ITEMS[id]) {
    const un = IUC.get(num(it[IC.uic])) ? txt(IUC.get(num(it[IC.uic]))[1]) : '';
    let ui = -1; if (un) { ui = UCAT.indexOf(un); if (ui < 0) ui = UCAT.push(un) - 1; }
    ITEMS[id] = [txt(it[IC.name]), num(it[IC.icon]), itemKind(it), ui];
  }
  return id;
}
const QNAME = {};
const useQuest = qid => { const q = Q.get(qid); if (!q) return 0; QNAME[qid] = txt(q[QC.name]); return qid; };

/* ---------- 부족 ---------- */
const RANKS = [...BRR].filter(([id]) => id > 0).sort((a, b) => a[0] - b[0]).map(([id, r]) => { const o = { id, n: txt(r[2]), a: txt(r[3]) }; if (num(r[1])) o.q = num(r[1]); return o; });
const TOP = Math.max(...RANKS.map(r => r.id));
const EXP = [...EXV].sort((a, b) => a[0] - b[0]).map(([, r]) => txt(r[1]));
const qByTribe = new Map();
for (const [id, q] of Q) { const b = num(q[QC.bt]); if (!b) continue; if (!qByTribe.has(b)) qByTribe.set(b, []); qByTribe.get(b).push([id, q]); }

/* ---------- 외전(맹우) 퀘스트 줄: 퀘스트 Id 가 BanAll 로 시작 · 일지 묶음(JournalGenre)마다 한 줄 ---------- */
const TOME = new Map(); for (const [, r] of TMI) if (num(r[3])) TOME.set(num(r[3]), num(r[1]));
const achOfQuest = new Map(), achOfTribe = new Map();
for (const [, a] of AC) {
  const ty = num(a[14]), key = num(a[15]); if (!txt(a[2])) continue;
  if (ty === 6) { if (!achOfQuest.has(key)) achOfQuest.set(key, []); achOfQuest.get(key).push(a); }
  if (ty === 15) { if (!achOfTribe.has(key)) achOfTribe.set(key, []); achOfTribe.get(key).push(a); }
}
const titleOf = a => { const t = TI.get(num(a[7])); if (!t) return null; const m = txt(t[1]), f = txt(t[2]); return m ? (f && f !== m ? [m, f] : [m]) : null; };
const itemRef = (id, n) => { const i = useItem(id); return i ? [i, num(n) || 1] : null; };
// 퀘스트 한 번 보상: g 길 · it [[아이템, 개수]] · op 고르는 보상 · em 감정 표현 · ach 업적
function onceReward(qid) {
  const q = Q.get(qid), o = {}; if (!q) return o;
  if (num(q[QC.gil])) o.g = num(q[QC.gil]);
  if (num(q[QC.rtype]) === 1) { const it = []; for (let i = 0; i < 7; i++) { const x = itemRef(q[QC.item + i], q[QC.itemN + i]); if (x && num(q[QC.item + i])) it.push(x); } if (it.length) o.it = it; }
  const op = []; for (let i = 0; i < 5; i++) if (num(q[QC.opt + i])) { const x = itemRef(q[QC.opt + i], q[QC.optN + i]); if (x) op.push(x); } if (op.length) o.op = op;
  const e = EM.get(num(q[QC.emote])); if (num(q[QC.emote]) && e && txt(e[1])) o.em = { n: txt(e[1]), ic: num(e[21]) };
  const ach = (achOfQuest.get(qid) || []).map(a => { const x = { n: txt(a[2]) }; const t = titleOf(a); if (t) x.ti = t; return x; }); if (ach.length) o.ach = ach;
  return o;
}
const LINES = [];
{
  const by = new Map();
  for (const [id, q] of Q) if (/^BanAll/.test(q[QC.id]) && txt(q[QC.name])) { const g = num(q[QC.genre]); if (!by.has(g)) by.set(g, []); by.get(g).push(id); }
  for (const [g, ids] of [...by].sort((a, b) => a[0] - b[0])) {
    ids.sort((a, b) => a - b);
    const gr = JG.get(g), cat = gr ? JC.get(num(gr[2])) : null;
    check(gr && cat && /외전/.test(txt(cat[1])), '외전 퀘스트 일지 묶음 ' + g);
    const inLine = new Set(ids), first = ids.filter(id => !prevOf(Q.get(id)).some(p => inLine.has(p)));
    // 서로 잠긴 첫 퀘스트(총사령부별)는 gc 표시
    const L = { g: txt(gr[4]), c: txt(cat[1]), x: num(Q.get(ids[0])[QC.exp]), lv: num(Q.get(first[0])[QC.lv]), q: [] };
    const cj = cjcName(Q.get(first[0])[QC.cjc]); if (cj) L.cj = cj;
    for (const id of ids) {
      const q = Q.get(id), o = Object.assign(questObj(id, true), onceReward(id)); delete o.cj;
      if (QC.lock.some(i => inLine.has(num(q[i])))) o.gc = 1;
      L.q.push(o);
    }
    // 받는 조건: 첫 퀘스트의 선행 퀘스트 칸에 적힌 부족 퀘스트 (칸이 비었으면 비워 둠)
    const need = []; for (const f of first) for (const p of prevOf(Q.get(f))) { const b = num(Q.get(p)[QC.bt]); if (b && !need.some(n => n.q === p)) need.push({ t: b, q: useQuest(p) }); }
    if (need.length) L.need = need;
    const last = ids[ids.length - 1]; L.end = last;
    if (hasIns(Q.get(last), 'SCREEN_IMAGE_FRIEND_RANKUP')) L.up = 1; // 마지막 퀘스트에 우호도 상승 화면이 있음
    LINES.push(L);
  }
}
const lineOfQuest = new Map(); LINES.forEach((L, i) => L.q.forEach(o => lineOfQuest.set(o.id, i)));

/* ---------- 상점: NPC → 상점 목록 (TopicSelect · PreHandler 를 풀어서) ---------- */
const curTribe = new Map(); for (const [id, r] of BT) if (id && num(r[B.cur])) curTribe.set(num(r[B.cur]), id);
const tribeOfSpec = new Map();
for (const [sid, r] of SS.map) {
  let hit = 0;
  for (let i = 0; i < 60; i++) for (let s = 0; s < 3; s++) { const c = num(r[sCol('Item{Cost}', i, s)]); if (curTribe.has(c)) hit = curTribe.get(c); }
  if (hit) tribeOfSpec.set(sid, hit);
}
function expandShop(v, uq, out, depth) {
  if (!v || depth > 3) return;
  if (GS.has(v)) out.push({ t: 'g', id: v, uq });
  else if (SS.map.has(v)) out.push({ t: 's', id: v, uq });
  else if (TS.has(v)) { for (let i = 5; i <= 14; i++) expandShop(num(TS.get(v)[i]), uq, out, depth + 1); }
  else if (PH.has(v)) expandShop(num(PH.get(v)[3]), num(PH.get(v)[4]) || uq, out, depth + 1);
}
const vendorsOf = new Map(); // 부족 → [{npc, shops}]
for (const [npc, r] of csv('ENpcBase').map) {
  const shops = []; for (let i = 3; i <= 34; i++) expandShop(num(r[i]), 0, shops, 0);
  const tribes = new Set(shops.filter(s => s.t === 's' && tribeOfSpec.has(s.id)).map(s => tribeOfSpec.get(s.id)));
  for (const t of tribes) { if (!vendorsOf.has(t)) vendorsOf.set(t, []); vendorsOf.get(t).push({ npc, shops }); }
}

const tribes = [];
const stat = { tribes: 0, first: 0, firstAt: 0, pre: 0, dailyAt: 0, vendors: 0, shops: 0, rows: 0, gilRows: 0, curRows: 0, rowRank: 0, rowAllied: 0, rowNoGate: 0, rowOtherGate: 0, mounts: 0, minions: 0, dailyTiers: 0, lines: LINES.length };
const CRAFT = new Set([9, 10, 11, 12, 13, 14, 15, 16]), GATHER = new Set([17, 18, 19]); // ClassJobCategory 한 클래스짜리 줄
check(cjcName(9) === '목수' && cjcName(16) === '요리사' && cjcName(17) === '광부' && cjcName(19) === '어부' && cjcName(33) === '제작자' && cjcName(32) === '채집가', 'ClassJobCategory 번호(제작 · 채집 클래스)');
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
  // 우호도 퀘스트 (반복 아님) — 필요한 우호도 순 · 끝냈을 때의 단계(to) · 한 번 보상
  story.sort((a, b) => num(a[1][QC.rank]) - num(b[1][QC.rank]) || a[0] - b[0]);
  const rks = [...new Set(story.map(([, q]) => num(q[QC.rank])))].sort((a, b) => a - b);
  const after = rk => { const i = rks.indexOf(rk); return i >= 0 && i + 1 < rks.length ? rks[i + 1] : rk + 1; };
  T.st = story.map(([qid, q]) => Object.assign({ id: qid, n: txt(q[QC.name]), rk: num(q[QC.rank]), to: after(num(q[QC.rank])) }, onceReward(qid)));
  check(!story.length || Math.max(...T.st.map(o => o.to)) === T.mr, full + ' 우호도 퀘스트로 닿는 단계 = 최대 우호도');
  // 우호도 단계 업적 (칭호가 붙은 것 포함)
  const ach = (achOfTribe.get(id) || []).map(a => { const o = { rk: num(a[16]), n: txt(a[2]) }; const t = titleOf(a); if (t) o.ti = t; return o; }).sort((a, b) => a.rk - b.rk);
  if (ach.length) T.ach = ach;
  // 최고 단계에 닿는 길: 우호도 퀘스트로 닿으면 그 퀘스트 · 아니면 외전 퀘스트 줄(마지막 퀘스트에 우호도 상승 화면이 있을 때만)
  T.top = TOP;
  let li = -1;
  if (num(r[B.allied])) li = lineOfQuest.has(num(r[B.allied])) ? lineOfQuest.get(num(r[B.allied])) : -1;
  else if (T.mr < TOP) li = LINES.findIndex(L => L.x === T.x);
  if (li >= 0) { T.al = li; (LINES[li].tr = LINES[li].tr || []).push(id); }
  if (T.mr >= TOP) { const f = T.st.filter(o => o.to === TOP).pop(); if (f) T.tq = f.id; }
  else if (li >= 0 && LINES[li].up) T.ta = 1;
  // 반복 퀘스트: 수 · 우호도별 수 · 받는 곳(가장 많이 주는 사람) · 단계별 보상
  if (rep.length) {
    T.dn = rep.length;
    const byRank = {}; rep.forEach(([, q]) => { const k = num(q[QC.rank]); byRank[k] = (byRank[k] || 0) + 1; }); T.dr = byRank;
    const cj = [...new Set(rep.map(([, q]) => cjcName(q[QC.cjc])).filter(Boolean))]; if (cj.length) T.cj = cj;
    const cnt = new Map(); rep.forEach(([, q]) => { const k = num(q[QC.issuer]) + ':' + num(q[QC.loc]); cnt.set(k, (cnt.get(k) || 0) + 1); });
    const top = [...cnt].sort((a, b) => b[1] - a[1])[0];
    if (top) { const [npc, loc] = top[0].split(':').map(Number); const p = npcPlace(npc, loc); if (p) { T.dg = p; if (p.z) stat.dailyAt++; } }
    T.dq = dailyTiers(rep, cur, id);
    const gl = rep.map(([, q]) => num(q[QC.gil])).filter(Boolean); if (gl.length) T.dgl = [Math.min(...gl), Math.max(...gl)];
    stat.dailyTiers += T.dq.length;
  }
  // 상인 · 상점 · 교환품 전부
  const vend = [], sh = [], rw = [], seenShop = new Set();
  for (const V of vendorsOf.get(id) || []) {
    const p = npcPlace(V.npc); if (p && !vend.some(v => v.npc === p.npc && v.z === p.z)) vend.push(p);
    for (const S of V.shops) {
      if (seenShop.has(S.id)) continue; seenShop.add(S.id);
      if (S.t === 's' && tribeOfSpec.get(S.id) !== id) continue;
      const si = sh.length, rows = S.t === 'g' ? gilRows(S, id, after) : specRows(S, id, cur, after);
      if (!rows.length) continue;
      const nm = txt(S.t === 'g' ? GS.get(S.id)[1] : SS.map.get(S.id)[1]);
      const o = { n: nm }; if (S.t === 'g') o.g = 1; sh.push(o);
      rows.forEach(x => { x.s = si; rw.push(x); });
    }
  }
  if (vend.length) { T.v = vend; stat.vendors++; }
  if (sh.length) T.sh = sh;
  T.rw = rw;
  stat.shops += sh.length; stat.rows += rw.length; stat.gilRows += rw.filter(o => o.g).length; stat.curRows += rw.filter(o => !o.g).length;
  stat.rowRank += rw.filter(o => o.rk).length; stat.rowAllied += rw.filter(o => o.al != null).length; stat.rowNoGate += rw.filter(o => !o.gq).length; stat.rowOtherGate += rw.filter(o => o.gq && !o.rk && o.al == null).length;
  stat.mounts += rw.filter(o => ITEMS[o.i][2] === 'm').length; stat.minions += rw.filter(o => ITEMS[o.i][2] === 'p').length;
  tribes.push(T); stat.tribes++;
}

// 살 수 있는 조건: 줄마다 적힌 퀘스트 → 없으면 상점을 여는 퀘스트. 부족 퀘스트면 끝냈을 때의 단계(rk), 외전 퀘스트면 줄 번호(al)
function gateOf(o, qid, tribe, after) {
  if (!qid || !Q.has(qid)) return;
  const q = Q.get(qid); o.gq = useQuest(qid);
  if (num(q[QC.bt]) === tribe && q[QC.rep] !== 'True') o.rk = after(num(q[QC.rank]));
  else if (lineOfQuest.has(qid)) {
    const li = lineOfQuest.get(qid), L = LINES[li]; o.al = li;
    const t = BT.get(tribe); if (L.end === qid && L.up && num(t[B.maxRank]) < TOP) o.rk = TOP; // 외전 줄 끝 = 최고 단계가 되는 부족
  }
}
function gilRows(S, tribe, after) {
  const out = [], shopQ = num(GS.get(S.id)[3]) || S.uq;
  for (const r of GSI.get(S.id) || []) {
    const i = useItem(r[1]); if (!i) continue;
    const o = { i, c: num(IT.get(i)[IC.price]), g: 1 };
    gateOf(o, num(r[5]) || num(r[6]) || shopQ, tribe, after);
    if (num(r[5]) && num(r[6]) && Q.has(num(r[6]))) o.gq2 = useQuest(num(r[6]));
    out.push(o);
  }
  return out;
}
function specRows(S, tribe, cur, after) {
  const out = [], s = SS.map.get(S.id), shopQ = num(s[SH['Quest{Unlock}']]) || S.uq, seen = new Set();
  for (let k = 0; k < 60; k++) {
    const i = useItem(s[sCol('Item{Receive}', k, 0)]); if (!i) continue;
    const costs = [0, 1, 2].map(j => [num(s[sCol('Item{Cost}', k, j)]), num(s[sCol('Count{Cost}', k, j)])]).filter(([c, n]) => c && n);
    const mine = costs.find(([c]) => c === cur);
    const key = i + ':' + costs.map(c => c.join('x')).join('+'); if (seen.has(key)) continue; seen.add(key);
    const o = { i }; if (mine) o.c = mine[1];
    const n = num(s[sCol('Count{Receive}', k, 0)]); if (n > 1) o.q = n;
    const other = costs.filter(([c]) => c !== cur).map(([c, n2]) => { const x = useItem(c); return x ? [x, n2] : null; }).filter(Boolean);
    if (other.length) o.oc = other;
    if (!mine && !other.length) continue;
    gateOf(o, num(s[sCol('Quest{Item}', k)]) || shopQ, tribe, after);
    out.push(o);
  }
  return out;
}
// 반복 퀘스트 보상을 우호도 단계별로 묶음 (같은 내용이 이어지는 단계는 한 줄로)
//   rep 우호도 [작은 값, 큰 값] · cur 화폐 개수 [작은, 큰] · cb 화폐가 지금 단계에 따라 달라질 때 단계별 개수 · tm 석판 [아이템, 개수]
//   it [{i 아이템 | u 분류 이름(여러 종류) + ic, c [작은, 큰], k 1 = 일부 퀘스트만, w 클래스 묶음}] · op 고르는 보상 {u 분류, k 고르는 가짓수, c, m 종류 수, n 1 = 일부 퀘스트만} · n 퀘스트 수
function dailyTiers(rep, cur, tribe) {
  const byRank = new Map();
  for (const [, q] of rep) { const k = num(q[QC.rank]); if (!byRank.has(k)) byRank.set(k, []); byRank.get(k).push(q); }
  const mm = a => [Math.min(...a), Math.max(...a)];
  const tiers = [];
  for (const rk of [...byRank.keys()].sort((a, b) => a - b)) {
    const qs = byRank.get(rk), o = { n: qs.length };
    const reps = qs.map(q => num(q[QC.repN])).filter(Boolean); if (reps.length === qs.length) o.rep = mm(reps);
    const curN = [], agg = new Map(), tomes = new Map(); let cb = null; const ops = [];
    const add = (id, n, w) => {
      const it = IT.get(num(id)); if (!it || !txt(it[IC.name]) || !num(n)) return;
      if (num(id) === cur) return;
      const cat = num(it[IC.uic]) === 59; // 크리스탈 종류는 퀘스트 · 클래스마다 달라서 분류로 묶음
      const key = (cat ? 'u59' : 'i' + num(id)) + '|' + (w || '');
      if (!agg.has(key)) agg.set(key, { o: cat ? { u: txt(IUC.get(59)[1]), ic: num(IUC.get(59)[2]) } : { i: useItem(id) }, c: [], qs: new Set(), w });
      const a = agg.get(key); a.c.push(num(n)); return a;
    };
    qs.forEach((q, qi) => {
      const ty = num(q[QC.rtype]); let cn = 0;
      for (let i = 0; i < 3; i++) { const a = add(q[QC.cat + i], q[QC.catN + i], ''); if (a) a.qs.add(qi); }
      if (ty === 1) {
        for (let i = 0; i < 7; i++) { if (num(q[QC.item + i]) === cur) cn += num(q[QC.itemN + i]); else { const a = add(q[QC.item + i], q[QC.itemN + i], ''); if (a) a.qs.add(qi); } }
      } else if (ty === 6) { // 클래스마다 다른 보상 (QuestClassJobReward)
        const rows = QCR.get(num(q[QC.item])) || []; let cmin = Infinity;
        for (const r of rows) {
          const cl = num(r[1]), w = CRAFT.has(cl) ? cjcName(33) : GATHER.has(cl) ? cjcName(32) : cjcName(cl); let c1 = 0;
          for (let i = 0; i < 4; i++) { if (num(r[2 + i]) === cur) c1 += num(r[6 + i]); else { const a = add(r[2 + i], r[6 + i], w); if (a) a.qs.add(qi); } }
          cmin = Math.min(cmin, c1);
        }
        cn = Number.isFinite(cmin) ? cmin : 0;
      } else if (ty === 7) { // 지금 우호도 단계에 따라 개수가 달라지는 보상 (BeastRankBonus)
        const b = BRB.get(num(q[QC.item]));
        if (b && num(b[9]) === cur) { cb = []; for (let i = 0; i < 8; i++) cb.push(num(b[10 + i])); cn = cb[0]; }
      }
      curN.push(cn);
      const tid = TOME.get(num(q[QC.tome])); if (tid && num(q[QC.tomeN])) tomes.set(tid + ':' + num(q[QC.tomeN]), (tomes.get(tid + ':' + num(q[QC.tomeN])) || 0) + 1);
      const op = []; for (let i = 0; i < 5; i++) if (num(q[QC.opt + i])) op.push([num(q[QC.opt + i]), num(q[QC.optN + i])]);
      if (op.length) ops.push(op);
    });
    if (curN.some(Boolean)) { o.cur = cb ? mm(cb) : mm(curN); if (cb) o.cb = cb; }
    if (tomes.size === 1 && [...tomes.values()][0] === qs.length) { const [tid, tn] = [...tomes.keys()][0].split(':').map(Number); if (useItem(tid)) o.tm = [tid, tn]; }
    const it = [...agg.values()].map(a => { const x = Object.assign({}, a.o, { c: mm(a.c) }); if (a.qs.size < qs.length) x.k = 1; if (a.w) x.w = a.w; return x; });
    if (it.length) o.it = it;
    if (ops.length) {
      const all = [].concat(...ops), us = [...new Set(all.map(([i2]) => { const x = IT.get(i2); return x && IUC.get(num(x[IC.uic])) ? txt(IUC.get(num(x[IC.uic]))[1]) : ''; }))];
      const x = { k: Math.max(...ops.map(a => a.length)), c: mm(all.map(a => a[1])), m: new Set(all.map(a => a[0])).size };
      if (us.length === 1 && us[0]) x.u = us[0];
      if (ops.length < qs.length) x.n = 1;
      o.op = x;
    }
    tiers.push({ r: [rk, rk], o });
  }
  // 이어지는 같은 단계 합치기
  const out = [];
  for (const t of tiers) {
    const prev = out[out.length - 1], key = JSON.stringify(Object.assign({}, t.o, { n: 0 }));
    if (prev && prev.key === key && prev.r[1] + 1 === t.r[0]) { prev.r[1] = t.r[1]; prev.o.n += t.o.n; } else out.push({ r: t.r, o: t.o, key });
  }
  return out.map(t => Object.assign({ r: t.r }, t.o));
}

LINES.forEach(L => { if (L.need) L.need.forEach(n => { const T = tribes.find(t => t.id === n.t), st = T && T.st.find(o => o.id === n.q); if (st) n.rk = st.to; }); });
check(txt(IT.get(1)[IC.name]) === '길' && num(IT.get(1)[IC.icon]) === 65002, 'Item 1 = 길');
const out = { v: 2, X: EXP, R: RANKS, G: { n: txt(IT.get(1)[IC.name]), ic: num(IT.get(1)[IC.icon]) }, U: UCAT, I: ITEMS, Q: QNAME, A: LINES, T: tribes };
const dst = path.join(__dirname, '..', 'data', 'tribe', 'tribe.json');
fs.mkdirSync(path.dirname(dst), { recursive: true });
fs.writeFileSync(dst, JSON.stringify(out));
stat.items = Object.keys(ITEMS).length;
console.log(JSON.stringify(stat), 'bytes', fs.statSync(dst).size);
