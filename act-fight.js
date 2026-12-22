/* act-fight.js — ACT 실시간 기록을 FFLogs 분석 화면(review-fight.js)으로 열기
 *
 * review-fight.js 는 FFLogs GraphQL 응답을 받아 그리는데, 여기서는 ACT 로 저장한 전투 요약(act-live.js summarize)을
 * 같은 모양의 응답으로 바꿔 주는 가짜 gql 을 만들어 넘김. 그래서 점수·회초리·딜량·치유량·받은 피해·사망·버프·타임라인이
 * FFLogs 기록과 똑같이 나옴. (순위·rDPS 는 FFLogs 서버 계산이라 없음)
 *
 * window.JamActFight.open(root, sum, { back })
 */
(function () {
  'use strict';
  const JOBN = { PLD: 'Paladin', WAR: 'Warrior', DRK: 'DarkKnight', GNB: 'Gunbreaker', WHM: 'WhiteMage', SCH: 'Scholar', AST: 'Astrologian', SGE: 'Sage',
    MNK: 'Monk', DRG: 'Dragoon', NIN: 'Ninja', SAM: 'Samurai', RPR: 'Reaper', VPR: 'Viper', BRD: 'Bard', MCH: 'Machinist', DNC: 'Dancer',
    BLM: 'BlackMage', SMN: 'Summoner', RDM: 'RedMage', PCT: 'Pictomancer' };
  const ROLE = j => ['PLD', 'WAR', 'DRK', 'GNB'].includes(j) ? 'tanks' : ['WHM', 'SCH', 'AST', 'SGE'].includes(j) ? 'healers' : 'dps';
  const up = b => (b || []).reduce((a, r) => a + Math.max(0, r[1] - r[0]), 0);
  const bands = b => (b || []).map(r => ({ startTime: r[0], endTime: r[1] }));

  /* 예전 해석으로 저장된 판 고치기: 여러 도트·회복을 합친 틱(효과 #0)이 엉뚱한 사람 몫으로 들어가 있음
   * → 모두 모아서, 각자 따로 찍힌 도트(회복) 양에 비례해 주인들에게 다시 나눔. 회복은 주인이 없으면 각자 「재생」으로 */
  // 도트·회복 틱 위력(대략) — 여러 효과를 합친 틱을 나눌 때 비율. 모르는 건 중간값
  const TICK_POT = { '에어로': 30, '에어로라': 50, '디아': 75, '바이오': 20, '바이오라': 40, '비루라': 80, '바이오가': 70, '미아즈마': 25, '미아즈라': 50, '선더': 30, '선더라': 30, '선더가': 50, '선더쟈': 35, '하이 선더': 60, '하이 선더라': 40,
    '바람 화살': 20, '독화살': 15, '폭풍 독화살': 25, '부식 독화살': 20, '정상건강: 도시스': 30, '정상건강: 도시스 II': 60, '정상건강: 도시스 III': 75, '정상건강: 디스크라시아': 40, '콤뷰스트': 40, '콤뷰스트라': 50, '콤뷰스트쟈': 70,
    '리제네': 400, '메디카라': 250, '메디카가': 175, '오로라': 400, '퓌시스': 100, '퓌시스 II': 130,  '아스펙트 베네픽': 250, '아스펙트 헬리오스': 150, '헬리오스 콘준티오': 175, '성수': 100, '위안': 0 };
  const potOf = n => { const k = String(n || '').replace(/\s*\(지속.*?\)$/, '').trim(); return TICK_POT[k] || 0; };
  // 우리 편 기술(학자 요정 「빛의 속삭임」 · 힐러 · 소환수 · 포탑 …)은 보스 패턴이 아님 → 맞은 기록·사망 원인에서 뺌
  //  (요정·소환수는 아이디가 적과 같은 40… 대역이라 예전 기록엔 '적이 때린 것'으로 섞여 들어감)
  const PET = /^(빛의 치유|빛의 속삭임|빛의 침묵|광휘의 속삭임|수호의 빛|요정의 광휘|요정의 빛|요정의 결합|요정의 달빛|요정의 서약|요정의 축복|요정의 햇빛|빛의 순환|세라핌의 보호|위안|천사의 속삭임|지옥의 화염|대지의 분노|대기 폭발|에메랄드의 광휘|토파즈의 빛|역화|하강 기류|산 쪼개기|진홍 회오리|비룡파|아크 몬|불타는 일격|화염 작열|초열지옥|바람의 마검|에테르 박격포|충전 박격포|충전 포격|룩 과부하|퀸 돌격|퀸 충돌기|퀸 파일벙커|퀸 펀치|초코 .+|embrace|whispering dawn|fey .+|seraphic veil|consolation|angel's whisper|aerial blast|earthen fury|inferno|wyrmwave|akh morn)$/i;
  function friendly(sum) {
    if (sum._fr) return sum._fr;
    const en = new Set((sum.enemies || []).map(e => String(e.id))), boss = new Set();
    (sum.bossCasts || []).forEach(c => { if (c[2] === 'begin') boss.add(String(c[1] || '').trim()); });
    (sum.ec || []).forEach(c => { if (en.has(String(c[2]))) boss.add(String(c[1] || '').trim()); });
    const mine = new Set(); (sum.players || []).forEach(p => (p.casts || []).forEach(c => { if (c[2]) mine.add(String(c[2]).trim()); }));
    // 소환사 에기·바하무트 기술 이름은 만신 보스 기술과 같음 → 그 만신 전투거나 소환사가 없으면 우리 편으로 안 봄
    const AMB = /^(지옥의 화염|대지의 분노|대기 폭발|산 쪼개기|진홍 회오리|비룡파|아크 몬|역화|하강 기류|불타는 일격|화염 작열|초열지옥|aerial blast|earthen fury|inferno|wyrmwave|akh morn)$/i;
    const smn = (sum.players || []).some(p => /^(SMN|ACN|소환사|비술사)$/i.test(String(p.job || '')));
    const primal = /타이탄|가루다|이프리트|바하무트|피닉스|titan|garuda|ifrit|bahamut|phoenix/i.test(String(sum.boss || '') + ' ' + String((sum.zone && sum.zone.name) || '') + ' ' + (sum.enemies || []).map(e => e.name).join(' '));
    const f = n => { n = String(n || '').trim(); if (!n || /^(공격|attack)$/i.test(n) || boss.has(n)) return false; if (mine.has(n)) return true; if (!PET.test(n)) return false; return !AMB.test(n) || (smn && !primal); };
    Object.defineProperty(sum, '_fr', { value: f, enumerable: false, configurable: true }); return f;
  }
  function cleanFriendly(sum) {
    if (!sum || sum._clean) return sum; Object.defineProperty(sum, '_clean', { value: 1, enumerable: false, configurable: true });
    const fr = friendly(sum), ab = sum.ab || {}, PL = sum.players || [], fix = new Map();
    PL.forEach(p => {
      p.th = (p.th || []).filter(h => !fr(ab[h[1]]));
      p.taken = (p.taken || []).filter(x => !fr(x.n));
      (p.deaths || []).forEach(d => { if (!fr(d.by)) return;
        const h = p.th.filter(h => h[2] > 0 && h[0] <= d.t + 400 && h[0] >= d.t - 10000).pop();
        const nb = h && ab[h[1]] ? ab[h[1]] : '알 수 없음'; fix.set(p.id + '@' + d.t, nb); d.by = nb; });
    });
    (sum.deaths || []).forEach(d => { const k = d.id + '@' + d.t; if (fix.has(k)) d.by = fix.get(k); else if (fr(d.by)) d.by = '알 수 없음'; });
    sum.bossCasts = (sum.bossCasts || []).filter(c => c[2] === 'begin' || !fr(c[1]));
    // 사망 원인이 '마지막으로 맞은 기술'이라 한참 전(8초+) 기술이 붙는 문제: 그땐 원인 미상 + 직전 보스 기술을 추정으로
    const stale = new Map();
    PL.forEach(p => (p.deaths || []).forEach(d => {
      const h = (p.th || []).filter(h => h[2] > 0 && h[0] <= d.t + 400).pop(); if (!h || ab[h[1]] !== d.by || d.t - h[0] < 8000) return;
      const c = sum.bossCasts.filter(c => c[2] !== 'begin' && c[0] <= d.t + 300 && c[0] >= d.t - 6000 && !/^(공격|attack)$/i.test(c[1])).pop();
      if (!c) return; // 더 그럴듯한 후보가 없으면 원래 기록 유지
      if (sum.bossCasts.some(x => x[1] === d.by && x[0] <= d.t + 300 && x[0] >= d.t - 8000) || (sum.er || []).some(x => x[1] === d.by && x[0] <= d.t + 300 && x[0] >= d.t - 8000)) return; // 그 기술이 최근에도 있었음(디버프 폭발·장판 지속 등)
      d.near = c[1]; d.by0 = d.by; d.by = d.near; stale.set(p.id + '@' + d.t, d.near);
    }));
    (sum.deaths || []).forEach(d => { const k = d.id + '@' + d.t; if (stale.has(k)) { d.by0 = d.by; d.near = stale.get(k); d.by = d.near; } });
    return sum;
  }
  function fixCombined(sum) {
    cleanFriendly(sum);
    if (sum._fixed) return; sum._fixed = 1;
    const PL = sum.players || [], Z = '1000000', K = window.JAM_STATUS_KIND || {};
    const up = bands => (bands || []).reduce((a, x) => a + Math.max(0, x[1] - x[0]), 0);
    const ownerOf = name => PL.find(p => (p.casts || []).some(c => c[2] === name));
    sum.ab = sum.ab || {};
    const take = key => { let n = 0; PL.forEach(p => { const x = (p[key] || {})[Z]; if (x) { n += x[0]; if (key === 'dab') p.dmg -= x[0]; else p.heal -= x[0] + (x[1] || 0); p['_z' + key] = x; delete p[key][Z]; } }); return n; };
    const give = (key, C, pool) => { const W = C.reduce((a, c) => a + c.w, 0); if (!(W > 0)) return false;
      C.forEach(c => { const v = pool * c.w / W, g = String(1000000 + c.id); c.p[key] = c.p[key] || {}; const y = c.p[key][g] || (c.p[key][g] = key === 'dab' ? [0, 0, 0, 0] : [0, 0, 0]); y[0] += v; if (key === 'dab') c.p.dmg += v; else c.p.heal += v; if (!sum.ab[g]) sum.ab[g] = c.n; }); return true; };
    // 도트: 그 판에 적에게 걸려 있던 효과 중 누군가 같은 이름의 기술을 쓴 것 (= 그 사람이 건 도트) · 걸려 있던 시간 비율로
    const dPool = take('dab');
    if (dPool > 0) {
      const C = []; (sum.ea || []).forEach(e => { if (/[evms]/.test(K[e.id] || '')) return; const p = ownerOf(e.n); if (p) C.push({ p, id: e.id, n: e.n, w: up(e.b) * (potOf(e.n) || 40) }); });
      give('dab', C, dPool);
    }
    // 회복: 파티원에게 걸려 있던 회복 효과(리제네·메디카라·오로라 …) 중 누군가 같은 이름의 기술을 쓴 것 · 없으면 각자 「재생」
    const hPool = take('hab');
    if (hPool > 0) {
      const M = new Map(); PL.forEach(q => (q.buffs || []).forEach(bf => { if (/[evms]/.test(K[bf.id] || '')) return; const p = ownerOf(bf.n); if (!p || !/리제네|메디카|오로라|퓌시스|피지스|헬리오스|베네픽|아스펙트|성수|축복|재생|회복|요정|위안|은총|고동/.test(bf.n)) return; const k = bf.n; const c = M.get(k) || M.set(k, { p, id: bf.id, n: bf.n, w: 0 }).get(k); c.w += up(bf.b) * (potOf(bf.n) || 150); }));
      if (!give('hab', [...M.values()], hPool)) PL.forEach(p => { const x = p._zhab; if (!x) return; p.hab['1999999'] = [x[0], x[1] || 0, x[2] || 0]; p.heal += x[0] + (x[1] || 0); sum.ab['1999999'] = '재생'; });
    }
    PL.forEach(p => { delete p._zdab; delete p._zhab; });
  }
  // 도트·회복 틱(효과 번호)과 그걸 건 기술이 이름이 같으면 한 줄로 (FFLogs 처럼 「에어로라」 = 시전 + 틱)
  function mergeTicks(sum) {
    if (sum._merged) return; sum._merged = 1;
    const ab = sum.ab || {}; if (ab['1000501'] && /#501/.test(ab['1000501'])) ab['1000501'] = '토둔술';
    const nm = g => String(ab[g] || '').replace(/\s*\(지속 (회복|피해)\)$/, '').trim();
    (sum.players || []).forEach(p => ['dab', 'hab'].forEach(key => {
      const T = p[key]; if (!T) return;
      const byName = new Map(Object.keys(T).filter(g => +g < 1000000).map(g => [nm(g), g]));
      Object.keys(T).filter(g => +g >= 1000000 && +g < 1999999).forEach(g => { const to = byName.get(nm(g)); if (!to || !nm(g)) return; T[g].forEach((v, i) => { T[to][i] = (T[to][i] || 0) + (v || 0); }); delete T[g]; });
    }));
  }
  function build(sum) {
    fixCombined(sum); mergeTicks(sum);
    const dur = sum.dur, PL = sum.players || [];
    // ACT 아이디(16진 문자열) → 숫자 아이디
    const pid = new Map(PL.map((p, i) => [p.id, i + 1]));
    const EN = (sum.enemies || []);
    const eid = new Map(EN.map((e, i) => [e.id, 100 + i]));
    sum._num2act = Object.fromEntries([...pid].map(([a, n]) => [n, a])); sum._bossAct = (EN.find(e => e.boss) || EN[0] || {}).id; // 방향 판정용
    const bossName = sum.boss || (EN.find(e => e.boss) || {}).name || '';
    // 기술 이름: 저장된 표 + 시전·맞은 기록에서
    const ab = new Map(Object.entries(sum.ab || {}).map(([g, n]) => [+g, n]));
    PL.forEach(p => (p.casts || []).forEach(c => { if (c[1] && c[2] && !ab.has(c[1])) ab.set(c[1], c[2]); }));
    const nameOf = g => ab.get(+g) || ('#' + g);
    const actors = PL.map(p => ({ id: pid.get(p.id), name: p.name, type: 'Player', subType: JOBN[p.job] || p.job || '', server: '' }))
      .concat(EN.map(e => ({ id: eid.get(e.id), name: e.name, type: 'NPC', subType: e.boss || e.name === bossName ? 'Boss' : 'NPC' })));
    const abilities = [...ab.entries()].map(([g, n]) => ({ gameID: g, name: n, icon: null, type: 0 }));
    const det = { tanks: [], healers: [], dps: [] };
    PL.forEach(p => det[ROLE(p.job)].push({ id: pid.get(p.id), name: p.name, type: JOBN[p.job] || p.job || '', server: '' }));
    const jobOf = p => JOBN[p.job] || p.job || '';
    // 파티 전체가 맞은 공격(기술별)
    const takenAll = new Map();
    PL.forEach(p => (p.taken || []).forEach(x => { const t = takenAll.get(x.n) || { name: x.n, guid: x.g || 0, total: 0, hitCount: 0 }; t.total += x.dmg || 0; t.hitCount += x.hits || 0; takenAll.set(x.n, t); }));
    const deaths = [];
    PL.forEach(p => (p.deaths || []).forEach(d => deaths.push({ id: pid.get(p.id), name: p.name, type: jobOf(p), timestamp: d.t, killingBlow: { name: d.by || '알 수 없음', near: d.near || '' } })));
    const auraRows = L => (L || []).map(a => ({ name: a.n, guid: a.id || 0, totalUptime: up(a.b), totalUses: a.c || (a.b || []).length, bands: bands(a.b) }));
    const series = p => ({ name: p.name, pointStart: 0, pointInterval: 1000, data: (p.g || []).map((v, i) => [i * 1000 + 500, v]) });
    const fight = { id: 1, name: bossName || (sum.zone && sum.zone.name) || '전투', kill: sum.result === 'kill', fightPercentage: sum.result === 'kill' ? 0 : sum.bossPct, bossPercentage: sum.bossPct,
      startTime: 0, endTime: dur, friendlyPlayers: PL.map(p => pid.get(p.id)), gameZone: { name: (sum.zone && sum.zone.name) || '', id: (sum.zone && sum.zone.id) || null }, enemyNPCs: EN.map(e => ({ id: eid.get(e.id), gameID: 0 })) };
    const base = {
      code: sum.id, title: sum.title || '', startTime: sum.start, zone: { name: (sum.zone && sum.zone.name) || '' },
      masterData: { actors, abilities }, fights: [fight],
      playerDetails: { data: { playerDetails: det } },
      dmg: { data: { totalTime: dur, entries: PL.map(p => ({ id: pid.get(p.id), name: p.name, type: jobOf(p), total: p.dmg || 0, activeTime: null })) } },
      heal: { data: { totalTime: dur, entries: PL.map(p => { const o = Object.values(p.hab || {}).reduce((a, x) => a + x[1], 0); return { id: pid.get(p.id), name: p.name, type: jobOf(p), total: Math.max(0, (p.heal || 0) - o), overheal: o }; }) } },
      taken: { data: { entries: [...takenAll.values()] } },
      takenBy: { data: { entries: PL.map(p => ({ id: pid.get(p.id), name: p.name, type: jobOf(p), total: (p.taken || []).reduce((a, x) => a + (x.dmg || 0), 0) })) } },
      deaths: { data: { entries: deaths } },
      enemyDebuffs: { data: { totalTime: dur, auras: auraRows(sum.ea) } },
      rankings: { data: [] }, raid: { data: [] }
    };
    const byNum = n => PL.find(p => pid.get(p.id) === n);
    const player = n => {
      const p = byNum(n) || {};
      return {
        dmgAb: { data: { entries: Object.entries(p.dab || {}).map(([g, x]) => ({ name: nameOf(g), guid: +g, total: x[0], hitCount: x[1], critHitCount: x[2], directHitCount: x[3] })) } },
        healAb: { data: { entries: Object.entries(p.hab || {}).map(([g, x]) => ({ name: nameOf(g), guid: +g, total: x[0], overheal: x[1], hitCount: x[2] })) } },
        takenAb: { data: { entries: (p.taken || []).map(x => ({ name: x.n, guid: x.g || 0, total: x.dmg || 0, hitCount: x.hits || 0 })) } },
        buffs: { data: { totalTime: dur, auras: auraRows(p.buffs) } },
        // 옛 기록(v1)은 디버프 이름·횟수만 있음
        debuffs: { data: { totalTime: dur, auras: p.dbf ? auraRows(p.dbf) : Object.entries(p.debuffs || {}).map(([n, c]) => ({ name: n, guid: 0, totalUptime: 0, totalUses: c, bands: [] })) } },
        graph: { data: { series: p.g ? [series(p)] : [] } }
      };
    };
    const casts = [];
    // 자동 공격(7 공격 · 8 사격)은 누른 기술이 아니라서 뺌 (예전 기록엔 섞여 있음)
    PL.forEach(p => (p.casts || []).filter(c => c[1] !== 7 && c[1] !== 8).forEach(c => {
      const e = { type: c[3] === 'b' ? 'begincast' : 'cast', timestamp: c[0], sourceID: pid.get(p.id), abilityGameID: c[1] };
      if (c[3] !== 'b') e.targetID = c[3] === 'e' ? 100 : (c[3] == null ? 100 : pid.get(p.id)); // 옛 기록은 대상 정보가 없어 전부 공격으로 봄
      casts.push(e);
    }));
    casts.sort((a, b) => a.timestamp - b.timestamp);
    // 보스 선택 가능·불가
    const tu = (sum.tu || []).filter(x => eid.has(x[1])).map(x => ({ type: 'targetabilityupdate', timestamp: x[0], sourceID: eid.get(x[1]), targetable: x[2] }));
    // 맞은 공격 시각 (회초리 근거)
    // 맞은 순간 HP%: 위치 기록(1초 간격, 맞기 직전 HP)에서 가장 가까운 것
    const hpAt = (p, rt) => { const a = (sum.pos || {})[p.id]; if (!a || !a.length) return null; const s0 = Math.floor(rt / 1000); let best = null; for (const x of a) { if (x[0] > s0) break; best = x; } return best && best[4] != null ? best[4] : null; };
    // 파티 전원이 맞은 공격 (사망 원인·강한 공격 분석용)
    function allHits(v) {
      const out = [];
      PL.forEach(p => (p.th || []).forEach(h => { if (h[0] < (v.st || 0) || h[0] > (v.et == null ? 9e12 : v.et)) return; const hp = hpAt(p, h[0]); out.push({ type: 'damage', timestamp: h[0], sourceID: 100, targetID: pid.get(p.id), abilityGameID: h[1], amount: h[2], hpBefore: hp }); }));
      return out.sort((a, b) => a.timestamp - b.timestamp);
    }
    // 걸린 효과 구간 → 얻음·잃음 이벤트 (경감·보호막·실수 디버프)
    // 기록에는 버프를 누가 걸었는지가 없어서: 버프가 붙기 직전(1.5초 안)에 같은 이름의 기술을 쓴 사람이 한 명뿐이면 그 사람으로 봄 (외생기 집계용)
    let CB = null; const castBy = () => { if (CB) return CB; CB = new Map(); PL.forEach(q => (q.casts || []).forEach(c => { if (c[3] === 'b') return; const L = CB.get(c[2]) || CB.set(c[2], []).get(c[2]); L.push([c[0], q.id]); })); return CB; };
    const srcOf = (n, t) => { const L = castBy().get(n); if (!L) return undefined; const W = [...new Set(L.filter(x => x[0] >= t - 1500 && x[0] <= t + 300).map(x => x[1]))]; return W.length === 1 ? pid.get(W[0]) : undefined; };
    function auraEvents(debuff) {
      const out = [];
      PL.forEach(p => ((debuff ? p.dbf : p.buffs) || []).forEach(a => (a.b || []).forEach(r => {
        out.push({ type: debuff ? 'applydebuff' : 'applybuff', timestamp: r[0], targetID: pid.get(p.id), abilityGameID: 1000000 + (a.id || 0), name: a.n, sourceID: debuff ? undefined : srcOf(a.n, r[0]) });
        out.push({ type: debuff ? 'removedebuff' : 'removebuff', timestamp: r[1], targetID: pid.get(p.id), abilityGameID: 1000000 + (a.id || 0), name: a.n });
      })));
      return out.sort((a, b) => a.timestamp - b.timestamp);
    }
    function hitEvents(v) {
      const m = /target\.id\s*=\s*(\d+)/.exec(v.x || ''), nm = /ability\.name\s*=\s*"([^"]*)"/.exec(v.x || '');
      const p = m ? byNum(+m[1]) : null; if (!p) return [];
      return (p.th || []).filter(h => h[0] >= v.st && h[0] <= v.et && (!nm || nameOf(h[1]) === nm[1] || (p.taken || []).some(x => x.n === nm[1] && x.g && +x.g === +h[1]))).map(h => ({ type: 'damage', timestamp: h[0], abilityGameID: h[1], amount: h[2], targetID: +m[1] }));
    }
    return async function gql(q, v) {
      v = v || {};
      let report;
      if (/masterData/.test(q)) report = base;
      else if (/healAb:table/.test(q)) report = player(v.p);
      else if (/targetabilityupdate/.test(q)) report = { events: { data: tu } };
      else if (/pg:graph/.test(q)) report = { pg: { data: { series: PL.filter(p => p.g).map(series) } }, eg: { data: { series: [] } } };
      else if (/dataType:Casts/.test(q)) report = { events: { data: casts, nextPageTimestamp: null } };
      else if (/dataType:DamageTaken,filterExpression/.test(q)) report = { events: { data: hitEvents(v) } };
      else if (/dataType:DamageTaken,hostilityType:Friendlies/.test(q)) report = { events: { data: allHits(v), nextPageTimestamp: null } };
      else if (/dataType:Buffs,hostilityType:Friendlies/.test(q)) report = { events: { data: auraEvents(false), nextPageTimestamp: null } };
      else if (/dataType:Debuffs,hostilityType:Friendlies/.test(q)) report = { events: { data: auraEvents(true), nextPageTimestamp: null } };
      else report = {};
      return { reportData: { report } };
    };
  }

  function open(root, sum, opt) {
    if (!window.JamFight) { root.innerHTML = '<p class="hint">분석 화면을 못 불러옴</p>'; return; }
    // 계정 모드(주인 말고): 「나」 = 내 계정 닉네임(게임 캐릭터) — 기록을 남긴 사람(주인)이 아니라
    const au = window.JamAuth && window.JamAuth.active && !window.JamAuth.isOwner() ? window.JamAuth : null;
    const me = (au ? (sum.players || []).find(p => au.isMe(p.name)) : null) || (sum.players || []).find(p => p.me) || (sum.players || [])[0] || {};
    // 아래쪽: 같은 판을 FFLogs 에 올렸으면 숫자 맞춰 보기 (ACT 해석이 맞는지 확인용)
    root.innerHTML = '<div class="af-main"></div><details class="af-cmp" style="max-width:1400px;margin:10px auto 0"><summary class="meta" style="cursor:pointer;font-weight:700">FFLogs 기록과 숫자 맞춰 보기 (같은 판을 FFLogs 에 올렸을 때)</summary><div style="display:flex;gap:8px;margin:10px 0;flex-wrap:wrap"><input class="af-url" placeholder="FFLogs 보고서 주소 (예: https://www.fflogs.com/reports/AbCd1234) — fight 번호 없어도 같은 시각 판을 찾아 줌" style="flex:1;min-width:260px"><button type="button" class="af-go">비교</button></div><div class="af-out"></div></details><div class="af-re" style="max-width:1400px;margin:8px auto 0;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><label class="dbtn" style="cursor:pointer;font-weight:800">🔁 이 판만 다시 해석<input type="file" accept=".log,.txt" hidden></label><span class="meta af-reo">그 날 ACT 로그 파일(Network_…)을 고르면 이 판 시간대만 읽어서 이 판 하나만 새 해석기로 다시 저장 (빠름)</span></div>';
    const cmp = root.querySelector('.af-cmp');
    cmp.querySelector('.af-go').addEventListener('click', () => compare(cmp, sum));
    // 이 판만 다시 해석: 그 날 로그 파일에서 이 판 시간대만 읽어 이 판 하나만 다시 저장
    const re = root.querySelector('.af-re input'), reo = root.querySelector('.af-reo');
    re.addEventListener('change', async () => {
      const f = re.files && re.files[0]; if (!f || !window.JamLive || !window.JamLive.importLog) return;
      try {
        const r = await window.JamLive.importLog(f, m => { reo.textContent = '⏳ ' + m; }, true, false, { at: sum.start, dur: sum.dur });
        reo.innerHTML = r.saved ? `✅ 이 판을 해석기 ${window.JamLive.PARSER_V}${window.JamJosa ? window.JamJosa(window.JamLive.PARSER_V, '로') : '로'} 다시 저장함 — <a href="#" class="af-reload">다시 열기</a>` : '❌ 이 파일에서 이 판(같은 시각)을 못 찾음. 그 날 파일이 맞는지 확인해 줘.';
        const a = reo.querySelector('.af-reload'); if (a) a.addEventListener('click', e => { e.preventDefault(); if (opt.reopen) opt.reopen(); else if (opt.back) opt.back(); });
      } catch (e) { reo.textContent = '❌ 실패: ' + e.message; }
      re.value = '';
    });
    const main = root.querySelector('.af-main');
    window.JamFight.open(main, { code: sum.id, fid: 1, gql: build(sum), cfg: { name: opt.who || me.name || sum.me || '' }, meName: me.name || sum.me || '', back: opt.back, cmpSquad: opt.cmpSquad || null, refresh: opt.refresh || null, ril: opt.ril || null, pick: opt.pick || null, mode: opt.mode || null, canSave: false, src: 'act', replay: sum,
      note: sum.v >= 2 ? '' : '이 기록은 예전 방식으로 저장돼서 기술별 딜·치유·버프·딜 그래프가 없음. 앞으로 하는 전투부터는 전부 나옴.',
      saveNote: async () => {}, loadNotes: async () => [] });
  }
  const Q_CMP = `query($c:String,$f:[Int]){reportData{report(code:$c){fights(fightIDs:$f){id name startTime endTime kill}
    dmg:table(fightIDs:$f,dataType:DamageDone) heal:table(fightIDs:$f,dataType:Healing) deaths:table(fightIDs:$f,dataType:Deaths) casts:table(fightIDs:$f,dataType:Casts)}}}`;
  const ent = t => { const d = (t && t.data) || t || {}; return d.entries || []; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); // 이름(게임 캐릭터명)은 화면에 넣기 전에 꼭 바꿈
  async function compare(box, sum) {
    fixCombined(sum); mergeTicks(sum);
    const out = box.querySelector('.af-out'), u = box.querySelector('.af-url').value.trim();
    // 보고서 주소면 아무거나: fight 번호가 없거나 last 면 이 ACT 판과 시각이 가장 가까운 전투를 찾음
    const m = u.match(/reports\/(?:a:)?([A-Za-z0-9]{8,})/) || u.match(/^([A-Za-z0-9]{12,})$/), f = u.match(/fight=(\d+)/);
    if (!m) { out.innerHTML = '<p class="meta">FFLogs 보고서 주소(…fflogs.com/reports/코드)를 붙여 넣어 줘</p>'; return; }
    if (!window.JamReviewGql) { out.innerHTML = '<p class="meta">FFLogs 연결 모듈 없음</p>'; return; }
    let fid = f ? +f[1] : null;
    if (!fid) {
      out.innerHTML = '<p class="meta">보고서에서 이 판과 같은 시각의 전투 찾는 중…</p>';
      try {
        const L = (await window.JamReviewGql(`query($c:String){reportData{report(code:$c){startTime fights{id name startTime endTime kill encounterID}}}}`, { c: m[1] })).reportData.report;
        const cand = (L.fights || []).filter(x => x.encounterID || x.kill != null).map(x => ({ x, d: Math.abs(L.startTime + x.startTime - sum.start) })).sort((a, b) => a.d - b.d)[0];
        if (!cand || cand.d > 180000) { out.innerHTML = `<p class="meta">이 보고서에 이 판(${new Date(sum.start).toLocaleTimeString('ko-KR')})과 같은 시각의 전투가 없음. 같은 날 같은 판을 올린 보고서인지 확인해 줘.</p>`; return; }
        fid = cand.x.id;
      } catch (e) { out.innerHTML = `<p class="meta">못 불러옴: ${e.message === 'NEED_LOGIN' ? '이 PC에서 회초리 ▸ 설정에 FFLogs 연결이 필요' : e.message}</p>`; return; }
    }
    out.innerHTML = '<p class="meta">FFLogs 에서 불러오는 중…</p>';
    let R; try { R = (await window.JamReviewGql(Q_CMP, { c: m[1], f: [fid] })).reportData.report; } catch (e) { out.innerHTML = `<p class="meta">못 불러옴: ${e.message === 'NEED_LOGIN' ? '이 PC에서 회초리 ▸ 설정에 FFLogs 연결이 필요' : e.message}</p>`; return; }
    const fl = R.fights[0] || {}, fdur = (fl.endTime - fl.startTime) || 1;
    const by = (t, k) => new Map(ent(t).map(e => [e.name, k(e)]));
    const D = by(R.dmg, e => e.total || 0), H = by(R.heal, e => e.total || 0), O = by(R.heal, e => e.overheal || 0), C = by(R.casts, e => e.total || 0);
    const DT = new Map(); ent(R.deaths).forEach(e => DT.set(e.name, (DT.get(e.name) || 0) + 1));
    const n = v => v == null ? '-' : Math.round(v).toLocaleString('ko-KR');
    const diff = (a, b) => { if (a == null || b == null || !b) return ''; const d = (a - b) / b * 100; const c = Math.abs(d) <= 3 ? '#1f8a55' : Math.abs(d) <= 10 ? '#b86b00' : '#c8103a'; return ` <b style="color:${c}">${d >= 0 ? '+' : ''}${d.toFixed(1)}%</b>`; };
    const rows = (sum.players || []).map(p => {
      const hab = Object.values(p.hab || {}), over = hab.reduce((a, x) => a + x[1], 0), eff = hab.length ? hab.reduce((a, x) => a + x[0], 0) : p.heal;
      const casts = (p.casts || []).filter(c => c[1] !== 7 && c[1] !== 8 && c[3] !== 'b').length;
      return `<tr class="af-row" data-n="${esc(p.name)}" style="cursor:pointer" title="눌러서 기술별로 비교"><td>▸ ${esc(p.name)}</td><td class="n">${n(p.dmg)} / ${n(D.get(p.name))}${diff(p.dmg, D.get(p.name))}</td><td class="n">${n(eff)} / ${n(H.get(p.name))}${diff(eff, H.get(p.name))}</td><td class="n">${n(over)} / ${n(O.get(p.name))}</td><td class="n">${casts} / ${n(C.get(p.name))}</td><td class="n">${(p.deaths || []).length} / ${DT.get(p.name) || 0}</td></tr>`;
    }).join('');
    out.innerHTML = `<p class="meta">이 판 해석기: <b>${sum.pv || '예전(버전 없음)'}</b> · 지금 해석기: <b>${(window.JamLive && window.JamLive.PARSER_V) || '-'}</b>${sum.pv !== (window.JamLive && window.JamLive.PARSER_V) ? ' — <b style="color:#c8103a">다르면 그 날 로그를 덮어쓰기로 다시 올려야 새 해석이 반영됨</b>' : ''}</p><p class="meta">ACT / FFLogs · 전투 시간 ${Math.round(sum.dur / 1000)}초 / ${Math.round(fdur / 1000)}초${diff(sum.dur, fdur)} · 색: 3% 안 초록 · 10% 안 주황 · 그 밖 빨강. FFLogs 는 같은 ACT 로그를 자기 방식으로 해석한 것이라 정답지로 씀.</p>
      <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><tr><th style="text-align:left">이름</th><th class="n">피해</th><th class="n">치유</th><th class="n">오버힐</th><th class="n">시전 횟수</th><th class="n">사망</th></tr>${rows}</table></div>
      <div style="margin-top:10px"><button type="button" class="af-all" style="font:inherit;font-weight:800;border:0;border-radius:999px;padding:8px 16px;background:#1b1420;color:#fff;cursor:pointer">전원 세부 펼치기 + 결과 저장</button></div><div class="af-ab"></div><p class="meta">이름을 누르면 그 사람의 기술별 ACT / FFLogs 숫자가 나옴. 차이가 크면 그 화면을 캡처해서 보내 주면 ACT 해석을 고침.</p>`;
    // 사람 행 → 기술별 비교 (FFLogs 질의 1번)
    const fidOf = new Map(ent(R.dmg).concat(ent(R.heal)).map(e => [e.name, e.id]));
    // 한 사람 기술별 비교 (FFLogs 질의 1번) → { html, data }
    const nmA = g => (sum.ab && sum.ab[g]) || ('#' + g);
    const side = (act, ff, kOf) => {
      const M = new Map();
      Object.entries(act || {}).forEach(([g, x]) => { M.set(String(g), { n: nmA(g), a: x[0] || 0, f: null }); });
      ent(ff).forEach(e => {
        let k = String(e.guid);
        // FFLogs 가 영어로 쓰는 이름 → 한섭 이름
        const EN = { 'Aurora': '오로라', 'Physis': '퓌시스', 'Kardia': '심각인', 'Brutal Shell': '잔혹한 탄피', 'Eukrasian Dosis': '정상건강: 도시스', "Mage's Ballad": '현자의 담시곡', "Army's Paeon": '군신의 찬가', 'Combined DoTs': '지속 피해(합계)' }, en = EN[e.name] || e.name;
        if (!M.has(k)) { const same = [...M.entries()].find(([, v]) => v.f == null && v.n.replace(/\s*\(지속.*\)$/, '') === en); if (same) k = same[0]; } // 번호가 달라도 이름이 같으면 같은 줄
        const cur = M.get(k) || { n: en, a: null, f: 0 }; cur.f = (cur.f || 0) + (kOf(e) || 0); M.set(k, cur);
      });
      return [...M.values()].sort((a, b) => Math.max(b.a || 0, b.f || 0) - Math.max(a.a || 0, a.f || 0));
    };
    const tbl = (title, L) => `<h4 style="margin:12px 0 4px">${title}</h4><table style="width:100%;border-collapse:collapse;font-size:12.5px"><tr><th style="text-align:left">기술</th><th class="n">ACT</th><th class="n">FFLogs</th><th class="n">차이</th></tr>${L.slice(0, 25).map(x => `<tr><td>${esc(x.n)}</td><td class="n">${n(x.a)}</td><td class="n">${n(x.f)}</td><td class="n">${x.a == null ? '<b style="color:#c8103a">ACT에 없음</b>' : x.f == null ? '<b style="color:#c8103a">FFLogs에 없음</b>' : diff(x.a, x.f)}</td></tr>`).join('')}</table>`;
    async function detail(nm0) {
      const p = (sum.players || []).find(x => x.name === nm0), sid = fidOf.get(nm0);
      if (!p || sid == null) return { html: `<p class="meta">${esc(nm0)}: FFLogs 쪽에서 이 사람을 못 찾음</p>`, data: null };
      const Q = (await window.JamReviewGql(`query($c:String,$f:[Int],$p:Int){reportData{report(code:$c){d:table(fightIDs:$f,dataType:DamageDone,sourceID:$p,viewBy:Ability) h:table(fightIDs:$f,dataType:Healing,sourceID:$p,viewBy:Ability)}}}`, { c: m[1], f: [fid], p: sid })).reportData.report;
      const D = side(p.dab, Q.d, e => e.total), H = side(p.hab, Q.h, e => e.total);
      return { html: `<div style="margin-top:10px;padding:10px 12px;border-radius:14px;background:#ffffffb3"><b>${esc(nm0)}</b> 기술별 (ACT / FFLogs)${tbl('피해', D)}${tbl('치유 (오버힐 뺀 값)', H)}</div>`, data: { name: nm0, job: p.job, dmg: D, heal: H } };
    }
    const box2 = out.querySelector('.af-ab');
    out.querySelectorAll('.af-row').forEach(tr => tr.addEventListener('click', async () => {
      box2.innerHTML = `<p class="meta">${esc(tr.dataset.n)} 기술별 불러오는 중…</p>`;
      try { box2.innerHTML = (await detail(tr.dataset.n)).html; } catch (e) { box2.innerHTML = `<p class="meta">못 불러옴: ${esc(e.message)}</p>`; }
    }));
    // 전원 한꺼번에 + 비교 결과를 비공개 저장소에 저장 (캡처 없이 해석기 고칠 때 씀)
    const allB = out.querySelector('.af-all');
    if (allB) allB.addEventListener('click', async () => {
      allB.disabled = true; const parts = [], data = [];
      for (const p of sum.players || []) { box2.innerHTML = `<p class="meta">${esc(p.name)} 불러오는 중… (${parts.length + 1}/${sum.players.length})</p>` + parts.join(''); try { const r = await detail(p.name); parts.push(r.html); if (r.data) data.push(r.data); } catch (e) { parts.push(`<p class="meta">${esc(p.name)}: ${esc(e.message)}</p>`); } }
      box2.innerHTML = parts.join('');
      const totals = (sum.players || []).map(p => { const hab = Object.values(p.hab || {}); return { name: p.name, job: p.job, dmg: [Math.round(p.dmg), D.get(p.name) || null], heal: [Math.round(hab.length ? hab.reduce((a, x) => a + x[0], 0) : p.heal), H.get(p.name) || null], over: [Math.round(hab.reduce((a, x) => a + (x[1] || 0), 0)), O.get(p.name) || null] }; });
      const A = window.JamAdmin;
      if (A && A.on && A.data) { try { await A.data.put(`debug/cmp-${sum.id}.json`, JSON.stringify({ at: Date.now(), report: m[1], fight: fid, dur: [sum.dur, fdur], totals, players: data }), '숫자 맞춰 보기 결과: ' + (sum.title || sum.id)); allB.textContent = '저장함 ✓ (말만 해 주면 내가 읽음)'; } catch (e) { allB.textContent = '저장 실패: ' + e.message; } }
      else allB.textContent = '다 펼침';
    });
  }
  window.JamActFight = { open, build, clean: cleanFriendly, friendly };
})();
