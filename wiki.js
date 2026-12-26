/* wiki.js — 🔍 「검색」 화면 (첫 화면 = 큰 검색칸 + 답부터 · 아이템 한 장 = 구하는 길 견주기)
 *
 *   window.JamWiki.mount(el) · unmount() · focus() · home() — hub.js 가 처음 열 때만 이 파일을 받아 부름
 *   화면 이름은 hub.js 의 FIND_NAME (JamHub.findName) 한 곳 · 목차 · 찾기 · 권한 · 알람은 find.js 의 JamFind.api 를 같이 씀
 *   자료: data/wiki/ (node tools/craftall-build.js <폴더> --wiki) — ix.json 하나 + 그 아이템이 든 조각만
 *   장터 값: 서버마다 싼 매물부터 필요한 개수까지 더함 · 10분 동안 다시 안 받음 · 값과 개수 · 서버만 받음
 *   앞뒤로 가기: history.state = { jh:'find', wk:{ i 아이템, n 개수, q 찾은 말, k 종류, y 굴린 자리 } }
 *   권한: 묶음 find (저장하는 것 없음) · 다른 게시판으로 가는 단추는 can() 이 되는 것만
 */
(function () {
  'use strict';
  if (window.JamWiki) return;
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const NAME = () => (window.JamHub && window.JamHub.findName) || '검색';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => Math.round(n).toLocaleString('ko-KR');
  const RMQ = matchMedia('(prefers-reduced-motion: reduce)'), PH = matchMedia('(max-width:760px)');
  const WORLD = { 2075: '카벙클', 2076: '초코보', 2077: '모그리', 2078: '톤베리', 2080: '펜리르' }; // 한국 서버 다섯
  const MAXN = 9999, KN = { job: '직업 · 기술', etc: '지역 · 그 외' };

  /* ---------- 자료 ---------- */
  let F = null, X = null; const SH = {}, REC = new Map(), USE = new Map();
  const J = p => fetch('./data/wiki/' + p + '?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  let ixP = null, ixE = false; const loadIx = () => ixP || (ixP = J('ix.json').then(j => { X = j; boost(); ixE = false; redraw(); }, e => { ixP = null; ixE = true; redraw(); throw e; }));
  // 많은 제작에 쓰이는 재료를 조금 앞으로 (「미스릴」 → 미스릴 주괴)
  let bsD = 0; function boost() { if (bsD || !X || !F || F.stage < 2) return; bsD = 1; let p = 0; F.boost(X.M[0].map((d, k) => [(p += d), 6 * (X.M[1].charCodeAt(k) - 48)])); }
  const at = (l, id) => { let a = 0, b = l.length - 1; if (id < l[0]) return -1; while (a < b) { const m = (a + b + 1) >> 1; if (l[m] <= id) a = m; else b = m - 1; } return a; };
  // 조각에 든 것: 있으면 바로, 없으면 받아 오면서 undefined (받고 다시 그림) · 그 아이템이 자료에 없으면 null
  function piece(p, M, l, id) {
    if (M.has(id)) return M.get(id); const k = at(l, id), f = `${p}-${k}.json`; if (k < 0 || SH[f] === 2) return null;
    if (!SH[f] || (SH[f] < 0 && Date.now() + SH[f] > 5e3)) { SH[f] = 1; J(f).then(j => { SH[f] = 2; for (const i in j) M.set(+i, j[i]); redraw(); }, () => { SH[f] = -Date.now(); redraw(); }); }
    return SH[f] < 0 ? null : undefined;
  }
  // 퀘스트 아이템(find.js 의 EV)은 여기 자료에 얻는 곳이 없어서 붙여 줌 · 자리 종류 q = 줍기 · 조사 · 건네받기
  const EVR = new Map();
  const rec = id => {
    if (!X) return undefined; id = +id; const v = F && F.EV.get(id), r = id >= 2e6 ? null : piece('w', REC, X.w, id); if (!v || r === undefined) return r; if (EVR.has(id)) return EVR.get(id);
    const g = v[4].map(s => s[1] ? s[0] === 'g' ? ['g', s[1], s[2], s[3], s[5], 0, s[4] === '원예가' ? 1 : 0] : s[0] === 'f' ? ['f', s[1], s[2], s[3], s[5], s[6]] : s[0] === 'm' ? ['m', s[1], s[2], s[3], s[5], F.evN(s) || '이 부근의 마물'] : ['q', s[1], s[2], s[3], s[5], s[0] === 'n' ? `${s[6] || '이 사람'}에게 받기` : F.evN(s) ? `${s[6]} 조사` : '이 부근에서 찾기'] : ['o', F.evT(s), s[6]]);
    const R = Object.assign({}, r || { c: -1, t: 1 }, { g: ((r && r.g) || []).concat(g) }); EVR.set(id, R); return R;
  }, use = id => X ? piece('u', USE, X.u, +id) : undefined;
  const itm = id => { const e = F && F.IT.get(+id); return e ? [e.n, e.ic] : (X && X.N[id]) || null; };
  const nm = id => (itm(id) || [''])[0];
  const can = k => !!F && F.can(k);

  /* ---------- 장터 값 ---------- */
  const PC = new Map(), PW = new Set(); let prT = 0;
  const FLD = ['listings.pricePerUnit', 'listings.quantity', 'listings.worldName', 'worldUploadTimes'];
  const pOf = id => { const c = PC.get(+id); return c && Date.now() - c.t < 6e5 ? c : null; };
  function want(ids, wait) {
    if (!can('market.price')) return; ids.forEach(i => { if (!pOf(i)) PW.add(+i); }); if (!PW.size) return; clearTimeout(prT); prT = setTimeout(pull, wait || 0);
  }
  async function pull() {
    const L = [...PW].filter(i => !pOf(i)); PW.clear();
    for (let k = 0; k < L.length; k += 60) {
      const l = L.slice(k, k + 60), one = l.length === 1, ac = new AbortController(), to = setTimeout(() => ac.abort(), 15000), put = (i, o) => PC.set(i, o); l.forEach(i => put(i, { t: Date.now(), ld: 1 }));
      try {
        const r = await fetch(`https://universalis.app/api/v2/${encodeURIComponent('한국')}/${l.join(',')}?listings=200&entries=0&fields=${FLD.map(f => one ? f : 'items.' + f).join(',')}`, { signal: ac.signal });
        if (r.status !== 404 && !r.ok) throw 0; const j = r.status === 404 ? {} : await r.json(), I = one ? { [l[0]]: j } : j.items || {};
        l.forEach(i => { const x = I[i] || {}; put(i, { t: Date.now(), L: (x.listings || []).map(a => [a.pricePerUnit, a.quantity, a.worldName]).filter(a => a[0] > 0 && a[1] > 0).sort((a, b) => a[0] - b[0]), up: x.worldUploadTimes || {} }); });
      } catch (e) { l.forEach(i => put(i, { t: Date.now() - 57e4, er: 1, L: [], up: {} })); } finally { clearTimeout(to); }
      redraw();
    }
  }
  // 한 서버에서 n개를 살 때 드는 값: 싼 매물부터 더함 → { v, w 서버, one 1개 값, lack 모자란 개수 }
  function mkt(id, n) {
    const c = pOf(id); if (!c || c.ld) return undefined; if (!c.L.length) return null; const W = {};
    c.L.forEach(([p, q, w]) => { const o = W[w] = W[w] || { v: 0, r: n, w }; const k = Math.min(o.r, q); o.v += k * p; o.r -= k; });
    const b = Object.values(W).sort((a, z) => a.r - z.r || a.v - z.v)[0]; return { v: b.v, w: b.w, lack: b.r, one: c.L[0][0], w1: c.L[0][2] };
  }

  /* ---------- 글 ---------- */
  const zone = z => X.Z[z] || F.EVJ && F.EVJ.Z[z] || ['', '', 100, []];
  const xy = (x, y) => `X ${x} · Y ${y}`;
  const condT = c => c === undefined ? '' : Array.isArray(X.C[c]) ? (X.C[c][1] ? `${X.C[c][0]} 우호도 ${X.C[c][1]}단계 「${X.R[X.C[c][1] - 1]}」` : `${X.C[c][0]} 우호부족 열기`) : X.C[c];
  const tribeOf = l => { for (const s of l) if (s[1] !== undefined && Array.isArray(X.C[s[1]])) return X.C[s[1]][0]; return ''; };
  const jobT = r => `${X.J[r.j]}${r.l ? ' ' + r.l : ''}${r.s ? '★'.repeat(r.s) : ''}`;
  const G = '<i class="g">길</i>', gil = v => v >= 1e7 ? `<span title="${num(v)}길">${num(v / 1e4)}만</span>${G}` : `${num(v)}${G}`; // 아주 큰 값은 만 단위로
  const pic = (id, z) => { const i = itm(id); return `<span class="jwk-ic" style="--z:${z}px">${i && i[1] ? `<img src="${F.ICO(i[1])}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}</span>`; };
  const link = (id, t, n) => itm(id) ? `<button type="button" class="jwk-a" data-i="${id}"${n ? ` data-n="${n}"` : ''}>${esc(t || nm(id))}</button>` : '';
  const toKey = (k, t) => F.shown(k) ? `<button type="button" class="jwk-a" data-e="${esc(k)}">${esc(t)}</button>` : `<span>${esc(t)}</span>`;
  const btn = (a, t, c) => `<button type="button" class="jwk-bt${c ? ' ' + c : ''}" ${a}>${t}</button>`;
  const HOURS = g => g[0] === 'g' && g[8] ? g[8] : null;
  const whenT = g => HOURS(g) ? `${g[8].join('시 · ')}시` : g[0] === 'f' && g[7] >= 0 ? `${g[7]}시 ~ ${g[8]}시` : '';
  const gJob = g => g[0] === 'g' ? (g[11] ? '정제' : `${g[6] ? '원예가' : '광부'} ${g[4]}`) : g[0] === 'f' ? `어부 ${g[4]}` : g[5];
  const isP = g => g[0] === 'g' || g[0] === 'f' || g[0] === 'm' || g[0] === 'q';

  /* ---------- 지도 (확대 · 끌기는 공용 지도 확대) ---------- */
  let mzP = null; const loadMZ = () => mzP || (mzP = window.JamMapZoom ? Promise.resolve() : new Promise(ok => { const s = document.createElement('script'); s.src = './book.js?v=' + VER; s.onload = s.onerror = ok; document.head.appendChild(s); })).then(() => { if (root && window.JamMapZoom) window.JamMapZoom.on(root); });
  function mapH(L, on) { // L [{ z, x, y, t }] · on 고른 것
    const p = L[on]; if (!p) return ''; const Z = zone(p.z); if (!Z[1] || !p.x) return ''; loadMZ();
    const r = PH.matches ? .95 : .78, f = v => (v - 1) * (Z[2] / 100) / 41 * 100, cl = (v, m) => Math.max(0, Math.min(m, v));
    // 텔레포할 에테라이트(가장 가까운 곳)와 자리가 한 화면에 같이 들어오게 자름
    const go = Z[3].map(a => ({ n: a[0], x: f(a[1]), y: f(a[2]) })).sort((a, b) => Math.hypot(a.x - f(p.x), a.y - f(p.y)) - Math.hypot(b.x - f(p.x), b.y - f(p.y)))[0], gx = go ? go.x : f(p.x), gy = go ? go.y : f(p.y);
    const sx = Math.min(100, Math.max(48, Math.abs(gx - f(p.x)) * 1.55 + 8, (Math.abs(gy - f(p.y)) * 1.5 + 8) / r)), sy = sx * r, x0 = cl((f(p.x) + gx) / 2 - sx / 2, 100 - sx), y0 = cl((f(p.y) + gy) / 2 - sy / 2, 100 - sy), PX = x => (x - x0) / sx * 100, PY = y => (y - y0) / sy * 100, c = v => v.toFixed(2) + '%', v = [x0, y0, sx, sy].map(n => n.toFixed(3)).join(',');
    const P = L.map((q, k) => [q, k]).filter(q => q[0].z === p.z && q[0].x), ax = PX(f(p.x)), ay = PY(f(p.y)), W = PH.matches ? 350 : 578;
    // 이름표: 핀에서 가까운 것부터, 다른 이름표 · 표시와 안 겹치는 쪽에만 붙임
    const U = 100 / W, hv = 16 * U / r, left = v => v > 62, box = (x, y, t, l) => l ? [x - (t.length * 12.5 + 38) * U, y - hv, x - 10 * U, y + hv] : [x + 10 * U, y - hv, x + (t.length * 12.5 + 38) * U, y + hv], dot = (x, y) => [x - 11 * U, y - 11 * U / r, x + 11 * U, y + 11 * U / r], hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    const ae = Z[3].map(a => [PX(f(a[1])), PY(f(a[2])), a[0]]).sort((a, b) => Math.hypot(a[0] - ax, a[1] - ay) - Math.hypot(b[0] - ax, b[1] - ay)), D = ae.map(a => dot(a[0], a[1])), B = [dot(ax, ay), box(ax, ay, p.t, go ? PX(gx) > ax && ax > 30 || ax > 70 : left(ax))];
    ae.forEach((a, k) => { a[3] = 0; a[4] = 1; for (const l of k || !go ? [left(a[0]), !left(a[0])] : [ax > a[0], ax <= a[0]]) { // 텔레포할 곳 이름은 길의 반대쪽에
      const b = box(a[0], a[1], a[2], l); if (b[0] < 1 || b[2] > 99 || b[1] < 0 || b[3] > 100 || B.some(x => hit(x, b)) || D.some((x, j) => j !== k && hit(x, b))) continue; a[3] = l; a[4] = 0; B.push(b); break; } });
    const rt = go ? `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${['a', 'b'].map(k => `<path class="${k}" d="M${PX(gx).toFixed(2)} ${PY(gy).toFixed(2)}L${ax.toFixed(2)} ${ay.toFixed(2)}"/>`).join('')}</svg>` : '';
    return `<div class="jwk-mp jmz" data-z="${p.z}" data-k="wiki|${Z[1]}|${v}" data-v="${v}"><div class="jmz-l" style="--z:1"><img src="${F.MAPU(Z[1])}" alt="${esc(Z[0])} 지도" decoding="async" draggable="false" style="width:${c(1e4 / sx)};left:${c(-x0 / sx * 100)};top:${c(-y0 / sy * 100)}" onerror="this.remove()">${ae.map((a, k) => `<i class="ae${k ? '' : ' go'}${a[3] ? ' l' : ''}${a[4] ? ' q' : ''}" style="left:${c(a[0])};top:${c(a[1])}"><em>${esc(a[2])}</em></i>`).join('')}${rt}${P.map(([q, k]) => `<i class="pn${k === on ? ' on' : ''}${(k === on && go ? PX(gx) > ax && ax > 30 || ax > 70 : PX(f(q.x)) > 62) ? ' l' : ''}" data-p="${k}" style="left:${c(PX(f(q.x)))};top:${c(PY(f(q.y)))}"><em>${esc(q.t)}</em></i>`).join('')}</div><button type="button" class="jmz-0">원래 크기</button></div>`;
  }
  // 가는 길 한 줄: 어디로 텔레포해서 어디로 가면 되는지
  function goH(p) {
    const Z = p && zone(p.z); if (!Z || !Z[1] || !p.x) return ''; const a = Z[3].slice().sort((a, b) => Math.hypot(a[1] - p.x, a[2] - p.y) - Math.hypot(b[1] - p.x, b[2] - p.y))[0]; if (!a) return '';
    const ar = '<svg viewBox="0 0 24 12" aria-hidden="true"><path d="M1 6H21M16.5 1.8 21.4 6l-4.9 4.2"/></svg>'; // a[3] = 바로 텔레포할 수 없는 도시 안 에테라이트 → 먼저 텔레포할 큰 에테라이트
    return `<p class="jwk-rt">${a[3] && a[3] !== a[0] ? `<span class="q"><b>${esc(a[3])}</b><span>텔레포</span></span>` : ''}<span class="q">${a[3] && a[3] !== a[0] ? ar : ''}<i class="d"></i><b>${esc(a[0])}</b><span>${a[3] && a[3] !== a[0] ? '도시 안 이동' : '텔레포'}</span></span><span class="q">${ar}<i class="p"></i><b>${xy(p.x, p.y)}</b></span></p>`;
  }
  // 자리 목록: 하나면 지도만, 여럿이면 지도 + 줄 (고르면 그 칸 안에서만 움직임)
  const LS = {}; let PK = {}, ALL = {};
  function spots(k, L) {
    LS[k] = L; const on = Math.min(PK[k] || 0, L.length - 1), six = ALL[k] || L.length <= 5 ? L.length : 4;
    return goH(L[on]) + mapH(L, on) + (L.length > 1 || L[0].r || L[0].s ? `<ul class="jwk-sp" data-g="${k}">${L.slice(0, six).map((p, i) => `<li><button type="button" data-sp="${i}" class="${L.length > 1 && i === on ? 'on' : ''}" aria-pressed="${i === on}"><b title="${esc(p.t)}">${esc(p.t)}</b><span class="r">${p.r || ''}</span><small title="${esc(zone(p.z)[0])}">${esc(zone(p.z)[0])}${p.x ? ` <i>${xy(p.x, p.y)}</i>` : ''}</small><small class="r" title="${esc(p.s || '')}">${esc(p.s || '')}</small></button></li>`).join('')}</ul>${six < L.length ? `<div class="jwk-al">${btn(`data-all="${k}"`, `${L.length}곳 모두 보기`, 'o')}</div>` : ''}` : '');
  }
  const spotS = L => L.length === 1 ? `${esc(zone(L[0].z)[0])}${L[0].x ? ' ' + xy(L[0].x, L[0].y) : ''}` : `${L.length}곳`;
  function pickSpot(b) {
    const ul = b.closest('.jwk-sp'), k = ul.dataset.g, i = +b.dataset.sp, L = LS[k], sec = ul.closest('section'); let m = sec.querySelector('.jwk-mp'); if (!L || !L[i]) return; PK[k] = i;
    ul.querySelectorAll('[data-sp]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    const h = mapH(L, i), t = document.createElement('template'); t.innerHTML = h; const nw = t.content.firstElementChild;
    { const o = sec.querySelector('.jwk-rt'), g = document.createElement('template'); g.innerHTML = goH(L[i]); const w = g.content.firstElementChild; if (o && w) o.replaceWith(w); else if (o) o.remove(); else if (w) (m || ul).before(w); }
    if (!m || !nw || m.dataset.z !== nw.dataset.z) { if (m && nw) m.replaceWith(nw); else if (nw) sec.insertBefore(nw, ul); else if (m) m.remove(); if (nw && !RMQ.matches) nw.animate([{ opacity: .3 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' }); }
    else { // 같은 지역: 길도 새로 그려야 해서 지도를 바꿔 끼우되, 먼저 보던 자리에서 부드럽게 밀려감
      const [x0, y0, w0, h0] = m.dataset.v.split(',').map(Number), [x1, y1, w1] = nw.dataset.v.split(',').map(Number); m.replaceWith(nw);
      if (!RMQ.matches) { const l = nw.querySelector('.jmz-l'); l.style.transformOrigin = '0 0'; l.animate([{ transform: `translate(${(x1 - x0) / w0 * 100}%,${(y1 - y0) / h0 * 100}%) scale(${w1 / w0})` }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.3,.8,.3,1)' }); }
    }
    delete HC[sec.dataset.s]; HC[sec.dataset.s] = SEC[sec.dataset.s] ? SEC[sec.dataset.s]() : undefined;
  }

  /* ---------- 재료 값 ---------- */
  // 살 수 있는 길 가운데 싼 것 → { v, w 글, x 모름 }
  function buy(id, n) {
    const r = rec(id); if (r === undefined) return { ld: 1 }; if (!r) return { x: 1 };
    const s = r.s ? r.p * n : null, m = r.t || !can('market.price') ? null : mkt(id, n); if (m === undefined && s == null) return { ld: 1 };
    const mv = m && !m.lack ? m.v : null; if (s == null && mv == null) return { x: 1 }; return mv != null && (s == null || mv < s) ? { v: mv, w: '장터' } : { v: s, w: '상점' };
  }
  function craft(r, n) { // 레시피 하나로 n개
    const b = Math.ceil(n / (r.y || 1)), L = []; let v = 0, x = 0, ld = 0; for (let k = 0; k < r.i.length; k += 2) { const q = r.i[k + 1] * b, c = buy(r.i[k], q); L.push([r.i[k], q, c]); if (c.ld) ld = 1; else if (c.x) x++; else v += c.v; }
    return { b, L: L.sort((a, z) => (a[0] < 20) - (z[0] < 20)), v, x, ld };
  }

  /* ---------- 구하는 길 ---------- */
  function ways(id, R, n) {
    const o = [], ld = '<span class="jwk-ld"></span>';
    if (!R.t && can('market.price')) {
      const m = mkt(id, n), c = pOf(id), w = { k: 'mkt', t: '장터에서 사기', b: btn('data-go="mkt"', '장터에서 보기') };
      if (m === undefined) Object.assign(w, { big: ld, n: ld, w: '', c: '없음' });
      else if (!m) Object.assign(w, { big: `<span class="tx">${c.er ? '값을 못 받았어요' : '매물 없음'}</span>`, n: '—', w: '—', c: '없음', no: 1 }, c.er ? { b: btn('data-re="1"', '다시 받기') } : {});
      else Object.assign(w, { big: gil(m.one), n: m.lack ? `${num(n - m.lack)}개뿐 · ${gil(m.v)}` : gil(m.v), w: `${m.w} 서버`, c: '없음', v: m.lack ? null : m.v }); o.push(w);
    }
    if (R.s) { const L = [...R.s].sort((a, b) => (a[1] !== undefined) - (b[1] !== undefined)), p = X.P[L[0][0]]; o.push({ k: 'shop', t: '상점에서 사기', big: gil(R.p), n: gil(R.p * n), w: p[0] + (L.length > 1 ? ` 외 ${L.length - 1}곳` : ''), c: condT(L[0][1]) || '없음', v: R.p * n, b: btn('data-to="shop"', '지도에서 보기') }); }
    if (R.x) {
      const e = R.x[0], b = Math.ceil(n / e[2]), l = e[3], p = l[0] && X.P[l[0][0]], tr = tribeOf(l), one = SEC.x || !SEC.shop ? 'x' : 'shop', ti = tr && F.A.tr.find(t => t[1].startsWith(tr));
      o.push({ k: 'x', t: '교환하기', big: `<span class="tx">${pic(e[0], 30)}${num(e[1])}개 → ${num(e[2])}개</span>`, n: [[e[0], e[1]], ...(e[4] || [])].map(c => `${esc(nm(c[0]))} ${num(c[1] * b)}개`).join(' + '), w: (p ? p[0] : '확인되지 않음') + (R.x.length > 1 ? ` 외 ${R.x.length - 1}가지` : ''), c: condT(l[0] && l[0][1]) || '없음', b: ti && can('quest.tribe') ? btn(`data-go="tribe" data-t="${ti[0]}"`, '우호부족에서 보기') : p ? btn(`data-to="${one}"`, '지도에서 보기') : '' });
    }
    if (R.r) {
      const r = R.r[ri()], c = craft(r, n), need = needT(r); o.push({ k: 'make', t: '만들기', big: c.ld ? ld : c.x ? `<span class="tx">재료 ${c.L.length}가지</span>` : gil(c.v / (r.y || 1) / c.b), n: c.ld ? ld : c.x ? `값을 모르는 재료 ${c.x}가지` : n > 1 ? gil(c.v) + (c.b * (r.y || 1) !== n ? ` <i class="g">${num(c.b * r.y)}개</i>` : '') : `재료 ${c.L.length}가지`,
        w: jobT(r) + (r.y > 1 ? ` · 한 번에 ${r.y}개` : ''), c: need.length ? need.map(x => x.replace(/<[^>]*>/g, '')).join(' · ') : c.L.map(m => `${esc(nm(m[0]))} ${num(m[1])}`).join(' · '), v: c.ld || c.x ? null : c.v / c.b / (r.y || 1) * n, wt: c.ld, b: can('gath.craft') ? btn('data-add="1"', '제작 리스트에 추가', 'p') : btn('data-to="make"', '재료 보기') });
    }
    const g = (R.g || []).filter(isP); if (g.length) {
      const a = g[0], k = a[0], tm = F.nextOf(id), w = zone(a[1])[0];
      o.push({ k: 'get', t: k === 'g' ? '직접 캐기' : k === 'f' ? '직접 낚기' : k === 'q' ? '찾아 얻기' : '직접 잡기', big: `<span class="tx">${esc(gJob(a))}</span>`, n: '0' + G, w: `${w}${g.length > 1 ? ` 외 ${g.length - 1}곳` : ` ${a[2]}, ${a[3]}`}`, c: whenT(a) ? `에오르제아 ${whenT(a)}` : k === 'f' && a[6] ? `미끼 ${a[6]}` : (k === 'm' || k === 'q') && a[4] ? `레벨 ${a[4]}` : '없음', b: tm && F.alOk(id) ? alB(id, 'jwk-bt') : btn('data-to="get"', '지도에서 보기') });
    }
    const V = o.filter(w => w.v != null), wait = o.some(w => w.big === ld || w.wt); if (V.length > 1 && !wait) V.reduce((a, b) => b.v < a.v ? b : a).on = 1; return o;
  }
  const alB = (id, c) => { const on = F.alOn(id); return `<button type="button" class="${c} al${on ? ' on' : ''}" data-al="1" aria-pressed="${on}">${F.BELL}${on ? '알람 켜짐' : '알람 추가'}</button>`; };
  const needT = r => [r.b != null ? `「${link(r.b)}」 필요` : '', r.q ? `퀘스트 「${esc(r.q)}」 필요` : '', r.sp ? '전문가만 만들 수 있어요' : ''].filter(Boolean);
  const wlab = n => n > 1 ? num(n) + '개' : '드는 것';
  const bA = (w, on) => w.b.replace('jwk-bt"', `jwk-bt${on ? ' k' : ' l'}"`);
  function waysH(id, R, n) {
    const W = ways(id, R, n), tg = '<span class="jwk-tg">가장 싸요</span>', T = s => `title="${esc(String(s).replace(/<[^>]*>/g, ''))}"`;
    if (!W.length) return none(R);
    if (W.length === 1) { const w = W[0], d = (a, b) => b && b !== '—' ? `<div><dt>${a}</dt><dd ${T(b)}>${b}</dd></div>` : ''; return `<div class="jwk-one"><div class="m"><h3>${w.t}</h3><div class="big">${w.big}</div></div><dl>${n > 1 || w.k === 'x' ? d(wlab(n), w.n) : ''}${d(w.k === 'make' ? '직업' : '어디서', w.w)}${w.c === '없음' ? '' : d(w.k === 'make' && !needT(R.r[ri()]).length ? '재료' : '조건', w.c)}</dl>${bA(w, 0)}</div>`; }
    if (PH.matches) return `<ul class="jwk-ws">${W.map(w => { const go = /data-(to|go)="[^"]*"( data-t="\d+")?/.exec(w.b), tag = w.k !== 'make' && w.k !== 'get' && go; return `<li class="${w.on ? 'on' : ''}"${tag ? ` ${go[0]} role="button" tabindex="0"` : ''}><h3>${w.t}${w.on ? tg : ''}</h3><span class="v">${w.big}</span><span class="s">${[w.w, w.k === 'make' || w.c === '없음' ? '' : w.c.replace(/^\S+ (?=우호)/, '')].filter(x => x && x !== '—').join(' · ')}</span><span class="s">${w.n === '—' ? '' : (n > 1 && w.k !== 'x' && w.v != null ? num(n) + '개 ' : '') + w.n}</span>${w.k === 'make' || w.k === 'get' ? bA(w, 0) : ''}</li>`; }).join('')}</ul>`;
    const row = n > 1 || W.some(w => w.k === 'x'); return `<div class="jwk-mx${row ? '' : ' f'}" style="--c:${W.length}"><div class="c lb"><h3></h3><div class="big">1개</div>${row ? `<div class="r">${wlab(n)}</div>` : ''}<div class="r">어디서</div><div class="r">조건</div></div>${W.map(w => `<div class="c${w.on ? ' on' : ''}"><h3>${w.t}${w.on ? tg : ''}</h3><div class="big">${w.big}</div>${row ? `<div class="r" ${T(w.n)}>${w.n}</div>` : ''}<div class="r" ${T(w.w)}>${w.w || '&nbsp;'}</div><div class="r" ${T(w.c)}>${w.c}</div><div class="b">${bA(w, w.on)}</div></div>`).join('')}</div>`;
  }
  // 사거나 만들거나 캘 수 없는 것: 그 밖의 길 하나를 크게 · 그것도 없으면 확인되지 않음
  function none(R) {
    const g = etc(st.i, R)[0]; if (!g) return `<div class="jwk-one"><div class="m"><h3>얻는 법</h3><div class="big"><span class="tx">확인되지 않음</span></div></div></div>`;
    const f = g[1][0], m = /data-(i|e)="([^"]+)"/.exec(f), d = (R.g || []).find(x => x[0] === 'd'), to = m && (m[1] === 'i' ? '아이템 보기' : /^raid/.test(m[2]) ? '공략 보기' : /^quest/.test(m[2]) ? '퀘스트 보기' : '업적 보기'), one = g[1].length < 2;
    return `<div class="jwk-one e"><div class="m"><h3>${g[0]}</h3><div class="big"><span class="tx">${f.replace(/<[^>]*>/g, '')}</span></div></div>${one ? `<dl>${d && d[2] && !/^(보물|퀘)/.test(g[0]) ? `<div><dt>어디서</dt><dd>${esc(d[2])}</dd></div>` : ''}</dl>` : ''}${m ? btn(m[0], to, 'l') : ''}${g[1].length > 1 ? `<p>${lim(g[1].slice(1), 'one', 11)}</p>` : ''}</div>`;
  }
  const lim = (l, k, n = 6) => { const a = ALL['e:' + k] || l.length <= n + 1 ? l : l.slice(0, n); return a.map(x => `<span class="u">${x}</span>`).join('') + (a.length < l.length ? `<button type="button" class="jwk-a m" data-all="e:${k}">외 ${l.length - a.length}가지</button>` : ''); };

  /* ---------- 그 밖에 얻는 법 → [[이름, [글…]]…] ---------- */
  function etc(id, R) {
    const m = new Map(), add = (k, h) => { if (h) { const l = m.get(k) || m.set(k, []).get(k); if (!l.includes(h)) l.push(h); } }, e = F.IT.get(id);
    (R.g || []).forEach(g => {
      if (g[0] === 'd') { const r = g[3] && F.BY.get('raid:' + g[3]); add(r ? F.RK[r.d.r[2]] : '던전', g[3] ? toKey('raid:' + g[3], g[1]) : esc(g[1])); return; }
      if (g[0] !== 'o') return; const v = g[2];
      if (typeof v === 'string') { if (g[1] === '집 상인') add(g[1], `${esc(v)} ${gil(g[3])}`); else if (g[1] === '집사') add('집사', esc(v)); else if (g[1] === '교배') g.slice(2).forEach(x => add(g[1], esc(x))); else add(g[1], g.slice(2).filter(Boolean).map(esc).join(' · ')); return; }
      if (v.i) v.i.forEach(i => add(g[1], link(i))); if (v.q) v.q.forEach(q => add('퀘스트', toKey('quest:' + q[0], q[1]))); if (v.a) v.a.forEach(a => add('업적', toKey('ach:' + a[0], a[1])));
    });
    const nt = e && e.d.nt; if (nt && !m.size) { const d = F.dests(e).find(x => x[0] !== 'find' && x[0] !== 'market.price' && F.can(x[0])); add('얻는 곳', d ? `<button type="button" class="jwk-a" data-d="1">${esc(nt)}</button>` : esc(nt)); }
    if (F.B && !m.size) (F.B.db[id] || []).forEach(i => { const r = F.A.ra[i]; add(F.RK[r[2]], toKey('raid:' + r[0], r[1])); });
    return [...m];
  }

  /* ---------- 조각 (이름 → 그리는 함수) ---------- */
  let st = { i: 0, n: 1, q: '', k: '', y: 0 }, SEC = {}, HC = {}, JB = {}, UJ = '', shown = 0;
  const ri = () => { const R = rec(st.i); return Math.min(JB[st.i] || 0, R && R.r ? R.r.length - 1 : 0); };
  const hh = (t, s, c) => `<div class="hh${c || ''}"><h2>${t}</h2>${s ? `<small>${s}</small>` : ''}</div>`;
  function build(id, R) {
    const S = SEC = {}, n = () => st.n, W = [!R.t && can('market.price'), R.s, R.x, R.r, (R.g || []).some(isP)].filter(Boolean).length;
    if (R.r) S.make = () => {
      const r = R.r[ri()], c = craft(r, n()), multi = R.r.length > 1, nd = needT(r);
      return `<div class="hh jwk-hj"><h2>만드는 법</h2>${multi ? `<div class="jwk-sg" role="tablist">${R.r.map((x, k) => `<button type="button" role="tab" data-j="${k}" aria-selected="${k === ri()}" class="${k === ri() ? 'on' : ''}">${jobT(x)}</button>`).join('')}</div>` : `<small>${jobT(r)}</small>`}</div>${nd.length || r.y > 1 ? `<p class="nd">${[...nd, r.y > 1 ? `한 번에 ${r.y}개` : ''].filter(Boolean).join(' · ')}</p>` : ''}<ul class="jwk-rc">${c.L.map(([i, q, b]) => `<li>${pic(i, 44)}<b>${link(i, '', n() > 1 ? q : 0)} ×${num(q)}</b><span class="s">${from(i)}</span><span class="v">${b.ld ? '<span class="jwk-ld"></span>' : b.x ? '<i class="g">살 수 없어요</i>' : gil(b.v)}</span><span class="s w">${b.ld || b.x ? '' : b.w}</span></li>`).join('')}<li class="tt"><span>${c.x ? '살 수 있는 재료' : '재료를 모두 사면'}</span><span>${c.ld ? '<span class="jwk-ld"></span>' : gil(c.v)}</span></li></ul>`;
    };
    const sh = R.s && R.s.map(s => { const p = X.P[s[0]]; return { t: p[0], z: p[1], x: p[2], y: p[3], s: condT(s[1]) }; });
    if (sh) S.shop = () => hh('파는 자리', sh.length === 1 ? spotS(sh) : `${sh.length}곳 · ${num(R.p)}길`) + spots('shop', sh.length === 1 ? [Object.assign({}, sh[0], { s: '' })] : sh);
    if (R.x) {
      const L = R.x.flatMap(e => { const c = [[e[0], e[1]], ...(e[4] || [])].map(c => `${pic(c[0], 22)}${esc(nm(c[0]))} ${num(c[1])}개`).join(' + ') + (e[2] > 1 ? ` → ${e[2]}개` : ''); return e[3].map(s => { const p = X.P[s[0]]; return { t: p[0], z: p[1], x: p[2], y: p[3], s: condT(s[1]), r: R.x.length > 1 ? c : '', c }; }); });
      if (L.length && !(sh && R.x.length === 1 && !R.x[0][4] && L.every(p => sh.some(q => q.t === p.t && q.z === p.z)))) S.x = () => hh('교환하는 자리', spotS(L)) + (R.x.length === 1 ? `<p class="nd ic">${L[0].c}</p>` : '') + spots('x', L);
    }
    const g = (R.g || []).filter(isP), KS = new Set(g.map(x => x[0]));
    if (g.length) S.get = () => {
      const L = g.map(a => ({ t: a[0] === 'f' && a[5] ? a[5] : gJob(a), z: a[1], x: a[2], y: a[3], r: a[0] === 'f' ? gJob(a) : a[0] === 'm' || a[0] === 'q' ? (a[4] ? `레벨 ${a[4]}` : '') : '', s: a[0] === 'f' ? [a[6] && `미끼 ${a[6]}`, whenT(a)].filter(Boolean).join(' · ') : whenT(a) || (a[0] === 'g' && a[10] ? a[10] : '') })), T = F.hoursOf(id), x = F.nextOf(id);
      return `<div class="hh jwk-hj"><h2>${KS.size > 1 ? '얻는 자리' : KS.has('g') ? '캐는 자리' : KS.has('f') ? '낚는 자리' : KS.has('q') ? '얻는 자리' : '잡는 자리'}</h2>${x && F.alOk(id) ? alB(id, 'jwk-bt s') : `<small>${spotS(L)}</small>`}</div>${x && T.length ? clock(T, F.nodes(id)[0].up / 60, x) : ''}` + spots('get', L);
    };
    if (!R.t && can('market.price')) S.sv = () => {
      const c = pOf(id); if (!c || c.ld) return hh('서버별 최저가') + `<div class="jwk-svw"><div class="jwk-sv">${Object.values(WORLD).map(w => `<div><span>${w}</span><b><span class="jwk-ld"></span></b></div>`).join('')}</div></div>`; if (c.er) return hh('서버별 최저가') + `<div class="jwk-sv er"><div><b>값을 못 받았어요</b></div>${btn('data-re="1"', '다시 받기', 'o s')}</div>`;
      const L = Object.entries(WORLD).map(([k, w]) => { const l = c.L.find(a => a[2] === w); return { w, v: l ? l[0] : null, u: c.up[k] }; }).sort((a, b) => (a.v == null) - (b.v == null) || a.v - b.v), mn = L[0].v;
      return hh('서버별 최저가') + `<div class="jwk-svw"><div class="jwk-sv">${L.map(o => `<div${o.v != null && o.v === mn ? ' class="on"' : ''}><span>${o.w}</span><b>${o.v == null ? '<i class="z">없음</i>' : gil(o.v)}</b>${o.u ? `<small>${when(o.u)} 확인</small>` : ''}</div>`).join('')}</div></div>`;
    };
    const et = etc(id, R), rest = W ? et : et.slice(1); if (rest.length) S.etc = () => hh(W ? '그 밖에 얻는 법' : '다른 얻는 법') + `<ul class="jwk-et">${rest.map(([k, l]) => `<li><span class="s">${esc(k)}</span><span class="l">${lim(l, k)}</span></li>`).join('')}</ul>`;
    const q = F.B ? (F.B.nq[id] || []).filter(x => F.BY.has('quest:' + x[0])) : [], ev = F.EV.get(id), eq = ev ? F.evQ(ev).filter(x => !q.some(y => y[0] === x[0])) : [];
    if (!q.length && eq.length) S.qst = () => hh('이 퀘스트에서 써요', eq.length > 1 ? eq.length + '개' : '') + `<ul class="jwk-et">${eq.slice(0, 12).map(x => `<li><span class="l">${x[0] ? toKey('quest:' + x[0], x[1]) : esc(x[1])}</span><span class="v">${x[2] ? 'Lv' + x[2] : ''}</span></li>`).join('')}</ul>`;
    if (q.length) S.qst = () => hh('퀘스트에 내요', q.length + '개') + `<ul class="jwk-et">${q.slice(0, ALL.qst ? 99 : 6).map(x => `<li><span class="l">${toKey('quest:' + x[0], F.BY.get('quest:' + x[0]).n)}</span><span class="v">${num(x[1])}개</span></li>`).join('')}</ul>${q.length > 6 && !ALL.qst ? `<div class="jwk-al">${btn('data-all="qst"', `${q.length}개 모두 보기`, 'o')}</div>` : ''}`;
  }
  // 재료 줄 아래 한마디: 직접 캐는 곳 → 상점 → 만들기 → 그 밖
  function from(i) {
    const r = rec(i); if (!r) return '&nbsp;'; const g = i >= 20 && (r.g || []).find(x => x[0] === 'g' || x[0] === 'f'); if (g) return esc(`${gJob(g)} · ${zone(g[1])[0]} ${g[2]}, ${g[3]}`);
    if (r.s) { const p = X.P[r.s[0][0]]; return esc(`${p[0]} · ${zone(p[1])[0]}`); } if (r.r) return jobT(r.r[0]); const m = i >= 20 && (r.g || []).find(x => x[0] === 'm'); if (m) return esc(`${m[5]} · ${zone(m[1])[0]}`);
    if (i < 20) return '채집'; if (r.x) return esc(`${nm(r.x[0][0])} 교환`); const o = (r.g || [])[0]; return o ? esc(o[0] === 'd' ? o[1] : o[1]) : '&nbsp;';
  }
  const when = t => { const d = new Date(t), n = new Date(); return d.toDateString() === n.toDateString() ? F.lt(t) : `${d.getMonth() + 1}월 ${d.getDate()}일`; };
  const clock = (T, up, x) => `<div class="jwk-ck"><p><b class="${x.w.open ? 'op' : ''}">${x.w.open ? '지금 열려 있어요' : F.lt(x.w.a) + '에 열려요'}</b><span data-lf="${x.w.open ? x.w.b : x.w.a}">${F.left((x.w.open ? x.w.b : x.w.a) - Date.now())}</span><span>${x.w.open ? '남음' : '뒤'}</span></p><div class="bar" role="img" aria-label="에오르제아 시간 ${T.join('시, ')}시에 열려요">${T.flatMap(h => h + up > 24 ? [[h, 24], [0, h + up - 24]] : [[h, h + up]]).map(([a, b]) => `<i style="left:${a / 24 * 100}%;width:${(b - a) / 24 * 100}%"></i>`).join('')}<u style="left:${F.etNow(Date.now()) / 24 * 100}%"></u></div><div class="tk">${[0, 6, 12, 18, 24].map(h => `<span style="left:${h / 24 * 100}%">${h}시</span>`).join('')}</div></div>`;

  function useH(id) {
    const u = use(id); if (u === undefined) return '<div class="jwk-wt"><span class="jwk-ld"></span></div>'; let h = ''; if (!u) return '';
    if (u.r) {
      const L = []; for (let k = 0; k < u.r.length; k += 4) if (itm(u.r[k])) L.push(u.r.slice(k, k + 4)); const C = {}; L.forEach(e => { C[e[1]] = (C[e[1]] || 0) + 1; }); const js = Object.keys(C).sort((a, b) => C[b] - C[a]), l = UJ === '' ? L : L.filter(e => String(e[1]) === UJ), m = PH.matches ? 10 : 20, on = ALL.use || l.length <= m + 2 ? l.length : m;
      if (L.length) h += `<section data-s="use">${hh('쓰이는 곳')}${js.length > 1 ? `<div class="jwk-ch" role="group" aria-label="직업으로 거르기"><button type="button" data-uj="" class="${UJ === '' ? 'on' : ''}" aria-pressed="${UJ === ''}">전체<small>${num(L.length)}</small></button>${js.map(j => `<button type="button" data-uj="${j}" class="${UJ === j ? 'on' : ''}" aria-pressed="${UJ === j}">${X.J[j]}<small>${num(C[j])}</small></button>`).join('')}</div>` : ''}<ul class="jwk-gr">${l.slice(0, on).map(e => tile(e[0], e[2] || '')).join('')}</ul>${on < l.length ? `<div class="jwk-al">${btn('data-all="use"', `${num(l.length)}가지 모두 보기`, 'o')}</div>` : ''}</section>`;
    }
    if (u.x) { const L = []; for (let k = 0; k < u.x.length; k += 3) if (itm(u.x[k])) L.push(u.x.slice(k, k + 3)); const m = PH.matches ? 10 : 20, on = ALL.ux || L.length <= m + 2 ? L.length : m; if (L.length) h += `<section data-s="ux">${hh('바꿀 수 있는 것', num(L.length) + '가지')}<ul class="jwk-gr">${L.slice(0, on).map(e => tile(e[0], num(e[1]) + '개')).join('')}</ul>${on < L.length ? `<div class="jwk-al">${btn('data-all="ux"', `${num(L.length)}가지 모두 보기`, 'o')}</div>` : ''}</section>`; }
    return h;
  }
  const tile = (i, s) => `<li><button type="button" data-i="${i}" title="${esc(nm(i))}">${pic(i, 44)}<b>${esc(nm(i))}</b><small>${s}</small></button></li>`;

  /* ---------- 그리기 ---------- */
  let host = null, root = null, inp = null, tk = 0, rdT = 0, wantY = 0, wantT = 0, sel = 0, LL = [], lim0 = 12;
  const $ = s => root.querySelector(s);
  // 글이 바뀐 조각만 새로 그림 (지도 · 누른 자리가 안 날아가게)
  function put(el, key, h) { if (HC[key] === h && el.childNodes.length) return false; HC[key] = h; el.innerHTML = h; return true; }
  function redraw() { if (rdT || !root) return; rdT = setTimeout(() => { rdT = 0; if (root) draw(); }, 40); }
  function draw() {
    if (!root || !F) return; boost(); root.classList.toggle('it', !!st.i); root.classList.toggle('op', !st.i && !!F.norm(st.q)); $('.jwk-pn').hidden = !!st.i || !F.norm(st.q); $('.jwk-go').hidden = !!st.i || !!F.norm(st.q); $('.jwk-it').hidden = !st.i; $('.jwk-q .x').hidden = !inp.value;
    if (st.i) page(); else if (F.norm(st.q)) list(); else start();
    if (wantY && host) { if (Date.now() < wantT) { host.scrollTop = wantY; if (Math.abs(host.scrollTop - wantY) < 2 && !root.querySelector('.jwk-ld')) wantY = 0; } else wantY = 0; }
  }
  // 찾기 전: 최근에 찾은 것 · 게시판으로 가는 길
  const GO = [['notes', 'notes.view', '공략', {}], ['mob', 'mob', '마물', {}], ['quest', 'quest', '퀘스트', {}], ['book', 'book', '수집 도감', { tab: 'coll' }, 'book.coll'], ['gear', 'gear', '직업', {}], ['ach', 'ach.view', '업적', {}], ['gath', 'gath', '채집', {}], ['craft', 'gath.craft', '제작', {}], ['market', 'market', '장터', {}]];
  function start() {
    const r = F.stage ? F.rec.slice(0, 8) : [], L = GO.map((g, i) => [g, i]).filter(([g]) => can(g[4] || g[1])), art = window.JamHub && window.JamHub.art;
    put($('.jwk-go'), 'go', (F.err && !F.stage ? err() : '') + (r.length ? `<section><h2>최근에 찾은 것</h2><ul class="rc">${r.map(e => `<li><button type="button" data-e="${esc(e.key)}" title="${esc(e.n)}">${ico(e, 40)}<b>${esc(e.n)}</b></button></li>`).join('')}</ul></section>` : '') + (L.length ? `<section><h2>종류별로 보기</h2><ul class="kg">${L.map(([g, i]) => `<li><button type="button" data-bo="${i}"><span class="ar">${art ? art(g[0], '_w' + i) : ''}</span>${g[2]}</button></li>`).join('')}</ul></section>` : ''));
  }
  const err = () => `<div class="jwk-no"><b>자료를 못 받았어요</b>${btn('data-re="2"', '다시 받기', 'o')}</div>`;
  // 마물 · 공략 사진, 화면 그림은 find.js 의 그림을 쓰고 바깥 칸만 이 화면 것으로
  const ico = (e, z) => e.k === 'item' || e.k === 'coll' ? `<span class="jwk-ic" style="--z:${z}px">${e.ic ? `<img src="${F.ICO(e.ic)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}</span>` : `<span class="jwk-ic v" style="--z:${z}px">${F.eIco(e, z)}</span>`;
  const kn = k => KN[k] || F.KIND[k];
  function list() {
    const all = F.find(st.q), C = {}; all.forEach(e => { C[e.g] = (C[e.g] || 0) + 1; }); if (st.k && !C[st.k] && F.stage === 2) st.k = '';
    const l = st.k ? all.filter(e => e.g === st.k) : all, P = $('.jwk-pn'); LL = l.slice(0, lim0 + 1); if (sel >= LL.length) sel = 0;
    if (!all.length) { const w = F.stage < 2 && !F.err, s = w ? [] : F.near(st.q), q = st.q.trim(); put(P, 'pn', F.err && F.stage < 2 ? err() : w ? '<div class="jwk-no"><span class="jwk-ld"></span></div>' : `<div class="jwk-no"><b>「${esc(q)}」${F.jong(q) ? '은' : '는'} 못 찾았어요</b>${s.length ? `<div>${s.map(e => btn(`data-qq="${esc(e.n)}"`, `혹시 ${esc(e.n)}?`, 'o')).join('')}</div>` : ''}</div>`); return; }
    const ks = Object.keys(F.KIND).sort((a, b) => !C[a] - !C[b]), kd = `<div class="jwk-kd" role="tablist" aria-label="종류">${[['', '전체', all.length], ...ks.map(k => [k, kn(k), C[k] || 0])].map(([k, t, n]) => `<button type="button" role="tab" data-kd="${k}" aria-selected="${st.k === k}" class="${st.k === k ? 'on' : ''}${n ? '' : ' z'}"${n ? '' : ' disabled'}>${t}<small>${n ? num(n) : ''}</small></button>`).join('')}</div>`;
    const b = LL[0]; put(P, 'pn', kd + `<div class="rs"><div class="jwk-be${sel === 0 ? ' on' : ''}">${ico(b, PH.matches ? 52 : 72)}<h2 title="${esc(b.n)}">${esc(b.n)}</h2><div class="f">${facts(b)}</div><div class="bb">${bestB(b)}</div></div>${LL.length > 1 ? `<ul class="jwk-hs">${LL.slice(1).map((e, k) => `<li><button type="button" data-e="${esc(e.key)}" class="${sel === k + 1 ? 'on' : ''}">${ico(e, 40)}<b title="${esc(e.n)}">${F.mark(e.n, st.q)}</b><span class="s">${esc(e.s || '')}</span></button></li>`).join('')}</ul>` : ''}${l.length > LL.length ? `<div class="jwk-al">${btn('data-more="1"', `더 보기 <small>${num(l.length - LL.length)}</small>`, 'o')}</div>` : ''}</div>`);
  }
  function bestB(e) {
    if (e.k === 'item') return btn(`data-e="${esc(e.key)}"`, '자세히 보기', 'p'); const d = F.dest(e), it = e.k === 'coll' && e.d.t && F.IT.has(e.d.t);
    return (d ? btn(`data-e="${esc(e.key)}"`, d[3], 'p') : '') + (it ? btn(`data-i="${e.d.t}"`, '아이템 보기', 'l') : '');
  }
  function facts(e) {
    const f = (a, b) => `<div><span>${a}</span>${b}</div>`; if (e.k !== 'item') return f(kn(e.g), esc(String(e.s || '').replace(new RegExp('^' + F.KIND[e.g] + ' · '), '')));
    const R = rec(e.id); if (R === undefined) return f('&nbsp;', '&nbsp;'); if (!R) return f('아이템', esc(e.s || '')); let h = '', n = 0; const add = (a, b) => { h += f(a, b); n++; };
    if (R.r) add('만들기', jobT(R.r[0])); if (R.s) add('상점', num(R.p) + '길');
    if (!R.t && can('market.price')) { want([e.id], 450); const m = mkt(e.id, 1); add('장터', m === undefined ? '<span class="jwk-ld"></span>' : m ? num(m.one) + '길' : pOf(e.id).er ? '못 받음' : '매물 없음'); }
    if (n < 3) { const g = (R.g || []).find(isP); if (g) add(g[0] === 'g' ? '채집' : g[0] === 'f' ? '낚시' : '사냥', esc(gJob(g))); } if (n < 3 && R.x) add('교환', esc(`${nm(R.x[0][0])} ${num(R.x[0][1])}개`)); if (!n) { const x = etc(e.id, R)[0]; add(x ? x[0] : '분류', x ? x[1][0].replace(/<[^>]*>/g, '') : esc(X.K[R.c])); } return h;
  }

  const ORD = ['make', 'shop', 'sv', 'x', 'get', 'etc', 'qst'];
  function page() {
    const A = $('.jwk-it'), id = st.i, R = rec(id), it = itm(id);
    if (!R || !it) { const w = R === undefined ? !ixE && F.stage >= 0 : R && F.stage < 2 && !F.err; const gone = !w && (R === null || !it) && F.stage === 2 && !ixE; if (put($('.jwk-hd'), 'hd', w || !gone && !F.err && !ixE ? '<div class="jwk-wt"><span class="jwk-ld"></span></div>' : gone ? '<div class="jwk-no"><b>자료가 없는 아이템이에요</b></div>' : err())) ['.jwk-w', '.jwk-u'].forEach((s, k) => put($(s), 'wu'[k], '')); $$cols(); return; }
    const u = use(id), un = u && u.r ? u.r.length / 4 : 0, e = X.E[R.j] || '', thin = [!R.t, R.s, R.x, R.r, (R.g || []).some(isP)].filter(Boolean).length < 2 && !R.r;
    const W0 = !R.t && can('market.price') || R.s || R.x || R.r || (R.g || []).some(isP), sub = [X.K[R.c] || '퀘스트 아이템', R.e > 1 ? `착용 레벨 ${R.e}` : '', R.e ? (e.length > 16 ? '여러 직업' : e) : '', R.e && R.l ? `아이템 레벨 ${R.l}` : '', un ? `${num(un)}가지 제작에 쓰임` : ''].filter(Boolean);
    if (put($('.jwk-hd'), 'hd', `${pic(id, PH.matches ? 58 : 76).replace('jwk-ic"', 'jwk-ic hi"')}<div class="tt"><h1 tabindex="-1" title="${esc(it[0])}">${esc(it[0])}</h1><p title="${esc(sub.join(' · '))}">${sub.map(esc).join(' · ')}</p></div><label class="nd"${W0 ? '' : ' hidden'}><span>필요한 개수</span><span class="jwk-st"><button type="button" data-q="-1" aria-label="하나 줄이기"></button><input inputmode="numeric" maxlength="4" value="${st.n}" aria-label="필요한 개수"><button type="button" data-q="1" aria-label="하나 늘리기"></button></span></label>${thin && R.d ? `<p class="ds">${esc(R.d).replace(/\n/g, '<br>')}</p>` : ''}`)) fit();
    const n = $('.jwk-st input'); if (n && document.activeElement !== n) n.value = st.n;
    // 값이 필요한 것: 이 아이템 + 고른 직업의 재료
    const ids = R.t ? [] : [id]; (R.r ? R.r[ri()].i : []).forEach((x, k) => { if (k % 2) return; const r = rec(x); if (r && !r.t) ids.push(x); }); want(ids, 60);
    build(id, R); put($('.jwk-w'), 'w', waysH(id, R, st.n)); $$cols(); put($('.jwk-u'), 'u', useH(id));
  }
  // 두 줄로 나눠 놓기: 앞에서부터 짧은 쪽에 넣어 빈 자리가 안 남게 (폰 · 하나뿐일 때는 한 줄)
  function $$cols() {
    const C = $('.jwk-c'), [a, b] = C.children, ks = st.i ? ORD.filter(k => SEC[k]) : [], cur = {}; C.querySelectorAll('section').forEach(s => { cur[s.dataset.s] = s; if (!ks.includes(s.dataset.s) || s.dataset.id !== String(st.i)) { s.remove(); delete cur[s.dataset.s]; delete HC[s.dataset.s]; } });
    if (!X || !ks.length) { C.hidden = true; return; } C.hidden = false; const one = PH.matches || ks.length === 1; C.classList.toggle('one', one); C.classList.toggle('sg', ks.length === 1); let ch = false;
    const S = ks.map(k => { let s = cur[k]; if (!s) { s = document.createElement('section'); s.dataset.s = k; s.dataset.id = st.i; ch = true; } if (put(s, k, SEC[k]())) ch = true; return s; }); if (!ch && C.dataset.o === String(one)) return; C.dataset.o = one;
    if (one) { S.forEach((s, k) => { if (a.children[k] !== s) a.insertBefore(s, a.children[k] || null); }); return; }
    S.forEach(s => { if (!s.isConnected) a.appendChild(s); }); const H = S.map(s => s.offsetHeight + 44), T = H.reduce((x, y) => x + y, 0); let bm = 1, bd = 1e9; // 두 줄의 길이가 가장 비슷해지는 나눔 (맨 앞 것은 왼쪽 위)
    for (let m = 1; m < 1 << S.length; m += 2) { const h = H.reduce((x, y, k) => x + (m >> k & 1 ? y : 0), 0), d = Math.abs(T - 2 * h) + (m & 2 ? 24 : 0); if (d < bd) { bd = d; bm = m; } }
    const na = S.filter((_, k) => bm >> k & 1), nb = S.filter((_, k) => !(bm >> k & 1));
    [[a, na], [b, nb]].forEach(([p, l]) => l.forEach((s, k) => { if (p.children[k] !== s) p.insertBefore(s, p.children[k] || null); }));
  }
  // 긴 이름: 한 줄에 들어갈 때까지 글자를 줄이고, 그래도 넘치면 옆으로 밀어서 봄
  function fit() { const h = root && $('.jwk-hd h1'); if (!h) return; h.style.fontSize = ''; const b = parseFloat(getComputedStyle(h).fontSize), k = h.clientWidth / h.scrollWidth; if (k < 1) h.style.fontSize = Math.max(PH.matches ? 19 : 24, Math.floor(b * k * .99)) + 'px'; }

  /* ---------- 움직이기 ---------- */
  const save = p => { if (!root) return; try { history[p ? 'pushState' : 'replaceState']({ jh: 'find', wk: { i: st.i, n: st.n, q: st.q, k: st.k, y: st.y } }, '', location.pathname + location.search); } catch (e) {} };
  let svT = 0; const saveSoon = () => { clearTimeout(svT); svT = setTimeout(() => { if (root && (history.state || {}).jh === 'find') { st.y = Math.round(host.scrollTop); save(); } }, 260); };
  function reset() { PK = {}; ALL = {}; UJ = ''; HC = {}; SEC = {}; sel = 0; lim0 = 12; prT && clearTimeout(prT); }
  function go(nx, o = {}) { // o.push 앞으로 감 · o.from 누른 것(그림이 이어짐)
    const f = o.from && o.from.querySelector && (o.from.matches('.jwk-ic') ? o.from : o.from.querySelector('.jwk-ic') || (o.from.closest('li') && o.from.closest('li').querySelector('.jwk-ic'))), r = f && f.getBoundingClientRect();
    clearTimeout(svT); if (o.push) { st.y = Math.round(host.scrollTop); save(); } const was = st.i; st = Object.assign({ i: 0, n: 1, q: '', k: '', y: 0 }, nx); reset(); if (o.push) save(1); else if (o.rep) save();
    if (inp !== document.activeElement || st.i || o.set) inp.value = st.i ? '' : st.q; if (st.i && inp === document.activeElement) inp.blur();
    if (st.i && F) { const e = F.IT.get(st.i); if (e && e.m) F.recent(e); } wantY = st.y; wantT = Date.now() + 4000; host.scrollTop = 0; draw();
    if (RMQ.matches || o.calm) return; const box = st.i ? $('.jwk-it') : null; if (!box) return;
    box.animate([{ opacity: 0, transform: `translateY(${was && !o.push ? -10 : 14}px)` }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
    const h = $('.jwk-hd .hi'); if (h && r && r.width) { const t = h.getBoundingClientRect(); h.animate([{ transform: `translate(${r.left - t.left}px,${r.top - t.top}px) scale(${r.width / t.width})` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.25,1)' }); }
  }
  const openI = (id, el, n) => go({ i: +id, n: Math.min(MAXN, +n || 1) }, { push: 1, from: el });
  function openE(e, el) { if (!e) return; if (e.k === 'item') { openI(e.id, el); return; } const d = F.dest(e); if (!d) return; F.recent(e); window.JamHub.open(d[1], Object.assign({}, d[2])); }
  const setN = v => { v = Math.min(MAXN, Math.max(1, v || 1)); if (v === st.n) return; st.n = v; saveSoon(); draw(); };
  const toSec = k => { const s = root.querySelector(`section[data-s="${k}"]`); if (s) { s.style.scrollMarginTop = '84px'; s.scrollIntoView({ block: 'start', behavior: RMQ.matches ? 'auto' : 'smooth' }); } };

  function click(ev) {
    const t = s => { const x = ev.target.closest(s); return x && root.contains(x) ? x : null; }; let x;
    if ((x = t('[data-q]'))) { setN(st.n + +x.dataset.q); const i = $('.jwk-st input'); if (i) i.value = st.n; return; }
    if (t('[data-al]')) { F.alarm(st.i); redraw(); return; }
    if (t('[data-add]')) { const o = { item: st.i, n: st.n }; if (st.n < 2) delete o.n; window.JamHub.open('craft', o); return; } // 제작 도우미가 JamCraftHelp.ask(item, n) 로 받음
    if ((x = t('[data-to]'))) { toSec(x.dataset.to); return; }
    if ((x = t('[data-go]'))) { if (x.dataset.go === 'mkt') window.JamHub.open('market', { go: 'price', data: { id: st.i, n: nm(st.i) } }); else window.JamHub.open('quest', { tab: 'tribe', tribe: +x.dataset.t }); return; }
    if ((x = t('[data-re]'))) { PC.forEach((c, k) => { if (c.er) PC.delete(k); }); if (x.dataset.re === '2') { F.boot(); loadIx().catch(() => {}); HC = {}; } redraw(); return; }
    if ((x = t('[data-sp]'))) { pickSpot(x); return; }
    if ((x = t('[data-all]'))) { ALL[x.dataset.all] = 1; draw(); return; }
    if ((x = t('[data-j]'))) { JB[st.i] = +x.dataset.j; draw(); return; }
    if ((x = t('[data-uj]'))) { UJ = x.dataset.uj; delete ALL.use; draw(); const b = root.querySelector(`[data-uj="${UJ}"]`); if (b) { b.focus({ preventScroll: true }); if (PH.matches) b.parentNode.scrollLeft = b.offsetLeft - 40; } return; }
    if ((x = t('[data-kd]'))) { st.k = x.dataset.kd; sel = 0; lim0 = 12; saveSoon(); draw(); return; }
    if (t('[data-more]')) { lim0 += 40; draw(); return; }
    if ((x = t('[data-qq]'))) { st.q = inp.value = x.dataset.qq; sel = 0; saveSoon(); draw(); return; }
    if ((x = t('[data-bo]'))) { const g = GO[+x.dataset.bo]; window.JamHub.open(g[0], Object.keys(g[3]).length ? Object.assign({}, g[3]) : null); return; }
    if (t('[data-d]')) { const d = F.dests(F.IT.get(st.i)).find(d => d[0] !== 'find' && d[0] !== 'market.price' && F.can(d[0])); if (d) window.JamHub.open(d[1], Object.assign({}, d[2])); return; }
    if ((x = t('[data-i]'))) { openI(x.dataset.i, x, x.dataset.n); return; }
    if ((x = t('[data-e]'))) { const e = F.BY.get(x.dataset.e); openE(e, x.closest('.jwk-be') || x); return; }
    if (t('.jwk-q .x')) { inp.value = ''; typed(); inp.focus(); }
  }
  let tyT = 0;
  function typed() { const v = inp.value; $('.jwk-q .x').hidden = !v; clearTimeout(tyT); tyT = setTimeout(() => { if (!root) return; if (st.i) { if (!v.trim()) return; go({ q: v }, { push: 1 }); return; } st.q = v; sel = 0; lim0 = 12; host.scrollTop = 0; draw(); saveSoon(); }, F && F.E.length > 2e4 ? 30 : 0); }
  function key(ev) {
    if (ev.target === inp) {
      if (ev.isComposing || ev.keyCode === 229) return; const op = !st.i && F && F.norm(st.q);
      if (ev.key === 'Enter') { ev.preventDefault(); if (op && LL.length) openE(LL[sel] || LL[0], root.querySelector('.jwk-be.on,.jwk-hs .on')); return; }
      if (ev.key === 'Escape') { if (inp.value) { ev.preventDefault(); inp.value = ''; typed(); } else inp.blur(); return; }
      if (op && (ev.key === 'ArrowDown' || ev.key === 'ArrowUp')) { ev.preventDefault(); sel = Math.max(0, Math.min(LL.length - 1, sel + (ev.key === 'ArrowDown' ? 1 : -1))); draw(); const o = root.querySelector('.jwk-hs .on'); if (o) o.scrollIntoView({ block: 'nearest' }); }
      return;
    }
    if (ev.target.closest('.jwk-st') && ev.target.tagName === 'INPUT') { if (ev.key === 'Enter') { ev.preventDefault(); ev.target.blur(); } else if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') { ev.preventDefault(); setN(st.n + (ev.key === 'ArrowUp' ? 1 : -1)); ev.target.value = st.n; } return; }
    if (ev.target.matches('li[role="button"]') && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); ev.target.click(); }
  }
  function input(ev) { if (ev.target === inp) { typed(); return; } if (ev.target.closest('.jwk-st')) { const v = parseInt(ev.target.value.replace(/\D/g, ''), 10); if (v) setN(v); } }
  let toT = 0; function toast(a, b) { if (!root) return; const t = $('.jwk-to'); t.innerHTML = `<b>${esc(a)}</b>${b ? `<span>${esc(b)}</span>` : ''}`; t.classList.add('on'); clearTimeout(toT); toT = setTimeout(() => t.classList.remove('on'), 2600); }
  function tick() { if (!root) return; const n = Date.now(); let f = false; root.querySelectorAll('[data-lf]').forEach(e => { const d = +e.dataset.lf - n; if (d <= 0) f = true; else { const t = F.left(d); if (e.textContent !== t) e.textContent = t; } }); if (f) { delete HC.get; redraw(); } }

  /* ---------- 열고 닫기 ---------- */
  const takeAt = () => { const a = window.JamOpenAt; if (!a || a.k !== 'find') return null; window.JamOpenAt = null; return a; };
  const onSoon = () => redraw(), onPop = e => { const s = e.state || {}; if (root && s.jh === 'find') go(s.wk || {}, { set: 1 }); }, onAt = () => { if (!root) return; const a = takeAt(); if (a) go(a.item ? { i: +a.item, n: +a.n || 1 } : { q: a.q || '' }, { push: 1, set: 1 }); }, onPh = () => { if (root) { HC = {}; draw(); } };
  let rzT = 0; const onRz = () => { clearTimeout(rzT); rzT = setTimeout(() => { if (root) fit(); }, 120); }, onAu = () => { HC = {}; redraw(); }, onAl = () => redraw(), onSc = () => { if (wantY && Date.now() < wantT) return; saveSoon(); }, still = () => { wantY = 0; };
  async function mount(h) {
    css(); if (root) return; host = h; h.innerHTML = `<div class="jwk"><h1 class="jwk-h">${esc(NAME())}</h1><form class="jwk-q" role="search" onsubmit="return false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.8"/><path d="M20 20l-4.6-4.6"/></svg><input type="text" placeholder="이름이나 초성으로 찾기" aria-label="찾을 말" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button type="button" class="x" aria-label="지우기" hidden></button></form><div class="jwk-pn" hidden></div><div class="jwk-go"></div><article class="jwk-it" hidden><header class="jwk-hd"></header><div class="jwk-w"></div><div class="jwk-c" hidden><div></div><div></div></div><div class="jwk-u"></div></article><div class="jwk-to" role="status" aria-live="polite"></div></div>`;
    root = h.firstElementChild; inp = $('.jwk-q input'); HC = {}; root.addEventListener('click', click); root.addEventListener('keydown', key); root.addEventListener('input', input); h.addEventListener('scroll', onSc, { passive: true }); ['wheel', 'pointerdown', 'keydown'].forEach(k => h.addEventListener(k, still, { passive: true }));
    addEventListener('popstate', onPop); addEventListener('jam:openat', onAt); addEventListener('resize', onRz); addEventListener('jam:auth', onAu); addEventListener('jam:gath-alarm', onAl); PH.addEventListener('change', onPh); clearInterval(tk); tk = setInterval(tick, 1000);
    const a = takeAt(), hs = (history.state || {}).wk, me = root; let first = a ? { i: +a.item || 0, n: +a.n || 1, q: a.q || '' } : hs || null; if (!first || !first.i && !hs) inp.focus({ preventScroll: true });
    if (window.JamMapZoom) window.JamMapZoom.on(root); loadIx().catch(() => {});
    try { F = (await window.JamHub.findLoad()).api; } catch (e) { if (root === me) $('.jwk-go').innerHTML = `<div class="jwk-no"><b>${esc(e.message)}</b></div>`; return; }
    if (root !== me) return; F.on(onSoon, toast); F.boot(); if (inp.value) first = { q: inp.value }; go(first || {}, { rep: 1, calm: 1, set: !inp.value }); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  }
  function unmount() {
    if (!root) return; if (F) F.off(onSoon); clearInterval(tk); [svT, tyT, prT, rdT, rzT].forEach(clearTimeout); rdT = 0; host.removeEventListener('scroll', onSc); ['wheel', 'pointerdown', 'keydown'].forEach(k => host.removeEventListener(k, still));
    removeEventListener('popstate', onPop); removeEventListener('jam:openat', onAt); removeEventListener('resize', onRz); removeEventListener('jam:auth', onAu); removeEventListener('jam:gath-alarm', onAl); PH.removeEventListener('change', onPh); root.remove(); root = inp = null; HC = {}; SEC = {}; PW.clear();
  }
  function focus() { if (!root) return false; host.scrollTop = 0; inp.focus({ preventScroll: true }); inp.select(); return true; }
  function home() { if (!root || !F) return; if (st.i || st.q) go({}, { push: 1, set: 1 }); focus(); }

  function css() {
    if (document.getElementById('jwk-css')) return; const s = document.createElement('style'); s.id = 'jwk-css'; s.textContent = `
.jwk-host.jwk-host{background:#f3f1f8;overflow-x:hidden}
.jwk{--ink:#1c1733;--sub:#68647d;--fa:#8d89a1;--line:#e4e0ee;--ln2:#d8d2e6;--pri:#6d4fe0;--pt:#6d4fe0;--soft:#efeafd;--sfl:#d9cff7;--sft:#5a3fd0;--card:#fff;--rail:#faf9fd;--sgb:#e6e1f2;--dk:#1c1733;--dkt:#fff;--ok:#0e7f52;color:var(--ink);font:500 15.5px/24px "Pretendard Variable",Pretendard,system-ui,sans-serif;word-break:keep-all;padding:78px 24px 90px}
.jwk *{box-sizing:border-box}.jwk [hidden]{display:none!important}.jwk button,.jwk input{font:inherit;color:inherit}.jwk button{cursor:pointer;-webkit-tap-highlight-color:transparent}:where(.jwk) :where(h1,h2,h3,p,ul,dl,dd){margin:0;padding:0}:where(.jwk) ul{list-style:none}
.jwk button:focus-visible,.jwk li:focus-visible{outline:2px solid var(--pri);outline-offset:2px}.jwk h1:focus{outline:0}
.jwk .g{font-style:normal;font-size:.8em;font-weight:500;color:var(--sub);margin-left:1px}
.jwk h1.jwk-h{font:700 56px/64px 'Gowun Batang',serif;letter-spacing:-.04em;text-align:center;margin:18px 0 24px;white-space:nowrap}.jwk.it h1.jwk-h{display:none}
.jwk h2{font:700 27px/36px 'Gowun Batang',serif;letter-spacing:-.04em;white-space:nowrap}
.jwk-ic{width:var(--z);height:var(--z);border-radius:calc(var(--z)*.17);background:var(--line);flex:none;display:block;overflow:hidden}.jwk-ic img{width:100%;height:100%;display:block;object-fit:cover}.jwk-ic.v{background:none}.jwk-ic.v .ic{display:grid;place-items:center;width:100%;height:100%;position:relative;z-index:auto;color:var(--fa);background:var(--soft);border-radius:inherit;overflow:hidden}.jwk-ic.v .ic svg{width:56%;height:56%}.jwk-ic.v .ic img{position:absolute;inset:0}.jwk-ic.v .ic.pg{background:none}.jwk-ic.v .ic.pg svg{width:100%;height:100%}.jwk-ic.v .ic.jb img{object-fit:contain;padding:8%}.jwk-ic.v .ic.jb{background:#2b2647}
.jwk-ld{display:inline-block;width:64px;height:.8em;border-radius:6px;background:linear-gradient(90deg,var(--line),var(--rail),var(--line)) 0 0/200% 100%;animation:jwkLd 1.1s linear infinite;vertical-align:middle}@keyframes jwkLd{to{background-position:-200% 0}}
/* 검색칸 */
.jwk-q{position:relative;display:flex;align-items:center;gap:16px;width:min(1040px,100%);height:74px;margin:0 auto;padding:0 22px 0 26px;border:2px solid var(--pri);border-radius:18px;background:var(--card);transition:width .3s cubic-bezier(.2,.8,.2,1),height .3s cubic-bezier(.2,.8,.2,1)}
.jwk-q>svg{width:24px;height:24px;flex:none}.jwk-q input{flex:1;min-width:0;border:0;outline:0;background:none;height:100%;padding:0;font-size:23px;font-weight:600}.jwk-q input::placeholder{color:var(--fa);font-weight:500}.jwk.op .jwk-q{border-radius:18px 18px 0 0}
.jwk-q .x{border:0;background:none;width:36px;height:36px;border-radius:50%;padding:0;position:relative;flex:none;color:var(--sub)}.jwk-q .x::before,.jwk-q .x::after{content:'';position:absolute;left:10px;right:10px;top:17px;height:2px;border-radius:2px;background:currentColor;transform:rotate(45deg)}.jwk-q .x::after{transform:rotate(-45deg)}
.jwk.it .jwk-q{width:min(520px,100%);height:46px;margin-bottom:34px;padding:0 8px 0 18px;gap:12px;border:1.5px solid var(--line);border-radius:14px}.jwk.it .jwk-q:focus-within{border-color:var(--pri)}.jwk.it .jwk-q>svg{width:19px;height:19px}.jwk.it .jwk-q input{font-size:16px}
/* 찾은 것 */
.jwk-pn{width:min(1040px,100%);margin:0 auto;background:var(--card);border:2px solid var(--pri);border-top:0;border-radius:0 0 18px 18px;display:grid;grid-template-columns:186px minmax(0,1fr);overflow:hidden}
.jwk-kd{background:var(--rail);border-right:1px solid var(--line);padding:16px 12px}.jwk-kd button{display:flex;justify-content:space-between;align-items:center;width:100%;height:42px;line-height:42px;padding:1px 14px 0;border:0;background:none;border-radius:10px;font-size:15.5px;font-weight:600;white-space:nowrap;transition:background .15s}.jwk-kd button:not(.on):not(.z):hover{background:var(--soft)}.jwk-kd .on{background:var(--dk);color:var(--dkt)}.jwk-kd .z{color:var(--fa);cursor:default;opacity:.8}.jwk-kd small{font-size:14px;font-weight:600;opacity:.75}
.jwk-pn .rs{min-width:0;min-height:430px}
.jwk-be{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 20px;align-items:center;padding:26px 28px 24px;border-bottom:1px solid var(--line)}.jwk-be .jwk-ic{grid-row:1/3}.jwk-be h2{font-size:32px;line-height:42px;overflow:hidden;text-overflow:ellipsis;align-self:end}.jwk-be .f{display:flex;gap:26px;white-space:nowrap;align-self:start;min-width:0;overflow:hidden}.jwk-be .f span:first-child:not(.jwk-ld){color:var(--sub);margin-right:7px}.jwk-be .bb{grid-column:3;grid-row:1/3;display:flex;gap:8px}
.jwk-hs{padding:10px 16px 16px}.jwk-hs li+li{border-top:1px solid var(--line)}.jwk-hs button{display:flex;align-items:center;gap:14px;width:100%;height:58px;padding:0 12px;border:0;background:none;border-radius:10px;white-space:nowrap;text-align:left;transition:background .12s}.jwk-hs button:hover,.jwk-hs button.on{background:var(--soft)}.jwk-hs b{font-weight:650;font-size:16.5px;overflow:hidden;text-overflow:ellipsis;min-width:0}.jwk-hs .s{margin-left:auto;font-size:14.5px;color:var(--sub);flex:none;max-width:46%;overflow:hidden;text-overflow:ellipsis}.jwk mark{background:none;color:var(--pt)}
.jwk-no{grid-column:1/-1;padding:54px 20px;text-align:center;display:grid;gap:16px;justify-items:center}.jwk-no b{font-size:18px;font-weight:700}.jwk-no>div{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
/* 찾기 전 */
.jwk-go{width:min(1040px,100%);margin:0 auto}.jwk-go section{margin-top:38px}.jwk-go h2{font-size:22px;line-height:30px;margin-bottom:10px}.jwk-go .rc{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0 26px}.jwk-go .rc button{display:flex;align-items:center;gap:12px;width:100%;height:62px;padding:0;border:0;border-top:1px solid var(--ln2);background:none;white-space:nowrap;text-align:left}.jwk-go .rc b{font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis}.jwk-go .rc button:hover b,.jwk-gr button:hover b{color:var(--pt)}
.jwk-go .kg{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:12px}.jwk-go .kg button{width:100%;padding:16px 0 12px;border:0;border-radius:16px;background:var(--card);display:grid;justify-items:center;gap:8px;font-weight:650;font-size:15px;white-space:nowrap;transition:transform .2s}.jwk-go .kg button:hover{transform:translateY(-3px)}.jwk-go .kg .ar{width:52px;height:52px;display:block}.jwk-go .kg .ar svg{width:100%;height:100%;display:block}
/* 단추 */
.jwk .jwk-bt{height:46px;line-height:46px;padding:1px 22px 0;border:0;border-radius:12px;background:var(--soft);color:var(--sft);font-size:15.5px;font-weight:700;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;gap:7px;transition:filter .15s,transform .12s}.jwk .jwk-bt:hover{filter:brightness(.96)}.jwk .jwk-bt:active{transform:scale(.985)}.jwk .jwk-bt.p.p{background:var(--pri);color:#fff}.jwk .jwk-bt.k{background:var(--dk);color:var(--dkt)}.jwk .jwk-bt.o{background:var(--card);color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--ln2)}.jwk .jwk-bt.s{height:38px;line-height:38px;padding:.7px 15px 0;font-size:14.5px;border-radius:11px}.jwk .jwk-bt small{font-size:13.5px;color:var(--sub);font-weight:600}.jwk .jwk-bt svg{width:17px;height:17px;flex:none;margin-top:-1px}.jwk .jwk-bt.al.on{background:var(--pri);color:#fff}
.jwk .jwk-a{border:0;background:linear-gradient(#bfb1f2,#bfb1f2) 0 100%/100% 1.5px no-repeat;padding:0 0 1px;font-weight:inherit;white-space:nowrap;text-align:left}.jwk .jwk-a:hover{color:var(--pt)}.jwk .jwk-a.m{background:none;color:var(--pt);font-weight:650}.jwk-al{display:flex;justify-content:center;margin-top:18px}.jwk-pn .jwk-al{margin:0 0 20px}
/* 아이템 한 장 */
.jwk-it{width:min(1200px,100%);margin:0 auto}.jwk-wt{padding:60px;text-align:center}
.jwk-hd{display:flex;align-items:center;gap:0 20px;flex-wrap:wrap;margin-bottom:22px}.jwk-hd .jwk-ic{transform-origin:0 0;position:relative;z-index:3}.jwk-hd .tt{flex:1;min-width:0}.jwk .jwk-hd h1{font:700 46px/56px 'Gowun Batang',serif;letter-spacing:-.04em;white-space:nowrap;overflow-x:auto;overflow-y:hidden;scrollbar-width:none}.jwk-hd h1::-webkit-scrollbar{display:none}.jwk-hd .tt p{color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jwk-hd .nd{display:flex;align-items:center;gap:14px;font-weight:650;white-space:nowrap}.jwk-hd .ds{flex:0 0 100%;margin-top:14px;color:var(--sub);max-width:900px}.jwk-hd .jwk-no{width:100%}
.jwk-st{display:inline-flex;align-items:center;height:46px;border:1.5px solid var(--ln2);border-radius:12px;background:var(--card)}.jwk-st button{border:0;background:none;width:42px;height:43px;line-height:41px;padding:0;font-size:21px;font-weight:500}.jwk-st button{position:relative}.jwk-st button::before,.jwk-st [data-q="1"]::after{content:'';position:absolute;left:50%;top:50%;width:14px;height:2px;margin:-1px 0 0 -7px;border-radius:1px;background:currentColor}.jwk-st [data-q="1"]::after{transform:rotate(90deg)}.jwk-st input{width:46px;height:43px;line-height:43px;border:0;outline:0;background:none;text-align:center;padding:0;font-weight:780;font-size:17px;font-variant-numeric:tabular-nums}.jwk-st:focus-within{border-color:var(--pri)}
.jwk-mx{background:var(--card);border-radius:20px;display:grid;grid-template-columns:80px repeat(var(--c),minmax(0,1fr));grid-template-rows:repeat(6,auto);padding-left:24px;overflow:hidden}.jwk-mx .c{display:grid;grid-row:1/7;grid-template-rows:subgrid;padding:24px 22px 26px;border-left:1px solid var(--line);min-width:0}.jwk-mx.f{grid-template-rows:repeat(5,auto)}.jwk-mx.f .c{grid-row:1/6}.jwk-mx .c>*{white-space:nowrap;min-width:0}.jwk-mx .c.on{background:var(--soft);border-color:transparent}.jwk-mx .c.on+.c{border-color:transparent}.jwk-mx .c.lb{border:0;padding-left:0;padding-right:8px;color:var(--sub);font-weight:600}
.jwk-mx h3{font-size:18px;font-weight:750;display:flex;align-items:center;gap:8px;line-height:28px;height:44px;padding-bottom:16px}.jwk-mx .big,.jwk-one .big{font-size:36px;font-weight:780;letter-spacing:-.03em;line-height:52px;height:56px;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}.jwk .big .g{font-size:17px;letter-spacing:0}.jwk .big .tx{font-size:23px;display:inline-flex;align-items:center;gap:8px;height:52px;letter-spacing:-.02em;font-weight:750}.jwk-mx .lb .big{font-size:14px;letter-spacing:0;font-weight:600;padding-top:4px}
.jwk-mx .r{line-height:24px;padding:13px 0;border-top:1px solid var(--line);overflow:hidden;text-overflow:ellipsis}.jwk-mx .lb .r{font-size:14px}.jwk-mx .on .r{border-color:var(--sfl)}.jwk-mx .b{padding-top:14px}.jwk-mx .jwk-bt{width:100%;padding-left:0;padding-right:0}
.jwk .jwk-tg{display:inline-flex;align-items:center;justify-content:center;height:24px;line-height:24px;padding:.75px 9px 0;border-radius:7px;background:var(--pri);color:#fff;font-size:13px;font-weight:700;white-space:nowrap;flex:none}
.jwk-one{background:var(--card);border-radius:20px;padding:26px 30px;display:flex;align-items:center;gap:20px 56px;white-space:nowrap}.jwk-one h3{font-size:18px;font-weight:750;line-height:28px}.jwk-one .big{font-size:40px;overflow:visible}.jwk-one.e{flex-wrap:wrap}.jwk-one.e p{display:flex;flex-wrap:wrap;gap:4px 18px;white-space:normal;flex:1;min-width:300px}.jwk-one dl{flex:1;min-width:0;display:flex;gap:44px}.jwk-one dl>div{min-width:0}.jwk-one dl>div:last-child{flex:0 1 auto}.jwk-one dt{font-size:14px;color:var(--sub);line-height:22px}.jwk-one dd{font-size:16.5px;font-weight:650;overflow:hidden;text-overflow:ellipsis}
.jwk-c{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 44px}.jwk-c section{margin-top:44px;min-width:0}.jwk-c.one{display:block}.jwk-c.sg section{max-width:820px}.jwk .hh{display:flex;align-items:center;gap:10px 14px;margin-bottom:14px;min-height:40px}.jwk .hh>small{margin-left:auto;color:var(--sub);font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jwk .hh .jwk-bt{margin-left:auto}.jwk .hh.jwk-hj{flex-wrap:wrap}
.jwk-sg{display:flex;margin-left:auto;max-width:100%;background:var(--sgb);border-radius:12px;padding:3px;overflow-x:auto;scrollbar-width:none}.jwk-sg::-webkit-scrollbar{display:none}.jwk-sg button{border:0;background:none;height:34px;line-height:33px;padding:0 13px;border-radius:9px;font-size:14px;font-weight:650;white-space:nowrap;color:var(--sub);flex:none}.jwk-sg .on{background:var(--card);color:var(--ink)}
.jwk section>.nd{color:var(--sub);font-size:14.5px;margin:-6px 0 12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jwk section>.nd.ic{display:flex;align-items:center;gap:6px;color:var(--ink);font-weight:650}.jwk-rc li{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:0 14px;align-items:center;padding:15px 0;border-top:1px solid var(--ln2);white-space:nowrap}.jwk-rc li b{font-size:17px;font-weight:650;overflow:hidden;text-overflow:ellipsis}.jwk-rc .jwk-ic{grid-row:1/3}.jwk-rc .s{font-size:14.5px;color:var(--sub);grid-column:2;overflow:hidden;text-overflow:ellipsis}.jwk-rc .v{grid-column:3;grid-row:1;font-weight:700;font-size:16.5px;text-align:right}.jwk-rc .s.w{grid-column:3;grid-row:2;text-align:right;font-size:13.5px}.jwk-rc .tt{display:flex;justify-content:space-between;border-top:2px solid var(--ink);padding-top:14px;font-weight:700}
.jwk-mp{position:relative;aspect-ratio:1/.78;border-radius:14px;overflow:hidden;background:#cdbf8f;isolation:isolate}.jwk-mp img{position:absolute;max-width:none;display:block}.jwk-mp i{position:absolute;width:0;height:0;scale:calc(1/var(--z));font-style:normal}.jwk-mp i::before{content:'';position:absolute;box-sizing:border-box}.jwk-mp .pn::before{width:12px;height:12px;left:-6px;top:-6px;border-radius:50%;background:#6d4fe0;box-shadow:0 0 0 2.5px #fff,0 1px 5px #0006}.jwk-mp .pn.on{z-index:3}.jwk-mp .pn.on::before{width:16px;height:16px;left:-8px;top:-8px;box-shadow:0 0 0 4px #fff,0 2px 8px #0007}.jwk-mp .ae::before{width:13px;height:13px;left:-6.5px;top:-6.5px;background:#2f8fe0;border-radius:2px;transform:rotate(45deg);box-shadow:0 0 0 2.5px #fff,0 1px 5px #0006}
.jwk-mp em{position:absolute;left:16px;top:-14px;height:28px;line-height:28px;padding:.5px 10px 0;border-radius:8px;font:650 13px/28px "Pretendard Variable",Pretendard,system-ui,sans-serif;white-space:nowrap;background:#fff;color:#1c1733;box-shadow:0 1px 5px #0003}.jwk-mp .l em{left:auto;right:16px}.jwk-mp .pn em{background:#1c1733;color:#fff}.jwk-mp .pn:not(.on) em,.jwk-mp .ae.q em{display:none}.jwk-mp .ae.go{z-index:2}.jwk-mp .ae.go::before{width:16px;height:16px;left:-8px;top:-8px}.jwk-mp .ae.go em{background:#2069b8;color:#fff}.jwk-mp svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.jwk-mp path{fill:none;vector-effect:non-scaling-stroke;stroke-linecap:round}.jwk-mp .a{stroke:#fff;stroke-width:calc(6px/var(--z));opacity:.85}.jwk-mp .b{stroke:#2a2346;stroke-width:calc(2.6px/var(--z));stroke-dasharray:calc(1px/var(--z)) calc(7px/var(--z))}
.jwk-rt{display:flex;flex-wrap:wrap;align-items:center;gap:2px 8px;margin:0 0 12px;line-height:26px;font-size:16px;white-space:nowrap}.jwk-rt .q.q{display:inline-flex;align-items:center;gap:8px;min-width:0;max-width:100%;color:inherit;font-size:inherit}.jwk-rt b{font-weight:700;overflow:hidden;text-overflow:ellipsis;min-width:0}.jwk-rt span{color:var(--sub);font-size:14.5px}.jwk-rt svg{width:22px;height:11px;flex:none;margin:0 4px;fill:none;stroke:var(--fa);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.jwk-rt i{flex:none;width:11px;height:11px;margin:0 2px 0 3px}.jwk-rt .d{background:#2f8fe0;border-radius:2px;transform:rotate(45deg)}.jwk-rt .p{border-radius:50%;background:#6d4fe0}
.jwk-sp{margin-top:8px}.jwk-sp li+li{border-top:1px solid var(--ln2)}.jwk-sp button{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 14px;width:100%;padding:10px 12px;border:0;border-radius:10px;background:none;text-align:left;white-space:nowrap;transition:background .15s}.jwk-sp button:hover{background:#ffffff70}.jwk-sp .on.on{background:var(--soft)}.jwk-sp b{font-size:16px;font-weight:650;overflow:hidden;text-overflow:ellipsis}.jwk-sp small{font-size:14px;color:var(--sub);overflow:hidden;text-overflow:ellipsis;line-height:21px}.jwk-sp small i{font-style:normal;margin-left:4px}.jwk-sp .r{text-align:right}.jwk-sp span.r{display:inline-flex;align-items:center;justify-content:flex-end;gap:6px;font-weight:650;font-size:15px}
.jwk-svw{container-type:inline-size}.jwk-sv{border-top:2px solid var(--ink)}.jwk-sv:not(.er)>div{display:grid;grid-template-columns:64px minmax(0,1fr) auto;align-items:center;gap:0 10px;min-height:50px;border-bottom:1px solid var(--line);white-space:nowrap}.jwk-sv:not(.er) b{grid-column:3;grid-row:1}.jwk-sv:not(.er) small{grid-column:2;grid-row:1}
@container (min-width:900px){.jwk-sv.jwk-sv{display:grid;grid-template-columns:repeat(5,minmax(0,1fr))}.jwk-sv.jwk-sv>div{display:block;border:0;padding-top:14px}}
.jwk-sv span{display:block;font-size:14px;color:var(--sub)}.jwk-sv b{font-size:21px;font-weight:750;line-height:30px;font-variant-numeric:tabular-nums}.jwk-sv .g{font-size:15px}.jwk-sv .z{font-style:normal;font-size:16px;color:var(--fa);font-weight:600}.jwk-sv .on b{color:var(--pt)}.jwk-sv small{display:block;font-size:13px;line-height:19px;color:var(--sub)}.jwk-sv.er{display:flex;align-items:center;justify-content:space-between;padding-top:12px}.jwk-sv.er b{font-size:16px}
.jwk-et li{display:flex;gap:16px;padding:12px 0;border-top:1px solid var(--ln2)}.jwk-et .s{width:62px;flex:none;font-size:14.5px;color:var(--sub);white-space:nowrap}.jwk-et .l{display:flex;flex-wrap:wrap;gap:4px 16px;min-width:0;flex:1}.jwk .u{white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}.jwk .u .jwk-a,.jwk-et .l>.jwk-a{max-width:100%;overflow:hidden;text-overflow:ellipsis}.jwk-et .v{font-weight:650;white-space:nowrap}
.jwk-ck{margin-bottom:26px}.jwk-ck p{display:flex;gap:6px;white-space:nowrap;margin-bottom:8px;font-variant-numeric:tabular-nums}.jwk-ck p b{font-weight:700;margin-right:4px}.jwk-ck .op{color:var(--ok)}.jwk-ck .bar{position:relative;height:12px;border-radius:6px;background:var(--sgb);overflow:hidden}.jwk-ck .bar i{position:absolute;top:0;bottom:0;background:var(--pri);border-radius:6px}.jwk-ck .bar u{position:absolute;top:0;bottom:0;width:2px;background:var(--ink)}.jwk-ck .tk{position:relative;height:20px;font-size:13px;color:var(--sub);line-height:20px}.jwk-ck .tk span{position:absolute;transform:translateX(-50%);white-space:nowrap}.jwk-ck .tk span:first-child{transform:none}.jwk-ck .tk span:last-child{transform:translateX(-100%)}
.jwk-u section{margin-top:44px}.jwk-ch{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px}.jwk-ch button{height:36px;line-height:36px;padding:.5px 14px 0;border:0;border-radius:18px;background:var(--card);font-size:14.5px;font-weight:650;white-space:nowrap;flex:none;transition:background .15s}.jwk-ch .on{background:var(--dk);color:var(--dkt)}.jwk-ch small{opacity:.65;margin-left:5px;font-size:13.5px}
.jwk-gr{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:0 26px}.jwk-gr:not(:has(li:nth-child(4))){grid-template-columns:repeat(3,minmax(0,1fr))}.jwk-gr button{display:flex;align-items:center;gap:11px;width:100%;height:64px;padding:0;border:0;border-top:1px solid var(--ln2);background:none;font-size:15px;white-space:nowrap;text-align:left}.jwk-gr b{font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis}.jwk-gr small{margin-left:auto;color:var(--sub);font-size:13.5px;flex:none}
.jwk-to{position:fixed;left:50%;bottom:40px;transform:translate(-50%,16px);z-index:99;max-width:calc(100vw - 32px);padding:11px 18px 10px;border-radius:13px;background:#1c1733;color:#fff;font-size:14px;opacity:0;pointer-events:none;transition:opacity .2s,transform .28s;display:flex;gap:12px;white-space:nowrap}.jwk-to.on{opacity:1;transform:translate(-50%,0)}.jwk-to b{font-weight:700}.jwk-to span{opacity:.8}
@media(max-width:1020px){.jwk-gr{grid-template-columns:repeat(4,minmax(0,1fr))}.jwk-c{gap:0 28px}.jwk-mx{padding-left:16px;grid-template-columns:66px repeat(var(--c),minmax(0,1fr))}.jwk-mx .c{padding-left:14px;padding-right:14px}.jwk-mx .big{font-size:28px}.jwk .jwk-mx .big .tx{font-size:18px}.jwk-go .kg{grid-template-columns:repeat(5,minmax(0,1fr))}.jwk-one{flex-wrap:wrap}}
@media(max-width:760px){.jwk-mp{aspect-ratio:1/.95}.jwk{padding:74px 16px 60px}.jwk h1.jwk-h{font-size:40px;line-height:48px;margin:4px 0 16px}.jwk h2{font-size:24px;line-height:32px}.jwk-q{height:58px;padding:0 12px 0 18px;gap:12px}.jwk-q input{font-size:18px}.jwk-q>svg{width:21px;height:21px}.jwk.it .jwk-q{width:100%;margin-bottom:18px}
.jwk-pn{display:block}.jwk-kd{display:flex;gap:6px;border:0;border-bottom:1px solid var(--line);padding:10px 12px;overflow-x:auto;scrollbar-width:none}.jwk-kd::-webkit-scrollbar{display:none}.jwk-kd button{width:auto;height:34px;line-height:34px;font-size:14px;gap:6px;padding:0 12px;flex:none}.jwk-kd .z{display:none}.jwk-pn .rs{min-height:0}.jwk-be{grid-template-columns:auto minmax(0,1fr);padding:18px 16px;gap:2px 14px}.jwk-be .jwk-ic{grid-row:auto}.jwk-be h2{font-size:25px;line-height:34px;align-self:center}.jwk-be .f{grid-column:1/-1;justify-content:space-between;gap:12px;margin-top:12px;font-size:15px;font-weight:650}.jwk-be .f>div{min-width:0;overflow:hidden;text-overflow:ellipsis}.jwk-be .f span:first-child:not(.jwk-ld){display:block;font-size:13px;line-height:20px;font-weight:500}.jwk-be .bb{grid-column:1/-1;grid-row:auto;margin-top:14px}.jwk-be .bb .jwk-bt{flex:1;padding:1.5px 8px 0}.jwk-hs{padding:4px 8px 8px}.jwk-hs button{gap:11px;padding:0 8px}.jwk-hs .jwk-ic{--z:34px!important}.jwk-hs b{font-size:15.5px}.jwk-hs .s{font-size:13.5px}
.jwk-go section{margin-top:28px}.jwk-go .rc{grid-template-columns:repeat(2,minmax(0,1fr));gap:0 16px}.jwk-go .rc button{height:56px;font-size:14.5px;gap:10px}.jwk-go .rc .jwk-ic{--z:34px!important}.jwk-go .kg{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.jwk-hd{gap:14px;margin-bottom:14px}.jwk .jwk-hd h1{font-size:33px;line-height:42px}.jwk-hd .nd{flex:0 0 100%;justify-content:space-between}.jwk-hd .ds{margin-top:0;font-size:14.5px;line-height:22px}
.jwk-ws{background:var(--card);border-radius:16px;overflow:hidden}.jwk-ws li{display:grid;grid-template-columns:minmax(0,auto) minmax(0,auto);justify-content:space-between;gap:2px 10px;padding:15px 16px;border-top:1px solid var(--line);white-space:nowrap;align-items:center}.jwk-ws li:first-child{border:0}.jwk-ws .on{background:var(--soft)}.jwk-ws h3{font-size:16.5px;font-weight:750;display:flex;gap:8px;align-items:center}.jwk-ws .v{font-size:21px;font-weight:780;justify-self:end;font-variant-numeric:tabular-nums}.jwk-ws .v .tx{display:inline-flex;gap:7px;align-items:center;font-size:18px}.jwk-ws .v .jwk-ic{--z:24px!important}.jwk-ws .s{font-size:14px;color:var(--sub);overflow:hidden;text-overflow:ellipsis;min-width:0}.jwk-ws .s:nth-child(4){text-align:right;justify-self:end;max-width:100%}.jwk-ws .jwk-bt{grid-column:1/-1;margin-top:10px}
.jwk-one{display:block;padding:18px 16px}.jwk-one .big{font-size:32px}.jwk .jwk-one .big .tx{max-width:100%;overflow:hidden;text-overflow:ellipsis;font-size:21px}.jwk-one dl{display:grid;gap:8px;margin:8px 0 14px}.jwk-one dl>div{display:flex;gap:14px}.jwk-one dt{width:52px;flex:none;line-height:24px}.jwk-one dd{font-size:15.5px;min-width:0}.jwk-one .jwk-bt{width:100%}.jwk-one.e p{margin-top:10px}
.jwk-c section,.jwk-u section{margin-top:32px}.jwk .hh.jwk-hj .jwk-sg{margin:0;width:100%}.jwk-sg button{flex:1 0 auto;padding:0 10px}.jwk-sv b{font-size:18px}.jwk-sv .g{font-size:13.5px}.jwk-sp button{padding:10px 8px}
.jwk-ch{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0 -16px 14px 0;padding-right:16px}.jwk-ch::-webkit-scrollbar{display:none}.jwk-gr.jwk-gr{grid-template-columns:repeat(2,minmax(0,1fr));gap:0 16px}.jwk-gr button{font-size:14px;gap:9px;height:56px}.jwk-gr .jwk-ic{--z:34px!important}.jwk-u [data-s="use"] .jwk-gr small{display:none}}
@media(min-width:861px) and (min-resolution:1.2dppx) and (max-resolution:1.3dppx){.jwk .jwk-tg{padding-top:1px}.jwk-kd button{padding-top:1.5px}.jwk-sg button{line-height:34px}.jwk .jwk-bt.s{padding-top:1.1px}.jwk .jwk-be .jwk-bt{padding-top:.7px}}
@media(prefers-color-scheme:dark){.jwk-host.jwk-host{background:#15131f}.jwk{--ink:#eceaf3;--sub:#a9a5ba;--fa:#8f8aa3;--line:#34313f;--ln2:#3a3648;--pri:#7a5cf0;--pt:#b9adff;--soft:#2e2950;--sfl:#4a4378;--sft:#cfc6ff;--card:#1f1d28;--rail:#1b1924;--sgb:#2a2734;--dk:#eceaf3;--dkt:#15131f;--ok:#7fdcab}.jwk-sp button:hover{background:#ffffff0d}.jwk .jwk-a{background-image:linear-gradient(#5d5196,#5d5196)}.jwk .jwk-bt:hover{filter:brightness(1.1)}}
@media(prefers-reduced-motion:reduce){.jwk *,.jwk-q{animation:none!important;transition:none!important}}`; document.head.appendChild(s);
  }
  window.JamWiki = { mount, unmount, focus, home };
})();
