/* 🚢 잠수함 — 입구 「잠수함」 아이콘 페이지
 *   window.JamSub.mount(el, o) / unmount() — hub.js 가 처음 누를 때 이 파일을 받아 부름
 *   데이터: data/sub.json (tools/sub-build.js) · data/sub-drops.json (지점별 나오는 아이템 · 확률 — 없으면 「조사 중」)
 *   위: 🏠 부대 띠 + 저장 상태 (부대 장사는 장터 「🏠 우리 부대」 탭)
 *   잠수함 4척 카드(이름 · 랭크 · 부품 4칸 · 능력치) — 누르면 아래 탭의 「○번 기준」
 *   탭: 🗺️ 해역 정보 · 🧭 루트(💰 길 · ⬆️ 레벨업 · 🎯 아이템) · 📈 시세
 *   계산(브라우저): 항해 초 = 고정 12시간 + Σ구간 floor(거리×3990÷(속도×100)×60) + Σ지점 floor(탐사분×7000÷(속도×100)×60)
 *                   필요 항속 = Σ구간 floor(거리×0.035) + 도착 지점 탐사 거리 · 지점 순서 = 필요 항속이 가장 작은 순서
 *   저장: 잠수함 4척 { subs:[{n,rk,pt}], sel }
 *     로그인 + 부대 + sub.fc ≠ h → 부대 한 벌 (/api/fcsub · v 면 보기만) · 아니면 sub.sync = w → 내 계정 (/api/sub 의 f) · 아니면 이 브라우저
 *     계정 서버를 아직 안 올렸으면(주소 없음) 조용히 다음 단계로 · 화면 설정(탭 · 해역 …)은 이 브라우저에만
 *   권한: sub.route(루트 탭) · sub.fc(부대 잠수함) · sub.sync(내 계정) · market.fc(부대 장사)
 */
