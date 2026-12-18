// tools/mob-build.js — 토벌수첩 · 마물 찾기 데이터 묶기
// 사용: node tools/mob-build.js <data 폴더> <csv 폴더>
//   data 폴더: mobloc.json · huntlog.json · ranks.json · hunt-points.json · s-conds.json · a-tips.json · mob-icons.json
//   csv 폴더 : TerritoryType_en/TerritoryType.csv · Map_en/Map.csv · PlaceName_ko/PlaceName.csv · PlaceName_en/PlaceName.csv · ExVersion_ko/ExVersion.csv
//              (각 시트를 <시트>_<언어>/<시트>.csv 로 받아 둔 폴더. 한국어 시트는 key/#/형식 3줄 머리)
// 출력: data/mob/idx.json · data/mob/zones.json · data/mob/hunt.json · data/mob/z/<지역>.json
//
// 지역 번호 = PlaceName 번호(마물 위치·토벌수첩이 쓰는 번호). 지도는 그 지역의 대표 TerritoryType 의 Map
//   → { map: Map.Id(예 's1f1/00'), sf: Map.SizeFactor } — gath.js mapBox 와 같은 방식
//   (그림 위 위치 = (좌표 − 1) × sf/100 / 41, 그림 주소 = 지도 그림 주소 + map)
//
// idx.json  : { v:2, F:{표시 비트}, ZI:[지역 번호], i:[번호 차이], k:'한국어|…', l:'레벨|…', z:'지역 순번(36진수).…|…', f:[표시], c:[아이콘] }
//   n 번째 마물 = 번호 i[0]+…+i[n] · k/l/z 를 '|' 로 나눈 n 번째 · f[n] · c[n]
// idx-en.json: { v:2, e:'영어|…' } — 같은 순서. 영어로 찾을 때만 받음(목차 크기 줄이기)
//   표시 비트: 1 돌발 · 2 토벌수첩 · 4 B급 · 8 A급 · 16 S급
//   아이콘: 양수 = 그 마물 자신의 그림 · 음수 = 같은 종족의 대표 그림(−번호) · 0 = 없음
// z/<지역>.json: { id, t, ko, en, ex, map, sf, m:[[번호, x, y, 레벨, 마리 수, 돌발]], o:[[번호, 레벨]],
//                 A:[[x,y]], B, S, Aby:{번호:[점 순번]}, Bby, r:{S,A,B}, s:{번호:소환 조건}, a:{번호:공략} }
// hunt.json : { v, AR:{소지역 번호: 이름}, B:[[종류, 번호, 한국어, 영어, {단계:[[칸, [[대상, 이름, 마리 수, 아이콘, [[지역, 소지역]...]]...]]...]}]] }
// zones.json: { v, EX:[확장 이름], Z:[{id, t, ko, en, ex, map, sf, hp(출현 지점 있음), S:[[번호, 이름, SS면 1]], A:[[번호, 이름]], B}] }
const fs = require('fs'), path = require('path');
const [, , DATA, CSV] = process.argv;
if (!DATA || !CSV) { console.error('usage: node tools/mob-build.js <data 폴더> <csv 폴더>'); process.exit(1); }
const rd = f => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));

// CSV (따옴표 안의 쉼표 · 줄바꿈 처리)
function csv(file) {
  const s = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''), rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
const sheet = (name, lang) => path.join(CSV, `${name}_${lang}`, `${name}.csv`);
// en 시트: 1줄 머리(#,이름...) · ko 시트: key / # / 형식 3줄 머리
function table(name, lang) {
  const R = csv(sheet(name, lang)); let h, body;
  if (R[0][0] === 'key') { h = R[1]; body = R.slice(3); } else { h = R[0]; body = R.slice(1); }
  const T = {}; for (const r of body) if (r[0] !== '' && r[0] !== undefined) T[+r[0]] = r;
  return { h, T, col: n => h.indexOf(n) };
}

