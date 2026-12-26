// tools/minion-more.js — 꼬마 친구 도감 덧자료 data/coll/minion-more.json 만들기 (tools/mount-more.js 와 같은 모양)
// 사용: node tools/minion-more.js [CSV 폴더] [--list]   — 폴더는 coll-build.js · coll-src.js · mount-more.js 와 같이 씀 (없으면 저절로 받음)
//   먼저 coll-build.js 를 돌려 data/coll/minion.json 을 새로 만든 뒤 돌린다. 여러 번 돌려도 결과가 같다. 큰 그림(assets/minion)을 넣은 뒤에도 다시 돌린다(N 칸).
//
// minion-more.json 칸 = mount-more.json 과 같음 (S · M · C · N · D · v 의 뜻은 tools/mount-more.js 머리말). 다른 점만:
//   S 의 r 은 모두 0 — 다른 꼬마 친구를 모아야 받는 꼬마 친구는 게임에 없음 (13종류를 모으면 탈것을 받는 업적은 M.o 한 줄로)
//   M.x 는 임무 · 퀘스트 · 우호부족 지역 · 제작 레벨로 정하고, 여러 곳에서 나오면 게임에 처음 나온 버전으로 정함 (xb = '버전' · 버전 자료에 없으면 없음). 유료 · 행사뿐이면 없음
//   M.s 의 ? = 그 얻는 법이 지금 되는지 확인 안 됨
//   M.h 에는 집사 레벨(탐색수행) · 잠수함 등급(탐사)도 적음. 이름이 여럿이면 가장 낮은 것
//   N 은 assets/minion 폴더가 아직 없으면 빈 줄
//
// 근거: 임무 · 퀘스트 · 지역 · 탐험은 게임 데이터 번호. 행사 기간 · 지금 되는지 · 화폐 모으는 법은 사람이 한국 공식 누리집에서 확인한 표 tools/data/minion-ko.json
//   { cur 화폐 → 한 줄 (탈것과 같은 화폐는 mount-ko.json 의 글을 그대로 씀) · evs 탈것과 같은 행사 (기간을 mount-ko.json 에서 가져옴) · ev 행사 기간 · a 상태 ('' = 확인 못 함) · o 한 줄 안내 · yo 요괴 13종 업적 · fan 크리스탈샵 팬페스티벌 상품 }
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), https = require('https');
const ARG = process.argv.slice(2).filter(a => a[0] !== '-'), ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'data', 'coll'), DIR = ARG[0] || fs.mkdtempSync(path.join(os.tmpdir(), 'minion-more-'));
const KO = 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/';
const PUB = { 'instance-sources': 'https://raw.githubusercontent.com/ffxiv-teamcraft/ffxiv-teamcraft/staging/libs/data/src/lib/json/instance-sources.json', minions: 'https://ffxivcollect.com/api/minions?limit=5000' };
const SHEETS = ['Item', 'Quest', 'JournalGenre', 'ContentFinderCondition', 'TerritoryType', 'PlaceName', 'Achievement', 'AchievementCategory', 'AchievementKind', 'RetainerTask', 'RetainerTaskRandom', 'SubmarineExploration'];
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
  const J = json(path.join(OUT, 'minion.json')), WH = json(path.join(OUT, 'where.json')), HM = json(path.join(__dirname, 'data', 'minion-ko.json')), MT = json(path.join(__dirname, 'data', 'mount-ko.json'));
  const E = J.E, by = {}; E.forEach(e => { by[e[0]] = e; });
  const txt = (e, k) => e[5].filter(h => h[0] === k).flatMap(h => h.slice(1).map(i => J.T[i])), has = (e, k) => e[5].some(h => h[0] === k);
  const cs = h => h.filter((_, i) => i % 2), cur = e => e[5].filter(h => h[0] === 's').flatMap(h => cs(h.slice(0)).map(Number)), curN = e => cur(e).map(c => J.C[c][0]);
  Object.keys(HM.cur).forEach(c => { must(J.C[c], '쓰이지 않는 화폐 ' + c); must(!MT.cur[c], '탈것 표에 이미 있는 화폐 ' + c); }); must(HM.series === MT.series, 'PvP 시리즈 번호가 탈것 표와 다름');
  const CUR = Object.assign({}, MT.cur, HM.cur), EV = Object.assign({}, HM.ev); HM.evs.forEach(s => s.m.forEach(i => { must(by[i] && by[i][7] ? by[i][7][0] === s.n : cur(by[i]).includes(41629), s.n + ' ' + i); must(MT.ev[s.mount], '탈것 행사 ' + s.mount); EV[i] = MT.ev[s.mount]; }));

  const I = sheet('Item'), Q = sheet('Quest'), JG = sheet('JournalGenre'), CF = sheet('ContentFinderCondition'), TT = sheet('TerritoryType'), PN = sheet('PlaceName'), A = sheet('Achievement'), AC = sheet('AchievementCategory'), AK = sheet('AchievementKind');
  const exT = t => TT.by[t] ? +TT.by[t][TT.c('ExVersion')] : -1; must(exT(1185) === 5 && exT(819) === 3 && exT(144) === 0, 'TerritoryType 확장팩 칸');
  /* 임무 이름 → [확장팩, 레벨, 템렙, 해금 퀘스트] */
  const duty = {}, dutyC = {}; for (const r of CF.rows) { const n = clean(r[CF.c('Name')]); if (!n || duty[n]) continue; duty[n] = [exT(r[CF.c('TerritoryType')]), +r[CF.c('ClassJobLevel{Required}')], +r[CF.c('ItemLevel{Required}')], r[CF.c('UnlockQuest')]]; if (r[CF.c('ContentLinkType')] === '1') dutyC[r[CF.c('Content')]] = n; }
  must(duty['극 이프리트 토벌전'][0] === 0 && duty['종극의 결전'][0] === 4, '임무 확장팩');
  const DD = ['망자의 궁전', '천궁탑', '에우레카 오르토스', '노르브란트 순례길'], dutyOf = t => { if (duty[t]) return duty[t]; const m = DD.find(x => t.includes(x)); return m ? duty[Object.keys(duty).find(n => n.startsWith(m))] : null; };
  const zone = {}; for (const r of TT.rows) { const n = clean((PN.by[r[TT.c('PlaceName')]] || [])[PN.c('Name')]), u = +r[TT.c('TerritoryIntendedUse')]; if (!n) continue; if (!(n in zone) || u < zone[n][1]) zone[n] = [+r[TT.c('ExVersion')], u]; }
  const exZ = n => zone[n] ? zone[n][0] : -1; must(exZ('툴라이욜라') === 5 && exZ('모르도나') === 0 && exZ('이딜샤이어') === 1, '지역 확장팩');
  /* 퀘스트 · 업적 */
  const qn = {}; Q.rows.forEach(r => { const n = clean(r[Q.c('Name')]); if (n) (qn[n] = qn[n] || []).push(r); }); must(qn['황금의 유산'][0][3] === '5' && qn['황금의 유산'][0][5] === '100' && clean(Q.by['71008'][1]) === '발동', 'Quest 확장팩 · 레벨 칸');
  const prevQ = r => { const p = [10, 12, 13].map(i => Q.by[r[i]]).filter(Boolean); return p.length === 1 ? clean(p[0][1]) : ''; };
  const G = Q.c('JournalGenre'); let sh = -1; { const r = qn['황금의 유산'][0]; for (let s = 0; s <= 256; s++) if (JG.by[r[G + s]] && clean(JG.by[r[G + s]][JG.c('Name')]) === '황금의 유산') { sh = s; break; } } must(sh >= 0, '퀘스트 갈래 칸');
  const gen = n => clean((JG.by[qn[n][0][G + sh]] || [])[JG.c('Name')]);
  const ach = {}; A.rows.forEach(r => { const n = clean(r[A.c('Name')]); if (n && !ach[n]) ach[n] = r; }); const aCat = r => { const c = AC.by[r[A.c('AchievementCategory')]]; return clean(c[AC.c('Name')]) + '|' + clean((AK.by[c[AC.c('AchievementKind')]] || [])[AK.c('Name')]); };
  must(ach['요괴들의 친구'][A.c('Item')] === '15431' && clean(I.by[15431][I.c('Name')]) === '위스퍼호 열쇠', '요괴 13종 업적');
  /* 집사 탐색수행 → 집사 레벨 · 잠수함 해역 → 등급 */
  const RT = sheet('RetainerTask'), RR = sheet('RetainerTaskRandom'), SE = sheet('SubmarineExploration'), rLv = {}, sRk = {};
  RT.rows.forEach(r => { if (r[RT.c('IsRandom')] === 'True') { const t = RR.by[r[RT.c('Task')]], n = t && clean(t[RR.c('Name')]); if (n) rLv[n] = +r[RT.c('RetainerLevel')]; } });
  SE.rows.forEach(r => { const n = clean(r[SE.c('Destination')]).replace(/^[A-Z]{1,2} /, ''); if (n && !(n in sRk)) sRk[n] = +r[SE.c('RankReq')]; });
  const inst = json(path.join(DIR, 'pub', 'instance-sources.json')), VER = {}; json(path.join(DIR, 'pub', 'minions.json')).results.forEach(m => { VER[m.id] = parseFloat(m.patch); });

  /* 화폐 → 모으는 법 */
  const C = {}, ro = s => { const c = s.charCodeAt(s.length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 ? '을' : '를'; };
  for (const c of new Set(E.flatMap(cur))) { const own = E.find(e => cur(e).includes(c)), L = [...new Set((inst[c] || []).map(i => dutyC[i]).filter(Boolean))];
    if (CUR[c]) C[c] = CUR[c]; else if (own[8]) C[c] = `${own[8][0]}족 우호부족 퀘스트 보상`; else if (L.length) C[c] = `「${L.join('」 · 「')}」${ro(L[L.length - 1])} 깨면 받음`; else throw new Error('모으는 법 없는 화폐 ' + c + ' ' + J.C[c][0]); }

  /* ── 꼬마 친구마다 ── */
  const OLD = [9276, 9277, 9278, 9279, 13356, 14944, 16778, 24186, 33329], NOW = [41629, 49122, 51750, 51751], M = {};
  const lvl = d => { const u = Q.by[d[3]] && clean(Q.by[d[3]][1]); return [`레벨 ${d[1]}`, d[2] ? `템렙 ${d[2]}` : '', u ? `해금 퀘스트 「${u}」` : ''].filter(Boolean).join(' · '); };
  for (const e of E) {
    const id = e[0], m = M[id] = {}, X = {}, at = (k, v) => { if (v >= 0 && !(k in X)) X[k] = v; };
    const place = n => { const wh = (WH.c[id] || {})[n], p = Array.isArray(wh) && !Array.isArray(wh[0]) ? WH.P[wh[0]] : null; return p ? [WH.Z[p[1]][0], p[4]] : ['', /신생제|달걀|발렌티온/.test(typeof wh === 'string' ? wh : '') ? 1 : 0]; };
    const h = e[5].map((w, n) => {
      const L = w.slice(1).map(i => J.T[i]), k = w[0];
      if (['id', 'it', 'ir'].includes(k)) { const d = L.map(t => { const y = dutyOf(t); must(y, '임무 ' + t); return y; }).sort((a, b) => a[1] - b[1] || a[2] - b[2])[0]; at('임무', d[0]); return lvl(d); }
      if (k === 'dd') { const d = L.map(t => { const y = dutyOf(t); must(y, '딥 던전 ' + t); return y; }).sort((a, b) => a[1] - b[1])[0]; if (e[5].length === 1) at('임무', d[0]); return d[1] > 1 ? `레벨 ${d[1]}부터` : 0; }
      if (k === 'q') { const r = (qn[L[0]] || [])[0]; must(r, '퀘스트 ' + L[0]); if (!e[7]) at('퀘스트', +r[3]); const p = L.length > 1 ? '' : prevQ(r); return [+r[5] > 1 ? `레벨 ${r[5]}` : '', p ? `앞 퀘스트 「${p}」` : ''].filter(Boolean).join(' · ') || 0; }
      if (k === 'a') { must(ach[L[0]], '업적 ' + L[0]); return 0; }
      if (k === 'r') { at('제작 레벨', Math.max(0, Math.floor((w[2] - 1) / 10) - 4)); return 0; }
      if (k === 've') { const v = L.map(t => rLv[t]); must(v.every(Boolean), '탐색수행 ' + L); return `집사 레벨 ${Math.min(...v)}부터`; }
      if (k === 'vo') { const v = L.map(t => sRk[t]); must(v.every(y => y > 0), '해역 ' + L + v); return `잠수함 등급 ${Math.min(...v)}부터`; }
      if ((k === 's' || k === 'g') && e[8]) { const z = place(n)[0]; if (z) at('지역', exZ(z)); return e[8][1] ? `${e[8][0]}족 우호도 「${e[8][2]}」부터` : `「${e[8][2]}」 뒤`; }
      return 0;
    });
    /* 지금 얻을 수 있는지 */
    const st = e[5].map((w, n) => { const L = w.slice(1).map(i => J.T[i]), k = w[0];
      if (k === 'sh') return 'p'; if (k === 'pe') return 'e'; if (k === 'pv') return +(L[0].match(/시리즈 (\d+)/) || [])[1] < HM.series ? 'n' : 'y';
      if (k === 's' && OLD.includes(w[1])) return 'n'; if (k === 's' && NOW.includes(w[1])) return 'e'; if (k === 'sp') return '?';
      if (k === 'g' && !e[8] && place(n)[1]) return 'e'; if (k === 'g' && (WH.c[id] || {})[n] === '방랑 모그리') return '?'; return 'y'; });
    let a = ['y', 'p', 'e', 'n'].find(y => st.includes(y)) || ''; if (id in HM.a) { a = HM.a[id]; if (st.length === 1) st[0] = a || '?'; }
    must(a || id in HM.a, '상태 없음 ' + id + e[1]); if (a) m.a = a; if (new Set(st).size > 1) m.s = st.join('');
    if (!e[7] && e[5].some(w => !['sh', 'sp', 'pe', 'pc', 'pv', 'wt'].includes(w[0]))) at('버전', Math.floor(VER[id] || 0) - 2);
    const b = ['임무', '퀘스트', '지역', '제작 레벨', '버전'].find(k => k in X); if (b) { m.x = X[b] + 2; m.xb = b; }
    if (e[4]) { const r = I.by[e[4][0]]; if (r[I.c('IsUntradable')] === 'False' && r[I.c('ItemSearchCategory')] !== '0') m.t = 1; }
    if (EV[id]) m.w = EV[id]; while (h.length && !h[h.length - 1]) h.pop(); if (h.length) m.h = h; const o = HM.o[id] || (HM.evs[0].m.includes(id) ? HM.yo : ''); if (o) m.o = o;
  }
  [HM.a, HM.o, HM.ev].forEach(o => Object.keys(o).forEach(i => must(by[i], '없는 꼬마 친구 ' + i)));
  const day = d => /^20\d\d-[01]\d-[0-3]\d$/.test(d); Object.values(EV).forEach(w => must(w.every((x, i) => day(x[0]) && day(x[1]) && x[0] <= x[1] && (!i || w[i - 1][0] < x[0])), '행사 기간 ' + JSON.stringify(w)));

  /* ── 묶음 ── */
  const S = [], add = (k, c, n, x, L) => { const m = [...new Set(L.map(e => typeof e === 'number' ? e : e[0]))]; if (!m.length) return; must(m.every(i => by[i]) && !S.some(s => s.k === k), '묶음 ' + k); S.push({ k, c, n, x, m, r: 0 }); };
  const EX = ['신생', '창천', '홍련', '칠흑', '효월', '황금'], F = f => E.filter(f), dx = e => M[e[0]].x || 0, ver = e => Math.floor(VER[e[0]] || 0), T = (k, re) => F(e => txt(e, k).some(t => re.test(t))), U = re => F(e => curN(e).some(t => re.test(t)));
  const dEx = (e, k, no) => txt(e, k).filter(t => !(no && no.test(t))).map(t => dutyOf(t)[0] + 2), dLv = (e, k) => Math.min(...txt(e, k).map(t => dutyOf(t)[1] * 1000 + dutyOf(t)[2])), VA = /^(상급 |파생 )?변형 던전|^파생 던전/;
  const uni = (...L) => [...new Set(L.flat())];
  add('trial', '토벌전', '토벌전', 0, F(e => has(e, 'it')).concat(F(e => curN(e).some(t => /티타니아의 날개|수호룡의 비늘/.test(t)))));
  for (let x = 2; x < 8; x++) add('raid-' + x, '레이드', EX[x - 2] + ' 레이드', x, F(e => dEx(e, 'ir').includes(x) || x === 2 && txt(e, 'a').includes('최후의 대미궁을 제패한 자: 1단계')).sort((a, b) => dLv(a, 'ir') - dLv(b, 'ir')));
  for (let x = 2; x < 8; x++) add('dun-' + x, '던전', EX[x - 2] + ' 던전', x, F(e => dEx(e, 'id', VA).includes(x)).sort((a, b) => dLv(a, 'id') - dLv(b, 'id')));
  add('variant', '변형 던전', '변형 던전', 0, uni(T('id', VA), U(/코르보 황동화/)));
  const dd = (k, n, x, re) => add(k, '딥 던전', n, x, uni(F(e => txt(e, 'dd').some(t => t.includes(n))), U(re)));
  dd('potd', '망자의 궁전', 2, /겔모라/); dd('hoh', '천궁탑', 4, /천궁의 토기/); dd('orthos', '에우레카 오르토스', 6, /^$/); dd('pilgrim', '노르브란트 순례길', 7, /호화로운 향유/);
  for (let x = 2; x < 8; x++) add('tribe-' + x, '우호부족', EX[x - 2] + ' 우호부족', x, F(e => e[8] && dx(e) === x));
  add('eureka', '특수 필드', '금단의 땅 에우레카', 4, T('fo', /아네모스|파고스|피로스|히다토스/)); add('bozja', '특수 필드', '보즈야', 5, uni(T('fo', /남부 전선|고원|군힐드|라쿠스/), U(/보즈야/)));
  for (let x = 4; x < 8; x++) add('cres-' + x, '특수 필드', `초승달 섬 남부 상자 · ${EX[x - 2]} 때 나온 꼬마 친구`, 7, F(e => txt(e, 'fo').some(t => /남부편/.test(t)) && ver(e) === x && x < 7));
  add('crescent', '특수 필드', '초승달 섬', 7, uni(T('fo', /북부편/), F(e => txt(e, 'fo').some(t => /남부편/.test(t)) && ver(e) === 7), U(/열두 도시|힘의 마석|마의 부적/)));
  add('hunt', '마물 사냥', '마물 사냥', 0, U(/동맹 휘장|센추리오 휘장|마물 사냥 전리품/));
  add('fate-2', '돌발 임무', '신생 · 창천 돌발 임무', 0, F(e => has(e, 'fa') && ver(e) < 4)); add('fate-4', '돌발 임무', '홍련부터 돌발 임무', 0, uni(F(e => has(e, 'fa') && ver(e) >= 4), U(/살생석|익시온|아르케오타니아|어마무시|다이바디파/))); add('gem', '돌발 임무', '두 빛깔 보석', 0, U(/두 빛깔/));
  add('tm-aqua', '보물', '보물고 아쿠아폴리스', 3, T('tm', /아쿠아폴리스/)); add('tm-late', '보물', '우즈네어 · 리예 기아 · 그 뒤 보물고', 0, T('tm', /우즈네어|리예 기아|익사이트론|엘피스|볼트|세노테/)); add('tm-map', '보물', '오래된 지도 상자', 0, T('tm', /(오래된|숨겨진) 지도/));
  add('lotto', '우주 개척', '우주 복권', 0, T('co', /우주 복권/)); add('record', '우주 개척', '고대 기록', 0, T('co', /고대 기록/));
  add('island', '무인도', '무인도', 6, uni(U(/시엘달레/), F(e => has(e, 'is'))));
  add('kupo', '창천 거리', '창천 거리 쿠뽀 복권', 3, T('sk', /쿠뽀/)); add('sky-box', '창천 거리', '운동회 선물상자', 3, T('sk', /운동회/)); add('sky', '창천 거리', '창천 거리 진흥권 · 업적', 3, uni(U(/창천 거리/), T('a', /창천 거리/)));
  add('mgp', '골드 소서', '골드 소서', 0, uni(U(/^맨더빌 골드 소서 (포인트|화폐)/), T('a', /공방전|전략가/)));
  for (const [k, n, f] of [['ve-3', '집사 탐험 · 신생 · 창천', v => v < 4], ['ve-4', '집사 탐험 · 홍련 · 칠흑', v => v > 3 && v < 6], ['ve-6', '집사 탐험 · 효월 · 황금', v => v > 5]]) add(k, '탐사', n, 0, F(e => has(e, 've') && f(ver(e))));
  add('vo', '탐사', '잠수함 탐사', 0, F(e => has(e, 'vo')));
  for (const [k, n, x, f] of [['craft-2', '신생 제작', 2, l => l <= 50], ['craft-3', '창천 제작', 3, l => l > 50 && l <= 60], ['craft-4', '홍련부터 제작', 0, l => l > 60]]) add(k, '제작', n, x, F(e => e[5].some(h => h[0] === 'r' && f(h[2]))));
  add('gather', '제작', '채집 · 텃밭 · 분해', 0, F(e => has(e, 'ga') && !txt(e, 'ga').some(t => /낚시/.test(t)))); add('fish', '제작', '낚시', 0, uni(T('ga', /낚시/), T('a', /낚시|낚는 자|갈매기|물고기/)));
  const isM = n => /^(신생 에오르제아|창천의 이슈가르드|홍련의 해방자|칠흑의 반역자|효월의 종언|황금의 유산)$/.test(gen(n)) || /^(제7성력|용시전쟁|해방전쟁|성배전쟁|최후|여명|미지)/.test(gen(n));
  const qE = F(e => has(e, 'q') && !e[7]); if (process.argv.includes('--list')) qE.forEach(e => console.log('   퀘스트 갈래', e[1], txt(e, 'q')[0], gen(txt(e, 'q')[0])));
  add('msq', '퀘스트', '주요 퀘스트', 0, qE.filter(e => isM(txt(e, 'q')[0]))); add('side-2', '퀘스트', '신생 그 밖의 퀘스트', 2, qE.filter(e => !isM(txt(e, 'q')[0]) && dx(e) === 2)); add('side-3', '퀘스트', '창천부터 그 밖의 퀘스트', 0, qE.filter(e => !isM(txt(e, 'q')[0]) && dx(e) > 2));
  add('ach', '업적', '업적', 0, F(e => has(e, 'a') && !/\|PvP/.test(aCat(ach[txt(e, 'a')[0]])))); add('ach-cur', '업적', '업적 화폐', 0, U(/^업적 화폐/));
  add('khloe', '공상 수첩', '쿠로의 공상 수첩', 0, U(/쿠로의 상장/)); add('totem', '공상 수첩', '환상반 · 환상잎', 0, U(/환상잎/));
  add('forms', '그 밖', '불러낼 때 바뀌는 꼬마 친구', 0, [67, 68, 69, 70, 71, 72, 73, 74]);
  add('shop-gil', '그 밖', '길 · 군표 · 석판 · 물약으로 바꾸기', 0, uni(F(e => e[5].some((h, n) => h[0] === 'g' && !e[8] && (M[e[0]].s || M[e[0]].a)[M[e[0]].s ? n : 0] === 'y')), U(/군표$|시학|엘릭서/)));
  const bx = (k, n, x, t, f) => add(k, '그 밖', n, x, F(e => txt(e, 'bx').some(y => t.test(y)) && f(VER[e[0]])));
  bx('gc-2a', '특별 지급 물자함(신생/창천) · 2.0에 나온 것', 2, /신생/, v => v < 2.1); bx('gc-2b', '특별 지급 물자함(신생/창천) · 2.1부터 나온 것', 2, /신생/, v => v >= 2.1 && v < 3); bx('gc-3', '특별 지급 물자함(신생/창천) · 창천', 3, /신생/, v => v >= 3);
  bx('gc-4a', '특별 지급 물자함(홍련) · 4.0까지', 4, /홍련/, v => v < 4.1); bx('gc-4b', '특별 지급 물자함(홍련) · 4.1 ~ 4.2', 4, /홍련/, v => v >= 4.1 && v < 4.3); bx('gc-4c', '특별 지급 물자함(홍련) · 4.3부터', 4, /홍련/, v => v >= 4.3);
  add('pvp', 'PvP', 'PvP 업적 · 화폐 교환', 0, uni(F(e => has(e, 'a') && /\|PvP/.test(aCat(ach[txt(e, 'a')[0]]))), T('pv', /크리스탈라인/), U(/명예 점수|트로피/))); add('pvp-series', 'PvP', 'PvP 시리즈 보상', 0, T('pv', /^시리즈/));
  const shp = T('sh', /^크리스탈샵$/), fan = e => HM.fan.includes(e[0]), nq = e => e[7] && e[7][0] === '신생제' || [98, 99].includes(e[0]), se = e => (e[7] || [])[0] && !nq(e) || [105, 227].includes(e[0]); must(HM.fan.every(i => shp.includes(by[i])), '팬페스티벌 상품');
  add('shop-new', '유료', '크리스탈샵 · 신생제', 0, shp.filter(nq)); add('shop-season', '유료', '크리스탈샵 · 계절 행사', 0, shp.filter(e => se(e) && !fan(e))); add('shop-fan', '유료', '크리스탈샵 · 팬페스티벌', 0, HM.fan); add('shop', '유료', '크리스탈샵 · 그 밖', 0, shp.filter(e => !nq(e) && !se(e) && !fan(e)));
  add('collector', '유료', '디지털 콜렉터', 0, T('sh', /콜렉터/)); add('bonus', '유료', '사전예약 · 설정집 · 음반 특전', 0, T('sp', /사전예약|설정집|음반/)); add('wedding', '유료', '영원한 언약식', 0, T('sp', /언약식/));
  add('pcroom', 'PC방', '가맹 PC방', 0, uni(F(e => has(e, 'pc')), U(/모험의 증표/)));
  add('yokai', '행사', '요괴워치 콜라보', 0, F(e => e[7] && /^요괴워치/.test(e[7][0]))); add('collab', '행사', '그 밖의 콜라보', 0, F(e => e[7] && /k/.test(e[7][1]) && !/^요괴워치/.test(e[7][0]) || cur(e).includes(41629)));
  add('season', '행사', '계절 행사', 0, F(e => e[7] && /[qs]/.test(e[7][1]) && !shp.includes(e))); add('mogtreasure', '행사', '모그모그★컬렉션', 0, uni(U(/^희소 석판/), [229])); add('promo', '행사', '증정 · 제휴 이벤트', 0, uni(F(e => has(e, 'pe')), [229, 417].map(i => by[i])));
  add('gone', '행사', '이제 못 얻음', 0, F(e => M[e[0]].a === 'n'));
  const KIND = ['토벌전', '레이드', '딥 던전', '변형 던전', '던전', '우호부족', '특수 필드', '마물 사냥', '돌발 임무', '보물', '우주 개척', '무인도', '창천 거리', '골드 소서', '탐사', '제작', '퀘스트', '업적', '공상 수첩', '그 밖', 'PvP', '유료', 'PC방', '행사'];
  S.forEach(s => must(KIND.includes(s.c), '갈래 ' + s.c)); const inS = new Set(S.flatMap(s => s.m)), out = E.filter(e => !inS.has(e[0])); must(!out.length || process.argv.includes('--list'), '묶음에 없는 꼬마 친구 ' + out.map(e => e[0] + e[1]));
  const PIC = path.join(ROOT, 'assets', 'minion'), N = fs.existsSync(PIC) ? E.filter(e => !fs.existsSync(path.join(PIC, e[0] + '.webp'))).map(e => e[0]) : [];
  const f = path.join(OUT, 'minion-more.json'), t = JSON.stringify({ v: 1, D: HM.date, S, N, C, M });
  const bad = t.match(/https?:|teamcraft|ffxivcollect|garland|inven|xivapi|치지직|twitch/i); must(!bad, '사이트 이름 ' + bad); must(Buffer.byteLength(t) < 150000, '크기 ' + Buffer.byteLength(t));
  fs.writeFileSync(f, t);
  console.log('크기', Buffer.byteLength(t), '묶음', S.length, '묶음에 없는 것', out.map(e => e[0] + e[1]).join(', ') || '없음', '· 그림 없음', fs.existsSync(PIC) ? N.join(',') || '0' : '(그림 폴더가 아직 없음)');
  S.forEach(s => console.log(' ', s.k, '|', s.c, '|', s.n, '| x' + s.x, '|', s.m.length, process.argv.includes('--list') ? s.m.map(i => by[i][1]).join(', ') : ''));
  const ct = k => E.reduce((o, e) => { const v = M[e[0]][k] || '?'; o[v] = (o[v] || 0) + 1; return o; }, {}); console.log('상태', ct('a'), '확장팩', ct('x'), '근거', ct('xb'), '장터', ct('t'));
  console.log('상태 확인 못 함:', E.filter(e => !M[e[0]].a).map(e => e[0] + e[1]).join(', '));
})().catch(e => { console.error(e); process.exit(1); });
