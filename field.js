/* 🌀 특수필드 — 입구 「특수필드」 아이콘 페이지 (S3)
 *   window.JamField.mount(el) / unmount() — hub.js 가 처음 누를 때 이 파일을 받아 부름
 *   탭: 🏰 딥던전 (준비 중) · 🌀 에우레카 · 보즈야 · 초승달 (준비 중)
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
  const TABS = [['dd', '🏰', '딥던전', 1], ['eureka', '🌀', '에우레카', 0], ['bz', '⚔️', '보즈야 · 초승달', 1]];
  const EL = { 불: 'var(--e-fire)', 얼음: 'var(--e-ice)', 바람: 'var(--e-wind)', 땅: 'var(--e-earth)', 번개: 'var(--e-bolt)', 물: 'var(--e-water)' };
  const WX = { 맑음: '☀️', 쾌청: '☀️', 폭풍: '🌪️', 폭우: '🌧️', 비: '🌧️', 눈: '❄️', 눈보라: '🌨️', 안개: '🌫️', '요마의 안개': '🌫️', 번개: '⚡', 뇌우: '⛈️', 작열파: '🔥', 그림자바람: '🌬️' };
  let D = null, dP = null, host = null, root = null, S = null, saveT = 0, tickT = 0, popT = 0;

  /* ---------- 저장 ---------- */
  // S = { v:1, tab, z(지역 순번), sel(고른 마물 돌발 번호), band(-1=전체), q, ord:'t'|'lv', L:{ae,nm,tr,ar}, done:{ 돌발 번호: 1 }, ba(무기고 펼침), lz(로고스 지역) }
  function load() {
    let j = null; try { j = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    const o = Object.assign({ v: 1, tab: 'eureka', z: 0, sel: 0, band: -1, q: '', ord: 't', L: { ae: 1, nm: 1, tr: 1, ar: 1 }, done: {}, ba: null, lz: '' }, j && j.v === 1 ? j : {});
    if (!o.L || typeof o.L !== 'object') o.L = { ae: 1, nm: 1, tr: 1, ar: 1 };
    if (!o.done || typeof o.done !== 'object') o.done = {};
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
    const s = Math.floor(now / P) * P, nt = isNight(now);
    let cells = '';
    for (let i = 0; i < 8; i++) { const m = s + i * P, w = wAt(z, m); cells += `<div class="wc${i === 0 ? ' cur' : ''}"><b class="nw">${WX[w] ? WX[w] + ' ' : ''}${esc(w)}</b><small class="nw">${i === 0 ? '지금' : hm(m)}</small></div>`; }
    return `<div class="clk"><div class="cl"><b>${String(etH(now)).padStart(2, '0')}:${String(etM(now)).padStart(2, '0')}</b><span class="nw">에오르제아 시간</span></div>${nt ? pill('warn', '🌙 밤') : pill('wx', '☀️ 낮')}</div>
      <div class="wbox"><div class="wt"><b class="nw">${esc(z.short)} 날씨</b><span class="nw">한 칸 = 실제 23분 20초 · 밤 = 에오르제아 19시~6시</span></div><div class="wl">${cells}</div></div>`;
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
    return `<div class="lecbar"><div><b class="nw">🌀 에우레카가 처음이라면</b><span class="sub">8장 · 약 5분 · 넘기면서 보는 입문 강의</span></div><button type="button" class="lecgo" data-lec>📖 강의 시작</button></div>
      <div class="zbar" role="tablist">${D.zones.map((x, i) => `<button type="button" role="tab" aria-selected="${i === (S.z | 0)}" class="zt${i === (S.z | 0) ? ' on' : ''}" data-z="${i}"><span class="nw">${esc(x.short)}</span><i>Lv ${x.lv[0]}–${x.lv[1]}</i></button>`).join('')}</div>
      <div class="card now" data-r="strip">${strip(z, now)}</div>
      <div class="grid"><div class="card side">${sideHtml(z, now)}</div><div class="card mapc" data-r="map">${mapCard(z, now)}</div></div>
      <div class="row2"><div class="card"><h3 class="nw">📈 이 구간에서 할 일</h3>${stepsHtml(z)}</div><div class="card"><h3 class="nw">📘 알아 두기</h3>${knowHtml()}</div></div>
      <div class="card ba" data-r="ba">${baHtml(z)}</div>`;
  }

  /* ---------- 📖 입문 강의 (시안 C 키노트: 장마다 큰 한 줄 + 지역 색 · 클릭/→/스페이스로 넘김) ---------- */
  const EL_C = e => EL[e] || 'var(--a)';
  function lecSlides() {
    const Y = D.systems || {}, O = Y.overview || {}, E = O.entry || {}, U = O.unlockQuest || {}, EL0 = Y.elementalLevel || {}, DP = EL0.deathPenalty || {};
    const MG = Y.magia || {}, EB = Y.enemyBehavior || {}, ELM = Y.elementals || {}, NM = Y.notoriousMonsters || {}, BN = Y.bunny || {}, SH = Y.shared || {}, LG = D.logos || {};
    const NPC = Y.npcs || [], FAC = Y.facilities || [], T = (D.tips || []).map(t => t.ko);
    const ZC = ['#34d399', '#7dd3fc', '#fb923c', '#60a5fa'];
    const ZN = ['아네모스', '파고스', '피로스', '히다토스'];
    const f1 = n => (+n).toFixed(1);
    const loc = (z, x, y) => x == null ? '' : `<span class="loc nw">📍 ${esc(z)} ${f1(x)}, ${f1(y)}</span>`;
    const npc = (role, zone) => NPC.find(n => (n.role || '').includes(role) && (!zone || n.zone === zone)) || {};
    const npcL = (role, zone) => { const n = npc(role, zone); return n.ko ? `<b class="nw">${esc(n.ko)}</b> ${loc(n.zone, n.x, n.y)}` : ''; };
    const pts = (a, cls = '') => `<ol class="pts ${cls}">${(a || []).filter(Boolean).map((t, i) => `<li><span class="pn">${String(i + 1).padStart(2, '0')}</span><span class="pt">${t}</span></li>`).join('')}</ol>`;
    const P = a => pts((a || []).filter(Boolean).map(esc));
    // 이게 뭐예요 → 왜 중요해요 → 어떻게 해요
    const wwh = (what, why, how) => `<div class="wwh"><div><i>이게 뭐예요</i><p>${what}</p></div><div><i>왜 중요해요</i><p>${why}</p></div><div><i>어떻게 해요</i><p>${how}</p></div></div>`;
    // 순서대로 따라 하기
    const steps = a => `<ol class="stp">${a.filter(Boolean).map((s, i) => `<li><span class="sn">${i + 1}</span><div><b>${s[0]}</b>${s[1] ? `<p>${s[1]}</p>` : ''}${s[2] ? `<div class="sl">${s[2]}</div>` : ''}</div></li>`).join('')}</ol>`;
    const note = (t, kind = '') => `<div class="nt ${kind}"><span>${t}</span></div>`;
    const chk = a => `<ul class="chk">${a.map(t => `<li><span class="bx"></span><span>${t}</span></li>`).join('')}</ul>`;
    const stat = (n, u, l) => `<div class="st"><b class="nw">${esc(n)}<small>${esc(u)}</small></b><span class="nw">${esc(l)}</span></div>`;
    const pairs = `<div class="ps">${(SH.elementChart || []).map(r => `<div class="p"><span class="e nw" style="--c:${EL_C(r.enemy)}">${esc(r.enemy)}</span><span class="v nw"><i>때릴 때</i>${esc(r.attackWith)}</span><span class="v nw"><i>맞을 때</i>${esc(r.defendWith)}</span></div>`).join('')}</div>`;
    const MZ = O.zones || [];
    const zs = `<div class="zs">${D.zones.map((z, i) => { const q = i ? ((O.zoneQuests || [])[i - 1] || {}).ko : U.ko; const m = MZ[i] || {};
      return `<div class="z" style="--c:${ZC[i]}"><span class="n nw">0${i + 1}</span><b class="nw">${ZN[i]}</b><span class="nw">원소 Lv ${z.lv[0]} → ${z.lv[1]}</span><span class="nw">몹 Lv ${esc(m.enemyLv || '')}</span><span class="q">「${esc(q || '')}」</span></div>`; }).join('')}</div>`;
    const mel = (MG.facility || {}).locations || [], logF = (FAC.find(f => f.en === 'logos manipulator') || {}).locations || [];
    const locs = a => `<div class="locs">${a.map(l => loc(l.zone, l.x, l.y)).join('')}</div>`;
    const cmds = `<div class="cmd">${(MG.commands || []).map(c => `<div><code class="nw">${esc(c.cmd)}</code><span>${esc(c.ko)}</span></div>`).join('')}</div>`;
    const sr = LG.successRate || {};
    const rates = `<div class="rts">${Object.keys(sr).map(k => `<div class="${sr[k] < 100 ? 'bad' : ''}"><b class="nw">${k}개</b><span class="nw">${sr[k]}%</span></div>`).join('')}</div>`;
    const mounts = (D.rewards || []).filter(r => r.kind === '탈것');
    const sup = npc('소모품', '아네모스'), eng = npc('마석 칸', '아네모스');
    const s6 = (MG.slots || []).find(s => s.n === 6) || {}, s7 = (MG.slots || []).find(s => s.n === 7) || {};
    const drk = LG.drake || [];
    return [
      { k: '시작', a: '#a78bfa', h: '에우레카가 뭐예요?', s: '처음부터 끝까지 하나씩 볼게요.',
        v: wwh(esc(O.ko || ''), '여기서만 얻는 무기(에우레카 웨폰) · 탈것 · 옷이 있고, 혼자보다 여럿이 모여 노는 콘텐츠라 사람 구경도 재미있어요.',
          '섬에 들어가 몹을 잡아 <b>원소 레벨</b>을 올리고 → 큰 보스(<b>마물</b>)를 같이 잡아 재료를 모으고 → 재료로 무기를 강화해요.')
          + `<div class="sts">${stat(O.instanceCap || 144, '명', '한 섬에 함께')}${stat(O.partyMax || 8, '명', '파티 최대')}${stat(O.timeLimitMin || 180, '분', '한 번에 머무는 시간')}${stat(4, '개', '섬 수')}</div>` },

      { k: '준비', a: '#facc15', h: '먼저 문부터 열어요.', s: '퀘스트 하나로 시작해요.',
        v: steps([
          ['조건 확인', esc(U.req || '')],
          [`퀘스트 「${esc(U.ko || '')}」 받기`, `${esc(U.place || '')}에 있는 NPC에게 말을 걸어요.`, `<b class="nw">${esc(U.npc || '')}</b> ${loc(U.place, U.x, U.y)}`],
          ['퀘스트를 따라 쿠가네로', '퀘스트가 안내하는 대로 가면 입장 NPC를 만나요.', `<b class="nw">${esc(E.npc || '')}</b> ${loc(E.place, E.x, E.y)}`],
          ['다음 섬은 같은 NPC에게서', `파고스 · 피로스 · 히다토스 퀘스트도 모두 ${esc(E.npc || '')}에게 받아요. 앞 섬 이야기를 끝내야 열려요.`],
        ]) },

      { k: '준비', a: '#facc15', h: '장비는 이렇게.', s: '들어가면 아이템 레벨이 300으로 맞춰져요.',
        v: wwh(`섬 안에서는 아이템 레벨이 <b>${esc(O.itemLevelSync || 300)}</b>으로 맞춰지고, 레벨도 ${esc(O.levelSync || 70)}으로 맞춰져요.`,
          '그래서 무조건 높은 장비보다, <b>가진 것 중 가장 좋은 장비 + 마테리아</b>가 더 중요해요.',
          '가진 장비 중 가장 높은 걸 입고 들어가요. 처음이라면 아래 두 벌 중 하나가 무난해요.')
          + note(esc(T[0] || '')) + note(esc(T[1] || ''), 'w') },

      { k: '준비', a: '#facc15', h: '가방에 넣어 갈 것.', s: '이것만 챙기면 충분해요.',
        v: chk([
          '<b>음식</b> — 음식 효과는 섬 안에서도 그대로 들어요.',
          '<b>정마제</b> — 원소 경험치 +10%. 일반 경험치 증가 효과는 안 들어요.',
          `<b>에우레카 포션</b> — 섬 안 캠프에서 사요. ${sup.ko ? `${esc(sup.ko)} ${loc(sup.zone, sup.x, sup.y)}` : ''}`,
          '<b>수리 도구</b> — 캠프에 수리공도 있어요.',
          '<b>파티</b> — 친구와 같은 섬에 가려면 미리 파티를 짜서 함께 들어가요.',
        ]) + note('혼자 오래 다닐 생각이면 포션을 넉넉히 사 두면 훨씬 편해요.') },

      { k: '들어가기', a: '#34d399', h: '입장은 쿠가네에서.', s: '말 한 번이면 들어가요.',
        v: steps([
          ['쿠가네의 입장 NPC에게 가요', '', `<b class="nw">${esc(E.npc || '')}</b> ${loc(E.place, E.x, E.y)}`],
          ['갈 섬을 골라요', '처음엔 아네모스만 열려 있어요.'],
          ['파티라면 파티장이 말을 걸어요', esc(E.note || '')],
          ['섬 안 캠프에서 시작해요', '캠프에는 상점 · 수리 · 날씨 예보 · 마석판 기계가 모여 있어요. 여기가 집이에요.'],
        ]) + note(esc(T[10] || '')) },

      { k: '들어가면', a: '#34d399', h: '안에서는 이게 달라요.', s: '처음 오면 다들 놀라는 것들.',
        v: P([
          `레벨은 ${O.levelSync || 70}, 아이템 레벨은 ${O.itemLevelSync || 300}으로 맞춰져요.`,
          O.echo,
          O.mounts,
          O.jobChange,
          `${O.afkKickMin || 10}분 동안 아무것도 안 하면 경고 뒤 밖으로 나가져요. 한 번에 최대 ${(O.timeLimitMin || 180) / 60}시간 머물 수 있어요.`,
        ]) },

      { k: '섬 네 개', a: '#7dd3fc', h: '순서대로 열어요.', s: '앞 섬 이야기를 끝내야 다음 섬이 열려요.',
        v: zs + note('히다토스 안에는 고난도 콘텐츠 「발데시온 무기고」가 있어요. 에우레카의 마지막 목표예요.') },

      { k: '원소 레벨', a: '#7dd3fc', h: '여기선 원소 레벨이 강함이에요.', s: '직업 레벨 대신 이걸 올려요.',
        v: wwh(esc(EL0.ko || ''), esc(EL0.effect || ''), '몹을 잡으면 원소 경험치가 들어와요. 섬마다 올릴 수 있는 최대 레벨이 정해져 있어서, 다 오르면 다음 섬으로 가요.')
          + note(esc(EL0.aggro || '')) },

      { k: '원소 레벨', a: '#7dd3fc', h: '경험치 잘 받는 법.', s: '하나씩 보면 어렵지 않아요.',
        v: P(EL0.expRules) },

      { k: '원소 레벨', a: '#f87171', h: '쓰러지면 조심.', s: '레벨이 떨어질 수도 있어요.',
        v: steps([
          [`원소 레벨 ${DP.noLossAtOrBelow || 5}까지`, '쓰러져도 아무것도 잃지 않아요. 마음껏 연습하세요.'],
          [`원소 레벨 ${(DP.noLossAtOrBelow || 5) + 1}부터`, '쓰러진 뒤 캠프로 돌아가거나 밖으로 나가면 원소 경험치를 잃어요.'],
          [`원소 레벨 ${DP.canDelevelFrom || 11}부터`, '경험치가 0 아래로 내려가면 레벨이 떨어져요.'],
          [`${DP.raiseWindowMin || 10}분 안에 부활 받기`, '쓰러지면 바로 캠프로 가지 말고, 외치기로 부활을 부탁해요. 부활 받으면 아무것도 잃지 않아요.'],
        ]) },

      { k: '원소 상성', a: '#c084fc', h: '적에게도 원소가 있어요.', s: '이름 왼쪽 아이콘을 보세요.',
        v: wwh(esc((Y.elements || {}).ko || ''), '원소를 맞추면 더 세게 때리거나 덜 아프게 맞아요. 이걸 맞추는 도구가 다음에 나올 <b>마석판</b>이에요.', esc((Y.elements || {}).rule || '')) },

      { k: '원소 상성', a: '#c084fc', h: '때릴 땐 강한 원소,', s: '맞을 땐 같은 원소.',
        v: pairs + note(esc((Y.elements || {}).note || '')) },

      { k: '마석판', a: '#f472b6', h: '마석판이 뭐예요?', s: '에우레카에서만 쓰는 원소 판이에요.',
        v: wwh(`${esc(MG.ko || '')} 화면에 6칸짜리 동그란 판으로 보여요.`,
          `원소를 맞추면 주는 피해가 커지고 받는 피해가 줄어요. 마석을 많이 넣을수록 차이가 커져요.`,
          `① 마석 칸을 늘리고 → ② 캠프 기계에서 마석을 원소 칸에 넣고 → ③ 싸울 때 판을 돌려 적에게 맞춰요.`)
          + note(esc(MG.limits || '')) },

      { k: '마석판', a: '#f472b6', h: '① 마석 칸 늘리기.', s: '칸이 많을수록 강해져요.',
        v: steps([
          ['1~5번째 칸 — 아네모스 이야기', `${esc(((MG.slots || [])[0] || {}).how || '')} 그래서 처음엔 이야기 퀘스트를 끝까지 하는 게 제일 중요해요.`, npcL('이야기 퀘스트', '아네모스')],
          ['6번째 칸 — 피로스', esc(s6.how || '')],
          ['7번째 칸 — 히다토스', esc(s7.how || '')],
        ]) + note(esc(MG.slotNote || '')) },

      { k: '마석판', a: '#f472b6', h: '② 마석 넣기는 캠프에서.', s: '「마정석 배열기」에 말을 걸어요.',
        v: steps([
          ['캠프의 마정석 배열기로 가요', '섬마다 캠프 안에 있어요.', locs(mel)],
          ['원소 칸에 마석을 넣어요', '처음엔 자주 싸우는 적의 원소에 맞춰 공격 쪽에 몰아 두면 편해요. 한 원소에 최대 5개까지 넣을 수 있어요.'],
          ['배치는 여기서만 바뀌어요', '밖에서는 마석 위치를 못 바꾸고, 판을 돌리는 것만 돼요. 배열기에 말을 걸면 판 돌리기 횟수도 다 채워져요.'],
        ]) },

      { k: '마석판', a: '#f472b6', h: '③ 싸울 땐 판을 돌려요.', s: '적을 고르고 한 번 누르면 끝.',
        v: steps([
          ['적을 대상으로 잡아요', esc(MG.tip || '')],
          ['공격 · 방어 중 하나로 맞춰요', '때릴 땐 공격, 아플 땐 방어로 맞추면 돼요. 아래 명령어를 단축키나 매크로에 달아 두면 편해요.'],
          ['돌릴 때마다 에테르가 줄어요', esc(MG.spin || '')],
        ]) + cmds },

      { k: '몹', a: '#fb923c', h: '몹은 이렇게 알아채요.', s: '피하는 법을 알면 편해요.',
        v: P((EB.aggro || []).map(a => `${a.type} — ${a.ko}`).concat([EB.leash, (EB.adaptMutate || {}).ko])) },

      { k: '정령', a: '#34d399', h: '반짝이는 정령을 찾으세요.', s: '공짜 버프예요.',
        v: wwh(esc(ELM.ko || ''), '경험치와 피해가 함께 오르니 레벨 올릴 때 큰 도움이 돼요.', `가까이 가면 자동으로 받아요. ${esc(ELM.duration || '')}`)
          + note(esc(ELM.despawn || ''), 'w') },

      { k: '마물', a: '#fb923c', h: '마물(NM)은 큰 보스예요.', s: '보상 대부분이 여기서 나와요.',
        v: wwh(esc(NM.ko || ''), esc((NM.rules || [])[5] || ''), esc((NM.rules || [])[0] || ''))
          + note(esc((NM.rules || [])[1] || '')) },

      { k: '마물', a: '#fb923c', h: '마물에 참여하는 법.', s: '외치기를 잘 보면 돼요.',
        v: steps([
          ['외치기를 봐요', esc(T[11] || '')],
          ['시간에 맞춰 이동해요', esc(NM.pullTime || '')],
          ['레벨을 확인해요', esc((NM.rules || [])[2] || '')],
          ['한 번이라도 때려요', esc((NM.rules || [])[3] || '')],
        ]) },

      { k: '행운토끼', a: '#facc15', h: '토끼 따라 보물 찾기.', s: '파고스부터 나와요.',
        v: wwh(esc(BN.ko || ''), '토끼 상자에서 탈것 · 재료 같은 좋은 물건이 나와요.', '토끼를 따라가며 당근을 써서 땅속 상자를 찾아요.') + pts((BN.rules || []).map(esc)) },

      { k: '로고스', a: '#38bdf8', h: '로고스 액션이 뭐예요?', s: '피로스부터 쓰는 특수 기술이에요.',
        v: wwh(esc(LG.ko || ''), '부활 · 회복 · 버프 같은 기술을 아무 직업이나 쓸 수 있어서, 혼자 다니거나 파티에 없는 역할을 메울 때 큰 힘이 돼요.',
          '몹에게서 재료(샤드)를 얻고 → 캠프에서 감정해 「기억」으로 바꾸고 → 기억을 조합해 기술을 만들어요.') },

      { k: '로고스', a: '#38bdf8', h: '로고스 만드는 순서.', s: '피로스 캠프에서 해요.',
        v: steps([
          ['샤드 모으기', esc((LG.flow || [])[0] || '')],
          ['드레이크에게 감정 받기', esc((LG.flow || [])[1] || ''), locs(drk)],
          ['로고스 융합기에서 조합', esc((LG.flow || [])[2] || ''), locs(logF)],
          ['임무 액션에 달아서 쓰기', esc((LG.flow || [])[5] || '')],
        ]) },

      { k: '로고스', a: '#38bdf8', h: '기억은 3개까지 넣으세요.', s: '4개부터는 실패할 수 있어요.',
        v: rates + P([(LG.flow || [])[4], (LG.flow || [])[6], T[16], T[17], LG.windowExpand]) },

      { k: '첫날', a: '#34d399', h: '첫날 할 일.', s: '이 순서대로만 해 보세요.',
        v: chk([
          `「${esc(U.ko || '')}」 받고 쿠가네 ${esc(E.npc || '')}에게 가서 아네모스 입장`,
          '캠프 상점에서 에우레카 포션 사기',
          `캠프 마정석 배열기에서 받은 마석 넣기 ${loc('아네모스', (mel[0] || {}).x, (mel[0] || {}).y)}`,
          '섬 안 에테라이트를 보이는 대로 열기 (한 번 열면 계속 무료)',
          '내 레벨과 비슷한 몹을 골라 잡으며 원소 레벨 올리기',
          '외치기에 마물이 뜨면 시간 맞춰 가서 한 대 때리기',
          '아네모스 이야기 퀘스트를 할 수 있을 때마다 진행 (마석 칸 1~5)',
        ]) + note(esc(T[6] || '')) },

      { k: '예절', a: '#a78bfa', h: '같이 노는 곳이에요.', s: '이것만 지키면 환영받아요.',
        v: P([T[13], T[14], T[12], '마물이 뜨면 외치기 시작 시각까지 기다려 주세요. 먼저 때리면 늦게 온 사람이 보상을 못 받을 수 있어요.', T[20]]) },

      { k: '보상', a: '#60a5fa', h: '목표는 에우레카 웨폰.', s: '탈것도 나와요.',
        v: `<div class="ms">${mounts.map(m => `<div class="m"><b class="nw">${esc(m.ko)}</b><span>${esc(m.how)}</span></div>`).join('')}</div><button type="button" class="lgo" data-lecgo="relic">⚔️ 에우레카 웨폰 재료 보기 ›</button>` },
    ];
  }
  function lecture() {
    if (!D || document.querySelector('.jlec')) return;
    const SL = lecSlides(); let cur = 0;
    const ov = document.createElement('div'); ov.className = 'jlec'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '에우레카 입문 강의'); ov.tabIndex = -1;
    ov.innerHTML = `<style>${LEC_CSS()}</style><div class="glow"></div><div class="wm" aria-hidden="true"></div>
      <div class="lt"><b class="nw">🌀 에우레카 가이드</b><div class="seg">${SL.map((x, i) => `<button type="button" data-go="${i}" title="${esc(x.k)}" aria-label="${i + 1}장 ${esc(x.k)}"></button>`).join('')}</div><span class="lpg nw"></span><button type="button" class="lb lf" title="전체 화면 (F)">⛶</button><button type="button" class="lb lx2" title="닫기 (Esc)">✕</button></div>
      <div class="lst">${SL.map((x, i) => `<section class="ls" data-i="${i}" style="--a:${x.a}"><div class="in"><span class="k nw">${esc(x.k)}</span><h2>${esc(x.h)}<br><span>${esc(x.s)}</span></h2><div class="vz">${x.v}</div></div></section>`).join('')}</div>
      <div class="lnv"><button type="button" class="lbn lp">‹ 이전</button><span class="lhint">클릭 · → · 스페이스로 넘겨요</span><button type="button" class="lbn ln2 p"></button></div>`;
    document.body.appendChild(ov);
    const S2 = [...ov.querySelectorAll('.ls')];
    const go = i => { i = Math.max(0, Math.min(SL.length - 1, i)); cur = i;
      S2.forEach((s, k) => { s.classList.toggle('cur', k === i); s.classList.toggle('past', k < i); if (k === i) s.scrollTop = 0; });
      ov.style.setProperty('--a', SL[i].a); const wm = ov.querySelector('.wm'); wm.textContent = String(i + 1).padStart(2, '0'); wm.classList.remove('pop'); void wm.offsetWidth; wm.classList.add('pop');
      ov.querySelectorAll('.seg button').forEach((d, k) => d.classList.toggle('on', k <= i));
      ov.querySelector('.lpg').textContent = `${i + 1} / ${SL.length}`;
      ov.querySelector('.lp').disabled = i === 0;
      ov.querySelector('.ln2').textContent = i === SL.length - 1 ? '마치기 ✓' : `${SL[i + 1].k} →`; };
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
  const LEC_CSS = () => `.jlec{--a:#34d399;--e-fire:#d9483b;--e-ice:#2f9fd0;--e-wind:#2e9e6a;--e-earth:#a7792b;--e-bolt:#8b55d9;--e-water:#2f6fdb;position:fixed;inset:0;z-index:2147483000;background:#08090f;color:#fff;display:flex;flex-direction:column;padding:20px 28px 16px;gap:10px;font-family:${F};animation:lecIn .32s ease both;overflow:hidden}
.jlec.bye{animation:lecOut .26s ease both}@keyframes lecIn{from{opacity:0}to{opacity:1}}@keyframes lecOut{to{opacity:0}}
.jlec .glow{position:absolute;inset:0;pointer-events:none;background:radial-gradient(55% 70% at 85% 30%,color-mix(in srgb,var(--a) 30%,transparent),transparent 70%);transition:background .6s ease}
.jlec>*:not(.glow){position:relative}
.jlec .lt{display:flex;align-items:center;gap:12px;color:#8b90a8}.jlec .lt>b{font-size:13.5px;color:#c9cde0;margin-right:auto}
.jlec .seg{display:flex;gap:5px}.jlec .seg button{all:unset;cursor:pointer;width:22px;height:4px;border-radius:4px;background:#ffffff24;transition:background .4s}.jlec .seg button.on{background:var(--a)}.jlec .seg button:focus-visible{outline:2px solid #fff;outline-offset:3px}
.jlec .lpg{font-size:12.5px;font-weight:700;color:#8b90a8;min-width:38px;text-align:right}
.jlec .lb{all:unset;cursor:pointer;width:34px;height:34px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;color:#c9cde0;font-size:15px}.jlec .lb:hover{background:#ffffff14}
.jlec .lst{flex:1;min-height:0;position:relative;cursor:pointer}
.jlec .ls{position:absolute;inset:0;display:flex;align-items:center;opacity:0;transform:translateX(56px);transition:opacity .5s ease,transform .5s cubic-bezier(.2,.7,.2,1);pointer-events:none;overflow:auto;scrollbar-width:none}.jlec .ls::-webkit-scrollbar{display:none}
.jlec .ls.past{transform:translateX(-56px)}.jlec .ls.cur{opacity:1;transform:none;pointer-events:auto}
.jlec .wm.pop{animation:wmIn .7s ease both}@keyframes wmIn{from{opacity:0;transform:translateX(40px)}to{opacity:1;transform:none}}.jlec .wm{position:absolute!important;right:-1vw;bottom:-9vh;font-size:clamp(200px,34vw,480px);font-weight:900;line-height:1;letter-spacing:-.06em;color:#ffffff08;pointer-events:none;user-select:none}
.jlec .in{width:min(1080px,100%);margin:auto;padding:8px clamp(0px,4vw,56px)}
.jlec .k{display:block;color:var(--a);font-weight:800;font-size:14px;letter-spacing:.1em;margin-bottom:10px}
.jlec h2{font-size:clamp(30px,4.6vw,62px);line-height:1.12;letter-spacing:-.035em;margin:0 0 clamp(18px,3.4vh,34px);font-weight:900;word-break:keep-all}.jlec h2 span{color:#7d8299}
.jlec .ls.cur .k,.jlec .ls.cur h2,.jlec .ls.cur .vz{animation:up .6s cubic-bezier(.2,.7,.2,1) both}.jlec .ls.cur h2{animation-delay:.06s}.jlec .ls.cur .vz{animation-delay:.14s}@keyframes up{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.jlec .lead{font-size:clamp(15px,1.4vw,18px);line-height:1.75;color:#c9cde0;margin:0 0 20px;max-width:760px;word-break:keep-all}
.jlec .info{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.jlec .info>div{border-top:2px solid var(--a);padding-top:10px;display:flex;flex-direction:column;gap:5px}.jlec .info i,.jlec .ct{font-style:normal;color:var(--a);font-size:12.5px;font-weight:800;letter-spacing:.06em}.jlec .info b{font-size:17px}.jlec .sm{color:#9ca1b8;font-size:13.5px;line-height:1.6;word-break:keep-all}
.jlec .xy{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;align-self:flex-start;height:22px;line-height:22px;padding:0 8px;border-radius:7px;background:#ffffff14;font-size:12px;font-weight:700;color:#c9cde0}
.jlec .zs{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}.jlec .z{border-top:3px solid var(--c);padding-top:10px;display:flex;flex-direction:column;gap:3px}.jlec .z .n{color:var(--c);font-weight:900;font-size:13px}.jlec .z b{font-size:clamp(18px,1.8vw,24px)}.jlec .z span:last-child{color:#8b90a8;font-size:13px}
.jlec .sts{display:flex;gap:clamp(18px,4vw,48px);margin-top:clamp(18px,3.4vh,34px);flex-wrap:wrap}.jlec .st{display:flex;flex-direction:column;gap:2px}.jlec .st b{font-size:clamp(26px,2.6vw,36px);font-weight:900;letter-spacing:-.03em}.jlec .st small{font-size:15px;color:#9ca1b8;margin-left:2px}.jlec .st span{color:#8b90a8;font-size:13px}
.jlec .pts{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:14px;max-width:880px}.jlec .pts li{display:flex;gap:14px;align-items:baseline}.jlec .pn{color:var(--a);font-weight:900;font-size:14px;flex:none;width:22px}.jlec .pt{font-size:clamp(15px,1.4vw,18.5px);line-height:1.65;color:#dfe2ef;word-break:keep-all}
.jlec .pts.g2{display:grid;grid-template-columns:1fr 1fr;gap:18px 32px;max-width:none}
.jlec .warn{margin-top:20px;display:flex;flex-direction:column;gap:4px;border-left:3px solid #f87171;padding:4px 0 4px 14px;max-width:880px}.jlec .warn i{font-style:normal;color:#fca5a5;font-weight:800;font-size:13px}.jlec .warn span{color:#c9cde0;font-size:clamp(14px,1.3vw,16.5px);line-height:1.65;word-break:keep-all}
.jlec .ps{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 24px}.jlec .p{display:flex;align-items:center;gap:10px}
.jlec .e{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:56px;height:30px;line-height:30px;padding:1.5px 0 0;border-radius:999px;background:var(--c);font-size:14px;font-weight:800;color:#fff;text-shadow:0 1px 2px #0005;flex:none}
.jlec .v{font-size:15px;color:#dfe2ef;font-weight:700}.jlec .v i{font-style:normal;color:#7d8299;font-weight:600;font-size:12.5px;margin-right:4px}
.jlec .sm2{color:#7d8299;font-size:13.5px;margin:20px 0 0;word-break:keep-all}
.jlec .two{display:grid;grid-template-columns:1fr 1fr;gap:32px}.jlec .two .ct{display:block;margin-bottom:12px}
.jlec .ms{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px;margin-bottom:24px}.jlec .m{border-top:2px solid var(--a);padding-top:8px;display:flex;flex-direction:column;gap:3px}.jlec .m b{font-size:17px}.jlec .m span{color:#9ca1b8;font-size:13px;word-break:keep-all}
.jlec .lgo{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:42px;line-height:42px;padding:0 20px;border-radius:999px;background:var(--a);color:#08090f;font-weight:800;font-size:14.5px;white-space:nowrap}
.jlec .lnv{display:flex;justify-content:space-between;align-items:center;gap:10px}.jlec .lhint{color:#5d6280;font-size:12.5px}
.jlec .lbn{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:40px;line-height:40px;padding:0 18px;border-radius:999px;color:#c9cde0;font-weight:800;font-size:14.5px;white-space:nowrap}.jlec .lbn:hover{background:#ffffff10}.jlec .lbn.p{color:#fff;background:#ffffff14}.jlec .lbn.p:hover{background:#ffffff22}.jlec .lbn:disabled{opacity:.3;cursor:default;background:none}
.jlec :focus-visible{outline:2px solid var(--a);outline-offset:2px}
.jlec .in{width:min(1320px,100%);padding:10px clamp(0px,3vw,48px) 24px}
.jlec .k{font-size:15px;margin-bottom:12px}
.jlec h2{font-size:clamp(32px,4.2vw,60px);margin-bottom:clamp(20px,3.6vh,38px)}
.jlec .pts{gap:18px;max-width:1080px}.jlec .pts li{gap:16px}.jlec .pn{font-size:16px;width:26px}.jlec .pts .pt{font-size:clamp(17px,1.55vw,22px);line-height:1.65;color:#e4e7f2;word-break:keep-all}
.jlec .wwh{display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(18px,2.4vw,36px)}.jlec .wwh>div{border-top:3px solid var(--a);padding-top:14px}.jlec .wwh i{display:block;font-style:normal;color:var(--a);font-weight:800;font-size:15px;letter-spacing:.04em;margin-bottom:10px}.jlec .wwh p{margin:0;font-size:clamp(17px,1.5vw,21px);line-height:1.7;color:#e4e7f2;word-break:keep-all}.jlec .wwh b,.jlec .stp b,.jlec .chk b{color:#fff}
.jlec .stp{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:clamp(16px,2.4vh,26px);max-width:1120px}.jlec .stp li{display:flex;gap:18px;align-items:flex-start}
.jlec .sn{flex:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:38px;height:38px;line-height:38px;padding:1.5px 0 0;border-radius:50%;background:var(--a);color:#08090f;font-weight:900;font-size:18px}
.jlec .stp li>div{display:flex;flex-direction:column;gap:6px;padding-top:3px}.jlec .stp li>div>b{font-size:clamp(19px,1.7vw,24px);font-weight:800;line-height:1.4;word-break:keep-all}.jlec .stp p{margin:0;font-size:clamp(16px,1.4vw,19.5px);line-height:1.7;color:#c9cde0;word-break:keep-all}
.jlec .sl{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;font-size:17px}.jlec .locs{display:flex;flex-wrap:wrap;gap:8px}
.jlec .loc{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:30px;line-height:30px;padding:0 13px;border-radius:999px;background:#ffffff14;border:1px solid #ffffff1f;font-size:14.5px;font-weight:700;color:#dfe2ef;white-space:nowrap;word-break:keep-all}
.jlec .nt{margin-top:22px;max-width:1080px;border-left:3px solid var(--a);padding:6px 0 6px 16px}.jlec .nt span{font-size:clamp(15.5px,1.3vw,18px);line-height:1.7;color:#c9cde0;word-break:keep-all}.jlec .nt.w{border-left-color:#f87171}
.jlec .chk{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:16px;max-width:1120px}.jlec .chk li{display:flex;gap:14px;align-items:center;flex-wrap:wrap;font-size:clamp(17px,1.5vw,21px);line-height:1.6;color:#e4e7f2;word-break:keep-all}.jlec .chk .bx{flex:none;width:22px;height:22px;border-radius:6px;border:2px solid var(--a);box-sizing:border-box}
.jlec .cmd{display:grid;grid-template-columns:repeat(2,1fr);gap:12px 28px;margin-top:24px}.jlec .cmd>div{display:flex;flex-direction:column;gap:4px}.jlec .cmd code{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:16px;color:var(--a);font-weight:700}.jlec .cmd span{font-size:15.5px;color:#c9cde0;line-height:1.55;word-break:keep-all}
.jlec .rts{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:26px}.jlec .rts>div{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:86px;padding:12px 10px;border-radius:14px;background:#ffffff0d;border-top:3px solid #34d399}.jlec .rts>div.bad{border-top-color:#f87171}.jlec .rts b{font-size:15px;color:#c9cde0}.jlec .rts span{font-size:26px;font-weight:900}
.jlec .zs{gap:18px}.jlec .z{gap:6px;padding-top:12px}.jlec .z .n{font-size:14px}.jlec .z b{font-size:clamp(22px,2vw,30px)}.jlec .z>span{font-size:16px;color:#c9cde0}.jlec .z .q{font-size:14.5px;color:#9ca1b8;word-break:keep-all}
.jlec .ps{gap:18px 28px}.jlec .e{width:68px;height:36px;line-height:36px;font-size:16px}.jlec .v{font-size:18px}.jlec .v i{font-size:14px}
.jlec .st b{font-size:clamp(30px,3vw,42px)}.jlec .st>span{font-size:15px;color:#9ca1b8}
.jlec .m b{font-size:20px}.jlec .m span{font-size:15px}
@media(max-width:760px){.jlec .wwh,.jlec .cmd{grid-template-columns:1fr}.jlec .wwh{gap:20px}.jlec .stp li{gap:12px}.jlec .sn{width:32px;height:32px;line-height:32px;font-size:16px}.jlec .loc{font-size:13px;height:28px;line-height:28px}.jlec .rts>div{min-width:64px}}
@media(max-width:760px){.jlec{padding:12px 16px 10px}.jlec .lt>b{font-size:12.5px;white-space:nowrap}.jlec .lt{gap:8px}.jlec .seg button{width:12px}.jlec .ls{align-items:flex-start}.jlec .in{padding:10px 0 20px}.jlec .info,.jlec .two,.jlec .pts.g2{grid-template-columns:1fr}.jlec .zs{grid-template-columns:1fr 1fr}.jlec .ps{grid-template-columns:1fr}.jlec .lhint{display:none}.jlec .v{font-size:14px}}
@media(prefers-reduced-motion:reduce){.jlec,.jlec .ls,.jlec .ls.cur *{animation:none!important;transition:none!important}}`;
  function tabs() { return TABS.filter(t => t[0] === 'bz' || can('field.' + t[0])); }
  function draw() {
    if (!root) return;
    const T = tabs(); if (!T.some(t => t[0] === S.tab)) S.tab = (T.find(t => !t[3]) || T[0])[0];
    const now = Date.now();
    const body = S.tab === 'eureka' ? eureka(now) : `<div class="card soon"><b>${S.tab === 'dd' ? '🏰 딥던전' : '⚔️ 보즈야 · 초승달'}</b><p>정리는 준비 중이에요. 먼저 에우레카부터 채워 두었어요.</p></div>`;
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
  function tick() {
    if (!root || !D || S.tab !== 'eureka') return;
    const z = zone(), now = Date.now();
    const st = root.querySelector('[data-r="strip"]'); if (st) st.innerHTML = strip(z, now);
    const ls = root.querySelector('[data-r="list"]'); if (ls) ls.innerHTML = listHtml(z, now);
    const mp = root.querySelector('[data-r="map"]'); if (mp) { const p = mp.querySelector('.pop'), sc = p ? p.scrollTop : 0; mp.innerHTML = mapCard(z, now); const p2 = mp.querySelector('.pop'); if (p2) p2.scrollTop = sc; wireMap(); placePop(); }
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
