/* 잼킨 계정 · 권한 서버 (Cloudflare Workers + D1)
 *
 * 사이트(정적 파일)는 그대로 GitHub Pages 에 있고, 이 Worker 는 「누가 들어올 수 있나 · 무엇을 볼 수 있나」만 맡아요.
 * - 비밀번호: PBKDF2-SHA256 (사람마다 다른 salt) · 비교는 일정 시간 비교
 * - 로그인 표: HMAC 서명 토큰 (비밀값 SESSION_SECRET) · 30일 · 요청마다 확인 (정지된 계정 · 비밀번호 초기화 뒤 옛 토큰은 거절)
 * - 첫 운영자: 비밀값 OWNER_SETUP_CODE 를 가입할 때 같이 넣으면 바로 운영진(주인)
 * - 공격대 기록 열쇠: 비밀값 SQUAD_KEY (base64) · 「공격대」를 볼 수 있는 사람에게만 /api/me 로 내려줌
 * 비밀값은 코드에 없어요. `wrangler secret put` 으로만 넣어요 (worker/README.md).
 */

export const ROLES = ['visitor', 'member', 'staff'];
export const ROLE_KO = { visitor: '방문자', member: '공대원', staff: '운영진' };
export const SERVERS = ['모그리', '초코보', '카벙클', '톤베리', '펜리르'];
export const JOBS = ['목수', '대장장이', '갑주제작', '보석공예', '가죽공예', '재봉사', '연금술사', '요리사', '광부', '원예가', '어부'];
const LV = ['h', 'v', 'w'];

/* 메뉴 · 탭 하나하나 (관리 화면의 권한 표 순서 그대로)
 * g: 큰 메뉴(묶음) · p: 위 칸(바꾸면 아래 칸이 같이 바뀜) · d: [방문자, 공대원, 운영진] 기본값 (h 숨김 · v 보기 · w 쓰기) */
export const PERMS = [
  { k: 'notes', g: 1, t: '공략' },
  { k: 'notes.view', p: 'notes', t: '토벌전·레이드 공략 보기', d: ['v', 'v', 'v'] },
  { k: 'notes.3d', p: 'notes', t: '3D 공략 재생', d: ['v', 'v', 'v'] },
  { k: 'review', g: 1, t: '회초리' },
  { k: 'review.squad', p: 'review', t: '공격대', d: ['v', 'v', 'w'] },
  { k: 'fight.basic', p: 'review.squad', t: '공격대 › 개요·분석·딜량·치유량', d: ['v', 'v', 'v'] },
  { k: 'fight.timeline', p: 'review.squad', t: '공격대 › 타임라인·리플레이', d: ['h', 'v', 'v'] },
  { k: 'fight.tutor', p: 'review.squad', t: '공격대 › 1:1 과외 (단기속성반·장기집중반)', d: ['h', 'v', 'v'] },
  { k: 'fight.fb', p: 'review.squad', t: '공격대 › 파티 피드백', d: ['h', 'v', 'w'] },
  { k: 'fight.prog', p: 'review.squad', t: '공격대 › 공대 발전노트', d: ['h', 'v', 'v'] },
  { k: 'review.board', p: 'review', t: '전략게시판', d: ['h', 'v', 'w'] },
  { k: 'review.dash', p: 'review', t: '대시보드', d: ['h', 'v', 'v'] },
  { k: 'review.logs', p: 'review', t: '내 기록 (ACT 연결)', d: ['h', 'w', 'w'] },
  { k: 'review.live', p: 'review', t: '설정 › 실시간', d: ['h', 'w', 'w'] },
  { k: 'review.share', p: 'review', t: '피드백 공유 링크 만들기', d: ['h', 'h', 'w'] },
  { k: 'market', g: 1, t: '장터' },
  { k: 'market.price', p: 'market', t: '시세 검색', d: ['v', 'v', 'v'] },
  { k: 'market.craft', p: 'market', t: '제작 수익', d: ['h', 'v', 'v'] },
  { k: 'market.gather', p: 'market', t: '채집', d: ['h', 'v', 'v'] },
  { k: 'market.exchange', p: 'market', t: '교환', d: ['h', 'v', 'v'] },
  { k: 'market.track', p: 'market', t: '재료 트래킹', d: ['h', 'v', 'v'] },
  { k: 'market.favcart', p: 'market', t: '즐겨찾기 · 장바구니', d: ['h', 'w', 'w'] },
  { k: 'market.set', p: 'market', t: '내 설정 (직업 레벨)', d: ['h', 'w', 'w'] },
  { k: 'admin', g: 1, t: '관리' },
  { k: 'admin.users', p: 'admin', t: '가입 수락 · 권한 표', d: ['h', 'h', 'h'] },
  { k: 'squad.edit', p: 'admin', t: '공격대에 담기 · 지우기', d: ['h', 'h', 'w'] }
];
export const LEAVES = PERMS.filter(p => !p.g).map(p => p.k);

