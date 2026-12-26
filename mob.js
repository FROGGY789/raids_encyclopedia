/* 🐾 마물사전 — 입구 「마물」 아이콘 페이지
 *   window.JamMob.mount(el, o) · unmount() — hub.js 가 처음 누를 때 이 파일을 받아 부름 (o: { tab, zone, mob })
 *   탭: 🔍 검색 (검색창만 · 이름 · 초성 · A/B/S → 결과 목록 + 지도 / 비우면 안내 한 줄)
 *       🅰️ A·B급 (확장 알약(「전체」 먼저) → 알약에 올리거나 누르면 지역 칩 펼침 → 지역 지도 + A·B·S급 출현 지점 스위치 + A·B급 목록 + A급 공략)
 *       👑 S급 소환 (확장별 · 지역 카드마다 S급 소환 방법 + 다시 나오는 때 막대(처치 뒤 · 점검 뒤) · SS급은 확장마다 한 장 → 「S급 출현 지점 보기」는 A·B급 탭 지역 지도(S만 켬)로)
 *       ⭐ 돌발 (확장 → 지역 → 태그 거르기(특돌·업적·연결·고대무기·보상·이벤트·퀘스트) · 지도에 돌발 자리 + 목록 · 누르면 지도 표시 + 펼침(소환 조건 · 연결 순서 · 보상 · 업적 달성 표시))
 *   데이터: data/mob/zones.json · idx.json(목차) · z/<지역>.json(지역을 열 때만)
 *           fate-meta.json(돌발 덧붙임 · 돌발 탭에서) · srank.json(S급 소환 조건 · 대기 시간, S급 소환 탭을 열 때만) · fate/n.json(지역별 돌발 수) · fate/<지역>.json(돌발 탭에서 지역을 열 때만 · tools/mob-fate-build.js)
 *   저장: 돌발 업적 달성 표시만 — 업적 백과와 같은 칸(localStorage jamkeon.ach · jamkeon.ach.t) → 업적 백과를 열면 계정(ach.sync)에도 올라감 · 권한 ach 가 숨김이면 표시 단추 없음
 *         (A·B급 체크는 뺌 · mob.sync 칸은 워커에 남아 있지만 이 화면은 안 씀)
 *   권한: 묶음 mob · 탭은 예전 칸 이름을 그대로 씀 → 검색 · A·B급 = mob.find · S급 소환 = mob.hunt · 돌발 = mob.zone (PK 표)
 *   확장 고르기는 처음 열 때 신생 · 지도 확대·이동은 mapzoom.js (틀 data-pz="mob:<열쇠>" · 판 data-pz-layer)
 *   알약·칩 묶음은 고른 것의 어두운 바탕이 미끄러져 옮겨 감 (slide · 움직임 줄이기 설정이면 바로)
 *   토벌수첩은 수첩(book.js)에서만 보여 줌
 */
