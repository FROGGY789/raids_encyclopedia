// 계정 서버 로컬 시험: node --no-warnings worker/test/worker.test.mjs
// 가입 → 대기 → 주인 수락 → 로그인 → me → 공대 · 공대 열쇠 → 사람별 권한 → 정지 → 비밀번호 초기화 → 시도 제한 → 예전 역할 옮기기
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { webcrypto as wc } from 'node:crypto';
import worker, { PERMS, LEAVES, squadKey } from '../src/index.js';
import { makeD1 } from './d1-shim.mjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const env = { DB: makeD1(path.join(dir, '..', 'schema.sql')), SESSION_SECRET: 'test-secret-0123456789abcdef', OWNER_SETUP_CODE: 'owner-code-test', SQUAD_KEY: 'dGVzdC1zcXVhZC1rZXktMzJieXRlcy0wMTIzNDU2Nzg=', SQUAD_SEED: 'test-squad-seed-0123456789abcdef' };
const ORIGIN = 'https://froggy789.github.io';
let ip = 1;
async function call(method, p, data, token, extra) {
  const h = { Origin: ORIGIN, 'CF-Connecting-IP': extra && extra.ip || '10.0.0.' + (ip++ % 200), ...(data ? { 'Content-Type': 'application/json' } : {}) };
  if (token) h.Authorization = 'Bearer ' + token;
  if (extra && extra.origin !== undefined) { if (extra.origin) h.Origin = extra.origin; else delete h.Origin; }
  const r = await worker.fetch(new Request('https://w.test' + p, { method, headers: h, body: data ? JSON.stringify(data) : undefined }), env);
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {}
  return { s: r.status, j, h: r.headers };
}
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log('  ✓', m); };

// CORS
{ const r = await call('OPTIONS', '/api/me', null, null);
  ok(r.s === 204 && r.h.get('Access-Control-Allow-Origin') === ORIGIN, 'CORS: 사이트 주소 허용');
  const b = await call('GET', '/api/me', null, null, { origin: 'https://evil.example' });
  ok(b.s === 403 && !b.h.get('Access-Control-Allow-Origin'), 'CORS: 다른 주소 거절');
  const l = await call('OPTIONS', '/api/me', null, null, { origin: 'http://localhost:8799' });
  ok(l.h.get('Access-Control-Allow-Origin') === 'http://localhost:8799', 'CORS: localhost 허용'); }

// 첫 운영자
{ const bad = await call('POST', '/api/signup', { nick: '주인장', server: '모그리', password: 'ownerpass1', setup_code: 'nope' });
  ok(bad.s === 400 && bad.j.error === 'code', '틀린 운영자 코드는 거절'); }
const own = await call('POST', '/api/signup', { nick: '주인장', server: '모그리', password: 'ownerpass1', setup_code: 'owner-code-test' });
ok(own.s === 200 && own.j.status === 'active' && own.j.user.owner && own.j.user.role === 'guard', '운영자 코드 가입 → 바로 주인');
const OT = own.j.token;

// 일반 가입 → 대기
const su = await call('POST', '/api/signup', { nick: '가짜공대원', server: '모그리', password: 'memberpass', memo: '공대 지인' });
ok(su.s === 200 && su.j.status === 'pending', '가입 신청 → 대기');
{ const dup = await call('POST', '/api/signup', { nick: '가짜공대원', server: '모그리', password: 'memberpass' });
  ok(dup.s === 409, '같은 닉네임@서버 중복 거절');
  const short = await call('POST', '/api/signup', { nick: '짧은비번', server: '모그리', password: '123' });
  ok(short.s === 400, '짧은 비밀번호 거절');
  const sv = await call('POST', '/api/signup', { nick: '서버없음', server: '없는서버', password: '12345678' });
  ok(sv.s === 400, '없는 서버 거절'); }
{ const me = await call('GET', '/api/me', null, su.j.token);
  ok(me.s === 200 && me.j.status === 'pending' && !me.j.perms && !me.j.squad_keys && !me.j.legacy_key, '대기 중 me → 권한·열쇠 없음');
  const pr = await call('GET', '/api/prefs', null, su.j.token);
  ok(pr.s === 403, '대기 중엔 다른 기능 거절');
  const ad = await call('GET', '/api/admin/pending', null, su.j.token);
  ok(ad.s === 403, '대기 중 관리 화면 거절'); }

