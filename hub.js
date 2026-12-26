/* hub.js — 입구 화면(공략일지 · 회초리 · 전략게시판 · 장터 · 채집 도우미 · 보물지도) + 위쪽 리퀴드 글래스 메뉴 + 전략게시판 페이지
 *
 * 처음 들어오면 휴양지 바다 배경 위에 카드 네 장이 펼쳐짐. 카드를 누르면 그 카드가 화면 전체로 커지면서 다음 페이지로 넘어감.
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
/* ---- 글자 ---- */
.jh-bg{position:fixed;inset:0;overflow:hidden;background:#2b2a17}
.jh-clk{position:absolute;top:22px;left:clamp(14px,2.2vw,26px);z-index:3;display:flex;align-items:center;gap:5px;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;pointer-events:none;user-select:none;white-space:nowrap}.jh-clk .t{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:15px;line-height:15px;padding:0 4px .5px 4.4px;border-radius:3px;border:1px solid #fff7e2;background:linear-gradient(#fffaf0,#eadcbc);color:#2a2112;font-size:9.5px;font-weight:900;letter-spacing:.04em;box-shadow:0 0 4px rgba(255,170,60,.8),0 0 8px rgba(214,124,26,.45)}@supports (text-box:trim-both cap alphabetic){.jh-clk .t{display:inline-block;height:auto;line-height:1;text-box:trim-both cap alphabetic;padding:3px 4px 3px 4.4px}} /* 글꼴과 상관없이 대문자 높이만 남기고 위아래 같은 여백 → 항상 가운데 */.jh-clk .t+b{margin-right:6px}.jh-clk b:last-child{margin-right:0}.jh-clk b{font-size:15px;font-weight:500;color:#fffaf0;font-variant-numeric:tabular-nums;letter-spacing:.03em;text-shadow:0 0 3px rgba(255,166,50,.95),0 0 7px rgba(214,120,20,.6),0 1px 1px rgba(40,20,0,.85)}@media (max-width:560px){.jh-clk{top:20px}.jh-clk b{font-size:13.5px}}
.jh-bg i{position:absolute;inset:-40px;background:url('./assets/fc-house-blur.jpg?v=2') center 50%/cover no-repeat;transform:scale(1.04);animation:jhBg 28s ease-in-out infinite alternate}
@keyframes jhBg{to{transform:scale(1.1) translate(-1.2%,-.8%)}}
.jh-bg::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%,rgba(255,255,255,.12),rgba(255,255,255,0) 55%,rgba(6,30,52,.12) 100%)}
.jh-in{position:relative;min-height:100%;display:grid;place-items:center;padding:40px 18px;box-sizing:border-box}
.jh-cards{display:flex;gap:clamp(26px,5vw,72px);align-items:center;justify-content:center;flex-wrap:wrap}
.jh-going,.jh-going *{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;animation-play-state:paused!important}
.jh-card{all:unset;box-sizing:border-box;position:relative;display:block;width:clamp(128px,14vw,200px);aspect-ratio:1;cursor:pointer;border-radius:28%;transition:transform .35s cubic-bezier(.2,.8,.2,1),filter .35s;will-change:transform;filter:drop-shadow(0 18px 26px rgba(3,20,48,.45))}
.jh-card svg{display:block;width:100%;height:100%;overflow:visible}
.jh-card:hover{transform:translateY(-8px) scale(1.06);filter:drop-shadow(0 26px 34px rgba(3,20,48,.5)) drop-shadow(0 0 22px rgba(120,190,255,.55))}
.jh-card:active{transform:translateY(-2px) scale(.98)}
.jh-card:focus-visible{outline:3px solid #ffe7a6;outline-offset:6px}
.jh-card .shine{position:absolute;inset:7%;border-radius:24%;pointer-events:none;overflow:hidden}
.jh-card .shine::before{content:"";position:absolute;top:-60%;left:-80%;width:50%;height:220%;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.55),rgba(255,255,255,0));transform:rotate(25deg);transition:left .7s cubic-bezier(.3,.7,.2,1)}
.jh-card:hover .shine::before{left:130%}
.jh-bub{position:fixed;left:0;top:0;z-index:2147483600;pointer-events:none;opacity:0;transform:translate(var(--bx,0),var(--by,0)) scale(.55);transform-origin:var(--ox,0) var(--oy,100%);transition:opacity .16s,transform .24s cubic-bezier(.3,1.5,.5,1)}
.jh-bub.on{opacity:1;transform:translate(var(--bx,0),var(--by,0)) scale(1)}
.jh-bub.on.mv{transition:opacity .16s;will-change:transform}
.jh-bub svg{position:absolute;left:0;top:0;overflow:visible}
.jh-bub span{position:relative;display:block;padding:12px 20px 11px;white-space:nowrap;font:800 19px/1.15 "Pretendard Variable",Pretendard,system-ui,sans-serif;letter-spacing:-.02em;color:#10244a}
.jh-bub.long span{white-space:normal;max-width:min(380px,calc(100vw - 40px));padding:8px 13px 8px;font:600 12.5px/1.5 "Pretendard Variable",Pretendard,system-ui,sans-serif;letter-spacing:-.01em;word-break:keep-all;overflow-wrap:anywhere}
.jh-bub.mid span{padding:9px 15px 8px;font:750 15px/1.2 "Pretendard Variable",Pretendard,system-ui,sans-serif}
.jh-bub.sm span{padding:5px 11px 6px;font:700 12.5px/1.2 "Pretendard Variable",Pretendard,system-ui,sans-serif}
.jh-bub.one span{padding:6px 12px 7px;font:700 12.5px/1.45 "Pretendard Variable",Pretendard,system-ui,sans-serif;max-width:min(480px,calc(100vw - 40px));white-space:normal;word-break:keep-all;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
@media(hover:none){.jh-bub{display:none}}
@media(max-width:560px){.jh-cards{gap:22px 26px;max-width:340px}.jh-card{width:min(36vw,150px)}}
/* 카드 → 화면 전체 */
/* ---- 위쪽 메뉴 (리퀴드 글래스) ---- */
/* 접힌 알약(지금 게시판) → 마우스 · 키보드 · 톡 누르면 아이콘 줄이 펼쳐짐. 자리가 모자라면(gd) 아래로 격자 */
.jnav{--w0:120px;--w1:598px;position:fixed;z-index:70;left:50%;top:12px;transform:translateX(-50%);box-sizing:border-box;width:var(--w0);height:40px;border-radius:999px;
  background:rgba(255,255,255,.62);border:1px solid rgba(255,255,255,.85);-webkit-backdrop-filter:blur(16px) saturate(1.6);backdrop-filter:blur(16px) saturate(1.6);box-shadow:0 14px 30px -18px rgba(10,40,70,.45),inset 0 1px 0 rgba(255,255,255,.9);font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;color:#0f2a47;transition:width .34s cubic-bezier(.3,1.2,.4,1),height .22s,top .22s}
.jnav.jnav button{all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent}
.jnav.jnav button:focus-visible{outline:2px solid #6d4fe0;outline-offset:3px;border-radius:12px}
.jnav.jnav .cur{position:absolute;left:0;top:50%;transform:translateY(-50%);display:inline-flex;align-items:center;gap:7px;height:38px;padding:0 13px 0 6px;transition:opacity .16s .12s}
.jnav .ci{display:block;width:28px;height:28px;flex:none}.jnav .ci svg,.jnav .ic svg{display:block;width:100%;height:100%;overflow:visible}
.jnav .cn{display:inline-flex;align-items:center;height:38px;box-sizing:border-box;padding-top:1px;line-height:38px;font-size:13px;font-weight:700;white-space:nowrap;word-break:keep-all}
.jnav .cv{width:11px;height:11px;flex:none;opacity:.55;transition:transform .2s}
.jnav.jnav .row{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;flex-wrap:nowrap;width:max-content;margin:0;gap:6px;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .14s,visibility 0s .14s}
.jnav.jnav .t{position:relative;display:block;flex:none;width:42px;height:42px}
.jnav .ic{position:relative;display:block;width:42px;height:42px;transition:transform .16s cubic-bezier(.2,.8,.2,1),filter .16s;filter:drop-shadow(0 3px 5px rgba(3,20,48,.28))}
.jnav .t[aria-current="page"] .ic::before{content:'';position:absolute;inset:-4px;border-radius:12px;background:#0f2a47;z-index:-1}
.jnav .nm{position:absolute;left:50%;top:calc(100% + 13px);transform:translate(-50%,-4px);height:24px;line-height:24px;box-sizing:border-box;padding:1px 10px 0;border-radius:999px;background:#0f2a47;color:#fff;font-size:12.5px;font-weight:700;white-space:nowrap;word-break:keep-all;opacity:0;pointer-events:none;transition:opacity .12s,transform .16s}
.jnav.open{width:var(--w1);height:56px;top:8px}.jnav.open .cur{opacity:0;pointer-events:none;transition-delay:0s}
.jnav.jnav.open .row{opacity:1;visibility:visible;pointer-events:auto;transition:opacity .2s .12s}
.jnav:not(.gd) .t:hover,.jnav:not(.gd) .t:focus-visible{z-index:3}
.jnav:not(.gd) .t:hover .ic,.jnav:not(.gd) .t:focus-visible .ic{transform:scale(1.16);filter:drop-shadow(0 4px 8px rgba(3,20,48,.35)) drop-shadow(0 0 8px rgba(109,79,224,.55))}
.jnav:not(.gd) .t:hover .nm,.jnav:not(.gd) .t:focus-visible .nm{opacity:1;transform:translate(-50%,0)}
.jnav.gd,.jnav.gd.open{width:var(--w0);height:40px;top:12px}.jnav.gd.open .cur{opacity:1;pointer-events:auto}.jnav.gd.open .cv{transform:rotate(180deg)}
.jnav.jnav.gd .row{top:48px;transform:translateX(-50%);width:366px;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px 0;box-sizing:border-box;padding:16px 8px 12px;border-radius:22px;background:#fdfdff;border:1px solid #fff;box-shadow:0 22px 40px -18px rgba(10,40,70,.5)}
.jnav.jnav.gd .t{width:auto;height:auto;display:flex;flex-direction:column;align-items:center;gap:7px;z-index:0}.jnav.gd .ic{width:44px;height:44px}
.jnav.gd .nm{position:static;transform:none;opacity:1;height:18px;line-height:18px;padding:0 4px;background:none;color:inherit;font-size:11.5px}
/* 연말 앨범에서만: 가는 막대로 접어 둠 → 마우스를 대거나 누르면 원래 메뉴 (누르는 자리는 막대보다 넉넉하게) */
.jnav.slim:not(.open){width:112px;height:26px;top:0;background:none;border-color:transparent;-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:none}
.jnav::before{content:'';position:absolute;left:50%;top:50%;width:64px;height:5px;margin:-2.5px 0 0 -32px;border-radius:3px;background:rgba(255,255,255,.88);box-shadow:0 0 0 1px rgba(15,30,45,.22),0 2px 8px rgba(10,20,30,.4);opacity:0;pointer-events:none;transition:opacity .16s}
.jnav.slim:not(.open)::before{opacity:1}
.jnav.jnav.slim:not(.open) .cur{opacity:0;left:0;top:0;width:100%;height:100%;padding:0;transform:none;overflow:hidden;transition-delay:0s}
.jnf{--w:120px;all:unset;box-sizing:border-box;position:fixed;z-index:70;top:12px;left:calc(50% + var(--w)/2 + 8px);width:40px;height:40px;padding:5px;border-radius:50%;cursor:pointer;-webkit-tap-highlight-color:transparent;background:rgba(253,253,255,.78);border:1px solid #fff;-webkit-backdrop-filter:blur(16px) saturate(1.3);backdrop-filter:blur(16px) saturate(1.3);box-shadow:0 14px 30px -18px rgba(10,40,70,.6);transition:left .34s cubic-bezier(.3,1.2,.4,1),top .22s,opacity .16s,visibility 0s}
.jnf.jnf[hidden]{display:none}.jnf svg{display:block;width:28px;height:28px;overflow:visible;transition:transform .16s cubic-bezier(.2,.8,.2,1)}.jnf:hover svg{transform:scale(1.12)}.jnf:focus-visible{outline:2px solid #6d4fe0;outline-offset:3px}
.jnav.slim:not(.open)+.jnf,.jnf.on{opacity:0;visibility:hidden;pointer-events:none;transition:opacity .12s,visibility 0s .12s}.jnav.sf{opacity:0;visibility:hidden;pointer-events:none}
.jnf-h{position:fixed;z-index:2147483200;top:8px;left:50%;width:min(620px,calc(100vw - 24px));height:57px;margin-left:calc(min(620px,100vw - 24px)/-2);pointer-events:none}.jnf-h .jfn{pointer-events:auto}
@media(max-width:560px){.jnf{left:calc(20px + var(--w))}}
@media(prefers-color-scheme:dark){.jnf{background:rgba(30,34,44,.72);border-color:rgba(255,255,255,.14);box-shadow:0 14px 30px -18px #000}}
@media(prefers-reduced-motion:reduce){.jnf,.jnf *{transition:none!important}}
.jnav.slim:not(.open):focus-within::before{box-shadow:0 0 0 2px #6d4fe0,0 2px 8px rgba(10,20,30,.4)}
@media(max-width:560px){.jnav,.jnav.open{left:12px;transform:none}.jnav.slim:not(.open){left:50%;transform:translateX(-50%)}.jnav.jnav.gd .row{left:0;transform:none;width:min(366px,calc(100vw - 24px))}}
@media(prefers-color-scheme:dark){.jnav{background:rgba(30,34,44,.72);border-color:rgba(255,255,255,.14);box-shadow:0 14px 30px -18px #000;color:#e8ecf3}.jnav .t[aria-current="page"] .ic::before{background:#e8ecf3}.jnav.jnav.gd .row{background:#1e222c;border-color:rgba(255,255,255,.14)}}
@media(prefers-reduced-motion:reduce){.jnav,.jnav *{transition:none!important}}
html.jh-pad body{padding-top:0}
/* ---- 입구: 유리 단축바(독) ---- */
.jh-in.jd{display:flex;flex-direction:column;align-items:stretch;place-items:initial;padding:clamp(28px,6vh,72px) 24px 34px;gap:26px}
.jd-top{max-width:1100px}
.jd-ttl{margin:0;color:#fff;font:900 clamp(34px,4.4vw,58px)/1.05 "Pretendard Variable",Pretendard,system-ui,sans-serif;letter-spacing:-.04em;text-shadow:0 4px 24px rgba(6,30,60,.35);white-space:nowrap}
.jd-sub{margin:10px 0 0;color:rgba(255,255,255,.88);font-size:14px;font-weight:600;letter-spacing:.01em;text-shadow:0 1px 8px rgba(6,30,60,.4);white-space:nowrap}
.jd-sc{display:flex;flex-wrap:wrap;gap:14px;margin-top:clamp(22px,6vh,64px)}
.jd-c{all:unset;box-sizing:border-box;cursor:pointer;width:214px;padding:13px 16px 14px;border-radius:16px;background:rgba(255,255,255,.17);border:1px solid rgba(255,255,255,.5);-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);box-shadow:0 12px 30px -18px rgba(4,24,50,.55);color:#fff;transition:transform .2s,background .2s}
.jd-c:hover{transform:translateY(-3px);background:rgba(255,255,255,.26)}
.jd-c:focus-visible{outline:2px solid #ffe7a6;outline-offset:3px}
.jd-c b{display:block;font-size:14px;font-weight:800;letter-spacing:-.01em;white-space:nowrap}
.jd-c .v{display:block;margin-top:6px;font-size:22px;font-weight:900;letter-spacing:-.02em;font-variant-numeric:tabular-nums;white-space:nowrap}
.jd-c small{display:block;margin-top:3px;font-size:12px;font-weight:600;opacity:.85;white-space:nowrap}
.jh-dock{--n:14;--g:clamp(7px,.86vw,16px);--p:clamp(11px,.95vw,18px);margin:0 auto;display:flex;align-items:flex-end;gap:var(--g);padding:var(--p);border-radius:32px;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.45);-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);box-shadow:0 18px 40px -22px rgba(4,24,50,.6),inset 0 1px 0 rgba(255,255,255,.5)}
.jh-dock .sl{--z:min(108px,calc((100vw - 50px - 2*var(--p) - (var(--n) - 1)*var(--g))/var(--n)));position:relative;flex:none;box-sizing:border-box;width:var(--z);height:var(--z);border-radius:22px;transform-origin:50% 100%;transition:transform .2s cubic-bezier(.2,.8,.2,1);will-change:transform}
.jh-dock .sl.em{background:rgba(255,255,255,.08);border:1px dashed rgba(255,255,255,.42)}
.jh-dock .jh-card.sl{aspect-ratio:auto;border-radius:22px;filter:drop-shadow(0 6px 10px rgba(3,20,48,.35))}
.jh-dock .jh-card.sl:hover{filter:drop-shadow(0 10px 16px rgba(3,20,48,.45)) drop-shadow(0 0 14px rgba(120,190,255,.5))}
.jh-dock .jh-card.sl:active{transform:scale(.95)}
.jh-dock .sl .ic{display:block;width:100%;height:100%}
.jh-dock .sl .ic svg{display:block;width:100%;height:100%}
.jh-dock .sl .k{position:absolute;right:7px;bottom:5px;font:800 12px/1 "Pretendard Variable",Pretendard,system-ui,sans-serif;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.8),0 0 3px rgba(0,0,0,.6);pointer-events:none}
.jh-dock .sl .lb{position:absolute;left:50%;bottom:calc(100% + 12px);transform:translateX(-50%) translateY(4px);height:32px;padding:1px 14px 0;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;border-radius:16px;background:rgba(16,28,48,.82);color:#fff;font:800 15px/32px "Pretendard Variable",Pretendard,system-ui,sans-serif;letter-spacing:-.01em;white-space:nowrap;word-break:keep-all;opacity:0;pointer-events:none;transition:opacity .15s,transform .15s}
/* 마우스 올린 칸 키우기: 크기 대신 transform 으로 (자리가 안 밀려서 커졌다 줄었다 떨리지 않음) */
@media(hover:hover) and (min-width:761px){.jh-dock .jh-card.sl:hover{transform:scale(1.38);z-index:2}.jh-dock .sl:has(+ .sl:hover){transform:translateX(-14px) scale(1.17)}.jh-dock .sl:hover + .sl{transform:translateX(14px) scale(1.17)}.jh-dock .sl:has(+ .sl + .sl:hover){transform:translateX(-7px) scale(1.05)}.jh-dock .sl:hover + .sl + .sl{transform:translateX(7px) scale(1.05)}
.jh-dock .sl .lb{transform-origin:50% 100%}.jh-dock .sl:hover .lb{opacity:1;transform:translateX(-50%) scale(.725)}.jh-dock .sl:focus-visible .lb{opacity:1;transform:translateX(-50%)}}
.jh-dock .sl:focus-visible{outline:3px solid #ffe7a6;outline-offset:3px}
.jh-dock .sl .nw{position:absolute;top:-7px;right:-7px;height:17px;padding:1px 6px 0;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;border-radius:9px;background:#ff5a5f;color:#fff;font:900 9.5px/17px "Pretendard Variable",Pretendard,system-ui,sans-serif;letter-spacing:.02em;pointer-events:none;box-shadow:0 2px 6px rgba(120,0,10,.35)}
.jh-dock .sl .nw{top:-8px;right:-8px}
@media(max-width:760px){.jh-dock.jh-cards{max-width:none}.jh-dock{display:grid;--z5:min(62px,calc((100vw - 82px)/5));grid-template-columns:repeat(5,var(--z5));gap:27px 8px;padding:14px 10px 30px;border-radius:26px}.jh-dock.c4{grid-template-columns:repeat(4,var(--z5));justify-content:space-evenly}.jh-dock .sl{--z:var(--z5)!important}.jh-in.jd{padding-left:14px;padding-right:14px}.jh-dock .sl .k{display:none}.jh-dock .sl .lb{opacity:1;bottom:auto;top:calc(100% + 4px);transform:translateX(-50%);height:18px;padding:0 0;background:none;font-size:11.5px;line-height:18px;text-shadow:0 1px 4px rgba(0,0,0,.6)}.jd-sc{gap:10px}.jd-c{width:calc(50% - 5px);padding:11px 12px 12px}.jd-c .v{font-size:19px}.jd-sub{white-space:normal}}
/* 검색 막대 (독 위 · 누르거나 / · Ctrl+K) */
.jh-in.jd{gap:20px}.jh-find{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:12px;width:100%;height:58px;padding:0 12px 0 18px;border-radius:18px;background:rgba(16,24,50,.62);border:1px solid rgba(255,255,255,.34);-webkit-backdrop-filter:blur(16px) saturate(1.4);backdrop-filter:blur(16px) saturate(1.4);box-shadow:0 16px 34px -18px rgba(4,10,30,.8),inset 0 1px 0 rgba(255,255,255,.22);color:#fff;font:650 16px/24px "Pretendard Variable",Pretendard,system-ui,sans-serif;letter-spacing:-.01em;white-space:nowrap;transition:background .15s}.jh-find:hover{background:rgba(16,24,50,.78)}.jh-find:focus-visible{outline:3px solid #ffe7a6;outline-offset:3px}
.jh-find svg{width:20px;height:20px;flex:none;color:#ffd96b}.jh-find span{flex:1;padding-top:1px}.jh-find i{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:26px;height:26px;line-height:26px;padding:0 7px;border-radius:7px;background:rgba(255,255,255,.13);color:#dfe6fb;font-size:12.5px;font-weight:700;font-style:normal;box-shadow:inset 0 -1.5px 0 rgba(0,0,0,.3)}
/* 검색 막대는 위쪽 · 단축바는 맨 아래. 누르면 이 자리(.jh-fw)에서 아래로 펼쳐짐 (find.js 의 inl) */
.jh-fw{position:relative;z-index:6;width:min(620px,100%);margin:clamp(40px,9vh,120px) auto 0;flex:none}.jh-in.jd>.jh-dock{margin-top:auto}
@media(max-width:760px){.jh-fw{margin-top:46px}.jh-find{height:52px}.jh-find i{display:none}}
@media(max-width:380px){.jd-ttl{font-size:30px}}
@media(hover:none){.jd-sub .kb{display:none}}

/* ---- 🔔 공용 알람 (오른쪽 위 늘 떠 있음) ---- */
body:has(.jal:not([hidden])) .jbell,body:has(.fbppt,.fbrp,.jdpp,.jlec,.jgl,.tppt) .jbell,body:has(.fbppt,.fbrp,.jdpp,.jlec,.jgl,.tppt) .jbp{display:none!important}body:has(dialog.rv[open]) .jbell{top:12px!important;right:calc(clamp(12px,2vw,24px) + 44px)!important;width:36px;height:36px}body:has(dialog.rv[open]) .jbell.jpip{right:calc(clamp(12px,2vw,24px) + 88px)!important}.jbell{position:fixed;top:14px;right:14px;z-index:70;display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;box-sizing:border-box;padding:0;border-radius:50%;border:1px solid rgba(255,255,255,.85);background:rgba(255,255,255,.62);color:#2b2550;cursor:pointer;-webkit-backdrop-filter:blur(16px) saturate(1.5);backdrop-filter:blur(16px) saturate(1.5);box-shadow:0 8px 22px -12px rgba(20,30,70,.45);transition:right .25s,transform .15s,background .2s}
.jbell:hover{background:rgba(255,255,255,.85)}.jbell:active{transform:scale(.94)}.jbell:focus-visible{outline:2px solid #6d4fe0;outline-offset:2px}
.jbell[hidden]{display:none}
html.jtop-lift .jbell,html.jtop-lift .jbp,html.jtop-lift .jhw-panel{z-index:2147483100}
.jbell.jpip.on{background:#6d4fe0;border-color:#6d4fe0;color:#fff}
.jbell svg{width:19px;height:19px}
.jbell.ring svg{animation:jbellR 1s ease-in-out 2}@keyframes jbellR{0%,100%{transform:rotate(0)}20%{transform:rotate(16deg)}40%{transform:rotate(-14deg)}60%{transform:rotate(9deg)}80%{transform:rotate(-5deg)}}
.jbell b{position:absolute;top:-4px;right:-4px;display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;box-sizing:border-box;padding:1px 5px 0;line-height:14px;border-radius:999px;background:#e5484d;color:#fff;font-size:10.5px;font-weight:800;white-space:nowrap;border:2px solid #fff}
.jbell b[hidden]{display:none}
.jbp{--ink:#221d3d;--sub:#6b6585;--line:#e7e3f3;--pri:#6d4fe0;--ok:#16a36a;--card:#ffffffd8;position:fixed;top:60px;right:14px;z-index:71;width:min(440px,calc(100vw - 28px));max-height:calc(100vh - 80px);overflow:auto;overscroll-behavior:contain;box-sizing:border-box;padding:14px 14px 16px;border-radius:22px;background:rgba(248,247,252,.9);border:1px solid #fff;-webkit-backdrop-filter:blur(20px) saturate(1.4);backdrop-filter:blur(20px) saturate(1.4);box-shadow:0 28px 60px -26px rgba(20,30,70,.55);color:var(--ink);font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:14px;line-height:20px;transform-origin:calc(100% - 20px) -10px;animation:jbpIn .28s cubic-bezier(.2,1,.3,1)}
.jbp[hidden]{display:none}
@keyframes jbpIn{from{opacity:0;transform:translateY(-6px) scale(.96)}}
.jbp .jbp-h{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 2px 10px}
.jbp .jbp-h b{font-size:16px;font-weight:800;white-space:nowrap}
.jbp .jbp-x{all:unset;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;cursor:pointer;color:var(--sub)}.jbp .jbp-x:hover{background:#0000000d}
.jbp .card{background:var(--card);border:1px solid #fff;border-radius:16px;box-shadow:0 12px 30px -24px #2a2a6a88}
.jbp .pl{display:inline-flex;align-items:center;justify-content:center;height:20px;box-sizing:border-box;padding:0 8px;line-height:20px;border-radius:999px;font-size:11.5px;font-weight:700;white-space:nowrap;flex:none;background:#ecebf2;color:var(--sub)}
.jbp .lst{padding:2px 12px 6px;background:#ffffffe6}
.jbp .emp{padding:26px 16px;text-align:center;color:var(--sub);font-size:13px;line-height:21px}
.jbp .emp b{display:block;color:var(--ink);font-size:14.5px;margin-bottom:2px}
.jbp .gacol{display:block!important}.jbp .gacol>div+div{margin-top:14px}
.jbp h2{display:flex;align-items:center;gap:6px;margin:0 2px 8px;font-size:14px;font-weight:800;white-space:nowrap}
.jbp .gan{margin:0 0 12px!important}
.jbp .gai-r{grid-template-columns:minmax(0,1fr) auto!important;grid-template-areas:"m m" "n a";row-gap:8px!important;column-gap:10px!important}
.jbp .gai-m{grid-area:m}.jbp .gai-n{grid-area:n;display:flex;align-items:baseline;gap:8px}.jbp .gai-n b,.jbp .gai-n small{display:inline!important;white-space:nowrap}.jbp .gai-a{grid-area:a}
.jbp .ic{flex:none;width:40px;height:40px;border-radius:9px;background:#2a2740;box-shadow:0 2px 6px rgba(20,20,60,.25);object-fit:cover}
.jbp .ice{display:inline-flex;align-items:center;justify-content:center;font-size:21px;background:#e8e4fb;box-shadow:none}
.jbp .nm{min-width:0;flex:1}
.jbp .t1{display:flex;align-items:center;gap:6px;min-width:0;font-weight:700;font-size:14.5px}.jbp .t1 b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.jbp .t2{margin-top:4px;line-height:16px;font-size:12px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jbp .chs{display:flex;gap:2px;padding:3px;border-radius:999px;background:#ece9f4;overflow-x:auto;scrollbar-width:none;min-width:0;width:max-content;max-width:100%}.jbp .chs::-webkit-scrollbar{display:none}
.jbp .ch{all:unset;display:inline-flex;align-items:center;justify-content:center;height:28px;box-sizing:border-box;padding:0 10px;line-height:28px;border-radius:999px;font-size:12.5px;font-weight:650;color:#4b4760;cursor:pointer;white-space:nowrap;transition:background .2s,color .2s}
.jbp .ch:hover{color:var(--ink)}.jbp .ch.on{background:#fff;color:var(--ink);box-shadow:0 2px 8px -3px #2a2a6a55}.jbp .ch:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
@media(max-width:560px){.jbp{top:58px;right:8px;width:calc(100vw - 16px)}}
@media(prefers-color-scheme:dark){
.jbell{background:rgba(31,29,40,.7);border-color:#3a3650;color:#eceaf3}.jbell:hover{background:rgba(42,39,52,.9)}.jbell b{border-color:#1f1d28}
.jbp{--ink:#eceaf3;--sub:#a09cb0;--line:#34313f;--card:#1f1d28d8;background:rgba(24,23,31,.92);border-color:#34313f}
.jbp .card{border-color:#2e2b3a}.jbp .chs{background:#2a2734}.jbp .ch{color:#c9c5d8}.jbp .ch.on{background:#3a3650;color:#fff}.jbp .ice{background:#2e2b3a}.jbp .lst{background:#1f1d28e6}.jbp .pl{background:#2e2b3a}.jbp .jbp-x:hover{background:#ffffff12}
}
/* ---- 전략게시판 ---- */
.jb{position:fixed;inset:0;z-index:55;overflow:auto;background:var(--bg,#f6f5f8);color:var(--ink,#16151a);font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif}
.jb.in>*{animation:jbIn .55s cubic-bezier(.2,.8,.2,1) backwards}@keyframes jbIn{from{opacity:0;transform:translateY(18px)}}
.jb-in{max-width:1500px;margin:0 auto;padding:78px clamp(16px,4vw,48px) 60px}
.jb h1{margin:0;font:700 clamp(34px,4vw,54px)/1 'Gowun Batang',serif;letter-spacing:-.04em}
.jb .lead{margin:10px 0 0;color:var(--sub,#6f6c78);font-size:14px;max-width:640px;line-height:1.6}
.jb-head{display:flex;align-items:flex-end;gap:18px 28px;flex-wrap:wrap;margin-bottom:22px}
.jb-pick{display:inline-flex;align-items:center;gap:10px;font-size:13px;font-weight:700;color:var(--sub,#6f6c78)}
.jb-pick select{font:inherit;font-size:15px;font-weight:700;color:var(--ink,#16151a);padding:10px 40px 10px 14px;border-radius:12px;border:1px solid var(--line,#dddbe2);background:var(--card,#fff) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%23555' stroke-width='1.8' fill='none'/%3E%3C/svg%3E") right 14px center/12px no-repeat;appearance:none;-webkit-appearance:none;min-width:240px;cursor:pointer}
.jbx .jb-head{margin:2px 0 16px}
.jb-main h2{margin:0 0 12px;font-size:22px;font-weight:800;letter-spacing:-.02em}
.wxgo{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;flex:none;width:fit-content;align-self:center;height:24px;margin:0;padding:1px 11px 0;border:0;box-shadow:inset 0 0 0 1px color-mix(in srgb,currentColor 26%,transparent);border-radius:12px;background:none;color:inherit;font-family:inherit;font-size:12px;font-weight:650;line-height:24px;letter-spacing:0;white-space:nowrap;cursor:pointer}.fz-tile .wxgo,.sa-l>.wxgo{margin-top:7px}.wxgo:hover{background:color-mix(in srgb,currentColor 9%,transparent)}
.jb-empty{padding:60px 20px;text-align:center;color:var(--sub,#6f6c78);border:1.5px dashed var(--line,#dddbe2);border-radius:18px}
`;
  let st = null;
  function addCss() { if (st) return; st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }

  /* ---------- 카드 그림 (선 그림) ---------- */
  /* 파판 메인 메뉴 아이콘 느낌: 금테 둥근 사각 + 파란 바탕 + 흰 문양 */
  // 문양은 그림 범위(getBBox) 한가운데가 파란 네모 한가운데(60,60)에 오도록 옮겨 둠
  const MID = { n: [0, -2], r: [-1.5, -2.1], b: [0, -2], m: [0, -3], g: [0, -.75], t: [0, 0], a: [0, -1], k: [1.5, 0], p: [0, 0], s: [-2.5, .5], q: [1, 0], e: [-1, 1], f: [-2, 3], h: [0, 2], z: [-1.2, .2], u: [-6, 6.2] };
  function badge(id, glyph, o = {}) { const bg = o.bg || ['#66b9ff', '#2a6fd0', '#0f3784', '#0a2461'];
    const [dx, dy] = MID[id] || [0, 0];
    return `<svg viewBox="0 0 120 120" aria-hidden="true"><defs>
      <linearGradient id="gr${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4c8"/><stop offset=".28" stop-color="#e2bb63"/><stop offset=".55" stop-color="#8f6524"/><stop offset=".8" stop-color="#d9b25c"/><stop offset="1" stop-color="#6f4a17"/></linearGradient>
      <radialGradient id="bg${id}" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="${bg[0]}"/><stop offset=".45" stop-color="${bg[1]}"/><stop offset=".85" stop-color="${bg[2]}"/><stop offset="1" stop-color="${bg[3]}"/></radialGradient>
      <linearGradient id="gl${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <linearGradient id="gy${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d6e7ff"/></linearGradient>
      <filter id="sh${id}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2.2" stdDeviation="1.6" flood-color="${o.shadow || '#061a44'}" flood-opacity=".75"/></filter></defs>
      <rect x="3" y="3" width="114" height="114" rx="30" fill="#2b1d08"/>
      <rect x="5" y="5" width="110" height="110" rx="28" fill="url(#gr${id})"/>
      <rect x="11" y="11" width="98" height="98" rx="23" fill="#1b1206" opacity=".55"/>
      <rect x="12.5" y="12.5" width="95" height="95" rx="21.5" fill="url(#bg${id})"/>
      <path d="M14 40 Q60 22 106 40 L106 34 Q106 14 86 14 L34 14 Q14 14 14 34Z" fill="url(#gl${id})"/>
      <rect x="12.5" y="12.5" width="95" height="95" rx="21.5" fill="none" stroke="${o.rim || '#9fd2ff'}" stroke-opacity=".45" stroke-width="1"/>
      <g filter="url(#sh${id})" fill="url(#gy${id})" stroke="none"><g transform="translate(${dx} ${dy})">${glyph}</g></g></svg>`;
  }
  const ART = {
    // 기타: 진짜 기타 (통기타)
    etc: badge('u', `<g transform="translate(60 60) rotate(42)"><path d="M-3.6 -13 L-2.9 -40 L2.9 -40 L3.6 -13Z"/><path d="M-5.2 -52 Q-5.8 -54 -3.6 -54.2 L3.6 -54.2 Q5.8 -54 5.2 -52 L3.5 -40.5 L-3.5 -40.5Z"/><g fill="#ffd56b"><circle cx="-8" cy="-50.2" r="2.1"/><circle cx="-7.3" cy="-44.6" r="2.1"/><circle cx="8" cy="-50.2" r="2.1"/><circle cx="7.3" cy="-44.6" r="2.1"/></g><path d="M0 -16.5 C 6 -19.5, 15 -17.5, 15 -8.5 C 15 -3.5, 11.5 -1.5, 12.5 2.5 C 13.5 6, 20 8.5, 20 18 C 20 28.5, 11 33, 0 33 C -11 33, -20 28.5, -20 18 C -20 8.5, -13.5 6, -12.5 2.5 C -11.5 -1.5, -15 -3.5, -15 -8.5 C -15 -17.5, -6 -19.5, 0 -16.5Z"/><circle cx="0" cy="4.5" r="8.2" fill="#ffd56b"/><circle cx="0" cy="4.5" r="5.9" fill="#123f8c"/><rect x="-9" y="19.2" width="18" height="4.6" rx="2.3" fill="#ffd56b"/><g stroke="#2a6fd0" stroke-width="1" opacity=".55"><path d="M-1.8 -39 L-2.4 20M1.8 -39 L2.4 20"/></g></g>`),
    // 연말 앨범: 초록 유리 바탕 · 눈 쌓인 트리 · 색 전구 · 선물
    album: badge('al', `<linearGradient id="gtal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fe6b4"/><stop offset="1" stop-color="#2f9a6b"/></linearGradient><rect x="55.5" y="85" width="9" height="9" rx="1.5" fill="#b98a5a"/>
 <g fill="url(#gtal)"><path d="M60 51 L86 85 Q60 92 34 85Z"/><path d="M60 38 L79.5 65 Q60 71 40.5 65Z"/><path d="M60 26 L73.5 46 Q60 51 46.5 46Z"/></g>
 <g fill="#fff"><path d="M60 26 L66 35 Q63 33.5 60 36 Q57 33.5 54 35Z"/><path d="M46.5 46 Q53 49.5 60 46.5 Q67 49.5 73.5 46 L71 42.5 Q65 45 60 42.5 Q55 45 49 42.5Z"/><path d="M40.5 65 Q50 69.5 60 66 Q70 69.5 79.5 65 L76.5 61 Q68 64.5 60 61.5 Q52 64.5 43.5 61Z"/><path d="M34 85 Q47 90.5 60 86.5 Q73 90.5 86 85 L82.5 80.5 Q71 85 60 81.5 Q49 85 37.5 80.5Z"/></g>
 <circle cx="55" cy="54" r="3" fill="#ff6b6b"/><circle cx="66" cy="57" r="3" fill="#ffd56b"/><circle cx="50" cy="74" r="3.2" fill="#ffd56b"/><circle cx="62" cy="76" r="3.2" fill="#7fd0ff"/><circle cx="72" cy="73" r="3.2" fill="#ff6b6b"/>
 <rect x="76" y="82" width="14" height="12" rx="2" fill="#ff6b6b"/><path d="M83 82 V94 M76 87 H90" stroke="#ffd56b" stroke-width="2.4"/><path d="M83 82 q-5 -6 -7 -2 q1 3 7 2 q6 1 7 -2 q-2 -4 -7 2Z" fill="#ffd56b"/>
 <path d="M60.0 14.0L62.4 19.7L68.6 20.2L63.9 24.3L65.3 30.3L60.0 27.1L54.7 30.3L56.1 24.3L51.4 20.2L57.6 19.7Z" fill="#ffd56b"/>`, { bg: ['#7ee0a6', '#2f9a6b', '#0f5c40', '#083a29'], rim: '#b8f5d2', shadow: '#04281b' }),
    // 공략일지: 펼친 책 + 가운데 책갈피
    notes: badge('n', `<path d="M60 44 C 50 37, 38 35, 27 36 L27 82 C 38 81, 50 83, 60 90Z"/><path d="M60 44 C 70 37, 82 35, 93 36 L93 82 C 82 81, 70 83, 60 90Z" opacity=".92"/>
      <path d="M32 46 C 40 45.5, 47 47, 54 50 M32 54 C 40 53.5, 47 55, 54 58 M32 62 C 40 61.5, 47 63, 54 66 M66 50 C 73 47, 80 45.5, 88 46 M66 58 C 73 55, 80 53.5, 88 54 M66 66 C 73 63, 80 61.5, 88 62" stroke="#2a6fd0" stroke-width="2" fill="none" stroke-linecap="round" opacity=".55"/>
      <path d="M78 34 L86 34 L86 50 L82 46.5 L78 50Z" fill="#ffd56b"/>`),
    // 공격대: 방패 + 나란히 선 파티원 셋(가운데 앞) + 노란 별
    review: badge('r', `<path d="M60 24 L90 34 L90 60 C 90 79, 77 91, 60 98 C 43 91, 30 79, 30 60 L30 34Z" fill="none" stroke="#fff" stroke-width="4.5" stroke-linejoin="round"/>
      <circle cx="46" cy="55" r="6.5" opacity=".8"/><path d="M35 77 C 35 68, 40 64, 46 64 C 52 64, 57 68, 57 77Z" opacity=".8"/>
      <circle cx="74" cy="55" r="6.5" opacity=".8"/><path d="M63 77 C 63 68, 68 64, 74 64 C 80 64, 85 68, 85 77Z" opacity=".8"/>
      <circle cx="60" cy="58" r="8"/><path d="M46 84 C 46 74, 52 69, 60 69 C 68 69, 74 74, 74 84Z"/>
      <path d="M60 31 l2.6 5.4 5.9 .8 -4.3 4.1 1.1 5.8 -5.3 -2.8 -5.3 2.8 1.1 -5.8 -4.3 -4.1 5.9 -.8Z" fill="#ffd56b"/>`),
    // 전략게시판: 필드 마커(A·1)와 이동 화살표가 놓인 원판
    board: badge('b', `<circle cx="60" cy="62" r="33" fill="none" stroke="#fff" stroke-width="4.5"/><circle cx="60" cy="62" r="17" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 5" opacity=".8"/>
      <circle cx="43" cy="49" r="9" fill="#ff6b6b" stroke="#fff" stroke-width="2.5"/><text x="43" y="53.5" font-size="12" font-weight="900" text-anchor="middle" fill="#fff" font-family="Pretendard Variable,system-ui,sans-serif">A</text>
      <rect x="69" y="66" width="16" height="16" rx="3.5" fill="#ffd56b" stroke="#fff" stroke-width="2.5"/><text x="77" y="78.5" font-size="11" font-weight="900" text-anchor="middle" fill="#7a4b00" font-family="Pretendard Variable,system-ui,sans-serif">1</text>
      <path d="M50 58 C 56 66, 62 70, 66 72" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="1 6"/><path d="M62 74 L69 74 L66 67Z"/>`),
    // 장터: 금화 + 빙글 도는 교환 화살표 두 개
    market: badge('m', `<path d="M30.1 49.1 A33 33 0 0 1 86 42.7" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M90.6 48.6 L80.9 46.7 L91.1 38.6Z"/>
      <path d="M89.9 76.9 A33 33 0 0 1 34 83.3" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M29.4 77.4 L39.1 79.3 L28.9 87.4Z"/>
      <circle cx="60" cy="63" r="18"/><circle cx="60" cy="63" r="13" fill="#ffd56b"/><circle cx="60" cy="63" r="13" fill="none" stroke="#c98a12" stroke-width="1.6"/>
      <text x="60" y="69.5" font-size="18" font-weight="900" text-anchor="middle" fill="#8a5400" font-family="Pretendard Variable,system-ui,sans-serif">G</text>`),
    // 채집 도우미: 자명종(종 두 개 + 시계 + 다리), 분침은 노란색
    craft: badge('c', `<g transform="translate(60 60) scale(.86) translate(-61 -53.75)"><g transform="translate(6 -10) rotate(-28 60 50)"><rect x="55.8" y="44" width="8.4" height="40" rx="4"/><rect x="40" y="28" width="40" height="18" rx="4"/></g><path d="M30 72h50c4 0 9-1 12-4 .5 8-6 13-14 14l-6 2v5h6c2 0 3.5 1.5 3.5 3.5V95H40v-2.5c0-2 1.5-3.5 3.5-3.5H50v-5c-9 0-17-4-20-12z"/></g>`), // 망치 + 모루
    gath: badge('g', `<path d="M35.5 38.5 A12 12 0 0 1 50.5 30" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M84.5 38.5 A12 12 0 0 0 69.5 30" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="60" cy="63" r="27" fill="none" stroke="#fff" stroke-width="5"/>
      <path d="M60 41.5v4.5M60 80v4.5M38.5 63h4.5M77 63h4.5" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>
      <path d="M60 63 L60 48" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M60 63 L71.5 70" stroke="#ffd56b" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="60" cy="63" r="3.6" fill="#ffd56b"/>
      <path d="M42 85 L36 92 M78 85 L84 92" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`),
    // 보물지도: 세 번 접힌 금빛 지도 + 점선 길 + 빨간 X
    tmap: badge('t', `<path d="M29 39 L50 32 L70 39 L91 32 L91 81 L70 88 L50 81 L29 88Z" fill="#ffe39a"/><path d="M50 32 L50 81 L29 88 L29 39Z" fill="#f6cf6e"/><path d="M70 39 L91 32 L91 81 L70 88Z" fill="#f6cf6e"/>
      <path d="M50 32 V81 M70 39 V88" stroke="#c9932a" stroke-width="1.6" opacity=".7"/>
      <path d="M35 72 C 42 66, 47 74, 54 66 S 64 56, 70 60" stroke="#8a5a12" stroke-width="2.8" fill="none" stroke-dasharray="1 5.2" stroke-linecap="round"/>
      <path d="M74 47 L84 57 M84 47 L74 57" stroke="#e5392f" stroke-width="5" stroke-linecap="round"/>`),
    // 업적: 트로피 + 노란 별
    // 수첩: 스프링 수첩 + 책갈피 끈 + 줄
    book: badge('k', `<rect x="38" y="30" width="48" height="60" rx="6"/><path d="M74 30 L74 52 L69 47.5 L64 52 L64 30Z" fill="#2a5fae" opacity=".55"/><path d="M46 62 H78 M46 71 H78 M46 80 H68" stroke="#2a5fae" stroke-width="3.6" stroke-linecap="round" opacity=".5"/><g fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round"><path d="M31 38 H43"/><path d="M31 49 H43"/><path d="M31 60 H43"/><path d="M31 71 H43"/><path d="M31 82 H43"/></g>`),
    // 마물사전: 곰발바닥 (발가락 넷 + 큰 발바닥 + 노란 발톱)
    // 잠수함: 흰 잠수함(조타탑 · 잠망경) + 파란 창 둘 + 노란 창 · 노란 앞불빛 + 물방울
    sub: badge('s', `<path d="M30 74 C 30 63, 38 58, 50 58 L 78 58 C 89 58, 95 64, 95 72 C 95 80, 89 86, 78 86 L 46 86 C 37 86, 30 82, 30 74Z"/>
      <path d="M50 58 L 52 46 C 52.5 43.5, 54 42.5, 56.5 42.5 L 68 42.5 C 70.5 42.5, 72 43.5, 72.5 46 L 74 58Z"/>
      <path d="M62 43 V 33 H 71" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="47" cy="72" r="4.6" fill="#2a5fae" opacity=".55"/><circle cx="61" cy="72" r="4.6" fill="#2a5fae" opacity=".55"/><circle cx="75" cy="72" r="4.6" fill="#ffd56b"/>
      <path d="M30 74 L 23 67 L 23 81Z"/><path d="M95 70 L 101 66 M95 74 L 102 74 M95 78 L 101 82" stroke="#ffd56b" stroke-width="3" stroke-linecap="round" fill="none"/>
      <circle cx="36" cy="49" r="3.2" fill="none" stroke="#fff" stroke-width="2.2" opacity=".8"/><circle cx="29" cy="40" r="2.2" fill="none" stroke="#fff" stroke-width="1.8" opacity=".65"/>`),
    // 퀘스트: 말린 두루마리 + 빨간 봉인 + 노란 느낌표
    quest: badge('q', `<path d="M38 32 H80 C 85 32, 88 35, 88 40 C 88 45, 85 48, 80 48 H78 V84 C 78 88, 75 90, 71 90 H34 C 29 90, 26 87, 26 82 C 26 77, 29 74, 34 74 H38Z"/>
      <path d="M38 74 V40 C 38 35, 41 32, 46 32" fill="none" stroke="#2a5fae" stroke-width="2.6" opacity=".35"/>
      <path d="M45 50 H70 M45 59 H70 M45 68 H62" stroke="#2a5fae" stroke-width="3.6" stroke-linecap="round" opacity=".5"/>
      <path d="M66 84 L63 95 L67.5 92.5 L70 96 L72 84Z M74 84 L77 95 L72.5 92.5 L70 96 L68 84Z" fill="#e5392f" opacity=".85"/><circle cx="70" cy="80" r="7.5" fill="#e5392f"/><circle cx="70" cy="80" r="4" fill="none" stroke="#ffb3ad" stroke-width="1.6"/>
      <path d="M95 24 V40" stroke="#ffd56b" stroke-width="6" stroke-linecap="round"/><circle cx="95" cy="49" r="3.6" fill="#ffd56b"/>`),
    // 장비: 방패 + 칼 (노란 날 끝) + 위로 화살표
    gear: badge('e', `<path d="M48 30 L72 30 C 78 30, 82 34, 82 40 L82 58 C 82 72, 72 82, 60 88 C 48 82, 38 72, 38 58 L38 40 C 38 34, 42 30, 48 30Z"/>
      <path d="M60 36 V82" stroke="#2a5fae" stroke-width="3" opacity=".35"/><path d="M44 52 H76" stroke="#2a5fae" stroke-width="3" opacity=".35"/>
      <path d="M90 52 V26 M83 33 L90 26 L97 33" fill="none" stroke="#ffd56b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`),
    // 특수필드: 빙글 도는 고리(궤도) 안의 보랏빛 크리스탈 + 노란 반짝임
    field: badge('f', `<path d="M89.5 52.4 A31 11 -18 0 0 30.5 71.6" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".5"/>
      <path d="M60 28 L73 57 L60 90 L47 57Z" fill="#ece4ff"/><path d="M60 28 L64.5 57 L60 90 L73 57Z" fill="#b59cff"/><path d="M47 57 H73" stroke="#6d4fe0" stroke-width="1.6" opacity=".45"/>
      <path d="M89.5 52.4 A31 11 -18 0 1 30.5 71.6" stroke="#2a3f8f" stroke-width="7.5" fill="none" stroke-linecap="round" opacity=".55"/><path d="M89.5 52.4 A31 11 -18 0 1 30.5 71.6" stroke="#fff" stroke-width="4.2" fill="none" stroke-linecap="round"/>
      <circle cx="38.5" cy="73.6" r="4" fill="#ffd56b"/>
      <path d="M88 24 l2.2 6 6 2.2 -6 2.2 -2.2 6 -2.2 -6 -6 -2.2 6 -2.2Z" fill="#ffd56b"/><path d="M31 34 l1.3 3.5 3.5 1.3 -3.5 1.3 -1.3 3.5 -1.3 -3.5 -3.5 -1.3 3.5 -1.3Z" fill="#ffd56b" opacity=".9"/>`),
    // 숙제: 클립보드 + 위 집게 + 노란 체크 + 줄
    hw: badge('h', `<rect x="33" y="32" width="54" height="60" rx="7"/><path d="M48 32 V28 C 48 25, 50 24, 52 24 H68 C 70 24, 72 25, 72 28 V32 C 72 35, 70 37, 67 37 H53 C 50 37, 48 35, 48 32Z" fill="#2a5fae" opacity=".7"/>
      <path d="M43 60 L52 69 L69 50" fill="none" stroke="#e2a312" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M43 60 L52 69 L69 50" fill="none" stroke="#ffd56b" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M43 80 H77" stroke="#2a5fae" stroke-width="3.6" stroke-linecap="round" opacity=".5"/>`),
    mob: badge('p', `<g transform="translate(60 60) scale(.9) translate(-60 -56.8)"><path d="M60 60 C 72 60, 84 70, 84 80 C 84 89, 75 92, 68 90 C 64 89, 62 88, 60 88 C 58 88, 56 89, 52 90 C 45 92, 36 89, 36 80 C 36 70, 48 60, 60 60Z"/>
      <ellipse cx="37" cy="56" rx="7" ry="9" transform="rotate(-22 37 56)"/><ellipse cx="50.5" cy="44" rx="7.5" ry="9.5" transform="rotate(-8 50.5 44)"/><ellipse cx="69.5" cy="44" rx="7.5" ry="9.5" transform="rotate(8 69.5 44)"/><ellipse cx="83" cy="56" rx="7" ry="9" transform="rotate(22 83 56)"/>
      <path d="M60 66 C 67 66, 74 71, 75 77" stroke="#2a6fd0" stroke-width="3" fill="none" stroke-linecap="round" opacity=".35"/>
      <g fill="#ffd56b"><path d="M29.5 49 Q27 41 31 36 Q32 43 35.5 47Z"/><path d="M45.5 36 Q45 27 50 23 Q50 30 52.5 35Z"/><path d="M74.5 36 Q75 27 70 23 Q70 30 67.5 35Z"/><path d="M90.5 49 Q93 41 89 36 Q88 43 84.5 47Z"/></g></g>`),
    ach: badge('a', `<path d="M42 30 L78 30 L78 52 C 78 64, 70 72, 60 72 C 50 72, 42 64, 42 52Z"/><path d="M42 36 L32 36 C 32 48, 36 54, 44 56" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><path d="M78 36 L88 36 C 88 48, 84 54, 76 56" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><rect x="55" y="71" width="10" height="11"/><rect x="44" y="82" width="32" height="8" rx="2"/><path d="M60 38 l3.2 6.6 7.2 1 -5.2 5 1.3 7.2 -6.5-3.4 -6.5 3.4 1.3-7.2 -5.2-5 7.2-1z" fill="#ffd64a"/>`),
    find: badge('z', `<circle cx="53" cy="52" r="24.5" fill="#bfe1ff" fill-opacity=".34" stroke="#fff" stroke-width="6.6"/><path d="M36.5 47 A17.5 17.5 0 0 1 48 35.6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/><path d="M71.6 70.6 L77 76" stroke="#fff" stroke-width="6.4" stroke-linecap="round" fill="none"/>
      <path d="M77.6 76.6 L89.4 88.4" stroke="#8a5f1c" stroke-width="13.4" stroke-linecap="round" fill="none"/><path d="M77.6 76.6 L89.4 88.4" stroke="#ffd64a" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M76.4 78.2 L86.6 88.4" stroke="#fff3c0" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".8"/>
      <path d="M54.5 38.5 C 55.8 48, 58 50.2, 67.5 51.5 C 58 52.8, 55.8 55, 54.5 64.5 C 53.2 55, 51 52.8, 41.5 51.5 C 51 50.2, 53.2 48, 54.5 38.5Z" fill="#ffd64a"/>`)
  };
  // 입구 단축바 (파판 단축키 바 느낌 · 1~0, S1~S5 = Shift+1~5) · 맨 앞 find 는 화면이 아니라 어디서든 뜨는 창 (find.js · 단축키는 어디서나 되는 /)
  const FIND_NAME = '검색'; // 「검색」 화면 · 창의 이름: 여기 한 곳만 바꾸면 메뉴 · 단축바 · 화면 제목 · 안내가 모두 바뀜 (JamHub.findName · 권한 표에 보이는 이름만 worker PERMS 의 t)
  const DOCK = [['find', FIND_NAME], ['notes', '공략일지'], ['review', '공격대'], ['market', '장터'], ['gath', '채집 도우미'], ['craft', '제작 도우미'], ['ach', '업적'], ['book', '수첩'], ['mob', '마물'], ['sub', '잠수함'], ['quest', '퀘스트'], ['gear', '직업'], ['field', '특수필드'], ['hw', '숙제'], ['album', '연말 앨범'], ['etc', '기타']];
  const KEYS = ['/', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'S1', 'S2', 'S3', 'S4', 'S5'];
  const PAGES = [
    { k: 'find', no: '00', t: FIND_NAME, d: '아이템 · 마물 · 퀘스트 · 공략을 한 번에. 아이템은 만드는 법과 살 수 있는 곳까지.', to: '#f3f1f8' },
    { k: 'notes', no: '01', t: '공략일지', d: '절·극 기믹 노트, 3D 동선. 부대가 함께 쌓아 온 공략 기록.', to: '#f6f5f8' },
    { k: 'review', no: '02', t: '공격대', d: '전투가 끝나면 바로 점수와 고칠 것 한 가지. 공대원 각자의 성장 기록.', to: '#f6f5f8' },
    { k: 'market', no: '03', t: '장터', d: '한국 서버 거래소 시세로 뭘 만들어 팔면 남는지. 매시간 새 시세.', to: '#f6f5f8' },
    { k: 'gath', no: '04', t: '채집 도우미', d: '채집물이 언제 어디서 뜨는지. 시간제 채집 · 낚시 · 크리스탈 루트 · 날씨.', to: '#f6f5f8' },
    { k: 'craft', no: '05', t: '제작 도우미', d: '만들 물건을 담으면 재료를 캘지 살지 고르고, 들를 곳을 지도로 한 곳씩.', to: '#f6f5f8' },
    { k: 'ach', no: '06', t: '업적', d: '모든 업적을 항목별로. 달성 비율 · 태그 검색 · 어디서 하는지.', to: '#f6f5f8' },
    { k: 'book', no: '07', t: '수첩', d: '탐험수첩 — 언제 어디서 볼 수 있는지, 본 곳 체크와 알람.', to: '#f6f5f8' },
    { k: 'mob', no: '08', t: '마물사전', d: '마물 이름으로 위치 찾기 · 지역별 A·B급 출현 지점 · S급 소환 조건.', to: '#f6f5f8' },
    { k: 'sub', no: '09', t: '잠수함', d: '부대 잠수함 4척을 넣으면 해역 정보 · 돈벌이 · 레벨업 · 아이템 루트와 시세. 부대 장사도 여기서.', to: '#f6f5f8' },
    { k: 'quest', no: '10', t: '퀘스트', d: '고대무기 단계 · 재료 얻는 곳 · 교환처. 직업별 진행 체크.', to: '#f6f5f8' },
    { k: 'gear', no: '11', t: '직업', d: '내 장비와 BiS 비교 · 능력치 계산 · 장비 맞추기 12강.', to: '#f6f5f8' },
    { k: 'field', no: '12', t: '특수필드', d: '딥던전 · 에우레카 · 보즈야 — 지도 · 마물 · 날씨', to: '#f6f5f8' },
    { k: 'hw', no: '13', t: '숙제', d: '내 일일·주간 숙제만 골라 체크 · 초기화까지 남은 시간.', to: '#f6f5f8' },
    { k: 'album', no: '14', t: '연말 앨범', d: '해마다 한 권. 올해 돌아보기 · 앙케이트 · 롤링페이퍼.', to: '#101d3d' },
    { k: 'etc', no: '15', t: '기타', d: '직업별 매크로처럼 다른 곳에 안 들어가는 도우미 모음.', to: '#f6f5f8' }
  ];
  // 장터 코드는 처음 누를 때만 받음 (입구·공략 화면은 그대로 가볍게)
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  let market = null, mkLoad = null;
  function loadMarket() {
    if (window.JamMarket) return Promise.resolve(window.JamMarket);
    return mkLoad || (mkLoad = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './market.js?v=' + VER; s.onload = () => ok(window.JamMarket); s.onerror = () => { mkLoad = null; no(new Error('장터 코드를 못 받았어요')); }; document.head.appendChild(s); }));
  }
  function openMarket() {
    if (!market) { market = document.createElement('div'); market.className = 'jb jmk-host'; document.body.appendChild(market); market.innerHTML = '<div class="jb-in"><div class="jb-empty">장터 여는 중…</div></div>'; }
    market.hidden = false; market.classList.remove('in'); void market.offsetWidth; market.classList.add('in');
    loadMarket().then(M => { if (cur === 'market' && M) M.mount(market); }).catch(e => { market.innerHTML = `<div class="jb-in"><div class="jb-empty">${esc(e.message)} — 새로고침 해 주세요.</div></div>`; });
  }
  // 채집 도우미도 장터처럼 처음 누를 때만 받음 (gath.js)
  let gath = null, gtLoad = null, gTab = null;
  function loadGath() {
    if (window.JamGath) return Promise.resolve(window.JamGath);
    return gtLoad || (gtLoad = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './gath.js?v=' + VER; s.onload = () => ok(window.JamGath); s.onerror = () => { gtLoad = null; no(new Error('채집 도우미 코드를 못 받았어요')); }; document.head.appendChild(s); }));
  }
  // 🔔 채집 알람 엔진(gath-alarm.js): 걸어 둔 알람이 있으면 사이트를 열 때 바로 받아서 어느 화면에서든 울림
  let gaLoad = null;
  function loadGathAlarm() {
    if (window.JamGathAlarm) return Promise.resolve(window.JamGathAlarm);
    return gaLoad || (gaLoad = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './gath-alarm.js?v=' + VER; s.onload = () => ok(window.JamGathAlarm); s.onerror = () => { gaLoad = null; no(new Error('알람 코드를 못 받았어요')); }; document.head.appendChild(s); }));
  }
  // 보물지도도 처음 누를 때만 받음 (tmap.js · 데이터는 data/tmap/)
  let tmap = null, tmLoad = null;
  function loadTmap() {
    if (window.JamTmap) return Promise.resolve(window.JamTmap);
    return tmLoad || (tmLoad = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './tmap.js?v=' + VER; s.onload = () => ok(window.JamTmap); s.onerror = () => { tmLoad = null; no(new Error('보물지도 코드를 못 받았어요')); }; document.head.appendChild(s); }));
  }
  function openTmap() {
    if (!tmap) { tmap = document.createElement('div'); tmap.className = 'jb jtm-host'; document.body.appendChild(tmap); tmap.innerHTML = '<div class="jb-in"><div class="jb-empty">보물지도 여는 중…</div></div>'; }
    tmap.hidden = false; tmap.classList.remove('in'); void tmap.offsetWidth; tmap.classList.add('in');
    loadTmap().then(T => { if (cur === 'tmap' && T) T.mount(tmap); }).catch(e => { tmap.innerHTML = `<div class="jb-in"><div class="jb-empty">${esc(e.message)} — 새로고침 해 주세요.</div></div>`; });
  }
  // 업적 백과도 처음 누를 때만 받음 (ach.js · 데이터는 data/ach.json)
  let ach = null, acLoad = null;
  function loadAch() {
    if (window.JamAch && window.JamAch.mount) return Promise.resolve(window.JamAch);
    return acLoad || (acLoad = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './ach.js?v=' + VER; s.onload = () => ok(window.JamAch); s.onerror = () => { acLoad = null; no(new Error('업적 코드를 못 받았어요')); }; document.head.appendChild(s); }));
  }
  function openAch() {
    if (!ach) { ach = document.createElement('div'); ach.className = 'jb jac-host'; document.body.appendChild(ach); ach.innerHTML = '<div class="jb-in"><div class="jb-empty">업적 여는 중…</div></div>'; }
    ach.hidden = false; ach.classList.remove('in'); void ach.offsetWidth; ach.classList.add('in');
    loadAch().then(A => { if (cur === 'ach' && A) A.mount(ach); }).catch(e => { ach.innerHTML = `<div class="jb-in"><div class="jb-empty">${esc(e.message)} — 새로고침 해 주세요.</div></div>`; });
  }
  // 수첩도 처음 누를 때만 받음 (book.js → gath-sslog.js · 데이터는 data/gather/sslog.json)
  let book = null, bkLoad = null;
  function loadBook() {
    if (window.JamBook) return Promise.resolve(window.JamBook);
    return bkLoad || (bkLoad = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './book.js?v=' + VER; s.onload = () => ok(window.JamBook); s.onerror = () => { bkLoad = null; no(new Error('수첩 코드를 못 받았어요')); }; document.head.appendChild(s); }));
  }
  function openBook() {
    if (!book) { book = document.createElement('div'); book.className = 'jb jbk-host'; document.body.appendChild(book); book.innerHTML = '<div class="jb-in"><div class="jb-empty">수첩 여는 중…</div></div>'; }
    book.hidden = false; book.classList.remove('in'); void book.offsetWidth; book.classList.add('in');
    loadBook().then(B => { if (cur === 'book' && B) B.mount(book); }).catch(e => { book.innerHTML = `<div class="jb-in"><div class="jb-empty">${esc(e.message)} — 새로고침 해 주세요.</div></div>`; });
  }
  function hideBook() { if (book) { book.hidden = true; if (window.JamBook) window.JamBook.unmount(); } }
  // 마물사전도 처음 누를 때만 받음 (mob.js · 데이터는 data/mob/)
  let mob = null, mbLoad = null, mbOpt = null;
  function loadMob() {
    if (window.JamMob) return Promise.resolve(window.JamMob);
    return mbLoad || (mbLoad = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './mob.js?v=' + VER; s.onload = () => ok(window.JamMob); s.onerror = () => { mbLoad = null; no(new Error('마물사전 코드를 못 받았어요')); }; document.head.appendChild(s); }));
  }
  function openMob() {
    if (!mob) { mob = document.createElement('div'); mob.className = 'jb jmb-host'; document.body.appendChild(mob); mob.innerHTML = '<div class="jb-in"><div class="jb-empty">마물사전 여는 중…</div></div>'; }
    mob.hidden = false; mob.classList.remove('in'); void mob.offsetWidth; mob.classList.add('in');
    loadMob().then(M => { if (cur === 'mob' && M) { M.mount(mob, mbOpt || undefined); mbOpt = null; } }).catch(e => { mob.innerHTML = `<div class="jb-in"><div class="jb-empty">${esc(e.message)} — 새로고침 해 주세요.</div></div>`; });
  }
  function hideMob() { if (mob) { mob.hidden = true; if (window.JamMob) window.JamMob.unmount(); } }
  // 잠수함도 처음 누를 때만 받음 (sub.js · 데이터는 data/sub.json)
  let sub = null, sbLoad = null;
  function loadSub() {
    if (window.JamSub) return Promise.resolve(window.JamSub);
    return sbLoad || (sbLoad = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './sub.js?v=' + VER; s.onload = () => ok(window.JamSub); s.onerror = () => { sbLoad = null; no(new Error('잠수함 코드를 못 받았어요')); }; document.head.appendChild(s); }));
  }
  function openSub() {
    if (!sub) { sub = document.createElement('div'); sub.className = 'jb jsb-host'; document.body.appendChild(sub); sub.innerHTML = '<div class="jb-in"><div class="jb-empty">잠수함 여는 중…</div></div>'; }
    sub.hidden = false; sub.classList.remove('in'); void sub.offsetWidth; sub.classList.add('in');
    loadSub().then(B => { if (cur === 'sub' && B) B.mount(sub); }).catch(e => { sub.innerHTML = `<div class="jb-in"><div class="jb-empty">${esc(e.message)} — 새로고침 해 주세요.</div></div>`; });
  }
  function hideSub() { if (sub) { sub.hidden = true; if (window.JamSub) window.JamSub.unmount(); } }
  // 퀘스트 · 장비 · 특수필드도 처음 누를 때만 받음 (quest.js · gear.js · field.js — mount(el)/unmount() 구조)
  const XP = { etc: { f: 'etc.js', g: 'JamEtc', c: 'jet-host', t: '기타' }, find: { f: 'wiki.js', g: 'JamWiki', c: 'jwk-host', t: FIND_NAME }, quest: { f: 'quest.js', g: 'JamQuest', c: 'jqs-host', t: '퀘스트' }, gear: { f: 'gear.js', g: 'JamGear', c: 'jgr-host', t: '직업' }, field: { f: 'field.js', g: 'JamField', c: 'jfd-host', t: '특수필드' }, hw: { f: 'hw.js', g: 'JamHw', c: 'jhw-host', t: '숙제' }, album: { f: 'album.js', g: 'JamAlbum', c: 'jal', t: '연말 앨범' }, craft: { f: 'craft-helper.js', g: 'JamCraftHelp', c: 'jch-host', t: '제작 도우미', pk: 'gath.craft' } };
  function loadX(k) { const x = XP[k];
    if (window[x.g]) return Promise.resolve(window[x.g]);
    return x.p || (x.p = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './' + x.f + '?v=' + VER; s.onload = () => ok(window[x.g]); s.onerror = () => { x.p = null; no(new Error(x.t + ' 코드를 못 받았어요')); }; document.head.appendChild(s); })); }
  function openX(k) { const x = XP[k];
    if (!x.el) { x.el = document.createElement('div'); x.el.className = 'jb ' + x.c; document.body.appendChild(x.el); x.el.innerHTML = `<div class="jb-in"><div class="jb-empty">${x.t} 여는 중…</div></div>`; }
    x.el.hidden = false; x.el.classList.remove('in'); void x.el.offsetWidth; x.el.classList.add('in');
    loadX(k).then(M => { if (cur === k && M) M.mount(x.el); }).catch(e => { x.el.innerHTML = `<div class="jb-in"><div class="jb-empty">${esc(e.message)} — 새로고침 해 주세요.</div></div>`; }); }
  function hideX(k) { const x = XP[k]; if (x && x.el) { x.el.hidden = true; if (window[x.g]) window[x.g].unmount(); } }
  const xOff = k => AU() && window.JamAuth.can(XP[k] && XP[k].pk || k) === 'h';
  /* ---------- 🔔 공용 알람: 오른쪽 위 늘 떠 있는 버튼 → 알람 창 (채집 · 먼바다 · 탐험수첩을 한 목록으로) ---------- */
  const BELLSVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5a1.6 1.6 0 0 1 1.6 1.6v.6a6.2 6.2 0 0 1 4.6 6v3.9l1.7 2.3c.5.7 0 1.6-.8 1.6H4.9c-.8 0-1.3-.9-.8-1.6l1.7-2.3v-3.9a6.2 6.2 0 0 1 4.6-6v-.6A1.6 1.6 0 0 1 12 2.5zM9.6 19.6h4.8a2.4 2.4 0 0 1-4.8 0z"/></svg>';
  let bellEl = null, bpEl = null, bpT = 0, pipEl = null;
  const PIPSVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="4" width="15" height="17.5" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.9"/><rect x="8.5" y="2.4" width="7" height="3.6" rx="1.2" fill="currentColor"/><path d="M8.2 12.6l2.4 2.4 5-5.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const bellN = () => { if (window.JamGathAlarm) return window.JamGathAlarm.count(); try { const a = JSON.parse(localStorage.getItem('jamkeon.gath.alarm') || 'null'); return a && a.list ? a.list.length : 0; } catch (e) { return 0; } };
  function bellCount() { if (!bellEl) return; const n = bellN(), b = bellEl.querySelector('b'); b.textContent = n > 99 ? '99+' : n; b.hidden = !n; bellEl.setAttribute('aria-label', n ? `내 알람 ${n}개` : '내 알람'); }
  // 입구에서는 계정 버튼 왼쪽에 붙음
  function bellPlace() { if (!bellEl) return; const me = hub && !hub.hidden ? hub.querySelector('.ja-me') : null; const r = me && me.offsetWidth ? 14 + me.offsetWidth + 8 : 14; bellEl.style.right = r + 'px'; if (pipEl) { pipEl.style.right = (r + 46) + 'px'; pipEl.hidden = xOff('hw'); } if (window.JamTour) window.JamTour.place(r + (pipEl && !pipEl.hidden ? 92 : 46), cur === 'hub' && hub && !hub.hidden, !pipEl || pipEl.hidden); if (bpEl) bpEl.style.right = (innerWidth <= 560 ? 8 : 14) + 'px'; }
  function bpDraw() { const G = window.JamGathAlarm, bd = bpEl && bpEl.querySelector('.jbp-b'); if (!bd) return; if (G) G.render(bd, G.tabHtml()); }
  function bellOpen() {
    if (!bpEl) {
      bpEl = document.createElement('div'); bpEl.className = 'jbp'; bpEl.setAttribute('role', 'dialog'); bpEl.setAttribute('aria-label', '내 알람'); bpEl.hidden = true;
      bpEl.innerHTML = '<div class="jbp-h"><b>🔔 내 알람</b><button type="button" class="jbp-x" aria-label="닫기">✕</button></div><div class="jbp-b"><div class="card emp">알람 불러오는 중…</div></div>';
      bpEl.querySelector('.jbp-x').addEventListener('click', bellClose);
      document.body.appendChild(bpEl);
    }
    bpEl.hidden = false; bellEl.setAttribute('aria-expanded', 'true'); bellPlace();
    loadGathAlarm().then(G => { if (G.css) G.css(); bpDraw(); }, e => { const bd = bpEl.querySelector('.jbp-b'); bd.innerHTML = `<div class="card emp"><b>알람 코드를 못 불러왔어요</b>${esc(e.message)}</div>`; });
    clearInterval(bpT); bpT = setInterval(() => { if (bpEl.hidden) return clearInterval(bpT); if (!bpEl.contains(document.activeElement) || !/INPUT|SELECT/.test(document.activeElement.tagName)) bpDraw(); }, 1000);
  }
  function bellClose() { if (!bpEl || bpEl.hidden) return; bpEl.hidden = true; clearInterval(bpT); if (bellEl) bellEl.setAttribute('aria-expanded', 'false'); }
  function buildBell() {
    if (bellEl) return;
    bellEl = document.createElement('button'); bellEl.type = 'button'; bellEl.className = 'jbell'; bellEl.setAttribute('aria-haspopup', 'dialog'); bellEl.setAttribute('aria-expanded', 'false'); bellEl.dataset.jtip = '내 알람';
    bellEl.innerHTML = BELLSVG + '<b hidden></b>';
    bellEl.addEventListener('click', e => { e.stopPropagation(); if (window.JamTour) window.JamTour.seen('bell'); if (bpEl && !bpEl.hidden) bellClose(); else bellOpen(); });
    document.body.appendChild(bellEl);
    // 📌 숙제 작은 창 (PiP): 알람 왼쪽 · 다른 창·게임 위에 떠 있음
    pipEl = document.createElement('button'); pipEl.type = 'button'; pipEl.className = 'jbell jpip'; pipEl.dataset.jtip = '내 숙제 켜기 · 끄기'; pipEl.setAttribute('aria-label', '내 숙제 패널 켜기'); pipEl.setAttribute('aria-pressed', 'false'); pipEl.innerHTML = PIPSVG;
    pipEl.addEventListener('click', e => { e.stopPropagation(); if (xOff('hw')) return; loadX('hw').then(M => M && M.panel && M.panel()).catch(err => { if (window.JamUI && window.JamUI.toast) window.JamUI.toast(err.message); }); });
    document.body.appendChild(pipEl);
    // 공격대 화면처럼 <dialog> 모달이 열리면 브라우저가 그 창만 맨 위 층으로 올림 → 알람 · 숙제 버튼과 창을 그 모달 안으로 옮겨서 어느 화면에서든 보이게 함
    const liftTop = () => { const ds = [...document.querySelectorAll('dialog[open]')].filter(d => { try { return d.matches(':modal'); } catch (e) { return false; } }); const host = ds[ds.length - 1] || document.body;
      [bellEl, pipEl, bpEl, document.querySelector('.jhw-panel'), ...document.querySelectorAll('.jtr,.jtr-hi,.jtr-toast,.jtr-sim,.jtr-q')].forEach(x => { if (x && x.parentNode !== host) host.appendChild(x); });
      document.documentElement.classList.toggle('jtop-lift', host !== document.body); };
    let liftQ = 0; const liftSoon = () => { if (liftQ) return; liftQ = requestAnimationFrame(() => { liftQ = 0; liftTop(); }); };
    new MutationObserver(liftSoon).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['open'], childList: true });
    addEventListener('jam:hw-panel', liftSoon);
    addEventListener('jam:hw-panel', e => { pipEl.classList.toggle('on', !!e.detail); pipEl.setAttribute('aria-pressed', String(!!e.detail)); pipEl.setAttribute('aria-label', e.detail ? '내 숙제 패널 끄기' : '내 숙제 패널 켜기'); });
    // 지난번에 켜 두었으면 다시 켬 (이 브라우저에만 기억)
    try { if (localStorage.getItem('jamkeon.hw.panel') === '1') setTimeout(() => { if (!xOff('hw')) loadX('hw').then(M => M && M.panel && M.panel(true)).catch(() => {}); }, 800); } catch (e) {}
    document.addEventListener('pointerdown', e => { if (bpEl && !bpEl.hidden && !bpEl.contains(e.target) && !bellEl.contains(e.target) && !(e.target.closest && e.target.closest('.jga-t, .gatoast, [class*="toast"]'))) bellClose(); }, true);
    addEventListener('keydown', e => { if (e.key === 'Escape' && bpEl && !bpEl.hidden) bellClose(); });
    addEventListener('jam:gath-alarm', () => { const o = +(bellEl.querySelector('b').textContent || 0); bellCount(); if (bellN() > o) { bellEl.classList.remove('ring'); void bellEl.offsetWidth; bellEl.classList.add('ring'); } if (bpEl && !bpEl.hidden) bpDraw(); });
    addEventListener('jam:auth', () => setTimeout(bellPlace, 50)); addEventListener('resize', bellPlace);
    bellCount(); setTimeout(bellPlace, 300); setTimeout(bellPlace, 1500);
  }
  function openGath() {
    if (!gath) { gath = document.createElement('div'); gath.className = 'jb jgt-host'; document.body.appendChild(gath); gath.innerHTML = '<div class="jb-in"><div class="jb-empty">채집 도우미 여는 중…</div></div>'; }
    gath.hidden = false; gath.classList.remove('in'); void gath.offsetWidth; gath.classList.add('in');
    loadGath().then(G => { if (cur === 'gath' && G) { G.mount(gath, gTab ? { tab: gTab } : undefined); gTab = null; } }).catch(e => { gath.innerHTML = `<div class="jb-in"><div class="jb-empty">${esc(e.message)} — 새로고침 해 주세요.</div></div>`; });
  }

  /* ---------- 상태 ---------- */
  let hub, nav, nf, board, cur = null;
  const VIS = () => !!(window.JamVisitor && window.JamVisitor.on); // 방문자: 공략 + 회초리 「공격대」 탭만
  const AU = () => !!(window.JamAuth && window.JamAuth.active); // 계정 모드(auth.js): 입장 화면 대신 로그인 · 탭마다 권한
  function metaOf(k) {
    if (k === 'notes') { const R = window.JAM_RAIDS || []; return `공략 ${R.length}개`; }
    if (k === 'review') return window.JamAdmin && window.JamAdmin.on ? '전투 기록 보기' : VIS() ? '공격대 기록 보기' : '관리자 로그인 필요';
    if (k === 'board') return board && board._n != null ? `전략 ${board._n}개` : '레이드별 전략';
    if (k === 'market') return '시세 · 제작 수익';
    if (k === 'tmap') return '보물지도 상자 위치';
    if (k === 'book') return '탐험수첩';
    if (k === 'mob') return '마물 검색 · S급 소환 · 돌발';
    if (k === 'sub') return '해역 · 루트 · 시세';
    if (k === 'quest') return '고대무기 · 재료 · 교환처';
    if (k === 'gear') return '능력치 계산 · BiS 비교';
    if (k === 'field') return '에우레카 · 보즈야 지도 · 마물 · 날씨';
    if (k === 'craft') return '재료 고르기 · 길안내';
    if (k === 'hw') { const n = window.JamHw && window.JamHw.left && window.JamHw.left(); return n ? `남은 숙제 ${n}개` : '일일 · 주간 숙제'; }
    if (k === 'gath') { const n = window.JamGath && window.JamGath.upCount && window.JamGath.upCount(); return n ? `지금 뜨는 채집물 ${n}개` : '시간제 채집물'; }
    return '';
  }
  let bubEl = null;
  // 말풍선: 몸통 + 꼬리를 한 줄 패스로 (유선형 꼬리 끝 = 마우스 자리)
  const TL = 16; // 꼬리 길이
  const bubPath = (w, hh) => { const R = Math.min(hh / 2, 18), b = hh;
    return `M${R},0 H${w - R} A${R},${R} 0 0 1 ${w - R},${b} H${R + 22} C${R + 11},${b} ${R + 3},${b + 7} ${R - 7},${b + TL} C${R - 1},${b + 10} ${R + 1},${b + 4} ${R},${b} A${R},${R} 0 0 1 ${R},0 Z`; };
  const bub = (t, x, y, sm) => {
    if (!bubEl) {
      addCss(); bubEl = document.createElement('div'); bubEl.className = 'jh-bub'; bubEl.setAttribute('aria-hidden', 'true');
      bubEl.innerHTML = '<svg><defs><linearGradient id="jhbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#eaf3ff" stop-opacity=".66"/></linearGradient><filter id="jhbs" x="-30%" y="-40%" width="160%" height="200%"><feDropShadow dx="0" dy="8" stdDeviation="9" flood-color="#031430" flood-opacity=".3"/></filter></defs><g><path fill="url(#jhbg)" stroke="#fff" stroke-opacity=".95" stroke-width="1.5" filter="url(#jhbs)"/><path class="hl" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="1.2"/></g></svg><span></span>';
      document.body.appendChild(bubEl);
    }
    if (!t) { bubEl.classList.remove('on', 'mv'); return; }
    { let host = document.fullscreenElement; if (!host) { const M = [...document.querySelectorAll('dialog[open]')].filter(d => { try { return d.matches(':modal'); } catch (e) { return false; } }); host = M[M.length - 1] || document.body; } if (bubEl.parentNode !== host) host.appendChild(bubEl); } // 전체 화면·모달 창(PPT) 위에서도 보이게 (top layer 안으로)
    const kind = sm === 'one' ? 'one' : t.length > 26 ? 'long' : sm ? 'sm' : t.length > 12 ? 'mid' : ''; /* data-jsm 붙은 곳만 작은 말풍선 · data-j1(기술 이름) = 길어도 한 줄 */ if (bubEl._k !== kind) { bubEl.classList.toggle('long', kind === 'long'); bubEl.classList.toggle('mid', kind === 'mid'); bubEl.classList.toggle('sm', kind === 'sm'); bubEl.classList.toggle('one', kind === 'one'); bubEl._k = kind; bubEl.lastChild.textContent = ''; }
    const sp = bubEl.lastChild;
    if (sp.textContent !== t) {
      sp.textContent = t;
      const w = sp.offsetWidth, hh = sp.offsetHeight, svg = bubEl.firstChild;
      svg.setAttribute('width', w); svg.setAttribute('height', hh + TL);
      const p = bubPath(w, hh); svg.querySelector('path').setAttribute('d', p);
      const R = Math.min(hh / 2, 18); svg.querySelector('.hl').setAttribute('d', `M${R},1.5 H${w - R}`);
      bubEl._w = w; bubEl._h = hh;
    }
    const w = bubEl._w, hh = bubEl._h, R = Math.min(hh / 2, 18), right = x + w + 12 > innerWidth;
    // 오른쪽 끝에 붙으면 좌우를 뒤집어 왼쪽으로 펼침 (꼬리 끝은 그대로 마우스 자리)
    bubEl.firstChild.querySelector('g').setAttribute('transform', right ? `translate(${w},0) scale(-1,1)` : '');
    const tipX = right ? w - (R - 7) : R - 7;
    bubEl.style.setProperty('--bx', Math.max(4, Math.min(innerWidth - w - 4, x - tipX)) + 'px'); /* 긴 한 줄 말풍선이 화면 밖으로 안 나가게 */ const up = y - hh - TL - 3 >= 4; bubEl.firstChild.style.transform = up ? '' : 'scaleY(-1)'; bubEl.lastChild.style.top = up ? '' : TL + 'px'; bubEl.style.setProperty('--by', (up ? y - hh - TL - 3 : y + 3) + 'px');
    bubEl.style.setProperty('--ox', tipX + 'px'); bubEl.style.setProperty('--oy', (up ? hh + TL : 0) + 'px');
    bubEl.classList.add('on');
  };

  /* 사이트 전체 말풍선: title 대신 입구와 같은 유리 만화 말풍선 (마우스 자리에서 출발) */
  (function tips() {
    if (!window.matchMedia || !matchMedia('(hover: hover)').matches) return;
    let cur = null;
    const OBV = /^(닫기|닫기 ?\(Esc\)|창 닫기|목록으로|뒤로|삭제|지우기|이전|다음|이전 \(←\)|다음 \(→\)|전체 ?화면( \(F\))?|전체보기|장바구니|튜토리얼|내 계정|보기 설정|효과음 볼륨|지난주|파티창 접기\/펴기|눌러서 바로 가기|눌러서 자세히|클릭하면 공개|접기|펼치기|열기|확인|취소)$/;
    const take = el => { const t = el.getAttribute('title'); if (t != null) { if (t) el.setAttribute('data-jtip', t); el.removeAttribute('title'); } return el.getAttribute('data-jtip') || ''; };
    document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const el = e.target.closest && e.target.closest('[title],[data-jtip]'); if (!el || el.closest('.jh') || /^(IFRAME|svg|title)$/i.test(el.tagName)) { if (cur) { cur = null; bub(null); } return; } cur = el; const t = take(el), nz = x => String(x || '').replace(/[\s·…:]+/g, ''); if (!t || OBV.test(t.trim()) || nz(el.textContent) === nz(t) || nz(el.getAttribute('aria-label')) === nz(t)) { cur = null; bub(null); } else bub(t, e.clientX, e.clientY, el.hasAttribute('data-j1') ? 'one' : true); }, true);
    // 마우스를 따라갈 때는 한 화면에 한 번만 그림(requestAnimationFrame) + 통통 튀는 이동 효과는 끔 → 칸이 많은 표에서도 안 끌림
    let mvE = null, mvR = 0;
    const mvRun = () => { mvR = 0; const e = mvE; if (!cur || !e) return; if (!cur.isConnected || !cur.contains(e.target)) { cur = null; bub(null); return; } const t = take(cur); if (!t) { bub(null); return; } if (bubEl && bubEl.classList.contains('on')) bubEl.classList.add('mv'); if (OBV.test(t.trim())) { bub(null); return; } bub(t, e.clientX, e.clientY, cur.hasAttribute('data-j1') ? 'one' : true); };
    document.addEventListener('pointermove', e => { if (!cur || e.pointerType !== 'mouse') return; mvE = e; if (!mvR) mvR = requestAnimationFrame(mvRun); }, true);
    // 누르면(다른 화면·새 창으로 넘어가는 버튼 포함) 말풍선을 바로 닫음 · 화면이 바뀌거나 숨겨져도 닫음
    const hide = () => { if (cur || (bubEl && bubEl.classList.contains('on'))) { cur = null; bub(null); } };
    document.addEventListener('pointerdown', hide, true); document.addEventListener('keydown', hide, true);
    addEventListener('blur', hide); addEventListener('hashchange', hide); addEventListener('popstate', hide); document.addEventListener('visibilitychange', hide);
    document.addEventListener('pointerout', e => { if (cur && (!e.relatedTarget || !cur.contains(e.relatedTarget))) { cur = null; bub(null); } }, true);
    ['pointerdown', 'scroll', 'keydown'].forEach(k => addEventListener(k, () => { if (cur) { cur = null; bub(null); } }, true));
  })();
  // 게임 화면 오른쪽 위처럼: ET(에오르제아 시간 = 실제 시간 × 3600/175) · LT(내 시간)
  function clkTick() {
    const c = hub && !hub.hidden && hub.querySelector('.jh-clk'); if (!c) return;
    const now = Date.now(), et = Math.floor(now * 3600 / 175 / 60000), d = new Date(now);
    const e = Math.floor(et / 60) % 24 + ':' + String(et % 60).padStart(2, '0'), l = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
    const a = c.querySelector('.et'), b = c.querySelector('.lt'); if (a.textContent !== e) a.textContent = e; if (b.textContent !== l) b.textContent = l;
  }
  // 아직 공개 전인 칸(연말 앨범): 권한이 확인된 뒤에만 auth.js 가 보이게 함 (로그인 전 · 확인 전에는 숨김)
  const shut = k => k === 'album' && AU() ? ' data-jauth-h="1" style="display:none!important"' : '';
  function buildHub() {
    hub = document.createElement('div'); hub.className = 'jh'; hub.setAttribute('role', 'dialog'); hub.setAttribute('aria-label', '우연한 파판 백과사전 입구');
    const slots = KEYS.map((k, i) => { const d = DOCK[i];
      if (!d) return `<div class="sl em" aria-hidden="true"><b class="k">${k}</b></div>`;
      return `<button type="button" class="jh-card sl" data-go="${d[0]}"${shut(d[0])} data-key="${k}" aria-label="${d[1]} (${k[0] === 'S' ? 'Shift+' + k.slice(1) : k})"><span class="ic">${ART[d[0]]}</span><span class="shine"></span>${d[0] === 'find' || d[0] === 'album' ? '<i class="nw">NEW</i>' : ''}<b class="k">${k}</b><span class="lb">${d[1]}</span></button>`; }).join('');
    hub.innerHTML = `<div class="jh-bg" aria-hidden="true"><i></i></div><div class="jh-clk" role="timer" aria-label="에오르제아 시간 · 내 시간"><span class="t">ET</span><b class="et">0:00</b><span class="t">LT</span><b class="lt">0:00</b></div><div class="jh-in jd">
      <div class="jh-fw"><button type="button" class="jh-find" aria-label="검색" aria-keyshortcuts="/ Control+K"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.8"/><path d="M20 20l-4.6-4.6"/></svg><span></span><i aria-hidden="true">/</i></button></div>
      <div class="jh-dock jh-cards" role="toolbar" aria-label="단축바">${slots}</div></div>`;
    document.body.appendChild(hub);
    clkTick(); setInterval(clkTick, 1000);
    hub.querySelectorAll('.jh-card').forEach(c => { c.addEventListener('click', () => { go(c.dataset.go, c); }); });
    hub.querySelector('.jh-find').addEventListener('click', () => openFind());
    relabel(); new MutationObserver(relabel).observe(hub.querySelector('.jh-dock'), { subtree: true, attributes: true, attributeFilter: ['style', 'hidden'] });
  }
  // 권한 때문에 숨은 칸은 빠지고 남은 칸끼리 1 2 3 … 로 단축키를 다시 매김
  function relabel() {
    const all = [...hub.querySelectorAll('.jh-dock .jh-card.sl')], vis = all.filter(c => !c.hidden && c.style.display !== 'none');
    all.forEach(c => { if (!vis.includes(c) && c.dataset.key) c.dataset.key = ''; });
    const dk = hub.querySelector('.jh-dock'), n = String(vis.length || 1); if (dk.style.getPropertyValue('--n') !== n) dk.style.setProperty('--n', n); dk.classList.toggle('c4', n === '16'); // 보이는 칸 수에 맞춰 크기를 정함 · 폰은 16칸이면 네 칸씩 네 줄
    let n1 = 0; vis.forEach(c => { const k = c.dataset.go === 'find' ? '/' : KEYS[++n1] || ''; if (c.dataset.key === k) return; c.dataset.key = k; const b = c.querySelector('.k'); if (b) b.textContent = k; const nm = c.querySelector('.lb'); c.setAttribute('aria-label', `${nm ? nm.textContent : ''}${k ? ` (${k[0] === 'S' ? 'Shift+' + k.slice(1) : k})` : ''}`); });
  }
  // 바로가기 카드: 다음 먼바다 배(한국 홀수 정각 승선 · 15분 뒤 출항) · 에오르제아 시간 · 업적 진행
  const hmK = t => new Date(t).toLocaleTimeString('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false });
  const durK = ms => { const m = Math.max(0, Math.ceil(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분`; };
  function tickHub() {
    if (!hub) return; const now = Date.now(), H2 = 7200000, WIN = 900000;
    const set = (k, v, sm) => { const a = hub.querySelector(`[data-v="${k}"]`), b = hub.querySelector(`[data-s="${k}"]`); if (a && a.textContent !== v) a.textContent = v; if (b && b.textContent !== sm) b.textContent = sm; };
    const st = Math.floor(now / H2) * H2;
    if (now < st + WIN) set('oc', '승선 중', `${hmK(st + WIN)} 출항 · ${durK(st + WIN - now)} 남음`);
    else set('oc', hmK(st + H2), `승선 시작까지 ${durK(st + H2 - now)}`);
    const em = now * 3600 / 175, eh = Math.floor(em / 3600000) % 24, en = Math.floor(em / 60000) % 60;
    set('et', `${String(eh).padStart(2, '0')}:${String(en).padStart(2, '0')}`, `현실 시간 ${hmK(now)}`);
    let A = null; try { A = window.JamAch && window.JamAch.summary ? window.JamAch.summary() : JSON.parse(localStorage.getItem('jamkeon.ach.sum') || 'null'); } catch (e) {}
    if (A && A.total) set('ach', `${A.done.toLocaleString()} / ${A.total.toLocaleString()}`, A.done ? `${Math.round(A.done / A.total * 1000) / 10}% 달성` : '한 업적을 체크해 보세요');
    else set('ach', '업적 백과', '전체 업적 · 달성 비율 · 태그 검색');
    let SS = null; try { SS = JSON.parse(localStorage.getItem('jamkeon.gath.ss') || 'null'); } catch (e) {}
    const sn = SS ? Object.keys(SS).length : 0; set('book', sn ? `탐험수첩 ${sn}곳 봤어요` : '탐험수첩', sn ? '지금 볼 수 있는 곳 확인' : '언제 · 어디서 · 감정표현');
  }
  // 숫자 키(1~0) · Shift+1~5 로 단축바 열기 (입구에서만)
  addEventListener('keydown', e => {
    if (cur !== 'hub' || !hub || hub.hidden || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    const m = /^Digit(\d)$/.exec(e.code || ''); if (!m) return;
    const k = e.shiftKey ? (/^[1-5]$/.test(m[1]) ? 'S' + m[1] : '') : m[1]; if (!k) return;
    const el = hub.querySelector(`.sl[data-key="${k}"]`); if (!el || el.hidden || getComputedStyle(el).display === 'none') return;
    e.preventDefault(); go(el.dataset.go, el);
  });
  // 🔍 검색 창: 처음 부를 때만 받음 (find.js · 목차는 data/find/) — 어느 화면에서든 / · Ctrl+K (글 쓰는 칸 안에서는 / 를 그대로 씀)
  let fdLoad = null;
  const loadFind = () => window.JamFind ? Promise.resolve(window.JamFind) : fdLoad || (fdLoad = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './find.js?v=' + VER; s.onload = () => ok(window.JamFind); s.onerror = () => { fdLoad = null; no(new Error('검색 자료를 못 받았어요')); }; document.head.appendChild(s); }));
  function openFind(q) {
    if (xOff('find')) return; if (window.JamTour) window.JamTour.seen('find', true);
    if (window.JamFind) { window.JamFind.open(q); return; }
    loadFind().then(() => { if (window.JamFind && !window.JamFind.isOpen()) window.JamFind.open(q); }, e => { if (window.JamUI && window.JamUI.toast) window.JamUI.toast(e.message); });
  }
  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.altKey || e.shiftKey || e.repeat) return; const mod = e.ctrlKey || e.metaKey, t = (e.composedPath && e.composedPath()[0]) || e.target;
    if (mod ? e.code !== 'KeyK' && String(e.key).toLowerCase() !== 'k' : e.key !== '/' || (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) return;
    if (window.JamFind && window.JamFind.isOpen()) return; if (xOff('find')) return;
    e.preventDefault(); if (cur === 'find' && window.JamWiki && window.JamWiki.focus()) return; openFind(); // 검색 화면 안에서는 그 화면의 검색칸으로
  });
  // 카드가 한가운데 겹쳐 있다가 휘리릭 펼쳐짐
  function deal() {
    const els = [...hub.querySelectorAll('.jh-fw,.jh-dock')]; if (RM || !els.length) return;
    els.forEach((c, i) => c.animate([{ transform: 'translateY(26px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, delay: 120 + i * 70, easing: 'cubic-bezier(.2,1,.3,1)', fill: 'backwards' }));
    const sl = [...hub.querySelectorAll('.jh-dock .sl')];
    sl.forEach((c, i) => c.animate([{ transform: 'translateY(40px) scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, delay: 420 + i * 45, easing: 'cubic-bezier(.2,1.3,.35,1)', fill: 'backwards' }));
  }
  function refreshMeta() { if (!hub) return; hub.querySelectorAll('.jh-card').forEach(c => { const m = c.querySelector('.m'); if (m) m.textContent = metaOf(c.dataset.go); }); }

  /* ---------- 위쪽 메뉴 ---------- */
  const HOMEIC = '<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="6" y="6" width="108" height="108" rx="28" fill="#0f2a47"/><path d="M60 30 L92 58 H83 V88 H68 V68 H52 V88 H37 V58 H28Z" fill="#fff"/></svg>';
  // 입구 아이콘을 한 번 더 쓸 때: 안쪽 그림 번호(id)가 겹치지 않게 뒤에 글자를 붙임
  const navIc = (k, x) => String(ART[k] || HOMEIC).replace(/\bid="([\w-]+)"/g, `id="$1${x}"`).replace(/url\(#([\w-]+)\)/g, `url(#$1${x})`).replace(/href="#([\w-]+)"/g, `href="#$1${x}"`);
  const PNAME = k => { const p = PAGES.find(x => x.k === k); return p ? p.t : '처음으로'; };
  let navT = 0;
  function buildNav() {
    nav = document.createElement('nav'); nav.className = 'jnav'; nav.setAttribute('aria-label', '사이트 메뉴'); nav.hidden = true;
    const tile = (k, t, x) => `<button type="button" class="t" data-go="${k}" aria-label="${t}"${x}><span class="ic">${navIc(k, '_n')}</span><span class="nm" aria-hidden="true">${t}</span></button>`;
    nav.innerHTML = `<button type="button" class="cur" aria-expanded="false" aria-controls="jnav-row"><span class="ci" aria-hidden="true"></span><span class="cn"></span><svg class="cv" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      <div class="row" id="jnav-row">${tile('hub', '처음으로', '')}${PAGES.map(p => tile(p.k, p.t, shut(p.k))).join('')}</div>`;
    document.body.appendChild(nav);
    // 🔍 늘 옆에 있는 검색: 누르면 이 자리에서 검색 막대로 펴짐 (펴지는 틀 .jnf-h 는 find.js 가 씀)
    nf = document.createElement('button'); nf.type = 'button'; nf.className = 'jnf'; nf.hidden = true; nf.setAttribute('aria-label', FIND_NAME); nf.setAttribute('aria-keyshortcuts', '/ Control+K'); nf.innerHTML = navIc('find', '_f'); nav.after(nf);
    { const h = document.createElement('div'); h.className = 'jnf-h'; nf.after(h); }
    nf.addEventListener('pointerenter', () => clearTimeout(navT));
    nf.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; clearTimeout(navT); navT = setTimeout(() => navOpen(false), 260); });
    nf.addEventListener('click', () => { navOpen(false); if (cur === 'find' && window.JamWiki && window.JamWiki.focus()) return; openFind(); });
    const cb = nav.querySelector('.cur');
    nav.querySelectorAll('.t').forEach(b => b.addEventListener('click', () => { navOpen(false); b.blur(); go(b.dataset.go); }));
    // 마우스: 올리면 펼침 · 벗어나면 잠깐 뒤 접힘 / 손가락 · 키보드: 누르면 펼침
    nav.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse') return; clearTimeout(navT); navOpen(true); });
    nav.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; clearTimeout(navT); navT = setTimeout(() => navOpen(false), 260); });
    let pt = ''; cb.addEventListener('pointerdown', e => { pt = e.pointerType; });
    cb.addEventListener('click', () => { const m = pt === 'mouse'; pt = ''; if (m) return navOpen(true); const on = !nav.classList.contains('open'); navOpen(on); if (on && !nav.classList.contains('gd')) { const c = nav.querySelector('.t[aria-current="page"]'); if (c) setTimeout(() => c.focus(), 30); } });
    nav.addEventListener('focusout', e => { if (!nav.contains(e.relatedTarget) && !nav.matches(':hover')) navOpen(false); });
    nav.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { e.stopPropagation(); e.preventDefault(); navOpen(false); cb.focus(); } });
    document.addEventListener('pointerdown', e => { if (nav.classList.contains('open') && !nav.contains(e.target)) navOpen(false); }, true);
    addEventListener('resize', navFit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(navFit);
  }
  // 폭 맞추기: 접힌 폭 = 지금 게시판 이름 · 펼친 폭 = 보이는 아이콘 수(권한으로 숨은 칸 빼고)
  function navFit() {
    if (!nav || nav.hidden) return;
    const n = [...nav.querySelectorAll('.t')].filter(b => getComputedStyle(b).display !== 'none').length, w1 = n * 48 - 6 + 30;
    nav.classList.toggle('gd', innerWidth < w1 + 330); // 오른쪽 위 🔔 · 숙제 · ❓ 와 안 겹치게
    const c0 = nav.querySelector('.cur'); let w0 = 2 + 19 + 7 * 2; for (const x of c0.children) w0 += x.offsetWidth || +x.getAttribute('width') || 11; if (!nav.classList.contains('slim')) w0 = c0.offsetWidth + 2; // 막대로 접혀 있을 땐 안쪽 글자로 셈
    nav.style.setProperty('--w0', w0 + 'px'); nav.style.setProperty('--w1', w1 + 'px'); nfAt();
  }
  // 검색 아이콘은 메뉴가 펴지면 그 오른쪽 끝으로 같이 밀려남
  function nfAt() { const o = nav.classList.contains('open') && !nav.classList.contains('gd'); nf.style.setProperty('--w', nav.style.getPropertyValue(o ? '--w1' : '--w0')); nf.style.top = o ? '16px' : ''; }
  function navOpen(on) {
    if (!nav) return; if (on) navFit();
    nav.classList.toggle('open', !!on); nav.querySelector('.cur').setAttribute('aria-expanded', !!on); nfAt();
  }
  function navMark(k) {
    if (!nav) return;
    nav.hidden = k === 'hub'; nf.hidden = nav.hidden || xOff('find'); nav.classList.toggle('slim', k === 'album'); clearTimeout(navT); navOpen(false);
    nav.querySelectorAll('.t').forEach(b => b.setAttribute('aria-current', b.dataset.go === k ? 'page' : 'false'));
    if (k === 'hub') return;
    const c = nav.querySelector('.cur'); c.querySelector('.ci').innerHTML = navIc(k, '_c'); c.querySelector('.cn').textContent = PNAME(k); c.setAttribute('aria-label', `지금 ${PNAME(k)} · 다른 게시판 고르기`);
    navFit(); requestAnimationFrame(navFit);
  }

  /* ---------- 전략게시판 ---------- */
  async function loadStrats() {
    let s = {}; try { const r = await fetch('./strategies.json?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) s = await r.json(); } catch (e) {}
    try { const l = JSON.parse(localStorage.getItem('jamkeon.sim') || '{}'); Object.entries(l).forEach(([k, v]) => { if (Array.isArray(v)) s[k] = (s[k] || []).concat(v.filter(x => !(s[k] || []).some(y => y.id === x.id))); }); } catch (e) {}
    return s;
  }
  // 회초리 안 「전략게시판」 탭에 그림 (따로 뜨는 화면은 없앰)
  async function buildBoard(pick, host) {
    if (host) board = host; if (!board) return;
    const S = await loadStrats(), R = (window.JAM_RAIDS || []).slice();
    board._n = Object.values(S).reduce((a, v) => a + (Array.isArray(v) ? v.length : 0), 0); refreshMeta();
    const cnt = r => (S[r.id] || []).length;
    const sel = pick || board._sel || (R.find(r => cnt(r)) || R[0] || {}).id;
    board._sel = sel;
    const sorted = R.slice().sort((a, b) => cnt(b) - cnt(a));
        board.innerHTML = `<div class="jbx"><div class="jb-head">
      <label class="jb-pick"><span>레이드</span><select aria-label="레이드 고르기">${sorted.map(r => `<option value="${esc(r.id)}"${r.id === sel ? ' selected' : ''}>${esc(r.name)}${cnt(r) ? ` · 전략 ${cnt(r)}` : ''}</option>`).join('')}</select></label></div>
      <div class="jb-main">${sel ? `<div id="sim-root" data-raid="${esc(sel)}"></div>` : '<div class="jb-empty">레이드가 아직 없어요.</div>'}</div></div>`;
    board.querySelector('.jb-pick select').addEventListener('change', e => buildBoard(e.target.value, board));
  }

  /* ---------- 페이지 이동 ---------- */
  // 공략 · 공격대 코드는 입구가 뜬 뒤에 받음(index.html 의 JamLater): 아직이면 「여는 중」을 띄우고 다 받은 뒤 이어서 엶
  let laterEl = null, laterK = null;
  const lateK = k => (k === 'notes' ? !!(window.JamLater && !window.JamLater.rootOn()) : (k === 'review' || k === 'board') && !window.JamReview);
  function later(k, then) {
    laterK = k;
    if (!laterEl) { laterEl = document.createElement('div'); laterEl.className = 'jb jlater'; laterEl.style.zIndex = 2147483000; document.body.appendChild(laterEl); }
    laterEl.innerHTML = `<div class="jb-in"><div class="jb-empty">${esc(PNAME(k === 'board' ? 'review' : k))} 여는 중…</div></div>`; laterEl.hidden = false;
    (k === 'notes' ? window.JamLater.root() : window.JamLater.need()).then(() => {
      if (laterK !== k) return; laterK = null;
      if (lateK(k)) { laterEl.innerHTML = '<div class="jb-in"><div class="jb-empty">인터넷이 끊겨서 못 받았어요 — 새로고침 해 주세요.</div></div>'; return; }
      laterEl.hidden = true; then();
    });
  }
  function show(k, push, keep) {
    if (window.JamLater && lateK(k) && !(k !== 'notes' && locked())) { later(k, () => show(k, push, keep)); return; }
    if (laterK) { laterK = null; laterEl.hidden = true; }
    if (k === 'board') { if (locked()) { if (!AU() && window.JamAdmin && window.JamAdmin.login) window.JamAdmin.login(); return; } show('review', push, keep); if (window.JamReview && window.JamReview.isOpen()) window.JamReview.open('board'); return; }
    if (k === 'tmap') { if (tmapOff()) return; gTab = 'tmap'; if (cur === 'gath' && window.JamGath && gath) { window.JamGath.mount(gath, { tab: 'tmap' }); gTab = null; return; } k = 'gath'; } // 보물지도는 채집 도우미 탭으로 옮김 (예전 링크도 그리로)
    if (k === cur) return;
    if (k === 'gath' && gathOff()) return; // 계정 모드에서 채집 도우미를 숨긴 사람
    if (k === 'tmap' && tmapOff()) return;
    if (k === 'ach' && achOff()) return;
    if (k === 'book' && bookOff()) return;
    if (k === 'mob' && mobOff()) return;
    if (k === 'sub' && subOff()) return;
    if (XP[k] && xOff(k)) return;
    const prev = cur; cur = k; { const n = k === 'notes', H = document.documentElement; if (H.classList.contains('jp-notes') !== n) { H.classList.toggle('jp-notes', n); if (n) dispatchEvent(new Event('resize')); } } // 공략 화면은 볼 때만 그림 (안 볼 땐 사진도 안 받음)
    if (window.JamTour) window.JamTour.seen(k);
    if (push !== false) try { history.pushState({ jh: k }, '', location.pathname + location.search); } catch (e) {}
    if (k === 'hub') {
      if (window.JamReview && window.JamReview.isOpen()) window.JamReview.close(true);
      if (market) market.hidden = true;
      if (gath) gath.hidden = true;
      if (tmap) tmap.hidden = true;
      if (ach) ach.hidden = true;
      hideBook(); hideMob(); hideSub(); for (const x in XP) hideX(x);
      hub.hidden = false; hub.classList.remove('out'); hub.classList.add('in'); document.documentElement.style.overflow = 'hidden'; bellPlace();
      setTimeout(() => hub.classList.remove('in'), 700); refreshMeta(); setTimeout(bellPlace, 30);
    } else {
      if (!keep) { hub.classList.add('out'); setTimeout(() => { if (cur !== 'hub') hub.hidden = true; bellPlace(); }, 650); } else bellPlace();
      bellClose();
      document.documentElement.style.overflow = '';
      if (k === 'market') openMarket(); else if (market) market.hidden = true;
      if (k === 'gath') openGath(); else if (gath) gath.hidden = true;
      if (k === 'tmap') openTmap(); else if (tmap) tmap.hidden = true;
      if (k === 'ach') openAch(); else if (ach) ach.hidden = true;
      if (k === 'book') openBook(); else hideBook();
      if (k === 'mob') openMob(); else hideMob();
      if (k === 'sub') openSub(); else hideSub();
      for (const x in XP) { if (k === x) openX(x); else hideX(x); }
      if (k === 'review') {
        if (window.JamReview && !locked() && !noSq()) { window.JamReview.open(); setTimeout(() => navMark('review'), 60); }
        else { cur = prev || 'hub'; if (cur === 'hub') { hub.hidden = false; hub.classList.remove('out'); } if (!AU() && window.JamAdmin && window.JamAdmin.login) window.JamAdmin.login(); navMark(cur); return; }
      } else if (window.JamReview && window.JamReview.isOpen()) window.JamReview.close(true);
      if (k === 'notes') window.scrollTo(0, 0);
    }
    navMark(k);
    try { dispatchEvent(new CustomEvent('jam:page', { detail: { k } })); } catch (e) {}
  }
  // 카드를 화면 전체로 키운 뒤 다음 페이지
  // 누른 아이콘 자리에서 다음 페이지가 동그랗게 번져 나오며 열림 (입구는 그 구멍으로 사라짐)
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  /* 입장 화면: 관리자 비밀번호를 한 번 넣어야 들어옴 (한 번 맞으면 이 브라우저에선 다시 안 물음) */
  // 비밀번호 없이 들어온 손님: 공략만 (회초리 · 전략게시판은 다시 비밀번호)
  const GUEST = 'jamkeon.guest';
  const isGuest = () => { try { return sessionStorage.getItem(GUEST) === '1'; } catch (e) { return false; } };
  const gathOff = () => AU() && window.JamAuth.can('gath') === 'h';
  const tmapOff = () => AU() && window.JamAuth.can('tmap') === 'h';
  const achOff = () => AU() && window.JamAuth.can('ach') === 'h';
  const bookOff = () => AU() && window.JamAuth.can('book') === 'h';
  const subOff = () => AU() && window.JamAuth.can('sub') === 'h';
  const mobOff = () => AU() && window.JamAuth.can('mob') === 'h';
  const locked = () => AU() ? window.JamAuth.can('review') === 'h' : !(window.JamAdmin && window.JamAdmin.on) && !VIS();
  const noSq = () => AU() && window.JamAuth.ready && window.JamAuth.noSquad && window.JamAuth.noSquad(); // 공대 소속 없는 수호자
  function gate(force) {
    if (AU()) return; // 계정 모드: 로그인 화면은 auth.js
    const A = window.JamAdmin; if (!A || A.on || !A.unlock || VIS()) return;
    if (!force && isGuest()) return;
    if (document.querySelector('.jgate')) return;
    const st = document.createElement('style');
    st.textContent = `.jgate{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:rgba(240,246,255,.18);-webkit-backdrop-filter:blur(22px) saturate(1.2);backdrop-filter:blur(22px) saturate(1.2);opacity:0;transition:opacity .5s}
.jgate.in{opacity:1}
.jgate form{display:flex;gap:8px;padding:10px;border-radius:999px;background:rgba(255,255,255,.55);box-shadow:0 20px 60px -20px rgba(20,40,80,.45),inset 0 0 0 1px rgba(255,255,255,.7);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.jgate input{width:min(240px,52vw);border:0;outline:0;border-radius:999px;padding:12px 18px;font:600 16px/1 "Pretendard Variable",Pretendard,system-ui,sans-serif;background:rgba(255,255,255,.85);color:#16151a;letter-spacing:.2em}
.jgate button{display:grid;place-items:center;width:44px;height:44px;flex:none;border:0;border-radius:50%;padding:0;font:800 15px/1 "Pretendard Variable",Pretendard,system-ui,sans-serif;background:#16243f;color:#fff;cursor:pointer}
.jgate button:disabled{opacity:.6;cursor:wait}
.jgate.bad form{animation:jgShake .4s}.jgate.bad input{box-shadow:inset 0 0 0 2px #e5484d}
@keyframes jgShake{20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}
.jgate .jg-in{display:grid;justify-items:center;gap:14px}
.jgate .jg-guest{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:auto;height:35.5px;padding:1.5px 18px 0;border-radius:999px;font:700 13.5px/33.5px "Pretendard Variable",Pretendard,system-ui,sans-serif;background:rgba(255,255,255,.42);color:#16243f;border:1px solid rgba(255,255,255,.75);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 12px 30px -18px rgba(20,40,80,.5);transition:background .2s,transform .2s}
.jgate .jg-guest:hover{background:rgba(255,255,255,.7);transform:translateY(-2px)}
.jgate .jg-msg{margin:0;font:600 13px/1.4 "Pretendard Variable",Pretendard,system-ui,sans-serif;color:#16243f;opacity:.75;text-align:center}
html.jgated body{overflow:hidden}`;
    document.head.appendChild(st);
    const g = document.createElement('div'); g.className = 'jgate';
    g.innerHTML = (force ? '<p class="jg-msg">여기는 비밀번호가 있어야 볼 수 있어요</p>' : '') + '<div class="jg-in"><form><input type="password" autocomplete="current-password" aria-label="비밀번호" required><button type="submit" aria-label="들어가기"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form><button type="button" class="jg-guest">' + (force ? '← 공략으로 돌아가기' : '방문객') + '</button></div>';
    document.body.appendChild(g); document.documentElement.classList.add('jgated');
    requestAnimationFrame(() => g.classList.add('in'));
    const inp = g.querySelector('input'), btn = g.querySelector('form button');
    g.querySelector('.jg-guest').addEventListener('click', () => {
      try { sessionStorage.setItem(GUEST, '1'); } catch (e) {}
      g.classList.remove('in'); document.documentElement.classList.remove('jgated'); setTimeout(() => g.remove(), 500);
      if (force || cur === 'hub') show('notes', true);
    });
    setTimeout(() => inp.focus(), 50);
    g.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault(); btn.disabled = true; g.classList.remove('bad');
      try { await A.unlock(inp.value); } // 관리자 비밀번호면 새로고침
      catch (err) {
        // 아니면 방문자 비밀번호인지 (맞으면 공략 + 공격대 기록만)
        try { if (window.JamVisitor) { await window.JamVisitor.unlock(inp.value); location.reload(); return; } } catch (e2) {} btn.disabled = false; void g.offsetWidth; g.classList.add('bad'); inp.select(); inp.title = err.message; }
    });
  }
  function go(k, card) {
    if ((k === 'review' || k === 'board' || k === 'album') && AU() && window.JamAuth.noGo && window.JamAuth.noGo()) return; // 손님: 안내만
    if (k === 'find' && cur === 'find' && window.JamWiki) { window.JamWiki.home(); return; } // 검색 화면에서 한 번 더 누르면 첫 모습으로
    if (k === 'gath' && gathOff()) return;
    if (k === 'tmap' && tmapOff()) return;
    if (k === 'ach' && achOff()) return;
    if (k === 'book' && bookOff()) return;
    if (k === 'mob' && mobOff()) return;
    if (k === 'sub' && subOff()) return;
    if (XP[k] && xOff(k)) return;
    if (k === 'review' && noSq()) return;
    if ((k === 'review' || k === 'board') && locked()) { if (AU()) return; if (isGuest()) gate(true); else if (k === 'review' && window.JamAdmin && window.JamAdmin.login) window.JamAdmin.login(); return; }
    if (window.JamLater && lateK(k)) { later(k, () => go(k, card)); return; }
    if (!card || RM) { show(k); return; }
    const r = card.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const R = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) + 80;
    const anims = [card.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' })];
    hub.querySelectorAll('.jh-card').forEach(c => { if (c !== card) anims.push(c.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.9)' }], { duration: 360, easing: 'ease', fill: 'forwards' })); });
    hub.classList.add('jh-going');
    const done = () => { hub.hidden = true; hub.style.transformOrigin = ''; hub.classList.remove('jh-going'); hub.style.webkitMaskImage = hub.style.maskImage = ''; anims.forEach(a => a.cancel()); };
    const t1 = performance.now(); show(k, true, true);
    const wait = Math.max(0, 140 - (performance.now() - t1));
    setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      // 열린 페이지는 살짝 커지며 또렷해짐
      const page = k === 'notes' ? document.querySelector('.landing') || document.querySelector('x-dc') : k === 'market' ? market : k === 'gath' ? gath : k === 'tmap' ? tmap : null;
      void page; // 열린 페이지 자체 애니메이션은 뺌 (페이지 전체를 크게 다시 그려서 버벅임)
      if (k === 'review') { // 회초리는 맨 위 층(dialog)이라 그 창 자체를 동그랗게 열기
        const d = document.querySelector('dialog.rv');
        if (d && d.animate) { d.animate([{ clipPath: `circle(0px at ${cx}px ${cy}px)` }, { clipPath: `circle(${R}px at ${cx}px ${cy}px)` }], { duration: 820, easing: 'cubic-bezier(.65,0,.25,1)' }).onfinish = done; }
        else done();
        return;
      }
      // 입구가 살짝 커지며 스르륵 사라짐 (화면 합성만 써서 버벅임 없음 · 예전 구멍 내기는 매 프레임 다시 그려서 무거웠음)
      hub.style.transformOrigin = `${cx}px ${cy}px`;
      const ha = hub.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.06)' }], { duration: 620, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
      ha.onfinish = () => { done(); ha.cancel(); };
    })), wait);
  }

  function boot() {
    addCss(); buildHub(); buildNav(); buildBell(); document.documentElement.classList.add('jh-on');
    // 🧭 처음 안내 · ❓ 안내 모드 (tour.js · 누구나 · 이 브라우저에만 저장)
    { const s = document.createElement('script'); s.src = './tour.js?v=' + VER; s.onload = () => { if (!window.JamTour) return; window.JamTour.init({ home: () => { if (cur !== 'hub') show('hub'); }, go: k => { const c = hub && hub.querySelector(`.jh-card[data-go="${k}"]`); go(k, c && !hub.hidden ? c : null); }, card: k => { const c = hub && hub.querySelector(`.jh-card[data-go="${k}"]`); return c && !c.hidden && c.offsetWidth ? c : null; } }); bellPlace(); }; document.head.appendChild(s); }
    gate();
    try { const a = JSON.parse(localStorage.getItem('jamkeon.gath.alarm') || 'null'); if (a && a.list && a.list.length) loadGathAlarm().catch(() => {}); } catch (e) {}
    try { history.replaceState({ jh: 'hub' }, '', location.pathname + location.search + (location.hash && location.hash !== '#회초리' ? location.hash : '')); } catch (e) {}
    // FFLogs 로그인에서 돌아온 경우(?code=)엔 회초리가 바로 열리니 입구는 건너뜀
    if (new URLSearchParams(location.search).get('code')) { cur = 'review'; hub.hidden = true; document.documentElement.classList.add('jp-notes'); navMark('review'); }
    else { cur = 'hub'; document.documentElement.style.overflow = 'hidden'; requestAnimationFrame(deal); }
    { let b = null; try { b = sessionStorage.getItem('jamkeon.back'); sessionStorage.removeItem('jamkeon.back'); } catch (e) {} if (b && cur === 'hub' && b !== 'review' && b !== 'album') setTimeout(() => show(b), 60); } // 로그인하고 새로고침된 뒤: 보던 화면으로
    addEventListener('popstate', e => { const s = e.state || {}; if (s.rv) return; show(s.jh || 'hub', false); });
    addEventListener('jam:review-close', () => { if (cur === 'review') { try { history.back(); } catch (e) { show('hub'); } } });
    // 연말 앨범을 볼 수 있는 사람이면 손글씨 글꼴을 한가할 때 미리 받아 둠 (album-font.js)
    let wN = 0; const warmAl = () => { if (xOff('album')) { if (++wN < 6) setTimeout(warmAl, 2500); return; } const q = document.createElement('script'); q.src = './album-font.js?v=' + ((document.querySelector('script[src*="hub.js?v="]') || { src: '' }).src.split('v=')[1] || ''); q.onload = () => window.JamAlbumFont.warm(); document.head.appendChild(q); };
    setTimeout(() => window.requestIdleCallback ? requestIdleCallback(warmAl, { timeout: 1500 }) : warmAl(), 900);
    // QR 주소(#survey): 로그인하고 권한이 확인되면 연말 앨범의 앙케이트로 바로 (로그인하며 새로고침해도 주소에 남아 있음)
    if (location.hash === '#survey') {
      const open = () => { if (location.hash !== '#survey' || xOff('album')) return false; try { history.replaceState({ jh: 'hub' }, '', location.pathname + location.search); } catch (e) {} window.JamAlbumGo = 's2'; show('album'); return true; };
      const t0 = Date.now(), iv2 = setInterval(() => { if (location.hash !== '#survey' || open()) return clearInterval(iv2);
        if (AU() && !window.JamAuth.ready) return; if (Date.now() - t0 < 6000) return; // 권한을 새로 받는 동안은 기다림
        clearInterval(iv2); try { history.replaceState({ jh: 'hub' }, '', location.pathname + location.search); } catch (e) {} if (window.JamUI) window.JamUI.alert('이 앨범은 <<우연>> 부대원만 볼 수 있어요.'); }, 300);
    }
    // 오른쪽 아래 「카드 관리」를 「관리자」 버튼 바로 옆에 붙임 (가운데 빈칸 없애기)
    const fabs = () => { const ad = document.querySelector('.adm-page') || document.querySelector('.adm-fab'), cm = document.querySelector('.rm-fab'); if (ad && cm) cm.style.right = Math.round(innerWidth - ad.getBoundingClientRect().left + 8) + 'px'; };
    addEventListener('resize', fabs);
    let n = 0; const iv = setInterval(() => { refreshMeta(); fabs(); if (++n > 20) clearInterval(iv); }, 500);
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot); else boot();
  // 「날씨 보기」 버튼 (낚시 상세 · 탐험수첩 · S급 · 특수필드): data-wxgo = 조건 열쇠 → 채집 도우미 날씨 탭을 그 조건으로 (gath-wx.js)
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-wxgo]'); if (!b) return; e.stopPropagation(); window.JamWxQ = b.dataset.wxgo; window.JamHub.open('gath', { tab: 'wx' }); dispatchEvent(new CustomEvent('jam:wxq')); }, true);
  /* ---------- 바로 가기: 그 게시판의 그 항목까지 ----------
   * JamHub.open(화면, { 무엇 }) → window.JamOpenAt = { k: 화면, …무엇 } 를 두고 화면을 연 뒤 'jam:openat' 을 알림.
   * 받는 화면은 (1) 그려진 뒤 (2) 'jam:openat' 이 왔을 때 JamOpenAt 이 제 것이면 그 항목을 열고 null 로 지움.
   * 아무도 안 받으면 15초 뒤 저절로 지움 · 찾은 줄은 JamHub.flash(요소) 로 가운데로 굴려 잠깐 반짝 */
  let oaT = 0;
  function openAt(k, o) {
    if (k === 'gath' && o && o.page === 'craft') { k = 'craft'; o = o.item ? { item: o.item } : null; } // 예전 연결 (채집 도우미 안에 있던 때)
    if (k === 'gear' && o && o.tab === 'macro') k = 'etc'; // 예전 연결 (직업 화면 안에 있던 때)
    if (k === 'market' && o && o.go) { loadMarket().then(M => { if (M && M.go) M.go(o.go, o.data); }).catch(() => {}); show(k); return; }
    if (o) { window.JamOpenAt = Object.assign({}, o, { k }); clearTimeout(oaT); oaT = setTimeout(() => { window.JamOpenAt = null; }, 15000); }
    if (k === 'notes' && o && o.raid) { window.JamOpenAt = null; show(k); setTimeout(() => { if (window.JamOpenRaid) window.JamOpenRaid(o.raid); }, 150); return; }
    const same = cur === k;
    if (k === 'gath' && o && o.tab) { gTab = o.tab; if (cur === 'gath' && window.JamGath && gath) { window.JamGath.mount(gath, { tab: gTab }); gTab = null; } }
    if (k === 'mob' && o) { if (cur === 'mob' && window.JamMob && mob) { window.JamMob.mount(mob, o); } else mbOpt = o; }
    if (!same) show(k);
    if (!o) return; if (same) { document.querySelectorAll('.jb').forEach(e => { if (!e.hidden) e.scrollTop = 0; }); }
    const say = () => { if (cur === k) try { dispatchEvent(new CustomEvent('jam:openat')); } catch (e) {} };
    if (XP[k] && !same) loadX(k).then(() => setTimeout(say, 0), () => {}); else say(); // 화면이 새로 그려진 다음에 알림 (앞서 닫힌 화면이 대신 받지 않게)
  }
  function flash(el) {
    if (!el) return; const tall = el.offsetHeight > innerHeight * .6; if (tall) el.style.scrollMarginTop = '84px'; el.scrollIntoView({ block: tall ? 'start' : 'center', behavior: RM ? 'auto' : 'smooth' });
    if (el.animate) el.animate([{ boxShadow: '0 0 0 3px rgba(109,79,224,.95)' }, { boxShadow: '0 0 0 3px rgba(109,79,224,.95)', offset: .6 }, { boxShadow: '0 0 0 3px rgba(109,79,224,0)' }], { duration: 2200, easing: 'ease' });
  }
  window.JamHub = { findName: FIND_NAME, findLoad: loadFind, go: k => go(k), show, open: openAt, flash, art: (k, x) => ART[k] ? navIc(k, x) : '', renderBoard: (el, pick) => buildBoard(pick, el), bellClose, bellOpen, gathAlarm: loadGathAlarm };
})();
