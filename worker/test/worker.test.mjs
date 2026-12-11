// 계정 서버 로컬 시험: node --no-warnings worker/test/worker.test.mjs
// 가입 → 대기 → 주인 수락 → 로그인 → me → 사람별 권한 → 정지 → 비밀번호 초기화 → 시도 제한
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import worker, { PERMS, LEAVES } from '../src/index.js';
import { makeD1 } from './d1-shim.mjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const env = { DB: makeD1(path.join(dir, '..', 'schema.sql')), SESSION_SECRET: 'test-secret-0123456789abcdef', OWNER_SETUP_CODE: 'owner-code-test', SQUAD_KEY: 'dGVzdC1zcXVhZC1rZXktMzJieXRlcy0wMTIzNDU2Nzg=' };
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
{ const bad = await call('POST', '/api/signup', { nick: '피토', server: '모그리', password: 'ownerpass1', setup_code: 'nope' });
  ok(bad.s === 400 && bad.j.error === 'code', '틀린 운영자 코드는 거절'); }
const own = await call('POST', '/api/signup', { nick: '피토', server: '모그리', password: 'ownerpass1', setup_code: 'owner-code-test' });
ok(own.s === 200 && own.j.status === 'active' && own.j.user.owner && own.j.user.role === 'staff', '운영자 코드 가입 → 바로 운영진(주인)');
const OT = own.j.token;

// 일반 가입 → 대기
const su = await call('POST', '/api/signup', { nick: '로살리아', server: '모그리', password: 'memberpass', memo: '공대 지인' });
ok(su.s === 200 && su.j.status === 'pending', '가입 신청 → 대기');
{ const dup = await call('POST', '/api/signup', { nick: '로살리아', server: '모그리', password: 'memberpass' });
  ok(dup.s === 409, '같은 닉네임@서버 중복 거절');
  const short = await call('POST', '/api/signup', { nick: '짧은비번', server: '모그리', password: '123' });
  ok(short.s === 400, '짧은 비밀번호 거절');
  const sv = await call('POST', '/api/signup', { nick: '서버없음', server: '없는서버', password: '12345678' });
  ok(sv.s === 400, '없는 서버 거절'); }
{ const me = await call('GET', '/api/me', null, su.j.token);
  ok(me.s === 200 && me.j.status === 'pending' && !me.j.perms && !me.j.squad_key, '대기 중 me → 권한·열쇠 없음');
  const pr = await call('GET', '/api/prefs', null, su.j.token);
  ok(pr.s === 403, '대기 중엔 다른 기능 거절');
  const ad = await call('GET', '/api/admin/pending', null, su.j.token);
  ok(ad.s === 403, '대기 중 관리 화면 거절'); }

// 주인 수락
const pend = await call('GET', '/api/admin/pending', null, OT);
ok(pend.s === 200 && pend.j.users.length === 1 && pend.j.users[0].memo === '공대 지인', '가입 대기 목록');
const uid = pend.j.users[0].id;
ok((await call('POST', '/api/admin/approve', { id: uid, role: 'member' }, OT)).s === 200, '공대원으로 수락');

// 로그인
{ const w = await call('POST', '/api/login', { nick: '로살리아', server: '모그리', password: 'wrongpass' });
  ok(w.s === 401, '틀린 비밀번호 거절');
  const w2 = await call('POST', '/api/login', { nick: '로살리아', server: '초코보', password: 'memberpass' });
  ok(w2.s === 401, '다른 서버 이름은 다른 사람'); }
