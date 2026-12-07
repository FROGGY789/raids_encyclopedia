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
  const sec = ms => (ms / 1000).toFixed(ms < 10000 ? 1 : 0) + '초';
  const DIR8 = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
  const dirOf = (x, y) => DIR8[Math.round(((Math.atan2(x, -y) * 180 / Math.PI) + 360) % 360 / 45) % 8];

  /* ================= 계산 ================= */
  function build(S) {
    const A = S.A, dc = S.dc, id = S.target, job = U.tjob(S), role = U.roleOf(job), me = U.tname(S), nm = g => U.abName(S, g);
    const R = { id, job, role, me, hw: [], mech: [], mit: null, rot: {}, live: [], roleck: [] };
    const myDeaths = S.deaths.filter(d => d.id === id);
    const deadAt = t => myDeaths.some(d => { const nx = A.acts.find(a => a.t > d.t + 1000); return t >= d.t && t <= (nx ? nx.t : S.dur); });
    const cut = S.wipeT != null ? S.wipeT - 3000 : S.dur; // 전멸이 시작된 뒤는 안 셈

    /* ---------- ① 기믹·이동 ---------- */
    const tankOnly = c => [...c.tg].every(x => U.roleOf((S.players.find(p => p.id === x) || {}).job) === 'T');
    const hits = (dc.CL || []).filter(c => c.tg.has(id) && c.tg.size <= 2 && c.t < cut && !AUTO.test(String(c.n || '').trim()) && !U.FORCED.test(c.n) && !tankOnly(c));
    hits.forEach(c => R.mech.push({ k: 'hit', t: c.t, n: c.n, g: c.g, amt: (c.ev.find(h => h.tid === id) || {}).amt || 0, with: c.tg.size }));
    (dc.spl || []).forEach(q => { if (q.t >= cut) return; if (q.ex.includes(id)) R.mech.push({ k: 'spl', t: q.t, n: q.n, car: q.carN }); else if (q.car.includes(id)) R.mech.push({ k: 'carry', t: q.t, n: q.n, ex: q.exN }); });
    ((dc.AU && dc.AU.get(id)) || []).filter(a => (a.k === 'v' || a.k === 'doom') && a.s < cut).forEach(a => { if (!R.mech.some(m => m.k === 'vuln' && m.n === a.n && Math.abs(m.t - a.s) < 1500)) R.mech.push({ k: 'vuln', t: a.s, n: a.n, d: a.e - a.s }); });
    for (let i = R.mech.length - 1; i >= 0; i--) { const m = R.mech[i]; if (m.k === 'hit' && R.mech.some(q => q.k === 'spl' && q.n === m.n && Math.abs(q.t - m.t) < 1500)) { const q = R.mech.find(q2 => q2.k === 'spl' && q2.n === m.n && Math.abs(q2.t - m.t) < 1500); q.amt = m.amt; R.mech.splice(i, 1); } }
    R.mech.sort((a, b) => a.t - b.t);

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
    const missed = raidR.filter(r => r.st === 'none' && r.ready.length).length + tbR.filter(r => r.st === 'none' && r.ready.length).length;
    const myUses = MK.filter(k => k.type === 'party' || k.type === 'en').reduce((a, k) => a + k.uses.filter(u => u < cut).length, 0);
    const parts = [];
    if (tbR.length) parts.push(tbR.filter(r => r.st === 'mine').length / tbR.length);
    if (raidR.filter(r => !r.weak).length && (MK.some(k => k.type === 'party' || k.type === 'en') || never.length)) parts.push(1 - raidR.filter(r => r.st === 'none' && !r.weak).length / raidR.filter(r => !r.weak).length);
    if (myUses) parts.push(1 - wasted.filter(w => !/self/.test((kinds.get(w.n) || {}).type || '')).length / myUses);
    if (never.length && raidR.length) parts.push(Math.max(0, 1 - never.length * 0.35));
    R.mit = { rows, wasted, never, MK, missed, score: parts.length ? Math.round(parts.reduce((a, x) => a + x, 0) / parts.length * 100) : null, raidN: raidR.length, tbN: tbR.length };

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
    R.rot.gaps = A.abc.gaps.filter(g => g.t < cut).slice(0, 8).map(g => { const be = A.acts.filter(a => a.t <= g.t).slice(-1)[0], af = A.acts.find(a => a.t > g.t + 500); const mv = (S.dc.CL || []).filter(c => c.t >= g.t && c.t <= g.t + g.d && c.tg.size >= 1).map(c => c.n); return { t: g.t, d: g.d, be: be && be.g, af: af && af.g, start: g.start, during: [...new Set(mv)].filter(n => !AUTO.test(n)).slice(0, 3) }; });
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

    /* ---------- ④ 생존·사망 ---------- */
    R.live = (dc.D || []).filter(x => x.id === id).map(x => {
      const wp = dc.wipe, first = wp && wp.first === x, inChain = wp && wp.chain.includes(x);
      const after = wp && first ? wp.chain.length - 1 : 0, nx = A.acts.find(a => a.t > x.d.t + 1000);
      const t = x.kb ? x.kb.t : x.d.t;
      return { x, t: x.d.t, sk: x.kb ? nm(x.kb.g) : x.d.by, first, inChain, after, down: nx ? nx.t - x.d.t : S.dur - x.d.t, ready: readyOf(role === 'T' ? ['self', 'party', 'en'] : ['party', 'en', 'self'], t).map(k => k.n), early: S.wipeT == null || x.d.t < S.wipeT - 3000 };
    });

    /* ---------- 역할 점검 ---------- */
    const RC = R.roleck, ck = k => A.ck.find(c => c.k === k);
    if (role === 'T') {
      RC.push(['탱버에 생존기 켜고 받기', tbR.length ? `${tbR.filter(r => r.st === 'mine').length} / ${tbR.length}번` : '이 판엔 탱버로 잡힌 공격 없음', tbR.length ? tbR.filter(r => r.st === 'mine').length / tbR.length : null]);
      const rep = MK.find(k => k.n === '앙갚음'); RC.push(['전체 공격에 앙갚음', rep ? `${raidR.filter(r => r.mine.includes('앙갚음')).length} / ${raidR.length}번 (총 ${rep.uses.length}번 씀)` : raidR.length ? '한 번도 안 씀' : '전체 공격 없음', rep && raidR.length ? Math.min(1, raidR.filter(r => r.mine.includes('앙갚음')).length / Math.max(1, Math.min(raidR.length, Math.floor(S.dur / 60000) + 1))) : raidR.length ? 0 : null]);
      RC.push(['보스 방향 돌리기', '확인 불가 — 보스 방향은 기록돼도 「파티를 향했는지」 판정 기준을 아직 못 만듦', null]);
      RC.push(['어그로(적개심) 유지', '확인 불가 — ACT 로그에 적개심 순위가 안 남음', null]);
    } else if (role === 'H') {
      const fh = ck('free'); if (fh) RC.push(['능력(무료) 힐 먼저', fh.items[0], fh.v]);
      if (A.heal) RC.push(['오버힐', `전체 ${U.pct(A.heal.over)}${A.heal.gcdOver != null ? ` · GCD 힐 ${U.pct(A.heal.gcdOver)}` : ''}`, 1 - A.heal.over]);
      const ov = raidR.filter(r => r.mine.length && r.mine.length + r.others.length >= 4);
      RC.push(['경감 겹치기(낭비)', ov.length ? `${ov.length}번 — ${ov.slice(0, 3).map(r => `${U.mmss(r.t)} ${r.n}에 ${r.mine.concat(r.others).length}개`).join(' · ')}` : '겹쳐서 낭비한 적 없음', ov.length ? Math.max(0, 1 - ov.length * 0.25) : 1]);
      const rs = A.acts.filter(a => RAISE.test(nm(a.g)));
      const pd = S.deaths.filter(d => d.id !== id && (S.wipeT == null || d.t < S.wipeT - 3000)).map(d => { const r = rs.find(a => a.t > d.t); return r ? r.t - d.t : null; }).filter(v => v != null && v < 60000);
      RC.push(['부활 타이밍', rs.length ? `부활 ${rs.length}번 · 쓰러진 뒤 평균 ${sec(pd.reduce((a, v) => a + v, 0) / Math.max(1, pd.length))} 만에 시전` : S.deaths.some(d => d.id !== id) ? '이 판에서 부활 안 씀' : '쓰러진 사람 없음', rs.length && pd.length ? Math.max(0, Math.min(1, 1 - (pd.reduce((a, v) => a + v, 0) / pd.length - 6000) / 20000)) : null]);
    } else {
      const al = A.align, bw = R.rot.burst; RC.push(['버스트를 파티 시너지에', al.length ? `2분 버스트 ${al.filter(a => a.ok).length} / ${al.length}번 시너지와 겹침` : bw.length ? `시너지 구간 ${bw.length}번 중 큰 기술 다 넣은 구간 ${bw.filter(b => !b.miss.length).length}번` : '맞출 시너지 없음(레벨·파티 구성)', al.length ? al.filter(a => a.ok).length / al.length : bw.length ? bw.filter(b => !b.miss.length).length / bw.length : null]);
      if (MELEE.test(job)) RC.push(['방향 기술(측면·후방)', A.posi ? `${A.posi.n - A.posi.bad.length} / ${A.posi.n}번 성공` : '위치 기록이 없어 확인 불가', A.posi ? A.posi.v : null]);
    }
    RC.push(['게이지 낭비', '확인 불가 — ACT 로그에 다른 사람 게이지 숫자가 안 남음 (기술 횟수로 추정한 값은 「딜사이클·점검」 탭)', null]);

    /* ---------- 숙제 후보 ---------- */
    const H = R.hw, add = (o) => H.push(o);
    R.live.filter(l => l.early).forEach(l => add({ key: 'death:' + l.sk, cat: 'live', score: 100 + (l.first ? 40 : 0), t: l.t, title: `${U.mmss(l.t)} 「${l.sk}」 — 사망${l.first ? ' (전멸의 시작)' : ''}`, what: [l.x.why, l.x.hpB != null ? `맞기 전 HP ${Math.round(l.x.hpB)}%` : null, `그때 켜져 있던 경감: ${l.x.mit.length ? l.x.mit.map(a => a.n).join(' · ') : '없음'}`, l.first && l.after ? `내가 쓰러진 뒤 ${l.after}명이 연달아 쓰러짐` : null, `쓰러져 있던 시간 ${sec(l.down)}`].filter(Boolean), how: howDeath(S, l), n: l.sk }));
    const byHit = new Map(); R.mech.filter(m => m.k === 'hit' || m.k === 'spl').forEach(m => { const g = byHit.get(m.n) || byHit.set(m.n, []).get(m.n); g.push(m); });
    byHit.forEach((L, n) => { if (R.live.some(l => l.sk === n && l.early)) return; add({ key: 'hit:' + n, cat: 'mech', score: 28 * L.length + Math.min(20, L.reduce((a, m) => a + (m.amt || 0), 0) / 20000), t: L[0].t, title: `「${n}」 ${L.length}번 맞음`, what: [`${L.map(m => U.mmss(m.t)).join(', ')} — ${L[0].k === 'spl' ? `다른 사람(${(L[0].car || []).join('·')})에게 찍힌 장판에 같이 휘말림` : '이 순간 나 포함 2명 이하만 맞은 공격 = 피할 수 있었던 공격'}`, L.some(m => m.amt) ? `받은 피해 합계 ${U.num(L.reduce((a, m) => a + (m.amt || 0), 0))}` : null].filter(Boolean), how: howCard(S, n), n }); });
    const vul = R.mech.filter(m => m.k === 'vuln'); if (vul.length) add({ key: 'vuln', cat: 'mech', score: 18 * vul.length, t: vul[0].t, title: `실수 디버프 ${vul.length}번 (${[...new Set(vul.map(v => v.n))].slice(0, 2).join(' · ')})`, what: vul.slice(0, 4).map(v => `${U.mmss(v.t)} 「${v.n}」 ${sec(v.d)} 동안 붙어 있음`), how: ['디버프가 붙은 직전 기믹을 아래 「기믹·이동」에서 확인', '붙어 있는 동안 다음 공격에 더 아프니 그 사이 경감·힐을 먼저 요청'] });
    const tbNone = tbR.filter(r => r.st === 'none'); if (tbNone.length) add({ key: 'tb', cat: 'mit', score: 45 * tbNone.length, t: tbNone[0].t, title: `탱버 「${tbNone[0].n}」 생존기 없이 받음${tbNone.length > 1 ? ` (${tbNone.length}번)` : ''}`, what: tbNone.slice(0, 4).map(r => `${U.mmss(r.t)} 「${r.n}」 1회 ${U.num(r.avg)}${r.ready.length ? ` · 그때 쿨이 돌아와 있던 것: ${r.ready.join(' · ')}` : ''}`), how: tbNone[0].ready.length ? [`「${tbNone[0].n}」 시전 바가 뜨면 ${U.mmss(Math.max(0, tbNone[0].t - 6000))}~${U.mmss(Math.max(0, tbNone[0].t - 1000))} 사이에 「${tbNone[0].ready[0]}」`, '탱버는 매번 같은 시간에 옴 — 공략 노트 외생기 표의 탱버 줄을 미리 외우기'] : ['그때는 생존기 쿨이 다 돌고 있었음 → 앞쪽에서 생존기를 아무 데나 쓰지 말고 탱버 순서에 맞춰 아껴 두기'], n: tbNone[0].n });
    const raidNone = raidR.filter(r => r.st === 'none' && r.ready.length && !r.weak); if (raidNone.length) add({ key: 'mit', cat: 'mit', score: 16 * raidNone.length + raidNone.filter(r => r.dead.length).length * 30, t: raidNone[0].t, title: `${U.mmss(raidNone[0].t)} 「${raidNone[0].n}」 — 경감 안 씀${raidNone.length > 1 ? ` 외 ${raidNone.length - 1}번` : ''}`, what: raidNone.slice(0, 4).map(r => `${U.mmss(r.t)} 「${r.n}」(1인 ${U.num(r.avg)}) — 파티에 경감 0개 · 내 「${r.ready.join('」「')}」 쿨 있었음${r.dead.length ? ` · 이때 ${r.dead.length}명 사망` : ''}`), how: raidNone.slice(0, 2).map(r => `${U.mmss(Math.max(0, r.t - 8000))}~${U.mmss(Math.max(0, r.t - 1000))} 사이에 「${r.ready[0]}」`), n: raidNone[0].n });
    const ws = wasted.filter(w => (kinds.get(w.n) || {}).type !== 'self' || role === 'T'); if (ws.length >= 1) add({ key: 'mitw', cat: 'mit', score: 9 * ws.length, t: ws[0].t, title: `경감 ${ws.length}번을 허공에 씀`, what: ws.slice(0, 4).map(w => `${U.mmss(w.t)} 「${w.n}」 — 켜진 동안 큰 공격 없음${w.next ? ` (다음 큰 공격 ${U.mmss(w.next.t)} 「${w.next.n}」)` : ''}`), how: ws[0].next ? [`「${ws[0].n}」${U.JO(ws[0].n, '은')} ${U.mmss(Math.max(0, ws[0].next.t - 8000))}~${U.mmss(Math.max(0, ws[0].next.t - 1000))} 사이로 미루기`] : ['경감은 쿨마다 돌리는 게 아니라 큰 공격 직전에'] });
    if (R.rot.combo.length) { const c0 = R.rot.combo[0]; add({ key: 'combo', cat: 'rot', score: 7 * R.rot.combo.length, t: c0.t, title: `콤보 ${R.rot.combo.length}번 끊김 — 「${nm(c0.g)}」 등`, what: R.rot.combo.slice(0, 3).map(c => comboLine(S, c)), how: ['콤보 중간에 원거리 기술·다른 콤보 첫 단계를 끼우면 끊김', '이동해야 하면 콤보 기술 대신 능력(oGCD)·원거리 기술은 콤보가 끝난 뒤로'] }); }
    if (R.rot.idle > 4000 && R.rot.gaps.length) { const g0 = R.rot.gaps[0]; add({ key: 'gap', cat: 'rot', score: R.rot.idle / 1000 * 1.3, t: g0.t, title: `GCD ${sec(R.rot.idle)} 비움 → 약 ${Math.round(R.rot.idle / gcdMs)}번 덜 누름`, what: R.rot.gaps.slice(0, 3).map(g => `${U.mmss(g.t)} ${sec(g.d)} 공백 · ${g.be ? nm(g.be) : '-'} → ${g.af ? nm(g.af) : '-'}${g.during.length ? ` (그 사이 보스: ${g.during.join(', ')})` : ''}`), how: ['이동 기믹 때는 즉시 시전·원거리 GCD로 이어 가기', '장판이 끝나기 1초 전 미리 다음 자리로 걸어가 있기'] }); }
    const wb = R.rot.burst.slice().sort((a, b) => b.bad - a.bad)[0]; if (wb && wb.bad >= 3) add({ key: 'burst', cat: 'rot', score: wb.bad * 6, t: wb.s, title: `${U.mmss(wb.s)} 버스트 — ${wb.miss.length ? `「${nm(wb.miss[0].g)}」 빠짐` : `GCD ${wb.got}/${wb.want}번`}`, what: [wb.miss.length ? wb.miss.map(m => `「${nm(m.g)}」${U.JO(nm(m.g), '을')} 이 구간 밖 ${U.mmss(m.at)}에 씀 (${m.at < wb.s ? `${sec(wb.s - m.at)} 일찍` : `${sec(m.at - wb.s)} 늦게`})`).join(' · ') : null, `시너지 20초 동안 GCD ${wb.got} / ${wb.want}번`].filter(Boolean), how: ['파티 시너지가 켜지는 순간 → 내 버스트 버프 → 큰 기술 순서로 20초 안에 몰기', '쿨이 몇 초 남았으면 시너지까지 기다렸다 같이'] });
    if (R.rot.intr.length >= 3) add({ key: 'int', cat: 'rot', score: 3 * R.rot.intr.length, t: R.rot.intr[0].t, title: `시전 ${R.rot.intr.length}번 끊김`, what: R.rot.intr.slice(0, 4).map(x => `${U.mmss(x.t)} 「${nm(x.g)}」 시전하다 끊김 (약 ${sec(x.lost)} 손해)`), how: ['장판이 깔릴 걸 알면 시전 기술 대신 즉시 시전 기술로', '움직이기 직전엔 시전 시작하지 않기'] });
    (A.cds || []).filter(c => c.max - c.uses >= 1 && (U.BURST.has(c.g) || c.max - c.uses >= 2)).forEach(c => add({ key: 'cd:' + c.g, cat: 'rot', score: 9 * (c.max - c.uses) + (U.BURST.has(c.g) ? 6 : 0), t: c.first || 0, title: `「${nm(c.g)}」 ${c.max - c.uses}번 덜 씀`, what: [`쓸 수 있던 ${c.max}번 중 ${c.uses}번 (${c.times.map(t => U.mmss(t)).join(', ')})`, c.drift > 8000 ? `쿨이 돌아온 뒤 평균 ${Math.round(c.drift / 1000 / Math.max(1, c.uses - 1))}초씩 늦게 누름` : null].filter(Boolean), how: [`쿨이 돌아오면 바로 · 2분 버스트 기술이면 시너지에 맞춰`] }));
    if (role === 'H' && A.heal && A.heal.over > 0.4) add({ key: 'oh', cat: 'rot', score: (A.heal.over - 0.3) * 90, t: 0, title: `오버힐 ${U.pct(A.heal.over, 0)}`, what: A.heal.rows.filter(r => r.total + r.over > 0).sort((a, b) => b.over - a.over).slice(0, 3).map(r => `「${r.name}」 오버힐 ${U.pct(r.over / (r.total + r.over), 0)}`), how: ['HP가 70% 넘으면 GCD 힐 대신 공격 마법', '큰 공격 직후에 능력 힐 → 모자라면 그때 GCD 힐'] });
    if (A.posi && A.posi.bad.length >= 3) add({ key: 'posi', cat: 'rot', score: 4 * A.posi.bad.length, t: A.posi.bad[0].a.t, title: `방향 기술 ${A.posi.bad.length}번 실패`, what: A.posi.bad.slice(0, 3).map(r => `${U.mmss(r.a.t)} 「${nm(r.a.g)}」 — ${r.need === 'r' ? '후방' : '측면'} 기술을 ${r.side === 'r' ? '후방' : r.side === 'f' ? '측면' : '정면'}에서`), how: ['방향 기술 한 GCD 전에 미리 자리 잡기', '기믹 때문에 못 가면 진북'] });
    H.sort((a, b) => b.score - a.score);
    const seen = new Set(); R.top = H.filter(h => { if (seen.has(h.key)) return false; seen.add(h.key); return true; }).slice(0, 3);

    /* ---------- 등급 ---------- */
    const part = k => { const p = S.SC && S.SC.parts.find(x => x.k === k); return p ? p.v : null; };
    const avg = a => { const v = a.filter(x => x != null); return v.length ? Math.round(v.reduce((x, y) => x + y, 0) / v.length) : null; };
    R.grade = { mech: Math.max(0, 100 - 20 * (R.mech.filter(m => m.k !== 'carry').length)), mit: R.mit.score, rot: avg([part('GCD 적용'), part('딜사이클'), part('재사용 기술'), part('시너지 맞추기')]), live: part('생존') };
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
  function howDeath(S, l) {
    const c = l.x.cat;
    if (c === 'mech') return (l.x.sp ? [`「${l.x.sp.n}」 대상(${l.x.sp.car.join('·')})이 생기면 그 사람 곁을 바로 비우기 — 대상자는 무리 밖으로`] : []).concat(howCard(S, l.sk)).slice(0, 4);
    if (c === 'tank') return l.ready.length ? [`그때 「${l.ready.join('」「')}」 쿨이 돌아와 있었음 → 탱버 1~5초 전에 하나 켜기`] : ['생존기가 모두 쿨이었음 → 앞쪽 생존기를 탱버 순서에 맞춰 아끼기'];
    if (c === 'mit') return [l.ready.length ? `내 「${l.ready.join('」「')}」 쿨이 있었음 → 이 공격 직전에` : '파티 경감이 비어 있던 공격 — 공략 노트 외생기 표에서 이 공격 담당 확인', '전체 공격 전엔 HP를 가득 채워 두기'];
    if (c === 'heal') return [`맞기 전 HP ${l.x.hpB != null ? Math.round(l.x.hpB) + '%' : '부족'} — 앞 공격 뒤 회복이 늦었음`, l.ready.length ? `스스로 「${l.ready[0]}」${U.JO(l.ready[0], '으로')} 버티기` : '자힐·포션으로 직접 채우기'];
    if (c === 'burst') return ['연달아 맞는 구간 — 첫 대에 경감, 둘째 대 전에 힐', '맞은 순서는 위 「무슨 일」 참고'];
    return ['리플레이로 쓰러지기 직전 5초를 다시 보기'];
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
  function cover(S, R) {
    const n = R.top.length, g = R.grade, worst = CATS.filter(c => g[c[0]] != null).sort((a, b) => g[a[0]] - g[b[0]])[0];
    const verdict = !n ? '크게 고칠 게 없는 판. 아래 장에서 세부만 다듬자.' : `${worst ? `제일 약한 건 ${worst[1].slice(2)}. ` : ''}1번 숙제(${R.top[0].title.replace(/^\d+:\d+\s*/, '')})부터 잡자.`;
    return `<section class="tu-cover"><div class="tu-big"><b>${n}</b><span>고치면 되는 것</span></div>
      <div class="tu-grades">${CATS.map(c => `<div class="tu-g"><span>${c[1].slice(2)}</span><b style="color:${GC(g[c[0]])}">${GRADE(g[c[0]])}</b><small>${g[c[0]] == null ? '볼 것 없음' : g[c[0]] + '점'}</small></div>`).join('')}</div>
      <p class="tu-verdict">${U.esc(verdict)}</p>
      <div class="tu-stripw"><div class="meta" style="margin:0 0 4px">10초 칸 · 빨강 = 사망·피격 · 노랑 = 경감 비움·콤보 끊김·공백 · 회색 = 쓰러져 있음 · 칸을 누르면 그 시점 리플레이</div>${strip(S, R)}</div></section>`;
  }
  function hwCards(S, R) {
    if (!R.top.length) return '<section><h3>숙제</h3><p class="empty">이번 판 숙제 없음 👍</p></section>';
    return `<section><h3>숙제 TOP${R.top.length} <small>클리어에 영향이 큰 순서 · 사망 > 피할 수 있던 피격 > 탱버·경감 > 딜사이클</small></h3><div class="tu-hw">${R.top.map((h, i) => `<article class="tu-card" style="--c:${CATN[h.cat][2]}">
      <div class="tu-num">${i + 1}</div><div class="tu-cb"><span class="tu-chip">${CATN[h.cat][1]}</span><h4>${U.esc(h.title)}</h4>
      <div class="tu-wh"><b>무슨 일</b><ul>${h.what.map(w => `<li>${U.esc(w)}</li>`).join('')}</ul></div>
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
  function miniMap(S, m) {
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
    svg += `<defs><marker id="tuArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1f8a55"/></marker></defs><g transform="translate(${here[0]} ${here[1]})"><circle r="7.5" fill="#e5484d"/><path d="M-3.5 -3.5L3.5 3.5M3.5 -3.5L-3.5 3.5" stroke="#fff" stroke-width="2"/></g></svg>`;
    const m2 = v => (v * D.R / 100), dc = Math.hypot(here[0], here[1]);
    const lines = [`맞은 자리: 판 ${dc < 12 ? '한가운데' : `중앙에서 ${dirOf(here[0], here[1])}쪽 ${Math.round(m2(dc))}m`}${boss ? ` · 보스와 ${Math.round(m2(Math.hypot(here[0] - boss[0], here[1] - boss[1])))}m` : ''}`,
      moved < 1 ? '맞기 직전 2초 동안 거의 안 움직임 → 장판을 못 봤거나 자리를 몰랐음' : moved < 4 ? `맞기 직전 2초 동안 ${moved.toFixed(1)}m 움직임 → 피하기 시작이 늦었음` : `맞기 직전 2초 동안 ${moved.toFixed(0)}m 달림 → 방향을 잘못 잡았거나 한 박자 늦음`];
    if (ans) lines.push(`공략상 내 자리(${slot}): ${Math.hypot(ans[0], ans[1]) < 12 ? '한가운데' : `${dirOf(ans[0], ans[1])}쪽`} · 거기까지 ${Math.round(m2(Math.hypot(ans[0] - here[0], ans[1] - here[1])))}m 떨어져 있었음`);
    else if (zone && !/buf|safe|ok/.test(String(zone.k || ''))) lines.push('공략 카드의 위험 지대(빨강) 안에 서 있었음');
    else if (!gh) lines.push('이 기술은 공략 카드에 자리 정보가 없음 — 보라 선(내 6초 이동 경로)만 참고');
    return { svg, lines, card: gh && gh.title };
  }

  /* ---------- 분야별 장 ---------- */
  function chMech(S, R) {
    if (!R.mech.length) return '<p class="empty">피할 수 있던 피격·실수 디버프 없음 👍</p>';
    const groups = []; R.mech.forEach(m => { const g = groups.find(x => x.n === m.n && x.k === m.k); if (g) g.L.push(m); else groups.push({ n: m.n, k: m.k, L: [m] }); });
    return groups.map(g => {
      const head = g.k === 'vuln' ? `실수 디버프 「${g.n}」` : g.k === 'spl' ? `「${g.n}」 휘말림` : g.k === 'carry' ? `내 「${g.n}」에 남을 끌어들임` : `「${g.n}」 피격`;
      const how = g.k === 'carry' ? ['내게 찍힌 장판은 바로 무리에서 빠져서 받기'] : howCard(S, g.n);
      return `<div class="tu-ev"><h4>${U.esc(head)} <span class="meta">${g.L.length}번 · ${g.L.map(m => U.mmss(m.t)).join(', ')}</span>${g.k !== 'vuln' ? U.nl(S, g.n) : ''}</h4>
        ${g.L.slice(0, 3).map(m => { const mm = g.k === 'vuln' ? null : miniMap(S, m);
          return `<div class="tu-evr">${mm ? `<div class="tu-mapw">${mm.svg}<small>● 빨강 X = 맞은 자리 · 보라 선 = 직전 6초 내 이동 · 초록 점선 = 공략 자리${mm.card ? ` (「${U.esc(txt(mm.card))}」 카드 기준)` : ''}</small></div>` : ''}
            <div class="tu-evt"><p class="tu-when"><b>${U.mmss(m.t)}</b> ${g.k === 'hit' ? `「${U.esc(m.n)}」에 맞음${m.amt ? ` — ${U.num(m.amt)}` : ''}${m.with > 1 ? ' (나 포함 2명)' : ' (나 혼자)'}` : g.k === 'spl' ? `${U.esc((m.car || []).join('·'))}에게 찍힌 「${U.esc(m.n)}」에 같이 맞음` : g.k === 'carry' ? `내 「${U.esc(m.n)}」에 ${U.esc((m.ex || []).join('·'))} 휘말림` : `「${U.esc(m.n)}」 ${sec(m.d)} 붙음`}</p>
            ${mm ? `<p class="tu-sub">니가 한 것</p><ul>${mm.lines.map(l => `<li>${U.esc(l)}</li>`).join('')}</ul>` : ''}
            ${m === g.L[0] ? `<p class="tu-sub">이렇게 해야 함</p><ol>${how.map(l => `<li>${U.esc(l)}</li>`).join('')}</ol>` : ''}
            ${rpBtn(S, m.t)}</div></div>`; }).join('')}</div>`;
    }).join('');
  }
  function chMit(S, R) {
    const M = R.mit; if (!M.rows.length && !M.MK.length) return '<p class="empty">이 판엔 큰 공격도, 쓴 경감기도 없음</p>';
    const st = r => r.st === 'mine' ? '<b class="ok">✔ 내가 막음</b>' : r.st === 'party' ? '<b class="mid">○ 파티가 막음</b>' : '<b class="no">✘ 아무도 안 막음</b>';
    const kit = M.MK.filter(k => k.type !== 'heal1' || R.role === 'H');
    return `<div class="tu-mits"><div class="tu-big2"><b style="color:${GC(M.score)}">${M.score == null ? '-' : M.score}</b><span>외생기 점수</span></div>
      <div class="meta">${R.role === 'T' ? '탱버에 생존기 켰나 + ' : ''}전체 공격이 막혔나 + 내 경감이 큰 공격에 들어갔나(허공에 안 썼나)를 합친 점수 · 큰 공격 ${M.raidN}번${M.tbN ? ` · 내 탱버 ${M.tbN}번` : ''}</div></div>
      <p class="tu-sub">내 경감기 <span class="meta">(이 판에서 쓴 것 · 재사용 시간은 게임 데이터${kit.some(k => k.est) ? ', * = 이 판 사용 간격으로 추정' : ''})</span></p>
      <div class="tu-kit">${kit.length ? kit.map(k => `<span>${ic(S, k.g, 24)}<b>${U.esc(k.n)}</b> <small>${k.uses.length}번 · ${Math.round(k.cd / 1000)}초${k.est ? '*' : ''} · ${{ party: '파티 경감', en: '적 약화', self: '내 생존기', heal1: '한 명 보호' }[k.type]}</small></span>`).join('') : '<span class="meta">경감기를 한 번도 안 씀</span>'}${M.never.map(n => `<span class="no"><b>${U.esc(n)}</b> <small>한 번도 안 씀</small></span>`).join('')}</div>
      ${M.rows.length ? `<table class="tu-tab"><tr><th>시각</th><th>큰 공격</th><th>결과</th><th>켜져 있던 것</th><th>이랬어야</th></tr>${M.rows.map(r => `<tr class="tr-${r.st}"><td class="n">${U.mmss(r.t)}</td><td><b>${U.esc(r.n)}</b>${r.tb ? ' <span class="meta">탱버</span>' : ''}<div class="meta">1인 ${U.num(r.avg)}${r.weak ? ' · 약한 공격' : ''}${r.dead.length ? ` · <b style="color:#d6113f">${r.dead.length}명 사망</b>` : ''}</div></td><td>${st(r)}</td>
        <td>${r.mine.map(n => `<b>${U.esc(n)}</b>`).concat(r.others.map(U.esc)).join(' · ') || '-'}${r.raid && r.shield != null && R.role === 'H' ? `<div class="meta">보호막 ${Math.round(r.shield * 100)}%</div>` : ''}</td>
        <td>${r.st === 'none' && r.weak ? '<span class="meta">약한 공격 — 경감 안 써도 됨</span>' : r.st === 'none' ? (r.ready.length ? `${U.mmss(Math.max(0, r.t - 8000))}~${U.mmss(Math.max(0, r.t - 1000))} 사이 「${U.esc(r.ready[0])}」` : '<span class="meta">내 경감은 다 쿨 — 앞에서 아끼기</span>') : r.st === 'party' && r.ready.length && (r.dead.length || r.note === 'big') ? `세게 들어온 공격 → 「${U.esc(r.ready[0])}」 겹치기` : ''}</td></tr>`).join('')}</table>` : ''}
      ${M.wasted.length ? `<p class="tu-sub">허공에 쓴 경감 ${M.wasted.length}번</p><ul>${M.wasted.map(w => `<li><b>${U.mmss(w.t)}</b> 「${U.esc(w.n)}」 — 켜져 있는 동안 큰 공격 없음${w.next ? ` → 다음 큰 공격 ${U.mmss(w.next.t)} 「${U.esc(w.next.n)}」 직전으로 미루기` : ''}</li>`).join('')}</ul>` : ''}
      <p class="meta">○ = 다른 사람 경감으로 막혔으니 내 탓은 아님. ✘ 줄에서 「이랬어야」가 비어 있으면 그때 내 경감은 모두 쿨이었다는 뜻. 공략 노트의 외생기 표(📖 공략 보기 → 페이즈 머리)와 같이 보면 담당이 보임.</p>`;
  }
  function chRot(S, R) {
    const nm = g => U.abName(S, g), X = R.rot, out = [];
    // 콤보
    out.push(`<h4>콤보 ${X.comboN ? `<span class="meta">${X.comboN - X.combo.length} / ${X.comboN}번 정상</span>` : ''}</h4>`);
    if (!X.combo.length) out.push(`<p class="meta">${X.comboN ? '콤보 끊긴 적 없음 👍' : '이 직업은 콤보 검사 대상이 아님'}</p>`);
    X.combo.slice(0, 6).forEach(c => out.push(`<div class="tu-row"><p><b>${U.mmss(c.t)}</b> ${U.esc(comboLine(S, c).replace(/^\d+:\d+\s*/, ''))}</p>
      <div class="tu-seq"><span class="lb">내 순서</span>${c.before.map(q => ic(S, q.g, 30, c.inter.includes(q) ? 'bad' : c.chain.includes(q.g) ? 'okk' : '')).join('<i>›</i>')}<i>›</i>${ic(S, c.g, 30, 'bad2')}</div>
      <div class="tu-seq"><span class="lb">이렇게</span>${c.chain.map((g, i) => ic(S, g, 30, c.missing.includes(g) ? 'need' : '') + (i < c.chain.length - 1 ? '<i>›</i>' : '')).join('')}<span class="meta" style="margin-left:6px">${c.chain.length}단계를 이어서 · 사이에 다른 무기 기술 금지</span></div>${rpBtn(S, c.t)}</div>`));
    if (X.combo.length > 6) out.push(`<p class="meta">그 밖에 ${X.combo.length - 6}번 더: ${X.combo.slice(6).map(c => U.mmss(c.t)).join(', ')}</p>`);
    // 버스트
    const B = X.burst.slice().sort((a, b) => b.bad - a.bad).slice(0, 2).filter(b => b.bad > 0);
    out.push(`<h4>버스트 <span class="meta">시너지 구간 ${X.burst.length}번 중 아쉬운 ${B.length}번</span></h4>`);
    if (!X.burst.length) out.push('<p class="meta">파티 시너지·버스트 구간이 없는 판</p>');
    else if (!B.length) out.push('<p class="meta">버스트 구간마다 큰 기술·GCD 다 채움 👍</p>');
    const BIG = new Set(X.bigUsed);
    B.forEach(b => {
      const seq = b.seq.slice(0, 16), rec = seq.filter(a => U.BURST.has(a.g)).concat(b.miss.map(m => ({ g: m.g, add: 1 }))).concat(seq.filter(a => BIG.has(a.g) && !U.BURST.has(a.g))).concat(seq.filter(a => a.gcd && !BIG.has(a.g) && !U.BURST.has(a.g)).slice(0, Math.max(2, b.want - 3)));
      const dd = []; rec.forEach(a => { if (!dd.some(x => x.g === a.g && (BIG.has(a.g) || U.BURST.has(a.g)))) dd.push(a); });
      out.push(`<div class="tu-row"><p><b>${U.mmss(b.s)}~${U.mmss(b.e)}</b> GCD ${b.got} / ${b.want}번${b.miss.length ? ` · 빠진 큰 기술: ${b.miss.map(m => `「${U.esc(nm(m.g))}」(${U.mmss(m.at)}에 따로 씀)`).join(', ')}` : ''}</p>
        <div class="tu-seq"><span class="lb">내 순서</span>${seq.map(a => `<span class="tu-st">${ic(S, a.g, a.gcd ? 30 : 24, BIG.has(a.g) || U.BURST.has(a.g) ? 'gold' : '')}<small>+${Math.max(0, Math.round((a.t - b.s) / 1000))}</small></span>`).join('')}</div>
        <div class="tu-seq"><span class="lb">추천</span>${dd.map(a => ic(S, a.g, a.gcd === false ? 24 : 30, a.add ? 'need' : BIG.has(a.g) || U.BURST.has(a.g) ? 'gold' : '')).join('<i>›</i>')}<span class="meta" style="margin-left:6px">규칙: 내 버스트 버프 → 큰 기술 → 나머지 GCD · 초록 = 이 구간에 넣었어야 할 것</span></div>${rpBtn(S, b.s)}</div>`);
    });
    // GCD 밀림·공백·시전 끊김
    out.push(`<h4>GCD 공백 <span class="meta">총 ${sec(R.rot.idle)} · 칠 수 없는 구간·쓰러져 있던 시간은 이미 뺌</span></h4>`);
    out.push(X.gaps.length ? `<ul>${X.gaps.slice(0, 6).map(g => `<li><b>${U.mmss(g.t)}</b> ${sec(g.d)} 비움 · ${g.be ? `「${U.esc(nm(g.be))}」` : '시작'} 다음 ${g.af ? `「${U.esc(nm(g.af))}」` : '-'}까지${g.during.length ? ` <span class="meta">(그 사이 보스: ${U.esc(g.during.join(', '))} → 이동하느라 멈춘 듯)</span>` : ''}</li>`).join('')}</ul>` : '<p class="meta">공백 없음 👍</p>');
    if (X.clip.length) out.push(`<h4>GCD 밀림 <span class="meta">GCD 사이에 능력 3개 이상</span></h4><ul>${X.clip.slice(0, 5).map(w => `<li><b>${U.mmss(w.t)}</b> ${w.g0 ? `「${U.esc(nm(w.g0))}」` : 'GCD'} 뒤에 ${w.og.map(g => `「${U.esc(nm(g))}」`).join(' ')} → 다음 GCD ${w.delay > 0 ? `${sec(w.delay)} 밀림` : ''} <span class="meta">한 GCD 사이엔 능력 2개까지</span></li>`).join('')}</ul>`);
    if (X.intr.length) out.push(`<h4>시전 끊김</h4><ul>${X.intr.slice(0, 5).map(x => `<li><b>${U.mmss(x.t)}</b> 「${U.esc(nm(x.g))}」 시전 중 움직여서 끊김 <span class="meta">약 ${sec(x.lost)} 손해</span></li>`).join('')}</ul>`);
    return out.join('');
  }
  function chLive(S, R) {
    if (!R.live.length) return '<p class="empty">이 판에서 안 죽음 👍</p>';
    return R.live.map(l => `<div class="tu-ev"><h4>${U.mmss(l.t)} 「${U.esc(l.sk)}」 — 사망 ${l.first ? '<span class="tu-chip" style="background:#d6113f">전멸의 시작</span>' : l.inChain ? '<span class="tu-chip" style="background:#e58a00">전멸 연쇄 중</span>' : ''}${U.nl(S, l.sk)}</h4>
      <p>${U.esc(l.x.why)}</p><ul>
        <li>맞기 전 HP: ${l.x.hpB != null ? Math.round(l.x.hpB) + '%' : '기록 없음'}</li>
        <li>그때 켜져 있던 경감·보호막: ${l.x.mit.length ? l.x.mit.map(a => U.esc(a.n)).join(' · ') : '<b style="color:#d6113f">없음</b>'}${l.ready.length ? ` · 쓸 수 있었던 내 것: <b>${l.ready.map(U.esc).join(' · ')}</b>` : ''}</li>
        <li>죽기 전 맞은 순서: ${l.x.ev.slice(-6).map(h => `${U.mmss(h.t)} ${U.esc(U.abName(S, h.g))} ${U.num(h.amt)}`).join(' → ') || '기록 없음'}</li>
        <li>쓰러져 있던 시간: ${sec(l.down)}${l.first && l.after ? ` · 그 뒤 ${l.after}명 연쇄` : ''}${!l.early ? ' <span class="meta">(전멸이 시작된 뒤라 숙제에선 뺌)</span>' : ''}</li></ul>
      <p class="tu-sub">다음엔</p><ol>${howDeath(S, l).map(x => `<li>${U.esc(x)}</li>`).join('')}</ol>${rpBtn(S, l.t)}</div>`).join('');
  }
  function roleCk(S, R) {
    const RN = { T: '탱커', H: '힐러', D: '딜러' }[R.role] || '역할';
    return `<section><h3>${RN} 점검 <small>${U.esc(U.jobKo(R.job))} · 역할마다 꼭 봐야 하는 것</small></h3><table class="tu-tab">${R.roleck.map(r => `<tr><td style="width:26px"><span class="tu-dot" style="background:${r[2] == null ? '#a3a0b5' : GC(r[2] * 100)}">${r[2] == null ? '?' : r[2] >= 0.8 ? '✓' : '!'}</span></td><td><b>${U.esc(r[0])}</b><div class="meta">${U.esc(r[1])}</div></td><td class="n" style="width:56px"><b>${r[2] == null ? '-' : Math.round(r[2] * 100) + '%'}</b></td></tr>`).join('')}</table></section>`;
  }

  /* ---------- 지난 판 숙제 ---------- */
  const LS = 'jamkeon.tutor.v1';
  const lsGet = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { return {}; } };
  const lsPut = o => { try { localStorage.setItem(LS, JSON.stringify(o)); } catch (e) { } };
  function fightKey(S) { return String(S.code || '') + ':' + String(S.fid || (S.fight && S.fight.id) || ''); }
  function history(S, R) {
    const all = lsGet(), k = U.zoneOf(S) + '|' + R.me, L = all[k] || [], fk = fightKey(S), at = S.R && S.R.startTime ? S.R.startTime + (S.fight.startTime || 0) : 0;
    const prev = L.filter(x => x.f !== fk && (!at || !x.at || x.at < at)).sort((a, b) => (b.at || 0) - (a.at || 0))[0] || null;
    if (!L.some(x => x.f === fk)) { L.push({ f: fk, at, items: R.top.map(h => ({ k: h.key, t: h.title })) }); all[k] = L.slice(-30); lsPut(all); }
    const cur = new Set(R.hw.map(h => h.key));
    return prev ? prev.items.map(it => ({ t: it.t, fixed: !cur.has(it.k) })) : null;
  }
  function checklist(S, R) {
    const H = history(S, R), done = (lsGet()['done:' + fightKey(S)] || []);
    return `<section class="tu-check"><h3>오늘의 숙제 <small>다음 트라이 전에 이것만</small></h3>
      ${R.top.length ? R.top.map((h, i) => `<label><input type="checkbox" data-tuck="${i}"${done.includes(i) ? ' checked' : ''}><span><b>${i + 1}.</b> ${U.esc(h.title)}<small>${U.esc(h.how[0] || '')}</small></span></label>`).join('') : '<p class="meta">숙제 없음</p>'}
      <h4>지난 판 숙제 <span class="meta">같은 전투 · 같은 사람 · 이 브라우저에서 본 것 기준</span></h4>
      ${H ? `<ul class="tu-prev">${H.map(x => `<li class="${x.fixed ? 'ok' : 'no'}">${x.fixed ? '✔ 고침' : '✘ 또 나옴'} — ${U.esc(x.t)}</li>`).join('')}</ul>` : '<p class="meta">이 사람의 이 전투 과외를 처음 봄 → 다음 판부터 「고쳤나」가 나옴</p>'}</section>`;
  }

  /* ================= 화면 ================= */
  const CSS = `.tu-cover{display:grid;grid-template-columns:auto 1fr;gap:14px 22px;align-items:center;background:linear-gradient(135deg,#fff4f6,#f3efff);border-radius:18px;padding:18px 20px}
  .tu-big{display:flex;flex-direction:column;align-items:center;min-width:120px}.tu-big b{font-size:72px;line-height:1;font-weight:900;color:#d6113f;font-family:var(--serif,inherit)}.tu-big span{font-weight:800;font-size:13px;color:#6f6c78}
  .tu-grades{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.tu-g{background:rgba(255,255,255,.75);border-radius:12px;padding:8px 6px;text-align:center}.tu-g span{display:block;font-size:12px;font-weight:700;color:#6f6c78}.tu-g b{display:block;font-size:30px;font-weight:900;line-height:1.15}.tu-g small{font-size:11px;color:#8a8796}
  .tu-verdict{grid-column:1/-1;margin:0;font-size:16px;font-weight:800}.tu-stripw{grid-column:1/-1}
  .tu-strip{display:flex;gap:2px;height:16px}.tu-strip i{flex:1;border-radius:3px;cursor:pointer;min-width:2px}.tu-strip i:hover{outline:2px solid #16151a}
  .tu-ru{position:relative;height:14px;font-size:10.5px;color:#8a8796}.tu-ru span{position:absolute;transform:translateX(-50%)}.tu-ru span:first-child{transform:none}
  .tu-hw{display:grid;gap:12px}.tu-card{display:grid;grid-template-columns:64px 1fr;border:1px solid var(--line,#e6e3ee);border-left:6px solid var(--c);border-radius:14px;background:var(--card,#fff);overflow:hidden}
  .tu-num{display:grid;place-items:center;font-size:44px;font-weight:900;color:var(--c);background:color-mix(in srgb,var(--c) 9%,transparent)}.tu-cb{padding:12px 16px}.tu-cb h4{margin:6px 0 8px;font-size:19px}
  .tu-chip{display:inline-block;color:#fff;background:var(--c,#555);border-radius:999px;padding:1px 9px;font-size:11.5px;font-weight:800;vertical-align:2px}
  .tu-wh b,.tu-how b,.tu-sub{display:block;font-size:12px;font-weight:900;color:#8a8796;margin:6px 0 2px;letter-spacing:.04em}.tu-wh ul,.tu-how ol{margin:0;padding-left:20px;line-height:1.65}.tu-how ol{font-weight:600}
  .tu-act{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px}.tu .tu-rp{border:1px solid #c9b8f5;background:#f5f0ff;color:#5b34c9;border-radius:999px;padding:4px 12px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;width:auto}
  .tu-chips{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 12px}.tu-chips button{width:auto;border:1px solid var(--line,#dddbe2);background:var(--card,#fff);border-radius:999px;padding:6px 14px;font:inherit;font-weight:800;font-size:13px;cursor:pointer}.tu-chips button[aria-pressed=true]{background:#16151a;color:#fff;border-color:#16151a}
  .tu-chips button small{opacity:.65;margin-left:4px}
  .tu-ch{border-top:3px solid var(--c);padding-top:4px}.tu-ch[hidden]{display:none}
  .tu-ev{border:1px solid var(--line,#e6e3ee);border-radius:12px;padding:10px 14px;margin:0 0 10px;background:var(--card,#fff)}.tu-ev h4{margin:0 0 6px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .tu-evr{display:flex;gap:14px;align-items:flex-start;padding:8px 0;border-top:1px dashed var(--line,#e6e3ee)}.tu-evr:first-of-type{border-top:0}.tu-evt{flex:1;min-width:0}.tu-evt ul,.tu-evt ol,.tu-ev ul,.tu-ev ol{margin:0 0 6px;padding-left:20px;line-height:1.6}
  .tu-when{margin:0 0 4px;font-size:14.5px}.tu-mapw{flex:none;width:260px;--tu-floor:#f4f2fa}.tu-mapw small{display:block;font-size:10.5px;color:#8a8796;line-height:1.4}.tu-map{width:260px;height:260px;display:block;color:#16151a}
  .tu-mits{display:flex;gap:16px;align-items:center;margin:0 0 6px}.tu-big2{display:flex;flex-direction:column;align-items:center}.tu-big2 b{font-size:46px;font-weight:900;line-height:1}.tu-big2 span{font-size:12px;font-weight:800;color:#8a8796}
  .tu-kit{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}.tu-kit>span{display:inline-flex;align-items:center;gap:5px;background:var(--bg,#f6f5f8);border-radius:999px;padding:3px 10px 3px 3px;font-size:12.5px}.tu-kit>span.no{background:#ffe9ec;color:#c8103a;padding-left:10px}
  .tu-tab{width:100%;border-collapse:collapse;font-size:13px}.tu-tab th{text-align:left;font-size:12px;color:#8a8796;padding:4px 6px}.tu-tab td.n{text-align:left;white-space:nowrap;font-weight:700}.tu-tab td{padding:6px;border-top:1px solid var(--line,#eeecf3);vertical-align:top}.tu-tab tr.tr-none td{background:#fff3f4}
  .tu-tab b.ok{color:#1f8a55}.tu-tab b.mid{color:#8a7a3a}.tu-tab b.no{color:#d6113f}
  .tu-row{border:1px solid var(--line,#e6e3ee);border-radius:12px;padding:8px 12px;margin:0 0 8px;background:var(--card,#fff)}.tu-row p{margin:0 0 6px}
  .tu-seq{display:flex;align-items:center;flex-wrap:wrap;gap:3px;margin:4px 0}.tu-seq .lb{width:52px;flex:none;font-size:11.5px;font-weight:900;color:#8a8796}.tu-seq i{font-style:normal;color:#b9b6c4;font-weight:900}
  .tu-ic{width:var(--s);height:var(--s);border-radius:7px;display:inline-grid;place-items:center;background:#ece9f3;overflow:hidden;flex:none;box-sizing:border-box}.tu-ic{position:relative}.tu-ic img{position:absolute;inset:0;width:100%;height:100%;display:block}.tu-ic b{font-size:9.5px;line-height:1.05;text-align:center;padding:1px;word-break:keep-all}
  .tu-ic.bad{outline:3px solid #e5484d;outline-offset:1px}.tu-ic.bad2{outline:3px dashed #e5484d;outline-offset:1px}.tu-ic.need{outline:3px solid #1fbf75;outline-offset:1px}.tu-ic.okk{opacity:.85}.tu-ic.gold{outline:2px solid #e5a400;outline-offset:1px}
  .tu-st{display:inline-flex;flex-direction:column;align-items:center}.tu-st small{font-size:9.5px;color:#8a8796}
  .tu-dot{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;color:#fff;font-weight:900;font-size:11px}
  .tu-check label{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--line,#e6e3ee);border-radius:12px;padding:10px 12px;margin:0 0 8px;cursor:pointer;background:var(--card,#fff)}.tu-check label input{width:20px;height:20px;margin-top:2px;flex:none}.tu-check label span{display:flex;flex-direction:column;font-size:15px}.tu-check label small{color:#6f6c78;font-size:12.5px}
  .tu-check input:checked+span{text-decoration:line-through;opacity:.55}.tu-prev{padding-left:0;list-style:none}.tu-prev li{padding:3px 0}.tu-prev li.ok{color:#1f8a55}.tu-prev li.no{color:#d6113f}
  @media (max-width:640px){.tu-cover{grid-template-columns:1fr}.tu-big{flex-direction:row;gap:10px;justify-content:center}.tu-big b{font-size:56px}.tu-grades{grid-template-columns:repeat(2,minmax(0,1fr))}.tu-card{grid-template-columns:44px 1fr}.tu-num{font-size:30px}.tu-evr{flex-direction:column}.tu-mapw,.tu-map{width:100%;height:auto;max-width:300px}.tu-tab{font-size:12px}}
  @media (prefers-color-scheme:dark){:root:not([data-theme=light]) .tu-cover{background:linear-gradient(135deg,#2a1d24,#221d33)}:root:not([data-theme=light]) .tu-g{background:rgba(255,255,255,.06)}:root:not([data-theme=light]) .tu-mapw{--tu-floor:#24222c}:root:not([data-theme=light]) .tu-map{color:#e9e7f0}:root:not([data-theme=light]) .tu-tab tr.tr-none td{background:#3a1d24}}
  :root[data-theme=dark] .tu-cover{background:linear-gradient(135deg,#2a1d24,#221d33)}:root[data-theme=dark] .tu-g{background:rgba(255,255,255,.06)}:root[data-theme=dark] .tu-mapw{--tu-floor:#24222c}:root[data-theme=dark] .tu-map{color:#e9e7f0}:root[data-theme=dark] .tu-tab tr.tr-none td{background:#3a1d24}`;
  function view(S, api) {
    U = api;
    if (!document.getElementById('tu-css')) { const st = document.createElement('style'); st.id = 'tu-css'; st.textContent = CSS; document.head.appendChild(st); }
    if (!S.A) return '<p class="empty">분석할 시전 기록이 없음.</p>';
    if (!S.dc) { if (!S.dcBusy) U.loadDC(S).then(() => { if (S.tab === 'tutor') U.render(S); }); else setTimeout(() => { if (S.tab === 'tutor' && S.dc) U.render(S); }, 800); return '<p class="loading">1:1 과외 준비 중… (피격·경감·위치 기록 분석)</p>'; }
    if (S.dc.err) return `<p class="err">분석 실패: ${U.esc(S.dc.err)}</p>`;
    let R; try { R = build(S); } catch (e) { return `<p class="err">1:1 과외 계산 실패: ${U.esc(e.message)}</p>`; }
    const cnt = { mech: R.mech.length, mit: R.mit.rows.filter(r => r.st === 'none').length + R.mit.wasted.length, rot: R.rot.combo.length + R.rot.gaps.length + R.rot.burst.filter(b => b.bad > 0).length, live: R.live.length };
    const on = S.tuCat || 'all';
    const ch = (k, body) => `<section class="tu-ch" data-tuc="${k}" style="--c:${CATN[k][2]}"${on !== 'all' && on !== k ? ' hidden' : ''}><h3>${CATN[k][1]} <small>${{ mech: '이 패턴 때 니가 어디 있었고, 어디 있어야 했나', mit: '큰 공격마다 경감이 들어갔나 · 내 경감은 제때였나', rot: '콤보·버스트 순서·GCD 공백 — 내 순서 vs 이렇게', live: '왜 쓰러졌고, 다음엔 뭘 하면 버티나' }[k]}</small></h3>${body}</section>`;
    return `<div class="tu">${cover(S, R)}${hwCards(S, R)}
      <div class="tu-chips" role="group" aria-label="분야"><button type="button" data-tucat="all" aria-pressed="${on === 'all'}">전체</button>${CATS.map(c => `<button type="button" data-tucat="${c[0]}" aria-pressed="${on === c[0]}">${c[1]}<small>${cnt[c[0]]}</small></button>`).join('')}</div>
      ${ch('mech', chMech(S, R))}${ch('mit', chMit(S, R))}${ch('rot', chRot(S, R))}${ch('live', chLive(S, R))}
      ${roleCk(S, R)}${checklist(S, R)}
      <p class="meta">판정은 로그 기록(시전·피격·버프·위치 1초 간격)으로 자동 계산한 것 — 경계에 걸친 건 조금 틀릴 수 있음. 공략 자리는 공략일지 카드 기준(역할 칸 T1·T2·H1·H2·D1~D4는 직업 순서로 정함).</p></div>`;
  }
  function bind(S, api) {
    U = api; const el = S.el;
    el.querySelectorAll('[data-tucat]').forEach(b => b.addEventListener('click', () => {
      S.tuCat = b.dataset.tucat; el.querySelectorAll('[data-tucat]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      el.querySelectorAll('[data-tuc]').forEach(s => { s.hidden = S.tuCat !== 'all' && s.dataset.tuc !== S.tuCat; });
    }));
    el.querySelectorAll('[data-tuck]').forEach(c => c.addEventListener('change', () => {
      const all = lsGet(), k = 'done:' + fightKey(S); all[k] = [...el.querySelectorAll('[data-tuck]')].filter(x => x.checked).map(x => +x.dataset.tuck); lsPut(all);
    }));
  }
  window.JamTutor = { view, bind, _build: S => build(S) };
})();
