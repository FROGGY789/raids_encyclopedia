// tools/unlock-build.js — 콘텐츠 해금 정리 데이터 묶기 (unlock.js 가 읽음)
// 사용: node tools/unlock-build.js [내려받을 폴더]
//   폴더를 안 주면 임시 폴더를 새로 만들어 내려받습니다. 이미 받은 CSV 가 있으면 다시 받지 않습니다.
// 출처: 한국 서버 게임 데이터 CSV (Ra-Workspace/ffxiv-datamining-ko) — 이름은 모두 이 표의 공식 이름만 씁니다.
//   한국 표에서 칸 이름 줄이 값보다 한두 칸 밀린 시트가 있어서, 칸은 「형식 줄」과 알려진 행으로 확인해 고정합니다.
// 출력: data/unlock/unlock.json
//   X: 확장팩 이름[] (ExVersion) · T: {콘텐츠 종류 번호: 이름} · P: 장소 이름[] · N: NPC 이름[]
//   D: [CFC 번호, 이름, 묶음, 종류, 레벨, 템렙, 해금 퀘스트, 아이콘, 확장팩, 정렬]
//      묶음 0 던전 · 1 토벌전 · 2 레이드 · 3 연합 레이드 · 4 절 · 5 그 외
//   Q: {퀘스트 번호: [이름, 레벨, 확장팩, NPC 칸(-1 없음), 장소 칸(-1 없음), x, y, [앞 퀘스트...], 지역 칸(-1), 메인 퀘스트(1/0), 깊이, (2 = 앞 퀘스트 중 하나만 하면 됨)]}
//      x/y 는 게임 안 지도 좌표(소수 1자리, 없으면 0)
//      앞 퀘스트는 해금 퀘스트에서 DEPTH 단계까지 + 메인 퀘스트를 만날 때까지(부가 퀘스트 줄기는 끝까지) 담습니다.
//      깊이 = 전체 퀘스트 표에서 앞 퀘스트를 따라 맨 처음까지 거슬러 간 가장 긴 길이 (노선도에서 역 순서를 정할 때 씀)
//   U: {해금 퀘스트: [바로 앞 해금 퀘스트...]} — 전체 퀘스트 표를 거슬러 올라가 처음 만나는 「다른 임무의 해금 퀘스트」
//      (「하나만 하면 됨」 갈래는 모든 갈래에 공통으로 있는 것만 · 퀘스트가 요구하는 임무의 해금 퀘스트도 넣음)
//   K: {퀘스트: 도움말} · H: {CFC 번호: 해금 퀘스트가 없는 까닭} · 퀘스트 번호 900000 이상 = 퀘스트가 아니라 「말 걸기」 (tools/data/unlock-way.json)
//   R: {퀘스트: [CFC 번호...]} — 그 퀘스트를 받으려면 먼저 깨야 하는 임무 (Quest 표의 InstanceContent 칸)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), https = require('https');

const KO = 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/';
const SHEETS = ['ContentFinderCondition', 'ContentType', 'ContentMemberType', 'Quest', 'ENpcResident', 'Level', 'Map', 'TerritoryType', 'PlaceName', 'ExVersion', 'JournalGenre', 'JournalCategory', 'JournalSection', 'EObjName'];
const DEPTH = 6; // 해금 퀘스트 앞으로 몇 단계까지 보여 줄지
const DIR = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'unlock-csv-'));
fs.mkdirSync(DIR, { recursive: true });

function get(url, dst, n = 0) {
  return new Promise((ok, no) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, r => {
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location && n < 5) { r.resume(); return get(r.headers.location, dst, n + 1).then(ok, no); }
      if (r.statusCode !== 200) { r.resume(); return no(new Error(url + ' HTTP ' + r.statusCode)); }
      const f = fs.createWriteStream(dst + '.part'); r.pipe(f); f.on('finish', () => f.close(() => { fs.renameSync(dst + '.part', dst); ok(); }));
    }).on('error', no);
  });
}
function parse(t) {
  const R = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); R.push(row); row = []; f = ''; } else if (c !== '\r') f += c;
  }
  if (f || row.length) { row.push(f); R.push(row); }
  return R;
}
// 한국 표: 1줄 key · 2줄 칸 이름 · 3줄 형식 · 4줄부터 값
function sheet(name) {
  const R = parse(fs.readFileSync(path.join(DIR, name + '.csv'), 'utf8').replace(/^\uFEFF/, ''));
  const types = R[2], rows = new Map();
  for (const r of R.slice(3)) if (r[0] !== '' && r[0] != null) rows.set(+r[0], r);
  return { names: R[1], types, rows };
}
const must = (cond, msg) => { if (!cond) throw new Error('칸 확인 실패: ' + msg); };

