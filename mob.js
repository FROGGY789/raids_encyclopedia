/* 🐾 마물사전 — 입구 「마물」 아이콘 페이지
 *   window.JamMob.mount(el, o) · unmount() — hub.js 가 처음 누를 때 이 파일을 받아 부름 (o: { tab, zone, mob })
 *   탭: 🔍 검색 (맨 위 검색창 · 이름 · 초성 · 영어 → 위치 / 비우면 확장 → 지역 → 지도 + A·B·S급 출현 지점 스위치 + A·B급 체크 + A급 공략)
 *       👑 S급 소환 (확장별 · 지역마다 S급(SS) 소환 조건 → 「S급 출현 지점 보기」는 검색 탭 지역 화면으로)
 *       ⭐ 돌발 (확장 → 지역 → 지도에 돌발 자리 + 돌발 목록 · 누르면 지도에 표시)
 *   데이터: data/mob/zones.json · idx.json(목차) · idx-en.json(영어 이름, 뒤에서 받음) · z/<지역>.json(지역을 열 때만)
 *           fate/n.json(지역별 돌발 수) · fate/<지역>.json(돌발 탭에서 지역을 열 때만 · tools/mob-fate-build.js)
 *   저장: A·B급 체크 {마물 번호: 잡은 때} — 로그인 + mob.sync(쓰기)면 계정(/api/mob · 본인 것만), 아니면 이 브라우저(localStorage 'jamkeon.mob.v1')
 *         서버 모양 { h: '<36진수 마물 번호>:<36진수 2020-01-01 UTC 부터 분>' 쉼표 (6000자 이하, 최근 것부터) }
 *   권한: 묶음 mob · 탭은 예전 칸 이름을 그대로 씀 → 검색 = mob.find · S급 소환 = mob.hunt · 돌발 = mob.zone (PK 표) · 체크 계정 저장 = mob.sync
 *   토벌수첩은 수첩(book.js)에서만 보여 줌
 */
