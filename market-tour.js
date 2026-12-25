/* market-tour.js — 💰 장터 「사용법 둘러보기」
 *
 * market.js 가 ❓(튜토리얼)를 누르거나, 이 브라우저에서 장터를 처음 열 때 한 번만 받음.
 *   처음 창: 🧭 장터 처음이에요? → 길 3개(짧은 둘러보기) · ▶ 10단계 전체 · 이 탭만 보기 · 다음에 할게요
 *   한 단계: 그 탭으로 실제로 넘어가서 짚는 곳만 밝게(흰 테두리 + 보라 빛) + 유리 말풍선 (몸통 + 꼬리 = 한 줄 패스)
 *   폰(≤600px): 말풍선이 아래에 붙음(꼬리 없음) · 짚는 곳은 화면 위쪽으로 올림
 * 어두운 막은 말풍선 밖 클릭을 전부 막음 (눌러도 아무 일 없음) · ✕ · Esc · SKIP 으로 언제든 끝.
 *
 * 다른 게시판 둘러보기도 이 말풍선을 그대로 씀: JamMarketTour.page(cfg, mode) — tour.js 가 tour-pages.js 의 단계를 넘김
 *   cfg = { name, e, intro, steps: [{ lb, sel: [선택자…], h, p, ex, tab }], fb, mount(), host(), list(), done() }
 */
