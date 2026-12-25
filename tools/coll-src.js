// tools/coll-src.js — 수집 도감 「얻는 법」 채우기 (coll-build.js 가 끝에 저절로 부름)
// 사용: node tools/coll-src.js [받을 폴더]     — data/coll/{mount,minion,orch}.json 을 읽어 다시 씀 · data/coll/where.json 을 새로 씀
//   폴더/*.csv      = 한섭 게임 데이터 (coll-build.js 와 같은 곳)
//   폴더/pub/*.json = 공개 자료: 아이템 번호 → 상자 · 임무 · 탐험 · 돌발 (게임 데이터 표에 없는 것) + 수집품별 얻는 곳 목록
//   여러 번 돌려도 결과가 같다(이 도구가 넣은 것은 걷어 내고 다시 넣음). --report 를 붙이면 빈칸 · 근거가 하나뿐인 것을 적어 줌.
//
// 지어내지 않는다: 이름(임무 · 퀘스트 · 업적 · 상자 · 상인 · 지역)은 전부 한섭 게임 데이터에서 번호로 맞춘다. 번호가 없으면 버린다.
//   크리스탈샵 · PC방 · 행사 · 한정 특전은 사람이 한국 공식 누리집에서 확인한 표 tools/data/coll-ko.json 만 쓴다.
//     coll-ko.json: { y: {종류: [끝난 행사 화폐 번호]} (그 화폐로 바꾸는 길은 안 적음) · n: {종류: {id: {갈래: 덧말}}} · x: {종류: {id: [빼는 갈래]}} (수집품별 목록에만 있고 다른 곳에서 확인되지 않은 것) · e: {종류: {id: 콜라보 이벤트 이름}}, m · c · o: {id: [[갈래(m 상점 · pc PC방 · pe 행사 · sp 특전 · pv PvP · wt 함께 얻음), 글, 덧말?]…]} }
//
// E 한 줄에 더하는 것 (book-coll.js 가 읽음)
//   얻는 법 한 칸 = [갈래, T 번호…] — T = 그 파일의 글 표(j.T). 글이 없으면(악보: 게임 속 안내 글에 이미 있음) [갈래] 만.
//     id 던전 · it 토벌전 · ir 레이드 · io 그 밖의 임무 · dd 딥 던전 · q 퀘스트 · a 업적 · fo 특수 필드 · tm 보물지도 · ve 집사 탐험 · vo 잠수함 탐사
//     ga 채집 · 재배 · fa 돌발 임무 · is 무인도 · co 우주 개척 · sk 창천 거리 · pv PvP · bx 상자 · sh 크리스탈샵 · pc PC방 · pe 행사 · sp 특전 · py 유료 또는 이벤트(악보 안내 글) · wt 다른 것과 함께
//   E[7] 이벤트 근거 글자 k = 한국 서버에서 열린 콜라보 이벤트
//   E[8] 우호부족 = [부족, 등급 번호 | 0, 등급 이름 | 맹우 퀘스트 이름]  (data/tribe/tribe.json 의 교환품)
// where.json (줄을 펼칠 때만 받음) = { v, Z: [[지역, 지도 id, 크기]…], P: [[이름, Z 번호, x, y, 행사 때만?]…], m · c · o: { id: { 얻는 법 순번: [P 번호, 더 있는 곳 수] | [[퀘스트마다 P 번호 | -1]…] | '덧말' } } }
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), https = require('https');
const KO = 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/';
const TC = 'https://raw.githubusercontent.com/ffxiv-teamcraft/ffxiv-teamcraft/staging/libs/data/src/lib/';
const SHEETS = ['Item', 'ItemAction', 'ENpcBase', 'ENpcResident', 'TopicSelect', 'PreHandler', 'CustomTalk', 'CustomTalkNestHandlers', 'InclusionShop', 'InclusionShopCategory',
  'InclusionShopSeries', 'FateShop', 'GCShop', 'GCScripShopItem', 'GCScripShopCategory', 'GilShopItem', 'SpecialShop', 'TomestonesItem', 'Level', 'Map', 'PlaceName', 'TerritoryType',
  'Quest', 'JournalGenre', 'Achievement', 'ContentFinderCondition', 'ContentType', 'Fate', 'RetainerTask', 'RetainerTaskRandom', 'SubmarineExploration', 'AirshipExplorationPoint', 'PvPSeries'];
const PUB = { npcs: TC + 'json/npcs.json', fates: TC + 'json/fates.json', extracts: TC + 'extracts/extracts.json',
  minions: 'https://ffxivcollect.com/api/minions?limit=5000', mounts: 'https://ffxivcollect.com/api/mounts?limit=5000', orchestrions: 'https://ffxivcollect.com/api/orchestrions?limit=5000' };
for (const n of ['instance-sources', 'loot-sources', 'venture-sources', 'voyage-sources', 'fate-sources', 'desynth']) PUB[n] = TC + 'json/' + n + '.json';
const REPORT = process.argv.includes('--report'), ARG = process.argv.slice(2).filter(a => a[0] !== '-');
const DIR = ARG[0] || fs.mkdtempSync(path.join(os.tmpdir(), 'coll-src-')), ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'data', 'coll');

