/* gath-dmc.js — 🌑 채집 도우미: 암흑물질 클러스터 (레벨 50 미지 채집터 38곳)
 *
 * 데이터: data/gather/darkmatter.json (게임 데이터 GatheringItem 387 · GatheringPoint · Action 설명문으로 만듦 · 항목마다 ev 에 근거)
 *
 * ── 붙이는 법 ─────────────────────────────────────────────────────────────
 *   window.JamGathDmc.mount(el, ctx)
 *     el  : 그릴 자리(빈 div). 안쪽을 통째로 바꿉니다.
 *     ctx : (모두 선택)
 *       ICO(iconId) → 아이콘 그림 주소 · mapUrl(mapId) → 지도 그림 주소 (없으면 gath.js 와 같은 규칙)
 *       nodes : data/gather/nodes.json 의 nodes 배열. 여기 있는 채집터만 🔔 알람 버튼을 그림 (누르는 처리는 gath.js)
 *       alarm(nodeId) → 걸어 둔 알람 또는 null
 *       dataUrl · data : darkmatter.json 주소 · 이미 읽은 객체(테스트용)
 *   window.JamGathDmc.unmount() — 1초 시계를 멈춥니다.
 *   window.JamGathDmc.syncAlarm() — 알람이 바뀌었을 때 🔔 버튼 모양만 다시 맞춥니다.
 *
 * 동선: 게임이 정한 순서는 없습니다. 채집터마다 나타나는 에오르제아 시각이 정해져 있어서
 *       routes.min · routes.btn(시각 순서)을 지금 시각부터 이어 보여 줍니다.
 * 고른 직업은 이 브라우저(localStorage)에만 저장합니다. 계정 저장은 없습니다.
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'jamkeon.gath.dmc';
  const JOB = { min: '광부', btn: '원예가' };
  const EM = 175000 / 60; // 에오르제아 1분 = 현실 ms
  const defICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const defMAP = m => 'https://v2.xivapi.com/api/asset/map/' + m;

  const css = `.jgd{--ink:#221d3d;--sub:#6b6585;--line:#e7e3f3;--pri:#6d4fe0;--ok:#16a36a;--warn:#c27c00;--min:#a8641c;--btn:#23874a;--card:#ffffffd0;color:var(--ink);font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:14px;line-height:20px}
.jgd *{box-sizing:border-box}
.jgd [hidden]{display:none!important}
.jgd button{font-family:inherit}
.jgd .card{background:var(--card);border:1px solid #fff;border-radius:22px;box-shadow:0 18px 44px -30px #2a2a6a88;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.jgd .ic{flex:none;width:40px;height:40px;border-radius:9px;background:#2a2740;box-shadow:0 2px 6px rgba(20,20,60,.25);object-fit:cover}
.jgd .ic.s{width:20px;height:20px;border-radius:5px;box-shadow:none;vertical-align:-5px}
.jgd .nw{white-space:nowrap;word-break:keep-all}
.jgd .co{font-variant-numeric:tabular-nums}
.jgd .tg{display:flex;align-items:center;gap:14px;padding:14px 18px;margin-bottom:14px}
.jgd .tg .ic{width:52px;height:52px;border-radius:12px}
.jgd .tg h3{margin:0;font-size:19px;line-height:26px;font-weight:750;letter-spacing:-.02em;white-space:nowrap}
.jgd .tg p{margin:2px 0 0;font-size:12.5px;line-height:18px;color:var(--sub)}
.jgd .ans{padding:16px 18px;margin-bottom:14px}
.jgd .ans h4{margin:0 0 4px;font-size:15.5px;line-height:22px;font-weight:800;letter-spacing:-.01em}
.jgd .ans>p{margin:0 0 12px;font-size:13px;line-height:21px;color:var(--sub)}
.jgd .aq{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.jgd .aq li{display:flex;align-items:flex-start;gap:10px;padding:11px 12px;border-radius:14px;background:#f7f5fd;min-width:0}
.jgd .aq .dq{font-size:13px;line-height:20px;font-weight:750;margin-bottom:2px}
.jgd .aq .dd{font-size:12px;line-height:18px;color:var(--sub)}
.jgd .tag{flex:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:0 9px;border-radius:999px;font-size:11.5px;font-weight:800;white-space:nowrap;word-break:keep-all;margin-top:-1px}
.jgd .tag.no{background:#e9edf3;color:#4b5565}.jgd .tag.luck{background:#fff1d6;color:#a35f00}.jgd .tag.sk{background:#efeaff;color:#5b3fd0}
.jgd .cf{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;padding:12px 14px;margin-bottom:14px}
.jgd .dfg{display:flex;align-items:center;gap:8px;min-width:0}
.jgd .dfg>span{font-size:12px;font-weight:700;color:var(--sub);white-space:nowrap}
.jgd .dchs{display:flex;gap:2px;padding:3px;border-radius:999px;background:#ece9f4}
.jgd .dch{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;height:29px;line-height:29px;padding:0 13px;border-radius:999px;font-size:12.5px;font-weight:650;color:#4b4760;cursor:pointer;white-space:nowrap;transition:background .2s,color .2s}
.jgd .dch:hover{color:var(--ink)}.jgd .dch.on{background:#fff;color:var(--ink);box-shadow:0 2px 8px -3px #2a2a6a55}
.jgd .dch:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jgd .cf .mu{font-size:12px;color:var(--sub)}
.jgd h5{margin:18px 4px 8px;font-size:14px;line-height:20px;font-weight:800;white-space:nowrap}
.jgd h5 small{font-weight:600;color:var(--sub);font-size:12px;margin-left:6px}
.jgd .cl{list-style:none;margin:0;padding:4px 0}
.jgd .drw{position:relative;display:grid;grid-template-columns:118px minmax(0,1fr) auto;column-gap:16px;align-items:center;padding:12px 18px 12px 16px;cursor:pointer;transition:background .15s}
.jgd .drw:hover{background:#faf8ff}
.jgd .drw+.drw{border-top:1px solid #efedf6}
.jgd .drw::before{content:"";position:absolute;left:54px;top:0;bottom:0;width:2px;background:#ece8fb;z-index:0}
.jgd .drw:first-child::before{top:50%}.jgd .drw:last-child::before{bottom:50%}
.jgd .drw .dtm{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:3px;white-space:nowrap}
.jgd .drw .dtm b{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:30px;line-height:30px;min-width:66px;padding:1px 10px 0;border-radius:9px;background:#221d3d;color:#fff;font-size:15.5px;font-weight:800;font-variant-numeric:tabular-nums}
.jgd .drw.on .dtm b{background:#1f9d5c}
.jgd .drw .dtm span{font-size:11px;line-height:14px;color:#8a87a3;background:#fff;padding:0 2px}
.jgd .drw .dtm em{font-style:normal;font-size:12px;line-height:15px;font-weight:750;color:#3b3170;background:#fff;padding:0 2px}
.jgd .drw.on .dtm em{color:#15784a}
.jgd .drw .mn{min-width:0;display:grid;gap:5px}
.jgd .drw .l1{display:flex;align-items:center;flex-wrap:wrap;gap:5px 6px;min-width:0}
.jgd .drw .l1 .zn{font-size:15px;font-weight:800;margin-left:4px;white-space:nowrap;word-break:keep-all}
.jgd .drw .l1 .nn{font-size:13px;color:#5d5a78;white-space:nowrap;word-break:keep-all}
.jgd .drw .l2{display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;font-size:13px;min-width:0;color:#5d5a78}
.jgd .drw .l2 b{font-weight:800;white-space:nowrap;color:#231d4a}
.jgd .drw .l2 .or{color:#b3aecb;font-weight:700}
.jgd .drw .l3{font-size:12px;line-height:16px;color:#8a87a3}.jgd .drw .l3 b{color:#5d5a78;font-weight:700}
.jgd .dpl{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:0 8px;border-radius:999px;font-size:11.5px;font-weight:700;white-space:nowrap;word-break:keep-all;flex:none;background:#ecebf2;color:var(--sub)}
.jgd .dpl.min{background:#f7ead9;color:var(--min)}.jgd .dpl.btn{background:#e3f5e9;color:var(--btn)}.jgd .dpl.only{background:#efeaff;color:#5b3fd0}
.jgd .drw .ac{display:flex;align-items:center;gap:6px}
.jgd .mb{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:33px;line-height:33px;padding:0 14px;border-radius:999px;background:#efeaff;color:#4b3bd6;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap}
.jgd .mb:hover{background:#e4dcff}.jgd .mb:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jgd .mb .cv{display:inline-block;width:6px;height:6px;margin-left:2px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:translateY(-2px) rotate(45deg);transition:transform .3s}.jgd .drw.opn .mb .cv{transform:translateY(1px) rotate(225deg)}
.jgd .gb{height:28px;line-height:28px;padding:1px 12px 0 10px;gap:5px;font-size:12px;background:#fff;border:1px solid var(--line);color:#4b4760}
.jgd .gb:hover{background:#fff;color:var(--ink);box-shadow:0 4px 12px rgba(60,40,140,.16)}
.jgd .gb.on{background:#efeaff;border-color:#cfc3ff;color:#4b3bd6}
.jgd .gb svg{flex:none;margin-top:-1px}
.jgd .drw .dt{grid-column:2/-1;display:grid;grid-template-rows:0fr;margin-top:0;transition:grid-template-rows .4s cubic-bezier(.2,.8,.2,1),margin-top .4s cubic-bezier(.2,.8,.2,1)}.jgd .drw .dt.op{grid-template-rows:1fr;margin-top:12px}.jgd .drw .dti{overflow:hidden;min-height:0}
.jgd .dmap{position:relative;width:100%;max-width:560px;aspect-ratio:1;border-radius:16px;overflow:hidden;background:#d9d2bd linear-gradient(110deg,#d9d2bd 30%,#e9e3d0 50%,#d9d2bd 70%) 0 0/250% 100%;box-shadow:0 10px 30px -14px rgba(40,30,90,.45);cursor:default}
.jgd .dmap .dmi{position:absolute;inset:0}
.jgd .dmap.ld{animation:jgdSh 1.4s linear infinite}@keyframes jgdSh{to{background-position:-150% 0}}
.jgd .dmap img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .35s}
.jgd .dmap img.ok{opacity:1}
.jgd .dmap svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.jgd .dmap text{font-weight:800;font-size:3.6px;paint-order:stroke;stroke:#fff;stroke-width:1.1px;stroke-linejoin:round;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif}
.jgd .dmap .pu{transform-box:fill-box;transform-origin:center;animation:jgdPu 1.8s ease-out infinite}@keyframes jgdPu{from{transform:scale(.6);opacity:.9}to{transform:scale(2.2);opacity:0}}
.jgd .dmmsg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:12.5px;font-weight:650;color:#6b5a32;white-space:nowrap}
.jgd .dmlb{position:absolute;left:8px;bottom:8px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:26px;line-height:26px;padding:0 10px;border-radius:999px;background:#ffffffde;font-size:11.5px;font-weight:700;white-space:nowrap;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.jgd .nt{margin:10px 4px 0;font-size:12px;line-height:19px;color:var(--sub)}
.jgd .skt{padding:6px 0;overflow-x:auto}
.jgd .skt table{width:100%;border-collapse:collapse;font-size:13px;line-height:19px}
.jgd .skt th{text-align:left;font-size:11.5px;font-weight:700;color:var(--sub);padding:8px 14px;white-space:nowrap}
.jgd .skt td{padding:9px 14px;border-top:1px solid #efedf6;vertical-align:middle}
.jgd .skt td.dnm{font-weight:750;white-space:nowrap;word-break:keep-all}
.jgd .skt td.n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;color:#5d5a78}
.jgd .skt td.ef{color:#4b4760;min-width:200px;width:62%}
.jgd .skt tr.up td.dnm::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:#8b5cf6;margin:0 8px 2px 0}
.jgd .skt tr.ot td.dnm::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;box-shadow:inset 0 0 0 1.6px #a09cb0;margin:0 8px 2px 0}
.jgd .fx{padding:0;margin-bottom:14px;overflow:hidden}
.jgd .fx>summary{list-style:none;display:flex;align-items:center;gap:10px;padding:14px 16px;cursor:pointer;user-select:none}
.jgd .fx>summary::-webkit-details-marker{display:none}
.jgd .fx .fxt{font-size:16px;font-weight:850;white-space:nowrap}
.jgd .fx>summary small{font-size:12px;color:var(--sub);font-weight:650;white-space:nowrap}
.jgd .fx>summary .cv{margin-left:auto;width:9px;height:9px;border-right:2px solid #8a85a3;border-bottom:2px solid #8a85a3;transform:rotate(45deg);transition:transform .25s ease;margin-right:4px}
.jgd .fx[open]>summary .cv{transform:rotate(-135deg)}
.jgd .skg{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px;padding:2px 16px 14px}
.jgd .sk{display:flex;align-items:flex-start;gap:12px;padding:12px;border-radius:14px;background:#f6f4fb;border:1px solid #ece8f6}
.jgd .sk.up{background:#f1ecff;border-color:#ddd2fb}
.jgd .sk .si{width:44px;height:44px;flex:none;border-radius:10px;box-shadow:0 2px 6px rgba(40,30,90,.18)}
.jgd .skb{min-width:0}
.jgd .skn{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
.jgd .skn b{font-size:16px;font-weight:850;white-space:nowrap;word-break:keep-all;margin-right:2px}
.jgd .skp{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:0 8px;border-radius:999px;background:#fff;color:#5d5a78;font-size:11.5px;font-weight:750;white-space:nowrap;font-variant-numeric:tabular-nums}
.jgd .skp.gp{color:#2f6fb8}
.jgd .skb p{margin:5px 0 0;font-size:14px;line-height:21px;color:#3f3b55}
.jgd .fx h6{margin:0;padding:4px 16px 0;font-size:15px;font-weight:850}
.jgd .fx .ru{border:0;box-shadow:none;background:none;padding:4px 18px 12px}
.jgd .ru li b{color:var(--ink);font-weight:800;background:linear-gradient(transparent 62%,#ffe58a 62%)}
.jgd .rth{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin:18px 0 8px}
.jgd .rth h5{margin:0}
.jgd .rts .dch.dch{height:32px;line-height:30px;padding:.5px 14px 0;font-size:13.5px;font-weight:800}
.jgd .rtn{margin-left:5px;font-size:11.5px;color:var(--sub);font-weight:700}
.jgd .dno{padding:18px;color:var(--sub);text-align:center;list-style:none}
@media (max-width:560px){.jgd .skg{grid-template-columns:1fr}}
.jgd .ru{list-style:none;margin:0;padding:6px 18px;display:grid}
.jgd .ru li{position:relative;padding:9px 0 9px 18px;font-size:13px;line-height:21px;color:#4b4760}
.jgd .ru li+li{border-top:1px solid #efedf6}
.jgd .ru li::before{content:"";position:absolute;left:2px;top:17px;width:6px;height:6px;border-radius:50%;background:#b9a9f5}
.jgd .ru li.tp::before{background:#f2b400}
.jgd .demp{padding:40px 20px;text-align:center;color:var(--sub);font-size:13.5px;line-height:22px}
.jgd .demp b{display:block;color:var(--ink);font-size:15px;line-height:22px;margin-bottom:2px}
.jgd .bd.in{animation:jgdIn .28s cubic-bezier(.2,.8,.2,1) both}@keyframes jgdIn{from{opacity:0;transform:translateY(8px)}}
@media(max-width:700px){.jgd .aq{grid-template-columns:minmax(0,1fr)}}
@media(max-width:560px){.jgd .drw{grid-template-columns:76px minmax(0,1fr);column-gap:10px;padding:12px 10px}.jgd .drw::before{left:37px}.jgd .drw .dtm b{min-width:60px;font-size:14px}.jgd .drw .dtm span{display:none}.jgd .drw .ac{grid-column:2;margin-top:8px}.jgd .drw .dt{grid-column:1/-1}.jgd .drw .l1 .zn{margin-left:0}.jgd .tg{padding:12px 14px}.jgd .ans{padding:14px}.jgd .ru{padding:4px 14px}.jgd .skt th,.jgd .skt td{padding-left:10px;padding-right:10px}.jgd .dmap{max-width:none}}
@media(max-width:560px){.jgd .skt{overflow:visible}.jgd .skt table,.jgd .skt tbody{display:block}.jgd .skt thead{display:none}.jgd .skt tr{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;column-gap:10px;padding:9px 12px}.jgd .skt tr+tr{border-top:1px solid #efedf6}.jgd .skt td,.jgd .skt td.n{border:0;padding:0}.jgd .skt td.n::before{content:attr(data-l);font-size:11px;color:var(--sub)}.jgd .skt td.ef{grid-column:1/-1;min-width:0;margin-top:3px;font-size:12px;line-height:18px}}
@media(prefers-reduced-motion:reduce){.jgd *{animation:none!important;transition:none!important}}
@media(prefers-color-scheme:dark){
.jgd{--ink:#eceaf3;--sub:#a09cb0;--line:#34313f;--card:#1f1d28d8}
.jgd .card{border-color:#2e2b3a}.jgd .dchs{background:#2a2734}.jgd .dch{color:#c9c5d8}.jgd .dch.on{background:#3a3650;color:#fff}
.jgd .aq li{background:#262433}.jgd .tag.no{background:#2e3340;color:#c3cad6}.jgd .tag.luck{background:#3a2f1a;color:#f0c46a}.jgd .tag.sk{background:#2e2950;color:#cfc6ff}
.jgd .drw:hover{background:#262433}.jgd .drw+.drw,.jgd .skt td,.jgd .skt tr+tr,.jgd .ru li+li{border-color:#2e2b3a}.jgd .drw::before{background:#34304a}
.jgd .drw .dtm b{background:#eceaf3;color:#16151a}.jgd .drw.on .dtm b{background:#1f9d5c;color:#fff}
.jgd .drw .dtm span,.jgd .drw .dtm em{background:transparent}.jgd .drw .dtm em{color:#cfc6ff}.jgd .drw.on .dtm em{color:#5fd39a}
.jgd .drw .l1 .nn,.jgd .drw .l2,.jgd .skt td.n,.jgd .skt td.ef,.jgd .ru li{color:#c9c5d8}.jgd .drw .l2 b{color:#f1eeff}.jgd .drw .l3 b{color:#c9c5d8}
.jgd .dpl{background:#2e2b3a}.jgd .dpl.min{background:#3a2c1a;color:#e8b47a}.jgd .dpl.btn{background:#173a2b;color:#7fd8a4}.jgd .dpl.only{background:#2e2950;color:#cfc6ff}
.jgd .mb{background:#2e2950;color:#cfc6ff}.jgd .mb:hover{background:#3a3466}.jgd .gb{background:#15141b;border-color:#34313f;color:var(--ink)}.jgd .gb.on{background:#2e2950;border-color:#4a4378;color:#cfc6ff}
.jgd .dmlb{background:#1f1d28de;color:var(--ink)}}
/* 알약 글씨 가운데: 줄 높이 = 상자 높이 (공통 규칙이 덮지 않게 세게) · 22px 알약은 1.5px 내리면 잉크가 2px 아래로 가서(80·90·100·125% 실측) .5px */
.jgd .tag.tag{align-items:center;height:22px;line-height:22px;padding-top:0;padding-bottom:0}.jgd .dpl.dpl{height:22px;line-height:22px;padding-top:0;padding-bottom:0}.jgd .dch.dch{line-height:29px;padding-bottom:0}.jgd .mb.mb{padding-bottom:0}
`;
  let stEl = null;
  function addCss() { if (stEl && stEl.isConnected) return; stEl = document.createElement('style'); stEl.textContent = css; document.head.appendChild(stEl); }

  /* ---------- 저장 (이 브라우저에만 · 고른 직업) ---------- */
  const S = { job: 'min', rt: 30, fo: 1 };
  function readS() { try { const v = JSON.parse(localStorage.getItem(KEY)) || {}; S.job = v.job === 'btn' ? 'btn' : 'min'; S.rt = v.rt === 60 ? 60 : 30; S.fo = v.fo === 0 ? 0 : 1; } catch (e) { S.job = 'min'; } }
  function wr() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* ---------- 데이터 ---------- */
  let D = null, dP = null, dErr = null;
  function load(url) {
    return dP || (dP = fetch(url || './data/gather/darkmatter.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => (D = j), e => { dErr = e; dP = null; throw e; }));
  }

  /* ---------- 에오르제아 시간 ---------- */
  const two = n => String(n).padStart(2, '0');
  const hm = ms => { const d = new Date(ms); return two(d.getHours()) + ':' + two(d.getMinutes()); };
  function dur(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); if (s >= 3600) { const m = Math.floor(s % 3600 / 60); return `${Math.floor(s / 3600)}시간${m ? ' ' + m + '분' : ''}`; } return s >= 60 ? `${Math.floor(s / 60)}분 ${two(s % 60)}초` : `${s}초`; }
  const realUp = up => { const s = Math.round(up * EM / 1000); return s >= 60 ? `${Math.floor(s / 60)}분${s % 60 ? ' ' + (s % 60) + '초' : ''}` : s + '초'; };
  // 고른 직업의 동선: 지금 에오르제아 시각부터 하루(현실 약 70분) 동안, 시각 순서대로
  function stops(now) {
    const e = now / EM, day = Math.floor(e / 1440) * 1440, out = [];
    for (const r of (D.routes[S.job] || [])) for (const id of r.n) {
      const n = D.nodes[id]; if (!n) continue;
      let s = day + r.t * 60; if (s + n.up <= e) s += 1440; else if (s - 1440 + n.up > e) s -= 1440;
      out.push({ id, a: s * EM, b: (s + n.up) * EM, t: r.t });
    }
    return out.sort((x, y) => x.a - y.a || x.id - y.id);
  }

  /* ---------- 그리기 ---------- */
  let host = null, root = null, body = null, C = {}, OPEN = new Set(), tick = 0, cur = [];
  const ICO = id => (C.ICO || defICO)(id);
  const MAPU = m => (C.mapUrl || defMAP)(m);
  const fmt = v => Number(v).toFixed(1);
  const img = (ic, cls) => ic ? `<img class="ic${cls ? ' ' + cls : ''}" src="${esc(ICO(ic))}" alt="" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">` : '';
  const it = id => (D.items[id] || {});
  const itm = id => `${img(it(id).icon, 's')}<b>${esc(it(id).ko)}</b>`;
  const BELL = on => `<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">${on ? '<path fill="currentColor" d="M12 2.5a1.6 1.6 0 0 1 1.6 1.6v.6a6.2 6.2 0 0 1 4.6 6v3.9l1.7 2.3c.5.7 0 1.6-.8 1.6H4.9c-.8 0-1.3-.9-.8-1.6l1.7-2.3v-3.9a6.2 6.2 0 0 1 4.6-6v-.6A1.6 1.6 0 0 1 12 2.5zM9.6 19.6h4.8a2.4 2.4 0 0 1-4.8 0z"/>' : '<path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" d="M12 3.6c.5 0 .8.4.8.8v1.1a5.6 5.6 0 0 1 4.7 5.5v4l1.6 2.2c.2.3 0 .6-.3.6H5.2c-.3 0-.5-.3-.3-.6l1.6-2.2v-4a5.6 5.6 0 0 1 4.7-5.5V4.4c0-.4.3-.8.8-.8z"/><path fill="currentColor" d="M9.6 19.6h4.8a2.4 2.4 0 0 1-4.8 0z"/>'}</svg>`;
  const alOn = id => !!(C.alarm && C.alarm(+id));
  const canAl = id => { if (!C.alarm || !C.nodes) return false; if (!C._ids) C._ids = new Set(C.nodes.map(n => +(n && typeof n === 'object' ? n.id : n))); return C._ids.has(+id); };
  const bellHtml = id => { const on = alOn(id); return `<button type="button" class="mb gb${on ? ' on' : ''}" data-gabell="${id}" aria-pressed="${on}" title="${on ? '알람을 걸어 뒀어요 · 누르면 지워요' : '뜨기 전에 알려 드려요'}">${BELL(on)}<span>${on ? '알람 걸림' : '알람'}</span></button>`; };
  function syncAlarm() {
    if (!root || !root.isConnected || !C.alarm) return;
    root.querySelectorAll('.gb[data-gabell]').forEach(b => { if (b.classList.contains('on') === alOn(b.dataset.gabell)) return; const t = document.createElement('div'); t.innerHTML = bellHtml(b.dataset.gabell); const nb = t.firstChild, f = document.activeElement === b; b.replaceWith(nb); if (f) try { nb.focus({ preventScroll: true }); } catch (e) {} });
  }

  function shell() {
    host.innerHTML = `<div class="jgd"><div class="bd" aria-live="polite"></div></div>`;
    root = host.firstChild; body = root.querySelector('.bd');
    root.addEventListener('click', onClick);
    root.addEventListener('toggle', e => { if (e.target.matches && e.target.matches('[data-fx]')) { S.fo = e.target.open ? 1 : 0; wr(); } }, true);
  }

  function ansHtml() {
    const cnt = { min: 0, btn: 0 }; Object.values(D.nodes).forEach(n => { cnt[n.job] = (cnt[n.job] || 0) + 1; });
    const total = Object.keys(D.nodes).length;
    const Q = [
      ['no', '차이 없어요', '캐는 장소', `암흑물질 클러스터가 나오는 ${total}곳은 게임 데이터상 조건이 모두 같아요. 어디서 캐도 개수는 똑같이 정해져요.`],
      ['sk', '기술로 늘어요', '한 번에 얻는 개수', '기본 1개에, 개수를 늘리는 기술을 쓴 만큼 더해져요. 그래서 1개가 나올 때도, 4~6개가 나올 때도 있어요.'],
      ['luck', '운이에요', '숨은 칸이 뜨는지', `기술을 쓰지 않으면 운이에요. 「${D.skills.find(s => /눈$/.test(s.min)).min}」 · 「${D.skills.find(s => /눈$/.test(s.btn)).btn}」을 쓰면 반드시 떠요.`],
      ['luck', '운이에요', '무엇이 나오는지 · 보너스', '숨은 칸에 무속성 크리스탈이 나올지 암흑물질 클러스터가 나올지, 그리고 획득 수 보너스(+1)가 붙을지는 운이에요.']
    ];
    return `<div class="card ans"><h4>개수는 무엇에 따라 달라지나요?</h4><p>장소가 아니라 <b>쓴 기술</b>로 정해져요. 숨은 칸이 뜨는지와 보너스만 운이에요. (광부 ${cnt.min}곳 · 원예가 ${cnt.btn}곳, 모두 레벨 50 미지 채집터)</p>
      <ul class="aq">${Q.map(([k, t, q, d]) => `<li><span class="tag ${k}">${t}</span><div><div class="dq nw">${q}</div><div class="dd">${d}</div></div></li>`).join('')}</ul></div>`;
  }
  function rowHtml(x, now) {
    const n = D.nodes[x.id], z = D.zones[n.z] || {}, on = x.a <= now, key = x.id + ':' + x.t, op = OPEN.has(key);
    const hid = n.hid || [], only = hid.length === 1;
    return `<li class="drw${on ? ' on' : ''}${op ? ' opn' : ''}" data-det="${key}">
      <div class="dtm" data-a="${x.a}" data-b="${x.b}"><b>${on ? '지금' : hm(x.a)}</b><span>에오르제아 ${two(x.t)}:00</span><em>${on ? `${dur(x.b - now)} 남음` : `${dur(x.a - now)} 뒤`}</em></div>
      <div class="mn"><div class="l1"><span class="dpl ${n.job}">${JOB[n.job]}</span><span class="dpl">미지</span>${only ? '<span class="dpl only">숨은 칸 1종</span>' : ''}<b class="zn">${esc(z.ko)}</b><span class="nn">${esc(n.name)} <span class="co">(${fmt(n.x)}, ${fmt(n.y)})</span></span></div>
        <div class="l2"><span class="nw">숨은 칸</span>${hid.map(itm).join('<span class="or">또는</span>')}</div>
        ${n.ae ? `<div class="l3">에테라이트 <b>${esc(n.ae.ko)}</b> <span class="co">(${fmt(n.ae.x)}, ${fmt(n.ae.y)})</span></div>` : ''}</div>
      <div class="ac">${canAl(x.id) ? bellHtml(x.id) : ''}<button type="button" class="mb" data-det="${key}" aria-expanded="${op}">${op ? '접기' : '지도'}<i class="cv" aria-hidden="true"></i></button></div>
      <div class="dt${op ? ' op' : ''}"><div class="dti">${op ? mapHtml(x.id) : ''}</div></div></li>`;
  }
  const pct = (v, z) => (v - 1) * (z.sf || 100) / 100 / 41 * 100;
  function mapHtml(id) {
    const n = D.nodes[id], z = D.zones[n.z] || {}, ae = n.ae;
    if (!z.map) return '';
    const nx = pct(n.x, z), ny = pct(n.y, z), ax = ae ? pct(ae.x, z) : 0, ay = ae ? pct(ae.y, z) : 0;
    const K = (x, y, t) => `<g transform="translate(${x} ${y})"><g class="pzk">${t}</g></g>`;
    const lbl = (x, y, t, c) => `<text y="${y}" text-anchor="${x > 70 ? 'end' : x < 30 ? 'start' : 'middle'}" fill="${c}">${esc(t)}</text>`;
    return `<div class="dmap ld" data-pz><div class="dmi" data-pz-layer><img alt="${esc(z.ko)} 지도" src="${esc(MAPU(z.map))}" draggable="false"><svg viewBox="0 0 100 100" aria-hidden="true">
      ${ae ? `<path d="M${ax} ${ay} L${nx} ${ny}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke"/><path d="M${ax} ${ay} L${nx} ${ny}" stroke="#221d3d" stroke-width="1.6" fill="none" stroke-dasharray="1 5" stroke-linecap="round" vector-effect="non-scaling-stroke"/>` : ''}
      ${K(nx, ny, `<circle class="pu" r="3" fill="none" stroke="#6d4fe0" stroke-width="2" vector-effect="non-scaling-stroke"/><circle r="3" fill="rgba(109,79,224,.3)" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/><circle r=".9" fill="#6d4fe0" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke"/>${lbl(nx, ny > 88 ? -4.5 : 7, n.name || '', '#4a34b0')}`)}
      ${ae ? K(ax, ay, `<circle r="1.8" fill="#2f7fe4" stroke="#fff" stroke-width="1.6" vector-effect="non-scaling-stroke"/>${lbl(ax, -3, ae.ko, '#1c4f9c')}`) : ''}</svg></div>
      <span class="dmmsg">지도 불러오는 중…</span><span class="dmlb co">${esc(z.ko)} · X ${fmt(n.x)} Y ${fmt(n.y)}</span></div>`;
  }
  function wireMaps(scope) {
    scope.querySelectorAll('.dmap.ld').forEach(mp => {
      const im = mp.querySelector('img'), msg = mp.querySelector('.dmmsg');
      const ok = () => { im.classList.add('ok'); mp.classList.remove('ld'); if (msg) msg.remove(); };
      if (im.complete && im.naturalWidth) ok(); else { im.onload = ok; im.onerror = () => { mp.classList.remove('ld'); if (msg) msg.textContent = '지도를 못 불러왔어요'; }; }
    });
  }
  const bb = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  // 맨 위 접는 칸: 쓰는 기술(아이콘 · 크게) + 꿀팁
  function topHtml() {
    const up = x => /개수/.test(x.ko) || /획득 수/.test(x.ko);
    const R = D.rules.filter(r => r.k !== 'yield'), T = D.tips || [];
    return `<details class="card fx" data-fx${S.fo ? ' open' : ''}><summary><span class="fxt">🛠 쓰는 기술 · 💡 꿀팁</span><small>${JOB[S.job]} 이름으로 보여 드려요</small><i class="cv" aria-hidden="true"></i></summary>
      <div class="skg">${D.skills.map(x => `<div class="sk${up(x) ? ' up' : ''}">${x.ic ? img(x.ic[S.job], 'si') : ''}<div class="skb"><div class="skn"><b>${esc(x[S.job])}</b><span class="skp">Lv ${esc(x.lv)}</span><span class="skp gp">채집력 ${esc(x.gp)}</span></div><p>${esc(x.ko)}</p></div></div>`).join('')}</div>
      <h6>💡 꿀팁</h6><ul class="ru">${T.map(t => `<li class="tp">${bb(t.ko)}</li>`).join('')}${R.map(r => `<li>${bb(r.ko)}</li>`).join('')}</ul></details>`;
  }
  function draw(anim) {
    if (!root) return;
    if (dErr) { body.innerHTML = `<div class="card demp"><b>암흑물질 데이터를 못 불러왔어요</b>${esc(dErr.message)}<br>새로고침 해 주세요</div>`; return; }
    if (!D) { body.innerHTML = '<div class="card demp">암흑물질 데이터 받는 중…</div>'; return; }
    const now = Date.now(), t = it(D.item.id);
    const all = stops(now), cut = m => all.filter(x => x.a <= now + m * 60000);
    cur = cut(S.rt); const n30 = cut(30).length, n60 = cut(60).length;
    const up3 = realUp(180), up2 = realUp(120);
    body.innerHTML = `<div class="card tg">${img(t.icon)}<div><h3>${esc(t.ko)}</h3><p>레벨 50 미지 채집터의 숨은 칸에서만 나와요 · 거래 게시판에서 살 수도 있어요</p></div></div>
      ${topHtml()}
      ${ansHtml()}
      <div class="card cf"><div class="dfg"><span>직업</span><div class="dchs" role="group">${Object.entries(JOB).map(([k, v]) => `<button type="button" class="dch${S.job === k ? ' on' : ''}" data-job="${k}" aria-pressed="${S.job === k}">${v}</button>`).join('')}</div></div><span class="mu">게임이 정한 순서는 없어요 · 나타나는 시각 순서로 이었어요</span></div>
      <div class="rth"><h5>도는 순서<small>지금 시각부터 · 나타나는 시각 순서</small></h5><div class="dchs rts" role="group" aria-label="루트 길이">${[[30, n30], [60, n60]].map(([m, k]) => `<button type="button" class="dch${S.rt === m ? ' on' : ''}" data-rt="${m}" aria-pressed="${S.rt === m}">${m}분 루트 <span class="rtn">${k}곳</span></button>`).join('')}</div></div>
      <ol class="card cl">${cur.length ? cur.map(x => rowHtml(x, now)).join('') : `<li class="dno">${S.rt}분 안에 나타나는 곳이 없어요 · 60분 루트를 눌러 보세요</li>`}</ol>
      <p class="nt">한 곳은 나타난 뒤 에오르제아 3시간(현실 ${up3}) 동안 남아 있어요 · 고지 드라바니아 초코보 숲만 2시간(현실 ${up2})이에요 · 줄을 누르면 지도가 펼쳐져요</p>
      `;
    wireMaps(body);
    if (anim && !RM()) { body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); }
  }
  function upd() {
    if (!root || !D || !cur.length) return;
    const now = Date.now();
    if (cur[0].b <= now) { const y = host.scrollTop; draw(false); host.scrollTop = y; return; } // 첫 곳이 끝나면 순서를 다시 짬
    body.querySelectorAll('.drw .dtm[data-a]').forEach(el => { const a = +el.dataset.a, b = +el.dataset.b, on = a <= now; el.parentNode.classList.toggle('on', on); el.querySelector('b').textContent = on ? '지금' : hm(a); el.querySelector('em').textContent = on ? `${dur(b - now)} 남음` : `${dur(a - now)} 뒤`; });
  }
  function onClick(e) {
    const t = e.target;
    const rb = t.closest('[data-rt]'); if (rb) { const m = +rb.dataset.rt; if (S.rt !== m) { S.rt = m; wr(); OPEN.clear(); const y = host.scrollTop; draw(false); host.scrollTop = y; } return; }
    const jb = t.closest('[data-job]');
    if (jb) { if (S.job !== jb.dataset.job) { S.job = jb.dataset.job; wr(); OPEN.clear(); draw(true); const f = body.querySelector(`[data-job="${S.job}"]`); if (f) f.focus({ preventScroll: true }); } return; }
    const dt = t.closest('[data-det]');
    // 줄 아무 데나 눌러도 펼침 (알람 버튼 · 펼친 지도 안은 빼고)
    if (dt && !(t.closest('.dt') || (t.closest('button,a,input,select') && !t.closest('button[data-det]')))) {
      const key = dt.dataset.det, li = dt.closest('.drw'), box = li && li.querySelector('.dt'), in_ = box && box.firstElementChild, on = !OPEN.has(key);
      if (!in_) return;
      if (on) OPEN.add(key); else OPEN.delete(key);
      const bt = li.querySelector('button[data-det]'); if (bt) { bt.setAttribute('aria-expanded', on); bt.firstChild.textContent = on ? '접기' : '지도'; }
      li.classList.toggle('opn', on);
      clearTimeout(box._t);
      if (on) { in_.innerHTML = mapHtml(+key.split(':')[0]); wireMaps(box); void box.offsetHeight; box.classList.add('op'); }
      else { box.classList.remove('op'); box._t = setTimeout(() => { if (!box.classList.contains('op')) in_.innerHTML = ''; }, RM() ? 0 : 420); }
    }
  }
  function loop() {
    clearInterval(tick);
    tick = setInterval(() => { if (!host || !host.isConnected || !root || !root.isConnected) { clearInterval(tick); tick = 0; return; } upd(); }, 1000);
  }
  function mount(el, ctx) {
    C = Object.assign({}, ctx || {}); OPEN = new Set();
    readS(); addCss(); host = el; shell();
    if (C.data) { D = C.data; dErr = null; }
    draw(false); loop();
    if (!D) load(C.dataUrl).then(() => draw(true), () => draw(false));
  }
  function unmount() { clearInterval(tick); tick = 0; }
  window.JamGathDmc = { mount, unmount, load, syncAlarm };
})();
