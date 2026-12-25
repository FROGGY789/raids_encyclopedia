// center-audit.js 가 여는 화면 가운데, 입구에서 바로 못 여는 것들 (가짜 자료 · 가짜 계정으로만 · 진짜 서버로는 아무것도 안 감)
//   화면 = { init(페이지, 묶음) 열기 전에 한 번 · open(페이지, 주소, 보통 여는 법) }
const path = require('path');
const NM = ['호빵', '귤', '솔방울', '유자차', '루돌프', '붕어빵', '군밤', '눈사람'], JB = ['전사', '나이트', '백마도사', '학자', '몽크', '용기사', '음유시인', '흑마도사'];
const now = Date.now(), day = 864e5;
// 계정 서버 흉내: 권한 전부 켜진 사람 · 주인이면 관리 화면까지
const account = o => async (p, ctx) => {
  const W = await import(path.resolve(__dirname, '../worker/src/index.js')); const all = {}; W.LEAVES.forEach(k => { all[k] = 'w'; });
  const G = [{ id: 'fk1', name: '귤공대' }, { id: 'fk2', name: '호빵공대' }], K = { fk1: Buffer.alloc(32, 7).toString('base64'), fk2: Buffer.alloc(32, 9).toString('base64') };
  const U = NM.map((n, i) => ({ id: i + 1, nick: n, server: '초코보', owner: i === 0 ? 1 : 0, status: i === 5 ? 'suspended' : 'active', overrides: i === 2 ? 3 : 0, squads: i % 2 ? { fk1: 'member' } : { fk1: 'lead', fk2: 'member' }, raid_name: i === 3 ? '유자' : '', created_at: Math.floor(now / 1000) - i * 86400, last_login: Math.floor(now / 1000) - i * 3600, memo: i ? '공대 신청이에요' : '' }));
  const R = { roles: ['guard', 'sqm', 'sql', 'fcm'], role_ko: { guard: '수호자', sqm: '공대원', sql: '공대장', fcm: '우연 부대원' }, fc_role: 'fcm', fc_only: ['album'], scope_roles: ['sqm', 'sql'], perms: W.PERMS, scope_defs: W.SCOPES || [{ k: 'score', t: '점수', o: [['me', '내 점수만'], ['all', '공대원 전부']], d: ['me', 'all'] }], matrix: W.defaultMatrix(), scopes: W.defaultScopes ? W.defaultScopes() : {}, defaults: W.defaultMatrix(), groups: G };
  const me = { status: 'active', user: { id: 1, nick: '호빵', server: '초코보', owner: o.owner ? 1 : 0 }, perms: all, scopes: { fk1: { score: 'all' } }, squads: { fk1: 'lead', fk2: 'lead' }, squad_keys: K, groups: G, seed_ok: true, prefs: { asked: true } };
  await ctx.route('http://auth.test/**', r => { const q = r.request(), u = new URL(q.url()).pathname, H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, J = x => r.fulfill({ status: 200, headers: H, contentType: 'application/json', body: JSON.stringify(x) });
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: H });
    if (u === '/api/me') return J(me); if (u === '/api/admin/pending') return J({ users: U.slice(1, 4) }); if (u === '/api/admin/roles') return J(R); if (u === '/api/admin/users') return J({ users: U }); if (u === '/api/admin/user') { const x = U[(+new URL(q.url()).searchParams.get('id') || 1) - 1]; return J({ user: x, base: W.defaultMatrix().sqm, overrides: x.overrides ? { 'market.fc': 'h' } : {}, fc: true }); }
    if (u === '/api/admin/fcs') return J({ fcs: [{ id: 'fca', name: '우연', members: [1, 2, 3] }, { id: 'fcb', name: '눈부대', members: [4] }] }); if (u === '/api/admin/reset-password') return J({ temp: 'abcd1234' }); if (u === '/api/admin/overrides') return J({ overrides: { 'market.fc': 'h' } }); if (u === '/api/admin/groups') return J({ squad_keys: K, groups: G, seed_ok: true });
    if (u === '/api/album') { const w = {}; new Function('window', require('fs').readFileSync(path.resolve(__dirname, '../album-demo.js'), 'utf8'))(w); return J(Object.assign({}, w.JAM_ALBUM_DEMO, { can: { ev: 1, set: 1, admin: 1, w: 1 } })); }
    if (u === '/api/fc') return J({ fc: { id: 'fca', name: '우연' }, members: U.slice(0, 3).map(x => ({ id: x.id, nick: x.nick, rs: ['집사하나'], sell: [] })) }); return J({}); });
  await p.addInitScript(s => { window.JAM_AUTH_URL = 'http://auth.test'; sessionStorage.removeItem('jamkeon.guest'); localStorage.removeItem('jamkeon.guest'); if (s) localStorage.setItem('jamkeon.auth', JSON.stringify(s)); }, o.out ? null : { t: 'T1', nick: '호빵', server: '초코보', me });
};
// 가짜 공대 묶음 · 전투 (이름 · 숫자 전부 지어낸 것)
const GC = [[31, 37, 42], [9, 15, 3539], [119, 121, 3568], [17869, 16540, 185], [53, 54, 56], [75, 78, 84], [97, 98, 16495], [141, 152, 3577]];
const PLY = (dur, kill) => NM.map((n, i) => { const casts = [], g = []; for (let t = 500; t < dur; t += 2500) casts.push([t, GC[i][(t / 2500 | 0) % 3], '기술' + (t / 2500 | 0) % 3, 'e']); for (let k = 0; k < dur / 1000; k++) g.push(8000 + (k * 37 % 5) * 900 + i * 500);
  return { id: '100' + i, name: n, job: JB[i], me: i === 0, dps: 9000 + i * 700, dmg: 5e6 + i * 1e5, heal: i === 2 || i === 3 ? 2e6 : 1e4, deaths: !kill && (i === 2 || i === 5) ? [{ t: 9e4 + i * 1e4, by: '화염구' }] : [], casts, taken: [{ n: '화염구', g: 9900, hits: 3, dmg: 9e4, solo: i === 5 }, { n: '번개 날개', g: 9901, hits: 2, dmg: 5e4, solo: false }], debuffs: { '피해 증가': i === 5 ? 2 : 0 }, dab: {}, hab: {}, buffs: [], dbf: i === 5 ? [{ n: '피해 증가', id: 'x', c: 2, b: [[6e4, 9e4]] }] : [], g, th: [], hl: [], maxHp: 160000 }; });
