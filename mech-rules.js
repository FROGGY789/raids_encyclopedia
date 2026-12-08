/* 기믹 실수 판정 — 기술 성격표 + 판정기 (모든 화면이 이것 하나만 씀)
 *
 * 「맞았다 = 실수」가 아니라 「그 기술의 정석에서 벗어났다 = 실수」.
 *  기술 성격(k):
 *    raid   전원 공격(거리 비례 포함) — 맞는 게 정상
 *    stack  뭉쳐서 나눠 맞기(쉐어) — 맞는 게 정상
 *    spread 산개 — 각자 맞는 게 정상 (겹치면 실수)
 *    tb     탱버 — 탱커는 정상 · 탱커 아닌 사람이 맞으면 실수
 *    tgt    대상 지정(징·감옥·사슬) — 대상자는 피할 수 없음
 *    single 한 명만 노리는 공격(잡몹 마법·사격 등) — 맞는 게 정상 · 자주 두 명 이상 맞을 때만 확인 필요
 *    avoid  피해야 하는 장판·돌진 — 맞으면 실수
 *    auto   평타·도트·우리 편 기술 — 판정 안 함
 *    unknown 모름 — 근거가 약하면 '확인 필요'
 *  성격 출처(우선순위): ① 아래 표(사람이 확인한 것) ② 이름(징·감옥 등) ③ 통계상 매번 파티 대부분이 맞음 = 전원 공격
 *                      ④ 공략 카드 글(그 기술 이름이 들어간 구절만) ⑤ 게임 데이터(장판 범위)
 *                      ⑥ 이 브라우저에서 본 그 레이드 모든 판 통계(늘 한 명만 맞음 = 단일 대상 · 주로 탱커 = 탱커 공격 · 보통 다 피함 = 장판)
 *  판정 결과(v): 'miss' 실수 · 'q' 확인 필요(숙제·점수에서 뺌) · 'ok' 정상
 */
