/* 기믹별 실수 판정 규칙
 * 「혼자·둘이만 맞았다 = 실수」라는 기본 기준이 틀리는 기믹을 여기 모아 둠.
 *  k: 'carry' = 징 대상이 들고 가서 놓는 동안 맞는 게 정상인 기믹 → 쓰러졌거나 HP를 크게(hp % 이상) 잃었을 때만 실수
 *  z: 던전 이름(정규식) · n: 기술 이름(정규식) · why: 화면에 보일 설명
 */
(function () {
  if (window.JAM_MECH) return;
  const R = [
    { z: /침공편\s*\(4\)|침공편 4|second coil.*turn 4/i, n: /^운석 낙하$|^meteor$/i, k: 'carry', hp: 65, why: '징 대상이 외곽에 떨구고 오면서 맞는 건 정상 — 쓰러졌거나 HP를 크게 잃었을 때만 실수' }
  ];
  const rule = (zone, n) => R.find(r => r.z.test(String(zone || '')) && r.n.test(String(n || '').trim())) || null;
  // ctx: { died: 맞고 4초 안에 쓰러짐, amt: 맞은 피해, maxHp, drop: 맞기 전후 HP % 차이 }
  // 반환: true = 실수로 셈 · false = 정상(실수 아님) · null = 규칙 없음(기본 기준대로)
  function judge(zone, n, ctx) {
    const r = rule(zone, n); if (!r) return null; ctx = ctx || {};
    if (r.k === 'carry') {
      if (ctx.died) return true;
      const pct = ctx.amt && ctx.maxHp ? ctx.amt / ctx.maxHp * 100 : ctx.drop;
      return pct != null && pct >= r.hp;
    }
    return null;
  }
  // 전투 요약(sum)에서 판정 재료 모으기: 그 사람이 t에 맞은 피해 · 최대 HP · 4초 안에 쓰러졌는지
  function ctxOf(sum, id, t) {
    id = String(id); const p = ((sum && sum.players) || []).find(q => String(q.id) === id) || {};
    let amt = 0; (p.th || []).forEach(h => { if (Math.abs(h[0] - t) <= 400) amt = Math.max(amt, h[1] || 0); });
    const died = ((sum && sum.deaths) || []).some(d => String(d.id) === id && d.t >= t - 300 && d.t - t <= 4000);
    return { died, amt: amt || null, maxHp: p.maxHp || null };
  }
  // 정상으로 판정되면 true (= 실수 목록에서 뺌)
  const okHit = (sum, n, id, t) => judge(sum && sum.zone && sum.zone.name, n, ctxOf(sum, id, t)) === false;
  window.JAM_MECH = { R, rule, judge, ctxOf, okHit };
})();