// 주인 수락
const pend = await call('GET', '/api/admin/pending', null, OT);
ok(pend.s === 200 && pend.j.users.length === 1 && pend.j.users[0].memo === '공대 지인', '가입 대기 목록');
const uid = pend.j.users[0].id;
// 공대 목록 (주인 브라우저가 맞춰 둠) → 공대마다 열쇠
{ const no = await call('PUT', '/api/admin/groups', { groups: [{ id: 'gA', name: 'A' }] }, su.j.token); ok(no.s === 403, '대기 중엔 공대 목록 못 바꿈');
  const g = await call('PUT', '/api/admin/groups', { groups: [{ id: 'gA', name: '목요 A공대' }, { id: 'gB', name: 'B공대' }, { id: 'bad id!', name: 'x' }, { id: 'gA', name: '중복' }] }, OT);
  ok(g.s === 200 && g.j.groups.length === 2 && g.j.groups[0].name === '목요 A공대', '공대 목록 저장 (이상한 id · 중복은 버림)');
  ok(Object.keys(g.j.squad_keys).join() === 'gA,gB' && g.j.squad_keys.gA !== g.j.squad_keys.gB, '주인: 공대마다 다른 열쇠');
  // 열쇠 = HMAC-SHA256(SQUAD_SEED, 'jamkeon-squad-v1:' + id) · 32바이트
  const k = await wc.subtle.importKey('raw', new TextEncoder().encode(env.SQUAD_SEED), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const want = Buffer.from(await wc.subtle.sign('HMAC', k, new TextEncoder().encode('jamkeon-squad-v1:gA'))).toString('base64');
  ok(g.j.squad_keys.gA === want && Buffer.from(want, 'base64').length === 32, '공대 열쇠 = HMAC(SQUAD_SEED, 공대 id) · AES-256 크기');
  ok(await squadKey(env, 'gA') === want && await squadKey(Object.assign({}, env, { SQUAD_SEED: '' }), 'gA') === null, 'SQUAD_SEED 가 없으면 공대 열쇠를 안 만듦');
  ok(want !== env.SQUAD_KEY && await squadKey(Object.assign({}, env, { SQUAD_SEED: 'another-seed-0123456789' }), 'gA') !== want, '예전 공용 열쇠로는 공대 열쇠를 못 만듦 (다른 비밀값)'); }
{ const m = await call('GET', '/api/me', null, OT);
  ok(Object.keys(m.j.squad_keys).length === 2 && m.j.legacy_key === env.SQUAD_KEY && m.j.groups.length === 2 && m.j.seed_ok === true, '주인 me: 모든 공대 열쇠 + 예전 열쇠(옮기기용)'); }
{ const a = await call('POST', '/api/admin/approve', { id: uid, squads: { gA: 'member', gZ: 'lead', gB: 'boss' } }, OT);
  ok(a.s === 200 && JSON.stringify(a.j.squads) === '{"gA":"member"}', '수락하면서 공대 고르기 (없는 공대 · 이상한 역할은 버림)'); }

// 로그인
{ const w = await call('POST', '/api/login', { nick: '가짜공대원', server: '모그리', password: 'wrongpass' });
  ok(w.s === 401, '틀린 비밀번호 거절');
  const w2 = await call('POST', '/api/login', { nick: '가짜공대원', server: '초코보', password: 'memberpass' });
  ok(w2.s === 401, '다른 서버 이름은 다른 사람'); }
const li = await call('POST', '/api/login', { nick: '가짜공대원', server: '모그리', password: 'memberpass' });
ok(li.s === 200 && li.j.status === 'active', '로그인');
let MT = li.j.token;
{ const me = await call('GET', '/api/me', null, MT);
  ok(me.j.status === 'active' && me.j.user.role === 'guard' && me.j.squads.gA === 'member', 'me: 수호자 + A공대 공대원');
  ok(LEAVES.every(k => ['h', 'v', 'w'].includes(me.j.perms[k])), 'me: 모든 탭 권한이 h/v/w');
  ok(me.j.perms['review.squad'] === 'v' && me.j.perms['review.board'] === 'v' && me.j.perms['review.share'] === 'h' && me.j.perms['review.logs'] === 'h', 'me: 공대원 기본값 (공격대 보기 · 전략게시판 보기 · 공유 링크 숨김)');
  ok(!('squad.edit' in me.j.perms), '공격대에 전투 담기는 권한 표에 없음 (주인만)');
  ok(Object.keys(me.j.squad_keys).join() === 'gA' && !me.j.legacy_key && !me.j.squad_key, 'me: 내 공대(A) 열쇠만 · 예전 공용 열쇠 없음');
  ok(me.j.groups.length === 1 && me.j.groups[0].id === 'gA', 'me: 공대 목록도 내 공대만');
  ok(me.j.scopes.sqm.score === 'mine' && me.j.scopes.sql.score === 'all' && me.j.scopes.sqm.tutor === 'mine', 'me: 기록 범위 (공대원 내 점수만 · 공대장 전부)'); }
{ const bad = await call('GET', '/api/me', null, MT.slice(0, -2) + 'xx'); ok(bad.s === 401, '서명이 틀린 토큰 거절'); }
{ const na = await call('GET', '/api/admin/users', null, MT); ok(na.s === 403, '공대원은 관리 화면 거절'); }

// 사람별 권한
{ const r = await call('PUT', '/api/admin/overrides', { id: uid, overrides: { 'review.board': 'w', 'fight.prog': 'h', 'review.dash': 'v', 'bogus.key': 'w' } }, OT);
  ok(r.s === 200 && r.j.overrides['review.board'] === 'w' && r.j.overrides['fight.prog'] === 'h' && !('review.dash' in r.j.overrides) && !('bogus.key' in r.j.overrides), '사람별: 기본값과 같은 칸·모르는 칸은 버림');
  const me = await call('GET', '/api/me', null, MT);
  ok(me.j.perms['review.board'] === 'w' && me.j.perms['fight.prog'] === 'h', '사람별 권한이 me 에 반영');
  const us = await call('GET', '/api/admin/users', null, OT);
  ok(us.j.users.find(u => u.id === uid).overrides === 2, '사람 목록에 개별 2');
  // 공격대를 숨기면 열쇠도 안 줌
  await call('PUT', '/api/admin/overrides', { id: uid, overrides: { 'review.squad': 'h' } }, OT);
  const me2 = await call('GET', '/api/me', null, MT);
  ok(me2.j.squad === false && !Object.keys(me2.j.squad_keys).length, '공격대 숨김 → 열쇠 안 줌');
  await call('PUT', '/api/admin/overrides', { id: uid, overrides: {} }, OT); }

// 공대 소속 바꾸기 · 공대장 · 여러 공대
{ const no = await call('POST', '/api/admin/squads', { id: uid, squads: { gB: 'lead' } }, MT); ok(no.s === 403, '공대원은 공대 소속을 못 바꿈');
  const r = await call('POST', '/api/admin/squads', { id: uid, squads: { gA: 'member', gB: 'lead' } }, OT);
  ok(r.s === 200 && r.j.squads.gB === 'lead', '사람별: A 공대원 · B 공대장');
  const me = await call('GET', '/api/me', null, MT);
  ok(Object.keys(me.j.squad_keys).sort().join() === 'gA,gB' && me.j.perms['review.board'] === 'w', '공대장인 공대가 있으면 전략게시판 쓰기 · 두 공대 열쇠');
  await call('POST', '/api/admin/squads', { id: uid, squads: {} }, OT);
  const g = await call('GET', '/api/me', null, MT);
  ok(!Object.keys(g.j.squad_keys).length && g.j.perms['review.squad'] === 'h' && g.j.perms['review.dash'] === 'h' && g.j.perms['market.craft'] === 'v' && g.j.perms['notes.view'] === 'v', '소속 없음(수호자): 회초리 전부 숨김 · 공략 · 장터 전부');
  await call('POST', '/api/admin/squads', { id: uid, squads: { gA: 'member' } }, OT);
  ok((await call('POST', '/api/admin/squads', { id: own.j.user.id, squads: { gA: 'member' } }, OT)).s === 400, '주인에게는 공대 소속을 안 둠'); }
// 공대장 · 다른 공대 공대원 열쇠는 서로 다름
{ const b = await call('POST', '/api/signup', { nick: '비공대원', server: '모그리', password: '12345678' });
  await call('POST', '/api/admin/approve', { id: b.j.user.id, squads: { gB: 'member' } }, OT);
  const bt = (await call('POST', '/api/login', { nick: '비공대원', server: '모그리', password: '12345678' })).j.token;
  const bm = await call('GET', '/api/me', null, bt), am = await call('GET', '/api/me', null, MT);
  ok(Object.keys(bm.j.squad_keys).join() === 'gB' && !('gA' in bm.j.squad_keys) && am.j.squad_keys.gA && !('gB' in am.j.squad_keys), 'B공대원은 A 열쇠 없음 · A공대원은 B 열쇠 없음');
  const ownM = await call('GET', '/api/me', null, OT);
  ok(ownM.j.squad_keys.gB === bm.j.squad_keys.gB && ownM.j.squad_keys.gA === am.j.squad_keys.gA, '같은 공대면 주인과 같은 열쇠');
  const ns = await worker.fetch(new Request('https://w.test/api/me', { headers: { Origin: ORIGIN, Authorization: 'Bearer ' + bt } }), Object.assign({}, env, { SQUAD_SEED: '' }));
  const nj = await ns.json(); ok(!Object.keys(nj.squad_keys).length && nj.seed_ok === false, 'SQUAD_SEED 가 없으면 아무에게도 공대 열쇠 없음'); }

// 수호자(공대에 한 번도 안 넣은 사람): 열쇠 · 공대 목록 · 예전 열쇠 전부 없음 + 회초리 숨김
{ const s = await call('POST', '/api/signup', { nick: '그냥수호자', server: '모그리', password: '12345678' });
  await call('POST', '/api/admin/approve', { id: s.j.user.id }, OT);
  const m = await call('GET', '/api/me', null, s.j.token);
  ok(m.j.status === 'active' && !Object.keys(m.j.squad_keys).length && !Object.keys(m.j.squads).length && !m.j.groups.length && !m.j.legacy_key && !m.j.squad_key && m.j.squad === false, '수호자 me: 공대 열쇠 · 공대 목록 · 예전 열쇠 없음');
  ok(Object.keys(m.j.perms).filter(k => k.startsWith('review.') || k.startsWith('fight.')).every(k => m.j.perms[k] === 'h') && m.j.perms['notes.view'] === 'v' && m.j.perms['market.price'] === 'v', '수호자 me: 회초리(공격대 · 대시보드 · 전략게시판 · 내 기록) 전부 숨김 · 공략 · 장터는 보기');
  ok(JSON.stringify(m.j).indexOf(env.SQUAD_SEED) < 0 && JSON.stringify(m.j).indexOf(env.SQUAD_KEY) < 0, '수호자 me: 응답 어디에도 씨앗 · 예전 열쇠 글자가 없음');
  // 사람별로 공격대를 「보기」로 열어 줘도 속한 공대가 없으면 열쇠는 없음
  await call('PUT', '/api/admin/overrides', { id: s.j.user.id, overrides: { 'review.squad': 'v' } }, OT);
  const m2 = await call('GET', '/api/me', null, s.j.token);
  ok(m2.j.squad === true && !Object.keys(m2.j.squad_keys).length && !m2.j.legacy_key, '공격대 탭만 열어 준 수호자: 그래도 열쇠 없음 (소속 공대가 없어서)');
  ok((await call('PUT', '/api/admin/groups', { groups: [{ id: 'gA', name: 'x' }] }, s.j.token)).s === 403, '수호자는 공대 목록(열쇠 받기) 거절'); }
// 주인 응답에도 씨앗 자체는 없음 · 공대 열쇠는 공대 목록에 있는 것만
{ const m = await call('GET', '/api/me', null, OT);
  ok(JSON.stringify(m.j).indexOf(env.SQUAD_SEED) < 0 && Object.keys(m.j.squad_keys).sort().join() === 'gA,gB', '주인 me: 씨앗은 안 내려감 · 열쇠는 공대 목록만큼'); }

// 공대 안 이름 (계정 ↔ 전투 기록 속 캐릭터 이름) — 관리 권한만 바꿈 · me 로 내려감
{ const m0 = await call('GET', '/api/me', null, MT); ok(m0.j.user.raid_name === '', '공대 안 이름: 처음엔 비어 있음 (닉네임으로 판정)');
  ok((await call('POST', '/api/admin/raid-name', { id: uid, name: '남의이름' }, MT)).s === 403, '공대 안 이름: 본인(공대원)은 못 바꿈');
  const r = await call('POST', '/api/admin/raid-name', { id: uid, name: "  가짜  캐릭터'  " }, OT);
  ok(r.s === 200 && r.j.raid_name === "가짜 캐릭터'", "공대 안 이름 저장 (앞뒤 · 겹친 빈칸 정리 · 게임 이름의 ' 허용)");
  const m1 = await call('GET', '/api/me', null, MT); ok(m1.j.user.raid_name === "가짜 캐릭터'" && m1.j.user.nick === '가짜공대원', 'me 에 공대 안 이름 (닉네임은 그대로)');
  const us = await call('GET', '/api/admin/users', null, OT), one = await call('GET', '/api/admin/user?id=' + uid, null, OT);
  ok(us.j.users.find(u => u.id === uid).raid_name === "가짜 캐릭터'" && one.j.user.raid_name === "가짜 캐릭터'", '관리 › 사람별 목록 · 한 사람에도 보임');
  ok((await call('POST', '/api/admin/raid-name', { id: uid, name: 'x'.repeat(31) }, OT)).s === 400 && (await call('POST', '/api/admin/raid-name', { id: uid, name: '<b>이름' }, OT)).s === 400, '공대 안 이름: 너무 길거나 이상한 글자는 거절');
  ok((await call('GET', '/api/me', null, MT)).j.user.raid_name === "가짜 캐릭터'", '거절된 값은 저장 안 됨');
  ok((await call('POST', '/api/admin/raid-name', { id: 999999, name: '없는사람' }, OT)).s === 404, '공대 안 이름: 없는 사람은 404');
  const c = await call('POST', '/api/admin/raid-name', { id: uid, name: '' }, OT);
  ok(c.s === 200 && c.j.raid_name === '' && (await call('GET', '/api/me', null, MT)).j.user.raid_name === '', '공대 안 이름 비우기 → 다시 닉네임으로 판정');
  ok((await call('POST', '/api/admin/raid-name', { id: own.j.user.id, name: '주인캐릭터' }, OT)).s === 200 && (await call('GET', '/api/me', null, OT)).j.user.raid_name === '주인캐릭터', '주인 계정에도 둘 수 있음'); }
// 예전 D1 (raid_name 칸 없음)에 새 서버 코드: 나머지는 그대로 돌고, 이름 저장만 안내와 함께 실패 → migrate-3 SQL 뒤엔 됨
{ const e3 = Object.assign({}, env, { DB: makeD1(path.join(dir, '..', 'schema.sql'), sql => sql.replace(/^\s*raid_name .*$/m, '')) });
  const c3 = async (method, p, data, token) => { const r = await worker.fetch(new Request('https://w.test' + p, { method, headers: { Origin: ORIGIN, 'CF-Connecting-IP': '10.3.0.' + (ip++ % 200), ...(data ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: data ? JSON.stringify(data) : undefined }), e3); return { s: r.status, j: await r.json() }; };
  const o = await c3('POST', '/api/signup', { nick: '옛표주인', server: '모그리', password: 'ownerpass1', setup_code: 'owner-code-test' });
  const m = await c3('GET', '/api/me', null, o.j.token);
  ok(o.s === 200 && m.s === 200 && m.j.user.raid_name === '', '칸이 없는 예전 표: 가입 · me 는 그대로 (공대 안 이름은 빈 값)');
  const f = await c3('POST', '/api/admin/raid-name', { id: o.j.user.id, name: '이름' }, o.j.token);
  ok(f.s === 500 && f.j.error === 'no_column', '칸이 없는 예전 표: 이름 저장은 안내와 함께 실패');
  e3.DB._db.exec(readFileSync(path.join(dir, '..', 'migrate-3-raid-name.sql'), 'utf8'));
  const g = await c3('POST', '/api/admin/raid-name', { id: o.j.user.id, name: '이름' }, o.j.token);
  ok(g.s === 200 && (await c3('GET', '/api/me', null, o.j.token)).j.user.raid_name === '이름', 'migrate-3 SQL 뒤엔 저장됨'); }

// 역할 기본값
{ const g = await call('GET', '/api/admin/roles', null, OT);
  ok(g.s === 200 && g.j.perms.length === PERMS.length && g.j.roles.join() === 'guard,sqm,sql,fcm' && g.j.matrix.guard['notes.view'] === 'v' && g.j.matrix.guard['review.squad'] === 'h' && g.j.groups.length === 2, '권한 표 읽기 (수호자 · 공대원 · 공대장 · 공대 목록)');
  ok(['guard', 'sqm', 'sql'].every(r => g.j.matrix[r]['etc.macro'] === 'v') && !LEAVES.includes('book.macro') && !LEAVES.includes('gear.macro') && PERMS.some(p => p.k === 'etc.macro' && p.p === 'etc'), '권한 표: 매크로 칸은 기타 묶음에');
  ok(['guard', 'sqm', 'sql'].every(r => g.j.matrix[r]['find.use'] === 'v') && PERMS.some(p => p.k === 'find' && p.g) && LEAVES.some(p => (p.k || p) === 'find.use'), '권한 표: 통합검색은 누구나 볼 수 있게 시작');
  g.j.matrix.sqm['review.dash'] = 'h';
  const p = await call('PUT', '/api/admin/roles', { matrix: g.j.matrix, scopes: { sqm: { tutor: 'all' }, guard: { score: 'all' } } }, OT);
  ok(p.j.matrix.sqm['review.dash'] === 'h' && p.j.scopes.sqm.tutor === 'all' && p.j.scopes.sqm.score === 'mine' && !p.j.scopes.guard, '권한 표 · 기록 범위 저장 (수호자 기록 범위는 없음)');
  const me = await call('GET', '/api/me', null, MT); ok(me.j.perms['review.dash'] === 'h', '역할 기본값 바꾸면 그 역할 전원에 반영'); }

// 장터 레벨
{ const p = await call('PUT', '/api/prefs', { levels: { 목수: 90, 어부: 50, 이상한직업: 3, 요리사: 999 }, asked: true }, MT);
  ok(p.j.prefs.levels.목수 === 90 && p.j.prefs.levels.어부 === 50 && !('이상한직업' in p.j.prefs.levels) && !('요리사' in p.j.prefs.levels) && p.j.prefs.asked, '직업 레벨 저장 (이상한 값 버림)');
  const me = await call('GET', '/api/me', null, MT); ok(me.j.prefs.levels.목수 === 90, 'me 에 직업 레벨'); }

// 비밀번호 초기화 → 옛 토큰 무효 → 임시 비밀번호로 로그인 → 바꾸기
{ const r = await call('POST', '/api/admin/reset-password', { id: uid }, OT);
  ok(r.s === 200 && /^[a-z0-9]{10}$/.test(r.j.temp), '비밀번호 초기화 → 임시 비밀번호 한 번');
  ok((await call('GET', '/api/me', null, MT)).s === 401, '초기화 뒤 옛 로그인 무효');
  const l = await call('POST', '/api/login', { nick: '가짜공대원', server: '모그리', password: r.j.temp });
  ok(l.s === 200 && l.j.user.must_change, '임시 비밀번호로 로그인 (바꾸기 요청)');
  const c = await call('POST', '/api/password', { old: r.j.temp, password: 'newmemberpw' }, l.j.token);
  ok(c.s === 200 && c.j.token, '비밀번호 바꾸기');
  MT = c.j.token; ok((await call('GET', '/api/me', null, MT)).j.user.must_change === false, '바꾼 뒤 요청 사라짐'); }

// 정지
{ ok((await call('POST', '/api/admin/suspend', { id: own.j.user.id }, OT)).s === 400, '내 계정은 정지 못 함');
  ok((await call('POST', '/api/admin/suspend', { id: uid, suspended: true }, OT)).j.status === 'suspended', '계정 정지');
  ok((await call('GET', '/api/me', null, MT)).s === 401, '정지 → 옛 로그인 거절');
  const l = await call('POST', '/api/login', { nick: '가짜공대원', server: '모그리', password: 'newmemberpw' });
  ok(l.s === 403 && l.j.error === 'suspended', '정지된 계정 로그인 거절');
  ok((await call('POST', '/api/admin/suspend', { id: uid, suspended: false }, OT)).j.status === 'active', '정지 풀기'); }

// 거절 → 같은 이름으로 다시 신청 가능
{ const s = await call('POST', '/api/signup', { nick: '딸기라떼', server: '초코보', password: '12345678' });
  ok((await call('POST', '/api/admin/reject', { id: s.j.user.id }, OT)).s === 200, '가입 거절');
  ok((await call('GET', '/api/me', null, s.j.token)).s === 401, '거절된 사람 토큰 무효');
  ok((await call('POST', '/api/signup', { nick: '딸기라떼', server: '초코보', password: '12345678' })).s === 200, '거절 뒤 다시 신청 가능'); }

// 계정 완전 삭제
{ const s = await call('POST', '/api/signup', { nick: '냠냠치킨', server: '초코보', password: '12345678' });
  await call('POST', '/api/admin/approve', { id: s.j.user.id }, OT);
  ok((await call('POST', '/api/admin/delete', { id: own.j.user.id, confirm: own.j.user.nick }, OT)).s >= 400, '주인 · 내 계정은 못 지움');
  ok((await call('POST', '/api/admin/delete', { id: s.j.user.id, confirm: '틀린이름' }, OT)).s === 400, '확인 닉네임 틀리면 안 지움');
  ok((await call('POST', '/api/admin/delete', { id: s.j.user.id, confirm: '냠냠치킨' }, OT)).s === 200, '계정 완전 삭제');
  ok((await call('GET', '/api/me', null, s.j.token)).s === 401, '지운 계정 토큰 무효');
  ok(!(await call('GET', '/api/admin/users', null, OT)).j.users.some(u => u.nick === '냠냠치킨'), '목록에서 사라짐');
  ok((await call('POST', '/api/signup', { nick: '냠냠치킨', server: '초코보', password: '12345678' })).s === 200, '지운 뒤 같은 닉네임으로 다시 신청 가능'); }

// 운영진(주인 아님)은 주인을 못 건드림
{ const s = await call('POST', '/api/signup', { nick: '운영둘', server: '모그리', password: '12345678' });
  await call('POST', '/api/admin/approve', { id: s.j.user.id }, OT);
  await call('PUT', '/api/admin/overrides', { id: s.j.user.id, overrides: { 'admin.users': 'w' } }, OT);
  const st = (await call('POST', '/api/login', { nick: '운영둘', server: '모그리', password: '12345678' })).j.token;
  ok((await call('GET', '/api/admin/users', null, st)).s === 200, '사람별로 관리 권한을 준 운영진은 관리 가능');
  ok((await call('POST', '/api/admin/suspend', { id: own.j.user.id }, st)).s === 403, '주인 계정은 주인만');
  ok((await call('PUT', '/api/admin/groups', { groups: [] }, st)).s === 403, '공대 목록 · 열쇠는 주인만');
  const m = await call('GET', '/api/me', null, st); ok(!m.j.legacy_key && !Object.keys(m.j.squad_keys).length, '관리 권한이 있어도 공대 열쇠는 속한 공대만'); }

// 시도 제한
{ let last; for (let i = 0; i < 10; i++) last = await call('POST', '/api/login', { nick: '가짜공대원', server: '모그리', password: 'bad' + i }, null, { ip: '9.9.9.9' });
  ok(last.s === 429, '같은 닉네임 로그인 실패가 많으면 잠깐 막음');
  let s; for (let i = 0; i < 7; i++) s = await call('POST', '/api/signup', { nick: '도배' + i, server: '모그리', password: '12345678' }, null, { ip: '8.8.8.8' });
  ok(s.s === 429, '같은 IP 가입 신청이 많으면 막음'); }

// 비밀값이 없으면
{ const e2 = Object.assign({}, env, { SESSION_SECRET: '' });
  const r = await worker.fetch(new Request('https://w.test/api/login', { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json' }, body: JSON.stringify({ nick: '주인장', server: '모그리', password: 'ownerpass1' }) }), e2);
  ok(r.status === 500 && (await r.json()).error === 'not_configured', 'SESSION_SECRET 없으면 로그인 안 됨'); }

// 부대 (장터 함께 팔기)
{ const lg = await call('POST', '/api/login', { nick: '가짜공대원', server: '모그리', password: 'newpass12' }); const MT = lg.j && lg.j.token;
  const none = await call('GET', '/api/fc', null, MT || OT);
  ok(none.s === 200 && none.j.fc === null, '부대 없으면 fc 없음');
  const r1 = await call('PUT', '/api/fc/me', { sell: [7, 7, 0], items: [5, 5, -1, 'x', 123], ret: [{ n: '로즈마리', w: '모그리' }, { n: '로즈마리', w: '모그리' }, { n: 'x', w: '모그리' }, { n: '바질', w: '없는서버' }, { n: '<b>', w: '초코보' }] }, OT);
  ok(r1.s === 200 && r1.j.ret.length === 1 && r1.j.ret[0].n === '로즈마리' && r1.j.items.join() === '5,123' && r1.j.sell.join() === '7', '집사 · 목록 등록: 중복 · 짧은 이름 · 없는 서버 · 태그 · 이상한 번호 거름');
  const adm = await call('PUT', '/api/admin/fcs', { fcs: [{ id: 'fc1', name: '모그모그 상단', members: [1, uid, 1] }, { id: 'fc2', name: '다른 부대', members: [uid] }] }, OT);
  ok(adm.s === 200 && adm.j.fcs[0].members.length === 2 && adm.j.fcs[1].members.length === 0, '부대 저장: 한 사람은 한 부대만');
  const mine = await call('GET', '/api/fc', null, OT);
  ok(mine.s === 200 && mine.j.fc.name === '모그모그 상단' && mine.j.fc.members.some(m => m.me && m.ret[0].n === '로즈마리'), '내 부대 · 부대원 집사 보기');
  if (MT) { const no = await call('PUT', '/api/admin/fcs', { fcs: [] }, MT); ok(no.s === 403, '관리 권한 없으면 부대 못 바꿈'); }
  // 실시간 서버가 물어보는 곳
  { const l = await call('GET', '/api/live', null, OT); ok(l.s === 200 && l.j.u.nick === '주인장' && l.j.u.owner === 1 && l.j.make === 'w' && l.j.alb === 'w' && l.j.fc.name === '모그모그 상단' && l.j.fc.m.length === 2 && !JSON.stringify(l.j).includes('server'), '실시간: 나 · 우리 부대 · 부대원 별명만');
    ok((await call('GET', '/api/live')).s === 401, '실시간: 로그인 필요'); if (MT) { const m = await call('GET', '/api/live', null, MT); ok(m.s === 200 && m.j.u.owner === 0 && m.j.alb === 'h' && ['v', 'w'].includes(m.j.make), '실시간: 앨범은 숨김이 기본'); } }
  // 부대 잠수함 4척 (같은 부대끼리 한 벌)
  const FL = { subs: [{ n: '첫째\u0007<b>', rk: 85, pt: [1, 2, 3, 4] }, { n: '', rk: 1, pt: [5, 6, 7, 8] }], sel: 1 };
  const e0 = await call('GET', '/api/fcsub', null, OT);
  ok(e0.s === 200 && e0.j.fc.name === '모그모그 상단' && e0.j.d === null, '부대 잠수함: 아직 없으면 d 없음');
  const p1 = await call('PUT', '/api/fcsub', { d: FL }, OT);
  ok(p1.s === 200 && p1.j.d.subs[0].n === '첫째b' && p1.j.by === '주인장' && p1.j.d.sel === 1, '부대 잠수함 저장: 제어 문자 · 꺾쇠 거름 · 마지막 수정한 사람');
  const g1 = await call('GET', '/api/fcsub', null, OT);
  ok(g1.j.d.subs.length === 2 && g1.j.d.subs[1].rk === 1, '부대 잠수함 읽기');
  for (const [d, m] of [[{ subs: FL.subs, sel: 4 }, '고른 칸 4'], [{ subs: [FL.subs[0], FL.subs[0], FL.subs[0], FL.subs[0], FL.subs[0]], sel: 0 }, '5척'], [{ subs: [{ n: 'a', rk: 1000, pt: [1, 2, 3, 4] }], sel: 0 }, '랭크 1000'], [{ subs: [{ n: 'a', rk: 1, pt: [1, 2, 3] }], sel: 0 }, '부품 3칸'], [{ subs: [{ n: 'a', rk: 1, pt: [1, 2, 3, 4], x: 1 }], sel: 0 }, '모르는 칸'], [{ subs: FL.subs, sel: 0, z: 1 }, '모르는 칸(위)'], [{ subs: [{ n: 'a'.repeat(41), rk: 1, pt: [1, 2, 3, 4] }], sel: 0 }, '긴 이름']]) {
    const r = await call('PUT', '/api/fcsub', { d }, OT); ok(r.s === 400, '부대 잠수함 거절: ' + m); }
  ok((await call('PUT', '/api/fcsub', { d: FL, x: 1 }, OT)).s === 400, '부대 잠수함 거절: 몸통에 모르는 칸');
  if (MT) { const none2 = await call('GET', '/api/fcsub', null, MT); ok(none2.s === 200 ? none2.j.fc === null : none2.s === 403, '부대 밖 · 권한 없음이면 부대 잠수함 없음'); }
  { const sb = await call('PUT', '/api/sub', { d: { v: 2, rk: 1, xp: 0, cy: 24, dep: 0, goal: 'lv', off: [], f: FL } }, OT);
    ok(sb.s === 200, '내 계정 잠수함: 4척(f)도 저장');
    const sb2 = await call('GET', '/api/sub', null, OT); ok(sb2.j.d.f.subs[0].n === '첫째b', '내 계정 잠수함: 4척 읽기 (거른 이름)');
    ok((await call('PUT', '/api/sub', { d: { v: 2, rk: 1, xp: 0, cy: 24, dep: 0, goal: 'lv', off: [], f: { subs: [], sel: 0 } } }, OT)).s === 400, '내 계정 잠수함: 이상한 4척 거절'); }
  await call('PUT', '/api/admin/fcs', { fcs: [] }, OT); }

// 연말 앨범
{ const g0 = await call('GET', '/api/album?y=2026', null, OT); ok(g0.s === 200 && g0.j.ev.length === 0 && g0.j.sv === null && g0.j.can.edit === 1, '앨범: 처음엔 비어 있음');
  const PH = 'UklGR' + 'A'.repeat(200);
  const ph = await call('POST', '/api/album/photo', { d: PH }, OT); ok(ph.s === 200 && /^[0-9a-f]{20}$/.test(ph.j.id), '앨범: 사진 올리기');
  ok((await call('GET', '/api/album/photo?id=' + ph.j.id, null, OT)).j.d === PH, '앨범: 사진 읽기');
  for (const [d, m] of [['aGVsbG8=', '다른 파일'], ['UklGR<script>', '이상한 글자'], [5, '숫자']]) ok((await call('POST', '/api/album/photo', { d }, OT)).s === 400, '앨범 사진 거절: ' + m);
  const e1 = await call('POST', '/api/album/ev', { e: { d: '2026-03-09', t: '3호 <b>진수', x: '한 줄', k: '잠수함', n: '2 → 3척', p: [ph.j.id] } }, OT);
  ok(e1.s === 200 && e1.j.y === 2026 && e1.j.e.t === '3호  b 진수' && e1.j.e.by === '주인장', '앨범: 행사 적기 · 꺾쇠 거름');
  { const w = async pt => (await call('POST', '/api/album/ev', { y: 2026, e: { ...e1.j.e, pt } }, OT)).j.e.pt[ph.j.id]; ok(await w({ [ph.j.id]: '2026-03-08 21:07', zz: '2026-01-01' }) === '2026-03-08 21:07' && await w({ [ph.j.id]: '2026-03-08' }) === '2026-03-08', '앨범: 사진 찍은 때 저장'); ok(await w({ [ph.j.id]: '<b>2026' }) === undefined && await w('x') === undefined, '앨범: 이상한 찍은 때는 버림'); }
  { const Z = (z, t = OT, id = e1.j.e.id) => call('POST', '/api/album/evz', { y: 2026, id, z }, t), a = await Z([520, 300]), b = await call('POST', '/api/album/ev', { y: 2026, e: { ...e1.j.e, x: '고침', z: [1, 1] } }, OT); ok(a.s === 200 && a.j.ev[0].z.join() === '520,300' && b.j.e.z.join() === '520,300', '앨범: 사진 크기 저장 · 글을 고쳐도 남음');
    for (const z of [[10, 300], [520, 9999], [520], '큼', [520.5, 300], undefined]) ok((await Z(z)).s === 400, '앨범: 이상한 크기는 막음 ' + JSON.stringify(z)); ok((await Z([520, 300], OT, 'f'.repeat(20))).s === 404 && (await Z([520, 300], null)).s === 401, '앨범: 없는 행사 · 로그인 안 함'); ok(!(await Z(null)).j.ev[0].z, '앨범: 원래 크기로'); }
  { const Q = ph.j.id, Z = f => call('POST', '/api/album/evz', { y: 2026, id: e1.j.e.id, f }, OT), g = [300, 200, 12.34, 80, 150], a = await Z({ [Q]: g, ['a'.repeat(20)]: g }); ok(a.s === 200 && JSON.stringify(a.j.ev[0].f) === JSON.stringify({ [Q]: [300, 200, 12.3, 80, 150] }), '앨범: 사진마다 크기 · 위치 (안 붙은 사진 것은 버림)');
    const b = await call('POST', '/api/album/ev', { y: 2026, e: { ...e1.j.e, x: '한 줄', f: { x: 1 } } }, OT); ok(b.j.e.f[Q].join() === '300,200,12.3,80,150', '앨범: 글을 고쳐도 사진 자리가 남음'); ok((await Z({ [Q]: [0, 0, 50, 0, 100] })).s === 200, '앨범: 위치만 바꾸기');
    for (const x of [[10, 200, 50, 50, 100], [300, 0, 50, 50, 100], [300, 200, 101, 50, 100], [300, 200, 50, 50, 900], [300, 200, 50], ['1', 200, 50, 50, 100], 5]) ok((await Z({ [Q]: x })).s === 400, '앨범: 이상한 자리는 막음 ' + JSON.stringify(x)); ok((await Z([1])).s === 400 && !(await Z(null)).j.ev[0].f, '앨범: 사진 처음대로'); }
  const e2 = await call('POST', '/api/album/ev', { e: { d: '2026-01-03', t: '새해' } }, OT); ok(e2.j.ev.map(x => x.d).join() === '2026-01-03,2026-03-09' && e2.j.e.k === '기타', '앨범: 날짜 순으로');
  for (const [e, m] of [[{ d: '2026-13-01', t: 'a' }, '없는 달'], [{ d: '2026-01-01', t: '' }, '제목 없음'], [{ d: '1999-01-01', t: 'a' }, '너무 옛날'], [{ d: '2026-01-01', t: 'a', p: ['x'] }, '이상한 사진'], [{ d: '2026-01-01', t: '연락 010-1234-5678' }, '전화번호']]) ok((await call('POST', '/api/album/ev', { e }, OT)).s === 400, '앨범 행사 거절: ' + m);
  const mv = await call('POST', '/api/album/ev', { y: 2026, e: { id: e2.j.e.id, d: '2025-01-03', t: '작년 새해' } }, OT); ok(mv.j.y === 2025 && (await call('GET', '/api/album?y=2026', null, OT)).j.ev.length === 1, '앨범: 해를 바꾸면 그 해로 옮김');
  ok((await call('GET', '/api/album?y=2026', null, OT)).j.years.join() === '2026,2025', '앨범: 연도 목록');
  const sv = await call('PUT', '/api/album', { y: 2026, k: 'sv', v: { n: 9, aw: [{ q: '웃긴 사람', r: [{ w: '귤', v: 5, c: ['하하'] }] }], lk: [{ q: '한마디', a: ['수고'] }] } }, OT); ok(sv.s === 200 && sv.j.v.aw[0].r[0].v === 5, '앨범: 앙케이트 저장');
  ok((await call('PUT', '/api/album', { y: 2026, k: 'rp', v: [{ to: '귤', m: ['전화 01012345678'] }] }, OT)).j.error === 'phone', '앨범: 전화번호 든 쪽지 거절');
  ok((await call('PUT', '/api/album', { y: 2026, k: 'rp', v: [{ to: '귤', m: ['고마워\n또 봐'] }] }, OT)).j.v[0].m[0] === '고마워\n또 봐', '앨범: 롤링페이퍼 저장');
  ok((await call('PUT', '/api/album', { y: 2026, k: 'xx', v: [] }, OT)).s === 400, '앨범: 모르는 칸 거절');
  { const m = await call('PUT', '/api/album', { y: 2026, k: 'mb', v: ['귤', ' 호빵 ', '귤', "솔방울'"] }, OT); ok(m.s === 200 && m.j.v.join() === "귤,호빵,솔방울'", '앨범: 멤버 명단 저장 (겹친 이름 뺌)');
    ok((await call('GET', '/api/album?y=2026', null, OT)).j.mb.length === 3 && (await call('GET', '/api/album?y=2027', null, OT)).j.mb.length === 3, '앨범: 다음 해는 같은 명단으로 시작');
    ok((await call('PUT', '/api/album', { y: 2026, k: 'mb', v: Array(31).fill('a') }, OT)).s === 400 && (await call('PUT', '/api/album', { y: 2026, k: 'mb', v: ['01012345678'] }, OT)).s === 400, '앨범: 이상한 명단 거절');
    const s = await call('POST', '/api/album/ev', { e: { d: '2026-02-02', t: '낮잠', s: 1, m: ['귤', '귤', '호빵'] } }, OT); ok(s.j.e.s === 1 && s.j.e.m.join() === '귤,호빵', '앨범: 소소한 일상 · 멤버 태그'); ok((await call('POST', '/api/album/ev', { e: { d: '2026-02-02', t: 'a', m: 'x' } }, OT)).s === 400, '앨범: 이상한 태그 거절'); await call('POST', '/api/album/evdel', { y: 2026, id: s.j.e.id }, OT); }
  ok((await call('GET', '/api/album?y=2026')).s === 401, '앨범: 로그인 안 하면 못 봄');
  { const c = await call('POST', '/api/signup', { nick: '앨범시험', server: '모그리', password: 'albumpass1' }), id = (await call('GET', '/api/admin/pending', null, OT)).j; const u = Object.values(id).find(Array.isArray).find(x => x.nick === '앨범시험'); await call('POST', '/api/admin/approve', { id: u.id, squads: { gA: 'lead' } }, OT);
    const T = (await call('POST', '/api/login', { nick: '앨범시험', server: '모그리', password: 'albumpass1' })).j.token, me = (await call('GET', '/api/me', null, T)).j;
    ok(Object.entries(me.perms).filter(([k]) => k.startsWith('album.')).every(([, v]) => v === 'h'), '앨범: 우연 부대원이 아니면 공대장에게도 전부 숨김');
    ok((await call('GET', '/api/album?y=2026', null, T)).s === 403 && (await call('POST', '/api/album/ev', { e: { d: '2026-01-01', t: 'a' } }, T)).s === 403 && (await call('GET', '/api/album/photo?id=' + ph.j.id, null, T)).s === 403, '앨범: 공개 전에는 서버도 거절');
    // 우연 부대원만: 사람별 칸 · 수호자 열을 풀어도 부대원이 아니면 못 봄
    await call('PUT', '/api/admin/overrides', { id: u.id, overrides: { 'album.view': 'w', 'album.edit': 'w' } }, OT); const rm = (await call('GET', '/api/admin/roles', null, OT)).j.matrix; rm.guard['album.view'] = 'w'; rm.fcm['notes.view'] = 'w';
    const pr = await call('PUT', '/api/admin/roles', { matrix: rm }, OT); ok(pr.j.matrix.guard['album.view'] === 'h' && pr.j.matrix.fcm['notes.view'] === 'h' && pr.j.matrix.fcm['album.view'] === 'v', '앨범: 부대원 열만 쓰고 다른 열은 안 먹음');
    ok((await call('GET', '/api/album?y=2026', null, T)).s === 403 && (await call('PUT', '/api/album', { y: 2026, k: 'st', v: [] }, T)).s === 403 && (await call('GET', '/api/live', null, T)).j.alb === 'h', '앨범: 사람별로 풀어도 부대원이 아니면 거절 (실시간도)');
    const fcSet = (name, m) => call('PUT', '/api/admin/fcs', { fcs: [{ id: 'fcA', name, members: m }, { id: 'fcB', name: '다른 부대', members: m.length ? [] : [u.id] }] }, OT);
    await fcSet('우연', []); ok((await call('GET', '/api/album?y=2026', null, T)).s === 403 && (await call('GET', '/api/admin/user?id=' + u.id, null, OT)).j.fc === false, '앨범: 다른 부대 사람도 못 봄');
    await call('PUT', '/api/admin/overrides', { id: u.id, overrides: {} }, OT); await fcSet('≪우연≫', [u.id]);
    { const a = await call('GET', '/api/album?y=2026', null, T); ok(a.s === 200 && a.j.sv && a.j.rp && !a.j.can.edit && !a.j.can.ev && (await call('GET', '/api/live', null, T)).j.alb === 'v' && (await call('GET', '/api/album/photo?id=' + ph.j.id, null, T)).s === 200, '앨범: 우연 부대원이면 전부 보기 · 고치기는 안 됨'); }
    await call('PUT', '/api/admin/overrides', { id: u.id, overrides: { 'album.sv': 'h', 'album.rp': 'h' } }, OT); const g = await call('GET', '/api/album?y=2026', null, T);
    ok(g.s === 200 && g.j.ev.length === 1 && g.j.sv === null && g.j.rp === null && !g.j.can.edit && !g.j.can.ev, '앨범: 보기만 풀면 연표만 · 앙케이트와 쪽지는 안 보냄');
    ok((await call('PUT', '/api/album', { y: 2026, k: 'st', v: [] }, T)).s === 403, '앨범: 보통 사람은 못 고침');
    await call('PUT', '/api/admin/overrides', { id: u.id, overrides: { 'album.ev': 'w' } }, OT); ok((await call('GET', '/api/album?y=2026', null, T)).j.can.ev === 1, '앨범: 부대원 한 명에게만 적기를 풀 수 있음');
    await fcSet('우연', []); ok((await call('GET', '/api/album?y=2026', null, T)).s === 403, '앨범: 부대에서 빼면 바로 못 봄'); await call('PUT', '/api/admin/fcs', { fcs: [] }, OT); }
  { // 거의 같은 때 저장해도 서로 안 덮음 (읽기가 다 끝난 뒤에 쓰기가 몰리게)
    const [h, m, q] = await Promise.all([call('PUT', '/api/hw', { p: 'rl_ex', d: 'rl_ex:1z:1', c: [], o: '' }, OT), call('PUT', '/api/mob', { h: 'a:1' }, OT), call('PUT', '/api/ach', { d: '', f: '' }, OT)]);
    const g = (await call('GET', '/api/hw', null, OT)).j, k = (await call('GET', '/api/mob', null, OT)).j; ok(h.s === 200 && m.s === 200 && q.s === 200 && g.p === 'rl_ex' && g.d === 'rl_ex:1z:1' && k.h === 'a:1', '내 기록: 숙제 · 마물 · 업적을 같은 때 저장해도 다 남음'); await call('PUT', '/api/mob', { h: '' }, OT); ok((await call('GET', '/api/hw', null, OT)).j.p === 'rl_ex' && (await call('GET', '/api/mob', null, OT)).j.h === '', '내 기록: 한 칸을 비워도 다른 칸은 그대로'); }
  await call('POST', '/api/album/evdel', { y: 2026, id: e1.j.e.id }, OT); ok((await call('GET', '/api/album/photo?id=' + ph.j.id, null, OT)).s === 404, '앨범: 행사를 지우면 안 쓰는 사진도 지움'); }

// 예전 D1 (squads 칸 없음 · visitor/member/staff) → 옮기기 SQL
{ const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(':memory:');
  const old = readFileSync(path.join(dir, '..', 'schema.sql'), 'utf8').replace(/^\s*squads .*$/m, '').replace(/^\s*raid_name .*$/m, '').replace("DEFAULT 'guard'", "DEFAULT 'member'");
  db.exec(old);
  ok(!db.prepare("SELECT * FROM pragma_table_info('users') WHERE name = 'squads'").get(), '(준비) 예전 표: squads 칸 없음');
  const ins = db.prepare("INSERT INTO users (nick, server, nick_key, pw_hash, pw_salt, pw_iter, role, status, is_owner, created_at) VALUES (?, '모그리', ?, 'x', 'x', 1, ?, 'active', ?, 0)");
  ins.run('주인', 'a', 'staff', 1); ins.run('운영', 'b', 'staff', 0); ins.run('공대', 'c', 'member', 0); ins.run('방문', 'd', 'visitor', 0);
  db.exec("INSERT INTO settings (k, v) VALUES ('roles', '{}'), ('scopes', '{}'), ('keep', '1')");
  db.exec(readFileSync(path.join(dir, '..', 'migrate-2-squads.sql'), 'utf8'));
  const rows = db.prepare('SELECT nick, role, is_owner, squads FROM users ORDER BY id').all();
  ok(rows.every(r => r.role === 'guard' && r.squads === '{}') && rows[0].is_owner === 1, '옮기기 SQL: 모두 수호자 · 공대 없음 · 주인은 그대로');
  ok(db.prepare('SELECT k FROM settings ORDER BY k').all().map(r => r.k).join() === 'keep', '옮기기 SQL: 예전 역할 표만 지움');
  db.exec(readFileSync(path.join(dir, '..', 'migrate-3-raid-name.sql'), 'utf8'));
  ok(db.prepare('SELECT raid_name FROM users').all().every(r => r.raid_name === ''), '옮기기 SQL 3: 공대 안 이름 칸 추가 (모두 빈 값)'); }
// 매크로 책
{ const C = { t: '레이즈', i: 511, k: 'raise', j: 'WHM', n: 0, m: 1, v: { sw: '1', ch: '/파', tx: '<t> 님을 일으키겠습니다.', se: '2' } }, K = { t: '나막신', i: 46203, k: 'make', j: 'WHM', n: 0, m: 1, c: { t: 0, r: 1009, n: '나막신', i: 46203, me: [100, 5700, 5450, 640], sq: ['te', 'gw'] } };
  const g0 = (await call('GET', '/api/macro', null, OT)).j; ok(g0.t === 0 && g0.b.length === 2, '매크로 책: 처음엔 빔');
  const r = await call('PUT', '/api/macro', { b: [{ 0: C, 99: K }, {}], s: 0 }, OT); ok(r.s === 200 && r.j.t > 0, '매크로 책: 저장');
  const x = await call('PUT', '/api/macro', { b: [{}, {}], s: 0 }, OT), g = (await call('GET', '/api/macro', null, OT)).j; ok(x.j.x === 1 && x.j.b[0][0].t === '레이즈' && g.b[0][99].c.sq[1] === 'gw', '매크로 책: 다른 기기가 먼저 저장했으면 안 덮고 돌려줌');
  const bad = [{ 100: C }, { a: C }, { 0: { ...C, z: 1 } }, { 0: { ...C, k: 'A<b' } }, { 0: { ...C, v: { tx: 'a'.repeat(200) } } }, { 0: { ...K, c: { ...K.c, sq: ['<x>'] } } }, { 0: { ...C, v: undefined } }, { 0: { ...K, v: {} } }]; let n4 = 0; for (const b of bad) if ((await call('PUT', '/api/macro', { b: [b, {}], s: g.t }, OT)).s === 400) n4++; ok(n4 === bad.length, '매크로 책: 이상한 모양은 거절');
  ok(!('mb' in (await call('GET', '/api/me', null, OT)).j.prefs) && (await call('GET', '/api/macro')).s === 401, '매크로 책: 내 정보에 안 실림 · 로그인해야 받음');
  { const O = { t: '중재', i: 2512, k: 'own', j: 'PLD', n: 0, m: 1, v: { id: 'PLD/interv', w: '지면조준끄기' } }, A = { t: '장비세트', i: 2, k: 'own', j: 'ALL', n: 0, m: 1, v: { id: 'all/gear', e0: '7' } }, w = await call('PUT', '/api/macro', { b: [{ 0: C, 1: O }, { 5: A }], s: g.t }, OT); ok(w.s === 200, '매크로 책: 직업별 매크로 칸(own)도 저장'); g.t = w.j.t; }
  await call('PUT', '/api/macro', { b: [{}, {}], s: g.t }, OT); }
{ // 제작 도우미 리스트
  const A = { i: 'abcd12', n: '오늘 만들 것', u: 1000, p: 'mix', it: [[5056, 3], [2, 1]], w: { 5106: 'get' }, hv: { 5106: 2 }, ck: { 5106: 1 } };
  const g0 = (await call('GET', '/api/craftlist', null, OT)).j; ok(g0.t === 0 && g0.l.length === 0, '제작 리스트: 처음엔 빔');
  const r = await call('PUT', '/api/craftlist', { l: [A], d: { zzzz99: 5 }, s: 0 }, OT), g = (await call('GET', '/api/craftlist', null, OT)).j; ok(r.s === 200 && g.t === r.j.t && JSON.stringify(g.l) === JSON.stringify([A]) && g.d.zzzz99 === 5, '제작 리스트: 저장 · 다시 받기');
  const x = await call('PUT', '/api/craftlist', { l: [], d: {}, s: 0 }, OT); ok(x.j.x === 1 && x.j.l.length === 1 && x.j.t === g.t, '제작 리스트: 다른 기기가 먼저 저장했으면 안 덮고 돌려줌');
  const bad = [{ ...A, i: '../x' }, { ...A, n: '' }, { ...A, n: 'a'.repeat(21) }, { ...A, p: 'x' }, { ...A, it: [[1, 0]] }, { ...A, it: [[1, 1.5]] }, { ...A, it: Array.from({ length: 61 }, (_, i) => [i + 1, 1]) }, { ...A, w: { 1: 'free' } }, { ...A, w: { x: 'get' } }, { ...A, hv: { 1: -1 } }, { ...A, ck: { 1: 2 } }, { ...A, z: 1 }, { ...A, u: 0 }];
  let n = 0; for (const b of bad) if ((await call('PUT', '/api/craftlist', { l: [b], d: {}, s: g.t }, OT)).s === 400) n++; if ((await call('PUT', '/api/craftlist', { l: [A, A], d: {}, s: g.t }, OT)).s === 400) n++; if ((await call('PUT', '/api/craftlist', { l: [A], d: { '<b>': 1 }, s: g.t }, OT)).s === 400) n++;
  ok(n === bad.length + 2, '제작 리스트: 이상한 모양은 안 받음 ' + n);
  ok(!('cl' in (await call('GET', '/api/me', null, OT)).j.prefs) && (await call('GET', '/api/craftlist')).s === 401, '제작 리스트: 내 정보에 안 실림 · 로그인해야 받음');
  // 권한을 숨긴 사람은 읽기도 쓰기도 거절 · 남의 리스트는 안 보임
  const su = (await call('POST', '/api/signup', { nick: '제작시험', server: '모그리', password: '12345678' })).j; await call('POST', '/api/admin/approve', { id: su.user.id }, OT);
  const mt = await call('GET', '/api/craftlist', null, su.token); ok(mt.s === 200 && mt.j.l.length === 0, '제작 리스트: 내 것만 보임');
  await call('PUT', '/api/admin/overrides', { id: su.user.id, overrides: { 'gath.craftsync': 'h' } }, OT);
  ok((await call('GET', '/api/craftlist', null, su.token)).s === 403 && (await call('PUT', '/api/craftlist', { l: [A], d: {}, s: 0 }, su.token)).s === 403, '제작 리스트: 권한을 끄면 403');
  await call('PUT', '/api/craftlist', { l: [], d: {}, s: g.t }, OT); }

{ // 초코보 염색
  const D = { c: 36, t: 71, go: 1, n: 12, at: 1000, u: 2000 }, g0 = (await call('GET', '/api/dye', null, OT)).j; ok(g0.t === 0 && g0.d === null, '초코보 염색: 처음엔 빔');
  const r = await call('PUT', '/api/dye', { d: D, s: 0 }, OT), g = (await call('GET', '/api/dye', null, OT)).j; ok(r.s === 200 && g.t === r.j.t && JSON.stringify(g.d) === JSON.stringify(D), '초코보 염색: 저장하고 다시 받음');
  const x = await call('PUT', '/api/dye', { d: { ...D, n: 0 }, s: 0 }, OT); ok(x.j.x === 1 && x.j.d.n === 12 && x.j.t === g.t, '초코보 염색: 다른 기기가 먼저 저장했으면 안 덮고 돌려줌');
  const bad = [null, [], { ...D, c: 0 }, { ...D, t: 'a' }, { ...D, go: 2 }, { ...D, n: 501 }, { ...D, n: 1.5 }, { ...D, at: -1 }, { ...D, z: 1 }, { c: 1, t: 2 }]; let n = 0; for (const b of bad) if ((await call('PUT', '/api/dye', { d: b, s: g.t }, OT)).s === 400) n++; ok(n === bad.length, '초코보 염색: 이상한 모양은 안 받음 ' + n);
  ok(!('dy' in (await call('GET', '/api/me', null, OT)).j.prefs) && (await call('GET', '/api/dye')).s === 401, '초코보 염색: 내 정보에 안 실림 · 로그인해야 받음');
  const su = (await call('POST', '/api/signup', { nick: '염색시험', server: '모그리', password: '12345678' })).j; await call('POST', '/api/admin/approve', { id: su.user.id }, OT);
  const mt = await call('GET', '/api/dye', null, su.token); ok(mt.s === 200 && mt.j.d === null, '초코보 염색: 내 것만 보임');
  await call('PUT', '/api/admin/overrides', { id: su.user.id, overrides: { 'etc.sync': 'h' } }, OT);
  ok((await call('GET', '/api/dye', null, su.token)).s === 403 && (await call('PUT', '/api/dye', { d: D, s: 0 }, su.token)).s === 403, '초코보 염색: 권한을 끄면 403'); }

for (const [nm, url, key, pk, D, E, bad] of [
  ['내 상용구', '/api/phr', 'etc.phr', 'ph', { l: ['Action16158', 'c611'], u: 5 }, { l: [], u: 6 }, [null, [], { l: 'a', u: 1 }, { l: ['<b>'], u: 1 }, { l: ['c1', 'c1'], u: 1 }, { l: Array.from({ length: 301 }, (_, i) => 'c' + i), u: 1 }, { l: [], u: -1 }, { l: [], u: 1, z: 1 }]],
  ['메인퀘스트', '/api/msq', 'quest.msq', 'ms', { c: 1, q: 66211, h: 1, u: 5 }, { c: 2, q: 0, h: 0, u: 6 }, [null, [], { c: 4, q: 0, h: 0, u: 1 }, { c: 1, q: 5, h: 0, u: 1 }, { c: 1, q: 0, h: 2, u: 1 }, { c: 1, q: 0, h: 0 }, { c: 1, q: 0, h: 0, u: 1, z: 1 }]]]) {
  const g0 = (await call('GET', url, null, OT)).j; ok(g0.t === 0 && g0.d === null, nm + ': 처음엔 빔');
  const r = await call('PUT', url, { d: D, s: 0 }, OT), g = (await call('GET', url, null, OT)).j; ok(r.s === 200 && g.t === r.j.t && JSON.stringify(g.d) === JSON.stringify(D), nm + ': 저장하고 다시 받음');
  const x = await call('PUT', url, { d: E, s: 0 }, OT); ok(x.j.x === 1 && JSON.stringify(x.j.d) === JSON.stringify(D), nm + ': 다른 기기가 먼저 저장했으면 안 덮고 돌려줌');
  let n = 0; for (const b of bad) if ((await call('PUT', url, { d: b, s: g.t }, OT)).s === 400) n++; ok(n === bad.length, nm + ': 이상한 모양은 안 받음 ' + n);
  ok(!(pk in (await call('GET', '/api/me', null, OT)).j.prefs) && (await call('GET', url)).s === 401, nm + ': 내 정보에 안 실림 · 로그인해야 받음');
  const su = (await call('POST', '/api/signup', { nick: nm + '시험', server: '모그리', password: '12345678' })).j; await call('POST', '/api/admin/approve', { id: su.user.id }, OT);
  const mt = await call('GET', url, null, su.token); ok(mt.s === 200 && mt.j.d === null, nm + ': 내 것만 보임');
  await call('PUT', '/api/admin/overrides', { id: su.user.id, overrides: { [key]: 'h' } }, OT);
  ok((await call('GET', url, null, su.token)).s === 403 && (await call('PUT', url, { d: D, s: 0 }, su.token)).s === 403, nm + ': 권한을 끄면 403'); }

// 수첩 체크 (제작수첩 · 수집 도감 · 카드첩): 바뀐 번호만 보냄 · 합쳐서 돌려줌
{ const b0 = (await call('GET', '/api/book', null, OT)).j; ok(b0.t === 0 && !Object.keys(b0.b).length, '수첩 체크: 처음엔 빔');
  await call('PUT', '/api/book', { a: { cr: 'z,1,10', cd: '5' } }, OT);
  const r = await call('PUT', '/api/book', { a: { cr: '2' }, r: { cr: 'z', cd: '5' } }, OT); ok(r.s === 200 && r.j.b.cr === '1,2,10' && !('cd' in r.j.b), '수첩 체크: 켠 것 · 끈 것만 합침');
  { await call('PUT', '/api/book', { a: { tr: 'k,2h' } }, OT); const z = await call('PUT', '/api/book', { a: { tr: 'l' }, r: { tr: 'k' } }, OT); ok(z.s === 200 && z.j.b.tr === 'l,2h' && z.j.b.cr === '1,2,10', '우호부족 단계: 바뀐 단계만 바꿔 넣음'); await call('PUT', '/api/book', { r: { tr: 'l,2h' } }, OT); }
  let n = 0; for (const x of [{ a: { zz: '1' } }, { a: { cr: '1,,2' } }, { a: { cr: '<b>' } }, { a: { cr: 5 } }, { a: [] }, { r: { constructor: '1' } }, { a: { cd: Array.from({ length: 1600 }, (_, i) => i.toString(36)).join(',') } }]) if ((await call('PUT', '/api/book', x, OT)).s === 400) n++; ok(n === 7, '수첩 체크: 이상한 모양은 안 받음');
  ok((await call('GET', '/api/book', null, OT)).j.b.cr === '1,2,10', '수첩 체크: 이상한 것 뒤에도 그대로');
  { const v = [5057, 105111, 205106, 305058, 900004, 910100, 920001].map(x => x.toString(36)), k = await call('PUT', '/api/book', { a: { cb: v.join(',') } }, OT); ok(k.s === 200 && v.every(x => k.j.b.cb.split(',').includes(x)), '수첩 체크: 제작수첩 재료 고르기 번호(방법 · 한꺼번에 정하기)'); await call('PUT', '/api/book', { r: { cb: v.join(',') } }, OT); }
  // 탈것 「내 목표」(cg): 이 서버가 받는 묶음을 알려 줌 · 넣고 빼기 · 개수 제한 · 남의 것은 안 보임 · 수집 도감을 끈 사람은 403
  { const g0 = (await call('GET', '/api/book', null, OT)).j, z = await call('PUT', '/api/book', { a: { cg: '1,1b' } }, OT), y = await call('PUT', '/api/book', { r: { cg: '1' } }, OT); ok(g0.k.includes('cg') && g0.k.includes('cm') && z.j.b.cg === '1,1b' && y.j.b.cg === '1b' && y.j.b.cr === '1,2,10', '탈것 목표: 넣고 빼기 · 다른 묶음은 그대로');
    ok((await call('PUT', '/api/book', { a: { cg: Array.from({ length: 1600 }, (_, i) => i.toString(36)).join(',') } }, OT)).s === 400 && (await call('PUT', '/api/book', { a: { cg: '<b>' } }, OT)).s === 400, '탈것 목표: 이상한 모양 · 너무 많은 것은 안 받음');
    const su = (await call('POST', '/api/signup', { nick: '목표시험', server: '모그리', password: '12345678' })).j; await call('POST', '/api/admin/approve', { id: su.user.id }, OT);
    ok(!('cg' in (await call('GET', '/api/book', null, su.token)).j.b) && (await call('PUT', '/api/book', { a: { cg: '5' } }, su.token)).s === 200 && (await call('GET', '/api/book', null, OT)).j.b.cg === '1b', '탈것 목표: 내 것만 보이고 바뀜');
    await call('PUT', '/api/admin/overrides', { id: su.user.id, overrides: { 'book.coll': 'h' } }, OT);
    ok((await call('PUT', '/api/book', { a: { cg: '6' } }, su.token)).s === 403 && (await call('PUT', '/api/book', { a: { cr: '6' } }, su.token)).s === 200, '탈것 목표: 수집 도감을 끄면 403 · 다른 수첩은 됨');
    { const c = await call('PUT', '/api/book', { a: { cf: '2,3' } }, OT); ok(g0.k.includes('cf') && c.j.b.cf === '2,3' && c.j.b.cg === '1b' && (await call('PUT', '/api/book', { a: { cf: '6' } }, su.token)).s === 403 && (await call('PUT', '/api/book', { a: { cf: Array.from({ length: 2100 }, (_, i) => i.toString(36)).join(',') } }, OT)).s === 400, '꼬마 친구 목표: 넣기 · 탈것 목표는 그대로 · 수집 도감을 끄면 403 · 너무 많으면 안 받음'); await call('PUT', '/api/book', { r: { cf: '2,3' } }, OT); }
    await call('PUT', '/api/book', { r: { cg: '1b' } }, OT); }
  ok(!('bk' in (await call('GET', '/api/me', null, OT)).j.prefs) && (await call('GET', '/api/book')).s === 401 && (await call('PUT', '/api/book', { a: { cr: '1' } })).s === 401, '수첩 체크: 내 정보에 안 실림 · 로그인해야 받음'); }
// 퀘스트 저장: 채집 제작 전설도구는 고대무기와 같은 칸에 시리즈 순번 100 부터 (quest.js TOFF) · 직업 11개 × 모든 묶음 + 재료 전부를 한꺼번에 담아도 받음
{ const T = JSON.parse(readFileSync(path.join(dir, '../../data/quest/tool.json'), 'utf8')), W = JSON.parse(readFileSync(path.join(dir, '../../data/quest/relic.json'), 'utf8')), e = v => v.toString(36), r = [], ids = new Set(Object.keys(T.M).map(Number));
  W.series.forEach((s, i) => { s.jobs.forEach((_, j) => r.push([i, j, s.stages.length].map(e).join('.'))); s.stages.forEach(x => (x.mats || []).forEach(m => ids.add(m.id))); });
  T.series.forEach((s, i) => s.jobs.forEach((_, j) => r.push([100 + i, j, s.stages.length].map(e).join('.'))));
  const o = { r: r.join(','), m: [...ids].map(i => e(i) + ':' + e(46655)).join(',') }, p = await call('PUT', '/api/quest', o, OT), g = await call('GET', '/api/quest', null, OT);
  ok(p.s === 200 && g.j.r === o.r && g.j.m === o.m && r.includes('2s.0.3') && r.includes('2w.a.k'), `퀘스트 저장: 전설도구까지 다 담아도 그대로 (${o.r.length}자 · ${o.m.length}자)`);
  ok(PERMS.some(x => x.k === 'quest.tool' && x.p === 'quest' && x.d.join('') === 'vvv') && LEAVES.includes('quest.tool'), '권한 표: 채집 제작 전설도구 칸'); }
// 옮기기 전 · 모르는 역할 값이어도 수호자로 다룸
{ const r = await env.DB.prepare("UPDATE users SET role = 'member' WHERE id = ?").bind(uid).run();
  const me = await call('GET', '/api/admin/user?id=' + uid, null, OT); ok(me.j.user.role === 'guard' && me.j.perms['notes.view'] === 'v' && me.j.perms['review.squad'] === 'v', '예전 역할 값(member)도 수호자로 다룸'); }

console.log(`\n${n}개 통과`);