const TT = table('TerritoryType', 'en'), MP = table('Map', 'en'), PKO = table('PlaceName', 'ko'), PEN = table('PlaceName', 'en'), EXK = table('ExVersion', 'ko');
const tc = { pn: TT.col('PlaceName'), map: TT.col('Map'), tiu: TT.col('TerritoryIntendedUse'), ex: TT.col('ExVersion') };
const mc = { id: MP.col('Id'), sf: MP.col('SizeFactor') };
const pname = (T, id) => { const r = T.T[id]; return r ? (r[1] || '') : ''; };
const EX = Object.keys(EXK.T).map(Number).sort((a, b) => a - b).map(k => EXK.T[k][1]);

const ML = rd('mobloc.json'), HL = rd('huntlog.json'), RK = rd('ranks.json'), HP = rd('hunt-points.json'),
  SC = rd('s-conds.json'), AT = rd('a-tips.json'), IC = rd('mob-icons.json').icons;

// TerritoryType → PlaceName, PlaceName → 대표 TerritoryType
const terrPn = t => { const r = TT.T[t]; return r ? +r[tc.pn] : 0; };
const rankTerr = new Set(); for (const e of RK.expansions) for (const k of ['S', 'A', 'B']) for (const m of e[k]) for (const z of m.zones) rankTerr.add(z.territory);
Object.keys(HP).forEach(t => rankTerr.add(+t));
const pnTerr = {};
for (const [id, r] of Object.entries(TT.T)) {
  const t = +id, pn = +r[tc.pn], map = +r[tc.map]; if (!pn || !map) continue;
  const tiu = +r[tc.tiu], sc = (rankTerr.has(t) ? 0 : 10) + (tiu === 1 ? 0 : tiu === 0 ? 1 : 2);
  const cur = pnTerr[pn]; if (!cur || sc < cur.sc || (sc === cur.sc && t < cur.t)) pnTerr[pn] = { t, sc };
}
const Z = {}; // 지역(PlaceName) 정보
function zone(pn) {
  if (Z[pn]) return Z[pn];
  const p = pnTerr[pn], z = { id: pn, t: p ? p.t : 0, ko: pname(PKO, pn), en: pname(PEN, pn), ex: 0, map: '', sf: 100 };
  if (p) { const r = TT.T[p.t], m = MP.T[+r[tc.map]]; z.ex = +r[tc.ex] || 0; if (m) { z.map = m[mc.id]; z.sf = +m[mc.sf] || 100; } }
  return (Z[pn] = z);
}