(function () {
  'use strict';
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PHONE = () => matchMedia('(max-width:600px)').matches;
  const TABN = { price: '🔎 시세 검색', craft: '⚒️ 제작 수익', gather: '⛏️ 채집', exchange: '🪙 교환', track: '📈 재료 트래킹', cart: '🛒 장바구니', fav: '⭐ 즐겨찾기', set: '⚙️ 내 설정' };
  const css = `
.mt-ov{position:fixed;inset:0;z-index:72;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;color:#16151a;--pu:#4b3bd6;--ac:#221d3d;--sub:#6f6c78;--line:#e7e4ef}
.mt-ov *{box-sizing:border-box}
.mt-blk{position:absolute;inset:0;background:transparent;cursor:default}
.mt-blk.full{background:#120f24a6}
.mt-ring{position:fixed;left:0;top:0;width:0;height:0;border-radius:14px;pointer-events:none;box-shadow:0 0 0 4px #fff,0 0 0 10px #8b7cff70,0 0 34px 12px #8b7cff66,0 0 0 200vmax #120f24a6;transition:left .32s cubic-bezier(.3,.9,.3,1),top .32s cubic-bezier(.3,.9,.3,1),width .32s cubic-bezier(.3,.9,.3,1),height .32s cubic-bezier(.3,.9,.3,1),opacity .2s}
.mt-ring[hidden]{display:none}
.mt-bub{position:fixed;left:0;top:0;outline:none}
.mt-bub.in{animation:mtIn .26s cubic-bezier(.2,.9,.3,1.2) both}
@keyframes mtIn{from{opacity:0;transform:translateY(6px) scale(.97)}}
.mt-bub>svg{position:absolute;left:0;top:0;overflow:visible;pointer-events:none}
.mt-bub .mt-glass{position:absolute;left:0;top:0;-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);pointer-events:none}
.mt-bub .mt-in{position:absolute;padding:16px 18px 13px}
.mt-bub.sheet{left:12px!important;right:12px;top:auto!important;bottom:calc(12px + env(safe-area-inset-bottom));width:auto!important;border-radius:22px;background:#ffffffe6;-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);border:1px solid #fff;box-shadow:0 24px 60px -18px #000a,inset 0 1px 0 #fff;max-height:62vh;overflow:auto}
.mt-bub.sheet>svg,.mt-bub.sheet .mt-glass{display:none}
.mt-bub.sheet .mt-in{position:static;padding:14px 16px 12px}
.mt-no{font-size:11.5px;font-weight:800;color:var(--pu);letter-spacing:.04em;padding-right:30px}
.mt-h{margin:4px 0 6px;font-size:17px;font-weight:800;letter-spacing:-.02em;line-height:1.35;padding-right:24px}
.mt-p{margin:0;font-size:13.5px;line-height:1.65;color:#2e2a40}
.mt-ex{margin-top:8px;font-size:12.5px;line-height:1.6;background:#f4f2fbd9;border-radius:10px;padding:7px 10px;color:#4b4760}
.mt-nav{display:flex;align-items:center;gap:8px;margin-top:12px}
.mt-dots{flex:1;display:flex;gap:4px;flex-wrap:wrap;min-width:0}
.mt-dots i{width:7px;height:7px;border-radius:50%;background:#d6d1e8;transition:width .25s}.mt-dots i.on{background:var(--pu);width:18px;border-radius:999px}.mt-dots i.done{background:#a89ff0}
.mt-ov button{font:inherit;cursor:pointer;border:0;margin:0}
.mt-ov button:focus-visible{outline:2px solid var(--pu);outline-offset:2px}
.mt-b{font-size:12.5px;font-weight:800;padding:8px 12px;border-radius:10px;background:#f1eff8;color:#3b3752;white-space:nowrap}
.mt-b.pr{background:var(--ac);color:#fff}
.mt-b[disabled]{opacity:.4;cursor:default}
.mt-x{position:absolute;right:10px;top:10px;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:#f3f1f8;color:#6f6c78;font-size:13px;font-weight:800;line-height:1;z-index:1}
.mt-x:hover{background:#e9e6f3;color:#16151a}
.mt-bub .mt-x{right:8px;top:8px}
.mt-keys{font-size:11.5px;color:var(--sub);margin-top:8px}
.mt-kb{display:inline-block;border:1px solid #d6d1e8;border-bottom-width:2px;border-radius:6px;padding:0 5px;font-size:11px;font-weight:800;background:#fff;color:#4b4760;line-height:1.5}
.mt-modal{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(540px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;padding:26px 26px 20px;border-radius:26px;background:#ffffffe6;-webkit-backdrop-filter:blur(16px) saturate(1.3);backdrop-filter:blur(16px) saturate(1.3);border:1px solid #fff;box-shadow:0 30px 80px -20px #000a,inset 0 1px 0 #fff;text-align:center;outline:none}
.mt-modal.in{animation:mtPop .3s cubic-bezier(.2,.9,.3,1.15) both}@keyframes mtPop{from{opacity:0;transform:translate(-50%,-46%) scale(.96)}}
.mt-modal .big{font-size:40px;line-height:1.1}
.mt-modal h2{margin:6px 0 6px;font-size:22px;font-weight:800;letter-spacing:-.03em}
.mt-modal p{color:#4b4760;font-size:14px;line-height:1.7;margin:0}
.mt-route{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:16px 0 4px;text-align:left}
.mt-route button{display:block;text-align:left;border:1px solid var(--line);background:#fff;border-radius:14px;padding:10px 11px;font-size:12px;line-height:1.5;color:#4b4760;transition:transform .15s,box-shadow .15s,border-color .15s}
.mt-route button:hover{transform:translateY(-2px);border-color:#cfc6ff;box-shadow:0 10px 24px -14px #4b3bd6}
.mt-route b{display:block;font-size:13.5px;margin:2px 0 3px;color:#16151a}
.mt-route small{display:block;margin-top:4px;color:var(--pu);font-weight:700;font-size:11.5px}
.mt-act{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:16px}
.mt-skip{background:none!important;color:var(--sub);text-decoration:underline;text-underline-offset:3px;font-size:12.5px;font-weight:600;padding:8px 6px}
.mt-end .mt-route{grid-template-columns:repeat(2,minmax(0,1fr))}
@media(max-width:600px){.mt-route,.mt-end .mt-route{grid-template-columns:minmax(0,1fr)}.mt-modal{padding:22px 18px 16px}.mt-modal .big{font-size:34px}.mt-modal h2{font-size:20px}.mt-route button{padding:9px 11px}.mt-keys{display:none}}
@media(prefers-reduced-motion:reduce){.mt-ov *,.mt-ring{animation:none!important;transition:none!important}}
@media(prefers-color-scheme:dark){
.mt-ov{color:#eceaf3;--sub:#a09cb0;--line:#34313f;--ac:#cfc6ff;--pu:#b3a8ff}
.mt-modal,.mt-bub.sheet{background:#1f1d28e6;border-color:#3a3650}
.mt-p,.mt-modal p{color:#d6d2e4}.mt-ex{background:#2a2734d9;color:#c9c5d8}
.mt-b{background:#2e2b3a;color:#e4e0f0}.mt-b.pr{color:#16151a}.mt-x{background:#2e2b3a;color:#c9c5d8}
.mt-route button{background:#24212e;color:#c9c5d8}.mt-route b{color:#eceaf3}.mt-kb{background:#24212e;color:#c9c5d8;border-color:#3a3650}
.mt-dots i{background:#3a3650}}

/* 처음 창: 니즈별 길 · 글래스 버튼 */
.mt-needs{display:flex;flex-direction:column;gap:8px;margin:18px 0 4px;text-align:left}
.mt-need{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:12px;padding:11px 14px 11px 12px;border-radius:16px;background:linear-gradient(180deg,#ffffffd9,#f6f3ffb3);border:1px solid #ffffff;box-shadow:0 1px 0 #fff inset,0 6px 18px -12px #3b2fa0;transition:transform .18s,box-shadow .18s,background .18s}
.mt-need:hover{transform:translateY(-2px);background:linear-gradient(180deg,#fff,#efeaffcc);box-shadow:0 1px 0 #fff inset,0 14px 30px -14px #4b3bd6,0 0 0 1px #d9d1ff}
.mt-need:focus-visible{outline:2px solid #4b3bd6;outline-offset:2px}
.mt-need .ne{flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;font-size:21px;background:linear-gradient(180deg,#fff,#efeaff);box-shadow:0 1px 0 #fff inset,0 3px 10px -6px #4b3bd6}
.mt-need .nt{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}
.mt-need .nt b{font-size:15px;font-weight:800;color:#16151a;letter-spacing:-.02em}
.mt-need .nf{display:flex;flex-wrap:wrap;align-items:center;gap:4px 5px;font-size:12px;color:#5b5670}
.mt-need .nf i{font-style:normal;font-weight:650;padding:2px 8px;border-radius:999px;background:#ffffffb3;border:1px solid #e7e2f7;white-space:nowrap}
.mt-need .nf em{font-style:normal;color:#a49dc4;font-weight:800}
.mt-need .ng{flex:none;display:flex;align-items:center;gap:4px;font-size:12px;font-weight:800;color:var(--pu)}
.mt-need .ng em{font-style:normal;transition:transform .18s}
.mt-need:hover .ng em{transform:translateX(3px)}
.mt-act .mt-b{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:42px;padding:0 18px;border-radius:999px;font-size:13.5px;font-weight:800;letter-spacing:-.01em;color:#2b2742;white-space:nowrap;background:linear-gradient(180deg,#ffffffe6,#f3f0ffb3);border:1px solid #fff;-webkit-backdrop-filter:blur(10px) saturate(1.3);backdrop-filter:blur(10px) saturate(1.3);box-shadow:0 1px 0 #fff inset,0 8px 20px -12px #3b2fa0,0 0 0 1px #e4def8;transition:transform .18s,box-shadow .18s,background .18s,color .18s}
.mt-act .mt-b:hover{transform:translateY(-2px);background:linear-gradient(180deg,#fff,#ece6ffd9);box-shadow:0 1px 0 #fff inset,0 14px 28px -12px #4b3bd6,0 0 0 1px #cfc6ff;color:#3a2bb8}
.mt-act .mt-b:active{transform:translateY(0)}
.mt-act .mt-b:focus-visible{outline:2px solid #4b3bd6;outline-offset:2px}
.mt-act .mt-b.pr{color:#fff;background:linear-gradient(180deg,#7a6cf0d9,#4b3bd6e6);border-color:#ffffff66;box-shadow:0 1px 0 #ffffff80 inset,0 10px 24px -10px #4b3bd6,0 0 0 1px #4b3bd633}
.mt-act .mt-b.pr:hover{color:#fff;background:linear-gradient(180deg,#8b7ef5,#5444e0);box-shadow:0 1px 0 #ffffff99 inset,0 16px 32px -10px #4b3bd6,0 0 0 4px #4b3bd622}
.mt-act .mt-b.mt-skip{text-decoration:none!important;color:#6b6683;font-weight:700;background:linear-gradient(180deg,#ffffff8c,#f6f4ff66)!important;box-shadow:0 1px 0 #ffffffb3 inset,0 0 0 1px #e9e5f6}
.mt-act .mt-b.mt-skip:hover{color:#2b2742;background:linear-gradient(180deg,#fff,#f1edffcc)!important}
.mt-act{gap:10px;margin-top:18px}
@media(max-width:600px){.mt-need{padding:10px 11px;gap:10px}.mt-need .ne{width:34px;height:34px;font-size:18px}.mt-need .nt b{font-size:14px}.mt-need .ng{display:none}.mt-act .mt-b{height:40px;padding:0 15px;font-size:13px}.mt-act .mt-b.pr,.mt-act .mt-b[data-mt=tab]{flex:1 1 100%}}
@media(prefers-reduced-motion:reduce){.mt-need,.mt-act .mt-b{transition:none}.mt-need:hover,.mt-act .mt-b:hover{transform:none}}
@media(prefers-color-scheme:dark){.mt-need{background:linear-gradient(180deg,#2a2737d9,#221f2eb3);border-color:#3a3650;box-shadow:none}.mt-need:hover{background:#2e2a40}.mt-need .ne{background:#2e2a40;box-shadow:none}.mt-need .nt b{color:#eceaf3}.mt-need .nf{color:#c9c5d8}.mt-need .nf i{background:#24212e;border-color:#3a3650}
.mt-act .mt-b{color:#e4e0f0;background:linear-gradient(180deg,#2e2b3ae6,#24212eb3);border-color:#3a3650;box-shadow:0 0 0 1px #3a3650}.mt-act .mt-b:hover{color:#fff;background:#363247;box-shadow:0 12px 26px -12px #000,0 0 0 1px #6b5fe0}.mt-act .mt-b.mt-skip{color:#a09cb0;background:transparent!important;box-shadow:0 0 0 1px #3a3650}}

/* 단계 넘기기 버튼: 글래스 알약 */
.mt-nav{gap:8px;margin-top:14px}
.mt-nav .mt-b{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px;height:34px;padding:1px 15px 0;border-radius:999px;font-size:13px;font-weight:800;letter-spacing:-.01em;white-space:nowrap;color:#2b2742;background:linear-gradient(180deg,#ffffffe6,#f3f0ffb3);box-shadow:0 1px 0 #fff inset,0 6px 16px -10px #3b2fa0,0 0 0 1px #e4def8;transition:transform .16s,box-shadow .16s,background .16s,color .16s}
.mt-nav .mt-b:hover{transform:translateY(-1px);background:linear-gradient(180deg,#fff,#ece6ffd9);color:#3a2bb8;box-shadow:0 1px 0 #fff inset,0 10px 22px -10px #4b3bd6,0 0 0 1px #cfc6ff}
.mt-nav .mt-b.pr{color:#fff;background:linear-gradient(180deg,#7a6cf0,#4b3bd6);box-shadow:0 1px 0 #ffffff80 inset,0 8px 18px -8px #4b3bd6}
.mt-nav .mt-b.pr:hover{color:#fff;background:linear-gradient(180deg,#8b7ef5,#5444e0);box-shadow:0 1px 0 #ffffff99 inset,0 12px 24px -8px #4b3bd6,0 0 0 3px #4b3bd622}
.mt-nav .mt-b:active{transform:translateY(0)}
.mt-nav .mt-b:focus-visible{outline:2px solid #4b3bd6;outline-offset:2px}
.mt-nav .mt-b[disabled]{opacity:.38;cursor:default;transform:none;box-shadow:0 0 0 1px #e9e5f6}
.mt-bub .mt-in{cursor:pointer}
.mt-bub .mt-in button{cursor:pointer}
@media(prefers-reduced-motion:reduce){.mt-nav .mt-b{transition:none}.mt-nav .mt-b:hover{transform:none}}
@media(prefers-color-scheme:dark){.mt-nav .mt-b{color:#e4e0f0;background:#2e2b3a;box-shadow:0 0 0 1px #3a3650}.mt-nav .mt-b:hover{color:#fff;background:#363247;box-shadow:0 0 0 1px #6b5fe0}.mt-nav .mt-b.pr{color:#fff;background:linear-gradient(180deg,#7a6cf0,#4b3bd6)}}

/* 가운데 정렬 보정 (글꼴이 살짝 아래로 앉는 만큼 1px 위로) */
.mt-need{padding:13px 14px 11px}
.mt-need .ne{padding-bottom:1px;box-sizing:border-box;line-height:1}
.mt-need .ng{width:30px;height:30px;justify-content:center;border-radius:999px;background:#ffffffb3;box-shadow:0 0 0 1px #e7e2f7;font-size:14px;line-height:1}
.mt-need .ng em{display:block;transform:translateY(-.5px)}
.mt-need .ng{transition:transform .2s cubic-bezier(.2,.8,.3,1.3),background .18s,color .18s,box-shadow .18s}
.mt-need:hover .ng{background:#4b3bd6;color:#fff;transform:scale(1.08);box-shadow:0 6px 16px -6px #4b3bd6,0 0 0 4px #4b3bd61f}
.mt-need:hover .ng em{transform:translateY(-.5px)}
.mt-act .mt-b,.mt-nav .mt-b{padding-top:0;padding-bottom:.5px}
.mt-modal:focus{outline:none}
@media(prefers-color-scheme:dark){.mt-need .ng{background:#24212e;box-shadow:0 0 0 1px #3a3650}}

.mt-dots{flex-wrap:nowrap;gap:3px;overflow:hidden;align-items:center}
.mt-dots i{flex:0 1 5px;min-width:3px;width:5px;height:5px}
.mt-dots i.on{flex:0 0 14px;width:14px}
.mt-nav .mt-b{gap:5px;padding:0 14px}
.mt-nav .mt-b span{display:block;line-height:1;padding-bottom:1px}
.mt-chv{display:block;flex:none}
.mt-keys{display:flex;align-items:center;flex-wrap:wrap;gap:4px;line-height:1}
.mt-keys>span:not(.mt-kb){display:block;padding-bottom:1px}
.mt-keys em{font-style:normal;margin:0 2px;color:#b3aec6}
.mt-kb{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:19px;min-width:20px;padding:0 5px;line-height:normal;border-bottom-width:1px;box-shadow:0 1px 0 #d6d1e8}
/* 글씨 가운데: 줄 높이 = 알약 높이. padding-top 은 배율 80·90·100·125% 에서 픽셀로 재어 고름 (기본 1.5px · 잰 결과 짝수 높이 작은 글씨는 0 이 맞음) */
.mt-nav .mt-b.mt-b{line-height:34px;padding-top:1.5px;padding-bottom:0}.mt-nav .mt-b.mt-b span{line-height:inherit;padding-bottom:0}
.mt-need .nf.nf i{display:inline-flex;align-items:center;box-sizing:border-box;height:20px;line-height:20px;padding:1.5px 8px 0}
.mt-kb.mt-kb{line-height:19px;padding-top:0;padding-bottom:0}
/* SKIP: 영어 대문자라 글자가 가운데로 오게 위 여백 없이 (배율 80·90·100·125% 에서 잼) */
.mt-act .mt-b.mt-skip.mt-skip{padding-top:.4px}.mt-nav .mt-b.mt-sk.mt-sk{padding:.25px 10px 0;font-size:11.5px;letter-spacing:.06em;color:#6b6683;background:none;box-shadow:0 0 0 1px #dcd7ee}.mt-nav .mt-b.mt-sk:hover{color:#2b2742;background:#ffffffb3;box-shadow:0 0 0 1px #b9b0ea}
@media(prefers-color-scheme:dark){.mt-nav .mt-b.mt-sk.mt-sk{color:#b9b4cc;background:none;box-shadow:0 0 0 1px #3a3650}}
`;
  let st = null;
  function addCss() { if (st) return; st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }

  /* ---------- 말풍선 모양: 둥근 몸통 + 유선형 꼬리 = 한 줄 패스 (hub.js 말풍선과 같은 생각) ----------
   * 아래쪽 꼬리로 그린 다음 점만 옮겨서 위 · 왼쪽 · 오른쪽 꼬리도 만듦 (모서리는 원호 대신 곡선이라 뒤집어도 안 깨짐) */
  const TL = 16, K = 0.5523;
  function bubPath(W, H, side, at) {
    const vert = side === 'top' || side === 'bottom', w = vert ? W : H, h = vert ? H : W;
    const R = Math.min(18, h / 2, w / 2), tx = Math.max(R + 15, Math.min(w - R - 15, at));
    // 아래 꼬리 기준 점들 (몸통 0..w × 0..h, 꼬리 끝 = (tx, h + TL))
    const seg = [
      ['M', R, 0], ['L', w - R, 0], ['C', w - R + K * R, 0, w, R - K * R, w, R], ['L', w, h - R], ['C', w, h - R + K * R, w - R + K * R, h, w - R, h],
      ['L', tx + 15, h], ['C', tx + 7, h, tx + 2.5, h + TL * 0.45, tx, h + TL], ['C', tx - 1.5, h + TL * 0.5, tx - 6, h, tx - 15, h],
      ['L', R, h], ['C', R - K * R, h, 0, h - R + K * R, 0, h - R], ['L', 0, R], ['C', 0, R - K * R, R - K * R, 0, R, 0]
    ];
    // 옮기기: bottom 그대로 · top = 위아래 뒤집기 · right = x↔y · left = x↔y 후 좌우 뒤집기
    const map = (x, y) => side === 'bottom' ? [x, y] : side === 'top' ? [x, h + TL - y] : side === 'right' ? [y, x] : [h + TL - y, x];
    let d = '';
    for (const s of seg) { d += s[0]; for (let i = 1; i < s.length; i += 2) { const p = map(s[i], s[i + 1]); d += (i > 1 ? ' ' : '') + p[0].toFixed(1) + ',' + p[1].toFixed(1); } d += ' '; }
    return d + 'Z';
  }

  /* ---------- 단계 ---------- */
  const visible = el => {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false;
    if (el.closest('[hidden]')) return false;
    // 폰 · 좁은 화면에선 상세(.det)가 아래 시트라 닫혀 있으면 안 보임
    if (el.closest('.mkc .det') && matchMedia('(max-width:960px)').matches && !el.closest('.det.open')) return false;
    return true;
  };
  const q = s => typeof s === 'function' ? s() : PG ? (PG.mount && PG.mount() !== document.body ? PG.mount() : document).querySelector(s) : document.querySelector('.jmk ' + s);
  const secHas = (root, word) => () => { const r = document.querySelector('.jmk ' + root); if (!r) return null; return [...r.querySelectorAll('.sec')].find(x => x.textContent.indexOf(word) >= 0) || null; };
  const isEmpty = s => () => !!document.querySelector('.jmk ' + s);
  const S = {
    time: { tab: null, sel: ['.top .upd'], h: '시세는 매시간 새로 받아요', p: '「<b>n분 전 시세</b>」는 마지막으로 시세를 받은 때예요. <b>매시간</b> 새 시세로 바뀌어요.', ex: '점이 초록이면 최신, 노랑이면 3시간 넘게 그대로인 거예요. 마우스를 올리면 받은 시각이 나와요.<br>급할 땐 🔎 <b>시세 검색</b>에서 템을 고르고 <b>⟳ 새로</b>를 눌러요. 그 템만 <b>그 자리에서 바로</b> 새 시세를 받아요.' },
    price: { tab: 'price', sel: ['.mkp .sbox'], h: '템 이름으로 시세 찾기', p: '이름 일부나 <b>초성</b>(ㅇㅎㅁㅈ)으로도 찾아요. 고르면 한국 서버 5곳의 <b>서버별 최저가</b> · 매물 수 · 14일 판매가가 한 번에 나와요.', ex: '예: 「암흑물질」 → 👑 표시가 제일 싼 서버예요.' },
    price2: { tab: 'price', sel: ['.mkp .stab', '.mkp .welcome', '.mkp .res'], h: '서버별로 비교해요', p: '고른 템은 제일 싼 매물 5개, <b>서버별 최저가</b>, 최근 14일 시세 흐름이 같이 나와요.', ex: '아래 「☆ 즐겨찾기」 · 「📈 재료 트래킹에 담기」로 지켜볼 수도 있어요.' },
    set: { tab: 'set', sel: ['.sets>section:nth-child(1)', '.sets'], h: '계산 기준 맞추기', p: '<b>기준 서버</b> · 판매 품질(<b>NQ / HQ</b>) · 판매 도시(세금)를 고르고, 아래에서 내 <b>제작 · 채집 레벨</b>을 넣어요. 먼저 맞춰 두면 계산이 나한테 맞아요.', ex: '이 브라우저에만 저장돼요. 로그인 필요 없어요.' },
    set2: { tab: 'set', sel: ['.sets>section:nth-child(2)', '.sets'], h: '내 제작 레벨 넣기', p: '직업마다 레벨을 넣으면 그보다 높은 레시피는 순위에서 빠져요.', ex: '「전부 100」 · 「전부 90」 버튼으로 한 번에 바꿀 수도 있어요.' },
    set3: { tab: 'set', sel: ['.sets>section:nth-child(3)', '.sets'], h: '내 채집 레벨 넣기', p: '채집도 똑같아요. 내가 못 캐는 건 ⛏️ 채집 순위에서 빠져요.' },
    craft: { tab: 'craft', sel: ['.mkc .list .row[data-id]', '.mkc .list'], h: '뭘 만들면 남는지 한 줄로', p: '<b>1개당 남는 돈</b> = 판매가 − 재료비 − 세금이에요. <b>팔리는 속도</b>(하루 n개)가 클수록 빨리 팔려요.', ex: '줄 끝 <b>+</b> 를 누르면 🛒 장바구니에, 줄을 누르면 상세가 열려요. 상세의 <b>☆ 즐겨찾기</b>는 ⭐ 즐겨찾기 탭으로 가요.' },
    craftHero: { tab: 'craft', sel: ['.mkc .hero .best', '.mkc .hero'], h: '지금 제일 남는 장사', p: '맨 위 카드가 지금 기준으로 <b>제일 남는 템</b>이에요. 누르면 바로 상세가 열려요.', ex: '재료는 사기 · 만들기 · 채집 중 제일 싼 길로 계산해요.' },
    craftTools: { tab: 'craft', sel: ['.mkc .tools'], h: '서버 · 품질 바로 바꾸기', p: '이름 · 초성으로 찾고, <b>서버</b>와 <b>NQ / HQ</b>를 여기서 바로 바꿔 볼 수 있어요.', ex: '아래 「⚙ 필터 바꾸기」로 판매량 · 최소 이익 같은 조건도 고쳐요.' },
    gather: { tab: 'gather', sel: ['.mkc .list .row[data-id]', '.mkc .list'], h: '캐서 팔면 얼마', p: '캐서 바로 팔면 <b>1개에 얼마</b> 남는지(판매세 뺀 값)와 하루 몇 개 팔리는지 순위예요. 내 채집 레벨로 캘 수 있는 것만 나와요.', ex: '줄을 누르면 상세에 「🔨 이걸로 만들면」 — 이 재료로 만들어 팔면 얼마인지도 나와요.' },
    gather2: { tab: 'gather', sel: [secHas('.mkc .det', '이걸로 만들면'), '.mkc .det', '.mkc .hero .best'], h: '「🔨 이걸로 만들면」', p: '캐서 그냥 파는 것보다 <b>만들어 팔면</b> 더 남는지 상세에서 바로 비교해요.', ex: '상세의 <b>☆ 즐겨찾기</b>로 자주 캐는 템을 모아 둘 수 있어요.' },
    exchange: { tab: 'exchange', sel: ['.mkx-mode'], h: '화폐 1개당 몇 길', p: '군표 · 화폐 · 석판으로 바꿔서 팔면 <b>화폐 1개당 몇 길</b>인지 순위예요. 위 스위치로 「교환템 팔기」 · 「교환 재료로 만들기」를 바꿔요.' },
    exchange2: { tab: 'exchange', sel: ['.mkc .list .row[data-id]', '.mkc .list'], h: '오른쪽 숫자 = 화폐 1개당', p: '줄 끝 숫자가 화폐 1개를 써서 남는 길이에요. 꼬리표에 「몇 개 → 몇 개」 교환 비율이 붙어 있어요.', ex: '줄을 누르면 교환 장소까지 나와요.' },
    track: { tab: 'track', sel: ['.mkt .hero', '.mkt .emp', '.mkt .t-main'], h: '재료, 지금 살 때일까?', p: '담아 둔 재료마다 14일 가격으로 판단해요. 🟢 <b>살 때</b> · 🟡 <b>보통</b> · 🔴 <b>기다려</b>.', ex: () => isEmpty('.mkt .emp')() ? '아직 비어 있으면 아래 칩을 눌러 많이 쓰는 재료를 바로 담아 볼 수 있어요.' : '🔴 이면 급하지 않을 때 조금 기다렸다 사는 게 좋아요.' },
    track2: { tab: 'track', sel: ['.mkt .det .tch', '.mkt .det .facts', '.mkt .emp .sg2', '.mkt .hero', '.mkt .emp'], h: '가격 띠 = 보통 가격대', p: '그래프의 <b>연보라 띠</b>가 평소 가격대예요. 지금 최저가가 띠보다 아래면 쌀 때, 위면 비쌀 때예요.', ex: () => isEmpty('.mkt .emp')() ? '아직 비어 있으면 이 칩 중 하나를 눌러 담아 보세요. 그러면 품목 상세에 그래프가 나와요.' : null },
    track3: { tab: 'track', sel: ['.mkt .det .plan', '.mkt .hero .card:nth-child(3)', '.mkt .hero', '.mkt .tools', '.mkt .emp'], h: '🛒 구매 계획', p: '필요 수량을 넣으면 <b>어느 서버에서 몇 개</b> 사면 제일 싼지 싼 매물부터 골라 줘요.', ex: '말도 안 되게 싼 미끼 매물은 빼고 계산해요.' },
    cart: { tab: 'cart', sel: ['.mcart .tb', '.mcart .emp'], h: '어느 서버에서 살까?', p: '재료마다 <b>서버 5곳 값</b>을 나란히 보여 주고 <b>가장 싼 칸</b>에 표시해요. 상점에서 팔거나 캘 수 있는 재료는 「안 사고」 칸에 나와요.', ex: () => isEmpty('.mcart .emp')() ? '비어 있으면 위에서 만들 물건을 찾아 담아요.' : '산 건 체크하고, 가진 게 있으면 × 옆 숫자를 줄여요.' },
    cart2: { tab: 'cart', sel: ['.mcart .smb', '.mcart .emp'], h: '다 만들어 팔면 얼마', p: '<b>남는 돈</b>과 재료값, 들를 곳이 몇 군데인지 보여 줘요. 만들 횟수를 바꾸면 바로 다시 계산해요.', ex: '「제작 도우미로 보내기」를 누르면 새 리스트로 옮겨서 길 안내까지 해 줘요.' },
    fav: { tab: 'fav', sel: ['.mfav .fk4', '.mfav .emp'], h: '자주 하는 것 모아 보기', p: '<b>☆</b> 로 담은 완성품 · 채집물 · 교환템을 한곳에서 남는 돈 · 시세 변화 · 재료 상태로 봐요.', ex: '줄을 누르면 재료와 📝 <b>메모</b>가 펼쳐져요 (이 브라우저에만 저장).' },
    fav2: { tab: 'fav', sel: ['.mfav .fcard', '.mfav .fchips', '.mfav .emp'], h: '메모 · 바로 담기', p: '줄을 누르면 재료(1회)와 <b>메모</b> 칸이 나와요. 🛒 버튼으로 장바구니에 바로 담을 수도 있어요.', ex: () => isEmpty('.mfav .emp')() ? '비어 있으면 아래 추천 완성품을 눌러 바로 담아 볼 수 있어요.' : null },
    help: { tab: null, lb: '❓ 다시 보기', sel: ['.jtr-q'], h: '❓ 다시 보고 싶으면 여기', p: '오른쪽 위 <b>? 버튼</b>을 누르면 이 둘러보기를 언제든 처음부터 다시 볼 수 있어요.', ex: '누르면 전체 둘러보기 · 하고 싶은 일별 짧은 코스 · 지금 탭만 보기 중에 고를 수 있어요.' }
  };
  const FULL = ['price', 'craft', 'gather', 'exchange', 'track', 'cart', 'fav', 'set', 'time', 'help']; // 탭 줄 왼쪽부터 차례로
  const ROUTES = {
    money: { e: '💰', q: '장사할 품목을 찾는다면', t: '돈 되는 제작 찾기', d: '⚙️ 내 설정 → ⚒️ 제작 수익 → 🛒 장바구니', steps: ['set', 'set2', 'craft', 'cart', 'help'] },
    gather: { e: '⛏️', q: '캐서 팔고 싶다면', t: '캐서 팔기', d: '⛏️ 채집 → ⭐ 즐겨찾기', steps: ['gather', 'gather2', 'fav', 'help'] },
    cheap: { e: '📉', q: '싼 재료를 찾고 있다면', t: '재료 싸게 사기', d: '📈 재료 트래킹 → 🛒 장바구니', steps: ['track', 'track2', 'track3', 'cart', 'help'] }
  };
  const MINI = { price: ['price', 'price2'], craft: ['craftHero', 'craft', 'craftTools'], gather: ['gather', 'gather2'], exchange: ['exchange', 'exchange2'], track: ['track', 'track2', 'track3'], cart: ['cart2', 'cart'], fav: ['fav', 'fav2'], set: ['set', 'set2', 'set3'] };

  /* ---------- 상태 ---------- */
  let PG = null, PGS = {}; // 다른 게시판 둘러보기 중이면 그 설정 · 단계
  const SD = k => (PG ? PGS : S)[k];
  let A = null, ov = null, blk = null, ring = null, box = null, list = null, idx = 0, kind = '', prevFocus = null, tick = 0, mo = null;
  let cur = null; // { el, rank, t0, scrolled, last }
  const host = () => PG ? (PG.host && PG.host()) || null : (A && A.host && A.host()) || document.querySelector('.jmk-host');
  const curTab = () => (A && A.tab && A.tab()) || ((document.querySelector('.jmk .seg .on') || {}).dataset || {}).tab || 'craft';

  function build() {
    addCss();
    if (ov && ov.isConnected) return;
    ov = document.createElement('div'); ov.className = 'mt-ov'; ov.setAttribute('role', 'presentation');
    ov.innerHTML = '<div class="mt-blk"></div><div class="mt-ring" hidden></div><div class="mt-pane"></div>';
    blk = ov.firstChild; ring = ov.children[1]; box = ov.children[2];
    // 어두운 곳 클릭: 아무 일 없음 (밑에 있는 탭 · 버튼이 안 눌리게)
    ['click', 'mousedown', 'pointerdown', 'touchstart', 'wheel'].forEach(k => blk.addEventListener(k, e => { if (k !== 'wheel' && k !== 'touchstart') e.preventDefault(); e.stopPropagation(); if (k === 'click' && STEPK()) next(); }, { passive: k === 'wheel' || k === 'touchstart' }));
    ov.addEventListener('click', onClick);
    (PG && PG.mount && PG.mount() || document.body).appendChild(ov); // 맨 위 층 창(공격대) 안에서는 그 창 안에 넣어야 보임
    document.addEventListener('keydown', onKey, true);
    addEventListener('resize', place); addEventListener('scroll', place, true);
    const h = host();
    if (h && 'MutationObserver' in window) { mo = new MutationObserver(() => { if (h.hidden || !h.isConnected || (h.tagName === 'DIALOG' && !h.open)) close(); }); mo.observe(h, { attributes: true, attributeFilter: ['hidden', 'open'] }); }
    prevFocus = document.activeElement;
  }
  function close() {
    clearInterval(tick); tick = 0; cur = null; list = null;
    document.removeEventListener('keydown', onKey, true);
    removeEventListener('resize', place); removeEventListener('scroll', place, true);
    if (mo) { mo.disconnect(); mo = null; }
    if (ov) { ov.remove(); ov = null; }
    if (PG) { const d = PG.done; PG = null; PGS = {}; if (d) try { d(); } catch (e) {} }
    const f = prevFocus; prevFocus = null;
    if (f && f.isConnected && f.focus) try { f.focus({ preventScroll: true }); } catch (e) {}
  }
  const kb = t => `<span class="mt-kb">${t}</span>`, CHV = l => `<svg class="mt-chv" viewBox="0 0 10 10" width="9" height="9" aria-hidden="true"><path d="${l ? 'M6.5 1.5 3 5l3.5 3.5' : 'M3.5 1.5 7 5 3.5 8.5'}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const X = '<button type="button" class="mt-x" data-mt="close" aria-label="둘러보기 닫기">✕</button>';

  /* ---------- 처음 창 · 끝 화면 ---------- */
  function modal(html, cls) {
    build(); clearInterval(tick); tick = 0; cur = null;
    ring.hidden = true; blk.classList.add('full');
    box.innerHTML = `<div class="mt-modal ${cls || ''}${RM() ? '' : ' in'}" role="dialog" aria-modal="true" aria-labelledby="mtTitle" tabindex="-1">${X}${html}</div>`;
    const m = box.firstChild, f = m; // 창 자체에 포커스: 첫 버튼에 포커스 테두리가 떠서 한쪽으로 쏠려 보이지 않게 (Tab 누르면 버튼으로)
    try { f.focus({ preventScroll: true }); } catch (e) {}
  }
  function welcome() {
    kind = 'welcome';
    const routes = Object.entries(ROUTES).map(([k, r]) => `<button type="button" class="mt-need" data-mt="route" data-r="${k}"><span class="ne" aria-hidden="true">${r.e}</span><span class="nt"><b>${r.q}</b><span class="nf">${r.d.split(' → ').map(x => `<i>${x}</i>`).join('<em aria-hidden="true">›</em>')}</span></span><span class="ng" aria-hidden="true"><em>→</em></span></button>`).join('');
    const tn = TABN[curTab()] || '';
    modal(`<div class="big" aria-hidden="true">🧭</div><h2 id="mtTitle">장터에는 처음이시죠?</h2>
      <p>탭 8개가 각각 뭘 하는지 <b>30초면 끝나요</b>.<br>화면을 실제로 넘기면서 짚어 줄게요.</p>
      <div class="mt-needs" role="list">${routes}</div>
      <div class="mt-act"><button type="button" class="mt-b pr" data-mt="full">▶ 둘러보기 시작 (30초)</button><button type="button" class="mt-b" data-mt="tab">이 탭만 보기${tn ? ' · ' + tn : ''}</button><button type="button" class="mt-b mt-skip" data-mt="close">SKIP</button></div>`, 'mt-wel');
  }
  // 다른 게시판의 처음 창
  function pwelcome() {
    kind = 'welcome';
    modal(`<div class="big" aria-hidden="true">${PG.e || '🧭'}</div><h2 id="mtTitle">${PG.name}에는 처음이시죠?</h2>
      <p>${PG.intro || ''}<br>화면을 실제로 짚어 가며 알려 드릴게요.</p>
      <div class="mt-act"><button type="button" class="mt-b pr" data-mt="pfull">▶ 둘러보기 시작 (${Object.keys(PGS).length}단계)</button>${PG.list ? '<button type="button" class="mt-b" data-mt="plist">📋 처음 안내 목록</button>' : ''}<button type="button" class="mt-b mt-skip" data-mt="close">SKIP</button></div>`, 'mt-wel');
  }
  function ending() {
    kind = 'end';
    const where = PHONE() ? '오른쪽 위' : '오른쪽 아래';
    modal(`<div class="big" aria-hidden="true">🎉</div><h2 id="mtTitle">다 둘러봤어요!</h2>
      <p>헷갈리면 ${where} <b>❓</b> 버튼을 눌러요.<br>전체 · 짧은 코스 · 지금 탭만 골라서 다시 볼 수 있어요.</p>
      <div class="mt-needs" role="list">${[['craft', '💰', '돈 되는 제작부터 찾아볼래요', '⚒️ 제작 수익 열기'], ['set', '⚙️', '내 레벨부터 넣을래요', '⚙️ 내 설정 열기']].map(([t, e, q, d]) => `<button type="button" class="mt-need" data-mt="goto" data-t="${t}"><span class="ne" aria-hidden="true">${e}</span><span class="nt"><b>${q}</b><span class="nf"><i>${d}</i></span></span><span class="ng" aria-hidden="true"><em>→</em></span></button>`).join('')}</div>
      <div class="mt-act"><button type="button" class="mt-b pr" data-mt="close">닫기</button></div>`, 'mt-end');
  }

  /* ---------- 단계 보여 주기 ---------- */
  // 새 탭으로 넘어갈 땐 먼저 그 탭 버튼을 짚고(「이제 ○○ 탭을 볼게요」) 다음 단계에서 설명
  const TABP = { price: '템 이름으로 지금 시세를 찾는 탭이에요.', craft: '뭘 만들어 팔면 남는지 순위로 보는 탭이에요.', gather: '캐서 바로 팔면 얼마인지 보는 탭이에요.', exchange: '화폐 · 군표로 바꿔 팔면 얼마인지 보는 탭이에요.', track: '재료를 지금 살 때인지 지켜보는 탭이에요.', cart: '만들 것을 담아 장보기 목록을 만드는 탭이에요.', fav: '자주 하는 것을 모아 보는 탭이에요.', set: '서버 · 품질 · 내 레벨을 맞추는 탭이에요.' };
  function expand(keys) { const out = []; let t = null;
    keys.filter(x => S[x]).forEach(x => { const tb = S[x].tab; if (tb && tb !== t) { const ik = 'tab@' + tb; if (!S[ik]) S[ik] = { tab: null, lb: TABN[tb], sel: ['.seg [data-tab="' + tb + '"]'], h: '이제 ' + TABN[tb] + ' 탭을 볼게요', p: (TABP[tb] || '') + ' 이 탭을 누르면 열려요.' }; out.push(ik); } if (tb) t = tb; out.push(x); });
    return out; }
  function start(keys, k) { list = (k === 'mini' ? keys : expand(keys)).filter(x => SD(x)); kind = k; idx = 0; if (!list.length) return close(); build(); show(); }
  function go(t) { if (!t || !A || !A.go) return; if (curTab() !== t) A.go(t); }
  function show() {
    const s = SD(list[idx]); if (!s) return;
    if (PG) { if (s.tab) { const t = q(s.tab); if (t && !t.classList.contains('on') && t.getAttribute('aria-selected') !== 'true') try { t.click(); } catch (e) {} } } else go(s.tab);
    blk.classList.remove('full');
    const n = list.length, last = idx === n - 1, lastTxt = kind === 'mini' ? '끝 ✓' : '';
    const ex = typeof s.ex === 'function' ? s.ex() : s.ex;
    const tn = s.lb || (PG ? PG.name : s.tab ? TABN[s.tab] : '🕒 시세 시각');
    box.innerHTML = `<div class="mt-bub${RM() ? '' : ' in'}" role="dialog" aria-modal="true" aria-labelledby="mtH" aria-describedby="mtP" tabindex="-1">
      <svg aria-hidden="true"><defs><linearGradient id="mtG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--mt-g1,#fff)" stop-opacity=".9"/><stop offset="1" stop-color="var(--mt-g2,#f3f0ff)" stop-opacity=".78"/></linearGradient><filter id="mtS" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#05031a" flood-opacity=".38"/></filter></defs><path class="sh" fill="url(#mtG)" stroke="#fff" stroke-opacity=".95" stroke-width="1.4" filter="url(#mtS)"/></svg>
      <div class="mt-glass"></div>
      <div class="mt-in">${X}<div class="mt-no">${idx + 1} / ${n} · ${tn}</div><h3 class="mt-h" id="mtH">${s.h}</h3><p class="mt-p" id="mtP">${s.p}</p>${ex ? `<div class="mt-ex">${ex}</div>` : ''}
      <div class="mt-nav"><div class="mt-dots" aria-hidden="true">${list.map((_, i) => `<i class="${i === idx ? 'on' : i < idx ? 'done' : ''}"></i>`).join('')}</div><button type="button" class="mt-b mt-sk" data-mt="close" aria-label="둘러보기 건너뛰기"><span>SKIP</span></button><button type="button" class="mt-b" data-mt="prev"${idx ? '' : ' disabled'} aria-label="이전 단계">${CHV(1)}<span>이전</span></button><button type="button" class="mt-b pr" data-mt="next">${last && lastTxt ? `<span>${lastTxt}</span>` : `<span>다음</span>${CHV(0)}`}</button></div>
      <div class="mt-keys"><span>아무 데나 누르거나</span>${kb(CHV(1))}${kb(CHV(0))}<span>로 넘기기</span><em aria-hidden="true">·</em>${kb('Esc')}<span>그만 보기</span></div></div></div>`;
    const dark = matchMedia('(prefers-color-scheme: dark)').matches, bub = box.firstChild;
    if (dark) { bub.style.setProperty('--mt-g1', '#2a2734'); bub.style.setProperty('--mt-g2', '#1f1d28'); bub.querySelector('path').setAttribute('stroke', '#4a4560'); }
    cur = { el: null, rank: 99, t0: Date.now(), scrolled: false, last: '' };
    resolve(); place();
    const nb = bub.querySelector('[data-mt="next"]'); try { nb.focus({ preventScroll: true }); } catch (e) {}
    clearInterval(tick); tick = setInterval(() => { resolve(); place(); }, 200);
  }
  // 짚을 곳 찾기: 앞에 적은 것일수록 우선 · 없으면 뒤의 것부터 잡았다가 6초 안에 앞의 게 나오면 바꿈 · 끝내 없으면 탭 버튼
  function resolve() {
    if (!cur || !list) return;
    const s = SD(list[idx]), age = Date.now() - cur.t0, curOk = !!cur.el && visible(cur.el);
    if (typeof s.ex === 'function') { // 비었는지에 따라 예시 글이 바뀜 (탭이 늦게 그려져도 맞게)
      const inn = box.querySelector('.mt-bub .mt-in'), v = s.ex() || '', ex = inn && inn.querySelector('.mt-ex');
      if (inn && (ex ? ex.innerHTML : '') !== v) { if (ex && v) ex.innerHTML = v; else if (ex) ex.remove(); else if (v) inn.querySelector('.mt-p').insertAdjacentHTML('afterend', `<div class="mt-ex">${v}</div>`); cur.last = ''; }
    }
    let found = null, rank = 99;
    for (let i = 0; i < s.sel.length; i++) { const el = q(s.sel[i]); if (visible(el)) { found = el; rank = i; break; } }
    if (found) {
      if (found !== cur.el && (!curOk || cur.rank >= 98 || rank <= cur.rank || age < 6000)) {
        const moved = !curOk || cur.rank >= 98 || rank < cur.rank;
        cur.el = found; cur.rank = rank; if (moved) cur.scrolled = false;
      }
    } else if (!curOk) {
      // 기다리는 동안 · 끝내 못 찾으면 그 탭 버튼(시세 시각은 탭 줄)을 짚음
      const tb = PG ? (PG.fb ? q(PG.fb) : null) : document.querySelector(s.tab ? `.jmk .seg [data-tab="${s.tab}"]` : '.jmk .top .upd') || document.querySelector('.jmk .seg');
      if (tb && tb !== cur.el) { cur.el = tb; cur.rank = 98; cur.scrolled = false; }
    }
    if (cur.el && !cur.scrolled) scrollTo(cur.el);
  }
  function scrollTo(el) {
    cur.scrolled = true;
    const seg = el.closest('.seg'); if (seg) { const l = el.offsetLeft - (seg.clientWidth - el.offsetWidth) / 2; seg.scrollTo({ left: Math.max(0, l), behavior: RM() ? 'auto' : 'smooth' }); }
    let sc = el.closest('.jb');
    if (!sc && PG) { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowY; if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight + 4) { sc = p; break; } } }
    sc = sc || document.scrollingElement; if (!sc) return;
    const r = el.getBoundingClientRect(), vh = innerHeight, top0 = 74;
    let want;
    if (PHONE()) {
      const sheet = box.firstChild && box.firstChild.offsetHeight || 260, room = vh - sheet - 24 - top0;
      want = r.height < room ? top0 + Math.max(0, (room - r.height) / 3) : top0;
    } else want = r.height < vh - top0 - 40 ? Math.max(top0, (vh - r.height) / 2 - 60) : top0;
    const dy = r.top - want; if (Math.abs(dy) < 4) return;
    if (sc === document.scrollingElement) window.scrollBy({ top: dy, behavior: RM() ? 'auto' : 'smooth' });
    else sc.scrollBy({ top: dy, behavior: RM() ? 'auto' : 'smooth' });
  }
  // 동그란 테두리 + 말풍선 자리 (스크롤 · 크기 바뀔 때마다)
  function place() {
    if (!ov || !cur || !list) return;
    const bub = box.firstChild; if (!bub || !bub.classList.contains('mt-bub')) return;
    const el = cur.el && cur.el.isConnected ? cur.el : null, vw = document.documentElement.clientWidth, vh = innerHeight, phone = PHONE();
    bub.classList.toggle('sheet', phone);
    // 폰: 아래 시트에 가리는 부분은 빼고 위쪽만 밝게
    const floor = phone ? bub.getBoundingClientRect().top - 8 : vh - 4;
    let r = null;
    if (el) {
      const b = el.getBoundingClientRect(), pad = el.closest('.seg') ? 3 : 6;
      const L = Math.max(4, b.left - pad), T = Math.max(4, b.top - pad), Rr = Math.min(vw - 4, b.right + pad), B = Math.min(floor, b.bottom + pad);
      if (Rr - L > 6 && B - T > 6) r = { left: L, top: T, right: Rr, bottom: B, width: Rr - L, height: B - T };
    }
    const key = (r ? [r.left, r.top, r.width, r.height].map(Math.round).join() : 'x') + '|' + vw + 'x' + vh + (phone ? 'p' + Math.round(floor) : '');
    if (key === cur.last) return; cur.last = key;
    if (r) {
      ring.hidden = false; blk.classList.remove('full');
      const rad = el && (el.closest('.seg') || el.matches('.upd')) ? 999 : 16;
      Object.assign(ring.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: Math.min(rad, r.height / 2 + 4) + 'px' });
    } else { ring.hidden = true; blk.classList.add('full'); }
    const svg = bub.querySelector('svg'), path = svg.querySelector('path'), glass = bub.querySelector('.mt-glass'), inn = bub.querySelector('.mt-in');
    if (phone) { bub.style.width = bub.style.height = ''; return; }
    const W = Math.min(360, vw - 24); inn.style.width = W + 'px'; inn.style.left = inn.style.top = '0px';
    const H = inn.offsetHeight, need = H + TL + 10;
    let side = 'none', x, y, at = 0;
    if (r) {
      const below = vh - r.bottom, above = r.top, right = vw - r.right, left = r.left;
      // 넓은 곳(목록 줄 등)은 왼쪽 쪽을, 작은 곳은 가운데를 가리킴
      const ax = r.width > W ? r.left + Math.min(90, r.width / 4) : r.left + r.width / 2;
      const ay = r.height > H ? r.top + Math.min(44, r.height / 3) : r.top + r.height / 2;
      if (below >= need + 8) side = 'top';            // 말풍선이 아래 → 꼬리는 위
      else if (above >= need + 8) side = 'bottom';    // 말풍선이 위 → 꼬리는 아래
      else if (right >= W + TL + 18) side = 'left';
      else if (left >= W + TL + 18) side = 'right';
      if (side === 'top' || side === 'bottom') {
        x = Math.max(12, Math.min(vw - W - 12, ax - 56)); at = ax - x;
        y = side === 'top' ? r.bottom + 6 : r.top - 6 - H - TL;
      } else if (side === 'left' || side === 'right') {
        y = Math.max(12, Math.min(vh - H - 12, ay - 44)); at = ay - y;
        x = side === 'left' ? r.right + 6 : r.left - 6 - W - TL;
      }
    }
    if (side === 'none') { // 들어갈 데가 없으면 화면 아래쪽에 꼬리 없이
      x = Math.max(12, (vw - W) / 2); y = Math.max(12, vh - H - 16);
      const d = rectPath(W, H);
      svg.setAttribute('width', W); svg.setAttribute('height', H); path.setAttribute('d', d);
      glass.style.width = W + 'px'; glass.style.height = H + 'px'; glass.style.clipPath = `path('${d}')`; glass.style.webkitClipPath = glass.style.clipPath;
      Object.assign(bub.style, { left: x + 'px', top: y + 'px', width: W + 'px', height: H + 'px' }); return;
    }
    const vert = side === 'top' || side === 'bottom', CW = vert ? W : W + TL, CH = vert ? H + TL : H;
    const d = bubPath(W, H, side, at);
    svg.setAttribute('width', CW); svg.setAttribute('height', CH); path.setAttribute('d', d);
    glass.style.width = CW + 'px'; glass.style.height = CH + 'px'; glass.style.clipPath = `path('${d}')`; glass.style.webkitClipPath = glass.style.clipPath;
    inn.style.left = (side === 'left' ? TL : 0) + 'px'; inn.style.top = (side === 'top' ? TL : 0) + 'px';
    Object.assign(bub.style, { left: Math.round(x) + 'px', top: Math.round(y) + 'px', width: CW + 'px', height: CH + 'px' });
  }
  function rectPath(W, H) { const R = 18; return `M${R},0 L${W - R},0 C${W - R + K * R},0 ${W},${R - K * R} ${W},${R} L${W},${H - R} C${W},${H - R + K * R} ${W - R + K * R},${H} ${W - R},${H} L${R},${H} C${R - K * R},${H} 0,${H - R + K * R} 0,${H - R} L0,${R} C0,${R - K * R} ${R - K * R},0 ${R},0 Z`; }

  const STEPK = () => !!list && (kind === 'full' || kind === 'route' || kind === 'mini') && !!document.querySelector('.mt-bub');
  function next() { if (!list) return; if (idx < list.length - 1) { idx++; show(); } else if (kind === 'mini') close(); else ending(); }
  function prev() { if (!list || idx === 0) return; idx--; show(); }
  function onClick(e) {
    const b = e.target.closest('[data-mt]');
    if (!b) { if (STEPK() && e.target.closest('.mt-bub') && !e.target.closest('button,a,input,select,textarea')) next(); return; } // 둘러보기 중엔 화면 아무 데나 누르면 다음
    const a = b.dataset.mt;
    if (a === 'close') close();
    else if (a === 'next') next();
    else if (a === 'prev') prev();
    else if (a === 'full') start(FULL, 'full');
    else if (a === 'pfull') start(Object.keys(PGS), 'mini');
    else if (a === 'plist') { const f = PG && PG.list; close(); if (f) f(); }
    else if (a === 'route') { const R = ROUTES[b.dataset.r]; if (R) start(R.steps, 'route'); }
    else if (a === 'tab') startTab();
    else if (a === 'goto') { const t = b.dataset.t; close(); go(t); }
  }
  function onKey(e) {
    if (!ov) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (list && cur && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault(); e.stopPropagation(); if (e.key === 'ArrowRight') next(); else prev(); return;
    }
    if (e.key === 'Tab') { // 포커스는 창 · 말풍선 안에서만 돎
      const f = [...box.querySelectorAll('button:not([disabled])')]; if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      e.preventDefault(); e.stopPropagation();
      const n = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i < 0 || i === f.length - 1 ? 0 : i + 1);
      f[n].focus({ preventScroll: true });
      return;
    }
    // 그 밖의 키는 말풍선 밖(장터 화면)으로 안 넘어가게
    if (!box.contains(e.target)) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); } }
  }
  function startTab(t) { const k = t || curTab(); start(MINI[k] || MINI.craft, 'mini'); }

  window.JamMarketTour = {
    // mode: 'welcome' (처음 창) · 'tab' (지금 탭만) · 'full'
    open(api, mode, t) {
      if (ov) close(); PG = null; PGS = {};
      A = api || A;
      if (mode === 'tab') startTab(t);
      else if (mode === 'full') start(FULL, 'full');
      else welcome();
    },
    // 다른 게시판 둘러보기 · mode: 'welcome' (처음 창) · 'full' (바로 1단계부터)
    page(cfg, mode) {
      if (ov) close();
      PG = cfg; PGS = {}; (cfg.steps || []).forEach((x, i) => { PGS['p' + i] = Object.assign({ tab: null }, x); });
      if (!Object.keys(PGS).length) { PG = null; return; }
      if (mode === 'full') start(Object.keys(PGS), 'mini'); else pwelcome();
    },
    close, isOpen: () => !!ov
  };
})();
