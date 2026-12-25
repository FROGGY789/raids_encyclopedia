/* 잼건 실시간 서버 (Cloudflare Workers + Durable Objects · 무료 플랜)
 *  GET  /            살아 있는지
 *  WS   /make        잠수함 제작 표 — 부대마다 한 방 (로그인 · 부대원 · 권한 sub.make)
 *  WS   /album       연말 앨범 — 서로의 커서 · 「새로 올라왔어요」 신호만 (내용은 계정 서버가 권한을 보고 줌)
 *  WS   /lobby       접속 중인 사람 — 주인(owner)에게만 명단을 보냄 · 손님은 수만 셈
 *  로그인 표는 WebSocket 하위 규약 칸으로 받음: new WebSocket(url, ['jam', 표]) → 계정 서버(AUTH)의 GET /api/live 로 확인
 *  쉬는 연결은 잠재워 둠 (Hibernation) — 'ping' 에는 깨지 않고 'pong' */
import { DurableObject } from 'cloudflare:workers';
import { smNew, smOp, smInt } from './core.js';

const okOrigin = o => !!o && (/^https:\/\/(froggy789\.github\.io|(www\.)?serendipedia\.com)$/i.test(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o));
const J = JSON.stringify;
const parse = m => { if (typeof m !== 'string' || m.length > 2000) return null; try { const j = JSON.parse(m); return j && typeof j === 'object' && !Array.isArray(j) ? j : null; } catch (e) { return null; } };
const send = (ws, o) => { try { ws.send(typeof o === 'string' ? o : J(o)); } catch (e) {} };
const no = (s, m) => new Response(m, { status: s });

export default {
  async fetch(req, env) {
    const url = new URL(req.url), o = req.headers.get('Origin');
    if (url.pathname === '/') return new Response(J({ ok: 1 }), { headers: Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, okOrigin(o) ? { 'Access-Control-Allow-Origin': o, 'Vary': 'Origin' } : {}) });
    if (!['/make', '/lobby', '/album'].includes(url.pathname)) return no(404, 'not found');
    if ((req.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return no(426, 'websocket only');
    if (!okOrigin(o) || (/^http:/.test(o) && /\.workers\.dev$/.test(url.hostname))) return no(403, 'origin'); // 진짜 서버에는 시험용 localhost 가 못 붙음 (접속자 수가 부풀지 않게)
    const pr = (req.headers.get('Sec-WebSocket-Protocol') || '').split(',').map(x => x.trim());
    if (pr[0] !== 'jam') return no(400, 'protocol');
    let me = null;
    if (pr[1]) {
      if (!/^[A-Za-z0-9_-]{8,600}\.[A-Za-z0-9_-]{8,200}$/.test(pr[1])) return no(401, 'token');
      const r = await env.AUTH.fetch('https://auth/api/live', { headers: { Authorization: 'Bearer ' + pr[1], Origin: o } });
      if (!r.ok) return no(r.status === 403 ? 403 : 401, 'auth');
      me = await r.json();
    }
    const H = new Headers({ Upgrade: 'websocket' });
    if (url.pathname === '/lobby') {
      H.set('X-Jam', encodeURIComponent(J(me ? { i: me.u.id, n: me.u.nick, o: me.u.owner ? 1 : 0 } : { i: 0, n: '', o: 0 })));
      return env.LOBBY.get(env.LOBBY.idFromName('all')).fetch('https://do/', { headers: H });
    }
    if (!me) return no(401, 'login');
    if (url.pathname === '/album') {
      if (me.alb !== 'v' && me.alb !== 'w') return no(403, 'no album');
      H.set('X-Jam', encodeURIComponent(J({ i: me.u.id, n: me.u.nick, w: me.alb === 'w' ? 1 : 0 })));
      return env.ALBUM.get(env.ALBUM.idFromName('all')).fetch('https://do/', { headers: H });
    }
    if (!me.fc || (me.make !== 'v' && me.make !== 'w')) return no(403, 'no board');
    H.set('X-Jam', encodeURIComponent(J({ i: me.u.id, n: me.u.nick, w: me.make === 'w' ? 1 : 0 })));
    return env.BOARD.get(env.BOARD.idFromName('fc:' + me.fc.id)).fetch('https://do/', { headers: H });
  }
};

class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.cnt = new WeakMap(); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  accept(req, max, extra) {
    const u = JSON.parse(decodeURIComponent(req.headers.get('X-Jam')));
    if (this.ctx.getWebSockets().length >= max) return no(503, 'full');
    const p = new WebSocketPair(), ws = p[1];
    this.ctx.acceptWebSocket(ws);
    const at = Object.assign({ c: crypto.randomUUID().slice(0, 8) }, u, extra); ws.serializeAttachment(at);
    this.hello(ws, at);
    return new Response(null, { status: 101, webSocket: p[0], headers: { 'Sec-WebSocket-Protocol': 'jam' } });
  }
  // 한 연결이 10초에 160번 넘게 보내면 끊음
  busy(ws) { const t = Date.now(); let b = this.cnt.get(ws); if (!b || t - b.t > 10000) this.cnt.set(ws, b = { t, n: 0 }); if (++b.n > 160) { try { ws.close(1008, 'slow down'); } catch (e) {} return true; } return false; }
  webSocketError(ws) { this.webSocketClose(ws); }
}

