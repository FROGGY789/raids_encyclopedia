// tools/mob-fate-build.js — 마물사전 「⭐ 돌발」 탭 데이터 묶기
// 사용: node tools/mob-fate-build.js <한국어 Fate.csv> <돌발 위치 json> <한국어 Map.csv> <한국어 BNpcName.csv> <한국어 EventItem.csv>
//   한국어 Fate.csv : 한섭 게임 데이터 시트 (key/#/형식 3줄 머리) — 이름 · 설명 · 레벨 · 지도 아이콘(종류)
//   돌발 위치 json  : 게임 배치 파일(LGB)에서 뽑은 돌발 위치 모음 { "<돌발 번호>": { position: { zoneid, map, x, y } } }
//                     zoneid = PlaceName 번호(data/mob/zones.json 의 id 와 같음) · x/y = 게임 지도 좌표
//   BNpcName · EventItem.csv: 설명 속 이름 넣기 칸(게임 글자 매크로, 16진수로 들어 있음)을 한국어 이름 + 조사로 풀 때 씀
//   한국어 Map.csv  : 위치의 map 번호가 그 지역 지도(zones.json 의 map)와 같은지 확인용 — 다르면 좌표 배율이 달라 버림
// 출력: data/mob/fate/<지역>.json = { v:1, f:[[번호, 한국어 이름, 레벨, 종류, x, y, 설명]] }
//       data/mob/fate/n.json      = { v:1, n:{ 지역: 돌발 수 } } (탭에서 지역 단추를 그릴 때만 씀)
//   종류(Fate.csv Icon{Map}): b 전투(60501) · n 보스(60502) · g 수집(60503) · d 방어(60504) · e 호위(60505) · c 추격(60506)
//   축제(달맞이 축제 등) 돌발 · 지도 아이콘이 위 여섯이 아닌 돌발 · zones.json 에 없는 지역(에우레카 · 보즈야 등) · 마물 사냥 지역이 아닌 곳(도시)은 뺌
//   이름 · 설명은 한국어 게임 데이터 그대로 (줄바꿈은 띄어쓰기로, 태그는 지움)
const fs = require('fs'), path = require('path');
const [, , FATE, POS, MAP, BNPC, EITEM] = process.argv;
if (!FATE || !POS || !MAP || !BNPC || !EITEM) { console.error('usage: node tools/mob-fate-build.js <Fate.csv> <fates.json> <Map.csv> <BNpcName.csv> <EventItem.csv>'); process.exit(1); }
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'data/mob/fate');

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
function sheet(file) {
  const r = csv(file), h = r[1], m = {};
  for (const x of r.slice(3)) if (x[0] !== '') m[x[0]] = x;
  const col = n => { const i = h.indexOf(n); if (i < 0) throw new Error(file + ': 칸 없음 ' + n); return i; };
  return { m, col };
}
const F = sheet(FATE), M = sheet(MAP);
const fc = { name: F.col('Name'), desc: F.col('Description'), lv: F.col('ClassJobLevel'), icon: F.col('Icon{Map}'), moon: F.col('MoonFaireEvent'), adv: F.col('AdventEvent') };
const mId = M.col('Id');
const SH = { BNpcName: sheet(BNPC), EventItem: sheet(EITEM) };
// 이름 넣기 매크로: FF len 02 28 len FF n <시트 이름> <번호: F0 1바이트 · F2 2바이트 · F6 3바이트> 01 03 FF n <받침 없을 때 조사> FF n <받침 있을 때 조사>
const batchim = w => { const c = (w || '').trim().slice(-1).charCodeAt(0); return c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 > 0 : false; };
let macroOk = 0, macroBad = 0;
function unmacro(str) {
  return String(str || '').replace(/FF[0-9A-F]{2}(?:27)?0228[0-9A-F]{2}FF[0-9A-F]+/g, hex => {
    const b = Buffer.from(hex.slice(0, hex.length - hex.length % 2), 'hex'); let i = b.indexOf(0x28) + 2; const q = b[2] === 0x27 ? "'" : '';
    if (b[i] !== 0xFF) { macroBad++; return ''; } const nl = b[i + 1] - 1; const nm = b.slice(i + 2, i + 2 + nl).toString('latin1'); i += 2 + nl;
    const w = { 0xF0: 1, 0xF2: 2, 0xF6: 3 }[b[i]]; if (!w) { macroBad++; return ''; } let id = 0; for (let k = 1; k <= w; k++) id = id * 256 + b[i + k]; i += 1 + w;
    let sk = 0; while (i < b.length && b[i] !== 0xFF && sk < 4) { i++; sk++; } // 01 03 (· 따옴표 27)
    const strs = []; for (let k = 0; k < 2 && b[i] === 0xFF; k++) { const l = b[i + 1] - 1; strs.push(b.slice(i + 2, i + 2 + l).toString('utf8')); i += 2 + l; }
    const sh = SH[nm], row = sh && sh.m[String(id)], name = row ? row[sh.col('Singular')] : '';
    if (!name) { macroBad++; return ''; }
    macroOk++;
    const rest = b.length > i ? b.slice(i).toString('hex').toUpperCase() : '';
    return q + name + q + (strs.length === 2 ? (batchim(name) ? strs[1] : strs[0]) : '') + rest;
  });
}
const POSJ = JSON.parse(fs.readFileSync(POS, 'utf8'));
const ZS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/mob/zones.json'), 'utf8'));
const ZM = {}; ZS.Z.forEach(z => { ZM[z.id] = z; });
const huntZ = z => !!(z.hp || (z.S && z.S.length) || (z.A && z.A.length) || (z.B && z.B.length));
const TYPE = { 60501: 'b', 60502: 'n', 60503: 'g', 60504: 'd', 60505: 'e', 60506: 'c' };
const clean = s => unmacro(s).replace(/<[^>]*>/g, '').replace(/\s*\n\s*/g, ' ').replace(/\s+/g, ' ').trim();
const r1 = v => Math.round(v * 10) / 10;
const bool = v => v === 'True' || v === '1';