(() => {
  'use strict';
  if (window.JamSub) return;
  const SRC = (document.currentScript && document.currentScript.src) || '';
  const VER = (SRC.match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const BASE = SRC ? SRC.replace(/[?#].*$/, '').replace(/[^/]*$/, '') : './';
  const FKEY = 'jamkeon.sub.fleet', UKEY = 'jamkeon.sub.ui', OLD = 'jamkeon.sub.v1';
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
      const br = b.getBoundingClientRect(), to = [b.offsetLeft, b.offsetTop, br.width, br.height], fr = SLM[key], mv = fr && !rm && fr.join() !== to.join();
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
  const CAPS = [24, 36, 48];
  const TABS = [['sea', '🗺️', '해역 정보'], ['route', '🧭', '루트'], ['price', '📈', '시세'], ['make', '🛠️', '잠수함 제작']];
  const GOALS = [['un', '🔓', '해금'], ['lv', '⬆️', '레벨업'], ['mo', '💰', '길'], ['it', '🎯', '아이템']];
  const SORTS = [['day', '하루 수익'], ['run', '1회 수익'], ['time', '짧은 시간']];
  const SLOT = ['선체', '선미', '선수', '함교'];
  const STAT = ['탐사', '수집', '속도', '항속', '행운'];
  const K = 14; // 해역마다 경험치가 큰 지점 몇 곳까지 조합할지
  const MAXH = 56; // 찾는 항해 시간 상한 (48시간 + 넘는 후보 조금)
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const choKey = k => { let o = ''; for (const ch of k) { const c = ch.charCodeAt(0); o += c >= 0xac00 && c <= 0xd7a3 ? CHO[((c - 0xac00) / 588) | 0] : ch; } return o; };
  const skey = s => String(s || '').replace(/\s+/g, '').toLowerCase();
  const iga = s => { const t = String(s || ''), c = t.charCodeAt(t.length - 1); return c >= 0xac00 && c <= 0xd7a3 ? ((c - 0xac00) % 28 ? '이' : '가') : '이(가)'; };
  let D = null, dP = null, PART = {}, PT = {}, host = null, root = null, toastT = 0, inT = 0;
  let cache = { k: '', R: null }, icache = { k: '', R: null }, combos = null;

  /* ---------- 화면 설정 (이 브라우저에만) ---------- */
  const UDEF = () => ({ v: 1, mode: 'sub', tab: 'sea', sea: 1, open: null, goal: 'mo', cap: 24, sort: 'day', lvFrom: null, lvTo: null, it: null, pc: 'part', prep: null, unSea: null });
  let U = (() => { let j = null; try { j = JSON.parse(localStorage.getItem(UKEY) || 'null'); } catch (e) {} return Object.assign(UDEF(), j && j.v === 1 ? j : {}); })();
  const saveU = () => { try { localStorage.setItem(UKEY, JSON.stringify(U)); } catch (e) {} };

  /* ---------- 잠수함 4척 (저장은 여기 한 곳) ---------- */
  let opNo = false; // 계정 서버가 아직 「가 본 지점」 칸을 모르면 빼고 보냄
  let F = null, SM = 'local', fcInfo = null, fcKnown = false, fcW = false, fcBy = '', saveErr = '', pulled = false, subNoF = false, pushT = 0, editI = -1;
  const blank = () => ({ n: '', rk: 1, pt: null });
  function loadFleet() {
    let j = null; try { j = JSON.parse(localStorage.getItem(FKEY) || 'null'); } catch (e) {}
    if (j && Array.isArray(j.subs)) return j;
    const f = { subs: [blank(), blank(), blank(), blank()], sel: 0, op: [] };
    try { const o = JSON.parse(localStorage.getItem(OLD) || 'null'); if (o && o.v === 1) { f.subs[0].rk = +o.rk || 1; f.subs[0].pt = o.pt; } } catch (e) {} // 예전 한 척 → 1번 칸
    return f;
  }
  const cleanName = s => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f<>]/g, '').trim().slice(0, 20);
  function cleanF(f) {
    if (!f || !Array.isArray(f.subs)) return null;
    const mx = D.ranks.length;
    const subs = [0, 1, 2, 3].map(i => {
      const s = f.subs[i] || {}, rk = Math.min(mx, Math.max(1, Math.round(+s.rk) || 1));
      const pt = Array.isArray(s.pt) && s.pt.length === 4 && s.pt.every((id, k) => PART[id] && PART[id].sl === k) ? s.pt.map(Number) : preset(rk);
      return { n: cleanName(s.n), rk, pt };
    });
    const op = Array.isArray(f.op) ? [...new Set(f.op.map(Number).filter(id => PT[id]))].sort((a, b) => a - b) : [];
    return { subs, sel: [0, 1, 2, 3].includes(+f.sel) ? +f.sel : 0, op };
  }
  const SB = () => F.subs[F.sel];
  const toSrv = all => { const o = { subs: F.subs.map(s => ({ n: s.n, rk: s.rk, pt: s.pt.slice() })), sel: F.sel }; if ((all || !opNo) && F.op && F.op.length) o.op = F.op.slice(); return o; };
  const ro = () => SM === 'fc' && !fcW; // 부대 잠수함 보기만
  function saveLocal() { try { localStorage.setItem(FKEY, JSON.stringify(toSrv(true))); } catch (e) {} }
  function push() {
    const J = window.JamAuth;
    if (SM === 'fc') {
      if (!fcW || !J.fcsubSave) return;
      J.fcsubSave({ d: toSrv() }).then(r => { saveErr = ''; if (r && r.by) fcBy = r.by; badge(); })
        .catch(e => { if (e && e.status === 400 && !opNo && F.op && F.op.length) { opNo = true; push(); return; } saveErr = e && e.status === 403 ? '보기만 가능 · 고친 건 저장 안 돼요' : '저장 실패 · 다시 고치면 또 보내요'; if (e && e.status === 403) fcW = false; badge(); });
    } else if (SM === 'user') {
      const s0 = F.subs[0], d = { v: 2, rk: s0.rk, xp: 0, pt: s0.pt.slice(), cy: 24, dep: 0, goal: 'lv', off: [] };
      if (!subNoF) d.f = toSrv();
      J.subSave({ d }).then(() => { saveErr = ''; badge(); }).catch(e => {
        if (e && e.status === 400 && !opNo && F.op && F.op.length) { opNo = true; push(); return; } // 서버가 「가 본 지점」을 아직 모름
        if (e && e.status === 400 && !subNoF) { subNoF = true; push(); return; } // 계정 서버가 아직 예전 코드면 1번 칸만
        saveErr = '저장 실패 · 이 브라우저에는 남아 있어요'; badge();
      });
    }
  }
  function saveFleet() {
    if (ro()) return;
    if (SM !== 'fc') saveLocal();
    if (pulled && SM !== 'local') { clearTimeout(pushT); pushT = setTimeout(push, 1200); }
  }
  async function pull() {
    const J = window.JamAuth;
    if (!AU() || !J.ready || !J.user) { SM = 'local'; pulled = true; badge(); return; }
    if (J.can('sub.fc') !== 'h' && J.fcsubGet) {
      try {
        const r = await J.fcsubGet();
        fcKnown = true; // 부대 없음(fc: null)도 확인한 것
        if (r && r.fc) {
          SM = 'fc'; fcInfo = r.fc; fcW = J.can('sub.fc') === 'w' && r.w !== 0; fcBy = r.by || '';
          const d = r.d && cleanF(r.d);
          if (d) F = d; else if (fcW) { pulled = true; push(); } // 부대 잠수함이 아직 없으면 지금 내 것(예전 한 척 포함)을 올림
          pulled = true; if (root && D) render(true); return;
        }
      } catch (e) { /* 계정 서버를 아직 안 올렸거나(404) 권한이 없으면 아래로 */ }
    }
    if (J.can('sub.sync') === 'w' && J.subGet) {
      SM = 'user';
      try {
        const o = await J.subGet();
        if (o && o.d && typeof o.d === 'object') {
          const f = o.d.f && cleanF(o.d.f);
          if (f) F = f;
          else if (o.d.rk && !localStorage.getItem(FKEY)) { F.subs[0] = cleanF({ subs: [{ n: F.subs[0].n, rk: o.d.rk, pt: o.d.pt }] }).subs[0]; } // 예전 계정 한 척 → 1번 칸
          saveLocal();
          if (!f) { pulled = true; push(); }
        } else { pulled = true; push(); }
      } catch (e) { saveErr = ''; }
    } else SM = 'local';
    pulled = true;
    if (!fcInfo && J.can('market.fc') !== 'h' && J.fcGet) J.fcGet().then(r => { if (r && !r.off) fcKnown = true; if (r && r.fc) fcInfo = { id: r.fc.id, name: r.fc.name, n: (r.fc.members || []).length }; bandFc(); }).catch(() => {});
    if (root && D) render(true);
  }
  function saveWhere() {
    if (saveErr) return ['warn', '⚠️ ' + saveErr];
    if (SM === 'fc') return fcW ? ['ok', `🏠 부대 잠수함${fcBy ? ` · ${fcBy}${iga(fcBy)} 마지막 수정` : ''}`] : ['', '👀 보기만 가능'];
    if (SM === 'user') return ['ok', '☁️ 계정에 저장됨'];
    if (AU() && window.JamAuth.user) return ['', '💾 이 브라우저에만 저장'];
    return ['', '💾 이 브라우저에만 저장'];
  }
  const saveHtml = () => { const [c, t] = saveWhere(); return `<span class="pl save ${c}" role="status" title="${esc(t)}"><span>${esc(t)}</span></span>`; };
  function badge() { const b = root && root.querySelector('.pl.save'); if (b) b.outerHTML = saveHtml(); }
  function fcText() {
    if (fcInfo) return `🏠 <b>${esc(fcInfo.name)}</b>${fcInfo.n ? ` <span class="muted">· 부대원 ${fcInfo.n}명</span>` : ''}`;
    if (!AU() || !window.JamAuth.user) return '🏠 ' + (AU() && window.JamAuth.needHtml ? window.JamAuth.needHtml('부대원과 같이 보려면 사용자 등록이 필요해요') : '<span class="muted">로그인하면 부대원과 같이 봐요</span>');
    return !pulled ? '🏠 <span class="muted">부대 확인 중…</span>' : fcKnown ? '🏠 <span class="muted">아직 부대에 안 들어갔어요</span>' : '🏠 <span class="muted">부대 잠수함은 준비 중이에요 · 지금은 내 것만 저장해요</span>';
  }
  function bandFc() { const b = root && root.querySelector('.band .fcn'); if (b) b.innerHTML = fcText(); }

  /* ---------- 데이터 ---------- */
  function data() {
    return dP || (dP = fetch(BASE + 'data/sub.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(j => {
      D = j; PART = {}; PT = {}; j.parts.forEach(p => PART[p.id] = p); j.pts.forEach(p => PT[p.id] = p); return j;
    }).catch(e => { dP = null; throw e; }));
  }
  // 지점별 나오는 아이템 { pts: { 지점: [[템, 확률%|null, 최소, 최대]] }, items: { 템: { ko, ic, sell, mb } } } — 없으면(404) 빈 것
  let DR = null, drP = null, IT = null;
  function drops() {
    return drP || (drP = fetch(BASE + 'data/sub-drops.json?v=' + VER).then(r => r.ok ? r.json() : null).catch(() => null).then(j => {
      DR = j && j.v === 1 && j.pts && j.items ? j : { pts: {}, items: {}, none: 1 };
      IT = {}; Object.keys(DR.pts).forEach(pid => (DR.pts[pid] || []).forEach(e => { (IT[e[0]] = IT[e[0]] || []).push([+pid, e[1], e[2], e[3]]); }));
      cache.k = ''; return DR;
    }));
  }
  const hasDr = () => !!(DR && !DR.none && Object.keys(DR.pts).length);
  const dropsOf = id => (DR && DR.pts[id]) || [];
  const itemOf = id => (DR && DR.items[id]) || null;
  const rate = r => r == null ? '확률 모름' : r < 0.1 ? '&lt;0.1%' : (Math.round(r * 10) / 10) + '%';
  const once = r => r ? Math.max(1, Math.round(100 / r)) : 0;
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
    const F2 = D.f; sp = Math.max(1, sp); let prev = startOf(ord[0].m), sec = F2.fix, rng = 0, xp = 0, rk = 0;
    for (const p of ord) { const d = dist(prev, p); sec += Math.floor(d * F2.tr / (sp * 100) * 60) + Math.floor(p.sm * F2.sv / (sp * 100) * 60); rng += Math.floor(d * F2.rg) + p.sd; xp += p.xp; rk = Math.max(rk, p.rk); prev = p; }
    return { sec, rng, xp, rk };
  }
  function bestOrder(set, sp) {
    let best = null;
    const go = (cur, rest) => { if (!rest.length) { const r = evalOrder(cur, sp); if (!best || r.rng < best.rng || (r.rng === best.rng && r.sec < best.sec)) best = Object.assign(r, { ord: cur.slice() }); return; }
      rest.forEach((p, i) => { cur.push(p); go(cur, rest.slice(0, i).concat(rest.slice(i + 1))); cur.pop(); }); };
    go([], set); return best;
  }
  // 해금 탭에서 체크한 지점만 (체크가 하나도 없으면 전부)
  const isOpen = p => { const o = F.op || []; return !o.length || o.includes(p.id); };
  // 한 해역에서 조합 찾기 (must: 꼭 넣을 지점 id 들)
  function searchMap(mid, sp, rg, rkLim, must) {
    const F2 = D.f; sp = Math.max(1, sp);
    let cand = D.pts.filter(p => p.m === mid && p.rk <= rkLim && isOpen(p)).sort((a, b) => b.xp - a.xp);
    const mustP = must ? cand.filter(p => must.has(p.id)) : [];
    if (must && !mustP.length) return [];
    cand = cand.slice(0, K); mustP.forEach(p => { if (!cand.includes(p)) cand.push(p); });
    const n = cand.length, st = startOf(mid), all = [st].concat(cand);
    const LR = all.map(a => all.map((b, j) => j ? Math.floor(dist(a, b) * F2.rg) + b.sd : 0));
    const LT = all.map(a => all.map(b => Math.floor(dist(a, b) * F2.tr / (sp * 100) * 60)));
    const SV = all.map((p, j) => j ? Math.floor(p.sm * F2.sv / (sp * 100) * 60) : 0);
    const out = [], idx = [], lim = MAXH * 3600, rgLim = rg + 40;
    const order = () => {
      let bR = 1e9, bS = 1e12, bO = null; const k = idx.length, used = new Array(k).fill(false), cur = [];
      const rec = (prev, r, s) => {
        if (r > bR) return;
        if (cur.length === k) { if (r < bR || s < bS) { bR = r; bS = s; bO = cur.slice(); } return; }
        for (let i = 0; i < k; i++) if (!used[i]) { const j = idx[i]; used[i] = true; cur.push(j); rec(j, r + LR[prev][j], s + LT[prev][j] + SV[j]); cur.pop(); used[i] = false; }
      };
      rec(0, 0, F2.fix); return [bO, bR, bS];
    };
    const dfs = (from, sv, sd) => {
      for (let i = from; i <= n; i++) {
        const s2 = sv + SV[i], d2 = sd + all[i].sd;
        if (F2.fix + s2 > lim || d2 > rgLim) continue;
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
  function searchAll(st, must) {
    const sb = SB(), rkLim = Math.min(D.ranks.length, sb.rk + 10), maps = D.maps.map(m => m.id);
    const k = [sb.rk, st[2], st[3], must ? [...must].join(',') : '', (F.op || []).join(',')].join('|'), C = must ? icache : cache;
    if (C.k === k) return C.R;
    let R = []; maps.forEach(m => { R = R.concat(searchMap(m, st[2], st[3], rkLim, must)); });
    C.k = k; C.R = R; return R;
  }
  const keyOf = r => r.m + ':' + r.ids.join('-');
  const okR = (r, st) => r.rk <= SB().rk && r.rng <= st[3];
  // 내 잠수함으로 갈 수 있나 → 알약들
  function reach(r, st) {
    const out = [];
    if (r.rk > SB().rk) out.push(['warn', `랭크 ${r.rk}+`]);
    if (r.rng > st[3]) out.push(['warn', `항속 −${r.rng - st[3]}`]);
    return out.length ? out : [['ok', '갈 수 있음']];
  }
  const reachHtml = (r, st) => reach(r, st).map(x => `<span class="pl ${x[0]}">${esc(x[1])}</span>`).join('');
  // 한 번 돌 때 예상 수익 (상점 판매가 × 확률 × 평균 개수)
  function valOf(ids) {
    if (!hasDr()) return null;
    let v = 0, unk = 0, any = false;
    ids.forEach(id => dropsOf(id).forEach(([it, r, a, b]) => { const I = itemOf(it); if (r == null) { unk++; return; } any = true; v += r / 100 * (a + b) / 2 * ((I && I.sell) || 0); }));
    return any ? { v, unk } : null;
  }

  /* ---------- 돈벌이 준비물 ---------- */
  function moneyRow(rt, st) {
    const set = rt.c.split('').map(c => D.pts.find(p => p.m === rt.m && p.c === c));
    const b = bestOrder(set, st[2]), need = needSpeed(b.ord, rt.h * 3600), sb = SB();
    const why = [];
    if (b.rk > sb.rk) why.push(['rk', `랭크 ${b.rk - sb.rk} 부족`]);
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
  function fixFor(needRk, needRg, needSp) {
    if (!needSp) return null;
    const sb = SB();
    for (let r = Math.max(sb.rk, needRk); r <= D.ranks.length; r++) {
      const b = RK(r); let best = null, bk = null;
      for (const c of allCombos()) {
        if (c.rk > r || c.cost > b[0] || c.s[2] + b[4] < needSp || c.s[3] + b[5] < needRg) continue;
        const ch = c.ids.reduce((n, id, i) => n + (id !== sb.pt[i]), 0), k = [ch, -(c.s[0] + c.s[1]), c.cost];
        if (!bk || k[0] < bk[0] || (k[0] === bk[0] && (k[1] < bk[1] || (k[1] === bk[1] && k[2] < bk[2])))) { best = c; bk = k; }
      }
      if (best) return { r, ids: best.ids, ch: bk[0] };
    }
    return null;
  }

  /* ---------- 글자 ---------- */
  function dur(sec) { const m = Math.round(sec / 60), h = Math.floor(m / 60); return h ? `${h}시간${m % 60 ? ' ' + (m % 60) + '분' : ''}` : `${m}분`; }
  const codeCls = c => 'c' + c[0].toLowerCase();
  const chip = c => `<span class="code ${codeCls(c)}">${esc(c)}</span>`;
  const chk = () => '';
  const mapKo = id => D.maps.find(m => m.id === id).ko;
  const subName = (s, i) => s.n || '이름 없음';
  const img = (ic, cls) => ic ? `<img class="${cls || 'ii'}" src="${ICO(ic)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.style.visibility='hidden'">` : `<i class="${cls || 'ii'} noi" aria-hidden="true"></i>`;
  const routeName = r => `<span class="rn"><span class="mk">${esc(mapKo(r.m))}</span><b>${r.ids.map(id => esc(PT[id].c)).join('→')}</b></span>`;
  const gil = v => v == null ? '<span class="muted">조사 중</span>' : `${fmt(v)}<small> 길</small>`;

  /* ---------- 미니 해도 ---------- */
  const STAR = ['', '#8fb3d9', '#6fa0d8', '#4f86d0', '#3b66c4', '#7a4fd6'];
  function chart(r, hi) {
    const st = startOf(r.m), path = [st].concat(r.ids.map(id => PT[id]));
    const box = D.pts.filter(p => p.m === r.m).concat([st]), xs = box.map(p => p.x), ys = box.map(p => p.y); // 해역 전체 기준 (항로마다 그림이 안 움직이게)
    let x0 = Math.min(...xs) - 70, x1 = Math.max(...xs) + 70, y0 = Math.min(...ys) - 70, y1 = Math.max(...ys) + 70, w = x1 - x0, h = y1 - y0;
    if (w / h < 1.6) { const nw = h * 1.6; x0 -= (nw - w) / 2; w = nw; } else { const nh = w / 1.6; y0 -= (nh - h) / 2; h = nh; }
    const R = Math.max(10, w / 44), fs = R * 1.4;
    let s = `<svg viewBox="${x0} ${y0} ${w} ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">`;
    D.pts.filter(p => p.m === r.m).forEach(p => { s += `<circle cx="${p.x}" cy="${p.y}" r="${R * .5}" fill="#fff" stroke="${STAR[p.st] || STAR[1]}" stroke-width="${R * .28}" opacity=".8"/>`; });
    s += `<polyline points="${path.map(p => p.x + ',' + p.y).join(' ')}" fill="none" stroke="#1a5fb0" stroke-width="${R * .42}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const last = path[path.length - 1];
    s += `<line x1="${last.x}" y1="${last.y}" x2="${st.x}" y2="${st.y}" stroke="#1a5fb0" stroke-width="${R * .26}" stroke-dasharray="${R * .6} ${R * .7}" opacity=".5"/>`;
    r.ids.forEach(id => { if (hi && hi.has(id)) { const p = PT[id]; s += `<circle cx="${p.x}" cy="${p.y}" r="${R * 1.9}" fill="none" stroke="#e9b100" stroke-width="${R * .4}"/>`; } });
    r.ids.forEach(id => { const p = PT[id]; s += `<circle cx="${p.x}" cy="${p.y}" r="${R * 1.15}" fill="#1a5fb0" stroke="#fff" stroke-width="${R * .28}"/><text x="${p.x}" y="${p.y + fs * .36}" font-size="${fs}" text-anchor="middle" fill="#fff">${esc(p.c)}</text>`; });
    s += `<rect x="${st.x - R}" y="${st.y - R}" width="${R * 2}" height="${R * 2}" rx="${R * .45}" fill="#221d3d" stroke="#fff" stroke-width="${R * .24}"/>`;
    return s + '</svg>';
  }
  function legsHtml(r, hi) {
    return `<ol class="legs">${r.ids.map(id => { const p = PT[id]; return `<li><span class="dot${hi && hi.has(id) ? ' tg' : ''}">${esc(p.c)}</span><span class="pn" title="${esc(p.ko)}">${esc(p.ko)}</span><span class="pr">R${p.rk}</span></li>`; }).join('')}</ol>`;
  }
  // 펼친 항로: 해도 + 지점 + 나오는 것 몇 개
  function routeEx(r, hi) {
    const its = [];
    r.ids.forEach(id => dropsOf(id).slice(0, 3).forEach(e => its.push([id, e])));
    return `<div class="rex"><div class="mini">${chart(r, hi)}</div><div>${legsHtml(r, hi)}${its.length ? `<div class="dch" style="margin-top:8px">${its.map(([id, e]) => dchip(e, PT[id].c)).join('')}</div>` : ''}</div></div>`;
  }

  /* ---------- 화면 ---------- */
  function css() {
    if (document.getElementById('jsb-css')) return;
    const st = document.createElement('style'); st.id = 'jsb-css';
    st.textContent = `
.jsb-host{background:radial-gradient(60% 50% at 0% 0%,#efe9ff,transparent 70%),radial-gradient(50% 50% at 100% 10%,#e3f1ff,transparent 70%),#f6f5f8!important}
.jsb{--ink:#221d3d;--sub:#6b6585;--line:#e7e3f3;--pri:#6d4fe0;--sea:#2a7fd4;--sea2:#1a5fb0;--ok:#16a36a;--okb:#e3f6ec;--okt:#137a4c;--warn:#c9572f;--warnb:#ffeadf;--card:#ffffffd0;--fld:#fff;--soft:#f3f1fa;--gold:#fff3d1;--goldt:#8f6500;--hov:#f7f5fd;color:var(--ink);max-width:1480px;margin:0 auto;padding:78px clamp(16px,3vw,40px) 70px;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:14px;line-height:20px;box-sizing:border-box}
.jsb *{box-sizing:border-box}
.jsb .nw{white-space:nowrap;word-break:keep-all}
.jsb .num{font-variant-numeric:tabular-nums}
.jsb .muted{color:var(--sub)}
.jsb .hd{display:flex;align-items:flex-end;justify-content:space-between;gap:12px 16px;flex-wrap:wrap;margin-bottom:16px}
.jsb h1{margin:0;font:700 50px/1 'Gowun Batang',serif;letter-spacing:-.04em;white-space:nowrap}
.jsb .hd p{margin:10px 0 0;color:var(--sub)}
.jsb .pl,.jsb .code,.jsb .bt,.jsb .seg button,.jsb .stp{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;line-height:1;white-space:nowrap;word-break:keep-all;flex:none}
.jsb .pl{height:22px;padding:0px 9px 0;border-radius:999px;font-size:11.5px;font-weight:700;background:#eef0f6;color:#555a75;gap:4px;line-height:22px}
.jsb .pl.sea{background:#e2efff;color:#1f66b8}.jsb .pl.ok{background:var(--okb);color:var(--okt)}.jsb .pl.warn{background:var(--warnb);color:var(--warn)}.jsb .pl.pri{background:#ece6ff;color:#5536c9}.jsb .pl.gold,.jsb .pl.chk{background:var(--gold);color:var(--goldt)}
.jsb .pl.chk{height:20px;padding:0px 7px 0;font-size:11px;line-height:20px}
.jsb [hidden]{display:none!important}
.jsb .pl.save{height:30px;padding:0px 13px 0;font-size:12.5px;background:#ffffffb0;border:1px solid #fff;color:var(--sub);max-width:100%;min-width:0;flex:0 1 auto;line-height:30px}
.jsb .pl.save span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.jsb .pl.save.ok{color:var(--okt)}.jsb .pl.save.warn{color:var(--warn)}
.jsb .code{height:22px;min-width:28px;padding:.5px 6px 0;border-radius:7px;font-size:11.5px;font-weight:800;background:#221d3d;color:#fff;letter-spacing:.02em;line-height:22px}
.jsb .code.cs{background:#5b6b8a}.jsb .code.cu{background:#c9572f}.jsb .code.cw{background:#2a7fd4}.jsb .code.cc{background:#6d4fe0}.jsb .code.cy{background:#16a36a}
.jsb .bt{all:unset;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;gap:5px;height:32px;padding:1px 14px 0;line-height:32px;border-radius:999px;background:var(--ink);color:#fff;font-size:12.5px;font-weight:750;cursor:pointer;white-space:nowrap;word-break:keep-all}
.jsb .bt.gh{background:var(--fld);color:var(--ink);box-shadow:inset 0 0 0 1px var(--line)}
.jsb .bt.sm{height:28px;padding:1px 11px 0;font-size:12px;line-height:28px}
.jsb .bt:focus-visible,.jsb .seg button:focus-visible,.jsb .stp:focus-visible,.jsb .rh:focus-visible,.jsb .sc:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jsb .seg{position:relative;display:inline-flex;flex-wrap:wrap;gap:3px;padding:4px;border-radius:20px;background:#ffffff90;border:1px solid #fff;box-shadow:0 10px 30px -22px #2a2a6a;max-width:100%}
.jsb .seg button{all:unset;position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-sizing:border-box;height:34px;padding:0 15px;line-height:34px;border-radius:999px;font-size:13.5px;font-weight:650;color:#4b4760;white-space:nowrap;word-break:keep-all;cursor:pointer;transition:color .25s}
.jsb .seg button.on{color:#fff}
.jsb .seg button span{font-size:13px}
.jsb .seg.sm button{height:28px;line-height:28px;padding:1px 11px 0;font-size:12px}
.jsb .sld{position:absolute;left:0;top:0;z-index:0;pointer-events:none;background:var(--ink);box-shadow:0 8px 18px -10px var(--ink);transition:transform .3s cubic-bezier(.3,.9,.3,1),width .3s cubic-bezier(.3,.9,.3,1),height .3s,opacity .2s}
.jsb .sld-go{animation:jsbSlC .3s ease}@keyframes jsbSlC{from{color:#4b4760}}
@media(prefers-reduced-motion:reduce){.jsb .sld{transition:none}.jsb .sld-go{animation:none}}
.jsb .gl{background:var(--card);border:1px solid #fff;border-radius:22px;box-shadow:0 18px 44px -30px #2a2a6a88;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
/* 부대 띠 */
.jsb .band{display:flex;align-items:center;gap:10px 14px;flex-wrap:wrap;padding:10px 12px 10px 16px;margin-bottom:14px}
.jsb .band .fcn{flex:1 1 auto;min-width:0;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jsb .band .fcn b{font-weight:800}
.jsb .band .bsw{display:flex;align-items:center;gap:10px;flex-wrap:wrap;min-width:0}
/* 잠수함 카드 */
.jsb .fleet{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:16px}
.jsb .sc{position:relative;padding:12px 12px 12px;border-radius:20px;background:var(--card);border:1px solid #fff;box-shadow:0 14px 34px -26px #2a2a6a88;cursor:pointer;transition:box-shadow .2s,transform .2s;min-width:0}
.jsb .sc:hover{transform:translateY(-1px)}
.jsb .sc.on{box-shadow:inset 0 0 0 2px var(--sea),0 16px 34px -22px var(--sea)}
.jsb .sc .top{display:flex;align-items:center;gap:8px;margin-bottom:8px;min-width:0}
.jsb .sc .no{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:26px;height:26px;flex:none;border-radius:9px;background:var(--soft);font-size:13px;font-weight:800;line-height:26px;padding-top:2px;padding-bottom:0}@media(min-resolution:1.9dppx){.jsb .sc .no{padding-top:.75px}}
.jsb .sc.on .no{background:var(--sea);color:#fff}
.jsb .sc .nm{flex:1;min-width:0;font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jsb .sc .nm.no-n{color:var(--sub);font-weight:650}
.jsb .sc .ed{all:unset;flex:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:26px;height:26px;border-radius:8px;cursor:pointer;color:var(--sub);font-size:13px;line-height:1}
.jsb .sc .ed:hover{background:var(--soft)}
.jsb .sc .ed:focus-visible{outline:2px solid var(--pri)}
.jsb .sc input.nmi{all:unset;flex:1;min-width:0;height:28px;padding:0 8px;border-radius:9px;background:var(--fld);box-shadow:inset 0 0 0 1.5px var(--pri);font-size:14px;font-weight:700}
.jsb .sc .rkr{display:flex;align-items:center;gap:6px;margin-bottom:8px}
.jsb .stp{all:unset;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:28px;height:28px;border-radius:10px;background:var(--fld);box-shadow:inset 0 0 0 1px var(--line);font-size:16px;font-weight:700;cursor:pointer;line-height:28px;padding:0px 0 0}
.jsb .stp[disabled]{opacity:.4;cursor:default}
.jsb .rkn{display:inline-flex;align-items:center;gap:1px}
.jsb .rkn small{font-size:12px;color:var(--sub);font-weight:700}
.jsb input.rki{all:unset;width:44px;font-size:20px;line-height:28px;font-weight:800;font-variant-numeric:tabular-nums;text-align:center;border-radius:8px}
.jsb input.rki:focus-visible,.jsb input.lvi:focus-visible{outline:2px solid var(--pri)}
.jsb input[type=number]{-moz-appearance:textfield;appearance:textfield}
.jsb input[type=number]::-webkit-inner-spin-button,.jsb input[type=number]::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
.jsb .sc .rkr .pl{margin-left:auto}
.jsb .parts{display:grid;gap:4px;margin-bottom:8px}
.jsb .prt{position:relative;display:flex;align-items:center;gap:8px;height:32px;padding:0 6px 0 9px;border-radius:11px;background:var(--fld);box-shadow:inset 0 0 0 1px var(--line);cursor:pointer}
.jsb .prt .sl{width:28px;font-size:11.5px;color:var(--sub);font-weight:700;white-space:nowrap;flex:none}
.jsb .prt .pn{flex:1;min-width:0;font-size:13px;font-weight:650;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis}
.jsb .prt .pn small{font-size:11px;color:var(--warn);font-weight:700;margin-left:4px}
.jsb .prt.bad{box-shadow:inset 0 0 0 1.5px var(--warn)}
.jsb .prt.dis{cursor:default}
.jsb select.ov{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px;border:0}
.jsb select.ov:disabled{cursor:default}
.jsb .prt:focus-within,.jsb .selb:focus-within{outline:2px solid var(--pri);outline-offset:1px}
.jsb select.ov option{color:#221d3d;background:#fff}
.jsb .sts{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}
.jsb .sts div{padding:5px 0 4px;border-radius:10px;background:var(--soft);text-align:center;min-width:0}
.jsb .sts i{display:block;font-style:normal;font-size:10.5px;line-height:14px;color:var(--sub);font-weight:700;white-space:nowrap}
.jsb .sts b{display:block;font-size:14px;line-height:18px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}
.jsb .sc .cap{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:8px}
.jsb .sc .cap .bt{height:24px;padding:0 9px;font-size:11.5px}
/* 탭 */
.jsb .tbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px}
.jsb .bd{padding:16px}
.jsb .bd.in{animation:jsbIn .32s cubic-bezier(.2,.8,.2,1)}
@keyframes jsbIn{from{opacity:0;transform:translateY(6px)}}
@media(prefers-reduced-motion:reduce){.jsb .bd.in{animation:none}}
.jsb .opt{display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap;margin-bottom:12px}
.jsb .opt .lbl{font-size:12px;color:var(--sub);font-weight:700;white-space:nowrap}
.jsb h3{margin:0 0 10px;font-size:15px;line-height:22px;font-weight:750;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.jsb h3 small{font-size:12px;color:var(--sub);font-weight:600}
.jsb .sm{font-size:12px;line-height:17px}
/* 표 (줄 = 격자 · 누르면 펼침) */
.jsb .tb{border-radius:16px;background:var(--fld);box-shadow:inset 0 0 0 1px var(--line);overflow:hidden}
.jsb .tr{display:grid;align-items:center;gap:10px;padding:0 14px;min-height:44px}
.jsb .tr>*{min-width:0;white-space:nowrap;word-break:keep-all}
.jsb .th{min-height:34px;font-size:11.5px;color:var(--sub);font-weight:700;background:var(--soft)}
.jsb .rw{border-top:1px solid var(--line)}
.jsb .rw.dim .rh{opacity:.5}
.jsb .rh{cursor:pointer;font-size:13px}
.jsb .rh:hover{background:var(--hov)}
.jsb .rh .ar{font-size:10px;color:var(--sub);transition:transform .25s;text-align:center}
.jsb .rw.open .rh .ar{transform:rotate(90deg)}
.jsb .ex{display:grid;grid-template-rows:0fr;transition:grid-template-rows .3s cubic-bezier(.3,.9,.3,1)}
.jsb .ex>div{overflow:hidden;min-height:0}
.jsb .rw.open .ex{grid-template-rows:1fr}
@media(prefers-reduced-motion:reduce){.jsb .ex,.jsb .rh .ar{transition:none}}
.jsb .exi{padding:4px 14px 14px}
.jsb .c-n{overflow:hidden;text-overflow:ellipsis;font-weight:700}
.jsb .c-r{text-align:right;font-variant-numeric:tabular-nums}
.jsb .c-r small{font-size:11px;color:var(--sub);font-weight:600}
.jsb .c-st{display:flex;gap:4px;justify-content:flex-start}
.jsb .tb .th .c-r{text-align:right}
.jsb .rn{display:inline-flex;align-items:center;gap:7px;min-width:0;max-width:100%}
.jsb .rn .mk{font-size:11.5px;color:var(--sub);font-weight:700;flex:none}
.jsb .rn b{font-size:14px;letter-spacing:.02em;overflow:hidden;text-overflow:ellipsis}
.jsb .ltr{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:24px;height:24px;border-radius:50%;background:var(--sea2);color:#fff;font-size:12px;font-weight:800;line-height:24px;padding:1px 0 0 1px}
.jsb .brk{display:none}
/* 나오는 아이템 칩 (아이콘 + 확률) */
.jsb .dch{display:flex;gap:4px;flex-wrap:wrap;height:26px;overflow:hidden} /* 한 줄에 다 들어가는 칩만 (반쯤 잘린 칩 없게) */
.jsb .rex .dch{height:auto}
.jsb .dc{display:inline-flex;align-items:center;gap:3px;height:26px;box-sizing:border-box;padding:0 7px 0 2px;border-radius:999px;background:var(--soft);font-size:11.5px;font-weight:700;line-height:26px;font-variant-numeric:tabular-nums;white-space:nowrap;flex:none}
.jsb .dc .t{padding-top:1.5px}.jsb .dc .n{padding-top:1.5px;font-weight:650;color:var(--ink);max-width:9.5em;overflow:hidden;text-overflow:ellipsis}.jsb .dc.nm .t{color:var(--okt)}
.jsb .dc img,.jsb .dc .noi{width:22px;height:22px;border-radius:50%;flex:none;display:block}
.jsb .dc .cd{font-size:10.5px;color:var(--sub);padding-top:1.5px}
.jsb .dc.more{padding:0.5px 8px 0;color:var(--sub)}
.jsb .ii{width:28px;height:28px;flex:none;display:block;border-radius:6px}
.jsb .noi{display:inline-block;background:var(--soft)}
/* 펼친 지점: 아이템 목록 */
.jsb .dl{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:6px}
.jsb .dl>div{display:flex;align-items:center;gap:8px;padding:6px 10px 6px 6px;border-radius:12px;background:var(--soft);min-width:0;font-size:12.5px}
.jsb .dl .n{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:650}
.jsb .dl .q{color:var(--sub);white-space:nowrap;font-variant-numeric:tabular-nums}
.jsb .dl .r{font-weight:800;white-space:nowrap;font-variant-numeric:tabular-nums;min-width:44px;text-align:right}
.jsb .exm{display:flex;gap:6px 14px;flex-wrap:wrap;font-size:12px;color:var(--sub);margin:2px 0 8px}
.jsb .exm b{color:var(--ink);font-variant-numeric:tabular-nums}
.jsb .rex{display:grid;grid-template-columns:minmax(0,320px) minmax(0,1fr);gap:12px;align-items:start}
.jsb .mini{position:relative;border-radius:12px;overflow:hidden;aspect-ratio:16/10;background:linear-gradient(160deg,#cfe6ff,#9cc6f2)}
.jsb .mini svg{display:block;width:100%;height:100%}
.jsb .mini text{font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-weight:800}
.jsb .legs{display:flex;flex-direction:column;gap:4px;margin:0;padding:0;list-style:none}
.jsb .legs li{display:flex;align-items:center;gap:8px;min-width:0;font-size:13px}
.jsb .legs .dot{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:22px;height:22px;flex:none;border-radius:50%;background:var(--sea2);color:#fff;font-size:11.5px;font-weight:800;line-height:22px;padding-top:0px;padding-bottom:0}
.jsb .legs .dot.tg{box-shadow:0 0 0 2px #e9b100}
.jsb .legs .pn{flex:1;min-width:0;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jsb .legs .pr{font-size:11.5px;color:var(--sub);white-space:nowrap;font-variant-numeric:tabular-nums}
.jsb .emp{padding:28px 16px;text-align:center;color:var(--sub);border-radius:16px;background:var(--fld);box-shadow:inset 0 0 0 1px var(--line)}
.jsb .emp b{display:block;color:var(--ink);font-size:15px;margin-bottom:6px}
.jsb .note{margin:14px 2px 0;font-size:12px;color:var(--sub);line-height:19px;padding-left:18px}
.jsb .note li{margin:2px 0}
.jsb .lead{margin:0 0 10px;font-size:12.5px;color:var(--sub)}
/* 표 모양 */
.jsb .t-sea .tr{grid-template-columns:40px minmax(150px,1.2fr) 150px 62px 66px 92px 78px minmax(0,2.2fr) 14px}
.jsb .t-mo .tr{grid-template-columns:minmax(200px,1.5fr) 150px 92px 100px 108px 124px 14px}
.jsb .unp{display:flex;align-items:center;gap:10px;margin:2px 0 14px}.jsb .unbar{flex:1;height:8px;border-radius:99px;background:#e6ebf4;overflow:hidden}.jsb .unbar i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#5aa7f0,#1f66b8);transition:width .5s ease}
.jsb .unst{display:flex;flex-direction:column;gap:6px;margin:8px 0}.jsb .unst>div{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px}
.jsb .unsea{flex-wrap:wrap;margin:0 0 10px}.jsb .unsea button small{margin-left:5px;opacity:.7;font-weight:700}.jsb .unsea button.ulk{opacity:.55}
.jsb .ung{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:6px}
.jsb .unc{display:flex;align-items:center;gap:8px;min-height:40px;padding:6px 10px;border:1px solid var(--line,#e3e6ef);border-radius:10px;background:var(--card,#fff);color:inherit;font:inherit;font-size:13px;text-align:left;cursor:pointer;transition:background .2s,border-color .2s}
.jsb .unc:hover:not(:disabled){border-color:#9cc6f2}.jsb .unc.on{background:rgba(31,102,184,.07);border-color:rgba(31,102,184,.35)}.jsb .unc.ulk{opacity:.62}.jsb .unc:disabled{cursor:default}
.jsb .unc .ck{flex:none;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:5px;border:1.5px solid #9aa3b8;font-size:12px;font-weight:900;line-height:18px;color:#fff;transition:background .2s,border-color .2s}.jsb .unc.on .ck{background:#1f66b8;border-color:#1f66b8}
.jsb .unc .ltr{flex:none;width:auto;min-width:24px;padding:1px 5px 0}.jsb .unc{flex-wrap:wrap;row-gap:4px}.jsb .unc .nm{flex:1;min-width:6.5em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}.jsb .unc .rk{flex:none;font-size:11.5px;color:var(--sub,#777);font-variant-numeric:tabular-nums}
.jsb .unc .muted{white-space:nowrap}.jsb .unact{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap}
.jsb .seav .lead{font-size:14px;margin-bottom:12px}
.jsb .seav .th{min-height:40px;font-size:13px}
.jsb .seav .rh{font-size:15px;min-height:54px}
.jsb .seav .c-n{font-size:15.5px}
.jsb .seav .ltr{width:30px;height:30px;line-height:30px;font-size:14px;padding-top:0}
.jsb .seav .dch,.jsb .seav .dc{height:30px}.jsb .seav .dc{font-size:13px;line-height:30px;padding:1px 9px 0 2px}.jsb .seav .dc .ii,.jsb .seav .dc img{width:26px;height:26px}
.jsb .seav .exm{font-size:14px;margin:4px 0 12px}
.jsb .seav .dl{grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:8px}.jsb .seav .dl>div{font-size:14.5px;padding:8px 12px 8px 8px}.jsb .seav .dl .ii{width:34px;height:34px}
@media(min-width:1101px){.jsb .seav .t-sea .tr{grid-template-columns:44px minmax(170px,1.2fr) 150px 74px 78px 104px 90px minmax(0,2.2fr) 14px}}
.jsb .t-lv .tr{grid-template-columns:minmax(200px,1.5fr) 150px 92px 96px 70px 128px 14px}
.jsb .t-it .tr{grid-template-columns:minmax(220px,1.4fr) 150px 72px 108px minmax(0,1.2fr)}
.jsb .t-pr .tr{grid-template-columns:40px minmax(190px,1.3fr) minmax(330px,2fr) 84px minmax(0,1.1fr)}.jsb .t-pr .c-no{text-align:center;font-weight:800;color:var(--sub)}.jsb .t-pr .c-sv{display:flex;flex-wrap:wrap;gap:5px;min-width:0}.jsb .sp{display:inline-flex;align-items:center;justify-content:center;gap:5px;box-sizing:border-box;height:24px;padding:0.5px 9px 0;border-radius:999px;background:#eef0f6;color:#555a75;font-size:12px;font-weight:700;line-height:24px;white-space:nowrap;word-break:keep-all}.jsb .sp i{font-style:normal;font-weight:900;opacity:.6}.jsb .sp b{font-variant-numeric:tabular-nums;font-weight:800;color:var(--ink)}.jsb .sp.t1{background:var(--okb);color:var(--okt)}.jsb .sp.t1 b{color:var(--okt)}.jsb .sp.me{box-shadow:inset 0 0 0 1.5px #7fb2ec}.jsb .svs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin:0 0 12px}.jsb .svs .sv{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:auto 1fr;grid-template-areas:'r n' 'r s';align-items:center;column-gap:10px;row-gap:3px;padding:10px 12px;border-radius:16px;background:#ffffffc0;border:1.5px solid var(--line);transition:border-color .2s,box-shadow .2s,background .2s}.jsb .svs .sv:hover{border-color:#b9c9ee}.jsb .svs .sv.on{border-color:var(--sea);background:#fff;box-shadow:0 6px 18px #2a7fd422}.jsb .svs .sv:focus-visible{outline:2px solid var(--pri);outline-offset:1px}.jsb .svs .rk{grid-area:r;font-style:normal;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding-top:0px;box-sizing:border-box;border-radius:50%;background:#eef0f6;color:#555a75;font-weight:900;font-size:14px;line-height:28px;padding-bottom:0}.jsb .svs .sv:first-child .rk{background:#ffe9a8;color:#8f6500}.jsb .svs b{grid-area:n;display:flex;align-items:center;gap:6px;font-size:15px;font-weight:900;white-space:nowrap}.jsb .svs b+.pl{grid-area:n;justify-self:end}.jsb .svs small{grid-area:s;font-size:12px;color:var(--sub);white-space:nowrap}.jsb .svs small em{font-style:normal;font-weight:800;color:var(--ink)}@media(max-width:860px){.jsb .svs{grid-template-columns:repeat(3,minmax(0,1fr))}.jsb .t-pr .c-no{display:none}}@media(max-width:520px){.jsb .svs{grid-template-columns:repeat(2,minmax(0,1fr))}}
.jsb .t-pr .c-n,.jsb .t-it .c-n{display:flex;align-items:center;gap:8px}
.jsb .t-pr .c-n span,.jsb .t-it .c-n span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.jsb .lk{all:unset;cursor:pointer;min-width:0;overflow:hidden;text-overflow:ellipsis;font-weight:700}
.jsb .lk:hover{text-decoration:underline;text-underline-offset:3px}
.jsb .lk:focus-visible{outline:2px solid var(--pri)}
.jsb .up{color:var(--warn)}.jsb .dn{color:var(--okt)}
/* 아이템 찾기 */
.jsb .srch{position:relative;max-width:520px;margin-bottom:12px}
.jsb .srch input{all:unset;box-sizing:border-box;width:100%;height:42px;padding:0 40px 0 40px;border-radius:999px;background:var(--fld);box-shadow:inset 0 0 0 1px var(--line);font-size:14px}
.jsb .srch input:focus-visible{box-shadow:inset 0 0 0 2px var(--pri)}
.jsb .srch .ic{position:absolute;left:14px;top:50%;transform:translateY(-50%);font-size:14px;pointer-events:none}
.jsb .srch .x{all:unset;position:absolute;right:8px;top:50%;transform:translateY(-50%);width:28px;height:28px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;color:var(--sub)}
.jsb .sug{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:20;padding:6px;border-radius:16px;background:#ffffffee;-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);box-shadow:0 14px 40px #2a1f5a2e,inset 0 0 0 1px var(--line);max-height:340px;overflow:auto}
.jsb .sug:empty{display:none}
.jsb .sug button{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:8px;width:100%;height:40px;padding:0 10px;border-radius:10px;cursor:pointer;font-size:13.5px;font-weight:650;white-space:nowrap}
.jsb .sug button span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
.jsb .sug button small{color:var(--sub);font-size:11.5px}
.jsb .sug button:hover,.jsb .sug button.hi{background:#f1edff}
.jsb .sug img,.jsb .sug .noi{width:26px;height:26px;border-radius:6px}
.jsb .ithd{display:flex;align-items:center;gap:10px;margin:0 0 12px;flex-wrap:wrap}
.jsb .ithd b{font-size:17px;white-space:nowrap}
.jsb .ithd img{width:40px;height:40px;border-radius:9px}
.jsb .quick{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
.jsb .quick .bt img{width:20px;height:20px;margin-left:-6px;border-radius:5px}
.jsb .sec{margin-top:16px}
/* 준비물 (예전 그대로) */
.jsb details.pw{margin-top:14px;border-radius:16px;background:var(--fld);box-shadow:inset 0 0 0 1px var(--line);overflow:hidden}
.jsb details.pw>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:8px;padding:12px 14px;font-size:14px;font-weight:750}
.jsb details.pw>summary::-webkit-details-marker{display:none}
.jsb details.pw>summary .ar{font-size:10px;color:var(--sub);transition:transform .2s;margin-left:auto}
.jsb details.pw[open]>summary .ar{transform:rotate(90deg)}
.jsb .prep details{border-top:1px solid var(--line)}
.jsb .prep summary{list-style:none;cursor:pointer;display:grid;grid-template-columns:60px 64px 86px 118px minmax(0,1fr) auto 14px;align-items:center;gap:10px;padding:9px 14px;font-size:12.5px}
.jsb .prep summary::-webkit-details-marker{display:none}
.jsb .prep summary .rn{font-size:14px;font-weight:800;letter-spacing:.02em;white-space:nowrap}
.jsb .prep summary .cl{display:flex;flex-direction:column;white-space:nowrap}
.jsb .prep summary .cl i{font-style:normal;font-size:11px;color:var(--sub)}
.jsb .prep summary .cl b{font-variant-numeric:tabular-nums}
.jsb .prep summary .cl b.lo{color:var(--warn)}
.jsb .prep summary .cds{display:flex;gap:3px;flex-wrap:nowrap;justify-content:flex-end}
.jsb .prep summary .t1{display:flex;gap:4px;flex-wrap:wrap}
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
/* 부대 장사 (market-fc.js 화면을 그대로) */
.jsb .mkhost .mkf .card{background:var(--card);border:1px solid #fff;border-radius:22px;box-shadow:0 18px 44px -30px #2a2a6a88;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.jsb .mkhost .card.msg,.jsb .mkhost>.msg{padding:26px;text-align:center;color:var(--sub);border-radius:22px;background:var(--card)}
.jsb .toast{position:fixed;left:50%;bottom:26px;z-index:120;transform:translate(-50%,20px);opacity:0;pointer-events:none;display:inline-flex;align-items:center;height:40px;box-sizing:border-box;padding:1px 18px 0;line-height:40px;border-radius:999px;background:linear-gradient(180deg,#fffffff0,#eaf3ffe0);border:1px solid #fff;box-shadow:0 10px 26px rgba(30,60,140,.2);font-size:13px;font-weight:700;white-space:nowrap;max-width:calc(100vw - 24px);overflow:hidden;text-overflow:ellipsis;transition:opacity .25s,transform .25s}
.jsb .toast.on{opacity:1;transform:translate(-50%,0)}
.jsb-dd{position:fixed;z-index:9999;overflow:auto;padding:6px;border-radius:16px;background:#ffffffee;-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);box-shadow:0 14px 40px #2a1f5a2e,inset 0 0 0 1px #e7e3f3;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;animation:jsbdd .16s ease-out}
.jsb-dd button{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:8px;width:100%;height:38px;padding:0 12px;line-height:38px;border-radius:10px;font-size:14px;font-weight:650;color:#221d3d;cursor:pointer;white-space:nowrap}
.jsb-dd button .n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}.jsb-dd button .t{font-size:12px;font-weight:700;color:#6b6585;font-variant-numeric:tabular-nums}
.jsb-dd button i{font-style:normal;color:#6d4fe0;font-weight:800}
.jsb-dd button:hover,.jsb-dd button:focus-visible{background:#f1edff}.jsb-dd button[aria-selected=true]{background:#ece6ff;color:#4b2fc4}
.jsb-dd button[disabled]{opacity:.42;cursor:default;background:none}
.jsb-dd.dk{background:#1f1d28ee;box-shadow:0 14px 40px #0008,inset 0 0 0 1px #34313f}.jsb-dd.dk button{color:#eceaf3}.jsb-dd.dk button .t{color:#a09cb0}
.jsb-dd.dk button:hover,.jsb-dd.dk button:focus-visible{background:#2c2939}.jsb-dd.dk button[aria-selected=true]{background:#2f2750;color:#c9bbff}
@keyframes jsbdd{from{opacity:0;transform:translateY(-4px)}}
@media(prefers-reduced-motion:reduce){.jsb-dd{animation:none}}
@media(max-width:1240px){.jsb .fleet{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:1100px){
.jsb .t-sea .tr{grid-template-columns:36px minmax(130px,1.2fr) 140px 56px 60px 88px 70px minmax(0,1.6fr) 14px}
.jsb .t-mo .tr,.jsb .t-lv .tr{grid-template-columns:minmax(170px,1.5fr) 140px 84px 92px 96px 118px 14px}
}
/* 좁은 화면: 표 줄 = 위 이름 + 상태 · 아래 작은 칸들 (이름표 붙임) */
@media(max-width:860px){
.jsb .tb .tr.th{display:none}
.jsb .tb .tr{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:10px 14px}
.jsb .tb .tr>*{order:3}
.jsb .tb .tr>.c-n{order:0;flex:1 0 200px} /* 항로 이름이 잘리지 않게: 자리가 모자라면 상태 알약이 아래 줄로 */
.jsb .tb .tr>.c-l{order:0;flex:none}
.jsb .tb .tr>.c-st{order:1}
.jsb .tb .tr>.brk{display:block;order:2;flex-basis:100%;height:0}
.jsb .tb .tr>.ar{display:none}
.jsb .tb .tr>[data-l]{font-size:12px;text-align:left}
.jsb .tb .tr>[data-l]::before{content:attr(data-l) ' ';color:var(--sub);font-weight:600;font-size:11px}
.jsb .tb .tr>.c-w{flex-basis:100%}
.jsb .rex{grid-template-columns:minmax(0,1fr)}
.jsb .prep summary{grid-template-columns:76px minmax(0,1fr) minmax(0,1fr) 16px;grid-template-areas:"rn rk rg ar" "st st st st" "cds cds cds cds";row-gap:6px}
.jsb .prep summary .rn{grid-area:rn}.jsb .prep summary .c1{grid-area:rk}.jsb .prep summary .c2{grid-area:rg}.jsb .prep summary .c3{display:none}.jsb .prep summary .t1{grid-area:st}.jsb .prep summary .cds{grid-area:cds;justify-content:flex-start}.jsb .prep summary .ar{grid-area:ar}
.jsb .prep .dt2{grid-template-columns:minmax(0,1fr)}
}
@media(max-width:640px){
.jsb{padding:70px 16px 60px}.jsb h1{font-size:38px}
.jsb .fleet{grid-template-columns:minmax(0,1fr)}
.jsb .bd{padding:12px}
.jsb .band{padding:10px 12px}
.jsb .band .bsw{width:100%;flex-direction:column;align-items:stretch;gap:8px}
.jsb .band .fcsw{width:100%}.jsb .band .fcsw button{flex:1}
.jsb .band .pl.save{align-self:flex-start}
.jsb .seg button{padding:0 12px;font-size:13px}
.jsb .tbar>.seg{width:100%;justify-content:space-between}
.jsb .tbar>.seg button{flex:1 1 auto;padding-left:6px;padding-right:6px}.jsb .tbar>.seg button>span{display:none}
.jsb .dl{grid-template-columns:minmax(0,1fr)}
}
@media(prefers-color-scheme:dark){
.jsb-host{background:radial-gradient(60% 50% at 0% 0%,#2a2347,transparent 70%),radial-gradient(50% 50% at 100% 10%,#1d2d3f,transparent 70%),#15141b!important}
.jsb{--ink:#eceaf3;--sub:#a09cb0;--line:#34313f;--card:#1f1d28d8;--fld:#262331;--soft:#2c2939;--okb:#173a28;--okt:#6fd3a0;--warnb:#3d2419;--warn:#f08a5d;--gold:#3a3018;--goldt:#f0c95a;--hov:#2a2736}
.jsb .gl,.jsb .sc{border-color:#34313f}
.jsb .unbar{background:#2c2939}.jsb .unc.on{background:rgba(140,194,255,.1);border-color:rgba(140,194,255,.35)}.jsb .unc.on .ck{background:#4d8fd6;border-color:#4d8fd6}
.jsb .seg{background:#1f1d2880;border-color:#34313f}.jsb .seg button{color:#c9c5d8}.jsb .seg button.on{color:#15141b}
.jsb .sld{background:#eceaf3;box-shadow:none}
.jsb .bt{background:#eceaf3;color:#15141b}.jsb .bt.gh{background:var(--fld);color:var(--ink)}
.jsb .pl{background:#302d3c;color:#c9c5d8}.jsb .pl.sea{background:#1d3550;color:#8cc2ff}.jsb .pl.pri{background:#2e2752;color:#bcaeff}
.jsb .pl.save{background:#1f1d28b0;border-color:#34313f}
.jsb .mini{background:linear-gradient(160deg,#28466a,#1b3352)}
.jsb .toast{background:#2a2734f0;border-color:#3a3650;color:var(--ink)}
.jsb select.ov option{color:#eceaf3;background:#262331}
.jsb .sug{background:#1f1d28ee}.jsb .sug button:hover,.jsb .sug button.hi{background:#2c2939}
.jsb .mkhost .mkf .card{border-color:#34313f}
}`;
    document.head.appendChild(st);
  }

  /* ---------- 위: 부대 띠 · 잠수함 4척 ---------- */
  function bandHtml() {
    const fcOk = can('market.fc');
    return `<section class="gl band" aria-label="부대"><span class="fcn">${fcText()}</span>
      <div class="bsw">${saveHtml()}</div></section>`;
  }
  function subCard(s, i) {
    const st = stats(s.rk, s.pt), b = RK(s.rk), cost = s.pt.reduce((a, id) => a + PART[id].cost, 0), on = i === F.sel, R = ro(), mx = D.ranks.length;
    const opts = k => D.parts.filter(p => p.sl === k).map(p => `<option value="${p.id}"${p.id === s.pt[k] ? ' selected' : ''}${p.rk > s.rk ? ' disabled' : ''}>${esc(p.ko)} (${p.c}${p.rk > s.rk ? ` · R${p.rk}` : ''})</option>`).join('');
    const nm = editI === i && !R
      ? `<input class="nmi" data-f="nm${i}" data-nm="${i}" maxlength="20" value="${esc(s.n)}" placeholder="이름 없음" aria-label="${i + 1}번 잠수함 이름" autocomplete="off" spellcheck="false">`
      : `<span class="nm${s.n ? '' : ' no-n'}" title="${esc(subName(s))}">${esc(subName(s))}</span>${R ? '' : `<button type="button" class="ed" data-a="ed" data-i="${i}" data-f="ed${i}" aria-label="${i + 1}번 이름 고치기">✎</button>`}`;
    return `<article class="sc${on ? ' on' : ''}" data-pick="${i}" tabindex="0" aria-label="${i + 1}번 잠수함${on ? ' · 기준' : ''}" aria-pressed="${on}">
      <div class="top"><span class="no">${i + 1}</span>${nm}</div>
      <div class="rkr"><button type="button" class="stp" data-a="rk-" data-i="${i}" data-f="rkm${i}" aria-label="${i + 1}번 랭크 내리기"${R || s.rk <= 1 ? ' disabled' : ''}>−</button><span class="rkn"><small>R</small><input class="rki" data-f="rk${i}" data-rk="${i}" type="number" inputmode="numeric" min="1" max="${mx}" value="${s.rk}" aria-label="${i + 1}번 랭크"${R ? ' disabled' : ''}></span><button type="button" class="stp" data-a="rk+" data-i="${i}" data-f="rkp${i}" aria-label="${i + 1}번 랭크 올리기"${R || s.rk >= mx ? ' disabled' : ''}>+</button><span class="pl ${cost > b[0] ? 'warn' : 'sea'} num">용량 ${cost}/${b[0]}</span></div>
      <div class="parts">${[0, 1, 2, 3].map(k => { const p = PART[s.pt[k]]; return `<label class="prt${p.rk > s.rk ? ' bad' : ''}${R ? ' dis' : ''}"><span class="sl">${SLOT[k]}</span><span class="pn" title="${esc(p.ko)}">${esc(p.ko)}${p.rk > s.rk ? `<small>R${p.rk}부터</small>` : ''}</span>${chip(p.c)}<select class="ov" data-f="pt${i}-${k}" data-i="${i}" data-pt="${k}" aria-label="${i + 1}번 ${SLOT[k]} 부품"${R ? ' disabled' : ''}>${opts(k)}</select></label>`; }).join('')}</div>
      <div class="sts">${STAT.map((n, k) => `<div><i>${n}</i><b>${st[k]}</b></div>`).join('')}</div>
    </article>`;
  }

  /* ---------- 🗺️ 해역 정보 ---------- */
  function dchip(e, code, nm) {
    const I = itemOf(e[0]) || {};
    return `<span class="dc${nm ? ' nm' : ''}" title="${esc((I.ko || '#' + e[0]) + ' · ' + (e[1] == null ? '확률 모름' : e[1] < 0.1 ? '0.1% 미만' : e[1] + '%'))}">${img(I.ic)}${code ? `<span class="cd">${esc(code)}</span>` : ''}${nm && I.ko ? `<span class="n">${esc(I.ko)}</span>` : ''}<span class="t">${rate(e[1])}</span></span>`;
  }
  function dropsCell(id, n) {
    if (!DR) return '<span class="pl">불러오는 중…</span>';
    const L = dropsOf(id); if (!L.length) return '<span class="pl gold">조사 중</span>';
    return `<div class="dch">${L.slice(0, n).map(e => dchip(e, '', 1)).join('')}${L.length > n ? `<span class="dc more">+${L.length - n}</span>` : ''}</div>`;
  }
  function dropList(id) {
    const L = dropsOf(id);
    if (!L.length) return `<p class="sm muted" style="margin:0">${DR ? '이 지점에서 나오는 아이템은 조사 중이에요.' : '불러오는 중…'}</p>`;
    return `<div class="dl">${L.map(([it, r, a, b]) => { const I = itemOf(it) || {}; return `<div>${img(I.ic)}<span class="n" title="${esc(I.ko || '')}">${I.mb ? `<button type="button" class="lk" data-a="mk" data-id="${it}" data-n="${esc(I.ko || '')}" title="장터 시세 보기">${esc(I.ko || '#' + it)}</button>` : esc(I.ko || '#' + it)}</span><span class="q">×${a === b ? a : a + '~' + b}</span><span class="r">${rate(r)}</span></div>`; }).join('')}</div>`;
  }
  function seaHtml(st) {
    if (!D.maps.some(m => m.id === U.sea)) U.sea = D.maps[0].id;
    const pts = D.pts.filter(p => p.m === U.sea).sort((a, b) => a.c.length - b.c.length || a.c.localeCompare(b.c)), sb = SB();
    const rows = pts.map(p => {
      const o = evalOrder([p], st[2]), r = { rk: p.rk, rng: o.rng }, dim = p.rk > sb.rk || o.rng > st[3], open = U.open === p.id;
      const un = p.u && PT[p.u] ? `<span>${esc(PT[p.u].c + ' ' + PT[p.u].ko)} 을(를) 돌면 확률로 열림 ${chk(D.chk.unlock)}</span>` : '';
      return `<div class="rw${dim ? ' dim' : ''}${open ? ' open' : ''}" data-row="p${p.id}">
        <div class="tr rh" data-x="p${p.id}" role="button" tabindex="0" aria-expanded="${open}"><span class="c-l"><span class="ltr">${esc(p.c)}</span></span><span class="c-n" title="${esc(p.ko)}">${esc(p.ko)}</span><span class="c-st">${dim ? reachHtml(r, st) : ''}</span><i class="brk"></i>
          <span class="c-r num" data-l="랭크">R${p.rk}</span><span class="c-r num" data-l="항속">${o.rng}</span><span class="c-r num" data-l="시간">${dur(o.sec)}</span><span class="c-r num" data-l="경험치">${fmt(p.xp)}</span><span class="c-w">${dropsCell(p.id, 3)}</span><span class="ar" aria-hidden="true">▶</span></div>
        <div class="ex"><div><div class="exi"><div class="exm"><span>탐사 <b>${p.sm}분</b></span><span>탐사 거리 <b>${p.sd}</b></span><span>등급 <b>${'★'.repeat(p.st || 1)}</b></span>${un}</div>${dropList(p.id)}</div></div></div></div>`;
    }).join('');
    // 「필요 탐사」 숫자는 게임 데이터에 없어서 갈 수 있는지는 랭크 · 항속으로 봐요
    return `<div class="seav"><div class="opt"><div class="seg" role="tablist" aria-label="해역">${D.maps.map(m => `<button type="button" role="tab" data-a="sea" data-v="${m.id}" data-f="sea${m.id}" aria-selected="${U.sea === m.id}" class="${U.sea === m.id ? 'on' : ''}">${esc(m.ko)}</button>`).join('')}</div></div>
      <p class="lead">${sb.rk ? `<b>${F.sel + 1}번 · ${esc(subName(sb))}</b> 기준 · ` : ''}시간 = 이 지점만 다녀올 때 (12시간 고정 포함) · 필요 항속 = 이 지점만 갈 때 · 흐린 줄은 지금 못 가요 · 줄을 누르면 나오는 아이템 전부</p>
      <div class="tb t-sea"><div class="tr th"><span>칸</span><span>지점</span><span>내 잠수함</span><span class="c-r">필요 랭크</span><span class="c-r">필요 항속</span><span class="c-r">걸리는 시간</span><span class="c-r">경험치</span><span>나오는 아이템 · 확률</span><span></span></div>${rows}</div></div>`;
  }

  /* ---------- 🧭 루트 ---------- */
  let rOpen = null;
  function rrow(key, cells, ex, dim) {
    const open = rOpen === key;
    return `<div class="rw${dim ? ' dim' : ''}${open ? ' open' : ''}" data-row="${esc(key)}"><div class="tr rh" data-x="${esc(key)}" role="button" tabindex="0" aria-expanded="${open}">${cells}<span class="ar" aria-hidden="true">▶</span></div><div class="ex"><div><div class="exi">${ex}</div></div></div></div>`;
  }
  const capSeg = () => `<span class="lbl">시간 상한</span><div class="seg sm" role="group" aria-label="시간 상한">${CAPS.map(h => `<button type="button" data-a="cap" data-v="${h}" data-f="cap${h}" aria-pressed="${U.cap === h}" class="${U.cap === h ? 'on' : ''}">${h}시간</button>`).join('')}</div>`;
  function moHtml(st) {
    const lim = U.cap * 3600, seen = new Set(), list = [];
    const mrows = D.money.map(rt => moneyRow(rt, st));
    mrows.forEach(x => { const k = keyOf(x.r); if (seen.has(k)) return; seen.add(k); list.push({ r: x.r, cur: 1 }); });
    if (hasDr()) {
      const R = searchAll(st).filter(r => r.sec <= lim).map(r => ({ r, v: valOf(r.ids) })).filter(x => x.v);
      R.sort((a, b) => b.v.v * 86400 / b.r.sec - a.v.v * 86400 / a.r.sec);
      const ok = R.filter(x => okR(x.r, st)).slice(0, 12), no = R.filter(x => !okR(x.r, st)).slice(0, 4);
      ok.concat(no).forEach(x => { const k = keyOf(x.r); if (seen.has(k)) return; seen.add(k); list.push({ r: x.r }); });
    }
    const rows = list.filter(x => x.cur || x.r.sec <= lim).map(x => { const v = valOf(x.r.ids); return Object.assign(x, { v: v ? v.v : null, unk: v ? v.unk : 0, day: v ? v.v * 86400 / x.r.sec : null, ok: okR(x.r, st) }); });
    const val = (a, b, f) => (b[f] == null) - (a[f] == null) || (b[f] || 0) - (a[f] || 0);
    rows.sort((a, b) => (b.ok - a.ok) || (U.sort === 'time' ? a.r.sec - b.r.sec : U.sort === 'run' ? val(a, b, 'v') : val(a, b, 'day')) || (b.r.ids.length / b.r.sec - a.r.ids.length / a.r.sec));
    const body = rows.length ? rows.map(x => rrow('m' + keyOf(x.r), `<span class="c-n">${routeName(x.r)}${x.cur ? ' <span class="pl gold" title="많이 쓰는 돈벌이 항로 (확인 필요)">많이 쓰는 항로</span>' : ''}</span><span class="c-st">${reachHtml(x.r, st)}</span><i class="brk"></i>
      <span class="c-r num" data-l="시간">${dur(x.r.sec)}</span><span class="c-r num" data-l="1회">${gil(x.v)}</span><span class="c-r num" data-l="하루">${gil(x.day)}</span><span class="c-r num" data-l="필요">R${x.r.rk} · 항속 ${x.r.rng}</span>`, routeEx(x.r), !x.ok)).join('')
      : `<div class="emp" style="border-radius:0;box-shadow:none"><b>${U.cap}시간 안에 도는 항로가 없어요</b>시간 상한을 늘려 보세요.</div>`;
    return `<div class="opt">${capSeg()}<span class="lbl">정렬</span><div class="seg sm" role="group" aria-label="정렬">${SORTS.map(([k, t]) => `<button type="button" data-a="sort" data-v="${k}" data-f="sort-${k}" aria-pressed="${U.sort === k}" class="${U.sort === k ? 'on' : ''}">${t}</button>`).join('')}</div></div>
      <p class="lead">수익 = 상점 판매가 × 확률 × 평균 개수 (장터 시세 아님) · 하루 = 돌아오자마자 다시 보낼 때${hasDr() ? '' : ' · 확률 자료가 아직 없어서 수익은 비워 뒀어요'}</p>
      <div class="tb t-mo"><div class="tr th"><span>항로</span><span>내 잠수함</span><span class="brk"></span><span class="c-r">시간</span><span class="c-r">1회 수익</span><span class="c-r">하루 수익</span><span class="c-r">필요</span><span></span></div>${body}</div>
      <details class="pw"${U.prep ? ' open' : ''} data-pw="1"><summary>🔧 돈벌이 항로에 필요한 부품 ${chk(D.chk.money)}<span class="ar" aria-hidden="true">▶</span></summary>${prepHtml(mrows, st)}</details>`;
  }
  function lvHtml(st) {
    const mx = D.ranks.length, sb = SB(), from = Math.min(mx, Math.max(1, U.lvFrom || sb.rk)), to = Math.min(mx, Math.max(1, U.lvTo || Math.min(mx, from + 10)));
    let need = 0; for (let r = from; r < to; r++) need += RK(r)[1];
    const lim = U.cap * 3600, R = searchAll(st).filter(r => r.sec <= lim);
    const ok = R.filter(r => okR(r, st)).map(r => ({ r, n: need > 0 ? Math.ceil(need / r.xp) : 0 }));
    ok.sort((a, b) => a.n * a.r.sec - b.n * b.r.sec || b.r.xp - a.r.xp);
    const top = ok.slice(0, 10), best = top[0] ? top[0].r.xp : 0;
    const no = R.filter(r => !okR(r, st) && r.xp / r.sec > (best && top[0] ? best / top[0].r.sec : 0)).sort((a, b) => b.xp / b.sec - a.xp / a.sec).slice(0, 3).map(r => ({ r, n: need > 0 ? Math.ceil(need / r.xp) : 0 }));
    const days = x => { const d = x.n * x.r.sec / 86400; return d < 10 ? (Math.round(d * 10) / 10) : Math.round(d); };
    const per = r => { const v = r.xp / RK(from)[1]; return v >= 10 ? Math.round(v) : (Math.round(v * 100) / 100); };
    const body = top.concat(no).map(x => rrow('l' + keyOf(x.r), `<span class="c-n">${routeName(x.r)}</span><span class="c-st">${reachHtml(x.r, st)}</span><i class="brk"></i>
      <span class="c-r num" data-l="시간">${dur(x.r.sec)}</span><span class="c-r num" data-l="1회">${fmt(x.r.xp)}</span><span class="c-r num" data-l="랭크/회">${per(x.r)}</span><span class="c-r num" data-l="목표까지">${need > 0 ? `${x.n}회 · 약 ${days(x)}일` : '—'}</span>`, routeEx(x.r), !okR(x.r, st))).join('');
    return `<div class="opt"><span class="lbl">지금 랭크</span><span class="rkn"><small>R</small><input class="rki lvi" data-f="lvFrom" data-lv="lvFrom" type="number" inputmode="numeric" min="1" max="${mx}" value="${from}" aria-label="지금 랭크"></span><span class="lbl">목표 랭크</span><span class="rkn"><small>R</small><input class="rki lvi" data-f="lvTo" data-lv="lvTo" type="number" inputmode="numeric" min="1" max="${mx}" value="${to}" aria-label="목표 랭크"></span><span class="pl pri num">필요 경험치 ${fmt(need)}</span>${capSeg()}</div>
      <p class="lead">지금 항로를 계속 돌 때 · 랭크/회 = R${from}에서 한 번에 오르는 랭크 · 경험치는 보너스 없는 기본값 ${chk(D.chk.bonus)}</p>
      ${need <= 0 ? '<div class="emp"><b>목표 랭크를 지금보다 높게 넣어 주세요</b></div>' : `<div class="tb t-lv"><div class="tr th"><span>항로</span><span>내 잠수함</span><span class="brk"></span><span class="c-r">시간</span><span class="c-r">1회 경험치</span><span class="c-r">랭크/회</span><span class="c-r">목표까지</span><span></span></div>${body || `<div class="emp" style="border-radius:0;box-shadow:none"><b>${U.cap}시간 안에 갈 수 있는 항로가 없어요</b></div>`}</div>`}`;
  }
  // 찾을 수 있는 아이템: 확률 자료가 있으면 그 아이템 전부 · 없으면 예전 「특정 아이템」 묶음
  let IDX = null;
  function itIndex() {
    if (IDX && IDX.dr === hasDr()) return IDX.L;
    let L;
    if (hasDr()) L = Object.keys(IT).filter(id => DR.items[id]).map(id => { const I = DR.items[id]; return { key: 'i' + id, id: +id, ko: I.ko, ic: I.ic, pts: IT[id] }; });
    else L = D.items.map((it, i) => ({ key: 'g' + i, ko: it.ko, ic: it.ic, chk: 1, pts: it.at.map(([m, c]) => [D.pts.find(p => p.m === m && p.c === c).id, null, 0, 0]) }));
    L.forEach(x => { x.k = skey(x.ko); x.c = choKey(x.k); });
    IDX = { dr: hasDr(), L }; return L;
  }
  function itFind(q) {
    const k = skey(q); if (!k) return [];
    const cho = /^[ㄱ-ㅎ]+$/.test(k);
    return itIndex().filter(x => cho ? x.c.includes(k) : x.k.includes(k)).sort((a, b) => (a.k.indexOf(k) - b.k.indexOf(k)) || b.pts.length - a.pts.length || a.ko.length - b.ko.length).slice(0, 10);
  }
  let itQ = '';
  const sugHtml = L => L.map((x, i) => `<button type="button" data-a="it" data-v="${x.key}" class="${i ? '' : 'hi'}">${img(x.ic)}<span>${esc(x.ko)}</span><small>${x.pts.length}곳</small></button>`).join('');
  function itHtml(st) {
    const L = itIndex(), cur = L.find(x => x.key === U.it);
    const quick = (hasDr() ? D.salvage.map(s => L.find(x => x.id === s[0])).filter(Boolean).slice(4, 8) : L.slice(0, 4));
    let out = `<div class="srch"><span class="ic" aria-hidden="true">🔍</span><input type="search" data-f="itq" data-itq="1" placeholder="아이템 이름 · 초성으로 찾기 (예: 침몰선, ㅊㅁㅅ)" value="${esc(itQ)}" autocomplete="off" enterkeyhint="search" aria-label="아이템 찾기"><button type="button" class="x" data-a="itx" aria-label="지우기"${itQ || cur ? '' : ' hidden'}>✕</button><div class="sug" role="listbox"></div></div>
      ${quick.length ? `<div class="quick">${quick.map(x => `<button type="button" class="bt ${cur && cur.key === x.key ? '' : 'gh'} sm" data-a="it" data-v="${x.key}" data-f="q${x.key}">${img(x.ic, '')}${esc(x.ko)}</button>`).join('')}</div>` : ''}`;
    if (!cur) return out + `<div class="emp"><b>찾을 아이템을 골라 주세요</b>${hasDr() ? `아이템 ${L.length}가지 · 나오는 지점과 확률을 보여 드려요` : '지점별 확률 자료는 조사 중이에요'}</div>`;
    const tg = new Set(cur.pts.map(p => p[0])), sb = SB();
    out += `<div class="ithd">${img(cur.ic)}<b>${esc(cur.ko)}</b><span class="pl sea">나오는 지점 ${tg.size}곳</span>${cur.chk ? chk(D.chk.items) : ''}${cur.id && itemOf(cur.id) && itemOf(cur.id).mb ? `<button type="button" class="bt gh sm" data-a="mk" data-id="${cur.id}" data-n="${esc(cur.ko)}">📈 장터 시세</button>` : ''}</div>`;
    // 추천 항로: 이 아이템이 나오는 지점들을 시간 상한 안에서 묶어 한 번에 많이 (해역마다 조합 → 기대 개수 · 하루 기준)
    const lim = U.cap * 3600, rmap = new Map(cur.pts.map(e => [e[0], e[1] || 0]));
    const pick = [], seenK = new Set(), add = (x, t) => { if (x && !seenK.has(keyOf(x.r))) { seenK.add(keyOf(x.r)); pick.push([x, t]); } };
    const plans = [];
    [...new Set(cur.pts.map(e => PT[e[0]].m))].forEach(m => {
      const cand = cur.pts.map(e => PT[e[0]]).filter(p => p.m === m && p.rk <= sb.rk && isOpen(p)).sort((a, b) => (rmap.get(b.id) - rmap.get(a.id)) || a.rk - b.rk).slice(0, 8);
      const n = cand.length;
      for (let mask = 1; mask < (1 << n); mask++) {
        const set = cand.filter((_, k) => mask & (1 << k)); if (set.length > 5) continue;
        const o = bestOrder(set, st[2]); if (!o || o.rng > st[3]) continue;
        const ev = set.reduce((a, p) => a + rmap.get(p.id), 0) / 100;
        plans.push({ ev, day: ev * 86400 / o.sec, r: { m, ids: o.ord.map(p => p.id), sec: o.sec, rng: o.rng, xp: o.xp, rk: o.rk } });
      }
    });
    const inW = plans.filter(x => x.r.sec <= lim), best = (L2, f) => L2.reduce((a, x) => (!a || f(x) > f(a) ? x : a), null);
    add(best(inW, x => x.ev * 1e6 - x.r.sec / 3600), `${U.cap}시간 안 가장 많이`);
    add(best(inW, x => x.day * 1e6 - x.r.sec / 3600), '하루 기준 가장 많이');
    add(best(plans, x => -x.r.sec), '가장 빨리');
    const evTxt = v => v >= 1 ? `약 ${Math.round(v * 10) / 10}개` : `${Math.round(v * 100)}%`;
    out += `<div class="opt">${capSeg()}</div><h3>추천 항로 <small>${F.sel + 1}번 기준 · 나오는 지점을 ${U.cap}시간 안에서 묶었어요 · 금색 = 이 아이템이 나오는 지점</small></h3>`;
    out += pick.length ? `<div class="tb t-mo"><div class="tr th"><span>항로</span><span>내 잠수함</span><span class="brk"></span><span class="c-r">시간</span><span class="c-r">한 번에</span><span class="c-r">하루면</span><span class="c-r">필요</span><span></span></div>${pick.map(([x, t]) => { const r = x.r;
        return rrow('i' + keyOf(r), `<span class="c-n">${routeName(r)} <span class="pl ok">${esc(t)}</span></span><span class="c-st">${reachHtml(r, st)}</span><i class="brk"></i><span class="c-r num" data-l="시간">${dur(r.sec)}</span><span class="c-r num" data-l="한 번에"><b>${evTxt(x.ev)}</b></span><span class="c-r num" data-l="하루면">${evTxt(x.day)}</span><span class="c-r num" data-l="필요">R${r.rk} · 항속 ${r.rng}</span>`, routeEx(r, tg), !okR(r, st)); }).join('')}</div>
      <p class="lead" style="margin-top:6px">한 번에 = 한 번 다녀올 때 나올 것으로 기대되는 개수 (지점별 확률을 더한 값) · 하루면 = 24시간 동안 계속 돌 때</p>`
      : `<div class="emp"><b>지금 갈 수 있는 항로가 없어요</b>아래 지점 중 랭크 · 항속이 모자란 곳을 확인해 주세요.</div>`;
    // 나오는 지점
    const prow = cur.pts.map(([pid, r]) => { const p = PT[pid], o = evalOrder([p], st[2]), rr = { rk: p.rk, rng: o.rng }; return { p, r, o, rr, ok: okR(rr, st) }; })
      .sort((a, b) => (b.ok - a.ok) || ((b.r || 0) - (a.r || 0)) || a.p.rk - b.p.rk);
    out += `<h3 class="sec">나오는 지점 <small>확률 = 그 지점에 들렀을 때 이 아이템이 나올 확률</small></h3>
      <div class="tb t-it"><div class="tr th"><span>지점</span><span>내 잠수함</span><span class="c-r">확률</span><span class="c-r">얼마나 자주</span><span>같이 나오는 것</span></div>${prow.map(x => `<div class="rw${x.ok ? '' : ' dim'}"><div class="tr rh" style="cursor:default"><span class="c-n"><span class="ltr">${esc(x.p.c)}</span><span title="${esc(mapKo(x.p.m) + ' ' + x.p.ko)}"><small class="muted">${esc(mapKo(x.p.m))}</small> ${esc(x.p.ko)}</span></span><span class="c-st">${reachHtml(x.rr, st)}</span><i class="brk"></i>
        <span class="c-r num" data-l="확률"><b>${rate(x.r)}</b></span><span class="c-r num">${once(x.r) ? `약 ${once(x.r)}번에 하나` : '—'}</span><span class="c-w"><div class="dch">${dropsOf(x.p.id).filter(e => e[0] !== cur.id).slice(0, 5).map(e => dchip(e)).join('') || '<span class="muted sm">—</span>'}</div></span></div></div>`).join('')}</div>`;
    return out;
  }

  /* ---------- 🔓 해금 루트: 열린 지점 체크 → 다시 돌 곳 · 그 항로 ---------- */
  // p.u = 이 지점이 열리려면 먼저 돌아야 하는 지점 · 새 지점은 확률로 열려서, 앞 지점을 여러 번 돌아야 할 수도 있음
  // 체크 = 게임 항로 목록에 「열려 있는」 지점 (가 봤다고 다음 지점이 열린 게 아님)
  const EXP = () => new Set(F.op || []);
  const kids = id => D.pts.filter(p => p.u === id);
  function setExp(id, on) {
    const E = EXP();
    if (on) { let p = PT[id]; while (p && !E.has(p.id)) { E.add(p.id); p = p.u ? PT[p.u] : null; } } // 열려 있으면 앞 지점도 열린 것
    else { const go = x => { E.delete(x); kids(x).forEach(k => { if (E.has(k.id)) go(k.id); }); }; go(id); }
    F.op = [...E].sort((a, b) => a - b);
  }
  const shut = (id, E) => kids(id).filter(k => !E.has(k.id)); // 이 지점을 돌면 열릴 수 있는 곳
  const seaOpen = (m, E) => D.pts.some(p => p.m === m && E.has(p.id)) || (m === D.maps[0].id);
  function unRoute(m, st, E) {
    const sb = SB(), front = D.pts.filter(p => p.m === m && E.has(p.id) && shut(p.id, E).length);
    const sc = p => { const k = shut(p.id, E); return k.length + (k.some(x => x.m !== p.m) ? 3 : 0); };
    const cand = front.filter(p => p.rk <= sb.rk).sort((a, b) => sc(b) - sc(a) || a.rk - b.rk).slice(0, 7);
    const L = [], n = cand.length;
    for (let mask = 1; mask < (1 << n); mask++) {
      const set = cand.filter((_, i) => mask & (1 << i)); if (set.length > 5) continue;
      const o = bestOrder(set, st[2]); if (!o || o.rng > st[3]) continue;
      L.push({ v: set.reduce((a, p) => a + sc(p), 0), r: { m, ids: o.ord.map(p => p.id), sec: o.sec, rng: o.rng, xp: o.xp, rk: o.rk } });
    }
    L.sort((a, b) => b.v - a.v || a.r.sec - b.r.sec);
    // 서로 다른 지점을 도는 항로 3개까지 (앞 항로에 다 들어 있는 조합은 뺌)
    const pick = []; L.forEach(x => { if (pick.length < 3 && !pick.some(y => x.r.ids.every(id => y.r.ids.includes(id)))) pick.push(x); });
    return { front, best: pick[0] || null, list: pick };
  }
  function unHtml(st) {
    const E = EXP(), sb = SB(), R = ro();
    const seas = D.maps.map(m => { const P = D.pts.filter(p => p.m === m.id); return { m, P, n: P.filter(p => E.has(p.id)).length, open: seaOpen(m.id, E) }; });
    const sea = U.unSea && seas.find(x => x.m.id === U.unSea && x.open) ? U.unSea : (seas.slice().reverse().find(x => x.open) || seas[0]).m.id;
    const rows = seas.filter(x => x.open).map(x => Object.assign(unRoute(x.m.id, st, E), { x })).filter(o => o.front.length);
    const tg = new Set(rows.flatMap(o => o.front.map(p => p.id)));
    const newSea = r => { const out = []; r.ids.forEach(id => shut(id, E).forEach(k => { if (k.m !== PT[id].m) out.push(mapKo(k.m)); })); return out; };
    const can = r => r.ids.reduce((a, id) => a + shut(id, E).length, 0);
    const good = rows.filter(o => o.best).flatMap(o => o.list).sort((a, b) => b.v - a.v || a.r.sec - b.r.sec);
    const stuck = rows.filter(o => !o.best).map(o => { const lo = o.front.reduce((a, p) => (!a || p.rk < a.rk ? p : a), null); return { o, lo }; });
    const total = D.pts.length, done = E.size;
    let out = `<p class="lead">게임 항로 목록에 <b>열려 있는 지점</b>을 체크해 주세요 · 새 지점은 확률로 열려서, 열릴 때까지 앞 지점을 다시 돌아야 할 수 있어요 · ${F.sel + 1}번 잠수함(R${sb.rk}) 기준 · 체크는 ${SM === 'fc' ? '부대에 같이' : SM === 'user' ? '내 계정에' : '이 브라우저에'} 저장돼요 ${chk(D.chk.unlock)}</p>`;
    out += `<div class="unp"><div class="unbar"><i style="width:${(done / total * 100).toFixed(1)}%"></i></div><span class="pl sea">열린 곳 ${done} / ${total}</span></div>`;
    out += `<h3>다시 돌 항로 <small>금색 = 돌면 다음 지점이 열릴 수 있는 곳</small></h3>`;
    if (good.length) out += `<div class="tb t-lv t-un"><div class="tr th"><span>항로</span><span>내 잠수함</span><span class="brk"></span><span class="c-r">시간</span><span class="c-r">다시 도는 곳</span><span class="c-r">열릴 수 있는 곳</span><span class="c-r">해역</span></div>${good.map(o => { const r = o.r, ns = newSea(r);
        return rrow('u' + keyOf(r), `<span class="c-n">${routeName(r)}</span><span class="c-st">${reachHtml(r, st)}</span><i class="brk"></i><span class="c-r num" data-l="시간">${dur(r.sec)}</span><span class="c-r num" data-l="다시 도는 곳">${r.ids.length}곳</span><span class="c-r num" data-l="열릴 수 있는 곳">${can(r)}곳</span><span class="c-r" data-l="해역">${ns.length ? `<span class="pl gold">🗺️ ${esc(ns[0])}</span>` : `<span class="muted sm">—</span>`}</span>`, routeEx(r, tg), !okR(r, st)); }).join('')}</div>`;
    else if (!stuck.length) out += `<div class="emp"><b>${done ? '모든 지점이 다 열렸어요 🎉' : '열린 지점을 먼저 체크해 주세요'}</b>${done ? '이제 「💰 길」이나 「⬆️ 레벨업」 항로를 돌면 돼요.' : '게임에서 잠수함 항로를 고를 때 보이는 지점을 아래에서 체크하면 돼요.'}</div>`;
    if (stuck.length) out += `<div class="unst">${stuck.map(({ o, lo }) => `<div><span class="pl warn">🔒 ${esc(o.x.m.ko)}</span><span>다시 돌 지점 <b>${esc(lo.c)} ${esc(lo.ko)}</b> 은 랭크 <b>R${lo.rk}</b> 부터 갈 수 있어요 · 지금 R${sb.rk}</span></div>`).join('')}</div>`;
    const inR = new Set(good.flatMap(o => o.r.ids)), far = rows.flatMap(o => o.front).filter(p => !inR.has(p.id) && p.rk <= sb.rk).map(p => ({ p, need: evalOrder([p], st[2]).rng }));
    if (far.length) out += `<div class="unst"><div><span class="pl warn">항속 부족</span><span>${far.map(x => `<b>${esc(x.p.c)}</b> ${esc(x.p.ko)} (항속 ${x.need})`).join(' · ')} · 지금 ${F.sel + 1}번 항속 <b>${st[3]}</b> — 「⬆️ 레벨업」이나 부품을 바꾸면 갈 수 있어요</span></div></div>`;
    out += `<h3 class="sec">열린 지점 체크 <small>체크하면 그 앞 지점도 같이 체크돼요</small></h3>`;
    out += `<div class="seg sm unsea" role="tablist" aria-label="해역">${seas.map(x => `<button type="button" role="tab" data-a="unsea" data-v="${x.m.id}" aria-selected="${x.m.id === sea}" class="${x.m.id === sea ? 'on' : ''}${x.open ? '' : ' ulk'}"${x.open ? '' : ' title="앞 해역 마지막 지점에서 열려요"'}>${x.open ? '' : '🔒 '}${esc(x.m.ko)}<small>${x.n}/${x.P.length}</small></button>`).join('')}</div>`;
    const S = seas.find(x => x.m.id === sea);
    out += `<div class="ung">${S.P.map(p => { const e = E.has(p.id), pre = p.u && PT[p.u], sh = shut(p.id, E), ns = kids(p.id).filter(k => k.m !== p.m), nxt = !e && (!pre || E.has(pre.id));
      const why = e ? (sh.length ? `<span class="pl gold">돌면 「${sh.map(k => esc(k.c)).join('·')}」 열림</span>` : '<span class="pl ok">열림</span>') : nxt ? `<span class="pl sea">「${esc(pre ? pre.c : '')}」 돌면 열려요</span>` : `<span class="muted sm">「${esc(pre.c)}」 열린 뒤</span>`;
      return `<button type="button" class="unc${e ? ' on' : ''}${e || nxt ? '' : ' ulk'}" data-a="unp" data-v="${p.id}" aria-pressed="${e}"${R ? ' disabled' : ''}><span class="ck" aria-hidden="true">${e ? '✓' : ''}</span><span class="ltr">${esc(p.c)}</span><span class="nm" title="${esc(p.ko)}">${esc(p.ko)}</span><span class="rk">R${p.rk}</span>${why}${ns.length ? `<span class="pl sea">🗺️ ${esc(mapKo(ns[0].m))} 열림</span>` : ''}</button>`; }).join('')}</div>`;
    if (!R) out += `<div class="unact"><button type="button" class="bt gh sm" data-a="unall" data-v="${sea}">이 해역 전부 열림</button><button type="button" class="bt gh sm" data-a="unnone" data-v="${sea}">이 해역 체크 지우기</button></div>`;
    return out;
  }
  function routeHtml(st) {
    if (!can('sub.route')) return `<div class="emp"><b>루트를 볼 권한이 없어요</b>관리자에게 「잠수함 · 루트 추천」 권한을 받아 주세요.</div>`;
    const body = U.goal === 'lv' ? lvHtml(st) : U.goal === 'it' ? itHtml(st) : U.goal === 'un' ? unHtml(st) : moHtml(st);
    return `<div class="opt"><div class="seg" role="tablist" aria-label="목적">${GOALS.map(g => `<button type="button" role="tab" data-a="goal" data-v="${g[0]}" data-f="goal-${g[0]}" aria-selected="${U.goal === g[0]}" class="${U.goal === g[0] ? 'on' : ''}"><span aria-hidden="true">${g[1]}</span>${g[2]}</button>`).join('')}</div></div>${body}`;
  }
  // 준비물 (예전 그대로 · 고른 잠수함 기준)
  function partLine(id, i, chg) { const p = PART[id]; return `<li${chg ? ' class="chg"' : ''}><span class="sl">${SLOT[i]}</span><span class="pn" title="${esc(p.ko)}">${chg ? '→ ' : ''}${esc(p.ko)}</span>${chip(p.c)}</li>`; }
  function whereHtml(ids) {
    const ds = [...new Set(ids.map(id => PART[id].dr))].filter(d => D.drafts[d]);
    return ds.map(d => { const x = D.drafts[d]; return `<li style="display:block"><b class="nw">「${esc(x.ko)}」</b> <span class="muted">설계도 재료 ${x.req.map(q => `${esc(q[0])} ${q[1]}`).join(' · ')}</span></li>`; }).join('');
  }
  function prepHtml(rows, st) {
    const sb = SB();
    return `<div class="prep">${rows.map(x => {
      const ok = !x.why.length, rec = x.rt.rec[x.rt.rec.length - 1], recIds = rec ? rec[1].map((c, i) => partBy(c, i).id) : null;
      const rkLo = x.r.rk > sb.rk, rgLo = x.r.rng > st[3];
      return `<details data-f="prep-${x.rt.k}"${U.prep === x.rt.k ? ' open' : ''} data-open="${x.rt.k}"><summary>
        <span class="rn">${x.rt.c.split('').join('·')}</span>
        <span class="cl c1"><i>필요 랭크</i><b class="${rkLo ? 'lo' : ''}">R${x.r.rk}</b></span>
        <span class="cl c2"><i>필요 항속</i><b class="${rgLo ? 'lo' : ''}">${x.r.rng}<span class="muted" style="font-weight:600"> / ${st[3]}</span></b></span>
        <span class="cl c3"><i>${x.rt.h}시간에 맞추려면</i><b class="${x.need && x.need > st[2] ? 'lo' : ''}">${x.need ? `속도 ${x.need}` : '—'}<span class="muted" style="font-weight:600"> / ${st[2]}</span></b></span>
        <span class="t1">${ok ? `<span class="pl ok">지금 가능 · ${dur(x.r.sec)}</span>` : x.why.map(y => `<span class="pl warn">${esc(y[1])}</span>`).join('')}</span>
        <span class="cds">${rec ? rec[1].map(chip).join('') : '<span class="pl">추천 조합 없음</span>'}</span>
        <span class="ar" aria-hidden="true">▶</span></summary>
        <div class="dt2">
          <div class="box"><h5>추천 부품 ${rec ? `<span class="pl num">R${rec[0]} 예</span>` : ''}${chk(D.chk.money)}</h5>${rec ? `<ul>${recIds.map((id, i) => partLine(id, i)).join('')}</ul>${x.rt.rec.length > 1 ? `<p class="sm muted" style="margin:6px 0 0">다른 예: ${x.rt.rec.slice(0, -1).map(q => `R${q[0]} ${q[1].join('')}`).join(' · ')}</p>` : ''}` : '<p class="sm muted" style="margin:0">많이 쓰는 조합을 확인하지 못했어요. 오른쪽 「바꿀 것」을 참고해 주세요.</p>'}</div>
          <div class="box"><h5>지금 부품에서 바꿀 것</h5>${ok ? `<p class="sm" style="margin:0">지금 부품으로 갈 수 있어요 · 항속 여유 ${st[3] - x.r.rng} · 속도 여유 ${x.need ? st[2] - x.need : 0}</p>` : x.fix ? `<p class="sm" style="margin:0 0 6px">${x.fix.r > sb.rk ? `<b>R${x.fix.r}</b>이 되면 ` : ''}${x.fix.ch ? `부품 ${x.fix.ch}칸을 바꾸면` : '지금 부품 그대로'} 항속 ${x.r.rng} · 속도 ${x.need} 이상이 돼요</p><ul>${x.fix.ids.map((id, i) => id !== sb.pt[i] ? partLine(id, i, 1) : '').join('')}</ul>` : '<p class="sm" style="margin:0">어떤 조합으로도 이 시간 안에는 어려워요</p>'}</div>
          <div class="box" style="grid-column:1/-1"><h5>부품 구하는 곳</h5><p class="sm muted" style="margin:0 0 6px">부대 공방에서 만들어요 · 설계도를 먼저 익혀야 해요</p><ul>${whereHtml((x.fix ? x.fix.ids : []).concat(recIds || []))}</ul></div>
        </div></details>`;
    }).join('')}</div>`;
  }

  /* ---------- 📈 시세 (장터 코드 · 서버 설정을 빌려 씀 · 열 때만 · 5분 보관) ---------- */
  const PRICE_API = 'https://universalis.app/api/v2', PTTL = 5 * 60e3;
  const PRC = new Map(); // 서버|템 → { t, min, chg }
  let srv = null, prState = { k: '', st: '', msg: '' }, mkP = null;
  function mk() {
    if (window.JamMarket) return Promise.resolve(window.JamMarket);
    return mkP || (mkP = new Promise((ok, no) => {
      const s = document.createElement('script'); s.src = BASE + 'market.js?v=' + VER;
      s.onload = () => window.JamMarket ? ok(window.JamMarket) : no(new Error('장터 코드를 못 받았어요'));
      s.onerror = () => { mkP = null; no(new Error('장터 코드를 못 받았어요')); }; document.head.appendChild(s);
    }));
  }
  async function srvOf() {
    let meta = null; try { const M = await mk(); meta = await M.loadMeta(); } catch (e) {}
    const S = ((meta && meta.servers) || []).filter(x => x.key !== 'dc').map(x => x.name), dc = (meta && meta.dc) || '한국', u = AU() && window.JamAuth.user;
    let me = u && u.server || '';
    if (!me) { try { const k = String((JSON.parse(localStorage.getItem('jamkeon.mkt.set') || '{}') || {}).server || ''); const x = ((meta && meta.servers) || []).find(y => String(y.key) === k && k !== 'dc'); if (x) me = x.name; } catch (e) {} }
    return { q: dc, dc, me, list: S.length ? S : ['카벙클', '초코보', '모그리', '톤베리', '펜리르'] };
  }
  const med = a => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  // 데이터센터 한 번에 물어서 매물을 서버별로 나눔 → 서버마다 최저가 · 싼 순서
  async function fetchPrices(q, ids) {
    const sq = encodeURIComponent(q);
    for (let i = 0; i < ids.length; i += 100) {
      const part = ids.slice(i, i + 100), j = part.join(',');
      const [cur, hist] = await Promise.all([
        fetch(`${PRICE_API}/${sq}/${j}?listings=80&entries=0&fields=itemID,items.listings.pricePerUnit,items.listings.worldName,listings.pricePerUnit,listings.worldName`).then(r => r.status === 404 ? {} : r.ok ? r.json() : Promise.reject(new Error('시세 서버 응답 ' + r.status))),
        fetch(`${PRICE_API}/history/${sq}/${j}?entriesWithin=${9 * 86400}&entriesToReturn=999`).then(r => r.ok ? r.json() : {}).catch(() => ({}))
      ]);
      const it = part.length === 1 ? { [part[0]]: cur } : (cur.items || {}), hi = part.length === 1 ? { [part[0]]: hist } : (hist.items || {}), now = Date.now() / 1000;
      part.forEach(id => {
        const L = (it[id] && it[id].listings) || [], E = (hi[id] && hi[id].entries) || [], by = new Map();
        L.forEach(l => { if (!l.worldName || !l.pricePerUnit) return; const v = by.get(l.worldName); if (v == null || l.pricePerUnit < v) by.set(l.worldName, l.pricePerUnit); });
        const ws = [...by].sort((a, b) => a[1] - b[1]);
        const a = med(E.filter(e => e.timestamp >= now - 2 * 86400).map(e => e.pricePerUnit)), b = med(E.filter(e => e.timestamp <= now - 6 * 86400 && e.timestamp >= now - 8 * 86400).map(e => e.pricePerUnit));
        PRC.set(q + '|' + id, { t: Date.now(), ws, chg: a && b ? (a - b) / b * 100 : null });
      });
    }
  }
  function priceList() {
    if (U.pc === 'part') return D.parts.slice().sort((a, b) => a.sl - b.sl || a.rk - b.rk).map(p => ({ id: p.it, ko: p.ko, ic: p.ic, sell: null, mb: 1, from: `부대 공방 · ${D.drafts[p.dr] ? esc(D.drafts[p.dr].ko.replace(/^잠수함 설계도:\s*/, '설계도 ')) : '설계도'}` }));
    const where = id => { const L = (IT && IT[id]) || []; if (!L.length) return '<span class="muted">조사 중</span>'; const by = new Map(); L.forEach(([pid]) => { const p = PT[pid]; if (!by.has(p.m)) by.set(p.m, []); by.get(p.m).push(p.c); });
      const [m, cs] = [...by][0], n = L.length - Math.min(3, cs.length); return `${esc(mapKo(m))} ${cs.slice(0, 3).join('·')}${n > 0 ? ` <span class="muted">외 ${n}곳</span>` : ''}`; };
    if (hasDr()) return Object.keys(DR.items).filter(id => IT[id]).map(id => { const I = DR.items[id]; return { id: +id, ko: I.ko, ic: I.ic, sell: I.sell || 0, mb: I.mb, from: where(id) }; }).sort((a, b) => (b.mb ? 1 : 0) - (a.mb ? 1 : 0) || b.sell - a.sell || a.ko.localeCompare(b.ko, 'ko'));
    return D.salvage.map(s => ({ id: s[0], ko: s[1], ic: s[3], sell: s[2], mb: 1, from: '<span class="muted">조사 중</span>' }));
  }
  // 얻는 아이템이 나오는 해역 (해역 번호 목록)
  const seasOf = id => { const L = (IT && IT[id]) || [], o = new Set(); L.forEach(([pid]) => { if (PT[pid]) o.add(PT[pid].m); }); return o; };
  function priceRows() {
    let L = priceList();
    if (U.pc === 'drop' && U.psea && IT) L = L.filter(x => seasOf(x.id).has(U.psea));
    return L;
  }
  let prMore = 60; // 표는 60줄씩 그림 (시세는 고른 목록 전체를 받아 두고 순위를 매김)
  function loadPrices() {
    if (U.tab !== 'price') return;
    const L = priceRows().filter(x => x.mb).map(x => x.id);
    (srv ? Promise.resolve(srv) : srvOf().then(s => (srv = s))).then(s => {
      const k = s.q + '|' + U.pc + '|' + (U.psea || 0), need = L.filter(id => { const c = PRC.get(s.q + '|' + id); return !c || Date.now() - c.t > PTTL; });
      if (!need.length) { if (prState.k !== k || prState.st !== 'ok') { prState = { k, st: 'ok' }; render(); } return; }
      if (prState.k === k && (prState.st === 'load' || (prState.st === 'err' && Date.now() - prState.at < 60e3))) return; // 실패하면 1분 동안은 다시 안 물음
      prState = { k, st: 'load' }; render();
      fetchPrices(s.q, need).then(() => { if (prState.k === k) prState.st = 'ok'; }, e => { if (prState.k === k) { prState.st = 'err'; prState.msg = e.message; prState.at = Date.now(); } }).then(() => { if (U.tab === 'price') render(); });
    });
  }
  function priceHtml() {
    const q = srv && srv.q, loading = prState.st === 'load', me = srv && srv.me;
    const pr = id => q && PRC.get(q + '|' + id);
    const top = x => { const p = x.mb && pr(x.id); return p && p.ws.length ? p.ws[0][1] : 0; };
    let ALL = priceRows().map(x => Object.assign({}, x, { p: x.mb ? pr(x.id) : null }));
    // 서버 순위: 고른 목록에서 「제일 싼 서버」가 된 횟수
    const cnt = new Map(); (srv ? srv.list : []).forEach(n => cnt.set(n, 0));
    ALL.forEach(x => { if (x.p && x.p.ws.length) cnt.set(x.p.ws[0][0], (cnt.get(x.p.ws[0][0]) || 0) + 1); });
    const SR = [...cnt].sort((a, b) => b[1] - a[1]);
    if (U.psv && !cnt.has(U.psv)) U.psv = '';
    if (U.psv) ALL = ALL.filter(x => x.p && x.p.ws.length && x.p.ws[0][0] === U.psv);
    ALL.sort((a, b) => top(b) - top(a) || (b.mb ? 1 : 0) - (a.mb ? 1 : 0) || a.ko.localeCompare(b.ko, 'ko'));
    const L = ALL.slice(0, prMore);
    const svStrip = `<div class="svs" role="group" aria-label="서버 순위">${SR.map(([n, c], i) => `<button type="button" class="sv${U.psv === n ? ' on' : ''}" data-a="psv" data-v="${esc(n)}" data-f="psv-${esc(n)}" aria-pressed="${U.psv === n}"><i class="rk">${i + 1}</i><b>${esc(n)}</b>${n === me ? '<span class="pl sea">내 서버</span>' : ''}<small>제일 싼 것 <em>${fmt(c)}</em>개</small></button>`).join('')}</div>`;
    const chip = ([w, v], k) => `<span class="sp${k === 0 ? ' t1' : ''}${w === me ? ' me' : ''}"><i>${k + 1}</i>${esc(w)}<b>${fmt(v)}</b></span>`;
    const rows = L.map((x, n) => {
      const p = x.p;
      const rank = !x.mb ? '<span class="muted">거래 불가</span>' : p ? (p.ws.length ? p.ws.slice(0, 3).map(chip).join('') : '<span class="muted">매물 없음</span>') : loading ? '<span class="muted">…</span>' : '<span class="muted">—</span>';
      const chg = p && p.chg != null ? `<span class="${p.chg > 0 ? 'up' : 'dn'}">${p.chg > 0 ? '▲' : '▼'} ${Math.abs(Math.round(p.chg))}%</span>` : '<span class="muted">—</span>';
      return `<div class="rw"><div class="tr rh" style="cursor:default"><span class="c-no num">${top(x) ? n + 1 : ''}</span><span class="c-n">${img(x.ic)}${x.mb ? `<button type="button" class="lk" data-a="mk" data-id="${x.id}" data-n="${esc(x.ko)}" title="${esc(x.ko)} · 장터 시세 보기">${esc(x.ko)}</button>` : `<span title="${esc(x.ko)}">${esc(x.ko)}</span>`}</span><i class="brk"></i>
        <span class="c-sv" data-l="서버 순위">${rank}</span><span class="c-r num" data-l="1주 전 대비">${chg}</span><span data-l="나오는 곳" style="overflow:hidden;text-overflow:ellipsis">${x.from}</span></div></div>`;
    }).join('');
    const seaSeg = U.pc === 'drop' && IT ? `<div class="seg sm" role="tablist" aria-label="해역">${[[0, '모든 해역']].concat(D.maps.map(m => [m.id, m.ko])).map(([k, t]) => `<button type="button" role="tab" data-a="psea" data-v="${k}" data-f="psea-${k}" aria-selected="${(U.psea || 0) === k}" class="${(U.psea || 0) === k ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>` : '';
    return `<div class="tbar" style="margin-bottom:12px"><div class="seg sm" role="tablist" aria-label="시세 종류">${[['part', '잠수함 부품'], ['drop', '잠수함으로 얻는 아이템']].map(([k, t]) => `<button type="button" role="tab" data-a="pc" data-v="${k}" data-f="pc-${k}" aria-selected="${U.pc === k}" class="${U.pc === k ? 'on' : ''}">${t}</button>`).join('')}</div>${seaSeg}</div>
      <p class="lead">${prState.st === 'err' ? `<span class="up">시세를 못 받았어요 · ${esc(prState.msg || '')}</span> · ` : loading ? '시세 받는 중… · ' : ''}${esc(srv ? srv.dc : '한국')} 서버 전체 장터 최저가 · 서버를 누르면 그 서버가 제일 싼 것만 · 위에서부터 비싼 순 · 1주 전 대비 = 최근 이틀 판매가와 1주 전 판매가 비교 · 이름을 누르면 장터 시세 검색${U.pc === 'drop' && !hasDr() ? ' · 다른 아이템은 조사 중' : ''}</p>
      ${svStrip}
      <div class="tb t-pr"><div class="tr th"><span class="c-no">순위</span><span>아이템</span><span>서버 순위 (최저가)</span><span class="c-r">1주 전 대비</span><span>나오는 곳</span></div>${rows || '<div class="msg">고른 서버가 제일 싼 아이템이 없어요</div>'}</div>${ALL.length > L.length ? `<div style="text-align:center;margin-top:12px"><button type="button" class="bt gh" data-a="prmore" data-f="prmore">더 보기 · ${fmt(ALL.length - L.length)}개 남음</button></div>` : ''}`;
  }
  function openItem(id, n) {
    mk().then(M => { M.go('price', { id: +id, n: n || '' }); if (window.JamHub) window.JamHub.show('market'); }).catch(e => toast(e.message));
  }

  /* ---------- 🛒 부대 장사 (market-fc.js 화면) ---------- */
  function mountFc(el) {
    el.innerHTML = '<div class="msg">부대 장사 여는 중…</div>';
    mk().then(M => M.loadMeta().catch(() => null).then(() => M.mod('fc'))).then(FC => {
      if (!el.isConnected) return;
      FC.mount(el, Object.assign({}, window.JamMarket, { toast, go: (k, d) => { window.JamMarket.go(k, d); if (window.JamHub) window.JamHub.show('market'); } }));
    }).catch(e => { if (el.isConnected) el.innerHTML = `<div class="msg">부대 장사 화면을 못 받았어요 · ${esc(e.message)}</div>`; });
  }

  /* ---------- 그리기 ---------- */
  let lastHtml = '';
  function render(anim) {
    if (!root || !D) return;
    U.mode = 'sub'; // 부대 장사는 장터 「🏠 우리 부대」 탭에서 (잠수함 페이지에는 없음)
    if ((U.tab === 'route' && !can('sub.route')) || (U.tab === 'make' && !can('sub.make'))) U.tab = 'sea';
    const f = document.activeElement && root.contains(document.activeElement) ? document.activeElement.dataset.f : null;
    const ss = f && document.activeElement.selectionStart != null ? [document.activeElement.selectionStart, document.activeElement.selectionEnd] : null;
    const y = host ? host.scrollTop : 0, sy = scrollY;
    let main;
    if (U.mode === 'fc') main = '<div class="mkhost"></div>';
    else {
      const sb = SB(), st = stats(sb.rk, sb.pt);
      const body = U.tab === 'route' ? routeHtml(st) : U.tab === 'price' ? priceHtml() : U.tab === 'make' ? '<div class="mkh"></div>' : seaHtml(st);
      const mk = U.tab === 'make'; // 제작 탭: 잠수함 4척 기준이 아니라서 카드를 접음
      main = `${mk ? '' : `<div class="fleet" role="group" aria-label="잠수함 4척">${F.subs.map(subCard).join('')}</div>`}
        <div class="tbar"><div class="seg" role="tablist" aria-label="잠수함 탭">${TABS.map(t => `<button type="button" role="tab" data-a="tab" data-tab="${t[0]}" data-f="tab-${t[0]}" aria-selected="${U.tab === t[0]}" class="${U.tab === t[0] ? 'on' : ''}"><span aria-hidden="true">${t[1]}</span>${t[2]}</button>`).join('')}</div>
        ${mk ? '' : `<span class="pl pri nw">🚢 ${F.sel + 1}번 · ${esc(subName(sb))} 기준 · R${sb.rk}</span>`}</div>
        <section class="gl bd" data-tab="${U.tab}">${body}</section>
        `;
    }
    const html = `<div class="hd"><div><h1>잠수함</h1><p>${U.tab === 'make' ? '만들 부품을 정하고, 재료를 부대원끼리 나눠 맡아요.' : '부대 잠수함 4척을 넣으면 해역 정보 · 루트 · 시세를 그 잠수함 기준으로 보여 드려요.'}</p></div></div>${U.tab === 'make' ? '' : bandHtml()}${main}<div class="toast" role="status" aria-live="polite"></div>`;
    if (!anim && html === lastHtml) return; lastHtml = html; root.innerHTML = html;
    slide(root, '.seg', 'button.on');
    if (host) host.scrollTop = y; if (scrollY !== sy) scrollTo(0, sy);
    if (U.tab === 'make') mountMake(root.querySelector('.mkh')); else if (window.JamSubMake) window.JamSubMake.unmount();
    if (U.mode === 'fc') mountFc(root.querySelector('.mkhost'));
    if (f) { const e = root.querySelector(`[data-f="${f}"]`); if (e) { try { e.focus({ preventScroll: true }); if (ss && e.setSelectionRange) e.setSelectionRange(ss[0], ss[1]); } catch (x) {} } }
    if (anim) { const bd = root.querySelector('.bd'); if (bd) { bd.classList.remove('in'); void bd.offsetWidth; bd.classList.add('in'); } }
    if (U.mode === 'sub' && U.tab === 'price') loadPrices();
  }
  /* 잠수함 제작 (sub-make.js · 탭을 처음 열 때 받음) */
  let smP = null;
  const GAL = () => window.JamGathAlarm || null;
  function mountMake(el) {
    if (!el) return;
    if (window.JamSubMake) return window.JamSubMake.mount(el, MAPI);
    el.innerHTML = '<p class="msg">잠수함 제작 화면을 받는 중이에요</p>';
    (smP || (smP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './sub-make.js?v=' + VER; s.onload = ok; s.onerror = () => { smP = null; no(new Error('새로고침해 주세요')); }; document.head.appendChild(s); })))
      .then(() => { const e = root && root.querySelector('.mkh'); if (e && U.tab === 'make') window.JamSubMake.mount(e, MAPI); }, e => { if (el.isConnected) el.innerHTML = `<p class="msg">잠수함 제작 화면을 못 받았어요 · ${esc(e.message)}</p>`; });
  }
  const MAPI = {
    icon: i => ICO(i), toast: t => toast(t),
    // 재료마다 제일 싼 서버와 값
    price: async ids => { if (!srv) srv = await srvOf(); const need = ids.filter(i => { const p = PRC.get(srv.q + '|' + i); return !p || Date.now() - p.t > PTTL; }); if (need.length) await fetchPrices(srv.q, need); const m = new Map(); ids.forEach(i => { const p = PRC.get(srv.q + '|' + i); if (p && p.ws.length) m.set(i, p.ws[0]); }); return m; },
    alarm: { load: () => GAL() ? Promise.resolve() : window.JamHub && window.JamHub.gathAlarm ? window.JamHub.gathAlarm() : Promise.reject(new Error('알람 없음')), has: id => !!(GAL() && GAL().get(id)), toggle: ({ n, Z }) => MAPI.alarm.load().then(() => GAL().toggle(n, Z)) }
  };
  function toast(t) { const el = root && root.querySelector('.toast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }
  const setF = (fn, anim) => { if (ro()) { toast('보기만 가능해요 · 부대 잠수함을 고칠 권한이 없어요'); return; } fn(); saveFleet(); render(anim); };
  const setU = (fn, anim) => { fn(); saveU(); render(anim); };

  /* ---------- 입력 ---------- */
  function toggleRow(x) {
    const rw = root.querySelector(`.rw[data-row="${CSS.escape(x)}"]`); if (!rw) return;
    const on = !rw.classList.contains('open');
    rw.parentElement.querySelectorAll(':scope>.rw.open').forEach(r => { if (r !== rw) { r.classList.remove('open'); const h = r.querySelector('.rh'); if (h) h.setAttribute('aria-expanded', 'false'); } });
    rw.classList.toggle('open', on); rw.querySelector('.rh').setAttribute('aria-expanded', String(on));
    if (x[0] === 'p' && /^p\d+$/.test(x)) { U.open = on ? +x.slice(1) : null; saveU(); } else rOpen = on ? x : null;
    lastHtml = ''; // 다음 그리기에서 펼친 상태를 다시 반영
  }
  const inMake = e => !!(e.target.closest && e.target.closest('.mkh')); // 잠수함 제작 표 안은 sub-make.js 가 따로 처리
  function onClick(e) { if (inMake(e)) return;
    const t = e.target;
    const b = t.closest('[data-a]');
    if (b && root.contains(b)) {
      const a = b.dataset.a, v = b.dataset.v, i = +b.dataset.i;
      if (b.disabled) return;
      if (a === 'mode') return setU(() => { U.mode = b.dataset.mode; }, true);
      if (a === 'tab') return setU(() => { U.tab = b.dataset.tab; }, true);
      if (a === 'rk-' || a === 'rk+') return setF(() => { const s = F.subs[i]; s.rk = Math.min(D.ranks.length, Math.max(1, s.rk + (a === 'rk+' ? 1 : -1))); });
      if (a === 'ed') { if (ro()) return; editI = i; render(); const n = root.querySelector(`[data-nm="${i}"]`); if (n) { n.focus(); n.select(); } return; }
      if (a === 'sea') return setU(() => { U.sea = +v; U.open = null; });
      if (a === 'goal') return setU(() => { U.goal = v; rOpen = null; }, true);
      if (a === 'unsea') return setU(() => { U.unSea = +v; });
      if (a === 'unp') { if (ro()) return; const id = +v; return setF(() => setExp(id, !EXP().has(id))); }
      if (a === 'unall' || a === 'unnone') { if (ro()) return; const m = +v; return setF(() => { D.pts.filter(p => p.m === m).forEach(p => { if (a === 'unall') setExp(p.id, true); else if (EXP().has(p.id)) setExp(p.id, false); }); }); }
      if (a === 'cap') return setU(() => { U.cap = +v; });
      if (a === 'sort') return setU(() => { U.sort = v; });
      if (a === 'pc') { prMore = 60; return setU(() => { U.pc = v; U.psv = ''; }); }
      if (a === 'psea') { prMore = 60; return setU(() => { U.psea = +v || 0; U.psv = ''; }); }
      if (a === 'psv') { prMore = 60; return setU(() => { U.psv = U.psv === v ? '' : v; }); }
      if (a === 'prmore') { prMore += 60; return render(true); }
      if (a === 'it') { itQ = ''; return setU(() => { U.it = v; rOpen = null; }); }
      if (a === 'itx') { itQ = ''; return setU(() => { U.it = null; }); }
      if (a === 'mk') return openItem(b.dataset.id, b.dataset.n);
      return;
    }
    const rh = t.closest('[data-x]'); if (rh && root.contains(rh)) { if (t.closest('a,button,input,select')) return; return toggleRow(rh.dataset.x); }
    const sc = t.closest('[data-pick]');
    if (sc && root.contains(sc) && !t.closest('button,input,select,label')) {
      const i = +sc.dataset.pick; if (i === F.sel) return;
      F.sel = i; if (!ro()) saveFleet(); render(true);
    }
  }
  function onChange(e) { if (inMake(e)) return;
    const t = e.target, f = t.dataset && t.dataset.f; if (!f) return;
    if (t.dataset.pt != null) return setF(() => { F.subs[+t.dataset.i].pt[+t.dataset.pt] = +t.value; });
    if (t.dataset.rk != null || t.dataset.lv) { clearTimeout(inT); apply(t); }
  }
  function apply(t) {
    const n = Math.round(+t.value); if (!(n >= 1)) return;
    if (t.dataset.lv) return setU(() => { U[t.dataset.lv] = Math.min(D.ranks.length, n); });
    setF(() => { const s = F.subs[+t.dataset.rk]; s.rk = Math.min(D.ranks.length, n); });
  }
  function onInput(e) { if (inMake(e)) return;
    const t = e.target;
    if (t.dataset && t.dataset.itq) { itQ = t.value; const s = root.querySelector('.sug'); if (s) s.innerHTML = sugHtml(itFind(itQ)); const x = root.querySelector('.srch .x'); if (x) x.hidden = !itQ && !U.it; return; }
    if (t.dataset && (t.dataset.rk != null || t.dataset.lv)) { clearTimeout(inT); inT = setTimeout(() => { if (t.value !== '') apply(t); }, 600); }
  }
  function commitName(inp, keep) {
    const i = +inp.dataset.nm; editI = -1;
    if (keep && !ro()) { const n = cleanName(inp.value); if (n !== F.subs[i].n) { F.subs[i].n = n; saveFleet(); } }
    render();
  }
  function onKey(e) { if (inMake(e)) return;
    const t = e.target;
    if (t.dataset && t.dataset.nm != null) { if (e.key === 'Enter') { e.preventDefault(); commitName(t, true); } else if (e.key === 'Escape') { e.preventDefault(); commitName(t, false); } return; }
    if (t.dataset && t.dataset.itq) {
      const s = root.querySelector('.sug'), it = s ? [...s.querySelectorAll('button')] : [], i = it.findIndex(x => x.classList.contains('hi'));
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && it.length) { e.preventDefault(); it.forEach(x => x.classList.remove('hi')); const n = it[(i + (e.key === 'ArrowDown' ? 1 : -1) + it.length) % it.length]; n.classList.add('hi'); n.scrollIntoView({ block: 'nearest' }); }
      else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); const h = it[i] || it[0]; if (h) h.click(); }
      else if (e.key === 'Escape' && s) s.innerHTML = '';
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && t.matches && (t.matches('[data-x]') || t.matches('[data-pick]'))) { e.preventDefault(); if (t.matches('[data-x]')) toggleRow(t.dataset.x); else t.click(); return; }
    const s = t.closest && t.closest('select.ov'); if (s && !s.disabled && ['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); ddOpen(s); }
  }
  function onFocusOut(e) { if (inMake(e)) return; const t = e.target; if (t.dataset && t.dataset.nm != null) { const i = +t.dataset.nm; setTimeout(() => { if (editI === i && root) commitName(t, true); }, 0); }
    if (t.dataset && t.dataset.itq) setTimeout(() => { const s = root && root.querySelector('.sug'); if (s && !s.contains(document.activeElement)) s.innerHTML = ''; }, 150); }
  function onToggle(e) { const d = e.target; if (d.tagName !== 'DETAILS') return; if (d.dataset.pw) { U.prep = d.open ? '*' : null; saveU(); } else if (d.dataset.open) { U.prep = d.open ? d.dataset.open : '*'; saveU(); } lastHtml = ''; }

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
  addEventListener('resize', () => { if (ddM) { ddM.remove(); ddM = null; ddSel = null; } if (root) slide(root, '.seg', 'button.on'); });
  addEventListener('scroll', e => { if (ddM && !ddM.contains(e.target)) { ddM.remove(); ddM = null; ddSel = null; } }, true);

  /* ---------- 붙이기 ---------- */
  function onDown(e) { if (inMake(e)) return; const s = e.target.closest('select.ov'); if (s && !s.disabled) { e.preventDefault(); if (ddSel !== s) ddOpen(s); } }
  function mount(el, o) {
    o = o || {}; css(); host = el; lastHtml = '';
    if (o.goal && GOALS.some(g => g[0] === o.goal)) { U.tab = 'route'; U.goal = o.goal; }
    el.innerHTML = '<div class="jsb"><div class="emp" style="margin-top:20px"><b>잠수함 자료 불러오는 중…</b></div></div>';
    root = el.querySelector('.jsb');
    root.addEventListener('click', onClick); root.addEventListener('change', onChange); root.addEventListener('input', onInput);
    root.addEventListener('keydown', onKey); root.addEventListener('mousedown', onDown); root.addEventListener('focusout', onFocusOut); root.addEventListener('toggle', onToggle, true);
    data().then(() => {
      if (!(root && host === el)) return;
      if (!F) F = cleanF(loadFleet());
      render(true); if (!pulled) pull(); openAt();
      drops().then(() => { IDX = null; if (root && host === el) render(); });
    }).catch(e => { if (root) root.innerHTML = `<div class="emp" style="margin-top:20px"><b>잠수함 자료를 못 받았어요</b>${esc(e.message)} — 새로고침 해 주세요.</div>`; });
  }
  // 통합검색 등에서 바로 올 때 (약속: hub.js 의 JamHub.open)
  function openAt() {
    const o = window.JamOpenAt; if (!o || o.k !== 'sub' || !root || !D || !F) return; window.JamOpenAt = null;
    if (o.tab) U.tab = o.tab; const p = o.pt && D.pts.find(x => x.id === +o.pt); if (p) { U.tab = 'sea'; U.sea = p.m; U.open = p.id; }
    lastHtml = ''; render(true); if (p) setTimeout(() => { const e = root && root.querySelector(`[data-row="p${p.id}"]`); if (e) window.JamHub.flash(e); }, 80);
  }
  addEventListener('jam:openat', openAt);
  function unmount() {
    if (window.JamSubMake) window.JamSubMake.unmount();
    clearTimeout(inT);
    if (root) { root.removeEventListener('click', onClick); root.removeEventListener('change', onChange); root.removeEventListener('input', onInput); root.removeEventListener('keydown', onKey); root.removeEventListener('mousedown', onDown); root.removeEventListener('focusout', onFocusOut); root.removeEventListener('toggle', onToggle, true); }
    root = null; host = null;
  }
  addEventListener('jam:auth', () => { if (root && D && F) { pulled = false; fcInfo = null; fcKnown = false; srv = null; pull(); } });

  window.JamSub = { mount, unmount };
})();
