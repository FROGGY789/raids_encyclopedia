/* 📒 수첩 — 입구 「수첩」 아이콘 페이지
 *   지금은 탐험수첩 하나 (gath-sslog.js 를 그대로 붙임) · 나중에 다른 수첩(제작수첩 등)을 탭으로 더함
 *   window.JamBook.mount(el) — hub.js 가 처음 누를 때 이 파일을 받아 부름
 *   본 곳 체크 · 알람은 채집 도우미와 같은 알람 엔진(gath-alarm.js)으로 · 계정 저장은 /api/gath 의 s (권한 book.sync)
 */
(() => {
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const MAPURL = m => 'https://v2.xivapi.com/api/asset/map/' + m;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtC = v => Number(v).toFixed(1);
  const pct = (v, z) => (v - 1) * (z.sf || 100) / 100 / 41 * 100;
  const TABS = [['sslog', '📘', '탐험수첩']];
  const AU = () => !!(window.JamAuth && window.JamAuth.on && window.JamAuth.on());
  const tabOk = k => !AU() || !window.JamAuth.ready || window.JamAuth.can('book.' + k) !== 'h';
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
.jbk .seg button{all:unset;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;box-sizing:border-box;padding:1.5px 16px 0;line-height:1;border-radius:999px;font-size:13.5px;font-weight:650;color:#4b4760;cursor:pointer;white-space:nowrap;word-break:keep-all;transition:background .25s,color .25s}
.jbk .seg button.on{background:var(--ink);color:#fff;box-shadow:0 8px 18px -10px var(--ink)}
.jbk .seg button:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jbk .seg button span{font-size:14px;margin-top:-1px}
.jbk .bd.in{animation:jbkIn .45s cubic-bezier(.2,1,.3,1)}
@keyframes jbkIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.jbk .emp{padding:40px 20px;text-align:center;color:var(--sub);border-radius:18px;background:var(--card);border:1px solid #fff}
.jbk .emp b{display:block;color:var(--ink);font-size:15px;margin-bottom:6px}
.jbk .emp button{all:unset;display:inline-flex;align-items:center;justify-content:center;height:32px;box-sizing:border-box;padding:1.5px 14px 0;line-height:1;margin-top:10px;border-radius:999px;background:var(--ink);color:#fff;font-weight:700;cursor:pointer}
.jbk .toast{position:fixed;left:50%;bottom:26px;z-index:120;transform:translate(-50%,20px);opacity:0;pointer-events:none;display:inline-flex;align-items:center;height:40px;box-sizing:border-box;padding:1.5px 18px 0;line-height:1;border-radius:999px;background:linear-gradient(180deg,#fffffff0,#eaf3ffe0);border:1px solid #fff;box-shadow:0 10px 26px rgba(30,60,140,.2);font-size:13px;font-weight:700;white-space:nowrap;transition:opacity .25s,transform .25s}
.jbk .toast.on{opacity:1;transform:translate(-50%,0)}
.jbk .map{position:relative;aspect-ratio:1;border-radius:16px;overflow:hidden;background:#d9d2bd linear-gradient(110deg,#d9d2bd 30%,#e9e3d0 50%,#d9d2bd 70%) 0 0/250% 100%}
.jbk .map.ld{animation:jbkSh 1.4s linear infinite}
.jbk .mi{position:absolute;inset:0;transition:transform .45s cubic-bezier(.3,.9,.3,1)}
.jbk .map img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .35s}
.jbk .map img.ok{opacity:1}
.jbk .map svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.jbk .map text{font-weight:800;font-size:calc(2.9px / var(--z,1));paint-order:stroke;stroke:#fff;stroke-width:calc(.9px / var(--z,1));stroke-linejoin:round;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif}
.jbk .map .pu{transform-box:fill-box;transform-origin:center;animation:jbkPu 1.8s ease-out infinite}
.jbk .mmsg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:13px;font-weight:650;color:#6b5a32}
.jbk .mlb{position:absolute;left:10px;bottom:10px;display:inline-flex;align-items:center;height:28px;box-sizing:border-box;padding:1px 12px 0;line-height:1;border-radius:999px;background:#ffffffde;font-size:12px;font-weight:700;white-space:nowrap;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.jbk .zb{all:unset;position:absolute;right:10px;bottom:10px;display:inline-flex;align-items:center;justify-content:center;height:28px;box-sizing:border-box;padding:1px 12px 0;line-height:1;border-radius:999px;background:#ffffffde;border:1px solid #fff;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.jbk .zb:focus-visible{outline:2px solid var(--pri)}
@keyframes jbkSh{to{background-position:-250% 0}}
@keyframes jbkPu{from{transform:scale(.6);opacity:.9}to{transform:scale(2.2);opacity:0}}
@media(max-width:760px){.jbk{padding:70px 16px 60px}.jbk h1{font-size:38px}}
@media(prefers-color-scheme:dark){
.jbk-host{background:radial-gradient(60% 50% at 0% 0%,#2a2347,transparent 70%),radial-gradient(50% 50% at 100% 10%,#1d2d3f,transparent 70%),#15141b!important}
.jbk{--ink:#eceaf3;--sub:#a09cb0;--line:#34313f;--card:#1f1d28d8;--okb:#173a28}
.jbk .seg{background:#1f1d2880;border-color:#34313f}.jbk .seg button{color:#c9c5d8}.jbk .seg button.on{background:#eceaf3;color:#15141b}
.jbk .emp{border-color:#34313f}.jbk .emp button{background:#eceaf3;color:#15141b}
.jbk .toast{background:#2a2734f0;border-color:#3a3650}
.jbk .mlb,.jbk .zb{background:#1f1d28de;border-color:#3a3650;color:var(--ink)}
}`;
    document.head.appendChild(st);
  }

  /* ---------- 지도 (채집 도우미 지도와 같은 모양) ---------- */
  function mapBox(z, o) {
    const C = o.C || ['#6d4fe0', 'rgba(109,79,224,.3)', '#4a34b0'], rr = o.rr || 2.6, ae = o.ae;
    const nx = pct(o.x, z), ny = pct(o.y, z), ax = ae ? pct(ae.x, z) : 0, ay = ae ? pct(ae.y, z) : 0;
    const lbl = (x, y, t, c, anc) => `<text x="${x}" y="${y}" text-anchor="${anc}" fill="${c}">${esc(t)}</text>`;
    const left = nx > 70 ? 'end' : nx < 30 ? 'start' : 'middle';
    return `<div class="map ld" style="--z:1"><div class="mi" style="transform-origin:${nx}% ${ny}%"><img alt="${esc(z.ko)} 지도" src="${MAPURL(z.map)}"><svg viewBox="0 0 100 100" aria-hidden="true">
        ${ae ? `<path d="M${ax} ${ay} L${nx} ${ny}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke"/><path d="M${ax} ${ay} L${nx} ${ny}" stroke="#221d3d" stroke-width="1.6" fill="none" stroke-dasharray="1 5" stroke-linecap="round" vector-effect="non-scaling-stroke"/>` : ''}
        <circle class="pu" cx="${nx}" cy="${ny}" r="2.6" fill="none" stroke="${C[0]}" stroke-width="2" vector-effect="non-scaling-stroke"/>
        <circle cx="${nx}" cy="${ny}" r="${rr}" fill="${C[1]}" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/><circle cx="${nx}" cy="${ny}" r=".75" fill="${C[0]}" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke"/>
        ${ae ? `<circle cx="${ax}" cy="${ay}" r="1.5" fill="#2f7fe4" stroke="#fff" stroke-width="1.6" vector-effect="non-scaling-stroke"/>${lbl(ax, ay - 2.6, ae.ko, '#1c4f9c', 'middle')}` : ''}
        ${lbl(nx, ny + (ny > 90 ? -rr - 1.4 : rr + 3.6), o.label || '', C[2], left)}</svg></div>
        <span class="mmsg">지도 불러오는 중…</span><span class="mlb">${esc(z.ko)} · X ${fmtC(o.x)} Y ${fmtC(o.y)}</span><button type="button" class="zb" data-zoom aria-pressed="false">확대</button></div>`;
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
    root.innerHTML = `<header class="hd"><div><h1>📒 수첩</h1><p>탐험수첩 · 언제 어디서 볼 수 있는지 · 본 곳 체크 · 알람</p></div>
      <div class="seg" role="tablist" aria-label="수첩">${TABS.map(([k, e, t]) => `<button type="button" role="tab" data-bt="${k}"><span aria-hidden="true">${e}</span>${t}</button>`).join('')}</div></header>
      <div class="bd"></div><div class="toast" role="status" aria-live="polite"></div>`;
    body = root.querySelector('.bd');
    root.addEventListener('click', e => {
      const t = e.target;
      const bt = t.closest('[data-bt]'); if (bt) { if (bt.dataset.bt !== tab) { tab = bt.dataset.bt; draw(true); } return; }
      if (t.closest('[data-bkretry]')) { draw(true); return; }
      const zb = t.closest('[data-zoom]');
      if (zb) { const mp = zb.closest('.map'), on = zb.getAttribute('aria-pressed') !== 'true', zz = on ? 2.4 : 1; zb.setAttribute('aria-pressed', on); zb.textContent = on ? '전체 지도' : '확대'; mp.style.setProperty('--z', zz); mp.querySelector('.mi').style.transform = on ? `scale(${zz})` : ''; }
    });
  }
  function draw(anim) {
    if (!TABS.some(([k]) => k === tab && tabOk(k))) { const f = TABS.find(([k]) => tabOk(k)); tab = f ? f[0] : ''; }
    root.querySelectorAll('[data-bt]').forEach(b => { b.hidden = !tabOk(b.dataset.bt); b.classList.toggle('on', b.dataset.bt === tab); b.setAttribute('aria-selected', b.dataset.bt === tab); });
    if (!tab) { body.innerHTML = '<div class="emp"><b>볼 수 있는 수첩이 없어요</b>관리자에게 권한을 받아 주세요.</div>'; return; }
    if (tab === 'sslog') {
      if (!SS) { body.innerHTML = '<div class="emp">탐험수첩 불러오는 중…</div>'; loadSS().then(() => draw(anim), e => { body.innerHTML = `<div class="emp"><b>탐험수첩을 못 불러왔어요</b>${esc(e.message)}<br><button type="button" data-bkretry>다시 시도</button></div>`; }); return; }
      SS.mount(body, { ICO, ga: () => GA, toast, mapBox, wireMap, esc, VER });
    }
    if (anim) { body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); }
  }
  function mount(el, o) {
    css(); if (o && o.tab) tab = o.tab;
    if (host !== el || !root || !root.isConnected) { host = el; host.classList.add('jbk-host'); shell(); }
    draw(true);
    if (!GA) loadGA().then(() => { if (root && root.isConnected && tab === 'sslog') draw(false); }, () => {});
  }
  function unmount() { if (SS && SS.unmount) SS.unmount(); }
  addEventListener('jam:auth', () => { if (root && root.isConnected && host && !host.hidden) draw(false); });
  window.JamBook = { mount, unmount };
})();
