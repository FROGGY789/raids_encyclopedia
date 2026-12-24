// tools/bq-build.js — 중요 퀘스트(파란 퀘스트) 데이터 묶기
// 사용: node tools/bq-build.js <한글 csv 폴더> <영문 csv 폴더>
//   한글: Ra-Workspace/ffxiv-datamining-ko csv  (Quest ExVersion ENpcResident Level Map PlaceName ClassJob ClassJobCategory
//         JournalGenre JournalCategory ContentFinderCondition ContentType GeneralAction Emote Action QuestRewardOther GrandCompany)
//   영문: xivapi/ffxiv-datamining csv/en  (Quest ContentFinderCondition) — 한글 Quest 시트는 뒤쪽 칸 이름이 값과 어긋나 있어서
//         구조 칸(아이콘 종류 · 장르 · 앞 퀘스트 · 보상 · 스크립트)은 영문 시트에서 같은 행 번호로 읽음. 화면 글자는 모두 한글 시트.
// 파란 퀘스트 = Quest.EventIconType 8 또는 10 (EventIconType 표의 NpcIcon 71340 = 게임의 파란 「+」 퀘스트 아이콘)
//   1 = 일반 부가 퀘스트(71220) · 3 = 주요 퀘스트(71200) · 33/34 = 황금·효월 특수 납품류(다른 아이콘)
// 출력: data/bq/bq.json (목록) · data/bq/chain.json (전제 사슬에 나오는 파란 퀘스트 아닌 퀘스트 — 펼칠 때만 받음)
const fs = require('fs'), path = require('path');
const [, , KO, EN] = process.argv;
if (!KO || !EN) { console.error('usage: node tools/bq-build.js <ko csv dir> <en csv dir>'); process.exit(1); }

function parse(txt) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = ''; } else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
const rdTxt = p => fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
// 한글 시트: key 줄 · 이름 줄 · 형식 줄 다음부터 값 → id → 행
function ko(s) { const r = parse(rdTxt(path.join(KO, s + '.csv'))); const by = new Map(); for (const x of r.slice(3)) if (x.length > 1) by.set(+x[0], x); return by; }
// 영문 시트: 첫 줄이 칸 이름
function en(s) { const r = parse(rdTxt(path.join(EN, s + '.csv'))); const H = r[0], ix = {}; H.forEach((n, i) => { ix[n] = i; }); const by = new Map(); for (const x of r.slice(1)) if (x.length > 1) by.set(+x[0], x); return { by, g: (x, n) => { if (!(n in ix)) throw new Error('no column ' + n); return x[ix[n]]; } }; }

const kQ = ko('Quest'), eQ = en('Quest'), eCF = en('ContentFinderCondition');
const kEx = ko('ExVersion'), kNpc = ko('ENpcResident'), kLv = ko('Level'), kMap = ko('Map'), kPN = ko('PlaceName');
const kCJ = ko('ClassJob'), kCJC = ko('ClassJobCategory'), kJG = ko('JournalGenre'), kJC = ko('JournalCategory');
const kCF = ko('ContentFinderCondition'), kCT = ko('ContentType'), kGA = ko('GeneralAction'), kEm = ko('Emote'), kAc = ko('Action'), kQRO = ko('QuestRewardOther'), kGC = ko('GrandCompany');

const nm = (by, id, col = 1) => { const r = by.get(+id); const s = r ? (r[col] || '').replace(/\s+/g, ' ').trim() : ''; return s && !/^[?？]+$/.test(s) && !/^●/.test(s) && !/[\u3040-\u30ff]/.test(s) ? s : ''; };
const kname = id => nm(kQ, id);
const EI = id => { const r = eQ.by.get(+id); return r ? +eQ.g(r, 'EventIconType') : 0; };
const isBlue = id => { const e = EI(id); return (e === 8 || e === 10) && !!kname(id); };

