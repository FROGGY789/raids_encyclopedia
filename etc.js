/* 🎸 기타 — 입구 「기타」 아이콘 페이지: 다른 게시판에 안 들어가는 도우미 모음
 *   매크로(book-macro.js) · 초코보 염색(etc-dye.js) · 보물지도(tmap.js) · 날씨(gath-wx.js) · 상용구 사전(etc-phr.js) 을 그대로 붙임 · 도우미가 늘면 TABS 와 XM 에 한 줄씩 더함
 *   window.JamEtc.mount(el) / unmount() — hub.js 가 처음 누를 때 이 파일을 받아 부름 · 권한은 etc (안쪽 칸은 etc.<키> · 채집 도우미에서 옮겨 온 둘은 예전 칸 tmap · gath.wx 그대로)
 */
(() => {
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const TABS = [['macro', '🧾', '매크로', '직업별 매크로를 골라 담고, 직접 만들어 내 책에 넣어요'], ['dye', '🐤', '초코보 염색', '원하는 색을 고르면 먹일 과일과 순서를 알려 드려요'], ['tmap', '🗺️', '보물지도', '손에 든 지도를 고르면 상자가 묻힌 자리를 보여 드려요'], ['wx', '🌦️', '날씨', '물고기 · S급 · 지역 날씨가 언제 뜨는지 찾아요'], ['phr', '💬', '상용구 사전', '게임에 진짜 있는 웃긴 상용구를 모았어요']];
  const XM = { macro: ['book-macro.js', 'JamBookMacro'], dye: ['etc-dye.js', 'JamEtcDye'], tmap: ['tmap.js', 'JamTmap', (M, e) => M.mount(e, { emb: 1 })], wx: ['gath-wx.js', 'JamGathWx', wxOn], phr: ['etc-phr.js', 'JamEtcPhr'] }, PK = { tmap: 'tmap', wx: 'gath.wx' };
  // 날씨: 시각 계산은 알람 엔진(gath-alarm.js) 것을 씀 → 엔진이 오면 다시 붙임
  function wxOn(M, e) {
    e.className = 'mch jgt jet-gw'; const go = () => M.mount(e, { ICO: n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; }, ga: () => window.JamGathAlarm, mapUrl: m => 'https://v2.xivapi.com/api/asset/map/' + m });
    go(); if (!window.JamGathAlarm && window.JamHub && window.JamHub.gathAlarm) window.JamHub.gathAlarm().then(() => { if (on === 'wx' && e.isConnected) go(); }, () => {});
  }
  addEventListener('jam:gath-alarm', () => { if (on === 'wx' && window.JamGathWx) window.JamGathWx.syncAlarm(); });
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const can = k => { const A = window.JamAuth; return !(A && A.active) || A.can(PK[k] || 'etc.' + k) !== 'h'; };
  let host = null, root = null, bd = null, tab = '', on = ''; const ld = {};
  function css() {
    if (document.getElementById('jet-css')) return; const st = document.createElement('style'); st.id = 'jet-css';
    st.textContent = `
.jet-host{background:radial-gradient(60% 50% at 0% 0%,#efe9ff,transparent 70%),radial-gradient(50% 50% at 100% 10%,#e3f1ff,transparent 70%),#f6f5f8!important}
.jet{--ink:#221d3d;--sub:#6b6585;--pri:#6d4fe0;color:var(--ink);max-width:1480px;margin:0 auto;padding:78px clamp(16px,3vw,40px) 0;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:14px;line-height:20px}
.jet h1{margin:0;font:700 50px/1 'Gowun Batang',serif;letter-spacing:-.04em;white-space:nowrap}.jet .ds{margin:10px 0 0;color:var(--sub);font-size:14px;word-break:keep-all}
.jet .seg{position:relative;display:flex;width:max-content;max-width:100%;box-sizing:border-box;overflow-x:auto;scrollbar-width:none;gap:3px;margin-top:18px;padding:4px;border-radius:999px;background:#ffffff80;border:1px solid #fff;box-shadow:0 10px 30px -22px #2a2a6a}.jet .seg::-webkit-scrollbar{display:none}.jet .seg[hidden]{display:none}
.jet .seg button{all:unset;position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;box-sizing:border-box;padding:0 16px;line-height:34px;border-radius:999px;font-size:13.5px;font-weight:650;color:#4b4760;cursor:pointer;white-space:nowrap;word-break:keep-all;transition:color .25s}.jet .seg button.on{color:#fff}.jet .seg button:focus-visible{outline:2px solid var(--pri);outline-offset:1px}.jet .seg button span{font-size:14px;margin-top:-1px}
.jet .sld{position:absolute;left:0;top:4px;height:34px;border-radius:999px;background:var(--ink);box-shadow:0 8px 18px -10px var(--ink);transition:transform .25s ease,width .25s ease}@media(prefers-reduced-motion:reduce){.jet .sld{transition:none}}
.jet-b{max-width:1480px;box-sizing:border-box;margin:0 auto;padding:18px clamp(16px,3vw,40px) 70px}.jet-b .mch{min-width:0}
.jgt.jet-gw{--ink:#221d3d;--sub:#6b6585;--line:#e7e3f3;--pri:#6d4fe0;--card:#ffffffd0;color:var(--ink);max-width:none;margin:0;padding:0;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:14px;line-height:20px}.jet-gw *{box-sizing:border-box}.jet-gw button{font-family:inherit}.jet-gw .card{border:1px solid #fff;border-radius:22px;box-shadow:0 18px 44px -30px #2a2a6a88}.jet-gw h2{letter-spacing:-.02em}
.jet-gw .emp{padding:40px 20px;text-align:center;color:var(--sub);font-size:13.5px;line-height:22px}.jet-gw .emp b{display:block;color:var(--ink);font-size:15px}.jet-gw .more{all:unset;display:flex;align-items:center;justify-content:center;height:37px;margin:8px auto 4px;padding:0 18px;border-radius:999px;border:1px solid var(--line);font-size:13px;font-weight:650;cursor:pointer;width:max-content}
@media(prefers-color-scheme:dark){.jgt.jet-gw{--ink:#eceaf3;--sub:#a09cb0;--line:#34313f;--card:#1f1d28d8}.jet-gw .card{border-color:#2e2b3a}}
.jet-b .emp{margin:4px 0;padding:40px 20px;text-align:center;color:#6b6585;border-radius:18px;background:#ffffffd0;font:500 14px/20px "Pretendard Variable",Pretendard,system-ui,sans-serif;word-break:keep-all}.jet-b .emp button{all:unset;display:inline-flex;align-items:center;justify-content:center;height:32px;box-sizing:border-box;margin-top:10px;padding:1px 14px 0;line-height:32px;border-radius:999px;background:#221d3d;color:#fff;font-weight:700;cursor:pointer;white-space:nowrap}
@media(max-width:760px){.jet{padding-top:70px}.jet h1{font-size:38px}}
@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) .jet-host{background:radial-gradient(60% 50% at 0% 0%,#231d3a,transparent 70%),radial-gradient(50% 50% at 100% 10%,#16233a,transparent 70%),#15141b!important}:root:not([data-theme="light"]) .jet{--ink:#eceaf3;--sub:#a39fb8}:root:not([data-theme="light"]) .jet .seg{background:#ffffff14;border-color:#ffffff1f}:root:not([data-theme="light"]) .jet .seg button{color:#c9c5da}:root:not([data-theme="light"]) .jet .seg button.on{color:#15141b}:root:not([data-theme="light"]) .jet-b .emp{background:#ffffff12;color:#a39fb8}}`;
    document.head.appendChild(st);
  }
  const load = f => ld[f] || (ld[f] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './' + f + '?v=' + VER; s.onload = ok; s.onerror = () => { delete ld[f]; s.remove(); no(); }; document.head.appendChild(s); }));
  function off() { if (!on) return; const M = window[XM[on][1]]; on = ''; if (M && M.unmount) try { M.unmount(); } catch (e) {} }
  let pos = null;
  function slide() {
    const g = root.querySelector('.seg'), b = g.querySelector('button.on'), k = g.querySelector('.sld'); if (!b || !b.offsetWidth) return; const to = [b.offsetLeft, b.offsetWidth], put = p => { k.style.transform = `translateX(${p[0]}px)`; k.style.width = p[1] + 'px'; };
    k.style.transition = 'none'; put(pos || to); void k.offsetWidth; k.style.transition = ''; put(to); pos = to; if (g.scrollWidth > g.clientWidth) g.scrollLeft = b.offsetLeft - (g.clientWidth - b.offsetWidth) / 2; // 폰: 고른 탭이 잘리지 않게
  }
  function draw() {
    if (!root) return; const L = TABS.filter(t => can(t[0])); if (!L.some(t => t[0] === tab)) tab = L.length ? L[0][0] : '';
    const T = L.find(t => t[0] === tab); root.querySelector('.ds').textContent = T ? T[3] : '';
    const g = root.querySelector('.seg'); g.hidden = L.length < 2; g.innerHTML = '<i class="sld" aria-hidden="true"></i>' + L.map(([k, e, t]) => `<button type="button" role="tab" data-et="${k}" class="${k === tab ? 'on' : ''}" aria-selected="${k === tab}"><span>${e}</span>${t}</button>`).join(''); slide();
    if (!T) { off(); bd.innerHTML = '<div class="emp">지금 볼 수 있는 것이 없어요.</div>'; return; }
    if (on === tab && bd.firstElementChild && bd.firstElementChild.isConnected) return; off(); const [f, n] = XM[tab], k = tab;
    if (window[n]) { on = k; bd.innerHTML = ''; const e = document.createElement('div'); e.className = 'mch'; bd.appendChild(e); XM[k][2] ? XM[k][2](window[n], e) : window[n].mount(e); return; }
    bd.innerHTML = '<div class="emp">불러오는 중이에요…</div>'; load(f).then(() => { if (root && tab === k) draw(); }, () => { if (root && tab === k) bd.innerHTML = '<div class="emp">불러오지 못했어요.<br><button type="button" data-re="1">다시 받기</button></div>'; });
  }
  function click(e) {
    const b = e.target.closest('[data-et],[data-re]'); if (!b) return; if (b.dataset.et) { if (tab === b.dataset.et) return; tab = b.dataset.et; try { localStorage.setItem('jamkeon.etc.tab', tab); } catch (x) {} } draw();
  }
  // 바로 가기 (JamHub.open('etc', { tab, … })): 탭만 맞추고 안쪽은 붙인 화면이 이어서 엶
  function openAt() { const o = window.JamOpenAt; if (!o || o.k !== 'etc' || !root || !XM[o.tab]) return; if (Object.keys(o).length < 3) window.JamOpenAt = null; if (tab !== o.tab) { tab = o.tab; draw(); } }
  function mount(el) {
    css(); if (!tab) try { tab = localStorage.getItem('jamkeon.etc.tab') || ''; } catch (e) {}
    host = el; host.innerHTML = '<div class="jet"><h1>기타</h1><p class="ds"></p><div class="seg" role="tablist" aria-label="도우미" hidden></div></div><div class="jet-b"></div>'; root = host.firstChild; bd = host.lastChild; pos = null; on = '';
    host.addEventListener('click', click); addEventListener('jam:openat', openAt); const o = window.JamOpenAt; if (o && o.k === 'etc' && XM[o.tab]) { tab = o.tab; if (Object.keys(o).length < 3) window.JamOpenAt = null; } draw();
  }
  function unmount() { if (!host) return; off(); host.removeEventListener('click', click); removeEventListener('jam:openat', openAt); host.innerHTML = ''; host = root = bd = null; }
  window.JamEtc = { mount, unmount };
})();
