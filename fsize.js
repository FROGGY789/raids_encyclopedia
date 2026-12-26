/* fsize.js — 글자 크기 (보통 · 크게 · 아주 크게). 이 기기(브라우저)에만 저장: localStorage 'jamkeon.fs' = 0 | 1 | 2
 *
 * 화면 전체를 늘리지 않고 「작은 글자」만 키움: 17px(크게) · 19px(아주 크게) 이상은 그대로, 작을수록 조금 더 큼 → 줄 · 칸 모양이 거의 그대로 남음.
 *  - 스타일 규칙의 px 글자 크기를 그 자리에서 바꿔 씀 (원래 값은 기억해 두고 되돌림) · 그림 글자(svg)는 안 건드림
 *  - 태그에 바로 적은 글자 크기(style="font-size:12px")는 아래 inl() 규칙이 맡음
 *  - 나중에 불러온 화면의 스타일도 그려지기 전에 바로 바꿈 (보통이면 지켜보지도 않음 → 원래 사이트와 똑같음)
 *  - 커진 글자 때문에 자리가 모자란 곳은 FIX 에 html[data-fs] 로만 적음 → 보통에는 영향 없음
 * window.JamFS: lv · set(0|1|2) · toggle(단추) · size(px) */
(function () {
  'use strict';
  if (window.JamFS) return;
  const KEY = 'jamkeon.fs', H = document.documentElement, P = [null, [17, .32, 2], [19, .44, 3.25]];
  let lv = 0; try { lv = Math.max(0, Math.min(2, +localStorage.getItem(KEY) || 0)); } catch (e) {}
  const size = (f, l) => { const p = P[l == null ? lv : l]; return !p || f >= p[0] || f < 6 ? f : Math.round((f + Math.min(p[2], (p[0] - f) * p[1])) * 2) / 2; };
  const O = new WeakMap(), SH = new WeakMap(), roots = new Set([document]);
  function one(st) {
    let o = O.get(st);
    if (!o) { if (!lv) return; const f = st.fontSize, h = st.lineHeight; o = { f: /^[\d.]+px$/.test(f) ? parseFloat(f) : 0, c: /^clamp\(.*, *1[0-8](\.\d+)?px\)$/.test(f) ? f : '', h: /^[\d.]+px$/.test(h) ? parseFloat(h) : 0 }; O.set(st, o); }
    if (o.c) { st.setProperty('font-size', lv ? o.c.replace(/([\d.]+)px/g, (m, v) => size(+v) + 'px') : o.c, st.getPropertyPriority('font-size')); return; }
    if (!o.f) return; const n = size(o.f); if (n === (o.n || o.f)) return; o.n = n;
    st.setProperty('font-size', n + 'px', st.getPropertyPriority('font-size'));
    if (o.h && o.h < 40) st.setProperty('line-height', (lv ? Math.max(o.h, Math.ceil(n * 1.36)) : o.h) + 'px', st.getPropertyPriority('line-height')); // 줄 높이는 글자가 닿을 때만 늘림
  }
  const walk = R => { for (const r of R) { const s = r.style; if (s && r.type !== 5 && r.type !== 8 && (!s.fill || s.fill === 'unset' || s.fill === 'inherit') && !/(^|[\s>,+~])(svg|text|tspan)\b/.test(r.selectorText || '')) one(s); if (r.cssRules && r.cssRules.length && r.type !== 7) walk(r.cssRules); } };
  function sheet(s, all) { if (s.ownerNode && s.ownerNode.dataset && s.ownerNode.dataset.fs) return; let R; try { R = s.cssRules; } catch (e) { return; } if (!R || !all && SH.get(s) === R.length) return; SH.set(s, R.length); walk(R); }
  const scan = all => roots.forEach(r => { for (const s of r.styleSheets) sheet(s, all); (r.adoptedStyleSheets || []).forEach(s => sheet(s, all)); });
  // 태그에 바로 적은 크기
  const inl = () => { let h = ''; for (let f = 8; f < P[lv][0]; f += .5) { const n = size(f); if (n !== f) h += `[style*="font-size:${f}px"]:not(svg *),[style*="font-size: ${f}px"]:not(svg *){font-size:${n}px!important}`; } return h; };
  // 작은 창처럼 따로 떨어진 화면(shadow)도 같이
  const AS = Element.prototype.attachShadow; if (AS) Element.prototype.attachShadow = function (o) { const r = AS.call(this, o); roots.add(r); if (lv) { scan(); look(r); } return r; };
  let mo = null; const seen = new WeakSet();
  const look = r => { if (seen.has(r)) return; seen.add(r); mo.observe(r === document ? H : r, { childList: true, subtree: true }); };
  const onLoad = e => { if (e.target && e.target.nodeName === 'LINK') scan(); };
  const FIX = `
/* 위쪽 메뉴 (폰은 자리가 빠듯해서 이름표는 그대로) */
@media(max-width:560px){html[data-fs] .jnav .cn.cn{font-size:13px}}
/* 채집 도우미: 잘리던 설명은 두 줄까지 */
html[data-fs] .jgt .gi .t2.t2,html[data-fs] .jgt .gi .loc .t2.t2{white-space:normal;word-break:keep-all;overflow:visible}
html[data-fs] .jgt .gi .t3.t3{flex-wrap:wrap;overflow:visible}
@media(max-width:560px){html[data-fs] .jgt .gi .ss.ss{font-size:13px;letter-spacing:-.03em}html[data-fs] .jgt .gi .t1.t1{flex-wrap:wrap;row-gap:2px}}
html[data-fs] .jgt .cp.cp{height:auto;min-height:29px;line-height:1.35;padding-block:4px 3px;word-break:keep-all}
/* 알람 창 */
html[data-fs] :is(.jgt,.jbp) .gtm span{white-space:nowrap}
@media(max-width:560px){html[data-fs] :is(.jgt,.jbp) .gtm.gtm{gap:5px;font-size:13.5px}html[data-fs] :is(.jgt,.jbp) .gtm input{padding:0 5px;min-width:0;flex:1 1 0}}
/* 숙제 */
html[data-fs] .jhw .nm.nm small{white-space:normal;word-break:keep-all}html[data-fs] .jhw .xy{white-space:nowrap}
html[data-fs] .jhw .gh.gh small{font-size:13px}
/* 공략 왼쪽 목록 이름 */
html[data-fs] .jk-dm span{word-break:keep-all}
html[data-fs="2"] .jgt .nvzn.nvzn{font-size:14px}
html[data-fs="2"] .jgt .kv.kv{grid-template-columns:104px minmax(0,1fr)}
@media(max-width:560px){html[data-fs] .jgt .ch.ch{font-size:13.5px;padding:1px 6px 0}}
@media(max-width:560px){html[data-fs="2"] .jgt .kv.kv{grid-template-columns:80px minmax(0,1fr)}}
`;
  let el = null;
  function apply() {
    H.toggleAttribute('data-fs', !!lv); if (lv) H.setAttribute('data-fs', lv);
    if (!el) { if (!lv) return; el = document.createElement('style'); el.dataset.fs = '1'; }
    el.textContent = lv ? inl() + FIX : ''; if (!el.isConnected) (document.head || H).appendChild(el);
    if (lv && !mo) { mo = new MutationObserver(() => { if (lv) scan(); }); document.addEventListener('load', onLoad, true); }
    if (lv) roots.forEach(look);
    scan(true);
  }
  function set(n) {
    n = Math.max(0, Math.min(2, +n || 0)); if (n === lv) return; const y = anchor(); lv = J.lv = n; try { if (n) localStorage.setItem(KEY, n); else localStorage.removeItem(KEY); } catch (e) {}
    apply(); if (y) y(); dispatchEvent(new Event('resize')); try { dispatchEvent(new CustomEvent('jam:fs', { detail: n })); } catch (e) {}
  }
  // 바꿔도 보고 있던 줄이 화면에서 달아나지 않게
  function anchor() { const e = document.elementsFromPoint(innerWidth / 2, innerHeight / 2).find(x => !x.closest('.jfs')); if (!e) return null; const t = e.getBoundingClientRect().top; let s = e; while (s && !(s.scrollHeight > s.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement; if (!s || s === document.scrollingElement || s === document.body || s.scrollTop < 2) return null; return () => { if (e.isConnected) s.scrollTop += e.getBoundingClientRect().top - t; }; }

  /* ---------- 고르는 창 (오른쪽 위 「가」) ---------- */
  let pn = null, bt = null;
  const N = ['보통', '크게', '아주 크게'];
  const paint = () => { pn.style.setProperty('--i', lv); pn.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-checked', i === lv)); };
  function shut() { if (!pn || pn.hidden) return; pn.hidden = true; if (bt) bt.setAttribute('aria-expanded', 'false'); }
  function place() { if (!pn || pn.hidden || !bt) return; const r = bt.getBoundingClientRect(), w = pn.offsetWidth; pn.style.top = r.bottom + 10 + 'px'; pn.style.left = Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 - w / 2)) + 'px'; }
  function toggle(b) {
    bt = b;
    if (!pn) {
      const st = document.createElement('style'); st.dataset.fs = '1'; st.textContent = `.jfs{position:fixed;z-index:2147483200;display:flex;padding:5px;border-radius:18px;background:rgba(255,255,255,.96);box-shadow:0 14px 40px rgba(20,14,50,.28);font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;--i:0}.jfs[hidden]{display:none}
.jfs::before{content:'';position:absolute;left:5px;top:5px;width:88px;height:74px;border-radius:14px;background:#ece8fd;transform:translateX(calc(var(--i)*88px));transition:transform .28s cubic-bezier(.3,.9,.3,1)}
.jfs button{all:unset;position:relative;box-sizing:border-box;width:88px;height:74px;display:grid;grid-template-rows:42px 22px;justify-items:center;align-items:center;padding:4px 0 6px;border-radius:14px;color:#6a6680;cursor:pointer}.jfs button[aria-checked=true]{color:#4a2fc0}.jfs button:focus-visible{outline:2px solid #6d4fe0;outline-offset:-2px}
.jfs b{font-weight:800;line-height:42px}.jfs button:nth-child(1) b{font-size:17px}.jfs button:nth-child(2) b{font-size:23px}.jfs button:nth-child(3) b{font-size:29px}.jfs span{font-size:14px;line-height:22px;font-weight:700;white-space:nowrap}
@media(prefers-color-scheme:dark){.jfs{background:rgba(34,31,45,.97)}.jfs::before{background:#3b3467}.jfs button{color:#b3aec6}.jfs button[aria-checked=true]{color:#d9d0ff}}`; document.head.appendChild(st);
      pn = document.createElement('div'); pn.className = 'jfs'; pn.hidden = true; pn.setAttribute('role', 'radiogroup'); pn.setAttribute('aria-label', '글자 크기'); pn.innerHTML = N.map(n => `<button type="button" role="radio"><b aria-hidden="true">가</b><span>${n}</span></button>`).join('');
      pn.addEventListener('click', e => { e.stopPropagation(); const b2 = e.target.closest('button'); if (b2) { set([...pn.children].indexOf(b2)); paint(); place(); } });
      document.addEventListener('pointerdown', e => { if (!pn.hidden && !pn.contains(e.target) && !(bt && bt.contains(e.target))) shut(); }, true);
      addEventListener('keydown', e => { if (pn.hidden) return; if (e.key === 'Escape') { e.stopPropagation(); shut(); } else if (/^Arrow(Left|Right)$/.test(e.key) && pn.contains(document.activeElement)) { e.preventDefault(); e.stopPropagation(); set(lv + (e.key === 'ArrowRight' ? 1 : -1)); paint(); pn.children[lv].focus(); } }, true);
      addEventListener('resize', place);
    }
    const host = b.parentNode; if (pn.parentNode !== host) host.appendChild(pn); // 공격대처럼 맨 위 층에 뜬 창 안에서도 보이게
    if (!pn.hidden) return shut(); pn.hidden = false; b.setAttribute('aria-expanded', 'true'); paint(); place();
  }
  const J = window.JamFS = { lv, set, toggle, shut, size };
  if (lv) { apply(); document.addEventListener('DOMContentLoaded', () => scan(true)); }
})();