// 마물 모으기
const MOB = {}; // id → {ko,en,lv:[min,max],z:Set,f,pts:[],only:{}}
const mob = (id, ko, en) => MOB[id] || (MOB[id] = { id, ko: ko || '', en: en || '', lo: 0, hi: 0, z: new Set(), f: 0, pts: {}, only: {} });
const lvOf = s => (String(s || '').match(/\d+/g) || []).map(Number);
const addLv = (m, s) => { for (const n of lvOf(s)) { if (!m.lo || n < m.lo) m.lo = n; if (n > m.hi) m.hi = n; } };
const lvStr = s => { const a = lvOf(s); return !a.length ? '' : (Math.min(...a) === Math.max(...a) ? String(a[0]) : Math.min(...a) + '-' + Math.max(...a)); };
for (const x of ML) {
  const m = mob(x.id, x.ko, x.en);
  for (const z of x.zones) {
    zone(z.zid); m.z.add(z.zid); addLv(m, z.lv);
    if (z.fate) m.f |= 1;
    if (z.x != null && z.y != null) {
      const L = m.pts[z.zid] || (m.pts[z.zid] = []), k = z.x + ',' + z.y + ',' + z.lv;
      if (!L.some(p => p.k === k)) L.push({ k, x: z.x, y: z.y, lv: lvStr(z.lv), n: z.n || 0, fate: z.fate ? 1 : 0 });
    } else {
      const L = m.only[z.zid] || (m.only[z.zid] = new Set()); const l = lvStr(z.lv); if (l) L.add(l);
    }
  }
}
// 토벌수첩
const AR = {}, HB = [], noteIcon = {};
for (const b of HL.books) {
  const R = {};
  for (const [rk, L] of Object.entries(b.ranks)) R[rk] = L.map(e => [e.entry, e.targets.map(t => {
    const m = mob(t.bnpcName, t.name, t.nameEn); m.f |= 2; if (t.icon) noteIcon[t.bnpcName] = t.icon;
    const locs = (t.locations || []).map(l => { if (l.zoneId) { zone(l.zoneId); m.z.add(l.zoneId); } if (l.areaId && l.area) AR[l.areaId] = l.area; return [l.zoneId || 0, l.areaId || 0]; });
    return [t.bnpcName, t.name, t.count, t.icon || 0, locs];
  })]);
  HB.push([b.kind, b.id, b.name, b.nameEn || '', R]);
}
// 마물 순위
const RB = { B: 4, A: 8, S: 16 }, ZR = {};
for (const e of RK.expansions) for (const k of ['S', 'A', 'B']) for (const r of e[k]) {
  const m = mob(r.bnpcName, r.name, r.nameEn); m.f |= RB[k]; m.rk = k;
  for (const z of r.zones) { const pn = terrPn(z.territory); if (!pn) continue; zone(pn); m.z.add(pn); const R = ZR[pn] || (ZR[pn] = { S: [], A: [], B: [] }); if (!R[k].includes(r.bnpcName)) R[k].push(r.bnpcName); }
}
// 지역 S 목록: 그 지역 S 먼저, SS(여러 지역 공통) 뒤
const isSS = id => !!(SC[id] && SC[id].ss);
for (const R of Object.values(ZR)) R.S.sort((a, b) => isSS(a) - isSS(b));
// 이름 빈칸 채우기(한국어 시트에 없을 때 영어)
for (const m of Object.values(MOB)) if (!m.ko) m.ko = m.en;

// 아이콘: 토벌수첩 그림 > 수배서 그림 > 같은 종족 대표(음수)
const iconOf = id => { if (noteIcon[id]) return noteIcon[id]; const i = IC[id]; if (!i) return 0; return i.from === 'family' ? -i.icon : i.icon; };

// idx.json
const lvR = m => !m.lo ? '' : (m.lo === m.hi ? String(m.lo) : m.lo + '-' + m.hi);
const ids = Object.keys(MOB).map(Number).sort((a, b) => a - b);
const IDX = ids.map(id => { const m = MOB[id]; return [id, m.ko, m.en, lvR(m), [...m.z].sort((a, b) => a - b), m.f, iconOf(id)]; });
const OUT = path.join(__dirname, '..', 'data', 'mob'), ZD = path.join(OUT, 'z');
fs.mkdirSync(ZD, { recursive: true });
for (const f of fs.readdirSync(ZD)) if (f.endsWith('.json')) fs.unlinkSync(path.join(ZD, f));
const w = (f, o) => { fs.writeFileSync(f, JSON.stringify(o)); return fs.statSync(f).size; };
const sizes = {};
// 열 나눔(gzip 전 200KB 안쪽): 번호는 앞 번호와의 차이 · 이름/레벨은 '|' 로 이음 · 지역은 ZI 순번(36진수)을 '.' 로 이음
const ZI = [...new Set(IDX.flatMap(r => r[4]))].sort((a, b) => a - b), zix = new Map(ZI.map((z, i) => [z, i]));
let prev = 0; const di = IDX.map(r => { const d = r[0] - prev; prev = r[0]; return d; });
for (const r of IDX) for (const s of [r[1], r[2], r[3]]) if (s.includes('|')) throw new Error('name has | ' + r[0]);
sizes['idx.json'] = w(path.join(OUT, 'idx.json'), { v: 2, F: { fate: 1, note: 2, B: 4, A: 8, S: 16 }, ZI,
  i: di, k: IDX.map(r => r[1]).join('|'), l: IDX.map(r => r[3]).join('|'),
  z: IDX.map(r => r[4].map(z => zix.get(z).toString(36)).join('.')).join('|'), f: IDX.map(r => r[5]), c: IDX.map(r => r[6]) });