const fight = (i, t, kill) => { const dur = 2e5 + i * 3e4, P = PLY(dur, kill), bc = []; for (let k = 8000; k < dur; k += 9000) bc.push([k, ['화염구', '번개 날개', '유성 낙하'][k / 9000 % 3 | 0], 'begin']);
  return { v: 2, pv: 99, src: 'act', id: 'act-' + t, zin: now - 3 * day, month: new Date(t).toISOString().slice(0, 7), start: t, dur, phases: 1, zone: { id: 733, name: '절 바하무트 토벌전' }, kind: '레이드', ab: {}, ea: [], tu: [], enemies: [{ id: '4000A', name: '트윈타니아', max: 1e7, dmg: 1e6, boss: true }], pos: {}, ec: [], er: [], mk: [], te: [], wm: [], title: '절 바하무트 토벌전 · 트윈타니아', boss: '트윈타니아', bossPct: kill ? 0 : 60 - i * 12, result: kill ? 'kill' : 'wipe', wiped: !kill, me: NM[0], players: P, deaths: P.flatMap(p => p.deaths.map(d => Object.assign({ name: p.name, id: p.id }, d))), bossCasts: bc }; };
const FT = [0, 1, 2, 3, 4].map(i => fight(i, now - 3 * day + i * 9e5, i === 4));
const LIST = [{ k: now - 3 * day, t: now - 3 * day, zone: FT[0].zone.name, day: '12/22', g: 'fk1', ids: FT.map(f => ({ id: f.id, m: f.month, start: f.start, dur: f.dur, pct: f.bossPct, kill: f.result === 'kill' ? 1 : 0, deaths: f.deaths.length, pt: NM.map((n, i) => [n, JB[i]]) })) }];
// 공략 한 편: n 번째 공략을 열고 그 안의 단추(글)를 차례로 누름
const guide = (n, ...t) => ({ open: async (p, b, boot) => { await boot(p); await p.evaluate(() => window.JamHub.go('notes')); await p.waitForTimeout(2500); await p.evaluate(n => { const L = [...document.querySelectorAll('button')].filter(e => /기믹 노트 열기/.test(e.textContent)); (L.at(n) || L[0]).click(); }, n); await p.waitForTimeout(4000);
  for (const x of t) { await p.evaluate(x => { const e = [...document.querySelectorAll('button')].filter(e => e.offsetWidth).find(e => e.textContent.trim() === x); if (e) e.click(); }, x); await p.waitForTimeout(2500); } } });
module.exports = {
  guide: guide(0, '공략 보기'), guideraid: guide(-3, '공략 보기'), guidedrop: guide(0, '공략 보기', '드랍템'), guide3d: guide(0, '공략 보기', '3D로 보기'),
  auth: { init: account({ out: 1 }), open: async (p, b, boot) => { await boot(p); await p.addStyleTag({ content: '.jgate{display:flex!important}' }); await p.evaluate(() => window.JamAuth.need('로그인하면 저장돼요')); await p.waitForTimeout(700); } },
  admin: { init: account({ owner: 1 }), open: async (p, b, boot) => { await boot(p); await p.evaluate(() => window.JamAuth.openAdmin()); await p.waitForTimeout(1200); } },
  review: { init: account({ owner: 1 }), open: async (p, b, boot) => { await boot(p);
    await p.evaluate(async () => { if (window.JamLater) await window.JamLater.need(); }); const K = Buffer.alloc(32, 7).toString('base64');
    if (!p.__fk) { const E = await p.evaluate(async ([L, F, K, G]) => { const V = window.JamVisitor, o = {}; o['sq2-fk1-list.enc'] = await V.encryptWith({ v: 3, list: L, groups: [G], ck: {}, mem: [] }, K); for (const f of F) o[`sq2-fk1-f-${f.id}.enc`] = await V.encryptWith(f, K); return o; }, [LIST, FT, K, { id: 'fk1', name: '귤공대' }]); p.__fk = E; await p.context().route(u => /sq2-fk1-/.test(u.pathname), r => { const n = new URL(r.request().url()).pathname.split('/').pop(); return E[n] ? r.fulfill({ contentType: 'text/plain', body: E[n] }) : r.fulfill({ status: 404, body: '' }); }); }
    await p.evaluate(() => window.JamHub.go('review')); await p.waitForTimeout(2500); } },
  album: { init: account({ owner: 1 }), open: async (p, b, boot) => { await boot(p); await p.evaluate(() => window.JamHub.go('album')); await p.waitForTimeout(2500); } },
  adminpage: { open: async (p, b) => { await p.goto(b + 'admin.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1500); } },
};