/* 기록 범위: 탭을 볼 수 있어도 「어떤 기록」을 보는지 */
export const SCOPES = [
  { k: 'squad', t: '공격대 기록', o: [['summary', '공대 카드만 (요약)'], ['all', '전부']], d: ['summary', 'all', 'all'] },
  { k: 'tutor', t: '다른 사람 1:1 과외', o: [['none', '안 보임'], ['mine', '내 것만'], ['all', '전부']], d: ['none', 'mine', 'all'] },
  { k: 'score', t: '점수·순위', o: [['none', '안 보임'], ['party', '파티 평균만'], ['all', '전부']], d: ['none', 'party', 'all'] }
];

export const DEFAULT_ITER = 30000;          // PBKDF2 반복 횟수 (무료 요금제 CPU 10ms 안쪽 · 사람마다 저장돼서 나중에 올려도 됨)
const MAX_ITER = 100000;                     // Workers 가 허용하는 최대
const TOKEN_DAYS = 30;
const SITE = 'https://froggy789.github.io';

/* ---------- 작은 도구 ---------- */
const te = new TextEncoder();
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const b64u = u8 => b64(u8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => unb64(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
const now = () => Math.floor(Date.now() / 1000);
function eqBytes(a, b) { // 일정 시간 비교
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}
const eqStr = (a, b) => eqBytes(te.encode(String(a)), te.encode(String(b)));

class HttpError extends Error { constructor(status, code, msg) { super(msg || code); this.status = status; this.code = code; } }
const bad = (code, msg) => new HttpError(400, code, msg);

/* ---------- 비밀번호 ---------- */
async function pbkdf2(pw, salt, iter) {
  const k = await crypto.subtle.importKey('raw', te.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, k, 256));
}
export async function hashPw(pw, iter) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { hash: b64(await pbkdf2(pw, salt, iter)), salt: b64(salt), iter };
}
async function checkPw(pw, u) { return eqBytes(await pbkdf2(pw, unb64(u.pw_salt), u.pw_iter), unb64(u.pw_hash)); }
function tempPw() {
  const A = 'abcdefghjkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(r, x => A[x % A.length]).join('');
}

