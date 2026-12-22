/* tour.js — 🧭 처음 안내 (오른쪽 체크리스트) · ❓ 버튼 = 체크리스트 열기/접기
 * 알람(.jbp) · 숙제(.jhw-panel) 창이 열리면 서랍이 그 왼쪽으로 비켜남 (자리가 모자라면 오른쪽으로 밀려남)
 *
 * hub.js 가 입구를 만든 뒤 window.JamTour.init(api) 를 부름
 *   api.go(k)     — 그 페이지로 이동 (권한 검사는 hub.js 가 함)
 *   api.card(k)   — 입구 단축바의 그 아이콘 (숨겨졌으면 null)
 * hub.js 가 알려 줌: JamTour.seen(k) (페이지를 열 때 · 알람 열 때 'bell') · JamTour.place(right, onHub)
 * 저장: 이 브라우저에만 (localStorage 'jamkeon.tour' = { d: {할 일: 1}, x: 그만 보기, c: 접음 })
 * 권한: 누구나 (안내만 보여 주고 아무것도 바꾸지 않음 · 각 페이지 권한은 api.card 가 숨김으로 따름)
 */
(function () {
  'use strict';
  const KEY = 'jamkeon.tour';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rd = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (e) { return {}; } };
  let SIM = null; // 관리자 「처음 안내 체험」 중이면 원래 기록을 여기 맡겨 두고 아무것도 저장 안 함
  const wr = v => { if (SIM) return; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
  // 할 일 (페이지 키 · 제목 · 설명) — 권한 없어서 아이콘이 숨겨진 페이지는 빠짐
  const TODO = [
    ['notes', '공략일지에서 공략 하나 보기', '3D 장면으로 기믹 순서를 봐요'],
    ['review', '공격대에서 지난 트라이 보기', '다시보기 · 피드백 · 기록'],
    ['gath', '채집 도우미 열어 보기', '시간 맞춰 나오는 채집물 · 물고기'],
    ['hw', '내 숙제 고르기', '일일 · 주간 숙제만 모아 봐요'],
    ['bell', '🔔 내 알람 열어 보기', '오른쪽 위 종 모양 버튼'],
  ];
  let A = null, S = rd(); if (S.c == null && innerWidth <= 560) S.c = 1; let dr = null, tab = null, toast = null, qb = null, onHub = false, offOpen = false, away = false, dgT = 0;

  function css() {
    if (document.getElementById('jtour-css')) return;
    const st = document.createElement('style'); st.id = 'jtour-css';
    st.textContent = `
.jtr,.jtr-tab,.jtr-toast,.jtr-q,.jtr-sim{font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;-webkit-font-smoothing:antialiased}.jtr{position:fixed;top:64px;right:14px;width:340px;max-height:calc(100vh - 240px);border-radius:18px;max-width:calc(100vw - 28px);z-index:69;background:rgba(255,255,255,.95);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:0 16px 44px rgba(0,0,0,.3);padding:22px 20px 14px;box-sizing:border-box;display:flex;flex-direction:column;color:#24212e;transform:translateX(0);transition:transform .38s cubic-bezier(.2,.8,.2,1),right .38s cubic-bezier(.2,.8,.2,1),opacity .3s ease}
.jtr.off,.jtr.away{transform:translateX(calc(100% + 30px))}.jtr.away{opacity:0;pointer-events:none}
.jtr h3{margin:0;font-size:20px;font-weight:800;white-space:nowrap}
.jtr .sub{color:#6b6878;font-size:13.5px;margin:6px 0 14px;line-height:1.5}
.jtr .x{position:absolute;top:16px;right:14px;width:32px;height:32px;border-radius:50%;border:0;background:#f0eff5;color:#555;font-size:15px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.jtr .bar{height:10px;border-radius:5px;background:#ecebf3;overflow:hidden}
.jtr .bar i{display:block;height:100%;background:linear-gradient(90deg,#8fd0ff,#6d4fe0);border-radius:5px;transition:width .6s cubic-bezier(.2,.8,.2,1)}
.jtr .cnt{font-size:13px;color:#6d4fe0;font-weight:800;margin:6px 0 12px;white-space:nowrap}
.jtr .ls{flex:1 1 auto;min-height:0;overflow:auto;margin:0 -4px;padding:0 4px}
.jtr .it{display:flex;align-items:center;gap:12px;padding:11px 12px;border-radius:14px;margin-bottom:8px;background:#f6f5fa;border:2px solid transparent;transition:background .2s,border-color .2s}
.jtr .it:hover{border-color:#cfc6f5}
.jtr .ck{width:24px;height:24px;border-radius:50%;border:2px solid #c9c6d6;flex:none;display:inline-flex;align-items:center;justify-content:center;color:#fff;font-size:13px;box-sizing:border-box;transition:background .3s,border-color .3s}
.jtr .it.ok .ck{background:#3fb37f;border-color:#3fb37f}
.jtr .tx{flex:1;min-width:0}
.jtr .tx b{display:block;font-size:14.5px;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;background:linear-gradient(currentColor,currentColor) 0 55%/0 1.5px no-repeat;transition:background-size .45s ease,color .3s}
.jtr .it.ok .tx b{background-size:100% 1.5px;color:#a19eae}
.jtr .tx small{display:block;color:#7a7787;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jtr .go{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:1.5px 10px 0;border-radius:11px;border:0;font:inherit;font-size:12px;font-weight:700;white-space:nowrap;background:#6d4fe0;color:#fff;cursor:pointer;flex:none}
.jtr .it.ok .go{background:#e4e2ee;color:#77748a;padding-top:0}
.jtr .ft{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;font-size:12px;color:#9693a3}
.jtr .ft button{border:0;background:none;color:#8a87a0;font:inherit;font-size:12.5px;cursor:pointer;text-decoration:underline;padding:4px}
.jtr .done{margin:4px 0 10px;padding:12px 14px;border-radius:14px;background:#eaf7f0;color:#237a52;font-weight:700;font-size:14px}
.jtr-tab{position:fixed;right:0;top:120px;z-index:68;border:0;cursor:pointer;background:#6d4fe0;color:#fff;font-weight:800;font-size:13.5px;padding:12px 9px;border-radius:12px 0 0 12px;writing-mode:vertical-rl;letter-spacing:1px;box-shadow:-4px 4px 16px rgba(0,0,0,.25);white-space:nowrap;transition:transform .25s ease}
.jtr-tab:hover{transform:translateX(-3px)}.jtr-tab small{display:block;margin-top:6px;font-size:11.5px;opacity:.85;letter-spacing:0}
.jtr-toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,12px);opacity:0;z-index:73;padding:12px 18px;border-radius:14px;background:#2b2550;color:#fff;font-weight:700;font-size:14px;box-shadow:0 8px 24px rgba(0,0,0,.3);white-space:nowrap;word-break:keep-all;transition:opacity .3s ease,transform .3s ease;pointer-events:none}
.jtr-toast.on{opacity:1;transform:translate(-50%,0)}
.jtr-tab[hidden],.jtr-q[hidden],.jtr[hidden]{display:none}
.jtr-q{position:fixed;top:14px;z-index:70;display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;box-sizing:border-box;padding:0;border-radius:50%;border:1px solid rgba(255,255,255,.85);background:rgba(255,255,255,.62);color:#2b2550;font:inherit;font-size:17px;font-weight:900;line-height:1;cursor:pointer;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 4px 14px rgba(0,0,0,.18)}
.jtr-q:hover{background:rgba(255,255,255,.85)}.jtr-q:active{transform:scale(.94)}.jtr-q:focus-visible{outline:2px solid #6d4fe0;outline-offset:2px}
.jh-card.jtr-hl{box-shadow:0 0 0 3px #8fd0ff,0 0 22px 6px rgba(143,208,255,.75)!important;border-radius:22px}
@media (prefers-color-scheme:dark){.jtr{background:rgba(30,28,40,.95);color:#eceaf4}.jtr .sub,.jtr .tx small{color:#a9a6b8}.jtr .it{background:#2a2836}.jtr .x{background:#3a3848;color:#ddd}.jtr .bar{background:#3a3848}.jtr .it.ok .tx b{color:#7f7c90}.jtr .it.ok .go{background:#3a3848;color:#a9a6b8}.jtr .done{background:#1f3a2d;color:#8fe0b6}}
.jtr-sim{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:72;display:flex;align-items:center;gap:10px;padding:8px 8px 8px 16px;border-radius:14px;background:#2b2550;color:#fff;font-weight:700;font-size:13.5px;white-space:nowrap;box-shadow:0 10px 30px rgba(0,0,0,.35)}
.jtr-sim button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:1.5px 10px 0;border-radius:11px;border:0;font:inherit;font-size:12px;font-weight:700;white-space:nowrap;background:#ffcf4a;color:#2b2550;cursor:pointer}
@media (max-width:560px){.jtr-tab{top:auto;bottom:140px}.jtr{max-height:calc(100vh - 120px)}.jtr-toast{white-space:normal;width:calc(100vw - 40px)}}
@media (prefers-reduced-motion:reduce){.jtr,.jtr .bar i,.jtr .tx b{transition:none}}`;
    document.head.appendChild(st);
  }

  // 공격대 줄은 공대원 · 공대장 · 주인에게만 (로그인 안 했거나 공대 소속이 없으면 목록에서 빠지고 전체 개수도 줄어요)
  const inSquad = () => { const J = window.JamAuth; return !!(J && J.ready && (J.isOwner && J.isOwner() || Object.keys(J.squads ? J.squads() : {}).length)); };
  // 첫 화면 밖에서는 입구 아이콘이 안 보여 목록이 줄어들므로, 첫 화면에서 본 목록을 그대로 씀
  let lastL = null;
  const list = () => { const L = TODO.filter(([k]) => (k !== 'review' || inSquad()) && (k === 'bell' || (A && A.card(k)))); if (onHub || !lastL || L.length > lastL.length) lastL = L; return lastL; };
  const doneN = L => L.filter(([k]) => S.d && S.d[k]).length;
  function drawDr() {
    if (!dr) return;
    const L = list(), n = doneN(L), all = n >= L.length;
    dr.innerHTML = `<button type="button" class="x" aria-label="안내 접기">✕</button>
      <h3>🧭 처음 오셨나요?</h3><div class="sub">이것만 해 보면 사이트를 거의 다 쓸 수 있어요.</div>
      <div class="bar"><i style="width:${L.length ? Math.round(n / L.length * 100) : 0}%"></i></div><div class="cnt">${n} / ${L.length} 완료</div>
      ${all ? '<div class="done">🎉 다 해 봤어요! 다시 보고 싶으면 첫 화면 오른쪽 위 ❓를 눌러 주세요.</div>' : ''}
      <div class="ls">${L.map(([k, t, s]) => `<div class="it${S.d && S.d[k] ? ' ok' : ''}" data-k="${k}"><span class="ck" aria-hidden="true">${S.d && S.d[k] ? '✓' : ''}</span><div class="tx"><b>${esc(t)}</b><small>${esc(s)}</small></div><button type="button" class="go" data-go="${k}">${S.d && S.d[k] ? '다시 보기' : '해 보기'}</button></div>`).join('')}</div>
      <div class="ft"><span>이 브라우저에만 저장돼요</span><button type="button" data-stop="1">그만 보기</button></div>`;
  }
  // 다 끝내기 전에는 어느 화면에서든 오른쪽 보라색 탭으로 남음 (첫 화면 밖에서는 접힌 채로 시작) · 다 끝내면 첫 화면의 ❓로만
  const allDone = () => { const L = list(); return doneN(L) >= L.length; };
  function vis() {
    const all = allDone(), want = !S.x && (onHub || !all), coll = !!S.c || (!onHub && !offOpen);
    if (dr) { dr.hidden = !want; dr.classList.toggle('off', coll); dr.classList.toggle('away', away && !coll); }
    if (tab) tab.hidden = !want || !coll || all;
    if (qb) qb.setAttribute('aria-expanded', String(want && !coll));
    clearInterval(dgT); if (want && !coll) { dgT = setInterval(dodge, 300); dodge(); }
  }
  const closeDr = () => { if (onHub) { S.c = 1; wr(S); } else offOpen = false; vis(); };
  function say(msg) {
    if (!toast) { toast = document.createElement('div'); toast.className = 'jtr-toast'; toast.setAttribute('role', 'status'); document.body.appendChild(toast); }
    toast.textContent = msg; requestAnimationFrame(() => toast.classList.add('on'));
    clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('on'), 6500);
  }
  function hl(k, on) { const c = A && A.card(k); if (c) c.classList.toggle('jtr-hl', !!on); }
  function build() {
    css();
    dr = document.createElement('aside'); dr.className = 'jtr'; dr.setAttribute('aria-label', '처음 안내'); dr.hidden = true;
    document.body.appendChild(dr);
    dr.addEventListener('click', e => {
      const t = e.target;
      if (t.closest('.x')) { closeDr(); return; }
      if (t.closest('[data-stop]')) { S.x = 1; wr(S); vis(); return; }
      const g = t.closest('[data-go]'); if (!g) return; const k = g.dataset.go; hl(k, false);
      if (k === 'bell') { const b = document.querySelector('.jbell:not(.jpip)'); if (b) b.click(); return; }
      offOpen = false; if (A) A.go(k); vis();
    });
    dr.addEventListener('mouseover', e => { const it = e.target.closest('.it'); dr.querySelectorAll('.it').forEach(x => hl(x.dataset.k, x === it)); });
    dr.addEventListener('mouseleave', () => TODO.forEach(([k]) => hl(k, false)));
    tab = document.createElement('button'); tab.type = 'button'; tab.className = 'jtr-tab'; tab.innerHTML = '🧭 처음 안내'; tab.hidden = true; tab.setAttribute('aria-label', '처음 안내 열기');
    tab.addEventListener('click', () => { if (onHub) { S.c = 0; wr(S); } else offOpen = true; drawDr(); vis(); });
    document.body.appendChild(tab);
    qb = document.createElement('button'); qb.type = 'button'; qb.className = 'jtr-q'; qb.textContent = '?'; qb.dataset.jtip = '처음 안내';
    qb.setAttribute('aria-label', '처음 안내 열기'); qb.hidden = true;
    qb.addEventListener('click', e => { e.stopPropagation(); if (S.x || S.c) { S.x = 0; S.c = 0; } else S.c = 1; wr(S); drawDr(); vis(); });
    document.body.appendChild(qb);
    drawDr(); vis();
  }

  // 알람 · 숙제 창과 겹치지 않게: 열린 창의 왼쪽으로 비켜나고, 자리가 모자라면 오른쪽으로 밀려남
  function dodge() {
    if (!dr || dr.hidden) return;
    let left = innerWidth;
    document.querySelectorAll('.jbp, .jhw-panel').forEach(h => { if (h.hidden) return; const p = h.shadowRoot && h.shadowRoot.querySelector('.wrap') || h; const c = getComputedStyle(p); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) return; const r = p.getBoundingClientRect(); if (r.width > 40 && r.height > 40 && r.left < left) left = r.left; });
    const busy = left < innerWidth, w = dr.offsetWidth || 340, nAway = busy && left - 12 - 14 < w, nRight = busy && !nAway ? Math.round(innerWidth - left + 12) : 14;
    if (nAway !== away) { away = nAway; dr.classList.toggle('away', away); }
    if (Math.abs((parseFloat(dr.style.right) || 14) - nRight) > 1) dr.style.right = nRight + 'px';
  }
  function seen(k) {
    if (!TODO.some(([x]) => x === k)) return; S.d = S.d || {}; if (S.d[k]) return; const was = allDone(); S.d[k] = 1; wr(S); drawDr();
    if (!was && allDone() && !S.x) say('🎉 처음 안내를 다 해 봤어요! 다시 보고 싶으면 첫 화면 오른쪽 위 ❓를 눌러 주세요.');
    vis();
  }
  function place(right, hubOn) {
    const was = onHub; onHub = !!hubOn;
    if (qb) { qb.style.right = right + 'px'; qb.hidden = !onHub; }
    if (was !== onHub) { offOpen = false; drawDr(); vis(); }
  }
  // 🧪 관리자 「처음 안내 체험」: 처음 온 사람처럼 체크리스트를 다시 띄움 · 끝내면 원래 기록으로 돌아감
  let simBar = null;
  function sim(on) {
    if (on === false) { if (!SIM) return; S = SIM; SIM = null; if (simBar) { simBar.remove(); simBar = null; } drawDr(); vis(); return; }
    if (!dr) return; if (!SIM) SIM = S; S = {};
    if (!simBar) { simBar = document.createElement('div'); simBar.className = 'jtr-sim'; simBar.innerHTML = '<span>🧪 처음 안내 체험 중 · 진행은 저장되지 않아요</span><button type="button">체험 끝내기</button>'; simBar.querySelector('button').addEventListener('click', () => sim(false)); document.body.appendChild(simBar); }
    if (A && A.home) A.home(); drawDr(); vis();
  }
  window.JamTour = {
    init(api) { A = api; if (!dr) build(); addEventListener('jam:auth', () => { if (dr) { drawDr(); vis(); } }); },
    seen, place, sim,
  };
})();
