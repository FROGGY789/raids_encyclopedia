/* gath-wx.js — 🌦️ 채집 도우미: 날씨 (「무엇을 찾나」 → 다음 시각 하나 · 14일 표 · 위치 · 함께 되는 것 · S급 날씨 셈)
 *
 * gath.js 가 「날씨」 탭을 처음 열 때만 받음 (같은 ?v=). 데이터 data/gather/weather.json (tools/weather/build.py · up.js).
 *   { W[날씨] = [이름, 아이콘], R[날씨표] = [[날씨, 누적 확률]…], Z[] = 지역 { t 번호, p 지명 번호, ko, ex, k 종류, map, sf, wr }, U[] = 쓸모(물고기 · 탐험수첩 · S급 · 에우레카 · 날씨 마물 · 무인도 · 우주 임무) }
 * 계산은 전부 gath-alarm.js 것(wxAt · calcWins · fishWins)을 씀 → 화면의 「다음 시각」과 알람이 울리는 때가 늘 같음.
 *
 * 조건 열쇠(q): 다른 화면에서 여는 버튼 data-wxgo · 알람 n.q 가 같은 글을 씀
 *   'fish:41412:p3712' 물고기(p = 지명 번호) · 'ss:번호' 탐험수첩 · 's:번호' S급 · 'nm:번호' 에우레카 마물 · '종류:번호:지역' · 'z:지역' 지역만 · 'c:지역:날씨.날씨:바로전.바로전:시작-끝' 직접 고른 것
 *   (번호가 자료에 없으면 뒤의 지역만으로 엶)
 * 이 브라우저에만 저장: 'jamkeon.gath.wx' = { m0, m1 (내 시간), q (마지막에 본 조건) }
 */