// 이름 넣기 칸(BNpcName 10400 「키」 · 11143 「N-6205」)이 풀리지 않아 앞이 빠진 이름 → 바른 이름 · 일본어 자리 채움 이름(쓰지 않는 돌발)은 뺌
const NAME_FIX = { 1843: '키의 기억: 통신기 확장', 1844: '키의 기억: N-6205 방어', 1855: '키의 기억: 침략 병기 파괴' };
const HIDE = new Set([173]);
const out = {}, skip = { noName: 0, type: 0, event: 0, zone: 0, map: 0, coord: 0 };
for (const id of Object.keys(POSJ)) {
  const p = POSJ[id] && POSJ[id].position, row = F.m[id];
  if (!p || !row) continue;
  if (HIDE.has(+id)) { skip.noName++; continue; }
  const ko = NAME_FIX[id] || clean(row[fc.name]); if (!ko) { skip.noName++; continue; }
  const z = ZM[p.zoneid]; if (!z || !huntZ(z)) { skip.zone++; continue; } // 도시(축제 돌발만 있음) · 던전 등은 뺌
  if (bool(row[fc.moon]) || bool(row[fc.adv])) { skip.event++; continue; }
  const t = TYPE[+row[fc.icon]]; if (!t) { skip.type++; continue; }
  const mp = M.m[String(p.map)]; if (!mp || mp[mId] !== z.map) { skip.map++; continue; }
  const x = +p.x, y = +p.y; if (!(x >= 1 && x <= 42 && y >= 1 && y <= 42)) { skip.coord++; continue; }
  let d = clean(row[fc.desc]); if (d.length > 120) d = d.slice(0, 118) + '…';
  (out[z.id] || (out[z.id] = [])).push([+id, ko, +row[fc.lv] || 0, t, r1(x), r1(y), d]);
}
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (/^\d+\.json$/.test(f)) fs.unlinkSync(path.join(OUT, f));
const n = {};
let tot = 0;
for (const zid of Object.keys(out).sort((a, b) => a - b)) {
  const L = out[zid].sort((a, b) => a[2] - b[2] || a[0] - b[0]);
  fs.writeFileSync(path.join(OUT, zid + '.json'), JSON.stringify({ v: 1, f: L }));
  n[zid] = L.length; tot += L.length;
}
fs.writeFileSync(path.join(OUT, 'n.json'), JSON.stringify({ v: 1, n }));
console.log(`이름 넣기 풀림 ${macroOk} · 못 풂 ${macroBad}`);
console.log(`지역 ${Object.keys(n).length}곳 · 돌발 ${tot}개`, 'skip', skip);
