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
      cs.forEach((c, i) => { if (!i) return; const pv = cs[i - 1], end = Object.assign({}, pv.start, ...pv.seq.map(x => x.mv || {}));
        Object.keys(end).forEach(r => { const v = end[r]; if (Array.isArray(v) && Array.isArray(v[0])) end[r] = v[v.length - 1]; }); // 여러 지점 경로면 마지막 지점
        if (!Object.keys(c.start).some(r => end[r] && K(end[r]) !== K(c.start[r]))) return;
        c.seq[0].mv = Object.assign({}, c.start, c.seq[0].mv || {}); c.start = Object.assign({}, c.start, end); });
      return PH; },
    add(def) {
      const set = { key: def.key, raid: def.raid, en: def.en, names: def.names, BC: def.BC || {}, ov: def.ov, PH: [], RL: {}, RW: {}, SW: {}, GL: def.GL || [], SRC: def.SRC || [], VID: def.VID || [], audit: def.audit || '', RN: R8.slice(), RC: { T: '#2f6fe4', H: '#2e9e55', D: '#d24545' } };
      def.PH.forEach(ph => {
        const P2 = { id: ph.id, name: ph.name, color: ph.color, wake: ph.wake, cards: [], set: def.key, raid: def.raid };
        set.RL[ph.id] = [];
        ph.cards.forEach((c, ci) => {
          const key = ph.id + ':' + ci;
          const card = { h: c.h, en: c.en || '', cast: c.cast, d: (c.d || []).slice(), cap: c.cap || '', steps: c.steps, tip: c.tip };
          if (c.seq) { card.d.push({ seq: c.seq, start: c.start }); card.seqMap = c.seqMap || c.steps.map((_, i) => Math.min(c.seq.length, i + 1)); }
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
