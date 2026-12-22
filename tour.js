/* tour.js — 🧭 처음 안내 (오른쪽 체크리스트) + ❓ 안내 모드 (아이콘 이름 · 한 줄 설명)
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
    ['help', '❓ 안내 모드 켜 보기', '아이콘마다 이름과 설명이 떠요'],
  ];
  // ❓ 안내 모드 한 줄 설명 (입구 아이콘 순서)
  const DESC = {
    notes: '레이드 · 토벌전 · 던전 공략을 3D 장면으로 순서대로 볼 수 있어요.',
    review: '우리 공대 트라이 기록 · 다시보기 · 피드백을 모아 봐요.',
    market: '제작 수익 · 시세 · 장바구니로 장보기를 도와드려요.',
    gath: '시간 맞춰 나오는 채집물 · 물고기를 알람으로 알려 드려요.',
    ach: '업적 · 칭호를 찾아보고 진행 상황을 체크해요.',
    book: '탐험수첩 · 토벌수첩을 체크하고 가는 요령을 봐요.',
    mob: 'S급 · A급 마물 위치와 소환 조건, 돌발 정보를 모았어요.',
    sub: '잠수함 해역 정보와 해금 · 레벨업 · 아이템 루트를 짜 드려요.',
    quest: '고대무기 단계별 재료와 진행 순서를 정리했어요.',
    gear: '직업 가이드 · 장비 강의 · BiS를 볼 수 있어요.',
    field: '에우레카 · 딥던전 같은 특수필드 가이드예요.',
    hw: '일일 · 주간 숙제를 골라서 체크해요.',
  };
  let A = null, S = rd(); if (S.c == null && innerWidth <= 560) S.c = 1; let dr = null, tab = null, qb = null, tip = null, help = false, onHub = false, labs = [];

  function css() {
    if (document.getElementById('jtour-css')) return;
    const st = document.createElement('style'); st.id = 'jtour-css';
    st.textContent = `
.jtr,.jtr-tab,.jtr-q,.jtr-tip,.jtr-lab{font-family:inherit;-webkit-font-smoothing:antialiased}
.jtr{position:fixed;top:64px;right:14px;width:340px;max-height:calc(100vh - 240px);border-radius:18px;max-width:calc(100vw - 28px);z-index:69;background:rgba(255,255,255,.95);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:0 16px 44px rgba(0,0,0,.3);padding:22px 20px 14px;box-sizing:border-box;display:flex;flex-direction:column;color:#24212e;transform:translateX(0);transition:transform .38s cubic-bezier(.2,.8,.2,1)}
.jtr.off{transform:translateX(calc(100% + 30px))}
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
.jtr-tab{position:fixed;right:0;top:120px;z-index:68;border:0;cursor:pointer;background:#6d4fe0;color:#fff;font:inherit;font-weight:800;font-size:13.5px;padding:12px 9px;border-radius:12px 0 0 12px;writing-mode:vertical-rl;letter-spacing:1px;box-shadow:-4px 4px 16px rgba(0,0,0,.25);white-space:nowrap}
.jtr-tab[hidden],.jtr-q[hidden],.jtr[hidden]{display:none}
.jtr-q{position:fixed;top:14px;z-index:70;display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;box-sizing:border-box;padding:0;border-radius:50%;border:1px solid rgba(255,255,255,.85);background:rgba(255,255,255,.62);color:#2b2550;font:inherit;font-size:17px;font-weight:900;line-height:1;cursor:pointer;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 4px 14px rgba(0,0,0,.18)}
.jtr-q:hover{background:rgba(255,255,255,.85)}.jtr-q:active{transform:scale(.94)}.jtr-q:focus-visible{outline:2px solid #6d4fe0;outline-offset:2px}
.jtr-q.on{background:#ffcf4a;border-color:#ffcf4a;color:#2b2550;box-shadow:0 0 0 4px rgba(255,207,74,.4)}
.jtr-hint{position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:69;background:rgba(20,18,34,.82);color:#fff;font-weight:700;font-size:13.5px;padding:9px 16px;border-radius:12px;white-space:nowrap;pointer-events:none;animation:jtrIn .3s ease}
.jtr-lab{position:fixed;z-index:69;transform:translate(-50%,-100%);display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:1.5px 10px 0;border-radius:11px;font-size:12px;font-weight:700;white-space:nowrap;word-break:keep-all;background:rgba(20,18,34,.84);color:#fff;pointer-events:none;animation:jtrIn .3s ease both}
.jtr-dot{position:fixed;z-index:69;width:14px;height:14px;border-radius:50%;background:#ffcf4a;border:2px solid #fff;box-sizing:border-box;pointer-events:none;animation:jtrPulse 1.6s ease-in-out infinite}
.jtr-tip{position:fixed;z-index:71;width:240px;box-sizing:border-box;padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.86);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,.75);box-shadow:0 12px 32px rgba(0,0,0,.32);color:#24212e;pointer-events:none;animation:jtrIn .2s ease}
.jtr-tip b{display:block;font-size:15px;margin-bottom:3px;white-space:nowrap}.jtr-tip p{margin:0;font-size:13px;line-height:1.55;color:#4a4757;word-break:keep-all}
.jtr-tip .k{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:1.5px 10px 0;border-radius:11px;font-size:12px;font-weight:700;white-space:nowrap;background:#fff1c7;color:#8a6200;margin-top:8px}
.jh-card.jtr-hl{box-shadow:0 0 0 3px #8fd0ff,0 0 22px 6px rgba(143,208,255,.75)!important;border-radius:22px}
@keyframes jtrIn{from{opacity:0;transform:translate(-50%,-80%)}}
.jtr-tip{animation-name:jtrTip}@keyframes jtrTip{from{opacity:0;transform:translateY(6px)}}
.jtr-hint{animation-name:jtrHint}@keyframes jtrHint{from{opacity:0;transform:translate(-50%,-6px)}}
@keyframes jtrPulse{0%,100%{box-shadow:0 0 0 0 rgba(255,207,74,.55)}50%{box-shadow:0 0 0 7px rgba(255,207,74,0)}}
@media (prefers-color-scheme:dark){.jtr{background:rgba(30,28,40,.95);color:#eceaf4}.jtr .sub,.jtr .tx small{color:#a9a6b8}.jtr .it{background:#2a2836}.jtr .x{background:#3a3848;color:#ddd}.jtr .bar{background:#3a3848}.jtr .it.ok .tx b{color:#7f7c90}.jtr .it.ok .go{background:#3a3848;color:#a9a6b8}.jtr .done{background:#1f3a2d;color:#8fe0b6}.jtr-tip{background:rgba(36,34,48,.88);border-color:rgba(255,255,255,.12);color:#eceaf4}.jtr-tip p{color:#c9c6d6}}
.jtr-sim{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:72;display:flex;align-items:center;gap:10px;padding:8px 8px 8px 16px;border-radius:14px;background:#2b2550;color:#fff;font-weight:700;font-size:13.5px;white-space:nowrap;box-shadow:0 10px 30px rgba(0,0,0,.35)}
.jtr-sim button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:1.5px 10px 0;border-radius:11px;border:0;font:inherit;font-size:12px;font-weight:700;white-space:nowrap;background:#ffcf4a;color:#2b2550;cursor:pointer}
@media (max-width:560px){.jtr-tab{top:auto;bottom:140px}.jtr{max-height:calc(100vh - 120px)}.jtr-hint{top:60px;white-space:normal;text-align:center;width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box}}
@media (prefers-reduced-motion:reduce){.jtr,.jtr .bar i,.jtr .tx b{transition:none}.jtr-dot,.jtr-lab,.jtr-tip,.jtr-hint{animation:none}}`;
    document.head.appendChild(st);
  }

  const list = () => TODO.filter(([k]) => k === 'bell' || k === 'help' || (A && A.card(k)));
  const doneN = L => L.filter(([k]) => S.d && S.d[k]).length;
  function drawDr() {
    if (!dr) return;
    const L = list(), n = doneN(L), all = n >= L.length;
    dr.innerHTML = `<button type="button" class="x" aria-label="안내 접기">✕</button>
      <h3>🧭 처음 오셨나요?</h3><div class="sub">이것만 해 보면 사이트를 거의 다 쓸 수 있어요.</div>
      <div class="bar"><i style="width:${L.length ? Math.round(n / L.length * 100) : 0}%"></i></div><div class="cnt">${n} / ${L.length} 완료</div>
      ${all ? '<div class="done">🎉 다 해 봤어요! 궁금하면 언제든 오른쪽 위 ❓를 눌러 주세요.</div>' : ''}
      <div class="ls">${L.map(([k, t, s]) => `<div class="it${S.d && S.d[k] ? ' ok' : ''}" data-k="${k}"><span class="ck" aria-hidden="true">${S.d && S.d[k] ? '✓' : ''}</span><div class="tx"><b>${esc(t)}</b><small>${esc(s)}</small></div><button type="button" class="go" data-go="${k}">${S.d && S.d[k] ? '다시 보기' : '해 보기'}</button></div>`).join('')}</div>
      <div class="ft"><span>이 브라우저에만 저장돼요</span><button type="button" data-stop="1">그만 보기</button></div>`;
  }
  function vis() {
    const want = onHub && !S.x;
    if (dr) { dr.hidden = !want; dr.classList.toggle('off', !!S.c); }
    if (tab) tab.hidden = !want || !S.c;
  }
  function hl(k, on) { const c = A && A.card(k); if (c) c.classList.toggle('jtr-hl', !!on); }
  function build() {
    css();
    dr = document.createElement('aside'); dr.className = 'jtr'; dr.setAttribute('aria-label', '처음 안내'); dr.hidden = true;
    document.body.appendChild(dr);
    dr.addEventListener('click', e => {
      const t = e.target;
      if (t.closest('.x')) { S.c = 1; wr(S); vis(); return; }
      if (t.closest('[data-stop]')) { S.x = 1; wr(S); vis(); return; }
      const g = t.closest('[data-go]'); if (!g) return; const k = g.dataset.go; hl(k, false);
      if (k === 'help') { toggleHelp(true); return; }
      if (k === 'bell') { const b = document.querySelector('.jbell:not(.jpip)'); if (b) b.click(); return; }
      if (A) A.go(k);
    });
    dr.addEventListener('mouseover', e => { const it = e.target.closest('.it'); dr.querySelectorAll('.it').forEach(x => hl(x.dataset.k, x === it)); });
    dr.addEventListener('mouseleave', () => TODO.forEach(([k]) => hl(k, false)));
    tab = document.createElement('button'); tab.type = 'button'; tab.className = 'jtr-tab'; tab.textContent = '🧭 처음 안내'; tab.hidden = true;
    tab.addEventListener('click', () => { S.c = 0; wr(S); vis(); });
    document.body.appendChild(tab);
    qb = document.createElement('button'); qb.type = 'button'; qb.className = 'jtr-q'; qb.textContent = '?'; qb.dataset.jtip = '안내 모드';
    qb.setAttribute('aria-label', '안내 모드 켜기'); qb.setAttribute('aria-pressed', 'false'); qb.hidden = true;
    qb.addEventListener('click', e => { e.stopPropagation(); toggleHelp(); });
    document.body.appendChild(qb);
    drawDr(); vis();
  }

  // ❓ 안내 모드
  function clearHelp() { labs.forEach(x => x.remove()); labs = []; if (tip) { tip.remove(); tip = null; } }
  function drawHelp() {
    clearHelp(); if (!help || !onHub || !A) return;
    const h = document.createElement('div'); h.className = 'jtr-hint'; h.textContent = '❓ 안내 모드 · 아이콘에 마우스를 올려 보세요 · 다시 ?를 누르면 꺼져요'; document.body.appendChild(h); labs.push(h);
    Object.keys(DESC).forEach((k, i) => { const c = A.card(k); if (!c) return; const r = c.getBoundingClientRect(); if (!r.width) return;
      if (innerWidth > 560) { const l = document.createElement('span'); l.className = 'jtr-lab'; l.style.left = (r.left + r.width / 2) + 'px'; l.style.top = (r.top - 8) + 'px'; l.style.animationDelay = (i * 30) + 'ms';
      l.textContent = (c.getAttribute('aria-label') || '').replace(/\s*\(.*$/, ''); document.body.appendChild(l); labs.push(l); } // 휴대폰은 아이콘 밑에 이미 이름이 있음
      const d = document.createElement('i'); d.className = 'jtr-dot'; d.style.left = (r.right - 12) + 'px'; d.style.top = (r.top - 2) + 'px'; document.body.appendChild(d); labs.push(d); });
  }
  function showTip(c) {
    if (tip) { tip.remove(); tip = null; } if (!help || !c) return; const k = c.dataset.go; if (!DESC[k]) return;
    const r = c.getBoundingClientRect(), nm = (c.getAttribute('aria-label') || '').replace(/\s*\(.*$/, ''), key = c.dataset.key || '';
    tip = document.createElement('div'); tip.className = 'jtr-tip';
    tip.innerHTML = `<b>${esc(nm)}</b><p>${esc(DESC[k])}</p>${key ? `<span class="k">단축키 ${esc(key[0] === 'S' ? 'Shift+' + key.slice(1) : key)}</span>` : ''}`;
    document.body.appendChild(tip);
    const w = 240, x = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2));
    tip.style.left = x + 'px'; tip.style.top = Math.max(8, r.top - 40 - tip.offsetHeight) + 'px';
  }
  function toggleHelp(on) {
    help = on == null ? !help : !!on;
    if (qb) { qb.classList.toggle('on', help); qb.setAttribute('aria-pressed', String(help)); qb.setAttribute('aria-label', help ? '안내 모드 끄기' : '안내 모드 켜기'); }
    if (help) seen('help');
    drawHelp();
  }
  addEventListener('mouseover', e => { if (!help) return; const c = e.target.closest && e.target.closest('.jh-card'); showTip(c); });
  addEventListener('resize', () => { if (help) drawHelp(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && help) toggleHelp(false); });

  function seen(k) {
    if (!TODO.some(([x]) => x === k)) return; S.d = S.d || {}; if (S.d[k]) return; S.d[k] = 1; wr(S); drawDr();
  }
  function place(right, hubOn) {
    const was = onHub; onHub = !!hubOn;
    if (qb) { qb.style.right = right + 'px'; qb.hidden = !onHub; }
    if (!onHub && help) toggleHelp(false);
    if (was !== onHub) { drawDr(); vis(); }
  }
  // 🧪 관리자 「처음 안내 체험」: 처음 온 사람처럼 체크리스트를 다시 띄움 · 끝내면 원래 기록으로 돌아감
  let simBar = null;
  function sim(on) {
    if (on === false) { if (!SIM) return; S = SIM; SIM = null; if (simBar) { simBar.remove(); simBar = null; } toggleHelp(false); drawDr(); vis(); return; }
    if (!dr) return; if (!SIM) SIM = S; S = {};
    if (!simBar) { simBar = document.createElement('div'); simBar.className = 'jtr-sim'; simBar.innerHTML = '<span>🧪 처음 안내 체험 중 · 진행은 저장되지 않아요</span><button type="button">체험 끝내기</button>'; simBar.querySelector('button').addEventListener('click', () => sim(false)); document.body.appendChild(simBar); }
    toggleHelp(false); if (A && A.home) A.home(); drawDr(); vis();
  }
  window.JamTour = {
    init(api) { A = api; if (!dr) build(); },
    seen, place, help: toggleHelp, sim,
  };
})();
