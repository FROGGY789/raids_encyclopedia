/* gath.js — ⏰ 채집 도우미 (2단계: 지금 · 곧 / 전체 목록 / 즐겨찾기 / 상세 지도 · 3단계: 🔔 알람 — 엔진 · 설정 조각은 gath-alarm.js)
 *
 * 입구 네 번째 카드를 처음 누를 때만 받는 코드 (hub.js loadGath). 데이터는 data/gather/nodes.json (README 참고).
 * 에오르제아 시간: 현실 175초 = 에오르제아 1시간. 채집터는 t[i]시 정각에 떠서 up 분(에오르제아) 동안 유지.
 * 지도 좌표 → 그림 위 위치: (좌표 − 1) × (sf / 100) / 41 (오프셋 0). 즐겨찾기 · 필터는 이 브라우저(localStorage)에만.
 * 4단계 🎣 낚시: gath-fish.js(같은 ?v=) · data/gather/fish.json 을 처음 열 때 받음. 물고기 줄은 id 1000000+품목 id 로 같은 목록에 섞임.
 *   시간 · 날씨 제한 물고기만 지금 · 곧 / 전체 목록 / 즐겨찾기에 나오고, 언제나 낚이는 물고기는 낚시 도감에만. 잡은 물고기는 목록에서 빠짐.
 * 📖 도감: 광부 · 원예가는 gath-log.js(같은 ?v=) · data/gather/log.json 을 도감 탭에서 처음 열 때 받음(줄 id 2000000+). 어부는 gath-fish.js 낚시 도감.
 * 5단계 💎 크리스탈 루트: gath-crystal.js(같은 ?v=) 를 탭을 처음 열 때 받아 .bd 안에 붙임 (지도 버튼 → 이 파일의 상세 창).
 * 🌑 암흑물질: gath-dmc.js(같은 ?v=) 를 탭을 처음 열 때 받아 .bd 안에 붙임 (데이터 data/gather/darkmatter.json · 자기 1초 시계).
 * 7단계 🚢 먼바다 낚시: gath-ocean.js(같은 ?v=) 를 탭을 처음 열 때 받아 .bd 안에 붙임 (자기 1초 시계 · 출항 알람은 gath-alarm.js 엔진).
 * 맨 위 전환 「채집 도우미 | 제작 도우미」: 제작 도우미는 craft-helper.js(같은 ?v=) 를 처음 고를 때 받음 (마지막에 본 쪽 = jamkeon.gath.page).
 *   제작 쪽만 보면 채집 자료는 받지 않음 · 다른 화면에서 JamOpenAt = { k:'gath', page:'craft', item } 으로 부르면 그 물건을 넣을지 물음.
 * 6단계 권한: 계정 모드(auth.js)면 JamAuth.fixTab('gath', 탭) 으로 숨긴 탭을 피함. 탭 · 버튼 숨김은 auth.js RULES 가 맡음.
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const FKEY = 'jamkeon.gath.f', VKEY = 'jamkeon.gath.fav';
  const EXP = ['신생', '창천', '홍련', '칠흑', '효월', '황금'];
  // 게임 안 이름: 「미지/전설/환상의 광맥」 (채집터 찾기 효과 설명과 같은 말)
  const KIND = { unspoiled: ['미지', '누구나 캘 수 있어요'], legendary: ['전설', '전승록을 읽어야 보여요'], ephemeral: ['환상', '정제용 소장품 · 4시간 동안'] };
  const KORD = ['unspoiled', 'legendary', 'ephemeral'];
  // 도감(채집 수첩)에만 나오는 종류 · 정렬 순서 (쉬운 것부터)
  Object.assign(KIND, { regular: ['일반', '언제든 캘 수 있어요'], hidden: ['숨은 품목', '채집터에서 숨은 품목이 나와야 보여요'] });
  const LKO = ['regular', 'hidden', 'unspoiled', 'ephemeral', 'legendary'];
  const JOB = { min: '광부', btn: '원예가', fsh: '어부' };
  // 🚢 먼바다 낚시 세부 탭 (먼바다 낚시를 고르면 오른쪽에 나옴 · 고른 탭은 이 브라우저에 기억 · gath-ocean.js 도 같은 칸을 읽음)
  const OSUB = [['boat', '🚢', '이번 배'], ['ach', '🏆', '업적 가이드'], ['tip', '💡', '꿀팁']], OSK = 'jamkeon.ocean.sub';
  const oCan = k => { const A = window.JamAuth; return !(k === 'ach' && A && A.can && A.can('gath.oach') === 'h'); };
  const oSub = () => { let v = 'boat'; try { v = localStorage.getItem(OSK) || 'boat'; } catch (e) {} return OSUB.some(x => x[0] === v) && oCan(v) ? v : 'boat'; };
  const osubHtml = () => { const c = oSub(); return `<span class="osub" role="group" aria-label="먼바다 낚시 세부 메뉴"${F.tab === 'ocean' ? '' : ' hidden'}>${OSUB.map(([k, e, t]) => `<button type="button" class="os${c === k ? ' sel' : ''}" data-osub="${k}" aria-pressed="${c === k}"><span class="te" aria-hidden="true">${e}</span>${t}</button>`).join('')}</span>`; };
  function setOSub(k) {
    if (!oCan(k)) return;
    try { localStorage.setItem(OSK, k); } catch (e) {}
    root.querySelectorAll('.seg [data-osub]').forEach(b => { const on = b.dataset.osub === k; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
    if (F.tab !== 'ocean') { setTab('ocean'); return; }
    if (GO && GO.setSub) GO.setSub(k);
  }
  const TABS = [['now', '시간제'], ['all', '전체 목록'], ['log', '도감'], ['fav', '즐겨찾기'], ['crystal', '크리스탈 루트'], ['dmc', '암흑물질'], ['ocean', '먼바다 낚시'], ['intu', '직감 낚시'], ['tmap', '보물지도'], ['wx', '날씨']];
  const FID = 1000000;
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const MAPURL = m => 'https://v2.xivapi.com/api/asset/map/' + m;
  const EM = 175000 / 60; // 에오르제아 1분 = 현실 ms
  const SOON = 2 * 3600e3; // 「곧」 = 현실 2시간 안

  const css = `
.jb.jgt-host.in,.jb.jgt-host.in>*{animation-fill-mode:backwards}
.jgt-host{background:radial-gradient(60% 50% at 0% 0%,#efe9ff,transparent 70%),radial-gradient(50% 50% at 100% 10%,#e6f3ff,transparent 70%),radial-gradient(60% 60% at 50% 100%,#eafaf1,transparent 70%),#f7f6fb!important}
.jgt{--ink:#221d3d;--sub:#6b6585;--line:#e7e3f3;--pri:#6d4fe0;--ok:#16a36a;--warn:#c27c00;--min:#a8641c;--btn:#23874a;--card:#ffffffd0;color:var(--ink);max-width:1480px;margin:0 auto;padding:78px clamp(16px,3vw,40px) 70px;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:14px;line-height:20px}
.jgt *{box-sizing:border-box}
.jgp-w{padding:70px 16px 0;text-align:center}.jgp-w+.jgt,.jgp-w~.jgt{padding-top:14px}
.jgp{position:relative;display:inline-flex;gap:3px;padding:4px;border-radius:999px;background:#ffffffb0;border:1px solid #fff;box-shadow:0 10px 30px -22px #2a2a6a;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif}
.jgp button{all:unset;box-sizing:border-box;position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;height:36px;line-height:36px;padding:.5px 20px 0;border-radius:999px;font-size:14px;font-weight:700;color:#4b4760;white-space:nowrap;cursor:pointer;transition:color .25s}.jgp button.on{color:#fff}.jgp button:focus-visible{outline:2px solid #6d4fe0;outline-offset:1px}
.jgp i{position:absolute;left:0;top:4px;height:36px;border-radius:999px;background:#221d3d;transition:transform .32s cubic-bezier(.3,.9,.3,1),width .32s cubic-bezier(.3,.9,.3,1)}
.jgt [hidden]{display:none!important}
.jgt button{font-family:inherit}
.jgt .card{background:var(--card);border:1px solid #fff;border-radius:22px;box-shadow:0 18px 44px -30px #2a2a6a88;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.jgt .top{display:flex;align-items:flex-end;gap:14px 20px;flex-wrap:wrap;margin-bottom:16px}
.jgt h1{margin:0;font:700 50px/1 'Gowun Batang',serif;letter-spacing:-.04em}
.jgt .lead{margin:8px 0 0;color:var(--sub);font-size:13.5px;line-height:22px}
.jgt .clk{margin-left:auto;padding:12px 18px;display:flex;align-items:center;gap:14px}
.jgt .et{font-size:30px;font-weight:750;letter-spacing:-.03em;line-height:1;font-variant-numeric:tabular-nums}
.jgt .clk small{display:block;font-size:11.5px;font-weight:600;color:var(--sub);line-height:17px}
.jgt .clk small b{color:var(--ink);font-weight:700;font-variant-numeric:tabular-nums}
.jgt .seg{position:relative;display:flex;width:max-content;max-width:100%;overflow-x:auto;scrollbar-width:none;gap:3px;padding:4px;border-radius:999px;background:#ffffff80;border:1px solid #fff;box-shadow:0 10px 30px -22px #2a2a6a;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);margin:0 0 12px}
.jgt .seg::-webkit-scrollbar{display:none}
.jgt .seg button{all:unset;position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;padding:1px 16px 0;line-height:1;border-radius:999px;font-size:13.5px;font-weight:650;color:#4b4760;cursor:pointer;white-space:nowrap;transition:color .25s}
.jgt .seg button.on{color:#fff}
.jgt .seg button:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jgt .seg .ind{position:absolute;left:0;top:0;height:34px;border-radius:999px;background:var(--ink);box-shadow:0 8px 18px -10px var(--ink);transition:transform .32s cubic-bezier(.3,.9,.3,1),width .32s cubic-bezier(.3,.9,.3,1),height .32s cubic-bezier(.3,.9,.3,1);pointer-events:none}
.jgt .cnt{display:inline-flex;align-items:center;justify-content:center;height:18px;min-width:18px;padding:.5px 6px 0;line-height:1;border-radius:999px;background:#efecff;color:#4b3bd6;font-size:11px;font-weight:800;font-variant-numeric:tabular-nums}
.jgt .seg .ts{color:#f2b400;margin:-1px 0 0 -2px}.jgt .seg .cnt{margin-top:-1px}.jgt .seg button.on .cnt{background:#ffffff33;color:#fff}
.jgt .flt{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;padding:12px 14px;margin-bottom:16px}
.jgt .fg{display:flex;align-items:center;gap:8px;min-width:0}
.jgt .fg>span{font-size:12px;font-weight:700;color:var(--sub);white-space:nowrap}
.jgt .chs{display:flex;gap:2px;padding:3px;border-radius:999px;background:#ece9f4;overflow-x:auto;scrollbar-width:none;min-width:0}
.jgt .chs::-webkit-scrollbar{display:none}
.jgt .ch{all:unset;display:inline-flex;align-items:center;justify-content:center;height:28px;padding:1px 11px 0;line-height:1;border-radius:999px;font-size:12.5px;font-weight:650;color:#4b4760;cursor:pointer;white-space:nowrap;transition:background .2s,color .2s}
.jgt .ch:hover{color:var(--ink)}
.jgt .ch.on{background:#fff;color:var(--ink);box-shadow:0 2px 8px -3px #2a2a6a55}
.jgt .ch:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jgt .q{flex:1;min-width:180px;display:flex;align-items:center;gap:8px;height:36px;padding:0 14px;border-radius:999px;background:#fff;border:1px solid var(--line)}
.jgt .q svg{flex:none;color:var(--sub)}
.jgt .q input{all:unset;flex:1;min-width:0;font-size:13.5px;font-weight:500;color:var(--ink)}
.jgt .q input::placeholder{color:#9a96aa}
.jgt .pl{display:inline-flex;align-items:center;justify-content:center;height:20px;padding:2px 8px 0;line-height:1;border-radius:999px;font-size:11.5px;font-weight:700;white-space:nowrap;flex:none;background:#ecebf2;color:var(--sub)}
.jgt .pl.min{background:#f7ead9;color:var(--min)}.jgt .pl.btn{background:#e3f5e9;color:var(--btn)}
.jgt .pl.unspoiled{background:#efeaff;color:#5b3fd0}.jgt .pl.legendary{background:#fff1d6;color:#a35f00}.jgt .pl.ephemeral{background:#e2f1fc;color:#1f6fb8}
.jgt .pl.r{background:#fde7ec;color:#c4123b}.jgt .pl.g{background:#e6f7ef;color:var(--ok)}
.jgt h2{display:flex;align-items:center;gap:8px;margin:22px 4px 10px;font-size:16px;line-height:22px;font-weight:750;letter-spacing:-.02em}
.jgt h2:first-child{margin-top:4px}
.jgt h2 .pl{font-size:11.5px}
/* 🃏 카드 줄 (지금 · 곧 / 즐겨찾기 / 도감 = .row · 전체 목록 = .ar 하루 띠) — 다음 시간을 크게 */
.jgt .lst{padding:4px 16px 8px;--acw:70px;background:#ffffffe6;-webkit-backdrop-filter:none;backdrop-filter:none}
/* 줄이 수천 개여도 화면 밖 줄은 그리지 않게 */
.jgt .gi{content-visibility:auto;contain-intrinsic-size:auto 108px}.jgt .gi.ar{contain-intrinsic-size:auto 72px}
@media(max-width:700px){.jgt .gi.ar{contain-intrinsic-size:auto 122px}}@media(max-width:560px){.jgt .gi{contain-intrinsic-size:auto 160px}.jgt .gi.ar{contain-intrinsic-size:auto 122px}}.jgt .lst.k3{--acw:108px}
.jgt .gi{display:grid;gap:16px;align-items:center;border-bottom:1px solid var(--line);cursor:pointer;border-radius:14px;transition:background .15s}
.jgt .row{grid-template-columns:18px minmax(0,1.5fr) minmax(0,1fr) 232px var(--acw);padding:17px 8px}
.jgt .row.fzr{grid-template-columns:18px minmax(0,1.25fr) minmax(0,1.05fr) minmax(0,1fr) 232px var(--acw);padding:13px 8px}
.jgt .fzb{min-width:0}.jgt .fzb .fz-line{flex-wrap:wrap;gap:6px;font-size:13px;color:#4b4760;line-height:22px}
.jgt .fzb .fz-tg,.jgt .fzb .fz-hs{height:22px;padding:1px 8px 0;font-size:12.5px}
@media(max-width:900px){.jgt .row.fzr{grid-template-columns:18px minmax(0,1.2fr) minmax(0,1fr) 200px var(--acw)}}
@media(max-width:560px){.jgt .row.fzr{grid-template-columns:18px minmax(0,1fr) minmax(0,auto) auto}.jgt .row.fzr>.iw{grid-column:2;grid-row:1}.jgt .row.fzr>.fzb{grid-column:3/-1;grid-row:1;justify-self:end;max-width:150px}.jgt .row.fzr>.fzb .fz-line{justify-content:flex-end}.jgt .row.fzr>.st{grid-column:2/4}.jgt .row.fzr>.acts{grid-column:4}}
.jgt .gi:last-child{border-bottom:0}
.jgt .gi:hover{background:#ffffffb0}
.jgt .gi:focus-visible{outline:2px solid var(--pri);outline-offset:-2px}
.jgt .gi.sel,.jgt .gi.sel:hover{background:#f1edffcc}
.jgt .gi.got .iw,.jgt .gi.got .loc,.jgt .gi.got .st,.jgt .gi.got .band{opacity:.45}
.jgt .gsl{display:flex;align-items:center;justify-content:center}
.jgt .iw{display:flex;align-items:center;gap:14px;min-width:0}
.jgt .ic{flex:none;width:40px;height:40px;border-radius:9px;background:#2a2740;box-shadow:0 2px 6px rgba(20,20,60,.25);object-fit:cover}
.jgt .gi .iw>.ic{width:54px;height:54px;border-radius:12px}
.jgt .ic.s{width:20px;height:20px;border-radius:5px;box-shadow:none}
.jgt .nm{min-width:0}
.jgt .t1{display:flex;align-items:center;gap:6px;min-width:0;font-weight:700;font-size:14.5px}
.jgt .gi .t1{font-size:16px;line-height:22px;gap:7px}
.jgt .t1 .pl{transform:translateY(-.5px)}
.jgt .t1 b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}
.jgt .t2{margin-top:4px;line-height:16px;font-size:12px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jgt .gi .t2{margin-top:5px;line-height:18px;font-size:12.5px}
.jgt .t3{display:flex;align-items:center;gap:4px 10px;margin-top:6px;line-height:22px;font-size:12.5px;color:#4b4760;min-width:0;overflow:hidden;white-space:nowrap}
.jgt .t3 span{display:inline-flex;align-items:center;gap:4px;min-width:0}
.jgt .t3 .ic.s{width:22px;height:22px}
.jgt .stars{color:#d99a00;letter-spacing:-1px}
.jgt .loc{min-width:0}.jgt .loc b{display:block;line-height:20px;font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.jgt .gi .st{min-width:0}
.jgt .gi .sl{display:block;line-height:26px;font-size:21px;font-weight:800;letter-spacing:-.025em;overflow:hidden;text-overflow:ellipsis}
.jgt .gi .sl.far{color:var(--warn)}.jgt .gi .sl.al{color:#8a879f;font-size:17px;font-weight:700}.jgt .gi .sl.al::before{display:none}
.jgt .gi .sl::before{width:9px;height:9px;margin-right:8px;vertical-align:3px}.jgt .gi .sl.soon::before,.jgt .gi .sl.far::before{background:none;box-shadow:inset 0 0 0 2px currentColor}
.jgt .ss{display:block;margin-top:2px;line-height:16px;font-size:12px;font-weight:600;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.jgt .ss:empty{display:none}
.jgt .gi .bar{height:8px;margin-top:9px}
.jgt .ckb.on{background:#1fae6e;border-color:#1fae6e;color:#fff}.jgt .ckb svg{width:15px;height:15px}
.jgt .lh{display:flex;align-items:center;flex-wrap:wrap;gap:8px 14px;padding:12px 8px 10px;border-bottom:1px solid var(--line)}
.jgt .lha{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:8px;height:30px;padding:0 10px 0 0;line-height:1;font-size:12.5px;font-weight:700;color:#5d5a78;cursor:pointer;white-space:nowrap}
.jgt .lha span{padding-top:1px}.jgt .lha:hover{color:var(--ink)}.jgt .lha:focus-visible{outline:2px solid var(--pri);outline-offset:2px;border-radius:6px}
.jgt .lso{display:flex;align-items:center;gap:8px;margin-left:auto;min-width:0}
.jgt .lso>span{font-size:12px;font-weight:700;color:var(--sub);white-space:nowrap}
.jgt .lso .ch{gap:3px}.jgt .lso .ch svg{flex:none;display:block}
.jgt .sl{line-height:18px;font-size:12.5px;font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}
.jgt .sl.on{color:var(--ok)}.jgt .sl.soon{color:var(--warn)}
.jgt .sl::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;margin:0 6px 0 0;vertical-align:1px;background:currentColor}.jgt .sl.soon::before{background:none;box-shadow:inset 0 0 0 1.6px currentColor}
.jgt .bar{height:7px;border-radius:99px;background:rgba(34,29,61,.08);overflow:hidden;margin-top:7px}
.jgt .bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#3fc28a,#16a36a);transition:width .9s linear}
.jgt .bar.w i{background:linear-gradient(90deg,#ffd27a,#e39a12)}
.jgt .star{all:unset;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;border:1px solid var(--line);background:#ffffffd9;cursor:pointer;color:#b7b2c8;transition:transform .15s,box-shadow .15s,background .15s}
.jgt .star svg{display:block}
.jgt .star:hover{transform:translateY(-1px) scale(1.06);box-shadow:0 4px 12px rgba(60,40,140,.16)}
.jgt .star.on{background:#fff6d8;border-color:#f0cf6b;color:#e0a100}
.jgt .star:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.jgt .acts{display:flex;align-items:center;justify-content:flex-end;gap:6px}
.jgt .bell.on{background:#efeaff;border-color:#cfc3ff;color:var(--pri)}.jgt .bell.pz{background:#f3f1f9;border-color:#d9d4ea;color:#8f88b0}
.jgt .seg .tb{color:#8b6cf0;margin:-1px 0 0 -2px}.jgt .seg .osub{display:inline-flex;align-items:center;gap:3px;margin-left:5px;padding-left:7px;border-left:2px solid #e3e1f5}.jgt .seg .osub[hidden]{display:none}
.jgt .seg .osub.in{animation:jgOs .42s cubic-bezier(.3,.9,.3,1)}@keyframes jgOs{from{opacity:0;transform:translateX(-14px)}to{opacity:1;transform:none}}
.jgt .seg .osub button.os{height:30px;padding:0 13px;font-size:13px;color:#4a55b8;background:#eef0ff;box-sizing:border-box}
.jgt .seg .osub button.os.sel{background:#28307a;color:#fff}.jgt .seg .osub button.os:hover:not(.sel){background:#e2e5ff}
.jgt .seg .te{font-size:14px;line-height:1;margin:-1px -2px 0 -1px}.jgt .seg button.on .tb{color:#c9b8ff}
.jgt .dact{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}.jgt .dact .fav2{margin-top:0}
.jgt .fav2.ga{padding:0 16.5px 0 15.5px}.jgt .fav2.ga.on{background:#efeaff;border-color:#cfc3ff;color:#4b3bd6}
.jgt .gslot:not(:empty){margin-top:12px}
.jgt .more{all:unset;display:flex;align-items:center;justify-content:center;height:37px;margin:8px auto 4px;padding:0 18px .5px;line-height:1;border-radius:999px;background:#fff;border:1px solid var(--line);font-size:13px;font-weight:650;cursor:pointer;width:max-content}
.jgt .emp{padding:40px 20px;text-align:center;color:var(--sub);font-size:13.5px;line-height:22px}
.jgt .emp b{display:block;color:var(--ink);font-size:15px;line-height:22px;margin-bottom:2px}
/* 전체 목록 · 하루 시간표 */
.jgt .zh{display:flex;align-items:center;gap:8px;margin:18px -6px 4px;scroll-margin-top:110px;padding:8px 12px;border-radius:12px;background:linear-gradient(90deg,#efeaff,#f6f3ffb0 60%,transparent);box-shadow:inset 3px 0 0 #8b6cf0;line-height:20px}
.jgt .ax+.zh{margin-top:6px}
.jgt .zh svg{flex:none;color:var(--pri)}
.jgt .zh b{font-size:15px;font-weight:800;letter-spacing:-.02em;color:var(--ink)}
.jgt .zh small{font-size:12px;font-weight:600;color:var(--sub)}
.jgt .zh small::before{content:"·";margin:0 6px 0 0;color:#b7b2c8}
.jgt .ar,.jgt .ax{display:grid;grid-template-columns:18px minmax(0,1.3fr) minmax(200px,1.4fr) 178px var(--acw);gap:16px;align-items:center}
.jgt .ar{padding:13px 8px}
.jgt .gi.ar .iw>.ic{width:44px;height:44px;border-radius:10px}
.jgt .ar .sl{font-size:18px;line-height:24px}
.jgt .ar .band{height:18px}
.jgt .ax{position:sticky;top:58px;z-index:2;margin:0 -8px;padding:10px 16px 6px;background:#fbfaffee;border-radius:12px;font-size:11px;color:var(--sub);font-variant-numeric:tabular-nums}
.jgt .hrs{position:relative;height:12px}.jgt .hrs span{position:absolute;top:0;transform:translateX(-50%)}.jgt .hrs span:first-child{transform:none}.jgt .hrs span:last-child{transform:translateX(-100%)}
.jgt .band{position:relative;height:16px;border-radius:6px;background:rgba(34,29,61,.07);background-image:linear-gradient(90deg,rgba(34,29,61,.08) 1px,transparent 1px);background-size:calc(100% / 4) 100%}
.jgt .band.al i{opacity:.45}
.jgt .tmb{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:2px 0 12px}
.jgt .tmx{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;height:32px;padding:0 14px;border-radius:16px;font-size:13px;line-height:1;font-weight:650;color:var(--sub);cursor:pointer;background:#ffffffa8;border:1px solid var(--line);transition:background .15s,transform .15s}
.jgt .tmx:hover{background:#fff;transform:translateY(-1px)}.jgt .tmx:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.jgt .zh.tz{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:8px;width:100%;cursor:pointer;padding:12px 10px;border-radius:12px;transition:background .15s}
.jgt .zh.tz:hover{background:#6d4fe00d}.jgt .zh.tz:focus-visible{outline:2px solid var(--pri);outline-offset:-2px}
.jgt .zh.tz>svg:first-child{flex:none;color:var(--sub);transform:rotate(90deg);transition:transform .2s}
.jgt .zh.tz.cl>svg:first-child{transform:none}
.jgt .zh.tz .tzc{margin-left:auto;display:flex;gap:4px}
.jgt .zh.tz .tzc i{font-style:normal;display:inline-flex;align-items:center;height:22px;padding:0 9px;border-radius:11px;font-size:12px;line-height:1;font-weight:700;color:#7a6a2a;background:#fbf3dc;text-box:trim-both cap alphabetic}
.jgt .zh.tz .tzc i.g{color:#2f7a4c;background:#e7f5ec}
.jgt .band i{position:absolute;top:0;bottom:0;border-radius:5px;background:var(--btn)}.jgt .band.min i{background:#d08a3a}
.jgt .band .nw{position:absolute;top:-4px;bottom:-4px;left:var(--now,0);width:2px;margin-left:-1px;border-radius:2px;background:#e5484d}
.jgt .cr{margin:36px 0 0;text-align:center;font-size:10.5px;line-height:17px;color:#9a96aa}
.jgt .bd.in{animation:jgtIn .28s cubic-bezier(.2,.8,.2,1) both}@keyframes jgtIn{from{opacity:0;transform:translateY(8px)}}
.jgt .toast{position:fixed;left:50%;bottom:26px;z-index:120;transform:translate(-50%,20px);opacity:0;pointer-events:none;padding:11px 18px 10px;border-radius:999px;background:linear-gradient(180deg,#fffffff0,#eaf3ffe0);border:1px solid #fff;box-shadow:0 10px 26px rgba(30,60,140,.2);font-size:13px;font-weight:650;line-height:1.2;color:var(--ink);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);transition:.3s}
.jgt .toast.on{opacity:1;transform:translate(-50%,0)}
/* 도감 · 고르기 · 작업 막대 */
.jgt .pl.regular{background:#eef0f5;color:#4d5568}.jgt .pl.hidden{background:#fde9f1;color:#b3306a}.jgt .nob{display:block;width:32px;flex:none}
.jgt .zh .gpn{margin-left:auto;font-size:12px;font-weight:700;color:var(--sub);font-variant-numeric:tabular-nums}.jgt .zh .gpn::before{content:none}.jgt .zh .gpn.all{color:#1f9a63}
.jgt .zh.lvh b{font-size:14px}.jgt .lgo{display:flex;flex-wrap:wrap;gap:4px 10px}.jgt .lgo span{white-space:nowrap}
.jgt .fav2.ld.on{background:#1fae6e;border-color:#1fae6e;color:#fff}.jgt .star.bell svg{margin-top:-1px}
.jgt .lst .zh{margin:16px -6px 4px}.jgt .lh+.zh,.jgt .ax+.zh,.jgt .lh+.sph{margin-top:10px}
.jgt .sph{display:flex;align-items:baseline;gap:6px;padding:14px 6px 4px;font-size:13.5px;line-height:18px}.jgt .sph b{font-weight:800}
.jgt .tsub{font-size:12px;color:var(--sub);font-weight:500}
.jgt .tsel{all:unset;box-sizing:border-box;display:inline-grid;place-items:center;flex:none;width:18px;height:18px;border-radius:5px;border:1.5px solid #c9c3e6;background:#fff;color:transparent;cursor:pointer;vertical-align:middle;transition:background .12s,border-color .12s}
.jgt .tsel svg{display:block;width:11px;height:11px}.jgt .tsel:hover,.jgt .lha:hover .tsel{border-color:var(--pri)}.jgt .tsel.on{background:var(--pri);border-color:var(--pri);color:#fff}
.jgt .tsel.mx{background:var(--pri);border-color:var(--pri);color:transparent;background-image:linear-gradient(#fff,#fff);background-size:8px 2px;background-repeat:no-repeat;background-position:center}
.jgt .tsel:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.jgt .sbar{position:fixed;left:50%;bottom:22px;z-index:100;transform:translateX(-50%);display:flex;align-items:center;flex-wrap:wrap;justify-content:center;gap:6px 8px;max-width:calc(100vw - 32px);padding:8px 8px 8px 18px;border-radius:999px;background:#ffffffe6;box-shadow:0 18px 40px -16px #2a2a6a88;animation:jgtIn .25s cubic-bezier(.2,.8,.2,1) both}
.jgt .sbar:not([hidden])+.toast{bottom:84px}
.jgt .sbn{font-size:13.5px;font-weight:800;margin-right:4px;white-space:nowrap;padding-top:1px}
.jgt .sbb{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;padding:1px 14px 0 12px;line-height:1;border-radius:999px;background:var(--ink);color:#fff;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap;transition:transform .15s,box-shadow .15s}
.jgt .sbb svg{flex:none;display:block;margin-top:-1px}.jgt .sbb:hover{transform:translateY(-1px);box-shadow:0 6px 14px -8px var(--ink)}.jgt .sbb:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.jgt .sbb.x2{background:#fff;color:var(--ink);border:1px solid var(--line);padding:1px 14px 0}
@media(max-width:560px){.jgt .sbar{bottom:14px;border-radius:22px;padding:8px 10px;width:calc(100vw - 32px)}.jgt .sbn{width:100%;text-align:center;margin:0}.jgt .sbb{height:32px;padding:1px 11px 0 10px;font-size:12.5px}.jgt .sbb.x2{padding:1px 11px 0}}
/* 📍 지역 바로 가기 */
.jgt .nvw{display:grid;grid-template-columns:212px minmax(0,1fr);gap:16px;align-items:start}
.jgt .nvmain{min-width:0}
.jgt .nav{position:sticky;top:70px;max-height:calc(100vh - 90px);overflow:auto;scrollbar-width:thin;padding:12px 10px 10px;margin-top:4px}
.jgt .nvh{display:flex;align-items:center;justify-content:space-between;padding:0 6px 10px}
.jgt .nvh b{display:inline-flex;align-items:center;gap:6px;font-size:14px;line-height:20px;font-weight:800;letter-spacing:-.01em}.jgt .nvh b svg{color:var(--pri)}
.jgt .nvh .x{position:static;display:none}
.jgt .nav .chs{display:flex;width:100%;margin:0 0 8px}.jgt .nav .chs .ch{flex:1 1 0;min-width:0;padding:0 4px 1px;font-size:12px}
.jgt .nvall{all:unset;box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:100%;height:30px;margin:0 0 8px;padding:1px 0 0;line-height:1;border-radius:999px;background:var(--ink);color:#fff;font-size:12.5px;font-weight:700;cursor:pointer;box-shadow:0 8px 18px -12px var(--ink)}
.jgt .nvall:hover{transform:translateY(-1px)}
.jgt .nvx{margin:12px 8px 4px;font-size:11px;line-height:14px;font-weight:800;color:#9a96aa;letter-spacing:.04em}
.jgt .nvt,.jgt .nvz{list-style:none;margin:0;padding:0}
.jgt .nvrr{display:flex;align-items:center;gap:2px}
.jgt .nvch{all:unset;box-sizing:border-box;flex:none;display:grid;place-items:center;width:24px;height:30px;border-radius:8px;color:var(--sub);cursor:pointer}
.jgt .nvch svg{display:block;transition:transform .2s}.jgt .nvr.open>.nvrr .nvch svg{transform:rotate(90deg)}
.jgt .nvrn,.jgt .nvzn{all:unset;box-sizing:border-box;flex:1;min-width:0;width:100%;display:flex;align-items:center;gap:6px;height:30px;padding:1px 6px 0 8px;line-height:1;border-radius:10px;font-size:13px;font-weight:750;color:var(--ink);cursor:pointer;transition:background .15s,color .15s}
.jgt .nvrn>span,.jgt .nvzn>span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:1px 0}
.jgt .nav .cnt{flex:none;margin-top:-1px}
.jgt .nvemp{margin:10px 4px;font-size:12.5px;color:#8a87a0;line-height:18px}
.jgt .nvz{display:none;margin:0 0 4px 12px;padding-left:12px;border-left:1.5px solid var(--line)}
.jgt .nvr.open .nvz{display:block}
.jgt .nvzn{height:28px;font-size:12.5px;font-weight:600;color:#4b4760}
.jgt .nvrn:hover,.jgt .nvzn:hover,.jgt .nvch:hover{background:#ffffffc0;color:var(--ink)}
.jgt .nvrn.on{color:#4b3bd6}
.jgt .nvzn.on{background:#efeaff;color:#4b3bd6;font-weight:750}
.jgt .nvrn.sel,.jgt .nvzn.sel{background:var(--ink);color:#fff}.jgt .nav .sel .cnt{background:#ffffff33;color:#fff}
.jgt .nvch:focus-visible,.jgt .nvrn:focus-visible,.jgt .nvzn:focus-visible,.jgt .nvall:focus-visible,.jgt .nvb:focus-visible,.jgt .nvfx:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jgt .nvbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 12px}
.jgt .nvbar:not(:has(.nvf)){display:none}
.jgt .nvb{all:unset;box-sizing:border-box;display:none;align-items:center;justify-content:center;gap:6px;height:34px;padding:1px 12px 0 14px;line-height:1;border-radius:999px;background:#fff;border:1px solid var(--line);font-size:13px;font-weight:700;color:var(--ink);cursor:pointer;box-shadow:0 6px 16px -12px #2a2a6a}
.jgt .nvb svg{flex:none;display:block;margin-top:-1px}.jgt .nvb svg:first-child{color:var(--pri)}.jgt .nvb:hover{box-shadow:0 4px 12px rgba(60,40,140,.16)}
.jgt .nvf{display:inline-flex;align-items:center;gap:8px;min-width:0;max-width:100%;height:34px;padding:0 5px 0 14px;border-radius:999px;background:#efeaff;color:#4b3bd6;font-size:13px;font-weight:650}
.jgt .nvf>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-top:1px;line-height:1}.jgt .nvf b{font-weight:800}
.jgt .nvfx{all:unset;box-sizing:border-box;flex:none;display:inline-flex;align-items:center;justify-content:center;gap:4px;height:26px;padding:0 10px 1px 9px;line-height:1;border-radius:999px;background:#fff;color:var(--ink);font-size:12px;font-weight:700;cursor:pointer}
.jgt .nvfx svg{display:block;margin-top:-1px}.jgt .nvfx:hover{box-shadow:0 4px 12px rgba(60,40,140,.16)}
.jgt .nvbk{display:none}
@media(max-width:900px){
 .jgt .nvw{grid-template-columns:minmax(0,1fr)}
 .jgt .nvbar,.jgt .nvbar:not(:has(.nvf)){display:flex}.jgt .nvb{display:inline-flex}
 .jgt .nav{position:fixed;left:0;right:0;top:auto;bottom:0;z-index:114;margin:0;max-height:min(78vh,640px);border-radius:24px 24px 0 0;padding:14px 16px calc(18px + env(safe-area-inset-bottom));background:#fffffff7;transform:translateY(105%);visibility:hidden;transition:transform .3s cubic-bezier(.2,.9,.3,1),visibility 0s linear .3s}
 .jgt .nav.open{transform:none;visibility:visible;transition:transform .3s cubic-bezier(.2,.9,.3,1)}
 .jgt .nvh .x{display:grid}
 .jgt .nvbk.open{display:block;position:fixed;inset:0;z-index:113;background:rgba(30,26,60,.28);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
 .jgt .nvrn,.jgt .nvch{height:38px}.jgt .nvzn{height:36px}}
.jgt .prc{all:unset;box-sizing:border-box;display:inline-flex;align-items:baseline;flex-wrap:wrap;gap:2px 8px;cursor:pointer;border-radius:8px}
.jgt .prc b{font-size:14px;font-weight:800;color:#a35f00;font-variant-numeric:tabular-nums}.jgt .prc small{font-size:12px;font-weight:500;color:var(--sub)}
button.prc:hover b{text-decoration:underline;text-underline-offset:3px}.jgt .prc:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
/* 미끼 상인 위치 지도 창 (물고기 상세 위) */
.jgt .vdlg{z-index:112;background:rgba(30,26,60,.22)}
.jgt .dbox.vbox{position:relative;display:block;width:min(460px,100%);margin:20px auto 0;padding:16px;background:#fffffff2}
.jgt .vh{display:flex;align-items:flex-start;gap:10px;padding-right:40px;margin-bottom:12px}
.jgt .vh>svg{flex:none;margin-top:3px;color:#d9822b}
.jgt .vh b{display:block;font-size:16.5px;line-height:24px;font-weight:750;letter-spacing:-.02em}
.jgt .vh small{display:block;font-size:12.5px;line-height:19px;font-weight:600;color:var(--sub);font-variant-numeric:tabular-nums}
.jgt .vh small+small{font-weight:500}
/* 상세 */
.jgt .dlg{position:fixed;inset:0;z-index:110;display:block;padding:0 16px 20px;background:rgba(30,26,60,.28);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);overflow:auto}
.jgt .dlg[hidden]{display:none}
.jgt .dlg.in .dbox{animation:jgtPop .32s cubic-bezier(.2,1.2,.4,1) both}@keyframes jgtPop{from{opacity:0;transform:translateY(14px) scale(.97)}}
.jgt .dbox{position:relative;width:min(1040px,100%);padding:20px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;background:#fffffff0;margin:20px auto 0}
.jgt .x{all:unset;position:absolute;right:12px;top:12px;z-index:3;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:#ffffffe6;border:1px solid var(--line);cursor:pointer;color:var(--ink);box-shadow:0 4px 12px -6px #2a2a6a88}
.jgt .x:hover{background:#fff;transform:scale(1.06)}.jgt .x:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.jgt .map{position:relative;aspect-ratio:1;border-radius:16px;overflow:hidden;background:#d9d2bd linear-gradient(110deg,#d9d2bd 30%,#e9e3d0 50%,#d9d2bd 70%) 0 0/250% 100%}
.jgt .map.ld{animation:jgtSh 1.4s linear infinite}@keyframes jgtSh{to{background-position:-150% 0}}
.jgt .mi{position:absolute;inset:0}
.jgt .map img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .35s}
.jgt .map img.ok{opacity:1}
.jgt .map svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.jgt .map text{font-weight:800;font-size:2.9px;paint-order:stroke;stroke:#fff;stroke-width:.9px;stroke-linejoin:round;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif}
.jgt .map .pu{transform-box:fill-box;transform-origin:center;animation:jgtPu 1.8s ease-out infinite}@keyframes jgtPu{from{transform:scale(.6);opacity:.9}to{transform:scale(2.2);opacity:0}}
.jgt .mmsg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:13px;font-weight:650;color:#6b5a32}
.jgt .mlb{position:absolute;left:10px;bottom:10px;display:inline-flex;align-items:center;height:28px;padding:0 12px .5px;line-height:1;border-radius:999px;background:#ffffffde;font-size:12px;font-weight:700;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.jgt .dh{display:flex;align-items:center;gap:14px;padding-right:40px}
.jgt .dh .ic{width:56px;height:56px;border-radius:12px}
.jgt .dh .t1{font-size:19px;line-height:26px;flex-wrap:wrap;row-gap:6px}
.jgt .dh .t1 b{white-space:normal}
.jgt .kv{display:grid;grid-template-columns:92px minmax(0,1fr);gap:9px 12px;margin:16px 0 0;font-size:13px;line-height:20px}
.jgt .kv dt{color:var(--sub);font-weight:600}.jgt .kv dd{margin:0;font-weight:600;min-width:0}
.jgt .cp{all:unset;display:inline-flex;align-items:center;gap:6px;height:29px;padding:0 12px .5px;line-height:1;border-radius:999px;background:#efeaff;color:#4b3bd6;font-size:12.5px;font-weight:700;cursor:pointer;max-width:100%}
.jgt .cp:hover{background:#e4dcff}.jgt .cp:focus-visible{outline:2px solid var(--pri)}
.jgt .nx{display:flex;flex-wrap:wrap;gap:6px}
.jgt .nx .pl{height:24px;padding:0 10px .5px;font-size:12px;font-variant-numeric:tabular-nums}
.jgt .its{list-style:none;margin:16px 0 0;padding:0;display:grid;gap:6px}
.jgt .its li{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;background:#f6f4fb}
.jgt .its .ic{width:32px;height:32px;border-radius:8px}
.jgt .its .nmx{flex:1;min-width:0;font-weight:650;font-size:13px}
.jgt .its .fl{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}
.jgt .its .rd{display:flex;align-items:center;gap:5px;margin-top:5px;font-size:12px;color:var(--sub);font-weight:600}
.jgt .fav2{all:unset;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:36px;padding:0 16px;line-height:1;border-radius:999px;border:1px solid var(--line);background:#fff;font-size:13px;font-weight:700;cursor:pointer;margin-top:16px}
.jgt .fav2.on{background:#fff6d8;border-color:#f0cf6b}
.jgt .fav2:focus-visible{outline:2px solid var(--pri)}
@media(max-width:1100px){.jgt h1{font-size:42px}}
@media(max-width:900px){.jgt .row{grid-template-columns:18px minmax(0,1fr) 200px var(--acw)}.jgt .row .loc{display:none}.jgt .zl{display:block}.jgt .dbox{grid-template-columns:minmax(0,1fr)}}
@media(min-width:901px){.jgt .zl{display:none}}
@media(max-width:700px){.jgt .ar,.jgt .ax{grid-template-columns:18px minmax(0,1fr) 120px;column-gap:10px;row-gap:10px}.jgt .ar>.gsl{grid-column:1;grid-row:1/3}.jgt .ar>.iw{grid-column:2;grid-row:1}.jgt .ar>.st{grid-column:3;grid-row:1;text-align:right}.jgt .ar>.band{grid-column:2;grid-row:2}.jgt .ar>.acts{grid-column:3;grid-row:2}
 .jgt .ar .sl{font-size:16px;line-height:22px}.jgt .ar .t1{align-items:flex-start;flex-wrap:wrap;row-gap:4px}.jgt .ar .t1 b{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:keep-all}.jgt .ar .sl::before{width:8px;height:8px;margin-right:6px}.jgt .ax>:not(.hrs){display:none}.jgt .ax>.hrs{grid-column:2}}
@media(max-width:560px){.jgt{padding:70px 16px 60px}.jgt h1{font-size:34px}.jgt .clk{margin-left:0;width:100%}.jgt .lst{padding:2px 10px 6px}.jgt .gi{column-gap:10px}.jgt .row{grid-template-columns:18px minmax(0,1fr) var(--acw);row-gap:12px;padding:15px 6px}.jgt .ar{padding:13px 6px}.jgt .ax{padding:10px 14px 6px}
 .jgt .row{grid-template-columns:18px minmax(0,1fr) auto}.jgt .row>.gsl{grid-column:1;grid-row:1/3}.jgt .row>.iw{grid-column:2/-1;grid-row:1}.jgt .row>.st{grid-column:2;grid-row:2;display:grid;grid-template-columns:auto minmax(0,1fr);align-items:baseline;column-gap:8px}.jgt .row>.acts{grid-column:3;grid-row:2}
 .jgt .row .st .bar{grid-column:1/-1;margin-top:7px}.jgt .row .ss{margin:0}.jgt .row .sl{font-size:20px}.jgt .gi .t3{flex-wrap:wrap;white-space:normal}.jgt .gi .t3 .fz-line{flex-wrap:wrap}
 .jgt .gi .iw{gap:12px}.jgt .gi .iw>.ic{width:48px;height:48px;border-radius:11px}.jgt .gi.ar .iw>.ic{width:40px;height:40px}.jgt .gi .t1{font-size:15.5px}.jgt .lso{margin-left:0;width:100%}.jgt .lso .chs{flex:1}.jgt .lso .ch{flex:1 1 auto}
 .jgt .flt{padding:10px;gap:8px}.jgt .fg{width:100%}.jgt .fg>span{width:38px;flex:none;font-size:11.5px}.jgt .ch{padding:1px 8px 0}.jgt .t3{flex-wrap:wrap}.jgt .q{min-width:0;width:100%;flex:none}.jgt .dbox{padding:14px}.jgt .kv{grid-template-columns:64px minmax(0,1fr)}.jgt .seg button{padding:1px 13px 0;font-size:13px}}
.jgt.jgt button{box-sizing:border-box}
/* 탭 6개가 한 줄에 안 들어가면 3개씩 두 줄 (가운데 · 같은 너비) */
@media(max-width:700px){.jgt .seg{flex-wrap:wrap;justify-content:center;width:100%;border-radius:22px}.jgt .seg button{flex:1 1 30%;min-width:0;padding:1px 6px 0}}
@media(prefers-reduced-motion:reduce){.jgp i{transition:none}.jgt *,.jgt-host{animation:none!important;transition:none!important}}
@media(prefers-color-scheme:dark){
.jgp{background:#1f1d28d0;border-color:#2e2b3a}.jgp button{color:#c9c5d8}.jgp button.on{color:#16151a}.jgp i{background:#eceaf3}
.jgt .tmx{background:#1f1d28c0;border-color:#34313f;color:#c9c5d8}.jgt .tmx:hover{background:#2a2734}.jgt .zh.tz:hover{background:#ffffff0a}.jgt .zh.tz .tzc i{background:#5a4a1a55;color:#f0d68a}.jgt .zh.tz .tzc i.g{background:#2f7a4c44;color:#8fd6a9}
.jgt-host{background:radial-gradient(60% 50% at 0% 0%,#2a2347,transparent 70%),radial-gradient(50% 50% at 100% 10%,#1d2d3f,transparent 70%),#15141b!important}
.jgt{--ink:#eceaf3;--sub:#a09cb0;--line:#34313f;--card:#1f1d28d8}
.jgt .card{border-color:#2e2b3a}.jgt .seg{background:#1f1d2880;border-color:#2e2b3a}.jgt .seg button{color:#c9c5d8}.jgt .seg button.on{color:#16151a}
.jgt .chs{background:#2a2734}.jgt .ch{color:#c9c5d8}.jgt .ch.on{background:#3a3650;color:#fff}
.jgt .pl.regular{background:#2e3240;color:#c3c9d8}.jgt .pl.hidden{background:#46213a;color:#ff9cc5}.jgt .tm.al{color:#a09cb0}
.jgt .q,.jgt .star,.jgt .more,.jgt .fav2,.jgt .x{background:#15141b;border-color:#34313f;color:var(--ink)}.jgt .bell.on,.jgt .fav2.ga.on{background:#2e2950;border-color:#4a4378;color:#cfc6ff}
.jgt .gi:hover{background:#ffffff0d}.jgt .t3{color:#c9c5d8}.jgt .dbox{background:#1f1d28f2}.jgt .its li{background:#262330}
.jgt .toast{background:#2a2734f0;border-color:#3a3650}.jgt .sbar{background:#1f1d28e6}.jgt .tsel{background:#15141b;border-color:#4a4660}.jgt .gi.sel,.jgt .gi.sel:hover{background:#2e295080}.jgt .sbb{background:#eceaf3;color:#16151a}.jgt .sbb.x2{background:#15141b;color:var(--ink);border-color:#34313f}.jgt .ax{background:#1f1d28ee}.jgt .lst{background:#1f1d28ee}.jgt .gi.sel,.jgt .gi.sel:hover{background:#2e295080}.jgt .lha{color:#c9c5d8}.jgt .ckb.on{background:#1fae6e;border-color:#1fae6e;color:#fff}.jgt .nvb,.jgt .nvfx{background:#15141b;border-color:#34313f;color:var(--ink)}.jgt .nvf,.jgt .nvzn.on{background:#2e2950;color:#cfc6ff}.jgt .nvzn{color:#c9c5d8}.jgt .nvrn.on{color:#cfc6ff}.jgt .nvrn:hover,.jgt .nvzn:hover,.jgt .nvch:hover{background:#ffffff12}.jgt .nvrn.sel,.jgt .nvzn.sel,.jgt .nvall{background:#eceaf3;color:#16151a}.jgt .dbox.vbox{background:#1f1d28f2}.jgt .mlb{background:#1f1d28de;border-color:#3a3650;color:var(--ink)}
.jgt .pl{background:#2e2b3a}.jgt .cp,.jgt .cnt{background:#2e2950;color:#cfc6ff}
.jgt .zh{background:linear-gradient(90deg,#2e2950,#2a274090 60%,transparent)}.jgt .zh svg{color:#b9adff}}
/* 알약 글씨 가운데: 줄 높이 = 상자 높이 + 위 0.5px (Pretendard 는 1.5px 이면 1~2px 내려감 · 배율 80·90·100·125% 로 잼) */
.jgt .ch.ch,.jgt .nav .chs .ch.ch{line-height:28px;padding-top:.5px;padding-bottom:0}.jgt .pl.pl{line-height:20px;padding-top:.5px;padding-bottom:0}.jgt .nx .pl.pl{line-height:24px}
`;
  let stEl = null;
  function addCss() { if (stEl) return; stEl = document.createElement('style'); stEl.textContent = css; document.head.appendChild(stEl); }

  /* ---------- 저장 ---------- */
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const F = Object.assign({ tm: 'time', tcz: [], tab: 'now', job: 'all', exp: [], kind: 'all', q: '', lx: [0], ll: false, lb: false, lc: false, lq: '', nz: '', lnz: '', tnz: '', nvm: 'go', sk: 'next', sd: 1, lj: 'min', lv: 'spot', lbk: 'r', lpg: 1, lgm: 'exp', gx: [0], gc: false, gq: '', gnz: '', gsk: 'lv', gsd: 1 }, rd(FKEY, {}));
  if (!TABS.some(t => t[0] === F.tab)) F.tab = 'now';
  // 확장팩은 여러 개 고르기 (빈 배열 = 전체) · 시간제 · 전체 목록(exp) · 도감(gx) · 낚시 도감(lx)
  // 칩 하나 누름: 「전체」(-1) = 비우기 · 나머지는 켜고 끄기 · 다 켜지면 「전체」로
  const togX = (a, v) => { if (v < 0) return []; const r = a.includes(v) ? a.filter(x => x !== v) : a.concat(v).sort((x, y) => x - y); return r.length === EXP.length ? [] : r; };
  // 확장팩 고르기는 방문마다 처음 값으로: 도감 · 낚시 도감 = 신생, 시간제 · 전체 목록 거르기 = 전체 (예전 방문에서 고른 황금 등이 남지 않게)
  // 이번 방문 동안은 고른 것을 기억 · 확장팩에 딸린 지역 거르기(gnz · lnz)도 같이 비움
  F.exp = []; F.gx = [0]; F.lx = [0]; F.gnz = ''; F.lnz = '';
  // 지역 바로 가기: nz(전체 목록) · lnz(낚시 도감) = '' 전체 | 'z:지역 id' | 'r:큰 지역 이름' · nvm = 'go'(바로 가기) | 'only'(이 지역만 보기)
  // 도감: lj 직업(min 광부 · btn 원예가 · fsh 어부) · lgm 묶기(exp 확장팩별 · zone 지역별) · gx 확장팩(여러 개 · 빈 배열 = 전체) · gc 완료한 것도 보기 · gq 검색 · gnz 지역 · gsk/gsd 정렬
  if (!['min', 'btn', 'fsh'].includes(F.lj)) F.lj = 'min';
  if (F.lgm !== 'zone') F.lgm = 'exp';
  F.gc = !!F.gc; F.go = !!F.go; F.ac = !!F.ac; F.lo = !!F.lo; if (typeof F.gq !== 'string') F.gq = '';
  if (!['got', 'kind', 'lv', 'name', 'loc', 'next'].includes(F.gsk)) F.gsk = 'lv';
  F.gsd = F.gsd < 0 ? -1 : 1;
  ['nz', 'lnz', 'gnz'].forEach(k => { if (typeof F[k] !== 'string' || !/^(z:\d+|r:.+)?$/.test(F[k])) F[k] = ''; });
  if (F.nvm !== 'only') F.nvm = 'go';
  // 시간제 탭 묶기: tm = 'time'(시간순 · 지금/곧) | 'zone'(지역별 · 접고 펴기) · tcz = 접은 지역 id
  if (F.tm !== 'zone') F.tm = 'time'; if (!Array.isArray(F.tcz)) F.tcz = [];
  if (!['all', 'regular'].concat(KORD).includes(F.kind)) F.kind = 'all';
  if (!['next', 'up', 'got', 'tg', 'hs', 'big', 'kind', 'stars', 'lv', 'name', 'bait', 'det', 'loc', 'cond'].includes(F.sk)) F.sk = 'next';
  F.sd = F.sd < 0 ? -1 : 1;
  let FAV = new Set((rd(VKEY, []) || []).map(Number));
  const saveF = () => wr(FKEY, F);
  const saveFav = () => wr(VKEY, [...FAV]);

  /* ---------- 데이터 ---------- */
  let D = null, Z = {}, N = [], dErr = null, dP = null;
  function load() {
    return dP || (dP = fetch('./data/gather/nodes.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(j => {
      D = j; Z = j.zones || {}; N = j.nodes || [];
      N.forEach(n => {
        const it = (n.items || []).slice();
        const w = x => (x.hidden ? 2 : 0) + (x.id < 20 ? 1 : 0); // 숨김 · 크리스탈은 뒤로
        n._m = it.map((x, i) => [x, i]).sort((a, b) => w(a[0]) - w(b[0]) || a[1] - b[1]).map(a => a[0]);
        const z = Z[n.z] || {};
        n._s = [n.name && n.name.ko, z.ko, z.region && z.region.ko].concat(it.map(x => x.ko), it.map(x => x.en)).filter(Boolean).join(' ').toLowerCase();
      });
    }).catch(e => { dErr = e; dP = null; throw e; }));
  }

  /* ---------- 에오르제아 시간 ---------- */
  const two = n => String(n).padStart(2, '0');
  const etStr = ms => { const e = Math.floor(ms / EM); return two(Math.floor(e / 60) % 24) + ':' + two(e % 60); };
  const hm = ms => { const d = new Date(ms); return two(d.getHours()) + ':' + two(d.getMinutes()); };
  function dur(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); if (s >= 3600) { const m = Math.floor(s % 3600 / 60); return `${Math.floor(s / 3600)}시간${m ? ' ' + m + '분' : ''}`; } return s >= 60 ? `${Math.floor(s / 60)}분 ${two(s % 60)}초` : `${s}초`; }
  const realUp = up => { const s = Math.round(up * EM / 1000); return s >= 60 ? `${Math.floor(s / 60)}분${s % 60 ? ' ' + (s % 60) + '초' : ''}` : s + '초'; };
  const etUp = up => up % 60 ? `${Math.floor(up / 60)}시간 ${up % 60}분` : `${up / 60}시간`;
  // 지금 상태: 떠 있으면 끝나는 시각, 아니면 다음 시작 시각 (현실 ms)
  const ALW = now => ({ on: true, always: true, a: now, b: now + 864e9, f: 1 }); // 시간 제한 없는 도감 품목
  const stOf = (n, now) => n.fish && !n.lim ? ALW(now) : n.fish ? GF.stOf(n, now) : n.log && !n.t ? ALW(now) : nodeSt(n, now);
  const wins = (n, now, k) => n.fish && !n.lim ? [] : n.fish ? GF.wins(n, now, k) : n.log && !n.t ? [] : nodeWins(n, now, k);
  function nodeSt(n, now) {
    const e = now / EM, day = Math.floor(e / 1440) * 1440;
    let on = null, next = Infinity, prevEnd = -Infinity;
    for (let k = -1; k <= 1; k++) for (const h of n.t) {
      const s = day + k * 1440 + h * 60, en = s + n.up;
      if (s <= e && e < en) { if (!on || en > on[1]) on = [s, en]; }
      if (s > e && s < next) next = s;
      if (en <= e && en > prevEnd) prevEnd = en;
    }
    if (on) return { on: true, a: on[0] * EM, b: on[1] * EM, f: (on[1] - e) / n.up };
    if (next === Infinity) next = day + 1440 + n.t[0] * 60;
    return { on: false, a: next * EM, b: (next + n.up) * EM, f: prevEnd > -Infinity ? Math.max(0, Math.min(1, (e - prevEnd) / (next - prevEnd))) : 0 };
  }
  function nodeWins(n, now, k) {
    const e = now / EM, day = Math.floor(e / 1440) * 1440, out = [];
    for (let d = -1; d <= 2; d++) for (const h of n.t) { const s = day + d * 1440 + h * 60; if (s + n.up > e) out.push(s); }
    return out.sort((a, b) => a - b).slice(0, k).map(s => [s * EM, (s + n.up) * EM]);
  }

  /* ---------- 거르기 ---------- */
  const noFlt = () => F.tab === 'fav' || F.tab === 'alarm' || F.tab === 'log' || F.tab === 'crystal' || F.tab === 'dmc' || F.tab === 'ocean' || F.tab === 'intu' || F.tab === 'tmap' || F.tab === 'wx';
  // 계정 모드: 숨긴 탭이면 볼 수 있는 첫 탭으로 (auth.js · 장터 market.js 와 같은 방식)
  const fixT = t => window.JamAuth && window.JamAuth.active && window.JamAuth.fixTab ? window.JamAuth.fixTab('gath', t) : t;
  // 채집터 + (받아 둔 경우) 시간 · 날씨 제한 물고기
  const all = () => GF && GF.ready() ? N.concat(GF.entries()) : N;
  const needGL = () => F.job !== 'fsh';
  const allPlus = () => all().concat(GL && GL.ready() && needGL() ? GL.entries().filter(e => !e.tn && (e.kind === 'regular' || e.kind === 'hidden')) : [], GF && GF.ready() && F.job !== 'min' && F.job !== 'btn' ? GF.all().filter(e => !e.lim) : []);
  function pass(n) {
    if (F.job !== 'all' && n.job !== F.job) return false;
    if (F.exp.length && !F.exp.includes(n.exp)) return false;
    if (F.kind !== 'all' && F.job !== 'fsh' && (F.kind === 'regular' ? !(n.log && !n.tn) && !(n.fish && !n.lim) : n.kind !== F.kind)) return false;
    if (n.fish && GF.isCaught(n.f.id) && !(F.tab === 'all' && F.ac)) return false; // 잡은 물고기는 목록에서 빠짐 (전체 목록에서 「잡은 것도 보기」면 남김)
    // 품목 · 지역 · (물고기는) 미끼 이름 · 띄어쓰기 달라도 찾게
    const q = F.q.trim().toLowerCase(); if (q && !q.split(/\s+/).every(w => n._s.includes(w)) && !(n._s0 || (n._s0 = n._s.replace(/\s+/g, ''))).includes(q.replace(/\s+/g, ''))) return false;
    return true;
  }
  const upCount = () => { if (!D) return 0; const t = Date.now(); return N.filter(n => stOf(n, t).on).length; };

  /* ---------- 그리기 조각 ---------- */
  const fmtC = v => Number(v).toFixed(1);
  const ZO = z => Z[z] || (GF && GF.zone(z)) || (GL && GL.ready() && GL.zone(z)) || {};
  const zoneKo = n => ZO(n.z).ko || '';
  const STAR = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M12 2.6l2.83 5.9 6.47.8-4.76 4.46 1.2 6.42L12 17.05 6.26 20.18l1.2-6.42L2.7 9.3l6.47-.8z"/></svg>';
  const BELL = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M12 2.5a1.6 1.6 0 0 1 1.6 1.6v.6a6.2 6.2 0 0 1 4.6 6v3.9l1.7 2.3c.5.7 0 1.6-.8 1.6H4.9c-.8 0-1.3-.9-.8-1.6l1.7-2.3v-3.9a6.2 6.2 0 0 1 4.6-6v-.6A1.6 1.6 0 0 1 12 2.5zM9.6 19.6h4.8a2.4 2.4 0 0 1-4.8 0z"/></svg>';
  const PIN = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M12 2.5a7 7 0 0 1 7 7c0 4.9-5.6 10.9-6.3 11.6a1 1 0 0 1-1.4 0C10.6 20.4 5 14.4 5 9.5a7 7 0 0 1 7-7zm0 4.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z"/></svg>';
  const XSV = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const img = (ic, cls) => `<img class="ic${cls ? ' ' + cls : ''}" src="${ICO(ic)}" alt="" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">`;
  const kindPl = n => n.fish ? GF.pill(n) : `<span class="pl ${n.kind}" data-jtip="${esc(KIND[n.kind][1])}">${KIND[n.kind][0]}</span>`;
  const jobPl = n => `<span class="pl ${n.job}">${JOB[n.job]}</span>`;
  // 어부 줄: 둘째 줄은 조건, 셋째 줄은 미끼 · 입질 · 낚아채기
  const L2 = n => n.fish ? GF.t2(n) : `${JOB[n.job]} · ${lvTxt(n)} · ${EXP[n.exp]} · 에오르제아 ${hours(n)}`;
  const starBtn = n => `<button type="button" class="star${FAV.has(n.id) ? ' on' : ''}" data-fav="${n.id}" aria-pressed="${FAV.has(n.id)}" aria-label="즐겨찾기 ${esc(n._m[0].ko)}" data-jtip="${FAV.has(n.id) ? '즐겨찾기에서 빼기' : '즐겨찾기에 넣기'}">${STAR}</button>`;
  const bellBtn = n => { const a = GA && GA.get(n.id), on = !!a; return `<button type="button" class="star bell${on ? (a.on ? ' on' : ' pz') : ''}" data-gabell="${n.id}" aria-pressed="${on}" aria-label="알람 ${esc(n._m[0].ko)}" data-jtip="${on ? '알람 지우기' : '알람 걸기'}">${BELL}</button>`; };
  const acts = n => `<div class="acts">${bellBtn(n)}${starBtn(n)}</div>`;
  const lvTxt = n => `Lv ${n.lv}${n.stars ? ` <span class="stars">${'★'.repeat(n.stars)}</span>` : ''}`;
  const hours = n => n.t.map(h => h + '시').join(' · ');
  function bandHtml(n) {
    if (!n.t) return `<div class="band ${n.job} al" data-jtip="언제나 캘 수 있어요"><i style="left:0;width:100%"></i><s class="nw"></s></div>`;
    const segs = [];
    n.t.forEach(h => { const a = h * 60, b = a + n.up; if (b <= 1440) segs.push([a, b]); else { segs.push([a, 1440]); segs.push([0, b - 1440]); } });
    const tip = '에오르제아 ' + n.t.map(h => `${h}:00–${(h + n.up / 60) % 24}:${two(n.up % 60)}`).join(' · ');
    return `<div class="band ${n.job}" data-jtip="${esc(tip)}">${segs.map(([a, b]) => `<i style="left:${(a / 14.4).toFixed(2)}%;width:${((b - a) / 14.4).toFixed(2)}%"></i>`).join('')}<s class="nw"></s></div>`;
  }
  const CK = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M5.5 12.5l4 4 9-9.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const SOON30 = 30 * 60e3;
  const caught = n => n.log ? !!(GL && GL.isDone(n.id)) : !!(n.fish && GF && GF.isCaught(n.f.id));
  // 도감 품목의 알람 · 즐겨찾기 대상: 시간제면 그 채집터(nodes.json), 아니면 품목 줄 자신(즐겨찾기만)
  const alN = n => n.log ? (n.tn ? byId(n.tn) : null) : (!n.fish || n.lim ? n : null);
  const favId = n => n.log && n.tn ? n.tn : n.id;
  const upOf = (n, now) => n.fish ? (GF ? GF.upPct(n, now) : { p: null }) : { p: Math.min(100, n.t.length * n.up / 1440 * 100), approx: false };
  const condOf = n => n.fish ? GF.condTbl(n.s) : `ET ${n.t.join(' · ')}시 · ${etUp(n.up)}`;
  const locKo = n => n.fish ? (n.name.ko || '') + ' ' + zoneKo(n) : zoneKo(n);
  const KO = new Intl.Collator('ko');
  function tmTxt(s, now) { return s.always ? ['al', '언제나'] : s.none ? ['far', '30일 안엔 없음'] : s.on ? ['on', s.b - now > 3 * 864e5 ? '언제나' : `${dur(s.b - now)} 남음`] : [s.a - now <= SOON30 ? 'soon' : 'far', `${dur(s.a - now)} 뒤`]; }
  function sortKey(n, k, now) {
    if (k === 'next') { const s = stOf(n, now); return s.always ? 5e15 : s.none ? 9e15 : s.on ? s.b - now - 1e13 : s.a - now; }
    if (k === 'up') return -(upOf(n, now).p || 0);
    if (k === 'got') return caught(n) ? 1 : 0;
    if (k === 'tg') return -(n.fish ? n.s.tg || 0 : 0);
    if (k === 'hs') return n.fish ? n.s.hs || 0 : 0;
    if (k === 'big') return n.fish && n.f.big ? 0 : 1;
    if (k === 'kind') return n.fish ? 9 : n.log ? LKO.indexOf(n.kind) : KORD.indexOf(n.kind);
    if (k === 'stars') return -(n.stars || 0);
    if (k === 'lv') return (n.lv || 0) * 10 + (n.stars || 0);
    if (k === 'name') return n._m[0].ko || '';
    if (k === 'bait' || k === 'det') return n.fish ? GF.baitKo(n) : '~' + (KIND[n.kind] ? KIND[n.kind][0] : '');
    if (k === 'loc') return locKo(n);
    if (k === 'cond') return condOf(n);
    return 0;
  }
  const skOf = () => lgView() ? [F.gsk, F.gsd] : [F.sk, F.sd];
  function tSort(L, now) {
    const [k, sd] = skOf(), d = sd < 0 ? -1 : 1, v = new Map(L.map(n => [n, sortKey(n, k, now)])), nx = k === 'next' ? null : new Map(L.map(n => [n, sortKey(n, 'next', now)]));
    return L.slice().sort((a, b) => { const x = v.get(a), y = v.get(b); const c = typeof x === 'string' ? KO.compare(x, y) : x - y; return c * d || (nx ? nx.get(a) - nx.get(b) : 0); });
  }
  const modeOf = L => { if (L.length && L.every(n => n.log)) return 'lg'; const f = L.filter(n => n.fish).length; return !f ? 'node' : f === L.length ? 'fsh' : 'mix'; };
  // 🃏 카드 줄 — 시간 칸: 큰 글자(남음 · 뒤) + 작은 현실 시각 + 진행 막대
  const hmD = (ms, now) => { const d = new Date(ms); return (ms - now > 20 * 3600e3 ? `${d.getMonth() + 1}/${d.getDate()} ` : '') + hm(ms); };
  function stParts(s, now) {
    const [k, t] = tmTxt(s, now);
    const sub = s.always ? '시간 제한 없음' : s.none ? '' : s.on ? (s.b - now > 3 * 864e5 ? '' : `현실 ${hmD(s.b, now)}까지`) : `현실 ${hmD(s.a, now)}에 시작`;
    return [k, t, sub];
  }
  const stHtml = (s, now, bar) => { const [k, t, sub] = stParts(s, now); return `<div class="st"><span class="sl ${k}" data-s data-big>${t}</span><span class="ss" data-s2>${sub}</span>${bar && !s.always && !s.none ? `<div class="bar${s.on ? '' : ' w'}"><i style="width:${(s.f * 100).toFixed(1)}%"></i></div>` : ''}</div>`; };
  const CK15 = CK.replace('width="12" height="12"', 'width="15" height="15"');
  // 잡음(물고기) · 채집함(도감) = 초록 동그라미 ✓ · 고르기 = 맨 왼쪽 보라 네모
  const ckBtn = n => {
    if (!n.log && !n.fish) return '';
    const d = caught(n), nm = esc(n._m[0].ko);
    return `<button type="button" class="star ckb${d ? ' on' : ''}" ${n.log ? `data-ldn="${n.id}"` : `data-fck="${n.f.id}"`} aria-pressed="${d}" aria-label="${nm} ${n.log ? '채집함' : '잡았어요'}" data-jtip="${d ? (n.log ? '채집함 표시 지우기' : '잡은 표시 지우기') : (n.log ? '캤으면 눌러 주세요' : '잡았으면 눌러 주세요')}">${CK15}</button>`;
  };
  function actsHtml(n) {
    let b = '', s = '';
    if (n.log) { const t = alN(n); b = t ? bellBtn(t) : '<span class="nob" aria-hidden="true"></span>'; s = starBtn(t || n); }
    else if (!n.fish || n.lim) { b = bellBtn(n); s = starBtn(n); }
    return `<div class="acts">${ckBtn(n)}${b}${s}</div>`;
  }
  const selBox = n => { const on = SEL.has(String(n.id)); return `<span class="gsl"><button type="button" class="tsel${on ? ' on' : ''}" data-sel="${n.id}" role="checkbox" aria-checked="${on}" aria-label="${esc(n._m[0].ko)} 고르기">${CK}</button></span>`; };
  function infoHtml(n, ar) {
    const m = n._m, f = n.fish, z = zoneKo(n), xy = `X ${fmtC(n.x)} Y ${fmtC(n.y)}`;
    const pills = kindPl(n) + (n.log && m[0].collectable ? '<span class="pl unspoiled">소장품</span>' : '');
    const t2 = ar ? (f ? `${esc(n.name.ko || '')} · ${esc(GF.condShort(n.s))}` : `${JOB[n.job]} · ${lvTxt(n)} · ${xy}`)
      : f ? GF.t2(n) : n.log ? `${JOB[n.job]} · ${lvTxt(n)} · ${EXP[n.exp] || ''} · ${esc(n.tyKo || '')}` : L2(n);
    const zl = ar ? '' : `<div class="t2 zl">${f ? esc(n.name.ko || '') + ' · ' : ''}${esc(z)} · ${xy}</div>`;
    const t3 = ar || n.log ? '' : f ? GF.t3(n) : m.slice(1, 4).map(x => `<span>${img(x.icon, 's')}${esc(x.ko)}</span>`).join('');
    // 물고기: 미끼 · 입질 · 낚아채기는 오른쪽 칸으로 (카드 높이를 낮춤)
    if (f && t3) return `<div class="iw">${img(m[0].icon)}<div class="nm"><div class="t1"><b>${esc(m[0].ko)}</b>${pills}</div><div class="t2">${t2}</div>${zl}</div></div><div class="fzb">${t3}</div>`;
    return `<div class="iw">${img(m[0].icon)}<div class="nm"><div class="t1"><b>${esc(m[0].ko)}</b>${pills}</div><div class="t2">${t2}</div>${zl}${t3 ? `<div class="t3">${t3}</div>` : ''}</div></div>`;
  }
  const locHtml = n => { const z = zoneKo(n), xy = `X ${fmtC(n.x)} Y ${fmtC(n.y)}`; return n.fish ? `<div class="loc"><b>${esc(n.name.ko || '')}</b><div class="t2">${esc(z)} · ${xy}</div></div>` : `<div class="loc"><b>${esc(z)}</b><div class="t2">${xy}${n.name && n.name.ko ? ' · ' + esc(n.name.ko) : ''}</div></div>`; };
  function giHtml(n, now, ar) {
    const s = stOf(n, now);
    return `<div class="gi ${ar ? 'ar' : 'row'}${n.fish && !ar && !n.log ? ' fzr' : ''}${s.on && !s.always ? ' now' : ''}${caught(n) ? ' got' : ''}${SEL.has(String(n.id)) ? ' sel' : ''}" role="button" tabindex="0" data-id="${n.id}"${n.fish && n.sp_id != null ? ` data-sp="${n.sp_id}"` : ''} aria-label="${esc(n._m[0].ko)}">${selBox(n)}${infoHtml(n, ar)}${ar ? (n.fish ? GF.bandHtml(n) : bandHtml(n)) : locHtml(n)}${stHtml(s, now, !ar)}${actsHtml(n)}</div>`;
  }
  const axHtml = () => `<div class="ax" aria-hidden="true"><span></span><span></span><div class="hrs">${[0, 6, 12, 18, 24].map(h => `<span style="left:${h / 24 * 100}%">${h}</span>`).join('')}</div><span></span><span></span></div>`;
  // 정렬 칩 (전체 목록 · 도감) — 같은 칩을 다시 누르면 거꾸로
  const SKS = { node: [['next', '다음 시간'], ['lv', '레벨'], ['name', '이름'], ['loc', '위치']], fsh: [['next', '다음 시간'], ['name', '이름'], ['bait', '미끼'], ['loc', '낚시터'], ['got', '잡음']], lg: [['lv', '레벨'], ['next', '뜨는 시간'], ['name', '이름'], ['loc', '위치'], ['got', '채집함']] };
  const ARW = d => `<svg viewBox="0 0 10 10" width="9" height="9" aria-hidden="true"><path d="${d < 0 ? 'M2 3.5l3 3 3-3' : 'M2 6.5l3-3 3 3'}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  function sortChips(mode) {
    const [SK, SD] = skOf(), L = SKS[mode] || SKS.node;
    return `<div class="lso" data-mode="${mode}"><span>정렬</span><div class="chs" role="group" aria-label="정렬">${L.map(([k, t]) => { const on = SK === k; return `<button type="button" class="ch${on ? ' on' : ''}" data-sk="${k}" aria-pressed="${on}"${on ? ` aria-label="${t} ${SD < 0 ? '내림차순' : '오름차순'}"` : ''}>${t}${on ? ARW(SD) : ''}</button>`; }).join('')}</div></div>`;
  }
  // 정렬만 바뀌면 다시 그리지 않고 줄을 옮김 (구역 머리 사이의 줄끼리 · 수천 줄도 바로)
  function resort(now) {
    const lists = [...body.querySelectorAll('.lst')].filter(l => l.querySelector('.lso'));
    if (!lists.length) return false;
    lists.forEach(ls => {
      const so = ls.querySelector('.lso'); so.outerHTML = sortChips(so.dataset.mode);
      const segs = []; let cur = null;
      [...ls.children].forEach(el => { if (el.classList.contains('gi')) { if (!cur) segs.push(cur = { at: el.previousElementSibling, rows: [] }); cur.rows.push(el); } else cur = null; });
      segs.forEach(g => {
        const m = new Map(); g.rows.forEach(el => { const n = rowN(el); if (n) m.set(n, el); });
        if (m.size !== g.rows.length) return;
        let ref = g.at; tSort([...m.keys()], now).forEach(n => { const el = m.get(n); ref.after(el); ref = el; });
      });
    });
    return true;
  }
  // groups: [{ head?: html, rows: [...], lim? }] → 카드 하나 (구역 머리 + 줄들) · o = { ar: 하루 띠 줄, sort: 정렬 칩, keep: 받은 순서 그대로, mode, more }
  function listHtml(groups, now, o) {
    o = o || {};
    const all = groups.flatMap(g => g.rows), mode = o.mode || modeOf(all), k3 = all.some(n => n.fish || n.log);
    const lh = `<div class="lh"><button type="button" class="lha" data-selall role="checkbox" aria-checked="false"><i class="tsel" aria-hidden="true">${CK}</i><span>모두 고르기</span></button>${o.sort ? sortChips(mode === 'mix' ? 'node' : mode) : ''}</div>`;
    const rows = groups.map(g => (g.head || '') + (o.keep ? g.rows : tSort(g.rows, now)).slice(0, g.lim || 1e9).map(n => giHtml(n, now, o.ar)).join('')).join('');
    return `<div class="card lst${o.ar ? ' lar' : ''}${k3 ? ' k3' : ''}">${lh}${o.ar ? axHtml() : ''}${rows}${o.more || ''}</div>`;
  }

  // 낚시 도감: 낚시터 구역 → 표 (gath-fish.js logHtml 이 부름)
  /* ---------- ☑ 여러 줄 고르기 → 아래 작업 막대 (즐겨찾기 · 알람 · 잡음) ---------- */
  // 고르기 칸 = 맨 왼쪽 네모(보라) · 잡음 = 초록 동그라미 ✓ (어부 표만) — 모양 · 색이 달라서 헷갈리지 않게
  const SEL = new Set(); let selLast = null;
  const selRows = sc => [...(sc || body).querySelectorAll('.gi[data-id]')];
  const selNodes = () => [...SEL].map(byId).filter(Boolean);
  function selClear(quiet) { SEL.clear(); selLast = null; if (!quiet) selSync(); else selBar(); }
  function selSync() {
    if (!body) return;
    body.querySelectorAll('[data-sel]').forEach(b => { const on = SEL.has(b.dataset.sel); b.classList.toggle('on', on); b.setAttribute('aria-checked', on); const r = b.closest('.gi'); if (r) r.classList.toggle('sel', on); });
    // 「모두 고르기」는 자기 카드 안의 줄만
    body.querySelectorAll('[data-selall]').forEach(b => {
      const ids = new Set(selRows(b.closest('.lst')).map(r => r.dataset.id)), n = [...ids].filter(i => SEL.has(i)).length, st = !n ? 'false' : n === ids.size ? 'true' : 'mixed', bx = b.querySelector('.tsel') || b;
      b.setAttribute('aria-checked', st); bx.classList.toggle('on', st === 'true'); bx.classList.toggle('mx', st === 'mixed');
    });
    selBar();
  }
  function selBar() {
    const bar = root && root.querySelector('.sbar'); if (!bar) return;
    const L = selNodes(), n = L.length; bar.hidden = !n; if (!n) return;
    // 즐겨찾기: 채집터 · 시간제 물고기 · 도감 품목 전부 / 알람: 시간제만 (도감의 시간 제한 없는 품목은 건너뜀)
    const FV = L.filter(x => x.log || !x.fish || x.lim), AN = L.map(alN).filter(Boolean), lg = L.filter(x => x.log);
    const fav = FV.length && FV.every(x => FAV.has(favId(x))), al = GA && AN.length && AN.every(x => GA.has(x.id)), fs = L.filter(x => x.fish), ck = fs.length && fs.every(x => GF.isCaught(x.f.id)), dn = lg.length && lg.every(x => GL.isDone(x.id));
    bar.innerHTML = `<b class="sbn">${n}개 선택됨</b>
      ${FV.length ? `<button type="button" class="sbb" data-sact="fav">${STAR.replace('width="16" height="16"', 'width="14" height="14"')}<span>${fav ? '즐겨찾기 빼기' : '즐겨찾기'}</span></button>` : ''}
      ${(AN.length || lg.length) && GA ? `<button type="button" class="sbb" data-sact="alarm" data-gabell="">${BELL.replace('width="16" height="16"', 'width="14" height="14"')}<span>${al ? '알람 빼기' : '알람 걸기'}</span></button>` : ''}
      ${F.tab === 'log' && fs.length ? `<button type="button" class="sbb" data-sact="ck">${CK}<span>${ck ? '잡음 지우기' : '잡음 표시'}</span></button>` : ''}
      ${lg.length ? `<button type="button" class="sbb" data-sact="ld">${CK}<span>${dn ? '채집함 지우기' : '채집함 표시'}</span></button>` : ''}
      <button type="button" class="sbb x2" data-sact="clr"><span>선택 해제</span></button>`;
  }
  let bulkCk = false;
  function selAct(k) {
    const L = selNodes();
    if (k === 'clr') { selClear(); return; }
    if (k === 'fav') {
      const ids = [...new Set(L.filter(x => x.log || !x.fish || x.lim).map(favId))];
      if (ids.every(i => FAV.has(i))) { ids.forEach(i => FAV.delete(i)); toast(`${ids.length}개를 즐겨찾기에서 뺐어요`); }
      else { const todo = ids.filter(i => !FAV.has(i)); todo.forEach(i => FAV.add(i)); toast(`${todo.length}개를 즐겨찾기에 넣었어요`); }
      saveFav(); const c = root.querySelector('[data-fc]'); if (c) { c.textContent = FAV.size; c.hidden = !FAV.size; }
      root.querySelectorAll('[data-fav]').forEach(b => { const on = FAV.has(+b.dataset.fav); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (b.classList.contains('star')) b.setAttribute('data-jtip', on ? '즐겨찾기에서 빼기' : '즐겨찾기에 넣기'); });
      if (F.tab === 'fav') { const y = host.scrollTop; draw(false); host.scrollTop = y; } else selBar();
      return;
    }
    if (k === 'alarm' && GA) {
      const AN = [...new Map(L.map(alN).filter(Boolean).map(x => [x.id, x])).values()], skip = L.filter(x => x.log && !x.tn).length;
      const sk = skip ? `시간 제한 없는 ${skip}개는 알람 없이 건너뛰었어요` : '';
      if (!AN.length) { toast(sk); return; }
      if (AN.every(x => GA.has(x.id))) { AN.forEach((x, i) => GA.remove(x.id, i < AN.length - 1)); toast(`${AN.length}곳 알람을 지웠어요`); }
      else { const todo = AN.filter(x => !GA.has(x.id)); GA.addMany(todo); toast((todo.length > 1 ? `${todo.length}곳에 알람을 걸었어요` : '알람을 걸었어요') + (sk ? ' · ' + sk : '')); }
      selBar(); return;
    }
    if (k === 'ck' && GF) {
      const fs = L.filter(x => x.fish), on = !fs.every(x => GF.isCaught(x.f.id));
      bulkCk = true; try { fs.forEach(x => GF.setCaught(x.f.id, on)); } finally { bulkCk = false; }
      toast(on ? `${fs.length}마리를 잡았다고 표시했어요` : `${fs.length}마리의 잡은 표시를 지웠어요`);
      const y = host.scrollTop; draw(false); host.scrollTop = y; selSync(); selBar();
    }
    if (k === 'ld' && GL) {
      const lg = L.filter(x => x.log), on = !lg.every(x => GL.isDone(x.id));
      bulkCk = true; try { GL.setDone(lg.map(x => x.id), on); } finally { bulkCk = false; }
      toast(on ? `${lg.length}개를 채집함으로 표시했어요` : `${lg.length}개의 채집함 표시를 지웠어요`);
      const y = host.scrollTop; draw(false); host.scrollTop = y; selSync(); selBar();
    }
  }
  function selClick(b, shift) {
    if (b.hasAttribute('data-selall')) { const ids = selRows(b.closest('.lst')).map(r => r.dataset.id), all = ids.every(i => SEL.has(i)); ids.forEach(i => all ? SEL.delete(i) : SEL.add(i)); selLast = null; selSync(); return; }
    const id = b.dataset.sel, on = !SEL.has(id), rows = selRows().map(r => r.dataset.id);
    if (shift && selLast != null) { const a = rows.indexOf(selLast), z = rows.indexOf(id); if (a >= 0 && z >= 0) rows.slice(Math.min(a, z), Math.max(a, z) + 1).forEach(i => on ? SEL.add(i) : SEL.delete(i)); }
    if (on) SEL.add(id); else SEL.delete(id);
    selLast = id; selSync();
  }
  const logTable = gs => listHtml(gs.map(g => ({ head: `<div class="sph">${g.head}</div>`, rows: g.rows })), Date.now(), { mode: 'fsh', sort: true });

  /* ---------- 📖 도감: 광부 · 원예가 = 게임 채집 수첩 전부 (gath-log.js · log.json · 이 탭에서 처음 받음) / 어부 = gath-fish.js 의 낚시 도감 ---------- */
  const lgView = () => F.tab === 'log' && F.lj !== 'fsh';
  const ljFg = () => `<div class="fg"><span>직업</span><div class="chs" role="group" aria-label="도감 직업">${[['min', '광부'], ['btn', '원예가'], ['fsh', '어부']].map(([v, t]) => `<button type="button" class="ch${F.lj === v ? ' on' : ''}" data-lj="${v}" aria-pressed="${F.lj === v}">${t}</button>`).join('')}</div></div>${F.lj === 'fsh' ? `<div class="fg"><span>보는 방식</span><div class="chs" role="group" aria-label="낚시 도감 보는 방식">${[['spot', '낚시터별'], ['book', '수첩 순서']].map(([v, t]) => `<button type="button" class="ch${F.lv === v ? ' on' : ''}" data-lv="${v}" aria-pressed="${F.lv === v}">${t}</button>`).join('')}</div></div>` : ''}`;
  const QSV = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16l4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const band = lv => { const a = Math.floor((Math.max(1, lv) - 1) / 5) * 5 + 1; return [a, a + 4]; };
  const gpn = (d, t) => `<small class="gpn${t && d === t ? ' all' : ''}">${d} / ${t}</small>`;
  let lastGZ = [];
  function logGHtml(now) {
    const chip = (k, v, t, on) => `<button type="button" class="ch${on ? ' on' : ''}" data-lgf="${k}" data-v="${v}" aria-pressed="${!!on}">${t}</button>`;
    const q = F.gq.trim().toLowerCase(), q0 = q.replace(/\s+/g, '');
    const A = GL.entries(F.lj), inX = e => !F.gx.length || F.gx.includes(e.exp);
    const P = A.filter(inX), pd = P.filter(caught).length, PT = P.filter(e => e.tn), ptd = PT.filter(caught).length;
    const pt = !F.gx.length ? '전체' : F.gx.map(i => EXP[i]).join(' · ');
    let html = `<div class="card flt fz-flt lg-flt">${ljFg()}
      <div class="fg"><span>묶기</span><div class="chs" role="group" aria-label="묶는 방법">${chip('gm', 'exp', '확장팩별', F.lgm === 'exp')}${chip('gm', 'zone', '지역별', F.lgm === 'zone')}</div></div>
      <div class="fg"><span>확장팩</span><div class="chs" role="group" aria-label="확장팩 · 여러 개 고를 수 있어요">${[[-1, '전체']].concat(EXP.map((t, i) => [i, t])).map(([v, t]) => chip('x', v, t, v < 0 ? !F.gx.length : F.gx.includes(v))).join('')}</div></div>
      <button type="button" class="fz-sw" data-lgf="gc" role="switch" aria-checked="${F.gc}"${F.go ? ' hidden' : ''}><i class="gsw${F.gc ? ' on' : ''}" aria-hidden="true"><i></i></i><span>완료한 것도 보기</span></button>
      <button type="button" class="fz-sw" data-lgf="go" role="switch" aria-checked="${F.go}"><i class="gsw${F.go ? ' on' : ''}" aria-hidden="true"><i></i></i><span>채집함 표시한 것만 보기</span></button>
      <label class="q">${QSV}<input type="search" data-gq placeholder="품목 · 지역 이름으로 찾기" aria-label="품목 · 지역 이름으로 찾기" value="${esc(F.gq)}"></label></div>
      <div class="card fz-pg"><div class="fz-pr"><b>${JOB[F.lj]} ${pt} 수첩 <span data-pgn>${pd} / ${P.length}</span></b><div class="fz-bar" role="progressbar" aria-label="${JOB[F.lj]} ${pt} 수첩 진행" aria-valuemin="0" aria-valuemax="${P.length}" aria-valuenow="${pd}"><i style="width:${P.length ? (pd / P.length * 100).toFixed(1) : 0}%"></i></div><span class="fz-bg">시간제 ${ptd} / ${PT.length}</span></div></div>`;
    // 검색어가 있으면 모든 확장팩에서 · 완료한 것은 「완료한 것도 보기」를 켰을 때만
    const hit = e => !q || q.split(/\s+/).every(w => e._s.includes(w)) || (e._s0 || (e._s0 = e._s.replace(/\s+/g, ''))).includes(q0);
    const B = A.filter(e => (q ? hit(e) : inX(e)));
    const zc = {}; B.forEach(e => { if (e.z != null && (F.go ? caught(e) : F.gc || !caught(e))) zc[e.z] = (zc[e.z] || 0) + 1; });
    lastGZ = Object.keys(zc).map(z => [z, zc[z]]);
    const G = F.gnz ? B.filter(e => nzOk(F.gnz, e.z)) : B;
    if (F.go && !G.some(caught)) return html + `<div class="card emp"><b>채집함으로 표시한 품목이 없어요</b>${q ? '이름을 다시 확인해 주세요' : '목록에서 ✓ 를 누르면 여기에 모여요'}</div>`;
    if (!F.go && (!G.length || (!F.gc && G.every(caught)))) return html + `<div class="card emp"><b>${q ? '찾는 품목이 없어요' : G.length ? '여기는 다 캤어요' : F.gnz ? '이 지역엔 보여 줄 품목이 없어요' : '보여 줄 품목이 없어요'}</b>${q ? '이름을 다시 확인해 주세요' : G.length ? '「완료한 것도 보기」를 켜면 다시 보여요' : '왼쪽 지역에서 「전체 보기」를 눌러 주세요'}</div>`;
    const byEx = new Map(); G.forEach(e => { if (!byEx.has(e.exp)) byEx.set(e.exp, []); byEx.get(e.exp).push(e); });
    const vis = l => F.go ? l.filter(caught) : F.gc ? l : l.filter(e => !caught(e));
    html += [...byEx.keys()].sort((a, b) => a - b).map(ex => {
      const L = byEx.get(ex), d = L.filter(caught).length; let gs;
      if (F.lgm === 'zone') {
        const zm = new Map(); L.forEach(e => { const k = e.z == null ? -1 : e.z; if (!zm.has(k)) zm.set(k, []); zm.get(k).push(e); });
        gs = zOrder([...zm.keys()].filter(z => z >= 0).map(String)).map(Number).concat(zm.has(-1) ? [-1] : []).map(z => { const l = zm.get(z), o = ZO(z); return { head: `<div class="zh"${z >= 0 ? ` data-zone="${z}"` : ''}>${PIN}<b>${esc(z >= 0 ? o.ko || '' : '위치 정보 없음')}</b>${o.region ? `<small>${esc(o.region.ko)}</small>` : ''}${gpn(l.filter(caught).length, l.length)}</div>`, rows: vis(l) }; });
      } else {
        const bm = new Map(); L.forEach(e => { const k = band(e.lv)[0]; if (!bm.has(k)) bm.set(k, []); bm.get(k).push(e); });
        gs = [...bm.keys()].sort((a, b) => a - b).map(k => { const l = bm.get(k); return { head: `<div class="zh lvh"><b>Lv ${k}–${k + 4}</b>${gpn(l.filter(caught).length, l.length)}</div>`, rows: vis(l) }; });
      }
      gs = gs.filter(g => g.rows.length);
      return gs.length ? `<h2>${EXP[ex] || ''} <span class="pl${d === L.length ? ' g' : ''}">${d} / ${L.length}</span></h2>${listHtml(gs, now, { mode: 'lg', sort: true })}` : '';
    }).join('');
    return html;
  }
  // 도감 품목 상세 (시간 제한 없는 것 · 시간제는 nodes.json 의 채집터 상세 창을 그대로 엶)
  const ldBig = n => { const on = caught(n); return `<button type="button" class="fav2 ld${on ? ' on' : ''}" data-ldn="${n.id}" aria-pressed="${on}">${CK.replace('width="12" height="12"', 'width="15" height="15"')}<span>${on ? '채집함' : '캤으면 체크'}</span></button>`; };
  function logDlgHtml(n) {
    const z = ZO(n.z), m = n._m[0], ae = n.ae, oth = GL.nodesOf(n).slice(1);
    const aeTxt = ae ? `${esc(ae.ko)} <span style="color:var(--sub);font-weight:500">X ${fmtC(ae.x)} Y ${fmtC(ae.y)}</span>` : '가까운 에테라이트 없음';
    return `<div class="dh">${img(m.icon)}<div class="nm"><div class="t1"><b>${esc(m.ko)}</b>${jobPl(n)}${kindPl(n)}${m.collectable ? '<span class="pl unspoiled">소장품</span>' : ''}</div><div class="t2">${lvTxt(n)} · ${EXP[n.exp] || ''} · ${esc(n.tyKo)}</div></div></div>
        <dl class="kv"><dt>위치</dt><dd>${esc(z.region ? z.region.ko + ' · ' : '')}${esc(z.ko || '')}${n.name.ko ? ' · ' + esc(n.name.ko) : ''}</dd>
        <dt>좌표</dt><dd><button type="button" class="cp" data-copy data-jtip="눌러서 복사">${esc(z.ko || '')} ( ${fmtC(n.x)} , ${fmtC(n.y)} )</button></dd>
        <dt>에테라이트</dt><dd>${aeTxt}</dd>
        <dt>뜨는 시간</dt><dd>언제나 캘 수 있어요</dd>
        <dt>채집터</dt><dd>${esc(n.tyKo)} · Lv ${n.nlv}${n.kind === 'hidden' ? ' · 숨은 품목이 나와야 보여요' : ''}</dd>
        ${oth.length ? `<dt>다른 곳</dt><dd class="lgo">${oth.map(o => `<span>${esc(ZO(o.z).ko || '')} X ${fmtC(o.x)} Y ${fmtC(o.y)}</span>`).join('')}</dd>` : ''}
        <dt>시세</dt><dd data-price="${m.id}" data-pname="${esc(m.ko)}"><span class="fz-na">불러오는 중…</span></dd></dl>
        <div class="dact">${ldBig(n)}${favBig(n)}</div>`;
  }

  /* ---------- 화면 ---------- */
  let host = null, root = null, body = null, tick = 0, sig = '', soonAll = false;
  function shell() {
    const fx = (k, list) => `<div class="chs" role="group">${list.map(([v, t]) => `<button type="button" class="ch${String(F[k]) === String(v) ? ' on' : ''}" data-f="${k}" data-v="${v}" aria-pressed="${String(F[k]) === String(v)}">${t}</button>`).join('')}</div>`;
    // 확장팩: 여러 개 켜고 끄기 · 아무것도 안 고르면 「전체」
    const fxE = () => `<div class="chs" role="group" aria-label="확장팩 · 여러 개 고를 수 있어요">${[[-1, '전체']].concat(EXP.map((t, i) => [i, t])).map(([v, t]) => { const on = v < 0 ? !F.exp.length : F.exp.includes(v); return `<button type="button" class="ch${on ? ' on' : ''}" data-f="exp" data-v="${v}" aria-pressed="${on}">${t}</button>`; }).join('')}</div>`;
    if (root) root.remove();
    host.insertAdjacentHTML('beforeend', `<div class="jgt"><div class="top"><div><h1>채집 도우미</h1><p class="lead">시간제 채집물이 언제 어디서 뜨는지 · 광부 · 원예가 · 어부</p></div>
      <div class="card clk"><div class="et" data-et>--:--</div><small>에오르제아 시간<br>현실 <b data-rt>--:--</b> · 1시간 = 현실 2분 55초</small></div></div>
      <nav class="seg" aria-label="채집 도우미 메뉴"><i class="ind" aria-hidden="true"></i>${TABS.map(([k, t]) => `<button type="button" data-tab="${k}" class="${F.tab === k ? 'on' : ''}"${F.tab === k ? ' aria-current="page"' : ''}>${k === 'fav' ? STAR.replace('width="16" height="16"', 'width="15" height="15" class="ts"') : k === 'alarm' ? BELL.replace('width="16" height="16"', 'width="15" height="15" class="tb"') : k === 'log' ? '<span class="te" aria-hidden="true">📖</span>' : k === 'crystal' ? '<span class="te" aria-hidden="true">💎</span>' : k === 'dmc' ? '<span class="te" aria-hidden="true">🌑</span>' : k === 'ocean' ? '<span class="te" aria-hidden="true">🚢</span>' : k === 'intu' ? '<span class="te" aria-hidden="true">⚡</span>' : k === 'tmap' ? '<span class="te" aria-hidden="true">🗺️</span>' : k === 'wx' ? '<span class="te" aria-hidden="true">🌦️</span>' : ''}${t}${k === 'fav' ? `<b class="cnt" data-fc${FAV.size ? '' : ' hidden'}>${FAV.size}</b>` : k === 'alarm' ? `<b class="cnt" data-ac${acN() ? '' : ' hidden'}>${acN()}</b>` : ''}</button>`).join('')}${osubHtml()}</nav>
      <div class="card flt"${noFlt() ? ' hidden' : ''}>
        <div class="fg"><span>직업</span>${fx('job', [['min', '광부'], ['btn', '원예가'], ['fsh', '어부'], ['all', '전체']])}</div>
        <div class="fg"><span>확장팩</span>${fxE()}</div>
        <div class="fg" data-kindg${F.job === 'fsh' ? ' hidden' : ''}><span>종류</span>${fx('kind', [['all', '전체']].concat(KORD.map(k => [k, KIND[k][0]]), [['regular', '일반']]))}</div>
        <label class="q"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16l4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input type="search" placeholder="품목 · 지역 · 미끼 이름으로 찾기" aria-label="품목 · 지역 · 미끼 이름으로 찾기" value="${esc(F.q)}"></label></div>
      <div class="bd"></div>
      <p class="cr">FINAL FANTASY XIV 의 아이템 이름 · 아이콘 · 지도 등 게임 이미지와 데이터의 저작권은 SQUARE ENIX 에 있어요. © SQUARE ENIX CO., LTD. All Rights Reserved.</p>
      <div class="card sbar" role="toolbar" aria-label="고른 줄로 하기" hidden></div><div class="toast" role="status" aria-live="polite"></div><div class="dlg" hidden></div><div class="dlg vdlg" hidden></div></div>`);
    root = host.lastElementChild; body = root.querySelector('.bd');
    placeInd(false);
    bind();
  }
  function placeInd(anim) {
    const ind = root.querySelector('.seg .ind'), on = root.querySelector('.seg .on'); if (!ind || !on) return;
    if (!anim || RM) ind.style.transition = 'none';
    const sg = ind.parentNode, a = on.getBoundingClientRect(), b = sg.getBoundingClientRect(); // 소수점 위치까지 맞춰야 글자가 가운데 와요
    const k = sg.offsetWidth ? b.width / sg.offsetWidth || 1 : 1; // 페이지가 열리며 커지는 중(scale)이어도 맞게
    ind.style.transform = `translate(${(a.left - b.left) / k - sg.clientLeft + sg.scrollLeft}px,${(a.top - b.top) / k - sg.clientTop + sg.scrollTop}px)`; ind.style.width = a.width / k + 'px'; ind.style.height = a.height / k + 'px';
    if (!anim || RM) { void ind.offsetWidth; ind.style.transition = ''; }
  }
  const tmBar = () => `<div class="tmb"><div class="chs" role="group" aria-label="묶는 방법"><button type="button" class="ch${F.tm === 'time' ? ' on' : ''}" data-tm="time" aria-pressed="${F.tm === 'time'}">시간순</button><button type="button" class="ch${F.tm === 'zone' ? ' on' : ''}" data-tm="zone" aria-pressed="${F.tm === 'zone'}">지역별</button></div>${F.tm === 'zone' ? `<button type="button" class="tmx" data-tzall>${F.tcz.length ? '모두 펴기' : '모두 접기'}</button>` : ''}</div>`;
  // 지역별: 지금 떠 있거나 곧 뜨는 것만 · 지역 머리를 누르면 접고 펴기
  function zoneSecs(list, now) {
    const g = new Map(); let n0 = 0;
    list.forEach(n => { const st = stOf(n, now); if (!st.on && !(st.a - now <= SOON)) return; n0++; const k = String(n.z); if (!g.has(k)) g.set(k, { on: 0, so: 0, rows: [] }); const G = g.get(k); G.rows.push(n); if (st.on) G.on++; else G.so++; });
    if (!n0) return '<div class="card emp"><b>지금이나 곧 뜨는 채집물이 없어요</b>필터를 바꾸거나 시간순으로 봐 주세요</div>';
    const cz = new Set(F.tcz.map(String));
    return listHtml(zOrder([...g.keys()]).map(z => { const G = g.get(z), o = ZO(z), c = cz.has(z); return { head: `<button type="button" class="zh tz${c ? ' cl' : ''}" data-zone="${z}" data-tzt="${z}" aria-expanded="${!c}">${CHEV}${PIN}<b>${esc(o.ko || '')}</b>${o.region ? `<small>${esc(o.region.ko)}</small>` : ''}<span class="tzc">${G.on ? `<i class="g">지금 ${G.on}</i>` : ''}${G.so ? `<i>곧 ${G.so}</i>` : ''}</span></button>`, rows: c ? [] : G.rows }; }), now, { sort: false, keep: false });
  }
  function sections(list, now, cap) {
    const on = [], soon = [];
    list.forEach(n => { const s = stOf(n, now); if (s.on) on.push([n, s]); else if (s.a - now <= SOON) soon.push([n, s]); });
    on.sort((a, b) => a[1].b - b[1].b); soon.sort((a, b) => a[1].a - b[1].a);
    const lim = cap && !soonAll ? 20 : 1e9;
    const fo = F.job === 'fsh' && F.tab !== 'fav';
    const md = modeOf(list);
    return { on, soon, lim, html: `<h2>${fo ? '지금 낚을 수 있어요' : '지금 떠 있어요'} <span class="pl g">${on.length}</span></h2>${on.length ? listHtml([{ rows: on.map(x => x[0]) }], now, { mode: md, keep: true }) : `<div class="card lst"><div class="emp">${fo ? '지금 낚을 수 있는 물고기가 없어요' : '지금 떠 있는 채집물이 없어요'}</div></div>`}
      <h2>${fo ? '곧 낚을 수 있어요' : '곧 떠요'} <span class="pl">${soon.length}</span></h2>${soon.length ? listHtml([{ rows: soon.map(x => x[0]), lim }], now, { mode: md, keep: true, more: soon.length > lim ? `<button type="button" class="more" data-more>${soon.length - lim}개 더 보기</button>` : '' }) : `<div class="card lst"><div class="emp">${fo ? '2시간 안에 기회가 오는 물고기가 없어요' : '2시간 안에 뜨는 채집물이 없어요'}</div></div>`}` };
  }
  function draw(anim) {
    if (!root) return;
    if (anim && SEL.size) selClear(true); // 탭 · 필터가 바뀌면 고른 것 지움
    const now = Date.now();
    if (F.tab === 'crystal') { drawCry(anim); sig = ''; upd(now); return; }
    if (F.tab === 'dmc') { drawDmc(anim); sig = ''; upd(now); return; }
    if (F.tab === 'ocean') { drawOce(anim); sig = ''; upd(now); return; }
    if (F.tab === 'intu') { drawIntu(anim); sig = ''; upd(now); return; }
    if (F.tab === 'tmap') { drawTm(anim); sig = ''; return; }
    if (F.tab === 'wx') { drawWx(anim); sig = ''; upd(now); return; }
    if (F.tab === 'alarm') { body.innerHTML = GA ? GA.tabHtml() : gaErr ? '<div class="card emp"><b>알람 코드를 못 불러왔어요</b>새로고침 해 주세요</div>' : '<div class="card emp">알람 불러오는 중…</div>'; if (anim && !RM) { body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); } sig = ''; upd(now); return; }
    if (lgView()) {
      if (GL && GL.ready()) body.innerHTML = navWrap('gnz', logGHtml(now), lastGZ);
      else {
        body.innerHTML = `<div class="card flt fz-flt lg-flt">${ljFg()}</div>` + (glErr ? `<div class="card emp"><b>도감 데이터를 못 불러왔어요</b>${esc(glErr.message)}<br><button type="button" class="more" data-glretry>다시 시도</button></div>` : '<div class="card emp">도감 데이터 받는 중…</div>');
        if (!glErr) loadGL().then(() => { if (lgView()) draw(false); }, () => { if (lgView()) draw(false); });
      }
      if (anim && !RM) { body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); }
      sig = sigOf(now); upd(now); spy(); if (SEL.size) selSync(); return;
    }
    if (F.tab === 'log') {
      body.innerHTML = GF && GF.ready() && F.lv === 'book' && GF.bookHtml ? GF.bookHtml({ bk: F.lbk, pg: F.lpg }, { pre: `<div class="card flt fz-flt lg-flt">${ljFg()}</div>`, redraw: () => { if (F.tab === 'log' && F.lj === 'fsh' && F.lv === 'book') draw(false); } }) : GF && GF.ready() ? navWrap('lnz', GF.logHtml({ x: F.lx, lim: F.ll, big: F.lb, sc: F.lc, co: F.lo, q: F.lq, zf: F.lnz ? z => nzOk(F.lnz, z) : null }, { bell: bellBtn, table: logTable, pre: ljFg() }), GF.logZones()) : gfErr ? `<div class="card flt fz-flt lg-flt">${ljFg()}</div><div class="card emp"><b>낚시 데이터를 못 불러왔어요</b>${esc(gfErr.message)}<br><button type="button" class="more" data-gfretry>다시 시도</button></div>` : `<div class="card flt fz-flt lg-flt">${ljFg()}</div><div class="card emp">낚시 데이터 받는 중…</div>`;
      if (anim && !RM) { body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); }
      sig = D || (GF && GF.ready()) ? sigOf(now) : ''; upd(now); spy(); return;
    }
    if (dErr) { body.innerHTML = `<div class="card emp"><b>채집 데이터를 못 불러왔어요</b>${esc(dErr.message)}<br><button type="button" class="more" data-retry>다시 시도</button></div>`; return; }
    if (!D) { body.innerHTML = '<div class="card emp">채집 데이터 받는 중…</div>'; return; }
    let html;
    if (F.tab === 'fav') {
      const L = all().filter(n => FAV.has(n.id)), LF = [...FAV].filter(i => i >= 2000000);
      let R = [];
      if (LF.length) { if (GL && GL.ready()) R = LF.map(i => GL.byId(i)).filter(Boolean); else if (!glErr) loadGL().then(() => { if (F.tab === 'fav') draw(false); }, () => {}); }
      html = L.length || LF.length ? (L.length ? sections(L, now, false).html : '') + (R.length ? `<h2>시간 제한 없는 즐겨찾기 <span class="pl">${R.length}</span></h2>${listHtml([{ rows: R }], now, { mode: 'lg' })}` : LF.length && !(GL && GL.ready()) ? '<div class="card emp">도감 즐겨찾기 불러오는 중…</div>' : '') : '<div class="card emp"><b>아직 즐겨찾기가 없어요</b>목록에서 ☆ 를 누르면 여기에 모여요</div>';
    } else {
      if (F.tab === 'all' && needGL() && !(GL && GL.ready()) && !glErr) { body.innerHTML = '<div class="card emp">언제나 캐는 품목까지 불러오는 중…</div>'; loadGL().then(() => { if (F.tab === 'all') draw(false); }, () => { if (F.tab === 'all') draw(false); }); return; }
      const L = (F.tab === 'all' ? allPlus() : all()).filter(pass);
      if (F.tab === 'now') { // 지금 · 곧: 왼쪽 지역 바로 가기 (지금이나 곧 뜨는 것만 셈)
        const zc = {}; L.forEach(n => { const st = stOf(n, now); if (st.on || st.a - now <= SOON) zc[n.z] = (zc[n.z] || 0) + 1; });
        const Lf = F.tnz ? L.filter(n => nzOk(F.tnz, n.z)) : L;
        html = navWrap('tnz', !L.length ? '<div class="card emp"><b>조건에 맞는 채집물이 없어요</b>필터나 검색어를 바꿔 보세요</div>' : tmBar() + (F.tm === 'zone' ? zoneSecs(Lf, now) : sections(Lf, now, true).html), zOrder(Object.keys(zc)).map(z => [z, zc[z]]), true);
      } else if (!L.length) html = navWrap('nz', '<div class="card emp"><b>조건에 맞는 채집물이 없어요</b>필터나 검색어를 바꿔 보세요</div>', [], true);
      else {
        const g = {}, zc = {}; L.forEach(n => { zc[n.z] = (zc[n.z] || 0) + 1; if (F.nz && !nzOk(F.nz, n.z)) return; (g[n.exp] = g[n.exp] || {}); (g[n.exp][n.z] = g[n.exp][n.z] || []).push(n); });
        const zl = zOrder(Object.keys(zc)).map(z => [z, zc[z]]);
        const md = modeOf(L);
        html = navWrap('nz', Object.keys(g).length ? Object.keys(g).sort((a, b) => a - b).map(ex => `<h2>${EXP[ex]} <span class="pl">${Object.values(g[ex]).reduce((a, v) => a + v.length, 0)}</span></h2>${listHtml(zOrder(Object.keys(g[ex])).map(z => ({ head: `<div class="zh" data-zone="${z}">${PIN}<b>${esc(ZO(z).ko)}</b>${ZO(z).region ? `<small>${esc(ZO(z).region.ko)}</small>` : ''}</div>`, rows: g[ex][z] })), now, { mode: md, ar: true, sort: true })}`).join('') : '<div class="card emp"><b>이 지역엔 조건에 맞는 채집물이 없어요</b>왼쪽 지역에서 「전체 보기」를 눌러 주세요</div>', zl);
      }
    }
    if (F.tab === 'all' && F.job !== 'min' && F.job !== 'btn') html = `<div class="acb"><button type="button" class="fz-sw" data-lgf="ac" role="switch" aria-checked="${F.ac}"><i class="gsw${F.ac ? ' on' : ''}" aria-hidden="true"><i></i></i><span>잡은 것도 보기</span></button></div>` + html;
    body.innerHTML = html;
    if (anim && !RM) { body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); }
    sig = sigOf(now); upd(now); spy(); if (SEL.size) selSync();
  }

  /* ---------- 📍 지역 바로 가기 (전체 목록 · 낚시 도감 왼쪽 · 900px 이하는 「지역」 버튼 → 아래에서 올라오는 창) ---------- */
  const rgOf = z => { const o = ZO(z); return (o.region && (o.region.ko || o.region.en)) || o.ko || ''; };
  const nzOk = (v, z) => !v || (v[0] === 'z' ? +v.slice(2) === +z : rgOf(z) === v.slice(2));
  // 확장팩 → 큰 지역(처음 나온 순서) → 지역 id 순서 (목록도 같은 순서로 그려서 나무와 맞춤)
  function zOrder(zs) {
    const ex = z => { const e = ZO(z).exp; return e == null ? 99 : e; }, first = {};
    zs.slice().sort((a, b) => ex(a) - ex(b) || a - b).forEach(z => { const k = ex(z) + '|' + rgOf(z); if (!(k in first)) first[k] = +z; });
    return zs.slice().sort((a, b) => ex(a) - ex(b) || first[ex(a) + '|' + rgOf(a)] - first[ex(b) + '|' + rgOf(b)] || a - b);
  }
  const CHEV = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const NVX = { nz: null, lnz: null, gnz: null, tnz: null }; // 펼친 큰 지역 (이 창에서만)
  let nvOpen = false;
  function navWrap(key, inner, zl) {
    zl = zl || []; // 검색 결과가 없어도 지역 창은 그대로 둠 (창이 사라지면 화면 폭이 확 바뀜)
    const cur = F[key], tree = [];
    zOrder(zl.map(x => x[0])).forEach(z => {
      const n = (zl.find(x => +x[0] === +z) || [0, 0])[1], ex = ZO(z).exp, rg = rgOf(z);
      let E = tree[tree.length - 1]; if (!E || E.ex !== ex) tree.push(E = { ex, rs: [] });
      let G = E.rs.find(r => r.rg === rg); if (!G) E.rs.push(G = { rg, n: 0, zs: [] });
      G.n += n; G.zs.push([z, n]);
    });
    if (!NVX[key]) { NVX[key] = new Set(); const sel = cur && (cur[0] === 'r' ? cur.slice(2) : rgOf(cur.slice(2))); NVX[key].add(sel || (tree[0] ? tree[0].rs[0].rg : '')); }
    const only = F.nvm === 'only', curNm = cur ? (cur[0] === 'r' ? cur.slice(2) : ZO(cur.slice(2)).ko || '') : '';
    const tr = tree.map(E => `${tree.length > 1 && EXP[E.ex] ? `<div class="nvx">${EXP[E.ex]}</div>` : ''}<ul class="nvt">${E.rs.map(G => { const op = NVX[key].has(G.rg); return `<li class="nvr${op ? ' open' : ''}" data-nvr="${esc(G.rg)}"><div class="nvrr"><button type="button" class="nvch" data-nvtog="${esc(G.rg)}" aria-expanded="${op}" aria-label="${esc(G.rg)} ${op ? '접기' : '펼치기'}">${CHEV}</button><button type="button" class="nvrn${cur === 'r:' + G.rg ? ' sel' : ''}" data-nvreg="${esc(G.rg)}" aria-pressed="${cur === 'r:' + G.rg}"><span>${esc(G.rg)}</span><b class="cnt">${G.n}</b></button></div>
      <ul class="nvz">${G.zs.map(([z, n]) => `<li><button type="button" class="nvzn${cur === 'z:' + z ? ' sel' : ''}" data-nvz="${z}" aria-pressed="${cur === 'z:' + z}"><span>${esc(ZO(z).ko || '')}</span><b class="cnt">${n}</b></button></li>`).join('')}</ul></li>`; }).join('')}</ul>`).join('');
    return `<div class="nvw" data-nvkey="${key}"><aside class="card nav${nvOpen ? ' open' : ''}" aria-label="지역 바로 가기">
      <div class="nvh"><b>${PIN}지역</b><button type="button" class="x" data-nvclose aria-label="지역 창 닫기">${XSV}</button></div>
      <div class="chs nvm" role="group" aria-label="지역을 누르면"><button type="button" class="ch${only ? '' : ' on'}" data-nvm="go" aria-pressed="${!only}">바로 가기</button><button type="button" class="ch${only ? ' on' : ''}" data-nvm="only" aria-pressed="${only}">이 지역만 보기</button></div>
      ${cur ? `<button type="button" class="nvall" data-nz="">전체 보기</button>` : ''}${tr || '<p class="nvemp">맞는 지역이 없어요</p>'}</aside>
      <div class="nvmain"><div class="nvbar"><button type="button" class="nvb" data-nvopen aria-haspopup="dialog">${PIN}<span>지역</span>${CHEV}</button>${cur ? `<span class="nvf"><span><b>${esc(curNm)}</b>만 보는 중</span><button type="button" class="nvfx" data-nz="">${XSV.replace(/width="16" height="16"/, 'width="11" height="11"')}<span>전체 보기</span></button></span>` : ''}</div>${inner}</div>
      <div class="nvbk${nvOpen ? ' open' : ''}" data-nvclose></div></div>`;
  }
  const nvKey = () => { const w = body && body.querySelector('[data-nvkey]'); return w ? w.dataset.nvkey : null; };
  function nvSheet(on) {
    nvOpen = !!on; const w = body && body.querySelector('.nvw'); if (!w) return;
    if (nvOpen) body.classList.remove('in'); // 움직임(transform)이 남아 있으면 fixed 창이 화면 대신 목록에 붙어요
    w.querySelector('.nav').classList.toggle('open', nvOpen); w.querySelector('.nvbk').classList.toggle('open', nvOpen);
    if (!dlgN) host.style.zIndex = nvOpen ? '75' : '';
    const f = nvOpen ? w.querySelector('.nav .nvzn.on,.nav .nvzn.sel,.nav [data-nvm].on') : w.querySelector('[data-nvopen]'); if (f) try { f.focus({ preventScroll: true }); } catch (e) {}
  }
  // 위쪽 메뉴(58px) + 전체 목록의 시간 눈금(붙어 다님) 만큼 띄워서 머리글이 가려지지 않게
  const spyOff = () => { const ax = F.tab === 'all' && body.querySelector('.ax'); return 58 + (ax && ax.offsetHeight ? ax.offsetHeight : 0) + 8; };
  // 화면 밖 줄은 높이를 어림해 두므로(content-visibility) 도착한 뒤 한 번 더 맞춤
  let gzT = 0;
  function goZone(z, n) {
    const el = body.querySelector(`[data-zone="${z}"]`); if (!el) { if (nvKey()) setNz('z:' + z); return; } // 도감 「확장팩별」은 지역 머리줄이 없어서 그 지역만 보기로
    const top = el.getBoundingClientRect().top - host.getBoundingClientRect().top + host.scrollTop - spyOff();
    host.scrollTo({ top: Math.max(0, top), behavior: RM || n ? 'auto' : 'smooth' });
    clearTimeout(gzT);
    if ((n || 0) < 3) gzT = setTimeout(() => { const e = body.querySelector(`[data-zone="${z}"]`); if (e && Math.abs(e.getBoundingClientRect().top - host.getBoundingClientRect().top - spyOff()) > 3 && host.scrollTop + host.clientHeight < host.scrollHeight - 2) goZone(z, (n || 0) + 1); }, RM ? 80 : 700);
  }
  function setNz(v) {
    const k = nvKey(); if (!k) return;
    F[k] = F[k] === v ? '' : v; saveF(); selClear(true);
    if (v && v[0] === 'z') NVX[k] && NVX[k].add(rgOf(v.slice(2)));
    const wasOpen = nvOpen; nvOpen = false; host.style.zIndex = dlgN ? '75' : '';
    draw(false);
    const w = body.querySelector('.nvw'); if (w && w.getBoundingClientRect().top < 0) host.scrollTo({ top: Math.max(0, host.scrollTop + w.getBoundingClientRect().top - host.getBoundingClientRect().top - 70), behavior: 'auto' });
    if (!wasOpen) { const b = body.querySelector(v ? `.nav [data-nvz="${v.slice(2)}"],.nav [data-nvreg="${CSS.escape(v.slice(2))}"]` : '.nav [data-nvm].on'); if (b) try { b.focus({ preventScroll: true }); } catch (e) {} }
  }
  // 스크롤하는 동안 지금 보고 있는 지역을 나무에 표시
  let spyR = 0;
  function spy() {
    spyR = 0; if (!body) return;
    const hs = body.querySelectorAll('[data-zone]'), nav = body.querySelector('.nav'); if (!hs.length || !nav) return;
    const lim = host.getBoundingClientRect().top + spyOff() + 6; let cur = hs[0];
    for (const h of hs) { if (h.getBoundingClientRect().top <= lim) cur = h; else break; }
    const z = cur.dataset.zone, rg = rgOf(z);
    nav.querySelectorAll('.nvzn').forEach(b => b.classList.toggle('on', b.dataset.nvz === z));
    nav.querySelectorAll('.nvrn').forEach(b => b.classList.toggle('on', b.dataset.nvreg === rg));
    // 나무 안에서도 보이게 (데스크톱 · 펼친 경우만)
    const b = nav.querySelector('.nvzn.on'); if (b && b.offsetParent && !nvOpen) { const r = b.getBoundingClientRect(), nr = nav.getBoundingClientRect(); if (r.top < nr.top + 40 || r.bottom > nr.bottom - 10) nav.scrollTop += r.top - nr.top - nr.height / 2; }
  }
  // 떠 있는 것 목록이 바뀌었는지 (바뀌면 한 번만 다시 그림)
  const rowN = el => { const n = byId(el.dataset.id); return el.dataset.sp && n && GF ? GF.atSpot(n, +el.dataset.sp) : n; };
  function sigOf(now) { let s = ''; body.querySelectorAll('[data-id]').forEach(el => { const n = rowN(el); if (n) s += stOf(n, now).on ? '1' : '0'; }); return s; }
  const idx = {}; const byId = id => +id >= 2000000 ? (GL && GL.ready() ? GL.byId(id) : null) : +id >= FID ? (GF && GF.byId(id)) : idx[id] || (idx[id] = N.find(n => n.id === +id));
  function upd(now) {
    if (!root) return;
    const e = root.querySelector('[data-et]'); if (e) e.textContent = etStr(now);
    const r = root.querySelector('[data-rt]'); if (r) r.textContent = hm(now);
    root.style.setProperty('--now', ((now / EM) % 1440 / 14.4).toFixed(2) + '%');
    if (F.tab === 'crystal' || F.tab === 'dmc' || F.tab === 'ocean' || F.tab === 'intu' || F.tab === 'tmap' || F.tab === 'wx') { updDlg(now); return; } // 크리스탈 루트 · 암흑물질 · 먼바다 낚시는 자기 시계로 고침
    if (!D && F.tab !== 'log') return;
    let s = '';
    body.querySelectorAll('[data-id]').forEach(el => {
      const n = rowN(el); if (!n) return; const st = stOf(n, now), sl = el.querySelector('[data-s]'); s += st.on ? '1' : '0';
      if (sl && sl.hasAttribute('data-big')) {
        const [k, t, sub] = stParts(st, now), s2 = el.querySelector('[data-s2]');
        if (sl.textContent !== t) sl.textContent = t; if (sl.className !== 'sl ' + k) sl.className = 'sl ' + k; if (s2 && s2.textContent !== sub) s2.textContent = sub;
        el.classList.toggle('now', !!st.on && !st.always);
      }
      const b = el.querySelector('.bar i'); if (b) { b.style.width = (st.f * 100).toFixed(1) + '%'; b.parentNode.classList.toggle('w', !st.on); }
    });
    // 지금 · 곧 · 즐겨찾기는 떠 있는 것이 바뀌면 다시 그림(구역이 바뀜) · 전체 목록 · 낚시 도감은 위 글자 · 색만 바꿈
    if (s !== sig && F.tab !== 'all' && F.tab !== 'log') { const y = host.scrollTop; draw(false); host.scrollTop = y; }
    else if (s !== sig) sig = s;
    updDlg(now);
  }
  function loop() {
    clearInterval(tick);
    tick = setInterval(() => { if (!host || host.hidden || !host.isConnected) { clearInterval(tick); tick = 0; return; } upd(Date.now()); }, 1000);
  }
  let toastT = 0;
  function toast(t) { const el = root && root.querySelector('.toast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 1800); }
  function setTab(k) {
    k = fixT(k);
    if (!TABS.some(x => x[0] === k) || F.tab === k) return;
    if (F.tab === 'crystal' && GC) GC.unmount();
    if (F.tab === 'dmc' && GD) GD.unmount();
    if (F.tab === 'ocean' && GO) GO.unmount();
    if (F.tab === 'wx' && GW) GW.unmount();
    if (F.tab === 'intu' && GI) GI.unmount();
    F.tab = k; saveF();
    root.querySelectorAll('.seg [data-tab]').forEach(b => { const on = b.dataset.tab === k; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    const ow = root.querySelector('.seg .osub'); if (ow) { const was = !ow.hidden; ow.hidden = k !== 'ocean'; if (!ow.hidden && !was && !RM) { ow.classList.remove('in'); void ow.offsetWidth; ow.classList.add('in'); } }
    placeInd(true); root.querySelector('.flt').hidden = noFlt(); soonAll = false; if (nvOpen) { nvOpen = false; if (!dlgN) host.style.zIndex = ''; } draw(true);
  }
  function setFav(id) {
    id = +id; if (FAV.has(id)) FAV.delete(id); else FAV.add(id); saveFav();
    const on = FAV.has(id);
    root.querySelectorAll(`[data-fav="${id}"]`).forEach(b => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (b.classList.contains('star')) b.setAttribute('data-jtip', on ? '즐겨찾기에서 빼기' : '즐겨찾기에 넣기'); else b.lastChild.textContent = on ? '즐겨찾기 됨' : '즐겨찾기'; });
    const c = root.querySelector('[data-fc]'); if (c) { c.textContent = FAV.size; c.hidden = !FAV.size; }
    toast(on ? '즐겨찾기에 넣었어요' : '즐겨찾기에서 뺐어요');
    if (F.tab === 'fav') { const y = host.scrollTop; draw(false); host.scrollTop = y; }
  }

  /* ---------- 상세 (실제 지도) ---------- */
  let dlgN = null, dlgFrom = null;
  const pct = (v, z) => (v - 1) * (z.sf || 100) / 100 / 41 * 100;
  // 실제 지도 + 표시 (상세 창 · 미끼 상인 지도 창이 같이 씀) · o = { x, y, ae, rr, C:[색, 채움, 글자색], fsh, label }
  function mapBox(z, o) {
    const C = o.C || ['#6d4fe0', 'rgba(109,79,224,.3)', '#4a34b0'], rr = o.rr || 2.6, ae = o.ae, fr = !!o.fsh;
    const nx = pct(o.x, z), ny = pct(o.y, z), ax = ae ? pct(ae.x, z) : 0, ay = ae ? pct(ae.y, z) : 0;
    // 지도를 키워도 표시 · 이름표는 크기 그대로 (mapzoom.js .pzk) · 낚시터 반지름만 지도와 같이 커짐
    const K = (x, y, s, raw) => `<g transform="translate(${x} ${y})">${raw ? s : `<g class="pzk">${s}</g>`}</g>`;
    const lbl = (y, t, c, anc) => `<text y="${y}" text-anchor="${anc}" fill="${c}">${esc(t)}</text>`;
    const left = nx > 70 ? 'end' : nx < 30 ? 'start' : 'middle', up = ny > 90;
    const ring = `<circle r="${rr}" fill="${C[1]}" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/>${fr ? `<circle r="${rr}" fill="none" stroke="${C[0]}" stroke-width="1.2" stroke-dasharray="3 2" vector-effect="non-scaling-stroke"/>` : ''}`;
    return `<div class="map ld" data-pz><div class="mi" data-pz-layer><img alt="${esc(z.ko)} 지도" src="${MAPURL(z.map)}" draggable="false"><svg viewBox="0 0 100 100" aria-hidden="true">
        ${ae ? `<path d="M${ax} ${ay} L${nx} ${ny}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke"/><path d="M${ax} ${ay} L${nx} ${ny}" stroke="#221d3d" stroke-width="1.6" fill="none" stroke-dasharray="1 5" stroke-linecap="round" vector-effect="non-scaling-stroke"/>` : ''}
        ${fr ? K(nx, ny, ring, true) : ''}${K(nx, ny, `<circle class="pu" r="2.6" fill="none" stroke="${C[0]}" stroke-width="2" vector-effect="non-scaling-stroke"/>${fr ? '' : ring}<circle r=".75" fill="${C[0]}" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke"/>`)}
        ${ae ? K(ax, ay, `<circle r="1.5" fill="#2f7fe4" stroke="#fff" stroke-width="1.6" vector-effect="non-scaling-stroke"/>${lbl(-2.6, ae.ko, '#1c4f9c', 'middle')}`) : ''}
        ${o.label ? K(nx, fr ? ny + (up ? -rr : rr) : ny, lbl(fr ? (up ? -1.4 : 3.6) : (up ? -rr - 1.4 : rr + 3.6), o.label, C[2], left)) : ''}</svg></div>
        <span class="mmsg">지도 불러오는 중…</span><span class="mlb">${esc(z.ko)} · X ${fmtC(o.x)} Y ${fmtC(o.y)}</span></div>`;
  }
  function wireMap(mp) {
    if (!mp) return; const im = mp.querySelector('img'), msg = mp.querySelector('.mmsg');
    const ok = () => { im.classList.add('ok'); mp.classList.remove('ld'); if (msg) msg.remove(); };
    if (im.complete && im.naturalWidth) ok(); else { im.onload = ok; im.onerror = () => { mp.classList.remove('ld'); if (msg) msg.textContent = '지도를 못 불러왔어요'; }; }
  }
  function openDlg(id, from, sp) {
    let n = byId(id); if (!n) return; if (sp != null && n.fish && GF) n = GF.atSpot(n, sp) || n; // sp = 이 낚시터 기준으로 열기 (직감 낚시)
    if (n.log && n.tn) return openDlg(n.tn, from); // 시간제 도감 품목 = 그 채집터 상세
    dlgN = n; dlgFrom = from || document.activeElement;
    const z = ZO(n.z), dl = root.querySelector('.dlg'), now = Date.now(), m = n._m, fsh = !!n.fish;
    const C = fsh ? ['#2f7fe4', 'rgba(47,127,228,.28)', '#1c4f9c'] : ['#6d4fe0', 'rgba(109,79,224,.3)', '#4a34b0'];
    const rr = fsh ? Math.max(2.6, GF.radPct(n)) : 2.6; // 낚시터는 반지름이 있으면 그만큼 (README)
    if (n.log && !n.ae && ZO(n.z).ae) { let bd = Infinity; ZO(n.z).ae.forEach(a => { const d = Math.hypot(a.x - n.x, a.y - n.y); if (d < bd) { bd = d; n.ae = a; } }); }
    const ae = n.ae;
    const aeTxt = ae ? `${esc(ae.ko)} <span style="color:var(--sub);font-weight:500">X ${fmtC(ae.x)} Y ${fmtC(ae.y)}</span>` : (z.ko === '저지 드라바니아' ? '이딜샤이어에서 이동' : '가까운 에테라이트 없음');
    const flags = x => [x.hidden ? '<span class="pl r">숨김</span>' : `<span class="pl">${x.slot}칸</span>`, x.untradable ? '<span class="pl">거래 불가</span>' : '', x.collectable ? '<span class="pl unspoiled">수집품</span>' : ''].join('');
    dl.innerHTML = `<div class="card dbox" role="dialog" aria-modal="true" aria-label="${esc(m[0].ko)} 상세">
      <button type="button" class="x" data-x aria-label="닫기">${XSV}</button>
      <div>${mapBox(z, { x: n.x, y: n.y, ae, rr, C, fsh, label: fsh ? (n.name.ko || m[0].ko) : m[0].ko })}</div>
      ${fsh ? `<div>${GF.detailHtml(n, { fav: favBig, dbell: dBell })}</div></div>` : n.log ? `<div>${logDlgHtml(n)}</div></div>` : `<div><div class="dh">${img(m[0].icon)}<div class="nm"><div class="t1"><b>${esc(m[0].ko)}</b>${jobPl(n)}${kindPl(n)}</div><div class="t2">${lvTxt(n)} · ${EXP[n.exp]}</div></div></div>
        <dl class="kv"><dt>위치</dt><dd>${esc(z.region ? z.region.ko + ' · ' : '')}${esc(z.ko)} · ${esc(n.name && n.name.ko || '')}</dd>
        <dt>좌표</dt><dd><button type="button" class="cp" data-copy data-jtip="눌러서 복사">${esc(z.ko)} ( ${fmtC(n.x)} , ${fmtC(n.y)} )</button></dd>
        <dt>에테라이트</dt><dd>${aeTxt}</dd>
        <dt>뜨는 시간</dt><dd>에오르제아 ${n.t.map(h => h + ':00').join(' · ')} · ${etUp(n.up)}씩 (현실 ${realUp(n.up)})</dd>
        <dt>지금</dt><dd class="sl" data-ds></dd>
        <dt>다음</dt><dd class="nx" data-nx></dd>
        ${n.folklore ? `<dt>필요</dt><dd>${esc(n.folklore.ko)}</dd>` : ''}
        <dt>시세</dt><dd data-price="${m[0].id}" data-pname="${esc(m[0].ko)}"><span class="fz-na">불러오는 중…</span></dd></dl>
        <ul class="its">${(n.items || []).map(x => `<li>${img(x.icon)}<div class="nmx">${esc(x.ko)}<div class="fl">${flags(x)}</div>${(x.reduce || []).map(r => `<div class="rd">정제 → ${img(r.icon, 's')}${esc(r.ko)}</div>`).join('')}</div></li>`).join('')}</ul>
        <div class="dact">${favBig(n)}${dBell(n)}</div>
        <div class="gslot" data-gaslot="${n.id}">${GA ? GA.slotHtml(n.id) : ''}</div></div></div>`}`;
    if (window.ResizeObserver) { const ro = new ResizeObserver(placeDlg); ro.observe(dl.firstChild); ro.observe(dl); } // 화면이 막 열리는 중(움직임 중)에 떠도 자리를 다시 잡음
    // 물고기: 넓은 화면에선 '자세한 정보'를 지도 아래 빈 칸으로 (오른쪽 = 낚는 법·전략 / 왼쪽 = 지도·지금·어디서·언제)
    if (fsh) { const sd = dl.querySelector('.fz-side'), lc = dl.querySelector('.map') && dl.querySelector('.map').parentElement;
      const put = () => { if (!sd || !lc || !sd.isConnected) return; const wide = !matchMedia('(max-width:900px)').matches, rc = lc.nextElementSibling; if (wide && sd.parentElement !== lc) lc.appendChild(sd); else if (!wide && rc && sd.parentElement === lc) rc.appendChild(sd); };
      put(); if (!openDlg._mq) { openDlg._mq = 1; matchMedia('(max-width:900px)').addEventListener('change', () => { const d = root.querySelector('.dlg .fz-side'); if (d) { const l = root.querySelector('.dlg .map').parentElement, w = !matchMedia('(max-width:900px)').matches; if (w && d.parentElement !== l) l.appendChild(d); else if (!w && d.parentElement === l && l.nextElementSibling) l.nextElementSibling.appendChild(d); } }); } }
    wireMap(dl.querySelector('.map'));
    host.style.zIndex = '75'; // 위쪽 메뉴(70)보다 위로
    dl.hidden = false; dl.classList.remove('in'); void dl.offsetWidth; dl.classList.add('in');
    placeDlg(); updDlg(now); fillPrice(dl);
    dl.querySelector('[data-x]').focus({ preventScroll: true });
  }
  // 가운데 맞춤을 정수 픽셀로 (반 픽셀이면 글자가 흐려지고 알약 안 글자 위아래가 어긋남)
  function placeDlg() { const dl = root && root.querySelector('.dlg'), b = dl && dl.firstChild; if (!b || dl.hidden) return; b.style.marginTop = Math.max(20, Math.round((dl.clientHeight - b.offsetHeight) / 2)) + 'px'; }
  addEventListener('resize', () => placeDlg());
  function updDlg(now) {
    if (!dlgN || !root) return; const dl = root.querySelector('.dlg'); if (!dl || dl.hidden) return;
    const s = stOf(dlgN, now), ds = dl.querySelector('[data-ds]'), nx = dl.querySelector('[data-nx]');
    if (ds) { ds.className = 'sl ' + (s.on ? 'on' : 'soon'); ds.textContent = s.none ? '현실 30일 안에는 기회가 없어요' : dlgN.fish ? (s.on ? `낚을 수 있어요 · ${dur(s.b - now)} 남음` : `${dur(s.a - now)} 뒤에 낚을 수 있어요`) : s.on ? `떠 있어요 · ${dur(s.b - now)} 남음` : `${dur(s.a - now)} 뒤에 떠요`; }
    const fw = dl.querySelector('[data-fnow]');
    if (fw) {
      fw.classList.toggle('w', !s.on);
      const t = s.none ? '현실 30일 안에는 기회가 없어요' : s.on ? '지금 낚을 수 있어요' : `${dur(s.a - now)} 뒤에 낚을 수 있어요`, u = s.none ? '' : s.on ? `${dur(s.b - now)} 남음 · 현실 ${hm(s.b)}까지` : `현실 ${hm(s.a)}부터 ${hm(s.b)}까지`;
      const b = fw.querySelector('[data-fnb]'), sm = fw.querySelector('[data-fns]'), br = fw.querySelector('[data-fnbar]');
      if (b.textContent !== t) b.textContent = t; if (sm.textContent !== u) sm.textContent = u; br.style.width = ((s.none ? 0 : s.f) * 100).toFixed(1) + '%';
    }
    const wx = dlgN.fish && dl.querySelector('[data-wx]'); if (wx) { const w = GF.wxNow(dlgN, now); if (w) { const h = GF.wxNowHtml(w); if (wx._h !== h) { wx._h = h; wx.innerHTML = h; } } }
    if (nx) { const h = (fw ? wins(dlgN, now, 3).filter(([x]) => x > now).slice(0, 2) : wins(dlgN, now, 3)).map(([a, b]) => `<span class="pl${a <= now ? ' g' : ''}">${a <= now ? '지금' : hm(a)} – ${hm(b)}</span>`).join(''); if (nx._h !== h) { nx._h = h; nx.innerHTML = h; } }
  }
  const favBig = n => `<button type="button" class="fav2${FAV.has(n.id) ? ' on' : ''}" data-fav="${n.id}" aria-pressed="${FAV.has(n.id)}">${STAR}<span>${FAV.has(n.id) ? '즐겨찾기 됨' : '즐겨찾기'}</span></button>`;
  const dBell = n => { const on = !!(GA && GA.has(n.id)); return `<button type="button" class="fav2 ga${on ? ' on' : ''}" data-gabell="${n.id}" aria-pressed="${on}">${BELL}<span>${on ? '알람 받는 중' : '알람 받기'}</span></button>`; };
  // 📍 미끼 상인 위치 (gath-fish.js 의 data-vmap 버튼) — 지도는 상세 창과 같은 mapBox · 에테라이트는 그 지도의 가장 가까운 곳
  let vFrom = null;
  function openVmap(b) {
    const z = ZO(+b.dataset.vmap), [x, y] = (b.dataset.vpos || '').split(',').map(Number), nm = b.dataset.vname || '';
    if (!z.map || !isFinite(x) || !isFinite(y)) return;
    const ae = (z.ae || []).reduce((a, e) => { const d = Math.hypot(e.x - x, e.y - y); return !a || d < a[1] ? [e, d] : a; }, null), A = ae && ae[0];
    const vl = root.querySelector('.vdlg'); vFrom = b;
    vl.innerHTML = `<div class="card dbox vbox" role="dialog" aria-modal="true" aria-label="${esc(nm)} 위치">
      <button type="button" class="x" data-vclose aria-label="닫기">${XSV}</button>
      <div class="vh">${PIN.replace('width="16" height="16"', 'width="18" height="18"')}<div><b>${esc(nm)}</b><small>${esc(z.region ? z.region.ko + ' · ' : '')}${esc(z.ko)} · X ${fmtC(x)} Y ${fmtC(y)}</small><small>${A ? `에테라이트 ${esc(A.ko)} · X ${fmtC(A.x)} Y ${fmtC(A.y)}` : '이 지도엔 에테라이트가 없어요'}</small></div></div>
      ${mapBox(z, { x, y, ae: A, C: ['#d9822b', 'rgba(217,130,43,.3)', '#8a4a0c'], label: nm })}</div>`;
    wireMap(vl.querySelector('.map'));
    vl.hidden = false; vl.classList.remove('in'); void vl.offsetWidth; vl.classList.add('in');
    const bx = vl.firstChild; bx.style.marginTop = Math.max(20, Math.round((vl.clientHeight - bx.offsetHeight) / 2)) + 'px';
    vl.querySelector('[data-vclose]').focus({ preventScroll: true });
  }
  const vOpen = () => { const v = root && root.querySelector('.vdlg'); return !!(v && !v.hidden); };
  function closeVmap() {
    const vl = root && root.querySelector('.vdlg'); if (!vl || vl.hidden) return;
    vl.hidden = true; vl.innerHTML = '';
    if (vFrom && vFrom.isConnected) try { vFrom.focus({ preventScroll: true }); } catch (e) {}
  }
  function closeDlg() {
    closeVmap();
    const dl = root && root.querySelector('.dlg'); if (!dl || dl.hidden) return;
    dl.hidden = true; dl.innerHTML = ''; dlgN = null; host.style.zIndex = '';
    if (dlgFrom && dlgFrom.isConnected) try { dlgFrom.focus({ preventScroll: true }); } catch (e) {}
  }
  function copy(t) {
    const done = () => toast('좌표를 복사했어요');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, () => fb());
    else fb();
    function fb() { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('복사하지 못했어요'); } a.remove(); }
  }

  /* ---------- 이벤트 ---------- */
  let qT = 0;
  // 칩·스위치: 다시 그려도 눌린 느낌이 남도록 새 요소에 짧은 움직임을 입힘
  function sel4(el) { let q = el.tagName.toLowerCase(); for (const at of el.attributes) if (at.name.startsWith('data-')) q += `[${at.name}="${CSS.escape(at.value)}"]`; return q; }
  function bindMotion() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    root.addEventListener('click', e => {
      const ch = e.target.closest('.ch'), sw = e.target.closest('.fz-sw,[role="switch"]');
      const el = sw || ch; if (!el || !el.attributes.length) return;
      const q = sel4(el); if (q === el.tagName.toLowerCase()) return;
      const k0 = sw && sw.querySelector('.gsw'), was = k0 ? k0.classList.contains('on') : el.classList.contains('on');
      requestAnimationFrame(() => {
        const n = [...root.querySelectorAll(q)].find(x => x.getClientRects().length); if (!n) return;
        const ease = 'cubic-bezier(.3,.9,.3,1)';
        if (sw) {
          const g = n.querySelector('.gsw'), kn = g && g.querySelector('i'); if (!g || !kn) return;
          const on = g.classList.contains('on'); if (on === was) return;
          kn.animate([{ transform: `translateX(${was ? 18 : 0}px)` }, { transform: `translateX(${on ? 18 : 0}px)` }], { duration: 240, easing: ease });
          g.animate([{ backgroundColor: was ? '#6d4fe0' : '#d6d2e3' }, { backgroundColor: getComputedStyle(g).backgroundColor }], { duration: 240, easing: 'ease' });
        } else {
          n.animate([{ transform: 'scale(.88)' }, { transform: 'scale(1.04)', offset: .6 }, { transform: 'scale(1)' }], { duration: 260, easing: ease });
          if (n.classList.contains('on') && !was) n.animate([{ backgroundColor: 'rgba(255,255,255,0)', boxShadow: '0 0 0 0 #0000' }, { backgroundColor: getComputedStyle(n).backgroundColor, boxShadow: getComputedStyle(n).boxShadow }], { duration: 220, easing: 'ease' });
        }
      });
    }, true);
  }
  function bind() {
    bindMotion();
    root.addEventListener('click', e => {
      const t = e.target;
      const tb = t.closest('.seg [data-tab]');
      if (tb) { setTab(tb.dataset.tab); return; }
      const os = t.closest('.seg [data-osub]'); if (os) { setOSub(os.dataset.osub); return; }
      const fv = t.closest('[data-fav]'); if (fv) { e.stopPropagation(); setFav(fv.dataset.fav); return; }
      const sa = t.closest('[data-sact]'); if (sa) { e.stopPropagation(); selAct(sa.dataset.sact); return; }
      const sb = t.closest('[data-sel],[data-selall]'); if (sb) { e.stopPropagation(); selClick(sb, e.shiftKey); return; }
      const gb = t.closest('[data-gabell]'); if (gb) { e.stopPropagation(); if (gb.hasAttribute('data-gaall')) bellAll(gb.dataset.gaall); else setBell(gb.dataset.gabell); return; }
      if (t.closest('[data-gaocean]')) { setTab('ocean'); return; } // 내 알람: 먼바다 낚시 출항 알람
      const gi = t.closest('[data-gaintu]'); if (gi) { closeDlg(); show({ tab: 'intu', fish: +gi.dataset.gaintu }); return; } // 직감 낚시: 낚시 상세 단추 · 내 알람
      const go = t.closest('[data-gaopen]'); if (go) { if (D) openDlg(go.dataset.gaopen, go); return; }
      if (t.closest('[data-ga]')) return; // 알람 설정 조각은 gath-alarm.js 가 처리
      const ldn = t.closest('[data-ldn]'); if (ldn) { e.stopPropagation(); if (GL) { const id = +ldn.dataset.ldn, on = !GL.isDone(id); GL.setDone(id, on); toast(on ? '채집함으로 표시했어요' : '채집함 표시를 지웠어요'); } return; }
      const lj = t.closest('[data-lj]'); if (lj) { if (F.lj !== lj.dataset.lj) { F.lj = lj.dataset.lj; saveF(); selClear(true); draw(true); } const f = body.querySelector(`[data-lj="${F.lj}"]`); if (f) f.focus({ preventScroll: true }); return; }
      const lg = t.closest('[data-lgf]');
      if (lg) { const k = lg.dataset.lgf; selClear(true); if (k === 'gm') F.lgm = lg.dataset.v; else if (k === 'x') { F.gx = togX(F.gx, +lg.dataset.v); F.gnz = ''; } else if (k === 'gc') F.gc = !F.gc; else if (k === 'ac') F.ac = !F.ac; else if (k === 'go') F.go = !F.go; saveF(); const y = host.scrollTop; draw(false); host.scrollTop = y; const f = body.querySelector(k === 'gc' || k === 'go' || k === 'ac' ? `[data-lgf="${k}"]` : `[data-lgf="${k}"][data-v="${lg.dataset.v}"]`); if (f) f.focus({ preventScroll: true }); return; }
      if (t.closest('[data-glretry]')) { glErr = null; draw(); return; }
      const lvb = t.closest('[data-lv]'); if (lvb) { if (F.lv !== lvb.dataset.lv) { F.lv = lvb.dataset.lv; saveF(); selClear(true); draw(true); } const f = body.querySelector(`[data-lv="${F.lv}"]`); if (f) f.focus({ preventScroll: true }); return; }
      const bkk = t.closest('[data-bkk]'); if (bkk) { if (F.lbk !== bkk.dataset.bkk) { F.lbk = bkk.dataset.bkk; F.lpg = 1; saveF(); draw(false); } const f = body.querySelector(`[data-bkk="${F.lbk}"]`); if (f) f.focus({ preventScroll: true }); return; }
      const bkp = t.closest('[data-bkp]'); if (bkp) { if (!bkp.disabled && +bkp.dataset.bkp !== F.lpg) { F.lpg = +bkp.dataset.bkp; saveF(); const y = host.scrollTop; draw(false); host.scrollTop = y; const g = body.querySelector('.fb-g'); if (g && !RM) g.animate([{ opacity: .3, transform: 'translateX(8px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.22,.8,.3,1)' }); } const f = body.querySelector(`.fb-p[data-bkp="${F.lpg}"]`); if (f) f.focus({ preventScroll: true }); return; }
      const ck = t.closest('[data-fck]'); if (ck) { e.stopPropagation(); if (GF) { const id = +ck.dataset.fck, on = !GF.isCaught(id); GF.setCaught(id, on); toast(on ? '잡았다고 표시했어요' : '잡은 표시를 지웠어요'); } return; }
      const lf = t.closest('[data-lf]');
      if (lf) { const k = lf.dataset.lf; selClear(true); if (k === 'x') { F.lx = togX(F.lx, +lf.dataset.v); F.lnz = ''; } else if (k === 'lim') F.ll = !F.ll; else if (k === 'big') F.lb = !F.lb; else if (k === 'sc') F.lc = !F.lc; else if (k === 'co') F.lo = !F.lo; saveF(); const y = host.scrollTop; draw(false); host.scrollTop = y; const f = body.querySelector(k === 'x' ? `[data-lf="x"][data-v="${lf.dataset.v}"]` : `[data-lf="${k}"]`); if (f) f.focus({ preventScroll: true }); return; }
      const fo = t.closest('[data-fopen]'); if (fo) { if (GF && GF.ready()) openDlg(GF.FID + +fo.dataset.fopen, fo); return; }
      if (t.closest('[data-gcretry]')) { gcErr = null; draw(); return; }
      if (t.closest('[data-goretry]')) { goErr = null; draw(); return; }
      if (t.closest('[data-giretry]')) { giErr = null; if (!GA) gaErr = null; draw(); return; }
      if (t.closest('[data-gdretry]')) { gdErr = null; draw(); return; }
      if (t.closest('[data-gwretry]')) { gwErr = null; draw(); return; }
      if (t.closest('[data-tmretry]')) { tmErr = null; draw(); return; }
      if (t.closest('[data-gfretry]')) { gfErr = null; draw(); loadGF().then(() => draw(true), () => draw()); return; }
      const fb = t.closest('[data-f]');
      if (fb && fb.dataset.f === 'exp') {
        const v = +fb.dataset.v;
        F.exp = togX(F.exp, v);
        saveF(); fb.parentNode.querySelectorAll('.ch').forEach(b => { const x = +b.dataset.v, on = x < 0 ? !F.exp.length : F.exp.includes(x); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
        draw(true); return;
      }
      if (fb) { const k = fb.dataset.f; F[k] = fb.dataset.v; saveF(); if (k === 'job') { const kg = root.querySelector('[data-kindg]'); if (kg) kg.hidden = F.job === 'fsh'; } fb.parentNode.querySelectorAll('.ch').forEach(b => { const on = b === fb; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); draw(true); return; }
      const tmb = t.closest('[data-tm]'); if (tmb) { F.tm = tmb.dataset.tm; saveF(); draw(true); return; }
      const tzt = t.closest('[data-tzt]'); if (tzt) { const z = tzt.dataset.tzt, i = F.tcz.map(String).indexOf(z); if (i >= 0) F.tcz.splice(i, 1); else F.tcz.push(z); saveF(); const y = host.scrollTop; draw(false); host.scrollTop = y; return; }
      if (t.closest('[data-tzall]')) { const zs = [...body.querySelectorAll('[data-tzt]')].map(b => b.dataset.tzt); F.tcz = F.tcz.length ? [] : zs; saveF(); const y = host.scrollTop; draw(false); host.scrollTop = y; return; }
      if (t.closest('[data-more]')) { soonAll = true; const y = host.scrollTop; draw(false); host.scrollTop = y; return; }
      if (t.closest('[data-retry]')) { dErr = null; draw(); load().then(() => draw(true), () => draw()); return; }
      if (t.closest('[data-nvopen]')) { nvSheet(true); return; }
      if (t.closest('[data-nvclose]')) { nvSheet(false); return; }
      const nm = t.closest('[data-nvm]'); if (nm) { const was = F.nvm; F.nvm = nm.dataset.nvm; saveF(); nm.parentNode.querySelectorAll('[data-nvm]').forEach(b => { const on = b === nm; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
        if (was !== F.nvm) { const k = nvKey(); // 모드를 바꾸면 지금 보던 지역에 바로 적용: 바로 가기 → 이 지역만 보기 = 그 지역만 남김 · 반대 = 전체로 풀고 그 지역으로 이동
          if (F.nvm === 'only') { const z = (body.querySelector('.nav .nvzn.on') || {}).dataset; if (z && z.nvz && (!k || !F[k])) setNz('z:' + z.nvz); }
          else if (k && F[k]) { const v = F[k]; F[k] = ''; saveF(); draw(false); if (v[0] === 'z') goZone(v.slice(2), 3); } }
        return; }
      const ntg = t.closest('[data-nvtog]');
      if (ntg) { const k = nvKey(), rg = ntg.dataset.nvtog, li = ntg.closest('.nvr'), on = !li.classList.contains('open'); if (NVX[k]) { if (on) NVX[k].add(rg); else NVX[k].delete(rg); } li.classList.toggle('open', on); ntg.setAttribute('aria-expanded', on); ntg.setAttribute('aria-label', `${rg} ${on ? '접기' : '펼치기'}`); return; }
      const nzb = t.closest('[data-nz]'); if (nzb) { setNz(nzb.dataset.nz); return; }
      const nrg = t.closest('[data-nvreg]');
      if (nrg) {
        const rg = nrg.dataset.nvreg, li = nrg.closest('.nvr');
        if (F.nvm === 'only') { setNz('r:' + rg); return; }
        const k = nvKey(); if (NVX[k]) NVX[k].add(rg); li.classList.add('open'); li.querySelector('.nvch').setAttribute('aria-expanded', true);
        const f = li.querySelector('[data-nvz]'); if (f) { if (nvOpen) nvSheet(false); goZone(f.dataset.nvz); } return;
      }
      const nzz = t.closest('[data-nvz]');
      if (nzz) { if (F.nvm === 'only') { setNz('z:' + nzz.dataset.nvz); return; } if (nvOpen) nvSheet(false); goZone(nzz.dataset.nvz); return; }
      const mg = t.closest('[data-mkgo]'); if (mg) { goMarket(mg.dataset.mkgo, mg.dataset.pname); return; }
      const vm = t.closest('[data-vmap]'); if (vm) { e.stopPropagation(); openVmap(vm); return; }
      if (t.closest('[data-vclose]') || t.classList.contains('vdlg')) { closeVmap(); return; }
      if (t.closest('[data-x]') || t.classList.contains('dlg')) { closeDlg(); return; }
      if (t.closest('[data-copy]')) { const z = ZO(dlgN.z); copy(`${z.ko} ( ${fmtC(dlgN.x)} , ${fmtC(dlgN.y)} )`); return; }
      const sk = t.closest('[data-sk]'); if (sk) { const k = sk.dataset.sk, a = lgView() ? ['gsk', 'gsd'] : ['sk', 'sd']; if (F[a[0]] === k) F[a[1]] = -(F[a[1]] || 1); else { F[a[0]] = k; F[a[1]] = 1; } saveF(); const y = host.scrollTop; if (!resort(Date.now())) draw(false); host.scrollTop = y; const nb = body.querySelector(`[data-sk="${k}"]`); if (nb) try { nb.focus({ preventScroll: true }); } catch (er) {} return; }
      const rw = t.closest('.gi'); if (rw) openDlg(rw.dataset.id, rw);
    });
    root.addEventListener('keydown', e => {
      if (e.key === 'Escape' && nvOpen) { e.preventDefault(); e.stopPropagation(); nvSheet(false); return; }
      if (e.key === 'Escape' && vOpen()) { e.preventDefault(); e.stopPropagation(); closeVmap(); return; }
      if (e.key === 'Tab' && vOpen()) { const f = [...root.querySelectorAll('.vdlg button')]; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } return; }
      if (e.key === 'Escape' && dlgN) { e.preventDefault(); e.stopPropagation(); closeDlg(); return; }
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.gi')) { e.preventDefault(); openDlg(e.target.dataset.id, e.target); }
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.fz-c') && GF) { e.preventDefault(); openDlg(GF.FID + +e.target.dataset.fopen, e.target); }
      if (e.key === 'Tab' && dlgN) { const f = [...root.querySelectorAll('.dlg button')]; if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    });
    const q = root.querySelector('.q input');
    q.addEventListener('input', () => { clearTimeout(qT); qT = setTimeout(() => { F.q = q.value; saveF(); selClear(true); draw(false); }, 160); });
    // 낚시 도감 검색칸 (다시 그려도 커서 자리 유지)
    root.addEventListener('input', e => { const x = e.target; if (!x.matches || !x.matches('[data-gq]')) return; clearTimeout(qT); qT = setTimeout(() => { F.gq = x.value; F.gnz = ''; saveF(); selClear(true); const p = x.selectionStart; draw(false); const n = body.querySelector('[data-gq]'); if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(p, p); } catch (er) {} } }, 200); });
    root.addEventListener('input', e => { const x = e.target; if (!x.matches || !x.matches('[data-lq]')) return; clearTimeout(qT); qT = setTimeout(() => { F.lq = x.value; saveF(); const p = x.selectionStart; draw(false); const n = body.querySelector('[data-lq]'); if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(p, p); } catch (er) {} } }, 200); });
    host.addEventListener('scroll', () => { if (!spyR && (F.tab === 'all' || F.tab === 'log')) spyR = requestAnimationFrame(spy); }, { passive: true });
    if (window.ResizeObserver) { const ro = new ResizeObserver(() => placeInd(false)); root.querySelectorAll('.seg button').forEach(b => ro.observe(b)); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => placeInd(false));
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && dlgN && host && !host.hidden && !root.contains(e.target)) { if (vOpen()) closeVmap(); else closeDlg(); } });

  /* ---------- 💰 시세 (상세 창에서만 · 장터 코드를 그대로 씀: market.js 의 기준 서버 설정 + market-price.js 시세 받기) ---------- */
  // 거래 가능 여부 = 장터 품목 목록(track/items.json)에 있는지 · 한 번 받은 시세는 5분 동안 다시 안 받음 (장터와 같음)
  let mkP = null, trP = null; const PRC = new Map();
  function loadMK() {
    if (window.JamMarket) return Promise.resolve(window.JamMarket);
    return mkP || (mkP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './market.js?v=' + VER; s.onload = () => window.JamMarket ? ok(window.JamMarket) : no(new Error('market')); s.onerror = () => { mkP = null; no(new Error('market')); }; document.head.appendChild(s); }));
  }
  function priceOf(id) {
    const c = PRC.get(id); if (c && Date.now() - c.at < 5 * 60e3) return c.q;
    const q = loadMK().then(M => Promise.all([M, M.loadMeta(), M.mod('price'), trP || (trP = M.getJSON('track/items.json').then(l => new Set(l.map(x => +x[0]))).catch(e => { trP = null; throw e; }))]))
      .then(([M, meta, P, T]) => {
        if (!T.has(+id)) return { st: 'ut' };
        return P.quote(+id, meta).then(R => {
          const S = M.settings(), w = S.server && S.server !== 'dc' ? (R.worlds || []).find(x => x.key === S.server) : null;
          const sold = w ? w.sold : R.sold, min = w ? w.min : R.best && R.best.min, v = sold != null ? sold : min;
          return v == null ? { st: 'none' } : { st: 'ok', v, sub: `${sold != null ? '최근 14일 판매 중간값' : '지금 제일 싼 매물'} · ${w ? w.name : '통합'}` };
        });
      });
    PRC.set(id, { at: Date.now(), q }); q.catch(() => PRC.delete(id));
    return q;
  }
  function fillPrice(scope) {
    const el = scope && scope.querySelector('[data-price]'); if (!el) return;
    const id = +el.dataset.price, nm = el.dataset.pname || '';
    const link = !(window.JamAuth && window.JamAuth.active && window.JamAuth.can && window.JamAuth.can('market.price') === 'h');
    priceOf(id).then(r => {
      if (!el.isConnected) return;
      el.innerHTML = r.st === 'ut' ? '<span class="fz-na">거래 불가</span>' : r.st === 'none' ? '<span class="fz-na">—</span><span class="tsub"> 최근 거래가 없어요</span>'
        : link ? `<button type="button" class="prc" data-mkgo="${id}" data-pname="${esc(nm)}" data-jtip="장터에서 자세히 보기"><b>${Math.round(r.v).toLocaleString('ko-KR')}길</b><small>${esc(r.sub)}</small></button>`
        : `<span class="prc"><b>${Math.round(r.v).toLocaleString('ko-KR')}길</b><small>${esc(r.sub)}</small></span>`;
    }, () => { if (el.isConnected) el.innerHTML = '<span class="fz-na">시세를 못 불러왔어요</span>'; });
  }
  function goMarket(id, nm) {
    loadMK().then(M => { M.go('price', { id: +id, n: nm }); closeDlg(); if (window.JamHub && window.JamHub.go) window.JamHub.go('market'); }, () => toast('장터를 못 열었어요'));
  }

  /* ---------- 🔔 알람 (gath-alarm.js · hub.js 가 받아 둠) ---------- */
  let GA = window.JamGathAlarm || null, gaErr = null, gaP = null, pendId = null;
  const acN = () => GA ? GA.count() : 0;
  function loadGA() {
    if (GA) return Promise.resolve(GA);
    const H = window.JamHub && window.JamHub.gathAlarm;
    return gaP || (gaP = (H ? H() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = './gath-alarm.js?v=' + VER; s.onload = () => ok(window.JamGathAlarm); s.onerror = () => no(new Error('알람 코드를 못 받았어요')); document.head.appendChild(s); }))
      .then(a => { GA = a; gaErr = null; if (D) GA.setData(D); return a; }, e => { gaErr = e; gaP = null; throw e; }));
  }
  function setBell(id) {
    const n = byId(id); if (!GA || !n) return;
    const on = GA.toggle(n, Z);
    toast(on ? '알람을 걸었어요 · 오른쪽 위 🔔 에서 바꿀 수 있어요' : '알람을 지웠어요');
  }
  // 💎 크리스탈 루트 「이 루트 시간 전부 알람」: 아직 안 건 곳만 걸기 · 모두 걸려 있으면 전부 지우기 (장터 채집 탭과 같은 방식)
  function bellAll(ids) {
    if (!GA) return;
    const L = String(ids || '').split(',').map(byId).filter(n => n && n.t);
    if (!L.length) return;
    const todo = L.filter(n => !GA.has(n.id));
    if (!todo.length) { L.forEach((n, i) => GA.remove(n.id, i < L.length - 1)); toast(`${L.length}곳 알람을 지웠어요`); return; }
    GA.addMany(todo);
    toast(todo.length > 1 ? `${todo.length}곳에 알람을 걸었어요` : '알람을 걸었어요');
  }
  // 알람이 바뀌면: 🔔 버튼 · 탭 숫자 · 내 알람 탭 · 상세 창 설정
  function syncAlarm() {
    if (!root || !root.isConnected || !GA) return;
    if (GC && GC.syncAlarm) GC.syncAlarm(); // 크리스탈 루트 버튼은 gath-crystal.js 가 맞춤
    if (GD && GD.syncAlarm) GD.syncAlarm(); // 암흑물질 버튼은 gath-dmc.js 가 맞춤
    if (GO && GO.syncAlarm) GO.syncAlarm(); // 먼바다 낚시 출항 알람 버튼은 gath-ocean.js 가 맞춤
    if (GW) GW.syncAlarm(); // 날씨 알람 버튼은 gath-wx.js 가 맞춤
    if (GI) GI.syncAlarm(); // 직감 낚시 도착 알람 단추는 gath-intu.js 가 맞춤
    selBar();
    root.querySelectorAll('[data-gabell]').forEach(b => {
      if (b.closest('.jgc,.jgd,.jgo,.sbar')) return;
      const a = GA.get(b.dataset.gabell), on = !!a; b.setAttribute('aria-pressed', on);
      if (b.classList.contains('star')) { b.classList.toggle('on', on && a.on); b.classList.toggle('pz', on && !a.on); b.setAttribute('data-jtip', on ? '알람 지우기' : '알람 걸기'); }
      else { b.classList.toggle('on', on); b.lastChild.textContent = on ? '알람 받는 중' : '알람 받기'; }
    });
    const c = root.querySelector('[data-ac]'); if (c) { c.textContent = acN(); c.hidden = !acN(); }
    if (F.tab === 'alarm') GA.render(body, GA.tabHtml());
    const sl = root.querySelector('[data-gaslot]'); if (sl) GA.render(sl, GA.slotHtml(+sl.dataset.gaslot));
  }
  addEventListener('jam:gath-alarm', syncAlarm);
  // 다른 화면(말풍선 「지도 보기」 · 장터)에서 열어 달라고 한 것
  function show(o) {
    if (!o || !root) return;
    if (o.fish) { giSel = +o.fish; if (GI && F.tab === 'intu') GI.pick(giSel); }
    if (o.tab) setTab(o.tab);
    if (o.id) { if (canOpen(o.id)) openDlg(o.id); else pendId = o.id; }
  }
  const canOpen = id => +id >= FID ? !!(GF && GF.ready()) : !!D;
  function openPend() { if (pendId != null && canOpen(pendId)) { const i = pendId; pendId = null; openDlg(i); } }

  /* ---------- 🎣 낚시 (gath-fish.js · fish.json) ---------- */
  let GF = window.JamGathFish || null, gfErr = null, gfP = null;
  function loadGF() {
    if (GF && GF.ready()) return Promise.resolve(GF);
    return gfP || (gfP = (GF ? Promise.resolve(GF) : new Promise((ok, no) => { const s = document.createElement('script'); s.src = './gath-fish.js?v=' + VER; s.onload = () => ok(window.JamGathFish); s.onerror = () => no(new Error('낚시 코드를 못 받았어요')); document.head.appendChild(s); }))
      .then(g => { GF = g; return g.load(); }).then(() => { gfErr = null; return GF; }, e => { gfErr = e; gfP = null; throw e; }));
  }
  // 잡음 표시가 바뀌면: 체크 칸 · 목록(잡은 것은 빠짐) · 도감
  addEventListener('jam:gath-caught', () => {
    if (bulkCk || !root || !root.isConnected || !GF) return;
    root.querySelectorAll('.dlg [data-fck]').forEach(b => { const on = !!GF.isCaught(b.dataset.fck); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); const sp = b.querySelector('span'); if (sp) sp.textContent = on ? '잡았어요' : '잡았으면 체크'; });
    if (ckInPlace()) return;
    if (F.tab !== 'alarm' && F.tab !== 'ocean' && F.tab !== 'intu') { const y = host.scrollTop; draw(false); host.scrollTop = y; } // 먼바다는 도감 띠만 제자리에서 고침 (gath-ocean.js syncDex)
  });
  // 낚시 도감(줄이 수천 개)은 다시 그리지 않고 바뀐 줄만 고침 · 지금 보기에 안 맞는 줄은 뺌 · 진행 막대만 새로
  function ckInPlace() {
    if (F.tab === 'log' && F.lj === 'fsh' && F.lv === 'book' && GF && body.querySelector('.fb-g')) {
      const y = host.scrollTop; draw(false); host.scrollTop = y; return true;
    }
    if (F.tab !== 'log' || lgView() || !GF || !GF.ready() || !body.querySelector('.gi')) return false;
    const keep = on => F.lo ? on : F.lc || !on;
    body.querySelectorAll('.gi [data-fck]').forEach(b => {
      const on = !!GF.isCaught(b.dataset.fck), r = b.closest('.gi'); if (b.classList.contains('on') === on) return;
      if (!keep(on)) { SEL.delete(r.dataset.id); r.remove(); return; }
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('data-jtip', on ? '잡은 표시 지우기' : '잡았으면 눌러 주세요'); r.classList.toggle('got', on);
    });
    if (!body.querySelector('.gi')) return false;
    const pg = body.querySelector('.fz-pg'); if (pg) pg.outerHTML = GF.progHtml({ x: F.lx });
    selSync(); return true;
  }
  /* ---------- 📖 도감 광부 · 원예가 (gath-log.js · log.json) — 도감 탭에서 처음 열 때만 받음 ---------- */
  let GL = window.JamGathLog || null, glErr = null, glP = null;
  function loadGL() {
    if (GL && GL.ready()) return Promise.resolve(GL);
    return glP || (glP = load().then(() => GL || new Promise((ok, no) => { const s = document.createElement('script'); s.src = './gath-log.js?v=' + VER; s.onload = () => window.JamGathLog ? ok(window.JamGathLog) : no(new Error('도감 코드를 못 받았어요')); s.onerror = () => no(new Error('도감 코드를 못 받았어요')); document.head.appendChild(s); }))
      .then(g => { GL = g; return g.load(VER, id => byId(id)); }).then(() => { glErr = null; return GL; }, e => { glErr = e; glP = null; throw e; }));
  }
  // 채집함 표시가 바뀌면: 상세 창 단추 · 도감 다시 그림(완료한 것은 빠짐)
  addEventListener('jam:gath-logdone', () => {
    if (bulkCk || !root || !root.isConnected || !GL) return;
    root.querySelectorAll('.dlg [data-ldn]').forEach(b => { const on = GL.isDone(b.dataset.ldn); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); const sp = b.querySelector('span'); if (sp) sp.textContent = on ? '채집함' : '캤으면 체크'; });
    if (lgView() || F.tab === 'fav') { const y = host.scrollTop; draw(false); host.scrollTop = y; }
  });

  /* ---------- 💎 크리스탈 루트 (gath-crystal.js · crystal.json) ---------- */
  let GC = window.JamGathCrystal || null, gcErr = null, gcP = null, gcK = '';
  function loadGC() {
    if (GC) return Promise.resolve(GC);
    return gcP || (gcP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './gath-crystal.js?v=' + VER; s.onload = () => window.JamGathCrystal ? ok(window.JamGathCrystal) : no(new Error('크리스탈 루트 코드를 못 받았어요')); s.onerror = () => no(new Error('크리스탈 루트 코드를 못 받았어요')); document.head.appendChild(s); })
      .then(g => { GC = g; gcErr = null; return g; }, e => { gcErr = e; gcP = null; throw e; }));
  }
  // 이미 붙어 있으면 그대로 둠 (펼친 지도 유지) · 채집터 데이터가 막 왔으면 다시 붙여서 「지도에서 보기」가 상세 창을 열게
  function drawCry(anim) {
    if (!GC) {
      body.innerHTML = gcErr ? `<div class="card emp"><b>크리스탈 루트를 못 불러왔어요</b>${esc(gcErr.message)}<br><button type="button" class="more" data-gcretry>다시 시도</button></div>` : '<div class="card emp">크리스탈 루트 불러오는 중…</div>';
      if (!gcErr) loadGC().then(() => { if (F.tab === 'crystal') draw(true); }, () => { if (F.tab === 'crystal') draw(false); });
      return;
    }
    const k = D ? 'd' : 'n', el = body.firstElementChild;
    if (!anim && gcK === k && el && el.classList.contains('jgc')) return;
    gcK = k;
    GC.mount(body, { ICO, openNode: id => openDlg(id), nodes: N, zones: Z, mapUrl: MAPURL, alarm: id => GA ? GA.get(id) : null });
    if (anim && !RM) { body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); }
  }
  /* ---------- 🌑 암흑물질 (gath-dmc.js · darkmatter.json) ---------- */
  let GD = window.JamGathDmc || null, gdErr = null, gdP = null, gdK = '';
  function loadGD() {
    if (GD) return Promise.resolve(GD);
    return gdP || (gdP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './gath-dmc.js?v=' + VER; s.onload = () => window.JamGathDmc ? ok(window.JamGathDmc) : no(new Error('암흑물질 코드를 못 받았어요')); s.onerror = () => no(new Error('암흑물질 코드를 못 받았어요')); document.head.appendChild(s); })
      .then(g => { GD = g; gdErr = null; return g; }, e => { gdErr = e; gdP = null; throw e; }));
  }
  // 이미 붙어 있으면 그대로 둠 (펼친 지도 유지) · 채집터 데이터 · 알람 엔진이 막 왔으면 다시 붙여서 🔔 버튼이 나오게
  function drawDmc(anim) {
    if (!GD) {
      body.innerHTML = gdErr ? `<div class="card emp"><b>암흑물질을 못 불러왔어요</b>${esc(gdErr.message)}<br><button type="button" class="more" data-gdretry>다시 시도</button></div>` : '<div class="card emp">암흑물질 불러오는 중…</div>';
      if (!gdErr) loadGD().then(() => { if (F.tab === 'dmc') draw(true); }, () => { if (F.tab === 'dmc') draw(false); });
      return;
    }
    const k = (D ? 'd' : 'n') + (GA ? 'a' : 'n'), el = body.firstElementChild;
    if (!anim && gdK === k && el && el.classList.contains('jgd')) return;
    gdK = k;
    GD.mount(body, { ICO, nodes: N, mapUrl: MAPURL, alarm: id => GA ? GA.get(id) : null });
    if (anim && !RM) { body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); }
  }
  /* ---------- 🚢 먼바다 낚시 (gath-ocean.js · ocean.json) ---------- */
  let GO = window.JamGathOcean || null, goErr = null, goP = null, goK = '';
  function loadGO() {
    if (GO) return Promise.resolve(GO);
    return goP || (goP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './gath-ocean.js?v=' + VER; s.onload = () => window.JamGathOcean ? ok(window.JamGathOcean) : no(new Error('먼바다 낚시 코드를 못 받았어요')); s.onerror = () => no(new Error('먼바다 낚시 코드를 못 받았어요')); document.head.appendChild(s); })
      .then(g => { GO = g; goErr = null; return g; }, e => { goErr = e; goP = null; throw e; }));
  }
  // 이미 붙어 있으면 그대로 둠 (고른 배 유지) · 알람 엔진이 막 왔으면 다시 붙여서 🔔 버튼이 나오게
  // 🗺️ 보물지도: tmap.js 를 처음 열 때 받아서 .bd 안에 통째로 붙임 (보물지도 아이콘 → 채집 도우미 탭)
  let TM = window.JamTmap || null, tmErr = null, tmP = null;
  function loadTM() {
    if (TM) return Promise.resolve(TM);
    return tmP || (tmP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './tmap.js?v=' + VER; s.onload = () => window.JamTmap ? ok(window.JamTmap) : no(new Error('보물지도 코드를 못 받았어요')); s.onerror = () => no(new Error('보물지도 코드를 못 받았어요')); document.head.appendChild(s); })
      .then(g => { TM = g; tmErr = null; return g; }, e => { tmErr = e; tmP = null; throw e; }));
  }
  function drawTm(anim) {
    if (window.JamAuth && window.JamAuth.ready && window.JamAuth.can('tmap') === 'h') { body.innerHTML = '<div class="card emp"><b>보물지도를 볼 권한이 없어요</b></div>'; return; }
    if (!TM) {
      body.innerHTML = tmErr ? `<div class="card emp"><b>보물지도를 못 불러왔어요</b>${esc(tmErr.message)}<br><button type="button" class="more" data-tmretry>다시 시도</button></div>` : '<div class="card emp">보물지도 불러오는 중…</div>';
      if (!tmErr) loadTM().then(() => { if (F.tab === 'tmap') draw(true); }, () => { if (F.tab === 'tmap') draw(false); });
      return;
    }
    const el = body.firstElementChild;
    if (!anim && el && el.classList.contains('jtm')) return;
    TM.mount(body, { emb: 1 });
    if (anim && !RM) { body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); }
  }
  /* ---------- 🌦️ 날씨 (gath-wx.js · weather.json) ---------- */
  let GW = window.JamGathWx || null, gwErr = null, gwP = null, gwK = '';
  function loadGW() {
    if (GW) return Promise.resolve(GW);
    return gwP || (gwP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './gath-wx.js?v=' + VER; s.onload = () => window.JamGathWx ? ok(window.JamGathWx) : no(new Error('날씨 코드를 못 받았어요')); s.onerror = () => no(new Error('날씨 코드를 못 받았어요')); document.head.appendChild(s); })
      .then(g => { GW = g; gwErr = null; return g; }, e => { gwErr = e; gwP = null; throw e; }));
  }
  // 이미 붙어 있으면 그대로 둠 (고른 조건 유지) · 알람 엔진(날씨 계산)이 막 왔으면 다시 붙임
  function drawWx(anim) {
    if (window.JamAuth && window.JamAuth.ready && window.JamAuth.can('gath.wx') === 'h') { body.innerHTML = '<div class="card emp"><b>날씨를 볼 권한이 없어요</b></div>'; return; }
    if (!GW) {
      body.innerHTML = gwErr ? `<div class="card emp"><b>날씨를 못 불러왔어요</b>${esc(gwErr.message)}<br><button type="button" class="more" data-gwretry>다시 시도</button></div>` : '<div class="card emp">날씨 불러오는 중…</div>';
      if (!gwErr) loadGW().then(() => { if (F.tab === 'wx') draw(true); }, () => { if (F.tab === 'wx') draw(false); });
      return;
    }
    const k = GA ? 'a' : 'n', el = body.firstElementChild;
    if (!anim && gwK === k && el && el.classList.contains('jgw')) return;
    gwK = k;
    GW.mount(body, { ICO, ga: () => GA, mapUrl: MAPURL, toast });
    const sg = root.querySelector('.seg'), so = sg && sg.querySelector('.on'); if (so && sg.scrollWidth > sg.clientWidth) sg.scrollLeft = so.offsetLeft; // 다른 화면에서 바로 열면 맨 끝 탭이 가려지지 않게
    if (anim && !RM) { body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); }
  }
  addEventListener('jam:wxq', () => closeDlg()); // 물고기 상세에서 「날씨」로 넘어가면 상세 창을 닫음
  // 물고기 날씨 자료를 고쳤을 때: 이미 걸어 둔 알람도 새 조건으로
  const fixFish = () => { if (GA && GF && GF.ready()) GA.refreshFish(id => { const e = GF.byId(id); return e && e.gaSnap ? e.gaSnap() : null; }); };
  function drawOce(anim) {
    if (!GO) {
      body.innerHTML = goErr ? `<div class="card emp"><b>먼바다 낚시를 못 불러왔어요</b>${esc(goErr.message)}<br><button type="button" class="more" data-goretry>다시 시도</button></div>` : '<div class="card emp">먼바다 낚시 불러오는 중…</div>';
      if (!goErr) loadGO().then(() => { if (F.tab === 'ocean') draw(true); }, () => { if (F.tab === 'ocean') draw(false); });
      return;
    }
    const k = GA ? 'a' : 'n', el = body.firstElementChild;
    if (!anim && goK === k && el && el.classList.contains('jgo')) return;
    goK = k;
    GO.mount(body, { ICO, ga: () => GA, toast });
    if (anim && !RM) { body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); }
  }

  /* ---------- ⚡ 직감 낚시 (gath-intu.js · intuplan.json) ---------- */
  let GI = window.JamGathIntu || null, giErr = null, giP = null, giSel = 0; // giSel: 처음 고를 물고기 (알람 · 낚시 상세에서 왔을 때)
  function loadGI() {
    if (GI = window.JamGathIntu || GI) return Promise.resolve(GI);
    return giP || (giP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './gath-intu.js?v=' + VER; s.onload = () => window.JamGathIntu ? ok(window.JamGathIntu) : no(new Error('직감 낚시 코드를 못 받았어요')); s.onerror = () => no(new Error('직감 낚시 코드를 못 받았어요')); document.head.appendChild(s); })
      .then(g => { GI = g; giErr = null; return g; }, e => { giErr = e; giP = null; throw e; }));
  }
  function drawIntu(anim) {
    if (window.JamAuth && window.JamAuth.active && window.JamAuth.can('gath.intu') === 'h') { body.innerHTML = '<div class="card emp"><b>직감 낚시를 볼 권한이 없어요</b></div>'; return; }
    if (!GI || !GA) {
      const er = giErr || (!GA && gaErr);
      body.innerHTML = er ? `<div class="card emp"><b>직감 낚시를 못 불러왔어요</b>${esc(er.message)}<br><button type="button" class="more" data-giretry>다시 시도</button></div>` : '<div class="card emp">직감 낚시 불러오는 중…</div>';
      if (!er) Promise.all([loadGI(), loadGA()]).then(() => { if (F.tab === 'intu') draw(true); }, () => { if (F.tab === 'intu') draw(false); });
      return;
    }
    const el = body.firstElementChild;
    if (!anim && el && el.classList.contains('jgi')) { if (giSel) { GI.pick(giSel); giSel = 0; } return; }
    GI.mount(body, { toast, sel: giSel, openFish: (id, from, sp) => loadGF().then(() => openDlg(FID + id, from, sp), () => toast('낚시 데이터를 못 불러왔어요')) }); giSel = 0;
    if (anim && !RM) { body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); }
  }

  // 권한이 바뀌면(auth.js 가 다시 확인) 숨긴 탭에 있지 않게
  addEventListener('jam:auth', () => { if (root && root.isConnected) setTab(F.tab); });

  let pq = null; // 알람을 눌러 들어온 것 (제작 도우미를 보고 있었으면 채집 쪽으로 바꾼 뒤 엶)
  function takePend() { const p = pq || (GA && GA.take()); pq = null; if (p) show(p); }

  /* ---------- 맨 위 전환: 채집 도우미 | 제작 도우미 (craft-helper.js) ---------- */
  const PGK = 'jamkeon.gath.page'; let pg = null, chP = null;
  const crOk = () => { const A = window.JamAuth; return !(A && A.active && A.ready && A.can('gath.craft') === 'h'); };
  const loadCH = () => window.JamCraftHelp ? Promise.resolve(window.JamCraftHelp) : chP || (chP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './craft-helper.js?v=' + VER; s.onload = () => ok(window.JamCraftHelp); s.onerror = () => { chP = null; no(new Error('제작 도우미 코드를 못 받았어요')); }; document.head.appendChild(s); }));
  function pgBar(anim) {
    let w = host.querySelector(':scope>.jgp-w');
    if (!w) { host.innerHTML = '<div class="jgp-w"><nav class="jgp" aria-label="도우미 고르기"><i aria-hidden="true"></i><button type="button" data-pg="gath">채집 도우미</button><button type="button" data-pg="craft">제작 도우미</button></nav></div>'; w = host.firstChild; root = null; w.addEventListener('click', e => { const b = e.target.closest('[data-pg]'); if (b && b.dataset.pg !== pg) { setPg(b.dataset.pg, null, true); host.scrollTop = 0; } }); if (window.ResizeObserver) new ResizeObserver(() => pgInd(false)).observe(w.firstChild); }
    w.querySelectorAll('[data-pg]').forEach(b => { const on = b.dataset.pg === pg; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); pgInd(anim);
  }
  function pgInd(anim) { const w = host && host.querySelector(':scope>.jgp-w'), i = w && w.querySelector('i'), b = w && w.querySelector('.on'); if (!b) return; if (!anim) i.style.transition = 'none'; i.style.width = b.offsetWidth + 'px'; i.style.transform = `translateX(${b.offsetLeft}px)`; if (!anim) { void i.offsetWidth; i.style.transition = ''; } }
  function setPg(k, o, anim) {
    if (k === 'craft' && !crOk()) k = 'gath'; pg = k; try { localStorage.setItem(PGK, k); } catch (e) {} pgBar(anim); let c = host.querySelector(':scope>.jch');
    if (root) root.hidden = k === 'craft';
    if (k === 'craft') {
      clearInterval(tick); tick = 0; if (!c) { c = document.createElement('div'); c.className = 'jch'; host.appendChild(c); }
      loadCH().then(H => { if (pg === 'craft' && c.isConnected) H.mount(c, o || undefined); }, e => { c.innerHTML = `<div class="jb-empty">${esc(e.message)} — 새로고침 해 주세요.</div>`; c.classList.add('er'); });
    } else { if (c) { if (window.JamCraftHelp) window.JamCraftHelp.unmount(); c.remove(); } open(o); }
  }
  // 다른 화면에서 { k:'gath', page:'craft', item } 으로 부름 → 넣을지 묻는 모습으로
  const isGa = () => { const a = window.JamOpenAt; return !!a && a.k === 'gath' && !a.page; }; // 채집 쪽 항목으로 부름 (아래 openAt 이 이어서 엶)
  function takeAt() { const a = window.JamOpenAt; if (!a || a.k !== 'gath' || a.page !== 'craft') return null; window.JamOpenAt = null; return a; }
  addEventListener('jam:openat', () => { if (!host || !host.isConnected || host.hidden) return; const a = takeAt(); if (a) setPg('craft', { item: a.item }, true); else if (pg === 'craft' && isGa()) setPg('gath', null, true); });
  addEventListener('jam:auth', () => { if (pg === 'craft' && host && host.isConnected && !crOk()) setPg('gath'); });

  function mount(el, o) {
    addCss(); if (host !== el) { host = el; root = null; }
    const at = takeAt(); if (window.JamGathAlarm && !pq) pq = window.JamGathAlarm.take(); let k = pg; if (!k) try { k = localStorage.getItem(PGK); } catch (e) {}
    setPg(at ? 'craft' : k === 'craft' && !pq && !isGa() && !(o && o.tab) ? 'craft' : 'gath', at ? { item: at.item } : o);
  }
  function open(o) {
    const el = host;
    if (o && o.tab && TABS.some(x => x[0] === o.tab)) { if (root && root.isConnected && host === el) setTab(o.tab); else F.tab = o.tab; } // 입구 바로가기 카드에서 탭을 골라 열기
    const ft = fixT(F.tab); if (ft !== F.tab && TABS.some(x => x[0] === ft)) { if (root && root.isConnected && host === el) setTab(ft); else F.tab = ft; }
    if (host !== el || !root || !root.isConnected) { host = el; shell(); }
    draw(false); loop();
    if (GA) takePend();
    else loadGA().then(() => { const c = root.querySelector('[data-ac]'); if (c) { c.textContent = acN(); c.hidden = !acN(); } if (F.tab === 'crystal') gcK = ''; if (F.tab === 'dmc') gdK = ''; if (F.tab === 'ocean') goK = ''; fixFish(); draw(false); takePend(); }, () => { if (F.tab === 'alarm') draw(false); });
    if (!D) load().then(() => { draw(true); if (GA) GA.setData(D); openPend(); openAt(); }, () => draw());
    else openAt();
    if (!(GF && GF.ready())) loadGF().then(() => { fixFish(); draw(false); openPend(); openAt(); }, () => { if (F.tab === 'log') draw(false); });
  }
  // 통합검색 등에서 바로 올 때 (약속: hub.js 의 JamHub.open)
  // 제작 도우미(page:'craft')는 위 takeAt 이 받음 · 보물지도(tmap)는 급까지 tmap.js 가 이어서 엶
  function openAt() {
    const o = window.JamOpenAt; if (!o || o.k !== 'gath' || o.page || pg === 'craft' || !root || !root.isConnected || host.hidden) return;
    if (o.tab === 'tmap' && o.map) { if (F.tab !== 'tmap') setTab('tmap'); return; }
    if ((o.q || o.id >= FID) && !(GF && GF.ready())) return; // 낚시 자료가 다 오면 다시 부름
    window.JamOpenAt = null;
    if (o.q) { Object.assign(F, { lj: 'fsh', lv: 'spot', lq: o.q, lx: [], ll: false, lb: false, lc: true, lo: false, lnz: '' }); saveF(); } // 낚시터 이름: 어부 도감에서 그 낚시터만
    else if (o.tab === 'log' && o.id) F.lj = 'fsh';
    if (o.tab && o.tab !== F.tab) setTab(o.tab); else draw(false);
    if (o.item) loadGL().then(() => { const e = GL.byId(2000000 + o.item) || GL.byId(2100000 + o.item); if (!e || !root) return; F.lj = e.job; draw(false); openDlg(e.id); }, () => {}); // 광부 · 원예가 도감
    else if (o.id) show({ id: o.id });
    else if (o.q) setTimeout(() => { const e = root && [...root.querySelectorAll('b,.zn')].find(x => x.textContent.trim().startsWith(o.q) && x.getBoundingClientRect().height); if (e) window.JamHub.flash(e.parentNode); }, 120);
  }
  addEventListener('jam:openat', openAt);
  window.JamGath = { mount, upCount, load, show: o => { if (pg === 'craft') { pq = o; setPg('gath'); } else show(o); }, mounted: () => !!(host && pg && host.isConnected) };
})();