// 한글 Quest 의 앞쪽 칸(이름 · 앞 퀘스트 · 받는 NPC · 위치)이 영문과 같은지 확인 — 어긋나면 멈춤
{
  let bad = 0, n = 0;
  for (const [id, r] of kQ) { const e = eQ.by.get(id); if (!e || !r[1]) continue; n++; if (r[40] !== eQ.g(e, 'IssuerStart') || r[41] !== eQ.g(e, 'IssuerLocation')) bad++; }
  if (bad > 5) throw new Error('ko/en Quest 칸 대조 실패 ' + bad + '/' + n);
  console.log('ko/en 대조', n, '행 · 어긋남', bad);
}

const XN = [0, 1, 2, 3, 4, 5].map(i => nm(kEx, i));
// 지역 표
const ZL = [], ZI = new Map();
function zoneOf(mapId) {
  if (ZI.has(mapId)) return ZI.get(mapId);
  const m = kMap.get(mapId); if (!m) return -1;
  const z = [nm(kPN, m[12]), nm(kPN, m[11]), m[7], +m[8] || 100];
  ZL.push(z); ZI.set(mapId, ZL.length - 1); return ZL.length - 1;
}
const coord = (v, sf, off) => { const s = sf / 100; return Math.round((41 / s * ((v + off) * s + 1024) / 2048 + 1) * 10) / 10; };
function where(levelId) {
  const L = kLv.get(+levelId); if (!L) return null;
  const mapId = +L[8], m = kMap.get(mapId); if (!m) return null;
  const sf = +m[8] || 100, ox = +m[9] || 0, oy = +m[10] || 0;
  return { zi: zoneOf(mapId), x: coord(+L[1], sf, ox), y: coord(+L[3], sf, oy) };
}
// 장르 → 묶음(JournalSection): 0·1 주요 · 2 연대기 · 3 부가 · 4·5 우호부족 · 6 직업 · 7 기타
const secOf = g => { const r = kJG.get(+g); if (!r) return -1; const c = kJC.get(+r[2]); return c ? +c[4] : -1; };

function prevOf(id) {
  const s = new Set(); const e = eQ.by.get(+id), k = kQ.get(+id);
  if (e) ['PreviousQuest[0]', 'PreviousQuest[1]', 'PreviousQuest[2]'].forEach(n => { const v = +eQ.g(e, n); if (v) s.add(v); });
  if (k) [10, 11, 12, 13].forEach(i => { const v = +k[i]; if (v) s.add(v); });
  return [...s].filter(v => kname(v));
}
const joinOf = id => { const e = eQ.by.get(+id); return e ? +eQ.g(e, 'PreviousQuestJoin') : 1; };
// 이 퀘스트를 앞 퀘스트로 둔 퀘스트(= 깨면 열리는 다음 퀘스트)
const NEXT = new Map();
for (const [id] of eQ.by) { if (!kname(id)) continue; for (const p of prevOf(id)) { if (!NEXT.has(p)) NEXT.set(p, []); NEXT.get(p).push(id); } }