(function () {
  'use strict';
  if (window.JamGathWx) return;
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'jamkeon.gath.wx', AID = 7000000, DAYS = 60;
  const EX = ['신생', '창천', '홍련', '칠흑', '효월', '황금'];
  const COL = { 1: '#ffd976', 2: '#fff0c2', 3: '#d3d8e1', 4: '#e9e4d8', 5: '#a6dcc0', 6: '#2f7f65', 7: '#7fb4ea', 8: '#3c70c4', 9: '#bda1ee', 10: '#7450c4', 11: '#d8ae74', 14: '#ef8557', 15: '#cdeaf8', 16: '#6fbbdc', 17: '#97489e', 49: '#3d7280', 50: '#5344ad', 148: '#b9ad90', 149: '#b83d80', 190: '#f0a9c8', 191: '#a52a83' };
  const DARK = new Set([6, 8, 10, 17, 49, 50, 149, 191]); // 흰 글씨
  const KC = { ss: '#23874a', s: '#c4123b', nm: '#6d4fe0', mob: '#8a5a16', isle: '#0f8076', cos: '#4a4f8c', fish: '#1f77b8' };
  const GL = { fish: 'M3 12c4-6 10-6 14 0-4 6-10 6-14 0zM17 12l4-4v8z', ss: 'M4 5h7v14H4zM13 5h7v14h-7z', s: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.300 3 1.200-6L3.400 9.300l6-.7z', nm: 'M12 3l8 9-8 9-8-9z', mob: 'M5 20c0-8 3-14 7-14s7 6 7 14l-3.500-2-3.500 2-3.500-2z', isle: 'M12 21V11h1.500v10zM12 10c-1-4-5-5-8-3 3 0 5 1 8 3zm0 0c1-4 5-5 8-3-3 0-5 1-8 3z', cos: 'M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z' };
  const two = n => String(n).padStart(2, '0');
  const hm = ms => { const d = new Date(ms); return two(d.getHours()) + ':' + two(d.getMinutes()); };
  const day0 = ms => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return +d; };
  const dayN = (ms, now) => { const k = Math.round((day0(ms) - day0(now)) / 864e5), d = new Date(ms); return k === 0 ? '오늘' : k === 1 ? '내일' : k === 2 ? '모레' : `${d.getMonth() + 1}월 ${d.getDate()}일`; };
  const wk = ms => '일월화수목금토'[new Date(ms).getDay()];
  const dur = ms => { const m = Math.max(1, Math.round(ms / 60000)); if (m >= 1440) { const d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); return `${d}일${h ? ` ${h}시간` : ''}`; } return m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}` : `${m}분`; };
  const tmT = t => { const f = h => { const v = h % 24, m = Math.round((v % 1) * 60); return m ? `${Math.floor(v)}:${two(m)}` : String(Math.floor(v)); }; return `${f(t[0])}~${f(t[1])}시`; };
  const jo = (s, a, b) => { const c = s.charCodeAt(s.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b; };
  const small = () => innerWidth < 700;

  /* ---------- 데이터 ---------- */
  let D = null, dP = null, dErr = null, C = {}, Zt = new Map();
  function load() {
    return dP || (dP = fetch('./data/gather/weather.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => { Zt = new Map(j.Z.map(z => [z.t, z])); j.U.forEach(u => { u.f = { t: u.tm || null, w: u.w || null, pw: u.pw || null, wr: j.R[Zt.get(u.z).wr], hold: u.hold || 0, d: DAYS }; u.q = `${u.k}:${u.id}:${u.z}`; }); D = j; dErr = null; return j; }, e => { dErr = e; dP = null; throw e; }));
  }
  const GA = () => C.ga && C.ga();
  const Wn = w => (D.W[w] || ['?'])[0];
  const ico = (w, n) => `<img class="xi" src="${C.ICO(D.W[w][1])}" width="${n}" height="${n}" alt="${esc(Wn(w))}" onerror="this.style.visibility='hidden'">`;
  const wAt = (z, ms) => GA().wxAt(D.R[z.wr], ms);
  const pct = (z, w) => { let a = 0, s = 0; for (const [r, c] of D.R[z.wr]) { if (r === w) s += c - a; a = c; } return s; };
  const P0 = ms => Math.floor(ms / GA().WP) * GA().WP;
  const short = z => z.ko.replace('검은장막 숲 ', '').replace('기라바니아 ', '').replace('에우레카: ', '').replace(' 지대', '');
  const uIc = (u, n) => u.ic ? `<img class="xu" src="${C.ICO(u.ic)}" width="${n}" height="${n}" alt="" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">` : `<i class="xu g" style="width:${n}px;height:${n}px;background:${KC[u.k]}" aria-hidden="true"><svg viewBox="0 0 24 24" width="${n * .6}" height="${n * .6}" fill="#fff"><path d="${GL[u.k]}"/></svg></i>`;
  const uSub = u => u.k === 'fish' ? `${u.big ? '터주 · ' : ''}${u.at}` : u.k === 'ss' ? `${small() ? '' : '탐험'}수첩 ${u.no}번` : u.k === 's' ? 'S급 마물' : u.k === 'nm' ? (u.pre ? `부르는 몹 ${u.by}의 조건` : `Lv ${u.lv} · 부르는 몹 ${u.by}`) : u.k === 'mob' ? `날씨 마물${u.lv ? ` · Lv ${u.lv}` : ''}` : u.k === 'isle' ? `무인도 동물 · ${u.sz}형` : `우주 임무 · ${u.job.join(' · ')}`;
  const uNote = u => u.mo ? `${u.mo}에 나온다고 알려져 있어요 · 달 모양은 계산에 넣지 않았어요` : !u.chk ? '' : u.k === 'fish' ? '바로 전 날씨 조건은 확인 안 됨' : '날씨 조건은 확인 안 됨';

  /* ---------- 고른 것 ---------- */
  let st = { u: null, z: 0, w: null, pw: null, tm: null, hold: 0 }, my = { m0: 20, m1: 24 }, op = '', warned = false, L = [];
  const use = u => { st = { u, z: u.z, w: u.w || null, pw: u.pw || null, tm: u.tm || null, hold: u.hold || 0 }; };
  const free = () => { st.u = null; st.hold = 0; };
  const spec = () => ({ t: st.tm, w: st.w, pw: st.pw, wr: D.R[Zt.get(st.z).wr], hold: st.hold, d: DAYS });
  const isEmpty = () => !st.w && !st.pw && !st.tm;
  const curQ = () => st.u ? st.u.q : `c:${st.z}:${(st.w || []).join('.')}:${(st.pw || []).join('.')}:${st.tm ? st.tm.join('-') : ''}`;
  function pick(q) { // 열쇠 → 고른 것 (없는 번호면 false)
    const a = String(q || '').split(':'), k = a[0];
    if (k === 'z' || k === 'c') {
      const z = Zt.get(+a[1]); if (!z) return false;
      const P = D.R[z.wr].map(r => r[0]), ws = s => { const r = String(s || '').split('.').map(Number).filter(w => P.includes(w)); return r.length ? r : null; };
      const t = String(a[4] || '').split('-').map(Number), tm = t.length === 2 && t.every(x => x >= 0 && x <= 24) && t[0] !== t[1] ? t : null;
      st = { u: null, z: z.t, w: ws(a[2]), pw: ws(a[3]), tm, hold: 0 };
      if (isEmpty()) st.w = [[...new Set(P)].sort((x, y) => pct(z, x) - pct(z, y))[0]]; // 지역만 왔으면 그곳에서 가장 드문 날씨부터
      return true;
    }
    const M = D.U.filter(u => u.k === k && u.id === +a[1]); if (!M.length) return +a[2] > 0 && pick('z:' + a[2]);
    const p = a[2] || ''; use(M.find(u => p[0] === 'p' ? Zt.get(u.z).p === +p.slice(1) : u.z === +p) || M[0]);
    return true;
  }
  function first(now) { // 처음 열면: 곧(1~12시간 뒤) 열리는 것 중 가장 드문 물고기
    const g = GA(), M = D.U.filter(u => u.k === 'fish' && u.pw && !u.chk).map(u => [u, g.calcWins(u.f, now, 1, 1).list[0]]).filter(x => x[1] && x[1][0] - now > 36e5 && x[1][0] - now < 432e5).sort((a, b) => a[0].up - b[0].up);
    use(M.length ? M[0][0] : D.U.find(u => u.k === 's'));
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ m0: my.m0, m1: my.m1, q: curQ() })); warned = false; }
    catch (e) { if (!warned) { warned = true; say('저장 공간이 꽉 차서 고른 것을 기억하지 못해요'); } }
  }
  const say = t => { const g = GA(); if (g && g.notice) g.notice(t); else if (C.toast) C.toast(t); };

  /* ---------- 알람 (gath-alarm.js 엔진 · 종류 「날씨」) ---------- */
  function alOf(q, u) {
    const g = GA(); if (!g) return null; const A = g.list();
    return A.find(a => a.n.q === q) || (u && u.k === 'fish' && A.find(a => a.id === g.FID + u.id && a.n.f && g.sameF(a.n.f, u.f))) || null; // 도감에서 이미 건 같은 물고기 알람
  }
  function newId(q) { let h = 0; for (const c of q) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; h %= 1000000; const g = GA(); while (g.has(AID + h)) h = (h + 1) % 1000000; return AID + h; }
  const cond = s => (s.hold ? (s.hold === 200 ? '비가 그친 지 200분' : `${s.w.map(Wn).join('/')} ${s.hold}분 이어짐`) : [s.pw ? `${s.pw.map(Wn).join('/')} 다음 ${s.w ? s.w.map(Wn).join('/') : '아무 날씨'}` : s.w ? s.w.map(Wn).join('/') : '', s.tm ? `에오르제아 ${tmT(s.tm)}` : ''].filter(Boolean).join(' · ')) + (s.u && s.u.mo ? ` · ${s.u.mo}` : '');
  const cusNm = () => `${short(Zt.get(st.z))} ${st.w ? st.w.map(Wn).join('/') : st.pw ? `${st.pw.map(Wn).join('/')} 다음` : '시간'}`;
  function snapOf(q) {
    const u = D.U.find(x => x.q === q), s = u ? { u, z: u.z, w: u.w, pw: u.pw, tm: u.tm, hold: u.hold || 0 } : st, z = Zt.get(s.z), w0 = (s.hold === 200 ? [7] : s.w || s.pw || [1])[0];
    const n = { q, f: u ? u.f : spec(), nm: u ? u.nm : cusNm(), ic: (u && u.ic) || D.W[w0][1], z: z.ko + (u && u.k === 'fish' ? ` · ${u.at}` : ''), cd: cond(s), k: 'wx' };
    if (u && u.x != null) { n.x = u.x; n.y = u.y; } return n;
  }
  function toggleAl(q) {
    const g = GA(); if (!g) return; const u = D.U.find(x => x.q === q), a = alOf(q, u);
    if (a) { g.remove(a.id); say('알람을 지웠어요'); return; }
    const n = snapOf(q), id = newId(q); g.add({ id, gaSnap: () => n });
    const ld = g.leadOf(id); if (g.stored()) say(`알람을 걸었어요 · ${ld ? `${ld}분 전에` : '시작할 때'} 알려 드려요 (사이트를 열어 둔 동안)`);
  }
  const bell = u => `<button type="button" class="xb${alOf(u.q, u) ? ' on' : ''}" data-wxal="${esc(u.q)}" aria-label="${esc(u.nm)} 알람" aria-pressed="${!!alOf(u.q, u)}" data-yfk="b-${esc(u.q)}">${GA().BELL(16)}</button>`;
  function syncAlarm() {
    if (!root || !root.isConnected || !D || !GA()) return;
    root.querySelectorAll('[data-wxal]').forEach(b => { const q = b.dataset.wxal, on = !!alOf(q, D.U.find(u => u.q === q)); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); const s = b.querySelector('span'); if (s) s.textContent = on ? '알람 켜짐' : '열릴 때마다 알람'; });
  }

  /* ---------- 그리기: 문장 ---------- */
  let host = null, root = null, tick = 0; const $ = k => root.querySelector(`[data-yx="${k}"]`);
  const DN = () => small() ? 10 : 14;
  const wl = a => a.map(w => ico(w, small() ? 26 : 30)).join('') + `<span>${esc(a.length === 1 ? Wn(a[0]) : small() && a.length > 2 ? a.length + '가지' : a.map(Wn).join(' · '))}</span>`;
  const dd = (k, cls, t, m, lb) => `<span class="xd"><button type="button" data-yo="${k}" data-yfk="o-${k}" class="${cls}" aria-haspopup="true" aria-expanded="${op === k}" aria-label="${lb}">${t}</button>${op === k ? m() : ''}</span>`;
  function ask() {
    const z = Zt.get(st.z), dz = dd('z', '', `<span>${esc(short(z))}</span>`, mz, '지역 고르기');
    const ae = root.contains(document.activeElement) && document.activeElement.dataset ? document.activeElement.dataset.yfk : null, om = root.querySelector('.xm'), sc = om ? om.scrollTop : 0;
    let h;
    if (st.hold === 200) h = `${dz}<span class="nw">에 비가 200분 동안 안 온 뒤</span>`;
    else {
      const dw = dd('w', st.w ? '' : 'e', st.w ? wl(st.w) : '<span>아무 날씨</span>', () => mw('w'), '날씨 고르기');
      h = st.hold ? `${dz}<span class="nw">에서</span>${dw}<span class="nw">${jo(Wn(st.w[0]), '이', '가')} ${st.hold}분 넘게 이어질 때</span>`
        : `${dz}<span class="nw">에서</span>${dd('pw', st.pw ? '' : 'e', st.pw ? wl(st.pw) : '<span>앞 날씨 상관없이</span>', () => mw('pw'), '바로 전 날씨 고르기')}${st.pw ? `<span class="nw">${jo(Wn(st.pw[st.pw.length - 1]), '이', '가')} 끝나고</span>` : ''}${dw}<span class="nw">일 때,</span>${dd('tm', st.tm ? '' : 'e', `<span>${st.tm ? `에오르제아 ${tmT(st.tm)}` : '아무 때나'}</span>`, mt, '에오르제아 시간 고르기')}`;
    }
    $('st').innerHTML = h;
    if (ae) { const f = $('st').querySelector(`[data-yfk="${ae}"]`); if (f) f.focus({ preventScroll: true }); }
    const m = root.querySelector('.xm'); if (m) { m.scrollTop = sc; const r = m.getBoundingClientRect(), o = innerWidth - 12 - r.right; if (o < 0 && !small()) m.style.left = o + 'px'; }
  }
  function mz() {
    const g = {}; for (const z of D.Z) { if (z.fix || z.k === 'house') continue; const k = z.k === 'field' ? EX[z.ex] : z.k === 'city' ? '도시' : '특수필드 · 섬 · 우주'; (g[k] = g[k] || []).push(z); }
    return `<div class="xm zz"><div class="zc">${Object.entries(g).map(([k, A]) => `<div><h5>${k}</h5>${A.map(z => `<button type="button" data-yz="${z.t}" data-yfk="z-${z.t}"${z.t === st.z ? ' class="on"' : ''}><span>${esc(short(z))}</span></button>`).join('')}</div>`).join('')}</div></div>`;
  }
  function mw(f) {
    const z = Zt.get(st.z), A = [...new Set(D.R[z.wr].map(r => r[0]))];
    return `<div class="xm"><button type="button" data-yf="${f}" data-yw="0" data-yfk="${f}-0"${st[f] ? '' : ' class="on"'}><span>${f === 'pw' ? '앞 날씨 상관없이' : '아무 날씨'}</span></button>${A.map(w => { const on = (st[f] || []).includes(w); return `<button type="button" data-yf="${f}" data-yw="${w}" data-yfk="${f}-${w}" aria-pressed="${on}"${on ? ' class="on"' : ''}>${ico(w, 26)}<span>${esc(Wn(w))}</span><small>${pct(z, w)}%</small></button>`; }).join('')}<p>여러 개 고를 수 있어요</p></div>`;
  }
  function mt() {
    const s = (k, v) => `<select data-yh="${k}" data-yfk="h-${k}" aria-label="${k ? '끝' : '시작'} 시각">${[...Array(24).keys()].map(h => `<option value="${h}"${Math.floor(v) === h ? ' selected' : ''}>${h}시</option>`).join('')}</select>`, t = st.tm || [0, 0];
    return `<div class="xm"><button type="button" data-yt="" data-yfk="t-0"><span>아무 때나</span></button><button type="button" data-yt="6,19" data-yfk="t-1"><span>낮</span><small>6~19시</small></button><button type="button" data-yt="19,6" data-yfk="t-2"><span>밤</span><small>19~6시</small></button><div class="xh">${s(0, t[0])}<span>부터</span>${s(1, t[1] % 24)}<span>까지</span></div></div>`;
  }

  /* ---------- 그리기: 답 · 표 · 지도 ---------- */
  const isMy = w => { for (let d = day0(w[0]); d < w[1]; d = day0(d + 90e6)) if (w[0] < d + my.m1 * 36e5 && w[1] > d + my.m0 * 36e5) return true; return false; };
  const myAt = (w, now) => { for (let d = day0(Math.max(w[0], now)); d < w[1]; d = day0(d + 90e6)) { const s = Math.max(w[0], now, d + my.m0 * 36e5); if (s < Math.min(w[1], d + my.m1 * 36e5)) return s; } return Math.max(w[0], now); }; // 내 시간 안에서 처음 되는 때
  function answer(now) {
    const n = L[0], z = Zt.get(st.z), an = root.querySelector('.xa'), w1 = n && !isEmpty() ? wAt(z, Math.max(n[0], Math.min(now, n[1] - 1))) : st.w ? st.w[0] : 3;
    an.style.setProperty('--wc', COL[w1] || '#d3d8e1'); an.classList.toggle('dk', DARK.has(w1));
    const nm = st.u ? st.u.nm : cusNm(), q = curQ(), note = st.u ? uNote(st.u) : z.short ? '이 지역의 확률 자료는 일부 확인 안 됨' : '';
    if (isEmpty()) { put('an', '<div class="xq"></div><div class="d">날씨나 시간을 골라 주세요</div><div class="l">위 문장에서 밑줄 친 말을 누르면 바꿀 수 있어요</div>'); return; }
    if (!n) { put('an', `<div class="xq">${st.u ? uIc(st.u, 34) : ''}<span class="xnm">${esc(nm)}</span></div><div class="d">${DAYS}일 안에는 없어요</div><div class="l">조건을 넓혀 보세요</div>`); return; }
    const on = n[0] <= now, f = L.find(w => isMy([Math.max(w[0], now), w[1]])), a = f ? myAt(f, now) : 0, pv = st.pw ? wAt(z, P0(on ? now : n[0]) - GA().WP) : 0;
    put('an', `<div class="xq">${st.u ? uIc(st.u, 34) : ''}<span class="xnm">${esc(nm)}</span></div><div class="d">${on ? '지금 열려 있어요' : `${dayN(n[0], now)} ${wk(n[0])}요일`}</div><div class="t">${hm(on ? n[1] : n[0])}</div><div class="l">${on ? `까지 · ${dur(n[1] - now)} 남음` : `${dur(n[0] - now)} 뒤 · ${dur(n[1] - n[0])} 동안`}</div>
      <div class="xg">${st.pw ? ico(pv, 44) + '<span class="xar">→</span>' : ''}${ico(w1, 44)}<span class="nw">${st.pw ? esc(Wn(pv)) + ' → ' : ''}${esc(Wn(w1))}</span></div>${note ? `<p class="xn">${esc(note)}</p>` : ''}
      <button type="button" class="xgo${alOf(q, st.u) ? ' on' : ''}" data-wxal="${esc(q)}" data-yfk="go" aria-pressed="${!!alOf(q, st.u)}">${GA().BELL(16)}<span>${alOf(q, st.u) ? '알람 켜짐' : '열릴 때마다 알람'}</span></button>
      <div class="xf"><span>내 시간에 맞는 다음</span><b>${f ? a <= now ? '지금' : `${dayN(a, now)} ${hm(a)}` : `${DAYS}일 안에 없음`}</b></div>`);
  }
  // 바뀐 것만 넣음 (초점 · 말풍선이 튀지 않게)
  function put(k, h) { const e = $(k); if (!e || e._h === h) return; const ae = document.activeElement, fk = e.contains(ae) && ae.dataset ? ae.dataset.yfk : null; e._h = h; e.innerHTML = h; if (fk) { const f = e.querySelector(`[data-yfk="${CSS.escape(fk)}"]`); if (f) f.focus({ preventScroll: true }); } }
  function map() {
    const u = st.u, z = Zt.get(st.z), has = !!(u && u.x != null), e = $('mp'), k = z.map + (has ? `:${u.x}:${u.y}:${u.at || ''}` : '');
    if (e._k === k) return; const same = e._k && e._k.split(':')[0] === z.map; e._k = k;
    if (!same) e.innerHTML = `<img alt="${esc(z.ko)} 지도" decoding="async" src="${C.mapUrl(z.map)}"><b></b><span></span><em>지도 불러오는 중…</em>`;
    const im = e.querySelector('img'), p = v => has ? (v - 1) * (z.sf / 100) / 41 : .5; e._p = [p(has && u.x), p(has && u.y)]; e.querySelector('b').hidden = !has;
    e.querySelector('span').textContent = has ? `${(u.at || short(z)).replace(/^.*?: /, '')} · X ${u.x} Y ${u.y}` : z.ko;
    if (!same) { im.onload = () => { const m = e.querySelector('em'); if (m) m.remove(); mapPos(); }; im.onerror = () => { im.remove(); const m = e.querySelector('em'); if (m) m.textContent = '지도를 못 불러왔어요'; }; }
    mapPos();
  }
  function mapPos() {
    const e = root && $('mp'); if (!e || !e._p) return; const W = e.clientWidth, H = e.clientHeight, s = Math.max(W * 1.5, H * 1.2), [px, py] = e._p, x = Math.min(0, Math.max(W - s, W / 2 - px * s)), y = Math.min(0, Math.max(H - s, H / 2 - py * s));
    const im = e.querySelector('img'), b = e.querySelector('b'); if (im) im.style.cssText = `width:${s}px;height:${s}px;transform:translate(${x}px,${y}px)`; if (b) { b.style.left = x + px * s + 'px'; b.style.top = y + py * s + 'px'; }
  }
  function table(now) {
    const n = DN(), end = day0(day0(now) + n * 864e5 + 36e5), V = isEmpty() ? [] : L.filter(w => w[0] < end), T = small() ? [0, 6, 12, 18] : [0, 3, 6, 9, 12, 15, 18, 21];
    const ln = V.map(w => w[1] - w[0]).sort((a, b) => a - b), mx = ln[ln.length - 1] || 0, md = ln[ln.length >> 1] || 0; let mxd = 0, R = '';
    $('tt').textContent = `${n}일 동안 ${V.length}번`;
    for (let d = 0; d < n; d++) {
      const s = day0(day0(now) + d * 864e5 + 36e5), e = day0(s + 90e6), X = t => (t - s) / (e - s) * 100, W = V.filter(w => w[0] < e && w[1] > s), S = V.filter(w => w[0] >= s && w[0] < e || (d === 0 && w[0] < s)), D0 = new Date(s); let tag = '';
      if (!mxd && V.length > 2 && mx > md * 1.3 && S.some(w => w[1] - w[0] >= mx - 1000)) { mxd = 1; tag = '<span class="mx">가장 긺</span>'; }
      const F = (tag && S.find(w => w[1] - w[0] >= mx - 1000)) || S.find(isMy) || S[0];
      R += `<div class="xr"><span class="dn${D0.getDay() === 0 ? ' su' : D0.getDay() === 6 ? ' sa' : ''}">${d < 2 ? dayN(s, now) : `${D0.getMonth() + 1}/${D0.getDate()}`}<small>${wk(s)}</small></span><div class="xz"><u style="left:${my.m0 / 24 * 100}%;width:${(my.m1 - my.m0) / 24 * 100}%"></u>${T.slice(1).map(h => `<s style="left:${h / 24 * 100}%"></s>`).join('')}${W.map(w => { const a = Math.max(0, X(w[0])), b = Math.min(100, X(w[1])); return `<i${isMy([Math.max(w[0], s), Math.min(w[1], e)]) ? ' class="my"' : ''} style="left:${a.toFixed(2)}%;width:${(b - a).toFixed(2)}%" data-jtip="${hm(w[0])}~${hm(w[1])}"></i>`; }).join('')}${d === 0 ? `<q style="left:${X(now).toFixed(2)}%"></q>` : ''}</div><span class="ts">${F ? `${hm(F[0])}~${hm(F[1])}${tag || (S.length > 1 ? `<small>외 ${S.length - 1}번</small>` : '')}` : '<small class="no">없음</small>'}</span></div>`;
    }
    put('tr', `<div class="xr hh"><span></span><div class="xz">${T.map(h => `<em style="left:${h / 24 * 100}%${h ? '' : ';transform:none'}">${h}시</em>`).join('')}</div><span></span></div>${R}`);
  }
  const row = (u, mid, r, cls) => `<div class="xs${cls || ''}">${uIc(u, 38)}<button type="button" class="nb" data-yu="${esc(u.q)}" data-yfk="u-${esc(u.q)}"><b>${esc(u.nm)}${u.k === 's' ? ` <span>${esc(short(Zt.get(u.z)))}</span>` : ''}</b><small>${mid}</small></button><span class="r">${r}</span>${bell(u)}</div>`;
  function together(now) {
    const n = isEmpty() ? null : L[0], g = GA(), z = Zt.get(st.z); if (!n) { put('wi', '<h2>이때 함께</h2><p class="xe">시각이 정해지면 같은 때 되는 것을 모아 보여 드려요</p>'); return; }
    const a = Math.max(n[0], now), b = n[1], find = f => D.U.filter(f).map(u => [u, g.calcWins(u.f, a, 1, 1).list[0]]).filter(x => x[1] && x[1][0] < b).sort((x, y) => x[0].up - y[0].up), nm0 = st.u && st.u.nm;
    const uniq = A => { const s = new Set(); return A.filter(([u]) => !s.has(u.nm) && s.add(u.nm)); };
    const A1 = uniq(find(u => u.z === st.z && u.nm !== nm0)).slice(0, 5), A2 = A1.length < 5 ? uniq(find(u => u.z !== st.z && u.k !== 's' && u.up < 4 && u.nm !== nm0)).slice(0, 5 - A1.length) : [];
    const it = ([u, w], o) => row(u, (o ? esc(short(Zt.get(u.z))) + ' · ' : '') + esc(uSub(u)), `<b>${hm(Math.max(a, w[0]))}~${hm(w[1])}</b>`);
    put('wi', (A1.length ? `<h2>이때 ${esc(short(z))}에서 함께</h2>${A1.map(x => it(x)).join('')}` : '') + (A2.length ? `<h2>같은 시각 다른 지역의 드문 것</h2>${A2.map(x => it(x, 1)).join('')}` : '') || '<h2>이때 함께</h2><p class="xe">같은 때 겹치는 것이 없어요</p>');
  }
  function srank(now) {
    const g = GA();
    put('sk', '<h2>S급 마물 날씨 조건</h2>' + D.U.filter(u => u.k === 's').map(u => {
      const z = Zt.get(u.z), w = g.fishWins(u.f, now, 1, DAYS)[0]; let mid, bar = '';
      if (u.hold) { // 조건 날씨가 몇 분째 이어지고 있나
        let p = P0(now); const on = u.w.includes(wAt(z, p)); if (on) for (let i = 0; i < 600 && u.w.includes(wAt(z, p - g.WP)); i++) p -= g.WP;
        const m = on ? Math.floor((now - p) / 60000) : 0; bar = on ? `<span class="mt"><i style="width:${Math.min(100, m / u.hold * 100).toFixed(1)}%"></i></span>` : '';
        mid = u.hold === 200 ? (on ? `비가 그친 지 ${m}분 / 200분` : '지금 비가 와요 · 그치면 200분을 세요') : on ? `비가 이어진 지 ${m}분 / ${u.hold}분` : `비가 ${u.hold}분 넘게 이어질 때`;
      } else mid = `${u.w.map(Wn).join(' · ')}${u.tm ? ` · ${small() ? '' : '에오르제아 '}${tmT(u.tm)}` : ''}${u.mo ? ` · ${u.mo}` : u.chk ? ' · 조건 확인 안 됨' : ''}`;
      const r = !w ? `<small>${DAYS}일 안에 없음</small>` : w[0] <= now ? `<b class="ok">지금</b><small>${hm(w[1])}까지</small>` : `<b>${dayN(w[0], now) === '오늘' ? '' : dayN(w[0], now) + ' '}${hm(w[0])}</b><small>${dur(w[0] - now)} 뒤</small>`;
      return row(u, mid + bar, r, bar ? ' hb' : '');
    }).join(''));
  }
  function draw() {
    if (!root) return;
    if (!D || !GA()) { root.innerHTML = dErr ? `<div class="card emp"><b>날씨 자료를 못 불러왔어요</b>${esc(dErr.message)}<br><button type="button" class="more" data-xretry>다시 시도</button></div>` : '<div class="card emp">날씨 불러오는 중…</div>'; return; }
    if (!$('st')) shell();
    ask(); calc();
  }
  function calc() { const now = Date.now(); L = isEmpty() ? [] : GA().calcWins(spec(), now, 500, DAYS).list; answer(now); table(now); map(); together(now); srank(now); }
  function shell() {
    const hs = [...Array(25).keys()], se = (k, a, b) => `<select data-ym="${k}" aria-label="내 시간 ${k === 'm0' ? '시작' : '끝'}">${hs.slice(a, b).map(h => `<option value="${h}"${my[k] === h ? ' selected' : ''}>${h}시</option>`).join('')}</select>`;
    root.innerHTML = `<section class="card xk"><div class="xq0"><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="7.5" cy="7.5" r="5.5"/><path d="M12 12l4 4"/></svg><input type="search" data-yx="q" autocomplete="off" placeholder="${small() ? '이름으로 찾기' : '물고기 · 탐험수첩 · 마물 · 임무 · 지역 이름으로 찾기'}" aria-label="이름으로 찾기"><div class="sg" data-yx="sg" hidden></div></div><div class="xt" data-yx="st"></div></section>
      <div class="x2"><section class="xa"><div data-yx="an"></div><div class="wm" data-yx="mp"></div></section>
      <section class="card xc"><div class="th"><h2 data-yx="tt"></h2><label><span>내 시간</span>${se('m0', 0, 24)}<span>~</span>${se('m1', 1, 25)}</label></div><div data-yx="tr"></div></section></div>
      <div class="x3"><section class="card xc" data-yx="wi"></section><section class="card xc" data-yx="sk"></section></div>`;
    root.querySelector('.xq0 input').addEventListener('keydown', onKey);
  }

  /* ---------- 이름으로 찾기 ---------- */
  let fi = 0, SL = [];
  function sugg() {
    const v = $('q').value.trim().replace(/\s/g, ''), s = $('sg'); if (!v) { s.hidden = true; return; }
    const now = Date.now(), nz = x => x.replace(/\s/g, ''), U = D.U.filter(u => nz(u.nm).includes(v)).sort((a, b) => (nz(b.nm).startsWith(v) - nz(a.nm).startsWith(v)) || a.nm.length - b.nm.length);
    SL = D.Z.filter(z => !z.fix && z.k !== 'house' && nz(z.ko).includes(v)).slice(0, 3).map(z => ({ q: 'z:' + z.t, z })).concat(U.map(u => ({ q: u.q, u }))).slice(0, 9); fi = Math.max(0, Math.min(fi, SL.length - 1)); s.hidden = false;
    s.innerHTML = SL.map(({ u, z }, i) => { const w = u && GA().fishWins(u.f, now, 1, DAYS)[0]; return `<button type="button" data-ys="${i}"${i === fi ? ' class="f"' : ''}>${u ? uIc(u, 34) : ico(wAt(z, now), 34)}<span><b>${esc(u ? u.nm : z.ko)}</b><small>${esc(u ? uSub(u) : '지역 · 지금 ' + Wn(wAt(z, now)))}</small></span><small class="nw">${!u ? '' : !w ? '' : w[0] <= now ? '지금' : dayN(w[0], now) + ' ' + hm(w[0])}</small></button>`; }).join('') || '<p>날씨를 타는 것 중에는 없어요</p>';
  }
  function take(i) { const x = SL[i]; if (!x) return; pick(x.q); $('q').value = ''; $('sg').hidden = true; op = ''; save(); draw(); }
  function onKey(e) { if (e.isComposing) return; const k = e.key; if (k === 'ArrowDown' || k === 'ArrowUp') { fi = Math.max(0, Math.min(SL.length - 1, fi + (k === 'ArrowDown' ? 1 : -1))); sugg(); e.preventDefault(); } else if (k === 'Enter') take(fi); else if (k === 'Escape' && !$('sg').hidden) { $('sg').hidden = true; e.stopPropagation(); } }

  /* ---------- 누르기 ---------- */
  function onClick(e) {
    const g = s => e.target.closest(s); let b;
    if (g('[data-xretry]')) { dErr = null; draw(); load().then(ready, draw); return; }
    if (!D) return;
    if ((b = g('[data-wxal]'))) { toggleAl(b.dataset.wxal); return; }
    if ((b = g('[data-ys]'))) { take(+b.dataset.ys); return; }
    if ((b = g('[data-yu]'))) { pick(b.dataset.yu); op = ''; save(); draw(); root.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
    if ((b = g('[data-yo]'))) { op = op === b.dataset.yo ? '' : b.dataset.yo; ask(); return; }
    if ((b = g('[data-yz]'))) {
      const hd = st.hold; free(); st.z = +b.dataset.yz; const P = D.R[Zt.get(st.z).wr].map(r => r[0]); if (hd === 200) st.w = [7];
      for (const f of ['w', 'pw']) if (st[f]) { st[f] = st[f].filter(w => P.includes(w)); if (!st[f].length) st[f] = null; }
      if (!st.w) st.w = [P[P.length - 1]]; op = ''; save(); draw(); return;
    }
    if ((b = g('[data-yw][data-yf]'))) {
      free(); const w = +b.dataset.yw, f = b.dataset.yf; if (!w) st[f] = null; else { const a = st[f] || []; st[f] = a.includes(w) ? a.filter(x => x !== w) : [...a, w]; if (!st[f].length) st[f] = null; } save(); draw(); return;
    }
    if ((b = g('[data-yt]'))) { free(); st.tm = b.dataset.yt ? b.dataset.yt.split(',').map(Number) : null; op = ''; save(); draw(); }
  }
  function onChange(e) {
    const t = e.target; if (t.dataset.yh != null) { const c = st.tm ? st.tm.slice() : [0, 0]; c[+t.dataset.yh] = +t.value; free(); st.tm = c[0] === c[1] ? null : c; save(); draw(); }
    else if (t.dataset.ym) { my[t.dataset.ym] = +t.value; if (my.m1 <= my.m0) { if (t.dataset.ym === 'm0') my.m1 = Math.min(24, my.m0 + 1); else my.m0 = Math.max(0, my.m1 - 1); } root.querySelectorAll('[data-ym]').forEach(s => { s.value = my[s.dataset.ym]; }); save(); calc(); }
  }
  document.addEventListener('pointerdown', e => { if (!root || !root.isConnected || !D) return; if (op && !(e.target.closest && e.target.closest('.jgw .xd'))) { op = ''; ask(); } const s = $('sg'); if (s && !s.hidden && !(e.target.closest && e.target.closest('.jgw .xq0'))) s.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && op && root && root.isConnected) { const k = op; op = ''; ask(); const f = root.querySelector(`[data-yo="${k}"]`); if (f) f.focus({ preventScroll: true }); } });
  addEventListener('resize', () => { if (root && root.isConnected && D && GA()) { mapPos(); clearTimeout(onClick._t); onClick._t = setTimeout(() => { if (root && root.isConnected && !op) draw(); }, 200); } });

  /* ---------- 붙이기 ---------- */
  function takeQ() { const q = window.JamWxQ; if (!q || !D || !GA()) return false; window.JamWxQ = null; op = ''; if (pick(q)) { save(); return true; } say('날씨 조건을 찾지 못했어요'); return false; }
  addEventListener('jam:wxq', () => { if (root && root.isConnected && takeQ()) draw(); });
  function ready() {
    if (!root || !D || !GA()) return draw();
    if (!st.z) { let s = {}; try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {} if (s.m0 >= 0 && s.m0 < 24 && s.m1 > s.m0 && s.m1 <= 24) my = { m0: s.m0 | 0, m1: s.m1 | 0 }; if (!takeQ() && !(s.q && pick(s.q))) first(Date.now()); } else takeQ();
    draw();
  }
  let lastS = 0;
  function upd() {
    if (!root || !root.isConnected) { clearInterval(tick); tick = 0; return; }
    if (!D || !GA() || !root.offsetParent) return; const now = Date.now(), s = Math.floor(now / 15000);
    if (s === lastS && !(L[0] && (L[0][1] <= now || Math.abs(now - L[0][0]) < 1000))) return; lastS = s; calc();
  }
  function mount(el, ctx) {
    C = ctx; addCss(); host = el; host.innerHTML = '<div class="jgw"></div>'; root = host.firstChild; op = '';
    root.addEventListener('click', onClick); root.addEventListener('change', onChange); root.addEventListener('input', e => { if (e.target.dataset.yx === 'q') { fi = 0; sugg(); } });
    clearInterval(tick); tick = setInterval(upd, 1000);
    draw(); if (D) ready(); else load().then(ready, draw);
  }
  function unmount() { clearInterval(tick); tick = 0; }

  let css = null;
  function addCss() {
    if (css) return; css = document.createElement('style'); css.textContent = `
.jgw{--xl:#e7e3f3;--xb:#fff;--xh:#f2effb;--xm:#a7a0c4;--xn:#f1eefb;font-variant-numeric:tabular-nums;word-break:keep-all}
.jgw .nw{white-space:nowrap}.jgw .card.card{background:var(--xb);border-radius:24px;-webkit-backdrop-filter:none;backdrop-filter:none}
.jgw select,.jgw input{font:inherit;color:inherit}
.jgw .xi{display:block;flex:none;border-radius:50%}.jgw .xu{display:grid;place-items:center;flex:none;border-radius:22%;background:#2a2740;object-fit:cover}
.jgw .xk{position:relative;z-index:5;padding:20px 26px 22px;margin-bottom:16px}
.jgw .xq0{position:relative;max-width:620px}.jgw .xq0 input{width:100%;height:46px;border:1.5px solid #cfc9e2;border-radius:23px;padding:0 20px 0 46px;font-size:15px;font-weight:500;background:var(--xb);-webkit-appearance:none;appearance:none}.jgw .xq0 input::placeholder{color:#8f89a6}.jgw .xq0>svg{position:absolute;left:17px;top:14px;color:var(--sub);pointer-events:none}
.jgw .sg{position:absolute;z-index:30;left:0;right:0;top:52px;background:var(--xb);border-radius:18px;box-shadow:0 18px 50px -12px #221d3d77,0 0 0 1px var(--xl);padding:6px;max-height:400px;overflow:auto}.jgw .sg p{margin:0;padding:12px 14px;color:var(--sub)}
.jgw .sg button{all:unset;box-sizing:border-box;display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:10px;align-items:center;width:100%;padding:6px 10px;border-radius:12px;cursor:pointer}.jgw .sg button:hover,.jgw .sg button.f{background:var(--xh)}.jgw .sg span{min-width:0}.jgw .sg b,.jgw .sg span small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jgw .sg b{font-weight:650}.jgw .sg small{color:var(--sub);font-size:12px;font-weight:500}
.jgw .xt{display:flex;flex-wrap:wrap;align-items:center;gap:12px 10px;margin-top:18px;font-size:25px;line-height:46px;font-weight:700;letter-spacing:-.03em}
.jgw .xd{position:relative;display:inline-flex}.jgw .xd>button{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:8px;height:46px;line-height:44px;border-bottom:2.5px solid var(--ink);padding:2px 2px 0;font-weight:760;letter-spacing:-.03em;white-space:nowrap;cursor:pointer}.jgw .xd>button::after{content:"";width:8px;height:8px;border:solid var(--ink);border-width:0 2px 2px 0;transform:rotate(45deg);margin:-5px 4px 0 4px}.jgw .xd>button.e{color:var(--sub);border-bottom-style:dashed;border-bottom-color:#b9b3cf}
.jgw .xm{position:absolute;z-index:25;left:0;top:54px;box-sizing:border-box;background:var(--xb);border-radius:18px;box-shadow:0 18px 50px -12px #221d3d77,0 0 0 1px var(--xl);padding:8px;font-size:14px;line-height:20px;font-weight:600;letter-spacing:0;max-height:440px;overflow:auto;min-width:210px}.jgw .xm button{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:10px;height:40px;padding:0 12px;border-radius:11px;white-space:nowrap;width:100%;cursor:pointer}.jgw .xm button:hover{background:var(--xh)}.jgw .xm button.on{background:var(--ink);color:var(--xb)}.jgw .xm small{margin-left:auto;color:var(--sub);padding-left:14px;font-size:12.5px}.jgw .xm button.on small{color:inherit;opacity:.75}.jgw .xm h5{margin:8px 12px 2px;font-size:12px;line-height:18px;color:var(--sub);font-weight:600}.jgw .xm p{margin:4px 12px 4px;font-size:12px;line-height:18px;color:var(--sub);font-weight:500}
.jgw .zc{column-count:3;column-gap:6px}.jgw .xm.zz{width:590px;max-width:calc(100vw - 40px);max-height:min(560px,70vh)}.jgw .zc>div{break-inside:avoid}.jgw .xm.zz button{height:32px}
.jgw .xh{display:flex;align-items:center;gap:8px;padding:8px 10px;white-space:nowrap}.jgw .xh select,.jgw .th select{height:32px;border:1px solid var(--xl);border-radius:10px;padding:0 6px;background:var(--xb);color:var(--ink);font-weight:650}
.jgw .x2{display:grid;grid-template-columns:404px minmax(0,1fr);gap:16px;align-items:stretch}
.jgw .xa{border-radius:24px;padding:24px 26px 0;background:var(--wc);color:#221d3d;overflow:hidden;display:flex;flex-direction:column}.jgw .xa.dk{color:#fff}
.jgw .xq{display:flex;align-items:center;gap:8px;font-weight:650;height:34px}.jgw .xq .xnm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:15px}
.jgw .xa .d{font-size:21px;line-height:28px;font-weight:700;margin-top:16px}.jgw .xa .t{font-size:92px;line-height:96px;font-weight:800;letter-spacing:-.06em;margin-left:-5px;white-space:nowrap}.jgw .xa .l{font-size:16px;line-height:24px;font-weight:600}
.jgw .xg{display:flex;align-items:center;gap:8px;margin:18px 0 0;font-weight:650;font-size:15px}.jgw .xg .xi{box-shadow:0 0 0 2px #fff}.jgw .xn{margin:12px 0 0;font-size:12.5px;line-height:18px;font-weight:600;opacity:.85}
.jgw .xgo{all:unset;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:48px;line-height:48px;padding-top:.5px;border-radius:24px;background:#221d3d;color:#fff;font-weight:680;font-size:15px;margin-top:18px;cursor:pointer;white-space:nowrap}@media(min-resolution:1.9dppx){.jgw .xgo{padding-top:0}}.jgw .xgo span{padding-top:.5px}.jgw .xgo svg{display:block}.jgw .xgo.on{background:#fff;color:#221d3d}
.jgw .xf{margin-top:14px;padding:13px 0 18px;border-top:1px solid color-mix(in srgb,currentColor 24%,transparent);display:flex;justify-content:space-between;gap:10px;white-space:nowrap;line-height:20px}.jgw .xf b{font-weight:720}
.jgw .wm{flex:1;min-height:170px;margin:0 -26px;position:relative;overflow:hidden;background:#d9cfae}.jgw .wm img{position:absolute;left:0;top:0;max-width:none}.jgw .wm b{position:absolute;width:20px;height:20px;margin:-10px;box-sizing:border-box;border-radius:50%;background:#d2264f;border:3px solid #fff;box-shadow:0 2px 8px #0008}.jgw .wm span{position:absolute;left:14px;bottom:12px;max-width:calc(100% - 28px);box-sizing:border-box;height:28px;line-height:28px;padding:.5px 12px 0;border-radius:14px;background:#fffffff2;color:#221d3d;font-size:13px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jgw .wm em{position:absolute;left:0;right:0;top:50%;margin-top:-20px;text-align:center;font-style:normal;font-size:13px;color:#5b5238}
.jgw .xc{padding:18px 22px 14px;min-width:0}.jgt .jgw .xc h2{display:block;margin:0 0 6px;font-size:17px;line-height:26px;font-weight:720}.jgt .jgw .xs~h2{margin-top:14px}.jgw .xe{margin:4px 0 8px;color:var(--sub)}
.jgw .th{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px}.jgt .jgw .th h2{margin:0;white-space:nowrap}.jgw .th label{display:flex;align-items:center;gap:7px;color:var(--sub);font-size:13px;white-space:nowrap}
.jgw .xr{display:grid;grid-template-columns:84px minmax(0,1fr) 172px;gap:14px;align-items:center;height:35px;border-top:1px solid var(--xl)}.jgw .xr.hh{height:22px;border:0;color:var(--sub);font-size:12px}
.jgw .dn{white-space:nowrap;font-weight:620}.jgw .dn small{color:var(--sub);font-weight:500;font-size:12px;margin-left:5px}.jgw .dn.su,.jgw .dn.su small{color:#c4123b}.jgw .dn.sa,.jgw .dn.sa small{color:#2160c4}
.jgw .xz{position:relative;height:100%}.jgw .xz u{position:absolute;top:0;bottom:0;background:var(--xn)}.jgw .xz i{position:absolute;top:8px;height:18px;border-radius:4px;background:var(--xm);min-width:4px}.jgw .xz i.my{background:var(--ink)}.jgw .xz s{position:absolute;top:0;bottom:0;width:1px;background:var(--xl)}.jgw .xz em{position:absolute;font-style:normal;transform:translateX(-50%);white-space:nowrap}.jgw .xz q{position:absolute;top:0;bottom:0;width:2px;background:#d2264f;quotes:none}
.jgw .ts{white-space:nowrap;font-size:13px;font-weight:600}.jgw .ts small{color:var(--sub);font-weight:500;font-size:12px;margin-left:5px}.jgw .ts small.no{margin:0}.jgw .mx{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:20px;line-height:20px;padding:0 7px;border-radius:10px;background:#ffe9b0;color:#6a4700;font-size:11.5px;font-weight:680;margin-left:6px}
.jgw .x3{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;margin-top:16px;align-items:start}
.jgw .xs{display:grid;grid-template-columns:38px minmax(0,1fr) auto 34px;gap:12px;align-items:center;min-height:54px;border-top:1px solid var(--xl)}.jgw .xs.hb{min-height:66px}.jgw .nb{all:unset;min-width:0;cursor:pointer;border-radius:8px}.jgw .nb b{display:block;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jgw .nb b span{font-weight:500;color:var(--sub);font-size:12.5px}.jgw .nb:hover b{color:var(--pri)}.jgw .xs small{display:block;color:var(--sub);font-size:12px;line-height:16px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jgw .xs .r{text-align:right;white-space:nowrap}.jgw .xs .r b{font-weight:650}.jgw .r .ok{color:var(--ok)}
.jgw .mt{display:block;height:8px;border-radius:4px;background:var(--xl);overflow:hidden;margin-top:5px}.jgw .mt i{display:block;height:100%;background:#c4123b;border-radius:4px}
.jgw .xb{all:unset;box-sizing:border-box;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;border:1px solid var(--xl);background:var(--xb);color:#8e87a8;cursor:pointer}.jgw .xb svg{display:block}.jgw .xb:hover{color:var(--pri)}.jgw .xb.on{background:#6d4fe0;border-color:#6d4fe0;color:#fff}
.jgw button:focus-visible,.jgw select:focus-visible,.jgw input:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
@media(max-width:1100px){.jgw .x2,.jgw .x3{grid-template-columns:minmax(0,1fr)}.jgw .wm{min-height:200px;flex:none}}
@media(max-width:700px){.jgw .xk{padding:14px 16px 18px}.jgw .xt{font-size:20px;gap:6px 8px;line-height:40px}.jgw .xd{position:static}.jgw .xd>button{height:40px;line-height:38px}.jgw .xm{left:12px;right:12px;top:auto;margin-top:46px;min-width:0}.jgw .xm.zz{width:auto;max-width:none;max-height:60vh}.jgw .zc{column-count:2}.jgw .xa{padding:20px 20px 0}.jgw .wm{margin:0 -20px}.jgw .xa .t{font-size:78px;line-height:84px}.jgw .xc{padding:14px 14px 10px}.jgw .th{flex-wrap:wrap;gap:6px 12px}.jgw .xr{grid-template-columns:66px minmax(0,1fr) 88px;gap:8px}.jgw .dn small{margin-left:3px}.jgw .ts small:not(.no),.jgw .ts .mx{display:none}[data-yx="sk"] .xu{display:none}[data-yx="sk"] .xs{grid-template-columns:minmax(0,1fr) auto 34px}.jgw .xs{gap:10px}}
@media(prefers-color-scheme:dark){.jgw{--xl:#34313f;--xb:#1f1d28;--xh:#2c2938;--xm:#6b6490;--xn:#2a2740}.jgw .xq0 input{background:#15141b;border-color:#4a4660}.jgw .xq0 input::placeholder{color:#8a869c}.jgw .xa:not(.dk){background:color-mix(in srgb,var(--wc) 78%,#16151a)}.jgw .xa.dk{background:color-mix(in srgb,var(--wc) 84%,#16151a)}.jgw .dn.su,.jgw .dn.su small{color:#ff8fa6}.jgw .dn.sa,.jgw .dn.sa small{color:#8fb8ff}.jgw .mx{background:#4a3a14;color:#ffdc8a}.jgw .mt i{background:#e8476b}.jgw .xz q{background:#ff5c7f}.jgw .wm img{filter:brightness(.85)}}
`; document.head.appendChild(css);
  }
  window.JamGathWx = { mount, unmount, load, syncAlarm, _s: () => ({ st, my, L, D }) };
})();