(async () => {
  for (const s of SHEETS) {
    const dst = path.join(DIR, s + '.csv');
    if (!fs.existsSync(dst)) { process.stdout.write('받는 중 ' + s + '\n'); await get(KO + s + '.csv', dst); }
  }
  const CFC = sheet('ContentFinderCondition'), CT = sheet('ContentType'), CMT = sheet('ContentMemberType'), QS = sheet('Quest'),
    NPC = sheet('ENpcResident'), LV = sheet('Level'), MAP = sheet('Map'), TT = sheet('TerritoryType'), PN = sheet('PlaceName'), EX = sheet('ExVersion'),
    JG = sheet('JournalGenre'), JC = sheet('JournalCategory'), JS = sheet('JournalSection');

  /* ---- 칸 고정 + 확인 ---- */
  // ContentFinderCondition: 형식 줄 기준 (이름 줄과 맞음을 알려진 행으로 확인)
  const F = { terr: 2, link: 3, content: 4, cmt: 11, uq: 15, lvl: 18, ilvl: 20, name: 44, ct: 46, sort: 50 };
  must(CFC.types[F.uq] === 'Quest' && CFC.types[F.ct] === 'ContentType' && CFC.types[F.terr] === 'TerritoryType' && CFC.types[F.name] === 'str', 'CFC 형식');
  const c4 = CFC.rows.get(4); must(c4 && c4[F.name] === '사스타샤 침식 동굴' && c4[F.lvl] === '15' && c4[F.ct] === '2', 'CFC 4 사스타샤');
  const c30 = CFC.rows.get(30); must(c30 && c30[F.lvl] === '50' && c30[F.ilvl] === '90', 'CFC 30 레벨·템렙');
  // Quest: 이름 줄이 17칸부터 2~3칸 밀려 있음 → 형식 줄 + 알려진 행으로 고정
  const Qc = { name: 1, exp: 3, lvl: 5, join: 9, prev: [10, 12, 13], ic: [24, 25, 26], issuer: 40, loc: 41, icUnlock: 1637, place: 1642, genre: 1643, instr: 51, arg: 101, n: 50 };
  must(QS.types[Qc.exp] === 'ExVersion' && QS.types[10] === 'Quest' && QS.types[12] === 'Quest' && QS.types[13] === 'Quest' && QS.types[Qc.loc] === 'Level' && QS.types[Qc.instr] === 'str' && QS.types[Qc.instr + Qc.n - 1] === 'str' && QS.types[Qc.arg] === 'uint32', 'Quest 형식');
  const q1 = QS.rows.get(65621); must(q1 && q1[Qc.issuer] === '1001140' && q1[Qc.loc] === '1985113' && q1[12] === '65575' && q1[Qc.lvl] === '1', 'Quest 65621');
  const q2 = QS.rows.get(66211); must(q2 && q2[10] === '66209' && q2[12] === '66210', 'Quest 66211 앞 퀘스트');
  const q3 = QS.rows.get(67205); must(q3 && q3[Qc.exp] === '1' && q3[Qc.lvl] === '60' && q3[Qc.issuer] === '1012848', 'Quest 67205');
  must(LV.types[8] === 'Map' && LV.types[1] === 'single' && LV.types[3] === 'single', 'Level 형식');
  must(MAP.types[8] === 'uint16' && MAP.types[9] === 'int16' && MAP.types[10] === 'int16' && MAP.types[12] === 'PlaceName' && MAP.types[17] === 'TerritoryType', 'Map 형식');
  const ttEx = TT.types.indexOf('ExVersion'); must(ttEx > 0 && TT.types[6] === 'PlaceName', 'TerritoryType 형식');
  must(EX.rows.get(0)[1] === '신생 에오르제아', 'ExVersion');
  must(NPC.rows.get(1001353)[1] === '모모디', 'ENpcResident');
  // 퀘스트 분류(메인 퀘스트인지) · 앞 퀘스트 묶는 법(1 전부 · 2 하나만) · 먼저 깨야 하는 임무: 형식 줄이 밀려 있어 알려진 행으로 확인
  must(JG.types[2] === 'JournalCategory' && JC.types[4] === 'JournalSection' && /^주요 퀘스트/.test(JS.rows.get(0)[1]) && /^주요 퀘스트/.test(JS.rows.get(1)[1]) && !/^주요 퀘스트/.test(JS.rows.get(2)[1]), 'JournalGenre · JournalCategory · JournalSection 형식');
  must(q3[Qc.genre] === '3' && JG.rows.get(3)[4] === '창천의 이슈가르드' && JC.rows.get(+JG.rows.get(3)[2])[4] === '0', 'Quest 67205 분류(메인 퀘스트)');
  must(q2[Qc.genre] === '0' && q2[Qc.join] === '2' && q3[Qc.join] === '1', 'Quest 66211 · 67205 분류 · 앞 퀘스트 묶는 법');
  const q5 = QS.rows.get(66655); must(q5 && q5[Qc.join] === '1' && q5[10] === '66590' && q5[12] === '66241', 'Quest 66655 앞 퀘스트 둘 다 필요');
  const q4 = QS.rows.get(66693); must(QS.types[Qc.ic[0]] === 'InstanceContent' && q4 && q4[Qc.ic[0]] === '20004' && q4[Qc.name] === '진정한 바람신 가루다', 'Quest 66693 먼저 깨야 하는 임무');

  const placeName = id => { const r = PN.rows.get(+id); return r && r[1] ? r[1] : ''; };
  const P = [], Pi = new Map(), N = [], Ni = new Map();
  const pIdx = s => { if (!s) return -1; if (!Pi.has(s)) { Pi.set(s, P.length); P.push(s); } return Pi.get(s); };
  const nIdx = s => { if (!s) return -1; if (!Ni.has(s)) { Ni.set(s, N.length); N.push(s); } return Ni.get(s); };
  const r1 = v => Math.round(v * 10) / 10;
  const coord = (v, off, sf) => { const c = sf / 100; return r1(41 / c * (((v + off) * c + 1024) / 2048) + 1); };

  /* ---- 퀘스트 ---- */
  const qn = id => { const r = QS.rows.get(+id); return r && r[Qc.name] ? r : null; };
  const prevOf = r => Qc.prev.map(c => +r[c]).filter(x => x && qn(x));
  // 퀘스트 → 그 퀘스트 대본에 나오는 임무(InstanceContent) 번호
  const icRefs = new Map(), icUnlock = new Map();
  for (const [id, r] of QS.rows) {
    if (!r[Qc.name]) continue;
    for (let i = 0; i < Qc.n; i++) {
      const ins = r[Qc.instr + i]; if (!ins || !/^(INSTANCEDUNGEON\d+|INSTANCE_CONTENT\d*|CONTENT_FINDER_CONDITION)$/.test(ins)) continue; // 「깼는지 확인」류(COMPLETED_·CHECK_)는 해금이 아니라 뺌
      const a = +r[Qc.arg + i]; if (!a) continue;
      if (!icRefs.has(a)) icRefs.set(a, new Set()); icRefs.get(a).add(id);
    }
    const u = +r[Qc.icUnlock]; if (u) { if (!icUnlock.has(u)) icUnlock.set(u, new Set()); icUnlock.get(u).add(id); }
  }
  /* ---- 퀘스트 없이 말을 걸어 여는 곳 (tools/data/unlock-way.json) ----
   * 영식 · 극 · 절은 퀘스트 표에 여는 임무가 안 적혀 있음 → 「누구에게 말 걸기」를 퀘스트 한 줄처럼 만들어 넣음 (번호 900000 + 첫 임무 번호) */
  const WAY = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'unlock-way.json'), 'utf8')), TALK = 900000, wayQ = new Map(Object.entries(WAY.Q).map(([c, q]) => [+c, q])), eo = sheet('EObjName');
  for (const v of WAY.V) {
    const id = TALK + v.o[0], b = v.b ? QS.rows.get(v.b) : null, r = QS.rows.get(68479).slice(); must(!v.b || b, 'unlock-way 퀘스트 ' + v.b);
    const who = v.e ? eo.rows.get(v.e)[1] : NPC.rows.get(+(b ? b[Qc.issuer] : v.n))[1]; must(who, 'unlock-way 말 걸 상대 ' + v.o[0]);
    v.q.forEach(q => must(qn(q), 'unlock-way 앞 퀘스트 ' + q)); v.o.forEach(c => must(CFC.rows.get(c), 'unlock-way 임무 ' + c));
    r[Qc.name] = v.e ? `「${who}」 조사하기` : `「${who}」에게 말 걸기`; r[Qc.exp] = ''; r[Qc.join] = '1'; r[Qc.issuer] = String(v.e ? 0 : b ? b[Qc.issuer] : v.n); r[Qc.loc] = String(b ? b[Qc.loc] : v.l); must(LV.rows.get(+r[Qc.loc]), 'unlock-way 자리 ' + v.o[0]);
    r[Qc.lvl] = CFC.rows.get(v.o[0])[F.lvl]; r[Qc.place] = '0'; r[Qc.icUnlock] = '0';
    Qc.prev.forEach((c, i) => { r[c] = String(v.q[i] || 0); }); Qc.ic.forEach((c, i) => { r[c] = v.c[i] ? CFC.rows.get(v.c[i])[F.content] : '0'; });
    const te = +TT.rows.get(+CFC.rows.get(v.o[0])[F.terr])[ttEx] || 0; r[Qc.exp] = String(te);
    QS.rows.set(id, r); v.o.forEach(c => wayQ.set(c, id));
    WAY.K[id] = [v.b ? '전에 말을 걸었어도, 조건을 채운 뒤 다시 말을 걸어야 열려요.' : '', v.f ? '1층이 열리고, 2층부터는 앞 층을 깨면 차례로 열려요.' : ''].filter(Boolean).join(' ');
  }
  // 앞 퀘스트를 거슬러 올라가며 조상 모음 (깊이 제한 없이, 고리 방지)
  const ancMemo = new Map();
  function ancestors(id) {
    if (ancMemo.has(id)) return ancMemo.get(id);
    const out = new Set(), st = [id]; ancMemo.set(id, out);
    while (st.length) { const r = qn(st.pop()); if (!r) continue; for (const p of prevOf(r)) if (!out.has(p)) { out.add(p); st.push(p); } }
    return out;
  }
  // 메인 퀘스트인지: 퀘스트 분류(JournalGenre) → 묶음(JournalCategory) → 「주요 퀘스트」 구역(JournalSection 0 · 1)
  const isMsq = id => { const r = qn(id), g = r && JG.rows.get(+r[Qc.genre]), c = g && JC.rows.get(+g[2]); return !!c && (+c[4] === 0 || +c[4] === 1); };
  // 여러 퀘스트가 같은 임무를 가리키면: 다른 후보의 뒤에 오는 것은 빼고, 남은 것 중 메인 퀘스트 먼저(이야기에서 그 임무로 들여보내는 퀘스트) → 레벨 낮고 번호 작은 것
  function pick(set) {
    const L = [...set].filter(qn); if (!L.length) return 0;
    const keep = L.filter(a => !L.some(b => b !== a && ancestors(a).has(b)));
    (keep.length ? keep : L).sort((a, b) => (isMsq(b) ? 1 : 0) - (isMsq(a) ? 1 : 0) || (+qn(a)[Qc.lvl]) - (+qn(b)[Qc.lvl]) || a - b);
    return (keep.length ? keep : L)[0];
  }

  /* ---- 묶음 ---- */
  const allianceCmt = new Set(); for (const [id, r] of CMT.rows) if (+r[5] >= 3) allianceCmt.add(id);
  function group(ct, cmt) {
    if (ct === 2) return 0; if (ct === 4) return 1;
    if (ct === 5) return allianceCmt.has(cmt) ? 3 : 2;
    if (ct === 37) return 3; if (ct === 28) return 4; return 5;
  }

  // 임무 아이콘: CFC 아이콘 칸이 비어 있어서 콘텐츠 종류 아이콘(임무 찾기용 → 없으면 일반)을 씀
  const ctIcon = ct => { const c = CT.rows.get(ct); return c ? (+c[3] || +c[2] || 0) : 0; };
  const D = [], usedQ = new Set(), T = {};
  let withQ = 0, viaField = 0, viaUnlock = 0, viaScript = 0, viaWay = 0;
  for (const [id, r] of CFC.rows) {
    const name = r[F.name]; if (!name || /^이벤트용 임무/.test(name)) continue; // 이름 없는 행 · 이벤트용 빈 임무는 뺌
    const ct = +r[F.ct], link = +r[F.link], content = +r[F.content];
    let q = +r[F.uq] && qn(r[F.uq]) ? +r[F.uq] : 0;
    if (q) viaField++;
    if (!q && link === 1 && icUnlock.has(content)) { q = pick(icUnlock.get(content)); if (q) viaUnlock++; }
    if (!q && link === 1 && icRefs.has(content)) { q = pick(icRefs.get(content)); if (q) viaScript++; }
    if (!q && wayQ.has(+id)) { q = wayQ.get(+id); viaWay++; }
    if (q) { withQ++; usedQ.add(q); }
    const tr = TT.rows.get(+r[F.terr]);
    const exp = q && !wayQ.has(+id) ? +qn(q)[Qc.exp] || 0 : (tr ? +tr[ttEx] || 0 : 0);
    if (!T[ct]) { const c = CT.rows.get(ct); T[ct] = c && c[1] ? c[1] : ''; }
    D.push([id, name, group(ct, +r[F.cmt]), ct, +r[F.lvl] || 0, +r[F.ilvl] || 0, q, ctIcon(ct), exp, +r[F.sort] || 0]);
  }

  /* ---- 퀘스트 표 (해금 퀘스트 + 앞으로 DEPTH 단계) ---- */
  const Q = {};
  function addQ(id) {
    if (Q[id]) return; const r = qn(id); if (!r) return;
    let npc = -1, place = -1, x = 0, y = 0;
    const nr = NPC.rows.get(+r[Qc.issuer]); if (nr && nr[1]) npc = nIdx(nr[1]);
    const lv = LV.rows.get(+r[Qc.loc]);
    if (lv) {
      const m = MAP.rows.get(+lv[8]);
      if (m) {
        const sf = +m[8] || 100; x = coord(+lv[1], +m[9], sf); y = coord(+lv[3], +m[10], sf);
        const t = TT.rows.get(+lv[10]);
        place = pIdx(placeName(m[12]) || (t ? placeName(t[6]) : ''));
        if (place < 0) { x = 0; y = 0; }
      }
    }
    const zone = pIdx(placeName(r[Qc.place]));
    Q[id] = [r[Qc.name], +r[Qc.lvl] || 0, +r[Qc.exp] || 0, npc, place, x, y, prevOf(r), zone];
  }
  for (const q of usedQ) {
    let lvl = [q];
    for (let d = 0; d <= DEPTH && lvl.length; d++) {
      const nx = [];
      for (const id of lvl) { addQ(id); if (d < DEPTH && Q[id]) nx.push(...Q[id][7].filter(p => !Q[p])); }
      lvl = nx;
    }
  }
  // 거꾸로 길찾기용: 해금 퀘스트에서 메인 퀘스트를 만날 때까지 앞 퀘스트를 전부 담음 (메인 퀘스트는 그 한 줄로 접으므로 더 올라가지 않음)
  for (const q of usedQ) {
    const st = [q], seen = new Set();
    while (st.length) { const id = st.pop(); if (seen.has(id)) continue; seen.add(id); addQ(id); if (!isMsq(id)) st.push(...prevOf(qn(id))); }
  }
  // 깊이: 전체 퀘스트 표에서 가장 긴 앞 퀘스트 줄 (되돌이 없이 차례로)
  const depM = new Map();
  function depth(id) {
    if (depM.has(id)) return depM.get(id);
    const st = [[id, 0]]; depM.set(id, -1);
    while (st.length) {
      const top = st[st.length - 1], ps = prevOf(qn(top[0]));
      if (top[1] < ps.length) { const p = ps[top[1]++]; if (!depM.has(p)) { depM.set(p, -1); st.push([p, 0]); } }
      else { let d = 0; for (const p of ps) d = Math.max(d, Math.max(0, depM.get(p)) + 1); depM.set(top[0], d); st.pop(); }
    }
    return depM.get(id);
  }
  // 먼저 깨야 하는 임무 (InstanceContent 번호 → 이 표에 담긴 CFC 번호)
  const ic2cfc = new Map(); for (const d of D) { const r = CFC.rows.get(d[0]); if (+r[F.link] === 1 && !ic2cfc.has(+r[F.content])) ic2cfc.set(+r[F.content], d[0]); }
  const cfcQ = new Map(D.map(d => [d[0], d[6]]));
  const reqOf = id => Qc.ic.map(c => ic2cfc.get(+qn(id)[c])).filter(Boolean);
  const R = {};
  for (const id of Object.keys(Q)) { const L = reqOf(+id); if (L.length) R[id] = L; Q[id].push(isMsq(+id) ? 1 : 0, depth(+id)); if (Q[id][7].length > 1 && +qn(id)[Qc.join] === 2) Q[id].push(2); }
  // 바로 앞 해금 퀘스트: 꼭 거쳐야 하는 해금 퀘스트 모음(가까운 것만 남김)
  const reqM = new Map(); // 퀘스트 → 꼭 거쳐야 하는 해금 퀘스트 전부 (자기는 뺌)
  function reqSet(id0) {
    if (reqM.has(id0)) return reqM.get(id0);
    const st = [[id0, 0]]; reqM.set(id0, null);
    while (st.length) {
      const top = st[st.length - 1], id = top[0];
      const deps = prevOf(qn(id)).concat(reqOf(id).map(c => cfcQ.get(c)).filter(x => x && x !== id));
      if (top[1] < deps.length) { const p = deps[top[1]++]; if (!reqM.has(p)) { reqM.set(p, null); st.push([p, 0]); } continue;}
      const own = p => { const s = new Set(reqM.get(p) || []); if (usedQ.has(p)) s.add(p); return s; };
      const ps = prevOf(qn(id)), any = ps.length > 1 && +qn(id)[Qc.join] === 2;
      let out = new Set();
      if (any) { out = own(ps[0]); for (const p of ps.slice(1)) { const o = own(p); for (const x of [...out]) if (!o.has(x)) out.delete(x); } }
      else for (const p of ps) for (const x of own(p)) out.add(x);
      for (const c of reqOf(id)) { const w = cfcQ.get(c); if (w && w !== id) for (const x of own(w)) out.add(x); }
      out.delete(id); reqM.set(id, out); st.pop();
    }
    return reqM.get(id0);
  }
  const U = {};
  for (const q of usedQ) {
    const all = [...reqSet(q)];
    const near = all.filter(a => !all.some(b => b !== a && reqSet(b).has(a)));
    if (near.length) U[q] = near.sort((a, b) => depth(a) - depth(b) || a - b);
  }
  // 표에 안 담긴 앞 퀘스트 번호는 그대로 두되(더 있음 표시용) 이름은 없음

  const X = [...EX.rows.values()].sort((a, b) => a[0] - b[0]).map(r => r[1]);
  D.sort((a, b) => a[8] - b[8] || a[2] - b[2] || a[4] - b[4] || a[9] - b[9] || a[0] - b[0]);
  const K = {}; for (const q in WAY.K) if (Q[q] && WAY.K[q]) K[q] = WAY.K[q];
  const out = { v: 3, X, T, P, N, D, Q, U, R, K, H: WAY.H };
  const dst = path.join(__dirname, '..', 'data', 'unlock', 'unlock.json');
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.writeFileSync(dst, JSON.stringify(out));
  const g = [0, 0, 0, 0, 0, 0]; D.forEach(d => g[d[2]]++);
  const qs = Object.values(Q), un = [...usedQ].map(id => Q[id]);
  console.log(JSON.stringify({
    duties: D.length, groups: { 던전: g[0], 토벌전: g[1], 레이드: g[2], 연합: g[3], 절: g[4], 그외: g[5] },
    withUnlockQuest: withQ, viaField, viaUnlock, viaScript, viaWay, quests: qs.length,
    unlockWithNpc: un.filter(q => q[3] >= 0).length, unlockWithPlace: un.filter(q => q[4] >= 0).length, unlockQuests: un.length,
    mainQuests: qs.filter(q => q[9]).length, withPrevUnlock: Object.keys(U).length, needClear: Object.keys(R).length,
    bytes: fs.statSync(dst).size
  }));
})().catch(e => { console.error(e); process.exit(1); });
