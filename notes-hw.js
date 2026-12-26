/* notes-hw.js — 창천 극 토벌전 공략 등록 틀
 *
 * window.JamHW.add(def) 로 공략 하나를 등록하면 신생 극(notes-ex.js)과 같은 구조로 붙음:
 *   카드(공략 순서·그림·3D 동선) · 역할별 할 일(RL) · 롤별 이유(RW) · 문장별 이유(SW) · 용어(GL) · KEY POINT
 *   버프·디버프(FX) · 외생기 공격 타이밍(EV) · 점검 기록(AUDIT) → notes-mit.js 가 합쳐서 씀
 *
 * def = { key, raid, en:[영문 소문자], names:[카드 이름], BC:{보스:색}, lv, ov:{title,text,flow},
 *         PH:[{ id, name, color, wake, cards:[card] }], GL:[[용어, 질문, 설명]], EV:[[페이즈, 초, 이름, 종류, 탱커, 카드번호, 3D단계]], audit }
 * card = { h, en, cast, d:[그림 항목], cap, steps:[...], tip, start, seq:[...], seqMap:[...],
 *          roles:[[할 일, 주의] × 8 (T1 T2 H1 H2 D1 D2 D3 D4)], why:{롤:이유}, fx:[[종류, 이름, 대상, 효과, 할 일]], kp:[핵심, 처리] }
 */