function get(url, dst, n = 0) {
  return new Promise((ok, no) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && n < 5) { res.resume(); return get(new URL(res.headers.location, url).href, dst, n + 1).then(ok, no); }
      if (res.statusCode !== 200) { res.resume(); return no(new Error(url + ' HTTP ' + res.statusCode)); }
      const f = fs.createWriteStream(dst + '.part'); res.pipe(f);
      f.on('finish', () => f.close(() => { fs.renameSync(dst + '.part', dst); ok(); })); f.on('error', no);
    }).on('error', no);
  });
}
function parse(t) {
  const R = []; let r = [], f = '', q = false;
  for (let i = t.charCodeAt(0) === 0xFEFF ? 1 : 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ',') { r.push(f); f = ''; } else if (c === '\n') { r.push(f); R.push(r); r = []; f = ''; } else if (c !== '\r') f += c;
  }
  if (f || r.length) { r.push(f); R.push(r); } return R;
}
const sheet = n => { const r = parse(fs.readFileSync(path.join(DIR, n + '.csv'), 'utf8')), rows = r.slice(3).filter(x => x.length > 1), by = {}; rows.forEach(x => { by[x[0]] = x; }); return { h: r[1], rows, by, c: k => { const i = r[1].indexOf(k); if (i < 0) throw new Error(n + ': 칸 없음 ' + k); return i; } }; };
const pub = n => JSON.parse(fs.readFileSync(path.join(DIR, 'pub', n + '.json'), 'utf8'));
const must = (c, m) => { if (!c) throw new Error('확인 실패: ' + m); };
const clean = s => String(s || '').replace(/<[^>]*>|[\ue000-\uf8ff\u200b-\u200f\u00ad]/g, '').replace(/\s+/g, ' ').trim();
const rng = (n, f) => Array.from({ length: n }, (_, i) => f(i));

