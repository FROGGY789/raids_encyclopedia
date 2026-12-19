/* 🚢 잠수함 — 입구 「잠수함」 아이콘 페이지 (잠수함 루트 도우미)
 *   window.JamSub.mount(el, o) / unmount() — hub.js 가 처음 누를 때 이 파일을 받아 부름 (book.js 와 같은 구조)
 *   데이터: data/sub.json (tools/sub-build.js 로 만듦 — 게임 데이터 시트 + 「확인 필요」 표시)
 *   입력: 랭크 · 지금 경험치 · 부품 4칸 · 접속 주기 · 출항 시각 · 해금한 해역 → 목적(레벨업 · 돈벌이 · 특정 아이템)별 루트 카드 3장
 *   계산(브라우저): 항해 초 = 고정 12시간 + Σ구간 floor(거리×3990÷(속도×100)×60) + Σ지점 floor(탐사분×7000÷(속도×100)×60)
 *                   필요 항속 = Σ구간 floor(거리×0.035) + 도착 지점 탐사 거리 · 지점 순서 = 필요 항속이 가장 작은 순서
 *   저장: 지금은 이 브라우저(localStorage)만 — 저장은 save() 하나로 모아 둠 (계정 저장 API 를 나중에 여기 붙임)
 *   알람: 공용 알람 엔진(gath-alarm.js)의 한 번짜리 현실 시각 창 r:{s,d} (먼바다 출항 알람과 같은 방식) · 종류 k:'sub'
 *   권한: sub.route(루트 추천) · sub.alarm(귀환 알람)
 */
