#!/usr/bin/env node
/* 먼바다 낚시 데이터 줄이기 — data/gather/ocean.json 생성 (채집 도우미 「먼바다 낚시」 탭)
 *
 * 사용법:
 *   node tools/ocean-build.js <조사 data.json> <Item.csv(한글 또는 영문 · Icon 칸)> [--out data/gather/ocean.json] [--built 2026-12-13] [--patch tools/ocean-patch.json | none]
 *   - 마지막에 tools/ocean-patch.json(손 고침 목록)을 덮어씁니다. 화면용 데이터를 손으로 고칠 땐 이 파일에 넣어야 다시 만들어도 남아요.
 *
 * - 조사 결과(data.json)에서 화면에 쓰는 칸만 남깁니다. 영어 원문(_en · en) · 출처 메모 · 설명 문장은 모두 버립니다.
 * - 아이콘 번호는 게임 Item.csv 의 Icon 칸에서 가져옵니다(그림 주소는 다른 채집 탭과 같은 규칙으로 화면에서 만듦).
 * - 내려받기 없음 · npm 의존성 없음. 입력 파일은 데이터로만 읽습니다.
 *
 * 결과 구조 (짧은 키 · data/gather/README.md 「먼바다 낚시」 참고):
 *   P  { i:[144], r:[144] }  항로 순환표 (i = 근해 · r = 원양). slot = floor(유닉스초 / 7200), idx = (slot + 136) % 144
 *   R  { 항로id: [줄('i'|'r'), 이름, 별명|'', [[낚시터키, 시간대(0 낮 · 1 해질녘 · 2 밤)] × 3]] }
 *   S  { 낚시터키: { ko, ln, n:[평상시 물고기], s:[해류 물고기], sb:[해류 특수 미끼], cov:0|1 } }
 *   F  { 물고기id: { ko, ic, st(별), t(입질 1~3), pt(점수), sp(해류 0|1), tm(시간대 비트 1 낮 · 2 해질녘 · 4 밤 · 0 언제나), b(미끼 id), bl(파란 물고기), y:[이중, 삼중], mo(생미끼 원본), in:{s, f:[[id, 수]]} } }
 *   B  { 미끼id: [ko, 아이콘, 배에서 팖 0|1] }
 *   SP { '낚시터키:시간대': { n:[규칙], s:[규칙] } }   규칙 = { b(미끼), m(생미끼), t(입질), a(초 이후), z(초 전), k(h 낚아채기 · d 이중 · t 삼중 · l 낚아채지 않음),
 *                                                         p(인내 중: pw 강력한 · pr 섬세한), f(대상 물고기), x(대상 글), pt(점수), y:[이중, 삼중], e(예상 · 수확량으로 추정), c(콤보), n(짧은 메모) }
 *   A  [ { id, ko, tt(종류), tk(종류 한글), ln, req(조건), pc(개인 합계), f:[대상 물고기] } ]
 */
'use strict';
const fs = require('fs');
const path = require('path');

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv.splice(i, 2)[1] : d; };
const OUT = opt('--out', path.join(__dirname, '..', 'data', 'gather', 'ocean.json'));
const BUILT = opt('--built', new Date().toISOString().slice(0, 10));
const PATCH = opt('--patch', path.join(__dirname, 'ocean-patch.json'));
const [SRC, ITEM] = argv;
if (!SRC || !ITEM) { console.error('사용법: node tools/ocean-build.js <data.json> <Item.csv> [--out 경로] [--built 날짜]'); process.exit(1); }

// ---------- Item.csv → 아이콘 ----------
function parseCsv(txt) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; continue; }
    if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; } else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; } else if (c !== '\r') cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
const csv = parseCsv(fs.readFileSync(ITEM, 'utf8').replace(/^﻿/, ''));
const head = csv[1], iconCol = head.indexOf('Icon');
if (iconCol < 0) throw new Error('Item.csv 에 Icon 칸이 없어요');
const ICON = new Map();
for (const r of csv.slice(3)) if (r[0]) ICON.set(+r[0], +r[iconCol] || 0); // 머리줄의 '#' 칸 = key 칸

// ---------- 조사 데이터 ----------
const D = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const TOD = { day: 0, sunset: 1, night: 2 }, TODK = { '낮': 1, '해질녘': 2, '밤': 4 };
const TUG = { '!': 1, '!!': 2, '!!!': 3 };
const num = v => v == null || v === '' ? undefined : +v;
const clean = o => { for (const k of Object.keys(o)) if (o[k] === undefined || o[k] === null) delete o[k]; return o; };

const sch = D.schedule;
const P = { i: sch.pattern.indigo, r: sch.pattern.ruby };
const R = {};
for (const [id, r] of Object.entries(sch.routes)) R[id] = [r.line === 'ruby' ? 'r' : 'i', r.ko, r.nickname_ko || '', r.stops.map(s => [s.stop, TOD[s.time]])];

const S = {};
const covered = new Set(D.scorePlan.filter(p => p.covered !== false).map(p => p.stop));
for (const s of D.stops) S[s.key] = { ko: s.ko, ln: s.line === 'ruby' ? 'r' : 'i', n: s.normal_fish, s: s.spectral_fish, sb: (s.spectral_special_bait || []).map(b => b.id), cov: covered.has(s.key) ? 1 : 0 };

