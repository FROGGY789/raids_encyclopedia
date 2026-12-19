/* mapzoom.js — 모든 2D 지도 확대 · 축소 · 이동 (한 번만 받음, 이벤트 위임)
 *
 * 쓰는 법 (지도마다):
 *   <div class="map" data-pz="열쇠(없어도 됨)">           ← 틀 (position:relative · overflow:hidden)
 *     <div data-pz-layer> 그림 · svg · % 자리 표시 </div>  ← 움직이는 판 (틀 안 첫 번째)
 *     … 이름표 · 안내 글 (판 밖 = 고정)
 *   </div>
 *  - 휠: 커서 쪽으로 확대 · 축소 (지도 위에서만 · 1배에서 더 줄이면 페이지가 내려감)
 *  - 끌기: 이동 · 두 손가락: 집어서 확대 · 확대된 상태에서 한 손가락: 이동
 *  - 두 번 누르기: 확대돼 있으면 처음으로, 아니면 그 자리 2.5배 · 확대되면 작은 「전체」 버튼
 *  - 판은 크기(left/top/width/height %)로 키움 → % 로 놓은 HTML 표시는 크기 그대로 · 자리만 따라감
 *  - svg 안 표시는 틀의 --pz(=--z) 로 되돌려 줄이기: <g transform="translate(x y)"><g class="pzk">…</g></g>
 *  - data-pz 에 열쇠를 주면 다시 그려도(같은 열쇠) 확대 상태가 남음
 *  - 바뀔 때마다 틀에 'jampz' 이벤트 (detail: {k, ox, oy})
 * window.JamPZ: get(틀) · set(틀, k, ox, oy) · reset(틀) · focus(틀, x%, y%) · restore(범위)
 */
