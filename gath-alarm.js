/* gath-alarm.js — 🔔 채집 도우미 알람 (3단계: 알람 엔진 · 말풍선 · 소리 · 브라우저 알림 · 설정 화면 조각)
 *
 * 누가 받나: hub.js 가 사이트를 열 때 localStorage 'jamkeon.gath.alarm' 에 알람이 있으면 바로 받음(어느 화면에서든 울리게),
 *   아니면 채집 도우미(gath.js)나 장터 ⛏️ 채집 탭이 처음 필요할 때 받음 (hub.js JamHub.gathAlarm).
 * 알람마다 채집터 시각(t · up)과 이름 · 아이콘 · 좌표를 같이 저장해 두므로 엔진은 nodes.json 없이 돎.
 * 사이트를 열어 둔 탭에서만 울림(서버 알림 없음). 1초 간격 타이머 하나 · 백그라운드 탭에서 늦게 깨도
 *   채집터가 아직 떠 있으면 울리고, 이미 진 것은 울리지 않음. 같은 창(시작 시각)은 last 로 한 번만.
 * 저장: { v:1, set:{기본 설정}, list:[{ id, on, o:개별 설정|null, last:울린 창 시작(ms), snz:{s,e,t}|null, d:'날짜', dn:오늘 횟수, n:{t,up,nm,ic,z,x,y,k} }] }
 * 🎣 물고기 알람(4단계): id = 1000000 + 물고기 품목 id, n = { f:{t:[시작,끝](에오르제아 시)|없음, w:[날씨 id], pw:[바로 전 날씨 id], wr:[[날씨 id, 누적 확률]]}, nm, ic, z, x, y, k:'fish'|'big', cd:'조건 글' }
 *   → 지역 날씨 표까지 알람에 같이 넣어 두므로 fish.json 없이도 어느 화면에서든 다음 기회를 계산해 울림.
 * 🚢 먼바다 낚시 출항 알람(7단계 · gath-ocean.js): id = 3000000 + 2시간 칸 번호, n = { r:{s:승선 시작(현실 ms), d:승선 창 길이(ms)}, nm, ic, z:'출항지', cd:'항로', k:'ocean' }
 *   → 한 번만 쓰는 현실 시각 창. 창이 끝나면 목록에서 저절로 빠짐. 기본 「5분 전」은 알람마다의 설정(o.lead)으로 넣음.
 * ⚡ 직감 낚시 도착 알람(gath-intu.js): id = 5000000 + 물고기 품목 id, n = { av:[[도착 시각, 창이 닫히는 시각](현실 ms) …], nm, ic, z, x, y, cd:'낚시터', k:'intu' }
 *   → 미리 계산한 도착 시각 목록. 다 쓰면 목록에 남아 있다가 직감 낚시 탭을 열 때 다시 채워짐.
 * 🐤 초코보 염색 알람(etc-dye.js): id = 9900001 하나뿐, n = { r:{s:색이 바뀌는 때, d}, k:'dye' } — 먼바다 배처럼 한 번 울리면 목록에서 빠짐
 * 🌦️ 날씨 알람(gath-wx.js): id = 7000000 + 조건 글에서 만든 번호(0~999999 · 겹치면 다음 번호), n = { q:'조건 열쇠'(날씨 탭을 그 조건으로 다시 엶), f:{t, w, pw, wr, hold:이어져야 하는 현실 분, d:며칠 앞까지}, nm, ic, z, x·y(없을 수 있음), cd, k:'wx' }
 *   hold = 「w 날씨가 그만큼 이어진 뒤부터 끝날 때까지」 (갈록 = 비 없는 날씨 200분 · 레드로네트 = 비 30분).
 * 날씨 공식(wxVal): 현실 시각 → 0~99 값 → 지역 날씨 표에서 첫 번째로 「값 < 누적 확률」인 날씨. 날씨는 에오르제아 8시간(현실 23분 20초)마다 바뀜.
 *   검증: npm eorzea-weather 3.2.0 과 7개 지역 × 2000칸 비교해 모두 같음 (data/gather/README.md).
 */
