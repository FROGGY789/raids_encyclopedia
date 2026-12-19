/* 🛡️ 장비 — 입구 「장비」 아이콘 페이지 (S2)
 *   window.JamGear.mount(el) / unmount() — hub.js 가 처음 누를 때 이 파일을 받아 부름 (quest.js 와 같은 구조 · open/hide 도 같은 뜻)
 *   탭: 🧭 단계별(입구: ① 직업 → ② BiS 세트 → ③ 내 장비 → ④ 비교 · 이것부터 · 강의 코스) · 📋 계산표(부위 × 능력치 표 · 비교 열 · 「자세히 보기」 장비창) · 📚 강의(10강)
 *   데이터: data/gear/items.json · bis.json · jobs.json · materia.json · food.json · lectures.json (tools/gear-build.js — 수치는 게임 데이터, 이름은 한섭 번호로 맞춤)
 *   계산: 레벨 100 식 (MAIN 440 · SUB 420 · DIV 2780) — 아래 CORE (node 로 불러 검증할 수 있게 module.exports 도 함)
 *   저장: 로그인 + gear.save 면 계정(/api/gear · 본인 것만), 아니면 이 브라우저(localStorage 'jamkeon.gear')
 *   권한: gear(입구) · gear.calc(표 편집) · gear.bis(BiS 주소 불러오기) · gear.save(계정 저장)
 */