// 임무: InstanceContent 번호 → CFC
const IC2CF = new Map();
for (const [id, r] of eCF.by) if (+eCF.g(r, 'ContentLinkType') === 1 && nm(kCF, id, 44)) { const c = +eCF.g(r, 'Content'); if (!IC2CF.has(c)) IC2CF.set(c, id); }
// CFC 가 직접 적어 둔 해금 퀘스트 (UnlockType 1)
const CFQ = new Map();
for (const [id, r] of eCF.by) if (+eCF.g(r, 'UnlockType') === 1 && nm(kCF, id, 44)) { const q = +eCF.g(r, 'UnlockCriteria'); if (!CFQ.has(q)) CFQ.set(q, []); CFQ.get(q).push(id); }
const CTU = new Set();
const SC = id => { const e = eQ.by.get(+id), sc = []; if (!e) return sc; for (let i = 0; i < 50; i++) { const ins = eQ.g(e, `QuestParams[${i}].ScriptInstruction`); if (ins) sc.push([ins, +eQ.g(e, `QuestParams[${i}].ScriptArg`)]); } return sc; };
const UNL = /^UNLOCK_ADD_NEW_CONTENT|^UNLOCK_IMAGE_DUNGEON|^UNLOCK_DUNGEON|^UNLOCK_IMAGE_RAID/;
// 임무 → 그 임무로 들어가는(INSTANCEDUNGEON) 퀘스트들. 해금 표시(UNLOCK_…)가 없는 퀘스트는
// 「그 임무를 가리키는 퀘스트 가운데 사슬에서 가장 먼저 나오는 것」이고 가리키는 임무가 2개 이하일 때만 해금으로 봄
// (고대무기처럼 이미 열린 임무 여러 개를 도는 퀘스트는 해금이 아니라 「진행 중 가는 임무」로 둠)
const REF = new Map(), QD = new Map();
for (const [id] of eQ.by) {
  if (!kname(id)) continue;
  const ds = [...new Set(SC(id).filter(([s, a]) => /^INSTANCEDUNGEON\d*$/.test(s) && IC2CF.has(a)).map(([, a]) => IC2CF.get(a)))];
  if (!ds.length) continue; QD.set(id, ds);
  ds.forEach(cf => { if (!REF.has(cf)) REF.set(cf, new Set()); REF.get(cf).add(id); });
}
const ANC = new Map();
function anc(id) { // 위로 모든 앞 퀘스트
  if (ANC.has(id)) return ANC.get(id);
  const out = new Set(), st = [...prevOf(id)];
  while (st.length) { const p = st.pop(); if (out.has(p)) continue; out.add(p); prevOf(p).forEach(x => st.push(x)); }
  ANC.set(id, out); return out;
}
const isRoot = (id, cf) => { const A = anc(id); for (const o of REF.get(cf)) if (o !== id && A.has(o)) return false; return true; };
const out_fix = o => o.sort((a, b) => (a[0] === 'v') - (b[0] === 'v'));
function unlocks(id) {
  const e = eQ.by.get(+id), out = [], seen = new Map();
  const duty = (cf, k) => { const nmv = nm(kCF, cf, 44); if (seen.has(nmv)) { if (k === 'd') seen.get(nmv)[0] = 'd'; return; } const ct = +eCF.g(eCF.by.get(cf), 'ContentType'); CTU.add(ct); const x = [k, ct, nmv]; seen.set(nmv, x); out.push(x); };
  const sc = SC(id), strong = sc.some(([s]) => UNL.test(s)), ds = QD.get(+id) || [];
  ds.forEach(cf => duty(cf, strong || (ds.length <= 2 && isRoot(+id, cf)) ? 'd' : 'v'));
  const icu = +eQ.g(e, 'InstanceContentUnlock'); if (icu && IC2CF.has(icu)) duty(IC2CF.get(icu), 'd');
  (CFQ.get(+id) || []).forEach(cf => duty(cf, 'd'));
  const cj = +eQ.g(e, 'ClassJobUnlock'); if (cj && nm(kCJ, cj)) out.push(['j', 0, nm(kCJ, cj)]);
  ['GeneralActionReward[0]', 'GeneralActionReward[1]'].forEach(n => { const v = +eQ.g(e, n); if (v && nm(kGA, v)) out.push(['s', 0, nm(kGA, v)]); });
  { const v = +eQ.g(e, 'ActionReward'); if (v && nm(kAc, v)) out.push(['a', 0, nm(kAc, v)]); }
  { const v = +eQ.g(e, 'EmoteReward'); if (v && nm(kEm, v)) out.push(['e', 0, nm(kEm, v)]); }
  { const v = +eQ.g(e, 'OtherReward'); if (v && nm(kQRO, v, 2)) out.push(['o', 0, nm(kQRO, v, 2)]); }
  const sys = sc.some(([s]) => /^(UNLOCK_IMAGE_|HOW_TO_|GEARSET_UNLOCK|UNLOCK_)/.test(s) && !/DUNGEON|CONTENT|CLASS|JOB|RAID/.test(s));
  return { out, sys };
}