const F = {};
for (const f of D.fish) {
  if (F[f.id]) continue; // 주니어 진베이: 평상시 · 해류 둘 다 있음 → 하나만
  const tm = (f.time_ko || []).reduce((m, t) => m | (TODK[t] || 0), 0);
  const o = { ko: f.ko, ic: ICON.get(f.id) || 0, st: f.stars, t: TUG[f.tug] || 0, pt: num(f.points), sp: f.spectral ? 1 : 0, tm: tm || undefined,
    b: f.best_bait && f.best_bait[0] ? f.best_bait[0].id : undefined, bl: f.is_blue ? 1 : undefined,
    y: f.double_hook || f.triple_hook ? [num(f.double_hook) || 1, num(f.triple_hook) || 1] : undefined,
    mo: f.mooch && f.mooch.from && f.mooch.from[0] ? f.mooch.from[0].id : undefined };
  if (f.is_blue && f.intuition) o.in = { s: f.intuition.seconds, f: f.intuition.fish.map(x => [x.id, x.count]) };
  F[f.id] = clean(o);
}

const B = {};
for (const b of D.baits) B[b.id] = [b.ko, ICON.get(b.id) || 0, b.sold_on_boat ? 1 : 0];
// 규칙에 나오는 생미끼(물고기) 중 F 에 없는 것은 없어야 함 → 확인만
const PAT = { '강력한 낚아채기': 'pw', '섬세한 낚아채기': 'pr' };
const KEY = { hook: 'h', double_hook: 'd', triple_hook: 't', let_go: 'l' };
function rule(r, spectral) {
  const k = KEY[r.actionKey]; if (!k) throw new Error('모르는 actionKey ' + r.actionKey);
  const tg = r.target || {}, o = { b: r.bait ? r.bait.id : undefined, m: r.bait && r.bait.isMooch ? 1 : undefined, t: TUG[r.tug], a: num(r.after), z: num(r.before), k };
  if (!spectral && r.withPatience) o.p = PAT[r.withPatience] || (() => { throw new Error('모르는 인내 동작 ' + r.withPatience); })();
  if (tg.id) { o.f = tg.id; if (!F[tg.id]) throw new Error('대상 물고기 없음 ' + tg.id); }
  else o.x = k === 'l' ? (spectral ? '대상이 아닌 입질 (대물 낚시 중)' : '그 외 입질') : '그 외 입질 (다 낚아요)';
  if (tg.points != null && tg.id && +tg.points !== F[tg.id].pt) o.pt = +tg.points;
  if (tg.doubleHookYield != null && tg.id) { const y = [+tg.doubleHookYield, +tg.tripleHookYield]; if (String(y) !== String(F[tg.id].y)) o.y = y; }
  if (spectral && r.actionSource === 'table_default') o.e = 1;
  if (spectral && r.combo) o.c = 1;
  if (!spectral && r.source === 'guide_text_timing') o.n = '선상 과제용';
  if (o.b && !B[o.b] && !F[o.b]) throw new Error('미끼 없음 ' + o.b);
  return clean(o);
}
const SP = {};
for (const p of D.scorePlan) {
  if (p.covered === false) continue;
  SP[p.stop + ':' + TOD[p.tod]] = { n: p.normal.map(r => rule(r, false)), s: p.spectral.map(r => rule(r, true)) };
}

const A = D.achievements.filter(a => a.kind === 'voyage_bonus').map(a => ({ id: a.id, ko: a.ko, tt: a.target_type, tk: a.target_type_ko, ln: a.line === 'ruby' ? 'r' : 'i', req: a.bonus_requirement_ko, pc: a.personal_count ? 1 : 0, f: [...new Set(a.target_fish.map(f => f.id))] }));

const out = { v: 1, built: BUILT, P, R, S, F, B, SP, A };
// 손 고침 (tools/ocean-patch.json): 조사 자료에 없는 고득점 계획표 · 수확량 · 입질 바로잡음. 다시 만들어도 지워지지 않게 마지막에 덮어씀
if (PATCH !== 'none' && fs.existsSync(PATCH)) {
  const list = JSON.parse(fs.readFileSync(PATCH, 'utf8')).patches || [];
  for (const { path: pp, value, del } of list) {
    let o = out; for (const k of pp.slice(0, -1)) { if (o[k] == null) o[k] = {}; o = o[k]; }
    const last = pp[pp.length - 1]; if (del) delete o[last]; else o[last] = value;
  }
  console.log(`손 고침 ${list.length}곳 반영 (${path.basename(PATCH)})`);
}
const txt = JSON.stringify(out);
if (/_en"|"en":/.test(txt)) throw new Error('영어 칸이 남았어요');
fs.writeFileSync(OUT, txt + '\n');
const zl = require('zlib').gzipSync(txt).length;
console.log(`${OUT}: ${txt.length.toLocaleString()} B · gzip ${zl.toLocaleString()} B · 물고기 ${Object.keys(F).length} · 규칙표 ${Object.keys(SP).length} · 업적 ${A.length}`);
