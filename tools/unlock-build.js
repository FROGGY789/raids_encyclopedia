// tools/unlock-build.js — 콘텐츠 해금 정리 데이터 묶기 (unlock.js 가 읽음)
// 사용: node tools/unlock-build.js [내려받을 폴더]
//   폴더를 안 주면 임시 폴더를 새로 만들어 내려받습니다. 이미 받은 CSV 가 있으면 다시 받지 않습니다.
// 출처: 한국 서버 게임 데이터 CSV (Ra-Workspace/ffxiv-datamining-ko) — 이름은 모두 이 표의 공식 이름만 씁니다.
//   한국 표에서 칸 이름 줄이 값보다 한두 칸 밀린 시트가 있어서, 칸은 「형식 줄」과 알려진 행으로 확인해 고정합니다.
// 출력: data/unlock/unlock.json
//   X: 확장팩 이름[] (ExVersion) · T: {콘텐츠 종류 번호: 이름} · P: 장소 이름[] · N: NPC 이름[]
//   D: [CFC 번호, 이름, 묶음, 종류, 레벨, 템렙, 해금 퀘스트, 아이콘, 확장팩, 정렬]
//      묶음 0 던전 · 1 토벌전 · 2 레이드 · 3 연합 레이드 · 4 절 · 5 그 외
//   Q: {퀘스트 번호: [이름, 레벨, 확장팩, NPC 칸(-1 없음), 장소 칸(-1 없음), x, y, [앞 퀘스트...], 지역 칸(-1)]}
//      x/y 는 게임 안 지도 좌표(소수 1자리, 없으면 0) · 앞 퀘스트는 해금 퀘스트에서 몇 단계까지만 담습니다(DEPTH).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), https = require('https');

