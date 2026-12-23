/* 실시간 서버 시험: 여러 사람이 동시에 붙어서 고치기 — node live/test/live.test.mjs <주소>
 * (시험용 계정 서버: usertoken1. 루나=주인·쓰기 · 2 모모 쓰기 · 3 키키 보기만 · 4 보리 부대 없음 · 앨범 1=쓰기 2·3=보기 4=숨김) */
import http from 'node:http'; import crypto from 'node:crypto'; import net from 'node:net';
const U = new URL(process.argv[2] || 'http://127.0.0.1:8799'), OR = 'http://localhost:8765'; let ok = 0, ng = 0;
const T = (c, m) => { if (c) ok++; else { ng++; console.log('✗', m); } }, tok = n => `usertoken${n}.signature00`, wait = ms => new Promise(r => setTimeout(r, ms));
// Origin 을 넣어야 해서 작은 WebSocket 손님을 직접 씀
function ws(path, pr, origin = OR) {
  return new Promise(res => {
    const s = net.connect(+U.port, U.hostname), key = crypto.randomBytes(16).toString('base64'), o = { in: [], st: 0, open: false }; let buf = Buffer.alloc(0);
    s.on('connect', () => s.write(`GET ${path} HTTP/1.1\r\nHost: ${U.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Protocol: ${pr}\r\n${origin ? 'Origin: ' + origin + '\r\n' : ''}\r\n`));
    o.raw = t => { const b = Buffer.from(t), h = b.length < 126 ? Buffer.from([0x81, 0x80 | b.length]) : Buffer.from([0x81, 0x80 | 126, b.length >> 8, b.length & 255]); s.write(Buffer.concat([h, Buffer.alloc(4), b])); };
    o.send = j => o.raw(JSON.stringify(j)); o.end = () => s.destroy(); o.n = 0; o.op = op => { o.send({ t: 'op', n: ++o.n, op }); return o.n; };
    o.last = t => [...o.in].reverse().find(m => m.t === t);
    s.on('error', () => res(o)); s.on('close', () => { o.closed = true; res(o); });
    s.on('data', d => { buf = Buffer.concat([buf, d]);
      if (!o.open) { const i = buf.indexOf('\r\n\r\n'); if (i < 0) return; o.st = +buf.toString('latin1', 9, 12); buf = buf.subarray(i + 4); if (o.st !== 101) return res(o); o.open = true; res(o); }
      for (;;) { if (buf.length < 2) return; let l = buf[1] & 127, h = 2; if (l === 126) { if (buf.length < 4) return; l = buf.readUInt16BE(2); h = 4; } else if (l === 127) { if (buf.length < 10) return; l = Number(buf.readBigUInt64BE(2)); h = 10; } if (buf.length < h + l) return;
        const op = buf[0] & 15, t = buf.toString('utf8', h, h + l); buf = buf.subarray(h + l); if (op === 1) { if (t === 'pong') o.pong = 1; else o.in.push(JSON.parse(t)); } if (op === 8) { o.closed = true; s.end(); } } });
  });
}
T((await ws('/make', 'jam')).st === 401, '로그인 없이는 표에 못 들어감'); T((await ws('/make', 'jam, nope')).st === 401, '이상한 표'); T((await ws('/make', 'jam, usertoken9.signature00')).st === 401, '모르는 사람');
T((await ws('/make', 'jam, ' + tok(4))).st === 403, '부대 없는 사람'); T((await ws('/make', 'jam, ' + tok(1), 'https://evil.example')).st === 403, '다른 사이트에서'); T((await ws('/make', 'jam, ' + tok(1), '')).st === 403, '사이트 표시 없음');
const A = await ws('/make', 'jam, ' + tok(1)), B = await ws('/make', 'jam, ' + tok(2)), C = await ws('/make', 'jam, ' + tok(3)); await wait(200);
T(A.open && B.open && C.open, '셋이 들어감'); A.op({ o: 'clr' }); await wait(150);
T(A.last('who').who.length === 3, '보는 사람 셋'); T(C.last('all').w === 0 && B.last('all').w === 1, '보기만 / 쓰기');
A.op({ o: 'p', i: 23903, d: 2 }); await wait(100); T(B.last('ch').ch.p[23903] === 2 && C.last('ch').ch.p[23903] === 2 && B.last('ch').by === '루나', '부품이 다른 사람에게');
// 같은 칸을 동시에: 먼저 온 사람만
A.op({ o: 'w', i: 5094, k: 0, c: 0, w: '루나' }); B.op({ o: 'w', i: 5094, k: 0, c: 0, w: '모모' }); await wait(200);
const loser = [A, B].find(x => x.last('no')); T(loser && loser.last('no').e === 'taken' && loser.last('no').ch.a[5094].length === 1, '동시에 맡으면 한 사람만');
// 여러 칸을 한꺼번에: 하나도 안 잃어버림
for (let i = 1; i <= 40; i++) (i % 2 ? A : B).op({ o: 'w', i: 100 + i, k: 0, c: 0, w: i % 2 ? '루나' : '모모' }); await wait(500);
for (let i = 1; i <= 40; i++) (i % 2 ? B : A).op({ o: 'd', i: 100 + i, k: 1, v: i }); await wait(600);
const D = await ws('/make', 'jam, ' + tok(2)); await wait(200); const s = D.last('all').s; T(Array.from({ length: 40 }, (_, i) => i + 1).every(i => s.a[100 + i] && s.a[100 + i][0].d === i && s.a[100 + i][0].w === (i % 2 ? '루나' : '모모')), '40칸 동시에 고쳐도 그대로');
C.op({ o: 'p', i: 1, d: 1 }); await wait(100); T(C.last('no').e === 'view', '보기만은 못 고침');
B.send({ t: 'ed', k: '101.1.d' }); await wait(100); T(A.last('ed').k === '101.1.d' && A.last('ed').n === '모모', '고치는 칸 표시');
let t0 = Date.now(), L = []; for (let i = 0; i < 20; i++) { const n = C.in.length, t = performance.now(); A.op({ o: 'd', i: 101, k: 1, v: i }); while (C.in.length === n) await wait(1); L.push(performance.now() - t); } L.sort((a, b) => a - b); console.log('다른 사람 화면까지', L[10].toFixed(1) + 'ms (가운데) ·', L[19].toFixed(1) + 'ms (가장 늦은 것) · 이 컴퓨터 안에서');
for (const bad of [{ o: 'p', i: -1, d: 1 }, { o: 'p', i: 1.5, d: 1 }, { o: 'd', i: 101, k: 1, v: -3 }, { o: 'd', i: 101, k: 1, v: 1e9 }, { o: 'x' }, null, { o: 'w', i: 5, k: 0, c: 0, w: '<b>' + ' '.repeat(3) }]) A.op(bad); A.raw('{{{'); A.raw('x'.repeat(5000)); await wait(200); T(!A.closed, '이상한 말을 해도 안 죽음'); T((A.last('no') || {}).e === 'bad' || A.in.filter(m => m.t === 'no').length >= 5, '이상한 말은 거절');
A.raw('ping'); await wait(100); T(A.pong, 'ping → pong');
B.op({ o: 'clr' }); await wait(150); T(!Object.keys(A.last('ch').ch.p).some(k => A.last('ch').ch.p[k]) && A.last('ch').bak, '비우기'); A.op({ o: 'undo' }); await wait(200); T(B.last('all').s.p[23903] === 2 && Object.keys(B.last('all').s.a).length >= 41, '되돌리기');
B.end(); await wait(250); T(A.last('who').who.length === 3 && A.last('who').who.every(x => x), '나가면 명단에서 빠짐');
for (let i = 0; i < 180; i++) D.op({ o: 'h', i: 7, h: i % 2 ? 'b' : '' }); await wait(500); T(D.closed, '너무 많이 보내면 끊음');
// 접속 중인 사람
const O = await ws('/lobby', 'jam, ' + tok(1)), M = await ws('/lobby', 'jam, ' + tok(2)), G = await ws('/lobby', 'jam'); await wait(200); M.send({ t: 'at', s: '잠수함' }); G.send({ t: 'at', s: '공략일지' }); await wait(200);
const w = O.last('who').who; T(w.length === 3 && w.find(x => x.n === '모모').s === '잠수함' && w.find(x => !x.i).s === '공략일지', '주인이 명단을 봄'); T(!M.in.length && !G.in.length, '주인이 아니면 아무것도 안 받음');
G.end(); await wait(250); T(O.last('who').who.length === 2, '손님이 나가면 빠짐');
// 연말 앨범: 커서 · 새 글 신호
T((await ws('/album', 'jam')).st === 401, '앨범: 로그인 필요'); T((await ws('/album', 'jam, ' + tok(4))).st === 403, '앨범: 권한 없으면 못 들어감');
const X = await ws('/album', 'jam, ' + tok(1)), Y = await ws('/album', 'jam, ' + tok(3)); await wait(200); T(X.last('who').who.length === 2, '앨범: 둘이 보는 중');
Y.send({ t: 'c', s: 'tl', x: 5000, y: 120 }); Y.send({ t: 'c', s: '<b>', x: 1, y: 1 }); Y.send({ t: 'c', s: 'tl', x: 1e6, y: 1 }); Y.send({ t: 'new', y: 2026 }); await wait(150);
T(X.in.filter(m => m.t === 'c').length === 1 && X.last('c').x === 5000, '앨범: 커서가 보임 · 이상한 자리는 버림'); T(!X.last('new'), '앨범: 보기만인 사람은 새 글 신호를 못 냄'); X.send({ t: 'new', y: 2026 }); await wait(100); T(Y.last('new') && Y.last('new').n === '루나', '앨범: 새 글 신호'); T(!X.in.some(m => m.t === 'c' && m.c === X.last('all').me), '앨범: 내 커서는 나한테 안 옴');
[A, C, D, O, M, X, Y].forEach(x => x.end()); console.log(`통과 ${ok} · 실패 ${ng}`); process.exit(ng ? 1 : 0);
