// tools/mount-more.js — 탈것 도감 덧자료 data/coll/mount-more.json 만들기
// 사용: node tools/mount-more.js [CSV 폴더]   — 폴더는 coll-build.js · coll-src.js 와 같이 씀 (없으면 저절로 받음)
//   먼저 coll-build.js 를 돌려 data/coll/mount.json 을 새로 만든 뒤 돌린다. 여러 번 돌려도 결과가 같다.
//
// mount-more.json 칸
//   S 묶음 [{ k 짧은 이름, c 갈래, n 묶음 이름, x 확장팩(0 = 여러 확장팩 · 상관없음), m [탈것 id… 모으는 순서], r 다 모으면 받는 탈것 id | 0,
//             q 받는 퀘스트 이름, o [같은 곳에서 나오지만 조건에는 없는 탈것 id…] }]
//   M { 탈것 id: {
//     x 확장팩 2 신생 3 창천 4 홍련 5 칠흑 6 효월 7 황금 (정할 수 없으면 없음) · xb 그 근거 (임무 · 퀘스트 · 지역 · 업적 레벨 · 제작 레벨)
//     a 지금 얻을 수 있는지: y 늘 됨 · e 행사 때만 · p 유료/특전 · n 이제 못 얻음 (확인 안 됐으면 없음)
//     s 얻는 법이 저마다 다를 때만: 얻는 법 순번(mount.json E[5])대로 한 글자씩 y·e·p·n·? — 예: "ye"
//     t 1 = 장터에서 사고팔 수 있음
//     f [먼저 모아야 하는 탈것 id…]
//     w [[시작, 끝]…] 한국 공식 누리집에서 확인한 행사 기간 (옛것 → 새것. 끝날이 오늘보다 뒤면 지금 열려 있음)
//     h [얻는 법 순번대로 덧붙는 한 줄 | 0] (임무 레벨 · 해금 퀘스트 · 앞 퀘스트 · 우호도)
//     o 한 줄 안내 } }
//   C { 화폐 id: 모으는 법 } · N [큰 그림이 없는 탈것 id…] · D 사람이 확인한 날짜 · v 모양 번호
//
// 근거: 임무 · 퀘스트 · 지역 · 상점은 게임 데이터 번호. 행사 기간 · 지금 되는지 · 화폐 모으는 법은 사람이 한국 공식 누리집에서 확인한 표 tools/data/mount-ko.json.
//   기린 류 퀘스트의 필요 탈것도 이 표에 있고(게임 표에는 조건 칸이 없음 · 공식 패치노트의 수락 조건), 여기서 토벌전 번호 · 보상 퀘스트로 한 번 더 맞춰 본다.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), https = require('https');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'data', 'coll'), DIR = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'mount-more-'));
const KO = 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/';
const PUB = { 'instance-sources': 'https://raw.githubusercontent.com/ffxiv-teamcraft/ffxiv-teamcraft/staging/libs/data/src/lib/json/instance-sources.json' };
const SHEETS = ['Item', 'Quest', 'JournalGenre', 'ContentFinderCondition', 'TerritoryType', 'PlaceName', 'Achievement', 'AchievementCategory', 'AchievementKind'];
const get = (u, d) => new Promise((ok, no) => https.get(u, { headers: { 'User-Agent': 'Mozilla/5.0' } }, r => { if (r.statusCode !== 200) { r.resume(); return no(new Error(u + ' HTTP ' + r.statusCode)); } const f = fs.createWriteStream(d + '.part'); r.pipe(f); f.on('finish', () => f.close(() => { fs.renameSync(d + '.part', d); ok(); })); }).on('error', no));
function parse(t) {
  const R = []; let r = [], f = '', q = false;
  for (let i = t.charCodeAt(0) === 0xFEFF ? 1 : 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; } else if (c === '"') q = true; else if (c === ',') { r.push(f); f = ''; } else if (c === '\n') { r.push(f); R.push(r); r = []; f = ''; } else if (c !== '\r') f += c; }
  if (f || r.length) { r.push(f); R.push(r); } return R;
}
const sheet = n => { const r = parse(fs.readFileSync(path.join(DIR, n + '.csv'), 'utf8')), rows = r.slice(3).filter(x => x.length > 1), by = {}; rows.forEach(x => { by[x[0]] = x; }); return { rows, by, c: k => { const i = r[1].indexOf(k); if (i < 0) throw new Error(n + ': 칸 없음 ' + k); return i; } }; };
const must = (c, m) => { if (!c) throw new Error('확인 실패: ' + m); };
const clean = s => String(s || '').replace(/<[^>]*>|[\ue000-\uf8ff\u200b-\u200f\u00ad]/g, '').replace(/\s+/g, ' ').trim();
const json = f => JSON.parse(fs.readFileSync(f, 'utf8'));

