/* 제작 순서 계산 (상태 「보통」 기준) — 화면을 멈추지 않게 따로 도는 일꾼(Web Worker)에서 돌림
 *   1) 표 하나를 먼저 만듦: 남은 힘(CP + 내구도를 CP 로 바꾼 값)과 걸린 효과마다 품질을 얼마나 더 올릴 수 있는지
 *   2) 한 수씩 앞으로 가며, 그 표로 가장 가망 있는 갈래만 남김 → 먼저 다 채운 것이 가장 짧은 차례
 *   화면: postMessage({ id, r: [작업량, 품질, 내구도, 작업 나눗수, 품질 나눗수, 작업 보정, 품질 보정, 레벨, 고난도], me: { cr, co, cp, lv } }) → { id, p: 0~1 } … { id, sq, s } */
const CRAFT = (() => {
  // [열쇠, CP, 내구도, 작업 효율, 품질 효율, 기다릴 초, 배우는 레벨]
  const L = [['mm', 6, 10, 300, 0, 3, 54], ['rf', 6, 10, 0, 300, 3, 69], ['te', 250, 0, 0, 0, 3, 80],
    ['bs', 0, 10, 120, 0, 3, 1], ['cs', 7, 10, 180, 0, 3, 62], ['gw', 18, 20, 360, 0, 3, 72], ['ps', 18, 5, 180, 0, 3, 88], ['ds', 32, 10, 150, 100, 3, 76],
    ['bt', 18, 10, 0, 100, 3, 5], ['st', 32, 10, 0, 125, 3, 18], ['at', 46, 10, 0, 150, 3, 68], ['pt', 25, 5, 0, 100, 3, 66], ['pp', 40, 20, 0, 200, 3, 71], ['rt', 24, 10, 0, 100, 3, 92], ['tf', 32, 0, 0, 100, 3, 90], ['by', 24, 10, 0, 100, 3, 50],
    ['ob', 7, 0, 0, 0, 3, 13], ['ve', 18, 0, 0, 0, 2, 15], ['inn', 18, 0, 0, 0, 2, 26], ['gs', 32, 0, 0, 0, 2, 21], ['wn', 56, 0, 0, 0, 2, 15], ['w2', 98, 0, 0, 0, 2, 47], ['ma', 96, 0, 0, 0, 2, 65], ['mend', 88, 0, 0, 0, 3, 7], ['im', 112, 0, 0, 0, 3, 98], ['tp', 0, 0, 0, 0, 3, 100]];
  const N = L.length, I = {}; L.forEach((a, i) => { I[a[0]] = i; });
  function setup(r, me) {
    const low = me.lv <= r[7], S = { P: r[0], Q: r[1], D: r[2], CP: me.cp, lv: me.lv, eye: me.lv >= r[7] + 10 && !r[8],
      bp: Math.floor((me.cr * 10 / r[3] + 2) * (low ? r[5] / 100 : 1)), bq: Math.floor((me.co * 10 / r[4] + 35) * (low ? r[6] / 100 : 1)) };
    S.ep = L.map(a => a[0] === 'bs' && me.lv < 31 ? 100 : a[0] === 'cs' && me.lv < 82 ? 150 : a[0] === 'gw' && me.lv < 94 ? 300 : a[3]); S.on = L.map(a => me.lv >= a[6]); return S;
  }
  // 상태 한 줄: 작업량 품질 내구도 CP | 안쪽 손길 확신 공경 혁신 장족 절약 손놀림 초절(쓰는 중) 초절(썼음) 이어 쓰기(0 없음 1 가공 2 중급 3 관찰 4 처음) 끝(1 완성 2 실패)
  const start = S => ({ p: 0, q: 0, d: S.D, cp: S.CP, iq: 0, mm: 0, ve: 0, inn: 0, gs: 0, wn: 0, ma: 0, tp: 0, tu: 0, c: 4, e: 0 });
  function use(S, s, i, t) {
    if (!S.on[i]) return null; const a = L[i], k = a[0]; let cp = a[1], du = a[2], ep = S.ep[i], eq = a[4];
    if (i < 3 && s.c !== 4) return null; if (k === 'te' && !S.eye) return null;
    if (k === 'st' && s.c === 1) cp = 18; else if (k === 'at' && (s.c === 2 || s.c === 3)) cp = 18;
    if (cp > s.cp) return null;
    if (s.wn && (k === 'pt' || k === 'ps')) return null; if (k === 'tf' && s.iq < 10) return null; if (k === 'by') { if (!s.iq) return null; eq = 100 + 20 * s.iq; } if (k === 'tp' && s.tu) return null;
    if (s.wn) du = du / 2; if (s.tp && du) du = 0; if (k === 'gw' && du > s.d) ep = ep / 2;
    t = t || {}; t.p = s.p; t.q = s.q; t.d = s.d; t.cp = s.cp - cp; t.iq = s.iq; t.mm = s.mm; t.ve = s.ve; t.inn = s.inn; t.gs = s.gs; t.wn = s.wn; t.ma = s.ma; t.tp = s.tp; t.tu = s.tu; t.e = 0; t.c = 0;
    if (ep) { t.p += Math.floor(S.bp * ep * (2 + (s.mm ? 2 : 0) + (s.ve ? 1 : 0)) / 200); t.mm = 0; }
    if (eq) { t.q += Math.floor(S.bq * eq * (10 + s.iq) * (2 + (s.gs ? 2 : 0) + (s.inn ? 1 : 0)) / 2000); t.gs = 0; t.iq = k === 'by' ? 0 : Math.min(10, s.iq + (k === 'pp' || k === 'rf' || (k === 'rt' && s.c === 1) ? 2 : 1)); if (S.lv < 11) t.iq = 0; }
    if (k === 'te') t.q = S.Q;
    if (a[2]) { t.d = s.d - du; t.tp = 0; }
    if (t.p >= S.P) { t.e = 1; return t; } if (t.d <= 0) { t.e = 2; return t; }
    if (k === 'mend') t.d = Math.min(S.D, t.d + 30); else if (k === 'im') t.d = S.D;
    if (s.ma && k !== 'ma') t.d = Math.min(S.D, t.d + 5);
    if (t.mm) t.mm--; if (t.ve) t.ve--; if (t.inn) t.inn--; if (t.gs) t.gs--; if (t.wn) t.wn--; if (t.ma) t.ma--;
    if (k === 'mm') t.mm = 5; else if (k === 've') t.ve = 4; else if (k === 'inn') t.inn = 4; else if (k === 'gs') t.gs = 3; else if (k === 'wn') t.wn = 4; else if (k === 'w2') t.wn = 8; else if (k === 'ma') t.ma = 8; else if (k === 'tp') { t.tp = 1; t.tu = 1; }
    t.c = k === 'bt' ? 1 : k === 'st' && s.c === 1 ? 2 : k === 'ob' ? 3 : 0; return t;
  }
  function run(S, sq) { let s = start(S); const log = []; for (const k of sq) { if (s.e) break; const t = use(S, s, I[k]); if (!t) { log.push(null); continue; } s = t; log.push(s); } return { s, log }; }

  /* ---- 표 ---- 힘 x → 앞으로 올릴 수 있는 품질(기본값 1 = 100%) · 내구도 5 = CP DP */
  const DP = 12, X = 1000, CO = 3, WN = 9, GS = 4, INN = 5, IQ = 11, ROW = CO * WN * GS * INN * IQ;
  let T = null, TK = '', G = null;
  const at = (c, wn, gs, inn, iq) => (((c * WN + wn) * GS + gs) * INN + inn) * IQ + iq;
  function table(S, max, on) {
    const key = S.on.join(''); if (T && TK === key && T.length >= (max + 1) * ROW) return; TK = key; T = new Float32Array((max + 1) * ROW);
    const A = []; // [CP, 내구도 5 단위, 효율, 안쪽 손길, 갈래]
    for (const k of ['bt', 'pt', 'pp', 'rt', 'tf']) if (S.on[I[k]]) A.push([k, L[I[k]][1], L[I[k]][2] / 5, L[I[k]][4] / 100]);
    const has = k => S.on[I[k]];
    for (let x = 0; x <= max; x++) { const b = x * ROW;
      for (let c = 0; c < CO; c++) for (let wn = 0; wn < WN; wn++) for (let gs = 0; gs < GS; gs++) for (let inn = 0; inn < INN; inn++) {
        const m = 1 + (gs ? 1 : 0) + (inn ? .5 : 0), i2 = inn ? inn - 1 : 0, g2 = gs ? gs - 1 : 0, w2 = wn ? wn - 1 : 0, half = wn ? .5 : 1, o = b + at(c, wn, gs, inn, 0);
        for (let iq = 0; iq < IQ; iq++) { let v = 0, y, z; const f = (1 + iq / 10) * m, up = iq < 10 ? iq + 1 : 10;
          for (let j = 0; j < A.length; j++) { const a = A[j], k = a[0]; if ((k === 'tf' && iq < 10) || (k === 'pt' && wn)) continue; y = x - a[1] - a[2] * half * DP; if (y < 0) continue; y |= 0;
            const n = k === 'pp' || (k === 'rt' && c === 1) ? Math.min(10, iq + 2) : up; z = f * a[3] + T[y * ROW + at(k === 'bt' ? 1 : 0, w2, 0, i2, n)]; if (z > v) v = z; }
          if (c === 1 && has('st') && (y = x - 18 - 2 * half * DP) >= 0) { z = f * 1.25 + T[(y | 0) * ROW + at(2, w2, 0, i2, up)]; if (z > v) v = z; }
          if (c === 2 && has('at') && (y = x - 18 - 2 * half * DP) >= 0) { z = f * 1.5 + T[(y | 0) * ROW + at(0, w2, 0, i2, up)]; if (z > v) v = z; }
          if (iq && has('by') && (y = x - 24 - 2 * half * DP) >= 0) { z = f * (1 + iq / 5) + T[(y | 0) * ROW + at(0, w2, 0, i2, 0)]; if (z > v) v = z; }
          if (x >= 7 && has('at') && c !== 2) { z = T[(x - 7) * ROW + at(2, w2, g2, i2, iq)]; if (z > v) v = z; }
          if (x >= 18 && inn < 2 && has('inn')) { z = T[(x - 18) * ROW + at(0, w2, g2, 4, iq)]; if (z > v) v = z; }
          if (x >= 32 && !gs && has('gs')) { z = T[(x - 32) * ROW + at(0, w2, 3, i2, iq)]; if (z > v) v = z; }
          if (!wn) { if (x >= 56 && has('wn')) { z = T[(x - 56) * ROW + at(0, 4, g2, i2, iq)]; if (z > v) v = z; } if (x >= 98 && has('w2')) { z = T[(x - 98) * ROW + at(0, 8, g2, i2, iq)]; if (z > v) v = z; } }
          T[o + iq] = v; }
      }
      if (on && !(x % 40)) on(x / max);
    }
  }
  // 남은 작업량을 채우는 데 드는 힘 (공경 · 확신 남은 수마다)
  function work(S) {
    const U = 64, R = Math.ceil(S.P / S.bp * U) + 1, g = new Float32Array(R * 5 * 6 * 9), at = (r, ve, mm, wn) => ((r * 5 + ve) * 6 + mm) * 9 + wn;
    const A = ['bs', 'cs', 'gw', 'ps'].filter(k => S.on[I[k]]).map(k => [k, L[I[k]][1], L[I[k]][2] / 5 * DP, S.ep[I[k]] / 100 * U]);
    for (let r = 1; r < R; r++) for (let ve = 0; ve < 5; ve++) for (let mm = 0; mm < 6; mm++) for (let wn = 0; wn < 9; wn++) { let v = 1e9;
      for (const a of A) { if (a[0] === 'ps' && wn) continue; const m = 1 + (mm ? 1 : 0) + (ve ? .5 : 0), n = Math.max(0, r - Math.floor(a[3] * m)), z = a[1] + a[2] * (wn ? .5 : 1) + g[at(n, ve ? ve - 1 : 0, 0, wn ? wn - 1 : 0)]; if (z < v) v = z; }
      if (S.on[I.ve]) for (let k = 4, q = r, c = 18, w = wn ? wn - 1 : 0; ve < 2 && k > 0 && q > 0; k--) { let b = 1e9, bn = 0; for (const a of A) { if (a[0] === 'ps' && w) continue; const n = Math.max(0, q - Math.floor(a[3] * (1.5 + (mm > 1 && k === 4 ? 1 : 0)))), z = a[1] + a[2] * (w ? .5 : 1), tot = c + z + g[at(n, 0, 0, w ? w - 1 : 0)]; if (tot < v) v = tot; const e = z / (q - n || 1); if (e < b) { b = e; bn = a; } }
        if (!bn) break; const n = Math.max(0, q - Math.floor(bn[3] * (1.5 + (mm > 1 && k === 4 ? 1 : 0)))); c += bn[1] + bn[2] * (w ? .5 : 1); q = n; if (w) w--; }
      g[at(r, ve, mm, wn)] = v; }
    return (p, ve, mm, wn) => { const r = Math.ceil((S.P - p) / S.bp * U); return r <= 0 ? 0 : g[at(Math.min(R - 1, r), ve, mm, wn)]; };
  }
  function solve(S, o, on) {
    const W = o.w || 4000, max = Math.min(X, S.CP + S.D / 5 * DP + 60), full = S.Q; table(S, max, p => on && on(p * .35)); G = work(S);
    const QB = full / S.bq; let best = null, cur = [Object.assign(start(S), { f: 0, up: null, a: -1 })]; const t0 = Date.now(); let ub = 0;
    for (let n = 0; n < 60 && cur.length; n++) {
      const m = new Map();
      for (const s of cur) for (let i = 0; i < N; i++) {
        const k = L[i][0]; if ((k === 've' && s.ve > 1) || (k === 'inn' && s.inn > 1) || (k === 'gs' && s.gs) || ((k === 'wn' || k === 'w2') && s.wn > 1) || (k === 'ma' && s.ma > 1) || (k === 'ob' && s.c === 3) || (k === 'mend' && s.d > S.D - 25) || (k === 'im' && s.d > S.D - 40)) continue;
        if (s.q >= full && L[i][4] && !L[i][3]) continue; if (s.q >= full && (k === 'inn' || k === 'gs')) continue;
        const t = use(S, s, i); if (!t || t.e === 2) continue; t.up = s; t.a = i; t.n = n + 1;
        if (t.e === 1) { const q = Math.min(t.q, full); if (!best || q > best.v) { best = { v: q, s: t }; } continue; }
        const w = G(t.p, t.ve, t.mm, t.wn), x = t.cp + (t.d - 5) / 5 * DP + t.ma * DP + (t.tu ? t.tp ? 4 * DP : 0 : S.on[I.tp] ? 4 * DP : 0) + DP - w; if (x < -30) continue;
        const h = x <= 0 ? 0 : T[Math.min(max, x | 0) * ROW + at(t.c > 2 ? 2 : t.c, t.wn, t.gs, t.inn, t.iq)], qb = t.q / S.bq; if (best && qb + h * 1.03 + .3 < best.v / S.bq) continue;
        t.f = qb + h >= QB * 1.02 ? QB * 1.02 + (qb + h - QB) * .02 : qb + h; if (x < 0) t.f += x * .1;
        const key = ((((((((((t.cp * 16 + t.d / 5) * 11 + t.iq) * 5 + t.ve) * 5 + t.inn) * 4 + t.gs) * 9 + t.wn) * 9 + t.ma) * 6 + t.mm) * 4 + t.tp * 2 + t.tu) * 4 + t.c) + ':' + Math.round((t.p / S.bp) * 5);
        const u = m.get(key); if (!u || u.f < t.f) m.set(key, t);
      }
      if (best && best.v >= full) break;
      let a = [...m.values()]; if (a.length > W) { a.sort((p, q) => q.f - p.f); a.length = W; } cur = a; if (n === 1) ub = Math.max(...a.map(s => s.f)) * S.bq;
      on && on(.35 + .55 * Math.min(1, (n + 1) / 30));
    }
    if (!best) return null; let sq = []; for (let s = best.s; s.up; s = s.up) sq.unshift(L[s.a][0]);
    sq = polish(S, sq, o.ms == null ? 1500 : o.ms, on); const z = run(S, sq).s; return { sq, q: Math.min(z.q, full), ms: Date.now() - t0 };
  }
  // 3) 찾은 차례를 조금씩 바꿔 보며 다듬음: 품질이 먼저, 같으면 짧은 것 (빼도 되는 수를 빼는 일도 여기서)
  function polish(S, from, ms, on) {
    const A = S.on.map((v, i) => v ? i : -1).filter(i => i >= 0), n = A.length, a = Object.assign({}, start(S)), b = Object.assign({}, a); let seed = 20270112; const R = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    const val = q => { let s = start(S), out = [], t = a, w = 0; for (let j = 0; j < q.length; j++) { const u = use(S, s, q[j], t === s ? b : t); if (!u) continue; out.push(q[j]); w += L[q[j]][5]; const o = s; s = u; t = o === a || o === b ? o : b; if (u.e) break; }
      return { v: s.e === 1 ? Math.min(s.q, S.Q) / S.bq + 60 - w * .02 : Math.min(1, s.p / S.P) * 30 + Math.min(s.q, S.Q) / S.bq * .3, sq: out, ok: s.e === 1 }; };
    let top = val(from.map(k => I[k])), t0 = Date.now();
    for (let r = 0; r < 3; r++) { let cur = top, i = 0, T = 1; const M = ms / 3, t1 = Date.now();
      while (true) { if (!(++i & 255)) { const e = (Date.now() - t1) / M; if (e >= 1) break; T = 1.1 * (1 - e) * (1 - e) + .004; }
        const q = cur.sq.slice(), c = 1 + (R() * 3 | 0);
        for (let j = 0; j < c; j++) { const x = R(), p = R() * (q.length + 1) | 0; if (x < .28) q.splice(p, 0, A[R() * n | 0]); else if (x < .5) q.splice(p, 1); else if (x < .75) q[Math.min(p, q.length - 1)] = A[R() * n | 0]; else { const y = R() * q.length | 0, m = q.splice(y, 1)[0]; q.splice(p, 0, m); } }
        if (q.length > 50) continue; const z = val(q); if (z.v >= cur.v || Math.exp((z.v - cur.v) / T) > R()) { cur = z; if (z.ok && z.v > top.v) top = z; } }
      on && on(.9 + .1 * (r + 1) / 3); }
    return top.sq.map(i => L[i][0]);
  }
  return { L, I, setup, start, use, run, solve };
})();
if (typeof module !== 'undefined') module.exports = CRAFT;
else if (typeof window !== 'undefined') window.JamMacroCraft = CRAFT; // 화면: 찾은 차례를 다시 돌려 보여 줄 때
else onmessage = e => { const { id, r, me } = e.data, S = CRAFT.setup(r, me); let l = 0; const o = CRAFT.solve(S, { w: e.data.w, ms: e.data.ms }, p => { const n = Date.now(); if (n - l > 120) { l = n; postMessage({ id, p }); } }); postMessage({ id, sq: o && o.sq, q: o && o.q }); };
