/* 🌀 특수필드 — 입구 「특수필드」 아이콘 페이지 (S3)
 *   window.JamField.mount(el) / unmount() — hub.js 가 처음 누를 때 이 파일을 받아 부름
 *   탭: 🏰 딥던전 · 🌀 에우레카 · 보즈야 · 초승달 (준비 중)
 *   딥던전 = 위 알약(🔰 처음이라면 · 던전 4곳) → 처음이라면: 시작 조건 · 진행 · 마토기 · 함정 · 상자 · 요령 카드
 *              → 던전: 들어가는 곳 · 층 구간 띠(누르면 그 구간 보스 기술 · 위험한 마물 · 보상) · 기본 정보 (data/field/dd/*.json · 고를 때 받음)
 *   에우레카 = 지도 우선: 위 띠(에오르제아 시간 · 낮/밤 · 날씨 8칸) → 왼쪽 마물 목록(지금 가능 순) ↔ 큰 지도 · 고른 마물 카드
 *              → 「이 구간에서 할 일」 · 「알아 두기」 · 발데시온 무기고
 *   데이터: data/field/eureka.json (한섭 게임 데이터 번호로 이름 맞춤)
 *   지도 좌표 → 그림 위 위치: (좌표 − 1) × (sf / 100) / 41 — gath.js 와 같음 (게임 좌표는 이미 오프셋이 반영된 값)
 *   날씨: 표준 에오르제아 날씨 계산식 (한 칸 = 8 에오르제아 시 = 실제 23분 20초)
 *   저장: 로그인 + field.sync 면 계정(/api/field · 본인 것만), 아니면 이 브라우저(localStorage)
 *   권한: field(입구) · field.eureka(에우레카 탭) · field.dd(딥던전 탭) · field.sync(계정 저장)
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
  const TABS = [['dd', '🏰', '딥던전', 0], ['eureka', '🌀', '에우레카', 0], ['bz', '⚔️', '보즈야 · 초승달', 1]];
  const EL = { 불: 'var(--e-fire)', 얼음: 'var(--e-ice)', 바람: 'var(--e-wind)', 땅: 'var(--e-earth)', 번개: 'var(--e-bolt)', 물: 'var(--e-water)' };
  const WX = { 맑음: '☀️', 쾌청: '☀️', 폭풍: '🌪️', 폭우: '🌧️', 비: '🌧️', 눈: '❄️', 눈보라: '🌨️', 안개: '🌫️', '요마의 안개': '🌫️', 번개: '⚡', 뇌우: '⛈️', 작열파: '🔥', 그림자바람: '🌬️' };
  let D = null, dP = null, host = null, root = null, S = null, saveT = 0, tickT = 0, popT = 0;

  /* ---------- 저장 ---------- */
  // S = { v:1, tab, z(지역 순번), sel(고른 마물 돌발 번호), band(-1=전체), q, ord:'t'|'lv', L:{ae,nm,tr,ar}, done:{ 돌발 번호: 1 }, ba(무기고 펼침), lz(로고스 지역) }
  function load() {
    let j = null; try { j = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    const o = Object.assign({ v: 1, tab: 'eureka', z: 0, sel: 0, band: -1, q: '', ord: 't', L: { ae: 1, nm: 1, tr: 1, ar: 1 }, done: {}, ba: null, lz: '', dk: 'start', db: {} }, j && j.v === 1 ? j : {});
    if (!o.L || typeof o.L !== 'object') o.L = { ae: 1, nm: 1, tr: 1, ar: 1 };
    if (!o.done || typeof o.done !== 'object') o.done = {};
    if (typeof o.dk !== 'string') o.dk = 'start';
    if (!o.db || typeof o.db !== 'object') o.db = {};
    return o;
  }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(Object.assign({}, S, { q: '' }))); } catch (e) {} }
  function save(remote) {
    keep();
    if (!remote || !sync()) return;
    clearTimeout(saveT); saveT = setTimeout(push, 1200);
  }
  // 서버 모양: e = 잡은 마물 돌발 번호 (36진수, 쉼표)
  const enc = () => ({ e: Object.keys(S.done).filter(k => S.done[k] && +k > 0 && +k < 36 ** 6).map(k => (+k).toString(36)).sort().join(',') });
  const dec = o => { const r = {}; for (const t of String((o && o.e) || '').split(',').filter(Boolean)) { const n = parseInt(t, 36); if (n > 0) r[n] = 1; } return r; };
  function push() { saveT = 0; if (!sync()) return; window.JamAuth.fieldSave(enc()).then(() => badge()).catch(() => badge('저장 실패 — 이 브라우저에는 남아 있어요')); }
  function pull() {
    if (!sync()) { badge(); return; }
    window.JamAuth.fieldGet().then(o => {
      if (!o) return; const x = dec(o), before = enc().e;
      for (const k in x) S.done[k] = 1; // 합치기: 어느 쪽이든 잡았다고 한 마물은 잡은 것으로
      keep(); if (root) draw(); badge();
      if (enc().e !== (o.e || '')) { clearTimeout(saveT); saveT = setTimeout(push, 600); } // 이 브라우저에만 있던 체크를 계정에도
      return before;
    }).catch(() => badge());
  }
  function badge(err) {
    const b = root && root.querySelector('.jfd .sv'); if (!b) return;
    if (err) { b.className = 'pl sv bad'; b.textContent = err; return; }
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
  const mins = (ms, now) => { const m = Math.max(0, Math.round((ms - now) / 60000)); return m >= 60 ? Math.floor(m / 60) + '시간 ' + (m % 60) + '분' : m + '분'; };
  const okAt = (z, n, ms) => (!n.w.length || n.w.includes(wAt(z, ms))) && (!n.night || isNight(ms));
  // 지금 되면 {live, until} · 아니면 {next} · 조건 없으면 {any}
  function stat(z, n, now) {
    if (!n.w.length && !n.night) return { any: true };
    const s = Math.floor(now / H) * H;
    if (okAt(z, n, now)) { let e = s + H; for (let i = 0; i < 400 && okAt(z, n, e); i++) e += H; return { live: true, until: e }; }
    for (let i = 1; i < 2400; i++) { const m = s + i * H; if (okAt(z, n, m)) return { next: m }; }
    return {};
  }
  function stPill(s, now) {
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
  function mapHtml(z, now) {
    const L = S.L, band = S.band >= 0 && z.bands[S.band], sel = z.nms.find(n => n.fate === S.sel);
    let h = `<div class="map" data-pz="fd:${esc(z.ko)}"><div class="ml" data-pz-layer><img alt="${esc(z.ko)} 지도" src="${MAPURL(z.img)}" draggable="false"><svg class="ln" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">`;
    if (sel && sel.trig && sel.trig.x && sel.x) h += `<line x1="${pct(sel.trig.x, z)}" y1="${pct(sel.trig.y, z)}" x2="${pct(sel.x, z)}" y2="${pct(sel.y, z)}" stroke="#fff" stroke-width="3.2" vector-effect="non-scaling-stroke" stroke-linecap="round"/><line x1="${pct(sel.trig.x, z)}" y1="${pct(sel.trig.y, z)}" x2="${pct(sel.x, z)}" y2="${pct(sel.y, z)}" stroke="#221d3d" stroke-width="1.6" stroke-dasharray="1 5" vector-effect="non-scaling-stroke" stroke-linecap="round"/>`;
    h += '</svg>';
    if (L.ar) h += z.areas.map(a => `<span class="mk ar" style="${at(z, a.x, a.y)}">${esc(a.ko)}</span>`).join('');
    if (L.tr || sel) h += z.nms.filter(n => n.trig && n.trig.x && (L.tr || n === sel)).map(n => `<span class="mk tr${n === sel ? ' on' : ''}" style="${at(z, n.trig.x, n.trig.y)}" aria-label="부르는 몹 ${esc(n.trig.ko)}"></span>`).join('');
    if (sel && sel.trig && sel.trig.x) h += `<span class="mk tl" style="${at(z, sel.trig.x, sel.trig.y)}">부르는 몹 · ${esc(sel.trig.ko)}</span>`;
    if (L.ae) h += (z.aetherytes || []).map(a => `<span class="mk ae" style="${at(z, a.x, a.y)}" aria-label="에테라이트 ${esc(a.ko)}"></span>`).join('');
    if (L.nm || sel) h += z.nms.filter(n => n.x && (L.nm || n === sel)).map(n => { const s = stat(z, n, now), dim = band && (n.lv0 < band[0] || n.lv0 > band[1]);
      return `<button type="button" class="mk nm${s.live ? ' live' : ''}${n === sel ? ' sel' : ''}${dim ? ' dim' : ''}${S.done[n.fate] ? ' dn' : ''}" data-sel="${n.fate}" style="${at(z, n.x, n.y)};background:${EL[n.els[0]] || '#777'}" aria-label="${esc(n.ko)} Lv ${n.lv0}">${n.lv0}</button>`; }).join('');
    return h + '</div><span class="mmsg">지도 불러오는 중…</span></div>';
  }
  // 지역 이름표가 표시 · 다른 이름표와 겹치지 않게 자리를 옮김 (자리가 없으면 숨김)
  function fixLabels() {
    if (!root) return;
    root.querySelectorAll('.jfd .map').forEach(m => {
      const R = m.getBoundingClientRect(); if (!R.width) return;
      const box = e => { const r = e.getBoundingClientRect(); return [r.left - R.left, r.top - R.top, r.width, r.height]; };
      const obs = [...m.querySelectorAll('.mk.ae,.mk.nm,.mk.tr,.mk.tl')].map(e => { const b = box(e); return [b[0] - 2, b[1] - 2, b[2] + 4, b[3] + 4]; });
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
    const L = z.nms.map(n => ({ n, s: stat(z, n, now) }));
    const k = o => o.s.live ? 0 : o.s.next ? 1 : 2;
    if (S.ord === 'lv') return L.sort((a, b) => a.n.lv0 - b.n.lv0);
    return L.sort((a, b) => k(a) - k(b) || (a.s.live ? a.s.until - b.s.until : 0) || (a.s.next || 0) - (b.s.next || 0) || a.n.lv0 - b.n.lv0);
  }
  function listHtml(z, now) {
    const q = S.q.trim(), band = S.band >= 0 && z.bands[S.band];
    const L = sorted(z, now).filter(({ n }) => !q || [n.ko, n.fk, n.trig && n.trig.ko].some(t => t && t.includes(q)));
    const live = z.nms.filter(n => stat(z, n, now).live).length, dn = z.nms.filter(n => S.done[n.fate]).length;
    const head = `<div class="lh"><b class="nw">마물 ${z.nms.length}마리</b>${live ? pill('ok', '지금 가능 ' + live) : ''}${pill('', '잡음 ' + dn + '/' + z.nms.length)}<span class="ord"><button type="button" class="${S.ord !== 'lv' ? 'on' : ''}" data-ord="t">나오는 때</button><button type="button" class="${S.ord === 'lv' ? 'on' : ''}" data-ord="lv">레벨</button></span></div>`;
    const els = ['불', '얼음', '바람', '땅', '번개', '물'].filter(e => z.nms.some(n => (n.els || []).includes(e)));
    const leg = els.length ? `<div class="elg" aria-label="점 색 = 마물 원소"><span class="nw">점 색 = 원소</span>${els.map(e => `<span class="nw"><i class="el" style="background:${EL[e]}"></i>${e}</span>`).join('')}</div>` : '';
    if (!L.length) return head + leg + '<div class="none">찾는 마물이 없어요</div>';
    return head + leg + L.map(({ n, s }) => { const dim = band && (n.lv0 < band[0] || n.lv0 > band[1]), d = !!S.done[n.fate];
      return `<div class="it${S.sel === n.fate ? ' sel' : ''}${dim ? ' dim' : ''}${d ? ' dn' : ''}"><button type="button" class="ck${d ? ' on' : ''}" data-done="${n.fate}" aria-pressed="${d}" aria-label="${esc(n.ko)} 잡음">${d ? '✓' : ''}</button><button type="button" class="ib" data-sel="${n.fate}"><span class="r1"><span class="lvn">${n.lv0}</span>${dots(n)}<span class="nmn">${esc(n.ko)}</span></span>${n.w.length || n.night || !s.any ? `<span class="r2">${condPills(n)}${stPill(s, now)}</span>` : ''}</button></div>`; }).join('');
  }
  function mechHtml(n) {
    const M = Array.isArray(n.mech) ? n.mech.filter(Boolean) : [];
    const un = Array.isArray(n.unverified) && n.unverified.includes('mech');
    const rows = M.map(m => { if (typeof m === 'string') return `<li>${esc(m)}</li>`;
      const nm = m.ko || m.en || '', d = m.desc || m.d || '';
      return `<li><b class="${m.ko ? '' : 'en'}">${esc(nm)}</b>${m.unverified || !m.ko ? chk : ''}${d ? `<span> — ${esc(d)}</span>` : ''}</li>`; }).join('');
    return `<div class="sec"><div class="st">⚔️ 기믹${M.length && un ? chk : ''}</div>${M.length ? `<ul class="mech">${rows}</ul>` : '<div class="none">기믹 설명 준비 중</div>'}</div>`;
  }
  function popHtml(z, n, now) {
    const s = stat(z, n, now), t = n.trig, d = !!S.done[n.fate];
    const tip = Array.isArray(n.tip) ? n.tip.join(' ') : n.tip;
    return `<div class="pop" role="region" aria-label="${esc(n.ko)}"><div class="ph1">${dots(n)}<b class="nw">${esc(n.ko)}</b>${pill('', 'Lv ' + n.lv0)}<button type="button" class="px" data-close aria-label="닫기">✕</button></div>
      <div class="fk">돌발 「${esc(n.fk || '')}」${n.x ? ' ' + xy(n.x, n.y) : ''}</div>
      ${t && t.ko ? `<div class="rw"><span class="nw sub">부르는 몹</span><b class="nw">${esc(t.ko)}</b>${t.lv ? pill('', 'Lv ' + t.lv) : ''}${xy(t.x, t.y)}</div>` : '<div class="rw sub">부르는 몹 없이 조건이 맞으면 나타나요</div>'}
      <div class="rw">${condPills(n) || pill('', '조건 없음')}${stPill(s, now)}</div>
      ${n.respawnMin ? `<div class="rw sub ka">한 번 나오면 같은 인스턴스에서 실제 ${Math.round(n.respawnMin / 60)}시간 뒤에 다시 나올 수 있어요</div>` : ''}
      ${n.drops && n.drops.length ? `<div class="sec"><div class="st">🎁 보상</div><div class="drops">${n.drops.map(x => `<span class="dr"><span class="nw">${esc(x.ko)}</span>${x.n ? `<em>×${fmt(x.n)}</em>` : ''}</span>`).join('')}</div></div>` : ''}
      ${mechHtml(n)}
      ${tip ? `<div class="tip">💡 ${esc(tip)}</div>` : ''}
      </div>`;
  }
  // 넓은 화면: 고른 마물 옆에 띄움 (오른쪽에 자리가 없으면 왼쪽) · 좁은 화면: 지도 아래
  function placePop() {
    const p = root && root.querySelector('.jfd .pop'), mb = root && root.querySelector('.jfd .mbox'); if (!p || !mb) return;
    if (getComputedStyle(p).position !== 'absolute') { p.style.left = p.style.top = ''; return; }
    const z = zone(), n = z.nms.find(x => x.fate === S.sel); if (!n || !n.x) { p.style.left = '14px'; p.style.top = '14px'; return; }
    const W = mb.clientWidth, Hh = mb.clientHeight, pw = p.offsetWidth, ph = p.offsetHeight;
    const mp = mb.querySelector('.map'), q = mp && window.JamPZ ? window.JamPZ.get(mp) : { k: 1, ox: 0, oy: 0 }; // 지도 확대 · 이동 (mapzoom.js)
    const mx = (pct(n.x, z) / 100 * q.k - q.ox) * W, my = (pct(n.y, z) / 100 * q.k - q.oy) * W;
    let L = mx + 26; if (L + pw > W - 10) L = mx - 26 - pw; L = Math.max(10, Math.min(W - pw - 10, L));
    const T = Math.max(10, Math.min(Hh - ph - 10, my - 40));
    p.style.left = (L + mb.offsetLeft) + 'px'; p.style.top = (T + mb.offsetTop) + 'px';
  }
  function legend() {
    return `<div class="mleg"><span><i class="sw-ae"></i>에테라이트</span><span><i class="sw-nm"></i>마물 (숫자 = 레벨 · 색 = 원소)</span><span><i class="sw-tr"></i>부르는 몹</span><span><i class="sw-lv"></i>지금 나올 수 있음</span></div>`;
  }
  function sideHtml(z, now) {
    const lay = [['ae', '에테라이트', (z.aetherytes || []).length], ['nm', '마물', z.nms.length], ['tr', '부르는 몹', z.nms.filter(n => n.trig && n.trig.x).length], ['ar', '지역 이름', z.areas.length]];
    return `<input class="srch" type="search" placeholder="마물 · 돌발 · 부르는 몹 이름" value="${esc(S.q)}" aria-label="마물 찾기">
      <div class="lays">${lay.map(([k, t, c]) => `<button type="button" class="lay${S.L[k] ? '' : ' off'}" data-lay="${k}" aria-pressed="${!!S.L[k]}"><span class="ck${S.L[k] ? ' on' : ''}">${S.L[k] ? '✓' : ''}</span><span class="nw">${t}</span><em>${c}</em></button>`).join('')}</div>
      <div><div class="cap">레벨 구간 (원소 레벨)</div><div class="bands"><button type="button" class="lvb${S.band < 0 ? ' on' : ''}" data-band="-1">전체</button>${z.level.map((b, i) => `<button type="button" class="lvb${i === S.band ? ' on' : ''}" data-band="${i}">${esc(String(b.lv).replace('-', '~'))}</button>`).join('')}</div></div>
      <div class="lst" data-r="list">${listHtml(z, now)}</div>`;
  }
  function mapCard(z, now) {
    const sel = z.nms.find(n => n.fate === S.sel), sync = (D.systems.overview.zones || []).find(x => x.ko === z.ko);
    return `<div class="mbar"><span class="pl wt2 nw">${esc(z.short)}</span>${sync ? `<span class="pl wt2">레벨 맞춤 ${sync.syncCap}</span>` : ''}<span class="pl wt2">지금 ${esc(wAt(z, now))}</span></div>
      <div class="mrow"><div class="mbox">${mapHtml(z, now)}</div>${sel ? popHtml(z, sel, now) : '<div class="phint">목록이나 지도에서 마물을 누르면 여기에 돌발 · 부르는 몹 · 조건 · 보상 · 기믹이 나와요.</div>'}</div>${legend()}
      <div class="aes">${(z.aetherytes || []).map(a => `<span class="ae1"><i class="sw-ae"></i><b class="nw">${esc(a.ko)}</b>${xy(a.x, a.y)}${a.unlockLv ? pill('', '원소 Lv ' + a.unlockLv) : ''}</span>`).join('')}</div>`;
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
      mine.forEach(s => out.push(`<div class="step"><span class="dot s">${s.lv}</span><h4><span class="nw">이야기 · 원소 Lv ${s.lv}</span>${s.xy ? xy(s.xy.x, s.xy.y) : ''}</h4><p>${esc(s.t)}</p>${s.un ? `<p class="un">🔓 ${esc(s.un)}</p>` : ''}${s.tip ? `<p class="tp">💡 ${esc(s.tip)}</p>` : ''}</div>`));
    });
    steps.forEach(s => delete s._u);
    return `${z.levelNote && bi < 0 ? `<p class="note">${esc(z.levelNote)}</p>` : ''}<div class="steps">${out.join('') || '<div class="none">이 구간 자료가 없어요</div>'}</div>${z.storyNote ? `<p class="note">${esc(z.storyNote)}</p>` : ''}`;
  }
  const acc = (id, t, body, open) => `<details class="acc" data-acc="${id}"${open ? ' open' : ''}><summary><span class="nw">${t}</span></summary><div class="bd">${body}</div></details>`;
  const ul = a => a && a.length ? `<ul class="ul">${a.map(x => `<li>${esc(typeof x === 'string' ? x : x.ko || '')}</li>`).join('')}</ul>` : '';
  function knowHtml() {
    const s = D.systems, ov = s.overview, el = s.elements, mg = s.magia, nm = s.notoriousMonsters, lg = D.logos;
    const elT = `<div class="tw"><table class="tb"><thead><tr><th>적 원소</th><th>공격할 때 (판 맞춤)</th><th>맞을 때 (판 맞춤)</th></tr></thead><tbody>${el.table.map(e => `<tr>${['enemy', 'attack', 'defense'].map(k => `<td><span class="ec"><i class="el" style="background:${EL[e[k]] || '#888'}"></i>${esc(e[k])}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const a1 = `<p>${esc(el.ko)} ${esc(el.rule)}</p>${elT}${el.note ? `<p class="note">${esc(el.note)}</p>` : ''}
      <h5>마석판</h5><p>${esc(mg.ko)} ${esc(mg.limits)}</p>${mg.power ? `<p>${esc(mg.power)} ${mg.powerUnverified ? chk : ''}</p>` : ''}${mg.spin ? `<p>${esc(mg.spin)}</p>` : ''}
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
    const a3 = `<p>${esc(nm.ko)}</p>${ul(nm.rules)}${nm.pullTime ? `<p class="tp">💡 ${esc(nm.pullTime)}</p>` : ''}${bunny}`;
    const ent = ov.entry || {}, uq = ov.unlockQuest || {};
    const a4 = `<div class="kv"><span class="pl ac">시작 퀘스트</span><span><b class="nw">「${esc(uq.ko)}」</b> · ${esc(uq.place)} ${esc(uq.npc)} ${xy(uq.x, uq.y)} — ${esc(uq.req || '')}</span></div>
      <div class="kv"><span class="pl ac">들어가기</span><span>${esc(ent.place)} <b class="nw">${esc(ent.npc)}</b> ${xy(ent.x, ent.y)} — ${esc(ent.note || '')}</span></div>
      ${[ov.echo, ov.jobChange, ov.mounts, s.elementalLevel && s.elementalLevel.ko, s.elementalLevel && s.elementalLevel.aggro, D.systems.common && D.systems.common.koPenalty].filter(Boolean).map(t => `<p>${esc(t)}</p>`).join('')}
      <h5>처음 가는 분께</h5>${ul(D.tips || [])}`;
    const a5 = `<div class="items">${(D.items || []).map(i => `<div class="itm"><div class="ah"><b class="nw">${esc(i.ko)}</b>${i.untradable ? pill('', '거래 불가') : pill('ok', '거래 가능')}</div>${i.use ? `<div class="ae2"><b>쓰는 곳</b> ${esc(i.use)}</div>` : ''}${i.where ? `<div class="ae2"><b>얻는 곳</b> ${esc(i.where)}</div>` : ''}${(i.exchange || []).map(x => `<div class="ae2">🔁 <b class="nw">${esc(x.npc)}</b> <span class="nw">${esc(x.zone || '')}</span> ${xy(x.x, x.y)} ${esc(x.rate || '')}${x.rateUnverified ? chk : ''}</div>`).join('')}</div>`).join('')}</div>`;
    const kinds = [...new Set((D.rewards || []).map(r => r.kind))];
    const a6 = kinds.map(k => `<h5>${esc(k)}</h5><div class="rws">${D.rewards.filter(r => r.kind === k).map(r => `<div class="rw1"><b class="nw">${esc(r.ko)}</b><span>${esc(r.how || '')}</span></div>`).join('')}</div>`).join('');
    return acc('el', '🔮 원소 · 마석판', a1, true) + acc('lg', '🧩 로고스 액션', a2) + acc('nm', '👑 마물이 나오는 방식', a3) + acc('nw', '🌱 처음 가는 분께', a4) + acc('it', '💎 아이템 · 교환', a5) + acc('rw', '🎁 보상', a6);
  }
  function baHtml(z) {
    const b = D.ba, open = S.ba == null ? z.key === 'hydatos' : !!S.ba;
    const head = `<div class="bah"><h3 class="nw">🗡️ ${esc(b.name.ko)}</h3><span class="pl">원소 Lv 60</span><span class="pl">최대 ${b.partyMax}명</span><span class="pl">처음 25분</span><button type="button" class="bt" data-ba aria-expanded="${open}">${open ? '접기' : '펼쳐 보기'}</button></div>
      <p>${esc(b.note || '')} ${esc(D.systems.baEntry ? D.systems.baEntry.ko : '')}</p>`;
    if (!open) return head;
    const en = b.entry || {}, st = en.stabilizer || {};
    const mlist = arr => `<ul class="mech">${arr.map(m => `<li><b class="${m.ko ? '' : 'en'}">${esc(m.ko || (m.bnpc && m.bnpc.ko) || m.en || '')}</b>${m.unverified ? chk : ''}${m.desc ? `<span> — ${esc(m.desc)}</span>` : ''}</li>`).join('')}</ul>`;
    const boss = x => {
      const nm = x.name.map(n => n.ko).join(' · ');
      const elx = x.elements ? Object.entries(x.elements).map(([k, v]) => `<span class="ec"><i class="el" style="background:${EL[v] || '#888'}"></i>${esc(k)} ${esc(v)}</span>`).join('') : x.element ? `<span class="ec"><i class="el" style="background:${EL[x.element] || '#888'}"></i>${esc(x.element)}</span>` : '';
      let h = `<div class="step"><span class="dot">${x.order}</span><h4><span class="nw">${esc(nm)}</span>${elx}</h4>${x.area ? `<p class="sub">${esc(x.area.ko)}</p>` : ''}`;
      if (x.intro) h += `<p>${esc(x.intro)}</p>`;
      if (x.precondition) h += `<p class="tp">💡 ${esc(x.precondition)}</p>`;
      if (x.rules) h += ul(x.rules);
      if (x.mechanicsArt) h += `<h5>${esc(x.name[0].ko)}</h5>` + mlist(x.mechanicsArt);
      if (x.mechanicsOwain) h += `<h5>${esc(x.name[1] ? x.name[1].ko : '')}</h5>` + mlist(x.mechanicsOwain);
      if (x.forms) h += '<h5>형태</h5>' + `<ul class="mech">${x.forms.map(f => `<li><b>${esc(f.form)}</b><span> — ${esc(f.shift || '')}${f.auto ? ' ' + esc(f.auto) : ''}</span></li>`).join('')}</ul>`;
      if (x.mechanics) h += `<h5>기믹</h5>` + mlist(x.mechanics);
      if (x.trueVirtueMechanics) h += `<h5>${esc((x.trueVirtueStatus && x.trueVirtueStatus.ko) || '강화 상태')}</h5>` + mlist(x.trueVirtueMechanics);
      if (x.enrage) h += `<p class="tp">⏱️ ${esc(x.enrage)}</p>`;
      if (x.after) h += `<p>${esc(x.after)}</p>`;
      if (x.reward) h += `<p class="un">🎁 ${esc(x.reward)}</p>`;
      return h + '</div>';
    };
    const route = (b.route || []).map((r, i) => `<div class="step"><span class="dot s">${i + 1}</span><h4><span class="nw">${esc(r.area ? r.area.ko : '')}</span></h4>${r.desc ? `<p>${esc(r.desc)}</p>` : ''}${(r.mobs || []).length ? `<ul class="mech">${r.mobs.map(m => `<li><b>${esc(m.ko)}</b>${m.note ? `<span> — ${esc(m.note)}</span>` : ''}</li>`).join('')}</ul>` : ''}</div>`).join('');
    const loot = b.loot || {};
    return head + `<div class="bag">
      <div><h4 class="bt4">들어가기</h4>${ul(b.requirements)}${ul(en.portals)}${st.item ? `<div class="kv"><span class="pl">${esc(st.item.ko)}</span><span>${esc(st.seller || '')} · ${esc(st.cost || '')}${st.costUnverified ? chk : ''}</span></div>` : ''}${en.elementalBuffTip ? `<p class="tp">💡 ${esc(en.elementalBuffTip)}</p>` : ''}
        <h4 class="bt4">부활 · 죽음의 선고</h4>${ul((b.revive || {}).rules)}${b.markOfMortality ? `<p>${esc(b.markOfMortality.desc)}</p>` : ''}${b.traps ? `<p>${esc(b.traps.desc)}</p>` : ''}
        <h4 class="bt4">로고스 액션 나눠 맡기</h4>${(b.logosRecommend || []).map(r => `<div class="kv"><span class="pl ac">${esc(r.who)}</span><span><b>${r.actions.map(esc).join(' · ')}</b> — ${esc(r.why)}</span></div>`).join('')}</div>
      <div><h4 class="bt4">길</h4><div class="steps">${route}</div></div></div>
      <h4 class="bt4">보스</h4><div class="steps">${(b.bosses || []).map(boss).join('')}</div>
      <h4 class="bt4">보상</h4>${loot.fullRun ? `<p>${esc(loot.fullRun)}</p>` : ''}<div class="rws">${(loot.chests || []).map(c => `<div class="rw1"><b class="nw">${esc(c.where)}</b><span>${c.items.map(i => esc(i.ko) + (i.qty ? ' ×' + i.qty : '')).join(' · ')}</span></div>`).join('')}</div>
      ${b.mount ? `<p class="un">🐎 ${esc(b.mount.ko)} — 업적 보상</p>` : ''}`;
  }
  function eureka(now) {
    if (!D) return '<div class="card"><div class="none">에우레카 자료 받는 중…</div></div>';
    const z = zone();
    return `<div class="lecbar"><div><b class="nw">🌀 에우레카가 처음이라면</b><span class="sub">11강 43장 · 그림과 함께 하나씩 · 넘기면서 보는 입문 강의</span></div><button type="button" class="lecgo" data-lec>📖 강의 시작</button></div>
      <div class="zbar" role="tablist">${D.zones.map((x, i) => `<button type="button" role="tab" aria-selected="${i === (S.z | 0)}" class="zt${i === (S.z | 0) ? ' on' : ''}" data-z="${i}"><span class="nw">${esc(x.short)}</span><i>Lv ${x.lv[0]}–${x.lv[1]}</i></button>`).join('')}</div>
      <div class="card now" data-r="strip">${strip(z, now)}</div>
      <div class="grid"><div class="card side">${sideHtml(z, now)}</div><div class="card mapc" data-r="map">${mapCard(z, now)}</div></div>
      <div class="row2"><div class="card"><h3 class="nw">📈 이 구간에서 할 일</h3>${stepsHtml(z)}</div><div class="card"><h3 class="nw">📘 알아 두기</h3>${knowHtml()}</div></div>
      <div class="card ba" data-r="ba">${baHtml(z)}</div>`;
  }

  /* ---------- 📖 입문 강의 (시안 PPT-A: 왼쪽 그림 + 오른쪽 번호 단계 + 「한 줄 정리」 · 클릭/→/스페이스로 넘김) ----------
   *   장면 글 · 그림 목록: data/field/eureka-lec.json (사실은 eureka.json 과 같은 내용을 쉬운 말로) · 그림: assets/lec/eureka/
   *   그림 종류: img(사진) · map(지도 + 핀, 좌표 → 위치는 위 지도 공식과 같음) · icons(게임 아이콘) · wheel(원소 판) · quad(섬 넷) */
  const EL_C = e => EL[e] || 'var(--a)';
  const LIMG = BASE + 'assets/lec/eureka/';
  let LD = null, lP = null;
  function lecData() {
    if (LD) return Promise.resolve(LD);
    return lP || (lP = fetch(BASE + 'data/field/eureka-lec.json?v=' + VER).then(r => { if (!r.ok) throw new Error('강의 자료를 못 받았어요'); return r.json(); }).then(j => (LD = j)).catch(e => { lP = null; throw e; }));
  }
  // 원소 판 순서 (시계 방향, 맨 위부터) — 어떤 원소는 시계 방향 두 칸 앞 원소에 강함
  const WHEEL = [['번개', 'bolt'], ['불', 'fire'], ['물', 'water'], ['얼음', 'ice'], ['땅', 'earth'], ['바람', 'wind']];
  function lecSlides(L) {
    const SH = (D.systems || {}).shared || {}, MG = (D.systems || {}).magia || {}, LG = D.logos || {};
    const im = (src, alt, cls = '') => `<img class="${cls}" src="${esc(LIMG + src)}" alt="${esc(alt || '')}" decoding="async" draggable="false">`;
    const cap = t => t ? `<span class="cap nw">${esc(t)}</span>` : '';
    const art = a => {
      if (!a) return '';
      if (a.type === 'img') return `<div class="ai ${a.fit === 'contain' ? 'ct' : ''}">${a.fit === 'contain' ? im(a.src, '', 'bg') : ''}${im(a.src, a.cap)}</div>${cap(a.cap)}`;
      if (a.type === 'map') {
        const c = (L.crops || {})[a.crop] || { sf: 100, x0: 0, y0: 0, s: 1 };
        const pos = v => (v - 1) * c.sf / 100 / 41;
        const pin = p => { const l = (pos(p[0]) - c.x0) / c.s * 100, t = (pos(p[1]) - c.y0) / c.s * 100;
          return `<span class="pin ${p[3] === 'l' ? 'l' : 'r'}${p[4] === 'nm' ? ' nm' : ''}" style="left:${l.toFixed(2)}%;top:${t.toFixed(2)}%"><i></i><b class="nw">${esc(p[2])}</b></span>`; };
        return `<div class="mp"><div class="mb">${im(a.src, a.cap)}${(a.pins || []).map(pin).join('')}</div></div>${cap(a.cap)}`;
      }
      if (a.type === 'icons') return `<div class="ig n${a.items.length}${a.big ? ' big' : ''}">${a.items.map(x => `<figure>${im(x[0], x[1])}<figcaption><b class="nw">${esc(x[1])}</b>${x[2] ? `<small class="nw">${esc(x[2])}</small>` : ''}</figcaption></figure>`).join('')}</div>${cap(a.cap)}`;
      if (a.type === 'wheel') return `<div class="mp"><div class="wh"><div class="wr"></div>${WHEEL.map((w, i) => { const g = (i * 60 - 90) * Math.PI / 180;
        return `<span class="we" style="left:${(50 + 38 * Math.cos(g)).toFixed(2)}%;top:${(50 + 38 * Math.sin(g)).toFixed(2)}%">${im('ic/el-' + w[1] + '.webp', w[0])}<b class="nw" style="--c:${EL_C(w[0])}">${esc(w[0])}</b></span>`; }).join('')}<span class="wc nw">↻ 시계 방향</span></div></div>${cap(a.cap)}`;
      if (a.type === 'quad') return `<div class="qd">${a.items.map(x => `<figure>${im(x[0], x[1])}<figcaption><b class="nw">${esc(x[1])}</b><small class="nw">${esc(x[2])}</small></figcaption></figure>`).join('')}</div>${cap(a.cap)}`;
      return '';
    };
    const chip = (t, c) => `<span class="ec nw" style="--c:${c}">${esc(t)}</span>`;
    const extra = x => {
      if (!x) return '';
      if (x.els) return `<div class="xr">${WHEEL.map(w => chip(w[0], EL_C(w[0]))).join('')}</div>`;
      if (x.pairs) return `<div class="xp">${(SH.elementChart || []).map(r => `<div>${chip(r.enemy, EL_C(r.enemy))}<span class="nw">⚔️ <b>${esc(r.attackWith)}</b></span><span class="nw">🛡️ <b>${esc(r.defendWith)}</b></span></div>`).join('')}</div>`;
      if (x.cmds) return `<div class="xc">${(MG.commands || []).map(c => `<div><code class="nw">${esc(c.cmd.replace(/\s.*$/, ''))}</code><span>${esc(c.ko)}</span></div>`).join('')}</div>`;
      if (x.rates) { const sr = LG.successRate || {}; return `<div class="xt">${Object.keys(sr).map(k => `<div class="${sr[k] < 100 ? 'bad' : ''}"><small class="nw">기억 ${esc(k)}개</small><b class="nw">${esc(sr[k])}%</b></div>`).join('')}</div>`; }
      if (x.chests) return `<div class="xh">${[['chest-b.webp', '동색'], ['chest-s.webp', '은색'], ['chest-g.webp', '금색']].map(c => `<span class="nw">${im(c[0], c[1] + ' 상자')}${esc(c[1])}</span>`).join('')}</div>`;
      if (x.go) return `<button type="button" class="lgo" data-lecgo="${esc(x.go)}">⚔️ 에우레카 무기 재료 자세히 보기 ›</button>`;
      return '';
    };
    const cnt = {}, seen = {};
    L.s.forEach(s => { cnt[s.ch] = (cnt[s.ch] || 0) + 1; });
    return L.s.map(s => {
      const C = L.ch[s.ch] || {}, n = (seen[s.ch] = (seen[s.ch] || 0) + 1);
      const body = s.chk
        ? `<ul class="ck">${s.chk.map(t => `<li><span class="bx" aria-hidden="true"></span><span>${esc(t)}</span></li>`).join('')}</ul>`
        : `<ol class="pp">${(s.p || []).map((p, i) => `<li><span class="pn">${i + 1}</span><span class="pe" aria-hidden="true">${p[0]}</span><span class="pt"><b class="nw">${esc(p[1])}</b> ${esc(p[2])}</span></li>`).join('')}</ol>`;
      return { ch: s.ch, k: s.k, a: C.a || '#a78bfa',
        html: `<div class="art art-${esc(s.art && s.art.type)}">${art(s.art)}</div>
          <div class="tx"><span class="kk nw">${s.ch + 1}강 · ${n}/${cnt[s.ch]} ${esc(s.k)}</span><h2>${esc(s.t)}</h2>${body}${extra(s.x)}${s.sum ? `<div class="sum"><span class="nw">👉 한 줄 정리</span><p>${esc(s.sum)}</p></div>` : ''}</div>` };
    });
  }
  function lecture() {
    if (!D || document.querySelector('.jlec')) return;
    lecData().then(L => openLec(L)).catch(e => { if (root) { const b = root.querySelector('[data-lec]'); if (b) { b.textContent = '강의 자료를 못 받았어요 — 다시 누르기'; } } console.warn(e); });
  }
  function openLec(L) {
    if (!D || document.querySelector('.jlec')) return;
    const SL = lecSlides(L); let cur = 0;
    const CH = L.ch.map((c, i) => ({ n: c.n, a: c.a, first: SL.findIndex(s => s.ch === i), len: SL.filter(s => s.ch === i).length })).filter(c => c.len);
    const ov = document.createElement('div'); ov.className = 'jlec'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '에우레카 입문 강의'); ov.tabIndex = -1;
    ov.innerHTML = `<style>${LEC_CSS()}</style>
      <div class="lt"><b class="nw">🌀 에우레카 가이드</b><span class="lch nw"></span><span class="lpg nw"></span><button type="button" class="lb lf" title="전체 화면 (F)" aria-label="전체 화면">⛶</button><button type="button" class="lb lx2" title="닫기 (Esc)" aria-label="닫기">✕</button></div>
      <div class="lst">${SL.map((x, i) => `<section class="ls" data-i="${i}" style="--a:${x.a}" aria-hidden="true">${x.html}</section>`).join('')}</div>
      <div class="lnv"><button type="button" class="lbn lp">‹ 이전</button><div class="seg" role="group" aria-label="강 고르기">${CH.map((c, i) => `<button type="button" data-go="${c.first}" style="flex-grow:${c.len};--a:${c.a}" title="${i + 1}강 ${esc(c.n)}" aria-label="${i + 1}강 ${esc(c.n)}"><i></i></button>`).join('')}</div><button type="button" class="lbn ln2 p"></button></div>`;
    document.body.appendChild(ov);
    const S2 = [...ov.querySelectorAll('.ls')], SG = [...ov.querySelectorAll('.seg button')];
    const go = i => { i = Math.max(0, Math.min(SL.length - 1, i)); cur = i;
      S2.forEach((s, k) => { s.classList.toggle('cur', k === i); s.classList.toggle('past', k < i); s.setAttribute('aria-hidden', k === i ? 'false' : 'true'); if (k === i) { s.scrollTop = 0; const t = s.querySelector('.tx'); if (t) t.scrollTop = 0; } });
      ov.style.setProperty('--a', SL[i].a);
      CH.forEach((c, k) => { const f = i < c.first ? 0 : i >= c.first + c.len ? 1 : (i - c.first + 1) / c.len; SG[k].querySelector('i').style.width = (f * 100) + '%'; SG[k].classList.toggle('on', f > 0); });
      const c = L.ch[SL[i].ch] || {};
      ov.querySelector('.lch').textContent = `${SL[i].ch + 1}강 ${c.n || ''}`;
      ov.querySelector('.lpg').textContent = `${i + 1} / ${SL.length}`;
      ov.querySelector('.lp').disabled = i === 0;
      ov.querySelector('.ln2').textContent = i === SL.length - 1 ? '마치기 ✓' : '다음 →'; };
    const fs = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (ov.requestFullscreen) ov.requestFullscreen().catch(() => {}); };
    const close = () => { document.removeEventListener('keydown', key, true); if (document.fullscreenElement === ov) document.exitFullscreen().catch(() => {}); ov.classList.add('bye'); setTimeout(() => ov.remove(), 260); };
    const next = () => { if (cur === SL.length - 1) close(); else go(cur + 1); };
    const key = e => { if (!ov.isConnected) return; const k = e.key;
      if (k === 'Escape') { if (document.fullscreenElement) return; e.preventDefault(); close(); }
      else if (k === 'ArrowRight' || k === 'PageDown' || k === ' ') { e.preventDefault(); e.stopPropagation(); next(); }
      else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); e.stopPropagation(); go(cur - 1); }
      else if (k === 'Home') { e.preventDefault(); go(0); } else if (k === 'End') { e.preventDefault(); go(SL.length - 1); }
      else if (k === 'f' || k === 'F') { e.preventDefault(); fs(); } };
    document.addEventListener('keydown', key, true);
    ov.addEventListener('click', e => { const t = e.target;
      if (t.closest('.lx2')) return close(); if (t.closest('.lf')) return fs();
      if (t.closest('.lp')) return go(cur - 1); if (t.closest('.ln2')) return next();
      const g = t.closest('[data-go]'); if (g) return go(+g.dataset.go);
      const r = t.closest('[data-lecgo]'); if (r) { close(); try { sessionStorage.setItem('jamkeon.quest.go', 'eureka'); } catch (er) {} if (window.JamHub) window.JamHub.go('quest'); return; }
      if (t.closest('.lst') && !t.closest('a,button,input')) next(); });
    go(0); ov.focus(); fs();
  }
  const LEC_CSS = () => `.jlec{--a:#a78bfa;--e-fire:#d9483b;--e-ice:#2f9fd0;--e-wind:#2e9e6a;--e-earth:#a7792b;--e-bolt:#8b55d9;--e-water:#2f6fdb;position:fixed;inset:0;z-index:2147483000;background:#07080e;color:#fff;display:flex;flex-direction:column;padding:8px 12px 8px;gap:8px;font-family:${F};animation:lecIn .32s ease both;overflow:hidden;-webkit-font-smoothing:antialiased}
.jlec.bye{animation:lecOut .26s ease both}@keyframes lecIn{from{opacity:0}to{opacity:1}}@keyframes lecOut{to{opacity:0}}
.jlec .lt{display:flex;align-items:center;gap:10px;color:#8b90a8;min-height:34px;padding:0 4px}.jlec .lt>b{font-size:14px;color:#dfe2ef}
.jlec .lch{font-size:13px;font-weight:800;color:var(--a);margin-right:auto;overflow:hidden;text-overflow:ellipsis;min-width:0}
.jlec .lpg{font-size:13px;font-weight:800;color:#c9cde0;font-variant-numeric:tabular-nums}
.jlec .lb{all:unset;cursor:pointer;width:34px;height:34px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;color:#c9cde0;font-size:15px;flex:none}.jlec .lb:hover{background:#ffffff14}
.jlec .lst{flex:1;min-height:0;position:relative;cursor:pointer}
.jlec .ls{position:absolute;inset:0;display:grid;grid-template-columns:42% minmax(0,1fr);border-radius:18px;overflow:hidden;background:#13121d;box-shadow:0 0 0 1px #ffffff12 inset;opacity:0;transform:translateX(40px);transition:opacity .45s ease,transform .45s cubic-bezier(.2,.7,.2,1);pointer-events:none}
.jlec .ls.past{transform:translateX(-40px)}.jlec .ls.cur{opacity:1;transform:none;pointer-events:auto}
/* 왼쪽 그림 */
.jlec .art{position:relative;min-height:0;min-width:0;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:18px;background:radial-gradient(120% 90% at 30% 20%,color-mix(in srgb,var(--a) 30%,#1c1a2e),#100f19 75%)}
.jlec .art img{display:block;user-select:none;-webkit-user-drag:none}
.jlec .art-img{padding:0}
.jlec .ai{position:absolute;inset:0}.jlec .ai img{width:100%;height:100%;object-fit:cover}
.jlec .ai.ct img{object-fit:contain;padding:22px 22px 58px;box-sizing:border-box;position:relative}.jlec .ai.ct img.bg{position:absolute;inset:0;object-fit:cover;padding:0;filter:blur(28px) brightness(.45) saturate(1.3);transform:scale(1.2)}
.jlec .cap{position:absolute;left:14px;bottom:14px;max-width:calc(100% - 28px);display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:32px;line-height:32px;padding:0 14px 0;border-radius:999px;background:#07080ecc;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);border:1px solid #ffffff1f;font-size:15px;font-weight:700;color:#f1f2f8;overflow:hidden;text-overflow:ellipsis;z-index:2}
.jlec .art-map,.jlec .art-icons,.jlec .art-wheel,.jlec .art-quad{padding:18px 18px 58px}
.jlec .mp{width:100%;height:100%;display:flex;align-items:center;justify-content:center;min-height:0;container-type:size}
.jlec .mb{position:relative;width:min(100cqw,100cqh);height:min(100cqw,100cqh);border-radius:14px;flex:none}.jlec .mb>img{width:100%;height:100%;object-fit:cover;border-radius:14px;box-shadow:0 10px 30px #0007}
.jlec .pin{position:absolute;width:0;height:0;z-index:1}.jlec .pin i{position:absolute;left:-9px;top:-9px;width:18px;height:18px;border-radius:50%;background:var(--a);border:3px solid #fff;box-sizing:border-box;box-shadow:0 0 0 4px color-mix(in srgb,var(--a) 40%,transparent),0 2px 6px #0008;animation:pinP 1.8s ease-in-out infinite}
.jlec .pin.nm i{background:#f87171;box-shadow:0 0 0 4px #f8717166,0 2px 6px #0008}
@keyframes pinP{50%{box-shadow:0 0 0 9px color-mix(in srgb,var(--a) 0%,transparent),0 2px 6px #0008}}
.jlec .pin b{position:absolute;top:-13px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:26px;line-height:26px;padding:0 10px 1px;border-radius:8px;background:#0b0c14e6;border:1px solid #ffffff2e;font-size:13.5px;font-weight:800;color:#fff;white-space:nowrap;word-break:keep-all}
.jlec .pin.r b{left:14px}.jlec .pin.l b{right:14px}
.jlec .ig{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;width:100%;max-width:min(720px,100%)}
.jlec .ig.n3,.jlec .ig.n5,.jlec .ig.n6{grid-template-columns:repeat(3,minmax(0,1fr))}
.jlec .ig figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:8px;padding:14px 8px 12px;border-radius:16px;background:#ffffff0d;border:1px solid #ffffff14;min-width:0}
.jlec .ig img{width:clamp(60px,6.4vw,120px);height:auto;aspect-ratio:1;object-fit:contain;filter:drop-shadow(0 4px 10px #0008)}
.jlec .ig.big img{width:clamp(88px,9vw,156px)}.jlec .ig figure{padding:20px 10px 16px}
.jlec .ig figcaption{display:flex;flex-direction:column;align-items:center;gap:2px;text-align:center;max-width:100%}.jlec .ig figcaption b{font-size:clamp(13px,1.15vw,20px);color:#f1f2f8;overflow:hidden;text-overflow:ellipsis;max-width:100%}.jlec .ig figcaption small{font-size:clamp(12.5px,.9vw,16px);color:#a7acc4;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.jlec .wh{position:relative;width:min(100cqw,100cqh);height:min(100cqw,100cqh);flex:none}
.jlec .wr{position:absolute;inset:12%;border-radius:50%;border:3px dashed #ffffff30}
.jlec .we{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:4px}.jlec .we img{width:clamp(48px,6vw,88px);height:auto;filter:drop-shadow(0 3px 8px #000a)}
.jlec .we b{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:24px;line-height:24px;padding:0 10px 0;border-radius:999px;background:var(--c);font-size:13px;font-weight:800;color:#fff;text-shadow:0 1px 2px #0006}
.jlec .wc{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:clamp(14px,1.3vw,18px);font-weight:800;color:#c9cde0}
.jlec .qd{display:grid;grid-template-columns:1fr;gap:10px;width:100%;max-width:560px}
.jlec .qd figure{margin:0;position:relative;border-radius:12px;overflow:hidden;aspect-ratio:376/120;box-shadow:0 4px 14px #0007}.jlec .qd img{width:100%;height:100%;object-fit:cover}
.jlec .qd figcaption{position:absolute;inset:0;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 16px;background:linear-gradient(90deg,#000a,#0000 70%)}.jlec .qd b{font-size:clamp(16px,1.5vw,22px);text-shadow:0 2px 6px #000}.jlec .qd small{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:26px;line-height:26px;padding:0 10px 0;border-radius:999px;background:#07080ecc;font-size:13px;font-weight:800}
/* 오른쪽 글 */
.jlec .tx{display:flex;flex-direction:column;gap:clamp(8px,1.4vh,14px);padding:clamp(16px,2.6vh,30px) clamp(18px,2.2vw,36px) clamp(14px,2.2vh,26px);min-width:0;min-height:0;overflow:auto;scrollbar-width:none}.jlec .tx::-webkit-scrollbar{display:none}
.jlec .kk{color:var(--a);font-weight:800;font-size:clamp(13px,1.1vw,19px);letter-spacing:.02em}
.jlec h2{margin:0 0 clamp(2px,.6vh,8px);font-size:clamp(26px,3.3vw,58px);line-height:1.22;letter-spacing:-.03em;font-weight:900;word-break:keep-all;text-wrap:balance}
.jlec .pp,.jlec .ck{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:clamp(7px,1.1vh,12px);flex:1 1 auto}
.jlec .pp li,.jlec .ck li{flex:1 1 auto;max-height:150px}.jlec .pp li{display:flex;align-items:center;gap:14px;padding:clamp(10px,1.5vh,16px) clamp(12px,1.2vw,18px);border-radius:14px;background:#ffffff0b;border:1px solid #ffffff10}
.jlec .pn{flex:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:clamp(28px,2.1vw,36px);height:clamp(28px,2.1vw,36px);line-height:clamp(28px,2.1vw,36px);padding:0;border-radius:50%;background:var(--a);color:#0b0c14;font-weight:900;font-size:clamp(15px,1.1vw,19px)}
.jlec .pe{flex:none;font-size:clamp(20px,1.9vw,32px);line-height:1.3;width:1.3em;text-align:center}
.jlec .pt{font-size:clamp(16px,1.5vw,26px);line-height:1.6;color:#dfe2ef;word-break:keep-all;min-width:0}.jlec .pt b{color:#fff;font-weight:800;margin-right:4px}
.jlec .ck li{display:flex;align-items:center;gap:12px;padding:clamp(7px,1vh,11px) 14px;border-radius:12px;background:#ffffff0b;font-size:clamp(15px,1.35vw,21px);line-height:1.5;color:#e4e7f2;word-break:keep-all}.jlec .ck .bx{flex:none;width:22px;height:22px;border-radius:6px;border:2.5px solid var(--a);box-sizing:border-box}
.jlec .sum{margin-top:auto;display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:clamp(10px,1.5vh,15px) 16px;border-radius:14px;background:#fde68a;color:#3b2f00}
.jlec .sum>span{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:26px;line-height:26px;padding:0 10px 1px;border-radius:999px;background:#3b2f0014;font-size:13.5px;font-weight:900;flex:none}
.jlec .sum p{margin:0;font-size:clamp(16px,1.5vw,25px);font-weight:800;line-height:1.5;word-break:keep-all;flex:1;min-width:200px}
.jlec .ec{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:26px;line-height:26px;padding:0 0 0;min-width:52px;border-radius:999px;background:var(--c);font-size:13.5px;font-weight:800;color:#fff;text-shadow:0 1px 2px #0006;flex:none}
.jlec .xr{display:flex;flex-wrap:wrap;gap:8px}
.jlec .xp{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.jlec .xp>div{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:12px;background:#ffffff0b;font-size:clamp(13.5px,1.1vw,16px);color:#c9cde0;flex-wrap:wrap}.jlec .xp b{color:#fff}
.jlec .xc{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 14px}.jlec .xc>div{display:flex;flex-direction:column;gap:1px;min-width:0}.jlec .xc code{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:clamp(13px,1vw,15px);color:var(--a);font-weight:700}.jlec .xc span{font-size:clamp(12.5px,.95vw,14.5px);color:#a7acc4;line-height:1.45;word-break:keep-all}
.jlec .xt{display:flex;gap:8px;flex-wrap:wrap}.jlec .xt>div{flex:1;min-width:70px;display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 6px;border-radius:12px;background:#ffffff0b;border-top:3px solid #34d399}.jlec .xt>div.bad{border-top-color:#f87171}.jlec .xt small{font-size:12.5px;color:#a7acc4}.jlec .xt b{font-size:clamp(17px,1.5vw,22px);font-weight:900}
.jlec .xh{display:flex;gap:14px;flex-wrap:wrap}.jlec .xh span{display:inline-flex;align-items:center;gap:8px;font-size:15px;font-weight:800;color:#dfe2ef}.jlec .xh img{width:48px;height:auto;image-rendering:auto}
.jlec .lgo{all:unset;cursor:pointer;align-self:flex-start;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:40px;line-height:40px;padding:0 18px 0;border-radius:999px;background:var(--a);color:#0b0c14;font-weight:800;font-size:14.5px;white-space:nowrap}
/* 아래 넘기기 + 진행 막대 (강마다 한 칸) */
.jlec .lnv{display:flex;align-items:center;gap:12px;min-height:40px}
.jlec .seg{flex:1;display:flex;gap:4px;min-width:0}.jlec .seg button{all:unset;cursor:pointer;position:relative;height:16px;flex-basis:0;min-width:6px;display:flex;align-items:center}.jlec .seg button::before{content:"";position:absolute;left:0;right:0;top:6px;height:4px;border-radius:4px;background:#ffffff1f}
.jlec .seg i{position:relative;display:block;height:4px;border-radius:4px;background:var(--a);width:0;transition:width .35s ease}.jlec .seg button:focus-visible{outline:2px solid #fff;outline-offset:2px;border-radius:4px}
.jlec .lbn{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:40px;line-height:40px;padding:0 18px 0;border-radius:999px;color:#c9cde0;font-weight:800;font-size:14.5px;white-space:nowrap;flex:none}.jlec .lbn:hover{background:#ffffff10}.jlec .lbn.p{color:#0b0c14;background:var(--a)}.jlec .lbn.p:hover{filter:brightness(1.08)}.jlec .lbn:disabled{opacity:.3;cursor:default;background:none}
.jlec :focus-visible{outline:2px solid var(--a);outline-offset:2px}
.jlec .ls.cur .tx>*{animation:up .5s cubic-bezier(.2,.7,.2,1) both}.jlec .ls.cur .tx>*:nth-child(2){animation-delay:.04s}.jlec .ls.cur .tx>*:nth-child(3){animation-delay:.08s}.jlec .ls.cur .tx>*:nth-child(n+4){animation-delay:.12s}@keyframes up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@media(max-height:720px) and (min-width:761px){.jlec .pp li{padding:8px 12px}.jlec .pt{font-size:15px;line-height:1.5}.jlec h2{font-size:clamp(22px,2.4vw,34px)}}
@media(max-width:760px){.jlec{padding:6px 8px 6px;gap:6px}.jlec .lt{gap:6px}.jlec .lt>b{font-size:13px}.jlec .lch{font-size:12px}
.jlec .ls{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr);overflow:auto;scrollbar-width:none;border-radius:14px}.jlec .ls::-webkit-scrollbar{display:none}
.jlec .art{height:36vh;min-height:220px;padding:12px}.jlec .art-img{padding:0}.jlec .art-map,.jlec .art-icons,.jlec .art-wheel,.jlec .art-quad{padding:10px 10px 50px}
.jlec .cap{left:10px;bottom:10px;max-width:calc(100% - 20px);font-size:12.5px;height:28px;line-height:28px}
.jlec .ig{gap:8px}.jlec .ig figure{padding:8px 4px}.jlec .ig img{width:44px}.jlec .ig.big img{width:64px}.jlec .ig figcaption b{font-size:12.5px}.jlec .ig figcaption small{font-size:11.5px}
.jlec .art-map{height:auto;aspect-ratio:1/1.1;max-height:none}.jlec .qd{gap:6px;grid-template-columns:1fr 1fr}.jlec .qd figure{aspect-ratio:376/150}.jlec .qd figcaption{flex-direction:column;align-items:flex-start;justify-content:center;gap:4px}.jlec .qd figcaption{padding:0 10px}.jlec .qd b{font-size:15px}.jlec .qd small{font-size:12px;height:24px;line-height:24px}
.jlec .pin b{font-size:11px;height:20px;line-height:20px;padding:0 6px 1px;top:-10px;border-radius:6px}.jlec .pin.r b{left:10px}.jlec .pin.l b{right:10px}.jlec .pin i{width:14px;height:14px;left:-7px;top:-7px;border-width:2.5px}
.jlec .tx{overflow:visible;padding:14px 14px 16px;gap:10px}.jlec h2{font-size:23px}.jlec .kk{font-size:12.5px}
.jlec .pp li{gap:9px;padding:10px 11px}.jlec .pn{width:24px;height:24px;line-height:24px;font-size:13px}.jlec .pe{font-size:18px}.jlec .pt{font-size:15px;line-height:1.55}
.jlec .xp{grid-template-columns:repeat(2,minmax(0,1fr))}.jlec .xc{grid-template-columns:1fr}.jlec .sum p{min-width:0;font-size:15px}
.jlec .lnv{gap:6px}.jlec .lbn{padding:0 12px 0;font-size:13.5px}}
@media(prefers-reduced-motion:reduce){.jlec,.jlec .ls,.jlec .ls.cur *,.jlec .pin i{animation:none!important;transition:none!important}}`;
  /* ---------- 딥던전 ---------- */
  // 데이터: data/field/dd/<키>.json (common = 처음이라면 · potd/hoh/eo/pt = 던전별) · 고를 때 받음
  // S.dk = 'start' | 던전 키 · S.db = { 던전 키: 층 구간 순번 } (이 브라우저에만 · 고른 칸 기억용)
  const DDID = { 1: 'potd', 2: 'hoh', 3: 'eo', 4: 'pt' };
  const DDC = {}, DDP = {};
  function ddGet(k) {
    if (DDC[k]) return DDC[k];
    if (!DDP[k]) DDP[k] = fetch(BASE + 'data/field/dd/' + k + '.json?v=' + VER).then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(j => { DDC[k] = j; }).catch(() => { DDP[k] = 'err'; }).then(() => { if (root && S.tab === 'dd') draw(); });
    return null;
  }
  const ddErr = k => DDP[k] === 'err';
  const ddList = c => ((c && c.unlock && c.unlock.list) || []).map(d => Object.assign({ key: DDID[(d.id || {}).deepDungeon] }, d)).filter(d => d.key && d.inKR !== false);
  const ddFl = (k, n) => k === 'pt' ? `제${n}순례길` : `${n}층`;
  const ddBand = f => Math.ceil(f / 10) - 1;
  // "6~9" · "4~5층" · "99층" · "1~199 (보물상자)" · "전 구간" · "51~" · 21 → [처음, 끝]
  function ddRng(s, max) {
    s = String(s == null ? '' : s);
    if (/전\s*구간/.test(s)) return [1, max];
    const m = s.match(/(\d+)\s*~\s*(\d+)?/); if (m) return [+m[1], m[2] ? +m[2] : max];
    const n = s.match(/\d+/); return n ? [+n[0], +n[0]] : null;
  }
  // 보상 설명 글에서 「몇 층을 깨면」을 찾아 층 구간 순번으로 (못 찾으면 빈 묶음 → 「그 밖의 보상」)
  function ddRwBands(how, max, boss) {
    let t = String(how || ''); const out = new Set();
    if (!/층|B\d|순례길/.test(t)) return out;
    t = t.replace(/(B|제)?\s*(\d+)\s*~\s*(?:B|제)?\s*(\d+)\s*(층|순례길)?/g, (all, p, a, b, u) => {
      if (!p && !u) return all; a = +a; b = +b; if (b > max || a > b) return ' ';
      if (a <= 1) out.add(ddBand(b)); else for (let i = ddBand(a); i <= ddBand(b); i++) out.add(i);
      return ' ';
    });
    const re = /([+(]?)(\d+)(?![\d,])/g; let m;
    while ((m = re.exec(t))) {
      if (m[1]) continue;
      if (/^\s*(개|회|레벨|단계|%|\)|분|초|명|등급|씩|층마다)/.test(t.slice(m.index + m[0].length, m.index + m[0].length + 4))) continue;
      let n = +m[2]; if (n > 1 && n % 10 === 1) n -= 1;
      if (n >= 10 && n <= max && (n % 10 === 0 || boss.has(n))) out.add(ddBand(n));
    }
    return out;
  }
  const ddTips = (tips, cls) => { const t = (tips || []).filter(Boolean); return t.length ? `<ul class="${cls || 'ddt'}">${t.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''; };
  const ddWarn = w => w ? `<p class="ddwarn"><b class="nw">⚠️ 주의</b><span>${esc(w)}</span></p>` : '';
  function ddItem(it) {
    let where = [];
    const rest = (it.tips || []).filter(t => { const m = String(t).match(/^쓸 수 있는 곳:\s*(.+)$/); if (m) { where = m[1].split(/\s*·\s*/); return false; } return true; });
    return `<div class="ddi"><h4>${esc(it.name)}</h4>${where.length ? `<div class="ddw">${where.map(w => `<span class="pl ac">${esc(w)}</span>`).join('')}</div>` : ''}${it.desc ? `<p>${esc(it.desc)}</p>` : ''}${ddTips(rest)}${ddWarn(it.warn)}</div>`;
  }
  const DDE = { concept: '🏰', progress: '💾', aetherpool: '🗡️', pomanders: '🏺', special: '✨', traps: '💥', coffers: '🎁', heal: '💚', exit: '🌀', beginner: '🔰', achievements: '🏆' };
  const ddSec = (s, sm) => s ? `<section class="card dds" data-dds="${esc(s.id)}"><h3>${DDE[s.id] || '📘'} ${esc(s.title)}</h3><div class="ddg${sm ? ' sm' : ''}">${(s.items || []).map(ddItem).join('')}</div></section>` : '';
  const ddLoad = (k, nm) => ddErr(k)
    ? `<div class="card"><div class="none">${esc(nm || '딥던전')} 자료를 못 받았어요. <button type="button" class="bt gh" data-ddre="${esc(k)}">다시 받기</button></div></div>`
    : `<div class="card"><div class="none">${esc(nm || '딥던전')} 자료를 받는 중이에요…</div></div>`;
  function dd() {
    const c = ddGet('common');
    if (!c) return ddLoad('common');
    const L = ddList(c); if (S.dk !== 'start' && !L.some(d => d.key === S.dk)) S.dk = 'start';
    const bar = `<div class="zbar ddz" role="tablist" aria-label="딥던전 고르기"><button type="button" class="zt${S.dk === 'start' ? ' on' : ''}" data-dk="start">🔰 처음이라면</button>${L.map(d => `<button type="button" class="zt${S.dk === d.key ? ' on' : ''}" data-dk="${d.key}">${esc(d.name)} <i>${esc(d.lv)}</i></button>`).join('')}</div>`;
    if (S.dk === 'start') return bar + ddStart(c, L);
    const cur = L.find(d => d.key === S.dk), j = ddGet(S.dk);
    return bar + (j ? ddOne(j, cur) : ddLoad(S.dk, cur.name));
  }
  // 🔰 처음이라면 (공통)
  function ddStart(c, L) {
    const sec = id => (c.sections || []).find(s => s.id === id);
    const po = sec('pomanders'), pItems = po ? po.items.filter(it => typeof it.id === 'number') : [], pNote = po ? po.items.filter(it => typeof it.id !== 'number') : [];
    const pGroup = (t, list) => list.length ? `<h5 class="ddh5">${esc(t)} <span class="pl">${list.length}종</span></h5><div class="ddg sm">${list.map(ddItem).join('')}</div>` : '';
    const intro = sec('concept');
    return `<div class="ddv">
      <section class="card ddhero"><div class="ddh"><h2>🏰 딥 던전이란</h2><span class="pl ac">${esc(L.length)}곳</span></div>
        <p class="dd-lead">${esc((c.unlock && c.unlock.desc) || '')}</p>
        ${intro ? `<div class="ddg">${intro.items.map(ddItem).join('')}</div>` : ''}</section>
      <section class="card dds"><h3>🗝️ 시작 조건 (해금 퀘스트)</h3><div class="ddq">${L.map(d => { const q = d.quest || {}; return `<div class="ddqc">
          <div class="ddqh"><b class="nw">${esc(d.name)}</b><span class="pl">레벨 ${esc(d.lv)}</span><span class="pl">${esc(d.key === 'pt' ? d.floors + '순례길' : d.floors + '층')}</span></div>
          <div class="ddk"><span class="kl nw">해금 퀘스트</span><span><b>「${esc(q.name)}」</b>${q.lv ? ` <span class="sub nw">(레벨 ${esc(q.lv)})</span>` : ''}</span></div>
          <div class="ddk"><span class="kl nw">받는 곳</span><span><b class="nw">${esc(q.place)}</b> · <span class="nw">${esc(q.npc)}</span> ${xy(q.x, q.y)}</span></div>
          ${q.prev ? `<div class="ddk"><span class="kl nw">먼저 깰 퀘스트</span><span>「${esc(q.prev.name)}」</span></div>` : ''}
          <button type="button" class="bt" data-dk="${d.key}">공략 보기 →</button></div>`; }).join('')}</div>
        ${c.unlock && c.unlock.note ? `<p class="note">${esc(c.unlock.note)}</p>` : ''}</section>
      ${ddSec(sec('progress'))}${ddSec(sec('aetherpool'))}
      ${po ? `<section class="card dds" data-dds="pomanders"><h3>🏺 ${esc(po.title)}</h3><p class="dd-lead">보물상자(금)에서 나오는 한 번 쓰는 도구예요. 던전마다 쓸 수 있는 것이 달라서, 알약에 쓸 수 있는 곳을 적어 두었어요.</p>
        ${pNote.length ? `<div class="ddg">${pNote.map(ddItem).join('')}</div>` : ''}
        ${pGroup('마토기', pItems.filter(it => /^마토기/.test(it.name)))}${pGroup('마과학기', pItems.filter(it => /^마과학기/.test(it.name)))}</section>` : ''}
      ${ddSec(sec('special'))}${ddSec(sec('traps'))}${ddSec(sec('coffers'))}${ddSec(sec('heal'))}${ddSec(sec('exit'))}${ddSec(sec('beginner'))}
      ${ddSec(sec('achievements'), 1)}
      ${(c.rewards || []).length ? `<section class="card dds"><h3>🎁 어느 던전에서나 받는 것</h3><div class="ddg">${c.rewards.map(r => `<div class="ddi"><h4>${esc(r.name)}</h4><div class="ddw"><span class="pl">${esc(r.kind)}</span></div><p>${esc(r.how)}</p></div>`).join('')}</div></section>` : ''}
    </div>`;
  }
  // 던전 하나
  function ddOne(j, cur) {
    const k = j.key, max = +j.floors || 100, nb = Math.ceil(max / 10), u = j.unlock || {}, q = (cur && cur.quest) || {};
    const boss = new Set((j.bosses || []).map(b => +b.floor));
    let bi = S.db && S.db[k] != null ? +S.db[k] : 0; if (!(bi >= 0 && bi < nb)) bi = 0;
    const a = bi * 10 + 1, b = Math.min(max, bi * 10 + 10), ov = r => r && r[0] <= b && r[1] >= a;
    // 들어가는 곳 · 조건
    const en = u.entry || u.entrance || {}, nm = x => x && typeof x === 'object' ? x.name : x;
    const enZone = nm(en.zone), enPlace = nm(en.place), enNpc = nm(en.npc);
    const need = [].concat(u.need || u.rules || []);
    if (u.quest && u.quest.pre && !need.some(t => String(t).includes(u.quest.pre.name))) need.unshift(`퀘스트 「${u.quest.pre.name}」 완료`);
    const more = (u.more || []).map(m => `<li><b>「${esc(nm(m.quest))}」</b>${m.lv ? ` <span class="sub nw">(레벨 ${esc(m.lv)})</span>` : ''} — ${esc(m.what)}</li>`);
    if (u.midway) more.push(`<li><b>「${esc(nm(u.midway.quest))}」</b> — ${esc(u.midway.note)}</li>`);
    const head = `<section class="card ddhero"><div class="ddh"><h2>${esc(j.name)}</h2><span class="pl">레벨 ${esc(Array.isArray(j.lv) ? j.lv.join('~') : j.lv)}</span><span class="pl">${esc(k === 'pt' ? max + '순례길' : max + '층')}</span><span class="pl">10${k === 'pt' ? '순례길' : '층'}씩 한 묶음</span></div>
      ${u.note ? `<p class="dd-lead">${esc(u.note)}</p>` : ''}
      <div class="ddq">
        <div class="ddqc"><div class="ddqh"><b>🚪 들어가는 곳</b></div>
          ${enPlace || enZone ? `<div class="ddk"><span class="kl nw">장소</span><span><b class="nw">${esc([enZone, enPlace].filter(Boolean).join(' '))}</b> ${xy(en.x, en.y)}</span></div>` : ''}
          ${enNpc ? `<div class="ddk"><span class="kl nw">말 걸 NPC</span><span class="nw">${esc(enNpc)}</span></div>` : ''}</div>
        <div class="ddqc"><div class="ddqh"><b>🗝️ 해금 퀘스트</b></div>
          <div class="ddk"><span class="kl nw">퀘스트</span><span><b>「${esc(q.name || (u.quest || {}).name)}」</b>${q.lv ? ` <span class="sub nw">(레벨 ${esc(q.lv)})</span>` : ''}</span></div>
          ${q.place ? `<div class="ddk"><span class="kl nw">받는 곳</span><span><b class="nw">${esc(q.place)}</b> · <span class="nw">${esc(q.npc)}</span> ${xy(q.x, q.y)}</span></div>` : ''}</div>
        ${need.length ? `<div class="ddqc"><div class="ddqh"><b>✅ 들어가려면</b></div>${ddTips(need, 'ddt big')}</div>` : ''}
      </div>
      ${more.length ? `<h5 class="ddh5">이어지는 퀘스트</h5><ul class="ddt big">${more.join('')}</ul>` : ''}</section>`;
    // 층 구간 띠
    const bands = `<div class="bands ddbs" aria-label="층 구간">${Array.from({ length: nb }, (_, i) => `<button type="button" class="lvb ddb${i === bi ? ' on' : ''}" data-ddb="${i}"${boss.has(i * 10 + 10) || boss.has(i * 10 + 9) ? '' : ' data-nb="1"'}>${k === 'pt' ? '제' : ''}${i * 10 + 1}~${Math.min(max, i * 10 + 10)}</button>`).join('')}</div>`;
    // 구간 안 내용
    const bs = (j.bosses || []).filter(x => ddBand(+x.floor) === bi);
    const bossHtml = bs.length ? bs.map(x => `<div class="ddboss"><div class="ddbh"><span class="pl warn">${esc(ddFl(k, x.floor))} 보스</span>${x.same ? `<span class="pl">${esc(ddFl(k, x.same))} 보스와 같은 기술</span>` : ''}<h3>${esc(x.name)}</h3></div>
        <ol class="ddm">${(x.mech || []).map((m, i) => `<li><div class="ddmh"><span class="ddn">${i + 1}</span>${m.name ? `<b>${esc(m.name)}</b>` : `<span class="ddnn">${esc(m.what || '')}</span>`}</div>${m.desc ? `<p>${esc(m.desc)}</p>` : ''}${m.how ? `<div class="how"><b class="nw">피하는 법</b><span>${esc(m.how)}</span></div>` : ''}</li>`).join('')}</ol>
        ${(x.adds || []).length ? `<h5 class="ddh5">같이 나오는 쫄</h5><div class="ddw">${x.adds.map(d => `<span class="pl">${esc(d.name)}</span>`).join('')}</div>${x.adds.filter(d => d.note).map(d => `<p class="note sub">${esc(d.note)}</p>`).join('')}` : ''}
        ${(x.tips || []).length ? `<div class="tip"><b>💡 요령</b>${ddTips(x.tips, 'ddt tp2')}</div>` : ''}</div>`).join('')
      : `<div class="ddboss none2"><h3>이 구간에는 보스가 없어요</h3><p>마지막 층의 출구까지 가면 이 묶음이 끝납니다. 아래 위험한 마물만 조심하세요.</p></div>`;
    const dz = (j.dangers || []).map(d => ({ d, r: ddRng(d.floors, max) })).filter(o => ov(o.r)).sort((x, y) => (x.r[1] - x.r[0]) - (y.r[1] - y.r[0]) || x.r[0] - y.r[0]);
    const dzHtml = dz.length ? dz.map(({ d }) => `<div class="ddi dz"><div class="ddbh"><h4>${esc(d.name)}</h4><span class="pl">${esc(/층|순례길|구간|\(/.test(String(d.floors)) ? d.floors : d.floors + (k === 'pt' ? '순례길' : '층'))}</span></div>
        ${d.why ? `<p><b>왜 위험한가요</b> ${esc(d.why)}</p>` : ''}${d.how ? `<div class="how"><b class="nw">대처법</b><span>${esc(d.how)}</span></div>` : ''}
        ${(d.skills || []).length ? `<div class="ddw">${d.skills.map(s => `<span class="pl warn">${esc(s.name)}</span>`).join('')}</div>` : ''}</div>`).join('')
      : `<div class="none">이 구간에 따로 적어 둔 위험한 마물은 없어요.</div>`;
    const span = (max - 1) - 5, notes = [];
    for (const s of j.sections || []) for (const it of s.items || []) { if (it.floor == null) continue; const r = ddRng(it.floor, max); if (r && r[1] - r[0] < span && ov(r)) notes.push(it); }
    const rw = (j.rewards || []).map(r => ({ r, s: ddRwBands(r.how, max, boss) }));
    const rwHere = rw.filter(o => o.s.has(bi)), rwElse = rw.filter(o => !o.s.size);
    const rwCard = r => `<div class="ddi"><div class="ddbh"><h4>${esc(r.name)}</h4><span class="pl ok">${esc(r.kind)}</span></div><p>${esc(r.how)}</p></div>`;
    const band = `<section class="card dds"><div class="ddh"><h3>🧭 층 구간 고르기</h3><span class="sub">구간을 누르면 그 구간의 보스 · 위험한 마물 · 보상을 보여 드려요.</span></div>${bands}
      <div class="ddcur"><b class="nw">${esc(k === 'pt' ? `제${a}~${b}순례길` : `${a}~${b}층`)}</b></div>
      <div class="ddband"><div class="ddl">${bossHtml}</div>
        <div class="ddr">${notes.length ? `<div class="ddbox"><h4 class="ddbt">📌 이 구간에서 알아 둘 것</h4><div class="ddg one">${notes.map(ddItem).join('')}</div></div>` : ''}
          <div class="ddbox"><h4 class="ddbt">☠️ 조심할 마물 <span class="pl">${dz.length}</span></h4><div class="ddg one">${dzHtml}</div></div>
          ${rwHere.length ? `<div class="ddbox"><h4 class="ddbt">🎁 이 구간을 깨면</h4><div class="ddg one">${rwHere.map(o => rwCard(o.r)).join('')}</div></div>` : ''}</div></div></section>`;
    const secs = (j.sections || []).map((s, i) => `<details class="acc" data-acc="dd-${esc(k)}-${esc(s.id)}"${i === 0 ? ' open' : ''}><summary>${esc(s.title)} <span class="pl">${(s.items || []).length}</span></summary><div class="bd"><div class="ddg">${(s.items || []).map(ddItem).join('')}</div></div></details>`).join('');
    return `<div class="ddv">${head}${band}
      ${rwElse.length ? `<section class="card dds"><h3>🎁 그 밖의 보상</h3><div class="ddg">${rwElse.map(o => rwCard(o.r)).join('')}</div></section>` : ''}
      ${secs ? `<section class="card dds"><h3>📘 이 던전 기본 정보</h3>${secs}</section>` : ''}</div>`;
  }
  function tabs() { return TABS.filter(t => t[0] === 'bz' || can('field.' + t[0])); }
  function draw() {
    if (!root) return;
    const T = tabs(); if (!T.some(t => t[0] === S.tab)) S.tab = (T.find(t => !t[3]) || T[0])[0];
    const now = Date.now();
    const body = S.tab === 'eureka' ? eureka(now) : S.tab === 'dd' ? dd() : `<div class="card soon"><b>⚔️ 보즈야 · 초승달</b><p>정리는 준비 중이에요. 먼저 딥던전 · 에우레카부터 채워 두었어요.</p></div>`;
    const y = host ? host.scrollTop : 0, wy = window.scrollY;
    const open = [...root.querySelectorAll('details.acc')].reduce((o, d) => (o[d.dataset.acc] = d.open, o), {});
    root.innerHTML = `<div class="jfd"><div class="hd"><div><h1 class="nw">특수필드</h1><p class="lead">딥던전 · 에우레카를 한곳에서 봐요. 지금 날씨로 나올 수 있는 마물, 지도 위치, 레벨 구간마다 할 일을 정리했어요.</p></div><span class="pl sv"></span></div>
      <div class="tabs">${T.map(t => `<button type="button" class="tab${S.tab === t[0] ? ' on' : ''}" data-ft="${t[0]}">${t[1]} ${esc(t[2])}${t[3] ? ' <small>준비 중</small>' : ''}</button>`).join('')}</div>${body}</div>`;
    for (const k in open) { const d = root.querySelector(`details.acc[data-acc="${k}"]`); if (d) d.open = open[k]; }
    badge(); if (host) host.scrollTop = y; window.scrollTo(0, wy);
    wireMap(); placePop();
    slide(root, '.tabs', '.tab.on'); slide(root, '.zbar', '.zt.on'); slide(root, '.bands', '.lvb.on');
  }
  // 1분마다 시계 · 날씨 · 목록 · 지도만 다시 (검색칸 · 펼친 칸은 그대로)
  // 바뀐 곳만 고침 (지도 그림을 다시 받지 않아 깜빡이지 않음 · 확대 상태 · 스크롤 그대로)
  //   style 은 건드리지 않음 (확대 · 이름표 · 말풍선 위치를 스크립트가 잡음) · 확대 버튼(pz-*)은 남김
  const PZK = /^pz-/;
  function morph(a, b, top) {
    if (a.nodeType === 3) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    if (!top) {
      for (const at of [...a.attributes]) if (at.name !== 'style' && at.name !== 'class' && !b.hasAttribute(at.name)) a.removeAttribute(at.name);
      for (const at of [...b.attributes]) {
        if (at.name === 'style') { if (!a.hasAttribute('style')) a.setAttribute('style', at.value); continue; }
        if (at.name === 'class') { const keep = [...a.classList].filter(c => PZK.test(c) || c === 'ok'); const v = [...new Set(at.value.split(/\s+/).filter(Boolean).concat(keep))].join(' '); if (a.getAttribute('class') !== v) a.setAttribute('class', v); continue; }
        if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
      }
    }
    const A = [...a.childNodes].filter(n => !(n.nodeType === 1 && [...n.classList].some(c => PZK.test(c))) && n.nodeType !== 8), B = [...b.childNodes].filter(n => n.nodeType !== 8);
    for (let i = 0; i < B.length; i++) {
      const x = A[i], y = B[i];
      if (!x) { a.appendChild(y.cloneNode(true)); continue; }
      if (x.nodeType !== y.nodeType || (x.nodeType === 1 && (x.tagName !== y.tagName || (x.tagName === 'IMG' && x.getAttribute('src') !== y.getAttribute('src'))))) { a.replaceChild(y.cloneNode(true), x); continue; }
      if (x.nodeType === 1 && x.outerHTML === y.outerHTML) continue;
      morph(x, y);
    }
    for (let i = B.length; i < A.length; i++) A[i].remove();
  }
  function patch(el, html) { const t = document.createElement(el.tagName); t.innerHTML = html; morph(el, t, true); }
  function tick() {
    if (!root || !D || S.tab !== 'eureka') return;
    const z = zone(), now = Date.now();
    const st = root.querySelector('[data-r="strip"]'); if (st) patch(st, strip(z, now));
    const ls = root.querySelector('[data-r="list"]'); if (ls) patch(ls, listHtml(z, now));
    const mp = root.querySelector('[data-r="map"]'); if (mp) { const p = mp.querySelector('.pop'), sc = p ? p.scrollTop : 0; patch(mp, mapCard(z, now)); const p2 = mp.querySelector('.pop'); if (p2) p2.scrollTop = sc; wireMap(); placePop(); }
  }
  function redrawPart() { // 목록 · 지도만 (검색 입력 중)
    const z = zone(), now = Date.now();
    const ls = root.querySelector('[data-r="list"]'); if (ls) ls.innerHTML = listHtml(z, now);
  }

  /* ---------- 동작 ---------- */
  function onClick(e) {
    if (e.target.closest('[data-lec]')) { lecture(); return; }
    const b = e.target.closest('button,[data-sel]'); if (!b || !root.contains(b)) return;
    const d = b.dataset;
    if (d.ft) { S.tab = d.ft; save(); draw(); return; }
    if (d.dk) { S.dk = d.dk; save(); draw(); if (!b.closest('.zbar')) { const z = root.querySelector('.jfd .ddz'); if (z) z.scrollIntoView({ behavior: 'smooth', block: 'start' }); } return; }
    if (d.ddb != null) { S.db[S.dk] = +d.ddb; save(); draw(); return; }
    if (d.ddre) { delete DDP[d.ddre]; draw(); return; }
    if (d.z != null) { S.z = +d.z; S.sel = 0; S.band = -1; S.q = ''; save(); draw(); return; }
    if (d.done) { const k = +d.done; if (S.done[k]) delete S.done[k]; else S.done[k] = 1; save(true); const y = host ? host.scrollTop : 0; tick(); if (host) host.scrollTop = y; return; }
    if (d.sel) { const k = +d.sel; S.sel = S.sel === k && b.classList.contains('nm') ? 0 : k; save(); tick();
      if (S.sel && b.classList.contains('ib')) { const mc = root.querySelector('.jfd .mapc'), r = mc && mc.getBoundingClientRect(); if (r && (r.top < 0 || r.top > innerHeight * .5) && getComputedStyle(root.querySelector('.jfd .grid')).gridTemplateColumns.split(' ').length < 2) mc.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      return; }
    if (d.close != null) { S.sel = 0; save(); tick(); return; }
    if (d.lay) { S.L[d.lay] = S.L[d.lay] ? 0 : 1; save(); const y = host ? host.scrollTop : 0; const sd = root.querySelector('.jfd .side'); if (sd) { sd.innerHTML = sideHtml(zone(), Date.now()); } tick(); if (host) host.scrollTop = y; return; }
    if (d.band != null) { S.band = +d.band; save(); draw(); return; }
    if (d.ord) { S.ord = d.ord; save(); redrawPart(); return; }
    if (d.lz != null) { S.lz = d.lz; save(); draw(); return; }
    if (d.ba != null) { S.ba = !(S.ba == null ? zone().key === 'hydatos' : S.ba); save(); const c = root.querySelector('[data-r="ba"]'); if (c) c.innerHTML = baHtml(zone()); return; }
  }
  function onInput(e) {
    const t = e.target; if (!t.classList || !t.classList.contains('srch')) return;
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
.jfd .pl,.jfd .tab,.jfd .zt,.jfd .bt,.jfd .xy,.jfd .lvb,.jfd .ord button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;line-height:1;white-space:nowrap;word-break:keep-all;flex:none;font-family:${F}}.jfd .pl.pl,.jfd .lvb.lvb,.jfd .lvn.lvn{padding-top:1px;padding-bottom:0}.jfd .ord.ord button{height:24px;line-height:24px;padding:1px 8px 0}@media(max-resolution:.85dppx){.jfd .pl.pl,.jfd .lvb.lvb,.jfd .lvn.lvn,.jfd .ord.ord button{padding-top:0}}.jfd .xy.xy{padding-top:0;padding-bottom:0}.jfd .pl.pl{line-height:22px}.jfd .pl.ck2.ck2{line-height:18px}.jfd .pl.sv.sv{line-height:28px}.jfd .xy.xy{line-height:20px}.jfd .lvb.lvb{line-height:28px}.jfd .lvn.lvn{line-height:22px}
.jfd .pl{height:22px;line-height:22px;padding:0 9px;border-radius:999px;font-size:11.5px;font-weight:700;background:var(--soft);color:var(--sub)}
.jfd .lecbar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;padding:14px 16px;border-radius:16px;background:linear-gradient(135deg,#1b2444,#3a2a78);color:#fff}.jfd .lecbar>div{display:flex;flex-direction:column;gap:4px;min-width:0}.jfd .lecbar b{font-size:15px}.jfd .lecbar .sub{font-size:12.5px;color:#c9cfe6}.jfd .lecgo{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:38px;line-height:38px;padding:1.5px 18px 0;border-radius:999px;background:#7dd3fc;color:#0f1426;font-weight:800;font-size:14px;white-space:nowrap;flex:none;transition:transform .15s}.jfd .lecgo:hover{transform:translateY(-1px)}.jfd .lecgo:focus-visible{outline:2px solid #fff;outline-offset:2px}
.jfd .pl.ok{background:var(--okb);color:var(--okt)}.jfd .pl.wx{background:var(--wb);color:var(--wt)}.jfd .pl.ac{background:var(--acb);color:var(--act)}.jfd .pl.warn{background:var(--warnb);color:var(--warn)}
.jfd .pl.ck2{height:18px;line-height:18px;padding:0 6px;font-size:10.5px;background:transparent;box-shadow:inset 0 0 0 1px var(--ln);color:var(--sub);margin-left:6px;font-weight:600}
.jfd .pl.sv{height:28px;line-height:28px;padding:0 12px;font-size:12px;margin-top:14px}.jfd .pl.sv.on{background:var(--okb);color:var(--okt)}.jfd .pl.sv.bad{background:var(--badb);color:var(--bad)}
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
.jfd .soon b{font-size:18px}.jfd .soon p{margin-top:8px}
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
.jfd .it.dim{opacity:.45}.jfd .it.dn .nmn{color:var(--sub);text-decoration:line-through;text-decoration-color:rgba(120,110,150,.5)}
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
.jfd .mk.nm:hover{transform:translate(-50%,-50%) scale(1.15)}
.jfd .mk.nm.dim{opacity:.4}.jfd .mk.nm.dn{filter:grayscale(.6) brightness(.9)}
.jfd .mk.nm.live{box-shadow:0 0 0 4px rgba(22,163,106,.6),0 2px 6px rgba(0,0,0,.35)}
.jfd .mk.nm.sel{width:32px;height:32px;font-size:12.5px;outline:3px solid var(--ac);outline-offset:1px;z-index:3;opacity:1}
.jfd .mk.ar{color:#3d3424;font:700 11px/1 ${F};text-shadow:0 0 3px #f3ecd9,0 0 3px #f3ecd9,0 0 3px #f3ecd9;padding-top:1px;pointer-events:none}
.jfd .mk.tr{width:12px;height:12px;border-radius:3px;background:#fff;border:2px solid #333;opacity:.9;pointer-events:none}
.jfd .mk.tr.on{width:16px;height:16px;border-color:var(--ac);border-width:3px;opacity:1;z-index:2}
.jfd .mk.tl{height:20px;padding:1.5px 7px 0;border-radius:6px;background:rgba(29,26,43,.82);color:#fff;font:700 11px/1 ${F};transform:translate(-50%,calc(-50% - 20px));pointer-events:none;z-index:3}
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
.jfd .pop{position:static;z-index:5;width:auto;max-height:calc(100vh - 150px);overflow:auto;background:var(--card);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid var(--in);border-radius:16px;box-shadow:0 14px 34px rgba(0,0,0,.2);padding:12px 14px;font-size:12.5px;left:14px;top:14px}
.jfd .ph1{display:flex;align-items:center;gap:7px}.jfd .ph1 b{font-size:15px;min-width:0;overflow:hidden;text-overflow:ellipsis}.jfd .ph1 .pl{margin-left:auto}
.jfd .px{all:unset;cursor:pointer;width:26px;height:26px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;color:var(--sub);font-size:13px;flex:none}.jfd .px:hover{background:var(--soft)}
.jfd .fk{color:var(--sub);margin-top:2px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.jfd .pop .rw{display:flex;align-items:center;gap:6px;margin-top:7px;flex-wrap:wrap}
.jfd .sec{margin-top:10px;padding-top:8px;border-top:1px solid var(--ln)}.jfd .st{font-weight:800;font-size:12.5px;margin-bottom:5px;display:flex;align-items:center}
.jfd .drops{display:flex;gap:5px;flex-wrap:wrap}.jfd .dr{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:8px;background:var(--soft);font-weight:600}.jfd .dr em{font-style:normal;color:var(--sub);font-weight:700}
.jfd .mech{margin:0;padding-left:16px}.jfd .mech li{margin:3px 0;color:var(--sub)}.jfd .mech li b{color:var(--tx)}.jfd .mech li b.en{font-style:italic;font-weight:600}
.jfd .tip,.jfd .tp{margin-top:10px;background:var(--wb);border-radius:12px;padding:8px 11px;font-size:12.5px;color:var(--wt)!important;line-height:20px;word-break:keep-all}
.jfd .pop .bt{margin-top:12px;width:100%}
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
/* 발데시온 무기고 */
.jfd .ba{margin-top:16px}
.jfd .bah{display:flex;align-items:center;gap:6px 8px;flex-wrap:wrap}.jfd .bah h3{margin:0 6px 0 0}.jfd .bah .bt{margin-left:auto}
.jfd .bag{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px;margin-top:10px}
.jfd .bt4{margin:16px 0 6px;font-size:14px}
.jfd .ba .ul,.jfd .ba .mech{font-size:13px;color:var(--sub)}
/* 딥던전 */
.jfd .ddz{margin-bottom:14px}.jfd .ddz>.zt{gap:7px}
.jfd .ddv{display:flex;flex-direction:column;gap:16px}
.jfd .ddh{display:flex;align-items:center;gap:6px 8px;flex-wrap:wrap;margin:0 0 10px}.jfd .ddh h2{margin:0 4px 0 0;font-size:24px;line-height:32px;letter-spacing:-.01em;white-space:nowrap;word-break:keep-all}.jfd .ddh h3{margin:0 4px 0 0}.jfd .ddh .sub{font-size:12.5px;word-break:keep-all}
.jfd .card p.dd-lead{margin:0 0 14px;font-size:14px;line-height:23px;max-width:860px;color:var(--sub)}
.jfd .ddhero{background:linear-gradient(135deg,rgba(109,79,224,.10),rgba(47,159,208,.06)),var(--card)}
.jfd .ddg{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:10px}.jfd .ddg.sm{grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px}.jfd .ddg.one{grid-template-columns:1fr;gap:8px}
.jfd .ddi{background:var(--in);border:1px solid var(--ln);border-radius:16px;padding:14px 16px;min-width:0}
.jfd .ddi h4{margin:0;font-size:15px;line-height:22px;word-break:keep-all;color:var(--tx)}
.jfd .card .ddi p,.jfd .card .ddboss p{margin:6px 0 0;font-size:13.5px;line-height:21px;color:var(--tx);word-break:keep-all}.jfd .card .ddi p b{color:var(--sub);font-size:12.5px;margin-right:4px;white-space:nowrap}
.jfd .ddt{margin:8px 0 0;padding-left:18px;font-size:13px;line-height:20px;color:var(--sub)}.jfd .ddt li{margin:3px 0;word-break:keep-all}.jfd .ddt.big{font-size:13.5px;line-height:21px;color:var(--tx)}
.jfd .card p.ddwarn,.jfd .ddwarn{display:flex;gap:8px;align-items:flex-start;background:var(--warnb);color:var(--warn);border-radius:10px;padding:7px 10px;font-size:12.5px;line-height:19px;margin:8px 0 0}.jfd .ddwarn b{flex:none}
.jfd .ddw{display:flex;gap:4px;flex-wrap:wrap;margin-top:7px}
.jfd .ddh5{margin:16px 0 8px;font-size:14px;display:flex;align-items:center;gap:6px}
.jfd .ddq{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}
.jfd .ddqc{background:var(--in);border:1px solid var(--ln);border-radius:16px;padding:14px 16px;display:flex;flex-direction:column;gap:2px;min-width:0}.jfd .ddqc>.bt{align-self:flex-start;margin-top:10px}
.jfd .ddqh{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px}.jfd .ddqh b{font-size:16px;margin-right:2px}
.jfd .ddk{display:flex;gap:10px;align-items:flex-start;padding:6px 0;border-top:1px solid var(--ln);font-size:13.5px;line-height:22px}.jfd .ddk .kl{flex:none;width:92px;color:var(--sub);font-size:12.5px;font-weight:700}.jfd .ddk>span:last-child{min-width:0;word-break:keep-all}.jfd .ddk .xy{vertical-align:1px;margin-left:2px}
.jfd .bands.ddbs{gap:6px}.jfd .lvb.ddb.ddb{padding:0 10px;font-variant-numeric:tabular-nums;padding-top:.5px}.jfd .ddv .pl.pl.pl{padding-top:0}@media(min-resolution:1.5dppx){.jfd .ddv .pl.pl.pl{padding-top:.5px}}.jfd .lvb.ddb[data-nb]{opacity:.8}
.jfd .ddcur{margin:16px 0 0;font-size:18px;font-weight:800;letter-spacing:-.01em}
.jfd .ddband{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:16px;margin-top:10px;align-items:start}
.jfd .ddl,.jfd .ddr{display:flex;flex-direction:column;gap:12px;min-width:0}
.jfd .ddboss{background:var(--in);border:1px solid var(--ln);border-radius:18px;padding:16px 18px}
.jfd .ddbh{display:flex;align-items:center;gap:6px 8px;flex-wrap:wrap}.jfd .ddbh h3{margin:0;font-size:20px;line-height:28px;flex-basis:100%;white-space:nowrap;word-break:keep-all}.jfd .ddbh h4{margin-right:auto}
.jfd .ddi.dz .ddbh h4{margin-right:auto}
.jfd .ddm{list-style:none;margin:12px 0 0;padding:0;display:flex;flex-direction:column;gap:8px}
.jfd .ddm li{background:var(--card);border:1px solid var(--ln);border-radius:14px;padding:12px 14px}
.jfd .ddmh{display:flex;align-items:center;gap:8px}.jfd .ddmh b{font-size:15px;line-height:22px;word-break:keep-all}.jfd .ddmh .ddnn{font-size:14px;line-height:22px;font-weight:600;color:var(--sub);word-break:keep-all}
.jfd .ddn{flex:none;width:22px;height:22px;line-height:22px;padding:0;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;background:var(--ac);color:#fff;font:800 11.5px/22px ${F};font-variant-numeric:tabular-nums;padding-top:1.5px}
.jfd .how{display:flex;gap:8px;align-items:flex-start;margin-top:8px;background:var(--okb);color:var(--okt);border-radius:10px;padding:7px 10px;font-size:13px;line-height:20px;font-weight:600;word-break:keep-all}.jfd .how b{flex:none;font-weight:800}
.jfd .ddboss .tip{margin-top:12px}.jfd .ddboss .tip>b{display:block}.jfd .ddt.tp2{color:var(--wt);margin-top:4px}
.jfd .ddboss.none2 h3{margin:0;font-size:17px}
.jfd .ddbox{display:flex;flex-direction:column;gap:8px}.jfd .ddbt{margin:0;font-size:14.5px;display:flex;align-items:center;gap:6px}
.jfd .dds .acc summary .pl{margin-left:2px}
@media(max-width:1100px){.jfd .ddband{grid-template-columns:1fr}}
@media(max-width:520px){.jfd .zbar.ddz{display:flex;width:100%;overflow-x:auto}.jfd .ddz>.zt{flex-direction:row;height:36px;padding:1.5px 12px 0;gap:6px}.jfd .ddh h2{font-size:21px}.jfd .ddq,.jfd .ddg,.jfd .ddg.sm{grid-template-columns:1fr}.jfd .ddk .kl{width:78px}.jfd .ddboss{padding:14px}.jfd .ddbh h3{font-size:18px}}
@media(max-width:1279px){.jfd .mrow{display:block}.jfd .phint{display:none}.jfd .mrow .mbox{max-width:min(100%,calc(100vh - 150px))}.jfd .pop{position:absolute;width:320px;max-height:calc(100% - 20px)}}
@media(max-width:1100px){.jfd .grid{grid-template-columns:1fr}.jfd .mapc{order:-1}.jfd .row2{grid-template-columns:1fr}.jfd .bag{grid-template-columns:1fr}.jfd .mbox{max-width:100%;min-width:0}}
@media(max-width:1100px){.jfd .pop{position:static;width:auto;max-height:none;margin-top:10px;box-shadow:none;background:var(--in);border:1px solid var(--ln)}}
@media(max-width:760px){.jfd .now{flex-direction:column;align-items:stretch}.jfd .wl{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media(max-width:520px){.jfd{padding:16px 0 60px}.jfd h1{font-size:30px}.jfd .card{padding:14px;border-radius:18px}.jfd .mapc{padding:10px}.jfd .side{padding:12px}
  .jfd .zbar{width:100%;display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}.jfd .zt{flex-direction:column;height:44px;gap:3px;padding:3px 2px 0;font-size:13px}
  .jfd .mk.ar{font-size:9.5px}.jfd .mk.nm{width:19px;height:19px;font-size:9px}.jfd .mk.nm.sel{width:26px;height:26px;font-size:10.5px}.jfd .mk.ae{width:15px;height:15px}.jfd .mk.tr{width:10px;height:10px}
  .jfd .tab{height:34px;padding:1.5px 12px 0;font-size:13px}.jfd .acts,.jfd .items,.jfd .rws{grid-template-columns:1fr}.jfd .lays{gap:5px}.jfd .lay{padding:8px}}
`;
  let css = null;
  function mount(el) {
    host = el; S = load();
    if (!css) { css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css); }
    el.innerHTML = '<div class="jb-in jfd-root"></div>'; root = el.firstChild;
    root.addEventListener('click', onClick); root.addEventListener('input', onInput);
    root.addEventListener('jampz', onResize); // 지도 확대 · 이동 뒤 이름표 · 창 자리 다시
    addEventListener('resize', onResize);
    draw();
    data().then(() => { draw(); pull(); }).catch(e => { if (root) root.innerHTML = `<div class="jfd"><div class="card"><div class="none">${esc(e.message)} — 새로고침 해 주세요.</div></div></div>`; });
    clearInterval(tickT); tickT = setInterval(tick, 30000);
  }
  function unmount() { if (saveT) { clearTimeout(saveT); push(); } clearInterval(tickT); removeEventListener('resize', onResize); host = null; root = null; }
  window.JamField = { mount, unmount };
})();
