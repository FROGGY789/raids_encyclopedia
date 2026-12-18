// tools/sslog-build.js — 탐험수첩 데이터 묶기
// 사용: node tools/sslog-build.js <sight data 폴더> <Map.csv(en)>
// 입력: sightseeing.json · weather.json · (있으면) tips.json  →  출력: data/gather/sslog.json
// E: [id, no, exp, 이름, 지역키, x, y, 시작분, 끝분(포함 안 함), [날씨...], 감정표현, 설명, 요령, 요령종류]
const fs = require('fs'), path = require('path');
const [, , DIR, MAPCSV] = process.argv;
if (!DIR || !MAPCSV) { console.error('usage: node tools/sslog-build.js <dir> <Map.csv>'); process.exit(1); }
const rd = f => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
const S = rd('sightseeing.json'), W = rd('weather.json');
const T = fs.existsSync(path.join(DIR, 'tips.json')) ? rd('tips.json') : { tips: [] };

// Map.csv: # , Id , ... SizeFactor(4) ... OffsetX(9), OffsetY(10)
const MAP = {};
fs.readFileSync(MAPCSV, 'utf8').split(/\r?\n/).slice(1).forEach(l => { const c = l.split(','); if (c[1]) MAP[+c[0]] = { id: c[1], sf: +c[4] }; });

// 에테라이트: 채집 도우미 지역 표에서 이름으로 가져옴
const AE = {};
for (const f of ['nodes.json', 'log.json', 'crystal.json', 'fish.json']) {
  const p = path.join(__dirname, '..', 'data', 'gather', f); if (!fs.existsSync(p)) continue;
  const J = JSON.parse(fs.readFileSync(p, 'utf8')), Z = J.Z || J.zones || {};
  for (const z of Object.values(Z)) if (z.ae && z.ae.length && !AE[z.ko]) AE[z.ko] = z.ae.map(a => ({ ko: a.ko, x: a.x, y: a.y }));
}

const hm = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const tipOf = {}; for (const t of T.tips || []) if (t && t.id && t.tipKo) tipOf[t.id] = t;
const Z = {}, E = [], rates = {}, wn = {};
for (const it of S.items) {
  const terr = it.territoryId, m = MAP[it.mapId];
  if (!m) throw new Error('map missing ' + it.mapId + ' ' + it.nameKo);
  if (!Z[terr]) Z[terr] = { ko: it.zoneKo, region: it.regionKo, map: m.id, sf: m.sf, wr: it.weatherRateId, ae: AE[it.zoneKo] || null };
  const ws = it.weatherCategory || it.weathers.length ? (it.weathersPossibleHere && it.weathersPossibleHere.length ? it.weathersPossibleHere : it.weathers.map(w => w.id)) : [];
  ws.forEach(w => { wn[w] = 1; });
  if (ws.length || it.time) rates[it.weatherRateId] = 1;
  const tp = tipOf[it.id];
  E.push([it.id, it.no, it.expansion, it.nameKo, terr, it.coord.x, it.coord.y,
    it.time ? hm(it.time.start) : null, it.time ? hm(it.time.end) : null, ws, it.emoteKo,
    it.descriptionKo || '', tp ? tp.tipKo : '', tp ? (tp.kind || '') + (tp.confidence === 'low' ? '?' : '') : '']);
}
// 날씨 확률표: 쓰는 지역 것만 + 지역 날씨 이름 전부(예보 칸에 보임)
const R = {}; for (const z of Object.values(Z)) { R[z.wr] = W.rates[z.wr]; (W.rates[z.wr] || []).forEach(([w]) => { wn[w] = 1; }); }
const WN = {}; Object.keys(wn).forEach(w => { const x = W.weathers[w]; WN[w] = x ? (x.ko || x[0] || x) : String(w); });
const PH = S.phases.map(p => ({ exp: p.expansion, q: p.questKo }));
const out = { v: 1, Z, R, W: WN, PH, E };
const dst = path.join(__dirname, '..', 'data', 'gather', 'sslog.json');
fs.writeFileSync(dst, JSON.stringify(out));
console.log('entries', E.length, 'zones', Object.keys(Z).length, 'zones w/o aetheryte', Object.values(Z).filter(z => !z.ae).map(z => z.ko).join(','), 'tips', E.filter(e => e[12]).length, 'bytes', fs.statSync(dst).size);
