/* 실시간 연결 (서버: live/ · Cloudflare Durable Objects)
 *  window.JamLive.open('/make', { on(메시지), up(), down(이어져 있었나) }) → { send(값), close() } — 끊기면 알아서 다시 이음
 *  + 접속 중인 사람: 누구나 조용히 /lobby 에 붙고(별명 · 보고 있는 화면 이름만), 명단은 주인 화면 왼쪽 아래 「지금 N명」 에만 뜸
 *  서버 주소를 비우면 전부 꺼짐 */
(function () {
  'use strict';
  const URL0 = 'https://jamkeon-live.cyl7013.workers.dev';
  const BASE = String(window.JAM_LIVE_URL != null ? window.JAM_LIVE_URL : URL0).trim().replace(/\/+$/, '').replace(/^http/, 'ws');
  const tok = () => { try { return (JSON.parse(localStorage.getItem('jamkeon.auth') || 'null') || {}).t || ''; } catch (e) { return ''; } };
  function open(path, h) {
    let ws = null, dead = false, n = 0, was = false, t = 0, pt = 0, seen = 0;
    const later = () => { clearTimeout(t); if (!dead) t = setTimeout(go, Math.min(30000, 800 * Math.pow(1.8, n++)) * (0.8 + Math.random() * 0.4)); };
    const off = w => { if (w !== ws) return; ws = null; clearInterval(pt); const b = was; was = false; if (!dead) { try { h.down(b); } catch (e) { console.error(e); } if (b) n = 0; later(); } };
    function go() {
      clearTimeout(t); if (dead || ws) return; const k = tok(); let w;
      try { w = ws = new WebSocket(BASE + path, k ? ['jam', k] : ['jam']); } catch (e) { ws = null; return later(); }
      const lim = setTimeout(() => { if (w === ws && w.readyState !== 1) { try { w.close(); } catch (e) {} off(w); } }, 12000);
      w.onopen = () => { clearTimeout(lim); seen = Date.now(); if (h.up) h.up(); };
      w.onmessage = e => { if (w !== ws) return; seen = Date.now(); if (!was) { was = true; n = 0; } if (e.data === 'pong') return; let j; try { j = JSON.parse(e.data); } catch (x) { return; } try { h.on(j); } catch (x) { console.error(x); } };
      w.onclose = () => { clearTimeout(lim); off(w); };
      clearInterval(pt); pt = setInterval(() => { if (w !== ws || w.readyState !== 1) return; if (Date.now() - seen > 75000) { try { w.close(); } catch (e) {} off(w); return; } try { w.send('ping'); } catch (e) {} }, 30000);
    }
    const wake = () => { if (!document.hidden && !ws && !dead) { n = 0; go(); } };
    addEventListener('online', wake); document.addEventListener('visibilitychange', wake); go();
    return { send: o => { if (ws && ws.readyState === 1) { try { ws.send(JSON.stringify(o)); return true; } catch (e) {} } return false; },
      close: () => { dead = true; clearTimeout(t); clearInterval(pt); removeEventListener('online', wake); document.removeEventListener('visibilitychange', wake); const w = ws; ws = null; if (w) try { w.close(); } catch (e) {} } };
  }
  if (!BASE || typeof WebSocket === 'undefined') return;


  /* ---------- 접속 중인 사람 ---------- */
  const NM = { hub: '입구', notes: '공략일지', review: '공격대', board: '공격대', market: '장터', gath: '채집 도우미', tmap: '보물지도', ach: '업적', book: '수첩', mob: '마물', sub: '잠수함', quest: '퀘스트', gear: '직업', field: '특수필드', hw: '숙제', album: '연말 앨범' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const COL = ['#6d4fe0', '#c8466f', '#14806a', '#a8620c', '#2b6cb8', '#a344b8', '#4f7a1c', '#b8481f', '#0f7f96', '#7a5a45'];
  window.JamLive = { open, color: i => COL[i % COL.length] };
  let lob = null, page = 'hub', key = null, okd = false, fails = 0, who = [], skew = 0, box = null, on = false, tm = 0;
  const A = () => window.JamAuth, owner = () => !!(A() && A().active && A().isOwner && A().isOwner());
  // 화면 이름 · 고른 탭 (예: 잠수함 · 시세)
  function where() {
    let s = NM[page] || '공략일지'; const HO = { sub: '.jsb-host', quest: '.jqs-host', gear: '.jgr-host', field: '.jfd-host', hw: '.jhw-host' }[page], e = HO && document.querySelector(HO + ' [role="tab"][aria-selected="true"]');
    if (e) { const t = e.textContent.replace(/[^\p{L}\p{N}· ()]/gu, '').trim(); if (t && t.length < 14) s += ' · ' + t; }
    return s;
  }
  const tell = () => { if (lob && okd) lob.send({ t: 'at', s: where(), h: document.hidden ? 1 : 0 }); };
  const soon = () => { clearTimeout(tm); tm = setTimeout(tell, 500); };
  function join() {
    const k = tok(); if (lob && k === key) return; if (lob) lob.close(); key = k; okd = false; who = []; draw();
    lob = open('/lobby', { up() { okd = true; fails = 0; soon(); }, on(j) { if (j.t === 'who') { skew = Date.now() - j.now; who = j.who; draw(); } }, down(was) { if (was) { who = []; draw(); return; } if (!okd && ++fails >= 3) { lob.close(); lob = null; key = null; } } }); // 서버가 아직 없으면 세 번 해 보고 그만
  }
  const ago = t => { const m = Math.floor((Date.now() - skew - t) / 60000); return m < 1 ? '방금 들어옴' : m < 60 ? m + '분째' : Math.floor(m / 60) + '시간째'; };
  function css() {
    const s = document.createElement('style'); s.textContent = `
.jlv{position:fixed;left:16px;bottom:16px;z-index:2147480000;font:400 14px/20px "Pretendard Variable",Pretendard,system-ui,sans-serif;color:#221d3d;font-variant-numeric:tabular-nums}
.jlv button{font:inherit;color:inherit;border:0;cursor:pointer}.jlv .bt{display:inline-flex;align-items:center;justify-content:center;gap:7px;box-sizing:border-box;height:34px;line-height:34px;padding:1.5px 14px 0 12px;border-radius:999px;background:#fffffff2;box-shadow:0 4px 18px #2a215033,0 0 0 1px #2a215012;font-weight:600;font-size:13px;white-space:nowrap}
.jlv .bt:hover{background:#fff}.jlv button:focus-visible{outline:2px solid #6d4fe0;outline-offset:2px}.jlv .bt i{width:9px;height:9px;border-radius:50%;background:#1fbf78;margin-top:-1.5px}
.jlv .pn{position:absolute;left:0;bottom:44px;box-sizing:border-box;width:min(300px,calc(100vw - 32px));max-height:min(420px,60vh);overflow:auto;background:#fff;border-radius:16px;box-shadow:0 14px 44px #2a215040;padding:6px 14px}
.jlv .rw{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid #ece8f6;white-space:nowrap}.jlv .rw:first-child{border-top:0}.jlv .rw .t{min-width:0;flex:1}.jlv .rw b{display:block;font-weight:600;line-height:19px;overflow:hidden;text-overflow:ellipsis}.jlv .rw small{display:block;font-size:12.5px;line-height:17px;color:#6b6585;overflow:hidden;text-overflow:ellipsis}.jlv .rw em{font-style:normal;font-size:12.5px;color:#6b6585}
.jlv .av{width:30px;height:30px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;padding-top:1px;background:var(--c);color:#fff;font-weight:700;font-size:13px;line-height:30px;flex:none}.jlv .rw.z{opacity:.55}
@media(prefers-color-scheme:dark){.jlv{color:#eceaf3}.jlv .bt{background:#2a2734f2;box-shadow:0 4px 18px #0006,0 0 0 1px #ffffff1c}.jlv .bt:hover{background:#34303f}.jlv .pn{background:#1f1d28}.jlv .rw{border-color:#383444}.jlv .rw small,.jlv .rw em{color:#a7a2b8}}
body:has(.fbppt,.fbrp,.jdpp,.jlec,.jgl,.tppt) .jlv{display:none}
@media(max-width:760px){.jlv{left:10px;bottom:8px}.jlv .bt{height:30px;line-height:30px;padding:1px 11px 0 9px;font-size:13px}.jlv .pn{bottom:38px}}
@media print{.jlv{display:none}}`; document.head.appendChild(s);
  }
  function draw() {
    if (!owner() || !who.length) { if (box) box.hidden = true; return; }
    if (!box) { css(); box = document.createElement('div'); box.className = 'jlv'; box.addEventListener('click', e => { if (e.target.closest('.bt')) { on = !on; draw(); } }); document.addEventListener('click', e => { if (on && !e.composedPath().includes(box)) { on = false; draw(); } }); document.addEventListener('keydown', e => { if (on && e.key === 'Escape') { on = false; draw(); } }); document.body.appendChild(box); }
    box.hidden = false;
    const U = new Map(), G = []; who.forEach(x => { if (!x.i) return G.push(x); const u = U.get(x.i); if (!u) U.set(x.i, Object.assign({}, x)); else { if (u.h && !x.h) { u.s = x.s; u.h = 0; } u.t = Math.min(u.t, x.t); } }); // 창을 여러 개 켜면 한 사람으로
    const L = [...U.values()].sort((a, b) => a.h - b.h || a.t - b.t), n = L.length + G.length, me = A().user && A().user.id, sc = document.activeElement && box.contains(document.activeElement), top = (box.querySelector('.pn') || {}).scrollTop || 0;
    box.innerHTML = `${on ? `<div class="pn" role="dialog" aria-label="접속 중인 사람">${L.map(x => `<div class="rw${x.h ? ' z' : ''}"><span class="av" style="--c:${COL[x.i % COL.length]}">${esc([...x.n][0] || '?')}</span><span class="t"><b>${esc(x.n)}${x.i === me ? ' (나)' : ''}</b><small>${x.h ? '다른 창 보는 중' : esc(x.s) || '들어오는 중'}</small></span><em>${ago(x.t)}</em></div>`).join('')}${G.length ? `<div class="rw"><span class="av" style="--c:#8a86a0">${G.length}</span><span class="t"><b>로그인 안 한 손님</b><small>${esc([...new Set(G.map(x => x.s).filter(Boolean))].slice(0, 3).join(', '))}</small></span></div>` : ''}</div>` : ''}<button type="button" class="bt" aria-expanded="${on}"><i></i>지금 ${n}명</button>`;
    if (sc) box.querySelector('.bt').focus({ preventScroll: true }); if (on && top) box.querySelector('.pn').scrollTop = top;
  }
  addEventListener('jam:page', e => { page = e.detail.k; soon(); draw(); }); addEventListener('jam:auth', () => { fails = 0; join(); draw(); });
  document.addEventListener('visibilitychange', soon); document.addEventListener('click', soon, true); setInterval(() => { if (on) draw(); }, 30000);
  setTimeout(join, 3500);
})();
