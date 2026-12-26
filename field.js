/* 🌀 특수필드 — 입구 「특수필드」 아이콘 페이지 (S3)
 *   window.JamField.mount(el) / unmount() — hub.js 가 처음 누를 때 이 파일을 받아 부름
 *   탭: 🏰 딥던전 · 🌀 에우레카 · ⚔️ 보즈야 · 🌙 초승달
 *   딥던전 = field-dd.js (탭 · 에우레카 오르토스를 처음 열 때만 받음 · 데이터 data/field/dd/*.json · 저장은 S.dk · S.df = 이 브라우저에만)
 *   받는 쪽: window.JamOpenAt = { k:'field', tab, dd:'potd'|'hoh'|'eo'|'pt', floor } + 'jam:openat' 이벤트
 *   에우레카 = 지도 우선: 위 띠(에오르제아 시간 · 낮/밤 · 날씨 8칸) → 왼쪽 마물 목록(지금 가능 순) ↔ 큰 지도 · 고른 마물 카드
 *              → 「이 구간에서 할 일」 · 「알아 두기」 · 발데시온 무기고
 *   보즈야 = field-bz.js (탭을 처음 열 때만 받음 · 데이터 data/field/bozja.json · 저장은 S.bz = 이 브라우저에만)
 *   초승달 = field-cr.js (탭을 처음 열 때만 받음 · 데이터 data/field/cres.json · 저장은 S.cr = 이 브라우저에만)
 *   데이터: data/field/eureka.json (한섭 게임 데이터 번호로 이름 맞춤)
 *   지도 좌표 → 그림 위 위치: (좌표 − 1) × (sf / 100) / 41 — gath.js 와 같음 (게임 좌표는 이미 오프셋이 반영된 값)
 *   날씨: 표준 에오르제아 날씨 계산식 (한 칸 = 8 에오르제아 시 = 실제 23분 20초)
 *   저장: 로그인 + field.sync 면 계정(/api/field · 본인 것만), 아니면 이 브라우저(localStorage)
 *   권한: field(입구) · field.eureka(에우레카 탭) · field.bz(보즈야 탭) · field.cr(초승달 탭) · field.dd(딥던전 탭) · field.sync(계정 저장)
 */
