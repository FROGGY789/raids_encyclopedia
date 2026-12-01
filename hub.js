/* hub.js — 입구 화면(공략일지 · 회초리 · 전략게시판) + 위쪽 리퀴드 글래스 메뉴 + 전략게시판 페이지
 *
 * 처음 들어오면 휴양지 바다 배경 위에 카드 세 장이 펼쳐짐. 카드를 누르면 그 카드가 화면 전체로 커지면서 다음 페이지로 넘어감.
 *   공략일지 → 지금의 랜딩(절·극 카드 목록)
 *   회초리   → 회초리(review.js) 전체 화면
 *   전략게시판 → 레이드를 고르면 전략 시뮬레이션(sim.js)을 크게
 * 뒤로 가기: 브라우저 뒤로 · 위쪽 메뉴의 「처음」
 */
(function () {
  'use strict';
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const css = `
@import url('https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&display=swap');
.jh{position:fixed;inset:0;z-index:60;overflow:hidden auto;color:#0c2a40;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.jh[hidden],.jb[hidden],.jnav[hidden]{display:none!important}
.jh.out{animation:jhOut .5s .1s ease both}@keyframes jhOut{to{opacity:0;visibility:hidden}}
.jh.in{animation:jhIn .6s ease both}@keyframes jhIn{from{opacity:0}}
/* ---- 바다 ---- */
.jh-scene{position:fixed;inset:0;overflow:hidden;background:linear-gradient(180deg,#9fd6ef 0%,#c8e9f6 24%,#eef7f6 41%,#fff3de 47.5%)}
.jh-sun{position:absolute;right:16%;top:15%;width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,#fffdf3 0 32%,rgba(255,244,210,.9) 46%,rgba(255,236,190,0) 70%);filter:blur(.5px);transform:translate(var(--mx,0),var(--my,0))}
.jh-sun::after{content:"";position:absolute;inset:-160px;border-radius:50%;background:radial-gradient(circle,rgba(255,246,220,.55),rgba(255,246,220,0) 60%)}
.jh-cloud{position:absolute;height:26px;border-radius:40px;background:#fff;opacity:.75;filter:blur(7px);animation:jhCloud linear infinite}
@keyframes jhCloud{from{transform:translateX(-30vw)}to{transform:translateX(130vw)}}
.jh-sea{position:absolute;left:0;right:0;top:47%;bottom:0;background:linear-gradient(180deg,#1a5f9e 0%,#1f78b4 18%,#2496c2 38%,#3fb8cc 58%,#7fd7d3 74%,#bfe9de 84%)}
.jh-horizon{position:absolute;left:0;right:0;top:47%;height:1px;background:rgba(255,255,255,.75);box-shadow:0 0 12px 2px rgba(255,255,255,.55)}
.jh-glint{position:absolute;top:47%;right:calc(16% - 40px);width:200px;height:34%;background:linear-gradient(180deg,rgba(255,250,225,.85),rgba(255,250,225,0));clip-path:polygon(42% 0,58% 0,100% 100%,0 100%);mix-blend-mode:soft-light;opacity:.9;animation:jhGl 5s ease-in-out infinite alternate}
@keyframes jhGl{to{opacity:.55;transform:scaleX(1.12)}}
.jh-wave{position:absolute;left:0;width:200%;height:60px;animation:jhWave linear infinite}
.jh-wave svg{width:100%;height:100%;display:block}
@keyframes jhWave{to{transform:translateX(-50%)}}
.jh-spark{position:absolute;width:3px;height:3px;border-radius:50%;background:#fff;box-shadow:0 0 6px 1px rgba(255,255,255,.9);opacity:0;animation:jhSpark ease-in-out infinite}
@keyframes jhSpark{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:scale(1)}}
.jh-sand{position:absolute;left:-5%;right:-5%;bottom:-2%;height:22%;background:linear-gradient(180deg,#f2dfbd 0%,#f6e7c9 40%,#f1dcb7 100%);border-radius:50% 50% 0 0/30px 30px 0 0}
.jh-wet{position:absolute;left:-5%;right:-5%;bottom:calc(20% - 8px);height:26px;background:linear-gradient(180deg,rgba(200,170,120,.0),rgba(185,160,115,.35));animation:jhWash 7s ease-in-out infinite}
.jh-foam{position:absolute;left:-5%;width:110%;bottom:calc(20% + 6px);height:30px;animation:jhWash 7s ease-in-out infinite}
@keyframes jhWash{0%,100%{transform:translateY(0)}50%{transform:translateY(16px)}}
.jh-palm{position:absolute;pointer-events:none;transform-origin:var(--ox) var(--oy);animation:jhSway 9s ease-in-out infinite}
@keyframes jhSway{0%,100%{transform:rotate(0)}50%{transform:rotate(1.6deg)}}
.jh-shade{position:absolute;bottom:0;left:0;right:0;height:40%;background:linear-gradient(180deg,rgba(255,255,255,0),rgba(255,248,236,.25))}
/* ---- 글자 ---- */
.jh-in{position:relative;min-height:100%;display:flex;flex-direction:column;padding:28px clamp(18px,5vw,72px) 40px;box-sizing:border-box}
.jh-top{display:flex;justify-content:space-between;align-items:center;font:600 11px/1 'JetBrains Mono',ui-monospace,monospace;letter-spacing:.18em;text-transform:uppercase;color:rgba(10,40,64,.72)}
.jh-top i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#ffb347;margin-right:8px;vertical-align:1px}
.jh-hero{margin:clamp(26px,7vh,80px) 0 clamp(20px,4vh,40px)}
.jh-hero h1{margin:0;font:700 clamp(40px,6.4vw,92px)/.98 'Gowun Batang',serif;letter-spacing:-.04em;color:#0b2740}
.jh-hero h1 span{display:inline-block;animation:jhUp .9s cubic-bezier(.2,.9,.2,1) both}
.jh-hero p{margin:14px 0 0;max-width:520px;font-size:15px;line-height:1.6;color:rgba(11,39,64,.78);animation:jhUp .9s .25s cubic-bezier(.2,.9,.2,1) both}
@keyframes jhUp{from{opacity:0;transform:translateY(26px)}}
.jh-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(14px,2vw,26px);margin-top:auto;perspective:1200px}
@media(max-width:860px){.jh-cards{grid-template-columns:1fr}.jh-card{min-height:200px!important}}
.jh-card{all:unset;box-sizing:border-box;position:relative;display:flex;flex-direction:column;min-height:clamp(260px,40vh,380px);padding:22px 22px 20px;border-radius:26px;cursor:pointer;color:#0b2740;
  background:linear-gradient(140deg,rgba(255,255,255,.52),rgba(255,255,255,.18) 60%,rgba(255,255,255,.28));border:1px solid rgba(255,255,255,.7);
  -webkit-backdrop-filter:blur(18px) saturate(1.5);backdrop-filter:blur(18px) saturate(1.5);
  box-shadow:0 40px 70px -40px rgba(8,52,84,.55),0 2px 0 rgba(255,255,255,.75) inset,0 -1px 0 rgba(255,255,255,.25) inset;transform-style:preserve-3d;transition:transform .35s cubic-bezier(.2,.8,.2,1),box-shadow .35s,background .35s;will-change:transform}
.jh-card:focus-visible{outline:2px solid #fff;outline-offset:4px}
.jh-card:hover{background:linear-gradient(140deg,rgba(255,255,255,.66),rgba(255,255,255,.26) 60%,rgba(255,255,255,.36));box-shadow:0 50px 80px -40px rgba(8,52,84,.62),0 2px 0 rgba(255,255,255,.85) inset}
.jh-card .glare{position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:radial-gradient(320px circle at var(--gx,50%) var(--gy,0%),rgba(255,255,255,.45),rgba(255,255,255,0) 60%);opacity:0;transition:opacity .3s}
.jh-card:hover .glare{opacity:1}
.jh-card .no{font:500 12px/1 'JetBrains Mono',monospace;letter-spacing:.16em;color:rgba(11,39,64,.6)}
.jh-card .art{flex:1;display:grid;place-items:center;margin:8px 0 6px;min-height:90px}
.jh-card .art svg{width:min(100%,220px);height:auto;overflow:visible}
.jh-card h2{margin:0;font:700 clamp(26px,2.4vw,34px)/1.1 'Gowun Batang',serif;letter-spacing:-.03em}
.jh-card p{margin:8px 0 0;font-size:13.5px;line-height:1.55;color:rgba(11,39,64,.75)}
.jh-card .meta{display:flex;justify-content:space-between;align-items:center;margin-top:14px;padding-top:12px;border-top:1px solid rgba(11,39,64,.12);font-size:12px;font-weight:700;color:rgba(11,39,64,.72)}
.jh-card .go{display:inline-grid;place-items:center;width:34px;height:34px;border-radius:50%;background:#0b2740;color:#fff;font-size:15px;transition:transform .3s}
.jh-card:hover .go{transform:translateX(4px)}
.jh-foot{margin-top:18px;font-size:11.5px;color:rgba(11,39,64,.55);display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}
/* 카드 → 화면 전체 */
.jh-expand{position:fixed;z-index:9999;border-radius:26px;pointer-events:none;overflow:hidden;background:linear-gradient(140deg,rgba(255,255,255,.6),rgba(255,255,255,.3));-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px)}
.jh-expand::after{content:"";position:absolute;inset:0;background:var(--to,#f6f5f8);opacity:0;transition:opacity .45s .2s}
.jh-expand.fill::after{opacity:1}
/* ---- 위쪽 메뉴 (리퀴드 글래스) ---- */
.jnav{position:fixed;z-index:70;left:50%;top:12px;transform:translateX(-50%);display:flex;align-items:center;gap:2px;padding:5px;border-radius:999px;
  background:rgba(255,255,255,.55);border:1px solid rgba(255,255,255,.8);-webkit-backdrop-filter:blur(16px) saturate(1.6);backdrop-filter:blur(16px) saturate(1.6);box-shadow:0 14px 30px -18px rgba(10,40,70,.45),inset 0 1px 0 rgba(255,255,255,.9);font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif}
.jnav .blobs{position:absolute;inset:5px;pointer-events:none;filter:url(#jgoo)}
.jnav .blob{position:absolute;top:0;bottom:0;border-radius:999px;background:#0b2740;transition:left .45s cubic-bezier(.6,0,.2,1),width .45s cubic-bezier(.6,0,.2,1)}
.jnav .blob.b2{transition-duration:.7s,.7s;transition-timing-function:cubic-bezier(.3,1.4,.4,1)}
.jnav.jnav button{all:unset;position:relative;z-index:1;cursor:pointer;padding:8px 15px;border-radius:999px;font-size:13px;font-weight:700;color:#0b2740;white-space:nowrap;transition:color .3s}
.jnav.jnav button[aria-current="page"]{color:#fff}
.jnav.jnav button:focus-visible{outline:2px solid #2a7fd4;outline-offset:2px}
.jnav .home{padding:8px 11px}
@media(max-width:560px){.jnav.jnav button{padding:8px 10px;font-size:12px}}
@media(prefers-color-scheme:dark){.jnav{background:rgba(30,34,44,.6);border-color:rgba(255,255,255,.14)}.jnav.jnav button{color:#e8ecf3}.jnav .blob{background:#e8ecf3}.jnav.jnav button[aria-current="page"]{color:#10151f}}
html.jh-pad body{padding-top:0}
/* ---- 전략게시판 ---- */
.jb{position:fixed;inset:0;z-index:55;overflow:auto;background:var(--bg,#f6f5f8);color:var(--ink,#16151a);font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif}
.jb.in{animation:jbIn .55s cubic-bezier(.2,.8,.2,1) both}@keyframes jbIn{from{opacity:0;transform:translateY(18px)}}
.jb-in{max-width:1500px;margin:0 auto;padding:78px clamp(16px,4vw,48px) 60px}
.jb h1{margin:0;font:700 clamp(34px,4vw,54px)/1 'Gowun Batang',serif;letter-spacing:-.04em}
.jb .lead{margin:10px 0 0;color:var(--sub,#6f6c78);font-size:14px;max-width:640px;line-height:1.6}
.jb-grid{display:grid;grid-template-columns:300px minmax(0,1fr);gap:24px;margin-top:26px;align-items:start}
@media(max-width:900px){.jb-grid{grid-template-columns:1fr}}
.jb-list{position:sticky;top:70px;display:flex;flex-direction:column;gap:8px;max-height:calc(100vh - 90px);overflow:auto;padding-right:4px}
.jb-list input{box-sizing:border-box;width:100%;padding:10px 12px;border-radius:12px;border:1px solid var(--line,#dddbe2);background:var(--card,#fff);font:inherit;font-size:14px;color:inherit}
.jb-r{all:unset;box-sizing:border-box;position:relative;display:flex;align-items:flex-end;min-height:64px;padding:10px 12px;border-radius:14px;cursor:pointer;overflow:hidden;background:var(--card,#ececef);color:#fff}
.jb-r .im{position:absolute;inset:0;background:#55616f center/cover no-repeat;transition:transform .5s}
.jb-r .im::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(8,20,32,.78),rgba(8,20,32,.25) 70%,rgba(8,20,32,.1))}
.jb-r:hover .im{transform:scale(1.05)}
.jb-r b,.jb-r small{position:relative}.jb-r b{font-size:14.5px;font-weight:800;letter-spacing:-.01em}.jb-r small{margin-left:auto;font-size:11.5px;font-weight:700;background:rgba(255,255,255,.22);border-radius:999px;padding:3px 8px}
.jb-r[aria-current="true"]{outline:3px solid #2a7fd4;outline-offset:2px}
.jb-r .k{position:absolute;left:12px;top:8px;font:600 10px/1 'JetBrains Mono',monospace;letter-spacing:.14em;opacity:.85}
.jb-main h2{margin:0 0 12px;font-size:22px;font-weight:800;letter-spacing:-.02em}
.jb-empty{padding:60px 20px;text-align:center;color:var(--sub,#6f6c78);border:1.5px dashed var(--line,#dddbe2);border-radius:18px}
`;
  let st = null;
  function addCss() { if (st) return; st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }

  /* ---------- 바다 장면 ---------- */
  const wavePath = (amp, len, h, phase) => { let d = `M0 ${h / 2}`; for (let x = 0; x <= 2880; x += 24) d += ` L${x} ${(h / 2 + Math.sin((x / len) * Math.PI * 2 + phase) * amp).toFixed(1)}`; return d + ` L2880 ${h} L0 ${h}Z`; };
  function palm(side) {
    // 줄기 + 잎 9장 (간단한 실루엣)
    const leaves = []; for (let i = 0; i < 9; i++) {
      const a = -160 + i * 22 + (i % 2 ? 6 : -4), L = 150 + (i % 3) * 30;
      leaves.push(`<path transform="rotate(${a})" d="M0 0 C ${L * .35} -26, ${L * .7} -18, ${L} 18 C ${L * .7} -2, ${L * .35} -6, 0 6 Z" fill="#1d4a46" opacity=".92"/>`);
    }
    const flip = side === 'r' ? 'scale(-1,1) translate(-420,0)' : '';
    return `<svg viewBox="0 0 420 640" width="420" height="640" aria-hidden="true"><g transform="${flip}"><path d="M70 640 C 92 470, 118 330, 190 210" stroke="#3a3328" stroke-width="16" fill="none" stroke-linecap="round"/>
      <path d="M70 640 C 92 470, 118 330, 190 210" stroke="#5a4d3a" stroke-width="16" fill="none" stroke-dasharray="3 14" stroke-linecap="round" opacity=".6"/><g transform="translate(190 210)">${leaves.join('')}</g></g></svg>`;
  }
  function scene() {
    const sp = []; for (let i = 0; i < 46; i++) sp.push(`<i class="jh-spark" style="left:${(Math.random() * 100).toFixed(1)}%;top:${(49 + Math.random() * 30).toFixed(1)}%;animation-duration:${(2 + Math.random() * 3).toFixed(1)}s;animation-delay:${(Math.random() * 4).toFixed(1)}s"></i>`);
    const cl = [[14, 220, 70], [24, 160, 95], [9, 300, 120], [30, 120, 80]].map(([t, w, d], i) => `<i class="jh-cloud" style="top:${t}%;width:${w}px;animation-duration:${d}s;animation-delay:-${i * 23}s"></i>`).join('');
    const wv = (top, amp, len, h, col, dur, op) => `<div class="jh-wave" style="top:${top}%;height:${h}px;animation-duration:${dur}s;opacity:${op}"><svg viewBox="0 0 2880 ${h}" preserveAspectRatio="none"><path d="${wavePath(amp, len, h, 0)}" fill="${col}"/></svg></div>`;
    return `<div class="jh-scene" aria-hidden="true">${cl}<div class="jh-sun"></div><div class="jh-sea"></div><div class="jh-horizon"></div><div class="jh-glint"></div>
      ${wv(52, 3, 360, 26, 'rgba(255,255,255,.16)', 60, 1)}${wv(58, 5, 520, 34, 'rgba(255,255,255,.14)', 44, 1)}${wv(66, 6, 640, 40, 'rgba(14,90,140,.18)', 36, 1)}${wv(72, 8, 720, 46, 'rgba(255,255,255,.18)', 28, 1)}
      ${sp.join('')}
      <div class="jh-wet"></div><div class="jh-sand"></div>
      <svg class="jh-foam" viewBox="0 0 1440 30" preserveAspectRatio="none"><path d="${'M0 18 ' + Array.from({ length: 37 }, (_, i) => `Q ${i * 40 + 20} ${i % 2 ? 26 : 8} ${i * 40 + 40} 18`).join(' ')} L1480 30 L0 30Z" fill="rgba(255,255,255,.85)"/></svg>
      <div class="jh-shade"></div>
      <div class="jh-palm" style="left:-120px;bottom:-60px;--ox:70px;--oy:640px">${palm('l')}</div>
      <div class="jh-palm" style="right:-150px;bottom:-110px;--ox:350px;--oy:640px;animation-delay:-4s;transform:scale(.9)">${palm('r')}</div></div>`;
  }

  /* ---------- 카드 그림 (선 그림) ---------- */
  const ART = {
    notes: `<svg viewBox="0 0 220 120"><circle cx="110" cy="60" r="52" fill="rgba(255,255,255,.35)" stroke="#0b2740" stroke-width="1.4"/><circle cx="110" cy="60" r="30" fill="none" stroke="#0b2740" stroke-width="1" stroke-dasharray="3 5"/>
      <path d="M110 8 L110 112 M58 60 L162 60" stroke="#0b2740" stroke-width=".8" opacity=".35"/>${[[110, 22, '#2f6fe4'], [146, 42, '#2f6fe4'], [146, 80, '#2e9e55'], [110, 98, '#2e9e55'], [74, 80, '#d24545'], [74, 42, '#d24545'], [124, 60, '#d24545'], [96, 60, '#d24545']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="6" fill="${c}" stroke="#fff" stroke-width="1.6"/>`).join('')}
      <path d="M150 20 q 20 -14 34 4" stroke="#0b2740" stroke-width="1.4" fill="none" marker-end="url(#jhA)"/></svg>`,
    review: `<svg viewBox="0 0 220 120"><path d="M14 104 H206" stroke="#0b2740" stroke-width="1" opacity=".4"/>${[38, 62, 50, 78, 70, 92].map((h, i) => `<rect x="${24 + i * 30}" y="${104 - h}" width="16" height="${h}" rx="5" fill="${i === 5 ? '#0b2740' : 'rgba(255,255,255,.55)'}" stroke="#0b2740" stroke-width="1.2"/>`).join('')}
      <path d="M32 60 C 70 70, 110 24, 182 14" stroke="#e0533c" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="182" cy="14" r="4" fill="#e0533c"/></svg>`,
    board: `<svg viewBox="0 0 220 120"><rect x="20" y="10" width="180" height="100" rx="14" fill="rgba(255,255,255,.35)" stroke="#0b2740" stroke-width="1.4"/>${[50, 80, 110, 140, 170].map(x => `<path d="M${x} 16 V104" stroke="#0b2740" stroke-width=".6" opacity=".25"/>`).join('')}${[40, 60, 80].map(y => `<path d="M26 ${y} H194" stroke="#0b2740" stroke-width=".6" opacity=".25"/>`).join('')}
      <circle cx="70" cy="70" r="20" fill="rgba(224,83,60,.25)" stroke="#e0533c" stroke-width="1.4"/><path d="M92 66 C 118 40, 140 40, 158 52" stroke="#0b2740" stroke-width="1.8" fill="none" stroke-dasharray="5 4"/><path d="M152 46 l8 7 -10 3" stroke="#0b2740" stroke-width="1.8" fill="none"/>
      <rect x="146" y="70" width="22" height="22" rx="6" fill="#2f6fe4" stroke="#fff" stroke-width="1.5"/><text x="157" y="85" font-size="11" text-anchor="middle" fill="#fff" font-weight="700">T</text></svg>`
  };
  const PAGES = [
    { k: 'notes', no: '01', t: '공략일지', d: '절·극 기믹 노트, 3D 동선, 트라이 일지. 부대가 함께 쌓아 온 공략 기록.', to: '#f6f5f8' },
    { k: 'review', no: '02', t: '회초리', d: '전투가 끝나면 바로 점수와 고칠 것 한 가지. 공대원 각자의 성장 기록.', to: '#f6f5f8' },
    { k: 'board', no: '03', t: '전략게시판', d: '판 위에 직접 그리는 부대 전략. 레이드마다 모아 보고 3D로 확인.', to: '#f6f5f8' }
  ];

  /* ---------- 상태 ---------- */
  let hub, nav, board, cur = null;
  function metaOf(k) {
    if (k === 'notes') { const R = window.JAM_RAIDS || []; return `공략 ${R.length}개`; }
    if (k === 'review') return window.JamAdmin && window.JamAdmin.on ? '전투 기록 보기' : '관리자 로그인 필요';
    if (k === 'board') return board && board._n != null ? `전략 ${board._n}개` : '레이드별 전략';
    return '';
  }
  function buildHub() {
    hub = document.createElement('div'); hub.className = 'jh'; hub.setAttribute('role', 'dialog'); hub.setAttribute('aria-label', '우연히 살았네 입구');
    const now = new Date();
    hub.innerHTML = `${scene()}<div class="jh-in"><div class="jh-top"><span><i></i>«우연» 부대 · Raid Journal</span><span>${now.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' })}</span></div>
      <div class="jh-hero"><h1>${'우연히 살았네'.split(' ').map((w, i) => `<span style="animation-delay:${i * 0.12}s">${w}</span>`).join(' ')}</h1><p>살아남은 건 우연이었지만, 다음 판은 우연이 아니게. 공략을 쌓고, 기록을 보고, 같이 전략을 짜는 곳.</p></div>
      <div class="jh-cards">${PAGES.map(p => `<button type="button" class="jh-card" data-go="${p.k}" aria-label="${p.t}"><span class="glare"></span><span class="no">${p.no}</span><span class="art">${ART[p.k]}</span><h2>${p.t}</h2><p>${p.d}</p><span class="meta"><span class="m">${metaOf(p.k)}</span><span class="go" aria-hidden="true">→</span></span></button>`).join('')}</div>
      <div class="jh-foot"><span>Costa del Sol · 오늘도 무사히</span><span>FINAL FANTASY XIV 부대 공략 사이트</span></div></div>
      <svg width="0" height="0" style="position:absolute"><defs><marker id="jhA" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="#0b2740"/></marker></defs></svg>`;
    document.body.appendChild(hub);
    hub.querySelectorAll('.jh-card').forEach(c => {
      c.addEventListener('click', () => go(c.dataset.go, c));
      if (!RM) {
        c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.transform = `translateY(-6px) rotateX(${(0.5 - y) * 7}deg) rotateY(${(x - 0.5) * 9}deg)`; c.style.setProperty('--gx', x * 100 + '%'); c.style.setProperty('--gy', y * 100 + '%'); });
        c.addEventListener('pointerleave', () => { c.style.transform = ''; });
      }
    });
    if (!RM) hub.addEventListener('pointermove', e => { const s = hub.querySelector('.jh-sun'); if (s) { s.style.setProperty('--mx', ((e.clientX / innerWidth) - 0.5) * -18 + 'px'); s.style.setProperty('--my', ((e.clientY / innerHeight) - 0.5) * -10 + 'px'); } });
  }
  // 카드가 한가운데 겹쳐 있다가 휘리릭 펼쳐짐
  function deal() {
    const cards = [...hub.querySelectorAll('.jh-card')]; if (RM || !cards.length) return;
    const box = hub.querySelector('.jh-cards').getBoundingClientRect(), cx = box.left + box.width / 2, cy = box.top + box.height / 2;
    cards.forEach((c, i) => {
      const r = c.getBoundingClientRect(), dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2) + 60;
      c.animate([{ transform: `translate(${dx}px,${dy}px) rotate(${(i - 1) * 7}deg) scale(.82)`, opacity: 0 }, { transform: `translate(${dx * 0.9}px,${dy * 0.6}px) rotate(${(i - 1) * 9}deg) scale(.86)`, opacity: 1, offset: 0.25 }, { transform: 'none', opacity: 1 }],
        { duration: 900, delay: 260 + i * 110, easing: 'cubic-bezier(.2,1.25,.35,1)', fill: 'backwards' });
    });
  }
  function refreshMeta() { if (!hub) return; hub.querySelectorAll('.jh-card').forEach(c => { const m = c.querySelector('.m'); if (m) m.textContent = metaOf(c.dataset.go); }); }

  /* ---------- 위쪽 메뉴 ---------- */
  function buildNav() {
    nav = document.createElement('nav'); nav.className = 'jnav'; nav.setAttribute('aria-label', '사이트 메뉴'); nav.hidden = true;
    nav.innerHTML = `<div class="blobs" aria-hidden="true"><i class="blob b1"></i><i class="blob b2"></i></div><button type="button" class="home" data-go="hub" aria-label="처음으로">⌂</button>${PAGES.map(p => `<button type="button" data-go="${p.k}">${p.t}</button>`).join('')}
      <svg width="0" height="0" style="position:absolute"><filter id="jgoo"><feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b"/><feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"/></filter></svg>`;
    document.body.appendChild(nav);
    nav.querySelectorAll('button').forEach(b => b.addEventListener('click', () => go(b.dataset.go)));
  }
  function navMark(k) {
    if (!nav) return;
    nav.hidden = k === 'hub';
    let act = null; nav.querySelectorAll('button').forEach(b => { const on = b.dataset.go === k; b.setAttribute('aria-current', on ? 'page' : 'false'); if (on) act = b; });
    if (!act) return;
    requestAnimationFrame(() => { const nr = nav.getBoundingClientRect(), r = act.getBoundingClientRect(); nav.querySelectorAll('.blob').forEach(bl => { bl.style.left = (r.left - nr.left - 5) + 'px'; bl.style.width = r.width + 'px'; }); });
  }

  /* ---------- 전략게시판 ---------- */
  const zimg = r => { const f = window.JamZoneImg; if (!f || !r) return null; const n = String(r.name || '').replace(/\s*(토벌전)?$/, ''); return f(n + ' 토벌전') || f(n) || f(n.replace(/^절 /, '절 ') + ' 파괴작전') || null; };
  async function loadStrats() {
    let s = {}; try { const r = await fetch('./strategies.json?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) s = await r.json(); } catch (e) {}
    try { const l = JSON.parse(localStorage.getItem('jamkeon.sim') || '{}'); Object.entries(l).forEach(([k, v]) => { if (Array.isArray(v)) s[k] = (s[k] || []).concat(v.filter(x => !(s[k] || []).some(y => y.id === x.id))); }); } catch (e) {}
    return s;
  }
  async function buildBoard(pick) {
    if (!board) { board = document.createElement('div'); board.className = 'jb'; board.hidden = true; document.body.appendChild(board); }
    const S = await loadStrats(), R = (window.JAM_RAIDS || []).slice();
    board._n = Object.values(S).reduce((a, v) => a + (Array.isArray(v) ? v.length : 0), 0); refreshMeta();
    const cnt = r => (S[r.id] || []).length;
    const sel = pick || board._sel || (R.find(r => cnt(r)) || R[0] || {}).id;
    board._sel = sel;
    const sorted = R.slice().sort((a, b) => cnt(b) - cnt(a));
    board.innerHTML = `<div class="jb-in"><h1>전략게시판</h1><p class="lead">레이드를 고르고 판 위에 역할·장판·화살표를 올려 전략을 그려요. 관리자가 저장하면 부대 전체가 같이 보고, 3D로도 확인할 수 있어요.</p>
      <div class="jb-grid"><div class="jb-list"><input type="search" placeholder="레이드 찾기" aria-label="레이드 찾기">${sorted.map(r => { const im = zimg(r); return `<button type="button" class="jb-r" data-id="${esc(r.id)}" aria-current="${r.id === sel}"><span class="im"${im ? ` style="background-image:url('${im}')"` : ''}></span><span class="k">${esc(r.code || '')}</span><b>${esc(r.name)}</b><small>${cnt(r) ? '전략 ' + cnt(r) : '새로 그리기'}</small></button>`; }).join('')}</div>
      <div class="jb-main">${sel ? `<h2>${esc((R.find(r => r.id === sel) || {}).name || '')}</h2><div id="sim-root" data-raid="${esc(sel)}"></div>` : '<div class="jb-empty">레이드가 아직 없어요.</div>'}</div></div></div>`;
    board.querySelectorAll('.jb-r').forEach(b => b.addEventListener('click', () => buildBoard(b.dataset.id)));
    const q = board.querySelector('.jb-list input'); q.addEventListener('input', () => { const v = q.value.trim(); board.querySelectorAll('.jb-r').forEach(b => { b.hidden = !!v && !b.textContent.includes(v); }); });
  }

  /* ---------- 페이지 이동 ---------- */
  function show(k, push) {
    if (k === cur) return;
    const prev = cur; cur = k;
    if (push !== false) try { history.pushState({ jh: k }, '', location.pathname + location.search); } catch (e) {}
    if (k === 'hub') {
      if (window.JamReview && window.JamReview.isOpen()) window.JamReview.close(true);
      if (board) board.hidden = true;
      hub.hidden = false; hub.classList.remove('out'); hub.classList.add('in'); document.documentElement.style.overflow = 'hidden';
      setTimeout(() => hub.classList.remove('in'), 700); refreshMeta();
    } else {
      hub.classList.add('out'); setTimeout(() => { if (cur !== 'hub') hub.hidden = true; }, 650);
      document.documentElement.style.overflow = '';
      if (k === 'board') { buildBoard(); board.hidden = false; board.classList.remove('in'); void board.offsetWidth; board.classList.add('in'); }
      else if (board) board.hidden = true;
      if (k === 'review') {
        if (window.JamReview && window.JamAdmin && window.JamAdmin.on) { window.JamReview.open(); setTimeout(() => navMark('review'), 60); }
        else { cur = prev || 'hub'; if (cur === 'hub') { hub.hidden = false; hub.classList.remove('out'); } if (window.JamAdmin && window.JamAdmin.login) window.JamAdmin.login(); navMark(cur); return; }
      } else if (window.JamReview && window.JamReview.isOpen()) window.JamReview.close(true);
      if (k === 'notes') window.scrollTo(0, 0);
    }
    navMark(k);
  }
  // 카드를 화면 전체로 키운 뒤 다음 페이지
  function go(k, card) {
    if (k === 'review' && !(window.JamAdmin && window.JamAdmin.on)) { if (window.JamAdmin && window.JamAdmin.login) window.JamAdmin.login(); return; }
    if (!card || RM) { show(k); return; }
    const r = card.getBoundingClientRect(), p = PAGES.find(x => x.k === k) || {};
    const ex = document.createElement('div'); ex.className = 'jh-expand'; ex.style.setProperty('--to', p.to || '#f6f5f8');
    Object.assign(ex.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    // 카드 모양 그대로 복사해서 커지게 (글자는 커지면서 사라짐)
    const cl = card.cloneNode(true); Object.assign(cl.style, { position: 'absolute', left: 0, top: 0, width: r.width + 'px', height: r.height + 'px', margin: 0, transform: 'none', transition: 'opacity .35s', pointerEvents: 'none' });
    ex.appendChild(cl); document.body.appendChild(ex); requestAnimationFrame(() => { cl.style.opacity = '0'; });
    card.style.visibility = 'hidden';
    const a = ex.animate([{ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: '26px' }, { left: '0px', top: '0px', width: innerWidth + 'px', height: innerHeight + 'px', borderRadius: '0px' }],
      { duration: 640, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' });
    requestAnimationFrame(() => ex.classList.add('fill'));
    a.onfinish = () => {
      show(k);
      setTimeout(() => { card.style.visibility = ''; ex.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'ease', fill: 'forwards' }).onfinish = () => ex.remove(); }, 80);
    };
  }

  function boot() {
    addCss(); buildHub(); buildNav(); document.documentElement.classList.add('jh-on');
    try { history.replaceState({ jh: 'hub' }, '', location.pathname + location.search + (location.hash && location.hash !== '#회초리' ? location.hash : '')); } catch (e) {}
    // FFLogs 로그인에서 돌아온 경우(?code=)엔 회초리가 바로 열리니 입구는 건너뜀
    if (new URLSearchParams(location.search).get('code')) { cur = 'review'; hub.hidden = true; navMark('review'); }
    else { cur = 'hub'; document.documentElement.style.overflow = 'hidden'; requestAnimationFrame(deal); }
    addEventListener('popstate', e => { const s = e.state || {}; if (s.rv) return; show(s.jh || 'hub', false); });
    addEventListener('jam:review-close', () => { if (cur === 'review') { try { history.back(); } catch (e) { show('hub'); } } });
    let n = 0; const iv = setInterval(() => { refreshMeta(); if (++n > 20) clearInterval(iv); }, 500);
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot); else boot();
  window.JamHub = { go: k => go(k), show };
})();