sizes['idx-en.json'] = w(path.join(OUT, 'idx-en.json'), { v: 2, e: IDX.map(r => r[2]).join('|') });

// 지역별
const HPpn = {}; for (const [t, v] of Object.entries(HP)) { const pn = terrPn(+t); if (pn) HPpn[pn] = v; else console.warn('hunt-points: territory without PlaceName', t); }
const SCby = {}; for (const [id, c] of Object.entries(SC)) SCby[id] = c;
let zfiles = 0, zbytes = 0, maxZ = [0, ''];
for (const pn of Object.keys(Z).map(Number).sort((a, b) => a - b)) {
  const z = Z[pn], m = [], o = [];
  for (const id of ids) { const x = MOB[id]; if (!x.z.has(pn)) continue;
    for (const p of x.pts[pn] || []) m.push([id, p.x, p.y, p.lv, p.n, p.fate]);
    if (!(x.pts[pn] || []).length) o.push([id, [...(x.only[pn] || [])].join(',')]);
  }
  const out = { id: pn, t: z.t, ko: z.ko, en: z.en, ex: z.ex, map: z.map, sf: z.sf, m, o };
  const hp = HPpn[pn]; if (hp) { out.A = hp.A; out.B = hp.B; out.S = hp.S || []; out.Aby = hp.Aby || {}; out.Bby = hp.Bby || {}; }
  const R = ZR[pn]; if (R) {
    out.r = R; const s = {}, a = {};
    for (const id of R.S) if (SCby[id]) s[id] = SCby[id];
    for (const id of R.A) if (AT[id]) a[id] = AT[id];
    if (Object.keys(s).length) out.s = s; if (Object.keys(a).length) out.a = a;
  }
  const n = w(path.join(ZD, pn + '.json'), out); zfiles++; zbytes += n; if (n > maxZ[0]) maxZ = [n, pn + ' ' + z.ko];
  z.hp = hp ? 1 : 0;
}
sizes['z/*.json'] = zbytes;
sizes['hunt.json'] = w(path.join(OUT, 'hunt.json'), { v: 1, AR, B: HB });
const nm = id => MOB[id] ? MOB[id].ko : '';
const ZL = Object.values(Z).sort((a, b) => a.ex - b.ex || a.id - b.id).map(z => {
  const R = ZR[z.id] || { S: [], A: [], B: [] };
  return { id: z.id, t: z.t, ko: z.ko, en: z.en, ex: z.ex, map: z.map, sf: z.sf, hp: z.hp || 0, S: R.S.map(i => isSS(i) ? [i, nm(i), 1] : [i, nm(i)]), A: R.A.map(i => [i, nm(i)]), B: R.B.map(i => [i, nm(i)]) };
});
sizes['zones.json'] = w(path.join(OUT, 'zones.json'), { v: 1, EX, Z: ZL });

// 보고
const usedS = new Set(Object.values(ZR).flatMap(r => r.S)), usedA = new Set(Object.values(ZR).flatMap(r => r.A));
console.log('mobs', IDX.length, 'zones', ZL.length, 'zone files', zfiles, 'largest zone', maxZ.join(' '));
console.log('zones without map', ZL.filter(z => !z.map).map(z => z.id + ' ' + (z.ko || '?')).join(', ') || '-');
console.log('s-conds not placed', Object.keys(SC).filter(i => !usedS.has(+i)).join(',') || '-', '· a-tips not placed', Object.keys(AT).filter(i => !usedA.has(+i)).join(',') || '-');
console.log('icons own', IDX.filter(r => r[6] > 0).length, 'family', IDX.filter(r => r[6] < 0).length, 'none', IDX.filter(r => !r[6]).length);
console.log('sizes', JSON.stringify(sizes));