(function () {
  'use strict';
  if (window.JamGathAlarm) return;
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const KEY = 'jamkeon.gath.alarm';
  const EM = 175000 / 60, MIN = 60000, SNZ = 5 * MIN;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const two = n => String(n).padStart(2, '0');
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const KIND = { unspoiled: '미지', legendary: '전설', ephemeral: '환상', fish: '어부', big: '터주', king: '터주왕', ocean: '먼바다', sslog: '탐험수첩', sub: '잠수함', intu: '직감', wx: '날씨', dye: '염색' };
  const LEADS = [[0, '뜰 때'], [1, '1분 전'], [2, '2분 전'], [3, '3분 전'], [5, '5분 전']];
  const HOW = [['snd', '소리', '고른 소리로 알려요'], ['toast', '화면 말풍선', '오른쪽 위에 띄워요'], ['noti', '브라우저 알림', '다른 창을 보고 있어도 알려요'], ['blink', '탭 제목 깜빡이기', '다른 탭에 있을 때 제목으로 알려요']];
  const SNDS = [['dd', '딩동'], ['bell', '종소리'], ['beep', '삐삐'], ['drop', '방울']];
  const DEF = () => ({ lead: 2, how: { snd: true, toast: true, noti: false, blink: true }, snd: 'dd', vol: 0.6, rep: 'every', cap: 3, dnd: { on: false, a: '01:00', b: '09:00' } });
  const fmtC = v => Number(v).toFixed(1);
  const hm = ms => { const d = new Date(ms); return two(d.getHours()) + ':' + two(d.getMinutes()); };
  function dur(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); if (s >= 3600) { const m = Math.floor(s % 3600 / 60); return `${Math.floor(s / 3600)}시간${m ? ' ' + m + '분' : ''}`; } return s >= 60 ? `${Math.floor(s / 60)}분 ${two(s % 60)}초` : `${s}초`; }
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); };

  /* ---------- 저장 ---------- */
  function read() {
    let j = null; try { j = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    const s = j && typeof j === 'object' ? j : {}, g = s.set && typeof s.set === 'object' ? s.set : {}, set = Object.assign(DEF(), g);
    set.how = Object.assign(DEF().how, g.how || {}); set.dnd = Object.assign(DEF().dnd, g.dnd || {});
    const okN = n => n && (n.av ? Array.isArray(n.av) : n.r ? n.r.s > 0 && n.r.d > 0 && n.r.s + n.r.d > Date.now() : n.f ? Array.isArray(n.f.wr) && n.f.wr.length : Array.isArray(n.t) && n.t.length && n.up > 0);
    const list = Array.isArray(s.list) ? s.list.filter(a => a && a.id && okN(a.n)) : [];
    return { v: 1, set, list };
  }
  let S = read();
  let full = false; // 저장 공간이 꽉 참 → 알람은 이 창에서 계속 돌고, 한 번만 알려 줌
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); full = false; } catch (e) { if (!full) { full = true; setTimeout(() => notice('저장 공간이 꽉 차서 알람을 저장하지 못했어요 · 이 창을 닫으면 사라져요'), 60); } } }
  function emit() { try { dispatchEvent(new CustomEvent('jam:gath-alarm')); } catch (e) {} }
  function changed() { persist(); emit(); run(); }
  // 다른 탭에서 바꾸면 이 탭도 따라감
  addEventListener('storage', e => { if (e.key === KEY) { S = read(); emit(); run(); } });
  const get = id => S.list.find(a => a.id === +id) || null;
  /* ---------- 🎣 잡은 물고기 (낚시 도감 체크) — localStorage 'jamkeon.gath.caught' = { 물고기 품목 id: 잡은 시각(ms) } ---------- */
  const FID = 1000000, IID = 5000000, CKEY = 'jamkeon.gath.caught';
  let CA = null;
  function caughtMap() { if (!CA) { try { const j = JSON.parse(localStorage.getItem(CKEY)); CA = j && typeof j === 'object' && !Array.isArray(j) ? j : {}; } catch (e) { CA = {}; } } return CA; }
  function caught(id, on) {
    const m = caughtMap(); if (on === undefined) return m[id] || 0;
    if (on) m[id] = Date.now(); else delete m[id];
    try { localStorage.setItem(CKEY, JSON.stringify(m)); } catch (e) {}
    try { dispatchEvent(new CustomEvent('jam:gath-caught', { detail: { id: +id, on: !!on } })); } catch (e) {}
    gsTouched();
    return m[id] || 0;
  }
  /* ---------- ☁️ 도감 체크 계정 저장 (낚시 caught + 광부·원예 logdone · 본인 것만 · 권한 gath.sync 가 쓰기일 때) ----------
   * 이 브라우저가 먼저 · 바뀐 때(GST)와 마지막으로 맞춘 때(GSM {u, t})를 비교해 더 새로운 쪽으로 맞춤 (업적 백과와 같은 방식) */
  const LKEY = 'jamkeon.gath.logdone', SKEY = 'jamkeon.gath.ss', HKEY = 'jamkeon.book.hunt', GST = 'jamkeon.gath.sync.t', GSM = 'jamkeon.gath.sync';
  const lsJ = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const lsW = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const gsAU = () => window.JamAuth && window.JamAuth.active;
  const gsCan = () => !!(gsAU() && window.JamAuth.ready && (window.JamAuth.can('gath.sync') === 'w' || window.JamAuth.can('book.sync') === 'w') && window.JamAuth.gathGet);
  const gsEnc = m => Object.keys(m).map(n => (+n).toString(36)).join(',');
  // 토벌수첩 체크 {칸: 마리 수} ↔ '칸:마리 수' 36진수 쉼표
  const hEnc = m => Object.keys(m).filter(k => +m[k] > 0 && +k >= 0 && +k < 4096).map(k => (+k).toString(36) + ':' + Math.min(99, +m[k] | 0).toString(36)).join(',');
  const hDec = str => { const o = {}; String(str || '').split(',').filter(Boolean).forEach(x => { const [a, b] = x.split(':'), k = parseInt(a, 36), n = parseInt(b, 36); if (k >= 0 && n > 0) o[k] = Math.min(99, n); }); return o; };
  const gsDec = (str, old) => { const o = {}, now = Date.now(); String(str || '').split(',').filter(Boolean).forEach(x => { const n = parseInt(x, 36); if (n > 0) o[n] = (old && old[n]) || now; }); return o; };
  let GS = 'local', gsT = null, gsBusy = false, gsMe = null, gsStyle = null;
  const GST_T = { local: ['lo', '💻 이 브라우저에만 저장'], wait: ['wt', '☁️ 저장하는 중'], ok: ['ok', '☁️ 계정에 저장됨'], err: ['er', '⚠️ 저장 실패 · 다시 할게요'] };
  const gsTip = () => GS === 'local' ? (gsAU() ? '도감 체크를 계정에 저장할 권한이 없어요' : '로그인하면 폰·PC 어디서든 같은 체크가 보여요') : '폰·PC 어디서든 같은 체크가 보여요';
  function gsHtml() { gsCss(); const T = GST_T[GS]; return `<span class="gsy ${T[0]}" data-gsy data-jtip="${gsTip()}">${T[1]}</span>`; }
  function gsCss() {
    if (!gsStyle) { gsStyle = document.createElement('style'); gsStyle.textContent = '.gsy{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:24px;padding:0 10px 0.5px;border-radius:999px;font-size:12px;font-weight:800;line-height:1;white-space:nowrap;word-break:keep-all;background:rgba(127,127,140,.14);color:var(--sub,#888)}.gsy.ok{background:rgba(47,182,124,.15);color:#1f9a63}.gsy.wt{background:rgba(80,120,255,.14);color:#4f74e0}.gsy.er{background:rgba(220,70,70,.14);color:#d04848}.gsy.gsy{line-height:24px;padding-top:.5px;padding-bottom:0}'; document.head.appendChild(gsStyle); }
  }
  function gsShow() {
    gsCss(); const T = GST_T[GS], tip = gsTip();
    document.querySelectorAll('[data-gsy]').forEach(el => { el.className = 'gsy ' + T[0]; el.textContent = T[1]; el.setAttribute('data-jtip', tip); });
  }
  function gsPush() {
    if (!gsCan()) return; clearTimeout(gsT); GS = 'wait'; gsShow();
    gsT = setTimeout(async () => {
      if (gsBusy) { gsPush(); return; } gsBusy = true;
      try { const r = await window.JamAuth.gathSave({ c: gsEnc(caughtMap()), l: gsEnc(lsJ(LKEY, {})), s: gsEnc(lsJ(SKEY, {})), h: hEnc(lsJ(HKEY, {})) }); lsW(GSM, { u: gsMe, t: r.t }); GS = 'ok'; }
      catch (e) { GS = 'err'; setTimeout(gsPush, 15000); }
      gsBusy = false; gsShow();
    }, 1500);
  }
  function gsTouched() { lsW(GST, Date.now()); gsPush(); }
  async function gsPull() {
    if (!gsCan()) { GS = 'local'; gsShow(); return; }
    const u = window.JamAuth.user; gsMe = u ? (u.id || (u.nick + '@' + u.server)) : null;
    try {
      GS = 'wait'; gsShow();
      const r = await window.JamAuth.gathGet(), m = lsJ(GSM, {}), lt = lsJ(GST, 0), hasLocal = Object.keys(caughtMap()).length || Object.keys(lsJ(LKEY, {})).length || Object.keys(lsJ(SKEY, {})).length || Object.keys(lsJ(HKEY, {})).length;
      const take = () => {
        if (r.c !== undefined) { CA = gsDec(r.c, caughtMap()); try { localStorage.setItem(CKEY, JSON.stringify(CA)); } catch (e) {} } // 도감 권한 없으면 안 옴 → 이 브라우저 것 그대로
        if (r.l !== undefined) lsW(LKEY, gsDec(r.l, lsJ(LKEY, {}))); if (r.s !== undefined) lsW(SKEY, gsDec(r.s, lsJ(SKEY, {}))); if (r.h !== undefined) lsW(HKEY, hDec(r.h)); lsW(GSM, { u: gsMe, t: r.t }); lsW(GST, 0);
        try { dispatchEvent(new CustomEvent('jam:gath-sync')); dispatchEvent(new CustomEvent('jam:hunt-sync')); dispatchEvent(new CustomEvent('jam:gath-caught', { detail: {} })); } catch (e) {}
        GS = 'ok';
      };
      if (!r.t) { if (hasLocal) { gsPush(); return; } GS = 'ok'; }   // 계정에 아직 없음 → 이 브라우저 것을 올림
      else if (!m.u && hasLocal) { // 로그인 전에 체크한 것 + 계정 것
        const o = [Object.assign({}, caughtMap()), lsJ(LKEY, {}), lsJ(SKEY, {}), lsJ(HKEY, {})]; take();
        CA = Object.assign({}, o[0], caughtMap()); lsW(CKEY, CA); lsW(LKEY, Object.assign({}, o[1], lsJ(LKEY, {}))); lsW(SKEY, Object.assign({}, o[2], lsJ(SKEY, {}))); { const h = lsJ(HKEY, {}); for (const k in o[3]) h[k] = Math.max(+h[k] || 0, +o[3][k] || 0); lsW(HKEY, h); }
        try { dispatchEvent(new CustomEvent('jam:gath-sync')); dispatchEvent(new CustomEvent('jam:hunt-sync')); dispatchEvent(new CustomEvent('jam:gath-caught', { detail: {} })); } catch (e) {} gsPush(); return;
      }
      else if (m.u !== gsMe) take();                                  // 다른 계정이 쓰던 브라우저 → 계정 것으로
      else if (lt > (m.t || 0)) { gsPush(); return; }                 // 맞춘 뒤 이 브라우저에서 바꿈 → 올림
      else if (r.t > (m.t || 0)) take();                              // 다른 기기에서 바꿈 → 받아옴
      else GS = 'ok';
    } catch (e) { GS = 'err'; }
    gsShow();
  }
  addEventListener('jam:auth', () => gsPull());
  addEventListener('focus', () => { if (gsCan() && !gsBusy && GS !== 'wait') gsPull(); });
  setTimeout(() => { if (window.JamAuth && window.JamAuth.ready) gsPull(); }, 1500);
  addEventListener('storage', e => { if (e.key === CKEY) { CA = null; try { dispatchEvent(new CustomEvent('jam:gath-caught', { detail: {} })); } catch (x) {} } });
  const has = id => !!get(id);
  const eff = a => a && a.o ? Object.assign({}, S.set, a.o, { how: Object.assign({}, S.set.how, a.o.how || {}) }) : S.set;

  /* ---------- 날씨 · 물고기 창 ---------- */
  const WP = 1400000; // 날씨 한 칸 = 에오르제아 8시간 = 현실 23분 20초 (유닉스 시각 0 에 맞춰 나뉨)
  function wxVal(ms) {
    const unix = Math.floor(ms / 1000), bell = Math.floor(unix / 175), inc = (bell + 8 - (bell % 8)) % 24, days = Math.floor(unix / 4200);
    const base = (days * 100 + inc) >>> 0, s1 = ((base << 11) ^ base) >>> 0, s2 = ((s1 >>> 8) ^ s1) >>> 0;
    return s2 % 100;
  }
  function wxAt(tab, ms) { const v = wxVal(ms); for (const x of tab) if (v < x[1]) return x[0]; return tab[tab.length - 1][0]; }
  // 에오르제아 시간 창 [a시, b시) 가 [A, B) (현실 ms) 와 겹치는 구간들
  function timeSegs(t, A, B) {
    const a = t[0] * 60, b = t[1] * 60, eA = A / EM, eB = B / EM, out = [];
    for (let d = Math.floor(eA / 1440) - 1; d <= Math.floor(eB / 1440); d++) {
      const s = d * 1440 + a, e = d * 1440 + (b > a ? b : b + 1440), x = Math.max(s, eA), y = Math.min(e, eB);
      if (y > x) out.push([Math.round(x * EM), Math.round(y * EM)]);
    }
    return out.sort((p, q) => p[0] - q[0]);
  }
  // 물고기 f 가 낚이는 창 [시작, 끝] k개 (끝나지 않은 것부터). 날씨 조건이 드물면 현실 30일 앞까지만 찾음.
  const fwCache = new Map();
  function fishWins(f, now, k, days) {
    const D0 = days || f.d || 30, key = JSON.stringify([f.t, f.w, f.pw, f.wr, f.hold]), c = fwCache.get(key);
    if (c && c.from <= now) { const l = c.list.filter(w => w[1] > now); if (l.length >= k || (c.full && c.days >= D0 && now - c.from < 864e5)) return l.slice(0, k); }
    const r = calcWins(f, now, k, D0);
    fwCache.set(key, { from: now, list: r.list, full: r.full, days: D0 });
    if (fwCache.size > 400) fwCache.delete(fwCache.keys().next().value);
    return r.list.slice(0, k);
  }
  // 기억하지 않고 바로 계산 (날씨 탭이 한꺼번에 수백 개를 볼 때도 씀)
  function calcWins(f, now, k, days) {
    const out = [], H = now + days * 864e5, hasW = f.w && f.w.length, hasP = f.pw && f.pw.length, hold = (f.hold || 0) * MIN;
    const ok = P => (!hasW || f.w.includes(wxAt(f.wr, P))) && (!hasP || f.pw.includes(wxAt(f.wr, P - WP)));
    // 몇 칸 앞에서부터 훑어야 이미 시작된 창의 시작 시각이 늘 같게 나옴 (알람은 시작 시각으로 한 번만 울림)
    let cur = null, P = Math.floor(now / WP) * WP - 12 * WP;
    if (!f.t) for (let i = 0; i < 600 && ok(P); i++) P -= WP; // 12칸보다 오래 이어지는 날씨도 진짜 시작부터
    const push = w => { const s = w[0] + hold; if (w[1] > now && w[1] > s) out.push([s, w[1]]); };
    for (; P < H && out.length < Math.max(k, 4); P += WP) {
      if (!ok(P)) continue;
      for (const [a, b] of f.t ? timeSegs(f.t, P, P + WP) : [[P, P + WP]]) {
        if (cur && a - cur[1] < 1000) cur[1] = b; else { if (cur) push(cur); cur = [a, b]; }
      }
    }
    // 마지막 창은 다음 칸까지 이어질 수 있음 → 이어 붙여 봄
    if (cur && out.length < Math.max(k, 4)) {
      for (let Q = P; Q < P + (f.t ? 6 : 600) * WP; Q += WP) {
        if (!ok(Q)) break;
        const sg = f.t ? timeSegs(f.t, Q, Q + WP) : [[Q, Q + WP]];
        if (!sg.length || sg[0][0] - cur[1] >= 1000) break;
        cur[1] = sg[0][1];
      }
      push(cur);
    }
    return { list: out, full: P >= H };
  }

  /* ---------- 채집터 시각 ---------- */
  // 끝나지 않은 창 k개 [시작, 끝] (현실 ms)
  function wins(n, now, k) {
    if (n.r) return n.r.s + n.r.d > now ? [[n.r.s, n.r.s + n.r.d]] : []; // 🚢 한 번만 쓰는 현실 시각 창
    if (n.av) return n.av.filter(w => w[1] > now).slice(0, k); // ⚡ 미리 계산한 도착 시각
    if (n.f) return fishWins(n.f, now, k);
    const e = now / EM, day = Math.floor(e / 1440) * 1440, out = [];
    for (let d = -1; d <= 2; d++) for (const h of n.t) { const s = day + d * 1440 + h * 60; if ((s + n.up) * EM > now) out.push(s); }
    return out.sort((a, b) => a - b).slice(0, k).map(s => [Math.round(s * EM), Math.round((s + n.up) * EM)]);
  }
  const toMin = t => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : 0; };
  function dndOn(now) { const d = S.set.dnd; if (!d || !d.on) return false; const t = new Date(now), m = t.getHours() * 60 + t.getMinutes(), a = toMin(d.a), b = toMin(d.b); if (a === b) return false; return a < b ? m >= a && m < b : m >= a || m < b; }
  const capHit = (a, o) => o.rep === 'daily' && a.d === today() && (a.dn || 0) >= o.cap;
  // 다음에 울릴 것 { s, e, f(울릴 시각), snz }
  function next(a, now) {
    if (a.snz && a.snz.e > now) return { s: a.snz.s, e: a.snz.e, f: a.snz.t, snz: true };
    const w = wins(a.n, now, 4).find(x => x[0] > (a.last || 0));
    return w ? { s: w[0], e: w[1], f: w[0] - eff(a).lead * MIN } : null;
  }
  // 이미 떠 있는 창은 울린 것으로 (알람을 걸자마자 「지금 떠 있어요」가 울리지 않게)
  function markUp(a) { const now = Date.now(); wins(a.n, now, 4).forEach(([s]) => { if (s <= now) a.last = Math.max(a.last || 0, s); }); }

  /* ---------- 알람 목록 ---------- */
  function snap(n, Z, pick) {
    const it = n.items || [], m = (n._m && n._m[0]) || it.find(x => !x.hidden && x.id >= 20) || it[0] || {}, p = pick && it.find(x => x.id === +pick);
    const x = p || m, z = (Z || (D && D.zones) || {})[n.z] || {};
    return { t: n.t.slice(), up: n.up, nm: x.ko || x.en || '', ic: x.icon || 0, z: z.ko || '', x: n.x, y: n.y, k: n.kind };
  }
  // 물고기(n.gaSnap 이 있는 것)는 gath-fish.js 가 만든 스냅샷을 그대로 씀
  function add(n, Z, pick, quiet) {
    let a = get(n.id);
    if (a) { if (!a.on) { a.on = true; markUp(a); } }
    else { a = { id: n.id, on: true, o: n.gaOpt ? n.gaOpt() : null, last: 0, n: n.gaSnap ? n.gaSnap() : snap(n, Z, pick) }; markUp(a); S.list.push(a); }
    if (a.n.f && a.n.k !== 'wx') S.list.filter(x => x.n.k === 'wx' && x.n.nm === a.n.nm && sameF(x.n.f, a.n.f)).forEach(x => remove(x.id, true)); // 날씨 탭에서 건 같은 물고기 알람과 두 번 울리지 않게
    ctx();
    if (!quiet) changed();
    return a;
  }
  const sameF = (a, b) => { const g = f => JSON.stringify([f.t || null, f.w || [], f.pw || [], f.hold || 0, f.wr]); return g(a) === g(b); };
  // 물고기 자료가 바뀌었으면(조건을 고침) 걸어 둔 알람의 조건도 맞춤 · fn(id) → 새 스냅샷 (gath-fish.js)
  function refreshFish(fn) { let ch = false; S.list.forEach(a => { if (!a.n.f || a.n.k === 'wx') return; const n = fn(a.id); if (n && !sameF(n.f, a.n.f)) { a.n = n; a.last = 0; markUp(a); ch = true; } }); if (ch) changed(); }
  function addMany(ns, pick) { ns.forEach(n => add(n, null, pick, true)); changed(); }
  function remove(id, quiet) { const i = S.list.findIndex(a => a.id === +id); if (i >= 0) S.list.splice(i, 1); edOpen.delete(+id); dropToast(+id); if (!quiet) changed(); }
  // ⚡ 직감 알람: 새로 계산한 도착 시각 목록으로 갈아 끼움
  function setQ(id, q) { const a = get(id); if (!a || !a.n.av || !q.length || JSON.stringify(a.n.av) === JSON.stringify(q)) return; a.n.av = q; persist(); run(); }
  function toggle(n, Z) { if (has(n.id)) { remove(n.id); return false; } add(n, Z); return true; }
  function setOn(id, on) { const a = get(id); if (!a) return; a.on = !!on; if (on) { a.snz = null; a.ok = 0; markUp(a); } else a.ok = a.last || 0; changed(); }
  /* ---------- 작은 창 (alarm-mini.js) ---------- */
  // 지금 떠 있는 것 → 곧 뜰 것 순서 · a.ok = 「캤어요」를 누른 창의 시작 시각 (그 창은 더 안 보여 줌)
  function feed(now) {
    if (muted()) return []; const hx = hid('gath.wx'), out = [];
    for (const a of S.list) {
      const o = eff(a), once = !a.on && o.rep === 'once' && a.last > (a.ok || 0); if (!(a.on || once) || (hx && a.n.k === 'wx')) continue;
      if (a.snz && a.snz.e > now && a.snz.t > now) { out.push({ a, s: a.snz.s, e: a.snz.e, snz: a.snz.t }); continue; }
      const w = wins(a.n, now, 4).find(x => x[0] > (a.ok || 0)); if (!w || (once && w[0] !== a.last) || (w[0] > (a.last || 0) && capHit(a, o))) continue;
      const up = now >= w[0]; out.push({ a, s: w[0], e: w[1], up, soon: !up && now >= w[0] - Math.max(1, o.lead) * MIN, canSnz: up && now + SNZ < w[1] });
    }
    return out.sort((x, y) => (!!y.up - !!x.up) || (x.up ? x.e - y.e : (x.snz || x.s) - (y.snz || y.s)));
  }
  function act(id, k, s, e) {
    const a = get(id); if (!a) return; dropToast(a.id);
    if (k === 'snz') a.snz = { s, e, t: Date.now() + SNZ };
    else { a.last = Math.max(a.last || 0, s); a.ok = s; a.snz = null; if (a.n.f && a.n.k !== 'wx') caught(a.id - FID, true); }
    changed();
  }
  function see(id) { const a = get(id); if (!a) return; const n = a.n; if (n.k === 'sub') { if (window.JamHub) window.JamHub.go('sub'); return; } go(n.av ? { tab: 'intu', fish: a.id - IID } : n.k === 'sslog' ? { tab: 'sslog' } : n.k === 'dye' ? { tab: 'dye' } : n.r ? { tab: 'ocean' } : n.k === 'wx' ? { tab: 'wx', wx: n.q } : { id: a.id }); }
  let mnP = null; // 누르는 순간 바로 열리게 미리 받아 둠
  function mini() { return window.JamAlarmMini ? Promise.resolve(window.JamAlarmMini) : mnP || (mnP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './alarm-mini.js?v=' + VER; s.onload = () => ok(window.JamAlarmMini); s.onerror = () => { mnP = null; no(new Error('작은 창 코드를 못 받았어요')); }; document.head.appendChild(s); })); }
  const mnOn = () => !!(window.JamAlarmMini && window.JamAlarmMini.on());
  addEventListener('jam:alarm-mini', emit);

  /* ---------- 데이터 (장터 · 채집 도우미에서만) ---------- */
  let D = null, dP = null, IX = null;
  function setData(j) { if (j && j.nodes) { D = j; dP = dP || Promise.resolve(j); refreshSnaps(); } }
  function data() {
    if (D) return Promise.resolve(D);
    return dP || (dP = fetch('./data/gather/nodes.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(j => { D = j; refreshSnaps(); return j; }).catch(e => { dP = null; throw e; }));
  }
  // 아이템 id → 그 템이 나오는 시간제 채집터들 (크리스탈 · 샤드 · 클러스터는 빼고)
  function index() { return data().then(j => { if (IX) return IX; IX = new Map(); (j.nodes || []).forEach(n => (n.items || []).forEach(x => { if (x.id < 20) return; const l = IX.get(x.id) || IX.set(x.id, []).get(x.id); if (!l.includes(n)) l.push(n); })); return IX; }); }
  // 데이터가 새로 나오면 저장해 둔 시각도 맞춰 둠
  function refreshSnaps() { if (!D) return; let ch = false; S.list.forEach(a => { if (a.n.f || a.n.r || a.n.av) return; const n = (D.nodes || []).find(x => x.id === a.id); if (n && (n.t.join() !== a.n.t.join() || n.up !== a.n.up)) { a.n.t = n.t.slice(); a.n.up = n.up; ch = true; } }); if (ch) persist(); }

  /* ---------- 소리 (WebAudio로 만든 짧은 소리 · 파일 없음) ---------- */
  let ac = null;
  function ctx() {
    try { if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); } if (ac.state === 'suspended') ac.resume().catch(() => {}); } catch (e) { return null; }
    return ac;
  }
  // 브라우저는 사용자가 한 번 누른 뒤에야 소리를 냄 → 첫 클릭 때 미리 깨워 둠
  const wake = () => { if (S.list.length) ctx(); };
  addEventListener('pointerdown', wake, { capture: true, passive: true }); addEventListener('keydown', wake, { capture: true, passive: true });
  function play(k, vol) {
    const c = ctx(); if (!c) return;
    try {
      const t0 = c.currentTime + 0.03, g = c.createGain(); g.gain.value = Math.max(0, Math.min(1, +vol || 0)) * 0.5; g.connect(c.destination);
      const tone = (f, at, d, type, pk) => { const o = c.createOscillator(), e = c.createGain(); o.type = type || 'sine'; o.frequency.value = f; e.gain.setValueAtTime(0.0001, at); e.gain.exponentialRampToValueAtTime(pk || 1, at + 0.012); e.gain.exponentialRampToValueAtTime(0.0001, at + d); o.connect(e); e.connect(g); o.start(at); o.stop(at + d + 0.05); };
      if (k === 'bell') [1, 2, 2.76, 5.4].forEach((m, i) => tone(660 * m, t0, 1.6 / (1 + i * 0.6), 'sine', [1, 0.5, 0.35, 0.15][i]));
      else if (k === 'beep') [0, 0.16, 0.32].forEach(d => tone(1320, t0 + d, 0.1, 'triangle', 0.8));
      else if (k === 'drop') [784, 988, 1319].forEach((f, i) => tone(f, t0 + i * 0.09, 0.32, 'sine', 0.9));
      else { tone(988, t0, 0.5); tone(784, t0 + 0.32, 0.75); }
    } catch (e) {}
  }

  /* ---------- 말풍선 · 안내 글 (어느 화면에서든 · body 에 붙음) ---------- */
  const css = `
.jga-stk{position:fixed;top:70px;right:16px;z-index:2147483000;display:flex;flex-direction:column;gap:10px;width:min(360px,calc(100vw - 32px));pointer-events:none;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.jga-t{pointer-events:auto;position:relative;box-sizing:border-box;padding:14px 14px 12px;border-radius:22px;background:linear-gradient(180deg,rgba(255,255,255,.93),rgba(234,243,255,.8));border:1.5px solid rgba(255,255,255,.95);box-shadow:0 12px 26px -8px rgba(3,20,48,.38),inset 0 1px 0 #fff;-webkit-backdrop-filter:blur(16px) saturate(1.5);backdrop-filter:blur(16px) saturate(1.5);color:#10244a;animation:jgaIn .4s cubic-bezier(.2,1.3,.4,1) both}
.jga-t.out{animation:jgaOut .22s ease both}
@keyframes jgaIn{from{opacity:0;transform:translateY(-12px) scale(.95)}}@keyframes jgaOut{to{opacity:0;transform:translateX(24px)}}
.jga-t *{box-sizing:border-box}
.jga-h{display:flex;gap:12px;align-items:center;padding-right:30px}
.jga-ic{flex:none;width:44px;height:44px;border-radius:10px;background:#2a2740;box-shadow:0 2px 6px rgba(20,20,60,.25);object-fit:cover}
.jga-h div{min-width:0}
.jga-n{display:flex;align-items:center;gap:6px;min-width:0}
.jga-n b{font-size:15.5px;font-weight:800;letter-spacing:-.02em;line-height:21px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.jga-k{flex:none;display:inline-flex;align-items:center;justify-content:center;height:20px;padding:1px 8px 0;line-height:1;border-radius:999px;font-size:11.5px;font-weight:700;background:#efeaff;color:#5b3fd0}
.jga-k.legendary{background:#fff1d6;color:#a35f00}.jga-k.ephemeral{background:#e2f1fc;color:#1f6fb8}.jga-k.big{background:#fde7ec;color:#c4123b}.jga-k.king{background:linear-gradient(135deg,#4a2585,#8a2f8f);color:#ffe08a}
.jga-h small{display:block;margin-top:2px;font-size:12px;line-height:17px;font-weight:600;color:#4b5a78;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jga-s{display:flex;align-items:center;gap:7px;margin:10px 2px 0;font-size:13.5px;font-weight:800;line-height:18px;color:#a35f00;font-variant-numeric:tabular-nums}
.jga-s::before{content:"";flex:none;width:8px;height:8px;border-radius:50%;box-shadow:inset 0 0 0 1.8px currentColor}
.jga-s.on{color:#138a5a}.jga-s.on::before{background:currentColor}
.jga-b{display:flex;gap:6px;margin-top:10px}
.jga-b button{all:unset;box-sizing:border-box;flex:1 1 0;min-width:0;display:inline-flex;align-items:center;justify-content:center;height:32px;padding:0.5px 8px 0;line-height:1;border-radius:999px;background:rgba(255,255,255,.85);border:1px solid #dfe5f3;font-size:12.5px;font-weight:700;color:#10244a;cursor:pointer;white-space:nowrap;transition:background .15s,transform .15s}
.jga-b button:hover{background:#fff;transform:translateY(-1px)}.jga-b button[hidden]{display:none}
.jga-b .pri{background:#221d3d;border-color:#221d3d;color:#fff}.jga-b .pri:hover{background:#352e5c}
.jga-b button:focus-visible,.jga-x:focus-visible,.jga-nt button:focus-visible{outline:2px solid #6d4fe0;outline-offset:2px}
.jga-x{all:unset;box-sizing:border-box;position:absolute;top:10px;right:10px;width:28px;height:28px;display:grid;place-items:center;border-radius:50%;cursor:pointer;color:#4b5a78}
.jga-x:hover{background:rgba(255,255,255,.8);color:#10244a}.jga-x svg{display:block}
.jga-nt{position:fixed;left:50%;bottom:26px;z-index:2147483000;display:flex;align-items:center;gap:12px;box-sizing:border-box;max-width:calc(100vw - 32px);height:44px;padding:0 18px;border-radius:999px;background:linear-gradient(180deg,rgba(255,255,255,.95),rgba(234,243,255,.86));border:1.5px solid rgba(255,255,255,.95);box-shadow:0 10px 26px rgba(30,60,140,.22);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);font:650 13px/1 "Pretendard Variable",Pretendard,system-ui,sans-serif;color:#10244a;white-space:nowrap;opacity:0;transform:translate(-50%,16px);pointer-events:none;transition:opacity .3s,transform .3s}
.jga-nt.lk{padding-right:6px}.jga-nt span{overflow:hidden;text-overflow:ellipsis;padding-top:1px}
.jga-nt.on{opacity:1;transform:translate(-50%,0);pointer-events:auto}
.jga-nt button{all:unset;box-sizing:border-box;flex:none;display:inline-flex;align-items:center;justify-content:center;height:32px;padding:0.5px 14px 0;line-height:1;border-radius:999px;background:#221d3d;color:#fff;font-size:12.5px;font-weight:700;cursor:pointer}
@media(max-width:560px){.jga-stk{top:64px;right:16px}.jga-nt{height:auto;min-height:44px;padding:8px 16px;white-space:normal;line-height:1.35;width:max-content}.jga-nt.lk{padding:6px 6px 6px 16px}}
@media(prefers-reduced-motion:reduce){.jga-t,.jga-t.out{animation:none}.jga-nt,.jga-b button{transition:none}}
@media(prefers-color-scheme:dark){.jga-t,.jga-nt{background:linear-gradient(180deg,rgba(42,39,56,.94),rgba(31,29,40,.9));border-color:#3a3650;color:#eceaf3}.jga-h small,.jga-x{color:#a09cb0}.jga-b button{background:#15141b;border-color:#34313f;color:#eceaf3}.jga-b .pri,.jga-nt button{background:#eceaf3;color:#16151a;border-color:#eceaf3}.jga-s{color:#f5c97a}.jga-s.on{color:#6fdca6}.jga-k{background:#2e2950;color:#cfc6ff}}
`;
  let stEl = null;
  function addCss() { if (stEl) return; stEl = document.createElement('style'); stEl.textContent = css + tabCss; document.head.appendChild(stEl); }
  const XSV = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  let stk = null; const toasts = [];
  const stTxt = (s, e, now, fish) => fish === 'intu' ? (now < s ? `${dur(s - now)} 뒤 도착할 시간 · ${hm(s)}` : `지금 낚시터로 가세요 · 창은 ${hm(e)}까지`) : fish === 'sub' ? (now < s ? `${dur(s - now)} 뒤 귀환 · ${hm(s)}` : '귀환했어요 · 새 항해를 보내 주세요') : fish === 'dye' ? (now < s ? `${dur(s - now)} 뒤 바뀌어요 · ${hm(s)}` : '색이 바뀌었어요 · 축사를 확인해 보세요') : fish === 'wx' ? (now < s ? `${dur(s - now)} 뒤 시작해요 · ${hm(s)}` : `지금이에요 · ${dur(e - now)} 남음`) : fish === 'ocean' ? (now < s ? `${dur(s - now)} 뒤 승선 시작 · ${hm(s)}` : `지금 탈 수 있어요 · ${dur(e - now)} 남음`) : fish ? (now < s ? `${dur(s - now)} 뒤 낚을 수 있어요 · ${hm(s)}` : `지금 낚을 수 있어요 · ${dur(e - now)} 남음`) : now < s ? `${dur(s - now)} 뒤 떠요 · ${hm(s)}` : `지금 떠 있어요 · ${dur(e - now)} 남음`;
  function showToast(a, s, e, now, test) {
    addCss();
    if (!stk || !stk.isConnected) { stk = document.createElement('div'); stk.className = 'jga-stk'; stk.setAttribute('aria-live', 'assertive'); document.body.appendChild(stk); }
    const old = toasts.find(t => t.id === a.id && t.s === s); if (old) closeToast(old, true);
    const n = a.n, el = document.createElement('div'); el.className = 'jga-t'; el.setAttribute('role', 'alert');
    el.innerHTML = `<button type="button" class="jga-x" data-t="x" aria-label="알림 닫기">${XSV}</button>
      <div class="jga-h"><img class="jga-ic" src="${ICO(n.ic)}" alt="" onerror="this.style.visibility='hidden'"><div><div class="jga-n"><b>${esc(n.nm)}</b>${KIND[n.k] ? `<span class="jga-k ${n.k}">${KIND[n.k]}</span>` : ''}</div><small>${esc(n.z)}${n.r || n.x == null ? '' : ` · X ${fmtC(n.x)} Y ${fmtC(n.y)}`}${n.cd ? ' · ' + esc(n.cd) : ''}${test ? ' · 테스트' : ''}</small></div></div>
      <div class="jga-s" data-s></div>
      <div class="jga-b"><button type="button" data-t="snz">5분 미루기</button><button type="button" data-t="done">${n.r || n.av || n.k === 'wx' ? '확인' : n.f ? '잡았어요' : '캤어요'}</button>${hid(n.k === 'dye' ? 'etc.dye' : n.k === 'sub' ? 'sub' : n.av ? 'gath.intu' : n.k === 'wx' ? 'gath.wx' : n.r ? 'gath.ocean' : n.f ? 'gath.fish' : 'gath.timed') ? '' : `<button type="button" class="pri" data-t="map">${n.k === 'dye' ? '염색 보기' : n.k === 'sub' ? '잠수함 보기' : n.av ? '직감 낚시 보기' : n.k === 'wx' ? '날씨 보기' : n.r ? '배 보기' : '지도 보기'}</button>`}</div>`;
    const t = { id: a.id, s, e, el, test: !!test, fish: n.av ? 'intu' : n.k === 'sslog' ? 'sslog' : n.k === 'sub' ? 'sub' : n.k === 'dye' ? 'dye' : n.k === 'wx' ? 'wx' : n.r ? 'ocean' : !!n.f };
    el.addEventListener('click', ev => { const b = ev.target.closest('[data-t]'); if (b) toastAct(t, b.dataset.t); });
    stk.prepend(el); toasts.unshift(t);
    while (toasts.length > 4) closeToast(toasts[toasts.length - 1], true);
    updToast(t, now);
  }
  function updToast(t, now) {
    const s = t.el.querySelector('[data-s]'); s.className = 'jga-s' + (now >= t.s ? ' on' : ''); const tx = stTxt(t.s, t.e, now, t.fish); if (s.textContent !== tx) s.textContent = tx;
    const z = t.el.querySelector('[data-t=snz]'); if (z) z.hidden = now + SNZ >= t.e; // 5분 뒤에 이미 지는 것은 못 미룸
  }
  // keep: 창이 끝나서 저절로 닫힐 때는 제목 깜빡임을 그대로 둠 (같은 채집터의 다음 알람이 막 시작했을 수 있음)
  function closeToast(t, now, keep) {
    const i = toasts.indexOf(t); if (i >= 0) toasts.splice(i, 1);
    if (now || RM) t.el.remove(); else { t.el.classList.add('out'); setTimeout(() => t.el.remove(), 230); }
    if (!keep) blinkOff(t.id);
  }
  const dropToast = id => toasts.filter(t => t.id === id).forEach(t => closeToast(t));
  function toastAct(t, k) {
    const a = get(t.id);
    if (k === 'snz') { if (a && !t.test) { a.snz = { s: t.s, e: t.e, t: Date.now() + SNZ }; changed(); } closeToast(t); notice(`5분 뒤 ${hm(Date.now() + SNZ)}에 다시 알려 드려요`); return; }
    if (k === 'done' && t.fish === true) { if (a && !t.test) { a.last = Math.max(a.last || 0, t.s); a.ok = t.s; a.snz = null; caught(t.id - FID, true); changed(); } closeToast(t); notice(t.test ? '테스트 알람이라 도감은 그대로예요' : '도감에 잡았다고 표시했어요'); return; }
    if (k === 'done') { if (a && !t.test) { a.last = Math.max(a.last || 0, t.s); a.ok = t.s; a.snz = null; changed(); } closeToast(t); notice(t.fish === 'ocean' || t.fish === 'sslog' || t.fish === 'sub' || t.fish === 'dye' ? '이 알람은 껐어요' : t.fish === 'intu' ? '이번 알람은 껐어요 · 다음 창에 또 알려요' : '이번 알람은 껐어요 · 다음에 뜰 때 또 알려요'); return; }
    if (k === 'map') { closeToast(t); if (t.fish === 'sub') { if (window.JamHub) window.JamHub.go('sub'); return; } go(t.fish === 'intu' ? { tab: 'intu', fish: t.id - IID } : t.fish === 'sslog' ? { tab: 'sslog' } : t.fish === 'ocean' ? { tab: 'ocean' } : t.fish === 'dye' ? { tab: 'dye' } : t.fish === 'wx' ? { tab: 'wx', wx: a && a.n.q } : { id: t.id }); return; }
    closeToast(t);
  }
  let ntEl = null, ntT = 0;
  const ntHide = ms => { clearTimeout(ntT); ntT = setTimeout(() => ntEl && ntEl.classList.remove('on'), ms); };
  function notice(txt, link) {
    addCss();
    if (!ntEl || !ntEl.isConnected) { ntEl = document.createElement('div'); ntEl.className = 'jga-nt'; ntEl.setAttribute('role', 'status'); ntEl.setAttribute('aria-live', 'polite'); document.body.appendChild(ntEl); }
    ntEl.innerHTML = `<span>${esc(txt)}</span>`; ntEl.classList.toggle('lk', !!link);
    if (link) { const b = document.createElement('button'); b.type = 'button'; b.textContent = link.t; b.onclick = () => { ntEl.classList.remove('on'); go(link.go); }; ntEl.appendChild(b); }
    ntEl.classList.add('on'); ntHide(link ? 6000 : 2200);
    if (!ntEl._h) { ntEl._h = 1; ntEl.addEventListener('pointerenter', () => clearTimeout(ntT)); ntEl.addEventListener('pointerleave', () => ntHide(2000)); }
  }

  /* ---------- 탭 제목 깜빡이기 ---------- */
  let blink = null; // { ids:Set, msg, orig, until, ph }
  function blinkOn(a, s, e, now) {
    const away = document.hidden || !document.hasFocus();
    if (!blink) blink = { ids: new Set(), orig: document.title, ph: 0 };
    blink.ids.add(a.id); blink.msg = `🔔 ${a.n.nm} · ${now < s ? dur(s - now) + ' 뒤' : a.n.av ? '지금 가세요' : a.n.k === 'dye' ? '색이 바뀌었어요' : a.n.r ? '지금 탈 수 있어요' : a.n.k === 'wx' ? '지금이에요' : a.n.f ? '지금 낚을 수 있어요' : '지금 떠 있어요'}`; blink.until = away ? 0 : now + 6000;
  }
  function blinkOff(id) { if (!blink) return; if (id != null) blink.ids.delete(id); if (id == null || !blink.ids.size) { document.title = blink.orig; blink = null; } }
  function updBlink(now) {
    if (!blink) return;
    const away = document.hidden || !document.hasFocus();
    if (!away && now > blink.until) { blinkOff(); return; }
    blink.ph ^= 1; document.title = blink.ph ? blink.msg : blink.orig;
  }
  addEventListener('focus', () => { if (blink && !blink.until) blinkOff(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && blink && !blink.until && document.hasFocus()) blinkOff(); });

  /* ---------- 브라우저 알림 ---------- */
  const NOTI = () => 'Notification' in window;
  function noti(a, s, e, now) {
    if (!NOTI() || Notification.permission !== 'granted') return;
    try {
      const n = new Notification(`🔔 ${a.n.nm}`, { body: `${stTxt(s, e, now, a.n.av ? 'intu' : a.n.k === 'dye' ? 'dye' : a.n.r ? 'ocean' : a.n.k === 'wx' ? 'wx' : !!a.n.f)}\n${a.n.z}${a.n.r || a.n.x == null ? ' · ' + (a.n.cd || '') : ` · X ${fmtC(a.n.x)} Y ${fmtC(a.n.y)}`}`, icon: ICO(a.n.ic), tag: 'jga-' + a.id });
      n.onclick = () => { try { window.focus(); } catch (x) {} go(a.n.av ? { tab: 'intu', fish: a.id - IID } : a.n.k === 'sslog' ? { tab: 'sslog' } : a.n.k === 'dye' ? { tab: 'dye' } : a.n.r ? { tab: 'ocean' } : a.n.k === 'wx' ? { tab: 'wx', wx: a.n.q } : { id: a.id }); n.close(); };
    } catch (x) {} // 안드로이드 크롬 등은 이 방식이 막혀 있음 → 조용히 넘어감
  }
  function askNoti(done) {
    if (!NOTI()) { notice('이 브라우저는 알림을 지원하지 않아요'); return done(false); }
    if (Notification.permission === 'granted') return done(true);
    if (Notification.permission === 'denied') { notice('브라우저에서 알림이 막혀 있어요 · 사이트 설정에서 허용해 주세요'); return done(false); }
    let fin = false; const cb = r => { if (fin) return; fin = true; if (r !== 'granted') notice('알림을 허용하지 않아서 켜지 않았어요'); done(r === 'granted'); };
    try { const p = Notification.requestPermission(cb); if (p && p.then) p.then(cb, () => cb('denied')); } catch (x) { cb('denied'); }
  }

  /* ---------- 울리기 ---------- */
  function fire(a, s, e, now, o, test) {
    if (o.how.toast) showToast(a, s, e, now, test);
    if (o.how.noti) noti(a, s, e, now);
    if (o.how.blink) blinkOn(a, s, e, now);
  }
  // 다른 탭이 방금 같은 창을 울렸으면 건너뜀
  function firedElsewhere(id, s) { try { const j = JSON.parse(localStorage.getItem(KEY)), b = j && j.list && j.list.find(x => x.id === id); return !!(b && b.last >= s); } catch (e) { return false; } }
  let iv = 0;
  // 계정 모드에서 「내 알람」 권한이 숨김이면 울리지 않음 (시간은 지나간 것으로 넘김) · auth.js 가 없거나 확인 전이면 그대로 울림
  const hid = k => { try { const A = window.JamAuth; return !!(A && A.active && A.ready && A.can && A.can(k) === 'h'); } catch (e) { return false; } };
  const muted = () => { try { const A = window.JamAuth; return !!(A && A.active && A.ready && A.can && A.can('gath.alarm') === 'h'); } catch (e) { return false; } };
  function tick() {
    const now = Date.now(), mu0 = muted(), hx = hid('gath.wx'); let dirty = false, snd = null;
    for (const a of S.list) {
      if (!a.on) continue;
      const o = eff(a), mu = mu0 || (hx && a.n.k === 'wx');
      if (a.snz) {
        if (a.snz.e <= now) { a.snz = null; dirty = true; }
        else if (now >= a.snz.t) { const z = a.snz; a.snz = null; dirty = true; if (!dndOn(now) && !mu) { fire(a, z.s, z.e, now, o); if (o.how.snd && !snd) snd = o.snd; } continue; }
      }
      const w = wins(a.n, now, 4).find(x => x[0] > (a.last || 0));
      if (!w || now < w[0] - o.lead * MIN) continue;
      a.last = w[0]; dirty = true;
      if (mu || firedElsewhere(a.id, w[0]) || dndOn(now) || capHit(a, o)) continue;
      const td = today(); if (a.d !== td) { a.d = td; a.dn = 0; } a.dn = (a.dn || 0) + 1;
      if (o.rep === 'once') a.on = false;
      fire(a, w[0], w[1], now, o); if (o.how.snd && !snd) snd = o.snd;
    }
    if (snd) play(snd, S.set.vol);
    // 🚢 승선 창이 끝난 출항 알람은 목록에서 뺌 (한 번만 쓰는 알람)
    const gone = S.list.filter(a => a.n.r && a.n.r.s + a.n.r.d <= now);
    if (gone.length) { gone.forEach(a => { const i = S.list.indexOf(a); S.list.splice(i, 1); edOpen.delete(a.id); }); dirty = true; }
    if (dirty) { persist(); emit(); }
    for (const t of toasts.slice()) { if (now >= t.e) closeToast(t, false, true); else updToast(t, now); }
    updBlink(now); updCd(now);
    if (!S.list.some(a => a.on) && !toasts.length && !blink) { clearInterval(iv); iv = 0; }
  }
  function run() { if (!iv && (S.list.some(a => a.on) || toasts.length || blink)) { iv = setInterval(tick, 1000); setTimeout(tick, 0); } }

  function test() {
    const now = Date.now(), o = S.set, a0 = S.list[0];
    const n = a0 ? a0.n : D && D.nodes && D.nodes[0] ? snap(D.nodes[0]) : { t: [0], up: 120, nm: '테스트 알람', ic: 21471, z: '채집 도우미', x: 0, y: 0, k: 'unspoiled' };
    const a = { id: a0 ? a0.id : -1, n }, s = now + o.lead * MIN;
    fire(a, s, s + (n.r ? n.r.d : n.f || n.av ? WP : n.up * EM), now, o, true);
    if (o.how.snd) play(o.snd, o.vol);
    if (!o.how.snd && !o.how.toast && !o.how.noti && !o.how.blink) notice('알리는 방법을 하나 이상 켜 주세요');
    else if (o.how.noti && (!NOTI() || Notification.permission !== 'granted')) notice('브라우저 알림은 허용해야 보여요');
    run();
  }

  /* ---------- 다른 화면에서 채집 도우미로 ---------- */
  let pend = null;
  function go(o) {
    const H0 = window.JamHub; if (o && o.tab === 'sslog') { if (H0 && H0.go) H0.go('book'); return; } // 탐험수첩 알람 → 수첩 페이지
    if (o && o.wx) window.JamWxQ = o.wx; // 날씨 탭이 열리면 이 조건으로 (gath-wx.js 가 꺼내 감)
    if (H0 && H0.open && o && (o.tab === 'wx' || o.tab === 'dye')) { H0.open('etc', { tab: o.tab }); if (o.wx) try { dispatchEvent(new CustomEvent('jam:wxq')); } catch (e) {} return; } // 날씨 · 초코보 염색은 「기타」 화면
    pend = o || {};
    const G = window.JamGath, H = window.JamHub;
    if (H && H.go) H.go('gath');
    if (G && G.show && G.mounted && G.mounted()) { const p = pend; pend = null; G.show(p); }
  }
  const take = () => { const p = pend; pend = null; return p; };

  /* ---------- 설정 화면 조각 (채집 도우미 「내 알람」 탭 · 상세 창) ---------- */
  const tabCss = `
:is(.jgt,.jbp) .gan{display:flex;align-items:center;gap:8px;margin:0 0 4px;padding:11.75px 16px 10.25px;font-size:13px;line-height:20px;font-weight:600;color:var(--sub)}
:is(.jgt,.jbp) .gan b{color:var(--ink);font-weight:700}:is(.jgt,.jbp) .gan span{word-break:keep-all}:is(.jgt,.jbp) .gan svg{flex:none}
:is(.jgt,.jbp) .gacol{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(300px,1fr);gap:0 20px;align-items:start}
:is(.jgt,.jbp) .gai{padding:10px 2px;border-bottom:1px solid var(--line)}:is(.jgt,.jbp) .gai:last-child{border-bottom:0}
:is(.jgt,.jbp) .gai-r{display:grid;grid-template-columns:minmax(0,1fr) 112px auto;gap:12px;align-items:center}
:is(.jgt,.jbp) .gai-m{all:unset;display:flex;align-items:center;gap:12px;min-width:0;cursor:pointer;border-radius:12px;padding:2px}
:is(.jgt,.jbp) .gai-m:hover b{text-decoration:underline;text-underline-offset:3px}:is(.jgt,.jbp) .gai-m:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
:is(.jgt,.jbp) .gai.off .gai-m,:is(.jgt,.jbp) .gai.off .gai-n{opacity:.5}
:is(.jgt,.jbp) .gai-n{min-width:0}
:is(.jgt,.jbp) .gai-n b{display:block;font-size:15px;font-weight:750;line-height:20px;font-variant-numeric:tabular-nums}
:is(.jgt,.jbp) .gai-n small{display:block;font-size:12px;line-height:16px;color:var(--sub);font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
:is(.jgt,.jbp) .gai-a{display:flex;align-items:center;gap:6px}
:is(.jgt,.jbp) .gib{all:unset;display:inline-flex;align-items:center;justify-content:center;height:30px;padding:0.5px 12px 0;line-height:1;border-radius:999px;border:1px solid var(--line);background:#fff;font-size:12.5px;font-weight:700;color:var(--ink);cursor:pointer;white-space:nowrap}
:is(.jgt,.jbp) .gib:hover{box-shadow:0 4px 12px rgba(60,40,140,.14)}:is(.jgt,.jbp) .gib[aria-expanded=true]{background:#efeaff;border-color:#cfc3ff;color:#4b3bd6}
:is(.jgt,.jbp) .gib.del{width:30px;padding:0;color:#c4123b}:is(.jgt,.jbp) .gib svg{display:block}
:is(.jgt,.jbp) .gib:focus-visible,:is(.jgt,.jbp) .gsw:focus-visible,:is(.jgt,.jbp) .gtest:focus-visible,:is(.jgt,.jbp) .gst button:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
:is(.jgt,.jbp) .gai-e{margin:10px 0 4px;padding:14px;border-radius:16px;background:#f7f5fc}
:is(.jgt,.jbp) .gas{padding:16px}
:is(.jgt,.jbp) .gsw{all:unset;position:relative;flex:none;width:42px;height:24px;border-radius:999px;background:#d6d2e3;cursor:pointer;transition:background .2s;box-shadow:inset 0 1px 2px rgba(42,42,106,.18)}
:is(.jgt,.jbp) .gsw i{position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(42,42,106,.35);transition:transform .22s cubic-bezier(.3,.9,.3,1)}
:is(.jgt,.jbp) .gsw.on{background:var(--pri)}:is(.jgt,.jbp) .gsw.on i{transform:translateX(18px)}
:is(.jgt,.jbp) .gao{display:grid;gap:16px}
:is(.jgt,.jbp) .gaf>b{display:block;margin:0 0 8px 2px;font-size:12.5px;line-height:18px;font-weight:750;color:var(--sub)}
:is(.jgt,.jbp) .gaf .chs{width:max-content;max-width:100%}
:is(.jgt,.jbp) .gah{display:grid;gap:6px}
:is(.jgt,.jbp) .gar{display:flex;align-items:center;gap:12px;padding:9px 12px;border-radius:14px;background:#f3f1f9}
:is(.jgt,.jbp) .gai-e .gar{background:#fff}
:is(.jgt,.jbp) .gar>span{flex:1;min-width:0}:is(.jgt,.jbp) .gar b{display:block;font-size:13px;font-weight:700;line-height:18px}:is(.jgt,.jbp) .gar small{display:block;font-size:11.5px;line-height:16px;color:var(--sub);font-weight:500}
:is(.jgt,.jbp) .gar small.bad{color:#c4123b;font-weight:650}
:is(.jgt,.jbp) .gsub{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:2px 0 2px 12px}
:is(.jgt,.jbp) .gvol{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:650;color:var(--sub)}
:is(.jgt,.jbp) .gvol input{width:120px;accent-color:var(--pri);margin:0}
:is(.jgt,.jbp) .gpl{all:unset;display:inline-flex;align-items:center;justify-content:center;gap:5px;height:28px;padding:0.5px 12px 0;line-height:1;border-radius:999px;background:#efeaff;color:#4b3bd6;font-size:12.5px;font-weight:700;cursor:pointer}
:is(.jgt,.jbp) .gpl:focus-visible{outline:2px solid var(--pri);outline-offset:2px}:is(.jgt,.jbp) .gpl svg{display:block}
:is(.jgt,.jbp) .grp{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
:is(.jgt,.jbp) .gst{display:inline-flex;align-items:center;gap:2px;height:34px;padding:3px;border-radius:999px;background:#ece9f4}
:is(.jgt,.jbp) .gst button{all:unset;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#fff;cursor:pointer;color:var(--ink);box-shadow:0 2px 6px -3px #2a2a6a55}
:is(.jgt,.jbp) .gst button svg{display:block}:is(.jgt,.jbp) .gst button:disabled{opacity:.4;cursor:default}
:is(.jgt,.jbp) .gst span{min-width:40px;text-align:center;font-size:12.5px;font-weight:700;font-variant-numeric:tabular-nums}
:is(.jgt,.jbp) .gtm{display:flex;align-items:center;gap:8px;margin:8px 0 0 12px;font-size:12.5px;font-weight:650;color:var(--sub)}
:is(.jgt,.jbp) .gtm input{font:inherit;font-weight:650;color:var(--ink);height:32px;padding:0 10px;border-radius:10px;border:1px solid var(--line);background:#fff}
:is(.jgt,.jbp) .gtm input:disabled{opacity:.5}
:is(.jgt,.jbp) .gam{margin:0;font-size:12.5px;line-height:19px;color:var(--sub);font-weight:600}
:is(.jgt,.jbp) .gtest{all:unset;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:8px;height:40px;margin-top:16px;padding:0 18px;line-height:40px;border-radius:999px;background:var(--ink);color:#fff;font-size:13.5px;font-weight:700;cursor:pointer;width:100%;box-shadow:0 8px 18px -10px var(--ink)}
:is(.jgt,.jbp) .gmini{all:unset;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:40px;margin:8px 0 14px;padding:0 18px;line-height:40px;border-radius:12px;background:#e6e0fb;color:#46359f;font-size:13.5px;font-weight:700;cursor:pointer;white-space:nowrap}:is(.jgt,.jbp) .gmini:hover{background:#dcd4f8}:is(.jgt,.jbp) .gmini:focus-visible{outline:2px solid var(--pri);outline-offset:2px}:is(.jgt,.jbp) .gmini svg{flex:none}
:is(.jgt,.jbp) .gtest:hover{transform:translateY(-1px)}
:is(.jgt,.jbp) .gdn{display:flex;align-items:center;gap:8px;margin-top:12px;font-size:12.5px;line-height:18px;color:var(--sub);font-weight:600}:is(.jgt,.jbp) .gdx{display:flex;align-items:baseline;gap:8px}:is(.jgt,.jbp) .gdx b{color:var(--ink);font-size:14px;font-weight:750;font-variant-numeric:tabular-nums}:is(.jgt,.jbp) .gdx small{font-size:12.5px;font-variant-numeric:tabular-nums}
@media(max-width:900px){:is(.jgt,.jbp) .gacol{grid-template-columns:minmax(0,1fr)}}
@media(max-width:560px){:is(.jgt,.jbp) .gai .t2{white-space:normal}:is(.jgt,.jbp) .gai-r{grid-template-columns:minmax(0,1fr) auto;row-gap:8px}:is(.jgt,.jbp) .gai-n{grid-column:1;grid-row:2;display:flex;align-items:baseline;gap:8px}:is(.jgt,.jbp) .gai-a{grid-column:2;grid-row:2}:is(.jgt,.jbp) .gai-e{padding:12px 10px}:is(.jgt,.jbp) .gsub,:is(.jgt,.jbp) .gtm{margin-left:4px}:is(.jgt,.jbp) .gvol input{width:100px}}
@media(prefers-reduced-motion:reduce){:is(.jgt,.jbp) .gsw,:is(.jgt,.jbp) .gsw i{transition:none}}
@media(prefers-color-scheme:dark){:is(.jgt,.jbp) .gmini{background:#352f55;color:#dcd5ff}:is(.jgt,.jbp) .gmini:hover{background:#403968}:is(.jgt,.jbp) .gib,:is(.jgt,.jbp) .gtm input{background:#15141b;border-color:#34313f;color:var(--ink)}:is(.jgt,.jbp) .gsw{background:#3a3650}:is(.jgt,.jbp) .gar,:is(.jgt,.jbp) .gai-e{background:#262330}:is(.jgt,.jbp) .gai-e .gar{background:#1f1d28}:is(.jgt,.jbp) .gst{background:#2a2734}:is(.jgt,.jbp) .gst button{background:#3a3650;color:#fff}:is(.jgt,.jbp) .gpl{background:#2e2950;color:#cfc6ff}:is(.jgt,.jbp) .gtest{color:#16151a}}
`;
  const BELL = (w, cls) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}"${cls ? ` class="${cls}"` : ''} aria-hidden="true"><path fill="currentColor" d="M12 2.5a1.6 1.6 0 0 1 1.6 1.6v.6a6.2 6.2 0 0 1 4.6 6v3.9l1.7 2.3c.5.7 0 1.6-.8 1.6H4.9c-.8 0-1.3-.9-.8-1.6l1.7-2.3v-3.9a6.2 6.2 0 0 1 4.6-6v-.6A1.6 1.6 0 0 1 12 2.5zM9.6 19.6h4.8a2.4 2.4 0 0 1-4.8 0z"/></svg>`;
  const MINI = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M20.500 10V6.500a2 2 0 0 0-2-2h-13a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="12.500" y="12.500" width="9" height="7.500" rx="1.600" fill="currentColor"/></svg>';
  const TRASH = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const PLAY = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M7 4.5v15l12.5-7.5z"/></svg>';
  const PM = s => `<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 12h12${s > 0 ? 'M12 6v12' : ''}" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  const edOpen = new Set();
  const sw = (on, fk, attrs, label) => `<button type="button" class="gsw${on ? ' on' : ''}" role="switch" aria-checked="${!!on}" aria-label="${esc(label)}" data-fk="${fk}" ${attrs}><i></i></button>`;
  const leadTxt = l => (LEADS.find(x => x[0] === +l) || [0, l + '분 전'])[1];
  const repTxt = o => o.rep === 'once' ? '한 번만' : o.rep === 'daily' ? `오늘 ${o.cap}번까지` : '매번';
  const howTxt = o => HOW.filter(h => o.how[h[0]]).map(h => h[1]).join(' · ') || '알림 없음';
  function edHtml(cx) {
    const g = cx === 'g', a = g ? null : get(cx); if (!g && !a) return '';
    const inh = !g && !a.o, o = g ? S.set : eff(a);
    const chips = (k, list, cur) => `<div class="chs" role="group">${list.map(([v, t]) => { const on = String(cur) === String(v); return `<button type="button" class="ch${on ? ' on' : ''}" data-ga="${k}" data-v="${v}" aria-pressed="${on}" data-fk="${cx}-${k}-${v}">${t}</button>`; }).join('')}</div>`;
    let h = `<div class="gao" data-gactx="${cx}">`;
    if (!g) h += `<div class="gar"><span><b>기본 알람 따르기</b><small>${inh ? esc(`${leadTxt(S.set.lead)} · ${howTxt(S.set)} · ${repTxt(S.set)}`) : '이 알람만 따로 정해요'}</small></span>${sw(inh, cx + '-inh', 'data-ga="inh"', '기본 알람 따르기')}</div>`;
    if (inh) return h + '</div>';
    const nb = NOTI() ? Notification.permission : 'none';
    h += `<div class="gaf"><b>언제 알릴까요</b>${chips('lead', LEADS, o.lead)}</div>
      <div class="gaf"><b>어떻게 알릴까요 · 여러 개 골라도 돼요</b><div class="gah">${HOW.map(([k, t, d]) => {
        const on = !!o.how[k], sub = k === 'noti' && on && nb !== 'granted' ? `<small class="bad">${nb === 'denied' ? '브라우저에서 막혀 있어요' : nb === 'none' ? '이 브라우저는 지원하지 않아요' : '허용이 필요해요'}</small>` : `<small>${d}</small>`;
        let r = `<div class="gar"><span><b>${t}</b>${sub}</span>${sw(on, `${cx}-how-${k}`, `data-ga="how" data-v="${k}"`, t)}</div>`;
        if (k === 'snd' && on) r += `<div class="gsub">${chips('snd', SNDS, o.snd)}<button type="button" class="gpl" data-ga="play" data-fk="${cx}-play">${PLAY}<span>들어 보기</span></button>${g ? `<label class="gvol">음량<input type="range" min="0" max="100" step="5" value="${Math.round(S.set.vol * 100)}" data-ga="vol" data-fk="g-vol" aria-label="음량"></label>` : ''}</div>`;
        return r;
      }).join('')}</div></div>
      <div class="gaf"><b>얼마나 알릴까요</b><div class="grp">${chips('rep', [['every', '매번'], ['once', '한 번만'], ['daily', '하루 횟수 정하기']], o.rep)}${o.rep === 'daily' ? `<span class="gst"><button type="button" data-ga="cap" data-v="-1" aria-label="한 번 줄이기" data-fk="${cx}-cap-m"${o.cap <= 1 ? ' disabled' : ''}>${PM(-1)}</button><span>하루 ${o.cap}번</span><button type="button" data-ga="cap" data-v="1" aria-label="한 번 늘리기" data-fk="${cx}-cap-p"${o.cap >= 20 ? ' disabled' : ''}>${PM(1)}</button></span>` : ''}</div></div>`;
    if (g) {
      const d = S.set.dnd;
      h += `<div class="gaf"><div class="gar"><span><b>방해 금지 시간</b><small>이 시간에는 울리지 않아요</small></span>${sw(d.on, 'g-dnd', 'data-ga="dnd"', '방해 금지 시간')}</div>
        <div class="gtm"${d.on ? '' : ' hidden'}><input type="time" value="${esc(d.a)}" data-ga="dnda" data-fk="g-dnda" aria-label="시작 시각"><span>부터</span><input type="time" value="${esc(d.b)}" data-ga="dndb" data-fk="g-dndb" aria-label="끝 시각"><span>까지</span></div></div>`;
    }
    return h + '</div>';
  }
  // 다음 알람 글 [굵은 줄, 작은 줄]
  function nxTxt(a, now) {
    if (!a.on) return ['꺼짐', '켜면 다시 알려요'];
    const o = eff(a);
    if (capHit(a, o)) return ['오늘은 끝', `오늘 ${o.cap}번 다 울렸어요`];
    const ss = a.n.k === 'sslog', W = ss ? ['볼 수 있어요', '시작'] : a.n.k === 'sub' ? ['귀환했어요', '귀환'] : a.n.k === 'dye' ? ['바뀌었어요', '바뀜'] : a.n.k === 'wx' ? ['지금이에요', '시작'] : a.n.av ? ['지금 가세요', '도착'] : a.n.r ? ['탈 수 있어요', '승선'] : ['떠 있어요', '뜸'];
    const x = next(a, now); if (!x) return a.n.av ? ['시각 다 씀', '탭을 열면 채워요'] : a.n.r ? ['울렸어요', `${W[1]} ${hm(a.n.r.s)}`] : ['—', ''];
    if (a.n.av && x.f - now >= 864e5) { const d = new Date(x.f); return [`${d.getMonth() + 1}월 ${d.getDate()}일 ${hm(x.f)}`, `${Math.floor((x.f - now) / 864e5)}일 뒤`]; }
    if (x.f <= now) return [now < x.s ? `${hm(x.s)} ${W[1]}` : W[0], now < x.s ? `${dur(x.s - now)} 뒤` : `${dur(x.e - now)} 남음`];
    return [hm(x.f), `${dur(x.f - now)} 뒤${x.snz ? ' · 미룸' : ''}`];
  }
  function updCd(now) {
    const els = document.querySelectorAll('[data-ganx]'); if (!els.length) return;
    els.forEach(el => { const a = get(el.dataset.ganx); if (!a) return; const [b, s] = nxTxt(a, now), bb = el.firstChild, ss = el.lastChild; if (bb && bb.textContent !== b) bb.textContent = b; if (ss && ss.textContent !== s) ss.textContent = s; });
  }
  const sorted = now => S.list.slice().sort((a, b) => (b.on - a.on) || ((next(a, now) || { f: 9e15 }).f - (next(b, now) || { f: 9e15 }).f));
  function itemHtml(a, now) {
    const n = a.n, [b, s] = nxTxt(a, now), op = edOpen.has(a.id);
    return `<div class="gai${a.on ? '' : ' off'}" data-gactx="${a.id}">
      <div class="gai-r"><button type="button" class="gai-m" ${n.k === 'sslog' ? 'data-gass="1"' : n.k === 'sub' ? 'data-gasub="1"' : n.k === 'dye' ? 'data-gadye="1"' : n.k === 'wx' ? `data-gawx="${esc(n.q)}"` : n.av ? `data-gaintu="${a.id - IID}"` : n.r ? 'data-gaocean="1"' : `data-gaopen="${a.id}"`} data-fk="${a.id}-open" data-jtip="${n.k === 'sslog' ? '수첩에서 보기' : n.k === 'sub' ? '잠수함 보기' : n.k === 'dye' ? '염색 보기' : n.k === 'wx' ? '날씨 보기' : n.av ? '직감 낚시 보기' : n.r ? '먼바다 낚시 보기' : '지도 보기'}">${n.ic ? `<img class="ic" src="${ICO(n.ic)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : `<span class="ic ice" aria-hidden="true">${n.k === 'sslog' ? '📘' : '🔔'}</span>`}<span class="nm"><span class="t1"><b>${esc(n.nm)}</b>${KIND[n.k] ? `<span class="pl ${n.k}">${KIND[n.k]}</span>` : ''}</span><span class="t2" style="display:block">${n.k === 'sslog' && n.r ? `${esc(n.z)} · X ${fmtC(n.x)} Y ${fmtC(n.y)} · ${hm(n.r.s)}부터 볼 수 있어요` : n.r ? `${esc(n.z)} · ${esc(n.cd || '')} · ${n.k === 'dye' ? '바뀌는 때' : '승선'} ${hm(n.r.s)}` : `${esc(n.z)}${n.x == null ? '' : ` · X ${fmtC(n.x)} Y ${fmtC(n.y)}`} · ${n.f || n.av ? esc(n.cd || '') : '에오르제아 ' + n.t.map(h => h + '시').join(' · ')}`}</span></span></button>
        <div class="gai-n" data-ganx="${a.id}"><b>${b}</b><small>${s}</small></div>
        <div class="gai-a">${sw(a.on, a.id + '-on', 'data-ga="on"', `${n.nm} 알람 켜기`)}<button type="button" class="gib" data-ga="edit" aria-expanded="${op}" data-fk="${a.id}-edit">설정</button><button type="button" class="gib del" data-ga="del" aria-label="${esc(n.nm)} 알람 지우기" data-jtip="알람 지우기" data-fk="${a.id}-del">${TRASH}</button></div></div>
      ${op ? `<div class="gai-e">${edHtml(a.id)}</div>` : ''}</div>`;
  }
  function tabHtml() {
    const now = Date.now(), L = sorted(now);
    mini().catch(() => {});
    return `<div class="card gan">${BELL(16)}<span>사이트를 <b>열어 둔 동안</b>만 울려요. 어느 화면에 있어도 괜찮아요.</span></div>
      <button type="button" class="gmini${mnOn() ? ' on' : ''}" data-ga="mini" data-fk="g-mini" aria-pressed="${mnOn()}">${MINI}<span>${mnOn() ? '작은 창 닫기' : '작은 창으로 띄우기'}</span></button>
      <div class="gacol"><div><h2>내 알람 <span class="pl">${L.length}</span></h2>${L.length ? `<div class="card lst">${L.map(a => itemHtml(a, now)).join('')}</div>` : '<div class="card emp"><b>아직 알람이 없어요</b>목록에서 🔔 를 누르면 여기에 모여요</div>'}</div>
      <div><h2>기본 알람</h2><div class="card gas">${edHtml('g')}<button type="button" class="gtest" data-ga="test" data-fk="g-test">${BELL(16)}<span>테스트 알람 울려 보기</span></button></div></div></div>`;
  }
  // 상세 창 아래: 다음 알람 + 이 채집터 설정
  function slotHtml(id) {
    const a = get(id); if (!a) return '';
    const [b, s] = nxTxt(a, Date.now());
    return `<div class="gdn"><span>다음 알람</span><span class="gdx" data-ganx="${a.id}"><b>${b}</b><small>${s}</small></span></div><div class="gai-e" data-gactx="${a.id}">${edHtml(a.id)}</div>`;
  }
  // 다시 그려도 누르던 버튼에 포커스가 남게
  function render(el, html) {
    if (!el) return;
    const ae = document.activeElement, fk = ae && el.contains(ae) && ae.dataset ? ae.dataset.fk : null;
    el.innerHTML = html;
    if (fk) { const f = el.querySelector(`[data-fk="${fk}"]`); if (f) try { f.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* ---------- 설정 조각 누르기 (어디에 그려져 있든) ---------- */
  function setOpt(cx, fn) {
    if (cx === 'g') fn(S.set);
    else { const a = get(cx); if (!a) return; if (!a.o) a.o = JSON.parse(JSON.stringify(Object.assign({}, S.set, { vol: undefined, dnd: undefined }))); fn(a.o); a.o.how = Object.assign({}, S.set.how, a.o.how); }
    changed();
  }
  document.addEventListener('click', e => {
    const pm = e.target.closest && e.target.closest('.jbp .gai-m');
    if (pm) { const H = window.JamHub; if (H && H.bellClose) H.bellClose(); if (pm.dataset.gass) { if (H) H.go('book'); } else if (pm.dataset.gasub) { if (H) H.go('sub'); } else if (pm.dataset.gadye) go({ tab: 'dye' }); else if (pm.dataset.gawx) go({ tab: 'wx', wx: pm.dataset.gawx }); else if (pm.dataset.gaocean) go({ tab: 'ocean' }); else if (pm.dataset.gaintu) go({ tab: 'intu', fish: +pm.dataset.gaintu }); else if (pm.dataset.gaopen) go({ id: +pm.dataset.gaopen }); return; } // 🔔 공용 알람 창에서 누름
    const b = e.target.closest && e.target.closest('[data-ga]'); if (!b || b.tagName === 'INPUT') return;
    const k = b.dataset.ga, wrap = b.closest('[data-gactx]'), cx = wrap ? wrap.dataset.gactx : 'g', v = b.dataset.v;
    if (k === 'test') { ctx(); test(); return; }
    if (k === 'mini') { ctx(); mini().then(m => m.open(), er => notice(er.message)); return; }
    if (k === 'play') { const a = cx === 'g' ? null : get(cx); const o = a ? eff(a) : S.set; play(o.snd, S.set.vol); return; }
    if (k === 'on') { const a = get(cx); if (a) setOn(a.id, !a.on); return; }
    if (k === 'edit') { const id = +cx; if (edOpen.has(id)) edOpen.delete(id); else edOpen.add(id); emit(); return; }
    if (k === 'del') { const a = get(cx); if (a) { remove(a.id); notice(`${a.n.nm} 알람을 지웠어요`); } return; }
    if (k === 'inh') { const a = get(cx); if (!a) return; a.o = a.o ? null : JSON.parse(JSON.stringify({ lead: S.set.lead, how: S.set.how, snd: S.set.snd, rep: S.set.rep, cap: S.set.cap })); changed(); return; }
    if (k === 'lead') return setOpt(cx, o => { o.lead = +v; });
    if (k === 'snd') { setOpt(cx, o => { o.snd = v; }); play(v, S.set.vol); return; }
    if (k === 'rep') return setOpt(cx, o => { o.rep = v; if (!o.cap) o.cap = 3; });
    if (k === 'cap') return setOpt(cx, o => { o.cap = Math.max(1, Math.min(20, (o.cap || 3) + +v)); });
    if (k === 'dnd') { S.set.dnd.on = !S.set.dnd.on; changed(); return; }
    if (k === 'how') {
      const o = cx === 'g' ? S.set : eff(get(cx)), on = !o.how[v];
      if (!on && HOW.filter(h => o.how[h[0]]).length <= 1) { notice('알리는 방법은 하나 이상 있어야 해요'); return; }
      if (v === 'noti' && on) { askNoti(ok => { if (ok) setOpt(cx, x => { x.how = Object.assign({}, x.how, { noti: true }); }); else emit(); }); return; }
      setOpt(cx, x => { x.how = Object.assign({}, x.how, { [v]: on }); });
      if (v === 'snd' && on) { ctx(); play(o.snd, S.set.vol); }
    }
  });
  document.addEventListener('input', e => { const t = e.target; if (t && t.dataset && t.dataset.ga === 'vol') { S.set.vol = Math.max(0, Math.min(1, +t.value / 100)); persist(); } });
  document.addEventListener('change', e => {
    const t = e.target; if (!t || !t.dataset) return;
    if (t.dataset.ga === 'vol') { persist(); play(S.set.snd, S.set.vol); return; }
    if (t.dataset.ga === 'dnda' || t.dataset.ga === 'dndb') { if (/^\d{2}:\d{2}/.test(t.value)) { S.set.dnd[t.dataset.ga === 'dnda' ? 'a' : 'b'] = t.value.slice(0, 5); changed(); } }
  });

  const ssMap = () => lsJ(SKEY, {});
  function ssSet(id, on) { const m = ssMap(); if (on) m[id] = Date.now(); else delete m[id]; lsW(SKEY, m); gsTouched(); try { dispatchEvent(new CustomEvent('jam:gath-ss', { detail: { id: +id, on: !!on } })); } catch (e) {} return !!on; }
  // 토벌수첩 체크 (수첩 페이지 · 권한 book.sync 면 계정에 · 아니면 이 브라우저에만)
  const huntMap = () => lsJ(HKEY, {});
  function huntSet(k, n) { const m = huntMap(); n = Math.max(0, Math.min(99, n | 0)); if (n) m[k] = n; else delete m[k]; lsW(HKEY, m); gsTouched(); return n; }
  window.JamGathAlarm = { FID, IID, setQ, caught, caughtMap, ssMap, ssSet, huntMap, huntSet, syncTouched: gsTouched, syncShow: gsShow, syncPull: gsPull, syncHtml: gsHtml, wxAt, wxVal, fishWins, calcWins, sameF, refreshFish, leadOf: id => { const a = get(id); return a ? eff(a).lead : S.set.lead; }, stored: () => !full, WP, has, get, list: () => S.list, count: () => S.list.length, add, addMany, remove, toggle, setOn, next, data, setData, index, notice, go, take, tabHtml, slotHtml, render, test, feed, act, see, css: addCss, BELL, tick };
  addCss();
  run();
})();