/* ---------- 잠수함 제작 표 (부대마다 하나) ---------- */
export class Board extends Room {
  constructor(ctx, env) {
    super(ctx, env); this.s = null; this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
  }
  fetch(req) { return this.accept(req, 200, { k: '' }); }
  S() {
    if (this.s) return this.s;
    const s = smNew(); for (const r of this.sql.exec("SELECT k, v FROM kv WHERE k GLOB '[pah]:*'")) s[r.k[0]][r.k.slice(2)] = JSON.parse(r.v);
    return (this.s = s);
  }
  put(ch) {
    for (const f of ['p', 'a', 'h']) if (ch[f]) for (const i in ch[f]) {
      const k = f + ':' + i, v = ch[f][i];
      if (v === null) this.sql.exec('DELETE FROM kv WHERE k = ?', k); else this.sql.exec('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, J(v));
    }
  }
  hasBak() { return [...this.sql.exec("SELECT 1 AS x FROM kv WHERE k = 'bak'")].length > 0; }
  who(skip) { return this.ctx.getWebSockets().filter(w => w !== skip).map(w => w.deserializeAttachment()).filter(Boolean).map(a => ({ c: a.c, n: a.n, k: a.k })); }
  all(o, skip) { const m = J(o); for (const w of this.ctx.getWebSockets()) if (w !== skip) send(w, m); }
  hello(ws, at) { send(ws, { t: 'all', s: this.S(), who: this.who(), me: at.c, w: at.w, bak: this.hasBak() ? 1 : 0 }); this.all({ t: 'who', who: this.who() }, ws); }
  webSocketMessage(ws, m) {
    const at = ws.deserializeAttachment(), j = parse(m); if (!at || this.busy(ws) || !j) return;
    if (j.t === 'ed') { // 고치는 칸
      const k = typeof j.k === 'string' && /^[0-9.wdn]{0,24}$/.test(j.k) ? j.k : ''; if (k !== at.k) { at.k = at.w ? k : ''; ws.serializeAttachment(at); this.all({ t: 'ed', c: at.c, n: at.n, k: at.k }, ws); }
    } else if (j.t === 'op' && smInt(j.n, 0, 1e9)) {
      if (!at.w) send(ws, { t: 'no', n: j.n, e: 'view' });
      else if (j.op && j.op.o === 'undo') {
        const r = [...this.sql.exec("SELECT v FROM kv WHERE k = 'bak'")][0];
        if (!r) send(ws, { t: 'no', n: j.n, e: 'bad' });
        else { const old = JSON.parse(r.v); this.ctx.storage.transactionSync(() => { this.sql.exec('DELETE FROM kv'); this.put(old); }); this.s = null; this.all({ t: 'all', s: this.S(), who: this.who(), bak: 0, by: at.n }); }
      } else {
        const S = this.S(), bak = j.op && j.op.o === 'clr' ? J(S) : '', r = smOp(S, j.op);
        if (r.e) send(ws, { t: 'no', n: j.n, e: r.e, ch: r.a ? { a: r.a } : undefined });
        else {
          this.ctx.storage.transactionSync(() => { this.put(r); if (bak) this.sql.exec("INSERT INTO kv (k, v) VALUES ('bak', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", bak); });
          const o = { t: 'ch', ch: r, by: at.n, c: at.c }; if (bak) o.bak = 1; this.all(o, ws); send(ws, Object.assign({ n: j.n }, o));
        }
      }
    }
  }
  webSocketClose(ws) { this.all({ t: 'who', who: this.who(ws) }, ws); }
}

/* ---------- 접속 중인 사람 (주인만 봄) ---------- */
export class Lobby extends Room {
  fetch(req) { return this.accept(req, 1500, { s: '', t: Date.now(), h: 0 }); }
  list(skip) { return this.ctx.getWebSockets().filter(w => w !== skip).map(w => w.deserializeAttachment()).filter(Boolean).map(a => ({ c: a.c, i: a.i, n: a.n, s: a.s, t: a.t, h: a.h })); }
  tell(skip) { let m = ''; for (const w of this.ctx.getWebSockets()) { if (w === skip) continue; const a = w.deserializeAttachment(); if (a && a.o) send(w, m || (m = J({ t: 'who', now: Date.now(), who: this.list(skip) }))); } }
  hello() { this.tell(); }
  webSocketMessage(ws, m) {
    const at = ws.deserializeAttachment(), j = parse(m); if (!at || this.busy(ws)) return;
    if (j && j.t === 'at') {
      const s = typeof j.s === 'string' ? j.s.replace(/[\u0000-\u001f<>"&]/g, '').slice(0, 40) : '', h = j.h ? 1 : 0;
      if (s !== at.s || h !== at.h) { at.s = s; at.h = h; ws.serializeAttachment(at); this.tell(); }
    }
  }
  webSocketClose(ws) { this.tell(ws); }
}

/* ---------- 연말 앨범: 서로의 커서 · 새 글 신호 (내용은 저장하지 않음) ---------- */
export class Album extends Room {
  fetch(req) { return this.accept(req, 100, {}); }
  who(skip) { return this.ctx.getWebSockets().filter(w => w !== skip).map(w => w.deserializeAttachment()).filter(Boolean).map(a => ({ c: a.c, i: a.i, n: a.n })); }
  all(o, skip) { const m = J(o); for (const w of this.ctx.getWebSockets()) if (w !== skip) send(w, m); }
  hello(ws, at) { send(ws, { t: 'all', me: at.c, who: this.who() }); this.all({ t: 'who', who: this.who() }, ws); }
  webSocketMessage(ws, m) {
    const at = ws.deserializeAttachment(), j = parse(m); if (!at || this.busy(ws) || !j) return;
    // 자리: s = 구간 이름 · x, y = 그 구간 안에서 0~10000 · p = 누름
    if (j.t === 'c' && smInt(j.x, 0, 10000) && smInt(j.y, 0, 10000) && typeof j.s === 'string' && /^[a-z0-9-]{1,40}$/.test(j.s)) this.all({ t: 'c', c: at.c, s: j.s, x: j.x, y: j.y, p: j.p ? 1 : 0 }, ws);
    else if (j.t === 'off') this.all({ t: 'off', c: at.c }, ws);
    else if (j.t === 'new' && at.w && smInt(j.y, 2020, 2100)) this.all({ t: 'new', y: j.y, n: at.n }, ws);
  }
  webSocketClose(ws) { this.all({ t: 'who', who: this.who(ws) }, ws); }
}
