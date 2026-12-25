/* review-tutor.js — 개인 코칭 「1:1 과외」 탭
 *
 * review-fight.js 가 window.JamTutor.view(S, api) / bind(S, api) 를 부름.
 * 한 사람(머리에서 고른 공대원)의 한 판을 과외 선생처럼 풀어 줌:
 *   ① 진단 표지: 고칠 것 개수 · 분야별 등급 · 한 줄 진단 · 시간 띠(초록/노랑/빨강)
 *   ② 숙제 TOP3: 클리어에 가장 영향이 큰 것부터 · 무슨 일 / 이렇게 / 리플레이 보기
 *   ③ 분야별 장: 기믹·이동(미니 지도) · 외생기 · 스킬 꼬임·순서 · 생존·사망 · 역할 점검
 *   ④ 마지막: 숙제 체크리스트 + 지난 판 숙제를 고쳤는지
 * 근거 데이터: analyze() 결과(S.A) · 사망/피격 분석(S.dc) · 리플레이 위치(S.opt.replay) · 공략 카드(JamNoteLink)
 */
(function () {
  'use strict';
  let U = null;
  const AUTO = /^(공격|사격|attack|shot|auto-?attack|평타|combined dots|지속 피해.*|unknown_.*|이름 없는 기술|#\d+)$/i;
  const RAISE = /부활|소생|환생|에게이로|레저렉션|^raise$|resurrection|ascend|egeiro/i;
  // 경감기: 이름 → [재사용(초), 지속(초), 종류] · 종류 party=파티 경감 · en=적 약화 · self=내 생존기 · heal1=한 명(탱커)용
  // 이름은 한섭 게임 데이터 기준. 여기 없는 것도 이 판에서 경감·보호막 상태로 걸린 이름이면 자동으로 셈
  const MITT = {
    '앙갚음': [60, 15, 'en'], '철벽 방어': [90, 20, 'self'], '견제': [90, 15, 'en'], '정신 교란': [90, 15, 'en'],
    '신성한 보호막': [90, 30, 'party'], '결연한 수호자': [120, 18, 'party'], '경계': [120, 15, 'self'], '수호': [120, 15, 'self'], '성벽': [90, 10, 'self'],
    '뿌리치기': [90, 30, 'party'], '보복': [120, 15, 'self'], '전투의 짜릿함': [90, 10, 'self'],
    '어둠의 포교자': [90, 15, 'party'], '그림자 장벽': [120, 15, 'self'], '어두운 감정': [60, 10, 'self'],
    '빛의 심장': [90, 15, 'party'], '성운': [120, 15, 'self'], '위장술': [90, 20, 'self'],
    '야전치유진': [30, 15, 'party'], '요정의 광휘': [120, 20, 'party'], '전개전술': [120, 15, 'party'], '운명의 수레바퀴': [60, 15, 'party'], '절제': [120, 20, 'party'],
    '케이라콜레': [30, 15, 'party'], '전체론': [120, 20, 'party'], '판하이마': [120, 15, 'party'], '성소': [90, 24, 'party'],
    '방랑하는 음악가': [90, 15, 'party'], '책략가': [90, 15, 'party'], '수세의 삼바': [90, 15, 'party'],
    '신성한 축복': [30, 15, 'heal1'], '물의 장막': [60, 8, 'heal1'], '하이마': [120, 15, 'heal1'], '타우로콜레': [45, 15, 'heal1'], '신의 이름': [60, 5, 'heal1']
  };
  const ROLEMIT = { T: ['앙갚음', '철벽 방어'], M: ['견제'], C: ['정신 교란'] }; // 그 역할이면 다 가진 기술 (안 썼으면 '한 번도 안 씀')
  const MELEE = /^(Monk|Dragoon|Ninja|Samurai|Reaper|Viper)$/, CASTER = /^(BlackMage|Summoner|RedMage|Pictomancer|BlueMage)$/;
  const GRADE = v => v == null ? '-' : v >= 90 ? 'S' : v >= 80 ? 'A' : v >= 65 ? 'B' : v >= 50 ? 'C' : 'D';
  const GC = v => v == null ? '#8a8796' : v >= 80 ? '#1f9d55' : v >= 55 ? '#e58a00' : '#d6113f';
  const CATS = [['mech', '① 기믹·이동', '#d6113f'], ['mit', '② 외생기', '#7b4fd6'], ['rot', '③ 스킬 꼬임·순서', '#2a6fd0'], ['live', '④ 생존·사망', '#b45309']];
  const CATN = Object.fromEntries(CATS.map(c => [c[0], c]));
  const txt = h => { const d = document.createElement('div'); d.innerHTML = String(h || ''); return (d.textContent || '').replace(/\s+/g, ' ').trim(); };
  // 도장: 잘한 건 「참 잘했어요」 꽝
  const jst = (l1, l2, cls) => `<div class="jst${cls ? ' ' + cls : ''}" role="img" aria-label="${l1 || '참 잘했어요'}"><b>${l1 || '참 잘했어요'}</b>${l2 === '' ? '' : `<small>${l2 || '이대로만!'}</small>`}</div>`;
  const okLine = t => `<div class="tu-ok">${jst('참 잘했어요', '', 'sm')}<p><b>${t}</b><span>이대로만 하면 됨!</span></p></div>`;
  const sec = ms => (ms / 1000).toFixed(ms < 10000 ? 1 : 0) + '초';
  const DIR8 = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
  const dirOf = (x, y) => DIR8[Math.round(((Math.atan2(x, -y) * 180 / Math.PI) + 360) % 360 / 45) % 8];

  /* ================= 계산 ================= */
  function build(S) {
    const A = S.A, dc = S.dc, id = S.target, job = U.tjob(S), role = U.roleOf(job), me = U.tname(S), nm = g => U.abName(S, g);
    const R = { id, job, role, me, hw: [], mech: [], mit: null, rot: {}, live: [], roleck: [] };
    const myDeaths = S.deaths.filter(d => d.id === id);
    const deadAt = t => myDeaths.some(d => { const nx = A.acts.find(a => a.t > d.t + 1000); return t >= d.t && t <= (nx ? nx.t : S.dur); });
    const cut = S.wipeT != null ? S.wipeT : S.dur; // 전멸 시각(파티 절반이 쓰러진 때) 뒤는 안 셈 — 점수(review-fight.js mechEvents)와 같은 기준
    // 셀 사망: 점수와 같은 deathSplit (전멸을 시작한 첫 사망까지 셈 · 그 뒤 연쇄는 따로)
    const dsp = S.dsp || (U.deathSplit ? U.deathSplit(S.deaths, S.players.length, S.fight && S.fight.kill) : null);
    const counted = d => !dsp || dsp.counted.includes(d);

    /* ---------- ① 기믹·이동 ---------- */
    const tankOnly = c => [...c.tg].every(x => U.roleOf((S.players.find(p => p.id === x) || {}).job) === 'T');
    // 기술 성격표(mech-rules.js) 판정: 'miss'만 실수 · 'q'(확인 필요)는 따로 보여 주고 숙제·점수에서 뺌 · 판정이 없으면 예전 기준
    const vv = c => (c.v && c.v.get(id)) || null;
    const myCL = (dc.CL || []).filter(c => c.tg.has(id) && c.t < cut && !AUTO.test(String(c.n || '').trim()));
    const ME = U.mechEvents ? U.mechEvents(S, id) : null; // 점수·체크리스트와 같은 목록 (사건 단위)
    if (ME) R.mech = ME.map(m => Object.assign({}, m));
    else {
      const hits = myCL.filter(c => { const v = vv(c); return v ? v.v === 'miss' : c.tg.size <= 2 && !U.FORCED.test(c.n) && !tankOnly(c); });
      hits.forEach(c => { const v = vv(c) || {}; R.mech.push({ k: 'hit', t: c.t, n: c.n, g: c.g, amt: (c.ev.find(h => h.tid === id) || {}).amt || 0, with: c.tg.size, why: v.why || '', nk: v.k || '' }); });
      (dc.spl || []).forEach(q => { if (q.t >= cut) return; if (q.ex.includes(id)) R.mech.push({ k: 'spl', t: q.t, n: q.n, car: q.carN }); else if (q.car.includes(id)) R.mech.push({ k: 'carry', t: q.t, n: q.n, ex: q.exN }); });
      ((dc.AU && dc.AU.get(id)) || []).filter(a => (a.k === 'v' || a.k === 'doom') && a.s < cut).forEach(a => { if (!R.mech.some(m => m.k === 'vuln' && m.n === a.n && Math.abs(m.t - a.s) < 1500)) R.mech.push({ k: 'vuln', t: a.s, n: a.n, d: a.e - a.s }); });
      for (let i = R.mech.length - 1; i >= 0; i--) { const m = R.mech[i]; if (m.k === 'hit' && R.mech.some(q => q.k === 'spl' && q.n === m.n && Math.abs(q.t - m.t) < 1500)) { const q = R.mech.find(q2 => q2.k === 'spl' && q2.n === m.n && Math.abs(q2.t - m.t) < 1500); q.amt = m.amt; R.mech.splice(i, 1); } }
      R.mech.sort((a, b) => a.t - b.t);
    }
    // 확인 필요(판정 'q'): 실수로 안 셈. 이 브라우저 통계와 판정이 다른 실수는 실수 그대로 두고 이유(why)에 「확인 필요」만 붙음 (mech-rules.js)
    R.mechQ = myCL.filter(c => { const v = vv(c); return v && v.v === 'q'; }).map(c => ({ t: c.t, n: c.n, g: c.g, why: vv(c).why }));

    /* ---------- ② 외생기 ---------- */
    const mitN = dc.mitN || new Map(), AU = dc.AU || new Map();
    const casts = A.acts.filter(a => !a.gcd);
    const kinds = new Map();
    casts.forEach(a => {
      const n = nm(a.g); if (kinds.has(n)) return;
      const t0 = MITT[n]; if (t0) { kinds.set(n, { n, g: a.g, cd: t0[0] * 1000, dur: t0[1] * 1000, type: t0[2] }); return; }
      const m = mitN.get(n); if (!m) return;
      // 상태가 몇 명에게 걸렸나 → 3명 이상이면 파티 경감, 아니면 내 생존기
      let cnt = 0; AU.forEach(L => { if (L.some(x => x.n === n && Math.abs(x.s - a.t) < 1500)) cnt++; });
      const ds = (m.d || []).filter(x => x > 0).sort((x, y) => x - y), dur = ds.length ? ds[Math.floor(ds.length / 2)] : 15000;
      const ts = casts.filter(x => x.g === a.g).map(x => x.t); let gap = 1e9; for (let i = 1; i < ts.length; i++) gap = Math.min(gap, ts[i] - ts[i - 1]);
      kinds.set(n, { n, g: a.g, cd: gap < 1e9 ? Math.max(30000, Math.round(gap / 15000) * 15000) : 90000, dur, type: m.k === 'e' ? 'en' : cnt >= 3 ? 'party' : 'self', est: 1 });
    });
    const MK = [...kinds.values()].map(k => Object.assign(k, { uses: casts.filter(a => nm(a.g) === k.n).map(a => a.t) })).filter(k => k.dur >= 3000 || k.type === 'heal1');
    const activeOf = (types, t) => MK.filter(k => types.includes(k.type) && k.uses.some(u => u <= t + 300 && t <= u + Math.max(k.dur, 5000) + 500));
    const readyOf = (types, t) => MK.filter(k => types.includes(k.type) && !k.uses.some(u => u <= t && u + k.cd > t - 1500));
    const big = (dc.big || []).filter(b => b.t < cut && !deadAt(b.t));
    const rows = [];
    big.forEach(b => {
      if (b.raid) {
        const mine = activeOf(['party', 'en'], b.t), ready = readyOf(['party', 'en'], b.t), cover = b.party.length + b.en.length;
        const st = mine.length ? 'mine' : cover ? 'party' : 'none';
        rows.push({ t: b.t, n: b.n, raid: 1, st, mine: mine.map(k => k.n), others: b.party.concat(b.en).filter(x => !mine.some(k => k.n === x)), ready: ready.map(k => k.n), avg: b.avg, dead: b.dead, note: b.note, shield: b.shield });
      } else if (b.tankMit && b.tankMit.some(x => x.who === R.me)) {
        const on = b.tankMit.find(x => x.who === R.me).on, ready = readyOf(['self'], b.t);
        rows.push({ t: b.t, n: b.n, tb: 1, st: on.length ? 'mine' : 'none', mine: on, others: [], ready: ready.map(k => k.n), avg: b.avg, dead: b.dead, note: b.note });
      }
    });
    // 허공에 쓴 경감: 효과가 켜진 동안 큰 공격(전체·내 탱버)이 하나도 없었음
    const wasted = [];
    MK.filter(k => k.type === 'party' || k.type === 'en').forEach(k => k.uses.forEach(u => {
      if (u >= cut) return;
      const end = u + Math.max(k.dur, 5000), hit = (k.type === 'self' ? rows.filter(r => r.tb) : rows.filter(r => r.raid)).some(r => r.t >= u - 300 && r.t <= end + 500);
      // 큰 공격으로 안 잡히는 중간 공격이라도 4명 이상 맞은 게 있으면 낭비는 아님
      const any = (dc.CL || []).some(c => c.t >= u - 300 && c.t <= end + 500 && (k.type === 'self' ? c.tg.has(id) && c.tot > 0 : c.tg.size >= 4) && !AUTO.test(String(c.n || '').trim()));
      if (!hit && !any) { const nx = rows.find(r => r.t > end && (k.type === 'self' ? r.tb : r.raid)); wasted.push({ t: u, n: k.n, end, next: nx || null }); }
    }));
    // 역할 기본 경감기를 한 번도 안 씀
    const roleKey = role === 'T' ? 'T' : MELEE.test(job) ? 'M' : CASTER.test(job) ? 'C' : null, lv = U.lvOf(S);
    const never = roleKey && (!lv || lv >= 22) ? ROLEMIT[roleKey].filter(n => !MK.some(k => k.n === n)) : [];
    const raidR = rows.filter(r => r.raid), tbR = rows.filter(r => r.tb);
    const raidMax = Math.max(1, ...raidR.map(r => r.avg)), strong = r => r.note || r.dead.length || r.avg >= raidMax * 0.4;
    raidR.forEach(r => { r.weak = !strong(r); });
    // 한 번도 안 쓴 기본 경감기는 언제든 쓸 수 있었던 것 → 「그때 쓸 수 있었던 것」에 넣음
    if (never.length) rows.forEach(r => { never.forEach(n => { const t0 = MITT[n]; if (!t0) return; const ok = r.tb ? t0[2] === 'self' || n === '앙갚음' : t0[2] === 'party' || t0[2] === 'en'; if (ok && !r.ready.includes(n)) r.ready.push(n); }); });
    // 언제 썼으면 좋았나: 내 파티 경감·적 약화(안 쓴 기본기 포함)마다, 쓸 수 있었던 순간 중 제일 아프게 맞은 큰 공격 (재사용 시간 안 겹치게 최대 3번)
    const sugK = [...new Set(MK.filter(k => k.type === 'party' || k.type === 'en').map(k => k.n).concat(never.filter(n => MITT[n] && MITT[n][2] !== 'self')))];
    const hurt = r => r.avg * (1 + r.dead.length * .8) * (r.st === 'none' ? 1.8 : r.st === 'party' ? 1 : .35) / (1 + r.others.length * .35) * (r.weak ? .3 : 1);
    const sug = sugK.map(n => { const cd = ((MK.find(k => k.n === n) || {}).cd) || (MITT[n] ? MITT[n][0] * 1000 : 90000), used = MK.find(k => k.n === n), pick = [];
      raidR.filter(r => r.ready.includes(n) && !r.mine.includes(n)).sort((a, b) => hurt(b) - hurt(a)).forEach(r => { if (pick.length < 3 && pick.every(q => Math.abs(q.t - r.t) >= cd)) pick.push(r); });
      return { n, never: !used, uses: used ? used.uses.length : 0, cd, at: pick.sort((a, b) => a.t - b.t).map(r => ({ t: r.t, n: r.n, avg: r.avg, dead: r.dead.length, st: r.st, on: r.mine.concat(r.others), why: r.dead.length ? `${r.dead.length}명 쓰러짐` : r.st === 'none' ? '아무 경감 없이 맞음' : r.avg >= raidMax * .8 ? '이 판에서 제일 아픈 공격' : r.others.length <= 1 ? '경감이 1개뿐이었음' : '크게 아팠던 공격' })) }; }).filter(x => x.at.length);
    const missed = raidR.filter(r => r.st === 'none' && r.ready.length).length + tbR.filter(r => r.st === 'none' && r.ready.length).length;
    const myUses = MK.filter(k => k.type === 'party' || k.type === 'en').reduce((a, k) => a + k.uses.filter(u => u < cut).length, 0);
    const parts = [];
    if (tbR.length) parts.push(tbR.filter(r => r.st === 'mine').length / tbR.length);
    if (raidR.filter(r => !r.weak).length && (MK.some(k => k.type === 'party' || k.type === 'en') || never.length)) parts.push(1 - raidR.filter(r => r.st === 'none' && !r.weak).length / raidR.filter(r => !r.weak).length);
    if (myUses) parts.push(1 - wasted.filter(w => !/self/.test((kinds.get(w.n) || {}).type || '')).length / myUses);
    if (never.length && raidR.length) parts.push(Math.max(0, 1 - never.length * 0.35));
    R.mit = { rows, wasted, never, MK, missed, sug, score: parts.length ? Math.round(parts.reduce((a, x) => a + x, 0) / parts.length * 100) : null, raidN: raidR.length, tbN: tbR.length };

    /* ---------- ③ 스킬 꼬임·순서 ---------- */
    const C = window.JAM_COMBO || {}, gcds = A.acts.filter(a => a.gcd);
    const cb = A.jr && A.jr.ck.find(c => c.k === 'combo');
    R.rot.combo = cb && cb.raw ? cb.raw.filter(a => a.t < cut).map(a => {
      const chain = [a.g]; let x = a.g, guard = 0; while (C[x] && guard++ < 6) { x = C[x]; chain.unshift(x); }
      const before = gcds.filter(q => q.t < a.t).slice(-4), prev = before[before.length - 1];
      // 체인에서 마지막으로 제대로 쓴 단계
      let lastStep = -1, lastT = null; for (let i = before.length - 1; i >= 0; i--) { const k = chain.indexOf(before[i].g); if (k >= 0 && k < chain.length - 1) { lastStep = k; lastT = before[i].t; break; } }
      const inter = lastStep >= 0 ? gcds.filter(q => q.t > lastT && q.t < a.t && !chain.includes(q.g)) : prev && !chain.includes(prev.g) ? [prev] : [];
      const missing = chain.slice(lastStep + 1, chain.length - 1);
      const late = lastT != null && a.t - lastT > 30000;
      return { t: a.t, g: a.g, chain, before, prev, missing, inter, late, lastStep };
    }) : [];
    R.rot.comboN = cb ? cb.n : 0;
    R.rot.clip = (A.weaves || []).filter(w => w.t < cut && w.n >= 3).map(w => { const b = gcds.find(q => q.t > w.t + 100); const og = A.acts.filter(q => !q.gcd && q.t > w.t && (!b || q.t < b.t)); return { t: w.t, n: w.n, delay: w.delay, og: og.map(q => q.g), g0: (gcds.find(q => q.t === w.t) || {}).g, g1: b && b.g }; });
    R.rot.idle = A.abc.gaps.filter(g => g.t < cut).reduce((a, g) => a + g.d, 0);
    R.rot.gaps = A.abc.gaps.filter(g => g.t < cut).slice(0, 8).map(g => { const be = A.acts.filter(a => a.t <= g.t && a.gcd).slice(-1)[0], af = A.acts.find(a => a.t > g.t + 500 && a.gcd); const mv = (S.dc.CL || []).filter(c => c.t >= g.t && c.t <= g.t + g.d && c.tg.size >= 1).map(c => c.n); return { t: g.t, d: g.d, be: be && be.g, af: af && af.g, start: g.start, during: [...new Set(mv)].filter(n => !AUTO.test(n)).slice(0, 3) }; });
    R.rot.intr = (A.interrupted || []).filter(x => x.t < cut).map(x => ({ t: x.t, g: x.g, lost: x.lost }));
    // 버스트: 파티 시너지 구간(없으면 내 버스트 기술 기준 20초)
    const BIG = ((window.JamJobRules && window.JamJobRules.big) || {})[job] || [];
    const bigUsed = [...new Set(A.acts.filter(a => BIG.includes(a.g)).map(a => a.g))];
    let W = (U.bursts(S) || []).filter(w => w.s < cut).map(w => ({ s: w.s, e: Math.min(w.s + 20000, w.e) }));
    if (!W.length) W = A.acts.filter(a => U.BURST.has(a.g) && a.t < cut).map(a => ({ s: a.t, e: a.t + 20000, self: 1 }));
    const gcdMs = A.abc.gcd || 2500;
    R.rot.burst = W.map(w => {
      const seq = A.acts.filter(a => a.t >= w.s - 3000 && a.t <= w.e);
      const want = Math.floor((w.e - w.s) / gcdMs), got = seq.filter(a => a.gcd && a.t >= w.s).length;
      const miss = bigUsed.filter(g => !seq.some(a => a.g === g)).map(g => { const o = A.acts.filter(a => a.g === g).map(a => a.t).sort((a, b) => Math.abs(a - w.s) - Math.abs(b - w.s))[0]; return { g, at: o }; })
        // 쿨이 2분보다 짧은 기술은 매 구간 못 넣을 수 있음 → 앞뒤 50초 안에 썼으면 '밖에서 씀', 아니면 쿨이 안 돌아온 걸로 봄
        .filter(m => m.at != null && Math.abs(m.at - w.s) <= 50000);
      const dead = deadAt(w.s + 5000);
      return { s: w.s, e: w.e, seq, want, got, miss, dead, bad: dead ? 0 : miss.length * 3 + Math.max(0, want - got) };
    }).filter(b => !b.dead);
    R.rot.bigUsed = bigUsed;
    // 쿨기 놀린 시간: 쿨이 돌아왔는데 안 누르고 있던 구간 (쓰러져 있던 시간·전멸 뒤는 뺌)
    { const DI = myDeaths.map(d => { const nx = A.acts.find(a => a.t > d.t + 1000); return [d.t, nx ? nx.t : S.dur]; });
      const minusDead = (a, b) => { let segs = [[a, b]]; DI.forEach(([x, y]) => { segs = segs.flatMap(([p, q]) => y <= p || x >= q ? [[p, q]] : [[p, x], [y, q]].filter(([u, v]) => v - u > 0)); }); return segs; };
      R.rot.cdl = (A.cds || []).filter(c => c.cd >= 25).map(c => {
        const T = c.times.filter(t => t < cut), cdMs = c.cd * 1000, raw = [];
        const st = Math.min(15000, T.length ? T[0] : 15000); if (T.length && T[0] - st > 3000) raw.push([st, T[0]]); if (!T.length) raw.push([st, cut]);
        for (let k = 1; k < T.length; k++) { const rd = T[k - 1] + cdMs; if (T[k] - rd > 3000) raw.push([rd, T[k]]); }
        if (T.length && cut - (T[T.length - 1] + cdMs) > 3000) raw.push([T[T.length - 1] + cdMs, cut]);
        const segs = raw.flatMap(([a, b]) => minusDead(a, b)).filter(([a, b]) => b - a > 2000);
        const idle = segs.reduce((x, [a, b]) => x + b - a, 0), worst = segs.slice().sort((x, y) => (y[1] - y[0]) - (x[1] - x[0]))[0] || null;
        const deadIn = DI.reduce((x, [p, q]) => x + Math.max(0, Math.min(q, cut) - Math.max(p, st)), 0), mx = Math.max(T.length, Math.floor((cut - st - deadIn) / cdMs) + 1);
        return { g: c.g, cd: c.cd, uses: T.length, max: mx, lost: Math.max(0, mx - T.length), burst: U.BURST.has(c.g) || BIG.includes(c.g), times: T, segs, idle, worst };
      }).sort((a, b) => (b.lost * 3 + b.idle / 10000 + (b.burst ? 1 : 0)) - (a.lost * 3 + a.idle / 10000 + (a.burst ? 1 : 0)));
      R.rot.dead = DI; }

    /* ---------- ④ 생존·사망 ---------- */
    R.live = (dc.D || []).filter(x => x.id === id).map(x => {
      const wp = dc.wipe, first = wp && wp.first === x, inChain = wp && wp.chain.includes(x);
      const after = wp && first ? wp.chain.length - 1 : 0, nx = A.acts.find(a => a.t > x.d.t + 1000);
      const t = x.kb ? x.kb.t : x.d.t;
      return { x, t: x.d.t, sk: x.kb ? nm(x.kb.g) : x.d.by, first, inChain, after, down: nx ? nx.t - x.d.t : S.dur - x.d.t, ready: readyOf(role === 'T' ? ['self', 'party', 'en'] : ['party', 'en', 'self'], t).map(k => k.n), early: counted(x.d) };
    });

    /* ---------- 역할 점검 ---------- */
    const RC = R.roleck, ck = k => A.ck.find(c => c.k === k);
    if (role === 'T') {
      RC.push(['탱버에 생존기 켜고 받기', tbR.length ? `${tbR.filter(r => r.st === 'mine').length} / ${tbR.length}번` : '이 판엔 탱버로 잡힌 공격 없음', tbR.length ? tbR.filter(r => r.st === 'mine').length / tbR.length : null]);
      // 앙갚음: 쿨(60초)·지속(15초)을 생각했을 때 전체 공격에 최대 몇 번 맞출 수 있었나 vs 실제로 전체 공격에 맞춘 사용 수
      const rep = MK.find(k => k.n === '앙갚음'); { const rt = raidR.map(r => r.t).sort((a, b) => a - b); let mx = 0, nxt = -1e9; for (const t of rt) if (t >= nxt) { mx++; nxt = t + 60000; }
        const hit = rep ? rep.uses.filter(u => raidR.some(r => r.t >= u && r.t <= u + 15000)).length : 0;
        RC.push(['전체 공격에 앙갚음', rep ? `${hit} / ${mx}번 맞춤 (총 ${rep.uses.length}번 씀 · 쿨 60초 기준 최대 ${mx}번)` : raidR.length ? '한 번도 안 씀' : '전체 공격 없음', mx ? Math.min(1, hit / mx) : null]); }
      RC.push(['보스 방향 돌리기', '확인 불가 — 보스 방향은 기록돼도 「파티를 향했는지」 판정 기준을 아직 못 만듦', null]);
      RC.push(['어그로(적개심) 유지', '확인 불가 — ACT 로그에 적개심 순위가 안 남음', null]);
    } else if (role === 'H') {
      const fh = ck('free'); if (fh) RC.push(['능력(무료) 힐 먼저', fh.items[0], fh.v]);
      if (A.heal) RC.push(['오버힐', `전체 ${U.pct(A.heal.over)}${A.heal.gcdOver != null ? ` · GCD 힐 ${U.pct(A.heal.gcdOver)}` : ''}`, 1 - A.heal.over]);
      const ov = raidR.filter(r => r.mine.length && r.mine.length + r.others.length >= 4);
      RC.push(['경감 겹치기(낭비)', ov.length ? `${ov.length}번 — ${ov.slice(0, 3).map(r => `${U.mmss(r.t)} ${r.n}에 ${r.mine.concat(r.others).length}개`).join(' · ')}` : '겹쳐서 낭비한 적 없음', ov.length ? Math.max(0, 1 - ov.length * 0.25) : 1]);
      const rs = A.acts.filter(a => RAISE.test(nm(a.g)));
      const pd = S.deaths.filter(d => d.id !== id && counted(d)).map(d => { const r = rs.find(a => a.t > d.t); return r ? r.t - d.t : null; }).filter(v => v != null && v < 60000);
      RC.push(['부활 타이밍', rs.length ? `부활 ${rs.length}번 · 쓰러진 뒤 평균 ${sec(pd.reduce((a, v) => a + v, 0) / Math.max(1, pd.length))} 만에 시전` : S.deaths.some(d => d.id !== id) ? '이 판에서 부활 안 씀' : '쓰러진 사람 없음', rs.length && pd.length ? Math.max(0, Math.min(1, 1 - (pd.reduce((a, v) => a + v, 0) / pd.length - 6000) / 20000)) : null]);
    } else {
      const al = A.align, bw = R.rot.burst; RC.push(['버스트를 파티 시너지에', al.length ? `2분 버스트 ${al.filter(a => a.ok).length} / ${al.length}번 시너지와 겹침` : bw.length ? `시너지 구간 ${bw.length}번 중 큰 기술 다 넣은 구간 ${bw.filter(b => !b.miss.length).length}번` : '맞출 시너지 없음(레벨·파티 구성)', al.length ? al.filter(a => a.ok).length / al.length : bw.length ? bw.filter(b => !b.miss.length).length / bw.length : null]);
      if (MELEE.test(job)) { const P = A.posi && !A.posi.none ? A.posi : null, rw = P && P.rows || [];
        // 측면·후방 따로: 방향별 성공 수 · 진북 덕 · 가장 많이 놓친 기술과 그때 서 있던 곳
        const dir = d => { const L = rw.filter(r => r.need === d); return L.length ? `${d === 'r' ? '후방' : '측면'} ${L.filter(r => r.ok).length}/${L.length}` : ''; };
        const tn = rw.filter(r => r.tnOn).length, SN = { r: '후방', f: '측면', front: '정면' };
        const miss = {}; (P ? P.bad : []).forEach(r => { const k = r.a.g; (miss[k] = miss[k] || { n: 0, at: {} }).n++; miss[k].at[r.side] = (miss[k].at[r.side] || 0) + 1; });
        const mw = Object.entries(miss).sort((x, y) => y[1].n - x[1].n)[0];
        const mtx = mw ? `가장 많이 놓친 것 「${U.abName(S, +mw[0] || mw[0])}」 ${mw[1].n}번(${Object.entries(mw[1].at).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${SN[k] || k}에서 ${v}`).join('·')})` : '';
        RC.push(['방향 기술(측면·후방)', P ? [`${P.n - P.bad.length} / ${P.n}번 성공`, dir('r'), dir('f'), tn ? `진북으로 맞춘 ${tn}번` : '', mtx].filter(Boolean).join(' · ') : '위치 기록이 없어 확인 불가', P ? P.v : null]); }
    }
    RC.push(['게이지 낭비', '확인 불가 — ACT 로그에 다른 사람 게이지 숫자가 안 남음 (기술 횟수로 추정한 값은 「딜사이클·점검」 탭)', null]);

    /* ---------- 숙제 후보 ---------- */
    const H = R.hw, add = (o) => H.push(o);
    R.live.filter(l => l.early).forEach(l => add({ key: 'death:' + l.sk, cat: 'live', score: 100 + (l.first ? 40 : 0), t: l.t, title: `${U.mmss(l.t)} 「${l.sk}」 — 사망${l.first ? ' (전멸의 시작)' : ''}`, what: [l.x.why, l.x.hpB != null ? `맞기 전 HP ${Math.round(l.x.hpB)}%` : null, `그때 켜져 있던 경감: ${l.x.mit.length ? l.x.mit.map(a => a.n).join(' · ') : '없음'}`, l.first && l.after ? `내가 쓰러진 뒤 ${l.after}명이 연달아 쓰러짐` : null, `쓰러져 있던 시간 ${sec(l.down)}`].filter(Boolean), how: howDeath(S, l), n: l.sk, ref: { k: 'death', l } }));
    const byHit = new Map(); R.mech.filter(m => m.k === 'hit' || m.k === 'spl').forEach(m => { const g = byHit.get(m.n) || byHit.set(m.n, []).get(m.n); g.push(m); });
    byHit.forEach((L, n) => { if (R.live.some(l => l.sk === n && l.early)) return; add({ key: 'hit:' + n, cat: 'mech', score: 28 * L.length + Math.min(20, L.reduce((a, m) => a + (m.amt || 0), 0) / 20000), t: L[0].t, title: `「${n}」 ${L.length}번 맞음`, what: [`${L.map(m => U.mmss(m.t)).join(', ')} — ${L[0].k === 'spl' ? `다른 사람(${(L[0].car || []).join('·')})에게 찍힌 장판에 같이 휘말림` : (L[0].nk === 'tgt' || L[0].nk === 'carrier') && L[0].why ? L[0].why : '이 순간 나 포함 2명 이하만 맞은 공격 = 피할 수 있었던 공격'}`, L.some(m => m.amt) ? `받은 피해 합계 ${U.num(L.reduce((a, m) => a + (m.amt || 0), 0))}` : null].filter(Boolean), how: howCard(S, n), n, ref: { k: 'mech', m: L[0] } }); });
    const vul = R.mech.filter(m => m.k === 'vuln'); if (vul.length) add({ key: 'vuln', cat: 'mech', score: 18 * vul.length, t: vul[0].t, title: `실수 디버프 ${vul.length}번 (${[...new Set(vul.map(v => v.n))].slice(0, 2).join(' · ')})`, what: vul.slice(0, 4).map(v => `${U.mmss(v.t)} 「${v.n}」 ${sec(v.d)} 동안 붙어 있음`), how: ['디버프가 붙은 직전 기믹을 아래 「기믹·이동」에서 확인', '붙어 있는 동안 다음 공격에 더 아프니 그 사이 경감·힐을 먼저 요청'], ref: { k: 'vuln', m: vul[0] } });
    const tbNone = tbR.filter(r => r.st === 'none'); if (tbNone.length) add({ key: 'tb', cat: 'mit', score: 45 * tbNone.length, t: tbNone[0].t, title: `탱버 「${tbNone[0].n}」 생존기 없이 받음${tbNone.length > 1 ? ` (${tbNone.length}번)` : ''}`, what: tbNone.slice(0, 4).map(r => `${U.mmss(r.t)} 「${r.n}」 1회 ${U.num(r.avg)}${r.ready.length ? ` · 그때 쿨이 돌아와 있던 것: ${r.ready.join(' · ')}` : ''}`), how: tbNone[0].ready.length ? [`「${tbNone[0].n}」 시전 바가 뜨면 ${U.mmss(Math.max(0, tbNone[0].t - 6000))}~${U.mmss(Math.max(0, tbNone[0].t - 1000))} 사이에 「${tbNone[0].ready[0]}」`, '탱버는 매번 같은 시간에 옴 — 공략 노트 외생기 표의 탱버 줄을 미리 외우기'] : ['그때는 생존기 쿨이 다 돌고 있었음 → 앞쪽에서 생존기를 아무 데나 쓰지 말고 탱버 순서에 맞춰 아껴 두기'], n: tbNone[0].n, ref: { k: 'mit', r: tbNone[0] } });
    const raidNone = raidR.filter(r => r.st === 'none' && r.ready.length && !r.weak); if (raidNone.length) add({ key: 'mit', cat: 'mit', score: 16 * raidNone.length + raidNone.filter(r => r.dead.length).length * 30, t: raidNone[0].t, title: `${U.mmss(raidNone[0].t)} 「${raidNone[0].n}」 — 경감 안 씀${raidNone.length > 1 ? ` 외 ${raidNone.length - 1}번` : ''}`, what: raidNone.slice(0, 4).map(r => `${U.mmss(r.t)} 「${r.n}」(1인 ${U.num(r.avg)}) — 파티에 경감 0개 · 내 「${r.ready.join('」「')}」 쿨 있었음${r.dead.length ? ` · 이때 ${r.dead.length}명 사망` : ''}`), how: raidNone.slice(0, 2).map(r => `${U.mmss(Math.max(0, r.t - 8000))}~${U.mmss(Math.max(0, r.t - 1000))} 사이에 「${r.ready[0]}」`), n: raidNone[0].n, ref: { k: 'mit', r: raidNone[0] } });
    const ws = wasted.filter(w => (kinds.get(w.n) || {}).type !== 'self' || role === 'T'); if (ws.length >= 1) add({ key: 'mitw', cat: 'mit', score: 9 * ws.length, t: ws[0].t, title: `경감 ${ws.length}번을 허공에 씀`, what: ws.slice(0, 4).map(w => `${U.mmss(w.t)} 「${w.n}」 — 켜진 동안 큰 공격 없음${w.next ? ` (다음 큰 공격 ${U.mmss(w.next.t)} 「${w.next.n}」)` : ''}`), how: ws[0].next ? [`「${ws[0].n}」${U.JO(ws[0].n, '은')} ${U.mmss(Math.max(0, ws[0].next.t - 8000))}~${U.mmss(Math.max(0, ws[0].next.t - 1000))} 사이로 미루기`] : ['경감은 쿨마다 돌리는 게 아니라 큰 공격 직전에'], ref: { k: 'mitw', w: ws[0] } });
    if (R.rot.combo.length) { const c0 = R.rot.combo[0]; add({ key: 'combo', cat: 'rot', score: 7 * R.rot.combo.length, t: c0.t, title: `콤보 ${R.rot.combo.length}번 끊김 — 「${nm(c0.g)}」 등`, what: R.rot.combo.slice(0, 3).map(c => comboLine(S, c)), how: ['콤보 중간에 원거리 기술·다른 콤보 첫 단계를 끼우면 끊김', '이동해야 하면 콤보 기술 대신 능력(oGCD)·원거리 기술은 콤보가 끝난 뒤로'], ref: { k: 'combo', c: c0 } }); }
    if (R.rot.idle > 4000 && R.rot.gaps.length) { const g0 = R.rot.gaps[0]; add({ key: 'gap', cat: 'rot', score: R.rot.idle / 1000 * 1.3, t: g0.t, title: `GCD ${sec(R.rot.idle)} 비움 → 약 ${Math.round(R.rot.idle / gcdMs)}번 덜 누름`, what: R.rot.gaps.slice(0, 3).map(g => `${U.mmss(g.t)} ${sec(g.d)} 공백 · ${g.be ? nm(g.be) : '-'} → ${g.af ? nm(g.af) : '-'}${g.during.length ? ` (그 사이 보스: ${g.during.join(', ')})` : ''}`), how: ['이동 기믹 때는 즉시 시전·원거리 GCD로 이어 가기', '장판이 끝나기 1초 전 미리 다음 자리로 걸어가 있기'], ref: { k: 'gap', g: g0 } }); }
    const wb = R.rot.burst.slice().sort((a, b) => b.bad - a.bad)[0]; if (wb && wb.bad >= 3) add({ key: 'burst', cat: 'rot', score: wb.bad * 6, t: wb.s, title: `${U.mmss(wb.s)} 버스트 — ${wb.miss.length ? `「${nm(wb.miss[0].g)}」 빠짐` : `GCD ${wb.got}/${wb.want}번`}`, what: [wb.miss.length ? wb.miss.map(m => `「${nm(m.g)}」${U.JO(nm(m.g), '을')} 이 구간 밖 ${U.mmss(m.at)}에 씀 (${m.at < wb.s ? `${sec(wb.s - m.at)} 일찍` : `${sec(m.at - wb.s)} 늦게`})`).join(' · ') : null, `시너지 20초 동안 GCD ${wb.got} / ${wb.want}번`].filter(Boolean), how: ['파티 시너지가 켜지는 순간 → 내 버스트 버프 → 큰 기술 순서로 20초 안에 몰기', '쿨이 몇 초 남았으면 시너지까지 기다렸다 같이'], ref: { k: 'burst', b: wb } });
    if (R.rot.intr.length >= 3) add({ key: 'int', cat: 'rot', score: 3 * R.rot.intr.length, t: R.rot.intr[0].t, title: `시전 ${R.rot.intr.length}번 끊김`, what: R.rot.intr.slice(0, 4).map(x => `${U.mmss(x.t)} 「${nm(x.g)}」 시전하다 끊김 (약 ${sec(x.lost)} 손해)`), how: ['장판이 깔릴 걸 알면 시전 기술 대신 즉시 시전 기술로', '움직이기 직전엔 시전 시작하지 않기'] });
    (R.rot.cdl || []).filter(c => c.lost >= 1 && (c.burst || c.lost >= 2)).forEach(c => add({ key: 'cd:' + c.g, cat: 'rot', score: 9 * c.lost + (c.burst ? 6 : 0) + Math.min(10, c.idle / 15000), t: c.worst ? c.worst[0] : c.times[0] || 0, title: `「${nm(c.g)}」 쿨 놀림 → ${c.lost}번 덜 씀`, what: [`쓸 수 있던 ${c.max}번 중 ${c.uses}번 (쿨 ${c.cd}초)`, `쿨이 돌아왔는데 안 누른 시간 총 ${sec(c.idle)}`, c.worst ? `제일 오래 놀린 때: ${U.mmss(c.worst[0])}~${U.mmss(c.worst[1])} (${sec(c.worst[1] - c.worst[0])})` : null].filter(Boolean), how: [c.burst ? '2분(시너지) 기술이면 시너지 켜질 때 바로 — 쿨 돌아왔는데 시너지가 멀면(20초 넘게) 그냥 먼저 쓰기' : '쿨 돌아오면 바로 누르기 — 아껴 두면 한 판에 쓸 횟수가 줄어듦', '쿨 확인이 어려우면 핫바 해당 칸 크기를 키우거나 쿨 끝 알림(소리) 켜기'], ref: { k: 'cd', c } }));
    if (role === 'H' && A.heal && A.heal.over > 0.4) add({ key: 'oh', cat: 'rot', score: (A.heal.over - 0.3) * 90, t: 0, title: `오버힐 ${U.pct(A.heal.over, 0)}`, what: A.heal.rows.filter(r => r.total + r.over > 0).sort((a, b) => b.over - a.over).slice(0, 3).map(r => `「${r.name}」 오버힐 ${U.pct(r.over / (r.total + r.over), 0)}`), how: ['HP가 70% 넘으면 GCD 힐 대신 공격 마법', '큰 공격 직후에 능력 힐 → 모자라면 그때 GCD 힐'] });
    if (A.posi && A.posi.bad && A.posi.bad.length >= 3) add({ key: 'posi', cat: 'rot', score: 4 * A.posi.bad.length, t: A.posi.bad[0].a.t, title: `방향 기술 ${A.posi.bad.length}번 실패`, what: A.posi.bad.slice(0, 3).map(r => `${U.mmss(r.a.t)} 「${nm(r.a.g)}」 — ${r.need === 'r' ? '후방' : '측면'} 기술을 ${r.side === 'r' ? '후방' : r.side === 'f' ? '측면' : '정면'}에서`), how: ['방향 기술 한 GCD 전에 미리 자리 잡기', '기믹 때문에 못 가면 진북'], ref: { k: 'posi', P: A.posi } });
    H.sort((a, b) => b.score - a.score);
    const seen = new Set(); R.top = H.filter(h => { if (seen.has(h.key)) return false; seen.add(h.key); return true; }).slice(0, 3);

    /* ---------- 등급 ---------- */
    const part = k => { const p = S.SC && S.SC.parts.find(x => x.k === k); return p ? p.v : null; };
    const avg = a => { const v = a.filter(x => x != null); return v.length ? Math.round(v.reduce((x, y) => x + y, 0) / v.length) : null; };
    const mcv = S.SC && S.SC.mc != null ? S.SC.mc : null, earlyD = R.live.filter(l => l.early).length; // 새 점수(21-C): 기믹 = 사건별 감점, 생존 항목은 없어져서 사망 수로
    R.grade = { mech: mcv != null ? mcv : Math.max(0, 100 - 20 * (R.mech.filter(m => m.k !== 'carry').length)), mit: R.mit.score, rot: avg([part('GCD 적용'), part('딜사이클'), part('재사용 기술'), part('시너지 맞추기'), part('측후방')]), live: part('생존') != null ? part('생존') : earlyD ? Math.max(0, 100 - 35 * earlyD) : 100 };
    return R;
  }

  /* ---------- 설명 문장 ---------- */
  function howCard(S, n) {
    const L = window.JamNoteLink, r = L && L.raidOf(U.zoneOf(S)), f = r && L.cardOf(r, n);
    if (!f || !f.card) return ['이 기술은 공략 카드가 아직 없음 → 리플레이로 그 순간 장판 모양을 보고 안전 지대를 확인'];
    const all = (f.card.steps || []).map(txt).filter(Boolean), key = String(n || '').replace(/\s+/g, ''), hit = all.filter(x => x.replace(/\s+/g, '').includes(key));
    const st = (hit.length ? hit.concat(all.filter(x => !hit.includes(x) && all.indexOf(x) > all.indexOf(hit[hit.length - 1]))) : all).slice(0, 3);
    return (st.length ? st : [txt(f.card.cap || f.card.h)]).concat(f.card.tip ? ['💡 ' + txt(f.card.tip)] : []);
  }
  // 기믹 장 요점: 그 기술 줄 + 모자라면 같은 공략 카드의 나머지 줄
  function mHow(S, n, max) { const o = howCard(S, n).slice(0, max); if (o.length < max) { const f = bossOf(S, n); ((f && f.card && f.card.steps) || []).map(txt).filter(Boolean).forEach(x => { if (o.length < max && !o.includes(x)) o.push(x); }); } return o; }
  function howDeath(S, l) {
    const c = l.x.cat;
    if (c === 'mech') return (l.x.sp ? [`「${l.x.sp.n}」 대상(${l.x.sp.car.join('·')})이 생기면 그 사람 곁을 바로 비우기 — 대상자는 무리 밖으로`] : []).concat(howCard(S, l.sk)).slice(0, 4);
    if (c === 'tank') return l.ready.length ? [`그때 「${l.ready.join('」「')}」 쿨이 돌아와 있었음 → 탱버 1~5초 전에 하나 켜기`] : ['생존기가 모두 쿨이었음 → 앞쪽 생존기를 탱버 순서에 맞춰 아끼기'];
    if (c === 'mit') return [l.ready.length ? `내 「${l.ready.join('」「')}」 쿨이 있었음 → 이 공격 직전에` : '파티 경감이 비어 있던 공격 — 공략 노트 외생기 표에서 이 공격 담당 확인', '전체 공격 전엔 HP를 가득 채워 두기'];
    if (c === 'heal') return [`맞기 전 HP ${l.x.hpB != null ? Math.round(l.x.hpB) + '%' : '부족'} — 앞 공격 뒤 회복이 늦었음`, l.ready.length ? `스스로 「${l.ready[0]}」${U.JO(l.ready[0], '으로')} 버티기` : '자힐·포션으로 직접 채우기'];
    if (c === 'burst') return ['연달아 맞는 구간 — 첫 대에 경감, 둘째 대 전에 힐', '맞은 순서는 위 「무슨 일」 참고'];
    // 분류가 안 된 사망: 아는 것(맞은 인원·맞기 전 HP·공략 카드)으로 제안을 만듦
    const o = [], n = l.x.n, hp = l.x.hpB, card = howCard(S, l.sk), noCard = /공략 카드가 아직 없음/.test(card[0]);
    if (hp != null && hp >= 85) o.push(`HP ${Math.round(hp)}%에서 한 번에 쓰러짐 → 경감으로 버틸 공격이 아님, 자리를 피해야 함`);
    else if (hp == null) o.push('맞기 직전 피해 기록 없이 바로 쓰러짐 → 한 방짜리(즉사) 기믹일 가능성이 큼, 피하는 자리를 외우기');
    if (n != null && n <= 2) o.push(`이 공격은 ${n === 1 ? '나 혼자' : '2명만'} 맞음 → 나머지 파티원이 선 자리가 안전 지대 (리플레이에서 다른 사람들 자리 확인)`);
    else if (n != null && n >= 3) o.push(`${n}명이 같이 맞음 → 공대 전체가 피하는 위치를 놓친 것, 이 기술 시간에 모일 자리를 공대에서 다시 정하기`);
    { const k = String(l.sk || '').replace(/\s+/g, ''), own = card.filter(x => x.replace(/\s+/g, '').includes(k)); o.push(...(noCard ? card : (own.length ? own : card).slice(0, 2))); }
    return o.length ? o.slice(0, 4) : ['리플레이로 쓰러지기 직전 5초를 다시 보기'];
  }
  function comboLine(S, c) {
    const nm = g => U.abName(S, g), ch = c.chain.map(g => `「${nm(g)}」`).join(' → ');
    if (c.late) return `${U.mmss(c.t)} 「${nm(c.g)}」 — 앞 단계 뒤 30초가 넘어 콤보가 풀림 (${ch})`;
    if (c.inter.length && c.missing.length === 0) return `${U.mmss(c.t)} 「${nm(c.g)}」 — ${ch} 사이에 「${nm(c.inter[0].g)}」${U.JO(nm(c.inter[0].g), '을')} 끼워서 끊김`;
    if (c.missing.length) return `${U.mmss(c.t)} 「${nm(c.g)}」 썼는데, ${ch} 콤보에서 ${c.missing.map(g => `「${nm(g)}」`).join('·')}${U.JO(nm(c.missing[c.missing.length - 1]), '을')} 놓침${c.inter.length ? ` (대신 「${nm(c.inter[0].g)}」)` : ''}`;
    return `${U.mmss(c.t)} 「${nm(c.g)}」 — 앞 단계 없이 사용 (${ch})`;
  }

  /* ================= 그리기 ================= */
  const ic = (S, g, sz, mark) => { const im = U.icon(S, g); return `<span class="tu-ic${mark ? ' ' + mark : ''}" style="--s:${sz || 30}px" title="${U.esc(U.abName(S, g))}"><b>${U.esc(U.abName(S, g).slice(0, 3))}</b>${im || ''}</span>`; };
  const rpBtn = (S, t) => S.opt.replay && S.opt.replay.pos && Object.keys(S.opt.replay.pos).length ? `<button type="button" class="tu-rp" data-rp="${Math.round(t)}">▶ 리플레이에서 보기</button>` : '';
  function strip(S, R) {
    const N = Math.max(1, Math.ceil(S.dur / 10000)), lv = new Array(N).fill(0), why = Array.from({ length: N }, () => []);
    const mark = (t, l, w) => { const i = Math.min(N - 1, Math.max(0, Math.floor(t / 10000))); lv[i] = Math.max(lv[i], l); why[i].push(w); };
    R.live.forEach(l => mark(l.t, 3, '사망 ' + l.sk));
    R.mech.forEach(m => mark(m.t, 3, m.k === 'vuln' ? '디버프 ' + m.n : '피격 ' + m.n));
    R.mit.rows.filter(r => r.st === 'none').forEach(r => mark(r.t, 2, '경감 없음 ' + r.n));
    R.rot.combo.forEach(c => mark(c.t, 2, '콤보 끊김'));
    R.rot.gaps.forEach(g => mark(g.t, 2, `GCD ${sec(g.d)} 공백`));
    R.rot.intr.forEach(x => mark(x.t, 1.5, '시전 끊김'));
    const deadR = R.live.map(l => [l.t, l.t + l.down]);
    for (let i = 0; i < N; i++) if (!lv[i] && deadR.some(d => d[0] <= i * 10000 + 2000 && d[1] >= (i + 1) * 10000 - 2000)) { lv[i] = -1; why[i].push('쓰러져 있음'); }
    const col = l => l < 0 ? '#b9b6c4' : l >= 3 ? '#e5484d' : l >= 2 ? '#f2b33d' : l >= 1.5 ? '#f6d27a' : '#4cc38a';
    return `<div class="tu-strip">${lv.map((l, i) => `<i data-rp="${i * 10000}" style="background:${col(l)}" title="${U.mmss(i * 10000)}~${U.mmss(Math.min(S.dur, (i + 1) * 10000))}${why[i].length ? '\n' + U.esc([...new Set(why[i])].slice(0, 4).join('\n')) : ' 문제 없음'}"></i>`).join('')}</div>
      <div class="tu-ru">${Array.from({ length: Math.floor(S.dur / 60000) + 1 }, (_, k) => `<span style="left:${(k * 60000 / S.dur * 100).toFixed(2)}%">${k}:00</span>`).join('')}</div>`;
  }
  function verdictOf(R) {
    const n = R.top.length, g = R.grade, worst = CATS.filter(c => g[c[0]] != null).sort((a, b) => g[a[0]] - g[b[0]])[0];
    return !n ? '크게 고칠 게 없는 판이에요. 아래 장에서 세부만 다듬어요.' : `${worst ? `제일 약한 건 ${worst[1].slice(2)}. ` : ''}1번 숙제(${R.top[0].title.replace(/^\d+:\d+\s*/, '')})부터 잡아요.`;
  }
  function cover(S, R) {
    const n = R.top.length, g = R.grade, worst = CATS.filter(c => g[c[0]] != null).sort((a, b) => g[a[0]] - g[b[0]])[0];
    const verdict = verdictOf(R);
    return `<section class="tu-cover"><div class="tu-big"><b>${n}</b><span>고치면 되는 것</span></div>
      <div class="tu-grades">${CATS.map(c => `<div class="tu-g">${g[c[0]] != null && g[c[0]] >= 90 ? jst('참 잘했어요', '', 'xs') : ''}<span>${c[1].slice(2)}</span><b style="color:${GC(g[c[0]])}">${GRADE(g[c[0]])}</b><small>${g[c[0]] == null ? '볼 것 없음' : g[c[0]] + '점'}</small></div>`).join('')}</div>
      <p class="tu-verdict">${U.esc(verdict)}</p>
      <div class="tu-stripw"><div class="meta" style="margin:0 0 4px">10초 칸 · 빨강 = 사망·피격 · 노랑 = 경감 비움·콤보 끊김·공백 · 회색 = 쓰러져 있음 · 칸을 누르면 그 시점 리플레이</div>${strip(S, R)}</div></section>`;
  }
  function hwCards(S, R) {
    if (!R.top.length) return `<section><h3>숙제</h3>${okLine('이번 판 숙제 없음')}</section>`;
    return `<section><h3>숙제 TOP${R.top.length} <small>클리어에 영향이 큰 순서 · 사망 > 피할 수 있던 피격 > 탱버·경감 > 딜사이클</small></h3><div class="tu-hw">${R.top.map((h, i) => `<article class="tu-card" style="--c:${CATN[h.cat][2]}">
      <div class="tu-num">${i + 1}</div><div class="tu-cb"><span class="tu-chip">${CATN[h.cat][1]}</span><h4>${U.esc(h.title)}</h4>
      <div class="tu-wh"><b>무슨 일</b><ul>${h.what.flatMap(w => String(w).length > 46 ? ptsOf(w, 5) : [w]).map(w => `<li>${U.esc(w)}</li>`).join('')}</ul></div>
      <div class="tu-how"><b>이렇게</b><ol>${h.how.map(w => `<li>${U.esc(w)}</li>`).join('')}</ol></div>
      <div class="tu-act">${h.t != null ? rpBtn(S, h.t) : ''}${h.n ? U.nl(S, h.n) : ''}</div></div></article>`).join('')}</div></section>`;
  }

  /* ---------- 미니 지도 ---------- */
  function rpD(S) {
    if (S._tuD !== undefined) return S._tuD;
    try { S._tuD = S.opt.replay && window.JamReplay && window.JamReplay.prep ? window.JamReplay.prep(S.opt.replay) : null; } catch (e) { S._tuD = null; }
    return S._tuD;
  }
  function posAt(P, t) { if (!P || !P.length) return null; let b = null; for (const q of P) { if (q[0] * 1000 > t) break; b = q; } return b || P[0]; }
  function miniMap(S, m, ex) {
    const D = rpD(S), RP = S.opt.replay; if (!D || !RP) return null;
    const aid = RP._num2act ? RP._num2act[S.target] : S.target, P = D.pos[aid] || D.pos[String(aid)]; if (!P || !P.length) return null;
    const toN = q => [(q[1] - D.cx) / D.R * 100, (q[2] - D.cy) / D.R * 100];
    const path = P.filter(q => q[0] * 1000 >= m.t - 6000 && q[0] * 1000 <= m.t + 300).map(toN), hp = posAt(P, m.t); if (!hp) return null;
    const here = toN(hp), bp = D.boss && posAt(D.pos[D.boss.id], m.t), boss = bp ? toN(bp) : null;
    const slot = (D.PL.find(p => String(p.id) === String(aid)) || {})._slot;
    const gh = window.JamReplay.ghost ? window.JamReplay.ghost(U.zoneOf(S), m.n) : null;
    const ans = gh && slot && gh.roles[slot] ? gh.roles[slot] : null;
    const p2 = posAt(P, m.t - 2000), moved = p2 ? Math.hypot(hp[1] - p2[1], hp[2] - p2[2]) : 0;
    const zone = gh ? gh.zones.find(z => z.z === 'c' && z.c && Math.hypot(here[0] - z.c[0], here[1] - z.c[1]) <= (z.r || 10)) : null;
    const cid = 'tuc' + Math.round(m.t) + (m.k || '');
    let svg = `<svg viewBox="-112 -112 224 224" class="tu-map" role="img" aria-label="${U.esc(m.n)} 순간 내 위치"><defs><clipPath id="${cid}"><circle r="100"/></clipPath></defs><circle r="100" fill="var(--tu-floor)" stroke="currentColor" stroke-opacity=".25"/><line x1="0" y1="-100" x2="0" y2="100" stroke="currentColor" stroke-opacity=".06"/><line x1="-100" y1="0" x2="100" y2="0" stroke="currentColor" stroke-opacity=".06"/><text x="0" y="-103" text-anchor="middle" font-size="11" font-weight="800" fill="currentColor" opacity=".6">N</text>`;
    svg += `<g clip-path="url(#${cid})">`;
    if (gh) gh.zones.forEach(z => { const safe = /buf|safe|ok/.test(String(z.k || '')), c = safe ? '#2e9e55' : '#e5484d';
      if (z.z === 'c' && z.c) svg += `<circle cx="${z.c[0]}" cy="${z.c[1]}" r="${z.r || 10}" fill="${c}" fill-opacity=".18" stroke="${c}" stroke-opacity=".5"/>`;
      else if (z.z === 'donut' && z.c) svg += `<path d="M${z.c[0] + (z.r2 || 100)} ${z.c[1]}a${z.r2 || 100} ${z.r2 || 100} 0 1 0 0.01 0zM${z.c[0] + (z.r1 || 0)} ${z.c[1]}a${z.r1 || 0} ${z.r1 || 0} 0 1 1 -0.01 0z" fill="${c}" fill-opacity=".16" fill-rule="evenodd"/>`;
      else if (z.z === 'cone' && z.c) { const w = (z.w || 90) * Math.PI / 180, d = ((z.dir || 0) - 90) * Math.PI / 180, L = z.len || 100, a1 = [z.c[0] + Math.cos(d - w / 2) * L, z.c[1] + Math.sin(d - w / 2) * L], a2 = [z.c[0] + Math.cos(d + w / 2) * L, z.c[1] + Math.sin(d + w / 2) * L]; svg += `<path d="M${z.c[0]} ${z.c[1]}L${a1[0]} ${a1[1]}A${L} ${L} 0 ${w > Math.PI ? 1 : 0} 1 ${a2[0]} ${a2[1]}Z" fill="${c}" fill-opacity=".16"/>`; }
      else if (z.z === 'band' && z.a && z.b) { const L = Math.hypot(z.b[0] - z.a[0], z.b[1] - z.a[1]) || 1, nx = -(z.b[1] - z.a[1]) / L * (z.w || 10) / 2, ny = (z.b[0] - z.a[0]) / L * (z.w || 10) / 2; svg += `<path d="M${z.a[0] + nx} ${z.a[1] + ny}L${z.b[0] + nx} ${z.b[1] + ny}L${z.b[0] - nx} ${z.b[1] - ny}L${z.a[0] - nx} ${z.a[1] - ny}Z" fill="${c}" fill-opacity=".16"/>`; } });
    svg += '</g>';
    if (gh) Object.entries(gh.roles).forEach(([r, q]) => { const mine = r === slot; svg += `<circle cx="${q[0]}" cy="${q[1]}" r="${mine ? 12 : 8}" fill="${mine ? '#2e9e55' : 'none'}" fill-opacity="${mine ? .22 : 0}" stroke="${mine ? '#1f8a55' : 'currentColor'}" stroke-opacity="${mine ? 1 : .3}" stroke-width="${mine ? 2.2 : 1}" stroke-dasharray="3 3"/><text x="${q[0]}" y="${q[1] + 3.5}" text-anchor="middle" font-size="${mine ? 11 : 8.5}" font-weight="800" fill="${mine ? '#1f8a55' : 'currentColor'}" opacity="${mine ? 1 : .55}">${r}</text>`; });
    if (boss) svg += `<circle cx="${boss[0]}" cy="${boss[1]}" r="6" fill="#4a3f6b"/><text x="${boss[0]}" y="${boss[1] - 9}" text-anchor="middle" font-size="8" fill="currentColor" opacity=".7">보스</text>`;
    if (path.length > 1) svg += `<polyline points="${path.map(q => q.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="#7b4fd6" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".75"/><circle cx="${path[0][0]}" cy="${path[0][1]}" r="2.6" fill="#7b4fd6"/>`;
    if (ans) svg += `<line x1="${here[0]}" y1="${here[1]}" x2="${ans[0]}" y2="${ans[1]}" stroke="#1f8a55" stroke-width="1.6" stroke-dasharray="4 3" marker-end="url(#tuArr)"/>`;
    svg += `<defs><marker id="tuArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1f8a55"/></marker></defs>${ex && ex.q ? `<g transform="translate(${ex.q[0].toFixed(1)} ${ex.q[1].toFixed(1)})"><circle r="7.5" fill="#2f7bf0" stroke="#fff" stroke-width="1.6"/><text y="2.8" text-anchor="middle" font-size="7.5" font-weight="900" fill="#fff">${U.esc(ex.lab || '')}</text></g>` : ''}<g transform="translate(${here[0]} ${here[1]})"><circle r="7.5" fill="#e5484d"/><path d="M-3.5 -3.5L3.5 3.5M3.5 -3.5L-3.5 3.5" stroke="#fff" stroke-width="2"/></g></svg>`;
    const m2 = v => (v * D.R / 100), dc = Math.hypot(here[0], here[1]);
    const lines = [`맞은 자리: 판 ${dc < 12 ? '한가운데' : `중앙에서 ${dirOf(here[0], here[1])}쪽 ${Math.round(m2(dc))}m`}${boss ? ` · 보스와 ${Math.round(m2(Math.hypot(here[0] - boss[0], here[1] - boss[1])))}m` : ''}`,
      moved < 1 ? '맞기 직전 2초 동안 거의 안 움직임 → 장판을 못 봤거나 자리를 몰랐음' : moved < 4 ? `맞기 직전 2초 동안 ${moved.toFixed(1)}m 움직임 → 피하기 시작이 늦었음` : `맞기 직전 2초 동안 ${moved.toFixed(0)}m 달림 → 방향을 잘못 잡았거나 한 박자 늦음`];
    if (ans) lines.push(`공략상 내 자리(${slot}): ${Math.hypot(ans[0], ans[1]) < 12 ? '한가운데' : `${dirOf(ans[0], ans[1])}쪽`} · 거기까지 ${Math.round(m2(Math.hypot(ans[0] - here[0], ans[1] - here[1])))}m 떨어져 있었음`);
    else if (zone && !/buf|safe|ok/.test(String(zone.k || ''))) lines.push('공략 카드의 위험 지대(빨강) 안에 서 있었음');
    else if (!gh) lines.push('이 기술은 공략 카드에 자리 정보가 없음 — 보라 선(내 6초 이동 경로)만 참고');
    return { svg, lines, card: gh && gh.title, ans: !!ans };
  }

  /* ---------- 잘한 판이랑 나란히 ----------
   * 같은 릴(그날 같은 레이드 트라이)에서 이 사람이 제일 잘한 판을 찾아 점수·사망·피격·GCD·시너지를 나란히 비교.
   * 파티 피드백 탭이 쓰는 한 판 요약(digest)을 그대로 재사용(브라우저에 저장돼 있으면 바로 나옴). */
  const nmK = x => String(x || '').replace(/'$/, '').trim().toLowerCase();
  function cmpNeed(S) { const L = S.opt.ril && S.opt.ril.list; return !!(L && L.length > 1 && window.JamFB && window.JamFB._load && window.JamFight && window.JamFight.fbApi); }
  function cmpOcc(sum, n) { // 같은 이름 보스 기술이 터진 순간들(2초 안 연타는 한 번으로)
    const ts = (sum.bossCasts || []).filter(c => c[1] === n && c[2] !== 'begin').map(c => c[0]).sort((a, b) => a - b), o = [];
    ts.forEach(t => { if (!o.length || t - o[o.length - 1] > 2000) o.push(t); }); return o;
  }
  function cmpLoad(S) {
    if (!cmpNeed(S)) return null;
    const me = (S.players || []).find(p => p.id === S.target); if (!me) return null;
    const key = S.code + '|' + S.target; if (S._tuCmp && S._tuCmp.key === key) return S._tuCmp.p;
    const C = S._tuCmp = { key, st: 'load' };
    C.p = (async () => {
      try {
        const F = await window.JamFB._load(S, window.JamFight.fbApi), nm = nmK(me.name), L = S.opt.ril.list;
        const rows = F.D.map(d => ({ d, p: (d.players || []).find(q => nmK(q.name) === nm), it: L.find(x => x.id === d.id) })).filter(x => x.p);
        const cur = rows.find(x => x.d.id === S.code); if (!cur) { C.st = 'none'; return C; }
        const others = rows.filter(x => x !== cur), minD = Math.max(90000, cur.d.dur * .5);
        let pool = others.filter(x => x.d.dur >= minD); if (!pool.length) pool = others.filter(x => x.d.dur >= 60000); if (!pool.length) { C.st = 'none'; C.n = rows.length; return C; }
        pool.sort((a, b) => b.p.score - a.p.score || b.d.dur - a.d.dur);
        Object.assign(C, { cur, best: pool[0], top: cur.p.score >= pool[0].p.score, n: rows.length, rank: 1 + rows.filter(x => x.p.score > cur.p.score).length, st: 'ok' });
        // 숙제 기믹 장면에서 잘한 판의 내 자리 (같은 기술의 같은 번째 순간)
        C.pos = {};
        try {
          const R = S._tuR, ms = R ? R.mech.filter(m => m.k !== 'vuln').filter((m, i, a) => a.findIndex(y => y.n === m.n) === i).slice(0, 3) : [];
          if (ms.length && window.JamLive && C.best.it) {
            const bs = await window.JamLive.getSum(C.best.it.id, C.best.it.m), bD = window.JamReplay.prep(bs), bp = (bs.players || []).find(q => nmK(q.name) === nm);
            const cp = ((S.opt.replay || {}).players || []).find(q => nmK(q.name) === nm);
            if (bD && bp) ms.forEach(m => {
              const oc = cmpOcc(S.opt.replay || {}, m.n), bo = cmpOcc(bs, m.n), hits = pl => { const x = ((pl && pl.taken) || []).find(y => y.n === m.n); return x ? x.hits : 0; };
              let k = 0; oc.forEach((t, i) => { if (Math.abs(t - m.t) < Math.abs(oc[k] - m.t)) k = i; });
              const bt = bo.length ? bo[Math.min(k, bo.length - 1)] : null, P = bD.pos[bp.id] || bD.pos[String(bp.id)], q = bt != null && P ? posAt(P, bt) : null;
              const slot = (bD.PL.find(p => String(p.id) === String(bp.id)) || {})._slot, gh = window.JamReplay.ghost ? window.JamReplay.ghost(U.zoneOf(S), m.n) : null, ans = gh && slot && gh.roles[slot];
              const nq = q ? [(q[1] - bD.cx) / bD.R * 100, (q[2] - bD.cy) / bD.R * 100] : null;
              C.pos[m.n] = { m, nq, k: k + 1, reach: bo.length > k, hitB: hits(bp), hitC: hits(cp), dAns: nq && ans ? Math.round(Math.hypot(nq[0] - ans[0], nq[1] - ans[1]) / 100 * bD.R) : null };
            });
          }
        } catch (e) { console.error('[tu] cmp pos', e); }
      } catch (e) { console.error('[tu] cmp', e); C.st = 'err'; C.err = e.message; }
      return C;
    })();
    return C.p;
  }
  const PARTW = { 'GCD 적용': (c, b) => `잘한 판에선 GCD를 쉬지 않고 ${Math.round(b.up * 100)}% 굴렸음 (이번 ${Math.round(c.up * 100)}%) — 움직일 때도 손을 안 멈춘 게 차이`,
    '재사용 기술': () => '잘한 판에선 쿨기를 더 자주 돌렸음 — 「쿨기 놀린 시간」 줄이기', '기믹 처리': (c, b) => `잘한 판에선 나만 맞은 피격·실수 ${b.mist}번 (이번 ${c.mist}번) — 아래 지도에서 그때 자리 비교`,
    '딜사이클': () => '잘한 판에선 콤보·기술 순서가 덜 꼬였음', '생존': (c, b) => b.deaths ? `잘한 판에선 ${b.deaths}번만 쓰러짐 (이번 ${c.deaths}번)` : `잘한 판에선 한 번도 안 쓰러짐 (이번 ${c.deaths}번)`,
    '시너지 맞추기': (c, b) => `잘한 판에선 시너지 ${b.syn}번 중 ${b.synOk}번을 4초 안에 맞춤 (이번 ${c.syn}번 중 ${c.synOk}번)`, '오버힐': () => '잘한 판에선 오버힐이 적었음 — 꼭 필요한 만큼만', '도트 유지': () => '잘한 판에선 도트를 더 오래 유지함' };
  function cmpBody(S, C, pp) {
    if (!C) return '';
    if (C.st === 'load') { const F = S.fb; return `<p class="tu-cmpw">오늘 다른 트라이 불러오는 중…${F && F.n ? ` (${F.k} / ${F.n})` : ''}</p>`; }
    if (C.st === 'err') return `<p class="tu-cmpw">다른 트라이를 못 불러옴 (${U.esc(C.err || '')})</p>`;
    if (C.st !== 'ok') return `<p class="tu-cmpw">비교할 만큼 길게 간 다른 트라이가 없음${C.n ? ` (이 사람이 나온 판 ${C.n}개)` : ''}.</p>`;
    const c = C.cur.p, b = C.best.p, cn = C.cur.it ? C.cur.it.n : '이번', bn = C.best.it ? C.best.it.n : '?', tag = (it, d) => `${it && it.n ? it.n + '트' : ''} · ${d.kill ? '클리어' : d.pct != null ? '보스 ' + Math.round(d.pct) + '%에서 전멸' : '전멸'} · ${U.mmss ? U.mmss(d.dur) : sec(d.dur)}`;
    const R = [['점수', c.score, b.score, 1, v => v], ['쓰러짐', c.deaths, b.deaths, -1, v => v + '번'], ['나만 맞은 피격·실수 디버프', c.mist, b.mist, -1, v => v + '번'], ['GCD 쉬지 않음', c.up, b.up, 1, v => Math.round(v * 100) + '%']];
    if (c.syn || b.syn) R.push(['시너지 4초 안에 맞춤', c.syn ? c.synOk / c.syn : 0, b.syn ? b.synOk / b.syn : 0, 1, v => Math.round(v * 100) + '%']);
    if (c.role === 'T' && (c.tb || b.tb)) R.push(['탱버 생존기 켜고 받음', c.tb ? c.tbOk / c.tb : 0, b.tb ? b.tbOk / b.tb : 0, 1, v => Math.round(v * 100) + '%']);
    if (c.dps != null && b.dps != null) R.push(['초당 딜', c.dps, b.dps, 1, v => U.num(Math.round(v))]);
    if (c.mv != null && b.mv != null) R.push(['1분에 움직인 거리', c.mv, b.mv, 0, v => Math.round(v) + 'm']);
    const lostG = Math.round(Math.max(0, b.up - c.up) * (S.A && S.A.abc ? S.A.abc.effDur / S.A.abc.gcd : 0)), downS = Math.round(R0live(S) / 1000);
    const why = (k, x, y, cls) => { if (!cls) return k === '1분에 움직인 거리' ? (Math.abs(x - y) < Math.max(8, y * .15) ? '비슷' : x > y ? `${Math.round(x - y)}m 더 뛰어다님` : `${Math.round(y - x)}m 덜 움직임`) : '같음 ✓';
      const up = cls === 'up'; switch (k) {
        case '점수': { const lp = (c.parts || []).map(q => ({ k: q.k, g: ((b.parts || []).find(z => z.k === q.k) || q).v - q.v })).filter(q => (up ? -q.g : q.g) >= 5).sort((m, n) => (up ? m.g - n.g : n.g - m.g)).slice(0, 2).map(q => q.k); return `${up ? '+' : '−'}${Math.abs(x - y)}점${lp.length ? ` · ${lp.join('·')}에서 ${up ? '앞섬' : '깎임'}` : ''}`; }
        case '쓰러짐': return up ? `${y - x}번 덜 쓰러짐 ✓` : `${x - y}번 더 쓰러짐${downS ? ` → ${downS}초 동안 딜 0` : ''}`;
        case '나만 맞은 피격·실수 디버프': return up ? `${y - x}번 덜 맞음 ✓` : `${x - y}번 더 맞음 → 힐러 부담`;
        case 'GCD 쉬지 않음': return up ? `${Math.round((x - y) * 100)}%p 더 굴림 ✓` : `${Math.round((y - x) * 100)}%p 차이${lostG ? ` = GCD 약 ${lostG}번 덜 누름` : ''}`;
        case '초당 딜': return up ? `+${Math.round((x / y - 1) * 100)}% ✓` : `−${Math.round((1 - x / y) * 100)}%${c.deaths > b.deaths ? ' · 쓰러짐 영향 큼' : c.up < b.up ? ' · GCD 공백 영향' : ' · 버스트 정렬 확인'}`;
        default: return up ? `이번이 ${f0(k, x, y)} 나음 ✓` : `잘한 판이 ${f0(k, x, y)} 나음`; } };
    const f0 = (k, x, y) => Math.round(Math.abs(x - y) * 100) + '%p';
    const row = ([k, x, y, dir, f]) => { const d = (x - y) * dir, cls = !dir || Math.abs(x - y) < 1e-9 ? '' : d > 0 ? 'up' : 'dn'; return `<tr class="${cls}"><th>${k}</th><td>${f(x)}</td><td>${f(y)}</td><td class="ar">${U.esc(why(k, x, y, cls))}</td></tr>`; };
    const bp = new Map((b.parts || []).map(x => [x.k, x.v])), gaps = (c.parts || []).map(x => ({ k: x.k, g: (bp.get(x.k) ?? x.v) - x.v })).filter(x => x.g >= 10 && PARTW[x.k]).sort((x, y) => y.g - x.g).slice(0, 3);
    const head = C.top ? `<div class="tu-cmph top">${jst('참 잘했어요', '오늘 최고!', pp ? 'big' : 'sm')}<p><b>이 판이 오늘 ${C.n}판 중 제일 잘한 판!</b><span>아래는 그다음으로 잘한 ${bn}트와 비교 — 이번 판의 좋았던 점을 기억해 두기</span></p></div>`
      : `<div class="tu-cmph"><p><b>오늘 ${C.n}판 중 이 판은 ${C.rank}등</b><span>제일 잘한 판은 ${bn}트 (${b.score}점 ${b.grade}) — 그때처럼만 하면 됨</span></p></div>`;
    const tbl = `<table class="tu-cmpt"><thead><tr><th></th><th>이번 판<small>${tag(C.cur.it, C.cur.d)}</small></th><th>${C.top ? '다음으로 잘한 판' : '잘한 판'}<small>${tag(C.best.it, C.best.d)}</small></th><th></th></tr></thead><tbody>${R.map(row).join('')}</tbody></table>`;
    const diff = C.top ? '' : gaps.length ? `<div class="tu-cmpd"><b>잘한 판에서 다르게 한 것</b><ol>${gaps.map(x => `<li>${PARTW[x.k](c, b)}</li>`).join('')}</ol></div>` : `<div class="tu-cmpd"><b>잘한 판과 차이</b><p>분야별로 크게 다른 건 없음 — 잘한 판 수준 거의 그대로. 쓰러짐·피격만 줄이면 됨</p></div>`;
    const maps = Object.values(C.pos || {}).slice(0, pp ? 1 : 3).map(o => { const mm = miniMap(S, o.m, o.nq ? { q: o.nq, lab: bn } : null); if (!mm) return ''; return `<div class="tu-cmpm">${mm.svg}<p><b>「${U.esc(o.m.n)}」 ${o.k}번째</b>${!o.reach ? (C.top ? '비교 판' : '잘한 판') + '은 이 순간까지 못 감' : o.nq ? `<span><i class="x">✕</i> 이번 판 맞은 자리 · <i class="o">${U.esc(String(bn))}</i> ${C.top ? '비교 판' : '잘한 판'}(${U.esc(String(bn))}트)의 같은 순간 내 자리${o.dAns != null ? ` — 정답 자리와 ${o.dAns}m` : ''}</span>` : '잘한 판 위치 기록 없음'}<span>이 기술에 맞은 횟수: 이번 ${o.hitC}번 · ${C.top ? '비교 판' : '잘한 판'} ${o.hitB}번</span></p></div>`; }).join('');
    if (pp) return head + `<div class="tp-cmpg"><div>${tbl}${diff}</div>${maps ? `<div class="tu-cmpms">${maps}</div>` : ''}</div>`;
    return head + tbl + diff + (maps ? `<div class="tu-cmpms">${maps}</div>` : '');
  }
  const R0live = S => { const R = S._tuR; return R ? R.live.filter(l => l.early).reduce((a, l) => a + (l.down || 0), 0) : 0; };
  function cmpFill(S) {
    const el = S.el && S.el.querySelector('.tu-cmp .tu-cmpb'); if (!el || !S._tuCmp) return;
    el.innerHTML = cmpBody(S, S._tuCmp);
    // 다른 트라이를 다 불러왔으면 사망 TOP3를 「오늘 반복」까지 넣어서 다시 고름
    const dt = S.el.querySelector('.tu-dtop'); if (dt && S._tuCmp.st !== 'load' && S.fb && S.fb.D && S._tuR && !dt.dataset.fb) {
      const w = document.createElement('div'); w.innerHTML = chLive(S, S._tuR); const nd = w.querySelector('.tu-dtop'); if (!nd) return; nd.dataset.fb = '1'; dt.replaceWith(nd);
      nd.querySelectorAll('.tu-dpp').forEach(b => b.addEventListener('click', () => ppt(S, b.dataset.dk)));
      nd.querySelectorAll('[data-rp]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); if (window.JamFB && window.JamFB.popReplay && S.opt.replay) window.JamFB.popReplay(S.opt.replay, +b.dataset.rp, U.zoneOf(S)); }));
    }
  }
  /* ---------- 분야별 장 ---------- */
  // 확인 필요: 기술 성격을 몰라서(또는 애매해서) 실수로 단정하지 않은 피격 — 숙제·점수엔 안 들어감
  function mechQ(S, R) {
    const Q = R.mechQ || []; if (!Q.length) return '';
    const G = []; Q.forEach(m => { const g = G.find(x => x.n === m.n); if (g) g.L.push(m); else G.push({ n: m.n, L: [m] }); });
    return `<div class="tu-q"><b>🔎 같이 살펴볼 장면 <small>한 가지 실수로 단정하기 어려운 피격 · 자리와 타이밍을 함께 봐요 · 점수엔 안 들어감</small></b><ul>${G.map(g => `<li>「${U.esc(g.n)}」 ${g.L.map(m => `<button type="button" class="tpl" data-rpt="${Math.max(0, m.t - 3000)}">▶ ${U.mmss(m.t)}</button>`).join(' ')} <span class="meta">— ${U.esc(g.L[0].why || '')}</span></li>`).join('')}</ul></div>`;
  }
  function chMech(S, R) {
    if (!R.mech.length) return okLine('피할 수 있던 피격·실수 디버프 없음') + mechQ(S, R);
    const groups = []; R.mech.forEach(m => { const g = groups.find(x => x.n === m.n && x.k === m.k); if (g) g.L.push(m); else groups.push({ n: m.n, k: m.k, L: [m] }); });
    return groups.map(g => {
      const head = g.k === 'vuln' ? `실수 디버프 「${g.n}」` : g.k === 'spl' ? `「${g.n}」 휘말림` : g.k === 'carry' ? `내 「${g.n}」에 남을 끌어들임` : `「${g.n}」 피격`;
      const how = g.k === 'carry' ? ['내게 찍힌 장판은 바로 무리에서 빠져서 받기'] : howCard(S, g.n);
      return `<div class="tu-ev"><h4>${U.esc(head)} <span class="meta">${g.L.length}번 · ${g.L.map(m => U.mmss(m.t)).join(', ')}</span>${g.k !== 'vuln' ? U.nl(S, g.n) : ''}</h4>
        ${g.L.slice(0, 3).map(m => { const mm = g.k === 'vuln' ? null : miniMap(S, m);
          return `<div class="tu-evr">${mm ? `<div class="tu-mapw">${mm.svg}<small>● 빨강 X = 맞은 자리 · 보라 선 = 직전 6초 내 이동 · 초록 점선 = 공략 자리${mm.card ? ` (「${U.esc(txt(mm.card))}」 카드 기준)` : ''}</small></div>` : ''}
            <div class="tu-evt"><p class="tu-when"><b>${U.mmss(m.t)}</b> ${g.k === 'hit' ? `「${U.esc(m.n)}」에 맞음${m.amt ? ` — ${U.num(m.amt)}` : ''}${m.why ? '' : m.with > 1 ? ' (나 포함 2명)' : ' (나 혼자)'}` : g.k === 'spl' ? `${U.esc((m.car || []).join('·'))}에게 찍힌 「${U.esc(m.n)}」에 같이 맞음` : g.k === 'carry' ? `내 「${U.esc(m.n)}」에 ${U.esc((m.ex || []).join('·'))} 휘말림` : `「${U.esc(m.n)}」 ${sec(m.d)} 붙음`}</p>${g.k === 'hit' && m.why ? pts(m.why, 4) : ''}
            ${mm ? `<p class="tu-sub">내가 한 것</p><ul>${mm.lines.map(l => `<li>${U.esc(l)}</li>`).join('')}</ul>` : ''}
            ${m === g.L[0] ? `<p class="tu-sub">이렇게 해야 함</p><ol>${how.map(l => `<li>${U.esc(l)}</li>`).join('')}</ol>` : ''}
            ${rpBtn(S, m.t)}</div></div>`; }).join('')}</div>`;
    }).join('') + mechQ(S, R);
  }
  function chMit(S, R) {
    const M = R.mit; if (!M.rows.length && !M.MK.length) return '<p class="empty">이 판엔 큰 공격도, 쓴 경감기도 없음</p>';
    const st = r => r.st === 'mine' ? '<b class="ok">✔ 내가 막음</b>' : r.st === 'party' ? '<b class="mid">○ 파티가 막음</b>' : '<b class="no">✘ 아무도 안 막음</b>';
    const kit = M.MK.filter(k => k.type !== 'heal1' || R.role === 'H');
    return `<div class="tu-mits"><div class="tu-big2"><b style="color:${GC(M.score)}">${M.score == null ? '-' : M.score}</b><span>외생기 점수</span></div>
      <div class="meta">${R.role === 'T' ? '탱버에 생존기 켰나 + ' : ''}전체 공격이 막혔나 + 내 경감이 큰 공격에 들어갔나(허공에 안 썼나)를 합친 점수 · 큰 공격 ${M.raidN}번${M.tbN ? ` · 내 탱버 ${M.tbN}번` : ''}</div></div>
      <p class="tu-sub">내 경감기 <span class="meta">(이 판에서 쓴 것 · 재사용 시간은 게임 데이터${kit.some(k => k.est) ? ', * = 이 판 사용 간격으로 추정' : ''})</span></p>
      <div class="tu-kit">${kit.length ? kit.map(k => `<span>${ic(S, k.g, 24)}<b>${U.esc(k.n)}</b> <small>${k.uses.length}번 · ${Math.round(k.cd / 1000)}초${k.est ? '*' : ''} · ${{ party: '파티 경감', en: '적 약화', self: '내 생존기', heal1: '한 명 보호' }[k.type]}</small></span>`).join('') : '<span class="meta">경감기를 한 번도 안 씀</span>'}${M.never.map(n => `<span class="no"><b>${U.esc(n)}</b> <small>한 번도 안 씀</small></span>`).join('')}</div>
      ${mitSug(S, R)}
      ${M.rows.length ? `<table class="tu-tab"><tr><th>시각</th><th>큰 공격</th><th>결과</th><th>켜져 있던 것</th><th>이랬어야</th></tr>${M.rows.map(r => `<tr class="tr-${r.st}"><td class="n">${U.mmss(r.t)}</td><td><b>${U.esc(r.n)}</b>${r.tb ? ' <span class="meta">탱버</span>' : ''}<div class="meta">1인 ${U.num(r.avg)}${r.weak ? ' · 약한 공격' : ''}${r.dead.length ? ` · <b style="color:#d6113f">${r.dead.length}명 사망</b>` : ''}</div></td><td>${st(r)}</td>
        <td>${r.mine.map(n => `<b>${U.esc(n)}</b>`).concat(r.others.map(U.esc)).join(' · ') || '-'}${r.raid && r.shield != null && R.role === 'H' ? `<div class="meta">보호막 ${Math.round(r.shield * 100)}%</div>` : ''}</td>
        <td>${r.st === 'none' && r.weak ? '<span class="meta">약한 공격 — 경감 안 써도 됨</span>' : r.st === 'none' ? (r.ready.length ? `${U.mmss(Math.max(0, r.t - 8000))}~${U.mmss(Math.max(0, r.t - 1000))} 사이 「${U.esc(r.ready[0])}」` : '<span class="meta">내 경감은 다 쿨 — 앞에서 아끼기</span>') : r.st === 'party' && r.ready.length && (r.dead.length || r.note === 'big') ? `세게 들어온 공격 → 「${U.esc(r.ready[0])}」 겹치기` : '<span class="meta">-</span>'}</td></tr>`).join('')}</table>` : ''}
      ${M.wasted.length ? `<p class="tu-sub">허공에 쓴 경감 ${M.wasted.length}번</p><ul>${M.wasted.map(w => `<li><b>${U.mmss(w.t)}</b> 「${U.esc(w.n)}」 — 켜져 있는 동안 큰 공격 없음${w.next ? ` → 다음 큰 공격 ${U.mmss(w.next.t)} 「${U.esc(w.next.n)}」 직전으로 미루기` : ''}</li>`).join('')}</ul>` : ''}
      <p class="meta">○ = 다른 사람 경감으로 막혔으니 내 탓은 아님. ✘ 줄에서 「이랬어야」가 비어 있으면 그때 내 경감은 모두 쿨이었다는 뜻. 공략 노트의 외생기 표(📖 공략 보기 → 페이즈 머리)와 같이 보면 담당이 보임.</p>`;
  }
  // 외생기 언제 썼으면 좋았나: 기술마다 전투 막대(회색 = 큰 공격, 금색 = 내가 쓴 때, 초록 = 이때 썼으면) + 순간별 이유
  function mitSug(S, R, pp) {
    const G = R.mit.sug || []; if (!G.length) return '';
    const D = Math.max(1, S.dur), x = t => (Math.max(0, Math.min(D, t)) / D * 100).toFixed(2) + '%', big = R.mit.rows.filter(r => r.raid);
    const MKn = n => R.mit.MK.find(k => k.n === n);
    return `<div class="tu-msg">${pp ? '' : '<p class="tu-sub">언제 썼으면 좋았나 <span class="meta">쓸 수 있었던(쿨이 돌아와 있던) 순간 중 파티가 제일 아프게 맞은 큰 공격 · 재사용 시간이 안 겹치게 골랐음</span></p>'}${G.slice(0, pp ? 2 : 4).map(g => { const k = MKn(g.n), dur = (k && k.dur) || (MITT[g.n] ? MITT[g.n][1] * 1000 : 15000);
      return `<div class="tu-msr"><p class="tu-msh"><b>「${U.esc(g.n)}」</b>${g.never ? '<span class="tu-chip" style="background:#d6113f">한 번도 안 씀</span>' : `<span class="meta">${g.uses}번 씀</span>`}<span class="meta">재사용 ${Math.round(g.cd / 1000)}초 · 효과 ${Math.round(dur / 1000)}초</span></p>
        <div class="tu-mbar">${big.map(r => `<i class="bg${r.weak ? ' wk' : ''}" style="left:${x(r.t)}" title="${U.mmss(r.t)} ${U.esc(r.n)}"></i>`).join('')}${(k ? k.uses : []).map(u => `<i class="us" style="left:${x(u)};width:${(dur / D * 100).toFixed(2)}%" title="${U.mmss(u)} 씀"></i>`).join('')}${g.at.map((a, i) => `<i class="go" style="left:${x(a.t - 4000)};width:${(Math.min(dur, 8000) / D * 100).toFixed(2)}%"></i><b class="gn" style="left:${x(a.t)}">${i + 1}</b>`).join('')}</div>
        <ol class="tu-mal">${g.at.map(a => `<li><b>${U.mmss(Math.max(0, a.t - 6000))}~${U.mmss(Math.max(0, a.t - 1000))}</b> 사이에 → <b>${U.mmss(a.t)} 「${U.esc(a.n)}」</b> <span class="tu-why">${U.esc(a.why)}</span><span class="meta">1인 평균 ${U.num(Math.round(a.avg))} · 켜져 있던 경감 ${a.on.length ? a.on.map(U.esc).join('·') : '없음'}</span></li>`).join('')}</ol></div>`; }).join('')}
      ${pp ? '' : '<p class="meta">막대: 회색 줄 = 큰 전체 공격 · 금색 = 내가 쓴 때(효과 시간만큼) · 초록 = 이때 썼으면 좋았을 자리</p>'}</div>`;
  }
  function chRot(S, R) {
    const nm = g => U.abName(S, g), X = R.rot, out = [];
    // 콤보
    out.push(`<h4>콤보 ${X.comboN ? `<span class="meta">${X.comboN - X.combo.length} / ${X.comboN}번 정상</span>` : ''}</h4>`);
    if (!X.combo.length) out.push(X.comboN ? okLine('콤보 끊긴 적 없음') : '<p class="meta">이 직업은 콤보 검사 대상이 아님</p>');
    X.combo.slice(0, 6).forEach(c => out.push(`<div class="tu-row"><p><b>${U.mmss(c.t)}</b> ${U.esc(comboLine(S, c).replace(/^\d+:\d+\s*/, ''))}</p>
      <div class="tu-seq"><span class="lb">내 순서</span>${c.before.map(q => ic(S, q.g, 30, c.inter.includes(q) ? 'bad' : c.chain.includes(q.g) ? 'okk' : '')).join('<i>›</i>')}<i>›</i>${ic(S, c.g, 30, 'bad2')}</div>
      <div class="tu-seq"><span class="lb">이렇게</span>${c.chain.map((g, i) => ic(S, g, 30, c.missing.includes(g) ? 'need' : '') + (i < c.chain.length - 1 ? '<i>›</i>' : '')).join('')}<span class="meta" style="margin-left:6px">${c.chain.length}단계를 이어서 · 사이에 다른 무기 기술 금지</span></div>${rpBtn(S, c.t)}</div>`));
    if (X.combo.length > 6) out.push(`<p class="meta">그 밖에 ${X.combo.length - 6}번 더: ${X.combo.slice(6).map(c => U.mmss(c.t)).join(', ')}</p>`);
    // 버스트
    const B = X.burst.slice().sort((a, b) => b.bad - a.bad).slice(0, 2).filter(b => b.bad > 0);
    out.push(`<h4>버스트 <span class="meta">시너지 구간 ${X.burst.length}번 중 아쉬운 ${B.length}번</span></h4>`);
    if (!X.burst.length) out.push('<p class="meta">파티 시너지·버스트 구간이 없는 판</p>');
    else if (!B.length) out.push(okLine('버스트 구간마다 큰 기술·GCD 다 채움'));
    const BIG = new Set(X.bigUsed);
    B.forEach(b => {
      const seq = b.seq.slice(0, 16), rec = seq.filter(a => U.BURST.has(a.g)).concat(b.miss.map(m => ({ g: m.g, add: 1 }))).concat(seq.filter(a => BIG.has(a.g) && !U.BURST.has(a.g))).concat(seq.filter(a => a.gcd && !BIG.has(a.g) && !U.BURST.has(a.g)).slice(0, Math.max(2, b.want - 3)));
      const dd = []; rec.forEach(a => { if (!dd.some(x => x.g === a.g && (BIG.has(a.g) || U.BURST.has(a.g)))) dd.push(a); });
      out.push(`<div class="tu-row"><p><b>${U.mmss(b.s)}~${U.mmss(b.e)}</b> GCD ${b.got} / ${b.want}번${b.miss.length ? ` · 빠진 큰 기술: ${b.miss.map(m => `「${U.esc(nm(m.g))}」(${U.mmss(m.at)}에 따로 씀)`).join(', ')}` : ''}</p>
        <div class="tu-seq"><span class="lb">내 순서</span>${seq.map(a => `<span class="tu-st">${ic(S, a.g, a.gcd ? 30 : 24, BIG.has(a.g) || U.BURST.has(a.g) ? 'gold' : '')}<small>+${Math.max(0, Math.round((a.t - b.s) / 1000))}</small></span>`).join('')}</div>
        <div class="tu-seq"><span class="lb">추천</span>${dd.map(a => ic(S, a.g, a.gcd === false ? 24 : 30, a.add ? 'need' : BIG.has(a.g) || U.BURST.has(a.g) ? 'gold' : '')).join('<i>›</i>')}<span class="meta" style="margin-left:6px">규칙: 내 버스트 버프 → 큰 기술 → 나머지 GCD · 초록 = 이 구간에 넣었어야 할 것</span></div>${rpBtn(S, b.s)}</div>`);
    });
    // 쿨기 놀린 시간
    const CL = X.cdl || [];
    if (CL.length) { const lost = CL.reduce((a, c) => a + c.lost, 0);
      out.push(`<h4>쿨기 놀린 시간 <span class="meta">큰 기술 ${CL.length}개 · ${lost ? `합쳐서 ${lost}번 덜 씀` : '덜 쓴 것 없음'} · 빨간 칸을 누르면 그 시점 리플레이</span></h4>`);
      if (!lost && CL.every(c => c.idle < 10000)) out.push(okLine('쿨 돌아오면 바로바로 씀'));
      out.push(cdBlock(S, R, false) + cdTips(S, R)); }
    // GCD 밀림·공백·시전 끊김
    out.push(`<h4>GCD 공백 <span class="meta">총 ${sec(R.rot.idle)} · 칠 수 없는 구간·쓰러져 있던 시간은 이미 뺌</span></h4>`);
    out.push(X.gaps.length ? `<ul>${X.gaps.slice(0, 6).map(g => `<li><b>${U.mmss(g.t)}</b> ${sec(g.d)} 비움 · ${g.be ? `「${U.esc(nm(g.be))}」` : '시작'} 다음 ${g.af ? `「${U.esc(nm(g.af))}」` : '-'}까지${g.during.length ? ` <span class="meta">(그 사이 보스: ${U.esc(g.during.join(', '))} → 이동하느라 멈춘 듯)</span>` : ''}</li>`).join('')}</ul>` : '<p class="meta">공백 없음 👍</p>');
    if (X.clip.length) out.push(`<h4>GCD 밀림 <span class="meta">GCD 사이에 능력 3개 이상</span></h4><ul>${X.clip.slice(0, 5).map(w => `<li><b>${U.mmss(w.t)}</b> ${w.g0 ? `「${U.esc(nm(w.g0))}」` : 'GCD'} 뒤에 ${w.og.map(g => `「${U.esc(nm(g))}」`).join(' ')} → 다음 GCD ${w.delay > 0 ? `${sec(w.delay)} 밀림` : ''} <span class="meta">한 GCD 사이엔 능력 2개까지</span></li>`).join('')}</ul>`);
    if (X.intr.length) out.push(`<h4>시전 끊김</h4><ul>${X.intr.slice(0, 5).map(x => `<li><b>${U.mmss(x.t)}</b> 「${U.esc(nm(x.g))}」 시전 중 움직여서 끊김 <span class="meta">약 ${sec(x.lost)} 손해</span></li>`).join('')}</ul>`);
    return out.join('');
  }
  // 꼭 고칠 사망 TOP3: 내 실수(기믹)·혼자 맞음·오늘 여러 판 반복·전멸 전 위주
  function deathPick(S, R) {
    const F = S.fb && S.fb.D, me = nmK(R.me);
    const rep = sk => F ? F.filter(d => d.id !== S.code && (d.deaths || []).some(x => nmK(x.name) === me && x.sk === sk)).length : 0;
    const CS = { mech: 60, tank: 35, heal: 15, mit: 10, burst: 12 };
    const L = R.live.map(l => { const r = rep(l.sk), same = R.live.filter(y => y.sk === l.sk).length, solo = l.x.n != null && l.x.n <= 2;
      const tags = [];
      if (l.x.cat === 'mech') tags.push(['내 실수', '#d6113f']); if (solo) tags.push([l.x.n === 1 ? '나 혼자 맞음' : '둘만 맞음', '#b4235a']);
      if (r) tags.push([`오늘 ${r + 1}판에서 반복`, '#7b4fd6']); if (same > 1) tags.push([`이 판 ${same}번`, '#7b4fd6']);
      if (l.first) tags.push(['전멸의 시작', '#e58a00']); if (!l.early) tags.push(['전멸 뒤', '#8a8796']);
      return { l, rep: r, tags, sc: (CS[l.x.cat] || 5) + (solo ? 25 : 0) + (l.early ? 20 : -40) + (l.first ? 15 : 0) + 22 * Math.min(4, r) + 12 * (same - 1) }; });
    const out = []; L.sort((a, b) => b.sc - a.sc).forEach(p => { if (out.length < 3 && !out.some(q => q.l.sk === p.l.sk)) out.push(p); });
    return out;
  }
  function chLive(S, R) {
    if (!R.live.length) return okLine('이 판에서 안 죽음');
    const P = deathPick(S, R), hasRp_ = hasRp(S);
    const top = `<div class="tu-dtop"><p class="tu-sub">꼭 고칠 사망 ${P.length}개 <span class="meta">내 실수·혼자 맞음·오늘 여러 판 반복된 것 순서${S.fb && S.fb.D ? '' : ' (다른 트라이를 불러오면 반복 여부도 반영됨)'}</span></p>${P.map((p, i) => { const l = p.l, mm = l.x.cat === 'mech' && l.sk ? miniMap(S, { t: l.t, n: l.sk }) : null;
      return `<div class="tu-dc"><div class="tu-dch"><span class="tu-dn">${i + 1}</span><div><h4>${U.mmss(l.t)} 「${U.esc(l.sk)}」에 쓰러짐</h4><p class="tu-dtg">${p.tags.map(t => `<span class="tu-chip" style="background:${t[1]}">${U.esc(t[0])}</span>`).join(' ')}</p></div></div>
        <div class="tu-dcb">${mm ? `<div class="tu-mapw">${mm.svg}</div>` : ''}<div><p>${U.esc(l.x.s || l.x.why)}</p>${mm && mm.lines[2] ? `<p class="meta">${U.esc(mm.lines[2])}</p>` : ''}<p class="tu-sub">이렇게</p><ol>${(p.rep ? [`오늘 ${p.rep + 1}판에서 같은 「${l.sk}」에 쓰러짐 → 반복되는 실수라 제일 먼저 고칠 것`] : []).concat(howDeath(S, l)).map(x => `<li>${U.esc(x)}</li>`).join('')}</ol>
        <div class="tu-act">${hasRp_ ? `<button type="button" class="tu-rp tu-dpp" data-dk="death@${Math.round(l.t)}">🎞 그 장면만 해설과 함께 보기</button>` : ''}${rpBtn(S, l.t)}</div></div></div></div>`; }).join('')}</div>`;
    return top + `<details class="tu-dall"><summary>사망 ${R.live.length}번 자세히 보기</summary>` + R.live.map(l => `<div class="tu-ev"><h4>${U.mmss(l.t)} 「${U.esc(l.sk)}」 — 사망 ${l.first ? '<span class="tu-chip" style="background:#d6113f">전멸의 시작</span>' : l.inChain ? '<span class="tu-chip" style="background:#e58a00">전멸 연쇄 중</span>' : ''}${U.nl(S, l.sk)}</h4>
      <p>${U.esc(l.x.s || l.x.why)}</p><ul>
        <li>맞기 전 HP: ${l.x.hpB != null ? Math.round(l.x.hpB) + '%' : '기록 없음'}</li>
        <li>그때 켜져 있던 경감·보호막: ${l.x.mit.length ? l.x.mit.map(a => U.esc(a.n)).join(' · ') : '<b style="color:#d6113f">없음</b>'}${l.ready.length ? ` · 쓸 수 있었던 내 것: <b>${l.ready.map(U.esc).join(' · ')}</b>` : ''}</li>
        <li>죽기 전 맞은 순서: ${l.x.ev.slice(-6).map(h => `${U.mmss(h.t)} ${U.esc(U.abName(S, h.g))} ${U.num(h.amt)}`).join(' → ') || '기록 없음'}</li>
        <li>쓰러져 있던 시간: ${sec(l.down)}${l.first && l.after ? ` · 그 뒤 ${l.after}명 연쇄` : ''}${!l.early ? ' <span class="meta">(전멸이 시작된 뒤라 숙제에선 뺌)</span>' : ''}</li></ul>
      <p class="tu-sub">다음엔</p><ol>${howDeath(S, l).map(x => `<li>${U.esc(x)}</li>`).join('')}</ol>${rpBtn(S, l.t)}</div>`).join('') + '</details>';
  }
  /* ---------- 직업 가이드: 이 던전 레벨 기준 버스트 여는 기술 · 방향 기술 · 기본 콤보 vs 내 콤보 ---------- */
  const JK = { Paladin: 'PLD', Warrior: 'WAR', DarkKnight: 'DRK', Gunbreaker: 'GNB', WhiteMage: 'WHM', Scholar: 'SCH', Astrologian: 'AST', Sage: 'SGE', Monk: 'MNK', Dragoon: 'DRG', Ninja: 'NIN', Samurai: 'SAM', Reaper: 'RPR', Viper: 'VPR', Bard: 'BRD', Machinist: 'MCH', Dancer: 'DNC', BlackMage: 'BLM', Summoner: 'SMN', RedMage: 'RDM', Pictomancer: 'PCT' };
  function kitOf(S, R) {
    const K = window.JAM_JOBKIT && window.JAM_JOBKIT[JK[R.job] || R.job]; if (!K) return null;
    const lv = U.lvOf(S) || 100, has = x => x[2] <= lv, A = S.A, used = g => A.acts.filter(a => a.g === g).length;
    const burst = K.burst.filter(has).map(x => ({ g: x[0], n: x[1], lv: x[2], t: x[3], u: used(x[0]) }));
    const posi = K.posi.filter(has).map(x => ({ g: x[0], n: x[1], lv: x[2], d: x[3], u: used(x[0]) }));
    // 콤보: 레벨 안에서 배운 데까지 자르고, 겹치는 건 긴 것만
    let paths = K.combo.map(p => { const q = []; for (const x of p) { if (!has(x)) break; q.push(x); } return q; }).filter(q => q.length >= 2);
    const key = q => q.map(x => x[0]).join('>'); paths = paths.filter((q, i) => paths.findIndex(r => key(r) === key(q)) === i).filter(q => !paths.some(r => r.length > q.length && key(r).startsWith(key(q) + '>')));
    const G = A.acts.filter(a => a.gcd).map(a => a.g);
    const combos = paths.map(q => { const ids = q.map(x => x[0]); let full = 0, start = 0;
      for (let i = 0; i < G.length; i++) if (G[i] === ids[0] && G[i + 1] === ids[1]) { start++; let k = 2; while (k < ids.length && G[i + k] === ids[k]) k++; if (k === ids.length) full++; }
      return { q, full, start, aoe: /쐐기|회전|원|폭발|피의 비|팔괘/.test(q[0][1]) && q.length <= 3 && start === 0 }; });
    return { lv, burst, posi, combos };
  }
  function kitHtml(S, R, pp) {
    const K = kitOf(S, R); if (!K) return '';
    const T = { b: ['내 버프', '#e8a400'], p: ['파티 시너지', '#7b4fd6'], g: ['큰 기술', '#d6113f'] }, D = { r: ['후방', '#d6113f'], f: ['측면', '#2f7bf0'] };
    const order = ['p', 'b', 'g'], B = K.burst.slice().sort((a, b) => order.indexOf(a.t) - order.indexOf(b.t) || a.lv - b.lv);
    const chip = (x, tag) => `<span class="tu-kc">${ic(S, x.g, pp ? 0 : 30)}<b>${U.esc(x.n)}</b><small>Lv${x.lv}${tag ? ' · ' + tag : ''} · 이 판 ${x.u}번</small></span>`;
    const bHtml = B.length ? `<div class="tu-kg"><h5>버스트 여는 기술 <span class="meta">Lv${K.lv} 기준 · 파티 시너지 → 내 버프 → 큰 기술 순서로 20초 안에 몰기</span></h5><div class="tu-kr">${B.map((x, i) => `${i ? '<i class="tu-ka">›</i>' : ''}<span class="tu-kt" style="--c:${T[x.t][1]}">${T[x.t][0]}</span>${chip(x)}`).join('')}</div>${B.filter(x => !x.u).length ? `<p class="tu-kw">⚠ 이 판에서 한 번도 안 쓴 버스트 기술: <b>${B.filter(x => !x.u).map(x => U.esc(x.n)).join(' · ')}</b></p>` : ''}</div>` : '';
    const pHtml = K.posi.length ? `<div class="tu-kg"><h5>방향 기술 <span class="meta">Lv${K.lv} 기준 · 보스의 그 방향에서 써야 위력이 붙음 · 못 맞추면 「진북」(Lv50)</span></h5><div class="tu-kr">${K.posi.map(x => `<span class="tu-kt" style="--c:${D[x.d][1]}">${D[x.d][0]}</span>${chip(x)}`).join('')}</div>${S.A.posi ? `<p class="meta">이 판 방향 판정: ${S.A.posi.n}번 중 ${S.A.posi.n - (S.A.posi.bad || []).length}번 성공</p>` : ''}</div>` : (MELEE.test(R.job) ? `<div class="tu-kg"><h5>방향 기술</h5><p class="meta">Lv${K.lv}에서는 방향 기술이 없음 — 자유롭게 서도 됨</p></div>` : '');
    const cHtml = K.combos.length ? `<div class="tu-kg"><h5>기본 콤보 vs 내 콤보 <span class="meta">Lv${K.lv}에서 쓸 수 있는 콤보 · 이 판에서 시작한 횟수와 끝까지 이은 횟수</span></h5>${K.combos.map(c => { const bad = c.start && c.full < c.start, none = !c.start;
      return `<div class="tu-kcb${bad ? ' bad' : none ? ' none' : ''}"><div class="tu-kr">${c.q.map((x, i) => `${i ? '<i class="tu-ka">›</i>' : ''}${chip({ g: x[0], n: x[1], lv: x[2], u: S.A.acts.filter(a => a.g === x[0]).length })}`).join('')}</div><p>${none ? (c.aoe ? '<span class="meta">광역 콤보 — 적이 여럿일 때만</span>' : '<b style="color:#d6113f">이 판에서 한 번도 안 씀</b> — 순환에 꼭 넣어야 하는 콤보') : `시작 ${c.start}번 · 끝까지 <b style="color:${bad ? '#d6113f' : '#1f8a55'}">${c.full}번</b>${bad ? ` — ${c.start - c.full}번은 중간에 끊김` : ' ✓'}`}</p></div>`; }).join('')}</div>` : '';
    return bHtml + pHtml + cHtml ? `<div class="tu-kitw">${bHtml + pHtml + cHtml}</div>` : '';
  }
  function roleCk(S, R) {
    const RN = { T: '탱커', H: '힐러', D: '딜러' }[R.role] || '역할';
    return `<section><h3>${RN} 점검 <small>${U.esc(U.jobKo(R.job))} · 역할마다 꼭 봐야 하는 것</small></h3><table class="tu-tab">${R.roleck.map(r => `<tr><td style="width:26px"><span class="tu-dot" style="background:${r[2] == null ? '#a3a0b5' : GC(r[2] * 100)}">${r[2] == null ? '?' : r[2] >= 0.8 ? '✓' : '!'}</span></td><td><b>${U.esc(r[0])}</b><div class="meta">${U.esc(r[1])}</div></td><td class="n" style="width:56px"><b>${r[2] == null ? '-' : Math.round(r[2] * 100) + '%'}</b></td></tr>`).join('')}</table>${kitHtml(S, R)}</section>`;
  }

  /* ---------- 지난 판 숙제 ---------- */
  const LS = 'jamkeon.tutor.v1';
  const lsGet = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { return {}; } };
  const lsPut = o => { try { localStorage.setItem(LS, JSON.stringify(o)); } catch (e) { } };
  function fightKey(S) { return String(S.code || '') + ':' + String(S.fid || (S.fight && S.fight.id) || ''); }
  /* 지난 판 숙제를 고쳤나: 같은 릴의 바로 앞 트라이 요약(파티 피드백 digest의 이 사람 숙제 TOP3)과 이 판 숙제 후보를 비교
   * 누가 어느 화면을 열었는지와 상관없이 트라이 기록만으로 정해짐 · 앞 판 요약이 없으면 뒤에서 계산하고 끝나면 다시 그림 */
  function prevTry(S) {
    const L = S.opt && S.opt.ril && S.opt.ril.list; if (!L || L.length < 2) return null;
    const me = [S.code, S.opt.replay && S.opt.replay.id].filter(Boolean).map(String), asc = L.slice().sort((a, b) => (a.start || 0) - (b.start || 0)), i = asc.findIndex(x => me.includes(String(x.id)));
    return i > 0 ? asc[i - 1] : null;
  }
  function history(S, R) {
    const pv = prevTry(S), FB = window.JamFB; if (!pv || !FB || !FB.cached) return { st: 'none' };
    const d = FB.cached(pv.id);
    if (!d) {
      if (S._tuPv !== pv.id && FB.warm) { // 앞 판 요약 계산 → 생기면 다시 그림 (3분까지 기다림)
        S._tuPv = pv.id; FB.warm([{ id: pv.id, m: pv.m }]); const t0 = Date.now();
        const iv = setInterval(() => { const ok = !!FB.cached(pv.id); if (ok || Date.now() - t0 > 180000) { clearInterval(iv); S._tuPvF = ok ? null : pv.id; if (S.tab === 'tutor' && S.tuSub !== 'long' && S.el && S.el.isConnected && S.el.querySelector('.tu-prevw')) U.render(S); } }, 1500);
      }
      return { st: S._tuPvF === pv.id ? 'fail' : 'wait', n: pv.n };
    }
    const p = (d.players || []).find(x => nmK(x.name) === nmK(R.me));
    if (!p || !p.tu || !p.tu.top) return { st: 'absent', n: pv.n };
    const cur = new Set(R.hw.map(h => h.key));
    return { st: 'ok', n: pv.n, items: p.tu.top.map(it => ({ t: String(it.title || '').replace(/^▶\s*/, '').replace(/^(\d{1,2}:\d{2})\s+/, '$1 · '), /* 앞 판 시각: 「기술」 바로 앞에 붙으면 ▶ 버튼(이 판 리플레이)으로 바뀌어 엉뚱한 순간이 열렸음 */ fixed: !cur.has(it.key) })) };
  }
  const prevMsg = H => H.st === 'wait' ? `앞 트라이${H.n ? `(${H.n}트)` : ''} 기록을 분석하고 있어요. 끝나면 여기에 바로 표시돼요.` : H.st === 'fail' ? `앞 트라이${H.n ? `(${H.n}트)` : ''} 기록을 아직 읽지 못했어요. 이 화면을 다시 열면 다시 시도해요.` : H.st === 'absent' ? `앞 트라이${H.n ? `(${H.n}트)` : ''}에는 이 분이 참여하지 않았어요.` : '같은 릴에 앞 트라이가 없어서 비교할 숙제가 없어요. 릴의 두 번째 트라이부터 표시돼요.';
  /* 숙제 체크: 사람마다 · 판마다. 관리자는 공격대 데이터에 저장(모든 PC·방문자에게 보임) · 방문자는 이 기기에만, 화면엔 공격대에 저장된 체크도 합쳐서 */
  const ckKey = (S, R) => 'tu|' + fightKey(S) + '|' + R.me;
  const ckShared = () => !!(window.JamLive && window.JamLive.canShare && window.JamLive.canShare());
  function ckDone(S, R) {
    const k = ckKey(S, R), loc = lsGet()['ck:' + k] || [], sq = window.JamLive && window.JamLive.ckGet ? window.JamLive.ckGet(k) : [];
    return new Set(loc.concat(sq).map(String));
  }
  const ckNote = () => ckShared() ? '체크는 공격대 데이터에 저장돼서 다른 PC와 공대원 화면에도 보여요.' : '체크는 이 기기에 저장돼요. 관리자가 저장한 체크는 함께 표시돼요.';
  const ckItems = (R, done) => R.top.map((h, i) => `<label class="tu-cki"><input type="checkbox" data-tuck="${U.esc(h.key)}"${done.has(h.key) ? ' checked' : ''}><i class="tu-box" aria-hidden="true"></i><span><span class="tu-ckt"><b>${i + 1}.</b> ${U.esc(h.title)}</span><small>${pts(h.how[0], 3, 'tu-ckt')}</small></span></label>`).join('');
  // 긴 설명 → 요점 점 목록 (— · 마침표 기준으로 자름, 기술 이름만 있는 조각은 뺌)
  const ptsOf = (t, max) => String(t || '').replace(/\s+/g, ' ').split(/\s+—\s+|\s·\s|(?<=[.다요음함])(?<!다음|처음|지금|조금|마음|[\s:：]다)\s(?=[^\d])/).map(x => x.trim().replace(/[.。]$/, '')).filter(x => x && !/^「[^」]+」$/.test(x)).slice(0, max || 3);
  const pts = (t, max, cls) => { const L = Array.isArray(t) ? t.map(x => String(x).trim().replace(/[.。]$/, '')).filter(Boolean).slice(0, max || 3) : ptsOf(t, max); return L.length ? `<ul class="tp-pts${cls ? ' ' + cls : ''}">${L.map(x => `<li>${U.esc(x)}</li>`).join('')}</ul>` : ''; };
  const ckCnt = (n, all) => `${n} / ${all}${n && n === all ? ' 🎉 모두 마쳤어요!' : ''}`;
  const ckSave = (S, root) => {
    const R = S._tuR; if (!R) return;
    const on = [...root.querySelectorAll('[data-tuck]')].filter(x => x.checked).map(x => x.dataset.tuck), k = ckKey(S, R), all = lsGet();
    all['ck:' + k] = on; lsPut(all);
    if (ckShared()) window.JamLive.ckSet(k, on);
    const c = root.querySelector('.tu-cnt'); if (c) c.textContent = ckCnt(on.length, root.querySelectorAll('[data-tuck]').length);
  };
  function checklist(S, R) {
    const H = history(S, R), done = ckDone(S, R), n = R.top.filter(h => done.has(h.key)).length;
    return `<section class="tu-check"><h3>오늘의 숙제 <small>다음 트라이 전에 이것만</small></h3>
      ${R.top.length ? `<p class="tu-ask">한 번씩 확인하면 체크해 주세요! ✍️ <span class="tu-cnt">${ckCnt(n, R.top.length)}</span></p>` + ckItems(R, done) + `<p class="meta" style="margin:6px 0 0">${ckNote()}</p>` : '<p class="meta">숙제가 없어요.</p>'}
      <h4>지난 판 숙제 <span class="meta">바로 앞 트라이${H.n ? `(${H.n}트)` : ''}의 숙제 TOP3 · 이 판 기록으로 판정</span></h4>
      <div class="tu-prevw">${H.st === 'ok' ? `<ul class="tu-prev">${H.items.map(x => `<li class="${x.fixed ? 'ok' : 'no'}">${x.fixed ? '✔ 고쳤어요' : '✘ 또 나왔어요'} — ${U.esc(x.t)}</li>`).join('')}</ul>` : `<p class="meta">${prevMsg(H)}</p>`}</div></section>`;
  }

  /* ================= 화면 ================= */
  const CSS = `.jst{--s:86px;position:relative;flex:none;width:var(--s);height:var(--s);border-radius:50%;box-sizing:border-box;border:calc(var(--s)*.055) solid #d81e3a;box-shadow:inset 0 0 0 calc(var(--s)*.035) #fff,inset 0 0 0 calc(var(--s)*.06) #d81e3a;color:#d81e3a;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;transform:rotate(-14deg);font-weight:900;line-height:1.05;letter-spacing:-.02em;opacity:.9;background:radial-gradient(circle,rgba(216,30,58,.06),rgba(216,30,58,0) 70%);animation:jstIn .5s cubic-bezier(.3,.7,.4,1) var(--d,.2s) both;pointer-events:none;user-select:none}
  .jst b{font-size:calc(var(--s)*.135);white-space:nowrap;letter-spacing:-.04em}.jst small{font-size:calc(var(--s)*.12);margin-top:calc(var(--s)*.05);border-top:calc(var(--s)*.025) solid currentColor;padding-top:calc(var(--s)*.04)}
  .jst::after{content:'';position:absolute;inset:-12%;border-radius:50%;border:2px solid #d81e3a;opacity:0;animation:jstRing .6s ease-out calc(var(--d,.2s) + .22s)}
  .jst.sm{--s:58px}.jst.xs{--s:44px;position:absolute;top:-8px;right:-6px}.jst.xs b{font-size:calc(var(--s)*.14)}.tu-g{position:relative}
  @keyframes jstIn{0%{transform:rotate(-14deg) scale(2.6);opacity:0}55%{transform:rotate(-14deg) scale(.9);opacity:.95}75%{transform:rotate(-14deg) scale(1.05)}100%{transform:rotate(-14deg) scale(1);opacity:.9}}
  @keyframes jstRing{0%{opacity:.6;transform:scale(.8)}100%{opacity:0;transform:scale(1.35)}}
  .cdw{display:flex;flex-direction:column;gap:6px;margin:6px 0 10px}.cdr{display:grid;grid-template-columns:minmax(150px,210px) 1fr 86px;gap:10px;align-items:center}
  .cdn{display:flex;align-items:center;gap:8px;min-width:0}.cdn span{display:flex;flex-direction:column;min-width:0}.cdn b{font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cdn small{font-size:11.5px;color:#6f6c78}.cdn em{font-style:normal;color:#d6113f;font-weight:800}
  .cdt{position:relative;height:22px;background:#eeebf5;border-radius:6px;overflow:hidden}.cdt i{position:absolute;top:0;bottom:0}.cdt .cdu{background:rgba(232,176,40,.28)}.cdt .cdu b{position:absolute;left:0;top:0;bottom:0;width:4px;background:#e0a100;border-radius:2px}
  .cdt .cdi{background:repeating-linear-gradient(135deg,#ff5a6a 0 5px,#e5484d 5px 10px);cursor:pointer;border-radius:3px}.cdt .cdi:hover{outline:2px solid #16151a}.cdt .cdd{background:#b9b6c4}
  .cdt.ax{background:none;height:14px;overflow:visible}.cdt.ax span{position:absolute;font-size:10.5px;color:#8a8796;transform:translateX(-50%)}.cdt.ax span:first-child{transform:none}
  .cdx{font-size:12.5px;text-align:right;color:#6f6c78}.cdx b{color:#d6113f}.cdx .ok{color:#1f8a55;font-weight:800}
  .cdlg{display:flex;gap:12px;flex-wrap:wrap;align-items:center;font-size:11.5px;color:#6f6c78;margin:2px 0 0}.cdlg i{display:inline-block;width:12px;height:10px;border-radius:3px;margin-right:-6px}.cdlg .u{background:rgba(232,176,40,.45);box-shadow:inset 3px 0 #e0a100}.cdlg .i{background:#e5484d}.cdlg .d{background:#b9b6c4}
  @media (max-width:640px){.cdr{grid-template-columns:1fr;gap:4px}.cdx{text-align:left}.cdax .cdn,.cdax .cdx{display:none}}
.cdtip{background:#fff6f7;border-left:4px solid #e5484d;border-radius:8px;padding:8px 12px;margin:4px 0 10px}.cdtip p{margin:0 0 4px;font-size:12.5px;font-weight:900;color:#d6113f}.cdtip ul{margin:0;padding-left:18px;font-size:13.5px}.cdtip em{font-style:normal;font-weight:800;color:#5b34c9}
  .tu-ok{display:flex;align-items:center;gap:16px;padding:8px 6px}.tu-ok p{margin:0;display:flex;flex-direction:column}.tu-ok p b{font-size:15px}.tu-ok p span{font-size:13px;color:#d81e3a;font-weight:800}
  @media (prefers-reduced-motion:reduce){.jst,.jst::after{animation:none}}

  .tu-cover{display:grid;grid-template-columns:auto 1fr;gap:14px 22px;align-items:center;background:linear-gradient(135deg,#fff4f6,#f3efff);border-radius:18px;padding:18px 20px}
  .tu-big{display:flex;flex-direction:column;align-items:center;min-width:120px}.tu-big b{font-size:72px;line-height:1;font-weight:900;color:#d6113f;font-family:var(--serif,inherit)}.tu-big span{font-weight:800;font-size:13px;color:#6f6c78}
  .tu-grades{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.tu-g{background:rgba(255,255,255,.75);border-radius:12px;padding:8px 6px;text-align:center}.tu-g span{display:block;font-size:12px;font-weight:700;color:#6f6c78}.tu-g b{display:block;font-size:30px;font-weight:900;line-height:1.15}.tu-g small{font-size:11px;color:#8a8796}
  .tu-verdict{grid-column:1/-1;margin:0;font-size:16px;font-weight:800}.tu-stripw{grid-column:1/-1}
  .tu-strip{display:flex;gap:2px;height:16px}.tu-strip i{flex:1;border-radius:3px;cursor:pointer;min-width:2px}.tu-strip i:hover{outline:2px solid #16151a}
  .tu-ru{position:relative;height:14px;font-size:10.5px;color:#8a8796}.tu-ru span{position:absolute;transform:translateX(-50%)}.tu-ru span:first-child{transform:none}
  .tu-hw{display:grid;gap:12px}.tu-card{display:grid;grid-template-columns:64px 1fr;border:1px solid var(--line,#e6e3ee);border-left:6px solid var(--c);border-radius:14px;background:var(--card,#fff);overflow:hidden}
  .tu-num{display:grid;place-items:center;font-size:44px;font-weight:900;color:var(--c);background:color-mix(in srgb,var(--c) 9%,transparent)}.tu-cb{padding:12px 16px}.tu-cb h4{margin:6px 0 8px;font-size:19px}
  .tu-chip{display:inline-block;color:#fff;background:var(--c,#555);border-radius:999px;padding:calc(1px + .14em) 9px;font-size:11.5px;line-height:normal;font-weight:800;vertical-align:2px}
  .tu-wh b,.tu-how b,.tu-sub{display:block;font-size:12px;font-weight:900;color:#7b4fd6;margin:6px 0 2px;letter-spacing:.04em}.tu-wh ul,.tu-how ol{margin:0;padding-left:20px;line-height:1.65}.tu-how ol{font-weight:600}
  .tu-act{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px}.tu .tu-rp{border:1px solid #c9b8f5;background:#f5f0ff;color:#5b34c9;border-radius:999px;padding:calc(4px + .14em) 12px;font:inherit;font-size:12.5px;line-height:normal;font-weight:800;cursor:pointer;width:auto}
  .tu-chips{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 12px}.tu-chips button{width:auto;border:1px solid var(--line,#dddbe2);background:var(--card,#fff);border-radius:999px;padding:6px 14px;font:inherit;font-weight:800;font-size:13px;cursor:pointer}.tu-chips button[aria-pressed=true]{background:#16151a;color:#fff;border-color:#16151a}
  .tu-chips button small{opacity:.65;margin-left:4px}
  .tu-ch{border-top:3px solid var(--c);padding-top:4px}.tu-ch[hidden]{display:none}
  .tu-msg{margin:6px 0 12px}.tu-msr{margin:0 0 14px}.tu-msh{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 6px}.tu-msh b{font-size:15px}
  .tu-mbar{position:relative;height:22px;border-radius:6px;background:color-mix(in srgb,currentColor 6%,transparent);margin:0 0 8px}.tu-mbar i{position:absolute;top:0;bottom:0}.tu-mbar i.bg{width:2px;margin-left:-1px;background:#8a8796;opacity:.65}.tu-mbar i.bg.wk{opacity:.25}
  .tu-mbar i.us{background:#e8b923;opacity:.75;border-radius:3px;min-width:3px}.tu-mbar i.go{background:#2e9e55;opacity:.35;border-radius:3px;min-width:4px;outline:2px solid #2e9e55;outline-offset:-2px}.tu-mbar b.gn{position:absolute;top:-9px;transform:translateX(-50%);background:#2e9e55;color:#fff;font-size:10.5px;line-height:17px;width:17px;height:17px;border-radius:50%;display:grid;place-items:center}
  .tu-mal{margin:0;padding-left:22px;line-height:1.6;font-size:14px}.tu-mal li{margin:0 0 4px}.tu-mal .meta{display:block;font-size:12px}.tu-why{display:inline-block;background:#fdecee;color:#c22a3a;border-radius:999px;padding:3px 8px 2px;font-size:12px;line-height:normal;font-weight:800;margin-left:4px}
  .tu-dtop{margin:4px 0 12px}.tu-dc{border:1px solid var(--line,#e6e4ec);border-left:4px solid #d6113f;border-radius:12px;padding:12px 14px;margin:0 0 10px;background:var(--card,#fff)}.tu-dch{display:flex;gap:10px;align-items:flex-start}.tu-dch h4{margin:2px 0 4px;font-size:16px}.tu-dtg{margin:0;display:flex;gap:4px;flex-wrap:wrap}
  .tu-dn{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#d6113f;color:#fff;font-weight:900;font-size:15px;line-height:30px;box-sizing:border-box;padding-top:1px}.tu-dcb{display:flex;gap:14px;margin-top:8px;align-items:flex-start}.tu-dcb .tu-mapw,.tu-dcb .tu-map{width:200px;height:auto}.tu-dcb p{margin:0 0 4px}.tu-dcb ol{margin:2px 0 4px;padding-left:20px;line-height:1.6}
  .tu-dall{margin:8px 0}.tu-dall summary{cursor:pointer;font-weight:800;color:#6f6c78;padding:6px 0}
  @media (max-width:640px){.tu-dcb{flex-direction:column}}
  .tu-kg{margin:14px 0 4px}.tu-kg h5{margin:0 0 8px;font-size:15px}.tu-kg h5 .meta{font-weight:500;margin-left:6px}.tu-kr{display:flex;flex-wrap:wrap;align-items:center;gap:6px 6px}
  .tu-kc{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line,#e6e4ec);border-radius:10px;padding:4px 10px 4px 4px;background:var(--card,#fff)}.tu-kc b{font-size:13.5px}.tu-kc small{display:block;font-size:11px;color:#4a4658;font-weight:700}.tu-kc>b+small{margin-left:-2px}
  .tu-kc{flex-wrap:nowrap}.tu-kc b,.tu-kc small{white-space:nowrap}.tu-kt{font-size:11px;line-height:normal;font-weight:900;color:#fff;background:var(--c);border-radius:999px;padding:4px 8px 3px}.tu-ka{font-style:normal;color:#a3a0b5;font-weight:900}
  .tu-kw{margin:8px 0 0;font-size:13.5px;color:#c22a3a}.tu-kcb{border-left:3px solid #4cc38a;padding:6px 0 6px 10px;margin:0 0 8px}.tu-kcb.bad{border-color:#e5484d}.tu-kcb.none{border-color:#a3a0b5}.tu-kcb p{margin:5px 0 0;font-size:13.5px}
  .tu-cmp{border-top:3px solid #2f7bf0;padding-top:4px;margin:0 0 18px}.tu-cmpw{color:#8a8796;font-size:13.5px}
  .tu-cmph{display:flex;align-items:center;gap:14px;margin:6px 0 10px}.tu-cmph p{margin:0;display:flex;flex-direction:column;gap:2px}.tu-cmph b{font-size:17px}.tu-cmph span{font-size:13px;color:#8a8796}
  .tu-cmpt{width:100%;max-width:820px;border-collapse:collapse;font-size:14px;margin:0 0 10px}.tu-cmpt th,.tu-cmpt td{padding:7px 10px;border-bottom:1px solid var(--line,#e6e4ec);text-align:left}.tu-cmpt thead th{font-size:13px;vertical-align:bottom}.tu-cmpt thead small{display:block;white-space:normal;font-weight:500;font-size:11.5px;color:#8a8796}
  .tu-cmpt tbody th{font-weight:700;color:#6f6c78;white-space:nowrap}.tu-cmpt td{font-weight:800;font-variant-numeric:tabular-nums}.tu-cmpt td.ar{font-size:12.5px;font-weight:700;color:#8a8796}.tu-cmpt tr.up td.ar{color:#1f8a55}.tu-cmpt tr.dn td.ar{color:#d0383f}.tu-cmpt tr.dn td:nth-child(3){color:#2f7bf0}.tu-cmpt tr.up td:nth-child(2){color:#1f8a55}
  .tu-cmpd{background:color-mix(in srgb,#2f7bf0 7%,transparent);border-radius:12px;padding:10px 14px;margin:0 0 10px}.tu-cmpd b{font-size:13px;color:#2f7bf0}.tu-cmpd ol{margin:4px 0 0;padding-left:20px;line-height:1.7}.tu-cmpd p{margin:4px 0 0}
  .tu-cmpms{display:flex;flex-wrap:wrap;gap:12px}.tu-cmpm{display:flex;gap:10px;align-items:center;flex:1 1 340px;--tu-floor:#f4f2fa}.tu-cmpm .tu-map{width:170px;height:170px;flex:none}.tu-cmpm p{margin:0;font-size:13px;display:flex;flex-direction:column;gap:3px;line-height:1.45}.tu-cmpm span{color:#6f6c78}
  :is(.tu,.tppt) .tu-cmpm p i{font-style:normal;display:inline-grid;place-items:center;width:17px;height:17px;min-height:0;padding:0;box-sizing:border-box;line-height:17px;border-radius:50%;color:#fff;font-size:9.5px;font-weight:900;vertical-align:1px}:is(.tu,.tppt) .tu-cmpm p i.x{background:#e5484d}:is(.tu,.tppt) .tu-cmpm p i.o{background:#2f7bf0;min-width:17px;width:auto;padding:0 3px}
  @media (max-width:640px){.tu-cmpt{font-size:12.5px;table-layout:fixed}.tu-cmpt th,.tu-cmpt td{padding:6px 5px;overflow-wrap:anywhere}.tu-cmpt tbody th{white-space:normal;width:36%}.tu-cmpt td.ar{font-size:11.5px}.tu-cmpm{flex-direction:column;align-items:flex-start}}
  .tu-ev{border:1px solid var(--line,#e6e3ee);border-radius:12px;padding:10px 14px;margin:0 0 10px;background:var(--card,#fff)}.tu-ev h4{margin:0 0 6px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .tu-evr{display:flex;gap:14px;align-items:flex-start;padding:8px 0;border-top:1px dashed var(--line,#e6e3ee)}.tu-evr:first-of-type{border-top:0}.tu-evt{flex:1;min-width:0}.tu-evt ul,.tu-evt ol,.tu-ev ul,.tu-ev ol{margin:0 0 6px;padding-left:20px;line-height:1.6}
  .tu-when{margin:0 0 4px;font-size:14.5px}.tu-mapw{flex:none;width:260px;--tu-floor:#f4f2fa}.tu-mapw small{display:block;font-size:10.5px;color:#8a8796;line-height:1.4}.tu-map{width:260px;height:260px;display:block;color:#16151a}
  .tu-mits{display:flex;gap:16px;align-items:center;margin:0 0 6px}.tu-big2{display:flex;flex-direction:column;align-items:center}.tu-big2 b{font-size:46px;font-weight:900;line-height:1}.tu-big2 span{font-size:12px;font-weight:800;color:#4a4658}
  .tu-kit{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}.tu-kit>span{display:inline-flex;align-items:center;gap:5px;background:var(--bg,#f6f5f8);border-radius:999px;padding:3px 10px 3px 3px;font-size:12.5px;line-height:normal}.tu-kit>span.no{background:#ffe9ec;color:#c8103a}.tu-kit>span.no,.tu-kit>span.meta{padding:calc(3px + .14em) 10px}
  .tu-tab{width:100%;border-collapse:collapse;font-size:13px}.tu-tab th{text-align:left;font-size:12px;color:#8a8796;padding:4px 6px}.tu-tab td.n{text-align:left;white-space:nowrap;font-weight:700}.tu-tab td{padding:6px;border-top:1px solid var(--line,#eeecf3);vertical-align:top}.tu-tab tr.tr-none td{background:#fff3f4}
  .tu-tab b.ok{color:#1f8a55}.tu-tab b.mid{color:#8a7a3a}.tu-tab b.no{color:#d6113f}
  .tu-row{border:1px solid var(--line,#e6e3ee);border-radius:12px;padding:8px 12px;margin:0 0 8px;background:var(--card,#fff)}.tu-row p{margin:0 0 6px}
  .tu-seq{display:flex;align-items:center;flex-wrap:wrap;gap:3px;margin:4px 0}.tu-seq .lb{width:52px;flex:none;font-size:11.5px;font-weight:900;color:#7b4fd6}.tu-seq i{font-style:normal;color:#b9b6c4;font-weight:900}
  .tu-ic{width:var(--s);height:var(--s);border-radius:7px;display:inline-grid;place-items:center;background:#ece9f3;overflow:hidden;flex:none;box-sizing:border-box}.tu-ic{position:relative}.tu-ic img{position:absolute;inset:0;width:100%;height:100%;display:block}.tu-ic b{font-size:9.5px;line-height:1.05;text-align:center;padding:1px;word-break:keep-all}
  .tu-ic.bad{outline:3px solid #e5484d;outline-offset:1px}.tu-ic.bad2{outline:3px dashed #e5484d;outline-offset:1px}.tu-ic.need{outline:3px solid #1fbf75;outline-offset:1px}.tu-ic.okk{opacity:.85}.tu-ic.gold{outline:2px solid #e5a400;outline-offset:1px}
  .tu-st{display:inline-flex;flex-direction:column;align-items:center}.tu-st small{font-size:9.5px;color:#8a8796}
  .tu-dot{display:inline-grid;place-items:center;box-sizing:border-box;width:20px;height:20px;padding-top:1px;border-radius:50%;color:#fff;font-weight:900;font-size:11px;line-height:20px}
  .tu-ask{margin:0 0 10px;font-weight:800;font-size:15px;color:#7b4fd6}.tu-cnt{display:inline-block;margin-left:6px;background:#f1ebff;border-radius:999px;padding:2px 10px;font-size:13px;line-height:normal}
  label.tu-cki.tu-cki{color:var(--ink,#16151a);font-weight:400;font-size:15px;position:relative;display:flex;gap:12px;align-items:flex-start;border:1px solid var(--line,#e6e3ee);border-radius:12px;padding:12px 14px;margin:0 0 8px;cursor:pointer;background:var(--card,#fff);transition:background .5s,border-color .5s}
  .tu-cki input{position:absolute;opacity:0;pointer-events:none}.tu-cki>span{display:flex;flex-direction:column;align-items:flex-start;gap:2px;font-size:15px;flex:1;min-width:0}.tu-cki small{color:#6f6c78;font-size:12.5px}
  .tu-box{flex:none;width:22px;height:22px;margin-top:1px;border:2px solid #b9a6ee;border-radius:7px;display:grid;place-items:center;transition:background .3s,border-color .3s,transform .3s}
  .tu-box::after{content:'';width:calc(100% + 4px);height:calc(100% + 4px);margin:-2px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M5.8 10.1 8.7 13 14.2 7' fill='none' stroke='%23fff' stroke-width='2.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/100% 100% no-repeat;transform:scale(0);transition:transform .3s .1s cubic-bezier(.3,1.6,.5,1)}
  .tu-ckt{background:linear-gradient(currentColor,currentColor) 0 58%/0% 2px no-repeat;transition:background-size .7s cubic-bezier(.6,0,.3,1),color .7s,opacity .7s}
  .tu-cki input:checked~.tu-box{background:#7b4fd6;border-color:#7b4fd6;transform:scale(1.08)}.tu-cki input:checked~.tu-box::after{transform:scale(1)}
  .tu-cki input:checked~span .tu-ckt{background-size:100% 2px;color:#8a8796}.tu-cki input:checked~span small .tu-ckt{transition-delay:.25s}
  .tu-cki:has(input:checked){background:#faf8ff;border-color:#e2d8fb}.tu-cki input:focus-visible~.tu-box{outline:2px solid #7b4fd6;outline-offset:2px}.tu-prev{padding-left:0;list-style:none}.tu-prev li{padding:3px 0}.tu-prev li.ok{color:#1f8a55}.tu-prev li.no{color:#d6113f}
  @media (max-width:640px){.tu-cover{grid-template-columns:1fr}.tu-big{flex-direction:row;gap:10px;justify-content:center}.tu-big b{font-size:56px}.tu-grades{grid-template-columns:repeat(2,minmax(0,1fr))}.tu-card{grid-template-columns:44px 1fr}.tu-num{font-size:30px}.tu-evr{flex-direction:column}.tu-mapw,.tu-map{width:100%;height:auto;max-width:300px}.tu-tab{font-size:12px}}
  @media (prefers-color-scheme:dark){:root:not([data-theme=light]) .tu-cover{background:linear-gradient(135deg,#2a1d24,#221d33)}:root:not([data-theme=light]) .tu-g{background:rgba(255,255,255,.06)}:root:not([data-theme=light]) .tu-mapw,:root:not([data-theme=light]) .tu-cmpm{--tu-floor:#24222c}:root:not([data-theme=light]) .tu-map{color:#e9e7f0}:root:not([data-theme=light]) .tu-tab tr.tr-none td{background:#3a1d24}}
  :root[data-theme=dark] .tu-cover{background:linear-gradient(135deg,#2a1d24,#221d33)}:root[data-theme=dark] .tu-g{background:rgba(255,255,255,.06)}:root[data-theme=dark] .tu-mapw,:root[data-theme=dark] .tu-cmpm{--tu-floor:#24222c}:root[data-theme=dark] .tu-map{color:#e9e7f0}:root[data-theme=dark] .tu-tab tr.tr-none td{background:#3a1d24}`;
  function view(S, api) {
    U = api;
    if (!document.getElementById('tu-css')) { const st = document.createElement('style'); st.id = 'tu-css'; st.textContent = CSS; document.head.appendChild(st); }
    if (!S.A) return '<p class="empty">분석할 시전 기록이 없음.</p>';
    if (!S.dc) { if (!S.dcBusy) U.loadDC(S).then(() => { if (S.tab === 'tutor' && S.tuSub !== 'long') U.render(S); }); else setTimeout(() => { if (S.tab === 'tutor' && S.tuSub !== 'long' && S.dc) U.render(S); }, 800); return '<p class="loading">1:1 과외 준비 중… (피격·경감·위치 기록 분석)</p>'; }
    if (S.dc.err) return `<p class="err">분석 실패: ${U.esc(S.dc.err)}</p>`;
    let R; try { R = build(S); } catch (e) { return `<p class="err">1:1 과외 계산 실패: ${U.esc(e.message)}</p>`; }
    S._tuR = R;
    const cnt = { mech: R.mech.length, mit: R.mit.rows.filter(r => r.st === 'none').length + R.mit.wasted.length, rot: R.rot.combo.length + R.rot.gaps.length + R.rot.burst.filter(b => b.bad > 0).length, live: R.live.length };
    const on = S.tuCat || 'all';
    const ch = (k, body) => `<section class="tu-ch" data-tuc="${k}" style="--c:${CATN[k][2]}"${on !== 'all' && on !== k ? ' hidden' : ''}><h3>${CATN[k][1]} <small>${{ mech: '이 패턴 때 내가 어디 있었고, 어디 있어야 했나', mit: '큰 공격마다 경감이 들어갔나 · 내 경감은 제때였나', rot: '콤보·버스트 순서·GCD 공백 — 내 순서 vs 이렇게', live: '왜 쓰러졌고, 다음엔 뭘 하면 버티나' }[k]}</small></h3>${body}</section>`;
    return skx(S, `<div class="tu">${cover(S, R)}${hwCards(S, R)}${cmpNeed(S) ? `<section class="tu-cmp"><h3>잘한 판이랑 나란히 <small>오늘 같은 레이드 트라이 중 이 사람이 제일 잘한 판과 비교</small></h3><div class="tu-cmpb">${cmpBody(S, S._tuCmp && S._tuCmp.key === S.code + '|' + S.target ? S._tuCmp : { st: 'load' })}</div></section>` : ''}
      <div class="tu-chips" role="group" aria-label="분야"><button type="button" data-tucat="all" aria-pressed="${on === 'all'}">전체</button>${CATS.map(c => `<button type="button" data-tucat="${c[0]}" aria-pressed="${on === c[0]}">${c[1]}<small>${cnt[c[0]]}</small></button>`).join('')}</div>
      ${ch('mech', chMech(S, R))}${ch('mit', chMit(S, R))}${ch('rot', chRot(S, R))}${ch('live', chLive(S, R))}
      ${roleCk(S, R)}${checklist(S, R)}
      <p class="meta">판정은 로그 기록(시전·피격·버프·위치 1초 간격)으로 자동 계산한 것 — 경계에 걸친 건 조금 틀릴 수 있음. 공략 자리는 공략일지 카드 기준(역할 칸 T1·T2·H1·H2·D1~D4는 직업 순서로 정함).</p></div>`, { rp: 1 });
  }
  function bind(S, api) {
    U = api; const el = S.el;
    el.querySelectorAll('[data-tucat]').forEach(b => b.addEventListener('click', () => {
      S.tuCat = b.dataset.tucat; el.querySelectorAll('[data-tucat]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      el.querySelectorAll('[data-tuc]').forEach(s => { s.hidden = S.tuCat !== 'all' && s.dataset.tuc !== S.tuCat; });
    }));
    { const pb = el.querySelector('.tu-ppt'); if (pb) pb.addEventListener('click', () => ppt(S)); }
    el.querySelectorAll('.tu-dpp').forEach(b => b.addEventListener('click', () => ppt(S, b.dataset.dk)));
    { const cb = el.querySelector('.tu-cmp'); if (cb) { const pr = cmpLoad(S); if (pr && S._tuCmp.st === 'load') { const iv = setInterval(() => { if (!cb.isConnected || S._tuCmp.st !== 'load') { clearInterval(iv); return; } cmpFill(S); }, 700); pr.then(() => { clearInterval(iv); if (cb.isConnected) cmpFill(S); }); } } }
    { const ck = el.querySelector('.tu-check'); if (ck) ck.querySelectorAll('[data-tuck]').forEach(c => c.addEventListener('change', () => ckSave(S, ck))); }
  }
  /* ================= 한눈에 보기 (슬라이드) =================
   * 장면이 있는 장 = 오른쪽에 리플레이 자동 재생, 아래 해설 줄이 리플레이 시간에 맞춰 하나씩 켜짐 */
  function castStart(S, n, t) {
    const sum = S.opt.replay || {}; let best = null;
    (sum.bossCasts || []).forEach(c => { if (c[1] === n && c[2] === 'begin' && c[0] <= t + 200 && c[0] >= t - 15000 && (!best || c[0] > best)) best = c[0]; });
    if (best == null) (sum.ec || []).forEach(c => { if (c[1] === n && c[0] <= t + 200 && c[0] >= t - 15000 && (!best || c[0] > best)) best = c[0]; });
    return best;
  }
  // 방향 기술 조감도: 보스(위가 정면) · 써야 했던 구역(초록) · 실제로 선 곳(빨간 점)
  function posiMap(S, P) {
    const SN = { r: '후방', f: '측면', front: '정면' }, L = P.bad.slice(0, 3);
    const one = r => { const zone = r.need === 'r' ? '<path d="M50 50 L22 78 A40 40 0 0 0 78 78 Z" fill="#1f9d5533" stroke="#1f9d55" stroke-width="1.5"/>' : '<path d="M50 50 L22 22 A40 40 0 0 0 22 78 Z" fill="#1f9d5533" stroke="#1f9d55" stroke-width="1.5"/><path d="M50 50 L78 22 A40 40 0 0 1 78 78 Z" fill="#1f9d5533" stroke="#1f9d55" stroke-width="1.5"/>';
      const me = r.side === 'r' ? [50, 84] : r.side === 'f' ? [86, 50] : [50, 14];
      return `<figure class="tp-pm"><svg viewBox="0 0 100 100" width="100%" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="#f4f2fa" stroke="#d9d4ea"/>${zone}<circle cx="50" cy="50" r="11" fill="#3b3170"/><path d="M50 30 L44 40 L56 40 Z" fill="#e5484d"/><text x="50" y="9" text-anchor="middle" font-size="7" font-weight="800" fill="#8a8796">정면</text><circle cx="${me[0]}" cy="${me[1]}" r="7" fill="#e5484d" stroke="#fff" stroke-width="2.5"/></svg><figcaption><b>${U.mmss(r.a.t)}</b> ${U.esc(U.abName(S, r.a.g))}<small>${SN[r.need]} 기술 → ${SN[r.side] || '?'}에서</small></figcaption></figure>`; };
    return `<div class="tp-pmw"><p class="tp-k">조감도 <small>초록 = 써야 하는 곳 · 빨간 점 = 내가 선 곳 · 보스 위쪽이 정면</small></p><div class="tp-pms">${L.map(one).join('')}</div></div>`;
  }
  function beats(S, R, ref) {
    const B = [], nm = g => U.abName(S, g), push = (t, k, x) => { if (t != null && x) B.push({ t: Math.max(0, t), k, x }); };
    const cast = (n, t) => { const c = castStart(S, n, t); if (c != null && t - c > 400) push(c, 'cast', `보스가 「${n}」 시전 시작 — ${sec(t - c)} 뒤에 터짐`); };
    if (ref.k === 'mech' || ref.k === 'vuln') {
      const m = ref.m; if (ref.k === 'mech') cast(m.n, m.t);
      const mm = ref.k === 'mech' ? miniMap(S, m) : null;
      if (mm) { push(m.t - 2600, 'me', mm.lines[0]); push(m.t - 1800, 'me', mm.lines[1]); }
      push(m.t, 'hit', ref.k === 'vuln' ? `「${m.n}」 디버프 붙음 — ${sec(m.d)} 동안 받는 피해 증가` : m.k === 'spl' ? `쾅 — ${(m.car || []).join('·')}에게 찍힌 「${m.n}」에 같이 맞음${m.amt ? ` (${U.num(m.amt)})` : ''}` : `쾅 — 「${m.n}」에 맞음${m.amt ? ` (${U.num(m.amt)})` : ''}`);
      if (mm && mm.lines[2]) push(m.t + 600, 'fix', mm.lines[2] + (mm.ans ? ' → 화면의 초록 화살표 끝이 정답 자리' : ''));
      const h = ref.k === 'mech' ? howCard(S, m.n) : []; if (h[0]) push(m.t + 1400, 'fix', '정답: ' + h[0]); if (h[1]) push(m.t + 2200, 'fix', h[1]);
    } else if (ref.k === 'death') {
      const l = ref.l; cast(l.sk, l.x.kb ? l.x.kb.t : l.t);
      l.x.ev.slice(-4).forEach(h => push(h.t, 'hit', `「${nm(h.g)}」 ${h.amt ? '−' + U.num(h.amt) : '맞음(피해 0)'}${h.hpB != null ? ` (맞기 전 HP ${Math.round(h.hpB)}%)` : h.hpA != null ? ` (맞은 뒤 HP ${Math.round(h.hpA)}%)` : ''}`));
      push(l.t, 'dead', `쓰러짐 — ${l.x.why}`);
      if (l.x.mit.length || l.ready.length) push(l.t + 500, 'me', `켜져 있던 경감: ${l.x.mit.length ? l.x.mit.map(a => a.n).join(' · ') : '없음'}${l.ready.length ? ` · 쓸 수 있었던 내 것: ${l.ready.join(' · ')}` : ''}`);
      const dm = l.sk ? miniMap(S, { t: l.t, n: l.sk }) : null; if (dm && dm.ans) push(l.t + 300, 'fix', dm.lines[2] + ' → 초록 화살표 끝이 정답 자리');
      howDeath(S, l).slice(0, 2).forEach((x, i) => push(l.t + 1200 + i * 800, 'fix', (i ? '' : '다음엔: ') + x));
    } else if (ref.k === 'mit') {
      const r = ref.r; if (r.ready.length) push(r.t - 8000, 'fix', `지금부터 7초 안에 「${r.ready[0]}」 넣을 타이밍`);
      cast(r.n, r.t);
      push(r.t, 'hit', `「${r.n}」 발동 — 1인 ${U.num(r.avg)} · 켜져 있던 경감: ${r.mine.concat(r.others).join(' · ') || '없음'}`);
      if (r.dead.length) push(r.t + 400, 'dead', `이 공격에 ${r.dead.join('·')} 쓰러짐`);
      push(r.t + 1000, 'fix', r.ready.length ? `「${r.ready[0]}」 하나만 있었어도 ${r.tb ? '탱버 피해가 크게 줄었음' : '파티 전체 피해가 줄었음'}` : '이때 내 경감은 다 쿨 — 앞에서 아끼기');
    } else if (ref.k === 'mitw') {
      const w = ref.w; push(w.t, 'me', `「${w.n}」 사용 — 그런데 켜진 동안 큰 공격이 없음`); push(w.end, 'hit', `「${w.n}」 효과 끝 — 허공에 씀`);
      if (w.next) { cast(w.next.n, w.next.t); push(w.next.t, 'fix', `진짜 큰 공격은 여기 — 「${w.next.n}」. 이 직전에 썼어야 함`); }
    } else if (ref.k === 'combo') {
      // 콤보 끊김: 그 사람이 쓴 GCD마다 멈추고 강조 (끼워 넣은 기술은 빨강)
      const c = ref.c, bad = new Set(c.inter || []);
      (c.before || []).forEach(q => push(q.t, bad.has(q) ? 'hit' : 'me', bad.has(q) ? `「${nm(q.g)}」 — 콤보 사이에 끼운 기술 (여기서 끊김)` : `「${nm(q.g)}」 사용`));
      push(c.t, 'hit', comboLine(S, c).replace(/^\d+:\d{2}\s+/, ''));
      push(c.t + 600, 'fix', `정답 순서: ${c.chain.map(g => `「${nm(g)}」`).join(' → ')}`);
      push(c.t + 1200, 'fix', '콤보 중간엔 다른 무기 기술(GCD)을 끼우지 않기 · 움직일 땐 능력 기술로 메우기');
    } else if (ref.k === 'posi') {
      // 방향 기술: 놓친 순간마다 멈추고 '어디서 써야 했는데 어디서 썼는지'
      const SN = { r: '후방', f: '측면', front: '정면' };
      ref.P.bad.slice(0, 4).forEach(r => { push(r.a.t, 'hit', `「${nm(r.a.g)}」 — ${SN[r.need]} 기술인데 ${SN[r.side] || '다른 곳'}에서 씀`); push(r.a.t + 500, 'fix', `보스 ${SN[r.need]}${r.need === 'r' ? '(등 뒤)' : '(옆구리)'}로 미리 이동 · 못 가면 진북`); });
    } else if (ref.k === 'gap') {
      const g = ref.g; push(g.t, 'me', `마지막 GCD ${g.be ? `「${nm(g.be)}」` : ''} — 여기서 손이 멈춤`);
      if (g.during.length) push(g.t + Math.min(1500, g.d / 3), 'cast', `그 사이 보스: ${g.during.join(', ')} → 피하느라 멈춘 듯`);
      push(g.t + g.d, 'hit', `다음 GCD ${g.af ? `「${nm(g.af)}」` : ''} — ${sec(g.d)} 비었음`); push(g.t + g.d + 700, 'fix', '움직이면서도 쓸 수 있는 기술로 GCD 이어 가기');
    }
    return B.sort((a, b) => a.t - b.t);
  }
  const hasRp = S => !!(S.opt.replay && S.opt.replay.pos && Object.keys(S.opt.replay.pos).length && window.JamReplay);
  const PK = { cast: ['📢', '#f2b33d'], me: ['🧍', '#7b4fd6'], hit: ['💥', '#e5484d'], dead: ['💀', '#b3123b'], fix: ['✅', '#1f9d55'] };
  const beatHtml = B => `<ol class="tp-beats">${B.map((b, i) => `<li data-bt="${b.t}" data-i="${i}" data-k="${b.k}" style="--bc:${PK[b.k][1]}"><span class="tp-bt">${U.mmss(b.t)}</span><span class="tp-bi">${PK[b.k][0]}</span>${beatX(b.x)}</li>`).join('')}</ol>`;
  // 해설 한 줄 → 굵은 제목 + 요점 점 목록 (긴 문장 대신)
  const beatX = x => { const L = ptsOf(x, 6); if (L.length < 2 || String(x).length < 46) return `<span class="tp-bx"><span>${U.esc(x)}</span></span>`; /* 안쪽 span: .tp-bx가 세로 flex라 글·「기술」 칸이 줄마다 쪼개지던 것 막음 */ return `<span class="tp-bx"><b>${U.esc(L[0])}</b><ul class="tp-pts">${L.slice(1, 5).map(q => `<li>${U.esc(q)}</li>`).join('')}</ul></span>`; };
  const bl = L => `<ul>${L.filter(Boolean).map(x => `<li>${U.esc(x)}</li>`).join('')}</ul>`;
  const ol = L => `<ol>${L.filter(Boolean).map(x => `<li>${U.esc(x)}</li>`).join('')}</ol>`;
  // 리플레이가 없는 장(콤보·버스트): 아이콘 줄
  // 쿨기 막대: 전투 전체에 쓴 순간(금색 칸) · 쿨 돌아왔는데 놀린 구간(빨강) · 쓰러져 있던 구간(회색)
  function cdBar(S, R, c, big) {
    const D0 = Math.max(1, S.wipeT != null ? S.wipeT : S.dur), P = t => Math.max(0, Math.min(100, t / D0 * 100)).toFixed(2), nm = U.abName(S, c.g);
    const segs = c.segs.map(([a, b]) => `<i class="cdi" style="left:${P(a)}%;width:${(P(b) - P(a)).toFixed(2)}%" title="${U.mmss(a)}~${U.mmss(b)} 쿨 돌아왔는데 안 누름 (${sec(b - a)})"${big ? '' : ` data-rp="${Math.round(a)}"`}></i>`).join('');
    const dead = (R.rot.dead || []).map(([a, b]) => `<i class="cdd" style="left:${P(a)}%;width:${(P(Math.min(b, D0)) - P(a)).toFixed(2)}%" title="쓰러져 있음"></i>`).join('');
    const ups = c.times.map(t => `<i class="cdu" style="left:${P(t)}%;width:${(Math.min(100, (t + c.cd * 1000) / D0 * 100) - P(t)).toFixed(2)}%" title="${U.mmss(t)} 사용 → ${U.mmss(t + c.cd * 1000)}까지 쿨"><b></b></i>`).join('');
    return `<div class="cdr${c.lost ? ' bad' : ''}"><div class="cdn">${ic(S, c.g, big ? 40 : 28)}<span><b>${U.esc(nm)}</b><small>쿨 ${c.cd}초 · ${c.uses} / ${c.max}번${c.lost ? ` · <em>${c.lost}번 손해</em>` : ''}</small></span></div>
      <div class="cdt">${dead}${ups}${segs}</div><div class="cdx">${c.idle >= 2000 ? `놀림 <b>${sec(c.idle)}</b>` : '<span class="ok">바로바로 씀</span>'}</div></div>`;
  }
  function cdBlock(S, R, big, only) {
    const L = (only ? [only] : (R.rot.cdl || []).slice(0, big ? 6 : 10)); if (!L.length) return '';
    const D0 = Math.max(1, S.wipeT != null ? S.wipeT : S.dur), ticks = []; for (let t = 0; t <= D0; t += 60000) ticks.push(`<span style="left:${(t / D0 * 100).toFixed(2)}%">${U.mmss(t)}</span>`);
    return `<div class="cdw${big ? ' big' : ''}">${L.map(c => cdBar(S, R, c, big)).join('')}<div class="cdr cdax"><div class="cdn"></div><div class="cdt ax">${ticks.join('')}</div><div class="cdx"></div></div>
      <p class="cdlg"><i class="u"></i>누른 뒤 쿨 도는 중 <i class="i"></i>쿨 돌아왔는데 안 누름 <i class="d"></i>쓰러져 있음</p></div>`;
  }
  // 쿨기 조언: 제일 아쉬운 구간 + 그 구간이 왜 생겼는지(부활 직후 · 전투 시작 · 버스트 기다림)
  function cdTips(S, R) {
    const L = (R.rot.cdl || []).filter(c => c.worst && c.worst[1] - c.worst[0] >= 5000); if (!L.length) return '';
    const DI = R.rot.dead || [], tips = [];
    L.slice(0, 3).forEach(c => { const [a, b] = c.worst, n = U.esc(U.abName(S, c.g));
      const rev = DI.find(([x, y]) => Math.abs(y - a) < 2500), start = a <= 16000, syn = (U.bursts(S) || []).find(w => w.s >= b - 2500 && w.s <= b + 4000);
      tips.push(`<li><b>${U.mmss(a)}~${U.mmss(b)}</b> 「${n}」 ${sec(b - a)} 놀림 — ${rev ? '부활하고 나서 바로 안 씀 → <em>일어나면 쿨기부터 확인</em>' : start ? '시작하고 한참 뒤에 처음 씀 → <em>오프너에 넣기</em>' : syn ? '시너지를 기다린 것 같음 → 기다리는 게 20초 넘으면 <em>그냥 먼저 쓰는 게 이득</em>' : '쿨 돌아온 걸 놓침 → <em>아래 「놓치지 않는 법」 중 하나 골라 보기</em>'}</li>`); });
    return `<div class="cdtip"><p>제일 아쉬운 순간</p><ul>${tips.join('')}</ul><p style="margin-top:calc(1*var(--u,8px))">놓치지 않는 법 — 나한테 맞는 걸 골라 보세요</p><ul>${remind(U.abName(S, L[0].g)).map(x => `<li>${kwHi(U.esc(x))}</li>`).join('')}</ul></div>`;
  }
  // 쿨 놓침 조언: 핫바 하나로 끝내지 말고 여러 방법
  // 팁 문장의 중요한 말(앞 머리말 · 「기술」 · 숫자·키·도구 이름)을 보라색 굵게
  function kwHi(h) { return h.replace(/^([^:：]{1,8})([:：])/, '<em>$1</em>$2').replace(/「[^」]{1,30}」/g, m => `<em>${m}</em>`).replace(/(Shift\+\d|\d+\s?~\s?\d+|\d+\s?(?:분|초|번)|나무인형|ACT 쿨 타이머|핫바|시너지|오버레이)/g, '<em>$1</em>').replace(/<em>([^<]*)<em>([^<]*)<\/em>([^<]*)<\/em>/g, '<em>$1$2$3</em>'); }
  function remind(n) { return [`의식하기: 「${n}」 쿨이 도는 시간을 보스 기믹과 짝지어 외우기 (예: 이 기믹 직후엔 「${n}」)`, '키 바꾸기: 자주 놓치는 기술은 손이 제일 쉽게 가는 키(1~4, Shift+1 등)에 — 핫바 위치를 다 옮길 필요는 없음', '알림: 게임 설정에서 핫바 「사용 가능 시 강조」 켜기, 또는 ACT 쿨 타이머(소리) 오버레이에 이 기술만 등록', '묶기: 2분 기술끼리 한 줄에 모아 두고 「시너지 → 이 줄 다 누르기」를 한 세트로', '연습: 나무인형에서 쿨 돌 때마다 바로 누르는 연습 5분 — 손이 먼저 기억하게']; }
  function seqHtml(S, ref) {
    if (ref.k === 'cd') return cdBlock(S, R0, true, ref.c);
    if (ref.k === 'combo') { const c = ref.c; return `<div class="tp-seqw"><p class="tp-k">내 순서</p><div class="tu-seq">${c.before.map(q => ic(S, q.g, 64, c.inter.includes(q) ? 'bad' : '')).join('<i>›</i>')}<i>›</i>${ic(S, c.g, 64, 'bad2')}</div><p class="tp-k">이렇게</p><div class="tu-seq">${c.chain.map((g, i) => ic(S, g, 64, c.missing.includes(g) ? 'need' : '') + (i < c.chain.length - 1 ? '<i>›</i>' : '')).join('')}</div><p class="tp-note">빨강 = 콤보를 끊은 기술 · 초록 = 빠뜨린 단계</p></div>`; }
    if (ref.k === 'burst') { const b = ref.b, BIG = new Set(R0.rot.bigUsed); return `<div class="tp-seqw"><p class="tp-k">내 순서 (${U.mmss(b.s)}부터)</p><div class="tu-seq">${b.seq.slice(0, 12).map(a => `<span class="tu-st">${ic(S, a.g, a.gcd ? 52 : 40, BIG.has(a.g) || U.BURST.has(a.g) ? 'gold' : '')}<small>+${Math.max(0, Math.round((a.t - b.s) / 1000))}초</small></span>`).join('')}</div><p class="tp-k">빠진 큰 기술</p><div class="tu-seq">${b.miss.length ? b.miss.map(m => `<span class="tu-st">${ic(S, m.g, 52, 'need')}<small>${U.mmss(m.at)}에 따로</small></span>`).join('') : '<span class="tp-note">없음 — GCD 수만 모자람</span>'}</div><p class="tp-note">금색 = 버스트 기술 · GCD ${b.got} / ${b.want}번</p></div>`; }
    return '';
  }
  let R0 = null;
  const good = (kick, color, title, text) => `<div class="tp-good"><div><div class="tp-kick" style="color:${color}">${kick}</div><h2>${title}</h2><p class="tp-big">${text}</p><p class="tp-sub">이대로만 하면 됨 👏</p></div>${jst('참 잘했어요', '이대로만!', 'big')}</div>`;
  /* ---------- 스킬 아이콘: 글에 「스킬 이름」이 나오면 앞에 아이콘을 붙임 (모든 직업) ---------- */
  const ROLEID = { '견제': 7549, '정신 교란': 7560, '앙갚음': 7535, '철벽 방어': 7531, '피의 갈증': 7542, '진북': 7546, '거리 유지': 7548,
    '요정의 광휘': 16538, '야전치유진': 188, '전개전술': 3585, '신성한 보호막': 3540, '결연한 수호자': 7385, '뿌리치기': 7388, '어둠의 포교자': 16471, '빛의 심장': 16160, '방랑하는 음악가': 7405, '책략가': 16889, '수세의 삼바': 16012, '절제': 16536, '케이라콜레': 24298, '전체론': 24310, '판하이마': 24311, '운명의 수레바퀴': 3613 };
  // 파티원이 실제로 쓴 기술(이 판 기록)도 이름 → 아이콘 (보스 기술은 제외: 보스는 파티원이 아니라 안 걸림)
  let KITN = null;
  const kitN = () => { if (KITN) return KITN; KITN = new Map(); const walk = x => { if (Array.isArray(x)) { if (typeof x[0] === 'number' && typeof x[1] === 'string') { if (!KITN.has(x[1])) KITN.set(x[1], x[0]); } else x.forEach(walk); } else if (x && typeof x === 'object') Object.values(x).forEach(walk); }; walk(window.JAM_JOBKIT || {}); const r = KITN; if (!window.JAM_JOBKIT) KITN = null; return r; }; // 직업 데이터가 아직 안 왔으면 다음에 다시 만듦
  function skMap(S) {
    // 데이터(직업표·리플레이·이 판 기술)가 늦게 오면 예전 목록이 굳어서 아이콘이 빠졌음 → 준비 상태가 바뀌면 다시 만듦
    const rp0 = S.opt && S.opt.replay, sk = [S.target, !!window.JAM_JOBKIT, rp0 ? (rp0.players || []).length : 0, S.A && S.A.acts ? S.A.acts.length : 0, S.ab ? S.ab.size : 0].join('|');
    if (S._skN && S._skNk === sk) return S._skN; S._skNk = sk; const m = new Map();
    Object.entries(ROLEID).forEach(([n, g]) => m.set(n, { g }));
    kitN().forEach((g, n) => m.set(n, { g }));
    try { const rp = S.opt && S.opt.replay; ((rp && rp.players) || []).forEach(p => (p.casts || []).forEach(c => { if (Array.isArray(c) && c[1] && c[2] && !m.has(c[2])) m.set(c[2], { g: c[1] }); })); } catch (e) { }
    if (S.A && S.A.acts) S.A.acts.forEach(a => { const n = U.abName(S, a.g), ab = S.ab && S.ab.get(a.g); if (n) m.set(n, { g: a.g, ic: ab && ab.icon }); });
    return (S._skN = m);
  }
  const SKCSS = '.skn{white-space:nowrap;cursor:help}.skn .skim{display:inline-block;width:1.3em;height:1.3em;vertical-align:-.28em;border-radius:.22em;margin:0 .12em 0 .05em;box-shadow:0 1px 3px rgba(0,0,0,.25)}.bsn{cursor:help;text-decoration:underline dotted;text-decoration-thickness:.09em;text-underline-offset:.22em;text-decoration-color:#d6113f}.tpl{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:.2em;font-weight:900;color:#fff!important;background:#2f7bf0!important;opacity:1!important;box-shadow:0 2px 8px rgba(47,123,240,.35);border-radius:99px;padding:.15em .55em;margin:0 .15em;font-size:.92em;line-height:normal;white-space:nowrap}.rv .tpl{padding:calc(8px + .15em) 12px;line-height:normal}.tpl:hover{background:#1a5fd0!important}#jtip{position:fixed;z-index:2147483700;max-width:360px;background:#1b1631;color:#f1eefb;border-radius:12px;padding:10px 14px;font-size:13px;line-height:1.5;box-shadow:0 12px 32px rgba(0,0,0,.4);pointer-events:none}#jtip b{font-size:14px}#jtip .k{display:block;font-size:11px;color:#b9a6ee;font-weight:800;margin:2px 0 4px}#jtip p{margin:0}#jtip ol{margin:6px 0 0;padding-left:18px}#jtip li{margin:2px 0}.tu-q{margin:10px 0 0;padding:9px 12px;border:1px dashed #c9bfe6;border-radius:10px;background:#faf8ff;color:#4a4064;font-size:13px}.tu-q b small{font-weight:700;color:#8a80a6;margin-left:6px}.tu-q ul{margin:6px 0 0;padding-left:18px}.tu-q li{margin:3px 0}';
  // 보스 기술(공략 카드가 있는 것) → 점선 밑줄 + 마우스 대면 설명 / 시간 + 기술 → 누르면 그 순간 리플레이
  const bossOf = (S, n) => { const C = S._bsk || (S._bsk = new Map()); if (C.has(n)) return C.get(n); let f = null; try { const L = window.JamNoteLink, r = L && L.raidOf(U.zoneOf(S)); f = r ? L.cardOf(r, n) : null; } catch (e) { } C.set(n, f); return f; };
  function skx(S, html, o) {
    if (!html || !S) return html; let m; try { m = skMap(S); } catch (e) { return html; }
    if (!document.getElementById('sk-css')) { const st = document.createElement('style'); st.id = 'sk-css'; st.textContent = SKCSS; document.head.appendChild(st); }
    tipInit(); const rp = o && o.rp && S.opt && S.opt.replay; if (rp) window._jamTuS = S; const z = U.esc(U.zoneOf(S));
    return String(html).replace(/>([^<]+)</g, (all, t) => {
      if (t.indexOf('「') < 0) return all;
      let x = t.replace(/「([^」<>]{1,24})」/g, (q, n) => { const e = m.get(n);
        if (e) { const im = U.icon(S, e.g, e.ic); return `<span class="skn" data-ska="${e.g}" data-n="${n}" data-j1 data-jtip="${U.esc(skTip(e.g, n))}">${im ? im.replace('<img ', '<img class="skim" ') : ''}「${n}」</span>`; }
        const f = bossOf(S, n); return f ? `<span class="bsn" data-bsk="${n}" data-z="${z}" data-j1 data-jtip="${U.esc(bsTip(f, n))}">「${n}」</span>` : q; });
      if (rp) x = x.replace(/(^|[^\d:~])(\d{1,2}):(\d{2})(?=\s*(?:<span class="(?:bsn|skn)"|「))/g, (q, p0, mm, ss) => `${p0}<button type="button" class="tpl" data-rpt="${Math.max(0, (+mm * 60 + +ss) * 1000 - 3000)}">▶ ${mm}:${ss}</button>`);
      return '>' + x + '<'; });
  }
  // 말풍선 글 (사이트 공통 유리 말풍선이 data-jtip을 읽음)
  const tipTx = h => { const q = document.createElement('div'); q.innerHTML = String(h || ''); return q.textContent.replace(/\s+/g, ' ').trim(); };
  const cut = (t, n) => t.length > n ? t.slice(0, n - 1) + '…' : t;
  // 한 줄 요약: 기술 이름·괄호 머리 떼고 첫 마디만, 45자 안쪽에서 낱말 단위로 자름
  const tip1 = (t, n) => { let x = String(t || '').replace(/[A-F0-9]{6,}.*$/, '').replace(/\s+/g, ' ').trim().replace(/^\[[^\]]{1,20}\]\s*/, ''); // 「[대격진 전조] …」처럼 머리말 괄호를 먼저 떼야 「전조] …」가 안 남음
    if (n) { const k = String(n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); x = x.replace(new RegExp('^\\s*[\\[「【]?\\s*' + k + '\\s*[\\]」】]?\\s*[:：—\\-·]?\\s*'), ''); }
    x = x.replace(/^\[[^\]]{1,20}\]\s*/, '').split(/(?<=[.다요음함])(?<!다음|처음|지금|조금|마음|[\s:：]다)\s|\s—\s|\s·\s|;|\n|(?<=\))\s(?=→)/)[0].replace(/[.。]$/, '').trim();
    x = x.replace(/^[^\[\]「」]{0,30}\]\s*/, '').trim(); // 「[이름 → 다른 이름] …」에서 남은 「… ]」 꼬리
    if (x.length > 62) { const c = x.slice(0, 62); let i = Math.max(c.lastIndexOf(', '), c.lastIndexOf('): '), c.lastIndexOf(': '), c.lastIndexOf(' · ')); let cl = true; if (i < 28) { i = c.lastIndexOf(' '); cl = false; } x = (i > 20 ? c.slice(0, i + (c[i] === ')' ? 1 : 0)) : c.slice(0, 61)).replace(/[,:·\s]+$/, '') + (cl ? '' : '…'); }
    return x; };
  function bsTip(f, n) { const c = f.card || {}, st = (c.steps || []).map(tipTx).filter(Boolean), k = String(n).replace(/\s+/g, ''), hit = st.find(x => x.replace(/\s+/g, '').includes(k));
    return `「${n}」 ${tip1(hit || tipTx(c.cap) || st[0] || tipTx(c.h), n) || '공략 카드 있음'}`; }
  function skTip(g, n) { const D = window.JAM_DESC_A; if (!D && !document.querySelector('script[data-kodesc]')) { const sc = document.createElement('script'); sc.src = './ko-desc.js?v=20261207a'; sc.dataset.kodesc = '1'; document.head.appendChild(sc); }
    // 게임 설명문에 섞여 온 색 코드(F201F4F201F5…0101)·레벨별 숫자 묶음(1515151510초)을 걷어 냄 — 안 걷으면 설명이 통째로 잘려 말풍선이 안 떴음(예: 앙갚음)
    const v = D && D[g], cl = v ? tipTx(v).replace(/F201F[0-9A-F](?:F201F[0-9A-F])?/g, '').replace(/0101(?=[을를이가와과의에은는로,.\s:)]|$)/g, '').replace(/\d{6,}(?=\s?(?:초|%|m|분))/g, m => m.slice(-2)).split(/(?<=[.。])\s/)[0] : '';
    return `「${n}」 ${(cl && tip1(cl)) || '내 기술'}`; }
  // 마우스 대면 설명 (보스 기술 = 공략 카드 · 내 기술 = 게임 설명문) — 페이지·PPT 어디서나
  function tipInit() {
    if (window._jtip) return; const d = document.createElement('div'); d.id = 'jtip'; d.hidden = true; window._jtip = d;
    const tx = h => { const q = document.createElement('div'); q.innerHTML = String(h || ''); return q.textContent.replace(/\s+/g, ' ').trim(); };
    document.addEventListener('pointerover', e => { const x = e.target.closest && e.target.closest('[data-ska]'); if (x && window.JAM_DESC_A) x.setAttribute('data-jtip', skTip(x.dataset.ska, x.dataset.n || '')); }, true);
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-rpt]'); if (!b) return; const S = window._jamTuS; if (!S || !S.opt || !S.opt.replay || !window.JamFB || !window.JamFB.popReplay) return; e.stopPropagation(); e.preventDefault();
      // 그 사람만 밝게 · ▶ 시간(실수 순간)에서 멈추고 강조 → 클릭으로 이어 보기
      const R0 = S.opt.replay, st = +b.dataset.rpt + 3000, an = b.dataset.rpa ? { n: b.dataset.rpa, t: st } : null;
      window.JamFB.popReplay(R0, +b.dataset.rpt, U.zoneOf(S), { focus: R0._num2act ? R0._num2act[S.target] : S.target, stopAt: st, note: b.dataset.rpn || '이 순간', ans: an }); }, true);
  }
  const ensureCss = () => { if (!document.getElementById('tu-css')) { const st = document.createElement('style'); st.id = 'tu-css'; st.textContent = CSS; document.head.appendChild(st); } };
  // 여는 장: 단기속성반·장기집중반 공통 표지
  function opener(kind, me, job, zone, meta) {
    const L = kind === 'long' ? ['📚', '장기집중반', '그날 공략 전체를 한 사람 기준으로'] : ['⚡', '단기속성반', '이 트라이 한 판을 장면별로'];
    return { cls: 'tp-open', html: `<div class="tpo"><i class="tpo-r r1"></i><i class="tpo-r r2"></i><i class="tpo-r r3"></i>
      <div class="tpo-c"><div class="tpo-k">1:1 과외</div><h1 class="tpo-t"><span>${L[0]}</span>${L[1]}</h1><p class="tpo-s">${L[2]}</p>
      <div class="tpo-who"><b>${U.esc(me)}</b><em>${U.esc(job)}</em></div><p class="tpo-m">${U.esc(zone)}${meta ? ` · ${U.esc(meta)}` : ''}</p></div>
      <p class="tpo-go">→ 키나 화면 오른쪽을 누르면 시작</p></div>` };
  }
  function deck(S, R) {
    R0 = R; const D = [], me = U.esc(R.me), job = U.esc(U.jobKo(R.job)), g = R.grade;
    const zone = U.esc(U.zoneOf(S)), nm = g => U.abName(S, g);
    const evc = (t, title, sub, c) => `<div class="tp-evc" style="--c:${c}"><button type="button" class="tp-evt" data-rpt="${Math.max(0, t - 3000)}">▶ ${U.mmss(t)}</button><div><b>${U.esc(title)}</b>${sub ? `<span>${U.esc(sub)}</span>` : ''}</div></div>`;
    // 0. 여는 장 (표지)
    { const rp = S.opt && S.opt.replay, rl = S.opt && S.opt.ril && S.opt.ril.list, k = rp && rl ? rl.findIndex(q => String(q.id) === String(rp.id)) : -1;
      const day = rp && rp.start ? new Date(rp.start).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }) : '';
      D.push(opener('short', R.me, U.jobKo(R.job), U.zoneOf(S), [day, k >= 0 ? `${k + 1}트` : '', S.dur ? `전투 ${U.mmss(S.dur)}` : ''].filter(Boolean).join(' · '))); }
    // 1. 표지
    { const vs = CATS.map(c => g[c[0]]).filter(v => v != null), OV = vs.length ? Math.round(vs.reduce((a, b) => a + b, 0) / vs.length) : null;
      const M0 = R.mit, X0 = R.rot, noN = M0.rows.filter(r => r.st === 'none' && !r.weak).length;
      const SUM = { mech: R.mech.length ? `피할 수 있던 것 ${R.mech.length}번` : '기믹 실수 없음', mit: M0.rows.length ? `안 막은 강한 공격 ${noN}번 · 허공 ${M0.wasted.length}번` : '볼 공격 없음', rot: `콤보 끊김 ${X0.combo.length} · GCD 공백 ${sec(X0.idle || 0)}`, live: R.live.length ? `사망 ${R.live.length}번` : '안 죽음' };
      D.push({ cls: 'tp-cover', html: `<div class="tc">
        <div class="tc-hd"><div><div class="tp-kick">1:1 과외 · 단기속성반 · ${zone}</div><h1>${me} <small>${job}</small></h1></div>
          <div class="tc-ov" style="--gc:${GC(OV)}"><b>${GRADE(OV)}</b><span>종합 ${OV == null ? '-' : OV + '점'}</span></div></div>
        <div class="tc-mid">
          <div class="tc-hw">${R.top.length ? `<div class="tc-n"><b>${R.top.length}</b><span>오늘<br>고칠 것</span></div><p class="tc-vd">${U.esc(verdictOf(R))}</p>
            <ol>${R.top.map((h, i) => `<li style="--c:${CATN[h.cat][2]}"><em>${i + 1}</em><div><i>${CATN[h.cat][1]}</i><span>${U.esc(h.title)}</span></div></li>`).join('')}</ol>
            ${(() => { const gd = CATS.filter(c => g[c[0]] != null && g[c[0]] >= 90); return gd.length ? `<div class="tc-good"><p><b>👍 잘한 것</b>${gd.map(c => U.esc(c[1].slice(2))).join(' · ')}<span>이대로만!</span></p></div>` : ''; })()}`
            : `<div class="tc-allgood">${jst('참 잘했어요', '이대로만!', 'big')}<p>오늘은 고칠 게 없어요!<br><small>아래 장에서 잘한 점만 확인해요</small></p></div>`}</div>
          <div class="tc-gr">${CATS.map((c, k) => { const v = g[c[0]]; return `<div class="tc-g" style="--gc:${GC(v)};--d:${(.5 + k * .12).toFixed(2)}s"><span>${c[1]}</span><b>${GRADE(v)}</b><em>${v == null ? '볼 것 없음' : v + '점'}</em><i class="tc-bar"><u style="width:${v == null ? 0 : v}%"></u></i><small>${U.esc(SUM[c[0]])}</small>${v != null && v >= 90 ? jst('참 잘했어요', '', 'sm') : ''}</div>`; }).join('')}</div>
        </div>
        <div class="tc-st"><div class="tc-lg"><span>전투 흐름 · 10초 칸</span><i style="--c:#4cc38a">문제 없음</i><i style="--c:#f2b33d">경감 비움·콤보·공백</i><i style="--c:#e5484d">사망·피격</i><i style="--c:#b9b6c4">쓰러져 있음</i></div>${strip(S, R)}</div>
      </div>` }); }
    // 2. 숙제 한눈에
    if (R.top.length) D.push({ html: `<div class="tp-kick">오늘의 숙제</div><h2>이 ${R.top.length}개만 고치면 된다</h2><div class="tp-ov">${R.top.map((h, i) => `<div style="--c:${CATN[h.cat][2]}"><b>${i + 1}</b><span class="tu-chip">${CATN[h.cat][1]}</span><p>${U.esc(h.title)}</p></div>`).join('')}</div>` });
    // 3. 숙제마다
    // 사용자 요청: 앞(숙제)에서 본 것도 각 분야 장에서 생략하지 않고 다시 다 보여줌
    const done = { add() {}, has: () => false };
    const evSlide = (kick, title, color, what, how, ref, num) => {
      const B = ref && hasRp(S) && !['burst', 'cd'].includes(ref.k) ? beats(S, R, ref) : null, seq = ref ? seqHtml(S, ref) : '';
      const t0 = B && B.length ? Math.max(0, Math.min(B[0].t - 2500, (ref.l ? ref.l.t : ref.m ? ref.m.t : ref.r ? ref.r.t : ref.w ? ref.w.t : ref.g ? ref.g.t : ref.c || ref.P ? B[0].t + 3500 : B[0].t) - 6000)) : 0;
      const an = ref && ref.k === 'mech' ? { n: ref.m.n, t: ref.m.t } : ref && ref.k === 'death' && ref.l.sk ? { n: ref.l.sk, t: ref.l.t } : null;
      if (B && B.length) { D.push({ rp: { t0, B, an }, html: `<div class="tp-ev two rpx" style="--c:${color}"><div class="tp-l"><div class="tp-kick">${kick}</div><h2>${num ? `<span class="tp-num">${num}</span>` : ''}${U.esc(title)}</h2>
        <div class="tp-cap"><button type="button" class="tp-again">↺ 장면 다시</button><span>리플레이 시간에 맞춰 해설이 켜져 · 줄을 누르면 그 순간부터</span></div>${ref.k === 'combo' && seq ? `<div class="tp-cseq">${seq}</div>` : ref.k === 'posi' ? posiMap(S, ref.P) : ''}${beatHtml(B)}</div>
        <div class="tp-r"><div class="tp-rh"><p class="tp-wait">리플레이 준비 중…</p></div></div></div>` }); return; }
      D.push({ rp: null, html: `<div class="tp-ev${B && B.length || seq ? ' two' : ''}" style="--c:${color}"><div class="tp-l"><div class="tp-kick">${kick}</div><h2>${num ? `<span class="tp-num">${num}</span>` : ''}${U.esc(title)}</h2>
        ${what && what.length ? `<p class="tp-k">무슨 일</p>${bl(what)}` : ''}${how && how.length ? `<p class="tp-k">이렇게</p>${ol(how)}` : ''}</div>
        ${B && B.length ? `<div class="tp-r"><div class="tp-rh"><p class="tp-wait">리플레이 준비 중…</p></div><div class="tp-cap"><button type="button" class="tp-again">↺ 장면 다시</button><span>해설은 리플레이 시간에 맞춰 켜짐</span></div>${beatHtml(B)}</div>` : seq ? `<div class="tp-r">${seq}</div>` : ''}</div>` });
    };
    R.top.forEach((h, i) => { done.add(h.key); const n0 = D.length; evSlide(`숙제 ${i + 1} · ${CATN[h.cat][1]}`, h.title, CATN[h.cat][2], h.what, h.how, h.ref, i + 1); if (D.length > n0) D[D.length - 1].keys = [h.key]; });
    // 4. 분야별
    // ① 기믹
    const groups = []; R.mech.forEach(m => { const x = groups.find(q => q.n === m.n && q.k === m.k); if (x) x.L.push(m); else groups.push({ n: m.n, k: m.k, L: [m] }); });
    D.push({ html: groups.length ? `<div class="tp-kick" style="color:${CATN.mech[2]}">① 기믹·이동</div><h2>피할 수 있던 것 ${R.mech.length}번</h2><p class="tp-sub" style="color:#4a4658;font-weight:700">기술 이름에 마우스를 올리면 공략 설명 · ▶ 시간을 누르면 그 순간 리플레이</p><div class="tp-mc${groups.length === 1 ? ' one' : ''}" style="--n:${Math.min(groups.length, 2)}">${groups.map(x => `<div class="tp-mci"><em>${x.L.length}<small>번</small></em><div><b>${U.esc(x.k === 'vuln' ? `디버프 「${x.n}」` : x.k === 'carry' ? `내 「${x.n}」에 남이 휘말림` : `「${x.n}」`)}</b><p class="tp-mct">${x.L.map(m => `<button type="button" class="tp-evt" data-rpt="${Math.max(0, m.t - 3000)}" data-rpn="${U.esc(x.k === 'vuln' ? `디버프 「${x.n}」 붙음` : `「${x.n}」에 맞음`)}"${x.k === 'hit' || x.k === 'spl' ? ` data-rpa="${U.esc(x.n)}"` : ''}>▶ ${U.mmss(m.t)}</button>`).join('')}</p>${groups.length === 1 ? '<p class="tp-mch">이렇게 피해요</p>' : ''}${pts(mHow(S, x.n, groups.length === 1 ? 4 : 2), 4)}</div></div>`).join('')}</div>` : good('① 기믹·이동', CATN.mech[2], '기믹 실수 0번', '장판·징·디버프 처리 깔끔했음') });
    groups.filter(x => (x.k === 'hit' || x.k === 'spl') && !done.has('hit:' + x.n)).slice(0, 2).forEach(x => { const m = x.L[0], mm = miniMap(S, m); evSlide('① 기믹·이동', `${U.mmss(m.t)} 「${x.n}」 ${x.k === 'spl' ? '휘말림' : '피격'}`, CATN.mech[2], mm ? mm.lines : [], howCard(S, x.n), { k: 'mech', m }); });
    // ② 외생기
    const M = R.mit, ok = M.rows.filter(r => r.st === 'mine').length, pa = M.rows.filter(r => r.st === 'party').length, no = M.rows.filter(r => r.st === 'none' && !r.weak).length;
    D.push({ html: `<div class="tp-kick" style="color:${CATN.mit[2]}">② 외생기</div><h2>외생기 점수 <b style="color:${GC(M.score)}">${M.score == null ? '-' : M.score}</b></h2>${M.score != null && M.score >= 90 ? jst('참 잘했어요', '이대로만!', 'corner') : ''}
      <div class="tp-b2"><div class="tp-three tp-st2"><div><b style="color:#1f8a55">${ok}</b><span>✔ 내가 막음</span></div><div><b style="color:#8a7a3a">${pa}</b><span>○ 파티가 막음</span></div><div><b style="color:#d6113f">${no}</b><span>✘ 아무도 안 막음</span></div><div><b style="color:#e58a00">${M.wasted.length}</b><span>허공에 쓴 경감</span></div></div>
      <div class="tp-evs">${M.rows.filter(r => r.st === 'none' && !r.weak).slice(0, 3).map(r => evc(r.t, `「${r.n}」 아무도 안 막음`, r.ready.length ? `${U.mmss(Math.max(0, r.t - 8000))}~${U.mmss(Math.max(0, r.t - 1000))} 사이에 「${r.ready[0]}」` : '내 경감은 그때 쿨', '#d6113f')).join('')}
      ${M.never.length ? `<div class="tp-evc" style="--c:#d6113f"><span class="tp-evi">✘</span><div><b>한 번도 안 쓴 기본 경감기</b><span>${M.never.map(n => `「${U.esc(n)}」`).join(' · ')} — 제일 아픈 전체 공격에 1번이라도</span></div></div>` : ''}${(M.sug || []).length ? `<div class="tp-evbox"><p class="tp-k" style="margin-top:0">이때 썼으면 좋았음</p>${mitSug(S, R, 1)}</div>` : ''}${!no && !M.never.length && !(M.sug || []).length ? `<div class="tp-evc" style="--c:#1f8a55"><span class="tp-evi">✔</span><div><b>큰 공격은 다 막혔음</b><span>파티 경감 흐름 그대로 유지</span></div></div>` : ''}</div></div>` });
    // ③ 스킬
    const X = R.rot, wb = X.burst.slice().sort((a, b) => b.bad - a.bad)[0];
    D.push({ html: `<div class="tp-kick" style="color:${CATN.rot[2]}">③ 스킬 꼬임·순서</div><h2>딜사이클 ${g.rot == null ? '' : `<b style="color:${GC(g.rot)}">${GRADE(g.rot)}</b>`}</h2>${g.rot != null && g.rot >= 90 ? jst('참 잘했어요', '이대로만!', 'corner') : ''}
      <div class="tp-b2"><div class="tp-three tp-st2"><div><b>${X.combo.length}</b><span>콤보 끊김${X.comboN ? ` / ${X.comboN}` : ''}</span></div><div><b>${sec(X.idle || 0)}</b><span>GCD 공백</span></div><div><b>${X.burst.filter(b => b.bad > 0).length}</b><span>아쉬운 버스트</span></div><div><b>${X.intr.length}</b><span>시전 끊김</span></div></div>
      <div class="tp-evs">${[].concat(X.gaps.slice(0, 3).map(x => evc(x.t, `GCD ${sec(x.d)} 비움`, `${x.be ? `「${nm(x.be)}」` : '-'} 다음 → ${x.af ? `「${nm(x.af)}」` : '-'}까지 아무것도 안 누름${x.during.length ? ` · 그때 보스 ${x.during.slice(0, 2).map(q => `「${q}」`).join(' ')}` : ' · 기믹 없는 구간'}`, '#7b4fd6')),
        X.combo.slice(0, 2).map(c => evc(c.t, '콤보 끊김', comboLine(S, c).replace(/^\d+:\d{2}\s+/, ''), '#d6113f')), /* 앞 ▶ 시간 버튼과 겹치지 않게 글 속 시간은 뺌 */
        X.burst.filter(b => b.bad > 0).slice(0, 1).map(b => evc(b.s, `버스트 GCD ${b.got} / ${b.want}번`, b.miss.length ? `빠진 기술 ${b.miss.map(q => `「${nm(q.g)}」`).join(' ')}` : 'GCD 수만 모자람 — 이동 최소로', '#e58a00')),
        X.intr.slice(0, 1).map(x => evc(x.t, `「${nm(x.g)}」 시전 끊김`, '움직이기 직전엔 시전 시작 X', '#e58a00'))).slice(0, 5).join('') || `<div class="tp-evc" style="--c:#1f8a55"><span class="tp-evi">✔</span><div><b>손이 쉰 곳 없음</b><span>이대로 유지</span></div></div>`}</div></div>` });
    if ((X.cdl || []).length) { const lost = X.cdl.reduce((a, c) => a + c.lost, 0), idle = X.cdl.reduce((a, c) => a + c.idle, 0);
      D.push({ html: `<div class="tp-kick" style="color:${CATN.rot[2]}">③ 스킬 꼬임·순서</div><h2>쿨기 놀린 시간 ${lost ? `<b style="color:#d6113f">${lost}번 손해</b>` : ''}</h2>${!lost && idle < 20000 ? jst('참 잘했어요', '이대로만!', 'corner') : ''}<p class="tp-line">쿨이 돌아왔는데 안 누르고 있던 시간 — 큰 기술 ${X.cdl.length}개 합쳐 <b>${sec(idle)}</b></p>${cdBlock(S, R, true)}${cdTips(S, R)}` }); }
    if (X.combo.length && !done.has('combo')) evSlide('③ 스킬 꼬임·순서', '콤보 끊김', CATN.rot[2], X.combo.slice(0, 3).map(c => comboLine(S, c)), ['콤보 중간에 다른 무기 기술 금지'], { k: 'combo', c: X.combo[0] });
    if (wb && wb.bad >= 3 && !done.has('burst')) evSlide('③ 스킬 꼬임·순서', `${U.mmss(wb.s)} 버스트`, CATN.rot[2], [`GCD ${wb.got} / ${wb.want}번`], ['시너지 → 내 버프 → 큰 기술 순서로 20초 안에'], { k: 'burst', b: wb });
    // ④ 생존
    if (!R.live.length) D.push({ html: good('④ 생존·사망', CATN.live[2], '끝까지 안 죽음', '살아 있는 게 최고의 딜·힐') });
    else { const P = deathPick(S, R);
      // 요약 장 = 목차 카드(한 줄 요약) · 누르면 그 사망의 자세한 장으로. 자세한 장 번호는 아래에서 만든 뒤 채움
      const s0 = D.length; D.push({ html: '' }); const jx = [];
      P.forEach((p, i) => { const l = p.l, n0 = D.length, hk = 'death:' + l.sk; if (done.has(hk)) { const hd = D.find(d => (d.keys || []).includes(hk)); if (hd) { hd.keys.push('death@' + Math.round(l.t)); return; } } evSlide(`④ 생존·사망 · 꼭 고칠 사망 ${i + 1}`, `${U.mmss(l.t)} 「${l.sk}」 — 사망`, CATN.live[2], [l.x.why], howDeath(S, l), { k: 'death', l }); if (D.length > n0) { D[D.length - 1].key = 'death@' + Math.round(l.t); jx[i] = D.length - 1; } });
      P.forEach((p, i) => { if (jx[i] == null) { const hk = 'death:' + p.l.sk, k = D.findIndex(d => (d.keys || []).includes(hk)); if (k >= 0) jx[i] = k; } });
      D[s0].html = `<div class="tp-kick" style="color:${CATN.live[2]}">④ 생존·사망</div><h2>사망 ${R.live.length}번 — 꼭 고칠 ${P.length}개</h2>${R.live.some(l => !l.early) ? `<p class="tp-sub" style="color:#4a4658;font-weight:700">전멸 전 ${R.live.filter(l => l.early).length}번 · 전멸이 확정된 뒤 ${R.live.filter(l => !l.early).length}번 (뒤쪽은 덜 중요) · 카드를 누르면 자세한 장으로</p>` : '<p class="tp-sub" style="color:#4a4658;font-weight:700">카드를 누르면 자세한 장으로</p>'}<ol class="tp-dl2" style="--n:${Math.min(3, Math.max(2, P.length))}">${P.map((p, i) => `<li${jx[i] != null ? ` data-jump="${jx[i] + 1}" title="눌러서 자세히"` : ''} class="${p.l.early ? '' : 'late'}"><em>${i + 1}</em><div class="tp-dlt"><span>${U.mmss(p.l.t)}</span><b>「${U.esc(p.l.sk)}」</b></div><div class="tp-dlc">${p.tags.map(t => `<i class="tu-chip" style="background:${t[1]}">${U.esc(t[0])}</i>`).join('')}</div>${pts(p.l.x.why, 4)}${jx[i] != null ? '<small>자세히 →</small>' : ''}</li>`).join('')}</ol>${R.live.length > P.length ? `<p class="tp-line" style="opacity:.7">그 밖에: ${R.live.filter(l => !P.some(p => p.l === l)).map(l => `${U.mmss(l.t)} 「${U.esc(l.sk)}」`).join(' · ')}</p>` : ''}`; }
    // 역할 점검
    D.push({ html: `<div class="tp-kick">${{ T: '탱커', H: '힐러', D: '딜러' }[R.role] || ''} 점검</div><h2>${job}로서 꼭 볼 것</h2><div class="tp-list">${R.roleck.map(r => `<div><b><span class="tu-dot" style="background:${r[2] == null ? '#a3a0b5' : GC(r[2] * 100)}">${r[2] == null ? '?' : r[2] >= 0.8 ? '✓' : '!'}</span> ${U.esc(r[0])}</b><span>${U.esc(r[1])}</span></div>`).join('')}</div>` });
    { const kh = kitHtml(S, R, 1); if (kh) D.push({ cls: 'tp-kit', html: `<div class="tp-kick">${job} · Lv${U.lvOf(S) || '-'} 기준</div><h2>버스트 · 방향 · 콤보</h2><div class="tp-kitb">${kh}</div>` }); }
    // 잘한 판이랑 나란히 (불러와 있을 때만)
    if (S._tuCmp && S._tuCmp.st === 'ok' && S._tuCmp.key === S.code + '|' + S.target) D.push({ cls: 'tp-cmps', html: `<div class="tp-kick" style="color:#2f7bf0">잘한 판이랑 나란히</div><div class="tp-cmp">${cmpBody(S, S._tuCmp, true)}</div>` });
    // 마지막: 체크리스트
    const H = history(S, R), dn = ckDone(S, R);
    D.push({ cls: 'tp-end', html: `<button type="button" class="tp-esc" data-tpx><span>나가려면</span><kbd>Esc</kbd></button><div class="tp-kick">다음 트라이 전에</div><h2>숙제 체크</h2>${R.top.length ? `<div class="tu-check tp-ck"><p class="tu-ask">한 번씩 확인하면 체크해 주세요! ✍️ <span class="tu-cnt">${ckCnt(R.top.filter(h => dn.has(h.key)).length, R.top.length)}</span></p>${ckItems(R, dn)}</div>` : `<div class="tp-goodw">${jst('참 잘했어요', '이대로만!', 'big')}<p class="tp-big">숙제가 없어요 — 다음 판도 이대로!</p></div>`}${H.st === 'ok' ? `<p class="tp-k">지난 판(${H.n}트) 숙제</p>${H.items.map(x => `<p class="tp-line" style="color:${x.fixed ? '#1f8a55' : '#d6113f'}">${x.fixed ? '✔ 고쳤어요' : '✘ 또 나왔어요'} — ${U.esc(x.t)}</p>`).join('')}` : ''}` });
    // 표지 바로 뒤: 오늘 피드백 순서표 (슬라이드에서 자동으로 묶음)
    { const tx = h => String(h || '').replace(/<span class="tp-num">[^<]*<\/span>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const kickOf = d => tx((d.html.match(/class="tp-kick"[^>]*>([^<]*)/) || [])[1]), h2Of = d => tx((d.html.match(/<h2>([\s\S]*?)<\/h2>/) || [])[1]);
      const secOf = d => { const k = kickOf(d), m = k.match(/^숙제 (\d+)/);
        if (m) return { id: 'hw' + m[1], step: `숙제 ${m[1]}`, c: (d.html.match(/--c:([^;"]+)/) || [])[1], why: '오늘 제일 큰 손해 · 장면 보면서' };
        if (/^오늘의 숙제/.test(k)) return { id: 'ov', step: '숙제 한눈에', why: '오늘 고칠 것 먼저 머리에 넣기', what: `고칠 것 ${R.top.length}개` };
        if (/^①/.test(k)) return { id: 'mech', step: '① 기믹·이동', c: CATN.mech[2], why: '사망·전멸이랑 바로 이어짐' };
        if (/^②/.test(k)) return { id: 'mit', step: '② 외생기', c: CATN.mit[2], why: '파티 전체가 맞는 피해' };
        if (/^③/.test(k)) return { id: 'rot', step: '③ 딜사이클', c: CATN.rot[2], why: '콤보·공백·버스트 = 딜 손해' };
        if (/^④/.test(k)) return { id: 'live', step: '④ 생존·사망', c: CATN.live[2], why: '왜 죽었는지 장면으로 복습' };
        if (/점검$/.test(k)) return { id: 'role', step: '역할 점검', why: '직업 기본기 체크' };
        if (d.cls === 'tp-kit') return { id: 'kit', step: '버스트·방향·콤보', why: '이 레벨 기준 정답표', what: k };
        if (d.cls === 'tp-cmps') return { id: 'cmp', step: '잘한 판 비교', why: '잘한 판이랑 어디가 다른지', what: '같은 직업 잘한 판이랑 나란히' };
        if (d.cls === 'tp-end') return { id: 'end', step: '숙제 체크', why: '다음 트라이 전에 한 번 더', what: R.top.length ? `숙제 ${R.top.length}개 체크하고 다시 트라이` : '고칠 것 없음 · 이대로' };
        return { id: 'etc' + k, step: k || '기타', why: '' }; };
      const G = [];
      D.forEach((d, i) => { if (i < 2) return; const q = secOf(d), last = G[G.length - 1];
        if (last && last.id === q.id) { last.to = i; last.n++; return; }
        G.push(Object.assign(q, { from: i, to: i, n: 1, what: q.what || h2Of(d), rp: 0 })); });
      D.forEach((d, i) => { const x = G.find(g => i >= g.from && i <= g.to); if (x && d.rp) x.rp = 1; });
      // 1장 끼우면 뒤 번호가 하나씩 밀림 → 화면 번호 = 인덱스 + 2
      // 같은 분야끼리 한 줄로: 숙제 1·2·3 → '오늘 숙제', ①~④, 직업, 마무리
      G.forEach(g => { g.c = g.c || '#7b4fd6'; g.sl = g.from + 2 + (g.to > g.from ? '–' + (g.to + 2) : ''); g.jump = g.from + 1; });
      D.G = G;
      D.side0 = 3; D.splice(2, 0, { cls: 'tp-fo', html: `<div class="tp-kick">오늘 피드백 순서</div><h2>${G.length}단계로 같이 볼게요</h2>
        <ol class="tp-fo2" style="--rows:${Math.ceil(G.length / 2)}">${G.map((g, k) => `<li data-jump="${g.jump}" style="--c:${g.c}" title="눌러서 바로 가기"><em>${k + 1}</em><div><b>${U.esc(g.step)}</b><span>${U.esc(g.what)}${g.rp ? ' <i class="tp-forp">▶ 장면</i>' : ''}</span></div><small>${g.sl}장</small></li>`).join('')}</ol>
        <p class="tp-sub" style="color:#4a4658;font-weight:700">다음 장부터는 왼쪽 메뉴에서 골라서 바로 갈 수 있어요</p>` }); }
    return D;
  }
  const PCSS = `.tppt .tp-fo2{list-style:none;margin:calc(2*var(--u)) 0 0;padding:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-auto-flow:column;grid-template-rows:repeat(var(--rows,6),1fr);gap:calc(1.2*var(--u)) calc(2.4*var(--u))}.tppt .tp-fo2 li{min-width:0;display:grid;grid-template-columns:calc(5*var(--u)) minmax(0,1fr) auto;align-items:center;gap:calc(1.4*var(--u));background:#fff;border-radius:calc(1.2*var(--u));padding:calc(1.1*var(--u)) calc(1.6*var(--u));box-shadow:0 4px 16px rgba(80,60,140,.07);cursor:pointer;transition:transform .2s,box-shadow .2s}.tppt .tp-fo2 li:hover{transform:translateY(-2px);box-shadow:0 8px 22px rgba(80,60,140,.13)}.tppt .tp-fo2 em{font-style:normal;width:calc(4.4*var(--u));height:calc(4.4*var(--u));border-radius:50%;display:grid;place-items:center;background:var(--c);color:#fff;font-weight:900;font-size:calc(2.1*var(--u));line-height:1}.tppt .tp-fo2 b{display:block;font-size:calc(2.1*var(--u));font-weight:900;color:#16151a}.tppt .tp-fo2 span{display:block;font-size:calc(1.6*var(--u));color:#5d5a6a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tppt .tp-fo2 small{font-size:calc(1.4*var(--u));color:#a3a0b5;font-weight:800;white-space:nowrap}.tppt .tp-fo2 li{min-height:calc(7.2*var(--u));box-sizing:border-box}
.tppt .tp-fo2 li>div{min-width:0}.tp-fo2 span *{display:inline!important;white-space:nowrap!important;vertical-align:baseline}.tp-fo2 span .tpl{all:unset!important;display:inline!important;color:#2f7bf0!important;font-weight:800!important;margin-right:.3em!important;cursor:pointer}.tp-fo2 span img{width:1.1em!important;height:1.1em!important;vertical-align:-.18em!important;margin-right:.15em}
.tp-forp{display:inline-block;line-height:1.3;font-style:normal;font-size:.8em;font-weight:800;color:#2f7bf0;background:#eaf2ff;border-radius:99px;padding:0 .5em .1em;white-space:nowrap}
  .tppt .tp-side{position:absolute;z-index:6;left:10px;top:50%;transform:translate(calc(-100% - 20px),-50%);width:206px;max-height:calc(100% - 24px);overflow-y:auto;display:flex;flex-direction:column;gap:3px;padding:12px 8px;box-sizing:border-box;border-radius:16px;background:#1b1631f2;box-shadow:0 12px 40px rgba(0,0,0,.45);opacity:0;pointer-events:none;transition:opacity .25s,transform .3s cubic-bezier(.3,.7,.3,1);scrollbar-width:none}.tppt.hasside.showside .tp-side{opacity:1;pointer-events:auto;transform:translate(0,-50%)}.tppt .tp-side h6{margin:0 0 6px 10px;font-size:11px;letter-spacing:.08em;color:#8d86ad;font-weight:900}.tppt .tp-side button{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:9px;padding:8px 10px;border-radius:10px;color:#cfc8ea;font-size:13px;font-weight:800;cursor:pointer;transition:background .2s,color .2s}.tppt .tp-side button i{font-style:normal;flex:none;box-sizing:border-box;width:26px;height:26px;border-radius:50%;display:block;text-align:center;font-size:11px;background:#2b2540;color:#cfc8ea;border:2px solid var(--c);line-height:22px;padding-top:1px}.tppt .tp-side button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tppt .tp-side button:hover{background:#ffffff14;color:#fff}.tppt .tp-side button.on{background:#ffffff1f;color:#fff}.tppt .tp-side button.on i{background:var(--c);color:#fff}.tppt .tp-side button.done i{opacity:.55}
  .tppt .tp-hint{position:absolute;z-index:4;border-radius:99px;background:rgba(255,255,255,.22);transition:opacity .25s;pointer-events:none}.tppt .tp-hint.l{left:6px;top:50%;width:auto;height:auto;padding:0;transform:translateY(-50%);background:none;box-shadow:none;border-radius:0;color:#a78bfa;font:900 26px/1 system-ui,sans-serif;font-style:normal;text-shadow:0 1px 6px rgba(0,0,0,.5);opacity:0}@keyframes tpPeek{0%,100%{transform:translate(0,-50%);opacity:.55}50%{transform:translate(5px,-50%);opacity:1}}.tppt.hasside .tp-hint.l{opacity:1;animation:tpPeek 2.6s ease-in-out infinite}.tppt.showside .tp-hint.l{opacity:0;animation:none}.tppt .tp-hint.b{bottom:5px;left:50%;width:64px;height:4px;margin-left:-32px}.tppt.showbar .tp-hint.b{opacity:0}
  @media (max-width:900px),(max-aspect-ratio:4/5){.tppt .tp-side,.tppt .tp-hint.l{display:none}}
  @media (hover:none){.tppt .tp-bar{position:relative!important;transform:none!important;background:none!important}.tppt .tp-hint{display:none}.tppt .tp-deck{--u:min(calc((100vw - 32px) / 160),calc((100vh - 70px) / 90))!important}}
  .tppt .tp-sl.tp-open{background:radial-gradient(90% 120% at 0% 0%,#3b2a85 0%,transparent 60%),radial-gradient(80% 110% at 100% 100%,#a3123f 0%,transparent 60%),linear-gradient(135deg,#221a4a,#5b34c9 55%,#c8174a);color:#fff;padding:0}
  .tppt .tpo{position:relative;height:100%;display:flex;flex-direction:column;justify-content:center;padding:0 calc(10*var(--u));overflow:hidden}
  .tppt .tpo-r{position:absolute;border-radius:50%;border:calc(.3*var(--u)) solid rgba(255,255,255,.14)}.tppt .tpo-r.r1{width:calc(70*var(--u));height:calc(70*var(--u));right:calc(-14*var(--u));top:calc(-18*var(--u))}.tppt .tpo-r.r2{width:calc(46*var(--u));height:calc(46*var(--u));right:calc(-2*var(--u));top:calc(-6*var(--u));border-color:rgba(255,255,255,.1)}.tppt .tpo-r.r3{width:calc(24*var(--u));height:calc(24*var(--u));right:calc(10*var(--u));top:calc(5*var(--u));background:rgba(255,255,255,.06);border:0}
  .tppt .tpo-c{position:relative}.tppt .tpo-k{display:inline-block;font-size:calc(1.8*var(--u));font-weight:900;letter-spacing:.2em;background:rgba(255,255,255,.16);border-radius:99px;padding:calc(.5*var(--u)) calc(1.8*var(--u) - .2em) calc(.5*var(--u)) calc(1.8*var(--u))}
  .tppt h1.tpo-t{font-size:calc(9.5*var(--u));line-height:1.05;margin:calc(2.4*var(--u)) 0 calc(1.2*var(--u));display:flex;align-items:center;gap:calc(2*var(--u));color:#fff;letter-spacing:-.02em}.tppt .tpo-t span{font-size:.75em}
  .tppt .tpo-s{margin:0;font-size:calc(2.6*var(--u));font-weight:700;opacity:.85}
  .tppt .tpo-who{margin-top:calc(6*var(--u));display:flex;align-items:baseline;gap:calc(1.6*var(--u));border-top:calc(.25*var(--u)) solid rgba(255,255,255,.3);padding-top:calc(2.4*var(--u));max-width:calc(90*var(--u))}.tppt .tpo-who b{font-size:calc(5*var(--u));font-weight:900}.tppt .tpo-who em{font-style:normal;font-size:calc(2.4*var(--u));font-weight:800;opacity:.8}
  .tppt .tpo-m{margin:calc(.8*var(--u)) 0 0;font-size:calc(2*var(--u));font-weight:700;opacity:.75}
  .tppt .tpo-go{position:absolute;right:calc(5*var(--u));bottom:calc(3.6*var(--u));margin:0;font-size:calc(1.6*var(--u));font-weight:800;opacity:.6}
  .tppt .tp-sl.tp-open.cur .tpo-c>*{animation:tpoIn .6s cubic-bezier(.3,.7,.3,1) both}.tppt .tp-sl.tp-open.cur .tpo-t{animation-delay:.08s}.tppt .tp-sl.tp-open.cur .tpo-s{animation-delay:.16s}.tppt .tp-sl.tp-open.cur .tpo-who{animation-delay:.26s}.tppt .tp-sl.tp-open.cur .tpo-m{animation-delay:.32s}@keyframes tpoIn{from{opacity:0;transform:translateY(calc(2*var(--u)))}to{opacity:1;transform:none}}
  @media (max-aspect-ratio:4/5){.tppt .tpo{padding:0 calc(4*var(--u))}.tppt h1.tpo-t{font-size:calc(7.4*var(--u))}.tppt .tpo-go{display:none}}
  .tppt .tp-b2{display:grid;grid-template-columns:38% 1fr;gap:calc(3*var(--u));height:calc(100% - 13*var(--u));min-height:0}.tppt .tp-b2{align-items:center;margin-top:calc(1*var(--u))}.tppt .tp-b2 .tp-evc b{font-size:calc(2.9*var(--u))}.tppt .tp-b2 .tp-evc span{font-size:calc(2*var(--u));line-height:1.5}.tppt .tp-three.tp-st2{grid-template-columns:1fr 1fr;grid-template-rows:none;grid-auto-rows:auto;align-content:start;gap:calc(1.6*var(--u))}.tppt .tp-three.tp-st2>div{padding:calc(2.6*var(--u)) calc(1.4*var(--u));justify-content:center}.tppt .tp-three.tp-st2 b{font-size:calc(6.4*var(--u));line-height:1}.tppt .tp-three.tp-st2 span{display:block;margin-top:calc(1*var(--u));font-size:calc(1.9*var(--u));white-space:nowrap}.tppt .tp-b2 .tp-evs{justify-content:flex-start}.tppt .tp-evc span span,.tppt .tp-evc span .skn,.tppt .tp-evc span em,.tppt .tp-evc span b{display:inline;margin:0;font-size:inherit}.tppt .tp-evc span .skn b,.tppt .tp-evc span b{font-weight:900;color:#5b34c9}.tppt .tp-st2{grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;margin:0}.tppt .tp-st2>div{display:flex;flex-direction:column;justify-content:center}.tppt .tp-st2 b{font-size:calc(8*var(--u))}.tppt .tp-st2 span{font-size:calc(1.9*var(--u))}
  .tppt .tp-evs{display:flex;flex-direction:column;gap:calc(1.3*var(--u));justify-content:center;min-height:0;overflow:auto}.tppt .tp-evc{display:flex;gap:calc(2*var(--u));align-items:center;background:#fff;border-radius:calc(1.4*var(--u));padding:calc(1.8*var(--u)) calc(2.2*var(--u));box-shadow:inset calc(.7*var(--u)) 0 0 var(--c),0 4px 16px rgba(80,60,140,.07)}.tppt .tp-evc>div{min-width:0}.tppt .tp-evc b{display:block;font-size:calc(2.6*var(--u));font-weight:900}.tppt .tp-evc span{display:block;font-size:calc(1.8*var(--u));color:#5d5a6a;font-weight:600;margin-top:calc(.3*var(--u))}
.tppt .tp-evc b .skn,.tppt .tp-evc b .bsn{display:inline;font-size:inherit;color:inherit;font-weight:inherit;margin:0}.tppt .tp-evt{all:unset;flex:none;cursor:pointer;font-size:calc(2.2*var(--u));font-weight:900;color:#fff!important;background:#2f7bf0!important;opacity:1!important;box-shadow:0 3px 10px rgba(47,123,240,.35);border-radius:99px;display:inline-flex;align-items:center;line-height:1.15;padding:calc(.7*var(--u) + .07em) calc(1.6*var(--u)) calc(.7*var(--u) - .07em);white-space:nowrap}.tppt .tp-evt:hover{background:#1a5fd0!important}.tppt .tp-evi{flex:none;font-size:calc(3*var(--u));font-weight:900;color:var(--c);width:calc(7*var(--u));text-align:center}.tppt .tp-evbox{background:#fff;border-radius:calc(1.4*var(--u));padding:calc(1.6*var(--u)) calc(2.2*var(--u));box-shadow:0 4px 16px rgba(80,60,140,.07)}
  @media (max-aspect-ratio:4/5){.tppt .tp-b2{grid-template-columns:1fr;height:auto}}
  .tppt .tp-kitb{font-size:calc(1.8*var(--u))}.tppt .tp-kitb .tu-kg{margin:0 0 calc(1.8*var(--u))}.tppt .tp-kitb h5{font-size:calc(2.2*var(--u));margin:0 0 calc(.8*var(--u))}.tppt .tp-kitb h5 .meta{font-size:calc(1.45*var(--u))}.tppt .tp-kitb .tu-kc b{font-size:calc(1.75*var(--u))}.tppt .tp-kitb .tu-kc small{font-size:calc(1.3*var(--u))}.tppt .tp-kitb .tu-ic{--s:calc(3.6*var(--u))!important}.tppt .tp-kitb .tu-kt{font-size:calc(1.3*var(--u))}.tppt .tp-kitb .tu-kcb p,.tppt .tp-kitb .tu-kw,.tppt .tp-kitb .meta{font-size:calc(1.5*var(--u))}.tppt .tp-kitb .tu-kcb{margin:0 0 calc(.8*var(--u))}
  .tppt .tp-dl2{list-style:none;margin:calc(3*var(--u)) 0 0;padding:0;display:grid;grid-template-columns:repeat(var(--n,3),1fr);gap:calc(2*var(--u))}.tppt .tp-dl2 li{position:relative;display:flex;flex-direction:column;gap:calc(1.2*var(--u));background:#fff;border-radius:calc(1.6*var(--u));padding:calc(2.6*var(--u)) calc(2.4*var(--u)) calc(2.2*var(--u));box-shadow:inset 0 calc(.6*var(--u)) 0 #d6113f,0 6px 22px rgba(80,60,140,.09);transition:transform .2s,box-shadow .2s}.tppt .tp-dl2 li[data-jump]{cursor:pointer}.tppt .tp-dl2 li[data-jump]:hover{transform:translateY(-3px);box-shadow:inset 0 calc(.6*var(--u)) 0 #d6113f,0 10px 28px rgba(80,60,140,.16)}.tppt .tp-dl2 li.late{box-shadow:inset 0 calc(.6*var(--u)) 0 #a9a6b4,0 6px 22px rgba(80,60,140,.07)}.tppt .tp-dl2 li.late em{background:#a9a6b4}.tppt .tp-dl2 em{font-style:normal;width:calc(4.6*var(--u));height:calc(4.6*var(--u));border-radius:50%;display:grid;place-items:center;background:#d6113f;color:#fff;font-weight:900;font-size:calc(2.3*var(--u))}.tppt .tp-dlt{display:flex;flex-direction:column;gap:calc(.3*var(--u))}.tppt .tp-dlt span{font-size:calc(1.8*var(--u));font-weight:900;color:#d6113f;font-variant-numeric:tabular-nums}.tppt .tp-dlt b{font-size:calc(3*var(--u));font-weight:900;line-height:1.25;color:#1d1a2b}.tppt .tp-dlt b *{color:inherit!important}.tppt .tp-dl2 li.late .tp-dlt span{color:#7b4fd6}.tppt .tp-dlt b *{display:inline!important;font-size:inherit!important;font-weight:900!important}.tppt .tp-dlc{display:flex;flex-wrap:wrap;gap:calc(.6*var(--u))}.tppt .tp-dlc .tu-chip{font-style:normal;font-size:calc(1.4*var(--u))}.tppt .tp-dl2 p{margin:0;font-size:calc(1.85*var(--u));line-height:1.55;color:#55525f;font-weight:600}.tppt .tp-dl2 p *{display:inline!important}.tppt .tp-dl2 small{margin-top:auto;font-size:calc(1.6*var(--u));font-weight:900;color:#7b4fd6}
.tppt .tp-dl>div{display:flex;gap:calc(1.6*var(--u));align-items:flex-start;padding:calc(1.4*var(--u)) 0;border-bottom:1px solid #ecebf1}.tppt .tp-dl .tu-dn{width:calc(4.4*var(--u));height:calc(4.4*var(--u));font-size:calc(2.2*var(--u))}.tppt .tp-dl p{margin:0;font-size:calc(2.1*var(--u));line-height:1.5}.tppt .tp-dl p span:not(.tu-chip){display:block;font-size:calc(1.75*var(--u));color:#6f6c78}.tppt .tp-dl .tu-chip{font-size:calc(1.35*var(--u))}
  .tppt .tu-msr{margin:0 0 calc(1.6*var(--u))}.tppt .tu-msh b{font-size:calc(2.2*var(--u))}.tppt .tu-msh .meta{font-size:calc(1.5*var(--u))}.tppt .tu-mbar{height:calc(2.6*var(--u))}.tppt .tu-mal{font-size:calc(1.85*var(--u))}.tppt .tu-mal .meta{font-size:calc(1.45*var(--u))}.tppt .tu-why{font-size:calc(1.4*var(--u))}
  .tppt .tp-cmp .tu-cmph{gap:calc(2.4*var(--u));margin:calc(1*var(--u)) 0 calc(2*var(--u))}.tppt .tp-cmp .tu-cmph b{font-size:calc(4.2*var(--u))}.tppt .tp-cmp .tu-cmph span{font-size:calc(2*var(--u))}.tppt .tp-cmp .jst.big{--s:calc(15*var(--u))}
  .tppt .tp-cmpg{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:calc(3*var(--u));align-items:start}.tppt .tp-cmp .tu-cmpt{font-size:calc(2*var(--u));max-width:none}.tppt .tp-cmp .tu-cmpt th,.tppt .tp-cmp .tu-cmpt td{padding:calc(.9*var(--u)) calc(1.2*var(--u))}.tppt .tp-cmp .tu-cmpt thead small,.tppt .tp-cmp .tu-cmpt td.ar{font-size:calc(1.5*var(--u))}
  .tppt .tp-cmp .tu-cmpd{font-size:calc(1.9*var(--u));padding:calc(1.2*var(--u)) calc(1.8*var(--u));border-radius:calc(1.4*var(--u))}.tppt .tp-cmp .tu-cmpd b{font-size:calc(1.7*var(--u))}.tppt .tp-cmp .tu-cmpm{flex-direction:column;align-items:center;width:calc(30*var(--u));--tu-floor:#f4f2fa}.tppt .tp-cmp .tu-cmpm .tu-map{width:calc(28*var(--u));height:calc(28*var(--u))}.tppt .tp-cmp .tu-cmpm p{font-size:calc(1.6*var(--u))}
  @media (max-aspect-ratio:4/5){.tppt .tp-cmpg{grid-template-columns:1fr}.tppt .tp-cmp .tu-cmpm{width:auto}}
  .tppt{position:fixed;inset:0;z-index:2147483000;background:#120f1c;display:flex;flex-direction:column;opacity:0;transition:opacity .25s;color:#16151a}.tppt.on{opacity:1}
  .tppt .tp-stage{position:relative;flex:1;display:grid;place-items:center;overflow:hidden}
  .tppt .tp-deck{--u:min(calc((100vw - 16px) / 160),calc((100vh - 16px) / 90));position:relative;width:calc(160*var(--u));height:calc(90*var(--u));font-size:calc(1.9*var(--u))}
  .tppt .tp-sl{position:absolute;inset:0;border-radius:calc(1.6*var(--u));background:linear-gradient(140deg,#fff 0%,#fbf8ff 60%,#fff2f5 100%);padding:calc(4.5*var(--u)) calc(6*var(--u));box-sizing:border-box;overflow:hidden;opacity:0;transform:translateX(4%);transition:opacity .35s,transform .35s;pointer-events:none}
  .tppt .tp-sl.cur{opacity:1;transform:none;pointer-events:auto}.tppt .tp-sl.past{transform:translateX(-4%)}
  .tppt .tp-kick{font-size:calc(1.6*var(--u));font-weight:900;letter-spacing:.08em;color:#7b4fd6;margin:0 0 calc(.8*var(--u))}
  .tppt h1{font-size:calc(5.4*var(--u));margin:0 0 calc(2*var(--u));line-height:1.1}.tppt h1 small{font-size:.45em;color:#6f6c78;margin-left:.4em}
  .tppt h2{font-size:calc(3.6*var(--u));margin:0 0 calc(2*var(--u));line-height:1.2;display:flex;gap:calc(1.4*var(--u));align-items:center;flex-wrap:wrap}
  .tppt .tp-num{display:inline-grid;place-items:center;min-width:1.35em;height:1.35em;border-radius:.3em;background:var(--c,#7b4fd6);color:#fff;font-size:1.05em}
  .tppt .tp-cv{display:flex;gap:calc(4*var(--u));align-items:center}.tppt .tp-bign{display:flex;flex-direction:column;align-items:center}.tppt .tp-bign b{font-size:calc(16*var(--u));line-height:1;color:#d6113f;font-weight:900}.tppt .tp-bign span{font-weight:800;color:#6f6c78}
  .tppt .tp-gr{flex:1;display:grid;grid-template-columns:repeat(4,1fr);gap:calc(1.4*var(--u))}.tppt .tp-gr div{background:#fff;border-radius:calc(1.2*var(--u));padding:calc(1.4*var(--u));text-align:center;box-shadow:0 4px 18px rgba(80,60,140,.08)}.tppt .tp-gr span{display:block;font-weight:800;color:#6f6c78;font-size:.85em}.tppt .tp-gr b{display:block;font-size:calc(7*var(--u));line-height:1.1;font-weight:900}.tppt .tp-gr small{color:#8a8796}
  .tppt .tp-strip{margin-top:calc(4*var(--u))}.tppt .tu-strip{height:calc(2.4*var(--u))}
  .tppt .tp-ov{display:grid;gap:calc(1.6*var(--u))}.tppt .tp-ov>div{display:grid;grid-template-columns:calc(9*var(--u)) 1fr;grid-template-rows:auto auto;align-items:center;background:#fff;border-left:calc(.8*var(--u)) solid var(--c);border-radius:calc(1.2*var(--u));padding:calc(1.4*var(--u)) calc(2*var(--u));box-shadow:0 4px 18px rgba(80,60,140,.08)}
  .tppt .tp-ov b{grid-row:1/3;font-size:calc(7*var(--u));color:var(--c);font-weight:900}.tppt .tp-ov .tu-chip{justify-self:start;background:var(--c);font-size:.75em}.tppt .tp-ov p{margin:calc(.4*var(--u)) 0 0;font-size:calc(2.8*var(--u));font-weight:800}
  .tppt .tp-ev{height:100%;display:flex;flex-direction:column}.tppt .tp-ev.two{display:grid;grid-template-columns:40% 1fr;grid-template-rows:minmax(0,1fr);gap:calc(3*var(--u))}.tppt .tp-l{min-width:0;overflow:hidden}
  .tppt .tp-ev.rpx{grid-template-columns:36% 1fr}.tppt .rpx .tp-l{display:flex;flex-direction:column;gap:calc(1*var(--u))}.tppt .rpx .tp-l h2{margin-bottom:calc(.6*var(--u));display:flex;gap:calc(1.2*var(--u));align-items:center}.tppt .rpx .tp-num{flex:none}.tppt .tp-rh .jrp .ctl .tm{color:#fff}.tppt .tp-rh .jrp .ctl .sps button{color:#cfc8ea}.tppt .tp-rh .jrp .ctl .sps button[aria-pressed=true]{color:#fff}.tppt .rpx .tp-beats{max-height:none;flex:1 1 0;min-height:0}.tppt .rpx .tp-beats li{font-size:calc(1.75*var(--u))}
  .tppt .tp-rh .jrp .tll,.tppt .tp-rh .jrp .trk .ln,.tppt .tp-rh .jrp .kh,.tppt .tp-rh .jrp .tll+*:empty{display:none}.tppt .tp-rh .jrp .ctl{margin-top:6px;padding:6px 12px}.tppt .tp-rh .jrp .tlw{grid-template-columns:minmax(0,1fr)}
  .tppt .tp-k{font-size:calc(1.5*var(--u));font-weight:900;color:#7b4fd6;letter-spacing:.06em;margin:calc(1.4*var(--u)) 0 calc(.4*var(--u))}
  .tppt ul,.tppt ol{margin:0;padding-left:1.3em;line-height:1.55}.tppt ol{font-weight:700}.tppt li{margin:0 0 calc(.5*var(--u))}
  .tppt .tp-pts{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:calc(.7*var(--u))}
  .tppt .tp-pts li{position:relative;padding-left:calc(1.6*var(--u));font-size:calc(1.75*var(--u));line-height:1.45;color:#4a4658;font-weight:600}
  .tppt .tp-pts li::before{content:'';position:absolute;left:calc(.2*var(--u));top:calc(.68em - .5*var(--u));width:calc(.7*var(--u));height:calc(.7*var(--u));border-radius:50%;background:#d6113f;opacity:.75}
  .tppt .tp-dl2 .tp-pts li{display:block;background:none;box-shadow:none;border-radius:0;padding:0 0 0 calc(1.6*var(--u));transform:none;gap:0}
  .tppt .tp-dl2 .tp-pts li *{display:inline}
  .tppt .tu-cki small .tp-pts{flex-direction:row;flex-wrap:wrap;column-gap:calc(1.8*var(--u));row-gap:2px;margin-top:2px}
  .tppt .tu-cki small .tp-pts li{font-size:inherit;color:inherit;font-weight:500;padding-left:calc(1.2*var(--u))}
  .tppt .tu-cki small .tp-pts li::before{width:calc(.5*var(--u));height:calc(.5*var(--u));background:#7b4fd6}
  .tppt .tp-mc{display:grid;grid-template-columns:repeat(var(--n,2),1fr);gap:calc(2*var(--u));margin-top:calc(2.6*var(--u))}
  .tppt .tp-mci{display:flex;gap:calc(2.2*var(--u));align-items:flex-start;background:#fff;border-radius:calc(1.6*var(--u));padding:calc(2.6*var(--u)) calc(2.8*var(--u));box-shadow:inset calc(.6*var(--u)) 0 0 #d6113f,0 6px 22px rgba(80,60,140,.09)}
  .tppt .tp-mci>em{flex:none;font-style:normal;width:calc(8*var(--u));height:calc(8*var(--u));border-radius:50%;display:flex;align-items:center;justify-content:center;gap:1px;background:#fde8ee;color:#d6113f;font-weight:900;font-size:calc(3.4*var(--u));line-height:1}
  .tppt .tp-mci>em small{font-size:.42em;font-weight:800;margin-top:.5em}
  .tppt .tp-mci>div{display:flex;flex-direction:column;gap:calc(1.2*var(--u));min-width:0}
  .tppt .tp-mci b{font-size:calc(2.8*var(--u));font-weight:900;color:#16151a;line-height:1.25}
  .tppt .tp-mct{margin:0;display:flex;flex-wrap:wrap;gap:calc(.8*var(--u))}
  .tppt .tp-mc.one .tp-mci{padding:calc(3.4*var(--u)) calc(3.6*var(--u));gap:calc(3*var(--u))}
  .tppt .tp-mc.one .tp-mci>em{width:calc(11*var(--u));height:calc(11*var(--u));font-size:calc(4.6*var(--u))}
  .tppt .tp-mc.one .tp-mci b{font-size:calc(3.6*var(--u))}
  .tppt .tp-mc.one .tp-pts li{font-size:calc(2.2*var(--u))}
  .tppt .tp-mch{margin:calc(.8*var(--u)) 0 0;font-size:calc(1.5*var(--u));font-weight:900;color:#d6113f;letter-spacing:.02em}
  .tppt .tp-ov p .tpl{font-size:.62em;line-height:1;padding:.42em .7em;vertical-align:.18em;box-sizing:border-box}
  .tppt .tp-ov>div{min-height:calc(11.5*var(--u));box-sizing:border-box}
  .tppt .tp-esc{all:unset;box-sizing:border-box;position:absolute;right:calc(3*var(--u));bottom:calc(2.4*var(--u));font-size:calc(1.4*var(--u));font-weight:700;color:#8a8796;display:flex;align-items:center;gap:.45em;height:2.2em;padding:0 .3em 0 .6em;border-radius:.6em;cursor:pointer;transition:background .15s,color .15s}
.tppt .tp-esc:hover{background:#221d3d0d;color:#4a4658}.tppt .tp-esc:focus-visible{outline:2px solid #7b4fd6;outline-offset:2px}
.tppt .tp-esc>span{display:block;line-height:1}
  .tppt .tp-esc kbd{font:inherit;font-weight:800;display:inline-flex;align-items:center;justify-content:center;height:1.9em;padding:0 .6em;box-sizing:border-box;border-radius:6px;background:#fff;border:1px solid #d9d5e3;box-shadow:0 1px 0 #d9d5e3;color:#4a4658;line-height:1}
  .tppt .tp-bx{display:flex;flex-direction:column;gap:calc(.4*var(--u));min-width:0}.tppt .tp-bx>b{font-weight:800}
  .tppt .tp-beats .tp-pts{gap:calc(.2*var(--u))}.tppt .tp-beats .tp-pts li{font-size:.86em;font-weight:600;color:inherit;opacity:.88}.tppt .tp-beats .tp-pts li::before{background:var(--bc)}
  .tppt .tp-cseq{margin:0 0 10px;zoom:.62}
.tppt .tp-pmw{margin:0 0 10px}.tppt .tp-pmw .tp-k small{font-weight:600;color:#8a8796;margin-left:6px}
.tppt .tp-pms{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.tppt .tp-pm{margin:0;padding:8px;border-radius:14px;background:#fff;box-shadow:0 0 0 1px #221d3d12}
.tppt .tp-pm svg{display:block;max-width:150px;margin:0 auto}
.tppt .tp-pm figcaption{margin-top:4px;text-align:center;font-size:12.5px;line-height:1.35}
.tppt .tp-pm figcaption b{color:#e5484d;font-variant-numeric:tabular-nums;margin-right:4px}
.tppt .tp-pm figcaption small{display:block;color:#6f6c78}
.tppt .tp-cseq .tp-seqw{margin:0}
.tppt .tp-hold{all:unset;position:absolute;left:50%;bottom:calc(17*var(--u));transform:translate(-50%,6px);z-index:60;display:inline-flex;align-items:center;justify-content:center;gap:.4em;height:calc(4.4*var(--u));padding:0 calc(2.2*var(--u));border-radius:999px;box-sizing:border-box;background:linear-gradient(180deg,rgba(255,255,255,.34),rgba(255,255,255,.16));border:1px solid rgba(255,255,255,.6);-webkit-backdrop-filter:blur(14px) saturate(1.6);backdrop-filter:blur(14px) saturate(1.6);box-shadow:0 10px 28px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.7),0 0 0 4px rgba(123,79,214,.28);color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.35);font-size:calc(1.7*var(--u));font-weight:700;line-height:1;white-space:nowrap;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .25s,transform .25s}
  .tppt .tp-hold.on{opacity:1;transform:translate(-50%,0);pointer-events:auto;animation:tpHold 1.8s ease-in-out infinite}@keyframes tpHold{50%{box-shadow:0 10px 28px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.7),0 0 0 8px rgba(123,79,214,.12)}}@media (prefers-reduced-motion:reduce){.tppt .tp-hold.on{animation:none}}.tppt .tp-hold:hover{background:rgba(255,255,255,.26)}
  .tppt .tp-hold kbd{font:inherit;font-size:.85em;font-weight:800;padding:.2em .5em;border-radius:6px;background:rgba(255,255,255,.22);border:1px solid rgba(255,255,255,.4);line-height:1}
  .tppt .tp-r{min-width:0;min-height:0;display:flex;flex-direction:column;gap:calc(1*var(--u));height:100%;overflow:hidden}
  .tppt .tp-rh{flex:1 1 0;min-height:0;border-radius:calc(1.2*var(--u));overflow:hidden;background:#1c1830;position:relative}.tppt .tp-wait{color:#cfc8ea;text-align:center;margin-top:40%}
  .tppt .tp-cap{display:flex;gap:calc(1.2*var(--u));align-items:center;font-size:calc(1.4*var(--u));color:#8a8796}.tppt .tp-again{width:auto;white-space:nowrap;flex:none;border:1px solid #c9b8f5;background:#f5f0ff;color:#5b34c9;border-radius:999px;padding:calc(.4*var(--u)) calc(1.4*var(--u));font:inherit;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;line-height:1.2}
  .tppt .tp-beats{list-style:none;padding:0;margin:0;max-height:38%;overflow:auto;font-weight:600;font-size:calc(1.7*var(--u))}.tppt .tp-beats li{display:flex;gap:calc(1*var(--u));align-items:flex-start;padding:calc(.5*var(--u)) calc(1*var(--u));border-radius:calc(.8*var(--u));opacity:.32;transition:opacity .3s,background .3s}
  .tppt .tp-beats li.on{opacity:1}.tppt .tp-beats li.now{background:color-mix(in srgb,var(--bc) 14%,transparent);box-shadow:inset calc(.5*var(--u)) 0 0 var(--bc)}.tppt .tp-bt{font-variant-numeric:tabular-nums;font-weight:900;color:var(--bc);flex:none;width:3.2em}.tppt .tp-bi{flex:none}
  .tppt .tp-seqw{background:#fff;border-radius:calc(1.2*var(--u));padding:calc(2*var(--u));box-shadow:0 4px 18px rgba(80,60,140,.08)}.tppt .tu-seq i{font-size:1.6em}.tppt .tu-st small{font-size:calc(1.2*var(--u))}.tppt .tp-note{font-size:calc(1.4*var(--u));color:#8a8796;margin:calc(1.2*var(--u)) 0 0}
  .tppt .tu-ic b{font-size:calc(1.3*var(--u))}
  .tppt .tp-list{display:grid;gap:calc(1*var(--u))}.tppt .tp-list>div{display:flex;flex-direction:column;background:#fff;border-radius:calc(1*var(--u));padding:calc(1.1*var(--u)) calc(1.8*var(--u));box-shadow:0 3px 12px rgba(80,60,140,.06)}.tppt .tp-list span{color:#6f6c78;font-size:.85em}
  .tppt .tp-three{display:grid;grid-template-columns:repeat(4,1fr);gap:calc(1.4*var(--u));margin:0 0 calc(2*var(--u))}.tppt .tp-three div{background:#fff;border-radius:calc(1.2*var(--u));padding:calc(1.4*var(--u));text-align:center;box-shadow:0 4px 18px rgba(80,60,140,.08)}.tppt .tp-three b{display:block;font-size:calc(6*var(--u));font-weight:900;line-height:1.1}.tppt .tp-three span{font-weight:800;color:#6f6c78;font-size:.85em}
  .tppt .tp-line{margin:0 0 calc(.8*var(--u));font-size:calc(2*var(--u))}.tppt .tp-big{font-size:calc(3*var(--u));font-weight:800;color:#1f8a55}
  .tppt .tp-ck .tu-ask{font-size:calc(2.2*var(--u))}.tppt .tp-ck .tu-cki{padding:calc(1.6*var(--u)) calc(2*var(--u));border-radius:calc(1.2*var(--u));margin:0 0 calc(1.2*var(--u))}.tppt .tp-ck .tu-cki>span{font-size:calc(2.6*var(--u));font-weight:800}.tppt .tp-ck .tu-cki small{font-size:.6em;font-weight:600}.tppt .tp-ck .tu-box{width:calc(3.2*var(--u));height:calc(3.2*var(--u));border-radius:calc(.8*var(--u))}
  .tppt .tp-bar{position:absolute;z-index:6;left:0;right:0;bottom:0;height:60px;display:flex;align-items:center;gap:12px;padding:8px 16px 0;box-sizing:border-box;color:#cfc8ea;background:linear-gradient(to top,#120f1cf5 55%,#120f1c00);transform:translateY(100%);transition:transform .3s cubic-bezier(.3,.7,.3,1)}.tppt.showbar .tp-bar{transform:none}.tppt .tp-bar button{width:auto;background:rgba(255,255,255,.1);border:0;color:#fff;border-radius:10px;padding:7px 12px;font:inherit;font-weight:800;cursor:pointer}
  .tppt .tp-bar .tp-p,.tppt .tp-bar .tp-n{padding:6px 12px 8px}
  .tppt .tp-dots{flex:1;display:flex;gap:5px;justify-content:center;flex-wrap:wrap}.tppt .tp-dots i{width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.25);cursor:pointer}.tppt .tp-dots i.on{background:#fff;transform:scale(1.25)}.tppt .tp-dots i.rp{box-shadow:0 0 0 2px #e5484d}
  .tppt .tp-pg{font-variant-numeric:tabular-nums;font-weight:800}
  .tppt .tp-sl:not(.cur) .jst,.tppt .tp-sl:not(.cur) .jst::after{animation:none;opacity:0}.tppt .tp-sl.cur .jst{animation:jstIn .5s cubic-bezier(.3,.7,.4,1) var(--d,.45s) both}
  .tppt .jst{--s:calc(10*var(--u))}.tppt .jst.big{--s:calc(30*var(--u))}.tppt .jst.corner{--s:calc(11*var(--u));position:absolute;top:calc(1.6*var(--u));right:calc(3*var(--u))}
  .tppt .tp-good,.tppt .tp-goodw{height:100%;display:flex;align-items:center;justify-content:space-between;gap:calc(4*var(--u));padding:0 calc(4*var(--u)) 0 0}.tppt .tp-good h2{font-size:calc(5.4*var(--u))}.tppt .tp-good{padding:0 calc(6*var(--u)) 0 calc(2*var(--u))}.tppt .tp-good .tp-big{font-size:calc(3*var(--u))}.tppt .tp-sub{font-size:calc(2.2*var(--u));color:#d81e3a;font-weight:800;margin:calc(1*var(--u)) 0 0}
  .tppt .tp-goodw{height:auto;justify-content:flex-start;padding-top:calc(3*var(--u))}
  .tppt .cdw.big{gap:calc(1.2*var(--u));margin-top:calc(1.6*var(--u))}.tppt .cdw.big .cdr{grid-template-columns:calc(30*var(--u)) 1fr calc(13*var(--u));gap:calc(1.6*var(--u))}.tppt .cdw.big .cdt{height:calc(3.4*var(--u));border-radius:calc(.8*var(--u))}.tppt .cdw.big .cdt.ax{height:calc(2*var(--u))}
  .tppt .cdw.big .cdn b{font-size:calc(2*var(--u))}.tppt .cdw.big .cdn small{font-size:calc(1.45*var(--u))}.tppt .cdw.big .cdx{font-size:calc(1.8*var(--u))}.tppt .cdw.big .cdt.ax span{font-size:calc(1.3*var(--u))}.tppt .cdw.big .cdlg{font-size:calc(1.4*var(--u))}.tppt .cdw.big .cdu b{width:calc(.6*var(--u))}
  .tppt .tp-r .cdw.big .cdr{grid-template-columns:1fr}.tppt .tp-r .cdw.big .cdx{text-align:left}.tppt .tp-r .cdax .cdn,.tppt .tp-r .cdax .cdx{display:none}
  .tppt .cdtip{margin-top:calc(2*var(--u));background:#fff6f7;border-left:calc(.6*var(--u)) solid #e5484d;border-radius:calc(1*var(--u));padding:calc(1.2*var(--u)) calc(2*var(--u))}.tppt .cdtip p{margin:0 0 calc(.6*var(--u));font-size:calc(1.5*var(--u));font-weight:900;color:#d6113f}.tppt .cdtip ul{margin:0;padding-left:calc(2*var(--u));font-size:calc(1.85*var(--u))}.tppt .cdtip li{margin:calc(.4*var(--u)) 0}.tppt .cdtip em{font-style:normal;font-weight:900;color:#5b34c9}
  .tppt .tc{height:100%;display:flex;flex-direction:column;gap:calc(2.6*var(--u))}
  .tppt .tc-hd{display:flex;justify-content:space-between;align-items:flex-start}.tppt .tc-hd h1{margin:0}
  .tppt .tc-ov{display:flex;flex-direction:column;align-items:center;justify-content:center;width:calc(14*var(--u));height:calc(14*var(--u));border-radius:50%;background:conic-gradient(var(--gc) 0 100%);box-shadow:0 calc(.6*var(--u)) calc(2.4*var(--u)) color-mix(in srgb,var(--gc) 35%,transparent);color:#fff}.tppt .tc-ov b{font-size:calc(6.4*var(--u));line-height:1;font-weight:900}.tppt .tc-ov span{font-size:calc(1.4*var(--u));font-weight:800;opacity:.92}
  .tppt .tc-mid{flex:1;min-height:0;display:grid;grid-template-columns:42% 1fr;gap:calc(2.6*var(--u))}
  .tppt .tc-hw{background:#fff;border-radius:calc(1.6*var(--u));padding:calc(2.4*var(--u)) calc(2.8*var(--u));box-shadow:0 calc(.5*var(--u)) calc(2.4*var(--u)) rgba(80,60,140,.08);display:flex;flex-direction:column;gap:calc(1.4*var(--u));min-height:0;overflow:hidden}
  .tppt .tc-n{display:flex;align-items:center;gap:calc(1.6*var(--u))}.tppt .tc-n b{font-size:calc(11*var(--u));line-height:.9;font-weight:900;color:#d6113f}.tppt .tc-n span{font-size:calc(2.2*var(--u));font-weight:900;color:#4a4757;line-height:1.2}
  .tppt .tc-vd{margin:0;font-size:calc(1.8*var(--u));font-weight:700;color:#4a4757}
  .tppt .tc-hw ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:calc(1*var(--u))}.tppt .tc-hw li{display:flex;align-items:center;gap:calc(1.4*var(--u));background:color-mix(in srgb,var(--c) 7%,#fff);border-left:calc(.6*var(--u)) solid var(--c);border-radius:calc(.8*var(--u));padding:calc(1*var(--u)) calc(1.4*var(--u));margin:0}.tppt .tc-hw li em{font-style:normal;font-size:calc(3.4*var(--u));font-weight:900;color:var(--c);line-height:1}.tppt .tc-hw li>div{display:flex;flex-direction:column;min-width:0}
  .tppt .tc-good{margin-top:auto;display:flex;align-items:center;gap:calc(2*var(--u));border-top:1px dashed #e2dcef;padding-top:calc(1.4*var(--u))}.tppt .tc-good .jst{--s:calc(7*var(--u));margin:calc(.6*var(--u)) 0 calc(.6*var(--u)) calc(.6*var(--u))}
.tppt .tc-good{flex:none}
.tppt .tc-hw{overflow-y:auto;scrollbar-width:thin}.tppt .tc-hw li{min-height:calc(7.6*var(--u));box-sizing:border-box}.tppt .tc-hw li span .tpl{padding:.12em .5em!important;font-size:.86em;line-height:1.25!important;box-shadow:0 1px 4px rgba(47,123,240,.3);vertical-align:.05em}.tppt .tc-good p{margin:0;display:flex;flex-wrap:wrap;align-items:baseline;gap:0 calc(1*var(--u));font-size:calc(1.9*var(--u));font-weight:900}.tppt .tc-good p b{font-size:.7em;color:#6f6c78}.tppt .tc-good p span{font-size:.75em;color:#d81e3a}.tppt .tc-hw li i{font-style:normal;font-size:calc(1.35*var(--u));font-weight:900;color:var(--c)}.tppt .tc-hw li span{font-size:calc(2.1*var(--u));font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .tppt .tc-allgood{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(2*var(--u));text-align:center;font-size:calc(2.6*var(--u));font-weight:900}.tppt .tc-allgood small{font-size:.6em;color:#6f6c78;font-weight:700}.tppt .tc-allgood .jst{--s:calc(22*var(--u))}
  .tppt .tc-gr{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:calc(1.6*var(--u));min-height:0}
  .tppt .tc-g{position:relative;background:#fff;border-radius:calc(1.6*var(--u));padding:calc(1.8*var(--u)) calc(2.2*var(--u));box-shadow:0 calc(.5*var(--u)) calc(2.4*var(--u)) rgba(80,60,140,.08);display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto 1fr auto auto;column-gap:calc(1.8*var(--u));align-items:center;overflow:hidden}
  .tppt .tc-g::before{content:'';position:absolute;left:0;top:0;bottom:0;width:calc(.7*var(--u));background:var(--gc)}
  .tppt .tc-g>span{grid-column:1/3;font-size:calc(1.6*var(--u));font-weight:900;color:#6f6c78}.tppt .tc-g>b{grid-row:2/4;font-size:calc(8*var(--u));line-height:1;font-weight:900;color:var(--gc)}.tppt .tc-g>em{font-style:normal;font-size:calc(2.4*var(--u));font-weight:900;align-self:end}
  .tppt .tc-bar{display:block;height:calc(1*var(--u));border-radius:9px;background:#eeebf5;overflow:hidden;align-self:center}.tppt .tc-bar u{display:block;height:100%;background:var(--gc);border-radius:9px;transform-origin:left;transform:scaleX(0);transition:transform 1s cubic-bezier(.3,.7,.3,1) var(--d)}.tppt .tp-sl.cur .tc-bar u{transform:none}
  .tppt .tc-g>small{grid-column:1/3;font-size:calc(1.45*var(--u));color:#6f6c78;font-weight:700;margin-top:calc(.6*var(--u))}
  .tppt .tc-g .jst{position:absolute;right:calc(1.4*var(--u));top:calc(1.2*var(--u));--s:calc(10.5*var(--u));--d:calc(var(--d) + .4s)}
  .tppt .tc-st{display:flex;flex-direction:column;gap:calc(.8*var(--u))}.tppt .tc-st .tu-strip{height:calc(2.6*var(--u))}
  .tppt .tc-lg{display:flex;gap:calc(1.8*var(--u));align-items:center;font-size:calc(1.35*var(--u));color:#6f6c78;font-weight:700}.tppt .tc-lg span{font-weight:900;color:#4a4757;margin-right:auto}.tppt .tc-lg i{font-style:normal;display:flex;align-items:center;gap:calc(.6*var(--u))}.tppt .tc-lg i::before{content:'';width:calc(1.2*var(--u));height:calc(1.2*var(--u));border-radius:3px;background:var(--c)}
  /* 폰 세로 화면: 세로 카드 · 리플레이 위 · 해설 아래 */
  @media (max-aspect-ratio:4/5){
    .tppt .tp-deck{--u:calc((100vw - 24px) / 60)!important;width:calc(60*var(--u));height:min(calc(100vh - 80px),calc(125*var(--u)))}
    .tppt .tp-sl{padding:calc(3.2*var(--u)) calc(3.4*var(--u));overflow-y:auto}
    .tppt .tp-ev.two{display:flex;flex-direction:column;gap:calc(1.6*var(--u))}.tppt .tp-ev.two .tp-r{height:auto;flex:none}
    .tppt .tp-ev.rpx{display:flex;flex-direction:column;gap:calc(1.2*var(--u));height:100%}.tppt .rpx .tp-l{display:contents}
    .tppt .rpx .tp-kick,.tppt .rpx h2{order:0;margin:0}.tppt .tp-ev.rpx .tp-r{order:1;flex:none;height:62%}.tppt .rpx .tp-cap{order:2}.tppt .rpx .tp-beats{order:3;flex:1 1 0;min-height:calc(14*var(--u))}
    .tppt .rpx h2{font-size:calc(3*var(--u))}.tppt .rpx .tp-beats li{font-size:calc(2.2*var(--u))}.tppt .tp-cap{font-size:calc(1.8*var(--u))}
    .tppt .tp-cv{flex-direction:column;align-items:stretch;gap:calc(2*var(--u))}.tppt .tc-mid{grid-template-columns:1fr;grid-template-rows:auto auto}.tppt .tc-gr{grid-template-rows:auto auto}.tppt .tc-lg{flex-wrap:wrap}.tppt .tp-good{flex-direction:column;justify-content:center;text-align:center;padding:0}.tppt .tp-gr,.tppt .tp-three{grid-template-columns:repeat(2,1fr)}
    .tppt .tp-bar{gap:6px;padding:0 10px}.tppt .tp-dots{flex-wrap:wrap;max-width:46vw}
  }`;
  function ppt(S, startKey, D0) {
    const R = S._tuR; if (!R && !D0) return;
    if (!document.getElementById('tu-css')) { const st = document.createElement('style'); st.id = 'tu-css'; st.textContent = CSS; document.head.appendChild(st); }
    if (!document.getElementById('tp-css')) { const st = document.createElement('style'); st.id = 'tp-css'; st.textContent = PCSS; document.head.appendChild(st); }
    const D = D0 || deck(S, R); D.forEach(d => { d.html = skx(S, d.html, { rp: !D0 }); }); const host = (S.el && S.el.closest('dialog')) || document.body;
    const ov = document.createElement('div'); ov.className = 'tppt'; ov.tabIndex = -1;
    const SIDE = D.G ? `<nav class="tp-side" aria-label="피드백 순서"><h6>피드백 순서</h6>${D.G.map((g, k) => `<button type="button" data-jump="${g.jump}" data-to="${g.to + 1}" style="--c:${g.c}"><i>${k + 1}</i><span>${U.esc(g.step)}</span></button>`).join('')}</nav>` : '';
    ov.innerHTML = `<i class="tp-hint l" aria-hidden="true">»</i><i class="tp-hint b"></i><div class="tp-stage">${SIDE}<div class="tp-deck">${D.map((d, i) => `<section class="tp-sl ${d.cls || ''}${i ? '' : ' cur'}">${d.html}</section>`).join('')}</div></div>
      <div class="tp-bar"><button type="button" class="tp-x" title="닫기 (Esc)">✕ 닫기</button><button type="button" class="tp-p" title="이전 (←)">‹</button><div class="tp-dots">${D.map((d, i) => `<i data-go="${i}" class="${d.rp ? 'rp' : ''}"></i>`).join('')}</div><span class="tp-pg"></span><button type="button" class="tp-n" title="다음 (→)">›</button><button type="button" class="tp-f" title="전체 화면 (F)">⛶</button></div>`;
    host.appendChild(ov); requestAnimationFrame(() => ov.classList.add('on')); ov.focus();
    // 메뉴·버튼 줄은 평소 접어 두고 가장자리에 마우스를 대면 올라옴
    ov.addEventListener('mousemove', e => { const r = ov.getBoundingClientRect(); ov.classList.toggle('showbar', e.clientY > r.bottom - 70 || !!e.target.closest('.tp-bar')); ov.classList.toggle('showside', e.clientX < r.left + 48 || !!e.target.closest('.tp-side')); });
    ov.addEventListener('mouseleave', () => ov.classList.remove('showbar', 'showside'));
    const SL = [...ov.querySelectorAll('.tp-sl')]; let cur = 0, off = null, mt = 0;
    let tk = 0, lastT = 0;
    const unmount = () => { clearTimeout(mt); clearInterval(tk); if (off) { try { off(); } catch (e) { } off = null; } };
    // 리플레이(정사각 판 + 아래 조작줄)를 칸 높이에 맞게 줄임
    const fit = rh => { const j = rh.querySelector('.jrp'); if (!j) return; for (let k = 0; k < 3; k++) { const st = j.querySelector('.stage'); if (!st) return; const ex = j.scrollHeight - st.offsetHeight, w = Math.max(160, Math.min(rh.clientWidth, rh.clientHeight - ex - 4)); j.style.width = w + 'px'; j.style.margin = '0 auto'; } };
    const mount = i => {
      unmount(); const d = D[i]; if (!d.rp) return; const sl = SL[i], rh = sl.querySelector('.tp-rh'), L = [...sl.querySelectorAll('.tp-beats li[data-bt]')];
      let hold = false, forceT = 0, deadHeld = false, lastPP = null, skipT = -1;
      const deadAt = () => { const x = L.find(li => li.dataset.k === 'dead'); return x ? +x.dataset.bt : Infinity; };
      const rpPP = () => rh.querySelector('.pp'), playing = () => { const pp = rpPP(); return !!pp && pp.textContent.trim() !== '▶'; };
      const hint = on => { let h = rh.querySelector('.tp-hold'); if (on && !h) { h = document.createElement('button'); h.type = 'button'; h.className = 'tp-hold'; h.innerHTML = '클릭 · <kbd>Space</kbd> · <kbd>→</kbd> 계속 재생 &nbsp;·&nbsp; <kbd>←</kbd> 이전 장'; h.addEventListener('click', e => { e.stopPropagation(); resume(); }); rh.appendChild(h); } if (h) h.classList.toggle('on', !!on); };
      // 멈출 때: 1초 안에 몰린 해설 줄은 한 번에 켬 (거의 같은 순간에 서너 번 멈추지 않게) · 쓰러짐 줄이 끼면 쓰러짐 멈춤으로 셈
      const holdAt = t => { let to = t; L.forEach(li => { const b = +li.dataset.bt; if (!li._held && b <= t + 1000) { li._held = 1; to = Math.max(to, b); if (li.dataset.k === 'dead') deadHeld = true; } }); forceT = Math.max(forceT, to); hold = true; if (playing()) rpPP().click(); hint(true); };
      const onT = (t0, man) => { if (man) forceT = Math.max(forceT, t0); lastT = Math.max(lastT, t0);
        // 쓰러짐: 리플레이 쪽 쓰러짐 시각과 해설 시각이 조금 다를 수 있음 → 리플레이가 스스로 멈추면(아래 tk) 거기서 같이 멈추고, 1.5초 넘게 지나도 안 멈추면 여기서 멈춤
        if (!man && !hold && !deadHeld && t0 >= deadAt() + 1500) holdAt(deadAt());
        // 해설 줄 시간에 닿으면 잠깐 멈추고 안내 → 클릭·스페이스로 이어 감 (쓰러짐 1.5초 전부터는 쓰러짐 멈춤에 맡김)
        const t = Math.max(t0, forceT);
        if (!hold) { const hit = L.filter(li => !li._held && +li.dataset.bt <= t + 150); if (hit.length && (man || !(!deadHeld && deadAt() - t0 <= 1500 && deadAt() - t0 > 150))) holdAt(Math.max(...hit.map(li => +li.dataset.bt))); }
        const tl = Math.max(t0, forceT); let last = -1; L.forEach((li, k) => { const on = +li.dataset.bt <= tl + 150; li.classList.toggle('on', on); if (on) last = k; }); L.forEach((li, k) => li.classList.toggle('now', k === last)); if (last >= 0 && L[last]._seen !== 1) { L[last]._seen = 1; const ul = L[last].parentElement, li = L[last]; if (ul && ul.scrollHeight > ul.clientHeight) { const y = li.offsetTop - ul.offsetTop; if (y < ul.scrollTop || y + li.offsetHeight > ul.scrollTop + ul.clientHeight) ul.scrollTo({ top: Math.max(0, y - ul.clientHeight / 2), behavior: 'smooth' }); } } };
      const go0 = t0 => { unmount(); lastT = 0; hold = false; forceT = 0; lastPP = null; skipT = -1; deadHeld = t0 >= deadAt() - 50; L.forEach(li => { li._seen = 0; li._held = +li.dataset.bt <= t0 + 150 ? 1 : 0; });
        rh.innerHTML = ''; const t1 = Date.now() + 1080;
        mt = setTimeout(() => { if (cur !== i) return;
          try { off = window.JamReplay.mount(rh, S.opt.replay, { zone: U.zoneOf(S), t0, mini: 1, pauseDeath: 1, focus: S.opt.replay._num2act ? S.opt.replay._num2act[S.target] : S.target, ans: d.rp.an, onTime: onT }); } catch (e) { rh.innerHTML = `<p class="tp-wait">리플레이를 못 불러옴 (${U.esc(e.message)})</p>`; return; }
          // 리플레이 조작줄이 새로 생기면(처음 · 장판 모양 데이터가 늦게 와서 리플레이가 다시 그려질 때) 자동 재생. 영상이 스스로 멈추면(쓰러짐 등) '계속 재생' 안내
          clearInterval(tk); tk = setInterval(() => { if (cur !== i) return; const pp = rpPP(); if (!pp) return;
            if (pp !== lastPP) { if (Date.now() < t1) return; lastPP = pp; mount._st = Date.now() + 1500; [0, 120, 500].forEach(q => setTimeout(() => { if (cur === i) fit(rh); }, q)); if (!hold && !playing()) pp.click(); if (hold) hint(true); return; }
            if (hold || playing() || Date.now() < (mount._st || 0)) return;
            const dt = deadAt();
            if (Math.abs(lastT - dt) <= 2500) { if (!deadHeld) { holdAt(dt); onT(lastT, 1); return; } if (skipT !== dt && lastT >= dt - 2500) { skipT = dt; pp.click(); return; } } // 이미 멈췄던 쓰러짐에서 리플레이가 또 멈추면 그냥 이어 감
            hold = true; hint(true); }, 200);
          sl.scrollTop = 0; onT(t0); }, 380); };
      // 이어 가기: 멈춘 리플레이를 다시 재생. 쓰러짐·끝으로 영상이 멈춘 뒤면 다음 해설 줄을 하나씩 켬. 남은 게 없으면 false
      // 클릭·스페이스 = 계속 재생 / 멈춤. 쓰러짐·끝에서 영상이 섰으면 남은 해설 줄을 하나씩 켬. 다 봤으면 false(→ 다음 장)
      const resume = nav => {
        if (nav && !L.find(li => !li._held)) return false;
        if (playing()) { rpPP().click(); hold = true; hint(true); return true; }
        const tm = rh.querySelector('.tm'), mm = tm && /(\d+):(\d+)\s*\/\s*(\d+):(\d+)/.exec(tm.textContent), atEnd = !!mm && +mm[1] * 60 + +mm[2] >= +mm[3] * 60 + +mm[4] - 1;
        const nx = L.find(li => !li._held), stuck = atEnd;
        hold = false; hint(false);
        if (stuck) { if (!nx) return false; onT(+nx.dataset.bt, 1); return true; }
        if (rpPP()) rpPP().click(); return true; };
      ov._resume = nav => cur === i && !!rh.querySelector('.pp') && resume(nav);
      // ← : 바로 앞 해설 줄로 되감아 다시 보기 (첫 줄이면 false → 이전 장)
      go0(d.rp.t0);
      sl._go0 = go0; /* 다시 들어온 장에서도 지금 상태로 (예전엔 처음 들어왔을 때 상태를 붙잡고 있어 다시 보기 뒤 멈춤이 안 됐음) */
      const ag = sl.querySelector('.tp-again'); if (ag && !ag._b) { ag._b = 1; ag.addEventListener('click', e => { e.stopPropagation(); sl._go0(D[i].rp.t0); }); }
      L.forEach(li => { if (li._b) return; li._b = 1; li.style.cursor = 'pointer'; li.title = '이 순간부터 다시'; li.addEventListener('click', e => { e.stopPropagation(); sl._go0(Math.max(0, +li.dataset.bt - 2500)); }); });
    };
    const go = i => { i = Math.max(0, Math.min(SL.length - 1, i)); if (i === cur && SL[i].classList.contains('cur') && (off || !D[i].rp)) return; unmount(); const old = cur; cur = i;
      SL.forEach((s, k) => { s.classList.toggle('cur', k === cur); s.classList.toggle('past', k < cur); if (k === old && k !== cur) { const rh = s.querySelector('.tp-rh'); if (rh) rh.innerHTML = '<p class="tp-wait">리플레이 준비 중…</p>'; } });
      ov.querySelectorAll('.tp-dots i').forEach((d, k) => d.classList.toggle('on', k === cur));
      ov.classList.toggle('hasside', !!D.G && cur >= (D.side0 || 2)); ov.querySelectorAll('.tp-side button').forEach(b => { const a = +b.dataset.jump, z = +b.dataset.to; b.classList.toggle('on', cur >= a && cur <= z); b.classList.toggle('done', cur > z); }); ov.querySelector('.tp-pg').textContent = `${cur + 1} / ${SL.length}`; mount(cur); };
    const close = () => { unmount(); document.removeEventListener('keydown', key, true); window.removeEventListener('keydown', spc, true); window.removeEventListener('keyup', spc, true); if (document.fullscreenElement === ov) document.exitFullscreen().catch(() => {}); ov.classList.remove('on'); setTimeout(() => ov.remove(), 300); };
    ov.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-tpx]')) { e.preventDefault(); e.stopPropagation(); close(); } }, true); // 마지막 장 '나가려면 Esc' 눌러도 나감
    const fs = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (ov.requestFullscreen) ov.requestFullscreen().catch(() => {}); };
    const key = e => { if (!ov.isConnected || document.querySelector('.fbrp')) return; const k = e.key;
      if (k === 'Escape') { if (document.fullscreenElement) return; e.preventDefault(); e.stopPropagation(); close(); }
      else if (k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); e.stopPropagation(); go(cur + 1); }
      else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); e.stopPropagation(); go(cur - 1); }
      else if (k === 'Home') { e.preventDefault(); e.stopPropagation(); go(0); } else if (k === 'End') { e.preventDefault(); e.stopPropagation(); go(SL.length - 1); }
      else if ((k === 'f' || k === 'F') && !e.target.closest('input,textarea')) { e.preventDefault(); e.stopPropagation(); fs(); } };
    document.addEventListener('keydown', key, true);
    // 스페이스 = 이어 보기(없으면 다음 장). 리플레이 자체 스페이스(재생/멈춤)보다 먼저 받아서 막음
    const spc = e => { if (!(e.key === ' ' || e.code === 'Space' || e.key === 'ArrowRight') || !ov.isConnected || document.querySelector('.fbrp') || (e.target.closest && e.target.closest('textarea,input[type=text],input[type=search],input:not([type])'))) return; if (e.target.closest && e.target.closest('.tp-rh select,.tp-rh input,.tp-rh button') && e.target.blur) e.target.blur(); e.preventDefault(); e.stopImmediatePropagation(); if (e.type !== 'keydown' || e.repeat) return;
      if (!(D[cur].rp && ov._resume && ov._resume(e.key === 'ArrowRight'))) go(cur + 1); };
    window.addEventListener('keydown', spc, true); window.addEventListener('keyup', spc, true);
    if (host.tagName === 'DIALOG') host.addEventListener('cancel', e => { if (ov.isConnected) e.preventDefault(); }, { once: true });
    ov.querySelector('.tp-x').addEventListener('click', close); ov.querySelector('.tp-f').addEventListener('click', fs);
    ov.querySelector('.tp-p').addEventListener('click', () => go(cur - 1)); ov.querySelector('.tp-n').addEventListener('click', () => go(cur + 1));
    ov.querySelectorAll('.tp-dots i').forEach(d => d.addEventListener('click', () => go(+d.dataset.go)));
    ov.querySelector('.tp-stage').addEventListener('click', e => { if (e.target.closest('a,button,.tp-r,input,label,.tu-strip,.tp-ck,.tp-fo2,.tp-side,.tp-beats li')) return; if (D[cur].rp && ov._resume && ov._resume()) return; const r = ov.querySelector('.tp-deck').getBoundingClientRect(); if (e.clientX < r.left + r.width / 3) go(cur - 1); else go(cur + 1); });
    ov.querySelectorAll('.tu-strip i[data-rp]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); if (window.JamFB && window.JamFB.popReplay && S.opt.replay) window.JamFB.popReplay(S.opt.replay, +b.dataset.rp, U.zoneOf(S)); }));
    { const ck = ov.querySelector('.tp-ck'); if (ck) ck.querySelectorAll('[data-tuck]').forEach(c => c.addEventListener('change', () => { ckSave(S, ck); const pg = S.el && S.el.querySelector('.tu-check:not(.tp-ck)'); if (pg) pg.querySelectorAll('[data-tuck]').forEach(x => { const y = [...ck.querySelectorAll('[data-tuck]')].find(q => q.dataset.tuck === x.dataset.tuck); if (y) x.checked = y.checked; }); const c2 = pg && pg.querySelector('.tu-cnt'), c1 = ck.querySelector('.tu-cnt'); if (c2 && c1) c2.textContent = c1.textContent; })); }
    ov.querySelectorAll('.tp-fo2 li[data-jump], .tp-dl2 li[data-jump], .tp-side button[data-jump]').forEach(r => r.addEventListener('click', e => { e.stopPropagation(); go(+r.dataset.jump); }));
    ov.querySelector('.tp-pg').textContent = `1 / ${SL.length}`; ov.querySelector('.tp-dots i').classList.add('on');
    if (startKey) { const si = D.findIndex(d => d.key === startKey || (d.keys || []).includes(startKey)); if (si > 0) setTimeout(() => go(si), 60); }
    return ov;
  }
  // 릴 과외용: 한 판·한 사람 과외 결과를 짧게 (digest에 같이 저장)
  function brief(S, api) {
    if (api) U = api; const R = build(S), M = R.mit || { rows: [], wasted: [], never: [] }, X = R.rot || {}, A = S.A || {}, nm = g => U.abName(S, g);
    return { v: 2, g: R.grade, job: R.job, role: R.role,
      top: R.top.map(h => ({ key: h.key, cat: h.cat, title: h.title, t: h.t, how: String((h.how || [])[0] || '') })),
      mech: R.mech.filter(m => m.k !== 'carry').map(m => ({ k: m.k, n: m.n, t: m.t, amt: m.amt || 0, with: m.with || 0, why: m.why || '' })),
      mq: (R.mechQ || []).map(m => ({ n: m.n, t: m.t, why: m.why || '' })),
      live: R.live.map(l => ({ t: l.t, sk: l.sk, early: !!l.early, first: !!l.first, after: l.after || 0, hpB: l.x && l.x.hpB != null ? Math.round(l.x.hpB) : null, mit: ((l.x && l.x.mit) || []).map(a => a.n), ready: (l.ready || []).slice(0, 3), down: l.down || 0 })),
      mit: { sc: M.score, no: M.rows.filter(r => r.st === 'none' && !r.weak).map(r => ({ n: r.n, t: r.t, rd: (r.ready || [])[0] || null })), w: M.wasted.length, nv: M.never || [],
        rows: M.rows.filter(r => !r.weak).map(r => ({ n: r.n, t: r.t, st: r.st, tb: r.tb ? 1 : 0, rd: (r.ready || []).slice(0, 2), mine: r.mine || [], dead: (r.dead || []).length })),
        wx: M.wasted.map(w => ({ n: w.n, t: w.t })) },
      rot: { cb: (X.combo || []).length, cbN: X.comboN || 0, cbT: (X.combo || [])[0] ? X.combo[0].t : null, idle: X.idle || 0, gapT: (X.gaps || [])[0] ? X.gaps[0].t : null, bb: (X.burst || []).filter(b => b.bad > 0).length, cdl: (X.cdl || []).reduce((a, c) => a + c.lost, 0), intr: (X.intr || []).length,
        cdx: (X.cdl || []).filter(c => c.lost >= 1).map(c => ({ n: nm(c.g), lost: c.lost, t: c.worst ? c.worst[0] : (c.times || [])[0] || null })),
        bx: (X.burst || []).filter(b => b.bad > 0).map(b => ({ t: b.s, got: b.got, want: b.want, miss: (b.miss || []).map(m => nm(m.g)) })),
        bn: (X.burst || []).length,
        cbx: (X.combo || []).slice(0, 10).map(c => ({ t: c.t, g: nm(c.g), miss: (c.missing || []).map(nm), inter: (c.inter || []).map(q => nm(q.g)) })),
        gx: (X.gaps || []).map(g => ({ t: g.t, d: g.d, during: g.during || [] })),
        ix: (X.intr || []).map(x => ({ t: x.t, g: nm(x.g) })), clip: (X.clip || []).length },
      x: { up: A.abc ? A.abc.up : null, posi: A.posi && !A.posi.none ? { n: A.posi.n, bad: A.posi.bad.length } : null, al: (A.align || []).length ? { n: A.align.length, ok: A.align.filter(a => a.ok).length } : null, oh: A.heal ? A.heal.over : null },
      rc: (R.roleck || []).map(r => [r[0], r[2]]) };
  }
  window.JamTutor = { view, bind, _build: S => build(S), brief, opener: (...a) => opener(...a), open: (S, api) => { if (api) U = api; return ppt(S); }, css: ensureCss, skx: (S, h, api, o) => { if (api) U = api; return skx(S, h, o); }, remind: n => remind(n), show: (S, D, api) => { if (api) U = api; return ppt(S, null, D); }, jst: (a, b, c) => jst(a, b, c), how: (S, n, api) => { if (api) U = api; try { return howCard(S, n); } catch (e) { return []; } } };
})();
