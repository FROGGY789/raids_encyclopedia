/* 🐾 마물사전 — 입구 「마물」 아이콘 페이지
 *   window.JamMob.mount(el, o) · unmount() — hub.js 가 처음 누를 때 이 파일을 받아 부름 (o: { tab, zone, mob })
 *   탭: 🔍 찾기 (이름 · 초성 · 영어 → 위치) · 🗺️ 지역별 (마물 목록 + A·B·S급 출현 지점 스위치 + S급 소환 조건 + 홍련 이상 A급 공략) · 👑 마물 사냥 (확장별 지역 표)
 *   데이터: data/mob/zones.json · idx.json(목차) · hunt.json(토벌수첩 칸 이름) · idx-en.json(영어 이름, 뒤에서 받음) · z/<지역>.json(지역을 열 때만)
 *   권한: 묶음 mob · 칸 mob.find / mob.zone / mob.hunt (auth.js 가 탭을 숨김) · 저장하는 것 없음
 */
(() => {
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const MAPURL = m => 'https://v2.xivapi.com/api/asset/map/' + m;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtC = v => Number(v).toFixed(1);
  const pct = (v, z) => (v - 1) * (z.sf || 100) / 100 / 41 * 100;
  const D = './data/mob/';
  const TABS = [['find', '🔍', '찾기'], ['zone', '🗺️', '지역별'], ['hunt', '👑', '마물 사냥']];
  const AU = () => !!(window.JamAuth && window.JamAuth.on && window.JamAuth.on());
  const tabOk = k => !AU() || !window.JamAuth.ready || window.JamAuth.can('mob.' + k) !== 'h';
  const RC = { S: '#6d4fe0', A: '#2f7fe4', B: '#1f9d68' }, RN = { S: 'S급', A: 'A급', B: 'B급' };
  const KINDS = [['all', '전체'], ['note', '토벌수첩'], ['hunt', '마물 사냥'], ['fate', '돌발']];
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const norm = s => String(s || '').toLowerCase().replace(/[\s·'’\-]/g, '');
  const cho = s => { let o = ''; for (const ch of s) { const c = ch.charCodeAt(0); o += c >= 0xAC00 && c <= 0xD7A3 ? CHO[Math.floor((c - 0xAC00) / 588)] : ch; } return o; };
  const lvTxt = s => { const n = (String(s || '').match(/\d+/g) || []).map(Number); if (!n.length) return ''; const a = Math.min(...n), b = Math.max(...n); return a === b ? `${a}` : `${a}-${b}`; };
  const PAW = '<circle cx="6.6" cy="9" r="2.1"/><circle cx="10" cy="5.6" r="2.2"/><circle cx="14" cy="5.6" r="2.2"/><circle cx="17.4" cy="9" r="2.1"/><path d="M12 10.6c3.1 0 5.4 3 5.4 5.3 0 2-1.8 2.9-3.4 2.6-.8-.1-1.3-.4-2-.4s-1.2.3-2 .4c-1.6.3-3.4-.6-3.4-2.6 0-2.3 2.3-5.3 5.4-5.3z"/>';
  const STAR = '<path d="M12 3.5l2.5 5.3 5.8.8-4.2 4 1 5.7L12 16.6l-5.1 2.7 1-5.7-4.2-4 5.8-.8z"/>';

  let host = null, root = null, body = null, tab = 'find', toastT = 0, bodyTab = '';
  const st = { q: '', ex: -1, kind: 'all', sel: 0, selZ: 0, lim: 120, zex: -1, zid: 0, other: false, show: { A: true, B: true, S: false }, focus: 0, pick: 0, hex: -1, zoom: {}, zq: '' };
  let ZS = null, ZM = {}, IDX = null, EN = null, ENN = null, NOTE = {};
  const PR = {}, ZF = {};

  function css() {
    if (document.getElementById('jmb-css')) return;
    const s = document.createElement('style'); s.id = 'jmb-css';
    s.textContent = `
.jmb-host{background:radial-gradient(60% 50% at 0% 0%,#efe9ff,transparent 70%),radial-gradient(50% 50% at 100% 10%,#e3f1ff,transparent 70%),#f6f5f8!important}
.jmb{--ink:#221d3d;--sub:#6b6585;--line:#e7e3f3;--pri:#6d4fe0;--ok:#16a36a;--okb:#e3f6ec;--warn:#e98a15;--card:#ffffffd0;--row:#fff;--sel:#f4f0ff;color:var(--ink);max-width:1480px;margin:0 auto;padding:78px clamp(16px,3vw,40px) 70px;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:14px;line-height:20px}
.jmb *{box-sizing:border-box}
.jmb .hd{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:18px}
.jmb h1{margin:0;font:700 50px/1 'Gowun Batang',serif;letter-spacing:-.04em;white-space:nowrap}
.jmb .hd p{margin:10px 0 0;color:var(--sub);font-size:14px}
.jmb .seg{display:flex;width:max-content;max-width:100%;overflow-x:auto;scrollbar-width:none;gap:3px;padding:4px;border-radius:999px;background:#ffffff80;border:1px solid #fff;box-shadow:0 10px 30px -22px #2a2a6a;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.jmb .seg::-webkit-scrollbar{display:none}
.jmb .seg button{all:unset;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;box-sizing:border-box;padding:1.5px 16px 0;line-height:1;border-radius:999px;font-size:13.5px;font-weight:650;color:#4b4760;cursor:pointer;white-space:nowrap;word-break:keep-all;flex:none;transition:background .25s,color .25s}
.jmb .seg button.on{background:var(--ink);color:#fff;box-shadow:0 8px 18px -10px var(--ink)}
.jmb .seg button:focus-visible,.jmb .chip:focus-visible,.jmb .r:focus-visible,.jmb .sw:focus-visible,.jmb .zc:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jmb .seg button span{font-size:14px;margin-top:-1px}
.jmb .bd.in{animation:jmbIn .45s cubic-bezier(.2,1,.3,1)}
@keyframes jmbIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.jmb .emp{padding:40px 20px;text-align:center;color:var(--sub);border-radius:18px;background:var(--card);border:1px solid #fff}
.jmb .emp b{display:block;color:var(--ink);font-size:15px;margin-bottom:6px}
.jmb .emp button{all:unset;display:inline-flex;align-items:center;justify-content:center;height:32px;box-sizing:border-box;padding:1.5px 14px 0;line-height:1;margin-top:10px;border-radius:999px;background:var(--ink);color:#fff;font-weight:700;cursor:pointer}
.jmb .glass{background:var(--card);border:1px solid #fff;border-radius:18px;box-shadow:0 18px 44px -32px #2a2a6a;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.jmb .search{display:flex;align-items:center;gap:10px;height:48px;padding:0 14px;border-radius:14px;background:#fff;border:1.5px solid #d9d2f3;box-shadow:0 8px 24px -18px #6d4fe0;min-width:0;cursor:text}
.jmb .search:focus-within{border-color:var(--pri)}
.jmb .search svg{flex:none}
.jmb .search input::-webkit-search-cancel-button{-webkit-appearance:none;display:none}
.jmb .search.zs{margin-bottom:10px}.jmb .zh2{padding:10px 14px!important;font-size:13px;color:var(--sub,#6b6480);text-align:left!important}
.jmb .search input{all:unset;flex:1;min-width:0;font-size:16px;font-weight:650;color:var(--ink);height:100%}
.jmb .search input::placeholder{color:#9b96ad;font-weight:500}
.jmb .search .x{all:unset;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;cursor:pointer;color:var(--sub);font-size:16px;flex:none}
.jmb .chips{display:flex;flex-wrap:wrap;gap:6px}
.jmb .chip{all:unset;display:inline-flex;align-items:center;justify-content:center;gap:5px;height:32px;box-sizing:border-box;padding:1.5px 13px 0;line-height:1;border-radius:999px;font-size:13px;font-weight:650;background:#ffffffb0;border:1px solid var(--line);color:#4b4760;white-space:nowrap;word-break:keep-all;cursor:pointer;flex:none}
.jmb .chip b{font-weight:800;font-variant-numeric:tabular-nums;opacity:.7}
.jmb .chip.on{background:var(--ink);border-color:var(--ink);color:#fff}
.jmb .chip.hz{font-weight:750}
.jmb .chip.dim{opacity:.75}
.jmb .flt{display:flex;flex-direction:column;gap:8px;margin:10px 0 14px}
.jmb .pill{display:inline-flex;align-items:center;justify-content:center;height:22px;box-sizing:border-box;padding:1.5px 8px 0;line-height:1;font-size:11.5px;font-weight:700;border-radius:999px;white-space:nowrap;word-break:keep-all;background:#f0eef7;color:#4b4760;flex:none}
.jmb .pill.blue{background:#e6f0ff;color:#1f5fb8}.jmb .pill.ok{background:var(--okb);color:#0f7a4f}.jmb .pill.org{background:#fff0dc;color:#a35a00}.jmb .pill.pur{background:#efe9ff;color:#5a3fc8}.jmb .pill.gray{background:#f0eef7;color:#6b6585}
.jmb .vf{display:inline-flex;align-items:center;justify-content:center;height:20px;box-sizing:border-box;padding:1.5px 7px 0;line-height:1;font-size:10.5px;font-weight:750;border-radius:6px;background:#fff4d6;color:#8a5a00;border:1px solid #f3dfb0;white-space:nowrap;flex:none}
.jmb .rk{display:inline-flex;align-items:center;justify-content:center;width:26px;height:22px;box-sizing:border-box;padding-top:1px;line-height:1;border-radius:7px;font-size:12px;font-weight:850;color:#fff;flex:none}
.jmb .rk.S{background:${RC.S}}.jmb .rk.A{background:${RC.A}}.jmb .rk.B{background:${RC.B}}.jmb .rk.SS{width:32px;background:linear-gradient(135deg,#6d4fe0,#c2399b)}
.jmb .card{background:var(--row);border:1px solid var(--line);border-radius:14px;overflow:hidden}
.jmb .rows .r{all:unset;box-sizing:border-box;display:grid;grid-template-columns:36px minmax(0,1.3fr) 62px minmax(0,1fr) 168px;align-items:center;gap:10px;width:100%;padding:9px 12px;border-top:1px solid var(--line);cursor:pointer;min-width:0}
.jmb .rows .r:first-child{border-top:0}
.jmb .rows .r:hover{background:#faf8ff}
.jmb .rows .r.sel{background:var(--sel);box-shadow:inset 3px 0 0 var(--pri)}
.jmb .rows .r.dim{opacity:.6}
.jmb .mi{position:relative;width:36px;height:36px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 30%,#66b9ff,#0f3784);flex:none;overflow:hidden}
.jmb .mi svg{width:21px;height:21px;fill:#fff}
.jmb .mi img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#fff}
.jmb .mi.kS{background:radial-gradient(circle at 50% 30%,#a990ff,#3b2392)}.jmb .mi.kA{background:radial-gradient(circle at 50% 30%,#7cc0ff,#14509e)}.jmb .mi.kB{background:radial-gradient(circle at 50% 30%,#6fe0ad,#0d6b45)}.jmb .mi.kF{background:radial-gradient(circle at 50% 30%,#ffc46b,#b5600a)}
.jmb .mi.fam::after{content:'';position:absolute;inset:0;border-radius:10px;border:2px dashed #ffffffd0;pointer-events:none}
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
.jmb .ph svg{width:44px;height:44px;fill:#c9c0ef;display:block;margin:0 auto 8px}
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
.jmb .map text{font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-weight:850}
.jmb .map .pu{transform-box:fill-box;transform-origin:center;animation:jmbPu 1.8s ease-out infinite}
.jmb .map .dm{opacity:.28}
.jmb .mmsg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:13px;font-weight:650;color:#6b5a32;text-align:center;white-space:nowrap}
.jmb .mnote{position:absolute;left:50%;top:12px;transform:translateX(-50%);display:inline-flex;align-items:center;height:28px;box-sizing:border-box;padding:0 12px;line-height:1;border-radius:999px;background:#ffffffe8;font-size:12px;font-weight:700;white-space:nowrap;max-width:calc(100% - 24px);overflow:hidden;text-overflow:ellipsis}
.jmb .mlb{position:absolute;left:10px;bottom:10px;display:inline-flex;align-items:center;height:28px;box-sizing:border-box;padding:0 12px;line-height:1;border-radius:999px;background:#ffffffde;font-size:12px;font-weight:700;white-space:nowrap;max-width:calc(100% - 110px);overflow:hidden;text-overflow:ellipsis;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.jmb .zb{all:unset;position:absolute;right:10px;bottom:10px;display:inline-flex;align-items:center;justify-content:center;height:28px;box-sizing:border-box;padding:0 12px;line-height:1;border-radius:999px;background:#ffffffde;border:1px solid #fff;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.jmb .zb:focus-visible{outline:2px solid var(--pri)}
@keyframes jmbSh{to{background-position:-250% 0}}
@keyframes jmbPu{from{transform:scale(.6);opacity:.9}to{transform:scale(2.4);opacity:0}}
/* 스위치 (마물런 준비) */
.jmb .sws{display:flex;flex-wrap:wrap;gap:6px}
.jmb .sw{all:unset;display:inline-flex;align-items:center;gap:8px;height:36px;box-sizing:border-box;padding:0 12px 0 6px;border-radius:999px;background:#fff;border:1px solid var(--line);font-size:13px;font-weight:750;cursor:pointer;white-space:nowrap;word-break:keep-all;flex:none}
.jmb .sw i{position:relative;width:38px;height:22px;border-radius:999px;background:#d9d5e6;flex:none;transition:background .2s}
.jmb .sw i::after{content:'';position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0004;transition:transform .2s}
.jmb .sw[aria-checked="true"] i::after{transform:translateX(16px)}
.jmb .sw[data-sw="A"][aria-checked="true"] i{background:${RC.A}}.jmb .sw[data-sw="B"][aria-checked="true"] i{background:${RC.B}}.jmb .sw[data-sw="S"][aria-checked="true"] i{background:${RC.S}}
.jmb .sw span{display:inline-flex;align-items:center;height:22px;padding-top:1.5px;line-height:1}
.jmb .sw b{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:20px;box-sizing:border-box;padding:1.5px 6px 0;line-height:1;border-radius:999px;background:#f0eef7;color:#4b4760;font-size:11px;font-weight:800;font-variant-numeric:tabular-nums}
.jmb .lg{display:flex;flex-direction:column;gap:2px;padding:6px 10px}
.jmb .lgm{all:unset;box-sizing:border-box;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:8px;padding:6px 4px;border-top:1px dashed var(--line);cursor:pointer;min-width:0}
.jmb .lgm:first-child{border-top:0}
.jmb .lgm.on{background:var(--sel);border-radius:8px}
.jmb .lgm .nm{font-size:13.5px}
.jmb .lgm small{font-size:11.5px;color:var(--sub);white-space:nowrap}
.jmb .lgm .ns{grid-column:2/4;font-size:12px;color:#4b4760;font-variant-numeric:tabular-nums;line-height:18px;word-break:keep-all}
.jmb .lgh{font-size:12px;color:var(--sub);padding:2px 4px 6px;line-height:18px}
/* 지역별 */
.jmb .zt{display:flex;flex-direction:column;gap:8px;margin-bottom:14px}
.jmb .zh{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:6px 0 12px}
.jmb .zh h2{margin:0;font:700 30px/1.2 'Gowun Batang',serif;letter-spacing:-.02em;white-space:nowrap}
.jmb .zh small{color:var(--sub);font-size:13px;white-space:nowrap}
.jmb .zg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:16px;align-items:start}
.jmb .zg .rows .r{grid-template-columns:36px minmax(0,1fr) 62px 128px}
.jmb .zr{display:flex;flex-direction:column;gap:10px;min-width:0}
.jmb .zm{display:flex;flex-direction:column;gap:10px;min-width:0}
.jmb .zr .cds{grid-template-columns:minmax(0,1fr)}
.jmb .zr .sec{margin:14px 0 0}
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
/* 마물 사냥 */
.jmb .hg{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
.jmb .zc{all:unset;box-sizing:border-box;display:block;padding:12px 14px;border-radius:16px;background:var(--row);border:1px solid var(--line);cursor:pointer;min-width:0;transition:transform .2s,box-shadow .2s}
.jmb .zc:hover{transform:translateY(-2px);box-shadow:0 14px 30px -22px #2a2a6a}
.jmb .zc .zn2{display:flex;align-items:center;justify-content:space-between;gap:6px;font-weight:800;font-size:14.5px;margin-bottom:4px;white-space:nowrap}
.jmb .zc .zn2 .pill{font-weight:700}
.jmb .mk{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px;align-items:center;padding:6px 0;border-top:1px dashed var(--line)}
.jmb .mk:first-of-type{border-top:0}
.jmb .mk .nm{font-size:13.5px}
.jmb .toast{position:fixed;left:50%;bottom:26px;z-index:120;transform:translate(-50%,20px);opacity:0;pointer-events:none;display:inline-flex;align-items:center;height:40px;box-sizing:border-box;padding:1.5px 18px 0;line-height:1;border-radius:999px;background:linear-gradient(180deg,#fffffff0,#eaf3ffe0);border:1px solid #fff;box-shadow:0 10px 26px rgba(30,60,140,.2);font-size:13px;font-weight:700;white-space:nowrap;transition:opacity .25s,transform .25s}
.jmb .toast.on{opacity:1;transform:translate(-50%,0)}
@media(max-width:900px){
.jmb .two,.jmb .zg{grid-template-columns:minmax(0,1fr)}
.jmb .pnl{position:static}
.jmb .zr{order:-1}
.jmb .cds{grid-template-columns:minmax(0,1fr)}
}
@media(max-width:640px){
.jmb{padding:70px 16px 60px}.jmb h1{font-size:38px}
.jmb .rows .r,.jmb .zg .rows .r{grid-template-columns:36px minmax(0,1fr) auto}
.jmb .rows .r .lv,.jmb .rows .r .zcol{display:none}
.jmb .rows .r .mz{display:block}
.jmb .tags .pill.xs{display:none}
}
@media(prefers-color-scheme:dark){
.jmb-host{background:radial-gradient(60% 50% at 0% 0%,#2a2347,transparent 70%),radial-gradient(50% 50% at 100% 10%,#1d2d3f,transparent 70%),#15141b!important}
.jmb{--ink:#eceaf3;--sub:#a09cb0;--line:#34313f;--card:#1f1d28d8;--okb:#173a28;--row:#1d1b26;--sel:#2a2440}
.jmb .seg{background:#1f1d2880;border-color:#34313f}.jmb .seg button{color:#c9c5d8}.jmb .seg button.on{background:#eceaf3;color:#15141b}
.jmb .emp,.jmb .glass{border-color:#34313f}.jmb .emp button{background:#eceaf3;color:#15141b}
.jmb .search{background:#1d1b26;border-color:#3a3650}
.jmb .chip{background:#1f1d28b0;color:#c9c5d8}.jmb .chip.on{background:#eceaf3;border-color:#eceaf3;color:#15141b}
.jmb .pill{background:#2a2734;color:#c9c5d8}.jmb .pill.blue{background:#1b2c48;color:#8fbaff}.jmb .pill.ok{color:#6fd6a3}.jmb .pill.org{background:#3a2a14;color:#ffb860}.jmb .pill.pur{background:#2a2148;color:#b9a6ff}
.jmb .vf{background:#3a2e10;color:#ffd27a;border-color:#5a4718}
.jmb .rows .r:hover{background:#24212f}
.jmb .zn,.jmb .lv,.jmb .lgm .ns,.jmb .cd ol,.jmb .cd ul{color:#c9c5d8}
.jmb .more,.jmb .sw{background:#1d1b26;color:var(--ink)}.jmb .sw i{background:#3a3650}.jmb .sw b{background:#2a2734;color:#c9c5d8}
.jmb .sk div{background:#24212f}
.jmb .cd .nt{background:#2e2614;border-color:#5a4718;color:#ffd99a}
.jmb .toast{background:#2a2734f0;border-color:#3a3650}
.jmb .mlb,.jmb .zb,.jmb .mnote{background:#1f1d28de;border-color:#3a3650;color:var(--ink)}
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
    return Promise.all([loadZones(), getJ('idx.json'), getJ('hunt.json')]).then(([, ij, hj]) => {
      if (IDX) return IDX;
      const ks = ij.k.split('|'), ls = ij.l.split('|'), zs = ij.z.split('|'), n = ij.i.length, id = new Array(n), at = {};
      let acc = 0; for (let i = 0; i < n; i++) { acc += ij.i[i]; id[i] = acc; at[acc] = i; }
      const kn = ks.map(norm);
      IDX = { n, id, at, ko: ks, kn, ch: kn.map(cho), lv: ls, z: zs.map(s => s ? s.split('.').map(x => ij.ZI[parseInt(x, 36)]) : []), f: ij.f, c: ij.c };
      hj.B.forEach(b => Object.keys(b[4]).forEach(rk => b[4][rk].forEach(([cell, ts]) => ts.forEach(t => { (NOTE[t[0]] || (NOTE[t[0]] = [])).push(`${b[2]} ${String(cell).padStart(2, '0')}`); }))));
      setTimeout(loadEN, 400);
      return IDX;
    });
  }
  function loadEN() {
    if (EN) return Promise.resolve(EN);
    return getJ('idx-en.json').then(j => { if (!EN) { EN = j.e.split('|'); ENN = EN.map(norm); if (root && root.isConnected && tab === 'find') findList(); } return EN; }).catch(() => null);
  }
  const zoneP = id => ZF[id] ? Promise.resolve(ZF[id]) : getJ('z/' + id + '.json').then(z => (ZF[id] = z));
  const nameOf = id => { const i = IDX && IDX.at[id]; return i != null ? IDX.ko[i] : `#${id}`; };
  const exName = e => (ZS && ZS.EX[e]) || '';
  const rankOf = (z, id) => z.r ? (['S', 'A', 'B'].find(R => (z.r[R] || []).includes(id)) || '') : '';
  const ssOf = (zz, id) => (zz.S || []).some(s => s[0] === id && s[2]);
  // SS 소환용 B (면죄된 험담 · 케르의 시종 · 크리스탈라이저 등): 한 확장 모든 지역 B 목록에 같이 들어 있는 마물 → 수배서 대상이 아님
  let SSMIN = null;
  const ssMin = id => { if (!SSMIN) { SSMIN = new Set(); const c = {}; ((ZS && ZS.Z) || []).forEach(z => (z.B || []).forEach(m => { c[m[0]] = (c[m[0]] || 0) + 1; })); Object.keys(c).forEach(k => { if (c[k] > 1) SSMIN.add(+k); }); } return SSMIN.has(id); };
  // 돌발에서 돕는 사람(구출 대상 등)은 레벨이 1로만 적혀 있어 레벨을 안 보여 줌
  const lvI = i => (IDX.lv[i] === '1' && IDX.f[i] === 1 ? '' : lvTxt(IDX.lv[i]));

  /* ---------- 아이콘 ---------- */
  function icon(i, rk) {
    const c = i != null ? IDX.c[i] : 0, f = i != null ? IDX.f[i] : 0;
    const k = rk || (f & 16 ? 'S' : f & 8 ? 'A' : f & 4 ? 'B' : f & 1 ? 'F' : 'N');
    const fb = `<svg viewBox="0 0 24 24" aria-hidden="true">${k === 'F' ? STAR : PAW}</svg>`;
    const im = c ? `<img src="${ICO(Math.abs(c))}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : '';
    return `<span class="mi k${k}${c < 0 ? ' fam' : ''}"${c < 0 ? ' data-jtip="대표 그림 · 같은 종족의 그림이에요"' : ''}>${fb}${im}</span>`;
  }

  /* ---------- 지도 (채집 도우미 · 수첩 지도와 같은 모양) ----------
   * o.pins: [{x, y, r, c, pu}] 마물 자리 · o.marks: [{x, y, cols, n, dm}] 번호 붙은 출현 지점 · o.f: 확대 중심 · o.lb: 아래 이름표 · o.note: 위 알림 */
  function pie(r, cols) {
    if (cols.length === 1) return `<circle r="${r}" fill="${cols[0]}"/>`;
    const k = cols.length, P = a => `${(r * Math.cos(a)).toFixed(3)} ${(r * Math.sin(a)).toFixed(3)}`;
    return cols.map((c, i) => { const a0 = -Math.PI / 2 + i * 2 * Math.PI / k, a1 = a0 + 2 * Math.PI / k; return `<path d="M0 0 L${P(a0)} A${r} ${r} 0 0 1 ${P(a1)}Z" fill="${c}"/>`; }).join('');
  }
  function mapHTML(z, o, key) {
    const zz = st.zoom[key] ? 2.4 : 1, f = o.f || { x: 21, y: 21 }, fx = pct(f.x, z), fy = pct(f.y, z);
    const marks = (o.marks || []).map(m => { const R = 2.35; return `<g transform="translate(${pct(m.x, z).toFixed(2)} ${pct(m.y, z).toFixed(2)})"${m.dm ? ' class="dm"' : ''}><g class="ps"><circle r="${R + .55}" fill="#fff"/>${pie(R, m.cols)}<text y="-.02" font-size="${m.n > 9 ? 2.3 : 2.6}" text-anchor="middle" dominant-baseline="central" fill="#fff">${m.n}</text></g></g>`; }).join('');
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

  /* ---------- 화면 틀 ---------- */
  function shell() {
    root = document.createElement('div'); root.className = 'jmb';
    host.innerHTML = ''; host.appendChild(root);
    root.innerHTML = `<header class="hd"><div><h1>🐾 마물사전</h1><p>마물 이름으로 위치 찾기 · 지역별 A·B급 출현 지점 · S급 소환 조건 · A급 공략</p></div>
      <div class="seg" role="tablist" aria-label="마물사전">${TABS.map(([k, e, t]) => `<button type="button" role="tab" data-mt="${k}"><span aria-hidden="true">${e}</span>${t}</button>`).join('')}</div></header>
      <div class="bd"></div><div class="toast" role="status" aria-live="polite"></div>`;
    body = root.querySelector('.bd'); bodyTab = '';
    root.addEventListener('click', onClick);
    root.addEventListener('input', e => { if (e.target.matches('[data-zq]')) { st.zq = e.target.value; clearTimeout(root._zt); root._zt = setTimeout(zoneList, 90); return; } if (e.target.matches('[data-q]')) { st.q = e.target.value; st.lim = 120; clearTimeout(root._qt); root._qt = setTimeout(findList, 90); } });
  }
  function onClick(e) {
    const t = e.target, g = s => t.closest(s);
    let b;
    if ((b = g('[data-mt]'))) { if (b.dataset.mt !== tab) { tab = b.dataset.mt; draw(true); } return; }
    if (g('[data-retry]')) { draw(true); return; }
    if ((b = g('[data-zoom]'))) { const k = b.dataset.zoom, mp = b.closest('.map'), on = !st.zoom[k], zz = on ? 2.4 : 1; st.zoom[k] = on; b.setAttribute('aria-pressed', on); b.textContent = on ? '전체 지도' : '확대'; mp.style.setProperty('--z', zz); mp.querySelector('.mi2').style.transform = on ? `scale(${zz})` : ''; return; }
    // 찾기
    if ((b = g('[data-kind]'))) { st.kind = b.dataset.kind; st.lim = 120; findList(); return; }
    if ((b = g('[data-fex]'))) { st.ex = +b.dataset.fex; st.lim = 120; findList(); return; }
    if (g('[data-qx]')) { const q = root.querySelector('[data-q]'); st.q = ''; if (q) { q.value = ''; q.focus(); } findList(); return; }
    if (g('[data-more]')) { st.lim += 200; findList(); return; }
    if ((b = g('[data-mob]'))) { const i = +b.dataset.mob; st.sel = IDX.id[i]; st.selZ = IDX.z[i][0] || 0; root.querySelectorAll('.fd .r.sel').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); findPanel(true); return; }
    if ((b = g('[data-selz]'))) { st.selZ = +b.dataset.selz; findPanel(); return; }
    if ((b = g('[data-tozone]'))) { openZone(+b.dataset.tozone, +b.dataset.mobid || 0); return; }
    // 지역별
    if ((b = g('[data-zex]'))) { st.zex = +b.dataset.zex; st.other = false; const f = ZS.Z.find(z => z.ex === st.zex && huntZ(z)); st.zid = f ? f.id : 0; st.focus = 0; st.pick = 0; zoneView(); return; }
    if (g('[data-zqx]')) { const q = root.querySelector('[data-zq]'); st.zq = ''; if (q) { q.value = ''; q.focus(); } zoneList(); return; }
    if (g('[data-other]')) { st.other = !st.other; zoneTop(); return; }
    if ((b = g('[data-zid]'))) { st.zid = +b.dataset.zid; st.zq = ''; st.focus = 0; st.pick = 0; zoneView(); return; }
    if ((b = g('[data-sw]'))) { const R = b.dataset.sw; st.show[R] = !st.show[R]; zoneMap(); return; }
    if ((b = g('[data-focus]'))) { const id = +b.dataset.focus, R = b.dataset.r; st.focus = st.focus === id ? 0 : id; if (st.focus && R) st.show[R] = true; zoneMap(); return; }
    if ((b = g('[data-pick]'))) { const id = +b.dataset.pick; st.pick = st.pick === id ? 0 : id; const z = ZF[st.zid], R = z && rankOf(z, id); if (R && st.pick) { st.focus = id; st.show[R] = true; } root.querySelectorAll('.zl .r').forEach(x => x.classList.toggle('sel', +x.dataset.pick === st.pick)); zoneMap(); if (st.pick && matchMedia('(max-width:900px)').matches) { const m = root.querySelector('.zr'); if (m) m.scrollIntoView({ behavior: 'smooth', block: 'start' }); } return; }
    // 마물 사냥
    if ((b = g('[data-hex]'))) { st.hex = +b.dataset.hex; huntView(); return; }
    if ((b = g('[data-goz]'))) { openZone(+b.dataset.goz); return; }
  }
  function openZone(zid, mobId) {
    if (!tabOk('zone')) { toast('지역별 화면을 볼 권한이 없어요'); return; }
    const z = ZM[zid]; if (!z) return;
    tab = 'zone'; st.zex = z.ex; st.zid = zid; st.other = !huntZ(z); st.focus = 0; st.pick = mobId || 0; st.zq = mobId ? (IDX.at[mobId] != null ? IDX.ko[IDX.at[mobId]] : '') : '';
    draw(true); try { root.scrollIntoView({ block: 'start' }); window.scrollTo({ top: 0 }); } catch (e) {}
  }
  function draw(anim) {
    if (!TABS.some(([k]) => k === tab && tabOk(k))) { const f = TABS.find(([k]) => tabOk(k)); tab = f ? f[0] : ''; }
    root.querySelectorAll('[data-mt]').forEach(b => { b.hidden = !tabOk(b.dataset.mt); b.classList.toggle('on', b.dataset.mt === tab); b.setAttribute('aria-selected', b.dataset.mt === tab); });
    if (!tab) { bodyTab = ''; body.innerHTML = '<div class="emp"><b>볼 수 있는 화면이 없어요</b>관리자에게 권한을 받아 주세요.</div>'; return; }
    const need = tab === 'hunt' ? loadZones() : loadBase(), ready = tab === 'hunt' ? !!ZS : !!IDX;
    if (!ready) {
      bodyTab = ''; body.innerHTML = '<div class="emp">마물사전 불러오는 중…</div>';
      need.then(() => { if (root && root.isConnected) draw(anim); }, e => { body.innerHTML = `<div class="emp"><b>마물사전을 못 불러왔어요</b>${esc(e.message)}<br><button type="button" data-retry>다시 시도</button></div>`; });
      return;
    }
    if (tab === 'find') findView(); else if (tab === 'zone') zoneView(); else huntView();
    if (anim) { body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); }
  }

  /* ---------- 🔍 찾기 ---------- */
  function findView() {
    if (bodyTab !== 'find') {
      bodyTab = 'find';
      body.innerHTML = `<div class="fd">
        <label class="search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6d4fe0" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="search" data-q enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="마물 이름 · 초성(ㄱㄷㄱㅁ) · 영어" aria-label="마물 이름 찾기"><button type="button" class="x" data-qx aria-label="지우기" hidden>✕</button></label>
        <div class="flt"><div class="chips" data-kinds></div><div class="chips" data-exs></div></div>
        <div class="two"><div class="resw"><div class="rhd" data-rhd></div><div class="card rows" data-res></div><div data-morew></div></div><aside class="pnl" data-pnl></aside></div></div>`;
      const q = body.querySelector('[data-q]'); q.value = st.q;
    }
    findList(); findPanel();
  }
  function findList() {
    if (!body || bodyTab !== 'find' || !IDX) return;
    const q = norm(st.q), qc = /^[ㄱ-ㅎ]+$/.test(q), lat = /[a-z]/.test(q);
    if (lat && !EN) loadEN();
    const hit = [], cnt = { all: 0, note: 0, hunt: 0, fate: 0 };
    for (let i = 0; i < IDX.n; i++) {
      if (st.ex >= 0 && !IDX.z[i].some(z => ZM[z] && ZM[z].ex === st.ex)) continue;
      let sc = 3;
      if (q) {
        const kn = IDX.kn[i]; let p = qc ? IDX.ch[i].indexOf(q) : kn.indexOf(q);
        if (p < 0 && lat && ENN) { p = ENN[i].indexOf(q); if (p >= 0) sc = ENN[i] === q ? 0 : p === 0 ? 1 : 2; }
        else if (p >= 0) sc = kn === q ? 0 : p === 0 ? 1 : 2;
        if (p < 0) continue;
      }
      const f = IDX.f[i]; cnt.all++; if (f & 2) cnt.note++; if (f & 28) cnt.hunt++; if (f & 1) cnt.fate++;
      if (st.kind === 'note' && !(f & 2)) continue; if (st.kind === 'hunt' && !(f & 28)) continue; if (st.kind === 'fate' && !(f & 1)) continue;
      hit.push([sc, IDX.ko[i].length, i]);
    }
    hit.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    const qx = body.querySelector('[data-qx]'); if (qx) qx.hidden = !st.q;
    body.querySelector('[data-kinds]').innerHTML = KINDS.map(([k, t]) => `<button type="button" class="chip${st.kind === k ? ' on' : ''}" data-kind="${k}" aria-pressed="${st.kind === k}">${t} <b>${cnt[k].toLocaleString()}</b></button>`).join('');
    body.querySelector('[data-exs]').innerHTML = [[-1, '모든 확장']].concat(ZS.EX.map((n, i) => [i, n])).map(([k, t]) => `<button type="button" class="chip${st.ex === k ? ' on' : ''}" data-fex="${k}" aria-pressed="${st.ex === k}">${esc(t)}</button>`).join('');
    body.querySelector('[data-rhd]').innerHTML = `<span>${q ? `「${esc(st.q.trim())}」 ` : ''}${hit.length.toLocaleString()}마리</span><span>${!q ? '이름을 넣으면 좁혀져요' : qc ? '초성으로 찾는 중' : lat && !EN ? '영어 이름 받는 중…' : ''}</span>`;
    const res = body.querySelector('[data-res]'), show = hit.slice(0, st.lim);
    res.innerHTML = show.length ? show.map(([, , i]) => rowHTML(i)).join('') : `<div class="ph"><svg viewBox="0 0 24 24" aria-hidden="true">${PAW}</svg>찾는 마물이 없어요<br>띄어쓰기 없이 이름 일부만 넣어 보세요</div>`;
    body.querySelector('[data-morew]').innerHTML = hit.length > st.lim ? `<button type="button" class="more" data-more>더 보기 (${(hit.length - st.lim).toLocaleString()}마리 남음)</button>` : '';
  }
  function zonesTxt(i) { const zs = IDX.z[i]; if (!zs.length) return '지역 모름'; const a = ZM[zs[0]]; return `${esc(a ? a.ko : '')}${zs.length > 1 ? ` <small>외 ${zs.length - 1}곳</small>` : ''}`; }
  function tagsHTML(i, id) {
    const f = IDX.f[i], t = [];
    if (f & 16) t.push('<span class="rk S">S</span>'); else if (f & 8) t.push('<span class="rk A">A</span>'); else if (f & 4) t.push('<span class="rk B">B</span>');
    const nt = NOTE[id]; if (nt) t.push(`<span class="pill pur">수첩 ${esc(nt[0])}${nt.length > 1 ? ` 외 ${nt.length - 1}` : ''}</span>`);
    if (f & 1) t.push('<span class="pill org xs">돌발</span>');
    return t.join('');
  }
  function rowHTML(i) {
    const id = IDX.id[i], lv = lvI(i);
    return `<button type="button" class="r${st.sel === id ? ' sel' : ''}" data-mob="${i}">${icon(i)}<span class="nmw"><span class="nm">${esc(IDX.ko[i])}</span>${EN && EN[i] ? `<span class="en">${esc(EN[i])}</span>` : ''}<span class="mz">${zonesTxt(i)}${lv ? ` · Lv${lv}` : ''}</span></span>
      <span class="lv">${lv ? 'Lv' + lv : ''}</span><span class="zn zcol">${zonesTxt(i)}</span><span class="tags">${tagsHTML(i, id)}</span></button>`;
  }
  function findPanel(scroll) {
    const el = body && body.querySelector('[data-pnl]'); if (!el) return;
    const i = st.sel ? IDX.at[st.sel] : null;
    if (i == null) { el.innerHTML = `<div class="glass ph"><svg viewBox="0 0 24 24" aria-hidden="true">${PAW}</svg>마물을 누르면 지도에 자리가 찍혀요<br>같은 자리에 자주 기록될수록 동그라미가 커요</div>`; return; }
    const id = st.sel, zs = IDX.z[i], zid = st.selZ || zs[0];
    const chips = zs.length > 1 ? `<div class="chips">${zs.map(z => `<button type="button" class="chip${z === zid ? ' on' : ''}" data-selz="${z}" aria-pressed="${z === zid}">${esc(ZM[z] ? ZM[z].ko : z)}</button>`).join('')}</div>` : '';
    const nt = NOTE[id] || [], c = IDX.c[i], lv = lvI(i);
    const head = `<div class="t">${icon(i)}<span class="nm">${esc(IDX.ko[i])}</span>${lv ? `<span class="pill gray">Lv${lv}</span>` : ''}${tagsHTML(i, id).replace(' xs', '')}${c < 0 ? '<span class="pill gray">대표 그림</span>' : ''}</div>${EN && EN[i] ? `<div class="en" style="margin-top:4px">${esc(EN[i])}</div>` : ''}${nt.length > 1 ? `<div class="sub">토벌수첩: ${nt.map(esc).join(' · ')}</div>` : ''}`;
    if (!zid) { el.innerHTML = `<div class="card info">${head}<div class="sub">어느 지역에서 나오는지 기록이 없어요.</div></div>`; return; }
    el.innerHTML = `${chips}<div class="map ld"><span class="mmsg">지도 불러오는 중…</span></div><div class="card info">${head}</div>`;
    if (scroll && matchMedia('(max-width:900px)').matches) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    zoneP(zid).then(z => {
      if (st.sel !== id || (st.selZ || zs[0]) !== zid || !el.isConnected) return;
      const R = rankOf(z, id), pins = mobPins(z, id), mk = R ? marksOf(z, { [R]: 1 }, id) : [];
      const f = pins[0] || centerOf(mk);
      const note = !pins.length && !mk.length ? '이 지역에서 나오지만 정확한 자리 기록은 없어요' : R ? `${RN[R]} 출현 지점 ${mk.length}곳 · 번호는 지역별 화면과 같아요` : '';
      const co = pins.slice(0, 6).map(p => `<span>X ${fmtC(p.x)} Y ${fmtC(p.y)}${p.m[3] ? ` <small style="color:var(--sub);font-weight:600">Lv${esc(lvTxt(p.m[3]))}</small>` : ''}</span>`).join('');
      const mapEl = el.querySelector('.map');
      mapEl.outerHTML = mapHTML(z, { pins, marks: mk, f, note, lb: `${z.ko}${pins[0] ? ` · X ${fmtC(pins[0].x)} Y ${fmtC(pins[0].y)}` : ''}` }, 'f');
      const info = el.querySelector('.info');
      info.insertAdjacentHTML('beforeend', `${co ? `<div class="co">${co}${pins.length > 6 ? `<span style="color:var(--sub)">외 ${pins.length - 6}곳</span>` : ''}</div>` : ''}${pins.some(p => p.m[5]) ? '<div class="sub">돌발 임무 때만 나오는 자리가 섞여 있어요.</div>' : ''}${tabOk('zone') ? `<div class="chips" style="margin-top:8px"><button type="button" class="chip" data-tozone="${zid}" data-mobid="${id}">🗺️ ${esc(z.ko)} 지역별 화면</button></div>` : ''}`);
      wireMaps(el);
    }, e => { const m = el.querySelector('.map'); if (m) m.outerHTML = `<div class="emp"><b>지역 정보를 못 불러왔어요</b>${esc(e.message)}</div>`; });
  }

  /* ---------- 🗺️ 지역별 ---------- */
  const huntZ = z => !!(z.hp || (z.S && z.S.length) || (z.A && z.A.length) || (z.B && z.B.length));
  function zoneView() {
    if (st.zex < 0) { const f = ZS.Z.find(z => huntZ(z)); st.zex = f ? f.ex : 0; }
    if (!st.zid || !ZM[st.zid] || ZM[st.zid].ex !== st.zex) { const f = ZS.Z.find(z => z.ex === st.zex && huntZ(z)); st.zid = f ? f.id : 0; }
    bodyTab = 'zone';
    body.innerHTML = `<div class="zt" data-ztop></div><div data-zbody></div>`;
    zoneTop(); zoneBody();
  }
  function zoneTop() {
    const el = body.querySelector('[data-ztop]'); if (!el) return;
    const Z = ZS.Z.filter(z => z.ex === st.zex), H = Z.filter(huntZ), O = Z.filter(z => !huntZ(z));
    const cur = ZM[st.zid], showO = st.other || (cur && !huntZ(cur) && cur.ex === st.zex);
    el.innerHTML = `<div class="seg" role="tablist" aria-label="확장">${ZS.EX.map((n, i) => `<button type="button" role="tab" class="${i === st.zex ? 'on' : ''}" data-zex="${i}" aria-selected="${i === st.zex}">${esc(n)}</button>`).join('')}</div>
      <div class="chips">${H.map(z => `<button type="button" class="chip hz${z.id === st.zid ? ' on' : ''}" data-zid="${z.id}" aria-pressed="${z.id === st.zid}">${esc(z.ko)}</button>`).join('')}${O.length ? `<button type="button" class="chip dim" data-other aria-expanded="${!!showO}">${showO ? '그 밖의 곳 접기' : `그 밖의 곳 ${O.length}`}</button>` : ''}</div>
      ${showO && O.length ? `<div class="chips">${O.map(z => `<button type="button" class="chip${z.id === st.zid ? ' on' : ''}" data-zid="${z.id}" aria-pressed="${z.id === st.zid}">${esc(z.ko)}</button>`).join('')}</div>` : ''}`;
  }
  function zoneBody() {
    const el = body.querySelector('[data-zbody]'), zid = st.zid; if (!el) return;
    if (!zid) { el.innerHTML = '<div class="emp">지역을 골라 주세요.</div>'; return; }
    const zz = ZM[zid];
    el.innerHTML = `<div class="zh"><h2>${esc(zz.ko)}</h2><small>${esc(zz.en)} · ${esc(exName(zz.ex))}</small></div><div class="emp">${esc(zz.ko)} 불러오는 중…</div>`;
    zoneP(zid).then(z => {
      if (st.zid !== zid || !el.isConnected) return;
      const L = mobsOf(z);
      el.innerHTML = `<div class="zh"><h2>${esc(zz.ko)}</h2><small>${esc(zz.en)} · ${esc(exName(zz.ex))} · 마물 ${L.length}종</small></div>
        <div class="zg"><div class="zl"><label class="search zs"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6d4fe0" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="search" data-zq enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="마물 이름 찾기 (초성도 돼요)" aria-label="마물 이름 찾기"><button type="button" class="x" data-zqx aria-label="지우기" hidden>✕</button></label><div class="card rows" data-zlist></div></div><div class="zr"><div class="zm" data-zr></div>${cardsHTML(z, zz)}</div></div>`;
      const qi = el.querySelector('[data-zq]'); if (qi) qi.value = st.zq; zL = L; zZ = z; zoneList(); zoneMap();
    }, e => { if (st.zid === zid) el.innerHTML = `<div class="emp"><b>지역 정보를 못 불러왔어요</b>${esc(e.message)}<br><button type="button" data-retry>다시 시도</button></div>`; });
  }
  let zL = [], zZ = null;
  // 지역 목록: 검색어가 없으면 S·A·B 만, 있으면 이 지역에서 먼저 찾고 다른 지역 것도 아래에
  function zoneList() {
    const el = body && body.querySelector('[data-zlist]'); if (!el || !zZ) return;
    const q = norm(st.zq), qc = /^[ㄱ-ㅎ]+$/.test(q), qx = body.querySelector('[data-zqx]'); if (qx) qx.hidden = !st.zq;
    const hitI = i => { if (i == null) return false; const kn = IDX.kn[i]; return (qc ? IDX.ch[i] : kn).indexOf(q) >= 0 || (ENN && ENN[i] && ENN[i].indexOf(q) >= 0); };
    if (!q) {
      const R = zL.filter(x => x.R), n = zL.length - R.length;
      el.innerHTML = (R.map(x => zRowHTML(zZ, x)).join('') || '<div class="ph">이 지역엔 마물 사냥 대상이 없어요</div>') + (n ? `<div class="ph zh2">이 지역 마물 ${n}종 더 — 위에서 이름으로 찾아 보세요</div>` : '');
      return;
    }
    if (/[a-z]/.test(q) && !EN) loadEN();
    const inZ = zL.filter(x => hitI(IDX.at[x.id])), seen = new Set(inZ.map(x => x.id)), out = [];
    for (let i = 0; i < IDX.n && out.length < 30; i++) if (!seen.has(IDX.id[i]) && hitI(i) && IDX.z[i].length) out.push(i);
    el.innerHTML = (inZ.map(x => zRowHTML(zZ, x)).join('') || `<div class="ph">이 지역에는 「${esc(st.zq.trim())}」 마물이 없어요</div>`)
      + (out.length ? `<div class="ph zh2">다른 지역</div>` + out.map(i => `<button type="button" class="r" data-tozone="${IDX.z[i][0]}" data-mobid="${IDX.id[i]}">${icon(i)}<span class="nmw"><span class="nm">${esc(IDX.ko[i])}</span><span class="mz">${zonesTxt(i)}</span></span><span class="lv">${lvI(i) ? 'Lv' + lvI(i) : ''}</span><span class="tags">${tagsHTML(i, IDX.id[i])}</span></button>`).join('') : '');
  }
  function mobsOf(z) {
    const M = {};
    (z.m || []).forEach(m => { const o = M[m[0]] || (M[m[0]] = { id: m[0], lv: [], n: 0, pts: 0, fate: 1 }); o.lv.push(m[3]); o.n += m[4] || 0; o.pts++; if (!m[5]) o.fate = 0; });
    (z.o || []).forEach(m => { if (!M[m[0]]) M[m[0]] = { id: m[0], lv: [m[1]], n: 0, pts: 0, fate: 0 }; });
    const ord = { S: 0, A: 1, B: 2 };
    return Object.values(M).map(o => { o.R = rankOf(z, o.id); o.lvT = lvTxt(o.lv.join(',')); o.lo = +(o.lvT.split('-')[0]) || 999; return o; })
      .sort((a, b) => (a.R ? ord[a.R] : 9) - (b.R ? ord[b.R] : 9) || a.lo - b.lo || nameOf(a.id).localeCompare(nameOf(b.id), 'ko'));
  }
  function zRowHTML(z, x) {
    const i = IDX.at[x.id], R = x.R, ss = R === 'S' && ssOf(ZM[z.id] || {}, x.id), nt = NOTE[x.id];
    const tags = [R ? `<span class="rk ${ss ? 'SS' : R}">${ss ? 'SS' : R}</span>` : '', R === 'B' && ssMin(x.id) ? '<span class="pill gray">SS 소환용</span>' : '', nt ? `<span class="pill pur xs">수첩</span>` : '', x.fate ? '<span class="pill org xs">돌발</span>' : '', !R && !x.pts ? '<span class="pill gray">자리 기록 없음</span>' : ''].join('');
    return `<button type="button" class="r${st.pick === x.id ? ' sel' : ''}${!R && !x.pts ? ' dim' : ''}" data-pick="${x.id}">${icon(i, R || undefined)}<span class="nmw"><span class="nm">${esc(nameOf(x.id))}</span>${EN && i != null && EN[i] ? `<span class="en">${esc(EN[i])}</span>` : ''}<span class="mz">${x.lvT ? 'Lv' + x.lvT : ''}</span></span><span class="lv">${x.lvT ? 'Lv' + x.lvT : ''}</span><span class="tags">${tags}</span></button>`;
  }
  function zoneMap() {
    const el = body && body.querySelector('[data-zr]'), z = ZF[st.zid]; if (!el || !z) return;
    const has = { A: (z.A || []).length, B: (z.B || []).length, S: (z.S || []).length }, any = has.A || has.B || has.S;
    const mk = any ? marksOf(z, st.show, st.focus) : [], pins = st.pick ? mobPins(z, st.pick) : [];
    const pi = st.pick ? IDX.at[st.pick] : null;
    const f = pins[0] || centerOf(mk.filter(m => !m.dm)) || centerOf(mk);
    const note = st.pick && !pins.length && !rankOf(z, st.pick) ? `${nameOf(st.pick)} · 정확한 자리 기록은 없어요` : any && !mk.length ? '스위치를 켜면 출현 지점이 보여요' : '';
    const sws = any ? `<div class="sws">${['A', 'B', 'S'].filter(R => has[R]).map(R => `<button type="button" class="sw" role="switch" data-sw="${R}" aria-checked="${!!st.show[R]}"><i aria-hidden="true"></i><span>${RN[R]} 출현 지점</span><b>${spawnPts(z).filter(p => p.r[R]).length}</b></button>`).join('')}</div>` : '';
    const R = z.r || {}, rows = [];
    ['S', 'A', 'B'].forEach(k => (R[k] || []).forEach(id => { const ns = ptsOfMob(z, id), ss = k === 'S' && ssOf(ZM[z.id] || {}, id); rows.push(`<button type="button" class="lgm${st.focus === id ? ' on' : ''}" data-focus="${id}" data-r="${k}" aria-pressed="${st.focus === id}"><span class="rk ${ss ? 'SS' : k}">${ss ? 'SS' : k}</span><span class="nm">${esc(nameOf(id))}</span><small>${ss ? '나타나는 자리 따로' : k === 'B' && ssMin(id) ? 'S급 처치 뒤 · SS 소환용' : ns.length ? `점 ${ns.length}곳` : ''}</small>${st.focus === id && ns.length && !ss ? `<span class="ns">${ns.join(' · ')}</span>` : ''}</button>`); }));
    el.innerHTML = `${sws}${mapHTML(z, { marks: mk, pins, f, note, lb: pins[0] ? `${nameOf(st.pick)} · X ${fmtC(pins[0].x)} Y ${fmtC(pins[0].y)}` : z.ko }, 'z' + z.id)}
      ${rows.length ? `<div class="card lg"><div class="lgh">이름을 누르면 그 마물이 나오는 점만 진하게 보여요${any ? ' · 같은 번호는 같은 자리' : ''}</div>${rows.join('')}</div>` : ''}
      ${pi != null && !rankOf(z, st.pick) ? `<div class="card info"><div class="t">${icon(pi)}<span class="nm">${esc(IDX.ko[pi])}</span>${tagsHTML(pi, st.pick).replace(' xs', '')}</div>${pins.length ? `<div class="co">${pins.slice(0, 6).map(p => `<span>X ${fmtC(p.x)} Y ${fmtC(p.y)}</span>`).join('')}</div>` : ''}</div>` : ''}`;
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
  function cardsHTML(z, zz) {
    const S = Object.keys(z.s || {}).map(Number), A = Object.keys(z.a || {}).map(Number);
    const sCards = S.map(id => {
      const s = z.s[id], ss = !!s.ss;
      return `<article class="cd"><h3><span class="rk ${ss ? 'SS' : 'S'}">${ss ? 'SS' : 'S'}</span><span class="nm">${esc(s.name || nameOf(id))}</span>${s.verify ? '<span class="vf">확인 필요</span>' : ''}</h3>
        ${s.zone && s.zone !== zz.ko ? `<p style="color:var(--sub);font-size:12.5px">${esc(s.zone)}</p>` : ''}<p>${esc(s.how)}</p>
        ${(s.steps || []).length ? `<ol>${s.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}${condPills(s)}
        ${s.verify && s.note ? `<div class="nt">확인 필요 · ${esc(s.note)}</div>` : ''}</article>`;
    }).join('');
    const aCards = A.map(id => {
      const a = z.a[id];
      return `<article class="cd"><h3><span class="rk A">A</span><span class="nm">${esc(nameOf(id))}</span></h3>
        ${(a.tips || []).length ? `<ul>${a.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        ${(a.skills || []).length ? `<div class="sk">${a.skills.map(k => `<div><b>${esc(k.ko)}</b>${esc(k.how)}</div>`).join('')}</div>` : ''}</article>`;
    }).join('');
    return `${sCards ? `<h3 class="sec">👑 S급 소환 조건</h3><div class="cds">${sCards}</div>` : ''}${aCards ? `<h3 class="sec">⚔️ A급 공략</h3><div class="cds">${aCards}</div>` : ''}`;
  }

  /* ---------- 👑 마물 사냥 ---------- */
  function huntView() {
    if (st.hex < 0) st.hex = ZS.EX.length - 1;
    bodyTab = 'hunt';
    const Z = ZS.Z.filter(z => z.ex === st.hex && ((z.S && z.S.length) || (z.A && z.A.length) || (z.B && z.B.length)));
    const go = tabOk('zone');
    const line = (R, m) => { const ss = R === 'S' && m[2]; return `<div class="mk"><span class="rk ${ss ? 'SS' : R}">${ss ? 'SS' : R}</span><span class="nm">${esc(m[1])}</span>${R === 'S' && !ss ? '<span class="pill pur">소환 조건</span>' : R === 'A' && st.hex >= 2 ? '<span class="pill blue">공략</span>' : R === 'B' && ssMin(m[0]) ? '<span class="pill gray">SS 소환용</span>' : R === 'B' ? '<span class="pill ok">수배서</span>' : '<span></span>'}</div>`; };
    body.innerHTML = `<div class="seg" role="tablist" aria-label="확장" style="margin-bottom:14px">${ZS.EX.map((n, i) => `<button type="button" role="tab" class="${i === st.hex ? 'on' : ''}" data-hex="${i}" aria-selected="${i === st.hex}">${esc(n)}</button>`).join('')}</div>
      <div class="hg">${Z.map(z => `<${go ? `button type="button" data-goz="${z.id}"` : 'div'} class="zc"><div class="zn2"><span>${esc(z.ko)}</span>${z.hp ? '<span class="pill gray">출현 지점</span>' : ''}</div>${['S', 'A', 'B'].map(R => (z[R] || []).slice().sort((a, b) => (R === 'B') * (ssMin(a[0]) - ssMin(b[0]))).map(m => line(R, m)).join('')).join('')}</${go ? 'button' : 'div'}>`).join('') || '<div class="emp">이 확장에는 마물 사냥 지역이 없어요</div>'}</div>`;
  }

  function mount(el, o) {
    css();
    if (host !== el || !root || !root.isConnected) { host = el; host.classList.add('jmb-host'); shell(); }
    if (o && o.tab) tab = o.tab;
    if (o && o.zone && ZM[o.zone]) { openZone(o.zone, o.mob || 0); return; }
    if (o && o.zone) { loadZones().then(() => { if (ZM[o.zone]) openZone(o.zone, o.mob || 0); else draw(true); }, () => draw(true)); return; }
    draw(true);
  }
  function unmount() { clearTimeout(toastT); }
  addEventListener('jam:auth', () => { if (root && root.isConnected && host && !host.hidden) { bodyTab = ''; draw(false); } });
  window.JamMob = { mount, unmount };
})();
