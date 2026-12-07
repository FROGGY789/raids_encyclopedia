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
  // 조사: 앞 글자 받침에 맞춰 은/는 · 이/가 · 을/를 · 과/와
  const JO = (w, j) => { const P = { '은': ['은', '는'], '는': ['은', '는'], '이': ['이', '가'], '가': ['이', '가'], '을': ['을', '를'], '를': ['을', '를'], '과': ['과', '와'], '와': ['과', '와'], '이라고': ['이라고', '라고'], '라고': ['이라고', '라고'], '으로': ['으로', '로'], '로': ['으로', '로'], '이다': ['이다', '다'], '이야': ['이야', '야'], '이에요': ['이에요', '예요'], '예요': ['이에요', '예요'], '이랑': ['이랑', '랑'], '랑': ['이랑', '랑'], '이나': ['이나', '나'], '나': ['이나', '나'] }[j]; if (!P) return j; const s = String(w == null ? '' : w).replace(/[\s'"」』)\]]+$/, ''), c = s.charCodeAt(s.length - 1); let has, ri = false; if (c >= 0xAC00 && c <= 0xD7A3) { const jj = (c - 0xAC00) % 28; has = jj !== 0; ri = jj === 8; } else if (/[0-9]$/.test(s)) { has = /[0136789]$/.test(s); ri = /[178]$/.test(s); } else if (/[a-z]$/i.test(s)) { has = /[lmnr]$/i.test(s); ri = /l$/i.test(s); } else return j; if (P[0] === '으로') return has && !ri ? '으로' : '로'; return has ? P[0] : P[1]; }; // 한국어 조사: 받침 따라 은/는·이/가·을/를·과/와·이라고/라고·으로/로(ㄹ받침은 로)…
  if (!window.JamJosa) window.JamJosa = JO;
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
    return { ck: { k: 'combo', raw: bad, n, title: '콤보 끊지 않기', v, cls: lvl(v, 0.98, 0.9), desc: '콤보 2·3단계 기술은 앞 단계를 바로 앞에 써야 추가 위력·효과가 붙음. 중간에 다른 무기 기술을 끼우거나 30초가 지나면 끊김.',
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
    // 보스를 칠 수 없던 시간(사라짐·컷신)·전투 끝은 빼고, 그 구간에서 칠 수 있던 시간만큼만 목표로
    const dn = (s, e) => (ctx.down || []).reduce((a, d) => a + Math.max(0, Math.min(e, d.e) - Math.max(s, d.s)), 0);
    const rows = b.filter(x => x.e - x.s >= sec * 1000 * 0.6 && x.e < ctx.dur - 1000).map(x => { const e = Math.min(x.e, x.s + sec * 1000, ctx.dur), live = e - x.s - dn(x.s, e); return { s: x.s, n: ctx.acts.filter(a => a.gcd && a.t >= x.s - 200 && a.t <= x.e).length, w: Math.max(1, Math.min(want, Math.floor(live / ctx.gcd) - (minus || 0))), live }; }).filter(r => r.live >= sec * 1000 * 0.6);
    if (!rows.length) return null;
    const bad = rows.filter(r => r.n < r.w);
    const v = rows.reduce((a, r) => a + Math.min(1, r.n / r.w), 0) / rows.length;
    return { ck: { k: 'win' + id, title: `「${name}」 동안 GCD 꽉 채우기`, v, cls: lvl(v, 0.98, 0.9), desc: why + ` 이번 전투 GCD(${(ctx.gcd / 1000).toFixed(2)}초) 기준 ${sec}초 동안 ${want}번이 목표.`,
      items: rows.map(r => `${mmss(r.s)} 구간: GCD ${r.n} / ${r.w}번${r.n < r.w ? ' ✕' : ''}`) },
      sugg: bad.length ? [{ sev: 2, text: `「${name}」 구간에 GCD를 꽉 채우기 (${bad.length}번 모자람).`, why: bad.slice(0, 4).map(r => `${mmss(r.s)} ${r.n}/${r.w}번`).join(', ') + ' · 버프 켜기 직전에 이동·시전 기술이 걸리지 않게' }] : [] };
  }
  // 두 버프·기술을 같이 쓰기 (예: 홍련의 극의 + 도원결의)
  function together(ctx, a, b, ms, title, why) {
    const A = ctx.acts.filter(x => x.g === a), B = ctx.acts.filter(x => x.g === b); if (!A.length || !B.length) return null;
    const bad = B.filter(x => !A.some(y => Math.abs(y.t - x.t) <= ms));
    const v = 1 - bad.length / B.length;
    return { ck: { k: 'tg' + a, title, v, cls: lvl(v, 0.99, 0.75), desc: why, items: B.map(x => `${mmss(x.t)} ${ctx.nm(b)} ${bad.includes(x) ? '— 「' + ctx.nm(a) + '」와 따로 씀 ✕' : '○'}`) },
      sugg: bad.length ? [{ sev: 2, text: `「${ctx.nm(b)}」${JO(ctx.nm(b), '를')} 「${ctx.nm(a)}」${JO(ctx.nm(a), '와')} 같이 쓰기.`, why: bad.slice(0, 4).map(x => mmss(x.t)).join(', '), g: b }] : [] };
  }

  // 적에게 거는 디버프 유지율 (예: 리퍼 죽음 설계)
  function keepE(ctx, id, name, good, why) {
    const b = ctx.enemy && ctx.enemy.get(id); if (!b || !b.length) return null;
    const r = keep(Object.assign({}, ctx, { buffs: new Map([[id, b]]) }), id, name, good, why); if (r) r.ck.k = 'ke' + id; return r;
  }
  // 이 기술 다음 GCD 는 강한 기술이어야 함 (예: 생명력 쇄도·정비 → 큰 기술)
  function nextGcd(ctx, from, good, title, why) {
    const A = ctx.acts.filter(a => from.includes(a.g)); if (!A.length) return null;
    const bad = A.filter(a => { const n = ctx.acts.find(x => x.gcd && x.t > a.t - 100 && x !== a); return n && !good.includes(n.g); });
    const v = 1 - bad.length / A.length;
    return { ck: { k: 'ng' + from[0], title, v, cls: lvl(v, 0.99, 0.8), desc: why, items: bad.length ? bad.slice(0, 6).map(a => { const n = ctx.acts.find(x => x.gcd && x.t > a.t - 100 && x !== a); return `${mmss(a.t)} ${ctx.nm(a.g)} → ${n ? ctx.nm(n.g) : '-'}`; }) : [`${A.length}번 모두 맞게 씀`] },
      sugg: bad.length ? [{ sev: 2, text: `「${ctx.nm(from[0])}」${JO(ctx.nm(from[0]), '은')} 바로 다음 GCD 가 큰 기술일 때 쓰기 (${bad.length}번 낭비).`, why: bad.slice(0, 4).map(a => mmss(a.t)).join(', '), g: from[0] }] : [] };
  }
  // 노래(음유시인): 노래가 하나라도 켜져 있던 비율. 노래는 45초, 다음 노래를 부르면 끊김
  function songs(ctx) {
    const S = [3559, 114, 116, 36975, 36976, 36977]; const c = ctx.acts.filter(a => S.includes(a.g)); if (c.length < 2) return null;
    let cov = 0; c.forEach((a, i) => { const end = Math.min(a.t + 45000, i + 1 < c.length ? c[i + 1].t : ctx.dur, ctx.dur); cov += Math.max(0, end - a.t); });
    const v = Math.min(1, cov / ctx.effDur);
    const gaps = []; c.forEach((a, i) => { const end = a.t + 45000, nx = i + 1 < c.length ? c[i + 1].t : null; if (nx && nx - end > 3000) gaps.push([end, nx]); });
    return { ck: { k: 'song', title: '노래 끊기지 않게', v, cls: lvl(v, 0.95, 0.88), desc: '음유시인 노래(여행신의 무곡·현인의 담시곡·군신의 찬가)는 딜의 핵심. 하나가 끝나기 전에 다음 노래로 넘어가야 함.', items: [`노래 켜진 시간 ${pct(v)}`, ...gaps.slice(0, 5).map(([a, b]) => `${mmss(a)} ~ ${mmss(b)} 노래 없음`)] },
      sugg: v < 0.95 ? [{ sev: 2, text: `노래 공백 줄이기 (켜진 시간 ${pct(v)}).`, why: gaps.slice(0, 3).map(([a, b]) => `${mmss(a)}~${mmss(b)}`).join(', ') || '보스가 사라지는 구간 확인' }] : [] };
  }

  // 쿨마다 쓰기 (예: 철벽 방어·자각몽) — 한 번이라도 쓴 기술만
  function usage(ctx, id, cd, title, why, good) {
    const U = ctx.acts.filter(a => a.g === id); if (!U.length) return null;
    const max = Math.max(U.length, Math.floor(ctx.effDur / (cd * 1000)) + 1), v = U.length / max;
    return { ck: { k: 'us' + id, title, v, cls: lvl(v, good || 0.8, (good || 0.8) - 0.25), desc: why, items: [`${U.length} / ${max}번 (${U.map(a => mmss(a.t)).join(', ')})`] },
      sugg: v < (good || 0.8) ? [{ sev: 1, text: `「${ctx.nm(id)}」 더 자주 쓰기 (${U.length}/${max}번).`, why, g: id }] : [] };
  }
  // 힐러: 능력(무료) 힐 비중 — 치유량 중 능력 힐이 차지하는 비율
  function freeHeal(ctx) {
    // 레벨 싱크로 능력 힐이 거의 없는 직업은 안 봄 (백마도사: 60 전엔 쾌유뿐 — 은총·위안은 56·60)
    if (ctx.lv && /^(WHM|WhiteMage)$/.test(ctx.job) && ctx.lv < 60) return null;
    if (ctx.lv && /^(AST|Astrologian)$/.test(ctx.job) && ctx.lv < 60) return null; // 점성: 별의 극성·성천 개척 전엔 능력 힐이 거의 없음
    const H = ctx.heal; if (!H || !H.length) return null;
    const tot = H.reduce((a, x) => a + x.total, 0); if (!tot) return null;
    const g = H.filter(x => x.gcd), gt = g.reduce((a, x) => a + x.total, 0), v = 1 - gt / tot;
    return { ck: { k: 'free', title: '능력(무료) 힐 먼저 쓰기', v, cls: lvl(v, 0.55, 0.4), desc: 'GCD 힐 한 번 = 공격 마법 한 번을 버리는 것. 능력 힐·보호막·지속 회복을 먼저 쓰고, 모자랄 때만 GCD 힐.',
      items: [`능력 힐 비중 ${pct(v)} · GCD 힐 ${pct(1 - v)}`, ...g.sort((a, b) => b.total - a.total).slice(0, 5).map(x => `GCD 힐 「${x.name}」 ${Math.round(x.total).toLocaleString('ko-KR')} (오버힐 ${pct(x.over / Math.max(1, x.total + x.over))})`)] },
      sugg: v < 0.55 ? [{ sev: v < 0.4 ? 3 : 2, text: `GCD 힐 비중 줄이기 (지금 ${pct(1 - v)}).`, why: '능력 힐 쿨이 남아 있을 때 GCD 힐을 쓰면 딜도 줄고 오버힐도 늘어남' }] : [] };
  }
  const healerCommon = ctx => [freeHeal(ctx), usage(ctx, 7562, 60, '자각몽 쿨마다', 'MP 회복 능력. 쿨마다 써야 MP 가 모자라 공격 마법을 못 쓰는 일이 없음.', 0.7)];
  // 철벽 방어 같은 생존기는 쿨마다 돌리는 것보다 탱버·강한 평타 구간에 제때 쓰는 게 중요 → 「탱버에 생존기 켜고 받기」에서 봄
  const tankCommon = ctx => [combo(ctx, [])];  // 앙갚음은 쿨마다 굴리는 게 아니라 전체 공격·탱버 직전에 쓰는 것 → 「경감」 항목(전체 공격에 적 약화)에서 봄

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
    ],
    // 용기사: 용창(파워 서지) 유지, 꽃잎 폭풍/만발 도트, 돌격하는 창 구간 GCD, 생명력 쇄도는 큰 기술에, 전투 기도와 돌격하는 창 같이
    Dragoon: ctx => [
      combo(ctx, []),
      keep(ctx, 2720, '용창', 0.93, '용창(관통/소용돌이 찌르기로 켬)은 주는 피해 증가. 끊기지 않게 콤보 순서를 지키기.'),
      keepE(ctx, 2719, '꽃잎 만발', 0.9, '꽃잎 만발(도트)은 적에게 계속 걸려 있어야 함.'), keepE(ctx, 1312, '꽃잎 폭풍', 0.9, '꽃잎 폭풍(도트)은 적에게 계속 걸려 있어야 함.'), keepE(ctx, 118, '꽃잎 폭풍', 0.9, '꽃잎 폭풍(도트)은 적에게 계속 걸려 있어야 함.'),
      window_(ctx, 1864, '돌격하는 창', 20, 1, '돌격하는 창(20초) 동안 GCD 를 비우지 않기.'),
      nextGcd(ctx, [83], [84, 25771, 3554, 3556, 36952, 3555, 16477, 7399], '생명력 쇄도는 큰 기술 직전에', '생명력 쇄도는 다음 무기 기술을 무조건 극대로 만듦. 올려 찌르기·하늘 찌르기·용의 꼬리 같은 큰 기술 바로 앞에 써야 이득.'),
      together(ctx, 85, 3557, 8000, '전투 기도를 돌격하는 창과 같이', '전투 기도(파티 시너지)와 돌격하는 창을 같이 켜야 버스트가 겹침.')
    ],
    // 닌자: 풍둔(옛 레벨) 유지, 생사여탈 → 빙정난류/겁화멸각, 속임수 공격과 강탈 같이
    Ninja: ctx => [
      combo(ctx, []),
      keep(ctx, 500, '풍둔술', 0.95, '풍둔(옛 레벨)은 공격 속도 증가. 꺼지면 GCD 가 느려짐 — 쾌속의 술(아마테라스)·무리한 돌진으로 갱신.'),
      follow(ctx, [2264], [16492, 16491, 2267, 2268], 15000, '생사여탈 뒤 큰 인술', '생사여탈은 다음 인술 위력을 크게 올림. 15초 안에 빙정난류술·겁화멸각술(옛 레벨은 화둔·뇌둔)로.'),
      together(ctx, 2258, 2248, 8000, '강탈을 속임수 공격과 같이', '강탈(파티 시너지)과 속임수 공격을 같이 써야 2분 버스트가 겹침.'),
      together(ctx, 2258, 36957, 8000, '강탈(독수리)을 속임수 공격과 같이', '강탈과 속임수 공격(쿠나이)을 같이 써야 2분 버스트가 겹침.')
    ],
    // 리퍼: 죽음 설계 유지, 신비의 원 구간
    Reaper: ctx => [
      combo(ctx, []),
      keepE(ctx, 2586, '죽음 설계', 0.95, '죽음 설계(그림자 낫으로 적에게 검)는 내 피해 증가. 끊기면 모든 기술 피해가 줄어듦.'),
      window_(ctx, 2599, '신비의 원', 20, 1, '신비의 원(파티 시너지 20초) 동안 GCD 를 꽉 채우기.')
    ],
    // 바이퍼: 맹습·질주 유지
    Viper: ctx => [
      combo(ctx, []),
      keep(ctx, 3668, '맹습', 0.95, '맹습은 주는 피해 증가. 꺼지지 않게 콤보 갈래를 번갈아.'),
      keep(ctx, 3669, '질주', 0.95, '질주는 GCD 속도 증가. 꺼지면 GCD 가 느려짐.')
    ],
    // 음유시인: 노래 유지, 도트(공통), 용맹한 사격 구간, 전장의 노래와 같이
    Bard: ctx => [
      songs(ctx),
      window_(ctx, 125, '용맹한 사격', 20, 1, '용맹한 사격(20초) 동안 GCD 를 비우지 않기.'),
      together(ctx, 101, 118, 6000, '용맹한 사격과 전장의 노래 같이', '버스트 기술은 한 번에 겹쳐야 효과가 큼.')
    ],
    // 기공사: 과충전 → 열기 분사 5번, 정비는 큰 기술에, 소이탄 동안 무기 기술
    Machinist: ctx => {
      const out = [combo(ctx, [])];
      const H = ctx.acts.filter(a => a.g === 17209);
      if (H.length) {
        const heat = [7410, 36978, 16501, 36979];
        const rows = H.map(h => ({ t: h.t, n: ctx.acts.filter(x => heat.includes(x.g) && x.t > h.t && x.t <= h.t + 11000).length }));
        const bad = rows.filter(r => r.n < 5), v = rows.reduce((a, r) => a + Math.min(1, r.n / 5), 0) / rows.length;
        out.push({ ck: { k: 'hyper', title: '과충전 동안 열기 분사 5번', v, cls: lvl(v, 0.99, 0.9), desc: '과충전(10초) 동안 열기 분사(맹염탄)를 5번 넣어야 과충전이 낭비되지 않음.', items: rows.map(r => `${mmss(r.t)} ${r.n} / 5번${r.n < 5 ? ' ✕' : ''}`) },
          sugg: bad.length ? [{ sev: 2, text: `과충전 동안 열기 분사 5번 채우기 (${bad.length}번 모자람).`, why: bad.slice(0, 4).map(r => `${mmss(r.t)} ${r.n}번`).join(', ') }] : [] });
      }
      out.push(nextGcd(ctx, [2876], [16498, 16500, 25788, 36981, 2872, 7413, 7411, 2866, 2868, 2873], '정비는 큰 기술 직전에', '정비는 다음 무기 기술을 극대·직격으로 만듦. 드릴·사슬닻·회전톱 앞에.'));
      return out;
    },
    // 무도가: 정석 마무리 유지, 기교 무도 → 기교 마무리, 기교 마무리 구간
    Dancer: ctx => [
      combo(ctx, []),
      keep(ctx, 1821, '정석 마무리', 0.95, '정석 마무리 효과(나와 파트너 피해 증가)는 끊기지 않게 정석 무도를 쿨마다.'),
      follow(ctx, [15998], [16004, 16005, 16006, 16007], 20000, '기교 무도 뒤 기교 마무리', '기교 무도를 시작했으면 스텝 4개 뒤 기교 마무리까지.'),
      window_(ctx, 1822, '기교 마무리', 20, 1, '기교 마무리(파티 시너지 20초) 동안 GCD 를 꽉 채우기.')
    ],
    // 흑마도사: 흑마법 문양 구간 GCD, 선더 도트(공통)
    BlackMage: ctx => [
      window_(ctx, 737, '흑마법 문양', 30, 2, '흑마법 문양 위에서는 시전이 빨라짐. 문양을 깔고 그 안에서 벗어나지 않기.')
    ],
    // 소환사: 타오르는 빛 구간, 바하무트·피닉스 → 점화
    Summoner: ctx => [
      window_(ctx, 2703, '타오르는 빛', 20, 1, '타오르는 빛(파티 시너지 20초) 동안 GCD 를 비우지 않기.'),
      follow(ctx, [7427], [7429], 15000, '바하무트 소환 뒤 점화', '바하무트가 있는 15초 안에 바하무트 점화.'),
      follow(ctx, [25831], [16516], 15000, '피닉스 소환 뒤 점화', '피닉스가 있는 15초 안에 피닉스 점화.')
    ],
    // 적마도사: 마법 연계(콤보), 성원 구간, 마나 증량 뒤 근접 연계
    RedMage: ctx => [
      combo(ctx, []),
      window_(ctx, 1239, '성원', 20, 1, '성원(파티 시너지 20초) 동안 GCD 를 비우지 않기.'),
      follow(ctx, [7521], [7527, 7504, 45961], 15000, '마나 증량 뒤 근접 연계', '마나 증량으로 마나를 채웠으면 바로 근접 연계(리포스트)로.')
    ],
    // ===== 탱커 =====
    Paladin: ctx => [...tankCommon(ctx), window_(ctx, 76, '임전무퇴', 20, 1, '임전무퇴(20초) 동안 GCD 를 꽉 채우기 — 강한 기술을 이 안에 모으기.')],
    Warrior: ctx => [...tankCommon(ctx),
      keep(ctx, 2677, '전장의 폭풍', 0.93, '전장의 폭풍(폭풍의 눈으로 켬)은 주는 피해 증가. 끊기지 않게.'), keep(ctx, 90, '폭풍의 눈', 0.9, '폭풍의 눈(옛 레벨)은 주는 피해 증가. 끊기지 않게.'),
      window_(ctx, 1177, '원초의 해방', 10, 0, '원초의 해방 동안은 무기 기술이 극대·직격. GCD 를 비우지 않기.')],
    DarkKnight: ctx => [...tankCommon(ctx), window_(ctx, 742, '피의 칼날', 10, 0, '피의 칼날 동안 GCD 를 비우지 않기.'), window_(ctx, 1972, '피의 열광', 15, 1, '피의 열광 동안 GCD 를 비우지 않기.')],
    Gunbreaker: ctx => [...tankCommon(ctx), window_(ctx, 1831, '무자비', 20, 1, '무자비(20초) 동안 강한 기술을 모아 GCD 를 꽉 채우기.')],
    // ===== 힐러 =====
    WhiteMage: ctx => {
      const out = healerCommon(ctx);
      const lily = ctx.acts.filter(a => a.g === 16531 || a.g === 16534).length, mis = ctx.acts.filter(a => a.g === 16535).length;
      if (lily >= 3 && ctx.acts.some(a => a.g === 16535 || a.g === 16531)) {
        const want = Math.floor(lily / 3), v = want ? Math.min(1, mis / want) : 1;
        out.push({ ck: { k: 'lily', title: '백합 3번 → 참담한 마음', v, cls: lvl(v, 0.99, 0.7), desc: '백합 힐(위로의 마음·황홀한 마음)을 3번 쓰면 피의 백합이 차서 참담한 마음(강한 공격)을 쓸 수 있음. 백합 힐은 사실상 공짜 힐.', items: [`백합 힐 ${lily}번 → 참담한 마음 ${mis} / ${want}번`] },
          sugg: mis < want ? [{ sev: 2, text: `참담한 마음 ${want - mis}번 놓침.`, why: '피의 백합이 차면 바로 참담한 마음' }] : [] });
      }
      return out;
    },
    Scholar: ctx => healerCommon(ctx),
    Astrologian: ctx => healerCommon(ctx),
    Sage: ctx => healerCommon(ctx),
    // 픽토맨서: 하늘 구현 구간
    Pictomancer: ctx => [
      window_(ctx, 3685, '하늘 구현', 20, 1, '하늘 구현(파티 시너지 20초) 동안 GCD 를 꽉 채우기.')
    ]
  };

  /* ---------- 게이지 낭비 추정 ----------
   * 로그엔 게이지 숫자가 없어서, 게이지를 채우는 기술·쓰는 기술 횟수로 시간순 계산: 최대치를 넘으면 그만큼 버려진 것
   * def = { name, cap, gen: {기술: +양}, every: [ms, +양](시간마다 차는 것), spend: {기술: 양}, free: [기술, 몇 번, ms](이 기술 뒤 몇 번은 공짜) } */
  const GAUGE = {
    Warrior: { name: '야수 게이지', cap: 100, gen: { 37: 10, 42: 20, 45: 10, 52: 50, 16462: 20, 41: 10 }, spend: { 3549: 50, 49: 50, 51: 50, 3550: 50, 16465: 50, 16463: 50 }, free: [7389, 3, 15000], unit: 50, sp: '페이탈 클리브' },
    DarkKnight: { name: '피 게이지', cap: 100, gen: { 3632: 20, 16468: 20 }, spend: { 7392: 50, 7391: 50 }, free: [7390, 3, 15000], unit: 50, sp: '피보라' },
    Gunbreaker: { name: '탄환', cap: c => c.acts.some(a => a.g === 25760) ? 3 : 2, gen: { 16145: 1, 16149: 1, 16164: 3 }, spend: { 16162: 1, 16163: 1, 16146: 1, 25760: 2 }, unit: 1, sp: '탄환 기술' },
    Ninja: { name: '인술 기운(닌키)', cap: 100, gen: { 2240: 5, 2242: 5, 2255: 15, 3563: 15, 2254: 5, 16488: 5, 2248: 40, 36957: 40 }, spend: { 7401: 50, 7402: 50, 16493: 50, 36960: 50 }, unit: 50, sp: '바바차크라' },
    Machinist: { name: '열기', cap: 100, gen: { 2866: 5, 2868: 5, 2873: 5, 7411: 5, 7412: 5, 7413: 5, 7414: 50 }, spend: { 17209: 50 }, unit: 50, sp: '과충전' },
    WhiteMage: { name: '백합', cap: 3, every: [20000, 1], spend: { 16531: 1, 16534: 1 }, unit: 1, sp: '백합 힐' },
    Sage: { name: '애더스갈', cap: 3, every: [20000, 1], gen: { 24309: 1 }, spend: { 24296: 1, 24299: 1, 24298: 1, 24303: 1 }, unit: 1, sp: '애더스갈 힐' },
    Scholar: { name: '에테르 순환', cap: 3, gen: { 166: 3, 3587: 3 }, spend: { 189: 1, 3583: 1, 7434: 1, 188: 1, 167: 1 }, unit: 1, sp: '에테르 순환 기술' },
    BlackMage: { name: '폴리글롯', cap: c => c.acts.some(a => a.g === 16507) ? 2 : 1, every: [30000, 1], spend: { 16507: 1, 7422: 1 }, unit: 1, sp: '제노글로시·파울' }
  };
  function gauge(ctx) {
    const G = GAUGE[ctx.job]; if (!G) return null;
    const ids = new Set(Object.keys(G.gen || {}).concat(Object.keys(G.spend || {})).map(Number));
    const ev = ctx.acts.filter(a => ids.has(a.g)); if (ev.length < 4 && !G.every) return null;
    if (!ctx.acts.some(a => G.spend[a.g])) return null; // 이 레벨에서 쓰는 기술이 없으면 검사 안 함
    const cap = typeof G.cap === 'function' ? G.cap(ctx) : G.cap;
    let g = 0, waste = 0, freeN = 0, freeEnd = -1, lastT = 0; const over = [];
    const tick = t => { if (!G.every) return; const [ms, n] = G.every; const k = Math.floor(t / ms) - Math.floor(lastT / ms); if (k > 0) { const add = k * n, nx = g + add; if (nx > cap) { waste += nx - cap; over.push(t); } g = Math.min(cap, nx); } lastT = t; };
    ctx.acts.forEach(a => {
      tick(a.t);
      if (G.free && a.g === G.free[0]) { freeN = G.free[1]; freeEnd = a.t + G.free[2]; }
      if (G.gen && G.gen[a.g]) { const nx = g + G.gen[a.g]; if (nx > cap) { waste += nx - cap; over.push(a.t); } g = Math.min(cap, nx); }
      if (G.spend[a.g]) { if (freeN > 0 && a.t <= freeEnd) freeN--; else g = Math.max(0, g - G.spend[a.g]); }
    });
    tick(ctx.dur);
    const lost = waste / G.unit, gen = ev.filter(a => G.gen && G.gen[a.g]).reduce((x, a) => x + G.gen[a.g], 0) + (G.every ? Math.floor(ctx.dur / G.every[0]) * G.every[1] : 0);
    const v = gen ? Math.max(0, 1 - waste / gen) : 1;
    return { ck: { k: 'gauge', title: `${G.name} 넘치지 않게`, v, cls: lvl(v, 0.97, 0.9), desc: `${G.name}${JO(G.name, '가')} 최대치(${cap})를 넘으면 그만큼 버려짐. 차기 전에 ${G.sp}${JO(G.sp, '로')} 써 주기. 로그에 게이지 숫자가 없어서 채우는·쓰는 기술 횟수로 계산한 추정.`,
      items: [waste ? `버려진 양 약 ${Math.round(waste)} (= ${G.sp} 약 ${lost.toFixed(1)}번)` : '넘친 적 없음', ...[...new Set(over.map(t => mmss(t)))].slice(0, 6).map(t => `${t} 무렵 최대치 넘음`)] },
      sugg: lost >= 1 ? [{ sev: lost >= 3 ? 3 : 2, text: `${G.name}${JO(G.name, '가')} 넘쳐서 ${G.sp} 약 ${Math.round(lost)}번을 버림.`, why: `처음 넘친 시각: ${[...new Set(over.map(t => mmss(t)))].slice(0, 4).join(', ')} · 최대치 근처면 먼저 쓰기` }] : [] };
  }
  /* ---------- 2분 버스트·오프너 ----------
   * 직업마다 "시너지 안에 넣어야 하는 큰 기술" — 그 전투에서 쓴 것만. 파티 시너지(점복·도원결의 등)가 켜진 20초 안에 썼나 */
  const BIG = {
    Samurai: [7487, 16486, 16481, 25781, 36966, 36968, 16487], Monk: [25768, 25769, 3545, 36948, 36949, 36950, 7395], Dragoon: [3555, 16480, 25773, 7399, 36952, 85],
    Ninja: [2258, 36957, 16493, 7402, 36960, 2248], Reaper: [24394, 24398, 24393, 24405], Viper: [34647, 34627, 34626], Bard: [25785, 107, 101], Machinist: [2878, 16498, 25788, 16500, 36981],
    Dancer: [16011, 16004, 25792], BlackMage: [3573, 158, 36989], Summoner: [25801, 7427, 25831, 36998], RedMage: [7521, 7520, 25858, 37005], Pictomancer: [34675, 34681, 34688],
    Paladin: [20, 7383, 16459, 25748], Warrior: [7389, 25753, 36925], DarkKnight: [16472, 25757, 36932], Gunbreaker: [16138, 25760, 16146, 16164]
  };
  function burst(ctx) {
    const B = BIG[ctx.job]; if (!B || !ctx.raid || !ctx.raid.length) return null;
    if (ctx.lv && ctx.lv < 70) return null; // 70 아래는 2분 파티 시너지가 거의 없음 → 쿨마다 쓰는 게 맞음
    const use = ctx.acts.filter(a => B.includes(a.g)); if (use.length < 2) return null;
    const win = ctx.raid.map(r => [r.t - 2000, r.t + (r.d || 20000)]);
    const inW0 = a => win.some(w => a.t >= w[0] && a.t <= w[1]);
    // 1분 쿨 기술(임전무퇴 등)은 두 번에 한 번만 시너지와 겹치는 게 정상 → 앞뒤 쓴 것(50~75초 간격) 중 하나가 시너지 안이면 통과
    const inW = a => inW0(a) || use.some(b => b.g === a.g && b !== a && Math.abs(b.t - a.t) >= 50000 && Math.abs(b.t - a.t) <= 75000 && inW0(b));
    const bad = use.filter(a => !inW(a)), v = 1 - bad.length / use.length;
    const open = use.filter(a => a.t < 25000), names = [...new Set(use.map(a => a.g))];
    return { ck: { k: 'burst', title: '큰 기술은 파티 시너지 안에', v, cls: lvl(v, 0.85, 0.65), desc: '2분 버스트 기술은 파티 시너지(점복·도원결의·전투 기도 등)가 켜진 20초 안에 몰아 써야 같은 기술로 피해가 더 나옴. 오프너(처음 25초)에 버스트를 다 쏟는지도 봄.',
      items: [`${use.length}번 중 ${use.length - bad.length}번 시너지 안`, `오프너(0:00~0:25)에 쓴 큰 기술: ${open.length ? [...new Set(open.map(a => ctx.nm(a.g)))].join(' · ') : '없음'} (${new Set(open.map(a => a.g)).size}/${names.length}종)`, ...bad.slice(0, 5).map(a => `${mmss(a.t)} ${ctx.nm(a.g)} — 시너지 밖`)] },
      sugg: bad.length >= 2 ? [{ sev: 2, text: `큰 기술 ${bad.length}번을 파티 시너지 밖에서 씀.`, why: bad.slice(0, 4).map(a => `${mmss(a.t)} ${ctx.nm(a.g)}`).join(', ') + ' · 쿨이 조금 남았으면 시너지까지 기다리기', g: bad[0].g }] : [] };
  }

  function run(ctx) {
    const f = R[ctx.job]; if (!f) return null;
    const parts = f(ctx).concat([gauge(ctx), burst(ctx)]).filter(Boolean);
    if (!parts.length) return null;
    const ck = parts.map(p => p.ck), sugg = parts.flatMap(p => p.sugg || []);
    return { ck, sugg, v: ck.reduce((a, c) => a + Math.max(0, Math.min(1, c.v)), 0) / ck.length };
  }
  window.JamJobRules = { run, jobs: () => Object.keys(R), big: BIG };
})();