(() => {
  'use strict';
  /* ================= 계산 (화면 없이도 돌아감) ================= */
  const CORE = (() => {
    const fl = Math.floor;
    const SUBK = ['crt', 'dh', 'det', 'sks', 'sps', 'ten', 'pie'], MAINK = ['str', 'dex', 'vit', 'int', 'mnd'];
    function mk(D) {
      const C = D.jobs.c, I = {}, M = {}, MI = {}, F = {}, J = {};
      for (const x of D.items.it) I[x.i] = x;
      for (const m of D.materia.m) { M[m.k] = m; MI[m.i] = m; }
      for (const f of D.food.f) F[f.i] = f;
      for (const j of D.jobs.j) J[j.a] = j;
      const cap = (x, k) => x ? (typeof x.cp === 'number' ? x.cp : (x.cp && x.cp[k]) || 0) : 0;
      const critRate = c => fl(200 * (c - C.SUB) / C.DIV + 50) / 1000;
      const critMult = c => (1400 + fl(200 * (c - C.SUB) / C.DIV)) / 1000;
      const dhRate = d => fl(550 * (d - C.SUB) / C.DIV) / 1000;
      const autoDh = d => fl(140 * (d - C.SUB) / C.DIV) / 1000;
      const detMult = d => (1000 + fl(140 * (d - C.MAIN) / C.DIV)) / 1000;
      const tenMult = t => (1000 + fl(112 * (t - C.SUB) / C.DIV)) / 1000;
      const gcd = (spd, hs) => fl(fl(fl((1000 - fl(130 * (spd - C.SUB) / C.DIV)) * 2500 / 1000) * (100 - (hs || 0)) / 100) / 10) / 100;
      const wdMult = (job, wd) => fl(C.MAIN * job.mod[job.ms] / 1000 + wd) / 100;
      const apMult = (job, ap) => (Math.trunc((job.r === 't' ? C.apT : C.ap) * (ap - C.MAIN) / C.MAIN) + 100) / 100;
      // 다음 GCD 계단까지 더 필요한 속도
      const nextTier = (spd, hs) => { const g = gcd(spd, hs); for (let d = 1; d <= 600; d++) if (gcd(spd + d, hs) < g) return d; return 0; };
      // 세트 = { it:{ 부위:{ i, m:['crt12',...], rs:{crt..} } }, f:음식 번호 } · o = { race:{str..}, pb }
      function calc(job, set, o) {
        o = o || {};
        const pb = o.pb != null ? o.pb : C.pb, race = o.race || {};
        const g = {}; for (const k of MAINK.concat(SUBK)) g[k] = 0;
        let wd = 0, waste = 0, ilSum = 0, ilN = 0, two = false, hasOh = false; const wslot = {};
        const it = (set && set.it) || {};
        for (const sl in it) {
          const e = it[sl]; const x = e && I[e.i]; if (!x) continue;
          const base = Object.assign({}, x.p);
          if (e.rs) for (const k in e.rs) base[k] = (base[k] || 0) + (e.rs[k] | 0);
          for (const k in base) if (k in g) g[k] += base[k];
          if (sl === 'wp') { wd = x.wd ? x.wd[job.wd === 'mag' ? 1 : 0] : 0; two = !!x.h2; }
          if (sl === 'oh') hasOh = true;
          ilSum += x.l; ilN++;
          const add = {};
          for (const c of e.m || []) { const m = M[c]; if (m) add[m.p] = (add[m.p] || 0) + m.v; }
          let w = 0;
          for (const k in add) { const real = Math.max(0, Math.min(add[k], cap(x, k) - (base[k] || 0))); w += add[k] - real; g[k] += real; }
          waste += w; wslot[sl] = w;
        }
        if (it.wp && I[it.wp.i] && two && !hasOh) { ilSum += I[it.wp.i].l; ilN++; } // 두손 무기는 방패 칸까지 셈
        const t = {};
        for (const k in g) t[k] = MAINK.includes(k) ? fl(C.MAIN * (job.mod[k] || 0) / 100) + g[k] : (k === 'det' || k === 'pie') ? C.MAIN + g[k] : C.SUB + g[k];
        const f = set && F[set.f]; const fb = {};
        if (f) for (const e of f.e) { const hq = f.hq && e[3] != null; const pc = hq ? e[3] : e[1], mx = hq ? e[4] : e[2]; const b = Math.min(mx, fl(t[e[0]] * pc / 100)); t[e[0]] += b; fb[e[0]] = b; }
        const fin = Object.assign({}, t);
        for (const k of [job.ms, 'vit']) fin[k] = fl((t[k] + (race[k] || 0)) * (1 + pb / 100));
        const spd = t[job.sp];
        const r = {
          st: fin, raw: t, food: fb, waste, wslot, wd,
          il: ilN ? Math.floor(ilSum / 12) : 0, ilN,
          critRate: critRate(t.crt), critMult: critMult(t.crt), dhRate: dhRate(t.dh), autoDh: autoDh(t.dh), detMult: detMult(t.det), tenMult: tenMult(t.ten),
          gcd: gcd(spd, job.hs), gcd25: gcd(spd, 0), next: nextTier(spd, job.hs), spd,
          wdMult: wdMult(job, wd), apMult: apMult(job, fin[job.ms])
        };
        // 기대 대미지(위력 100 한 방 · 비교용 상대값) — 속도는 넣지 않고 GCD 로 따로 봄
        r.dmg = 100 * r.apMult * r.detMult * r.wdMult * (job.r === 't' ? r.tenMult : 1) * (job.tm || 1) * (1 + r.critRate * (r.critMult - 1)) * (1 + r.dhRate * 0.25);
        return r;
      }
      return { C, I, M, MI, F, J, cap, calc, gcd, nextTier, critRate, critMult, dhRate, autoDh, detMult, tenMult, wdMult, apMult };
    }
    return { mk, SUBK, MAINK };
  })();
  if (typeof window === 'undefined' || typeof document === 'undefined') { if (typeof module === 'object' && module.exports) module.exports = CORE; return; }
  if (window.JamGear) return;

  /* ================= 화면 ================= */
  const SRC = (document.currentScript && document.currentScript.src) || '';
  const VER = (SRC.match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const BASE = SRC ? SRC.replace(/[?#].*$/, '').replace(/[^/]*$/, '') : './';
  const KEY = 'jamkeon.gear';
  const ICO = n => { if (!n) return ''; const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Math.round(n).toLocaleString('ko-KR');
  const pct1 = v => (v * 100).toFixed(1) + '%';
  const sgn = (v, d) => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v).toFixed(d == null ? 0 : d);
  const AU = () => !!(window.JamAuth && window.JamAuth.active);
  const can = k => !AU() || !window.JamAuth.ready ? 'w' : window.JamAuth.can(k);
  const vis = k => can(k) !== 'h';
  const edit = () => can('gear.calc') === 'w';
  const sync = () => AU() && window.JamAuth.ready && window.JamAuth.user && window.JamAuth.can('gear.save') === 'w';
  const TABS = [['wiz', '🧭', '단계별'], ['calc', '📋', '계산표'], ['lect', '📚', '강의']];
  const SL = [['wp', '무기'], ['oh', '방패'], ['hd', '머리'], ['bd', '몸통'], ['hn', '손'], ['lg', '다리'], ['ft', '발'], ['ea', '귀걸이'], ['nk', '목걸이'], ['wr', '팔찌'], ['r1', '반지 1'], ['r2', '반지 2']];
  const SLN = Object.fromEntries(SL);
  const ISL = s => (s === 'r1' || s === 'r2') ? 'rg' : s;
  const SN = { crt: '극대화', dh: '직격', det: '의지력', sks: '기술 속도', sps: '마법 속도', ten: '불굴', pie: '신앙', str: '힘', dex: '민첩성', vit: '활력', int: '지능', mnd: '정신력' };
  const SS = { crt: '극대', dh: '직격', det: '의지', sks: '속도', sps: '속도', ten: '불굴', pie: '신앙' };
  const ROLE = [['t', '방어 역할(탱커)'], ['h', '회복 역할(힐러)'], ['m', '근거리 공격'], ['r', '원거리 물리 공격'], ['c', '마법 공격']];
  const SRCN = { sv: '영식', tm: '석판 교환', ta: '석판 보강', cr: '제작', ca: '제작 보강', ex: '극 토벌전', ul: '절', rl: '유물 무기', al: '연합 레이드', fd: '특수 필드', nr: '일반 레이드', dg: '던전', dd: '딥던전' };
  const SRCC = { sv: 'gold', ul: 'gold', ex: 'pri', al: 'pri', fd: 'pri', rl: 'pri', tm: 'sea', ta: 'sea', nr: 'sea', cr: 'ok', ca: 'ok', dg: '', dd: '' };
  // 「얻기 쉬운 순」 대략 순서: 거래소에서 살 수 있는 제작 → 매주 모으는 석판 → 일반 레이드 → 보강 → 토벌전 · 필드 → 영식(층이 낮을수록) → 유물 → 절
  const EASE = { cr: 1, tm: 2, nr: 3, ca: 4, ta: 5, ex: 6, al: 6, fd: 7, sv: 8, rl: 12, ul: 14, dg: 2, dd: 9 };
  const ease = x => !x ? 99 : (EASE[x.src] || 10) + (x.src === 'sv' ? (x.f || 4) * 0.5 : 0);

  let D = null, dP = null, K = null, host = null, root = null, S = null, saveT = 0, toastT = 0, dlgId = 0, lecOpen = 0, busy = false;

  /* ---------- 저장 ---------- */
  // S = { v:1, tab, step, job, b:{직업:세트 키}, cmp:{직업:[키]}, my:{직업:{it,f}}, imp:{직업:[세트]}, read:[강 번호], ord:'eff'|'easy', det:0|1, race:종족 번호, va:{직업:키}, vb:{직업:키} }
  function load() {
    let j = null; try { j = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    return Object.assign({ v: 1, tab: 'wiz', step: 1, job: '', b: {}, cmp: {}, my: {}, imp: {}, read: [], ord: 'eff', det: 0, race: 0, va: {}, vb: {} }, j && j.v === 1 ? j : {});
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    if (!sync()) return;
    clearTimeout(saveT); saveT = setTimeout(push, 1500);
  }
  // 서버 모양 (워커가 모양 · 크기를 다시 검사): { my:{ 직업:{ it:{ 부위:{ i, m:[코드], rs? } }, f } }, read:[1..10] }
  function enc() {
    const my = {};
    for (const a in S.my) { const s = S.my[a]; if (!s || !K.J[a]) continue; const it = {};
      for (const sl in s.it || {}) { const e = s.it[sl]; if (!e || !K.I[e.i] || !SLN[sl]) continue; const o = { i: e.i, m: (e.m || []).filter(c => K.M[c]).slice(0, 5) }; if (e.rs) { o.rs = {}; for (const k in e.rs) if (CORE.SUBK.includes(k)) o.rs[k] = Math.max(0, Math.min(2000, e.rs[k] | 0)); } it[sl] = o; }
      my[a] = { it, f: s.f && K.F[s.f] ? s.f : 0 }; }
    return { my, read: S.read.filter(n => n >= 1 && n <= 10) };
  }
  const tok = () => { try { return (JSON.parse(localStorage.getItem('jamkeon.auth') || 'null') || {}).t || ''; } catch (e) { return ''; } };
  function call(method, path, data) {
    const A = window.JamAuth;
    if (path === '/api/gear' && A) { if (method === 'GET' && A.gearGet) return A.gearGet(); if (method === 'PUT' && A.gearSave) return A.gearSave(data); }
    const t = tok();
    return fetch(String(window.JAM_AUTH_URL || '') + path, { method, headers: Object.assign({}, data ? { 'Content-Type': 'application/json' } : {}, t ? { Authorization: 'Bearer ' + t } : {}), body: data ? JSON.stringify(data) : undefined, cache: 'no-store' })
      .then(r => r.json().catch(() => ({})).then(j => { if (!r.ok) { const e = new Error((j && j.message) || '서버 응답 ' + r.status); e.status = r.status; throw e; } return j; }));
  }
  function push() { if (!sync() || !K) return; call('PUT', '/api/gear', enc()).then(() => badge()).catch(() => badge('저장 실패 — 이 브라우저에는 남아 있어요')); }
  function pull() {
    if (!sync()) { badge(); return; }
    call('GET', '/api/gear').then(o => {
      if (!o || !o.my) { badge(); return; }
      for (const a in o.my) if (K.J[a]) S.my[a] = o.my[a]; // 서버에 있는 직업은 서버 것을 씀
      for (const n of o.read || []) if (!S.read.includes(n)) S.read.push(n);
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
      draw(); badge();
    }).catch(() => badge());
  }
  function badge(err) {
    const b = root && root.querySelector('.jgr .sv'); if (!b) return;
    if (err) { b.className = 'sv pl warn'; b.textContent = err; return; }
    if (sync()) { b.className = 'sv pl ok'; b.innerHTML = '<i class="em">☁️</i>계정에 저장'; }
    else { b.className = 'sv pl'; b.innerHTML = '<i class="em">💾</i>' + (AU() && window.JamAuth.user ? '이 브라우저에만 저장 · 권한 없음' : '이 브라우저에만 저장'); }
  }

  /* ---------- 데이터 ---------- */
  function data() {
    if (D) return Promise.resolve(D);
    const g = f => fetch(BASE + 'data/gear/' + f + '.json?v=' + VER).then(r => { if (!r.ok) throw new Error('장비 자료를 못 받았어요 (' + r.status + ')'); return r.json(); });
    return dP || (dP = Promise.all(['items', 'bis', 'jobs', 'materia', 'food', 'lectures'].map(g)).then(([items, bis, jobs, materia, food, lect]) => {
      D = { items, bis, jobs, materia, food, lect }; K = CORE.mk(D); return D;
    }).catch(e => { dP = null; throw e; }));
  }
  const job = () => K.J[S.job] || null;
  const cols = j => ['crt', 'dh', 'det', j.sp].concat(j.r === 't' ? ['ten'] : j.r === 'h' ? ['pie'] : []);
  const okFor = (x, a) => { const l = D.items.jc[x.c]; return !!(l && l.includes(a)); };
  const slotsOf = j => SL.filter(([s]) => s !== 'oh' || j.oh);
  const sets = () => (D.bis.s[S.job] || []).map((s, i) => Object.assign({ key: 'b' + i }, s)).concat((S.imp[S.job] || []).map((s, i) => Object.assign({ key: 'i' + i, imp: 1 }, s)));
  const mySet = () => { const m = S.my[S.job]; if (m && m.it) return m; return (S.my[S.job] = { it: {}, f: 0 }); };
  const getSet = k => { if (k === 'my') return Object.assign({ key: 'my', n: '내 장비' }, mySet()); return sets().find(s => s.key === k) || null; };
  const bKey = () => { const k = S.b[S.job]; return getSet(k) ? k : (sets()[0] || {}).key || ''; };
  const raceAdd = () => { const t = D.jobs.tr.find(x => x.id === S.race); return t || {}; };
  const C = s => K.calc(job(), s, { race: raceAdd() });
  const relicRs = id => { for (const a in D.bis.s) for (const s of D.bis.s[a]) for (const sl in s.it) if (s.it[sl].i === id && s.it[sl].rs) return Object.assign({}, s.it[sl].rs); return null; };
  const clone = s => JSON.parse(JSON.stringify({ it: s.it || {}, f: s.f || 0 }));
  const sameE = (a, b) => (!a && !b) || (a && b && a.i === b.i && (a.m || []).join() === (b.m || []).join() && JSON.stringify(a.rs || {}) === JSON.stringify(b.rs || {}));
  const shortN = s => s ? s.n : '';
  function toast(t) { const el = root && root.querySelector('.jgr .toast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2400); }

  /* ---------- 조각 ---------- */
  const pl = (t, c, a) => `<span class="pl ${c || ''}"${a || ''}>${esc(t)}</span>`;
  const srcPl = x => x && x.src ? `<button type="button" class="pl ${SRCC[x.src] || ''} lk" data-src="${x.i}" title="어디서 얻나요">${esc(SRCN[x.src] || '기타')}${x.src === 'sv' && x.f ? ' ' + x.f + '층' : ''}</button>` : (x ? `<button type="button" class="pl lk" data-src="${x.i}">얻는 곳</button>` : '');
  const ico = (x, cls) => x && x.ic ? `<img class="${cls || 'ic'}" src="${ICO(x.ic)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : `<span class="${cls || 'ic'} no"></span>`;
  const matTxt = c => { const m = K.M[c]; return m ? SS[m.p] + ' +' + m.v : c; };
  function itemOpts(j, sl, cur) {
    const L = D.items.it.filter(x => x.s === ISL(sl) && okFor(x, j.a)).sort((a, b) => b.l - a.l || a.n.localeCompare(b.n, 'ko'));
    return `<option value="0">— 비어 있음 —</option>` + L.map(x => `<option value="${x.i}"${cur === x.i ? ' selected' : ''}>${x.l} · ${esc(x.n)}</option>`).join('');
  }
  function matSlots(x) { if (!x) return 0; return x.ov ? 5 : (x.ms || 0); }
  function matOpts(j, x, p, cur) {
    const G = (x.ov && p > x.ms) ? [11] : [12, 11];
    const ks = cols(j); let o = '<option value="">빈 칸</option>', seen = false;
    for (const g of G) for (const k of ks) { const c = k + g, m = K.M[c]; if (!m) continue; if (c === cur) seen = true; o += `<option value="${c}"${c === cur ? ' selected' : ''}>${SS[k]} +${m.v}</option>`; }
    if (cur && !seen && K.M[cur]) o += `<option value="${cur}" selected>${matTxt(cur)}</option>`;
    return o;
  }
  function matRow(j, key, sl, e, ro) {
    const x = e && K.I[e.i]; const n = matSlots(x); if (!n) return x && x.rl ? `<span class="mut sm">유물 무기 · 마테리아 칸 없음</span>` : '';
    let h = '';
    for (let p = 0; p < n; p++) {
      const c = (e.m || [])[p] || '';
      h += ro ? (c ? pl(matTxt(c), 'mp ' + (K.M[c] ? 'c-' + K.M[c].p : '')) : pl('빈 칸', 'mp em'))
        : `<select class="msel ed${c && K.M[c] ? ' c-' + K.M[c].p : ''}${p >= (x.ms || 0) ? ' ov' : ''}" data-mt="${sl}:${p}" aria-label="${SLN[sl]} 마테리아 ${p + 1}${p >= (x.ms || 0) ? ' (금단)' : ''}"${edit() ? '' : ' disabled'}>${matOpts(j, x, p, c)}</select>`;
    }
    return h;
  }
  const statBars = (st, j, mx) => cols(j).map(k => `<div class="sb"><span class="k c-${k}">${SS[k]}</span><span class="bar"><i class="b-${k}" style="width:${Math.max(2, Math.min(100, (st[k] - 400) / (mx - 400) * 100)).toFixed(1)}%"></i></span><b class="num">${st[k]}</b></div>`).join('');
  const lectDone = n => S.read.includes(n);
  function courseRow(title) {
    const L = D.lect; const done = L.filter(l => lectDone(l.n)).length; const nx = (L.find(l => !lectDone(l.n)) || L[L.length - 1]).n;
    return `<section class="card course"><div class="hrow"><h3 class="h3">${esc(title || '장비 맞추기 첫걸음')}</h3>${pl(done + ' / ' + L.length + '강', 'pri')}<span class="sp"></span><button type="button" class="pb" data-lec="${nx}">${nx}강 이어 보기</button></div>
      <div class="lrow">${L.map(l => `<button type="button" class="lc in${lectDone(l.n) ? ' done' : ''}${l.n === nx ? ' cur' : ''}" data-lec="${l.n}"><span class="r1"><span class="dot${lectDone(l.n) ? ' done' : l.n === nx ? ' cur' : ''}">${l.n}</span><span class="sp"></span>${lectDone(l.n) ? pl('읽음', 'ok') : l.n === nx ? pl('다음', 'pri') : ''}</span><b class="nm2">${esc(l.t)}</b></button>`).join('')}</div></section>`;
  }

  /* ---------- 큰 틀 ---------- */
  function shell() {
    const tabs = TABS.map(([k, e, t]) => `<button type="button" data-gt="${k}" class="${S.tab === k ? 'on' : ''}" aria-pressed="${S.tab === k}"><span>${e}</span>${t}</button>`).join('');
    return `<div class="jgr"><div class="hd"><div><h1>장비</h1><p>내 장비를 BiS(가장 좋은 조합)와 견주어, 무엇부터 바꾸면 좋은지 알려 드립니다.</p></div><div class="hr"><span class="sv pl"><i class="em">💾</i>이 브라우저에만 저장</span></div></div>
      <div class="seg" role="tablist">${tabs}</div><div class="bd"></div><div class="toast" role="status"></div><div class="dlgw"></div></div>`;
  }
  function draw() {
    if (!root) return;
    if (!root.querySelector('.jgr')) root.innerHTML = shell();
    const bd = root.querySelector('.jgr .bd');
    root.querySelectorAll('.jgr .seg [data-gt]').forEach(b => { const on = b.dataset.gt === S.tab; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    if (!D) { bd.innerHTML = '<div class="card emp">장비 자료를 불러오는 중입니다…</div>'; return; }
    if (S.tab === 'calc' && !vis('gear.calc')) S.tab = 'wiz';
    if (S.tab !== 'lect' && !job()) { S.tab = 'wiz'; S.step = 1; }
    bd.innerHTML = S.tab === 'calc' ? calcView() : S.tab === 'lect' ? lectView() : wizView();
    fit(); badge();
    if (window.JamAuth && window.JamAuth.apply) try { window.JamAuth.apply(root); } catch (e) {}
  }

  /* ---------- 🧭 단계별 ---------- */
  const STEPS = ['직업 고르기', 'BiS 세트 고르기', '내 장비 넣기', '비교 · 다음 할 일'];
  function wizView() {
    const j = job(); const st = j ? S.step : 1;
    const nav = STEPS.map((t, i) => { const n = i + 1, dis = n > 1 && !j; return `${i ? '<i class="ln"></i>' : ''}<button type="button" class="stp${n === st ? ' on' : ''}${n < st ? ' done' : ''}" data-step="${n}"${dis ? ' disabled' : ''}><span class="dot${n < st ? ' done' : n === st ? ' cur' : ''}">${n}</span><span class="nw">${t}</span></button>`; }).join('');
    let body = '';
    if (st === 1) body = step1(); else if (st === 2) body = step2(); else if (st === 3) body = step3(); else body = step4();
    const prev = st > 1 ? `<button type="button" class="bt" data-step="${st - 1}">← 이전 단계</button>` : '';
    const next = st < 4 && j ? `<button type="button" class="pb" data-step="${st + 1}">다음: ${STEPS[st]} →</button>` : '';
    return `<div class="card wz"><div class="steps">${nav}</div>${body}<div class="wnav">${prev}<span class="sp"></span>${next}</div></div>${courseRow()}`;
  }
  function step1() {
    return `<section class="stg"><h2 class="h2"><span class="dot cur">1</span>직업을 골라 주세요</h2><p class="mut lead2">직업마다 쓰는 주능력치와 속도 종류가 다릅니다. 고른 직업의 장비만 보여 드립니다.</p>
      ${ROLE.map(([r, rn]) => `<div class="rl"><span class="k">${rn}</span><div class="jobs">${D.jobs.j.filter(x => x.r === r).map(x => `<button type="button" class="job in${S.job === x.a ? ' on' : ''}" data-job="${x.a}"><span class="ico r-${x.r}">${esc(x.n[0])}</span><span class="nw jn">${esc(x.n)}</span><span class="k">${SN[x.ms]}</span></button>`).join('')}</div></div>`).join('')}</section>`;
  }
  function setCard(s, on, j) {
    const r = C(s);
    const nm = s.n.match(/^(.*?)\s*\(([^()]*)\)\s*$/) || [0, s.n, ''];
    return `<button type="button" class="sc in${on ? ' on' : ''}" data-pick="${s.key}" title="${esc(s.n)}"><span class="r1"><b class="nm">${esc(nm[1])}</b>${s.imp ? pl('불러옴', 'sea') : ''}${on ? pl('목표', 'pri') : ''}</span>${nm[2] ? `<span class="nm mut sm sub2">${esc(nm[2])}</span>` : ''}
      <span class="r2"><span class="pr"><span class="k">GCD</span><b class="num">${r.gcd.toFixed(2)}</b></span><span class="pr"><span class="k">기대값</span><b class="num">${fmt(r.dmg)}</b></span><span class="pr"><span class="k">평균 아이템 레벨</span><b class="num">${r.il}</b></span></span>
      <span class="bars">${statBars(r.st, j, 3800)}</span></button>`;
  }
  function step2() {
    const j = job(), bk = bKey();
    const L = sets();
    const imp = vis('gear.bis') ? `<div class="imp in bisurl"><div class="hrow"><b class="h4">BiS 주소 붙여 넣기</b><span class="mut sm">공개 장비 계획 사이트에서 「공유」로 받은 주소를 넣으면 이 목록에 더해 드립니다.</span></div>
      <div class="ir"><input type="url" class="inp" data-bisu placeholder="https://… 공유 주소" autocomplete="off" spellcheck="false"><button type="button" class="pb" data-a="bisload"${busy ? ' disabled' : ''}>${busy ? '불러오는 중…' : '불러오기'}</button></div><div class="imsg mut sm" aria-live="polite"></div></div>` : '';
    return `<section class="stg"><h2 class="h2"><span class="dot cur">2</span>목표로 삼을 BiS 세트를 골라 주세요</h2>
      <p class="mut lead2">BiS 는 지금 얻을 수 있는 장비 가운데 가장 강한 조합입니다. 이름 앞 숫자는 GCD(글로벌 재사용 시간)입니다. 처음이라면 맨 앞 세트를 고르셔도 됩니다. <button type="button" class="tl" data-lec="7">7강 · BiS 읽는 법</button></p>
      <div class="scs">${L.map(s => setCard(s, s.key === bk, j)).join('')}</div>${imp}</section>`;
  }
  function slotCard(j, sl, e, bE) {
    const x = e && K.I[e.i], diff = !sameE(e, bE);
    const r = C(mySet()); const w = r.wslot[sl] || 0;
    return `<div class="slc in${diff ? ' diff' : ''}"><div class="r1">${ico(x)}<b class="nw">${SLN[sl]}</b>${x ? pl(String(x.l)) : ''}<span class="sp"></span>${srcPl(x)}</div>
      <select class="isel ed" data-sl="${sl}" aria-label="${SLN[sl]} 장비"${edit() ? '' : ' disabled'}>${itemOpts(j, sl, e ? e.i : 0)}</select>
      <div class="mats">${matRow(j, 'my', sl, e, !edit())}${w ? `<span class="waste">${w} 낭비</span>` : ''}</div>
      ${bE && diff ? `<div class="tob nm">→ BiS: ${esc((K.I[bE.i] || {}).n || '')}</div>` : ''}</div>`;
  }
  function step3() {
    const j = job(), my = mySet(), b = getSet(bKey()), r = C(my);
    return `<section class="stg"><div class="hrow"><h2 class="h2"><span class="dot cur">3</span>지금 끼고 있는 장비를 넣어 주세요</h2><span class="sp"></span>
      <button type="button" class="bt ed" data-a="copyb"${edit() ? '' : ' disabled'}>BiS 와 같게 시작</button><button type="button" class="bt ed" data-a="clear"${edit() ? '' : ' disabled'}>모두 비우기</button></div>
      <p class="mut lead2">부위마다 장비를 고르고, 박혀 있는 마테리아를 넣어 주세요. 「BiS 와 같게 시작」을 누른 뒤 다른 칸만 고치면 빠릅니다. 빨간 테두리는 BiS 와 다른 칸입니다.</p>
      <div class="sum">${sumLine(r)}</div>
      <div class="slg">${slotsOf(j).map(([sl]) => slotCard(j, sl, my.it[sl], b && b.it[sl])).join('')}</div>
      <div class="fr"><span class="k">음식</span><select class="isel fsel ed" data-food="my"${edit() ? '' : ' disabled'}>${foodOpts(my.f)}</select></div></section>`;
  }
  function sumLine(r) {
    return `<span class="k">GCD</span><b class="num">${r.gcd.toFixed(2)}</b><span class="k">극대화</span><b class="num">${pct1(r.critRate)}</b><span class="k">직격</span><b class="num">${pct1(r.dhRate)}</b><span class="k">의지력</span><b class="num">×${r.detMult.toFixed(3)}</b><span class="k">기대값</span><b class="num">${fmt(r.dmg)}</b>${r.waste ? pl(r.waste + '점 낭비', 'warn') : ''}`;
  }
  function foodOpts(cur) { return `<option value="0">음식 없음</option>` + D.food.f.slice().sort((a, b) => b.l - a.l).map(f => `<option value="${f.i}"${cur === f.i ? ' selected' : ''}>${f.l} · ${esc(f.n)} (${f.e.map(e => SS[e[0]] || SN[e[0]]).join('·')})</option>`).join(''); }
  function setSel(attr, cur) { const o = [['my', '내 장비']].concat(sets().map(s => [s.key, s.n])); return `<select class="isel" ${attr} title="${esc((o.find(x => x[0] === cur) || o[0])[1])}">${o.map(([k, n]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`; }
  function todo(A, B, lim) {
    const j = job(); const rA = C(A); const out = [];
    for (const [sl] of slotsOf(j)) {
      const a = A.it[sl], b = B.it[sl]; if (sameE(a, b) || !b) continue;
      const T = clone(A); T.it[sl] = JSON.parse(JSON.stringify(b)); const rT = C(T);
      out.push({ sl, x: K.I[b.i], gain: rT.dmg / rA.dmg - 1, dg: rT.gcd - rA.gcd });
    }
    out.sort(S.ord === 'easy' ? (p, q) => ease(p.x) - ease(q.x) || q.gain - p.gain : (p, q) => q.gain - p.gain);
    return out.slice(0, lim || 12);
  }
  function ordSeg() { return `<div class="seg sm">${[['eff', '효율 순'], ['easy', '얻기 쉬운 순']].map(([k, t]) => `<button type="button" data-ord="${k}" class="${S.ord === k ? 'on' : ''}">${t}</button>`).join('')}</div>`; }
  function vsCol(tag, s, r, sel) {
    return `<div class="vc in"><div class="hrow"><span class="dot ${tag === 'A' ? '' : 'cur'}">${tag}</span>${sel}</div>
      <div class="g2"><div><span class="k">GCD</span><b class="big num">${r.gcd.toFixed(2)}</b></div><div><span class="k">기대값 (위력 100)</span><b class="big num">${fmt(r.dmg)}</b></div>
      <div><span class="k">극대화</span><b class="num">${pct1(r.critRate)}</b> <span class="mut sm num">${r.st.crt}</span></div><div><span class="k">직격</span><b class="num">${pct1(r.dhRate)}</b> <span class="mut sm num">${r.st.dh}</span></div>
      <div><span class="k">의지력</span><b class="num">×${r.detMult.toFixed(3)}</b> <span class="mut sm num">${r.st.det}</span></div><div><span class="k">평균 아이템 레벨</span><b class="num">${r.il || '—'}</b></div></div></div>`;
  }
  function step4() {
    const j = job(), ka = S.va[S.job] || 'my', kb = S.vb[S.job] || bKey();
    const A = getSet(ka) || getSet('my'), B = getSet(kb) || getSet(bKey()) || getSet('my');
    const ra = C(A), rb = C(B);
    const dl = (lab, v, d, good) => `<span class="k">${lab}</span><b class="num ${v === 0 ? '' : (good ? v > 0 : v < 0) ? 'up' : 'dn'}">${sgn(v, d)}</b>`;
    const mid = `<div class="vm in"><span class="k">A − B</span>${dl('GCD', ra.gcd - rb.gcd, 2, false)}${dl('기대값', (ra.dmg / rb.dmg - 1) * 100, 1, true).replace('</b>', '%</b>')}${cols(j).map(k => dl(SS[k], ra.st[k] - rb.st[k], 0, k === j.sp ? null : true)).join('')}</div>`;
    const chips = slotsOf(j).map(([sl]) => { const a = A.it[sl], b = B.it[sl], same = sameE(a, b); return `<div class="dc in${same ? '' : ' diff'}"><div class="r1"><b class="nw">${SLN[sl]}</b><span class="sp"></span>${same ? pl('같음', 'ok') : pl('다름', 'warn')}</div><div class="nm sm">A ${esc((a && K.I[a.i] || {}).n || '비어 있음')}</div><div class="nm sm">B ${esc((b && K.I[b.i] || {}).n || '비어 있음')}</div></div>`; }).join('');
    const T = todo(A, B, 8);
    const td = T.length ? T.map((t, i) => `<div class="td in${i === 0 ? ' top' : ''}"><div class="r1"><span class="dot${i === 0 ? ' cur' : ''}">${i + 1}</span><b class="nw">${SLN[t.sl]}</b><span class="sp"></span><b class="num ${t.gain > 0 ? 'up' : t.gain < 0 ? 'dn' : ''}">${sgn(t.gain * 100, 1)}%</b></div>
      <div class="nm">${esc(t.x ? t.x.n : '')}</div><div class="r1">${srcPl(t.x)}${t.x ? pl(String(t.x.l)) : ''}${t.dg ? pl('GCD ' + sgn(t.dg, 2), t.dg < 0 ? 'sea' : '') : ''}<span class="sp"></span><button type="button" class="tl" data-src="${t.x ? t.x.i : 0}">어디서 얻나요</button></div></div>`).join('')
      : `<div class="mut">A 와 B 가 모든 칸이 같습니다. 바꿀 것이 없습니다.</div>`;
    return `<section class="stg"><h2 class="h2"><span class="dot cur">4</span>두 세트를 견주어 봅니다</h2>
      <p class="mut lead2">왼쪽 A 와 오른쪽 B 를 골라 비교합니다. 기대값은 「위력 100 한 방」의 평균 대미지로, 세트끼리 견주는 상대값입니다. 속도는 기대값에 넣지 않고 GCD 로 따로 보여 드립니다.</p>
      <div class="vs">${vsCol('A', A, ra, setSel('data-vsa', ka))}${mid}${vsCol('B', B, rb, setSel('data-vsb', kb))}</div>
      <h3 class="h3 mt">부위별 다름</h3><div class="dcs">${chips}</div>
      <div class="hrow mt"><h3 class="h3">이것부터 바꾸세요</h3><span class="mut sm">A 의 한 칸만 B 로 바꿨을 때</span><span class="sp"></span>${ordSeg()}</div>
      ${S.ord === 'easy' ? '<p class="mut sm">얻기 쉬운 순: 거래소에서 살 수 있는 제작 장비와 매주 모으는 석판을 앞에, 영식 위층 · 유물 · 절을 뒤에 둔 대략의 순서입니다.</p>' : ''}
      <div class="tds">${td}</div></section>`;
  }

  /* ---------- 📋 계산표 ---------- */
  function calcView() {
    const j = job(), my = mySet(), r = C(my), cs = cols(j);
    const cmp = (S.cmp[S.job] || [bKey()]).filter(k => getSet(k)).slice(0, 3);
    const first = getSet(cmp[0]) || null, rf = first ? C(first) : null;
    const jsel = `<select class="isel jsel" data-jobsel aria-label="직업">${ROLE.map(([ro, rn]) => `<optgroup label="${rn}">${D.jobs.j.filter(x => x.r === ro).map(x => `<option value="${x.a}"${x.a === S.job ? ' selected' : ''}>${esc(x.n)}</option>`).join('')}</optgroup>`).join('')}</select>`;
    const chips = sets().map(s => { const ci = cmp.indexOf(s.key); return `<button type="button" class="ck${ci >= 0 ? ' on' : ''}" data-cmp="${s.key}" aria-pressed="${ci >= 0}">${ci >= 0 ? (ci + 1) + ' · ' : ''}${esc(s.n.replace(/\s*\(([^()]*)\)\s*$/, ' · $1'))}</button>`; }).join('');
    const load = `<select class="isel ed" data-loadleft aria-label="왼쪽에 불러오기"${edit() ? '' : ' disabled'}><option value="">세트 고르기…</option>${sets().map(s => `<option value="${s.key}">${esc(s.n)}</option>`).join('')}</select>`;
    const rows = slotsOf(j).map(([sl]) => {
      const e = my.it[sl], x = e && K.I[e.i];
      const tot = {}; if (x) { for (const k of cs) tot[k] = (x.p[k] || 0) + ((e.rs && e.rs[k]) || 0); }
      // 마테리아로 실제 오른 값까지 더해 보여 줌
      if (x) { const add = {}; for (const c of e.m || []) { const m = K.M[c]; if (m) add[m.p] = (add[m.p] || 0) + m.v; } for (const k in add) if (k in tot || cs.includes(k)) tot[k] = (tot[k] || 0) + Math.max(0, Math.min(add[k], K.cap(x, k) - ((x.p[k] || 0) + ((e.rs && e.rs[k]) || 0)))); }
      const dif = cmp.some(k => !sameE(e, (getSet(k) || { it: {} }).it[sl]));
      const w = r.wslot[sl] || 0;
      return `<tr class="${dif ? 'df' : ''}"><th class="slt" scope="row"><span class="nw">${SLN[sl]}</span></th>
        <td class="itc"><div class="itw">${ico(x, 'ic sm')}<select class="isel ed" data-sl="${sl}" aria-label="${SLN[sl]} 장비"${edit() ? '' : ' disabled'}>${itemOpts(j, sl, e ? e.i : 0)}</select></div></td>
        <td class="srcc" data-l="얻는 곳">${srcPl(x)}</td>
        ${cs.map(k => `<td class="n st" data-l="${SS[k]}"><span class="c-${k}">${x && tot[k] ? tot[k] : '–'}</span></td>`).join('')}
        <td class="mc" data-l="마테리아"><div class="mats">${matRow(j, 'my', sl, e, !edit())}${w ? `<span class="waste">${w} 낭비</span>` : ''}</div></td>
        ${cmp.map((k, ci) => { const s = getSet(k), o = s && s.it[sl], ox = o && K.I[o.i]; return `<td class="cc${sameE(e, o) ? '' : ' x'}" data-l="비교 ${ci + 1}" title="${esc(s ? s.n : '')}"><span class="nm">${ox ? esc(ox.n) : '—'}</span>${o && o.m && o.m.length ? `<span class="mut sm nw">${o.m.map(matTxt).join(' · ')}</span>` : ''}</td>`; }).join('')}</tr>`;
    }).join('');
    const foot = `<tr class="ft"><th scope="row">합계</th><td class="itc"><div class="itw"><span class="k">음식</span><select class="isel fsel ed" data-food="my"${edit() ? '' : ' disabled'}>${foodOpts(my.f)}</select></div></td>
      <td class="srcc" data-l="평균 아이템 레벨"><b class="num">${r.il || '—'}</b></td>
      ${cs.map(k => `<td class="n st" data-l="${SS[k]}"><b class="c-${k}">${r.st[k]}</b></td>`).join('')}<td class="mc" data-l="낭비">${r.waste ? `<span class="waste">${r.waste}점 낭비</span>` : '<span class="mut sm">낭비 없음</span>'}</td>
      ${cmp.map((k, ci) => { const s = getSet(k), rr = C(s); return `<td class="cc" data-l="비교 ${ci + 1}"><b class="num">GCD ${rr.gcd.toFixed(2)} · ${fmt(rr.dmg)}</b></td>`; }).join('')}</tr>`;
    const head = `<tr><th>부위</th><th>내 장비 (고르기)</th><th>얻는 곳</th>${cs.map(k => `<th class="n c-${k}">${SS[k]}</th>`).join('')}<th>마테리아</th>${cmp.map((k, ci) => `<th class="cch" title="${esc(getSet(k).n)}">${(n => { const i = n.indexOf(' · '), h = i < 0 ? n : n.slice(0, i), t = i < 0 ? '' : n.slice(i + 3).replace(/\s*\(([^()]*)\)\s*$/, ' · $1'); return `<span class="nm">비교 ${ci + 1} · ${esc(h)}</span>${t ? `<span class="nm mut sm">${esc(t)}</span>` : ''}`; })(getSet(k).n)}</th>`).join('')}</tr>`;
    const nd = rf ? slotsOf(j).filter(([sl]) => !sameE(my.it[sl], first.it[sl])).length : 0;
    const side = `<aside class="side"><section class="card pad"><div class="hrow"><h3 class="h3">한눈에</h3><span class="sp"></span>${rf ? pl(nd ? nd + '칸 다름' : '모두 같음', nd ? 'warn' : 'ok') : ''}</div>
      <table class="mini"><tr><th></th><th class="n">내 장비</th>${rf ? '<th class="n">비교 1</th>' : ''}</tr>
      <tr><td>GCD</td><td class="n"><b>${r.gcd.toFixed(2)}</b></td>${rf ? `<td class="n"><b>${rf.gcd.toFixed(2)}</b></td>` : ''}</tr>
      ${j.hs ? `<tr><td class="mut">가속 없는 GCD</td><td class="n">${r.gcd25.toFixed(2)}</td>${rf ? `<td class="n">${rf.gcd25.toFixed(2)}</td>` : ''}</tr>` : ''}
      <tr><td>극대화 확률</td><td class="n"><b>${pct1(r.critRate)}</b></td>${rf ? `<td class="n"><b>${pct1(rf.critRate)}</b></td>` : ''}</tr>
      <tr><td>극대화 배율</td><td class="n">×${r.critMult.toFixed(3)}</td>${rf ? `<td class="n">×${rf.critMult.toFixed(3)}</td>` : ''}</tr>
      <tr><td>직격 확률</td><td class="n"><b>${pct1(r.dhRate)}</b></td>${rf ? `<td class="n"><b>${pct1(rf.dhRate)}</b></td>` : ''}</tr>
      <tr><td>의지력 배율</td><td class="n"><b>×${r.detMult.toFixed(3)}</b></td>${rf ? `<td class="n"><b>×${rf.detMult.toFixed(3)}</b></td>` : ''}</tr>
      ${j.r === 't' ? `<tr><td>불굴 배율</td><td class="n">×${r.tenMult.toFixed(3)}</td>${rf ? `<td class="n">×${rf.tenMult.toFixed(3)}</td>` : ''}</tr>` : ''}
      <tr><td>${SN[j.ms]}</td><td class="n">${fmt(r.st[j.ms])}</td>${rf ? `<td class="n">${fmt(rf.st[j.ms])}</td>` : ''}</tr>
      <tr><td>기대값 (위력 100)</td><td class="n"><b>${fmt(r.dmg)}</b></td>${rf ? `<td class="n"><b>${fmt(rf.dmg)}</b></td>` : ''}</tr></table>
      <p class="mut sm tier">GCD 다음 계단까지 ${SN[j.sp]} <b>+${r.next}</b> 필요합니다.</p>
      ${rf ? `<div class="dbar">${cs.map(k => { const d = r.st[k] - rf.st[k], w = Math.min(100, Math.abs(d) / 8); return `<div class="drow"><span class="k c-${k} nw">${SN[k]}</span><span class="num sm nw">${fmt(r.st[k])} / ${fmt(rf.st[k])}</span><span class="dtr"><i class="${d >= 0 ? 'p' : 'm'}" style="width:${w.toFixed(1)}%"></i></span><b class="num nw ${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${sgn(d)}</b></div>`; }).join('')}</div>` : ''}</section>
      ${rf ? `<section class="card pad"><div class="hrow"><h3 class="h3">이것부터 바꾸세요</h3><span class="sp"></span>${ordSeg()}</div><div class="tl2">${todo(my, first, 6).map((t, i) => { const mx = Math.max(0.0001, ...todo(my, first, 6).map(z => Math.abs(z.gain))); return `<div class="tr2"><span class="dot${i === 0 ? ' cur' : ''}">${i + 1}</span><b class="nw">${SLN[t.sl]}</b>${srcPl(t.x)}<span class="bar"><i style="width:${(Math.abs(t.gain) / mx * 100).toFixed(1)}%"></i></span><b class="num nw ${t.gain > 0 ? 'up' : t.gain < 0 ? 'dn' : ''}">${sgn(t.gain * 100, 1)}%</b></div>`; }).join('') || '<div class="mut sm">비교 1 과 모든 칸이 같습니다.</div>'}</div></section>` : ''}
      <section class="card pad"><div class="hrow"><h3 class="h3">강의 진도표</h3><span class="sp"></span>${pl('읽음 ' + S.read.length + ' / 10강', 'pri')}</div><ol class="lp">${D.lect.map(l => `<li><button type="button" class="lpb" data-lec="${l.n}"><span class="dot${lectDone(l.n) ? ' done' : ''}">${l.n}</span><span class="nm">${esc(l.t)}</span>${lectDone(l.n) ? pl('읽음', 'ok') : ''}</button></li>`).join('')}</ol></section></aside>`;
    const rsel = `<select class="isel rsel" data-race aria-label="종족 (주능력치 보정)"><option value="0">종족 보정 없음</option>${D.jobs.tr.map(t => `<option value="${t.id}"${S.race === t.id ? ' selected' : ''}>${esc(t.n)}</option>`).join('')}</select>`;
    return `<div class="card tbx"><div class="tb">${jsel}${rsel}<span class="k">비교할 세트</span><div class="cks">${chips}</div><span class="sp"></span><span class="k nw">왼쪽에 불러오기</span>${load}</div>
      <div class="main${cmp.length > 1 ? ' wide' : ''}"><div class="tcol"><div class="tw"><table class="gt"><thead>${head}</thead><tbody>${rows}</tbody><tfoot>${foot}</tfoot></table></div>
      ${edit() ? '' : '<p class="mut sm">보기 권한이라 표를 바꿀 수 없습니다.</p>'}
      <div class="hrow mt"><button type="button" class="bt" data-a="det" aria-expanded="${!!S.det}">${S.det ? '자세히 보기 닫기' : '자세히 보기 · 장비창 모양'}</button></div>
      ${S.det ? detailA(j, my, r, first, rf) : ''}</div>${side}</div></div>`;
  }
  // 「자세히 보기」 = 장비창 모양 요약 + 능력치 막대
  function detailA(j, my, r, first) {
    const L = slotsOf(j), half = j.oh ? 6 : 5, left = L.slice(0, half + (j.oh ? 0 : 1)), right = L.slice(left.length);
    const sc = ([sl]) => { const e = my.it[sl], x = e && K.I[e.i], o = first && first.it[sl], diff = first && !sameE(e, o); return `<div class="as in${diff ? ' diff' : ''}">${ico(x)}<div class="ab"><div class="r1"><span class="k">${SLN[sl]}</span>${x ? pl(String(x.l)) : ''}${srcPl(x)}<span class="sp"></span>${diff ? pl('비교 1 과 다름', 'warn') : ''}</div><b class="nm">${x ? esc(x.n) : '비어 있음'}</b><div class="mats">${(e && e.m || []).map(c => pl(matTxt(c), 'mp c-' + (K.M[c] || {}).p)).join('')}${r.wslot[sl] ? `<span class="waste">${r.wslot[sl]} 낭비</span>` : ''}</div>${diff && o ? `<div class="tob nm">→ ${esc((K.I[o.i] || {}).n || '')}</div>` : ''}</div></div>`; };
    return `<div class="card dA"><div class="col">${left.map(sc).join('')}</div>
      <div class="hero in"><div class="hrow"><b class="h3">${esc(j.n)}</b><span class="sp"></span>${pl('평균 ' + (r.il || '—'), 'pri')}</div>
      <div class="g4"><div class="in"><span class="k">GCD</span><b class="big num">${r.gcd.toFixed(2)}</b><span class="mut sm">다음 계단까지 +${r.next}</span></div><div class="in"><span class="k">기대값 (위력 100)</span><b class="big num">${fmt(r.dmg)}</b></div>
      <div class="in"><span class="k">극대화 확률 · 배율</span><b class="big num">${pct1(r.critRate)}</b><span class="mut sm">×${r.critMult.toFixed(3)}</span></div><div class="in"><span class="k">직격 확률 · 의지력</span><b class="big num">${pct1(r.dhRate)}</b><span class="mut sm">의지 ×${r.detMult.toFixed(3)}</span></div></div>
      <div class="sbw">${statBars(r.st, j, 3800)}</div><div class="hrow"><span class="k">${SN[j.ms]}</span><b class="num">${fmt(r.st[j.ms])}</b><span class="k">활력</span><b class="num">${fmt(r.st.vit)}</b></div>
      ${r.waste ? `<p class="waste">마테리아 ${r.waste}점이 상한을 넘어 버려지고 있습니다. <button type="button" class="tl" data-lec="4">4강 · 마테리아 기초</button></p>` : ''}</div>
      <div class="col">${right.map(sc).join('')}</div></div>`;
  }

  /* ---------- 📚 강의 ---------- */
  function lectView() {
    const L = D.lect, n = lecOpen, l = L.find(x => x.n === n);
    const list = `<div class="lgrid">${L.map(x => `<button type="button" class="lcard in${lectDone(x.n) ? ' done' : ''}${x.n === n ? ' on' : ''}" data-lec="${x.n}"><span class="r1"><span class="dot${lectDone(x.n) ? ' done' : ''}">${x.n}</span><span class="sp"></span>${lectDone(x.n) ? pl('읽음', 'ok') : ''}</span><b>${esc(x.t)}</b><span class="mut sm">${esc(x.sum)}</span></button>`).join('')}</div>`;
    if (!l) return `<div class="card pad"><div class="hrow"><h2 class="h2">장비 맞추기 10강</h2><span class="sp"></span>${pl(S.read.length + ' / 10강 읽음', 'pri')}</div><p class="mut lead2">장비를 하나도 모르셔도 괜찮습니다. 1강부터 차례로 읽으시면 계산표를 스스로 읽을 수 있게 됩니다.</p>${list}</div>`;
    const blk = b => `<div class="lb">${b.h ? `<h3 class="h3">${esc(b.h)}</h3>` : ''}${b.p ? `<p>${esc(b.p)}</p>` : ''}${b.list ? `<ul>${b.list.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}${b.ex ? `<div class="ex">${b.ex.map(t => `<div class="num">${esc(t)}</div>`).join('')}</div>` : ''}${b.tip ? `<div class="tip">💡 ${esc(b.tip)}</div>` : ''}</div>`;
    return `<div class="card pad lr"><div class="hrow"><button type="button" class="bt" data-lec="0">← 강의 목록</button><span class="sp"></span>${pl(n + ' / 10강', 'pri')}</div>
      <h2 class="h2 lt"><span class="dot cur">${n}</span>${esc(l.t)}</h2><p class="mut lead2">${esc(l.sum)}</p>${l.body.map(blk).join('')}
      <div class="wnav">${n > 1 ? `<button type="button" class="bt" data-lec="${n - 1}">← ${n - 1}강</button>` : ''}<span class="sp"></span>
      <button type="button" class="${lectDone(n) ? 'bt' : 'pb'}" data-a="read" data-n="${n}">${lectDone(n) ? '읽음 표시 지우기' : '다 읽었어요'}</button>
      ${n < 10 ? `<button type="button" class="pb" data-lec="${n + 1}">${n + 1}강 →</button>` : `<button type="button" class="pb" data-gt="wiz">계산기로 가기 →</button>`}</div></div>`;
  }

  /* ---------- 얻는 곳 · 교환처 ---------- */
  function npcTxt(p) { return [p.n, p.t].filter(Boolean).map(esc).join(' · ') + (p.z ? ` <span class="mut">· ${esc(p.z)}${p.x != null ? ` (${Number(p.x).toFixed(1)}, ${Number(p.y).toFixed(1)})` : ''}</span>` : ' <span class="mut">· 위치 자료 없음</span>'); }
  function xTree(id, depth, seen) {
    const e = K.I[id] || D.items.cur[id]; if (!e || !e.x || depth > 8 || seen.has(id)) return '';
    seen = new Set(seen); seen.add(id);
    return e.x.map(([si, costs, q], k) => {
      const sh = D.items.shop[si] || {};
      return `<div class="xs${k ? ' alt' : ''}">${k ? '<div class="or">또는</div>' : ''}<div class="xh"><span class="k">교환처</span><b>${esc(sh.n || '상점 이름 자료 없음')}</b>${q > 1 ? pl('한 번에 ' + q + '개', '') : ''}</div>
        ${(sh.np || []).map(p => `<div class="np">🧑 ${npcTxt(p)}</div>`).join('')}
        <ul class="xc">${costs.map(([cid, n]) => { const c = K.I[cid] || D.items.cur[cid] || {}; const sub = xTree(cid, depth + 1, seen);
          return `<li><div class="cr">${ico(c, 'ic xs2')}<span class="nm">${esc(c.n || '알 수 없는 아이템')}</span><b class="num nw">×${n}</b>${c.s ? pl('장비', 'pri') : ''}</div>${sub ? `<details class="sub"${depth < 2 ? ' open' : ''}><summary>이것은 어디서 얻나요</summary>${sub}</details>` : (c.s ? '' : `<div class="mut sm nx">이 재료를 얻는 곳은 아직 자료에 없습니다.</div>`)}</li>`; }).join('')}</ul></div>`;
    }).join('');
  }
  function dlg() {
    const w = root && root.querySelector('.jgr .dlgw'); if (!w) return;
    if (!dlgId) { w.innerHTML = ''; return; }
    const x = K.I[dlgId] || D.items.cur[dlgId]; if (!x) { dlgId = 0; w.innerHTML = ''; return; }
    const tree = xTree(dlgId, 0, new Set());
    const how = x.src ? `<p><b>${esc(SRCN[x.src] || '')}</b>${x.src === 'sv' && x.f ? ` — 교환에 「헤비급 낱장: 제${x.f}편」을 씁니다 (영식 ${x.f}층).` : ''}${x.src === 'cr' || x.src === 'ca' ? (x.tr ? ' — 거래소에서 사고팔 수 있습니다.' : '') : ''}</p>` : '';
    const stats = x.p ? `<div class="mats">${Object.keys(x.p).map(k => pl((SN[k] || k) + ' ' + x.p[k], CORE.SUBK.includes(k) ? 'c-' + k : '')).join('')}</div>` : '';
    w.innerHTML = `<div class="dlg" role="dialog" aria-modal="true" aria-label="${esc(x.n)} 얻는 곳"><div class="dp card"><div class="hrow">${ico(x)}<div class="dt"><b class="nm">${esc(x.n)}</b><span class="mut sm">${x.l ? x.l + ' · ' : ''}${esc(SLN[x.s === 'rg' ? 'r1' : x.s] || '').replace(' 1', '')}${x.ms != null ? ` · 마테리아 ${x.ov ? '5칸(금단 가능)' : x.ms ? x.ms + '칸' : '칸 없음'}` : ''}</span></div><span class="sp"></span><button type="button" class="bt" data-a="x" aria-label="닫기">닫기</button></div>
      ${stats}${x.rl ? '<p class="mut sm">유물 무기는 보조 능력치를 직접 골라 붙입니다. 계산에는 같은 무기를 쓰는 BiS 세트의 값을 따랐습니다.</p>' : ''}
      <h3 class="h3 mt">얻는 곳</h3>${how}${tree || (x.src ? '' : '<p class="mut">얻는 곳 자료가 아직 없습니다.</p>')}
      ${tree ? '<p class="mut sm mt">교환에 필요한 것 가운데 장비가 있으면 그 장비를 얻는 곳까지 이어서 보여 드립니다.</p>' : ''}</div></div>`;
    const b = w.querySelector('[data-a="x"]'); if (b) b.focus();
  }

  /* ---------- BiS 주소 불러오기 ---------- */
  const XGS = { Weapon: 'wp', OffHand: 'oh', Head: 'hd', Body: 'bd', Hand: 'hn', Legs: 'lg', Feet: 'ft', Ears: 'ea', Neck: 'nk', Wrist: 'wr', RingLeft: 'r1', RingRight: 'r2' };
  const XGK = { crit: 'crt', dhit: 'dh', determination: 'det', skillspeed: 'sks', spellspeed: 'sps', tenacity: 'ten', piety: 'pie' };
  const ETS = { weapon: 'wp', offHand: 'oh', head: 'hd', body: 'bd', hands: 'hn', legs: 'lg', feet: 'ft', ears: 'ea', neck: 'nk', wrists: 'wr', fingerL: 'r1', fingerR: 'r2' };
  function parseBis(j) {
    const out = []; let miss = 0;
    const mat = id => (K.MI[id] || {}).k;
    const one = (s, name) => { const it = {};
      for (const k in s.items || {}) { const sl = XGS[k], e = s.items[k]; if (!sl || !e) continue; if (!K.I[e.id]) { miss++; continue; }
        const o = { i: e.id, m: (e.materia || []).map(m => mat(m.id)).filter(Boolean) }; if (e.relicStats) { o.rs = {}; for (const q in e.relicStats) if (XGK[q] && e.relicStats[q]) o.rs[XGK[q]] = e.relicStats[q] | 0; } it[sl] = o; }
      if (Object.keys(it).length) out.push({ n: String(name || s.name || '불러온 세트').slice(0, 40), it, f: K.F[s.food] ? s.food : 0 }); };
    if (j && j.kind === 'etro' && j.data) { const s = j.data, it = {}, mm = s.materia || {};
      for (const k in ETS) { const id = s[k]; if (!id) continue; if (!K.I[id]) { miss++; continue; } const sfx = k === 'fingerL' ? 'L' : k === 'fingerR' ? 'R' : ''; const mo = mm[id + sfx] || mm[id] || {}; it[ETS[k]] = { i: id, m: Object.keys(mo).sort().map(q => mat(mo[q])).filter(Boolean) }; const rs = relicRs(id); if (K.I[id].rl && rs) it[ETS[k]].rs = rs; }
      if (Object.keys(it).length) out.push({ n: String(s.name || '불러온 세트').slice(0, 40), it, f: K.F[s.food] ? s.food : 0 });
      return { job: s.jobAbbrev || '', sets: out, miss }; }
    const d = j && j.data ? j.data : j;
    if (d && Array.isArray(d.sets)) d.sets.forEach(s => { if (s && !s.isSeparator && s.items) one(s); });
    else if (d && d.items) one(d, d.name);
    return { job: (d && d.job) || '', sets: out, miss };
  }
  function bisLoad() {
    const inp = root.querySelector('[data-bisu]'), msg = root.querySelector('.jgr .imsg');
    const u = (inp && inp.value || '').trim(); const say = t => { if (msg) msg.textContent = t; };
    if (!/^https:\/\/[^\s]{8,400}$/.test(u)) { say('https:// 로 시작하는 공유 주소를 넣어 주세요.'); return; }
    if (can('gear.bis') !== 'w' && AU()) { say('주소로 불러오기는 권한이 있어야 쓸 수 있습니다.'); return; }
    const BASEA = String(window.JAM_AUTH_URL || '');
    if (!BASEA) { say('지금은 불러올 수 없어요. 아래 목록의 세트를 써 주세요.'); return; }
    busy = true; draw();
    call('GET', '/api/gear/bis?u=' + encodeURIComponent(u)).then(j => {
      busy = false; const p = parseBis(j);
      if (!p.sets.length) throw new Error('세트를 찾지 못했어요');
      if (p.job && p.job !== S.job && K.J[p.job]) { S.job = p.job; }
      const L = (S.imp[S.job] = S.imp[S.job] || []); for (const s of p.sets) { L.push(s); if (L.length > 6) L.shift(); }
      S.b[S.job] = 'i' + (L.length - 1); save(); draw();
      const m2 = root.querySelector('.jgr .imsg'); if (m2) m2.textContent = `${p.sets.length}개 세트를 더했습니다.${p.miss ? ` 목록에 없는 장비 ${p.miss}칸은 비워 두었습니다.` : ''}`;
    }).catch(() => { busy = false; draw(); const m2 = root.querySelector('.jgr .imsg'); if (m2) m2.textContent = '지금은 불러올 수 없어요. 주소를 확인하시거나, 아래 목록의 세트를 써 주세요.'; });
  }

  /* ---------- 입력 ---------- */
  function setItem(sl, id) {
    const my = mySet(); if (!id) { delete my.it[sl]; return; }
    const x = K.I[id]; const old = my.it[sl] || {}; const n = matSlots(x);
    const e = { i: id, m: (old.m || []).slice(0, n) };
    if (x.rl) { const rs = relicRs(id); if (rs) e.rs = rs; }
    my.it[sl] = e;
  }
  function onClick(ev) {
    const t = ev.target.closest('button,[data-src]'); if (!t || !root.contains(t) || t.disabled) return;
    const d = t.dataset;
    if (d.gt) { S.tab = d.gt; if (d.gt === 'lect') lecOpen = 0; save(); draw(); return; }
    if (d.step) { S.step = +d.step; save(); draw(); root.querySelector('.jgr .wz') && host.scrollTo && host.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (d.job) { S.job = d.job; S.step = 2; save(); draw(); return; }
    if (d.pick) { S.b[S.job] = d.pick; S.vb[S.job] = d.pick; save(); draw(); return; }
    if (d.cmp) { const L = (S.cmp[S.job] || [bKey()]).filter(k => getSet(k)); const i = L.indexOf(d.cmp); if (i >= 0) L.splice(i, 1); else { L.push(d.cmp); if (L.length > 3) L.shift(); } S.cmp[S.job] = L; save(); draw(); return; }
    if (d.ord) { S.ord = d.ord; save(); draw(); return; }
    if (d.src != null && d.src !== '') { dlgId = +d.src; dlg(); return; }
    if (d.lec != null) { lecOpen = +d.lec; S.tab = 'lect'; save(); draw(); if (host && host.scrollTo) host.scrollTo({ top: 0 }); return; }
    if (d.a === 'x') { dlgId = 0; dlg(); return; }
    if (d.a === 'det') { S.det = S.det ? 0 : 1; save(); draw(); return; }
    if (d.a === 'read') { const n = +d.n, i = S.read.indexOf(n); if (i >= 0) S.read.splice(i, 1); else S.read.push(n); save(); draw(); return; }
    if (d.a === 'bisload') { bisLoad(); return; }
    if (!edit()) return;
    if (d.a === 'copyb') { const b = getSet(bKey()); if (b) { S.my[S.job] = clone(b); save(); draw(); toast('BiS 세트를 그대로 넣었습니다. 다른 칸만 고쳐 주세요.'); } return; }
    if (d.a === 'clear') { S.my[S.job] = { it: {}, f: 0 }; save(); draw(); return; }
  }
  function onChange(ev) {
    const t = ev.target, d = t.dataset;
    if (d.vsa != null) { S.va[S.job] = t.value; save(); draw(); return; }
    if (d.vsb != null) { S.vb[S.job] = t.value; save(); draw(); return; }
    if (d.jobsel != null) { S.job = t.value; save(); draw(); return; }
    if (d.race != null) { S.race = +t.value; save(); draw(); return; }
    if (!edit()) return;
    if (d.sl) { setItem(d.sl, +t.value); save(); draw(); return; }
    if (d.mt) { const [sl, p] = d.mt.split(':'); const e = mySet().it[sl]; if (!e) return; const m = (e.m || []).slice(); while (m.length < +p) m.push(''); m[+p] = t.value; while (m.length && !m[m.length - 1]) m.pop(); e.m = m; save(); draw(); return; }
    if (d.food) { mySet().f = +t.value; save(); draw(); return; }
    if (d.loadleft != null && t.value) { const s = getSet(t.value); if (s) { S.my[S.job] = clone(s); save(); draw(); toast(`「${s.n}」을 내 장비로 불러왔습니다.`); } return; }
  }
  function onKey(ev) {
    if (ev.key === 'Escape' && dlgId) { dlgId = 0; dlg(); }
    if (ev.key === 'Enter' && ev.target.matches && ev.target.matches('[data-bisu]')) bisLoad();
  }
  function onBg(ev) { if (ev.target.classList && ev.target.classList.contains('dlg')) { dlgId = 0; dlg(); } }

  /* ---------- 스타일 ---------- */
  // 표를 줄마다 카드로 바꾸는 규칙 (좁은 화면 @media 와, 표가 칸보다 넓을 때 붙는 .cards 가 같이 씀)
  const TCARD = p => `
${p} .tw{overflow:visible;border:0;background:none}
${p} .gt,${p} .gt tbody,${p} .gt tfoot,${p} .gt tr{display:block;width:100%}
${p} .gt thead{display:none}
${p} .gt tr{display:flex;flex-wrap:wrap;gap:6px 10px;padding:10px 12px;margin-bottom:8px;border:1px solid var(--line);border-radius:14px;background:var(--row)}
${p} .gt tbody tr.df{background:var(--dfb);box-shadow:inset 0 0 0 1.5px var(--warn)}${p} .gt tbody tr.df th{box-shadow:none}
${p} .gt th,${p} .gt td{display:flex;align-items:center;gap:5px;padding:0;border:0;background:none!important;min-width:0}
${p} .gt th.slt{width:100%}
${p} .gt .itc{width:100%;min-width:0}
${p} .gt td[data-l]::before{content:attr(data-l);font-size:11px;color:var(--sub);font-weight:650;white-space:nowrap}
${p} .gt .mc,${p} .gt .cc{width:100%;max-width:none}${p} .gt .mats{flex-wrap:wrap}
${p} .gt .cc .nm{flex:0 1 auto;max-width:none}${p} .gt .cc .mut{max-width:none}
${p} .gt tfoot tr{background:var(--th)}`;
  const CSS = `
.jgr-host{background:radial-gradient(60% 50% at 0% 0%,#efe9ff,transparent 70%),radial-gradient(50% 50% at 100% 10%,#e3f1ff,transparent 70%),#f6f5f8!important}
.jgr{--ink:#221d3d;--sub:#6b6585;--line:#e7e3f3;--card:#ffffffd0;--row:#fff;--pri:#6d4fe0;--ok:#16a36a;--okb:#e3f6ec;--okt:#137a4c;--warn:#c9572f;--warnb:#ffeadf;--sea:#2a7fd4;--sea2:#1a5fb0;--seab:#e3f0fd;--gold:#9a6b00;--goldb:#fff4d6;--prib:#ece7ff;--pill:#f1eff8;--pillt:#4b4760;--bd:#fff;--th:#faf9fd;--dfb:#fff8f3;
--c-crt:#c98a00;--c-dh:#d63c72;--c-det:#6d4fe0;--c-sks:#2a7fd4;--c-sps:#2a7fd4;--c-ten:#16a36a;--c-pie:#159a9a;color:var(--ink);font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:14px;line-height:20px;-webkit-font-smoothing:antialiased}
.jgr *{box-sizing:border-box}
.jgr .hd{display:flex;align-items:flex-end;justify-content:space-between;gap:12px 16px;flex-wrap:wrap;margin-bottom:16px}
.jgr h1{margin:0;font:700 clamp(34px,4vw,50px)/1 'Gowun Batang',serif;letter-spacing:-.04em;white-space:nowrap}
.jgr .hd p{margin:10px 0 0;color:var(--sub);font-size:14px;line-height:1.6}
.jgr .card{background:var(--card);border:1px solid var(--bd);border-radius:22px;box-shadow:0 18px 44px -30px #2a2a6a88;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.jgr .in{background:var(--row);border:1px solid var(--line);border-radius:14px}
.jgr .pad{padding:16px}
.jgr .emp{padding:40px 20px;text-align:center;color:var(--sub)}
.jgr .nw{white-space:nowrap;word-break:keep-all}
.jgr .nm{display:block;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;min-width:0}
.jgr .mut{color:var(--sub)}.jgr .sm{font-size:12px}
.jgr .num{font-variant-numeric:tabular-nums}
.jgr .up{color:var(--ok)}.jgr .dn{color:var(--warn)}
.jgr .sp{flex:1}
.jgr .mt{margin-top:16px}
.jgr .k{font-size:11.5px;color:var(--sub);font-weight:650;white-space:nowrap;word-break:keep-all}
.jgr .big{display:block;font-size:22px;line-height:28px;font-weight:850;letter-spacing:-.3px;white-space:nowrap}
.jgr .h2{display:flex;align-items:center;gap:8px;margin:0;font-size:18px;line-height:26px;font-weight:800;word-break:keep-all}
.jgr .h3{margin:0;font-size:15px;line-height:22px;font-weight:800;white-space:nowrap;word-break:keep-all}
.jgr .h4{font-size:14px;font-weight:800;white-space:nowrap}
.jgr .lead2{margin:6px 0 14px;line-height:1.65;word-break:keep-all}
.jgr .hrow{display:flex;align-items:center;flex-wrap:wrap;gap:8px;min-width:0}
.jgr .r1{display:flex;align-items:center;gap:6px;min-width:0}
/* 알약 · 버튼 (가운데 맞춤: height + inline-flex + padding-top) */
.jgr .pl,.jgr .bt,.jgr .pb,.jgr .seg button,.jgr .dot,.jgr .ico,.jgr .ck,.jgr .tl{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;line-height:1;white-space:nowrap;word-break:keep-all;flex:none}
.jgr .pl{height:22px;padding:1.5px 9px 0;border-radius:999px;font-size:11.5px;font-weight:700;background:var(--pill);color:var(--pillt);border:0;font-family:inherit}
.jgr .pl.gold{background:var(--goldb);color:var(--gold)}.jgr .pl.sea{background:var(--seab);color:var(--sea2)}.jgr .pl.ok{background:var(--okb);color:var(--okt)}.jgr .pl.warn{background:var(--warnb);color:var(--warn)}.jgr .pl.pri{background:var(--prib);color:var(--pri)}
.jgr .pl.lk{cursor:pointer}.jgr .pl.lk:hover{filter:brightness(.96);box-shadow:inset 0 0 0 1px currentColor}
.jgr .pl.mp{height:22px;font-size:11px;padding-top:1px}.jgr .sv .em{font-style:normal;font-size:12px;margin-right:4px;position:relative;top:1px}.jgr .pl.em{color:var(--sub);opacity:.75}
.jgr .bt{all:unset;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;line-height:1;white-space:nowrap;height:30px;padding:1.5px 12px 0;border-radius:999px;font-size:12.5px;font-weight:650;background:var(--row);color:var(--ink);box-shadow:inset 0 0 0 1px var(--line);cursor:pointer}
.jgr .pb{all:unset;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;line-height:1;white-space:nowrap;height:32px;padding:1px 14px 0;border-radius:999px;background:var(--ink);color:#fff;font-weight:700;font-size:13px;cursor:pointer}
.jgr .tl{all:unset;display:inline-flex;align-items:center;box-sizing:border-box;line-height:1;height:22px;padding:.5px 8px 0;border-radius:999px;font-size:12px;font-weight:700;color:var(--pri);cursor:pointer;white-space:nowrap;vertical-align:middle}
.jgr .tl:hover{background:var(--prib)}
.jgr button:disabled,.jgr select:disabled{opacity:.5;cursor:not-allowed}
.jgr button:focus-visible,.jgr select:focus-visible,.jgr input:focus-visible,.jgr summary:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jgr .seg{display:flex;width:max-content;max-width:100%;overflow-x:auto;scrollbar-width:none;gap:3px;padding:4px;border-radius:999px;background:#ffffff80;border:1px solid var(--bd);box-shadow:0 10px 30px -22px #2a2a6a;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);margin-bottom:14px}
.jgr .seg::-webkit-scrollbar{display:none}
.jgr .seg button{all:unset;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;box-sizing:border-box;padding:1px 16px 0;line-height:1;border-radius:999px;font-size:13.5px;font-weight:650;color:var(--pillt);cursor:pointer;white-space:nowrap;flex:none}
.jgr .seg button span{font-size:14px;margin-top:-1px}
.jgr .seg button.on{background:var(--ink);color:#fff;box-shadow:0 8px 18px -10px var(--ink)}
.jgr .seg.sm{margin:0;box-shadow:none;padding:3px}.jgr .seg.sm button{height:26px;font-size:12px;padding:1px 11px 0}
.jgr .dot{width:22px;height:22px;padding-top:1.5px;border-radius:50%;font-size:11.5px;font-weight:800;background:var(--pill);color:var(--pillt)}
.jgr .dot.done{background:var(--ok);color:#fff}.jgr .dot.cur{background:var(--pri);color:#fff}
.jgr .ico{width:36px;height:36px;border-radius:10px;padding-top:0;color:#fff;font-weight:800;font-size:14px;background:radial-gradient(circle at 50% 30%,#66b9ff,#0f3784)}
.jgr .ico.r-t{background:radial-gradient(circle at 50% 30%,#7fb6ff,#1d4fa8)}.jgr .ico.r-h{background:radial-gradient(circle at 50% 30%,#8fe3b0,#17704a)}.jgr .ico.r-m{background:radial-gradient(circle at 50% 30%,#ff9d8a,#a3311f)}.jgr .ico.r-r{background:radial-gradient(circle at 50% 30%,#ffd27a,#a8670b)}.jgr .ico.r-c{background:radial-gradient(circle at 50% 30%,#d3b6ff,#4b2a99)}
.jgr img.ic,.jgr .ic.no{width:36px;height:36px;border-radius:9px;flex:none;object-fit:cover;background:var(--pill)}
.jgr .ic.sm{width:28px;height:28px;border-radius:7px}.jgr .ic.xs2{width:24px;height:24px;border-radius:6px}
.jgr .c-crt{color:var(--c-crt)}.jgr .c-dh{color:var(--c-dh)}.jgr .c-det{color:var(--c-det)}.jgr .c-sks,.jgr .c-sps{color:var(--c-sks)}.jgr .c-ten{color:var(--c-ten)}.jgr .c-pie{color:var(--c-pie)}
.jgr select{font:inherit;color:inherit}
.jgr .isel{appearance:none;-webkit-appearance:none;width:100%;min-width:0;height:32px;border-radius:10px;border:1px solid var(--line);background:var(--row) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23888' fill='none' stroke-width='1.6'/%3E%3C/svg%3E") no-repeat right 9px center;padding:0 23px 0 9px;font-size:13px;font-weight:650;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;cursor:pointer}
.jgr .msel{appearance:none;-webkit-appearance:none;height:24px;border-radius:999px;border:0;padding:1px 9px 0;font-size:11.5px;font-weight:700;background:var(--pill);color:var(--pillt);cursor:pointer;flex:none;max-width:110px}
.jgr .msel.ov{box-shadow:inset 0 0 0 1px #c9b8ff}
.jgr .mats{display:flex;gap:4px;flex-wrap:wrap;align-items:center;min-width:0}
.jgr .waste{color:var(--warn);font-size:11.5px;font-weight:700;white-space:nowrap}.jgr p.waste{white-space:normal;word-break:keep-all;line-height:1.7}
.jgr .bar{display:block;height:8px;border-radius:99px;background:#eceaf3;overflow:hidden}
.jgr .bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#6d4fe0,#2a7fd4)}
.jgr .bar i.b-crt{background:var(--c-crt)}.jgr .bar i.b-dh{background:var(--c-dh)}.jgr .bar i.b-det{background:var(--c-det)}.jgr .bar i.b-sks,.jgr .bar i.b-sps{background:var(--c-sks)}.jgr .bar i.b-ten{background:var(--c-ten)}.jgr .bar i.b-pie{background:var(--c-pie)}
.jgr .sb{display:grid;grid-template-columns:34px minmax(0,1fr) 44px;gap:8px;align-items:center;font-size:12.5px}
.jgr .sb b{text-align:right}
.jgr .diff{box-shadow:inset 0 0 0 1.5px var(--warn)!important}
.jgr .toast{position:fixed;left:50%;bottom:28px;transform:translate(-50%,20px);opacity:0;pointer-events:none;padding:10px 16px;border-radius:999px;background:var(--ink);color:#fff;font-weight:650;font-size:13px;transition:.25s;z-index:5;max-width:calc(100% - 32px);text-align:center}
.jgr .toast.on{opacity:1;transform:translate(-50%,0)}
.jgr .bd.in{animation:jgrIn .4s cubic-bezier(.2,1,.3,1)}
@keyframes jgrIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
/* 단계별 */
.jgr .wz{padding:18px}
.jgr .steps{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:16px}
.jgr .stp{all:unset;display:inline-flex;align-items:center;gap:7px;height:32px;box-sizing:border-box;padding:1px 10px 0 5px;border-radius:999px;font-size:13.5px;font-weight:700;cursor:pointer;line-height:1}
.jgr .stp.on{background:var(--prib)}.jgr .stp:disabled{opacity:.45}
.jgr .steps .ln{display:block;width:22px;height:1.5px;background:var(--line)}
.jgr .stg{padding:2px 0 4px}
.jgr .rl{margin-bottom:12px}.jgr .rl>.k{display:block;margin-bottom:6px}
.jgr .jobs{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:8px}
.jgr .job{all:unset;display:flex;align-items:center;gap:9px;padding:8px 12px 8px 8px;cursor:pointer;min-width:0;box-sizing:border-box}
.jgr .job.on{box-shadow:inset 0 0 0 2px var(--sea)}.jgr .job:hover{border-color:#cfc6f0}
.jgr .job .jn{font-weight:750;font-size:14px}
.jgr .scs{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}
.jgr .sc{all:unset;display:flex;flex-direction:column;gap:8px;padding:12px 14px;cursor:pointer;min-width:0;box-sizing:border-box}
.jgr .sc.on{box-shadow:inset 0 0 0 2px var(--sea)}
.jgr .sc .r1 b{font-size:14px;font-weight:800;flex:1}.jgr .sc .sub2{margin-top:-4px;font-size:11.5px}
.jgr .sc .r2{display:flex;align-items:baseline;gap:4px 12px;flex-wrap:wrap}.jgr .sc .r2 .pr{display:inline-flex;align-items:baseline;gap:5px;white-space:nowrap}.jgr .sc .r2 b{font-weight:800}
.jgr .sc .bars{display:flex;flex-direction:column;gap:5px}
.jgr .imp{margin-top:14px;padding:14px}
.jgr .ir{display:flex;gap:8px;margin-top:10px}
.jgr .inp{flex:1;min-width:0;height:36px;border-radius:10px;border:1px solid var(--line);background:var(--row);color:var(--ink);padding:0 12px;font:inherit;font-size:13px}
.jgr .imsg{margin-top:8px;min-height:18px}
.jgr .sum{display:flex;align-items:baseline;flex-wrap:wrap;gap:6px 8px;padding:10px 14px;margin-bottom:12px;border-radius:14px;background:var(--pill)}
.jgr .sum b{font-size:16px;font-weight:850;margin-right:8px}
.jgr .slg{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}
.jgr .slc{padding:10px 12px;display:flex;flex-direction:column;gap:8px;min-width:0}
.jgr .slc .r1 b{font-size:14px;font-weight:800}
.jgr .tob{font-size:11.5px;color:var(--warn);font-weight:650}
.jgr .fr{display:flex;align-items:center;gap:10px;margin-top:12px;max-width:520px}
.jgr .wnav{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:18px}
.jgr .vs{display:grid;grid-template-columns:minmax(0,1fr) 150px minmax(0,1fr);gap:12px}
.jgr .vc{padding:14px;min-width:0}.jgr .vc .hrow{flex-wrap:nowrap;margin-bottom:12px}
.jgr .g2{display:grid;grid-template-columns:1fr 1fr;gap:12px 14px}.jgr .g2 .k{display:block}
.jgr .vm{display:grid;grid-template-columns:auto auto;align-content:center;justify-content:center;gap:8px 12px;padding:12px 10px}
.jgr .vm>.k:first-child{grid-column:1/-1;text-align:center}
.jgr .vm b{font-size:16px;font-weight:850;text-align:right;line-height:20px}.jgr .vm .k{line-height:20px}
.jgr .dcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;margin-top:8px}
.jgr .dc{padding:9px 11px;min-width:0}.jgr .dc .r1{margin-bottom:4px}
.jgr .tds{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px;margin-top:10px}
.jgr .td{padding:12px;display:flex;flex-direction:column;gap:8px;min-width:0}.jgr .td.top{box-shadow:inset 0 0 0 1.5px var(--warn)}
.jgr .td .r1 b.num{font-size:15px;font-weight:850}.jgr .td>.r1:last-child{flex-wrap:wrap;row-gap:6px}
.jgr .course{margin-top:14px;padding:16px 18px}
.jgr .lrow{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(max-content,1fr);gap:8px;overflow-x:auto;margin-top:12px;padding-bottom:4px;scrollbar-width:thin}
.jgr .lc{all:unset;display:flex;flex-direction:column;gap:10px;padding:10px 12px;cursor:pointer;min-width:0;box-sizing:border-box}
.jgr .lc.cur{box-shadow:inset 0 0 0 2px var(--pri)}
.jgr .lc .nm2{font-size:13px;font-weight:750;white-space:nowrap;word-break:keep-all}
/* 계산표 */
.jgr .tbx{padding:16px}
.jgr .tb{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;margin-bottom:12px}
.jgr .jsel{width:150px;flex:none}
.jgr .tb>select[data-loadleft]{width:220px;flex:none}
.jgr .cks{display:flex;flex-wrap:wrap;gap:4px;min-width:0}
.jgr .ck{all:unset;display:inline-flex;align-items:center;box-sizing:border-box;height:28px;padding:1.5px 11px 0;line-height:1;border-radius:999px;font-size:12.5px;font-weight:650;color:var(--pillt);cursor:pointer;white-space:nowrap;box-shadow:inset 0 0 0 1px var(--line);background:var(--row)}
.jgr .ck.on{background:var(--ink);color:#fff;box-shadow:none}
.jgr .main{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:14px;align-items:start}
.jgr .tcol{min-width:0}
.jgr .tw{overflow-x:auto;border-radius:14px;border:1px solid var(--line);background:var(--row)}
.jgr .gt{border-collapse:collapse;width:100%;font-size:12.5px}
.jgr .gt th,.jgr .gt td{padding:7px 8px;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap;vertical-align:middle}
.jgr .gt thead th{font-size:11.5px;color:var(--sub);font-weight:700;background:var(--th)}
.jgr .gt thead th.c-crt,.jgr .gt thead th.c-dh,.jgr .gt thead th.c-det,.jgr .gt thead th.c-sks,.jgr .gt thead th.c-sps,.jgr .gt thead th.c-ten,.jgr .gt thead th.c-pie{color:inherit}
.jgr .gt .n{text-align:right;font-variant-numeric:tabular-nums}
.jgr .gt tbody tr.df{background:var(--dfb)}.jgr .gt tbody tr.df th{box-shadow:inset 3px 0 0 var(--warn)}
.jgr .gt th.slt{font-weight:800;font-size:13px}
.jgr .gt .itc{min-width:286px;width:32%}.jgr .itw{display:flex;align-items:center;gap:6px;min-width:0}.jgr .itw .isel{flex:1}
.jgr .gt td.st{font-weight:700}
.jgr .gt .mats{flex-wrap:nowrap}
.jgr .gt .cc{max-width:172px;color:var(--sub)}.jgr .gt .cc .nm,.jgr .gt .cc .mut,.jgr .gt .cch .nm{display:block;max-width:156px;overflow:hidden;text-overflow:ellipsis}.jgr .gt .cc.x{color:var(--ink);font-weight:650}
.jgr .gt .cch{max-width:172px}
.jgr .gt tfoot th,.jgr .gt tfoot td{background:var(--th);border-bottom:0;font-weight:800}
.jgr .rsel{width:160px;flex:none}.jgr .gt .fsel{min-width:0}
.jgr .side{display:flex;flex-direction:column;gap:12px;min-width:0}.jgr .main.wide{grid-template-columns:minmax(0,1fr)}.jgr .main.wide .gt .itc .isel{font-size:12.5px}.jgr .main.wide .gt .mats{flex-wrap:wrap;row-gap:4px;max-width:160px}.jgr .main.wide .gt .mc{min-width:146px}.jgr .main.wide .side{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));align-items:start}
.jgr .mini{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px}
.jgr .mini th{font-size:11.5px;color:var(--sub);font-weight:700;text-align:right;padding:4px 6px}
.jgr .mini td{padding:5px 6px;white-space:nowrap}.jgr .mini .n{text-align:right;font-variant-numeric:tabular-nums}
.jgr .tier{margin:8px 0 10px}
.jgr .drow{display:grid;grid-template-columns:62px minmax(0,1fr) 54px 46px;gap:8px;align-items:center;font-size:12.5px;margin:6px 0}
.jgr .drow .num.sm{text-align:right}.jgr .drow b{text-align:right}
.jgr .dtr{display:block;height:8px;position:relative}
.jgr .dtr i{position:absolute;top:0;height:8px;border-radius:99px}.jgr .dtr i.p{left:0;background:var(--ok)}.jgr .dtr i.m{right:0;background:var(--warn)}
.jgr .drow{grid-template-columns:62px 92px minmax(0,1fr) 50px}
.jgr .tl2{display:flex;flex-direction:column;gap:2px;margin-top:8px}
.jgr .tr2{display:grid;grid-template-columns:22px auto auto minmax(20px,1fr) minmax(52px,auto);gap:8px;align-items:center;padding:6px 0;border-top:1px solid var(--line)}
.jgr .tr2:first-child{border-top:0}.jgr .tr2 b.num{text-align:right}
.jgr .lp{list-style:none;margin:8px 0 0;padding:0}
.jgr .lpb{all:unset;display:grid;grid-template-columns:22px minmax(0,1fr) auto;gap:10px;align-items:center;width:100%;box-sizing:border-box;padding:6px 4px;border-radius:10px;cursor:pointer;font-size:13px}
.jgr .lpb:hover{background:var(--pill)}
.jgr .dA{display:grid;grid-template-columns:minmax(0,1fr) 340px minmax(0,1fr);gap:12px;margin-top:12px;padding:14px}
.jgr .dA .col{display:flex;flex-direction:column;gap:8px;min-width:0}
.jgr .as{display:grid;grid-template-columns:36px minmax(0,1fr);gap:10px;align-items:start;padding:9px 10px;min-width:0}
.jgr .ab{display:flex;flex-direction:column;gap:5px;min-width:0}.jgr .ab>.r1,.jgr .ab>.mats{flex-wrap:wrap;row-gap:5px}.jgr .ab b.nm{font-size:13px}
.jgr .hero{padding:14px;display:flex;flex-direction:column;gap:12px}
.jgr .g4{display:grid;grid-template-columns:1fr 1fr;gap:8px}.jgr .g4 .in{padding:10px 12px;display:flex;flex-direction:column}
.jgr .sbw{display:flex;flex-direction:column;gap:7px}
/* 강의 */
.jgr .lgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}
.jgr .lcard{all:unset;display:flex;flex-direction:column;gap:8px;padding:14px;cursor:pointer;min-width:0;box-sizing:border-box}
.jgr .lc.in,.jgr .job.in,.jgr .sc.in,.jgr .lcard.in{background:var(--row);border:1px solid var(--line);border-radius:14px}
.jgr .lcard b{font-size:15px;word-break:keep-all}.jgr .lcard.done{opacity:.85}
.jgr .lr{max-width:860px;padding:20px 22px}
.jgr .lt{margin-top:14px;font-size:21px;line-height:30px}
.jgr .lb{margin-top:18px}.jgr .lb p{margin:6px 0 0;line-height:1.75;word-break:keep-all}
.jgr .lb ul{margin:8px 0 0;padding-left:20px;line-height:1.75;word-break:keep-all}
.jgr .ex{margin-top:8px;padding:10px 14px;border-radius:12px;background:var(--pill);font-size:13px;line-height:1.8}
.jgr .tip{margin-top:8px;padding:10px 14px;border-radius:12px;background:var(--goldb);color:#6b4d00;line-height:1.65;word-break:keep-all}
/* 얻는 곳 창 */
.jgr .dlg{position:fixed;inset:0;z-index:60;background:#14122080;display:flex;align-items:flex-start;justify-content:center;padding:60px 16px 30px;overflow:auto}
.jgr .dp{width:100%;max-width:600px;padding:18px;background:var(--row);-webkit-backdrop-filter:none;backdrop-filter:none}
.jgr .dp>.hrow{flex-wrap:nowrap;margin-bottom:10px}.jgr .dt{display:flex;flex-direction:column;min-width:0}.jgr .dt b{font-size:16px;font-weight:800}
.jgr .dp p{margin:6px 0;line-height:1.6;word-break:keep-all}
.jgr .xs{margin-top:8px;padding:10px 12px;border-radius:12px;background:var(--pill)}
.jgr .xs .xs{background:var(--row)}
.jgr .or{font-size:12px;font-weight:800;color:var(--sub);margin-bottom:6px}
.jgr .xh{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.jgr .xh b{word-break:keep-all}
.jgr .np{font-size:12.5px;margin-top:4px;word-break:keep-all}
.jgr .xc{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:6px}
.jgr .cr{display:flex;align-items:center;gap:8px;min-width:0}.jgr .cr .nm{flex:0 1 auto}
.jgr .sub{margin:6px 0 0 14px;padding-left:10px;border-left:2px solid var(--line)}
.jgr .sub summary{cursor:pointer;font-size:12px;font-weight:700;color:var(--pri);list-style-position:inside}
.jgr .nx{margin:2px 0 0 32px}
@media (max-width:1180px){.jgr .main{grid-template-columns:minmax(0,1fr)}.jgr .dA{grid-template-columns:minmax(0,1fr)}.jgr .dA .hero{order:-1}}
/* 표가 칸보다 넓을 때(비교 세트가 많을 때) 스크립트가 붙이는 단계: tight = 칸 좁히기, cards = 줄마다 카드 */
.jgr .main.tight .gt .cch,.jgr .main.tight .gt .cc{max-width:160px}.jgr .main.tight .gt .cc .nm,.jgr .main.tight .gt .cc .mut,.jgr .main.tight .gt .cch .nm{max-width:146px}.jgr .main.tight .gt th,.jgr .main.tight .gt td{padding:7px 6px}
${TCARD('.jgr .main.cards')}
@media (max-width:860px){
.jgr .vs{grid-template-columns:1fr}.jgr .vm{grid-template-columns:repeat(4,auto);justify-content:start}.jgr .vm b{font-size:14px;text-align:left}
${TCARD('.jgr')}
.jgr .jsel,.jgr .rsel,.jgr .tb>select[data-loadleft]{width:100%}
}
@media (max-width:560px){.jgr .wz,.jgr .tbx{padding:12px}.jgr .pad{padding:14px}.jgr .jobs{grid-template-columns:repeat(2,minmax(0,1fr))}.jgr .job{padding:7px 8px 7px 7px;gap:7px}.jgr .job .k{display:none}
.jgr .steps .ln{display:none}.jgr .steps{gap:4px}.jgr .stp{font-size:12.5px}.jgr .ir{flex-direction:column}.jgr .ir .pb{align-self:flex-start}
.jgr .scs,.jgr .slg,.jgr .tds,.jgr .lgrid{grid-template-columns:1fr}.jgr .dcs{grid-template-columns:minmax(0,1fr)}.jgr .sc .r1{flex-wrap:wrap;row-gap:6px}.jgr .sc .r1 b{flex:1 0 100%;font-size:13.5px}.jgr .g2{gap:10px}.jgr .big{font-size:19px}
.jgr .lr{padding:16px}.jgr .drow{grid-template-columns:56px 84px minmax(0,1fr) 46px;gap:6px}}
@media (prefers-color-scheme:dark){
:root:not([data-theme="light"]) .jgr-host{background:radial-gradient(60% 50% at 0% 0%,#231d3a,transparent 70%),radial-gradient(50% 50% at 100% 10%,#16233a,transparent 70%),#15141b!important}
:root:not([data-theme="light"]) .jgr{--ink:#eceaf3;--sub:#a09cb0;--line:#34313f;--card:#1f1d28d8;--row:#1d1b26;--okb:#173a28;--okt:#6fd3a0;--warn:#f08a5d;--warnb:#3d2419;--seab:#16283d;--sea2:#8cc2f5;--goldb:#3a3016;--gold:#ffd56b;--prib:#2b2450;--pill:#2a2734;--pillt:#c9c5d8;--bd:#34313f;--th:#23212d;--dfb:#2a1f1c;--c-crt:#f0b93a;--c-dh:#f07aa3;--c-det:#a993ff;--c-sks:#6fb3f2;--c-sps:#6fb3f2;--c-ten:#55cf95;--c-pie:#4fd0d0}
:root:not([data-theme="light"]) .jgr .pl.pri{color:#b9a9ff}
:root:not([data-theme="light"]) .jgr .seg{background:#1f1d2880}
:root:not([data-theme="light"]) .jgr .seg button.on,:root:not([data-theme="light"]) .jgr .pb,:root:not([data-theme="light"]) .jgr .ck.on{background:#eceaf3;color:#15141b}
:root:not([data-theme="light"]) .jgr .toast{background:#eceaf3;color:#15141b}
:root:not([data-theme="light"]) .jgr .pb{padding-top:0}
:root:not([data-theme="light"]) .jgr .seg.sm button.on{padding-top:0}
:root:not([data-theme="light"]) .jgr .bar{background:#2a2734}
:root:not([data-theme="light"]) .jgr .tip{color:#f0d79a}
:root:not([data-theme="light"]) .jgr .tl{color:#b9a9ff}
:root:not([data-theme="light"]) .jgr .isel{background-color:#1d1b26}
:root:not([data-theme="light"]) .jgr .dlg{background:#000a}}
`;
  let cssEl = null;
  // 계산표가 칸보다 넓으면(가로로 밀리면) 먼저 칸을 좁히고, 그래도 넓으면 줄마다 카드로 보여 줌
  function fit() {
    const m = root && root.querySelector('.jgr .main'); if (!m) return;
    m.classList.remove('tight', 'cards');
    const tw = m.querySelector('.tw'); if (!tw || getComputedStyle(tw).overflowX === 'visible') return;
    if (tw.scrollWidth <= tw.clientWidth + 1) return;
    m.classList.add('tight'); if (tw.scrollWidth <= tw.clientWidth + 1) return;
    m.classList.remove('tight'); m.classList.add('cards');
  }
  let fitT = 0; const onResize = () => { clearTimeout(fitT); fitT = setTimeout(fit, 80); };
  function mount(el) {
    host = el; S = load();
    if (!cssEl) { cssEl = document.createElement('style'); cssEl.id = 'jgr-css'; cssEl.textContent = CSS; document.head.appendChild(cssEl); }
    if (el.classList) el.classList.add('jgr-host');
    el.innerHTML = '<div class="jb-in jgr-root"></div>'; root = el.firstChild;
    window.addEventListener('resize', onResize);
    root.addEventListener('click', onClick); root.addEventListener('change', onChange); root.addEventListener('keydown', onKey); root.addEventListener('mousedown', onBg);
    draw();
    data().then(() => { draw(); pull(); }).catch(e => { root.innerHTML = `<div class="jgr"><div class="card emp">${esc(e.message)} — 새로고침 해 주세요.</div></div>`; });
  }
  function unmount() { window.removeEventListener('resize', onResize); clearTimeout(fitT); if (saveT) { clearTimeout(saveT); push(); } clearTimeout(toastT); dlgId = 0; host = null; root = null; }
  window.JamGear = { mount, unmount, open: mount, hide: unmount, calc: () => K };
})();
