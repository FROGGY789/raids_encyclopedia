#!/usr/bin/env node
/* tools/ach-build.js — 업적 백과 데이터(data/ach.json) 만들기
 *
 *   node tools/ach-build.js <자료 폴더>
 *
 * 자료 폴더에 넣을 것 (한섭 게임 데이터 CSV 3줄 머리 + 집계 자료):
 *   Achievement.csv · AchievementCategory.csv · AchievementKind.csv · Title.csv · Item.csv
 *   fc_all.json  — 업적별 달성 비율(owned) · 보상 종류 (id 로 맞춤)
 *
 * 이름·설명·보상 이름은 전부 한섭 데이터(번호로 맞춤). 달성 비율은 집계 사이트의 공개 캐릭터 기준.
 * 화면에는 자료 출처 이름을 쓰지 않는다.
 */
'use strict';
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('사용법: node tools/ach-build.js <자료 폴더>'); process.exit(1); }

function csv(f) {
  const t = fs.readFileSync(path.join(dir, f), 'utf8').replace(/^\uFEFF/, '');
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; continue; }
    if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; } else if (c === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; } else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.slice(3); // 머리 3줄: key · 이름 · 형식
}

const KIND = csv('AchievementKind.csv').filter(r => r[1]).map(r => ({ id: +r[0], name: r[1], ord: +r[2] }));
const CAT = csv('AchievementCategory.csv').filter(r => r[1]).map(r => ({ id: +r[0], name: r[1], kind: +r[2], ord: +r[5] }));
const TITLE = new Map(csv('Title.csv').map(r => [r[0], r]));
const ITEM = new Map(csv('Item.csv').map(r => [r[0], r]));
const fcRaw = JSON.parse(fs.readFileSync(path.join(dir, 'fc_all.json'), 'utf8'));
const FC = new Map((fcRaw.results || fcRaw).map(x => [x.id, x]));

// 제6성력(옛 업적) 은 맨 뒤
const kOrd = k => (k.name === '제6성력' ? 99 : k.ord);
const kinds = KIND.filter(k => CAT.some(c => c.kind === k.id)).sort((a, b) => kOrd(a) - kOrd(b));
const kIdx = new Map(kinds.map((k, i) => [k.id, i]));
const cats = CAT.filter(c => kIdx.has(c.kind)).sort((a, b) => kIdx.get(a.kind) - kIdx.get(b.kind) || a.ord - b.ord || a.id - b.id);
const cIdx = new Map(cats.map((c, i) => [c.id, i]));

// 보상 아이템 종류: 탈것 m · 꼬마 친구 p · 오케스트리온 o · 카드 c · 초코보 갑주 b · 장비 e · 그 밖 i
function itemKind(it) {
  const ui = +it[16], nm = it[10];
  if (ui === 81) return 'p';
  if (ui === 86) return 'c';
  if (ui === 94) return 'o';
  if (ui === 63) {
    if (/갑주$/.test(nm)) return 'b';
    if (+it[31] && /뿔피리|피리|호루라기|열쇠|방울|심핵|데미오즈마|종$|석판/.test(nm)) return 'm';
    return 'i';
  }
  if (ui >= 1 && ui <= 43) return 'e';
  return 'i';
}

const out = [];
let noFc = 0;
for (const r of csv('Achievement.csv')) {
  const id = +r[0], name = r[2]; if (!name || !cIdx.has(+r[1])) continue;
  const c = cats[cIdx.get(+r[1])];
  const fc = FC.get(id); if (!fc) noFc++;
  const pct = fc && /%$/.test(fc.owned || '') ? Math.round(parseFloat(fc.owned) * 10) : -1; // ‰ (0.1% 단위)
  let rw = '', rn = '', ri = 0;
  if (+r[7] && TITLE.has(r[7])) { const t = TITLE.get(r[7]); rw = 't'; rn = t[1] === t[2] || !t[2] ? t[1] : `${t[1]} / ${t[2]}`; }
  if (+r[8] && ITEM.has(r[8])) { const it = ITEM.get(r[8]); if (it[10]) { rw = rw ? rw + itemKind(it) : itemKind(it); rn = rn ? rn + ' · ' + it[10] : it[10]; ri = +it[11] || 0; } }
  const desc = r[3].replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  let fl = '';
  if (kinds[kIdx.get(c.kind)].name === '제6성력') fl += 'L'; // 지금은 못 얻는 옛 업적
  if (c.name === '기간 한정 이벤트') fl += 'S';
  out.push([id, cIdx.get(+r[1]), name, desc, +r[6] || 0, pct, +r[12] || 0, rw, rn, ri, fl, +r[24] || 0]);
}
out.sort((a, b) => a[1] - b[1] || a[11] - b[11] || a[0] - b[0]);
out.forEach(a => a.pop()); // Order 는 정렬에만

const data = {
  v: 1,
  K: kinds.map(k => k.name),
  C: cats.map(c => [c.name, kIdx.get(c.kind)]),
  // [번호, 항목, 이름, 설명, 포인트, 달성 ‰(-1 = 모름), 아이콘, 보상 종류, 보상 이름, 보상 아이콘, 표시(L 옛 업적 · S 기간 한정)]
  A: out,
  // 이름 아래에 붙는 칭호 (Title.csv 의 IsPrefix 가 False) — 나머지는 모두 이름 위
  sfx: [...TITLE.values()].filter(t => t[1] && t[3] !== 'True').map(t => t[1]).filter(n => out.some(a => a[7].includes('t') && a[8].split(' / ')[0] === n))
};
const dst = path.join(__dirname, '..', 'data', 'ach.json');
fs.writeFileSync(dst, JSON.stringify(data));
console.log(`업적 ${out.length}개 · 항목 ${cats.length} · 비율 없음 ${noFc} · ${(fs.statSync(dst).size / 1024).toFixed(0)}KB → ${path.relative(process.cwd(), dst)}`);