const li = await call('POST', '/api/login', { nick: '로살리아', server: '모그리', password: 'memberpass' });
ok(li.s === 200 && li.j.status === 'active', '로그인');
let MT = li.j.token;
{ const me = await call('GET', '/api/me', null, MT);
  ok(me.j.status === 'active' && me.j.user.role === 'member', 'me: 공대원');
  ok(LEAVES.every(k => ['h', 'v', 'w'].includes(me.j.perms[k])), 'me: 모든 탭 권한이 h/v/w');
  ok(me.j.perms['review.board'] === 'v' && me.j.perms['review.share'] === 'h' && me.j.perms['review.logs'] === 'w', 'me: 시안 기본값 (전략게시판 보기 · 공유 링크 숨김 · 내 기록 쓰기)');
  ok(me.j.squad === true && me.j.squad_key === env.SQUAD_KEY, 'me: 공격대 볼 수 있으면 열쇠 받음');
  ok(me.j.scopes.tutor === 'mine' && me.j.scopes.score === 'party', 'me: 기록 범위'); }
{ const bad = await call('GET', '/api/me', null, MT.slice(0, -2) + 'xx'); ok(bad.s === 401, '서명이 틀린 토큰 거절'); }
{ const na = await call('GET', '/api/admin/users', null, MT); ok(na.s === 403, '공대원은 관리 화면 거절'); }

// 사람별 권한
{ const r = await call('PUT', '/api/admin/overrides', { id: uid, overrides: { 'review.board': 'w', 'fight.prog': 'h', 'review.logs': 'w', 'bogus.key': 'w' } }, OT);
  ok(r.s === 200 && r.j.overrides['review.board'] === 'w' && r.j.overrides['fight.prog'] === 'h' && !('review.logs' in r.j.overrides) && !('bogus.key' in r.j.overrides), '사람별: 기본값과 같은 칸·모르는 칸은 버림');
  const me = await call('GET', '/api/me', null, MT);
  ok(me.j.perms['review.board'] === 'w' && me.j.perms['fight.prog'] === 'h', '사람별 권한이 me 에 반영');
  const us = await call('GET', '/api/admin/users', null, OT);
  ok(us.j.users.find(u => u.id === uid).overrides === 2, '사람 목록에 개별 2');
  // 공격대를 숨기면 열쇠도 안 줌
  await call('PUT', '/api/admin/overrides', { id: uid, overrides: { 'review.squad': 'h' } }, OT);
  const me2 = await call('GET', '/api/me', null, MT);
  ok(me2.j.squad === false && !me2.j.squad_key, '공격대 숨김 → 열쇠 안 줌');
  await call('PUT', '/api/admin/overrides', { id: uid, overrides: {} }, OT); }

// 역할 기본값
{ const g = await call('GET', '/api/admin/roles', null, OT);
  ok(g.s === 200 && g.j.perms.length === PERMS.length && g.j.matrix.visitor['notes.view'] === 'v', '권한 표 읽기');
  g.j.matrix.member['review.dash'] = 'h';
  const p = await call('PUT', '/api/admin/roles', { matrix: g.j.matrix, scopes: { member: { tutor: 'all' } } }, OT);
  ok(p.j.matrix.member['review.dash'] === 'h' && p.j.scopes.member.tutor === 'all' && p.j.scopes.member.score === 'party', '권한 표 · 기록 범위 저장');
  const me = await call('GET', '/api/me', null, MT); ok(me.j.perms['review.dash'] === 'h', '역할 기본값 바꾸면 그 역할 전원에 반영'); }

// 장터 레벨
{ const p = await call('PUT', '/api/prefs', { levels: { 목수: 90, 어부: 50, 이상한직업: 3, 요리사: 999 }, asked: true }, MT);
  ok(p.j.prefs.levels.목수 === 90 && p.j.prefs.levels.어부 === 50 && !('이상한직업' in p.j.prefs.levels) && !('요리사' in p.j.prefs.levels) && p.j.prefs.asked, '직업 레벨 저장 (이상한 값 버림)');
  const me = await call('GET', '/api/me', null, MT); ok(me.j.prefs.levels.목수 === 90, 'me 에 직업 레벨'); }