(() => {
  'use strict';
  if (window.JamField) return;
  const SRC = (document.currentScript && document.currentScript.src) || '';
  const VER = (SRC.match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const BASE = SRC ? SRC.replace(/[?#].*$/, '').replace(/[^/]*$/, '') : './';
  const KEY = 'jamkeon.field.v1';
  const MAPURL = m => 'https://v2.xivapi.com/api/asset/map/' + m;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // 미끄러지는 알약 — 묶음 안 선택된 칸 아래로 바탕이 미끄러져 감 (움직임 줄이기 설정이면 바로 · 선택 없으면 숨김)
  const SLM = {};
  function slide(scope, gs, on) {
    if (!scope) return;
    const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scope.querySelectorAll(gs).forEach((g, gi) => {
      let k = g.querySelector(':scope>.sld'); if (!k) { k = document.createElement('i'); k.className = 'sld'; k.setAttribute('aria-hidden', 'true'); g.prepend(k); }
      const b = g.querySelector(on), key = gs + (g.getAttribute('aria-label') || gi);
      if (!b || !b.offsetWidth) { k.style.opacity = '0'; delete SLM[key]; return; }
      const to = [b.offsetLeft, b.offsetTop, b.offsetWidth, b.offsetHeight], fr = SLM[key], mv = fr && !rm && fr.join() !== to.join();
      const put = p => { k.style.transform = `translate(${p[0]}px,${p[1]}px)`; k.style.width = p[2] + 'px'; k.style.height = p[3] + 'px'; };
      k.style.borderRadius = getComputedStyle(b).borderRadius;
      k.style.transition = 'none'; put(mv ? fr : to); void k.offsetWidth; k.style.transition = ''; if (mv) put(to);
      k.style.opacity = '1'; SLM[key] = to;
      if (mv) { b.classList.remove('sld-go'); void b.offsetWidth; b.classList.add('sld-go'); }
    });
  }
  const fmt = n => Math.round(n).toLocaleString('ko-KR');
  const AU = () => !!(window.JamAuth && window.JamAuth.active);
  const can = k => !AU() || !window.JamAuth.ready || window.JamAuth.can(k) !== 'h';
  const sync = () => AU() && window.JamAuth.ready && window.JamAuth.user && window.JamAuth.can('field.sync') === 'w' && window.JamAuth.fieldGet;
  const TABS = [['dd', '🏰', '딥던전', 0], ['eureka', '🌀', '에우레카', 0], ['bz', '⚔️', '보즈야', 0], ['cr', '🌙', '초승달', 0]];
  const EL = { 불: 'var(--e-fire)', 얼음: 'var(--e-ice)', 바람: 'var(--e-wind)', 땅: 'var(--e-earth)', 번개: 'var(--e-bolt)', 물: 'var(--e-water)' };
  const WX = { 맑음: '☀️', 쾌청: '☀️', 폭풍: '🌪️', 폭우: '🌧️', 비: '🌧️', 눈: '❄️', 눈보라: '🌨️', 안개: '🌫️', '요마의 안개': '🌫️', 번개: '⚡', 뇌우: '⛈️', 작열파: '🔥', 그림자바람: '🌬️' };
  let D = null, dP = null, host = null, root = null, S = null, saveT = 0, tickT = 0, popT = 0;

  /* ---------- 저장 ---------- */
  // S = { v:1, tab, z(지역 순번), sel(고른 마물 돌발 번호), pt(설명 탭 0 부르기 · 1 기믹 · 2 보상), band(-1=전체), q, ord:'t'|'lv', L:{ae,nm,tr,ar}, done:{ 돌발 번호: 나온 때(ms) } · 2시간 뒤 저절로 풀림, ba(무기고 펼침), arm(무기고 탭), box(상자 확률 탭), bxs(상자 확률: 고른 상자 · 순서), lz(로고스 지역) }
  function load() {
    let j = null; try { j = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    const o = Object.assign({ v: 1, tab: 'eureka', z: 0, sel: 0, band: -1, q: '', ord: 't', L: { ae: 1, nm: 1, tr: 1, ar: 1 }, done: {}, arm: 0, lz: '', dk: 'potd', df: {} }, j && j.v === 1 ? j : {});
    if (!o.L || typeof o.L !== 'object') o.L = { ae: 1, nm: 1, tr: 1, ar: 1 };
    if (!o.done || typeof o.done !== 'object') o.done = {}; prune(o.done);
    if (typeof o.dk !== 'string' || o.dk === 'start') o.dk = 'potd';
    if (!o.df || typeof o.df !== 'object') o.df = {}; delete o.db;
    return o;
  }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(Object.assign({}, S, { q: '' }))); } catch (e) {} }
  function save(remote) {
    keep();
    if (!remote || !sync()) return;
    clearTimeout(saveT); saveT = setTimeout(push, 1200);
  }
  // 나온 때: 체크 = 방금 나옴 → 2시간 동안 다시 안 나옴 · 그 뒤 1시간은 「다시 나올 수 있음」 표시만 남김
  const CD = 7200000, CDX = CD + 3600000;
  function prune(o) { const t = Date.now(); for (const k in o) if (!(o[k] > 1e12) || o[k] > t + 60000 || t - o[k] >= CDX) delete o[k]; return o; }
  let ED = null; // 나온 때 고치는 중 { id, L: 그때 목록 순서 } (고치는 동안 줄이 자리를 안 옮기게)
  const popAt = n => S.done[n.fate] || 0;
  const agoMin = id => Math.max(0, Math.min(119, Math.floor((Date.now() - S.done[id]) / 60000)));
  const agoTx = m => m ? `${m >= 60 ? '1시간' + (m % 60 ? ' ' + m % 60 + '분' : '') : m + '분'} 전` : '방금';
  function edOpen(id) { const z = zone(); ED = { id, L: sorted(z, Date.now()).map(o => o.n.fate) }; }
  function setAgo(id, m) { S.done[id] = Date.now() - Math.max(0, Math.min(119, m)) * 60000 - (m > 0 ? 500 : 0); save(true); const y = host ? host.scrollTop : 0; tick(); if (host) host.scrollTop = y; }
  // 나온 때 고치기: 끌거나 1분씩
  function edHtml(n) {
    const m = agoMin(n.fate);
    return `<div class="ced" role="group" aria-label="${esc(n.ko)} 나온 때"><div class="cet"><span class="nw">언제 나왔어요?</span><b class="nw">${agoTx(m)} <small>${hm(popAt(n))}</small></b><button type="button" class="ceo" data-ceo>확인</button></div>
      <div class="ces"><button type="button" class="ceb" data-ce="-1" aria-label="1분 늦게"${m <= 0 ? ' disabled' : ''}>−</button><input type="range" class="cer" min="0" max="119" step="1" value="${m}" data-cer="${n.fate}" style="--v:${(m / 119 * 100).toFixed(1)}%" aria-label="몇 분 전에 나왔는지" aria-valuetext="${agoTx(m)}"><button type="button" class="ceb" data-ce="1" aria-label="1분 이르게"${m >= 119 ? ' disabled' : ''}>+</button></div>
      <div class="cel"><span>방금</span><span>30분</span><span>1시간</span><span>1시간 30분</span><span>2시간 전</span></div></div>`;
  }
  const cooling = (n, now) => { const t = popAt(n); return t && now - t < CD ? t + CD : 0; };
  // 서버 모양: e = 쉼표로 이은 36진수 6자 = (돌발 번호 - 1300) × 2^24 + 2026-01-01 부터 10초 단위 (예전 모양 = 돌발 번호만 4자 이하 → 때를 모르니 버림)
  const E0 = Date.UTC(2026, 0, 1), EM = 2 ** 24, F0 = 1300;
  const enc = () => ({ e: Object.keys(S.done).map(k => [k - F0, Math.floor((S.done[k] - E0) / 1e4)]).filter(([f, u]) => f >= 0 && f < 129 && u > 0 && u < EM).map(([f, u]) => (f * EM + u).toString(36)).filter(t => t.length > 4 && t.length < 7).sort().join(',') });
  const dec = o => { const x = {}; for (const t of String((o && o.e) || '').split(',')) { const v = t.length > 4 ? parseInt(t, 36) : 0; if (v > 0) x[Math.floor(v / EM) + F0] = E0 + v % EM * 1e4; } return prune(x); };
  function push() { saveT = 0; if (!sync()) return; window.JamAuth.fieldSave(enc()).then(() => badge()).catch(() => badge('저장 실패 — 이 브라우저에는 남아 있어요')); }
  function pull() {
    if (!sync()) { badge(); return; }
    window.JamAuth.fieldGet().then(o => {
      if (!o) return; const x = dec(o), before = enc().e;
      for (const k in x) if (!S.done[k] || x[k] > S.done[k] + 1e4) S.done[k] = x[k]; // 합치기: 더 늦게 체크한 쪽
      keep(); if (root) draw(); badge();
      if (enc().e !== (o.e || '')) { clearTimeout(saveT); saveT = setTimeout(push, 600); } // 이 브라우저에만 있던 체크를 계정에도
      return before;
    }).catch(() => badge());
  }
  function badge(err) {
    const b = root && root.querySelector('.jfd .sv'); if (!b) return;
    if (err) { b.className = 'pl sv bad'; b.textContent = err; return; }
    if (S.tab === 'bz' || S.tab === 'cr') { b.className = 'pl sv'; b.textContent = '💾 이 브라우저에만 저장'; return; } // 보즈야 · 초승달 체크는 이 브라우저에만
    if (sync()) { b.className = 'pl sv on'; b.textContent = '☁️ 계정에 저장'; }
    else { b.className = 'pl sv'; b.textContent = AU() && window.JamAuth.user ? '💾 이 브라우저에만 저장 (권한 없음)' : '💾 이 브라우저에만 저장'; }
  }

  /* ---------- 데이터 ---------- */
  function data() {
    if (D) return Promise.resolve(D);
    return dP || (dP = fetch(BASE + 'data/field/eureka.json?v=' + VER).then(r => { if (!r.ok) throw new Error('에우레카 자료를 못 받았어요'); return r.json(); }).then(j => { prep(j); return (D = j); }).catch(e => { dP = null; throw e; }));
  }
  // 마물마다 조건(날씨 · 밤)을 한 모양으로 모아 둠
  function prep(j) {
    for (const z of j.zones) {
      z.short = (String(z.ko).match(/:\s*(.+?)\s*지대/) || [])[1] || z.ko;
      z.areas = (z.markers || []).filter(m => m.kind === 'area' && m.x);
      for (const n of z.nms) {
        const t = n.trig || {}, c = n.cond || {};
        n.w = [...new Set([].concat(c.weather || [], t.weather || []))];
        n.night = !!(t.night || c.time);
        n.lv0 = Array.isArray(n.lv) ? n.lv[0] : +n.lv;
        n.els = String(n.el || '').split(/\s*·\s*/).filter(Boolean);
      }
      z.bands = (z.level || []).map(b => { const m = String(b.lv).split(/[~\-]/).map(Number); return [m[0], m[1] || m[0]]; });
      z.steps = (z.story || []).map(s => ({ lv: s.elementalLevel != null ? s.elementalLevel : s.level, t: s.task || s.steps || '', un: s.unlocks || '', tip: s.tip || '', xy: s.coords || null }));
    }
  }
  const zone = () => D.zones[Math.max(0, Math.min(D.zones.length - 1, S.z | 0))];

  /* ---------- 시간 · 날씨 ---------- */
  const P = 1400000, H = 175000; // 날씨 한 칸 = 8 에오르제아 시 · 에오르제아 1시 = 실제 175초
  function wChance(ms) { const u = Math.floor(ms / 1000), bell = Math.floor(u / 175), inc = (bell + 8 - (bell % 8)) % 24, days = Math.floor(u / 4200) >>> 0, base = (days * 100 + inc) >>> 0, s1 = ((base << 11) ^ base) >>> 0, s2 = ((s1 >>> 8) ^ s1) >>> 0; return s2 % 100; }
  function wAt(z, ms) { const ch = wChance(ms); let a = 0; for (const [n, r] of z.weather) { a += r; if (ch < a) return n; } return z.weather[z.weather.length - 1][0]; }
  const etH = ms => Math.floor(ms / H) % 24, etM = ms => Math.floor((ms % H) / H * 60);
  const isNight = ms => { const h = etH(ms); return h >= 19 || h < 6; };
  const hm = ms => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const mins = (ms, now) => { const m = Math.max(0, Math.round((ms - now) / 60000)); return m >= 60 ? Math.floor(m / 60) + '시간' + (m % 60 ? ' ' + m % 60 + '분' : '') : m + '분'; };
  const okAt = (z, n, ms) => (!n.w.length || n.w.includes(wAt(z, ms))) && (!n.night || isNight(ms));
  // 지금 되면 {live, until} · 아니면 {next} · 조건 없으면 {any}
  function stat(z, n, now, raw) { // raw = 체크를 빼고 본 상태 (목록 순서용)
    const cd = raw ? 0 : cooling(n, now);
    if (cd) { // 아직 다시 안 나옴 → 2시간이 지난 뒤 조건이 맞는 첫 때
      if ((!n.w.length && !n.night) || okAt(z, n, cd)) return { next: cd, cd };
      const c = Math.floor(cd / H) * H; for (let i = 1; i < 2400; i++) if (okAt(z, n, c + i * H)) return { next: c + i * H, cd };
      return { next: cd, cd };
    }
    if (!n.w.length && !n.night) return { any: true };
    const s = Math.floor(now / H) * H;
    if (okAt(z, n, now)) { let e = s + H; for (let i = 0; i < 400 && okAt(z, n, e); i++) e += H; return { live: true, until: e }; }
    for (let i = 1; i < 2400; i++) { const m = s + i * H; if (okAt(z, n, m)) return { next: m }; }
    return {};
  }
  function stPill(s, now) {
    if (s.cd) return `<span class="pl cd">⏳ ${mins(s.next, now)} 남음 · ${hm(s.next)}</span>`;
    if (s.any) return '';
    if (s.live) return `<span class="pl ok">지금 가능 · ${mins(s.until, now)} 남음</span>`;
    if (s.next) return `<span class="pl ac">${mins(s.next, now)} 뒤 · ${hm(s.next)}</span>`;
    return '';
  }
  const wxPill = w => `<span class="pl wx">${esc(w)}</span>`;
  const condPills = n => n.w.map(wxPill).join('') + (n.night ? '<span class="pl warn">밤</span>' : '');
  const xy = (x, y) => x != null && x !== '' ? `<span class="xy">${(+x).toFixed(1)}, ${(+y).toFixed(1)}</span>` : '';
  const dots = n => n.els.map(e => `<i class="el" style="background:${EL[e] || '#888'}"></i>`).join('');
  const chk = '<span class="pl ck2">확인 중</span>';

  /* ---------- 지도 ---------- */
  const pct = (v, z) => (v - 1) * (z.sf || 100) / 100 / 41 * 100;
  const at = (z, x, y) => `left:${pct(x, z).toFixed(3)}%;top:${pct(y, z).toFixed(3)}%`;
  // 부르는 몹이 모여 있는 곳 [[x, y, 반지름], …] (자료에 폭이 없으면 좌표 둘레 1.2칸)
  const areasOf = n => n.trig && n.trig.x ? n.trig.ar || [[n.trig.x, n.trig.y, 1.2]] : [];
  function mapHtml(z, now) {
    const L = S.L, band = S.band >= 0 && z.bands[S.band], sel = z.nms.find(n => n.fate === S.sel);
    let h = `<div class="map" data-pz="fd:${esc(z.ko)}"><div class="ml" data-pz-layer><img alt="${esc(z.ko)} 지도" src="${MAPURL(z.img)}" draggable="false"><svg class="ln" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">`;
    h += '</svg>';
    if (L.ar) h += z.areas.map(a => `<span class="mk ar" style="${at(z, a.x, a.y)}">${esc(a.ko)}</span>`).join('');
    if (L.tr) h += z.nms.filter(n => n.trig && n.trig.x && n !== sel).map(n => `<span class="mk tr" style="${at(z, n.trig.x, n.trig.y)}" aria-label="부르는 몹 ${esc(n.trig.ko)}"></span>`).join('');
    const A = sel ? areasOf(sel) : []; // 고른 마물을 부르는 몹이 모여 있는 곳 = 보라 동그라미 + 몹 사진 이름표
    h += A.map(a => `<span class="mk tga" style="${at(z, a[0], a[1])};width:${(a[2] * 2 * (z.sf || 100) / 100 / 41 * 100).toFixed(2)}%"></span>`).join('');
    if (L.ae) h += (z.aetherytes || []).map(a => `<span class="mk ae" style="${at(z, a.x, a.y)}" aria-label="에테라이트 ${esc(a.ko)}"></span>`).join('');
    if (L.nm || sel) h += z.nms.filter(n => n.x && (L.nm || n === sel)).map(n => { const s = stat(z, n, now), dim = band && (n.lv0 < band[0] || n.lv0 > band[1]);
      return `<button type="button" class="mk nm${s.live ? ' live' : ''}${n === sel ? ' sel' : ''}${dim ? ' dim' : ''}${s.cd ? ' dn' : ''}" data-sel="${n.fate}" style="${at(z, n.x, n.y)};background:${EL[n.els[0]] || '#777'}" aria-label="${esc(n.ko)} Lv ${n.lv0}">${n.lv0}</button>`; }).join('');
    h += A.map((a, i) => `<span class="mk tgp" style="${at(z, a[0], a[1])}"><i></i><span class="tgb">${sel.ph & 2 ? `<img src="${BASE}assets/eumob/t${sel.fate}.webp?v=${VER}" alt="">` : ''}<span><b>${esc(sel.trig.ko)}</b><small>${A.length > 1 ? `잡을 곳 ${i + 1}` : '여기서 잡기'}</small></span></span></span>`).join('');
    return h + '</div><span class="mmsg">지도 불러오는 중…</span></div>';
  }
  // 부르는 몹 사진 이름표: 동그라미 밖 빈자리에 두고 가는 선으로 이음 (번호 · 지도 단추 · 다른 이름표를 안 가리게)
  function placeTp(m, R) {
    const T = [...m.querySelectorAll('.mk.tgp')]; if (!T.length) return;
    const C = [...m.querySelectorAll('.mk.tga')], rel = e => { const r = e.getBoundingClientRect(); return [r.left - R.left, r.top - R.top, r.width, r.height]; };
    const obs = [...m.querySelectorAll('.mk.nm,.mk.ae,.mk.tga')].map(rel), ui = [...m.querySelectorAll(':scope>.pz-ct,:scope>.pz-rs')].map(rel);
    const over = (a, b) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
    const N = [...m.querySelectorAll('.mk.nm:not(.sel),.mk.ae')].map(rel); // 가는 선이 다른 번호 위를 지나가는지
    const cross = (x, y, dx, dy, r0, o) => { const L = Math.hypot(dx, dy), ox = o[0] + o[2] / 2 - x, oy = o[1] + o[3] / 2 - y, t = (ox * dx + oy * dy) / L; return t > r0 && t < L && Math.abs(ox * dy - oy * dx) / L < o[2] / 2 + 2; };
    T.forEach((t, i) => {
      const b = t.querySelector('.tgb'), ln = t.querySelector('i'), c = rel(C[i]), cx = c[0] + c[2] / 2, cy = c[1] + c[3] / 2, w = b.offsetWidth, h = b.offsetHeight, rr = c[2] / 2;
      const off = cx < 0 || cy < 0 || cx > R.width || cy > R.height; t.style.visibility = off ? 'hidden' : ''; if (off) return;
      let best = null;
      for (const g of [12, 30, 50, 75, 105]) for (let k = 0; k < 16; k++) { // 동그라미 밖 16방향 · 가까운 곳부터
        const ux = Math.cos((k - 4) * Math.PI / 8), uy = Math.sin((k - 4) * Math.PI / 8), dx = ux * (rr + g + w / 2 * Math.abs(ux)), dy = uy * (rr + g + h / 2 * Math.abs(uy)), q = [cx + dx - w / 2 - 3, cy + dy - h / 2 - 3, w + 6, h + 6];
        const out = q[0] < 2 || q[1] < 2 || q[0] + q[2] > R.width - 2 || q[1] + q[3] > R.height - 2;
        const sc = (out ? 1e6 : 0) + ui.reduce((s, o) => s + over(q, o) * 8, 0) + obs.reduce((s, o) => s + (over(q, o) ? 120 + over(q, o) : 0), 0) + g * 2 + N.reduce((s, o) => s + (cross(cx, cy, dx, dy, rr, o) ? 70 : 0), 0);
        if (!best || sc < best.sc) best = { sc, dx, dy, q };
      }
      const L = Math.hypot(best.dx, best.dy), a = Math.atan2(best.dy, best.dx);
      b.style.transform = `translate(calc(-50% + ${best.dx.toFixed(1)}px),calc(-50% + ${best.dy.toFixed(1)}px))`;
      ln.style.cssText = `left:${(Math.cos(a) * rr).toFixed(1)}px;top:${(Math.sin(a) * rr).toFixed(1)}px;width:${Math.max(0, L - rr).toFixed(1)}px;transform:rotate(${a.toFixed(3)}rad)`;
      obs.push(best.q);
    });
  }
  // 지역 이름표가 표시 · 다른 이름표와 겹치지 않게 자리를 옮김 (자리가 없으면 숨김)
  function fixLabels() {
    if (!root) return;
    root.querySelectorAll('.jfd .map').forEach(m => {
      if (S.tab === 'bz' && BZ) BZ.spread(m);
      if (S.tab === 'cr' && CR) CR.spread(m);
      const R = m.getBoundingClientRect(); if (!R.width) return;
      const box = e => { const r = e.getBoundingClientRect(); return [r.left - R.left, r.top - R.top, r.width, r.height]; };
      placeTp(m, R);
      const obs = [...m.querySelectorAll('.mk.ae,.mk.nm,.mk.tr,.mk.tl,.tgb,.mk.tga,.mk.bzbig,.mk.crbig')].map(e => { const b = box(e); return [b[0] - 2, b[1] - 2, b[2] + 4, b[3] + 4]; });
      const placed = [], ov = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
      m.querySelectorAll('.mk.ar').forEach(e => {
        e.style.display = ''; e.style.transform = 'translate(-50%,-50%)'; const b = box(e), w = b[2], h = b[3];
        const c = [[0, 0], [0, h + 2], [0, -h - 2], [w / 2 + 14, 0], [-w / 2 - 14, 0], [0, 2 * h + 4], [0, -2 * h - 4], [w / 2 + 14, h + 2], [-w / 2 - 14, h + 2]].find(([dx, dy]) => { const r = [b[0] + dx, b[1] + dy, w, h]; return r[0] >= 0 && r[1] >= 0 && r[0] + w <= R.width && r[1] + h <= R.height && !obs.some(o => ov(r, o)) && !placed.some(o => ov(r, o)); });
        if (!c) { e.style.display = 'none'; return; }
        e.style.transform = `translate(calc(-50% + ${c[0]}px),calc(-50% + ${c[1]}px))`; placed.push([b[0] + c[0], b[1] + c[1], w, h]);
      });
    });
  }
  function wireMap() {
    const mp = root && root.querySelector('.jfd .map'); if (!mp) return;
    if (window.JamPZ) window.JamPZ.restore(mp); // 다시 그려도 확대 상태 그대로
    const im = mp.querySelector('img'), msg = mp.querySelector('.mmsg');
    const ok = () => { mp.classList.add('ok'); if (msg) msg.remove(); fixLabels(); placePop(); };
    if (im.complete && im.naturalWidth) ok(); else { im.onload = ok; im.onerror = () => { if (msg) msg.textContent = '지도를 못 불러왔어요'; }; }
    fixLabels();
  }

  /* ---------- 그리기 ---------- */
  const pill = (cls, t) => `<span class="pl ${cls}">${esc(t)}</span>`;
  function strip(z, now) {
    const s = Math.floor(now / P) * P, nt = isNight(now), sn = z.nms.find(n => n.fate === S.sel); // 고른 마물이 있으면 그 마물 조건으로 날씨 탭을 엶
    let cells = '';
    for (let i = 0; i < 8; i++) { const m = s + i * P, w = wAt(z, m); cells += `<div class="wc${i === 0 ? ' cur' : ''}"><b class="nw">${WX[w] ? WX[w] + ' ' : ''}${esc(w)}</b><small class="nw">${i === 0 ? '지금' : hm(m)}</small></div>`; }
    return `<div class="clk"><div class="cl"><b>${String(etH(now)).padStart(2, '0')}:${String(etM(now)).padStart(2, '0')}</b><span class="nw">에오르제아 시간</span></div>${nt ? pill('warn', '🌙 밤') : pill('wx', '☀️ 낮')}</div>
      <div class="wbox"><div class="wt"><b class="nw">${esc(z.short)} 날씨</b><span class="nw">한 칸 = 실제 23분 20초 · 밤 = 에오르제아 19시~6시</span>${z.territory ? `<button type="button" class="wxgo" data-wxgo="${sn && sn.w.length ? `nm:${sn.fate}:${z.territory}` : `z:${z.territory}`}">더 멀리 보기</button>` : ''}</div><div class="wl">${cells}</div></div>`;
  }
  function sorted(z, now) {
    const L = z.nms.map(n => ({ n, s: stat(z, n, now), o: stat(z, n, now, 1) }));
    const k = x => x.o.live ? 0 : x.o.next ? 1 : 2; // 순서는 체크와 상관없이 (체크해도 그 자리 그대로)
    if (S.ord === 'lv') return L.sort((a, b) => a.n.lv0 - b.n.lv0);
    if (ED && !(now - S.done[ED.id] < CD)) ED = null;
    if (ED && L.some(o => o.n.fate === ED.id)) return L.sort((a, b) => ED.L.indexOf(a.n.fate) - ED.L.indexOf(b.n.fate));
    return L.sort((a, b) => k(a) - k(b) || (a.o.live ? a.o.until - b.o.until : 0) || (a.o.next || 0) - (b.o.next || 0) || a.n.lv0 - b.n.lv0);
  }
  function listHtml(z, now) {
    const q = S.q.trim(), band = S.band >= 0 && z.bands[S.band];
    const L = sorted(z, now).filter(({ n }) => !q || [n.ko, n.fk, n.trig && n.trig.ko].some(t => t && t.includes(q)));
    const live = z.nms.filter(n => stat(z, n, now).live).length, dn = z.nms.filter(n => cooling(n, now)).length;
    const head = `<div class="lh"><b class="nw">마물 ${z.nms.length}마리</b>${live ? pill('ok', '지금 가능 ' + live) : ''}<span class="ord"><button type="button" class="${S.ord !== 'lv' ? 'on' : ''}" data-ord="t">나오는 때</button><button type="button" class="${S.ord === 'lv' ? 'on' : ''}" data-ord="lv">레벨</button></span></div>`;
    const els = ['불', '얼음', '바람', '땅', '번개', '물'].filter(e => z.nms.some(n => (n.els || []).includes(e)));
    let leg = els.length ? `<div class="elg" aria-label="점 색 = 마물 속성"><span class="nw">점 색 = 속성</span>${els.map(e => `<span class="nw"><i class="el" style="background:${EL[e]}"></i>${e}</span>`).join('')}</div>` : '';
    leg = `<div class="cdh">${dn ? `<b class="nw">⏳ ${dn}마리 기다리는 중</b><button type="button" class="cdx" data-cdx title="다른 방에 새로 들어갔을 때 누르세요">모두 지우기</button>` : '<span>마물이 나오면 체크하세요. 2시간 뒤 다시 나올 때까지 시간을 재 드려요.</span>'}</div>` + leg;
    if (!L.length) return head + leg + '<div class="none">찾는 마물이 없어요</div>';
    return head + leg + L.map(({ n, s }) => { const dim = band && (n.lv0 < band[0] || n.lv0 > band[1]), d = !!s.cd, bk = !d && popAt(n), ed = d && ED && ED.id === n.fate;
      return `<div class="it${S.sel === n.fate ? ' sel' : ''}${dim ? ' dim' : ''}${d ? ' dn' : ''}${ed ? ' ed' : ''}"><button type="button" class="ck${d ? ' on' : ''}" data-done="${n.fate}" aria-pressed="${d}" aria-label="${esc(n.ko)} 나옴">${d ? '✓' : ''}</button><button type="button" class="ib" data-sel="${n.fate}"><span class="r1"><span class="lvn">${n.lv0}</span>${dots(n)}<span class="nmn">${esc(n.ko)}</span></span>${n.w.length || n.night || !s.any || bk ? `<span class="r2">${condPills(n)}${bk ? '<span class="pl ok">다시 나올 수 있음</span>' : ''}${stPill(s, now)}</span>` : ''}</button>${d && !ed ? `<button type="button" class="cdt" data-cdt="${n.fate}" aria-label="${esc(n.ko)} 나온 때 고치기">시각 고치기</button>` : ''}${ed ? edHtml(n) : ''}</div>`; }).join('');
  }
  // 기믹 그림 (보라 점 = 보스 · 주황 = 위험한 곳 · 초록 = 안전한 곳)
  const MO = '#ff8a5c', MB = '<circle cx="20" cy="20" r="4.2" fill="#7c5cf0"/>', AR = 'fill="none" stroke="#e8752f" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"';
  const MI = {
    fan: `<path d="M20 32 6 12a17 17 0 0 1 28 0z" fill="${MO}" fill-opacity=".85"/><circle cx="20" cy="32" r="4.2" fill="#7c5cf0"/>`,
    back: `<path d="M20 10 6 30a17 17 0 0 0 28 0z" fill="${MO}" fill-opacity=".85"/><path d="m20 2.5 6.5 8.5h-13z" fill="#7c5cf0"/>`,
    both: `<path d="M20 20 8 7a17 17 0 0 1 24 0zM20 20 8 33a17 17 0 0 0 24 0z" fill="${MO}" fill-opacity=".85"/>${MB}`,
    out: `<circle cx="20" cy="20" r="14" fill="${MO}" fill-opacity=".85"/>${MB}`,
    ring: `<path d="M20 4a16 16 0 1 0 0 32 16 16 0 0 0 0-32zm0 8.5a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15z" fill="${MO}" fill-opacity=".85"/><circle cx="20" cy="20" r="7" fill="#22b07d" fill-opacity=".35"/>${MB}`,
    pt: `<circle cx="13" cy="14" r="8" fill="${MO}" fill-opacity=".85"/><circle cx="28" cy="25" r="8" fill="${MO}" fill-opacity=".85"/><circle cx="12" cy="31" r="4" fill="${MO}" fill-opacity=".5"/>`,
    line: `<path d="M14.5 5h11v25h-11z" fill="${MO}" fill-opacity=".85"/><circle cx="20" cy="33" r="4.2" fill="#7c5cf0"/>`,
    eye: `<path d="M4 20q16-19 32 0-16 19-32 0z" fill="${MO}" fill-opacity=".35" stroke="#e8752f" stroke-width="2.6" stroke-linejoin="round"/><circle cx="20" cy="20" r="5.2" fill="#e8752f"/>`,
    stack: `<circle cx="20" cy="20" r="14" fill="#22b07d" fill-opacity=".22" stroke="#22b07d" stroke-width="2" stroke-dasharray="4 3"/><g fill="#1d9c6e"><circle cx="20" cy="14.5" r="3.8"/><circle cx="14.5" cy="23.5" r="3.8"/><circle cx="25.5" cy="23.5" r="3.8"/></g>`,
    pull: `${MB}<path d="M3 20h9M8.5 15.5 13 20l-4.5 4.5M37 20h-9M31.5 15.5 27 20l4.5 4.5M20 3v9M15.5 8.5 20 13l4.5-4.5M20 37v-9M15.5 31.5 20 27l4.5 4.5" ${AR} style="stroke-width:2.6"/>`,
    kb: `${MB}<path d="M12.5 20H4M8 15.5 3.5 20 8 24.5M27.5 20H36M32 15.5l4.5 4.5-4.5 4.5M20 12.5V4M15.5 8 20 3.5 24.5 8M20 27.5V36M15.5 32l4.5 4.5 4.5-4.5" ${AR} style="stroke-width:2.6"/>`,
    up: `<ellipse cx="20" cy="31" rx="12" ry="5" fill="${MO}" fill-opacity=".5"/><path d="M20 28V6M12.5 13 20 5.5 27.5 13" ${AR}/>`,
    walk: `<path d="M9 34V20a8 8 0 0 1 8-8h14M24.5 5 32 12l-7.5 7" ${AR}/>`,
    add: `<circle cx="20" cy="15" r="6.5" fill="${MO}"/><circle cx="10.5" cy="27.5" r="5.2" fill="${MO}" fill-opacity=".75"/><circle cx="29.5" cy="27.5" r="5.2" fill="${MO}" fill-opacity=".75"/><g fill="#3b1c10"><circle cx="17.8" cy="14.5" r="1.2"/><circle cx="22.2" cy="14.5" r="1.2"/></g>`,
    orb: `<circle cx="20" cy="20" r="8" fill="${MO}"/><circle cx="17.5" cy="17.5" r="2.4" fill="#fff" fill-opacity=".75"/><circle cx="20" cy="20" r="14" fill="none" stroke="#e8752f" stroke-width="2.2" stroke-dasharray="4 4"/>`,
    tank: `<path d="M20 4.5 33 9v10.5c0 8-5.5 13-13 16-7.5-3-13-8-13-16V9z" fill="#4b83e8" fill-opacity=".9"/><path d="M20 11.5v16M13.5 18h13" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
    buff: `<path d="m10 21 10-10 10 10M10 31l10-10 10 10" ${AR}/>`,
    all: `<rect x="5" y="5" width="30" height="30" rx="8" fill="${MO}" fill-opacity=".5"/><path d="M20 12v16M12 20h16" stroke="#22a06f" stroke-width="4.6" stroke-linecap="round"/>`,
    warn: `<path d="M20 5.5 36 33.5H4z" fill="#ffb84d" stroke="#e8942f" stroke-width="2" stroke-linejoin="round"/><path d="M20 15v8.5" stroke="#5a3208" stroke-width="3.2" stroke-linecap="round"/><circle cx="20" cy="28.6" r="1.9" fill="#5a3208"/>`,
    cross: `<path d="M14.5 4h11v10.5H36v11H25.5V36h-11V25.5H4v-11h10.5z" fill="${MO}" fill-opacity=".85"/>${MB}`,
    half: `<path d="M4 20a16 16 0 0 1 32 0z" fill="${MO}" fill-opacity=".85"/><path d="M4 20a16 16 0 0 0 32 0z" fill="#22b07d" fill-opacity=".3"/>${MB}`,
    far: `${MB.replace('cx="20" cy="20"', 'cx="8" cy="20"')}<path d="M15 20h18M27 13.5l6.5 6.5-6.5 6.5" ${AR}/>`,
    spread: `<g fill="${MO}" fill-opacity=".85"><circle cx="20" cy="9.5" r="6.5"/><circle cx="9.5" cy="28" r="6.5"/><circle cx="30.5" cy="28" r="6.5"/></g><g fill="#3b1c10"><circle cx="20" cy="9.5" r="2"/><circle cx="9.5" cy="28" r="2"/><circle cx="30.5" cy="28" r="2"/></g>`,
    ok: '<circle cx="20" cy="20" r="14" fill="#22b07d" fill-opacity=".22"/><path d="m12.5 20.5 5.2 5.2L28 15" fill="none" stroke="#1a9a6b" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  const miIc = k => `<svg viewBox="0 0 40 40" aria-hidden="true">${MI[k] || MI.warn}</svg>`;
  /* 보즈야 · 초승달 설명 칸 (에우레카와 같은 모양): 사진 위에 이름 → 알약 → 탭 → 글
   *   o = { n 이름, no 앞 번호 html, sub 이름 아래 [글…], ph [[그림 주소, 이름]…], pc 자리 속성, x 닫기 속성, pills html, top 알약 아래 글 html, tabs [[칸 0·1·2, 이름, 개수, html]…] }
   *   칸 번호는 에우레카와 같음 (0 부르는 법 · 1 요령 · 2 받는 것) → 고른 탭을 기억 · 탭이 하나면 탭 없이 글만 */
  function peHtml(o) {
    const T = o.tabs.filter(t => t && t[3]), on = T.find(t => t[0] === S.pt) || T[0], P = o.ph || [];
    const fig = ([u, n]) => `<figure><img class="bg" src="${u}" alt="" aria-hidden="true" draggable="false"><img src="${u}" alt="${esc(n)} 생김새" draggable="false">${P.length > 1 ? `<figcaption>${esc(n)}</figcaption>` : ''}</figure>`;
    return `<div class="pop pe" role="region" aria-label="${esc(o.n)}"${o.pc}><div class="phr ${P.length ? 'fit' : 'np'}">${P.length ? `<div class="phf">${P.map(fig).join('')}</div>` : ''}<button type="button" class="phx" ${o.x} aria-label="닫기"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg></button><div class="pht"><b class="${o.n.length > 11 ? 'lg' : ''}${o.n.length > 15 ? ' ll' : ''}">${o.no || ''}<span>${esc(o.n)}</span></b>${o.sub && o.sub.length ? `<small>${o.sub.map(t => `<span class="nw">${esc(t)}</span>`).join(' · ')}</small>` : ''}</div></div>
      ${o.pills ? `<div class="pcs">${o.pills}</div>` : ''}${o.top ? `<div class="pin">${o.top}</div>` : ''}
      ${T.length > 1 ? `<div class="ptw"><div class="ptb n${T.length}" role="tablist" aria-label="설명"><i class="sld" aria-hidden="true"></i>${T.map(t => `<button type="button" role="tab" class="ptn${t === on ? ' on' : ''}" data-pt="${t[0]}" aria-selected="${t === on}">${t[1]}${t[2] ? `<em>${t[2]}</em>` : ''}</button>`).join('')}</div></div>` : ''}
      ${on ? `<div class="pbd${T.length > 1 ? '' : ' one'}" data-t="${on[0]}">${T.length > 1 ? '' : `<h5 class="ph5">${on[1]}</h5>`}${on[3]}</div>` : ''}</div>`;
  }
  // mech = { ko 기술 이름(없어도 됨), do 할 일, d 설명, k 그림 }
  function mechHtml(n) {
    const M = n.mech || [], un = (n.unverified || []).includes('mech');
    if (!M.length) return '<div class="none">기믹 설명 준비 중</div>';
    return `${un ? `<div class="pun">${chk}<span>이용자 자료로 정리했어요. 실제와 조금 다를 수 있어요.</span></div>` : ''}${M.map(m => `<div class="pm"><svg viewBox="0 0 40 40" aria-hidden="true">${MI[m.k] || MI.warn}</svg><div>${m.ko || m.en || m.unverified ? `<i>${esc(m.ko || m.en || '')}${m.unverified ? chk : ''}</i>` : ''}<b>${esc(m.do)}</b><p>${esc(m.d)}</p></div></div>`).join('')}`;
  }
  const eul = w => { const c = w.charCodeAt(w.length - 1) - 44032; return w + (c >= 0 && c % 28 ? '을' : '를'); };
  // 부르는 법: 부르는 몹 → 몇 마리 → 순서 (조건은 자료의 날씨 · 밤에서)
  function callHtml(n) {
    const t = n.trig && n.trig.ko ? n.trig : null, tw = t && t.weather || [], cw = (n.cond && n.cond.weather || []).filter(w => !tw.includes(w)), st = [];
    if (t) st.push(tw.length ? `<b>${esc(tw.join(' · '))} 날씨</b>에만 나오는 ${esc(eul(t.ko))} 잡으세요` : t.night ? `<b>밤(에오르제아 19시~6시)</b>에만 나오는 ${esc(eul(t.ko))} 잡으세요` : `<b>${esc(eul(t.ko))}</b> 잡으세요. 아무 때나 있어요`);
    if (cw.length && t) st.push(`마물은 <b>${esc(cw.join(' · '))} 날씨</b>에만 나와요${n.call ? '' : '. 날씨가 오기 전에 미리 잡아 두세요'}`);
    if (n.call) st.push(esc(n.call));
    if (n.respawnMin) st.push(`한 번 나왔으면 <b>실제 ${Math.round(n.respawnMin / 60)}시간</b> 뒤에 다시 나올 수 있어요. 목록에 체크하면 시간을 재 드려요`);
    return `${t ? `<div class="pcl">${n.ph & 2 ? `<img src="${BASE}assets/eumob/t${n.fate}.webp?v=${VER}" alt="${esc(t.ko)} 생김새" draggable="false">` : ''}<div><small class="nw">부르는 몹</small><b class="nw">${esc(t.ko)}</b><span class="prw">${t.lv ? pill('', '레벨 ' + t.lv) : ''}${areasOf(n).map(a => xy(a[0], a[1])).join('')}</span></div></div><div class="pwh"><i></i><span>지도의 <b class="nw">보라 동그라미</b> ${areasOf(n).length > 1 ? `${areasOf(n).length}곳에 나와요. 가까운 곳에서 잡으세요` : '안에 모여 있어요'}</span></div>${t.n ? `<div class="pbg"><b class="nw">${esc(t.n)}마리</b><span><span class="nw">쯤 잡으면 나와요</span> <span class="nw">(이용자 경험)</span></span></div>` : ''}` : '<div class="pno">부르는 몹 없이 조건이 맞으면 나와요</div>'}
      <ol class="pst">${st.map((x, i) => `<li><u>${i + 1}</u><span>${x}</span></li>`).join('')}</ol>`;
  }
  const dropHtml = n => n.drops && n.drops.length ? n.drops.map(x => `<div class="pdr"><span>${esc(x.ko)}</span>${x.n ? `<em class="nw">${fmt(x.n)}개</em>` : ''}</div>`).join('') : '<div class="none">보상 자료가 없어요</div>';
  const tipHtml = L => L && L.length ? `<div class="ptp">${L.map(x => `<p>💡 ${esc(x)}</p>`).join('')}</div>` : '';
  function popHtml(z, n, now) {
    const s = stat(z, n, now), pt = S.pt === 1 || S.pt === 2 ? S.pt : 0, T = n.tips || {}, tb = [['부르기', 0], ['기믹', (n.mech || []).length], ['보상', (n.drops || []).length]];
    return `<div class="pop pe" role="region" aria-label="${esc(n.ko)}"><div class="phr">${n.ph & 1 ? `<img src="${BASE}assets/eumob/${n.fate}.webp?v=${VER}" alt="${esc(n.ko)} 생김새" draggable="false">` : ''}<button type="button" class="phx" data-close aria-label="닫기"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg></button><div class="pht"><b class="${n.ko.length > 11 ? 'lg' : ''}">${dots(n)}${esc(n.ko)}</b><small><span class="nw">레벨 ${n.lv0}</span> · <span class="nw">돌발 「${esc(n.fk || '')}」</span>${n.x ? ` · <span class="nw">${n.x.toFixed(1)}, ${n.y.toFixed(1)}</span>` : ''}</small></div></div>
      <div class="pcs">${stPill(s, now)}${n.w.map(w => `<span class="pl wx">${esc(w)} 날씨에만</span>`).join('')}${n.night ? '<span class="pl warn">밤에만</span>' : ''}${s.any ? pill('ok', '날씨 · 시간 상관없음') : ''}</div>
      <div class="ptw"><div class="ptb" role="tablist" aria-label="마물 설명"><i class="sld" aria-hidden="true"></i>${tb.map(([t, c], i) => `<button type="button" role="tab" class="ptn${i === pt ? ' on' : ''}" data-pt="${i}" aria-selected="${i === pt}">${t}${c ? `<em>${c}</em>` : ''}</button>`).join('')}</div></div>
      <div class="pbd" data-t="${pt}">${pt === 1 ? mechHtml(n) + tipHtml(T.m) : pt === 2 ? dropHtml(n) + tipHtml(T.r) : callHtml(n) + tipHtml(T.c)}</div></div>`;
  }
  // 넓은 화면: 고른 마물 옆에 띄움 (오른쪽에 자리가 없으면 왼쪽) · 좁은 화면: 지도 아래
  function placePop() {
    const p = root && root.querySelector('.jfd .pop'), mb = root && root.querySelector('.jfd .mbox'); if (!p || !mb) return;
    if (getComputedStyle(p).position !== 'absolute') { p.style.left = p.style.top = ''; return; }
    let px = p.dataset.px, py = p.dataset.py; // 보즈야 · 초승달: 말풍선에 자리(%)가 적혀 있음
    if (S.tab !== 'bz' && S.tab !== 'cr') { const z = zone(), n = z.nms.find(x => x.fate === S.sel); if (n && n.x) { px = pct(n.x, z); py = pct(n.y, z); } }
    if (px == null) { p.style.left = '14px'; p.style.top = '14px'; return; }
    const W = mb.clientWidth, Hh = mb.clientHeight, pw = p.offsetWidth, ph = p.offsetHeight;
    const mp = mb.querySelector('.map'), q = mp && window.JamPZ ? window.JamPZ.get(mp) : { k: 1, ox: 0, oy: 0 }; // 지도 확대 · 이동 (mapzoom.js)
    const mx = (px / 100 * q.k - q.ox) * W, my = (py / 100 * q.k - q.oy) * W;
    let L = mx + 26; if (L + pw > W - 10) L = mx - 26 - pw; L = Math.max(10, Math.min(W - pw - 10, L));
    const T = Math.max(10, Math.min(Hh - ph - 10, my - 40));
    p.style.left = (L + mb.offsetLeft) + 'px'; p.style.top = (T + mb.offsetTop) + 'px';
  }
  function legend() {
    return `<div class="mleg"><span><i class="sw-ae"></i>에테라이트</span><span><i class="sw-nm"></i>악명 높은 마물 (숫자 = 레벨 · 색 = 속성)</span><span><i class="sw-ta"></i>고른 마물을 부르는 몹이 모인 곳</span><span><i class="sw-tr"></i>다른 부르는 몹</span><span><i class="sw-lv"></i>지금 나올 수 있음</span></div>`;
  }
  function sideHtml(z, now) {
    const lay = [['ae', '에테라이트', (z.aetherytes || []).length], ['nm', '악명 높은 마물', z.nms.length], ['tr', '부르는 몹', z.nms.filter(n => n.trig && n.trig.x).length], ['ar', '지역 이름', z.areas.length]];
    return `<input class="srch" type="search" placeholder="악명 높은 마물 · 돌발 · 부르는 몹" value="${esc(S.q)}" aria-label="마물 찾기">
      <div class="lays">${lay.map(([k, t, c]) => `<button type="button" class="lay${S.L[k] ? '' : ' off'}" data-lay="${k}" aria-pressed="${!!S.L[k]}"><span class="ck${S.L[k] ? ' on' : ''}">${S.L[k] ? '✓' : ''}</span><span class="nw">${t}</span><em>${c}</em></button>`).join('')}</div>
      <div><div class="cap">레벨 구간 (엘리멘탈레벨)</div><div class="bands"><button type="button" class="lvb${S.band < 0 ? ' on' : ''}" data-band="-1">전체</button>${z.level.map((b, i) => `<button type="button" class="lvb${i === S.band ? ' on' : ''}" data-band="${i}">${esc(String(b.lv).replace('-', '~'))}</button>`).join('')}</div></div>
      <div class="lst" data-r="list">${listHtml(z, now)}</div>`;
  }
  function mapCard(z, now) {
    const sel = z.nms.find(n => n.fate === S.sel), sync = (D.systems.overview.zones || []).find(x => x.ko === z.ko);
    return `<div class="mbar"><span class="pl wt2 nw">${esc(z.short)}</span>${sync ? `<span class="pl wt2">레벨 맞춤 ${sync.syncCap}</span>` : ''}<span class="pl wt2">지금 ${esc(wAt(z, now))}</span></div>
      <div class="mrow me"><div class="mbox">${mapHtml(z, now)}</div>${sel ? popHtml(z, sel, now) : '<div class="phint">목록이나 지도에서 마물을 누르면 여기에 돌발 · 부르는 몹 · 조건 · 보상 · 기믹이 나와요.</div>'}</div>${legend()}
      <div class="aes">${(z.aetherytes || []).map(a => `<span class="ae1"><i class="sw-ae"></i><b class="nw">${esc(a.ko)}</b>${xy(a.x, a.y)}${a.unlockLv ? pill('', '엘리멘탈레벨 ' + a.unlockLv) : ''}</span>`).join('')}</div>`;
  }
  function stepsHtml(z) {
    const steps = z.steps.slice(), out = [];
    const bi = S.band;
    z.level.forEach((b, i) => {
      const r = z.bands[i], last = i === z.level.length - 1;
      const mine = steps.filter(s => s.lv >= r[0] && (s.lv <= r[1] || last) && !s._u);
      if (bi >= 0 && bi !== i) { mine.forEach(s => (s._u = 1)); return; }
      mine.forEach(s => (s._u = 1));
      const mobs = (b.mobs || []).filter(m => m.ko);
      const show = bi >= 0 ? mobs : mobs.slice(0, 4);
      out.push(`<div class="step"><span class="dot">${r[0]}</span><h4><span class="nw">Lv ${esc(String(b.lv).replace('-', '~'))} 사냥터</span></h4>${b.where && b.where.length ? `<p>${b.where.map(esc).join(' · ')}</p>` : ''}${show.length ? `<div class="mobs">${show.map(m => `<span class="mob"><span class="nw">${esc(m.ko)}</span><em>Lv ${esc(m.lv)}</em>${m.x ? xy(m.x, m.y) : ''}</span>`).join('')}${mobs.length > show.length ? `<span class="pl">외 ${mobs.length - show.length}종</span>` : ''}</div>` : ''}</div>`);
      mine.forEach(s => out.push(`<div class="step"><span class="dot s">${s.lv}</span><h4><span class="nw">이야기 · 엘리멘탈레벨 ${s.lv}</span>${s.xy ? xy(s.xy.x, s.xy.y) : ''}</h4><p>${esc(s.t)}</p>${s.un ? `<p class="un">🔓 ${esc(s.un)}</p>` : ''}${s.tip ? `<p class="tp">💡 ${esc(s.tip)}</p>` : ''}</div>`));
    });
    steps.forEach(s => delete s._u);
    return `${z.levelNote && bi < 0 ? `<p class="note">${esc(z.levelNote)}</p>` : ''}<div class="steps">${out.join('') || '<div class="none">이 구간 자료가 없어요</div>'}</div>${z.storyNote ? `<p class="note">${esc(z.storyNote)}</p>` : ''}`;
  }
  const acc = (id, t, body, open) => `<details class="acc" data-acc="${id}"${open ? ' open' : ''}><summary><span class="nw">${t}</span></summary><div class="bd">${body}</div></details>`;
  const ul = a => a && a.length ? `<ul class="ul">${a.map(x => `<li>${esc(typeof x === 'string' ? x : x.ko || '')}</li>`).join('')}</ul>` : '';
  function knowHtml() {
    const s = D.systems, ov = s.overview, el = s.elements, mg = s.magia, nm = s.notoriousMonsters, lg = D.logos;
    const elT = `<div class="tw"><table class="tb"><thead><tr><th>적 속성</th><th>공격할 때 (판 맞춤)</th><th>맞을 때 (판 맞춤)</th></tr></thead><tbody>${el.table.map(e => `<tr>${['enemy', 'attack', 'defense'].map(k => `<td><span class="ec"><i class="el" style="background:${EL[e[k]] || '#888'}"></i>${esc(e[k])}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const a1 = `<p>${esc(el.ko)} ${esc(el.rule)}</p>${elT}${el.note ? `<p class="note">${esc(el.note)}</p>` : ''}
      <h5>마정반</h5><p>${esc(mg.ko)} ${esc(mg.limits)}</p>${mg.power ? `<p>${esc(mg.power)} ${mg.powerUnverified ? chk : ''}</p>` : ''}${mg.spin ? `<p>${esc(mg.spin)}</p>` : ''}
      ${(mg.slots || []).map(x => `<div class="kv"><span class="pl">${esc(x.n)}번째 칸</span><span>${esc(x.how)}</span></div>`).join('')}
      ${(mg.commands || []).map(c => `<div class="kv"><code>${esc(c.cmd)}</code><span>${esc(c.ko)}</span></div>`).join('')}${mg.tip ? `<p class="tp">💡 ${esc(mg.tip)}</p>` : ''}`;
    const zs = [...new Set(lg.actions.map(a => a.zone).filter(Boolean))];
    const lz = zs.includes(S.lz) ? S.lz : '';
    const acts = lg.actions.filter(a => !lz || a.zone === lz);
    const rate = lg.successRate || {};
    const a2 = `<p>${esc(lg.ko)}</p><ol class="ol">${(lg.flow || []).map(f => `<li>${esc(f)}</li>`).join('')}</ol>
      <div class="rate">${Object.keys(rate).map(k => `<div><i style="height:${rate[k]}%"></i><b>${rate[k]}%</b><small class="nw">기억 ${k}개</small></div>`).join('')}</div>
      <div class="bands lzb"><button type="button" class="lvb${!lz ? ' on' : ''}" data-lz="">전체 ${lg.actions.length}</button>${zs.map(x => `<button type="button" class="lvb${lz === x ? ' on' : ''}" data-lz="${esc(x)}">${esc(x)} ${lg.actions.filter(a => a.zone === x).length}</button>`).join('')}</div>
      <p class="note">조합식은 아직 하나하나 확인하는 중이에요. 「확인 중」 표시가 있는 조합은 게임 안에서 한 번 더 확인해 주세요.</p>
      <div class="acts">${acts.map(a => `<div class="act"><div class="ah"><b class="nw">${esc(a.ko)}</b>${pill(a.unlimited ? 'ok' : '', a.unlimited ? '횟수 제한 없음' : a.maxUses ? a.maxUses + '회' : '')}${a.zone ? pill('', a.zone) : ''}</div>
        ${a.jobs ? `<div class="aj">${esc(a.jobs)}</div>` : ''}<div class="ae2">${esc(a.effect || '')}</div>
        ${(a.recipes || []).length ? `<div class="rc">${a.recipes.map(r => `<span class="rcp">${(r.mnemes || []).map(m => `<span class="mn1">${esc(m.ko)}</span>`).join('<i>+</i>')}</span>`).join('<em>또는</em>')}${a.recipesUnverified ? chk : ''}</div>` : ''}</div>`).join('')}</div>`;
    const bunny = s.bunny ? `<h5>행운토끼</h5><p>${esc(s.bunny.ko)}</p>${ul(s.bunny.rules)}` : '';
    const cl = nm.call, how = cl ? `<h5>부르는 순서</h5><ol class="ol">${cl.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol><h5>몇 마리나 잡나요</h5>${cl.count.map(([k, v]) => `<div class="kv"><span class="pl">${esc(k)}</span><b class="nw">${esc(v)}</b></div>`).join('')}<p class="note">${esc(cl.note)}</p><p class="tp">💡 ${esc(cl.log)}</p><h5>지켜 주세요</h5>${ul(cl.manners)}` : '';
    const a3 = `<p>${esc(nm.ko)}</p>${ul(nm.rules)}${how}${nm.pullTime ? `<p class="tp">💡 ${esc(nm.pullTime)}</p>` : ''}${bunny}`;
    const ent = ov.entry || {}, uq = ov.unlockQuest || {};
    const a4 = `<div class="kv"><span class="pl ac">시작 퀘스트</span><span><b class="nw">「${esc(uq.ko)}」</b> · ${esc(uq.place)} ${esc(uq.npc)} ${xy(uq.x, uq.y)} — ${esc(uq.req || '')}</span></div>
      <div class="kv"><span class="pl ac">들어가기</span><span>${esc(ent.place)} <b class="nw">${esc(ent.npc)}</b> ${xy(ent.x, ent.y)} — ${esc(ent.note || '')}</span></div>
      ${[ov.echo, ov.jobChange, ov.mounts, s.elementalLevel && s.elementalLevel.ko, s.elementalLevel && s.elementalLevel.aggro, D.systems.common && D.systems.common.koPenalty].filter(Boolean).map(t => `<p>${esc(t)}</p>`).join('')}
      <h5>처음 가는 분께</h5>${ul(D.tips || [])}`;
    const a5 = `<div class="items">${(D.items || []).map(i => `<div class="itm"><div class="ah"><b class="nw">${esc(i.ko)}</b>${i.untradable ? pill('', '거래 불가') : pill('ok', '거래 가능')}</div>${i.use ? `<div class="ae2"><b>쓰는 곳</b> ${esc(i.use)}</div>` : ''}${i.where ? `<div class="ae2"><b>얻는 곳</b> ${esc(i.where)}</div>` : ''}${(i.exchange || []).map(x => `<div class="ae2">🔁 <b class="nw">${esc(x.npc)}</b> <span class="nw">${esc(x.zone || '')}</span> ${xy(x.x, x.y)} ${esc(x.rate || '')}${x.rateUnverified ? chk : ''}</div>`).join('')}</div>`).join('')}</div>`;
    const kinds = [...new Set((D.rewards || []).map(r => r.kind))];
    const a6 = kinds.map(k => `<h5>${esc(k)}</h5><div class="rws">${D.rewards.filter(r => r.kind === k).map(r => `<div class="rw1"><b class="nw">${esc(r.ko)}</b><span>${esc(r.how || '')}</span></div>`).join('')}</div>`).join('');
    return acc('el', '🔮 속성 · 마정반', a1, true) + acc('lg', '🧩 로고스 기술', a2) + acc('nm', '👑 악명 높은 마물 부르는 법', a3) + acc('nw', '🌱 처음 가는 분께', a4) + acc('it', '💎 아이템 · 교환', a5) + acc('rw', '🎁 보상', a6);
  }
  /* ---------- 무기고 (field-ba.js) — 탭을 처음 열 때만 받아 옴 ---------- */
  let baP = null;
  function bax() {
    const el = root && root.querySelector('[data-bax]'); if (!el) return;
    if (window.JamFieldBa) { window.JamFieldBa.mount(el, { S: () => S, save: () => save(), slide, esc, BASE, VER, MAPURL, ovni: () => { S.arm = 0; S.box = 0; S.z = D.zones.findIndex(z => z.key === 'hydatos'); S.sel = 1424; S.band = -1; S.q = ''; aimF = true; save(); draw(); aim(); } }); return; }
    if (!baP) baP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + 'field-ba.js?v=' + VER; s.onload = () => (window.JamFieldBa ? ok() : no()); s.onerror = () => { s.remove(); no(); }; document.head.appendChild(s); })
      .then(() => bax()).catch(() => { baP = null; const e = root && root.querySelector('[data-bax] .none'); if (e) e.innerHTML = '무기고 화면을 못 받았어요 <button type="button" class="bt gh" data-ddre>다시 받기</button>'; });
  }
  /* ---------- 상자 확률 (field-box.js) — 에우레카 · 보즈야 · 초승달 탭이 같이 씀 ---------- */
  let bxP = null;
  function boxx() {
    const el = root && root.querySelector('[data-bxx]'); if (!el) return;
    if (window.JamFieldBox) { window.JamFieldBox.mount(el, el.dataset.bxx, { S: () => S, save: () => save(), esc, BASE, VER }); return; }
    if (!bxP) bxP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + 'field-box.js?v=' + VER; s.onload = () => (window.JamFieldBox ? ok() : no()); s.onerror = () => { s.remove(); no(); }; document.head.appendChild(s); })
      .then(() => boxx()).catch(() => { bxP = null; const e = root && root.querySelector('[data-bxx] .none'); if (e) e.innerHTML = '상자 확률 화면을 못 받았어요 <button type="button" class="bt gh" data-ddre>다시 받기</button>'; });
  }
  function eureka(now) {
    if (!D) return '<div class="card"><div class="none">에우레카 자료 받는 중…</div></div>';
    const z = zone();
    // 에우레카 오르토스 = 딥던전이지만 에우레카 쪽에 둠 (S.eo)
    const top = `<div class="lecbar"><div><b class="nw">🌀 에우레카가 처음이라면</b><span class="sub">10부 54장 · 그림을 넘기면서 하나씩 따라가는 첫 여행</span></div><button type="button" class="lecgo" data-lec>📖 강의 시작</button></div>
      <div class="zbar" role="tablist">${D.zones.map((x, i) => `<button type="button" role="tab" aria-selected="${!S.eo && !S.arm && !S.box && i === (S.z | 0)}" class="zt${!S.eo && !S.arm && !S.box && i === (S.z | 0) ? ' on' : ''}" data-z="${i}"><span class="nw">${esc(x.short)}</span><i>Lv ${x.lv[0]}–${x.lv[1]}</i></button>`).join('')}<button type="button" role="tab" aria-selected="${!S.eo && !!S.arm}" class="zt${!S.eo && S.arm ? ' on' : ''}" data-arm><span class="nw">무기고</span><i>Lv 60</i></button><button type="button" role="tab" aria-selected="${!!S.eo}" class="zt${S.eo ? ' on' : ''}" data-zeo><span class="nw">오르토스</span><i>Lv 81–90</i></button><button type="button" role="tab" aria-selected="${!S.eo && !!S.box}" class="zt${!S.eo && S.box ? ' on' : ''}" data-boxx><span class="nw">상자 확률</span></button></div>`;
    if (S.eo) return top + DDX;
    if (S.box && !S.eo) return top + '<div data-bxx="eu"><div class="card"><div class="none">상자 확률 화면 받는 중…</div></div></div>';
    if (S.arm) return top + '<div data-bax><div class="card"><div class="none">무기고 화면 받는 중…</div></div></div>';
    return top + `
      <div class="card now" data-r="strip">${strip(z, now)}</div>
      <div class="grid"><div class="card side">${sideHtml(z, now)}</div><div class="card mapc" data-r="map">${mapCard(z, now)}</div></div>
      <div class="row2"><div class="card"><h3 class="nw h3l">📈 이 구간에서 할 일<button type="button" class="lecz" data-lec="${[12, 34, 37, 38][S.z | 0] || 12}">📖 이 섬 처음 순서</button></h3>${stepsHtml(z)}</div><div class="card"><h3 class="nw">📘 알아 두기</h3>${knowHtml()}</div></div>`;
  }

  /* ---------- 📖 입문 강의 PPT (54장) — field-eudeck.js 를 누를 때만 받아 옴 · start: 처음 열 장 ---------- */
  let dkP = null;
  function deckJs() {
    if (window.JamEuDeck) return Promise.resolve();
    return dkP || (dkP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + 'field-eudeck.js?v=' + VER; s.onload = () => (window.JamEuDeck ? ok() : no(new Error('강의를 못 열었어요'))); s.onerror = () => { s.remove(); no(new Error('강의를 못 받았어요')); }; document.head.appendChild(s); }).catch(e => { dkP = null; throw e; }));
  }
  function lecture(btn) {
    if (!D || document.querySelector('.jlec') || !can('field.eureka')) return;
    const start = +btn.dataset.lec || 1, z = D.zones[0], t0 = btn.textContent;
    if (!window.JamEuDeck) btn.textContent = '강의 여는 중…';
    deckJs().then(() => { btn.textContent = t0; window.JamEuDeck.open({ base: BASE, start, wx: { at: ms => wAt(z, ms), etH, etM, isNight }, go: () => { try { sessionStorage.setItem('jamkeon.quest.go', 'eureka'); } catch (e) {} if (window.JamHub) window.JamHub.go('quest'); } }); })
      .catch(e => { btn.textContent = '못 받았어요 · 다시 누르기'; console.warn(e); });
  }
  // 📖 딥던전 소개 PPT — field-ddeck.js (틀) + field-dd-<키>.js 를 누를 때만 받아 옴
  let ddkP = null;
  function ddLecture(btn) {
    const k = btn.dataset.ddlec, t0 = btn.t0 || (btn.t0 = btn.innerHTML);
    if (ddkP || document.querySelector('.jlec') || !can(k === 'eo' ? 'field.eureka' : 'field.dd')) return;
    btn.textContent = '소개 여는 중…';
    ddkP = (window.JamDDeck ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + 'field-ddeck.js?v=' + VER; s.onload = () => (window.JamDDeck ? ok() : no(new Error('소개를 못 열었어요'))); s.onerror = () => { s.remove(); no(new Error('소개를 못 받았어요')); }; document.head.appendChild(s); }))
      .then(() => window.JamDDeck.open(k, { base: BASE, ver: VER })).then(() => { btn.innerHTML = t0; }).catch(e => { btn.textContent = '못 받았어요 · 다시 누르기'; console.warn(e); }).then(() => { ddkP = null; });
  }
  /* ---------- 보즈야 (field-bz.js) · 초승달 (field-cr.js) — 탭을 처음 열 때만 받아 옴 ---------- */
  let BZ = null, CR = null; const xP = {}, xE = {};
  const extCtx = () => ({ S: () => S, root: () => root, save: () => save(), draw, wire: () => { wireMap(); placePop(); slide(root, '.ptb', '.ptn.on'); }, peHtml, miIc, eul, fmt, slide: () => { slide(root, '.zbar', '.zt.on'); slide(root, '.bands', '.lvb.on'); slide(root, '.ptb', '.ptn.on'); }, patch, esc, pill, xy, pct, at, acc, stat, stPill, wAt, etH, etM, isNight, hm, can, P, BASE, VER, MAPURL });
  function ext(k, now) {
    const M = k === 'bz' ? BZ : CR, nm = k === 'bz' ? '보즈야' : '초승달', G = k === 'bz' ? 'JamFieldBz' : 'JamFieldCr';
    if (M) return M.html(now);
    if (!xP[k]) {
      xE[k] = '';
      xP[k] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + 'field-' + k + '.js?v=' + VER; s.onload = () => (window[G] ? ok() : no()); s.onerror = () => { s.remove(); no(); }; document.head.appendChild(s); })
        .then(() => { if (k === 'bz') BZ = window[G]; else CR = window[G]; window[G].init(extCtx()); draw(); })
        .catch(() => { xP[k] = null; xE[k] = nm + ' 화면을 못 받았어요'; if (root && S.tab === k) draw(); });
    }
    return `<div class="card"><div class="none">${xE[k] ? xE[k] + ` <button type="button" class="bt gh" data-ft="${k}">다시 받기</button>` : nm + ' 화면 받는 중…'}</div></div>`;
  }
  /* ---------- 딥던전 · 에우레카 오르토스 (field-dd.js) — 처음 열 때만 받아 옴 ---------- */
  const DDX = '<div data-ddx><div class="card"><div class="none">딥던전 화면 받는 중…</div></div></div>';
  let ddP = null;
  function ddx(fresh) {
    const el = root && root.querySelector('[data-ddx]'); if (!el) return;
    if (window.JamFieldDd) { window.JamFieldDd.mount(el, { eo: S.tab === 'eureka', fresh, S: () => S, save: () => save(), BASE, VER, MAPURL }); return; }
    if (!ddP) ddP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + 'field-dd.js?v=' + VER; s.onload = () => (window.JamFieldDd ? ok() : no()); s.onerror = () => { s.remove(); no(); }; document.head.appendChild(s); })
      .then(() => ddx(fresh)).catch(() => { ddP = null; const e = root && root.querySelector('[data-ddx] .none'); if (e) e.innerHTML = '딥던전 화면을 못 받았어요 <button type="button" class="bt gh" data-ddre>다시 받기</button>'; });
  }
  // 다른 화면에서 바로 오기
  let aimF = false; // 통합검색에서 고른 돌발: 그려진 뒤 그 줄로
  const aim = () => { if (!aimF || !D || !root) return; aimF = false; const e = root.querySelector('.it.sel') || root.querySelector('.mapc'); if (e && window.JamHub) window.JamHub.flash(e); };
  function openAt() {
    const o = window.JamOpenAt; if (!root || !o || o.k !== 'field') return false;
    if (o.tab === 'bz' || o.tab === 'cr') { S.tab = o.tab; if (!S[o.tab] || typeof S[o.tab] !== 'object') S[o.tab] = {}; S[o.tab].bx = o.box ? 1 : 0; if (o.box) window.JamOpenAt = null; save(); return true; } // 어느 마물 · 기술인지는 field-bz.js · field-cr.js 가 읽고 비움
    window.JamOpenAt = null;
    if (o.tab === 'dd' || o.dd) { const k = ['potd', 'hoh', 'eo', 'pt'].includes(o.dd) ? o.dd : S.dk; if (k === 'eo') { S.tab = 'eureka'; S.eo = 1; } else { S.tab = 'dd'; S.dk = k; } if (o.floor != null) S.df[k] = Math.max(0, o.floor | 0); }
    else if (TABS.some(t => t[0] === o.tab)) { S.tab = o.tab; if (o.tab === 'eureka') { S.eo = 0; S.box = o.box ? 1 : 0; S.arm = o.arm ? 1 : 0; if (o.arm) S.as = o.as | 0; if (o.z != null) { S.z = +o.z; S.band = -1; S.q = ''; S.sel = +o.fate || 0; aimF = !!o.fate; } } }
    save(); return true;
  }
  function onOpenAt() { if (openAt()) { draw(true); if (host) host.scrollTop = 0; aim(); } }
  function tabs() { return TABS.filter(t => can('field.' + t[0])); }
  const TB = (T, no) => `<div class="tabs">${T.map(t => `<button type="button" class="tab${S.tab === t[0] ? ' on' : ''}" data-ft="${t[0]}">${no ? '' : t[1] + ' '}${esc(t[2])}</button>`).join('')}</div>`;
  function draw(fresh) {
    if (!root) return;
    const T = tabs(); if (!T.length) { root.innerHTML = '<div class="jfd"><h1 class="nw">특수필드</h1><div class="card"><div class="none">지금 볼 수 있는 탭이 없어요.</div></div></div>'; return; }
    if (!T.some(t => t[0] === S.tab)) S.tab = (T.find(t => !t[3]) || T[0])[0];
    const now = Date.now();
    const body = S.tab === 'eureka' ? eureka(now) : S.tab === 'dd' ? DDX : ext(S.tab, now);
    const y = host ? host.scrollTop : 0, wy = window.scrollY;
    const open = [...root.querySelectorAll('details.acc')].reduce((o, d) => (o[d.dataset.acc] = d.open, o), {});
    root.innerHTML = `<div class="jfd">${S.tab === 'dd' ? `<div class="top2"><h1 class="nw">특수필드</h1>${TB(T, 1)}<button type="button" class="intro" data-ddlec="${esc(S.dk)}"><svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.6v10.8c0 .5.6.8 1 .5l8-5.4a.6.6 0 0 0 0-1L5 2.1c-.4-.3-1 0-1 .5z" fill="currentColor"/></svg>처음이라면 · 소개 보기</button></div>` : `<div class="hd"><div><h1 class="nw">특수필드</h1><p class="lead">딥던전 · 에우레카 · 보즈야 · 초승달 섬을 한곳에서 봐요. 지금 날씨로 나올 수 있는 마물, 지도 위치, 레벨 구간마다 할 일을 정리했어요.</p></div><span class="pl sv"></span></div>
      ${TB(T)}`}${body}</div>`;
    ddx(fresh === true); if (window.JamFieldBa) window.JamFieldBa.off(); bax(); boxx();
    for (const k in open) { const d = root.querySelector(`details.acc[data-acc="${k}"]`); if (d) d.open = open[k]; }
    badge(); if (host) host.scrollTop = y; window.scrollTo(0, wy);
    wireMap(); placePop();
    slide(root, '.tabs', '.tab.on'); slide(root, '.zbar', '.zt.on'); slide(root, '.bands', '.lvb.on'); slide(root, '.ptb', '.ptn.on');
    const xm = S.tab === 'bz' ? BZ : S.tab === 'cr' ? CR : null; if (xm && window.JamOpenAt && xm.openAt) xm.openAt();
  }
  // 1분마다 시계 · 날씨 · 목록 · 지도만 다시 (검색칸 · 펼친 칸은 그대로)
  // 바뀐 곳만 고침 (지도 그림을 다시 받지 않아 깜빡이지 않음 · 확대 상태 · 스크롤 그대로)
  //   지도 · 말풍선 style 은 건드리지 않음 (목록의 점 색 같은 것은 새로 맞춤 — 안 그러면 순서가 바뀔 때 앞 마물 색이 남음 · 확대 · 이름표 · 말풍선 위치를 스크립트가 잡음) · 확대 버튼(pz-*)은 남김 (확대 중인 지도 틀도 pz-on 이라 data-pz 가 있으면 틀로 봄 — 안 그러면 지도가 하나 더 붙음)
  const PZK = /^pz-/;
  function morph(a, b, top) {
    if (a.nodeType === 3) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    if (!top) {
      for (const at of [...a.attributes]) if (at.name !== 'style' && at.name !== 'class' && !b.hasAttribute(at.name)) a.removeAttribute(at.name);
      if (!b.hasAttribute('class') && a.hasAttribute('class')) { const keep = [...a.classList].filter(c => PZK.test(c) || c === 'ok').join(' '); if (keep) a.setAttribute('class', keep); else a.removeAttribute('class'); }
      for (const at of [...b.attributes]) {
        if (at.name === 'style') { if (!a.hasAttribute('style') || (a.getAttribute('style') !== at.value && !a.closest('.map,.pop,.sld'))) a.setAttribute('style', at.value); continue; }
        if (at.name === 'class') { const keep = [...a.classList].filter(c => PZK.test(c) || c === 'ok'); const v = [...new Set(at.value.split(/\s+/).filter(Boolean).concat(keep))].join(' '); if (a.getAttribute('class') !== v) a.setAttribute('class', v); continue; }
        if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
      }
    }
    const A = [...a.childNodes].filter(n => !(n.nodeType === 1 && !n.hasAttribute('data-pz') && [...n.classList].some(c => PZK.test(c))) && n.nodeType !== 8), B = [...b.childNodes].filter(n => n.nodeType !== 8);
    for (let i = 0; i < B.length; i++) {
      const x = A[i], y = B[i];
      if (!x) { a.appendChild(y.cloneNode(true)); continue; }
      if (x.nodeType !== y.nodeType || (x.nodeType === 1 && (x.tagName !== y.tagName || (x.tagName === 'IMG' && x.getAttribute('src') !== y.getAttribute('src'))))) { a.replaceChild(y.cloneNode(true), x); continue; }
      if (x.nodeType === 1 && x.outerHTML === y.outerHTML) continue;
      if (x.nodeType === 1 && y.classList.contains('mk') && (x.classList[1] !== y.classList[1] || x.style.left !== y.style.left || x.style.top !== y.style.top)) { a.replaceChild(y.cloneNode(true), x); continue; } // 지도 표시: 다른 자리 것이면 통째로 바꿈 (안 그러면 앞 마물 자리에 글자만 바뀜)
      morph(x, y);
    }
    for (let i = B.length; i < A.length; i++) A[i].remove();
  }
  function patch(el, html) { const t = document.createElement(el.tagName); t.innerHTML = html; morph(el, t, true); }
  function tick() {
    const xm = S && (S.tab === 'bz' ? BZ : S.tab === 'cr' ? CR : null); if (root && xm) { xm.tick(Date.now()); return; }
    if (!root || !D || S.tab !== 'eureka') return;
    const z = zone(), now = Date.now(); prune(S.done);
    const st = root.querySelector('[data-r="strip"]'); if (st) patch(st, strip(z, now));
    const ls = root.querySelector('[data-r="list"]'); if (ls) { patch(ls, listHtml(z, now)); const cr = ls.querySelector('.cer'); if (cr) cr.value = cr.getAttribute('value'); }
    const mp = root.querySelector('[data-r="map"]'); if (mp) { const p = mp.querySelector('.pop'), sc = p ? p.scrollTop : 0; patch(mp, mapCard(z, now)); const p2 = mp.querySelector('.pop'); if (p2) p2.scrollTop = sc; wireMap(); placePop(); slide(root, '.ptb', '.ptn.on'); }
  }
  function redrawPart() { // 목록 · 지도만 (검색 입력 중)
    const z = zone(), now = Date.now();
    const ls = root.querySelector('[data-r="list"]'); if (ls) ls.innerHTML = listHtml(z, now);
  }

  /* ---------- 동작 ---------- */
  function onClick(e) {
    const lb = e.target.closest('[data-lec]'); if (lb) { lecture(lb); return; }
    const dl = e.target.closest('[data-ddlec]'); if (dl) { ddLecture(dl); return; }
    const b = e.target.closest('button,[data-sel]'); if (!b || !root.contains(b)) return;
    const d = b.dataset;
    if (d.ft) { S.tab = d.ft; save(); draw(); return; }
    if (S.tab === 'bz' && BZ && BZ.click(b, e)) return;
    if (S.tab === 'cr' && CR && CR.click(b, e)) return;
    if (d.ddre != null) { draw(); return; }
    if (d.arm != null) { S.arm = 1; S.eo = 0; S.box = 0; S.sel = 0; save(); draw(); return; }
    if (d.boxx != null) { S.box = 1; S.arm = 0; S.eo = 0; S.sel = 0; save(); draw(); return; }
    if (d.zeo != null) { S.eo = 1; S.arm = 0; S.box = 0; S.sel = 0; save(); draw(); return; }
    if (d.z != null) { ED = null; S.eo = 0; S.arm = 0; S.box = 0; S.z = +d.z; S.sel = 0; S.band = -1; S.q = ''; save(); draw(); return; }
    if (d.ce) { setAgo(ED.id, agoMin(ED.id) + +d.ce); return; }
    if (d.ceo != null || d.cdt) { ED = null; if (d.cdt) edOpen(+d.cdt); const y = host ? host.scrollTop : 0; tick(); if (host) host.scrollTop = y; return; }
    if (d.cdx != null) { ED = null; zone().nms.forEach(n => delete S.done[n.fate]); save(true); const y = host ? host.scrollTop : 0; tick(); if (host) host.scrollTop = y; return; }
    if (d.done) { const k = +d.done; if (S.done[k] && Date.now() - S.done[k] < CD) { delete S.done[k]; if (ED && ED.id === k) ED = null; } else { ED = null; S.done[k] = Date.now(); } save(true); const y = host ? host.scrollTop : 0; tick(); if (host) host.scrollTop = y; return; }
    if (d.sel) { const k = +d.sel; S.sel = S.sel === k && b.classList.contains('nm') ? 0 : k; save(); tick();
      if (S.sel && b.classList.contains('ib')) { const mc = root.querySelector('.jfd .mapc'), r = mc && mc.getBoundingClientRect(); if (r && (r.top < 0 || r.top > innerHeight * .5) && getComputedStyle(root.querySelector('.jfd .grid')).gridTemplateColumns.split(' ').length < 2) mc.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      return; }
    if (d.pt != null) { S.pt = +d.pt; save(); const p = b.closest('.pop'), h = p && p.querySelector('.ptw'), top = h ? h.offsetTop : 0; if (p) p.scrollTop = Math.min(p.scrollTop, top); tick(); const bd = root.querySelector('.jfd .pbd'); if (bd) { bd.classList.remove('go'); void bd.offsetWidth; bd.classList.add('go'); } return; }
    if (d.close != null) { S.sel = 0; save(); tick(); return; }
    if (d.lay) { S.L[d.lay] = S.L[d.lay] ? 0 : 1; save(); const y = host ? host.scrollTop : 0; const sd = root.querySelector('.jfd .side'); if (sd) { sd.innerHTML = sideHtml(zone(), Date.now()); } tick(); if (host) host.scrollTop = y; return; }
    if (d.band != null) { S.band = +d.band; save(); draw(); return; }
    if (d.ord) { S.ord = d.ord; save(); redrawPart(); return; }
    if (d.lz != null) { S.lz = d.lz; save(); draw(); return; }
  }
  function onInput(e) {
    const t = e.target; if (t.dataset && t.dataset.cer) { setAgo(+t.dataset.cer, +t.value); return; }
    if (!t.classList || !t.classList.contains('srch')) return;
    if (S.tab === 'bz' && BZ && BZ.input(t)) return;
    if (S.tab === 'cr' && CR && CR.input(t)) return;
    S.q = t.value; redrawPart();
  }
  function onResize() { clearTimeout(popT); popT = setTimeout(() => { fixLabels(); placePop(); }, 120); }

  /* ---------- CSS ---------- */
  const F = '"Pretendard Variable",Pretendard,system-ui,sans-serif';
  const DARK = '--bg:#17151f;--card:rgba(32,30,42,.88);--ln:rgba(255,255,255,.09);--tx:#eceaf3;--sub:#a09cb0;--in:#25232f;--soft:#2f2c3a;--acb:#2f2850;--act:#c4b5ff;--okb:#183a2b;--okt:#7fdcae;--wb:#3a3120;--wt:#f0d79a;--warnb:#3d261d;--warn:#ffab8a;--badb:#3d1f22;--bad:#ff9b9b';
  const CSS = `
.jfd-host{--bg:#f4f2f8;--card:rgba(255,255,255,.86);--ln:rgba(40,30,80,.09);--tx:#1d1a2b;--sub:#6b6781;--ac:#6d4fe0;--acb:#ece6ff;--act:#5536c9;--ok:#16a36a;--okb:#e3f6ec;--okt:#137a4c;--wb:#fff3d1;--wt:#8f6500;--in:#fff;--soft:#f1eff6;--warnb:#ffeadf;--warn:#c9572f;--badb:#fde8e8;--bad:#b42318;--e-fire:#d9483b;--e-ice:#2f9fd0;--e-wind:#2e9e6a;--e-earth:#a7792b;--e-bolt:#8b55d9;--e-water:#2f6fdb;
  background:radial-gradient(60% 40% at 0% 0%,rgba(109,79,224,.12),transparent 70%),radial-gradient(50% 40% at 100% 5%,rgba(47,159,208,.10),transparent 70%),var(--bg)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .jfd-host{${DARK}}}
:root[data-theme="dark"] .jfd-host{${DARK}}
.jfd{max-width:1400px;margin:0 auto;padding:28px 0 80px;color:var(--tx);font:14px/22px ${F};-webkit-font-smoothing:antialiased}
.jfd *{box-sizing:border-box}
.jfd .nw{white-space:nowrap;word-break:keep-all}.jfd .ka,.jfd p,.jfd li{word-break:keep-all}.jfd .sub{color:var(--sub)}
.jfd .hd{display:flex;align-items:flex-start;justify-content:space-between;gap:10px 16px;flex-wrap:wrap}
.jfd h1{font-size:40px;margin:4px 0 2px;letter-spacing:-.02em;font-family:${F};font-weight:800;line-height:1.15}
.jfd .lead{color:var(--sub);margin:0 0 16px;font-size:14px;max-width:720px}
.jfd .pl,.jfd .tab,.jfd .zt,.jfd .bt,.jfd .xy,.jfd .lvb,.jfd .ord button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;line-height:1;white-space:nowrap;word-break:keep-all;flex:none;font-family:${F}}.jfd .pl.pl,.jfd .lvb.lvb,.jfd .lvn.lvn{padding-top:0;padding-bottom:0}.jfd .ord.ord button{height:24px;line-height:24px;padding:0 8px}@media(max-resolution:.85dppx){.jfd .pl.pl,.jfd .lvb.lvb,.jfd .lvn.lvn,.jfd .ord.ord button{padding-top:0}}.jfd .xy.xy{padding-top:1.5px;padding-bottom:0}.jfd .pl.pl{line-height:22px}.jfd .pl.ck2.ck2{line-height:18px}.jfd .pl.sv.sv{line-height:28px}.jfd .xy.xy{line-height:20px}.jfd .lvb.lvb{line-height:28px}.jfd .lvn.lvn{line-height:22px;padding-top:.5px}
.jfd .pl{height:22px;line-height:22px;padding:0 9px;border-radius:999px;font-size:11.5px;font-weight:700;background:var(--soft);color:var(--sub)}
.jfd .lecbar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;padding:14px 16px;border-radius:16px;background:linear-gradient(135deg,#1b2444,#3a2a78);color:#fff}.jfd .lecbar>div{display:flex;flex-direction:column;gap:4px;min-width:0}.jfd .lecbar .sub{word-break:keep-all}.jfd .lecbar b{font-size:15px}.jfd .lecbar .sub{font-size:12.5px;color:#c9cfe6}.jfd .h3l{display:flex;align-items:center;justify-content:space-between;gap:10px}.jfd .lecz{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:30px;line-height:30px;padding:0 13px;border-radius:999px;background:var(--acb);color:var(--act);font-size:12.5px;font-weight:800;white-space:nowrap;flex:none}.jfd .lecz:hover{filter:brightness(1.06)}.jfd .lecz:focus-visible{outline:2px solid var(--act);outline-offset:2px}.jfd .lecgo{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:38px;line-height:38px;padding:0 18px;border-radius:999px;background:#7dd3fc;color:#0f1426;font-weight:800;font-size:14px;white-space:nowrap;flex:none;transition:transform .15s}.jfd .lecgo:hover{transform:translateY(-1px)}.jfd .lecgo:focus-visible{outline:2px solid #fff;outline-offset:2px}
.jfd .pl.ok{background:var(--okb);color:var(--okt)}.jfd .pl.wx{background:var(--wb);color:var(--wt)}.jfd .pl.ac{background:var(--acb);color:var(--act)}.jfd .pl.warn{background:var(--warnb);color:var(--warn)}
.jfd .pl.ck2{height:18px;line-height:18px;padding:1px 6px 0;font-size:10.5px;background:transparent;box-shadow:inset 0 0 0 1px var(--ln);color:var(--sub);margin-left:6px;font-weight:600}
.jfd .pl.sv{height:28px;line-height:28px;padding:1px 12px 0;font-size:12px;margin-top:14px}.jfd .pl.sv.on{background:var(--okb);color:var(--okt)}.jfd .pl.sv.bad{background:var(--badb);color:var(--bad)}
.jfd .xy{height:20px;line-height:20px;padding:0 7px;border-radius:6px;background:var(--soft);color:var(--sub);font-size:11px;font-weight:700;font-variant-numeric:tabular-nums}
.jfd .tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
.jfd .tab{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;white-space:nowrap;line-height:1;height:36px;padding:1.5px 16px 0;border-radius:999px;background:var(--in);border:1px solid var(--ln);font:700 14px/1 ${F};color:var(--tx);gap:6px}
.jfd .tab.on{background:var(--tx);color:var(--bg);border-color:var(--tx)}.jfd .tab small{font-size:11px;font-weight:600;opacity:.65}
.jfd .zbar{display:flex;gap:2px;padding:3px;border-radius:13px;background:var(--soft);margin-bottom:14px;max-width:100%;overflow-x:auto;width:max-content}
.jfd .zt{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;white-space:nowrap;line-height:1;height:34px;padding:1.5px 13px 0;border-radius:10px;font:700 13.5px/1 ${F};color:var(--sub);gap:6px}
.jfd .zt.on{background:var(--in);color:var(--tx);box-shadow:0 1px 0 var(--ln),0 4px 14px rgba(40,30,80,.08)}.jfd .zt i{font-style:normal;font-size:11px;font-weight:600;opacity:.75}
.jfd .bt{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;white-space:nowrap;line-height:1;height:32px;padding:1.5px 14px 0;border-radius:999px;background:var(--tx);color:var(--bg);font:700 12.5px/1 ${F}}
.jfd .bt.gh{background:var(--in);color:var(--tx);box-shadow:inset 0 0 0 1px var(--ln)}
.jfd .card{background:var(--card);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid var(--in);border-radius:22px;box-shadow:0 10px 30px rgba(40,30,80,.07);padding:18px;min-width:0}
.jfd .card h3{margin:0 0 10px;font-size:16px;display:flex;align-items:center;gap:8px}
.jfd .card p{margin:6px 0 0;color:var(--sub);font-size:13px;line-height:20px}
.jfd .none{color:var(--sub);font-size:13px;padding:8px 0}
.jfd .el{width:10px;height:10px;border-radius:50%;display:inline-block;flex:none}
/* 지금 띠 */
.jfd .now{display:flex;align-items:center;gap:12px 22px;margin-bottom:16px;flex-wrap:wrap}
.jfd .clk{display:flex;align-items:center;gap:10px;flex:none}
.jfd .cl{display:flex;flex-direction:column;line-height:1.1}.jfd .cl b{font-size:30px;letter-spacing:-.02em;font-variant-numeric:tabular-nums}.jfd .cl span{font-size:11.5px;color:var(--sub);font-weight:600}
.jfd .wbox{flex:1;min-width:0}.jfd .wt{display:flex;gap:4px 10px;align-items:baseline;flex-wrap:wrap;margin-bottom:6px}.jfd .wt b{font-size:13.5px}.jfd .wt span{font-size:11.5px;color:var(--sub)}
.jfd .wl{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:6px}
.jfd .wc{border-radius:12px;background:var(--in);border:1px solid var(--ln);padding:7px 4px;text-align:center;min-width:0}
.jfd .wc.cur{border:2px solid var(--ac);padding:6px 3px}.jfd .wc b{display:block;font-size:12.5px;overflow:hidden;text-overflow:clip}.jfd .wc small{display:block;font-size:11px;color:var(--sub);font-variant-numeric:tabular-nums}
/* 목록 + 지도 */
.jfd .grid{display:grid;grid-template-columns:360px minmax(0,1fr);gap:16px;align-items:start}
.jfd .side{padding:14px;display:flex;flex-direction:column;gap:12px}
.jfd .srch{height:38px;border-radius:12px;border:1px solid var(--ln);background:var(--in);padding:0 12px;font:500 13.5px ${F};color:var(--tx);width:100%;outline:0}
.jfd .srch:focus{border-color:var(--ac)}
.jfd .lays{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.jfd .lay{all:unset;cursor:pointer;box-sizing:border-box;display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:12px;background:var(--in);border:1px solid var(--ln);font:700 13px/1.2 ${F};color:var(--tx);min-width:0}
.jfd .lay em{margin-left:auto;font-style:normal;color:var(--sub);font-size:12px;font-weight:600}.jfd .lay.off{opacity:.55}
.jfd .ck{all:unset;cursor:pointer;width:22px;height:22px;border-radius:7px;border:2px solid var(--ln);display:inline-flex;align-items:center;justify-content:center;flex:none;box-sizing:border-box;background:var(--in);color:#fff;font:900 12px/1 ${F};padding:0 0 .5px}
.jfd .ck.on{background:var(--ok);border-color:var(--ok)}
.jfd .cap{font-size:12px;font-weight:700;color:var(--sub);margin-bottom:6px}
.jfd .bands{display:flex;gap:6px;flex-wrap:wrap}
.jfd .lvb{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:28px;line-height:28px;padding:0 11px;border-radius:9px;background:var(--soft);color:var(--tx);font:700 12.5px/1 ${F};white-space:nowrap}
.jfd .lvb.on{background:var(--ac);color:#fff}
.jfd .tabs,.jfd .zbar,.jfd .bands{position:relative}
.jfd .tabs>.tab,.jfd .zbar>.zt,.jfd .bands>.lvb{position:relative;z-index:1}
.jfd .tabs>.tab.on,.jfd .zbar>.zt.on,.jfd .bands>.lvb.on{background:transparent!important;border-color:transparent!important;box-shadow:none!important}
.jfd .sld{position:absolute;left:0;top:0;z-index:0;pointer-events:none;transition:transform .25s ease,width .25s ease,height .25s ease,opacity .2s}
.jfd .sld-go{animation:jfdSlC .25s ease}@keyframes jfdSlC{from{color:var(--sub)}}
@media(prefers-reduced-motion:reduce){.jfd .sld{transition:none}.jfd .sld-go{animation:none}}
.jfd .tabs>.sld{background:var(--tx)}.jfd .zbar>.sld{background:var(--in);box-shadow:0 1px 0 var(--ln),0 4px 14px rgba(40,30,80,.08)}.jfd .bands>.sld{background:var(--ac)}
.jfd .lh{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-bottom:8px}.jfd .elg{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;padding:0 2px 8px;font-size:12px;color:var(--sub)}.jfd .elg span{display:inline-flex;align-items:center;gap:5px}.jfd .elg span:first-child{font-weight:700}.jfd .lh b{font-size:15px;margin-right:2px}
.jfd .ord{margin-left:auto;display:inline-flex;padding:2px;border-radius:9px;background:var(--soft);gap:2px}
.jfd .ord button{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:24px;padding:2.5px 8px 0;border-radius:7px;font:700 11.5px/1 ${F};color:var(--sub);white-space:nowrap}
.jfd .ord button.on{background:var(--in);color:var(--tx);box-shadow:0 1px 3px rgba(40,30,80,.1)}
.jfd .it{display:flex;align-items:flex-start;gap:8px;padding:8px 4px;border-top:1px solid var(--ln)}
.jfd .it>.ck{margin-top:3px}
.jfd .it.sel{background:var(--acb);border-radius:12px;border-top-color:transparent;padding-left:8px;padding-right:8px}.jfd .it.sel+.it{border-top-color:transparent}
.jfd .it.dim{opacity:.45}.jfd .it.dn .nmn{color:var(--sub)}
.jfd .pl.cd{background:var(--soft);color:var(--tx);font-variant-numeric:tabular-nums}.jfd .cdh{display:flex;align-items:center;gap:8px;min-height:26px;margin:0 0 8px;font-size:12.5px;line-height:20px;color:var(--sub);word-break:keep-all}.jfd .cdh b{color:var(--tx)}
.jfd .it{position:relative}.jfd .it.dn .r1{padding-right:84px}.jfd .it.ed{flex-wrap:wrap}.jfd .it.ed .r1{padding-right:0}
.jfd .cdt{all:unset;cursor:pointer;position:absolute;right:4px;top:9px;height:26px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;padding:1.5px 10px 0;border-radius:999px;border:1px solid var(--ln);background:var(--in);color:var(--sub);font:700 12px/1 ${F};white-space:nowrap}.jfd .cdt:hover{color:var(--tx);border-color:var(--ac)}
.jfd .ced{flex:1 0 100%;box-sizing:border-box;margin:2px 0 4px;padding:12px 14px 10px;border-radius:14px;background:var(--in);border:1.5px solid var(--ac);color:var(--tx)}
.jfd .cet{display:flex;align-items:center;gap:8px;font-size:13px;line-height:20px;color:var(--sub)}.jfd .cet b{font-size:15px;color:var(--act);font-variant-numeric:tabular-nums}.jfd .cet b small{font-size:12px;font-weight:600;color:var(--sub);margin-left:2px}
.jfd .ceo{all:unset;cursor:pointer;margin-left:auto;height:28px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;padding:1.5px 13px 0;border-radius:999px;background:#5a3fd0;color:#fff;font:700 12.5px/1 ${F};white-space:nowrap}.jfd .ceo:hover{background:#4a31bb}
.jfd .ces{display:flex;align-items:center;gap:10px;margin-top:10px}.jfd .ceb{all:unset;cursor:pointer;width:30px;height:30px;border-radius:50%;background:var(--soft);display:inline-flex;align-items:center;justify-content:center;flex:none;font:700 18px/1 ${F};color:var(--tx);box-sizing:border-box;padding-bottom:1px;user-select:none}.jfd .ceb:hover{background:var(--acb)}.jfd .ceb:disabled{opacity:.35;cursor:default}
.jfd .cer{-webkit-appearance:none;appearance:none;flex:1;min-width:0;height:30px;margin:0;background:transparent;cursor:pointer;touch-action:pan-y}
.jfd .cer::-webkit-slider-runnable-track{height:8px;border-radius:4px;background:linear-gradient(90deg,#6d4fe0 var(--v),var(--soft) var(--v))}.jfd .cer::-moz-range-track{height:8px;border-radius:4px;background:linear-gradient(90deg,#6d4fe0 var(--v),var(--soft) var(--v))}
.jfd .cer::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;margin-top:-7px;border-radius:50%;background:#fff;border:3px solid #6d4fe0;box-shadow:0 2px 6px rgba(20,14,50,.3);box-sizing:border-box}.jfd .cer::-moz-range-thumb{width:22px;height:22px;border-radius:50%;background:#fff;border:3px solid #6d4fe0;box-sizing:border-box}
.jfd .cel{display:flex;justify-content:space-between;margin:2px 40px 0;font-size:11px;line-height:16px;color:var(--sub);white-space:nowrap}.jfd .cel span{width:0;display:flex;justify-content:center}
.jfd :is(.cdt,.ceo,.ceb,.cer):focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.jfd .cdx{all:unset;cursor:pointer;margin-left:auto;height:26px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;padding:1.5px 11px 0;border-radius:999px;border:1px solid var(--ln);background:var(--in);color:var(--sub);font:700 12px/1 ${F};white-space:nowrap}.jfd .cdx:hover{color:var(--tx);border-color:var(--ac)}.jfd .cdx:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.jfd .ib{all:unset;cursor:pointer;flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}
.jfd .ib:focus-visible,.jfd .ck:focus-visible,.jfd .lay:focus-visible,.jfd .mk.nm:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.jfd .r1{display:flex;align-items:center;gap:7px;min-width:0;min-height:28px}
.jfd .lvn{width:28px;height:22px;line-height:22px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;border-radius:7px;background:var(--soft);font:800 12px/1 ${F};color:var(--sub);flex:none}
.jfd .nmn{font-weight:700;font-size:14px;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;min-width:0}
.jfd .r2{display:flex;gap:4px;flex-wrap:wrap;padding-left:35px}
/* 지도 */
.jfd .mapc{padding:12px;position:relative}
.jfd .mbar{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}.jfd .pl.wt2{background:var(--in);color:var(--tx);box-shadow:inset 0 0 0 1px var(--ln)}
.jfd .mbox{position:relative;max-width:min(100%,calc(100vh - 150px));min-width:min(100%,560px);margin:0 auto}
.jfd .map{position:relative;width:100%;aspect-ratio:1/1;border-radius:16px;overflow:hidden;background:#cfc6b0;user-select:none}
.jfd .map .ml{position:absolute;inset:0}
.jfd .map img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .3s}.jfd .map.ok img{opacity:1}
.jfd .map .ln{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.jfd .mmsg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);color:#5a5040;font-weight:700;font-size:13px}
.jfd .mk{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;box-sizing:border-box;line-height:1;font-weight:800;white-space:nowrap}
.jfd .mk.ae{width:20px;height:20px;border-radius:5px;transform:translate(-50%,-50%) rotate(45deg);background:#2f6fdb;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);pointer-events:none}
.jfd .mk.nm{all:unset;position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;box-sizing:border-box;cursor:pointer;width:24px;height:24px;border-radius:50%;border:2px solid #fff;color:#fff;font:800 10.5px/1 ${F};padding-top:1.5px;box-shadow:0 2px 6px rgba(0,0,0,.35);z-index:2;transition:transform .15s}
@media(min-resolution:1.9dppx){.jfd .mk.nm{padding-top:.5px}}.jfd .mk.nm:hover{transform:translate(-50%,-50%) scale(1.15)}
.jfd .mk.nm.dim{opacity:.4}.jfd .mk.nm.dn{filter:grayscale(.6) brightness(.9)}
.jfd .mk.nm.live{box-shadow:0 0 0 4px rgba(22,163,106,.6),0 2px 6px rgba(0,0,0,.35)}
.jfd .mk.nm.sel{width:32px;height:32px;font-size:12.5px;outline:3px solid var(--ac);outline-offset:1px;z-index:3;opacity:1}
.jfd .mk.ar{color:#3d3424;font:700 11px/1 ${F};text-shadow:0 0 3px #f3ecd9,0 0 3px #f3ecd9,0 0 3px #f3ecd9;padding-top:1px;pointer-events:none}
.jfd .mk.tr{width:12px;height:12px;border-radius:3px;background:#fff;border:2px solid #333;opacity:.9;pointer-events:none}
.jfd .mk.tr.on{width:16px;height:16px;border-color:var(--ac);border-width:3px;opacity:1;z-index:2}
.jfd .mk.tga{min-width:54px;aspect-ratio:1/1;border-radius:50%;background:rgba(109,79,224,.2);border:2.5px dashed #6d4fe0;box-shadow:0 0 0 2px rgba(255,255,255,.75),inset 0 0 0 2px rgba(255,255,255,.45);pointer-events:none;z-index:1}
.jfd .mk.tgp{width:0;height:0;overflow:visible;pointer-events:none;z-index:4}.jfd .mk.tgp>i{position:absolute;height:0;border-top:3px solid #6d4fe0;margin-top:-1.5px;transform-origin:0 1.5px;filter:drop-shadow(0 0 1.5px #fff)}
.jfd .tgb{position:absolute;left:0;top:0;transform:translate(-50%,-50%);display:flex;align-items:center;gap:8px;box-sizing:border-box;height:50px;padding:4px 13px 4px 5px;border-radius:25px;background:#fff;color:#1d1a2b;border:2.5px solid #6d4fe0;box-shadow:0 6px 16px rgba(20,14,50,.35);white-space:nowrap}
.jfd .map .ml .tgb img{position:static;inset:auto;width:36px;height:36px;border-radius:50%;object-fit:cover;opacity:1;flex:none}.jfd .tgb>span{display:flex;flex-direction:column;gap:3px;padding-top:1px}.jfd .tgb:not(:has(img)){padding-left:14px}
.jfd .tgb b{font:800 13.5px/16px ${F}}.jfd .tgb small{font:700 11.5px/14px ${F};color:#5a3fd0}
.jfd .sw-ta{width:12px;height:12px;border-radius:50%;background:rgba(109,79,224,.2);border:2px dashed #6d4fe0;box-sizing:border-box;display:inline-block;flex:none}
.jfd .pwh{display:flex;align-items:flex-start;gap:8px;margin:12px 0;font-size:14px;line-height:22px;word-break:keep-all}.jfd .pwh i{width:16px;height:16px;margin-top:3px;border-radius:50%;background:rgba(109,79,224,.2);border:2px dashed #7d62ea;box-sizing:border-box;flex:none}
@media(max-width:520px){.jfd .tgb{height:42px;gap:6px;padding:3px 10px 3px 4px}.jfd .map .ml .tgb img{width:30px;height:30px}.jfd .tgb b{font-size:12.5px;line-height:15px}.jfd .tgb small{font-size:11px;line-height:13px}.jfd .mk.tga{min-width:42px}}
.jfd .mk.tl{height:20px;padding:1px 7px 0;border-radius:6px;background:rgba(29,26,43,.82);color:#fff;font:700 11px/1 ${F};transform:translate(-50%,calc(-50% - 20px));pointer-events:none;z-index:3}
.jfd .mleg{display:flex;gap:6px 12px;flex-wrap:wrap;margin-top:10px;font-size:12px;color:var(--sub)}
.jfd .mleg span{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.jfd .sw-ae{width:10px;height:10px;background:#2f6fdb;transform:rotate(45deg);border-radius:2px;display:inline-block;flex:none}
.jfd .sw-nm{width:11px;height:11px;border-radius:50%;background:var(--e-fire);display:inline-block}
.jfd .sw-tr{width:9px;height:9px;border:2px solid #333;background:#fff;border-radius:2px;display:inline-block}
.jfd .sw-lv{width:10px;height:10px;border-radius:50%;box-shadow:0 0 0 3px rgba(22,163,106,.6);display:inline-block;margin:0 2px}
.jfd .aes{display:flex;gap:6px 14px;flex-wrap:wrap;margin-top:10px;font-size:12.5px}.jfd .ae1{display:inline-flex;align-items:center;gap:6px}
.jfd .mrow{position:relative;display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:14px;align-items:start}
.jfd .mrow .mbox{min-width:0;width:100%}
.jfd .phint{border:1.5px dashed var(--ln);border-radius:16px;padding:16px;color:var(--sub);font-size:13px;word-break:keep-all}
.jfd .mph{display:flex;gap:6px;margin:10px 0 4px}.jfd .mph figure{position:relative;margin:0;min-width:0;height:170px;border-radius:12px;overflow:hidden;background:#17151f}.jfd .mph .m{flex:1.7}.jfd .mph .t{flex:1}.jfd .mph img{display:block;width:100%;height:100%;object-fit:cover}.jfd .mph figcaption{position:absolute;left:6px;bottom:6px;height:20px;line-height:20px;padding:1px 8px 0;box-sizing:border-box;border-radius:10px;background:rgba(20,17,30,.72);color:#fff;font-size:11px;font-weight:600}@media(min-resolution:1.9dppx){.jfd .mph figcaption{padding-top:0}}
.jfd .pop{position:static;z-index:5;width:auto;max-height:calc(100vh - 150px);overflow:auto;background:var(--card);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid var(--in);border-radius:16px;box-shadow:0 14px 34px rgba(0,0,0,.2);padding:12px 14px;font-size:12.5px;left:14px;top:14px}
.jfd .ph1{display:flex;align-items:center;gap:7px}.jfd .ph1 b{font-size:15px;min-width:0;overflow:hidden;text-overflow:ellipsis}.jfd .ph1 .pl{margin-left:auto}
.jfd .px{all:unset;cursor:pointer;width:26px;height:26px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;color:var(--sub);font-size:13px;flex:none}.jfd .px:hover{background:var(--soft)}
.jfd .fk{color:var(--sub);margin-top:2px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.jfd .pop .rw{display:flex;align-items:center;gap:6px;margin-top:7px;flex-wrap:wrap}
.jfd .sec{margin-top:10px;padding-top:8px;border-top:1px solid var(--ln)}.jfd .st{font-weight:800;font-size:12.5px;margin-bottom:5px;display:flex;align-items:center}
.jfd .drops{display:flex;gap:5px;flex-wrap:wrap}.jfd .dr{display:inline-flex;align-items:center;gap:4px;padding:3.25px 8px 2.75px;border-radius:8px;background:var(--soft);font-weight:600}.jfd .dr em{font-style:normal;color:var(--sub);font-weight:700}
.jfd .mech{margin:0;padding-left:16px}.jfd .mech li{margin:3px 0;color:var(--sub)}.jfd .mech li b{color:var(--tx)}.jfd .mech li b.en{font-style:italic;font-weight:600}
.jfd .tip,.jfd .tp{margin-top:10px;background:var(--wb);border-radius:12px;padding:8px 11px;font-size:12.5px;color:var(--wt)!important;line-height:20px;word-break:keep-all}
.jfd .pop .bt{margin-top:12px;width:100%}
/* 에우레카 마물 설명 (사진 + 탭 3개) */
.jfd .mrow.me{grid-template-columns:minmax(0,1fr) clamp(350px,27vw,400px)}
.jfd .pop.pe{padding:0;border-radius:18px;font-size:15px;line-height:24px;word-break:keep-all;background:var(--in)}
.jfd .phr{position:relative;height:190px;background:#17151f;border-radius:17px 17px 0 0;overflow:hidden}.jfd .phr img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 30%}.jfd .phr:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 35%,rgba(14,10,26,.88));pointer-events:none}
.jfd .pht{position:absolute;z-index:1;left:18px;right:18px;bottom:13px;color:#fff}.jfd .pht b{display:flex;align-items:center;gap:7px;font-size:24px;line-height:32px;font-weight:800;white-space:nowrap}.jfd .pht b.lg{font-size:20px}.jfd .pht .el{width:11px;height:11px;flex:none}.jfd .pht small{display:block;font-size:14px;line-height:21px;color:#f1edff}
.jfd .phx{all:unset;cursor:pointer;position:absolute;z-index:2;right:12px;top:12px;width:34px;height:34px;border-radius:50%;background:rgba(20,16,34,.62);display:flex;align-items:center;justify-content:center}.jfd .phx:hover{background:rgba(20,16,34,.85)}.jfd .phx:focus-visible{outline:2px solid #fff}.jfd .phx svg{width:16px;height:16px;stroke:#fff;stroke-width:2;stroke-linecap:round;fill:none}
.jfd .pcs{display:flex;gap:6px;flex-wrap:wrap;padding:14px 16px 0}.jfd .pe .pl{height:28px;line-height:28px;padding:0 12px;border-radius:14px;font-size:14px;font-weight:700}
.jfd .ptw{position:sticky;top:0;z-index:2;padding:12px 16px 8px;background:var(--in)}.jfd .ptb{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));padding:5px;border-radius:14px;background:var(--soft)}.jfd .ptb>.sld{background:var(--in);box-shadow:0 2px 6px rgba(40,30,80,.14)}
.jfd .ptn{all:unset;cursor:pointer;position:relative;z-index:1;box-sizing:border-box;height:38px;line-height:38px;display:flex;align-items:center;justify-content:center;gap:5px;border-radius:10px;font-size:15px;font-weight:700;color:var(--sub);white-space:nowrap}.jfd .ptn em{font-style:normal;font-weight:800;color:var(--act)}.jfd .ptn.on{color:var(--tx)}.jfd .ptn:focus-visible{outline:2px solid var(--ac)}
.jfd .ptb.n2{grid-template-columns:repeat(2,minmax(0,1fr))}
.jfd .phr.fit{height:236px}.jfd .phf{display:flex;height:100%;gap:2px}.jfd .phf figure{position:relative;flex:1;min-width:0;margin:0;overflow:hidden}.jfd .phf img{position:relative;width:auto;max-width:100%;margin:0 auto;object-position:50% 30%;height:calc(100% - 22px);-webkit-mask-image:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent);mask-image:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent)}.jfd .phf img.bg{max-width:none;margin:0;-webkit-mask-image:none;mask-image:none;position:absolute;inset:-14px;width:calc(100% + 28px);height:calc(100% + 28px);object-fit:cover;filter:blur(12px) brightness(.72)}.jfd .phf figcaption{position:absolute;z-index:2;left:50%;bottom:78px;transform:translateX(-50%);box-sizing:border-box;height:24px;line-height:24px;padding:1px 9px 0;border-radius:12px;background:rgba(20,17,30,.78);color:#fff;font-size:12.5px;font-weight:600;white-space:nowrap}.jfd .phf:has(figure:nth-child(3)) figcaption{padding:1px 5px 0;font-size:11.5px!important}
.jfd .phr.np{height:auto;padding:16px 58px 14px 18px;background:linear-gradient(120deg,#3b2a78,#1d1838)}.jfd .phr.np:after{display:none}.jfd .phr.np .pht{position:static}.jfd .pht b.ll{font-size:18px;line-height:25px;white-space:normal}.jfd .pht .lvn{flex:none}
.jfd .pin{padding:12px 18px 0;color:var(--tx)}.jfd .pe .pin p,.jfd .pe .pbd>p{margin:0;font-size:15px;line-height:24px;color:var(--tx)}.jfd .pin p+p{margin-top:6px}.jfd .pe .pin p.sub{font-size:14px;color:var(--sub)}.jfd .pop.pe:not(:has(.pbd)){padding-bottom:18px}.jfd .ph5+.pdr{border-top:0}.jfd .pe .pcs .pl.pl,.jfd .pe .pcs .xy.xy{height:28px;line-height:28px;border-radius:14px;font-size:14px;padding:0 12px}.jfd .pdr :is(.crit,.bzfr,.crfr){vertical-align:middle;font-size:15px;margin:0}.jfd .pe .bzfl li{padding:7px 0}.jfd .pe .bzfl li .sub{font-size:14px}.jfd .pe .dr.bzdr{font-size:14px;margin:4px 4px 0 0}.jfd .pbd .ph5{margin:0 0 8px;padding-top:12px;border-top:1px solid var(--ln);font-size:16px;line-height:24px;font-weight:800;color:var(--tx)}.jfd .pbd.one{padding-top:14px}.jfd .pbd .rw:first-child{margin-top:4px}
.jfd .pdr>span:only-child{flex:1;min-width:0}.jfd .pdr .pl{flex:none}
.jfd .pbd{padding:6px 18px 20px}.jfd .pbd.go{animation:jfdPb .22s ease}@keyframes jfdPb{from{opacity:0;transform:translateY(6px)}}@media(prefers-reduced-motion:reduce){.jfd .pbd.go{animation:none}}
.jfd .pcl{display:flex;gap:14px;align-items:center;padding-top:4px}.jfd .pcl img{width:92px;height:92px;border-radius:14px;object-fit:cover;flex:none;background:#17151f}.jfd .pcl>div{min-width:0}.jfd .pcl small{display:block;font-size:13.5px;line-height:20px;color:var(--sub)}.jfd .pcl b{display:block;font-size:18px;line-height:26px;font-weight:800}.jfd .prw{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:5px}.jfd .pe .pl:not(.ok):not(.ac):not(.warn):not(.wx):not(.ck2){background:var(--soft);color:var(--tx)}.jfd .pe .xy{height:28px;line-height:28px;padding:0 11px;border-radius:14px;font-size:14px}
.jfd .pbg{display:flex;align-items:baseline;gap:2px 9px;flex-wrap:wrap;margin:16px 0 2px}.jfd .pbg b{font-size:26px;line-height:34px;font-weight:800;color:var(--act)}.jfd .pbg>span{font-size:14.5px;color:var(--sub)}
.jfd .pno{padding:6px 0 0;font-size:16px;font-weight:800}
.jfd .pst{list-style:none;margin:0;padding:0}.jfd .pst li{display:grid;grid-template-columns:26px minmax(0,1fr);gap:10px;margin-top:12px}.jfd .pst u{text-decoration:none;box-sizing:border-box;width:26px;height:26px;line-height:26px;border-radius:50%;background:var(--ac);color:#fff;font-weight:800;font-size:14px;text-align:center}.jfd .pst li>span{padding-top:1px}
.jfd .pm{display:flex;gap:13px;align-items:flex-start;padding:14px 0;border-top:1px solid var(--ln)}.jfd .pm:first-of-type{border-top:0;padding-top:8px}.jfd .pm svg{width:44px;height:44px;flex:none;border-radius:12px;background:var(--soft)}.jfd .pm>div{min-width:0}.jfd .pm i{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-style:normal;font-size:14px;line-height:21px;font-weight:600;color:var(--sub)}.jfd .pm b{display:block;font-size:16px;line-height:24px;font-weight:800;color:var(--tx)}.jfd .pbd .pm p{margin:2px 0 0;font-size:14px;line-height:22px;color:var(--sub)}
.jfd .pe .pl.ck2{height:22px;line-height:22px;padding:1.5px 8px 0;border-radius:11px;font-size:12px}.jfd .pun{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:13.5px;line-height:20px;color:var(--sub);padding:4px 0 6px}
.jfd .pdr{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:11px 0;border-top:1px solid var(--ln);font-weight:600}.jfd .pdr:first-child{border-top:0}.jfd .pdr em{font-style:normal;font-weight:800;color:var(--act)}
.jfd .ptp{margin-top:16px;background:var(--wb);border-radius:14px;padding:12px 14px}.jfd .pbd .ptp p{margin:0;font-size:14px;line-height:22px;color:var(--wt)}.jfd .pbd .ptp p+p{margin-top:8px}
@media(max-resolution:.95dppx){.jfd .ptn{padding-top:2px}.jfd .pe .pl.ck2{padding-top:.5px}}@media(max-resolution:.85dppx){.jfd .pe .pcs .pl.pl,.jfd .pe .pcs .xy.xy{padding-top:2px}.jfd .pst u{padding-top:1.5px}.jfd .ptn{padding-top:3.5px}.jfd .pe .pl:not(.ck2){padding-top:2px}}
/* 아래 줄 */
.jfd .row2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:16px;margin-top:16px;align-items:start}
.jfd .steps{margin-top:6px}
.jfd .step{position:relative;padding:0 0 16px 36px}
.jfd .step:before{content:"";position:absolute;left:11px;top:26px;bottom:0;width:2px;background:var(--ln)}.jfd .step:last-child:before{display:none}
.jfd .step .dot{position:absolute;left:0;top:0;width:24px;height:24px;border-radius:50%;background:var(--ac);color:#fff;display:inline-flex;align-items:center;justify-content:center;font:800 10.5px/1 ${F};padding-top:1.5px;box-sizing:border-box}
.jfd .step .dot.s{background:var(--wt)}
.jfd .step h4{margin:0;font-size:14.5px;display:flex;align-items:center;gap:6px 8px;flex-wrap:wrap;min-height:24px}
.jfd .step p{margin:3px 0 0;font-size:13px;color:var(--sub)}.jfd .step p.un{color:var(--okt);font-weight:600}
.jfd .step h5,.jfd .bd h5{margin:10px 0 4px;font-size:13px}
.jfd .mobs{display:flex;gap:5px;flex-wrap:wrap;margin-top:6px}
.jfd .mob{display:inline-flex;align-items:center;gap:5px;padding:3px 4px 3px 9px;border-radius:9px;background:var(--soft);font-size:12px;font-weight:700}.jfd .mob em{font-style:normal;color:var(--sub);font-weight:600;padding-right:4px}
.jfd .note{font-size:12px!important}
.jfd .ec{display:inline-flex;align-items:center;gap:5px;white-space:nowrap;font-size:12.5px;font-weight:600}
.jfd .acc{border-top:1px solid var(--ln)}.jfd .acc:first-of-type{border-top:0}
.jfd .acc summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:8px;padding:11px 0;font-weight:700;font-size:14px}
.jfd .acc summary::-webkit-details-marker{display:none}
.jfd .acc summary:after{content:"+";margin-left:auto;color:var(--sub);font-weight:600;font-size:16px}.jfd .acc[open] summary:after{content:"−"}
.jfd .bd{padding:0 0 14px;font-size:13px;line-height:20px;color:var(--sub)}.jfd .bd p{margin:0 0 8px}
.jfd .ul,.jfd .ol{margin:4px 0 8px;padding-left:18px}.jfd .ul li,.jfd .ol li{margin:3px 0}
.jfd .tw{overflow-x:auto}.jfd .tb{width:100%;border-collapse:collapse;font-size:12.5px;margin:4px 0 8px}
.jfd .tb th,.jfd .tb td{padding:6px 4px;border-bottom:1px solid var(--ln);text-align:left;white-space:nowrap}.jfd .tb th{font-size:11.5px;color:var(--sub);font-weight:700}.jfd .tb td{color:var(--tx)}
.jfd .kv{display:flex;gap:8px;align-items:flex-start;padding:6px 0;border-top:1px solid var(--ln)}.jfd .kv>span:last-child{min-width:0;word-break:keep-all}.jfd .kv .pl{margin-top:-1px}
.jfd .kv code{font:700 12px ui-monospace,Menlo,monospace;background:var(--soft);padding:3px 7px;border-radius:6px;white-space:nowrap;color:var(--tx)}
.jfd .rate{display:flex;gap:6px;align-items:flex-end;height:86px;margin:6px 0 10px}
.jfd .rate div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:2px;min-width:0}
.jfd .rate i{width:100%;background:var(--acb);border-radius:6px 6px 0 0;max-height:52px}.jfd .rate b{font-size:11px;color:var(--act);order:-1}.jfd .rate small{font-size:10.5px}
.jfd .lzb{margin:4px 0 6px}
.jfd .acts,.jfd .items{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px;margin-top:8px}
.jfd .act,.jfd .itm{background:var(--in);border:1px solid var(--ln);border-radius:12px;padding:9px 11px;min-width:0}
.jfd .ah{display:flex;align-items:center;gap:5px;flex-wrap:wrap}.jfd .ah b{color:var(--tx);font-size:13.5px;margin-right:2px}
.jfd .aj{font-size:11.5px;color:var(--act);font-weight:600;margin-top:3px}.jfd .ae2{font-size:12px;margin-top:4px;line-height:18px}.jfd .ae2 b{color:var(--tx)}
.jfd .rc{display:flex;align-items:center;gap:4px 6px;flex-wrap:wrap;margin-top:6px;font-size:12px;color:var(--tx);font-weight:600}
.jfd .rcp{display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap}.jfd .mn1{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;padding:.5px 8px 0;border-radius:8px;background:var(--soft);line-height:1;white-space:nowrap;word-break:keep-all}.jfd .rcp i{font-style:normal;color:var(--sub)}.jfd .rc em{font-style:normal;color:var(--sub);font-size:11px}
.jfd .rws{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:6px}
.jfd .rw1{background:var(--in);border:1px solid var(--ln);border-radius:10px;padding:7px 10px;display:flex;flex-direction:column;gap:2px;font-size:12px;min-width:0}.jfd .rw1 b{color:var(--tx);font-size:13px;overflow:hidden;text-overflow:ellipsis}
.jfd .bt4{margin:16px 0 6px;font-size:14px}
/* 칸 (보즈야 큰 전투) */
.jfd .ddi{background:var(--in);border:1px solid var(--ln);border-radius:16px;padding:14px 16px;min-width:0}
.jfd .ddi h4{margin:0;font-size:15px;line-height:22px;word-break:keep-all;color:var(--tx)}
.jfd .card .ddi p{margin:6px 0 0;font-size:13.5px;line-height:21px;color:var(--tx);word-break:keep-all}.jfd .card .ddi p b{color:var(--sub);font-size:12.5px;margin-right:4px;white-space:nowrap}
.jfd .ddt{margin:8px 0 0;padding-left:18px;font-size:13px;line-height:20px;color:var(--sub)}.jfd .ddt li{margin:3px 0;word-break:keep-all}
.jfd .ddw{display:flex;gap:4px;flex-wrap:wrap;margin-top:7px}
/* 딥던전 머리 (나머지는 field-dd.js) */
.jfd .top2{display:flex;align-items:center;gap:14px 26px;flex-wrap:wrap;margin-bottom:20px}.jfd .top2 h1{margin:0;font:700 40px/50px "Gowun Batang",${F};letter-spacing:-.02em}.jfd .top2 .tabs{margin:0}.jfd .top2 .tab{line-height:34px;padding-top:0}@media(max-resolution:.85dppx){.jfd .top2 .tab{padding-top:0}.jfd .top2 .tab{padding-bottom:1px}}
@media(max-width:760px){.jfd .top2 .tab{padding-top:2px}@media(min-resolution:1.9dppx){.jfd .top2 .tab{padding-top:.75px}}.jfd .top2{gap:10px;margin-bottom:14px}.jfd .top2 h1{font-size:30px;line-height:38px}.jfd .top2 .tabs{order:3;width:100%}}
@media(max-width:520px){.jfd .zbar.zbar{grid-template-columns:repeat(4,minmax(0,1fr))}.jfd .zbar .zt{padding-left:0;padding-right:0;width:auto;min-width:0}}
@media(max-width:1279px){.jfd .mrow{display:block}.jfd .phint{display:none}.jfd .mrow .mbox{max-width:min(100%,calc(100vh - 150px))}.jfd .pop{position:absolute;width:320px;max-height:calc(100% - 20px)}.jfd .pop.pe{width:360px}}
@media(max-width:1100px){.jfd .grid{grid-template-columns:1fr}.jfd .mapc{order:-1}.jfd .row2{grid-template-columns:1fr}.jfd .mbox{max-width:100%;min-width:0}}
@media(max-width:1100px){.jfd .pop{position:static;width:auto;max-height:none;margin-top:10px;box-shadow:none;background:var(--in);border:1px solid var(--ln)}.jfd .pop.pe{width:auto;background:var(--in)}.jfd .ptw{position:static}.jfd .phr{height:220px}}
@media(max-width:760px){.jfd .now{flex-direction:column;align-items:stretch}.jfd .wl{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media(max-width:520px){.jfd{padding:16px 0 60px}.jfd h1{font-size:30px}.jfd .card{padding:14px;border-radius:18px}.jfd .mapc{padding:10px}.jfd .side{padding:12px}
  .jfd .zbar{width:100%;display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}.jfd .zt{flex-direction:column;height:44px;gap:3px;padding:3px 2px 0;font-size:13px}.jfd .zt.zt:not(:has(i)){padding-top:0}
  .jfd .mk.ar{font-size:9.5px}.jfd .mk.nm{width:19px;height:19px;font-size:9px}.jfd .mk.nm.sel{width:26px;height:26px;font-size:10.5px}.jfd .mk.ae{width:15px;height:15px}.jfd .mk.tr{width:10px;height:10px}
  .jfd .tab{height:34px;padding:0 12px;font-size:13px}.jfd .acts,.jfd .items,.jfd .rws{grid-template-columns:1fr}.jfd .lays{gap:5px}.jfd .lay{padding:8px}}
`;
  let css = null;
  function mount(el) {
    host = el; S = load();
    if (!css) { css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css); }
    el.innerHTML = '<div class="jb-in jfd-root"></div>'; root = el.firstChild; const at = openAt();
    root.addEventListener('click', onClick); root.addEventListener('input', onInput);
    root.addEventListener('jampz', onResize); // 지도 확대 · 이동 뒤 이름표 · 창 자리 다시
    addEventListener('resize', onResize); addEventListener('jam:openat', onOpenAt);
    draw(at);
    data().then(() => { draw(); pull(); aim(); }).catch(e => { if (root) root.innerHTML = `<div class="jfd"><div class="card"><div class="none">${esc(e.message)} — 새로고침 해 주세요.</div></div></div>`; });
    clearInterval(tickT); tickT = setInterval(tick, 30000);
  }
  function unmount() { if (saveT) { clearTimeout(saveT); push(); } clearInterval(tickT); if (window.JamFieldBa) window.JamFieldBa.off(); removeEventListener('resize', onResize); removeEventListener('jam:openat', onOpenAt); host = null; root = null; }
  window.JamField = { mount, unmount };
})();
