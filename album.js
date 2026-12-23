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
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }, reseed = n => { seed = n; }, R = (a, b) => a + (b - a) * rnd();
  const SNOWCAP = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='150' height='30' viewBox='0 0 150 30'%3E%3Cpath d='M0 9 C10 3 22 3 34 6 C48 2 62 1 76 5 C92 1 108 2 120 6 C132 3 142 5 150 9 V17 C145 24 139 24 134 18 C128 15 124 21 118 21 C112 21 110 16 103 17 C97 19 97 28 90 28 C83 28 83 18 76 17 C69 16 67 22 61 22 C54 22 53 16 46 17 C40 18 40 25 33 25 C26 25 26 17 19 17 C12 17 9 23 0 17Z' fill='%23fff'/%3E%3Cpath d='M0 17 C9 23 12 17 19 17 C26 17 26 25 33 25 C40 25 40 18 46 17 C53 16 54 22 61 22 C67 22 69 16 76 17 C83 18 83 28 90 28 C97 28 97 19 103 17 C110 16 112 21 118 21 C124 21 128 15 134 18 C139 24 145 24 150 17' fill='none' stroke='%23bcd3ee' stroke-width='1.6'/%3E%3C/svg%3E\")";
  const KF = `@keyframes jalBulb{0%,100%{opacity:1}50%{opacity:.45}}@keyframes jalNx{from{opacity:0;transform:translateX(26px)}}@keyframes jalPv{from{opacity:0;transform:translateX(-26px)}}@keyframes jalNew{0%{transform:scale(.9);opacity:0}60%{transform:scale(1.03)}100%{transform:none;opacity:1}}@keyframes jalUp{from{opacity:0;transform:translateY(14px) scale(.98)}}`;
  // 상자 자체에 거는 규칙 (.jal 을 앞에 안 붙임)
  const OWN = `
.jb.jal{background:#6f97c4;overflow-x:hidden}
.jal{--serif:"Gowun Batang","Noto Serif KR","AppleMyungjo",Batang,serif;--pen:"Nanum Pen Script","Gowun Batang",cursive;--sans:"Pretendard Variable",Pretendard,system-ui,sans-serif;--ink:#2c3346;--paper:#fdfcf7;--red:#b5483e;--sub:#69728a;--navy:#34425e;color:var(--ink);font-family:var(--sans);word-break:keep-all;overflow-wrap:break-word;-webkit-font-smoothing:antialiased}
.jal *{box-sizing:border-box}.jal.a-hit,.jal.a-hit *{cursor:pointer}
.jal.a-dbg{position:fixed;inset:0;z-index:2000;display:grid;place-items:center;padding:30px 16px;overflow:auto;background:rgba(10,20,44,.62);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px)}
.jal.a-dbg.lb{background:rgba(8,14,32,.86);outline:0}
@media(prefers-reduced-motion:reduce){.jal *{animation:none!important;transition:none!important}}`;
  const CSS = `
.a-root{position:relative;overflow:hidden;min-height:100vh;background:radial-gradient(1.4px 1.4px at 22% 30%,#fff,rgba(255,255,255,0)) 0 0/210px 190px,radial-gradient(1.2px 1.2px at 70% 62%,rgba(255,255,255,.8),rgba(255,255,255,0)) 0 0/170px 230px,radial-gradient(900px 520px at 84% 60px,rgba(140,180,240,.34),rgba(140,180,240,0) 70%),linear-gradient(180deg,#101d3d 0,#1b3160 760px,#284a7f 38%,#3d669f 72%,#6f97c4 100%)}
.a-wrap{position:relative;z-index:3;width:min(1120px,calc(100% - 96px));margin:0 auto}
button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-align:inherit}
button:focus-visible{outline:2.5px solid #ffd56b;outline-offset:3px}
[role=button]:focus-visible{outline:2.5px solid #ffd56b;outline-offset:3px}
h1,h2,h3,h4,p,figure{margin:0}
svg.ph{display:block;width:100%;height:100%}
.a-im{display:block;width:100%;height:100%;object-fit:cover;background:#d9e5f3;opacity:.001;transition:opacity .35s}.a-im.on{opacity:1}
.a-snow{position:fixed;left:0;top:0;z-index:40;pointer-events:none}
.a-pen{font-family:var(--pen)}
/* 눈 쌓임 */
.a-cap{position:absolute;z-index:5;left:-3px;right:-3px;top:-11px;height:30px;background:${SNOWCAP} 0 0/150px 30px repeat-x;border-radius:12px 12px 0 0;pointer-events:none;filter:drop-shadow(0 2px 2px rgba(40,70,120,.22))}
.a-cap.r{left:auto;width:56%}.a-cap.l{right:auto;width:52%}.a-cap.h{right:auto;width:62%}
.a-cap.s{top:-7px;height:18px;background-size:90px 18px;border-radius:7px 7px 0 0;left:-2px;right:-2px}
.a-cap.f{left:50%;right:auto;width:282px;margin-left:-141px;top:-14px}.a-cap.al{top:-15px;height:36px;background-size:180px 36px;border-radius:16px 16px 0 0}.a-cap.sh{top:auto;bottom:-18px;left:-6px;right:-6px;height:22px;background-size:110px 22px}
.a-tape{position:absolute;height:26px;width:var(--w,96px);background:var(--t,repeating-linear-gradient(90deg,rgba(181,72,62,.85) 0 8px,rgba(253,252,247,.92) 8px 16px));opacity:.94;transform:rotate(var(--tr,-4deg));box-shadow:0 2px 4px rgba(20,40,80,.25);z-index:6}
.t-g{--t:repeating-linear-gradient(135deg,rgba(47,107,82,.88) 0 7px,rgba(253,252,247,.92) 7px 14px)}
.t-m{--t:linear-gradient(rgba(217,164,65,.92),rgba(217,164,65,.92))}
.t-n{--t:radial-gradient(circle,#fff 2px,rgba(0,0,0,0) 2.6px) 0 0/12px 12px,rgba(74,126,184,.95)}
.a-lab{position:relative;display:inline-flex;align-items:center;justify-content:center;height:30px;line-height:30px;padding:.5px 12px 0;background:#1c2740;color:#f3f8ff;font-weight:800;font-size:13.5px;letter-spacing:.08em;white-space:nowrap;border-radius:3px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.2),0 3px 5px -2px rgba(6,16,40,.6)}
.a-sprig{width:96px;height:48px;flex:none;margin:-6px 0 0 -4px}
/* 표지 */
.a-hero{position:relative;z-index:2;padding:118px 0 0}
.a-lights{position:absolute;left:0;right:0;top:58px;width:100%;height:54px;z-index:2}
.a-bulb{animation:jalBulb 2.4s steps(6) infinite}
.a-hg{display:grid;grid-template-columns:1fr 520px;gap:30px;align-items:start}
.a-tt{position:relative}
.a-hero h1{margin:20px 0 0;font-family:var(--serif);font-weight:700;font-size:118px;line-height:1.04;letter-spacing:-.04em;white-space:nowrap;color:#fff;text-shadow:0 8px 30px rgba(8,20,54,.55)}
.a-vol{position:absolute;left:330px;top:-2px;font-family:var(--pen);font-size:44px;line-height:1;color:#ffb0a6;transform:rotate(-8deg);white-space:nowrap}
.a-vol svg{position:absolute;left:-18px;top:-14px;width:182px;height:76px}
.a-lead{margin-top:22px;max-width:500px;font-family:var(--serif);font-size:18.5px;line-height:1.75;color:#d9e7fa}
.a-ylb{margin-top:34px;font-size:12.5px;font-weight:800;color:#b9d2f0;white-space:nowrap}
.a-shelf{position:relative;margin-top:38px;display:inline-flex;align-items:flex-end;gap:8px;padding:0 18px 0 14px;border-bottom:10px solid #7d5a40;box-shadow:0 14px 14px -8px rgba(6,16,40,.6)}
.a-spine{position:relative;width:62px;height:150px;border-radius:4px 4px 0 0;background:var(--c);display:flex;flex-direction:column;align-items:center;padding-top:16px;box-shadow:inset -6px 0 8px -4px rgba(0,0,0,.35),inset 4px 0 6px -4px rgba(255,255,255,.35);transition:transform .25s,height .25s}
.a-spine b{display:inline-flex;align-items:center;justify-content:center;height:26px;line-height:26px;padding:0 6px;background:var(--paper);border-radius:2px;font-family:var(--serif);font-size:16px;color:var(--ink);white-space:nowrap;font-variant-numeric:lining-nums}
.a-spine small{margin-top:10px;font-size:11px;font-weight:800;letter-spacing:.1em;color:rgba(253,252,247,.9);writing-mode:vertical-rl;white-space:nowrap}
.a-spine::after{content:"";position:absolute;left:0;right:0;bottom:16px;height:5px;background:rgba(253,252,247,.5)}
button.a-spine:hover{transform:translateY(-8px)}
.a-spine.on.on{height:176px;transform:translateY(-14px) rotate(-2deg);box-shadow:inset -6px 0 8px -4px rgba(0,0,0,.35),0 18px 18px -10px rgba(6,16,40,.8)}
.a-spine.on b{background:#fff;box-shadow:0 0 0 2px #d9a441}
.a-spine.on::before{content:"";position:absolute;right:10px;top:-16px;width:12px;height:44px;background:#d9a441;clip-path:polygon(0 0,100% 0,100% 100%,50% 80%,0 100%)}
.a-spine.new{background:none;box-shadow:inset 0 0 0 2px rgba(200,222,248,.45)}
.a-spine.new b{background:none;color:#c9def6;font-size:14px}.a-spine.new small{color:#c9def6}.a-spine.new::after{display:none}
.a-yh{margin:14px 0 0 14px;display:inline-block;font-family:var(--pen);font-size:25px;color:#cfe4ff;transform:rotate(-2deg);white-space:nowrap;vertical-align:bottom}
.a-stack{position:relative;height:540px}
.a-pol{position:relative;padding:14px 14px 0;background:#fffefa;box-shadow:0 26px 34px -22px rgba(4,12,34,.9),0 0 0 1px rgba(120,150,190,.2)}
.a-stack .a-pol{position:absolute;transform:rotate(var(--r,0deg));transition:transform .3s}
.a-stack .a-pol[data-lb]{cursor:pointer}.a-stack .a-pol[data-lb]:hover{transform:rotate(var(--r,0deg)) translateY(-6px)}
.a-pol .im{position:relative;overflow:hidden}
.a-pol figcaption{height:58px;line-height:58px;text-align:center;text-overflow:ellipsis;font-family:var(--pen);font-size:26px;white-space:nowrap;overflow:hidden;color:var(--ink)}
.a-stack .p1{left:86px;top:66px;width:380px;--r:3deg;z-index:3}.p1 .im{height:300px}.a-stack .p1 figcaption{text-align:left;padding-left:10px}
.a-stack .p2{left:0;top:0;width:250px;--r:-9deg;z-index:1}.p2 .im{height:180px}
.a-stack .p3{right:-8px;top:318px;width:230px;--r:9deg;z-index:4}.p3 .im{height:160px}.a-stack .p3 figcaption{height:46px;line-height:46px;font-size:22px}
.a-tabs{margin-top:16px;display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.a-tk{position:relative;display:grid;grid-template-columns:64px 1fr;height:92px;color:var(--ink);background:var(--paper);box-shadow:0 14px 18px -12px rgba(4,14,40,.8);transform:rotate(var(--r,0deg));transition:transform .2s}
.a-tk:hover{transform:rotate(0) translateY(-5px)}
.a-tk .no{display:flex;align-items:center;justify-content:center;font-family:var(--serif);font-weight:700;font-size:26px;color:var(--paper);background:var(--c);border-right:2px dashed var(--paper);font-variant-numeric:lining-nums;padding-top:8px}
.a-tk .tx{display:flex;flex-direction:column;justify-content:center;padding:8px 14px 0;min-width:0}
.a-tk .tx b{font-family:var(--serif);font-size:20px;white-space:nowrap}
.a-tk .tx small{margin-top:3px;font-size:12px;color:var(--sub);white-space:nowrap}
.a-ld{padding:60px 0;text-align:center;color:#dcebff;font-family:var(--pen);font-size:28px}
.a-bar{margin-top:34px;display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap;padding:14px 18px;border-radius:14px;background:rgba(255,255,255,.14);box-shadow:inset 0 0 0 1px rgba(255,255,255,.3);color:#fff;font-size:14px}
.a-bar b{font-weight:800}.a-bar span{color:#d5e6fb}
.a-bar button{margin-left:auto}
.a-bar button,.a-eb{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;line-height:34px;padding:1px 15px 0;border-radius:17px;background:#fff;color:#1f3a66;font-weight:800;font-size:13px;white-space:nowrap;box-shadow:0 8px 16px -10px rgba(4,14,40,.9)}
.a-eb svg{width:12px;height:12px;margin-top:-1px}
/* 섹션 */
.a-sec{position:relative;z-index:3;padding:64px 0 0}
.a-sh{display:flex;align-items:center;gap:14px}
.a-sh .a-lab{height:34px;line-height:34px;font-size:15px;padding-top:2px}
.a-sh h2{font-family:var(--serif);font-size:42px;font-weight:700;letter-spacing:-.02em;white-space:nowrap;line-height:1.1;color:#fff;text-shadow:0 4px 16px rgba(8,20,54,.45)}
.a-sh>.a-pen{margin-left:auto;font-size:27px;color:#d3e6ff;transform:rotate(-1.5deg);white-space:nowrap}
.a-stats{margin-top:38px;display:grid;grid-template-columns:repeat(4,1fr);gap:20px}
.a-st{position:relative;padding:24px 18px 14px;background:var(--bg,#fdfcf7);box-shadow:0 16px 20px -14px rgba(4,14,40,.8);transform:rotate(var(--r,0deg))}
.a-st.grid{background:linear-gradient(rgba(74,126,184,.16) 1px,rgba(0,0,0,0) 1px) 0 0/100% 18px,linear-gradient(90deg,rgba(74,126,184,.16) 1px,rgba(0,0,0,0) 1px) 0 0/18px 100%,#fdfcf7}
.a-st.line{background:linear-gradient(rgba(181,72,62,.2) 1px,rgba(0,0,0,0) 1px) 0 10px/100% 24px,#fffefa}
.a-st .t{font-size:13px;font-weight:800;white-space:nowrap}
.a-st .n{font-family:var(--serif);font-weight:700;font-size:84px;line-height:1.05;letter-spacing:-.04em;white-space:nowrap;font-variant-numeric:lining-nums}
.a-st .n u{text-decoration:none;font-size:24px;margin-left:5px;letter-spacing:0;color:var(--red)}
.a-st .a-pen{font-size:23px;line-height:1.15;color:var(--navy)}
.a-tlh{position:relative;z-index:8;margin-top:48px;display:flex;align-items:center;justify-content:space-between;gap:18px;color:#fff}
.a-tlh h3{font-family:var(--serif);font-size:26px;white-space:nowrap}
.a-tlh p{margin-top:3px;font-size:13.5px;color:#cfe1f8}
.a-add{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:42px;line-height:42px;padding:1px 20px 0;border-radius:21px;background:#c8453a;color:#fff;font-size:14.5px;font-weight:800;white-space:nowrap;box-shadow:0 12px 22px -10px rgba(120,20,14,.9),inset 0 1px 0 rgba(255,255,255,.35);transition:transform .15s}
.a-add:hover{transform:translateY(-2px)}.a-add svg{width:14px;height:14px;margin-top:-1.5px}
/* 연표 = 필름 한 줄 */
.a-film{position:relative;margin-top:36px;padding:26px 0 16px}
.a-film::before{content:"";position:absolute;left:50%;top:0;bottom:0;width:268px;margin-left:-134px;background:#141b2c;box-shadow:0 20px 30px -16px rgba(4,12,34,.9)}
.a-film::after{content:"";position:absolute;left:50%;top:16px;bottom:6px;width:268px;margin-left:-134px;background:linear-gradient(90deg,rgba(0,0,0,0) 9px,#8fb2dc 9px 22px,rgba(0,0,0,0) 22px 246px,#8fb2dc 246px 259px,rgba(0,0,0,0) 259px);-webkit-mask:repeating-linear-gradient(#000 0 11px,rgba(0,0,0,0) 11px 22px);mask:repeating-linear-gradient(#000 0 11px,rgba(0,0,0,0) 11px 22px);border-radius:2px}
.a-fr{position:relative;z-index:2;display:grid;grid-template-columns:1fr 206px 1fr;gap:42px;align-items:center;margin-top:14px}
.a-fr.new{animation:jalNew .7s cubic-bezier(.2,1.3,.4,1)}
.a-frame{grid-column:2;grid-row:1;position:relative;height:132px;border:3px solid #f3f8ff;border-radius:4px;overflow:hidden}
.a-frame[data-lb]{cursor:zoom-in}
.a-frame .fno{position:absolute;left:6px;bottom:4px;font-size:10px;font-weight:800;letter-spacing:.12em;color:#ffb84a;white-space:nowrap;text-shadow:0 1px 2px #000}
.a-frame .cnt{position:absolute;right:6px;top:6px;height:20px;line-height:20px;padding:.5px 8px 0;border-radius:10px;background:rgba(12,20,40,.75);color:#fff;font-size:11px;font-weight:800;white-space:nowrap}
.a-scrap{position:relative;padding:15px 16px 13px;background:var(--paper);box-shadow:0 14px 18px -12px rgba(4,14,40,.8);transform:rotate(var(--r,0deg))}
.a-fr:nth-child(even) .a-scrap{grid-column:1;grid-row:1;margin-left:40px}
.a-fr:nth-child(odd) .a-scrap{grid-column:3;grid-row:1;margin-right:40px}
.a-fr:nth-child(even) .a-side{grid-column:3;grid-row:1}
.a-fr:nth-child(odd) .a-side{grid-column:1;grid-row:1;justify-self:end}
.a-scrap .meta{display:flex;align-items:center;gap:8px}
.a-scrap .dt{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;font-weight:700;color:var(--red);letter-spacing:.04em;white-space:nowrap}
.a-pill{display:inline-flex;align-items:center;justify-content:center;height:21px;line-height:21px;padding:.5px 8px 0;border-radius:10.5px;font-size:11px;font-weight:800;white-space:nowrap;color:#fff;background:var(--c,#34425e);flex:none}
.a-scrap h4{margin-top:6px;font-family:var(--serif);font-size:19px;line-height:1.35;padding-right:22px}
.a-scrap p{margin-top:3px;font-size:13px;line-height:1.55;color:#4d566c}
.a-scrap .a-tape{left:50%;top:-12px;margin-left:-40px;--w:80px;height:22px}
.k-ev{--c:#34425e}.k-mem{--c:#2f6b52}.k-sub{--c:#2a6f8c}.k-clr{--c:#a06d10}.k-home{--c:#8a4a6a}.k-etc{--c:#69728a}
.a-more{position:absolute;z-index:7;top:8px;right:8px;width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;gap:2.5px;background:#e6eef8}
.a-more i{width:3px;height:3px;border-radius:50%;background:#4d566c}
.a-mm{position:absolute;z-index:9;right:8px;top:38px;padding:5px;border-radius:12px;background:#fff;box-shadow:0 18px 36px -14px rgba(4,14,40,.8),0 0 0 1px rgba(80,120,170,.2);display:flex;flex-direction:column}
.a-mm button{height:32px;line-height:32px;padding:.5px 14px 0;border-radius:8px;font-size:13px;font-weight:700;white-space:nowrap}.a-mm button:hover{background:#eaf1fa}.a-mm .del{color:#c0342b}
.a-side{display:flex;align-items:center;gap:10px}
.a-side .stamp{display:inline-flex;align-items:center;justify-content:center;height:40px;line-height:36px;padding:0 14px;border:2.5px solid #ffb0a6;border-radius:6px;color:#ffc4bc;font-weight:900;font-size:15px;letter-spacing:.04em;white-space:nowrap;transform:rotate(var(--r,-6deg))}
.a-side .a-pen{font-size:26px;color:#d3e6ff;white-space:nowrap;transform:rotate(var(--r,-3deg))}
.a-side svg{width:54px;height:30px;flex:none}
.a-fend{position:relative;z-index:2;display:flex;justify-content:center;margin-top:14px}
.a-fend>*{width:206px;height:60px;border:2px dashed rgba(200,222,248,.6);border-radius:4px;display:flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:700;color:#cfe1f8;white-space:nowrap}
.a-fend button:hover{background:rgba(255,255,255,.1)}
.a-emp{margin-top:26px;padding:40px 20px 36px;text-align:center;border:2px dashed rgba(200,222,248,.5);border-radius:16px;color:#fff;background:rgba(255,255,255,.06)}
.a-emp svg{width:40px;height:40px}.a-emp b{display:block;margin-top:8px;font-family:var(--serif);font-size:20px}.a-emp p{margin-top:6px;font-size:14px;color:#cfe1f8}
/* ② 폴라로이드 시상식 */
.a-sub{margin-top:38px;display:flex;align-items:baseline;gap:6px 12px;flex-wrap:wrap;color:#fff}
.a-sub h3{font-family:var(--serif);font-size:27px;white-space:nowrap}
.a-sub span{font-size:13.5px;color:#cfe1f8}
.a-aws{margin-top:30px;display:grid;grid-template-columns:repeat(6,1fr);gap:34px 16px}
.a-aw{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;cursor:pointer;min-width:0;transition:transform .2s}
.a-aw:hover{transform:translateY(-5px)}
.a-aw .a-lab{position:absolute;top:-13px;left:50%;transform:translateX(-50%) rotate(var(--lr,-2deg));z-index:7;height:24px;line-height:24px;font-size:11px;letter-spacing:-.02em;padding:1.5px 8px 0}
.a-aw .a-lab.xs{font-size:9.6px;padding:1.5px 6px 0;letter-spacing:-.04em}
.a-aw .a-pol{width:100%;padding:12px 12px 0;transform:rotate(var(--r2,0deg))}
.a-aw .a-pol .im{height:108px}
.a-aw .a-pol figcaption{height:52px;font-size:34px;line-height:52px}
.a-aw figcaption.l2{font-size:25px}.a-aw figcaption.l3{font-size:19px}
.a-aw .vt{position:absolute;right:-8px;top:84px;z-index:6;width:50px;height:50px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#e2ad47;color:#2c2212;font-weight:900;font-size:15px;line-height:1.05;transform:rotate(10deg);box-shadow:0 5px 8px -3px rgba(4,14,40,.7),inset 0 0 0 2px rgba(255,255,255,.55);white-space:nowrap}
.a-aw .vt small{font-size:9.5px;font-weight:800}
.a-aw .ru{margin-top:12px;font-size:11.5px;color:#d5e6fb;line-height:1.5}.a-aw .ru span{white-space:nowrap}.a-aw .ru span+span::before{content:"· "}
.a-aw .ru b{color:#fff}
.a-aw .cm{margin-top:5px;font-family:var(--pen);font-size:22px;line-height:1.15;color:#e8f2ff;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.a-eye{display:inline-flex;align-items:center;justify-content:center;height:22px;line-height:22px;margin-top:8px;padding:.5px 10px 0;border-radius:11px;background:rgba(255,255,255,.2);color:#fff;font-size:11px;font-weight:800;white-space:nowrap}
.a-eye.off{background:#c8453a}.a-nq .a-eye{background:#e3ecf7;color:#34425e;margin:0 0 0 8px;vertical-align:middle}.a-nq .a-eye.off{background:#c8453a;color:#fff}
.a-aw.hid .a-pol{opacity:.45}.a-nq.hid .a-pi{opacity:.4}
.a-nb{position:relative;margin-top:22px;padding:20px 30px 22px 64px;background:linear-gradient(rgba(74,126,184,.2) 1px,rgba(0,0,0,0) 1px) 0 14px/100% 30px,#fffefa;box-shadow:0 20px 26px -18px rgba(4,14,40,.85)}
.a-nb::before{content:"";position:absolute;left:20px;top:14px;bottom:14px;width:18px;background:radial-gradient(circle,#3f69a2 6px,rgba(0,0,0,0) 6.6px) 0 0/18px 30px}
.a-nb::after{content:"";position:absolute;left:50px;top:0;bottom:0;border-left:1.5px solid rgba(181,72,62,.45)}
.a-nq{display:grid;grid-template-columns:332px minmax(0,1fr);gap:16px;align-items:center;padding:9px 0}
.a-nq h4{font-family:var(--serif);font-size:17px;line-height:1.5}
.a-nq h4 span{background:linear-gradient(rgba(0,0,0,0) 55%,rgba(150,196,246,.6) 55%);padding:0 2px}
.a-nq h4 i{font-style:normal;font-family:var(--pen);font-size:26px;color:var(--red);margin-right:8px}
.a-pi{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.a-pi span{min-height:62px;padding:10px 12px;font-size:13px;line-height:1.45;color:var(--ink);background:#ffeb9e;box-shadow:0 10px 12px -10px rgba(4,14,40,.6);transform:rotate(var(--r,0deg));display:block;overflow-wrap:anywhere}
.a-pi span:nth-child(3n+1){--r:-.8deg}.a-pi span:nth-child(3n+2){background:#cfe5fb;--r:1.2deg}.a-pi span:nth-child(3n){background:#cbe9d5;--r:-1deg}
.a-mr{display:inline-flex;align-items:center;justify-content:center;height:28px;line-height:28px;margin-top:10px;padding:.5px 12px 0;border-radius:14px;background:#e3ecf7;color:#34425e;font-size:12.5px;font-weight:800;white-space:nowrap}
/* ③ 펼친 앨범 */
.a-album{position:relative;margin-top:36px;height:480px;display:grid;grid-template-columns:1fr 1fr;background:#17223a;border-radius:8px;box-shadow:0 30px 40px -22px rgba(4,12,34,.95),inset 0 0 0 6px #0f182b}
.a-album.nx .a-pg{animation:jalNx .35s ease}.a-album.pv .a-pg{animation:jalPv .35s ease}
.a-album::before{content:"";position:absolute;left:50%;top:6px;bottom:6px;width:70px;margin-left:-35px;background:linear-gradient(90deg,rgba(0,0,0,0),rgba(0,0,0,.45) 50%,rgba(0,0,0,0));z-index:2;pointer-events:none}
.a-pg{position:relative}
.a-mnt{position:absolute;transform:rotate(var(--r,0deg));cursor:zoom-in;display:flex;flex-direction:column;transition:transform .25s}
.a-mnt:hover{transform:rotate(0) scale(1.03);z-index:3}
.a-mnt .im{flex:1;min-height:0;border:6px solid #fffefa;box-shadow:0 14px 20px -12px rgba(0,0,0,.9);overflow:hidden}
.a-mnt figcaption{flex:none;height:32px;line-height:34px;font-family:var(--pen);font-size:24px;color:#e3eeff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.a-mnt::before{content:"";position:absolute;left:-5px;top:-5px;width:26px;height:26px;background:#d9a441;z-index:2;clip-path:polygon(0 0,100% 0,0 100%)}
.a-mnt::after{content:"";position:absolute;right:-5px;bottom:27px;width:26px;height:26px;background:#d9a441;z-index:2;clip-path:polygon(100% 0,100% 100%,0 100%)}
.a-wp{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:var(--pen);font-size:28px;color:#8ba9d0;white-space:nowrap}
.a-anav{margin-top:16px;display:flex;align-items:center;justify-content:center;gap:12px;color:#fff;font-size:13px;font-weight:700}.a-anav span{white-space:nowrap}
.a-ab{display:inline-flex;align-items:center;justify-content:center;height:36px;line-height:36px;padding:1px 16px 0;border-radius:18px;font-size:13.5px;font-weight:800;white-space:nowrap;background:#e3ecf7;color:#22365c}.a-file.a-file{cursor:pointer;margin-right:auto}.a-ab.pri{background:#c8453a;color:#fff}.a-ab:disabled{opacity:.4;cursor:default}
.a-anav .a-ab{height:32px;line-height:32px;background:rgba(255,255,255,.16);color:#fff;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.55)}
/* ④ 롤링페이퍼 */
.a-to{margin-top:28px;display:flex;gap:10px;flex-wrap:wrap}
.a-nm{display:inline-flex;align-items:center;justify-content:center;height:40px;line-height:40px;padding:2px 16px 0;font-family:var(--pen);font-size:27px;white-space:nowrap;color:var(--ink);background:rgba(253,252,247,.86);transform:rotate(var(--r,0deg));box-shadow:0 6px 8px -5px rgba(4,14,40,.7);transition:transform .15s}
.a-nm:hover{transform:translateY(-3px)}
.a-nm small{margin-left:7px;font-family:var(--sans);font-size:11.5px;font-weight:800;color:var(--sub)}
.a-nm.on{background:#c8453a;color:#fff}.a-nm.on small{color:#ffe1dc}
.a-sheet{position:relative;margin-top:36px;padding:52px 56px 48px;min-height:360px;background:#fffbef;border-radius:6px;box-shadow:0 26px 34px -20px rgba(4,14,40,.9)}
.a-sheet::before{content:"";position:absolute;inset:14px;border:2px dashed rgba(181,72,62,.4);border-radius:4px;pointer-events:none}
.a-sheet .ctr{width:210px;height:210px;margin:0 auto 26px;border-radius:50%;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:inset 0 0 0 3px var(--red),inset 0 0 0 8px #fff,inset 0 0 0 9.5px rgba(181,72,62,.5)}
.a-sheet .ctr b{font-family:var(--serif);font-size:38px;line-height:1.1;white-space:nowrap}.a-sheet .ctr b.l2{font-size:25px}
.a-sheet .ctr span{font-family:var(--pen);font-size:28px;color:var(--red);white-space:nowrap}
.a-sheet .ctr small{margin-top:4px;font-size:12px;font-weight:700;color:var(--sub);white-space:nowrap}
.a-sheet .ms{columns:3;column-gap:36px}
.a-sheet .ms p{break-inside:avoid;padding:8px 0 16px;font-family:var(--pen);font-size:26px;line-height:1.2;color:var(--c);transform:rotate(var(--r,0deg));overflow-wrap:anywhere}
.a-sheet .dd{position:absolute;width:34px;height:34px}.a-sheet .dd svg{width:34px;height:34px}
.a-end{position:relative;z-index:3;margin-top:70px;text-align:center}
.a-end p{position:relative;z-index:2;font-family:var(--pen);font-size:38px;color:#fff;transform:rotate(-1.5deg);white-space:nowrap;text-shadow:0 2px 10px rgba(20,44,90,.5)}
.a-land{display:block;width:100%;height:420px;margin-top:-10px}
/* 왼쪽 목차 */
.a-nav{position:fixed;left:0;top:0;bottom:0;width:34px;z-index:45;display:flex;align-items:center}
.a-nav .pn{position:relative;display:flex;align-items:center;transform:translateX(-214px);transition:transform .38s cubic-bezier(.2,.9,.25,1);flex:none}
.a-nav:hover .pn,.a-nav:focus-within .pn,.a-nav.open .pn{transform:none}
.a-nav .ls{order:0;position:relative;width:214px;padding:22px 12px 14px;background:rgba(253,252,247,.97);border-radius:0 14px 14px 0;box-shadow:0 24px 50px -18px rgba(4,12,34,.95);display:flex;flex-direction:column;gap:2px}
.a-nav .ls .a-cap{left:0;right:4px;top:-12px}
.a-nav .nt{padding:4px 12px 8px;font-family:var(--serif);font-size:18px;color:var(--ink);white-space:nowrap}
.a-nav .ls button{display:flex;align-items:center;gap:10px;height:36px;padding:0 12px;border-radius:9px;font-size:14px;font-weight:700;color:var(--ink);white-space:nowrap;transition:background .15s}
.a-nav .ls em{font-style:normal;font-family:var(--serif);font-weight:700;font-size:13px;color:var(--red);width:18px;text-align:center}
.a-nav .ls .sub{height:30px;padding-left:40px;font-size:13px;font-weight:600;color:var(--sub)}
.a-nav .ls button:hover{background:#e6eff9}.a-nav .ls button.on{background:#21385f;color:#fff}.a-nav .ls button.on em{color:#ffd56b}
.a-nav .hd{order:1;width:20px;padding:14px 0;margin-left:0;border-radius:0 11px 11px 0;background:rgba(253,252,247,.92);display:flex;flex-direction:column;align-items:center;gap:9px;box-shadow:0 10px 20px -10px rgba(4,12,34,.9);transition:opacity .2s}
.a-nav:hover .hd,.a-nav:focus-within .hd,.a-nav.open .hd{opacity:0}
.a-nav .hd i{width:7px;height:7px;border-radius:50%;background:#a9bdd6;transition:.2s}.a-nav .hd i.on{background:#c8453a;transform:scale(1.35)}
@media(max-width:1000px){.a-hg{grid-template-columns:minmax(0,1fr);gap:0}.a-stack{width:520px;max-width:100%;margin:20px auto 0}.a-aws{grid-template-columns:repeat(3,1fr)}.a-tabs{grid-template-columns:1fr 1fr}.a-nq{grid-template-columns:1fr}.a-sheet .ms{columns:2}.a-sh{flex-wrap:wrap}.a-sh>.a-pen{margin-left:0;order:9;flex-basis:100%;white-space:normal;transform:none}.a-sh .a-eb{margin-left:auto}}
@media(max-width:760px){.a-wrap{width:calc(100% - 48px)}.a-hero{padding-top:112px}.a-hero h1{font-size:70px}.a-vol{left:auto;right:10px;top:-14px;font-size:30px}.a-vol svg{width:136px;height:58px;left:-14px;top:-11px}.a-lead{font-size:16px}.a-spine{width:52px;height:120px}.a-spine.on.on{height:142px}.a-yh{display:block;margin-left:0;font-size:22px}
.a-stack{height:330px}.a-stack .p1{left:50px;top:30px;width:230px}.p1 .im{height:170px}.a-stack .p2{width:150px}.p2 .im{height:104px}.a-stack .p3{right:0;top:170px;width:140px}.p3 .im{height:92px}.a-stack .a-pol figcaption{height:40px;line-height:40px;font-size:19px}.a-stack .p3 figcaption{height:32px;line-height:32px;font-size:16px}
.a-tabs{gap:18px 10px}.a-tk{grid-template-columns:44px 1fr;height:68px}.a-tk .tx{padding:8px 8px 0 10px}.a-tk .tx b{font-size:15.5px}.a-tk .tx small{display:none}.a-tk .no{font-size:20px}
.a-sh h2{font-size:30px}.a-sprig{width:70px}.a-stats{grid-template-columns:1fr 1fr;gap:26px 12px}.a-st{padding:20px 12px 12px}.a-st .n{font-size:54px}.a-st .a-pen{font-size:19px}.a-st .a-tape{--w:64px}.a-tlh{flex-direction:column;align-items:flex-start}
.a-film::before{left:62px;width:124px;margin-left:-62px}.a-film::after{display:none}.a-cap.f{left:0;margin:0;width:128px}.a-fr{grid-template-columns:124px minmax(0,1fr);gap:12px}.a-fr .a-frame.a-frame{grid-column:1;height:84px;margin-left:10px;width:104px}.a-fr .a-scrap.a-scrap{grid-column:2;margin:0;padding:14px 12px 12px}.a-side{display:none}.a-scrap h4{font-size:17px}.a-fend{justify-content:flex-start}.a-fend>*{width:104px;margin-left:10px;font-size:11px}
.a-aws{grid-template-columns:1fr 1fr;gap:34px 18px}.a-nb{padding:18px 14px 20px 54px}.a-nb::after{left:44px}.a-pi{grid-template-columns:1fr}
.a-album{grid-template-columns:1fr;height:auto}.a-album::before{display:none}.a-pg{height:330px}.a-mnt figcaption{font-size:20px}.a-sheet{padding:44px 30px 40px}.a-sheet .ms{columns:1}.a-end p{font-size:28px}.a-land{height:260px}.a-bar button{margin-left:0}}
/* 창 */
.a-dlg{position:relative;width:min(560px,100%);margin:auto;padding:24px 24px 18px;background:var(--paper);border-radius:6px;box-shadow:0 46px 90px -30px rgba(0,0,10,.9);animation:jalUp .25s ease;color:var(--ink)}
.a-dlg.sm{width:min(360px,100%)}
.wh{display:flex;align-items:center;gap:10px}.wh>b{font-family:var(--serif);font-size:22px;line-height:1.3}
.wh .x{margin-left:auto;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#e3ecf7;flex:none}.wh .x svg{width:12px;height:12px}
.wg{display:grid;grid-template-columns:168px 1fr;gap:12px}
.wf{display:block;margin-top:13px}.wf>span{display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:var(--sub);margin-bottom:6px;white-space:nowrap}.wf>span em{font-style:normal;font-weight:600}
.a-dlg input,.a-dlg textarea,.a-lb input{width:100%;height:42px;padding:0 13px;border-radius:8px;background:#fff;border:1px solid #c6d5e8;font:600 14.5px/1.4 var(--sans);color:var(--ink);outline:0}
.a-dlg textarea{height:auto;padding:12px 13px;resize:vertical}
.a-dlg input:focus,.a-dlg textarea:focus{border-color:#3f78bd;box-shadow:0 0 0 3px rgba(63,120,189,.2)}
.wt{display:flex;gap:7px;flex-wrap:wrap}.a-tg{display:inline-flex;align-items:center;justify-content:center;height:32px;line-height:30px;padding:1px 13px 0;border-radius:16px;font-size:13px;font-weight:700;white-space:nowrap;background:#fff;border:1px solid #c6d5e8}.a-tg[aria-pressed=true]{background:#21385f;border-color:#21385f;color:#fff}
.wd{display:flex;gap:10px;flex-wrap:wrap}.wd .th{position:relative;width:96px;height:72px;border-radius:8px;overflow:hidden}.wd .th button{position:absolute;right:4px;top:4px;width:20px;height:20px;border-radius:50%;background:rgba(10,18,40,.75);color:#fff;font-size:14px;line-height:19px;text-align:center}
.wd .dz{flex:1;min-width:180px;height:72px;border:1.5px dashed #9db7d6;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600;color:var(--sub);cursor:pointer;white-space:nowrap}.wd.ov .dz{background:#e6f0fb;border-color:#3f78bd}
.a-dlg .er{margin-top:12px;padding:9px 12px;border-radius:8px;background:#fbe5e2;color:#a02c22;font-size:13px;font-weight:700}
.wb{display:flex;align-items:center;gap:8px;margin-top:16px;padding-top:14px;border-top:1px dashed #c6d5e8}.wb small{margin-right:auto;font-size:12px;color:var(--sub)}
.hp{margin-top:10px;font-size:13px;line-height:1.6;color:var(--sub)}.stp{margin:14px 0 12px;padding-left:20px;font-size:14px;line-height:1.8}.pv{margin-top:10px;padding:11px 13px;border-radius:8px;background:#e6f3ea;font-size:13.5px}.pv span{display:block;margin-top:3px;color:#a02c22}
.a-srw{display:grid;grid-template-columns:1.2fr .7fr .5fr 2fr;gap:8px;margin-top:10px}
.rk{display:flex;align-items:center;gap:9px;margin-top:16px}.rk b{font-size:17px;white-space:nowrap}.rk em{font-style:normal;color:var(--sub);font-weight:700;font-size:13px}.rk .a-pill{--c:#a06d10}
.cs{margin-top:8px;display:flex;flex-direction:column;gap:6px}.cs p{position:relative;padding:9px 34px 9px 13px;border-radius:8px;background:#eaf2fb;font-size:14px;line-height:1.55}.cs button{position:absolute;right:8px;top:8px;width:22px;height:22px;border-radius:50%;background:#fff;text-align:center;line-height:21px;color:#a02c22}
.pg{margin-top:12px;font-size:15px;font-weight:700}
.a-lb{max-width:min(1200px,92vw);display:flex;flex-direction:column;align-items:center;gap:12px}
.a-lb .a-im{width:auto;height:auto;max-width:100%;max-height:78vh;object-fit:contain;border:10px solid #fffefa;background:#fffefa}
.a-lb svg.ph{width:min(900px,86vw);height:auto;border:10px solid #fffefa}
.a-lb figcaption{display:flex;gap:8px;align-items:center;font-family:var(--pen);font-size:30px;color:#fff}.a-lb input{width:300px}
.nv{position:fixed;top:50%;width:46px;height:46px;margin-top:-23px;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;font-size:26px;line-height:42px;text-align:center}.nv:hover{background:rgba(255,255,255,.3)}.nv.l{left:18px}.nv.r{right:18px}.nv.x{top:44px;right:18px;line-height:44px}
@media(max-width:560px){.wg{grid-template-columns:1fr;gap:0}.a-srw{grid-template-columns:1fr 1fr}.wb small{display:none}.wb{justify-content:flex-end}}
`;
let uid = 0;
function ppl(x, y, n, fill, gap = 22, sc = 1) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const px = x + i * gap, h = (i % 3 === 1 ? -4 : i % 3 === 2 ? 3 : 0) * sc;
    s += `<circle cx="${px}" cy="${y + h}" r="${6.4 * sc}"/><path d="M${px - 9 * sc} ${y + 30 * sc} C${px - 9 * sc} ${y + 14 * sc + h},${px - 5 * sc} ${y + 8 * sc + h},${px} ${y + 8 * sc + h} C${px + 5 * sc} ${y + 8 * sc + h},${px + 9 * sc} ${y + 14 * sc + h},${px + 9 * sc} ${y + 30 * sc}Z"/>`;
  }
  return `<g fill="${fill}">${s}</g>`;
}
const pine = (x, y, s, c = '#1f4a3d', sn = '#fff') => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-3" y="34" width="6" height="12" fill="#5b3d2a"/><path d="M0 -30 L18 0 H9 L24 22 H12 L28 40 H-28 L-12 22 H-24 L-9 0 H-18Z" fill="${c}"/><path d="M0 -30 L9 -14 C5 -11,2 -16,0 -12 C-2 -16,-5 -11,-9 -14Z M-13 8 C-8 3,-4 9,0 5 C4 9,8 3,13 8 L9 0 H-9Z M-17 29 C-10 23,-5 30,0 26 C5 30,10 23,17 29 L12 22 H-12Z" fill="${sn}" opacity=".92"/></g>`;
function photo(kind) {
  const id = 'ph' + (++uid);
  const g = (a, b, c) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/>${c ? `<stop offset=".55" stop-color="${c}"/>` : ''}<stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="300" fill="url(#${id})"/>`;
  let dots = '';
  const sv = seed; reseed(uid * 131 + 11);
  const fl = (n, c = '#fff', o = .85) => { let s = ''; for (let i = 0; i < n; i++) s += `<circle cx="${R(0, 400).toFixed(0)}" cy="${R(0, 300).toFixed(0)}" r="${R(1, 3.2).toFixed(1)}" fill="${c}" opacity="${R(.35, o).toFixed(2)}"/>`; return s; };
  let b = '';
  switch (kind) {
    case 'newyear': b = g('#f39a7b', '#fde7c0', '#f9c79a') + `<circle cx="292" cy="150" r="38" fill="#fff6da"/><circle cx="292" cy="150" r="62" fill="#fff6da" opacity=".25"/><path d="M0 190 C80 150,150 200,230 172 S360 160,400 182 V300 H0Z" fill="#e38f7c"/><path d="M0 236 C90 212,190 244,280 224 S370 222,400 230 V300 H0Z" fill="#fff8f0"/>${pine(54, 196, .9, '#8a4f55', '#fff3e6')}${pine(352, 204, .7, '#8a4f55', '#fff3e6')}${ppl(104, 222, 9, '#5a3346')}${fl(14)}`; break;
    case 'blossom': b = g('#f9c4d6', '#fdf1ee', '#fbdbe4') + `<path d="M0 232 C100 214,260 236,400 220 V300 H0Z" fill="#cfe4b4"/><path d="M92 240 C96 190,88 160,104 120" stroke="#7b5346" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M100 170 C124 150,136 140,150 112" stroke="#7b5346" stroke-width="6" fill="none" stroke-linecap="round"/><g fill="#f49ab8"><circle cx="100" cy="100" r="42"/><circle cx="150" cy="92" r="36"/><circle cx="60" cy="118" r="30"/><circle cx="128" cy="62" r="30"/></g><g fill="#fbc6d7"><circle cx="84" cy="84" r="24"/><circle cx="140" cy="76" r="20"/><circle cx="168" cy="110" r="18"/></g><path d="M300 240 C302 204,298 190,306 160" stroke="#7b5346" stroke-width="7" fill="none" stroke-linecap="round"/><g fill="#f6a9c2"><circle cx="304" cy="140" r="34"/><circle cx="336" cy="156" r="24"/><circle cx="276" cy="158" r="22"/></g>${ppl(170, 224, 5, '#6b4a5c', 24)}${fl(26, '#fff', .95)}${fl(14, '#f58fb1', .9)}`; break;
    case 'launch': b = g('#8fcbe6', '#e6f6f8', '#bfe3f0') + `<rect y="176" width="400" height="124" fill="#2c7ca6"/><path d="M0 176 q25 -8 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 V190 H0Z" fill="#3f93bd"/><g transform="translate(214 168)"><path d="M-78 10 C-78 -8,-62 -16,-42 -16 H44 C66 -16,80 -4,80 10 C80 24,66 34,44 34 H-48 C-66 34,-78 26,-78 10Z" fill="#fff8e8"/><path d="M-22 -16 L-18 -40 H20 L24 -16Z" fill="#ffd56b"/><path d="M2 -40 V-58 H16" stroke="#fff8e8" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="-40" cy="8" r="8" fill="#2c7ca6"/><circle cx="-10" cy="8" r="8" fill="#2c7ca6"/><circle cx="20" cy="8" r="8" fill="#f0823c"/><path d="M-78 10 L-94 -6 V26Z" fill="#f0823c"/></g><path d="M0 60 Q200 96 400 52" stroke="#fff" stroke-width="1.5" fill="none"/><g>${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<path d="M${30 + i * 42} ${63 + Math.sin((i + 1) / 9 * 3.1) * 22} l10 18 l10 -19Z" fill="${['#e85d4a', '#ffd56b', '#3d9a74'][i % 3]}"/>`).join('')}</g><rect x="0" y="206" width="96" height="10" fill="#7b5a44"/><rect x="18" y="216" width="8" height="60" fill="#6a4c39"/><rect x="72" y="216" width="8" height="60" fill="#6a4c39"/>${ppl(16, 176, 4, '#234a63', 22)}`; break;
    case 'fireworks': { const burst = (x, y, r, c) => { let s = ''; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; s += `<path d="M${x + Math.cos(a) * r * .3} ${y + Math.sin(a) * r * .3} L${x + Math.cos(a) * r} ${y + Math.sin(a) * r}" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/><circle cx="${x + Math.cos(a) * r * 1.14}" cy="${y + Math.sin(a) * r * 1.14}" r="2.4" fill="${c}"/>`; } return s; }; b = g('#141a40', '#3a3072', '#232458') + burst(120, 96, 52, '#ffd56b') + burst(268, 70, 40, '#ff8fa8') + burst(318, 150, 30, '#8fe3ff') + burst(196, 150, 24, '#fff') + `<rect y="232" width="400" height="68" fill="#0d1230"/><path d="M0 236 q50 -8 100 0 t100 0 t100 0 t100 0" stroke="#3a4c9a" stroke-width="2" fill="none" opacity=".7"/>${ppl(40, 232, 14, '#070a1f', 23)}`; break; }
    case 'clear': b = g('#1b3f5c', '#f3c66a', '#3f7f8f') + `<g fill="#fff3c4" opacity=".18"><path d="M200 300 L60 0 H130Z"/><path d="M200 300 L170 0 H230Z"/><path d="M200 300 L270 0 H340Z"/></g><path d="M200 60 l13 28 30 4 -22 21 6 30 -27 -15 -27 15 6 -30 -22 -21 30 -4Z" fill="#ffe08a"/><circle cx="200" cy="106" r="60" fill="#ffe08a" opacity=".18"/><rect y="244" width="400" height="56" fill="#16314a"/>${ppl(112, 214, 8, '#0e2236', 25, 1.1)}${fl(26, '#ffe9a8', .95)}${fl(10, '#ff9fb0', .9)}`; break;
    case 'halloween': b = g('#2f1d52', '#8a4a86', '#57306f') + `<circle cx="302" cy="78" r="40" fill="#ffe9a8"/><circle cx="302" cy="78" r="60" fill="#ffe9a8" opacity=".18"/><path d="M0 236 C120 220,280 240,400 226 V300 H0Z" fill="#24143f"/><g>${[[60, 240, 20], [336, 244, 16], [104, 252, 13]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r * 1.15}" ry="${r}" fill="#f08a2e"/><ellipse cx="${x}" cy="${y}" rx="${r * .5}" ry="${r}" fill="#f6a24a"/><rect x="${x - 2}" y="${y - r - 6}" width="4" height="8" fill="#4d7a3a"/>`).join('')}</g>${ppl(140, 208, 7, '#170c2c', 26, 1.1)}<path d="M132 204 l8 -22 l8 22Z M236 200 l8 -24 l8 24Z" fill="#170c2c"/>${fl(18, '#ffe9a8', .8)}`; break;
    case 'fishing': b = g('#a9dfd6', '#f6fbf1', '#d6f0e4') + `<circle cx="96" cy="80" r="28" fill="#fffbe6"/><rect y="170" width="400" height="130" fill="#58b3ad"/><path d="M0 170 q25 -6 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 V182 H0Z" fill="#7cc9c1"/><rect x="150" y="196" width="250" height="12" fill="#8a6a4f"/><rect x="176" y="208" width="9" height="70" fill="#765940"/><rect x="286" y="208" width="9" height="70" fill="#765940"/>${ppl(196, 166, 5, '#2f5d63', 40)}<g stroke="#2f5d63" stroke-width="2" fill="none"><path d="M204 180 L150 120 V214"/><path d="M244 180 L196 128"/><path d="M284 180 L330 116 V230"/></g>${fl(8, '#fff', .9)}`; break;
    case 'hearth': b = g('#5d2f2a', '#b06a3e', '#8a4a34') + `<rect x="130" y="96" width="140" height="130" rx="6" fill="#3d2420"/><rect x="118" y="86" width="164" height="16" rx="4" fill="#d9b78c"/><rect x="150" y="124" width="100" height="102" rx="48 48 0 0" fill="#1c0f0d"/><path d="M200 222 C172 222,170 190,186 172 C188 186,196 184,196 166 C214 178,228 200,222 214 C218 222,210 222,200 222Z" fill="#ff9a3c"/><path d="M200 222 C186 222,184 204,194 192 C198 204,208 200,206 190 C216 200,216 222,200 222Z" fill="#ffe08a"/><circle cx="200" cy="190" r="90" fill="#ffb45c" opacity=".16"/><path d="M118 86 Q200 120 282 86" stroke="#2f6b4f" stroke-width="7" fill="none"/><g fill="#e85d4a"><circle cx="150" cy="98" r="5"/><circle cx="200" cy="104" r="5"/><circle cx="250" cy="98" r="5"/></g><rect y="250" width="400" height="50" fill="#3b1f1c"/><ellipse cx="200" cy="262" rx="130" ry="14" fill="#a8483c"/>${ppl(26, 222, 4, '#2a1513', 24, 1.1)}${ppl(300, 222, 4, '#2a1513', 24, 1.1)}`; break;
    default: /* snowyard */ b = g('#18244d', '#4a5c9c', '#2a3a72') + `<circle cx="330" cy="60" r="24" fill="#fff6d6"/><circle cx="330" cy="60" r="44" fill="#fff6d6" opacity=".14"/><path d="M0 220 C100 196,240 226,400 204 V300 H0Z" fill="#eaf1ff"/><g transform="translate(200 150)"><rect x="-66" y="0" width="132" height="76" fill="#6a4a56"/><path d="M-82 4 L0 -52 L82 4Z" fill="#fff"/><path d="M-70 6 L0 -42 L70 6Z" fill="#8e5a62" opacity=".0"/><rect x="-46" y="20" width="30" height="30" rx="3" fill="#ffd98a"/><rect x="16" y="20" width="30" height="30" rx="3" fill="#ffd98a"/><path d="M-31 20 V50 M-46 35 H-16 M31 20 V50 M16 35 H46" stroke="#6a4a56" stroke-width="3"/><rect x="-10" y="38" width="20" height="38" rx="3" fill="#3d2a36"/><rect x="34" y="-50" width="14" height="24" fill="#6a4a56"/><rect x="31" y="-54" width="20" height="7" rx="3" fill="#fff"/></g>${pine(70, 190, 1.2, '#1f4a4a')}${pine(338, 196, 1, '#1f4a4a')}<g fill="#fff"><circle cx="118" cy="232" r="13"/><circle cx="118" cy="213" r="9"/></g><circle cx="115" cy="211" r="1.3" fill="#333"/><circle cx="121" cy="211" r="1.3" fill="#333"/><path d="M118 215 l7 2 -7 1Z" fill="#f08a2e"/>${ppl(232, 236, 5, '#141c3d', 22, .9)}${fl(46)}`; break;
  }
  seed = sv;
  return `<svg class="ph" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${b}</svg>`;
}
  /* ---------- 도구 ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const br = s => esc(s).replace(/\n/g, '<br>');
  const pad2 = n => String(n).padStart(2, '0');
  const AU = () => !!window.JamAuth;
  const call = (m, p, d) => AU() && window.JamAuth.album ? window.JamAuth.album(m, p.slice(10), d) : Promise.reject(Object.assign(new Error('로그인이 필요해요'), { status: 401 }));
  const kst = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PHONE = /(?:\+?82[-.\s]?|0)1[016789][-.\s]?\d{3,4}[-.\s]?\d{4}/;
  const TAGS = { '행사': 'ev', '첫 클리어': 'clr', '새 식구': 'mem', '잠수함': 'sub', '집 단장': 'home', '기타': 'etc' };
  const TAPE = ['', 't-g', 't-m', 't-n'];
  const INK = ['#34425e', '#b5483e', '#2f6b52', '#7a4568', '#2a6f8c', '#8a5a1c'];
  const cap = (c = '') => `<i class="a-cap ${c}" aria-hidden="true"></i>`;
  // 사진이 없는 행사에 넣는 그림: 종류 → 계절
  const artOf = e => { if (e.k === '잠수함') return 'launch'; if (e.k === '첫 클리어') return 'clear'; if (e.k === '새 식구' || e.k === '집 단장') return 'hearth'; const m = +e.d.slice(5, 7); return m === 1 ? 'newyear' : m < 3 ? 'snowyard' : m < 6 ? 'blossom' : m < 8 ? 'fishing' : m < 9 ? 'fireworks' : m === 10 ? 'halloween' : m === 12 ? 'snowyard' : 'hearth'; };

  let host = null, root = null, cssEl = null, S = null, io = null, stopSnow = null, navRaf = 0;
  const PH = new Map(); // 사진 번호 → 주소 (이 화면에서만)
  const fresh = () => ({ y: +kst().slice(0, 4), D: null, err: null, demo: false, who: 0, sp: 0, more: {} });
  const can = k => !!(S && S.D && S.D.can && S.D.can[k]) && !S.demo;

  /* ---------- 사진 ---------- */
  const pic = (id, alt = '') => id.startsWith('art:') ? photo(id.slice(4)) : `<img class="a-im" data-ph="${esc(id)}" alt="${esc(alt)}">`;
  function loadPic(id) { if (!PH.has(id)) PH.set(id, call('GET', '/api/album/photo?id=' + id).then(r => `data:image/${r.d[0] === 'U' ? 'webp' : 'jpeg'};base64,${r.d}`).catch(e => { PH.delete(id); throw e; })); return PH.get(id); }
  function watchPics(el) { el.querySelectorAll('img[data-ph]:not([src])').forEach(im => io ? io.observe(im) : fillPic(im)); }
  function fillPic(im) { loadPic(im.dataset.ph).then(u => { im.src = u; im.classList.add('on'); }).catch(() => { im.alt = '사진을 못 받았어요'; }); }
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
  async function upload(file) { const u = await shrink(file), r = await call('POST', '/api/album/photo', { d: u.slice(u.indexOf(',') + 1) }); PH.set(r.id, Promise.resolve(u)); return r.id; }

  /* ---------- 숫자 네 장: 적어 둔 것이 없으면 연표에서 셈 ---------- */
  function stats() {
    const E = S.D.ev, n = k => E.filter(e => e.k === k).length, pics = new Set([...E.flatMap(e => e.p || []), ...S.D.pb.map(x => x.p)].filter(p => !p.startsWith('art:'))).size;
    const A = [{ t: '새로 띄운 잠수함', n: n('잠수함'), u: '척', d: '연표의 「잠수함」을 셌어요' }, { t: '새 식구', n: n('새 식구'), u: '명', d: '올해 함께하게 된 분들' }, { t: '첫 클리어', n: n('첫 클리어'), u: '개', d: '함께 처음 깬 콘텐츠' }, { t: '모아 둔 사진', n: pics, u: '장', d: '연표와 포토북을 더했어요' }];
    return A.map((a, i) => { const s = S.D.st[i]; return s && s.n !== '' ? { t: s.t || a.t, n: s.n, u: s.u || a.u, d: s.d || '' } : a; });
  }
  // 포토북 = 직접 넣은 사진 + 연표 사진
  const book = () => { const L = S.D.pb.map(x => ({ p: x.p, c: x.c, own: 1 })), has = new Set(L.map(x => x.p)); S.D.ev.forEach(e => (e.p || []).forEach(p => { if (!has.has(p)) { has.add(p); L.push({ p, c: `${+e.d.slice(5, 7)}월 ${+e.d.slice(8)}일 · ${e.t}` }); } })); return L; };

  /* ---------- 화면 ---------- */
  const SECS = [['s0', '표지', '', 0], ['s1', '부대의 한 해', '01', 0], ['s1b', '우연 연표', '', 1], ['s2', '앙케이트', '02', 0], ['s2a', '사랑의 작대기', '', 1], ['s2b', '올해 돌아보기', '', 1], ['s3', '포토북', '03', 0], ['s4', '롤링페이퍼', '04', 0]];
  const PLUS = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M7 2v10M2 7h10" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  const ARW = (flip) => `<svg viewBox="0 0 54 30" fill="none" aria-hidden="true"${flip ? ' style="transform:scaleX(-1)"' : ''}><path d="M50 22 C36 6,20 6,6 16 M6 16 l10 -6 M6 16 l10 5" stroke="#bcd8f7" stroke-width="2.2" stroke-linecap="round"/></svg>`;
  const flake = c => `<svg viewBox="0 0 34 34" fill="none" aria-hidden="true"><path d="M17 4 V30 M5.7 10.5 L28.3 23.5 M28.3 10.5 L5.7 23.5 M17 9 l-4 -3 M17 9 l4 -3 M17 25 l-4 3 M17 25 l4 3 M9.8 12.8 l.4 -5 M9.8 12.8 l-4.6 2 M24.2 21.2 l-.4 5 M24.2 21.2 l4.6 -2 M24.2 12.8 l-.4 -5 M24.2 12.8 l4.6 2 M9.8 21.2 l.4 5 M9.8 21.2 l-4.6 -2" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/></svg>`;
  const sprig = '<svg class="a-sprig" viewBox="0 0 120 60" aria-hidden="true"><g stroke="#2f7a5b" stroke-width="3" stroke-linecap="round" fill="none"><path d="M6 44 C36 40,74 34,114 14" stroke="#5b4030"/><path d="M22 42 l-6 -16 M22 42 l4 14 M38 39 l-8 -17 M38 39 l7 15 M54 35 l-8 -18 M54 35 l9 14 M70 31 l-7 -17 M70 31 l11 12 M86 25 l-5 -15 M86 25 l12 9 M100 20 l-2 -12 M100 20 l12 5"/></g><g fill="#d6453d"><circle cx="30" cy="47" r="6"/><circle cx="42" cy="51" r="5"/><circle cx="37" cy="40" r="4.6"/></g><g fill="#fff" opacity=".9"><circle cx="28" cy="45" r="1.6"/><circle cx="40.6" cy="49.4" r="1.3"/><path d="M14 26 q4 -5 7 0Z M44 17 q5 -5 8 1Z M78 10 q5 -5 8 1Z"/></g></svg>';
  function lights(n = 15) { // 전구 줄
    let s = '', d = 'M0 6'; const W = 1200, C = ['#ff7a6e', '#ffd56b', '#7fe0a8', '#7fcfff', '#ffb3d1'];
    for (let i = 0; i < n; i++) { const x0 = i * W / n, x1 = (i + 1) * W / n, xm = (x0 + x1) / 2; d += ` Q${xm.toFixed(0)} ${i % 2 ? 40 : 46} ${x1.toFixed(0)} 6`; s += `<g transform="translate(${xm.toFixed(0)} ${i % 2 ? 23 : 26})"><rect x="-3" y="-2" width="6" height="6" rx="1.5" fill="#35425f"/><path class="a-bulb" style="animation-delay:-${(i * .37 % 2.4).toFixed(2)}s" d="M0 3 C6 5,6.5 13,0 18 C-6.5 13,-6 5,0 3Z" fill="${C[i % 5]}"/></g>`; }
    return `<svg class="a-lights" viewBox="0 0 1200 54" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="${d}" stroke="#0d1830" stroke-width="2.4" fill="none"/>${s}</svg>`;
  }
  const hill = () => `<svg class="a-land" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 210 C220 120,430 190,640 160 S1060 90,1290 150 S1520 170,1600 140 V420 H0Z" fill="#b9d0ea"/>${[[90, 176, 1.5], [170, 196, 1.1], [1370, 142, 1.6], [1460, 164, 1.2], [1280, 156, 1], [470, 178, 1], [540, 172, .8]].map(a => pine(a[0], a[1], a[2], '#2c5a5c')).join('')}<path d="M0 270 C260 200,520 280,820 238 S1330 210,1600 262 V420 H0Z" fill="#dce8f6"/><g transform="translate(1010 196)"><rect x="-70" y="0" width="140" height="84" fill="#6b4650"/><path d="M-90 6 L0 -58 L90 6Z" fill="#fff"/><rect x="-48" y="22" width="32" height="32" rx="3" fill="#ffd98a"/><rect x="16" y="22" width="32" height="32" rx="3" fill="#ffd98a"/><path d="M-32 22 V54 M-48 38 H-16 M32 22 V54 M16 38 H48" stroke="#6b4650" stroke-width="3"/><rect x="-11" y="40" width="22" height="44" rx="3" fill="#3d2832"/><rect x="38" y="-54" width="15" height="28" fill="#6b4650"/><rect x="34" y="-59" width="23" height="8" rx="4" fill="#fff"/></g><path d="M0 330 C300 280,620 340,900 306 S1400 290,1600 326 V420 H0Z" fill="#f6faff"/>${pine(250, 262, 1.9, '#1f4a4a')}${pine(1240, 262, 1.7, '#1f4a4a')}<g transform="translate(700 296)"><circle r="30" fill="#fff"/><circle cy="-42" r="21" fill="#fff"/><path d="M-20 -58 h40 M-13 -58 v-18 h26 v18Z" stroke="#33415c" stroke-width="5" fill="#33415c" stroke-linejoin="round"/><circle cx="-7" cy="-45" r="2.6" fill="#33415c"/><circle cx="7" cy="-45" r="2.6" fill="#33415c"/><path d="M0 -39 l16 4 -16 3Z" fill="#f08a2e"/><path d="M-19 -26 q19 9 38 0" stroke="#d6453d" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M12 -23 l5 18" stroke="#d6453d" stroke-width="7" stroke-linecap="round"/></g></svg>`;

  const headH = (no, t, note, btn = '') => `<div class="a-sh"><span class="a-lab">${no}${cap('s')}</span><h2>${t}</h2>${sprig}<span class="a-pen">${note}</span>${btn}</div>`;
  const edBtn = (a, t) => can('edit') ? `<button type="button" class="a-eb" data-a="${a}">${PLUS}${t}</button>` : '';
  const empty = (t, d) => `<div class="a-emp"><span>${flake('#9fc6ec')}</span><b>${t}</b><p>${d}</p></div>`;

  function yearsH() {
    const now = +kst().slice(0, 4), Y = [...new Set([now, ...((S.D && S.D.years) || []), S.y])].sort((a, b) => b - a), C = ['#b5483e', '#2f6b52', '#34425e', '#8a5a1c', '#5d4a78'];
    return `<div class="a-shelf">${Y.map((y, i) => `<button type="button" class="a-spine${y === S.y ? ' on' : ''}" data-y="${y}" style="--c:${C[(now - y + 50) % 5]}" aria-pressed="${y === S.y}"><b>${y}</b><small>우연 앨범</small></button>`).join('')}<span class="a-spine new" aria-hidden="true"><b>${Math.max(now, Y[0]) + 1}</b><small>빈 자리</small></span>${cap('sh')}</div>`;
  }
  function heroH() {
    const L = S.D ? book().slice(-3) : [], K = ['snowyard', 'fireworks', 'blossom'], T = ['눈 오는 마당', '불꽃놀이', '벚꽃 소풍'];
    const P = i => L[i] ? { h: pic(L[i].p, L[i].c), c: L[i].c || '올해의 한 장', a: ` data-lb="${esc(L[i].p)}"` } : { h: photo(K[i]), c: T[i], a: '' };
    const f = (i, cls, tape, st) => { const p = P(i); return `<figure class="a-pol ${cls}"${p.a}>${i === 0 ? cap() : ''}<i class="a-tape ${tape}" style="${st}"></i><div class="im">${p.h}</div><figcaption>${esc(p.c)}</figcaption></figure>`; };
    const toc = [['부대의 한 해', '숫자 쪽지 · 필름 연표'], ['앙케이트', '폴라로이드 시상식'], ['포토북', '한 장씩 넘겨 보기'], ['롤링페이퍼', '큰 종이 한 장']], cs = ['#b5483e', '#2f6b52', '#b9831b', '#34425e'];
    return `<header class="a-hero" id="jal-s0">${lights()}<div class="a-wrap"><div class="a-hg"><div class="a-tt">
      <span class="a-lab">FREE COMPANY 우연 · 연말 기록</span><h1>연말 앨범</h1>
      <span class="a-vol"><svg viewBox="0 0 182 76" fill="none" aria-hidden="true"><path d="M20 40 C16 14,70 4,112 8 C152 12,176 26,170 46 C164 66,110 72,66 68 C30 64,8 54,14 34 C18 22,34 14,52 12" stroke="#ff9a8f" stroke-width="2.4" stroke-linecap="round"/></svg>${S.y} 겨울호</span>
      <p class="a-lead">사진을 붙이고, 옆에 한 줄씩 적어 두었어요. 한 해의 우연을 풀과 테이프로 묶은 앨범 한 권이에요.</p>
      <p class="a-ylb">어느 해의 앨범을 꺼낼까요</p>${yearsH()}<span class="a-yh">← 해마다 한 권씩 꽂혀요</span></div>
      <div class="a-stack">${f(1, 'p2', 't-g', 'left:70px;top:-12px')}${f(0, 'p1', '', 'left:140px;top:-13px;--tr:3deg')}${f(2, 'p3', 't-m', 'left:60px;top:-12px;--tr:-6deg')}</div></div>
      <div class="a-tabs">${toc.map((t, i) => `<button type="button" class="a-tk" data-sec="s${i + 1}" style="--c:${cs[i]};--r:${[-1, .8, -.6, 1][i]}deg">${cap()}<span class="no">${pad2(i + 1)}</span><span class="tx"><b>${t[0]}</b><small>${t[1]}</small></span></button>`).join('')}</div></div></header>`;
  }
  function evH(e, i) {
    const odd = i % 2 === 0, side = e.n ? (/\d/.test(e.n) ? `<span class="stamp" style="--r:${odd ? -6 : 5}deg">${esc(e.n)}</span>` : `<span class="a-pen" style="--r:${odd ? -3 : 3}deg">${esc(e.n)}</span>`) : '';
    const p = e.p && e.p.length ? e.p : null;
    return `<div class="a-fr k-${TAGS[e.k] || 'etc'}"><div class="a-scrap" style="--r:${[-1.2, 1, -.8, 1.2, -1, .9, -1.1][i % 7]}deg">${i % 3 === 1 ? cap('h') : `<i class="a-tape ${TAPE[i % 4]}"></i>`}${can('ev') ? `<button type="button" class="a-more" data-ev="${esc(e.id)}" aria-label="고치기 · 지우기"><i></i><i></i><i></i></button>` : ''}<div class="meta"><span class="dt">${esc(e.d.replace(/-/g, '.'))}</span><span class="a-pill">${esc(e.k)}</span></div><h4>${esc(e.t)}</h4>${e.x ? `<p>${esc(e.x)}</p>` : ''}</div>
      <div class="a-frame"${p ? ` data-lb="${esc(p[0])}" role="button" tabindex="0" aria-label="${esc(e.t)} 사진 크게 보기"` : ''}>${p ? pic(p[0], e.t) : photo(artOf(e))}<span class="fno">UY ${e.d.slice(5, 7)}A</span>${p && p.length > 1 ? `<span class="cnt">${p.length}장</span>` : ''}</div><div class="a-side">${side ? (odd ? ARW() + side : side + ARW(1)) : ''}</div></div>`;
  }
  function s1H() {
    const E = S.D.ev;
    return `<section class="a-sec" id="jal-s1"><div class="a-wrap">${headH('01', '부대의 한 해', `${S.y}년의 숫자 네 개, 그리고 필름 한 줄`, edBtn('st', '숫자 적기'))}
      <div class="a-stats">${stats().map((s, i) => `<div class="a-st ${['grid', 'line', '', 'grid'][i]}" style="--r:${[-1.5, 1, -.8, 1.4][i]}deg;${i === 2 ? '--bg:#f7e6e1' : ''}">${cap(i % 2 ? 'l' : 'r')}<i class="a-tape ${['', 't-g', 't-n', 't-m'][i]}" style="left:${[30, 130, 40, 140][i]}px;top:-13px;--tr:${[-5, 4, -3, 6][i]}deg"></i><div class="t">${esc(s.t)}</div><div class="n">${esc(s.n)}<u>${esc(s.u)}</u></div><div class="a-pen">${esc(s.d)}</div></div>`).join('')}</div>
      <div class="a-tlh" id="jal-s1b"><div><h3>우연 연표 · 필름 한 줄</h3><p>행사가 있는 날마다 사진 한 장과 한 줄을 이어 붙여요.</p></div>${can('ev') ? `<div class="a-addw"><button type="button" class="a-add" data-a="ev">${PLUS}행사 적기</button></div>` : ''}</div>
      ${E.length ? `<div class="a-film">${cap('f')}${E.map(evH).join('')}<div class="a-fend">${can('ev') ? '<button type="button" data-a="ev">다음 장은 여기에</button>' : '<span>다음 장은 여기에</span>'}</div></div>` : empty('아직 붙인 장면이 없어요', can('ev') ? '「행사 적기」를 누르면 첫 장이 붙어요.' : '행사가 생기면 여기에 한 장씩 붙어요.')}</div></section>`;
  }
  const avatar = i => { const bg = ['#f3d9c4', '#cfe0d2', '#d5dcec', '#f1e3ae', '#ecd0d6', '#d2e4ea'][i % 6], fg = ['#b5483e', '#3f6b57', '#34425e', '#b9831b', '#8a4a6a', '#2f7a96'][i % 6]; return `<svg class="ph" viewBox="0 0 160 108" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="160" height="108" fill="${bg}"/><path d="M40 112 C40 84,58 74,80 74 C102 74,120 84,120 112Z" fill="${fg}" opacity=".85"/><circle cx="80" cy="48" r="20" fill="${fg}" opacity=".85"/><path d="M59 44 C59 26,68 20,80 20 C92 20,101 26,101 44Z" fill="#fff"/><path d="M57 40 h46 v9 h-46Z" fill="#e7eef8"/><circle cx="80" cy="18" r="7" fill="#fff"/><path d="M58 70 Q80 82 102 70 L104 79 Q80 92 56 79Z" fill="#fff" opacity=".9"/><g fill="#fff" opacity=".85"><circle cx="22" cy="20" r="2.4"/><circle cx="138" cy="30" r="3"/><circle cx="126" cy="12" r="1.8"/><circle cx="34" cy="58" r="2"/><circle cx="146" cy="74" r="2.2"/></g></svg>`; };
  const eye = (a, i, h) => can('edit') ? `<button type="button" class="a-eye${h ? ' off' : ''}" data-hide="${a}.${i}">${h ? '숨김' : '보임'}</button>` : '';
  function s2H() {
    const V = S.D.sv, no = S.D.can && S.D.can.sv === 0, aw = (V && V.aw) || [], lk = (V && V.lk) || [];
    const A = aw.length ? `<div class="a-aws">${aw.map((a, i) => { const w = a.r[0]; if (!w) return ''; const top = a.r.filter(e => e.v === w.v), nm = top.map(e => e.w).join(' · '), rest = a.r.filter(e => e.v !== w.v).slice(0, 2), c = top.flatMap(e => e.c)[0];
      return `<article class="a-aw${a.h ? ' hid' : ''}" data-aw="${i}" role="button" tabindex="0" aria-label="${esc(a.q)} 자세히"><span class="a-lab${a.q.length > 17 ? ' xs' : ''}" style="--lr:${[-2, 1.5, -1, 2, -1.5, 1][i % 6]}deg">${esc(a.q)}</span><figure class="a-pol" style="--r2:${[1.5, -1.2, .8, -1.6, 1.2, -.8][i % 6]}deg"><div class="im">${avatar(i)}</div><figcaption class="${nm.length > 9 ? 'l3' : nm.length > 6 ? 'l2' : ''}">${esc(nm)}</figcaption></figure><span class="vt"><small>1위</small>${w.v}표</span><p class="ru">${rest.map((e, k) => `<span>${k + 2}위 <b>${esc(e.w)}</b> ${e.v}표</span>`).join(' ')}</p>${c ? `<p class="cm">${esc(c)}</p>` : ''}${eye('aw', i, a.h)}</article>`; }).join('')}</div>` : '';
    const B = lk.length ? `<div class="a-nb">${lk.map((q, i) => { const all = S.more['lk' + i], L = all ? q.a : q.a.slice(0, 3); return `<div class="a-nq${q.h ? ' hid' : ''}"><h4><i>${i + 1}.</i><span>${esc(q.q)}</span>${eye('lk', i, q.h)}</h4><div><div class="a-pi">${L.map(x => `<span>${br(x)}</span>`).join('')}</div>${q.a.length > 3 ? `<button type="button" class="a-mr" data-more="lk${i}">${all ? '접기' : `답변 ${q.a.length - 3}개 더 보기`}</button>` : ''}</div></div>`; }).join('')}</div>` : '';
    return `<section class="a-sec" id="jal-s2"><div class="a-wrap">${headH('02', '앙케이트 결과', V && V.n ? `${V.n}명이 적어 주었어요. 누가 뽑았는지는 비밀이에요` : '누가 뽑았는지는 비밀이에요', edBtn('sv', '결과 붙여넣기'))}
      ${no ? empty('볼 수 있는 권한이 없어요', '운영진에게 말씀해 주세요.') : `<div class="a-sub" id="jal-s2a"><h3>사랑의 작대기</h3><span>문항마다 폴라로이드 한 장 · 누르면 뽑은 이유가 모두 보여요</span></div>${A || empty('아직 결과가 없어요', '앙케이트가 끝나면 여기에 폴라로이드가 걸려요.')}
      <div class="a-sub" id="jal-s2b"><h3>올해 돌아보기</h3><span>공책에 붙인 쪽지 · 답변은 익명이에요</span></div>${B || empty('아직 붙인 쪽지가 없어요', '주관식 답변이 여기에 붙어요.')}`}</div></section>`;
  }
  const LAY = [[[[7, 9, 76, 64, -2]], [[9, 6, 44, 36, 2], [55, 18, 38, 32, -3], [24, 56, 44, 34, -1.5]]], [[[8, 7, 56, 42, 2], [36, 54, 54, 38, -2]], [[7, 10, 78, 64, 1.5]]], [[[8, 7, 42, 38, -2], [53, 15, 39, 34, 3], [26, 54, 48, 38, 1]], [[10, 8, 50, 40, -2], [36, 53, 54, 39, 2]]]];
  function spreads(L) { const R = []; let i = 0, k = 0; while (i < L.length) { const T = LAY[k++ % 3], a = L.slice(i, i + T[0].length); i += a.length; const b = L.slice(i, i + T[1].length); i += b.length; R.push([[T[0], a], [T[1], b]]); } return R; }
  function albumH() {
    const L = book(), R = spreads(L); if (!R.length) return ''; S.sp = Math.max(0, Math.min(S.sp, R.length - 1));
    const pg = ([T, A]) => `<div class="a-pg">${A.map((x, i) => { const t = T[i]; return `<figure class="a-mnt" style="left:${t[0]}%;top:${t[1]}%;width:${t[2]}%;height:${t[3]}%;--r:${t[4]}deg" data-lb="${esc(x.p)}" role="button" tabindex="0" aria-label="사진 크게 보기"><div class="im">${pic(x.p, x.c)}</div><figcaption>${esc(x.c)}</figcaption></figure>`; }).join('')}${A.length ? '' : `<span class="a-wp">다음 장면을 기다리는 쪽</span>`}</div>`;
    return `<div class="a-album">${cap('al')}${R[S.sp].map(pg).join('')}</div><div class="a-anav"><button type="button" class="a-ab" data-sp="-1"${S.sp ? '' : ' disabled'}>‹ 앞 장</button><span>${S.sp * 2 + 1} – ${S.sp * 2 + 2}쪽 / ${R.length * 2}쪽</span><button type="button" class="a-ab" data-sp="1"${S.sp < R.length - 1 ? '' : ' disabled'}>다음 장 ›</button></div>`;
  }
  function s3H() { const L = book(); return `<section class="a-sec" id="jal-s3"><div class="a-wrap">${headH('03', '포토북', L.length ? `같이 찍은 ${L.length}장, 두 쪽씩 넘겨 봐요` : '한 장씩 모아 둘 자리예요', edBtn('pb', '사진 넣기'))}<div id="jal-alb">${albumH() || empty('아직 붙인 사진이 없어요', '연표에 붙인 사진도 여기에 같이 모여요.')}</div></div></section>`; }
  function sheetH() {
    const R = S.D.rp || [], x = R[S.who] || R[0]; if (!x) return '';
    return `<div class="a-to" role="tablist">${R.map((p, i) => `<button type="button" role="tab" aria-selected="${p === x}" class="a-nm${p === x ? ' on' : ''}" data-who="${i}" style="--r:${[-2, 1.5, -1, 2, -1.5, 1][i % 6]}deg">${esc(p.to)}<small>${p.m.length}</small></button>`).join('')}</div>
      <div class="a-sheet">${cap('al')}<div class="ctr"><b class="${x.to.length > 6 ? 'l2' : ''}">${esc(x.to)}</b><span>님에게</span><small>쪽지 ${x.m.length}장 · 쓴 사람은 비밀</small></div><div class="ms">${x.m.map((t, i) => `<p style="--r:${[-1.4, 1, -.6, 1.3, -1, .7][i % 6]}deg;--c:${INK[i % 6]}">${br(t)}</p>`).join('')}</div>${['left:26px;top:30px|#d9a441|s', 'right:30px;top:36px|#2a6f8c|f', 'left:30px;bottom:26px|#2f6b52|f', 'right:28px;bottom:28px|#b5483e|s'].map(d => { const [st, c, k] = d.split('|'); return `<i class="dd" style="${st}">${k === 'f' ? flake(c) : `<svg viewBox="0 0 34 34" fill="none"><path d="M17 4 l3.6 8.4 9 1 -6.8 6 2 9 -7.8 -4.6 -7.8 4.6 2 -9 -6.8 -6 9 -1Z" stroke="${c}" stroke-width="2" stroke-linejoin="round"/></svg>`}</i>`; }).join('')}</div>`;
  }
  function s4H() { const no = S.D.can && S.D.can.rp === 0; return `<section class="a-sec" id="jal-s4"><div class="a-wrap">${headH('04', '롤링페이퍼', '이름표를 고르면 그분의 종이가 펼쳐져요', edBtn('rp', '쪽지 붙여넣기'))}<div id="jal-rp">${no ? empty('볼 수 있는 권한이 없어요', '운영진에게 말씀해 주세요.') : sheetH() || empty('아직 도착한 쪽지가 없어요', '쪽지가 모이면 받는 분마다 종이 한 장이 펼쳐져요.')}</div></div></section>`; }
  function barH() {
    if (S.demo) return `<div class="a-bar"><b>예시로 채운 모습이에요</b><span>이름과 내용은 모두 지어낸 것이고, 저장되지 않아요.</span><button type="button" data-a="undemo">내 앨범으로 돌아가기</button></div>`;
    const own = AU() && window.JamAuth.isOwner && window.JamAuth.isOwner();
    if (S.err) return `<div class="a-bar"><b>${esc(S.err)}</b>${S.old && own ? '<span>새 워커를 올리면 적기 · 사진 · 붙여넣기가 켜져요.</span>' : ''}${own ? '<button type="button" data-a="demo">예시로 채운 모습 보기</button>' : '<button type="button" data-a="retry">다시 불러오기</button>'}</div>`;
    if (S.D && can('edit') && !S.D.ev.length && !S.D.pb.length && !S.D.sv && !S.D.rp) return `<div class="a-bar"><b>${S.y}년 앨범은 아직 비어 있어요</b><span>「행사 적기」부터 시작해 보세요.</span><button type="button" data-a="demo">예시로 채운 모습 보기</button></div>`;
    return '';
  }
  function draw(keep) {
    if (!root) return; const top = host.scrollTop;
    root.innerHTML = (S.D ? heroH() + `<div class="a-wrap">${barH()}</div>` + s1H() + s2H() + s3H() + s4H() : heroH() + `<div class="a-wrap">${S.err ? barH() : '<p class="a-ld">앨범을 꺼내는 중이에요…</p>'}</div>`) + `<footer class="a-end"><p>다음 권은 내년 겨울에 꽂아 둘게요.</p>${hill()}</footer>`;
    watchPics(root); if (keep) host.scrollTop = top; spy();
  }

  /* ---------- 받기 ---------- */
  const blank = () => ({ years: [], ev: [], st: [], pb: [], sv: null, rp: null, can: {} });
  async function load(y, first) {
    S.y = y; S.err = null; S.old = false; S.D = null; S.demo = false; S.who = 0; S.sp = 0; S.more = {}; draw(); const my = S;
    try { const r = await call('GET', '/api/album?y=' + y); if (my !== S || S.y !== y) return; S.D = Object.assign(blank(), r);
      if (first && !r.ev.length && !r.sv && !r.rp && !r.pb.length && r.years.length && r.years[0] !== y) return load(r.years[0]); // 새해 첫날처럼 올해가 비었으면 가장 최근 앨범부터
    } catch (e) { if (my !== S || S.y !== y) return; S.old = e.status === 404; S.D = S.old ? blank() : null; S.err = S.old ? '앨범을 저장할 자리를 준비하고 있어요' : e.status === 401 ? '로그인한 부대원만 볼 수 있어요' : e.message; }
    draw();
  }
  function demo() { const go = () => { S.demo = true; S.keepD = S.D; S.D = JSON.parse(JSON.stringify(window.JAM_ALBUM_DEMO)); S.who = 0; S.sp = 0; draw(true); };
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

  function evDlg(e0) {
    const e = e0 || { d: S.y === +kst().slice(0, 4) ? kst() : `${S.y}-12-24`, t: '', x: '', k: '행사', n: '', p: [] }; let P = [...(e.p || [])], K = e.k, up = 0;
    const d = openDlg(`<div class="a-dlg" role="dialog" aria-modal="true" aria-label="행사 적기"><i class="a-tape" style="left:50%;top:-13px;margin-left:-60px;--w:120px;--tr:-2deg"></i>${dHead(e0 ? '적어 둔 행사 고치기' : '사진 한 장 붙이기')}
      <div class="wg"><label class="wf"><span>날짜</span><input type="date" name="d" value="${esc(e.d)}" min="2013-08-27" max="2100-12-31"></label><label class="wf"><span>제목<em data-c="t"></em></span><input name="t" maxlength="24" value="${esc(e.t)}" placeholder="예: 벚꽃 소풍"></label></div>
      <label class="wf"><span>한 줄 내용<em data-c="x"></em></span><input name="x" maxlength="60" value="${esc(e.x)}" placeholder="어떤 날이었는지 한 줄로 적어 주세요"></label>
      <div class="wf"><span>종류</span><div class="wt">${Object.keys(TAGS).map(t => `<button type="button" class="a-tg" data-k="${t}" aria-pressed="${t === K}">${t}</button>`).join('')}</div></div>
      <label class="wf"><span>도장 <em>안 적어도 돼요</em></span><input name="n" maxlength="12" value="${esc(e.n || '')}" placeholder="예: 3 → 4척 · 47번째 도전"></label>
      <div class="wf"><span>사진 붙이기<em class="pc"></em></span><div class="wd"></div></div>
      <p class="er" hidden></p><div class="wb"><small>저장하면 연표의 날짜 자리에 바로 들어가요</small><button type="button" class="a-ab" data-x>취소</button><button type="button" class="a-ab pri" data-save>저장</button></div></div>`);
    const zone = d.querySelector('.wd'), cnt = () => ['t', 'x'].forEach(k => { d.querySelector(`[data-c="${k}"]`).textContent = `${d.querySelector(`[name="${k}"]`).value.length} / ${k === 't' ? 24 : 60}`; });
    const dp = () => { d.querySelector('.pc').textContent = `${P.length} / 3장`; zone.innerHTML = P.map(p => `<div class="th">${pic(p)}<button type="button" data-rm="${esc(p)}" aria-label="사진 빼기">×</button></div>`).join('') + (P.length < 3 ? `<label class="dz"><input type="file" accept="image/*" multiple hidden>${up ? '사진을 붙이는 중이에요…' : '끌어다 놓거나 눌러서 고르세요'}</label>` : ''); zone.querySelectorAll('img[data-ph]').forEach(fillPic); };
    const add = async fs => { err(d); for (const f of [...fs].filter(f => /^image\//.test(f.type))) { if (P.length >= 3) break; up++; dp(); try { P.push(await upload(f)); } catch (x) { err(d, x.message); } up--; dp(); } };
    cnt(); dp(); d.addEventListener('input', ev => { if (ev.target.name) cnt(); }); d.addEventListener('change', ev => { if (ev.target.type === 'file') add(ev.target.files); });
    d.addEventListener('dragover', ev => { ev.preventDefault(); zone.classList.add('ov'); }); d.addEventListener('dragleave', () => zone.classList.remove('ov')); d.addEventListener('drop', ev => { ev.preventDefault(); zone.classList.remove('ov'); add(ev.dataTransfer.files); });
    d.addEventListener('paste', ev => { if (ev.clipboardData.files.length) { ev.preventDefault(); add(ev.clipboardData.files); } });
    d.addEventListener('click', async ev => {
      const t = ev.target.closest('button'); if (!t) return;
      if (t.dataset.k) { K = t.dataset.k; d.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', b === t)); }
      if (t.dataset.rm) { P = P.filter(p => p !== t.dataset.rm); dp(); }
      if ('save' in t.dataset) { const g = k => d.querySelector(`[name="${k}"]`).value.trim(); if (up) return err(d, '사진이 다 올라간 뒤에 저장해 주세요'); if (!g('d')) return err(d, '날짜를 골라 주세요'); if (!g('t')) return err(d, '제목을 적어 주세요'); busy(t, true, '저장 중');
        try { const r = await call('POST', '/api/album/ev', { y: S.y, e: { id: e.id || '', d: g('d'), t: g('t'), x: g('x'), n: g('n'), k: K, p: P } }); closeDlg(); if (r.y !== S.y) return load(r.y); S.D.ev = r.ev; draw(true); const i = r.ev.findIndex(x => x.id === r.e.id), el = root.querySelectorAll('.a-fr')[i]; if (el) { el.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); el.classList.add('new'); } }
        catch (x) { busy(t, false, '저장'); err(d, x.message); } }
    });
    if (matchMedia('(hover:hover)').matches) d.querySelector('[name="t"]').focus();
  }
  function evMenu(btn) {
    const e = S.D.ev.find(x => x.id === btn.dataset.ev), old = root.querySelector('.a-mm'); if (old) { old.remove(); if (old.dataset.id === e.id) return; }
    const m = document.createElement('div'); m.className = 'a-mm'; m.dataset.id = e.id; m.innerHTML = '<button type="button" data-ed>고치기</button><button type="button" class="del" data-del>지우기</button>'; btn.after(m);
    m.addEventListener('click', async ev => { ev.stopPropagation(); m.remove(); if ('ed' in ev.target.dataset) return evDlg(e); if ('del' in ev.target.dataset) { if (!await window.JamUI.confirm(`「${e.t}」을 연표에서 지울까요?\n붙인 사진도 같이 지워져요.`, { ok: '지우기', danger: true })) return; try { S.D.ev = (await call('POST', '/api/album/evdel', { y: S.y, id: e.id })).ev; draw(true); } catch (x) { window.JamUI.alert(x.message); } } });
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
        if (!await window.JamUI.confirm(`앙케이트 ${((j.sv || {}).aw || []).length}문항, 돌아보기 ${((j.sv || {}).lk || []).length}문항, 쪽지 ${n}장을 넣을까요?${has ? '\n지금 들어 있는 앙케이트와 쪽지는 새 것으로 바뀌어요.' : ''}`, { ok: '넣기' })) return;
        if (j.sv) await saveSv(j.sv); if (j.rp) await save('rp', j.rp); closeDlg(); } catch (e) { err(d, e.message); } });
    const ta = d.querySelector('.ta'), pv = d.querySelector('.pv'), b = d.querySelector('[data-save]'); let X = null; ta.focus();
    ta.addEventListener('input', () => { X = null; b.disabled = true; pv.hidden = true; err(d); if (!ta.value.trim()) return; try { X = readSheet(ta.value); if (rp !== (X.k === 'rp')) { const m = rp ? '이건 앙케이트 시트예요. 롤링페이퍼 탭을 복사해 주세요.' : '이건 롤링페이퍼 시트예요. 앙케이트 탭을 복사해 주세요.'; X = null; throw new Error(m); } if (!X.v.length) { X = null; throw new Error('읽을 내용이 없어요.'); }
      pv.hidden = false; pv.innerHTML = `<b>${X.k === 'rp' ? `롤링페이퍼 · 받는 분 ${X.v.length}명 · 쪽지 ${X.v.reduce((a, x) => a + x.m.length, 0)}장` : X.k === 'aw' ? `사랑의 작대기 · ${X.v.length}문항` : `올해 돌아보기 · ${X.v.length}문항`}${X.who ? ` · ${X.who}명 참여` : ''}</b>${X.drop ? `<span>전화번호처럼 보이는 글 ${X.drop}개는 뺐어요</span>` : ''}`; b.disabled = false; } catch (e) { err(d, e.message); } });
    b.addEventListener('click', async () => { busy(b, true, '저장 중'); try { if (X.k === 'rp') await save('rp', X.v); else { const o = S.D.sv || {}, hid = new Set([...(o.aw || []), ...(o.lk || [])].filter(x => x.h).map(x => x.q)); X.v.forEach(x => { if (hid.has(x.q)) x.h = 1; }); await saveSv({ n: Math.max(X.who, 0) || o.n || 0, aw: X.k === 'aw' ? X.v : o.aw || [], lk: X.k === 'lk' ? X.v : o.lk || [] }); } closeDlg(); } catch (e) { busy(b, false, '저장'); err(d, e.message); } });
  }
  function awDlg(i) {
    const a = S.D.sv.aw[i], d = openDlg(`<div class="a-dlg" role="dialog" aria-modal="true" aria-label="${esc(a.q)}">${dHead(esc(a.q))}${a.r.map((e, k) => `<div class="rk"><span class="a-pill">${1 + a.r.findIndex(x => x.v === e.v)}위</span><b>${esc(e.w)}</b><em>${e.v}표</em></div>${e.c.length ? `<div class="cs">${e.c.map((c, j) => `<p>${br(c)}${can('edit') ? `<button type="button" data-cx="${k}.${j}" aria-label="이 코멘트 빼기">×</button>` : ''}</p>`).join('')}</div>` : ''}`).join('')}</div>`);
    d.addEventListener('click', async ev => { const b = ev.target.closest('[data-cx]'); if (!b) return; if (!await window.JamUI.confirm('이 코멘트를 뺄까요?', { ok: '빼기', danger: true })) return; const [k, j] = b.dataset.cx.split('.').map(Number), v = JSON.parse(JSON.stringify(S.D.sv)); v.aw[i].r[k].c.splice(j, 1); try { await save('sv', v); awDlg(i); } catch (e) { window.JamUI.alert(e.message); } });
  }
  async function pbAdd() {
    const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.multiple = true;
    f.onchange = async () => { const F = [...f.files]; if (!F.length) return; const d = openDlg(`<div class="a-dlg sm" role="dialog" aria-modal="true" aria-label="사진 넣는 중">${dHead('사진 넣는 중')}<p class="pg"></p><p class="er" hidden></p></div>`), pg = d.querySelector('.pg'), add = []; let bad = 0;
      for (let i = 0; i < F.length; i++) { pg.textContent = `${i + 1} / ${F.length}장`; try { add.push({ p: await upload(F[i]), c: '' }); } catch (e) { bad++; err(d, e.message); if (e.status === 429 || e.status === 403) break; } }
      if (add.length) try { await save('pb', [...S.D.pb, ...add]); } catch (e) { return err(d, e.message); }
      if (bad) pg.textContent = `${add.length}장 넣었고 ${bad}장은 못 넣었어요`; else closeDlg(); };
    f.click();
  }
  function lightbox(id) {
    const L = book(); let i = L.findIndex(x => x.p === id); if (i < 0) return;
    const d = openDlg('', 'lb'), dr = () => { const x = L[i], ed = x.own && can('edit'); d.innerHTML = `<figure class="a-lb">${pic(x.p, x.c)}<figcaption>${ed ? `<input maxlength="40" value="${esc(x.c)}" placeholder="사진에 한 줄 적기" aria-label="사진 설명"><button type="button" class="a-ab pri" data-cs>저장</button><button type="button" class="a-ab" data-pr>빼기</button>` : `<span>${esc(x.c)}</span>`}</figcaption></figure>${L.length > 1 ? '<button type="button" class="nv l" data-n="-1" aria-label="앞 사진">‹</button><button type="button" class="nv r" data-n="1" aria-label="다음 사진">›</button>' : ''}<button type="button" class="nv x" data-x aria-label="닫기">×</button>`; d.querySelectorAll('img[data-ph]').forEach(fillPic); };
    dr(); const mv = n => { i = (i + n + L.length) % L.length; dr(); };
    d.addEventListener('click', async ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.n) mv(+b.dataset.n);
      try { if ('cs' in b.dataset) { const c = d.querySelector('input').value.trim(); await save('pb', S.D.pb.map(x => x.p === L[i].p ? { p: x.p, c } : x)); closeDlg(); }
        if ('pr' in b.dataset && await window.JamUI.confirm('이 사진을 포토북에서 뺄까요?', { ok: '빼기', danger: true })) { await save('pb', S.D.pb.filter(x => x.p !== L[i].p)); closeDlg(); } } catch (e) { window.JamUI.alert(e.message); } });
    d.tabIndex = -1; d.focus(); d.addEventListener('keydown', ev => { if (ev.target.tagName === 'INPUT') return; if (ev.key === 'ArrowLeft') mv(-1); if (ev.key === 'ArrowRight') mv(1); });
  }

  /* ---------- 왼쪽 목차 ---------- */
  const navH = () => `<nav class="a-nav" aria-label="앨범 목차"><div class="pn"><button type="button" class="hd" aria-label="목차 열기">${SECS.filter(s => !s[3]).map(s => `<i data-dot="${s[0]}"></i>`).join('')}</button><div class="ls">${cap()}<b class="nt">목차</b>${SECS.map(s => `<button type="button" class="${s[3] ? 'sub' : ''}" data-sec="${s[0]}">${s[2] ? `<em>${s[2]}</em>` : s[3] ? '' : '<em>✻</em>'}<span>${s[1]}</span></button>`).join('')}</div></div></nav>`;
  function goSec(k) { const el = root.querySelector('#jal-' + k) || root.querySelector('#jal-' + k.slice(0, 2)); if (!el) return; host.scrollTo({ top: k === 's0' ? 0 : host.scrollTop + el.getBoundingClientRect().top - host.getBoundingClientRect().top - (k.length > 2 ? 86 : 44), behavior: calm() ? 'auto' : 'smooth' }); }
  function spy() { if (!host) return; let on = 's0'; for (const s of SECS) { const el = root.querySelector('#jal-' + s[0]); if (el && el.getBoundingClientRect().top < 120) on = s[0]; } if (host.scrollTop + host.clientHeight > host.scrollHeight - 40 && root.querySelector('#jal-s4')) on = 's4';
    host.querySelectorAll('.a-nav [data-sec]').forEach(b => b.classList.toggle('on', b.dataset.sec === on)); host.querySelectorAll('.a-nav [data-dot]').forEach(b => b.classList.toggle('on', b.dataset.dot === on.slice(0, 2))); }

  /* ---------- 눈: 화면 전체에 내리고, 누르면 퐁 ---------- */
  function snow(cv) {
    const g = cv.getContext('2d'), slow = calm(), R = (a, b) => a + (b - a) * Math.random(); let W = 0, H = 0, F = [], P = [], raf = 0, last = 0, sc = host.scrollTop, dpr = 1, spr = [];
    const mkSpr = () => { spr = [0, 1, 2].map(k => { const c = document.createElement('canvas'), z = 48 * dpr; c.width = c.height = z; const x = c.getContext('2d'); x.scale(dpr, dpr); x.translate(24, 24); x.lineCap = 'round'; x.shadowColor = 'rgba(20,50,100,.45)'; x.shadowBlur = 3; x.strokeStyle = '#fff'; x.lineWidth = 2.1;
      for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -19); if (k !== 1) { x.moveTo(0, -11); x.lineTo(-5, -16); x.moveTo(0, -11); x.lineTo(5, -16); } if (k !== 2) { x.moveTo(0, -6); x.lineTo(-4.5, -10); x.moveTo(0, -6); x.lineTo(4.5, -10); } x.stroke(); if (k === 1) { x.beginPath(); x.arc(0, -19, 2, 0, 7); x.fillStyle = '#fff'; x.fill(); } x.rotate(Math.PI / 3); } return c; }); };
    const born = (f, top) => { const t = Math.random(); f.k = t < .34 ? 2 : t < .92 ? 1 : 0; f.r = f.k === 2 ? R(8, 15) : f.k === 1 ? R(2, 4.8) : R(9, 15); f.z = f.k === 2 ? R(.8, 1.15) : f.k === 1 ? R(.45, 1) : R(1.2, 1.5); f.x = R(-20, W + 20); f.y = top ? R(-60, -15) : R(-20, H); f.vy = R(26, 52) * f.z * (slow ? .3 : 1); f.sw = R(8, 26); f.sp = R(.35, .9); f.ph = R(0, 7); f.a = R(0, 7); f.va = R(-.7, .7); f.o = f.k === 0 ? R(.22, .38) : R(.75, 1); f.s = (Math.random() * 3) | 0; return f; };
    const size = () => { dpr = Math.min(1.5, devicePixelRatio || 1); W = host.clientWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; mkSpr(); const n = Math.round(Math.min(130, Math.max(36, W * H / 13500)) * (slow ? .5 : 1)); while (F.length < n) F.push(born({}, false)); F.length = n; };
    const xy = f => f.x + Math.sin(f.ph) * f.sw;
    function step(t) { raf = requestAnimationFrame(step); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; const s1 = host.scrollTop, ds = (s1 - sc) * .35; sc = s1; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      for (const f of F) { f.y += f.vy * dt - ds * f.z; f.ph += f.sp * dt; f.a += f.va * dt; if (f.y > H + 24) born(f, true); else if (f.y < -90) { f.y = H + 10; f.x = R(0, W); } const x = xy(f); g.globalAlpha = f.o;
        if (f.k === 2) { g.save(); g.translate(x, f.y); g.rotate(f.a); const q = f.r * 1.26; g.drawImage(spr[f.s], -q, -q, q * 2, q * 2); g.restore(); }
        else if (f.k === 1) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, f.y, f.r, 0, 7); g.fill(); g.globalAlpha = f.o * .35; g.strokeStyle = '#7ea6d6'; g.lineWidth = .8; g.stroke(); }
        else { const h = g.createRadialGradient(x, f.y, 0, x, f.y, f.r); h.addColorStop(0, 'rgba(255,255,255,1)'); h.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = h; g.beginPath(); g.arc(x, f.y, f.r, 0, 7); g.fill(); } }
      for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; const u = p.t / p.l; if (u >= 1) { P.splice(i, 1); continue; }
        if (p.k === 'ring') { g.globalAlpha = (1 - u) * .9; g.strokeStyle = '#fff'; g.lineWidth = 3 * (1 - u) + .5; g.beginPath(); g.arc(p.x, p.y, p.r * (1 + u * 2.6), 0, 7); g.stroke(); }
        else if (p.k === 'tx') { g.globalAlpha = 1 - u * u; g.font = '38px "Nanum Pen Script","Gowun Batang",cursive'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(28,52,96,.75)'; const y = p.y - 16 - 26 * u; g.strokeText('퐁!', p.x, y); g.fillStyle = '#fff'; g.fillText('퐁!', p.x, y); }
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
    const t = ev.target.closest('[data-hide],[data-ev],[data-a],[data-y],[data-sec],[data-who],[data-sp],[data-more],[data-lb],[data-aw],.a-nav .hd'); const mm = root.querySelector('.a-mm'); if (mm && !ev.target.closest('.a-more')) mm.remove(); if (!t) return; const d = t.dataset;
    if (t.classList.contains('hd')) return t.closest('.a-nav').classList.toggle('open');
    if (d.sec) { const n = host.querySelector('.a-nav'); n.classList.remove('open'); return goSec(d.sec); }
    if (d.hide) { const [k, i] = d.hide.split('.'), v = JSON.parse(JSON.stringify(S.D.sv)); v[k][i].h = v[k][i].h ? 0 : 1; t.disabled = true; return save('sv', v).catch(e => window.JamUI.alert(e.message)); }
    if (d.ev) return evMenu(t);
    if (d.y) return +d.y === S.y && !S.err ? null : load(+d.y);
    if (d.lb) return lightbox(d.lb); if (d.aw) return awDlg(+d.aw);
    if (d.who) { S.who = +d.who; root.querySelector('#jal-rp').innerHTML = sheetH(); return; }
    if (d.sp) { S.sp += +d.sp; const a = root.querySelector('#jal-alb'); a.innerHTML = albumH(); a.firstChild.classList.add(+d.sp > 0 ? 'nx' : 'pv'); return watchPics(a); }
    if (d.more) { S.more[d.more] = !S.more[d.more]; return draw(true); }
    if (d.a === 'ev') evDlg(); if (d.a === 'st') stDlg(); if (d.a === 'sv') pasteDlg(false); if (d.a === 'rp') pasteDlg(true); if (d.a === 'pb') pbAdd(); if (d.a === 'retry') load(S.y); if (d.a === 'demo') demo(); if (d.a === 'undemo') { S.demo = false; S.D = S.keepD; S.who = 0; S.sp = 0; draw(true); }
  }
  const onKey = ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[role="button"][data-lb],[role="button"][data-aw]')) { ev.preventDefault(); ev.target.click(); } };
  const onScroll = () => { if (!navRaf) navRaf = requestAnimationFrame(() => { navRaf = 0; spy(); }); };
  const onAuth = () => { if (S && !S.demo && (S.err || !S.D)) load(S.y, true); };

  function mount(el) {
    if (host) unmount(); host = el; S = fresh(); el.classList.add('jal');
    if (!cssEl) { const f = document.createElement('link'); f.rel = 'stylesheet'; f.href = 'https://fonts.googleapis.com/css2?family=Nanum+Pen+Script&display=swap'; document.head.appendChild(f);
      cssEl = document.createElement('style'); cssEl.id = 'jal-css'; cssEl.textContent = KF + CSS.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[{}])\s*([^{}@]+?)\s*\{/g, (m, a, s) => a + s.split(',').map(x => '.jal ' + x.trim()).join(',') + '{') + OWN; document.head.appendChild(cssEl); }
    el.innerHTML = `<div class="a-root"></div>${navH()}<canvas class="a-snow" aria-hidden="true"></canvas>`; root = el.firstChild;
    io = 'IntersectionObserver' in window ? new IntersectionObserver(E => E.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); fillPic(e.target); } }), { root: el, rootMargin: '500px' }) : null;
    el.addEventListener('click', onClick); el.addEventListener('keydown', onKey); el.addEventListener('scroll', onScroll, { passive: true }); addEventListener('jam:auth', onAuth);
    stopSnow = snow(el.querySelector('.a-snow')); load(S.y, true);
  }
  function unmount() { if (!host) return; closeDlg(); if (stopSnow) stopSnow(); stopSnow = null; if (io) io.disconnect(); io = null; host.removeEventListener('click', onClick); host.removeEventListener('keydown', onKey); host.removeEventListener('scroll', onScroll); removeEventListener('jam:auth', onAuth); host.innerHTML = ''; host = root = null; S = null; }
  window.JamAlbum = { mount, unmount, _read: readSheet };
})();