(() => {
  'use strict';
  if (window.JamSub) return;
  const SRC = (document.currentScript && document.currentScript.src) || '';
  const VER = (SRC.match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const BASE = SRC ? SRC.replace(/[?#].*$/, '').replace(/[^/]*$/, '') : './';
  const KEY = 'jamkeon.sub.v1';
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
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
  const two = n => String(n).padStart(2, '0');
  const fmt = n => Math.round(n).toLocaleString('ko-KR');
  const AU = () => !!(window.JamAuth && window.JamAuth.on && window.JamAuth.on());
  const can = k => !AU() || !window.JamAuth.ready || window.JamAuth.can(k) !== 'h';
  const CYC = [12, 24, 36, 48];
  const GOALS = [['lv', '⬆', '레벨업'], ['mo', '💰', '돈벌이'], ['it', '🎯', '특정 아이템']];
  const SLOT = ['함체', '함미', '함수', '함교'];
  const STAT = ['감시', '회수', '속도', '항속', '유리'];
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const K = 14; // 해역마다 경험치가 큰 지점 몇 곳까지 조합할지
  const MAXH = 56; // 찾는 항해 시간 상한 (48시간 + 넘는 후보 조금)
  let D = null, dP = null, PART = {}, PT = {}, host = null, root = null, toastT = 0, tick = 0, inT = 0;
  let S = null, cache = { k: '', R: null }, icache = { k: '', R: null }, combos = null;

  /* ---------- 저장 (한 곳) ---------- */
  const DEF = () => ({ v: 1, rk: 1, xp: 0, pt: null, cy: 24, goal: 'lv', dep: 0, off: [], tgt: { i: 0 }, sel: { lv: 0, mo: 0, it: 0 }, al: null });
  function load() {
    let j = null; try { j = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    return Object.assign(DEF(), j && j.v === 1 && typeof j === 'object' ? j : {});
  }
  // 저장은 이 함수 하나만 씀 — 로그인 + 권한 sub.sync(쓰기)면 계정(/api/sub · 본인 것만)에도 보냄
  const sync = () => AU() && window.JamAuth.ready && !!window.JamAuth.user && window.JamAuth.can('sub.sync') === 'w' && !!window.JamAuth.subSave;
  let pushT = 0, pulled = false, saveErr = '';
  const toSrv = () => { const o = {}; ['v', 'rk', 'xp', 'pt', 'cy', 'goal', 'dep', 'off', 'tgt', 'sel', 'al', 'open'].forEach(k => { if (S[k] !== undefined) o[k] = S[k]; }); return o; };
  function push() { if (!sync()) return; window.JamAuth.subSave({ d: toSrv() }).then(() => { saveErr = ''; badge(); }).catch(() => { saveErr = '저장 실패 — 이 브라우저에는 남아 있어요'; badge(); }); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} if (sync() && pulled) { clearTimeout(pushT); pushT = setTimeout(push, 1200); } }
  function pull() {
    if (!sync()) { pulled = true; badge(); return; }
    window.JamAuth.subGet().then(o => {
      pulled = true;
      if (o && o.d && typeof o.d === 'object') { S = Object.assign(DEF(), S, o.d); if (D) clean(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} if (root && D) render(true); }
      else push(); // 계정에 아직 없으면 지금 이 브라우저 것을 올림
      badge();
    }).catch(() => { pulled = true; badge(); });
  }
  const saveWhere = () => saveErr || (sync() ? '☁️ 계정에 저장' : (AU() && window.JamAuth.user ? '💾 이 브라우저에만 저장 (권한 없음)' : '💾 이 브라우저에만 저장'));
  function badge() { const b = root && root.querySelector('.pl.save'); if (b) b.textContent = saveWhere(); }
  function clean() {
    const mx = D.ranks.length, d = DEF();
    S.rk = Math.min(mx, Math.max(1, Math.round(+S.rk) || 1));
    S.xp = Math.max(0, Math.round(+S.xp) || 0);
    if (!CYC.includes(+S.cy)) S.cy = 24; S.cy = +S.cy;
    if (!GOALS.some(g => g[0] === S.goal)) S.goal = 'lv';
    if (!(+S.dep > 0)) S.dep = 0;
    if (!Array.isArray(S.off)) S.off = []; S.off = S.off.filter(m => D.maps.some(x => x.id === m));
    if (!S.sel || typeof S.sel !== 'object') S.sel = d.sel;
    if (!S.tgt || !((S.tgt.i >= 0 && S.tgt.i < D.items.length) || PT[S.tgt.p])) S.tgt = d.tgt;
    if (!Array.isArray(S.pt) || S.pt.length !== 4 || S.pt.some((id, i) => !PART[id] || PART[id].sl !== i)) S.pt = preset(S.rk);
  }

  /* ---------- 데이터 ---------- */
  function data() {
    return dP || (dP = fetch(BASE + 'data/sub.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(j => {
      D = j; PART = {}; PT = {}; j.parts.forEach(p => PART[p.id] = p); j.pts.forEach(p => PT[p.id] = p); return j;
    }).catch(e => { dP = null; throw e; }));
  }
  const RK = r => D.ranks[r - 1];
  const partBy = (code, sl) => D.parts.find(p => p.c === code && p.sl === sl);
  function preset(r) { // 많이 쓰는 조합 (확인 필요) — 랭크 · 용량에 맞게
    let b = D.lvBuild[0][1]; D.lvBuild.forEach(x => { if (r >= x[0]) b = x[1]; });
    const ids = b.map((c, i) => (partBy(c, i) || partBy('S', i)).id);
    return ids.reduce((s, id) => s + PART[id].cost, 0) <= RK(r)[0] ? ids : [0, 1, 2, 3].map(i => partBy('S', i).id);
  }
  function stats(r, ids) { const b = RK(r), s = [b[2], b[3], b[4], b[5], b[6]]; ids.forEach(id => PART[id].s.forEach((v, i) => s[i] += v)); return s; }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const startOf = m => { const s = D.maps.find(x => x.id === m).s; return { x: s[0], y: s[1], z: s[2] }; };
  function evalOrder(ord, sp) {
    const F = D.f; sp = Math.max(1, sp); let prev = startOf(ord[0].m), sec = F.fix, rng = 0, xp = 0, rk = 0;
    for (const p of ord) { const d = dist(prev, p); sec += Math.floor(d * F.tr / (sp * 100) * 60) + Math.floor(p.sm * F.sv / (sp * 100) * 60); rng += Math.floor(d * F.rg) + p.sd; xp += p.xp; rk = Math.max(rk, p.rk); prev = p; }
    return { sec, rng, xp, rk };
  }
  // 지점 몇 곳 → 필요 항속이 가장 작은 순서
  function bestOrder(set, sp) {
    let best = null;
    const go = (cur, rest) => { if (!rest.length) { const r = evalOrder(cur, sp); if (!best || r.rng < best.rng || (r.rng === best.rng && r.sec < best.sec)) best = Object.assign(r, { ord: cur.slice() }); return; }
      rest.forEach((p, i) => { cur.push(p); go(cur, rest.slice(0, i).concat(rest.slice(i + 1))); cur.pop(); }); };
    go([], set); return best;
  }
  // 한 해역에서 조합 찾기 (must: 꼭 넣을 지점 id 들)
  function searchMap(mid, sp, rg, rkLim, must) {
    const F = D.f; sp = Math.max(1, sp);
    let cand = D.pts.filter(p => p.m === mid && p.rk <= rkLim).sort((a, b) => b.xp - a.xp);
    const mustP = must ? cand.filter(p => must.has(p.id)) : [];
    if (must && !mustP.length) return [];
    cand = cand.slice(0, K); mustP.forEach(p => { if (!cand.includes(p)) cand.push(p); });
    const n = cand.length, st = startOf(mid), all = [st].concat(cand);
    const LR = all.map(a => all.map((b, j) => j ? Math.floor(dist(a, b) * F.rg) + b.sd : 0));
    const LT = all.map(a => all.map(b => Math.floor(dist(a, b) * F.tr / (sp * 100) * 60)));
    const SV = all.map((p, j) => j ? Math.floor(p.sm * F.sv / (sp * 100) * 60) : 0);
    const out = [], idx = [], lim = MAXH * 3600, rgLim = rg + 40;
    const order = () => { // 순열 중 필요 항속 최소 (같으면 시간 짧은 것)
      let bR = 1e9, bS = 1e12, bO = null; const k = idx.length, used = new Array(k).fill(false), cur = [];
      const rec = (prev, r, s) => {
        if (r > bR) return;
        if (cur.length === k) { if (r < bR || s < bS) { bR = r; bS = s; bO = cur.slice(); } return; }
        for (let i = 0; i < k; i++) if (!used[i]) { const j = idx[i]; used[i] = true; cur.push(j); rec(j, r + LR[prev][j], s + LT[prev][j] + SV[j]); cur.pop(); used[i] = false; }
      };
      rec(0, 0, F.fix); return [bO, bR, bS];
    };
    const dfs = (from, sv, sd) => {
      for (let i = from; i <= n; i++) {
        const s2 = sv + SV[i], d2 = sd + all[i].sd;
        if (F.fix + s2 > lim || d2 > rgLim) continue;
        idx.push(i);
        const ok = !must || idx.some(j => must.has(all[j].id));
        if (ok) { const [o, r, s] = order(); if (s <= lim && r <= rgLim) { const ps = o.map(j => all[j]); out.push({ m: mid, ids: ps.map(p => p.id), sec: s, rng: r, xp: ps.reduce((a, p) => a + p.xp, 0), rk: Math.max(...ps.map(p => p.rk)) }); } }
        if (idx.length < 5) dfs(i + 1, s2, d2);
        idx.pop();
      }
    };
    dfs(1, 0, 0);
    return out;
  }
  const onMaps = () => D.maps.filter(m => !S.off.includes(m.id));
  function searchAll(st, must) {
    const rkLim = Math.min(D.ranks.length, S.rk + 10), maps = onMaps().map(m => m.id);
    const k = [S.rk, st[2], st[3], maps.join(','), must ? [...must].join(',') : ''].join('|'), C = must ? icache : cache;
    if (C.k === k) return C.R;
    let R = []; maps.forEach(m => { R = R.concat(searchMap(m, st[2], st[3], rkLim, must)); });
    C.k = k; C.R = R; return R;
  }
  const keyOf = r => r.m + ':' + r.ids.join('-');
  const okR = (r, st) => r.rk <= S.rk && r.rng <= st[3];
  const W = () => S.cy < 24 ? 24 : S.cy;
  const W3 = () => S.cy >= 48 ? 24 : 48;
  const effH = sec => Math.ceil(sec / 3600 / S.cy - 1e-9) * S.cy; // 다음 접속 때 받는다고 치고 걸리는 시간
  function missOf(R, st, top) { // 더 좋은데 못 가는 후보: 이유별로 하나씩
    const w = W() * 3600, out = [], seen = new Set();
    const add = (r, why) => { if (r && !seen.has(keyOf(r))) { seen.add(keyOf(r)); out.push({ r, why }); } };
    const better = R.filter(r => r.xp > (top ? top.xp : 0));
    const best = f => better.filter(f).sort((a, b) => b.xp - a.xp)[0];
    const a = best(r => r.rk <= S.rk && r.rng > st[3] && r.sec <= w); if (a) add(a, `항속 ${a.rng} 필요 · <b>${a.rng - st[3]} 부족</b>`);
    const b = best(r => r.rk > S.rk && r.rng <= st[3] && r.sec <= w); if (b) add(b, `랭크 <b>${b.rk}</b>부터 갈 수 있어요`);
    const c = best(r => okR(r, st) && r.sec > w); if (c) add(c, `${dur(c.sec)} 걸려요 · <b>${W()}시간 넘음</b>`);
    return out;
  }

  /* ---------- 돈벌이 ---------- */
  function moneyRow(rt, st) {
    const set = rt.c.split('').map(c => D.pts.find(p => p.m === rt.m && p.c === c));
    const b = bestOrder(set, st[2]), need = needSpeed(b.ord, rt.h * 3600);
    const why = [];
    if (b.rk > S.rk) why.push(['rk', `랭크 ${b.rk - S.rk} 부족`]);
    if (b.rng > st[3]) why.push(['rg', `항속 ${b.rng - st[3]} 부족`]);
    if (b.sec > rt.h * 3600) why.push(['sp', need ? `속도 ${need - st[2]} 부족` : '속도 부족']);
    const r = { m: rt.m, ids: b.ord.map(p => p.id), sec: b.sec, rng: b.rng, xp: b.xp, rk: b.rk };
    return { rt, r, need, why, fix: why.length ? fixFor(b.rk, b.rng, need) : null };
  }
  function needSpeed(ord, lim) { let lo = 1, hi = 600; if (evalOrder(ord, hi).sec > lim) return 0; while (lo < hi) { const m = (lo + hi) >> 1; if (evalOrder(ord, m).sec <= lim) hi = m; else lo = m + 1; } return lo; }
  function allCombos() {
    if (combos) return combos; combos = [];
    const by = [0, 1, 2, 3].map(i => D.parts.filter(p => p.sl === i));
    for (const a of by[0]) for (const b of by[1]) for (const c of by[2]) for (const d of by[3]) {
      const ps = [a, b, c, d], s = [0, 0, 0, 0, 0]; ps.forEach(p => p.s.forEach((v, i) => s[i] += v));
      combos.push({ ids: ps.map(p => p.id), s, rk: Math.max(a.rk, b.rk, c.rk, d.rk), cost: a.cost + b.cost + c.cost + d.cost });
    }
    return combos;
  }
  // 지금 부품에서 가장 적게 바꾸는 조합 (지금 랭크에서 안 되면 되는 랭크까지 올려 봄)
  function fixFor(needRk, needRg, needSp) {
    if (!needSp) return null;
    for (let r = Math.max(S.rk, needRk); r <= D.ranks.length; r++) {
      const b = RK(r); let best = null, bk = null;
      for (const c of allCombos()) {
        if (c.rk > r || c.cost > b[0] || c.s[2] + b[4] < needSp || c.s[3] + b[5] < needRg) continue;
        const ch = c.ids.reduce((n, id, i) => n + (id !== S.pt[i]), 0), k = [ch, -(c.s[0] + c.s[1]), c.cost];
        if (!bk || k[0] < bk[0] || (k[0] === bk[0] && (k[1] < bk[1] || (k[1] === bk[1] && k[2] < bk[2])))) { best = c; bk = k; }
      }
      if (best) return { r, ids: best.ids, ch: bk[0] };
    }
    return null;
  }

  /* ---------- 글자 ---------- */
  function dur(sec) { const m = Math.round(sec / 60), h = Math.floor(m / 60); return h ? `${h}시간${m % 60 ? ' ' + (m % 60) + '분' : ''}` : `${m}분`; }
  const when = ms => { const d = new Date(ms); return `${d.getMonth() + 1}/${d.getDate()} (${WD[d.getDay()]}) ${two(d.getHours())}:${two(d.getMinutes())}`; };
  const depMs = () => S.dep > 0 ? S.dep : Math.floor(Date.now() / 60000) * 60000;
  const codeCls = c => 'c' + c[0].toLowerCase();
  const chip = c => `<span class="code ${codeCls(c)}">${esc(c)}</span>`;
  const chk = (t) => `<span class="pl chk" title="${esc(t || '확인 필요')}">확인 필요</span>`;
  const mapKo = id => D.maps.find(m => m.id === id).ko;

  /* ---------- 미니 해도 ---------- */
  const STAR = ['', '#8fb3d9', '#6fa0d8', '#4f86d0', '#3b66c4', '#7a4fd6'];
  function chart(r, hi) {
    const st = startOf(r.m), path = [st].concat(r.ids.map(id => PT[id]));
    const xs = path.map(p => p.x), ys = path.map(p => p.y);
    let x0 = Math.min(...xs) - 120, x1 = Math.max(...xs) + 120, y0 = Math.min(...ys) - 120, y1 = Math.max(...ys) + 120, w = x1 - x0, h = y1 - y0;
    if (w / h < 1.6) { const nw = h * 1.6; x0 -= (nw - w) / 2; w = nw; } else { const nh = w / 1.6; y0 -= (nh - h) / 2; h = nh; }
    const R = Math.max(12, w / 34), fs = R * 1.45;
    let s = `<svg viewBox="${x0} ${y0} ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g opacity=".35" stroke="#fff" fill="none" stroke-width="${R * .15}">${[0.2, 0.45, 0.7, 0.92].map(f => { const y = y0 + h * f; return `<path d="M${x0} ${y} C${x0 + w * .3} ${y - h * .06} ${x0 + w * .6} ${y + h * .06} ${x1} ${y - h * .03}"/>`; }).join('')}</g>`;
    D.pts.filter(p => p.m === r.m).forEach(p => { s += `<circle cx="${p.x}" cy="${p.y}" r="${R * .5}" fill="#fff" stroke="${STAR[p.st] || STAR[1]}" stroke-width="${R * .28}" opacity=".8"/>`; });
    s += `<polyline points="${path.map(p => p.x + ',' + p.y).join(' ')}" fill="none" stroke="#1a5fb0" stroke-width="${R * .42}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const last = path[path.length - 1];
    s += `<line x1="${last.x}" y1="${last.y}" x2="${st.x}" y2="${st.y}" stroke="#1a5fb0" stroke-width="${R * .26}" stroke-dasharray="${R * .6} ${R * .7}" opacity=".5"/>`;
    r.ids.forEach(id => { if (hi && hi.has(id)) { const p = PT[id]; s += `<circle cx="${p.x}" cy="${p.y}" r="${R * 1.9}" fill="none" stroke="#e9b100" stroke-width="${R * .4}"/>`; } });
    r.ids.forEach(id => { const p = PT[id]; s += `<circle cx="${p.x}" cy="${p.y}" r="${R * 1.15}" fill="#1a5fb0" stroke="#fff" stroke-width="${R * .28}"/><text x="${p.x}" y="${p.y + fs * .36}" font-size="${fs}" text-anchor="middle" fill="#fff">${esc(p.c)}</text>`; });
    s += `<rect x="${st.x - R}" y="${st.y - R}" width="${R * 2}" height="${R * 2}" rx="${R * .45}" fill="#221d3d" stroke="#fff" stroke-width="${R * .24}"/>`;
    return s + '</svg>';
  }

  /* ---------- 화면 ---------- */
  function css() {
    if (document.getElementById('jsb-css')) return;
    const st = document.createElement('style'); st.id = 'jsb-css';
    st.textContent = `
.jsb-host{background:radial-gradient(60% 50% at 0% 0%,#efe9ff,transparent 70%),radial-gradient(50% 50% at 100% 10%,#e3f1ff,transparent 70%),#f6f5f8!important}
.jsb{--ink:#221d3d;--sub:#6b6585;--line:#e7e3f3;--pri:#6d4fe0;--sea:#2a7fd4;--sea2:#1a5fb0;--ok:#16a36a;--okb:#e3f6ec;--okt:#137a4c;--warn:#c9572f;--warnb:#ffeadf;--card:#ffffffd0;--fld:#fff;--soft:#f3f1fa;--gold:#fff3d1;--goldt:#8f6500;color:var(--ink);max-width:1480px;margin:0 auto;padding:78px clamp(16px,3vw,40px) 70px;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:14px;line-height:20px;box-sizing:border-box}
.jsb *{box-sizing:border-box}
.jsb .nw{white-space:nowrap;word-break:keep-all}
.jsb .num{font-variant-numeric:tabular-nums}
.jsb .hd{display:flex;align-items:flex-end;justify-content:space-between;gap:12px 16px;flex-wrap:wrap;margin-bottom:18px}
.jsb h1{margin:0;font:700 50px/1 'Gowun Batang',serif;letter-spacing:-.04em;white-space:nowrap}
.jsb .hd p{margin:10px 0 0;color:var(--sub)}
.jsb .pl,.jsb .code,.jsb .bt,.jsb .seg button,.jsb .st{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;line-height:1;white-space:nowrap;word-break:keep-all;flex:none}
.jsb .pl{height:22px;padding:1.5px 9px 0;border-radius:999px;font-size:11.5px;font-weight:700;background:#eef0f6;color:#555a75}
.jsb .pl.sea{background:#e2efff;color:#1f66b8}.jsb .pl.ok{background:var(--okb);color:var(--okt)}.jsb .pl.warn{background:var(--warnb);color:var(--warn)}.jsb .pl.pri{background:#ece6ff;color:#5536c9}.jsb .pl.gold,.jsb .pl.chk{background:var(--gold);color:var(--goldt)}
.jsb .pl.chk{height:20px;padding:1.5px 7px 0;font-size:11px}
.jsb .pl.save{height:28px;padding:0 12px;font-size:12px;background:#ffffffb0;border:1px solid #fff;color:var(--sub)}
.jsb .code{height:22px;min-width:28px;padding:1.5px 6px 0;border-radius:7px;font-size:11.5px;font-weight:800;background:#221d3d;color:#fff;letter-spacing:.02em}
.jsb .code.cs{background:#5b6b8a}.jsb .code.cu{background:#c9572f}.jsb .code.cw{background:#2a7fd4}.jsb .code.cc{background:#6d4fe0}.jsb .code.cy{background:#16a36a}
.jsb .bt{all:unset;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;gap:5px;height:32px;padding:1.5px 14px 0;line-height:1;border-radius:999px;background:var(--ink);color:#fff;font-size:12.5px;font-weight:750;cursor:pointer;white-space:nowrap;word-break:keep-all}
.jsb .bt.gh{background:var(--fld);color:var(--ink);box-shadow:inset 0 0 0 1px var(--line)}
.jsb .bt.on{background:var(--okb);color:var(--okt);box-shadow:inset 0 0 0 1px #bfe8d3}
.jsb .bt.sm{height:28px;padding:1.5px 11px 0;font-size:12px}
.jsb .bt:focus-visible,.jsb .seg button:focus-visible,.jsb .st:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jsb .seg{display:inline-flex;flex-wrap:wrap;gap:3px;padding:4px;border-radius:20px;background:#ffffff90;border:1px solid #fff;box-shadow:0 10px 30px -22px #2a2a6a;max-width:100%}
.jsb .seg button{all:unset;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-sizing:border-box;height:34px;padding:.5px 15px 0;line-height:1;border-radius:999px;font-size:13.5px;font-weight:650;color:#4b4760;white-space:nowrap;word-break:keep-all;cursor:pointer}
.jsb .seg button.on{background:var(--ink);color:#fff;box-shadow:0 8px 18px -10px var(--ink)}
.jsb .seg button span{font-size:13px}
.jsb .seg.sm button{height:28px;padding:.5px 11px 0;font-size:12px}
.jsb .seg{position:relative}
.jsb .seg>button{position:relative;z-index:1}
.jsb .seg>button.on{background:transparent!important;border-color:transparent!important;box-shadow:none!important}
.jsb .sld{position:absolute;left:0;top:0;z-index:0;pointer-events:none;transition:transform .25s ease,width .25s ease,height .25s ease,opacity .2s}
.jsb .sld-go{animation:jsbSlC .25s ease}@keyframes jsbSlC{from{color:#4b4760}}
@media(prefers-reduced-motion:reduce){.jsb .sld{transition:none}.jsb .sld-go{animation:none}}
.jsb .seg>.sld{background:var(--ink);box-shadow:0 8px 18px -10px var(--ink)}
@media(prefers-color-scheme:dark){.jsb .seg>.sld{background:#eceaf3}}
.jsb .card{background:var(--card);border:1px solid #fff;border-radius:22px;box-shadow:0 18px 44px -30px #2a2a6a88;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.jsb .grid{display:grid;grid-template-columns:340px minmax(0,1fr);gap:16px;align-items:start}
.jsb .in{padding:18px 18px 20px}
.jsb h3{margin:0 0 12px;font-size:15.5px;line-height:22px;font-weight:750;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.jsb h3 small{font-size:12px;color:var(--sub);font-weight:600}
.jsb .lbl{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--sub);font-weight:650;margin:0 0 6px;white-space:nowrap}
.jsb .muted{color:var(--sub)}
.jsb .sm{font-size:12px;line-height:17px}
.jsb .rk{display:flex;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap}
.jsb .st{all:unset;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:34px;height:34px;border-radius:12px;background:var(--fld);box-shadow:inset 0 0 0 1px var(--line);font-size:18px;font-weight:700;cursor:pointer;line-height:1;padding:0 0 3px}
.jsb .rkn{display:flex;align-items:baseline;gap:2px}
.jsb .rkn small{font-size:13px;color:var(--sub);font-weight:700}
.jsb input.n{all:unset;width:82px;font-size:32px;line-height:38px;font-weight:800;letter-spacing:-.03em;font-variant-numeric:tabular-nums;text-align:center;border-radius:10px}
.jsb input.n:focus-visible,.jsb input.xp:focus-visible,.jsb select:focus-visible,.jsb input.dt:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jsb .xpw{display:flex;align-items:center;gap:8px;margin-bottom:14px}
.jsb input.xp,.jsb input.dt{all:unset;flex:1;min-width:0;height:34px;padding:0 12px;border-radius:12px;background:var(--fld);box-shadow:inset 0 0 0 1px var(--line);font-size:13.5px;font-variant-numeric:tabular-nums;box-sizing:border-box}
.jsb input[type=number]{-moz-appearance:textfield;appearance:textfield}
.jsb input[type=number]::-webkit-inner-spin-button,.jsb input[type=number]::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
.jsb .parts{display:grid;gap:6px;margin-bottom:8px}
.jsb .prt{position:relative;display:flex;align-items:center;gap:10px;height:40px;padding:0 10px;border-radius:14px;background:var(--fld);box-shadow:inset 0 0 0 1px var(--line)}
.jsb .prt .sl{width:30px;font-size:12px;color:var(--sub);font-weight:700;white-space:nowrap;flex:none}
.jsb .prt .pn{flex:1;min-width:0;font-weight:650;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis}
.jsb .prt .pn small{font-size:11.5px;color:var(--sub);font-weight:600;margin-left:4px}
.jsb-dd{position:fixed;z-index:9999;overflow:auto;padding:6px;border-radius:16px;background:#ffffffee;-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);box-shadow:0 14px 40px #2a1f5a2e,inset 0 0 0 1px #e7e3f3;font-family:inherit;animation:jsbdd .16s ease-out}
.jsb-dd button{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:8px;width:100%;height:38px;padding:1.5px 12px 0;line-height:1;border-radius:10px;font-size:14px;font-weight:650;color:#221d3d;cursor:pointer;white-space:nowrap}
.jsb-dd button .n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}.jsb-dd button .t{font-size:12px;font-weight:700;color:#6b6585;font-variant-numeric:tabular-nums}
.jsb-dd button i{font-style:normal;color:#6d4fe0;font-weight:800}
.jsb-dd button:hover,.jsb-dd button:focus-visible{background:#f1edff}.jsb-dd button[aria-selected=true]{background:#ece6ff;color:#4b2fc4}
.jsb-dd button[disabled]{opacity:.42;cursor:default;background:none}
.jsb-dd.dk{background:#1f1d28ee;box-shadow:0 14px 40px #0008,inset 0 0 0 1px #34313f}.jsb-dd.dk button{color:#eceaf3}.jsb-dd.dk button .t{color:#a09cb0}
.jsb-dd.dk button:hover,.jsb-dd.dk button:focus-visible{background:#2c2939}.jsb-dd.dk button[aria-selected=true]{background:#2f2750;color:#c9bbff}
@keyframes jsbdd{from{opacity:0;transform:translateY(-4px)}}
@media(prefers-reduced-motion:reduce){.jsb-dd{animation:none}}
.jsb select.ov{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px;border:0}
.jsb .prt:focus-within,.jsb .selb:focus-within{outline:2px solid var(--pri);outline-offset:1px}
.jsb select.ov option{color:#221d3d;background:#fff}
.jsb .prt .cv{font-size:11px;color:var(--sub);white-space:nowrap}
.jsb .prt.bad{box-shadow:inset 0 0 0 1.5px var(--warn)}
.jsb .caprow{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:14px}
.jsb .stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin-bottom:14px}
.jsb .stat{padding:8px 2px 7px;border-radius:12px;background:var(--soft);text-align:center}
.jsb .stat i{display:block;font-style:normal;font-size:11px;color:var(--sub);font-weight:700;white-space:nowrap}
.jsb .stat b{display:block;font-size:17px;line-height:22px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}
.jsb .grp{margin-bottom:14px}
.jsb .mapc{display:flex;flex-wrap:wrap;gap:5px}
.jsb .mapc .bt{height:28px;padding:.5px 10px 0;font-size:12px}
.jsb .mapc .bt.off{opacity:.5;text-decoration:line-through}
.jsb .mapc .bt.lock{opacity:.4;cursor:default}
.jsb .out{padding:18px}
.jsb .ohd{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px}
.jsb .rts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.jsb .rt{position:relative;border-radius:18px;background:var(--fld);box-shadow:inset 0 0 0 1px var(--line);padding:12px;display:flex;flex-direction:column;gap:9px;min-width:0}
.jsb .rt.sel{box-shadow:inset 0 0 0 2px var(--sea),0 14px 30px -22px var(--sea)}
.jsb .mini{position:relative;border-radius:12px;overflow:hidden;aspect-ratio:16/10;background:linear-gradient(160deg,#cfe6ff,#9cc6f2)}
.jsb .mini svg{display:block;width:100%;height:100%}
.jsb .mini text{font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-weight:800}
.jsb .t1{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.jsb .rt .nm{font-size:16px;font-weight:800;letter-spacing:.02em;white-space:nowrap}
.jsb .legs{display:flex;flex-direction:column;gap:4px;margin:0;padding:0;list-style:none}
.jsb .legs li{display:flex;align-items:center;gap:8px;min-width:0;font-size:13px}
.jsb .legs .dot{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:22px;height:22px;flex:none;border-radius:50%;background:var(--sea2);color:#fff;font-size:11.5px;font-weight:800;line-height:1;padding-top:1px}
.jsb .legs .dot.tg{box-shadow:0 0 0 2px #e9b100}
.jsb .legs .pn{flex:1;min-width:0;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jsb .legs .pr{font-size:11.5px;color:var(--sub);white-space:nowrap;font-variant-numeric:tabular-nums}
.jsb .kv{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 10px;margin:0;font-size:12.5px}
.jsb .kv dt{color:var(--sub);white-space:nowrap}
.jsb .kv dd{margin:0;font-weight:700;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis}
.jsb .kv dd em{font-style:normal;color:var(--okt)}.jsb .kv dd em.lo{color:var(--warn)}
.jsb .ft{display:flex;align-items:center;gap:6px;margin-top:auto;flex-wrap:wrap}
.jsb .bar{height:8px;border-radius:99px;background:#eceaf3;overflow:hidden;position:relative}
.jsb .bar i{position:absolute;top:0;bottom:0;left:0;border-radius:99px;background:linear-gradient(90deg,#6d4fe0,#2a7fd4)}
.jsb .bar i.add{background:repeating-linear-gradient(135deg,#7fcfa6 0 4px,#bfe8d3 4px 8px)}
.jsb .miss{margin-top:12px;display:flex;flex-direction:column;gap:6px}
.jsb .ms{display:flex;align-items:center;gap:6px 10px;flex-wrap:wrap;padding:9px 12px;border-radius:14px;background:#fff7f2;box-shadow:inset 0 0 0 1px #f6dccd;font-size:12.5px;opacity:.78}
.jsb .ms b{color:var(--warn)}
.jsb .prog{margin-top:12px;padding:12px 14px;border-radius:14px;background:var(--soft)}
.jsb .prog .row{display:flex;justify-content:space-between;align-items:center;gap:4px 8px;font-size:12.5px;margin-bottom:6px;flex-wrap:wrap}
.jsb .emp{padding:30px 16px;text-align:center;color:var(--sub);border-radius:18px;background:var(--fld);box-shadow:inset 0 0 0 1px var(--line)}
.jsb .emp b{display:block;color:var(--ink);font-size:15px;margin-bottom:6px}
.jsb .prep{margin-bottom:14px;border-radius:18px;background:var(--fld);box-shadow:inset 0 0 0 1px var(--line);overflow:hidden}
.jsb .prep h4{margin:0;padding:12px 14px 8px;font-size:14px;line-height:20px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.jsb .prep details{border-top:1px solid var(--line)}
.jsb .prep summary{list-style:none;cursor:pointer;display:grid;grid-template-columns:60px 64px 86px 118px minmax(0,1fr) auto 14px;align-items:center;gap:10px;padding:9px 14px;font-size:12.5px}
.jsb .prep summary::-webkit-details-marker{display:none}
.jsb .prep summary:focus-visible{outline:2px solid var(--pri);outline-offset:-2px}
.jsb .prep summary .rn{font-size:14px;font-weight:800;letter-spacing:.02em;white-space:nowrap}
.jsb .prep summary .cl{display:flex;flex-direction:column;white-space:nowrap}
.jsb .prep summary .cl i{font-style:normal;font-size:11px;color:var(--sub)}
.jsb .prep summary .cl b{font-variant-numeric:tabular-nums}
.jsb .prep summary .cl b.lo{color:var(--warn)}
.jsb .prep summary .cds{display:flex;gap:3px;flex-wrap:nowrap;justify-content:flex-end}
.jsb .prep summary .sts{justify-content:flex-end}
.jsb .prep summary .ar{font-size:11px;color:var(--sub);transition:transform .2s;text-align:center}
.jsb .prep details[open] summary .ar{transform:rotate(90deg)}
.jsb .prep .dt2{padding:2px 14px 14px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.jsb .box{padding:10px 12px;border-radius:14px;background:var(--soft);font-size:12.5px;line-height:18px;min-width:0}
.jsb .box h5{margin:0 0 6px;font-size:12.5px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.jsb .box ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:4px}
.jsb .box li{display:flex;align-items:center;gap:8px;min-width:0}
.jsb .box li .sl{width:30px;flex:none;color:var(--sub);font-weight:700;font-size:11.5px}
.jsb .box li .pn{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:650}
.jsb .box li.chg .pn{color:var(--okt)}
.jsb .sal{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:12px}
.jsb .sal div{display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:12px;background:var(--soft);font-size:12px;min-width:0}
.jsb .sal img{width:24px;height:24px;flex:none}
.jsb .sal span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jsb .sal b{white-space:nowrap;font-variant-numeric:tabular-nums}
.jsb .tgts{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:12px}
.jsb .tgts .bt img{width:18px;height:18px;margin:-2px 0 0 -4px}
.jsb .selb{position:relative;display:inline-flex;max-width:100%;border-radius:999px}
.jsb .selb .bt{max-width:100%;overflow:hidden;text-overflow:ellipsis}
.jsb .note{margin:16px 2px 0;font-size:12px;color:var(--sub);line-height:19px}
.jsb .note li{margin:2px 0}
.jsb .toast{position:fixed;left:50%;bottom:26px;z-index:120;transform:translate(-50%,20px);opacity:0;pointer-events:none;display:inline-flex;align-items:center;height:40px;box-sizing:border-box;padding:1.5px 18px 0;line-height:1;border-radius:999px;background:linear-gradient(180deg,#fffffff0,#eaf3ffe0);border:1px solid #fff;box-shadow:0 10px 26px rgba(30,60,140,.2);font-size:13px;font-weight:700;white-space:nowrap;max-width:calc(100vw - 24px);overflow:hidden;text-overflow:ellipsis;transition:opacity .25s,transform .25s}
.jsb .toast.on{opacity:1;transform:translate(-50%,0)}
.jsb .bd.in{animation:jsbIn .3s ease-out}
@keyframes jsbIn{from{opacity:.35}to{opacity:1}}
@media(prefers-reduced-motion:reduce){.jsb .bd.in{animation:none}}
@media(max-width:1180px){.jsb .rts{grid-template-columns:repeat(2,minmax(0,1fr))}.jsb .sal{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:900px){.jsb .grid{grid-template-columns:minmax(0,1fr)}}
@media(max-width:640px){
.jsb{padding:70px 16px 60px}.jsb h1{font-size:38px}
.jsb .rts{grid-template-columns:minmax(0,1fr)}
.jsb .sal{grid-template-columns:minmax(0,1fr)}
.jsb .prep summary{grid-template-columns:76px minmax(0,1fr) minmax(0,1fr) 16px;grid-template-areas:"rn rk rg ar" "st st st st" "cds cds cds cds";row-gap:6px}
.jsb .prep summary .rn{grid-area:rn}.jsb .prep summary .c1{grid-area:rk}.jsb .prep summary .c2{grid-area:rg}.jsb .prep summary .c3{display:none}.jsb .prep summary .sts{grid-area:st}.jsb .prep summary .cds{grid-area:cds;justify-content:flex-start}.jsb .prep summary .sts{justify-content:flex-start}.jsb .prep summary .ar{grid-area:ar}
.jsb .prep .dt2{grid-template-columns:minmax(0,1fr)}
.jsb .out,.jsb .in{padding:14px}
}
@media(prefers-color-scheme:dark){
.jsb-host{background:radial-gradient(60% 50% at 0% 0%,#2a2347,transparent 70%),radial-gradient(50% 50% at 100% 10%,#1d2d3f,transparent 70%),#15141b!important}
.jsb{--ink:#eceaf3;--sub:#a09cb0;--line:#34313f;--card:#1f1d28d8;--fld:#262331;--soft:#2c2939;--okb:#173a28;--okt:#6fd3a0;--warnb:#3d2419;--warn:#f08a5d;--gold:#3a3018;--goldt:#f0c95a}
.jsb .card{border-color:#34313f}
.jsb .seg{background:#1f1d2880;border-color:#34313f}.jsb .seg button{color:#c9c5d8}.jsb .seg button.on{background:#eceaf3;color:#15141b}
.jsb .bt{background:#eceaf3;color:#15141b}.jsb .bt.gh{background:var(--fld);color:var(--ink)}.jsb .bt.on{box-shadow:inset 0 0 0 1px #2a5a40}
.jsb .pl{background:#302d3c;color:#c9c5d8}.jsb .pl.sea{background:#1d3550;color:#8cc2ff}.jsb .pl.pri{background:#2e2752;color:#bcaeff}
.jsb .pl.save{background:#1f1d28b0;border-color:#34313f}
.jsb .ms{background:#2d211d;box-shadow:inset 0 0 0 1px #4a3226}
.jsb .bar{background:#34313f}
.jsb .mini{background:linear-gradient(160deg,#28466a,#1b3352)}
.jsb .toast{background:#2a2734f0;border-color:#3a3650;color:var(--ink)}
.jsb select.ov option{color:#eceaf3;background:#262331}
}`;
    document.head.appendChild(st);
  }

  function inputHtml(st) {
    const r = S.rk, b = RK(r), cost = S.pt.reduce((s, id) => s + PART[id].cost, 0), mx = D.ranks.length;
    const opts = i => D.parts.filter(p => p.sl === i).map(p => `<option value="${p.id}"${p.id === S.pt[i] ? ' selected' : ''}${p.rk > r ? ' disabled' : ''}>${esc(p.ko)} (${p.c}${p.rk > r ? ` · R${p.rk}` : ''})</option>`).join('');
    const dep = S.dep > 0, dv = new Date(depMs() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    return `<section class="card in" aria-label="내 잠수함">
      <h3>내 잠수함 <small>한 척씩 넣어요</small></h3>
      <div class="lbl">랭크</div>
      <div class="rk"><button type="button" class="st" data-a="rk-" data-f="rk-" aria-label="랭크 내리기">−</button><span class="rkn"><small>R</small><input class="n" data-f="rk" type="number" inputmode="numeric" min="1" max="${mx}" value="${r}" aria-label="잠수함 랭크"></span><button type="button" class="st" data-a="rk+" data-f="rk+" aria-label="랭크 올리기">+</button><span class="pl sea">부품 용량 ${b[0]}</span>${r >= mx ? chk(D.chk.max) : ''}</div>
      <div class="lbl">지금 경험치 <span class="muted">(선택)</span></div>
      <div class="xpw"><input class="xp" data-f="xp" type="number" inputmode="numeric" min="0" value="${S.xp || ''}" placeholder="0" aria-label="지금 경험치"><span class="sm muted nw num">/ ${fmt(b[1])}</span></div>
      <div class="lbl">부품</div>
      <div class="parts">${[0, 1, 2, 3].map(i => { const p = PART[S.pt[i]]; return `<label class="prt${p.rk > r ? ' bad' : ''}"><span class="sl">${SLOT[i]}</span><span class="pn">${esc(p.ko)}${p.rk > r ? `<small>R${p.rk}부터</small>` : ''}</span>${chip(p.c)}<select class="ov" data-f="pt${i}" data-pt="${i}" aria-label="${SLOT[i]} 부품">${opts(i)}</select></label>`; }).join('')}</div>
      <div class="caprow"><span class="pl ${cost > b[0] ? 'warn' : 'ok'} num">용량 ${cost} / ${b[0]}${cost > b[0] ? ' · 넘침' : ''}</span><button type="button" class="bt gh sm" data-a="preset" data-f="preset">많이 쓰는 조합</button></div>
      <div class="lbl">합계 능력치 <span class="muted">(랭크 보너스 포함)</span></div>
      <div class="stats">${STAT.map((n, i) => `<div class="stat"><i>${n}</i><b>${st[i]}</b></div>`).join('')}</div>
      <div class="grp"><div class="lbl">얼마마다 접속해요?</div>
      <div class="seg sm" role="group" aria-label="접속 주기">${CYC.map(h => `<button type="button" data-a="cy" data-v="${h}" data-f="cy${h}" aria-pressed="${S.cy === h}" class="${S.cy === h ? 'on' : ''}">${h}시간</button>`).join('')}</div></div>
      <div class="grp"><div class="lbl">출항 시각</div>
      <div class="seg sm" role="group" aria-label="출항 시각"><button type="button" data-a="dep0" data-f="dep0" class="${dep ? '' : 'on'}" aria-pressed="${!dep}">지금 ${dep ? '' : two(new Date().getHours()) + ':' + two(new Date().getMinutes())}</button><button type="button" data-a="dep1" data-f="dep1" class="${dep ? 'on' : ''}" aria-pressed="${dep}">직접 고르기</button></div>
      ${dep ? `<div class="xpw" style="margin:8px 0 0"><input class="dt" data-f="dt" type="datetime-local" value="${dv}" aria-label="출항 시각"></div>` : ''}</div>
      <div class="grp" style="margin:0"><div class="lbl">해금한 해역 <span class="muted">(안 연 곳은 눌러서 빼요)</span></div>
      <div class="mapc">${D.maps.map(m => { const lk = Math.min(...D.pts.filter(p => p.m === m.id).map(p => p.rk)) > r, off = S.off.includes(m.id); return `<button type="button" class="bt gh${lk ? ' lock' : off ? ' off' : ''}" data-a="map" data-v="${m.id}" data-f="map${m.id}" aria-pressed="${!off && !lk}"${lk ? ' aria-disabled="true"' : ''}>${esc(m.ko)}</button>`; }).join('')}</div></div>
    </section>`;
  }

  function legsHtml(r, hi) {
    return `<ol class="legs">${r.ids.map(id => { const p = PT[id]; return `<li><span class="dot${hi && hi.has(id) ? ' tg' : ''}">${esc(p.c)}</span><span class="pn" title="${esc(p.ko)}${p.u && PT[p.u] ? ` · ${esc(PT[p.u].c + ' ' + PT[p.u].ko)} 탐사 뒤 열림(확인 필요)` : ''}">${esc(p.ko)}</span><span class="pr">R${p.rk}</span></li>`; }).join('')}</ol>`;
  }
  function cardHtml(c, i, st, sel, hi, extra) {
    const r = c.r, ret = depMs() + r.sec * 1000, k = keyOf(r), left = st[3] - r.rng;
    const alOn = S.al && S.al.k === k && S.al.ret === ret && gaHas(S.al.id);
    return `<article class="rt${sel ? ' sel' : ''}" aria-label="${esc(c.tags[0][0])} 루트">
      <div class="mini">${chart(r, hi)}</div>
      <div class="t1">${c.tags.map(t => `<span class="pl ${t[1]}">${esc(t[0])}</span>`).join('')}<span class="pl">${esc(mapKo(r.m))}</span>${c.chk ? chk(c.chk) : ''}</div>
      <div class="nm">${r.ids.map(id => esc(PT[id].c)).join('→')}</div>
      ${legsHtml(r, hi)}
      <dl class="kv"><dt>항해 시간</dt><dd>${dur(r.sec)}</dd><dt>귀환</dt><dd>${when(ret)}</dd><dt>경험치</dt><dd>${fmt(r.xp)}</dd><dt>시간당</dt><dd>${fmt(r.xp / (r.sec / 3600))}</dd><dt>항속</dt><dd>${r.rng} / ${st[3]} · <em class="${left < 5 ? 'lo' : ''}">여유 ${left}</em></dd>${extra || ''}</dl>
      <div class="ft"><button type="button" class="bt ${sel ? '' : 'gh'} sm" data-a="sel" data-v="${i}" data-f="sel${i}" aria-pressed="${sel}">${sel ? '✓ 이 루트로' : '고르기'}</button>${can('sub.alarm') ? `<button type="button" class="bt ${alOn ? 'on' : 'gh'} sm" data-a="al" data-v="${i}" data-f="al${i}" aria-pressed="${alOn}">🔔 ${alOn ? '알람 켜짐' : '귀환 알람'}</button>` : ''}</div>
    </article>`;
  }
  function missHtml(list) {
    if (!list.length) return '';
    return `<div class="miss">${list.map(m => `<div class="ms"><span class="pl warn">못 가는 후보</span><b class="nw" style="color:inherit">${esc(mapKo(m.r.m))} · ${m.r.ids.map(id => esc(PT[id].c)).join('→')}</b><span class="nw num">${dur(m.r.sec)} · 경험치 ${fmt(m.r.xp)}</span><span class="nw">${m.why}</span></div>`).join('')}</div>`;
  }
  function progHtml(add) {
    const mx = D.ranks.length; let r = S.rk, cur = Math.min(S.xp, RK(r)[1]), nx = RK(r)[1];
    const p0 = nx ? cur / nx * 100 : 100, p1 = nx ? Math.min(100 - p0, add / nx * 100) : 0;
    let rr = r, left = cur + add; while (rr < mx && left >= RK(rr)[1]) { left -= RK(rr)[1]; rr++; }
    const tail = rr > r ? `이번 항해로 <b>R${rr}</b>${rr >= mx ? '' : ` · 다음까지 ${fmt(RK(rr)[1] - left)}`}` : `귀환하면 다음 랭크까지 ${fmt(nx - cur - add)} 남아요`;
    return `<div class="prog"><div class="row"><b class="nw">R${r} → R${Math.min(mx, r + 1)}</b><span class="num nw muted">지금 ${fmt(cur)} + 이번 ${fmt(add)} / ${fmt(nx)}</span></div>
      <div class="bar" role="img" aria-label="다음 랭크까지 경험치"><i style="width:${p0.toFixed(1)}%"></i><i class="add" style="left:${p0.toFixed(1)}%;width:${p1.toFixed(1)}%"></i></div>
      <div class="row" style="margin:6px 0 0"><span class="sm muted">${tail}</span>${r >= mx ? chk(D.chk.max) : ''}</div></div>`;
  }

  // 기준마다 1등을 카드로 — 이미 카드에 있으면 그 카드에 알약만 더하고, 모자라면 다음 후보로 채움
  function cardsBy(crit, fill) {
    const cards = [], at = new Map();
    for (const [list, score, tag] of crit) {
      let b = null, bs = -Infinity; for (const r of list) { const s = score(r); if (s > bs) { bs = s; b = r; } }
      if (!b) continue; const k = keyOf(b);
      if (at.has(k)) at.get(k).tags.push(tag); else { const c = { r: b, tags: [tag] }; at.set(k, c); cards.push(c); }
    }
    const rest = fill[0].filter(r => !at.has(keyOf(r))).sort((a, b) => fill[1](b) - fill[1](a));
    while (cards.length < 3 && rest.length) { const r = rest.shift(); at.set(keyOf(r), 1); cards.push({ r, tags: [['다른 후보', '']] }); }
    return cards;
  }
  const byXp = r => r.xp * 1e3 - r.sec / 3600;
  function lvCards(st) {
    const R = searchAll(st), ok = R.filter(r => okR(r, st)), w = W() * 3600, w3 = W3() * 3600, inW = ok.filter(r => r.sec <= w);
    const cards = cardsBy([[inW, byXp, [`${W()}시간 안 최고`, 'ok']], [inW, r => r.xp / r.sec, ['시간당 최고', 'pri']], [ok.filter(r => r.sec <= w3), byXp, [`${W3()}시간 안 최고`, 'gold']]], [inW, byXp]);
    const shown = new Set(cards.map(c => keyOf(c.r)));
    return { cards, miss: missOf(R.filter(r => !shown.has(keyOf(r))), st, cards[0] && cards[0].r) };
  }
  function itCards(st) {
    const tg = targetIds(), R = searchAll(st, tg), ok = R.filter(r => okR(r, st)), w = W() * 3600, w3 = W3() * 3600, inW = ok.filter(r => r.sec <= w);
    const nT = r => r.ids.filter(id => tg.has(id)).length;
    const cards = cardsBy([[inW, byXp, [`${W()}시간 안 최고`, 'ok']], [ok, r => -r.sec, ['가장 빨리', 'sea']], [ok.filter(r => r.sec <= w3), r => nT(r) * 1e12 + byXp(r), ['목표 지점 많이', 'gold']]], [ok.filter(r => r.sec <= w3), byXp]);
    const miss = [];
    tg.forEach(id => { const p = PT[id]; if (S.off.includes(p.m)) return; const one = bestOrder([p], st[2]);
      const r = { m: p.m, ids: [id], sec: one.sec, rng: one.rng, xp: one.xp, rk: p.rk };
      if (p.rk > S.rk) miss.push({ r, why: `랭크 <b>${p.rk}</b>부터 갈 수 있어요` }); else if (one.rng > st[3]) miss.push({ r, why: `항속 ${one.rng} 필요 · <b>${one.rng - st[3]} 부족</b>` }); });
    return { cards, miss: miss.slice(0, 3), tg };
  }
  function targetIds() {
    const t = S.tgt; if (t.p && PT[t.p]) return new Set([t.p]);
    const it = D.items[t.i] || D.items[0]; return new Set(it.at.map(([m, c]) => D.pts.find(p => p.m === m && p.c === c).id));
  }
  function moCards(st) {
    const rows = D.money.map(rt => moneyRow(rt, st)), w = W() * 3600;
    const ok = rows.filter(x => !x.why.filter(y => y[0] !== 'sp').length && x.r.sec <= w)
      .sort((a, b) => (b.r.ids.length / effH(b.r.sec)) - (a.r.ids.length / effH(a.r.sec)) || a.r.sec - b.r.sec);
    const cards = ok.slice(0, 3).map((x, i) => ({ r: x.r, tags: [i ? [`지점 ${x.r.ids.length}곳`, 'sea'] : ['지금 주기에 가장 많이', 'ok']], chk: D.chk.money, x }));
    const miss = rows.filter(x => !ok.includes(x)).map(x => ({ r: x.r, why: x.why.length ? x.why.map(y => `<b>${y[1]}</b>`).join(' · ') : `${dur(x.r.sec)} 걸려요 · <b>${W()}시간 넘음</b>` })).slice(0, 3);
    return { cards, miss, rows };
  }
  function partLine(id, i, chg) { const p = PART[id]; return `<li${chg ? ' class="chg"' : ''}><span class="sl">${SLOT[i]}</span><span class="pn" title="${esc(p.ko)}">${chg ? '→ ' : ''}${esc(p.ko)}</span>${chip(p.c)}</li>`; }
  function whereHtml(ids) {
    const ds = [...new Set(ids.map(id => PART[id].dr))].filter(d => D.drafts[d]);
    return ds.map(d => { const x = D.drafts[d]; return `<li style="display:block"><b class="nw">「${esc(x.ko)}」</b> <span class="muted">설계도 재료 ${x.req.map(q => `${esc(q[0])} ${q[1]}`).join(' · ')}</span></li>`; }).join('');
  }
  function prepHtml(rows, st) {
    return `<div class="prep"><h4>돈벌이 준비물 ${chk(D.chk.money)}<span class="sm muted" style="font-weight:600">눌러서 부품 · 구하는 곳 보기</span></h4>
      ${rows.map(x => {
        const ok = !x.why.length, rec = x.rt.rec[x.rt.rec.length - 1], recIds = rec ? rec[1].map((c, i) => partBy(c, i).id) : null;
        const rkLo = x.r.rk > S.rk, rgLo = x.r.rng > st[3];
        return `<details data-f="prep-${x.rt.k}"${S.open === x.rt.k ? ' open' : ''} data-open="${x.rt.k}"><summary>
          <span class="rn">${x.rt.c.split('').join('·')}</span>
          <span class="cl c1"><i>필요 랭크</i><b class="${rkLo ? 'lo' : ''}">R${x.r.rk}</b></span>
          <span class="cl c2"><i>필요 항속</i><b class="${rgLo ? 'lo' : ''}">${x.r.rng}<span class="muted" style="font-weight:600"> / ${st[3]}</span></b></span>
          <span class="cl c3"><i>${x.rt.h}시간에 맞추려면</i><b class="${x.need && x.need > st[2] ? 'lo' : ''}">${x.need ? `속도 ${x.need}` : '—'}<span class="muted" style="font-weight:600"> / ${st[2]}</span></b></span>
          <span class="sts t1">${ok ? `<span class="pl ok">지금 가능 · ${dur(x.r.sec)}</span>` : x.why.map(y => `<span class="pl warn">${esc(y[1])}</span>`).join('')}</span>
          <span class="cds">${rec ? rec[1].map(chip).join('') : '<span class="pl">추천 조합 없음</span>'}</span>
          <span class="ar" aria-hidden="true">▶</span></summary>
          <div class="dt2">
            <div class="box"><h5>추천 부품 ${rec ? `<span class="pl num">R${rec[0]} 예</span>` : ''}${chk(D.chk.money)}</h5>${rec ? `<ul>${recIds.map((id, i) => partLine(id, i)).join('')}</ul>${x.rt.rec.length > 1 ? `<p class="sm muted" style="margin:6px 0 0">다른 예: ${x.rt.rec.slice(0, -1).map(q => `R${q[0]} ${q[1].join('')}`).join(' · ')}</p>` : ''}` : '<p class="sm muted" style="margin:0">많이 쓰는 조합을 확인하지 못했어요. 오른쪽 「바꿀 것」을 참고해 주세요.</p>'}</div>
            <div class="box"><h5>지금 부품에서 바꿀 것</h5>${ok ? `<p class="sm" style="margin:0">지금 부품으로 갈 수 있어요 · 항속 여유 ${st[3] - x.r.rng} · 속도 여유 ${x.need ? st[2] - x.need : 0}</p>` : x.fix ? `<p class="sm" style="margin:0 0 6px">${x.fix.r > S.rk ? `<b>R${x.fix.r}</b>이 되면 ` : ''}${x.fix.ch ? `부품 ${x.fix.ch}칸을 바꾸면` : '지금 부품 그대로'} 항속 ${x.r.rng} · 속도 ${x.need} 이상이 돼요</p><ul>${x.fix.ids.map((id, i) => id !== S.pt[i] ? partLine(id, i, 1) : '').join('')}</ul>` : '<p class="sm" style="margin:0">어떤 조합으로도 이 주기 안에는 어려워요</p>'}</div>
            <div class="box" style="grid-column:1/-1"><h5>부품 구하는 곳</h5><p class="sm muted" style="margin:0 0 6px">부대 공방에서 만들어요 · 설계도를 먼저 익혀야 해요</p><ul>${whereHtml((x.fix ? x.fix.ids : []).concat(recIds || []))}</ul></div>
          </div></details>`;
      }).join('')}</div>`;
  }
  function salHtml() { return `<div class="sal">${D.salvage.map(s => `<div><img src="${ICO(s[3])}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><span title="${esc(s[1])}">${esc(s[1])}</span><b>${fmt(s[2])} 길</b></div>`).join('')}</div><p class="sm muted" style="margin:6px 2px 0">상점에 팔 때 값이에요 (게임 데이터) · 장터 시세는 장터에서 확인해 주세요</p>`; }
  function tgtHtml() {
    const t = S.tgt;
    return `<div class="tgts" role="group" aria-label="찾을 아이템">${D.items.map((it, i) => `<button type="button" class="bt ${!t.p && t.i === i ? '' : 'gh'} sm" data-a="tgt" data-v="${i}" data-f="tgt${i}" aria-pressed="${!t.p && t.i === i}">${it.ic ? `<img src="${ICO(it.ic)}" alt="" loading="lazy" onerror="this.remove()">` : ''}${esc(it.ko)}</button>`).join('')}
      <span class="selb"><span class="bt ${t.p ? '' : 'gh'} sm">📍 ${t.p ? esc(PT[t.p].c + ' ' + PT[t.p].ko) : '지점으로 고르기'}</span><select class="ov" data-f="tp" aria-label="지점으로 고르기"><option value="">지점으로 고르기…</option>${D.maps.map(m => `<optgroup label="${esc(m.ko)}">${D.pts.filter(p => p.m === m.id).map(p => `<option value="${p.id}"${t.p === p.id ? ' selected' : ''}>${esc(p.c)} ${esc(p.ko)} · R${p.rk}</option>`).join('')}</optgroup>`).join('')}</select></span>${t.p ? '' : chk(D.chk.items)}</div>`;
  }

  function outHtml(st) {
    if (!can('sub.route')) return `<section class="card out"><div class="emp"><b>루트 추천을 볼 권한이 없어요</b>관리자에게 「잠수함 · 루트 추천」 권한을 받아 주세요.</div></section>`;
    let res, top = '', bottom = '', hi = null;
    if (S.goal === 'mo') { res = moCards(st); top = prepHtml(res.rows, st); bottom = salHtml(); }
    else if (S.goal === 'it') { res = itCards(st); hi = res.tg; top = tgtHtml(); }
    else res = lvCards(st);
    const sel = Math.min(S.sel[S.goal] || 0, Math.max(0, res.cards.length - 1)); cur = res.cards[sel] || null; curCards = res.cards;
    const cards = res.cards.length ? `<div class="rts">${res.cards.map((c, i) => cardHtml(c, i, st, i === sel, hi, c.x ? `<dt>하루 지점</dt><dd>${(c.r.ids.length / effH(c.r.sec) * 24).toFixed(1)}곳</dd>` : '')).join('')}</div>`
      : `<div class="emp"><b>지금 갈 수 있는 루트가 없어요</b>${S.goal === 'mo' ? '위 표에서 모자란 것을 확인해 주세요.' : '랭크 · 부품 · 해금한 해역을 확인해 주세요.'}</div>`;
    return `<section class="card out" aria-label="추천 루트">
      <div class="ohd"><div class="seg" role="tablist" aria-label="목적">${GOALS.map(g => `<button type="button" role="tab" data-a="goal" data-v="${g[0]}" data-f="goal-${g[0]}" aria-selected="${S.goal === g[0]}" class="${S.goal === g[0] ? 'on' : ''}"><span aria-hidden="true">${g[1]}</span>${g[2]}</button>`).join('')}</div>
      <span class="pl ok">해금한 해역 ${onMaps().filter(m => Math.min(...D.pts.filter(p => p.m === m.id).map(p => p.rk)) <= S.rk).length}곳에서 찾음</span></div>
      <div class="bd">${top}${cards}${missHtml(res.miss)}${S.goal === 'mo' ? bottom : ''}${progHtml(cur ? cur.r.xp : 0)}</div>
    </section>`;
  }
  let cur = null, curCards = [];

  let lastHtml = '';
  function render(anim) {
    if (!root || !D) return;
    clean();
    const st = stats(S.rk, S.pt), f = document.activeElement && root.contains(document.activeElement) ? document.activeElement.dataset.f : null;
    const ss = f && document.activeElement.selectionStart != null ? [document.activeElement.selectionStart, document.activeElement.selectionEnd] : null;
    const y = host ? host.scrollTop : 0;
    const html = `<div class="hd"><div><h1>잠수함</h1><p>랭크 · 부품 · 접속 주기를 넣으면 목적에 맞는 루트를 골라 드려요.</p></div><span class="pl save">${saveWhere()}</span></div>
      <div class="grid">${inputHtml(st)}${outHtml(st)}</div>
      <ul class="note">${['bonus', 'rg', 'unlock'].map(k => `<li>${esc(D.chk[k])}</li>`).join('')}<li>항해 시간은 공개된 계산식으로 구했어요 · 게임 화면이 기준이에요</li></ul>
      <div class="toast" role="status" aria-live="polite"></div>`;
    if (!anim && html === lastHtml) return; lastHtml = html; root.innerHTML = html; slide(root, '.seg', 'button.on');
    if (host) host.scrollTop = y;
    if (f) { const e = root.querySelector(`[data-f="${f}"]`); if (e) { try { e.focus({ preventScroll: true }); if (ss && e.setSelectionRange) e.setSelectionRange(ss[0], ss[1]); } catch (x) {} } }
    if (anim) { const bd = root.querySelector('.bd'); if (bd) { bd.classList.remove('in'); void bd.offsetWidth; bd.classList.add('in'); } }
  }
  function toast(t) { const el = root && root.querySelector('.toast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }
  function set(fn, anim) { fn(); save(); render(anim); }

  /* ---------- 알람 (공용 엔진) ---------- */
  function ga() {
    if (window.JamGathAlarm) return Promise.resolve(window.JamGathAlarm);
    if (window.JamHub && window.JamHub.gathAlarm) return window.JamHub.gathAlarm();
    return new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + 'gath-alarm.js?v=' + VER; s.onload = () => ok(window.JamGathAlarm); s.onerror = () => no(new Error('알람 코드를 못 받았어요')); document.head.appendChild(s); });
  }
  const gaHas = id => !!(window.JamGathAlarm && window.JamGathAlarm.get(id));
  function alarm(i) {
    const c = curCards[i]; if (!c || !can('sub.alarm')) return;
    const r = c.r, ret = depMs() + r.sec * 1000, k = keyOf(r), id = 4000000 + Math.floor(ret / 60000) % 900000;
    ga().then(G => {
      if (!G) return;
      if (S.al && G.get(S.al.id)) { const same = S.al.k === k && S.al.ret === ret; G.remove(S.al.id); if (same) { set(() => { S.al = null; }); toast('귀환 알람을 지웠어요'); return; } }
      if (ret <= Date.now()) { toast('이미 지난 시각이에요'); return; }
      const nm = `잠수함 귀환 · ${r.ids.map(x => PT[x].c).join('→')}`;
      G.add({ id, gaSnap: () => ({ r: { s: ret, d: 6 * 3600e3 }, nm, ic: D.it.credit.ic, z: mapKo(r.m), cd: r.ids.map(x => PT[x].c + ' ' + PT[x].ko).join(' → '), k: 'sub' }), gaOpt: () => ({ lead: 0 }) });
      set(() => { S.al = { id, k, ret }; });
      toast(`${when(ret)} 귀환 때 알려 드려요 · 사이트를 열어 둔 동안만 울려요`);
    }).catch(e => toast(e.message));
  }

  /* ---------- 입력 ---------- */
  function onClick(e) {
    const b = e.target.closest('[data-a]'); if (!b || !root.contains(b)) return;
    const a = b.dataset.a, v = b.dataset.v;
    if (a === 'rk-' || a === 'rk+') return set(() => { S.rk += a === 'rk+' ? 1 : -1; S.rk = Math.min(D.ranks.length, Math.max(1, S.rk)); });
    if (a === 'preset') return set(() => { S.pt = preset(S.rk); });
    if (a === 'cy') return set(() => { S.cy = +v; }, true);
    if (a === 'dep0') return set(() => { S.dep = 0; });
    if (a === 'dep1') return set(() => { S.dep = depMs(); });
    if (a === 'map') { if (b.classList.contains('lock')) return; const m = +v; return set(() => { S.off = S.off.includes(m) ? S.off.filter(x => x !== m) : S.off.concat(m); }); }
    if (a === 'goal') return set(() => { S.goal = v; }, true);
    if (a === 'sel') return set(() => { S.sel[S.goal] = +v; });
    if (a === 'tgt') return set(() => { S.tgt = { i: +v }; S.sel.it = 0; }, true);
    if (a === 'al') return alarm(+v);
  }
  function onChange(e) {
    const t = e.target, f = t.dataset && t.dataset.f; if (!f) return;
    if (t.dataset.pt != null) return set(() => { S.pt[+t.dataset.pt] = +t.value; });
    if (f === 'tp') return set(() => { S.tgt = t.value ? { p: +t.value } : { i: 0 }; S.sel.it = 0; }, true);
    if (f === 'dt') { const ms = new Date(t.value).getTime(); if (ms > 0) set(() => { S.dep = ms; }); return; }
    if (f === 'rk' || f === 'xp') { clearTimeout(inT); apply(t); }
  }
  function apply(t) { const n = Math.round(+t.value); if (t.dataset.f === 'rk') { if (n >= 1) set(() => { S.rk = n; }); } else set(() => { S.xp = n > 0 ? n : 0; }); }
  function onInput(e) { const t = e.target; if (t.dataset && (t.dataset.f === 'rk' || t.dataset.f === 'xp')) { clearTimeout(inT); inT = setTimeout(() => { if (t.value !== '') apply(t); }, 500); } }
  function onToggle(e) { const d = e.target; if (d.tagName === 'DETAILS' && d.dataset.open) { const k = d.dataset.open; if (d.open) S.open = k; else if (S.open === k) S.open = null; save(); } }

  /* ---------- 붙이기 ---------- */
  /* 고르기 목록: 기본 회색 목록 대신 사이트 모양 목록 */
  let ddM = null, ddSel = null;
  function ddClose() { if (ddM) { ddM.remove(); ddM = null; } if (ddSel) { const s = ddSel; ddSel = null; s.focus({ preventScroll: true }); } }
  function ddOpen(sel) {
    ddClose(); ddSel = sel;
    const r = (sel.closest('.prt,.selb') || sel).getBoundingClientRect();
    const m = document.createElement('div'); m.className = 'jsb-dd'; m.setAttribute('role', 'listbox');
    if (root && root.closest('[data-theme=dark]') || (matchMedia('(prefers-color-scheme: dark)').matches && !document.documentElement.matches('[data-theme=light]'))) m.classList.add('dk');
    m.innerHTML = [...sel.options].map(o => { const t = o.textContent, mm = t.match(/^(.*?)\s*\(([^)]*)\)\s*$/);
      return `<button type="button" role="option" data-v="${esc(o.value)}"${o.disabled ? ' disabled' : ''} aria-selected="${o.selected}"><span class="n">${esc(mm ? mm[1] : t)}</span>${mm ? `<span class="t">${esc(mm[2])}</span>` : ''}${o.selected ? '<i aria-hidden="true">✓</i>' : ''}</button>`; }).join('');
    document.body.appendChild(m); ddM = m;
    const W = Math.max(r.width, 220), H = m.offsetHeight, below = innerHeight - r.bottom - 8;
    m.style.width = W + 'px'; m.style.left = Math.min(Math.max(8, r.left), innerWidth - W - 8) + 'px';
    m.style.top = (below >= Math.min(H, 240) ? r.bottom + 6 : Math.max(8, r.top - 6 - H)) + 'px';
    m.style.maxHeight = Math.max(160, below >= Math.min(H, 240) ? below - 6 : r.top - 14) + 'px';
    (m.querySelector('[aria-selected=true]') || m.querySelector('button:not([disabled])'))?.focus({ preventScroll: true });
    m.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b || b.disabled) return; const s = ddSel; s.value = b.dataset.v; ddClose(); s.dispatchEvent(new Event('change', { bubbles: true })); });
    m.addEventListener('keydown', e => { const it = [...m.querySelectorAll('button:not([disabled])')], i = it.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); (it[i + 1] || it[0]).focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); (it[i - 1] || it[it.length - 1]).focus(); }
      else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); ddClose(); } });
  }
  document.addEventListener('pointerdown', e => { if (ddM && !ddM.contains(e.target)) { const s = ddSel; ddM.remove(); ddM = null; ddSel = null; if (e.target === s) e.preventDefault(); } }, true);
  addEventListener('resize', () => { if (ddM) { ddM.remove(); ddM = null; ddSel = null; } });
  addEventListener('scroll', e => { if (ddM && !ddM.contains(e.target)) { ddM.remove(); ddM = null; ddSel = null; } }, true);

  function mount(el, o) {
    o = o || {}; css(); host = el;
    if (!S) S = load();
    if (o.goal && GOALS.some(g => g[0] === o.goal)) S.goal = o.goal;
    el.innerHTML = '<div class="jsb"><div class="emp" style="margin-top:20px"><b>잠수함 자료 불러오는 중…</b></div></div>';
    root = el.querySelector('.jsb');
    root.addEventListener('click', onClick); root.addEventListener('change', onChange);
    root.addEventListener('mousedown', e => { const s = e.target.closest('select.ov'); if (s && !s.disabled) { e.preventDefault(); if (ddSel !== s) ddOpen(s); } });
    root.addEventListener('keydown', e => { const s = e.target.closest && e.target.closest('select.ov'); if (s && ['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); ddOpen(s); } }); root.addEventListener('input', onInput); root.addEventListener('toggle', onToggle, true);
    data().then(() => { if (root && host === el) { render(true); pull(); clearInterval(tick); tick = setInterval(() => { if (root && !S.dep && !(document.activeElement && root.contains(document.activeElement) && /INPUT|SELECT/.test(document.activeElement.tagName))) render(false); }, 60000); } })
      .catch(e => { if (root) root.innerHTML = `<div class="emp" style="margin-top:20px"><b>잠수함 자료를 못 받았어요</b>${esc(e.message)} — 새로고침 해 주세요.</div>`; });
  }
  function unmount() { clearInterval(tick); clearTimeout(inT); if (root) { root.removeEventListener('click', onClick); root.removeEventListener('change', onChange); root.removeEventListener('input', onInput); root.removeEventListener('toggle', onToggle, true); } root = null; host = null; }

  window.JamSub = { mount, unmount };
})();
