/* ✅ 숙제 — 입구 「숙제」 아이콘 페이지
 *   window.JamHw.mount(el) / unmount() — hub.js 가 처음 누를 때 이 파일을 받아 부름 (quest.js 와 같은 구조)
 *   데이터: data/hw/tasks.json (R: 초기화 시각 · C: 분류 · T: 숙제 목록 · 시각은 모두 한국 시간)
 *   처음 들어오면 전체 목록에서 「내 숙제」를 고름 → 다음부터는 고른 것만, 초기화 시각별로 묶어 보여 줌
 *   저장: 로그인 + hw.sync 면 계정(/api/hw · 본인 것만), 아니면 이 브라우저(localStorage 'jamkeon.hw')
 *     서버 모양: p = 고른 id 쉼표 · d = 'id:분:횟수' 쉼표 (분 = 2020-01-01 UTC 부터 지난 분 · 36진수)
 *       c = 내가 넣은 숙제 [[id, 종류(d 일일 · w 주간 · t 타이머 · o 1회용), 이름, 아이콘 키?, 마감(분)?]]
 */
(() => {
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'jamkeon.hw', EP = Date.UTC(2020, 0, 1), KST = 9 * 3600e3;
  const AU = () => !!(window.JamAuth && window.JamAuth.active);
  const sync = () => AU() && window.JamAuth.ready && window.JamAuth.user && window.JamAuth.can('hw.sync') === 'w';
  let host = null, root = null, cssEl = null, D = null, dLoad = null, S = null, tab = 'mine', pick = null, pk = 'd', addK = 'd', ask = null, tick = 0, saveT = 0, open = null;
  // 직접 넣기 칸: addP 주기(null = 보고 있는 탭 따라 · d · w · o) · addI 아이콘 · addDu 1회용 마감(시간 · 0 = 없음) · finOpen 「끝낸 1회용」 펼침
  let addP = null, addI = '', addDu = 0, finOpen = false, oldSrv = false, probed = false;

  /* ---------- 저장 ---------- */
  function load() { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && typeof o === 'object') return Object.assign({ p: Array.isArray(o.p) ? o.p : null, d: o.d && typeof o.d === 'object' ? o.d : {}, c: cOk(o.c), o: oOk(o.o) }, o.lg ? { lg: 1 } : {}, o.q && typeof o.q === 'object' ? { q: o.q } : {}); } catch (e) {} return { p: null, d: {}, c: [], o: [] }; }
  // 패션체크 「가짐」: 아이템 번호(숫자) 목록 — 서버에는 'id,id,…' (400개까지 · 숫자만)
  const oOk = a => Array.isArray(a) ? [...new Set(a.map(Number).filter(n => Number.isInteger(n) && n > 0 && n < 1e7))].slice(0, 400) : [];
  // 내가 넣은 숙제: [id, 종류(d 일일 · w 주간 · t 타이머 · o 1회용), 이름, 아이콘 키?, 마감?] — 서버도 같은 모양만 받음
  //   아이콘 키: 짧은 영숫자(UI 표의 키 · 없으면 예전 그림 그대로) · 마감: 1회용만 · 2020-01-01 부터 지난 분
  const cFix = x => { const ic = typeof x[3] === 'string' && /^[a-z0-9]{1,12}$/.test(x[3]) ? x[3] : '', du = x[1] === 'o' && Number.isInteger(x[4]) && x[4] > 0 && x[4] < 1e8 ? x[4] : 0; return du ? [x[0], x[1], x[2], ic, du] : ic ? [x[0], x[1], x[2], ic] : [x[0], x[1], x[2]]; };
  const cOk = c => Array.isArray(c) ? c.filter(x => Array.isArray(x) && /^u_[a-z0-9]{1,10}$/.test(x[0]) && ['d', 'w', 't', 'o'].includes(x[1]) && typeof x[2] === 'string' && x[2].trim() && x[2].length <= 30 && !/[<>]/.test(x[2])).slice(0, 40).map(cFix) : [];
  const UHRS = [1, 2, 4, 8, 12, 18, 24, 48];
  // 1회용(k:'o'): 초기화가 없는 묶음 'one' — 체크하면 끝 · 끝낸 날(다음 일일 초기화까지)만 「내 숙제」에 남음
  function mergeC() { if (!D || !S) return; D.B = D.B || D.T; D.R.one = D.R.one || { t: '한 번만 하는 숙제', k: 'o' };
    D.T = D.B.concat(S.c.map(([id, k, n, ui, du]) => Object.assign({ id, n, r: k === 'w' ? 'w' : k === 't' ? 'tv' : k === 'o' ? 'one' : 'd', c: 'my', u: k }, ui ? { ui } : {}, du ? { du } : {}, k === 't' ? { hrs: UHRS } : {}))); }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  const tok = () => { try { return (JSON.parse(localStorage.getItem('jamkeon.auth') || 'null') || {}).t || ''; } catch (e) { return ''; } };
  function call(method, path, data) {
    const t = tok();
    return fetch(String(window.JAM_AUTH_URL || '') + path, { method, headers: Object.assign({}, data ? { 'Content-Type': 'application/json' } : {}, t ? { Authorization: 'Bearer ' + t } : {}), body: data ? JSON.stringify(data) : undefined, cache: 'no-store' })
      .then(r => r.json().catch(() => ({})).then(j => { if (!r.ok) { const e = new Error((j && j.message) || '서버 응답 ' + r.status); e.status = r.status; throw e; } return j; }));
  }
  // old = 예전 워커(아이콘 · 1회용을 모름)가 받는 모양: 1회용은 빼고 3칸만
  const enc = old => ({ p: (S.p || []).join(','), d: Object.keys(S.d).filter(id => /^[a-z0-9_]{1,24}$/.test(id) && valid(id)).map(id => `${id}:${S.d[id][0].toString(36)}:${Math.min(1295, S.d[id][1] || 1).toString(36)}`).join(','), c: old ? S.c.filter(x => x[1] !== 'o').map(x => x.slice(0, 3)) : S.c, o: oOk(S.o).join(',') });
  // 새 모양을 서버가 못 받으면(400 · 워커를 다시 올리기 전) 예전 모양으로 다시 올리고, 아이콘 · 1회용은 이 브라우저가 지킴(S.lg)
  /* 아직 계정에 못 올린 것(S.q)을 항목마다 적어 둠 — 새로고침 · 저장 실패 · 창 두 개 · 다른 기기에서도 체크가 안 풀리게
   *   q: { w: 누구, p · d · c · o: { 항목: 1 } } · 올릴 때는 먼저 서버 것을 받아 내가 바꾼 항목만 얹어서 올림 */
  const PARTS = ['p', 'd', 'c', 'o'], who = () => { const u = AU() && window.JamAuth.user; return u ? String(u.id || u.nick || '') : ''; };
  const maps = (x = S) => ({ p: new Map((x.p || []).map(id => [id, '1'])), d: new Map(Object.entries(x.d).map(([k, v]) => [k, v.join(':')])), c: new Map(x.c.map(c => [c[0], JSON.stringify(c)])), o: new Map(x.o.map(id => [String(id), '1'])) });
  const hasQ = () => !!(S && S.q && PARTS.some(k => S.q[k] && Object.keys(S.q[k]).length));
  let last = null, seenAt = 0, ver = 0, busy = null, waitN = 0;
  function mark() { // 마지막으로 본 상태와 달라진 항목을 적음
    const now = maps(), old = last || now; last = now; if (!AU() && !tok()) return; ver++; // 로그인 전(손님)에 바꾼 것도 적어 둠 → 가입 · 로그인하면 계정 것 위에 얹음
   
    const q = S.q || (S.q = {}); if (!q.w) q.w = who();
    for (const k of PARTS) for (const id of new Set([...now[k].keys(), ...old[k].keys()])) if (now[k].get(id) !== old[k].get(id)) (q[k] = q[k] || {})[id] = 1;
  }
  function take(o) { // 서버 것을 바탕으로, 내가 바꾼 항목만 내 것으로
    if (S.q && S.q.w && who() && S.q.w !== who()) delete S.q; // 다른 계정에서 바꾼 것은 안 올림
    const q = S.q || {}, my = { p: S.p, d: S.d, c: S.c, o: S.o }; let probe = false, upO = false;
    if (typeof o.p === 'string') S.p = o.p ? o.p.split(',') : S.p == null ? null : [];
    if (Array.isArray(o.c)) { const sv = cOk(o.c);
      // 예전 워커로 확인된 동안: 서버가 버린 아이콘 · 마감 · 1회용은 이 브라우저 것을 그대로 둠 (한 번 열 때마다 새 모양으로 다시 올려 봄)
      if (S.lg) { const m = new Map(S.c.map(x => [x[0], x])); S.c = cOk(sv.map(x => { const l = m.get(x[0]); return x.length === 3 && l && l.length > 3 && l[1] === x[1] ? cFix([x[0], x[1], x[2], l[3], l[4]]) : x; }).concat(S.c.filter(x => x[1] === 'o' && !sv.some(y => y[0] === x[0])))); probe = !probed && S.c.some(x => x.length > 3 || x[1] === 'o'); probed = true; }
      else S.c = sv; }
    // 「가짐」: 서버가 비어 있고 이 브라우저에 체크가 있으면(처음 로그인) 내 것을 올림
    if (typeof o.o === 'string') { const a = oOk(o.o ? o.o.split(',') : []); if (!a.length && S.o.length) upO = !q.o; else S.o = a; }
    if (typeof o.d === 'string') { const d = {}; for (const t of o.d ? o.d.split(',') : []) { const [id, m, n] = t.split(':'); d[id] = [parseInt(m, 36), parseInt(n, 36)]; } S.d = d; }
    for (const id in q.d || {}) { if (my.d[id]) S.d[id] = my.d[id]; else delete S.d[id]; }
    if (q.p && my.p) { const on = new Set(my.p); S.p = (S.p || []).filter(id => !q.p[id] || on.has(id)); for (const id of my.p) if (q.p[id] && !S.p.includes(id)) S.p.push(id); }
    if (q.c) { const m = new Map(my.c.map(x => [x[0], x])); S.c = S.c.filter(x => !q.c[x[0]] || m.has(x[0])).map(x => q.c[x[0]] ? m.get(x[0]) : x); for (const x of my.c) if (q.c[x[0]] && !S.c.some(y => y[0] === x[0])) S.c.push(x); S.c = S.c.slice(0, 40); }
    if (q.o) { const on = new Set(my.o); S.o = oOk(S.o.filter(id => !q.o[id] || on.has(id)).concat(my.o.filter(id => q.o[id]))); }
    last = maps(); seenAt = Date.now(); keep(); return probe || upO;
  }
  const put = () => call('PUT', '/api/hw', enc(oldSrv)).catch(e => { if (e.status !== 400 || oldSrv || !S.c.some(x => x.length > 3 || x[1] === 'o')) throw e; oldSrv = true; S.lg = 1; keep(); return call('PUT', '/api/hw', enc(true)); })
    .then(r => { if (!oldSrv && S.lg) { delete S.lg; keep(); } return r; });
  function push() { // 한 번에 하나씩 · 받기 → 얹기 → 올리기
    if (busy) return busy;
    const at = {}; return busy = call('GET', '/api/hw').then(o => { const b = JSON.stringify([S.p, S.d, S.c, S.o]); take(o || {}); if (JSON.stringify([S.p, S.d, S.c, S.o]) !== b) redraw(); at.v = ver; return put(); })
      .then(() => { if (ver === at.v) { delete S.q; keep(); } waitN = 0; busy = null; if (hasQ()) later(300); badge(); }, e => { busy = null; throw e; });
  }
  // 적고 있던 이름 · 마감은 그대로 두고 다시 그림
  const redraw = () => { if (root && root.querySelector('.cc.add .nmi')) redrawAdd(''); else draw(); badge(); };
  function later(ms) { clearTimeout(saveT); saveT = setTimeout(() => { saveT = 0; if (!sync() || !hasQ()) return;
    push().catch(e => { const no = [400, 401, 403].includes(e.status); badge(`저장 실패 (${e.status === 401 ? '로그인이 풀렸어요' : e.status ? e.message : '인터넷 연결'})${no ? '' : ' · 곧 다시 올려요'}`); if (!no) later(Math.min(120, 8 * 2 ** waitN++) * 1000); }); }, ms); }
  function save() { mark(); keep(); badge(); pipDraw(); if (sync()) later(700); }
  function pull() {
    if (!S) return; if (!sync()) { badge(); return; }
    if (hasQ()) { later(0); return; }
    call('GET', '/api/hw').then(o => { if (!o) return; const v = ver, up = take(o); redraw(); if (up) { mark(); (S.q = S.q || { w: who() }).o = Object.assign({}, (S.q || {}).o, Object.fromEntries(S.o.map(id => [id, 1]))); if (S.c.length) S.q.c = Object.fromEntries(S.c.map(x => [x[0], 1])); keep(); later(v === ver ? 0 : 700); } }).catch(() => badge());
  }
  // 창을 닫거나 새로고침할 때: 못 올린 것이 있으면 닫히는 동안 바로 올림 (못 올려도 다음에 열 때 이어서 올림)
  addEventListener('pagehide', () => { if (!S || !sync() || !hasQ() || busy || Date.now() - seenAt > 6e5) return; try { fetch(String(window.JAM_AUTH_URL || '') + '/api/hw', { method: 'PUT', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok() }, body: JSON.stringify(enc(oldSrv)) }).catch(() => {}); } catch (e) {} });
  addEventListener('online', () => { waitN = 0; if (S && hasQ()) later(0); });
  // 다른 창에서 체크하면 이 창도 바로 따라감
  addEventListener('storage', e => { if (e.key !== KEY || !S || !e.newValue) return; S = load(); last = maps(); redraw(); });
  addEventListener('jam:auth', () => { if (S && D && (root || panelOn() || (PW && !PW.closed))) pull(); });
  function badge(err) {
    const b = root && root.querySelector('.jhw .sv'); if (!b) return;
    if (err) { b.className = 'sv pl warn'; b.textContent = err; return; }
    b.className = 'sv pl ' + (sync() ? 'ok' : 'lo'); b.textContent = sync() ? '☁️ 계정에 저장' : '💾 이 브라우저에만 저장';
  }

  /* ---------- 초기화 시각 (한국 시간) ---------- */
  // 지금 기준 마지막 초기화 시각(ms) · 다음 초기화 시각(ms)
  // 타이머형(k:'t' · 집사 수행 임무 · 지도 채집): 체크한 때부터 hr 시간 동안만 완료로 침
  const KD = t => D.R[t.r].k === 'w' ? 'w' : 'd';
  function lastReset(rk, now) {
    const R = D.R[rk]; if (!R || R.k === 'o') return 0;
    if (R.k === 't') return now - R.hr * 3600e3;
    const k = new Date(now + KST); // 한국 시간을 UTC 칸에 넣어 계산
    let t = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate(), R.h, R.m || 0) - KST;
    if (R.k === 'w') { const dow = new Date(t + KST).getUTCDay(); t -= ((dow - R.dow + 7) % 7) * 864e5; if (t > now) t -= 7 * 864e5; }
    else if (t > now) t -= 864e5;
    return t;
  }
  const nextReset = (rk, now) => { const R = D.R[rk]; if (R && R.k === 'o') return 9e15; if (R && R.k === 't') { const ts = D.T.filter(t => t.r === rk && valid(t.id)).map(endAt); return ts.length ? Math.min(...ts) : now + R.hr * 3600e3; } return lastReset(rk, now) + (R && R.k === 'w' ? 7 : 1) * 864e5; };
  // 끝나는 시간을 직접 고르는 숙제(t.hrs · 텃밭 · 잠수함): d = [시작 분, 몇 시간]
  const endAt = t => { const R = D.R[t.r], v = S.d[t.id]; return v ? EP + v[0] * 60e3 + (t.hrs ? v[1] : R.hr) * 3600e3 : 0; };
  const tLeft = (t, now) => { const R = D.R[t.r]; return R && R.k === 't' && valid(t.id) ? endAt(t) - now : 0; };
  const valid = id => { const t = D && D.T.find(x => x.id === id), v = S.d[id]; if (!t || !v) return false; if (t.hrs) return endAt(t) > Date.now(); return EP + v[0] * 60e3 >= lastReset(t.r, Date.now()); };
  const doneN = t => valid(t.id) ? (t.hrs ? 1 : S.d[t.id][1] || 1) : 0;
  const isDone = t => doneN(t) >= (t.cnt || 1);
  function left(ms) {
    const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    if (d) return `${d}일 ${h}시간`; if (h) return `${h}시간 ${m}분`; return `${m}분 ${String(x).padStart(2, '0')}초`;
  }
  const hhmm = R => R.k === 'o' ? '한 번만' : R.k === 't' ? `한 뒤 ${R.hr}시간마다` : `${R.k === 'w' ? '일월화수목금토'[R.dow] + '요일 ' : '매일 '}${R.h < 12 ? '오전' : '오후'} ${R.h % 12 || 12}시${R.m ? ' ' + R.m + '분' : ''}`;

  /* ---------- 그리기 ---------- */
  const isOne = t => t.u === 'o';
  // 끝낸 1회용: 체크한 날이 지나면(일일 초기화) 「내 숙제」 · 남은 개수에서 빠짐 — 「숙제 고르기」의 「끝낸 1회용」에는 남음
  const oneFin = t => isOne(t) && !!S.d[t.id];
  const oneGone = t => oneFin(t) && EP + S.d[t.id][0] * 60e3 < lastReset('d', Date.now());
  const mine = () => D.T.filter(t => S.p && S.p.includes(t.id) && !oneGone(t));
  // 1회용 줄의 작은 글: 끝냄 · 마감까지 남은 시간 · 마감 지남
  function oneSub(t, dn, now) {
    if (dn) return '끝냄 · 다음 날 목록에서 빠져요';
    if (!t.du) return '⭐ 내가 넣은 숙제 · 한 번만';
    const ms = EP + t.du * 60e3 - now;
    return ms > 0 ? `<span class="tl du" data-du="${esc(t.id)}">⏳ 마감까지 ${left(ms)}</span>` : '<span class="ov">⚠️ 마감 지남</span>';
  }
  /* 내가 넣은 숙제 아이콘 — 직접 그린 줄 그림(24칸) · 키: [이름, 바탕색, 그림] */
  const UP = (d, w) => `<path d="${d}"${w ? ` stroke-width="${w}"` : ''}/>`, UC = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`, UR = (x, y, w, h, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
  const UI = {
    sword: ['검', '#ef4444', UP('M9.5 16.5 20 6V4h-2L7.5 14.5') + UP('M6 12.5l5.5 5.5') + UP('M8 16l-4 4')],
    shield: ['방패', '#3b82f6', UP('M12 3.5l7 2.5v5c0 4.5-3 7.8-7 9.5-4-1.7-7-5-7-9.5V6z') + UP('M12 8v8M8.5 11.5h7')],
    cross: ['토벌전', '#dc2626', UP('M5 4.5l11.5 11.5M19 4.5L7.5 16') + UP('M14 18.5l4.5-4.5M10 18.5L5.5 14') + UP('M17 17l2.5 2.5M7 17l-2.5 2.5')],
    door: ['던전', '#8b5cf6', UP('M6 20.5V10a6 6 0 0 1 12 0v10.5') + UP('M3.5 20.5h17') + UP('M12 4v16.5') + UP('M9 13.5h.01M15 13.5h.01', 2.6)],
    crown: ['레이드', '#d97706', UP('M4.5 15.5l-1-8 4.5 3.5L12 5l4 6 4.5-3.5-1 8z') + UP('M5 19h14')],
    target: ['마물 사냥', '#e11d48', UC(12, 12, 8.5) + UC(12, 12, 4.5) + UP('M12 12h.01', 2.8)],
    pick: ['채굴', '#a16207', UP('M9 3.5c3 .2 6 1.6 8 3.6s3.3 4.6 3.6 7') + UP('M15.5 8.5L5 20')],
    sickle: ['원예', '#16a34a', UP('M9.5 15.5c-3-4-1.2-10 5-11 3-.4 5 .9 5.5 2.5-2-1-4.5-.6-6.5 1.3-2 2-2.3 5-1.5 7z') + UP('M9 16l-4.5 4.5')],
    fish: ['낚시', '#0ea5e9', UP('M3 12c3-5 9-6 13-2l4-3v10l-4-3c-4 4-10 3-13-2z') + UP('M8 11h.01', 2.6)],
    hammer: ['제작', '#ea580c', UP('M13 4.5l6.5 6.5-3.5 3.5L9.5 8z') + UP('M12.5 11.5l-8 8')],
    coin: ['장터', '#ca8a04', UC(12, 12, 8.5) + UR(9.75, 9.75, 4.5, 4.5, .8)],
    bag: ['주머니', '#b45309', UP('M9 8L7.5 4.5h9L15 8') + UP('M9 8c-4 2.5-5.5 6-5 9 .4 2.5 2 3.5 4 3.5h8c2 0 3.6-1 4-3.5.5-3-1-6.5-5-9z') + UP('M10.5 13.5h3')],
    sub: ['잠수함', '#0891b2', UR(3, 10.5, 16, 8, 4) + UP('M8.5 10.5V7.5h4v3') + UP('M10.5 7.5V5h2.5') + UP('M19 12.5l2.5-1.5v7L19 16.5') + UP('M8 14.5h.01M12.5 14.5h.01', 2.6)],
    bell: ['집사', '#d97706', UP('M5.5 17h13l-1.8-2.8V11a4.7 4.7 0 0 0-9.4 0v3.2z') + UP('M10.5 19.8a1.6 1.6 0 0 0 3 0') + UP('M12 4.2v2.1')],
    house: ['하우징', '#f97316', UP('M3.5 11.5L12 4l8.5 7.5') + UP('M6 10v10h12V10') + UP('M10 20v-5h4v5')],
    sprout: ['텃밭', '#16a34a', UP('M12 20.5V12') + UP('M12 14c-.8-4-3.8-5.8-7.5-5.3.2 3.6 3 5.6 7.5 5.3z') + UP('M12 12c.4-4.2 3.4-6.3 7.5-6.3 0 4.2-3 6.6-7.5 6.3z') + UP('M7.5 20.5h9')],
    bird: ['초코보', '#ca8a04', UC(11.5, 13, 6.5) + UP('M17.8 11.8l3.2 1.2-3.2 1.5') + UP('M13.5 11.5h.01', 2.6) + UP('M10.5 6.5V4M13 6.7l1.2-2.2') + UP('M9.5 19.5v2M13.5 19.5v2')],
    card: ['카드', '#6366f1', UR(6, 3, 12, 18, 2.2) + UP('M12 8.2l2.6 3.8-2.6 3.8-2.6-3.8z')],
    dice: ['주사위', '#ec4899', UR(4, 4, 16, 16, 3.2) + UP('M8.6 8.6h.01M15.4 8.6h.01M12 12h.01M8.6 15.4h.01M15.4 15.4h.01', 2.7)],
    paw: ['우호부족', '#14b8a6', UP('M12 13c-2.5 0-4.6 2-4.6 4.1 0 1.5 1.2 2.6 2.6 2.6.8 0 1.3-.4 2-.4s1.2.4 2 .4c1.4 0 2.6-1.1 2.6-2.6 0-2.1-2.1-4.1-4.6-4.1z') + UC(6.3, 11, 1.5) + UC(9.8, 6.8, 1.5) + UC(14.2, 6.8, 1.5) + UC(17.7, 11, 1.5)],
    map: ['보물지도', '#92400e', UP('M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2z') + UP('M9 4.5v13M15 6.5v13')],
    chest: ['보물상자', '#b45309', UP('M4 10.5a4.5 4.5 0 0 1 4.5-4.5h7a4.5 4.5 0 0 1 4.5 4.5V19H4z') + UP('M4 12h16') + UP('M12 11v3.2')],
    book: ['모험록', '#4f46e5', UP('M5 6a2 2 0 0 1 2-2h11v16H7a2 2 0 0 1-2-2z') + UP('M5 17.5a2 2 0 0 1 2-2h11') + UP('M9 8.5h5.5')],
    hanger: ['패션', '#db2777', UP('M12 9V7.8a2.1 2.1 0 1 0-2.1-2.1') + UP('M12 9l8.3 6.2c1 .8.5 2.4-.8 2.4h-15c-1.3 0-1.8-1.6-.8-2.4z')],
    star: ['별', '#f59e0b', UP('M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8z')],
    heart: ['하트', '#f43f5e', UP('M12 19.5S4 14.8 4 9.6A4.1 4.1 0 0 1 12 7.8a4.1 4.1 0 0 1 8 1.8c0 5.2-8 9.9-8 9.9z')],
    cal: ['달력', '#0ea5e9', UR(4, 5.5, 16, 14.5, 2.6) + UP('M4 10h16M8.5 3.5v4M15.5 3.5v4') + UP('M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01', 2.5)],
    clock: ['시계', '#64748b', UC(12, 12, 8.5) + UP('M12 7.5V12l3.2 2')],
    gift: ['선물', '#e11d48', UP('M5 11.5h14V20H5z') + UP('M4 8h16v3.5H4z') + UP('M12 8v12') + UP('M12 8C10.6 4.4 7 4.3 7.4 6.6 7.7 7.9 10 7.9 12 8zM12 8c1.4-3.6 5-3.7 4.6-1.4-.3 1.3-2.6 1.3-4.6 1.4z')],
    food: ['음식', '#f97316', UP('M3.5 12h17c0 4.2-3.6 7.2-8.5 7.2S3.5 16.2 3.5 12z') + UP('M9.5 8.5c-1-1.4 1-2.4 0-3.9M14 8.5c-1-1.4 1-2.4 0-3.9')],
    potion: ['물약', '#8b5cf6', UP('M9.8 3.5h4.4') + UP('M10.5 3.5v5L6 17a2.4 2.4 0 0 0 2.1 3.5h7.8A2.4 2.4 0 0 0 18 17l-4.5-8.5v-5') + UP('M8.2 14.5h7.6')],
    note: ['음악', '#06b6d4', UP('M9.5 17.5V6l9-2v11.5') + UC(7, 17.5, 2.5) + UC(16, 15.5, 2.5)],
    camera: ['사진', '#475569', UP('M4 8h3.3l1.6-2.5h6.2L16.7 8H20a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z') + UC(12, 13.5, 3.5)],
    flag: ['깃발', '#10b981', UP('M6 21V4') + UP('M6 5h11.5L15 9l2.5 4H6')],
    check: ['체크', '#22a06b', UC(12, 12, 8.5) + UP('M8 12.4l2.8 2.8L16 9.4')],
    gem: ['보석', '#7c3aed', UP('M7 4.5h10l3.5 5L12 20 3.5 9.5z') + UP('M3.5 9.5h17') + UP('M9.5 4.5L8 9.5l4 10.5 4-10.5-1.5-5')],
  };
  const UKEYS = Object.keys(UI);
  const usvg = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${UI[k][2]}</svg>`;
  // 고른 아이콘 칸 (cls: 크기를 정하는 클래스) · 안 골랐으면 '' → 부르는 쪽이 예전 그림을 그림
  const uicS = (t, cls) => t.ui && UI[t.ui] ? `<span class="${cls} uic" style="--u:${UI[t.ui][1]}">${usvg(t.ui)}</span>` : '';
  // 아이콘 고르기: 카드에는 지금 고른 것 하나만 · 누르면 작은 창 (맨 위 층이라 공격대 창에서도 안 가림)
  const icBtn = cur => `<button type="button" class="icb" data-ico aria-haspopup="dialog"><span class="${cur ? 'uic' : 'no'}"${cur ? ` style="--u:${UI[cur][1]}"` : ''}>${cur ? usvg(cur) : '📋'}</span><b>${cur ? UI[cur][0] : '아이콘 고르기'}</b><i></i></button>`;
  let icEl = null;
  function icClose(back) { if (!icEl) return; const e = icEl; icEl = null; removeEventListener('resize', icPos); removeEventListener('scroll', icPos, true); document.removeEventListener('pointerdown', icOut, true); e.remove(); if (back && back.isConnected) back.focus(); }
  const icOut = e => { if (icEl && !icEl.contains(e.target) && !e.target.closest('[data-ico],[data-ei]')) icClose(); };
  function icPos() { // 버튼 바로 아래(자리가 없으면 위) · 화면을 굴리면 따라감
    if (!icEl) return; if (!icEl._b.isConnected) return icClose();
    const e = icEl, r = e._b.getBoundingClientRect(), w = e.offsetWidth, h = e.offsetHeight, up = r.bottom + 8 + h > innerHeight - 8 && r.top - 8 - h > 8; if (r.bottom < 0 || r.top > innerHeight) return icClose();
    e.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px'; e.style.top = (up ? r.top - 8 - h : Math.max(8, Math.min(r.bottom + 8, innerHeight - h - 8))) + 'px';
  }
  function icOpen(btn, cur, pickIt) {
    if (icEl) { const same = icEl._b === btn; icClose(); if (same) return; }
    const e = icEl = document.createElement('div'); e.className = 'jhw icp'; e._b = btn; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', '아이콘 고르기');
    e.innerHTML = `<div class="ih"><b>아이콘 고르기</b>${cur ? '<button type="button" data-si="">아이콘 빼기</button>' : ''}</div>${igrid(cur, 'data-si')}`;
    document.body.appendChild(e); if (e.showPopover) { e.setAttribute('popover', 'manual'); e.showPopover(); }
    icPos();
    e.addEventListener('click', ev => { const b = ev.target.closest('[data-si]'); if (b) { icClose(btn); pickIt(b.dataset.si); } });
    e.addEventListener('keydown', ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); icClose(btn); } else igKey(ev); });
    addEventListener('resize', icPos); addEventListener('scroll', icPos, true); document.addEventListener('pointerdown', icOut, true);
    (e.querySelector('.ig .on') || e.querySelector('.ig button')).focus({ preventScroll: true });
  }
  // 아이콘 격자: 화살표로 옮겨 다님 (Enter · 스페이스로 고름)
  function igKey(ev) { const g = ev.target.closest && ev.target.closest('.ig'); if (g && /^Arrow/.test(ev.key)) { const B = [...g.querySelectorAll('button')], i = B.indexOf(ev.target), n = getComputedStyle(g).gridTemplateColumns.split(' ').length || 6, j = i + ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n })[ev.key]; if (i >= 0 && B[j]) { ev.preventDefault(); B[j].focus(); } } }
  const igrid = (cur, attr) => `<div class="ig" role="group" aria-label="아이콘 고르기">${UKEYS.map(k => `<button type="button" class="${cur === k ? 'on' : ''}" ${attr}="${k}" aria-pressed="${cur === k}" aria-label="${UI[k][0]}" title="${UI[k][0]}"><span class="uic" style="--u:${UI[k][1]}">${usvg(k)}</span></button>`).join('')}</div>`;
  function where(t) {
    if (t.menu) return `📋 ${esc(t.menu)}`;
    if (!t.w) return '';
    return `📍 ${esc(t.w.z || '')}${t.w.npc ? ' · ' + esc(t.w.npc) : ''}${t.w.x != null ? ` <span class="xy">X ${t.w.x} Y ${t.w.y}</span>` : ''}`;
  }
  function ring(p) { return `<span class="ring" style="--hwp:${(p * 100).toFixed(1)}%"><b>${Math.round(p * 100)}%</b></span>`; }
  function head() {
    const M = mine(), now = Date.now();
    const dl = M.filter(t => D.R[t.r] && KD(t) === 'd'), wk = M.filter(t => D.R[t.r] && D.R[t.r].k === 'w');
    const dd = dl.filter(isDone).length, wd = wk.filter(isDone).length, p = dl.length ? dd / dl.length : 0;
    return `<div class="hd"><div><h1>숙제</h1><p>내가 할 일일·주간 숙제만 골라 두고 체크해요. 초기화 시각이 지나면 체크가 저절로 풀려요.</p></div><span class="sv pl"></span></div>
      ${S.p && S.p.length ? `<div class="sum">${ring(p)}<div class="st"><b>오늘 숙제 ${dl.length}개 중 ${dd}개</b><span>이번 주 ${wk.length}개 중 ${wd}개</span></div></div>` : ''}
      <div class="seg" role="tablist" aria-label="숙제 보기"><button type="button" data-tab="mine" class="${tab === 'mine' ? 'on' : ''}" role="tab" aria-selected="${tab === 'mine'}"><span>✅</span>내 숙제</button><button type="button" data-tab="pick" class="${tab === 'pick' ? 'on' : ''}" role="tab" aria-selected="${tab === 'pick'}"><span>📝</span>숙제 고르기</button>${fcOk() ? `<button type="button" data-tab="fc" class="${tab === 'fc' ? 'on' : ''}" role="tab" aria-selected="${tab === 'fc'}"><span>👗</span>패션체크</button>` : ''}</div>`;
  }
  function row(t) {
    const n = doneN(t), c = t.cnt || 1, dn = n >= c, op = open === t.id;
    return `<div class="it${dn ? ' d' : ''}${op ? ' op' : ''}${isOne(t) ? ' o1' : ''}" data-id="${esc(t.id)}">
      <button type="button" class="ck" data-ck="${esc(t.id)}" aria-pressed="${dn}" aria-label="${esc(t.n)} ${dn ? '완료 취소' : '완료'}"><i></i></button>
      ${t.ic ? `<img class="ic" src="${ICO(t.ic)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : (uicS(t, 'ic') || `<span class="ic${t.u ? ' ui' : ''}">${t.u ? '⭐' : ''}</span>`)}
      <button type="button" class="nm" data-op="${esc(t.id)}" aria-expanded="${op}"><b>${esc(t.n)}</b><small>${tLeft(t, Date.now()) > 0 ? `<span class="tl" data-tl="${esc(t.id)}">⏳ ${left(tLeft(t, Date.now()))} 뒤 다시</span>` : (isOne(t) ? oneSub(t, dn, Date.now()) : t.u ? '⭐ 내가 넣은 숙제' : where(t) || esc(t.g || ''))}</small></button>
      ${c > 1 ? `<button type="button" class="pl cn${dn ? ' ok' : ''}" data-inc="${esc(t.id)}" aria-label="${esc(t.n)} ${n}/${c}번 · 한 번 더">${n}/${c}</button>` : ''}
      <div class="mo"><div>${t.lv ? `<p><b>조건</b>${esc(t.lv)}</p>` : ''}${t.g ? `<p><b>보상</b>${esc(t.g)}</p>` : ''}${t.tip ? `<p><b>요령</b>${esc(t.tip)}</p>` : ''}${c > 1 && n ? `<p><button type="button" class="lnk" data-rs="${esc(t.id)}">체크 지우기</button></p>` : ''}</div></div>
      ${ask === t.id ? `<div class="ask"><b>몇 시간 뒤에 끝나요?</b><div>${t.hrs.map(h => `<button type="button" class="hb" data-hr="${h}">${h >= 24 && h % 24 === 0 ? h / 24 + '일' : h + '시간'}</button>`).join('')}<label><input type="number" min="1" max="999" inputmode="numeric" placeholder="직접" aria-label="직접 넣기 (시간)">시간</label><button type="button" class="hb ok" data-hr="0">확인</button><button type="button" class="lnk" data-ask0="1">취소</button></div></div>` : ''}</div>`;
  }
  function mineView() {
    const M = mine(), now = Date.now();
    if (!M.length) return `<div class="card emp"><b>아직 고른 숙제가 없어요</b><p>「숙제 고르기」에서 내가 매일·매주 할 것만 골라 주세요.</p><button type="button" class="bt pri" data-tab="pick">숙제 고르러 가기</button></div>`;
    const G = {}; for (const t of M) (G[t.r] = G[t.r] || []).push(t);
    const ks = Object.keys(G).sort((a, b) => nextReset(a, now) - nextReset(b, now));
    return `<div class="grid">${ks.map(rk => { const R = D.R[rk], L = G[rk], dn = L.filter(isDone).length;
      return `<section class="card grp ${R.k === 'w' ? 'wk' : R.k === 'o' ? 'on1' : 'dl'}"><div class="gh"><span class="pl tg">${R.k === 'w' ? '주간' : R.k === 'o' ? '1회용' : '일일'}</span><b>${esc(R.t)}</b><small>${R.k === 'o' ? '초기화되지 않아요' : hhmm(R)}</small>${R.k === 'o' ? `<span class="cd tm o1c">${oneCd(L)}</span>` : R.k === 't' ? `<span class="cd tm">${L.length - dn ? `지금 ${L.length - dn}개 할 수 있어요` : `${left(nextReset(rk, now) - now)} 뒤`}</span>` : `<span class="cd" data-rk="${esc(rk)}">${left(nextReset(rk, now) - now)}</span>`}</div>
        <div class="gp"><i style="width:${L.length ? dn / L.length * 100 : 0}%"></i></div>${L.map(row).join('')}</section>`; }).join('')}</div>`;
  }
  const oneCd = L => { const n = L.filter(t => !isDone(t)).length; return n ? `${n}개 남았어요` : '모두 끝냈어요'; };
  // 분류 색 (퀘스트판 카드 띠 · 넣은 카드 테두리 · 버튼)
  const CC = { my: '#0ea5e9', rl: '#6366f1', qs: '#f59e0b', gs: '#ec4899', hu: '#ef4444', wk: '#10b981', rd: '#8b5cf6' };
  function pcard(t, on) {
    const c = D.C.find(x => x[0] === t.c) || ['', '', ''], R = D.R[t.r];
    const rw = (t.g || '').split(/\s*·\s*/).filter(Boolean), ui = t.u && t.ui && UI[t.ui];
    return `<div class="cc${on ? ' on' : ''}" style="--c:${CC[t.c] || '#6366f1'}">
      <div class="top"><span>${esc(c[2])} ${esc(c[1])}</span><span class="pl ${R.k === 'w' ? 'wkp' : R.k === 'o' ? 'onp' : 'dlp'}">${R.k === 'w' ? '주간' : R.k === 'o' ? '1회용' : '일일'}</span></div>
      <div class="mid">${t.ic ? `<img src="${ICO(t.ic)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : t.u ? `<button type="button" class="noi${ui ? ' uic' : ''}" data-ei="${esc(t.id)}" aria-haspopup="dialog" aria-label="${esc(t.n)} 아이콘 바꾸기" title="아이콘 바꾸기"${ui ? ` style="--u:${ui[1]}"` : ''}>${ui ? usvg(t.ui) : '📋'}</button>` : '<span class="noi">📋</span>'}<div><b>${esc(t.n)}</b><small>${t.u ? `⭐ 내가 넣은 숙제 · ${t.u === 't' ? '끝나는 시간을 골라요' : hhmm(R)}${t.du ? (EP + t.du * 60e3 > Date.now() ? ` · <span class="nw">마감까지 ${left(EP + t.du * 60e3 - Date.now())}</span>` : ' · <span class="ov nw">마감 지남</span>') : ''}` : where(t)}</small></div></div>
      <div class="tg2">${t.cnt > 1 ? `<span class="pl n">${R.k === 'w' ? '주' : '하루'} ${t.cnt}번</span>` : ''}${t.def ? '<span class="pl rc">추천</span>' : ''}${t.lv ? `<span class="lv">🔓 ${esc(t.lv)}</span>` : ''}</div>
      ${rw.length ? `<div class="rw"><em>보상</em>${rw.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
      ${t.tip ? `<p class="tip">💡 ${esc(t.tip)}</p>` : ''}
      <button type="button" class="put" data-pk="${esc(t.id)}" aria-pressed="${on}">${on ? '✓ 내 숙제에 넣음' : '+ 내 숙제에 넣기'}</button>${t.u ? `<div class="cb"><button type="button" class="del" data-ei="${esc(t.id)}" aria-haspopup="dialog">아이콘 바꾸기</button><button type="button" class="del rm" data-del="${esc(t.id)}">지우기</button></div>` : ''}</div>`;
  }
  function pickView() {
    const sel = new Set(pick), L = D.T.filter(t => D.R[t.r] && KD(t) === pk && !oneFin(t));
    const nD = D.T.filter(t => D.R[t.r] && KD(t) === 'd' && !oneFin(t)), nW = D.T.filter(t => D.R[t.r] && D.R[t.r].k === 'w');
    const cnt = A => A.filter(t => sel.has(t.id)).length;
    const cats = D.C.filter(c => c[0] === 'my' || L.some(t => t.c === c[0]));
    // 직접 넣기: 주기(일일 · 주간 · 1회용)는 보고 있는 탭을 따라 시작하고 칸에서 바꿀 수 있음
    const ap = addP || (pk === 'w' ? 'w' : 'd'), kk = ap === 'w' ? 'w' : ap === 'o' ? 'o' : addK === 't' ? 't' : 'd';
    const rb = (attr, v, on, t) => `<button type="button" ${attr}="${v}" role="radio" aria-checked="${on}" class="${on ? 'on' : ''}">${t}</button>`;
    const addCard = `<div class="cc add" style="--c:${CC.my}"><div class="top"><span>✏️ 직접 넣기</span><span class="pl ${ap === 'w' ? 'wkp' : ap === 'o' ? 'onp' : 'dlp'}">${ap === 'w' ? '주간' : ap === 'o' ? '1회용' : '일일'}</span></div>
      <div class="af"><input type="text" class="nmi" maxlength="30" placeholder="${ap === 'w' ? '예: 친구들이랑 영식 돌기' : ap === 'o' ? '예: 맹우 퀘스트 끝내고 물건 사기' : '예: 부대 상자 정리'}" aria-label="숙제 이름">
      <div class="ak" role="radiogroup" aria-label="주기">${rb('data-ap', 'd', ap === 'd', '일일')}${rb('data-ap', 'w', ap === 'w', '주간')}${rb('data-ap', 'o', ap === 'o', '1회용 · 한 번만')}</div>
      ${ap === 'w' ? '<p class="ak">매주 화요일 오후 5시에 체크가 풀려요.</p>' : ap === 'o' ? `<p class="ak">체크하면 끝나요. 초기화되지 않아요.</p><div class="ak" role="radiogroup" aria-label="마감">${[[0, '마감 없음'], [24, '1일'], [72, '3일'], [168, '7일']].map(([h, t]) => rb('data-adu', h, addDu === h, t)).join('')}<label><input type="number" class="duh" min="1" max="9999" inputmode="numeric" placeholder="직접" aria-label="마감까지 몇 시간 (직접 넣기)"${addDu > 0 && ![24, 72, 168].includes(addDu) ? ` value="${addDu}"` : ''}>시간 뒤</label></div>` : `<div class="ak" role="radiogroup" aria-label="언제 풀릴지">${rb('data-ak', 'd', kk === 'd', '매일 0시에 풀림')}${rb('data-ak', 't', kk === 't', '끝나는 시간 고르기')}</div>`}
      ${icBtn(addI)}
      ${S.c.length >= 40 ? '<p class="ak">40개까지 넣을 수 있어요.</p>' : ''}</div>
      <button type="button" class="put mk" data-add="${kk}"${S.c.length >= 40 ? ' disabled' : ''}>+ 만들어서 넣기</button></div>`;
    // 끝낸 1회용: 접어 두고, 다시 넣거나 지울 수 있게
    const fin = pk === 'd' ? D.T.filter(oneFin) : [];
    const finBox = fin.length ? `<details class="o1f"${finOpen ? ' open' : ''}><summary><span class="pl onp">끝낸 1회용</span><b>${fin.length}개</b><small>다시 넣거나 지울 수 있어요</small></summary>${fin.map(t => `<div class="o1r">${uicS(t, 'ic') || '<span class="ic ui">⭐</span>'}<b>${esc(t.n)}</b><button type="button" class="o1b" data-redo="${esc(t.id)}">다시 넣기</button><button type="button" class="o1b rm" data-del="${esc(t.id)}">지우기</button></div>`).join('')}</details>` : '';
    return `<div class="pk"><div class="pkh"><div><b>내 숙제 고르기</b><p>카드마다 하는 곳 · 보상 · 요령이 있어요. 매일·매주 할 것만 「내 숙제에 넣기」를 눌러 주세요.</p></div>
      <div class="pkb"><button type="button" class="bt" data-pa="def">추천만</button><button type="button" class="bt" data-pa="all">이 탭 전부</button><button type="button" class="bt" data-pa="none">이 탭 모두 빼기</button></div></div>
      <div class="seg sub" role="tablist" aria-label="일일 · 주간"><button type="button" data-pt="d" class="${pk === 'd' ? 'on' : ''}" role="tab" aria-selected="${pk === 'd'}"><span>📅</span>일일 숙제 <i class="pl c">${cnt(nD)}/${nD.length}</i></button><button type="button" data-pt="w" class="${pk === 'w' ? 'on' : ''}" role="tab" aria-selected="${pk === 'w'}"><span>🗓️</span>주간 숙제 <i class="pl c">${cnt(nW)}/${nW.length}</i></button></div>
      ${cats.map(c => { const C = L.filter(t => t.c === c[0]);
        return `<div class="cat"><div class="ch">${esc(c[2] || '')} ${esc(c[1])} <small>${cnt(C)}/${C.length}</small></div><div class="gc">${c[0] === 'my' ? addCard : ''}${C.map(t => pcard(t, sel.has(t.id))).join('')}</div>${c[0] === 'my' ? finBox : ''}</div>`; }).join('')}
      <div class="pkf"><span>일일 ${cnt(nD)}개 · 주간 ${cnt(nW)}개 골랐어요</span><button type="button" class="bt pri" data-pa="ok">다 골랐어요</button></div></div>`;
  }
  function draw() { pipDraw();
    if (!root) return;
    if (!D) { root.innerHTML = '<div class="jhw"><div class="card emp">숙제 목록 받는 중…</div></div>'; return; }
    mergeC();
    if (tab === 'fc' && !fcOk()) tab = 'mine';
    if (S.p == null && tab === 'mine') tab = 'pick';
    if (tab === 'pick' && !pick) pick = S.p == null ? D.T.filter(t => t.def).map(t => t.id) : S.p.slice();
    root.innerHTML = `<div class="jhw">${head()}${tab === 'fc' ? fcView() : tab === 'pick' ? pickView() : mineView()}</div>`;
    badge();
  }
  function tickCd() {
    if (!root || !D) return; const now = Date.now(); let reset = false;
    root.querySelectorAll('.cd[data-rk]').forEach(e => { const ms = nextReset(e.dataset.rk, now) - now; if (ms <= 1000) reset = true; e.textContent = left(ms); });
    root.querySelectorAll('.cd[data-fc]').forEach(e => { const j = fcJudge(now); e.textContent = left(j.at - now); if (j.at - now <= 1000) reset = true; });
    root.querySelectorAll('.tl[data-tl]').forEach(e => { const t = D.T.find(x => x.id === e.dataset.tl), ms = t ? tLeft(t, now) : 0; if (ms <= 0) reset = true; else e.textContent = `⏳ ${left(ms)} 뒤 다시`; });
    root.querySelectorAll('.du[data-du]').forEach(e => { const t = D.T.find(x => x.id === e.dataset.du), ms = t && t.du ? EP + t.du * 60e3 - now : 0; if (ms <= 0) reset = true; else e.textContent = `⏳ 마감까지 ${left(ms)}`; });
    if (reset) setTimeout(draw, 1500);
  }
  // 직접 넣기 칸만 바뀔 때: 적어 둔 이름 · 마감 시간을 그대로 두고 다시 그림
  function redrawAdd(focus) {
    const q = c => root.querySelector('.cc.add ' + c), v = (q('.nmi') || {}).value || '', h = (q('.duh') || {}).value || '';
    draw();
    const i = q('.nmi'), d = q('.duh'); if (i) i.value = v; if (d && h && focus === 'duh') d.value = h;
    const f = focus === 'duh' ? d : i; if (f && focus) f.focus();
  }

  /* ---------- 누르기 ---------- */
  function onClick(ev) {
    const b = ev.target.closest('button'); if (!b || !root.contains(b)) return;
    if (b.dataset.tab) { tab = b.dataset.tab; pick = null; open = null; pk = 'd'; addP = null; draw(); return; }
    if (tab === 'fc' && fcClick(b)) return;
    if (b.dataset.hr) { const t = D.T.find(x => x.id === ask); if (t) { const h = Math.max(1, Math.min(1295, Math.round(+b.dataset.hr || +(root.querySelector('.ask input') || {}).value || 0))); if (h) { S.d[t.id] = [Math.floor((Date.now() - EP) / 60e3), h]; save(); } } ask = null; draw(); return; }
    if (b.dataset.ask0) { ask = null; draw(); return; }
    if (b.dataset.ck) { const t = D.T.find(x => x.id === b.dataset.ck); if (!t) return; const n = doneN(t), c = t.cnt || 1;
      if (t.hrs && !n) { ask = ask === t.id ? null : t.id; draw(); return; }
      if (n >= c) delete S.d[t.id]; else S.d[t.id] = [Math.floor((Date.now() - EP) / 60e3), c];
      save(); soft(t); return; }
    if (b.dataset.inc) { const t = D.T.find(x => x.id === b.dataset.inc); if (!t) return; const n = doneN(t), c = t.cnt || 1;
      if (n >= c) delete S.d[t.id]; else S.d[t.id] = [valid(t.id) ? S.d[t.id][0] : Math.floor((Date.now() - EP) / 60e3), n + 1];
      save(); soft(t); return; }
    if (b.dataset.rs) { delete S.d[b.dataset.rs]; save(); draw(); return; }
    if (b.dataset.op) { open = open === b.dataset.op ? null : b.dataset.op; root.querySelectorAll('.it').forEach(e => { const on = e.dataset.id === open; e.classList.toggle('op', on); const nm = e.querySelector('.nm'); if (nm) nm.setAttribute('aria-expanded', on); }); return; }
    if (b.dataset.pt) { pk = b.dataset.pt; addP = null; draw(); return; }
    if (b.dataset.ak) { addK = b.dataset.ak; redrawAdd('nmi'); return; }
    if (b.dataset.ap) { addP = b.dataset.ap; redrawAdd('nmi'); return; }
    if (b.dataset.adu != null) { addDu = +b.dataset.adu || 0; redrawAdd('nmi'); return; }
    // 아이콘 고르기 — 직접 넣기 칸: 화면을 다시 그리지 않고 고른 표시만 · 다시 누르면 고르기 취소
    if ('ico' in b.dataset) { icOpen(b, addI, k => { addI = k; const n = root.querySelector('[data-ico]'); if (n) { n.outerHTML = icBtn(k); root.querySelector('[data-ico]').focus({ preventScroll: true }); } }); return; }
    // 이미 넣은 숙제: 카드의 아이콘(또는 「아이콘 바꾸기」)을 누르면 고르는 칸이 열림
    if (b.dataset.ei) { const id = b.dataset.ei, x = S.c.find(x => x[0] === id); if (x) icOpen(b, x[3] && UI[x[3]] ? x[3] : '', k => { S.c = S.c.map(x => x[0] === id ? cFix([x[0], x[1], x[2], k, x[4]]) : x); save(); draw(); const f = [...root.querySelectorAll('.del[data-ei]')].find(e => e.dataset.ei === id); if (f) f.focus({ preventScroll: true }); }); return; }
    if (b.dataset.redo) { const id = b.dataset.redo; delete S.d[id]; if (S.p && !S.p.includes(id)) S.p.push(id); if (pick && !pick.includes(id)) pick.push(id); save(); draw(); return; }
    if (b.dataset.add) { addTask(b.dataset.add); return; }
    if (b.dataset.del) { const id = b.dataset.del; S.c = S.c.filter(x => x[0] !== id); delete S.d[id]; if (S.p) S.p = S.p.filter(x => x !== id); if (pick) pick = pick.filter(x => x !== id); save(); draw(); return; }
    if (b.dataset.pk) { const id = b.dataset.pk, on = !pick.includes(id); pick = pick.filter(x => x !== id); if (on) pick.push(id);
      const card = b.closest('.cc'); card.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.textContent = on ? '✓ 내 숙제에 넣음' : '+ 내 숙제에 넣기'; counts(); return; }
    if (b.dataset.pa) { const a = b.dataset.pa, inTab = t => D.R[t.r] && KD(t) === pk && !oneFin(t);
      if (a === 'def') pick = D.T.filter(t => t.def).map(t => t.id); else if (a === 'all') pick = [...new Set(pick.concat(D.T.filter(inTab).map(t => t.id)))]; else if (a === 'none') pick = pick.filter(id => { const t = D.T.find(x => x.id === id); return t && !inTab(t); });
      else if (a === 'ok') { S.p = D.T.filter(t => pick.includes(t.id)).map(t => t.id); pick = null; tab = 'mine'; addP = null; save(); }
      draw(); }
  }
  // 체크만 바뀐 경우: 화면을 다시 그리지 않고 고칠 곳만 바꿈 (취소선·퍼센트 원이 부드럽게 움직이게)
  function soft(t) {
    const el = root.querySelector(`.it[data-id="${t.id}"]`);
    if (!el || D.R[t.r].k === 't' || ask) { draw(); return; }
    const n = doneN(t), c = t.cnt || 1, dn = n >= c;
    el.classList.toggle('d', dn);
    const ck = el.querySelector('.ck'); ck.setAttribute('aria-pressed', dn); ck.setAttribute('aria-label', `${t.n} ${dn ? '완료 취소' : '완료'}`);
    if (isOne(t)) { const sm = el.querySelector('.nm small'); if (sm) sm.innerHTML = oneSub(t, dn, Date.now()); }
    const cn = el.querySelector('.cn'); if (cn) { cn.textContent = `${n}/${c}`; cn.classList.toggle('ok', dn); cn.setAttribute('aria-label', `${t.n} ${n}/${c}번 · 한 번 더`); }
    const g = el.closest('.grp'); if (g) { const L = [...g.querySelectorAll('.it')].map(e => D.T.find(x => x.id === e.dataset.id)).filter(Boolean); const k = L.filter(isDone).length, bar = g.querySelector('.gp i'); if (bar) bar.style.width = (L.length ? k / L.length * 100 : 0) + '%'; const oc = g.querySelector('.o1c'); if (oc) oc.textContent = oneCd(L); }
    const M = mine(), dl = M.filter(x => D.R[x.r] && KD(x) === 'd'), wk = M.filter(x => D.R[x.r] && D.R[x.r].k === 'w'), dd = dl.filter(isDone).length, wd = wk.filter(isDone).length, p = dl.length ? dd / dl.length : 0;
    const rg = root.querySelector('.ring'); if (rg) { rg.style.setProperty('--hwp', (p * 100).toFixed(1) + '%'); rg.querySelector('b').textContent = Math.round(p * 100) + '%'; }
    const st = root.querySelector('.sum .st'); if (st) { st.querySelector('b').textContent = `오늘 숙제 ${dl.length}개 중 ${dd}개`; st.querySelector('span').textContent = `이번 주 ${wk.length}개 중 ${wd}개`; }
  }
  function addTask(k) {
    const i = root.querySelector('.cc.add .nmi'), n = ((i && i.value) || '').replace(/[<>]/g, '').trim().slice(0, 30);
    if (!n) { if (i) { i.focus(); i.classList.add('er'); } return; }
    if (S.c.length >= 40 || !['d', 'w', 't', 'o'].includes(k)) return;
    // 1회용 마감: 직접 적은 시간이 있으면 그것 · 없으면 고른 단추 (0 = 마감 없음)
    const dh = k === 'o' ? Math.max(0, Math.min(9999, Math.round(+((root.querySelector('.cc.add .duh') || {}).value) || addDu || 0))) : 0;
    let id; do { id = 'u_' + (Date.now() % 2176782336).toString(36) + Math.floor(Math.random() * 1296).toString(36); id = id.slice(0, 12); } while (S.c.some(x => x[0] === id));
    S.c.push(cFix([id, k, n, addI, dh ? Math.floor((Date.now() - EP) / 60e3) + dh * 60 : 0])); if (pick && !pick.includes(id)) pick.push(id); if (S.p && !S.p.includes(id)) S.p.push(id);
    addI = ''; addDu = 0; addP = null; pk = k === 'w' ? 'w' : 'd'; // 넣은 카드가 보이는 탭으로
    save(); draw();
  }
  function counts() {
    const sel = new Set(pick), c = k => { const A = D.T.filter(t => D.R[t.r] && KD(t) === k && !oneFin(t)); return [A.filter(t => sel.has(t.id)).length, A.length]; };
    const d = c('d'), w = c('w'), tb = root.querySelectorAll('.seg.sub .c');
    if (tb[0]) tb[0].textContent = d[0] + '/' + d[1]; if (tb[1]) tb[1].textContent = w[0] + '/' + w[1];
    root.querySelectorAll('.pk .cat').forEach(ct => { const n = ct.querySelectorAll('.cc:not(.add)').length, on = ct.querySelectorAll('.cc.on').length, sm = ct.querySelector('.ch small'); if (sm) sm.textContent = on + '/' + n; });
    const f = root.querySelector('.pkf span'); if (f) f.textContent = `일일 ${d[0]}개 · 주간 ${w[0]}개 골랐어요`;
  }

  /* ---------- 👗 패션체크 ----------
   *   이번 주 정답: GET FCAPI → { w: { th, at, s: [{ sl, k, e: [쉬운 템], h: [100점 템], n: { 템: 메모 } }] } } (누구나) · PUT { w } (hw.fcedit = w)
   *   게임 데이터: data/hw/fc-meta.json (테마 th · 키워드 kw · 제작 직업 cj · 상인 np · 임무 ic · 퀘스트 qu · 업적 ac …) · fc-items-<부위>.json (c: 재화 · 상자 · i: [번호, 이름, 아이콘, 장비 레벨, 얻는 곳])
   *     얻는 곳 모양은 tools/fc-items-build.py 맨 위 (g 상점 · c 제작 · x 교환 · d 임무 · q 퀘스트 · a 업적 · k 상자 … · 'm' 장터 가능 · 'u' 거래 불가)
   *   가짐 체크: S.o (아이템 번호) — 숙제 기록과 같이 저장 */
  const FCAPI = '/api/fashion';
  const SL = { head: ['🎩', '머리'], body: ['👕', '몸통'], hands: ['🧤', '손'], legs: ['👖', '다리'], feet: ['👢', '발'], ears: ['💎', '귀걸이'], neck: ['📿', '목걸이'], wrist: ['🔗', '팔찌'], ring: ['💍', '반지'] };
  const SLK = Object.keys(SL);
  // 꼬리표: [그림, 글, 색 묶음(k-… · 「얻는 곳별로 보기」 칸)]
  const KN = { shop: ['🏪', '상점', 'shop'], craft: ['🔨', '제작', 'craft'], exch: ['🔁', '교환', 'exch'], dun: ['🚪', '던전', 'loot'], tri: ['⚔️', '토벌전', 'loot'], raid: ['🐉', '레이드', 'loot'], duty: ['⚔️', '임무', 'loot'],
    loot: ['⚔️', '루팅', 'loot'], mob: ['👾', '몬스터', 'loot'], fate: ['💥', '돌발', 'loot'], tmap: ['🗺️', '지도', 'loot'], box: ['🎁', '상자', 'loot'], pvp: ['🛡️', 'PvP', 'loot'],
    quest: ['📜', '퀘스트', 'q'], ach: ['🏅', '업적', 'q'], ret: ['🔔', '집사', 'q'], voy: ['⚓', '탐사', 'q'], desy: ['🧪', '분해', 'craft'],
    ev: ['🎉', '이벤트', 'ev'], perk: ['🎀', '특전', 'ev'], pay: ['💳', '유료', 'pay'], mb: ['📈', '장터', 'mb'], gone: ['🚫', '단종', 'etc'], etc: ['❔', '확인 중', 'etc'] };
  const fam = k => (KN[k] || KN.etc)[2];
  const COLS = [['shop', '🏪 상점에서 사기'], ['craft', '🔨 만들기'], ['exch', '🔁 교환'], ['loot', '⚔️ 임무·루팅'], ['mb', '📈 장터·그 밖']];
  const F = { st: 0, meta: null, mLoad: null, wk: null, wLoad: null, it: {}, list: {}, cu: {}, sLoad: {}, view: 'b', more: {}, cAll: false, ed: null, hist: null, hLoad: null, hAll: false, hOpen: false };
  try { if (localStorage.getItem(KEY + '.fcv') === 'c') F.view = 'c'; } catch (e) {}
  const authOn = () => AU() && window.JamAuth.ready && typeof window.JamAuth.can === 'function';
  const fcOk = () => !(authOn() && window.JamAuth.can('hw.fc') === 'h');
  const fcEdit = () => authOn() && !!window.JamAuth.user && window.JamAuth.can('hw.fcedit') === 'w';
  const won = n => Number(n || 0).toLocaleString('ko-KR');
  const nq = s => String(s || '').replace(/\s+/g, '').toLowerCase();
  const getJ = u => fetch(u).then(r => { if (!r.ok) throw new Error('응답 ' + r.status); return r.json(); });
  function fcMeta() { return F.mLoad || (F.mLoad = getJ('./data/hw/fc-meta.json?v=' + VER).then(j => { F.meta = j; F.thM = new Map(j.th); F.kwM = new Map(j.kw); return j; }).catch(e => { F.mLoad = null; throw e; })); }
  function fcSlot(sl) {
    if (!SL[sl]) return Promise.resolve();
    return F.sLoad[sl] || (F.sLoad[sl] = getJ(`./data/hw/fc-items-${sl}.json?v=${VER}`).then(j => { Object.assign(F.cu, j.c || {}); F.list[sl] = j.i || []; for (const x of F.list[sl]) F.it[x[0]] = x; }).catch(e => { delete F.sLoad[sl]; throw e; }));
  }
  // 서버가 준 정답 모양 확인 (이상한 칸은 버림)
  function wOk(w) {
    if (!w || typeof w !== 'object' || !Number.isInteger(w.th) || !Array.isArray(w.s)) return null;
    const ids = a => Array.isArray(a) ? a.filter(x => Number.isInteger(x) && x > 0 && x < 1e7).slice(0, 8) : [];
    const s = w.s.slice(0, 6).filter(x => x && SL[x.sl] && Number.isInteger(x.k)).map(x => {
      const n = {}; if (x.n && typeof x.n === 'object') for (const k of Object.keys(x.n)) if (/^\d{1,7}$/.test(k) && typeof x.n[k] === 'string') n[k] = x.n[k].replace(/[<>]/g, '').slice(0, 60);
      return { sl: x.sl, k: x.k, e: ids(x.e), h: ids(x.h), n };
    });
    return s.length ? { th: w.th, at: +w.at || 0, s } : null;
  }
  function fcWeek() { return F.wLoad || (F.wLoad = call('GET', FCAPI).then(j => wOk(j && j.w)).catch(() => null).then(w => { F.sv = w; return w; })); }
  /* 이번 주 테마 번호: 한국 서버도 글로벌과 같은 주에 같은 테마 (테마 번호 = 글로벌 주 번호 + 9 · 2018~2026 기록으로 확인)
   *   화요일 오후 5시(주간 초기화)에 바뀜 — 2026-12-15(화) 17:00 부터 473 「광대 임금님」(글로벌 464주) */
  const FC0 = { th: 473, at: Date.UTC(2026, 11, 15, 8) }, WK = 6048e5;
  const fcRow = now => FC0.th + Math.floor((now - FC0.at) / WK);
  // 보여 줄 주: 이번 주에 넣은 서버 정답 → 기록(fc-hist)에 있는 이번 주 테마 → (지난) 서버 정답
  function fcPick(now) {
    const row = fcRow(now), sv = F.sv; F.pRow = row;
    if (sv && sv.at >= lastAt(2, 17, now)) return (F.wk = sv);
    const w = F.hist && F.hist.wk.find(x => x.s.length && x.th.includes(row));
    if (w) return (F.wk = { th: row, at: FC0.at + (row - FC0.th) * WK, auto: true, s: w.s.slice(0, 6).map(([sl, k]) => ({ sl, k, e: [], h: [], n: {} })) });
    return (F.wk = sv);
  }
  /* 지난 주 기록: data/hw/fc-hist.json — { upd, wk: [[테마 번호(같은 이름이 여럿이면 배열) | null, 테마 이름, 날짜, [[부위, 키워드], …]]] (최근 주가 앞),
   *   kw: { 키워드: { 부위: [템 번호 — 자주 나온 순] } } } · 패션체크 탭을 열 때만 받음 · 못 받으면 없는 것처럼 */
  function fcHist() {
    return F.hLoad || (F.hLoad = getJ('./data/hw/fc-hist.json?v=' + VER).then(j => {
      if (!j || !Array.isArray(j.wk) || !j.kw || typeof j.kw !== 'object') return null;
      const wk = j.wk.filter(w => Array.isArray(w) && typeof w[1] === 'string' && Array.isArray(w[3])).map(w => ({ th: Array.isArray(w[0]) ? w[0].filter(Number.isInteger) : Number.isInteger(w[0]) ? [w[0]] : [], nm: w[1], d: typeof w[2] === 'string' ? w[2] : '', s: w[3].filter(x => Array.isArray(x) && SL[x[0]] && Number.isInteger(x[1])) }));
      F.hist = { upd: j.upd || '', wk, kw: j.kw }; return F.hist;
    }).catch(() => null));
  }
  // 그 키워드 · 부위로 예전에 나온 템 (자주 나온 순)
  const hItems = (k, sl) => { const o = F.hist && F.hist.kw[k], a = o && o[sl]; return Array.isArray(a) ? a.filter(x => Number.isInteger(x) && x > 0) : []; };
  // 그 테마가 나온 가장 최근 주 (부위가 적힌 주만) — 같은 이름 테마(다시 나온 주)는 번호가 달라 이름으로도 찾음
  function hWeek(th) {
    if (!F.hist || th == null) return null;
    const nm = nq(thName(th));
    return F.hist.wk.find(w => w.s.length && (w.th.includes(th) || nq(w.nm) === nm)) || null;
  }
  // 정답에 부위 · 키워드만 있고 템이 없으면 지난 기록 템으로 채워 보여 줌 (hx 표시) — 구하기 쉬운 템(상점 → 제작 → 교환 → 장터) 먼저
  //   기록에서 채운 이번 주(auto)는 앞 8개 = 추천, 나머지 = 「더 보기」
  const EZ = { shop: 0, craft: 1, exch: 2, mb: 3, loot: 4, q: 4, ev: 5, pay: 5, etc: 6 };
  function easy(L) { return L.map((id, i) => ({ id, i, r: srcOf(id) })).sort((a, b) => EZ[fam(a.r.k)] - EZ[fam(b.r.k)] || (a.r.k === 'gone') - (b.r.k === 'gone') || (a.r.k === 'shop' ? a.r.gil - b.r.gil : 0) || a.i - b.i).map(x => x.id); }
  function hx(s) {
    if (s.e.length || s.h.length) return s;
    let L = hItems(s.k, s.sl).filter(id => !F.list[s.sl] || F.it[id]);
    if (!L.length) return s;
    if (F.list[s.sl]) L = easy(L);
    const au = !!(F.wk && F.wk.auto);
    return Object.assign({}, s, { e: L.slice(0, 8), h: au ? L.slice(8, 40) : [], hx: !au, ax: au });
  }
  const fcSlots = () => F.wk ? Promise.all(F.wk.s.map(s => fcSlot(s.sl).catch(() => null))) : Promise.resolve();
  function fcLoad() {
    F.st = 1;
    return Promise.all([fcMeta().catch(() => null), fcWeek(), fcHist()])
      .then(() => { fcPick(Date.now()); return fcSlots(); })
      .then(() => { F.st = 2; if (tab === 'fc') draw(); });
  }
  // 채점: 금요일 오후 5시 ~ 화요일 오후 5시 (주간 초기화) · 한국 시간
  function lastAt(dow, h, now) { const k = new Date(now + KST); let t = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate(), h) - KST; t -= ((new Date(t + KST).getUTCDay() - dow + 7) % 7) * 864e5; if (t > now) t -= 7 * 864e5; return t; }
  function fcJudge(now) { const fri = lastAt(5, 17, now), tue = lastAt(2, 17, now); return fri > tue ? { on: true, at: tue + 7 * 864e5 } : { on: false, at: fri + 7 * 864e5 }; }
  const thName = id => (F.thM && F.thM.get(id)) || `테마 ${id}`;
  const kwName = id => (F.kwM && F.kwM.get(id)) || `키워드 ${id}`;
  const own = id => S.o.includes(id);
  const wS = () => F.wk.s.map(hx).sort((a, b) => SLK.indexOf(a.sl) - SLK.indexOf(b.sl));
  // 「지역 · NPC X 12.3 Y 4.5 외 2곳」 — 자리를 모르는 NPC 는 이름만 · 시즌 이벤트 때만 나오는 NPC 는 표시
  function npcT(i, more) {
    const n = F.meta && i >= 0 && F.meta.np[i]; if (!n) return '';
    return (n[2] ? `${n[1]} · ${n[0]} X ${n[2]} Y ${n[3]}` : n[1] ? `${n[1]} · ${n[0]}` : n[0]) + (more > 0 ? ` 외 ${more}곳` : '') + (n[4] ? ' (시즌 이벤트 때만)' : '');
  }
  // 조사 고르기 (받침 있으면 a · 없으면 b) — 숫자로 끝나면 읽는 소리로 (0 영 · 1 일 · 3 삼 · 6 육 · 7 칠 · 8 팔 = 받침)
  const josa = (w, a, b) => { const ch = String(w).replace(/[^가-힣0-9A-Za-z]+$/, '').slice(-1), c = ch.charCodeAt(0); return c >= 0xac00 && c <= 0xd7a3 ? ((c - 0xac00) % 28 ? a : b) : '013678'.includes(ch) ? a : b; };
  const mt = (k, i) => (F.meta && F.meta[k] && F.meta[k][i]) || null;
  // 임무 이름들: 「이름 · 이름 외 2곳」
  //   앞부분이 같은 이름(레이드 층)은 한 번만: 「차원의 틈 오메가: 델타편 1 · 2 · 3 · 4」
  function dutyT(a, tot) {
    let L = (a || []).map(i => mt('ic', i)).filter(Boolean).map(x => x[0]); if (!L.length) return '';
    if (L.length > 1) { let n = 0; while (n < L[0].length && L.every(x => x[n] === L[0][n])) n++; n = L[0].lastIndexOf(' ', n - 1) + 1; if (n >= 4 && L.every(x => x.length > n)) L = [L[0]].concat(L.slice(1).map(x => x.slice(n))); }
    return L.join(' · ') + (tot > L.length ? ` 외 ${tot - L.length}곳` : '');
  }
  const cuN = id => (F.cu[id] && F.cu[id][0]) || '교환 재화';
  const OTH = { vet: ['perk', '이용 기간 보상이에요 (글로벌 서버 기준)'], nov: ['quest', '초보자의 집 훈련을 마치면 받아요'], unrel: ['etc', '게임에 들어왔지만 아직 풀리지 않았어요'], ce: ['perk', '소장판 특전이에요 (글로벌 서버 기준)'],
    pre: ['perk', '예약 구매 특전이에요 (글로벌 서버 기준)'], raf: ['perk', '친구 초대 보상이에요'], con: ['perk', '공식 대회 · 행사 상품이에요'], cact: ['perk', '점보 선인장 복권 1등 상품이에요'], mtt: ['ev', '모그모그★컬렉션 때 교환해요'],
    gone: ['gone', '지금은 얻을 수 없어요'], old: ['gone', '옛 버전(1.0) 장비라 지금은 얻을 수 없어요'], none: ['gone', '게임에 풀리지 않은 템이에요'] };
  const DK = ['dun', 'tri', 'raid', 'duty', 'duty'];
  // 얻는 법 한 가지 → { k: 꼬리표, t: 글, gil } (모르는 모양이면 null)
  function way(x) {
    if (x === '$') return { k: 'pay', t: '유료 상점(글로벌 모그 스테이션) 판매 템이에요' };
    if (x === 'z') return { k: 'gone', t: '지금은 얻을 수 없어요' };
    if (!Array.isArray(x)) return null;
    const q = (k, i) => { const n = mt(k, i); return n ? (Array.isArray(n) ? n : [n]) : null; };
    switch (x[0]) {
      case 'g': return { k: 'shop', gil: x[1] || 0, t: [npcT(x[2], x[3]), x[1] ? won(x[1]) + '길' : ''].filter(Boolean).join(' · ') || '길 상점' };
      case 'c': return { k: 'craft', t: `${(F.meta && F.meta.cj[x[1]]) || '제작'} Lv${x[2]}` };
      case 'x': {
        const cost = [[x[1], x[2]]]; for (let i = 5; i + 1 < x.length; i += 2) cost.push([x[i], x[i + 1]]);
        const free = !x[2], cu = F.cu[x[1]], from = !free && cu && cu[2] ? dutyT(cu[2], 0) : '';
        return { k: 'exch', t: [free ? '그냥 받아요' : cost.map(([c, n]) => `${cuN(c)} ×${won(n)}`).join(' + '), npcT(x[3], x[4]) || '교환하는 곳 확인 중', from ? `「${cu[0]}」${josa(cu[0], '은', '는')} ${from}에서 나와요` : ''].filter(Boolean).join(' · ') };
      }
      case 'd': { const f = mt('ic', (x[1] || [])[0]); return f ? { k: DK[f[1]] || 'duty', t: dutyT(x[1], x[2] || 0) } : null; }
      case 'q': case 'e': { const n = q('qu', x[1]); return n ? { k: x[0] === 'e' ? 'ev' : 'quest', t: [`${x[0] === 'e' ? '시즌 이벤트 ' : ''}퀘스트 「${n[0]}」 보상`, npcT(x[2])].filter(Boolean).join(' · ') } : null; }
      case 'a': { const n = q('ac', x[1]); return n ? { k: 'ach', t: `업적 「${n[0]}」 보상` } : null; }
      case 'b': { const n = q('mo', x[1]); return n ? { k: 'mob', t: [`「${n[0]}」${josa(n[0], '을', '를')} 잡으면 나와요`, n[1], x[2] > 1 ? `외 ${x[2] - 1}종` : ''].filter(Boolean).join(' · ') } : null; }
      case 'f': { const n = q('fa', x[1]); return n ? { k: 'fate', t: [`돌발 임무 「${n[0]}」`, n[1], x[2] > 1 ? `외 ${x[2] - 1}곳` : ''].filter(Boolean).join(' · ') } : null; }
      case 'v': { const n = q('ve', x[1]); return n ? { k: 'ret', t: `집사에게 맡기면 가져와요 · ${n[0]}${x[2] > 1 ? ` 외 ${x[2] - 1}종` : ''}` } : null; }
      case 'y': { const n = q('vo', x[2]); return n ? { k: 'voy', t: `${x[1] === 1 ? '잠수함' : '비공정'} 탐사 · ${n[0]}${x[3] > 1 ? ` 외 ${x[3] - 1}곳` : ''}` } : null; }
      case 't': return { k: 'tmap', t: `보물지도 「${cuN(x[1])}」${x[2] > 1 ? ` 외 ${x[2] - 1}종` : ''}` };
      case 'k': { const w = x[2] ? way(x[2]) : null, bx = `「${cuN(x[1])}」${josa(cuN(x[1]), '을', '를')} 열면 나와요`; return w ? { k: w.k, t: `${bx} · ${w.t}` } : { k: 'box', t: bx }; }
      case 'r': return { k: 'desy', t: `「${cuN(x[1])}」${josa(cuN(x[1]), '을', '를')} 분해하면 나와요` };
      case 'p': return { k: 'pvp', t: `PvP 시리즈 ${x[1]} · 레벨 ${x[2]} 보상` };
      case 'o': { const o = OTH[x[1]]; return o ? { k: o[0], t: o[1] } : null; }
    }
    return null;
  }
  // 얻는 법 고르기: 상점 → 제작 → 교환 → 임무 → 퀘스트 → 업적 → … (자료에 적힌 순서) → 메모(루팅 · 이벤트) → 장터 → 확인 중
  //   교환하는 곳을 모르는 교환 · 지금은 못 얻는 것은 맨 뒤 · all = 아는 방법 전부 (마우스를 대면 보임)
  const WO = 'gcxdqakfbtvypre$oz';
  function srcOf(id, note) {
    const it = F.it[id], L = it ? it[4] : [], m = L.includes('m'), nt = note ? String(note) : '';
    const ws = L.filter(x => x !== 'm' && x !== 'u').map(x => ({ x, w: way(x) })).filter(o => o.w)
      .sort((a, b) => (a.w.k === 'gone') - (b.w.k === 'gone') || (a.x[0] === 'x' && a.x[3] < 0) - (b.x[0] === 'x' && b.x[3] < 0) || WO.indexOf(a.x[0]) - WO.indexOf(b.x[0])).map(o => o.w);
    let w = ws[0], k, t = '';
    const strong = w && (w.k === 'shop' || w.k === 'craft' || w.k === 'exch');
    if (w && (strong || !nt || fam(w.k) === 'loot' || fam(w.k) === 'q')) { k = w.k; t = w.t; }
    else if (nt) k = /이벤트|축제|기간 한정|시즌/.test(nt) ? 'ev' : 'loot';
    else if (w && !m) { k = w.k; t = w.t; }
    else if (m) { k = 'mb'; t = '장터에서 살 수 있어요'; }
    else { k = 'etc'; t = '얻는 곳 확인 중이에요'; }
    if (nt) t = t ? `${t} · ${nt}` : nt;
    if (m && k !== 'mb') t += ' · 장터에서도 팔아요';
    const all = [t].concat(ws.filter(o => o.t !== (w && k === w.k ? w.t : '')).map(o => `${KN[o.k][1]}: ${o.t}`));
    return { k, t, gil: (k === 'shop' && w && w.gil) || 0, all: all.join('\n') };
  }
  const icoH = it => it && it[2] ? `<img class="ic" src="${ICO(it[2])}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : '<span class="ic"></span>';
  const itName = id => (F.it[id] && F.it[id][1]) || `아이템 ${id}`;
  const ckH = (id, nm, o) => `<button type="button" class="ck" data-own="${id}" aria-pressed="${o}" aria-label="${esc(nm)} ${o ? '가짐 취소' : '가짐'}"><i></i></button>`;
  // 아직 준비 안 된 부위: 그 부위 템을 하나도 안 가졌으면 첫 템(쉬운 템 우선)을 살 것으로 셈
  function fcTot() {
    const L = wS(), cnt = {}; let miss = 0, gil = 0;
    for (const s of L) { if (s.e.concat(s.h).some(own)) continue; const id = s.e[0] || s.h[0]; if (!id) continue; const r = srcOf(id, s.n[id]); miss++; cnt[r.k] = (cnt[r.k] || 0) + 1; if (r.k === 'shop') gil += r.gil; }
    return { miss, gil, cnt, n: L.length };
  }
  function totHtml() {
    const T = fcTot(), parts = Object.keys(KN).filter(k => T.cnt[k]).map(k => `${KN[k][1]} ${T.cnt[k]}`).join(' · ');
    if (!T.miss) return `<span class="ftl"><b>🎉 ${T.n}부위 모두 준비됐어요</b><span>장미 가면에게 보여 주러 가요</span></span>`;
    return `<span class="ftl"><b>아직 없는 템 ${T.miss}개</b>${T.gil ? `<span title="상점 값만 더했어요">장보기 예상 약 ${won(T.gil)}길</span>` : ''}</span>${parts ? `<span class="pl fsum">${parts}</span>` : ''}`;
  }
  function frow(s, id) {
    const it = F.it[id], r = srcOf(id, s.n[id]), o = own(id), nm = itName(id);
    return `<div class="fir${o ? ' d' : ''}" data-oid="${id}">${icoH(it)}<b class="fin">${esc(nm)}</b><span class="fpk"><span class="pl k-${fam(r.k)}">${KN[r.k][1]}</span></span><span class="fwh" title="${esc(r.all)}">${esc(r.t)}</span>${ckH(id, nm, o)}</div>`;
  }
  function fslot(s) {
    const mo = !!F.more[s.sl], noE = !s.e.length;
    return `<div class="fsl"><span class="fsn">${SL[s.sl][0]} ${SL[s.sl][1]}</span><b class="fkw">${esc(kwName(s.k))}</b><div class="fis">
      ${s.hx ? `<div class="fhr"><span class="pl fhp">지난 기록</span><span>예전에 이 키워드로 나온 템이에요</span></div>` : ''}
      ${s.e.map(id => frow(s, id)).join('')}
      ${s.h.length ? (noE ? `<div class="ftr">100점 템</div>${s.h.map(id => frow(s, id)).join('')}`
        : `<button type="button" class="fmo" data-more="${s.sl}" aria-expanded="${mo}">${mo ? (s.ax ? '접기' : '100점 템 접기') : `+ 더 보기 · ${s.ax ? '다른' : '100점'} 템 ${s.h.length}개`}</button>${mo ? `<div class="ftr">${s.ax ? '이 키워드로 점수를 받는 다른 템' : '100점 템'}</div>${s.h.map(id => frow(s, id)).join('')}` : ''}`) : ''}
      ${noE && !s.h.length ? '<p class="fno">아직 템이 없어요</p>' : ''}</div></div>`;
  }
  function fcB() {
    return `<div class="card fcb"><div class="fbh"><span>부위</span><span>키워드</span><div class="fih"><span></span><span>추천 템</span><span>얻는 법</span><span>어디서</span><span>가짐</span></div></div>
      ${wS().map(fslot).join('')}<div class="ftot">${totHtml()}</div></div>`;
  }
  function fcC() {
    const G = { shop: [], craft: [], exch: [], loot: [], mb: [] };
    for (const s of wS()) {
      const ids = s.e.concat(F.cAll || !s.e.length ? s.h : []);
      for (const id of ids) {
        const r = srcOf(id, s.n[id]), o = own(id), nm = itName(id), hi = !s.e.includes(id), col = G[fam(r.k)] ? fam(r.k) : 'mb';
        G[col].push(`<div class="fcard${o ? ' d' : ''}" data-oid="${id}">${icoH(F.it[id])}<b class="fin">${esc(nm)}</b><span class="fps"><span class="pl fsp">${SL[s.sl][1]}</span>${hi ? '<span class="pl f100">100점</span>' : ''}${s.hx ? '<span class="pl fhp">지난 기록</span>' : ''}${col === 'mb' || col === 'loot' ? `<span class="pl k-${fam(r.k)}">${KN[r.k][1]}</span>` : ''}</span>${ckH(id, nm, o)}<small class="fwc" title="${esc(r.all)}">${esc(r.t)}</small></div>`);
      }
    }
    const hasH = F.wk.s.some(s => s.e.length && s.h.length);
    return `${hasH ? `<div class="fcopt"><button type="button" class="bt${F.cAll ? ' on' : ''}" data-call="1" aria-pressed="${F.cAll}">${F.cAll ? '100점 템도 보는 중' : '+ 100점 템도 같이 보기'}</button></div>` : ''}
      <div class="fcc">${COLS.filter(([k]) => G[k].length).map(([k, t]) => `<section class="fcol c-${k}"><h4><span>${t}</span><span class="pl fcn2">${G[k].length}개</span></h4>${G[k].join('')}</section>`).join('')}</div>
      <div class="card ftot fct2">${totHtml()}</div>`;
  }
  function fcView() {
    if (F.st === 0) fcLoad();
    if (F.st < 2) return '<div class="card emp">패션체크 정답 받는 중…</div>';
    if (F.ed) return fcEditor();
    // 화요일 오후 5시가 지나 테마가 바뀌었으면 다시 고름 (켜 둔 채로 넘어가도)
    if (F.pRow !== fcRow(Date.now())) { fcPick(Date.now()); if (F.wk && F.wk.s.some(s => !F.list[s.sl])) fcSlots().then(() => { if (tab === 'fc') draw(); }); }
    const edB = fcEdit() ? '<button type="button" class="bt fced" data-fed="1">✏️ 이번 주 정답 넣기</button>' : '';
    const fl = D.T.find(t => t.id === 'fashion'), loc = (fl && where(fl)) || '📍 골드 소서 · 장미 가면';
    const rn = F.thM && F.thM.get(F.pRow);
    if (!F.wk || !F.meta) return `<div class="card emp fem"><span class="fe0" aria-hidden="true">👗</span><b>${rn ? `이번 주 테마 「${esc(rn)}」` : '이번 주 패션체크'}</b><p>부위 · 키워드 정답이 아직 안 올라왔어요</p><p>화요일 오후 5시에 테마가 바뀌고, 금요일 오후 5시부터 채점해요</p><p class="floc">${loc}</p>${edB}</div>${histH()}`;
    const now = Date.now(), j = fcJudge(now), cur = F.wk.at >= lastAt(2, 17, now);
    return `<div class="card fch"><span class="fce" aria-hidden="true">👗</span><div class="fcn"><div class="fcr"><b class="fth">「${esc(thName(F.wk.th))}」</b><span class="pl ${cur ? 'fwk' : 'fold'}">${cur ? '이번 주' : '지난 주 정답'}</span></div><small>${loc}</small><small>🗓️ 금요일 오후 5시 ~ 화요일 오후 5시 채점</small>${F.wk.auto ? '<small>📚 기록된 정답 · 구하기 쉬운 템부터</small>' : ''}</div>
      <div class="fcd"><b class="cd" data-fc="1">${left(j.at - now)}</b><span>${j.on ? '채점 끝까지' : '채점 시작까지'}</span></div></div>
      <div class="fbar"><div class="seg fv" role="tablist" aria-label="패션체크 보기"><button type="button" data-fv="b" class="${F.view === 'b' ? 'on' : ''}" role="tab" aria-selected="${F.view === 'b'}"><span>📋</span>착장표</button><button type="button" data-fv="c" class="${F.view === 'c' ? 'on' : ''}" role="tab" aria-selected="${F.view === 'c'}"><span>🛍️</span>얻는 곳별로 보기</button></div>
      <span class="fhint">${F.wk.auto ? '부위마다 「더 보기」로 다른 템도 볼 수 있어요' : '80점 맞추기 · 100점은 부위마다 「더 보기」'}</span>${edB}</div>
      ${F.view === 'c' ? fcC() : fcB()}${histH()}`;
  }
  // 📚 지난 주들 (접힘) — 테마 · 날짜 · 부위별 키워드
  function histH() {
    const H = F.hist; if (!H || !F.meta) return '';
    const L = H.wk.filter(w => w.s.length), N = 20, show = F.hAll ? L : L.slice(0, N);
    if (!L.length) return '';
    const row = w => `<div class="fhw"><span class="fhd">${esc(w.d.replace(/-/g, '.'))}</span><b class="fhn">「${esc(w.th.length ? thName(w.th[0]) : w.nm)}」</b><span class="fhks">${w.s.map(([sl, k]) => `<span class="pl fhk">${SL[sl][1]} · ${esc(kwName(k))}</span>`).join('')}</span></div>`;
    return `<details class="card fhs"${F.hOpen ? ' open' : ''}><summary><span class="fhsT">📚 지난 주들</span><span class="pl fcn2">${L.length}주</span><span class="fhsU">${H.upd ? esc(H.upd.replace(/-/g, '.')) + '까지' : ''}</span></summary>
      <div class="fhl">${show.map(row).join('')}</div>${L.length > N ? `<button type="button" class="fmo fhm" data-hall="1">${F.hAll ? '접기' : `+ ${L.length - N}주 더 보기`}</button>` : ''}</details>`;
  }

  /* 관리자: 이번 주 정답 넣기 */
  function edOpen() {
    const w = F.wk;
    F.ed = { th: w ? w.th : null, s: w ? w.s.map(s => ({ sl: s.sl, k: s.k, e: s.e.slice(), h: s.h.slice(), n: Object.assign({}, s.n) })) : [{ sl: 'head', k: null, e: [], h: [], n: {} }], msg: '' };
    Promise.all([fcMeta()].concat(F.ed.s.map(s => fcSlot(s.sl)))).then(() => draw(), () => draw());
    draw();
  }
  // 아직 아무것도 안 넣은 편집 화면인지 (그럴 때만 테마를 고르면 바로 채움 — 넣던 것은 덮지 않음)
  const edBlank = E => E.s.every(s => s.k == null && !s.e.length && !s.h.length);
  // 지난 기록으로 부위 · 키워드 · 쉬운 템(키워드별로 자주 나온 템 8개까지) 채우기
  function edFill() {
    const E = F.ed, w = E && hWeek(E.th); if (!w) { draw(); return; }
    E.s = w.s.slice(0, 6).map(([sl, k]) => ({ sl, k, e: [], h: [], n: {} }));
    E.hf = w.d; E.msg = '';
    const put = () => { for (const s of E.s) if (!s.e.length) s.e = hItems(s.k, s.sl).filter(id => !F.list[s.sl] || F.it[id]).slice(0, 8); };
    put(); draw();
    Promise.all(E.s.map(s => fcSlot(s.sl).catch(() => null))).then(() => { if (F.ed === E) { put(); draw(); } });
  }
  function edSlot(s, i) {
    const hN = s.k != null && s.e.length < 8 ? Math.min(8 - s.e.length, hItems(s.k, s.sl).filter(id => !s.e.includes(id) && !s.h.includes(id) && (!F.list[s.sl] || F.it[id])).length) : 0;
    const lst = (L, t) => `<div class="fet"><span class="fel">${t}</span>${L.length ? L.map(id => `<div class="fec">${icoH(F.it[id])}<b>${esc(itName(id))}</b><input type="text" maxlength="60" data-note="${i}:${id}" value="${esc(s.n[id] || '')}" placeholder="메모 (예: 던전 이름 · 2넴 상자)" aria-label="${esc(itName(id))} 메모"><button type="button" class="fx" data-rmit="${i}:${id}" aria-label="${esc(itName(id))} 빼기">✕</button></div>`).join('') : '<span class="fmu">위에서 템을 찾아 넣어 주세요</span>'}</div>`;
    return `<div class="fes"><div class="fer"><select data-sl="${i}" aria-label="부위">${SLK.map(k => `<option value="${k}"${k === s.sl ? ' selected' : ''}>${SL[k][0]} ${SL[k][1]}</option>`).join('')}</select>
      <div class="fdd"><input type="search" data-q="kw" data-i="${i}" placeholder="키워드 찾기" aria-label="키워드 찾기" autocomplete="off"><div class="dd"></div></div>
      ${s.k != null ? `<span class="pl fsel">${esc(kwName(s.k))}</span>` : '<span class="fmu">키워드를 골라 주세요</span>'}<button type="button" class="lnk frm" data-rmsl="${i}">부위 빼기</button></div>
      ${hN ? `<div class="fhq"><button type="button" class="bt fhb" data-hadd="${i}">📚 이 키워드로 알려진 템 ${hN}개 넣기</button></div>` : ''}
      <div class="fdd wide"><input type="search" data-q="it" data-i="${i}" placeholder="${SL[s.sl][1]} 템 이름으로 찾기" aria-label="${SL[s.sl][1]} 템 찾기" autocomplete="off"><div class="dd"></div></div>
      ${lst(s.e, '쉬운 템 (80점)')}${lst(s.h, '100점 템')}</div>`;
  }
  function fcEditor() {
    const E = F.ed;
    if (!F.meta) return '<div class="card emp">테마 목록 받는 중…</div>';
    const hw = E.th != null ? hWeek(E.th) : null;
    return `<div class="card fed"><div class="feh"><b>✏️ 이번 주 정답 넣기</b><small>쉬운 템(80점)을 먼저 넣고, 100점 템은 따로 넣어 주세요. 부위는 6개, 목록마다 템은 8개까지예요.</small></div>
      <div class="fer"><span class="fel">테마</span><div class="fdd"><input type="search" data-q="th" placeholder="테마 이름으로 찾기" aria-label="테마 찾기" autocomplete="off"><div class="dd"></div></div>${E.th != null ? `<b class="fsel2">「${esc(thName(E.th))}」</b>` : '<span class="fmu">아직 안 골랐어요</span>'}${hw ? `<button type="button" class="bt fhb" data-hfill="1">📚 지난 기록으로 채우기</button>` : ''}</div>
      ${E.hf ? `<p class="fhi"><span class="pl fhp">지난 기록</span><span>${esc(E.hf.replace(/-/g, '.'))}에 나온 부위 · 키워드와 자주 나온 템으로 채웠어요. 확인하고 고쳐 주세요.</span></p>` : hw ? `<p class="fhi"><span>${esc(hw.d.replace(/-/g, '.'))}에 같은 테마가 나왔어요 · 부위 ${hw.s.length}개</span></p>` : ''}
      ${E.s.map(edSlot).join('')}
      ${E.s.length < 6 ? '<button type="button" class="bt" data-addsl="1">+ 부위 더하기</button>' : ''}
      <div class="fft"><span class="fmsg">${esc(E.msg || '')}</span><button type="button" class="bt" data-edx="1">취소</button><button type="button" class="bt pri" data-edsave="1">저장</button></div></div>`;
  }
  function edMsg(m) { if (!F.ed) return; F.ed.msg = m; const e = root.querySelector('.fed .fmsg'); if (e) e.textContent = m; }
  function edSave() {
    const E = F.ed;
    if (E.th == null) return edMsg('테마를 골라 주세요');
    if (!E.s.length) return edMsg('부위를 하나 이상 넣어 주세요');
    const bad = E.s.find(s => s.k == null || !(s.e.length + s.h.length || hItems(s.k, s.sl).length)); // 템이 없어도 지난 기록 템이 있으면 그것을 보여 줌
    if (bad) return edMsg(`${SL[bad.sl][1]}: 키워드와 템을 넣어 주세요`);
    const w = { th: E.th, at: Date.now(), s: E.s.map(s => { const n = {}; for (const id of s.e.concat(s.h)) { const v = String(s.n[id] || '').replace(/[<>]/g, '').trim().slice(0, 60); if (v) n[id] = v; } return { sl: s.sl, k: s.k, e: s.e.slice(0, 8), h: s.h.slice(0, 8), n }; }) };
    edMsg('저장하는 중…');
    call('PUT', FCAPI, { w }).then(j => { F.wk = F.sv = wOk(j && j.w) || wOk(w); F.ed = null; F.wLoad = Promise.resolve(F.wk); return Promise.all(F.wk.s.map(s => fcSlot(s.sl).catch(() => null))); })
      .then(() => draw()).catch(e => edMsg(e.status === 403 ? '권한이 없어요' : '저장하지 못했어요 — ' + e.message));
  }
  // 고른 뒤에도 찾던 글자 · 결과를 그대로 (템 여러 개를 이어서 넣기 좋게)
  function redrawKeep(q) {
    const el = q && root.querySelector(q), v = el ? el.value : '';
    draw();
    const n = q && root.querySelector(q); if (n && v) { n.value = v; n.focus(); fcInput({ target: n }); }
  }
  function fcClick(b) {
    const d = b.dataset;
    if (d.own) { ownT(+d.own); return true; }
    if (d.more) { F.more[d.more] = !F.more[d.more]; draw(); return true; }
    if (d.fv) { F.view = d.fv === 'c' ? 'c' : 'b'; try { localStorage.setItem(KEY + '.fcv', F.view); } catch (e) {} draw(); return true; }
    if (d.call) { F.cAll = !F.cAll; draw(); return true; }
    if (d.fed) { if (fcEdit()) edOpen(); return true; }
    if (d.hall) { F.hAll = !F.hAll; F.hOpen = true; draw(); return true; } // 지난 주들 「더 보기」 (편집 화면 밖에서 눌림)
    const E = F.ed; if (!E) return false;
    if (d.pth) { E.th = +d.pth; E.msg = ''; E.hf = ''; if (edBlank(E)) edFill(); else draw(); return true; }
    if (d.hfill) { edFill(); return true; }
    if (d.pkw) { const [i, k] = d.pkw.split(':').map(Number); if (E.s[i]) E.s[i].k = k; draw(); return true; }
    if (d.hadd) { const s = E.s[+d.hadd]; if (s) { const L = hItems(s.k, s.sl).filter(id => !s.e.includes(id) && !s.h.includes(id)); for (const id of L) { if (s.e.length >= 8) break; s.e.push(id); } } draw(); return true; }
    if (d.padd) {
      const [i, l, id] = d.padd.split(':'), s = E.s[+i], n = +id;
      if (s && (l === 'e' || l === 'h')) { s.e = s.e.filter(x => x !== n); s.h = s.h.filter(x => x !== n); if (s[l].length < 8) { s[l].push(n); E.msg = ''; } else E.msg = '한 목록에 8개까지 넣을 수 있어요'; }
      redrawKeep(`.fed input[data-q="it"][data-i="${+i}"]`); return true;
    }
    if (d.rmit) { const [i, id] = d.rmit.split(':').map(Number), s = E.s[i]; if (s) { s.e = s.e.filter(x => x !== id); s.h = s.h.filter(x => x !== id); delete s.n[id]; } draw(); return true; }
    if (d.rmsl) { E.s.splice(+d.rmsl, 1); draw(); return true; }
    if (d.addsl) { if (E.s.length < 6) { const used = E.s.map(s => s.sl), sl = SLK.find(k => !used.includes(k)) || 'head'; E.s.push({ sl, k: null, e: [], h: [], n: {} }); fcSlot(sl).then(() => draw(), () => draw()); } draw(); return true; }
    if (d.edx) { F.ed = null; draw(); return true; }
    if (d.edsave) { edSave(); return true; }
    return false;
  }
  function ownT(id) {
    if (!Number.isInteger(id) || id <= 0) return;
    const on = !own(id); S.o = on ? oOk(S.o.concat(id).slice(-400)) : S.o.filter(x => x !== id);
    save();
    root.querySelectorAll(`[data-oid="${id}"]`).forEach(e => { e.classList.toggle('d', on); const c = e.querySelector('.ck'); if (c) { c.setAttribute('aria-pressed', on); c.setAttribute('aria-label', `${itName(id)} ${on ? '가짐 취소' : '가짐'}`); } });
    root.querySelectorAll('.ftot').forEach(t => { t.innerHTML = totHtml(); });
  }
  function fcInput(ev) {
    const t = ev.target; if (!t || !t.dataset || !F.ed) return;
    if (t.dataset.note) { if (ev.type !== 'input') return; const [i, id] = t.dataset.note.split(':'), s = F.ed.s[+i]; if (s) { const v = t.value.replace(/[<>]/g, '').slice(0, 60); if (v.trim()) s.n[id] = v; else delete s.n[id]; } return; }
    const q = t.dataset.q; if (!q || !F.meta) return;
    const dd = t.parentElement.querySelector('.dd'), w = nq(t.value), i = +t.dataset.i || 0;
    if (!dd) return;
    if (!w) { dd.innerHTML = ''; return; }
    const rank = (a, b) => (nq(a[1]).startsWith(w) ? 0 : 1) - (nq(b[1]).startsWith(w) ? 0 : 1) || a[1].length - b[1].length;
    if (q === 'th' || q === 'kw') {
      const seen = new Set(), L = (q === 'th' ? F.meta.th : F.meta.kw).filter(x => nq(x[1]).includes(w) && !seen.has(x[1]) && seen.add(x[1])).sort(rank).slice(0, 30); // 같은 이름 테마(다시 나온 주)는 하나만
      dd.innerHTML = L.map(x => `<button type="button" class="dro" data-p${q}="${q === 'kw' ? i + ':' : ''}${x[0]}">${esc(x[1])}</button>`).join('') || '<p class="drn">찾는 이름이 없어요</p>';
      return;
    }
    const s = F.ed.s[i]; if (!s) return;
    const L = F.list[s.sl];
    if (!L) { dd.innerHTML = '<p class="drn">템 목록 받는 중…</p>'; fcSlot(s.sl).then(() => fcInput({ target: t, type: 'input' }), () => {}); return; }
    const R = L.filter(x => nq(x[1]).includes(w)).sort(rank).slice(0, 40);
    dd.innerHTML = R.map(x => { const inE = s.e.includes(x[0]), inH = s.h.includes(x[0]);
      return `<div class="dri">${icoH(x)}<b>${esc(x[1])}</b><small>Lv${x[3]}</small><button type="button" class="fad${inE ? ' on' : ''}" data-padd="${i}:e:${x[0]}">${inE ? '쉬운 넣음' : '+ 쉬운'}</button><button type="button" class="fad${inH ? ' on' : ''}" data-padd="${i}:h:${x[0]}">${inH ? '100점 넣음' : '+ 100점'}</button></div>`; }).join('') || '<p class="drn">찾는 템이 없어요</p>';
  }
  function fcChange(ev) {
    const t = ev.target; if (!F.ed || !t.dataset || t.dataset.sl == null) return;
    const s = F.ed.s[+t.dataset.sl], v = t.value; if (!s || !SL[v] || s.sl === v) return;
    s.sl = v; s.e = []; s.h = []; s.n = {};
    fcSlot(v).then(() => draw(), () => draw()); draw();
  }
  function fcClose(ev) { if (!F.ed || (ev.target.closest && ev.target.closest('.fdd'))) return; root.querySelectorAll('.fed .dd').forEach(d => { d.innerHTML = ''; }); }

  function data() { return dLoad || (dLoad = fetch('./data/hw/tasks.json?v=' + VER).then(r => { if (!r.ok) throw new Error('숙제 목록을 못 받았어요'); return r.json(); }).then(j => { D = j; return j; }).catch(e => { dLoad = null; throw e; })); }

  const CSS = `
.jhw-host{background:radial-gradient(60% 50% at 0% 0%,#fff1d6,transparent 70%),radial-gradient(50% 50% at 100% 10%,#e3f1ff,transparent 70%),#f6f5f8!important}
.jhw{--ink:#221d3d;--sub:#6b6585;--line:#e7e3f3;--pri:#e08a12;--card:#ffffffd6;--row:#f7f6fb;--ok:#16a36a;--okb:#e3f6ec;--dl:#b45309;--dlb:#fef3c7;--wk:#4338ca;--wkb:#e0e7ff;--on:#0f766e;--onb:#ccfbf1;color:var(--ink);max-width:1480px;margin:0 auto;padding:78px clamp(16px,3vw,40px) 70px;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:14px;line-height:20px}
.jhw .hd{display:flex;align-items:flex-end;justify-content:space-between;gap:12px 16px;flex-wrap:wrap;margin-bottom:16px}
.jhw h1{margin:0;font:700 50px/1 'Gowun Batang',serif;letter-spacing:-.04em;white-space:nowrap}
.jhw .hd p{margin:10px 0 0;color:var(--sub);font-size:14px}
.jhw.jhw .pl{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:1.5px 10px 0;border-radius:11px;font-size:12px;font-weight:600;white-space:nowrap;word-break:keep-all;flex:none}@media(min-resolution:1.9dppx){.jhw.jhw .pl{padding-top:.5px}}
.jhw .sv{background:#ffffffb0;border:1px solid var(--line);color:var(--sub);height:26px!important;line-height:24px!important;padding:0.5px 12px 0!important;border-radius:13px!important}
.jhw .sv.ok{color:var(--ok)}.jhw .sv.warn{color:#c2410c}
.jhw .sum{display:flex;align-items:center;gap:14px;margin:0 0 14px}
@property --hwp{syntax:'<percentage>';inherits:false;initial-value:0%}
.jhw .ring{width:62px;height:62px;border-radius:50%;background:conic-gradient(var(--pri) var(--hwp),#e9e6f1 0);display:inline-flex;align-items:center;justify-content:center;flex:none;transition:--hwp .8s cubic-bezier(.3,.7,.2,1)}
.jhw .ring b{font-weight:700;width:48px;height:48px;border-radius:50%;background:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:14px;font-variant-numeric:tabular-nums}
.jhw .st{display:flex;flex-direction:column;gap:2px;white-space:nowrap}.jhw .st b{font-size:17px;font-weight:650}.jhw .st span{color:var(--sub);font-size:13px}
.jhw .seg{display:flex;width:max-content;max-width:100%;overflow-x:auto;scrollbar-width:none;gap:3px;padding:4px;border-radius:999px;background:#ffffff80;border:1px solid #fff;box-shadow:0 10px 30px -22px #2a2a6a;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);margin-bottom:16px}
.jhw .seg button{all:unset;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;box-sizing:border-box;padding:0 16px;line-height:34px;border-radius:999px;font-size:13.5px;font-weight:600;color:#4b4760;cursor:pointer;white-space:nowrap;transition:background .25s,color .25s}
.jhw .seg button>span{position:relative;top:-1px}
.jhw .seg button.on{background:var(--ink);color:#fff;box-shadow:0 8px 18px -10px var(--ink)}
.jhw .seg button:focus-visible,.jhw button:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jhw .card{background:var(--card);border:1px solid #fff;border-radius:18px;box-shadow:0 14px 40px -30px #2a2a6a;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.jhw .emp{padding:34px 20px;text-align:center;color:var(--sub)}.jhw .emp b{font-weight:650;display:block;color:var(--ink);font-size:16px;margin-bottom:6px}.jhw .emp p{margin:0 0 14px}
.jhw .bt{all:unset;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:34px;line-height:34px;padding:1.5px 14px 0;border-radius:10px;background:#fff;border:1px solid var(--line);font-weight:600;font-size:13px;cursor:pointer;white-space:nowrap}
.jhw .bt.pri{background:var(--ink);border-color:var(--ink);color:#fff}
.jhw .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(380px,1fr));gap:14px;align-items:start}
.jhw .grp{padding:12px 12px 6px}
.jhw .gh{display:flex;align-items:center;gap:8px;padding:2px 4px 8px;white-space:nowrap;min-width:0}
.jhw .gh b{font-size:15px;font-weight:650}.jhw .gh small{color:var(--sub);font-size:12px;overflow:hidden;text-overflow:ellipsis}
.jhw .gh .cd{margin-left:auto;font-weight:700;font-variant-numeric:tabular-nums}.jhw .gh .cd.tm{font-size:12.5px}.jhw .tl{color:var(--dl);font-weight:600;font-variant-numeric:tabular-nums}
.jhw .dl .tg{background:var(--dlb);color:var(--dl)}.jhw .dl .cd{color:var(--dl)}
.jhw .wk .tg{background:var(--wkb);color:var(--wk)}.jhw .wk .cd{color:var(--wk)}
.jhw .on1 .tg{background:var(--onb);color:var(--on)}.jhw .on1 .cd{color:var(--on)}
/* 「1회용」 묶음 알약: 1.5px 내림은 80% 에서 2칸 · 125% 에서 3칸 아래로 치우쳐 .75px 로 (80·90·100·125% = 0 · -2 · -1 · 1칸) */
.jhw.jhw .on1 .tg{padding-top:.75px}
/* 1회용: 끝낸 줄은 흐리게 (그날만 남았다가 빠짐) · 마감 지남은 빨갛게 */
.jhw .it.o1.d{opacity:.6}.jhw .ov{color:#dc2626;font-weight:600}.jhw .nw{white-space:nowrap}
/* 내가 넣은 숙제 아이콘: 색 바탕 + 흰 줄 그림 */
.jhw .uic{display:inline-flex;align-items:center;justify-content:center;background:var(--u,#0ea5e9);color:#fff}.jhw .uic svg{width:70%;height:70%;display:block}
.jhw .ic.uic{display:inline-flex}
.jhw .gp{height:4px;border-radius:2px;background:#ece9f4;margin:0 4px 6px;overflow:hidden}.jhw .gp i{display:block;height:100%;border-radius:2px;background:var(--ok);transition:width .5s cubic-bezier(.3,.7,.2,1)}
.jhw .it{display:grid;grid-template-columns:32px 30px minmax(0,1fr) auto;align-items:center;gap:8px;padding:7px 4px;border-top:1px solid var(--line)}
.jhw .ck{all:unset;width:32px;height:32px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;border-radius:50%}
.jhw .ck i{width:20px;height:20px;border-radius:50%;border:2px solid #c9c4d8;box-sizing:border-box;position:relative;transition:background .25s,border-color .25s,transform .25s}
.jhw .d .ck i{animation:hwpop .35s ease}@keyframes hwpop{50%{transform:scale(1.2)}}
.jhw .d .ck i{background:var(--ok);border-color:var(--ok)}
.jhw .ck i::after{content:"";position:absolute;inset:-2px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M5.8 10.1 8.7 13 14.2 7' fill='none' stroke='%23fff' stroke-width='2.3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/100% 100% no-repeat;transform:scale(0);transition:transform .25s .05s}.jhw .d .ck i::after{transform:scale(1)}
.jhw .ic{width:30px;height:30px;border-radius:7px;object-fit:contain;display:block}
.jhw .nm{all:unset;display:flex;flex-direction:column;gap:1px;min-width:0;cursor:pointer}
.jhw .nm b{font-size:14.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;align-self:flex-start;max-width:100%;background:linear-gradient(#b8b4c6,#b8b4c6) 0 56%/0% 1.6px no-repeat;transition:background-size .45s cubic-bezier(.4,0,.2,1),color .35s}
.jhw .nm small{color:var(--sub);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jhw .ic.ui{display:inline-flex;align-items:center;justify-content:center;font-size:17px;background:#e0f2fe}
.jhw .xy{font-variant-numeric:tabular-nums}
.jhw .d .nm b{color:#9a96aa;font-weight:450;background-size:100% 1.6px}
.jhw.jhw .cn{border:0;font-family:inherit;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:1px 10px 0;border-radius:11px;font-size:12px;font-weight:700;white-space:nowrap;background:#f0eef6;color:var(--sub);font-variant-numeric:tabular-nums;cursor:pointer;transition:background .2s}.jhw .cn:hover{background:#e4e0ef}.jhw .cn.ok{background:var(--okb);color:var(--ok)}
.jhw .mo{grid-column:3/-1;display:grid;grid-template-rows:0fr;transition:grid-template-rows .3s ease}
.jhw .mo>div{overflow:hidden;min-height:0}
.jhw .op .mo{grid-template-rows:1fr}
.jhw .mo p{margin:4px 0;font-size:13px;line-height:19px;color:#4b4760}.jhw .mo p b{font-weight:600;display:inline-block;min-width:38px;color:var(--ink);margin-right:6px}
.jhw .ask{grid-column:2/-1;margin:4px 0 4px;padding:10px 12px;border-radius:12px;background:#fff7e6;border:1px solid #fde3a7}
.jhw .ask b{display:block;font-weight:600;font-size:13px;margin-bottom:6px}.jhw .ask>div{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.jhw .hb{all:unset;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:30px;line-height:27px;padding:1px 11px 0;border-radius:9px;background:#fff;border:1px solid #f3d38a;font-weight:600;font-size:12.5px;cursor:pointer;white-space:nowrap}
.jhw .hb.ok{background:var(--ink);border-color:var(--ink);color:#fff}
.jhw .ask label{display:inline-flex;align-items:center;gap:4px;font-size:12.5px;font-weight:500;white-space:nowrap}.jhw .ask input{width:62px;height:30px;box-sizing:border-box;border:1px solid #f3d38a;border-radius:9px;padding:0 8px;font:inherit}
.jhw .lnk{all:unset;color:var(--pri);font-weight:600;cursor:pointer;font-size:12.5px}
.jhw .pk{padding:4px 0}
.jhw .pkh{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-bottom:12px}.jhw .pkh b{font-size:19px}.jhw .pkh p{margin:5px 0 0;color:var(--sub)}
.jhw .pkb{display:flex;gap:6px;flex-wrap:wrap}
.jhw .seg.sub{margin-bottom:10px}.jhw .seg.sub button{height:40px;line-height:40px;font-size:14.5px;padding:0 18px}
.jhw .seg.sub .c{font-style:normal;font-weight:700;background:#0000000f;color:inherit;height:22px!important;padding:1px 8px 0!important;font-variant-numeric:tabular-nums}
.jhw .seg.sub button.on .c{background:#ffffff2e}
.jhw .cat{margin:14px 0 4px}.jhw .ch{font-size:15px;font-weight:700;margin:0 0 8px;white-space:nowrap}.jhw .ch small{color:var(--sub);font-weight:500;font-size:13px;margin-left:4px}
.jhw .gc{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px;align-items:stretch}
.jhw .cc{background:#fff;border-radius:16px;overflow:hidden;border:2px solid #ebe8f3;display:flex;flex-direction:column;transition:border-color .25s,box-shadow .25s,transform .25s}
.jhw .cc:hover{transform:translateY(-2px)}
.jhw .cc.on{border-color:var(--c);box-shadow:0 12px 26px -18px var(--c)}
.jhw .cc .top{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;background:color-mix(in srgb,var(--c) 13%,#fff);font-size:12.5px;font-weight:600;color:color-mix(in srgb,var(--c) 70%,#000);white-space:nowrap}
.jhw .dlp{background:var(--dlb);color:var(--dl)}.jhw .wkp{background:var(--wkb);color:var(--wk)}.jhw .onp{background:var(--onb);color:var(--on)}
.jhw .cc .mid{display:flex;gap:12px;align-items:center;padding:14px 12px 8px;min-width:0}
.jhw .cc .mid img,.jhw .cc .noi{width:56px;height:56px;flex:none;object-fit:contain}.jhw .cc .noi{display:flex;align-items:center;justify-content:center;font-size:30px;background:#f6f4fb;border-radius:12px}
.jhw .cc .mid>div{min-width:0}.jhw .cc .mid b{font-size:16.5px;font-weight:600;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:22px}
.jhw .cc .mid small{font-size:12.5px;color:var(--sub);display:block;margin-top:3px;line-height:17px}
.jhw .cc .tg2{display:flex;flex-wrap:wrap;gap:5px;align-items:center;padding:0 12px 8px}
.jhw .n{background:#f0eef6;color:var(--sub)}.jhw .rc{background:#dcfce7;color:#15803d}.jhw .cc .lv{font-size:12px;color:var(--sub)}
.jhw .cc .rw{display:flex;flex-wrap:wrap;gap:4px;padding:0 12px 8px;align-items:center}.jhw .cc .rw em{font-style:normal;font-size:12px;font-weight:600;color:var(--sub);margin-right:2px}
.jhw .cc .rw span{background:#f6f4fb;border-radius:8px;height:24px;line-height:24px;padding:1.5px 8px 0;box-sizing:border-box;display:inline-flex;align-items:center;font-size:12.5px;font-weight:500;white-space:nowrap}@media(min-resolution:1.9dppx){.jhw .cc .rw span{padding-top:.25px}}
.jhw .cc .tip{font-size:13px;color:#4b4760;padding:0 12px 10px;margin:0;line-height:19px}
.jhw .cc .put{all:unset;box-sizing:border-box;margin:auto 12px 12px;height:38px;line-height:32px;padding-top:0;border-radius:11px;border:1.5px dashed #cfc9de;background:#fff;font-weight:650;font-size:13.5px;color:var(--sub);text-align:center;cursor:pointer;transition:background .25s,color .25s,border-color .25s}
.jhw .cc.on .put{border:1.5px solid var(--c);background:var(--c);color:#fff}
.jhw .cc.add{border-style:dashed;border-color:color-mix(in srgb,var(--c) 45%,#fff);grid-row:span 2}
.jhw .af{padding:14px 12px 8px;display:flex;flex-direction:column;gap:8px}
.jhw .af input{height:40px;box-sizing:border-box;border:1.5px solid var(--line);border-radius:11px;padding:0 12px;font:inherit;font-size:14.5px;background:#fff;color:var(--ink);outline:none}
.jhw .af input:focus{border-color:var(--c)}.jhw .af input.er{border-color:#ef4444}
.jhw .ak{display:flex;gap:6px;flex-wrap:wrap;margin:0;font-size:12.5px;color:var(--sub)}
.jhw .ak button{all:unset;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:30px;line-height:28px;padding:0.5px 11px 0;border-radius:9px;border:1px solid var(--line);background:#fff;font-weight:600;font-size:12.5px;color:var(--sub);cursor:pointer;white-space:nowrap;word-break:keep-all;transition:background .2s,color .2s,border-color .2s}
.jhw .ak button.on{background:var(--c);border-color:var(--c);color:#fff}
.jhw .cc .put.mk{border:1.5px solid var(--c);background:var(--c);color:#fff;line-height:35px;padding-top:0}.jhw .cc .put.mk[disabled]{opacity:.5;cursor:default}
.jhw .cc .del{all:unset;align-self:center;margin:-4px 0 10px;font-size:12.5px;font-weight:500;color:var(--sub);cursor:pointer;white-space:nowrap}.jhw .cc .del:hover{color:var(--ink)}.jhw .cc .del.rm:hover{color:#ef4444}
.jhw .cc .cb{display:flex;justify-content:center;gap:16px;margin:-4px 0 10px}.jhw .cc .cb .del{margin:0}
/* 카드 아이콘을 누르면 아이콘 고르기 (내가 넣은 숙제만) */
.jhw .cc button.noi{all:unset;box-sizing:border-box;width:56px;height:56px;flex:none;display:flex;align-items:center;justify-content:center;font-size:30px;background:#f6f4fb;border-radius:12px;cursor:pointer;position:relative;transition:transform .2s}
.jhw .cc button.noi.uic{background:var(--u);color:#fff}.jhw .cc button.noi:hover{transform:scale(1.05)}
.jhw .cc button.noi::after{content:"";position:absolute;right:-5px;bottom:-5px;width:20px;height:20px;border-radius:50%;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%236b6585' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 12l.6-2.6L10.2 3.8l2 2L6.6 11.4z'/%3E%3C/svg%3E") center/14px no-repeat;box-shadow:0 0 0 1px var(--line)}
.jhw .icb{all:unset;box-sizing:border-box;align-self:flex-start;display:inline-flex;align-items:center;gap:8px;height:44px;padding:0 12px 0 5px;border:1px solid var(--line,#e6e2ef);border-radius:12px;cursor:pointer;white-space:nowrap;word-break:keep-all;transition:border-color .15s}.jhw .icb:hover{border-color:#0ea5e9}.jhw .icb:focus-visible{outline:2px solid #0ea5e9;outline-offset:2px}
.jhw .icb span{width:32px;height:32px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;font-size:17px;line-height:1}.jhw .icb .no{background:rgba(120,110,150,.12)}.jhw .icb b{font-size:13px;line-height:40px;padding-top:1.6px;font-weight:600}.jhw .icb i{width:7px;height:7px;margin:-4px 2px 0 2px;border:solid var(--sub);border-width:0 1.8px 1.8px 0;transform:rotate(45deg)}
.jhw.icp{position:fixed;inset:auto;margin:0;z-index:2147483000;display:block;width:300px;max-width:calc(100vw - 16px);box-sizing:border-box;padding:12px;border:1px solid rgba(40,30,80,.1);border-radius:16px;background:#fff;color:var(--ink);box-shadow:0 18px 44px -12px rgba(30,20,70,.4);overflow:visible}
.jhw.icp .ih{display:flex;align-items:center;justify-content:space-between;height:28px;margin:0 2px 6px;white-space:nowrap}.jhw.icp .ih b{font-size:14px;font-weight:700}.jhw.icp .ih button{all:unset;cursor:pointer;font-size:12.5px;color:var(--sub);text-decoration:underline;text-underline-offset:3px}
.jhw .ig{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;max-width:324px}
.jhw .ig button{all:unset;box-sizing:border-box;aspect-ratio:1;padding:2px;border-radius:11px;border:2px solid transparent;display:flex;cursor:pointer;transition:border-color .15s,transform .15s}
.jhw .ig button .uic{width:100%;height:100%;border-radius:8px}
.jhw .ig button:hover{transform:translateY(-1px)}.jhw .ig button.on{border-color:var(--ink)}
.jhw .af .ak label{display:inline-flex;align-items:center;gap:4px;font-weight:500;white-space:nowrap}
.jhw .af input.duh{width:60px;height:30px;border-width:1px;border-radius:9px;padding:0 8px;font-size:12.5px}
/* 끝낸 1회용 (접어 둠) */
.jhw .o1f{margin-top:10px;padding:0 12px;border:1px dashed #cfc9de;border-radius:14px;background:#ffffff8c}
.jhw .o1f summary{display:flex;align-items:center;gap:8px;height:44px;cursor:pointer;list-style:none;white-space:nowrap;min-width:0}.jhw .o1f summary::-webkit-details-marker{display:none}
.jhw .o1f summary b{font-size:13.5px;font-weight:600}.jhw .o1f summary small{color:var(--sub);font-size:12.5px;overflow:hidden;text-overflow:ellipsis}
.jhw .o1f summary::after{content:"";margin-left:auto;flex:none;width:7px;height:7px;border:solid var(--sub);border-width:0 1.8px 1.8px 0;transform:translateY(-2px) rotate(45deg);transition:transform .2s}.jhw .o1f[open] summary::after{transform:translateY(2px) rotate(225deg)}
.jhw .o1r{display:grid;grid-template-columns:30px minmax(0,1fr) auto auto;align-items:center;gap:8px;padding:7px 0;border-top:1px solid var(--line)}
.jhw .o1r b{font-size:14px;font-weight:450;color:#9a96aa;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jhw .o1r .ic{opacity:.6}
.jhw .o1b{all:unset;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:28px;line-height:28px;padding:0 10px;border-radius:9px;border:1px solid var(--line);background:#fff;font-size:12.5px;font-weight:600;color:var(--ink);cursor:pointer;white-space:nowrap}
.jhw .o1b.rm{color:var(--sub)}.jhw .o1b.rm:hover{color:#ef4444;border-color:#fca5a5}
.jhw .pkf{position:sticky;bottom:12px;display:flex;align-items:center;justify-content:flex-end;gap:12px;margin-top:14px;padding:10px 12px;border-radius:14px;background:#ffffffe8;border:1px solid var(--line);box-shadow:0 10px 30px -20px #2a2a6a}
.jhw .pkf span{font-weight:500;color:var(--sub);white-space:nowrap}
/* 👗 패션체크 */
/* 알약 글씨: 줄 높이 = 높이는 그대로, 잉크를 재 보니 1.5px 내림은 0.75px 아래로 치우쳐(위 6.5 · 아래 5) 0.5px 로 맞춤 — 80·90·100·125% 에서 잼 */
.jhw.jhw .pl:is(.fwk,.fold,.fsum,.fsp,.f100){padding-top:1px}.jhw.jhw .pl:is(.fcn2,.fsel){padding-top:1px}
/* 지난 기록 알약(.fhp · .fhk): .5px 은 90% 에서 2~3px 위로 치우쳐 1px 로 — 80·90·100·125% 에서 기기 화소 1칸 안 */
.jhw.jhw .pl:is(.fhp,.fhk){padding-top:1px}
/* 얻는 법 꼬리표(.k-…): .5px 은 90% 에서 2칸 위로 치우친 것이 3개 → 1px 로 (80·90·100·125% 에서 24개씩 재서 기기 화소 1칸 안 · 12-23) */
.jhw.jhw .pl:is(.k-shop,.k-craft,.k-exch,.k-loot,.k-q,.k-pay,.k-ev,.k-mb,.k-etc){padding-top:1px}
.jhw.jhw .pl:is(.dlp,.wkp,.rc,.n){padding-top:1px}
.jhw.jhw .cc .put,.jhw.jhw .cc .put.mk{display:flex;align-items:center;justify-content:center;line-height:36px;padding-top:1.5px}@media(min-resolution:1.9dppx){.jhw.jhw .cc .put,.jhw.jhw .cc .put.mk{padding-top:.5px}}.jhw.jhw .ak button{line-height:28px;padding-top:0}.jhw.jhw .fmo{padding-top:0}.jhw.jhw .bt{line-height:32px;padding-top:0.5px}.jhw.jhw .icb b{padding-top:0;line-height:42px;margin-top:-1px} /* 80·90·100·125% 잉크 측정 (12-24) */
.jhw.jhw .fced{padding-top:.75px}.jhw.jhw .fed .bt,.jhw.jhw .fcopt .bt{padding-top:1px}
.jhw .k-shop{background:#e0f2fe;color:#0369a1}.jhw .k-craft{background:#fef3c7;color:#b45309}.jhw .k-exch{background:#ede9fe;color:#6d28d9}.jhw .k-loot{background:#fee2e2;color:#b91c1c}.jhw .k-ev{background:#fce7f3;color:#be185d}.jhw .k-q{background:#ccfbf1;color:#0f766e}.jhw .k-pay{background:#ffedd5;color:#c2410c}.jhw .k-mb{background:#dcfce7;color:#15803d}.jhw .k-etc{background:#f0eef6;color:var(--sub)}
.jhw .fwk{background:#f3e8ff;color:#7e22ce}.jhw .fold{background:#ffedd5;color:#c2410c}.jhw .fsum{background:#f3e8ff;color:#7e22ce}.jhw .fsp{background:#f0eef6;color:#4b4760}.jhw .f100{background:#fef3c7;color:#b45309}.jhw .fcn2{background:#ffffffb8;color:var(--sub)}
.jhw .fch{display:flex;align-items:center;gap:14px;padding:16px 20px;margin-bottom:12px;background:linear-gradient(120deg,#fff1cfe0,#fde2efe0)}
.jhw .fce{font-size:38px;line-height:1;flex:none}
.jhw .fcn{min-width:0;flex:1}.jhw .fcr{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.jhw .fth{font-size:24px;line-height:30px;font-weight:800;letter-spacing:-.02em;word-break:keep-all}
.jhw .fcn small{display:block;color:#6b5a3d;font-size:12.5px;line-height:18px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jhw .fcd{margin-left:auto;text-align:right;flex:none;white-space:nowrap}.jhw .fcd b{display:block;font-size:20px;line-height:26px;font-weight:700;font-variant-numeric:tabular-nums;color:#9d174d}.jhw .fcd span{font-size:12px;font-weight:500;color:#6b5a3d}
.jhw .fbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 12px}.jhw .seg.fv{margin:0}
.jhw .fhint{color:var(--sub);font-size:12.5px;white-space:nowrap;margin-left:auto}.jhw .fced{height:34px}
.jhw .fem .fe0{display:block;font-size:40px;line-height:1;margin-bottom:10px}.jhw .fem .floc{font-size:12.5px;margin:-6px 0 14px}.jhw .fem .floc:last-child{margin-bottom:0}
.jhw .fcb{padding:8px 14px 14px}
.jhw .fbh,.jhw .fsl{display:grid;grid-template-columns:96px 128px minmax(0,1fr);gap:0 12px;align-items:start}
.jhw .fbh{font-size:12px;font-weight:600;color:#9a96aa;padding:8px 6px;white-space:nowrap}
.jhw .fih,.jhw .fir{display:grid;grid-template-columns:36px minmax(0,.8fr) 64px minmax(0,1.4fr) 32px;gap:10px;align-items:center}
.jhw .fih span:last-child{text-align:center}
.jhw .fsl{padding:6px 6px;border-top:1px solid var(--line)}
.jhw .fsn,.jhw .fkw{display:flex;align-items:center;min-height:48px;white-space:nowrap;word-break:keep-all}.jhw .fsn{color:#4b4760;font-weight:500}.jhw .fkw{font-weight:650;font-size:15px}
.jhw .fir{min-height:48px;padding:2px 0}.jhw .fir+.fir{border-top:1px dashed var(--line)}
.jhw .fir .ic{width:36px;height:36px;border-radius:8px}
.jhw .fin{font-size:14.5px;font-weight:600;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;transition:color .3s}
/* 어디서: 두 줄까지 보이고 넘치면 줄임표 (마우스를 대면 아는 방법 전부) */
.jhw .fpk{display:flex}.jhw .fwh{color:#4b4760;font-size:13px;line-height:18px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;word-break:keep-all;overflow-wrap:anywhere}
.jhw .fir .ck,.jhw .fcard .ck{justify-self:center}
.jhw .d .fin{color:#9a96aa;font-weight:450}.jhw .fir.d .ic,.jhw .fcard.d .ic{opacity:.6}
.jhw .fmo{all:unset;display:inline-flex;align-items:center;box-sizing:border-box;height:30px;line-height:30px;padding:.75px 10px 0;margin:2px 0 4px 36px;border-radius:9px;font-size:12.5px;font-weight:600;color:var(--pri);cursor:pointer;white-space:nowrap}.jhw .fmo:hover{background:#fff4e0}
.jhw .ftr{font-size:11.5px;font-weight:600;color:#9a96aa;margin:4px 0 0 46px;white-space:nowrap}
.jhw .fno{margin:0;min-height:48px;display:flex;align-items:center;color:var(--sub);font-size:13px}
.jhw .ftot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:10px;padding:12px 14px;border-radius:14px;background:var(--row)}
.jhw .ftl{display:flex;align-items:center;gap:4px 10px;flex-wrap:wrap}.jhw .ftl b,.jhw .ftl span{white-space:nowrap}.jhw .ftl b{font-weight:650}.jhw .ftl span{color:var(--sub);font-weight:500}
.jhw .fct2{margin-top:12px;background:var(--card)}
.jhw .fcopt{margin:0 0 10px}.jhw .fcopt .bt.on{background:var(--okb);border-color:var(--ok);color:var(--ok)}
.jhw .fcc{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px;align-items:start}
.jhw .fcol{border-radius:16px;padding:12px;border:1px solid #ffffffb0;--t:#f0eef6}
.jhw .c-shop{background:#eef8ff}.jhw .c-craft{background:#fff8e6}.jhw .c-exch{background:#f4f1ff}.jhw .c-loot{background:#fff1f1}.jhw .c-mb{background:#eefbf2}
.jhw .fcol h4{font-weight:650;display:flex;align-items:center;justify-content:space-between;gap:8px;margin:2px 2px 4px;font-size:15px;white-space:nowrap}
.jhw .fcard{display:grid;grid-template-columns:30px minmax(0,1fr) 32px;grid-template-areas:"ic nm nm" "ic ps ck" "wh wh wh";gap:3px 8px;align-items:center;background:#fff;border:1px solid #f0eef6;border-radius:12px;padding:9px 8px 9px 10px;margin-top:8px}
.jhw .fcard .ic{grid-area:ic;width:30px;height:30px;border-radius:7px}.jhw .fcard .fin{grid-area:nm;font-size:13.5px}.jhw .fcard .fps{grid-area:ps;display:flex;gap:4px;flex-wrap:wrap}.jhw .fcard .ck{grid-area:ck}
.jhw .fcard .fwc{grid-area:wh;color:var(--sub);font-size:12.5px;line-height:18px;word-break:keep-all;margin-top:2px}
.jhw .fed{padding:16px 18px}
.jhw .feh b{font-size:18px}.jhw .feh small{display:block;color:var(--sub);font-size:12.5px;margin-top:4px}
.jhw .fer{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:12px 0 6px}
.jhw .fel{font-size:12.5px;font-weight:600;color:var(--sub);white-space:nowrap}
.jhw .fdd{position:relative}.jhw .fdd.wide{margin:6px 0}
.jhw .fed input,.jhw .fed select{height:36px;box-sizing:border-box;border:1.5px solid var(--line);border-radius:10px;padding:0 10px;font:inherit;font-size:14px;background:#fff;color:var(--ink);outline:none}
.jhw .fed input:focus,.jhw .fed select:focus{border-color:var(--pri)}
.jhw .fdd input{width:230px}.jhw .fdd.wide input{width:100%}
.jhw .dd{position:absolute;left:0;top:calc(100% + 4px);z-index:30;min-width:100%;max-width:min(560px,90vw);max-height:320px;overflow:auto;background:#fff;border:1px solid var(--line);border-radius:12px;box-shadow:0 18px 40px -20px #2a2a6a;display:none;padding:4px}
.jhw .dd:not(:empty){display:block}
.jhw .dro{all:unset;display:block;box-sizing:border-box;width:100%;padding:7px 10px;border-radius:8px;cursor:pointer;white-space:nowrap}.jhw .dro:hover,.jhw .dro:focus-visible{background:var(--row)}
.jhw .drn{margin:0;padding:8px 10px;color:var(--sub);font-size:13px}
.jhw .dri{display:grid;grid-template-columns:28px minmax(0,1fr) auto auto auto;gap:8px;align-items:center;padding:4px 6px;border-radius:8px}.jhw .dri:hover{background:var(--row)}
.jhw .dri .ic,.jhw .fec .ic{width:28px;height:28px;border-radius:6px}.jhw .dri b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13.5px}.jhw .dri small{color:var(--sub);font-size:12px;white-space:nowrap}
.jhw .fad{all:unset;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:28px;line-height:28px;padding:1px 9px 0;border-radius:8px;border:1px solid var(--line);background:#fff;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap}.jhw .fad:hover{border-color:var(--pri)}.jhw .fad.on{background:var(--okb);border-color:var(--ok);color:var(--ok)}
.jhw .fsel{background:var(--wkb);color:var(--wk)}.jhw .fsel2{font-size:16px;white-space:nowrap}.jhw .fmu{color:var(--sub);font-size:12.5px;white-space:nowrap}.jhw .frm{margin-left:auto}
.jhw .fes{border-top:1px solid var(--line);margin-top:12px;padding-top:4px}
.jhw .fet{display:flex;flex-direction:column;gap:6px;margin:8px 0}
.jhw .fec{display:grid;grid-template-columns:28px max-content minmax(140px,1fr) 30px;gap:8px;align-items:center}.jhw .fec b{white-space:nowrap;font-size:13.5px;font-weight:600}.jhw .fec input{height:32px;width:100%;font-size:13px}
.jhw .fx{all:unset;width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;border-radius:8px;color:var(--sub);cursor:pointer}.jhw .fx:hover{background:#fee2e2;color:#b91c1c}
.jhw .fft{display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-top:14px;flex-wrap:wrap}.jhw .fmsg{margin-right:auto;color:#c2410c;font-weight:600;font-size:13px}
.jhw .fhp{background:#ccfbf1;color:#0f766e}.jhw .fhk{background:#f0eef6;color:#4b4760}
.jhw .fhr{display:flex;align-items:center;gap:8px;min-height:30px;margin:2px 0 2px 46px;color:var(--sub);font-size:12.5px;white-space:nowrap}
.jhw .fhi{display:flex;align-items:center;gap:8px;margin:0 0 6px;color:var(--sub);font-size:12.5px;line-height:18px}.jhw .fhi>span:not(.pl){word-break:keep-all}
.jhw .fhq{margin:2px 0 0}
.jhw .fhs{margin-top:12px;padding:4px 16px}
.jhw .fhs summary{display:flex;align-items:center;gap:8px;min-height:46px;cursor:pointer;list-style:none;white-space:nowrap}.jhw .fhs summary::-webkit-details-marker{display:none}
.jhw .fhs summary::after{content:'';width:8px;height:8px;border:solid var(--sub);border-width:0 2px 2px 0;transform:rotate(45deg) translateY(-3px);margin-left:auto;transition:transform .2s}.jhw .fhs[open] summary::after{transform:rotate(225deg) translateY(-1px)}
.jhw .fhsT{font-weight:650;font-size:15px}.jhw .fhsU{color:var(--sub);font-size:12.5px}
.jhw .fhl{border-top:1px solid var(--line);padding:4px 0 8px}
.jhw .fhw{display:grid;grid-template-columns:84px minmax(0,220px) minmax(0,1fr);gap:4px 12px;align-items:center;padding:7px 2px}.jhw .fhw+.fhw{border-top:1px dashed var(--line)}
.jhw .fhd{color:var(--sub);font-size:12.5px;font-variant-numeric:tabular-nums;white-space:nowrap}
.jhw .fhn{font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jhw .fhks{display:flex;flex-wrap:wrap;gap:4px}
.jhw .fhm{margin:0 0 8px}
@media(max-width:760px){
.jhw .fhr{margin-left:44px}.jhw .fhs{padding:2px 12px}
.jhw .fhw{grid-template-columns:auto minmax(0,1fr)}.jhw .fhks{grid-column:1/-1}
}
@media(max-width:760px){
.jhw .fch{flex-wrap:wrap;padding:14px 16px;gap:10px 12px}.jhw .fce{font-size:30px}.jhw .fth{font-size:20px;line-height:26px}.jhw .fcd{margin-left:0;text-align:left;width:100%;display:flex;align-items:baseline;gap:8px}.jhw .fcd b{font-size:17px}
.jhw .fhint{display:none}.jhw .fbar{gap:8px}.jhw .fced{margin-left:auto}
.jhw .fcb{padding:6px 10px 10px}.jhw .fbh{display:none}
.jhw .fsl{grid-template-columns:auto minmax(0,1fr);gap:0 10px;padding:8px 2px}.jhw .fsn,.jhw .fkw{min-height:28px}.jhw .fis{grid-column:1/-1}
.jhw .fir{grid-template-columns:36px auto minmax(0,1fr) 32px;grid-template-areas:"ic nm nm nm" "ic pk wh ck";gap:2px 8px;padding:6px 0}.jhw .fir .fin{font-size:14px}
.jhw .fir .ic{grid-area:ic}.jhw .fir .fin{grid-area:nm}.jhw .fir .fpk{grid-area:pk}.jhw .fir .fwh{grid-area:wh;display:block;-webkit-line-clamp:unset;font-size:12.5px;line-height:17px;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;padding-top:2px}.jhw .fir .fpk{align-self:start}.jhw .fir .ck{grid-area:ck}
.jhw .fmo{margin-left:44px}.jhw .ftr{margin-left:44px}
.jhw .fcc{grid-template-columns:1fr}
.jhw .fdd input{width:100%}.jhw .fer .fdd{flex:1 1 200px}
.jhw .fec{grid-template-columns:28px minmax(0,1fr) 30px;grid-template-areas:"ic nm x" "no no no"}.jhw .fec .ic{grid-area:ic}.jhw .fec b{grid-area:nm;overflow:hidden;text-overflow:ellipsis}.jhw .fec input{grid-area:no}.jhw .fec .fx{grid-area:x}
.jhw .dri{grid-template-columns:28px minmax(0,1fr) auto auto;grid-template-areas:"ic nm nm nm" "ic lv e h"}.jhw .dri .ic{grid-area:ic}.jhw .dri b{grid-area:nm}.jhw .dri small{grid-area:lv}
}
@media(max-width:760px){.jhw{padding:70px 16px 60px}.jhw h1{font-size:38px}.jhw .grid{grid-template-columns:1fr}.jhw .gh small{display:none}.jhw .gc{grid-template-columns:1fr}.jhw .seg.sub button{padding:0 11px;font-size:13.5px;gap:4px}}
@media(prefers-reduced-motion:reduce){.jhw *{transition:none!important}}
@media(prefers-color-scheme:dark){
.jhw-host{background:radial-gradient(60% 50% at 0% 0%,#3a2a12,transparent 70%),radial-gradient(50% 50% at 100% 10%,#1d2d3f,transparent 70%),#15141b!important}
.jhw{--ink:#eceaf3;--sub:#a09cb0;--line:#34313f;--card:#1f1d28d8;--row:#1d1b26;--okb:#173a28;--ok:#4ade80;--dl:#fbbf24;--dlb:#3a2e12;--wk:#a5b4fc;--wkb:#24264a;--on:#5eead4;--onb:#12393a}
.jhw.icp{background:#1f1d28;border-color:#34313f}
.jhw .seg{background:#1f1d2880;border-color:#34313f}.jhw .seg button{color:#c9c5d8}.jhw .seg button.on{background:#eceaf3;color:#15141b}
.jhw .card{border-color:#34313f}.jhw .sv{background:#1f1d28b0}
.jhw .ring{background:conic-gradient(var(--pri) var(--hwp),#34313f 0)}.jhw .ring b{background:#1f1d28}
.jhw .gp{background:#2c2a36}.jhw .ck i{border-color:#5a566a}.jhw .d .nm b{color:#77738a}.jhw .nm b{background-image:linear-gradient(#77738a,#77738a)}
.jhw .cn{background:#2a2734}.jhw .mo p{color:#c9c5d8}
.jhw .bt{background:#2a2734;border-color:#3a3650;color:var(--ink)}.jhw .bt.pri{background:#eceaf3;color:#15141b}
.jhw .cc{background:#1f1d28;border-color:#34313f}.jhw .cc .top{background:color-mix(in srgb,var(--c) 22%,#1f1d28);color:color-mix(in srgb,var(--c) 55%,#fff)}.jhw .cc .rw span,.jhw .cc .noi{background:#2a2734}.jhw .cc .tip{color:#c9c5d8}.jhw .cc .put{background:#1f1d28;border-color:#4a4660}.jhw .n{background:#2a2734}.jhw .rc{background:#173a28;color:#4ade80}.jhw .seg.sub .c{background:#ffffff1a}
.jhw .pkf{background:#1f1d28f0}
.jhw .af input,.jhw .ak button{background:#1f1d28;border-color:#3a3650;color:var(--ink)}.jhw .ak button.on{background:var(--c);border-color:var(--c);color:#fff}
.jhw .cc button.noi{background:#2a2734}.jhw .cc button.noi.uic{background:var(--u)}.jhw .cc button.noi::after{background-color:#eceaf3}
.jhw .o1f{background:#1f1d288c;border-color:#4a4660}.jhw .o1b{background:#2a2734;border-color:#3a3650}.jhw .ov{color:#f87171}.jhw .cc.add{border-color:color-mix(in srgb,var(--c) 40%,#1f1d28)}
.jhw .ask{background:#2e2614;border-color:#5a4a1e}.jhw .hb,.jhw .ask input{background:#1f1d28;border-color:#5a4a1e;color:var(--ink)}.jhw .hb.ok{background:#eceaf3;color:#15141b}
.jhw .k-shop{background:#0c3a52;color:#7dd3fc}.jhw .k-craft{background:#3a2e12;color:#fcd34d}.jhw .k-exch{background:#2e2452;color:#c4b5fd}.jhw .k-loot{background:#45191b;color:#fca5a5}.jhw .k-ev{background:#4a1a35;color:#f9a8d4}.jhw .k-q{background:#12393a;color:#5eead4}.jhw .k-pay{background:#43230f;color:#fdba74}.jhw .k-mb{background:#173a28;color:#86efac}.jhw .k-etc{background:#2a2734}
.jhw .fwk,.jhw .fsum{background:#3b2056;color:#e9d5ff}.jhw .fold{background:#43260f;color:#fdba74}.jhw .fsp{background:#2a2734;color:#c9c5d8}.jhw .f100{background:#3a2e12;color:#fcd34d}.jhw .fcn2{background:#00000033}
.jhw .fch{background:linear-gradient(120deg,#3a2c12e0,#3d1a2ee0)}.jhw .fcn small,.jhw .fcd span{color:#d6c7a8}.jhw .fcd b{color:#f9a8d4}
.jhw .fsn,.jhw .fwh{color:#c9c5d8}.jhw .fmo:hover{background:#2e2614}.jhw .d .fin{color:#77738a}
.jhw .fcol{border-color:#34313f}.jhw .c-shop{background:#13232f}.jhw .c-craft{background:#272112}.jhw .c-exch{background:#1e1a30}.jhw .c-loot{background:#2a1618}.jhw .c-mb{background:#142519}
.jhw .fcard{background:#1f1d28;border-color:#34313f}
.jhw .fhp{background:#113a36;color:#5eead4}.jhw .fhk{background:#2a2734;color:#c9c5d8}
.jhw .fed input,.jhw .fed select,.jhw .dd,.jhw .fad{background:#1f1d28;border-color:#3a3650;color:var(--ink)}.jhw .fx:hover{background:#45191b;color:#fca5a5}
}`;


  /* ---------- 📌 PiP: 숙제만 작은 창으로 (다른 창·게임 위에 떠 있음 · 체크는 같은 저장으로) ---------- */
  let PW = null, pAsk = null, pT = 0;
  //   글꼴: 사이트와 같은 가변 글꼴을 먼저 씀 — 기본 글꼴은 굵기가 보통 · 굵게 둘뿐이라 600 도 800 처럼 굵게 나옴 (따로 뜨는 창은 글꼴을 직접 받음)
  const PFONT = '"Pretendard Variable","Pretendard","Noto Sans KR",system-ui,sans-serif';
  const PCSS = `@font-face{font-family:"Pretendard Variable";font-weight:45 920;font-style:normal;font-display:swap;src:url("https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/woff2/PretendardVariable.woff2") format("woff2-variations")}
*{box-sizing:border-box}html,body{margin:0;background:#f7f6fb;color:#1c1a24;font:13px/1.45 ${PFONT}}
@media (prefers-color-scheme:dark){html,body{background:#17151f;color:#eceaf3}.it{border-color:#2e2b3a!important}.g h3{color:#a9a4c0!important}.top{background:#1f1d28!important;border-color:#2e2b3a!important}.hb{background:#2a2734!important;color:#eceaf3!important;border-color:#3a3650!important}.bar{background:#2e2b3a!important}}
.top{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;padding:10px 12px 8px;background:#fff;border-bottom:1px solid #ebe8f3}
.top b{font-size:14px;font-weight:800;white-space:nowrap}.top .n{margin-left:auto;font-size:12px;font-weight:700;color:#6d4fd6;white-space:nowrap}
.bar{height:5px;background:#ebe8f3;border-radius:3px;overflow:hidden;margin:0 12px 2px}.bar i{display:block;height:100%;background:linear-gradient(90deg,#a78bfa,#6d4fd6);transition:width .5s cubic-bezier(.2,.8,.2,1)}
.g{padding:4px 8px 8px}.g h3{margin:8px 4px 2px;font-size:11.5px;font-weight:650;color:#77738a;white-space:nowrap;display:flex;justify-content:space-between}.g h3 span+span{font-weight:600}
.it{display:grid;grid-template-columns:30px 24px minmax(0,1fr) auto;align-items:center;gap:6px;padding:4px 2px;border-top:1px solid #efedf5}
.ck{all:unset;width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;border-radius:50%}
.ck:focus-visible{outline:2px solid #6d4fd6}
.ck i{width:19px;height:19px;border-radius:50%;border:2px solid #c9c4d8;position:relative;transition:background .25s,border-color .25s}
.ck i::after{content:"";position:absolute;inset:-2px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M5.8 10.1 8.7 13 14.2 7' fill='none' stroke='%23fff' stroke-width='2.3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/100% 100% no-repeat;transform:scale(0);transition:transform .25s .05s}
.d .ck i{background:#22a06b;border-color:#22a06b}.d .ck i::after{transform:scale(1)}
.ic{width:24px;height:24px;border-radius:5px;object-fit:cover}
.uic{display:inline-flex;align-items:center;justify-content:center;background:var(--u,#0ea5e9);color:#fff}.uic svg{width:72%;height:72%;display:block}.ic.ui{display:inline-flex;align-items:center;justify-content:center;font-size:14px;line-height:1;background:#e0f2fe}.ov{color:#dc2626!important}
.nm{min-width:0}.nm b{display:inline-block;max-width:100%;vertical-align:top;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:linear-gradient(currentColor,currentColor) 0 55%/0 1.5px no-repeat;transition:background-size .45s cubic-bezier(.4,0,.2,1),color .35s}
.d .nm b{background-size:100% 1.5px;color:#9a96aa;font-weight:450}.nm small{display:block;font-size:11px;color:#8a86a0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cn{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;height:22px;line-height:22px;padding:0 8px;box-sizing:border-box;border-radius:999px;background:#efeaff;color:#6d4fd6;font-size:11.5px;font-weight:700;white-space:nowrap}
.ask{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:4px;padding:2px 0 4px 36px}.hb{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:0 8px;border-radius:999px;background:#fff;border:1px solid #ddd8ea;font-size:11.5px;font-weight:600;white-space:nowrap}
.emp{padding:28px 16px;text-align:center;color:#77738a}.x{display:none}`;
  function pipHtml() {
    if (!D || !S) return '<div class="emp">숙제 불러오는 중…</div>';
    mergeC(); // 숙제 페이지를 열기 전에도 내가 넣은 숙제가 보이게
    const M = mine(), now = Date.now();
    if (!M.length) return '<div class="emp">아직 고른 숙제가 없어요.<br>사이트 「숙제」에서 먼저 골라 주세요.</div>';
    const dn = M.filter(isDone).length;
    const G = {}; for (const t of M) (G[t.r] = G[t.r] || []).push(t);
    const ks = Object.keys(G).sort((a, b) => (D.R[a].k === 'w') - (D.R[b].k === 'w') || nextReset(a, now) - nextReset(b, now));
    const it = t => { const n = doneN(t), c = t.cnt || 1, d = n >= c, tl = tLeft(t, now);
      const due = isOne(t) && !d && t.du ? EP + t.du * 60e3 - now : 0;
      return `<div class="it${d ? ' d' : ''}" data-ui="${esc(t.ui || '')}"><button type="button" class="ck" data-ck="${esc(t.id)}" aria-pressed="${d}" aria-label="${esc(t.n)} ${d ? '완료 취소' : '완료'}"><i></i></button>${t.ic ? `<img class="ic" src="${ICO(t.ic)}" alt="" onerror="this.style.visibility='hidden'">` : (uicS(t, 'ic') || (t.u ? '<span class="ic ui">⭐</span>' : '<span class="ic"></span>'))}<div class="nm"><b>${esc(t.n)}</b>${tl > 0 ? `<small>⏳ ${left(tl)} 뒤 다시</small>` : isOne(t) && d ? '<small>끝냄</small>' : due > 0 ? `<small>⏳ 마감까지 ${left(due)}</small>` : due < 0 ? '<small class="ov">⚠️ 마감 지남</small>' : ''}</div>${c > 1 ? `<button type="button" class="cn" data-inc="${esc(t.id)}">${n}/${c}</button>` : '<span></span>'}
        ${pAsk === t.id ? `<div class="ask">${t.hrs.map(h => `<button type="button" class="hb" data-hr="${h}">${h >= 24 && h % 24 === 0 ? h / 24 + '일' : h + '시간'}</button>`).join('')}</div>` : ''}</div>`; };
    return `<div class="top"><b>✅ 내 숙제</b><span class="n">${dn} / ${M.length} 완료</span><button type="button" class="x" aria-label="숙제 패널 닫기">✕</button></div><div class="bar"><i style="width:${(dn / M.length * 100).toFixed(1)}%"></i></div>
      ${ks.map(k => { const R = D.R[k]; return `<div class="g"><h3><span>${esc(R.t || hhmm(R))}</span><span>${R.k === 't' || R.k === 'o' ? '' : '초기화까지 ' + left(nextReset(k, now) - now)}</span></h3>${G[k].map(it).join('')}</div>`; }).join('')}`;
  }
  // 같은 줄 구성이면 바뀐 칸만 고침 → 체크·취소선·막대가 애니메이션으로 부드럽게 바뀜
  function pipPatch(b, html) {
    const t = b.ownerDocument.createElement('div'); t.innerHTML = html;
    const key = r => [...r.querySelectorAll('.it,.ask,.g h3 span:first-child')].map(e => e.className === 'ask' ? 'ask' : ((e.querySelector('[data-ck]') || e).getAttribute('data-ck') || e.textContent) + '/' + (e.getAttribute('data-ui') || '')).join('|');
    if (!b.querySelector('.it') || key(t) !== key(b)) { b.innerHTML = html; return; }
    const A = b.querySelectorAll('.it'), B = t.querySelectorAll('.it');
    A.forEach((a, i) => { const n = B[i]; if (a.className !== n.className) a.className = n.className;
      const ac = a.querySelector('.ck'), nc = n.querySelector('.ck'); ['aria-pressed', 'aria-label'].forEach(k => { if (ac.getAttribute(k) !== nc.getAttribute(k)) ac.setAttribute(k, nc.getAttribute(k)); });
      const am = a.querySelector('.nm'), nm = n.querySelector('.nm');
      if (am.querySelector('b').textContent !== nm.querySelector('b').textContent) am.innerHTML = nm.innerHTML;
      else { const as = am.querySelector('small'), ns = nm.querySelector('small'); if ((as && as.outerHTML) !== (ns && ns.outerHTML)) { if (as) as.remove(); if (ns) am.appendChild(ns.cloneNode(true)); } }
      const ax = a.lastElementChild, nx = n.lastElementChild; if (!ax.isEqualNode(nx) && !ax.classList.contains('nm')) ax.replaceWith(nx.cloneNode(true)); });
    const sync = sel => { const x = b.querySelectorAll(sel), y = t.querySelectorAll(sel); x.forEach((e, i) => { if (y[i] && e.textContent !== y[i].textContent) e.textContent = y[i].textContent; }); };
    sync('.top .n'); sync('.g h3 span');
    const bi = b.querySelector('.bar i'), ti = t.querySelector('.bar i'); if (bi && ti) bi.style.width = ti.style.width;
  }
  function pipDraw() {
    if (PN && PN.isConnected) { const sh = PN.shadowRoot, b = sh && sh.getElementById('pb'); if (b) { const sc = sh.querySelector('.wrap'), sy = sc ? sc.scrollTop : 0; pipPatch(b, pipHtml()); if (sc) sc.scrollTop = sy; } }
    if (!PW || PW.closed) return;
    const doc = PW.document, b = doc.getElementById('pb'); if (!b) return;
    const sy = doc.scrollingElement ? doc.scrollingElement.scrollTop : 0, f = doc.activeElement && doc.activeElement.dataset ? (doc.activeElement.dataset.ck || doc.activeElement.dataset.inc) : null;
    pipPatch(b, pipHtml());
    if (doc.scrollingElement) doc.scrollingElement.scrollTop = sy;
    if (f) { const e = b.querySelector(`[data-ck="${f}"],[data-inc="${f}"]`); if (e) e.focus(); }
  }
  function pipClick(e) {
    const b = e.target.closest('button'); if (!b || !D) return;
    const now = Math.floor((Date.now() - EP) / 60e3);
    if (b.dataset.hr) { const t = D.T.find(x => x.id === pAsk); if (t) { S.d[t.id] = [now, +b.dataset.hr]; } pAsk = null; save(); if (root) draw(); return; }
    if (b.dataset.ck) { const t = D.T.find(x => x.id === b.dataset.ck); if (!t) return; const n = doneN(t), c = t.cnt || 1;
      if (t.hrs && !n) { pAsk = pAsk === t.id ? null : t.id; pipDraw(); return; }
      if (n >= c) delete S.d[t.id]; else S.d[t.id] = [now, c];
      save(); if (root) draw(); return; }
    if (b.dataset.inc) { const t = D.T.find(x => x.id === b.dataset.inc); if (!t) return; const n = doneN(t), c = t.cnt || 1;
      if (n >= c) delete S.d[t.id]; else S.d[t.id] = [valid(t.id) ? S.d[t.id][0] : now, n + 1];
      save(); if (root) draw(); return; }
  }
  // 📌 사이트 안 작은 숙제 패널 (오른쪽 위 아이콘으로 켜고 끔 · 켜 둔 상태는 이 브라우저에 기억)
  let PN = null, pnT = 0;
  const PNKEY = 'jamkeon.hw.panel';
  const PNCSS = PCSS.replace('html,body{', ':host{all:initial;') .replace(/@media \(prefers-color-scheme:dark\)\{html,body\{/, '@media (prefers-color-scheme:dark){.wrap{')
    + `.wrap{position:fixed;top:60px;right:14px;z-index:69;width:320px;max-width:calc(100vw - 28px);max-height:min(70vh,560px);overflow:auto;border-radius:16px;background:#f7f6fb;color:#1c1a24;box-shadow:0 12px 40px #0003,0 0 0 1px #0000000f;font:13px/1.45 ${PFONT};transform-origin:top right;animation:pin .22s cubic-bezier(.2,.8,.2,1)}
@keyframes pin{from{opacity:0;transform:scale(.94) translateY(-6px)}}
.top{border-radius:16px 16px 0 0}.x{all:unset;cursor:pointer;margin-left:6px;width:24px;height:24px;display:inline-flex;align-items:center;justify-content:center;border-radius:50%;color:#77738a;font-size:13px}.x:hover{background:#0000000d}
.go{all:unset;cursor:pointer;position:sticky;bottom:0;display:flex;align-items:center;justify-content:center;gap:5px;width:100%;box-sizing:border-box;height:38px;margin-top:6px;border-top:1px solid #0000000f;background:#f7f6fb;color:#7c6ad8;font-weight:600;font-size:12.5px;line-height:38px;white-space:nowrap;transition:background .15s,color .15s}.go svg{transition:transform .15s}.go:hover{background:#efeaff;color:#5b3fd0}.go:hover svg{transform:translateX(2px)}.go:focus-visible{outline:2px solid #7c6ad8;outline-offset:-2px}
@media (prefers-color-scheme:dark){.wrap{background:#17151f;color:#eceaf3;box-shadow:0 12px 40px #0008,0 0 0 1px #ffffff14}.go{background:#17151f;border-top-color:#ffffff14;color:#c4b5fd}.go:hover{background:#2a2540;color:#ddd3ff}}
@media (prefers-reduced-motion:reduce){.wrap{animation:none}}`;
  function panelOn() { return !!(PN && PN.isConnected); }
  async function panel(force) {
    const want = force == null ? !panelOn() : !!force;
    try { localStorage.setItem(PNKEY, want ? '1' : ''); } catch (e) {}
    if (!want) { if (PN) PN.remove(); PN = null; clearInterval(pnT); dispatchEvent(new CustomEvent('jam:hw-panel', { detail: false })); return false; }
    if (panelOn()) return true;
    if (!S) { S = load(); last = maps(); }
    PN = document.createElement('div'); PN.className = 'jhw-panel';
    const sh = PN.attachShadow({ mode: 'open' });
    sh.innerHTML = `<style>${PNCSS}</style><div class="wrap" role="dialog" aria-label="내 숙제"><div id="pb"><div class="emp">숙제 불러오는 중…</div></div><button type="button" class="go" data-go><span>숙제 페이지 열기</span><svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>`;
    sh.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('x')) { panel(false); return; }
      if (b.hasAttribute('data-go')) { panel(false); if (window.JamHub && window.JamHub.go) window.JamHub.go('hw'); else { const c = document.querySelector('.jh-card[data-go="hw"],.jnav button[data-go="hw"]'); if (c) c.click(); } return; }
      pipClick(e);
    });
    document.body.appendChild(PN);
    dispatchEvent(new CustomEvent('jam:hw-panel', { detail: true }));
    clearInterval(pnT); pnT = setInterval(() => { if (!panelOn()) return clearInterval(pnT); pipDraw(); }, 15000);
    try { await data(); } catch (e) { const b = sh.getElementById('pb'); if (b) b.innerHTML = `<div class="emp">${esc(e.message)}</div>`; return true; }
    pipDraw(); pull();
    return true;
  }
  async function pip() {
    if (PW && !PW.closed) { try { PW.focus(); } catch (e) {} return; }
    if (!S) { S = load(); last = maps(); }
    let w = null;
    const W = 340, H = 520;
    try {
      if (window.documentPictureInPicture) w = await window.documentPictureInPicture.requestWindow({ width: W, height: H });
    } catch (e) { w = null; }
    if (!w) w = window.open('', 'jamkeon-hw', `popup=yes,width=${W},height=${H}`);
    if (!w) { if (window.JamUI && window.JamUI.toast) window.JamUI.toast('작은 창을 못 열었어요 — 팝업 차단을 풀어 주세요'); return; }
    PW = w;
    const doc = w.document;
    doc.title = '내 숙제';
    doc.head.innerHTML = `<meta charset="utf-8"><title>내 숙제</title><style>${PCSS}</style>`;
    doc.body.innerHTML = '<div id="pb"><div class="emp">숙제 불러오는 중…</div></div>';
    doc.body.addEventListener('click', pipClick);
    clearInterval(pT); pT = setInterval(() => { if (!PW || PW.closed) { clearInterval(pT); PW = null; return; } pipDraw(); }, 15000);
    w.addEventListener('pagehide', () => { clearInterval(pT); PW = null; pAsk = null; });
    try { await data(); } catch (e) { doc.getElementById('pb').innerHTML = `<div class="emp">${esc(e.message)}</div>`; return; }
    pipDraw(); pull();
  }

  // 통합검색 등에서 바로 올 때 (약속: hub.js 의 JamHub.open)
  function openAt() {
    const o = window.JamOpenAt; if (!o || o.k !== 'hw' || !root || !root.isConnected || !D) return; window.JamOpenAt = null;
    const t = o.id != null && D.T.find(x => x.id === o.id); pick = null; addP = null; open = null; tab = o.tab || 'mine';
    if (t) { const m = S.p != null && S.p.includes(t.id); tab = m ? 'mine' : 'pick'; if (m) open = t.id; else pk = KD(t); }
    draw(); if (t) setTimeout(() => { const b = root && root.querySelector(`.it[data-id="${window.CSS.escape(t.id)}"],[data-pk="${window.CSS.escape(t.id)}"]`); if (b) window.JamHub.flash(b.closest('.it') || b.parentNode); }, 80);
  }
  addEventListener('jam:openat', openAt);
  function mount(el) {
    host = el; S = load(); last = maps(); tab = S.p == null ? 'pick' : 'mine'; pick = null; open = null; addP = null;
    if (!cssEl) { cssEl = document.createElement('style'); cssEl.id = 'jhw-css'; cssEl.textContent = CSS; document.head.appendChild(cssEl); }
    el.innerHTML = '<div class="jb-in jhw-root"></div>'; root = el.firstChild;
    root.addEventListener('click', onClick);
    root.addEventListener('click', fcClose);
    F.st = 0; F.wLoad = null; F.ed = null; // 들어올 때마다 이번 주 정답을 새로 받음
    root.addEventListener('keydown', ev => { if (ev.key === 'Escape' && F.ed) root.querySelectorAll('.fed .dd').forEach(d => { d.innerHTML = ''; }); if (ev.key === 'Enter' && ev.target.matches('.fed input[type="search"]')) { ev.preventDefault(); const f = ev.target.parentElement.querySelector('.dd button'); if (f) f.click(); return; } if (ev.key === 'Enter' && ev.target.matches('.cc.add input')) { ev.preventDefault(); const b = root.querySelector('[data-add]'); if (b) addTask(b.dataset.add); } });
    root.addEventListener('input', ev => { if (ev.target.matches('.cc.add input')) ev.target.classList.remove('er');
      // 마감 시간을 직접 적으면 고른 단추는 풀림
      if (ev.target.matches('.cc.add .duh')) { addDu = Math.max(0, Math.min(9999, Math.round(+ev.target.value || 0))); ev.target.closest('.ak').querySelectorAll('button').forEach(e => { const on = +e.dataset.adu === addDu; e.classList.toggle('on', on); e.setAttribute('aria-checked', on); }); }
      fcInput(ev); });
    root.addEventListener('change', fcChange);
    root.addEventListener('focusin', fcInput);
    root.addEventListener('toggle', ev => { if (ev.target.matches && ev.target.matches('.fhs')) F.hOpen = ev.target.open; if (ev.target.matches && ev.target.matches('.o1f')) finOpen = ev.target.open; }, true);
    draw();
    data().then(() => { draw(); pull(); openAt(); }).catch(e => { root.innerHTML = `<div class="jhw"><div class="card emp">${esc(e.message)} — 새로고침 해 주세요.</div></div>`; });
    clearInterval(tick); tick = setInterval(tickCd, 1000);
  }
  function unmount() { clearInterval(tick); tick = 0; }
  window.JamHw = { mount, unmount, open: mount, hide: unmount, pip, panel, panelOn, left: () => { if (!D || !S || !S.p) return 0; mergeC(); return mine().filter(t => !isDone(t)).length; } };
})();
