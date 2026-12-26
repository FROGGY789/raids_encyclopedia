/* album.js — 🎄 연말 앨범 (해마다 한 권 · 부대 연표 · 앙케이트 · 포토북 · 롤링페이퍼)
 *
 * window.JamAlbum.mount(el) / unmount() — hub.js 가 처음 누를 때 이 파일을 받아 부름 (hw.js 와 같은 구조)
 * 내용은 전부 계정 서버에만 있음 (/api/album…): 이 파일 · 저장소에는 이름도 글도 사진도 없음
 * 권한: 보기 album.view(표지·연표·포토북) · album.sv(앙케이트) · album.rp(롤링페이퍼) / 적기 album.ev(행사) · album.edit(숫자·붙여넣기·포토북)
 *   못 보는 칸은 서버가 아예 안 보냄 · 전화번호처럼 보이는 글은 여기서 빼고 서버도 거절
 * 예시(album-demo.js)는 「예시로 채운 모습 보기」를 누를 때만 받음 — 전부 지어낸 내용 · 저장 안 됨
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const KF = `@keyframes jalNew{0%{transform:scale(.94);opacity:0}100%{transform:none;opacity:1}}@keyframes jalUp{from{opacity:0;transform:translateY(14px) scale(.98)}}`;
  // 색연필로 칠한 글씨 (한글 이름): 속은 빗금, 테두리는 글자 선
  const HAT = c => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='46' viewBox='0 0 64 46' fill='none' stroke='%23${c}' stroke-linecap='round'%3E%3Cpath stroke-width='1.7' d='M-4 9 L13 -4 M-3 20 L27 -3 M1 27 L38 -2 M-4 40 L51 -3 M4 45 L60 3 M16 47 L68 8 M27 48 L67 18 M41 47 L68 27 M53 48 L68 38'/%3E%3Cpath stroke-width='1' d='M-3 14 L21 -4 M-4 33 L45 -4 M10 47 L67 4 M34 48 L68 22'/%3E%3C/svg%3E")`;
  // 배경 장식: 꼬마전구 줄(위) · 쌓인 눈(아래) — 이어 붙는 무늬 그림이라 폭이 달라도 안 끊김
  const svgU = (w, h, x) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${x}</svg>`).replace(/'/g, '%27')}")`;
  const BULBS = (() => { const Y = x => 5 + 22 * (1 - (x / 220 - 1) ** 2), C = ['#ffd98a', '#f3a08f', '#ffd98a', '#a9d8c0', '#ffd98a']; let d = 'M0 5', b = ''; for (let x = 11; x <= 440; x += 11) d += `L${x} ${Y(x).toFixed(1)}`;
    C.forEach((c, i) => { const x = 44 + i * 88, y = +Y(x).toFixed(1); b += `<circle cx='${x}' cy='${y + 15}' r='25' fill='${c}' opacity='.13'/><circle cx='${x}' cy='${y + 15}' r='14' fill='${c}' opacity='.2'/><path d='M${x - 3} ${y}h6v6h-6z' fill='#4b5553'/><path d='M${x} ${y + 24}c-6-4-7-10-4-14c1-2 1-3 1-4h6c0 1 0 2 1 4c3 4 2 10-4 14z' fill='${c}'/>`; });
    return svgU(440, 70, `<path d='${d}' fill='none' stroke='#55605d' stroke-width='2.4' stroke-linejoin='round'/>${b}`); })();
  const DRIFT = svgU(1240, 46, "<path d='M0 32Q95 8 190 30T430 27Q560 4 690 31T900 28Q985 12 1070 31T1240 32V46H0z' fill='#dfe8ec' opacity='.92'/>");
  const GRAIN = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='420' height='420'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.75' numOctaves='4' seed='3'/%3E%3CfeColorMatrix values='0 0 0 0 .85 0 0 0 0 .9 0 0 0 0 .9 0 0 0 .55 -.24'/%3E%3C/filter%3E%3Crect width='420' height='420' filter='url(%23n)' opacity='.36'/%3E%3C/svg%3E\")";
  // 상자 자체에 거는 규칙 (.jal 을 앞에 안 붙임)
  const OWN = `
.jal .a-frog{display:inline-block;width:1.25em;height:1.16em;vertical-align:-.12em;margin-left:.2em;overflow:visible;animation:alFrog 1.1s infinite}.jal .a-frog .f2{visibility:hidden;animation:alFrogB 1.1s steps(1) infinite}.jal .a-frog .f1{animation:alFrogA 1.1s steps(1) infinite}
@keyframes alFrog{0%,18%{transform:none}24%{transform:scale(1.1,.86) translateY(.06em)}30%{transform:translateY(-.1em)}50%{transform:translateY(-.42em)}70%{transform:translateY(-.06em)}76%{transform:scale(1.1,.88) translateY(.06em)}84%,100%{transform:none}}@keyframes alFrogA{0%,100%{visibility:visible}29%{visibility:hidden}70%{visibility:visible}}@keyframes alFrogB{0%,100%{visibility:hidden}29%{visibility:visible}70%{visibility:hidden}}
.jal .a-frog{transform-origin:50% 100%}@media(prefers-reduced-motion:reduce){.jal .a-frog,.jal .a-frog g{animation:none!important}}
.jal .a-root{transition:opacity .3s ease}.jal .a-root.a-wait{opacity:0;transition:none}.jal .a-end .a-hrt{font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;font-size:.8em;margin-left:.1em}
.jal .a-cur{position:fixed;inset:0;z-index:60;pointer-events:none;overflow:hidden;font:600 14px/22px "Pretendard Variable",Pretendard,system-ui,sans-serif}.jal .a-cur>div{position:absolute;left:0;top:0;white-space:nowrap}
.jal .a-cur svg{display:block;width:20px;height:22px;filter:drop-shadow(0 1px 3px #0007)}.jal .a-cur svg path{fill:var(--c);stroke:#fff;stroke-width:1.6;stroke-linejoin:round}.jal .a-cur b{position:absolute;left:16px;top:18px;box-sizing:border-box;height:24px;line-height:24px;padding:1.5px 9px 0;border-radius:4px 12px 12px 12px;background:var(--c);color:#fff;font-weight:600;font-size:13px}
.jal .a-cur .lf b{left:auto;right:4px;border-radius:12px 4px 12px 12px}.jal .a-cur .mo{transition:opacity .5s}.jal .a-cur .zz{opacity:.4}.jal .a-cur .hit svg{animation:a-hit .35s}.jal .a-cur .tp i{position:absolute;left:-22px;top:-22px;width:44px;height:44px;box-sizing:border-box;border-radius:50%;border:3px solid var(--c);background:#ffffff55;animation:a-tap 1.8s forwards}.jal .a-cur .tp b{left:-14px;top:26px;border-radius:12px}
.jal .a-cur .nt{left:50%;top:74px;transform:translateX(-50%);box-sizing:border-box;height:40px;line-height:40px;padding:0 18px;border-radius:999px;background:#fffdf6;color:#3a2f28;font-size:15px;box-shadow:0 6px 24px #0006}
@keyframes a-hit{40%{transform:scale(.78)}}@keyframes a-tap{0%{transform:scale(.4);opacity:1}25%{transform:scale(1);opacity:1}70%{opacity:1}100%{transform:scale(1.1);opacity:0}}
.jb.jal{background:#26363f;overflow-x:hidden}
.jal{--hand:"Gaegu","Pretendard Variable",Pretendard,sans-serif;--pen:"Nanum Pen Script","Gaegu",cursive;--mel:"Hi Melody","Gaegu",cursive;--poor:"Poor Story","Gaegu",cursive;--gam:"Gamja Flower","Gaegu",cursive;--dig:"Cabin Sketch","Gaegu",cursive;--cam:"Nanum Gothic Coding",ui-monospace,Menlo,Consolas,monospace;--sans:"Pretendard Variable",Pretendard,system-ui,sans-serif;--wh:#e8eae5;--dim:#aab7ba;--red:#ee7a6c;--sky:#a9cde2;--yel:#e9d48a;--ink:#2a2c2b;--paper:#ece8dc;--sub:#6b6a62;color:var(--wh);font-family:var(--hand);font-size:21px;line-height:1.35;word-break:keep-all;overflow-wrap:break-word;-webkit-font-smoothing:antialiased}
.jal *{box-sizing:border-box}.jal.a-hit,.jal.a-hit *{cursor:pointer}
.jal.a-dbg{position:fixed;inset:0;z-index:2000;display:grid;place-items:center;padding:30px 16px;overflow:auto;background:rgba(8,10,11,.7);font-family:var(--sans);font-size:16px}
.jal.a-dbg.lb{background:rgba(8,10,11,.88);outline:0}
@media(max-width:760px){.jal{font-size:19px}}
@media(prefers-reduced-motion:reduce){.jal *{animation:none!important;transition:none!important}}`;
  const CSS = `
.a-root{position:relative;overflow:hidden;min-height:100vh}
button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-align:inherit}
button:focus-visible{outline:2px dashed var(--yel);outline-offset:3px}
[role=button]:focus-visible{outline:2px dashed var(--yel);outline-offset:3px}
h1,h2,h3,h4,p,figure{margin:0;font-weight:400}
.a-im{display:block;width:100%;height:100%;object-fit:cover;background:#3a4144;opacity:.001;transition:opacity .35s;filter:saturate(.88) contrast(.97)}.a-im.on{opacity:1}
.a-snow{position:fixed;left:0;top:0;z-index:40;pointer-events:none}
/* 펼친 두 쪽 */
.a-sp{position:relative;padding:74px 0 84px;background:${BULBS} 0 -2px repeat-x,radial-gradient(90% 420px at 50% 0,rgba(255,205,130,.17),transparent 75%),#26363f ${GRAIN}}
.a-sp::before{content:"";position:absolute;inset:0 auto 0 50%;width:150px;margin-left:-75px;background:linear-gradient(90deg,transparent,rgba(0,0,0,.32) 47%,rgba(0,0,0,.6) 50%,rgba(255,255,255,.05) 51.5%,transparent);opacity:.55;pointer-events:none}
.a-sp::after{content:"";position:absolute;left:0;right:0;bottom:0;height:46px;background:${DRIFT} 50% 100% repeat-x;pointer-events:none}
.a-in{position:relative;z-index:1;width:min(1500px,calc(100% - 176px));margin:0 auto}
.a-2p{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 clamp(90px,10vw,170px);align-items:start}
.f0{font-family:var(--hand)}.f1{font-family:var(--pen)}.f2{font-family:var(--mel)}.f3{font-family:var(--poor)}.f4{font-family:var(--gam)}
.c-d{color:var(--dim)}.c-r{color:var(--red)}.c-s{color:var(--sky)}.c-y{color:var(--yel)}
/* 손으로 그은 선 */
.a-ul,.a-rg{position:relative;display:inline-block;white-space:nowrap}
.a-ul svg{position:absolute;left:-3px;right:-3px;bottom:-9px;width:calc(100% + 6px);height:13px;overflow:visible;pointer-events:none}
.a-rg svg{position:absolute;left:-15px;top:-4px;width:calc(100% + 30px);height:calc(100% + 8px);overflow:visible;pointer-events:none}
.a-t{display:inline-flex;gap:8px;margin-left:16px;vertical-align:middle}.a-t svg{display:block;width:var(--w,27px);height:var(--w,27px);overflow:visible}
/* 사진 */
.a-ph{position:relative;background:#f4f4f0;padding:9px;box-shadow:0 1px 1px rgba(0,0,0,.5),0 5px 12px rgba(0,0,0,.28);transform:rotate(var(--r,0deg))}
.a-ph[data-lb]{cursor:zoom-in}
.a-ph::before,.a-ph::after,.a-ph>u::before,.a-ph>u::after{content:"";position:absolute;z-index:2;width:27px;height:27px;background:#0c0f10}
.a-ph::before{left:-5px;top:-5px;clip-path:polygon(0 0,100% 0,0 100%)}.a-ph::after{right:-5px;bottom:-5px;clip-path:polygon(100% 0,100% 100%,0 100%)}
.a-ph>u::before{right:-5px;top:-5px;clip-path:polygon(0 0,100% 0,100% 100%)}.a-ph>u::after{left:-5px;bottom:-5px;clip-path:polygon(0 0,100% 100%,0 100%)}
.a-ph .im{width:100%;height:100%;overflow:hidden}
.dt b{font-weight:inherit}.a-po .dt{right:11px!important;bottom:8px!important}.a-po .im{position:relative;container-type:inline-size}@container (max-width:150px){.dt b{display:none}}.a-pt{display:grid;gap:7px;margin-top:10px}.a-pt>span{display:flex;justify-content:space-between;gap:10px;font-size:13px;font-weight:700}.a-pt>span em{font-style:normal;font-weight:500;color:#8a8576}.a-pt:empty{display:none}.a-pt .r{display:grid;grid-template-columns:44px 142px 130px minmax(0,1fr);gap:8px;align-items:center}.a-pt .r img{width:44px;height:34px;border-radius:3px}.a-pt .r input{width:100%;min-width:0;padding:0 8px}.a-pt .r small{font-size:12px;color:#8a8576;line-height:1.3}@media(max-width:760px){.a-pt .r{grid-template-columns:44px minmax(0,1.25fr) minmax(0,1fr)}.a-pt .r small{grid-column:2/4}.a-pt .r small:empty{display:none}.a-pt .r input::-webkit-calendar-picker-indicator{margin-left:0;width:14px;padding:0}.a-pt .r input{padding:0 7px;font-size:13.5px}}
.a-ph .dt,.a-po .dt{position:absolute;right:20px;bottom:15px;font-family:var(--cam);font-weight:700;font-size:15px;line-height:1.2;color:#ffa948;text-shadow:0 0 2px rgba(50,16,0,1),0 0 3px rgba(50,16,0,.9),0 0 8px rgba(255,120,20,.65);letter-spacing:1px;white-space:pre}

/* 첫 장 */
.a-hero{padding:118px 0 60px}
.a-hg{display:grid;grid-template-columns:minmax(0,1.82fr) minmax(0,1fr);gap:0 58px;align-items:start}
.a-hg .big{aspect-ratio:812/530;width:100%}
.a-cp{margin-top:18px;font-size:26px}
.a-yr{font-family:var(--dig);font-weight:700;font-size:clamp(120px,13.2vw,212px);line-height:.86;letter-spacing:-.01em;white-space:nowrap;margin-left:-6px}
.a-nm0.a-nm0{font-family:var(--hand);font-weight:400;letter-spacing:0;margin:30px 0 0;font-size:40px;line-height:1.25;white-space:nowrap}
.a-ld0{margin-top:12px;font-family:var(--mel);font-size:27px;line-height:1.55}
.a-ys{display:flex;flex-wrap:wrap;gap:8px 30px;margin-top:22px;font-size:27px}.a-ys button:hover{color:var(--yel)}
.a-sm0{width:min(330px,84%);margin:44px 0 0 auto}.a-sm0 .a-ph{aspect-ratio:330/236;--r:1.6deg}.a-sm0 p{margin-top:16px;font-family:var(--pen);font-size:30px;line-height:1.15}
.a-toc{display:flex;flex-wrap:wrap;gap:10px 46px;margin-top:52px;font-size:28px}
.a-toc button{position:relative;white-space:nowrap;transition:color .15s}.a-toc button:hover{color:var(--yel)}.a-toc em{font-style:normal;color:var(--red);margin-right:9px}.a-toc small{font-size:20px;color:var(--dim);margin-left:9px}
/* 제목 */
.a-hd{display:flex;align-items:baseline;flex-wrap:wrap;gap:8px 28px;margin-bottom:46px;min-height:62px}
.a-hd h2{font-size:48px;line-height:1.2;white-space:nowrap}.a-hd p{color:var(--dim)}
.a-eb{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:36px;line-height:36px;padding:.5px 16px 0;border-radius:3px;background:var(--paper);color:var(--ink);font-family:var(--sans);font-weight:700;font-size:14px;white-space:nowrap;box-shadow:0 2px 5px rgba(0,0,0,.4);transform:rotate(-.6deg);align-self:center}
.a-eb:hover{background:#fff}.a-eb svg{width:11px;height:11px;flex:none}
.a-hd .rt{margin-left:auto;display:flex;gap:12px;align-self:center}
/* 숫자 쪽지 (모눈종이) */
.a-gr{position:relative;display:inline-block;max-width:100%;margin:0 0 46px;padding:22px 30px 20px 26px;color:#2b3133;background:linear-gradient(rgba(60,100,130,.2) 1px,transparent 1px) 0 0/100% 18px,linear-gradient(90deg,rgba(60,100,130,.2) 1px,transparent 1px) 0 0/18px 100%,#e4e7e0;box-shadow:0 2px 8px rgba(0,0,0,.4);transform:rotate(-.7deg)}
.a-gr table{border-collapse:collapse}.a-gr td{padding:4px 0;white-space:nowrap;vertical-align:baseline;font-size:25px}.a-gr td+td{padding-left:26px}.a-gr b{font-weight:700;font-size:36px;color:#22508a}.a-gr b+span{margin-left:4px}.a-gr .gd{display:block;font-style:normal;font-size:21px;line-height:1.2;color:#a33b32;white-space:normal}
/* 연표 */
.a-wl{display:flex;flex-direction:column;gap:36px}.a-wl .rw{display:flex;gap:34px;align-items:flex-start}
.a-fr,.a-sl{position:relative;min-width:0}.a-sl{flex:none;max-width:100%}.a-sl .a-gr{margin:0;transform:rotate(-.7deg)}.a-fr.new{animation:jalNew .6s ease}
.a-wl .tp{position:absolute;z-index:4;left:50%;top:-14px;width:96px;height:26px;margin-left:-48px;background:rgba(214,205,170,.72);transform:rotate(-2deg);pointer-events:none}
.a-po{display:block;width:100%;padding:13px 13px 18px;background:#f4f3ee;color:#262c2e;box-shadow:0 1px 1px rgba(0,0,0,.45),0 8px 18px rgba(0,0,0,.34);transform:rotate(var(--r,0deg));transition:transform .28s cubic-bezier(.2,.8,.3,1),box-shadow .28s}
.a-fr:hover .a-po{transform:none;box-shadow:0 1px 1px rgba(0,0,0,.45),0 16px 30px rgba(0,0,0,.48)}
.a-po .pi{display:flex;gap:7px;height:var(--h);margin-bottom:13px}.a-po .im{flex:1 1 0;min-width:0;overflow:hidden;background:#14181a;cursor:zoom-in}
.a-fr h4{font-size:27px;line-height:1.3;font-weight:700;padding:0 4px}.a-fr h4 b{color:#2c6590;font-weight:700;margin-right:10px;white-space:nowrap}
.a-fr .nt{margin:4px 0 0;padding:0 4px;font-size:24px;line-height:1.35;color:#51585a}
.a-fr .st{display:inline-block;margin:6px 16px 4px 24px;line-height:1.15;color:#c04a3d;white-space:nowrap}
.a-fr.me .a-po{padding:28px 22px 22px;background:var(--c)}.a-fr.me h4{padding-right:30px}.a-fr.me h4 b{display:block}.a-fr.me .nt{color:#45453a}
.a-fr.nx .a-po{background:none;box-shadow:inset 0 0 0 2px rgba(232,234,229,.2);color:var(--dim);text-align:center;cursor:pointer}.a-fr.nx .pi{height:calc(var(--h)*.72);align-items:center;justify-content:center;background:rgba(232,234,229,.05)}.a-fr.nx .pi svg{width:44px;height:44px}.a-fr.nx h4{font-size:23px;font-weight:400;padding:0}.a-fr.nx:hover .a-po{color:var(--yel);box-shadow:inset 0 0 0 2px rgba(233,212,138,.5)}
.a-wl{container-type:inline-size}.a-fr.z .pi{height:calc(var(--zh)*1cqw)}
.a-rz{position:absolute;z-index:3;right:0;bottom:0;width:30px;height:30px;padding:0;cursor:nwse-resize;touch-action:none;opacity:.55;transition:opacity .2s}.a-rz::before{content:"";position:absolute;right:4px;bottom:4px;width:11px;height:11px;border:solid #fff;border-width:0 3px 3px 0;filter:drop-shadow(0 0 1.5px rgba(0,0,0,.9))}.im:hover>.a-rz,.a-rz:focus-visible{opacity:1}
.a-zm{position:absolute;z-index:3;left:8px;top:8px;display:flex;border-radius:14px;background:rgba(12,15,16,.72);opacity:0;transition:opacity .2s}.im:hover>.a-zm,.a-zm:focus-within{opacity:1}.a-zm button{position:relative;width:28px;height:28px;padding:0;border-radius:50%}.a-zm button:hover{background:rgba(255,255,255,.18)}.a-zm button::before,.a-zm .in::after{content:"";position:absolute;left:9px;top:13px;width:10px;height:2px;background:#fff}.a-zm .in::after{transform:rotate(90deg)}
.a-fr.fz .a-po{min-width:200px}.a-fr.fz .pi{flex-wrap:wrap;align-items:flex-start;height:auto}.a-fr.fz .im{flex:none;width:calc(var(--w)*.1cqw);height:calc(var(--h)*.1cqw)}.im.mv{cursor:grab}.im.mv.on,.im.mv.on *{cursor:grabbing!important}.im.mv img{-webkit-user-drag:none;user-select:none}
.a-fr.rz{z-index:8}.a-fr.rz .a-po{transform:none;transition:none}.a-wl .rw:has(.rz){flex-wrap:wrap}.a-wl .rw:has(.fz){flex-wrap:wrap}.a-wl.rzing{user-select:none}.a-wl.rzing .a-zm{opacity:0}
.a-more{position:absolute;z-index:7;top:20px;right:20px;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;gap:3px;background:rgba(12,15,16,.62)}.a-more:hover{background:#0c0f10}.a-fr.me .a-more{top:14px;right:12px}
.a-more i{width:3.5px;height:3.5px;border-radius:50%;background:var(--wh)}
.a-mm{position:absolute;z-index:9;right:20px;top:56px;padding:5px;border-radius:10px;background:#fff;color:var(--ink);box-shadow:0 14px 30px rgba(0,0,0,.5);display:flex;flex-direction:column;font-family:var(--sans)}
.a-mm button{height:32px;line-height:32px;padding:.5px 14px 0;border-radius:7px;font-size:13px;font-weight:700;white-space:nowrap}.a-mm button:hover{background:#eeece4}.a-mm .del{color:#c0342b}

/* 앙케이트 */
.a-q{position:relative;cursor:pointer;margin-bottom:46px}.a-q:last-child{margin-bottom:0}
.a-q>p:first-child{font-size:30px;line-height:1.3;font-weight:700;color:#fff;overflow-wrap:anywhere}
.a-wn{position:relative;display:inline-flex;flex-wrap:wrap;align-items:center;gap:0 16px;max-width:100%;margin-top:18px;padding:12px 30px 8px 26px;background:var(--pp);color:#22252a;font-family:var(--pen);font-size:66px;line-height:1.1;transform:rotate(var(--r));box-shadow:0 1px 1px rgba(0,0,0,.6),0 5px 12px rgba(0,0,0,.35);transition:transform .2s}.a-q:hover .a-wn{transform:rotate(0)}
.a-wn::before{content:"";position:absolute;right:-24px;top:-5px;width:56px;height:20px;background:rgba(214,205,170,.62);transform:rotate(34deg)}
.a-wn b{font-weight:400;-webkit-text-stroke:.9px #22252a;overflow-wrap:anywhere}.a-wn u{text-decoration:none;opacity:.5}.a-wn.m{font-size:52px}.a-wn.s{font-size:42px}.a-wn .a-t{color:#b8483c;margin-left:8px}
.a-q .cm{margin-top:16px;font-size:27px;line-height:1.4;color:#d5dad5;overflow-wrap:anywhere}
.a-q .ru{display:flex;flex-wrap:wrap;gap:0 22px;margin-top:5px;color:var(--dim);font-size:22px}.a-q .mo{white-space:nowrap;border-bottom:1.5px solid rgba(154,163,163,.5)}.a-q:hover .mo{color:var(--yel);border-color:currentColor}
.a-q.hid{opacity:.45}
.a-eye{display:inline-flex;align-items:center;justify-content:center;height:24px;line-height:24px;margin-left:12px;padding:0 11px;border-radius:12px;background:rgba(232,234,229,.16);color:var(--wh);font-family:var(--sans);font-size:11.5px;font-weight:700;white-space:nowrap;vertical-align:4px}
.a-eye.off{background:#b8483c;color:#fff}
/* 줄 있는 종이 */
.a-lp{position:relative;padding:40px 44px 26px;margin-bottom:40px;background:var(--pp);color:#23292b;box-shadow:0 2px 8px rgba(0,0,0,.4);transform:rotate(var(--r))}.a-lp::before{content:"";position:absolute;left:50%;top:-13px;width:118px;height:27px;margin-left:-59px;background:rgba(214,205,170,.68);transform:rotate(-1.5deg)}
.a-lp h4{font-size:35px;line-height:1.3;font-weight:700;padding-bottom:12px;border-bottom:3px solid #23292b;margin-bottom:4px;overflow-wrap:anywhere}
.a-lp p{font-size:29px;line-height:1.45;font-weight:700;color:#2c3336;padding:13px 2px;overflow-wrap:anywhere}.a-lp p+p{border-top:2px dotted rgba(42,44,43,.26)}
.a-lp .a-eye{background:rgba(42,44,43,.12);color:var(--ink)}.a-lp .a-eye.off{background:#b8483c;color:#fff}
.a-sp.ng::before{display:none}
.a-lps{position:relative;z-index:1;width:min(1260px,calc(100vw - 340px));margin:0 auto;padding-top:22px;display:grid;gap:58px}.a-lps .a-lp{min-width:0;margin:0;padding:40px 46px 28px}.a-lps .a-lp.hid{opacity:.55}
.a-lk2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 64px}.lg .a-lk2{display:block;columns:3;column-gap:46px}.a-lp.lg p{font-size:25px;line-height:1.4;padding:11px 2px;break-inside:avoid;border-top:0;border-bottom:2px dotted rgba(42,44,43,.26)}.a-lp.lg p:last-child{border-bottom:0}.a-lp.lg p.lo{break-inside:auto;orphans:3;widows:3;border-bottom:0;-webkit-box-decoration-break:clone;box-decoration-break:clone}.a-lp.lg p.lo+p{border-top:2px dotted rgba(42,44,43,.26)}
/* 사진 */
/* 롤링페이퍼 */
.a-to{display:flex;flex-wrap:wrap;gap:12px 34px;margin:-12px 0 44px;font-size:28px}.a-to button{white-space:nowrap}.a-to button:hover{color:var(--yel)}.a-to small{font-size:19px;color:var(--dim);margin-left:6px}
.a-sheet{position:relative;min-height:700px;padding:56px 58px;color:#26323a;background:linear-gradient(90deg,transparent 49.8%,rgba(255,255,255,.5) 50%,rgba(40,70,90,.13) 50.2%,transparent 51.5%),linear-gradient(transparent 49.7%,rgba(255,255,255,.45) 50%,rgba(40,70,90,.12) 50.3%,transparent 51.8%),var(--pc,#c9dbe4);box-shadow:0 2px 3px rgba(0,0,0,.4),0 14px 34px rgba(0,0,0,.34)}
.a-sheet .cs3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 48px;min-height:588px}
.a-sheet .cl{display:flex;flex-direction:column;justify-content:space-around;gap:30px;min-width:0}
.a-sheet .cl p{line-height:1.32;color:var(--c);transform:rotate(var(--r,0deg)) translateX(var(--x,0));overflow-wrap:anywhere}
.a-to1{align-self:center;padding:10px 0;text-align:center;font-family:var(--hand);font-weight:700;font-size:var(--z,84px);line-height:1.12;white-space:nowrap;--hc:#1f3f5e}
.a-to1 b{font-weight:700;color:transparent;-webkit-text-stroke:2px var(--hc);background:${HAT('1f3f5e')} 0 0/64px 46px;-webkit-background-clip:text;background-clip:text}
.a-to1 .a-rg{color:var(--hc);padding:4px 16px}
.a-end{padding:60px 0 110px;text-align:center;background:${BULBS} 0 -2px repeat-x,radial-gradient(90% 420px at 50% 0,rgba(255,205,130,.17),transparent 75%),#26363f ${GRAIN}}.a-end p{margin:0;font-family:var(--pen);font-size:36px;line-height:1.4}.a-end span{display:inline-block;white-space:nowrap}
.a-ldg{padding:40px 0 20px;font-family:var(--mel);font-size:28px;color:var(--dim)}
.a-bar{display:flex;align-items:center;gap:8px 16px;flex-wrap:wrap;margin-top:44px;padding:16px 22px;background:var(--paper);color:var(--ink);box-shadow:0 2px 8px rgba(0,0,0,.4);transform:rotate(-.25deg);font-size:21px}
.a-bar b{font-weight:700}.a-bar span{color:var(--sub)}.a-bar .a-eb{margin-left:auto;background:#2a2c2b;color:#f2f0e8;box-shadow:none;transform:none}.a-bar .a-eb:hover{background:#000}
/* 왼쪽 목차 */
.a-nav{position:fixed;left:0;top:0;bottom:0;width:30px;z-index:45;display:flex;align-items:center;pointer-events:none}
.a-nav .pn{pointer-events:auto;position:relative;transform:translateX(-178px);transition:transform .35s cubic-bezier(.2,.8,.2,1);width:206px;flex:none;padding:20px 34px 20px 22px;background:var(--paper);color:var(--ink);clip-path:polygon(0 0,86% 0,86% calc(50% - 40px),100% calc(50% - 32px),100% calc(50% + 32px),86% calc(50% + 40px),86% 100%,0 100%)}
.a-nav .pn:hover,.a-nav .pn:focus-within,.a-nav.open .pn{transform:none}
.a-nav .hd{position:absolute;right:0;top:50%;width:28px;height:66px;margin-top:-33px;display:flex;align-items:center;justify-content:center;font-size:16px;line-height:1.15;text-align:center}
.a-nav .ls{display:flex;flex-direction:column;align-items:flex-start}.a-nav .ls button{height:36px;line-height:36px;font-size:21px;white-space:nowrap}.a-nav .ls .sub{height:30px;line-height:30px;padding-left:18px;font-size:18px;color:var(--sub)}
.a-nav .ls button:hover{color:#b8483c}.a-nav .ls button.on{font-weight:700;color:#b8483c}
@media(max-width:1000px){.a-hr:empty{display:none}.a-in{width:calc(100% - 84px)}.a-sp::before{display:none}.a-2p,.a-hg{grid-template-columns:minmax(0,1fr);gap:56px 0}.a-hg{gap:34px 0}.a-sm0{margin:34px 0 0}}
@media(max-width:760px){.a-in{width:calc(100% - 52px)}.a-sp{padding:62px 0 74px}.a-hero{padding:104px 0 46px}.a-cp{font-size:23px;margin-top:14px}.a-yr{font-size:36vw}.a-nm0{font-size:33px;margin-top:18px}.a-ld0{font-size:23px}.a-toc{gap:8px 28px;margin-top:36px;font-size:24px}.a-toc small{font-size:18px}
.a-hd{margin-bottom:34px;gap:6px 18px}.a-hd h2{font-size:38px}.a-hd .rt{margin-left:0;flex-basis:100%;margin-top:10px}.a-gr{padding:18px 20px}.a-gr td{font-size:21px}.a-gr td+td{padding-left:16px}.a-gr b{font-size:29px}.a-gr td:nth-child(3){display:none}
.a-wl{gap:30px}.a-wl .rw{flex-direction:column;align-items:center;gap:30px}.a-wl .a-fr{flex:none!important;width:100%!important;margin-top:0!important}.a-wl .a-fr.me,.a-wl .a-fr.nx{width:80%}.a-po .pi,.a-fr.z .pi{height:auto;aspect-ratio:4/3}.a-fr.z .pi{aspect-ratio:var(--za)}.a-rz,.a-zm{display:none}.a-fr.fz .pi{aspect-ratio:auto}.a-fr.fz .im{width:var(--pw);height:auto;aspect-ratio:var(--w)/var(--h)}.a-fr.nx .pi{height:150px;aspect-ratio:auto}.a-fr h4{font-size:24px}.a-fr .nt{font-size:22px}
.a-q>p:first-child{font-size:27px}.a-wn{font-size:52px;padding:11px 24px 6px 20px}.a-wn.m{font-size:42px}.a-wn.s{font-size:36px}.a-q .cm{font-size:25px}.a-lp h4{font-size:30px}.a-lp p{font-size:26px}.a-t{gap:6px;margin-left:12px}.a-t svg{width:calc(var(--w,27px)*.82);height:calc(var(--w,27px)*.82)}.a-lps{width:auto;margin:0 20px;padding-top:20px;gap:44px}.a-lps .a-lp{padding:34px 24px 20px}.a-lk2{grid-template-columns:minmax(0,1fr)}.lg .a-lk2{columns:1}.a-lk2>div+div{border-top:2px dotted rgba(42,44,43,.26)}

.a-to{gap:8px 24px;font-size:25px;margin-top:0}.a-sheet{padding:40px 26px}.a-sheet .cs3{display:flex;flex-direction:column;gap:30px;min-height:0}.a-sheet .cl{display:contents}.a-to1{order:-1;font-size:min(var(--z,84px),17vw)}.a-bar .a-eb{margin-left:0}}
/* 창 */
.a-dlg{position:relative;width:min(560px,100%);margin:auto;padding:24px 24px 18px;background:#f4f1e8;border-radius:5px;box-shadow:0 30px 80px rgba(0,0,0,.7);animation:jalUp .25s ease;color:var(--ink);font-family:var(--sans)}
.a-dlg.sm{width:min(360px,100%)}
.wh{display:flex;align-items:center;gap:10px}.wh>b{font-family:var(--hand);font-weight:700;font-size:26px;line-height:1.25}
.wh .x{margin-left:auto;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#e2ddcf;flex:none}.wh .x svg{width:12px;height:12px}
.wg{display:grid;grid-template-columns:168px 1fr;gap:12px}
.wf{display:block;margin-top:13px}.wf>span{display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:var(--sub);margin-bottom:6px;white-space:nowrap}.wf>span em{font-style:normal;font-weight:600}
.a-dlg input,.a-dlg textarea,.a-lb input{width:100%;height:42px;padding:0 13px;border-radius:7px;background:#fff;border:1px solid #cfc9b9;font:600 14.5px/1.4 var(--sans);color:var(--ink);outline:0}
.a-dlg textarea{height:auto;padding:12px 13px;resize:vertical}
.a-dlg input:focus,.a-dlg textarea:focus{border-color:#4b7a9a;box-shadow:0 0 0 3px rgba(75,122,154,.2)}
.wt{display:flex;gap:7px;flex-wrap:wrap}.a-tg{display:inline-flex;align-items:center;justify-content:center;height:32px;line-height:30px;padding:1px 13px 0;border-radius:16px;font-size:13px;font-weight:700;white-space:nowrap;background:#fff;border:1px solid #cfc9b9}.a-tg[aria-pressed=true]{background:#2a2c2b;border-color:#2a2c2b;color:#fff}
.wd{display:flex;gap:10px;flex-wrap:wrap}.wd .th{position:relative;width:96px;height:72px;border-radius:4px;overflow:hidden}.wd .th button{position:absolute;right:4px;top:4px;width:20px;height:20px;border-radius:50%;background:rgba(10,12,14,.75);color:#fff;font-size:14px;line-height:19px;text-align:center}
.wd .dz{flex:1;min-width:180px;height:72px;border:1.5px dashed #a9a391;border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600;color:var(--sub);cursor:pointer;white-space:nowrap}.wd.ov .dz{background:#e9efe9;border-color:#4b7a9a}
.a-dlg .er{margin-top:12px;padding:9px 12px;border-radius:7px;background:#f6dcd6;color:#a02c22;font-size:13px;font-weight:700}
.a-ab{display:inline-flex;align-items:center;justify-content:center;height:36px;line-height:36px;padding:1px 16px 0;border-radius:18px;font-family:var(--sans);font-size:13.5px;font-weight:700;white-space:nowrap;background:#e2ddcf;color:var(--ink)}.a-file.a-file{cursor:pointer;margin-right:auto}.a-ab.pri{background:#b8483c;color:#fff}.a-ab:disabled{opacity:.4;cursor:default}
.wb{display:flex;align-items:center;gap:8px;margin-top:16px;padding-top:14px;border-top:1px dashed #cfc9b9}.wb small{margin-right:auto;font-size:12px;color:var(--sub)}
.a-fsq{text-align:center;padding:28px 24px 22px}.a-fsq>b{display:block;font-family:var(--hand);font-weight:700;font-size:28px;line-height:1.3;white-space:nowrap;word-break:keep-all}.a-fsq .wb{justify-content:center;border-top:0;padding-top:4px}
.hp{margin-top:10px;font-size:13px;line-height:1.6;color:var(--sub)}.stp{margin:14px 0 12px;padding-left:20px;font-size:14px;line-height:1.8}.pv{margin-top:10px;padding:11px 13px;border-radius:7px;background:#e3ebdf;font-size:13.5px}.pv span{display:block;margin-top:3px;color:#a02c22}
.a-srw{display:grid;grid-template-columns:1.2fr .7fr .5fr 2fr;gap:8px;margin-top:10px}
.a-pill{display:inline-flex;align-items:center;justify-content:center;height:21px;line-height:21px;padding:.5px 8px 0;border-radius:10.5px;font-size:11px;font-weight:800;white-space:nowrap;color:#fff;background:#6a5a34;flex:none}
.rk{display:flex;align-items:center;gap:9px;margin-top:20px}.rk b{font-family:var(--hand);font-weight:700;font-size:25px;line-height:1.2}.rk em{font-style:normal;color:var(--sub);font-weight:700;font-size:13px;white-space:nowrap}
.cs{margin-top:8px;display:flex;flex-direction:column;gap:6px}.cs p{position:relative;padding:9px 34px 9px 13px;border-radius:4px;background:#e9e5d8;font-size:14.5px;line-height:1.6;overflow-wrap:anywhere}.cs button{position:absolute;right:8px;top:8px;width:22px;height:22px;border-radius:50%;background:#fff;text-align:center;line-height:21px;color:#a02c22}
.pg{margin-top:12px;font-size:15px;font-weight:700}
.a-lb{max-width:min(1200px,92vw);display:flex;flex-direction:column;align-items:center;gap:12px}
.a-lb .a-im{width:auto;height:auto;max-width:100%;max-height:78vh;object-fit:contain;border:10px solid #f4f4f0;background:#f4f4f0;filter:none}
.a-fl{position:relative;display:grid;place-items:center;max-width:100%;touch-action:pan-y;user-select:none;-webkit-user-select:none}.a-fl>.a-im{grid-area:1/1}.a-fl.un>.a-im{filter:brightness(calc(1 - var(--dk,0)))}.a-fl .a-im.ud{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}
.a-tn{position:absolute;left:50%;top:50%;perspective:3400px;z-index:2;pointer-events:none}.a-tn .in{position:absolute;inset:0;transform-style:preserve-3d}.a-tn .pg{position:absolute;left:0;top:0;height:100%;transform-origin:0 50%;background-color:#f4f4f0;background-repeat:no-repeat}.a-tn .pg.bk{background-image:none!important;background-color:#e9e7de}.a-tn .pg b{position:absolute;inset:0;background:#0b0d0e;opacity:0}
.a-lb figcaption.go{animation:aCap .7s ease both}@keyframes aCap{from{opacity:0}}
.a-cv{position:relative}.a-ph.no .im{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;width:100%;height:100%;background:rgba(255,255,255,.025);border:1.5px dashed rgba(232,234,228,.2);color:var(--dim);font-family:var(--mel);font-size:24px}.a-ph.no{background:none;box-shadow:none}.a-ph.no button.im{border-color:rgba(232,234,228,.45);cursor:pointer}.a-ph.no button.im:hover{color:var(--yel);border-color:var(--yel)}.a-ph.no .im span{white-space:nowrap}.a-ph.no svg{width:22px;height:22px}
.a-cb{position:absolute;top:22px;right:22px;z-index:3;box-sizing:border-box;height:32px;line-height:32px;padding:0 13px;border-radius:16px;background:rgba(14,17,18,.72);color:#fff;font:700 13.5px/32px var(--sans);white-space:nowrap;opacity:0;transition:opacity .2s}.a-cv:hover .a-cb,.a-cb:focus-visible{opacity:1}@media(hover:none){.a-cb{opacity:1}}
.a-pk{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;max-height:236px;overflow:auto;padding:3px}.a-pk .th,.wd .th[data-pk]{position:relative;aspect-ratio:4/3;width:auto;height:auto;min-width:92px;padding:0;border-radius:6px;overflow:hidden;cursor:pointer;outline:2px solid transparent;outline-offset:1px}.a-pk .th img,.wd .th[data-pk] img{width:100%;height:100%;object-fit:cover}.a-pk .th[aria-pressed="true"],.wd .th[data-pk][aria-pressed="true"]{outline-color:#c04a3d}
.a-pick{display:flex;align-items:center;flex-wrap:wrap;gap:16px 46px;margin:-14px 0 40px}.a-lv{display:flex;align-items:center;gap:16px;font-size:24px}.a-lv button{white-space:nowrap;transition:color .45s}.a-lv [data-big="1"],.a-lv.big [data-big="0"]{color:var(--dim)}.a-lv.big [data-big="1"],.a-lv [data-big="0"]{color:var(--wh)}.a-lv>button:not(.tk):hover{color:var(--yel)}
.a-lv .tk{position:relative;width:104px;height:34px;flex:none;color:rgba(232,234,229,.5)}.a-lv .tk svg{position:absolute;left:0;top:11px;width:100%;height:12px;overflow:visible}.a-lv .tk i{position:absolute;left:0;top:5px;width:24px;height:24px;border-radius:52% 48% 50% 50%/48% 54% 46% 52%;background:var(--red);box-shadow:0 2px 5px rgba(0,0,0,.45);transition:transform .5s cubic-bezier(.34,1.3,.5,1)}.a-lv .tk{container-type:inline-size}.a-lv.big .tk i{transform:translateX(calc(100cqw - 24px)) rotate(200deg)}
@media(max-width:760px){.a-pick{margin:-6px 0 34px;gap:20px 0}.a-lv{display:grid;grid-template-columns:auto auto;justify-content:space-between;gap:4px 10px;width:100%;font-size:20px}.a-lv .tk{grid-row:2;grid-column:1/3;width:100%}}
.a-mb{display:flex;flex-wrap:wrap;gap:8px 26px;font-size:24px}@media(max-width:760px){.a-mb{font-size:21px;gap:6px 20px}}.a-mb button{white-space:nowrap;color:var(--dim)}.a-mb button:hover{color:var(--yel)}.a-mb [aria-pressed="true"]{color:var(--wh)}.a-mb .a-rg{margin:0 10px}.a-nil{font-size:27px;color:var(--dim);padding:30px 0 60px}
.a-po .wh{font-family:var(--hand);font-size:19px;line-height:1.3;color:#7b7a70;padding-top:3px}.a-wl.sw>*{animation:aSw .45s ease both}@keyframes aSw{from{opacity:0;transform:translateY(12px)}}
.a-so{display:flex;align-items:center;gap:7px;height:26px;margin:7px 0 -8px auto;padding:0 2px 0 4px;font-family:var(--sans);font-size:12.5px;line-height:26px;font-weight:700;color:#8a8576;white-space:nowrap}.a-so i{width:17px;height:17px;flex:none;border-radius:5px;border:1.5px solid #b7b09c;background:#fff}.a-so[aria-checked="true"]{color:#c04a3d}.a-so[aria-checked="true"] i{border-color:#c04a3d;background:#c04a3d url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 22 22'%3E%3Cpath d='M5.5 11.5l4 4 7-8.5' fill='none' stroke='%23fff' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") 50%/17px no-repeat}.a-so:hover i{border-color:#c04a3d}.a-so[aria-busy="true"]{opacity:.55}
.a-ckb{display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px;font-size:15px}.a-ckb i{width:22px;height:22px;flex:none;border-radius:6px;border:1.5px solid #b7b09c;background:#fff}.a-ckb[aria-checked="true"] i{border-color:#c04a3d;background:#c04a3d url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 22 22'%3E%3Cpath d='M5.5 11.5l4 4 7-8.5' fill='none' stroke='%23fff' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") 50%/22px no-repeat}.a-ckb b{white-space:nowrap}.a-ckb em{font-style:normal;font-size:13px;color:#8a8576}
.a-mt{display:flex;flex-wrap:wrap;gap:7px;align-items:center}.a-mt .a-tg{white-space:nowrap}.a-mt .lk{font-size:13px;color:#8a8576;text-decoration:underline;white-space:nowrap;margin-left:4px}.a-mt .me{display:flex;gap:8px;width:100%}.a-mt .me input{flex:1;min-width:0}.a-mt .me button{flex:none}.a-mt em{font-style:normal;font-size:14px;color:#8a8576}
.a-hd p small{font-size:.74em;margin-left:14px;white-space:nowrap;opacity:.9}
.a-lb figcaption{display:flex;gap:8px;align-items:center;font-family:var(--hand);font-size:27px;color:#fff}.a-lb input{width:300px}
.nv{position:fixed;top:50%;width:46px;height:46px;margin-top:-23px;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;font-size:26px;line-height:42px;text-align:center}.nv:hover{background:rgba(255,255,255,.3)}.nv.l{left:18px}.nv.r{right:18px}.nv.x{top:44px;right:18px;line-height:44px}
@media(max-width:560px){.wg{grid-template-columns:1fr;gap:0}.a-srw{grid-template-columns:1fr 1fr}.wb small{display:none}.wb{justify-content:flex-end}}
`;
  // 예시에 붙이는 사진 = 사이트에 있는 게임 풍경
  const ART = { snowyard: 'dun-snowcloak', newyear: 'dun-kugane', blossom: 'dun-dohnmheg', launch: 'dun-hullbreaker', fireworks: 'dun-abania', clear: 'rmwygec0v', halloween: 'rmwyd487n', fishing: 'dun-mocianne', hearth: 'dun-duskvigil' };

  /* ---------- 도구 ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const br = s => esc(s).replace(/\n/g, '<br>');
  const pad2 = n => String(n).padStart(2, '0');
  const AU = () => !!window.JamAuth;
  const call = (m, p, d) => AU() && window.JamAuth.album ? window.JamAuth.album(m, p.slice(10), d).then(r => { if (m !== 'GET' && !p.includes('/photo') && lw && S) lw.send({ t: 'new', y: (r && r.y) || S.y }); return r; }) : Promise.reject(Object.assign(new Error('로그인이 필요해요'), { status: 401 }));
  const kst = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PHONE = /(?:\+?82[-.\s]?|0)1[016789][-.\s]?\d{3,4}[-.\s]?\d{4}/;
  const TAGS = { '행사': 'ev', '첫 클리어': 'clr', '새 식구': 'mem', '잠수함': 'sub', '집 단장': 'home', '기타': 'etc' };
  let stopSnd = null, host = null, root = null, cssEl = null, S = null, io = null, stopSnow = null, navRaf = 0;
  const PH = new Map(); // 사진 번호 → 주소 (이 화면에서만)
  const LV = 'jamkeon.alb.big', lv = () => { try { return localStorage.getItem(LV) === '1'; } catch (e) { return false; } }; // 굵직한 일만 보기 (이 브라우저에 기억)
  const fresh = () => ({ big: lv(), mem: '',  y: +kst().slice(0, 4), D: null, err: null, demo: false, who: 0, lk: 0 });
  const can = k => !!(S && S.D && S.D.can && S.D.can[k]) && !S.demo;

  /* ---------- 사진 ---------- */
  const pic = (id, alt = '') => /^(art|x):/.test(id) ? `<img class="a-im on" src="./assets/raids/${ART[id.split(':')[1]]}.webp" alt="${esc(alt)}">` : `<img class="a-im" data-ph="${esc(id)}" alt="${esc(alt)}">`;
  function loadPic(id) { if (!PH.has(id)) PH.set(id, call('GET', '/api/album/photo?id=' + id).then(r => `data:image/${r.d[0] === 'U' ? 'webp' : 'jpeg'};base64,${r.d}`).catch(e => { PH.delete(id); throw e; })); return PH.get(id); }
  function watchPics(el) { el.querySelectorAll('img[data-ph]:not([src])').forEach(im => io ? io.observe(im) : fillPic(im)); }
  function fillPic(im) { loadPic(im.dataset.ph).then(u => { im.src = u; im.classList.add('on'); }).catch(() => { im.alt = '사진을 못 받았어요'; }); }
  /* 사진 찍은 때: 줄이기 전 원본에서 읽음 (줄이면 속성이 사라짐). 속성(EXIF) → 파일 이름 순서 · 카톡 파일 이름은 받은 때일 수 있어 그렇게 적어 둠 */
  const okT = (y, m, d, h, i) => +y >= 2010 && +y < 2100 && +m >= 1 && +m <= 12 && +d >= 1 && +d <= 31 && +h < 24 && +i < 60 ? `${y}-${m}-${d} ${h}:${i}` : '';
  function exifT(v, o) { // TIFF 머리(o)부터: 찍은 때(9003) → 디지털로 만든 때(9004) → 저장한 때(0132)
    const le = v.getUint16(o) === 0x4949, u2 = p => v.getUint16(p, le), u4 = p => v.getUint32(p, le), T = {}; if (u2(o + 2) !== 42) return '';
    const dir = (p, k) => { const n = u2(p); for (let i = 0; i < n && i < 200; i++) { const q = p + 2 + i * 12, t = u2(q); if (t === 0x8769 && !k) dir(o + u4(q + 8), 1); if (t === 0x9003 || t === 0x9004 || t === 0x132) { let c = ''; const a = o + u4(q + 8); for (let j = 0; j < 19; j++) c += String.fromCharCode(v.getUint8(a + j)); T[t] = c; } } };
    try { dir(o + u4(o + 4), 0); } catch (e) {} // 잘린 파일이면 읽은 데까지만
    for (const t of [0x9003, 0x9004, 0x132]) { const m = /^(\d{4})\D(\d\d)\D(\d\d)\D(\d\d)\D(\d\d)/.exec(T[t] || ''), r = m && okT(...m.slice(1)); if (r) return r; } return ''; }
  async function shotAt(f) {
    try { const v = new DataView(await f.arrayBuffer()), n = v.byteLength, tag = p => String.fromCharCode(v.getUint8(p), v.getUint8(p + 1), v.getUint8(p + 2), v.getUint8(p + 3)); let t = '';
      if (v.getUint16(0) === 0xffd8) { for (let p = 2; p + 10 < n && v.getUint8(p) === 0xff && v.getUint8(p + 1) !== 0xda; p += 2 + v.getUint16(p + 2)) if (v.getUint8(p + 1) === 0xe1 && tag(p + 4) === 'Exif' && (t = exifT(v, p + 10))) break; }
      else if (v.getUint32(0) === 0x89504e47) { for (let p = 8; p + 12 < n; p += 12 + v.getUint32(p)) if (tag(p + 4) === 'eXIf' && (t = exifT(v, p + 8))) break; }
      else if (tag(0) === 'RIFF' && tag(8) === 'WEBP') { for (let p = 12; p + 8 < n;) { const z = v.getUint32(p + 4, true); if (tag(p) === 'EXIF' && (t = exifT(v, tag(p + 8) === 'Exif' ? p + 14 : p + 8))) break; p += 8 + z + z % 2; } }
      if (t) return { t, w: '사진에서 읽었어요' };
    } catch (e) {}
    const t = nameT(f.name); return { t, w: !t ? '날짜 정보가 없는 사진이에요' : /kakao/i.test(f.name) ? '카톡 파일 이름에서 (받은 날일 수 있어요)' : '파일 이름에서 읽었어요' };
  }
  function nameT(n) { // 파일 이름 속 날짜: 연월일(+시분초) · 게임 스크린샷 일월년_시분초 · 13자리 숫자(찍은 순간)
    let m = /(?:^|\D)(20\d\d)[-._]?(\d\d)[-._]?(\d\d)[-_ .T]+(\d\d)[-.:_]?(\d\d)[-.:_]?\d\d(?=\D|$|\d{3}(?!\d))/.exec(n), t = m ? okT(...m.slice(1)) : '';
    if (!t && (m = /(?:^|\D)(\d\d)(\d\d)(20\d\d)_(\d\d)(\d\d)\d\d/.exec(n))) t = okT(m[3], m[2], m[1], m[4], m[5]);
    if (!t && (m = /(?:^|\D)(1[3-9]\d{11})(?=\D|$)/.exec(n))) t = new Date(+m[1] + 324e5).toISOString().slice(0, 16).replace('T', ' ');
    if (!t && (m = /(?:^|\D)(20\d\d)([-._]?)(\d\d)\2(\d\d)(?=\D|$)/.exec(n))) t = okT(m[1], m[3], m[4], '00', '00').slice(0, 10);
    return t;
  }
  async function shrink(file) { // 긴 쪽 1600px · 850KB 안쪽으로 줄여서 보냄
    let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { throw new Error('이 파일은 사진으로 열 수 없어요'); }
    for (const [mx, q] of [[1600, .84], [1600, .7], [1280, .7], [1000, .62]]) {
      const k = Math.min(1, mx / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
      let b = await new Promise(ok => c.toBlob(ok, 'image/webp', q)); if (!b || b.type !== 'image/webp') b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', q));
      if (b && b.size <= 850e3) return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(new Error('사진을 읽지 못했어요')); r.readAsDataURL(b); });
    }
    throw new Error('사진이 너무 커요');
  }
  const SHOT = new Map(); // 방금 올린 사진의 찍은 때 { t, w: 어디서 읽었는지 }
  async function upload(file) { const u = await shrink(file), r = await call('POST', '/api/album/photo', { d: u.slice(u.indexOf(',') + 1) }); PH.set(r.id, Promise.resolve(u)); SHOT.set(r.id, await shotAt(file)); return r.id; }

  /* ---------- 숫자 네 장: 적어 둔 것이 없으면 연표에서 셈 ---------- */
  function stats() {
    const E = S.D.ev, n = k => E.filter(e => e.k === k).length, pics = new Set([...E.flatMap(e => e.p || []), ...S.D.pb.map(x => x.p)].filter(p => !p.startsWith('art:'))).size;
    const A = [{ t: '새로 띄운 잠수함', n: n('잠수함'), u: '척', d: '연표의 「잠수함」을 셌어요' }, { t: '새 식구', n: n('새 식구'), u: '명', d: '올해 함께하게 된 분들' }, { t: '첫 클리어', n: n('첫 클리어'), u: '개', d: '함께 처음 깬 콘텐츠' }, { t: '모아 둔 사진', n: pics, u: '장', d: '연표에 붙인 사진' }];
    return A.map((a, i) => { const s = S.D.st[i]; return s && s.n !== '' ? { t: s.t || a.t, n: s.n, u: s.u || a.u, d: s.d || '' } : a; });
  }
  // 사진 = 행사 사진 + 예전 「사진」 칸에 넣어 둔 것(pb)
  // 첫 장 사진(cov)은 주인이 고름: pb 칸에 「@1 설명」(큰 사진) · 「@2 설명」(작은 사진)으로 저장 · 표시 없는 것은 예전 「사진」 칸
  const covOf = x => { const m = /^@([12]) ?/.exec(x.c || ''); return m ? +m[1] : 0; }, oldPb = () => S.D.pb.filter(x => !covOf(x));
  const cov = n => { if (!S.D) return null; if (S.demo) { const L = book(); return L[L.length - n] || null; } const x = S.D.pb.find(q => covOf(q) === n); return x ? { p: x.p, c: x.c.replace(/^@[12] ?/, ''), t: x.t || (S.D.ev.find(e => e.pt && e.pt[x.p]) || { pt: {} }).pt[x.p] || '' } : null; };
  const book = (EV = S.D.ev) => { const L = [], has = new Set(), put = (p, c, own) => { if (!has.has(p)) { has.add(p); L.push({ p, c, own }); } }, ev = new Set(S.D.ev.flatMap(e => e.p || []));
    S.D.pb.forEach(x => { if (!ev.has(x.p)) put(x.p, x.c.replace(/^@[12] ?/, ''), covOf(x) ? 0 : 1); }); EV.forEach(e => (e.p || []).forEach(p => put(p, `${+e.d.slice(5, 7)}월 ${+e.d.slice(8)}일 · ${e.t}`))); return L; };
  /* 올해 돌아보기에서 고른 것만: 소소한 일상(s) 빼기 · 멤버(m) 한 명 */
  const evs = () => S.D.ev.filter(e => !(S.big && e.s) && (!S.mem || (e.m || []).includes(S.mem))), tagOk = () => Array.isArray(S.D.mb); // tagOk = 새 워커
  const memL = () => [...new Set([...(S.D.mb || []), ...S.D.ev.flatMap(e => e.m || [])])];
  const whoH = m => !m || !m.length ? '' : `<p class="wh">${(S.D.mb || []).length > 2 && S.D.mb.every(x => m.includes(x)) ? '다 같이' : m.length > 5 ? `${m.slice(0, 4).map(esc).join(', ')} 외 ${m.length - 4}명` : m.map(esc).join(', ')}</p>`;

  /* ---------- 화면: 검은 속지 사진첩 (펼친 두 쪽씩) ---------- */
  const SECS = [['s0', '첫 장', 0], ['s1', '올해 돌아보기', 0], ['s2', '앙케이트', 0], ['s2b', '한마디 모음', 1], ['s4', '롤링페이퍼', 0]];
  const PLUS = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1.6C6.8 5 7.2 9 7 12.6M1.4 7.2C5 6.8 9 7.2 12.6 6.8" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>';
  // 글에서 뽑은 난수: 같은 글은 늘 같은 글씨 · 같은 기울기
  const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 2147483647; return h; };
  const HN = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'], hn = n => n < 1 || n > 20 ? String(n) : n <= 10 ? HN[n] : n === 20 ? '스무' : '열' + HN[n - 10];
  const LINE = ['M2 7 C22 4.6,41 8.4,60 6.2 S88 4.4,98 6.6', 'M1 5.6 C18 8,38 4.4,55 6.4 S84 8.2,99 5', 'M2 6.4 C26 8.2,44 4.8,66 5.6 S90 7.4,98 4.8'];
  const RING = ['M56 3 C26 0,3 18,2 50 C1 82,24 98,54 97 C84 96,99 78,98 48 C97 20,74 3,40 6', 'M42 4 C14 8,0 28,3 56 C6 86,34 99,62 96 C90 92,100 70,97 42 C94 14,66 0,34 7', 'M60 5 C30 -2,4 14,2 46 C0 80,20 97,50 98 C82 99,100 82,98 52 C96 22,78 6,46 4'];
  const stroke = (d, w, c) => `<path d="${d}" fill="none" stroke="${c || 'currentColor'}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
  const under = (t, c = '#ee7a6c') => `<span class="a-ul">${t}<svg viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">${stroke(LINE[hash(t) % 3], 2.6, c)}</svg></span>`;
  const ring = (t, c = '#ee7a6c', w = 2.4) => `<span class="a-rg">${t}<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${stroke(RING[hash(t) % 3], w, c)}</svg></span>`;
  // 표 세기: 바를 정(正) 한 획씩
  const TLY = [['M3 4.2 C11 3.4,20 4.4,27.6 3.2', 'M15.4 4 C15.8 12,14.6 20,15.2 26.6', 'M16 14.8 C20 14.4,23 15.2,26.2 14.2', 'M6.6 13.6 C6.2 18,6.8 22,6.2 26.4', 'M.8 27.4 C9 26.4,20 28,29.4 26.8'], ['M2.6 3.2 C10 4.6,19 3,27 4', 'M14.6 3.6 C15.2 11,15 19,14.6 27', 'M15.4 14 C19 15,23 14,26.6 14.8', 'M6 13.8 C6.8 18,5.8 22,6.8 26.8', 'M1 26.8 C10 28,19 26.4,29 27.6']];
  const tally = (n, w = 27, k = 0) => { let s = '', left = Math.min(n, 40); while (left > 0) { const q = Math.min(5, left); s += `<svg viewBox="0 0 30 30" aria-hidden="true">${TLY[(k + left) % 2].slice(0, q).map(d => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round"/>`).join('')}</svg>`; left -= q; } return `<span class="a-t" style="--w:${w}px" role="img" aria-label="${n}표">${s}</span>`; };
  const stamp = d => { const [y, m, z] = d.slice(0, 10).split('-').map(Number); return `<span class="dt">'${pad2(y % 100)} ${String(m).padStart(2, ' ')} ${String(z).padStart(2, ' ')}${d[10] === ' ' ? `<b> ${d.slice(11, 16)}</b>` : ''}</span>`; };
  const md = d => `${+d.slice(5, 7)}/${+d.slice(8)}`;
  const phH = (p, alt, o = {}) => `<div class="a-ph"${p.startsWith('x:') ? '' : ` data-lb="${esc(p)}" role="button" tabindex="0" aria-label="${esc(alt || '사진')} 크게 보기"`} style="${o.w ? `width:${o.w};` : ''}${o.r ? `aspect-ratio:${o.r};` : ''}${o.h ? `height:${o.h};` : ''}--r:${o.t || 0}deg"><u></u><div class="im">${pic(p, alt)}</div>${o.d ? stamp(o.d) : ''}</div>`;
  const headH = (t, note, btn = '') => `<div class="a-hd"><h2>${under(t)}</h2>${note ? `<p>${note}</p>` : ''}${btn ? `<span class="rt">${btn}</span>` : ''}</div>`;
  const ebtn = (a, t) => `<button type="button" class="a-eb" data-a="${a}">${PLUS}${t}</button>`;
  const edBtn = (a, t) => can('edit') ? ebtn(a, t) : '';
  const spread = (id, h, cls = '') => `<section class="a-sp ${cls}"${id ? ` id="jal-${id}"` : ''}><div class="a-in">${h}</div></section>`;
  const locked = '<p class="a-ldg">여기는 아직 풀로 붙어 있어요. 운영진에게 열어 달라고 말씀해 주세요.</p>';

  // 첫 장 사진 자리: 고른 사진 · 없으면 빈 자리(고칠 수 있는 사람에게는 고르기 버튼)
  const covH = (n, x, o) => (x ? phH(x.p, x.c, { ...o, d: x.t }) : `<div class="a-ph no" style="aspect-ratio:${o.r};--r:${o.t || 0}deg"><u></u>${can('edit') ? `<button type="button" class="im" data-cv="${n}">${PLUS}<span>${n === 1 ? '첫 장 사진 고르기' : '작은 사진 고르기'}</span></button>` : '<div class="im"></div>'}</div>`) + (x && can('edit') ? `<button type="button" class="a-cb" data-cv="${n}">사진 바꾸기</button>` : '');
  function heroH() {
    const a = cov(1), b = cov(2), E = (S.D && S.D.ev) || [], now = +kst().slice(0, 4);
    const Y = [...new Set([now, ...((S.D && S.D.years) || []), S.y])].sort((x, y) => y - x), ko = d => `${+d.slice(5, 7)}월 ${+d.slice(8)}일`;
    const sv = S.D && S.D.sv, qn = sv ? (sv.aw || []).length : 0, mn = S.D && S.D.rp ? S.D.rp.reduce((x, r) => x + r.m.length, 0) : 0;
    const toc = [['s1', '올해 돌아보기', E.length ? `${E.length}개` : ''], ['s2', '앙케이트', qn ? `${qn}문항` : ''], ['s4', '롤링페이퍼', mn ? `쪽지 ${mn}장` : '']];
    return spread('s0', `<div class="a-hg"><div class="a-cv">${covH(1, a, { r: '812/530' })}${a && a.c ? `<p class="a-cp">${esc(a.c)}</p>` : ''}</div>
      <div><p class="a-yr">${S.y}</p><h1 class="a-nm0">우연 사진첩</h1><p class="a-ld0">${E.length > 1 ? `${ko(E[0].d)}부터 ${ko(E[E.length - 1].d)}까지.` : '있었던 일, 뽑은 사람, 못 한 말.'}</p>
      ${Y.length > 1 ? `<div class="a-ys">${Y.map(y => `<button type="button" data-y="${y}" aria-pressed="${y === S.y}">${y === S.y ? ring(String(y)) : y}</button>`).join('')}</div>` : ''}
      ${b || can('edit') ? `<div class="a-sm0 a-cv">${covH(2, b, { r: '330/236', t: 1.6 })}${b && b.c ? `<p>${esc(b.c)}</p>` : ''}</div>` : ''}</div></div>
      <div class="a-toc">${toc.map((t, i) => `<button type="button" data-sec="${t[0]}"><em>${i + 1}</em>${t[1]}${t[2] ? `<small>${t[2]}</small>` : ''}</button>`).join('')}</div>${barH()}`, 'a-hero');
  }

  /* 올해 돌아보기: 폴라로이드를 벽에 줄지어 붙임 (날짜순 · 사진 없는 행사는 메모지) */
  const NOTE = ['#efe3b4', '#d9e4dc', '#ecd3cb'], TILT = [-1, .8, -.4, 1.2, -.8, .5], DROP = [0, 16, 6, 22];
  /* 사진마다 크기 · 위치: e.f = { 사진: [너비, 높이, 가로 위치 %, 세로 위치 %, 확대 %] } — 너비·높이는 벽 너비를 1000 으로 봤을 때, 0 이면 카드가 정함
     (e.z 는 카드째 바꾸던 예전 값 · 보여 주기만 함) · 새 워커(S.D.zo 2)일 때만 바꿀 수 있음 */
  const zOf = e => (e.p || []).length && !fOn(e) && Array.isArray(e.z) && e.z.length === 2 ? e.z : null, zoOk = () => can('ev') && S.D.zo >= 2;
  const fOf = (e, q) => (e.f && e.f[q]) || [0, 0, 50, 50, 100], fOn = e => (e.p || []).some(q => fOf(e, q)[0]), GAP = 7, PAD = 26;
  const wallW = () => { const w = root && root.querySelector('.a-wl'); return (w && w.offsetWidth) || 1200; };
  const imSt = f => f[2] === 50 && f[3] === 50 && f[4] === 100 ? '' : `object-position:${f[2]}% ${f[3]}%;transform-origin:${f[2]}% ${f[3]}%;transform:scale(${f[4] / 100})`;
  // 사진을 앞에서부터 줄에 담음: 한 줄이 벽보다 넓어지면 다음 줄로
  function fLay(e, W = wallW()) {
    const base = fOf(e, e.p.find(q => fOf(e, q)[0])), max = 1000 * (W - PAD) / W, g = GAP / W * 1000, L = [[]]; let w = 0;
    for (const q of e.p) { const f = fOf(e, q), a = Math.min(max, f[0] || base[0]), h = f[1] || base[1]; if (L[L.length - 1].length && w + g + a > max + .5) { L.push([]); w = 0; } w += (w ? g : 0) + a; L[L.length - 1].push({ q, w: a, h }); }
    const wide = Math.max(...L.map(l => l.reduce((x, y) => x + y.w, 0))), n = L.find(l => l.reduce((x, y) => x + y.w, 0) === wide).length;
    return { L, wide, n, css: `flex:0 0 auto;width:calc(${(wide / 10).toFixed(2)}cqw + ${PAD + GAP * (n - 1) + 1}px);max-width:100%`, all: Math.max(wide / 1000 * W + PAD + GAP * (n - 1), 226) };
  }
  /* 카드에서 바로 소소한 일상 표시 (앨범을 고칠 수 있는 관리자에게만 보임) */
  const soOk = () => can('edit') && can('ev') && tagOk();
  async function soTap(b) {
    const id = b.dataset.so, e = S.D.ev.find(x => x.id === id), my = S, y = S.y; if (!e || b.getAttribute('aria-busy') === 'true') return; const v = e.s ? 0 : 1;
    b.setAttribute('aria-checked', !!v); b.setAttribute('aria-busy', 'true');
    try { for (const o of [...fq.values()]) { clearTimeout(o.t); await o.go(); } const r = await call('POST', '/api/album/ev', { y, e: { ...e, s: v } }); if (S !== my || !S.D || S.y !== y) return; const n = r.ev.find(x => x.id === id), c = S.D.ev.find(x => x.id === id); if (c && n) c.s = n.s; b.removeAttribute('aria-busy'); if (S.big && v) fPaint(id); }
    catch (x) { b.setAttribute('aria-checked', !v); b.removeAttribute('aria-busy'); window.JamUI.alert(x.message || '저장하지 못했어요'); }
  }
  function evH(e, i, st) {
    const p = e.p || [], lay = fOn(e) ? fLay(e) : null, at = {}, ok = zoOk();
    if (lay) lay.L.forEach(l => l.forEach(x => { at[x.q] = `--w:${x.w};--h:${x.h};--pw:calc((100% - ${GAP * (l.length - 1) + .5}px)*${(x.w / Math.max(lay.wide, l.reduce((a, b) => a + b.w, 0))).toFixed(4)})`; }));
    return `<div class="a-fr${p.length ? '' : ' me'}${lay ? ' fz' : zOf(e) ? ' z' : ''}" data-id="${esc(e.id)}" style="${st}${zOf(e) ? `;--zh:${e.z[1] / 10};--za:${Math.max(.75, Math.min(2.2, e.z[0] / e.z[1])).toFixed(2)}` : ''};--r:${TILT[i % 6]}deg;--c:${NOTE[i % 3]}"><u class="tp"></u>${can('ev') ? `<button type="button" class="a-more" data-ev="${esc(e.id)}" aria-label="고치기 · 지우기"><i></i><i></i><i></i></button>` : ''}<div class="a-po">${p.length ? `<div class="pi">${p.map(q => `<div class="im${ok ? ' mv' : ''}" data-lb="${esc(q)}" role="button" tabindex="0" aria-label="${esc(e.t)} 크게 보기"${lay ? ` style="${at[q]}"` : ''}>${pic(q, e.t).replace('<img ', `<img style="${imSt(fOf(e, q))}" `)}${e.pt && e.pt[q] ? stamp(e.pt[q]) : ''}${ok ? '<span class="a-zm"><button type="button" data-zm="-1" aria-label="사진 작게" title="작게"></button><button type="button" class="in" data-zm="1" aria-label="사진 크게" title="크게"></button></span><button type="button" class="a-rz" aria-label="끌어서 사진 크기 바꾸기" title="끌어서 사진 크기 바꾸기"></button>' : ''}</div>`).join('')}</div>` : ''}<h4><b>${md(e.d)}</b>${esc(e.t)}${e.n ? `<span class="st">${ring(esc(e.n), '#c04a3d', 2)}</span>` : ''}</h4>${e.x ? `<p class="nt">${esc(e.x)}</p>` : ''}${whoH(e.m)}${soOk() ? `<button type="button" class="a-so" role="checkbox" aria-checked="${!!e.s}" data-so="${esc(e.id)}"><i></i>소소한 일상</button>` : ''}</div></div>`;
  }
  // 보기 고르기: 소소한 일상도 ↔ 굵직한 일만 · 멤버별
  function pickH() {
    const M = memL(), ed = can('ev') && tagOk(), sl = S.D.ev.some(e => e.s) || ed, mm = M.length && (S.D.ev.some(e => (e.m || []).length) || ed); if (!sl && !mm) return '';
    return `<div class="a-pick">${sl ? `<div class="a-lv${S.big ? ' big' : ''}"><button type="button" data-big="0" tabindex="-1">소소한 일상도 볼래요</button><button type="button" class="tk" role="switch" aria-checked="${S.big}" aria-label="굵직굵직한 일만 보기" data-big="t"><svg viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">${stroke(LINE[1], 2.2)}</svg><i></i></button><button type="button" data-big="1" tabindex="-1">굵직굵직한 일만 볼래요</button></div>` : ''}${mm ? `<div class="a-mb" role="group" aria-label="멤버별로 보기">${['', ...M].map(n => `<button type="button" data-mem="${esc(n)}" aria-pressed="${S.mem === n}">${S.mem === n ? ring(esc(n || '모두')) : esc(n || '모두')}</button>`).join('')}</div>` : ''}</div>`;
  }
  // 고르기를 바꾸면 벽만 다시 붙임 (화면이 안 튐)
  let wallTm = 0;
  function rewall(slide) {
    const k = root.querySelector('.a-pick'), v = slide && k && k.querySelector('.a-lv'), wall = () => { const w = root && root.querySelector('.a-wl'); if (!w || !S.D) return; w.innerHTML = wallH(); w.classList.remove('sw'); void w.offsetWidth; w.classList.add('sw'); watchPics(w); };
    clearTimeout(wallTm); if (!v) { if (k) k.outerHTML = pickH(); return wall(); }
    v.classList.toggle('big', S.big); v.querySelector('.tk').setAttribute('aria-checked', S.big); wallTm = setTimeout(wall, calm() ? 0 : 280); // 손잡이는 다시 그리지 않고 스르륵, 사진은 그다음에
  }
  function wallH() {
    const E = evs(), few = E.length < 4, st = stats(), any = st.some(s => +s.n || (s.n && isNaN(+s.n)));
    const slip = any && !S.mem ? `<div class="a-gr"><table>${st.filter(s => String(s.n) !== '0').map(s => `<tr><td>${esc(s.t)}${s.d && !/연표|콘텐츠$|분들$/.test(s.d) ? `<i class="gd">${esc(s.d)}</i>` : ''}</td><td><b>${esc(s.n)}</b><span>${esc(s.u)}</span></td></tr>`).join('')}</table></div>` : '';
    // [너비 비율, 그리기]: 한 줄에 4.5 만큼씩 담고 줄마다 폭을 꽉 채움
    const I = [...(slip ? [[.78, () => `<div class="a-sl"><u class="tp"></u>${slip}</div>`]] : []), ...E.map((e, i) => { const n = (e.p || []).length, z = zOf(e); if (fOn(e)) { const l = fLay(e); return [(l.all + 34) / (wallW() + 34) * 4.5, f => evH(e, i, `${l.css};` + f.slice(f.indexOf('margin'))), 1]; } if (z) return [z[0] / 1000 * 4.5, f => evH(e, i, `flex:0 1 ${z[0] / 10}%;` + f.slice(f.indexOf('margin'))), 1]; return [n ? [0, 1.1, 1.55, 2][Math.min(n, 3)] * (e.s ? .86 : i % 4 ? 1 : 1.18) : .8, f => evH(e, i, f)]; }), ...(can('ev') ? [[.8, f => `<div class="a-fr nx" style="${f}"><button type="button" class="a-po" data-a="ev"><span class="pi">${PLUS}</span><h4>${E.length ? '다음 사진 붙일 자리' : '첫 사진 붙일 자리'}</h4></button></div>`]] : [])];
    const R = [[]]; let w = 0; I.forEach(q => { const r = R[R.length - 1]; if (w + q[0] > 4.53 && r.length > (q[2] || r.some(x => x[2]) ? 0 : 1)) { R.push([]); w = 0; } w += q[0]; R[R.length - 1].push(q); });
    if (!E.length && S.D.ev.length) return `<p class="a-nil">${S.mem ? `${esc(S.mem)} 태그가 붙은 사진이 아직 없어요.` : '굵직한 일이 아직 없어요.'}</p>`;
    return `${R.map((r, k) => { const t = r.reduce((a, q) => a + q[0], 0); return `<div class="rw" style="--h:${few ? 390 : [300, 330, 285][k % 3]}px">${r.map((q, j) => q[1](`flex:${t < 3.2 ? `0 1 ${q[0] * (few ? 30 : 25)}%` : `${q[0]} 1 0`};margin-top:${DROP[(j + k) % 4]}px`)).join('')}</div>`; }).join('')}`;
  }
  function s1H() {
    const btn = (can('edit') && oldPb().length && !S.demo ? `<button type="button" class="a-eb" data-a="pb">사진 칸에 있던 ${oldPb().length}장</button>` : '') + edBtn('st', '숫자 적기') + (noPt().length ? ebtn('pt', '사진 날짜 채우기') : '') + (can('ev') ? ebtn('ev', '행사 적기') : '');
    return spread('s1', `${headH('올해 돌아보기', '기억나는 것만. 빠진 건 알려 주기 <small>사진은 꼭 그 날짜에 찍은 것은 아님!</small>', btn)}${pickH()}${S.D.ev.length || can('ev') ? '' : '<p style="font-size:27px;margin-bottom:30px">아직 한 줄도 안 썼어요.</p>'}<div class="a-wl">${wallH()}</div>`, 'ng');
  }

  /* 앙케이트 */
  const eye = (a, i, h) => can('edit') ? `<button type="button" class="a-eye${h ? ' off' : ''}" data-hide="${a}.${i}">${h ? '숨김' : '보임'}</button>` : '';
  const fits = (L, a, b) => L.filter(c => c.length <= b).sort((x, y) => Math.abs(x.length - a) - Math.abs(y.length - a))[0]; // 한 줄에 어울리는 길이의 이유
  const TAG = ['#f0ecdf', '#e9e3cc', '#e4e9e6', '#f0ecdf', '#eadfd6', '#e9e3cc'], TR = [-1.2, .8, -.5, 1.1, -.9, .6]; // 수상자 이름표 종이색 · 기울기
  const qt = (q, e) => { const k = q.lastIndexOf(' ') + 1; return `${esc(q.slice(0, k))}<span style="white-space:nowrap">${esc(q.slice(k))}${e}</span>`; }; // 「보임」이 혼자 다음 줄로 안 가게
  function qH(a, i) {
    const w = a.r[0]; if (!w) return ''; const top = a.r.filter(e => e.v === w.v), rest = a.r.filter(e => e.v !== w.v).slice(0, 3), all = a.r.reduce((n, e) => n + e.c.length, 0), c = fits(top.flatMap(e => e.c), 26, 70), len = top.reduce((n, e) => n + e.w.length + 1, 0);
    return `<div class="a-q${a.h ? ' hid' : ''}" data-aw="${i}" role="button" tabindex="0" aria-label="${esc(a.q)} 자세히"><p>${qt(a.q, eye('aw', i, a.h))}</p><div class="a-wn${len > 22 ? ' s' : len > 11 ? ' m' : ''}" style="--pp:${TAG[i % 6]};--r:${TR[i % 6]}deg">${top.map(e => `<b>${esc(e.w)}</b>`).join('<u>·</u>')}${tally(w.v, 30, i)}</div>${c ? `<p class="cm">${esc(c.replace(/\n/g, ' '))}</p>` : ''}<p class="ru">${rest.length ? `<span>${rest.map(e => `${esc(e.w)} ${e.v}표`).join(', ')}</span>` : ''}${all > (c ? 1 : 0) ? `<span class="mo">이유 ${all}개 보기</span>` : ''}</p></div>`;
  }
  const SHT = ['#ece8dc', '#e3e8e4', '#efe6d2', '#e6e4ec'], SR = [-.5, .7, .4, -.6, .5]; // 돌아보기: 질문마다 종이 한 장, 아래로 전부 펼쳐 놓음
  const lkWt = x => x.split('\n').reduce((m, y) => m + 1 + Math.floor(y.length / 26) * .62, 0);
  function lkH(q, i) { // 답은 두 줄기로 (길이가 비슷하게 · 순서 그대로) · 많이 길면 세 줄기로 흘리고, 아주 긴 답만 옆 줄기로 이어짐
    const W = q.a.map(lkWt), T = W.reduce((n, w) => n + w, 0), lg = T > 19 && q.a.length > 2, ps = (L, o = 0) => L.map((x, k) => `<p${lg && W[k + o] > 5 ? ' class="lo"' : ''}>${br(x)}</p>`).join(''); let k = 0, n = 0; while (k < q.a.length && (!k || n + W[k] / 2 < T / 2)) n += W[k++];
    return `<div class="a-lp${q.h ? ' hid' : ''}${lg ? ' lg' : ''}" data-lk="${i}" style="--pp:${SHT[i % 4]};--r:${SR[i % 5]}deg"><h4>${qt(q.q, eye('lk', i, q.h))}</h4><div class="a-lk2">${lg ? ps(q.a) : `<div>${ps(q.a.slice(0, k))}</div>${k < q.a.length ? `<div>${ps(q.a.slice(k), k)}</div>` : ''}`}</div></div>`;
  }
  function s2H() {
    const V = S.D.sv, no = S.D.can && S.D.can.sv === 0, aw = (V && V.aw) || [], lk = (V && V.lk) || [], btn = edBtn('sv', '결과 붙여넣기');
    if (no) return spread('s2', headH('앙케이트') + locked);
    if (!aw.length && !lk.length) return spread('s2', `${headH('앙케이트', '', btn)}<p class="f2" style="font-size:27px">아직 안 걷었음.</p>`);
    const m = Math.ceil(aw.length / 2); let h = '';
    if (aw.length) h += spread('s2', `<div class="a-2p"><div>${headH('앙케이트', `${V.n ? `${hn(V.n)} 명이 냄. ` : ''}누가 뽑았는지는 안 알려줌`)}${aw.slice(0, m).map((a, i) => qH(a, i)).join('')}</div><div><div class="a-hd a-hr">${btn ? `<span class="rt">${btn}</span>` : ''}</div>${aw.slice(m).map((a, i) => qH(a, i + m)).join('')}</div></div>`);
    if (lk.length) h += `<section class="a-sp ng" id="jal-${aw.length ? 's2b' : 's2'}"><div class="a-in">${headH('한마디 모음', '이름은 안 적기로 함', aw.length ? '' : btn)}</div><div class="a-lps">${lk.map(lkH).join('')}</div></section>`;
    return h;
  }

  /* 롤링페이퍼: 긴 글부터 덜 찬 줄에 놓고, 글씨 · 크기 · 기울기는 글마다 다르게 */
  const PAPER = ['#c9dbe4', '#ead9d3', '#e6dfc3', '#d3dfcf', '#dcd5e4'], NIB = ['#26323a', '#22508a', '#b43a2f', '#1d5a4a', '#5b3a86', '#7a4a1c'], FZ = [.95, 1.16, 1, .86, 1];
  function sheetH() {
    const R = S.D.rp || [], x = R[S.who] || R[0]; if (!x) return '';
    const N = x.m.map((t, i) => { const h = hash(t + i), n = t.length, f = [1, 4, 2, 0, 3][(h + i) % 5], z = (n <= 14 ? 40 : n <= 34 ? 31 : n <= 70 ? 27 : 24) * FZ[f]; return { i, t, f, z, r: ((h >> 3) % 9 - 4) * (n > 60 ? .35 : .75), x: n < 24 ? (h >> 5) % 40 : 0, c: NIB[(h + i) % 6], w: (Math.ceil(n * z * .82 / 330) + (t.match(/\n/g) || []).length) * z * 1.32 + 34 }; });
    const T = N.reduce((a, o) => a + o.w, 210), k0 = Math.min(1.5, Math.max(1, Math.sqrt(1250 / T))); N.forEach(o => { o.z *= k0; o.w *= k0 * k0; }); // 쪽지가 적으면 글씨를 크게
    const C = [[], [], []], H = [0, 230, 0]; [...N].sort((a, b) => b.w - a.w).forEach(o => { const k = H.indexOf(Math.min(...H)); C[k].push(o); H[k] += o.w; }); C.forEach(c => c.sort((a, b) => a.i - b.i));
    const p = o => `<p class="f${o.f}" style="font-size:${o.z.toFixed(1)}px;--r:${o.r.toFixed(2)}deg;--x:${o.x}px;--c:${o.c}">${br(o.t)}</p>`, mid = Math.ceil(C[1].length / 2), n0 = x.to.length, z = n0 <= 2 ? 150 : n0 === 3 ? 124 : n0 === 4 ? 96 : n0 === 5 ? 80 : n0 <= 7 ? 60 : 46;
    const nm = `<div class="a-to1" style="--z:${z}px">${ring(`<b>${esc(x.to)}</b>`, '#1f3f5e', 3)}</div>`;
    return `<div class="a-to" role="tablist" aria-label="받는 사람">${R.map((q, i) => `<button type="button" role="tab" aria-selected="${q === x}" data-who="${i}">${q === x ? ring(esc(q.to)) : esc(q.to)}</button>`).join('')}</div>
      <div class="a-sheet" style="--pc:${PAPER[R.indexOf(x) % 5]}"><div class="cs3"><div class="cl">${C[0].map(p).join('')}</div><div class="cl">${C[1].slice(0, mid).map(p).join('')}${nm}${C[1].slice(mid).map(p).join('')}</div><div class="cl">${C[2].map(p).join('')}</div></div></div>`;
  }
  function s4H() { const no = S.D.can && S.D.can.rp === 0; return spread('s4', `${headH('롤링페이퍼', '', edBtn('rp', '쪽지 붙여넣기'))}<div id="jal-rp">${no ? locked : sheetH() || '<p class="f2" style="font-size:27px">아직 아무도 안 씀.</p>'}</div>`); }

  function barH() {
    const B = (t, d, a, b) => `<div class="a-bar"><b>${t}</b>${d ? `<span>${d}</span>` : ''}${a ? `<button type="button" class="a-eb" data-a="${a}">${b}</button>` : ''}</div>`;
    if (S.demo) return B('예시로 채운 모습', '이름도 글도 다 지어낸 것. 저장 안 됨.', 'undemo', '내 앨범으로 돌아가기');
    const own = AU() && window.JamAuth.isOwner && window.JamAuth.isOwner();
    if (S.err) return B(esc(S.err), S.old && own ? '새 워커를 올리면 적기 · 사진 · 붙여넣기가 켜져요.' : '', own ? 'demo' : 'retry', own ? '예시로 채운 모습 보기' : '다시 불러오기');
    if (S.D && can('edit') && !S.D.ev.length && !S.D.pb.length && !S.D.sv && !S.D.rp) return B(`${S.y}년 앨범은 아직 비어 있어요`, '', 'demo', '예시로 채운 모습 보기');
    return S.D ? '' : '<p class="a-ldg">사진첩 꺼내는 중.</p>';
  }
  // 끝인사 옆 도트 개구리 (앉은 그림 · 뛴 그림 두 장을 번갈아)
  const FROG = '<svg class="a-frog" viewBox="0 0 14 13" shape-rendering="crispEdges" role="img" aria-label="폴짝폴짝 뛰는 개구리"><g class="f1"><path fill="#1f5a2e" d="M2 2h3v1h-3zM9 2h3v1h-3zM1 3h1v1h-1zM5 3h1v1h-1zM8 3h1v1h-1zM12 3h1v1h-1zM1 4h1v1h-1zM5 4h4v1h-4zM12 4h1v1h-1zM0 5h1v1h-1zM13 5h1v1h-1zM0 6h1v1h-1zM13 6h1v1h-1zM0 7h1v1h-1zM13 7h1v1h-1zM0 8h1v1h-1zM13 8h1v1h-1zM1 9h1v1h-1zM12 9h1v1h-1zM0 10h1v1h-1zM2 10h1v1h-1zM11 10h1v1h-1zM13 10h1v1h-1zM0 11h1v1h-1zM3 11h1v1h-1zM10 11h1v1h-1zM13 11h1v1h-1zM0 12h14v1h-14z"/><path fill="#fff" d="M2 3h2v1h-2zM9 3h2v1h-2zM2 4h2v1h-2zM9 4h2v1h-2z"/><path fill="#1a1a1a" d="M4 3h1v1h-1zM11 3h1v1h-1zM4 4h1v1h-1zM11 4h1v1h-1zM3 7h1v1h-1zM10 7h1v1h-1zM4 8h6v1h-6z"/><path fill="#6ccf5c" d="M1 5h12v1h-12zM1 6h1v1h-1zM3 6h8v1h-8zM12 6h1v1h-1zM1 7h2v1h-2zM4 7h6v1h-6zM11 7h2v1h-2zM1 8h3v1h-3zM10 8h3v1h-3zM2 9h1v1h-1zM11 9h1v1h-1zM1 10h1v1h-1zM12 10h1v1h-1zM1 11h2v1h-2zM11 11h2v1h-2z"/><path fill="#ff9db0" d="M2 6h1v1h-1zM11 6h1v1h-1z"/><path fill="#e9f7b8" d="M3 9h8v1h-8zM3 10h8v1h-8zM4 11h6v1h-6z"/></g><g class="f2"><path fill="#1f5a2e" d="M2 0h3v1h-3zM9 0h3v1h-3zM1 1h1v1h-1zM5 1h1v1h-1zM8 1h1v1h-1zM12 1h1v1h-1zM1 2h1v1h-1zM5 2h4v1h-4zM12 2h1v1h-1zM0 3h1v1h-1zM13 3h1v1h-1zM0 4h1v1h-1zM13 4h1v1h-1zM0 5h1v1h-1zM13 5h1v1h-1zM0 6h1v1h-1zM13 6h1v1h-1zM1 7h1v1h-1zM12 7h1v1h-1zM2 8h1v1h-1zM11 8h1v1h-1zM2 9h1v1h-1zM4 9h6v1h-6zM11 9h1v1h-1zM1 10h1v1h-1zM3 10h1v1h-1zM10 10h1v1h-1zM12 10h1v1h-1zM0 11h1v1h-1zM2 11h1v1h-1zM11 11h1v1h-1zM13 11h1v1h-1zM0 12h2v1h-2zM12 12h2v1h-2z"/><path fill="#fff" d="M2 1h2v1h-2zM9 1h2v1h-2zM2 2h2v1h-2zM9 2h2v1h-2z"/><path fill="#1a1a1a" d="M4 1h1v1h-1zM11 1h1v1h-1zM4 2h1v1h-1zM11 2h1v1h-1zM3 5h1v1h-1zM10 5h1v1h-1zM4 6h6v1h-6z"/><path fill="#6ccf5c" d="M1 3h12v1h-12zM1 4h1v1h-1zM3 4h8v1h-8zM12 4h1v1h-1zM1 5h2v1h-2zM4 5h6v1h-6zM11 5h2v1h-2zM1 6h3v1h-3zM10 6h3v1h-3zM2 7h1v1h-1zM11 7h1v1h-1zM3 8h1v1h-1zM10 8h1v1h-1zM3 9h1v1h-1zM10 9h1v1h-1zM2 10h1v1h-1zM11 10h1v1h-1zM1 11h1v1h-1zM12 11h1v1h-1z"/><path fill="#ff9db0" d="M2 4h1v1h-1zM11 4h1v1h-1z"/><path fill="#e9f7b8" d="M3 7h8v1h-8zM4 8h6v1h-6z"/></g></svg>';
  function draw(keep) {
    if (S.D) S.D.ev.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0); // 뒤죽박죽 적어도 날짜순
    if (!root) return; const top = host.scrollTop;
    root.innerHTML = heroH() + (S.D ? s1H() + s2H() + s4H() : '') + '<footer class="a-end"><p><span>&lt;&lt;우연&gt;&gt; 부대원들</span> <span>한해 너무 고생 많았어요!</span></p><p><span>모두들 고맙고 사랑합니데이</span> <span class="a-hrt" role="img" aria-label="하트">❤️</span> ' + FROG + '</p></footer>';
    watchPics(root); if (keep) host.scrollTop = top; spy(); if (!keep) inkOn(root);
  }
  // 손글씨 글꼴이 다 준비된 뒤에 글을 보여 줌 (기본 글씨로 보였다가 바뀌지 않게 · album-font.js)
  const fontJs = () => window.JamAlbumFont ? Promise.resolve() : new Promise(ok => { const q = document.createElement('script'); q.src = './album-font.js?v=' + VER; q.onload = q.onerror = ok; document.head.appendChild(q); });
  let inkN = 0;
  function inkOn(r) { const n = ++inkN, t = setTimeout(() => { if (n === inkN) r.classList.add('a-wait'); }, n === 1 ? 0 : 60); fontJs().then(() => window.JamAlbumFont && r.isConnected ? window.JamAlbumFont.ready(r, 2500) : 0).catch(() => {}).then(() => { clearTimeout(t); if (n === inkN) r.classList.remove('a-wait'); }); }

  /* ---------- 받기 ---------- */
  const blank = () => ({ years: [], ev: [], st: [], pb: [], sv: null, rp: null, can: {} });
  async function load(y, first) {
    S.y = y; S.err = null; S.old = false; S.D = null; S.demo = false; S.who = 0; draw(); const my = S;
    try { const r = await call('GET', '/api/album?y=' + y); if (my !== S || S.y !== y) return; S.D = Object.assign(blank(), r);
      if (first && !r.ev.length && !r.sv && !r.rp && !r.pb.length && r.years.length && r.years[0] !== y) return load(r.years[0]); // 새해 첫날처럼 올해가 비었으면 가장 최근 앨범부터
    } catch (e) { if (my !== S || S.y !== y) return; S.old = e.status === 404; S.D = S.old ? blank() : null; S.err = S.old ? '앨범을 저장할 자리를 준비하고 있어요' : e.status === 401 ? '로그인한 부대원만 볼 수 있어요' : e.message; }
    draw();
  }
  function demo() { const go = () => { S.demo = true; S.keepD = S.D; S.D = JSON.parse(JSON.stringify(window.JAM_ALBUM_DEMO)); S.who = 0; draw(true); };
    if (window.JAM_ALBUM_DEMO) return go(); const s = document.createElement('script'); s.src = './album-demo.js?v=' + VER; s.onload = go; s.onerror = () => window.JamUI && window.JamUI.alert('예시를 못 받았어요'); document.head.appendChild(s); }
  // 6위 밖까지 받는 워커가 아직 안 올라가 있으면 5위까지만 넣는다
  async function saveSv(v) { try { await save('sv', v); } catch (e) { if (e.status !== 400 || !v.aw.some(x => x.r.length > 5)) throw e; await save('sv', { ...v, aw: v.aw.map(x => ({ ...x, r: x.r.slice(0, 5) })) }); } }
  async function save(k, v) { const r = await call('PUT', '/api/album', { y: S.y, k, v }); S.D[k] = r.v; draw(true); }

  /* ---------- 창 ---------- */
  let dlg = null, dlgEsc = null;
  function closeDlg() { if (dlg) { dlg.remove(); dlg = null; removeEventListener('keydown', dlgEsc, true); } }
  function openDlg(html, cls = '') {
    closeDlg(); dlg = document.createElement('div'); dlg.className = 'jal a-dbg ' + cls; dlg.innerHTML = html; document.body.appendChild(dlg);
    dlg.addEventListener('click', ev => { if (ev.target === dlg || ev.target.closest('[data-x]')) closeDlg(); });
    dlgEsc = ev => { if (ev.key === 'Escape' && !document.querySelector('.jui-bg')) { ev.preventDefault(); ev.stopPropagation(); closeDlg(); } }; addEventListener('keydown', dlgEsc, true); return dlg;
  }
  const dHead = t => `<div class="wh"><b>${t}</b><button type="button" class="x" data-x aria-label="닫기"><svg viewBox="0 0 12 12"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></div>`;
  const err = (d, m) => { const e = d.querySelector('.er'); if (e) { e.textContent = m || ''; e.hidden = !m; } };
  const busy = (b, on, t) => { b.disabled = on; if (t) b.textContent = t; };

  // 찍은 때 줄: 사진 · 날짜 · 시각 (비우면 도장이 안 찍힘)
  const ptRows = (P, PT, PW) => P.length ? `<span>찍은 때 <em>사진 오른쪽 아래에 주황색으로 찍혀요</em></span>${P.map(p => `<div class="r" data-pt="${esc(p)}">${pic(p)}<input type="date" value="${(PT[p] || '').slice(0, 10)}" min="2010-01-01" max="2099-12-31" aria-label="찍은 날짜"><input type="time" value="${(PT[p] || '').slice(11)}" aria-label="찍은 시각"><small>${PW[p] || ''}</small></div>`).join('')}` : '';
  const ptIn = (t, PT) => { const r = t.closest('[data-pt]'); if (!r) return; const [d, h] = r.querySelectorAll('input'); PT[r.dataset.pt] = d.value ? d.value + (h.value ? ' ' + h.value : '') : ''; };
  /* 이미 올라온 사진의 찍은 때 채우기: 원본들을 고르면 이 브라우저 안에서 그림을 견줘 짝을 찾고, 날짜만 저장 (사진은 다시 안 올림) */
  const noPt = () => can('ev') && tagOk() ? S.D.ev.flatMap(e => (e.p || []).filter(q => !(e.pt && e.pt[q])).map(q => ({ e: e.id, p: q }))) : [];
  const SG = 40, sigOf = im => { const c = document.createElement('canvas'); c.width = c.height = SG; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, SG, SG); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, SG, SG); return { a: im.width / im.height, d: g.getImageData(0, 0, SG, SG).data }; };
  const sigGap = (x, y) => { if (Math.abs(x.a / y.a - 1) > .02) return 99; let n = 0; for (let i = 0; i < x.d.length; i += 4) n += Math.abs(x.d[i] - y.d[i]) + Math.abs(x.d[i + 1] - y.d[i + 1]) + Math.abs(x.d[i + 2] - y.d[i + 2]); return n / (SG * SG * 3); };
  const bmpOf = async (b, o) => { let im = await createImageBitmap(b, o); const k = 320 / Math.max(im.width, im.height); if (k < .5) { const s = await createImageBitmap(im, { resizeWidth: Math.max(1, Math.round(im.width * k)), resizeHeight: Math.max(1, Math.round(im.height * k)), resizeQuality: 'high' }), a = im.width / im.height; im.close(); return { im: s, a }; } return { im, a: im.width / im.height }; };
  const sigBlob = async (b, o) => { const r = await bmpOf(b, o), q = sigOf(r.im); q.a = r.a; r.im.close(); return q; };
  function ptDlg() {
    const L = noPt(), PT = {}, PW = {}, best = {}, my = S; let sg = null, run = false, seen = 0;
    const d = openDlg(`<div class="a-dlg" role="dialog" aria-modal="true" aria-label="사진 날짜 채우기">${dHead('사진 날짜 채우기')}
      <p class="hp">날짜가 안 찍힌 사진이 ${L.length}장 있어요. 가지고 있는 <b>원본 사진을 한꺼번에</b> 골라 주세요. 올라와 있는 사진과 알아서 짝을 맞추고 찍은 날짜만 채워요. 다른 사진이 섞여 있어도 되고, 사진이 다시 올라가지는 않아요.</p>
      <div class="wf"><div class="wd"></div><div class="a-pt"></div></div>
      <p class="er" hidden></p><div class="wb"><small class="pg"></small><button type="button" class="a-ab" data-x>취소</button><button type="button" class="a-ab pri" data-save disabled>저장</button></div></div>`);
    const zone = d.querySelector('.wd'), pg = d.querySelector('.pg'), hit = () => L.filter(q => best[q.p]), ok = () => { d.querySelector('[data-save]').disabled = run || !hit().some(q => PT[q.p]); };
    const dz = () => { zone.innerHTML = `<label class="dz"><input type="file" accept="image/*" multiple hidden${run ? ' disabled' : ''}>${run ? '짝을 맞추는 중이에요…' : seen ? '원본 더 고르기' : '끌어다 놓거나 눌러서 고르세요'}</label>`; ok(); };
    const rows = () => { const z = d.querySelector('.a-pt'); z.innerHTML = ptRows(hit().map(q => q.p), PT, PW); z.querySelectorAll('img[data-ph]').forEach(fillPic); };
    const add = async fs => {
      const F = [...fs].filter(f => /^image\//.test(f.type)); if (run || !F.length) return; run = true; err(d); dz();
      try { if (!sg) { pg.textContent = '올라온 사진을 읽는 중'; const T = [...L]; sg = new Map(); await Promise.all([0, 1, 2, 3].map(async () => { for (let q; (q = T.shift());) try { sg.set(q.p, await sigBlob(await (await fetch(await loadPic(q.p))).blob())); } catch (e) {} })); } } catch (e) {}
      let i = 0; const Q = [...F]; await Promise.all([0, 1].map(async () => { for (let f; (f = Q.shift());) { if (S !== my || !d.isConnected) return;
        try { const g = await sigBlob(f, { imageOrientation: 'from-image' }); let b = null, bg = 7; sg.forEach((v, p) => { const x = sigGap(v, g); if (x < bg) { bg = x; b = p; } }); // 7 = 같은 그림으로 볼 수 있는 차이
          if (b) { const o = best[b], s = await shotAt(f); if (!o || bg < o.g - .4 || (bg < o.g + .4 && !o.t && s.t)) { best[b] = { g: bg, t: s.t }; PT[b] = s.t; PW[b] = s.w; } else if (o.t && s.t && s.t.slice(0, 10) !== o.t.slice(0, 10) && bg < o.g + .4) PW[b] = '거의 같은 사진이 또 있어요. 날짜를 확인해 주세요'; } } catch (e) {}
        pg.textContent = `${++i} / ${F.length}장 견줘 봄`; } }));
      if (!d.isConnected) return; run = false; seen += F.length; const n = hit().length, t = hit().filter(q => PT[q.p]).length; pg.textContent = `${L.length}장 가운데 ${t}장 날짜 찾음`; if (!n) err(d, '고른 사진 가운데 올라와 있는 사진과 같은 것이 없어요'); else if (t < n) err(d, `짝은 찾았는데 날짜가 없는 사진이 ${n - t}장 있어요. 직접 적어 주세요`); rows(); dz(); };
    dz(); d.addEventListener('change', ev => { if (ev.target.type === 'file') add(ev.target.files); }); d.addEventListener('input', ev => { ptIn(ev.target, PT); ok(); });
    d.addEventListener('dragover', ev => { ev.preventDefault(); zone.classList.add('ov'); }); d.addEventListener('dragleave', () => zone.classList.remove('ov')); d.addEventListener('drop', ev => { ev.preventDefault(); zone.classList.remove('ov'); add(ev.dataTransfer.files); });
    d.addEventListener('click', async ev => { const b = ev.target.closest('[data-save]'); if (!b) return; busy(b, true, '저장 중'); const G = [...new Set(hit().filter(q => PT[q.p]).map(q => q.e))];
      try { for (const id of G) { const e = S.D.ev.find(x => x.id === id); if (!e) continue; const pt = { ...(e.pt || {}) }; (e.p || []).forEach(q => { if (best[q] && PT[q] && !pt[q]) pt[q] = PT[q]; }); S.D.ev = (await call('POST', '/api/album/ev', { y: S.y, e: { ...e, pt } })).ev; } closeDlg(); draw(true); }
      catch (x) { busy(b, false, '저장'); err(d, x.message); } });
  }
  function evDlg(e0) {
    const e = e0 || { d: S.y === +kst().slice(0, 4) ? kst() : `${S.y}-12-24`, t: '', x: '', k: '행사', n: '', p: [] }; let P = [...(e.p || [])], K = e.k, up = 0, SM = e.s ? 1 : 0, M = new Set(e.m || []), edM = false; const T = tagOk(), PT = { ...(e.pt || {}) }, PW = {};
    const d = openDlg(`<div class="a-dlg" role="dialog" aria-modal="true" aria-label="행사 적기">${dHead(e0 ? '적어 둔 행사 고치기' : '행사 적기')}
      <div class="wg"><label class="wf"><span>날짜<em data-ad></em></span><input type="date" name="d" value="${esc(e.d)}" min="2013-08-27" max="2100-12-31"></label><label class="wf"><span>제목<em data-c="t"></em></span><input name="t" maxlength="24" value="${esc(e.t)}" placeholder="예: 벚꽃 소풍"></label></div>
      <label class="wf"><span>한 줄 내용<em data-c="x"></em></span><input name="x" maxlength="60" value="${esc(e.x)}" placeholder="어떤 날이었는지 한 줄로 적어 주세요"></label>
      <div class="wf"><span>종류</span><div class="wt">${Object.keys(TAGS).map(t => `<button type="button" class="a-tg" data-k="${t}" aria-pressed="${t === K}">${t}</button>`).join('')}</div></div>
      ${T ? `<div class="wf"><button type="button" class="a-ckb" role="checkbox" data-sm aria-checked="${!!SM}"><i></i><b>소소한 일상이에요</b><em>「굵직굵직한 일만 볼래요」에서는 안 보여요</em></button></div><div class="wf"><span>함께한 멤버 <em>안 골라도 돼요</em></span><div class="a-mt"></div></div>` : can('edit') ? '<p class="hp">소소한 일상 표시와 멤버 태그는 계정 서버(워커)를 새로 올리면 켜져요.</p>' : ''}
      <label class="wf"><span>도장 <em>안 적어도 돼요</em></span><input name="n" maxlength="12" value="${esc(e.n || '')}" placeholder="예: 3 → 4척 · 47번째 도전"></label>
      <div class="wf"><span>사진 붙이기<em class="pc"></em></span><div class="wd"></div><div class="a-pt"></div></div>
      <p class="er" hidden></p><div class="wb"><small>저장하면 날짜 순서에 맞춰 붙어요</small><button type="button" class="a-ab" data-x>취소</button><button type="button" class="a-ab pri" data-save>저장</button></div></div>`);
    const zone = d.querySelector('.wd'), cnt = () => ['t', 'x'].forEach(k => { d.querySelector(`[data-c="${k}"]`).textContent = `${d.querySelector(`[name="${k}"]`).value.length} / ${k === 't' ? 24 : 60}`; });
    const dp = () => { d.querySelector('.pc').textContent = `${P.length} / 3장`; zone.innerHTML = P.map(p => `<div class="th">${pic(p)}<button type="button" data-rm="${esc(p)}" aria-label="사진 빼기">×</button></div>`).join('') + (P.length < 3 ? `<label class="dz"><input type="file" accept="image/*" multiple hidden>${up ? '사진을 붙이는 중이에요…' : '끌어다 놓거나 눌러서 고르세요'}</label>` : ''); if (T) d.querySelector('.a-pt').innerHTML = ptRows(P, PT, PW); d.querySelectorAll('.wd img[data-ph],.a-pt img[data-ph]').forEach(fillPic); };
    // 새로 적을 때: 붙인 사진 가운데 가장 이른 날로 행사 날짜를 채움 (날짜를 직접 고르면 그때부터는 안 건드림)
    let dT = !!e0; const autoD = () => { if (dT) return; const t = P.map(p => (PT[p] || '').slice(0, 10)).filter(Boolean).sort()[0]; d.querySelector('[name="d"]').value = t || e.d; d.querySelector('[data-ad]').textContent = t ? '사진 찍은 날' : ''; };
    const add = async fs => { err(d); for (const f of [...fs].filter(f => /^image\//.test(f.type))) { if (P.length >= 3) break; up++; dp(); try { const id = await upload(f), s = SHOT.get(id); P.push(id); PT[id] = s.t; PW[id] = s.w; autoD(); } catch (x) { err(d, x.message); } up--; dp(); } };
    const mt = () => { const z = d.querySelector('.a-mt'); if (!z) return; const L = [...new Set([...S.D.mb, ...M])];
      z.innerHTML = edM || (!L.length && can('edit')) ? `<div class="me"><input name="mb" maxlength="400" value="${esc(S.D.mb.join(' '))}" placeholder="이름을 띄어쓰기로 나눠 적어 주세요" aria-label="멤버 이름들"><button type="button" class="a-ab pri" data-mbs>명단 저장</button></div>` : L.length ? `<button type="button" class="a-tg" data-all aria-pressed="${L.every(n => M.has(n))}">모두</button>${L.map(n => `<button type="button" class="a-tg" data-mt="${esc(n)}" aria-pressed="${M.has(n)}">${esc(n)}</button>`).join('')}${can('edit') ? '<button type="button" class="lk" data-mbe>명단 고치기</button>' : ''}` : '<em>아직 멤버 명단이 없어요</em>'; };
    cnt(); dp(); mt(); d.addEventListener('input', ev => { if (ev.target.name) cnt(); if (ev.target.name === 'd') { dT = true; d.querySelector('[data-ad]').textContent = ''; } ptIn(ev.target, PT); autoD(); }); d.addEventListener('change', ev => { if (ev.target.type === 'file') add(ev.target.files); });
    d.addEventListener('dragover', ev => { ev.preventDefault(); zone.classList.add('ov'); }); d.addEventListener('dragleave', () => zone.classList.remove('ov')); d.addEventListener('drop', ev => { ev.preventDefault(); zone.classList.remove('ov'); add(ev.dataTransfer.files); });
    d.addEventListener('paste', ev => { if (ev.clipboardData.files.length) { ev.preventDefault(); add(ev.clipboardData.files); } });
    d.addEventListener('click', async ev => {
      const t = ev.target.closest('button'); if (!t) return;
      if (t.dataset.k) { K = t.dataset.k; d.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', b === t)); }
      if (t.dataset.rm) { P = P.filter(p => p !== t.dataset.rm); dp(); autoD(); }
      if ('sm' in t.dataset) { SM = SM ? 0 : 1; t.setAttribute('aria-checked', !!SM); }
      if (t.dataset.mt) { const n = t.dataset.mt; if (!M.delete(n)) M.add(n); mt(); } if ('all' in t.dataset) { const L = [...new Set([...S.D.mb, ...M])], on = L.every(n => M.has(n)); M = new Set(on ? [] : L); mt(); } if ('mbe' in t.dataset) { edM = true; mt(); d.querySelector('[name="mb"]').focus(); }
      if ('mbs' in t.dataset) { const L = [...new Set(d.querySelector('[name="mb"]').value.split(/[\s,·]+/).filter(Boolean))]; if (L.length > 30) return err(d, '멤버는 30명까지 적을 수 있어요'); busy(t, true, '저장 중'); try { S.D.mb = (await call('PUT', '/api/album', { y: S.y, k: 'mb', v: L })).v; edM = false; err(d); mt(); } catch (x) { busy(t, false, '명단 저장'); err(d, x.message); } return; }
      if ('save' in t.dataset) { const g = k => d.querySelector(`[name="${k}"]`).value.trim(); if (up) return err(d, '사진이 다 올라간 뒤에 저장해 주세요'); if (!g('d')) return err(d, '날짜를 골라 주세요'); if (!g('t')) return err(d, '제목을 적어 주세요'); busy(t, true, '저장 중');
        try { const r = await call('POST', '/api/album/ev', { y: S.y, e: { id: e.id || '', d: g('d'), t: g('t'), x: g('x'), n: g('n'), k: K, p: P, ...(T ? { s: SM, m: [...M], pt: PT } : {}) } }); closeDlg(); if (r.y !== S.y) return load(r.y); S.D.ev = r.ev; if (!evs().some(x => x.id === r.e.id)) { S.big = false; S.mem = ''; } draw(true); const el = [...root.querySelectorAll('.a-fr')].find(x => x.dataset.id === r.e.id); if (el) { el.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); el.classList.add('new'); } }
        catch (x) { busy(t, false, '저장'); err(d, x.message); } }
    });
    if (matchMedia('(hover:hover)').matches) d.querySelector('[name="t"]').focus();
  }
  /* 사진 다루기: 모서리를 끌면 그 사진 크기 · 사진을 끌면 액자 안 위치 · − ＋ 로 확대. 잠깐 뒤에 모아서 저장 */
  const fq = new Map(); let zClick = 0;
  function fPaint(id) { // 벽을 다시 줄 맞춤 (보던 자리는 그대로)
    const at = () => { const x = [...root.querySelectorAll('.a-fr')].find(q => q.dataset.id === id); return x ? x.getBoundingClientRect().top : null; }, w = root.querySelector('.a-wl'), a = at();
    w.innerHTML = wallH(); w.classList.remove('sw'); watchPics(w); const b = at(); if (a !== null && b !== null) host.scrollTop += b - a;
  }
  function fSave(id, now) {
    const o = fq.get(id) || { y: S.y, f: null }; clearTimeout(o.t); o.f = (S.D.ev.find(x => x.id === id) || {}).f || null; fq.set(id, o);
    const go = async () => { fq.delete(id); const my = S; try { const r = await call('POST', '/api/album/evz', { y: o.y, id, f: o.f }); if (S === my && S.D && S.y === o.y && !fq.size && !root.querySelector('.rzing')) S.D.ev = r.ev; } catch (x) { if (S === my) { window.JamUI.alert(x.message || '사진 크기를 저장하지 못했어요'); load(o.y); } } };
    o.go = go; if (now) return go(); o.t = setTimeout(go, 500);
  }
  const fFlush = () => { for (const o of [...fq.values()]) { clearTimeout(o.t); o.go(); } };
  function zDrag(ev) {
    const im = ev.target.closest && ev.target.closest('.im.mv'); if (!im || ev.button || ev.pointerType === 'touch' || ev.target.closest('.a-zm')) return;
    const rs = !!ev.target.closest('.a-rz'), c = im.closest('.a-fr'), wl = c.closest('.a-wl'), id = c.dataset.id, e = S.D.ev.find(x => x.id === id), q = im.dataset.lb, img = im.querySelector('img'); if (!e) return; ev.preventDefault();
    const W = wl.getBoundingClientRect().width, k = W / wl.offsetWidth, x0 = ev.clientX, y0 = ev.clientY, F = JSON.parse(JSON.stringify(e.f || {})), max = Math.floor(1000 * (wl.offsetWidth - PAD) / wl.offsetWidth); let on = false, f, w0, h0, rx = 0, ry = 0;
    const start = () => {
      on = true; c.classList.add('rz'); wl.classList.add('rzing'); im.classList.add('on'); for (const p of e.p) F[p] = [...fOf({ f: F }, p)]; f = F[q];
      if (!rs) { const fw = im.clientWidth, fh = im.clientHeight, s = Math.max(fw / (img.naturalWidth || fw), fh / (img.naturalHeight || fh)) * f[4] / 100; rx = ((img.naturalWidth || fw) * s - fw) * k; ry = ((img.naturalHeight || fh) * s - fh) * k; w0 = f[2]; h0 = f[3]; return; }
      // 처음 바꾸는 카드면 지금 보이는 크기를 사진마다 적어 두고 시작
      const I = [...c.querySelectorAll('.im')].map(x => [x, x.offsetWidth, x.offsetHeight]), n = v => Math.round(v * k / W * 1000);
      let after = false; for (const o of c.parentElement.children) { if (o === c) { after = true; continue; } o.style.flex = after ? '1 1 160px' : `0 0 ${o.offsetWidth - .5}px`; }
      for (const [x, a, b] of I) { const g = F[x.dataset.lb]; g[0] = Math.max(60, Math.min(max, n(a))); g[1] = Math.max(60, Math.min(900, n(b))); x.style.setProperty('--w', g[0]); x.style.setProperty('--h', g[1]); }
      c.classList.remove('z'); c.classList.add('fz'); w0 = f[0]; h0 = f[1];
    };
    const go = m => {
      const dx = m.clientX - x0, dy = m.clientY - y0; if (!on) { if (Math.abs(dx) + Math.abs(dy) < 5) return; start(); }
      if (rs) { f[0] = Math.round(Math.max(60, Math.min(max, w0 + dx / W * 1000))); f[1] = Math.round(Math.max(60, Math.min(900, h0 + dy / W * 1000))); im.style.setProperty('--w', f[0]); im.style.setProperty('--h', f[1]); const l = fLay({ p: e.p, f: F }, wl.offsetWidth), mt = c.style.marginTop; for (const t of l.css.split(';')) { const i = t.indexOf(':'); c.style.setProperty(t.slice(0, i), t.slice(i + 1)); } c.style.marginTop = mt; }
      else { const at = (v, d, r) => r > 1 ? Math.round(Math.max(0, Math.min(100, v - d / r * 100)) * 10) / 10 : v; f[2] = at(w0, dx, rx); f[3] = at(h0, dy, ry); img.style.cssText = imSt(f); }
    };
    const end = m => { removeEventListener('pointermove', go); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); if (!on) return; zClick = performance.now(); if (!root || !S.D) return; wl.classList.remove('rzing'); c.classList.remove('rz'); im.classList.remove('on');
      const e1 = S.D.ev.find(x => x.id === id); if (!e1 || m.type !== 'pointerup') return fPaint(id); e1.f = F; if (rs) { delete e1.z; fPaint(id); } fSave(id); };
    addEventListener('pointermove', go); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  }
  function zZoom(b) {
    const im = b.closest('.im'), id = b.closest('.a-fr').dataset.id, e = S.D.ev.find(x => x.id === id); if (!e) return; const f = [...fOf(e, im.dataset.lb)]; f[4] = Math.max(100, Math.min(400, Math.round(f[4] * (b.dataset.zm > 0 ? 1.15 : 1 / 1.15)))); if (f[4] < 106) f[4] = 100;
    e.f = { ...(e.f || {}), [im.dataset.lb]: f }; im.querySelector('img').style.cssText = imSt(f); fSave(id);
  }
  function evMenu(btn) {
    const e = S.D.ev.find(x => x.id === btn.dataset.ev), old = root.querySelector('.a-mm'); if (old) { old.remove(); if (old.dataset.id === e.id) return; }
    const m = document.createElement('div'); m.className = 'a-mm'; m.dataset.id = e.id; m.innerHTML = '<button type="button" data-ed>고치기</button>' + ((e.f || zOf(e)) && zoOk() ? '<button type="button" data-zr>사진 처음대로</button>' : '') + '<button type="button" class="del" data-del>지우기</button>'; btn.after(m);
    m.addEventListener('click', async ev => { ev.stopPropagation(); m.remove(); if ('ed' in ev.target.dataset) return evDlg(e); if ('zr' in ev.target.dataset) { delete e.f; delete e.z; fPaint(e.id); return fSave(e.id, true); } if ('del' in ev.target.dataset) { if (!await window.JamUI.confirm(`「${e.t}」을 연표에서 지울까요?\n붙인 사진도 같이 지워져요.`, { ok: '지우기', danger: true })) return; try { S.D.ev = (await call('POST', '/api/album/evdel', { y: S.y, id: e.id })).ev; draw(true); } catch (x) { window.JamUI.alert(x.message); } } });
  }
  function stDlg() {
    const A = stats(), O = S.D.st, d = openDlg(`<div class="a-dlg" role="dialog" aria-modal="true" aria-label="숫자 적기">${dHead('숫자 네 장 적기')}<p class="hp">숫자 칸을 비우면 연표에서 자동으로 세요.</p>${A.map((a, i) => { const s = O[i] || {}; return `<div class="a-srw" data-i="${i}"><input name="t" maxlength="14" value="${esc(s.t || a.t)}" aria-label="이름"><input name="n" maxlength="8" value="${esc(s.n || '')}" placeholder="자동" aria-label="숫자"><input name="u" maxlength="4" value="${esc(s.u || a.u)}" aria-label="단위"><input name="d" maxlength="40" value="${esc(s.d || '')}" placeholder="한 줄 설명" aria-label="설명"></div>`; }).join('')}<p class="er" hidden></p><div class="wb"><small></small><button type="button" class="a-ab" data-x>취소</button><button type="button" class="a-ab pri" data-save>저장</button></div></div>`);
    d.querySelector('[data-save]').addEventListener('click', async ev => { const b = ev.target; busy(b, true, '저장 중'); try { await save('st', [...d.querySelectorAll('.a-srw')].map(r => { const g = k => r.querySelector(`[name="${k}"]`).value.trim(); return { t: g('t'), n: g('n'), u: g('u'), d: g('d') }; })); closeDlg(); } catch (x) { busy(b, false, '저장'); err(d, x.message); } });
  }

  /* 시트 탭 통째로 붙여넣기 → 필요한 칸만 읽어 집계 (다른 칸은 이 브라우저 밖으로 안 나감) */
  function tsv(t) { const R = []; let r = [], c = '', q = false; t = t.replace(/\r\n?/g, '\n'); for (let i = 0; i < t.length; i++) { const h = t[i]; if (q) { if (h === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += h; } else if (h === '"' && c === '') q = true; else if (h === '\t') { r.push(c); c = ''; } else if (h === '\n') { r.push(c); R.push(r); r = []; c = ''; } else c += h; } if (c || r.length) { r.push(c); R.push(r); } return R.filter(x => x.some(y => y.trim())); }
  function readSheet(text) {
    const R = tsv(text), hi = R.findIndex(r => r.some(c => c.trim() === '질문') || r.some(c => c.trim() === '받는 사람')); if (hi < 0) throw new Error('제목 줄(질문 · 받는 사람)을 못 찾았어요. 시트 탭 전체를 복사해 주세요.');
    const H = R[hi].map(c => c.trim()), B = R.slice(hi + 1), at = n => H.indexOf(n); if (H.some(h => /전화|전번|휴대폰|편의점|주소/.test(h))) throw new Error('주소 · 전화번호가 있는 시트는 넣을 수 없어요.');
    let drop = 0; const g = (r, i) => (r[i] || '').trim(), ok = t => { if (PHONE.test(t)) { drop++; return false; } return true; }, who = at('제출 시각') < 0 ? 0 : new Set(B.map(r => g(r, at('제출 시각'))).filter(Boolean)).size;
    if (at('받는 사람') >= 0 && at('메시지') >= 0) { const M = new Map(); B.forEach(r => { const to = g(r, at('받는 사람')), m = g(r, at('메시지')); if (!to || !m || !ok(m)) return; if (!M.has(to)) M.set(to, []); M.get(to).push(m); }); return { k: 'rp', drop, who, v: [...M].map(([to, m]) => ({ to, m })).sort((a, b) => a.to.localeCompare(b.to, 'ko')) }; }
    const Q = new Map(), add = (r, f) => { const q = g(r, at('질문')); if (!q) return; const no = +g(r, at('번호')) || 999; if (!Q.has(q)) Q.set(q, { q, no, x: f() }); return Q.get(q).x; };
    if (at('선택') >= 0) { B.forEach(r => { const w = g(r, at('선택')); if (!w) return; const m = add(r, () => new Map()); if (!m) return; if (!m.has(w)) m.set(w, { w, v: 0, c: [] }); const e = m.get(w); e.v++; const c = at('코멘트') < 0 ? '' : g(r, at('코멘트')); if (c && ok(c)) e.c.push(c); });
      return { k: 'aw', drop, who, v: [...Q.values()].sort((a, b) => a.no - b.no).map(x => ({ q: x.q, r: [...x.x.values()].sort((a, b) => b.v - a.v).slice(0, 12) })) }; }
    if (at('답변') >= 0) { B.forEach(r => { const a = g(r, at('답변')); if (!a || !ok(a)) return; const L = add(r, () => []); if (L) L.push(a); }); return { k: 'lk', drop, who, v: [...Q.values()].sort((a, b) => a.no - b.no).map(x => ({ q: x.q, a: x.x })) }; }
    throw new Error('「선택」이나 「답변」 칸을 못 찾았어요.');
  }
  function pasteDlg(rp) {
    const d = openDlg(`<div class="a-dlg" role="dialog" aria-modal="true" aria-label="시트 붙여넣기">${dHead(rp ? '롤링페이퍼 붙여넣기' : '앙케이트 붙여넣기')}<ol class="stp">${rp ? '<li>시트에서 <b>롤링페이퍼</b> 탭을 열어요.</li>' : '<li>시트에서 <b>사랑의작대기</b> 탭을 열어요. (올해돌아보기 탭은 그다음에 한 번 더)</li>'}<li><b>Ctrl+A</b> 로 전부 고르고 <b>Ctrl+C</b> 로 복사해요.</li><li>아래 칸을 누르고 <b>Ctrl+V</b> 로 붙여넣어요. 저절로 집계돼요.</li></ol>
      <textarea class="ta" rows="4" placeholder="여기에 붙여넣기" aria-label="시트 내용"></textarea><div class="pv" hidden></div><p class="hp">나중에 답변이 더 들어오면 다시 붙여넣으면 돼요. 새로 붙인 것으로 바뀌어요.<br>저장하면 <b>앨범을 볼 수 있는 계정 모두</b>에게 보여요. 관리 화면의 권한 표에서 좁힐 수 있어요.</p>
      <p class="er" hidden></p><div class="wb"><label class="a-ab a-file">파일로 한 번에 넣기<input type="file" accept=".json,application/json" hidden></label><button type="button" class="a-ab" data-x>취소</button><button type="button" class="a-ab pri" data-save disabled>저장</button></div></div>`);
    d.querySelector('.a-file input').addEventListener('change', async ev => { const f = ev.target.files[0]; ev.target.value = ''; if (!f) return; err(d);
      try { let j; try { j = JSON.parse(await f.text()); } catch (e) { j = null; } if (!j || j.album !== 1 || !(j.sv || j.rp)) throw new Error('앨범용 파일이 아니에요.'); if (j.y !== S.y) throw new Error(`${j.y}년 파일이에요. ${j.y}년 앨범을 열고 넣어 주세요.`);
        const has = S.D.sv && ((S.D.sv.aw || []).length || (S.D.sv.lk || []).length) || (S.D.rp || []).length, n = (j.rp || []).reduce((a, x) => a + x.m.length, 0);
        if (!await window.JamUI.confirm(`앙케이트 ${((j.sv || {}).aw || []).length}문항, 한마디 모음 ${((j.sv || {}).lk || []).length}문항, 쪽지 ${n}장을 넣을까요?${has ? '\n지금 들어 있는 앙케이트와 쪽지는 새 것으로 바뀌어요.' : ''}`, { ok: '넣기' })) return;
        if (j.sv) await saveSv(j.sv); if (j.rp) await save('rp', j.rp); closeDlg(); } catch (e) { err(d, e.message); } });
    const ta = d.querySelector('.ta'), pv = d.querySelector('.pv'), b = d.querySelector('[data-save]'); let X = null; ta.focus();
    ta.addEventListener('input', () => { X = null; b.disabled = true; pv.hidden = true; err(d); if (!ta.value.trim()) return; try { X = readSheet(ta.value); if (rp !== (X.k === 'rp')) { const m = rp ? '이건 앙케이트 시트예요. 롤링페이퍼 탭을 복사해 주세요.' : '이건 롤링페이퍼 시트예요. 앙케이트 탭을 복사해 주세요.'; X = null; throw new Error(m); } if (!X.v.length) { X = null; throw new Error('읽을 내용이 없어요.'); }
      pv.hidden = false; pv.innerHTML = `<b>${X.k === 'rp' ? `롤링페이퍼 · 받는 분 ${X.v.length}명 · 쪽지 ${X.v.reduce((a, x) => a + x.m.length, 0)}장` : X.k === 'aw' ? `사랑의 작대기 · ${X.v.length}문항` : `한마디 모음 · ${X.v.length}문항`}${X.who ? ` · ${X.who}명 참여` : ''}</b>${X.drop ? `<span>전화번호처럼 보이는 글 ${X.drop}개는 뺐어요</span>` : ''}`; b.disabled = false; } catch (e) { err(d, e.message); } });
    b.addEventListener('click', async () => { busy(b, true, '저장 중'); try { if (X.k === 'rp') await save('rp', X.v); else { const o = S.D.sv || {}, hid = new Set([...(o.aw || []), ...(o.lk || [])].filter(x => x.h).map(x => x.q)); X.v.forEach(x => { if (hid.has(x.q)) x.h = 1; }); await saveSv({ n: Math.max(X.who, 0) || o.n || 0, aw: X.k === 'aw' ? X.v : o.aw || [], lk: X.k === 'lk' ? X.v : o.lk || [] }); } closeDlg(); } catch (e) { busy(b, false, '저장'); err(d, e.message); } });
  }
  function awDlg(i) {
    const a = S.D.sv.aw[i], d = openDlg(`<div class="a-dlg" role="dialog" aria-modal="true" aria-label="${esc(a.q)}">${dHead(esc(a.q))}${a.r.map((e, k) => `<div class="rk"><span class="a-pill">${1 + a.r.findIndex(x => x.v === e.v)}위</span><b>${esc(e.w)}</b><em>${e.v}표</em></div>${e.c.length ? `<div class="cs">${e.c.map((c, j) => `<p>${br(c)}${can('edit') ? `<button type="button" data-cx="${k}.${j}" aria-label="이 코멘트 빼기">×</button>` : ''}</p>`).join('')}</div>` : ''}`).join('')}</div>`);
    d.addEventListener('click', async ev => { const b = ev.target.closest('[data-cx]'); if (!b) return; if (!await window.JamUI.confirm('이 코멘트를 뺄까요?', { ok: '빼기', danger: true })) return; const [k, j] = b.dataset.cx.split('.').map(Number), v = JSON.parse(JSON.stringify(S.D.sv)); v.aw[i].r[k].c.splice(j, 1); try { await save('sv', v); awDlg(i); } catch (e) { window.JamUI.alert(e.message); } });
  }
  const picUrl = p => /^(art|x):/.test(p) ? Promise.resolve(`./assets/raids/${ART[p.split(':')[1]]}.webp`) : loadPic(p);
  /* 종이 한 장이 말려 넘어가는 움직임: 사진을 세로로 잘게 나눠 이어 붙이고 조각마다 조금씩 더 꺾음
   * back = false: 보던 사진이 왼쪽으로 넘어감 · true: 앞 사진이 왼쪽에서 넘어와 덮음 */
  function turnPage(box, src, w, h, back, done) {
    const N = 24, sw = w / N, wrap = document.createElement('div'), P = []; wrap.className = 'a-tn'; wrap.style.cssText = `width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px`; wrap.innerHTML = '<div class="in"></div>';
    for (let k = 0; k < N; k++) { const e = document.createElement('div'); e.className = 'pg'; e.style.cssText = `width:${sw + (k < N - 1 ? 1 : 0)}px;background-size:${w - 20}px ${h - 20}px;background-position:${10 - k * sw}px 10px`; e.style.backgroundImage = `url("${src}")`; e.innerHTML = '<b></b>'; wrap.firstChild.appendChild(e); P.push([e, e.firstChild]); }
    let raf = 0, t0 = 0, over = false; const D = 950;
    const at = q => { const t = back ? 1 - q : q, e = t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t), base = -180 * e, bend = -74 * Math.sin(2 * Math.PI * t) / (N - 1); let a = base;
let x = 0, z = 0; P.forEach(([el, b], k) => { if (k) a += bend; const r = a * Math.PI / 180, bk = Math.cos(r) < 0; el.style.transform = `translate3d(${x.toFixed(2)}px,0,${z.toFixed(2)}px) rotateY(${a.toFixed(3)}deg)`; el.classList.toggle('bk', bk); b.style.opacity = ((bk ? .1 : 0) + .4 * Math.abs(Math.sin(r))).toFixed(3); x += sw * Math.cos(r); z -= sw * Math.sin(r); });
      wrap.style.opacity = t > .74 ? Math.max(0, (1 - t) / .26).toFixed(3) : 1; return t; };
    const end = () => { if (over) return; over = true; cancelAnimationFrame(raf); wrap.remove(); done(); };
    const step = n => { t0 = t0 || n; const q = Math.min(1, (n - t0) / D), t = at(q); box.style.setProperty('--dk', (.5 * (1 - Math.min(1, t * 1.25))).toFixed(3)); if (q < 1 && wrap.isConnected) raf = requestAnimationFrame(step); else end(); };
    at(0); box.appendChild(wrap); raf = requestAnimationFrame(step); return end;
  }
  /* 크게 볼 때 찍는 날짜: 사진에 같이 그려 넣어서 종이를 넘길 때도 붙어 다님 */
  const timeOf = p => (S.D.ev.find(e => e.pt && e.pt[p]) || { pt: {} }).pt[p] || (S.D.pb.find(x => x.p === p) || {}).t || '';
  async function stampUrl(src, t) {
    const m = new Image(); m.src = src; await m.decode(); const w = m.naturalWidth, h = m.naturalHeight, k = Math.min(1, Math.min(1180, host.clientWidth * .92 - 20) / w, (host.clientHeight * .78 - 20) / h), z = Math.round(Math.max(15, Math.min(28, Math.max(w * .026, h * .03) * k)) / k), c = document.createElement('canvas'), g = c.getContext('2d'), font = `700 ${z}px ${getComputedStyle(root).getPropertyValue('--cam').trim() || 'monospace'}`; // 화면에 보일 때 15~28px
    const tx = new DOMParser().parseFromString(stamp(t), 'text/html').body.textContent; try { await document.fonts.load(font, tx); } catch (e) {}
    c.width = w; c.height = h; g.drawImage(m, 0, 0); g.font = font; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; try { g.letterSpacing = `${(z / 15).toFixed(1)}px`; } catch (e) {} g.fillStyle = '#ffa948';
    for (const [q, b] of [['rgba(255,120,20,.65)', .53], ['rgba(50,16,0,.9)', .2], ['rgba(50,16,0,1)', .13]]) { g.shadowColor = q; g.shadowBlur = z * b * 2; g.fillText(tx, w - z * 1.1, h - z * 1.05); }
    return new Promise((ok, no) => c.toBlob(b => b ? ok(URL.createObjectURL(b)) : no(new Error('stamp')), 'image/jpeg', .93));
  }
  function lightbox(id) {
    let L = book(evs()); if (!L.some(x => x.p === id)) L = book(); let i = L.findIndex(x => x.p === id), fin = null, tick = 0; if (i < 0) return;
    const d = openDlg(`<figure class="a-lb"><div class="a-fl"></div><figcaption></figcaption></figure>${L.length > 1 ? '<button type="button" class="nv l" data-n="-1" aria-label="앞 사진">‹</button><button type="button" class="nv r" data-n="1" aria-label="다음 사진">›</button>' : ''}<button type="button" class="nv x" data-x aria-label="닫기">×</button>`, 'lb'), box = d.querySelector('.a-fl'), cap = d.querySelector('figcaption');
    const ST = new Map(), big = p => { if (!ST.has(p)) ST.set(p, picUrl(p).then(u => { const t = timeOf(p); return t ? stampUrl(u, t).catch(() => u) : u; }).catch(e => { ST.delete(p); throw e; })); return ST.get(p); };
    const near = () => [1, -1].forEach(n => big(L[(i + n + L.length) % L.length].p).catch(() => {}));
    const words = () => { const x = L[i], ed = x.own && can('edit'); cap.innerHTML = ed ? `<input maxlength="40" value="${esc(x.c)}" placeholder="사진에 한 줄 적기" aria-label="사진 설명"><button type="button" class="a-ab pri" data-cs>저장</button><button type="button" class="a-ab" data-pr>빼기</button>` : `<span>${esc(x.c)}</span>`; cap.classList.remove('go'); void cap.offsetWidth; cap.classList.add('go'); };
    const img = async p => { const m = new Image(); m.className = 'a-im on'; m.alt = L[i].c; m.draggable = false; try { m.src = await big(p); await m.decode(); } catch (e) { m.alt = '사진을 못 받았어요'; } return m; };
    const show = async n => { // n: 0 처음 · 1 다음 · -1 앞
      const my = ++tick, m = await img(L[i].p); if (my !== tick || !d.isConnected) return; if (fin) fin();
      const old = box.querySelector('.a-im'); if (!n || !old || calm() || !old.offsetWidth) { box.replaceChildren(m); words(); return near(); }
      const src = old.src, w = old.offsetWidth, h = old.offsetHeight; words(); box.replaceChildren(m); const nw = m.offsetWidth, nh = m.offsetHeight;
      if (n > 0) { box.classList.add('un'); fin = turnPage(box, src, w, h, false, () => { fin = null; box.classList.remove('un'); }); }
      else { m.style.visibility = 'hidden'; old.classList.add('ud'); box.classList.add('un'); box.prepend(old); fin = turnPage(box, m.src, nw, nh, true, () => { fin = null; old.remove(); old.classList.remove('ud'); m.style.visibility = ''; box.classList.remove('un'); }); }
      near(); };
    const mv = n => { if (L.length < 2) return; i = (i + n + L.length) % L.length; show(n); };
    show(0);
    d.addEventListener('click', async ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.n) mv(+b.dataset.n);
      try { if ('cs' in b.dataset) { const c = d.querySelector('input').value.trim(); await save('pb', S.D.pb.map(x => x.p === L[i].p ? { ...x, c } : x)); closeDlg(); }
        if ('pr' in b.dataset && await window.JamUI.confirm('이 사진을 뺄까요?', { ok: '빼기', danger: true })) { await save('pb', S.D.pb.filter(x => x.p !== L[i].p)); closeDlg(); } } catch (e) { window.JamUI.alert(e.message); } });
    let sx = null; box.addEventListener('pointerdown', ev => { sx = ev.clientX; }); d.addEventListener('pointerup', ev => { if (sx == null) return; const m = ev.clientX - sx; sx = null; if (Math.abs(m) > 45) mv(m < 0 ? 1 : -1); }); // 밀어서 넘기기
    d.tabIndex = -1; d.focus(); d.addEventListener('keydown', ev => { if (ev.target.tagName === 'INPUT') return; if (ev.key === 'ArrowLeft') mv(-1); if (ev.key === 'ArrowRight') mv(1); });
  }
  /* 첫 장 사진 고르기: 새로 올리거나, 올해 돌아보기에 붙인 사진에서 고름 */
  function covDlg(n) {
    const x0 = cov(n), E = []; S.D.ev.forEach(e => (e.p || []).forEach(p => { if (!E.some(q => q.p === p)) E.push({ p, t: e.t }); })); let P = x0 ? x0.p : '', mine = x0 && !E.some(q => q.p === x0.p) ? x0.p : '', up = 0; const T = tagOk(), PT = x0 ? { [x0.p]: x0.t } : {}, PW = {}, evT = p => (S.D.ev.find(e => e.pt && e.pt[p]) || { pt: {} }).pt[p] || '';
    const d = openDlg(`<div class="a-dlg" role="dialog" aria-modal="true" aria-label="첫 장 사진 고르기">${dHead(n === 1 ? '첫 장 큰 사진 고르기' : '첫 장 작은 사진 고르기')}
      <div class="wf"><span>새 사진 올리기</span><div class="wd"></div></div>${E.length ? '<div class="wf"><span>올해 돌아보기에 붙인 사진에서 고르기</span><div class="a-pk"></div></div>' : ''}<div class="wf"><div class="a-pt"></div></div>
      <label class="wf"><span>사진 아래 한 줄 <em>안 적어도 돼요</em></span><input name="c" maxlength="36" value="${esc(x0 ? x0.c : '')}" placeholder="비워 두면 사진만 붙어요"></label>
      <p class="er" hidden></p><div class="wb">${x0 ? '<button type="button" class="a-ab" data-off>사진 빼기</button>' : '<small></small>'}<button type="button" class="a-ab" data-x>취소</button><button type="button" class="a-ab pri" data-save>저장</button></div></div>`);
    const zone = d.querySelector('.wd'), pk = d.querySelector('.a-pk');
    const dp = () => { zone.innerHTML = (mine ? `<button type="button" class="th" data-pk="${esc(mine)}" aria-pressed="${P === mine}" aria-label="올린 사진">${pic(mine)}</button>` : '') + `<label class="dz"><input type="file" accept="image/*" hidden>${up ? '사진을 붙이는 중이에요…' : '끌어다 놓거나 눌러서 고르세요'}</label>`; zone.querySelectorAll('img[data-ph]').forEach(fillPic); if (pk) pk.querySelectorAll('[data-pk]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pk === P)); if (T) { if (P && PT[P] === undefined) PT[P] = evT(P); const z = d.querySelector('.a-pt'); z.innerHTML = ptRows(P ? [P] : [], PT, PW); z.querySelectorAll('img[data-ph]').forEach(fillPic); } };
    if (pk) { pk.innerHTML = E.map(q => `<button type="button" class="th" data-pk="${esc(q.p)}" aria-pressed="false" aria-label="${esc(q.t)}">${pic(q.p, q.t)}</button>`).join(''); pk.querySelectorAll('img[data-ph]').forEach(fillPic); } dp();
    const add = async fs => { const f = [...fs].find(q => /^image\//.test(q.type)); if (!f || up) return; err(d); up = 1; dp(); try { P = mine = await upload(f); const s = SHOT.get(P); PT[P] = s.t; PW[P] = s.w; } catch (x) { err(d, x.message); } up = 0; dp(); };
    const put = async (b, x) => { busy(b, true); try { await save('pb', [...S.D.pb.filter(q => covOf(q) !== n), ...(x ? [x] : [])]); closeDlg(); } catch (e) { busy(b, false); err(d, e.message); } };
    d.addEventListener('input', ev => ptIn(ev.target, PT));
    d.addEventListener('change', ev => { if (ev.target.type === 'file') add(ev.target.files); }); d.addEventListener('dragover', ev => { ev.preventDefault(); zone.classList.add('ov'); }); d.addEventListener('dragleave', () => zone.classList.remove('ov')); d.addEventListener('drop', ev => { ev.preventDefault(); zone.classList.remove('ov'); add(ev.dataTransfer.files); });
    d.addEventListener('paste', ev => { if (ev.clipboardData.files.length) { ev.preventDefault(); add(ev.clipboardData.files); } });
    d.addEventListener('click', ev => { const t = ev.target.closest('button'); if (!t) return; if (t.dataset.pk) { P = t.dataset.pk; dp(); } if ('off' in t.dataset) put(t, null);
      if ('save' in t.dataset) { if (up) return err(d, '사진이 다 올라간 뒤에 저장해 주세요'); if (!P) return err(d, '사진을 골라 주세요'); put(t, { p: P, c: `@${n} ${d.querySelector('[name="c"]').value.trim()}`.trim(), t: PT[P] || '' }); } });
  }

  /* QR 로 들어왔을 때: 그 자리로 바로 · 위쪽 사진과 글꼴이 늦게 떠서 밀리면 다시 맞춤 (보는 사람이 움직이면 그만) */
  function jump(k) {
    const h = host, EV = ['wheel', 'touchmove', 'keydown', 'pointerdown']; let live = true; const stop = e => { if (e && e.target.closest && e.target.closest('.a-dlg')) return; live = false; EV.forEach(n => h.removeEventListener(n, stop)); };
    const at = () => { const el = live && host === h && root.querySelector('#jal-' + k); if (el) h.scrollTop += el.getBoundingClientRect().top - h.getBoundingClientRect().top + 6; };
    EV.forEach(n => h.addEventListener(n, stop, { passive: true })); at(); [150, 500, 1100, 2000, 3500].forEach(t => setTimeout(at, t)); setTimeout(stop, 3600);
  }
  /* ---------- 왼쪽 목차 ---------- */
  const navH = () => `<nav class="a-nav" aria-label="앨범 목차"><div class="pn"><button type="button" class="hd" aria-label="목차 열기">목<br>차</button><div class="ls">${SECS.map(s => `<button type="button" class="${s[2] ? 'sub' : ''}" data-sec="${s[0]}">${s[1]}</button>`).join('')}</div></div></nav>`;
  function goSec(k) { const el = root.querySelector('#jal-' + k) || root.querySelector('#jal-' + k.slice(0, 2)); if (!el) return; host.scrollTo({ top: k === 's0' ? 0 : host.scrollTop + el.getBoundingClientRect().top - host.getBoundingClientRect().top + 6, behavior: calm() ? 'auto' : 'smooth' }); }
  function spy() { if (!host) return; let on = 's0'; for (const s of SECS) { const el = root.querySelector('#jal-' + s[0]); if (el && el.getBoundingClientRect().top < 120) on = s[0]; } if (host.scrollTop + host.clientHeight > host.scrollHeight - 40 && root.querySelector('#jal-s4')) on = 's4';
    host.querySelectorAll('.a-nav [data-sec]').forEach(b => b.classList.toggle('on', b.dataset.sec === on)); }

  /* ---------- 눈: 화면 전체에 내리고, 누르면 퐁 ---------- */
  function snow(cv) {
    const g = cv.getContext('2d'), slow = calm(), R = (a, b) => a + (b - a) * Math.random(); let W = 0, H = 0, F = [], P = [], raf = 0, last = 0, sc = host.scrollTop, dpr = 1, spr = [], fa = 1; // fa: 글이 있는 쪽에서는 더 옅게
    const SK = ['M24 5 L24.4 43 M7.6 14.4 L40.6 33.4 M40.4 14.2 L7.8 33.8 M24 12 L19.4 7.4 M24.2 12 L29 7.6 M24.2 36 L19.2 40.6 M24.4 36 L29.2 40.8 M13.6 17.8 L7.2 19 M13.4 17.6 L12.8 11 M34.6 30 L41 28.6 M34.8 30.2 L35.6 36.8 M34.4 17.6 L35.2 11 M34.6 17.8 L41 19.2 M13.6 30.2 L7 28.8 M13.4 30.4 L13 37', 'M24 7 L23.6 41 M8.8 15.8 L39.4 32.6 M39.6 15.4 L9 32.4', 'M24 6 L24 42 M6.4 24.4 L41.8 23.6 M11.6 11.8 L36.6 36.4 M36.4 11.6 L11.4 36.6'];
    const mkSpr = () => { spr = SK.map((d, k) => { const c = document.createElement('canvas'), z = 48 * dpr; c.width = c.height = z; const x = c.getContext('2d'); x.scale(dpr, dpr); x.lineCap = 'round'; x.strokeStyle = '#eef1ec'; x.lineWidth = 2; x.stroke(new Path2D(d)); x.globalCompositeOperation = 'destination-out'; x.lineWidth = .8; for (let i = 0; i < 26; i++) { x.globalAlpha = R(.25, .7); const a = R(2, 46), b = R(2, 46); x.beginPath(); x.moveTo(a, b); x.lineTo(a + R(2, 7), b - R(1, 5)); x.stroke(); } return c; }); }; // 연필이 종이 결에 걸린 자국
    const born = (f, top) => { const t = Math.random(); f.k = t < .28 ? 2 : t < .95 ? 1 : 0; f.r = f.k === 2 ? R(7, 12) : f.k === 1 ? R(1.5, 3.5) : R(8, 13); f.z = f.k === 2 ? R(.8, 1.15) : f.k === 1 ? R(.45, 1) : R(1.2, 1.5); f.x = R(-20, W + 20); f.y = top ? R(-60, -15) : R(-20, H); f.vy = R(20, 40) * f.z * (slow ? .3 : 1); f.sw = R(8, 26); f.sp = R(.35, .9); f.ph = R(0, 7); f.a = R(0, 7); f.va = R(-.7, .7); f.o = f.k === 0 ? R(.06, .13) : R(.5, .85); f.s = (Math.random() * 3) | 0; return f; };
    const size = () => { dpr = Math.min(1.5, devicePixelRatio || 1); W = host.clientWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; mkSpr(); const n = Math.round(Math.min(62, Math.max(18, W * H / 28000)) * (slow ? .5 : 1)); while (F.length < n) F.push(born({}, false)); F.length = n; };
    const xy = f => f.x + Math.sin(f.ph) * f.sw;
    function step(t) { raf = requestAnimationFrame(step); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; const s1 = host.scrollTop, ds = (s1 - sc) * .35; sc = s1; fa += ((s1 < H * .55 ? 1 : .5) - fa) * Math.min(1, dt * 3); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      for (const f of F) { f.y += f.vy * dt - ds * f.z; f.ph += f.sp * dt; f.a += f.va * dt; if (f.y > H + 24) born(f, true); else if (f.y < -90) { f.y = H + 10; f.x = R(0, W); } const x = xy(f); g.globalAlpha = f.o * fa;
        if (f.k === 2) { g.save(); g.translate(x, f.y); g.rotate(f.a); const q = f.r * 1.26; g.drawImage(spr[f.s], -q, -q, q * 2, q * 2); g.restore(); }
        else if (f.k === 1) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, f.y, f.r, 0, 7); g.fill(); }
        else { const h = g.createRadialGradient(x, f.y, 0, x, f.y, f.r); h.addColorStop(0, 'rgba(255,255,255,1)'); h.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = h; g.beginPath(); g.arc(x, f.y, f.r, 0, 7); g.fill(); } }
      for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; const u = p.t / p.l; if (u >= 1) { P.splice(i, 1); continue; }
        if (p.k === 'ring') { g.globalAlpha = (1 - u) * .9; g.strokeStyle = '#fff'; g.lineWidth = 3 * (1 - u) + .5; g.beginPath(); g.arc(p.x, p.y, p.r * (1 + u * 2.6), 0, 7); g.stroke(); }
        else if (p.k === 'tx') { g.globalAlpha = 1 - u * u; g.font = '40px "Nanum Pen Script","Gaegu",cursive'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(20,24,26,.8)'; const y = p.y - 16 - 26 * u; g.strokeText('퐁!', p.x, y); g.fillStyle = '#fff'; g.fillText('퐁!', p.x, y); }
        else { p.vy += 150 * dt; p.vx *= .985; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = 1 - u; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * (1 - u * .5), 0, 7); g.fill(); } }
      g.globalAlpha = 1; }
    const hit = (x, y) => { let b = null, bd = 1e9; for (const f of F) { if (f.k === 0) continue; const d = Math.hypot(xy(f) - x, f.y - y); if (d < Math.max(17, f.r + 9) && d < bd) { bd = d; b = f; } } return b; };
    const pop = f => { const x = xy(f), y = f.y, n = f.k === 2 ? 26 : 18, C = ['#fff', '#dff0ff', '#bfe0ff', '#fff']; P.push({ k: 'ring', x, y, r: f.r + 6, t: 0, l: .5 }, { k: 'ring', x, y, r: f.r * .5 + 2, t: 0, l: .38 }, { k: 'tx', x, y, t: 0, l: .8 }); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R(-.2, .2), v = R(80, 240) * (slow ? .4 : 1); P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, r: R(2, 5.2), t: 0, l: R(.55, 1.1), c: C[i % 4] }); } born(f, true); };
    const busyEl = t => t.closest && t.closest('button,a,input,textarea,label,[role="button"],[data-lb]');
    const down = ev => { if (ev.button || busyEl(ev.target)) return; const r = host.getBoundingClientRect(), f = hit(ev.clientX - r.left, ev.clientY - r.top); if (f) { ev.preventDefault(); pop(f); } };
    let mt = 0; const move = ev => { if (ev.timeStamp - mt < 60 || ev.pointerType === 'touch') return; mt = ev.timeStamp; const r = host.getBoundingClientRect(); host.classList.toggle('a-hit', !busyEl(ev.target) && !!hit(ev.clientX - r.left, ev.clientY - r.top)); };
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(step); } };
    size(); vis(); addEventListener('resize', size); document.addEventListener('visibilitychange', vis); host.addEventListener('pointerdown', down); host.addEventListener('pointermove', move);
    cv._f = () => F.filter(f => f.k).map(f => [xy(f), f.y]); cv._p = () => P.length; // 점검용
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); document.removeEventListener('visibilitychange', vis); host.removeEventListener('pointerdown', down); host.removeEventListener('pointermove', move); host.classList.remove('a-hit'); };
  }

  /* ---------- 누르기 ---------- */
  function onClick(ev) {
    if (performance.now() - zClick < 60) { zClick = 0; return; } const zb = ev.target.closest('[data-zm]'); if (zb) return zZoom(zb); const so = ev.target.closest('[data-so]'); if (so) return soTap(so); if (ev.target.closest('.a-rz')) return;
    const t = ev.target.closest('[data-hide],[data-ev],[data-a],[data-y],[data-sec],[data-who],[data-big],[data-mem],[data-cv],[data-lb],[data-aw],.a-nav .hd'); const mm = root.querySelector('.a-mm'); if (mm && !ev.target.closest('.a-more')) mm.remove(); if (!t) return; const d = t.dataset;
    if (t.classList.contains('hd')) return t.closest('.a-nav').classList.toggle('open');
    if (d.sec) { const n = host.querySelector('.a-nav'); n.classList.remove('open'); return goSec(d.sec); }
    if (d.hide) { const [k, i] = d.hide.split('.'), v = JSON.parse(JSON.stringify(S.D.sv)); v[k][i].h = v[k][i].h ? 0 : 1; t.disabled = true; return save('sv', v).catch(e => window.JamUI.alert(e.message)); }
    if (d.ev) return evMenu(t);
    if (d.y) return +d.y === S.y && !S.err ? null : load(+d.y);
    if (d.big) { S.big = d.big === 't' ? !S.big : d.big === '1'; try { localStorage.setItem(LV, S.big ? '1' : '0'); } catch (e) {} rewall(true); return; } if (d.mem !== undefined) { S.mem = S.mem === d.mem ? '' : d.mem; return rewall(); } if (d.cv) return covDlg(+d.cv); if (d.lb) return lightbox(d.lb); if (d.aw) return awDlg(+d.aw);
    if (d.who) { S.who = +d.who; root.querySelector('#jal-rp').innerHTML = sheetH(); return; }
    if (d.a === 'ev') evDlg(); if (d.a === 'st') stDlg(); if (d.a === 'pt') ptDlg(); if (d.a === 'sv') pasteDlg(false); if (d.a === 'rp') pasteDlg(true); if (d.a === 'pb') lightbox(oldPb()[0].p); if (d.a === 'retry') load(S.y); if (d.a === 'demo') demo(); if (d.a === 'undemo') { S.demo = false; S.D = S.keepD; S.who = 0; draw(true); }
  }
  const onKey = ev => { if (/^Arrow(Left|Right)$/.test(ev.key) && ev.target.matches('.a-lv .tk')) { ev.preventDefault(); if ((ev.key === 'ArrowRight') !== S.big) ev.target.click(); return; } if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[role="button"][data-lb],[role="button"][data-aw]')) { ev.preventDefault(); ev.target.click(); } };
  const onScroll = () => { if (!navRaf) navRaf = requestAnimationFrame(() => { navRaf = 0; spy(); }); };
  /* ---------- 같이 보기 (실시간 서버 live/ 의 앨범 방) : 남이 붙인 새 글이 바로 뜨고, 서로의 커서가 보임 ----------
     커서 자리는 화면 좌표가 아니라 「어느 사진 · 쪽지 · 쪽 위의 몇 %」 로 보내서, 폰과 PC 배치가 달라도 같은 것을 가리킴 */
  let lw = null, wake = null;
  const ANC = '[data-id],[data-aw],[data-lk],section[id]', aKey = e => e.dataset.id ? 'e-' + e.dataset.id : e.dataset.aw ? 'a-' + e.dataset.aw : e.dataset.lk ? 'k-' + e.dataset.lk : 's-' + e.id.slice(4);
  const aEl = k => { const v = k.slice(2), q = { e: `[data-id="${window.CSS.escape(v)}"]`, a: `[data-aw="${v}"]`, k: `[data-lk="${v}"]` }[k[0]]; const e = root && (q ? root.querySelector(q) : root.querySelector('#jal-' + window.CSS.escape(v))); return e && k[0] === 's' ? e.querySelector('.a-in') || e : e; };
  function together(el) {
    if (!window.JamRT) return () => {};
    const box = document.createElement('div'); box.className = 'a-cur'; box.setAttribute('aria-hidden', 'true'); el.appendChild(box);
    const C = new Map(); let who = new Map(), me = 0, raf = 0, last = null, sent = 0, tm = 0, re = 0, note = 0, shown = false;
    const people = () => who.size - (who.has(me) ? 1 : 0), ok = () => lw && host && S && S.D && !S.demo && people() > 0 && !document.hidden;
    const drop = c => { const o = C.get(c); if (o) { o.el.remove(); C.delete(c); } };
    function put(p) { // 마지막 자리를 보냄 (움직일 때 1초에 8번까지)
      clearTimeout(tm); if (!last || !ok()) return; const w = 125 - (Date.now() - sent); if (!p && w > 0) { tm = setTimeout(put, w); return; }
      const t = document.elementFromPoint(last[0], last[1]), a = t && root.contains(t) && t.closest(ANC); if (!a) { if (shown) lw.send({ t: 'off' }); shown = false; return; }
      const k = aKey(a), r = (k[0] === 's' ? a.querySelector('.a-in') || a : a).getBoundingClientRect(), f = (v, o, n) => Math.round(Math.max(0, Math.min(1, ((v - o) / n + .5) / 2)) * 10000); if (!r.width || !r.height || !/^[a-z0-9-]{1,40}$/.test(k)) return;
      sent = Date.now(); shown = true; lw.send({ t: 'c', s: k, x: f(last[0], r.left, r.width), y: f(last[1], r.top, r.height), p: p ? 1 : 0 });
    }
    const off = () => { clearTimeout(tm); last = null; if (shown && lw) lw.send({ t: 'off' }); shown = false; };
    const mv = ev => { if (ev.pointerType === 'touch') return; last = [ev.clientX, ev.clientY]; put(); }, sc = () => { if (last) put(); };
    const tap = ev => { const h = ev.pointerType === 'touch'; if (!h && ev.pointerType !== 'mouse') return; const keep = last; last = [ev.clientX, ev.clientY]; put(1); if (h) last = keep; };
    function step() {
      raf = 0; const now = Date.now(), W = innerWidth, H = innerHeight;
      for (const [c, o] of C) {
        const age = now - o.t; if (age > (o.p ? 1800 : 60000)) { drop(c); continue; }
        const a = aEl(o.s), r = a && a.getBoundingClientRect(); if (!r) { o.el.hidden = true; continue; }
        const x = r.left + (o.x / 5000 - .5) * r.width, y = r.top + (o.y / 5000 - .5) * r.height; if (o.fx == null || Math.abs(x - o.fx) + Math.abs(y - o.fy) > 900) { o.fx = x; o.fy = y; } else { o.fx += (x - o.fx) * .3; o.fy += (y - o.fy) * .3; }
        o.el.hidden = x < -20 || y < -20 || x > W || y > H; o.el.style.transform = `translate(${o.fx.toFixed(1)}px,${o.fy.toFixed(1)}px)`; o.el.classList.toggle('zz', !o.p && age > 12000); o.el.classList.toggle('lf', o.fx > W - 120);
      }
      if (C.size) raf = requestAnimationFrame(step);
    }
    function cur(j) {
      const w = who.get(j.c); if (!w || S.demo) return; let o = C.get(j.c); const kind = j.p && !(o && !o.p) ? 1 : 0;
      if (o && o.p !== kind) { drop(j.c); o = null; }
      if (!o) { const e = document.createElement('div'); e.className = kind ? 'tp' : 'mo'; e.style.setProperty('--c', window.JamRT.color(w.i)); e.innerHTML = kind ? '<i></i><b></b>' : '<svg viewBox="0 0 18 20"><path d="M2 1.6v14.2l3.9-3.6 2.7 6 2.9-1.3-2.7-5.9 5.4-.4z"/></svg><b></b>'; e.lastChild.textContent = w.n; box.appendChild(e); o = { el: e, p: kind }; C.set(j.c, o); }
      Object.assign(o, { s: j.s, x: j.x, y: j.y, t: Date.now() }); if (kind) { o.fx = null; const q = o.el.firstChild; q.style.animation = 'none'; void q.offsetWidth; q.style.animation = ''; }
      else if (j.p) { o.el.classList.remove('hit'); void o.el.offsetWidth; o.el.classList.add('hit'); } if (!raf) raf = requestAnimationFrame(step);
    }
    async function fresh2(n) { // 남이 저장함 → 보던 자리 그대로 새 글만
      const y = S.y, my = S; try { const r = await call('GET', '/api/album?y=' + y); if (my !== S || S.y !== y || !S.D) return; if (S.demo) { S.keepD = Object.assign(blank(), r); return; } S.D = Object.assign(blank(), r); draw(true); } catch (e) { return; }
      const q = box.querySelector('.nt') || box.appendChild(Object.assign(document.createElement('div'), { className: 'nt' })); q.textContent = `${n}님이 방금 앨범을 고쳤어요`; clearTimeout(note); note = setTimeout(() => q.remove(), 4000);
    }
    lw = window.JamRT.open('/album', {
      on(j) {
        if (!host) return;
        if (j.t === 'all' || j.t === 'who') { if (j.t === 'all') me = j.me; who = new Map(j.who.map(x => [x.c, x])); for (const c of [...C.keys()]) if (!who.has(c)) drop(c); }
        else if (j.t === 'c') cur(j); else if (j.t === 'off') drop(j.c); else if (j.t === 'new' && S && j.y === S.y) { clearTimeout(re); re = setTimeout(() => fresh2(j.n), 150 + Math.random() * 350); }
      }, down() { who = new Map(); for (const c of [...C.keys()]) drop(c); }
    });
    const vis = () => { if (document.hidden) off(); }; el.addEventListener('pointermove', mv, { passive: true }); el.addEventListener('pointerleave', off); el.addEventListener('scroll', sc, { passive: true }); el.addEventListener('click', tap, true); document.addEventListener('visibilitychange', vis);
    return () => { cancelAnimationFrame(raf); clearTimeout(tm); clearTimeout(re); clearTimeout(note); if (lw) lw.close(); lw = null; el.removeEventListener('pointermove', mv); el.removeEventListener('pointerleave', off); el.removeEventListener('scroll', sc); el.removeEventListener('click', tap, true); document.removeEventListener('visibilitychange', vis); box.remove(); };
  }
  /* 들어오면: 전체화면으로 볼지 한 번 물음 (거절하면 이 탭에서는 다시 안 물음 · 앨범을 나가면 전체화면도 풀림) */
  const FSK = 'jamkeon.albfs', DE = document.documentElement, fsEl = () => document.fullscreenElement || document.webkitFullscreenElement; let fsOn = false;
  const fsNo = v => { try { if (v === undefined) return sessionStorage.getItem(FSK) === '1'; sessionStorage.setItem(FSK, v ? '1' : '0'); } catch (e) {} return false; };
  function askFs() {
    const rq = DE.requestFullscreen || DE.webkitRequestFullscreen; if (!rq || fsEl() || fsNo() || dlg) return;
    const touch = matchMedia('(pointer:coarse)').matches; fsNo(true); // 바깥을 누르거나 Esc 로 닫아도 거절로 침
    const d = openDlg(`<div class="a-dlg sm a-fsq" role="dialog" aria-modal="true" aria-label="전체화면으로 보는걸 추천드려요."><b>전체화면으로 보는걸<br>추천드려요.</b><p class="hp">${touch ? '화면을 위에서 아래로 쓸면' : 'Esc 키를 누르면'} 언제든 돌아와요.</p><div class="wb"><button type="button" class="a-ab" data-x>괜찮아요</button><button type="button" class="a-ab pri" data-fs>전체화면으로 보기</button></div></div>`);
    const y = d.querySelector('[data-fs]'); y.focus({ preventScroll: true });
    y.addEventListener('click', () => { fsNo(false); closeDlg(); try { const r = rq.call(DE); fsOn = true; if (r && r.catch) r.catch(() => { fsOn = false; }); } catch (e) { fsOn = false; } });
  }
  function fsOut() { if (fsOn && fsEl() === DE) { try { const r = (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (r && r.catch) r.catch(() => {}); } catch (e) {} } fsOn = false; }
  const onAuth = () => { if (S && !S.demo && (S.err || !S.D)) load(S.y, true); };

  function mount(el) {
    if (host) unmount(); host = el; inkN = 0; S = fresh(); el.classList.add('jal');
    if (!cssEl) { cssEl = document.createElement('style'); cssEl.id = 'jal-css'; cssEl.textContent = KF + CSS.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[{}])\s*([^{}@]+?)\s*\{/g, (m, a, s) => a + s.split(',').map(x => '.jal ' + x.trim()).join(',') + '{') + OWN; document.head.appendChild(cssEl); }
    el.innerHTML = `<div class="a-root"></div>${navH()}<canvas class="a-snow" aria-hidden="true"></canvas>`; root = el.firstChild;
    io = 'IntersectionObserver' in window ? new IntersectionObserver(E => E.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); fillPic(e.target); } }), { root: el, rootMargin: '500px' }) : null;
    el.addEventListener('click', onClick); el.addEventListener('pointerdown', zDrag); el.addEventListener('keydown', onKey); el.addEventListener('scroll', onScroll, { passive: true }); addEventListener('jam:auth', onAuth);
    stopSnow = snow(el.querySelector('.a-snow')); const want = window.JamAlbumGo; window.JamAlbumGo = null; load(S.y, true).then(() => { if (host !== h0 || !S || !S.D) return; if (want) jump(want); askFs(); }); wake = together(el);
    const h0 = el, go = () => { if (host === h0 && !stopSnd && window.JamCarol) stopSnd = window.JamCarol.mount(el); }; // 캐롤 (album-snd.js)
    if (window.JamCarol) go(); else { const q = document.createElement('script'); q.src = './album-snd.js?v=' + VER; q.onload = go; document.head.appendChild(q); }
  }
  function unmount() { if (!host) return; fFlush(); closeDlg(); fsOut(); if (wake) wake(); wake = null; if (stopSnow) stopSnow(); stopSnow = null; if (stopSnd) stopSnd(); stopSnd = null; if (io) io.disconnect(); io = null; host.removeEventListener('click', onClick); host.removeEventListener('pointerdown', zDrag); host.removeEventListener('keydown', onKey); host.removeEventListener('scroll', onScroll); removeEventListener('jam:auth', onAuth); host.innerHTML = ''; host = root = null; S = null; }
  window.JamAlbum = { mount, unmount, _read: readSheet };
})();
