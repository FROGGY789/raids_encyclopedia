/* review-deep.js — 「🔬 심화 피드백」 (📈 공대 발전노트 안의 두 번째 보기)
 *   여러 날 같은 곳에서 막힐 때: 그 벽 구간만 떼어 우리 트라이 기록으로 다시 세고(사망 시각 · 원인 · 화염구 같은 핵심 점검),
 *   deep-data.js 에 적은 택틱(초 단위 흐름 · 롤별 자리 · 무늬별 자리)과 함께 페이지 + PPT 로 보여 줌.
 *   레이드를 늘릴 때는 deep-data.js 에 존 하나만 더 적으면 됨. 화면에는 이름을 쓰지 않음(롤만). */
(() => {
  const VER = 1, LS = 'jamkeon.deep.v' + VER;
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
    (sum.te || []).forEach(q => { if (seen.has('ice') || q[3] !== '0005' || q[0] < T0 + 8000 || q[0] > T0 + 60000) return;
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
  function one(sum, C) {
    const a = (sum.ec || []).find(c => c[1] === C.anchor) || (sum.er || []).find(r => r[1] === C.anchor);
    const dur = (sum.dur || 0) / 1000;
    if (!a) return { r: 0, dur, pct: sum.bossPct };
    const T0 = a[0], J = {}; (sum.players || []).forEach(p => { J[String(p.id)] = p.job; });
    const de = (sum.deaths || []).filter(x => x.t >= T0 + C.win[0] * 1000 && x.t <= T0 + C.win[1] * 1000)
      .map(x => ({ rt: Math.round((x.t - T0) / 100) / 10, by: KN(x.by || '') || '?', ro: ROLE(J[String(x.id)]) }));
    let ck = null; try { ck = C.check ? C.check.call(C, sum, T0) : null; } catch (e) { console.warn('[deep check]', e); }
    let sn = []; try { sn = snaps(sum, T0, C); sn.forEach(s => { s.pat = ck && ck.pat; }); } catch (e) { console.warn('[deep snap]', e); }
    return { r: 1, T0s: Math.round(T0 / 100) / 10, dur, last: dur - T0 / 1000, pct: sum.bossPct, de, ck, sn, n8: (sum.players || []).length };
  }
  function load(S, api) {
    const P = S.opt.pick, C = cfgOf(P.zone), key = P.R.map(g => g.list.map(x => x.id).join(',')).join('|');
    let st = STATE.get(key); if (st) return st;
    const all = P.R.flatMap((g, ri) => g.list.map((x, k) => Object.assign({}, x, { ri, day: g.day, no: k + 1 })));
    st = { all, k: 0, n: all.length, res: {}, done: 0 }; STATE.set(key, st);
    if (!window.JamLive || !window.JamLive.getSum) { st.done = 1; st.err = 1; return st; }
    const Q = all.slice(), mk = x => `${x.id}|${C.v}`;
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
.jf .jdp .strip .dt{position:absolute;width:11px;height:11px;margin:-5.5px 0 0 -5.5px;border-radius:50%;border:2px solid #fff;box-shadow:0 1px 3px #0003}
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
.jdpp .pl3{display:grid;grid-template-columns:1.45fr 1fr;gap:calc(2*var(--u));flex:1;min-height:0}
.jdpp .pl3 .v3{height:100%}
.jdpp .side{display:flex;flex-direction:column;gap:calc(.9*var(--u));min-height:0}
.jdpp .nowc{display:flex;gap:calc(1.4*var(--u));align-items:center;background:#ffffff12;border-radius:calc(1.4*var(--u));padding:calc(1.2*var(--u)) calc(1.4*var(--u))}
.jdpp .nowc .t{font-size:calc(3*var(--u));font-weight:900;color:#a5b4fc;font-variant-numeric:tabular-nums;white-space:nowrap;min-width:calc(8*var(--u))}
.jdpp .nowc b{display:block;font-size:calc(1.7*var(--u));line-height:1.3;word-break:keep-all}.jdpp .nowc p{margin:calc(.3*var(--u)) 0 0;font-size:calc(1.3*var(--u));line-height:1.5;opacity:.85;word-break:keep-all}
.jdpp .nextc{font-size:calc(1.3*var(--u));opacity:.85;word-break:keep-all}.jdpp .nextc span{color:#7dd3fc;font-weight:900;margin-right:calc(.5*var(--u))}
.jdpp .rl{display:grid;gap:calc(.5*var(--u))}.jdpp .rl div{display:flex;gap:calc(.8*var(--u));align-items:center;font-size:calc(1.35*var(--u));word-break:keep-all}
.jdpp .opt{display:flex;flex-wrap:wrap;gap:calc(1*var(--u));margin-top:auto;font-size:calc(1.2*var(--u));font-weight:800}
.jdpp .opt select{font:inherit;font-size:calc(1.2*var(--u));margin-left:calc(.5*var(--u));background:#ffffff18;color:#fff;border:1px solid #ffffff30;border-radius:999px;padding:calc(.3*var(--u)) calc(.8*var(--u))}
.jdpp .opt option{color:#111}
.jdpp .ex{font-size:calc(1.1*var(--u));opacity:.6;word-break:keep-all}
.jdpp .pbar{display:flex;align-items:center;gap:calc(1*var(--u));margin-top:calc(1.2*var(--u))}
.jdpp .pbar button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:calc(3.6*var(--u));min-width:calc(3.6*var(--u));padding:0 calc(1*var(--u));border-radius:999px;border:0;background:#fff;color:#1a1530;font:inherit;font-size:calc(1.4*var(--u));font-weight:900;cursor:pointer;white-space:nowrap}
.jdpp .pbar .spd{background:#ffffff1c;color:#fff}
.jdpp .trk{position:relative;flex:1;height:calc(3*var(--u));border-radius:calc(.8*var(--u));background:#ffffff0c;overflow:hidden}
.jdpp .trk i{position:absolute;top:0;bottom:0;background:color-mix(in srgb,var(--c) 26%,transparent);border-left:2px solid var(--c)}
.jdpp .trk em{position:absolute;top:30%;width:3px;height:40%;margin-left:-1.5px;border-radius:2px;background:#fff9}.jdpp .trk em.hot{background:#ff6b81;height:60%;top:20%}
.jdpp .trk input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.jdpp .trk::after{content:"";position:absolute;top:0;bottom:0;left:var(--p,0%);width:3px;background:#fff}
.jdpp .pbar .tm{font-size:calc(1.3*var(--u));font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}
.jdpp .sub2{font-size:calc(1.45*var(--u));opacity:.8;margin:calc(-.6*var(--u)) 0 calc(1.2*var(--u));word-break:keep-all}
.jdpp .cmp{display:grid;grid-template-columns:1fr 1fr;gap:calc(1.6*var(--u));flex:1;min-height:0}
.jdpp .pn{display:flex;flex-direction:column;gap:calc(.8*var(--u));border-radius:calc(1.6*var(--u));padding:calc(1.2*var(--u));background:#ffffff0a;border:1px solid #ffffff18;min-height:0}
.jdpp .pn.bad{box-shadow:inset 0 3px 0 #ef4444}.jdpp .pn.good{box-shadow:inset 0 3px 0 #22c55e}
.jdpp .pn .lb{font-size:calc(1.6*var(--u));font-weight:900;white-space:nowrap}.jdpp .pn .lb small{font-size:calc(1.1*var(--u));opacity:.65;margin-left:calc(.6*var(--u));font-weight:700}
.jdpp .pn .v3{flex:1;min-height:0}
.jdpp .pn ul{margin:0;padding-left:calc(1.6*var(--u));font-size:calc(1.35*var(--u));line-height:1.6;word-break:keep-all}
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
    const rc = C.roles.map((r, k) => (s.do || [])[k] ? `<div class="rc"><b style="--rc:${ROLEP[r[0]] || '#888'}">${esc(r[0])}</b><span>${esc(s.do[k])}</span></div>` : '').join('');
    return `<article class="sc${s.hot ? ' hot' : ''}" data-i="${i}" data-t="${s.t}" style="--cc:${ch ? ch[3] : '#7ee2ae'}" tabindex="0">
      <div class="st"><span class="tm">${esc(sec(s.t))}</span>${s.c != null ? `<span class="cs">시전 ${esc(sec(s.c))}</span>` : ''}${n ? `<span class="dc" title="이 칸 시간대에 쓰러진 수 (우리 기록)">💀 ${n}</span>` : ''}</div>
      <h4>${esc(s.w)}</h4>${s.now ? `<div class="lk same">＝ 동시에 · ${esc(s.now)}</div>` : ''}${s.next ? `<div class="lk nx">→ 바로 뒤 · ${esc(s.next)}</div>` : ''}
      ${s.all ? `<p>${esc(s.all)}</p>` : ''}${rc ? `<div class="rr">${rc}</div>` : ''}${s.tip ? `<div class="warn">⚠ ${esc(s.tip)}</div>` : ''}</article>`;
  }
  function view(S, api) {
    addCss(); STATE.cur = S; S._api = api;
    const C = cfgOf(S.opt.pick.zone); if (!C) return '<div class="jdp"><section><p class="emp">이 던전은 아직 심화 피드백이 없어.</p></section></div>';
    const st = load(S, api), M = model(S, st), wait = !st.done;
    const hot = M.causes.slice(0, 7), cc = k => { const i = hot.findIndex(g => g.k === k); return i >= 0 ? COL[i] : '#a3a8b4'; };
    const hero = `<section class="hero"><div style="min-width:0;flex:1 1 320px"><div class="k">🔬 심화 피드백 · ${esc(C.title)}</div>
      <div class="big">${esc(S.opt.pick.zone)}</div><div class="sub">${esc(C.wall)}</div>
      <div class="nums"><span>벽까지 간 판 <b>${M.R.length}</b> / ${M.T.length}</span>${M.cau ? `<span>인두질까지 <b>${M.cau}</b>판</span>` : ''}${M.t0m ? `<span>우리 판 가호 시각 <b>${mmss(M.t0m)}</b>쯤</span>` : ''}${M.best != null ? `<span>최고 <b>${Math.round(M.best * 10) / 10}%</b></span>` : ''}${wait ? `<span class="jdp-prog prog">트라이 기록 읽는 중 ${st.k} / ${st.n}…</span>` : ''}</div></div>
      <button type="button" class="pptb" data-dpp="1">🎞 한눈에 보기</button></section>`;
    const keys = `<section><h3>딱 네 가지 <small>이것만 지키면 벽을 넘음</small></h3><div class="keys">${C.keys.map(k => `<div><i>${k.ic}</i><b>${esc(k.h)}</b><small>${esc(k.s)}</small></div>`).join('')}</div></section>`;
    // 작전판: 왼쪽 3D 판(이상적인 움직임) · 오른쪽 초 단위 카드 — 카드를 스크롤하면 판이 그 순간으로 움직임
    const SS = steps(C), pat = S._dPat || M.patTop;
    const ops = `<section class="ops"><div class="oh"><div><div class="k">작전판</div><h3>${esc(C.title)} · 초 단위로 어디에 서나</h3></div>
      <div class="chips">${(C.chapters || []).map((c, i) => `<button type="button" class="cp" data-dch="${i}" style="--c:${c[3]}">${i + 1}. ${esc(c[0])}</button>`).join('')}</div></div>
      <div class="bw"><aside class="board"><div class="b3" data-dboard></div>
        <div class="bctl"><span class="bnow"></span><button type="button" class="bpl" data-dplay title="이 카드 시각부터 다음 카드까지 재생">▶ 재생</button></div>
        ${C.pats ? `<div class="bpat"><span>인두질 무늬</span>${C.pats.map(p => `<button type="button" data-dpat="${p.n}" aria-pressed="${p.n === pat}">${p.n}</button>`).join('')}</div>` : ''}
        <div class="blg"><span><i style="background:#3d8fe0"></i>탱</span><span><i style="background:#1f9d55"></i>힐</span><span><i style="background:#d24545"></i>딜</span><span>🧊 얼음 · 🔥 불 · ⚡ 번개 = 한 판 예시</span></div></aside>
      <div class="cards">${SS.map((s, i) => card(C, M, s, i, SS)).join('')}</div></div></section>`;
    const x = t => ((t - C.win[0]) / (C.win[1] - C.win[0]) * 100).toFixed(2);
    const zones = SS.filter(s => s.hot).map(s => { const a = Math.max(C.win[0], s.t - 4), b = Math.min(C.win[1], s.t + 9); return `<div class="hz" style="left:${x(a)}%;width:${(x(b) - x(a)).toFixed(2)}%"><b>${esc(s.w.split(' ')[0])}</b></div>`; }).join('');
    const lanes = {}; const dots = M.D.map(d => { const k = Math.round(d.rt); lanes[k] = (lanes[k] || 0) + 1; return `<i class="dt" title="${esc(sec(d.rt))} · ${esc(d.by)} · ${esc(d.ro)}" style="left:${x(d.rt)}%;top:${Math.min(92, 22 + (lanes[k] - 1) * 12)}%;background:${cc(d.by)}"></i>`; }).join('');
    const axis = []; for (let t = 0; t <= C.win[1]; t += 10) axis.push(`<span style="left:${x(t)}%">${t ? '+' + t + '초' : '가호'}</span>`);
    const strip = `<section><h3>벽에서 언제 · 무엇에 쓰러졌나 <small>점 하나 = 한 명 · 가로 = 「${esc(C.anchor)}」 시전부터 지난 초 · 우리 기록 ${M.R.length}판</small></h3>
      ${M.D.length ? `<div class="strip">${zones}${dots}<div class="ax">${axis.join('')}</div></div><div class="cz">${hot.map(g => { const ts = g.L.map(d => d.rt).sort((a, b) => a - b); return `<span><i style="background:${cc(g.k)}"></i>${esc(g.k)} ${g.L.length}<small>+${Math.round(ts[0])}~${Math.round(ts[ts.length - 1])}초</small></span>`; }).join('')}</div>` : `<p class="emp">${wait ? '기록 읽는 중…' : '벽 구간까지 간 판이 아직 없어.'}</p>`}</section>`;
    const ice = M.ice.need ? `<section><h3>화염구 점검 <small>불이 터질 때 얼음발톱을 가진 사람 중 같이 맞은 비율</small></h3><div class="ck"><div class="rg">${Math.round(M.ice.took / M.ice.need * 100)}%<small>${M.ice.took} / ${M.ice.need}명</small></div>
      <p>얼음발톱은 약 25초 · 얼음구는 같은 사람에게 24.8초마다 옴 → <b>얼음을 받은 뒤 다음 불 한 번</b>을 꼭 맞아야 지워짐. 지금은 얼음 가진 사람 대부분이 불을 비켜 서 있어서 두 번째 얼음구(+34.8초~)에 차례로 쓰러짐. 목표 = 100%.</p></div></section>` : '';
    const pats = C.pats ? `<section><h3>인두질 무늬별 자리 <small>${esc(C.patNote)}</small></h3><div class="pats">${C.pats.map(p => `<div class="pat"><h4>${esc(p.name)}<small>우리 판 ${M.pat[p.n] || 0}번</small></h4>${arena(C, p)}
      <dl><dt>초록1</dt><dd>${esc(p.g1t)}</dd><dt>초록2</dt><dd>${esc(p.g2t)}</dd><dt>무리</dt><dd>${esc(p.grpt)}</dd><dt>보라 4명</dt><dd>${esc(p.purt)}</dd></dl></div>`).join('')}</div></section>` : '';
    const brief = `<section><h3>다음 트라이 전에 공대장이 말할 것</h3><ol class="brief">${C.brief.map(b => `<li>${esc(b)}</li>`).join('')}</ol></section>`;
    return `<div class="jdp">${hero}${keys}${ops}${strip}${ice}${pats}${brief}</div>`;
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
    B.io = new IntersectionObserver(() => { const mid = innerHeight * .4; let bi = B.i, bd = 1e9; cards.forEach((c, k) => { const r = c.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const d = Math.abs((r.top + Math.min(r.height, 160) / 2) - mid); if (d < bd) { bd = d; bi = k; } }); act(bi); }, { threshold: [0, .25, .5, .75, 1], rootMargin: '-20% 0px -40% 0px' });
    cards.forEach((c, k) => { B.io.observe(c); c.addEventListener('click', () => act(k)); c.addEventListener('keydown', e => { if (e.key === 'Enter') act(k); }); });
    cards[0] && cards[0].classList.add('on');
    S.el.querySelectorAll('.jdp [data-dch]').forEach(b => b.addEventListener('click', () => { const c = C.chapters[+b.dataset.dch], k = SS.findIndex(s => s.t >= c[1]); if (k >= 0) { cards[k].scrollIntoView({ behavior: 'smooth', block: 'center' }); act(k); } }));
    S.el.querySelectorAll('.jdp [data-dpat]').forEach(b => b.addEventListener('click', () => { S._dPat = +b.dataset.dpat; S.el.querySelectorAll('.jdp [data-dpat]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      B.tr = track(C, C.pats.find(p => p.n === S._dPat)); const k = SS.findIndex(s => s.t >= 64); if (k >= 0) { cards[k].scrollIntoView({ behavior: 'smooth', block: 'center' }); act(k); } draw(); }));
    const pb = S.el.querySelector('.jdp [data-dplay]'); if (pb) pb.addEventListener('click', () => { const i = B.i, a = SS[i].t, b = SS[i + 1] ? SS[i + 1].t : C.win[1]; B.tc = a; B.go(b, 1); });
  }

  /* ---------- 한눈에 보기 ---------- */
  function slides(S, M) {
    const C = M.C, SS = steps(C), L = [];
    L.push({ h: `<div class="kk">🔬 심화 피드백</div><h1>${esc(S.opt.pick.zone)}<br>${esc(C.title)}</h1><div class="sub">${esc(C.wall)}</div><div class="sub">벽까지 간 판 ${M.R.length} / ${M.T.length}${M.best != null ? ` · 최고 ${Math.round(M.best * 10) / 10}%` : ''}${M.t0m ? ` · 가호는 우리 판 ${mmss(M.t0m)}쯤` : ''}</div><div class="sub">→ 키 · 스페이스로 넘김 · 다음 장은 이상적인 움직임을 처음부터 끝까지 3D로 재생</div>` });
    L.push({ h: `<div class="kk">한 줄씩</div><h2>딱 네 가지</h2><div class="kg">${C.keys.map(k => `<div class="gl"><i>${k.ic}</i><b>${esc(k.h)}</b><small>${esc(k.s)}</small></div>`).join('')}</div>` });
    // 이상적인 움직임 재생
    L.push({ play: 1, h: `<div class="kk">이상적인 움직임 · 처음부터 끝까지</div><h2>${esc(C.title)} — 롤마다 어디로 가는지 따라가 보기</h2>
      <div class="pl3"><div class="v3" data-v="play"></div><div class="side"><div class="nowc"><span class="t">+0.0</span><div><b class="w"></b><p class="a"></p></div></div><div class="nextc"></div><div class="rl"></div>
        <div class="opt"><label>내 칸만 보기 <select data-fo><option value="">전원</option>${SLOTS(C).map(s => `<option value="${s[0]}">${esc(s[1])}</option>`).join('')}</select></label>${C.pats ? `<label>인두질 무늬 <select data-pt>${C.pats.map(p => `<option value="${p.n}"${p.n === M.patTop ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>` : ''}</div>
        <div class="ex">🧊 얼음 · 🔥 불 · ⚡ 번개 · 징은 판마다 다른 사람에게 붙음 → 여기서는 한 판 예시</div></div></div>
      <div class="pbar"><button type="button" class="pp" data-pp aria-label="재생">▶</button><button type="button" class="spd" data-spd>1×</button><div class="trk">${(C.chapters || []).map(c => `<i style="left:${((c[1] - C.win[0]) / (C.win[1] - C.win[0]) * 100).toFixed(2)}%;width:${((c[2] - c[1]) / (C.win[1] - C.win[0]) * 100).toFixed(2)}%;--c:${c[3]}"></i>`).join('')}${SS.map(s => `<em class="${s.hot ? 'hot' : ''}" style="left:${((s.t - C.win[0]) / (C.win[1] - C.win[0]) * 100).toFixed(2)}%" title="${esc(sec(s.t))} ${esc(s.w)}"></em>`).join('')}<input type="range" min="${C.win[0]}" max="${C.win[1]}" step="0.1" value="${C.win[0]}" aria-label="시각"></div><span class="tm"></span></div>` });
    // 우리 실제 vs 이상 (실수 종류마다 최근 판 하나)
    M.picks.forEach(pk => { const X = C.cmp[pk.k], sn = pk.sn, bad = sn.pl.filter(q => q[7]);
      const lab = k => (SLOTS(C).find(s => s[0] === k) || [0, k])[1];
      const why = bad.map(q => { if (pk.k === 'ice') { const f = sn.z[0]; const d = f ? Math.hypot(q[2] - f.x, q[3] - f.y) : null; return `<li><b>🧊 ${esc(lab(q[0]))}</b> — 화염구에서 ${d != null ? Math.round(d) + 'm' : '멀리'} (원 반지름 4m)</li>`; } return `<li><b>💀 ${esc(lab(q[0]))}</b> — 여기서 쓰러짐</li>`; }).join('');
      L.push({ cmp: pk, h: `<div class="kk">우리 판 ${pk.n}개에서 나온 장면 · ${esc(pk.t.day || '')} ${pk.t.no || ''}트 · ${esc(sec(sn.rt))}</div><h2>${esc(X.h)}</h2><div class="sub2">${esc(X.why)}</div>
        <div class="cmp"><div class="pn bad"><div class="lb">😵 우리 실제</div><div class="v3" data-v="act"></div><ul>${why || '<li>이 순간 자리</li>'}</ul></div>
        <div class="pn good"><div class="lb">✅ 이상적인 움직임 <small>${esc(sec(X.win ? X.win[0] : Math.max(C.win[0], sn.rt - 4)))} → ${esc(sec(X.win ? X.win[1] : sn.rt))} 반복</small></div><div class="v3" data-v="ide"></div><ul>${X.good.map(g => `<li>${esc(g)}</li>`).join('')}</ul></div></div>` }); });
    if (!M.picks.length) L.push({ h: `<div class="kk">우리 실제 vs 이상</div><h2>${st0(M)}</h2>` });
    if (M.causes.length) { const mx = M.causes[0].L.length;
      L.push({ h: `<div class="kk">우리 기록 ${M.R.length}판</div><h2>벽에서 무엇에 쓰러졌나</h2><div class="bars">${M.causes.slice(0, 7).map((g, i) => { const ts = g.L.map(d => d.rt).sort((a, b) => a - b); return `<div><span>${esc(g.k)}</span><i style="width:${(g.L.length / mx * 100).toFixed(1)}%;animation-delay:${i * 90}ms"></i><small>${g.L.length}명 · +${Math.round(ts[0])}~${Math.round(ts[ts.length - 1])}초</small></div>`; }).join('')}</div>` }); }
    (C.pats || []).forEach(p => L.push({ h: `<div class="kk">인두질 · 우리 판 ${M.pat[p.n] || 0}번</div><h2>${esc(p.name)} — 용 ${p.dr.map(h => h % 1 ? Math.floor(h) + '시 반' : (h || 12) + '시').join(' · ')}</h2><div class="pg2">${arena(C, p, 1)}<dl><dt>먼저 두 마리</dt><dd>${p.first.map(h => h % 1 ? Math.floor(h) + '시 반' : (h || 12) + '시').join(' · ')} → 초록1</dd><dt>초록1</dt><dd>${esc(p.g1t)}</dd><dt>초록2</dt><dd>${esc(p.g2t)}</dd><dt>무리</dt><dd>${esc(p.grpt)}</dd><dt>보라 4명</dt><dd>${esc(p.purt)}</dd></dl></div>` }));
    L.push({ h: `<div class="kk">다음 트라이 전에</div><h2>공대장 브리핑</h2><ol class="bl">${C.brief.map(b => `<li>${esc(b)}</li>`).join('')}</ol>` });
    return L;
  }
  const st0 = M => M.R.length ? '기록에 장면이 아직 없어 (다음 트라이부터 자동으로 채워짐)' : '벽 구간까지 간 판이 아직 없어';
  function ppt(S, api) {
    addCss();
    const st = load(S, api), M = model(S, st), C = M.C, L = slides(S, M), SS = steps(C);
    const host = (S.el && S.el.closest('dialog')) || document.body;
    const ov = document.createElement('div'); ov.className = 'jdpp'; ov.tabIndex = -1;
    ov.innerHTML = `<div class="stage">${L.map(o => `<div class="sl">${o.h}</div>`).join('')}</div><div class="bar"><button type="button" class="x" aria-label="닫기" title="닫기 (Esc)">✕</button><div class="dots">${L.map((_, k) => `<i data-k="${k}"></i>`).join('')}</div><button type="button" class="fs" title="전체 화면 (F)">⛶ 전체 화면</button><span class="pg"></span></div>`;
    host.appendChild(ov); requestAnimationFrame(() => ov.classList.add('on')); ov.focus();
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
    const player = (el, v, run) => {
      let TR = track(C, (C.pats || []).find(q => q.n === M.patTop) || (C.pats || [])[0] || {}), t = C.win[0], on = 0, sp = 1, last = performance.now(), fo = '';
      const rg = el.querySelector('input[type=range]'), tm = el.querySelector('.tm'), pp = el.querySelector('[data-pp]'), spd = el.querySelector('[data-spd]');
      const W = el.querySelector('.nowc .w'), A = el.querySelector('.nowc .a'), Tn = el.querySelector('.nowc .t'), NX = el.querySelector('.nextc'), RLs = el.querySelector('.rl');
      let lastI = -1;
      const side = () => { const i = SS.reduce((a, s, k) => s.t <= t + .05 ? k : a, 0), s = SS[i]; Tn.textContent = (t < 0 ? '−' : '+') + Math.abs(t).toFixed(1); if (i === lastI) return; lastI = i;
        W.textContent = s.w; A.textContent = s.all || ''; const n = SS[i + 1]; NX.innerHTML = n ? `<span>다음</span> ${esc(sec(n.t))} ${esc(n.w)}` : '';
        RLs.innerHTML = C.roles.map((r, k) => (s.do || [])[k] ? `<div><b style="--rc:${ROLEP[r[0]] || '#888'}">${esc(r[0])}</b>${esc(s.do[k])}</div>` : '').join(''); };
      run(() => { const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now; if (on) { t += dt * sp; if (t >= C.win[1]) { t = C.win[1]; on = 0; pp.textContent = '▶'; } rg.value = t; }
        rg.parentNode.style.setProperty('--p', ((t - C.win[0]) / (C.win[1] - C.win[0]) * 100).toFixed(2) + '%');
        tm.textContent = `${sec(Math.round(t * 10) / 10)} / ${C.win[1]}초`; side(); return idealScene(C, TR, t, fo); }, 1);
      const tog = () => { if (t >= C.win[1]) t = C.win[0]; on = !on; pp.textContent = on ? '❚❚' : '▶'; pp.setAttribute('aria-label', on ? '멈춤' : '재생'); };
      pp.addEventListener('click', e => { e.stopPropagation(); tog(); }); el._tog = tog;
      spd.addEventListener('click', e => { e.stopPropagation(); sp = sp === 1 ? 2 : sp === 2 ? .5 : 1; spd.textContent = sp + '×'; });
      rg.addEventListener('input', e => { e.stopPropagation(); t = +rg.value; lastI = -1; }); rg.addEventListener('click', e => e.stopPropagation());
      const fs = el.querySelector('[data-fo]'), ps = el.querySelector('[data-pt]');
      [fs, ps].forEach(x => x && x.addEventListener('click', e => e.stopPropagation()));
      if (fs) fs.addEventListener('change', () => { fo = fs.value; });
      if (ps) ps.addEventListener('change', () => { TR = track(C, C.pats.find(q => q.n === +ps.value)); });
      live.push(() => { on = 0; }); };
    const go = i => { const n = Math.max(0, Math.min(N - 1, i)); if (n === cur) return; kill(); cur = n; sl.forEach((s, k) => { s.classList.toggle('cur', k === cur); s.classList.toggle('past', k < cur); }); ov.querySelectorAll('.dots i').forEach((d, k) => d.classList.toggle('on', k === cur)); ov.querySelector('.pg').textContent = `${cur + 1} / ${N}`; mountAll(cur); };
    const close = () => { kill(); document.removeEventListener('keydown', key, true); if (document.fullscreenElement === ov) document.exitFullscreen().catch(() => {}); ov.classList.remove('on'); setTimeout(() => ov.remove(), 320); };
    const fs = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (ov.requestFullscreen) ov.requestFullscreen().catch(() => {}); };
    const key = e => { if (!ov.isConnected) return; const k = e.key, tg = e.target;
      if (tg && /^(SELECT|INPUT)$/.test(tg.tagName) && k !== 'Escape') return;
      if (k === 'Escape') { if (document.fullscreenElement) return; e.preventDefault(); e.stopPropagation(); close(); }
      else if (k === ' ' && L[cur].play && sl[cur]._tog) { e.preventDefault(); e.stopPropagation(); sl[cur]._tog(); }
      else if (k === 'ArrowRight' || k === 'PageDown' || k === ' ' || k === 'Enter') { e.preventDefault(); e.stopPropagation(); go(cur + 1); }
      else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace') { e.preventDefault(); e.stopPropagation(); go(cur - 1); }
      else if (k === 'Home') { e.preventDefault(); go(0); } else if (k === 'End') { e.preventDefault(); go(N - 1); }
      else if (k === 'f' || k === 'F') { e.preventDefault(); fs(); } };
    document.addEventListener('keydown', key, true);
    if (host.tagName === 'DIALOG') host.addEventListener('cancel', e => { if (ov.isConnected) e.preventDefault(); }, { once: true });
    ov.querySelector('.x').addEventListener('click', close); ov.querySelector('.fs').addEventListener('click', fs);
    ov.querySelectorAll('.dots i').forEach(d => d.addEventListener('click', ev => { ev.stopPropagation(); go(+d.dataset.k); }));
    ov.querySelector('.stage').addEventListener('click', e => { if (e.target.closest('.v3,.pbar,.opt,.cmp')) return; const r = e.currentTarget.getBoundingClientRect(); go(e.clientX < r.left + r.width / 3 ? cur - 1 : cur + 1); });
    go(0);
  }
  function bind(S) {
    S.el.querySelectorAll('.jdp [data-dpp]').forEach(b => b.addEventListener('click', () => ppt(S, S._api)));
    try { board(S); } catch (e) { console.warn('[deep board]', e); }
  }
  window.JamDeep = { has: z => !!cfgOf(z), view, bind, ppt, _one: one, _scene: idealScene, _track: track };
})();