// 필요한 주요 퀘스트: 위로 올라가다 처음 만나는 주요 퀘스트(묶음 0·1)
const secQ = id => { const e = eQ.by.get(+id); return e ? secOf(eQ.g(e, 'JournalGenre')) : -1; };
const isMsq = id => { const s = secQ(id); return s === 0 || s === 1; };
const MQC = new Map();
function msqReq(id) {
  if (MQC.has(id)) return MQC.get(id);
  MQC.set(id, []); // 돌고 도는 사슬 막기
  const out = new Set();
  for (const p of prevOf(id)) { if (isMsq(p)) out.add(p); else msqReq(p).forEach(x => out.add(x)); }
  const r = [...out]; MQC.set(id, r); return r;
}

const CAT = { duty: 1, sys: 2, job: 4, tribe: 8, etc: 16 };
const Q = [], blue = [];
for (const [id, e] of eQ.by) if (isBlue(id)) blue.push(id);
blue.sort((a, b) => (+eQ.g(eQ.by.get(a), 'Expansion') - +eQ.g(eQ.by.get(b), 'Expansion')) || (+eQ.g(eQ.by.get(a), 'ClassJobLevel[0]') - +eQ.g(eQ.by.get(b), 'ClassJobLevel[0]')) || a - b);
const GU = {}, CU = {}, need = new Set(), cnt = [0, 0, 0, 0, 0, 0], ccnt = {};
function rowOf(id, extra) {
  const e = eQ.by.get(id), g = +eQ.g(e, 'JournalGenre'), sec = secOf(g), ex = +eQ.g(e, 'Expansion');
  const u = unlocks(id), cjc = +eQ.g(e, 'ClassJobCategory0'), lv = +eQ.g(e, 'ClassJobLevel[0]');
  let cat = 0;
  if (u.out.some(x => x[0] === 'd')) cat |= CAT.duty;
  if (sec === 6 || u.out.some(x => x[0] === 'j') || EI(id) === 10) cat |= CAT.job;
  if (sec === 4 || sec === 5) cat |= CAT.tribe;
  if (!(cat & (CAT.job | CAT.tribe)) && (u.sys || u.out.some(x => 'saeo'.includes(x[0])))) cat |= CAT.sys;
  if (!cat) cat = CAT.etc;
  if (!extra) Object.entries(CAT).forEach(([k, v]) => { if (cat & v) ccnt[k] = (ccnt[k] || 0) + 1; });
  const w = where(eQ.g(e, 'IssuerLocation')) || { zi: -1, x: 0, y: 0 };
  const npc = nm(kNpc, eQ.g(e, 'IssuerStart'));
  if (g) GU[g] = nm(kJG, g, 4);
  if (cjc > 1) CU[cjc] = nm(kCJC, cjc);
  out_fix(u.out);
  const pv = prevOf(id), nx = (NEXT.get(id) || []).sort((a, b) => a - b), mq = msqReq(id);
  pv.forEach(p => need.add(p)); nx.forEach(p => need.add(p)); mq.forEach(p => need.add(p));
  const gc = +eQ.g(e, 'GrandCompany'), fest = +eQ.g(e, 'Festival') ? 1 : 0;
  if (!extra) cnt[ex]++;
  return [id, kname(id), ex, lv, cjc > 1 ? cjc : 0, g, cat, npc, w.zi, w.x, w.y, pv, joinOf(id), nx, u.out, mq, gc ? nm(kGC, gc) : '', fest];
}
for (const id of blue) Q.push(rowOf(id));
// ── 직업마다 퀘스트 줄: J = [직업, 바탕 클래스, 시작 퀘스트, 직업을 얻는 퀘스트, [순서대로 모든 퀘스트]]
//   장르 이름이 「<직업> 퀘스트」인 것 + 장르 없는 「…가 되려면?」(EventIconType 10). 파란 아이콘이 아닌 것은 QX 에 따로 (직업으로 찾을 때만 보임)
const J = [], QX = [], BLQ = new Set(blue);
{
  const GID = new Map(); for (const [gid] of kJG) { const m = /^(.+) 퀘스트$/.exec(nm(kJG, gid, 4)); if (m) GID.set(m[1], gid); }
  for (const [cj, r] of kCJ) {
    const n = nm(kCJ, cj), gid = GID.get(n); if (!cj || !n || !gid) continue;
    let L = []; for (const [id, e] of eQ.by) if (kname(id) && +eQ.g(e, 'JournalGenre') === gid) L.push(id);
    // 처음부터 그 클래스로 시작한 캐릭터만 받는 같은 이름의 퀘스트는 뺌 (앞 퀘스트가 없고 클래스를 바로 줌)
    L = L.filter(id => !(prevOf(id).length === 0 && +eQ.g(eQ.by.get(id), 'ClassJobUnlock') === cj && L.some(o => o !== id && kname(o) === kname(id))));
    const set = new Set(L), door = [];
    for (const id of L) for (const p of prevOf(id)) if (!set.has(p) && EI(p) === 10) door.push(p);
    [...new Set(door)].forEach(p => { L.push(p); set.add(p); });
    const dep = new Map(), deep = (id, seen) => { if (dep.has(id)) return dep.get(id); if (seen.has(id)) return 0; seen.add(id); const d = Math.max(-1, ...prevOf(id).filter(p => set.has(p)).map(p => deep(p, seen))) + 1; dep.set(id, d); return d; };
    L.forEach(id => deep(id, new Set()));
    const lv = id => +eQ.g(eQ.by.get(id), 'ClassJobLevel[0]');
    L.sort((a, b) => dep.get(a) - dep.get(b) || lv(a) - lv(b) || a - b);
    const par = +r[30]; // 바탕 클래스 (한글 시트 30번째 칸)
    // 직업을 얻는 퀘스트: 잡만 (증표를 주는 퀘스트 = 「…가 되려면?」 바로 다음, 없으면 첫 퀘스트). 기본 클래스 · 제작 · 채집은 0
    const start = L[0], job = (par && par !== cj) || cj >= 31, get = !job ? 0 : (EI(start) === 10 ? L[1] : start);
    L.forEach(id => { if (!BLQ.has(id)) QX.push(rowOf(id, true).concat(1)); });
    J.push([n, par && par !== cj ? nm(kCJ, par) : '', start, get, L]);
  }
}
// 사슬: 파란 퀘스트가 아닌 퀘스트도 위로 끝까지 (펼칠 때 필요한 만큼)
const P = {}, BL = new Set(blue);
const stack = [...need];
while (stack.length) {
  const id = stack.pop(); if (P[id] || BL.has(id) || !kname(id)) continue;
  const e = eQ.by.get(id); if (!e) continue;
  const pv = prevOf(id); const s = secOf(eQ.g(e, 'JournalGenre'));
  const kind = s === 0 || s === 1 ? 1 : (s === 4 || s === 5 ? 3 : (s === 6 ? 4 : 0)); // 1 주요 · 3 우호부족 · 4 직업 · 0 그 외
  P[id] = [kname(id), +eQ.g(e, 'Expansion'), +eQ.g(e, 'ClassJobLevel[0]'), kind, pv, joinOf(id)];
  pv.forEach(p => stack.push(p));
}
// 사슬 안 퀘스트의 「다음」 중 사슬에 있는 것만 (거꾸로 보기 · 펼침에 씀) — 무거워서 생략, 파란 퀘스트만 다음 목록을 가짐
const CT = {}; [...CTU].forEach(c => { CT[c] = nm(kCT, c); });
const out = { v: 1, X: XN, Z: ZL, G: GU, C: CU, T: CT, Q, QX, J };
const dir = path.join(__dirname, '..', 'data', 'bq'); fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'bq.json'), JSON.stringify(out));
fs.writeFileSync(path.join(dir, 'chain.json'), JSON.stringify({ v: 1, P }));
console.log('파란 퀘스트', Q.length, '확장팩별', XN.map((x, i) => x + ' ' + cnt[i]).join(' · '));
console.log('직업', J.length, J.map(j => j[0] + ' ' + j[4].length).join(' · '), '· 파란 아이콘 아닌 직업 퀘스트', QX.length);
console.log('분류', ccnt, '임무 종류', CT);
console.log('bq.json', fs.statSync(path.join(dir, 'bq.json')).size, 'chain.json', fs.statSync(path.join(dir, 'chain.json')).size, '사슬 퀘스트', Object.keys(P).length);