/* ---------- 로그인 표 (토큰) ---------- */
async function hmacKey(env) {
  if (!env.SESSION_SECRET || String(env.SESSION_SECRET).length < 16) throw new HttpError(500, 'not_configured', '서버 설정(SESSION_SECRET)이 아직 없어요');
  return crypto.subtle.importKey('raw', te.encode(env.SESSION_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
export async function makeToken(env, u) {
  const body = b64u(te.encode(JSON.stringify({ u: u.id, v: u.token_ver || 0, e: now() + TOKEN_DAYS * 86400 })));
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(env), te.encode(body)));
  return body + '.' + b64u(sig);
}
async function readToken(env, t) {
  const m = /^([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(String(t || '')); if (!m) return null;
  let ok = false; try { ok = await crypto.subtle.verify('HMAC', await hmacKey(env), unb64u(m[2]), te.encode(m[1])); } catch (e) { if (e instanceof HttpError) throw e; return null; }
  if (!ok) return null;
  let p; try { p = JSON.parse(new TextDecoder().decode(unb64u(m[1]))); } catch (e) { return null; }
  if (!p || typeof p.u !== 'number' || !(p.e > now())) return null;
  return p;
}

/* ---------- 설정 (역할 기본값 · 기록 범위) ---------- */
async function getSetting(env, k) { const r = await env.DB.prepare('SELECT v FROM settings WHERE k = ?').bind(k).first(); if (!r) return null; try { return JSON.parse(r.v); } catch (e) { return null; } }
async function putSetting(env, k, v) { await env.DB.prepare('INSERT INTO settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').bind(k, JSON.stringify(v)).run(); }
export function defaultMatrix() { const o = {}; ROLES.forEach((r, i) => { o[r] = {}; PERMS.forEach(p => { if (!p.g) o[r][p.k] = p.d[i]; }); }); return o; }
export function defaultScopes() { const o = {}; ROLES.forEach((r, i) => { o[r] = {}; SCOPES.forEach(s => { o[r][s.k] = s.d[i]; }); }); return o; }
function cleanMatrix(m) {
  const d = defaultMatrix(), o = {};
  ROLES.forEach(r => { o[r] = {}; LEAVES.forEach(k => { const v = m && m[r] && m[r][k]; o[r][k] = LV.includes(v) ? v : d[r][k]; }); });
  return o;
}
function cleanScopes(m) {
  const d = defaultScopes(), o = {};
  ROLES.forEach(r => { o[r] = {}; SCOPES.forEach(s => { const v = m && m[r] && m[r][s.k]; o[r][s.k] = s.o.some(x => x[0] === v) ? v : d[r][s.k]; }); });
  return o;
}
function cleanOverrides(m) { const o = {}; if (m && typeof m === 'object') LEAVES.forEach(k => { if (LV.includes(m[k])) o[k] = m[k]; }); return o; }
const matrix = async env => cleanMatrix(await getSetting(env, 'roles'));
const scopes = async env => cleanScopes(await getSetting(env, 'scopes'));
const parseJ = (s, d) => { try { const v = JSON.parse(s || ''); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } };

export function effective(u, M) {
  const o = {};
  if (u.is_owner) { LEAVES.forEach(k => { o[k] = 'w'; }); return o; }
  const base = M[u.role] || M.visitor, ov = cleanOverrides(parseJ(u.overrides, {}));
  LEAVES.forEach(k => { o[k] = ov[k] || base[k]; });
  return o;
}

/* ---------- 시도 횟수 제한 (D1 숫자 칸) ---------- */
async function limited(env, keys, max) {
  for (const [k, m] of keys) {
    const r = await env.DB.prepare('SELECT n, reset_at FROM attempts WHERE k = ?').bind(k).first();
    if (r && r.reset_at > now() && r.n >= (m || max)) return true;
  }
  return false;
}
async function bump(env, k, win) {
  const t = now();
  await env.DB.prepare('INSERT INTO attempts (k, n, reset_at) VALUES (?, 1, ?) ON CONFLICT(k) DO UPDATE SET n = CASE WHEN attempts.reset_at <= ? THEN 1 ELSE attempts.n + 1 END, reset_at = CASE WHEN attempts.reset_at <= ? THEN ? ELSE attempts.reset_at END')
    .bind(k, t + win, t, t, t + win).run();
}
const clearHits = (env, k) => env.DB.prepare('DELETE FROM attempts WHERE k = ?').bind(k).run();

/* ---------- 사람 ---------- */
const nickKey = (nick, server) => String(nick).normalize('NFC').toLowerCase() + '@' + server;
function cleanNick(n) {
  const s = String(n == null ? '' : n).normalize('NFC').trim().replace(/\s+/g, ' ');
  if (s.length < 2 || s.length > 20) throw bad('nick', '닉네임은 2~20자로 써 주세요');
  if (/[\u0000-\u001f<>"'`\\]/.test(s)) throw bad('nick', '닉네임에 쓸 수 없는 글자가 있어요');
  return s;
}
function cleanServer(s) { if (!SERVERS.includes(s)) throw bad('server', '서버를 골라 주세요'); return s; }
function cleanPw(p) { const s = String(p == null ? '' : p); if (s.length < 8 || s.length > 72) throw bad('password', '비밀번호는 8~72자로 정해 주세요'); return s; }
const userById = (env, id) => env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
function pub(u) {
  return { id: u.id, nick: u.nick, server: u.server, role: u.role, status: u.status, owner: !!u.is_owner, memo: u.memo || '',
    created_at: u.created_at, last_login: u.last_login, must_change: !!u.must_change, overrides: Object.keys(cleanOverrides(parseJ(u.overrides, {}))).length };
}
const iterOf = env => { const n = parseInt(env.PBKDF2_ITER, 10); return n >= 10000 && n <= MAX_ITER ? n : DEFAULT_ITER; };

async function auth(env, req, allowPending) {
  const h = req.headers.get('Authorization') || '', t = h.startsWith('Bearer ') ? h.slice(7) : '';
  const p = await readToken(env, t); if (!p) throw new HttpError(401, 'login', '다시 로그인해 주세요');
  const u = await userById(env, p.u);
  if (!u || (u.token_ver || 0) !== p.v) throw new HttpError(401, 'login', '다시 로그인해 주세요');
  if (u.status === 'suspended') throw new HttpError(403, 'suspended', '정지된 계정이에요');
  if (u.status === 'pending' && !allowPending) throw new HttpError(403, 'pending', '아직 수락 대기 중이에요');
  if (u.status !== 'active' && u.status !== 'pending') throw new HttpError(401, 'login', '다시 로그인해 주세요');
  return u;
}
async function adminOf(env, req, write) {
  const u = await auth(env, req), P = effective(u, await matrix(env));
  if (!u.is_owner && (P['admin.users'] === 'h' || (write && P['admin.users'] !== 'w'))) throw new HttpError(403, 'forbidden', '권한이 없어요');
  return u;
}
// 주인 계정은 주인만 건드림 · 자기 자신은 정지 · 역할 변경 못 함
function guard(me, target, self) {
  if (!target) throw new HttpError(404, 'nouser', '그런 사람이 없어요');
  if (target.is_owner && !me.is_owner) throw new HttpError(403, 'forbidden', '주인 계정은 주인만 바꿀 수 있어요');
  if (self && target.id === me.id) throw bad('self', '내 계정에는 할 수 없어요');
}

/* ---------- 요청 처리 ---------- */
function allowedOrigin(env, o) {
  if (!o) return null;
  if (o === SITE) return o;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(o)) return o;
  const extra = String(env.EXTRA_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  return extra.includes(o) ? o : null;
}
function cors(env, req) {
  const o = allowedOrigin(env, req.headers.get('Origin'));
  const h = { 'Vary': 'Origin' };
  if (o) Object.assign(h, { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Max-Age': '86400' });
  return h;
}
const json = (data, status, h) => new Response(JSON.stringify(data), { status: status || 200, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }, h || {}) });
async function body(req) { try { const j = await req.json(); return j && typeof j === 'object' ? j : {}; } catch (e) { return {}; } }
const ipOf = req => req.headers.get('CF-Connecting-IP') || 'local';

const routes = {
  /* 가입 신청 */
  'POST /api/signup': async (env, req) => {
    const j = await body(req), ip = ipOf(req);
    if (await limited(env, [['su:' + ip, 5]])) throw new HttpError(429, 'slow', '신청이 너무 많아요. 한 시간 뒤에 다시 해 주세요');
    await bump(env, 'su:' + ip, 3600);
    const nick = cleanNick(j.nick), server = cleanServer(j.server), pw = cleanPw(j.password);
    const memo = String(j.memo == null ? '' : j.memo).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 60);
    let owner = false;
    if (j.setup_code != null && String(j.setup_code) !== '') {
      if (!env.OWNER_SETUP_CODE || !eqStr(String(j.setup_code), String(env.OWNER_SETUP_CODE))) throw bad('code', '운영자 코드가 맞지 않아요');
      owner = true;
    }
    const k = nickKey(nick, server);
    if (await env.DB.prepare('SELECT id FROM users WHERE nick_key = ?').bind(k).first()) throw new HttpError(409, 'taken', '이미 신청했거나 가입한 닉네임이에요');
    const h = await hashPw(pw, iterOf(env));
    const r = await env.DB.prepare('INSERT INTO users (nick, server, nick_key, pw_hash, pw_salt, pw_iter, role, status, is_owner, memo, created_at, prefs, overrides, token_ver, must_change) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0) RETURNING *')
      .bind(nick, server, k, h.hash, h.salt, h.iter, owner ? 'staff' : 'member', owner ? 'active' : 'pending', owner ? 1 : 0, memo, now(), '{}', '{}').first();
    return { token: await makeToken(env, r), status: r.status, user: pub(r) };
  },
  /* 로그인 */
  'POST /api/login': async (env, req) => {
    const j = await body(req), ip = ipOf(req);
    const nick = String(j.nick || '').normalize('NFC').trim().replace(/\s+/g, ' '), server = String(j.server || ''), k = nickKey(nick, server);
    if (await limited(env, [['ip:' + ip, 20], ['nk:' + k, 8]])) throw new HttpError(429, 'slow', '로그인 시도가 너무 많아요. 15분 뒤에 다시 해 주세요');
    const u = await env.DB.prepare('SELECT * FROM users WHERE nick_key = ?').bind(k).first();
    const pw = String(j.password || '').slice(0, 200);
    const ok = u ? await checkPw(pw, u) : (await pbkdf2(pw, new Uint8Array(16), iterOf(env)), false); // 없는 이름도 같은 시간
    if (!ok) { await bump(env, 'ip:' + ip, 900); await bump(env, 'nk:' + k, 900); throw new HttpError(401, 'wrong', '닉네임 · 서버 · 비밀번호를 다시 확인해 주세요'); }
    if (u.status === 'suspended') throw new HttpError(403, 'suspended', '정지된 계정이에요. 운영진에게 물어봐 주세요');
    await clearHits(env, 'nk:' + k);
    await env.DB.prepare('UPDATE users SET last_login = ? WHERE id = ?').bind(now(), u.id).run();
    return { token: await makeToken(env, u), status: u.status, user: pub(u) };
  },
  /* 나 (권한 표 · 기록 범위 · 공격대 열쇠) */
  'GET /api/me': async (env, req) => {
    const u = await auth(env, req, true);
    if (u.status === 'pending') return { status: 'pending', user: pub(u) };
    const P = effective(u, await matrix(env)), S = (await scopes(env))[u.is_owner ? 'staff' : u.role] || {};
    const squad = P['review.squad'] !== 'h';
    const out = { status: 'active', user: pub(u), perms: P, scopes: S, squad, prefs: parseJ(u.prefs, {}) };
    if (squad && env.SQUAD_KEY) out.squad_key = String(env.SQUAD_KEY).trim();
    const t = now(); if (!u.last_login || t - u.last_login > 3600) await env.DB.prepare('UPDATE users SET last_login = ? WHERE id = ?').bind(t, u.id).run();
    return out;
  },
  /* 비밀번호 바꾸기 */
  'POST /api/password': async (env, req) => {
    const u = await auth(env, req, true), j = await body(req);
    if (!await checkPw(String(j.old || ''), u)) throw bad('wrong', '지금 비밀번호가 맞지 않아요');
    const h = await hashPw(cleanPw(j.password), iterOf(env));
    const r = await env.DB.prepare('UPDATE users SET pw_hash = ?, pw_salt = ?, pw_iter = ?, must_change = 0, token_ver = token_ver + 1 WHERE id = ? RETURNING *').bind(h.hash, h.salt, h.iter, u.id).first();
    return { token: await makeToken(env, r) };
  },
  /* 장터 직업 레벨 */
  'GET /api/prefs': async (env, req) => ({ prefs: parseJ((await auth(env, req)).prefs, {}) }),
  'PUT /api/prefs': async (env, req) => {
    const u = await auth(env, req), j = await body(req), p = parseJ(u.prefs, {});
    if (j.levels && typeof j.levels === 'object') {
      const lv = Object.assign({}, p.levels || {});
      JOBS.forEach(n => { const v = parseInt(j.levels[n], 10); if (v >= 1 && v <= 100) lv[n] = v; });
      p.levels = lv;
    }
    if (j.asked) p.asked = true;
    await env.DB.prepare('UPDATE users SET prefs = ? WHERE id = ?').bind(JSON.stringify(p), u.id).run();
    return { prefs: p };
  },
  /* ----- 관리 ----- */
  'GET /api/admin/pending': async (env, req) => {
    await adminOf(env, req);
    const r = await env.DB.prepare("SELECT * FROM users WHERE status = 'pending' ORDER BY created_at DESC").all();
    return { users: (r.results || []).map(pub) };
  },
  'POST /api/admin/approve': async (env, req) => {
    const me = await adminOf(env, req, true), j = await body(req), u = await userById(env, +j.id);
    guard(me, u); if (u.status !== 'pending') throw bad('state', '대기 중인 신청만 수락할 수 있어요');
    if (!ROLES.includes(j.role)) throw bad('role', '역할을 골라 주세요');
    if (j.role === 'staff' && !me.is_owner) throw new HttpError(403, 'forbidden', '운영진은 주인만 정할 수 있어요');
    await env.DB.prepare("UPDATE users SET status = 'active', role = ?, approved_by = ? WHERE id = ?").bind(j.role, me.id, u.id).run();
    return { ok: true };
  },
  'POST /api/admin/reject': async (env, req) => {
    const me = await adminOf(env, req, true), j = await body(req), u = await userById(env, +j.id);
    guard(me, u, true); if (u.status !== 'pending') throw bad('state', '대기 중인 신청만 거절할 수 있어요');
    await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(u.id).run(); // 지우면 같은 닉네임으로 다시 신청 가능
    return { ok: true };
  },
  'GET /api/admin/users': async (env, req) => {
    await adminOf(env, req);
    const r = await env.DB.prepare("SELECT * FROM users WHERE status != 'pending' ORDER BY is_owner DESC, role DESC, nick").all();
    return { users: (r.results || []).map(pub) };
  },
  'GET /api/admin/user': async (env, req, url) => {
    await adminOf(env, req);
    const u = await userById(env, +url.searchParams.get('id')); if (!u) throw new HttpError(404, 'nouser', '그런 사람이 없어요');
    return { user: pub(u), overrides: cleanOverrides(parseJ(u.overrides, {})), perms: effective(u, await matrix(env)) };
  },
  'GET /api/admin/roles': async (env, req) => {
    await adminOf(env, req);
    return { roles: ROLES, role_ko: ROLE_KO, perms: PERMS, scope_defs: SCOPES, matrix: await matrix(env), scopes: await scopes(env), defaults: defaultMatrix(), default_scopes: defaultScopes() };
  },
  'PUT /api/admin/roles': async (env, req) => {
    await adminOf(env, req, true); const j = await body(req);
    if (j.matrix) await putSetting(env, 'roles', cleanMatrix(j.matrix));
    if (j.scopes) await putSetting(env, 'scopes', cleanScopes(j.scopes));
    return { matrix: await matrix(env), scopes: await scopes(env) };
  },
  'PUT /api/admin/overrides': async (env, req) => {
    const me = await adminOf(env, req, true), j = await body(req), u = await userById(env, +j.id);
    guard(me, u);
    const ov = cleanOverrides(j.overrides), base = (await matrix(env))[u.role] || {};
    Object.keys(ov).forEach(k => { if (ov[k] === base[k]) delete ov[k]; }); // 역할 기본값과 같으면 따로 안 둠
    await env.DB.prepare('UPDATE users SET overrides = ? WHERE id = ?').bind(JSON.stringify(ov), u.id).run();
    return { overrides: ov };
  },
  'POST /api/admin/role': async (env, req) => {
    const me = await adminOf(env, req, true), j = await body(req), u = await userById(env, +j.id);
    guard(me, u, true); if (!ROLES.includes(j.role)) throw bad('role', '역할을 골라 주세요');
    if ((j.role === 'staff' || u.role === 'staff') && !me.is_owner) throw new HttpError(403, 'forbidden', '운영진은 주인만 정할 수 있어요');
    await env.DB.prepare('UPDATE users SET role = ? WHERE id = ?').bind(j.role, u.id).run();
    return { ok: true };
  },
  'POST /api/admin/suspend': async (env, req) => {
    const me = await adminOf(env, req, true), j = await body(req), u = await userById(env, +j.id);
    guard(me, u, true); if (u.status === 'pending') throw bad('state', '대기 중인 신청은 거절해 주세요');
    const on = j.suspended !== false;
    await env.DB.prepare('UPDATE users SET status = ?, token_ver = token_ver + 1 WHERE id = ?').bind(on ? 'suspended' : 'active', u.id).run();
    return { ok: true, status: on ? 'suspended' : 'active' };
  },
  'POST /api/admin/reset-password': async (env, req) => {
    const me = await adminOf(env, req, true), j = await body(req), u = await userById(env, +j.id);
    guard(me, u, true);
    const pw = tempPw(), h = await hashPw(pw, iterOf(env));
    await env.DB.prepare('UPDATE users SET pw_hash = ?, pw_salt = ?, pw_iter = ?, must_change = 1, token_ver = token_ver + 1 WHERE id = ?').bind(h.hash, h.salt, h.iter, u.id).run();
    return { temp: pw }; // 이번 한 번만 보여 줌 (저장 안 함)
  }
};

export default {
  async fetch(req, env) {
    const url = new URL(req.url), h = cors(env, req), origin = req.headers.get('Origin');
    if (req.method === 'OPTIONS') return new Response(null, { status: origin && !h['Access-Control-Allow-Origin'] ? 403 : 204, headers: h });
    if (origin && !h['Access-Control-Allow-Origin']) return json({ error: 'origin', message: '허용되지 않은 주소예요' }, 403, h);
    const fn = routes[req.method + ' ' + url.pathname];
    if (!fn) return json({ error: 'notfound', message: '없는 주소예요' }, 404, h);
    try { return json(await fn(env, req, url), 200, h); }
    catch (e) {
      if (e instanceof HttpError) return json({ error: e.code, message: e.message }, e.status, h);
      console.error(e && e.stack || e);
      return json({ error: 'server', message: '서버 오류예요. 잠시 뒤 다시 해 주세요' }, 500, h);
    }
  }
};
