/* review-deep.js — 「🔬 심화 피드백」 (📈 공대 발전노트 안의 두 번째 보기)
 *   여러 날 같은 곳에서 막힐 때: 그 벽 구간만 떼어 우리 트라이 기록으로 다시 세고(사망 시각 · 원인 · 화염구 같은 핵심 점검),
 *   deep-data.js 에 적은 택틱(초 단위 흐름 · 롤별 자리 · 무늬별 자리)과 함께 페이지 + PPT 로 보여 줌.
 *   레이드를 늘릴 때는 deep-data.js 에 존 하나만 더 적으면 됨. 화면에는 이름을 쓰지 않음(롤만). */
(() => {
  const VER = 1, LS = 'jamkeon.deep.v' + VER;
  // 판마다 계산 방식(타임라인 · 채점)을 바꾸면 올림 → 브라우저에 저장된 예전 계산을 버리고 다시 셈
  const CALC_V = 3;
  const MEM = (() => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { return {}; } })();
  const save = () => { try { const ks = Object.keys(MEM); if (ks.length > 400) ks.slice(0, ks.length - 400).forEach(k => delete MEM[k]); localStorage.setItem(LS, JSON.stringify(MEM)); } catch (e) {} };
  const ROLE = j => /^(PLD|WAR|DRK|GNB|GLA|MRD)$/.test(j) ? '탱' : /^(WHM|SCH|AST|SGE|CNJ)$/.test(j) ? '힐' : /^(MNK|DRG|NIN|SAM|RPR|VPR|PGL|LNC|ROG)$/.test(j) ? '근딜' : j ? '원딜' : '?';
  const KN = n => (window.JamKoName ? window.JamKoName(n) : n);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const sec = t => (t < 0 ? '−' : '+') + (Math.round(Math.abs(t) * 10) / 10) + '초';
  const cfgOf = z => (window.JAM_DEEP || {})[z] || null;
  const STATE = new Map();

  /* ---------- 판 하나 세기 ---------- */
  const posAt = (P, s) => { if (!P || !P.length) return null; let i = 0; while (i < P.length && P[i][0] <= s) i++;
    if (i === 0) return P[0]; if (i >= P.length) return P[P.length - 1]; const a = P[i - 1], b = P[i], u = (s - a[0]) / Math.max(.01, b[0] - a[0]); return [s, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, b[3], b[4]]; };
  const r1 = v => Math.round(v * 10) / 10;
  // 기록 속 사람 → 작전판 칸 (MT · OT · H1 · H2 · D1 · D2 근딜 · D3 · D4 원딜) — 이름은 남기지 않음
  function slotMap(sum, T0) {
    const P = sum.players || [], pos = sum.pos || {}, by = { T: [], H: [], M: [], R: [] };
    P.forEach(p => { const r = ROLE(p.job); (r === '탱' ? by.T : r === '힐' ? by.H : r === '근딜' ? by.M : by.R).push(p); });
    const y = p => { const q = posAt(pos[String(p.id)], T0 / 1000 + 4); return q ? q[2] : 0; };
    by.T.sort((a, b) => y(a) - y(b)); // 보스 북쪽(앞)에 선 탱커 = MT
    const out = {}, put = (L, ks) => L.forEach((p, i) => { if (ks[i]) out[String(p.id)] = ks[i]; });
    put(by.T, ['MT', 'OT']); put(by.H, ['H1', 'H2']);
    const D = by.M.concat(by.R); const dk = ['D1', 'D2', 'D3', 'D4']; let mi = 0, ri = 2;
    D.forEach(p => { const isM = by.M.includes(p); let k = isM ? (mi < 2 ? dk[mi++] : dk[ri++]) : (ri < 4 ? dk[ri++] : dk[mi++]); if (k) out[String(p.id)] = k; });
    return out;
  }
  const RR = k => k === 'MT' || k === 'OT' ? 'T' : k[0] === 'H' ? 'H' : 'D';
  function snap(sum, T0, SM, tms, bad, z, k) {
    const has = (p, n, t) => (p.dbf || []).some(b => b.n === n && (b.b || []).some(q => q[0] <= t && t <= q[1]));
    const pl = (sum.players || []).map(p => { const id = String(p.id), s = SM[id]; if (!s) return null; const q = posAt((sum.pos || {})[id], tms / 1000); if (!q) return null;
      const dd = (sum.deaths || []).some(x => String(x.id) === id && x.t <= tms + 50), db = [has(p, '얼음발톱', tms) && '🧊 얼음', has(p, '화염뿔', tms) && '🔥 불', has(p, '번개날개', tms) && '⚡ 번개'].filter(Boolean).join('|');
      return [s, RR(s), r1(q[1]), r1(q[2]), r1(q[3] || 0), dd ? 1 : 0, db, bad.includes(id) ? 1 : 0]; }).filter(Boolean);
    const wm = (sum.wm || []).filter(m => m[0] >= 0 && m[2] != null).slice(0, 8).map(m => ({ i: +m[1], x: m[2], y: m[3] }));
    return { k, rt: r1((tms - T0) / 1000), pl, z: z || [], wm };
  }
  function snaps(sum, T0, C) {
    if (!C.cmp || !sum.pos) return [];
    const SM = slotMap(sum, T0), out = [], seen = new Set(), P = sum.players || [];
    const has = (p, n, t) => (p.dbf || []).some(b => b.n === n && (b.b || []).some(q => q[0] <= t && t <= q[1]));
    const dead = (p, t) => (sum.deaths || []).some(x => String(x.id) === String(p.id) && x.t < t);
    // 화염구: 그때 얼음발톱이 있는데 같이 안 맞은 사람
    let fn = 0;
    (sum.te || []).forEach(q => { if (seen.has('ice') || q[3] !== '0005' || q[0] < T0 + 8000 || q[0] > T0 + 60000) return; fn++;
      if (C.fireIn && !C.fireIn[fn - 1]) return; // Out 불은 얼음 가진 사람이 안 맞는 게 정석
      const hit = q[0] + 5100, miss = P.filter(p => !dead(p, hit) && has(p, '얼음발톱', hit - 300) && !(p.dbf || []).some(b => b.n === '얼음발톱' && (b.b || []).some(x => Math.abs(x[1] - hit) < 1500))).map(p => String(p.id));
      if (!miss.length) return; const tp = posAt((sum.pos || {})[String(q[2])], hit / 1000);
      seen.add('ice'); out.push(snap(sum, T0, SM, hit - 250, miss, tp ? [{ n: '화염구', sh: { k: 'c', r: 4 }, x: r1(tp[1]), y: r1(tp[2]), kind: 'hit', label: '화염구' }] : [], 'ice')); });
    const KD = [['lit', /번개 사슬/], ['beam', /열전자 광선/], ['claw', /발톱/], ['cau', /인두질|유성 폭풍/]];
    (sum.deaths || []).filter(x => x.t >= T0 && x.t <= T0 + C.win[1] * 1000).sort((a, b) => a.t - b.t).forEach(x => {
      const kd = KD.find(([, re]) => re.test(x.by || '')); if (!kd || seen.has(kd[0]) || (kd[0] === 'claw' && x.t < T0 + 50000)) return; seen.add(kd[0]);
      const same = (sum.deaths || []).filter(y => Math.abs(y.t - x.t) < 1500 && kd[1].test(y.by || '')).map(y => String(y.id));
      out.push(snap(sum, T0, SM, x.t - 350, same, [], kd[0])); });
    return out;
  }
  // 우리 플레이 타임라인: 기믹마다 성공/실패 + 칸(MT·OT…)별 디버프 줄 · 사망 — 이름 없음
  function tline(sum, T0, C) {
    const SM = slotMap(sum, T0), P = sum.players || [], last = ((sum.dur || 0) - T0) / 1000, rel = t => r1((t - T0) / 1000);
    const dsAll = (sum.deaths || []).filter(x => x.t >= T0 + C.win[0] * 1000).map(x => ({ s: SM[String(x.id)], rt: rel(x.t), by: KN(x.by || '') || '?' })).filter(x => x.s);
    const ev = [];
    (C.mechs || []).forEach(([ic, n, t, a, b, re]) => {
      if (last < t - .5) { ev.push([ic, n, t, 'na', []]); return; }
      const who = dsAll.filter(d => d.rt >= a && d.rt <= b && re.test(d.by)).map(d => d.s);
      ev.push([ic, n, t, who.length ? 'bad' : 'ok', [...new Set(who)].map(x => x + ' 💀')]); });
    const has = (p, nm, t) => (p.dbf || []).some(q => q.n === nm && (q.b || []).some(x => x[0] <= t && t <= x[1]));
    const dead = (p, t) => (sum.deaths || []).some(x => String(x.id) === String(p.id) && x.t < t);
    let fk = 0;
    (sum.te || []).filter(q => q[3] === '0005' && q[0] >= T0 && q[0] <= T0 + 60000).forEach(q => {
      const hit = q[0] + 5100, t = rel(hit); fk++;
      if (hit > (sum.dur || 0)) { ev.push(['🔥', '화염구 ' + fk, t, 'na', []]); return; }
      const isIn = !C.fireIn || C.fireIn[fk - 1], tg = SM[String(q[2])];
      const iceN = P.filter(p => SM[String(p.id)] && !dead(p, hit) && has(p, '얼음발톱', hit - 300)).length;
      const miss = isIn ? P.filter(p => SM[String(p.id)] && !dead(p, hit) && has(p, '얼음발톱', hit - 300) && !(p.dbf || []).some(b => b.n === '얼음발톱' && (b.b || []).some(x => Math.abs(x[1] - hit) < 1500))).map(p => SM[String(p.id)] + ' 🧊 남음') : [];
      const fd = dsAll.filter(d => Math.abs(d.rt - t) < 1.5 && /화염/.test(d.by)).map(d => d.s + ' 💀');
      const bad = miss.length || fd.length, tag = C.fireIn ? (isIn ? 'In' : 'Out') : '';
      ev.push(['🔥', '화염구 ' + fk, t, bad ? 'bad' : 'ok', bad ? (tag ? [tag].concat(fd, miss) : fd.concat(miss)) : (tag ? [isIn ? `In · 얼음 ${iceN}명 같이 맞아 지움` : `Out · ${tg ? tg + ' ' : '줄 대상 '}혼자`] : [])]); });
    // 얼음구: 맞은 기록을 2초 넘게 떨어진 묶음으로 나눠 하나씩 (얼음구로 쓰러졌으면 실패)
    const ib = (sum.er || []).filter(r => r[1] === '얼음구' && r[0] >= T0 + C.win[0] * 1000 && r[0] <= T0 + C.win[1] * 1000).sort((x, y) => x[0] - y[0]);
    let ik = 0, prv = -1e9, cur = null;
    ib.forEach(r => { const t = rel(r[0]), who = SM[String(r[6])];
      if (r[0] - prv > 2000) { ik++; cur = ['🧊', '얼음구 ' + ik, t, 'ok', []]; ev.push(cur); }
      prv = r[0];
      const fd = dsAll.filter(d => Math.abs(d.rt - t) < 1.5 && /얼음구/.test(d.by) && (!who || d.s === who)).map(d => d.s + ' 💀');
      if (fd.length) { cur[3] = 'bad'; fd.forEach(x => { if (!cur[4].includes(x)) cur[4].push(x); }); }
      else if (who && !cur[4].includes(who + ' 🧊 받음')) cur[4].push(who + ' 🧊 받음'); });
    if (ik) { const i0 = ev.findIndex(e => e[1] === '얼음구'); if (i0 >= 0) ev.splice(i0, 1); }
    ev.sort((x, y) => x[2] - y[2]);
    const ln = {};
    P.forEach(p => { const k = SM[String(p.id)]; if (!k) return;
      const iv = nm => (p.dbf || []).filter(q => q.n === nm).flatMap(q => (q.b || []).map(x => [rel(x[0]), rel(x[1])])).filter(x => x[1] >= C.win[0] && x[0] <= C.win[1]);
      const d = dsAll.filter(x => x.s === k); ln[k] = { i: iv('얼음발톱'), f: iv('화염뿔'), l: iv('번개날개'), d: d.map(x => [x.rt, x.by]) }; });
    return { ev, ln, end: r1(Math.min(last, C.win[1])) };
  }
  function one(sum, C) {
    const a = (sum.ec || []).find(c => c[1] === C.anchor) || (sum.er || []).find(r => r[1] === C.anchor);
    const dur = (sum.dur || 0) / 1000;
    if (!a) return { r: 0, dur, pct: sum.bossPct };
    const T0 = a[0], J = {}; (sum.players || []).forEach(p => { J[String(p.id)] = p.job; });
    const de = (sum.deaths || []).filter(x => x.t >= T0 + C.win[0] * 1000 && x.t <= T0 + C.win[1] * 1000)
      .map(x => ({ rt: Math.round((x.t - T0) / 100) / 10, by: KN(x.by || '') || '?', ro: ROLE(J[String(x.id)]) }));
    let ck = null; try { ck = C.check ? C.check.call(C, sum, T0) : null; } catch (e) { console.warn('[deep check]', e); }
    let sn = []; try { sn = snaps(sum, T0, C); sn.forEach(s => { s.pat = ck && ck.pat; }); } catch (e) { console.warn('[deep snap]', e); }
    let tl = null; try { tl = tline(sum, T0, C); } catch (e) { console.warn('[deep tl]', e); }
    return { r: 1, T0s: Math.round(T0 / 100) / 10, dur, last: dur - T0 / 1000, pct: sum.bossPct, de, ck, sn, tl, n8: (sum.players || []).length };
  }
  function load(S, api) {
    const P = S.opt.pick, C = cfgOf(P.zone), key = P.R.map(g => g.list.map(x => x.id).join(',')).join('|');
    let st = STATE.get(key); if (st) return st;
    const all = P.R.flatMap((g, ri) => g.list.map((x, k) => Object.assign({}, x, { ri, day: g.day, no: k + 1 })));
    st = { all, k: 0, n: all.length, res: {}, done: 0 }; STATE.set(key, st);
    if (!window.JamLive || !window.JamLive.getSum) { st.done = 1; st.err = 1; return st; }
    const Q = all.slice(), mk = x => `${x.id}|${C.v}|${CALC_V}`;
    const work = async () => { for (;;) { const x = Q.shift(); if (!x) return;
      if (MEM[mk(x)]) { st.res[x.id] = MEM[mk(x)]; st.k++; continue; }
      try { const sum = await window.JamLive.getSum(x.id, x.m); if (sum) { const r = one(sum, C); st.res[x.id] = r; MEM[mk(x)] = r; } } catch (e) { console.warn('[deep]', x.id, e && e.message); }
      st.k++; document.querySelectorAll('.jdp-prog').forEach(n => { n.textContent = `트라이 기록 읽는 중 ${st.k} / ${st.n}…`; }); } };
    st.p = Promise.all([work(), work(), work(), work()]).then(() => { save(); st.done = 1;
      const s = STATE.cur; if (s && s.el && s.el.isConnected && s._pgSub === 'deep' && s._api) s._api.render(s); });
    return st;
  }

  /* ---------- 숫자 모으기 ---------- */
  function model(S, st) {
    const C = cfgOf(S.opt.pick.zone), T = st.all.map(x => Object.assign({}, x, st.res[x.id] || {})).filter(t => t.n8 == null || t.n8 >= 8);
    const R = T.filter(t => t.r), best = R.length ? Math.min(...R.map(t => t.pct).filter(v => v != null)) : null;
    const D = R.flatMap(t => (t.de || []).map(d => Object.assign({ ti: t }, d)));
    const by = new Map(); D.forEach(d => { const g = by.get(d.by) || by.set(d.by, { k: d.by, L: [] }).get(d.by); g.L.push(d); });
    const causes = [...by.values()].sort((a, b) => b.L.length - a.L.length);
    const ice = R.reduce((a, t) => { const c = t.ck && t.ck.ice; if (c) { a.need += c.need; a.took += c.took; } return a; }, { need: 0, took: 0 });
    const pat = {}; R.forEach(t => { const p = t.ck && t.ck.pat; if (p) pat[p] = (pat[p] || 0) + 1; });
    const cau = R.filter(t => t.ck && t.ck.cau).length;
    const t0s = R.map(t => t.T0s).filter(Boolean).sort((a, b) => a - b), t0m = t0s.length ? t0s[Math.floor(t0s.length / 2)] : null;
    // 판마다 「첫 사망」이 벽 구간 몇 초에서 났나 → 어디가 진짜 벽인지
    const fst = R.map(t => (t.de || []).filter(d => d.rt > 0).sort((a, b) => a.rt - b.rt)[0]).filter(Boolean);
    // 한눈에 보기: 실수 종류마다 가장 최근 판의 장면 하나
    const picks = Object.keys(C.cmp || {}).map(k => { const L = R.filter(t => (t.sn || []).some(s => s.k === k)); if (!L.length) return null; const t = L[L.length - 1]; return { k, n: L.length, t, sn: t.sn.find(s => s.k === k) }; }).filter(Boolean).sort((a, b) => a.sn.rt - b.sn.rt);
    const patTop = +(Object.entries(pat).sort((a, b) => b[1] - a[1])[0] || [2])[0] || 2;
    return { C, T, R, best, D, causes, ice, pat, cau, t0m, fst, picks, patTop };
  }

  /* ---------- 그림: 무늬별 경기장 ---------- */
  const clk = (h, r) => { const a = h / 12 * 2 * Math.PI; return [Math.sin(a) * r, -Math.cos(a) * r]; };
  function arena(C, p, big) {
    const R = C.arena || 20, W = C.way || {}, f = v => (+v).toFixed(1);
    const band = (h, g, col, dl) => { const d = clk(h, 29), ux = g[0] - d[0], uy = g[1] - d[1], L = Math.hypot(ux, uy) || 1, u = [ux / L, uy / L], n = [-u[1], u[0]], w = 5, len = 64;
      const pts = [[d[0] + n[0] * w, d[1] + n[1] * w], [d[0] + u[0] * len + n[0] * w, d[1] + u[1] * len + n[1] * w], [d[0] + u[0] * len - n[0] * w, d[1] + u[1] * len - n[1] * w], [d[0] - n[0] * w, d[1] - n[1] * w]];
      return `<polygon class="bd" style="animation-delay:${dl}ms" points="${pts.map(q => f(q[0]) + ',' + f(q[1])).join(' ')}" fill="${col}" fill-opacity=".34" stroke="${col}" stroke-opacity=".7" stroke-width=".4" clip-path="url(#jdpc${p.n})"/>`; };
    const wm = Object.entries(W).map(([k, v]) => `<g class="wm"><circle cx="${f(v[0])}" cy="${f(v[1])}" r="1.9" fill="none" stroke="#8b86a8" stroke-width=".35"/><text x="${f(v[0])}" y="${f(v[1]) * 1 + .9}" text-anchor="middle" font-size="2.4" font-weight="800" fill="#8b86a8">${k}</text></g>`).join('');
    const drg = p.dr.map(h => { const d = clk(h, 29), k = p.first.includes(h) ? (p.first.indexOf(h) ? '②' : '①') : '③'; const lab = k === '③' ? '마지막' : '먼저';
      return `<g><circle cx="${f(d[0])}" cy="${f(d[1])}" r="3.1" fill="${k === '③' ? '#e0a020' : '#e0602c'}"/><text x="${f(d[0])}" y="${f(d[1] + 1.2)}" text-anchor="middle" font-size="3.4" font-weight="900" fill="#fff">${k}</text><text x="${f(d[0])}" y="${f(d[1] + (d[1] > 0 ? 5.6 : -4.2))}" text-anchor="middle" font-size="2.3" font-weight="800" fill="#6b6480">${h % 1 ? Math.floor(h) + '시 반' : (h || 12) + '시'} · ${lab}</text></g>`; }).join('');
    const spot = (v, t, c, r) => `<g><circle cx="${f(v[0])}" cy="${f(v[1])}" r="${r}" fill="${c}"/><text x="${f(v[0])}" y="${f(v[1] + .9)}" text-anchor="middle" font-size="2.3" font-weight="900" fill="#fff">${t}</text></g>`;
    return `<svg class="ar${big ? ' big' : ''}" viewBox="-36 -36 72 72" role="img" aria-label="${esc(p.name)} 자리 그림"><defs><clipPath id="jdpc${p.n}"><circle r="${R + .5}"/></clipPath></defs>
      <circle r="${R}" fill="#f4f2fb" stroke="#c9c3e0" stroke-width=".6"/><text y="${-R - 1.4}" text-anchor="middle" font-size="2.6" font-weight="800" fill="#9a95b5">북</text>
      ${p.first.map((h, i) => band(h, p.g1, '#e0602c', i * 120)).join('')}${band(p.last, p.g2, '#e0a020', 360)}
      ${wm}<circle r="2.6" fill="#3b2e5a"/><text y="-3.6" text-anchor="middle" font-size="2.2" font-weight="800" fill="#3b2e5a">보스</text>
      ${p.pur.map(v => spot(v, '보라', '#8a5cd6', 2.4)).join('')}${spot(p.grp, '무리', '#d0547a', 3.4)}${spot(p.g1, '초록1', '#1f9d55', 3)}${spot(p.g2, '초록2', '#1f9d55', 3)}${drg}</svg>`;
  }

  /* ---------- 3D 장면 (다시보기 3D 엔진 그대로 · replay3d.js) ---------- */
  const SLOTS = C => C.slots || [];
  const RL = { T: 'T', H: 'H', D: 'D' };
  const ease = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  // 이상 동선: 칸마다 [시각, x, y] 목록 (빈 칸 {} = 모두 그 자리에서 대기)
  function track(C, pat) {
    const P = C.plan(pat), T = {}, cur = {};
    SLOTS(C).forEach(s => { T[s[0]] = []; });
    P.pos.forEach(([t, o]) => { const ks = Object.keys(o);
      SLOTS(C).forEach(([k]) => { if (o[k]) { cur[k] = o[k]; T[k].push([t, o[k][0], o[k][1]]); } else if (!ks.length && cur[k]) T[k].push([t, cur[k][0], cur[k][1]]); }); });
    return { P, T };
  }
  const lerpT = (L, t) => { if (!L.length) return [0, 0]; if (t <= L[0][0]) return [L[0][1], L[0][2]]; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i]; if (t <= b[0]) { const u = b[0] > a[0] ? ease((t - a[0]) / (b[0] - a[0])) : 1; return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; } } const z = L[L.length - 1]; return [z[1], z[2]]; };
  const wmList = C => Object.entries(C.way || {}).map(([k, v], i) => ({ i: ['A', 'B', 'C', 'D', '1', '2', '3', '4'].indexOf(k) < 0 ? i : ['A', 'B', 'C', 'D', '1', '2', '3', '4'].indexOf(k), x: v[0], y: v[1] }));
  const face = (x, y, bx, by) => Math.atan2(bx - x, by - y);
  function bossEn(C, t, dr) {
    const B = C.boss || { n: '보스', x: 0, y: 0, h: Math.PI }, en = [{ id: 'boss', x: B.x, y: B.y, h: B.h, n: B.n, k: 'boss' }];
    if (t >= 3 && dr) dr.forEach((d, i) => en.push({ id: 'dr' + i, x: d[0], y: d[1], h: face(d[0], d[1], 0, 0), n: '용', k: 'add', lbl: '용' }));
    return en;
  }
  function idealScene(C, TR, t, fo) {
    const P = TR.P, pl = SLOTS(C).map(([k, lab, r]) => { const q = lerpT(TR.T[k], t), db = P.db.filter(d => d[0] === k && d[2] <= t && t < d[3]).map(d => ({ n: d[1], r: '' }));
      return { id: k, x: q[0], y: q[1], h: face(q[0], q[1], 0, 0), role: RL[r], slot: lab, name: '', db, fo: fo === k }; });
    const at = id => { const p = pl.find(q => q.id === id); return p ? [p.x, p.y] : [0, 0]; };
    const z = P.z.filter(([a, b]) => a <= t && t <= b).map(([a, b, o]) => Object.assign({}, o, { u: Math.min(1, (t - a) / Math.max(.1, b - a)), a: o.kind === 'hit' ? Math.max(.25, 1 - (t - a) / Math.max(.1, b - a) * .6) : 1 }));
    const mk = P.mk.filter(m => m[3] <= t && t < m[4]).map(m => ({ id: m[0], s: m[1], c: m[2] }));
    const te = P.te.filter(q => q[1] <= t && t < q[2]).map(q => ({ a: [0, 0], b: at(q[0]), f: 1 }));
    const cs = (C.steps || []).filter(s => s.c != null && s.c <= t && t < s.t).map(s => ({ n: s.w.split(' (')[0], s: s.c * 1000, e: s.t * 1000 }));
    return { t: t * 1000, pl, en: bossEn(C, t, P.dragons), z, wm: wmList(C), mk, te, casts: cs, nm: true };
  }
  // 기록 장면 (one() 이 남긴 snaps) — 이름 없이 칸 이름만
  function snapScene(C, sn) {
    const pl = sn.pl.map(q => ({ id: q[0], x: q[2], y: q[3], h: q[4], role: q[1], slot: (SLOTS(C).find(s => s[0] === q[0]) || [0, q[0]])[1], name: '', dd: !!q[5], db: (q[6] ? q[6].split('|') : []).map(n => ({ n, r: '' })), hit: !!q[7], fo: !!q[7] }));
    const z = (sn.z || []).map(o => Object.assign({ u: 1, a: 1 }, o));
    return { t: sn.rt * 1000, pl, en: bossEn(C, sn.rt, ((C.pats || []).find(p => p.n === sn.pat) || { dr: [] }).dr.map(h => clk(h, 29))), z, wm: sn.wm && sn.wm.length ? sn.wm : wmList(C), mk: [], te: [], casts: [], nm: true };
  }
  // 3D 못 띄울 때: 위에서 본 그림
  function svgScene(C, SC) {
    const R = C.arena || 20, f = v => (+v).toFixed(1), col = { T: '#3d8fe0', H: '#1f9d55', D: '#d24545' };
    const zs = (SC.z || []).map(z => z.sh.k === 'c' ? `<circle cx="${f(z.x)}" cy="${f(z.y)}" r="${z.sh.r}" fill="${z.kind === 'hit' ? '#ff3b30' : '#ff7a1a'}" fill-opacity=".28"/>` : '').join('');
    const pls = (SC.pl || []).map(p => `<g><circle cx="${f(p.x)}" cy="${f(p.y)}" r="1.3" fill="${p.dd ? '#888' : col[p.role] || '#888'}" stroke="${p.hit ? '#ff2030' : '#fff'}" stroke-width="${p.hit ? .6 : .3}"/><text x="${f(p.x)}" y="${f(+p.y - 1.9)}" font-size="1.9" text-anchor="middle" font-weight="800" fill="#fff">${esc(p.slot)}</text></g>`).join('');
    return `<svg viewBox="-32 -32 64 64" style="width:100%;height:100%"><circle r="${R}" fill="#1d3a2e" stroke="#4d8a6c" stroke-width=".5"/>${zs}${(SC.wm || []).map(w => `<text x="${f(w.x)}" y="${f(w.y + .8)}" font-size="2.2" text-anchor="middle" fill="#cfe" font-weight="800">${'ABCD1234'[w.i] || ''}</text>`).join('')}<circle r="2.4" fill="#221d3d" stroke="#fff" stroke-width=".3"/>${pls}</svg>`;
  }
  async function mount3(el, C, zone) {
    if (!window.JamReplay3D) throw new Error('3D 없음');
    const dark = matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
    return window.JamReplay3D.mount(el, { R: C.arena || 20, cx: 0, cy: 0, light: !dark, boss: (C.boss && C.boss.n) || '', zone, players: SLOTS(C).map(([k, lab, r]) => ({ id: k, name: '', role: RL[r], slot: lab })) });
  }
  /* ---------- 화면 ---------- */
  let cssOn = false;
  function addCss() {
    if (cssOn) return; cssOn = true;
    const st = document.createElement('style'); st.textContent = `
.jf .jdp{display:grid;gap:16px;grid-template-columns:minmax(0,1fr)}
.jf .jdp>section{border-radius:26px;background:#ffffffe6;border:1px solid #fff;box-shadow:0 18px 40px -28px #2a2a6a88;padding:20px 22px;min-width:0}
.jf .jdp h3{display:block!important;margin:0 0 12px;font-size:18px;font-weight:900;letter-spacing:-.02em}.jf .jdp h3 small{font-size:12.5px;font-weight:600;color:#6f6c78;margin-left:6px;letter-spacing:0}
.jf .jdp>section.hero{background:linear-gradient(120deg,#1f1a3a,#3a2a5a);color:#fff;display:flex;flex-wrap:wrap;gap:14px 24px;align-items:center}
.jf .jdp .hero .k{font-size:12px;font-weight:800;letter-spacing:.14em;opacity:.7}
.jf .jdp .hero .big{font-size:25px;font-weight:900;letter-spacing:-.03em;line-height:1.3;margin-top:2px}
.jf .jdp .hero .sub{font-size:14px;font-weight:600;opacity:.82;margin-top:6px;line-height:1.6;word-break:keep-all}
.jf .jdp .hero .nums{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.jf .jdp .hero .nums span{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 13px;border-radius:999px;background:#ffffff1c;border:1px solid #ffffff30;font-size:13px;font-weight:700;white-space:nowrap;box-sizing:border-box}
.jf .jdp .hero .nums b{font-weight:900;color:#ffd84d}
.jf .jdp .pptb{margin-left:auto;display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;line-height:44px;padding:1px 20px 0;border-radius:999px;border:0;background:#fff;color:#221d3d;font:inherit;font-size:15px;font-weight:900;cursor:pointer;white-space:nowrap;box-sizing:border-box;box-shadow:0 10px 24px -12px #000a}
.jf .jdp .pptb:hover{transform:translateY(-1px)}
.jf .jdp .prog{font-size:13px;font-weight:800;color:#ffd84d}
.jf .jdp .keys{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}
.jf .jdp .keys>div{border-radius:18px;background:#f7f5fd;padding:14px 16px;display:grid;grid-template-columns:34px 1fr;gap:4px 10px;align-items:start}
.jf .jdp .keys i{font-style:normal;font-size:26px;line-height:1;grid-row:span 2}
.jf .jdp .keys b{font-size:15px;font-weight:900;letter-spacing:-.02em;line-height:1.35;word-break:keep-all}
.jf .jdp .keys small{font-size:12.5px;color:#5f5a72;line-height:1.5;word-break:keep-all}
.jf .jdp .strip{position:relative;height:118px;margin:4px 6px 30px;border-radius:14px;background:linear-gradient(#f7f5fd,#f7f5fd) padding-box}
.jf .jdp .strip .ax{position:absolute;left:0;right:0;bottom:-22px;height:20px}
.jf .jdp .strip .ax span{position:absolute;transform:translateX(-50%);font-size:11px;font-weight:700;color:#8a8f9c;white-space:nowrap}
.jf .jdp .strip .hz{position:absolute;top:0;bottom:0;border-radius:10px;background:#e5484d14;border:1px dashed #e5484d55}
.jf .jdp .strip .hz b{position:absolute;top:4px;left:6px;font-size:11px;font-weight:900;color:#c0304d;white-space:nowrap}
.jf .jdp .strip .sdot{position:absolute;width:11px;height:11px;padding:0;margin:-5.5px 0 0 -5.5px;box-sizing:border-box;border-radius:50%;border:2px solid #fff;box-shadow:0 1px 3px #0003}
.jf .jdp .cz{display:flex;flex-wrap:wrap;gap:8px}
.jf .jdp .cz span{display:inline-flex;align-items:center;gap:7px;height:30px;padding:0 12px 0 9px;border-radius:999px;background:#f3f1f8;font-size:13px;font-weight:800;white-space:nowrap;box-sizing:border-box}
.jf .jdp .cz i{width:11px;height:11px;border-radius:50%;flex:none}
.jf .jdp .cz small{font-weight:600;color:#6f6c78}
.jf .jdp .ck{display:grid;grid-template-columns:auto 1fr;gap:6px 18px;align-items:center}
.jf .jdp .ck .rg{font-size:40px;font-weight:900;letter-spacing:-.04em;color:#c0304d;font-variant-numeric:tabular-nums;white-space:nowrap}
.jf .jdp .ck .rg small{font-size:14px;color:#6f6c78;margin-left:4px;letter-spacing:0}
.jf .jdp .ck p{margin:0;font-size:14px;line-height:1.65;color:#3b3550;word-break:keep-all}
.jf .jdp .tw{overflow-x:auto;margin:0 -6px;padding:0 6px}
.jf .jdp table{border-collapse:separate;border-spacing:0;width:100%;min-width:980px;font-size:13px}
.jf .jdp th{position:sticky;top:0;background:#f3f1f8;font-size:12px;font-weight:900;color:#5b5670;text-align:left;padding:8px 10px;white-space:nowrap}
.jf .jdp th:first-child{border-radius:12px 0 0 12px}.jf .jdp th:last-child{border-radius:0 12px 12px 0}
.jf .jdp td{padding:10px;border-bottom:1px solid #eeebf6;vertical-align:top;line-height:1.55;word-break:keep-all}
.jf .jdp td.t{white-space:nowrap;font-weight:900;font-variant-numeric:tabular-nums;color:#4b3bd6;width:62px}
.jf .jdp td.t small{display:block;font-weight:700;color:#8a8f9c;font-size:11px}
.jf .jdp td.w b{display:block;font-size:14px;font-weight:900;letter-spacing:-.01em}
.jf .jdp td.w .nw{display:block;color:#7a5ab0;font-weight:700;font-size:12.5px;margin-top:2px}
.jf .jdp td.w .nx{display:block;color:#2f7bb6;font-weight:700;font-size:12.5px;margin-top:2px}
.jf .jdp td.all{min-width:220px}
.jf .jdp td.rl{min-width:96px;color:#3b3550}
.jf .jdp tr.hot td{background:#fff4f5}.jf .jdp tr.hot td.t{color:#c0304d}
.jf .jdp .tip{display:block;margin-top:5px;font-size:12px;font-weight:700;color:#c0304d}
.jf .jdp .dc{display:inline-flex;align-items:center;justify-content:center;height:20px;line-height:20px;padding:0 7px;margin-left:6px;border-radius:999px;background:#e5484d;color:#fff;font-size:11px;font-weight:900;white-space:nowrap;box-sizing:border-box;vertical-align:1px}
.jf .jdp .pats{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}
.jf .jdp .pat{border-radius:20px;background:#faf9fe;border:1px solid #eeebf6;padding:14px}
.jf .jdp .pat h4{margin:0 0 6px;font-size:16px;font-weight:900;display:flex;align-items:center;gap:8px;white-space:nowrap}
.jf .jdp .pat h4 small{font-size:12px;font-weight:700;color:#6f6c78}
.jf .jdp .ar{display:block;width:100%;max-width:330px;margin:0 auto}
.jf .jdp .ar .bd{animation:jdpB .6s cubic-bezier(.2,.8,.3,1) both}
@keyframes jdpB{from{opacity:0}to{opacity:1}}
.jf .jdp .pat dl{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:8px 0 0;font-size:13px}
.jf .jdp .pat dt{font-weight:900;white-space:nowrap}.jf .jdp .pat dd{margin:0;color:#3b3550;word-break:keep-all}
.jf .jdp .note{font-size:12.5px;color:#6f6c78;margin:10px 0 0;line-height:1.6;word-break:keep-all}
.jf .jdp .brief{margin:0;padding:0;list-style:none;display:grid;gap:8px;counter-reset:b}
.jf .jdp .brief li{counter-increment:b;display:grid;grid-template-columns:30px 1fr;gap:10px;align-items:center;font-size:15px;font-weight:800;word-break:keep-all}
.jf .jdp .brief li::before{content:counter(b);display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;background:#4b3bd6;color:#fff;font-size:14px;font-weight:900}
.jf .jdp .emp{color:#6f6c78;font-size:14px}
@media (prefers-color-scheme:dark){.jf .jdp .pat{background:#ffffff08}}
/* PPT */
.jdpp{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:radial-gradient(70% 60% at 10% 0%,#3a2f7a,transparent 70%),radial-gradient(60% 60% at 100% 100%,#5a2340,transparent 70%),#120f22;color:#fff;--u:min(1vw,1.78vh);opacity:0;transition:opacity .3s;font-family:inherit}
.jdpp.on{opacity:1}
.jdpp>.stage{position:relative;width:calc(100*var(--u));height:calc(56.25*var(--u))}
.jdpp .sl{position:absolute;inset:0;padding:calc(3.6*var(--u)) calc(5*var(--u));box-sizing:border-box;display:flex;flex-direction:column;opacity:0;transform:translateX(3%);transition:opacity .45s,transform .45s cubic-bezier(.2,.8,.3,1);pointer-events:none}
.jdpp .sl.cur{opacity:1;transform:none;pointer-events:auto}.jdpp .sl.past{transform:translateX(-3%)}
.jdpp .kk{font-size:calc(1.3*var(--u));font-weight:800;letter-spacing:.14em;opacity:.65}
.jdpp h1{margin:calc(1*var(--u)) 0 0;font-size:calc(4.4*var(--u));line-height:1.18;font-weight:900;letter-spacing:-.03em}
.jdpp h2{margin:calc(.5*var(--u)) 0 calc(1.4*var(--u));font-size:calc(2.8*var(--u));line-height:1.25;font-weight:900;letter-spacing:-.02em}
.jdpp .sub{font-size:calc(1.6*var(--u));opacity:.82;margin-top:calc(1.2*var(--u));line-height:1.6;word-break:keep-all}
.jdpp .gl{border-radius:calc(1.6*var(--u));background:#ffffff12;border:1px solid #ffffff24;padding:calc(1.4*var(--u)) calc(1.8*var(--u))}
.jdpp .kg{display:grid;grid-template-columns:1fr 1fr;gap:calc(1.4*var(--u));flex:1;min-height:0}
.jdpp .kg>div{display:grid;grid-template-columns:calc(4.6*var(--u)) 1fr;gap:calc(.4*var(--u)) calc(1.2*var(--u));align-content:center}
.jdpp .kg i{font-style:normal;font-size:calc(4*var(--u));line-height:1;grid-row:span 2}
.jdpp .kg b{font-size:calc(2.1*var(--u));font-weight:900;line-height:1.3;word-break:keep-all}
.jdpp .kg small{font-size:calc(1.45*var(--u));opacity:.8;line-height:1.5;word-break:keep-all}
.jdpp .rows{display:grid;gap:calc(.75*var(--u));flex:1;min-height:0;align-content:start}
.jdpp .row{display:grid;grid-template-columns:calc(8.2*var(--u)) 1fr;gap:calc(1.4*var(--u));align-items:start;padding:calc(.8*var(--u)) calc(1.2*var(--u));border-radius:calc(1.1*var(--u));background:#ffffff0d;border:1px solid #ffffff1a}
.jdpp .row.hot{background:#ff4d6d22;border-color:#ff8aa055}
.jdpp .row .t{font-size:calc(2.1*var(--u));font-weight:900;color:#ffd84d;white-space:nowrap;font-variant-numeric:tabular-nums}
.jdpp .row .t small{display:block;font-size:calc(1.1*var(--u));opacity:.7;font-weight:700;color:#fff}
.jdpp .row b{display:block;font-size:calc(1.75*var(--u));font-weight:900;line-height:1.3;word-break:keep-all}
.jdpp .row p{margin:calc(.3*var(--u)) 0 0;font-size:calc(1.35*var(--u));line-height:1.5;opacity:.88;word-break:keep-all}
.jdpp .row .nw{color:#c4b5ff}.jdpp .row .nx{color:#7fd3ff}.jdpp .row .tp{color:#ff9fb0;font-weight:800}
.jdpp .pg2{display:grid;grid-template-columns:calc(30*var(--u)) 1fr;gap:calc(3*var(--u));align-items:center;flex:1;min-height:0}
.jdpp .pg2 .ar{width:100%;height:auto;background:#fff;border-radius:calc(2*var(--u));padding:calc(.6*var(--u));box-sizing:border-box}
.jdpp .pg2 dl{display:grid;grid-template-columns:auto 1fr;gap:calc(.9*var(--u)) calc(1.6*var(--u));margin:0;font-size:calc(1.8*var(--u))}
.jdpp .pg2 dt{font-weight:900;white-space:nowrap;color:#ffd84d}.jdpp .pg2 dd{margin:0;word-break:keep-all;line-height:1.45}
.jdpp .bars{display:grid;gap:calc(.9*var(--u));flex:1;align-content:center}
.jdpp .bars>div{display:grid;grid-template-columns:calc(16*var(--u)) 1fr calc(8*var(--u));gap:calc(1.2*var(--u));align-items:center;font-size:calc(1.7*var(--u));font-weight:800}
.jdpp .bars>div>span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jdpp .bars i{display:block;height:calc(2.2*var(--u));border-radius:999px;background:linear-gradient(90deg,#ff8aa0,#e5484d);transform-origin:left;animation:jdpG .8s cubic-bezier(.2,.8,.3,1) both}
@keyframes jdpG{from{transform:scaleX(0)}}
.jdpp .bars small{font-size:calc(1.3*var(--u));opacity:.75;white-space:nowrap}
.jdpp .bl{margin:0;padding:0;list-style:none;display:grid;gap:calc(1.1*var(--u));counter-reset:b;font-size:calc(2*var(--u));font-weight:800}
.jdpp .bl li{counter-increment:b;display:grid;grid-template-columns:calc(3.6*var(--u)) 1fr;gap:calc(1.2*var(--u));align-items:center;word-break:keep-all}
.jdpp .bl li::before{content:counter(b);display:inline-flex;align-items:center;justify-content:center;width:calc(3.4*var(--u));height:calc(3.4*var(--u));border-radius:50%;background:#7c6cff;font-weight:900;font-size:calc(1.7*var(--u))}
.jdpp .bar{position:fixed;left:0;right:0;bottom:0;display:flex;align-items:center;gap:10px;padding:10px 16px;font-size:13px;opacity:.55;transition:opacity .3s}
.jdpp .bar:hover{opacity:1}
.jdpp .bar button{display:inline-flex;align-items:center;justify-content:center;height:34px;min-width:34px;padding:0 12px;border-radius:999px;border:1px solid #ffffff40;background:#ffffff14;color:#fff;font:inherit;font-weight:800;cursor:pointer;box-sizing:border-box;white-space:nowrap}
.jdpp .dots{display:flex;gap:6px;flex-wrap:wrap}.jdpp .dots i{width:8px;height:8px;border-radius:50%;background:#ffffff40;cursor:pointer}.jdpp .dots i.on{background:#fff}
.jdpp .pg{margin-left:auto;font-variant-numeric:tabular-nums;white-space:nowrap}
/* 작전판 (B) */
.jf .jdp>section.ops{background:#0d1512;color:#e6f2ec;border-color:#ffffff14;padding:0;overflow:visible}
.jf .jdp .ops .oh{display:flex;flex-wrap:wrap;gap:12px 20px;align-items:flex-end;justify-content:space-between;padding:20px 22px 16px;border-bottom:1px solid #ffffff12;border-radius:26px 26px 0 0;background:linear-gradient(135deg,#0f2a1f,#13382a)}
.jf .jdp .ops .k{font-size:12px;font-weight:800;letter-spacing:.14em;color:#7ee2ae}
.jf .jdp .ops h3{margin:4px 0 0;color:#fff}
.jf .jdp .ops .chips{display:flex;flex-wrap:wrap;gap:6px}
.jf .jdp .ops .cp{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:32px;line-height:32px;padding:0 14px;border-radius:999px;border:0;background:#ffffff10;color:#b9d6c7;font:inherit;font-size:13px;font-weight:800;white-space:nowrap;cursor:pointer;transition:background .2s,color .2s}
.jf .jdp .ops .cp:hover{background:var(--c);color:#fff}
.jf .jdp .ops .bw{display:grid;grid-template-columns:minmax(320px,440px) minmax(0,1fr);gap:22px;padding:20px 22px 24px}
.jf .jdp .ops .board{position:sticky;top:12px;align-self:start;background:#0f1f19;border:1px solid #ffffff14;border-radius:22px;padding:12px}
.jf .jdp .ops .b3{position:relative;width:100%;aspect-ratio:1/1;border-radius:16px;overflow:hidden;background:#17161f}
.jf .jdp .ops .bctl{display:flex;align-items:center;gap:10px;margin-top:10px}
.jf .jdp .ops .bnow{flex:1;min-width:0;font-size:14px;color:#c9dcd2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jf .jdp .ops .bnow b{color:#7ee2ae;font-variant-numeric:tabular-nums}
.jf .jdp .ops .bpl{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:34px;line-height:34px;padding:0 14px;border-radius:999px;border:0;background:#7ee2ae;color:#08231a;font:inherit;font-size:13px;font-weight:900;white-space:nowrap;cursor:pointer}
.jf .jdp .ops .bpat{display:flex;align-items:center;gap:6px;margin-top:10px;font-size:12.5px;font-weight:800;color:#9fbfb0;white-space:nowrap}
.jf .jdp .ops .bpat button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:32px;height:28px;line-height:28px;padding:0;border-radius:999px;border:1px solid #ffffff24;background:transparent;color:#c9dcd2;font:inherit;font-size:13px;font-weight:900;cursor:pointer}
.jf .jdp .ops .bpat button[aria-pressed=true]{background:#7ee2ae;border-color:#7ee2ae;color:#08231a}
.jf .jdp .ops .blg{display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:10px;font-size:12px;color:#8fb3a2}.jf .jdp .ops .blg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px;vertical-align:0}
.jf .jdp .ops .cards{display:grid;gap:12px;min-width:0}
.jf .jdp .ops .sc{position:relative;background:#121c18;border:1px solid #ffffff12;border-radius:18px;padding:16px 18px;opacity:.62;cursor:pointer;transition:opacity .25s,border-color .25s,box-shadow .25s;outline:none}
.jf .jdp .ops .sc::before{content:"";position:absolute;left:0;top:16px;bottom:16px;width:3px;border-radius:0 3px 3px 0;background:var(--cc);opacity:.8}
.jf .jdp .ops .sc.on,.jf .jdp .ops .sc:hover,.jf .jdp .ops .sc:focus-visible{opacity:1}
.jf .jdp .ops .sc.on{border-color:#7ee2ae88;box-shadow:0 0 0 3px #7ee2ae22}
.jf .jdp .ops .sc.hot{background:#1c1416;border-color:#ef444455}.jf .jdp .ops .sc.hot::before{background:#ef4444;width:4px}
.jf .jdp .ops .st{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.jf .jdp .ops .tm{font-size:24px;font-weight:900;color:#7ee2ae;letter-spacing:-.02em;font-variant-numeric:tabular-nums;white-space:nowrap}.jf .jdp .ops .sc.hot .tm{color:#ff8a9a}
.jf .jdp .ops .cs{font-size:12px;font-weight:700;color:#8fb3a2;white-space:nowrap}
.jf .jdp .ops .dc{margin-left:0}
.jf .jdp .ops h4{margin:6px 0 6px;font-size:17px;font-weight:900;letter-spacing:-.01em;color:#fff;word-break:keep-all}
.jf .jdp .ops .lk{font-size:13px;font-weight:700;margin-top:3px;word-break:keep-all}.jf .jdp .ops .lk.same{color:#fbbf24}.jf .jdp .ops .lk.nx{color:#7dd3fc}
.jf .jdp .ops p{margin:8px 0 0;font-size:14px;line-height:1.6;color:#c9dcd2;word-break:keep-all}
.jf .jdp .ops .rr{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:6px;margin-top:10px}
.jf .jdp .ops .rc{display:flex;gap:8px;align-items:center;background:#ffffff08;border-radius:10px;padding:7px 9px;font-size:13px;color:#dbe9e2;word-break:keep-all}
.jf .jdp .ops .rc b,.jdpp .rl b{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:42px;height:22px;line-height:22px;padding:1px 8px 0;border-radius:999px;background:color-mix(in srgb,var(--rc) 24%,#0d1512);color:color-mix(in srgb,var(--rc) 55%,#fff);font-size:12px;font-weight:900;white-space:nowrap;flex:none}
.jf .jdp .ops .warn{margin-top:10px;font-size:13px;font-weight:800;color:#ff9aaa;background:#3a1720;border-radius:10px;padding:7px 11px;word-break:keep-all}
@media (max-width:860px){.jf .jdp .ops .bw{grid-template-columns:minmax(0,1fr)}.jf .jdp .ops .board{top:6px;z-index:2}.jf .jdp .ops .b3{aspect-ratio:4/3}.jf .jdp .ops .blg{display:none}}
/* 한눈에 보기: 3D */
.jdpp .v3{position:relative;border-radius:calc(1.4*var(--u));overflow:hidden;background:#17161f}
.jdpp .pl3{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr);gap:calc(2*var(--u));flex:1;min-height:0}
.jdpp .pl3 .v3{height:100%;min-height:0}
.jdpp .side{display:flex;flex-direction:column;gap:calc(.9*var(--u));min-height:0;overflow:hidden auto;scrollbar-width:none}.jdpp .side>*{flex:none}
.jdpp .nowc{display:flex;gap:calc(1.4*var(--u));align-items:center;background:#ffffff12;border-radius:calc(1.4*var(--u));padding:calc(1.2*var(--u)) calc(1.4*var(--u))}
.jdpp .nowc .t{font-size:calc(3*var(--u));font-weight:900;color:#a5b4fc;font-variant-numeric:tabular-nums;white-space:nowrap;min-width:calc(8*var(--u))}
.jdpp .nowc b{display:block;font-size:calc(1.7*var(--u));line-height:1.3;word-break:keep-all}.jdpp .nowc p{margin:calc(.3*var(--u)) 0 0;font-size:calc(1.3*var(--u));line-height:1.5;opacity:.85;word-break:keep-all}
.jdpp .nextc{font-size:calc(1.3*var(--u));opacity:.85;word-break:keep-all}.jdpp .nextc span{color:#7dd3fc;font-weight:900;margin-right:calc(.5*var(--u))}
.jdpp .rl{display:grid;gap:calc(.5*var(--u))}.jdpp .rl div{display:flex;gap:calc(.8*var(--u));align-items:center;font-size:calc(1.35*var(--u));word-break:keep-all}
.jdpp .opt{display:flex;flex-wrap:wrap;gap:calc(1*var(--u));margin-top:auto;font-size:calc(1.2*var(--u));font-weight:800}
.jdpp .opt select{font:inherit;font-size:calc(1.2*var(--u));margin-left:calc(.5*var(--u));background:#ffffff18;color:#fff;border:1px solid #ffffff30;border-radius:999px;padding:calc(.3*var(--u)) calc(.8*var(--u))}
.jdpp .opt option{color:#111}
.jdpp .ex{font-size:calc(1.1*var(--u));opacity:.6;word-break:keep-all}
.jdpp .ipb{display:flex;align-items:center;gap:calc(1*var(--u));margin-top:calc(1.2*var(--u))}
.jdpp .ipb button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:calc(3.6*var(--u));min-width:calc(3.6*var(--u));padding:0 calc(1*var(--u));border-radius:999px;border:0;background:#fff;color:#1a1530;font:inherit;font-size:calc(1.4*var(--u));font-weight:900;cursor:pointer;white-space:nowrap}
.jdpp .ipb .spd{background:#ffffff1c;color:#fff}
.jdpp .trk{position:relative;flex:1;height:calc(3*var(--u));border-radius:calc(.8*var(--u));background:#ffffff0c;overflow:hidden}
.jdpp .trk i{position:absolute;top:0;bottom:0;background:color-mix(in srgb,var(--c) 26%,transparent);border-left:2px solid var(--c)}
.jdpp .trk em{position:absolute;top:30%;width:3px;height:40%;margin-left:-1.5px;border-radius:2px;background:#fff9}.jdpp .trk em.hot{background:#ff6b81;height:60%;top:20%}
.jdpp .trk input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.jdpp .trk::after{content:"";position:absolute;top:0;bottom:0;left:var(--p,0%);width:3px;background:#fff}
.jdpp .ipb{flex:none}.jdpp .ipb .tm{min-width:calc(10.5*var(--u));text-align:right;font-size:calc(1.3*var(--u));font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}
.jdpp .sub2{font-size:calc(1.45*var(--u));opacity:.8;margin:calc(-.6*var(--u)) 0 calc(1.2*var(--u));word-break:keep-all}
.jdpp .cmp{display:grid;grid-template-columns:1fr 1fr;gap:calc(1.6*var(--u));flex:1;min-height:0}
.jdpp .pn{display:flex;flex-direction:column;gap:calc(.8*var(--u));border-radius:calc(1.6*var(--u));padding:calc(1.2*var(--u));background:#ffffff0a;border:1px solid #ffffff18;min-height:0}
.jdpp .pn.bad{box-shadow:inset 0 3px 0 #ef4444}.jdpp .pn.good{box-shadow:inset 0 3px 0 #22c55e}
.jdpp .pn .lb{font-size:calc(1.6*var(--u));font-weight:900;white-space:nowrap}.jdpp .pn .lb small{font-size:calc(1.1*var(--u));opacity:.65;margin-left:calc(.6*var(--u));font-weight:700}
.jdpp .pn .v3{flex:1;min-height:0}
.jdpp .pn ul{margin:0;padding-left:calc(1.6*var(--u));font-size:calc(1.35*var(--u));line-height:1.6;word-break:keep-all}
/* ===== 1번 클린 문서형 (v1) ===== */
.jf .jdp.v1{gap:18px}
.jf .jdp.v1>section{background:#fff;border:1px solid #eceef3;box-shadow:0 14px 34px -26px #1d243366;border-radius:24px;padding:24px 28px}
.jf .jdp.v1 h3{font-size:19px;color:#1d2433}
.jf .jdp.v1>section.hero{background:#fff;color:#1d2433;display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:end;gap:18px 22px;padding:28px 32px}
.jf .jdp.v1 .hero .k{font-size:13px;font-weight:800;letter-spacing:0;opacity:1;color:#7c5cff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jf .jdp.v1 .hero h2{margin:6px 0 0;font-size:34px;font-weight:900;letter-spacing:-.03em;line-height:1.2;color:#1d2433;white-space:nowrap}
.jf .jdp.v1 .hero .sub{font-size:15px;font-weight:600;opacity:1;color:#667085;margin-top:8px;line-height:1.6;word-break:keep-all}
.jf .jdp.v1 .hero .prog{display:inline-block;margin-top:10px;font-size:13px;font-weight:800;color:#7c5cff}
.jf .jdp.v1 .tiles{display:flex;gap:10px}
.jf .jdp.v1 .tile{min-width:108px;background:#f5f6fa;border-radius:16px;padding:12px 16px;text-align:center}
.jf .jdp.v1 .tile b{display:block;font-size:26px;font-weight:900;letter-spacing:-.02em;color:#1d2433;font-variant-numeric:tabular-nums;white-space:nowrap}
.jf .jdp.v1 .tile b em{font-style:normal;font-size:15px;color:#98a2b3;margin-left:2px}
.jf .jdp.v1 .tile small{display:block;font-size:12px;font-weight:700;color:#667085;white-space:nowrap;margin-top:2px}
.jf .jdp.v1 .tile.bad b{color:#dc2626}
.jf .jdp.v1 .pptb{margin:0;background:#1d2433;color:#fff;box-shadow:0 10px 24px -14px #1d2433}
.jf .jdp.v1 .keys>div{background:#f7f8fb;border:0}
/* 작전판 */
.jf .jdp.v1>section.ops{background:#fff;color:#1d2433;border:1px solid #eceef3;padding:0;overflow:visible}
.jf .jdp.v1 .ops .oh{background:none;border-bottom:1px solid #f0f2f6;padding:22px 28px 16px}
.jf .jdp.v1 .ops .k{color:#7c5cff;letter-spacing:0;font-size:13px}
.jf .jdp.v1 .ops h3{color:#1d2433}
.jf .jdp.v1 .ops .cp{background:#f3f4f8;color:#344054;height:32px;line-height:32px;padding:0 14px}
.jf .jdp.v1 .ops .cp:hover{background:var(--c);color:#fff}
.jf .jdp.v1 .ops .bw{grid-template-columns:minmax(320px,430px) minmax(0,1fr);gap:28px;padding:22px 28px 28px}
.jf .jdp.v1 .ops .board{background:none;border:0;padding:0;top:12px}
.jf .jdp.v1 .ops .bx{background:#f5f6fa;border-radius:22px;padding:14px}
.jf .jdp.v1 .ops .b3{background:#eef0f5;aspect-ratio:1/1}
.jf .jdp.v1 .ops .bnow{color:#475467}.jf .jdp.v1 .ops .bnow b{color:#7c5cff}
.jf .jdp.v1 .ops .bpl{background:#1d2433;color:#fff}
.jf .jdp.v1 .ops .bpat{color:#667085}
.jf .jdp.v1 .ops .bpat button{background:#fff;border:1px solid #e3e7ee;color:#344054}
.jf .jdp.v1 .ops .bpat button[aria-pressed=true]{background:#1d2433;border-color:#1d2433;color:#fff}
.jf .jdp.v1 .ops .blg{display:flex;color:#667085}
.jf .jdp.v1 .orows{display:flex;flex-direction:column;min-width:0}
.jf .jdp.v1 .ops .sc{display:grid;grid-template-columns:92px minmax(0,1fr);gap:14px;background:none;border:0;border-bottom:1px solid #f0f2f6;border-radius:0;padding:16px 12px;opacity:1;box-shadow:none;transition:background .25s}
.jf .jdp.v1 .ops .sc::before{display:none}
.jf .jdp.v1 .ops .sc:hover{background:#fafbfd}
.jf .jdp.v1 .ops .sc.on{background:#f6f4ff;border-radius:16px;border-bottom-color:transparent;box-shadow:none}
.jf .jdp.v1 .ops .sc.hot{background:none}
.jf .jdp.v1 .ops .sc.hot.on{background:#fff4f4}
.jf .jdp.v1 .ops .tm{font-size:22px;font-weight:900;color:var(--cc);white-space:nowrap;line-height:1.3}
.jf .jdp.v1 .ops .tm small{font-size:12px;margin-left:1px}
.jf .jdp.v1 .ops .sc.hot .tm{color:#dc2626}
.jf .jdp.v1 .ops .hd{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.jf .jdp.v1 .ops h4{margin:0;font-size:17px;color:#1d2433}
.jf .jdp.v1 .ops .cs{color:#98a2b3}
.jf .jdp.v1 .ops .dc{background:#fee2e2;color:#b91c1c;margin:0}
.jf .jdp.v1 .ops p.al{margin:4px 0 0;font-size:14px;color:#475467}
.jf .jdp.v1 .ops .det{display:grid;grid-template-rows:0fr;transition:grid-template-rows .35s cubic-bezier(.2,.8,.3,1)}
.jf .jdp.v1 .ops .det>div{overflow:hidden;min-height:0}
.jf .jdp.v1 .ops .sc.on .det{grid-template-rows:1fr}
.jf .jdp.v1 .ops .lk{display:flex;gap:8px;font-size:13.5px;color:#475467;margin-top:8px}
.jf .jdp.v1 .ops .lk b{flex:none;white-space:nowrap;font-weight:900}
.jf .jdp.v1 .ops .lk.same b{color:#b45309}.jf .jdp.v1 .ops .lk.nx b{color:#0369a1}
.jf .jdp.v1 .ops .rr{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.jf .jdp.v1 .ops .rc{display:inline-flex;gap:7px;align-items:center;background:#fff;border:1px solid #eceef3;border-radius:999px;padding:3px 12px 3px 3px;font-size:13px;color:#344054}
.jf .jdp.v1 .ops .rc b{color:#fff;background:var(--rc);min-width:40px}
.jf .jdp.v1 .ops .warn{color:#b91c1c;background:#fff1f1}
/* 우리 플레이 타임라인 */
.jf .jdp.v1 .tl .tlh{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:10px 18px}
.jf .jdp.v1 .tl .k{font-size:13px;font-weight:800;color:#7c5cff}
.jf .jdp.v1 .tl h3{margin:4px 0 0;font-size:22px}
.jf .jdp.v1 .tl h3 small{font-size:14px;color:#667085;font-weight:600}
.jf .jdp.v1 .tl h3 .g{color:#16a34a}.jf .jdp.v1 .tl h3 .r{color:#dc2626}
.jf .jdp.v1 .tl .sel{font-size:13px;font-weight:800;color:#475467;white-space:nowrap}
.jf .jdp .dd{position:relative;display:flex;align-items:center;gap:8px;flex:none}.jf .jdp .ddk{font-size:12.5px;font-weight:700;color:#7a8194;white-space:nowrap}.jf .jdp .ddb{display:inline-flex;align-items:center;gap:10px;height:36px;box-sizing:border-box;padding:0 14px 0 16px;border-radius:999px;border:1px solid #e3e7ee;background:#fff;font:inherit;font-size:13px;font-weight:800;color:#1d2433;cursor:pointer;white-space:nowrap;box-shadow:0 2px 8px -4px rgba(29,36,51,.18);transition:border-color .15s,box-shadow .15s}.jf .jdp .ddb:hover,.jf .jdp .dd.open .ddb{border-color:#b9adff;box-shadow:0 0 0 3px rgba(124,92,255,.14)}.jf .jdp .ddb svg{color:#7c5cff;transition:transform .2s}.jf .jdp .dd.open .ddb svg{transform:rotate(180deg)}.jf .jdp .ddl{position:absolute;right:0;top:44px;z-index:30;width:260px;max-height:340px;overflow:auto;padding:6px;border-radius:16px;background:#fff;border:1px solid #e6e8ef;box-shadow:0 18px 40px -14px rgba(29,36,51,.35);opacity:0;transform:translateY(-6px) scale(.98);transform-origin:top right;pointer-events:none;transition:opacity .16s,transform .16s}.jf .jdp .dd.open .ddl{opacity:1;transform:none;pointer-events:auto}.jf .jdp .ddg{display:flex;align-items:center;justify-content:space-between;padding:8px 10px 4px;font-size:11.5px;font-weight:800;color:#7a8194;white-space:nowrap}.jf .jdp .ddg small{font-size:11px;font-weight:700;color:#a3a9b8}.jf .jdp .ddo{display:grid;grid-template-columns:40px 1fr 50px 14px;align-items:center;gap:8px;width:100%;height:34px;box-sizing:border-box;padding:0 10px;border:0;border-radius:10px;background:none;font:inherit;font-size:13px;color:#1d2433;cursor:pointer;white-space:nowrap;text-align:left}.jf .jdp .ddo:hover{background:#f4f2ff}.jf .jdp .ddo.on{background:#7c5cff;color:#fff}.jf .jdp .ddo b{font-weight:800}.jf .jdp .ddo .pc{text-align:right;font-variant-numeric:tabular-nums;font-weight:700}.jf .jdp .ddo i{height:6px;border-radius:99px;background:#eceef4;overflow:hidden}.jf .jdp .ddo i em{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#8f7bff,#5ad1a0)}.jf .jdp .ddo.on i{background:rgba(255,255,255,.3)}.jf .jdp .ddo.on i em{background:#fff}.jf .jdp .ddo .bs{color:#f5a524;font-size:12px}.jf .jdp .ddo.on .bs{color:#ffe08a}@media(max-width:860px){.jf .jdp .ddl{right:auto;left:0;transform-origin:top left}.jf .jdp .ddk{display:none}}.jf .jdp.v1 .tl .sel select{margin-left:6px;height:34px;border-radius:999px;border:1px solid #e3e7ee;background:#fff;padding:0 12px;font:inherit;font-weight:700;color:#1d2433}
.jf .jdp.v1 .tls{position:relative;height:156px;margin:18px 22px 0}
.jf .jdp.v1 .tls .rail{position:absolute;left:0;right:0;top:75px;height:6px;border-radius:3px;background:#eef0f4;overflow:hidden}
.jf .jdp.v1 .tls .rail i{position:absolute;top:0;bottom:0;opacity:.85}
.jf .jdp.v1 .tls .end{position:absolute;top:0;bottom:0;width:0;margin-left:-1px;border-left:2px dashed #1d243388}
.jf .jdp.v1 .tls .end::after{content:"전멸";position:absolute;top:66px;left:4px;display:inline-flex;align-items:center;height:20px;line-height:20px;padding:0 7px;border-radius:999px;background:#1d2433;color:#fff;font-size:11px;font-weight:900;white-space:nowrap}
.jf .jdp.v1 .ti{position:absolute;top:0;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:3px;background:none;border:0;padding:0;cursor:pointer;font:inherit}
.jf .jdp.v1 .ti.dn{top:94px;flex-direction:column-reverse}
.jf .jdp.v1 .ti::after{content:"";position:absolute;left:50%;width:2px;height:12px;background:#d0d5dd;top:58px}
.jf .jdp.v1 .ti.dn::after{top:-14px}
.jf .jdp.v1 .ti .o{display:flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:50%;font-size:19px;background:#ecfdf3;border:2.5px solid #22c55e;transition:transform .2s,box-shadow .2s}
.jf .jdp.v1 .ti.bad .o{background:#fef2f2;border-color:#ef4444}
.jf .jdp.v1 .ti.na .o{background:#f2f4f7;border-color:#d0d5dd;filter:grayscale(1);opacity:.6}
.jf .jdp.v1 .ti:hover .o{transform:scale(1.08)}
.jf .jdp.v1 .fl li.ok small{color:#0369a1}.jf .jdp.v1 .ti.ice{top:68px;z-index:2}.jf .jdp.v1 .ti.ice::after{display:none}.jf .jdp.v1 .ti.ice .o{display:block;text-align:center;box-sizing:border-box;width:24px;height:24px;line-height:19px;padding-top:1px;font-size:11px;font-weight:900;color:#0369a1;background:#e0f2fe;border:2px solid #38bdf8;box-shadow:0 0 0 2px #fff}.jf .jdp.v1 .ti.ice.bad .o{color:#b91c1c;background:#fee2e2;border-color:#ef4444}.jf .jdp.v1 .tls .ilg{position:absolute;right:0;top:86px;font-size:11px;font-weight:700;color:#98a2b3;white-space:nowrap}.jf .jdp.v1 .ti.on .o{box-shadow:0 0 0 4px #7c5cff55}
.jf .jdp.v1 .ti .n{font-size:11.5px;font-weight:800;white-space:nowrap;color:#166534}
.jf .jdp.v1 .ti.bad .n{color:#b91c1c}.jf .jdp.v1 .ti.na .n{color:#98a2b3}
.jf .jdp.v1 .tl .hint{margin:8px 0 0;font-size:12.5px;color:#98a2b3;word-break:keep-all}
.jf .jdp.v1 .lanes{display:grid;grid-template-rows:0fr}
.jf .jdp.v1 .lanes.open{grid-template-rows:1fr;margin-top:14px;animation:jdpLn .4s cubic-bezier(.2,.8,.3,1)}
@keyframes jdpLn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
.jf .jdp.v1 .lanes>div{overflow:hidden;min-height:0}
.jf .jdp.v1 .lanes.open>div{background:#f7f8fb;border-radius:18px;padding:16px 18px}
.jf .jdp.v1 .lh{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px}
.jf .jdp.v1 .lh b{font-size:16px;white-space:nowrap}.jf .jdp.v1 .lh span{font-size:13.5px;color:#b91c1c;font-weight:700}
.jf .jdp.v1 .lh .lx{margin-left:auto;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;border:0;background:#fff;cursor:pointer;font-size:13px}
.jf .jdp.v1 .lg{position:relative}
.jf .jdp.v1 .ln{display:grid;grid-template-columns:64px minmax(0,1fr);align-items:center;height:30px}
.jf .jdp.v1 .ln .lb{font-size:13px;font-weight:900;white-space:nowrap}
.jf .jdp.v1 .lb.r-T{color:#2563eb}.jf .jdp.v1 .lb.r-H{color:#16a34a}.jf .jdp.v1 .lb.r-D{color:#dc2626}
.jf .jdp.v1 .ln .tr{position:relative;height:22px}
.jf .jdp.v1 .ln .tr>i{position:absolute;top:2px;bottom:2px;border-radius:6px;font-style:normal;font-size:11px;font-weight:800;line-height:18px;padding-left:4px;white-space:nowrap;overflow:hidden;color:#0c4a6e}
.jf .jdp.v1 .ln .tr>i.alive{top:0;bottom:0;background:#fff;border-radius:7px}
.jf .jdp.v1 .ln .tr>i.ice{background:#bae6fd}.jf .jdp.v1 .ln .tr>i.ice.long{background:#fecaca;color:#7f1d1d}
.jf .jdp.v1 .ln .tr>i.fire{background:#fed7aa;top:6px;bottom:6px;color:transparent}
.jf .jdp.v1 .ln .tr>i.lit{background:#fde68a;color:#713f12}
.jf .jdp.v1 .ln .dd{position:absolute;top:50%;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:#ef4444;font-size:12px}
.jf .jdp.v1 .ln.ax{height:18px}.jf .jdp.v1 .ln.ax em{position:absolute;transform:translateX(-50%);font-style:normal;font-size:11px;font-weight:700;color:#98a2b3}
.jf .jdp.v1 .lg .win{position:absolute;top:18px;bottom:0;background:#7c5cff14;border-radius:8px}
.jf .jdp.v1 .lg .now{position:absolute;top:18px;bottom:0;width:2px;margin-left:-1px;background:#7c5cff}
.jf .jdp.v1 .tlb{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;margin-top:18px}
.jf .jdp.v1 .tlb>div{background:#f7f8fb;border-radius:18px;padding:16px 18px;min-width:0}
.jf .jdp.v1 .tlb h4{margin:0 0 8px;font-size:15px;font-weight:900}.jf .jdp.v1 .tlb h4 small{font-size:12px;color:#98a2b3;font-weight:600;margin-left:4px}
.jf .jdp.v1 .fl ol{list-style:none;margin:0;padding:0;max-height:330px;overflow:auto}
.jf .jdp.v1 .fl li{display:grid;grid-template-columns:62px 24px minmax(0,1fr);gap:6px;align-items:start;padding:8px 0;border-bottom:1px solid #eceef3;font-size:14px}
.jf .jdp.v1 .fl li .t{font-weight:900;color:#667085;font-variant-numeric:tabular-nums;white-space:nowrap}
.jf .jdp.v1 .fl li small{display:block;font-size:12.5px;color:#b91c1c;font-weight:700;word-break:keep-all}
.jf .jdp.v1 .fl li.ok b{color:#344054;font-weight:700}
.jf .jdp.v1 .mxw{overflow-x:auto}
.jf .jdp.v1 .mx{display:grid;gap:5px 4px;align-items:center;justify-items:center;width:max-content}
.jf .jdp.v1 .mx .th{font-size:12px;font-weight:800;color:#98a2b3;line-height:1.15;text-align:center;white-space:nowrap}.jf .jdp.v1 .mx .th small{display:block;height:13px;font-size:10.5px;font-weight:700;overflow:visible}.jf .jdp.v1 .mx .th.nd{box-shadow:inset 1px 0 0 #e3e7ee}.jf .jdp.v1 .mx .th.on{color:#7c5cff}
.jf .jdp.v1 .mx .rn{justify-self:start;font-size:13px;font-weight:800;white-space:nowrap;padding-right:10px;color:#344054}
.jf .jdp.v1 .mx i{display:block;width:22px;height:22px;border-radius:6px;background:#22c55e}
.jf .jdp.v1 .mx i.bad{background:#ef4444}.jf .jdp.v1 .mx i.na{background:#e4e7ec}
.jf .jdp.v1 .mx i.on{box-shadow:0 0 0 2px #fff,0 0 0 4px #7c5cff}
@media (max-width:860px){.jf .jdp.v1>section{padding:18px 16px}.jf .jdp.v1>section.hero{grid-template-columns:1fr;padding:20px 16px}.jf .jdp.v1 .hero h2{font-size:27px;white-space:normal}.jf .jdp.v1 .tiles{flex-wrap:wrap}.jf .jdp.v1 .tile{flex:1;min-width:90px}
 .jf .jdp.v1 .ops .bw{grid-template-columns:minmax(0,1fr);padding:14px 16px}.jf .jdp.v1 .ops .b3{aspect-ratio:4/3}.jf .jdp.v1 .ops .sc{grid-template-columns:70px minmax(0,1fr);padding:14px 8px}
 .jf .jdp.v1 .tlsw{overflow-x:auto;margin:0 -16px;padding:0 16px}.jf .jdp.v1 .tls{width:760px;margin:14px 22px 6px}.jf .jdp.v1 .tlb{grid-template-columns:minmax(0,1fr)}}
/* ===== 한눈에 보기: 밝은 문서형 ===== */
.jdpp{background:#f4f5f9;color:#1d2433}
.jdpp .kk{color:#7c5cff;opacity:1;letter-spacing:0}
.jdpp .sub,.jdpp .sub2{color:#667085;opacity:1}
.jdpp .gl{background:#fff;border:1px solid #eceef3;box-shadow:0 10px 28px -22px #1d243366}
.jdpp .row{background:#fff;border:1px solid #eceef3}
.jdpp .row.hot{background:#fff4f4;border-color:#fecaca}
.jdpp .row .t{color:#7c5cff}.jdpp .row .t small{color:#667085}
.jdpp .row .nw{color:#b45309}.jdpp .row .nx{color:#0369a1}.jdpp .row .tp{color:#b91c1c}
.jdpp .pg2 dt{color:#7c5cff}
.jdpp .bars i{background:linear-gradient(90deg,#fca5a5,#ef4444)}
.jdpp .bar button{border:1px solid #d0d5dd;background:#fff;color:#1d2433}
.jdpp .dots i{background:#d0d5dd}.jdpp .dots i.on{background:#1d2433}
.jdpp .rl b{background:var(--rc);color:#fff}
.jdpp .v3{background:#eef0f5}
.jdpp .nowc{background:#fff;border:1px solid #eceef3}
.jdpp .nowc .t{color:#7c5cff}.jdpp .nextc span{color:#0369a1}
.jdpp .opt select{background:#fff;color:#1d2433;border:1px solid #d0d5dd}
.jdpp .ipb button{background:#1d2433;color:#fff}.jdpp .ipb .spd{background:#fff;color:#1d2433;border:1px solid #d0d5dd}
.jdpp .trk{background:#e9ecf2}.jdpp .trk em{background:#1d243366}.jdpp .trk::after{background:#1d2433}
.jdpp .cmp{align-items:stretch}
.jdpp .pn{background:#fff;border:1px solid #eceef3;box-shadow:0 12px 30px -22px #1d243366}
.jdpp .pn.bad{box-shadow:inset 0 5px 0 #ef4444,0 12px 30px -22px #1d243366}.jdpp .pn.good{box-shadow:inset 0 5px 0 #16a34a,0 12px 30px -22px #1d243366}
.jdpp .pn.bad .lb{color:#dc2626}.jdpp .pn.good .lb{color:#16a34a}
.jdpp .pn ul{color:#344054}
.jdpp .sl.cmpS{position:fixed;inset:0 0 54px 0;padding:18px 22px 6px}.jdpp .sl.cmpS .hd{display:flex;align-items:baseline;gap:calc(1.4*var(--u));min-width:0}.jdpp .sl.cmpS .hd h2{margin:0;font-size:clamp(18px,calc(2.1*var(--u)),34px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.jdpp .sl.cmpS .hd .kk{flex:none;font-size:calc(1.1*var(--u));letter-spacing:.04em;white-space:nowrap}.jdpp .sl.cmpS .sub2{margin:calc(.3*var(--u)) 0 calc(.8*var(--u));font-size:calc(1.15*var(--u));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jdpp .sl.cmpS .cmp{flex:1;min-height:0;width:100%;gap:calc(1*var(--u))}.jdpp .sl.cmpS .pn{padding:calc(.7*var(--u));gap:calc(.5*var(--u));height:100%;box-sizing:border-box}.jdpp .sl.cmpS .pn .lb{font-size:calc(1.3*var(--u))}.jdpp .sl.cmpS .pn .v3{flex:1;min-height:0;width:100%;border-radius:calc(1*var(--u))}.jdpp .sl.cmpS .pn ul{font-size:clamp(12px,calc(1.15*var(--u)),18px);line-height:1.5;height:calc(4.6*var(--u));min-height:52px;overflow:auto;flex:none}/* 시안 C · 한 장 한 메시지 */
.jdpp{background:#fbfaf7;color:#111}
.jdpp .kk{color:#7c5cff;font-weight:900;letter-spacing:.1em}
.jdpp h1,.jdpp h2{color:#111;letter-spacing:-.03em}
.jdpp h2 u,.jdpp h1 u{text-decoration:none;background:linear-gradient(transparent 62%,#ffe08a 0)}
.jdpp .sub,.jdpp .sub2{color:#666}
.jdpp .gl,.jdpp .row,.jdpp .nowc{background:#fff;border:0;box-shadow:0 20px 40px -30px #0005}
.jdpp .bar button{background:#fff;border:1px solid #ddd8cc;color:#111}.jdpp .dots i{background:#ddd8cc}.jdpp .dots i.on{background:#111}
.jdpp .v3{background:#f1efe9}
.jdpp .top{display:flex;align-items:baseline;gap:calc(1.6*var(--u));min-width:0}
.jdpp .top .no{flex:none;font-weight:900;color:#7c5cff;font-size:calc(1.4*var(--u));letter-spacing:.1em;white-space:nowrap}
.jdpp .top h2{margin:0;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:clamp(20px,calc(2.8*var(--u)),44px)}
.jdpp .top .ts{margin-left:auto;flex:none;color:#888;font-weight:800;font-size:calc(1.2*var(--u));white-space:nowrap}
.jdpp .bt{display:grid;grid-template-columns:repeat(3,1fr);gap:calc(1.6*var(--u));margin-top:calc(2.4*var(--u))}
.jdpp .bt>div{border-top:3px solid #111;padding-top:calc(.9*var(--u));display:flex;align-items:baseline;gap:calc(1*var(--u));min-width:0}
.jdpp .bt b{font-size:calc(3.4*var(--u));font-weight:900;letter-spacing:-.02em;white-space:nowrap;font-variant-numeric:tabular-nums}.jdpp .bt b em{font-style:normal;font-size:.5em;color:#999;margin-left:2px}
.jdpp .bt span{color:#666;font-weight:700;font-size:calc(1.3*var(--u));white-space:nowrap;word-break:keep-all}
.jdpp .sl.cvS{justify-content:center}
.jdpp .sl.cvS h1.cvh{font-size:calc(9*var(--u));line-height:1.02;margin:calc(1.2*var(--u)) 0 calc(1.4*var(--u))}
.jdpp .sl.cvS .sub{font-size:calc(1.8*var(--u));color:#555;word-break:keep-all}
.jdpp .hint2{margin-top:calc(2*var(--u));color:#aaa;font-weight:700;font-size:calc(1.1*var(--u))}
/* 비교 장 */
.jdpp .sl.cmpS{background:#fbfaf7;padding:18px 24px 8px}
.jdpp .sl.cmpS .sub2{margin:calc(.4*var(--u)) 0 calc(.9*var(--u));font-size:calc(1.2*var(--u));color:#777}
.jdpp .sl.cmpS .cmp{grid-template-columns:1fr calc(3.4*var(--u)) 1fr;gap:calc(.6*var(--u));align-items:stretch}
.jdpp .sl.cmpS .arw{align-self:center;text-align:center;font-size:calc(2.6*var(--u));font-weight:900;color:#c5c0b3}
.jdpp .sl.cmpS .pn,.jdpp .sl.cmpS .pn.bad,.jdpp .sl.cmpS .pn.good{position:relative;background:#fff;border:0;border-radius:22px;box-shadow:0 20px 40px -30px #0006;padding:calc(.6*var(--u))}
.jdpp .sl.cmpS .pn .lb{position:absolute;z-index:2;left:calc(1.2*var(--u));top:calc(1*var(--u));display:inline-flex;align-items:center;box-sizing:border-box;height:calc(2.6*var(--u));line-height:calc(2.6*var(--u));padding:0 calc(1*var(--u));border-radius:999px;font-size:calc(1.25*var(--u));font-weight:900;white-space:nowrap}
.jdpp .sl.cmpS .pn .lb small{font-size:.78em;margin-left:calc(.5*var(--u));opacity:.75}
.jdpp .sl.cmpS .pn .lb.x{background:#fee2e2;color:#b91c1c}.jdpp .sl.cmpS .pn .lb.o{background:#dcfce7;color:#15803d}
.jdpp .sl.cmpS .pn .v3{border-radius:16px}
.jdpp .sl.cmpS .pn ul{color:#333;height:calc(4*var(--u));min-height:46px}
.jdpp .sl.cmpS .bt.sm{margin-top:calc(.8*var(--u));gap:calc(1.2*var(--u))}.jdpp .sl.cmpS .bt.sm>div{padding-top:calc(.4*var(--u))}.jdpp .sl.cmpS .bt.sm b{font-size:calc(2*var(--u))}.jdpp .sl.cmpS .bt.sm span{font-size:calc(1.1*var(--u))}
/* 롤 칩 · 강조 */
.jdpp .ipl{display:flex;flex-direction:column;flex:1;min-height:0;margin-top:calc(1*var(--u))}
.jdpp .rch{display:flex;gap:calc(.4*var(--u))}.jdpp .rch button.rch-b.rch-b{flex:1 1 auto;padding:0 calc(.3*var(--u))}
.jdpp .opt label.optl.optl,.jf .jdp .ipl .opt label.optl.optl{display:inline-flex;align-items:center;gap:0;margin:0;font:inherit;color:inherit;white-space:nowrap}.jdpp .trk input.trk-i.trk-i,.jf .jdp .ipl .trk input.trk-i.trk-i{padding:0;border:0;border-radius:0;min-height:0}
.jdpp .rch button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:calc(2.6*var(--u));line-height:calc(2.6*var(--u));padding:0 calc(1*var(--u));border-radius:999px;border:1.5px solid #ddd8cc;background:#fff;color:#333;font:inherit;font-size:calc(1.2*var(--u));font-weight:900;white-space:nowrap;cursor:pointer;transition:background .2s,color .2s,border-color .2s}
.jdpp .rch button[aria-pressed=true]{background:var(--rc,#111);border-color:var(--rc,#111);color:#fff}
.jdpp .rl div{transition:opacity .25s}.jdpp .rl div.dim{opacity:.3}.jdpp .rl div.me{font-weight:900;background:#ffe08a66;border-radius:8px;padding:2px 6px}
/* 타임라인 장 */
.jdpp .sl.tlS{overflow:auto}
.jdpp .tlw{margin-top:calc(1.2*var(--u));min-width:0}
.jdpp .tlw .jdp.v1>section{box-shadow:0 20px 40px -30px #0005;border:0}
/* 페이지 결론 재생기 */
.jf .jdp.v1>section.fin{background:#fbfaf7}
.jf .jdp .fin>.k{color:#7c5cff;font-weight:900;font-size:13px;letter-spacing:.1em}.jf .jdp .fin h3{margin:4px 0 12px}.jf .jdp .fin h3 small{font-size:13px;color:#888;font-weight:700;margin-left:8px}
.jf .jdp .fin h4{margin:18px 0 8px;font-size:15px}
.jf .jdp .ipl .pl3{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:16px}
.jf .jdp .ipl .v3{position:relative;height:min(62vh,560px);border-radius:18px;overflow:hidden;background:#f1efe9}
.jf .jdp .ipl .side{display:flex;flex-direction:column;gap:10px;min-width:0}
.jf .jdp .ipl .rch{display:flex;flex-wrap:wrap;gap:6px}
.jf .jdp .ipl .rch button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:28px;line-height:28px;padding:0 12px;border-radius:999px;border:1.5px solid #ddd8cc;background:#fff;color:#333;font:inherit;font-size:13px;font-weight:900;white-space:nowrap;cursor:pointer;transition:background .2s,color .2s}
.jf .jdp .ipl .rch button[aria-pressed=true]{background:var(--rc,#111);border-color:var(--rc,#111);color:#fff}
.jf .jdp .ipl .nowc{display:flex;gap:12px;align-items:center;background:#fff;border-radius:14px;padding:12px 14px;box-shadow:0 14px 30px -24px #0005}
.jf .jdp .ipl .nowc .t{font-size:26px;font-weight:900;color:#7c5cff;font-variant-numeric:tabular-nums;white-space:nowrap;min-width:78px}
.jf .jdp .ipl .nowc b{display:block;font-size:15px;line-height:1.35;word-break:keep-all}.jf .jdp .ipl .nowc p{margin:3px 0 0;font-size:13px;line-height:1.5;color:#555;word-break:keep-all}
.jf .jdp .ipl .nextc{font-size:13px;color:#555;word-break:keep-all}.jf .jdp .ipl .nextc span{color:#0369a1;font-weight:900;margin-right:6px}
.jf .jdp .ipl .rl{display:grid;gap:6px}.jf .jdp .ipl .rl div{display:flex;gap:8px;align-items:center;font-size:13.5px;word-break:keep-all;transition:opacity .25s}
.jf .jdp .ipl .rl b{flex:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:1.5px 8px 0;border-radius:999px;background:var(--rc);color:#fff;font-size:11.5px;white-space:nowrap}
.jf .jdp .ipl .rl div.dim{opacity:.3}.jf .jdp .ipl .rl div.me{font-weight:900;background:#ffe08a66;border-radius:8px;padding:2px 6px}
.jf .jdp .ipl .opt{display:flex;flex-wrap:wrap;gap:8px;margin-top:auto;font-size:13px;font-weight:800}.jf .jdp .ipl .opt select{font:inherit;margin-left:6px;border:1px solid #ddd8cc;border-radius:999px;padding:3px 10px;background:#fff}
.jf .jdp .ipl .ex{font-size:12px;color:#999;word-break:keep-all}
.jf .jdp .ipl .ipb{display:flex;align-items:center;gap:10px;margin-top:12px}
.jf .jdp .ipl .ipb button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:36px;min-width:36px;padding:0 10px;border-radius:999px;border:0;background:#111;color:#fff;font:inherit;font-weight:900;cursor:pointer}
.jf .jdp .ipl .ipb .spd{background:#fff;color:#111;border:1px solid #ddd8cc}
.jf .jdp .ipl .trk{position:relative;flex:1;height:30px;border-radius:8px;background:#ece9e1;overflow:hidden}
.jf .jdp .ipl .trk i{position:absolute;top:0;bottom:0;background:color-mix(in srgb,var(--c) 26%,transparent);border-left:2px solid var(--c)}
.jf .jdp .ipl .trk em{position:absolute;top:30%;width:3px;height:40%;margin-left:-1.5px;border-radius:2px;background:#1112}.jf .jdp .ipl .trk em.hot{background:#ef4444;height:60%;top:20%}
.jf .jdp .ipl .trk input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.jf .jdp .ipl .trk::after{content:"";position:absolute;top:0;bottom:0;left:var(--p,0%);width:3px;background:#111}
.jf .jdp .ipl .tm{min-width:104px;text-align:right;font-size:13px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}
@media (max-width:760px){.jf .jdp .ipl .pl3{grid-template-columns:1fr}.jf .jdp .ipl .v3{height:62vw}}
@media (max-width:760px){.jdpp .sl.cmpS .cmp{grid-template-columns:1fr}.jdpp .sl.cmpS .arw{display:none}.jdpp .top .ts{display:none}.jdpp .sl.cvS h1.cvh{font-size:calc(12*var(--u))}}
@media print{
.jdprint .pg{min-height:180mm;padding-bottom:10mm;box-sizing:border-box}
.jdprint .ft2{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:space-between;font-size:9.5px;color:#999;border-top:1px solid #e6e2f0;padding-top:3px}
.jdprint h1{font-size:30px}
.jdprint h2 small{font-size:12px}
.jdprint .lead{font-size:14.5px;line-height:1.7;margin:4px 0 14px}
.jdprint .kv{width:auto;min-width:60%;font-size:12px}.jdprint .kv th{width:26mm}
.jdprint .toc{grid-template-columns:1fr;max-width:150mm}
.jdprint .t1{font-size:11.5px}.jdprint .t1 td.n{white-space:nowrap;font-weight:800;color:#3b2e5a}
.jdprint .tt tr.hot td{background:#fdf2f2}.jdprint .tt{font-size:10px;line-height:1.35}.jdprint .tt td,.jdprint .tt th{padding:2px 5px}.jdprint .rt td,.jdprint .rt th{padding:2px 4px}.jdprint .mech .figs{grid-template-columns:1fr 1fr}.jdprint .mech .two{grid-template-columns:1fr 108mm}
.jdprint .tt td:nth-child(2){width:38%}
.jdprint .k4{padding-left:20px;font-size:13px}.jdprint .k4 li{margin:0 0 6px}.jdprint .k4 b{display:block}.jdprint .k4 span{color:#555}
.jdprint .mech .two{grid-template-columns:1fr 118mm}
.jdprint .mech p{font-size:12.5px;line-height:1.65}
.jdprint .sg{padding-left:20px}.jdprint .sg li::marker{content:counter(list-item) ". ";color:#15803d;font-weight:900}
.jdprint .sg li,.jdprint .wn li{font-size:12.5px;line-height:1.6}
.jdprint .rt td{font-size:10.5px}
.jdprint .pats .t1{font-size:10.5px;margin-top:4px}.jdprint .pats .t1 th{width:16mm}
}
/* 한눈에 보기: 기믹 설명을 한 장에 한 가지씩 */
.jdpp .sl.exS{justify-content:flex-start}
.jdpp .stag{display:inline-flex;align-items:center;justify-content:center;height:calc(3.4*var(--u));line-height:calc(3.4*var(--u));padding:0 calc(1.3*var(--u));border-radius:calc(1.7*var(--u));font-size:calc(1.6*var(--u));font-weight:900;color:#fff;vertical-align:middle;margin-left:calc(.6*var(--u));white-space:nowrap;box-sizing:border-box;padding-top:1.5px}
.jdpp .stag.ov{background:#6d4fd6}.jdpp .stag.sg{background:#15803d}.jdpp .stag.wn{background:#c2410c}
.jdpp .xlead{font-size:calc(2.5*var(--u));line-height:1.55;font-weight:700;word-break:keep-all;margin:calc(2.4*var(--u)) 0 calc(1.6*var(--u));max-width:92%}
.jdpp .xpts{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:calc(1.6*var(--u));margin:calc(1*var(--u)) 0}
.jdpp .xp{background:#fff;border-radius:calc(1.6*var(--u));padding:calc(2*var(--u)) calc(2.2*var(--u));box-shadow:0 10px 28px -20px #1d243366;border-top:calc(.6*var(--u)) solid #6d4fd6;display:flex;flex-direction:column;gap:calc(1*var(--u))}
.jdpp .xp b{width:calc(4.4*var(--u));height:calc(4.4*var(--u));border-radius:50%;background:#f1ecff;color:#6d4fd6;display:flex;align-items:center;justify-content:center;font-size:calc(2.3*var(--u));font-weight:900}
.jdpp .xp span{font-size:calc(2.2*var(--u));line-height:1.55;font-weight:700;word-break:keep-all}
.jdpp .xso{margin-top:calc(1.8*var(--u));background:#f1ecff;border-radius:calc(1.4*var(--u));padding:calc(1.5*var(--u)) calc(2*var(--u));font-size:calc(2.3*var(--u));font-weight:900;color:#3b2e5a;word-break:keep-all;line-height:1.5}
.jdpp .xst{margin-top:auto;align-self:flex-start;background:#fdf2f2;color:#b42318;border-radius:calc(1*var(--u));padding:calc(.9*var(--u)) calc(1.4*var(--u));font-size:calc(1.6*var(--u));font-weight:800}
.jdpp .xstep,.jdpp .xwarn{list-style:none;margin:calc(2.6*var(--u)) 0 0;padding:0;display:grid;gap:calc(1.6*var(--u))}
.jdpp .xstep li{display:flex;align-items:center;gap:calc(2*var(--u));background:#fff;border-radius:calc(1.6*var(--u));padding:calc(1.9*var(--u)) calc(2.4*var(--u));box-shadow:0 10px 28px -20px #1d243366;border-left:calc(.7*var(--u)) solid #15803d}
.jdpp .xstep b{flex:none;width:calc(5*var(--u));height:calc(5*var(--u));border-radius:50%;background:#15803d;color:#fff;display:flex;align-items:center;justify-content:center;font-size:calc(2.6*var(--u));font-weight:900}
.jdpp .xstep span,.jdpp .xwarn span{font-size:calc(2.35*var(--u));line-height:1.5;font-weight:700;word-break:keep-all}
.jdpp .xwarn li{display:flex;align-items:center;gap:calc(1.8*var(--u));background:#fff8f1;border:1px solid #fed7aa;border-radius:calc(1.6*var(--u));padding:calc(1.9*var(--u)) calc(2.4*var(--u))}
.jdpp .xwarn i{font-style:normal;font-size:calc(3*var(--u))}
.jdpp .xstep li,.jdpp .xwarn li,.jdpp .xp{opacity:0;transform:translateY(calc(1.4*var(--u)));transition:opacity .45s ease,transform .45s ease}
.jdpp .sl.cur .xstep li,.jdpp .sl.cur .xwarn li,.jdpp .sl.cur .xp{opacity:1;transform:none}
.jdpp .sl.cur li:nth-child(2),.jdpp .sl.cur .xp:nth-child(2){transition-delay:.12s}.jdpp .sl.cur li:nth-child(3),.jdpp .sl.cur .xp:nth-child(3){transition-delay:.24s}
@media (max-width:760px){.jdpp .xpts{grid-template-columns:1fr}}
/* 왼쪽 가장자리에 마우스 → 목차 */
.jdpp .tz{position:absolute;left:0;top:0;bottom:0;width:18px;z-index:30}
.jdpp .toc{position:absolute;left:0;top:0;bottom:0;width:300px;z-index:31;background:rgba(255,255,255,.96);backdrop-filter:blur(10px);box-shadow:12px 0 40px -18px #1d243366;transform:translateX(-102%);transition:transform .28s cubic-bezier(.2,.8,.2,1);overflow:auto;padding:18px 12px 24px}
.jdpp .toc.on{transform:none}
.jdpp .toc .tch{font-size:16px;font-weight:900;margin:0 6px 10px}
.jdpp .toc .tcg{font-size:12px;font-weight:800;color:#7c5cff;margin:12px 8px 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jdpp .toc ol{list-style:none;margin:0;padding:0}
.jdpp .toc button{width:100%;display:flex;align-items:center;gap:8px;border:0;background:none;border-radius:9px;padding:6px 8px;font:inherit;font-size:13px;color:#1d2433;text-align:left;cursor:pointer}
.jdpp .toc button:hover{background:#f1ecff}.jdpp .toc button.on{background:#6d4fd6;color:#fff}
.jdpp .toc button em{flex:none;font-style:normal;font-size:11px;font-weight:800;width:22px;text-align:right;opacity:.6}
.jdpp .toc button span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;word-break:keep-all}
/* 한눈에 보기: 문제 기믹 설명 장 */
.jdpp .sl.mxS{overflow:auto}
.jdpp .mlist{list-style:none;margin:calc(2*var(--u)) 0 0;padding:0;display:grid;gap:calc(1.1*var(--u))}
.jdpp .mlist li{display:flex;align-items:baseline;gap:calc(1.6*var(--u));padding:calc(1.2*var(--u)) calc(1.8*var(--u));background:#fff;border-radius:calc(1.2*var(--u));box-shadow:0 2px 10px #0000000f}
.jdpp .mlist b{font-size:calc(2.6*var(--u));color:#6d4fd6;font-weight:900}.jdpp .mlist span{flex:1;font-size:calc(2.1*var(--u));font-weight:800;word-break:keep-all}.jdpp .mlist em{font-style:normal;font-size:calc(1.5*var(--u));color:#777;white-space:nowrap}
.jdpp .m3{display:grid;grid-template-columns:1fr 1.15fr 1.15fr;gap:calc(1.6*var(--u));margin-top:calc(1.8*var(--u))}
.jdpp .m3 .c{background:#fff;border-radius:calc(1.2*var(--u));padding:calc(1.6*var(--u)) calc(1.8*var(--u));box-shadow:0 2px 10px #0000000f;border-top:calc(.5*var(--u)) solid #6d4fd6}
.jdpp .m3 .sg{border-top-color:#15803d}.jdpp .m3 .wn{border-top-color:#c2410c}
.jdpp .m3 h4{margin:0 0 calc(.8*var(--u));font-size:calc(1.9*var(--u));font-weight:900}
.jdpp .m3 p,.jdpp .m3 li{font-size:calc(1.6*var(--u));line-height:1.55;word-break:keep-all}
.jdpp .m3 ul{margin:0;padding-left:calc(2*var(--u))}.jdpp .m3 li{margin:0 0 calc(.5*var(--u))}.jdpp .m3 li b{color:#6d4fd6;margin-right:calc(.4*var(--u));white-space:nowrap}
@media (max-width:760px){.jdpp .m3{grid-template-columns:1fr}}
/* 개요 · 제안 · 주의사항 세 칸 */
.jdpp .mb3{display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:calc(1.6*var(--u));margin-top:calc(1.6*var(--u));align-items:stretch}
.jdpp .mb3 .b{background:#fff;border-radius:calc(1.4*var(--u));overflow:hidden;box-shadow:0 4px 18px #0000001a;display:flex;flex-direction:column}
.jdpp .mb3 h4{margin:0;display:flex;align-items:center;gap:calc(.8*var(--u));padding:calc(1.1*var(--u)) calc(1.8*var(--u));font-size:calc(2.2*var(--u));font-weight:900;color:#fff;white-space:nowrap}
.jdpp .mb3 h4 i,.jdprint .mb3 h4 i{font-style:normal}.jdpp .mb3 h4 small{margin-left:auto;font-size:calc(1.3*var(--u));font-weight:700;opacity:.88}
.jdpp .mb3 .ov h4,.jdprint .mb3 .ov h4{background:#6d4fd6}.jdpp .mb3 .sg h4,.jdprint .mb3 .sg h4{background:#15803d}.jdpp .mb3 .wn h4,.jdprint .mb3 .wn h4{background:#c2410c}
.jdpp .mb3 ul,.jdpp .mb3 ol{margin:0;padding:calc(1.4*var(--u)) calc(1.8*var(--u)) calc(.6*var(--u)) calc(3.6*var(--u))}
.jdpp .mb3 li{font-size:calc(1.65*var(--u));line-height:1.6;word-break:keep-all;margin:0 0 calc(.7*var(--u))}
.jdpp .mb3 .ovl,.jdprint .mb3 .ovl{list-style:none;padding-left:calc(1.8*var(--u))}.jdpp .mb3 .ovl li.sub{padding-left:calc(1.2*var(--u))}
.jdpp .mb3 .ovl li.so{background:#f1ecff;border-radius:calc(.8*var(--u));padding:calc(.8*var(--u)) calc(1.1*var(--u));font-weight:800;color:#3b2e5a}
.jdpp .mb3 .st{margin:auto calc(1.8*var(--u)) calc(1.4*var(--u));padding:calc(.7*var(--u)) calc(1.1*var(--u));border-radius:calc(.8*var(--u));background:#fdf2f2;color:#b42318;font-weight:800;font-size:calc(1.4*var(--u))}
.jdpp .mb3 .sg li::marker,.jdprint .mb3 .sg li::marker{font-weight:900;color:#15803d}
.jdpp .mb3 .wn,.jdprint .mb3 .wn{background:#fff8f1}.jdpp .mb3 .wn li::marker,.jdprint .mb3 .wn li::marker{color:#c2410c}
@media (max-width:760px){.jdpp .mb3{grid-template-columns:1fr}}
@media print{
.jdprint .mb3{display:grid;grid-template-columns:1fr;gap:7px}
.jdprint .mb3 .b{border:1px solid #e6e2f0;border-radius:9px;overflow:hidden;break-inside:avoid}
.jdprint .mb3 h4{margin:0;border:0;display:flex;align-items:center;gap:6px;padding:4px 10px;font-size:13px;color:#fff;white-space:nowrap}
.jdprint .mb3 h4 small{margin-left:auto;font-size:10px;font-weight:700;opacity:.9}
.jdprint .mb3 ul,.jdprint .mb3 ol{margin:0;padding:6px 10px 2px 24px}
.jdprint .mb3 li{font-size:11.5px;line-height:1.55;margin:0 0 3px;word-break:keep-all}
.jdprint .mb3 .ovl li.sub{padding-left:8px}.jdprint .mb3 .ovl li.so{background:#f1ecff;border-radius:6px;padding:3px 7px;font-weight:800;color:#3b2e5a}
.jdprint .mb3 .st{margin:2px 10px 7px;padding:3px 7px;border-radius:6px;background:#fdf2f2;color:#b42318;font-weight:800;font-size:10.5px}
.jdprint .mb3 .ft{margin:4px 10px 8px;width:calc(100% - 20px)}
.jdprint .mb3 .b.sg{padding-left:0}.jdprint .mb3 .sg ol li::marker{content:counter(list-item) ". ";color:#15803d;font-weight:900}.jdprint .mb3 .wn ul{list-style:disc}.jdprint .mb3 ul.ovl{padding:6px 12px 2px 12px}
}
/* 택틱 제안서 (인쇄 → PDF) */
.jf .jdp .hbtn{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.jdprint{display:none}
@media print{
@page{size:A4 landscape;margin:11mm 12mm}
html.jprinting,html.jprinting body{background:#fff!important;height:auto!important;overflow:visible!important}
html.jprinting body>*:not(.jdprint){display:none!important}
html.jprinting .jdprint{display:block;color:#151320;font:13px/1.55 "Pretendard","Noto Sans KR",system-ui,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.jdprint .pg{break-after:page;page-break-after:always;position:relative}
.jdprint .pg:last-child{break-after:auto;page-break-after:auto}
.jdprint .k{font-size:11px;font-weight:800;letter-spacing:.06em;color:#6d4fd6;margin-bottom:4px}
.jdprint h1{font-size:32px;line-height:1.25;margin:6px 0 10px;font-weight:900;word-break:keep-all}
.jdprint h2{font-size:21px;margin:0 0 10px;font-weight:900;word-break:keep-all}
.jdprint h2 small{font-size:12px;color:#777;font-weight:600;margin-left:6px}
.jdprint h3{font-size:14px;margin:16px 0 6px;font-weight:900}
.jdprint h4{font-size:13px;margin:10px 0 4px;font-weight:900;color:#3b2e5a;border-left:3px solid #6d4fd6;padding-left:7px}
.jdprint p{margin:0 0 6px}
.jdprint .lead{font-size:14px;color:#444;max-width:780px}
.jdprint .nums{display:flex;gap:28px;margin:14px 0 6px;border-top:2px solid #111;padding-top:10px}
.jdprint .nums b{display:block;font-size:24px;font-weight:900;white-space:nowrap}.jdprint .nums b em{font-size:14px;color:#888;font-style:normal}
.jdprint .nums span{font-size:11px;color:#666;white-space:nowrap}
.jdprint .toc{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:1fr 1fr;gap:6px 22px}
.jdprint .toc li{display:flex;gap:10px;align-items:baseline;border-bottom:1px solid #e6e2f0;padding:5px 0}
.jdprint .toc b{color:#6d4fd6;font-size:15px}.jdprint .toc span{flex:1;font-weight:700}.jdprint .toc em{font-style:normal;color:#888;font-size:11px;white-space:nowrap}
.jdprint .meta{position:absolute;bottom:0;left:0;font-size:10px;color:#999}
.jdprint .cv{min-height:170mm}
.jdprint .hd{display:flex;align-items:baseline;gap:12px;border-bottom:2px solid #111;padding-bottom:6px;margin-bottom:8px}
.jdprint .hd .no{font-size:26px;font-weight:900;color:#6d4fd6}.jdprint .hd h2{flex:1;margin:0}.jdprint .hd .ts{font-size:11px;color:#777;white-space:nowrap}
.jdprint .two{display:grid;grid-template-columns:1fr 128mm;gap:14px;align-items:start}
.jdprint .figs{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.jdprint .figs .pf:only-child{grid-column:1/-1;max-width:80mm;justify-self:center}
.jdprint .pf{margin:0;border:1px solid #e3dfea;border-radius:8px;padding:4px 4px 6px;break-inside:avoid}
.jdprint .pf svg{display:block;width:100%;height:auto}
.jdprint .pf figcaption{font-size:10.5px;text-align:center;color:#555;white-space:nowrap}
.jdprint .pf .x{color:#b91c1c}.jdprint .pf .o{color:#15803d}
.jdprint ul{margin:0 0 4px;padding-left:18px}.jdprint li{margin:1px 0}
.jdprint .sg li::marker{content:"○  ";color:#15803d;font-weight:900}
.jdprint .wn li::marker{content:"!  ";color:#c2410c;font-weight:900}
.jdprint .wn li b{color:#6d4fd6;margin-right:4px;white-space:nowrap}
.jdprint table{border-collapse:collapse;width:100%;font-size:10.5px;margin:6px 0}.jdprint .ft{break-inside:avoid}.jdprint tr{break-inside:avoid}
.jdprint th,.jdprint td{border:1px solid #ddd8e8;padding:3px 6px;text-align:left;vertical-align:top}
.jdprint .k{color:#e8571c}.jdprint h4{border-left-color:#ff6b2c}.jdprint .toc b{color:#ff6b2c}
.jdprint .cvb{height:186mm;display:grid;grid-template-rows:1fr 58mm;border-radius:6px;overflow:hidden;break-inside:avoid}
.jdprint .cvb .top{background:#ff6b2c;position:relative;padding:14mm 16mm;color:#fff}
.jdprint .cvb .num{position:absolute;right:10mm;top:-6mm;font-size:84mm;font-weight:900;line-height:1;color:#ffffff38;letter-spacing:-4mm}
.jdprint .cvb .k2{font-weight:900;font-size:12px;letter-spacing:.25em}
.jdprint .cvb h1{position:absolute;left:16mm;bottom:12mm;margin:0;font-size:40px;line-height:1.12;font-weight:900;letter-spacing:-1px;color:#fff}
.jdprint .cvb .bot{position:relative;padding:8mm 16mm;background:#fff}
.jdprint .st3{display:grid;grid-template-columns:repeat(3,1fr);gap:10mm;max-width:150mm}
.jdprint .st3 div{border-top:4px solid #1c1f3a;padding-top:6px}.jdprint .st3 b{display:block;font-size:28px;font-weight:900;color:#1c1f3a;white-space:nowrap}.jdprint .st3 span{font-size:11px;color:#556;white-space:nowrap}
.jdprint .ics{position:absolute;right:16mm;top:9mm;display:flex;gap:8px}.jdprint .ics i{width:12mm;height:12mm;border-radius:50%;background:#f3f4f8;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:20px}
.jdprint .cft{position:absolute;left:16mm;right:16mm;bottom:6mm;display:flex;justify-content:space-between;gap:10mm;font-size:10.5px;color:#778}
.jdprint .tocp h2.big{font-size:30px;margin:4px 0 12px}
.jdprint .tc2{display:grid;grid-template-columns:1fr 1fr;gap:14mm}
.jdprint .tc2 .grp{font-size:11px;font-weight:900;letter-spacing:.2em;color:#889;margin:4px 0 4px}
.jdprint .tc2 ol{list-style:none;margin:0;padding:0}
.jdprint .tc2 li{display:grid;grid-template-columns:14mm 1fr auto;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #e6e7ee}
.jdprint .tc2 li b{font-size:22px;font-weight:900;color:#c9ccd8}.jdprint .tc2 li.hot b{color:#ff6b2c}.jdprint .tc2 li span{font-size:14px;font-weight:700}.jdprint .tc2 li em{font-style:normal;font-size:11px;color:#889;white-space:nowrap}
.jdprint .hd2{display:flex;align-items:center;gap:12px;border-bottom:2px solid #1c1f3a;padding-bottom:7px;margin-bottom:10px}
.jdprint .hd2 .no{font-size:30px;font-weight:900;color:#ff6b2c;line-height:1}.jdprint .hd2 .k{margin:0}.jdprint .hd2 h2{margin:0;font-size:21px}.jdprint .hd2 .ic{font-style:normal;margin-right:6px}
.jdprint .tg{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:1.5px 10px 0;border-radius:99px;font-size:11.5px;font-weight:900;white-space:nowrap;margin-bottom:6px}
.jdprint .ex2{display:grid;grid-template-columns:1fr 118mm;gap:12mm;align-items:start}
.jdprint .what{background:#f5f6fa;border-radius:10px;padding:10px 14px;margin-bottom:10px}.jdprint .what .tg{background:#1c1f3a;color:#fff}.jdprint .what p{font-size:17px;margin:2px 0}
.jdprint .pt{list-style:none;margin:0 0 10px;padding:0;display:grid;gap:7px}
.jdprint .pt li{display:grid;grid-template-columns:24px 1fr;gap:10px;align-items:start;font-size:16px;line-height:1.6}
.jdprint .pt li b{width:24px;height:24px;border-radius:50%;background:#ff6b2c;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:12px;line-height:24px;padding-top:1px;box-sizing:border-box}
.jdprint .so{background:#fff3ec;border:2px solid #ff6b2c;border-radius:10px;padding:9px 14px}.jdprint .so .tg{background:#ff6b2c;color:#fff}.jdprint .so p{font-size:17.5px;font-weight:800;margin:0}
.jdprint .stt{font-size:11px;color:#667;margin-top:8px}
.jdprint .figs1 .pf{max-width:118mm}.jdprint .why{font-size:12px;color:#b91c1c;font-weight:700;margin-top:6px}
.jdprint .noact{border:1px dashed #ccd;border-radius:10px;padding:20mm 8mm;text-align:center;color:#889}
.jdprint .bx{border-radius:10px;padding:9px 13px;margin-bottom:9px}.jdprint .bx ol,.jdprint .bx ul{font-size:13px}
.jdprint .bx.sg{background:#effaf3;border:1.5px solid #9fdcb5}.jdprint .bx.sg .tg{background:#15803d;color:#fff}
.jdprint .bx.wn{background:#fff7ed;border:1.5px solid #fdba74}.jdprint .bx.wn .tg{background:#c2410c;color:#fff}
.jdprint .mech .figs{grid-template-columns:1fr}.jdprint .mech .figs .pf{max-width:118mm;justify-self:center}
.jdprint th{background:#f3f0fa;white-space:nowrap}
.jdprint .rt th small{display:block;font-weight:500;color:#777;white-space:normal;max-width:34mm}
.jdprint .ft td.in{color:#15803d;font-weight:900}.jdprint .ft td.out{color:#c2410c;font-weight:900}
.jdprint .cz div{display:grid;grid-template-columns:44mm 1fr 40mm;gap:8px;align-items:center;margin:4px 0}
.jdprint .cz span{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jdprint .cz i{display:block;height:10px;border-radius:5px;background:#d24545}.jdprint .cz em{font-style:normal;font-size:11px;color:#666;white-space:nowrap}
.jdprint .kg{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.jdprint .kg div{border:1px solid #e3dfea;border-radius:8px;padding:8px}.jdprint .kg i{font-style:normal;font-size:18px}.jdprint .kg b{display:block;margin:2px 0}.jdprint .kg small{color:#666;font-size:11px}
.jdprint .pats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.jdprint .pats>div{border:1px solid #e3dfea;border-radius:8px;padding:8px;break-inside:avoid}
.jdprint .pats svg{width:100%;height:auto}.jdprint .pats dl{display:grid;grid-template-columns:auto 1fr;gap:2px 8px;font-size:11px;margin:4px 0 0}.jdprint .pats dt{font-weight:800}
.jdprint .pats .bd{animation:none!important;opacity:1!important}
.jdprint .bl{font-size:14px;line-height:1.8;padding-left:22px}
.jdprint .jf .jdp .tl .lanes,.jdprint .jf .jdp .tl .dd,.jdprint .jf .jdp .tl .tlb .fl,.jdprint .jf .jdp .tl .hint{display:none!important}
.jdprint .jf .jdp .tl{break-inside:auto;box-shadow:none!important;zoom:.74}.jdprint .jf .jdp .tl .tlb{display:block!important}.jdprint .jf .jdp .tl .mxw,.jdprint .jf .jdp .tl .tlsw{overflow:visible!important}.jdprint .rtw{break-inside:avoid}
.jdprint .jf .jdp .tl *{animation:none!important;transition:none!important}
}
@media (prefers-reduced-motion:reduce){.jdpp .sl,.jdpp .bars i,.jf .jdp .ar .bd{transition:none;animation:none}}
`;
    document.head.appendChild(st);
  }
  const COL = ['#e5484d', '#f08a24', '#7c6cff', '#2f9bd6', '#c9a400', '#d0547a', '#1f9d55', '#8a8f9c'];
  const ROLEC = { '탱': '#3d8fe0', '힐': '#1f9d55', '근딜': '#d24545', '원딜': '#c0602c', '?': '#888' };
  function steps(C) { return C.steps.slice().sort((a, b) => a.t - b.t); }
  function dcount(M, a, b) { return M.D.filter(d => d.rt >= a && d.rt < b).length; }

  const chOf = (C, t) => (C.chapters || []).findIndex(c => t >= c[1] && t < c[2]);
  const ROLEP = { MT: '#3d8fe0', OT: '#3d8fe0', 힐: '#1f9d55', 근딜: '#d24545', 원딜: '#d24545' };
  function card(C, M, s, i, SS) {
    const nx = SS[i + 1] ? SS[i + 1].t : C.win[1], n = dcount(M, s.t, nx), ch = (C.chapters || [])[chOf(C, s.t)];
    const rc = C.roles.map((r, k) => (s.do || [])[k] ? `<span class="rc"><b style="--rc:${ROLEP[r[0]] || '#888'}">${esc(r[0])}</b>${esc(s.do[k])}</span>` : '').join('');
    return `<article class="sc${s.hot ? ' hot' : ''}" data-i="${i}" data-t="${s.t}" style="--cc:${ch ? ch[3] : '#7c6cff'}" tabindex="0">
      <div class="tm">${esc(sec(s.t).replace('초', ''))}<small>초</small></div>
      <div class="bd"><div class="hd"><h4>${esc(s.w)}</h4>${s.c != null ? `<span class="cs">시전 ${esc(sec(s.c))}</span>` : ''}${n ? `<span class="dc" title="이 시간대에 쓰러진 수 (우리 기록 전체)">💀 ${n}</span>` : ''}</div>
        ${s.all ? `<p class="al">${esc(s.all)}</p>` : ''}
        <div class="det"><div>${s.now ? `<div class="lk same"><b>＝ 동시에</b>${esc(s.now)}</div>` : ''}${s.next ? `<div class="lk nx"><b>→ 바로 뒤</b>${esc(s.next)}</div>` : ''}
        ${rc ? `<div class="rr">${rc}</div>` : ''}${s.tip ? `<div class="warn">⚠ ${esc(s.tip)}</div>` : ''}</div></div></div></article>`;
  }
  // ---------- 우리 플레이 타임라인 (기믹 성적표 C + 누르면 칸별 줄 A) ----------
  function tlPick(M, S) { const L = M.R.filter(t => t.tl); if (!L.length) return null; const k = S._dTry; const far = L.filter(t => t.tl.end >= (M.C.win[1] - M.C.win[0]) * .6); return L.find(t => t.id === k) || far[far.length - 1] || L[L.length - 1]; }
  const tlName = t => `${esc(t.day || '')} ${t.no || ''}트`;
  const pctS = t => t.pct != null ? Math.round(t.pct * 10) / 10 + '%' : '?';
  // 판 고르기: 날짜별로 묶은 목록 (보스 남은 % 막대 · 가장 멀리 간 판 ★)
  function ddHtml(L, T) {
    const best = L.reduce((a, t) => (t.pct != null && (a == null || t.pct < a.pct)) ? t : a, null);
    const days = []; L.slice().reverse().forEach(t => { const d = t.day || ''; let g = days.find(x => x[0] === d); if (!g) days.push(g = [d, []]); g[1].push(t); });
    const opt = t => `<button type="button" role="option" class="ddo${t === T ? ' on' : ''}" data-dtry="${esc(t.id)}" aria-selected="${t === T}"><b>${t.no || ''}트</b><i aria-hidden="true" title="깎은 만큼"><em style="width:${t.pct != null ? Math.max(3, Math.min(100, 100 - t.pct)) : 0}%"></em></i><span class="pc">${pctS(t)}</span>${t === best ? '<span class="bs" title="가장 멀리 간 판">★</span>' : '<span class="bs"></span>'}</button>`;
    return `<div class="dd"><span class="ddk">판 고르기</span><button type="button" class="ddb" aria-haspopup="listbox" aria-expanded="false"><span class="ddv">${tlName(T)} · ${pctS(T)}</span><svg width="10" height="6" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="ddl" role="listbox" aria-label="판 고르기">${days.map(([d, ts]) => `<div class="ddg">${esc(d)}<small>${ts.length}판</small></div>${ts.map(opt).join('')}`).join('')}</div></div>`;
  }
  function tlHtml(S, M) {
    const C = M.C, L = M.R.filter(t => t.tl); if (!L.length) return '';
    const T = tlPick(M, S), E = T.tl.ev, x = t => ((t - C.win[0]) / (C.win[1] - C.win[0]) * 100).toFixed(2);
    const ok = E.filter(e => e[3] === 'ok').length, bad = E.filter(e => e[3] === 'bad').length;
    const chs = (C.chapters || []).map(c => `<i style="left:${x(Math.max(C.win[0], c[1]))}%;width:${(x(Math.min(C.win[1], c[2])) - x(Math.max(C.win[0], c[1]))).toFixed(2)}%;background:${c[3]}"></i>`).join('');
    let alt = 0;
    const icons = E.map((e, i) => { const ice = /^얼음구 \d/.test(e[1]), tt = `${esc(sec(e[2]))} · ${esc(e[1])}${e[4].length ? ' · ' + esc(e[4].join(', ')) : ''}`;
      if (ice) return `<button type="button" class="ti ice ${e[3]}${S._dEv === i ? ' on' : ''}" data-dev="${i}" style="left:${x(e[2])}%" title="${tt}" aria-label="${tt}"><span class="o">${esc(e[1].split(' ')[1])}</span></button>`;
      return `<button type="button" class="ti ${e[3]}${alt++ % 2 ? ' dn' : ''}${S._dEv === i ? ' on' : ''}" data-dev="${i}" style="left:${x(e[2])}%" title="${tt}"><span class="o">${e[0]}</span><span class="n">${esc(e[1])}</span></button>`; }).join('');
    const end = T.tl.end < C.win[1] - 1 ? `<i class="end" style="left:${x(T.tl.end)}%" title="여기서 전멸"></i>` : '';
    const flow = E.filter(e => e[3] !== 'na').map(e => `<li class="${e[3]}"><span class="t">${esc(sec(e[2]))}</span><span class="m">${e[3] === 'ok' ? '✅' : '❌'}</span><div><b>${e[0]} ${esc(e[1])}</b>${e[4].length ? `<small>${esc(e[4].join(' · '))}</small>` : ''}</div></li>`).join('');
    // 판마다 기믹 성공 표: 같은 이름(화염구 1~4 → 화염구, 인두질 1·2 → 인두질)은 한 줄로
    const base = n => n.replace(/\s*\d+$/, ''), rows = [...new Set(L.flatMap(t => t.tl.ev.map(e => base(e[1]))))];
    const ic = {}; L.forEach(t => t.tl.ev.forEach(e => { ic[base(e[1])] = e[0]; }));
    const lastN = L.slice(-8);
    const mat = `<div class="mx" style="grid-template-columns:auto repeat(${lastN.length},40px)"><span></span>${lastN.map((t, i) => { const d = String(t.day || '').replace(/\s*\(.*\)\s*/, ''), pd = i ? String(lastN[i - 1].day || '').replace(/\s*\(.*\)\s*/, '') : null; return `<span class="th${t === T ? ' on' : ''}${d !== pd ? ' nd' : ''}"><small>${d !== pd ? esc(d) : ''}</small>${t.no || ''}트</span>`; }).join('')}${rows.map(r => `<span class="rn">${ic[r] || ''} ${esc(r)}</span>${lastN.map(t => { const es = t.tl.ev.filter(e => base(e[1]) === r); const st = !es.length || es.every(e => e[3] === 'na') ? 'na' : es.some(e => e[3] === 'bad') ? 'bad' : 'ok'; return `<i class="${st}${t === T ? ' on' : ''}" title="${tlName(t)} · ${esc(r)} · ${st === 'ok' ? '성공' : st === 'bad' ? '실패' : '거기까지 못 감'}"></i>`; }).join('')}`).join('')}</div>`;
    const lanes = S._dEv != null && E[S._dEv] ? laneHtml(C, T, E[S._dEv]) : '';
    return `<div class="tlh"><div><div class="k">우리 플레이 타임라인</div><h3>${tlName(T)} <small>보스 ${T.pct != null ? Math.round(T.pct * 10) / 10 + '%' : '?'} · 기믹 ${E.filter(e => e[3] !== 'na').length}개 중 <b class="g">${ok}개 성공</b> · <b class="r">${bad}개 실패</b></small></h3></div>
      ${ddHtml(L, T)}</div>
      <div class="tlsw"><div class="tls"><div class="rail">${chs}</div>${end}${icons}</div></div>
      <p class="hint">아이콘을 누르면 그때 누가 어디서 무엇을 들고 있었는지 칸별 줄이 펼쳐져요 · 초록 = 성공 · 빨강 = 실패 · 회색 = 거기까지 못 감</p>
      <div class="lanes${lanes ? ' open' : ''}"><div>${lanes}</div></div>
      <div class="tlb"><div class="fl"><h4>이번 판 흐름</h4><ol>${flow}</ol></div><div class="mxw"><h4>판마다 기믹 성공 <small>최근 ${lastN.length}판 · 회색 = 거기까지 못 감</small></h4>${mat}</div></div>`;
  }
  function laneHtml(C, T, e) {
    const a = C.win[0], b = C.win[1], x = t => ((Math.max(a, Math.min(b, t)) - a) / (b - a) * 100).toFixed(2), w = (p, q) => (x(q) - x(p)).toFixed(2);
    const lo = Math.max(a, e[2] - 4), hi = Math.min(b, e[2] + 4);
    const rows = (C.slots || []).map(([k, lab, r]) => { const L = T.tl.ln[k]; if (!L) return '';
      const D = Array.isArray(L.d) ? L.d : (L.d != null ? [[L.d, L.db]] : []), end = T.tl.end, bar = (cl, iv, ic) => iv.map(([p, q]) => `<i class="${cl}${cl === 'ice' && q - p > 20 ? ' long' : ''}" style="left:${x(p)}%;width:${w(p, Math.min(q, end))}%">${ic}${cl === 'ice' && q - p > 20 ? ' 오래 끌림' : ''}</i>`).join('');
      return `<div class="ln"><span class="lb r-${r}">${esc(k)}</span><div class="tr"><i class="alive" style="left:0;width:${x(end)}%"></i>${bar('ice', L.i, '🧊')}${bar('fire', L.f, '🔥')}${bar('lit', L.l, '⚡')}${D.map(([t, by]) => `<b class="dd" style="left:${x(t)}%" title="${esc(sec(t))} · ${esc(by)}">💀</b>`).join('')}</div></div>`; }).join('');
    return `<div class="lh"><b>${e[0]} ${esc(e[1])} · ${esc(sec(e[2]))}</b>${e[4].length ? `<span>${esc(e[4].join(' · '))}</span>` : '<span>모두 잘 넘김</span>'}<button type="button" class="lx" data-dev="-1" aria-label="닫기">✕</button></div>
      <div class="lg"><div class="ln ax"><span class="lb"></span><div class="tr">${[0, 20, 40, 60, 80].map(t => `<em style="left:${x(t)}%">+${t}</em>`).join('')}</div></div>
      <div class="win" style="left:calc(64px + (100% - 64px) * ${x(lo) / 100});width:calc((100% - 64px) * ${w(lo, hi) / 100})"></div>
      <div class="now" style="left:calc(64px + (100% - 64px) * ${x(e[2]) / 100})"></div>${rows}</div>
      <p class="hint">🧊 얼음발톱 · 🔥 화염뿔 · ⚡ 번개날개 · 💀 쓰러짐 · 「오래 끌림」 = 얼음을 20초 넘게 안 풀고 버틴 것 · 연한 칸 = 이 기믹 앞뒤 4초</p>`;
  }
  function view(S, api) {
    addCss(); STATE.cur = S; S._api = api;
    const C = cfgOf(S.opt.pick.zone); if (!C) return '<div class="jdp"><section><p class="emp">이 던전은 아직 심화 피드백이 없어.</p></section></div>';
    const st = load(S, api), M = model(S, st), wait = !st.done;
    const hot = M.causes.slice(0, 7), cc = k => { const i = hot.findIndex(g => g.k === k); return i >= 0 ? COL[i] : '#a3a8b4'; };
    const icePct = M.ice.need ? Math.round(M.ice.took / M.ice.need * 100) : null;
    const tile = (a, b, cl) => `<div class="tile${cl ? ' ' + cl : ''}"><b>${a}</b><small>${b}</small></div>`;
    const hero = `<section class="hero"><div class="ht"><div class="k">🔬 심화 피드백 · ${esc(S.opt.pick.zone)} · ${esc(C.title)}</div>
      <h2>${esc(C.head || C.title)}</h2><div class="sub">${esc(C.headSub || C.wall)}</div>${wait ? `<div class="jdp-prog prog">트라이 기록 읽는 중 ${st.k} / ${st.n}…</div>` : ''}</div>
      <div class="tiles">${tile(`${M.R.length}<em>/${M.T.length}</em>`, '벽까지 간 판')}${icePct != null ? tile(icePct + '%', '얼음 교대 성공', icePct < 70 ? 'bad' : '') : ''}${M.best != null ? tile(Math.round(M.best * 10) / 10 + '%', '최고 기록') : ''}</div>
      <div class="hbtn"><button type="button" class="pptb" data-dpp="1">🎞 한눈에 보기</button><button type="button" class="pptb pdfb" data-dpdf="1">📄 택틱 제안서 PDF</button></div></section>`;
    const keys = `<section><h3>딱 네 가지 <small>이것만 지키면 벽을 넘음</small></h3><div class="keys">${C.keys.map(k => `<div><i>${k.ic}</i><b>${esc(k.h)}</b><small>${esc(k.s)}</small></div>`).join('')}</div></section>`;
    const SS = steps(C), pat = S._dPat || M.patTop;
    const ops = `<section class="ops"><div class="oh"><div><div class="k">작전판</div><h3>${esc(C.title)} · 초 단위로 어디에 서나</h3></div>
      <div class="chips">${(C.chapters || []).map((c, i) => `<button type="button" class="cp" data-dch="${i}" style="--c:${c[3]}">${i + 1}. ${esc(c[0])}</button>`).join('')}</div></div>
      <div class="bw"><aside class="board"><div class="bx"><div class="b3" data-dboard></div>
        <div class="bctl"><span class="bnow"></span><button type="button" class="bpl" data-dplay title="이 줄 시각부터 다음 줄까지 재생">▶ 재생</button></div>
        ${C.pats ? `<div class="bpat"><span>인두질 무늬</span>${C.pats.map(p => `<button type="button" data-dpat="${p.n}" aria-pressed="${p.n === pat}">${p.n}</button>`).join('')}</div>` : ''}
        <div class="blg"><span><i style="background:#3d8fe0"></i>탱</span><span><i style="background:#1f9d55"></i>힐</span><span><i style="background:#d24545"></i>딜</span><span>🧊 · 🔥 · ⚡ = 한 판 예시</span></div></div></aside>
      <div class="orows">${SS.map((s, i) => card(C, M, s, i, SS)).join('')}</div></div></section>`;
    const tls = M.R.some(t => t.tl) ? `<section class="tl" data-dtl>${tlHtml(S, M)}</section>` : (wait ? '' : '');
    const x = t => ((t - C.win[0]) / (C.win[1] - C.win[0]) * 100).toFixed(2);
    const zones = SS.filter(s => s.hot).map(s => { const a = Math.max(C.win[0], s.t - 4), b = Math.min(C.win[1], s.t + 9); return `<div class="hz" style="left:${x(a)}%;width:${(x(b) - x(a)).toFixed(2)}%"><b>${esc(s.w.split(' ')[0])}</b></div>`; }).join('');
    const lanes = {}; const dots = M.D.map(d => { const k = Math.round(d.rt); lanes[k] = (lanes[k] || 0) + 1; return `<i class="sdot" title="${esc(sec(d.rt))} · ${esc(d.by)} · ${esc(d.ro)}" style="left:${x(d.rt)}%;top:${Math.min(92, 22 + (lanes[k] - 1) * 12)}%;background:${cc(d.by)}"></i>`; }).join('');
    const axis = []; for (let t = 0; t <= C.win[1]; t += 10) axis.push(`<span style="left:${x(t)}%">${t ? '+' + t + '초' : '가호'}</span>`);
    const strip = `<section><h3>벽에서 언제 · 무엇에 쓰러졌나 <small>점 하나 = 한 명 · 가로 = 「${esc(C.anchor)}」 시전부터 지난 초 · 우리 기록 ${M.R.length}판</small></h3>
      ${M.D.length ? `<div class="strip">${zones}${dots}<div class="ax">${axis.join('')}</div></div><div class="cz">${hot.map(g => { const ts = g.L.map(d => d.rt).sort((a, b) => a - b); return `<span><i style="background:${cc(g.k)}"></i>${esc(g.k)} ${g.L.length}<small>+${Math.round(ts[0])}~${Math.round(ts[ts.length - 1])}초</small></span>`; }).join('')}</div>` : `<p class="emp">${wait ? '기록 읽는 중…' : '벽 구간까지 간 판이 아직 없어.'}</p>`}</section>`;
    const ice = M.ice.need ? `<section><h3>화염구 점검 <small>${C.fireIn ? 'In 불(2 · 4번)이 터질 때' : '불이 터질 때'} 얼음발톱을 가진 사람 중 같이 맞은 비율</small></h3><div class="ck"><div class="rg">${Math.round(M.ice.took / M.ice.need * 100)}%<small>${M.ice.took} / ${M.ice.need}명</small></div>
      <p>${C.fireIn ? '불은 <b>Out · In · Out · In</b> (+18 · +30 · +42 · +54초, 판마다 ±0.3초로 고정). 얼음구는 같은 사람에게 24.8초마다 돌아오니까 <b>얼음을 받은 사람은 2번 불(+30초) · 4번 불(+54초)</b>에 꼭 같이 들어가면 시간이 충분해. 1 · 3번 불은 줄 대상 혼자. 누가 쓰러지면 얼음 순서가 3.1초씩 당겨지니 3번 불부터는 아이콘 규칙(얼음 = 같이 · 불 = 빠짐). 목표 = 100%.' : '얼음발톱은 약 25초 · 얼음구는 같은 사람에게 24.8초마다 옴 → <b>얼음을 받은 뒤 다음 불 한 번</b>을 꼭 맞아야 지워짐. 목표 = 100%.'}</p></div></section>` : '';
    const pats = C.pats ? `<section><h3>인두질 무늬별 자리 <small>${esc(C.patNote)}</small></h3><div class="pats">${C.pats.map(p => `<div class="pat"><h4>${esc(p.name)}<small>우리 판 ${M.pat[p.n] || 0}번</small></h4>${arena(C, p)}
      <dl><dt>초록1</dt><dd>${esc(p.g1t)}</dd><dt>초록2</dt><dd>${esc(p.g2t)}</dd><dt>무리</dt><dd>${esc(p.grpt)}</dd><dt>보라 4명</dt><dd>${esc(p.purt)}</dd></dl></div>`).join('')}</div></section>` : '';
    const brief = `<section class="fin"><div class="k">결론</div><h3>그래서 이렇게 — 이상적인 움직임 · ${esc(C.title)} 전체 <small>▶ 누르고 롤을 골라 따라 보기</small></h3><div data-dfin>${playHtml(C, M)}</div>
      <h4>다음 트라이 전에 공대장이 말할 것</h4><ol class="brief">${C.brief.map(b => `<li>${esc(b)}</li>`).join('')}</ol></section>`;
    return `<div class="jdp v1">${hero}${tls}${keys}${ops}${strip}${ice}${pats}${brief}</div>`;
  }

  /* ---------- 작전판 3D (페이지) ---------- */
  function board(S) {
    const host = S.el.querySelector('.jdp [data-dboard]'); if (!host) return;
    if (S._dB && S._dB.h) { try { S._dB.h.dispose(); } catch (e) {} } if (S._dB && S._dB.io) S._dB.io.disconnect();
    const C = cfgOf(S.opt.pick.zone), st = load(S, S._api), M = model(S, st), SS = steps(C), pat = S._dPat || M.patTop;
    const B = S._dB = { h: null, tc: SS[0].t, tt: SS[0].t, tr: track(C, (C.pats || []).find(p => p.n === pat) || (C.pats || [])[0] || {}), raf: 0, i: 0, svg: 0 };
    const nowEl = S.el.querySelector('.jdp .bnow');
    const draw = () => { const SC = idealScene(C, B.tr, B.tc); if (B.h) B.h.update(SC); else if (B.svg) host.innerHTML = svgScene(C, SC);
      const cur = SS.filter(s => s.t <= B.tc + .05).pop() || SS[0]; if (nowEl) nowEl.innerHTML = `지금 <b>${esc(sec(Math.round(B.tc * 10) / 10))}</b> · ${esc(cur.w.split(' (')[0])}`; };
    const loop = () => { B.raf = 0; if (!host.isConnected) { if (B.h) { try { B.h.dispose(); } catch (e) {} B.h = null; } return; }
      const d = B.tt - B.tc; if (Math.abs(d) < .02) { B.tc = B.tt; draw(); return; }
      B.tc += Math.sign(d) * Math.min(Math.abs(d), Math.max(.05, Math.abs(d) * .12, B.play ? .016 * B.play : 0)); draw(); B.raf = requestAnimationFrame(loop); };
    B.go = (t, play) => { B.play = play || 0; B.tt = t; if (!B.raf) B.raf = requestAnimationFrame(loop); };
    mount3(host, C, S.opt.pick.zone).then(h => { if (!host.isConnected) { h.dispose(); return; } B.h = h; draw(); }).catch(() => { B.svg = 1; draw(); });
    // 카드 → 판
    const cards = [...S.el.querySelectorAll('.jdp .sc')];
    const act = i => { if (i === B.i && B.tt === SS[i].t) return; B.i = i; cards.forEach((c, k) => c.classList.toggle('on', k === i)); B.go(SS[i].t); };
    B.io = new IntersectionObserver(() => { if (B.hold) return; const mid = innerHeight * .4; let bi = B.i, bd = 1e9; cards.forEach((c, k) => { const r = c.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const d = Math.abs((r.top + Math.min(r.height, 160) / 2) - mid); if (d < bd) { bd = d; bi = k; } }); act(bi); }, { threshold: [0, .25, .5, .75, 1], rootMargin: '-20% 0px -40% 0px' });
    const pick = k => { B.hold = performance.now(); act(k); }, free = e => { if (B.hold && (e.type !== 'scroll' || performance.now() - B.hold > 1200)) B.hold = 0; };
    ['wheel', 'touchmove', 'scroll'].forEach(n => S.el.addEventListener(n, free, { passive: true, capture: true })); if (S._dBf) ['wheel', 'touchmove', 'scroll'].forEach(n => S.el.removeEventListener(n, S._dBf, true)); S._dBf = free;
    cards.forEach((c, k) => { B.io.observe(c); c.addEventListener('click', () => pick(k)); c.addEventListener('keydown', e => { if (e.key === 'Enter') pick(k); }); });
    cards[0] && cards[0].classList.add('on');
    S.el.querySelectorAll('.jdp [data-dch]').forEach(b => b.addEventListener('click', () => { const c = C.chapters[+b.dataset.dch], k = SS.findIndex(s => s.t >= c[1]); if (k >= 0) { cards[k].scrollIntoView({ behavior: 'smooth', block: 'center' }); pick(k); } }));
    S.el.querySelectorAll('.jdp [data-dpat]').forEach(b => b.addEventListener('click', () => { S._dPat = +b.dataset.dpat; S.el.querySelectorAll('.jdp [data-dpat]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      B.tr = track(C, C.pats.find(p => p.n === S._dPat)); const k = SS.findIndex(s => s.t >= 64); if (k >= 0) { cards[k].scrollIntoView({ behavior: 'smooth', block: 'center' }); pick(k); } draw(); }));
    const pb = S.el.querySelector('.jdp [data-dplay]'); if (pb) pb.addEventListener('click', () => { const i = B.i, a = SS[i].t, b = SS[i + 1] ? SS[i + 1].t : C.win[1]; B.tc = a; B.go(b, 1); });
  }


  /* ---------- 📄 택틱 제안서 (인쇄 → PDF 로 저장) ----------
   * 문제 기믹마다 개요 · 제안 · 주의사항 + 우리 장면 / 이상적인 움직임 그림(위에서 본 2D) + 우리 플레이 타임라인 */
  function topSvg(C, SC, cap) {
    const R = C.arena || 20, f = v => (+v).toFixed(2), col = { T: '#3d8fe0', H: '#1f9d55', D: '#d24545' }, WC = { A: '#e5484d', B: '#d4a20a', C: '#2f80ed', D: '#8e4ec6', 1: '#e5484d', 2: '#d4a20a', 3: '#2f80ed', 4: '#8e4ec6' };
    const zs = (SC.z || []).map(z => { const fill = z.kind === 'hit' ? '#ef4444' : '#f97316', a = .26;
      if (z.sh.k === 'c') return `<circle cx="${f(z.x)}" cy="${f(z.y)}" r="${z.sh.r}" fill="${fill}" fill-opacity="${a}" stroke="${fill}" stroke-width=".25"/>`;
      if (z.sh.k === 'donut') return `<path fill-rule="evenodd" d="M${f(z.x - z.sh.ro)} ${f(z.y)}a${z.sh.ro} ${z.sh.ro} 0 1 0 ${2 * z.sh.ro} 0a${z.sh.ro} ${z.sh.ro} 0 1 0 ${-2 * z.sh.ro} 0zM${f(z.x - z.sh.ri)} ${f(z.y)}a${z.sh.ri} ${z.sh.ri} 0 1 0 ${2 * z.sh.ri} 0a${z.sh.ri} ${z.sh.ri} 0 1 0 ${-2 * z.sh.ri} 0z" fill="${fill}" fill-opacity="${a}"/>`;
      if (z.sh.k === 'line') { const h = z.h || 0, dx = Math.sin(h), dy = Math.cos(h), nx = dy, ny = -dx, w = z.sh.w / 2, l = z.sh.l;
        const pt = [[z.x + nx * w, z.y + ny * w], [z.x + nx * w + dx * l, z.y + ny * w + dy * l], [z.x - nx * w + dx * l, z.y - ny * w + dy * l], [z.x - nx * w, z.y - ny * w]];
        return `<polygon points="${pt.map(q => f(q[0]) + ',' + f(q[1])).join(' ')}" fill="${fill}" fill-opacity="${a}" stroke="${fill}" stroke-width=".25"/>`; }
      return ''; }).join('');
    const wm = (SC.wm || []).map(w => { const k = 'ABCD1234'[w.i] || '', c = WC[k] || '#888';
      return /[A-D]/.test(k) ? `<circle cx="${f(w.x)}" cy="${f(w.y)}" r="1.5" fill="#fff" stroke="${c}" stroke-width=".45"/><text x="${f(w.x)}" y="${f(w.y + .7)}" font-size="1.9" text-anchor="middle" font-weight="900" fill="${c}">${k}</text>`
        : `<rect x="${f(w.x - 1.3)}" y="${f(w.y - 1.3)}" width="2.6" height="2.6" rx=".4" fill="#fff" stroke="${c}" stroke-width=".45"/><text x="${f(w.x)}" y="${f(w.y + .7)}" font-size="1.9" text-anchor="middle" font-weight="900" fill="${c}">${k}</text>`; }).join('');
    const en = (SC.en || []).map(e => e.k === 'boss' ? `<circle cx="${f(e.x)}" cy="${f(e.y)}" r="2.6" fill="#2a2440" stroke="#fff" stroke-width=".35"/><path d="M${f(e.x)} ${f(e.y - 3.6)}l-1 1.4h2z" fill="#2a2440"/>`
      : `<g><circle cx="${f(e.x)}" cy="${f(e.y)}" r="2.1" fill="#7c3aed" fill-opacity=".85"/><text x="${f(e.x)}" y="${f(e.y + .7)}" font-size="1.8" text-anchor="middle" font-weight="900" fill="#fff">용</text></g>`).join('');
    const te = (SC.te || []).map(q => `<line x1="${f(q.a[0])}" y1="${f(q.a[1])}" x2="${f(q.b[0])}" y2="${f(q.b[1])}" stroke="#f97316" stroke-width=".45" stroke-dasharray="1 .6"/>`).join('');
    const ico = n => /얼음/.test(n) ? '🧊' : /불|화염/.test(n) ? '🔥' : /번개/.test(n) ? '⚡' : '';
    const pls = (SC.pl || []).map(p => { const c = p.dd ? '#9ca3af' : col[p.role] || '#888', mk = (SC.mk || []).find(m => m.id === p.id), ic = (p.db || []).map(d => ico(d.n)).filter(Boolean).join('');
      return `<g>${mk ? `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="2.3" fill="none" stroke="${mk.c}" stroke-width=".55"/>` : ''}<circle cx="${f(p.x)}" cy="${f(p.y)}" r="1.35" fill="${c}" stroke="${p.hit ? '#dc2626' : '#fff'}" stroke-width="${p.hit ? .6 : .3}"/>${p.dd ? `<text x="${f(p.x)}" y="${f(p.y + .55)}" font-size="1.5" text-anchor="middle">✕</text>` : ''}<text x="${f(p.x)}" y="${f(+p.y - 1.85)}" font-size="1.55" text-anchor="middle" font-weight="900" fill="#111" stroke="#fff" stroke-width=".35" paint-order="stroke">${esc(p.slot)}${ic ? ' ' + ic : ''}</text></g>`; }).join('');
    return `<figure class="pf"><svg viewBox="-31 -31 62 62"><circle r="${R + 1.6}" fill="#e7e3d8"/><circle r="${R}" fill="#f8f6f0" stroke="#cfc8b8" stroke-width=".4"/><circle r="${(R * .5).toFixed(1)}" fill="none" stroke="#e2ddd0" stroke-width=".25"/><line x1="0" y1="${-R}" x2="0" y2="${R}" stroke="#e2ddd0" stroke-width=".2"/><line x1="${-R}" y1="0" x2="${R}" y2="0" stroke="#e2ddd0" stroke-width=".2"/>
      <text y="${-R - 2.4}" font-size="2" text-anchor="middle" font-weight="900" fill="#666">북</text>${zs}${wm}${te}${en}${pls}</svg>${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`;
  }
  // 문제 기믹 하나의 개요 · 제안 · 주의사항 (PPT 앞 설명 장 · 제안서 PDF 같이 씀)
  const MECH_W = { ice: [10, 56], lit: [17, 48] };
  function mechInfo(C, M, k) {
    const X = C.cmp[k], pk = M.picks.find(q => q.k === k), w = X.win || MECH_W[k] || [C.win[0], C.win[1]];
    const SS = steps(C).filter(q => q.t >= w[0] - .01 && q.t <= w[1] + .01);
    const lab = id => (SLOTS(C).find(x => x[0] === id) || [0, id])[1];
    const bad = pk ? pk.sn.pl.filter(q => q[7]).map(q => lab(q[0])) : [];
    const over = `${X.why}.` + (pk ? ` 우리 기록에서 이걸로 막힌 판 ${pk.n}번${bad.length ? ` (예시 판에서 걸린 칸: ${bad.join(' · ')})` : ''}.` : ' 우리 기록에서는 아직 이걸로 막힌 판이 없어요.');
    const warn = SS.filter(q => q.tip).map(q => [q.t, q.tip]);
    const stat = pk ? `우리 기록: 이걸로 막힌 판 ${pk.n}번${bad.length ? ` · 예시 판에서 걸린 칸 ${bad.join(' · ')}` : ''}` : '우리 기록: 아직 이걸로 막힌 판 없음';
    return { X, pk, w, SS, over, stat, ov: X.ov || [over], sug: X.good.slice(), warn, warn2: X.warn2 || warn.map(q => q[1]) };
  }
  // 개요 · 제안 · 주의사항 세 칸 (한눈에 보기 · 제안서 PDF 같이 씀)
  function mbox(I, extra) {
    const li = x => { const t = String(x); return t.startsWith('👉') ? `<li class="sub">${esc(t)}</li>` : t.startsWith('그래서') ? `<li class="so">${esc(t)}</li>` : `<li>${esc(t)}</li>`; };
    return `<div class="mb3"><section class="b ov"><h4><i>📖</i>개요<small>이 기믹은?</small></h4><ul class="ovl">${I.ov.map(li).join('')}</ul><p class="st">📊 ${esc(I.stat)}</p></section>
      <section class="b sg"><h4><i>✅</i>제안<small>이렇게 해요</small></h4><ol>${I.sug.map(g => `<li>${esc(g)}</li>`).join('')}</ol>${extra || ''}</section>
      <section class="b wn"><h4><i>⚠️</i>주의사항<small>여기서 자주 틀려요</small></h4><ul>${(I.warn2.length ? I.warn2 : ['순서만 지키면 따로 주의할 점 없어요']).map(g => `<li>${esc(g)}</li>`).join('')}</ul></section></div>`;
  }
  function proposal(S, api) {
    addCss();
    const st = load(S, api), M = model(S, st), C = M.C, zone = S.opt.pick.zone;
    const KT = { ice: 30.1, lit: 23, beam: 50, claw: 57, cau: 73.5 };
    const TRp = p => track(C, (C.pats || []).find(q => q.n === p) || (C.pats || []).find(q => q.n === M.patTop) || (C.pats || [])[0] || {});
    const today = new Date(), ds = `${today.getFullYear()}. ${today.getMonth() + 1}. ${today.getDate()}.`;
    const keys = Object.keys(C.cmp || {}), I = keys.map(k => Object.assign({ k }, mechInfo(C, M, k)));
    const nn = i => String(i + 1).padStart(2, '0');
    let pg = 0; const foot = () => `<div class="ft2"><span>${esc(zone)} · ${esc(C.title)} 택틱 제안서</span><span>${++pg}</span></div>`;
    // 표지 (시안 B: 주황 색면 + 큰 층 번호) · 목차 · 1부 무엇이 문제인가 · 2부 이렇게 깨요
    const IC = { ice: '🧊', lit: '⚡', beam: '🔴', claw: '🛡️', cau: '🟢' }, icOf = k => IC[k] || '⚠️';
    const fl = (String(zone).match(/\((\d+)\)|(\d+)\s*층/) || []), flN = fl[1] || fl[2];
    const bigN = flN ? String(flN).padStart(2, '0') : String(I.length).padStart(2, '0');
    const nP1 = 1 + I.length, sec2 = n => String(n).padStart(2, '0');
    const cover = `<section class="pg cvb"><div class="top"><div class="num">${esc(bigN)}</div><div class="k2">TACTIC PROPOSAL · 택틱 제안서</div>
        <h1>${esc(zone)}<br>${esc(C.title)}<br>택틱 제안서</h1></div>
      <div class="bot"><div class="st3"><div><b>${M.T.length}</b><span>우리 기록 (판)</span></div><div><b>${M.best != null ? Math.round(M.best * 10) / 10 + '%' : '–'}</b><span>최고 기록 (보스 남은 HP)</span></div><div><b>${I.length}</b><span>문제 기믹</span></div></div>
        <div class="ics">${I.map(x => `<i>${icOf(x.k)}</i>`).join('')}</div>
        <div class="cft"><span>${esc(C.head || '')}</span><span>${ds} · 사람은 칸 이름(MT · OT · H1 · H2 · D1~D4)으로 표기</span></div></div></section>`;
    const tocLi = (n, t, e, hot) => `<li${hot ? ' class="hot"' : ''}><b>${sec2(n)}</b><span>${t}</span><em>${e || ''}</em></li>`;
    let n2 = 0;
    const toc = `<section class="pg tocp"><div class="k">CONTENTS</div><h2 class="big">목차</h2><div class="tc2">
      <div><div class="grp">1부 · 무엇이 문제인가</div><ol>${tocLi(++n2, '📊 현황 · 무엇에 쓰러졌나', `${M.R.length}판 분석`)}${I.map(x => tocLi(++n2, `${icOf(x.k)} ${esc(x.X.h.split(' — ')[0])}`, x.pk ? `막힌 판 ${x.pk.n}` : '', x.pk)).join('')}</ol></div>
      <div><div class="grp">2부 · 이렇게 깨요</div><ol>${I.map(x => tocLi(++n2, `${icOf(x.k)} ${esc(x.X.h.split(' — ')[0])} 파훼법`, '그림 · 롤별 할 일')).join('')}${tocLi(++n2, '⏱️ 전체 시간표', '전원이 할 일')}${C.pats ? tocLi(++n2, '🟢 인두질 무늬별 자리', `${C.pats.length}가지`) : ''}${tocLi(++n2, '📣 공대장 브리핑', '한 장 요약')}</ol></div></div>${foot()}</section>`;
    let sn = 0;
    const hd = (part, title, ic, sub) => `<div class="hd2"><span class="no">${sec2(++sn)}</span><div><div class="k">${part}</div><h2>${ic ? `<i class="ic">${ic}</i>` : ''}${title}${sub ? ` <small>${sub}</small>` : ''}</h2></div></div>`;
    // 1부: 현황
    const cz = M.causes.slice(0, 8).map(g => { const ts = g.L.map(d => d.rt).sort((a, b) => a - b); return `<tr><td>${esc(g.k)}</td><td class="n">${g.L.length}명</td><td>${esc(sec(ts[0]))} ~ ${esc(sec(ts[ts.length - 1]))}</td></tr>`; }).join('');
    const now = `<section class="pg">${hd('1부 · 무엇이 문제인가', `${esc(C.title)}에서 무엇에 쓰러졌나`, '📊')}
      <p class="lead">우리 기록 ${M.R.length}판에서 「${esc(C.anchor)}」 시전 뒤 쓰러진 사람을 원인별로 셌어요. 시각은 「${esc(C.anchor)}」 시전부터 지난 초예요.</p>
      ${cz ? `<table class="t1"><tr><th>원인</th><th>쓰러진 사람</th><th>시간대</th></tr>${cz}</table>` : '<p>아직 벽까지 간 판이 없어요.</p>'}
      <h3>그래서 핵심은 ${C.keys.length}가지</h3><ol class="k4">${C.keys.map(k => `<li><b>${k.ic} ${esc(k.h)}</b><span>${esc(k.s)}</span></li>`).join('')}</ol>${foot()}</section>`;
    // 1부: 기믹마다 아주 쉽게 (개요만 · 우리 장면 그림)
    const exp = I.map(x => { const pk = x.pk, nm = esc(x.X.h.split(' — ')[0]);
      const steps2 = x.ov.map(t => String(t)), base = steps2.filter(t => !t.startsWith('👉') && !t.startsWith('그래서')), pts = steps2.filter(t => t.startsWith('👉')).map(t => t.replace(/^👉\s*/, '')), so = steps2.filter(t => t.startsWith('그래서'));
      const act = pk ? topSvg(C, snapScene(C, pk.sn), `<b class="x">✕ 우리</b> ${esc(pk.t.day || '')} ${pk.t.no || ''}트 ${esc(sec(pk.sn.rt))}`) : '';
      return `<section class="pg ex1">${hd('1부 · 무엇이 문제인가', nm, icOf(x.k), `${esc(sec(x.w[0]))} ~ ${esc(sec(x.w[1]))}`)}
        <div class="ex2"><div>
          <div class="what"><span class="tg">📖 이 기믹은?</span>${base.map(t => `<p>${esc(t)}</p>`).join('')}</div>
          ${pts.length ? `<ol class="pt">${pts.map((t, j) => `<li><b>${j + 1}</b><span>${esc(t)}</span></li>`).join('')}</ol>` : ''}
          ${so.map(t => `<div class="so"><span class="tg">💡 그래서</span><p>${esc(t.replace(/^그래서\s*/, ''))}</p></div>`).join('')}
          <p class="stt">📊 ${esc(x.stat)}</p>
        </div><div class="figs1">${act || `<div class="noact">우리 기록에서는 아직 이 기믹으로 막힌 판이 없어요.</div>`}<p class="why">❌ 우리가 막힌 까닭 · ${esc(x.X.h.split(' — ')[1] || x.X.why || '')}</p></div></div>${foot()}</section>`; }).join('');
    // 2부: 기믹마다 파훼법 (제안 · 주의사항 · 이상적인 자리 · 롤별 할 일)
    const mech = I.map((x, i) => { const k = x.k, pk = x.pk, nm = esc(x.X.h.split(' — ')[0]);
      const t1 = pk ? Math.max(x.w[0], pk.sn.rt - .2) : (KT[k] || x.w[1]);
      const ide = topSvg(C, idealScene(C, TRp(pk && pk.sn.pat), t1, null), `<b class="o">○ 이렇게</b> ${esc(sec(t1))}의 이상적인 자리`);
      const fireT = k === 'ice' && C.fireIn ? `<table class="t1 ft"><tr><th>화염구</th><th>시각</th><th>방식</th><th>누가 맞나</th></tr>${C.fireIn.map((v, j) => `<tr><td>${j + 1}번</td><td class="n">+${[18, 30.1, 42.1, 54.2][j]}초</td><td class="${v ? 'in' : 'out'}">${v ? 'In' : 'Out'}</td><td>${v ? '화염뿔 없는 사람 전원 (얼음 가진 사람은 꼭)' : '줄 대상 혼자 · 다른 사람은 떨어지기'}</td></tr>`).join('')}</table>` : '';
      const rr = x.SS.filter(q => (q.do || []).some(Boolean)).map(q => `<tr><td class="n">${esc(sec(q.t))}</td><td>${esc(q.w)}</td>${C.roles.map((r, j) => `<td>${esc((q.do || [])[j] || '')}</td>`).join('')}</tr>`).join('');
      return `<section class="pg mech">${hd('2부 · 이렇게 깨요', `${nm} 파훼법`, icOf(k), `${esc(sec(x.w[0]))} ~ ${esc(sec(x.w[1]))}`)}
        <div class="two"><div>
          <div class="bx sg"><span class="tg">✅ 제안 · 이렇게 해요</span><ol>${x.sug.map(g => `<li>${esc(g)}</li>`).join('')}</ol>${fireT}</div>
          <div class="bx wn"><span class="tg">⚠️ 주의사항 · 여기서 자주 틀려요</span><ul>${(x.warn2.length ? x.warn2 : ['순서만 지키면 따로 주의할 점 없어요']).map(g => `<li>${esc(g)}</li>`).join('')}</ul></div>
        </div><div class="figs">${ide}</div></div>
        ${rr ? `<div class="rtw"><h4>롤별 할 일</h4><table class="t1 rt"><tr><th>시각</th><th>기믹</th>${C.roles.map(r => `<th>${esc(r[0])}</th>`).join('')}</tr>${rr}</table></div>` : ''}${foot()}</section>`; }).join('');
    const tt = `<section class="pg">${hd('2부 · 이렇게 깨요', `${esc(C.title)} 전체 시간표`, '⏱️')}
      <table class="t1 tt"><tr><th>시각</th><th>무엇이 오나</th><th>전원이 할 일</th></tr>${steps(C).map(q => `<tr${q.hot ? ' class="hot"' : ''}><td class="n">${esc(sec(q.t))}</td><td>${esc(q.w)}</td><td>${esc(q.all || '')}</td></tr>`).join('')}</table>${foot()}</section>`;
    const pats = C.pats ? `<section class="pg">${hd('2부 · 이렇게 깨요', '인두질 무늬별 자리', '🟢')}<p>${esc(C.patNote || '')}</p><div class="pats">${C.pats.map(p => `<div><h4>${esc(p.name)} <small>우리 판 ${M.pat[p.n] || 0}번</small></h4>${arena(C, p)}<table class="t1"><tr><th>초록1</th><td>${esc(p.g1t)}</td></tr><tr><th>초록2</th><td>${esc(p.g2t)}</td></tr><tr><th>무리</th><td>${esc(p.grpt)}</td></tr><tr><th>보라 4명</th><td>${esc(p.purt)}</td></tr></table></div>`).join('')}</div>${foot()}</section>` : '';
    const brief = `<section class="pg">${hd('2부 · 이렇게 깨요', '다음 트라이 전에 공대장이 말할 것', '📣')}<ol class="bl">${C.brief.map(b => `<li>${esc(b)}</li>`).join('')}</ol>${foot()}</section>`;
    const old = document.querySelector('.jdprint'); if (old) old.remove();
    const box = document.createElement('div'); box.className = 'jdprint';
    box.innerHTML = cover + toc + now + exp + mech + tt + pats + brief;
    // 원래 페이지는 건드리지 않음: 숨은 iframe 에 스타일과 제안서만 옮겨 그 창에서 인쇄 (예전엔 본문에 붙였다 떼며 화면이 흔들림)
    const fr = document.createElement('iframe'); fr.setAttribute('aria-hidden', 'true'); fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    document.body.appendChild(fr);
    const fd = fr.contentDocument, css = [...document.querySelectorAll('style,link[rel="stylesheet"]')].map(n => n.outerHTML).join('');
    fd.open(); fd.write(`<!doctype html><html class="jprinting"><head><meta charset="utf-8"><title>택틱 제안서 - ${esc(zone)}</title>${css}</head><body></body></html>`); fd.close();
    fd.body.appendChild(fd.importNode(box, true));
    const go = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } finally { setTimeout(() => fr.remove(), 60000); } };
    const fonts = fd.fonts && fd.fonts.ready ? fd.fonts.ready : Promise.resolve(); fonts.then(() => setTimeout(go, 350), () => setTimeout(go, 350));
    return box;
  }

  /* ---------- 한눈에 보기 ---------- */
  function slides(S, M) {
    const C = M.C, SS = steps(C), L = [];
    L.push({ cls: 'cvS', t: '표지', g: '시작', h: `<div class="kk">🔬 심화 피드백 · ${esc(S.opt.pick.zone)} · ${esc(C.title)}</div><h1 class="cvh">${esc(C.head || '벽').replace(/\s*(세|두|네) 군데$/, m => '<br>' + m.trim())}.</h1><div class="sub">${esc(C.headSub || C.wall)}</div>
      <div class="bt"><div><b>${M.R.length}<em>/${M.T.length}</em></b><span>벽까지 간 판</span></div><div><b>${M.best != null ? Math.round(M.best * 10) / 10 + '%' : '–'}</b><span>최고 (보스 남은 HP)</span></div><div><b>${M.t0m ? mmss(M.t0m) : '–'}</b><span>가호가 오는 때</span></div></div>
      <div class="hint2">→ 키 · 스페이스로 넘김</div>` });
    const mks = Object.keys(C.cmp || {});
    if (mks.length) {
      L.push({ cls: 'mxS', t: `문제 기믹 ${mks.length}가지`, g: '시작', h: `<div class="top"><span class="no">문제 기믹</span><h2>우리를 막는 <u>${mks.length}가지</u></h2><span class="ts">${esc(C.title)}</span></div><ol class="mlist">${mks.map((k, i) => { const I = mechInfo(C, M, k); return `<li><b>${String(i + 1).padStart(2, '0')}</b><span>${esc(I.X.h)}</span><em>${esc(sec(I.w[0]))} ~ ${esc(sec(I.w[1]))}${I.pk ? ` · 막힌 판 ${I.pk.n}` : ''}</em></li>`; }).join('')}</ol>` });
      // 기믹마다: 📖 이 기믹은? → ✅ 이렇게 해요 → ⚠️ 주의사항 (한 장에 한 가지 · 점은 3개까지, 넘치면 다음 장)
      const ch = (A2, n) => { const R = []; for (let j = 0; j < A2.length; j += n) R.push(A2.slice(j, j + n)); return R.length ? R : [[]]; };
      mks.forEach((k, i) => { const I = mechInfo(C, M, k), no = String(i + 1).padStart(2, '0'), nm = String(I.X.h).split(' — ')[0];
        const top = (tag, cls, pg) => `<div class="top"><span class="no">${no}</span><h2>${esc(nm)} <span class="stag ${cls}">${tag}</span></h2><span class="ts">${esc(sec(I.w[0]))} ~ ${esc(sec(I.w[1]))}${pg || ''}</span></div>`;
        const ovL = I.ov.map(String), lead = ovL.filter(t => !t.startsWith('👉') && !t.startsWith('그래서')), pts = ovL.filter(t => t.startsWith('👉')).map(t => t.replace(/^👉\s*/, '')), so = ovL.filter(t => t.startsWith('그래서'));
        const PG = ch(pts, 3);
        PG.forEach((pp, j) => L.push({ cls: 'exS', t: `${nm} · 이 기믹은?`, g: `${no} ${nm}`, h: `${top('📖 이 기믹은?', 'ov', PG.length > 1 ? ` · ${j + 1}/${PG.length}` : '')}
          ${j === 0 ? `<p class="xlead">${lead.map(esc).join(' ')}</p>` : ''}${pp.length ? `<div class="xpts">${pp.map((t, q) => `<div class="xp"><b>${j * 3 + q + 1}</b><span>${esc(t)}</span></div>`).join('')}</div>` : ''}
          ${j === PG.length - 1 && so.length ? `<div class="xso">💡 ${so.map(esc).join(' ')}</div>` : ''}${j === 0 ? `<div class="xst">📊 ${esc(I.stat)}</div>` : ''}` }));
        const SG = ch(I.sug, 3);
        SG.forEach((pp, j) => L.push({ cls: 'exS', t: `${nm} · 이렇게 해요`, g: `${no} ${nm}`, h: `${top('✅ 이렇게 해요', 'sg', SG.length > 1 ? ` · ${j + 1}/${SG.length}` : '')}
          <ol class="xstep">${pp.map((t, q) => `<li><b>${j * 3 + q + 1}</b><span>${esc(t)}</span></li>`).join('')}</ol>` }));
        const W2 = I.warn2.length ? I.warn2 : ['순서만 지키면 따로 주의할 점 없어요'], WG = ch(W2, 3);
        WG.forEach((pp, j) => L.push({ cls: 'exS', t: `${nm} · 주의사항`, g: `${no} ${nm}`, h: `${top('⚠️ 주의사항', 'wn', WG.length > 1 ? ` · ${j + 1}/${WG.length}` : '')}
          <ul class="xwarn">${pp.map(t => `<li><i>⚠️</i><span>${esc(t)}</span></li>`).join('')}</ul>` }));
      });
    }
    L.push({ t: '한 줄씩 · 딱 네 가지', g: '정리', h: `<div class="kk">한 줄씩</div><h2>딱 네 가지</h2><div class="kg">${C.keys.map(k => `<div class="gl"><i>${k.ic}</i><b>${esc(k.h)}</b><small>${esc(k.s)}</small></div>`).join('')}</div>` });
    // 우리 플레이 타임라인
    if (M.R.some(t => t.tl)) L.push({ tl: 1, cls: 'tlS', t: '우리 플레이 타임라인', g: '정리', h: `<div class="top"><span class="no">우리 플레이</span><h2>판 하나를 <u>85초 선 위에</u></h2><span class="ts">아이콘을 누르면 칸별 줄이 펼쳐짐</span></div><div class="jf tlw"><div class="jdp v1"><section class="tl" data-dtl>${tlHtml(S, M)}</section></div></div>` });
    // 이상적인 움직임 재생
    L.push({ play: 1, t: '이상적인 움직임 (재생)', g: '정리', h: `<div class="top"><span class="no">이상적인 움직임</span><h2>${esc(C.title)} — <u>롤을 눌러 따라 보기</u></h2><span class="ts">스페이스 = 재생/멈춤</span></div>${playHtml(C, M)}` });
    // 우리 실제 vs 이상 (실수 종류마다 최근 판 하나)
    M.picks.forEach(pk => { const X = C.cmp[pk.k], sn = pk.sn, bad = sn.pl.filter(q => q[7]);
      const lab = k => (SLOTS(C).find(s => s[0] === k) || [0, k])[1];
      const why = bad.map(q => { if (pk.k === 'ice') { const f = sn.z[0]; const d = f ? Math.hypot(q[2] - f.x, q[3] - f.y) : null; return `<li><b>🧊 ${esc(lab(q[0]))}</b> — 화염구에서 ${d != null ? Math.round(d) + 'm' : '멀리'} (원 반지름 4m)</li>`; } return `<li><b>💀 ${esc(lab(q[0]))}</b> — 여기서 쓰러짐</li>`; }).join('');
      const no = String(M.picks.indexOf(pk) + 1).padStart(2, '0');
      L.push({ cmp: pk, cls: 'cmpS', t: `우리 vs 이상 · ${X.h.split(' — ')[0]}`, g: '우리 실제 vs 이상', h: `<div class="top"><span class="no">${no}</span><h2><u>${esc(X.good[0] || X.h)}</u></h2><span class="ts">${esc(pk.t.day || '')} ${pk.t.no || ''}트 · ${esc(sec(sn.rt))}</span></div><div class="sub2">${esc(X.h)} · ${esc(X.why)}</div>
        <div class="cmp"><div class="pn bad"><span class="lb x">✕ 우리</span><div class="v3" data-v="act"></div><ul>${why || '<li>이 순간 자리</li>'}</ul></div><div class="arw" aria-hidden="true">→</div>
        <div class="pn good"><span class="lb o">○ 이렇게 <small>${esc(sec(X.win ? X.win[0] : Math.max(C.win[0], sn.rt - 4)))} → ${esc(sec(X.win ? X.win[1] : sn.rt))} 반복</small></span><div class="v3" data-v="ide"></div><ul>${X.good.slice(1).map(g => `<li>${esc(g)}</li>`).join('') || `<li>${esc(X.good[0] || '')}</li>`}</ul></div></div>
        <div class="bt sm"><div><b>${pk.n}판</b><span>이걸로 막힌 판</span></div><div><b>${esc(sec(sn.rt))}</b><span>터진 시각</span></div><div><b>${bad.length}명</b><span>${pk.k === 'ice' ? '얼음이 남은 사람' : '쓰러진 사람'}</span></div></div>` }); });
    if (!M.picks.length) L.push({ t: '우리 실제 vs 이상', g: '우리 실제 vs 이상', h: `<div class="kk">우리 실제 vs 이상</div><h2>${st0(M)}</h2>` });
    if (M.causes.length) { const mx = M.causes[0].L.length;
      L.push({ t: '벽에서 무엇에 쓰러졌나', g: '우리 기록', h: `<div class="kk">우리 기록 ${M.R.length}판</div><h2>벽에서 무엇에 쓰러졌나</h2><div class="bars">${M.causes.slice(0, 7).map((g, i) => { const ts = g.L.map(d => d.rt).sort((a, b) => a - b); return `<div><span>${esc(g.k)}</span><i style="width:${(g.L.length / mx * 100).toFixed(1)}%;animation-delay:${i * 90}ms"></i><small>${g.L.length}명 · +${Math.round(ts[0])}~${Math.round(ts[ts.length - 1])}초</small></div>`; }).join('')}</div>` }); }
    (C.pats || []).forEach(p => L.push({ t: `인두질 · ${p.name}`, g: '인두질 무늬', h: `<div class="kk">인두질 · 우리 판 ${M.pat[p.n] || 0}번</div><h2>${esc(p.name)} — 용 ${p.dr.map(h => h % 1 ? Math.floor(h) + '시 반' : (h || 12) + '시').join(' · ')}</h2><div class="pg2">${arena(C, p, 1)}<dl><dt>먼저 두 마리</dt><dd>${p.first.map(h => h % 1 ? Math.floor(h) + '시 반' : (h || 12) + '시').join(' · ')} → 초록1</dd><dt>초록1</dt><dd>${esc(p.g1t)}</dd><dt>초록2</dt><dd>${esc(p.g2t)}</dd><dt>무리</dt><dd>${esc(p.grpt)}</dd><dt>보라 4명</dt><dd>${esc(p.purt)}</dd></dl></div>` }));
    L.push({ t: '공대장 브리핑', g: '마무리', h: `<div class="kk">다음 트라이 전에</div><h2>공대장 브리핑</h2><ol class="bl">${C.brief.map(b => `<li>${esc(b)}</li>`).join('')}</ol>` });
    return L;
  }
  function playHtml(C, M) {
    const SS = steps(C), x = t => ((t - C.win[0]) / (C.win[1] - C.win[0]) * 100).toFixed(2);
    const RC = { T: '#3d8fe0', H: '#1f9d55', D: '#d24545' };
    return `<div class="ipl"><div class="pl3"><div class="v3" data-v="play"></div><div class="side"><div class="rch" role="group" aria-label="강조할 칸"><button type="button" class="rch-b" data-fo="" aria-pressed="true">전원</button>${SLOTS(C).map(q => `<button type="button" class="rch-b" data-fo="${esc(q[0])}" aria-pressed="false" style="--rc:${RC[q[2]] || '#888'}">${esc(q[0])}</button>`).join('')}</div>
      <div class="nowc"><span class="t">+0.0</span><div><b class="w"></b><p class="a"></p></div></div><div class="nextc"></div><div class="rl"></div>
      <div class="opt">${C.pats ? `<label class="optl">인두질 무늬 <select data-pt>${C.pats.map(p => `<option value="${p.n}"${p.n === M.patTop ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>` : ''}</div>
      <div class="ex">🧊 얼음 · 🔥 불 · ⚡ 번개 · 징은 판마다 다른 사람에게 붙음 → 여기서는 한 판 예시</div></div></div>
      <div class="ipb"><button type="button" class="pp" data-pp aria-label="재생">▶</button><button type="button" class="spd" data-spd>1×</button><div class="trk">${(C.chapters || []).map(c => `<i style="left:${x(c[1])}%;width:${(x(c[2]) - x(c[1])).toFixed(2)}%;--c:${c[3]}"></i>`).join('')}${SS.map(q => `<em class="${q.hot ? 'hot' : ''}" style="left:${x(q.t)}%" title="${esc(sec(q.t))} ${esc(q.w)}"></em>`).join('')}<input type="range" class="trk-i" min="${C.win[0]}" max="${C.win[1]}" step="0.1" value="${C.win[0]}" aria-label="시각"></div><span class="tm"></span></div></div>`;
  }
  // 이상적인 움직임 재생기 (페이지 · 한눈에 보기 같이 씀). run(mk, every) = 3D/SVG 그리기
  function idealPlayer(el, C, M, run) {
    const SS = steps(C);
    let TR = track(C, (C.pats || []).find(q => q.n === M.patTop) || (C.pats || [])[0] || {}), t = C.win[0], on = 0, sp = 1, last = performance.now(), fo = '';
    const rg = el.querySelector('input[type=range]'), tm = el.querySelector('.tm'), pp = el.querySelector('[data-pp]'), spd = el.querySelector('[data-spd]');
    const W = el.querySelector('.nowc .w'), A = el.querySelector('.nowc .a'), Tn = el.querySelector('.nowc .t'), NX = el.querySelector('.nextc'), RLs = el.querySelector('.rl');
    const roleOf = k => { const q = SLOTS(C).find(z => z[0] === k); if (!q) return null; return q[2] === 'T' ? k : q[2] === 'H' ? '힐' : (/^D[12]$/.test(k) ? '근딜' : '원딜'); };
    let lastI = -1;
    const side = () => { const i = SS.reduce((a, q, k) => q.t <= t + .05 ? k : a, 0), q = SS[i]; Tn.textContent = (t < 0 ? '−' : '+') + Math.abs(t).toFixed(1); if (i === lastI) return; lastI = i;
      W.textContent = q.w; A.textContent = q.all || ''; const n = SS[i + 1]; NX.innerHTML = n ? `<span>다음</span> ${esc(sec(n.t))} ${esc(n.w)}` : '';
      const fr = fo ? roleOf(fo) : null;
      RLs.innerHTML = C.roles.map((r, k) => (q.do || [])[k] ? `<div class="${fr ? (fr === r[0] ? 'me' : 'dim') : ''}"><b style="--rc:${ROLEP[r[0]] || '#888'}">${esc(r[0])}</b>${esc(q.do[k])}</div>` : '').join(''); };
    run(() => { const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now; if (on) { t += dt * sp; if (t >= C.win[1]) { t = C.win[1]; on = 0; pp.textContent = '▶'; } rg.value = t; }
      rg.parentNode.style.setProperty('--p', ((t - C.win[0]) / (C.win[1] - C.win[0]) * 100).toFixed(2) + '%');
      tm.textContent = `${sec(Math.round(t * 10) / 10)} / ${C.win[1]}초`; side(); return idealScene(C, TR, t, fo); }, 1);
    const tog = () => { if (t >= C.win[1]) t = C.win[0]; on = !on; pp.textContent = on ? '❚❚' : '▶'; pp.setAttribute('aria-label', on ? '멈춤' : '재생'); };
    pp.addEventListener('click', e => { e.stopPropagation(); tog(); });
    spd.addEventListener('click', e => { e.stopPropagation(); sp = sp === 1 ? 2 : sp === 2 ? .5 : 1; spd.textContent = sp + '×'; });
    rg.addEventListener('input', e => { e.stopPropagation(); t = +rg.value; lastI = -1; }); rg.addEventListener('click', e => e.stopPropagation());
    el.querySelectorAll('[data-fo]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); fo = b.dataset.fo; lastI = -1; el.querySelectorAll('[data-fo]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }));
    const ps = el.querySelector('[data-pt]');
    if (ps) { ps.addEventListener('click', e => e.stopPropagation()); ps.addEventListener('change', () => { TR = track(C, C.pats.find(q => q.n === +ps.value)); }); }
    return { tog, stop: () => { on = 0; } };
  }
  const st0 = M => M.R.length ? '기록에 장면이 아직 없어 (다음 트라이부터 자동으로 채워짐)' : '벽 구간까지 간 판이 아직 없어';
  function ppt(S, api) {
    addCss();
    const st = load(S, api), M = model(S, st), C = M.C, L = slides(S, M), SS = steps(C);
    const host = (S.el && S.el.closest('dialog')) || document.body;
    const ov = document.createElement('div'); ov.className = 'jdpp'; ov.tabIndex = -1;
    ov.innerHTML = `<div class="stage">${L.map(o => `<div class="sl ${o.cls || ''}">${o.h}</div>`).join('')}</div><div class="bar"><button type="button" class="x" aria-label="닫기" title="닫기 (Esc)">✕</button><div class="dots">${L.map((_, k) => `<i data-k="${k}"></i>`).join('')}</div><button type="button" class="fs" title="전체 화면 (F)">⛶ 전체 화면</button><span class="pg"></span></div>
      <div class="tz" aria-hidden="true"></div><nav class="toc" aria-label="슬라이드 목차"><div class="tch">📑 목차</div>${(() => { let g0 = null, h = ''; L.forEach((o, k) => { const g = o.g || ''; if (g !== g0) { h += `${g0 !== null ? '</ol>' : ''}<div class="tcg">${esc(g)}</div><ol>`; g0 = g; } h += `<li><button type="button" data-tk="${k}"><em>${k + 1}</em><span>${esc(o.t || '')}</span></button></li>`; }); return h + '</ol>'; })()}</nav>`;
    host.appendChild(ov); requestAnimationFrame(() => ov.classList.add('on')); ov.focus();
    const toc = ov.querySelector('.toc'); let tocT = 0; const tocOn = on => { clearTimeout(tocT); if (on) toc.classList.add('on'); else tocT = setTimeout(() => toc.classList.remove('on'), 220); };
    ov.querySelector('.tz').addEventListener('mouseenter', () => tocOn(1)); toc.addEventListener('mouseenter', () => tocOn(1)); toc.addEventListener('mouseleave', () => tocOn(0));
    toc.addEventListener('click', e => { const b = e.target.closest('[data-tk]'); if (!b) return; e.stopPropagation(); go(+b.dataset.tk); toc.classList.remove('on'); });
    let cur = -1, live = []; const N = L.length, sl = ov.querySelectorAll('.sl');
    const kill = () => { live.forEach(f => { try { f(); } catch (e) {} }); live = []; };
    const mountAll = i => { const o = L[i], el = sl[i];
      el.querySelectorAll('.v3').forEach(v => { v.innerHTML = '';
        const run = (mk, every) => { let h = null, raf = 0, dead = 0; const tick = () => { if (dead) return; const SC = mk(); if (h) h.update(SC); else if (v._svg) v.innerHTML = svgScene(C, SC); if (every) raf = requestAnimationFrame(tick); };
          mount3(v, C, S.opt.pick.zone).then(x => { if (dead) { x.dispose(); return; } h = x; tick(); }).catch(() => { v._svg = 1; tick(); });
          live.push(() => { dead = 1; cancelAnimationFrame(raf); if (h) h.dispose(); v.innerHTML = ''; }); };
        if (v.dataset.v === 'act') run(() => snapScene(C, o.cmp.sn), 0);
        else if (v.dataset.v === 'ide') { const p = (C.pats || []).find(q => q.n === (o.cmp.sn.pat || M.patTop)) || (C.pats || [])[0] || {}, TR = track(C, p), X = C.cmp[o.cmp.k] || {}, a = X.win ? X.win[0] : Math.max(C.win[0], o.cmp.sn.rt - 4), b = X.win ? X.win[1] : o.cmp.sn.rt, t0 = performance.now();
          run(() => { const u = ((performance.now() - t0) / 1000) % (b - a + 1.5), t = Math.min(b, a + u); return idealScene(C, TR, t, null); }, 1); }
        else if (v.dataset.v === 'play') player(el, v, run); }); };
    const player = (el, v, run) => { const P = idealPlayer(el, C, M, run); el._tog = P.tog; live.push(P.stop); };
    const go = i => { const n = Math.max(0, Math.min(N - 1, i)); if (n === cur) return; kill(); cur = n; sl.forEach((s, k) => { s.classList.toggle('cur', k === cur); s.classList.toggle('past', k < cur); }); ov.querySelectorAll('.dots i').forEach((d, k) => d.classList.toggle('on', k === cur)); ov.querySelector('.pg').textContent = `${cur + 1} / ${N}`; ov.querySelectorAll('.toc [data-tk]').forEach(b => { const on = +b.dataset.tk === cur; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); mountAll(cur); };
    const close = () => { kill(); document.removeEventListener('keydown', key, true); if (document.fullscreenElement === ov) document.exitFullscreen().catch(() => {}); ov.classList.remove('on'); setTimeout(() => ov.remove(), 320); };
    const fs = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (ov.requestFullscreen) ov.requestFullscreen().catch(() => {}); };
    const key = e => { if (!ov.isConnected) return; const k = e.key, tg = e.target;
      if (tg && /^(SELECT|INPUT)$/.test(tg.tagName) && k !== 'Escape') return;
      if (k === 'Escape') { if (document.fullscreenElement) return; e.preventDefault(); e.stopPropagation(); close(); }
      else if (k === ' ' && L[cur].play && sl[cur]._tog) { e.preventDefault(); e.stopPropagation(); sl[cur]._tog(); }
      else if (k === 'ArrowRight' || k === 'PageDown' || k === ' ' || k === 'Enter') { e.preventDefault(); e.stopPropagation(); go(cur + 1); }
      else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace') { e.preventDefault(); e.stopPropagation(); go(cur - 1); }
      else if (k === 'Home') { e.preventDefault(); go(0); } else if (k === 'End') { e.preventDefault(); go(N - 1); }
      else if (k === 'f' || k === 'F') { e.preventDefault(); fs(); }
      else if (k === 't' || k === 'T') { e.preventDefault(); toc.classList.toggle('on'); } };
    document.addEventListener('keydown', key, true);
    if (host.tagName === 'DIALOG') host.addEventListener('cancel', e => { if (ov.isConnected) e.preventDefault(); }, { once: true });
    ov.querySelector('.x').addEventListener('click', close); ov.querySelector('.fs').addEventListener('click', fs);
    ov.querySelectorAll('.dots i').forEach(d => d.addEventListener('click', ev => { ev.stopPropagation(); go(+d.dataset.k); }));
    ov.querySelector('.stage').addEventListener('click', e => { if (e.target.closest('.v3,.ipb,.opt,.cmp,.tlw') || e.composedPath().some(n => n.classList && n.classList.contains('tlw'))) return; const r = e.currentTarget.getBoundingClientRect(); go(e.clientX < r.left + r.width / 3 ? cur - 1 : cur + 1); });
    ov.querySelectorAll('.tlw [data-dtl]').forEach(b => { try { bindTl(S, b); } catch (e) { console.warn('[deep tl ppt]', e); } });
    go(0);
  }
  function bindTl(S, box0) {
    const box = box0 || S.el.querySelector('.jdp [data-dtl]'); if (!box || box._b) return; box._b = 1;
    const redo = () => { const st = load(S, S._api), M = model(S, st); box.innerHTML = tlHtml(S, M); };
    const ddClose = () => { const d = box.querySelector('.dd.open'); if (d) { d.classList.remove('open'); d.querySelector('.ddb').setAttribute('aria-expanded', 'false'); } };
    document.addEventListener('click', e => { if (!e.target.closest || !e.target.closest('.jdp .dd')) ddClose(); });
    box.addEventListener('keydown', e => { if (e.key === 'Escape') ddClose(); });
    box.addEventListener('click', e => {
      const bb = e.target.closest('.ddb'); if (bb) { const d = bb.parentNode, on = !d.classList.contains('open'); d.classList.toggle('open', on); bb.setAttribute('aria-expanded', String(on)); if (on) { const c = d.querySelector('.ddo.on'); if (c) c.scrollIntoView({ block: 'nearest' }); } return; }
      const o = e.target.closest('[data-dtry]'); if (o) { S._dTry = o.dataset.dtry; S._dEv = null; redo(); return; } });
    box.addEventListener('click', e => { const b = e.target.closest('[data-dev]'); if (!b) return; const i = +b.dataset.dev; S._dEv = i < 0 || S._dEv === i ? null : i; redo();
      const ln = box.querySelector('.lanes'); if (ln && S._dEv != null) ln.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
  }
  function bind(S) {
    try { bindTl(S); } catch (e) { console.warn('[deep tl]', e); }
    S.el.querySelectorAll('.jdp [data-dpp]').forEach(b => b.addEventListener('click', () => ppt(S, S._api)));
    S.el.querySelectorAll('.jdp [data-dpdf]').forEach(b => b.addEventListener('click', () => proposal(S, S._api)));
    try { board(S); } catch (e) { console.warn('[deep board]', e); }
    try { finPlayer(S); } catch (e) { console.warn('[deep fin]', e); }
  }
  function finPlayer(S) {
    const box = S.el.querySelector('.jdp [data-dfin]'); if (!box) return;
    if (S._dF) S._dF(); const C = cfgOf(S.opt.pick.zone), st = load(S, S._api), M = model(S, st), v = box.querySelector('.v3');
    let dead = 0, h = null, raf = 0, P = null; const io = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting) || P) return; io.disconnect();
      P = idealPlayer(box, C, M, (mk, every) => { const tick = () => { if (dead) return; if (!v.isConnected) { dead = 1; if (h) h.dispose(); return; } const SC = mk(); if (h) h.update(SC); else if (v._svg) v.innerHTML = svgScene(C, SC); if (every) raf = requestAnimationFrame(tick); };
        mount3(v, C, S.opt.pick.zone).then(x => { if (dead) { x.dispose(); return; } h = x; tick(); }).catch(() => { v._svg = 1; tick(); }); }); }, { rootMargin: '200px' });
    io.observe(box);
    S._dF = () => { dead = 1; io.disconnect(); cancelAnimationFrame(raf); if (h) try { h.dispose(); } catch (e) {} };
  }
  window.JamDeep = { has: z => !!cfgOf(z), view, bind, ppt, proposal, _one: one, _scene: idealScene, _track: track };
})();
