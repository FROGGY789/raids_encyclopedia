/* job-rules.js — 직업별 딜사이클 검사 (xivanalysis 처럼 직업마다 따로)
 *
 * review-fight.js 의 analyze() 가 window.JamJobRules.run(ctx) 를 부름. FFLogs·ACT 기록 둘 다 같은 ctx 로 들어옴.
 * ctx = { job(FFLogs 영문 직업명), acts:[{t, g, gcd}], nm(g)→이름, gcd(초당 ms), dur, effDur, down:[{s,e}],
 *         buffs: Map(상태 ID → [{s,e}] 켜져 있던 구간) | null (가벼운 분석이면 없음) }
 * 결과 = { ck:[체크리스트 항목], sugg:[제안], v: 0~1 (딜사이클 점수용) } 또는 null
 *
 * 레벨 제한 콘텐츠(절·옛 극)를 고려해서, 그 전투에서 한 번이라도 쓴 기술·한 번이라도 걸린 버프만 검사함.
 * 기술 ID·상태 ID 는 한섭 게임 데이터(Action.csv·Status.csv) 기준.
 */
(function () {
  'use strict';
  const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const pct = v => (v * 100).toFixed(1) + '%';
  const lvl = (v, g, w) => v >= g ? 'ok' : v >= w ? 'warn' : 'bad';
  const inBands = (b, t) => (b || []).some(x => t >= x.s - 300 && t <= x.e + 300);
  const upOf = (b, ctx) => { const tot = (b || []).reduce((a, x) => a + Math.max(0, Math.min(ctx.dur, x.e) - Math.max(0, x.s)), 0); return Math.min(1, tot / Math.max(1, ctx.effDur)); };

  /* ---------- 공통 규칙 ---------- */
  // 콤보: 게임 데이터의 「콤보 앞 단계」가 바로 앞에 없으면 콤보 효과(추가 위력·효과)를 못 받음
  // bypass: 콤보 무시 상태 ID들 · free: [기술 ID, GCD 몇 번] 그 기술 뒤 몇 번은 콤보 없이도 정상(버프 기록이 없는 옛 기록용, 전투 전 사용 포함)
  function combo(ctx, bypass, free) {
    const C = window.JAM_COMBO; if (!C) return null;
    const fam = new Set(Object.keys(C).map(Number).concat(Object.values(C)));
    const used = ctx.acts.filter(a => a.gcd && fam.has(a.g)); if (used.length < 5) return null;
    let prev = null, prevT = -1e9; const bad = [];
    let n = 0, freeN = 0;
    const freeId = free && free[0], freeK = free ? free[1] : 0;
    // 전투 전에 썼을 수도 있음: 첫 콤보 기술들이 앞 단계 없이 시작하면 그만큼 면제
    if (free && !ctx.buffs && !ctx.acts.some(a => a.g === freeId && a.t < 3000)) { const first = used.slice(0, freeK); if (first.length && C[first[0].g] && first.every(a => C[a.g])) freeN = freeK; }
    const gcds = used; // 명경지수·진각 효과는 콤보 계열 무기 기술에만 쓰임
    used.forEach(a => {
      const need = C[a.g];
      if (need) {
        n++;
        let ok = (prev === need && a.t - prevT < 30000) || (bypass || []).some(id => ctx.buffs && inBands(ctx.buffs.get(id), a.t));
        if (!ok && freeN > 0) { ok = true; freeN--; }
        if (!ok && freeId) { const m = ctx.acts.filter(x => x.g === freeId && x.t <= a.t && a.t - x.t < 20000).pop(); if (m && gcds.filter(x => x.t > m.t && x.t <= a.t).length <= freeK) ok = true; }
        if (!ok) bad.push(a);
      }
      prev = a.g; prevT = a.t;
    });
    if (!n) return null;
    const v = 1 - bad.length / n;
    return { ck: { k: 'combo', title: '콤보 끊지 않기', v, cls: lvl(v, 0.98, 0.9), desc: '콤보 2·3단계 기술은 앞 단계를 바로 앞에 써야 추가 위력·효과가 붙음. 중간에 다른 무기 기술을 끼우거나 30초가 지나면 끊김.',
      items: bad.length ? [`콤보 없이 쓴 기술 ${bad.length}번 / 콤보 기술 ${n}번`, ...bad.slice(0, 6).map(a => `${mmss(a.t)} ${ctx.nm(a.g)} — 앞 단계 「${ctx.nm(C[a.g])}」 없이 사용`)] : [`콤보 기술 ${n}번 모두 정상`] },
      sugg: bad.length ? [{ sev: bad.length >= 3 ? 3 : 2, text: `콤보를 끊지 않기 — 「${ctx.nm(bad[0].g)}」 등 ${bad.length}번을 앞 단계 없이 씀.`, why: bad.slice(0, 4).map(a => mmss(a.t) + ' ' + ctx.nm(a.g)).join(', ') + ' · 이동·기믹 때 콤보 중간에 원거리 기술을 쓰면 끊김', g: bad[0].g }] : [] };
  }
  // 버프 유지율 (내가 나한테 거는 딜 버프)
  function keep(ctx, id, name, good, why) {
    const b = ctx.buffs && ctx.buffs.get(id); if (!b || !b.length) return null;
    const v = upOf(b, ctx);
    const gaps = []; for (let i = 1; i < b.length; i++) if (b[i].s - b[i - 1].e > 2000) gaps.push([b[i - 1].e, b[i].s]);
    return { ck: { k: 'keep' + id, title: `「${name}」 유지하기`, v, cls: lvl(v, good, good - 0.08), desc: why, items: [`유지율 ${pct(v)}`, ...gaps.slice(0, 5).map(([a, c]) => `${mmss(a)} ~ ${mmss(c)} 꺼져 있음 (${((c - a) / 1000).toFixed(0)}초)`)] },
      sugg: v < good ? [{ sev: v < good - 0.08 ? 3 : 2, text: `「${name}」 유지율 ${pct(v)} → ${pct(good)} 이상으로.`, why: gaps.length ? '꺼진 구간: ' + gaps.slice(0, 3).map(([a, c]) => `${mmss(a)}~${mmss(c)}`).join(', ') : why }] : [] };
  }
  // A 를 쓰면 정해진 시간 안에 B 중 하나를 써야 함 (예: 난설월화 → 반전 설월화)
  function follow(ctx, from, to, ms, title, why) {
    const A = ctx.acts.filter(a => from.includes(a.g)); if (!A.length || !ctx.acts.some(a => to.includes(a.g))) return null;
    const miss = A.filter(a => !ctx.acts.some(b => to.includes(b.g) && b.t > a.t && b.t - a.t <= ms) && ctx.dur - a.t > ms);
    const n = A.filter(a => ctx.dur - a.t > ms).length; if (!n) return null;
    const v = 1 - miss.length / n;
    return { ck: { k: 'fl' + from[0], title, v, cls: lvl(v, 0.99, 0.8), desc: why, items: miss.length ? miss.slice(0, 6).map(a => `${mmss(a.t)} ${ctx.nm(a.g)} 뒤에 「${ctx.nm(to[0])}」 안 씀`) : [`${n}번 모두 이어서 씀`] },
      sugg: miss.length ? [{ sev: 2, text: `「${ctx.nm(from[0])}」 뒤에 「${ctx.nm(to[0])}」 이어 쓰기 (${miss.length}번 놓침).`, why: miss.slice(0, 4).map(a => mmss(a.t)).join(', '), g: to[0] }] : [] };
  }
  // 버스트 버프가 켜진 동안 GCD 를 몇 번 넣었나 (구간마다)
  function window_(ctx, id, name, sec, minus, why) {
    const b = ctx.buffs && ctx.buffs.get(id); if (!b || !b.length) return null;
    const want = Math.max(1, Math.floor(sec * 1000 / ctx.gcd) - (minus || 0));
    const rows = b.filter(x => x.e - x.s >= sec * 1000 * 0.6 && x.e < ctx.dur - 1000).map(x => ({ s: x.s, n: ctx.acts.filter(a => a.gcd && a.t >= x.s - 200 && a.t <= x.e).length }));
    if (!rows.length) return null;
    const bad = rows.filter(r => r.n < want);
    const v = rows.reduce((a, r) => a + Math.min(1, r.n / want), 0) / rows.length;
    return { ck: { k: 'win' + id, title: `「${name}」 동안 GCD 꽉 채우기`, v, cls: lvl(v, 0.98, 0.9), desc: why + ` 이번 전투 GCD(${(ctx.gcd / 1000).toFixed(2)}초) 기준 ${sec}초 동안 ${want}번이 목표.`,
      items: rows.map(r => `${mmss(r.s)} 구간: GCD ${r.n} / ${want}번${r.n < want ? ' ✕' : ''}`) },
      sugg: bad.length ? [{ sev: 2, text: `「${name}」 구간에 GCD를 ${want}번 넣기 (${bad.length}번 모자람).`, why: bad.slice(0, 4).map(r => `${mmss(r.s)} ${r.n}번`).join(', ') + ' · 버프 켜기 직전에 이동·시전 기술이 걸리지 않게' }] : [] };
  }
  // 두 버프·기술을 같이 쓰기 (예: 홍련의 극의 + 도원결의)
  function together(ctx, a, b, ms, title, why) {
    const A = ctx.acts.filter(x => x.g === a), B = ctx.acts.filter(x => x.g === b); if (!A.length || !B.length) return null;
    const bad = B.filter(x => !A.some(y => Math.abs(y.t - x.t) <= ms));
    const v = 1 - bad.length / B.length;
    return { ck: { k: 'tg' + a, title, v, cls: lvl(v, 0.99, 0.75), desc: why, items: B.map(x => `${mmss(x.t)} ${ctx.nm(b)} ${bad.includes(x) ? '— 「' + ctx.nm(a) + '」와 따로 씀 ✕' : '○'}`) },
      sugg: bad.length ? [{ sev: 2, text: `「${ctx.nm(b)}」를 「${ctx.nm(a)}」와 같이 쓰기.`, why: bad.slice(0, 4).map(x => mmss(x.t)).join(', '), g: b }] : [] };
  }

  /* ---------- 직업별 ---------- */
  const R = {
    // 사무라이: 풍월·풍화 유지, 피안화(도트는 공통에서), 난설월화 → 반전, 명경지수 동안 마무리 기술, 의기충천은 쿨 검사(공통)
    Samurai: ctx => [
      combo(ctx, [1233], [7499, 3]),
      keep(ctx, 1298, '풍월', 0.92, '풍월(월광·만월로 켬)은 주는 피해 증가. 꺼지면 모든 기술 피해가 줄어듦.'),
      keep(ctx, 1299, '풍화', 0.92, '풍화(화차·화광으로 켬)는 GCD·자동 공격 속도 증가. 꺼지면 GCD가 느려져 전체 딜이 줄어듦.'),
      follow(ctx, [7487], [16486, 16483], 30000, '난설월화 뒤 반전 설월화', '난설월화를 쓰면 30초 안에 「제비반전」으로 한 번 더 쓸 수 있음. 버스트마다 이어서 쓰기.'),
      follow(ctx, [36966], [36968, 36967], 30000, '천도설월화 뒤 천도반전설월화', '천도설월화 다음 반전도 버스트 안에 이어서.'),
      follow(ctx, [7499], [7480, 7481, 7482, 36963, 36964, 36965], 15000, '명경지수 동안 마무리 기술 쓰기', '명경지수 동안은 콤보 없이도 마무리 기술(설풍·월광·화차)이 콤보로 판정됨. 첫 단계 기술에 쓰면 낭비.')
    ],
    // 몽크: 공력(쌍장타) 유지, 홍련의 극의 구간 GCD, 진각 → 필살기, 도원결의와 홍련 같이
    Monk: ctx => [
      combo(ctx, [110, 2513], [69, 3]),
      keep(ctx, 3001, '공력', 0.93, '공력(쌍장타로 켬)은 주는 피해 증가. 끊기면 모든 기술 피해가 줄어듦.'),
      keep(ctx, 101, '쌍장타', 0.93, '쌍장타 효과는 주는 피해 증가. 끊기지 않게 갱신.'),
      window_(ctx, 1181, '홍련의 극의', 20, 1, '홍련의 극의(20초) 동안 주는 피해가 크게 늘어서, 이 구간 GCD를 하나도 비우면 안 됨.'),
      follow(ctx, [69], [25764, 25765, 25767, 25768, 25769, 3545, 36948, 36949, 36950], 20000, '진각 뒤 필살기', '진각으로 품새 3개를 모으면 바로 필살기(창기포·봉황의 춤 등)를 써야 진각을 낭비하지 않음.'),
      together(ctx, 7395, 7396, 6000, '도원결의를 홍련의 극의와 같이', '도원결의(파티 시너지)와 홍련의 극의를 같이 켜야 2분 버스트가 겹침.')
    ]
  };

  function run(ctx) {
    const f = R[ctx.job]; if (!f) return null;
    const parts = f(ctx).filter(Boolean);
    if (!parts.length) return null;
    const ck = parts.map(p => p.ck), sugg = parts.flatMap(p => p.sugg || []);
    return { ck, sugg, v: ck.reduce((a, c) => a + Math.max(0, Math.min(1, c.v)), 0) / ck.length };
  }
  window.JamJobRules = { run, jobs: () => Object.keys(R) };
})();