// 비밀번호 초기화 → 옛 토큰 무효 → 임시 비밀번호로 로그인 → 바꾸기
{ const r = await call('POST', '/api/admin/reset-password', { id: uid }, OT);
  ok(r.s === 200 && /^[a-z0-9]{10}$/.test(r.j.temp), '비밀번호 초기화 → 임시 비밀번호 한 번');
  ok((await call('GET', '/api/me', null, MT)).s === 401, '초기화 뒤 옛 로그인 무효');
  const l = await call('POST', '/api/login', { nick: '로살리아', server: '모그리', password: r.j.temp });
  ok(l.s === 200 && l.j.user.must_change, '임시 비밀번호로 로그인 (바꾸기 요청)');
  const c = await call('POST', '/api/password', { old: r.j.temp, password: 'newmemberpw' }, l.j.token);
  ok(c.s === 200 && c.j.token, '비밀번호 바꾸기');
  MT = c.j.token; ok((await call('GET', '/api/me', null, MT)).j.user.must_change === false, '바꾼 뒤 요청 사라짐'); }

// 정지
{ ok((await call('POST', '/api/admin/suspend', { id: own.j.user.id }, OT)).s === 400, '내 계정은 정지 못 함');
  ok((await call('POST', '/api/admin/suspend', { id: uid, suspended: true }, OT)).j.status === 'suspended', '계정 정지');
  ok((await call('GET', '/api/me', null, MT)).s === 401, '정지 → 옛 로그인 거절');
  const l = await call('POST', '/api/login', { nick: '로살리아', server: '모그리', password: 'newmemberpw' });
  ok(l.s === 403 && l.j.error === 'suspended', '정지된 계정 로그인 거절');
  ok((await call('POST', '/api/admin/suspend', { id: uid, suspended: false }, OT)).j.status === 'active', '정지 풀기'); }

// 거절 → 같은 이름으로 다시 신청 가능
{ const s = await call('POST', '/api/signup', { nick: '초코라떼', server: '초코보', password: '12345678' });
  ok((await call('POST', '/api/admin/reject', { id: s.j.user.id }, OT)).s === 200, '가입 거절');
  ok((await call('GET', '/api/me', null, s.j.token)).s === 401, '거절된 사람 토큰 무효');
  ok((await call('POST', '/api/signup', { nick: '초코라떼', server: '초코보', password: '12345678' })).s === 200, '거절 뒤 다시 신청 가능'); }

// 운영진(주인 아님)은 주인을 못 건드림
{ const s = await call('POST', '/api/signup', { nick: '키오레', server: '모그리', password: '12345678' });
  await call('POST', '/api/admin/approve', { id: s.j.user.id, role: 'staff' }, OT);
  await call('PUT', '/api/admin/overrides', { id: s.j.user.id, overrides: { 'admin.users': 'w' } }, OT);
  const st = (await call('POST', '/api/login', { nick: '키오레', server: '모그리', password: '12345678' })).j.token;
  ok((await call('GET', '/api/admin/users', null, st)).s === 200, '사람별로 관리 권한을 준 운영진은 관리 가능');
  ok((await call('POST', '/api/admin/suspend', { id: own.j.user.id }, st)).s === 403, '주인 계정은 주인만');
  const p = (await call('GET', '/api/admin/pending', null, st)).j.users[0];
  ok((await call('POST', '/api/admin/approve', { id: p.id, role: 'staff' }, st)).s === 403, '운영진 지정은 주인만'); }

// 시도 제한
{ let last; for (let i = 0; i < 10; i++) last = await call('POST', '/api/login', { nick: '로살리아', server: '모그리', password: 'bad' + i }, null, { ip: '9.9.9.9' });
  ok(last.s === 429, '같은 닉네임 로그인 실패가 많으면 잠깐 막음');
  let s; for (let i = 0; i < 7; i++) s = await call('POST', '/api/signup', { nick: '도배' + i, server: '모그리', password: '12345678' }, null, { ip: '8.8.8.8' });
  ok(s.s === 429, '같은 IP 가입 신청이 많으면 막음'); }

// 비밀값이 없으면
{ const e2 = Object.assign({}, env, { SESSION_SECRET: '' });
  const r = await worker.fetch(new Request('https://w.test/api/login', { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json' }, body: JSON.stringify({ nick: '피토', server: '모그리', password: 'ownerpass1' }) }), e2);
  ok(r.status === 500 && (await r.json()).error === 'not_configured', 'SESSION_SECRET 없으면 로그인 안 됨'); }

console.log(`\n${n}개 통과`);