(async () => {
  fs.mkdirSync(path.join(DIR, 'pub'), { recursive: true });
  for (const s of SHEETS) { const d = path.join(DIR, s + '.csv'); if (!fs.existsSync(d)) await get(KO + s + '.csv', d); }
  for (const n in PUB) { const d = path.join(DIR, 'pub', n + '.json'); if (!fs.existsSync(d)) await get(PUB[n], d); }
  const J = json(path.join(OUT, 'mount.json')), WH = json(path.join(OUT, 'where.json')), HM = json(path.join(__dirname, 'data', 'mount-ko.json'));
  const E = J.E, by = {}; E.forEach(e => { by[e[0]] = e; });
  const txt = (e, k) => e[5].filter(h => h[0] === k).flatMap(h => h.slice(1).map(i => J.T[i]));
  const has = (e, k) => e[5].some(h => h[0] === k), cur = e => e[5].filter(h => h[0] === 's').map(h => h[1]), curN = e => cur(e).map(c => J.C[c][0]);

  const I = sheet('Item'), Q = sheet('Quest'), CF = sheet('ContentFinderCondition'), TT = sheet('TerritoryType'), PN = sheet('PlaceName'), A = sheet('Achievement'), AC = sheet('AchievementCategory'), AK = sheet('AchievementKind');
  const exT = t => TT.by[t] ? +TT.by[t][TT.c('ExVersion')] : -1; must(exT(1185) === 5 && exT(819) === 3 && exT(144) === 0, 'TerritoryType 확장팩 칸');
  /* 임무 이름 → [확장팩, 레벨, 템렙, 해금 퀘스트] */
  const duty = {}, dutyC = {}; for (const r of CF.rows) { const n = clean(r[CF.c('Name')]); if (!n || duty[n]) continue; duty[n] = [exT(r[CF.c('TerritoryType')]), +r[CF.c('ClassJobLevel{Required}')], +r[CF.c('ItemLevel{Required}')], r[CF.c('UnlockQuest')]]; if (r[CF.c('ContentLinkType')] === '1') dutyC[r[CF.c('Content')]] = n; }
  must(duty['극 이프리트 토벌전'][0] === 0 && duty['종극의 결전'][0] === 4, '임무 확장팩');
  const dutyOf = t => { if (duty[t]) return duty[t]; const m = ['망자의 궁전', '천궁탑', '에우레카 오르토스', '노르브란트 순례길'].find(x => t.includes(x)); if (m) return duty[Object.keys(duty).find(n => n.startsWith(m))]; const p = Object.keys(duty).find(n => n.length > 5 && t.startsWith(n)); return p ? duty[p] : null; };
  /* 지역 이름 → 확장팩 (같은 이름이 여럿이면 가장 많이 쓰인 들판 · 도시) */
  const zone = {}; for (const r of TT.rows) { const n = clean((PN.by[r[TT.c('PlaceName')]] || [])[PN.c('Name')]), u = +r[TT.c('TerritoryIntendedUse')]; if (!n) continue; if (!(n in zone) || u < zone[n][1]) zone[n] = [+r[TT.c('ExVersion')], u]; }
  const exZ = n => zone[n] ? zone[n][0] : -1; must(exZ('툴라이욜라') === 5 && exZ('모르도나') === 0 && exZ('이딜샤이어') === 1, '지역 확장팩');
  const FO = [['에우레카: ', '에우레카: 아네모스 지대'], ['아네모스', '에우레카: 아네모스 지대'], ['남부 전선', '남부 보즈야 전선'], ['남부 보즈야', '남부 보즈야 전선'], ['군힐드', '군힐드 사원'], ['달리아다', '자트노르 고원'], ['초승달 섬', '초승달 섬 남부']]; FO.forEach(x => must(zone[x[1]], '지역 ' + x[1]));
  /* 퀘스트 */
  const qn = {}; Q.rows.forEach(r => { const n = clean(r[Q.c('Name')]); if (n) (qn[n] = qn[n] || []).push(r); }); must(qn['황금의 유산'][0][3] === '5' && qn['황금의 유산'][0][5] === '100' && clean(Q.by['71008'][1]) === '발동', 'Quest 확장팩 · 레벨 칸');
  const isl = qn['출항! 가자, 무인도로!'][0], prevQ = r => { const p = [10, 12, 13].map(i => Q.by[r[i]]).filter(Boolean); return p.length === 1 ? clean(p[0][1]) : ''; };
  /* 업적 */
  const ach = {}; A.rows.forEach(r => { const n = clean(r[A.c('Name')]); if (n && !ach[n]) ach[n] = r; }); const aCat = r => { const c = AC.by[r[A.c('AchievementCategory')]]; return clean(c[AC.c('Name')]) + '|' + clean((AK.by[c[AC.c('AchievementKind')]] || [])[AK.c('Name')]); };
  const inst = json(path.join(DIR, 'pub', 'instance-sources.json'));

  /* 화폐 → 나오는 임무 */
  const dKind = ['it', 'ir', 'id'], C = {}, cDuty = {};
  for (const c of new Set(E.flatMap(cur))) {
    const L = [...new Set((inst[c] || []).map(i => dutyC[i]).filter(Boolean))], own = E.filter(e => cur(e).includes(c)), e0 = own[0];
    if (!L.length && own.length === 1) { const d = dKind.flatMap(k => txt(e0, k)); if (d.length) L.push(...d); }
    if (L.length) cDuty[c] = L;
    if (HM.cur[c]) C[c] = HM.cur[c];
    else if (L.length) C[c] = `「${L.join('」 · 「')}」${L.length > 1 || /[가-힣]$/.test(L[0]) && (L[0].charCodeAt(L[0].length - 1) - 0xAC00) % 28 ? '을' : '를'} 깨면 받음`;
    else if (e0[8]) C[c] = `${e0[8][0]}족 우호부족 퀘스트 보상`;
    else throw new Error('모으는 법 없는 화폐 ' + c + ' ' + J.C[c][0]);
  }
  Object.keys(HM.cur).forEach(c => must(J.C[c], '쓰이지 않는 화폐 ' + c));

  /* ── 탈것마다 ── */
  const FEASTN = /「더 피스트」/, M = {}, SET = {}; HM.set.forEach(s => { SET[s.r] = s; });
  for (const e of E) {
    const id = e[0], m = M[id] = {}; let x = -1, xb = ''; const setX = (v, b) => { if (x < 0 && v >= 0) { x = v; xb = b; } };
    if (HM.x[id]) setX(HM.x[id] - 2, id === 246 || id === 385 || id === 216 ? '지역' : '화폐');
    const h = e[5].map((w, n) => {
      const L = w.slice(1).map(i => J.T[i]), k = w[0], wh = (WH.m[id] || {})[n], z = Array.isArray(wh) && !Array.isArray(wh[0]) ? WH.Z[WH.P[wh[0]][1]][0] : '';
      if (['id', 'it', 'ir', 'dd', 'tm'].includes(k)) {
        const d = dutyOf(L[0]); if (!d) { must(false, '임무 ' + L[0]); } setX(d[0], '임무');
        if (k === 'dd') return d[1] > 1 ? `레벨 ${d[1]}부터` : 0; if (k === 'tm') return 0;
        const u = Q.by[d[3]] && clean(Q.by[d[3]][1]); return [`레벨 ${d[1]}`, d[2] ? `템렙 ${d[2]}` : '', u ? `해금 퀘스트 「${u}」` : ''].filter(Boolean).join(' · ');
      }
      if (k === 'q') { const r = qn[L[0]][0]; must(r, '퀘스트 ' + L[0]); setX(L[0].startsWith('드디어 내 초코보를') || r[3] ? +r[3] : 0, '퀘스트'); const p = L.length > 1 ? '' : prevQ(r); return [+r[5] > 1 ? `레벨 ${r[5]}` : '', p ? `앞 퀘스트 「${p}」` : '', HM.q[id] || ''].filter(Boolean).join(' · ') || 0; }
      if (k === 'a') { const r = ach[L[0]]; must(r, '업적 ' + L[0]); const lv = +r[A.c('Points') - 1], c = aCat(r); if (/마물 사냥|특수 필드|\|탐험|\|아이템/.test(c) && lv > 50) setX(Math.floor((lv - 1) / 10) - 4, '업적 레벨'); return 0; }
      if (k === 'fo') { const f = FO.find(y => L[0].includes(y[0])); must(f, '필드 ' + L[0]); setX(exZ(f[1]), '지역'); return 0; }
      if (k === 'co') { setX(exZ('행성 파엔나'), '지역'); return 0; } if (k === 'sk') { setX(exZ('창천 거리'), '지역'); return 0; } if (k === 'is') { setX(+isl[3], '퀘스트'); return 0; }
      if (k === 'r') { setX(Math.floor((w[2] - 1) / 10) - 4, '제작 레벨'); return 0; }
      if (k === 's' || k === 'g') {
        const c = k === 's' ? w[1] : 0; if (c && cDuty[c] && !/보물고/.test(cDuty[c][0])) { const d = dutyOf(cDuty[c][0]); if (d) setX(d[0], '임무'); }
        if (z === '이름 없는 섬') setX(+isl[3], '퀘스트'); else if (e[8] && z) setX(exZ(z), '지역');
        else if (z && exZ(z) > 0 && !/쿠로의|환상잎|트로피|명예/.test(c ? J.C[c][0] : '') && !e[7]) setX(exZ(z), '지역');
        if (e[8]) return e[8][1] ? `${e[8][0]}족 우호도 「${e[8][2]}」부터` : `「${e[8][2]}」 뒤`;
      }
      return 0;
    });
    if (x >= 0) { m.x = x + 2; m.xb = xb; }
    /* 지금 얻을 수 있는지 */
    const st = e[5].map(w => { const L = w.slice(1).map(i => J.T[i]), k = w[0];
      if (k === 'sh') return 'p'; if (k === 'pe') return 'e'; if (k === 'pv') return FEASTN.test(L[0]) || +(L[0].match(/시리즈 (\d+)/) || [])[1] < HM.series ? 'n' : 'y';
      if (k === 's') { const c = w[1]; if (c === 22403) return 'n'; if (/^희소 석판/.test(J.C[c][0]) || c === 41629) return 'e'; } if (k === 'sp') return '?'; return 'y'; });
    let a = ['y', 'p', 'e', 'n'].find(y => st.includes(y)) || ''; if (id in HM.a) { a = HM.a[id]; if (st.length === 1) st[0] = a || '?'; }
    must(a || id in HM.a, '상태 없음 ' + id + e[1]); if (a) m.a = a; if (new Set(st).size > 1) m.s = st.join('');
    if (e[4]) { const r = I.by[e[4][0]]; if (r[I.c('IsUntradable')] === 'False' && r[I.c('ItemSearchCategory')] !== '0') m.t = 1; }
    if (SET[id]) m.f = SET[id].m; if (HM.ev[id]) m.w = HM.ev[id]; while (h.length && !h[h.length - 1]) h.pop(); if (h.length) m.h = h; if (HM.o[id]) m.o = HM.o[id];
  }
  [HM.a, HM.o, HM.ev, HM.x, HM.q].forEach(o => Object.keys(o).forEach(i => must(by[i], '없는 탈것 ' + i)));

  /* ── 묶음 ── */
  const S = [], add = (k, c, n, x, L, o) => { const m = [...new Set(L.map(e => typeof e === 'number' ? e : e[0]))]; must(m.length && m.every(i => by[i]) && !S.some(s => s.k === k), '묶음 ' + k); S.push({ k, c, n, x, m, r: 0, ...o }); };
  const EX = ['신생', '창천', '홍련', '칠흑', '효월', '황금'], F = f => E.filter(f), dx = e => M[e[0]].x || 0;
  HM.set.forEach(s => { // 필요한 탈것이 모두 그 확장팩의 극 토벌전(또는 최종 결전)에서 나오고, 받는 탈것이 그 퀘스트의 보상인지 확인
    const q = txt(by[s.r], 'q'); must(q.length === 1, '보상 퀘스트 ' + s.n); const ex = +qn[q[0]][0][3] + 2;
    s.m.concat(s.o || []).forEach(i => { const t = txt(by[i], 'it'); must(t.some(n => /^극 |^종극/.test(n) && duty[n][0] + 2 === ex), `${s.n}: ${by[i][1]} 토벌전 · 확장팩`); });
    const all = F(e => txt(e, 'it').some(n => /^극 |^종극/.test(n) && !/수렵전/.test(n) && duty[n][0] + 2 === ex)).map(e => e[0]); must(all.every(i => s.m.includes(i) || (s.o || []).includes(i)), s.n + ': 빠진 극 토벌전 탈것 ' + all);
    add(s.k, '극 토벌전', s.n, ex, s.m, { r: s.r, q: q[0], ...(s.o ? { o: s.o } : {}) }); });
  add('ex-hunt', '토벌전', '수렵전', 0, F(e => txt(e, 'it').some(n => /수렵전/.test(n))));
  for (let x = 3; x < 8; x++) add('sav-' + x, '레이드', EX[x - 2] + ' 영웅 레이드 4층', x, F(e => txt(e, 'ir').some(n => /\(영웅\) 4$/.test(n)) && dx(e) === x));
  add('chaotic', '레이드', '멸 연합 레이드', 7, F(e => txt(e, 'ir').some(n => /^멸 /.test(n))));
  for (let x = 2; x < 8; x++) add('tribe-' + x, '우호부족', EX[x - 2] + ' 우호부족', x, F(e => e[8] && dx(e) === x));
  const fo = (k, n, x, re, cu) => add(k, '특수 필드', n, x, F(e => txt(e, 'fo').concat(txt(e, 'a')).some(t => re.test(t)) || curN(e).some(t => cu.test(t))));
  fo('eureka', '금단의 땅 에우레카', 4, /에우레카: |아네모스|발데시온/, /^$/); fo('bozja', '보즈야', 5, /보즈야|군힐드|남부 전선|달리아다/, /보즈야/); fo('crescent', '초승달 섬', 7, /초승달|힘의 탑/, /열두 도시|힘의 마석|마의 부적/);
  const dd = (k, n, x, re) => add(k, '딥 던전', n, x, F(e => txt(e, 'dd').some(t => t.includes(n)) || re.test(txt(e, 'a').concat(curN(e)).join('/'))));
  dd('potd', '망자의 궁전', 2, /겔모라/); dd('hoh', '천궁탑', 4, /진정한 영웅의 증거/); dd('orthos', '에우레카 오르토스', 6, /숭고한 영웅의 증거/); dd('pilgrim', '노르브란트 순례길', 7, /지고한 영웅의 증거|순례길/);
  add('variant', '변형 던전', '변형 · 파생 던전', 0, F(e => txt(e, 'id').some(t => /^파생/.test(t)) || curN(e).includes('코르보 황동화') || txt(e, 'a').some(t => /탐색기$/.test(t))));
  add('hunt', '마물 사냥', '마물 사냥', 0, F(e => txt(e, 'a').some(t => /마물 사냥꾼/.test(t)) || curN(e).some(t => /클랜원의 수기|마물 사냥 전리품/.test(t))));
  add('fate', '돌발 임무', '돌발 임무', 0, F(e => curN(e).some(t => /익시온의|어마무시|키 볼트|토크로네|두 빛깔/.test(t))));
  const aE = F(e => has(e, 'a') && !e[7] || curN(e).includes('업적 화폐')), aK = e => txt(e, 'a').map(t => aCat(ach[t]))[0] || '업적 화폐';
  const pvpA = e => /\|PvP/.test(aK(e));
  add('ach', '업적', '업적 · 업적 화폐', 0, aE.filter(e => !pvpA(e)));
  add('pvp-ach', 'PvP', 'PvP 업적 · 화폐 교환', 0, aE.filter(e => pvpA(e)).concat(F(e => curN(e).some(t => /명예 점수|트로피/.test(t)))));
  add('pvp-series', 'PvP', 'PvP 시리즈 보상', 0, F(e => txt(e, 'pv').some(t => /^시리즈/.test(t)))); add('pvp-feast', 'PvP', '더 피스트 순위 보상', 0, F(e => txt(e, 'pv').some(t => FEASTN.test(t))));
  add('cosmic', '우주 개척', '우주 개척', 6, F(e => has(e, 'co') || curN(e).some(t => /^우주 화폐|^행성 /.test(t)) || e[0] === 385));
  add('island', '무인도', '무인도', 6, F(e => has(e, 'is') || curN(e).some(t => /시엘달레|채소 교환권/.test(t)) ));
  add('treasure', '보물', '보물지도 · 보물고', 0, F(e => has(e, 'tm') || cur(e).some(c => /보물고/.test(C[c]))));
  add('firmament', '창천 거리', '이슈가르드 부흥 · 창천 거리', 3, F(e => has(e, 'sk') || curN(e).some(t => /창천 거리|창천 운동회/.test(t)) || [216, 230].includes(e[0])));
  add('khloe', '공상 수첩', '쿠로의 공상 수첩 · 환상반', 0, F(e => curN(e).some(t => /쿠로의 상장|환상잎/.test(t))));
  add('mgp', '골드 소서', '골드 소서', 0, F(e => !e[7] && curN(e).some(t => /^맨더빌/.test(t)) || e[0] === 254));
  const G = Q.c('JournalGenre'), JG = sheet('JournalGenre'); let sh = -1; { const r = qn['황금의 유산'][0]; for (let s = 0; s <= 256; s++) if (JG.by[r[G + s]] && clean(JG.by[r[G + s]][JG.c('Name')]) === '황금의 유산') { sh = s; break; } } must(sh >= 0, '퀘스트 갈래 칸');
  const gen = e => txt(e, 'q').map(n => clean((JG.by[qn[n][0][G + sh]] || [])[JG.c('Name')]))[0] || '', isM = e => txt(e, 'q').some(n => /^(신생 에오르제아|창천의 이슈가르드|홍련의 해방자|효월의 종언|황금의 유산)$/.test(gen(e)) || n === '알테마 웨폰 파괴작전');
  add('msq', '퀘스트', '주요 퀘스트', 0, F(isM)); add('side', '퀘스트', '그 밖의 퀘스트', 0, F(e => has(e, 'q') && !isM(e) && !SET[e[0]] && !e[7]));
  add('craft', '그 밖', '제작 · 채집 · 탐사', 0, F(e => has(e, 'r') || curN(e).some(t => /탈것 교환 증서|탐사 전리품/.test(t)) || txt(e, 'a').some(t => /낚시꾼/.test(t))));
  add('dungeon', '그 밖', '던전 상자', 0, F(e => txt(e, 'id').some(t => !/^파생/.test(t))));
  add('gil', '그 밖', '길로 사기', 0, F(e => has(e, 'g') && !e[8])); add('gc', '그 밖', '특별 지급 물자함 (군표)', 0, F(e => has(e, 'bx')));
  add('shop', '유료', '크리스탈샵', 0, F(e => txt(e, 'sh').includes('크리스탈샵'))); add('collector', '유료', '디지털 콜렉터', 0, F(e => txt(e, 'sh').some(t => /콜렉터/.test(t))).concat(41));
  add('pcroom', 'PC방', '가맹 PC방', 0, F(e => has(e, 'pc') || curN(e).includes('모험의 증표')));
  add('season', '행사', '계절 행사', 0, F(e => e[7] && /q/.test(e[7][1]))); add('collab', '행사', '콜라보 이벤트', 0, F(e => e[7] && /k/.test(e[7][1]) || /콜라보/.test(HM.o[e[0]] || '') || txt(e, 'it').some(n => /수렵전/.test(n)) || gen(e) === '방문자 퀘스트'));
  add('mogtreasure', '행사', '모그모그★컬렉션', 0, F(e => curN(e).some(t => /^희소 석판/.test(t)) || txt(e, 'pe').some(t => /^모그모그/.test(t)))); add('promo', '행사', '증정 · 제휴 이벤트', 0, F(e => txt(e, 'pe').some(t => !/^모그모그/.test(t)) || [34, 52, 59, 337].includes(e[0])));
  add('gone', '행사', '이제 못 얻음', 0, F(e => M[e[0]].a === 'n'));
  const inS = new Set(S.flatMap(s => s.m.concat(s.r || [], s.o || []))), out = E.filter(e => !inS.has(e[0]));
  const N = E.filter(e => !fs.existsSync(path.join(ROOT, 'assets', 'mount', e[0] + '.webp'))).map(e => e[0]);
  const f = path.join(OUT, 'mount-more.json'), t = JSON.stringify({ v: 1, D: HM.date, S, N, C, M });
  const bad = t.match(/https?:|teamcraft|ffxivcollect|garland|inven|xivapi|치지직|twitch/i); must(!bad, '사이트 이름 ' + bad);
  fs.writeFileSync(f, t);
  console.log('크기', Buffer.byteLength(t), '묶음', S.length, '묶음에 없는 것', out.map(e => e[0] + e[1]).join(', ') || '없음', '· 그림 없음', N.join(','));
  S.forEach(s => console.log(' ', s.k, s.c, '|', s.n, 'x' + s.x, s.m.length, s.r ? '→ ' + by[s.r][1] : '', process.argv.includes('--list') ? s.m.map(i => by[i][1]).join(', ') : ''));
  const ct = k => E.reduce((o, e) => { const v = M[e[0]][k] || '?'; o[v] = (o[v] || 0) + 1; return o; }, {}); console.log('상태', ct('a'), '확장팩', ct('x'), '장터', ct('t'));
  console.log('확장팩 못 정함:', E.filter(e => !M[e[0]].x).map(e => e[1]).join(', '));
})().catch(e => { console.error(e); process.exit(1); });