(() => {
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const MAPURL = m => 'https://v2.xivapi.com/api/asset/map/' + m;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtC = v => Number(v).toFixed(1);
  const pct = (v, z) => (v - 1) * (z.sf || 100) / 100 / 41 * 100;
  const D = './data/mob/';
  const TABS = [['find', '🔍', '검색'], ['ab', '🅰️', 'A·B급'], ['s', '👑', 'S급 소환'], ['fate', '⭐', '돌발']];
  const PK = { find: 'mob.find', ab: 'mob.find', s: 'mob.hunt', fate: 'mob.zone' }; // 탭 → 권한 칸 (예전 칸 이름 그대로)
  const OLD = { zone: 'ab', hunt: 's' }; // 예전 탭 이름으로 열어도 맞는 탭으로
  const SHORT = ['신생', '창천', '홍련', '칠흑', '효월', '황금'];
  const J = () => window.JamAuth;
  const AU = () => !!(J() && (J().active || (typeof J().on === 'function' && J().on())));
  const tabOk = k => !AU() || !J().ready || J().can(PK[k] || ('mob.' + k)) !== 'h';
  const RC = { S: '#6d4fe0', A: '#2f7fe4', B: '#1f9d68' }, RN = { S: 'S급', A: 'A급', B: 'B급' };
  const FT = { b: ['전투', '#d9503b'], n: ['보스', '#b5307f'], g: ['수집', '#1f9d68'], d: ['방어', '#2f7fe4'], e: ['호위', '#d97f0e'], c: ['추격', '#6d4fe0'] };
  const KINDS = [['all', '전체'], ['hunt', 'A·B·S급'], ['fate', '돌발']];
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const norm = s => String(s || '').toLowerCase().replace(/[\s·'’\-]/g, '');
  const cho = s => { let o = ''; for (const ch of s) { const c = ch.charCodeAt(0); o += c >= 0xAC00 && c <= 0xD7A3 ? CHO[Math.floor((c - 0xAC00) / 588)] : ch; } return o; };
  const lvTxt = s => { const n = (String(s || '').match(/\d+/g) || []).map(Number); if (!n.length) return ''; const a = Math.min(...n), b = Math.max(...n); return a === b ? `${a}` : `${a}-${b}`; };
  const SRCH = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6d4fe0" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';

  let host = null, root = null, body = null, tab = 'find', toastT = 0, bodyTab = '', fMode = '', flyT = 0, flyK = null;
  const st = { q: '', kind: 'all', sel: 0, selZ: 0, lim: 120, zex: null, zid: 0, show: { A: true, B: true, S: false }, focus: 0, pick: 0, sex: -1, fex: -1, fz: 0, fsel: 0, ftags: new Set(), fnoev: true };
  let ZS = null, ZM = {}, IDX = null, FN = null, SR = null, FM = null, DR = null;
  const PR = {}, ZF = {}, FF = {};

  /* ---------- 알약·칩 묶음: 고른 것의 바탕이 미끄러져 옮겨 감 ---------- */
  const IND = {};
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function slide(g, key) {
    if (!g) return;
    g.classList.add('si'); if (key) g.dataset.sk = key; key = g.dataset.sk || '';
    let ind = g.querySelector(':scope > .ind'); if (!ind) { ind = document.createElement('i'); ind.className = 'ind'; ind.setAttribute('aria-hidden', 'true'); g.prepend(ind); }
    const on = [...g.querySelectorAll(':scope > .on')].find(b => !b.hidden && b.offsetWidth);
    if (!on) { ind.style.opacity = '0'; delete IND[key]; return; }
    const n = { x: on.offsetLeft, y: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight }, o = IND[key], put = q => { ind.style.transform = `translate(${q.x}px,${q.y}px)`; ind.style.width = q.w + 'px'; ind.style.height = q.h + 'px'; };
    ind.style.transition = 'none'; put(o && !calm() ? o : n); ind.style.opacity = '1'; void ind.offsetWidth; ind.style.transition = ''; put(n);
    IND[key] = n;
    if (g.scrollWidth > g.clientWidth + 1) { const L = Math.max(0, n.x - (g.clientWidth - n.w) / 2); if (Math.abs(g.scrollLeft - L) > 1) g.scrollTo({ left: L, behavior: calm() || !o ? 'auto' : 'smooth' }); }
  }
  const reslide = () => { if (root) root.querySelectorAll('.si').forEach(g => { delete IND[g.dataset.sk]; slide(g); }); };

  function css() {
    if (document.getElementById('jmb-css')) return;
    const s = document.createElement('style'); s.id = 'jmb-css';
    s.textContent = `
.jmb-host{background:radial-gradient(60% 50% at 0% 0%,#efe9ff,transparent 70%),radial-gradient(50% 50% at 100% 10%,#e3f1ff,transparent 70%),#f6f5f8!important}
.jmb{--ink:#221d3d;--sub:#6b6585;--line:#e7e3f3;--pri:#6d4fe0;--ok:#16a36a;--okb:#e3f6ec;--warn:#e98a15;--card:#ffffffd0;--row:#fff;--sel:#f4f0ff;--wbar:#ece9f5;color:var(--ink);max-width:1480px;margin:0 auto;padding:78px clamp(16px,3vw,40px) 70px;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:14px;line-height:20px}
.jmb *{box-sizing:border-box}
.jmb .hd{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:18px}
.jmb h1{margin:0;font:700 50px/1 'Gowun Batang',serif;letter-spacing:-.04em;white-space:nowrap}
.jmb .hd p{margin:10px 0 0;color:var(--sub);font-size:14px;word-break:keep-all}
.jmb .seg{display:flex;width:max-content;max-width:100%;overflow-x:auto;scrollbar-width:none;gap:3px;padding:4px;border-radius:999px;background:#ffffff80;border:1px solid #fff;box-shadow:0 10px 30px -22px #2a2a6a;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.jmb .seg::-webkit-scrollbar{display:none}
.jmb .seg button{all:unset;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;box-sizing:border-box;padding:0 16px;line-height:34px;border-radius:999px;font-size:13.5px;font-weight:650;color:#4b4760;cursor:pointer;white-space:nowrap;word-break:keep-all;flex:none;transition:background .25s,color .25s}
.jmb .seg button.on{background:var(--ink);color:#fff;box-shadow:0 8px 18px -10px var(--ink)}
.jmb .seg button:focus-visible,.jmb .chip:focus-visible,.jmb .r:focus-visible,.jmb .sw:focus-visible,.jmb .ck:focus-visible,.jmb .fr:focus-visible,.jmb .lgm:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jmb .seg button span{font-size:14px;margin-top:-1px}
.jmb .bd.in{animation:jmbIn .45s cubic-bezier(.2,1,.3,1)}
@keyframes jmbIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.jmb .emp{padding:40px 20px;text-align:center;color:var(--sub);border-radius:18px;background:var(--card);border:1px solid #fff}
.jmb .emp b{display:block;color:var(--ink);font-size:15px;margin-bottom:6px}
.jmb .emp button{all:unset;display:inline-flex;align-items:center;justify-content:center;height:32px;box-sizing:border-box;padding:1px 14px 0;line-height:32px;margin-top:10px;border-radius:999px;background:var(--ink);color:#fff;font-weight:700;cursor:pointer}
.jmb .glass{background:var(--card);border:1px solid #fff;border-radius:18px;box-shadow:0 18px 44px -32px #2a2a6a;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.jmb .search{display:flex;align-items:center;gap:10px;height:56px;padding:0 16px;border-radius:16px;background:#fff;border:1.5px solid #d9d2f3;box-shadow:0 10px 28px -18px #6d4fe0;min-width:0;cursor:text;margin-bottom:14px}
.jmb .search:focus-within{border-color:var(--pri)}
.jmb .search svg{flex:none}
.jmb .search input::-webkit-search-cancel-button{-webkit-appearance:none;display:none}
.jmb .search input{all:unset;flex:1;min-width:0;font-size:17px;font-weight:650;color:var(--ink);height:100%}
.jmb .search input::placeholder{color:#9b96ad;font-weight:500}
.jmb .search .x[hidden]{display:none}
.jmb .search .x{all:unset;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;cursor:pointer;color:var(--sub);font-size:16px;flex:none}
.jmb .chips{display:flex;flex-wrap:wrap;gap:6px}
.jmb .chip{all:unset;display:inline-flex;align-items:center;justify-content:center;gap:5px;height:32px;box-sizing:border-box;padding:1px 13px 0;line-height:32px;border-radius:999px;font-size:13px;font-weight:650;background:#ffffffb0;border:1px solid var(--line);color:#4b4760;white-space:nowrap;word-break:keep-all;cursor:pointer;flex:none}
.jmb .chip b{font-weight:800;font-variant-numeric:tabular-nums;opacity:.7}
.jmb .chip.on{background:var(--ink);border-color:var(--ink);color:#fff}
.jmb .chip.hz{font-weight:750}
.jmb .flt{display:flex;flex-direction:column;gap:8px;margin:0 0 14px}
.jmb .pill{display:inline-flex;align-items:center;justify-content:center;height:22px;box-sizing:border-box;padding:0px 8px 0;line-height:22px;font-size:11.5px;font-weight:700;border-radius:999px;white-space:nowrap;word-break:keep-all;background:#f0eef7;color:#4b4760;flex:none}
.jmb .pill.blue{background:#e6f0ff;color:#1f5fb8}.jmb .pill.ok{background:var(--okb);color:#0f7a4f}.jmb .pill.org{background:#fff0dc;color:#a35a00}.jmb .pill.pur{background:#efe9ff;color:#5a3fc8}.jmb .pill.gray{background:#f0eef7;color:#6b6585}
.jmb .pill.ft{color:#fff;background:var(--fc)}
.jmb .vf{display:inline-flex;align-items:center;justify-content:center;height:20px;box-sizing:border-box;padding:.5px 7px 0;line-height:20px;font-size:10.5px;font-weight:750;border-radius:6px;background:#fff4d6;color:#8a5a00;border:1px solid #f3dfb0;white-space:nowrap;flex:none}
.jmb .rk{display:inline-flex;align-items:center;justify-content:center;width:26px;height:22px;box-sizing:border-box;padding-top:1.5px;line-height:22px;border-radius:7px;font-size:12px;font-weight:850;color:#fff;flex:none;padding-bottom:0}@media(min-resolution:1.9dppx){.jmb .rk{padding-top:.5px}}
.jmb .rk.S{background:${RC.S}}.jmb .rk.A{background:${RC.A}}.jmb .rk.B{background:${RC.B}}.jmb .rk.SS{width:32px;background:linear-gradient(135deg,#6d4fe0,#c2399b)}
.jmb .card{background:var(--row);border:1px solid var(--line);border-radius:14px;overflow:hidden}
.jmb .rows .r{all:unset;box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1.3fr) 76px minmax(0,1fr) 78px;align-items:center;gap:10px;width:100%;min-height:52px;padding:8px 14px;border-top:1px solid var(--line);cursor:pointer;min-width:0}
.jmb .rows .r:first-child{border-top:0}
.jmb .rows .r:hover{background:#faf8ff}
.jmb .rows .r.sel{background:var(--sel);box-shadow:inset 3px 0 0 var(--pri)}
.jmb .nmw{min-width:0;display:flex;flex-direction:column;gap:2px}
.jmb .nm{font-weight:750;font-size:14px;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis}
.jmb .en{font-size:11.5px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:15px}
.jmb .mz{display:none;font-size:12px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:16px}
.jmb .zn{font-size:13px;color:#4b4760;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis}
.jmb .zn small{color:var(--sub);font-size:11.5px}
.jmb .lv{font-size:12.5px;font-weight:700;color:#4b4760;white-space:nowrap;font-variant-numeric:tabular-nums}
.jmb .tags{display:flex;gap:4px;flex-wrap:nowrap;justify-content:flex-end}
.jmb .rhd{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 2px 8px;font-size:12.5px;color:var(--sub);white-space:nowrap}
.jmb .more{all:unset;display:flex;align-items:center;justify-content:center;height:40px;box-sizing:border-box;padding-top:0;line-height:40px;width:100%;margin-top:8px;border-radius:12px;background:#ffffffb0;border:1px solid var(--line);font-size:13px;font-weight:700;cursor:pointer;padding-bottom:0}
.jmb .two{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:16px;align-items:start}
.jmb .pnl{position:sticky;top:76px;display:flex;flex-direction:column;gap:10px;min-width:0}
.jmb .ph{padding:28px 18px;text-align:center;color:var(--sub);font-size:13px;line-height:21px}
.jmb .info{padding:12px 14px}
.jmb .info .t{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.jmb .info .t .nm{font-size:15px}
.jmb .info .sub{margin-top:6px;font-size:12.5px;color:var(--sub);line-height:20px}
.jmb .co{display:flex;flex-wrap:wrap;gap:4px 10px;margin-top:6px;font-size:12.5px;font-weight:700;font-variant-numeric:tabular-nums}
.jmb .co span{white-space:nowrap}
.jmb .drp{margin-top:10px;padding-top:9px;border-top:1px dashed var(--line)}
.jmb .drp h6{margin:0 0 6px;font-size:12px;line-height:18px;font-weight:800;color:var(--sub);white-space:nowrap}
.jmb .drp ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px}
.jmb .drp h6 small{font-weight:700;margin-left:4px}
.jmb .drp li.di{display:flex;align-items:center;gap:10px;min-height:48px;box-sizing:border-box;padding:6px 10px 6px 6px;border-radius:12px;background:var(--sel);border:1px solid var(--line);font-size:14px;font-weight:700;color:var(--ink)}
.jmb .drp .dic{width:36px;height:36px;border-radius:8px;flex:none;background:var(--line);overflow:hidden}.jmb .drp .dic img{width:36px;height:36px;display:block}
.jmb .drp .dnm{flex:1;min-width:0;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis}
.jmb .drp .pill.dr.dr{flex:none;height:22px;line-height:22px;padding:1.5px 8px 0;font-size:11px;font-variant-numeric:tabular-nums}
.jmb .drp .pill.dr:not(.ok){background:transparent;color:var(--sub);border:1px dashed var(--line)}
.jmb .pill.dt{max-width:150px;overflow:hidden;text-overflow:ellipsis}
/* 지도 */
.jmb .map{position:relative;aspect-ratio:1;width:100%;border-radius:16px;overflow:hidden;background:#d9d2bd linear-gradient(110deg,#d9d2bd 30%,#e9e3d0 50%,#d9d2bd 70%) 0 0/250% 100%}
.jmb .map.ld{animation:jmbSh 1.4s linear infinite}
.jmb .map .mi2{position:absolute;inset:0;transition:transform .45s cubic-bezier(.3,.9,.3,1)}
.jmb .map img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .35s}
.jmb .map img.ok{opacity:1}
.jmb .map svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.jmb .map .ps{transform:scale(calc(1 / var(--z,1)))}
.jmb .map text{font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-weight:850;pointer-events:none}
.jmb .map .pu{transform-box:fill-box;transform-origin:center;animation:jmbPu 1.8s ease-out infinite}
.jmb .map .dm{opacity:.28}
.jmb .map [data-fsel]{cursor:pointer}
.jmb .mmsg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:13px;font-weight:650;color:#6b5a32;text-align:center;white-space:nowrap}
.jmb .mnote{position:absolute;left:50%;top:12px;transform:translateX(-50%);display:inline-flex;align-items:center;height:28px;box-sizing:border-box;padding:1px 12px 0;line-height:28px;border-radius:999px;background:#ffffffe8;font-size:12px;font-weight:700;white-space:nowrap;max-width:calc(100% - 24px);overflow:hidden;text-overflow:ellipsis}
.jmb .mlb{position:absolute;left:10px;bottom:10px;display:inline-flex;align-items:center;height:28px;box-sizing:border-box;padding:1px 12px 0;line-height:28px;border-radius:999px;background:#fff;font-size:12px;font-weight:700;white-space:nowrap;max-width:calc(100% - 110px);overflow:hidden;text-overflow:ellipsis;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
@keyframes jmbSh{to{background-position:-250% 0}}
@keyframes jmbPu{from{transform:scale(.6);opacity:.9}to{transform:scale(2.4);opacity:0}}
/* 스위치 */
.jmb .sws{display:flex;flex-wrap:wrap;gap:6px}
.jmb .sw{all:unset;display:inline-flex;align-items:center;gap:8px;height:36px;box-sizing:border-box;padding:0 12px 0 6px;border-radius:999px;background:#fff;border:1px solid var(--line);font-size:13px;font-weight:750;cursor:pointer;white-space:nowrap;word-break:keep-all;flex:none}
.jmb .sw i{position:relative;width:38px;height:22px;border-radius:999px;background:#d9d5e6;flex:none;transition:background .2s}
.jmb .sw i::after{content:'';position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0004;transition:transform .2s}
.jmb .sw[aria-checked="true"] i::after{transform:translateX(16px)}.jmb .sw i,.jmb .sw i::after{transition:background .25s ease,transform .28s cubic-bezier(.3,1.4,.5,1)}.jmb .sw.fev[aria-checked="true"] i{background:var(--pri)}.jmb .sw.fev[aria-checked="true"] b{background:color-mix(in srgb,var(--pri) 16%,transparent);color:var(--pri)}.jmb .fevw{align-self:center;display:inline-flex}.jmb .fevw:empty{display:none}
.jmb .sw[data-sw="A"][aria-checked="true"] i{background:${RC.A}}.jmb .sw[data-sw="B"][aria-checked="true"] i{background:${RC.B}}.jmb .sw[data-sw="S"][aria-checked="true"] i{background:${RC.S}}
.jmb .sw span{display:inline-flex;align-items:center;height:22px;padding-top:0.5px;line-height:22px;padding-bottom:0}
.jmb .sw b{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:20px;box-sizing:border-box;padding:1px 6px 0;line-height:20px;border-radius:999px;background:#f0eef7;color:#4b4760;font-size:11px;font-weight:800;font-variant-numeric:tabular-nums}
/* 미끄러지는 바탕 */
.jmb .si{position:relative;isolation:isolate}
.jmb .si>.ind{position:absolute;left:0;top:0;z-index:0;border-radius:999px;background:var(--ink);box-shadow:0 8px 18px -10px var(--ink);pointer-events:none;transition:transform .25s ease,width .25s ease,height .25s ease,opacity .2s}
.jmb .si>button{position:relative;z-index:1}
.jmb .si>button.on{background:transparent!important;border-color:transparent!important;box-shadow:none!important;color:#fff}
.jmb .seg button.on{transition:color .25s}
/* A·B급 확장 고르기 + 지역 펼침 */
.jmb .pk{position:relative;margin-bottom:14px}
.jmb .pkr{display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap}
.jmb .pkz{display:inline-flex;align-items:center;gap:6px;font-size:14px;font-weight:750;white-space:nowrap;word-break:keep-all}
.jmb .pkz .pkh{font-weight:600;color:var(--sub);font-size:13px}
.jmb .zx{all:unset;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;box-sizing:border-box;padding-top:1.5px;line-height:24px;border-radius:50%;background:#ffffffb0;border:1px solid var(--line);color:var(--sub);font-size:11px;cursor:pointer;flex:none;padding-bottom:0}
.jmb .zx:focus-visible{outline:2px solid var(--pri)}
.jmb .fly{position:absolute;left:0;top:calc(100% + 8px);z-index:40;width:min(620px,100%);max-height:min(62vh,520px);overflow:auto;padding:12px;border-radius:16px;background:#fffffff5;border:1px solid var(--line);box-shadow:0 24px 50px -24px #2a2a6a;opacity:0;transform:translateY(-6px);visibility:hidden;transition:opacity .2s ease,transform .2s ease,visibility 0s .2s}
.jmb .fly.on{opacity:1;transform:none;visibility:visible;transition:opacity .2s ease,transform .2s ease,visibility 0s}
.jmb .fly h5{margin:10px 2px 6px;font-size:12px;font-weight:800;color:var(--sub);white-space:nowrap}
.jmb .fly h5:first-child{margin-top:0}
.jmb .fhint{margin:2px 4px;color:var(--sub);font-size:13px;line-height:20px;word-break:keep-all}
/* 지역 화면 */
.jmb .zt{display:flex;flex-direction:column;gap:8px;margin-bottom:14px}
.jmb .zh{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:6px 0 12px}
.jmb .zh h2{margin:0;font:700 30px/1.2 'Gowun Batang',serif;letter-spacing:-.02em;white-space:nowrap}
.jmb .zh small{color:var(--sub);font-size:13px;white-space:nowrap}
.jmb .zg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:16px;align-items:start}
.jmb .zm{display:flex;flex-direction:column;gap:10px;min-width:0;position:sticky;top:76px}
.jmb .mks{padding:4px 12px 8px}
.jmb .mkh{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:10px 2px 8px;border-bottom:1px solid var(--line)}
.jmb .mkh b{font-size:14.5px;font-weight:800;white-space:nowrap}
.jmb .mkh .r2{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.jmb .mkg{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;font-size:12px;color:var(--sub);padding:14px 4px 8px}.jmb .mkg>b{font-size:14px;font-weight:800;color:var(--ink);white-space:nowrap}.jmb .mkg>small{font-size:11.5px;word-break:keep-all}.jmb .mkg .rwl{flex:1 0 100%}
.jmb .rwl{display:flex;flex-wrap:wrap;gap:6px}.jmb .rw{display:inline-flex;align-items:center;gap:5px;height:28px;box-sizing:border-box;padding:1.5px 10px 0 5px;border-radius:9px;background:var(--row);border:1px solid var(--line);font-size:12px;line-height:26px;color:var(--ink);white-space:nowrap}@media(min-resolution:1.9dppx){.jmb .rw{padding-top:.5px}}.jmb .rw img{width:20px;height:20px;flex:none;display:block}.jmb .rw>span{padding-top:.4px}.jmb .rw>b{font-weight:800;font-variant-numeric:tabular-nums}
.jmb .rwb{margin-top:10px;padding-top:9px;border-top:1px dashed var(--line)}.jmb .rwb h6{margin:0 0 6px;font-size:12px;line-height:18px;font-weight:800;color:var(--sub)}.jmb .rwb h6 small{font-weight:600;margin-left:4px;word-break:keep-all}
.jmb .rwt{display:grid;gap:7px;margin:14px 0 2px}.jmb .rwt>div{display:flex;align-items:flex-start;gap:8px}.jmb .rwt .rk{margin-top:3px;min-width:32px}.jmb .rwt>small{font-size:12px;color:var(--sub);word-break:keep-all}
.jmb .mkc{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr));gap:10px}
.jmb .mkr{display:grid;grid-template-columns:minmax(0,1fr);align-content:start;gap:8px;min-width:0}
.jmb .lgm{all:unset;box-sizing:border-box;display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;align-items:center;gap:8px;padding:6px 6px 9px;border-radius:14px;border:1px solid var(--line);cursor:pointer;min-width:0;transition:border-color .18s,background .18s,box-shadow .18s}.jmb .lgm:hover{border-color:var(--pri)}
.jmb .lgm.on{background:var(--sel);border-color:var(--pri)}
.jmb .rpt{grid-row:1;grid-column:1/-1;position:relative;display:block;height:250px;border-radius:10px;overflow:hidden;background:var(--row)}.jmb .rpt img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:contain}.jmb .rpt img.bg{object-fit:cover;filter:blur(14px) brightness(.8);transform:scale(1.2)}.jmb .lgm>.rk{margin-left:4px}
.jmb .rpb{margin:2px 0 2px 6px;justify-self:start;max-width:100%;border-radius:12px;overflow:hidden;border:1px solid var(--line);background:var(--row);line-height:0;animation:jmbAg .22s ease}.jmb .rpb.fnd{display:inline-block;margin:8px 0 4px}.jmb .rpb img{display:block;max-width:100%;max-height:300px;width:auto;height:auto}@media(prefers-reduced-motion:reduce){.jmb .rpb{animation:none}}
.jmb .lgm .nm{font-size:15px;grid-row:2;grid-column:2}.jmb .lgm>.rk{grid-row:2;grid-column:1}
.jmb .lgm small{grid-row:2;grid-column:3;font-size:11.5px;color:var(--sub);white-space:nowrap}
.jmb .lgm .ns{grid-row:3;grid-column:1/-1;padding:0 5px;font-size:12px;color:#4b4760;font-variant-numeric:tabular-nums;line-height:18px;word-break:keep-all}
.jmb .lgh{font-size:12px;color:var(--sub);padding:8px 4px 2px;line-height:18px}
.jmb .sec{margin:22px 0 10px;font:700 21px/1.3 'Gowun Batang',serif;white-space:nowrap}
.jmb .cds{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.jmb .cd{padding:14px 16px;border-radius:16px;background:var(--row);border:1px solid var(--line)}
.jmb .cd h3{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:0 0 8px;font-size:15px;font-weight:800}
.jmb .cd h3 .nm{font-size:15px}
.jmb .cd p{margin:0 0 6px;font-size:13.5px;line-height:21px}
.jmb .cd ol,.jmb .cd ul{margin:4px 0 8px;padding-left:20px;font-size:13px;line-height:21px;color:#3c3757}
.jmb .cd .chips{gap:5px;margin-top:6px}
.jmb .cd .nt{margin-top:8px;padding:8px 10px;border-radius:10px;background:#fff8e8;border:1px solid #f3dfb0;font-size:12.5px;line-height:19px;color:#6b4d00}
.jmb .agd{margin:2px 0 6px;padding:10px 12px;border-radius:12px;background:var(--row);border:1px solid var(--line);animation:jmbAg .22s ease}.jmb .agd ul{margin:0 0 6px;padding-left:18px;font-size:13px;line-height:20px;color:#3c3757}.jmb .agh{grid-row:2;grid-column:4;font-size:11.5px;font-weight:700;color:var(--pri);white-space:nowrap}@keyframes jmbAg{from{opacity:0;transform:translateY(-4px)}}@media(prefers-reduced-motion:reduce){.jmb .agd{animation:none}}
.jmb .sk{display:flex;flex-direction:column;gap:6px;margin-top:6px}
.jmb .sk div{font-size:13px;line-height:20px;padding:7px 10px;border-radius:10px;background:#f7f5fc}
.jmb .sk b{font-weight:800;margin-right:6px;white-space:nowrap}
/* S급 소환 */
.jmb .sz{margin-top:18px}
.jmb .szh{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 10px}
.jmb .szh h2{margin:0;font:700 24px/1.25 'Gowun Batang',serif;letter-spacing:-.02em;white-space:nowrap}
.jmb .szh small{color:var(--sub);font-size:12.5px;white-space:nowrap}
.jmb .szh .chip{margin-left:auto}
.jmb .sa-top{margin:12px 2px 4px;color:var(--sub);font-size:12.5px;line-height:19px;word-break:keep-all}
.jmb .sa-card{padding:0;display:grid;grid-template-columns:200px minmax(0,1.15fr) minmax(0,1fr);overflow:hidden}
.jmb .sa-l{min-width:0;padding:16px 18px}
.jmb .sa-ph{position:relative;margin:0;min-height:236px;overflow:hidden;background:linear-gradient(160deg,#efecf7,#dcd6ec)}
.jmb .sa-ph svg{position:absolute;left:50%;top:50%;width:46px;height:46px;transform:translate(-50%,-50%);color:#b4abcc}
.jmb .sa-ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 40%;display:block}
.jmb .sa-ph::after{content:'';position:absolute;inset:auto 0 0;height:64px;background:linear-gradient(180deg,transparent,#0000004d);pointer-events:none}
.jmb .sa-zp{position:absolute;left:10px;bottom:10px;z-index:1;display:inline-flex;align-items:center;justify-content:center;height:24px;box-sizing:border-box;padding:0 10px;line-height:24px;border-radius:999px;font-size:11.5px;font-weight:750;color:#fff;background:#16131f66;border:1px solid #ffffff4d;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);white-space:nowrap;word-break:keep-all;max-width:calc(100% - 20px)}
.jmb .sa-sb{min-width:0;padding:16px 18px}
.jmb .sa-t{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:6px}
.jmb .sa-t .nm{font-size:16px;font-weight:800;overflow:visible}
.jmb .sa-card .chips{gap:5px}
.jmb .sa-how{margin:8px 0 0;font-size:13.5px;line-height:21px;word-break:keep-all}
.jmb .sa-st{margin:6px 0 0;padding-left:20px;font-size:13px;line-height:21px;color:#3c3757;word-break:keep-all}
.jmb .sa-card .nt{margin-top:8px;padding:8px 10px;border-radius:10px;background:#fff8e8;border:1px solid #f3dfb0;font-size:12.5px;line-height:19px;color:#6b4d00;word-break:keep-all}
.jmb .sa-r{border-left:1px solid var(--line);padding:16px 18px;display:flex;flex-direction:column;gap:12px;min-width:0}
.jmb .sa-r h4{margin:0;font-size:12.5px;font-weight:800;color:var(--sub);white-space:nowrap}
.jmb .sa-lb{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:12.5px;margin-bottom:5px}
.jmb .sa-lb b{font-weight:800;white-space:nowrap}
.jmb .sa-lb span{color:var(--sub);white-space:nowrap;font-variant-numeric:tabular-nums}
.jmb .sa-bar{position:relative;height:12px;border-radius:999px;background:var(--wbar);overflow:hidden}
.jmb .sa-bar i{position:absolute;top:0;bottom:0;border-radius:999px}
.jmb .sa-bar .w,.jmb .sa-leg i.w{background:linear-gradient(90deg,#b8a6ff,#6d4fe0)}
.jmb .sa-bar .o{background:repeating-linear-gradient(135deg,#6d4fe0 0 4px,#8f78f0 4px 8px)}
.jmb .sa-tk{position:relative;height:16px;margin-top:3px;font-size:11px;line-height:16px;color:var(--sub);font-variant-numeric:tabular-nums}
.jmb .sa-tk span{position:absolute;top:0;transform:translateX(-50%);white-space:nowrap}
.jmb .sa-tk span:first-child{transform:none}
.jmb .sa-leg{display:flex;gap:4px 10px;flex-wrap:wrap;font-size:11.5px;color:var(--sub)}
.jmb .sa-leg span{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.jmb .sa-leg i{width:12px;height:8px;border-radius:4px;background:var(--wbar)}
.jmb .sa-leg i.o{background:repeating-linear-gradient(135deg,#6d4fe0 0 3px,#8f78f0 3px 6px)}
.jmb .sa-hint{margin:0;color:var(--sub);font-size:12.5px;line-height:19px;word-break:keep-all}
.jmb .sa-ss{grid-template-columns:200px minmax(0,1fr)}
.jmb .sa-ss .sa-hint{margin-top:8px}
.jmb .sa-flow{display:flex;align-items:stretch;margin:12px 0 4px}
.jmb .sa-fs{flex:1;min-width:0;padding:10px 12px;border-radius:12px;background:var(--row);border:1px solid var(--line)}
.jmb .sa-fs b{display:block;font-size:13px;font-weight:800;white-space:nowrap;word-break:keep-all}
.jmb .sa-fs span{display:block;margin-top:2px;font-size:12px;line-height:18px;color:var(--sub);word-break:keep-all}
.jmb .sa-fs.last{background:linear-gradient(135deg,#f2eeff,#fbeef7);border-color:#e2d8ff}
.jmb .sa-fa{flex:none;width:30px;display:flex;align-items:center;justify-content:center;color:#9b8fd8;font-weight:900}
.jmb .sa-zs{display:flex;align-items:center;gap:6px 10px;flex-wrap:wrap;margin-top:10px}
.jmb .sa-zs b{font-size:12.5px;font-weight:800;color:var(--sub);white-space:nowrap}
.jmb .pill.red{background:#ffe7e4;color:#b8321f}
/* 돌발 */
.jmb .fl .fr{all:unset;box-sizing:border-box;display:grid;grid-template-columns:30px minmax(0,1fr);gap:10px;align-items:start;width:100%;padding:10px 14px;border-top:1px solid var(--line);cursor:pointer;min-width:0}
.jmb .fl .fr:first-child{border-top:0}
.jmb .fl .fr:hover{background:#faf8ff}
.jmb .fl .fr.sel{background:var(--sel);box-shadow:inset 3px 0 0 var(--pri)}
.jmb .fno{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;box-sizing:border-box;padding-top:0;line-height:26px;border-radius:50%;color:#fff;font-size:11.5px;font-weight:850;font-variant-numeric:tabular-nums;background:var(--fc);margin-top:1px;padding-bottom:0}
.jmb .fmn{min-width:0;display:flex;flex-direction:column;gap:5px}
.jmb .fmt{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.jmb .fxy{font-size:12px;font-weight:750;color:#4b4760;white-space:nowrap;font-variant-numeric:tabular-nums}
.jmb .fds{font-size:12.5px;color:var(--sub);line-height:19px;word-break:keep-all}
.jmb .flg{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:12px;color:var(--sub);padding:0 2px}
.jmb .flg span{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.jmb .flg i{width:10px;height:10px;border-radius:50%;background:var(--fc)}
.jmb .toast{position:fixed;left:50%;bottom:26px;z-index:120;transform:translate(-50%,20px);opacity:0;pointer-events:none;display:inline-flex;align-items:center;height:40px;box-sizing:border-box;padding:1px 18px 0;line-height:40px;border-radius:999px;background:linear-gradient(180deg,#fffffff0,#eaf3ffe0);border:1px solid #fff;box-shadow:0 10px 26px rgba(30,60,140,.2);font-size:13px;font-weight:700;white-space:nowrap;transition:opacity .25s,transform .25s}
.jmb .toast.on{opacity:1;transform:translate(-50%,0)}
@media(max-width:900px){
.jmb .two,.jmb .zg{grid-template-columns:minmax(0,1fr)}
.jmb .pnl,.jmb .zm{position:static}
.jmb .cds{grid-template-columns:minmax(0,1fr)}
.jmb .zg.fg .zm{order:-1}
}
@media(max-width:640px){
.jmb{padding:70px 16px 60px}.jmb h1{font-size:38px}
.jmb .rows .r{grid-template-columns:minmax(0,1fr) auto}
.jmb .rows .r .lv,.jmb .rows .r .zcol{display:none}
.jmb .rows .r .mz{display:block}
.jmb .tags .pill.xs{display:none}
.jmb .search{height:52px}
.jmb .fl .fr{grid-template-columns:minmax(0,1fr);padding:10px 12px}
.jmb .fl .fr>.fno{display:none}
.jmb .fl .fmt .fno{display:inline-flex!important;width:22px;height:22px;font-size:10.5px;margin:0}
.jmb .fdi,.jmb .fw.op .fdi{padding-left:12px;padding-right:12px}
.jmb .fl .nm{font-size:13.5px}
.jmb .szh .chip{margin-left:0}
}
@media(max-width:1000px){
.jmb .sa-card{grid-template-columns:160px minmax(0,1.15fr) minmax(0,1fr)}
.jmb .sa-ss{grid-template-columns:160px minmax(0,1fr)}
}
@media(max-width:760px){
.jmb .sa-card,.jmb .sa-ss{grid-template-columns:minmax(0,1fr)}
.jmb .sa-ph{min-height:0;height:160px}
.jmb .sa-ph img{object-position:50% 30%}
.jmb .sa-l,.jmb .sa-sb{padding:14px}
.jmb .sa-r{border-left:0;border-top:1px solid var(--line);padding:12px 14px 14px}
}
@media(max-width:720px){
.jmb .sa-flow{flex-direction:column}
.jmb .sa-fa{width:auto;height:22px;transform:rotate(90deg)}
}
.jmb .fl .fmt .fno{display:none}
.jmb .fst{color:#e0a100;margin-right:3px}
/* 특돌 체크 = 업적 체크 */
.jmb .fw{position:relative}.jmb .fw:has(>.fcc)>.fr{padding-right:58px}.jmb .fcc{all:unset;position:absolute;right:10px;top:6px;width:40px;height:40px;box-sizing:border-box;display:grid;place-items:center;cursor:pointer;border-radius:50%;-webkit-tap-highlight-color:transparent}.jmb .fcc svg{display:block;width:26px;height:26px;box-sizing:border-box;border-radius:50%;border:2px solid #cfc9e4;background:var(--card,#fff);fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;transition:background .2s,border-color .2s,transform .2s}.jmb .fcc path{stroke-dasharray:18;stroke-dashoffset:18;transition:stroke-dashoffset .25s ease .05s}.jmb .fcc:hover svg{border-color:#1f9d64}.jmb .fcc[aria-pressed="true"] svg{background:#1f9d64;border-color:#1f9d64}.jmb .fcc[aria-pressed="true"] path{stroke-dashoffset:0}.jmb .fcc:active svg{transform:scale(.9)}.jmb .fcc:focus-visible{outline:2px solid var(--pri);outline-offset:-4px}@media(prefers-reduced-motion:reduce){.jmb .fcc svg,.jmb .fcc path{transition:none}}
.jmb .fl .fw+.fw .fr{border-top:1px solid var(--line)}
.jmb .fl .fw+.fw .fr.sel,.jmb .fl .fw.op .fr{border-top-color:var(--line)}
.jmb .fdt{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows .28s ease,opacity .22s ease;background:var(--sel);box-shadow:inset 3px 0 0 var(--pri)}.jmb .fdi{min-height:0;overflow:hidden;display:flex;flex-direction:column;gap:9px;padding:0 14px 0 54px;transition:padding .28s ease}.jmb .fw.op .fdi{padding:2px 14px 14px 54px}@media(prefers-reduced-motion:reduce){.jmb .fdt,.jmb .fdi{transition:none}}
.jmb .fw.op .fdt{grid-template-rows:1fr;opacity:1}
.jmb .fdr b{display:block;font-size:11.5px;font-weight:800;color:var(--sub);white-space:nowrap;margin-bottom:3px}
.jmb .fdr p{margin:0;font-size:12.5px;line-height:19px;word-break:keep-all}
.jmb .fchn{margin:0;padding-left:20px;font-size:12.5px;line-height:22px;word-break:keep-all}
.jmb .fchn em{font-style:normal;color:var(--sub);font-size:11.5px;margin:0 6px}
.jmb .fcl{all:unset;cursor:pointer;color:var(--pri);font-weight:700;text-decoration:underline;text-underline-offset:2px}
.jmb .fcl:focus-visible{outline:2px solid var(--pri)}
.jmb .fcur{font-weight:800}
.jmb .fcx{color:var(--sub)}
.jmb .fac{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.jmb .fck{all:unset;display:inline-flex;align-items:center;justify-content:center;height:28px;box-sizing:border-box;padding:1px 12px 0;line-height:28px;border-radius:999px;font-size:12px;font-weight:750;background:#fff;border:1.5px solid #d6d0ea;color:#4b4760;white-space:nowrap;cursor:pointer;flex:none;transition:background .2s,border-color .2s,color .2s}
.jmb .fck[aria-pressed="true"]{background:var(--okb);border-color:#9fdcbd;color:#0f7a4f}
.jmb .fck:focus-visible{outline:2px solid var(--pri)}
.jmb .fan{font-size:12.5px;font-weight:700;word-break:keep-all}
.jmb .fsv{display:block;margin-top:4px;font-size:11.5px;line-height:17px;color:var(--sub);word-break:keep-all}
.jmb .chip.hz.z0{opacity:.42}.jmb .ftop{display:flex;align-items:center;gap:10px 14px;flex-wrap:wrap}.jmb .ftop>.seg{flex:0 0 auto}.jmb .ftop .ftg{margin:0 0 0 auto;gap:5px;justify-content:flex-end}.jmb .ftop .chip{height:30px;padding:1px 12px 0;line-height:30px}.jmb .ftop .chip.fx{width:30px;padding:1px 0 0}@media(max-width:1100px){.jmb .ftop .ftg{margin-left:0;justify-content:flex-start}}
.jmb .ftc{transition:background .25s ease,color .25s ease,border-color .25s ease,transform .25s ease}
.jmb .ftc.on{transform:translateY(-1px)}
@media(prefers-reduced-motion:reduce){.jmb .si>.ind,.jmb .fly,.jmb .seg button,.jmb .ftc,.jmb .fck{transition:none!important}.jmb .ftc.on{transform:none}.jmb .bd.in{animation:none}}
@media(prefers-color-scheme:dark){
.jmb-host{background:radial-gradient(60% 50% at 0% 0%,#2a2347,transparent 70%),radial-gradient(50% 50% at 100% 10%,#1d2d3f,transparent 70%),#15141b!important}
.jmb{--ink:#eceaf3;--sub:#a09cb0;--line:#34313f;--card:#1f1d28d8;--okb:#173a28;--row:#1d1b26;--sel:#2a2440;--wbar:#2e2b3a}
.jmb .pill.red{background:#3a1a1a;color:#ff9a8f}.jmb .sa-st{color:#c9c5d8}.jmb .sa-card .nt{background:#2e2614;border-color:#5a4718;color:#ffd99a}.jmb .sa-fs.last{background:#2a2440;border-color:#3a3650}
.jmb .sa-ph{background:linear-gradient(160deg,#272434,#1a1823)}.jmb .sa-ph svg{color:#4d4763}
.jmb .seg{background:#1f1d2880;border-color:#34313f}.jmb .seg button{color:#c9c5d8}.jmb .seg button.on{background:#eceaf3;color:#15141b}
.jmb .emp,.jmb .glass{border-color:#34313f}.jmb .emp button{background:#eceaf3;color:#15141b}
.jmb .search{background:#1d1b26;border-color:#3a3650}
.jmb .chip{background:#1f1d28b0;color:#c9c5d8}.jmb .chip.on{background:#eceaf3;border-color:#eceaf3;color:#15141b}
.jmb .pill{background:#2a2734;color:#c9c5d8}.jmb .pill.blue{background:#1b2c48;color:#8fbaff}.jmb .pill.ok{color:#6fd6a3}.jmb .pill.org{background:#3a2a14;color:#ffb860}.jmb .pill.pur{background:#2a2148;color:#b9a6ff}.jmb .pill.ft{color:#fff;background:var(--fc)}
.jmb .vf{background:#3a2e10;color:#ffd27a;border-color:#5a4718}
.jmb .rows .r:hover,.jmb .fl .fr:hover{background:#24212f}
.jmb .zn,.jmb .lv,.jmb .lgm .ns,.jmb .cd ol,.jmb .cd ul,.jmb .fxy,.jmb .agd ul{color:#c9c5d8}
.jmb .more,.jmb .sw,.jmb .clr,.jmb .ck{background:#1d1b26;color:var(--ink)}.jmb .sw i{background:#3a3650}.jmb .sw b{background:#2a2734;color:#c9c5d8}
.jmb .ck{border-color:#4a4560}.jmb .ck[aria-pressed="true"]{background:#173a28;border-color:#2c6e4b;color:#7fe0ae}
.jmb .sv{background:#2a2734;color:#c9c5d8}.jmb .sv.on{background:#173a28;color:#7fe0ae}.jmb .sv.bad{background:#3a1a1a;color:#ff9a8f}
.jmb .sk div{background:#24212f}
.jmb .si>.ind{background:#eceaf3}.jmb .si>button.on{color:#15141b}.jmb .fly{background:#1f1d28f7;border-color:#3a3650}.jmb .zx{background:#1d1b26}.jmb .fck{background:#1d1b26;border-color:#4a4560;color:var(--ink)}.jmb .fck[aria-pressed="true"]{background:#173a28;border-color:#2c6e4b;color:#7fe0ae}.jmb .pill.red{background:#3a1a1a;color:#ff9a8f}
.jmb .cd .nt{background:#2e2614;border-color:#5a4718;color:#ffd99a}
.jmb .toast{background:#2a2734f0;border-color:#3a3650}
.jmb .mlb,.jmb .mnote{background:#1f1d28f2;border-color:#3a3650;color:var(--ink)}
}`;
    document.head.appendChild(s);
  }
  function toast(t) { const el = root && root.querySelector('.toast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 1800); }

  /* ---------- 데이터 ---------- */
  const getJ = f => PR[f] || (PR[f] = fetch(D + f + '?v=' + VER).then(r => { if (!r.ok) throw new Error('데이터를 못 받았어요 (' + r.status + ')'); return r.json(); }).catch(e => { delete PR[f]; throw e; }));
  function loadZones() {
    if (ZS) return Promise.resolve(ZS);
    return getJ('zones.json').then(j => { if (!ZS) { ZS = j; j.Z.forEach(z => { ZM[z.id] = z; }); } return ZS; });
  }
  function loadBase() {
    if (IDX) return Promise.resolve(IDX);
    return Promise.all([loadZones(), getJ('idx.json')]).then(([, ij]) => {
      if (IDX) return IDX;
      const ks = ij.k.split('|'), ls = ij.l.split('|'), zs = ij.z.split('|'), n = ij.i.length, id = new Array(n), at = {};
      let acc = 0; for (let i = 0; i < n; i++) { acc += ij.i[i]; id[i] = acc; at[acc] = i; }
      const kn = ks.map(norm);
      IDX = { n, id, at, ko: ks, kn, ch: kn.map(cho), lv: ls, z: zs.map(s => s ? s.split('.').map(x => ij.ZI[parseInt(x, 36)]) : []), f: ij.f };
      return IDX;
    });
  }
  const loadFN = () => FN ? Promise.resolve(FN) : Promise.all([loadZones(), getJ('fate/n.json')]).then(([, j]) => (FN = j.n || {}));
  const zoneP = id => ZF[id] ? Promise.resolve(ZF[id]) : getJ('z/' + id + '.json').then(z => (ZF[id] = z));
  const loadFM = () => FM ? Promise.resolve(FM) : getJ('fate-meta.json').then(j => (FM = { f: j.f || {}, nm: j.nm || {}, an: j.an || {} }), () => (FM = { f: {}, nm: {}, an: {} }));
  // 드랍템: 처음 정보 카드를 열 때 한 번만 받음 (못 받으면 칸을 숨긴 채로 둠 · 다음에 다시 시도)
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  let dHit = new Map();
  const loadDR = () => DR ? Promise.resolve(DR) : getJ('drop.json').then(j => (DR = j || {}));
  // 드랍템 → 그 템을 떨어뜨리는 마물 (검색용 · 처음 찾을 때 한 번 만듦)
  let DRI = null;
  const dropIndex = () => { if (DRI || !DR || !IDX) return DRI; const at = new Map(); IDX.id.forEach((id, i) => at.set(String(id), i)); DRI = []; Object.entries(DR).forEach(([mid, L]) => { const i = at.get(mid); if (i == null) return; L.forEach(e => DRI.push([norm(e[1]), e[1], i, e[3]])); }); return DRI; };
  const dropBox = (id, only) => { const k = rkOf(id); return `${!only && k && !k[2] ? `<div class="rwb"><h6>토벌 보상 <small>${rwNote(k[0])}</small></h6>${rwHTML(k[0], k[1])}</div>` : ''}<div class="drp" data-drop="${id}" hidden></div>`; };
  /* 토벌 보상 — 한 마리 · 기여도를 다 채웠을 때. B급은 그냥 잡으면 없고 매주 받는 수배서로만 받음(게임 데이터 MobHuntReward) */
  const RWI = { al: ['동맹 휘장', 65024], ce: ['센추리오 휘장', 65034], nu: ['마물 사냥 전리품', 65068], po: ['알라그 석판: 시학', 65023], su: ['알라그 석판: 수리', 65122], ki: ['알라그 석판: 기억', 65137], gil: ['길', 65002] };
  const RWD = (R, ex) => {
    if (R === 'B') return [[ex ? (ex < 3 ? 'ce' : 'nu') : 'al', 100], ['gil', 5000]];
    const n = R === 'S' ? 100 : R === 'SS' ? 400 : 40, dt = ex === 5;
    return [ex === 0 ? ['al', n] : [ex < 3 ? 'ce' : 'nu', n], ...(ex === 0 ? [['ce', n / 2]] : []), ['po', { A: 30, S: 100, SS: 200 }[R]],
      ['su', (dt ? { A: 20, S: 80, SS: 100 } : { A: 10, S: 30, SS: 50 })[R]], ...(dt ? [['ki', { A: 10, S: 30, SS: 50 }[R]]] : [])];
  };
  const rwHTML = (R, ex) => `<span class="rwl">${RWD(R, ex).map(([k, n]) => `<span class="rw"><img src="${ICO(RWI[k][1])}" alt="" width="20" height="20" loading="lazy"><span>${esc(RWI[k][0].replace('알라그 석판: ', '석판: '))}</span><b>${n.toLocaleString()}</b></span>`).join('')}</span>`;
  const rwNote = R => R === 'B' ? '매주 받는 B급 수배서로 잡았을 때 · 그냥 잡으면 없어요' : '한 마리 · 기여도를 다 채웠을 때 · 석판은 만렙 직업일 때';
  // 마물 번호 → [등급, 확장, SS 시종]
  let RKM = null;
  const rkOf = id => { if (!RKM && ZS) { RKM = {}; ZS.Z.forEach(z => ['S', 'A', 'B'].forEach(k => (z[k] || []).forEach(m => { RKM[m[0]] = [k === 'S' && m[2] ? 'SS' : k, z.ex, k === 'B' && ssMin(m[0])]; }))); } return RKM && RKM[id]; };
  const RWN = new Set(Object.values(RWI).map(x => x[0]));
  const pctTxt = r => (r >= 10 ? Math.round(r) : +(+r).toFixed(r >= 1 ? 1 : 2)) + '%';
  function fillDrops(sc) {
    if (!sc || !sc.querySelector('[data-drop]')) return;
    loadDR().then(D => sc.querySelectorAll('[data-drop]').forEach(el => {
      const L = (D[el.dataset.drop] || []).filter(d => !(rkOf(el.dataset.drop) && RWN.has(d[1]))).map((d, i) => [d, i]).sort((a, b) => (b[0][2] != null) - (a[0][2] != null) || (b[0][2] || 0) - (a[0][2] || 0) || a[1] - b[1]).map(x => x[0]);
      if (!L.length) { el.hidden = true; el.innerHTML = ''; return; }
      el.innerHTML = `<h6>드랍템 <small>${L.length}개</small></h6><ul>${L.map(([, n, r, ic]) => `<li class="di"><span class="dic">${ic ? `<img src="${ICO(ic)}" alt="" width="36" height="36" loading="lazy">` : ''}</span><span class="dnm">${esc(n)}</span>${r != null ? `<span class="pill dr ok">${pctTxt(r)}</span>` : ''}</li>`).join('')}</ul>`;
      el.hidden = false;
    }), () => {});
  }
  const fateP = id => FF[id] ? Promise.resolve(FF[id]) : getJ('fate/' + id + '.json').then(j => (FF[id] = j.f || []));
  // A·B급 생김새 사진 (tools/mob-rank-photos.py · 못 받으면 칸째 사라짐)
  const rkPic = (id, big) => !big ? `<span class="rpt"><img class="bg" src="./assets/mob/h/${id}t.webp?v=1" alt="" aria-hidden="true" onerror="this.remove()"><img src="./assets/mob/h/${id}.webp?v=1" alt="${esc(nameOf(id))} 생김새" decoding="async" onerror="this.parentNode.remove()"></span>` : `<${big ? 'div' : 'span'} class="${big ? 'rpb' : 'rpt'}"><img src="./assets/mob/h/${id}${big ? '' : 't'}.webp?v=1" alt="${big ? esc(nameOf(id)) + ' 생김새' : ''}" ${big ? '' : 'width="56" height="42" loading="lazy" '}decoding="async" onerror="this.parentNode.remove()"></${big ? 'div' : 'span'}>`;
  const nameOf = id => { const i = IDX && IDX.at[id]; return i != null ? IDX.ko[i] : `#${id}`; };
  const exName = e => (ZS && ZS.EX[e]) || '';
  const rankOf = (z, id) => z.r ? (['S', 'A', 'B'].find(R => (z.r[R] || []).includes(id)) || '') : '';
  const ssOf = (zz, id) => (zz.S || []).some(s => s[0] === id && s[2]);
  const huntZ = z => !!(z.hp || (z.S && z.S.length) || (z.A && z.A.length) || (z.B && z.B.length));
  // SS 소환용 B (면죄된 험담 · 케르의 시종 · 크리스탈라이저 등): 한 확장 모든 지역 B 목록에 같이 들어 있는 마물 → 수배서 대상이 아님
  let SSMIN = null;
  const ssMin = id => { if (!SSMIN) { SSMIN = new Set(); const c = {}; ((ZS && ZS.Z) || []).forEach(z => (z.B || []).forEach(m => { c[m[0]] = (c[m[0]] || 0) + 1; })); Object.keys(c).forEach(k => { if (c[k] > 1) SSMIN.add(+k); }); } return SSMIN.has(id); };
  // 돌발에서 돕는 사람(구출 대상 등)은 레벨이 1로만 적혀 있어 레벨을 안 보여 줌
  const lvI = i => (IDX.lv[i] === '1' && IDX.f[i] === 1 ? '' : lvTxt(IDX.lv[i]));

  /* ---------- 지도 (채집 도우미 · 수첩 지도와 같은 모양) ----------
   * o.pins: [{x, y, r, c, pu}] 마물 자리 · o.marks: [{x, y, cols, n, dm, pu, at}] 번호 붙은 점 · o.lb: 아래 이름표 · o.note: 위 알림 */
  function pie(r, cols) {
    if (cols.length === 1) return `<circle r="${r}" fill="${cols[0]}"/>`;
    const k = cols.length, P = a => `${(r * Math.cos(a)).toFixed(3)} ${(r * Math.sin(a)).toFixed(3)}`;
    return cols.map((c, i) => { const a0 = -Math.PI / 2 + i * 2 * Math.PI / k, a1 = a0 + 2 * Math.PI / k; return `<path d="M0 0 L${P(a0)} A${r} ${r} 0 0 1 ${P(a1)}Z" fill="${c}"/>`; }).join('');
  }
  function mapHTML(z, o, key) {
    const marks = (o.marks || []).map(m => { const R = m.big ? 2.9 : 2.35; return `<g transform="translate(${pct(m.x, z).toFixed(2)} ${pct(m.y, z).toFixed(2)})"${m.dm ? ' class="dm"' : ''}${m.at || ''}><g class="ps">${m.pu ? `<circle class="pu" r="2.6" fill="none" stroke="${m.cols[0]}" stroke-width="2.4" vector-effect="non-scaling-stroke"/>` : ''}<circle r="${R + .55}" fill="${m.gold ? '#f2b705' : '#fff'}"/>${pie(R, m.cols)}<text y="-.02" font-size="${m.n > 9 ? (m.big ? 2.6 : 2.3) : (m.big ? 3 : 2.6)}" text-anchor="middle" dominant-baseline="central" fill="#fff">${m.n}</text></g></g>`; }).join('');
    const pins = (o.pins || []).map(p => `<g transform="translate(${pct(p.x, z).toFixed(2)} ${pct(p.y, z).toFixed(2)})"><g class="ps">${p.pu ? `<circle class="pu" r="2.2" fill="none" stroke="${p.c}" stroke-width="2" vector-effect="non-scaling-stroke"/>` : ''}<circle r="${p.r}" fill="${p.c}" fill-opacity=".38" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/><circle r=".8" fill="${p.c}" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke"/></g></g>`).join('');
    return `<div class="map ld" data-mk="${key}" data-pz="mob:${key}"><div class="mi2" data-pz-layer><img alt="${esc(z.ko)} 지도" src="${MAPURL(z.map)}"><svg viewBox="0 0 100 100" aria-hidden="true">${pins}${marks}</svg></div>
      <span class="mmsg">지도 불러오는 중…</span>${o.note ? `<span class="mnote">${esc(o.note)}</span>` : ''}<span class="mlb">${esc(o.lb || z.ko)}</span></div>`;
  }
  function wireMaps(el) {
    (el || root).querySelectorAll('.map.ld').forEach(mp => {
      const im = mp.querySelector('img'), msg = mp.querySelector('.mmsg'); if (!im) return;
      const ok = () => { im.classList.add('ok'); mp.classList.remove('ld'); if (msg) msg.remove(); };
      if (im.complete && im.naturalWidth) ok(); else { im.onload = ok; im.onerror = () => { mp.classList.remove('ld'); if (msg) msg.textContent = '지도를 못 불러왔어요'; }; }
    });
  }
  // 출현 지점: A·B·S 를 한 번호표로 (같은 자리는 한 점 · 위에서 아래, 왼쪽에서 오른쪽 순서)
  function spawnPts(z) {
    if (z._P) return z._P;
    const P = [], at = {}, get = (x, y) => { const k = (+x).toFixed(1) + ',' + (+y).toFixed(1); if (!(k in at)) { at[k] = P.length; P.push({ x: +x, y: +y, r: {}, mob: {} }); } return P[at[k]]; };
    ['A', 'B', 'S'].forEach(R => (z[R] || []).forEach(p => { get(p[0], p[1]).r[R] = 1; }));
    [['A', 'Aby'], ['B', 'Bby']].forEach(([R, K]) => Object.keys(z[K] || {}).forEach(mid => z[K][mid].forEach(j => { const p = (z[R] || [])[j]; if (p) get(p[0], p[1]).mob[mid] = 1; })));
    ((z.r && z.r.S) || []).filter(mid => !ssOf(ZM[z.id] || {}, mid)).forEach(mid => (z.S || []).forEach(p => { get(p[0], p[1]).mob[mid] = 1; })); // SS 는 S 자리가 아님
    P.sort((a, b) => Math.floor(a.y / 5) - Math.floor(b.y / 5) || a.x - b.x || a.y - b.y); P.forEach((p, i) => { p.n = i + 1; });
    return (z._P = P);
  }
  function marksOf(z, show, focus) {
    return spawnPts(z).map(p => { const V = ['A', 'B', 'S'].filter(R => p.r[R] && show[R]); if (!V.length) return null; return { x: p.x, y: p.y, n: p.n, cols: V.map(R => RC[R]), dm: !!(focus && !p.mob[focus]) }; }).filter(Boolean);
  }
  const ptsOfMob = (z, id) => spawnPts(z).filter(p => p.mob[id]).map(p => p.n);
  function mobPins(z, id) {
    const pts = (z.m || []).filter(m => m[0] === id).sort((a, b) => b[4] - a[4]);
    return pts.map((m, i) => ({ x: m[1], y: m[2], r: Math.max(1.6, Math.min(3.4, 1.3 + Math.sqrt(m[4] || 1) * .32)), c: '#6d4fe0', pu: i === 0, m }));
  }
  const centerOf = pts => pts.length ? { x: pts.reduce((a, p) => a + p.x, 0) / pts.length, y: pts.reduce((a, p) => a + p.y, 0) / pts.length } : null;
  const exSeg = (cur, attr, lbl) => `<div class="seg" role="tablist" aria-label="${lbl || '확장'}">${ZS.EX.map((n, i) => `<button type="button" role="tab" class="${i === cur ? 'on' : ''}" data-${attr}="${i}" aria-selected="${i === cur}">${esc(n)}</button>`).join('')}</div>`;

  /* ---------- 화면 틀 ---------- */
  function shell() {
    root = document.createElement('div'); root.className = 'jmb';
    host.innerHTML = ''; host.appendChild(root);
    root.innerHTML = `<header class="hd"><div><h1>🐾 마물사전</h1><p>마물 이름 찾기 · A·B급 지역 지도 · S급 소환 조건 · 돌발 위치</p></div>
      <div class="seg" role="tablist" aria-label="마물사전" data-top>${TABS.map(([k, e, t]) => `<button type="button" role="tab" data-mt="${k}"><span aria-hidden="true">${e}</span>${t}</button>`).join('')}</div></header>
      <div class="bd"></div><div class="toast" role="status" aria-live="polite"></div>`;
    body = root.querySelector('.bd'); bodyTab = ''; fMode = '';
    root.addEventListener('click', onClick);
    root.addEventListener('input', e => { if (e.target.matches('[data-q]')) { st.q = e.target.value; st.lim = 120; clearTimeout(root._qt); root._qt = setTimeout(findBody, 90); } });
    // A·B급: 확장 알약에 마우스를 올리거나(포커스) 누르면 지역 칩 펼침
    root.addEventListener('pointerover', e => { const b = e.target.closest('[data-abx]'); if (b && e.pointerType === 'mouse') flyOpen(+b.dataset.abx, b); if (e.target.closest('[data-pk]')) clearTimeout(flyT); });
    root.addEventListener('pointerout', e => { const pk = e.target.closest('[data-pk]'); if (pk && e.pointerType === 'mouse' && !(e.relatedTarget && pk.contains(e.relatedTarget))) flyClose(260); });
    root.addEventListener('focusin', e => { const b = e.target.closest('[data-abx]'); if (b && b.matches(':focus-visible')) flyOpen(+b.dataset.abx, b); else if (e.target.closest('[data-fly]')) clearTimeout(flyT); });
    root.addEventListener('focusout', e => { const pk = e.target.closest('[data-pk]'); if (pk && !(e.relatedTarget && pk.contains(e.relatedTarget))) flyClose(120); });
    root.addEventListener('keydown', e => { if (e.key === 'Escape' && flyK != null) flyClose(0); });
  }
  function onClick(e) {
    const t = e.target, g = s => t.closest(s);
    let b;
    if (flyK != null && !g('[data-pk]')) flyClose(0);
    if ((b = g('[data-mt]'))) { if (b.dataset.mt !== tab) { tab = b.dataset.mt; draw(true); } return; }
    if (g('[data-retry]')) { bodyTab = ''; draw(true); return; }
    // 검색 결과
    if ((b = g('[data-kind]'))) { st.kind = b.dataset.kind; st.lim = 120; findList(); return; }
    if (g('[data-qx]')) { const q = root.querySelector('[data-q]'); st.q = ''; if (q) { q.value = ''; q.focus(); } findBody(); return; }
    if (g('[data-more]')) { st.lim += 200; findList(); return; }
    if ((b = g('[data-mob]'))) { const i = +b.dataset.mob; st.sel = IDX.id[i]; st.selZ = IDX.z[i][0] || 0; root.querySelectorAll('.fd .r.sel').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); findPanel(true); return; }
    if ((b = g('[data-selz]'))) { st.selZ = +b.dataset.selz; findPanel(); return; }
    if ((b = g('[data-tozone]'))) { openZone(+b.dataset.tozone, +b.dataset.mobid || 0); return; }
    // A·B급
    if ((b = g('[data-abx]'))) {
      const k = +b.dataset.abx, was = flyK === k;
      st.zex = k;
      if (k >= 0 && !(ZM[st.zid] && ZM[st.zid].ex === k)) { const f = ZS.Z.find(z => z.ex === k && huntZ(z)); st.zid = f ? f.id : 0; st.focus = 0; st.pick = 0; zoneBody(); }
      abTop();
      if (was && e.pointerType !== 'mouse' && e.detail) flyClose(0); else flyOpen(k, b);
      return;
    }
    if ((b = g('[data-zid]'))) { st.zid = +b.dataset.zid; if (st.zex >= 0) st.zex = ZM[st.zid].ex; st.focus = 0; st.pick = 0; flyClose(0); abTop(); zoneBody(); return; }
    if (g('[data-zx]')) { st.zid = 0; st.focus = 0; st.pick = 0; abTop(); zoneBody(); return; }
    if ((b = g('[data-sw]'))) { const R = b.dataset.sw; st.show[R] = !st.show[R]; zoneMap(); return; }
    if ((b = g('[data-focus]'))) { const id = +b.dataset.focus, R = b.dataset.r; st.focus = st.focus === id ? 0 : id; st.pick = 0; if (st.focus && R) st.show[R] = true; zoneMarks(); zoneMap(); return; }
    if ((b = g('[data-tos]'))) { if (!tabOk('s')) { toast('S급 소환 화면을 볼 권한이 없어요'); return; } st.sex = +b.dataset.tos; tab = 's'; draw(true); return; }
    // S급 소환
    if ((b = g('[data-sex]'))) { st.sex = +b.dataset.sex; sView(); return; }
    if ((b = g('[data-sgo]'))) { const zid = +b.dataset.sgo, z = ZM[zid]; if (!z) return; if (!tabOk('ab')) { toast('A·B급 화면을 볼 권한이 없어요'); return; } st.show = { A: false, B: false, S: true }; openZone(zid, 0); return; }
    // 돌발
    if ((b = g('[data-fnoev]'))) { st.fnoev = !st.fnoev; fList(); return; }
    if ((b = g('[data-ftag]'))) { const k = b.dataset.ftag; if (!k) st.ftags.clear(); else if (st.ftags.has(k)) st.ftags.delete(k); else st.ftags.add(k); fList(); return; }
    if ((b = g('[data-fach]'))) { achToggle(+b.dataset.fach); return; }
    if ((b = g('[data-fex]'))) { st.fex = +b.dataset.fex; st.fz = 0; st.fsel = 0; fView(); return; }
    if ((b = g('[data-fz]'))) { st.fz = +b.dataset.fz; st.fsel = 0; fView(); return; }
    if ((b = g('[data-fsel]'))) { const id = +b.dataset.fsel; st.fsel = st.fsel === id ? 0 : id; fSel(!!b.closest('.map')); return; }
  }
  // 지역 열기 → A·B급 탭 (mobId 가 있으면 그 마물 자리를 찍음)
  function openZone(zid, mobId) {
    if (!tabOk('ab')) { toast('A·B급 화면을 볼 권한이 없어요'); return; }
    const z = ZM[zid]; if (!z) return;
    tab = 'ab'; st.zex = z.ex; st.zid = zid; st.focus = 0; st.pick = mobId || 0;
    bodyTab = ''; draw(true); try { window.scrollTo({ top: 0 }); } catch (e) {}
  }
  function draw(anim) {
    if (!TABS.some(([k]) => k === tab && tabOk(k))) { const f = TABS.find(([k]) => tabOk(k)); tab = f ? f[0] : ''; }
    root.querySelectorAll('[data-mt]').forEach(b => { b.hidden = !tabOk(b.dataset.mt); b.classList.toggle('on', b.dataset.mt === tab); b.setAttribute('aria-selected', b.dataset.mt === tab); });
    slide(root.querySelector('[data-top]'), 'top');
    if (!tab) { bodyTab = ''; body.innerHTML = '<div class="emp"><b>볼 수 있는 화면이 없어요</b>관리자에게 권한을 받아 주세요.</div>'; return; }
    const need = tab === 'find' || tab === 'ab' ? loadBase() : tab === 'fate' ? loadFN() : Promise.all([loadZones(), loadSR()]), ready = tab === 'find' || tab === 'ab' ? !!IDX : tab === 'fate' ? !!FN : !!(ZS && SR);
    if (!ready) {
      bodyTab = ''; body.innerHTML = '<div class="emp">마물사전 불러오는 중…</div>';
      need.then(() => { if (root && root.isConnected) draw(anim); }, e => { body.innerHTML = `<div class="emp"><b>마물사전을 못 불러왔어요</b>${esc(e.message)}<br><button type="button" data-retry>다시 시도</button></div>`; });
      return;
    }
    if (tab === 'find') findView(); else if (tab === 'ab') abView(); else if (tab === 's') sView(); else fView();
    if (anim) { body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); }
  }

  /* ---------- 🔍 검색 (검색창만) ---------- */
  function findView() {
    if (bodyTab !== 'find') {
      bodyTab = 'find'; fMode = '';
      body.innerHTML = `<div class="fd"><label class="search">${SRCH}<input type="search" data-q enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="마물 이름 · 초성(ㄱㄷㄱㅁ) · A / B / S" aria-label="마물 이름 찾기"><button type="button" class="x" data-qx aria-label="지우기" hidden>✕</button></label><div data-fb></div></div>`;
      body.querySelector('[data-q]').value = st.q;
    }
    findBody();
  }
  // 검색어가 없으면 안내 한 줄 · 있으면 결과 목록
  function findBody() {
    if (!body || bodyTab !== 'find' || !IDX) return;
    const fb = body.querySelector('[data-fb]'), qx = body.querySelector('[data-qx]'); if (!fb) return;
    if (qx) qx.hidden = !st.q;
    if (norm(st.q)) {
      if (fMode !== 'res') { fMode = 'res'; fb.innerHTML = `<div class="flt"><div class="chips" data-kinds></div></div><div class="two"><div class="resw"><div class="rhd" data-rhd></div><div class="card rows" data-res></div><div data-morew></div></div><aside class="pnl" data-pnl></aside></div>`; findPanel(); }
      findList();
    } else if (fMode !== 'hint') { fMode = 'hint'; fb.innerHTML = `<p class="fhint">마물 이름 일부 · 초성 · 드랍템 이름을 넣거나, A · B · S 를 넣으면 그 등급 마물만 모아서 나오는 곳과 지도가 보입니다. 지역별 A·B급은 🅰️ A·B급 탭에서 보세요.</p>`; }
  }
  function findList() {
    if (!body || bodyTab !== 'find' || fMode !== 'res' || !IDX) return;
    const q = norm(st.q), qc = /^[ㄱ-ㅎ]+$/.test(q), rq = (q.match(/^([abs])급?$/i) || [])[1];
    const RF = rq ? { s: 16, a: 8, b: 4 }[rq.toLowerCase()] : 0;
    const hit = [], cnt = { all: 0, hunt: 0, fate: 0 }, seen = new Set(); dHit = new Map();
    for (let i = 0; i < IDX.n; i++) {
      let sc = 3;
      const kn = IDX.kn[i], fr = IDX.f[i] & 28, rk = fr & 16 ? 16 : fr & 8 ? 8 : fr & 4 ? 4 : 0;
      if (RF) { if (rk !== RF) continue; sc = 1; }
      else { const p = qc ? IDX.ch[i].indexOf(q) : kn.indexOf(q); if (p < 0) continue; sc = kn === q ? 0 : p === 0 ? 1 : 2; }
      const f = IDX.f[i]; cnt.all++; if (f & 28) cnt.hunt++; if (f & 1) cnt.fate++;
      if (st.kind === 'hunt' && !(f & 28)) continue; if (st.kind === 'fate' && !(f & 1)) continue;
      hit.push([sc, IDX.ko[i].length, i]); seen.add(i);
    }
    // 드랍템 이름으로도 찾기: 그 템을 떨어뜨리는 마물을 뒤에 붙임
    const DX = !RF && !qc && q.length >= 2 && dropIndex();
    if (DX) for (const [kn, nm, i] of DX) { if (seen.has(i) || kn.indexOf(q) < 0) continue; const f = IDX.f[i];
      if (st.kind === 'hunt' && !(f & 28)) continue; if (st.kind === 'fate' && !(f & 1)) continue;
      seen.add(i); dHit.set(i, nm); cnt.all++; if (f & 28) cnt.hunt++; if (f & 1) cnt.fate++; hit.push([kn === q ? 3 : 4, IDX.ko[i].length, i]); }
    if (!DR && !RF && !qc && q.length >= 2) loadDR().then(() => { if (norm(st.q) === q) findList(); }, () => {});
    hit.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    const kinds = body.querySelector('[data-kinds]');
    kinds.innerHTML = KINDS.map(([k, t]) => `<button type="button" class="chip${st.kind === k ? ' on' : ''}" data-kind="${k}" aria-pressed="${st.kind === k}">${t} <b>${cnt[k].toLocaleString()}</b></button>`).join('');
    slide(kinds, 'kind');
    body.querySelector('[data-rhd]').innerHTML = `<span>「${esc(st.q.trim())}」 ${hit.length.toLocaleString()}마리</span><span>${RF ? `${rq.toUpperCase()}급 마물만` : qc ? '초성으로 찾는 중' : dHit.size ? `🎁 드랍템으로 찾은 마물 ${dHit.size}` : ''}</span>`;
    const res = body.querySelector('[data-res]'), show = hit.slice(0, st.lim);
    res.innerHTML = show.length ? show.map(([, , i]) => rowHTML(i)).join('') : `<div class="ph">찾는 마물이 없어요<br>띄어쓰기 없이 이름 일부만 넣어 보세요</div>`;
    body.querySelector('[data-morew]').innerHTML = hit.length > st.lim ? `<button type="button" class="more" data-more>더 보기 (${(hit.length - st.lim).toLocaleString()}마리 남음)</button>` : '';
  }
  function zonesTxt(i) { const zs = IDX.z[i]; if (!zs.length) return '지역 모름'; const a = ZM[zs[0]]; return `${esc(a ? a.ko : '')}${zs.length > 1 ? ` <small>외 ${zs.length - 1}곳</small>` : ''}`; }
  function tagsHTML(i) {
    const f = IDX.f[i], t = [];
    if (f & 16) t.push('<span class="rk S">S</span>'); else if (f & 8) t.push('<span class="rk A">A</span>'); else if (f & 4) t.push('<span class="rk B">B</span>');
    if (f & 1) t.push('<span class="pill org xs">돌발</span>');
    return t.join('');
  }
  function rowHTML(i) {
    const id = IDX.id[i], lv = lvI(i);
    return `<button type="button" class="r${st.sel === id ? ' sel' : ''}" data-mob="${i}"><span class="nmw"><span class="nm">${esc(IDX.ko[i])}</span><span class="mz">${zonesTxt(i)}${lv ? ` · Lv${lv}` : ''}</span></span>
      <span class="lv">${lv ? 'Lv' + lv : ''}</span><span class="zn zcol">${zonesTxt(i)}</span><span class="tags">${dHit.has(i) ? `<span class="pill org xs dt" title="${esc(dHit.get(i))} 드랍">🎁 ${esc(dHit.get(i))}</span>` : ''}${tagsHTML(i)}</span></button>`;
  }
  function findPanel(scroll) {
    const el = body && body.querySelector('[data-pnl]'); if (!el) return;
    const i = st.sel ? IDX.at[st.sel] : null;
    if (i == null) { el.innerHTML = `<div class="glass ph">마물을 누르면 지도에 자리가 찍혀요<br>같은 자리에 자주 기록될수록 동그라미가 커요</div>`; return; }
    const id = st.sel, zs = IDX.z[i], zid = st.selZ || zs[0];
    const chips = zs.length > 1 ? `<div class="chips">${zs.map(z => `<button type="button" class="chip${z === zid ? ' on' : ''}" data-selz="${z}" aria-pressed="${z === zid}">${esc(ZM[z] ? ZM[z].ko : z)}</button>`).join('')}</div>` : '';
    const lv = lvI(i);
    const head = `<div class="t"><span class="nm">${esc(IDX.ko[i])}</span>${lv ? `<span class="pill gray">Lv${lv}</span>` : ''}${tagsHTML(i).replace(' xs', '')}</div>`;
    if (!zid) { el.innerHTML = `<div class="card info">${head}<div class="sub">어느 지역에서 나오는지 기록이 없어요.</div>${dropBox(id)}</div>`; fillDrops(el); return; }
    el.innerHTML = `${chips}<div class="map ld"><span class="mmsg">지도 불러오는 중…</span></div><div class="card info">${head}</div>`;
    slide(el.querySelector(':scope > .chips'), 'selz');
    if (scroll && matchMedia('(max-width:900px)').matches) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    zoneP(zid).then(z => {
      if (st.sel !== id || (st.selZ || zs[0]) !== zid || !el.isConnected) return;
      const R = rankOf(z, id), pins = mobPins(z, id), mk = R ? marksOf(z, { [R]: 1 }, id) : [];
      const f = pins[0] || centerOf(mk);
      const note = !pins.length && !mk.length ? '이 지역에서 나오지만 정확한 자리 기록은 없어요' : R ? `${RN[R]} 출현 지점 ${mk.length}곳 · 번호는 지역 화면과 같아요` : '';
      const co = pins.slice(0, 6).map(p => `<span>X ${fmtC(p.x)} Y ${fmtC(p.y)}${p.m[3] ? ` <small style="color:var(--sub);font-weight:600">Lv${esc(lvTxt(p.m[3]))}</small>` : ''}</span>`).join('');
      const mapEl = el.querySelector('.map');
      mapEl.outerHTML = mapHTML(z, { pins, marks: mk, f, note, lb: `${z.ko}${pins[0] ? ` · X ${fmtC(pins[0].x)} Y ${fmtC(pins[0].y)}` : ''}` }, 'f');
      const info = el.querySelector('.info');
      info.insertAdjacentHTML('beforeend', `${R === 'A' || R === 'B' ? rkPic(id, 1).replace('"rpb"', '"rpb fnd"') : ''}${co ? `<div class="co">${co}${pins.length > 6 ? `<span style="color:var(--sub)">외 ${pins.length - 6}곳</span>` : ''}</div>` : ''}${pins.some(p => p.m[5]) ? '<div class="sub">돌발 임무 때만 나오는 자리가 섞여 있어요.</div>' : ''}${huntZ(ZM[zid] || {}) && tabOk('ab') ? `<div class="chips" style="margin-top:8px"><button type="button" class="chip" data-tozone="${zid}" data-mobid="${id}">🗺️ ${esc(z.ko)} A·B급 지도</button></div>` : ''}${dropBox(id)}`);
      wireMaps(el); fillDrops(el);
    }, e => { const m = el.querySelector('.map'); if (m) m.outerHTML = `<div class="emp"><b>지역 정보를 못 불러왔어요</b>${esc(e.message)}</div>`; const inf = el.querySelector('.info'); if (inf) { inf.insertAdjacentHTML('beforeend', dropBox(id)); fillDrops(el); } });
  }

  /* ---------- 🅰️ A·B급 (확장 → 지역 펼침 → 지도 · A·B급 목록 · A급 공략) ---------- */
  function abView() {
    if (st.zex == null) st.zex = 0; // 처음엔 신생
    if (st.zid && !ZM[st.zid]) st.zid = 0;
    if (st.zid && st.zex >= 0 && ZM[st.zid].ex !== st.zex) st.zex = ZM[st.zid].ex;
    if (!st.zid && st.zex >= 0 && bodyTab !== 'ab') { const f = ZS.Z.find(z => z.ex === st.zex && huntZ(z)); st.zid = f ? f.id : 0; }
    if (bodyTab !== 'ab') {
      bodyTab = 'ab'; fMode = ''; flyK = null;
      body.innerHTML = `<div class="pk" data-pk><div class="pkr"><div class="seg" role="tablist" aria-label="확장" data-abseg>${[[-1, '전체']].concat(ZS.EX.map((n, i) => [i, n])).map(([k, t]) => `<button type="button" role="tab" data-abx="${k}" aria-haspopup="true">${esc(t)}</button>`).join('')}</div><span class="pkz" data-pkz></span></div><div class="fly" data-fly></div></div><div data-zbody></div>`;
    }
    abTop(); zoneBody();
  }
  function abTop() {
    const sg = body.querySelector('[data-abseg]'), pz = body.querySelector('[data-pkz]'); if (!sg) return;
    sg.querySelectorAll('[data-abx]').forEach(b => { const on = +b.dataset.abx === st.zex; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    slide(sg, 'abx');
    const z = ZM[st.zid];
    pz.innerHTML = z ? '' : '<span class="pkh">확장 알약에 올리거나 눌러 지역을 고르세요</span>';
    if (flyK != null) flyFill(flyK);
  }
  const flyZones = k => ZS.Z.filter(z => (k < 0 || z.ex === k) && huntZ(z));
  function flyFill(k) {
    const fl = body && body.querySelector('[data-fly]'); if (!fl) return;
    const chip = z => `<button type="button" class="chip hz${z.id === st.zid ? ' on' : ''}" data-zid="${z.id}" aria-pressed="${z.id === st.zid}">${esc(z.ko)}</button>`;
    const grp = (h, L) => `${h ? `<h5>${esc(h)}</h5>` : ''}<div class="chips" data-flyc="${h || k}">${L.map(chip).join('')}</div>`;
    fl.innerHTML = k < 0 ? ZS.EX.map((n, i) => { const L = flyZones(i); return L.length ? grp(n, L) : ''; }).join('') : grp(exName(k), flyZones(k));
    fl.querySelectorAll('[data-flyc]').forEach(c => slide(c, 'fly' + c.dataset.flyc));
  }
  function flyOpen(k, b) {
    clearTimeout(flyT);
    const pk = body && body.querySelector('[data-pk]'), fl = pk && pk.querySelector('[data-fly]'); if (!fl) return;
    if (flyK !== k || !fl.classList.contains('on')) flyFill(k);
    flyK = k; fl.classList.add('on');
    const sg = pk.querySelector('[data-abseg]'), x = b ? b.offsetLeft - sg.scrollLeft + sg.offsetLeft : 0;
    fl.style.left = Math.max(0, Math.min(x, pk.clientWidth - fl.offsetWidth)) + 'px';
    pk.querySelectorAll('[data-abx]').forEach(x => x.setAttribute('aria-expanded', +x.dataset.abx === k));
  }
  function flyClose(ms) {
    clearTimeout(flyT);
    const go = () => { const fl = body && body.querySelector('[data-fly]'); flyK = null; if (fl) fl.classList.remove('on'); if (body) body.querySelectorAll('[data-abx]').forEach(x => x.setAttribute('aria-expanded', 'false')); };
    if (ms) flyT = setTimeout(go, ms); else go();
  }
  function zoneBody() {
    const el = body.querySelector('[data-zbody]'), zid = st.zid; if (!el) return;
    if (!zid) { el.innerHTML = '<div class="emp">위 확장 알약에 마우스를 올리거나 눌러 지역을 골라 주세요.</div>'; return; }
    const zz = ZM[zid];
    el.innerHTML = `<div class="zh"><h2>${esc(zz.ko)}</h2><small>${esc(exName(zz.ex))}</small></div><div class="emp">${esc(zz.ko)} 불러오는 중…</div>`;
    zoneP(zid).then(z => {
      if (st.zid !== zid || !el.isConnected) return;
      if (st.pick) { const R = rankOf(z, st.pick); if (R) { st.focus = st.pick; st.show[R] = true; st.pick = 0; } }
      el.innerHTML = `<div class="zh"><h2>${esc(zz.ko)}</h2><small>${esc(exName(zz.ex))}</small></div>
        <div class="zg"><div class="zl"><div class="card mks" data-mks></div></div><div class="zm" data-zr></div></div>
`;
      zoneMarks(); zoneMap();
    }, e => { if (st.zid === zid) el.innerHTML = `<div class="emp"><b>지역 정보를 못 불러왔어요</b>${esc(e.message)}<br><button type="button" data-retry>다시 시도</button></div>`; });
  }
  // 이 지역 A·B급 목록 (이름을 누르면 그 마물 자리만 진하게)
  function zoneMarks() {
    const el = body && body.querySelector('[data-mks]'), z = ZF[st.zid]; if (!el || !z) return;
    const R = z.r || {}, out = [];
    ['A', 'B'].forEach(k => {
      const L = (R[k] || []).slice().sort((a, b) => (k === 'B') * (ssMin(a) - ssMin(b)));
      if (!L.length) return;
      out.push(`<div class="mkg"><b>${RN[k]}</b><small>${rwNote(k)}</small>${rwHTML(k, ZM[z.id] ? ZM[z.id].ex : 0)}</div><div class="mkc">`);
      L.forEach(id => {
        const ns = ptsOfMob(z, id);
        out.push(`<div class="mkr" data-row="${id}"><button type="button" class="lgm${st.focus === id ? ' on' : ''}" data-focus="${id}" data-r="${k}" aria-pressed="${st.focus === id}">${rkPic(id)}<span class="rk ${k}">${k}</span><span class="nm">${esc(nameOf(id))}</span><small>${k === 'B' && ssMin(id) ? 'SS 소환용' : ns.length ? `점 ${ns.length}곳` : ''}</small>${st.focus === id && ns.length ? `<span class="ns">출현 지점 ${ns.join(' · ')}</span>` : ''}${k === 'A' && z.a && z.a[id] ? `<span class="agh" aria-hidden="true">${st.focus === id ? '공략 접기 ▴' : '공략 ▾'}</span>` : ''}</button>${k === 'A' && st.focus === id ? aGuide(z, id) : ''}${st.focus === id ? dropBox(id, 1) : ''}</div>`);
      });
      out.push('</div>');
    });
    el.innerHTML = `<div class="mkh"><b>${esc(ZM[z.id] ? ZM[z.id].ko : '')} A·B급</b></div>
      ${out.join('') || '<div class="ph">이 지역엔 A·B급 마물이 없어요</div>'}<div class="lgh">마물을 누르면 나오는 점만 지도에 진하게 보여요 · 같은 번호는 같은 자리</div>`;
    fillDrops(el);
  }
  function zoneMap() {
    const el = body && body.querySelector('[data-zr]'), z = ZF[st.zid]; if (!el || !z) return;
    const has = { A: (z.A || []).length, B: (z.B || []).length, S: (z.S || []).length }, any = has.A || has.B || has.S;
    const mk = any ? marksOf(z, st.show, st.focus) : [], pins = st.pick ? mobPins(z, st.pick) : [];
    const pi = st.pick ? IDX.at[st.pick] : null;
    const f = pins[0] || centerOf(mk.filter(m => !m.dm)) || centerOf(mk);
    const note = st.pick && !pins.length ? `${nameOf(st.pick)} · 정확한 자리 기록은 없어요` : any && !mk.length ? '스위치를 켜면 출현 지점이 보여요' : '';
    const sws = any ? `<div class="sws">${['A', 'B', 'S'].filter(R => has[R]).map(R => `<button type="button" class="sw" role="switch" data-sw="${R}" aria-checked="${!!st.show[R]}"><i aria-hidden="true"></i><span>${RN[R]} 출현 지점</span><b>${spawnPts(z).filter(p => p.r[R]).length}</b></button>`).join('')}</div>` : '';
    el.innerHTML = `${sws}${mapHTML(z, { marks: mk, pins, f, note, lb: pins[0] ? `${nameOf(st.pick)} · X ${fmtC(pins[0].x)} Y ${fmtC(pins[0].y)}` : z.ko }, 'z' + z.id)}
      ${pi != null ? `<div class="card info"><div class="t"><span class="nm">${esc(IDX.ko[pi])}</span>${tagsHTML(pi).replace(' xs', '')}</div>${pins.length ? `<div class="co">${pins.slice(0, 6).map(p => `<span>X ${fmtC(p.x)} Y ${fmtC(p.y)}</span>`).join('')}</div>` : ''}${dropBox(st.pick)}</div>` : ''}`;
    wireMaps(el); fillDrops(el);
  }
  // A급을 누르면 그 줄 바로 아래에 공략
  function aGuide(z, id) {
    const a = z.a && z.a[id]; if (!a) return '';
    return `<div class="agd">${(a.tips || []).length ? `<ul>${a.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${(a.skills || []).length ? `<div class="sk">${a.skills.map(k => `<div><b>${esc(k.ko)}</b>${esc(k.how)}</div>`).join('')}</div>` : ''}</div>`;
  }

  /* ---------- 👑 S급 소환 ---------- */
  // data/mob/srank.json { S: [{ i 번호, n 이름, x 확장, z 지역 | ss 1 · zs [지역들] · sv 시종, k 조건 종류, h 설명, st 차례, et [에오르제아 시], w [날씨], mo 달,
  //   r [처치 뒤 최소, 최대, 점검 뒤 최소, 최대](시간), rn 대기 시간 메모, vn 확인 필요 메모(있으면 확인 필요) }] }
  const KC = { '채집': 'ok', '낚시': 'ok', '아이템 버리기': 'ok', '제작': 'ok', '음식': 'ok', '꼬마 친구': 'pur', '지점': 'pur', '청마도사': 'pur', '장비': 'pur', '여럿': 'pur', '날씨': 'blue', '달': 'blue', '시간': 'blue', '마물 처치': 'org', '돌발': 'org', 'B급 마물': 'org', '마물 유도': 'org', '길드의뢰': 'org', 'S급 처치': 'red', '시종 4마리': 'red' };
  const sPills = s => {
    const p = (s.k || []).filter(k => !((k === '날씨' && s.w) || (k === '달' && s.mo) || (k === '시간' && s.et))).map(k => `<span class="pill ${KC[k] || 'gray'}">${esc(k)}</span>`);
    if (s.et) p.push(`<span class="pill blue">에오르제아 ${s.et[0]}시~${s.et[1]}시</span>`);
    if (s.w) p.push(`<span class="pill blue">날씨 ${esc(s.w.join('·'))}</span>`);
    if (s.mo) p.push(`<span class="pill blue">${esc(s.mo)}</span>`);
    return p.length ? `<div class="chips">${p.join('')}</div>` : '';
  };
  const sVf = () => '';
  const sHow = s => `<p class="sa-how">${esc(s.h)}</p>${(s.st || []).length ? `<ol class="sa-st">${s.st.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}`;
  function sBar(lb, a, b, sc) {
    const one = a === b, L = a / sc * 100, R = b / sc * 100, tk = (v, tf) => `<span style="left:${v / sc * 100}%${tf ? ';transform:' + tf : ''}">${v}</span>`;
    return `<div class="sa-tl"><div class="sa-lb"><b>${lb}</b><span>${one ? `약 ${a}시간부터` : `${a}~${b}시간`}</span></div>
      <div class="sa-bar"><i class="w" style="left:${L}%;width:${Math.max(R - L, 1.6)}%"></i><i class="o" style="left:${R}%;right:0"></i></div>
      <div class="sa-tk"><span style="left:0">0시간</span>${one ? tk(a) : tk(a, 'translateX(calc(-100% - 3px))') + tk(b, 'translateX(3px)')}</div></div>`;
  }
  const sLeg = '<div class="sa-leg"><span><i></i>못 나옴</span><span><i class="w"></i>나올 수 있음</span><span><i class="o"></i>조건만 채우면 나옴</span></div>';
  // 마물 사진 (왼쪽 세로 · 휴대폰은 위 띠) — 사진이 없으면 빈 틀만
  const sPh = (s, zn) => `<figure class="sa-ph"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m4 18 5-5 3 3 3-3 5 5"/></svg><img src="./assets/mob/s/${s.i}.jpg" width="400" height="520" loading="lazy" decoding="async" alt="${esc(s.n)}" onerror="this.remove()">${zn ? `<span class="sa-zp">${esc(zn)}</span>` : ''}</figure>`;
  function sCard(s, sc) {
    const r = s.r, zz = ZM[s.z];
    return `<article class="glass sa-card" data-smob="${s.i}">${sPh(s, zz && zz.ko)}<div class="sa-l"><div class="sa-t"><span class="rk S">S</span><span class="nm">${esc(s.n)}</span>${sVf(s)}</div>${sPills(s)}${s.w ? `<button type="button" class="wxgo" data-wxgo="s:${s.i}">다음 날씨 보기</button>` : ''}${sHow(s)}</div>
      <div class="sa-r"><h4>다시 나오기까지</h4>${r ? sBar('처치한 뒤', r[0], r[1], sc) + sBar('점검 뒤', r[2], r[3], sc) + sLeg : '<p class="sa-hint">대기 시간 자료가 아직 없어요.</p>'}</div></article>`;
  }
  function ssCard(s) {
    const zs = (s.zs || []).map(id => ZM[id]).filter(Boolean);
    const F = [['S급 처치', '이 확장 지역 어디서든 S급이 쓰러집니다'], ['확률', '쓰러질 때마다 정해진 대기 시간 없이 확률로 알림이 나옵니다'], ['시종 4마리', `「${s.sv}」 4마리가 지역 안에 나타납니다`], [s.n, '4마리를 모두 쓰러뜨리면 나타납니다']];
    return `<article class="glass sa-card sa-ss">${sPh(s, exName(s.x))}<div class="sa-sb"><div class="sa-t"><span class="rk SS">SS</span><span class="nm">${esc(s.n)}</span>${sVf(s)}</div>${sPills(s)}
      <div class="sa-flow">${F.map(([b, t], i) => `${i ? '<span class="sa-fa" aria-hidden="true">→</span>' : ''}<div class="sa-fs${i === 3 ? ' last' : ''}"><b>${esc(b)}</b><span>${esc(t)}</span></div>`).join('')}</div>
      ${sHow(s)}${zs.length ? `<div class="sa-zs"><b>나오는 지역</b><div class="chips">${zs.map(z => `<span class="pill gray">${esc(z.ko)}</span>`).join('')}</div></div>` : ''}</div></article>`;
  }
  const loadSR = () => SR ? Promise.resolve(SR) : getJ('srank.json').then(j => (SR = j.S || []));
  function sView() {
    if (st.sex < 0) st.sex = 0; // 처음엔 신생
    bodyTab = 's'; fMode = '';
    const ex = st.sex, L = SR.filter(s => s.x === ex), go = tabOk('find');
    const ord = {}; ZS.Z.forEach((z, i) => { ord[z.id] = i; });
    const S = L.filter(s => !s.ss && ZM[s.z]).sort((a, b) => ord[a.z] - ord[b.z]), SS = L.filter(s => s.ss);
    const sc = Math.ceil(Math.max(1, ...S.map(s => s.r ? s.r[1] : 0)) * 1.12 / 10) * 10;
    body.innerHTML = `${exSeg(ex, 'sex')}<div class="rwt">${['S', 'SS'].filter(k => k === 'S' ? S.length : SS.length).map(k => `<div><span class="rk ${k}">${k}</span>${rwHTML(k, ex)}</div>`).join('')}<small>${rwNote('S')}</small></div><p class="sa-top">막대는 S급이 다시 나올 수 있는 때입니다. 「점검 뒤」는 점검 뒤로 한 번도 나오지 않았을 때 서버가 다시 켜진 시각부터 셉니다. 때가 되어도 소환 조건을 채워야 나타납니다.</p>
      ${S.length || SS.length ? '' : '<div class="emp" style="margin-top:14px">이 확장에는 S급 소환 조건 자료가 없어요</div>'}
      ${S.map(s => { const zz = ZM[s.z]; return `<section class="sz"><div class="szh"><h2>${esc(zz.ko)}</h2><small>${esc(exName(zz.ex))}</small>${go && (zz.S || []).length ? `<button type="button" class="chip" data-sgo="${zz.id}">📍 S급 출현 지점 보기</button>` : ''}</div>${sCard(s, sc)}</section>`; }).join('')}
      ${SS.map(s => `<section class="sz"><div class="szh"><h2>${esc(exName(ex))} SS급</h2><small>이 확장 지역 전부</small></div>${ssCard(s)}</section>`).join('')}`;
    slide(body.querySelector(':scope > .seg'), 'sex');
  }

  /* ---------- ⭐ 돌발 ---------- */
  function fView() {
    bodyTab = 'fate'; fMode = '';
    if (st.fex < 0) st.fex = 0; // 처음엔 신생
    const Z = ZS.Z.filter(z => z.ex === st.fex && FN[z.id]);
    if (!st.fz || !Z.some(z => z.id === st.fz)) st.fz = Z.length ? Z[0].id : 0;
    body.innerHTML = `<div class="zt"><div class="ftop">${exSeg(st.fex, 'fex')}<div class="chips ftg" role="group" aria-label="돌발 종류로 거르기 (여럿 고르기)" data-ftg>${fTagChips()}</div></div><div class="chips" data-fzc>${Z.map(z => `<button type="button" class="chip hz${z.id === st.fz ? ' on' : ''}" data-fz="${z.id}" aria-pressed="${z.id === st.fz}">${esc(z.ko)} <b>${FN[z.id]}</b></button>`).join('')}</div></div><div data-fbd></div>`;
    slide(body.querySelector('.zt > .seg'), 'fex'); slide(body.querySelector('[data-fzc]'), 'fz');
    const el = body.querySelector('[data-fbd]'), zid = st.fz;
    if (!zid) { el.innerHTML = '<div class="emp">이 확장에는 돌발 기록이 없어요</div>'; return; }
    const zz = ZM[zid];
    el.innerHTML = `<div class="zh"><h2>${esc(zz.ko)}</h2><small>${esc(exName(zz.ex))}</small></div><div class="emp">돌발 불러오는 중…</div>`;
    Promise.all([fateP(zid), loadFM()]).then(([L]) => {
      if (bodyTab !== 'fate' || st.fz !== zid || !el.isConnected) return;
      const used = [...new Set(L.map(f => f[3]))];
      el.innerHTML = `<div class="zh"><h2>${esc(zz.ko)}</h2><small>${esc(exName(zz.ex))} · 돌발 ${L.length}개</small><span class="fevw" data-fev></span></div>
        <div class="zg fg"><div class="card fl" data-fl></div><div class="zm"><div data-fmap></div><div class="flg">${used.map(t => `<span style="--fc:${FT[t][1]}"><i></i>${FT[t][0]}</span>`).join('')}</div></div></div>`;
      fList();
    }, e => { if (st.fz === zid) el.innerHTML = `<div class="emp"><b>돌발 정보를 못 불러왔어요</b>${esc(e.message)}<br><button type="button" data-retry>다시 시도</button></div>`; });
  }
  /* 돌발 덧붙임: data/mob/fate-meta.json (tools/mob-fate-meta-build.js) { f: {번호: {t 태그, s 별, c 소환 조건, ch 연결 순서, a 업적, r 고대무기, n 보상·알림, u 확인 중}}, nm: 목록에 없는 연결 단계 이름, an: 업적 이름 }
   * 예전 시험용 칸 f[7] {tags, star, cond, chain, ach} 도 같이 받음 */
  const fExt = f => (Array.isArray(f) && f[7] && typeof f[7] === 'object' ? f[7] : {});
  function fMeta(f) {
    const e = fExt(f), m = (FM && FM.f[f[0]]) || {};
    const t0 = m.t || (Array.isArray(e.tags) ? e.tags : []), nt = m.n || '';
    // 고대무기는 황도십이문서(아니무스) 과제 돌발만 남김 · 아트마 등 다른 단계 태그는 뺌
    const bk = /황도 12문서: [^」]+/.exec(m.r || ''), r = bk ? bk[0].replace('황도 12문서', '황도십이문서') : '';
    const t = t0.filter(x => x !== '고대무기'); if (bk) t.push('황도십이문서');
    [['꼬마 친구', /꼬마 친구/], ['탈것', /탈것/], ['칭호', /칭호/], ['카드', /카드 「/], ['오케스트리온', /오케스트리온/], ['초코보 갑주', /초코보 갑주/]].forEach(([k, re]) => { if (re.test(nt) && !t.includes(k)) t.push(k); });
    return { t, s: !!(m.s || e.star), c: m.c || e.cond || '', ch: m.ch || (Array.isArray(e.chain) && e.chain.length ? e.chain : null), a: m.a || e.ach || 0, r, n: m.n || '', u: !!m.u };
  }
  const FTOP = [['특돌', '특돌'], ['업적', '업적'], ['칭호', '칭호'], ['탈것', '탈것'], ['꼬마 친구', '꼬친'], ['카드', '카드'], ['연결', '연결'], ['황도십이문서', '황도']];
  const fTagChips = () => FTOP.map(([k, l]) => { const on = st.ftags.has(k); return `<button type="button" class="chip ftc${on ? ' on' : ''}" data-ftag="${k}" aria-pressed="${on}" title="${esc(k)}">${l}</button>`; }).join('') + (st.ftags.size ? '<button type="button" class="chip fx" data-ftag="" aria-label="거르기 지우기">✕</button>' : '');
  const FTAG = ['특돌', '업적', '칭호', '탈것', '꼬마 친구', '카드', '오케스트리온', '초코보 갑주', '연결', '황도십이문서', '보상', '퀘스트'];
  const TGC = { '특돌': 'red', '업적': 'org', '칭호': 'org', '탈것': 'ok', '꼬마 친구': 'ok', '카드': 'ok', '오케스트리온': 'ok', '초코보 갑주': 'ok', '연결': 'blue', '황도십이문서': 'pur', '보상': 'ok' };

  const fName = c => { for (const k in FF) { const r = FF[k].find(q => q[0] === c); if (r) return r[1]; } return (FM && FM.nm[c]) || `#${c}`; };
  // 업적 달성 표시: 업적 백과와 같은 칸(jamkeon.ach · 바꾼 때 jamkeon.ach.t) → 체크하면 계정에도 바로 올라감 (hub.js achMark → ach.js mark · 권한 ach · 계정은 ach.sync)
  const ACK = 'jamkeon.ach', ACKT = 'jamkeon.ach.t';
  const achSet = () => { try { const v = JSON.parse(localStorage.getItem(ACK) || '[]'); return new Set(Array.isArray(v) ? v.map(Number) : []); } catch (e) { return new Set(); } };
  const achOk = () => !AU() || !J().ready || J().can('ach') !== 'h';
  const achSv = () => AU() && J().ready && J().user && J().can('ach.sync') === 'w' ? '체크하면 업적에도 같이 체크되고 내 계정에 저장돼요' : '💻 체크하면 업적에도 같이 체크돼요 · 이 브라우저에만 저장';
  function achToggle(a) {
    const s = achSet(); if (s.has(a)) s.delete(a); else s.add(a);
    if (window.JamHub && window.JamHub.achMark) window.JamHub.achMark(a, s.has(a));
    try { localStorage.setItem(ACK, JSON.stringify([...s])); localStorage.setItem(ACKT, JSON.stringify(Date.now())); } catch (e) { toast('이 브라우저에 저장하지 못했어요'); return; }
    dispatchEvent(new CustomEvent('jam:ach-done'));
    achPaint(); toast(s.has(a) ? '업적 달성으로 표시했어요' : '업적 표시를 지웠어요');
  }
  function achPaint() { if (!root) return; const s = achSet(); root.querySelectorAll('[data-fach]').forEach(b => { const on = s.has(+b.dataset.fach); b.setAttribute('aria-pressed', on); if (!b.classList.contains('fcc')) b.textContent = on ? '✓ 달성' : '달성 표시'; }); }
  function fDetail(f, m) {
    const id = f[0], L = FF[st.fz] || [], out = [];
    const it = c => c === id ? `<span class="fcur">${esc(fName(c))}</span>` : L.some(q => q[0] === c) ? `<button type="button" class="fcl" data-fsel="${c}">${esc(fName(c))}</button>` : `<span class="fcx">${esc(fName(c))}</span>`;
    if (m.c) out.push(`<div class="fdr"><b>소환 조건</b><p>${esc(m.c)}</p></div>`);
    if (m.ch) out.push(`<div class="fdr"><b>연결 순서</b><ol class="fchn">${m.ch.map(x => `<li>${(Array.isArray(x) ? x : [x]).map(it).join('<em>또는</em>')}</li>`).join('')}</ol></div>`);
    if (m.n) out.push(`<div class="fdr"><b>보상 · 알림</b><p>${esc(m.n)}</p></div>`);
    if (m.r) out.push(`<div class="fdr"><b>고대무기</b><p>조디악 웨폰 「${esc(m.r)}」 과제 돌발</p></div>`);
    if (m.a) { const an = (FM && FM.an[m.a]) || '돌발 업적', on = achSet().has(m.a); out.push(`<div class="fdr"><b>업적</b>${achOk() ? `<div class="fac"><button type="button" class="fck" data-fach="${m.a}" aria-pressed="${on}">${on ? '✓ 달성' : '달성 표시'}</button><span class="fan">「${esc(an)}」</span></div><small class="fsv">${achSv()}</small>` : `<p>「${esc(an)}」</p>`}</div>`); }
    if (!out.length) return '';
    return `<div class="fdt"><div class="fdi">${out.join('')}</div></div>`;
  }
  function fRowHTML(f, n) {
    const [id, ko, lv, t, x, y, d] = f, T = FT[t] || ['돌발', '#888'], m = fMeta(f), op = st.fsel === id;
    const tg = m.t.map(g => `<span class="pill ${TGC[g] || 'gray'}">${esc(g)}</span>`).join('') + (m.u ? '<span class="vf">확인 중</span>' : '');
    return `<div class="fw${op ? ' op' : ''}"><button type="button" class="fr${op ? ' sel' : ''}" data-fsel="${id}" style="--fc:${T[1]}" aria-pressed="${op}" aria-expanded="${op}"><span class="fno">${n}</span><span class="fmn"><span class="nm" title="${esc(ko)}">${m.s ? '<span class="fst" aria-label="특별 돌발">★</span>' : ''}${esc(ko)}</span>
      <span class="fmt"><span class="fno">${n}</span><span class="pill gray">Lv${lv}</span><span class="pill ft">${T[0]}</span>${tg}<span class="fxy">X ${fmtC(x)} · Y ${fmtC(y)}</span></span>${d ? `<span class="fds">${esc(d)}</span>` : ''}</span></button>${m.a && achOk() ? `<button type="button" class="fcc" data-fach="${m.a}" aria-pressed="${achSet().has(m.a)}" aria-label="업적 「${esc((FM && FM.an[m.a]) || '돌발 업적')}」 달성"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.8 12.5l3.5 3.5 6.9-7.2"/></svg></button>` : ''}${fDetail(f, m)}</div>`;
  }
  // 태그로 거르기(여럿 고르기 · 하나라도 맞으면 보임) → 목록 + 지도
  const fShown = () => (FF[st.fz] || []).map((f, i) => [f, i + 1]).filter(([f]) => fHit(f));
  const fHit = f => { const t = fMeta(f).t; return !(st.fnoev && t.includes('이벤트')) && (!st.ftags.size || t.some(x => st.ftags.has(x))); };
  function fZoneCounts(jump) {
    const box = body && body.querySelector('[data-fzc]'); if (!box) return;
    const ids = [...box.querySelectorAll('[data-fz]')].map(b => +b.dataset.fz), ex = st.fex;
    if (!st.ftags.size) { box.querySelectorAll('[data-fz]').forEach(b => { b.classList.remove('z0'); b.querySelector('b').textContent = FN[b.dataset.fz]; }); slide(box); return; }
    Promise.all(ids.map(id => fateP(id).catch(() => []))).then(() => {
      if (bodyTab !== 'fate' || st.fex !== ex || !box.isConnected) return;
      let first = 0;
      box.querySelectorAll('[data-fz]').forEach(b => { const n = (FF[b.dataset.fz] || []).filter(fHit).length; b.classList.toggle('z0', !n); b.querySelector('b').textContent = n; if (n && !first) first = +b.dataset.fz; }); slide(box);
      if (jump && first && !(FF[st.fz] || []).some(fHit) && st.fz !== first) { st.fz = first; st.fsel = 0; fView(); }
    });
  }
  function fList() {
    const L = FF[st.fz] || [], tg = body && body.querySelector('[data-ftg]'), fl = body && body.querySelector('[data-fl]'); if (!tg || !fl) return;
    const cnt = {}; let ev = 0; L.forEach(f => { const t = fMeta(f).t; if (t.includes('이벤트')) { ev++; if (st.fnoev) return; } t.forEach(x => { cnt[x] = (cnt[x] || 0) + 1; }); });
    const evSw = ev ? `<button type="button" class="sw fev" role="switch" data-fnoev aria-checked="${st.fnoev}"><i aria-hidden="true"></i><span>이벤트 돌발 빼기</span><b>${ev}</b></button>` : '';
    const fv = body.querySelector('[data-fev]'); if (fv) fv.innerHTML = evSw;
    tg.innerHTML = fTagChips();
    const S = fShown();
    if (st.fsel && !S.some(([f]) => f[0] === st.fsel)) st.fsel = 0;
    fl.innerHTML = S.length ? S.map(([f, n]) => fRowHTML(f, n)).join('') : `<div class="ph">${st.ftags.size ? '고른 종류의 돌발이 이 지역에는 없어요 · 다른 지역을 눌러 보세요' : '이 지역에는 돌발이 없어요'}</div>`;
    fMap(); fZoneCounts(true);
  }
  function fMap() {
    const el = body && body.querySelector('[data-fmap]'), zid = st.fz, L = FF[zid], z = ZM[zid]; if (!el || !L || !z) return;
    const S = fShown(), sel = L.find(f => f[0] === st.fsel);
    const marks = S.map(([f, n]) => ({ x: f[4], y: f[5], n, gold: fMeta(f).s, cols: [(FT[f[3]] || ['', '#888'])[1]], dm: !!(sel && sel !== f), pu: sel === f, big: sel === f, at: ` data-fsel="${f[0]}" data-fx="${f[4]}" data-fy="${f[5]}"` }));
    if (sel) { const k = marks.findIndex(m => m.big); if (k >= 0) marks.push(marks.splice(k, 1)[0]); } // 고른 점을 맨 위에
    el.innerHTML = mapHTML(z, { marks, lb: sel ? `${sel[1]} · X ${fmtC(sel[4])} Y ${fmtC(sel[5])}` : `${z.ko} · 돌발 ${S.length}개` }, 'fz' + zid);
    wireMaps(el);
  }
  function fSel(fromMap) {
    root.querySelectorAll('.fl .fr').forEach(r => { const on = +r.dataset.fsel === st.fsel; r.classList.toggle('sel', on); r.setAttribute('aria-pressed', on); r.setAttribute('aria-expanded', on); r.parentElement.classList.toggle('op', on); });
    fMap();
    if (st.fsel) {
      const r = root.querySelector(`.fl .fr[data-fsel="${st.fsel}"]`), m = root.querySelector('[data-fmap]');
      if (fromMap && r) r.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      else if (!fromMap && m && matchMedia('(max-width:900px)').matches) m.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // 바로 온 항목이 그려지면 가운데로 굴려 반짝 (돌발 목록은 자료를 받은 뒤 그려짐)
  function seek(sel) { let n = 0; const f = () => { const e = body && body.querySelector(sel); if (e) window.JamHub.flash(e); else if (++n < 25) setTimeout(f, 160); }; setTimeout(f, 60); }
  function mount(el, o) {
    css();
    if (host !== el || !root || !root.isConnected) { host = el; host.classList.add('jmb-host'); shell(); }
    if (o && o.tab) tab = OLD[o.tab] || o.tab;
    if (window.JamOpenAt && window.JamOpenAt.k === 'mob') window.JamOpenAt = null; // 옵션은 mount 로 바로 받음
    if (o && o.zone && tab === 'fate') { Promise.all([loadZones(), loadFN()]).then(() => { const z = ZM[o.zone]; if (z) { st.fex = z.ex; st.fz = o.zone; st.fsel = +o.fate || 0; st.ftags.clear(); st.fnoev = false; } draw(true); if (o.fate) seek(`[data-fsel="${+o.fate}"]`); }, () => draw(true)); return; }
    if (o && o.mob && tab === 's') { Promise.all([loadZones(), loadSR()]).then(() => { const s = SR.find(x => x.i === +o.mob); if (s) st.sex = s.x; draw(true); if (s) seek(`[data-smob="${s.i}"]`); }, () => draw(true)); return; }
    if (o && o.mob && tab === 'find') { st.q = o.q || ''; st.kind = 'all'; st.sel = +o.mob; st.selZ = 0; bodyTab = ''; draw(true); return; }
    if (o && o.zone && ZM[o.zone]) { openZone(o.zone, o.mob || 0); return; }
    if (o && o.zone) { loadZones().then(() => { if (ZM[o.zone]) openZone(o.zone, o.mob || 0); else draw(true); }, () => draw(true)); return; }
    draw(true);
  }
  function unmount() { clearTimeout(toastT); flyClose(0); }
  addEventListener('jam:auth', () => { if (root && root.isConnected && host && !host.hidden) { bodyTab = ''; draw(false); } });
  addEventListener('storage', e => { if (e.key === 'jamkeon.ach') achPaint(); });
  addEventListener('jam:ach-done', () => achPaint());
  let rzT = 0; addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(reslide, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(reslide);
  window.JamMob = { mount, unmount };
})();
