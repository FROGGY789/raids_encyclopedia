/* gath-log.js — 📖 채집 도우미 「도감」 탭의 광부 · 원예가 (게임 채집 수첩 전부)
 *
 * - data/gather/log.json(tools/gatherlog-build.js 가 만듦)을 도감 탭에서 광부 · 원예가를 처음 열 때 받음.
 * - 줄 id = 2000000 + 직업(0 광부 · 1 원예가) × 100000 + 품목 id  → gath.js 의 표 · 상세 창 · 여러 줄 고르기에 그대로 섞임.
 * - 시간제(미지 · 전설 · 환상) 품목은 nodes.json 의 같은 채집터(tn)를 찾아 시간(t · up)을 붙임 → 알람 · 즐겨찾기는 그 채집터로.
 * - 「채집함」 체크: localStorage 'jamkeon.gath.logdone' = { 줄 id: 체크한 시각(ms) } (물고기 잡음 표시와 따로)
 *   바뀌면 'jam:gath-logdone' 이벤트.
 */
(function () {
  'use strict';
  const LID = 2000000, DKEY = 'jamkeon.gath.logdone';
  const KN = { n: 'regular', h: 'hidden', u: 'unspoiled', e: 'ephemeral', l: 'legendary' };
  const TY = ['채광', '채석', '벌목', '수확'];
  let D = null, P = null, E = [], BY = new Map(), DN = null;

  function build(lookup) {
    E = []; BY.clear();
    for (const r of D.items) {
      const [j, iid, ko, ic, lv, st, k, exp, ty, ns, fl] = r;
      const id = LID + j * 100000 + iid, n0 = D.nodes[ns[0]], z = n0 ? D.zones[n0[0]] || {} : {};
      const e = {
        id, log: 1, job: j ? 'btn' : 'min', iid, lv, stars: st, kind: KN[k] || 'regular', exp, ty, tyKo: TY[ty] || '', nodes: ns,
        _m: [{ id: iid, ko: ko || '', icon: ic, collectable: fl & 1 ? 1 : 0 }],
        z: n0 ? n0[0] : null, x: n0 ? n0[1] : null, y: n0 ? n0[2] : null, nlv: n0 ? n0[3] : lv, name: { ko: n0 ? n0[6] : '' }, folk: n0 && n0[8] || null
      };
      if (k === 'u' || k === 'e' || k === 'l') { const t = lookup ? ns.map(lookup).find(Boolean) : null; if (t) { e.tn = t.id; e.t = t.t; e.up = t.up; } }
      e._s = [ko, z.ko, z.region && z.region.ko, e.name.ko, e.tyKo].filter(Boolean).join(' ').toLowerCase();
      E.push(e); BY.set(id, e);
    }
  }
  function load(ver, lookup) {
    return P || (P = fetch('./data/gather/log.json?v=' + ver).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => { D = j; build(lookup); return api; }).catch(e => { P = null; throw e; }));
  }
  function doneMap() { if (!DN) { try { const j = JSON.parse(localStorage.getItem(DKEY)); DN = j && typeof j === 'object' && !Array.isArray(j) ? j : {}; } catch (e) { DN = {}; } } return DN; }
  function setDone(ids, on) {
    const m = doneMap(); (Array.isArray(ids) ? ids : [ids]).forEach(id => { if (on) m[id] = m[id] || Date.now(); else delete m[id]; });
    try { localStorage.setItem(DKEY, JSON.stringify(m)); } catch (e) {}
    try { dispatchEvent(new CustomEvent('jam:gath-logdone')); } catch (e) {}
    try { if (window.JamGathAlarm && window.JamGathAlarm.syncTouched) window.JamGathAlarm.syncTouched(); } catch (e) {} // ☁️ 계정 저장
  }
  addEventListener('jam:gath-sync', () => { DN = null; try { dispatchEvent(new CustomEvent('jam:gath-logdone')); } catch (x) {} }); // 계정에서 받아옴
  addEventListener('storage', e => { if (e.key === DKEY) { DN = null; try { dispatchEvent(new CustomEvent('jam:gath-logdone')); } catch (x) {} } });
  // 다른 채집터 (상세 창) — [{id, z, x, y, lv, ty, kind, area}]
  const nodesOf = e => (e.nodes || []).map(id => { const n = D.nodes[id]; return n ? { id: +id, z: n[0], x: n[1], y: n[2], lv: n[3], ty: n[4], kind: KN[n[5]] || 'regular', area: n[6], stars: n[7] || 0 } : null; }).filter(Boolean);

  const api = {
    LID, load, ready: () => !!D, entries: job => job ? E.filter(e => e.job === job) : E, byId: id => BY.get(+id),
    zone: z => (D && D.zones[z]) || null, nodesOf, isDone: id => !!doneMap()[id], setDone, doneMap, TY
  };
  window.JamGathLog = api;
})();