(function () {
  if (window.JAM_MECH) return;
  // ① 사람이 확인한 성격 (z: 던전 이름 · n: 기술 이름 · k: 성격 · why: 화면 설명)
  const R = [
    { z: /침공편\s*\(4\)|침공편 4|second coil.*turn 4/i, n: /^운석 낙하$|^meteor( impact)?$/i, k: 'raid', why: '별조각 운석 = 전원이 거리 비례로 맞는 공격 · 정석은 가운데에 뭉쳐서 맞기' }
  ];
  const KO = { raid: '전원 공격', stack: '뭉쳐 맞기', spread: '산개', tb: '탱버', tgt: '대상 지정', single: '한 명 노리는 공격', avoid: '피해야 하는 공격', auto: '판정 안 함', unknown: '성격 모름' };
  const SHARE = new Set(['raid', 'stack', 'spread']);
  const AUTO = /^(공격|사격|attack|shot|auto-?attack|평타|combined dots|지속 피해.*|unknown_.*|이름 없는 기술|#\d+)$/i;
  const FORCED = /화강암 감옥|岩の牢獄|granite gaol|rock throw|감옥|징표|표식|사슬|선고|낙인/i;
  const nm = n => String(n || '').trim();
  // 조사한 기술표(한섭·일섭·글섭 자료 교차 확인) — 던전 이름 → { 기술 이름: [성격, 대상 규칙, 설명, 실수 기준] } · 아래 DB 블록은 tools 로 만듦
  const DB = window.JAM_MECH_DB || {};
  const zn = z => String(z || '').replace(/\s+/g, '');
  const dbOf = (zone, n) => { const z = zn(zone), t = DB[z] || null; const r = t && t[nm(n)]; return r ? { k: r[0], who: r[1] || '', why: r[2] || '', miss: r[3] || '', src: 'db' } : null; };
  const rule = (zone, n) => { const r = R.find(r => r.z.test(String(zone || '')) && r.n.test(nm(n))); return r ? Object.assign({ src: 'rule' }, r) : dbOf(zone, n); };
  const WHO = { farthest: '제일 먼 사람', nearest: '제일 가까운 사람', marker: '징 받은 사람', random: '무작위 한 명', tank: '탱커', healer: '힐러', dps: '딜러', enmity2: '적대 2위', other: '정해진 사람' };

  /* ---------- ③ 공략 카드 글로 성격 읽기 ---------- */
  const CARD_RX = [
    ['tb', /탱버|탱커\s*버스터|탱커(에게| 대상| 둘| 한 명)|tank ?buster/i],
    ['stack', /쉐어|분담|모여서 맞|뭉쳐(서)? 맞|같이 맞|나눠 맞|\bstack\b/i],
    ['spread', /산개|흩어져|\bspread\b/i],
    ['raid', /전원(에게)? (피해|공격)|「전원」|전체 공격|파티 전체(에|가)? ?(피해|공격)|전체 피해|raid ?wide|피할 수 없는 (전체|공격)/i],
    ['tgt', /징|대상자|찍힌 사람|표식|감옥|멀리/i],
    // 모양 말(돌진·직선·부채꼴·넉백)은 성격이 아님 → 「피하라」는 말이 있을 때만 장판
    ['avoid', /피하기|피해서|피함|피할 것|장판 밖|안전지대|밖으로 (빠|나)|맞으면 (즉사|안 됨|실수)|서 있으면 안/i]
  ];
  const cardK = new Map();
  function fromCard(zone, n) {
    const key = zone + '|' + n; if (cardK.has(key)) return cardK.get(key);
    let out = null;
    try {
      const NL = window.JamNoteLink, r = NL && NL.raidOf(zone), f = r && NL.cardOf(r, n);
      const strip = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
      if (f && f.card) {
        const h = strip(f.title), cast = strip(f.card.cast), a = n.replace(/\s+/g, '');
        // 카드 제목·시전 이름에 이 기술이 있을 때만 믿음 (순서 글에만 나오면 다른 기믹 카드일 수 있음)
        if (h.replace(/\s+/g, '').includes(a) || cast.replace(/\s+/g, '').includes(a)) {
          // 카드 하나에 기술 여러 개가 적혀 있음 → 이 기술 이름이 들어간 구절(· 로 나뉨)만 읽음
          const seg = t => t.split(/\s·\s|\s\/\s|[.。]\s/).filter(x => x.replace(/\s+/g, '').includes(a)).join(' · ');
          const head = seg(h), cap = seg(strip(f.card.cap));
          for (const txt of [head, cap]) { if (!txt) continue; const m = CARD_RX.find(([, rx]) => rx.test(txt)); if (m) { out = { k: m[0], src: 'card', why: `공략 카드 「${f.title.slice(0, 40)}」` }; break; } }
        }
      }
    } catch (e) { }
    cardK.set(key, out); return out;
  }
  /* ---------- ④ 게임 데이터(장판 범위) — 다시보기가 받아 둔 표 ---------- */
  let GEO = null;
  function fromGeo(g) {
    if (g == null) return null;
    if (!GEO) { try { GEO = JSON.parse(localStorage.getItem('jamkeon.actGeo.v1') || '{}') || {}; } catch (e) { GEO = {}; } }
    const x = GEO[typeof g === 'number' ? g : parseInt(g, 10)]; if (!x) return null;
    const [ct, er] = x; if (er >= 30 && (ct === 1 || ct === 2 || ct === 5)) return { k: 'raid', src: 'geo', why: '게임 데이터: 경기장 전체 범위' };
    return null;
  }
  /* ---------- ⑤ 통계: 이 브라우저에서 본 판들에서 매번 파티의 몇 %가 맞았나 ---------- */
  const SK = 'jamkeon.mechStat.v1';
  let ST = null;
  const stLoad = () => { if (ST) return ST; try { ST = JSON.parse(localStorage.getItem(SK) || '{}') || {}; } catch (e) { ST = {}; } ST.s = ST.s || {}; ST.f = ST.f || []; ST.p = ST.p || {}; ST.pf = ST.pf || {}; return ST; };
  const stSave = () => { try { localStorage.setItem(SK, JSON.stringify(ST)); } catch (e) { } };
  const zk = zone => { try { const NL = window.JamNoteLink; return (NL && NL.raidOf(zone)) || String(zone || ''); } catch (e) { return String(zone || ''); } };
  // 한 판의 묶음들(같은 기술 · 1.2초 안)을 통계에 넣기 — 판마다 한 번만
  // nameOf(id) → 사람 이름: 같은 사람이 여러 판에서 같은 기술을 같은 시간대에 맞았나(역할로 정해진 대상) 기억용
  function learn(fid, zone, L, nameOf) {
    if (!fid || !L || !L.length) return; const T = stLoad(); fid = String(fid);
    if (T.f.includes(fid)) return; T.f.push(fid); if (T.f.length > 600) T.f.splice(0, T.f.length - 600);
    const z = zk(zone);
    if (nameOf) {
      const who = new Set(); L.forEach(c => (c.hits || []).forEach(h => { const pn = nameOf(h.id); if (!pn) return; who.add(pn);
        if (c.hit > 2 || AUTO.test(nm(c.n))) return; const k = z + '|' + nm(c.n) + '|' + pn, a = T.p[k] || (T.p[k] = []); if (!a.some(x => x[0] === fid && Math.abs(x[1] - c.t) < 3000)) a.push([fid, Math.round(c.t)]); if (a.length > 40) a.splice(0, a.length - 40); }));
      who.forEach(pn => { const k = z + '|' + pn, a = T.pf[k] || (T.pf[k] = []); if (!a.includes(fid)) a.push(fid); if (a.length > 80) a.splice(0, a.length - 80); });
    }
    // 기술마다 [묶음 수, 맞은 비율 합, 한 명만 맞은 묶음 수, 맞은 사람 수 합, 그중 탱커 수]
    L.forEach(c => { const n = nm(c.n); if (!n || AUTO.test(n) || !(c.alive >= 4)) return;
      const k = z + '|' + n, s = T.s[k] || (T.s[k] = [0, 0, 0, 0, 0]); while (s.length < 5) s.push(0);
      s[0]++; s[1] = Math.round((s[1] + Math.min(1, c.hit / c.alive)) * 1000) / 1000; if (c.hit === 1) s[2]++; s[3] += c.hit; s[4] += c.tk || 0; });
    stSave();
  }
  // 이 사람이 다른 판들에서도 이 기술을 비슷한 시간(±3초)에 맞았나 → { same: 그런 판 수, of: 이 사람이 이 레이드에서 본 다른 판 수 }
  function repeatOf(zone, n, pn, t, fid) {
    if (!pn) return null; const T = stLoad(), z = zk(zone), a = T.p[z + '|' + nm(n) + '|' + pn] || [], f = (T.pf[z + '|' + pn] || []).filter(x => x !== String(fid));
    const same = new Set(a.filter(x => x[0] !== String(fid) && Math.abs(x[1] - t) <= 3000).map(x => x[0])).size;
    return { same, of: f.length };
  }
  const stat = (zone, n) => { const s = stLoad().s[zk(zone) + '|' + nm(n)]; return s ? { n: s[0], avg: s[1] / s[0], one: (s[2] || 0) / s[0], tank: s[3] ? (s[4] || 0) / s[3] : 0 } : null; };
  const statRaid = (zone, n) => { const s = stat(zone, n); return s && s.n >= 3 && s.avg >= 0.75 ? { k: 'raid', src: 'stat', why: `본 판들에서 매번 파티 ${Math.round(s.avg * 100)}%가 맞음 (${s.n}번)` } : null; };
  function fromStat(zone, n) {
    const s = stat(zone, n); if (!s || s.n < 3) return null;
    if (s.tank >= 0.7) return { k: 'tb', src: 'stat', why: `본 판들에서 맞은 사람 ${Math.round(s.tank * 100)}%가 탱커 = 탱커를 노리는 공격` };
    if (s.n >= 5 && s.one >= 0.85) return { k: 'single', src: 'stat', why: `본 판들에서 거의 늘 한 명만 맞음 = 한 명을 노리는 공격 (${s.n}번)` };
    if (s.avg <= 0.3) return { k: 'avoid', src: 'stat', why: `본 판들에서 보통 파티 ${Math.round(s.avg * 100)}%만 맞음 = 대부분 피하는 공격 (${s.n}번)` };
    return null;
  }

  /* ---------- 성격 정하기 ---------- */
  // o: { g: 기술 번호, sum: ACT 전투 요약(우리 편 기술 판별용) }
  function nature(zone, n, o) {
    n = nm(n); o = o || {};
    if (!n || AUTO.test(n)) return { k: 'auto', src: 'name' };
    try { const AF = window.JamActFight; if (o.sum && AF && AF.friendly && AF.friendly(o.sum)(n)) return { k: 'auto', src: 'friendly', why: '우리 편 기술' }; } catch (e) { }
    const r = rule(zone, n); if (r) return { k: r.k, src: r.src, why: r.why, who: r.who || '', miss: r.miss || '' };
    if (FORCED.test(n)) return { k: 'tgt', src: 'name', why: '대상을 찍어서 거는 기믹' };
    const sr = statRaid(zone, n); if (sr) return sr;
    const c = fromCard(zone, n), st = fromStat(zone, n);
    // 카드가 「피하라」고만 할 때, 통계가 한 명 노리는 공격·탱커 공격이라 하면 통계를 따름 (카드 하나에 여러 기술이 섞여 있어서)
    if (c && !(c.k === 'avoid' && st && (st.k === 'single' || st.k === 'tb'))) return c;
    return fromGeo(o.g) || st || c || { k: 'unknown', src: '' };
  }

  /* ---------- 판정 ----------
   * C: { zone, n, g, t, hits: [{ id, amt, cnt }], alive: 그때 살아 있던 파티 수, role: id → 'T'|'H'|'D', died: id → bool, maxHp: id → 숫자, sum }
   * 반환: Map(id → { v, why, k })
   */
  const med = a => { const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length ? (b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2) : 0; };
  // 대상 지정 기술의 대상자(맞은 사람 중에서): C.pos(id, t) → [x, y] · C.boss(t) → [x, y] · C.marked(id, t) → bool
  function targetOf(C, who) {
    const H = C.hits.map(h => h.id); if (!H.length) return null;
    const role = id => (C.role && C.role(id)) || 'D';
    if (who === 'tank') return new Set(H.filter(id => role(id) === 'T'));
    if (who === 'healer') return new Set(H.filter(id => role(id) === 'H'));
    if (who === 'farthest' || who === 'nearest') {
      if (H.length === 1) return new Set(H);
      const b = C.boss && C.boss(C.t - 800); if (!b || !C.pos) return null;
      const d = H.map(id => { const p = C.pos(id, C.t - 800); return p ? [id, Math.hypot(p[0] - b[0], p[1] - b[1])] : null; }).filter(Boolean); if (d.length < H.length) return null;
      d.sort((a, z) => who === 'farthest' ? z[1] - a[1] : a[1] - z[1]); return new Set([d[0][0]]);
    }
    if (C.marked) { const M = H.filter(id => C.marked(id, C.t)); if (M.length) return new Set(M); }
    return H.length === 1 ? new Set(H) : null;
  }
  // ACT 요약에서 자리·보스·징 찾기 (aid: 화면 아이디 → ACT 아이디)
  function geoOf(sum, aid) {
    if (!sum || !sum.pos) return {}; aid = aid || (x => String(x));
    const at = (arr, t) => { if (!arr || !arr.length) return null; let b = null; for (const q of arr) { if (q[0] * 1000 > t) break; b = q; } return b ? [b[1], b[2]] : null; };
    const bid = ((sum.enemies || []).find(e => e.boss) || (sum.enemies || [])[0] || {}).id;
    return { pos: (id, t) => at(sum.pos[aid(id)], t), boss: t => bid ? at(sum.pos[bid], t) : null,
      marked: (id, t) => (sum.mk || []).some(q => String(q[1]) === String(aid(id)) && q[0] <= t + 300 && t - q[0] < 9000) };
  }
  function verdict(C) {
    const out = new Map(), N = nature(C.zone, C.n, { g: C.g, sum: C.sum }), k = N.k, hit = C.hits.length, alive = Math.max(C.alive || 0, hit);
    const role = id => (C.role && C.role(id)) || 'D', died = id => !!(C.died && C.died(id)), mx = id => (C.maxHp && C.maxHp(id)) || 0;
    const put = (id, v, why) => out.set(id, { v, why, k, src: N.src });
    C.hits.forEach(h => {
      const id = h.id;
      if (k === 'auto') return put(id, 'ok', '판정 안 함');
      if (k === 'tgt') {
        // 대상자 찾기: 제일 먼/가까운 사람(보스와의 거리) · 징 받은 사람 · 탱커 — 대상자는 정상, 옆에 있다가 같이 맞은 사람은 실수
        const T = targetOf(C, N.who), wn = WHO[N.who] || '대상';
        if (T && T.size) return T.has(id) ? put(id, 'ok', `${wn}을 노리는 공격의 대상자 — 피할 수 없음`) : put(id, 'miss', N.miss || `${wn}을 노리는 공격인데 대상자 곁에 있다가 같이 맞음 — 대상자에게서 떨어져야 함`);
        if (hit <= 1) return put(id, 'ok', N.why || '대상 지정 기믹 — 대상자는 피할 수 없음');
        return put(id, 'q', `${wn}을 노리는 공격을 ${hit}명이 맞음 — 누가 대상이었는지 기록이 없어 확인 필요`);
      }
      if (k === 'single') return hit <= 1 ? put(id, 'ok', N.why || '한 명을 노리는 공격') : put(id, 'q', '보통 한 명만 맞는 공격인데 여러 명이 맞음 — 자리 겹침인지 확인 필요');
      // 통계로만 안 탱커 공격(잡몹이 탱커를 때리다 어그로가 튄 것 등)은 확신이 없어 확인 필요로
      if (k === 'tb') return role(id) === 'T' ? put(id, 'ok', '탱버 — 탱커가 맞는 공격') : put(id, hit <= 2 && N.src !== 'stat' ? 'miss' : 'q', N.src === 'stat' ? '주로 탱커가 맞는 공격에 휘말림 — 앞에 서 있었는지 확인 필요' : '탱버에 탱커가 아닌데 휘말림');
      if (SHARE.has(k)) {
        // 맞는 게 정상 · 남들보다 훨씬 세게 맞았을 때만 실수(너무 가까이 · 혼자 떨어짐 · 겹침)
        const oth = C.hits.filter(x => x.id !== id && x.amt > 0).map(x => x.amt), m = med(oth), M = mx(id);
        if (oth.length >= 2 && m > 0 && h.amt >= m * 1.8 && (!M || h.amt >= M * 0.25))
          return put(id, 'miss', `${KO[k]}인데 다른 사람보다 ${(h.amt / m).toFixed(1)}배 세게 맞음 — ${k === 'spread' ? '산개 자리가 겹침' : k === 'stack' ? '무리에서 떨어져 혼자 맞음' : '공격 중심(떨어지는 자리·가운데) 가까이 있었음'}`);
        if (k === 'stack' && hit <= 2 && alive >= 4) return put(id, 'q', '뭉쳐 맞는 공격을 혼자·둘이 맞음 — 대상자 탓인지 안 모인 사람 탓인지 확인 필요');
        return put(id, 'ok', N.why || `${KO[k]} — 맞는 게 정상`);
      }
      // 같은 사람이 여러 판에서 같은 시간대에 맞음 = 역할로 정해진 대상(징 없이 정해진 사람에게 오는 기믹)일 수 있음 → 단정하지 않음
      if ((k === 'avoid' || k === 'unknown') && hit <= 2 && C.name) { const r = repeatOf(C.zone, C.n, C.name(id), C.t, C.fid);
        if (r && r.same >= 2 && r.same >= r.of * 0.5) return put(id, 'q', `다른 판 ${r.of}판 중 ${r.same}판에서도 같은 시간대에 이 사람이 맞음 — 역할로 정해진 대상일 수 있어 확인 필요`); }
      if (k === 'avoid') {
        if (hit <= 2 || hit <= alive * 0.34) return put(id, 'miss', '피할 수 있던 공격 — 남들은 피함');
        return put(id, 'q', `피하는 공격인데 파티 ${hit}명이 같이 맞음 — 처리 방식 확인 필요`);
      }
      // 성격 모름: 혼자·둘만 맞았고 통계로도 「보통 피하는 공격」일 때만 실수, 아니면 확인 필요
      if (hit > 2) return put(id, 'ok', '여러 명이 같이 맞음');
      if (C.hits.every(x => role(x.id) === 'T')) return put(id, 'ok', '탱커만 맞음 — 탱커를 노리는 공격으로 봄');
      if (alive < 4) return put(id, 'q', '살아 있는 사람이 적을 때라 판단 어려움');
      return put(id, 'q', '이 기술 성격을 아직 몰라서 확인 필요 (혼자·둘만 맞음)');
    });
    return out;
  }

  // 안전장치: 한 판에서 파티 절반 이상이 같은 기술로 '실수' 판정 = 판정 쪽이 틀렸을 가능성 → 사람이 확인한 성격(표·카드)이 아니면 확인 필요로 내림
  function suspect(CL, P) {
    if (!(P >= 4)) return; const by = new Map();
    CL.forEach(c => c.v && c.v.forEach((v, id) => { if (v.v === 'miss') (by.get(c.n) || by.set(c.n, new Set()).get(c.n)).add(id); }));
    by.forEach((ids, n) => { if (ids.size < Math.ceil(P / 2)) return;
      CL.forEach(c => c.n === n && c.v && c.v.forEach(v => { if (v.v === 'miss' && v.src !== 'rule' && v.src !== 'db' && v.src !== 'card') { v.v = 'q'; v.why = `파티 ${ids.size}명이 같은 「${n}」에 실수 판정 — 판정 기준이 틀렸을 수 있어 확인 필요`; } })); });
  }
  /* ---------- ACT 전투 요약(sum)에서 묶음 만들기 (다시보기·실시간 기록용) ---------- */
  function deadAt(sum, id, t) {
    const ds = (sum.deaths || []).filter(d => String(d.id) === String(id) && d.t <= t); if (!ds.length) return false;
    const d = ds[ds.length - 1], p = (sum.players || []).find(q => String(q.id) === String(id)) || {};
    const back = (p.casts || []).some(c => c[0] > d.t + 1500 && c[0] <= t) || (p.th || []).some(h => h[0] > d.t + 1500 && h[0] <= t);
    return !back;
  }
  function clustersOf(sum) {
    if (!sum) return []; if (sum._mcl) return sum._mcl;
    const ab = sum.ab || {}, H = [];
    (sum.players || []).forEach(p => (p.th || []).forEach(h => { const n = nm(ab[h[1]]); if (n && !AUTO.test(n)) H.push({ t: h[0], g: h[1], n, id: String(p.id), amt: h[2] || 0 }); }));
    H.sort((a, b) => a.t - b.t);
    const CL = [];
    H.forEach(h => { let c = null; for (let i = CL.length - 1; i >= 0 && i >= CL.length - 8; i--) if (CL[i].n === h.n && h.t - CL[i].t <= 1200) { c = CL[i]; break; }
      if (!c) { c = { t: h.t, n: h.n, g: h.g, m: new Map() }; CL.push(c); }
      const x = c.m.get(h.id) || c.m.set(h.id, { id: h.id, amt: 0, cnt: 0 }).get(h.id); x.amt += h.amt; x.cnt++; });
    const PL = sum.players || [], RL = { PLD: 'T', WAR: 'T', DRK: 'T', GNB: 'T', WHM: 'H', SCH: 'H', AST: 'H', SGE: 'H' };
    const roleOf = id => RL[String((PL.find(p => String(p.id) === id) || {}).job || '').toUpperCase()] || 'D';
    const zone = sum.zone && sum.zone.name;
    CL.forEach(c => {
      c.hits = [...c.m.values()]; c.tg = new Set(c.m.keys()); c.alive = PL.filter(p => !deadAt(sum, p.id, c.t)).length; c.hit = c.hits.length; c.tk = c.hits.filter(h => roleOf(h.id) === 'T').length; });
    const pnm = id => (PL.find(p => String(p.id) === id) || {}).name || '', fid = String(sum.id || sum.start);
    learn(fid, zone, CL, pnm); // 이 판도 통계에 넣은 다음 판정
    const G = geoOf(sum);
    CL.forEach(c => {
      c.v = verdict(Object.assign({ zone, n: c.n, g: c.g, t: c.t, hits: c.hits, alive: c.alive, sum, role: roleOf, name: pnm, fid,
        died: id => (sum.deaths || []).some(d => String(d.id) === id && d.t >= c.t - 300 && d.t - c.t <= 4000),
        maxHp: id => (PL.find(p => String(p.id) === id) || {}).maxHp || 0 }, G));
    });
    suspect(CL, PL.length);
    Object.defineProperty(sum, '_mcl', { value: CL, enumerable: false, configurable: true });
    return CL;
  }
  // 그 사람이 t에 n을 맞은 게 실수인가: 'miss' | 'q' | 'ok' | null(그런 기록 없음)
  function hitV(sum, n, id, t) {
    const c = clustersOf(sum).find(q => q.n === nm(n) && q.tg.has(String(id)) && Math.abs(q.t - t) <= 1500);
    const v = c && c.v.get(String(id)); return v ? v.v : null;
  }
  // 예전 이름 유지: 실수가 아니면(정상·확인 필요) true
  const okHit = (sum, n, id, t) => { const v = hitV(sum, n, id, t); return v != null && v !== 'miss'; };
  // 그 사람이 t에 맞은 피해 · 최대 HP · 4초 안에 쓰러졌는지 (th = [ms, 기술 번호, 피해])
  function ctxOf(sum, id, t) {
    id = String(id); const p = ((sum && sum.players) || []).find(q => String(q.id) === id) || {};
    let amt = 0; (p.th || []).forEach(h => { if (Math.abs(h[0] - t) <= 400) amt = Math.max(amt, h[2] || 0); });
    const died = ((sum && sum.deaths) || []).some(d => String(d.id) === id && d.t >= t - 300 && d.t - t <= 4000);
    return { died, amt: amt || null, maxHp: p.maxHp || null };
  }
  // 맞는 게 정상인 성격(전원·뭉치기·산개·대상 지정·탱버·판정 안 함)인가 — 기술별 합계만 있는 화면용
  const normalHit = (zone, n, o) => { const k = nature(zone, n, o).k; return SHARE.has(k) || k === 'tgt' || k === 'auto' || (k === 'tb' && o && o.tank); };
  // 저장된 요약의 「혼자 맞은 공격」(taken[].solo)이 정말 실수인가 — 맞는 게 정상인 성격이면 뺌 (실시간 기록·주간 반복 실수용)
  const soloMiss = (sum, x) => !!(x && x.solo && x.n && !AUTO.test(nm(x.n)) && !normalHit(sum && sum.zone && sum.zone.name, x.n, { g: x.g, sum }));
  window.JAM_MECH = { R, KO, SHARE, AUTO, FORCED, rule, nature, verdict, suspect, targetOf, geoOf, WHO, learn, stat, repeatOf, clustersOf, hitV, okHit, ctxOf, normalHit, soloMiss, deadAt };
})();