(() => {
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const MAPURL = m => 'https://v2.xivapi.com/api/asset/map/' + m;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtC = v => Number(v).toFixed(1);
  const pct = (v, z) => (v - 1) * (z.sf || 100) / 100 / 41 * 100;
  const D = './data/mob/';
  const TABS = [['find', '🔍', '검색'], ['s', '👑', 'S급 소환'], ['fate', '⭐', '돌발']];
  const PK = { find: 'mob.find', s: 'mob.hunt', fate: 'mob.zone' }; // 탭 → 권한 칸 (예전 칸 이름 그대로)
  const OLD = { zone: 'find', hunt: 's' }; // 예전 탭 이름으로 열어도 맞는 탭으로
  const J = () => window.JamAuth;
  const AU = () => !!(J() && (J().active || (typeof J().on === 'function' && J().on())));
  const tabOk = k => !AU() || !J().ready || J().can(PK[k] || ('mob.' + k)) !== 'h';
  const sync = () => !!(AU() && J().ready && J().user && J().can('mob.sync') === 'w' && J().mobGet && J().mobSave);
  const RC = { S: '#6d4fe0', A: '#2f7fe4', B: '#1f9d68' }, RN = { S: 'S급', A: 'A급', B: 'B급' };
  const FT = { b: ['전투', '#d9503b'], n: ['보스', '#b5307f'], g: ['수집', '#1f9d68'], d: ['방어', '#2f7fe4'], e: ['호위', '#d97f0e'], c: ['추격', '#6d4fe0'] };
  const KINDS = [['all', '전체'], ['hunt', '마물 사냥'], ['fate', '돌발']];
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const norm = s => String(s || '').toLowerCase().replace(/[\s·'’\-]/g, '');
  const cho = s => { let o = ''; for (const ch of s) { const c = ch.charCodeAt(0); o += c >= 0xAC00 && c <= 0xD7A3 ? CHO[Math.floor((c - 0xAC00) / 588)] : ch; } return o; };
  const lvTxt = s => { const n = (String(s || '').match(/\d+/g) || []).map(Number); if (!n.length) return ''; const a = Math.min(...n), b = Math.max(...n); return a === b ? `${a}` : `${a}-${b}`; };
  const SRCH = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6d4fe0" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';

  let host = null, root = null, body = null, tab = 'find', toastT = 0, bodyTab = '', fMode = '', tick = 0;
  const st = { q: '', ex: -1, kind: 'all', sel: 0, selZ: 0, lim: 120, zex: -1, zid: 0, show: { A: true, B: true, S: false }, focus: 0, pick: 0, zoom: {}, sex: -1, fex: -1, fz: 0, fsel: 0 };
  let ZS = null, ZM = {}, IDX = null, EN = null, ENN = null, FN = null;
  const PR = {}, ZF = {}, FF = {};

  /* ---------- A·B급 체크 저장 ---------- */
  const KEY = 'jamkeon.mob.v1', T0 = Date.UTC(2020, 0, 1);
  let saveT = 0;
  function loadH() {
    let j = null; try { j = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    const h = {}; if (j && j.v === 1 && j.h && typeof j.h === 'object') for (const k in j.h) { const id = +k, t = +j.h[k]; if (id > 0 && t > 0) h[id] = t; }
    return { v: 1, h, t: +(j && j.t) || 0 };
  }
  const H = loadH();
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} };
  function saveH() { keep(); if (!sync()) { badge(); return; } clearTimeout(saveT); saveT = setTimeout(push, 800); }
  function enc() {
    const L = Object.keys(H.h).map(k => [+k, H.h[k]]).sort((a, b) => b[1] - a[1]), out = []; let n = 0;
    for (const [id, t] of L) { const s = id.toString(36) + ':' + Math.max(0, Math.floor((t - T0) / 60000)).toString(36); const add = s.length + (out.length ? 1 : 0); if (n + add > 6000) break; out.push(s); n += add; }
    return { h: out.join(',') };
  }
  function dec(s) {
    const h = {}; String(s || '').split(',').forEach(x => { const m = /^([0-9a-z]{1,4}):([0-9a-z]{1,7})$/.exec(x); if (!m) return; const id = parseInt(m[1], 36), mi = parseInt(m[2], 36); if (id > 0) h[id] = T0 + mi * 60000; });
    return h;
  }
  function push() { if (!sync()) return; J().mobSave(enc()).then(o => { H.t = (o && o.t) || Date.now(); keep(); badge(); }).catch(() => badge('저장 실패 — 이 브라우저에는 남아 있어요')); }
  function pull() {
    if (!sync()) { badge(); return; }
    J().mobGet().then(o => {
      if (!o) { badge(); return; }
      // 합치기: 서버 것이 기준 · 이 브라우저에서 서버 저장 뒤에 새로 체크한 것만 더함 (다른 곳에서 지운 체크는 안 살림)
      const srv = dec(o.h), t0 = +o.t || 0, h = Object.assign({}, srv); let more = false;
      for (const k in H.h) { if (k in h) h[k] = Math.max(h[k], H.h[k]); else if (H.h[k] > t0) { h[k] = H.h[k]; more = true; } }
      H.h = h; H.t = t0; keep(); refreshChecks(); badge(); if (more) push();
    }).catch(() => badge());
  }
  function badge(err) {
    if (!root) return;
    root.querySelectorAll('.sv').forEach(b => {
      if (err) { b.className = 'sv bad'; b.textContent = err; return; }
      if (sync()) { b.className = 'sv on'; b.textContent = '☁️ 계정에 저장'; }
      else { b.className = 'sv'; b.textContent = AU() && J().user ? '💾 이 브라우저에만 저장 (권한 없음)' : '💾 이 브라우저에만 저장'; }
    });
  }
  function ago(t) {
    const m = Math.floor((Date.now() - t) / 60000);
    if (m < 1) return '방금'; if (m < 60) return `${m}분 전`;
    const h = Math.floor(m / 60); if (h < 48) return `${h}시간 전`;
    return `${Math.floor(h / 24)}일 전`;
  }
  const ckTxt = id => H.h[id] ? `✓ 잡음 · ${ago(H.h[id])}` : '체크';

  function css() {
    if (document.getElementById('jmb-css')) return;
    const s = document.createElement('style'); s.id = 'jmb-css';
    s.textContent = `
.jmb-host{background:radial-gradient(60% 50% at 0% 0%,#efe9ff,transparent 70%),radial-gradient(50% 50% at 100% 10%,#e3f1ff,transparent 70%),#f6f5f8!important}
.jmb{--ink:#221d3d;--sub:#6b6585;--line:#e7e3f3;--pri:#6d4fe0;--ok:#16a36a;--okb:#e3f6ec;--warn:#e98a15;--card:#ffffffd0;--row:#fff;--sel:#f4f0ff;color:var(--ink);max-width:1480px;margin:0 auto;padding:78px clamp(16px,3vw,40px) 70px;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:14px;line-height:20px}
.jmb *{box-sizing:border-box}
.jmb .hd{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:18px}
.jmb h1{margin:0;font:700 50px/1 'Gowun Batang',serif;letter-spacing:-.04em;white-space:nowrap}
.jmb .hd p{margin:10px 0 0;color:var(--sub);font-size:14px;word-break:keep-all}
.jmb .seg{display:flex;width:max-content;max-width:100%;overflow-x:auto;scrollbar-width:none;gap:3px;padding:4px;border-radius:999px;background:#ffffff80;border:1px solid #fff;box-shadow:0 10px 30px -22px #2a2a6a;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.jmb .seg::-webkit-scrollbar{display:none}
.jmb .seg button{all:unset;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;box-sizing:border-box;padding:1.5px 16px 0;line-height:1;border-radius:999px;font-size:13.5px;font-weight:650;color:#4b4760;cursor:pointer;white-space:nowrap;word-break:keep-all;flex:none;transition:background .25s,color .25s}
.jmb .seg button.on{background:var(--ink);color:#fff;box-shadow:0 8px 18px -10px var(--ink)}
.jmb .seg button:focus-visible,.jmb .chip:focus-visible,.jmb .r:focus-visible,.jmb .sw:focus-visible,.jmb .ck:focus-visible,.jmb .fr:focus-visible,.jmb .lgm:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jmb .seg button span{font-size:14px;margin-top:-1px}
.jmb .bd.in{animation:jmbIn .45s cubic-bezier(.2,1,.3,1)}
@keyframes jmbIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.jmb .emp{padding:40px 20px;text-align:center;color:var(--sub);border-radius:18px;background:var(--card);border:1px solid #fff}
.jmb .emp b{display:block;color:var(--ink);font-size:15px;margin-bottom:6px}
.jmb .emp button{all:unset;display:inline-flex;align-items:center;justify-content:center;height:32px;box-sizing:border-box;padding:1.5px 14px 0;line-height:1;margin-top:10px;border-radius:999px;background:var(--ink);color:#fff;font-weight:700;cursor:pointer}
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
.jmb .chip{all:unset;display:inline-flex;align-items:center;justify-content:center;gap:5px;height:32px;box-sizing:border-box;padding:1.5px 13px 0;line-height:1;border-radius:999px;font-size:13px;font-weight:650;background:#ffffffb0;border:1px solid var(--line);color:#4b4760;white-space:nowrap;word-break:keep-all;cursor:pointer;flex:none}
.jmb .chip b{font-weight:800;font-variant-numeric:tabular-nums;opacity:.7}
.jmb .chip.on{background:var(--ink);border-color:var(--ink);color:#fff}
.jmb .chip.hz{font-weight:750}
.jmb .flt{display:flex;flex-direction:column;gap:8px;margin:0 0 14px}
.jmb .pill{display:inline-flex;align-items:center;justify-content:center;height:22px;box-sizing:border-box;padding:1.5px 8px 0;line-height:1;font-size:11.5px;font-weight:700;border-radius:999px;white-space:nowrap;word-break:keep-all;background:#f0eef7;color:#4b4760;flex:none}
.jmb .pill.blue{background:#e6f0ff;color:#1f5fb8}.jmb .pill.ok{background:var(--okb);color:#0f7a4f}.jmb .pill.org{background:#fff0dc;color:#a35a00}.jmb .pill.pur{background:#efe9ff;color:#5a3fc8}.jmb .pill.gray{background:#f0eef7;color:#6b6585}
.jmb .pill.ft{color:#fff;background:var(--fc)}
.jmb .vf{display:inline-flex;align-items:center;justify-content:center;height:20px;box-sizing:border-box;padding:1.5px 7px 0;line-height:1;font-size:10.5px;font-weight:750;border-radius:6px;background:#fff4d6;color:#8a5a00;border:1px solid #f3dfb0;white-space:nowrap;flex:none}
.jmb .rk{display:inline-flex;align-items:center;justify-content:center;width:26px;height:22px;box-sizing:border-box;padding-top:.5px;line-height:1;border-radius:7px;font-size:12px;font-weight:850;color:#fff;flex:none}
.jmb .rk.S{background:${RC.S}}.jmb .rk.A{background:${RC.A}}.jmb .rk.B{background:${RC.B}}.jmb .rk.SS{width:32px;background:linear-gradient(135deg,#6d4fe0,#c2399b)}
.jmb .card{background:var(--row);border:1px solid var(--line);border-radius:14px;overflow:hidden}
.jmb .rows .r{all:unset;box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1.3fr) 62px minmax(0,1fr) auto;align-items:center;gap:10px;width:100%;min-height:52px;padding:8px 14px;border-top:1px solid var(--line);cursor:pointer;min-width:0}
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
.jmb .more{all:unset;display:flex;align-items:center;justify-content:center;height:40px;box-sizing:border-box;padding-top:1.5px;line-height:1;width:100%;margin-top:8px;border-radius:12px;background:#ffffffb0;border:1px solid var(--line);font-size:13px;font-weight:700;cursor:pointer}
.jmb .two{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:16px;align-items:start}
.jmb .pnl{position:sticky;top:76px;display:flex;flex-direction:column;gap:10px;min-width:0}
.jmb .ph{padding:28px 18px;text-align:center;color:var(--sub);font-size:13px;line-height:21px}
.jmb .info{padding:12px 14px}
.jmb .info .t{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.jmb .info .t .nm{font-size:15px}
.jmb .info .sub{margin-top:6px;font-size:12.5px;color:var(--sub);line-height:20px}
.jmb .co{display:flex;flex-wrap:wrap;gap:4px 10px;margin-top:6px;font-size:12.5px;font-weight:700;font-variant-numeric:tabular-nums}
.jmb .co span{white-space:nowrap}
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
.jmb .mnote{position:absolute;left:50%;top:12px;transform:translateX(-50%);display:inline-flex;align-items:center;height:28px;box-sizing:border-box;padding:0 12px;line-height:1;border-radius:999px;background:#ffffffe8;font-size:12px;font-weight:700;white-space:nowrap;max-width:calc(100% - 24px);overflow:hidden;text-overflow:ellipsis}
.jmb .mlb{position:absolute;left:10px;bottom:10px;display:inline-flex;align-items:center;height:28px;box-sizing:border-box;padding:0 12px;line-height:1;border-radius:999px;background:#fffffff2;font-size:12px;font-weight:700;white-space:nowrap;max-width:calc(100% - 110px);overflow:hidden;text-overflow:ellipsis;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.jmb .zb{all:unset;position:absolute;right:10px;bottom:10px;display:inline-flex;align-items:center;justify-content:center;height:28px;box-sizing:border-box;padding:0 12px;line-height:1;border-radius:999px;background:#fffffff2;border:1px solid #fff;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.jmb .zb:focus-visible{outline:2px solid var(--pri)}
@keyframes jmbSh{to{background-position:-250% 0}}
@keyframes jmbPu{from{transform:scale(.6);opacity:.9}to{transform:scale(2.4);opacity:0}}
/* 스위치 */
.jmb .sws{display:flex;flex-wrap:wrap;gap:6px}
.jmb .sw{all:unset;display:inline-flex;align-items:center;gap:8px;height:36px;box-sizing:border-box;padding:0 12px 0 6px;border-radius:999px;background:#fff;border:1px solid var(--line);font-size:13px;font-weight:750;cursor:pointer;white-space:nowrap;word-break:keep-all;flex:none}
.jmb .sw i{position:relative;width:38px;height:22px;border-radius:999px;background:#d9d5e6;flex:none;transition:background .2s}
.jmb .sw i::after{content:'';position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0004;transition:transform .2s}
.jmb .sw[aria-checked="true"] i::after{transform:translateX(16px)}
.jmb .sw[data-sw="A"][aria-checked="true"] i{background:${RC.A}}.jmb .sw[data-sw="B"][aria-checked="true"] i{background:${RC.B}}.jmb .sw[data-sw="S"][aria-checked="true"] i{background:${RC.S}}
.jmb .sw span{display:inline-flex;align-items:center;height:22px;padding-top:1.5px;line-height:1}
.jmb .sw b{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:20px;box-sizing:border-box;padding:1.5px 6px 0;line-height:1;border-radius:999px;background:#f0eef7;color:#4b4760;font-size:11px;font-weight:800;font-variant-numeric:tabular-nums}
/* 지역 화면 (검색창이 비었을 때) */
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
.jmb .sv{display:inline-flex;align-items:center;justify-content:center;height:26px;box-sizing:border-box;padding:1.5px 11px 0;line-height:1;border-radius:999px;font-size:11.5px;font-weight:700;background:#efedf3;color:var(--sub);white-space:nowrap;word-break:keep-all;flex:none}
.jmb .sv.on{background:#e6f6ea;color:#2b7a3b}.jmb .sv.bad{background:#fde8e8;color:#b42318}
.jmb .clr{all:unset;display:inline-flex;align-items:center;justify-content:center;height:26px;box-sizing:border-box;padding:1.5px 11px 0;line-height:1;border-radius:999px;font-size:11.5px;font-weight:750;background:#fff;border:1px solid var(--line);color:#4b4760;white-space:nowrap;cursor:pointer;flex:none}
.jmb .clr:disabled{opacity:.45;cursor:default}
.jmb .clr:focus-visible{outline:2px solid var(--pri)}
.jmb .mkg{font-size:12px;font-weight:750;color:var(--sub);padding:10px 4px 2px;white-space:nowrap}
.jmb .mkr{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px;padding:5px 0;border-top:1px dashed var(--line)}
.jmb .mkg+.mkr{border-top:0}
.jmb .lgm{all:unset;box-sizing:border-box;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:8px;padding:5px 6px;border-radius:8px;cursor:pointer;min-width:0}
.jmb .lgm.on{background:var(--sel)}
.jmb .lgm .nm{font-size:13.5px}
.jmb .lgm small{font-size:11.5px;color:var(--sub);white-space:nowrap}
.jmb .lgm .ns{grid-column:2/4;font-size:12px;color:#4b4760;font-variant-numeric:tabular-nums;line-height:18px;word-break:keep-all}
.jmb .mkr.done .lgm .nm{color:var(--sub);text-decoration:line-through;text-decoration-color:#16a36a99;text-decoration-thickness:2px}
.jmb .ck{all:unset;display:inline-flex;align-items:center;justify-content:center;gap:5px;min-width:62px;height:30px;box-sizing:border-box;padding:0 11px;line-height:1;border-radius:999px;font-size:12px;font-weight:750;background:#fff;border:1.5px solid #d6d0ea;color:#4b4760;white-space:nowrap;word-break:keep-all;cursor:pointer;flex:none;font-variant-numeric:tabular-nums}
.jmb .ck[aria-pressed="true"]{background:var(--okb);border-color:#9fdcbd;color:#0f7a4f}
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
.jmb .sk{display:flex;flex-direction:column;gap:6px;margin-top:6px}
.jmb .sk div{font-size:13px;line-height:20px;padding:7px 10px;border-radius:10px;background:#f7f5fc}
.jmb .sk b{font-weight:800;margin-right:6px;white-space:nowrap}
/* S급 소환 */
.jmb .sz{margin-top:18px}
.jmb .szh{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 10px}
.jmb .szh h2{margin:0;font:700 24px/1.25 'Gowun Batang',serif;letter-spacing:-.02em;white-space:nowrap}
.jmb .szh small{color:var(--sub);font-size:12.5px;white-space:nowrap}
.jmb .szh .chip{margin-left:auto}
/* 돌발 */
.jmb .fl .fr{all:unset;box-sizing:border-box;display:grid;grid-template-columns:30px minmax(0,1fr);gap:10px;align-items:start;width:100%;padding:10px 14px;border-top:1px solid var(--line);cursor:pointer;min-width:0}
.jmb .fl .fr:first-child{border-top:0}
.jmb .fl .fr:hover{background:#faf8ff}
.jmb .fl .fr.sel{background:var(--sel);box-shadow:inset 3px 0 0 var(--pri)}
.jmb .fno{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;box-sizing:border-box;padding-top:1px;line-height:1;border-radius:50%;color:#fff;font-size:11.5px;font-weight:850;font-variant-numeric:tabular-nums;background:var(--fc);margin-top:1px}
.jmb .fmn{min-width:0;display:flex;flex-direction:column;gap:5px}
.jmb .fmt{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.jmb .fxy{font-size:12px;font-weight:750;color:#4b4760;white-space:nowrap;font-variant-numeric:tabular-nums}
.jmb .fds{font-size:12.5px;color:var(--sub);line-height:19px;word-break:keep-all}
.jmb .flg{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:12px;color:var(--sub);padding:0 2px}
.jmb .flg span{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.jmb .flg i{width:10px;height:10px;border-radius:50%;background:var(--fc)}
.jmb .toast{position:fixed;left:50%;bottom:26px;z-index:120;transform:translate(-50%,20px);opacity:0;pointer-events:none;display:inline-flex;align-items:center;height:40px;box-sizing:border-box;padding:1.5px 18px 0;line-height:1;border-radius:999px;background:linear-gradient(180deg,#fffffff0,#eaf3ffe0);border:1px solid #fff;box-shadow:0 10px 26px rgba(30,60,140,.2);font-size:13px;font-weight:700;white-space:nowrap;transition:opacity .25s,transform .25s}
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
.jmb .fl .nm{font-size:13.5px}
.jmb .szh .chip{margin-left:0}
}
.jmb .fl .fmt .fno{display:none}
@media(prefers-color-scheme:dark){
.jmb-host{background:radial-gradient(60% 50% at 0% 0%,#2a2347,transparent 70%),radial-gradient(50% 50% at 100% 10%,#1d2d3f,transparent 70%),#15141b!important}
.jmb{--ink:#eceaf3;--sub:#a09cb0;--line:#34313f;--card:#1f1d28d8;--okb:#173a28;--row:#1d1b26;--sel:#2a2440}
.jmb .seg{background:#1f1d2880;border-color:#34313f}.jmb .seg button{color:#c9c5d8}.jmb .seg button.on{background:#eceaf3;color:#15141b}
.jmb .emp,.jmb .glass{border-color:#34313f}.jmb .emp button{background:#eceaf3;color:#15141b}
.jmb .search{background:#1d1b26;border-color:#3a3650}
.jmb .chip{background:#1f1d28b0;color:#c9c5d8}.jmb .chip.on{background:#eceaf3;border-color:#eceaf3;color:#15141b}
.jmb .pill{background:#2a2734;color:#c9c5d8}.jmb .pill.blue{background:#1b2c48;color:#8fbaff}.jmb .pill.ok{color:#6fd6a3}.jmb .pill.org{background:#3a2a14;color:#ffb860}.jmb .pill.pur{background:#2a2148;color:#b9a6ff}.jmb .pill.ft{color:#fff;background:var(--fc)}
.jmb .vf{background:#3a2e10;color:#ffd27a;border-color:#5a4718}
.jmb .rows .r:hover,.jmb .fl .fr:hover{background:#24212f}
.jmb .zn,.jmb .lv,.jmb .lgm .ns,.jmb .cd ol,.jmb .cd ul,.jmb .fxy{color:#c9c5d8}
.jmb .more,.jmb .sw,.jmb .clr,.jmb .ck{background:#1d1b26;color:var(--ink)}.jmb .sw i{background:#3a3650}.jmb .sw b{background:#2a2734;color:#c9c5d8}
.jmb .ck{border-color:#4a4560}.jmb .ck[aria-pressed="true"]{background:#173a28;border-color:#2c6e4b;color:#7fe0ae}
.jmb .sv{background:#2a2734;color:#c9c5d8}.jmb .sv.on{background:#173a28;color:#7fe0ae}.jmb .sv.bad{background:#3a1a1a;color:#ff9a8f}
.jmb .sk div{background:#24212f}
.jmb .cd .nt{background:#2e2614;border-color:#5a4718;color:#ffd99a}
.jmb .toast{background:#2a2734f0;border-color:#3a3650}
.jmb .mlb,.jmb .zb,.jmb .mnote{background:#1f1d28f2;border-color:#3a3650;color:var(--ink)}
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
      setTimeout(loadEN, 400);
      return IDX;
    });
  }
  function loadEN() {
    if (EN) return Promise.resolve(EN);
    return getJ('idx-en.json').then(j => { if (!EN) { EN = j.e.split('|'); ENN = EN.map(norm); if (root && root.isConnected && tab === 'find' && fMode === 'res') findList(); } return EN; }).catch(() => null);
  }
  const loadFN = () => FN ? Promise.resolve(FN) : Promise.all([loadZones(), getJ('fate/n.json')]).then(([, j]) => (FN = j.n || {}));
  const zoneP = id => ZF[id] ? Promise.resolve(ZF[id]) : getJ('z/' + id + '.json').then(z => (ZF[id] = z));
  const fateP = id => FF[id] ? Promise.resolve(FF[id]) : getJ('fate/' + id + '.json').then(j => (FF[id] = j.f || []));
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
   * o.pins: [{x, y, r, c, pu}] 마물 자리 · o.marks: [{x, y, cols, n, dm, pu, at}] 번호 붙은 점 · o.f: 확대 중심 · o.lb: 아래 이름표 · o.note: 위 알림 */
  function pie(r, cols) {
    if (cols.length === 1) return `<circle r="${r}" fill="${cols[0]}"/>`;
    const k = cols.length, P = a => `${(r * Math.cos(a)).toFixed(3)} ${(r * Math.sin(a)).toFixed(3)}`;
    return cols.map((c, i) => { const a0 = -Math.PI / 2 + i * 2 * Math.PI / k, a1 = a0 + 2 * Math.PI / k; return `<path d="M0 0 L${P(a0)} A${r} ${r} 0 0 1 ${P(a1)}Z" fill="${c}"/>`; }).join('');
  }
  function mapHTML(z, o, key) {
    const zz = st.zoom[key] ? 2.4 : 1, f = o.f || { x: 21, y: 21 }, fx = pct(f.x, z), fy = pct(f.y, z);
    const marks = (o.marks || []).map(m => { const R = m.big ? 2.9 : 2.35; return `<g transform="translate(${pct(m.x, z).toFixed(2)} ${pct(m.y, z).toFixed(2)})"${m.dm ? ' class="dm"' : ''}${m.at || ''}><g class="ps">${m.pu ? `<circle class="pu" r="2.6" fill="none" stroke="${m.cols[0]}" stroke-width="2.4" vector-effect="non-scaling-stroke"/>` : ''}<circle r="${R + .55}" fill="#fff"/>${pie(R, m.cols)}<text y="-.02" font-size="${m.n > 9 ? (m.big ? 2.6 : 2.3) : (m.big ? 3 : 2.6)}" text-anchor="middle" dominant-baseline="central" fill="#fff">${m.n}</text></g></g>`; }).join('');
    const pins = (o.pins || []).map(p => `<g transform="translate(${pct(p.x, z).toFixed(2)} ${pct(p.y, z).toFixed(2)})"><g class="ps">${p.pu ? `<circle class="pu" r="2.2" fill="none" stroke="${p.c}" stroke-width="2" vector-effect="non-scaling-stroke"/>` : ''}<circle r="${p.r}" fill="${p.c}" fill-opacity=".38" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/><circle r=".8" fill="${p.c}" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke"/></g></g>`).join('');
    return `<div class="map ld" data-mk="${key}" style="--z:${zz}"><div class="mi2" style="transform-origin:${fx}% ${fy}%;${zz > 1 ? `transform:scale(${zz})` : ''}"><img alt="${esc(z.ko)} 지도" src="${MAPURL(z.map)}"><svg viewBox="0 0 100 100" aria-hidden="true">${pins}${marks}</svg></div>
      <span class="mmsg">지도 불러오는 중…</span>${o.note ? `<span class="mnote">${esc(o.note)}</span>` : ''}<span class="mlb">${esc(o.lb || z.ko)}</span><button type="button" class="zb" data-zoom="${key}" aria-pressed="${zz > 1}">${zz > 1 ? '전체 지도' : '확대'}</button></div>`;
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
    root.innerHTML = `<header class="hd"><div><h1>🐾 마물사전</h1><p>마물 이름 · 지역으로 찾기 · A·B급 체크 · S급 소환 조건 · 돌발 위치</p></div>
      <div class="seg" role="tablist" aria-label="마물사전">${TABS.map(([k, e, t]) => `<button type="button" role="tab" data-mt="${k}"><span aria-hidden="true">${e}</span>${t}</button>`).join('')}</div></header>
      <div class="bd"></div><div class="toast" role="status" aria-live="polite"></div>`;
    body = root.querySelector('.bd'); bodyTab = ''; fMode = '';
    root.addEventListener('click', onClick);
    root.addEventListener('input', e => { if (e.target.matches('[data-q]')) { st.q = e.target.value; st.lim = 120; clearTimeout(root._qt); root._qt = setTimeout(findBody, 90); } });
  }
  function onClick(e) {
    const t = e.target, g = s => t.closest(s);
    let b;
    if ((b = g('[data-mt]'))) { if (b.dataset.mt !== tab) { tab = b.dataset.mt; draw(true); } return; }
    if (g('[data-retry]')) { bodyTab = ''; draw(true); return; }
    if ((b = g('[data-zoom]'))) { const k = b.dataset.zoom, mp = b.closest('.map'), on = !st.zoom[k], zz = on ? 2.4 : 1; st.zoom[k] = on; b.setAttribute('aria-pressed', on); b.textContent = on ? '전체 지도' : '확대'; mp.style.setProperty('--z', zz); mp.querySelector('.mi2').style.transform = on ? `scale(${zz})` : ''; return; }
    // 검색 결과
    if ((b = g('[data-kind]'))) { st.kind = b.dataset.kind; st.lim = 120; findList(); return; }
    if ((b = g('[data-qex]'))) { st.ex = +b.dataset.qex; st.lim = 120; findList(); return; }
    if (g('[data-qx]')) { const q = root.querySelector('[data-q]'); st.q = ''; if (q) { q.value = ''; q.focus(); } findBody(); return; }
    if (g('[data-more]')) { st.lim += 200; findList(); return; }
    if ((b = g('[data-mob]'))) { const i = +b.dataset.mob; st.sel = IDX.id[i]; st.selZ = IDX.z[i][0] || 0; root.querySelectorAll('.fd .r.sel').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); findPanel(true); return; }
    if ((b = g('[data-selz]'))) { st.selZ = +b.dataset.selz; findPanel(); return; }
    if ((b = g('[data-tozone]'))) { openZone(+b.dataset.tozone, +b.dataset.mobid || 0); return; }
    // 지역 화면
    if ((b = g('[data-zex]'))) { st.zex = +b.dataset.zex; const f = ZS.Z.find(z => z.ex === st.zex && huntZ(z)); st.zid = f ? f.id : 0; st.focus = 0; st.pick = 0; zoneView(); return; }
    if ((b = g('[data-zid]'))) { st.zid = +b.dataset.zid; st.focus = 0; st.pick = 0; zoneTop(); zoneBody(); return; }
    if ((b = g('[data-sw]'))) { const R = b.dataset.sw; st.show[R] = !st.show[R]; zoneMap(); return; }
    if ((b = g('[data-focus]'))) { const id = +b.dataset.focus, R = b.dataset.r; st.focus = st.focus === id ? 0 : id; st.pick = 0; if (st.focus && R) st.show[R] = true; zoneMarks(); zoneMap(); return; }
    if ((b = g('[data-chk]'))) { const id = +b.dataset.chk; if (H.h[id]) delete H.h[id]; else H.h[id] = Date.now(); saveH(); refreshChecks(); toast(H.h[id] ? `${nameOf(id)} 잡음으로 체크했어요` : `${nameOf(id)} 체크를 지웠어요`); return; }
    if ((b = g('[data-clr]'))) { const z = ZF[+b.dataset.clr]; if (!z) return; let n = 0; ['A', 'B'].forEach(R => ((z.r && z.r[R]) || []).forEach(id => { if (H.h[id]) { delete H.h[id]; n++; } })); if (n) { saveH(); refreshChecks(); toast(`체크 ${n}개를 지웠어요`); } return; }
    if ((b = g('[data-tos]'))) { if (!tabOk('s')) { toast('S급 소환 화면을 볼 권한이 없어요'); return; } st.sex = +b.dataset.tos; tab = 's'; draw(true); return; }
    // S급 소환
    if ((b = g('[data-sex]'))) { st.sex = +b.dataset.sex; sView(); return; }
    if ((b = g('[data-sgo]'))) { const zid = +b.dataset.sgo, z = ZM[zid]; if (!z) return; if (!tabOk('find')) { toast('검색 화면을 볼 권한이 없어요'); return; } st.show = { A: false, B: false, S: true }; openZone(zid, 0); return; }
    // 돌발
    if ((b = g('[data-fex]'))) { st.fex = +b.dataset.fex; st.fz = 0; st.fsel = 0; fView(); return; }
    if ((b = g('[data-fz]'))) { st.fz = +b.dataset.fz; st.fsel = 0; fView(); return; }
    if ((b = g('[data-fsel]'))) { const id = +b.dataset.fsel; st.fsel = st.fsel === id ? 0 : id; fSel(!!b.closest('.map')); return; }
  }
  function openZone(zid, mobId) {
    if (!tabOk('find')) { toast('검색 화면을 볼 권한이 없어요'); return; }
    const z = ZM[zid]; if (!z) return;
    tab = 'find'; st.q = ''; st.zex = z.ex; st.zid = zid; st.focus = 0; st.pick = mobId || 0;
    const q = root.querySelector('[data-q]'); if (q) q.value = '';
    fMode = ''; draw(true); try { window.scrollTo({ top: 0 }); } catch (e) {}
  }
  function draw(anim) {
    if (!TABS.some(([k]) => k === tab && tabOk(k))) { const f = TABS.find(([k]) => tabOk(k)); tab = f ? f[0] : ''; }
    root.querySelectorAll('[data-mt]').forEach(b => { b.hidden = !tabOk(b.dataset.mt); b.classList.toggle('on', b.dataset.mt === tab); b.setAttribute('aria-selected', b.dataset.mt === tab); });
    if (!tab) { bodyTab = ''; body.innerHTML = '<div class="emp"><b>볼 수 있는 화면이 없어요</b>관리자에게 권한을 받아 주세요.</div>'; return; }
    const need = tab === 'find' ? loadBase() : tab === 'fate' ? loadFN() : Promise.all([loadZones(), loadBase()]), ready = tab === 'find' ? !!IDX : tab === 'fate' ? !!FN : !!(ZS && IDX);
    if (!ready) {
      bodyTab = ''; body.innerHTML = '<div class="emp">마물사전 불러오는 중…</div>';
      need.then(() => { if (root && root.isConnected) draw(anim); }, e => { body.innerHTML = `<div class="emp"><b>마물사전을 못 불러왔어요</b>${esc(e.message)}<br><button type="button" data-retry>다시 시도</button></div>`; });
      return;
    }
    if (tab === 'find') findView(); else if (tab === 's') sView(); else fView();
    if (anim) { body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); }
  }

  /* ---------- 🔍 검색 ---------- */
  function findView() {
    if (bodyTab !== 'find') {
      bodyTab = 'find'; fMode = '';
      body.innerHTML = `<div class="fd"><label class="search">${SRCH}<input type="search" data-q enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="마물 이름 · 초성(ㄱㄷㄱㅁ) · 영어" aria-label="마물 이름 찾기"><button type="button" class="x" data-qx aria-label="지우기" hidden>✕</button></label><div data-fb></div></div>`;
      body.querySelector('[data-q]').value = st.q;
    }
    findBody();
  }
  // 검색어가 없으면 지역 화면 · 있으면 결과 목록
  function findBody() {
    if (!body || bodyTab !== 'find' || !IDX) return;
    const fb = body.querySelector('[data-fb]'), qx = body.querySelector('[data-qx]'); if (!fb) return;
    if (qx) qx.hidden = !st.q;
    const mode = norm(st.q) ? 'res' : 'zone';
    if (mode === 'res') {
      if (fMode !== 'res') { fMode = 'res'; fb.innerHTML = `<div class="flt"><div class="chips" data-kinds></div><div class="chips" data-exs></div></div><div class="two"><div class="resw"><div class="rhd" data-rhd></div><div class="card rows" data-res></div><div data-morew></div></div><aside class="pnl" data-pnl></aside></div>`; findPanel(); }
      findList();
    } else if (fMode !== 'zone') { fMode = 'zone'; fb.innerHTML = `<div class="zt" data-ztop></div><div data-zbody></div>`; zoneView(); }
  }
  function findList() {
    if (!body || bodyTab !== 'find' || fMode !== 'res' || !IDX) return;
    const q = norm(st.q), qc = /^[ㄱ-ㅎ]+$/.test(q), lat = /[a-z]/.test(q);
    if (lat && !EN) loadEN();
    const hit = [], cnt = { all: 0, hunt: 0, fate: 0 };
    for (let i = 0; i < IDX.n; i++) {
      if (st.ex >= 0 && !IDX.z[i].some(z => ZM[z] && ZM[z].ex === st.ex)) continue;
      let sc = 3;
      const kn = IDX.kn[i]; let p = qc ? IDX.ch[i].indexOf(q) : kn.indexOf(q);
      if (p < 0 && lat && ENN) { p = ENN[i].indexOf(q); if (p >= 0) sc = ENN[i] === q ? 0 : p === 0 ? 1 : 2; }
      else if (p >= 0) sc = kn === q ? 0 : p === 0 ? 1 : 2;
      if (p < 0) continue;
      const f = IDX.f[i]; cnt.all++; if (f & 28) cnt.hunt++; if (f & 1) cnt.fate++;
      if (st.kind === 'hunt' && !(f & 28)) continue; if (st.kind === 'fate' && !(f & 1)) continue;
      hit.push([sc, IDX.ko[i].length, i]);
    }
    hit.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    body.querySelector('[data-kinds]').innerHTML = KINDS.map(([k, t]) => `<button type="button" class="chip${st.kind === k ? ' on' : ''}" data-kind="${k}" aria-pressed="${st.kind === k}">${t} <b>${cnt[k].toLocaleString()}</b></button>`).join('');
    body.querySelector('[data-exs]').innerHTML = [[-1, '모든 확장']].concat(ZS.EX.map((n, i) => [i, n])).map(([k, t]) => `<button type="button" class="chip${st.ex === k ? ' on' : ''}" data-qex="${k}" aria-pressed="${st.ex === k}">${esc(t)}</button>`).join('');
    body.querySelector('[data-rhd]').innerHTML = `<span>「${esc(st.q.trim())}」 ${hit.length.toLocaleString()}마리</span><span>${qc ? '초성으로 찾는 중' : lat && !EN ? '영어 이름 받는 중…' : ''}</span>`;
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
    return `<button type="button" class="r${st.sel === id ? ' sel' : ''}" data-mob="${i}"><span class="nmw"><span class="nm">${esc(IDX.ko[i])}</span>${EN && EN[i] ? `<span class="en">${esc(EN[i])}</span>` : ''}<span class="mz">${zonesTxt(i)}${lv ? ` · Lv${lv}` : ''}</span></span>
      <span class="lv">${lv ? 'Lv' + lv : ''}</span><span class="zn zcol">${zonesTxt(i)}</span><span class="tags">${tagsHTML(i)}</span></button>`;
  }
  function findPanel(scroll) {
    const el = body && body.querySelector('[data-pnl]'); if (!el) return;
    const i = st.sel ? IDX.at[st.sel] : null;
    if (i == null) { el.innerHTML = `<div class="glass ph">마물을 누르면 지도에 자리가 찍혀요<br>같은 자리에 자주 기록될수록 동그라미가 커요</div>`; return; }
    const id = st.sel, zs = IDX.z[i], zid = st.selZ || zs[0];
    const chips = zs.length > 1 ? `<div class="chips">${zs.map(z => `<button type="button" class="chip${z === zid ? ' on' : ''}" data-selz="${z}" aria-pressed="${z === zid}">${esc(ZM[z] ? ZM[z].ko : z)}</button>`).join('')}</div>` : '';
    const lv = lvI(i);
    const head = `<div class="t"><span class="nm">${esc(IDX.ko[i])}</span>${lv ? `<span class="pill gray">Lv${lv}</span>` : ''}${tagsHTML(i).replace(' xs', '')}</div>${EN && EN[i] ? `<div class="en" style="margin-top:4px">${esc(EN[i])}</div>` : ''}`;
    if (!zid) { el.innerHTML = `<div class="card info">${head}<div class="sub">어느 지역에서 나오는지 기록이 없어요.</div></div>`; return; }
    el.innerHTML = `${chips}<div class="map ld"><span class="mmsg">지도 불러오는 중…</span></div><div class="card info">${head}</div>`;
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
      info.insertAdjacentHTML('beforeend', `${co ? `<div class="co">${co}${pins.length > 6 ? `<span style="color:var(--sub)">외 ${pins.length - 6}곳</span>` : ''}</div>` : ''}${pins.some(p => p.m[5]) ? '<div class="sub">돌발 임무 때만 나오는 자리가 섞여 있어요.</div>' : ''}${huntZ(ZM[zid] || {}) ? `<div class="chips" style="margin-top:8px"><button type="button" class="chip" data-tozone="${zid}" data-mobid="${id}">🗺️ ${esc(z.ko)} 지역 화면</button></div>` : ''}`);
      wireMaps(el);
    }, e => { const m = el.querySelector('.map'); if (m) m.outerHTML = `<div class="emp"><b>지역 정보를 못 불러왔어요</b>${esc(e.message)}</div>`; });
  }

  /* ---------- 🔍 검색 · 지역 화면 (확장 → 지역 → 지도 · A·B급 체크) ---------- */
  function zoneView() {
    if (st.zex < 0) { const f = ZS.Z.slice().reverse().find(z => huntZ(z)); st.zex = f ? f.ex : 0; }
    if (!st.zid || !ZM[st.zid] || ZM[st.zid].ex !== st.zex) { const f = ZS.Z.find(z => z.ex === st.zex && huntZ(z)); st.zid = f ? f.id : 0; }
    zoneTop(); zoneBody();
  }
  function zoneTop() {
    const el = body.querySelector('[data-ztop]'); if (!el) return;
    const H2 = ZS.Z.filter(z => z.ex === st.zex && huntZ(z)), cur = ZM[st.zid];
    if (cur && !huntZ(cur) && cur.ex === st.zex) H2.push(cur); // 마물 사냥 지역이 아닌 곳을 찾기에서 열었을 때
    el.innerHTML = `${exSeg(st.zex, 'zex')}<div class="chips">${H2.map(z => `<button type="button" class="chip hz${z.id === st.zid ? ' on' : ''}" data-zid="${z.id}" aria-pressed="${z.id === st.zid}">${esc(z.ko)}</button>`).join('')}</div>`;
  }
  function zoneBody() {
    const el = body.querySelector('[data-zbody]'), zid = st.zid; if (!el) return;
    if (!zid) { el.innerHTML = '<div class="emp">지역을 골라 주세요.</div>'; return; }
    const zz = ZM[zid];
    el.innerHTML = `<div class="zh"><h2>${esc(zz.ko)}</h2><small>${esc(zz.en)} · ${esc(exName(zz.ex))}</small></div><div class="emp">${esc(zz.ko)} 불러오는 중…</div>`;
    zoneP(zid).then(z => {
      if (st.zid !== zid || !el.isConnected) return;
      if (st.pick) { const R = rankOf(z, st.pick); if (R) { st.focus = st.pick; st.show[R] = true; st.pick = 0; } }
      const hasS = Object.keys(z.s || {}).length || ((z.r && z.r.S) || []).length;
      el.innerHTML = `<div class="zh"><h2>${esc(zz.ko)}</h2><small>${esc(zz.en)} · ${esc(exName(zz.ex))}</small></div>
        <div class="zg"><div class="zl"><div class="card mks" data-mks></div></div><div class="zm" data-zr></div></div>
        ${aCardsHTML(z)}${hasS && tabOk('s') ? `<div class="chips" style="margin-top:14px"><button type="button" class="chip" data-tos="${zz.ex}">👑 ${esc(exName(zz.ex))} S급 소환 조건 보기</button></div>` : ''}`;
      zoneMarks(); zoneMap(); badge();
    }, e => { if (st.zid === zid) el.innerHTML = `<div class="emp"><b>지역 정보를 못 불러왔어요</b>${esc(e.message)}<br><button type="button" data-retry>다시 시도</button></div>`; });
  }
  // 마물 사냥 목록 + A·B급 체크
  function zoneMarks() {
    const el = body && body.querySelector('[data-mks]'), z = ZF[st.zid]; if (!el || !z) return;
    const R = z.r || {}, zz = ZM[z.id] || {}, out = [];
    const ckable = (k, id) => (k === 'A' || k === 'B') && !ssMin(id);
    const nCk = ['A', 'B'].reduce((a, k) => a + (R[k] || []).filter(id => H.h[id]).length, 0);
    ['S', 'A', 'B'].forEach(k => {
      const L = (R[k] || []).slice().sort((a, b) => (k === 'B') * (ssMin(a) - ssMin(b)));
      if (!L.length) return;
      out.push(`<div class="mkg">${RN[k]}</div>`);
      L.forEach(id => {
        const ns = ptsOfMob(z, id), ss = k === 'S' && ssOf(zz, id), ck = ckable(k, id);
        out.push(`<div class="mkr${ck && H.h[id] ? ' done' : ''}" data-row="${id}"><button type="button" class="lgm${st.focus === id ? ' on' : ''}" data-focus="${id}" data-r="${k}" aria-pressed="${st.focus === id}"><span class="rk ${ss ? 'SS' : k}">${ss ? 'SS' : k}</span><span class="nm">${esc(nameOf(id))}</span><small>${ss ? '나타나는 자리 따로' : k === 'B' && ssMin(id) ? 'SS 소환용' : ns.length ? `점 ${ns.length}곳` : ''}</small>${st.focus === id && ns.length && !ss ? `<span class="ns">출현 지점 ${ns.join(' · ')}</span>` : ''}</button>${ck ? `<button type="button" class="ck" data-chk="${id}" aria-pressed="${!!H.h[id]}" aria-label="${esc(nameOf(id))} 잡음 체크">${ckTxt(id)}</button>` : ''}</div>`);
      });
    });
    el.innerHTML = `<div class="mkh"><b>마물 사냥 체크</b><span class="r2"><span class="sv"></span><button type="button" class="clr" data-clr="${z.id}"${nCk ? '' : ' disabled'}>체크 모두 지우기</button></span></div>
      ${out.join('') || '<div class="ph">이 지역엔 마물 사냥 대상이 없어요</div>'}<div class="lgh">이름을 누르면 그 마물이 나오는 점만 진하게 보여요 · 같은 번호는 같은 자리</div>`;
    badge();
  }
  function refreshChecks() {
    if (!root) return;
    root.querySelectorAll('.ck[data-chk]').forEach(b => { const id = +b.dataset.chk, on = !!H.h[id]; b.setAttribute('aria-pressed', on); b.textContent = ckTxt(id); const r = b.closest('.mkr'); if (r) r.classList.toggle('done', on); });
    root.querySelectorAll('.clr[data-clr]').forEach(b => { const z = ZF[+b.dataset.clr]; b.disabled = !(z && ['A', 'B'].some(R => ((z.r && z.r[R]) || []).some(id => H.h[id]))); });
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
      ${pi != null ? `<div class="card info"><div class="t"><span class="nm">${esc(IDX.ko[pi])}</span>${tagsHTML(pi).replace(' xs', '')}</div>${pins.length ? `<div class="co">${pins.slice(0, 6).map(p => `<span>X ${fmtC(p.x)} Y ${fmtC(p.y)}</span>`).join('')}</div>` : ''}</div>` : ''}`;
    wireMaps(el);
  }
  function condPills(s) {
    const p = [];
    if (s.et) p.push(`<span class="pill blue">에오르제아 ${s.et[0]}시~${s.et[1]}시</span>`);
    (s.weather || []).forEach(w => p.push(`<span class="pill blue">날씨 ${esc(w.ko)}</span>`));
    if (s.moon) p.push(`<span class="pill blue">${esc(s.moon)}</span>`);
    const items = s.items || (s.item ? [s.item] : []);
    items.forEach(it => p.push(`<span class="pill ok">${it.kind === 'companion' ? '꼬마 친구' : '아이템'} ${esc(it.ko)}</span>`));
    (s.refs || []).forEach(r => p.push(`<span class="pill gray">${r.kind === 'bnpc' ? '마물' : r.kind === 'leve' ? '길드의뢰' : ''} ${esc(r.ko)}</span>`));
    return p.length ? `<div class="chips">${p.join('')}</div>` : '';
  }
  function sCardsHTML(z, zz) {
    const S = Object.keys(z.s || {}).map(Number), seen = new Set(S);
    const cards = S.map(id => {
      const s = z.s[id], ss = !!s.ss;
      return `<article class="cd"><h3><span class="rk ${ss ? 'SS' : 'S'}">${ss ? 'SS' : 'S'}</span><span class="nm">${esc(s.name || nameOf(id))}</span>${s.verify ? '<span class="vf">확인 필요</span>' : ''}</h3>
        ${s.zone && s.zone !== zz.ko ? `<p style="color:var(--sub);font-size:12.5px">${esc(s.zone)}</p>` : ''}<p>${esc(s.how)}</p>
        ${(s.steps || []).length ? `<ol>${s.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}${condPills(s)}
        ${s.verify && s.note ? `<div class="nt">확인 필요 · ${esc(s.note)}</div>` : ''}</article>`;
    });
    (zz.S || []).filter(m => !seen.has(m[0])).forEach(m => cards.push(`<article class="cd"><h3><span class="rk ${m[2] ? 'SS' : 'S'}">${m[2] ? 'SS' : 'S'}</span><span class="nm">${esc(m[1])}</span></h3><p style="color:var(--sub)">소환 조건 자료가 아직 없어요.</p></article>`));
    return cards.join('');
  }
  function aCardsHTML(z) {
    const A = Object.keys(z.a || {}).map(Number);
    const aCards = A.map(id => {
      const a = z.a[id];
      return `<article class="cd"><h3><span class="rk A">A</span><span class="nm">${esc(nameOf(id))}</span></h3>
        ${(a.tips || []).length ? `<ul>${a.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        ${(a.skills || []).length ? `<div class="sk">${a.skills.map(k => `<div><b>${esc(k.ko)}</b>${esc(k.how)}</div>`).join('')}</div>` : ''}</article>`;
    }).join('');
    return aCards ? `<h3 class="sec">⚔️ A급 공략</h3><div class="cds">${aCards}</div>` : '';
  }

  /* ---------- 👑 S급 소환 ---------- */
  function sView() {
    if (st.sex < 0) st.sex = ZS.EX.length - 1;
    bodyTab = 's'; fMode = '';
    const ex = st.sex, Z = ZS.Z.filter(z => z.ex === ex && (z.S || []).length);
    body.innerHTML = `${exSeg(ex, 'sex')}<div data-sl>${Z.length ? '<div class="emp" style="margin-top:14px">불러오는 중…</div>' : '<div class="emp" style="margin-top:14px">이 확장에는 S급 마물 기록이 없어요</div>'}</div>`;
    if (!Z.length) return;
    Promise.all(Z.map(z => zoneP(z.id).catch(() => null))).then(L => {
      const el = body.querySelector('[data-sl]'); if (bodyTab !== 's' || st.sex !== ex || !el) return;
      const go = tabOk('find');
      el.innerHTML = Z.map((zz, i) => { const z = L[i]; return `<section class="sz"><div class="szh"><h2>${esc(zz.ko)}</h2><small>${esc(zz.en)}</small>${go && z && (z.S || []).length ? `<button type="button" class="chip" data-sgo="${zz.id}">📍 S급 출현 지점 보기</button>` : ''}</div>
        <div class="cds">${z ? sCardsHTML(z, zz) : '<div class="emp">지역 정보를 못 불러왔어요</div>'}</div></section>`; }).join('');
    });
  }

  /* ---------- ⭐ 돌발 ---------- */
  function fView() {
    bodyTab = 'fate'; fMode = '';
    if (st.fex < 0) st.fex = ZS.EX.length - 1;
    const Z = ZS.Z.filter(z => z.ex === st.fex && FN[z.id]);
    if (!st.fz || !Z.some(z => z.id === st.fz)) st.fz = Z.length ? Z[0].id : 0;
    body.innerHTML = `<div class="zt">${exSeg(st.fex, 'fex')}<div class="chips">${Z.map(z => `<button type="button" class="chip hz${z.id === st.fz ? ' on' : ''}" data-fz="${z.id}" aria-pressed="${z.id === st.fz}">${esc(z.ko)} <b>${FN[z.id]}</b></button>`).join('')}</div></div><div data-fbd></div>`;
    const el = body.querySelector('[data-fbd]'), zid = st.fz;
    if (!zid) { el.innerHTML = '<div class="emp">이 확장에는 돌발 기록이 없어요</div>'; return; }
    const zz = ZM[zid];
    el.innerHTML = `<div class="zh"><h2>${esc(zz.ko)}</h2><small>${esc(zz.en)} · ${esc(exName(zz.ex))}</small></div><div class="emp">돌발 불러오는 중…</div>`;
    fateP(zid).then(L => {
      if (bodyTab !== 'fate' || st.fz !== zid || !el.isConnected) return;
      const used = [...new Set(L.map(f => f[3]))];
      el.innerHTML = `<div class="zh"><h2>${esc(zz.ko)}</h2><small>${esc(zz.en)} · ${esc(exName(zz.ex))} · 돌발 ${L.length}개</small></div>
        <div class="zg fg"><div class="card fl" data-fl>${L.map((f, i) => fRowHTML(f, i + 1)).join('')}</div><div class="zm"><div data-fmap></div><div class="flg">${used.map(t => `<span style="--fc:${FT[t][1]}"><i></i>${FT[t][0]}</span>`).join('')}</div></div></div>`;
      fMap();
    }, e => { if (st.fz === zid) el.innerHTML = `<div class="emp"><b>돌발 정보를 못 불러왔어요</b>${esc(e.message)}<br><button type="button" data-retry>다시 시도</button></div>`; });
  }
  function fRowHTML(f, n) {
    const [id, ko, lv, t, x, y, d] = f, T = FT[t] || ['돌발', '#888'];
    return `<button type="button" class="fr${st.fsel === id ? ' sel' : ''}" data-fsel="${id}" style="--fc:${T[1]}" aria-pressed="${st.fsel === id}"><span class="fno">${n}</span><span class="fmn"><span class="nm" title="${esc(ko)}">${esc(ko)}</span>
      <span class="fmt"><span class="fno">${n}</span><span class="pill gray">Lv${lv}</span><span class="pill ft">${T[0]}</span><span class="fxy">X ${fmtC(x)} · Y ${fmtC(y)}</span></span>${d ? `<span class="fds">${esc(d)}</span>` : ''}</span></button>`;
  }
  function fMap() {
    const el = body && body.querySelector('[data-fmap]'), zid = st.fz, L = FF[zid], z = ZM[zid]; if (!el || !L || !z) return;
    const sel = L.find(f => f[0] === st.fsel);
    const marks = L.map((f, i) => ({ x: f[4], y: f[5], n: i + 1, cols: [(FT[f[3]] || ['', '#888'])[1]], dm: !!(sel && sel !== f), pu: sel === f, big: sel === f, at: ` data-fsel="${f[0]}" data-fx="${f[4]}" data-fy="${f[5]}"` }));
    if (sel) { const k = marks.findIndex(m => m.big); marks.push(marks.splice(k, 1)[0]); } // 고른 점을 맨 위에
    el.innerHTML = mapHTML(z, { marks, f: sel ? { x: sel[4], y: sel[5] } : null, lb: sel ? `${sel[1]} · X ${fmtC(sel[4])} Y ${fmtC(sel[5])}` : `${z.ko} · 돌발 ${L.length}개` }, 'fz' + zid);
    wireMaps(el);
  }
  function fSel(fromMap) {
    root.querySelectorAll('.fl .fr').forEach(r => { const on = +r.dataset.fsel === st.fsel; r.classList.toggle('sel', on); r.setAttribute('aria-pressed', on); });
    fMap();
    if (st.fsel) {
      const r = root.querySelector(`.fl .fr[data-fsel="${st.fsel}"]`), m = root.querySelector('[data-fmap]');
      if (fromMap && r) r.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      else if (!fromMap && m && matchMedia('(max-width:900px)').matches) m.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function mount(el, o) {
    css();
    if (host !== el || !root || !root.isConnected) { host = el; host.classList.add('jmb-host'); shell(); }
    if (o && o.tab) tab = OLD[o.tab] || o.tab;
    clearInterval(tick); tick = setInterval(() => { if (root && root.isConnected && host && !host.hidden) refreshChecks(); }, 60000);
    pull();
    if (o && o.zone && ZM[o.zone]) { openZone(o.zone, o.mob || 0); return; }
    if (o && o.zone) { loadZones().then(() => { if (ZM[o.zone]) openZone(o.zone, o.mob || 0); else draw(true); }, () => draw(true)); return; }
    draw(true);
  }
  function unmount() { clearTimeout(toastT); clearInterval(tick); }
  addEventListener('jam:auth', () => { if (root && root.isConnected && host && !host.hidden) { bodyTab = ''; draw(false); pull(); } });
  addEventListener('storage', e => { if (e.key !== KEY) return; const x = loadH(); H.h = x.h; H.t = x.t; refreshChecks(); });
  window.JamMob = { mount, unmount };
})();