const KO = 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/';
const SHEETS = ['ContentFinderCondition', 'ContentType', 'ContentMemberType', 'Quest', 'ENpcResident', 'Level', 'Map', 'TerritoryType', 'PlaceName', 'ExVersion'];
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
    NPC = sheet('ENpcResident'), LV = sheet('Level'), MAP = sheet('Map'), TT = sheet('TerritoryType'), PN = sheet('PlaceName'), EX = sheet('ExVersion');

  /* ---- 칸 고정 + 확인 ---- */
  // ContentFinderCondition: 형식 줄 기준 (이름 줄과 맞음을 알려진 행으로 확인)
  const F = { terr: 2, link: 3, content: 4, cmt: 11, uq: 15, lvl: 18, ilvl: 20, name: 44, ct: 46, sort: 50 };
  must(CFC.types[F.uq] === 'Quest' && CFC.types[F.ct] === 'ContentType' && CFC.types[F.terr] === 'TerritoryType' && CFC.types[F.name] === 'str', 'CFC 형식');
  const c4 = CFC.rows.get(4); must(c4 && c4[F.name] === '사스타샤 침식 동굴' && c4[F.lvl] === '15' && c4[F.ct] === '2', 'CFC 4 사스타샤');
  const c30 = CFC.rows.get(30); must(c30 && c30[F.lvl] === '50' && c30[F.ilvl] === '90', 'CFC 30 레벨·템렙');
  // Quest: 이름 줄이 17칸부터 2~3칸 밀려 있음 → 형식 줄 + 알려진 행으로 고정
  const Qc = { name: 1, exp: 3, lvl: 5, prev: [10, 12, 13], issuer: 40, loc: 41, icUnlock: 1637, place: 1642, instr: 51, arg: 101, n: 50 };
  must(QS.types[Qc.exp] === 'ExVersion' && QS.types[10] === 'Quest' && QS.types[12] === 'Quest' && QS.types[13] === 'Quest' && QS.types[Qc.loc] === 'Level' && QS.types[Qc.instr] === 'str' && QS.types[Qc.instr + Qc.n - 1] === 'str' && QS.types[Qc.arg] === 'uint32', 'Quest 형식');
  const q1 = QS.rows.get(65621); must(q1 && q1[Qc.issuer] === '1001140' && q1[Qc.loc] === '1985113' && q1[12] === '65575' && q1[Qc.lvl] === '1', 'Quest 65621');
  const q2 = QS.rows.get(66211); must(q2 && q2[10] === '66209' && q2[12] === '66210', 'Quest 66211 앞 퀘스트');
  const q3 = QS.rows.get(67205); must(q3 && q3[Qc.exp] === '1' && q3[Qc.lvl] === '60' && q3[Qc.issuer] === '1012848', 'Quest 67205');
  must(LV.types[8] === 'Map' && LV.types[1] === 'single' && LV.types[3] === 'single', 'Level 형식');
  must(MAP.types[8] === 'uint16' && MAP.types[9] === 'int16' && MAP.types[10] === 'int16' && MAP.types[12] === 'PlaceName' && MAP.types[17] === 'TerritoryType', 'Map 형식');
  const ttEx = TT.types.indexOf('ExVersion'); must(ttEx > 0 && TT.types[6] === 'PlaceName', 'TerritoryType 형식');
  must(EX.rows.get(0)[1] === '신생 에오르제아', 'ExVersion');
  must(NPC.rows.get(1001353)[1] === '모모디', 'ENpcResident');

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
  // 앞 퀘스트를 거슬러 올라가며 조상 모음 (깊이 제한 없이, 고리 방지)
  const ancMemo = new Map();
  function ancestors(id) {
    if (ancMemo.has(id)) return ancMemo.get(id);
    const out = new Set(), st = [id]; ancMemo.set(id, out);
    while (st.length) { const r = qn(st.pop()); if (!r) continue; for (const p of prevOf(r)) if (!out.has(p)) { out.add(p); st.push(p); } }
    return out;
  }
  // 여러 퀘스트가 같은 임무를 가리키면: 다른 후보의 뒤에 오는 것은 빼고, 남은 것 중 레벨 낮고 번호 작은 것
  function pick(set) {
    const L = [...set].filter(qn); if (!L.length) return 0;
    const keep = L.filter(a => !L.some(b => b !== a && ancestors(a).has(b)));
    (keep.length ? keep : L).sort((a, b) => (+qn(a)[Qc.lvl]) - (+qn(b)[Qc.lvl]) || a - b);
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
  let withQ = 0, viaField = 0, viaUnlock = 0, viaScript = 0;
  for (const [id, r] of CFC.rows) {
    const name = r[F.name]; if (!name || /^이벤트용 임무/.test(name)) continue; // 이름 없는 행 · 이벤트용 빈 임무는 뺌
    const ct = +r[F.ct], link = +r[F.link], content = +r[F.content];
    let q = +r[F.uq] && qn(r[F.uq]) ? +r[F.uq] : 0;
    if (q) viaField++;
    if (!q && link === 1 && icUnlock.has(content)) { q = pick(icUnlock.get(content)); if (q) viaUnlock++; }
    if (!q && link === 1 && icRefs.has(content)) { q = pick(icRefs.get(content)); if (q) viaScript++; }
    if (q) { withQ++; usedQ.add(q); }
    const tr = TT.rows.get(+r[F.terr]);
    const exp = q ? +qn(q)[Qc.exp] || 0 : (tr ? +tr[ttEx] || 0 : 0);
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
  // 표에 안 담긴 앞 퀘스트 번호는 그대로 두되(더 있음 표시용) 이름은 없음

  const X = [...EX.rows.values()].sort((a, b) => a[0] - b[0]).map(r => r[1]);
  D.sort((a, b) => a[8] - b[8] || a[2] - b[2] || a[4] - b[4] || a[9] - b[9] || a[0] - b[0]);
  const out = { v: 1, X, T, P, N, D, Q };
  const dst = path.join(__dirname, '..', 'data', 'unlock', 'unlock.json');
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.writeFileSync(dst, JSON.stringify(out));
  const g = [0, 0, 0, 0, 0, 0]; D.forEach(d => g[d[2]]++);
  const qs = Object.values(Q), un = [...usedQ].map(id => Q[id]);
  console.log(JSON.stringify({
    duties: D.length, groups: { 던전: g[0], 토벌전: g[1], 레이드: g[2], 연합: g[3], 절: g[4], 그외: g[5] },
    withUnlockQuest: withQ, viaField, viaUnlock, viaScript, quests: qs.length,
    unlockWithNpc: un.filter(q => q[3] >= 0).length, unlockWithPlace: un.filter(q => q[4] >= 0).length, unlockQuests: un.length,
    bytes: fs.statSync(dst).size
  }));
})().catch(e => { console.error(e); process.exit(1); });
