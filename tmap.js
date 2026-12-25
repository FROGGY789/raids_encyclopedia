/* tmap.js — 🗺️ 보물지도 (상자 위치 찾기 · 지도 종류 · 보상 · 시세 · 업적)
 *
 * 입구 다섯 번째 카드를 처음 누를 때만 받는 코드 (hub.js loadTmap).
 * 데이터: data/tmap/spots.json (등급 · 지역 · 상자 자리, 처음 열 때) · data/tmap/extra.json (얻는 곳 · 보상 · 업적, 그 탭을 처음 열 때)
 *   만드는 법은 tools/tmap-build.js. 좌표 → 그림 위 위치: (좌표 − 1) × (sf / 100) / 41 (gath.js 와 같음).
 * 저장(이 브라우저에만): jamkeon.tmap.f(탭 · 고른 지도 · 지역) · jamkeon.tmap.done(판 곳: "등급줄.지도줄.번호") · jamkeon.tmap.ach(내가 체크한 업적)
 * 시세: 장터 코드(market.js · market-price.js)를 처음 필요할 때 받아 그대로 씀 (gath.js 상세 창과 같은 방식).
 * 권한: 계정 모드면 JamAuth.fixTab('tmap', 탭) 으로 숨긴 탭을 피함. 탭 숨김은 auth.js RULES.
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const FKEY = 'jamkeon.tmap.f', DKEY = 'jamkeon.tmap.done', AKEY = 'jamkeon.tmap.ach';
  const TABS = [['gath', '지도 채집하기'], ['spot', '상자 위치 찾기'], ['kind', '지도 종류'], ['reward', '보상 · 시세'], ['ach', '업적']];
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const MAPURL = m => 'https://v2.xivapi.com/api/asset/map/' + m;
  const fmtC = v => Number(v).toFixed(1);
  const gil = v => Math.round(v).toLocaleString('ko-KR') + '길';

  const css = `
.jb.jtm-host.in{animation-fill-mode:backwards}
.jtm-host{background:radial-gradient(60% 50% at 0% 0%,#fdf1d8,transparent 70%),radial-gradient(50% 50% at 100% 10%,#efe9ff,transparent 70%),radial-gradient(60% 60% at 50% 100%,#eafaf1,transparent 70%),#f7f6fb!important}
.jtm{--ink:#221d3d;--sub:#6b6585;--line:#e7e3f3;--pri:#6d4fe0;--gold:#a8700c;--red:#e2433a;--ok:#16a36a;--card:#ffffffd0;color:var(--ink);max-width:1240px;margin:0 auto;padding:78px clamp(16px,3vw,40px) 70px;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:14px;line-height:20px}
.jtm *{box-sizing:border-box}
.jtm.emb{padding:0;max-width:none;margin:0}.jtm.emb>.seg{margin-top:0}.jtm.emb .cr{display:none}
.jtm [hidden]{display:none!important}
.jtm button{font-family:inherit}
.jtm .card{background:var(--card);border:1px solid #fff;border-radius:22px;box-shadow:0 18px 44px -30px #2a2a6a88;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.jtm .top{margin-bottom:16px}
.jtm h1{margin:0;font:700 50px/1 'Gowun Batang',serif;letter-spacing:-.04em}
.jtm .lead{margin:8px 0 0;color:var(--sub);font-size:13.5px;line-height:22px}
.jtm .seg{position:relative;display:flex;width:max-content;max-width:100%;gap:3px;padding:4px;border-radius:999px;background:#ffffff80;border:1px solid #fff;box-shadow:0 10px 30px -22px #2a2a6a;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);margin:0 0 14px}
.jtm .seg button{all:unset;box-sizing:border-box;position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;height:34px;padding:1.5px 16px 0;line-height:1;border-radius:999px;font-size:13.5px;font-weight:650;color:#4b4760;cursor:pointer;white-space:nowrap;transition:color .25s}
.jtm .seg button.on{color:#fff}
.jtm .seg button:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jtm .seg .ind{position:absolute;left:0;top:0;height:34px;border-radius:999px;background:var(--ink);box-shadow:0 8px 18px -10px var(--ink);transition:transform .32s cubic-bezier(.3,.9,.3,1),width .32s cubic-bezier(.3,.9,.3,1);pointer-events:none}
.jtm .pl{display:inline-flex;align-items:center;justify-content:center;height:22px;padding:0 9px;box-sizing:border-box;line-height:1;border-radius:999px;font-size:12px;font-weight:700;white-space:nowrap;flex:none;background:#ecebf2;color:#4b4668}
.jtm .pl.p8{background:#fde9e4;color:#b4432b}.jtm .pl.p1{background:#e3f5ec;color:#16794d}.jtm .pl.pt{background:#efeaff;color:#5b3fd1}.jtm .pl.pg{background:#fff1d6;color:#9a5a00}.jtm .pl.na{background:#f1f0f5;color:#8a85a0;padding-top:2px}
.jtm .ic{flex:none;width:40px;height:40px;border-radius:9px;background:#2a2740;box-shadow:0 2px 6px rgba(20,20,60,.25);object-fit:cover}
.jtm .emp{padding:40px 20px;text-align:center;color:var(--sub);font-size:13.5px;line-height:22px}
.jtm .emp b{display:block;color:var(--ink);font-size:15px;margin-bottom:2px}
.jtm .more{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;height:34px;margin-top:10px;padding:1px 16px 0;line-height:1;border-radius:999px;background:#fff;border:1px solid var(--line);font-size:13px;font-weight:650;cursor:pointer}
.jtm .na{color:#9a95b2;font-size:12.5px;font-weight:600}
.jtm .cr{margin:36px 0 0;text-align:center;font-size:10.5px;line-height:17px;color:#9a96aa}
.jtm .bd.in{animation:jtmIn .28s cubic-bezier(.2,.8,.2,1) both}@keyframes jtmIn{from{opacity:0;transform:translateY(8px)}}
.jtm .toast{position:fixed;left:50%;bottom:26px;z-index:120;transform:translate(-50%,20px);opacity:0;pointer-events:none;padding:11px 18px 10px;border-radius:999px;background:linear-gradient(180deg,#fffffff0,#fff6e0e0);border:1px solid #fff;box-shadow:0 10px 26px rgba(30,60,140,.2);font-size:13px;font-weight:650;line-height:1.2;color:var(--ink);white-space:nowrap;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);transition:.3s}
.jtm .toast.on{opacity:1;transform:translate(-50%,0)}
/* 두 칸 (왼쪽 지도 목록) */
.jtm .two{display:grid;grid-template-columns:288px minmax(0,1fr);gap:16px;align-items:start}
.jtm .lst{position:sticky;top:70px;max-height:calc(100vh - 90px);overflow:auto;scrollbar-width:thin;padding:12px 10px}
.jtm .lx{display:flex;align-items:center;gap:8px;margin:12px 8px 6px;font-size:12px;line-height:16px;font-weight:800;color:#8a84a3;letter-spacing:.02em}
.jtm .lx:first-child{margin-top:2px}.jtm .lx::after{content:"";flex:1;height:1px;background:var(--line)}
.jtm .gr{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:10px;width:100%;padding:7px 8px;border-radius:14px;cursor:pointer;transition:background .15s}
.jtm .gr:hover{background:#ffffffb8}.jtm .gr.on{background:#efeafe}
.jtm .gr:focus-visible{outline:2px solid var(--pri);outline-offset:-2px}
.jtm .gr .ic{width:34px;height:34px;border-radius:8px}
.jtm .gr b{display:block;font-size:14px;line-height:19px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.jtm .gr small{display:block;font-size:12px;line-height:16px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jtm .gr>span{min-width:0}
.jtm .gr{padding:10px 10px;gap:12px;border-radius:12px}
.jtm .gr{position:relative}
.jtm .gr+.gr::before{content:"";position:absolute;left:60px;right:10px;top:0;height:1px;background:#ece9f5}
.jtm .gr:hover::before,.jtm .gr.on::before,.jtm .gr:hover+.gr::before,.jtm .gr.on+.gr::before{opacity:0}
.jtm .gr .ic{width:38px;height:38px;flex:none}
.jtm .gr .gt{flex:1;display:flex;flex-direction:column;gap:5px}
.jtm .gr .gk{display:flex;gap:4px;align-items:center}
.jtm .gr .gk i{font-style:normal;display:inline-flex;align-items:center;height:18px;padding:0 7px;border-radius:9px;font-size:11px;line-height:1;font-weight:650;color:#6f6a8c;background:#f1eff8;text-box:trim-both cap alphabetic}
.jtm .gr .gk i.g1{color:#2f7a4c;background:#e7f5ec}
.jtm .gr .gk i.g8{color:#5a43c9;background:#efeafe}
.jtm .gr .gk i.gp2{color:#a2601a;background:#fbf0e2}
.jtm .gr small.lp{flex:none;margin-left:auto;text-align:right;font-size:13px;line-height:18px;min-width:64px}
.jtm .gr small.lp{color:var(--gold);font-weight:750;font-variant-numeric:tabular-nums}.jtm .gr small.lp.na{color:#9a95b2;font-weight:600}
.jtm .pick{display:none;margin:0 0 12px}
.jtm .pick select{width:100%;font:inherit;font-size:15px;font-weight:700;color:var(--ink);height:46px;padding:0 40px 0 14px;border-radius:14px;border:1px solid var(--line);background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%23555' stroke-width='1.8' fill='none'/%3E%3C/svg%3E") right 14px center/12px no-repeat;appearance:none;-webkit-appearance:none;cursor:pointer}
.jtm .main{padding:18px;min-width:0}
/* 지도 머리 */
.jtm .hd{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:14px}
.jtm .hd .ic{width:56px;height:56px;border-radius:12px}
.jtm .hd h2{margin:0;font-size:23px;line-height:30px;font-weight:800;letter-spacing:-.02em}
.jtm .tags{display:flex;gap:6px;flex-wrap:wrap;margin-top:5px}
.jtm .hn{min-width:0;flex:1 1 220px}
.jtm .price{margin-left:auto;text-align:right;min-width:150px}
.jtm .price small{display:block;font-size:12px;line-height:17px;color:var(--sub);font-weight:600}
.jtm .price b{display:block;font-size:21px;line-height:28px;font-weight:800;color:var(--gold);font-variant-numeric:tabular-nums}
.jtm .price b.na{font-size:15px;color:#9a95b2}
.jtm .mk{all:unset;cursor:pointer;font-size:12px;line-height:17px;font-weight:700;color:var(--pri)}
.jtm .mk:hover{text-decoration:underline;text-underline-offset:3px}.jtm .mk:focus-visible{outline:2px solid var(--pri)}
.jtm .zs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
.jtm .zc{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;padding:1.5px 14px 0;line-height:1;border-radius:999px;background:#f3f1f9;font-size:13.5px;font-weight:650;color:var(--ink);cursor:pointer;white-space:nowrap;transition:background .15s}
.jtm .zc:hover{background:#e9e6f4}.jtm .zc.on{background:var(--ink);color:#fff}
.jtm .zc i{font-style:normal;font-size:12px;opacity:.65;font-variant-numeric:tabular-nums}
.jtm .zc:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jtm .mb{display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:14px;align-items:start}
.jtm [data-mb]{grid-template-columns:minmax(0,1fr)}.jtm [data-mb]>.map{width:100%;max-width:760px;justify-self:center}
.jtm .map{position:relative;aspect-ratio:1;border-radius:18px;overflow:hidden;background:#d9d2bd linear-gradient(110deg,#d9d2bd 30%,#e9e3d0 50%,#d9d2bd 70%) 0 0/250% 100%}
.jtm .map.ld{animation:jtmSh 1.4s linear infinite}@keyframes jtmSh{to{background-position:-150% 0}}
.jtm .map .ml{position:absolute;inset:0}
.jtm .map img{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .35s}
.jtm .map img.ok{opacity:1}
.jtm .mmsg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:13px;font-weight:650;color:#6b5a32}
.jtm .pin{all:unset;box-sizing:border-box;position:absolute;transform:translate(-50%,-50%);display:grid;place-items:center;width:30px;height:30px;padding-top:0;line-height:1;border-radius:50%;background:var(--red);color:#fff;font-weight:800;font-size:14px;border:2.5px solid #fff;box-shadow:0 3px 10px #0006;cursor:pointer;font-variant-numeric:tabular-nums;transition:width .15s,height .15s,background .15s}
.jtm .pin:hover{z-index:2;filter:brightness(1.08)}
.jtm .bur{display:flex;align-items:center;gap:12px;margin:0 0 12px;padding:11px 14px;border-radius:14px;background:#fff6e2;border:1px solid #f3dfae}
.jtm .bur .bi{flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:#ffe7a6;font-size:18px;line-height:1}
.jtm .bur b{display:block;font-size:14.5px;color:#7a5200;line-height:20px}.jtm .bur small{display:block;font-size:12.5px;color:#8a6a2a;line-height:18px}
.jtm .pin,.jtm .sp .n{font-variant-numeric:normal;letter-spacing:0}
@supports (text-box:trim-both cap alphabetic){.jtm .pin,.jtm .sp .n{padding-top:0;text-box:trim-both cap alphabetic}}
.jtm .pin.dn{background:#8d8aa0}
.jtm .pin.on{z-index:3;width:38px;height:38px;font-size:16px;background:var(--pri);box-shadow:0 0 0 6px #6d4fe055,0 3px 10px #0006}
.jtm .pin:focus-visible{outline:3px solid #ffe7a6;outline-offset:2px}
.jtm .sps{display:flex;flex-direction:column;gap:6px}
.jtm .sp{display:flex;align-items:center;gap:10px;height:46px;padding:0 6px 0 10px;border-radius:14px;background:#f7f6fc;cursor:pointer;transition:background .15s}
.jtm .sp:hover{background:#f0edfa}
.jtm .sp.on{background:#efeafe;box-shadow:inset 0 0 0 2px var(--pri)}
.jtm .sp:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jtm .sp .n{flex:none;display:grid;place-items:center;width:26px;height:26px;padding-top:1px;line-height:1;border-radius:50%;background:var(--red);color:#fff;font-weight:800;font-size:13px;font-variant-numeric:tabular-nums}
.jtm .sp b{flex:1;min-width:0;font-weight:700;font-size:14px;font-variant-numeric:tabular-nums;white-space:nowrap}
.jtm .sp.dn{color:#9d99b3}.jtm .sp.dn .n{background:#8d8aa0}
.jtm .ck{all:unset;box-sizing:border-box;flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:10px;cursor:pointer}
.jtm .ck i{display:grid;place-items:center;width:20px;height:20px;border-radius:6px;border:2px solid #cfcbe0;background:#fff;color:transparent}
.jtm .ck:hover i{border-color:#3fc28a}
.jtm .ck.on i{background:var(--ok);border-color:var(--ok);color:#fff}
.jtm .ck:focus-visible{outline:2px solid var(--pri)}
.jtm .ck svg{display:block}
.jtm .tip{margin:10px 0 0;padding:11px 14px;border-radius:14px;background:#fff8e8;font-size:12.5px;line-height:19px;color:#6e5000;list-style:none}
.jtm .tip li{position:relative;padding-left:11px}.jtm .tip li+li{margin-top:3px}
.jtm .tip li::before{content:"";position:absolute;left:0;top:8px;width:4px;height:4px;border-radius:50%;background:#c9932a}
.jtm .clr{all:unset;box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:100%;height:34px;margin-top:8px;padding-top:1px;line-height:1;border-radius:999px;background:#fff;border:1px solid var(--line);font-size:12.5px;font-weight:700;color:var(--ink);cursor:pointer}
.jtm .clr:hover{background:#faf9fd}.jtm .clr:disabled{opacity:.45;cursor:default}
.jtm .clr:focus-visible{outline:2px solid var(--pri)}
/* 지도 종류 */
.jtm .nts{padding:14px 18px;margin-bottom:14px}
.jtm .nts h3,.jtm .sec h3{margin:0 0 8px;font-size:15px;line-height:22px;font-weight:800}
.jtm .bl{margin:0;padding:0;list-style:none;font-size:13px;line-height:20px;color:#4b4760}
.jtm .bl li{position:relative;padding-left:12px}.jtm .bl li+li{margin-top:3px}
.jtm .bl li::before{content:"";position:absolute;left:1px;top:8px;width:4px;height:4px;border-radius:50%;background:#a59fc0}
.jtm .src{display:inline-flex;align-items:center;justify-content:center;height:18px;margin-left:6px;padding:1px 6px 0;line-height:1;border-radius:6px;background:#f1eff7;color:#8a85a0;font-size:10.5px;font-weight:700;vertical-align:1.5px;white-space:nowrap}@media(min-resolution:1.9dppx){.jtm .src{padding-top:.25px}}
.jtm .kt{padding:4px 16px}
.jtm .kx{display:flex;align-items:center;gap:8px;margin:16px 2px 4px;font-size:15px;font-weight:800}
.jtm .kx:first-child{margin-top:8px}
.jtm .kr{display:grid;grid-template-columns:minmax(0,240px) 170px minmax(0,1fr) 130px;grid-template-areas:"n p a m";gap:8px 16px;align-items:start;padding:12px 2px;border-top:1px solid var(--line)}
.jtm .kn{display:flex;align-items:center;gap:12px;min-width:0}
.jtm .kn b{display:block;font-size:14.5px;line-height:20px;font-weight:700}
.jtm .kn small{display:block;font-size:12px;line-height:17px;color:var(--sub)}
.jtm .kn{grid-area:n}.jtm .kp{grid-area:p}.jtm .kr>.bl,.jtm .kr>.na{grid-area:a}
.jtm .kpr{grid-area:m;text-align:right;font-variant-numeric:tabular-nums;margin-top:2px}
.jtm .kpr small{display:block;font-size:11.5px;line-height:16px;color:var(--sub)}
.jtm .kpr b{display:block;font-size:15px;line-height:21px;font-weight:800;color:var(--gold)}.jtm .kpr b.na{font-size:13px;color:#9a95b2;font-weight:650}
.jtm .kp{display:flex;flex-wrap:wrap;gap:5px;margin-top:9px}.jtm .kr>.bl,.jtm .kr>.na{margin-top:10px}
/* 보상 */
.jtm .pnote{margin:0 0 14px;padding:10px 14px;border-radius:14px;background:#f5f3fb;font-size:12.5px;line-height:19px;color:#5d5a78}
.jtm .rws{list-style:none;margin:0;padding:0}
.jtm .rw{display:flex;align-items:center;gap:10px;min-height:48px;padding:6px 2px;border-top:1px solid #efedf6}
.jtm .rw:first-child{border-top:0}
.jtm .rw .ic{width:32px;height:32px;border-radius:8px}
.jtm .rw .rn{flex:1;min-width:0;font-weight:650;font-size:13.5px;line-height:18px}
.jtm .rw .pb{flex:none;text-align:right;font-size:12.5px;line-height:17px;font-variant-numeric:tabular-nums;min-width:96px}
.jtm .rw .pb b{color:var(--gold);font-weight:800;font-size:13.5px}
.jtm .rw .pq{flex:none;width:92px;text-align:right}
.jtm .sec{margin-top:18px}
.jtm .cg{display:flex;flex-wrap:wrap;gap:6px}
.jtm .cm{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 11px 0 4px;border-radius:999px;background:#f6f4fb;font-size:12.5px;font-weight:650;line-height:1;cursor:pointer;max-width:100%}
.jtm .cm img{width:24px;height:24px;border-radius:999px;flex:none;background:#2a2740}
.jtm .cm>span{padding-top:1.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.jtm .cm em{font-style:normal;color:var(--gold);font-weight:800;padding-top:1.5px;white-space:nowrap}
.jtm .cm em.na{color:#9a95b2;font-weight:650}
.jtm .cm:hover{background:#efebfa}.jtm .cm:focus-visible{outline:2px solid var(--pri)}
.jtm .same{all:unset;cursor:pointer;color:var(--pri);font-weight:700}
.jtm .same:hover{text-decoration:underline;text-underline-offset:3px}
/* 업적 */
.jtm .asum{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:14px 18px;margin-bottom:14px}
.jtm .asum b{font-size:22px;line-height:28px;font-weight:800;font-variant-numeric:tabular-nums}
.jtm .asum small{display:block;font-size:12px;color:var(--sub);font-weight:600}
.jtm .bar{flex:1;min-width:160px;height:10px;border-radius:9px;background:#eceaf4;overflow:hidden}
.jtm .bar i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#8b6cf0,#6d4fe0);transition:width .4s}
.jtm .ag{padding:6px 16px 8px;margin-bottom:12px}
.jtm .agh{display:flex;align-items:center;gap:10px;padding:8px 2px}
.jtm .agh b{font-size:15px;font-weight:800}
.jtm .agh .pl{margin-left:auto}
.jtm .ar{display:flex;align-items:center;gap:10px;min-height:52px;padding:6px 2px;border-top:1px solid #efedf6}
.jtm .ar .ic{width:30px;height:30px;border-radius:7px}
.jtm .ar .vt{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:8px;background:linear-gradient(160deg,#f6d98a,#c98a12);color:#fff}
.jtm .ar .at{flex:1;min-width:0}
.jtm .ar .at b{display:block;font-size:13.5px;line-height:19px;font-weight:700}
.jtm .ar .at small{display:block;font-size:12px;line-height:17px;color:var(--sub)}
.jtm .ar .tl{color:#9a5a00;font-weight:650}
.jtm .ar.dn .at b{color:#8d89a3}
.jtm .ar .pl{min-width:48px}
@media(max-width:1100px){.jtm h1{font-size:42px}.jtm .kr{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"n m" "p p" "a a"}.jtm .kp{margin-top:0}.jtm .kr>.bl,.jtm .kr>.na{margin-top:2px}}
@media(max-width:1000px){.jtm .mb{grid-template-columns:minmax(0,1fr)}.jtm .sps{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr))}}
@media(max-width:900px){.jtm .two{grid-template-columns:minmax(0,1fr)}.jtm .lst{display:none}.jtm .pick{display:block}}
@media(max-width:560px){.jtm{padding:70px 16px 60px}.jtm h1{font-size:34px}.jtm .main{padding:14px}.jtm .seg{width:100%}.jtm .seg button{flex:1 1 auto;min-width:0;padding:1px 8px 0;font-size:13px}
 .jtm .hd .ic{width:48px;height:48px}.jtm .hd h2{font-size:20px;line-height:26px}.jtm .price{margin-left:0;text-align:left;width:100%}
 .jtm .zc{height:32px;padding:1px 12px 0;font-size:13px}.jtm .pin{width:26px;height:26px;font-size:12.5px;border-width:2px}.jtm .pin.on{width:32px;height:32px;font-size:14px}
 .jtm .kt,.jtm .ag{padding-left:12px;padding-right:12px}.jtm .rw .pq{display:none}}
@media(prefers-reduced-motion:reduce){.jtm *,.jtm-host{animation:none!important;transition:none!important}}
.jtm .pin:not(.on){opacity:.86}.jtm .pin:not(.on):hover{opacity:1}
.jtm .pin.on,.jtm .pin.gp.on{background:#6d4fe024!important;color:#4b32c8;border:2.5px solid #6d4fe0;box-shadow:0 0 0 3px #ffffffb3,0 3px 12px #0004;text-shadow:0 0 3px #fff,0 0 2px #fff}
.jtm .thz{grid-column:1/-1;margin-top:4px}
.jtm .thh{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:8px}.jtm .thh b{font-size:14px}.jtm .thh small{font-size:12px;color:var(--sub)}
.jtm .ths{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:10px}
.jtm .th{all:unset;box-sizing:border-box;position:relative;display:block;aspect-ratio:1;border-radius:14px;overflow:hidden;cursor:pointer;background:#d9d2bd;box-shadow:inset 0 0 0 1px #0000001a;transition:transform .15s,box-shadow .15s}
.jtm .th:hover{transform:translateY(-2px);box-shadow:0 6px 16px #3a2c0a2e}
.jtm .th.on{box-shadow:0 0 0 3px var(--pri),0 6px 16px #3a2c0a2e}
.jtm .th:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.jtm .th.dn{opacity:.45;filter:grayscale(.7)}
.jtm .tim{position:absolute;inset:0;background-size:700% 700%;background-repeat:no-repeat;filter:sepia(.25) saturate(1.1)}
.jtm .tx{position:absolute;left:50%;top:50%;width:18px;height:18px;transform:translate(-50%,-50%)}
.jtm .tx::before,.jtm .tx::after{content:"";position:absolute;left:50%;top:50%;width:20px;height:3.5px;border-radius:2px;background:#d6252b;box-shadow:0 0 0 1px #fff8;transform:translate(-50%,-50%) rotate(45deg)}.jtm .tx::after{transform:translate(-50%,-50%) rotate(-45deg)}
.jtm .tn{position:absolute;left:8px;top:8px;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--red);color:#fff;font-weight:800;font-size:13px;line-height:1;padding-top:1.5px;box-sizing:border-box;border:2px solid #fff;box-shadow:0 2px 6px #0005}
@supports (text-box:trim-both cap alphabetic){.jtm .tn{text-box:trim-both cap alphabetic}}
@media(max-width:560px){.jtm .ths{grid-template-columns:repeat(2,1fr)}}
.jtm .gbur{background:#eef8f0;border-color:#cfe8d5}.jtm .gbur .bi{background:#cdebd5}.jtm .gbur b{color:#1f6b3a}.jtm .gbur small{color:#3f7a52}
.jtm .lgd{display:flex;align-items:center;gap:6px;margin:-4px 0 10px;font-size:12.5px;color:var(--sub);line-height:1}
.jtm .lgd span{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;color:#fff}.jtm .lgd span+*{margin-right:8px}
.jtm .lgd .gb,.jtm .lgd .gfi,.jtm .lgd .gsi{margin-left:8px}.jtm .lgd>span:first-child{margin-left:0}
.jtm .gm{background:#c9761e!important}.jtm .gb{background:#2f9a55!important}.jtm .gfi{background:#2f7fd0!important}.jtm .gsi{background:#1b9aa6!important}
.jtm .pin.gp{color:#fff;padding:0}.jtm .pin.gp svg{display:block}
.jtm .pin.gp.on{width:34px;height:34px;box-shadow:0 0 0 4px #fff9,0 3px 10px #0006;z-index:2}
.jtm .gsp{height:auto;min-height:50px;padding:7px 10px}
.jtm .gsp .n{color:#fff;padding:0}.jtm .gsp .n svg{display:block}
.jtm .gtx{min-width:0}.jtm .gtx b{display:block;font-size:13.5px;line-height:19px}.jtm .gtx small{display:block;font-size:12px;line-height:17px;color:var(--sub);font-variant-numeric:tabular-nums}
.jtm .gfs{margin-top:14px;display:grid;gap:10px}
.jtm .gf{display:grid;grid-template-columns:150px minmax(0,1fr);gap:6px 12px;align-items:start;padding:10px 12px;border-radius:14px;background:#f4f8fd}
.jtm .gfn{font-size:13.5px;font-weight:750;line-height:20px}.jtm .gfn small{display:block;font-size:11.5px;font-weight:550;color:var(--sub);line-height:16px}
.jtm .gfl{display:flex;flex-wrap:wrap;gap:6px}
.jtm .wf{display:inline-flex;align-items:center;height:28px;padding:0 10px;border-radius:8px;background:#fff;border:1px solid #d9e6f3;color:#2d5d8a;font-size:12.5px;line-height:1}
@supports (text-box:trim-both cap alphabetic){.jtm .wf{text-box:trim-both cap alphabetic}}
.jtm .gemp{padding:28px 10px 10px;text-align:left}.jtm .gemp b{display:block;margin-bottom:8px}
@media(max-width:560px){.jtm .gf{grid-template-columns:1fr}}
@media(prefers-color-scheme:dark){.jtm .gbur{background:#16281c;border-color:#24442e}.jtm .gbur .bi{background:#24442e}.jtm .gbur b{color:#a6e3b8}.jtm .gbur small{color:#86c39a}.jtm .gf{background:#1a222c}.jtm .wf{background:#1d2a38;border-color:#2a3c50;color:#b6d4f2}}
@media(prefers-color-scheme:dark){
.jtm-host{background:radial-gradient(60% 50% at 0% 0%,#3a2f1a,transparent 70%),radial-gradient(50% 50% at 100% 10%,#2a2347,transparent 70%),#15141b!important}
.jtm{--ink:#eceaf3;--sub:#a09cb0;--line:#34313f;--card:#1f1d28d8;--gold:#f0b648}
.jtm .card{border-color:#2e2b3a}.jtm .seg{background:#1f1d2880;border-color:#2e2b3a}.jtm .seg button{color:#c9c5d8}.jtm .seg button.on{color:#16151a}
.jtm .pl{background:#2e2b3a;color:#c9c5d8}.jtm .gr:hover{background:#ffffff0d}.jtm .gr.on,.jtm .sp.on{background:#2e2950}
.jtm .gr+.gr::before{background:#ffffff14}
.jtm .gr .gk i{background:#ffffff12;color:#b9b4d6}
.jtm .gr .gk i.g1{background:#2f7a4c33;color:#8fd6a9}
.jtm .gr .gk i.g8{background:#6d4fe033;color:#bfb0ff}
.jtm .gr .gk i.gp2{background:#a2601a33;color:#f0bf86}
.jtm .zc,.jtm .sp,.jtm .cm,.jtm .pnote,.jtm .src{background:#262330;color:var(--ink)}.jtm .zc.on{background:#eceaf3;color:#16151a}
.jtm .tip{background:#3a2f1a;color:#f3dca6}.jtm .clr,.jtm .more,.jtm .pick select,.jtm .ck i{background-color:#15141b;border-color:#34313f;color:var(--ink)}
.jtm .toast{background:#2a2734f0;border-color:#3a3650}.jtm .rw,.jtm .ar,.jtm .kr{border-color:#2e2b3a}.jtm .bar{background:#2e2b3a}}
/* 알약 글씨 가운데: 줄 높이 = 상자 높이 */
.jtm .pl.pl.pl{line-height:22px;padding-top:1px;padding-bottom:0}.jtm .gr .gk.gk i{line-height:18px;padding-top:1px;padding-bottom:0}.jtm .bur .bi.bi{line-height:34px;padding-top:1px;padding-bottom:0}
`;
  let stEl = null;
  function addCss() { if (stEl) return; stEl = document.createElement('style'); stEl.textContent = css; document.head.appendChild(stEl); }

  /* ---------- 저장 ---------- */
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const F = Object.assign({ tab: 'gath', rank: 0, z: {}, gz: {} }, rd(FKEY, {})); if (!F.gz) F.gz = {};
  F.rank = 0; // 지도 종류: 처음 열면 언제나 신생 첫 지도 · 이번 방문 동안만 고른 것을 기억
  if (!TABS.some(t => t[0] === F.tab)) F.tab = 'gath';
  if (!F.z || typeof F.z !== 'object') F.z = {};
  const saveF = () => wr(FKEY, F);
  let DONE = rd(DKEY, {}); if (!DONE || typeof DONE !== 'object' || Array.isArray(DONE)) DONE = {};
  let ACH = new Set((Array.isArray(rd(AKEY, [])) ? rd(AKEY, []) : []).map(Number));
  const saveDone = () => wr(DKEY, DONE), saveAch = () => wr(AKEY, [...ACH]);

  /* ---------- 데이터 ---------- */
  let S = null, X = null, sErr = null, xErr = null, sP = null, xP = null;
  const getJ = p => fetch('./data/tmap/' + p + '?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  function loadS() { return sP || (sP = getJ('spots.json').then(j => { S = j; sErr = null; return j; }, e => { sErr = e; sP = null; throw e; })); }
  let W = { g: {} };
  function loadX() { return xP || (xP = Promise.all([getJ('extra.json'), getJ('where.json').catch(() => ({ g: {} }))]).then(([j, w]) => { X = j; W = w || { g: {} }; xErr = null; return j; }, e => { xErr = e; xP = null; throw e; })); }
  const rankBy = id => S && S.ranks.find(r => r.id === +id);
  const curRank = () => rankBy(F.rank) || (S && S.ranks.find(r => r.x === 0)) || (S && S.ranks[0]);
  const zoneOf = k => (S && S.zones[k]) || ['', '', 100];
  const nSpots = R => R.z.reduce((a, z) => a + z[1].length, 0);
  const dkey = (R, z, i) => `${R.r}.${z}.${i}`;
  const fixT = t => window.JamAuth && window.JamAuth.active && window.JamAuth.fixTab ? window.JamAuth.fixTab('tmap', t) : t;

  /* ---------- 그리기 조각 ---------- */
  const img = (ic, cls) => `<img class="ic${cls ? ' ' + cls : ''}" src="${ICO(ic)}" alt="" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">`;
  const partyPl = R => R.p > 1 ? `<span class="pl p8">최대 ${R.p}명</span>` : '<span class="pl p1">혼자</span>';
  const portalPl = R => R.pt === 2 ? '<span class="pl pg">보물고 포털 확정</span>' : R.pt ? '<span class="pl pt">보물고 포털 있음</span>' : '<span class="pl na">보물고 포털 없음</span>';
  const subOf = R => `${R.p > 1 ? `최대 ${R.p}명` : '혼자'}${R.pt ? ' · 보물고' : ''} · ${R.z.length}개 지역`;
  const CHK = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const VAULT = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M4 9.5C4 6.5 7.6 4 12 4s8 2.5 8 5.5V11H4zM4 12h16v6.5c0 .8-.7 1.5-1.5 1.5h-13C4.7 20 4 19.3 4 18.5zm6.5 1.5v2.5h3v-2.5z"/></svg>';
  // 확장팩별(신생 먼저) 묶음
  function groups() { const out = []; for (let x = 0; x < S.exp.length; x++) { /* 신생부터 */ const L = S.ranks.filter(r => r.x === x); if (L.length) out.push([x, L]); } return out; }
  function listHtml(sel) {
    return `<div class="card lst" role="listbox" aria-label="지도 고르기">${groups().map(([x, L]) => `<div class="lx">${esc(S.exp[x])}</div>${L.map(R => `<button type="button" class="gr${R.id === sel ? ' on' : ''}" data-rank="${R.id}" role="option" aria-selected="${R.id === sel}">${img(R.ic)}<span class="gt"><b>${esc(R.ko)}</b><span class="gk"><i class="${R.p > 1 ? 'g8' : 'g1'}">${R.p > 1 ? `${R.p}명` : '혼자'}</i>${R.pt ? '<i class="gp2">보물고</i>' : ''}</span></span><small class="lp${R.u ? ' na' : ''}" data-lp="${R.id}">${R.u ? '거래 불가' : '…'}</small></button>`).join('')}`).join('')}</div>
      <label class="pick"><select data-rsel aria-label="지도 고르기">${groups().map(([x, L]) => `<optgroup label="${esc(S.exp[x])}">${L.map(R => `<option value="${R.id}" data-ko="${esc(R.ko)}"${R.id === sel ? ' selected' : ''}>${esc(R.ko)}${R.u ? ' · 거래 불가' : ''}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
  }

  /* ---------- 💰 시세 (장터 코드 그대로) ---------- */
  let mkP = null; const PRC = new Map();
  const mkHidden = () => !!(window.JamAuth && window.JamAuth.active && window.JamAuth.can && window.JamAuth.can('market.price') === 'h');
  function loadMK() {
    if (window.JamMarket) return Promise.resolve(window.JamMarket);
    return mkP || (mkP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './market.js?v=' + VER; s.onload = () => window.JamMarket ? ok(window.JamMarket) : no(new Error('market')); s.onerror = () => { mkP = null; no(new Error('market')); }; document.head.appendChild(s); }));
  }
  // 시세: 지도 · 보상 아이디를 잠깐 모았다가 최대 100개씩 한 번에 받음 (동시에 2묶음까지) · 이 페이지를 연 동안 5분 기억
  // 결과 { st: 'ok' | 'none', v: 지금 최저가, w: 서버, a: 최근 2주 판매가 가운데 값, n: 판매 건수 }
  const UNI = 'https://universalis.app/api/v2', PC = new Map(); let wait = [], pT = 0, pRun = 0; const PQ = [];
  const med = L => { if (!L.length) return null; const a = L.slice().sort((x, y) => x - y), m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
  function priceOf(id) {
    id = +id; const c = PC.get(id); if (c && Date.now() - c.at < 5 * 60e3) return c.q;
    const q = new Promise((ok, no) => wait.push([id, ok, no]));
    PC.set(id, { at: Date.now(), q }); q.catch(() => PC.delete(id));
    clearTimeout(pT); pT = setTimeout(flushP, 30);
    return q;
  }
  function flushP() { const W = wait; wait = []; for (let i = 0; i < W.length; i += 100) PQ.push(W.slice(i, i + 100)); pumpP(); }
  function pumpP() {
    while (pRun < 2 && PQ.length) {
      const W = PQ.shift(); pRun++;
      fetchBatch(W.map(w => w[0])).then(out => W.forEach(([id, ok]) => ok(out[id] || { st: 'none' })), e => W.forEach(w => w[2](e))).finally(() => { pRun--; pumpP(); });
    }
  }
  function fetchBatch(ids) {
    return loadMK().then(M => M.loadMeta().then(meta => {
      const st = M.settings(), one = st.server && st.server !== 'dc' ? (meta.servers || []).find(x => x.key === st.server) : null, nm = {};
      (meta.servers || []).forEach(x => { nm[x.key] = x.name; });
      const scope = encodeURIComponent(one ? one.key : meta.dc || '한국'), ac = new AbortController(), to = setTimeout(() => ac.abort(), 20000);
      return fetch(`${UNI}/${scope}/${ids.join(',')}?listings=1&entries=20&entriesWithin=1209600`, { signal: ac.signal })
        .then(r => { if (r.status === 404) return {}; if (!r.ok) throw new Error('시세 서버 응답 ' + r.status); return r.json(); })
        .finally(() => clearTimeout(to))
        .then(d => {
          const items = ids.length === 1 ? { [ids[0]]: d } : (d && d.items) || {}, out = {}, since = Date.now() / 1000 - 14 * 86400;
          ids.forEach(id => {
            const o = items[id]; if (!o) return;
            const l = (o.listings || [])[0], h = (o.recentHistory || []).filter(x => x.timestamp >= since).map(x => x.pricePerUnit);
            out[id] = { st: l ? 'ok' : 'none', v: l ? l.pricePerUnit : null, w: l ? (one ? one.name : nm[String(l.worldID)] || '') : '', a: med(h), n: h.length };
          });
          return out;
        });
    }));
  }
  // 장터 설정(기준 서버)을 바꾸면 기억한 시세를 버림
  addEventListener('jam:mkt-settings', () => PC.clear());
  const avgTxt = r => r && r.a != null ? `최근 판매 ${gil(r.a)}` : '';
  // 왼쪽 목록 · 폰 선택 상자에 지도 시세 채우기 (30종을 한 번에)
  function listPrices() {
    S.ranks.forEach(R => {
      if (R.u) return;
      priceOf(R.id).then(r => r, () => ({ st: 'err' })).then(r => {
        const t = r.st === 'ok' ? gil(r.v) : '시세 없음';
        body.querySelectorAll(`[data-lp="${R.id}"]`).forEach(el => { el.textContent = t; el.classList.toggle('na', r.st !== 'ok'); });
        body.querySelectorAll(`[data-rsel] option[value="${R.id}"]`).forEach(o => { o.textContent = `${o.dataset.ko} · ${r.st === 'ok' ? gil(r.v) : '시세 없음'}`; });
      });
    });
  }
  function goMarket(id, nm) { loadMK().then(M => { M.go('price', { id: +id, n: nm }); if (window.JamHub && window.JamHub.go) window.JamHub.go('market'); }, () => toast('장터를 못 열었어요')); }

  /* ---------- 화면 ---------- */
  let host = null, root = null, body = null, sel = -1;
  function shell() {
    host.innerHTML = `<div class="jtm${EMB ? ' emb' : ''}">${EMB ? '' : '<div class="top"><h1>보물지도</h1><p class="lead">손에 든 지도를 고르면 상자가 묻힐 수 있는 자리를 실제 지도에 모두 찍어 드려요</p></div>'}
      <nav class="seg" aria-label="보물지도 메뉴"><i class="ind" aria-hidden="true"></i>${TABS.map(([k, t]) => `<button type="button" data-tab="${k}" class="${F.tab === k ? 'on' : ''}"${F.tab === k ? ' aria-current="page"' : ''}>${t}</button>`).join('')}</nav>
      <div class="bd"></div>
      <p class="cr">FINAL FANTASY XIV 의 아이템 이름 · 아이콘 · 지도 등 게임 이미지와 데이터의 저작권은 SQUARE ENIX 에 있어요. © SQUARE ENIX CO., LTD. All Rights Reserved.</p>
      <div class="toast" role="status" aria-live="polite"></div></div>`;
    root = host.firstChild; body = root.querySelector('.bd');
    placeInd(false); bind();
  }
  function placeInd(anim) {
    const ind = root && root.querySelector('.seg .ind'), on = root && root.querySelector('.seg .on'); if (!ind || !on) return;
    if (!anim || RM) ind.style.transition = 'none';
    const sg = ind.parentNode, a = on.getBoundingClientRect(), b = sg.getBoundingClientRect(), k = sg.offsetWidth ? b.width / sg.offsetWidth || 1 : 1;
    ind.style.transform = `translate(${(a.left - b.left) / k - sg.clientLeft}px,${(a.top - b.top) / k - sg.clientTop}px)`; ind.style.width = a.width / k + 'px'; ind.style.height = a.height / k + 'px';
    if (!anim || RM) { void ind.offsetWidth; ind.style.transition = ''; }
  }
  let toastT = 0;
  function toast(t) { const el = root && root.querySelector('.toast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 1900); }
  function anim() { if (RM) return; body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); }
  const errBox = (t, e, k) => `<div class="card emp"><b>${t}</b>${esc(e.message)}<br><button type="button" class="more" data-retry="${k}">다시 시도</button></div>`;

  // 다시 그려도 왼쪽 지도 목록 스크롤은 그대로
  function draw(an) {
    const l = root && root.querySelector('.lst'), y = l ? l.scrollTop : 0;
    draw0(an);
    const n = root && root.querySelector('.lst'); if (n && y) n.scrollTop = y;
  }
  function draw0(an) {
    if (!root) return;
    if (!S) { body.innerHTML = sErr ? errBox('보물지도 데이터를 못 불러왔어요', sErr, 's') : '<div class="card emp">보물지도 데이터 받는 중…</div>'; return; }
    if (F.tab !== 'spot' && !X) {
      body.innerHTML = xErr ? errBox('지도 정보를 못 불러왔어요', xErr, 'x') : '<div class="card emp">지도 정보 받는 중…</div>';
      if (!xErr) loadX().then(() => draw(true), () => draw(false));
      return;
    }
    if (F.tab === 'gath') drawGath(); else if (F.tab === 'spot') drawSpot(); else if (F.tab === 'kind') drawKind(); else if (F.tab === 'reward') drawReward(); else drawAch();
    if (an) anim();
  }

  /* ----- ⛏ 지도 채집하기 ----- */
  const MINER = n => n[2] === '광맥' || n[2] === '바위터';
  const GK = n => MINER(n) ? 'gm' : n[2] === '낚시터' ? 'gfi' : n[2] === '작살 낚시터' ? 'gsi' : 'gb';
  const ICF = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M14 3v11a4 4 0 0 1-8 0v-2M6 12l-2 2"/></svg>';
  const ICS = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M12 22V5M7 3v5a5 5 0 0 0 10 0V3M12 2v3"/></svg>';
  const GI = n => ({ gm: ICM, gfi: ICF, gsi: ICS })[GK(n)] || ICB;
  const ICM = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M4 9c4-4 12-4 16 0M12 7.5 6 20"/></svg>';
  const ICB = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M19 4C10 4 5 8.5 5 15c0 1.3.3 2.6.8 3.7L4 20.5 5.4 22l1.9-1.9c1.1.6 2.4.9 3.7.9 6.5 0 8-6 8-17zm-9.4 14 7-7"/><path d="M8.5 16.5 15 10" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>';
  function drawGath() {
    const R = curRank(); F.rank = R.id;
    const g = W.g && W.g[R.id];
    const head = `<div class="hd">${img(R.ic)}<div class="hn"><h2>${esc(R.ko)}</h2><div class="tags">${partyPl(R)}${portalPl(R)}</div></div>
        <div class="price"><small>지금 거래소 최저가</small><b class="na" data-hp="${R.id}">불러오는 중…</b><span data-hpx></span></div></div>`;
    if (!g || (!g.n.length && !g.f.length)) {
      body.innerHTML = `<div class="two">${listHtml(R.id)}<div class="card main">${head}
        <div class="emp gemp"><b>채집으로 얻는 지도가 아니에요</b>${acqHtml(R.id)}</div></div></div>`;
      headPrice(R); listPrices(); return;
    }
    if (g.fs && !g._m) { g.n = g.n.concat(g.fs); g._m = 1; }
    const zs = [...new Set(g.n.map(n => n[0]))];
    const has = k => g.n.some(n => GK(n) === k);
    let zk = F.gz[R.id] != null ? String(F.gz[R.id]) : null; if (!zs.includes(zk)) zk = zs[0];
    const cnt = k => g.n.filter(n => n[0] === k).length;
    const fsn = new Set((g.fs || []).map(n => n[1]));
    const fk = ['낚', '작살'].map(k => [k, g.f.filter(f => f[0] === k && !fsn.has(f[2]))]).filter(x => x[1].length);
    body.innerHTML = `<div class="two">${listHtml(R.id)}<div class="card main">${head}
      <div class="bur gbur"><span class="bi" aria-hidden="true">⛏</span><div><b>이 지도가 나오는 채집터</b><small>레벨 ${g.lv || '—'} 보통 채집터에서 가끔 나와요 · 미지·전설 채집터에서는 안 나와요 · 공개 위키에 적힌 곳이라 전부가 아닐 수 있어요</small></div></div>
      ${zs.length ? `<div class="zs" role="group" aria-label="지역 고르기">${zs.map(k => `<button type="button" class="zc${k === zk ? ' on' : ''}" data-gzone="${k}" aria-pressed="${k === zk}">${esc(zoneOf(k)[0])}<i>${cnt(k)}</i></button>`).join('')}</div>
      <div class="lgd">${has('gm') ? `<span class="gm">${ICM}</span>광부` : ''}${has('gb') ? `<span class="gb">${ICB}</span>원예가` : ''}${has('gfi') ? `<span class="gfi">${ICF}</span>낚시` : ''}${has('gsi') ? `<span class="gsi">${ICS}</span>작살 낚시` : ''}</div>
      <div class="mb" data-gmb></div>` : ''}
      ${fk.length ? `<div class="gfs">${fk.map(([k, L]) => `<div class="gf"><div class="gfn">${FISHN[k][0]}<small>${FISHN[k][1]}</small></div><div class="gfl">${L.map(f => `<span class="wf">${esc(f[1])} · ${esc(f[2])}</span>`).join('')}</div></div>`).join('')}</div>` : ''}
      </div></div>`;
    gsel = -1; if (zs.length) drawGZone(R, zk);
    headPrice(R); listPrices();
  }
  function drawGZone(R, zk) {
    const g = W.g[R.id], L = g.n.map((n, i) => [n, i]).filter(([n]) => n[0] === zk), Z = zoneOf(zk), sf = Z[2] || 100, pc = v => ((v - 1) * sf / 100 / 41 * 100).toFixed(2);
    const mb = body.querySelector('[data-gmb]'); if (!mb) return;
    mb.innerHTML = `<div class="map ld" data-pz><div class="ml" data-pz-layer><img alt="${esc(Z[0])} 지도" src="${MAPURL(Z[1])}" draggable="false">${L.map(([n, i]) => `<button type="button" class="pin gp ${GK(n)}" style="left:${pc(n[3])}%;top:${pc(n[4])}%" data-gpin="${i}" aria-label="${esc(n[1])} ${esc(n[2])} X ${fmtC(n[3])} Y ${fmtC(n[4])}">${GI(n)}</button>`).join('')}</div><span class="mmsg">지도 불러오는 중…</span></div>
      <div><div class="sps">${L.map(([n, i]) => `<div class="sp gsp" data-grow="${i}" tabindex="0" role="button" aria-label="${esc(n[1])} 지도에서 보기"><span class="n ${GK(n)}">${GI(n)}</span><div class="gtx"><b>${esc(n[1])}</b><small>${GK(n) === 'gsi' ? '작살' : esc(n[2])} · X ${fmtC(n[3])} · Y ${fmtC(n[4])}</small></div></div>`).join('')}</div>
        <ul class="tip"><li>목록을 누르면 지도에서 그 자리가 강조돼요</li><li>지도는 18시간에 한 장만 채집으로 얻을 수 있어요</li></ul></div>`;
    const mp = mb.querySelector('.map'), im = mp.querySelector('img'), msg = mp.querySelector('.mmsg');
    const ok = () => { im.classList.add('ok'); mp.classList.remove('ld'); if (msg) msg.remove(); };
    if (im.complete && im.naturalWidth) ok(); else { im.onload = ok; im.onerror = () => { mp.classList.remove('ld'); if (msg) msg.textContent = '지도를 못 불러왔어요'; }; }
  }
  let gsel = -1;
  // 지도가 확대돼 있으면 고른 자리가 보이게 옮김 (mapzoom.js)
  const focusPin = p => { const mp = p && p.closest('[data-pz]'); if (mp && window.JamPZ) window.JamPZ.focus(mp, parseFloat(p.style.left), parseFloat(p.style.top)); };
  function gpick(i) {
    const R = curRank(), n = W.g[R.id] && W.g[R.id].n[i]; if (!n) return;
    if (gsel === i) { gsel = -1; body.querySelectorAll('[data-gpin].on,[data-grow].on').forEach(e => e.classList.remove('on')); return; }
    gsel = i;
    body.querySelectorAll('[data-gpin]').forEach(p => p.classList.toggle('on', +p.dataset.gpin === i));
    focusPin(body.querySelector(`[data-gpin="${i}"]`));
    body.querySelectorAll('[data-grow]').forEach(p => p.classList.toggle('on', +p.dataset.grow === i));
  }

  /* ----- 📍 상자 위치 찾기 ----- */
  function drawSpot() {
    const R = curRank(); F.rank = R.id;
    let zk = F.z[R.id]; if (!R.z.some(z => z[0] === zk)) zk = R.z[0][0];
    sel = -1;
    body.innerHTML = `<div class="two">${listHtml(R.id)}<div class="card main">
      <div class="hd">${img(R.ic)}<div class="hn"><h2>${esc(R.ko)}</h2><div class="tags">${partyPl(R)}${portalPl(R)}<span class="pl">${esc(S.exp[R.x])} · ${R.z.length}개 지역 · 상자 ${nSpots(R)}곳</span></div></div>
        <div class="price"><small>지금 거래소 최저가</small><b class="na" data-hp="${R.id}">불러오는 중…</b><span data-hpx></span></div></div>
      <div class="bur"><span class="bi" aria-hidden="true">📦</span><div><b>상자가 묻혀 있을 수 있는 자리</b><small>지도를 해독하면 아래 번호 중 한 곳에 상자가 있어요 · 지도를 얻는 곳은 「지도 종류」 탭에서 볼 수 있어요</small></div></div>
      <div class="zs" role="group" aria-label="지역 고르기">${R.z.map(([k, pts]) => `<button type="button" class="zc${k === zk ? ' on' : ''}" data-zone="${k}" aria-pressed="${k === zk}">${esc(zoneOf(k)[0])}<i>${pts.length}</i></button>`).join('')}</div>
      <div class="mb" data-mb></div></div></div>`;
    drawZone(R, zk);
    headPrice(R); listPrices();
  }
  const THS = 7; // 확대 배율 (게임 속 지도 그림과 비슷한 넓이)
  const thp = (v, sf) => { const q = (v - 1) * sf / 100 / 41; return (Math.min(1, Math.max(0, (q * THS - 0.5) / (THS - 1))) * 100).toFixed(2) + '%'; };
  function drawZone(R, zk) {
    sel = -1;
    const z = R.z.find(x => x[0] === zk), Z = zoneOf(zk), sf = Z[2] || 100, pc = v => ((v - 1) * sf / 100 / 41 * 100).toFixed(2);
    const mb = body.querySelector('[data-mb]'); if (!mb || !z) return;
    const isD = () => false;
    mb.innerHTML = `<div class="map ld" data-pz><div class="ml" data-pz-layer><img alt="${esc(Z[0])} 지도" src="${MAPURL(Z[1])}" draggable="false">${z[1].map(([x, y], i) => `<button type="button" class="pin${isD(i) ? ' dn' : ''}" style="left:${pc(x)}%;top:${pc(y)}%" data-pin="${i}" aria-label="${i + 1}번 자리 X ${fmtC(x)} Y ${fmtC(y)}">${i + 1}</button>`).join('')}</div><span class="mmsg">지도 불러오는 중…</span></div>
      <div class="thz"><div class="thh"><b>지도 그림으로 찾기</b><small>해독한 지도에 보이는 그림과 비슷한 칸을 골라 주세요 · 빨간 ✕ 자리가 상자예요</small></div>
        <div class="ths">${z[1].map(([x, y], i) => `<button type="button" class="th${isD(i) ? ' dn' : ''}" data-th="${i}" aria-label="${i + 1}번 자리 그림"><span class="tim" style="background-image:url('${MAPURL(Z[1])}');background-position:${thp(x, sf)} ${thp(y, sf)}"></span><span class="tx" aria-hidden="true"></span><span class="tn">${i + 1}</span></button>`).join('')}</div></div>`;
    const mp = mb.querySelector('.map'), im = mp.querySelector('img'), msg = mp.querySelector('.mmsg');
    const ok = () => { im.classList.add('ok'); mp.classList.remove('ld'); if (msg) msg.remove(); };
    if (im.complete && im.naturalWidth) ok(); else { im.onload = ok; im.onerror = () => { mp.classList.remove('ld'); if (msg) msg.textContent = '지도를 못 불러왔어요'; }; }
  }
  function priceHtml(r, id, nm) {
    if (r.st === 'ut') return ['거래 불가', ''];
    const bits = [];
    if (r.st === 'ok' && r.w) bits.push(esc(r.w) + ' 최저가');
    if (r.a != null) bits.push(avgTxt(r));
    if (r.st !== 'err' && !mkHidden()) bits.push(`<button type="button" class="mk" data-mkgo="${id}" data-pname="${esc(nm)}">장터에서 자세히 →</button>`);
    return [r.st === 'ok' ? gil(r.v) : r.st === 'none' && r.a != null ? '매물 없음' : '시세 없음', bits.join(' · ')];
  }
  function headPrice(R) {
    const b = body.querySelector('[data-hp]'); if (!b) return;
    if (R.u) { b.textContent = '거래 불가'; return; }
    priceOf(R.id).then(r => r, () => ({ st: 'err' })).then(r => {
      if (!b.isConnected) return; const [v, sub] = priceHtml(r, R.id, R.ko);
      b.textContent = v; b.classList.toggle('na', r.st !== 'ok');
      const s = b.nextElementSibling; if (s) s.innerHTML = sub ? `<small>${sub}</small>` : '';
    });
  }
  function pick(i, copyIt) {
    const R = curRank(), zk = +body.querySelector('.zc.on').dataset.zone, z = R.z.find(x => x[0] === zk); if (!z || !z[1][i]) return;
    if (copyIt && sel === i) { sel = -1; body.querySelectorAll('.pin.on,.sp.on,[data-th].on').forEach(e => e.classList.remove('on')); return; }
    sel = i;
    body.querySelectorAll('.pin').forEach(p => p.classList.toggle('on', +p.dataset.pin === i));
    focusPin(body.querySelector(`.pin[data-pin="${i}"]`));
    body.querySelectorAll('[data-th]').forEach(p => p.classList.toggle('on', +p.dataset.th === i));
    body.querySelectorAll('.sp').forEach(p => p.classList.toggle('on', +p.dataset.row === i));
  }
  function setDone(i) {
    const R = curRank(), zk = +body.querySelector('.zc.on').dataset.zone, k = dkey(R, zk, i), on = !DONE[k];
    if (on) DONE[k] = 1; else delete DONE[k]; saveDone();
    const pin = body.querySelector(`.pin[data-pin="${i}"]`), row = body.querySelector(`.sp[data-row="${i}"]`), ck = row && row.querySelector('.ck');
    if (pin) pin.classList.toggle('dn', on); if (row) row.classList.toggle('dn', on); const thb = body.querySelector(`[data-th="${i}"]`); if (thb) thb.classList.toggle('dn', on); if (ck) { ck.classList.toggle('on', on); ck.setAttribute('aria-pressed', on); }
    const c = body.querySelector('[data-clr]'); if (c) c.disabled = !Object.keys(DONE).some(x => x.startsWith(R.r + '.'));
    toast(on ? `${i + 1}번 자리를 판 곳으로 체크했어요` : `${i + 1}번 자리 체크를 풀었어요`);
  }
  function clearDone() {
    const R = curRank(), ks = Object.keys(DONE).filter(k => k.startsWith(R.r + '.')); if (!ks.length) return;
    ks.forEach(k => delete DONE[k]); saveDone();
    const zk = +body.querySelector('.zc.on').dataset.zone; drawZone(R, zk);
    toast(`${R.ko} 체크 ${ks.length}곳을 지웠어요`);
  }
  function copy(t, msg) {
    const done = () => toast(msg || '복사했어요');
    const fb = () => { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('복사하지 못했어요'); } a.remove(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, fb); else fb();
  }

  /* ----- 📜 지도 종류 ----- */
  const SRC = { g: '게임 데이터', w: '공개 위키' };
  const acqHtml = id => { const L = (X.acq[id] || []); return L.length ? `<ul class="bl">${L.map(([t, s]) => `<li>${esc(t)}<span class="src">${SRC[s] || ''}</span></li>`).join('')}</ul>` : '<span class="na">얻는 곳 정보 없음</span>'; };
  const FISHN = { '낚': ['🎣 낚시', '갈고리 낚시를 켜야 나와요'], '작살': ['🔱 작살 낚시', '인양을 켜야 나와요'] };
  function drawKind() {
    body.innerHTML = `<div class="card nts"><h3>알아 두면 좋아요</h3><ul class="bl">${X.notes.map(([t, s]) => `<li>${esc(t)}<span class="src">${SRC[s] || ''}</span></li>`).join('')}</ul></div>
      <p class="pnote">시세는 지금 거래소 최저가예요 · 작은 글씨는 최근 2주 동안 팔린 값의 가운데 값이에요 · 해독한 지도와 거래 불가 지도는 거래소에 올릴 수 없어요</p>
      <div class="card kt">${groups().map(([x, L]) => `<div class="kx">${esc(S.exp[x])}<span class="pl">${L.length}종</span></div>${L.map(R => `<div class="kr">
        <div class="kn">${img(R.ic)}<div><b>${esc(R.ko)}</b><small>권장 레벨 ${R.lv || '—'} · 상자 ${nSpots(R)}곳</small></div></div>
        <div class="kp">${partyPl(R)}${portalPl(R)}</div>${acqHtml(R.id)}<div class="kpr"><small>거래소 최저가</small><b class="na" data-kp="${R.id}">${R.u ? '거래 불가' : '확인 중…'}</b><small class="ka" data-ka="${R.id}"></small></div></div>`).join('')}`).join('')}</div>`;
    S.ranks.forEach(R => {
      if (R.u) return;
      priceOf(R.id).then(r => r, () => ({ st: 'err' })).then(r => {
        const b = body.querySelector(`[data-kp="${R.id}"]`), a = body.querySelector(`[data-ka="${R.id}"]`); if (!b || !b.isConnected) return;
        b.textContent = r.st === 'ok' ? gil(r.v) : r.st === 'none' && r.a != null ? '매물 없음' : '시세 없음'; b.classList.toggle('na', r.st !== 'ok');
        if (a) a.textContent = avgTxt(r);
      });
    });
  }

  /* ----- 💰 보상 · 시세 ----- */
  function drawReward() {
    const R = curRank(); F.rank = R.id;
    const o = X.rw[R.id] || {}, base = o.same ? rankBy(o.same) : null, ob = base ? X.rw[base.id] || {} : o;
    const it = id => X.items[id] || ['', 0, 0];
    const rows = (ob.r || []).map(id => `<li class="rw">${img(it(id)[1])}<span class="rn">${esc(it(id)[0])}</span><span class="na pq">확률 정보 없음</span><span class="pb" data-pr="${id}"><span class="na">${it(id)[2] ? '거래 불가' : '시세 확인 중…'}</span></span></li>`).join('');
    const chips = (ob.c || []).map(id => `<button type="button" class="cm" data-cp="${id}"${it(id)[2] ? ' data-ut="1"' : ''}><img src="${ICO(it(id)[1])}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><span>${esc(it(id)[0])}</span><em class="na">${it(id)[2] ? '거래 불가' : '…'}</em></button>`).join('');
    body.innerHTML = `<div class="two">${listHtml(R.id)}<div class="card main">
      <div class="hd">${img(R.ic)}<div class="hn"><h2>${esc(R.ko)}</h2><div class="tags">${partyPl(R)}${portalPl(R)}</div></div></div>
      <p class="pnote">확률은 공개된 자료가 없어 적지 않았어요 · 시세는 지금 거래소 최저가이고, 작은 글씨는 최근 2주 동안 팔린 값의 가운데 값이에요${ob.inc ? ' · 보상 목록은 공개 자료 기준이라 빠진 것이 있을 수 있어요' : ''}</p>
      ${base ? `<p class="pnote">이 지도는 <button type="button" class="same" data-rank="${base.id}">${esc(base.ko)}</button>와 같은 보상이 나와요 · 아래는 그 지도의 보상이에요</p>` : ''}
      ${rows || chips ? `${rows ? `<div class="sec"><h3>주요 보상</h3><ul class="rws">${rows}</ul></div>` : ''}${chips ? `<div class="sec"><h3>그 밖의 보상${mkHidden() ? '' : ' <span class="na">· 누르면 장터에서 자세히 볼 수 있어요</span>'}</h3><div class="cg">${chips}</div></div>` : ''}` : '<div class="emp"><b>보상 정보 없음</b>이 지도의 보상은 공개된 자료를 찾지 못했어요</div>'}
      </div></div>`;
    body.querySelectorAll('[data-pr]').forEach(el => {
      const id = +el.dataset.pr; if (it(id)[2]) return;
      priceOf(id).then(r => r, () => ({ st: 'err' })).then(r => { if (!el.isConnected) return; el.innerHTML = (r.st === 'ok' ? `<b>${gil(r.v)}</b>` : `<span class="na">${r.st === 'none' && r.a != null ? '매물 없음' : '시세 없음'}</span>`) + (r.a != null ? `<br><span class="na">${avgTxt(r)}</span>` : ''); });
    });
    listPrices();
    body.querySelectorAll('[data-cp]').forEach(b => {
      if (b.dataset.ut) return; const em = b.querySelector('em');
      priceOf(+b.dataset.cp).then(r => r, () => ({ st: 'err' })).then(r => { if (!em.isConnected) return; em.className = r.st === 'ok' ? '' : 'na'; em.textContent = r.st === 'ok' ? gil(r.v) : '시세 없음'; });
    });
  }
  /* ----- 🏆 업적 ----- */
  const vaultOf = a => a.m ? '' : a.n.replace(/(에 침입한 자|[을를] 제패한 자).*$/, '');
  function drawAch() {
    const A = X.ach, done = A.filter(a => ACH.has(a.id)), pts = A.reduce((s, a) => s + a.pt, 0), dp = done.reduce((s, a) => s + a.pt, 0);
    const G = [['보물 사냥꾼', A.filter(a => !vaultOf(a))]];
    A.forEach(a => { const v = vaultOf(a); if (!v) return; let g = G.find(x => x[0] === v); if (!g) G.push(g = [v, []]); g[1].push(a); });
    const icon = a => { const R = a.m && rankBy(a.m); return R ? img(R.ic) : `<span class="vt">${VAULT}</span>`; };
    body.innerHTML = `<div class="card asum"><div><small>내가 체크한 업적</small><b>${done.length} / ${A.length}</b></div><div class="bar" aria-hidden="true"><i style="width:${A.length ? done.length / A.length * 100 : 0}%"></i></div><div><small>업적 점수</small><b>${dp} / ${pts}</b></div></div>
      <p class="pnote">게임 안의 달성 기록은 가져올 수 없어요 · 이룬 업적을 직접 체크해 두면 이 브라우저에 저장돼요</p>
      ${G.map(([t, L]) => `<div class="card ag"><div class="agh"><b>${esc(t)}</b><span class="pl">${L.filter(a => ACH.has(a.id)).length} / ${L.length}</span></div>${L.map(a => { const on = ACH.has(a.id); return `<div class="ar${on ? ' dn' : ''}">${icon(a)}<div class="at"><b>${esc(a.n)}</b><small>${esc(a.d)}${a.t ? ` · <span class="tl">칭호 「${esc(a.t)}」</span>` : ''}</small></div><span class="pl">${a.pt}점</span><button type="button" class="ck${on ? ' on' : ''}" data-ach="${a.id}" aria-pressed="${on}" aria-label="${esc(a.n)} 이룸 체크" data-jtip="이룬 업적 체크"><i>${CHK}</i></button></div>`; }).join('')}</div>`).join('')}`;
  }
  function setAch(id) {
    id = +id; if (ACH.has(id)) ACH.delete(id); else ACH.add(id); saveAch();
    const y = host.scrollTop; drawAch(); host.scrollTop = y;
    const b = body.querySelector(`[data-ach="${id}"]`); if (b) try { b.focus({ preventScroll: true }); } catch (e) {}
  }

  /* ---------- 이벤트 ---------- */
  function setTab(k) {
    k = fixT(k);
    if (!TABS.some(x => x[0] === k) || F.tab === k) return;
    F.tab = k; saveF();
    root.querySelectorAll('.seg [data-tab]').forEach(b => { const on = b.dataset.tab === k; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    placeInd(true); draw(true);
  }
  // 바뀐 부분이 띡 나오지 않게 살짝 떠오르며 나타남 (화면 합성만 · 움직임 줄이기 설정이면 생략)
  function soft(els, dy) {
    if (RM) return;
    els.forEach((el, i) => { if (el && el.animate) el.animate([{ opacity: 0, transform: `translateY(${dy}px)` }, { opacity: 1, transform: 'none' }], { duration: 300, delay: i * 45, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }); });
  }
  function setRank(id) {
    if (!rankBy(id)) return; F.rank = +id; saveF();
    const y = host.scrollTop; draw(false);
    const mn = body.querySelector('.main'); if (mn) soft([...mn.children].slice(0, 6), 8);
    if (innerWidth > 900) host.scrollTop = Math.min(y, body.offsetTop);
  }
  function bind() {
    root.addEventListener('click', e => {
      const t = e.target;
      const tb = t.closest('.seg [data-tab]'); if (tb) { setTab(tb.dataset.tab); return; }
      const rt = t.closest('[data-retry]'); if (rt) { if (rt.dataset.retry === 's') { loadS().then(() => draw(true), () => draw()); } else { xErr = null; draw(false); } draw(false); return; }
      const gz = t.closest('[data-gzone]'); if (gz) { const R = curRank(); F.gz[R.id] = gz.dataset.gzone; saveF(); body.querySelectorAll('[data-gzone]').forEach(b => { const on = b === gz; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); gsel = -1; drawGZone(R, gz.dataset.gzone); soft([...(body.querySelector('[data-gmb]') || { children: [] }).children], 6); return; }
      const gp = t.closest('[data-gpin],[data-grow]'); if (gp) { gpick(+(gp.dataset.gpin != null ? gp.dataset.gpin : gp.dataset.grow)); return; }
      const rk = t.closest('[data-rank]'); if (rk) { setRank(rk.dataset.rank); return; }
      const zc = t.closest('[data-zone]'); if (zc) { const R = curRank(); F.z[R.id] = +zc.dataset.zone; saveF(); body.querySelectorAll('.zc').forEach(b => { const on = b === zc; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); drawZone(R, +zc.dataset.zone); { const m = body.querySelector('.map'); soft(m && m.parentElement ? [...m.parentElement.children] : [], 6); } return; }
      const th = t.closest('[data-th]'); if (th) { pick(+th.dataset.th, true); return; }
      const dn = t.closest('[data-done]'); if (dn) { e.stopPropagation(); setDone(+dn.dataset.done); return; }
      if (t.closest('[data-clr]')) { clearDone(); return; }
      const pn = t.closest('[data-pin]'); if (pn) { pick(+pn.dataset.pin, true); return; }
      const rw = t.closest('[data-row]'); if (rw) { pick(+rw.dataset.row, true); return; }
      const mg = t.closest('[data-mkgo]'); if (mg) { goMarket(mg.dataset.mkgo, mg.dataset.pname); return; }
      const cp = t.closest('[data-cp]'); if (cp) { if (!cp.dataset.ut && !mkHidden()) goMarket(cp.dataset.cp, cp.querySelector('span').textContent); return; }
      const ac = t.closest('[data-ach]'); if (ac) { setAch(ac.dataset.ach); return; }
    });
    root.addEventListener('change', e => { if (e.target.matches('[data-rsel]')) setRank(e.target.value); });
    root.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-row]')) { e.preventDefault(); pick(+e.target.dataset.row, true); } if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-grow]')) { e.preventDefault(); gpick(+e.target.dataset.grow); } });
    if (window.ResizeObserver) { const ro = new ResizeObserver(() => placeInd(false)); root.querySelectorAll('.seg button').forEach(b => ro.observe(b)); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => placeInd(false));
  }
  // 권한이 바뀌면(auth.js 가 다시 확인) 숨긴 탭에 있지 않게
  addEventListener('jam:auth', () => { if (root && root.isConnected) setTab(F.tab); });

  let EMB = false;
  function mount(el, opt) {
    addCss(); const emb = !!(opt && opt.emb); if (emb !== EMB) { EMB = emb; root = null; }
    const ft = fixT(F.tab); if (ft !== F.tab && TABS.some(x => x[0] === ft)) { if (root && root.isConnected && host === el) setTab(ft); else F.tab = ft; }
    if (host !== el || !root || !root.isConnected) { host = el; shell(); }
    draw(false);
    if (!S) loadS().then(() => { draw(true); openAt(); }, () => draw(false)); else openAt();
  }
  // 통합검색 등에서 바로 올 때 (약속: hub.js 의 JamHub.open)
  function openAt() {
    const o = window.JamOpenAt; if (!o || o.k !== 'gath' || o.tab !== 'tmap' || !o.map || !S || !root || !root.isConnected) return; window.JamOpenAt = null;
    const r = rankBy(o.map); if (r) { setTab('gath'); setRank(r.id); }
  }
  addEventListener('jam:openat', openAt);
  window.JamTmap = { mount, mounted: () => !!(root && root.isConnected) };
})();