(function () {
  'use strict';
  const J = window.JamNotes; if (!J || !J.sets) return;
  const P = (a, d) => { const r = a * Math.PI / 180; return [+(Math.sin(r) * d).toFixed(1), +(-Math.cos(r) * d).toFixed(1)]; };
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'];
  const OFF = [[0, -7], [6, -3], [6, 4], [0, 8], [-6, 4], [-6, -3], [11, 1], [-11, 1]];
  const KP = {};
  // 넉백(kb)이 있는 카드의 끝 자리: arena3d.js 의 kb 와 같은 셈(시작점에서 바깥으로 d · 음수 = 끌어당김 · 가장자리에서 멈춤 · 배열이면 차례로)
  //   → 넉백으로 끝나는 카드 다음 카드(chain)도 밀려난 자리에서 시작. 걷기(mv)만 있는 카드는 예전 셈 그대로
  const kbEnd = c => {
    const pt = v => !v ? null : Array.isArray(v) ? (v.length && (Array.isArray(v[0]) || (v[0] && v[0].at)) ? pt(v[v.length - 1]) : v.pol ? P(v[0], v[1]) : v) : v.to !== undefined ? pt(v.to) : v.at ? P(v.at[0], v.at[1]) : v.xy || null;
    const items = c.d || [], AR0 = items.find(o => o && /^(rect|poly)$/.test(o.arena) && !(+o.sq > 0)) || (items.some(o => o && o.arena === 'none' && !(+o.sq > 0)) ? { w: 1e6, h: 1e6 } : null), LATER = items.filter(o => o && o.arena && +o.sq > 0).sort((a, b) => a.sq - b.sq), cur = {}, U = items.filter(o => o && (o.b || o.m)).map(o => ({ b: o.b, m: o.m, p: pt(o) }));
    const unit = key => { const ex = U.find(u => u.b === String(key)); if (ex) return ex; const m = String(key).match(/^(.*?)(?:#(\d+))?$/), n = +(m[2] || 1); return U.filter(u => u.b === m[1] || u.m === m[1])[n - 1]; };
    const boss = (items.find(o => o && o.b && (o.r || 11) >= 9) || {}).b || '';
    const shapeOf = a => !a ? null : a.arena === 'rect' && a.rot ? { pts: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const g = a.rot * Math.PI / 180, X = x * a.w, Y = y * a.h; return [X * Math.cos(g) - Y * Math.sin(g), X * Math.sin(g) + Y * Math.cos(g)]; }) } : a.arena === 'none' ? { w: 1e6, h: 1e6 } : a.arena === 'rect' || a.arena === 'poly' ? a : null; let AR = shapeOf(AR0) || AR0; // 전장이 장면 중간에 바뀌면(arena 항목의 sq) 그 장면의 모양
    const edgeRun = (s, ux, uy, lim) => {
      if (AR && AR.pts && lim == null) { let t = Infinity; AR.pts.forEach((a, i) => { const b = AR.pts[(i + 1) % AR.pts.length], ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez) || 1, sg = Math.sign(ex * -a[1] + ez * a[0]) || 1, nx = -ez / L * sg, nz = ex / L * sg, d = (s[0] - a[0]) * nx + (s[1] - a[1]) * nz - 5, v = ux * nx + uy * nz; if (v < -1e-6) t = Math.min(t, d / -v); }); return Math.max(0, t); } // 마름모 · 세모 전장
      if (AR && lim == null) { const Wd = (AR.w || 64) - 5, Hd = (AR.h || 96) - 5; let t = Infinity; if (Math.abs(ux) > 1e-6) t = Math.min(t, ((ux > 0 ? Wd : -Wd) - s[0]) / ux); if (Math.abs(uy) > 1e-6) t = Math.min(t, ((uy > 0 ? Hd : -Hd) - s[1]) / uy); return Math.max(0, t); }
      const R = lim != null ? lim : 95, b = s[0] * ux + s[1] * uy, cc = s[0] * s[0] + s[1] * s[1] - R * R, dd = b * b - cc; return dd < 0 ? 0 : Math.max(0, -b + Math.sqrt(dd)); };
    Object.entries(c.start || {}).forEach(([r, v]) => { cur[r] = pt(v); });
    c.seq.forEach((f, si) => { LATER.forEach(a => { if (+a.sq <= si + 1) AR = shapeOf(a); });
      Object.entries(f.mv || {}).forEach(([r, v]) => { if (v !== 'home') cur[r] = pt(v); });
      Object.entries(f.bm || {}).forEach(([k, v]) => { const u = k !== '*' && unit(k); if (u && v !== 'home') u.p = pt(v); });
      [].concat(f.kb || []).forEach(Kb => { if (!Kb || typeof Kb !== 'object') return;
        const fr = Kb.from !== undefined ? Kb.from : (f.by || boss); let src = null;
        if (typeof fr === 'string') { const u = !cur[fr] && unit(fr); src = cur[fr] || (u && u.p) || null; } else if (fr != null) src = pt(fr);
        if (!src && Kb.dir == null) src = [0, 0];
        const W0 = Kb.who && Kb.who !== '*' ? [].concat(Kb.who) : null; // who 에 '*' 가 있으면 사람 전원(유닛 이름은 사람 자리에 영향 없음)
        const d = Kb.d != null ? +Kb.d : 20, RS = [].concat(Kb.resist || []), who = (W0 && !W0.includes('*') ? W0 : R8).filter(r => r !== fr && !RS.includes(r)); // resist(넉백 방지)는 제자리
        const moved = {}; who.forEach(r => { const s0 = cur[r]; if (!s0) return; const L = src ? Math.hypot(s0[0] - src[0], s0[1] - src[1]) : 0; if (Kb.r != null && src && L > +Kb.r) return;
          let ux, uy; if (Kb.dir != null) { const a = +Kb.dir * Math.PI / 180; [ux, uy] = [Math.sin(a), -Math.cos(a)]; } else if (L > 0.5) { ux = (s0[0] - src[0]) / L; uy = (s0[1] - src[1]) / L; } else { const l0 = Math.hypot(s0[0], s0[1]); [ux, uy] = l0 > 0.5 ? [s0[0] / l0, s0[1] / l0] : [0, 1]; } // 방향(dir)은 P() 처럼 소수 한 자리로 반올림하지 않음(엔진과 같게)
          let dist = d < 0 && src && Kb.dir == null ? -Math.min(-d, Math.max(0, L - 4)) : d;
          if (dist > 0 && Kb.wall !== false) dist = Math.min(dist, edgeRun(s0, ux, uy, typeof Kb.wall === 'number' ? Kb.wall : null));
          moved[r] = [+(s0[0] + ux * dist).toFixed(1), +(s0[1] + uy * dist).toFixed(1)]; });
        Object.assign(cur, moved); }); });
    return cur; };
  const MIT = window.JAM_HW_MIT = window.JAM_HW_MIT || { FX: {}, EV: {}, AUDIT: {} };
  const kpOld = J.keyPoint;
  J.keyPoint = k => KP[k] || (kpOld ? kpOld.call(J, k) : null);

  window.JamHW = {
    // 그림·동선 도우미 (모든 좌표는 북 = 12시, 반지름 100 기준)
    P,
    pp: (r, a, d) => ({ p: r, at: [a, d] }),
    px: (r, x, y) => ({ p: r, xy: [x, y] }),
    pol: (a, d) => { const v = [a, d]; v.pol = 1; return v; },
    R8,
    // 8명을 한 점 주변에 모으기
    stack: (c, roles = R8, sp = 1) => Object.fromEntries(roles.map((r, i) => [r, [+(c[0] + OFF[i % 8][0] * sp).toFixed(1), +(c[1] + OFF[i % 8][1] * sp).toFixed(1)]])),
    // 시계 자리(12시부터 8방향)에 산개: order = 12시부터 시계 방향 롤 순서
    clock: (d = 70, order = ['T1', 'T2', 'H2', 'D2', 'D4', 'H1', 'D1', 'D3']) => Object.fromEntries(order.map((r, i) => [r, P(i * 45, d)])),
    // 카드 이어 붙이기: 다음 카드는 앞 카드가 끝난 자리에서 시작 · 첫 장면에서 제자리로 걸어감(뚝 끊김 방지)
    chain: PH => { const cs = PH.flatMap(ph => ph.cards).filter(c => c.start && c.seq && c.seq.length), K = v => JSON.stringify(v);
      const lay = (c, end) => { const L = (c.d || []).filter(o => o && o.arena), a = (end && L.filter(o => +o.sq > 0).sort((x, y) => y.sq - x.sq)[0]) || L.find(o => !(+o.sq > 0)); if (a && a.lay) return a.lay; if (a && a.pts) return 'poly:' + JSON.stringify(a.pts); return a ? a.arena + ':' + (a.w || '') + 'x' + (a.h || '') : 'round'; }; // 경기장 모양이 바뀌면(다른 방) 이어 붙이지 않음
      cs.forEach((c, i) => { if (!i) return; const pv = cs[i - 1]; // keep:1 = 이 카드 끝까지 남은 장판을 다음 카드 첫 장면부터 그대로 깔아 둠 · keep:{gq:2} = 다음 카드 2번째 장면에 걷힘 · keep:{n:2} = 다음 두 카드까지
        (pv.d || []).forEach(o => { if (!o || !o.z || !o.keep) return; const K0 = typeof o.keep === 'object' ? o.keep : {}, q = Object.assign({}, o, K0.set || {}); ['sq', 'gq', 'dl', 'til', 'keep', 'fall'].forEach(k => delete q[k]); if (K0.gq != null) q.gq = K0.gq; else if (K0.n > 1) q.keep = Object.assign({}, K0, { n: K0.n - 1 }); if (!c.d.some(x => x && x.z && x.kept === o.kept && JSON.stringify([x.z, x.xy, x.a, x.b, x.r]) === JSON.stringify([q.z, q.xy, q.a, q.b, q.r]) && !x.sq)) c.d.unshift(q); });
        if (lay(pv, 1) !== lay(c) || c.walkIn === false) return; const end = pv.seq.some(x => x.kb) ? kbEnd(pv) : Object.assign({}, pv.start, ...pv.seq.map(x => x.mv || {}));
        Object.keys(end).forEach(r => { let v = end[r]; while (v && !Array.isArray(v) && typeof v === 'object' && v.to !== undefined) v = v.to; if (Array.isArray(v) && Array.isArray(v[0])) v = v[v.length - 1]; end[r] = v; }); // mv:{to,…} 는 to · 여러 지점 경로면 마지막 지점
        if (!Object.keys(c.start).some(r => end[r] && K(end[r]) !== K(c.start[r]))) return;
        c.seq[0].mv = Object.assign({}, c.start, c.seq[0].mv || {}); c.start = Object.assign({}, c.start, end); });
      return PH; },
    add(def) {
      const set = { key: def.key, raid: def.raid, en: def.en, names: def.names, BC: def.BC || {}, ov: def.ov, PH: [], RL: {}, RW: {}, SW: {}, GL: def.GL || [], SRC: def.SRC || [], VID: def.VID || [], audit: def.audit || '', RN: def.RN ? def.RN.slice() : R8.slice(), RC: { T: '#2f6fe4', H: '#2e9e55', D: '#d24545' } };
      def.PH.forEach(ph => {
        const P2 = { id: ph.id, name: ph.name, color: ph.color, wake: ph.wake, cards: [], set: def.key, raid: def.raid };
        set.RL[ph.id] = [];
        ph.cards.forEach((c, ci) => {
          const key = ph.id + ':' + ci;
          const card = { h: c.h, en: c.en || '', cast: c.cast, d: (c.d || []).slice(), cap: c.cap || '', steps: c.steps, tip: c.tip };
          if (c.seq) { card.d.push(Object.assign({ seq: c.seq, start: c.start }, c.walkIn !== undefined ? { walkIn: c.walkIn } : {})); card.seqMap = c.seqMap || c.steps.map((_, i) => Math.min(c.seq.length, i + 1)); }
          // 말(파티원)을 그림에 안 깔고 시작 위치(start)·이동(mv)만 적은 카드 → 그 위치로 8명을 자동으로 깔아 줌
          if (c.seq && !card.d.some(o => o && o.p)) {
            const first = {}; (c.seq || []).forEach(f => Object.entries(f.mv || {}).forEach(([r, v]) => { if (!(r in first)) first[r] = v; }));
            R8.forEach(r => { const v = (c.start && c.start[r]) || first[r]; if (Array.isArray(v)) card.d.push({ p: r, xy: [v[0], v[1]] }); });
          }
          P2.cards.push(card);
          set.RL[ph.id][ci] = c.roles || null;
          if (c.why) { const w = {}; Object.entries(c.why).forEach(([k, v]) => k.split(',').forEach(r => { w[r.trim()] = v; })); set.RW[key] = w; }
          if (c.sw) set.SW[key] = Object.assign({}, c.sw);
          if (c.fx) MIT.FX[key] = c.fx;
          if (c.kp) KP[key] = c.kp;
        });
        set.PH.push(P2);
      });
      // 한 번 찍은 필드 마커(징)는 뒤 카드에도 계속 깔림. 카드에 같은 징이 있으면 그 자리로 옮김 · 「준비 …」 페이즈가 나오면 새로 찍는 것으로 보고 비움
      { let carry = {};
        set.PH.forEach(P2 => { if (/^준비/.test(P2.name || '')) carry = {};
          P2.cards.forEach(card => { const own = card.d.filter(o => o && o.m); own.forEach(o => { carry[o.m] = o; });
            const have = new Set(own.map(o => o.m)); Object.values(carry).forEach(o => { if (!have.has(o.m)) card.d.push(Object.assign({}, o)); }); }); }); }
      if (def.EV) MIT.EV[def.key] = { lv: def.lv || 60, ev: def.EV };
      if (def.audit) MIT.AUDIT[def.key] = def.audit;
      // 같은 열쇠가 이미 있으면 바꿔 끼움
      const i = J.sets.findIndex(s => s.key === def.key);
      if (i >= 0) J.sets.splice(i, 1, set); else J.sets.push(set);
      return set;
    },
    // 층별로 나눠 등록: 한 파일에 적은 여러 층을 층마다 따로 된 공략으로
    addFloors(def, floors) {
      floors.forEach(f => {
        const PH = def.PH.filter(p => f.ph.includes(p.id));
        const keep = f.gl ? (g => f.gl.includes(g[0])) : (() => true);
        this.add(Object.assign({}, def, {
          key: f.key, raid: f.name, en: [f.en.toLowerCase()], names: [f.name],
          ov: f.ov || { title: f.name, text: (PH[0] && PH[0].wake) || '', flow: [] },
          GL: (f.GL || []).concat((def.GL || []).filter(keep)),
          EV: (def.EV || []).filter(e => f.ph.includes(e[0])).concat(f.EV || []),
          SRC: f.SRC || [], VID: f.VID || [], audit: f.audit || '', PH
        }));
      });
    }
  };
})();