(async () => {
  fs.mkdirSync(path.join(DIR, 'pub'), { recursive: true });
  for (const s of SHEETS) { const d = path.join(DIR, s + '.csv'); if (!fs.existsSync(d)) { console.log('받는 중', s); await get(KO + s + '.csv', d); } }
  for (const n in PUB) { const d = path.join(DIR, 'pub', n + '.json'); if (!fs.existsSync(d)) { console.log('받는 중', n); await get(PUB[n], d); } }

  const I = sheet('Item'), iN = I.c('Name'), nm = i => I.by[i] ? clean(I.by[i][iN]) : '';
  must(nm(28) === '알라그 석판: 시학', 'Item 이름 칸');

  /* ── 해금 아이템 (coll-build.js 와 같은 식) ── */
  const IA = sheet('ItemAction'), UNL = { m: {}, c: {}, o: {} }, isU = new Set();
  for (const r of I.rows) {
    const a = IA.by[r[I.c('ItemAction')]]; if (!a || a[0] === '0' || !r[iN]) continue;
    const k = { 1322: 'm', 853: 'c', 25183: 'o' }[a[IA.c('Type')]]; if (!k) continue;
    const t = k === 'o' ? r[I.c('AdditionalData')] : a[IA.c('Data[0]')]; if (t && t !== '0') { (UNL[k][t] = UNL[k][t] || []).push(r[0]); isU.add(r[0]); }
  }

  /* ── 지역 · NPC 자리 ── */
  const PN = sheet('PlaceName'), pn = i => PN.by[i] ? clean(PN.by[i][PN.c('Name')]) : '', MP = sheet('Map'), TT = sheet('TerritoryType'), LV = sheet('Level'), ER = sheet('ENpcResident');
  const mapOf = {}; MP.rows.forEach(r => { mapOf[r[0]] = { id: r[MP.c('Id')], sf: +r[MP.c('SizeFactor')] || 100, ox: +r[MP.c('Offset{X}')], oy: +r[MP.c('Offset{Y}')], z: pn(r[MP.c('PlaceName')]), t: r[MP.c('TerritoryType')] }; });
  const use = t => TT.by[t] ? +TT.by[t][TT.c('TerritoryIntendedUse')] : 99;
  const xy = (m, x, z) => { const c = m.sf / 100, f = (v, o) => Math.round((41 / c * (((+v + o) * c + 1024) / 2048) + 1) * 10) / 10; return [f(x, m.ox), f(z, m.oy)]; };
  const npN = i => ER.by[i] ? clean(ER.by[i][ER.c('Singular')]) : '', npT = i => ER.by[i] ? clean(ER.by[i][ER.c('Title')]) : '';
  const POS = {}, lvAt = {}; // NPC → {m, x, y}
  const [lO, lM, lX, lZ, lTy] = ['Object', 'Map', 'X', 'Z', 'Type'].map(k => LV.c(k));
  for (const r of LV.rows) { const m = mapOf[r[lM]]; if (!m || !m.z || !m.id) continue; const [x, y] = xy(m, r[lX], r[lZ]), o = { m: r[lM], x, y }; lvAt[r[0]] = o; if (r[lTy] === '8') (POS[r[lO]] = POS[r[lO]] || []).push(o); }
  const pubN = pub('npcs'), FEST = {};
  for (const k in pubN) { const v = pubN[k]; if (v.festival) FEST[k] = 1; const p = v.position; if (!POS[k] && p && mapOf[p.map] && mapOf[p.map].z && mapOf[p.map].id) POS[k] = [{ m: String(p.map), x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 }]; }
  must(npN('1008145') === '조나서스' && POS['1008145'], 'NPC 이름 · 자리(조나서스)');
  const XT = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'fc-items-extra.json'), 'utf8')); // 사람이 확인한 상점 → NPC (패션체크와 같이 씀)
  const CITY = /^(림사 로민사|그리다니아|울다하)/;
  const tier = p => { const m = mapOf[p.m], u = use(m.t); return CITY.test(m.z) ? 0 : u === 0 ? 1 : u === 1 ? 3 : u === 13 ? 2 : 4; };

  /* ── 상점 → NPC (tools/fc-items-build.py 와 같은 식) ── */
  const TS = sheet('TopicSelect'), PH = sheet('PreHandler'), CT = sheet('CustomTalk'), CN = sheet('CustomTalkNestHandlers'), IS = sheet('InclusionShop'), IC = sheet('InclusionShopCategory'), IR = sheet('InclusionShopSeries'), FS = sheet('FateShop'), GC = sheet('GCShop'), EB = sheet('ENpcBase');
  const topic = {}, pre = {}, talk = {}, iser = {}, icat = {}, incl = {}, fsh = {};
  TS.rows.forEach(r => { topic[r[0]] = rng(10, j => r[TS.c(`Shop[${j}]`)]); }); PH.rows.forEach(r => { pre[r[0]] = r[PH.c('Target')]; });
  { const ca = rng(30, j => CT.c(`Script{Arg}[${j}]`)); CT.rows.forEach(r => { talk[r[0]] = ca.map(c => r[c]).concat(r[CT.c('SpecialLinks')]); }); }
  CN.rows.forEach(r => { const k = r[0].split('.')[0]; (talk[k] = talk[k] || []).push(r[CN.c('NestHandler')]); });
  IR.rows.forEach(r => { const k = r[0].split('.')[0]; (iser[k] = iser[k] || []).push(r[IR.c('SpecialShop')]); }); IC.rows.forEach(r => { icat[r[0]] = r[IC.c('InclusionShopSeries')]; });
  IS.rows.forEach(r => { incl[r[0]] = rng(30, j => r[IS.c(`Category[${j}]`)]); }); FS.rows.forEach(r => { fsh[r[0]] = rng(3, j => r[FS.c(`SpecialShop[${j}]`)]); });
  const isShop = v => (v >= 262144 && v < 327680) || (v >= 1769472 && v < 1835008) || !!GC.by[v];
  const reach = (v, o, d) => { if (d > 4 || !+v) return; if (isShop(+v)) o.add(String(v)); else if (topic[v]) topic[v].forEach(x => reach(x, o, d + 1)); else if (pre[v]) reach(pre[v], o, d + 1); else if (talk[v]) talk[v].forEach(x => reach(x, o, d + 1)); else if (incl[v]) incl[v].forEach(c => (iser[icat[c]] || []).forEach(x => reach(x, o, d + 1))); };
  const SN = {}, dc = rng(32, k => EB.c(`ENpcData[${k}]`));
  EB.rows.forEach(r => { if (!npN(r[0])) return; const o = new Set(); dc.forEach(c => reach(r[c], o, 0)); (fsh[r[0]] || []).forEach(x => reach(x, o, 0)); o.forEach(s => (SN[s] = SN[s] || new Set()).add(r[0])); });
  { const EX = pub('extracts'), add = new Set(); for (const it of Object.values(EX)) for (const s of it.sources || []) if (s.type === 2) for (const d of s.data || []) { const sid = String(d.id); if (SN[sid] && !add.has(sid)) continue; (d.npcs || []).forEach(x => { if (npN(x.id)) { (SN[sid] = SN[sid] || new Set()).add(String(x.id)); add.add(sid); } }); } }
  for (const s in XT.shops) if (!SN[s]) XT.shops[s][0].forEach(n => { if (npN(n)) (SN[s] = SN[s] || new Set()).add(String(n)); });

  // 게임 데이터로 상점과 이어지지 않는 상인 (사람이 확인: 한국 공식 가이드 · 공개 자료의 상점 이름과 좌표 → 이름은 한섭 NPC 번호로)
  const HAND = { 1769813: ['1008145'], 1770282: ['1017653'], 1770734: ['1043463'], 1771036: ['1059408'], 1771020: ['1059408'], 262919: ['1025763'] };
  for (const s in HAND) if (HAND[s].length) { must(HAND[s].every(npN), '상인 번호 ' + s); SN[s] = new Set(HAND[s]); }
  const zoneMap = z => { const L = Object.keys(mapOf).filter(i => mapOf[i].z === z && use(mapOf[i].t) === 1 && mapOf[i].id); must(L.length, '지도 ' + z); return L[0]; };
  must(npN('1059408') === '코르나고파 상인' && npN('1017653') === '쿠로 알리아포' && npN('1043463') === '파라드림', '확인한 상인 이름');
  POS['1059408'] = [{ m: zoneMap('검은장막 숲 중부삼림'), x: 21.9, y: 22.6 }];
  // 돌발 임무를 마쳐야 나타나는 상인 (상인 이름은 한섭 자료에 없어 돌발 임무 이름으로)
  const FVEN = { 262404: ["Poor Maid's Misfortune", '고지 라노시아', 11.8, 24.7], 262407: ['Clearing the Hive', '검은장막 숲 남부삼림', 21, 16], 262406: ['Attack on Highbridge: Act III', '동부 다날란', 22.3, 21.3] };

  /* ── 자리 표 ── */
  const Z = [], zi = {}, P = [], pi = {};
  const place = (name, p, ev) => { const m = mapOf[p.m], zk = m.id; if (!(zk in zi)) { zi[zk] = Z.length; Z.push([m.z, m.id, m.sf]); } const k = [name, zk, p.x, p.y, ev ? 1 : 0].join('|'); if (!(k in pi)) { pi[k] = P.length; P.push(ev ? [name, zi[zk], p.x, p.y, 1] : [name, zi[zk], p.x, p.y]); } return pi[k]; };
  // 여러 상점 → 편한 곳 하나 + 더 있는 곳 수 (3개 도시 → 다른 도시 → 집 → 들판 · 늘 있는 상인 먼저)
  // 희소 석판 · 모험의 증표는 방랑 모그리(3개 도시)만 바꿔 줌 — 상점 표에는 길드마스터 · 집사 소개인까지 같이 이어져 있어 골라 씀. 희소 석판은 모그모그★컬렉션 행사 때만
  const MOG = ['1009433', '1009434', '1009435']; must(MOG.every(n => npN(n) === '방랑 모그리' && POS[n]), '방랑 모그리'); delete FEST['1054473']; // 툴라이욜라 가공상인: 수렵전 교환이라 늘 있음
  function bestNpc(shops, cur) {
    const mog = /^희소 석판|^모험의 증표/.test(cur || ''), mev = /^희소 석판/.test(cur || '');
    for (const s of shops) if (FVEN[s]) { const [en, z, x, y] = FVEN[s], n = (eF[en] || []).map(i => clean(FT.by[i] && FT.by[i][FT.c('Name')])).find(Boolean); return [place(n ? `「${n}」 뒤에 나타나는 상인` : '돌발 임무 뒤에 나타나는 상인', { m: zoneMap(z), x, y }), 0]; }
    const L = [], seen = new Set(); let names = new Set();
    for (const s of shops) for (const n of mog ? MOG : SN[s] || []) { if (!mog && /길드마스터|집사 소개/.test(npT(n))) continue; names.add(npN(n)); const ev = mev || FEST[n] || /기간 한정/.test(npT(n)) ? 1 : 0; for (const p of POS[n] || []) { const k = [npN(n), mapOf[p.m].z, Math.round(p.x), Math.round(p.y)].join('|'); if (seen.has(k)) continue; seen.add(k); L.push({ n: npN(n), p, ev, t: tier(p), i: +n }); } }
    if (!L.length) return names.size ? [...names][0] : null;
    const F = L.some(x => !x.ev) ? L.filter(x => !x.ev) : L; F.sort((a, b) => a.t - b.t || a.i - b.i);
    return [place(F[0].n, F[0].p, F[0].ev), new Set(F.map(x => x.n + mapOf[x.p.m].z)).size - 1];
  }

  /* ── 길 상점 · 교환 (어느 상점인지까지) ── */
  const GSI = sheet('GilShopItem'), gil = {}; GSI.rows.forEach(r => { const it = r[GSI.c('Item')]; if (isU.has(it)) (gil[it] = gil[it] || new Set()).add(r[0].split('.')[0]); });
  const SS = sheet('SpecialShop'), TI = sheet('TomestonesItem'), tomb = {}; TI.rows.forEach(r => { if (r[TI.c('Tomestones')] !== '0') tomb[r[TI.c('Tomestones')]] = r[TI.c('Item')]; });
  const SCR = { 1: 28, 2: 33913, 4: 33914, 6: 41784, 7: 41785 }; // UseCurrencyType 16 의 작은 번호 → 화폐 (tools/fc-items-build.py 와 같은 표)
  const curOf = (id, ty) => { id = +id; if (!id) return null; if ((ty === '2' || ty === '4') && id < 10) return tomb[id] ? +tomb[id] : null; if (ty === '16' && id < 10) return SCR[id] || null; return nm(id) ? id : null; };
  const trade = {}; // 아이템 → { 비용 열쇠: [비용 칸, 상점들] }
  const sR = SS.c('Item{Receive}[0][0]'), sR2 = SS.c('Item{Receive}[0][1]'), sC = rng(3, j => SS.c(`Item{Cost}[0][${j}]`)), sK = rng(3, j => SS.c(`Count{Cost}[0][${j}]`)), sAch = SS.c('AchievementUnlock[0]');
  const achShop = {}; // 업적을 달성하면 그냥 받는 상점(달성 보상 수취)
  for (const r of SS.rows) {
    const nmS = r[SS.c('Name')]; if (/테스트/.test(nmS)) continue; const ty = r[SS.c('UseCurrencyType')];
    for (let i = 0; i < 60; i++) for (const base of [sR, sR2]) {
      const it = r[base + i]; if (!isU.has(it)) continue;
      const cs = []; let bad = false; for (let j = 0; j < 3; j++) { const c = r[sC[j] + i], n = +r[sK[j] + i]; if (!c || c === '0') continue; const u = curOf(c, ty); if (!u) { bad = true; break; } cs.push([u, n]); }
      if (/달성 보상/.test(nmS)) { achShop[it] = [r[0], r[sAch + i]]; continue; }
      if (bad || !cs.length) continue; const k = cs.join('|'), o = trade[it] = trade[it] || {}; (o[k] = o[k] || [cs, new Set()])[1].add(r[0]);
    }
  }
  { // 업적 화폐 교환(조나서스): 한섭 상점 표에는 물건 칸이 비어 있어 공개 자료의 물건 번호 · 개수를 씀
    const EX = pub('extracts'); for (const it of isU) for (const s of (EX[it] || {}).sources || []) if (s.type === 2) for (const d of s.data || []) if (d.id === 1769813) for (const t of d.trades || []) { const cs = t.currencies.map(c => [c.id, c.amount]); if (cs.length && cs.every(c => nm(c[0]))) (trade[it] = trade[it] || {})[cs.join('|')] = [cs, new Set(['1769813'])]; } }
  const GI = sheet('GCScripShopItem'), GK = sheet('GCScripShopCategory'), gcShop = {}; GC.rows.forEach(r => { gcShop[r[GC.c('GrandCompany')]] = r[0]; });
  GI.rows.forEach(r => { const it = r[GI.c('Item')], g = GK.by[r[0].split('.')[0]], n = +r[GI.c('Cost{GCSeals}')]; if (!isU.has(it) || !g || !n) return; const gc = g[GK.c('GrandCompany')], cs = [[19 + +gc, n]]; (trade[it] = trade[it] || {})[cs.join('|')] = [cs, new Set([gcShop[gc]])]; });
  must(nm(17835) === '9등급 오래된 지도' && nm(43557) === '17등급 오래된 지도' && nm(21172) === '업적 화폐', '지도 · 업적 화폐 번호'); must(nm(20) === '흑와단 군표' && nm(22) === '불멸대 군표', '군표 번호');

  /* ── 퀘스트 보상 · 업적 ── */
  const Q = sheet('Quest'), JG = sheet('JournalGenre'), qN = i => Q.by[i] ? clean(Q.by[i][Q.c('Name')]) : '', quest = {};
  { const rw = [...rng(7, i => Q.c(`Item{Reward}[${i}]`)), ...rng(5, i => Q.c(`OptionalItem{Reward}[${i}]`))]; let S = 0, best = -1;
    for (let s = 0; s <= 256; s++) { let n = 0; for (const r of Q.rows) if (isU.has(r[rw[0] + s])) n++; if (n > best) { best = n; S = s; } } // 밀린 칸 수 (coll-build.js 의 설명과 같음)
    const g = Q.c('JournalGenre') + S, ev = new Set(JG.rows.filter(r => r[JG.c('JournalCategory')] === '97').map(r => r[0]));
    must(ev.has(Q.rows.find(r => r[Q.c('Name')] === '삼림도시의 수호천절과 변신')[g]), 'Quest 밀린 칸 수');
    for (const r of Q.rows) { if (ev.has(r[g]) || !qN(r[0])) continue; for (const c of rw) if (isU.has(r[c + S])) { const L = quest[r[c + S]] = quest[r[c + S]] || []; if (!L.includes(r[0])) L.push(r[0]); } } }
  const qAt = id => { const r = Q.by[id], n = r[Q.c('Issuer{Start}')], l = lvAt[r[Q.c('Issuer{Location}')]], p = l || (POS[n] || [])[0]; return npN(n) && p ? place(npN(n), p) : -1; };
  must(npN(Q.by['66754'][Q.c('Issuer{Start}')]) === '하무지 가', 'Quest 의뢰인 칸');
  const A = sheet('Achievement'), aN = i => clean(A.by[i] && A.by[i][A.c('Name')]), aD = i => clean(A.by[i] && A.by[i][A.c('Description')]), ach = {}; A.rows.forEach(r => { const it = r[A.c('Item')]; if (isU.has(it) && aN(r[0])) (ach[it] = ach[it] || []).push(r[0]); });
  const PV = sheet('PvPSeries'), pvp = {}; PV.rows.forEach(r => { for (let l = 0; l < 32; l++) for (let j = 0; j < 2; j++) { const it = r[PV.c(`LevelRewardItem[${l}][${j}]`)]; if (isU.has(it)) pvp[it] = `시리즈 ${r[0]} · ${l}레벨 보상`; } });
  must(Object.values(pvp).includes('시리즈 2 · 25레벨 보상'), 'PvP 시리즈');

  /* ── 임무 · 상자 · 탐험 · 돌발 ── */
  const CF = sheet('ContentFinderCondition'), CTy = sheet('ContentType'), dN = i => clean(CF.by[i] && CF.by[i][CF.c('Name')]);
  const dK = i => { const t = clean(CTy.by[CF.by[i][CF.c('ContentType')]] && CTy.by[CF.by[i][CF.c('ContentType')]][CTy.c('Name')]); return /보물/.test(t) || /^보물고/.test(dN(i)) ? 'tm' : /딥|심층/.test(t) ? 'dd' : /던전/.test(t) ? 'id' : /토벌/.test(t) ? 'it' : /레이드|절/.test(t) ? 'ir' : 'io'; };
  // 공개 자료의 임무 번호는 InstanceContent 번호 → ContentFinderCondition 의 Content 칸(ContentLinkType 1)으로 이음 (수집품별 목록의 임무 번호는 ContentFinderCondition 번호 그대로)
  const icf = {}; CF.rows.forEach(r => { if (r[CF.c('ContentLinkType')] === '1' && dN(r[0])) icf[r[CF.c('Content')]] = r[0]; }); must(dN(icf[20026]) === '아마지나배 투기대회 결승전', 'InstanceContent 20026');
  const dByName = {}; CF.rows.forEach(r => { const n = dN(r[0]); if (n && !dByName[n]) dByName[n] = r[0]; });
  const RT = sheet('RetainerTask'), RR = sheet('RetainerTaskRandom'), SX = sheet('SubmarineExploration'), AX = sheet('AirshipExplorationPoint'), FT = sheet('Fate'), pF = pub('fates');
  const inst = pub('instance-sources'), loot = pub('loot-sources'), vent = pub('venture-sources'), voy = pub('voyage-sources'), fsrc = pub('fate-sources'), des = pub('desynth');
  const veN = i => { const r = RT.by[i]; return r && r[RT.c('IsRandom')] === 'True' && RR.by[r[RT.c('Task')]] ? clean(RR.by[r[RT.c('Task')]][RR.c('Name')]) : ''; };
  const voN = v => clean((v.type === 1 ? (SX.by[v.id] || [])[SX.c('Destination')] : (AX.by[v.id] || [])[AX.c('Name')]) || '').replace(/^[A-Z]{1,2}\s+/, '');
  const boxK = b => { b = +b; return (b >= 16170 && b <= 16173) || (b >= 23223 && b <= 23225) || (b >= 38945 && b <= 38947) || (b >= 47104 && b <= 47106) || b === 47742 ? 'dd' : /잠긴 상자/.test(nm(b)) ? 'fo' : /지도$/.test(nm(b)) ? 'tm' : b === 41667 ? 'is' : b === 33441 ? 'sk' : /고대 기록/.test(nm(b)) ? 'co' : 'bx'; };
  const boxN = b => { const t = nm(b), n = +b; return n >= 16170 && n <= 16173 ? `망자의 궁전 ${t}` : n >= 38945 && n <= 38947 ? `에우레카 오르토스 ${t}` : n >= 47104 && n <= 47106 || n === 47742 ? `노르브란트 순례길 ${t}` : t; };
  // 수집품별 목록의 영어 글 → 한섭 이름 (번호로 못 잇는 것만 · 이름은 게임 데이터의 낱말)
  const N2 = [ // [갈래, 찾을 글, 한섭 글]
    ['fo', /Southern Front/, '남부 보즈야 전선'], ['fo', /Zadnor/, '자트노르 고원'], ['fo', /^Castrum Lacus Litore/, '카스트룸 라쿠스리토레'], ['fo', /^Dalriada|The Dalriada/, '기함 달리아다'], ['fo', /^Delubrum Reginae \(Savage\)/, '군힐드 사원(영웅)'], ['fo', /^Delubrum Reginae/, '군힐드 사원'],
    ['fo', /Happy Bunny Lockbox - Eureka Pagos/, '금단의 땅 에우레카: 파고스편 토끼 상자'], ['fo', /Happy Bunny Lockbox - Eureka Pyros/, '금단의 땅 에우레카: 피로스편 토끼 상자'], ['fo', /Happy Bunny Lockbox - Eureka Hydatos/, '금단의 땅 에우레카: 히다토스편 토끼 상자'],
    ['fo', /^South Horn/, '초승달 섬: 남부편 보물상자'], ['fo', /^North Horn/, '초승달 섬: 북부편 보물상자'],
    ['co', /Cosmic Fortune - Sinus Ardorum|Cosmic Fortune - Sinus Ardonum/, '동경의 만 우주 복권'], ['co', /Cosmic Fortune - Phaenna/, '행성 파엔나 우주 복권'], ['co', /Cosmic Fortune - Oizys/, '행성 오이지스 우주 복권'], ['co', /Cosmic Fortune - Auxesia/, '행성 아욱세시아 우주 복권'],
    ['sk', /^Kupo of Fortune/, '창천 거리 쿠뽀 복권'], ['sk', /^F[êe]te Present/, 33441], ['is', /^Sanctuary Materiel Container/, 41667],
    ['ga', /^Gathered by Miner/, '광부 채집'], ['ga', /^Gathered by Botanist/, '원예가 채집'], ['ga', /^Gathered by Fisher/, '어부 낚시'], ['ga', /^Gardening/, '텃밭 재배'],
    ['pv', /^Crystalline Conflict/, '크리스탈라인 컨플릭트']];
  const TMAP = { 'Timeworn Leather': 6688, 'Timeworn Goatskin': 6689, 'Timeworn Toadskin': 6690, 'Timeworn Boarskin': 6691, 'Timeworn Peisteskin': 6692, 'Unhidden Leather': 8156, 'Timeworn Archaeoskin': 12241, 'Timeworn Wyvernskin': 12242, 'Timeworn Dragonskin': 12243,
    'Timeworn Gaganaskin': 17835, 'Timeworn Gazelleskin': 17836, 'Timeworn Gliderskin': 26744, 'Timeworn Zonureskin': 26745, 'Timeworn Saigaskin': 36611, 'Timeworn Kumbhiraskin': 36612, 'Timeworn Ophiotauroskin': 39591, 'Timeworn Loboskin': 43556, "Timeworn Br'aaxskin": 43557 };
  const REC = { 'Gold Ancient Record - Oizys': [50411], 'Bronze/Silver Ancient Record - Oizys': [50412, 50413], 'Gold Ancient Record - Auxesia': [52093], 'Bronze Ancient Record - Oizys or Auxesia': [50413, 52095] };
  const SACK = [[/^The Palace of the Dead/, '망자의 궁전'], [/^Heaven-on-High/, '천궁탑'], [/^Eureka Orthos/, '에우레카 오르토스'], [/^Pilgrim's Traverse/, '노르브란트 순례길']];
  const eF = {}; for (const i in pF) { const n = pF[i].name && pF[i].name.en; if (n) (eF[n] = eF[n] || []).push(i); }

  /* ── 우호부족 ── */
  const TR = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'tribe', 'tribe.json'), 'utf8')), tribe = {};
  for (const t of TR.T) for (const r of t.rw || []) if (isU.has(String(r.i))) tribe[r.i] = r.al ? [t.s, 0, qN(r.gq)] : r.rk ? [t.s, r.rk, TR.R[r.rk - 1].n] : [t.s, 0, ''];

  const HM = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'coll-ko.json'), 'utf8'));
  const W = { v: 1, Z, P, m: {}, c: {}, o: {} }, OLD = new Set(['g', 's', 'r']), rep = [], noNpc = {}, one = [];
  const FILES = [['m', 'mount', 'mounts'], ['c', 'minion', 'minions'], ['o', 'orch', 'orchestrions']];
  for (const [k, file, cf] of FILES) {
    const j = JSON.parse(fs.readFileSync(path.join(OUT, file + '.json'), 'utf8')), T = [], ti = {}, tx = s => { if (!(s in ti)) { ti[s] = T.length; T.push(s); } return ti[s]; };
    const CO = {}; pub(cf).results.forEach(x => { CO[x.id] = x; }); const used = {}, st = { 전체: j.E.length, 빈칸: 0 }, left = [];
    for (const e of j.E) {
      const id = e[0], its = (UNL[k][id] || []), txt = k === 'o' ? e[6][1] : '', H = [], w = {};
      if (e[7] && e[7][1].includes('k')) e[7] = e[7][1] === 'k' ? 0 : [e[7][0], e[7][1].replace('k', '')];
      e.length = 8;
      const G = {}, ord = [], src = {}; // 갈래 → 글들
      const add = (kd, t, why, wv) => { if (!G[kd]) { G[kd] = []; ord.push(kd); } if (t != null && t !== '' && !G[kd].some(x => x[0] === t)) G[kd].push([t, wv]); (src[kd] = src[kd] || new Set()).add(why); };
      const ci = new Set(((CO[id] || {}).sources || []).filter(s => s.related_type === 'Instance').map(s => String(s.related_id))); // 두 자료가 다르면 수집품별 목록 쪽만
      // 게임 데이터
      for (const it of its) {
        (quest[it] || []).forEach(q => add('q', qN(q), 'G', qAt(q))); (ach[it] || []).forEach(a => add('a', aN(a), 'G', aD(a)));
        if (achShop[it] && aN(achShop[it][1])) add('a', aN(achShop[it][1]), 'G', aD(achShop[it][1]));
        if (pvp[it]) add('pv', pvp[it], 'G');
        (inst[it] || []).forEach(i => { const c = icf[i]; if (c && (!ci.size || ci.has(c))) add(dK(c), dN(c), 'I'); });
        (loot[it] || []).forEach(b => { if (nm(b)) add(boxK(b), boxN(b), 'L'); });
        (vent[it] || []).forEach(v => { if (veN(v)) add('ve', veN(v), 'V'); }); (voy[it] || []).forEach(v => { if (voN(v)) add('vo', voN(v), 'Y'); });
        (fsrc[it] || []).forEach(f => { const n = clean(FT.by[f] && FT.by[f][FT.c('Name')]); if (n) add('fa', n, 'F', pF[f] && pF[f].position && mapOf[pF[f].position.map] && mapOf[pF[f].position.map].z ? place(n, { m: String(pF[f].position.map), x: Math.round(pF[f].position.x * 10) / 10, y: Math.round(pF[f].position.y * 10) / 10 }) : -1); });
        (des[it] || []).slice(0, 3).forEach(b => { if (nm(b)) add('ga', nm(b) + ' 분해', 'D'); });
      }
      // 수집품별 목록 (번호로 이어진 것 → 한섭 이름)
      for (const s of (CO[id] || {}).sources || []) {
        const t = s.text.trim(), rid = s.related_id, m = {};
        if (s.related_type === 'Instance') { if (CF.by[rid] && dN(rid)) add(dK(rid), dN(rid), 'C'); continue; }
        if (s.related_type === 'Quest') { if (qN(rid) && !(e[7] && !quest[its[0]])) add('q', qN(rid), 'C', qAt(rid)); continue; }
        if (s.related_type === 'Achievement') { if (aN(rid)) add('a', aN(rid), 'C', aD(rid)); continue; }
        const f = t.match(/^FATE "(.+?)" - /); if (f) { const L = (eF[f[1]] || []).filter(i => FT.by[i] && clean(FT.by[i][FT.c('Name')])); if (L.length) { const p = pF[L[0]].position, n = clean(FT.by[L[0]][FT.c('Name')]); add('fa', n, 'C', p && mapOf[p.map] && mapOf[p.map].z ? place(n, { m: String(p.map), x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 }) : -1); } continue; }
        const sk = s.type === 'Deep Dungeon' && SACK.find(x => x[0].test(t)); if (sk) { if (!(G.dd || []).some(x => x[0].includes(sk[1]))) add('dd', sk[1] + ' 파묻힌 보물', 'C'); else src.dd.add('C'); continue; }
        const r = Object.keys(REC).find(x => t === x); if (r) { REC[r].forEach(b => add('co', nm(b), 'C')); continue; }
        if (s.type === 'Venture' && G.ve) src.ve.add('C'); if (s.type === 'Voyages' && G.vo) src.vo.add('C'); if (s.type === 'Treasure Hunt') { const a = t.match(/^(Timeworn|Unhidden) (.+?) Map$/); if (a) a[2].split('/').forEach(x => { const b = TMAP[a[1] + ' ' + x]; if (b && nm(b)) add('tm', nm(b), 'C'); }); continue; } if (/Lockbox/.test(t) && G.fo) { src.fo.add('C'); if (!/Bunny/.test(t)) continue; }
        const n2 = ['Bozja', 'Eureka', 'Occult Crescent', 'Cosmic Exploration', 'Skybuilders', 'Island Sanctuary', 'Gathering', 'Other', 'PvP'].includes(s.type) && N2.find(x => x[1].test(t)); if (n2) { const v = typeof n2[2] === 'number' ? nm(n2[2]) : n2[2]; add(n2[0], v, 'C'); }
      }
      // 악보: 게임 속 안내 글(한섭 공식)에서 갈래만 — 글은 화면에 이미 있음
      if (k === 'o' && txt && !/^아이템 제작/.test(txt)) { // 「아이템 제작 · 주 재료: …」는 재료를 얻는 곳이라 뺌
        const names = [...txt.matchAll(/'([^']+)'/g)].map(x => x[1]);
        const t1 = /파묻힌 보물/.test(txt) ? 'dd' : /에우레카: |보즈야|자트노르|세이브 더 퀸|초승달/.test(txt) ? 'fo' : /보물찾기|보물고/.test(txt) ? 'tm' : /잠수함/.test(txt) ? 'vo' : /우주 복권/.test(txt) ? 'co' : /돌발 임무/.test(txt) ? 'fa' : /^퀘스트 보상|주요 퀘스트 보상/.test(txt) ? 'q' : /^업적/.test(txt) ? 'a' : /희망의 포대|편 \d~\d/.test(txt) ? 'ir' : /디아뎀/.test(txt) ? 'fo' : /토벌전'에서 획득/.test(txt) ? 'it' : /^유료 구매/.test(txt) && !HM.o[id] ? 'py' : '';
        if (t1) add(t1, null, 'T'); if (/쿠뽀 복권/.test(txt)) add('sk', null, 'T');
        if (!t1) names.forEach(n => { if (/에서 획득/.test(txt) && dByName[n]) add(dK(dByName[n]), null, 'T'); });
        if (!t1 && /'에서 획득/.test(txt) && !names.some(n => dByName[n]) && !/복권/.test(names[0])) add('io', null, 'T');
        for (const kd in G) G[kd] = G[kd].filter(x => !txt.includes(x[0]) || Array.isArray(x[1]) || x[1] != null); // 안내 글에 이미 나온 이름은 되풀이하지 않음
      }
      (HM[k][id] || []).forEach(x => add(x[0] === 'm' ? 'sh' : x[0], x[1], 'H', x[2]));
      ((HM.x[k] || {})[id] || []).forEach(kd => { if (G[kd] && !['G', 'T', 'I', 'L'].some(y => src[kd].has(y))) { delete G[kd]; ord.splice(ord.indexOf(kd), 1); } });
      // 이벤트로만 이어진 퀘스트(기간 한정)는 이벤트 칸이 맡음
      const HD = ['id', 'it', 'ir', 'io', 'dd', 'q', 'a'], big = ord.filter(x => HD.includes(x)).sort((a, b) => HD.indexOf(a) - HD.indexOf(b)), rest = ord.filter(x => !HD.includes(x));
      const put = kd => {
        const L = G[kd], n = H.length; H.push([kd, ...L.map(x => tx(x[0]))]);
        if (['q', 'fa'].includes(kd)) { const a = L.map(x => x[1] == null ? -1 : x[1]); if (a.some(x => x >= 0)) w[n] = [a]; } else if (L.some(x => x[1])) w[n] = L.map(x => x[1] ? (L.length > 1 ? x[0] + ' — ' : '') + x[1] : '').filter(Boolean).join('\n');
        const nt = (((HM.n || {})[k] || {})[id] || {})[kd]; if (nt) w[n] = nt;
        if (src[kd].size === 1 && (src[kd].has('C') || src[kd].has('L') || src[kd].has('I') || src[kd].has('V') || src[kd].has('Y') || src[kd].has('F'))) one.push([file, e[1], kd, [...src[kd]][0], ord.length]);
      };
      big.forEach(put);
      const npc = (n, shops, cur) => { const b = bestNpc(shops, cur); if (Array.isArray(b)) w[n] = b; else { if (b) w[n] = b; (noNpc[[...shops].slice(0, 2).join(',') + (b ? ' ' + b : '')] = noNpc[[...shops].slice(0, 2).join(',') + (b ? ' ' + b : '')] || []).push(e[1]); } };
      const gs = new Set(); let gv = 0; its.forEach(it => { if (gil[it]) { gil[it].forEach(s => gs.add(s)); gv = +I.by[it][I.c('Price{Mid}')] || 0; } }); if (gs.size) { npc(H.length, gs); H.push(['g', gv]); }
      const tr = {}; its.forEach(it => { for (const x in trade[it] || {}) { const o = trade[it][x]; if (!tr[x]) tr[x] = [o[0], new Set()]; o[1].forEach(s => tr[x][1].add(s)); } });
      Object.values(tr).filter(([cs]) => !cs.some(c => ((HM.y || {})[k] || []).includes(c[0]))).slice(0, 6).forEach(([cs, shops]) => { npc(H.length, shops, nm(cs[0][0])); H.push(['s', ...cs.flat()]); cs.forEach(c => { used[c[0]] = [nm(c[0]), +I.by[c[0]][I.c('Icon')]]; }); });
      e[5].filter(h => h[0] === 'r').forEach(h => H.push(h));
      rest.forEach(put);
      e[5] = H; const ce = (HM.e[k] || {})[id]; if (ce) e[7] = e[7] ? [e[7][0] === '기간 한정 이벤트' ? ce : e[7][0], e[7][1] + 'k'] : [ce, 'k'];
      const tb = its.map(i => tribe[i]).find(Boolean); if (tb) e.push(tb);
      if (Object.keys(w).length) W[k][id] = w;
      if (!H.length && !e[7]) { st.빈칸++; left.push(e[1] + (REPORT ? '(' + ((CO[id] || {}).sources || []).map(s => s.type + ': ' + s.text).join(' / ') + ')' : '')); }
    }
    j.C = used; j.T = T; const f = path.join(OUT, file + '.json'); fs.writeFileSync(f, JSON.stringify({ v: j.v, n: j.n, C: j.C, J: j.J, ...(j.G ? { G: j.G } : {}), T: j.T, E: j.E }));
    rep.push([file, JSON.stringify(st), '우호부족', j.E.filter(e => e[8]).length, '크기', fs.statSync(f).size, '남은 것:', left.join(', ') || '없음'].join(' '));
  }
  const wf = path.join(OUT, 'where.json'); fs.writeFileSync(wf, JSON.stringify(W));
  console.log(rep.join('\n')); console.log('where.json', fs.statSync(wf).size, '지역', Z.length, '자리', P.length);
  if (REPORT) { console.log('자리를 못 찾은 상점:'); for (const s in noNpc) console.log(' ', s, noNpc[s].length, noNpc[s].slice(0, 4).join(', ')); console.log('근거 하나뿐:'); one.filter(x => x[4] === 1).forEach(x => console.log(' ', x.join(' '))); }
})().catch(e => { console.error(e); process.exit(1); });
