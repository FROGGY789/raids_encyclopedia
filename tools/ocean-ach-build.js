#!/usr/bin/env node
/* tools/ocean-ach-build.js — 먼바다 업적 가이드용 업적 목록을 data/ach.json(업적 백과)에서 뽑아 data/gather/ocean.json 의 AX 에 넣음
 *  AX: [ { id, ko, d(조건), p(달성률 %·없으면 null), rw(보상 종류 t/p/m…), rn(보상 이름), g(묶음), st(낚시터 키 · 어탁왕/환해왕만), sp(1=환해왕) } ]
 *  g: 'fish' 물고기 종류 잡기(ocean.json A 와 같은 id) · 'dex' 낚시터 어탁왕/환해왕 · 'score' 한 배 점수 · 'total' 누적 점수 · 'etc' 갈매기 · 돌고래
 *  사용: node tools/ocean-ach-build.js   (ocean-build.js 를 다시 돌린 뒤에도 이것을 한 번 더 돌려야 함) */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const AJ = JSON.parse(fs.readFileSync(path.join(R, 'data/ach.json'), 'utf8'));
const OP = path.join(R, 'data/gather/ocean.json'), O = JSON.parse(fs.readFileSync(OP, 'utf8'));
// 업적 이름의 낚시터 이름 → ocean.json 낚시터 키 (업적 이름은 게임 데이터 그대로)
const ST = { '갈라디온 만': 'galadion', '멜토르 해협 남쪽': 'south_merlthor', '멜토르 해협 북쪽': 'north_merlthor', '로타노 해': 'rhotano', '시엘달레 제도': 'cieldalaes', '붉은물결 바다': 'bloodbrine', '로들리트 만': 'rothlyt', '세이렌 해': 'sirensong', '쿠가네': 'kugane', '홍옥해': 'ruby_sea', '얀샤 하류': 'one_river', '이름 없는 섬': 'unnamed_island', '사베네어 섬': 'thavnair' };
const fishIds = new Set(O.A.map(a => a.id));
const out = [];
for (const a of AJ.A) {
  const [id, , ko, d, , pc, , rw, rn] = a;
  const p = pc < 0 ? null : pc / 10;
  let g = null, st = null, sp = 0;
  if (fishIds.has(id)) g = 'fish';
  else { const m = /^(.+?)(?: 먼바다)?의 (어탁왕|환해왕)$/.exec(ko); if (m && ST[m[1]]) { g = 'dex'; st = ST[m[1]]; sp = m[2] === '환해왕' ? 1 : 0; } }
  if (!g && /^먼바다의 낚시꾼\((근해|원양)\)/.test(ko)) g = 'score';
  if (!g && /^세계를 낚는 자/.test(ko)) g = 'total';
  if (!g && /먼바다 낚시에서 (갈매기|돌고래) 떼/.test(d)) g = 'etc';
  if (!g) continue;
  const o = { id, ko, d, p, g }; if (rw) { o.rw = rw; o.rn = rn; } if (st) { o.st = st; o.sp = sp; }
  out.push(o);
}
const miss = Object.values(ST).filter(k => !out.some(o => o.st === k)); if (miss.length) throw new Error('어탁왕/환해왕 없는 낚시터: ' + miss.join(','));
if (out.filter(o => o.g === 'fish').length !== O.A.length) throw new Error('물고기 종류 업적 수가 안 맞아요');
O.AX = out;
fs.writeFileSync(OP, JSON.stringify(O));
const c = {}; out.forEach(o => c[o.g] = (c[o.g] || 0) + 1); console.log('AX', out.length, JSON.stringify(c));
