/* 📒 수첩 — 입구 「수첩」 아이콘 페이지
 *   탐험수첩 (gath-sslog.js 를 그대로 붙임) · 토벌수첩 (data/mob/hunt.json · 칸마다 잡은 마리 수 체크 · 누르면 지도) · 나중에 다른 수첩(제작수첩 등)을 탭으로 더함
 *   window.JamBook.mount(el) — hub.js 가 처음 누를 때 이 파일을 받아 부름
 *   본 곳 체크 · 알람은 채집 도우미와 같은 알람 엔진(gath-alarm.js)으로 · 계정 저장은 /api/gath 의 s (권한 book.sync)
 *   토벌수첩 체크도 같은 엔진(huntMap · huntSet) → /api/gath 의 h (권한 book.sync) · 없으면 이 브라우저에만 (권한 book.hunt 가 탭)
 */
(() => {
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const MAPURL = m => 'https://v2.xivapi.com/api/asset/map/' + m;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // 미끄러지는 알약 — 묶음 안 선택된 칸 아래로 바탕이 미끄러져 감 (움직임 줄이기 설정이면 바로 · 선택 없으면 숨김)
  const SLM = {};
  function slide(scope, gs, on) {
    if (!scope) return;
    const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scope.querySelectorAll(gs).forEach((g, gi) => {
      let k = g.querySelector(':scope>.sld'); if (!k) { k = document.createElement('i'); k.className = 'sld'; k.setAttribute('aria-hidden', 'true'); g.prepend(k); }
      const b = g.querySelector(on), key = gs + (g.getAttribute('aria-label') || gi);
      if (!b || !b.offsetWidth) { k.style.opacity = '0'; delete SLM[key]; return; }
      const to = [b.offsetLeft, b.offsetTop, b.offsetWidth, b.offsetHeight], fr = SLM[key], mv = fr && !rm && fr.join() !== to.join();
      const put = p => { k.style.transform = `translate(${p[0]}px,${p[1]}px)`; k.style.width = p[2] + 'px'; k.style.height = p[3] + 'px'; };
      k.style.borderRadius = getComputedStyle(b).borderRadius;
      k.style.transition = 'none'; put(mv ? fr : to); void k.offsetWidth; k.style.transition = ''; if (mv) put(to);
      k.style.opacity = '1'; SLM[key] = to;
      if (mv) { b.classList.remove('sld-go'); void b.offsetWidth; b.classList.add('sld-go'); }
    });
  }
  const fmtC = v => Number(v).toFixed(1);
  const pct = (v, z) => (v - 1) * (z.sf || 100) / 100 / 41 * 100;
  const TABS = [['sslog', '📘', '탐험수첩'], ['hunt', '⚔️', '토벌수첩'], ['craft', '🔨', '제작수첩'], ['coll', '🏆', '수집 도감'], ['card', '🃏', '카드첩']];
  // 따로 만든 탭 (처음 누를 때만 받음): 키 → [파일, 전역 이름] · 권한은 book.<키>
  const XM = { craft: ['book-craft.js', 'JamBookCraft'], coll: ['book-coll.js', 'JamBookColl'], card: ['book-card.js', 'JamBookCard'] };
  const xLoad = {}; let xCur = '';
  function xUnmount() { if (!xCur) return; const M = window[XM[xCur][1]]; try { if (M && M.unmount) M.unmount(); } catch (e) {} xCur = ''; }
  function xMount(k) {
    xCur = k; body.innerHTML = '<div class="emp">불러오는 중…</div>'; const f = XM[k][0];
    (xLoad[f] = xLoad[f] || new Promise((ok, no) => { if (window[XM[k][1]]) return ok(); const sc = document.createElement('script'); sc.src = './' + f + '?v=' + VER; sc.onload = ok; sc.onerror = () => { delete xLoad[f]; no(new Error('파일을 못 받았어요')); }; document.head.appendChild(sc); }))
      .then(() => { if (xCur !== k || tab !== k) return; const M = window[XM[k][1]]; body.innerHTML = ''; if (M) M.mount(body, { toast }); })
      .catch(e => { if (xCur === k) body.innerHTML = `<div class="emp"><b>못 불러왔어요</b>${esc(e.message)}<br><button type="button" data-bkretry>다시 시도</button></div>`; });
  }
  const AU = () => !!(window.JamAuth && window.JamAuth.active);
  /* 수첩 체크를 계정에 (제작수첩 · 수집 도감 · 카드첩이 같이 씀) — /api/book · 권한 book.sync · 본인 것만
   *   화면은 지금처럼 이 브라우저에도 적고, 여기서는 「지난번 서버와 같았던 때」(jamkeon.book.sync.<이름> = { u, b })와 견줘 바뀐 번호만 보냄
   *   → 다른 기기에서 켠 것을 덮지 않음 · 못 보낸 것은 다음에 열 때 다시 보냄 · 같은 브라우저에서 다른 사람이 로그인하면 그 사람 것으로 바꿈
   *   soft = 새로 생긴 묶음: 서버가 받을 수 있다고 알려 준 때(r.k)만 보냄 · 옛 서버면 이 브라우저에만 남김 (한꺼번에 보내는 다른 묶음이 튕기지 않게)
   *   ks 묶음 이름들 · get() → { 묶음: [번호] } · set({ 묶음: [번호] }) 화면에 넣기 · note() 저장 상태가 바뀜 */
  window.JamBookSync = (name, ks, get, set, note, soft = []) => {
    const K = 'jamkeon.book.sync.' + name, uid = () => { const a = window.JamAuth, u = a && a.active && a.ready && a.user; return u && a.bookGet && a.can('book.sync') === 'w' ? String(u.id) : ''; };
    const par = s => new Set(String(s || '').split(',').filter(Boolean)), now = () => { const g = get(), o = {}; ks.forEach(k => { o[k] = new Set((g[k] || []).map(n => Number(n).toString(36))); }); return o; };
    const rd = () => { try { return JSON.parse(localStorage.getItem(K) || 'null') || {}; } catch (e) { return {}; } }, wr = v => { try { localStorage.setItem(K, JSON.stringify(v)); } catch (e) { try { localStorage.removeItem(K); } catch (x) {} } };
    let id = '', on = false, live = true, st = 'lo', T = 0, busy = false, again = false, at = 0, B = {}, SK = [];
    const say = s => { if (st !== s) { st = s; if (live) note(); } };
    const pick = b => Object.fromEntries(ks.filter(k => b && b[k]).map(k => [k, b[k]]));
    const diff = () => { const n = now(), a = {}, r = {}; ks.forEach(k => { const o = par(B[k]), x = [...n[k]].filter(v => !o.has(v)), y = [...o].filter(v => !n[k].has(v)); if (x.length) a[k] = x.join(','); if (y.length) r[k] = y.join(','); }); return Object.keys(a).length || Object.keys(r).length ? { a, r } : null; };
    const knows = k => !soft.includes(k) || SK.includes(k), out = d => { if (!d) return null; const f = o => Object.fromEntries(Object.entries(o).filter(([k]) => knows(k))), a = f(d.a), r = f(d.r); return Object.keys(a).length || Object.keys(r).length ? { a, r } : null; };
    // 서버 것 + 내가 바꾼 것(d)을 합쳐 화면에
    function take(b, d) { const o = {}; ks.forEach(k => { const s = par(b[k]); if (d) { par(d.a[k]).forEach(v => s.add(v)); par(d.r[k]).forEach(v => s.delete(v)); } o[k] = s; }); B = pick(b); wr({ u: id, b: B }); const n = now(); if (ks.some(k => n[k].size !== o[k].size || [...o[k]].some(v => !n[k].has(v)))) set(Object.fromEntries(ks.map(k => [k, [...o[k]].map(v => parseInt(v, 36))]))); }
    const off = e => { if (e && (e.status === 404 || e.status === 403)) { on = false; say('lo'); } else say('er'); };
    async function push() {
      if (!on || uid() !== id) return; if (busy) { again = true; return; } const d = out(diff()); if (!d) { say('ok'); return; }
      busy = true; say('wt'); const me = id;
      try { const r = await window.JamAuth.bookSave(d); if (id !== me) return; const was = B; B = {}; ks.forEach(k => { const s = par(was[k]); par(d.a[k]).forEach(v => s.add(v)); par(d.r[k]).forEach(v => s.delete(v)); B[k] = [...s].join(','); }); take(r.b || {}, diff()); at = Date.now(); say(out(diff()) ? 'wt' : 'ok'); if (out(diff())) again = true; }
      catch (e) { if (e.status === 400) say('er'); else { off(e); if (on) { clearTimeout(T); T = setTimeout(push, 15000); } } }
      finally { busy = false; if (again) { again = false; clearTimeout(T); T = setTimeout(push, 300); } }
    }
    async function pull() {
      id = uid(); if (!id) { on = false; say('lo'); return; } const me = id, o = rd(), same = !o.u || o.u === id; B = o.u === id ? o.b || {} : {};
      if (busy) return; if (!on) say('wt');
      try { const r = await window.JamAuth.bookGet(); if (id !== me || uid() !== me || busy) return; on = true; at = Date.now(); SK = Array.isArray(r.k) ? r.k : []; take(r.b || {}, same ? diff() : null); if (out(diff())) push(); else say('ok'); }
      catch (e) { if (id === me) off(e); }
    }
    const back = () => { if (document.visibilityState === 'visible' && id && Date.now() - at > 30000) pull(); }, auth = () => { if (uid() !== id) pull(); };
    document.addEventListener('visibilitychange', back); addEventListener('jam:auth', auth); pull();
    return {
      save() { if (on) { say('wt'); clearTimeout(T); T = setTimeout(push, 700); } },
      text: () => st === 'lo' ? '💾 이 브라우저에만 저장돼요' : st === 'er' ? '⚠️ 계정에 못 넣었어요 · 다시 할게요' : st === 'wt' ? '☁️ 계정에 저장하는 중' : '☁️ 내 계정에 저장돼요',
      state: () => st, knows,
      stop() { live = false; clearTimeout(T); push(); document.removeEventListener('visibilitychange', back); removeEventListener('jam:auth', auth); }
    };
  };
  /* 지도 확대 · 옮기기 (제작수첩 길안내 · 카드첩 · 수집 도감이 같이 씀) — 휠 · 두 손가락 · 끌기, 지도 밖(빈 곳)은 안 보이게
   *   <div class="jmz" data-k="자리를 기억할 이름" data-v="x0,y0,sx,sy(지도에서 지금 보이는 네모 · %)"><div class="jmz-l" style="…sty(k)">지도 그림 · 핀</div><button class="jmz-0">원래 크기</button></div>
   *   핀은 크기가 그대로이게 scale:calc(1/var(--z)) · 목록을 굴리다 지도 위를 지날 때는 목록이 이어서 굴러감 */
  window.JamMapZoom = (() => {
    const ZM = {}, PT = new Map(); let mvAt = 0, DG = null, st = null;
    const css = () => { if (st) return; st = document.createElement('style'); st.textContent = `.jmz{cursor:grab;touch-action:pan-y;user-select:none;-webkit-user-select:none}.jmz.zd{touch-action:none}.jmz.dg,.jmz.dg *{cursor:grabbing!important}.jmz-l{position:absolute;inset:0;transform-origin:0 0}.jmz.ez .jmz-l{transition:transform .3s ease}.jmz img{-webkit-user-drag:none}
.jmz .jmz-0.jmz-0{all:unset;box-sizing:border-box;position:absolute;right:8px;top:8px;z-index:5;display:inline-flex;align-items:center;justify-content:center;height:22px;line-height:22px;padding:0 9px;border-radius:999px;background:#fff;color:#5a3fd0;font-size:11.5px;font-weight:800;white-space:nowrap;box-shadow:0 1px 4px #0003;cursor:pointer}.jmz:not(.zd) .jmz-0.jmz-0{display:none}.jmz .jmz-0.jmz-0:focus-visible{outline:2px solid #6d4fe0;outline-offset:2px}
@media(prefers-reduced-motion:reduce){.jmz.ez .jmz-l{transition:none}}`; document.head.appendChild(st); };
    const S0 = { z: 1, x: 0, y: 0 }, V = m => m.dataset.v.split(',').map(Number), cl = (v, a, b) => Math.min(Math.max(v, a), b);
    const lim = m => { const [, , sx, sy] = V(m); return [Math.min(1, Math.max(sx, sy) / 100), Math.max(sx / 7, 1)]; };
    const sty = z => `--z:${z.z.toFixed(4)};transform:translate(${z.x.toFixed(3)}%,${z.y.toFixed(3)}%) scale(var(--z))`;
    const zOf = m => m._z && m._k === m.dataset.k ? m._z : ZM[m.dataset.k] || S0;
    function set(m, z, x, y) {
      const [x0, y0, sx, sy] = V(m), [lo, hi] = lim(m), L = -x0 / sx * 100, T = -y0 / sy * 100, W = 1e4 / sx, H = 1e4 / sy; z = cl(z, lo, hi); // 층 안에서 지도 그림의 왼쪽 · 위 · 폭 · 높이(%)
      x = cl(x, 100 - (L + W) * z, -L * z); y = cl(y, 100 - (T + H) * z, -T * z);
      const o = { z, x, y }, same = Math.abs(z - 1) < .004 && Math.abs(x) < .4 && Math.abs(y) < .4; if (same) delete ZM[m.dataset.k]; else ZM[m.dataset.k] = o;
      m.querySelector('.jmz-l').style.cssText = sty(o); m.classList.toggle('zd', !same); m._z = o; m._k = m.dataset.k;
    }
    function at(m, cx, cy, k) { const r = m.getBoundingClientRect(), o = zOf(m), px = (cx - r.left) / r.width * 100, py = (cy - r.top) / r.height * 100, [lo, hi] = lim(m), z = cl(o.z * k, lo, hi); set(m, z, px - (px - o.x) * z / o.z, py - (py - o.y) * z / o.z); }
    function wheel(ev) {
      const m = ev.target.closest && ev.target.closest('.jmz'), t = Date.now(); if (!m || t - mvAt < 220) { mvAt = t; return; }
      ev.preventDefault(); m.classList.remove('ez'); at(m, ev.clientX, ev.clientY, Math.exp(-(ev.deltaMode === 1 ? ev.deltaY * 33 : ev.deltaY) * (ev.ctrlKey ? .01 : .0016)));
    }
    function down(ev) {
      const m = ev.target.closest('.jmz'); if (!m || ev.button > 0 || ev.target.closest('.jmz-0') || (DG && DG.m !== m)) return;
      m.classList.remove('ez'); PT.set(ev.pointerId, [ev.clientX, ev.clientY]); DG = { m, mv: !!(DG && DG.mv), o: zOf(m), sx: ev.clientX, sy: ev.clientY, d: 0 };
      if (PT.size === 2) { const [a, b] = [...PT.values()]; DG.d = Math.hypot(a[0] - b[0], a[1] - b[1]); }
    }
    function move(ev) {
      if (!DG || !PT.has(ev.pointerId)) return; PT.set(ev.pointerId, [ev.clientX, ev.clientY]); const m = DG.m, r = m.getBoundingClientRect();
      if (PT.size === 2) { const [a, b] = [...PT.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (DG.d > 0) at(m, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / DG.d); DG.d = d; DG.mv = true; DG.o = zOf(m); return; }
      const dx = ev.clientX - DG.sx, dy = ev.clientY - DG.sy; if (!DG.mv && (Math.hypot(dx, dy) < 5 || (ev.pointerType === 'touch' && !m.classList.contains('zd')))) return; // 폰: 확대하기 전 한 손가락은 화면 굴리기
      if (!DG.mv) { DG.mv = true; m.classList.add('dg'); try { m.setPointerCapture(ev.pointerId); } catch (e) {} }
      set(m, DG.o.z, DG.o.x + dx / r.width * 100, DG.o.y + dy / r.height * 100);
    }
    function up(ev) {
      if (!PT.delete(ev.pointerId) || !DG) return; const g = DG;
      if (PT.size) { const [a] = [...PT.values()]; DG = { m: g.m, mv: true, o: zOf(g.m), sx: a[0], sy: a[1], d: 0 }; return; }
      DG = null; g.m.classList.remove('dg'); if (!g.mv) return; const stop = e => { e.stopPropagation(); e.preventDefault(); }; addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, true), 60); // 끌고 난 뒤의 누르기는 무시
    }
    const click = ev => { const b = ev.target.closest('.jmz-0'); if (!b) return; ev.stopPropagation(); const m = b.closest('.jmz'); m.classList.add('ez'); set(m, 1, 0, 0); };
    return {
      on(root) { css(); if (root._jmz) return; root._jmz = 1; PT.clear(); DG = null; root.addEventListener('wheel', wheel, { passive: false }); root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move); root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up); root.addEventListener('click', click, true); },
      to(m, px, py, z) { css(); m.classList.add('ez'); void m.offsetWidth; z = Math.max(z || 1, zOf(m).z); set(m, z, 50 - px * z, 54 - py * z); }, // 층 안의 (px%, py%) 자리를 칸 가운데로 부드럽게
      sty: k => sty(ZM[k] || S0), cls: k => ZM[k] ? ' zd' : ''
    };
  })();
  const tabOk = k => !AU() || !window.JamAuth.ready || window.JamAuth.can('book.' + k) !== 'h';
  const HKEY = 'jamkeon.book.hunt';
  let AEM = null, aeP = null; const aeLoad = () => aeP || (aeP = getJ('ae.json').then(j => { AEM = j; }, () => { AEM = {}; }));
  let HU = null, huP = null, HZ = null, hzP = null, hb = 0, hr = '1', hOpen = -1; const HF = {};
  let hk = (() => { try { return localStorage.getItem('jamkeon.book.hk') === 'gc' ? 'gc' : 'class'; } catch (e) { return 'class'; } })();
  const HKN = { class: ['🗡️', '직업별', '검술사 · 궁술사 등'], gc: ['🎖️', '총사령부', '흑와단 · 쌍사당 · 불멸대'] };
  // 채우기 색: 직업별 = 민트(기본) · 총사령부 = 그 총사령부 색 (--f1 진한 → --f3 옅은 · --fo 고른 카드 위 옅은 채우기)
  const GCF = { 1: ['#ec8d94', '#f6b3b8', '#fcdcde', '#f4a7ad'], 2: ['#e9c25a', '#f6db8c', '#fdf0c8', '#f3d27a'], 3: ['#9a9ab0', '#bdbdcf', '#e1e1ea', '#dcc685', '#a9a9bd'] }; // 파스텔 // 5번째 = 어두운 화면에서 체크 칸 색 (불멸대 진회색이 바탕에 묻혀서)
  const fillV = x => { const c = x && x[0] === 'gc' && GCF[x[1]]; return c ? `--f1:${c[0]};--f2:${c[1]};--f3:${c[2]};--fo:${c[3]};--fk:${c[4] || c[0]};` : '--f1:initial;--f2:initial;--f3:initial;--fo:initial;--fk:initial;'; };
  let host = null, root = null, body = null, tab = 'sslog', GA = window.JamGathAlarm || null, gaP = null, SS = window.JamGathSS || null, ssP = null, toastT = 0;

  function css() {
    if (document.getElementById('jbk-css')) return;
    const st = document.createElement('style'); st.id = 'jbk-css';
    st.textContent = `
.jbk-host{background:radial-gradient(60% 50% at 0% 0%,#efe9ff,transparent 70%),radial-gradient(50% 50% at 100% 10%,#e3f1ff,transparent 70%),#f6f5f8!important}
.jbk{--ink:#221d3d;--sub:#6b6585;--line:#e7e3f3;--pri:#6d4fe0;--ok:#16a36a;--okb:#e3f6ec;--ac2:#2f7fe4;--card:#ffffffd0;color:var(--ink);max-width:1480px;margin:0 auto;padding:78px clamp(16px,3vw,40px) 70px;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:14px;line-height:20px}
.jbk .hd{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:18px}
.jbk h1{margin:0;font:700 50px/1 'Gowun Batang',serif;letter-spacing:-.04em;white-space:nowrap}
.jbk .hd p{margin:10px 0 0;color:var(--sub);font-size:14px}
.jbk .seg{display:flex;width:max-content;max-width:100%;overflow-x:auto;scrollbar-width:none;gap:3px;padding:4px;border-radius:999px;background:#ffffff80;border:1px solid #fff;box-shadow:0 10px 30px -22px #2a2a6a;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.jbk .seg::-webkit-scrollbar{display:none}
.jbk .seg button{all:unset;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;box-sizing:border-box;padding:0 16px;line-height:34px;border-radius:999px;font-size:13.5px;font-weight:650;color:#4b4760;cursor:pointer;white-space:nowrap;word-break:keep-all;transition:background .25s,color .25s}
.jbk .seg button.on{background:var(--ink);color:#fff;box-shadow:0 8px 18px -10px var(--ink)}
.jbk .seg button:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jbk .seg button span{font-size:14px;margin-top:-1px}
.jbk .seg{position:relative}
.jbk .seg>button{position:relative;z-index:1}
.jbk .seg>button.on{background:transparent!important;border-color:transparent!important;box-shadow:none!important}
.jbk .sld{position:absolute;left:0;top:0;z-index:0;pointer-events:none;transition:transform .25s ease,width .25s ease,height .25s ease,opacity .2s}
.jbk .sld-go{animation:jbkSlC .25s ease}@keyframes jbkSlC{from{color:#4b4760}}
@media(prefers-reduced-motion:reduce){.jbk .sld{transition:none}.jbk .sld-go{animation:none}}
.jbk .seg>.sld{background:var(--ink);box-shadow:0 8px 18px -10px var(--ink)}
@media(prefers-color-scheme:dark){.jbk .seg>.sld{background:#eceaf3}}
.jbk .bd.in{animation:jbkIn .45s cubic-bezier(.2,1,.3,1)}
@keyframes jbkIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.jbk .emp{padding:40px 20px;text-align:center;color:var(--sub);border-radius:18px;background:var(--card);border:1px solid #fff}
.jbk .emp b{display:block;color:var(--ink);font-size:15px;margin-bottom:6px}
.jbk .emp button{all:unset;display:inline-flex;align-items:center;justify-content:center;height:32px;box-sizing:border-box;padding:1px 14px 0;line-height:32px;margin-top:10px;border-radius:999px;background:var(--ink);color:#fff;font-weight:700;cursor:pointer}
.jbk .toast{position:fixed;left:50%;bottom:26px;z-index:120;transform:translate(-50%,20px);opacity:0;pointer-events:none;display:inline-flex;align-items:center;height:40px;box-sizing:border-box;padding:1px 18px 0;line-height:40px;border-radius:999px;background:linear-gradient(180deg,#fffffff0,#eaf3ffe0);border:1px solid #fff;box-shadow:0 10px 26px rgba(30,60,140,.2);font-size:13px;font-weight:700;white-space:nowrap;transition:opacity .25s,transform .25s}
.jbk .toast.on{opacity:1;transform:translate(-50%,0)}
.jbk .map{position:relative;aspect-ratio:1;border-radius:16px;overflow:hidden;background:#d9d2bd linear-gradient(110deg,#d9d2bd 30%,#e9e3d0 50%,#d9d2bd 70%) 0 0/250% 100%}
.jbk .map.ld{animation:jbkSh 1.4s linear infinite}
.jbk .mi{position:absolute;inset:0}
.jbk .map img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .35s}
.jbk .map img.ok{opacity:1}
.jbk .map svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.jbk .map text{font-weight:800;font-size:2.9px;paint-order:stroke;stroke:#fff;stroke-width:.9px;stroke-linejoin:round;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif}
.jbk .map .pu{transform-box:fill-box;transform-origin:center;animation:jbkPu 1.8s ease-out infinite}
.jbk .mmsg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:13px;font-weight:650;color:#6b5a32}
.jbk .mlb{position:absolute;left:10px;bottom:10px;display:inline-flex;align-items:center;height:28px;box-sizing:border-box;padding:1px 12px 0;line-height:28px;border-radius:999px;background:#ffffffde;font-size:12px;font-weight:700;white-space:nowrap;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
@keyframes jbkSh{to{background-position:-250% 0}}
@keyframes jbkPu{from{transform:scale(.6);opacity:.9}to{transform:scale(2.2);opacity:0}}
/* 토벌수첩 */
.jbk .hks{display:flex;gap:10px;flex-wrap:wrap}
.jbk .hkc{all:unset;box-sizing:border-box;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:12px;min-width:250px;padding:12px 16px;border-radius:16px;background:#ffffffc8;border:1.5px solid var(--line);cursor:pointer;transition:transform .15s,border-color .15s}
.jbk .hkc:hover{transform:translateY(-1px);border-color:#cfc5f2}
.jbk .hkc.on{background:var(--ink);border-color:var(--ink);color:#fff}.jbk .hkc.pf.on,.jbk .rkc.pf.on,.jbk .chip.pf.on{background:var(--card,#fff);color:var(--ink);border-color:var(--f1,#6fd0b0);box-shadow:0 0 0 2px color-mix(in srgb,var(--f1,#6fd0b0) 35%,transparent)}
.jbk .hkc .e{font-size:24px;line-height:1}
.jbk .hkc .t{display:flex;flex-direction:column;gap:3px;min-width:0}
.jbk .hkc .t b{font-size:16px;font-weight:850;white-space:nowrap}
.jbk .hkc .t small{font-size:12px;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jbk .hkc .n{font-size:13px;font-weight:800;font-variant-numeric:tabular-nums;opacity:.75;white-space:nowrap}
.jbk .hbk{margin:12px 0 10px}
.jbk .rks{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.jbk .rkc{all:unset;box-sizing:border-box;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:8px;height:44px;padding:0 14px;border-radius:12px;background:#fff;border:1.5px solid var(--line);cursor:pointer}
.jbk .rkc b{font-size:14px;font-weight:850;white-space:nowrap}
.jbk .rkc span{font-size:12.5px;color:var(--sub);font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}
.jbk .rkc i{font-style:normal;font-size:12.5px;font-weight:800;color:var(--sub);font-variant-numeric:tabular-nums;white-space:nowrap}
.jbk .rkc.on{background:var(--ink);border-color:var(--ink);color:#fff}.jbk .rkc.on span,.jbk .rkc.on i{color:#ffffffd0}
.jbk .rkc.done:not(.on){border-color:var(--f3,#d3f5e9)}.jbk .rkc.pf.on b,.jbk .rkc.pf.on span,.jbk .rkc.pf.on i{position:relative}.jbk .rkc.pf.on span,.jbk .rkc.pf.on i{color:var(--sub)}
.jbk .rkc:focus-visible,.jbk .hkc:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.jbk .hlv{display:inline-flex;align-items:center;justify-content:center;height:20px;box-sizing:border-box;padding:0px 7px 0;line-height:20px;border-radius:999px;background:#efeafd;color:#5a40c8;font-size:11.5px;font-weight:800;vertical-align:1px;font-variant-numeric:tabular-nums;white-space:nowrap}
@media(max-width:640px){.jbk .hkc{min-width:0;flex:1 1 100%}.jbk .hr{grid-template-columns:26px minmax(0,1fr) auto auto!important}.jbk .hic,.jbk .hn .hlv{display:none}.jbk .hn{overflow:visible;text-overflow:clip}}
@media(prefers-color-scheme:dark){.jbk .hkc{background:#1f1d28c8}.jbk .hkc.on{background:#eceaf3;color:#15141b;border-color:#eceaf3}.jbk .rkc{background:#1d1b26}.jbk .hu .hck.pf::before{background:var(--fk,var(--ok))}.jbk .hu .hck[aria-pressed="true"]{border-color:var(--fk,var(--ok))}.jbk .rkc.on{background:#eceaf3;border-color:#eceaf3;color:#15141b}.jbk .rkc.on span,.jbk .rkc.on i{color:#15141bc0}.jbk .hlv{background:#2c2548;color:#c4b5ff}}

.jbk .chips{display:flex;flex-wrap:wrap;gap:6px}
.jbk .chip{all:unset;display:inline-flex;align-items:center;justify-content:center;gap:5px;height:32px;box-sizing:border-box;padding:1px 13px 0;line-height:32px;border-radius:999px;font-size:13px;font-weight:650;background:#ffffffb0;border:1px solid var(--line);color:#4b4760;white-space:nowrap;word-break:keep-all;cursor:pointer;flex:none}
.jbk .chip b{font-weight:800;font-variant-numeric:tabular-nums;opacity:.65}
.jbk .chip.on{background:var(--ink);border-color:var(--ink);color:#fff}
.jbk .chip.done{border-color:var(--f3,#d3f5e9)}
.jbk .chip:focus-visible,.jbk .hr button:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jbk .htop{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px}
.jbk .hside{display:grid;grid-template-columns:minmax(0,1fr) 280px;gap:16px;align-items:start;margin-top:12px}
.jbk .hcard{background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden}
.jbk .hr{display:grid;grid-template-columns:26px 76px 34px minmax(0,1.1fr) 56px minmax(0,1.3fr) auto;align-items:center;gap:10px;padding:9px 12px;border-top:1px solid var(--line);min-width:0}
.jbk .hr.sub{border-top:1px dashed var(--line)}
.jbk .hr[data-row]{cursor:pointer}.jbk .hcv{font-size:12px;color:var(--sub);width:18px;text-align:center}.jbk .hr.op .hcv{color:var(--pri)}.jbk .hr[data-row]:hover{background:#faf8ff}.jbk .hr.op{background:#f4f0ff}
.jbk .hmz{display:flex;flex-direction:column;gap:8px;min-width:0}
.jbk .hcard>.hr:first-child{border-top:0}
.jbk .hr.dn .hn{color:var(--sub)}
.jbk .hck{all:unset;width:24px;height:24px;box-sizing:border-box;border-radius:7px;border:1.5px solid #cfc8e6;background:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none}
.jbk .hck[aria-pressed="true"]{border-color:var(--f1,var(--ok))}
.jbk .hck svg{width:12px;height:12px}
.jbk .hno{font-size:12.5px;font-weight:750;color:var(--sub);white-space:nowrap;font-variant-numeric:tabular-nums}
.jbk .hic{width:34px;height:34px;border-radius:9px;background:#eef0f7 center/cover no-repeat;flex:none}
.jbk .hnw{min-width:0;display:flex;flex-direction:column;gap:2px}
.jbk .hn{font-weight:750;font-size:14px;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis}
.jbk .hz{font-size:13px;color:#4b4760;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis}
.jbk .hz small{color:var(--sub);font-size:11.5px}
.jbk .hzm{display:none;font-size:12px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:16px}
.jbk .hcn{all:unset;display:inline-flex;align-items:center;justify-content:center;height:28px;min-width:52px;box-sizing:border-box;padding:1px 8px 0;line-height:28px;border-radius:8px;border:1px solid var(--line);background:#faf9fd;font-size:13px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap;cursor:default}
.jbk .hcn.full{background:var(--okb);border-color:#bfe8d3;color:#0f7a4f}
.jbk .hmb{all:unset;display:inline-flex;align-items:center;justify-content:center;height:26px;box-sizing:border-box;padding:1px 10px 0;line-height:26px;border-radius:999px;background:#e6f0ff;color:#1f5fb8;font-size:12px;font-weight:750;white-space:nowrap;cursor:pointer}
.jbk .hmb[aria-expanded="true"]{background:#1f5fb8;color:#fff}
.jbk .hmap{padding:4px 12px 14px;border-top:1px dashed var(--line);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:start}
.jbk .tip{background:#fff8e8;border:1px solid #f3dfb0;border-radius:12px;padding:10px 12px;font-size:12.5px;line-height:20px;color:#6b4d00}
.jbk .prog{padding:14px}
.jbk .prog h3{margin:0 0 8px;font-size:15px;font-weight:800}
.jbk .prog .p{all:unset;box-sizing:border-box;display:grid;grid-template-columns:62px minmax(0,1fr) 48px;gap:8px;align-items:center;width:100%;font-size:12.5px;padding:5px 0;cursor:pointer}
.jbk .prog .p span:first-child{font-weight:700;white-space:nowrap}
.jbk .prog .p span:last-child{text-align:right;color:var(--sub);font-variant-numeric:tabular-nums;white-space:nowrap}
.jbk .bar{height:6px;border-radius:9px;background:#ece8f6;overflow:hidden}.jbk .bar i{display:block;height:100%;background:var(--pri);border-radius:9px}
.jbk .svd{display:inline-flex;align-items:center;justify-content:center;height:24px;box-sizing:border-box;padding:0.5px 10px 0;line-height:24px;border-radius:999px;font-size:12px;font-weight:800;white-space:nowrap;background:rgba(127,127,140,.14);color:var(--sub)}
@media(max-width:980px){.jbk .hside{grid-template-columns:minmax(0,1fr)}.jbk .hmap{grid-template-columns:minmax(0,1fr)}}
@media(max-width:640px){.jbk .hr{grid-template-columns:26px 34px minmax(0,1fr) auto auto}.jbk .hno,.jbk .hz{display:none}.jbk .hzm{display:block}}
@media(max-width:760px){.jbk{padding:70px 16px 60px}.jbk h1{font-size:38px}}
@property --p{syntax:'<percentage>';inherits:true;initial-value:0%}
.jbk .pf{position:relative;isolation:isolate;overflow:hidden;transition:--p 1.1s cubic-bezier(.3,.7,.3,1)}
.jbk .pf::before{content:'';position:absolute;left:-2px;right:-2px;bottom:0;height:calc(var(--p) * 1.12);z-index:-1;pointer-events:none;background:linear-gradient(0deg,var(--f1,#6fd0b0),var(--f2,#a2e6cf) 60%,var(--f3,#d3f5e9));opacity:.5;
 -webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 8'%3E%3Cpath d='M0 4 Q10 0 20 4 T40 4 V8 H0Z'/%3E%3C/svg%3E") 0 0/36px 7px repeat-x,linear-gradient(#000 0 0) 0 5px/100% 100% no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 8'%3E%3Cpath d='M0 4 Q10 0 20 4 T40 4 V8 H0Z'/%3E%3C/svg%3E") 0 0/36px 7px repeat-x,linear-gradient(#000 0 0) 0 5px/100% 100% no-repeat;animation:jbkwv 2.4s linear infinite}
.jbk .pf.on::before{opacity:.6}.jbk .pf.full:not(.wv)::before{-webkit-mask:none;mask:none;animation:none;height:100%}.jbk .hkc.pf.on::before,.jbk .chip.pf.on::before,.jbk .rkc.pf.on::before{opacity:1;background:linear-gradient(0deg,color-mix(in srgb,var(--fo,#2dd4a0) 45%,transparent),color-mix(in srgb,var(--fo,#2dd4a0) 16%,transparent))}.jbk .chip.pf.on b{position:relative}.jbk .hkc.pf.on .n,.jbk .hkc.pf.on .t b{position:relative}
.jbk .pf.wv::before{animation-duration:1s}
.jbk .hck.pf{transition:--p .35s ease-out}.jbk .hck.pf::before{opacity:1;height:var(--p);background:var(--f1,var(--ok));-webkit-mask:none;mask:none;animation:none}
.jbk .hck.pf svg{position:relative}
@keyframes jbkwv{to{-webkit-mask-position:36px 0,0 5px;mask-position:36px 0,0 5px}}
@media(prefers-reduced-motion:reduce){.jbk .pf{transition:none}.jbk .pf::before{animation:none}}
.jbk .hlh{display:flex;align-items:center;gap:10px;padding:10px 12px;white-space:nowrap}.jbk .hla{font-size:13px;font-weight:800;cursor:pointer}.jbk .hlh>b{margin-left:auto;font-size:13px;color:var(--sub)}

.jbk .hall{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;height:30px;padding:0 14px;line-height:30px;border-radius:999px;font-size:12.5px;font-weight:800;background:#ecfdf3;color:#15803d;border:1px solid #bbf7d0;cursor:pointer;white-space:nowrap}
.jbk .hall.on{background:#fff;color:var(--sub);border-color:var(--line)}
.jbk .hall:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.jbk .hside{grid-template-columns:minmax(0,1fr) minmax(360px,44%)!important}
.jbk .hpane{position:sticky;top:76px;display:flex;flex-direction:column;gap:14px;min-width:0}
.jbk .hmp{overflow:hidden}.jbk .hmh{display:flex;align-items:center;gap:8px;padding:12px 14px 4px;white-space:nowrap;word-break:keep-all;min-width:0}
.jbk .hmh b{font-size:15px;font-weight:800;overflow:hidden;text-overflow:ellipsis}.jbk .hmh small{margin-left:auto;font-size:12px;color:var(--sub)}
.jbk .hmp .hmap{grid-template-columns:minmax(0,1fr)!important;border-top:0;padding:6px 14px 14px}
.jbk .hr{grid-template-columns:26px 72px minmax(0,1fr) 62px minmax(0,1fr)!important;cursor:pointer}
@media(max-width:1280px){.jbk .hr{grid-template-columns:26px minmax(0,1fr) 62px!important}.jbk .hr .hno,.jbk .hr .hz{display:none}.jbk .hr .hzm{display:block!important}}
@media(max-width:980px){.jbk .hside{display:flex!important;flex-direction:column}.jbk .hpane{display:contents}.jbk .hmp{order:-1;scroll-margin-top:80px}.jbk .hlist{order:0}.jbk .hpane .prog{order:1}}
@media(prefers-color-scheme:dark){
.jbk-host{background:radial-gradient(60% 50% at 0% 0%,#2a2347,transparent 70%),radial-gradient(50% 50% at 100% 10%,#1d2d3f,transparent 70%),#15141b!important}
.jbk{--ink:#eceaf3;--sub:#a09cb0;--line:#34313f;--card:#1f1d28d8;--okb:#173a28}
.jbk .seg{background:#1f1d2880;border-color:#34313f}.jbk .seg button{color:#c9c5d8}.jbk .seg button.on{background:#eceaf3;color:#15141b}
.jbk .emp{border-color:#34313f}.jbk .emp button{background:#eceaf3;color:#15141b}
.jbk .toast{background:#2a2734f0;border-color:#3a3650}
.jbk .mlb{background:#1f1d28de;border-color:#3a3650;color:var(--ink)}
.jbk .chip{background:#1f1d28b0;color:#c9c5d8}.jbk .chip.on{background:#eceaf3;border-color:#eceaf3;color:#15141b}
.jbk .hcard{background:#1d1b26}.jbk .hr[data-row]:hover{background:#24212f}.jbk .hr.op{background:#2a2540}.jbk .hck{background:#1d1b26;border-color:#4a4560}.jbk .hcn{background:#24212f}.jbk .hcn.full{background:#173a28;border-color:#2f6b4a;color:#86efac}.jbk .hz{color:#c9c5d8}
.jbk .hmb{background:#1b2c48;color:#8fbaff}.jbk .tip{background:#2e2614;border-color:#5a4718;color:#ffd99a}.jbk .bar{background:#2a2734}
}`;
    document.head.appendChild(st);
  }

  /* ---------- 지도 (채집 도우미 지도와 같은 모양) ---------- */
  function mapBox(z, o) {
    const C = o.C || ['#6d4fe0', 'rgba(109,79,224,.3)', '#4a34b0'], rr = o.rr || 2.6, ae = o.ae, fr = !!o.fsh;
    const nx = pct(o.x, z), ny = pct(o.y, z), ax = ae ? pct(ae.x, z) : 0, ay = ae ? pct(ae.y, z) : 0;
    // 지도를 키워도 표시 · 이름표는 크기 그대로 (mapzoom.js .pzk) · 낚시터 반지름만 지도와 같이 커짐
    const K = (x, y, s, raw) => `<g transform="translate(${x} ${y})">${raw ? s : `<g class="pzk">${s}</g>`}</g>`;
    const lbl = (y, t, c, anc) => `<text y="${y}" text-anchor="${anc}" fill="${c}">${esc(t)}</text>`;
    const left = nx > 70 ? 'end' : nx < 30 ? 'start' : 'middle', up = ny > 90;
    const ring = `<circle r="${rr}" fill="${C[1]}" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/>${fr ? `<circle r="${rr}" fill="none" stroke="${C[0]}" stroke-width="1.2" stroke-dasharray="3 2" vector-effect="non-scaling-stroke"/>` : ''}`;
    return `<div class="map ld" data-pz><div class="mi" data-pz-layer><img alt="${esc(z.ko)} 지도" src="${MAPURL(z.map)}" draggable="false"><svg viewBox="0 0 100 100" aria-hidden="true">
        ${ae ? `<path d="M${ax} ${ay} L${nx} ${ny}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke"/><path d="M${ax} ${ay} L${nx} ${ny}" stroke="#221d3d" stroke-width="1.6" fill="none" stroke-dasharray="1 5" stroke-linecap="round" vector-effect="non-scaling-stroke"/>` : ''}
        ${fr ? K(nx, ny, ring, true) : ''}${K(nx, ny, `<circle class="pu" r="2.6" fill="none" stroke="${C[0]}" stroke-width="2" vector-effect="non-scaling-stroke"/>${fr ? '' : ring}<circle r=".75" fill="${C[0]}" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke"/>`)}
        ${ae ? K(ax, ay, `<circle r="1.5" fill="#2f7fe4" stroke="#fff" stroke-width="1.6" vector-effect="non-scaling-stroke"/>${lbl(-2.6, ae.ko, '#1c4f9c', 'middle')}`) : ''}
        ${o.label ? K(nx, fr ? ny + (up ? -rr : rr) : ny, lbl(fr ? (up ? -1.4 : 3.6) : (up ? -rr - 1.4 : rr + 3.6), o.label, C[2], left)) : ''}</svg></div>
        <span class="mmsg">지도 불러오는 중…</span><span class="mlb">${esc(z.ko)} · X ${fmtC(o.x)} Y ${fmtC(o.y)}</span></div>`;
  }
  // 한 지역에 여러 자리: 점을 다 찍고, 가장 많이 기록된 곳을 크게
  const nearAe = (z, x, y) => { const L = AEM && AEM[z.map]; if (!L || !L.length) return null; let b = null, bd = Infinity; L.forEach(a => { const d = Math.hypot(a[1] - x, a[2] - y); if (d < bd) { bd = d; b = a; } }); return b; };
  function mapMulti(z, P, label) {
    const best = P[0], cx = pct(best[1], z), cy = pct(best[2], z), ae = nearAe(z, best[1], best[2]), ax = ae ? pct(ae[1], z) : 0, ay = ae ? pct(ae[2], z) : 0;
    const K = (x, y, t) => `<g transform="translate(${x} ${y})"><g class="pzk">${t}</g></g>`;
    const route = ae ? `<path d="M${ax} ${ay} L${cx} ${cy}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke"/><path d="M${ax} ${ay} L${cx} ${cy}" stroke="#221d3d" stroke-width="1.6" fill="none" stroke-dasharray="1 5" stroke-linecap="round" vector-effect="non-scaling-stroke"/>` : '';
    const aeDot = ae ? K(ax, ay, `<circle r="1.5" fill="#2f7fe4" stroke="#fff" stroke-width="1.6" vector-effect="non-scaling-stroke"/><text y="-2.6" text-anchor="middle" fill="#1c4f9c">${esc(ae[0])}</text>`) : '';
    const dots = P.map((m, i) => i ? K(pct(m[1], z), pct(m[2], z), '<circle r="1.5" fill="rgba(109,79,224,.55)" stroke="#fff" stroke-width="1.6" vector-effect="non-scaling-stroke"/>') : '').join('');
    const anc = cx > 70 ? 'end' : cx < 30 ? 'start' : 'middle';
    return `<div class="map ld" data-pz><div class="mi" data-pz-layer><img alt="${esc(z.ko)} 지도" src="${MAPURL(z.map)}" draggable="false"><svg viewBox="0 0 100 100" aria-hidden="true">${route}${dots}
        ${K(cx, cy, `<circle class="pu" r="2.6" fill="none" stroke="#6d4fe0" stroke-width="2" vector-effect="non-scaling-stroke"/>
        <circle r="2.4" fill="rgba(109,79,224,.3)" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/><circle r=".75" fill="#6d4fe0" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke"/>
        <text y="${cy > 90 ? -4 : 6}" text-anchor="${anc}" fill="#4a34b0">${esc(label)}</text>`)}${aeDot}</svg></div>
        <span class="mmsg">지도 불러오는 중…</span><span class="mlb">${esc(z.ko)} · ${P.length}곳</span></div>`;
  }
  function wireMap(mp) {
    if (!mp) return; const im = mp.querySelector('img'), msg = mp.querySelector('.mmsg');
    const ok = () => { im.classList.add('ok'); mp.classList.remove('ld'); if (msg) msg.remove(); };
    if (im.complete && im.naturalWidth) ok(); else { im.onload = ok; im.onerror = () => { mp.classList.remove('ld'); if (msg) msg.textContent = '지도를 못 불러왔어요'; }; }
  }
  function toast(t) { const el = root && root.querySelector('.toast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 1800); }

  /* ---------- 코드 받기 ---------- */
  const script = (src, get, msg) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src + '?v=' + VER; s.onload = () => get() ? ok(get()) : no(new Error(msg)); s.onerror = () => no(new Error(msg)); document.head.appendChild(s); });
  function loadGA() {
    if (GA) return Promise.resolve(GA);
    const H = window.JamHub && window.JamHub.gathAlarm;
    return gaP || (gaP = (H ? H() : script('./gath-alarm.js', () => window.JamGathAlarm, '알람 코드를 못 받았어요')).then(a => (GA = a), e => { gaP = null; throw e; }));
  }
  function loadSS() {
    if (SS) return Promise.resolve(SS);
    return ssP || (ssP = script('./gath-sslog.js', () => window.JamGathSS, '탐험수첩 코드를 못 받았어요').then(g => (SS = g), e => { ssP = null; throw e; }));
  }

  /* ---------- 화면 ---------- */
  function shell() {
    root = document.createElement('div'); root.className = 'jbk';
    host.innerHTML = ''; host.appendChild(root);
    root.innerHTML = `<header class="hd"><div><h1>📒 수첩</h1><p>탐험수첩 · 토벌수첩 · 제작수첩 · 수집 도감 · 카드첩</p></div>
      <div class="seg" role="tablist" aria-label="수첩">${TABS.map(([k, e, t]) => `<button type="button" role="tab" data-bt="${k}"><span aria-hidden="true">${e}</span>${t}</button>`).join('')}</div></header>
      <div class="bd"></div><div class="toast" role="status" aria-live="polite"></div>`;
    body = root.querySelector('.bd');
    root.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.hr[data-row]')) { e.preventDefault(); e.target.click(); } });
    root.addEventListener('click', e => {
      const t = e.target;
      const bt = t.closest('[data-bt]'); if (bt) { if (bt.dataset.bt !== tab) { tab = bt.dataset.bt; draw(true); } return; }
      if (t.closest('[data-bkretry]')) { draw(true); return; }
      if (tab === 'hunt' && huClick(t)) return;
    });
  }
  function draw(anim) {
    if (!TABS.some(([k]) => k === tab && tabOk(k))) { const f = TABS.find(([k]) => tabOk(k)); tab = f ? f[0] : ''; }
    root.querySelectorAll('[data-bt]').forEach(b => { b.hidden = !tabOk(b.dataset.bt); b.classList.toggle('on', b.dataset.bt === tab); b.setAttribute('aria-selected', b.dataset.bt === tab); });
    { const on = root.querySelector('.seg [data-bt].on'), sg = on && on.closest('.seg'); if (sg && sg.scrollWidth > sg.clientWidth) sg.scrollLeft = on.offsetLeft - (sg.clientWidth - on.offsetWidth) / 2; } // 폰: 고른 탭이 보이게
    slide(root, '.seg', 'button.on');
    if (!tab) { body.innerHTML = '<div class="emp"><b>볼 수 있는 수첩이 없어요</b>관리자에게 권한을 받아 주세요.</div>'; return; }
    if (tab !== xCur) xUnmount();
    if (XM[tab]) { if (SS && SS.unmount) SS.unmount(); xMount(tab); if (anim) { body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); } return; }
    if (tab === 'sslog') {
      if (!SS) { body.innerHTML = '<div class="emp">탐험수첩 불러오는 중…</div>'; loadSS().then(() => draw(anim), e => { body.innerHTML = `<div class="emp"><b>탐험수첩을 못 불러왔어요</b>${esc(e.message)}<br><button type="button" data-bkretry>다시 시도</button></div>`; }); return; }
      SS.mount(body, { ICO, ga: () => GA, toast, mapBox, wireMap, esc, VER });
    }
    if (tab === 'hunt') {
      if (SS && SS.unmount) SS.unmount();
      if (!HU || !HZ) { body.innerHTML = '<div class="emp">토벌수첩 불러오는 중…</div>'; loadHU().then(() => draw(anim), e => { body.innerHTML = `<div class="emp"><b>토벌수첩을 못 불러왔어요</b>${esc(e.message)}<br><button type="button" data-bkretry>다시 시도</button></div>`; }); return; }
      huDraw();
    }
    if (anim) { body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); }
  }
  /* ---------- ⚔️ 토벌수첩 ----------
   * 칸 열쇠 = 권 순번 × 256 + 칸 번호 × 4 + 대상 순번 → 잡은 마리 수 (gath-alarm.js huntMap · huntSet 이 계정/이 브라우저에 저장) */
  const getJ = f => fetch('./data/mob/' + f + '?v=' + VER).then(r => { if (!r.ok) throw new Error('데이터를 못 받았어요 (' + r.status + ')'); return r.json(); });
  function loadHU() {
    if (!huP) huP = getJ('hunt.json').then(j => (HU = j), e => { huP = null; throw e; });
    if (!hzP) hzP = getJ('zones.json').then(j => { HZ = {}; j.Z.forEach(z => { HZ[z.id] = z; }); return HZ; }, e => { hzP = null; throw e; });
    return Promise.all([huP, hzP]);
  }
  const zfile = id => HF[id] ? Promise.resolve(HF[id]) : getJ('z/' + id + '.json').then(z => (HF[id] = z));
  const lsJ = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const hMap = () => GA && GA.huntMap ? GA.huntMap() : lsJ(HKEY, {});
  const hSet = (k, n) => { if (GA && GA.huntSet) return GA.huntSet(k, n); const m = lsJ(HKEY, {}); if (n > 0) m[k] = n; else delete m[k]; try { localStorage.setItem(HKEY, JSON.stringify(m)); } catch (e) {} return n; };
  const hKey = (bi, cell, ti) => bi * 256 + cell * 4 + ti;
  const cellsOf = (b, rk) => (b[4][rk] || []);
  const cellDone = (M, bi, c) => c[1].every((t, ti) => (M[hKey(bi, c[0], ti)] || 0) >= t[2]);
  function bookProg(M, bi) { const b = HU.B[bi]; let d = 0, n = 0; Object.keys(b[4]).forEach(rk => b[4][rk].forEach(c => { n++; if (cellDone(M, bi, c)) d++; })); return [d, n]; }
  const CKS = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2l2.3 2.3 4.7-5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
  function locTxt(t) {
    const L = t[4] || [], a = L[0]; if (!a) return '';
    const z = HZ[a[0]], ar = HU.AR[a[1]];
    return `${esc(z ? z.ko : '')}${ar ? ` <small>· ${esc(ar)}</small>` : ''}${L.length > 1 ? ` <small>외 ${L.length - 1}곳</small>` : ''}`;
  }
  function huSave() {
    if (GA && GA.syncHtml) return GA.syncHtml();
    return '<span class="svd">💻 이 브라우저에만 저장</span>';
  }
  const tLv = t => { const v = t[5]; if (!v) return 0; const n = String(v).split('-').map(Number); return n[n.length - 1]; };
  // 단계별 레벨 구간: 직업 수첩은 1단계 = Lv1~10 … · 총사령부 수첩은 칸마다 마물 레벨로 계산
  function rankLv(b, rk) {
    if (b[0] === 'class') { const r = +rk; return `Lv${(r - 1) * 10 + 1}~${r * 10}`; }
    const L = cellsOf(b, rk).flatMap(c => c[1].map(tLv)).filter(Boolean).sort((x, y) => x - y);
    return L.length ? `Lv${L[0]}~${L[L.length - 1]}` : '';
  }
  function huDraw() {
    if (hb >= HU.B.length || HU.B[hb][0] !== hk) { hb = HU.B.findIndex(x => x[0] === hk); if (hb < 0) hb = 0; }
    const M = hMap(), b = HU.B[hb], rks = Object.keys(b[4]); if (!rks.includes(hr)) hr = rks[0];
    const kinds = Object.keys(HKN).map(k => { const I = HU.B.map((x, i) => [x, i]).filter(([x]) => x[0] === k); let d = 0, n = 0, bi = -1; if (k === 'gc') { I.forEach(([, i]) => { const p = bookProg(M, i); if (!n || p[0] / p[1] > d / n) { d = p[0]; n = p[1]; bi = i; } }); } else I.forEach(([, i]) => { const p = bookProg(M, i); d += p[0]; n += p[1]; });
      return `<button type="button" class="hkc pf${k === hk ? ' on' : ''}" data-pk="k-${k}" style="--p:${n ? (d / n * 100).toFixed(1) : 0}%;${fillV(HU.B[bi])}" data-hkind="${k}" aria-pressed="${k === hk}"><span class="e" aria-hidden="true">${HKN[k][0]}</span><span class="t"><b>${HKN[k][1]}</b></span><span class="n">${d}/${n}</span></button>`; }).join('');
    const books = HU.B.map((x, i) => { if (x[0] !== hk) return ''; const [d, n] = bookProg(M, i); return `<button type="button" class="chip pf${i === hb ? ' on' : ''}${d === n ? ' done' : ''}" data-pk="b${i}" style="--p:${n ? (d / n * 100).toFixed(1) : 0}%;${fillV(x)}" data-hb="${i}" aria-pressed="${i === hb}">${esc(x[2])} <b>${d}/${n}</b></button>`; }).join('');
    const ranks = rks.map(rk => { const C = cellsOf(b, rk), d = C.filter(c => cellDone(M, hb, c)).length, lv = rankLv(b, rk); return `<button type="button" class="rkc pf${rk === hr ? ' on' : ''}${d === C.length ? ' done' : ''}" data-pk="r${hb}-${rk}" style="--p:${C.length ? (d / C.length * 100).toFixed(1) : 0}%" data-hr="${rk}" aria-pressed="${rk === hr}"><b>${rk}단계</b>${lv ? `<span>${lv}</span>` : ''}<i>${d}/${C.length}</i></button>`; }).join('');
    { const K = []; cellsOf(b, hr).forEach(c => c[1].forEach((t, ti) => K.push([hKey(hb, c[0], ti), Math.min(M[hKey(hb, c[0], ti)] || 0, t[2]) >= t[2]])));
      if (!K.some(x => x[0] === hOpen)) { const u = K.find(x => !x[1]) || K[0]; hOpen = u ? u[0] : -1; } }
    const rows = cellsOf(b, hr).map(c => c[1].map((t, ti) => {
      const k = hKey(hb, c[0], ti), have = Math.min(M[k] || 0, t[2]), full = have >= t[2];
      return `<div class="hr${ti ? ' sub' : ''}${full ? ' dn' : ''}${hOpen === k ? ' op' : ''}" data-row="${k}" role="button" tabindex="0" aria-pressed="${hOpen === k}" aria-label="${esc(t[1])} 자리 지도 보기"><button type="button" class="hck pf" data-pk="k${k}" style="--p:${full ? 100 : 0}%" data-hk="${k}" data-need="${t[2]}" aria-pressed="${full}" aria-label="${esc(t[1])} 다 잡음">${full ? CKS : ''}</button>
        <span class="hno">${esc(b[2])} ${String(c[0]).padStart(2, '0')}</span>
        <span class="hnw"><span class="hn">${esc(t[1])}${t[5] ? ` <span class="hlv">Lv${esc(t[5])}</span>` : ''}</span><span class="hzm">${t[5] ? `Lv${esc(t[5])} · ` : ''}${locTxt(t)}</span></span><span class="hcn${full ? ' full' : ''}" aria-label="잡아야 할 마리 수">${t[2]}마리</span>
        <span class="hz">${locTxt(t)}</span></div>`;
    }).join('')).join('');
    const allOn = cellsOf(b, hr).every(c => cellDone(M, hb, c));
    const next = cellsOf(b, hr).filter(c => !cellDone(M, hb, c)).slice(0, 3);
    const tip = next.length ? `다음에 할 칸: ${next.map(c => `${String(c[0]).padStart(2, '0')} ${c[1].map(t => esc(t[1])).join(' · ')}`).join(' / ')}` : `${esc(b[2])} ${hr}단계를 다 채웠어요!`;
    const prevP = {}; body.querySelectorAll('[data-pk]').forEach(e => { prevP[e.dataset.pk] = e.style.getPropertyValue('--p'); });
    body.innerHTML = `<div class="hu" style="${fillV(b)}"><div class="htop"><div class="hks">${kinds}</div>${huSave()}</div>
      <div class="chips hbk">${books}</div>
      <div class="rks">${ranks}</div>
      <div class="hside"><div class="hcard hlist"><div class="hlh"><button type="button" class="hck pf" data-pk="all${hb}-${hr}" style="--p:${allOn ? 100 : 0}%" data-hall aria-pressed="${allOn}" aria-label="${esc(b[2])} ${hr}단계 전체 체크">${allOn ? CKS : ''}</button><span class="hla">전체 체크</span><b>${esc(b[2])} ${hr}단계</b></div>${rows}</div><aside class="hpane"><div class="hcard hmp"><div class="hmh" data-hmh></div><div class="hmap" data-hmap="${hOpen}"><div class="emp" style="padding:20px">지도 불러오는 중…</div></div></div></aside></div></div>`;
    body.querySelectorAll('.pf').forEach(e => e.classList.toggle('full', parseFloat(e.style.getPropertyValue('--p')) >= 100));
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) body.querySelectorAll('[data-pk]').forEach(e => { const o = prevP[e.dataset.pk], n = e.style.getPropertyValue('--p'); if (o == null || o === n) return; e.style.setProperty('--p', o); e.classList.add('wv'); requestAnimationFrame(() => requestAnimationFrame(() => { e.style.setProperty('--p', n); setTimeout(() => e.classList.remove('wv'), 1400); })); });
    if (hOpen >= 0) huMap(hOpen);
  }
  function huTarget(k) { const bi = k >> 8, cell = (k & 255) >> 2, ti = k & 3, b = HU.B[bi]; if (!b) return null; for (const rk of Object.keys(b[4])) for (const c of b[4][rk]) if (c[0] === cell) return c[1][ti] || null; return null; }
  function huPick(k) {
    hOpen = k;
    body.querySelectorAll('.hr[data-row]').forEach(r => { const on = +r.dataset.row === k; r.classList.toggle('op', on); r.setAttribute('aria-pressed', on); });
    const el = body.querySelector('[data-hmap]'); if (!el) return;
    el.dataset.hmap = k; el.innerHTML = '<div class="emp" style="padding:20px">지도 불러오는 중…</div>'; huMap(k);
    if (matchMedia('(max-width:980px)').matches) { const p = body.querySelector('.hmp'); if (p && p.getBoundingClientRect().top < 0) p.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  }
  function huMap(k) {
    const el = body.querySelector(`[data-hmap="${k}"]`), t = huTarget(k); if (!el || !t) return;
    const hh = body.querySelector('[data-hmh]'); if (hh) hh.innerHTML = `<b>${esc(t[1])}</b>${t[5] ? `<span class="hlv">Lv${esc(t[5])}</span>` : ''}<small>나오는 곳</small>`;
    const L = (t[4] || []).filter(l => l[0] && HZ[l[0]] && HZ[l[0]].map);
    if (!L.length) { el.innerHTML = '<div class="tip">어느 지역인지 기록이 없어요.</div>'; return; }
    Promise.all([...L.map(l => zfile(l[0]).catch(() => null)), aeLoad()]).then(Z => { Z.pop();
      if (hOpen !== k || !el.isConnected) return;
      const seen = {}, parts = [];
      Z.forEach((z, i) => {
        const l = L[i], zk = l[0]; if (!z) return;
        const ar = HU.AR[l[1]], P = (z.m || []).filter(m => m[0] === t[0]).sort((a, b) => (b[4] || 0) - (a[4] || 0));
        if (seen[zk]) { if (ar && !seen[zk].ar.includes(ar)) seen[zk].ar.push(ar); return; }
        // 소지역이 따로 지역(던전 등)이면 그 이름 — 자리 기록이 없을 때 「던전 안에서만」 안내
        seen[zk] = { ar: ar ? [ar] : [] }; parts.push({ z, P, zk, dg: l[1] !== zk && HZ[l[1]] ? l[1] : 0 });
      });
      const pinned = new Set(parts.filter(p => p.P.length).map(p => p.zk));
      el.innerHTML = parts.filter(p => p.P.length || !p.dg || !pinned.has(p.dg)).map(({ z, P, zk, dg }) => {
        const ar = seen[zk].ar.join(' · '), lv = P.length ? [...new Set(P.map(m => m[3]).filter(Boolean))].join(', ') : '';
        if (!P.length && dg) return `<div class="hmz"><div class="tip">던전 「<b>${esc(HZ[dg].ko)}</b>」 안에서만 나와요${t[5] ? ` · Lv${esc(t[5])}` : ''}</div></div>`;
        const ae0 = P.length ? nearAe(z, P[0][1], P[0][2]) : null;
        const head = `<div class="tip">${ae0 ? `<span class="hae">🔷 「${esc(ae0[0])}」 텔레포 → X ${fmtC(P[0][1])} Y ${fmtC(P[0][2])}</span><br>` : ''}<b>${esc(HZ[zk].ko)}</b>${ar ? ` · ${esc(ar)}` : ''}${lv ? ` · Lv${esc(lv)}` : ''}<br>${P.length ? `자리 ${P.length}곳 · ${P.slice(0, 5).map(m => `X ${fmtC(m[1])} Y ${fmtC(m[2])}`).join(' · ')}${P.length > 5 ? ' …' : ''}` : '정확한 자리 기록은 아직 없어요'}</div>`;
        return `<div class="hmz">${P.length ? mapMulti(z, P, t[1]) : ''}${head}</div>`;
      }).join('') || '<div class="tip">자리 기록이 없어요.</div>';
      el.querySelectorAll('.map').forEach(wireMap);
    });
  }
  function huClick(t) {
    let b;
    if ((b = t.closest('[data-hkind]'))) { hk = b.dataset.hkind; try { localStorage.setItem('jamkeon.book.hk', hk); } catch (e) {} hb = HU.B.findIndex(x => x[0] === hk); hr = '1'; hOpen = -1; huDraw(); return true; }
    if ((b = t.closest('[data-hb]'))) { hb = +b.dataset.hb; hr = '1'; hOpen = -1; huDraw(); return true; }
    if ((b = t.closest('[data-hr]'))) { hr = b.dataset.hr; hOpen = -1; huDraw(); return true; }
    if (t.closest('[data-hall]') || t.closest('.hla')) { const B = HU.B[hb], M = hMap(), C = cellsOf(B, hr), on = C.every(c => cellDone(M, hb, c)); C.forEach(c => c[1].forEach((x, ti) => hSet(hKey(hb, c[0], ti), on ? 0 : x[2]))); huDraw(); return true; }
    if ((b = t.closest('[data-hk]'))) { const k = +b.dataset.hk, need = +b.dataset.need, M = hMap(); hSet(k, (M[k] || 0) >= need ? 0 : need); huDraw(); return true; }
    if ((b = t.closest('[data-hm]'))) { const k = +b.dataset.hm; hOpen = hOpen === k ? -1 : k; huDraw(); return true; }
    if ((b = t.closest('.hr[data-row]')) && !t.closest('button')) { huPick(+b.dataset.row); return true; }
    return false;
  }
  // 바로 가기(window.JamOpenAt = { k: 'book', tab, … }): 여기서는 탭만 옮기고, 내용은 그 탭이 받아 비움
  const atTab = () => { const q = window.JamOpenAt; return q && q.k === 'book' && TABS.some(([k]) => k === q.tab) ? q.tab : ''; };
  function mount(el, o) {
    css(); if (o && o.tab) tab = o.tab; { const t = atTab(); if (t) tab = t; }
    if (host !== el || !root || !root.isConnected) { host = el; host.classList.add('jbk-host'); shell(); }
    draw(true);
    if (!GA) loadGA().then(() => { if (root && root.isConnected && (tab === 'sslog' || tab === 'hunt')) draw(false); }, () => {});
  }
  function unmount() { if (SS && SS.unmount) SS.unmount(); xUnmount(); }
  addEventListener('jam:auth', () => { if (root && root.isConnected && host && !host.hidden) draw(false); });
  addEventListener('jam:hunt-sync', () => { if (root && root.isConnected && host && !host.hidden && tab === 'hunt' && HU) huDraw(); });
  addEventListener('jam:openat', () => { const t = atTab(); if (t && t !== tab && root && root.isConnected && host && !host.hidden) { tab = t; draw(true); } });
  window.JamBook = { mount, unmount };
})();
