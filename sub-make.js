/* 잠수함 → 🛠️ 잠수함 제작: 부대원이 같이 쓰는 재료 표 (sub.js 가 탭을 처음 열 때 받음 · mount(el, api) / unmount())
 *  부품 × 개수 → 필요한 재료 · 담당자(1차 · 2차 …) · 금고에 넣은 개수 · 아래 이름 탭 = 그 사람이 할 일(캐기 · 구하기 · 만드는 순서)
 *  저장: 실시간 서버(live/ · window.JamRT)의 부대 방 한 벌. 로그인 · 부대 · 서버가 없으면 이 브라우저에만 (화면에 까닭을 적음)
 *  자료: data/sub-make.json (tools/sub-make-build.py) */
(function () {
  'use strict';
  if (window.JamSubMake) return;
  /*core*/
const smInt = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
const smName = w => String(w == null ? '' : w).replace(/[\u0000-\u001f<>"&]/g, '').trim().slice(0, 16);
const smNew = () => ({ p: {}, a: {}, h: {} });
function smOp(S, op) {
  if (!op || typeof op !== 'object') return { e: 'bad' };
  if (op.o === 'clr') { const c = { p: {}, a: {}, h: {} }; for (const f of ['p', 'a', 'h']) for (const i in S[f]) { c[f][i] = null; delete S[f][i]; } return c; }
  const i = op.i; if (!smInt(i, 1, 9999999)) return { e: 'bad' };
  if (op.o === 'p') {
    if (!smInt(op.d, -99, 99) || !op.d) return { e: 'bad' };
    if (!S.p[i] && Object.keys(S.p).length >= 60) return { e: 'many' };
    const n = Math.max(0, Math.min(99, (S.p[i] || 0) + op.d)); if (n) S.p[i] = n; else delete S.p[i];
    return { p: { [i]: n || null } };
  }
  if (op.o === 'h') { if (op.h === 'b') { if (!S.h[i] && Object.keys(S.h).length >= 400) return { e: 'many' }; S.h[i] = 'b'; } else delete S.h[i]; return { h: { [i]: S.h[i] || null } }; }
  if (op.o === 'w') {
    const w = smName(op.w), L = S.a[i] || [];
    if (!op.k) {
      if (!w) return { e: 'bad' };
      if (op.c !== L.length) return { e: 'taken', a: { [i]: L.length ? L : null } }; // 그 사이 다른 사람이 먼저 맡음
      if (L.length >= 9 || (!S.a[i] && Object.keys(S.a).length >= 400)) return { e: 'many' };
      S.a[i] = L.concat({ i: L.reduce((m, x) => Math.max(m, x.i), 0) + 1, w, d: 0 });
    } else {
      const x = L.find(x => x.i === op.k); if (!x) return { e: 'gone', a: { [i]: L.length ? L : null } };
      if (w) x.w = w; else if (x.d) x.w = ''; else { S.a[i] = L.filter(y => y !== x); if (!S.a[i].length) delete S.a[i]; } // 넣은 개수가 있으면 개수는 남김
    }
    return { a: { [i]: S.a[i] || null } };
  }
  if (op.o === 'd') {
    if (!smInt(op.v, 0, 99999)) return { e: 'bad' };
    const x = (S.a[i] || []).find(x => x.i === op.k); if (!x) return { e: 'gone', a: { [i]: S.a[i] || null } };
    x.d = op.v; if (!x.w && !x.d) { S.a[i] = S.a[i].filter(y => y !== x); if (!S.a[i].length) delete S.a[i]; }
    return { a: { [i]: S.a[i] || null } };
  }
  return { e: 'bad' };
}
/*/core*/
  const VER = (document.currentScript && (document.currentScript.src.match(/v=([^&]+)/) || [])[1]) || '', LK = 'jamkeon.submake', VK = 'jamkeon.submake.ui';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const N = n => Math.round(n).toLocaleString('ko-KR');
  const JB = ['목수', '대장장이', '갑주제작사', '보석공예가', '가죽공예가', '재봉사', '연금술사', '요리사'];
  const COL = ['#6d4fe0', '#c8466f', '#14806a', '#a8620c', '#2b6cb8', '#a344b8', '#4f7a1c', '#b8481f', '#0f7f96', '#7a5a45'];
  const STX = ['', '담당 구해요', '모으는 중', '이어받을 사람 구해요', '다 모음'], SCL = ['', 'no', 'go', 'gd', 'ok'];
  let D = null, dP = null, A = null, el = null, root = null, pop = null, S = null;
  let con = { st: 'off', w: 1, why: '', who: [], me: '', fc: null, nick: '', bak: 0 }, sock = null, ses = 0;
  let V = (() => { let j = null; try { j = JSON.parse(localStorage.getItem(VK) || 'null'); } catch (e) {} return Object.assign({ tab: '*', g: '', b: '*' }, j && typeof j === 'object' ? j : {}); })();
  const saveV = () => { try { localStorage.setItem(VK, JSON.stringify({ tab: V.tab, g: V.g, b: V.b })); } catch (e) {} };
  let opn = new Set(), hot = {}, clr = 0, PR = new Map(), prSt = '', prT = 0, tick = 0;

  /* ---------- 자료 ---------- */
  function load() { return dP || (dP = fetch('./data/sub-make.json?v=' + VER).then(r => { if (!r.ok) throw new Error('응답 ' + r.status); return r.json(); }).then(j => { D = j; D.pm = {}; j.P.forEach(p => { D.pm[p[0]] = p; }); return j; }, e => { dP = null; throw e; })); }
  const img = (i, c) => { const o = D.I[i] || (D.pm[i] && { i: D.pm[i][2] }) || { i: 0 }; return `<img class="k-ic${c ? ' k-' + c : ''}" alt="" loading="lazy" decoding="async" src="${A.icon(o.i)}">`; };
  const nm = i => (D.I[i] || {}).n || (D.pm[i] || [])[1] || '';
  const bk = b => (D.B[b] || [''])[0]; // 목수의 비전서: 제1권
  const jobs = i => { const L = (D.I[i] || {}).j; if (!L) return []; const by = new Map(); L.forEach(j => { const k = j[1]; if (!by.has(k)) by.set(k, []); by.get(k).push(JB[j[0]]); }); return [...by].map(([l, a]) => `${a.join('·')} ${l}`); };
  const books = i => [...new Set(((D.I[i] || {}).j || []).map(j => j[2]).filter(Boolean))];
  const bookH = i => { const B = books(i), all = ((D.I[i] || {}).j || []).length; return B.length ? `<span class="k-bks">${B.map(b => { const x = D.B[b]; return `<span class="k-p k-bk" title="${esc(x[0])} · ${esc(x[1])} ${x[2]}개로 교환 · ${esc(x[3])} ${esc(x[4])}">📕 ${esc(x[0])}</span>`; }).join(all > 1 && B.length > 1 ? '<i class="k-or">또는</i>' : '')}</span>` : ''; };

  /* ---------- 셈 ---------- */
  const need = () => { const t = {}; Object.keys(S.p).forEach(p => { const x = D.pm[p]; if (x) for (const k in x[5]) t[k] = (t[k] || 0) + x[5][k] * S.p[p]; }); return t; };
  const got = i => (S.a[i] || []).reduce((s, x) => s + x.d, 0);
  function rows() { const t = need(), o = []; Object.keys(D.I).forEach(i => { if (!t[i]) return; const L = S.a[i] || [], g = got(i), n = t[i], l = L[L.length - 1]; o.push({ i: +i, n, g: Math.min(g, n), r: Math.max(0, n - g), L, s: g >= n ? 4 : !L.length ? 1 : l.d > 0 || !l.w ? 3 : 2 }); }); return o; }
  const cur = r => r.L.length ? r.L[r.L.length - 1] : null;
  const crew = R => { const c = new Map(); R.forEach(r => r.L.forEach(x => { if (x.w) { const v = c.get(x.w) || [0, 0]; v[1]++; if (r.r > 0 && cur(r) === x) v[0]++; c.set(x.w, v); } })); return c; };
  const best = i => { const o = D.I[i], q = PR.get(+i), a = []; if (o.v) a.push([o.v[0], 0]); if (q && q.p) a.push([q.p, 1, q.w]); a.sort((x, y) => x[0] - y[0]); return a[0] || null; };
  /* 할 일: 만들 것은 끝까지 풀고, 캘 수 있는 것 · 구할 것으로 나눔. 한 번에 여러 개 나오는 재료는 모아서 한 번에 셈 */
  function plan(who, R) {
    const mine = R.filter(r => r.r > 0 && cur(r) && cur(r).w === who), q = {}, dep = {}, make = [], buy = [], ga = {};
    const dp = (i, d, seen) => { dep[i] = Math.max(dep[i] || 0, d); const o = D.I[i]; if (o.s && S.h[i] !== 'b' && d < 12) o.s.forEach(x => dp(x[0], d + 1)); };
    mine.forEach(r => { q[r.i] = (q[r.i] || 0) + r.r; dp(r.i, 0); });
    Object.keys(dep).sort((a, b) => dep[a] - dep[b]).forEach(i => { const n = q[i], o = D.I[i]; if (!n) return; if (o.s && S.h[i] !== 'b') { const c = Math.ceil(n / (o.y || 1)); make.push({ i: +i, q: n, d: dep[i] }); o.s.forEach(([k, m]) => { q[k] = (q[k] || 0) + m * c; }); } });
    Object.keys(dep).forEach(i => { const o = D.I[i], n = q[i]; if (!n || make.some(m => m.i === +i)) return; if (o.g && S.h[i] !== 'b') { const z = o.g[0][0]; (ga[z] = ga[z] || []).push({ i: +i, q: n }); } else buy.push({ i: +i, q: n }); });
    make.sort((a, b) => b.d - a.d || a.i - b.i);
    return { mine, make, buy, ga };
  }

  /* ---------- 저장 · 실시간 ---------- */
  const lsave = () => { try { localStorage.setItem(LK, JSON.stringify(S)); } catch (e) { A.toast('브라우저 저장 공간이 꽉 차서 못 저장했어요'); } };
  const lload = () => { let j = null; try { j = JSON.parse(localStorage.getItem(LK) || 'null'); } catch (e) {} const s = smNew(); if (j) ['p', 'a', 'h'].forEach(f => { if (j[f] && typeof j[f] === 'object') s[f] = j[f]; }); return s; };
  const merge = ch => { ['p', 'a', 'h'].forEach(f => { if (ch[f]) for (const i in ch[f]) { if (ch[f][i] === null) delete S[f][i]; else S[f][i] = ch[f][i]; } }); };
  let bakL = null, opN = 0;
  const canW = () => con.st === 'loc' || (con.st === 'on' && con.w);
  function op(o) {
    if (con.st === 'on') { if (!con.w) return A.toast('보기만 할 수 있어요 · 고치기 권한이 없어요'); sock.send({ t: 'op', n: ++opN, op: o }); if (o.o === 'undo' || o.o === 'clr') return; const r = smOp(S, o); if (r.e) A.toast(EM[r.e] || EM.bad); draw(); return; }
    if (con.st !== 'loc') return A.toast('다시 잇는 중이라 지금은 못 고쳐요');
    if (o.o === 'undo') { if (bakL) { S = bakL; bakL = null; con.bak = 0; } }
    else { if (o.o === 'clr') { bakL = JSON.parse(JSON.stringify(S)); con.bak = 1; } const r = smOp(S, o); if (r.e) A.toast(EM[r.e] || EM.bad); }
    lsave(); draw();
  }
  const EM = { bad: '넣을 수 없는 값이에요', many: '더는 넣을 수 없어요', taken: '그 사이 다른 사람이 먼저 맡았어요', gone: '그 사이 이 칸이 지워졌어요', view: '보기만 할 수 있어요 · 고치기 권한이 없어요' };
  const local = why => { con.st = 'loc'; con.why = why; con.w = 1; con.who = []; S = lload(); draw(); };
  const flash = ch => { const by = ch.a || {}; for (const i in by) { hot[i] = (hot[i] || 0) + 1; setTimeout(() => { hot[i]--; if (!hot[i]) delete hot[i]; draw(); }, 1600); } };
  function join() {
    const my = ++ses, AU = window.JamAuth; con = { st: 'wait', w: 0, why: '', who: [], me: '', fc: null, nick: '', bak: 0 };
    if (sock) { sock.close(); sock = null; }
    if (!AU || !AU.active || !AU.user) return local('부대원이랑 같이 쓰려면 사용자 등록이 필요해요');
    con.nick = AU.user.nick || '';
    if (!window.JamRT || !AU.liveMe) return local('실시간 연결 준비 중이에요');
    draw();
    AU.liveMe().then(m => {
      if (my !== ses) return; con.nick = m.u.nick;
      if (m.make === 'h') return local('같이 쓰는 표를 볼 권한이 없어요');
      if (!m.fc) return local('부대에 들어가면 부대원이랑 같이 써요');
      con.fc = m.fc; let fail = 0;
      sock = window.JamRT.open('/make', {
        on(j) {
          if (my !== ses) return;
          if (j.t === 'all') { fail = 0; con.st = 'on'; S = Object.assign(smNew(), j.s); con.who = j.who; con.bak = j.bak; if (j.me) { con.me = j.me; con.w = j.w; } if (j.by) A.toast(`${j.by}님이 되돌렸어요`); draw(); prices(); }
          else if (j.t === 'ch') { merge(j.ch); if (j.bak) con.bak = 1; if (j.c !== con.me) flash(j.ch); draw(); prices(); }
          else if (j.t === 'no') { if (j.ch) merge(j.ch); A.toast(EM[j.e] || EM.bad); draw(); }
          else if (j.t === 'who') { con.who = j.who; draw(); }
          else if (j.t === 'ed') { const x = con.who.find(w => w.c === j.c); if (x) x.k = j.k; draw(); }
        },
        down(was) { if (my !== ses) return; if (was) { con.st = 'cut'; con.who = []; draw(); } else if (++fail >= 3 && con.st === 'wait') { sock.close(); sock = null; local('실시간 서버가 아직 안 켜져 있어요'); } }
      });
    }, e => { if (my !== ses) return; local(e && e.status === 404 ? '계정 서버를 새로 올려야 같이 쓸 수 있어요' : '계정 서버에 못 닿았어요'); });
  }

  /* ---------- 시세 (잠수함 시세 탭과 같은 곳) ---------- */
  function prices() {
    if (!A || !S || prSt === 'load') return; const ids = new Set(), go = (i, d) => { const o = D.I[i]; if (!o) return; if (+i > 19 || !o.v) ids.add(+i); if (o.s && d < 12) o.s.forEach(x => go(x[0], d + 1)); };
    Object.keys(need()).forEach(i => go(i, 0));
    const L = [...ids].filter(i => !PR.has(i) || Date.now() - PR.get(i).t > 6e5); if (!L.length || Date.now() - prT < 4000) return;
    prSt = 'load'; prT = Date.now();
    A.price(L).then(m => { L.forEach(i => { const x = m.get(i); PR.set(i, { t: Date.now(), p: x ? x[1] : 0, w: x ? x[0] : '' }); }); prSt = ''; draw(); }, () => { prSt = 'bad'; draw(); });
  }

  /* ---------- 조각 ---------- */
  const names = () => { const s = new Set(); if (con.nick) s.add(con.nick); if (con.fc) con.fc.m.forEach(x => s.add(x)); Object.values(S.a).forEach(L => L.forEach(x => x.w && s.add(x.w))); con.who.forEach(x => s.add(x.n)); return [...s]; };
  const hue = w => { const L = con.fc ? con.fc.m : []; let i = L.indexOf(w); if (i < 0) { i = 0; for (const c of w) i = (i * 31 + c.charCodeAt(0)) >>> 0; } return COL[i % COL.length]; };
  const av = (w, c) => `<span class="k-av${c ? ' k-' + c : ''}" style="--c:${hue(w)}" title="${esc(w)}">${esc([...w][0] || '?')}</span>`;
  const lock = k => { const x = con.who.find(w => w.k === k && w.c !== con.me); return x ? x.n : ''; };
  const P = (c, t) => `<span class="k-p${c ? ' k-' + c : ''}">${t}</span>`;
  const slot = (r, x, k, ro) => { const wk = `${r.i}.${x ? x.i : 'n'}.w`, dk = x ? `${r.i}.${x.i}.d` : '', lw = lock(wk), ld = dk && lock(dk), many = r.L.length > 1 || k > 0 || (!x && r.L.length);
    return `<span class="k-grp">${many ? `<span class="k-ord">${k + 1}차</span>` : ''}<span class="k-cell w${x && x.w ? '' : ' k-e'}${lw ? ' k-lk' : ''}"${lw ? ` style="--c:${hue(lw)}"` : ''}>${lw ? `<i class="k-flag">${esc(lw)}</i>` : ''}<button type="button" data-a="who" data-i="${r.i}" data-k="${x ? x.i : 0}" data-c="${r.L.length}" data-f="${wk}"${ro ? ' disabled' : ''} aria-label="${esc(nm(r.i))} ${k + 1}차 담당자${x && x.w ? ' ' + esc(x.w) : ' 넣기'}">${x && x.w ? av(x.w, 's') + `<b>${esc(x.w)}</b>` : `<b>${x ? '이름 없음' : ro ? '비어 있음' : '담당자 넣기'}</b>`}</button></span>${x ? dep(r, x, dk, ld, ro, k) : ''}</span>`; };
  const dep = (r, x, dk, ld, ro, k, p) => `<span class="k-cell d${ld ? ' k-lk' : ''}"${ld ? ` style="--c:${hue(ld)}"` : ''}>${ld ? `<i class="k-flag">${esc(ld)} 쓰는 중</i>` : ''}<input inputmode="numeric" autocomplete="off" maxlength="6" data-d="${r.i}.${x.i}" data-ed="${dk}" data-f="${p || ''}${dk}" value="${x.d}"${ro ? ' readonly' : ''} aria-label="${esc(nm(r.i))} ${k + 1}차 금고에 넣은 개수"></span>`;
  const slots = (r, ro) => { const L = r.L.map((x, k) => slot(r, x, k, ro)); if (r.r > 0 && (r.s === 1 || r.s === 3) && r.L.length < 9) L.push(slot(r, null, r.L.length, ro)); return `<div class="k-slots">${L.join('')}</div>`; };
  const bar = r => `<span class="k-mt"><i style="width:${r.g / r.n * 100}%"></i></span>`;
  /* 얻는 곳 한 줄 */
  const xy = a => a[1] || a[2] ? ` X${a[1]} Y${a[2]}` : '';
  const ETM = 175 / 60; // 에오르제아 1시간 = 현실 2분 55초
  const et = g => g[6].map(h => `${h}시~${(h + g[7] / 60) % 24}시`).join(' · ');
  const from = i => { const o = D.I[i], L = [];
    if (o.x) o.x.slice(0, 2).forEach(x => L.push(`교환 · ${esc(x[0])} ${N(x[1])}개 → ${esc(x[3])}${x[4] ? ` (${esc(x[4])}${xy(x.slice(4))})` : ''}`));
    if (o.m) L.push('마물 · ' + o.m.map(m => `${esc(m[0])} (${esc(m[1])})`).join(', '));
    if (o.u) L.push('던전 · ' + o.u.map(esc).join(', '));
    if (o.r) L.push('정선 · ' + o.r.map(esc).join(', '));
    if (o.d) L.push('잠수함 · ' + o.d.map(d => `${esc(d[0])} ${esc(d[1])}`).join(', '));
    return L; };
  const buyLn = (i, q) => { const o = D.I[i], b = best(i); if (!b) return prSt === 'load' ? '장터 시세 받는 중…' : prSt === 'bad' ? '장터 시세를 못 받았어요' : i < 20 ? '장터 · 지금 올라온 게 없어요' : '장터 · 지금 올라온 게 없어요'; return b[1] ? `장터 ${esc(b[2])} · 개당 ${N(b[0])}길` : `상점 · ${esc(o.v[1])} (${esc(o.v[2])}${xy(o.v.slice(2))}) · 개당 ${N(b[0])}길`; };

  /* ---------- 화면 ---------- */
  const ro = () => !canW();
  function headH(R) {
    const n = R.reduce((s, r) => s + r.n, 0), g = R.reduce((s, r) => s + r.g, 0), W = [...new Set(con.who.map(x => x.n))];
    const live = con.st === 'on' ? `<span class="k-lv">${P('live', '<i class="k-dot"></i>실시간')}<span class="k-avs">${W.slice(0, 6).map(w => av(w, 'on')).join('')}</span><span class="k-mu k-nw">${W.length > 1 ? `지금 ${W.length}명이 같이 보는 중` : '지금 나만 보는 중'}</span></span>`
      : con.st === 'loc' ? `<span class="k-lv">${P('gd', '이 브라우저에만 저장')}<span class="k-mu">${window.JamAuth && window.JamAuth.guest && window.JamAuth.needHtml(con.why) || esc(con.why)}</span></span>`
      : `<span class="k-lv">${P('no', con.st === 'cut' ? '끊겼어요 · 다시 잇는 중' : '연결하는 중')}<span class="k-mu">이어지면 고칠 수 있어요</span></span>`;
    return `<div class="k-smh"><h2>잠수함 제작</h2>${R.length ? P('ok', `전체 ${Math.floor(g / n * 100)}%`) + P('', `${R.filter(r => r.s === 4).length} / ${R.length}가지 완료`) : ''}${con.fc && con.st !== 'loc' ? P('', esc(con.fc.name)) : ''}${con.w === 0 && con.st === 'on' ? P('no', '보기만') : ''}<span class="k-sp"></span>${live}</div>`;
  }
  function partsH() {
    const L = Object.keys(S.p).filter(p => D.pm[p]), G = [...new Set(D.P.map(p => p[3]))], g = G.includes(V.g) ? V.g : '실러캔스급', B = ['함체', '함미', '함수', '함교'], r = ro(), O = new Set();
    // 「신」 부품은 기본 부품 1개를 골격으로 바꿔서 씀 → 표에 없으면 같이 담기
    L.forEach(p => Object.keys(D.pm[p][5]).forEach(i => { const x = D.I[i].x; if (!/골격$/.test(D.I[i].n) || !x) return; const b = D.P.find(q => q[1] === x[0][0]); if (b && (S.p[b[0]] || 0) < S.p[p] * D.pm[p][5][i]) O.add(b[0]); }));
    return `<div class="k-parts">${L.map(p => `<span class="k-part">${img(p)}<b>${esc(D.pm[p][1])}</b><span class="k-stp"><button type="button" data-a="pq" data-i="${p}" data-d="-1" data-f="pm${p}"${r ? ' disabled' : ''} aria-label="${esc(D.pm[p][1])} 하나 빼기">−</button><b>${S.p[p]}</b><button type="button" data-a="pq" data-i="${p}" data-d="1" data-f="pp${p}"${r ? ' disabled' : ''} aria-label="${esc(D.pm[p][1])} 하나 더하기">+</button></span></span>`).join('')}
      ${r ? '' : `<span class="k-add"><select data-v="g" data-f="vg" aria-label="부품 급">${G.map(x => `<option${x === g ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select><select data-v="b" data-f="vb" aria-label="부위"><option value="*"${V.b === '*' ? ' selected' : ''}>네 부위 모두</option>${B.map(x => `<option${x === V.b ? ' selected' : ''}>${x}</option>`).join('')}</select><button type="button" class="k-b" data-a="padd" data-f="padd">부품 더하기</button></span>`}
      ${O.size && !r ? `<button type="button" class="k-b k-gd" data-a="base" data-i="${[...O].join(',')}" title="신 부품은 기본 부품을 골격으로 바꿔서 만들어요">기본 부품 ${O.size}가지도 만들어야 해요 · 같이 담기</button>` : ''}
      ${L.length && !r ? `<button type="button" class="k-b k-lt" data-a="clr" data-f="clr">${clr ? '정말 모두 비울까요?' : '모두 비우기'}</button>` : ''}${con.bak && !r ? '<button type="button" class="k-b k-lt" data-a="undo" data-f="undo">비우기 전으로</button>' : ''}</div>`;
  }
  const tree = (i, q, d) => { const o = D.I[i], c = Math.ceil(q / (o.y || 1)); return (o.s || []).map(([k, n]) => { const x = D.I[k], w = x.s ? jobs(k).join(' · ') : x.g ? `${esc(x.g[0][0])}${xy(x.g[0])}${x.g[0][6] ? ` · 시간제 ${et(x.g[0])}` : ''}` : (from(k)[0] || buyLn(k)); return `<div class="k-li k-t${Math.min(d, 4)}">${img(k, 's')}<div class="k-tx"><b>${esc(x.n)}</b><span>${w}</span>${x.s ? bookH(k) : ''}</div><span class="k-q">${N(n * c)}개</span></div>` + (x.s && d < 6 ? tree(k, n * c, d + 1) : ''); }).join(''); };
  function tableH(R) {
    const r = ro(), nar = matchMedia('(max-width:900px)').matches;
    if (!R.length) return `<div class="k-emp">${canW() ? '만들 부품을 더하면 필요한 재료가 여기에 나와요' : con.st === 'on' ? '아직 정한 부품이 없어요' : '표를 불러오는 중이에요'}</div>`;
    const tr = x => { const o = opn.has(x.i), can = !!D.I[x.i].s; return { o, can, nm: `<button type="button" class="k-nm" data-a="open" data-i="${x.i}" data-f="o${x.i}" aria-expanded="${o}"><i class="k-ar${o ? ' k-on' : ''}"></i>${img(x.i)}<b>${esc(nm(x.i))}</b></button>`, sub: o ? `<div class="k-tree"><h4>${x.r ? `남은 ${N(x.r)}개에 드는 재료` : `${N(x.n)}개에 드는 재료`}</h4>${can ? tree(x.i, x.r || x.n, 0) : `<div class="k-li"><div class="k-tx"><span>${from(x.i).concat(buyLn(x.i)).join('<br>')}</span></div></div>`}</div>` : '' }; };
    if (nar) return `<div class="rws">${R.map(x => { const t = tr(x); return `<div class="k-rw k-s${x.s}${hot[x.i] ? ' k-fl' : ''}" data-key="${x.i}"><div class="k-l1">${t.nm}<span class="k-sp"></span>${P(SCL[x.s], x.s === 3 ? '이어받기' : STX[x.s])}</div><div class="k-l2"><span class="k-mu k-nw">${jobs(x.i).join(' · ') || '교환'}</span>${bookH(x.i)}</div><div class="k-l3">${bar(x)}<span class="k-nw"><b>${N(x.g)}</b> / ${N(x.n)}</span></div>${slots(x, r)}${t.sub}</div>`; }).join('')}</div>`;
    return `<div class="k-tw"><table><thead><tr><th>재료</th><th>제작 직업 · 비전서</th><th class="k-r">필요</th><th class="k-y">담당자 · 금고에 넣은 개수</th><th class="k-r">남은 수</th><th>진행</th><th>상태</th></tr></thead><tbody>${R.map(x => { const t = tr(x); return `<tr class="k-s${x.s}${hot[x.i] ? ' k-fl' : ''}" data-key="${x.i}"><td>${t.nm}</td><td><span class="k-jb"><span class="k-nw">${jobs(x.i).join(' · ') || '<span class="k-mu">교환해서 얻어요</span>'}</span>${bookH(x.i)}</span></td><td class="k-r"><b>${N(x.n)}</b></td><td class="k-y">${slots(x, r)}</td><td class="k-r${x.r ? ' k-lft' : ''}">${N(x.r)}</td><td><span class="k-pg">${bar(x)}<span class="k-nw">${Math.floor(x.g / x.n * 100)}%</span></span></td><td>${P(SCL[x.s], STX[x.s])}</td></tr>${t.sub ? `<tr class="k-sub" data-key="s${x.i}"><td colspan="7">${t.sub}</td></tr>` : ''}`; }).join('')}</tbody></table></div>`;
  }
  const how = i => { const b = S.h[i] === 'b', r = ro() ? ' disabled' : '', g = !D.I[i].s; return `<span class="k-how" role="group" aria-label="${esc(nm(i))} 구하는 방법"><button type="button" class="${b ? '' : 'k-on'}" aria-pressed="${!b}" data-a="how" data-i="${i}" data-h="" data-f="hm${i}"${r}>${g ? '캐기' : '만들기'}</button><button type="button" class="${b ? 'k-on' : ''}" aria-pressed="${b}" data-a="how" data-i="${i}" data-h="b" data-f="hb${i}"${r}>사기</button></span>`; };
  function todoH(who, R) {
    const p = plan(who, R), me = who === con.nick, now = Date.now(), done = R.filter(r => r.L.some(x => x.w === who && x.d > 0) && !p.mine.includes(r));
    const zs = Object.keys(p.ga).sort((a, b) => p.ga[b].length - p.ga[a].length), nG = zs.reduce((s, z) => s + p.ga[z].length, 0);
    let sum = 0, miss = 0; const buy = p.buy.map(x => { const b = best(x.i); if (b) sum += b[0] * x.q; else miss++; return Object.assign({ b, c: b ? b[0] * x.q : 0 }, x); }).sort((a, b) => (a.i < 20) - (b.i < 20) || b.c - a.c || a.i - b.i);
    const BK = new Map(); p.make.forEach(m => { const B = books(m.i); if (B.length) { const k = B.join(); (BK.get(k) || BK.set(k, { B, L: [] }).get(k)).L.push(nm(m.i)); } });
    const head = `<div class="k-hd">${av(who, 'l')}<div><h3>${esc(who)}님이 할 일</h3><span class="k-mu">${p.mine.length ? `맡은 재료 ${p.mine.length}가지` : '지금 맡은 재료가 없어요'}${done.length ? ` · 넣은 재료 ${done.length}가지` : ''}</span></div></div>`;
    if (!p.mine.length) return `<div class="k-todo">${head}<div class="k-emp">${me ? '「전체 표」에서 담당자 칸에 이름을 넣으면 여기에 할 일이 나와요' : '맡은 재료가 생기면 여기에 할 일이 나와요'}</div></div>`;
    const mine = p.mine.map(r => { const x = cur(r), k = r.L.length - 1; return `<div class="k-li k-m" data-key="m${r.i}">${img(r.i)}<div class="k-tx"><b>${esc(nm(r.i))}</b><span>${jobs(r.i).join(' · ') || '교환해서 얻어요'} · 앞으로 ${N(r.r)}개</span>${bookH(r.i)}</div>${D.I[r.i].s ? how(r.i) : ''}<span class="k-put k-nw">금고에 ${dep(r, x, `${r.i}.${x.i}.d`, lock(`${r.i}.${x.i}.d`), ro(), k, 'm')}개</span></div>`; }).join('');
    const gH = zs.map(z => `<h4 class="k-z">${esc(z)}</h4>${p.ga[z].map(x => { const o = D.I[x.i], g = o.g[0], w = g[6] ? win(g, now) : null, a = g[6] && A.alarm.has(g[5]); return `<div class="k-li" data-key="g${x.i}">${img(x.i)}<div class="k-tx"><b>${esc(o.n)}</b><span>${esc(o.gj || '')} ${g[4]} ·${xy(g)}${g[3] ? ` · 텔레포 ${esc(g[3])}` : ''}</span>${g[8] ? `<span>${esc(g[8])} 필요</span>` : ''}${g[6] ? `<span class="k-tm">${P(w.open ? 'ok' : 'gd', w.open ? `열려 있어요 · ${w.left} 남음` : `${w.left} 뒤 열려요`)}${P('', `ET ${et(g)}`)}<button type="button" class="k-p k-al${a ? ' k-on' : ''}" data-a="bell" data-i="${x.i}" data-f="bl${x.i}" aria-pressed="${a}">${a ? '알람 켜짐' : '알람 켜기'}</button></span>` : ''}</div><span class="k-q">${N(x.q)}개</span></div>`; }).join('')}`).join('') || '<p class="k-mu">캘 것이 없어요</p>';
    const bH = buy.map(x => `<div class="k-li" data-key="b${x.i}">${img(x.i)}<div class="k-tx"><b>${esc(nm(x.i))}</b><span>${buyLn(x.i, x.q)}</span>${from(x.i).map(t => `<span>${t}</span>`).join('')}${S.h[x.i] === 'b' && (D.I[x.i].s || D.I[x.i].g) ? how(x.i) : ''}</div><span class="k-q">${N(x.q)}개${x.c ? `<small>${N(x.c)}길</small>` : ''}</span></div>`).join('') + (sum ? `<div class="k-li"><div class="k-tx"><b>다 사면</b>${miss ? `<span>시세 없는 ${miss}가지는 빼고 셌어요</span>` : ''}</div><span class="k-q">${N(sum)}길</span></div>` : '') || '<p class="k-mu">살 것이 없어요</p>';
    const mH = p.make.map((x, k) => { const o = D.I[x.i]; return `<div class="k-li" data-key="k${x.i}"><i class="k-num">${k + 1}</i>${img(x.i)}<div class="k-tx"><b>${esc(o.n)}</b><span>${jobs(x.i).join(' · ')}</span>${bookH(x.i)}<span>${o.s.filter(s => s[0] > 19).map(s => esc(nm(s[0]))).join(' · ')}</span>${p.mine.some(r => r.i === x.i) ? '' : how(x.i)}</div><span class="k-q">${N(x.q)}개</span></div>`; }).join('') || '<p class="k-mu">만들 것이 없어요</p>';
    const kH = [...BK.values()].map(({ B, L }) => `<div class="k-li" data-key="v${B.join()}"><span class="k-bi" aria-hidden="true">📕</span><div class="k-tx">${B.map((b, k) => `<b>${k ? '<i class="k-or">또는</i> ' : ''}${esc(bk(b))}</b><span>${esc(D.B[b][1])} ${D.B[b][2]}개로 교환 · ${esc(D.B[b][3])} (${esc(D.B[b][4])} X${D.B[b][5]} Y${D.B[b][6]})</span>`).join('')}<span>${L.map(esc).join(' · ')}</span></div></div>`).join('');
    return `<div class="k-todo">${head}<div class="k-mine">${mine}</div>${kH ? `<section class="k-bkx"><h3>먼저 읽어야 하는 비전서 ${P('', BK.size + '가지')}</h3><div class="k-bkg">${kH}</div></section>` : ''}<div class="k-td3"><section><h3>캐러 갈 곳 ${P('', nG + '가지')}</h3>${gH}</section><section><h3>살 것 · 구할 것 ${P('', buy.length + '가지')}</h3>${bH}</section><section><h3>만드는 순서 ${P('', p.make.length + '가지')}</h3>${mH}</section></div></div>`;
  }
  const win = (g, now) => { const m = now * 144 / 7 / 60000, d0 = Math.floor(m / 1440) * 1440; let b = null; g[6].forEach(h => { for (let k = -1; k < 2; k++) { const s = d0 + k * 1440 + h * 60, e = s + g[7]; if (e > m && (!b || s < b[0])) b = [s, e]; } }); const open = b[0] <= m, n = Math.max(1, Math.ceil((open ? b[1] - m : b[0] - m) * 7 / 144)); return { open, left: n >= 60 ? `${Math.floor(n / 60)}시간 ${n % 60}분` : n + '분' }; };
  function html() {
    if (!S) return `<div class="k-smh"><h2>잠수함 제작</h2></div><div class="k-emp">부대 표에 연결하는 중이에요</div>`;
    const R = rows(), C = crew(R), T = [...new Set([con.nick, ...[...C.keys()].sort((a, b) => a.localeCompare(b, 'ko'))].filter(Boolean))]; if (V.tab !== '*' && !T.includes(V.tab)) V.tab = '*';
    const tabs = `<div class="k-tabs" role="tablist" aria-label="전체 표와 담당자">${[['*', '전체 표']].concat(T.map(w => [w, w])).map(([k, t]) => `<button type="button" role="tab" data-a="tab" data-t="${esc(k)}" data-f="t${esc(k)}" aria-selected="${V.tab === k}" class="${V.tab === k ? 'k-on' : ''}"${k === '*' ? '' : ` style="--c:${hue(k)}"`}>${k === '*' ? '' : av(k, 's')}${esc(t)}${k !== '*' && C.get(k) && C.get(k)[0] ? P('', C.get(k)[0]) : ''}</button>`).join('')}</div>`;
    return headH(R) + partsH() + `<div class="k-sheet${V.tab === '*' ? '' : ' one'}">${V.tab === '*' ? tableH(R) : todoH(V.tab, R)}${tabs}</div>`;
  }
  /* 바뀐 곳만 고쳐 그림: 쓰고 있는 칸 · 스크롤을 건드리지 않음 (같이 쓰는 표라 남이 고칠 때마다 다시 그려짐) */
  function morph(a, b) {
    for (const x of [...a.attributes]) if (!b.hasAttribute(x.name)) a.removeAttribute(x.name);
    for (const x of b.attributes) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
    if (a.tagName === 'INPUT') { if (a !== document.activeElement && a.value !== b.getAttribute('value')) a.value = b.getAttribute('value'); return; }
    if (a.tagName === 'SELECT' && a === document.activeElement) return;
    kids(a, b);
  }
  function kids(a, b) {
    const K = n => n.nodeType === 1 && n.getAttribute('data-key'), old = new Map(); for (const n of a.children) { const k = K(n); if (k) old.set(k, n); }
    let c = a.firstChild;
    for (const n of [...b.childNodes]) {
      const k = K(n); let m = k ? old.get(k) : c;
      if (k && m && m !== c) { a.insertBefore(m, c); } else if (!k && m && K(m)) m = null;
      if (m && m.nodeType === n.nodeType && m.nodeName === n.nodeName) { if (n.nodeType === 1) morph(m, n); else if (m.data !== n.data) m.data = n.data; c = m.nextSibling; }
      else { a.insertBefore(n, c); }
    }
    while (c) { const x = c.nextSibling; c.remove(); c = x; }
  }
  let raf = 0;
  const draw = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; now(); }); };
  function now() { if (!root || !D) return; const t = document.createElement('div'); t.innerHTML = html(); kids(root, t); }

  /* ---------- 담당자 고르기 창 ---------- */
  function openPop(b) {
    closePop(); const i = +b.dataset.i, k = +b.dataset.k, c = +b.dataset.c, x = k && (S.a[i] || []).find(y => y.i === k), me = con.nick, L = names().filter(w => w !== me);
    pop = document.createElement('div'); pop.className = 'smk-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', nm(i) + ' 담당자');
    pop.innerHTML = `${me ? `<button type="button" class="k-me" data-w="${esc(me)}">${av(me)}<b>내가 맡기</b></button>` : ''}<div class="k-ls">${L.map(w => `<button type="button" data-w="${esc(w)}">${av(w, 's')}<b>${esc(w)}</b></button>`).join('')}</div><form><input maxlength="16" placeholder="이름 직접 적기" aria-label="이름 직접 적기" autocomplete="off"><button type="submit">넣기</button></form>${x && x.w ? '<button type="button" class="k-rm" data-w="">담당자 빼기</button>' : ''}`;
    document.body.appendChild(pop); pop.dataset.f = b.dataset.f; place();
    const put = v => { closePop(); op({ o: 'w', i, k, c, w: v }); const f = root.querySelector(`[data-f="${b.dataset.f}"]`); if (f) f.focus({ preventScroll: true }); };
    pop.addEventListener('click', e => { const t = e.target.closest('[data-w]'); if (t) put(t.dataset.w); });
    pop.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const v = smName(pop.querySelector('input').value); if (v) put(v); });
    ed(b.dataset.f); if (matchMedia('(hover:hover)').matches) { const f = pop.querySelector('.k-me') || pop.querySelector('input'); f.focus({ preventScroll: true }); }
  }
  // 누른 칸을 따라다님 (폰에서 글자판이 뜨거나 화면이 밀려도 안 닫힘) · 칸이 화면 밖으로 나가면 닫음
  function place() {
    if (!pop) return; const b = root && root.querySelector(`[data-f="${CSS.escape(pop.dataset.f)}"]`); if (!b) return closePop();
    const r = b.getBoundingClientRect(), v = window.visualViewport, H = v ? v.height : innerHeight, w = pop.offsetWidth, h = pop.offsetHeight; if ((r.bottom < 0 || r.top > innerHeight) && !pop.contains(document.activeElement)) return closePop();
    pop.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left - 6)) + 'px'; pop.style.top = Math.max(8, r.bottom + 6 + h <= H ? r.bottom + 6 : r.top - h - 6 >= 8 ? r.top - h - 6 : H - h - 8) + 'px';
  }
  function closePop() { if (pop) { pop.remove(); pop = null; ed(''); } }
  const ed = k => { if (con.st === 'on' && con.w && sock) sock.send({ t: 'ed', k }); };

  /* ---------- 입력 ---------- */
  function onClick(e) {
    const b = e.target.closest('[data-a]'); if (!b || !root.contains(b) || b.disabled) return; const a = b.dataset.a, i = +b.dataset.i;
    if (a !== 'clr' && clr) { clr = 0; draw(); }
    if (a === 'tab') { V.tab = b.dataset.t; saveV(); draw(); prices(); }
    else if (a === 'open') { opn.has(i) ? opn.delete(i) : opn.add(i); draw(); }
    else if (a === 'who') { pop && pop.dataset.f === b.dataset.f ? closePop() : openPop(b); }
    else if (a === 'pq') { op({ o: 'p', i, d: +b.dataset.d }); prices(); }
    else if (a === 'padd') { const g = root.querySelector('[data-v="g"]').value, x = root.querySelector('[data-v="b"]').value; V.g = g; V.b = x; saveV(); D.P.filter(p => p[3] === g && (x === '*' || p[4] === x)).forEach(p => op({ o: 'p', i: p[0], d: 1 })); prices(); }
    else if (a === 'base') { b.dataset.i.split(',').forEach(x => { let n = 0; Object.keys(S.p).forEach(p => { const m = D.pm[p]; if (m) for (const k in m[5]) if ((D.I[k].x || [[]])[0][0] === D.pm[x][1]) n += m[5][k] * S.p[p]; }); n -= S.p[x] || 0; if (n > 0) op({ o: 'p', i: +x, d: Math.min(99, n) }); }); prices(); }
    else if (a === 'clr') { if (!clr) { clr = 1; setTimeout(() => { clr = 0; draw(); }, 4000); draw(); } else { clr = 0; op({ o: 'clr' }); } }
    else if (a === 'undo') op({ o: 'undo' });
    else if (a === 'how') op({ o: 'h', i, h: b.dataset.h });
    else if (a === 'bell') { const o = D.I[i], g = o.g[0]; A.alarm.toggle({ n: { id: g[5], t: g[6].slice(), up: g[7], z: g[9], x: g[1], y: g[2], kind: g[8] ? 'legendary' : 'unspoiled', items: [{ id: i, ko: o.n, icon: o.i }] }, Z: { [g[9]]: { ko: g[0] } } }).then(on => { A.toast(on ? '알람을 걸었어요 · 오른쪽 위 🔔 에서 바꿀 수 있어요' : '알람을 지웠어요'); draw(); }, () => A.toast('알람을 못 불러왔어요')); }
  }
  function put(t) { // 「+10」 처럼 적으면 지금 개수에 더함 · 필요한 만큼까지만
    const [i, k] = t.dataset.d.split('.').map(Number), L = S.a[i] || [], x = L.find(y => y.i === k); if (!x) return; const s = t.value.replace(/[,\s]/g, ''), m = /^([+-]?)(\d{1,5})$/.exec(s), n = need()[i] || 0, o = got(i) - x.d;
    let v = !s ? 0 : !m ? null : m[1] === '+' ? x.d + +m[2] : m[1] === '-' ? x.d - +m[2] : +m[2]; if (v === null) { t.value = x.d; return A.toast('숫자만 넣을 수 있어요'); }
    const mx = Math.max(0, n - o); if (v > mx) { v = mx; A.toast(`${N(mx)}개까지만 있으면 돼요`); } v = Math.max(0, v); t.value = v; if (v !== x.d) op({ o: 'd', i, k, v });
  }
  const onFocus = e => { const t = e.target; if (t.dataset && t.dataset.ed && !t.readOnly) { ed(t.dataset.ed); setTimeout(() => { if (document.activeElement === t) t.select(); }, 0); sel = t; } };
  let sel = null; const onUp = e => { if (sel && e.target === sel) { e.preventDefault(); sel.select(); } sel = null; }; // 처음 누를 때는 숫자가 통째로 골라지게
  const onBlur = e => { const t = e.target; if (t.dataset && t.dataset.ed) { if (!t.readOnly && canW()) put(t); ed(''); } };
  const onKey = e => { const t = e.target; if (t.dataset && t.dataset.ed) { if (e.key === 'Enter') { const L = [...root.querySelectorAll('input[data-ed]')], n = L[L.indexOf(t) + 1]; t.blur(); if (n && matchMedia('(hover:hover)').matches) n.focus(); } if (e.key === 'Escape') { const x = (S.a[t.dataset.d.split('.')[0]] || []).find(y => y.i === +t.dataset.d.split('.')[1]); t.value = x ? x.d : 0; t.blur(); } } };
  const onChange = e => { const v = e.target.dataset && e.target.dataset.v; if (v) { V[v] = e.target.value; saveV(); } };
  const outDn = e => { if (pop && !pop.contains(e.target) && !(e.target.closest && e.target.closest('[data-a="who"]'))) closePop(); };
  const outKey = e => { if (pop && e.key === 'Escape') { e.stopPropagation(); closePop(); } };
  const re = () => { if (root) join(); }, rs = () => { place(); draw(); };

  function css() {
    if (document.getElementById('smk-css')) return; const s = document.createElement('style'); s.id = 'smk-css'; s.textContent = `
.smk,.smk-pop{--ink:#221d3d;--sub:#6b6585;--line:#e4dff2;--cd:#fff;--soft:#f0edf8;--pri:#6d4fe0;--sea:#1a5fb0;--seab:#e4effc;--ok:#16a36a;--okb:#e3f6ec;--okt:#12704a;--warn:#b0431b;--warnb:#ffeadf;--gold:#fff1cb;--goldt:#805a00;--hd:#2f3650;--yh:#f4c843;--yb:#fffdf4;--cl:#fffbe9;--cb:#e6d594;--dn:#f3faf6;color:var(--ink);font:400 14px/20px "Pretendard Variable",Pretendard,system-ui,sans-serif;font-variant-numeric:tabular-nums}
.smk button,.smk input,.smk select,.smk-pop button,.smk-pop input{font:inherit;color:inherit;letter-spacing:inherit}.smk button,.smk-pop button{cursor:pointer;border:0;background:none;padding:0}.smk button:disabled{cursor:default}
.smk :focus-visible,.smk-pop :focus-visible{outline:2px solid var(--pri);outline-offset:2px}.smk .k-cell :focus-visible{outline:0}
.smk .k-nw,.smk h2,.smk h3,.smk h4,.smk .k-tx b,.smk .k-q{white-space:nowrap;word-break:keep-all}.smk .k-mu{color:var(--sub);word-break:keep-all}.smk .k-sp{flex:1}
.smk h2,.smk h3,.smk h4,.smk p{margin:0}.smk h2{font:700 24px/32px "Gowun Batang",serif;letter-spacing:-.02em}.smk h3{font-size:17px;line-height:24px;font-weight:700;display:flex;align-items:center;gap:8px}
.smk .k-p{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:.7px 9px 0;border-radius:999px;font-size:12px;font-weight:600;background:var(--soft);color:var(--sub);white-space:nowrap;word-break:keep-all;flex:none}
.smk .k-p.k-ok,.smk .k-p.k-live{background:var(--okb);color:var(--okt)}.smk .k-p.k-no{background:var(--warnb);color:var(--warn)}.smk .k-p.k-go{background:var(--seab);color:var(--sea)}.smk .k-p.k-gd{background:var(--gold);color:var(--goldt)}
.smk .k-p.k-bk{background:#fbe3ea;color:#9b2850}.smk .k-p.k-al{background:var(--hd);color:#fff}.smk .k-p.k-al.k-on{background:var(--ok);color:#fff}.smk .k-dot{width:7px;height:7px;border-radius:50%;background:#1fbf78;margin:-1.5px 6px 0 0}
.smk .k-bks{display:inline-flex;flex-wrap:wrap;gap:4px 6px;align-items:center}.smk .k-or{font-style:normal;font-weight:400;font-size:12px;color:var(--sub)}
.smk .k-b{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:32px;line-height:32px;padding:0 14px .5px;border-radius:10px;font-weight:600;font-size:14px;background:var(--pri);color:#fff;white-space:nowrap}.smk .k-b:hover{filter:brightness(1.08)}.smk .k-b.k-lt{background:none;color:var(--sub)}.smk .k-b.k-lt:hover{background:var(--soft);filter:none}.smk .k-b.k-gd{background:var(--gold);color:var(--goldt)}
.smk .k-smh{display:flex;align-items:center;gap:8px 10px;flex-wrap:wrap;margin-bottom:14px}.smk .k-smh h2{margin-right:4px}.smk .k-lv{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap}
.smk .k-av,.smk-pop .k-av{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:28px;height:28px;border-radius:50%;background:var(--c);color:#fff;font-weight:700;font-size:13px;line-height:28px;padding-top:1px;flex:none}.smk .k-av.k-s,.smk-pop .k-av.k-s{width:22px;height:22px;font-size:11px;line-height:22px}.smk .k-av.k-l{width:42px;height:42px;font-size:18px;line-height:42px}
.smk .k-avs{display:inline-flex}.smk .k-avs .k-av{margin-left:-5px;box-shadow:0 0 0 2px var(--cd)}.smk .k-avs .k-av:first-child{margin-left:0}
.smk .k-ic{width:30px;height:30px;border-radius:6px;flex:none;display:block;background:var(--soft)}.smk .k-ic.k-s{width:24px;height:24px;border-radius:5px}
.smk .k-parts{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:16px}
.smk .k-part{display:inline-flex;align-items:center;gap:8px;height:42px;padding:0 6px;border-radius:12px;background:var(--cd);border:1px solid var(--line);white-space:nowrap}.smk .k-part>b{font-weight:600}
.smk .k-stp{display:inline-flex;align-items:center;background:var(--soft);border-radius:9px;height:30px}.smk .k-stp button{width:30px;height:30px;font-weight:700;color:var(--sub)}.smk .k-stp button:hover:not(:disabled){color:var(--pri)}.smk .k-stp b{min-width:20px;text-align:center;font-weight:700;padding-top:1px}
.smk .k-add{display:inline-flex;gap:6px;align-items:center;height:42px;padding:0 5px;border-radius:12px;border:1px dashed var(--line);background:var(--cd)}.smk .k-add select{height:32px;border:1px solid var(--line);border-radius:8px;background:var(--cd);padding:0 6px;font-weight:600}
.smk .k-cell{position:relative;display:inline-flex;align-items:center;box-sizing:border-box;height:34px;border-radius:9px;background:var(--cl);border:1px solid var(--cb);white-space:nowrap}.smk .k-cell button{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 9px 0 6px}.smk .k-cell button b{font-weight:600;padding-bottom:1px}.smk .k-cell input{box-sizing:border-box;width:58px;height:32px;border:0;background:none;text-align:center;font-weight:700;outline:0;padding:1px 4px 0;border-radius:8px}
.smk .k-cell.k-e{border-style:dashed;color:var(--goldt)}.smk .k-cell.k-e button{padding:0 11px 1px}.smk .k-cell.k-e:hover{border-color:var(--pri)}.smk .k-cell:focus-within{border-color:var(--pri);box-shadow:0 0 0 2px #6d4fe03d}.smk .k-cell.k-lk{border-color:var(--c);border-style:solid;box-shadow:0 0 0 2px var(--c)}
.smk .k-flag{position:absolute;left:-2px;top:-20px;height:18px;line-height:18px;padding:1px 7px 0;border-radius:6px 6px 6px 0;background:var(--c);color:#fff;font:700 11px/18px "Pretendard Variable",Pretendard,sans-serif;white-space:nowrap;z-index:3;pointer-events:none}
.smk .k-ord{font-size:12px;font-weight:700;color:var(--goldt);white-space:nowrap}.smk .k-grp{display:inline-flex;align-items:center;gap:5px}.smk .k-slots{display:flex;gap:8px 12px;align-items:center;flex-wrap:wrap}
.smk .k-mt{display:block;height:7px;border-radius:9px;background:var(--soft);overflow:hidden;min-width:60px;flex:1}.smk .k-mt i{display:block;height:100%;border-radius:9px;background:var(--ok);transition:width .5s cubic-bezier(.2,.8,.2,1)}
.smk .k-sheet{border:1px solid var(--line);border-radius:16px;overflow:hidden;background:var(--cd)}.smk .k-tw{overflow-x:auto}
.smk table{border-collapse:separate;border-spacing:0;width:100%}.smk th{background:var(--hd);color:#fff;font-weight:600;font-size:13px;height:40px;padding:0 12px;text-align:left;white-space:nowrap}.smk th.k-y{background:var(--yh);color:#3a2c00}.smk th.k-r,.smk td.k-r{text-align:right}
.smk td{border-top:1px solid var(--line);padding:9px 12px;vertical-align:middle;white-space:nowrap}.smk tbody tr:first-child td{border-top:0}.smk td.k-y{background:var(--yb);white-space:normal}.smk td.k-lft{font-weight:700;color:var(--warn)}
.smk tr.k-s4 td,.smk .k-rw.k-s4{background:var(--dn)}.smk .k-s4 .k-nm b{color:var(--sub);text-decoration:line-through;text-decoration-color:#7fc4a2}
.smk tr.k-fl td.k-y,.smk .k-rw.k-fl{animation:smkfl 1.6s ease-out}@keyframes smkfl{0%{background:#cdbfff}}
.smk .k-jb{display:flex;flex-direction:column;align-items:flex-start;gap:4px}.smk .k-pg{display:flex;align-items:center;gap:8px;min-width:120px}
.smk .k-nm{display:flex;align-items:center;gap:9px;text-align:left;border-radius:8px}.smk .k-nm b{font-weight:600}.smk .k-nm:hover b{color:var(--pri)}.smk .k-ar{width:7px;height:7px;border-right:2px solid var(--sub);border-bottom:2px solid var(--sub);transform:rotate(-45deg);transition:transform .2s;margin:0 3px 0 2px;flex:none}.smk .k-ar.k-on{transform:rotate(45deg)}
.smk tr.k-sub td{border-top:0;padding:0 12px 14px 36px;background:var(--cd)}.smk .k-tree{background:var(--soft);border-radius:12px;padding:12px 16px 6px;max-width:760px}.smk .k-tree h4{font-size:14px;margin-bottom:4px}.smk .k-tree .k-li:first-of-type{border-top:0}
.smk .k-t1{padding-left:30px!important}.smk .k-t2{padding-left:60px!important}.smk .k-t3,.smk .k-t4{padding-left:90px!important}
.smk .k-tabs{display:flex;gap:2px;padding:0 10px;background:var(--soft);border-top:1px solid var(--line);overflow-x:auto;scrollbar-width:thin}.smk .k-tabs button{display:inline-flex;align-items:center;gap:7px;height:44px;padding:0 14px;font-weight:600;color:var(--sub);white-space:nowrap;border-radius:0 0 10px 10px;flex:none}.smk .k-tabs button:hover{color:var(--ink)}.smk .k-tabs button.k-on{background:var(--cd);color:var(--ink);box-shadow:0 3px 0 var(--c,var(--pri)) inset}.smk .k-tabs .k-p{height:18px;line-height:18px;padding:1px 6px 0;font-size:11px}
.smk .k-emp{padding:52px 20px;text-align:center;color:var(--sub);word-break:keep-all}.smk .k-todo{padding:20px 22px 26px}.smk .k-todo .k-hd{display:flex;align-items:center;gap:12px;margin-bottom:10px}
.smk .k-li{display:flex;align-items:center;gap:11px;padding:10px 0;border-top:1px solid var(--line);min-width:0}.smk .k-tx{min-width:0;flex:1;display:flex;flex-direction:column;align-items:flex-start;gap:2px}.smk .k-tx b{font-weight:600}.smk .k-tx>span:not(.k-bks):not(.k-how){color:var(--sub);font-size:13px;line-height:18px;word-break:keep-all}.smk .k-tx .k-bks,.smk .k-tx .k-how,.smk .k-tx .k-tm{margin-top:3px}.smk .k-tm{display:flex;gap:4px 6px;flex-wrap:wrap}
.smk .k-q{font-weight:700;font-size:15px;text-align:right}.smk .k-q small{display:block;font-weight:400;font-size:12.5px;line-height:17px;color:var(--sub)}.smk .k-z{color:var(--sea);font-size:15px;padding:14px 0 8px}.smk .k-num{font-style:normal;width:20px;text-align:center;font-weight:700;color:var(--sub);flex:none}.smk .k-bi{font-size:20px;width:30px;text-align:center;flex:none}
.smk .k-mine{margin-bottom:24px;border-bottom:1px solid var(--line)}.smk .k-put{display:inline-flex;align-items:center;gap:7px}.smk .k-how{display:inline-flex;background:var(--soft);border-radius:9px;padding:2px;flex:none}.smk .k-how button{height:26px;line-height:26px;padding:0 11px .5px;border-radius:7px;font-weight:600;font-size:13px;color:var(--sub);white-space:nowrap}.smk .k-how button.k-on{background:var(--cd);color:var(--ink);box-shadow:0 1px 4px #4a3e8a33}
.smk .k-bkx{margin-bottom:24px}.smk .k-bkx h3{margin-bottom:8px}.smk .k-bkg{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:0 28px}
.smk .k-td3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:28px}.smk .k-td3>section>h3{margin-bottom:8px}
.smk .k-rw{padding:13px 14px;border-top:1px solid var(--line)}.smk .k-rw:first-child{border-top:0}.smk .k-rw .k-l1,.smk .k-rw .k-l2,.smk .k-rw .k-l3{display:flex;align-items:center;gap:8px}.smk .k-rw .k-l1 .k-nm{min-width:0}.smk .k-rw .k-l2{flex-wrap:wrap;margin:6px 0 0 24px}.smk .k-rw .k-l3{margin:9px 0 12px 24px}.smk .k-rw .k-slots{margin-left:24px;gap:24px 10px}.smk .k-rw .k-tree{margin-top:14px;padding:10px 12px 4px}
.smk-pop{position:fixed;z-index:2147482000;box-sizing:border-box;width:236px;max-height:min(420px,calc(100vh - 16px));display:flex;flex-direction:column;gap:6px;background:var(--cd);border:1px solid var(--line);border-radius:14px;box-shadow:0 14px 44px #2a215033;padding:8px}.smk-pop .k-ls{overflow:auto;min-height:0}.smk-pop [data-w]{display:flex;align-items:center;gap:9px;width:100%;height:38px;padding:0 9px;border-radius:9px;text-align:left;white-space:nowrap}.smk-pop [data-w]:hover,.smk-pop [data-w]:focus-visible{background:var(--soft)}.smk-pop b{font-weight:600;padding-top:1px}.smk-pop .k-me{background:var(--soft);height:44px}.smk-pop form{display:flex;gap:6px}.smk-pop input{flex:1;min-width:0;box-sizing:border-box;height:34px;border:1px solid var(--line);border-radius:9px;background:var(--cd);padding:0 10px}.smk-pop form button{height:34px;line-height:34px;padding:1.5px 13px 0;border-radius:9px;background:var(--pri);color:#fff;font-weight:600;white-space:nowrap}.smk-pop .k-rm{justify-content:center;color:var(--warn);font-weight:600}
@media(max-width:1250px){.smk .k-td3{grid-template-columns:minmax(0,1fr)}}
@media(max-width:900px){.smk .k-todo{padding:16px 14px 20px}.smk .k-li.k-m{flex-wrap:wrap}.smk .k-li.k-m .k-tx{flex:1 1 190px}.smk .k-bkg{grid-template-columns:minmax(0,1fr)}.smk .k-tabs{padding:0 6px}.smk .k-cell input{font-size:16px}.smk-pop input{font-size:16px}.smk .k-add{width:100%;box-sizing:border-box}.smk .k-add select{flex:1 1 auto;min-width:0;padding:0 2px 0 4px;font-size:14px}.smk .k-add .k-b{padding-left:10px;padding-right:10px}.smk .k-tx b{white-space:normal}}
@media(prefers-color-scheme:dark){.smk,.smk-pop{--ink:#eceaf3;--sub:#a7a2b8;--line:#383444;--cd:#1f1d28;--soft:#2c2939;--pri:#8d74f0;--sea:#8cc2ff;--seab:#1d3550;--okb:#173a28;--okt:#6fd3a0;--warn:#f08a5d;--warnb:#3d2419;--gold:#3a3018;--goldt:#f0c95a;--hd:#39405c;--yh:#c79a1e;--yb:#25221f;--cl:#2d2819;--cb:#5a4d24;--dn:#1b2822}.smk .k-p.k-bk{background:#47202f;color:#ff9dbb}.smk .k-b:not(.k-lt):not(.k-gd),.smk-pop form button{background:#6d4fe0}@keyframes smkfl{0%{background:#4a3c8c}}}
@media(prefers-reduced-motion:reduce){.smk *{animation:none!important;transition:none!important}}`;
    document.head.appendChild(s);
  }
  window.JamSubMake = {
    mount(e, api) {
      const first = !root; A = api; css(); el = e;
      if (!root) { root = document.createElement('div'); root.className = 'smk'; root.addEventListener('click', onClick); root.addEventListener('focusin', onFocus); root.addEventListener('focusout', onBlur); root.addEventListener('keydown', onKey); root.addEventListener('change', onChange); root.addEventListener('mouseup', onUp); }
      if (root.parentNode !== e) { e.textContent = ''; e.appendChild(root); }
      if (!first) return;
      document.addEventListener('pointerdown', outDn, true); document.addEventListener('keydown', outKey, true); addEventListener('jam:auth', re); addEventListener('resize', rs); addEventListener('scroll', place, true);
      tick = setInterval(() => { if (V.tab !== '*' && !document.hidden) draw(); }, 20000);
      root.innerHTML = '<div class="k-emp">재료 자료를 받는 중이에요</div>';
      load().then(() => { if (!root) return; root.textContent = ''; join(); prices(); if (A.alarm.load) A.alarm.load().then(draw, () => {}); }, er => { if (root) root.innerHTML = `<div class="k-emp">재료 자료를 못 받았어요 · ${esc(er.message)}<br>새로고침해 주세요</div>`; });
    },
    unmount() { if (!root) return; ses++; closePop(); if (sock) { sock.close(); sock = null; } clearInterval(tick); document.removeEventListener('pointerdown', outDn, true); document.removeEventListener('keydown', outKey, true); removeEventListener('jam:auth', re); removeEventListener('resize', rs); removeEventListener('scroll', place, true); root.remove(); root = null; S = null; }
  };
})();
