#!/usr/bin/env node
/* tools/craft-tribe.js — 제작수첩 상점 구매처(data/craft/items.json 의 V)에 우호부족 상점 조건 붙이기
 *   node tools/craft-tribe.js      (craft-build.js 가 끝날 때 저절로 돌림 · 따로 돌려도 됨)
 * 우호부족 자료(data/tribe/tribe.json)의 교환 상인과 이름 · 지역 · 자리가 같은 곳만 우호부족 상점으로 봄.
 * 우호도 단계는 그 자료의 길(gil) 상점 줄에 적힌 단계(rk)만 씀 — 없으면 0 (부족 이름만).
 * 결과: V.B = [[부족 이름, 단계 이름…(1단계부터)]…] · V.U = { 아이템: { P 번호: [B 번호, 단계] } } */
'use strict';
const fs = require('fs'), path = require('path');
const D = path.join(__dirname, '..', 'data'), F = path.join(D, 'craft', 'items.json');
const J = JSON.parse(fs.readFileSync(F, 'utf8')), T = JSON.parse(fs.readFileSync(path.join(D, 'tribe', 'tribe.json'), 'utf8')), V = J.V;
delete V.B; delete V.U;
const rk = i => { const r = T.R[i]; return typeof r === 'string' ? r : Array.isArray(r) ? r.find(x => typeof x === 'string') : r && r.n; };
const B = [], U = {}, bi = new Map(), hit = new Map(), P = new Set(); let n = 0, zero = [];
V.P.forEach((p, i) => {
  const t = T.T.find(t => (t.v || []).some(v => v.npc === V.N[p[0]] && v.z === V.Z[p[1]] && (p.length < 4 || v.x == null || Math.hypot(v.x - p[2], v.y - p[3]) < 1)));
  if (t) hit.set(i, t);
});
for (const [it, row] of Object.entries(V.I)) for (const pi of row.slice(1)) {
  const t = hit.get(pi); if (!t) continue;
  if (!bi.has(t.id)) { bi.set(t.id, B.length); B.push([t.s]); }
  const w = (t.rw || []).filter(r => r.i === +it && r.g && r.rk).map(r => r.rk), k = w.length ? Math.min(...w) : 0;
  (U[it] = U[it] || {})[pi] = [bi.get(t.id), k]; n++; P.add(pi); if (!k) zero.push(`${J.I[it][0]}(${it})`);
}
V.R = Array.from({ length: T.R.length }, (_, i) => rk(i) || ''); V.B = B.map(b => b[0]); V.U = U;
fs.writeFileSync(F, JSON.stringify(J));
console.log('우호부족 상점: 곳', P.size, '· 부족', V.B.join(' · '), '· 재료', Object.keys(U).length, '· 줄', n, '· 단계 모름', zero.length, zero.join(' · '));
