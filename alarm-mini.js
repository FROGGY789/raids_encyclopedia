/* alarm-mini.js — 🔔 알람 작은 창 (다른 창 · 게임 위에 계속 떠 있음)
 * 누가 받나: 내 알람 창(gath-alarm.js tabHtml)을 그릴 때 미리 받아 두고, 「작은 창으로 띄우기」를 누르면 open().
 * 되는 브라우저(PC 크롬 · 엣지)는 documentPictureInPicture, 안 되면 사이트 화면 안에 작은 카드로 띄움.
 * 보이는 것은 모두 JamGathAlarm.feed(now) 에서 옴 — 여기서는 시각을 따로 계산하지 않음.
 * 모양은 창 높이로 정함: 84 미만 = 한 줄, 140 미만 = 한 줄 + 다음 것, 그 위 = 큰 카드 + 목록 (카드에서 「지도 보기」를 누르면 목록 자리에 지도).
 * 1초 타이머는 작은 창 쪽에서 돌림 → 사이트 탭이 뒤에 있어도 알람 엔진(tick)이 제때 돎.
 */
(function () {
  'use strict';
  if (window.JamAlarmMini) return;
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const GA = () => window.JamGathAlarm;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const two = n => String(n).padStart(2, '0');
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const MAP = m => 'https://v2.xivapi.com/api/asset/map/' + m;
  const F1 = v => Number(v).toFixed(1), W0 = 330, H0 = 374, HB = 60;

  /* ---------- 글 ---------- */
  const hm = ms => { const d = new Date(ms); return two(d.getHours()) + ':' + two(d.getMinutes()); };
  const day0 = ms => new Date(ms).setHours(0, 0, 0, 0);
  function clk(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); if (s < 3600) return `${Math.floor(s / 60)}:${two(s % 60)}`; if (s >= 172800) return `${Math.floor(s / 86400)}일`; const m = Math.floor(s % 3600 / 60); return `${Math.floor(s / 3600)}시간${m ? ` ${m}분` : ''}`; }
  function dur(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); return s < 60 ? `${s}초` : s < 3600 ? `${Math.floor(s / 60)}분 ${two(s % 60)}초` : clk(ms); }
  const place = n => esc(n.z || '') + (n.x == null || n.k === 'ocean' ? (n.cd && (n.r || n.x == null) ? (n.z ? ' · ' : '') + esc(n.cd) : '') : ` ${F1(n.x)}, ${F1(n.y)}`);
  const flat = n => n.k === 'sub' || n.k === 'dye'; // 때가 되면 남은 시간이 필요 없는 것
  const UPT = n => n.k === 'sub' ? '귀환했어요' : n.k === 'dye' ? '바뀌었어요' : '남음';
  const WTT = n => n.k === 'sub' ? '뒤 귀환' : n.k === 'dye' ? '뒤 바뀜' : n.k === 'ocean' ? '뒤 승선' : n.av ? '뒤 도착' : n.k === 'wx' || n.k === 'sslog' ? '뒤 시작' : '뒤에 떠요';
  const DONE = n => n.r || n.av || n.k === 'wx' ? '확인' : n.f ? '잡았어요' : '캤어요';
  const hasMap = n => n.x != null && n.k !== 'ocean';
  const SEE = n => n.k === 'sub' ? '잠수함 보기' : n.k === 'dye' ? '염색 보기' : n.k === 'ocean' ? '배 보기' : n.k === 'wx' ? '날씨 보기' : '사이트에서 보기';

  /* ---------- 그림 ---------- */
  const sv = (bg, p) => `<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" fill="${bg}"/>${p}</svg>`;
  const PIC = {
    ocean: sv('#2f6fd0', '<path d="M9 23h22l-3.500 7h-15z" fill="#fff"/><path d="M19 9v12h-8zM21.500 12v9H29z" fill="#cfe2ff"/>'),
    sub: sv('#17736b', '<ellipse cx="19" cy="23" rx="12" ry="6.500" fill="#fff"/><path d="M16 17v-5h6v5z" fill="#fff"/><path d="M31 19l4-3v14l-4-3z" fill="#bfeee6"/><circle cx="14" cy="23" r="1.800" fill="#17736b"/><circle cx="20" cy="23" r="1.800" fill="#17736b"/>'),
    dye: sv('#c2532f', '<path d="M20 8c5 6.500 8 10.500 8 15a8 8 0 0 1-16 0c0-4.500 3-8.500 8-15z" fill="#fff"/><path d="M16 23a4 4 0 0 0 4 4.500" fill="none" stroke="#c2532f" stroke-width="2" stroke-linecap="round"/>'),
    sslog: sv('#5a45b8', '<path d="M10 11h8.500c1 0 1.500.5 1.500 1.500V30c0-1-.5-1.500-1.500-1.500H10zM30 11h-8.500c-1 0-1.500.5-1.500 1.500V30c0-1 .5-1.500 1.500-1.500H30z" fill="#fff"/>'),
    wx: sv('#2f7fb8', '<circle cx="16" cy="16" r="5.500" fill="#ffe08a"/><path d="M14 29h14a5 5 0 0 0 .5-10 7 7 0 0 0-13.200 1.200A4.500 4.500 0 0 0 14 29z" fill="#fff"/>'),
    bell: sv('#5a45b8', '<path d="M20 9a7 7 0 0 1 7 7v5l2 4H11l2-4v-5a7 7 0 0 1 7-7zM17 27h6a3 3 0 0 1-6 0z" fill="#fff"/>')
  };
  const pic = n => n.ic ? `<img src="${ICO(n.ic)}" alt="" onerror="this.style.visibility='hidden'">` : PIC[n.k] || PIC.bell;
  const CK = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M3.200 8.400 6.600 11.800 12.800 4.800" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const OPN = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 6.200 8 10.200 12 6.200" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const XX = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.900" stroke-linecap="round"/></svg>';

  const CSS = `
.am{--bg:#faf9fd;--ink:#221d3d;--sub:#5f5a78;--ln:#e8e5f1;--pri:#5a45b8;--gb:#e2f5ea;--gs:#3f5f50;--gt:#0d6b45;--gl:#bfe3ce;--gf:#14885a;--yb:#fff1d8;--ys:#6d5a35;--yt:#8f5200;--yl:#f0d6a6;--yf:#c77d12;--vb:#efecf8;--btn:#fff;
 display:flex;flex-direction:column;height:100%;min-height:0;box-sizing:border-box;background:var(--bg);color:var(--ink);font:500 13px/18px "Pretendard Variable",Pretendard,system-ui,sans-serif;letter-spacing:-.01em;word-break:keep-all;-webkit-font-smoothing:antialiased;overflow:hidden;user-select:none}
.am *{box-sizing:border-box}.am button{all:unset;box-sizing:border-box;cursor:pointer}.am button:focus-visible{outline:2px solid var(--pri);outline-offset:-2px}
.am .n{font-variant-numeric:tabular-nums}
.am .ic{flex:none;overflow:hidden;display:block}.am .ic img,.am .ic svg{display:block;width:100%;height:100%}
.am .el{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* 큰 카드 */
.am .hr{flex:none;padding:13px 14px;background:var(--gb)}
.am .hr.so{background:var(--yb);--gs:var(--ys);--gt:var(--yt);--gl:var(--yl);--gf:var(--yf)}
.am .hr.wa{background:var(--vb);--gs:var(--sub);--gt:var(--pri);--gl:#d9d3ef;--gf:var(--pri)}
.am .hr .r{display:flex;align-items:center;gap:11px}.am .hr .ic{width:44px;height:44px;border-radius:10px}
.am .hr .x{flex:1;min-width:0}.am .hr .x b{display:block;font-size:16px;font-weight:800;line-height:21px}.am .hr small{display:block;font-size:12.5px;font-weight:600;line-height:17px;color:var(--gs);white-space:nowrap}
.am .hr .t{flex:none;text-align:right}.am .hr .t b{display:block;font-size:24px;font-weight:800;line-height:26px;color:var(--gt);letter-spacing:-.02em;white-space:nowrap}.am .hr .t b.sm{font-size:16px;line-height:22px}.am .hr .t small{font-size:11.5px;line-height:14px}
.am .br{height:5px;border-radius:9px;background:var(--gl);margin:11px 0;overflow:hidden}.am .br i{display:block;height:100%;border-radius:9px;background:var(--gf)}
.am .bt{display:flex;gap:7px}.am .bt button{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:5px;height:34px;padding-top:.5px;line-height:34px;border-radius:9px;background:var(--btn);font-size:13px;font-weight:700;white-space:nowrap}.am .bt button:hover{filter:brightness(.97)}.am .bt .p{background:var(--gt);color:#fff}.am .bt svg{flex:none}
/* 목록 */
.am .ls{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:4px 0;scrollbar-width:thin}
.am .l{display:flex!important;align-items:center;gap:10px;width:100%;min-height:50px;padding:0 14px;position:relative}.am .l+.l:before{content:"";position:absolute;left:14px;right:14px;top:0;height:1px;background:var(--ln)}
.am .l:hover{background:#0000000a}.am .l.up{background:var(--gb)}
.am .l .h{flex:none;width:42px;font-size:14px;font-weight:750;line-height:17px;color:var(--pri)}.am .l .h small{display:block;font-size:11.5px;font-weight:650;line-height:14px;color:var(--sub)}.am .l.up .h{color:var(--gt);font-size:13px}
.am .l .ic{width:32px;height:32px;border-radius:8px}.am .l .x{flex:1;min-width:0}.am .l .x b{display:block;font-size:13.5px;font-weight:700;line-height:18px}.am .l .x small{display:block;font-size:12px;font-weight:550;line-height:16px;color:var(--sub)}
.am .l .w{flex:none;font-size:13px;font-weight:700;white-space:nowrap}
.am .em{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:12px;text-align:center;color:var(--sub);font-size:12.5px}.am .em b{color:var(--ink);font-size:14.5px;font-weight:750;line-height:20px}
.am .ft{flex:none;display:flex;justify-content:space-between;height:32px;padding:0 6px;border-top:1px solid var(--ln)}.am .ft button{display:flex;align-items:center;height:31px;padding:2.5px 8px 0;line-height:31px;font-size:12px;font-weight:650;color:var(--sub);white-space:nowrap}.am .ft button:hover{color:var(--ink)}
/* 지도 */
.am .mp{flex:1;min-height:0;position:relative;overflow:hidden;background:#cfc79a}.am .mp img{position:absolute;max-width:none}.am .mp svg{position:absolute;inset:0;width:100%;height:100%}
.am .mp span{position:absolute;height:22px;padding:.5px 8px 0;line-height:22px;border-radius:7px;background:#fff;box-shadow:0 2px 8px rgba(20,10,50,.3);font-size:12px;font-weight:750;white-space:nowrap;color:#b01c33}.am .mp span.n{padding-top:0;line-height:20.5px}.am .mp span.a{color:#1d4f9f}
.am .mp p{position:absolute;inset:0;display:grid;place-items:center;margin:0;font-weight:650;color:#4a4322}
/* 한 줄 */
.am .st{flex:none;position:relative;height:60px;display:flex;align-items:center;gap:11px;padding:0 14px 0 10px;color:#fff;background:#1b1927;overflow:hidden}
.am .st>*{position:relative}.am .st .fl{position:absolute;left:0;top:0;bottom:0;background:#322d4c;transition:width 1s linear}.am .st.up .fl{background:#107549}.am .st.so .fl{background:#8a5608}
.am .st .ic{width:40px;height:40px;border-radius:9px}.am .st .x{flex:1;min-width:0}.am .st .x b{display:block;font-size:15.5px;font-weight:750;line-height:20px}.am .st .x small{display:block;font-size:12.5px;font-weight:550;line-height:17px;color:#e6e2f2}
.am .st .t{flex:none;text-align:right}.am .st .t b{display:block;font-size:25px;font-weight:800;line-height:27px;letter-spacing:-.02em;white-space:nowrap}.am .st .t b.sm{font-size:16px;line-height:22px}.am .st .t small{display:block;font-size:11.5px;font-weight:600;line-height:14px;color:#e6e2f2;white-space:nowrap}
.am .st .bt{display:none;gap:6px}.am .st .bt button{flex:none;height:34px;padding:.5px 12px 0;background:#4a4562;color:#fff}.am .st .bt .p{background:#fff;color:#0d6b45}.am .st .bt .o{width:34px;padding:0}
.am .st:hover .bt,.am .st:focus-within .bt,.am.tap .st .bt{display:flex}.am .st:hover .t,.am .st:focus-within .t,.am.tap .st .t{display:none}
.am .nx{flex:1;min-height:0;display:flex;align-items:center;gap:9px;padding:0 14px 0 10px;background:#131119;color:#cfcbe0;font-size:12.5px;font-weight:600}.am .nx .ic{width:22px;height:22px;border-radius:5px}.am .nx span.el{flex:1;min-width:0}.am .nx b{flex:none;font-weight:700;color:#fff;white-space:nowrap}
.am.dk{background:#131119}.am.dk .st:only-child{flex:1;height:auto}.am.dk .em{background:#1b1927;color:#c3bed8;padding:6px}.am.dk .em b{color:#fff}
/* 화면 안에 뜨는 카드 */
.fw{display:flex;flex-direction:column;height:100%;border-radius:14px;overflow:hidden;box-shadow:0 18px 44px -10px rgba(10,6,34,.55),0 0 0 1px rgba(30,20,70,.18)}
.fw .tb{flex:none;display:flex;align-items:center;justify-content:space-between;height:32px;padding:0 4px 0 12px;background:#2b2a33;color:#eceaf3;font:650 12.5px/32px "Pretendard Variable",Pretendard,system-ui,sans-serif;cursor:move;touch-action:none;user-select:none}
.fw .tb span{padding-top:.5px}.fw .tb button{all:unset;display:grid;place-items:center;width:30px;height:30px;border-radius:8px;cursor:pointer}.fw .tb button:hover{background:#ffffff1f}.fw .tb button:focus-visible{outline:2px solid #cfc6ff;outline-offset:-2px}
.fw .am{flex:1;height:auto}
@media(prefers-color-scheme:dark){.am{--bg:#1f1d28;--ink:#eceaf3;--sub:#aaa5bd;--ln:#34313f;--pri:#b9abff;--gb:#173528;--gs:#a8cdb9;--gt:#7fe0b0;--gl:#285540;--gf:#4cc98d;--yb:#3a2d15;--ys:#dcc79b;--yt:#f5c97a;--yl:#5c4822;--yf:#e0a043;--vb:#2a2638;--btn:#34313f}.am .hr.wa{--gl:#423c5a}.am .bt .p{color:#10271c}.am .hr.wa .bt .p,.am .hr.so .bt .p{color:#16151a}.am .bt button:hover{filter:brightness(1.12)}.am .l:hover{background:#ffffff0d}}
@media(prefers-reduced-motion:reduce){.am .st .fl{transition:none}}`;

  /* ---------- 상태 ---------- */
  let PW = null, FL = null, RT = null, iv = 0, sel = null, map = false, sig = '', bigH = H0, L = [];
  const on = () => !!(PW || FL);
  const find = id => L.find(x => x.a.id === id);
  function cur() { const s = sel != null && find(sel); if (s) return s; sel = null; map = false; return L[0] && (L[0].up || L[0].soon) ? L[0] : null; }
  const size = () => RT ? RT.getBoundingClientRect() : { width: W0, height: H0 };

  /* ---------- 그리기: 틀이 바뀔 때만 다시 그리고, 숫자는 1초마다 글만 바꿈 (누르던 버튼이 사라지지 않게) ---------- */
  const T = (x, k) => `data-t="${x.a.id}" data-k="${k}"`;
  function hero(x) {
    const n = x.a.n, c = x.up ? '' : x.soon ? ' so' : ' wa', B = [];
    if (x.up) { B.push(`<button type="button" class="p" data-m="done">${CK}<span>${DONE(n)}</span></button>`); if (x.canSnz) B.push('<button type="button" data-m="snz">5분 뒤</button>'); }
    if (hasMap(n)) B.push(`<button type="button" data-m="map">${map ? '목록 보기' : '지도 보기'}</button>`); else B.push(`<button type="button" data-m="see">${SEE(n)}</button>`);
    if (!x.up && !x.soon && !map) B.push('<button type="button" data-m="back">목록 보기</button>');
    return `<div class="hr${c}"><div class="r"><span class="ic">${pic(n)}</span><div class="x"><b class="el">${esc(n.nm)}</b><small class="el n">${place(n)}</small></div><div class="t n"><b ${T(x, 'c')}></b><small>${x.up ? UPT(n) : WTT(n)}</small></div></div><div class="br"><i ${T(x, 'w')}></i></div><div class="bt">${B.join('')}</div></div>`;
  }
  function row(x, now) {
    const n = x.a.n, at = x.snz || x.s, dd = Math.round((day0(at) - day0(now)) / 864e5), D = new Date(at);
    const h = x.up ? '지금' : dd > 0 ? `<small>${dd === 1 ? '내일' : `${D.getMonth() + 1}/${D.getDate()}`}</small>${hm(at)}` : hm(at);
    return `<button type="button" class="l${x.up ? ' up' : ''}" data-m="pick" data-id="${x.a.id}"><span class="h n">${h}</span><span class="ic">${pic(n)}</span><span class="x"><b class="el">${esc(n.nm)}</b><small class="el n">${x.snz ? '5분 미뤘어요' : place(n)}</small></span><span class="w n" ${T(x, 'd')}></span></button>`;
  }
  function strip(x) {
    const n = x.a.n;
    return `<div class="st${x.up ? ' up' : x.soon ? ' so' : ''}"><i class="fl" ${T(x, 'w')}></i><span class="ic">${pic(n)}</span><div class="x"><b class="el">${esc(n.nm)}</b><small class="el n">${place(n)}</small></div><div class="t n"><b ${T(x, 'c')}></b><small>${x.up ? UPT(n) : WTT(n)}</small></div><div class="bt">${x.up ? (x.canSnz ? '<button type="button" data-m="snz">5분 뒤</button>' : '') + `<button type="button" class="p" data-m="done">${DONE(n)}</button>` : ''}<button type="button" class="o" data-m="big" aria-label="크게 보기">${OPN}</button></div></div>`;
  }
  const EMP = '<div class="em"><b>기다리는 알람이 없어요</b><span>종 모양을 누른 것이 여기에 모여요</span></div>';
  function draw() {
    if (!RT || !GA()) return;
    const now = Date.now(); L = GA().feed(now); const H = size().height, x = cur(); let h, cls = 'am';
    if (H < 140) {
      cls += ' dk'; const p = x || L[0], q = L.find(y => y !== p);
      h = !p ? EMP : strip(p) + (H < 84 ? '' : q ? `<div class="nx"><span class="ic">${pic(q.a.n)}</span><span class="el">${q.up ? '지금' : '다음'} · ${esc(q.a.n.nm)}</span><b class="n" ${T(q, 'n')}></b></div>` : '<div class="nx"><span class="el">다음 알람은 없어요</span></div>');
    } else {
      const rest = L.filter(y => y !== x);
      h = (x ? hero(x) : '') + (map && x ? `<div class="mp" data-map="${x.a.id}"><p>지도 불러오는 중</p></div>` : !L.length ? EMP : `<div class="ls">${rest.map(y => row(y, now)).join('') || '<div class="em" style="height:100%"><span>다음 알람은 없어요</span></div>'}</div>`)
        + `<div class="ft"><button type="button" data-m="bell">알람 ${GA().count()}개 관리</button><button type="button" data-m="small">한 줄로 줄이기</button></div>`;
    }
    const tap = RT.classList.contains('tap') && H < 140; cls += tap ? ' tap' : '';
    if (RT.className !== cls) RT.className = cls;
    if (h !== sig) { const o = RT.querySelector('.ls'), sc = o ? o.scrollTop : 0; sig = h; RT.innerHTML = h; const q = RT.querySelector('.ls'); if (q) q.scrollTop = sc; if (map && x) drawMap(x); }
    RT.querySelectorAll('[data-t]').forEach(e => {
      const y = find(+e.dataset.t); if (!y) return; const k = e.dataset.k, r = y.up ? y.e - now : (y.snz || y.s) - now, u = y.up && flat(y.a.n);
      if (k === 'w') { const v = y.up ? (u ? 100 : Math.max(0, Math.min(1, r / (y.e - y.s))) * 100) : Math.max(4, 100 - Math.min(1, r / 6e5) * 100); e.style.width = v.toFixed(1) + '%'; return; }
      const t = u ? (k === 'c' ? '도착' : '지금') : k === 'c' ? clk(r) : k === 'n' && !y.up ? dur(r) + ' 뒤' : dur(r), tx = u && k === 'c' && y.a.n.k === 'dye' ? '지금' : t;
      if (e.textContent !== tx) e.textContent = tx; if (k === 'c') e.classList.toggle('sm', tx.length > 5);
    });
  }

  /* ---------- 지도: 텔레포할 곳 → 자리 ---------- */
  let ZN = null, FZ = null; // 지역 이름 → 지도
  async function zone(nm) {
    if (!ZN) { const d = await GA().data(); ZN = new Map(Object.values(d.zones || {}).map(z => [z.ko, z])); ZN.nodes = new Map((d.nodes || []).map(n => [n.id, n])); }
    if (ZN.has(nm)) return ZN.get(nm);
    if (!FZ) FZ = fetch('./data/gather/fish.json?v=' + VER).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => new Map(Object.values(d.zones).map(z => [z.ko, z]))).catch(() => { FZ = null; return new Map(); });
    return (await FZ).get(nm);
  }
  async function drawMap(x) {
    const n = x.a.n, id = x.a.id; let z = null; try { z = await zone(n.z); } catch (e) {}
    const el = RT && RT.querySelector(`[data-map="${id}"]`); if (!el || !map) return;
    if (!z || !z.map) { el.innerHTML = '<p>이 지역 지도가 없어요</p>'; return; }
    const nd = ZN.nodes.get(id), A = z.ae || []; let ae = nd && nd.ae && nd.ae.x != null ? nd.ae : null;
    if (!ae) A.forEach(a => { const d = Math.hypot(a.x - n.x, a.y - n.y); if (!ae || d < ae.d) ae = Object.assign({ d }, a); });
    const f = v => (v - 1) * (z.sf || 100) / 4100, b = el.getBoundingClientRect(), W = b.width, H = b.height;
    const p = [f(n.x), f(n.y)], q = ae ? [f(ae.x), f(ae.y)] : p, dx = Math.abs(p[0] - q[0]), dy = Math.abs(p[1] - q[1]);
    const S = Math.max(W, H, Math.min(1300, (W - 110) / Math.max(dx, .001), (H - 84) / Math.max(dy, .001)));
    const cl = (v, w) => Math.max(0, Math.min(S - w, v)), ox = cl((p[0] + q[0]) / 2 * S - W / 2, W), oy = cl((p[1] + q[1]) / 2 * S - H / 2 + 6, H);
    const P = [p[0] * S - ox, p[1] * S - oy], Q = [q[0] * S - ox, q[1] * S - oy], c = v => v.toFixed(1), LN = `M${c(Q[0])} ${c(Q[1])}L${c(P[0])} ${c(P[1])}`;
    el.innerHTML = `<img src="${MAP(z.map)}" alt="${esc(n.z)} 지도" width="${c(S)}" height="${c(S)}" style="left:${c(-ox)}px;top:${c(-oy)}px"><svg aria-hidden="true">${ae ? `<path d="${LN}" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="${LN}" stroke="#5a45b8" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 8"/><circle cx="${c(Q[0])}" cy="${c(Q[1])}" r="9" fill="#2f6fd0" stroke="#fff" stroke-width="3"/>` : ''}<circle cx="${c(P[0])}" cy="${c(P[1])}" r="11" fill="#d3273f" stroke="#fff" stroke-width="3"/><circle cx="${c(P[0])}" cy="${c(P[1])}" r="3.400" fill="#fff"/></svg>${ae ? `<span class="a" data-y>텔레포 ${esc(ae.ko)}</span>` : ''}<span class="n" data-y>${F1(n.x)}, ${F1(n.y)}</span>`;
    // 이름표: 두 점 중 위에 있는 것은 위로, 아래 것은 아래로 · 창 밖으로 안 나가게
    const up = Q[1] <= P[1]; [...el.querySelectorAll('[data-y]')].reverse().forEach((s, i) => { const o = i ? Q : P, top = i ? up : !up, w = s.offsetWidth, r = i ? 12 : 14; let y = top ? o[1] - r - 25 : o[1] + r + 3; if (y < 4) y = o[1] + r + 3; if (y > H - 26) y = o[1] - r - 25; s.style.left = Math.round(Math.max(6, Math.min(W - w - 6, o[0] - w / 2))) + 'px'; s.style.top = Math.round(y) + 'px'; });
  }

  /* ---------- 누르기 ---------- */
  function tall(h) { // 창 높이 바꾸기 (사용자가 누른 때만 됨)
    if (PW) { try { PW.resizeTo(PW.outerWidth, h + PW.outerHeight - PW.innerHeight); } catch (e) {} }
    else if (FL) FL.style.height = `min(${h + 32}px,calc(100dvh - 24px))`;
    setTimeout(redraw, 60);
  }
  function redraw() { sig = ''; draw(); }
  function site(fn) { try { window.focus(); } catch (e) {} fn(); }
  function click(e) {
    const b = e.target.closest && e.target.closest('[data-m]'), k = b && b.dataset.m, G = GA(), x = cur() || (size().height < 140 ? L[0] : null);
    if (!b) { if (e.target.closest('.st') && e.pointerType === 'touch') RT.classList.toggle('tap'); return; }
    if (k === 'done' || k === 'snz') { if (!x) return; if (sel === x.a.id) { sel = null; map = false; } G.act(x.a.id, k, x.s, x.e); RT.classList.remove('tap'); b.blur(); draw(); return; }
    if (k === 'pick') { sel = +b.dataset.id; map = false; const y = find(sel); if (y && !y.up && hasMap(y.a.n)) map = true; if (map && size().height < 330) return tall(H0); redraw(); return; }
    if (k === 'map') { if (!x) return; map = !map; if (map) sel = x.a.id; else if (!x.up && !x.soon) sel = null; if (map && size().height < 330) return tall(H0); redraw(); return; }
    if (k === 'back') { sel = null; map = false; redraw(); return; }
    if (k === 'see') { if (x) site(() => G.see(x.a.id)); return; }
    if (k === 'bell') { site(() => { const H = window.JamHub; if (H && H.bellOpen) H.bellOpen(); }); return; }
    if (k === 'small') { bigH = Math.max(200, Math.round(size().height)); map = false; tall(HB); return; }
    if (k === 'big') { RT.classList.remove('tap'); tall(bigH); }
  }

  /* ---------- 열기 · 닫기 ---------- */
  const tell = () => { try { dispatchEvent(new CustomEvent('jam:alarm-mini', { detail: on() })); } catch (e) {} };
  function stop() { PW = FL = RT = null; iv = 0; sig = ''; sel = null; map = false; tell(); }
  function start(w) { iv = w.setInterval(() => { const G = GA(); if (G) G.tick(); draw(); }, 1000); draw(); tell(); }
  function close() { if (PW) { const w = PW; w.clearInterval(iv); stop(); try { w.close(); } catch (e) {} } else if (FL) { clearInterval(iv); FL.remove(); stop(); } }
  function float() {
    FL = document.createElement('div'); FL.className = 'jam-mini'; FL.setAttribute('role', 'dialog'); FL.setAttribute('aria-label', '알람 작은 창');
    FL.style.cssText = `position:fixed;right:12px;bottom:12px;z-index:2147482000;width:min(${W0}px,calc(100vw - 24px));height:min(${H0 + 32}px,calc(100dvh - 24px))`;
    const sh = FL.attachShadow({ mode: 'open' }); sh.innerHTML = `<style>${CSS}</style><div class="fw"><div class="tb"><span>내 알람</span><button type="button" aria-label="작은 창 닫기">${XX}</button></div><div class="am"></div></div>`;
    RT = sh.querySelector('.am'); RT.addEventListener('click', click); const tb = sh.querySelector('.tb'); tb.querySelector('button').addEventListener('click', close);
    tb.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; const r = FL.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; tb.setPointerCapture(e.pointerId);
      const mv = m => { FL.style.right = FL.style.bottom = 'auto'; FL.style.left = Math.max(4, Math.min(innerWidth - r.width - 4, m.clientX - dx)) + 'px'; FL.style.top = Math.max(4, Math.min(innerHeight - 40, m.clientY - dy)) + 'px'; }, up = () => { tb.removeEventListener('pointermove', mv); };
      tb.addEventListener('pointermove', mv); tb.addEventListener('pointerup', up, { once: true }); tb.addEventListener('pointercancel', up, { once: true }); });
    document.body.appendChild(FL); start(window);
  }
  async function open() {
    if (on()) { close(); return; }
    if (!GA()) return;
    if (!('documentPictureInPicture' in window)) { float(); return; }
    let w; try { w = await documentPictureInPicture.requestWindow({ width: W0, height: H0 }); } catch (e) { float(); return; }
    const d = w.document; d.documentElement.lang = 'ko'; d.title = '내 알람';
    const st = d.createElement('style'); st.textContent = [...document.styleSheets].map(s => { try { return [...s.cssRules].filter(r => r.type === 5 && /Pretendard/.test(r.cssText)).map(r => r.cssText).join(''); } catch (e) { return ''; } }).join('') + CSS + 'html,body{margin:0;height:100%;overflow:hidden}';
    d.head.appendChild(st); RT = d.createElement('div'); RT.className = 'am'; d.body.appendChild(RT); RT.addEventListener('click', click);
    PW = w; w.addEventListener('pagehide', () => { if (PW === w) stop(); }); w.addEventListener('resize', () => { if (PW === w) { if (w.innerHeight >= 200) bigH = w.innerHeight; redraw(); } }); start(w);
  }
  addEventListener('jam:gath-alarm', () => { if (on()) draw(); });
  addEventListener('resize', () => { if (FL) redraw(); });
  window.JamAlarmMini = { open, close, on, draw };
})();