(function () {
  'use strict';
  if (window.JamPZ) return;
  const MIN = 1, MAX = 6, SAVE = new Map();
  const css = document.createElement('style');
  css.textContent = `[data-pz]{touch-action:pan-x pan-y;-webkit-user-select:none;user-select:none}
[data-pz].pz-on{touch-action:none;cursor:grab}[data-pz].pz-drag{cursor:grabbing}
[data-pz]>[data-pz-layer]{position:absolute;left:0;top:0;right:auto;bottom:auto;width:100%;height:100%;transform:none!important}
[data-pz].pz-anim>[data-pz-layer]{transition:left .28s cubic-bezier(.3,.9,.3,1),top .28s cubic-bezier(.3,.9,.3,1),width .28s cubic-bezier(.3,.9,.3,1),height .28s cubic-bezier(.3,.9,.3,1)}
[data-pz] [data-pz-layer] img{-webkit-user-drag:none;user-drag:none}
[data-pz] .pzk{transform:scale(calc(1 / var(--pz,1)))}
.pz-rs{all:unset;position:absolute;right:8px;top:8px;z-index:6;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:24px;padding:1.5px 9px 0;line-height:1;border-radius:999px;background:#ffffffe6;color:#2a2734;border:1px solid #fff;box-shadow:0 2px 8px #0003;font:700 11.5px/1 "Pretendard Variable",Pretendard,system-ui,sans-serif;white-space:nowrap;word-break:keep-all;cursor:pointer;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.pz-ct{position:absolute;right:8px;bottom:8px;z-index:6;display:flex;gap:4px}
.pz-ct button{all:unset;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:26px;padding:1.5px 10px 0;line-height:1;border-radius:999px;background:#ffffffe6;color:#2a2734;border:1px solid #d9d4e6;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap;box-shadow:0 2px 6px rgba(20,16,40,.12)}
.pz-ct button:hover{background:#fff}.pz-ct button:disabled{opacity:.45;cursor:default}.pz-ct button:focus-visible{outline:2px solid #6d4fe0;outline-offset:2px}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .pz-ct button{background:#1f1d28e6;color:#eceaf3;border-color:#3a3650}}
:root[data-theme="dark"] .pz-ct button{background:#1f1d28e6;color:#eceaf3;border-color:#3a3650}
.pz-rs:focus-visible{outline:2px solid #6d4fe0;outline-offset:2px}.pz-rs[hidden]{display:none}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .pz-rs{background:#1f1d28e6;color:#eceaf3;border-color:#3a3650}}
:root[data-theme="dark"] .pz-rs{background:#1f1d28e6;color:#eceaf3;border-color:#3a3650}`;
  document.head.appendChild(css);

  const layerOf = f => { for (const c of f.children) if (c.hasAttribute('data-pz-layer')) return c; return null; };
  const st = f => f._pz || (f._pz = { k: 1, ox: 0, oy: 0 });
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  function apply(f, k, ox, oy, anim) {
    const L = layerOf(f); if (!L) return;
    k = clamp(k, MIN, MAX); if (k < 1.01) k = 1;
    ox = clamp(ox, 0, k - 1); oy = clamp(oy, 0, k - 1);
    const s = st(f); s.k = k; s.ox = ox; s.oy = oy;
    if (anim) { f.classList.add('pz-anim'); clearTimeout(f._pzA); f._pzA = setTimeout(() => f.classList.remove('pz-anim'), 300); }
    L.style.left = (-ox * 100) + '%'; L.style.top = (-oy * 100) + '%'; L.style.width = L.style.height = (k * 100) + '%';
    f.style.setProperty('--pz', k); f.style.setProperty('--z', k);
    f.classList.toggle('pz-on', k > 1);
    let b = f.querySelector(':scope>.pz-rs');
    if (k > 1 && !b) { b = document.createElement('button'); b.type = 'button'; b.className = 'pz-rs'; b.textContent = '전체'; b.setAttribute('aria-label', '지도 처음 크기로'); f.appendChild(b); }
    if (b) b.hidden = k <= 1;
    const ct = f.querySelector(':scope>.pz-ct'); if (ct) { ct.children[0].disabled = k >= MAX; ct.children[1].disabled = k <= 1; }
    const key = f.getAttribute('data-pz'); if (key) { if (k > 1) SAVE.set(key, { k, ox, oy }); else SAVE.delete(key); }
    f.dispatchEvent(new CustomEvent('jampz', { bubbles: true, detail: { k, ox, oy } }));
  }
  // 틀 안 점 (cx, cy: 틀 너비 대비 0–1) 을 고정하고 배율을 k2 로
  function zoomAt(f, k2, cx, cy, anim) {
    const s = st(f); k2 = clamp(k2, MIN, MAX);
    const u = (cx + s.ox) / s.k, v = (cy + s.oy) / s.k;
    apply(f, k2, u * k2 - cx, v * k2 - cy, anim);
  }
  const rel = (f, x, y) => { const r = f.getBoundingClientRect(); return [(x - r.left) / (r.width || 1), (y - r.top) / (r.height || 1), r]; };
  const frameOf = t => { const f = t && t.closest ? t.closest('[data-pz]') : null; return f && layerOf(f) ? f : null; };
  const live = t => t.closest('button,a,input,select,textarea,label,[role="button"]');

  /* 휠 */
  document.addEventListener('wheel', e => {
    const f = frameOf(e.target); if (!f) return;
    const s = st(f), d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
    if (!d) return;
    if (d > 0 && s.k <= 1) return; // 더 줄일 게 없으면 페이지가 내려가게
    e.preventDefault();
    const [cx, cy] = rel(f, e.clientX, e.clientY);
    smoothZoom(f, Math.exp(-clamp(d, -300, 300) * (e.ctrlKey ? 0.01 : 0.0022)), cx, cy);
  }, { passive: false });
  // 휠: 목표 배율만 정하고, 커서 아래 점을 붙잡은 채 매 프레임 부드럽게 따라감
  const RMQ = matchMedia('(prefers-reduced-motion: reduce)');
  function smoothZoom(f, mul, cx, cy) {
    const s = st(f), T = f._pzT, base = T ? T.k : s.k, k2 = clamp(base * mul, MIN, MAX);
    if (RMQ.matches) { zoomAt(f, k2, cx, cy); return; }
    f._pzT = { k: k2 < 1.01 ? 1 : k2, u: (cx + s.ox) / s.k, v: (cy + s.oy) / s.k, cx, cy };
    if (!f._pzR) f._pzR = requestAnimationFrame(() => step(f));
  }
  function step(f) {
    f._pzR = 0; const T = f._pzT; if (!T) return;
    const s = st(f), lk = Math.log(s.k), lt = Math.log(T.k), nk = Math.abs(lt - lk) < 0.004 ? T.k : Math.exp(lk + (lt - lk) * 0.22);
    apply(f, nk, T.u * nk - T.cx, T.v * nk - T.cy);
    if (nk === T.k) { f._pzT = null; return; }
    f._pzR = requestAnimationFrame(() => step(f));
  }
  const stopSmooth = f => { if (f && f._pzT) { f._pzT = null; cancelAnimationFrame(f._pzR); f._pzR = 0; } };

  /* 마우스 · 펜 끌기 */
  let drag = null, eatClick = false;
  document.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || e.button !== 0) return;
    const f = frameOf(e.target); if (!f || e.target.closest('.pz-rs,.pz-ct')) return;
    stopSmooth(f); const s = st(f); drag = { f, x: e.clientX, y: e.clientY, ox: s.ox, oy: s.oy, moved: false, id: e.pointerId };
  });
  window.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const f = drag.f, s = st(f), dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved) { if (Math.hypot(dx, dy) < 4 || s.k <= 1) return; drag.moved = true; f.classList.add('pz-drag'); }
    const r = f.getBoundingClientRect();
    apply(f, s.k, drag.ox - dx / r.width, drag.oy - dy / r.height);
    e.preventDefault();
  }, { passive: false });
  const endDrag = () => { if (!drag) return; if (drag.moved) { eatClick = true; setTimeout(() => { eatClick = false; }, 0); drag.f.classList.remove('pz-drag'); } drag = null; };
  window.addEventListener('pointerup', endDrag); window.addEventListener('pointercancel', endDrag);
  // 끌고 난 뒤 놓을 때 표시가 눌리지 않게
  document.addEventListener('click', e => {
    if (eatClick && frameOf(e.target)) { e.preventDefault(); e.stopPropagation(); eatClick = false; return; }
    const zb = e.target.closest && e.target.closest('.pz-ct button'); if (zb) { e.preventDefault(); e.stopPropagation(); const f = zb.parentNode.parentNode; smoothZoom(f, zb.dataset.z === 'in' ? 1.6 : 1 / 1.6, .5, .5); return; }
    const b = e.target.closest && e.target.closest('.pz-rs'); if (b) { e.preventDefault(); e.stopPropagation(); const f = b.parentNode; stopSmooth(f); apply(f, 1, 0, 0, true); }
  }, true);
  document.addEventListener('dragstart', e => { if (frameOf(e.target)) e.preventDefault(); });

  /* 두 번 누르기 */
  document.addEventListener('dblclick', e => {
    const f = frameOf(e.target); if (!f || live(e.target)) return;
    e.preventDefault();
    stopSmooth(f); const s = st(f);
    if (s.k > 1) apply(f, 1, 0, 0, true); else { const [cx, cy] = rel(f, e.clientX, e.clientY); zoomAt(f, 2.5, cx, cy, true); }
  });

  /* 손가락 */
  let T = null, lastTap = 0;
  const pts = e => [...e.touches].map(t => [t.clientX, t.clientY]);
  document.addEventListener('touchstart', e => {
    const f = frameOf(e.target); if (!f) { T = null; return; }
    stopSmooth(f); const s = st(f), P = pts(e);
    if (P.length >= 2) {
      e.preventDefault();
      const [a, b] = P, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, r = f.getBoundingClientRect();
      T = { f, two: true, d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, k: s.k, u: ((mx - r.left) / r.width + s.ox) / s.k, v: ((my - r.top) / r.height + s.oy) / s.k, moved: true };
    } else if (s.k > 1) {
      T = { f, two: false, x: P[0][0], y: P[0][1], ox: s.ox, oy: s.oy, moved: false };
    } else T = { f, two: false, idle: true, x: P[0][0], y: P[0][1], moved: false };
  }, { passive: false });
  document.addEventListener('touchmove', e => {
    if (!T) return;
    const f = T.f, P = pts(e), r = f.getBoundingClientRect();
    if (T.two && P.length >= 2) {
      e.preventDefault();
      const [a, b] = P, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, k2 = clamp(T.k * Math.hypot(a[0] - b[0], a[1] - b[1]) / T.d, MIN, MAX);
      const cx = (mx - r.left) / r.width, cy = (my - r.top) / r.height;
      apply(f, k2, T.u * k2 - cx, T.v * k2 - cy);
    } else if (!T.two && !T.idle && P.length === 1) {
      e.preventDefault();
      const dx = P[0][0] - T.x, dy = P[0][1] - T.y; if (Math.hypot(dx, dy) > 6) T.moved = true;
      apply(f, st(f).k, T.ox - dx / r.width, T.oy - dy / r.height);
    } else if (T.idle && P.length === 1 && Math.hypot(P[0][0] - T.x, P[0][1] - T.y) > 6) T.moved = true;
  }, { passive: false });
  document.addEventListener('touchend', e => {
    if (!T) return;
    const f = T.f;
    if (e.touches.length === 1 && T.two) { // 한 손가락만 남으면 이어서 이동
      const s = st(f), p = e.touches[0]; T = s.k > 1 ? { f, two: false, x: p.clientX, y: p.clientY, ox: s.ox, oy: s.oy, moved: true } : null; return;
    }
    if (e.touches.length) return;
    if (T.moved) { eatClick = true; setTimeout(() => { eatClick = false; }, 350); }
    else if (!live(e.target)) { // 두 번 톡톡
      const now = Date.now(), c = e.changedTouches[0];
      if (now - lastTap < 300 && c) { e.preventDefault(); lastTap = 0; const s = st(f); if (s.k > 1) apply(f, 1, 0, 0, true); else { const [cx, cy] = rel(f, c.clientX, c.clientY); zoomAt(f, 2.5, cx, cy, true); } }
      else lastTap = now;
    }
    T = null;
  }, { passive: false });
  document.addEventListener('touchcancel', () => { T = null; });

  /* 다시 그려도 (같은 열쇠) 확대 상태 그대로 */
  function restore(scope) {
    if (!SAVE.size || !scope || !scope.querySelectorAll) return;
    const L = scope.matches && scope.matches('[data-pz]') ? [scope] : scope.querySelectorAll('[data-pz]');
    L.forEach(f => { const v = SAVE.get(f.getAttribute('data-pz')), s = f._pz; if (v && (!s || s.k !== v.k || s.ox !== v.ox || s.oy !== v.oy)) apply(f, v.k, v.ox, v.oy); });
  }
  // 모든 지도에 「확대 · 축소」 버튼
  function ctl(scope) {
    if (!scope || !scope.querySelectorAll) return;
    const L = scope.matches && scope.matches('[data-pz]') ? [scope] : scope.querySelectorAll('[data-pz]');
    L.forEach(f => { if (!layerOf(f) || f.querySelector(':scope>.pz-ct')) return; const c = document.createElement('div'); c.className = 'pz-ct'; c.innerHTML = '<button type="button" data-z="in" aria-label="지도 확대">확대</button><button type="button" data-z="out" aria-label="지도 축소">축소</button>'; f.appendChild(c); const k = st(f).k; c.children[0].disabled = k >= MAX; c.children[1].disabled = k <= 1; });
  }
  new MutationObserver(ms => {
    for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && !(n.classList && (n.classList.contains('pz-ct') || n.classList.contains('pz-rs')))) { ctl(n); if (SAVE.size) restore(n); }
  }).observe(document.documentElement, { childList: true, subtree: true });
  ctl(document.body);

  window.JamPZ = {
    get: f => Object.assign({}, st(f)),
    set: (f, k, ox, oy) => apply(f, k, ox, oy),
    reset: f => apply(f, 1, 0, 0, true),
    // 확대돼 있을 때 그 점(지도 % 0–100)이 틀 안에 보이게 옮김
    focus(f, x, y) {
      const s = st(f); if (s.k <= 1) return;
      const u = x / 100 * s.k, v = y / 100 * s.k;
      if (u - s.ox > 0.12 && u - s.ox < 0.88 && v - s.oy > 0.12 && v - s.oy < 0.88) return;
      apply(f, s.k, u - 0.5, v - 0.5, true);
    },
    restore,
  };
})();
