/* gath-crystal.js — 💎 채집 도우미 5단계: 크리스탈 · 클러스터 루트 (레벨 50 · 60 · 70 기준)
 *
 * 데이터: data/gather/crystal.json (tools/crystal-build.js 가 만듦, data/gather/README.md 참고)
 *
 * ── 붙이는 법 ─────────────────────────────────────────────────────────────
 *   window.JamGathCrystal.mount(el, ctx)
 *     el   : 그릴 자리(빈 div). 안쪽을 통째로 바꿉니다. gath.js 의 .jgt 안에 넣어도, 따로 써도 됩니다.
 *     ctx  : (모두 선택)
 *       ICO(iconId) → 아이콘 그림 주소. 없으면 gath.js 와 같은 주소 규칙을 씁니다.
 *       openNode(nodeId) → gath.js 상세 창(실제 지도)을 엽니다. nodes 에 있는 id 일 때만 부릅니다.
 *       nodes  : data/gather/nodes.json 의 nodes 배열(또는 id 들). 여기 있는 채집터만 openNode 로 엽니다.
 *                나머지(상시 채집터 등)는 카드 안에 작은 실제 지도를 펼칩니다.
 *       zones  : nodes.json 의 zones (지금은 참고용 · 지도는 crystal.json 의 zones 로 그림)
 *       mapUrl(mapId) → 지도 그림 주소. 없으면 gath.js 와 같은 규칙.
 *       alarm(nodeId) → 걸어 둔 알람(gath-alarm.js JamGathAlarm.get) 또는 null. 있으면 시간제 채집터마다 🔔 버튼과
 *                「이 루트 시간 전부 알람」 버튼을 그림 (data-gabell · 누르는 처리는 gath.js · auth.js 가 권한으로 숨김).
 *       dataUrl : crystal.json 주소. 기본 './data/gather/crystal.json?v=<버전>'
 *       data    : 이미 읽은 crystal.json 객체(있으면 받지 않음 · 테스트용)
 *   window.JamGathCrystal.unmount()  — 1초 시계를 멈춥니다(el 이 문서에서 빠지면 저절로 멈춤).
 *   window.JamGathCrystal.syncAlarm() — 알람이 바뀌었을 때 🔔 버튼 모양만 다시 맞춥니다.
 *   window.JamGathCrystal.load(url?) — 데이터만 미리 받기(Promise).
 *
 *   gath.js 에서 탭 「💎 크리스탈 루트」 를 붙일 때 예:
 *     JamGathCrystal.mount(body, { ICO, openNode: id => openDlg(id), nodes: N, zones: Z, mapUrl: MAPURL });
 *
 * 에오르제아 시간: 현실 175초 = 에오르제아 1시간. 지도 좌표 → 그림 위 %: (좌표 − 1) × (sf / 100) / 41 × 100.
 * 선택한 레벨 · 속성 · 종류는 이 브라우저(localStorage)에만 저장합니다.
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'jamkeon.gath.cry';
  const EXP = ['신생', '창천', '홍련', '칠흑', '효월', '황금'];
  const EL = [['불', '#e5484d'], ['얼음', '#3aa6d8'], ['바람', '#27a36a'], ['땅', '#b07a2a'], ['번개', '#8b5cf6'], ['물', '#2f6fe4']];
  const KD = ['조각', '크리스탈', '클러스터'];
  const JOB = { min: '광부', btn: '원예가' };
  const ACT = ['채광', '채석', '벌목', '수확'];
  const KIND = { unspoiled: ['미지', '누구나 캘 수 있어요'], legendary: ['전설', '전승록을 읽어야 보여요'], ephemeral: ['환상', '정제용 소장품 · 4시간 동안'] };
  const EM = 175000 / 60; // 에오르제아 1분 = 현실 ms
  const defICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const defMAP = m => 'https://v2.xivapi.com/api/asset/map/' + m;

  const css = `.jgc .cl{list-style:none;margin:0;padding:6px 0;counter-reset:c}
.jgc .cr{text-align:left;position:relative;display:grid;grid-template-columns:118px minmax(0,1fr) auto;column-gap:16px;align-items:center;padding:12px 18px 12px 16px}
.jgc .cr+.cr{border-top:1px solid #efedf6}
.jgc .cr::before{content:"";position:absolute;left:54px;top:0;bottom:0;width:2px;background:#ece8fb;z-index:0}
.jgc .cr:first-child::before{top:50%}.jgc .cr:last-child::before{bottom:50%}
.jgc .cr .tm{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:3px;white-space:nowrap}
.jgc .cr .tm b{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:30px;min-width:66px;padding:1.5px 10px 0;border-radius:9px;background:#221d3d;color:#fff;font-size:15.5px;line-height:1;font-weight:800;font-variant-numeric:tabular-nums}
.jgc .cr.on .tm b{background:#1f9d5c}.jgc .cr.fill .tm b{background:#8f8aa8}
.jgc .cr .tm span{font-size:11px;line-height:14px;color:#8a87a3;background:#fff;padding:0 2px}
.jgc .cr .tm em{font-style:normal;font-size:12px;line-height:15px;font-weight:750;color:#3b3170;background:#fff;padding:0 2px}
.jgc .cr.on .tm em{color:#15784a}
.jgc .cr .mn{min-width:0;display:grid;gap:5px}
.jgc .cr .l1{display:flex;align-items:center;flex-wrap:wrap;gap:5px 6px;min-width:0}
.jgc .cr .l1 .zn{font-size:15px;font-weight:800;margin-left:4px;white-space:nowrap}
.jgc .cr .l1 .nn{font-size:13px;color:#5d5a78;white-space:nowrap}
.jgc .cr .l2{display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;font-size:13.5px;min-width:0}
.jgc .cr .l2>*{flex:none;width:auto;margin:0}.jgc .cr .l2 b{display:inline;font-weight:800;white-space:nowrap;color:#231d4a;font-size:14.5px}
.jgc .cr .l2 small{font-size:11px;font-weight:700;color:#8b5cf6}
.jgc .cr .l2 .cw{display:inline;width:auto;font-style:normal;color:#b3aecb;font-weight:700}
.jgc .cr .l2 .rd{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;padding:0 8px;border-radius:6px;background:#efeafe;color:#5b45d6;font-size:12px;line-height:1;font-weight:800;white-space:nowrap}
.jgc .cr .l2 .rd.g{background:#e7f7ee;color:#15784a}
.jgc .cr .l3{font-size:12px;line-height:16px;color:#8a87a3}.jgc .cr .l3 b{color:#5d5a78;font-weight:700}
.jgc .cr .ac{display:flex;align-items:center;gap:6px}
.jgc .cr .dt{grid-column:2/-1;display:grid;grid-template-rows:0fr;margin-top:0;transition:grid-template-rows .4s cubic-bezier(.2,.8,.2,1),margin-top .4s cubic-bezier(.2,.8,.2,1)}.jgc .cr .dt.op{grid-template-rows:1fr;margin-top:12px}.jgc .cr .dti{overflow:hidden;min-height:0}.jgc .cr .bigm .map{max-width:560px;margin:0;box-shadow:0 10px 30px -14px rgba(40,30,90,.45)}.jgc .cr.ck{cursor:pointer;transition:background .15s}.jgc .cr.ck:hover{background:#faf8ff}.jgc .cr.ck.fill:hover{background:#f6f3ff}.jgc .cr .mb .cv{display:inline-block;width:6px;height:6px;margin-left:6px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:translateY(-2px) rotate(45deg);transition:transform .3s}.jgc .cr.opn .mb .cv{transform:translateY(1px) rotate(225deg)}@media(prefers-reduced-motion:reduce){.jgc .cr .dt,.jgc .cr .mb .cv{transition:none}}.jgc .cl.card{padding:4px 0!important}.jgc .cl>.cr{margin:0!important}
.jgc .cr.fill{background:#fbfaff}
.jgc .emp.sm{margin-bottom:14px}
@media(max-width:560px){.jgc .cr{grid-template-columns:76px minmax(0,1fr);column-gap:10px;padding:12px 10px}.jgc .cr::before{left:37px}.jgc .cr .tm b{min-width:60px;font-size:14px}.jgc .cr .tm span{display:none}.jgc .cr .ac{grid-column:2;margin-top:8px}.jgc .cr .dt{grid-column:1/-1}.jgc .cr .l1 .zn{margin-left:0}}

.jgc{--ink:#221d3d;--sub:#6b6585;--line:#e7e3f3;--pri:#6d4fe0;--ok:#16a36a;--warn:#c27c00;--min:#a8641c;--btn:#23874a;--card:#ffffffd0;color:var(--ink);font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:14px;line-height:20px}
.jgc *{box-sizing:border-box}
.jgc [hidden]{display:none!important}
.jgc button{font-family:inherit}
.jgc.jgc button,.jgc .ch,.jgc .mb{box-sizing:border-box}
.jgc .card{background:var(--card);border:1px solid #fff;border-radius:22px;box-shadow:0 18px 44px -30px #2a2a6a88;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.jgc .cf{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;padding:12px 14px;margin-bottom:16px}
.jgc .fg{display:flex;align-items:center;gap:8px;min-width:0}
.jgc .fg>span{font-size:12px;font-weight:700;color:var(--sub);white-space:nowrap}
.jgc .chs{display:flex;gap:2px;padding:3px;border-radius:999px;background:#ece9f4;overflow-x:auto;scrollbar-width:none;min-width:0}
.jgc .chs::-webkit-scrollbar{display:none}
.jgc .ch{all:unset;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:29px;padding:1.5px 11px 0;line-height:1;border-radius:999px;font-size:12.5px;font-weight:650;color:#4b4760;cursor:pointer;white-space:nowrap;transition:background .2s,color .2s}
.jgc .ch:hover{color:var(--ink)}
.jgc .ch.on{background:#fff;color:var(--ink);box-shadow:0 2px 8px -3px #2a2a6a55}
.jgc .ch:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jgc .dot{flex:none;width:8px;height:8px;border-radius:50%;background:var(--c);margin:-1px 0 0 2px;box-shadow:0 0 0 2px color-mix(in srgb,var(--c) 22%,transparent)}
.jgc .tg{display:flex;align-items:center;gap:14px;padding:14px 18px;margin-bottom:16px}
.jgc .tg .ic{width:52px;height:52px;border-radius:12px}
.jgc .tg h3{margin:0;font-size:19px;line-height:26px;font-weight:750;letter-spacing:-.02em}
.jgc .tg p{margin:2px 0 0;font-size:12.5px;line-height:18px;color:var(--sub)}
.jgc .tg .sw{margin-left:auto;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px}
.jgc .ic{flex:none;width:40px;height:40px;border-radius:9px;background:#2a2740;box-shadow:0 2px 6px rgba(20,20,60,.25);object-fit:cover}
.jgc .ic.s{width:20px;height:20px;border-radius:5px;box-shadow:none;vertical-align:-5px}
.jgc .pl{display:inline-flex;align-items:center;justify-content:center;height:20px;padding:1.5px 8px 0;line-height:1;border-radius:999px;font-size:11.5px;font-weight:700;white-space:nowrap;flex:none;background:#ecebf2;color:var(--sub)}
.jgc .pl.min{background:#f7ead9;color:var(--min)}.jgc .pl.btn{background:#e3f5e9;color:var(--btn)}
.jgc .pl.unspoiled{background:#efeaff;color:#5b3fd0}.jgc .pl.legendary{background:#fff1d6;color:#a35f00}.jgc .pl.ephemeral{background:#e2f1fc;color:#1f6fb8}
.jgc .pl.n{background:#e6f7ef;color:var(--ok)}.jgc .pl.r{background:#fde7ec;color:#c4123b}
.jgc .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start}
.jgc .rc{padding:16px 16px 14px;display:flex;flex-direction:column;min-width:0}
.jgc .rh{display:flex;align-items:flex-start;gap:10px}
.jgc .rk{flex:none;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding-top:0;line-height:1;border-radius:50%;background:var(--ink);color:#fff;font-size:13px;font-weight:800;font-variant-numeric:tabular-nums}
.jgc .rt{flex:1;min-width:0}
.jgc .rt b{display:block;font-size:15px;line-height:22px;font-weight:750;letter-spacing:-.01em}
.jgc .rt .fl{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
.jgc .sl{display:inline-flex;align-items:center;height:28px;padding:.5px 11px 0;box-sizing:border-box;line-height:1;border-radius:999px;font-size:12px;font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums;background:#fff6e5;color:var(--warn)}
.jgc .sl.on{background:#e6f7ef;color:var(--ok)}
.jgc .sl::before{content:"";flex:none;width:7px;height:7px;border-radius:50%;margin:-1px 6px 0 0;box-shadow:inset 0 0 0 1.6px currentColor}.jgc .sl.on::before{background:currentColor}
.jgc .tw{margin-top:10px}
.jgc .sp{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:2px;position:relative}
.jgc .sp li{position:relative;display:flex;gap:10px;padding:6px 0;font-size:13px;line-height:20px;min-width:0}
.jgc .sp li:not(:last-child)::after{content:"";position:absolute;left:10.5px;top:30px;bottom:-4px;width:1px;background:var(--line)}
.jgc .no{flex:none;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;padding-top:1.5px;line-height:1;border-radius:50%;background:#efeaff;color:#4b3bd6;font-size:11.5px;font-weight:800;font-variant-numeric:tabular-nums}
.jgc .sp li>div{min-width:0;padding-top:1px}
.jgc .sp b{font-weight:700}
.jgc .mu{color:var(--sub);font-size:12px;line-height:18px}
.jgc .co{font-variant-numeric:tabular-nums}
.jgc .or{display:block;margin-top:2px}
.jgc .ra{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;margin-top:auto;padding-top:12px}
.jgc .mb{all:unset;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:33px;padding:2.5px 14px 0;line-height:1;border-radius:999px;background:#efeaff;color:#4b3bd6;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap}
.jgc .mb:hover{background:#e4dcff}.jgc .mb:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jgc .mb svg{flex:none;margin-top:-1px}
.jgc .tw{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px}
.jgc .gb{height:28px;padding:0 12px 1px 10px;gap:5px;font-size:12px;background:#fff;border:1px solid var(--line);color:#4b4760;transition:background .15s,box-shadow .15s,transform .15s}
.jgc .gb:hover{background:#fff;color:var(--ink);transform:translateY(-1px);box-shadow:0 4px 12px rgba(60,40,140,.16)}
.jgc .gb.on{background:#efeaff;border-color:#cfc3ff;color:#4b3bd6}.jgc .gb.on:hover{background:#e4dcff}
.jgc .gb.all{height:30px;padding:0 14px 0 12px;font-size:12.5px}
.jgc .gb.all:not(.on){background:var(--ink);border-color:var(--ink);color:#fff;box-shadow:0 8px 18px -10px var(--ink)}
.jgc .tg .sw{align-items:center}
.jgc .map{position:relative;width:100%;max-width:340px;aspect-ratio:1;margin-top:12px;border-radius:16px;overflow:hidden;background:#d9d2bd linear-gradient(110deg,#d9d2bd 30%,#e9e3d0 50%,#d9d2bd 70%) 0 0/250% 100%}
.jgc .map .mi{position:absolute;inset:0}
.jgc .map.ld{animation:jgcSh 1.4s linear infinite}@keyframes jgcSh{to{background-position:-150% 0}}
.jgc .map img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .35s}
.jgc .map img.ok{opacity:1}
.jgc .map svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.jgc .map text{font-weight:800;font-size:3.6px;paint-order:stroke;stroke:#fff;stroke-width:1.1px;stroke-linejoin:round;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif}
.jgc .map .pu{transform-box:fill-box;transform-origin:center;animation:jgcPu 1.8s ease-out infinite}@keyframes jgcPu{from{transform:scale(.6);opacity:.9}to{transform:scale(2.2);opacity:0}}
.jgc .mmsg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:12.5px;font-weight:650;color:#6b5a32;white-space:nowrap}
.jgc .mlb{position:absolute;left:8px;bottom:8px;display:inline-flex;align-items:center;height:26px;padding:1px 10px 0;line-height:1;border-radius:999px;background:#ffffffde;font-size:11.5px;font-weight:700;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.jgc .nt{margin:14px 4px 0;font-size:12px;line-height:19px;color:var(--sub)}
.jgc .emp{padding:40px 20px;text-align:center;color:var(--sub);font-size:13.5px;line-height:22px}
.jgc .emp b{display:block;color:var(--ink);font-size:15px;line-height:22px;margin-bottom:2px}
.jgc .bd.in{animation:jgcIn .28s cubic-bezier(.2,.8,.2,1) both}@keyframes jgcIn{from{opacity:0;transform:translateY(8px)}}
@media(max-width:900px){.jgc .grid{grid-template-columns:minmax(0,1fr)}}
@media(max-width:560px){.jgc .cf{padding:10px;gap:8px}.jgc .fg{width:100%}.jgc .fg>span{width:38px;flex:none;font-size:11.5px}.jgc .ch{padding:1.5px 9px 0}.jgc .chs.c-el{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));flex:1;border-radius:17px}
 .jgc .tg{flex-wrap:wrap;padding:12px 14px}.jgc .tg .sw{margin-left:0;justify-content:flex-start;width:100%}.jgc .rc{padding:14px 12px 12px}.jgc .map{max-width:none}}
@media(prefers-reduced-motion:reduce){.jgc *{animation:none!important;transition:none!important}}
@media(prefers-color-scheme:dark){.jgc .cr .l2 b{color:#f1eeff}
.jgc{--ink:#eceaf3;--sub:#a09cb0;--line:#34313f;--card:#1f1d28d8}
.jgc .card{border-color:#2e2b3a}.jgc .chs{background:#2a2734}.jgc .ch{color:#c9c5d8}.jgc .ch.on{background:#3a3650;color:#fff}
.jgc .pl{background:#2e2b3a}.jgc .mb,.jgc .no{background:#2e2950;color:#cfc6ff}.jgc .gb{background:#15141b;border-color:#34313f;color:var(--ink)}.jgc .gb.on{background:#2e2950;border-color:#4a4378;color:#cfc6ff}.jgc .gb.all:not(.on){background:#eceaf3;border-color:#eceaf3;color:#16151a}.jgc .rk{background:#eceaf3;color:#16151a}
.jgc .sl{background:#3a2f1a}.jgc .sl.on{background:#173a2b}.jgc .mlb{background:#1f1d28de;color:var(--ink)}}
/* 알약 글씨 가운데: 줄 높이 = 상자 높이 */
.jgc .ch.ch.ch{line-height:29px;padding-top:.5px;padding-bottom:0}.jgc .pl.pl.pl{line-height:20px;padding-top:.5px;padding-bottom:0}.jgc .cr .l2 .rd.rd{line-height:22px;padding-top:.5px;padding-bottom:0}.jgc .mb.mb{line-height:33px;padding-top:1px;padding-bottom:0}
`;
  let stEl = null;
  function addCss() { if (stEl && stEl.isConnected) return; stEl = document.createElement('style'); stEl.textContent = css; document.head.appendChild(stEl); }

  /* ---------- 저장 ---------- */
  const rd = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const wr = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
  const S = { lv: 60, el: 4, k: 2, cl: 30 };
  function readS() {
    const v = rd();
    S.lv = [50, 60, 70, 80, 90, 100].includes(v.lv) ? v.lv : 60;
    S.cl = v.cl === 60 ? 60 : 30;
    S.el = v.el >= 0 && v.el < 6 ? v.el : 4;
    S.k = v.k >= 0 && v.k < 3 ? v.k : 2;
  }

  /* ---------- 데이터 ---------- */
  let D = null, dP = null, dErr = null;
  function load(url) {
    return dP || (dP = fetch(url || './data/gather/crystal.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => (D = j), e => { dErr = e; dP = null; throw e; }));
  }

  /* ---------- 에오르제아 시간 ---------- */
  const two = n => String(n).padStart(2, '0');
  const hm = ms => { const d = new Date(ms); return two(d.getHours()) + ':' + two(d.getMinutes()); };
  function dur(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); if (s >= 3600) { const m = Math.floor(s % 3600 / 60); return `${Math.floor(s / 3600)}시간${m ? ' ' + m + '분' : ''}`; } return s >= 60 ? `${Math.floor(s / 60)}분 ${two(s % 60)}초` : `${s}초`; }
  const realUp = up => { const s = Math.round(up * EM / 1000); return s >= 60 ? `${Math.floor(s / 60)}분${s % 60 ? ' ' + (s % 60) + '초' : ''}` : s + '초'; };
  function stOf(n, now) {
    const e = now / EM, day = Math.floor(e / 1440) * 1440;
    let on = null, next = Infinity;
    for (let k = -1; k <= 1; k++) for (const h of n.t) {
      const s = day + k * 1440 + h * 60, en = s + n.up;
      if (s <= e && e < en) { if (!on || en > on[1]) on = [s, en]; }
      if (s > e && s < next) next = s;
    }
    if (on) return { on: true, a: on[0] * EM, b: on[1] * EM };
    if (next === Infinity) next = day + 1440 + n.t[0] * 60;
    return { on: false, a: next * EM, b: (next + n.up) * EM };
  }
  const stTxt = (s, now) => s.on ? `떠 있어요 · ${dur(s.b - now)} 남음` : `${dur(s.a - now)} 뒤 · ${hm(s.a)}`;

  /* ---------- 그리기 조각 ---------- */
  let host = null, root = null, body = null, C = {}, OPEN = new Set(), tick = 0, curCS = [];
  const ICO = id => (C.ICO || defICO)(id);
  const MAPU = m => (C.mapUrl || defMAP)(m);
  const fmt = v => Number(v).toFixed(1);
  const img = (ic, cls) => ic ? `<img class="ic${cls ? ' ' + cls : ''}" src="${esc(ICO(ic))}" alt="" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">` : '';
  const it = id => (D.items[id] || {});
  const itm = (id, cls) => `${img(it(id).icon, cls || 's')} <b>${esc(it(id).ko)}</b>`;
  const PIN = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M12 2.5a7 7 0 0 1 7 7c0 4.9-5.6 10.9-6.3 11.6a1 1 0 0 1-1.4 0C10.6 20.4 5 14.4 5 9.5a7 7 0 0 1 7-7zm0 4.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z"/></svg>';
  // 🔔 알람 (빈 종 = 안 걸림 · 꽉 찬 종 = 걸림)
  const BELL = on => `<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">${on ? '<path fill="currentColor" d="M12 2.5a1.6 1.6 0 0 1 1.6 1.6v.6a6.2 6.2 0 0 1 4.6 6v3.9l1.7 2.3c.5.7 0 1.6-.8 1.6H4.9c-.8 0-1.3-.9-.8-1.6l1.7-2.3v-3.9a6.2 6.2 0 0 1 4.6-6v-.6A1.6 1.6 0 0 1 12 2.5zM9.6 19.6h4.8a2.4 2.4 0 0 1-4.8 0z"/>' : '<path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" d="M12 3.6c.5 0 .8.4.8.8v1.1a5.6 5.6 0 0 1 4.7 5.5v4l1.6 2.2c.2.3 0 .6-.3.6H5.2c-.3 0-.5-.3-.3-.6l1.6-2.2v-4a5.6 5.6 0 0 1 4.7-5.5V4.4c0-.4.3-.8.8-.8z"/><path fill="currentColor" d="M9.6 19.6h4.8a2.4 2.4 0 0 1-4.8 0z"/>'}</svg>`;
  const alOn = id => !!(C.alarm && C.alarm(+id));
  const timedIds = () => { const R = curR(); return R ? [...new Set((curCS.length ? curCS.map(x => x.o) : R.o).map(o => o[1]).filter(id => D.nodes[id] && D.nodes[id].t && canOpen(id)))] : []; };
  const curR = () => D && (D.routes[S.lv] || {})[2 + S.k * 6 + S.el];
  function bellHtml(id) { const on = alOn(id); return `<button type="button" class="mb gb${on ? ' on' : ''}" data-gabell="${id}" aria-pressed="${on}" title="${on ? '알람을 걸어 뒀어요 · 누르면 지워요' : '뜨기 전에 알려 드려요'}">${BELL(on)}<span>${on ? '알람 걸림' : '알람'}</span></button>`; }
  function allHtml(ids) { if (!ids.length) return ''; const on = ids.every(alOn); return `<button type="button" class="mb gb all${on ? ' on' : ''}" data-gabell="" data-gaall="${ids.join(',')}" aria-pressed="${on}" title="${on ? '모두 걸어 뒀어요 · 누르면 전부 지워요' : `시간제 채집터 ${ids.length}곳에 한 번에 알람을 걸어요`}">${BELL(on)}<span>${on ? '이 루트 알람 전부 걸림' : '이 루트 시간 전부 알람'}</span></button>`; }
  function syncAlarm() {
    if (!root || !root.isConnected || !C.alarm) return;
    // 다시 만들어도 누르던 버튼에 포커스가 남게
    const swap = (b, html) => { const t = document.createElement('div'); t.innerHTML = html; const nb = t.firstChild, f = document.activeElement === b; b.replaceWith(nb); if (f) try { nb.focus({ preventScroll: true }); } catch (e) {} };
    root.querySelectorAll('[data-gaall]').forEach(b => { const ids = b.dataset.gaall.split(',').filter(Boolean).map(Number); if (ids.length) swap(b, allHtml(ids)); });
    root.querySelectorAll('.gb[data-gabell]:not([data-gaall])').forEach(b => { if (b.classList.contains('on') !== alOn(b.dataset.gabell)) swap(b, bellHtml(b.dataset.gabell)); });
  }
  const canOpen = id => {
    if (!C.openNode || !C.nodes) return false;
    if (!C._ids) C._ids = new Set((C.nodes || []).map(n => +(n && typeof n === 'object' ? n.id : n)));
    return C._ids.has(+id);
  };
  // 받침에 따라 조사 고르기 (을/를 · 으로/로)
  const bat = w => { const c = String(w || '').trim().slice(-1).charCodeAt(0) - 0xac00; return c >= 0 && c <= 11171 ? c % 28 : -1; };
  const eul = w => bat(w) > 0 ? '을' : '를';
  const ro = w => { const b = bat(w); return b > 0 && b !== 8 ? '으로' : '로'; };
  const lvTxt = n => `Lv ${n.lv}${n.stars ? ' ' + '★'.repeat(n.stars) : ''}`;

  function shell() {
    const g = (k, list) => `<div class="chs c-${k}" role="group">${list.map(([v, t, ex]) => `<button type="button" class="ch${S[k] === v ? ' on' : ''}" data-k="${k}" data-v="${v}" aria-pressed="${S[k] === v}"${ex || ''}>${t}</button>`).join('')}</div>`;
    host.innerHTML = `<div class="jgc"><div class="card cf">
      <div class="fg"><span>레벨</span>${g('lv', [50, 60, 70, 80, 90, 100].map(v => [v, 'Lv ' + v]))}</div>
      <div class="fg"><span>속성</span>${g('el', EL.map(([t, c], i) => [i, `<i class="dot" style="--c:${c}" aria-hidden="true"></i>${t}`]))}</div>
      <div class="fg"><span>종류</span>${g('k', KD.map((t, i) => [i, t, i === 0 ? ' title="게임 안 이름은 「샤드」예요"' : '']))}</div>
      <div class="fg"><span>코스</span>${g('cl', [[30, '30분'], [60, '1시간']])}</div></div>
      <div class="bd" aria-live="polite"></div></div>`;
    root = host.firstChild; body = root.querySelector('.bd');
    root.addEventListener('click', onClick);
  }

  function stepsFor(o) {
    const [m, id, src] = o, n = D.nodes[id], z = D.zones[n.z] || {}, tgt = 2 + S.k * 6 + S.el;
    const ae = n.ae != null && z.ae ? z.ae[n.ae] : null;
    const st = [];
    st.push(ae ? `에테라이트 <b>${esc(ae.ko)}</b>${ro(ae.ko)} 텔레포<div class="mu co">${esc(z.ko)} · X ${fmt(ae.x)} Y ${fmt(ae.y)}</div>`
      : `<b>${esc(z.ko)}</b>${ro(z.ko)} 이동<div class="mu">${z.ko === '저지 드라바니아' ? '이딜샤이어에서 걸어가요' : '가까운 에테라이트가 없어요'}</div>`);
    st.push(`<b>${esc(n.name || z.ko)}</b> <span class="co">(${fmt(n.x)}, ${fmt(n.y)})</span><div class="mu">${JOB[n.job]} ${lvTxt(n)} · ${ACT[n.type]} 지점${n.folk ? ` · 「${esc(it(n.folk).ko)}」 필요` : ''}</div>`);
    const c = (n.cry || []).find(x => x[0] === tgt), red = src && D.reduce[src];
    const yb = (n.yb || []).map(([p, v, y]) => `${esc(D.params[p] || '')} ${v} 이상이면 채집량 +${y}`).join(' · ');
    if (c) st.push(`${c[1] ? '숨은 칸에서 ' : ''}${itm(tgt)} 캐기${c[1] ? '<div class="mu">칸에 바로 안 보이는 숨은 품목이에요</div>' : yb ? `<div class="mu">${yb}</div>` : ''}${src ? `<span class="or mu">또는 아래처럼 정제해도 나와요</span>` : ''}`);
    if (src) {
      st.push(`${itm(src)}${it(src).c ? eul(it(src).ko) + ' <b>수집품</b>으로 캐기' : ' 캐기'}<div class="mu">수집 가치가 높을수록 정제 결과가 좋아요</div>`);
      const outs = [...new Set([red && red.main, tgt].filter(Boolean))];
      st.push(`<b>정제</b> → ${outs.map(x => itm(x)).join(' + ')}${red && red.to && red.to.length > 1 ? `<div class="mu">같이 나올 수 있는 것: ${red.to.filter(x => x !== tgt).map(x => esc(it(x).ko)).join(' · ')}</div>` : ''}`);
    }
    return st;
  }
  function titleOf(o) {
    const n = D.nodes[o[1]];
    if (o[0] === 'n') return '상시 채집터에서 바로 캐기';
    if (o[0] === 'r') return '수집품을 캐서 정제하기';
    return `${KIND[n.kind] ? KIND[n.kind][0] : '시간제'} 채집터${o[2] ? ' · 캐기 또는 정제' : '에서 캐기'}`;
  }
  // ── 코스: 지금 에오르제아 시간부터 L(현실) 동안 뜨는 시간제·정제 채집터를 차례로 ──
  // 한 곳에 머무는 시간(텔레포·캐기·정제)은 현실 4분으로 잡고, 빈 시간은 언제나 캘 수 있는 정제용 채집터로 채웁니다.
  const STOP = 4 * 60e3;
  function wins(n, now, end) {
    const e0 = now / EM, day = Math.floor(e0 / 1440) * 1440, out = [];
    for (let k = -1; k <= 1; k++) for (const h of n.t) { const a = (day + k * 1440 + h * 60) * EM, b = a + n.up * EM; if (b > now && a < end) out.push({ a, b }); }
    return out.sort((x, y) => x.a - y.a);
  }
  function course(R, now, L) {
    const end = now + L * 60e3, cand = R.o.map((o, i) => ({ o, i, n: D.nodes[o[1]] })).filter(c => c.n && c.o[0] !== 'n');
    const timed = cand.filter(c => c.n.t), always = cand.filter(c => !c.n.t), used = new Set(), out = [];
    let cur = now;
    while (cur < end && out.length < 14) {
      let best = null;
      for (const c of timed) for (const w of wins(c.n, now, end)) {
        if (used.has(c.o[1] + ':' + w.a)) continue;
        const st = Math.max(cur, w.a); if (st >= end || w.b - st < 90e3) continue;
        const sc = st + c.i * 30e3; // 같은 때면 순위 높은(레벨 맞는) 곳 먼저
        if (!best || sc < best.sc) best = { c, w, st, sc };
      }
      if (best && best.st - cur < STOP) { used.add(best.c.o[1] + ':' + best.w.a); out.push({ o: best.c.o, st: best.st, w: best.w }); cur = best.st + STOP; }
      else if (always.length && !(out.length && out[out.length - 1].fill)) { const until = best ? best.st : end; out.push({ o: always[0].o, st: cur, fill: true, until }); cur = until; }
      else if (best) { used.add(best.c.o[1] + ':' + best.w.a); out.push({ o: best.c.o, st: best.st, w: best.w }); cur = best.st + STOP; }
      else break;
    }
    return out;
  }
  const etHm = ms => { const m = Math.floor(ms / EM) % 1440; return two(Math.floor(m / 60)) + ':' + two(m % 60); };
  function stopHtml(x, now) {
    const on = x.st <= now;
    const when = x.fill ? `${on ? '지금' : hm(x.st)} ~ ${hm(x.until)}` : on ? `지금 · ${dur(x.w.b - now)} 남음` : `${hm(x.st)} 시작 · ${dur(x.st - now)} 뒤`;
    return `<div class="ct${on ? ' on' : ''}"${x.fill ? '' : ` data-cst="${x.st}" data-cwb="${x.w.b}"`}><b>${on ? '지금' : hm(x.st)}</b><span>에오르제아 ${etHm(x.st)}${x.fill ? ' · 빈 시간 채우기' : ''}</span><em>${when}</em></div>`;
  }
  function rowHtml(x, i, now) {
    const o = x.o, [m, id, src] = o, n = D.nodes[id], z = D.zones[n.z] || {}, tgt = 2 + S.k * 6 + S.el, ae = n.ae != null && z.ae ? z.ae[n.ae] : null;
    const on = x.st <= now, key = 'c' + i + ':' + id, op = OPEN.has(key);
    const when = x.fill ? `~ ${hm(x.until)}` : on ? `${dur(x.w.b - now)} 남음` : `${dur(x.st - now)} 뒤`;
    const what = src ? `${img(it(src).icon, 's')}<b>${esc(it(src).ko)}</b>${it(src).c ? '<small>수집품</small>' : ''}<i class="cw" aria-hidden="true">→</i><span class="rd">정제</span><i class="cw" aria-hidden="true">→</i>${img(it(tgt).icon, 's')}<b>${esc(it(tgt).ko)}</b>` : `${img(it(tgt).icon, 's')}<b>${esc(it(tgt).ko)}</b><span class="rd g">바로 캐기</span>`;
    const kd = n.kind && KIND[n.kind] ? KIND[n.kind][0] : x.fill ? '언제나' : '시간제';
    return `<li class="cr ck${on ? ' on' : ''}${x.fill ? ' fill' : ''}${op ? ' opn' : ''}" data-det="${key}">
      <div class="tm"${x.fill ? '' : ` data-cst="${x.st}" data-cwb="${x.w.b}"`}><b>${on ? '지금' : hm(x.st)}</b><span>에오르제아 ${etHm(x.st)}</span><em>${when}</em></div>
      <div class="mn"><div class="l1"><span class="pl ${n.job}">${JOB[n.job]}</span><span class="pl ${n.kind || 'n'}">${kd}</span><span class="pl">Lv ${n.lv}</span><b class="zn">${esc(z.ko)}</b><span class="nn">${esc(n.name || '')} <span class="co">(${fmt(n.x)}, ${fmt(n.y)})</span></span></div>
        <div class="l2">${what}</div>${ae ? `<div class="l3">에테라이트 <b>${esc(ae.ko)}</b>${x.fill ? ' · 시간제가 없는 동안 캐기' : ''}</div>` : x.fill ? '<div class="l3">시간제가 없는 동안 캐기</div>' : ''}</div>
      <div class="ac">${C.alarm && n.t && canOpen(id) ? bellHtml(id) : ''}<button type="button" class="mb" data-det="${key}" aria-expanded="${op}">${op ? '접기' : '지도'}<i class="cv" aria-hidden="true"></i></button></div>
      <div class="dt${op ? ' op' : ''}" data-detbox="${key}"><div class="dti">${op ? detHtml(o, key) : ''}</div></div></li>`;
  }
  // 줄을 누르면 펼쳐지는 칸: 지도만 크게 (지도가 없는 곳은 예전처럼 순서 안내)
  function detHtml(o, key) {
    const z = D.zones[D.nodes[o[1]].z] || {};
    if (z.map) return `<div class="bigm">${mapHtml(o[1])}</div>`;
    return `<ol class="sp">${stepsFor(o).map((s, j) => `<li><span class="no" aria-hidden="true">${j + 1}</span><div>${s}</div></li>`).join('')}</ol>${canOpen(o[1]) ? `<div class="ra"><button type="button" class="mb" data-open="${o[1]}">${PIN}큰 지도에서 보기</button></div>` : ''}${z.map ? mapHtml(o[1]) : ''}`;
  }
  function cardHtml(o, i, now, x) {
    const n = D.nodes[o[1]], z = D.zones[n.z] || {};
    const pills = [`<span class="pl ${n.job}">${JOB[n.job]}</span>`, n.kind ? `<span class="pl ${n.kind}" title="${esc(KIND[n.kind] ? KIND[n.kind][1] : '')}">${KIND[n.kind] ? KIND[n.kind][0] : esc(n.kind)}</span>` : '<span class="pl n">언제나</span>', `<span class="pl">Lv ${n.lv}</span>`, z.exp != null ? `<span class="pl">${EXP[z.exp]}</span>` : ''].join('');
    const tw = n.t ? (() => { const s = stOf(n, now); return `<div class="tw"><span class="sl${s.on ? ' on' : ''}" data-tw="${o[1]}" title="에오르제아 ${n.t.map(h => h + ':00').join(' · ')}부터 ${n.up / 60}시간 (현실 ${realUp(n.up)})">${stTxt(s, now)}</span>${C.alarm && canOpen(o[1]) ? bellHtml(o[1]) : ''}</div>`; })() : '';
    const key = i + ':' + o[1];
    const mapBtn = canOpen(o[1]) ? `<button type="button" class="mb" data-open="${o[1]}">${PIN}지도에서 보기</button>`
      : z.map ? `<button type="button" class="mb" data-map="${key}" aria-expanded="${OPEN.has(key)}">${PIN}${OPEN.has(key) ? '지도 접기' : '지도에서 보기'}</button>` : '';
    return `<article class="card rc${x ? ' cs' : ''}">${x ? stopHtml(x, now) : ''}<div class="rh"><span class="rk" aria-label="${i + 1}번째">${i + 1}</span><div class="rt"><b>${titleOf(o)}</b><div class="fl">${pills}</div></div></div>${tw}
      <ol class="sp">${stepsFor(o).map((s, j) => `<li><span class="no" aria-hidden="true">${j + 1}</span><div>${s}</div></li>`).join('')}</ol>
      <div class="ra">${mapBtn}</div><div data-mapbox="${key}">${OPEN.has(key) ? mapHtml(o[1]) : ''}</div></article>`;
  }
  const pct = (v, z) => (v - 1) * (z.sf || 100) / 100 / 41 * 100;
  function mapHtml(id) {
    const n = D.nodes[id], z = D.zones[n.z] || {}, ae = n.ae != null && z.ae ? z.ae[n.ae] : null;
    const nx = pct(n.x, z), ny = pct(n.y, z), ax = ae ? pct(ae.x, z) : 0, ay = ae ? pct(ae.y, z) : 0;
    // 지도를 키워도 표시 · 이름표는 크기 그대로 (mapzoom.js .pzk)
    const K = (x, y, t) => `<g transform="translate(${x} ${y})"><g class="pzk">${t}</g></g>`;
    const lbl = (x, y, t, c) => `<text y="${y}" text-anchor="${x > 70 ? 'end' : x < 30 ? 'start' : 'middle'}" fill="${c}">${esc(t)}</text>`;
    return `<div class="map ld" data-pz><div class="mi" data-pz-layer><img alt="${esc(z.ko)} 지도" src="${esc(MAPU(z.map))}" draggable="false"><svg viewBox="0 0 100 100" aria-hidden="true">
      ${ae ? `<path d="M${ax} ${ay} L${nx} ${ny}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke"/><path d="M${ax} ${ay} L${nx} ${ny}" stroke="#221d3d" stroke-width="1.6" fill="none" stroke-dasharray="1 5" stroke-linecap="round" vector-effect="non-scaling-stroke"/>` : ''}
      ${K(nx, ny, `<circle class="pu" r="3" fill="none" stroke="#6d4fe0" stroke-width="2" vector-effect="non-scaling-stroke"/>
      <circle r="3" fill="rgba(109,79,224,.3)" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/><circle r=".9" fill="#6d4fe0" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke"/>
      ${lbl(nx, ny > 88 ? -4.5 : 7, n.name || '', '#4a34b0')}`)}
      ${ae ? K(ax, ay, `<circle r="1.8" fill="#2f7fe4" stroke="#fff" stroke-width="1.6" vector-effect="non-scaling-stroke"/>${lbl(ax, -3, ae.ko, '#1c4f9c')}`) : ''}</svg></div>
      <span class="mmsg">지도 불러오는 중…</span><span class="mlb co">${esc(z.ko)} · X ${fmt(n.x)} Y ${fmt(n.y)}</span></div>`;
  }
  function wireMaps(scope) {
    scope.querySelectorAll('.map.ld').forEach(mp => {
      const im = mp.querySelector('img'), msg = mp.querySelector('.mmsg');
      const ok = () => { im.classList.add('ok'); mp.classList.remove('ld'); if (msg) msg.remove(); };
      if (im.complete && im.naturalWidth) ok(); else { im.onload = ok; im.onerror = () => { mp.classList.remove('ld'); if (msg) msg.textContent = '지도를 못 불러왔어요'; }; }
    });
  }

  function draw(anim) {
    if (!root) return;
    if (dErr) { body.innerHTML = `<div class="card emp"><b>크리스탈 데이터를 못 불러왔어요</b>${esc(dErr.message)}<br>새로고침 해 주세요</div>`; return; }
    if (!D) { body.innerHTML = '<div class="card emp">크리스탈 데이터 받는 중…</div>'; return; }
    const now = Date.now(), tgt = 2 + S.k * 6 + S.el, t = it(tgt), R = (D.routes[S.lv] || {})[tgt] || { o: [], all: {} };
    const a = R.all || {}, tot = (a.n || 0) + (a.t || 0) + (a.r || 0), more = tot - R.o.length;
    const sw = [a.t ? `<span class="pl ephemeral">시간제 ${a.t}곳</span>` : '', a.r ? `<span class="pl unspoiled">정제 ${a.r}곳</span>` : ''].join('');
    const onlyN = R.o.length && R.o.every(o => o[0] === 'n'), CS = onlyN ? [] : course(R, now, S.cl);
    curCS = CS;
    const ab = C.alarm ? allHtml(timedIds()) : '';
    const head = `<div class="card tg">${img(t.icon)}<div><h3>${esc(t.ko)}</h3><p>채집 Lv ${S.lv} 기준 · ${onlyN ? '언제나 있는 채집터' : `지금부터 ${S.cl === 60 ? '1시간' : '30분'} 정제 코스`}</p></div>${sw || ab ? `<div class="sw">${sw}${ab}</div>` : ''}</div>`;
    body.innerHTML = head + (CS.length
      ? `<ol class="card cl">${CS.map((x, i) => rowHtml(x, i, now)).join('')}</ol>
        <p class="nt">지금부터 현실 ${S.cl === 60 ? '1시간' : '30분'} 동안 뜨는 곳을 시간 순서로 이었어요 · 한 곳에 4분쯤(텔레포 · 캐기 · 정제) 잡았어요 · 같은 시간이면 레벨 ${S.lv - 10}~${S.lv} 채집터 먼저${a.n ? ` · 언제나 있는 채집터 ${a.n}곳은 효율이 낮아서 뺐어요` : ''}</p>`
      : R.o.length
      ? `<div class="card emp sm"><b>${esc(t.ko)}${onlyN ? '는 정제로 나오지 않아요' : '는 이 시간에 뜨는 곳이 없어요'}</b>${onlyN ? '시간제 · 정제 채집터가 없어서 언제나 있는 채집터를 보여 줘요' : '코스를 1시간으로 늘리거나 레벨을 바꿔 보세요'}</div>${onlyN ? `<div class="grid">${R.o.map((o, i) => cardHtml(o, i, now)).join('')}</div>` : ''}`
      : `<div class="card emp"><b>이 조합은 루트가 없어요</b>Lv ${S.lv} 안에서 ${esc(t.ko)}${eul(t.ko)} 주는 채집터나 정제 재료를 못 찾았어요<br>레벨이나 종류를 바꿔 보세요</div>`);
    wireMaps(body);
    if (anim && !RM()) { body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); }
  }
  function upd() {
    if (!root || !D) return;
    const now = Date.now();
    // 코스 첫 곳이 끝나면 코스를 다시 짬
    if (curCS.length && curCS[0].w && curCS[0].w.b < now || curCS.length && curCS[0].fill && curCS[0].until < now) { draw(false); return; }
    body.querySelectorAll('.cr .tm[data-cst]').forEach(el => { const st = +el.dataset.cst, wb = +el.dataset.cwb, on = st <= now, e = el.querySelector('em'), b = el.querySelector('b'); el.parentNode.classList.toggle('on', on); b.textContent = on ? '지금' : hm(st); e.textContent = on ? `${dur(wb - now)} 남음` : `${dur(st - now)} 뒤`; });
    body.querySelectorAll('[data-tw]').forEach(el => { const s = stOf(D.nodes[el.dataset.tw], now); el.className = 'sl' + (s.on ? ' on' : ''); el.textContent = stTxt(s, now); });
  }
  function onClick(e) {
    const t = e.target;
    const ch = t.closest('[data-k]');
    if (ch) {
      const k = ch.dataset.k; S[k] = +ch.dataset.v; wr(S);
      ch.parentNode.querySelectorAll('.ch').forEach(b => { const on = b === ch; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      OPEN.clear(); draw(true); return;
    }
    const op = t.closest('[data-open]'); if (op) { C.openNode(+op.dataset.open); return; }
    const dt = t.closest('[data-det]');
    // 줄 아무 데나 눌러도 펼침 (알람 버튼 · 펼친 지도 안은 빼고)
    if (dt && !(t.closest('.dt') || (t.closest('button,a,input,select') && !t.closest('button[data-det]')))) {
      const key = dt.dataset.det, li = dt.closest('.cr') || dt, box = li.querySelector('.dt'), in_ = box && box.firstElementChild, on = !OPEN.has(key), x = curCS[+key.slice(1).split(':')[0]];
      if (!box || !in_) return;
      if (on) OPEN.add(key); else OPEN.delete(key);
      const bt = li.querySelector('button[data-det]'); if (bt) { bt.setAttribute('aria-expanded', on); bt.firstChild.textContent = on ? '접기' : '지도'; }
      li.classList.toggle('opn', on);
      clearTimeout(box._t);
      if (on) { if (x) in_.innerHTML = detHtml(x.o, key); wireMaps(box); void box.offsetHeight; box.classList.add('op'); }
      else { box.classList.remove('op'); box._t = setTimeout(() => { if (!box.classList.contains('op')) in_.innerHTML = ''; }, RM() ? 0 : 420); }
      return;
    }
    const mb = t.closest('[data-map]');
    if (mb) {
      const key = mb.dataset.map, box = body.querySelector(`[data-mapbox="${key}"]`), on = !OPEN.has(key);
      if (on) OPEN.add(key); else OPEN.delete(key);
      mb.setAttribute('aria-expanded', on); mb.lastChild.textContent = on ? '지도 접기' : '지도에서 보기';
      box.innerHTML = on ? mapHtml(+key.split(':')[1]) : ''; if (on) wireMaps(box);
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
  window.JamGathCrystal = { mount, unmount, load, syncAlarm };
})();
