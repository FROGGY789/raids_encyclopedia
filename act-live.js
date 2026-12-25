/* act-live.js — ACT(OverlayPlugin) 실시간 연결 → 전투마다 요약 → 비공개 저장소(survival_diary_data)에 저장
 *
 * 게임 PC: ACT ▸ Plugins ▸ OverlayPlugin.dll ▸ WSServer 에서 127.0.0.1:10501 로 Start (SSL 끔)
 * 이 페이지가 ws://127.0.0.1:10501/ws 에 붙어서 LogLine 을 받음. 전투가 끝나면 요약을 만들어
 *   fights/YYYY-MM/<id>.json  +  index.json(목록)
 * 으로 저장. 다른 PC 는 관리자 로그인만 하면 같은 기록을 읽음.
 *
 * window.JamLive
 *   render(el)   회초리 "실시간" 탭 그리기
 *   state        연결 상태
 *   feed(line)   테스트용: 로그 한 줄(배열)을 직접 넣기
 */
(function () {
  'use strict';
  const WS_URL = 'ws://127.0.0.1:10501/ws';
  const AUTO_KEY = 'jamkeon.live.auto', LOCAL_KEY = 'jamkeon.live.local';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const JOB = { 19: 'PLD', 20: 'MNK', 21: 'WAR', 22: 'DRG', 23: 'BRD', 24: 'WHM', 25: 'BLM', 27: 'SMN', 28: 'SCH', 30: 'NIN', 31: 'MCH', 32: 'DRK', 33: 'AST', 34: 'SAM', 35: 'RDM', 37: 'GNB', 38: 'DNC', 39: 'RPR', 40: 'SGE', 41: 'VPR', 42: 'PCT' };
  const JOB_KO = { PLD: '나이트', WAR: '전사', DRK: '암흑기사', GNB: '건브레이커', WHM: '백마도사', SCH: '학자', AST: '점성술사', SGE: '현자', MNK: '몽크', DRG: '용기사', NIN: '닌자', SAM: '사무라이', RPR: '리퍼', VPR: '바이퍼', BRD: '음유시인', MCH: '기공사', DNC: '무도가', BLM: '흑마도사', SMN: '소환사', RDM: '적마도사', PCT: '픽토맨서' };
  const ROLE = j => ['PLD', 'WAR', 'DRK', 'GNB'].includes(j) ? 'T' : ['WHM', 'SCH', 'AST', 'SGE'].includes(j) ? 'H' : 'D';
  const isPlayer = id => /^10/i.test(id || '');
  const isEnemy = id => /^40/i.test(id || '');
  // ACT 피해 값 풀기 (cactbot 방식): 앞 두 바이트가 피해, 셋째 바이트가 4x 면 넷째 바이트를 위 자리로
  // 카드 제목: 칸 폭에 맞춰 글씨를 줄여 한 줄로 (최소 13px까지, 그래도 넘치면 그때만 줄바꿈)
  const fitRO = typeof ResizeObserver === "function" ? new ResizeObserver(es => es.forEach(e => fitTitle(e.target))) : null;
  function fitTitle(h) {
    if (!h || !h.isConnected) return;
    h.style.fontSize = ""; h.style.whiteSpace = "nowrap";
    const base = parseFloat(getComputedStyle(h).fontSize) || 19, w = h.clientWidth;
    if (!w) return;
    let fs = base;
    while (h.scrollWidth > w + 1 && fs > 13) { fs -= 0.5; h.style.fontSize = fs + "px"; }
    if (h.scrollWidth > w + 1) h.style.whiteSpace = "normal";
  }
  function watchTitle(c) { const h = c.querySelector(".dtop h4"); if (!h) return; requestAnimationFrame(() => fitTitle(h)); if (fitRO) fitRO.observe(h); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitTitle(h)); }
  function dmgOf(field) {
    if (!field) return 0; const len = field.length; if (len <= 4) return 0;
    let d = parseInt(field.slice(0, len - 4), 16);
    if (field[len - 4] === '4') { const r = parseInt(field.slice(len - 2), 16); d = d - r + (r << 16); }
    return d || 0;
  }
  // 지역 → 종류 (act-zones.js 표: 한섭 게임 데이터). 표에 없으면 필드
  const KIND = { d: '던전', t: '토벌전', r: '레이드' };
  function zoneKind(z) {
    const T = window.JAM_ZONE_KIND || { t: {}, n: {} }; if (!z) return '필드';
    const name = typeof z === 'string' ? z : z.name, id = typeof z === 'string' ? null : z.id;
    let k = null;
    if (id != null && id !== '') { const h = (typeof id === 'number' ? id.toString(16) : String(id)).toLowerCase().replace(/^0+/, ''); k = T.t[h]; }
    if (!k && name) k = T.n[String(name).trim()];
    if (!k && name && /토벌전/.test(name)) k = 't';
    return KIND[k] || '필드';
  }
  const tms = s => { const t = Date.parse(s); return isNaN(t) ? Date.now() : t; };

  /* ---------- 상태 ---------- */
  const S = { ws: null, status: 'off', msg: '', me: null, meId: null, zone: { id: '', name: '' }, actors: new Map(), party: new Set(), fight: null, lastSaved: null, retry: null, seen: 0, listeners: new Set() };
  const emit = () => S.listeners.forEach(f => { try { f(); } catch (e) {} });

  function wmSeed(F) { const W = S.wmPre || {}; F.wm = Object.keys(W).filter(k => W[k]).map(k => [0, k, Math.round(W[k][0] * 10) / 10, Math.round(W[k][1] * 10) / 10]); return F; }
  function newFight(t) {
    return { zin: S.zin || null, start: t, last: t, end: null, inst: !!S.inst, zone: Object.assign({}, S.zone), result: null, P: new Map(), enemies: new Map(), tickAvg: {}, dotIds: new Set(), hotIds: new Set(), bossCasts: [], hits: new Map(), deaths: [], ab: {}, au: new Map(), tu: [] };
  }
  // 회복 기록 [ms, 기술, 대상, 실제 회복, 넘친 양] — 힐러 회복 판정(죽기 전 8초)용, 사람당 3000줄까지
  const hlPush = (p, rt, g, tgt, eff, over) => { const hl = p.hl || (p.hl = []); if (hl.length >= 3000) return null; const h = [Math.round(rt), +g, tgt, eff, over]; hl.push(h); return h; };
  // 측후방이 있는 근딜 기술 → 그 한 방에 추가 위력이 몇 % 붙었는지 저장 (피해 플래그 맨 윗자리 = 콤보 · 측후방 추가분 / 전체 · 성공 여부가 이 값으로 정확히 갈림)
  const POSG = new Set([56, 66, 36947, 88, 25772, 3554, 3556, 2255, 3563, 7481, 7482, 24382, 24383, 36970, 36971, 34610, 34611, 34612, 34613, 34621, 34622]);
  const pOf = (F, id) => {
    let p = F.P.get(id); if (p) return p;
    const a = S.actors.get(id) || {};
    p = { id, name: a.name || id, job: a.job || '', dmg: 0, heal: 0, casts: [], taken: {}, debuffs: {}, deaths: [], dab: {}, hab: {}, g: [], th: [], hl: [] };
    F.P.set(id, p); return p;
  };
  // 도트·회복 틱 위력(대략) — 여러 효과를 합친 틱을 나눌 때 비율. 모르는 건 중간값
  const TICK_POT = { '에어로': 30, '에어로라': 50, '디아': 75, '바이오': 20, '바이오라': 40, '비루라': 80, '바이오가': 70, '미아즈마': 25, '미아즈라': 50, '선더': 30, '선더라': 30, '선더가': 50, '선더쟈': 35, '하이 선더': 60, '하이 선더라': 40,
    '바람 화살': 20, '독화살': 15, '폭풍 독화살': 25, '부식 독화살': 20, '정상건강: 도시스': 30, '정상건강: 도시스 II': 60, '정상건강: 도시스 III': 75, '정상건강: 디스크라시아': 40, '콤뷰스트': 40, '콤뷰스트라': 50, '콤뷰스트쟈': 70,
    '리제네': 400, '메디카라': 250, '메디카가': 175, '오로라': 400, '퓌시스': 100, '퓌시스 II': 130,  '아스펙트 베네픽': 250, '아스펙트 헬리오스': 150, '헬리오스 콘준티오': 175, '성수': 100, '위안': 0 };
  const potOf = n => { const k = String(n || '').replace(/\s*\(지속.*?\)$/, '').trim(); return TICK_POT[k] || 0; };
  const SHIELD_NAME = /예후|진단|마배리어|잔영|탄피|방벽|보호막|갑옷|결의|장막|에우크라|셸|헤일로|요정의 축복|광휘|삼중 방벽|신성한 축복|아쿠아|성역|천궁/;
  // 도트·회복 효과 이름 (합친 틱을 나눌 때, 아직 따로 찍힌 틱을 못 본 효과도 후보로)
  const DOT_NAME = /에어로|디아|바이오|미아즈|선더|독화살|바람 화살|폭풍.*화살|독.*화살|도시스|콤뷰스트|소닉 브레이크|보우 쇼크|출혈|혼돈|치명상|원초의 혼|교차베기|피의 비|화염|독/;
  const HOT_NAME = /리제네|메디카|오로라|피지스|생명의 고동|애스펙트|아스펙트|아스펙티드|헬리오스|켈레|퓌시스|위안|천궁|은총|자연의 축복|재생|회복|소생|요정|영혼의/;
  // 적 남은 HP까지만 피해로 셈 (같은 순간 여러 대가 들어오면 앞에서 깎인 만큼 줄여 감)
  function capHit(F, tgt, dmg, hpB, t) {
    if (!(hpB > 0)) return dmg;
    const e = F.enemies.get(tgt) || {}; const rem = e._remT != null && t - e._remT < 1500 ? Math.min(e._rem, hpB) : hpB;
    const v = Math.max(0, Math.min(dmg, rem)); e._rem = rem - v; e._remT = t; if (F.enemies.has(tgt)) F.enemies.set(tgt, e);
    return v;
  }
  const ownerOf = id => { const a = S.actors.get(id); return a && a.owner && parseInt(a.owner, 16) ? String(a.owner).toUpperCase() : id; };

  /* ---------- 로그 한 줄 처리 ---------- */
  function feed(L) {
    if (!L || !L.length) return;
    if (S.batch && !S._imp) { (S.liveQ = S.liveQ || []).push(L); return; } // 가져오는 중 들어온 실시간 줄은 잠깐 모아 둠
    S.seen++;
    const type = String(L[0]), t = tms(L[1]);
    if (type === '01') { endFight(t, 'zone'); S.zone = { id: L[2], name: L[3] }; S.inst = false; S.zin = t; S.wmPre = {}; emit(); return; }
    if (type === '02') { S.meId = L[2]; S.me = L[3]; emit(); return; }
    if (type === '03') {
      S.actors.set(L[2], { name: L[3], job: JOB[parseInt(L[4], 16)] || '', owner: L[6], maxHp: +L[12] || 0 });
      // 다시보기용: 쫄(폭탄·감옥 등)이 생긴 자리 — 아무도 안 때려도 위치가 남게
      if (S.fight && isEnemy(L[2]) && L[17] !== '' && L[17] != null) { const F = S.fight, rt = t - F.start; posAt(F, L[2], rt, L[17], L[18], L[20], L[11], L[12]); const sp = F.sp || (F.sp = {}); if (!sp[L[2]]) sp[L[2]] = [rt, window.JamKoName ? window.JamKoName(L[3]) : L[3]]; }
      return;
    }
    if (type === '11') { S.party = new Set(L.slice(3, 3 + (+L[2] || 0))); return; }
    if (type === '260') { // 전투 시작·끝 (게임 기준)
      const inGame = L[3] === '1';
      if (inGame && !S.fight) { S.fight = wmSeed(newFight(t)); emit(); }
      else if (!inGame && S.fight) {
        const k = zoneKind(S.fight.zone);
        if ((k === '토벌전' || k === '레이드') && !S.fight.result) { S.fight.pause = t; emit(); } // 30초 안에 다시 붙으면 같은 판(다음 페이즈)
        else endFight(t, 'combat');
      }
      else if (inGame && S.fight && S.fight.pause) { S.fight.phases = (S.fight.phases || 1) + 1; S.fight.pause = null; }
      return;
    }
    if (type === '33') { // 승리·전멸 신호 (인스턴스 안에서만 나옴)
      S.inst = true; if (S.fight) S.fight.inst = true;
      const cmd = String(L[3] || '').toUpperCase();
      if (S.fight && cmd === '40000003') S.fight.result = 'kill';
      if (S.fight && (cmd === '40000005' || cmd === '40000010' || cmd === '4000000F')) S.fight.result = S.fight.result || 'wipe';
      if (S.fight && S.fight.pause && S.fight.result) endFight(S.fight.pause, 'combat');
      return;
    }
    if (type === '21' || type === '22') return onAbility(L, t);
    if (type === '39') { const F = S.fight; if (F && isPlayer(L[2])) { (F.hpNow || (F.hpNow = {}))[L[2]] = +L[4]; if (+L[5]) (F.mxHp || (F.mxHp = {}))[L[2]] = +L[5]; } return; }
    if (type === '37' || type === '38') { // 보호막 %: 피격 뒤 줄어든 만큼 = 보호막이 막은 양 → 걸려 있던 보호막 주인에게 치유로
      const F = S.fight, tgt = L[2], sh = +L[9] || 0; if (!F || !isPlayer(tgt)) return;
      F.mxHp = F.mxHp || {}; if (+L[6]) F.mxHp[tgt] = +L[6]; const mx = +L[6] || F.mxHp[tgt] || 0; // 37줄은 최대 HP 칸이 비는 경우가 많음 → 다른 줄에서 본 값
      F.shield = F.shield || {}; const prev = F.shield[tgt] || 0; F.shield[tgt] = sh;
      const hpPrev = F.hpNow && F.hpNow[tgt]; if (L[5] !== '') (F.hpNow || (F.hpNow = {}))[tgt] = +L[5];
      const ph = type === '37' && F.pendHeal && F.pendHeal[tgt + '|' + L[4]];
      if (ph && L[5] !== '' && mx) { // 결과 HP가 최대 HP보다 낮으면 넘친 양 0, 꽉 찼으면 직전 HP 기준
        const hpA = +L[5], over = hpA < mx ? 0 : Math.max(0, Math.min(ph.heal, ph.heal - (mx - ph.hp0))), d = over - ph.over; // 직전 HP = 회복 줄 때의 HP (그 사이 39줄은 이미 회복이 반영돼 있을 수 있음)
        ph.x[0] -= d; ph.x[1] += d; if (ph.hx) { ph.hx[3] -= d; ph.hx[4] += d; } delete F.pendHeal[tgt + '|' + L[4]];
      }
      if (type === '37' && prev > sh && mx && F.hitSeq && F.hitSeq.has(tgt + '|' + L[4])) {
        const amt = (prev - sh) * mx / 100, rt = t - F.start, K = window.JAM_STATUS_KIND || {};
        const on = [...F.au.values()].filter(x => x.tgt === tgt && x.open != null && rt <= x.exp + 1500 && isPlayer(x.src) && (/s/.test(K[x.id] || '') || SHIELD_NAME.test(x.name)));
        on.forEach(x => { const g = 1000000 + x.id, p = pOf(F, x.src), v = amt / on.length; if (!F.ab[g]) F.ab[g] = x.name; p.heal += v; const y = p.hab[g] || (p.hab[g] = [0, 0, 0]); y[0] += v; y[2]++; hlPush(p, rt, g, tgt, v, 0); });
      }
      return;
    }
    if (type === '24') { // 도트·힐 틱 (지속 피해·지속 회복)
      const F = S.fight; if (!F) return;
      const tgt = L[2], which = String(L[4] || '').toUpperCase(), eff = parseInt(L[5], 16) || 0, amt0 = parseInt(L[6], 16) || 0, src0 = ownerOf(L[17] || '');
      if (!amt0) return;
      const rt = t - F.start; F.last = Math.max(F.last, t);
      const dot = which === 'DOT' && isEnemy(tgt), hot = which === 'HOT' && isPlayer(tgt);
      if (!dot && !hot) return;
      // 오버킬 빼기 (적 남은 HP까지만)
      let amt = amt0;
      if (dot) amt = capHit(F, tgt, amt0, +L[7], t);
      const hp = +L[7], mx = +L[8], overAll = hot && mx ? Math.max(0, Math.min(amt, amt - (mx - hp))) : 0;
      // 누구 몫인지: 효과 번호가 있고 주인이 플레이어면 그대로. 0(여러 개 합친 틱)이거나 주인을 모르면 그 순간 대상에 걸린 도트·회복 효과들에 나눔
      let parts;
      if (eff && isPlayer(src0)) { parts = [{ src: src0, eff, w: 1 }]; const d = F.tickAvg[eff] || (F.tickAvg[eff] = [0, 0]); d[0] += amt; d[1]++; }
      else {
        const K = window.JAM_STATUS_KIND || {};
        const on = [...F.au.values()].filter(x => x.tgt === tgt && x.open != null && rt <= x.exp + 1500 && isPlayer(x.src) && (dot ? !/[evms]/.test(K[x.id] || '') : !/[evs]/.test(K[x.id] || '')) && (dot ? true : (F.hotIds.has(x.id) || HOT_NAME.test(x.name))) && (!dot || F.dotIds.has(x.id) || DOT_NAME.test(x.name)));
        if (on.length) { const avg = x => { const d = F.tickAvg[x.id]; return d && d[1] ? d[0] / d[1] : 0; }, known = on.map(avg).filter(Boolean), base = known.length ? known.reduce((p2, q) => p2 + q, 0) / known.length : 0; parts = on.map(x => ({ src: x.src, eff: x.id, w: avg(x) || (potOf(x.name) ? potOf(x.name) * (base ? base / 40 : 1) : (base || (dot ? 40 : 150))) })); if (hot) parts.push({ src: tgt, eff: 0, w: (window.JAM_REGEN_POT || 80) * (base ? base / 40 : 1), regen: 1 }); }
        else if (hot) parts = [{ src: tgt, eff: 0, w: 1, regen: 1 }]; // 걸린 회복 효과가 없으면 자연 회복(FFLogs 「재생」)
        else return; // 주인 모를 도트는 버림
      }
      if (eff && isPlayer(src0)) (dot ? F.dotIds : F.hotIds).add(eff);
      const W = parts.reduce((p2, x) => p2 + x.w, 0) || 1;
      parts.forEach(x => {
        const share = amt * x.w / W, over = overAll * x.w / W, g = x.regen ? 1999999 : 1000000 + x.eff, p = pOf(F, x.src);
        if (!F.ab[g]) { const a = [...F.au.values()].find(y => y.id === x.eff); F.ab[g] = x.regen ? '재생' : (a ? a.name : ({ 501: '토둔술' }[x.eff] || '지속 효과 #' + x.eff)) + (hot ? ' (지속 회복)' : ''); } // 장판 도트(토둔술)는 효과 줄이 없어서 이름을 직접
        if (dot) {
          p.dmg += share; const y = p.dab[g] || (p.dab[g] = [0, 0, 0, 0]); y[0] += share; y[1]++; const sec = Math.floor(rt / 1000); p.g[sec] = (p.g[sec] || 0) + share;
          const e = F.enemies.get(tgt); if (e) e.dmg += share;
        } else {
          p.heal += share; const y = p.hab[g] || (p.hab[g] = [0, 0, 0]); y[0] += share - over; y[1] += over; y[2]++; hlPush(p, rt, g, tgt, share - over, over);
        }
      });
      return;
    }
    if (type === '27' || type === '28' || type === '35') { // 머리 위 징 · 필드 마커 · 선(테더) — 다시보기용
      if (type === '28') (S.wmPre = S.wmPre || {})[L[3]] = L[2] === 'Delete' ? null : [+L[6], +L[7]]; // 바닥 징은 깔 때만 찍힘 → 같은 지역 다음 트라이에도 이어 줌
      const F = S.fight; if (!F) return;
      const rt = t - F.start;
      if (type === '27') (F.mk || (F.mk = [])).push([rt, L[2], L[6]]);
      else if (type === '28') (F.wm || (F.wm = [])).push([rt, L[3], L[2] === 'Delete' ? null : Math.round(+L[6] * 10) / 10, L[2] === 'Delete' ? null : Math.round(+L[7] * 10) / 10]);
      else (F.te || (F.te = [])).push([rt, L[2], L[4], L[8]]);
      return;
    }
    if (type === '263') { // 시전의 바닥 위치(땅에 찍는 기술): 시전 기록에 실제 터질 자리 붙이기
      const F = S.fight; if (!F || !F.ec) return;
      for (let i = F.ec.length - 1; i >= 0 && i >= F.ec.length - 60; i--) { const c = F.ec[i]; if (c[2] === L[2] && c[8] === L[3]) { c[4] = Math.round(+L[4] * 10) / 10; c[5] = Math.round(+L[5] * 10) / 10; c[6] = Math.round((+L[7] || 0) * 100) / 100; c[9] = 1; break; } }
      return;
    }
    if (type === '20') { // 시전 시작 (보스 시전 기록용)
      if (S.fight && isEnemy(L[2])) {
        const F = S.fight, rt = t - F.start, nm = window.JamKoName ? window.JamKoName(L[5]) : L[5];
        F.bossCasts.push([rt, nm, 'begin']);
        // 다시보기용: 누가·어디서·몇 초 시전·누구를 노림 [ms, 이름, 시전자, 시전ms, x, y, 방향, 대상]
        { const cn = F.cnm || (F.cnm = {}); if (L[3] && !cn[L[2]]) cn[L[2]] = L[3]; } // 시전한 적 이름 (아무도 안 때린 바위폭탄 등도 목록에 넣으려고)
        const ec = F.ec || (F.ec = []); if (ec.length < 2000) ec.push([rt, nm, L[2], Math.round((+L[8] || 0) * 1000), Math.round(+L[9] * 10) / 10, Math.round(+L[10] * 10) / 10, Math.round((+L[12] || 0) * 100) / 100, L[6] && L[6] !== 'E0000000' && L[6] !== L[2] ? L[6] : '', L[4]]);
        posAt(F, L[2], rt, L[9], L[10], L[12], null, null);
      }
      else if (S.fight && isPlayer(L[2])) { const g = parseInt(L[4], 16) || 0; S.fight.ab[g] = L[5]; pOf(S.fight, L[2]).casts.push([t - S.fight.start, g, L[5], 'b']); }
      return;
    }
    if (type === '25') {
      const F = S.fight; if (F && isEnemy(L[2])) { const e = F.enemies.get(L[2]); if (e) { e.hp = 0; e.dead = true; } F.last = Math.max(F.last, t); return; }
      if (!F || !isPlayer(L[2])) return;
      const p = pOf(F, L[2]); const by = lastHitOn(F, L[2], t);
      const d = { t: t - F.start, by: by || L[5] || '' }; p.deaths.push(d); F.deaths.push(Object.assign({ name: p.name, id: L[2] }, d));
      F.last = Math.max(F.last, t); return;
    }
    if (type === '26' || type === '30') { // 효과 얻음·잃음 → 켜져 있던 구간
      const F = S.fight; if (!F) return;
      const tgt = L[7], src = L[5], name = L[3]; if (!name) return;
      const forP = isPlayer(tgt), forE = isEnemy(tgt) && isPlayer(ownerOf(src));
      if (!forP && !forE) return;
      const k = tgt + '|' + name, rt = t - F.start;
      let a = F.au.get(k);
      if (type === '26') {
        if (forP && isEnemy(src)) { const p = pOf(F, tgt); p.debuffs[name] = (p.debuffs[name] || 0) + 1; }
        if (!a) { a = { tgt, name, id: parseInt(L[2], 16) || 0, en: isEnemy(src), src: ownerOf(src), b: [], open: null, exp: 0 }; F.au.set(k, a); }
        const exp = rt + Math.max(0, +L[4] || 0) * 1000;
        a.src = ownerOf(src); // 같은 효과를 다시 걸면 건 사람 갱신
        if (a.open == null) { a.open = rt; a.n = (a.n || 0) + 1; }
        a.exp = +L[4] > 0 ? exp : 9e9;
      } else if (a && a.open != null) { a.b.push([a.open, rt]); a.open = null; }
      return;
    }
    if (type === '34') { // 선택 가능·불가 (보스가 사라지는 구간)
      const F = S.fight; if (F && isEnemy(L[2])) F.tu.push([t - F.start, L[2], L[6] === '01' || L[6] === '1' ? 1 : 0]);
      return;
    }
  }
  // 다시보기: 사람·적마다 0.5초에 한 번 [초, x, y, 방향, HP%]
  function posAt(F, id, rt, x, y, h, hp, mx) {
    if (!id || !(isPlayer(id) || isEnemy(id)) || x == null || x === '') return;
    const sec = Math.floor(rt / 500) / 2, P = F.pos || (F.pos = {}), a = P[id] || (P[id] = []);
    if (a.length && a[a.length - 1][0] === sec) return; if (a.length > 7200) return;
    const X = +x, Y = +y; if (!isFinite(X) || !isFinite(Y)) return;
    a.push([sec, Math.round(X * 10) / 10, Math.round(Y * 10) / 10, Math.round((+h || 0) * 100) / 100, +mx ? (isEnemy(id) ? Math.round(+hp / +mx * 10000) / 100 : Math.round(+hp / +mx * 100)) : null]);
  }
  function lastHitOn(F, id, t) { const h = F.lastHit && F.lastHit[id], ht = F.lastHitT && F.lastHitT[id]; return h && !(t && ht && t - ht > 8000) ? h : ''; } // 8초 넘게 전 기술은 사망 원인으로 안 씀

  // 리미트 브레이크(게임 데이터 ActionCategory 9) — FFLogs 처럼 개인 피해·치유에서 뺌
  const LB_IDS = new Set([197,198,199,200,201,202,203,204,205,206,207,208,4238,4239,4240,4241,4242,4243,4244,4245,4246,4247,4248,4313,7801,7861,7862,10001,10002,10894,11193,16578,17084,17105,17106,17211,17221,17259,17576,17627,17993,17994,17995,17996,17997,17998,18781,18782,24858,24859,25526,25527,25528,25529,25640,26496,26702,28277,28329,29775,29936,29986,31372,32618,34386,34866,34867,37129,37352,37509,38956,38994,44287,44288]);
  function onAbility(L, t) {
    const src = L[2], tgt = L[6], abil = (window.JamKoName ? window.JamKoName(L[5]) : L[5]) || L[4];
    // 자동 전투 감지: 260 줄이 없을 때를 대비해 파티가 적을 치면 시작
    if (!S.fight && ((isPlayer(src) && isEnemy(tgt)) || (isEnemy(src) && isPlayer(tgt)))) S.fight = wmSeed(newFight(t));
    const F = S.fight; if (!F) return;
    F.last = Math.max(F.last, t);
    // 다시보기용: 적 기술이 실제로 터진 자리 [ms, 이름, 시전자, x, y, 방향, 대상] (같은 시전자·기술·대상은 1.5초에 한 번 — 여러 명이 맞으면 대상마다 한 줄)
    if (isEnemy(src) && !/^(공격|attack)$|ＡＡ|\/AA/i.test(abil) && L[40] !== '' && L[40] != null) {
      const rt = t - F.start, er = F.er || (F.er = []), k = src + L[4] + '|' + (isPlayer(tgt) ? tgt : ''), lk = F._erK || (F._erK = {});
      if (er.length < 6000 && !(lk[k] != null && rt - lk[k] < 1500)) { lk[k] = rt; let gx = +L[40], gy = +L[41], gh = +L[43] || 0, gd = 0; const ec = F.ec || []; for (let i = ec.length - 1; i >= 0 && i >= ec.length - 80; i--) { const c = ec[i]; if (rt - c[0] > 15000) break; if (c[2] === src && c[8] === L[4]) { if (c[9]) { gx = c[4]; gy = c[5]; gh = c[6]; gd = 1; } break; } } er.push([rt, abil, src, Math.round(gx * 10) / 10, Math.round(gy * 10) / 10, Math.round(gh * 100) / 100, isPlayer(tgt) ? tgt : '', gd, L[4]]); }
    }
    // 효과 8쌍(플래그, 값) 중 피해·회복 찾기
    let dmg = 0, heal = 0, crit = 0, dh = 0, bp = -1; S._ls = 0;
    for (let k = 8; k < 24; k += 2) {
      const f = L[k]; if (!f) continue; const fv = parseInt(f, 16), kind = fv & 0xff;
      if (kind === 3 || kind === 5 || kind === 6) { dmg += dmgOf(L[k + 1]); if (kind === 3 && bp < 0) bp = fv >>> 24; if (fv & 0x2000) crit = 1; if (fv & 0x4000) dh = 1; }
      else if (kind === 4) { heal += dmgOf(L[k + 1]); if (fv & 0x100) S._ls = 1; }
    }
    const g = parseInt(L[4], 16) || 0, rt = t - F.start; if (abil) F.ab[g] = abil;
    posAt(F, src, rt, L[40], L[41], L[43], L[34], L[35]); posAt(F, tgt, rt, L[30], L[31], L[33], L[24], L[25]);
    const sid = ownerOf(src);
    if (LB_IDS.has(g)) { if (isPlayer(sid) && src === sid) pOf(F, sid).casts.push([rt, g, abil, 'lb']); return; }
    if (isPlayer(sid)) {
      const p = pOf(F, sid);
      if (src === sid) { // 같은 시전이 여러 대상에 찍히면 한 번만
        const key = L[4] + '@' + Math.floor(t / 100);
        if (g !== 7 && g !== 8 && p._lk !== key) { p.casts.push([rt, g, abil, isEnemy(tgt) ? 'e' : '']); p._lk = key; }
      }
      if (bp >= 0 && src === sid && isEnemy(tgt) && POSG.has(g)) (p.ps || (p.ps = [])).push([rt, g, bp, tgt]);
      if (isEnemy(tgt)) {
        if (dmg) dmg = capHit(F, tgt, dmg, +L[24], t); // 쫄 잡을 때 넘친 피해(오버킬)는 뺌 (FFLogs 와 같게)
        p.dmg += dmg;
        if (dmg) { const x = p.dab[g] || (p.dab[g] = [0, 0, 0, 0]); x[0] += dmg; x[1]++; x[2] += crit; x[3] += dh; const sec = Math.floor(rt / 1000); p.g[sec] = (p.g[sec] || 0) + dmg; }
        const e = F.enemies.get(tgt) || { name: L[7], max: 0, hp: 0, dmg: 0 };
        e.dmg += dmg; const hp = +L[24], mx = +L[25]; if (mx) { e.max = mx; e.hp = hp; } F.enemies.set(tgt, e);
      }
      // 적을 때린 줄 안의 회복 = 자기 회복(폭풍 쐐기·잔혹한 탄피) 또는 흡혈(피의 갈증) → 시전자 몫 (넘친 양은 시전자 HP로)
      if (isEnemy(tgt) && heal) {
        const hp = +L[34], mx = +L[35], over = mx ? Math.max(0, Math.min(heal, heal - (mx - hp))) : 0, g2 = S._ls ? 9000001 : g;
        if (S._ls && !F.ab[g2]) F.ab[g2] = '피의 갈증';
        p.heal += heal; const x = p.hab[g2] || (p.hab[g2] = [0, 0, 0]); x[0] += heal - over; x[1] += over; x[2]++;
      } else if (isPlayer(tgt) && heal) {
        p.heal += heal;
        if (+L[25]) (F.mxHp || (F.mxHp = {}))[tgt] = +L[25];
        const hpN = F.hpNow && F.hpNow[tgt], hp = hpN != null ? Math.min(hpN, +L[24] || hpN) : +L[24], mx = +L[25], over = mx ? Math.max(0, Math.min(heal, heal - (mx - hp))) : 0;
        const x = p.hab[g] || (p.hab[g] = [0, 0, 0]); x[0] += heal - over; x[1] += over; x[2]++; const hx = hlPush(p, rt, g, tgt, heal - over, over);
        if (L[44]) (F.pendHeal || (F.pendHeal = {}))[tgt + '|' + L[44]] = { x, hx, heal, over, hp0: hp }; // 같은 순번 37줄(실제 결과 HP)이 오면 넘친 양 다시 계산
      }
    }
    const foe = isEnemy(src) && !isPlayer(ownerOf(src)) && !(heal && !dmg); // 요정·소환수(주인이 파티원) · 회복만 준 줄은 적 공격 아님
    if (foe && isPlayer(tgt) && L[44]) (F.hitSeq || (F.hitSeq = new Set())).add(tgt + '|' + L[44]);
    if (foe && isPlayer(tgt)) {
      const p = pOf(F, tgt); const k = abil;
      const x = p.taken[k] || (p.taken[k] = { n: 0, dmg: 0, g }); x.n++; x.dmg += dmg;
      if (p.th.length < 3000) p.th.push(/^(공격|attack)$/i.test(abil) ? [rt, g, dmg, src] : [rt, g, dmg]); // 평타는 친 몹 id도 (몹마다 어그로 별)
      const hk = k + '@' + Math.floor(t / 1000); // 같은 공격에 몇 명이 맞았는지
      F.hits.set(hk, (F.hits.get(hk) || new Set()).add(tgt));
      (F.lastHit = F.lastHit || {})[tgt] = abil; (F.lastHitT = F.lastHitT || {})[tgt] = t;
      if (!F.bossCasts.length || F.bossCasts[F.bossCasts.length - 1][1] !== abil || t - F.start - F.bossCasts[F.bossCasts.length - 1][0] > 3000) F.bossCasts.push([t - F.start, abil, 'hit']);
    }
  }

  // 일정 시간 전투 기록이 없으면 끝난 걸로 (260 줄을 못 받는 환경 대비)
  setInterval(() => { if (S.batch) return; const F = S.fight; if (F && F.pause && Date.now() - F.pause > 30000 && S.status === 'on') { endFight(F.pause, 'combat'); return; } if (F && Date.now() - F.last > (F.pause ? 35000 : 25000) && S.status === 'on') endFight(F.last, 'idle'); }, 5000);

  function endFight(t, why) {
    const F = S.fight; if (!F) return; S.fight = null; F.end = Math.max(t, F.last);
    const dur = F.end - F.start;
    F.au.forEach(a => { if (a.open != null) { a.b.push([a.open, Math.min(dur, a.exp)]); a.open = null; } });
    const players = [...F.P.values()].filter(p => isPlayer(p.id) && (p.dmg > 0 || p.heal > 0 || p.casts.length));
    if (dur < 15000 || !players.length || ![...F.enemies.values()].some(e => e.dmg > 0)) { skip(F, dur < 15000 ? '15초 미만' : !players.length ? '파티 정보 없음' : '적에게 준 피해 없음'); emit(); return; }
    // 필드(인스턴스 밖) 전투는 저장 안 함
    const inInst = F.inst || S.inst, zk = zoneKind(F.zone);
    if (!inInst && zk === '필드') { S.msg = '필드 전투라 저장 안 함: ' + (F.zone.name || ''); skip(F, '필드 전투'); emit(); return; }
    const sum = summarize(F, players, dur);
    if (S.batch) { S.batch.push(sum); return; } // 지난 로그 가져오는 중: 모았다가 한 번에 저장
    S.lastSaved = sum; lsSet(LOCAL_KEY, [sum].concat(lsGet(LOCAL_KEY, []).filter(x => x.id !== sum.id)).slice(0, 30));
    saveRemote(sum).then(() => { S.msg = '저장됨: ' + sum.title; emit(); refreshViews(); }).catch(e => { S.msg = '저장 실패(이 PC에는 남아 있음): ' + e.message; emit(); });
    emit();
  }

  // 저장 안 한 전투 기록 (실시간 탭에 이유 표시)
  function skip(F, why) { if (S.batch) return; S.skips = [{ t: F.start, zone: F.zone && F.zone.name, why }].concat(S.skips || []).slice(0, 8); }
  // 해석기 버전 — 고칠 때마다 올림. 화면 · 저장 파일에 남아서 어느 해석기로 저장됐는지 알 수 있음
  const PARSER_V = '12-23'; // 12-23: 근딜 측후방 기술마다 추가 위력 % 저장(ps) · 12-10·2: 다시보기 적 기술 기록(er)을 대상마다 남김(여러 명 피격 판정용) · 12-10:  전멸 신호가 온 판은 보스가 쓰러져 있어도 전멸로
  function summarize(F, players, dur) {
    const boss = [...F.enemies.values()].sort((a, b) => (b.max - a.max) || (b.dmg - a.dmg))[0] || {};
    const bossPct = boss.max ? Math.round(boss.hp / boss.max * 1000) / 10 : null;
    // 전멸 = 게임의 전멸 신호 or 파티 절반 이상 사망. 그게 아닌데 보스 피가 10% 미만이면 잡은 것(마지막 일격 줄을 못 받은 경우)
    // 게임 신호가 있으면 그게 정답: 전멸 신호가 왔는데 보스 하나가 쓰러졌다고(보스 여럿인 페이즈) 클리어로 바꾸지 않음
    const wiped = F.result === 'wipe' || F.deaths.length >= Math.ceil(players.length / 2);
    const result = F.result === 'kill' ? 'kill' : F.result === 'wipe' ? 'wipe' : (bossPct === 0 || boss.dead || (!wiped && bossPct != null && bossPct < 10)) ? 'kill' : 'wipe';
    const hitCount = {}; F.hits.forEach((set, k) => { const n = k.split('@')[0]; hitCount[n] = hitCount[n] || []; hitCount[n].push(set.size); });
    const P = players.map(p => {
      const a = S.actors.get(p.id) || {};
      const taken = Object.entries(p.taken).map(([n, x]) => ({ n, g: x.g, hits: x.n, dmg: x.dmg, solo: (hitCount[n] || []).every(c => c <= 2) })).sort((x, y) => y.dmg - x.dmg);
      const aur = en => [...F.au.values()].filter(x => x.tgt === p.id && x.en === en && x.b.length).map(x => ({ n: x.name, id: x.id, c: x.n || x.b.length, b: x.b }));
      const gr = []; for (let i = 0; i < Math.ceil(dur / 1000); i++) gr.push(p.g[i] || 0);
      return { id: p.id, name: p.name, job: p.job || a.job || '', me: p.id === S.meId || p.name === S.me, dps: Math.round(p.dmg / (dur / 1000)), dmg: p.dmg, heal: p.heal, deaths: p.deaths, casts: p.casts, taken, debuffs: p.debuffs,
        dab: p.dab, hab: p.hab, buffs: aur(false), dbf: aur(true), g: gr, th: p.th, hl: (p.hl || []).map(h => [h[0], h[1], h[2], Math.round(h[3]), Math.round(h[4])]), maxHp: a.maxHp || 0, ...(p.ps ? { ps: p.ps } : {}) };
    }).sort((a, b) => ({ T: 0, H: 1, D: 2 })[ROLE(a.job)] - ({ T: 0, H: 1, D: 2 })[ROLE(b.job)]);
    const d = new Date(F.start), id = 'act-' + F.start;
    // 적에게 걸린 디버프(파티가 건 것): 이름별로 구간 합치기
    const EA = new Map(); F.au.forEach(x => { if (!isEnemy(x.tgt) || !x.b.length) return; const e = EA.get(x.name) || { n: x.name, id: x.id, c: 0, b: [] }; e.c += x.n || x.b.length; e.b = e.b.concat(x.b); EA.set(x.name, e); });
    EA.forEach(e => { e.b.sort((a, b) => a[0] - b[0]); const m = []; e.b.forEach(r => { const l = m[m.length - 1]; if (l && r[0] <= l[1]) l[1] = Math.max(l[1], r[1]); else m.push(r.slice()); }); e.b = m; });
    const enemies = [...F.enemies.entries()].map(([eid, e]) => ({ id: eid, name: e.name, max: e.max, dmg: e.dmg, boss: e === boss }));
    Object.entries(F.cnm || {}).forEach(([eid, nm]) => { if (!F.enemies.has(eid) && F.pos && F.pos[eid] && nm) enemies.push({ id: eid, name: nm, max: 0, dmg: 0, boss: false }); });
    return { v: 2, pv: PARSER_V, src: 'act', id, zin: F.zin, wiped: result !== 'kill' && wiped, phases: F.phases || 1, start: F.start, dur, zone: F.zone, kind: (k => k === '필드' ? '던전' : k)(zoneKind(F.zone)), ab: F.ab, ea: [...EA.values()], tu: F.tu, enemies, pos: F.pos || {}, ec: F.ec || [], er: F.er || [], mk: F.mk || [], te: F.te || [], wm: (F.wm || []).concat(Object.entries(S.wmPre || {}).filter(([, v]) => v).map(([k, v]) => [-1, k, Math.round(v[0] * 10) / 10, Math.round(v[1] * 10) / 10])), title: (F.zone.name || '전투') + ' · ' + (boss.name || ''), boss: boss.name || '', bossPct, result, me: S.me, players: P, deaths: F.deaths, bossCasts: F.bossCasts.slice(0, 400), month: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` };
  }

  /* ---------- 비공개 저장소 ---------- */
  const D = () => window.JamAdmin && window.JamAdmin.on && window.JamAdmin.data;
  const rowOf = sum => ({ zin: sum.zin, wiped: sum.wiped, id: sum.id, start: sum.start, dur: sum.dur, zone: sum.zone && sum.zone.name, kind: sum.kind, deaths: (sum.deaths || []).length, pt: ptOf(sum), mn: (sum.players.find(p => p.me) || {}).name || sum.me || '', boss: sum.boss, bossPct: sum.bossPct, hp: hpOf(sum), result: sum.result, month: sum.month, me: (sum.players.find(p => p.me) || {}).job || '' });
  // 그 전투에서 가장 센 적의 최대 HP — 던전에서 보스/쫄 가르는 데 씀
  function hpOf(f) { return Math.max(0, ...((f && f.enemies) || []).map(e => +e.max || 0)); }
  /* 목록(index.json) 고치기: 저장 직전에 저장소의 최신 목록을 읽어 fn(list) 로 고친 뒤 저장.
   * 사이에 다른 PC·탭이 저장했으면(409/422) 다시 읽어 다시 고침 → 남의 줄을 덮어써서 지우지 않음. fn 이 null 을 주면 저장 안 함 */
  function idxUpdate(data, fn, msg) {
    return data.put('index.json', null, msg, cur => { const next = fn(((cur && cur.list) || []).slice()); return next ? JSON.stringify({ v: 1, list: next }) : null; });
  }
  async function saveRemote(sum) {
    const data = D(); if (!data) throw new Error('관리자 로그인 필요');
    await data.put(`fights/${sum.month}/${sum.id}.json`, JSON.stringify(sum), '전투 기록: ' + sum.title);
    const row = rowOf(sum);
    await idxUpdate(data, list => [row].concat(list.filter(x => x.id !== sum.id)).sort((a, b) => b.start - a.start), '전투 목록 갱신');
    // 저장하자마자 공격대 자동 이어 담기 (ACT 오버레이에서도 · 사이트를 안 열어도 바로 카드에 들어감)
    try { const j = await data.getJson('index.json'); const L0 = noField((j && j.list) || []); listCache = null; const L = (await sqLoad(true)) || []; await sqAutoFollow(L, L0); } catch (e) {}
  }

  /* ---------- 연결 ---------- */
  function connect() {
    if (S.ws && (S.ws.readyState === 0 || S.ws.readyState === 1)) return;
    clearTimeout(S.retry); S.status = 'connecting'; emit();
    let ws; try { ws = new WebSocket(WS_URL); } catch (e) { S.status = 'off'; S.msg = '연결 실패: ' + e.message; emit(); return; }
    S.ws = ws;
    ws.onopen = () => { S.status = 'on'; S.msg = 'ACT 연결됨'; ws.send(JSON.stringify({ call: 'subscribe', events: ['LogLine', 'ChangeZone', 'ChangePrimaryPlayer'] })); ws.send(JSON.stringify({ call: 'getCombatants', rseq: 1 })); emit(); };
    ws.onmessage = ev => {
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      S.msgs = (S.msgs || 0) + 1; const ty = m.type || (m.rseq != null ? '응답' : '?'); S.types = S.types || {}; S.types[ty] = (S.types[ty] || 0) + 1;
      if (m.type === 'LogLine' && m.line) feed(m.line);
      else if (m.type === 'ChangePrimaryPlayer') { S.me = m.charName; S.meId = (m.charID != null) ? Number(m.charID).toString(16).toUpperCase() : S.meId; emit(); }
      else if (m.type === 'ChangeZone') { S.zone = { id: m.zoneID, name: m.zoneName || S.zone.name }; emit(); }
      else if (m.rseq === 1 && m.combatants) m.combatants.forEach(c => { const id = Number(c.ID).toString(16).toUpperCase(); S.actors.set(id, { name: c.Name, job: JOB[c.Job] || '', owner: c.OwnerID ? Number(c.OwnerID).toString(16).toUpperCase() : '0' }); });
    };
    ws.onclose = () => { S.ws = null; if (S.status !== 'stopped') { S.status = 'off'; S.msg = S.msg && S.status === 'on' ? S.msg : 'ACT에 연결 안 됨 · 10초 뒤 다시 시도'; S.retry = setTimeout(connect, 10000); } emit(); };
    ws.onerror = () => { S.msg = 'ACT에 연결 안 됨 — ACT ▸ OverlayPlugin ▸ WSServer 가 Running 인지, 크롬 주소창 왼쪽 사이트 설정에서 「로컬 네트워크 액세스」가 허용인지 확인'; };
  }
  /* ---------- ACT 오버레이로 열렸을 때: OverlayPlugin 이 주는 이벤트를 그대로 받음 (크롬·웹소켓 필요 없음) ---------- */
  function useOverlay() {
    if (!window.addOverlayListener || S.overlay) return false;
    S.overlay = true; S.status = 'on'; S.msg = 'ACT 오버레이로 연결됨';
    window.addOverlayListener('LogLine', e => { S.msgs = (S.msgs || 0) + 1; if (e && e.line) feed(e.line); });
    window.addOverlayListener('ChangePrimaryPlayer', e => { S.me = e.charName; if (e.charID != null) S.meId = Number(e.charID).toString(16).toUpperCase(); emit(); });
    window.addOverlayListener('ChangeZone', e => { S.zone = { id: e.zoneID, name: e.zoneName || S.zone.name }; emit(); });
    if (window.startOverlayEvents) window.startOverlayEvents();
    if (window.callOverlayHandler) window.callOverlayHandler({ call: 'getCombatants' }).then(r => (r && r.combatants || []).forEach(c => { const id = Number(c.ID).toString(16).toUpperCase(); S.actors.set(id, { name: c.Name, job: JOB[c.Job] || '', owner: c.OwnerID ? Number(c.OwnerID).toString(16).toUpperCase() : '0', maxHp: c.MaxHP || 0 }); })).catch(() => {});
    emit(); return true;
  }
  /* ---------- 지난 로그 파일(FFXIVLogs/Network_….log) 가져오기 ----------
   * 한 줄씩 읽어서 실시간과 같은 해석기에 넣고, 전투마다 요약을 모았다가 저장소에 한 번에 저장(이미 있는 전투는 건너뜀) */
  const KEEP = new Set(['01', '02', '03', '11', '20', '21', '22', '24', '25', '26', '30', '33', '34', '37', '38', '39', '260', '263', '27', '28', '35']);
  async function importLog(file, prog, force, dbg, opt) {
    opt = opt || {}; let stop = false; // opt.at = 이 판(시작 시각)만: 그 시간대만 읽고 그 판 하나만 저장
    // 진단 자료: 마지막 전투의 피해·회복·효과·보호막(37) 줄을 데이터 저장소 debug/ 에 저장 (해석기 맞추기용)
    const DBG = new Set(['01', '03', '21', '22', '24', '26', '30', '37', '38', '39']); let dbuf = [], dF = null, dLast = null, dId = null, dCnt = 0;
    if (S.fight) endFight(S.fight.last, 'import');
    const keep = { fight: S.fight, zone: S.zone, inst: S.inst, me: S.me, meId: S.meId };
    S.batch = []; S.fight = null;
    const rd = file.stream().pipeThrough(new TextDecoderStream()).getReader();
    let buf = '', n = 0, read = 0; const total = file.size || 1;
    const line = raw => {
      const i = raw.indexOf('|'); if (i < 1) return; const ty = raw.slice(0, i);
      if (dbg && DBG.has(ty)) { if (S.fight !== dF) { if (dF && S.batch && S.batch.length > dCnt) { if (!dLast || dbuf.length > dLast.length) { dLast = dbuf; dId = S.batch[S.batch.length - 1]; } dCnt = S.batch.length; } dF = S.fight; dbuf = []; } if (S.fight && dbuf.length < 20000) dbuf.push(raw); }
      if (!KEEP.has(ty)) return;
      const L = raw.split('|'), t = tms(L[1]);
      if (opt.at) { if (t > opt.at + (opt.dur || 0) + 90000) { stop = true; return; } if (t < opt.at - 180000 && !/^(01|02|03|11)$/.test(ty)) return; }
      const F = S.fight; // 로그 시각 기준으로 쉼·끝 판정
      if (F && F.pause && t - F.pause > 30000) endFight(F.pause, 'combat');
      else if (S.fight && !S.fight.pause && t - S.fight.last > 25000) endFight(S.fight.last, 'idle');
      S._imp = true; try { feed(L); } finally { S._imp = false; } n++;
    };
    try {
      for (;;) {
        const { done, value } = await rd.read(); if (done || stop) break;
        read += value.length; buf += value;
        const parts = buf.split('\n'); buf = parts.pop(); // 줄 단위로 한 번에 (빠름)
        for (const ln of parts) { line(ln.endsWith('\r') ? ln.slice(0, -1) : ln); if (stop) break; }
        if (stop) break;
        if (prog) prog(`읽는 중 ${Math.min(99, Math.round(read / total * 100))}% · 전투 ${S.batch.length}개`);
        await new Promise(r => setTimeout(r, 0));
      }
      if (buf && !stop) line(buf);
      if (S.fight) endFight(S.fight.last, 'import');
    } finally { }
    if (dbg && dF && S.batch && S.batch.length > dCnt && (!dLast || dbuf.length > dLast.length)) { dLast = dbuf; dId = S.batch[S.batch.length - 1]; }
    const found = S.batch; S.batch = null; Object.assign(S, keep);
    const LQ = S.liveQ || []; S.liveQ = null; LQ.forEach(x => feed(typeof x === 'string' ? x.split('|') : x)); // 가져오는 동안 쌓인 실시간 줄 처리
    // 저장: 이미 있는 전투는 건너뜀
    const data = D(); if (!data) throw new Error('관리자 로그인 필요');
    const cur = await data.getJson('index.json').catch(() => null), list = (cur && cur.list) || [], have = new Set(list.map(r => r.id));
    if (opt.at) { found.splice(0, found.length, ...found.filter(x => Math.abs(x.start - opt.at) < 15000)); force = true; }
    const fresh = force ? found : found.filter(x => !have.has(x.id)); // 덮어쓰기면 이미 있는 판도 새 해석으로 다시 저장
    // 하나씩 저장(사이사이 잠깐 쉼). 중간에 실패해도 저장된 것까지는 목록에 넣음
    const ok = []; let fail = null, done = 0;
    // 목록(index.json)은 15개마다 + 끝날 때 갱신 → 가져오는 중에도 화면에 바로 보임
    const flush = async () => {
      const add = ok.slice(done); if (!add.length) return;
      if (prog) prog('전투 목록 갱신 중');
      const ids = new Set(add.map(f => f.id)), rows = add.map(rowOf);
      await idxUpdate(data, L2 => rows.concat(L2.filter(x => !ids.has(x.id))).sort((a, b) => b.start - a.start), `지난 로그 가져오기: 전투 ${add.length}개`);
      done = ok.length; listCache = null; refreshViews();
    };
    for (let i = 0; i < fresh.length; i++) {
      if (prog) prog(`저장 중 ${i + 1} / ${fresh.length}`);
      try { await data.put(`fights/${fresh[i].month}/${fresh[i].id}.json`, JSON.stringify(fresh[i]), '지난 로그 가져오기: ' + fresh[i].title); ok.push(fresh[i]); }
      catch (e) { fail = e; break; }
      if (ok.length - done >= 15) await flush().catch(() => {});
      await new Promise(r => setTimeout(r, 350));
    }
    await flush();
    if (dbg && dLast && dLast.length && found.length) {
      const last = dId || found[found.length - 1]; // 가장 긴 전투(보통 보스전)
      try { await data.put(`debug/${last.id}.log`, dLast.join('\n'), '진단 자료: ' + last.title); if (prog) prog('진단 자료 저장함'); } catch (e) {}
    }
    if (force && ok.length) { // 다시 해석한 판: 이 PC에 남은 예전 계산(점수·비교·로컬 사본)은 지움
      const ids = new Set(ok.map(x => x.id));
      lsSet(LOCAL_KEY, lsGet(LOCAL_KEY, []).filter(x => !ids.has(x.id)));
      ['jamkeon.act.cmp4', 'jamkeon.act.scores'].forEach(k => { const c = lsGet(k, {}); ids.forEach(id => delete c[id]); lsSet(k, c); });
    }
    if (fail) throw new Error(`${fail.message} · ${ok.length}개는 저장됨, 같은 파일 다시 올리면 나머지 이어서 저장`);
    const dd = t => { const d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate(); };
    return { lines: n, found: found.length, saved: ok.length, skipped: found.length - fresh.length, range: found.length ? `${dd(found[0].start)}~${dd(found[found.length - 1].start)}` : '' };
  }
  function stop() { S.status = 'stopped'; clearTimeout(S.retry); if (S.ws) try { S.ws.close(); } catch (e) {} S.ws = null; emit(); }

  // 이 PC를 "게임 PC"로 정해 두면 페이지를 열 때마다 자동 연결
  const onLoad = () => { if (window.JAM_OVERLAY) { if (!useOverlay()) setTimeout(useOverlay, 800); return; } if (lsGet(AUTO_KEY, false)) setTimeout(connect, 1500); };
  if (document.readyState === 'complete') setTimeout(onLoad, 0); else addEventListener('load', onLoad);

  /* ---------- 화면 ---------- */
  const mmss = ms => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const num = n => n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(n);
  let host = null, view = 'list', curSum = null, listCache = null, backTo = null, modeNext = null;
  S.listeners.add(() => { if (host && host.isConnected && view === 'list') drawTop(); });
  setInterval(() => { if (host && host.isConnected && view === 'list' && (S.fight || S.status === 'on')) drawTop(); }, 1000);

  function render(el) { host = el; view = 'list'; drawList(); }
  function drawTop() {
    const box = host && host.querySelector('.lv-top'); if (!box) return;
    const st = { on: ['연결됨', '#2e9e55'], connecting: ['연결 중…', '#c26a12'], off: ['연결 안 됨', '#c0392b'], stopped: ['꺼짐', '#6f6c78'] }[S.status] || ['?', '#888'];
    const F = S.fight, auto = lsGet(AUTO_KEY, false);
    box.innerHTML = `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <span style="display:inline-flex;align-items:center;gap:6px;font-weight:800"><i style="width:10px;height:10px;border-radius:50%;background:${st[1]};display:inline-block"></i>ACT ${st[0]}</span>
        ${S.status === 'on' || S.status === 'connecting' ? '<button type="button" class="dbtn lv-stop">연결 끊기</button>' : '<button type="button" class="dbtn lv-go">연결하기</button>'}
        <label style="font-size:13px;display:inline-flex;align-items:center;gap:6px;white-space:nowrap"><input type="checkbox" class="lv-auto" style="width:auto;margin:0" ${auto ? 'checked' : ''}>이 PC는 게임 PC (열 때마다 자동 연결)</label>
      </div>
      <p class="hint">${esc(S.msg || '게임 PC에서 ACT ▸ Plugins ▸ OverlayPlugin.dll ▸ WSServer 를 127.0.0.1 · 10501 · SSL 끔으로 Start 한 뒤 연결하기. 크롬이 「이 기기의 다른 앱·서비스에 접근」을 물으면 허용.')}</p>
      <p class="hint">${S.me ? `캐릭터: <b>${esc(S.me)}</b> · ` : ''}${S.zone.name ? `지역: <b>${esc(S.zone.name)}</b> · ` : ''}받은 로그 ${S.seen}줄${S.msgs ? ` · 받은 메시지 ${S.msgs}개(${Object.entries(S.types || {}).map(([k, v]) => k + ' ' + v).join(', ')})` : ''}${F ? ` · <b style="color:#c0392b">전투 중 ${mmss(Date.now() - F.start)}</b>` : ''}</p>${(S.skips || []).length ? `<p class="hint" style="color:#b0602a">저장 안 한 전투: ${S.skips.map(x => `${new Date(x.t).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })} ${esc(x.zone || '')} (${esc(x.why)})`).join(' · ')}</p>` : ''}${S.lastSaved ? `<p class="hint">마지막 저장: <b>${esc(S.lastSaved.title || '')}</b> · ${new Date(S.lastSaved.start).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })}</p>` : ''}`;
    const q = s => box.querySelector(s);
    q('.lv-go') && q('.lv-go').addEventListener('click', () => { S.status = 'off'; connect(); });
    q('.lv-stop') && q('.lv-stop').addEventListener('click', stop);
    q('.lv-auto').addEventListener('change', e => { lsSet(AUTO_KEY, e.target.checked); if (e.target.checked && S.status !== 'on') connect(); });
  }
  async function drawList() {
    view = 'list';
    const OV = location.origin + location.pathname.replace(/[^/]*$/, '') + 'overlay.html';
    host.innerHTML = `<div class="lv-top"></div>
      <details ${S.impMsg ? 'open' : ''} style="margin:14px 0 0;border:1px solid var(--line,#dddbe2);border-radius:14px;padding:10px 14px;background:var(--card,#fff)"><summary style="cursor:pointer;font-weight:800">ACT 안에 넣어서 자동 기록 (크롬 없이) · 공략 가이드 오버레이 · 지난 로그 파일 올리기</summary>
        <p style="margin:10px 0 4px;font-weight:800">① ACT 오버레이로 자동 기록</p>
        <ol class="hint" style="margin:0;padding-left:18px;line-height:1.8"><li>ACT ▸ Plugins ▸ OverlayPlugin.dll ▸ 왼쪽 아래 <b>추가(New)</b></li><li>이름은 아무거나(예: 회초리), 프리셋 <b>Custom</b>, 종류 <b>MiniParse</b> → 확인</li><li>만든 오버레이 ▸ General ▸ <b>URL</b>에 아래 주소 붙여 넣기 → Reload</li><li>오버레이 창에서 <b>관리자 로그인</b> 한 번 (비밀번호) — 그다음부터 ACT만 켜 두면 전투마다 자동 저장</li></ol>
        <div style="display:flex;gap:6px;margin:8px 0"><input readonly value="${OV}" style="flex:1;font:12.5px ui-monospace,monospace;padding:7px 9px;border-radius:9px;border:1px solid var(--line,#dddbe2)"><button type="button" class="dbtn lv-ovc">복사</button></div>
        <p style="margin:14px 0 4px;font-weight:800">③ 공략 가이드 오버레이 (전투 중 공략 카드 띄우기)</p>
        <p class="hint" style="margin:0">위 ①과 같은 방법으로 오버레이를 하나 더 만들고 이 주소를 넣으면, 보스가 기술을 시전할 때마다 공략일지의 그 기믹 카드(그림 · 내 롤 할 일 · 다음 기믹)가 떠요. 로그인 필요 없음.</p>
        <div style="display:flex;gap:6px;margin:8px 0"><input readonly class="lv-gurl" value="${OV.replace(/overlay\.html$/, 'guide.html')}" style="flex:1;font:12.5px ui-monospace,monospace;padding:7px 9px;border-radius:9px;border:1px solid var(--line,#dddbe2)"><button type="button" class="dbtn lv-guc">복사</button></div>
        <p style="margin:14px 0 4px;font-weight:800">② 지난 로그 파일 올리기 (예전 전투 복구) <span class="hint" style="font-weight:600">· 해석기 ${PARSER_V}</span></p>
        <p class="hint" style="margin:0">ACT 폴더(보통 <code>%APPDATA%\\Advanced Combat Tracker\\FFXIVLogs</code>)의 <code>Network_….log</code> 파일을 고르면 새 해석기로 다시 읽어서 전투를 저장함. 이미 있는 전투는 건너뜀. 큰 파일은 몇 분 걸릴 수 있음.</p>
        <div style="display:flex;gap:8px;align-items:center;margin-top:8px"><label class="dbtn" style="cursor:pointer">파일 고르기<input type="file" class="lv-file" accept=".log,.txt" multiple hidden></label><label class="hint" style="display:inline-flex;gap:4px;align-items:center"><input type="checkbox" class="lv-force" style="width:auto;margin:0">이미 있는 전투도 새 해석으로 덮어쓰기</label><label class="hint" style="display:inline-flex;gap:4px;align-items:center" title="파일의 마지막 전투 원본 줄 일부를 비공개 데이터 저장소에 저장 (해석기 고칠 때 씀)"><input type="checkbox" class="lv-dbg" style="width:auto;margin:0">진단 자료도 저장</label><span class="hint lv-imp" style="font-weight:700">${esc(S.impMsg || '')}</span></div></details>
      <h3 style="margin:18px 0 6px">실시간 기록 <small class="hint">어느 PC에서든 관리자 로그인이면 보임</small></h3><div class="lv-list"><p class="hint">불러오는 중…</p></div>`;
    drawTop();
    host.querySelector('.lv-guc').addEventListener('click', e => { const i = host.querySelector('.lv-gurl'); (navigator.clipboard ? navigator.clipboard.writeText(i.value) : Promise.reject()).then(() => { e.target.textContent = '복사됨'; }).catch(() => { i.select(); document.execCommand('copy'); e.target.textContent = '복사됨'; }); });
    host.querySelector('.lv-ovc').addEventListener('click', e => { const i = host.querySelector('input[readonly]'); (navigator.clipboard ? navigator.clipboard.writeText(i.value) : Promise.reject()).then(() => { e.target.textContent = '복사됨'; }).catch(() => { i.select(); document.execCommand('copy'); e.target.textContent = '복사됨'; }); });
    host.querySelector('.lv-file').addEventListener('change', async e => {
      const files = [...e.target.files]; if (!files.length) return;
      const say = (t2, done) => { S.impMsg = t2; S.importing = !done; const o = host && host.querySelector('.lv-imp'); if (o) { o.textContent = t2; const d = o.closest('details'); if (d) d.open = true; } }, out = { set textContent(v) { say(v, /^끝|^실패/.test(v)); } };
      let tot = { found: 0, saved: 0, skipped: 0 }, rg = [];
      try { for (const [i, f] of files.entries()) { const r = await importLog(f, m => { out.textContent = `${i + 1}/${files.length} ${f.name} · ${m}`; }, !!(host.querySelector('.lv-force') || {}).checked, !!(host.querySelector('.lv-dbg') || {}).checked); tot.found += r.found; tot.saved += r.saved; tot.skipped += r.skipped; if (r.range) rg.push(r.range); }
        const msg = `✅ 끝: 전투 ${tot.found}개 찾음 · 새로 저장 ${tot.saved}개 · 이미 있음 ${tot.skipped}개${rg.length ? ` · 날짜 ${rg.join(', ')}` : ''} · 해석기 ${PARSER_V}`; S.importing = false; await drawList(); say(msg, true); }
      catch (err) { say('❌ 실패: ' + err.message, true); }
    });
    const box = host.querySelector('.lv-list');
    let list = [];
    try { const data = D(); if (!data) throw new Error('관리자 로그인 필요'); const j = await data.getJson('index.json'); list = noField((j && j.list) || []); }
    catch (e) { box.innerHTML = `<p class="hint" style="color:#c0392b">저장소에서 목록을 못 읽음: ${esc(e.message)} · 이 PC에 남은 기록만 표시</p>`; list = noField(lsGet(LOCAL_KEY, []).map(s => ({ id: s.id, start: s.start, dur: s.dur, zone: s.zone && s.zone.name, boss: s.boss, bossPct: s.bossPct, result: s.result, month: s.month, local: 1 }))); }
    if (!list.length) { box.insertAdjacentHTML('beforeend', '<p class="hint">아직 기록 없음. 게임 PC에서 연결한 뒤 전투를 하면 끝날 때마다 여기에 쌓임.</p>'); return; }
    box.innerHTML += list.slice(0, 200).map(r => `<button type="button" class="lv-row" data-id="${esc(r.id)}" data-m="${esc(r.month)}" style="display:flex;width:100%;gap:12px;align-items:center;text-align:left;border:none;background:var(--card,#ececef);border-radius:12px;padding:10px 14px;margin:6px 0;cursor:pointer">
        <span style="font-weight:800;min-width:46px;color:${r.result === 'kill' ? '#2e9e55' : '#c0392b'}">${r.result === 'kill' ? clearOf(r.rows ? r.rows.reduce((a, x) => a + (x.deaths || 0), 0) : r.deaths, sizeOf(r)) : (r.bossPct != null ? r.bossPct + '%' : '전멸')}</span>
        <span style="flex:1;min-width:0"><b>${esc(r.zone || '')}</b> ${esc(r.boss || '')}<br><small class="hint">${new Date(r.start).toLocaleString('ko-KR')} · ${mmss(r.dur)}${r.me ? ' · ' + esc(JOB_KO[r.me] || r.me) : ''}</small></span></button>`).join('');
    box.querySelectorAll('.lv-row').forEach(b => b.addEventListener('click', () => openFight(b.dataset.id, b.dataset.m)));
  }
  async function getSum(id, month) {
    const s = lsGet(LOCAL_KEY, []).find(x => x.id === id) || await getFight(id, month);
    try { await wmFill(s); } catch (e) {}
    return window.JamUnk ? window.JamUnk.fix(s) : s;
  }
  // 예전 기록: 바닥 징은 깐 트라이에만 찍혀 있음 → 같은 입장(zin)의 앞 트라이에 깔린 징을 0초에 이어 붙임
  const WMZ = new Map();
  async function wmFill(s) {
    if (!s || s._wmF || !s.zin) return; s._wmF = 1;
    if ((s.wm || []).some(m => m[0] <= 1500 && m[2] != null)) return;
    let st = WMZ.get(s.zin + ':' + s.start);
    if (!st) {
      let rows = []; try { rows = (await list()) || []; } catch (e) { rows = []; }
      let prev = rows.filter(r => r.zin === s.zin && r.start < s.start).sort((a, b) => b.start - a.start).slice(0, 25);
      // 방문자: 전체 목록이 없으니 공격대에 공개된 같은 지역 · 같은 날(4시간 안) 앞 트라이에서 찾음
      if (!prev.length) { try { const zn = s.zone && s.zone.name, SQ = (await sqLoad()) || []; prev = SQ.filter(g => g.zone === zn).flatMap(g => (g.ids || []).map(x => ({ id: x.id, month: x.m, start: x.start }))).filter(r => r.start < s.start && s.start - r.start < 4 * 3600e3).sort((a, b) => b.start - a.start).slice(0, 25); } catch (e) {} }
      st = {};
      for (const r of prev) {
        let p = null; try { p = lsGet(LOCAL_KEY, []).find(x => x.id === r.id) || await getFight(r.id, r.month); } catch (e) { p = null; }
        if (!p || !(p.wm || []).length) continue;
        p.wm.forEach(m => { st[m[1]] = m[2] == null ? null : [m[2], m[3]]; }); break;
      }
      WMZ.set(s.zin + ':' + s.start, st);
    }
    const seed = Object.keys(st).filter(k => st[k]).map(k => [0, k, st[k][0], st[k][1]]);
    if (seed.length) s.wm = seed.concat(s.wm || []);
  }
  // 전투 파일: 이 PC → 비공개 저장소(관리자) → 방문자는 공격대에 담겨 공개된 암호문
  async function getFight(id, month) {
    const data = D(); if (data) return data.getJson(`fights/${month}/${id}.json`);
    const au = AU(), V = window.JamVisitor;
    if (au && V) { // 계정 모드: 내 공대 열쇠로 그 공대 암호문만 (주인은 옮기기 전 예전 파일도)
      if (!SQF.has(id)) { try { await sqLoad(true); } catch (e) {} }
      const g = SQF.get(id), K = au.squadKeys() || {};
      if (g && K[g]) { const f = await V.readEncWith(SQ2F(g, id), K[g]).catch(() => null); if (f) return f; }
      if (au.legacyKey() && V.has()) { const f = await V.readEnc(`squad-f-${id}.enc`).catch(() => null); if (f) return f; }
      throw new Error('내 공대에 공개된 기록이 아니에요');
    }
    if (V && V.has()) { const f = await V.readEnc(`squad-f-${id}.enc`); if (f) return f; throw new Error('공격대에 공개된 기록이 아님'); }
    throw new Error('관리자 로그인 필요');
  }
  async function openFight(id, month, who) {
    view = 'fight';
    { const au = AU(); if (au) { const g = SQF.get(id) || (S.tries && S.tries.sq ? String(S.tries.sq).split('|')[0] : null); au.setCtx(g || null); if (!au.seeAll()) who = au.myName(); } } // 어느 공대 판인지 모르면 가장 좁은 범위로 // 점수를 못 보는 공대원: 늘 내 캐릭터 기준
    host.innerHTML = '<p class="hint">불러오는 중…</p>';
    let s = lsGet(LOCAL_KEY, []).find(x => x.id === id);
    if (!s) { try { s = await getFight(id, month); } catch (e) { host.innerHTML = `<p class="hint" style="color:#c0392b">못 읽음: ${esc(e.message)}</p>`; return; } }
    try { await wmFill(s); } catch (e) {} // 바닥 징: 앞 트라이에 깐 징 이어 붙이기
    if (window.JamUnk) await window.JamUnk.fix(s); // 「Unknown_번호」 기술 이름 → 게임 데이터 이름
    curSum = s;
    if (!PTM.size) { try { await fillZin(); } catch (e) {} }
    const cmpSquad = () => { const T = S.tries; const L = T && T.list ? T.list.filter(x => isSq(x)) : [];
      if (L.length < 2) { (window.JamUI ? window.JamUI.alert : alert)('공격대에 담긴 트라이가 2개 이상이어야 비교할 수 있어요.' + (D() ? '\n「공격대」 탭 → 「＋ 전투 추가」로 담아 주세요.' : '\n트라이는 관리자가 공격대에 담아요. 담긴 뒤 다시 열어 주세요.')); return; }
      const so = L.some(x => x.id === id) && !L.some(x => x.lab) ? new Set(sortieOf(L, id).list.map(x => x.id)) : null; const L2 = so && so.size >= 2 ? L.filter(x => so.has(x.id)) : L;
      const P = L2.sort((a, b) => a.start - b.start).map(x => ({ id: x.id, month: x.m, start: x.start, dur: x.dur, result: x.kill ? 'kill' : 'wipe', bossPct: x.pct, deaths: x.deaths }));
      document.querySelectorAll('.lv-tr').forEach(n => n.remove()); if (window.JamReview.isOpen && !window.JamReview.isOpen()) window.JamReview.open('logs'); window.JamReview.compareAct(T.zone, P, { id, month, who }); };
    const wantCmp = modeNext === 'cmp'; if (wantCmp) modeNext = 'fb';
    if (window.JamActFight && window.JamFight) { window.JamActFight.open(host, s, { back: backTo || drawList, who, mode: modeNext, reopen: () => openFight(id, month, who), refresh: S.tries && S.tries.sq ? () => refreshTries(id, month, who) : null, cmpSquad: window.JamReview && window.JamReview.compareAct ? cmpSquad : null, ril: rilOf(id), pick: pickOf(id, who) }); backTo = null; modeNext = null; } else drawFight(s);
    drawTries(id, who);
    if (wantCmp && window.JamReview && window.JamReview.compareAct) cmpSquad();
  }
  // 🔄 새 트라이: 저장소에서 목록·공격대 묶음을 다시 읽고(자동 이어 담기 포함) 같은 카드의 트라이 목록을 새로 → 더 새 판이 있으면 그 판으로
  async function refreshTries(id, month, who) {
    const T = S.tries; if (!T || !T.sq) return openFight(id, month, who);
    listCache = null; sqAt = 0; mountSquad._af = 0;
    let L0 = []; try { L0 = await list(); } catch (e) {}
    let L = []; try { L = (await sqLoad(true)) || []; } catch (e) {}
    try { if (await sqAutoFollow(L, L0)) L = (await sqLoad(true)) || []; } catch (e) {}
    try { await fillZin(); } catch (e) {}
    const base = String(T.sq).split('#')[0], es = L.filter(e => ((e.g || '') + '|' + e.zone) === base);
    if (es.length) {
      const { ids, R } = sqReels(es); let ids2 = ids;
      if (String(T.sq).includes('#')) { const t0 = Math.min(...T.list.map(x => x.start || Infinity)); if (isFinite(t0)) ids2 = ids.filter(x => (x.start || 0) >= t0); } // 바뀐 멤버 카드면 그 뒤 판만
      if (ids2.length) { const R2 = []; let pv = null; ids2.slice().reverse().forEach(x => { if (newReel(pv, x)) R2.push([]); R2[R2.length - 1].push(x); pv = x; });
        const d0 = R2[0][0].start ? dayOf(R2[0][0].start) : '', d1 = R2[R2.length - 1][0].start ? dayOf(R2[R2.length - 1][0].start) : '';
        S.tries = Object.assign({}, T, { list: ids2, sqDay: d0 === d1 ? d0 : `${d0} ~ ${d1}`, sqRange: `${R2.length}릴 · ${ids2.length}트` });
        const top = ids2[0], wasTop = T.list[0] && T.list[0].id === id;
        if (top && top.id !== id && wasTop && (top.start || 0) > ((T.list[0] || {}).start || 0)) { S.tries._rk = ids2; S.tries.ril = R2.length >= 2 ? R2.length - 1 : null; document.querySelectorAll('.lv-tr').forEach(n => n.remove()); return openFight(top.id, top.m, who); }
        return { n: ids2.length - T.list.length, top }; } }
    return { n: 0 };
  }
  // 전투 화면 위 「릴 · 트라이 고르기」 줄: 같은 묶음(공격대 카드면 그 던전 전체)을 릴로 나눠서 · 오래된 것부터
  function pickOf(id, who) {
    const T = S.tries; if (!T || !T.list || T.list.length < 2 || !T.list.some(x => x.id === id) || T.list.some(x => x.lab)) return null;
    // 위쪽 칩 = 공략 N일차(4시간 넘게 쉬면 다음 일차) · 왼쪽 서랍의 릴 칩은 그대로 릴 단위
    const asc0 = T.list.slice().sort((a, b) => (a.start || 0) - (b.start || 0)), R = [], RR = []; let pv = null;
    asc0.forEach(x => { if (newSortie(pv, x)) R.push([]); R[R.length - 1].push(x); pv = x; }); pv = null;
    asc0.forEach(x => { if (newReel(pv, x)) RR.push([]); RR[RR.length - 1].push(x); pv = x; });
    const back = backTo;
    return { cur: id, R: R.map((g, gi) => ({ lab: dayLab(gi + 1), day: g[0].start ? (d => `${d.getMonth() + 1}/${d.getDate()} (${'일월화수목금토'[d.getDay()]})`)(new Date(g[0].start)) : '', list: g.map(x => ({ id: x.id, m: x.m, n: x.n, kill: x.kill, pct: x.pct, dur: x.dur, start: x.start })) })), zone: T.zone, sqGn: T.sq ? T.sqGn || '' : '',
      go: (nid, m, mode, who2) => { if (nid === id) return; const ri = RR.findIndex(g => g.some(x => x.id === nid)); if (RR.length >= 2) T.ril = ri; T._rk = T.list; document.querySelectorAll('.lv-tr').forEach(n => n.remove()); backTo = back; modeNext = mode || null; openFight(nid, m, who2 != null ? who2 : who); } };
  }
  // 지금 보는 트라이가 속한 릴(연달아 트라이한 묶음: 앞 트라이 끝나고 3시간 넘게 쉬면 다음 릴)의 트라이들 — 오래된 것부터
  function rilOf(id) {
    const T = S.tries; if (!T || !T.list || !T.list.some(x => x.id === id)) return null;
    if (T.list.some(x => x.lab)) { const asc = T.list.slice().sort((a, b) => (a.start || 0) - (b.start || 0)); return { zone: T.zone, n: 1, of: 1, list: asc.map(x => ({ id: x.id, m: x.m, n: x.n, start: x.start, kill: x.kill, pct: x.pct, dur: x.dur })) }; }
    const O = sortieOf(T.list, id);
    // 같은 일차 안에서 멤버가 바뀌었으면: 지금 보는 트라이와 멤버가 같은 판만 (연달아 이어진 묶음) 모아서 피드백
    let L = O.list, mem = '';
    // 멤버 비교는 이름 묶음으로: 몇 명이 빠진 판(중간에 끊긴 판 · 일부만 기록된 판)은 같은 멤버로 봄 · 모르는 새 사람이 있을 때만 바뀐 것
    const ptSet = x => { const p = x && (x.pt || (x.rows && x.rows[0] && x.rows[0].pt) || PTM.get(x.id) || (curSum && curSum.id === x.id ? ptOf(curSum) : null)); return Array.isArray(p) && p.length ? new Set(p.map(q => String(Array.isArray(q) ? q[0] : q).trim()).filter(Boolean)) : null; };
    const sameMem = (a, b) => !a || !b || [...a].every(n => b.has(n)) || [...b].every(n => a.has(n));
    const cur = L.find(x => x.id === id), ck = ptSet(cur);
    if (ck && L.some(x => !sameMem(ptSet(x), ck))) {
      const i = L.indexOf(cur); let a = i, z = i;
      while (a > 0 && sameMem(ptSet(L[a - 1]), ck)) a--;
      while (z < L.length - 1 && sameMem(ptSet(L[z + 1]), ck)) z++;
      L = L.slice(a, z + 1).map((x, j) => Object.assign({}, x, { n: j + 1 }));
      mem = a > 0 ? ' · 멤버 바뀐 뒤' : ' · 멤버 바뀌기 전';
    }
    const rl = mem ? `${L.length}트` : O.rl, reels = mem ? 1 : O.reels;
    return { zone: T.zone, n: O.gi + 1, of: O.G.length, unit: dayLab(O.gi + 1) + mem, rl, reels, list: L.map(x => ({ id: x.id, m: x.m, n: x.n, rn: mem ? 1 : x.rn, rt: mem ? x.n : x.rt, start: x.start, kill: x.kill, pct: x.pct, dur: x.dur })) };
  }
  // 트라이 목록 서랍(왼쪽): 같은 묶음의 다른 트라이로 바로 이동
  const TR_KEY = 'jamkeon.act.trOpen';
  function drawTries(id, who, keep) {
    const T = S.tries; if (!T || !T.list || !T.list.length || !T.list.some(x => x.id === id)) return;
    const open = !!keep, back = backTo; // 트라이 목록은 늘 접힌 채로 시작 (펼치려면 「트라이 ▶」)
    // 릴 고르기: 앞 트라이 끝나고 3시간 넘게 쉬면 다음 릴. 기본은 지금 보는 트라이의 릴
    const RG = []; if (!T.list.some(x => x.lab)) { let pv = null; T.list.slice().sort((a, b) => (a.start || 0) - (b.start || 0)).forEach(x => { if (newReel(pv, x)) RG.push([]); RG[RG.length - 1].push(x); pv = x; }); }
    const curR = RG.findIndex(g => g.some(x => x.id === id));
    if (T._rk !== T.list) { T._rk = T.list; T.ril = null; }
    let rsel = RG.length >= 2 ? (T.ril != null ? T.ril : curR) : -1; if (rsel >= RG.length) rsel = curR;
    let LIST = rsel >= 0 ? T.list.filter(x => RG[rsel].includes(x)) : T.list;
    // 던전·연합 레이드: 보스(네임드)별로 골라 보기 · 기본은 지금 보는 보스
    const BN = []; T.list.forEach(x => { if (x.lab && x.boss && !BN.includes(x.boss)) BN.push(x.boss); });
    if (T._bk !== T.list) { T._bk = T.list; T.bsel = undefined; }
    const curB = (T.list.find(x => x.id === id) || {}).boss || '';
    let bsel = BN.length >= 2 ? (T.bsel !== undefined ? T.bsel : curB) : ''; if (bsel && !BN.includes(bsel)) bsel = '';
    if (bsel) LIST = LIST.filter(x => x.boss === bsel);
    const w = document.createElement('div'); w.className = 'lv-tr';
    w.style.cssText = 'position:fixed;left:0;top:50%;transform:translateY(-50%);z-index:60;display:flex;align-items:center;max-height:80vh;pointer-events:none;transition:transform .32s cubic-bezier(.22,.8,.3,1)';
    // 트라이 줄 = 보스 체력바: 많이 깎을수록 게이지가 길어지고 빨강 → 주황 → 노랑 → 초록 (클리어는 꽉 찬 초록)
    const hpCol = d => d >= 1 ? '#1f9d55' : d >= .8 ? '#5cb85c' : d >= .6 ? '#c9b400' : d >= .4 ? '#e88a1a' : '#d6113f';
    const hpBg = x => { const d = x.kill ? 1 : x.pct != null ? Math.max(0, Math.min(1, 1 - x.pct / 100)) : 0, c = hpCol(d), w = (d * 100).toFixed(1);
      // 바 안에서 왼쪽 빨강 → 그 트라이 진도의 색까지 색이 이어서 바뀜 (진도 0~d 구간의 색을 바 길이에 꽉 채워 펼침) · 연하기는 예전처럼 옅게
      const PAL = [[0, 235, 20, 80], [.22, 250, 110, 20], [.42, 245, 190, 0], [.62, 150, 205, 20], [1, 20, 175, 95]], at = q => { let i = 0; while (i < PAL.length - 2 && q > PAL[i + 1][0]) i++; const A = PAL[i], B = PAL[i + 1], f = Math.max(0, Math.min(1, (q - A[0]) / (B[0] - A[0]))); return [1, 2, 3].map(j => Math.round(A[j] + (B[j] - A[j]) * f)); };
      const N = 7, st = []; for (let i = 0; i <= N; i++) { const q = d * i / N, c2 = at(q), al = (.17 + .05 * (i / N)).toFixed(3); st.push(`rgba(${c2.join(',')},${al}) ${(d * 100 * i / N).toFixed(1)}%`); }
      return `linear-gradient(90deg,${st.join(',')},transparent ${w}%)`; };
    const pct = x => x.kill ? '<b style="color:#1f9d55">클리어</b>' : x.pct != null ? `<b style="color:${hpCol(1 - x.pct / 100)}">${Math.round(x.pct * 10) / 10}%</b>` : '';
    w.innerHTML = `<div class="tr-p" style="pointer-events:auto;transition:opacity .25s;${open ? '' : 'opacity:0;'}background:var(--card,#fff);border:1px solid var(--line,#dddbe2);border-left:0;border-radius:0 14px 14px 0;box-shadow:0 10px 30px -12px rgba(0,0,0,.35);max-height:80vh;overflow:auto;width:178px;padding:8px 6px">
      <div style="font-size:12px;font-weight:800;color:var(--sub,#6f6c78);padding:2px 6px 6px">${esc(T.zone || '')} · ${LIST.length}트${rsel >= 0 ? ` <span style="font-weight:600">(${new Date(RG[rsel][0].start).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })})</span>` : ''}</div>
      ${RG.length >= 2 ? (() => { const L = (i => i < 0 ? `모든 릴 · ${T.list.length}트` : `${i + 1}릴 · ${new Date(RG[i][0].start).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric', weekday: 'short' })} · ${RG[i].length}트`); return `<div class="tr-ril" style="position:relative;margin:0 2px 6px"><button type="button" class="tr-rb" aria-haspopup="listbox" aria-expanded="false" style="display:flex;align-items:center;gap:6px;width:100%;height:32px;box-sizing:border-box;border:0;border-radius:10px;padding:0 10px 0 11px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;background:#221d3d;color:#fff;white-space:nowrap;box-shadow:0 4px 12px -6px rgba(34,29,61,.6)"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;text-align:left">${L(rsel)}</span><svg class="tr-rc" width="10" height="6" viewBox="0 0 10 6" aria-hidden="true" style="flex:none;transition:transform .2s"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="tr-rl" role="listbox" style="position:absolute;left:0;right:0;top:36px;z-index:5;display:grid;gap:2px;padding:4px;border-radius:12px;background:var(--card,#fff);border:1px solid var(--line,#dddbe2);box-shadow:0 14px 30px -12px rgba(0,0,0,.35);opacity:0;transform:translateY(-4px) scale(.98);transform-origin:top center;pointer-events:none;transition:opacity .16s,transform .16s">${[-1, ...RG.map((g, i) => i)].map(i => `<button type="button" role="option" data-r="${i}" aria-selected="${i === rsel}" style="display:flex;align-items:center;gap:6px;height:30px;box-sizing:border-box;border:0;border-radius:8px;padding:0 9px;font:inherit;font-size:12px;font-weight:${i === rsel ? 800 : 700};cursor:pointer;white-space:nowrap;text-align:left;background:${i === rsel ? 'rgba(34,29,61,.1)' : 'transparent'};color:inherit"><span style="flex:none;width:12px;font-size:11px;color:#6c5ce7">${i === rsel ? '✓' : ''}</span><span style="overflow:hidden;text-overflow:ellipsis">${L(i)}</span></button>`).join('')}</div></div>`; })() : ''}
      ${BN.length >= 2 ? `<div class="tr-boss" style="display:flex;flex-wrap:wrap;gap:4px;margin:0 2px 6px">${['', ...BN].map(b => `<button type="button" data-bs="${esc(b)}" style="border:1px solid ${b === bsel ? '#221d3d' : 'var(--line,#dddbe2)'};background:${b === bsel ? '#221d3d' : 'transparent'};color:${b === bsel ? '#fff' : 'inherit'};border-radius:999px;padding:3px 9px;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${b ? esc(b) : '모든 보스'}</button>`).join('')}</div>` : ''}
      ${window.JamReview && window.JamReview.compareAct && (!BN.length || bsel) && LIST.length >= 2 ? `<button type="button" class="tr-cmp" style="display:block;width:100%;margin:0 0 6px;border:0;border-radius:9px;padding:7px 8px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;background:#2a6fd0;color:#fff;text-align:center">📊 ${bsel ? '이 보스 ' + LIST.length + '번 비교' : '트라이 비교'}</button>` : ''}
      ${LIST.map((x, k) => { const ri = RG.findIndex(g => g.includes(x)), pr = k ? RG.findIndex(g => g.includes(LIST[k - 1])) : -2, g = RG[ri];
        return (ri >= 0 && ri !== pr ? `<div class="tr-rh" style="display:flex;align-items:center;gap:7px;margin:${k ? 12 : 2}px 0 5px;padding:6px 9px;border-radius:9px;background:#221d3d;font-size:12.5px;line-height:1;font-weight:900;color:#fff;white-space:nowrap">🗓 ${ri + 1}릴<span style="font-weight:600;font-size:11px;color:#ffffffb3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0">${new Date(g[0].start).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })} · ${g.length}트</span>${T.sq && D() ? `<button type="button" class="tr-rx" data-rx="${ri}" title="이 릴을 공격대 기록에서 빼기 (조풀 등)" aria-label="${ri + 1}릴 빼기" style="margin-left:auto;flex:none;border:0;border-radius:50%;width:18px;height:18px;padding:0;font:inherit;font-size:14px;line-height:1;font-weight:900;cursor:pointer;background:#ffffff26;color:#fff;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box"><svg width="8" height="2" viewBox="0 0 8 2" aria-hidden="true"><rect width="8" height="2" rx="1" fill="currentColor"/></svg></button>` : ''}</div>` : '') + `<button type="button" data-id="${esc(x.id)}" data-m="${esc(x.m)}" style="display:flex;gap:6px;align-items:center;width:100%;text-align:left;border:0;border-radius:9px;padding:5px 6px;margin:1px 0;font:inherit;font-size:12.5px;cursor:pointer;background:${hpBg(x)};${x.id === id ? 'outline:2px solid #2a6fd0;' : ''}color:var(--ink,#16151a)"><span style="min-width:30px;font-weight:800;${x.lab ? 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' : 'font-variant-numeric:tabular-nums'}">${x.lab ? esc(x.lab) : `<small style="font-size:10.5px;font-weight:700;color:var(--sub,#6f6c78)">#</small>${x.n}`}</span>${pct(x)}<span style="margin-left:auto;color:var(--sub,#6f6c78);font-size:11px">${x.dur ? mmss(x.dur) : ''}</span></button>`; }).join('')}
      ${T.sq ? `<div style="border-top:1px solid var(--line,#dddbe2);margin-top:8px;padding:8px 4px 2px;display:grid;gap:3px;justify-items:start"><span style="display:inline-block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:#221d3d;color:#fff;border-radius:999px;padding:2px 9px;font-size:11px;font-weight:800">⭐ ${esc(T.sqGn || T.sqName || '공격대 기록')}</span>${T.sqDay ? `<span style="white-space:nowrap;font-size:11px;font-weight:700;color:var(--sub,#6f6c78);padding-left:2px">${esc(T.sqDay)} · ${esc(T.sqRange || '')}</span>` : ''}</div>` : ''}</div>
      <button type="button" class="tr-t" style="pointer-events:auto;border:1px solid var(--line,#dddbe2);border-left:0;background:var(--card,#fff);border-radius:0 10px 10px 0;padding:10px 5px;font:inherit;font-size:12px;font-weight:800;cursor:pointer;writing-mode:vertical-rl;box-shadow:0 6px 18px -10px rgba(0,0,0,.35)">${open ? '◀ 접기' : '트라이 ▶'}</button>`;
    let isOpen = open;
    const place = anim => { const p = w.querySelector('.tr-p'); if (!anim) w.style.transition = 'none'; w.style.transform = `translateY(-50%) translateX(${isOpen ? 0 : -p.offsetWidth}px)`; p.style.opacity = isOpen ? '' : '0'; if (!anim) { void w.offsetWidth; w.style.transition = 'transform .32s cubic-bezier(.22,.8,.3,1)'; } };
    w.querySelector('.tr-t').addEventListener('click', () => { isOpen = !isOpen; place(true); lsSet(TR_KEY, isOpen); w.querySelector('.tr-t').textContent = isOpen ? '◀ 접기' : '트라이 ▶'; });
    { const cb = w.querySelector('.tr-cmp'); if (cb) cb.addEventListener('click', () => { let CL = LIST; if (!T.list.some(x => x.lab)) { const ids = new Set(sortieOf(T.list, id).list.map(x => x.id)); CL = T.list.filter(x => ids.has(x.id)); } const P = CL.slice().sort((a, b) => a.start - b.start).map(x => ({ id: x.id, month: x.m, start: x.start, dur: x.dur, result: x.kill ? 'kill' : 'wipe', bossPct: x.pct, deaths: x.deaths })); w.remove(); if (window.JamReview.isOpen && !window.JamReview.isOpen()) window.JamReview.open('logs'); window.JamReview.compareAct(bsel ? `${T.zone} · ${bsel}` : T.zone, P, id ? { id, month: (T.list.find(x => x.id === id) || {}).m, who, all: 1 } : undefined); }); } // 보던 판에서 누르는 「트라이 비교」와 같은 화면(위 메뉴 포함)
    w.querySelectorAll('.tr-p button[data-id]').forEach(b => b.addEventListener('click', () => { if (b.dataset.id === id) return; lsSet(TR_KEY, false); /* 하나 고르면 칸은 접힘 */ backTo = back; openFight(b.dataset.id, b.dataset.m, who); }));
    w.querySelectorAll('.tr-boss [data-bs]').forEach(b => b.addEventListener('click', () => { T.bsel = b.dataset.bs; w.remove(); backTo = back; drawTries(id, who, 1); }));
    w.querySelectorAll('.tr-rx').forEach(b => b.addEventListener('click', async ev => { ev.stopPropagation(); const g = RG[+b.dataset.rx]; if (!g || !g.length) return;
      if (!confirm(`${+b.dataset.rx + 1}릴 (${g.length}트)을 공격대 기록에서 뺄까요?\n조풀처럼 공략 기록이 아닌 판에 써요. 자동 담기에서도 다시 안 담겨요.`)) return;
      b.disabled = true; b.style.opacity = '.4';
      const gone = new Set(g.map(x => x.id)); await sqSave({ xid: [...gone] });
      T.list = T.list.filter(x => !gone.has(x.id)); T.ril = null; w.remove(); backTo = back;
      if (gone.has(id) && T.list.length) { const nx = T.list.slice().sort((a, c) => (c.start || 0) - (a.start || 0))[0]; openFight(nx.id, nx.m, who); } else if (T.list.length) drawTries(id, who, 1); }));
    { const rb = w.querySelector('.tr-rb'), rl = w.querySelector('.tr-rl'); if (rb && rl) {
      const show = on => { rb.setAttribute('aria-expanded', String(on)); rl.style.opacity = on ? '1' : '0'; rl.style.transform = on ? 'none' : 'translateY(-4px) scale(.98)'; rl.style.pointerEvents = on ? 'auto' : 'none'; rb.querySelector('.tr-rc').style.transform = on ? 'rotate(180deg)' : ''; };
      rb.addEventListener('click', ev => { ev.stopPropagation(); show(rb.getAttribute('aria-expanded') !== 'true'); });
      rl.querySelectorAll('[data-r]').forEach(o => { o.addEventListener('mouseenter', () => { if (o.getAttribute('aria-selected') !== 'true') o.style.background = 'rgba(34,29,61,.06)'; }); o.addEventListener('mouseleave', () => { if (o.getAttribute('aria-selected') !== 'true') o.style.background = 'transparent'; });
        o.addEventListener('click', () => { T.ril = +o.dataset.r; w.remove(); backTo = back; drawTries(id, who, 1); }); });
      w.addEventListener('click', ev => { if (!ev.target.closest('.tr-ril')) show(false); });
      rl.addEventListener('keydown', ev => { if (ev.key === 'Escape') { show(false); rb.focus(); } }); } }
    host.appendChild(w); place(false);
    const cur = w.querySelector('.tr-p button[style*="outline"]'); if (cur) cur.scrollIntoView({ block: 'nearest' });
  }
  function drawFight(s) {
    const me = s.players.find(p => p.me) || s.players[0] || {};
    const maxD = Math.max(1, ...s.players.map(p => p.dps));
    // 내 행동 공백: 3초 넘게 아무것도 안 누른 구간
    const gaps = []; let prev = 0; (me.casts || []).forEach(c => { if (c[0] - prev > 3000) gaps.push([prev, c[0]]); prev = c[0]; }); if (s.dur - prev > 3000) gaps.push([prev, s.dur]);
    const idle = gaps.reduce((a, g) => a + g[1] - g[0] - 2500, 0);
    const avoid = (me.taken || []).filter(x => (window.JAM_MECH ? JAM_MECH.soloMiss(s, x) : x.solo)).slice(0, 6);
    host.innerHTML = `<div class="row" style="margin:0 0 10px"><button type="button" class="dbtn lv-back">← 실시간 기록</button></div>
      <h2 class="dtitle" style="margin:0">${esc(s.zone && s.zone.name || '')} <small class="hint">${esc(s.boss || '')}</small></h2>
      <p class="hint">${new Date(s.start).toLocaleString('ko-KR')} · ${mmss(s.dur)} · <b style="color:${s.result === 'kill' ? '#2e9e55' : '#c0392b'}">${s.result === 'kill' ? '클리어' : '전멸' + (s.bossPct != null ? ` (보스 ${s.bossPct}% 남음)` : '')}</b> · ACT 실시간 기록</p>
      <section style="margin-top:14px"><h3 style="margin:0 0 6px">파티</h3><table style="width:100%;border-collapse:collapse;font-size:13.5px">
        <tr style="text-align:left;color:var(--sub,#6f6c78)"><th>이름</th><th>직업</th><th>DPS</th><th></th><th>회복</th><th>사망</th></tr>
        ${s.players.map(p => `<tr style="border-top:1px solid var(--line,#dddbe2)${p.me ? ';font-weight:800' : ''}"><td style="padding:6px 4px">${esc(p.name)}</td><td>${esc(JOB_KO[p.job] || p.job || '-')}</td><td>${num(p.dps)}</td><td style="width:30%"><i style="display:block;height:8px;border-radius:4px;background:${({ T: '#2f6fe4', H: '#2e9e55', D: '#d24545' })[ROLE(p.job)]};width:${p.dps / maxD * 100}%"></i></td><td>${num(p.heal)}</td><td>${p.deaths.length || ''}</td></tr>`).join('')}
      </table></section>
      ${s.deaths.length ? `<section style="margin-top:14px"><h3 style="margin:0 0 6px">사망</h3>${s.deaths.map(d => `<div class="hint" style="font-size:13.5px">${mmss(d.t)} · <b>${esc(d.name)}</b> ← ${esc(d.by || '?')}</div>`).join('')}</section>` : ''}
      <section style="margin-top:14px"><h3 style="margin:0 0 6px">내 기록 (${esc(me.name || '')})</h3>
        <p style="margin:0;font-size:14px">행동이 3초 넘게 비었던 시간: <b>약 ${Math.max(0, Math.round(idle / 1000))}초</b>${(() => { const L = gaps.filter(g => g[1] - g[0] > 6000).slice(0, 6); return L.length ? ' · 긴 공백 ' + L.map(g => mmss(g[0]) + '~' + mmss(g[1])).join(', ') : ''; })()}</p>
        ${avoid.length ? `<p style="margin:8px 0 0;font-size:14px">나 혼자(또는 2명 이하) 맞은 공격: ${avoid.map(x => `<b>${esc(x.n)}</b> ${x.hits}번`).join(' · ')}</p>` : '<p class="hint">혼자 맞은 공격 없음</p>'}
        <p class="hint">받은 피해 상위: ${(me.taken || []).slice(0, 6).map(x => `${esc(x.n)} ${num(x.dmg)}`).join(' · ') || '-'}</p>
      </section>
      <section style="margin-top:14px"><h3 style="margin:0 0 6px">보스 공격 흐름</h3><div class="hint" style="font-size:13px;line-height:1.7">${(s.bossCasts || []).filter(c => c[2] === 'begin').slice(0, 80).map(c => `${mmss(c[0])} ${esc(c[1])}`).join(' · ') || '-'}</div></section>`;
    host.querySelector('.lv-back').addEventListener('click', drawList);
  }

  // 필드(잡몹) 기록은 화면에서 뺌 (예전에 저장된 것 포함)
  const noField = L => L.filter(r => (r.kind || zoneKind(r.zone)) !== '필드').map(r => (r.result !== 'kill' && r.deaths == null && r.bossPct != null && r.bossPct < 10 ? Object.assign({}, r, { result: 'kill' }) : r));
  const ptOf = s2 => (s2.players || []).map(p => [p.name, p.job || '']);
  // 공대원 (내 기록에서 골라 보기). 설정에서 바꿀 수 있게 이 PC에 저장
  const MEM_KEY = 'jamkeon.live.members', WHO_KEY = 'jamkeon.live.who';
  const DEF_MEM = ['키오레', '팔콘', 'Ember', '홀가분', '민돌이', '피토', '김현재'];
  // 명단: 관리자 = 공격대 데이터(squad.json · 방문자 공개본)에 저장된 것 우선 · 그 밖 = 이 PC에서 직접 고친 명단 우선 → 공격대 명단 → 기본값
  const members = () => { const x = sqXGet().mem, m = lsGet(MEM_KEY, null), sq = Array.isArray(x) && x.length ? x.slice() : null, loc = Array.isArray(m) && m.length ? m : null; return (D() ? sq || loc : loc || sq) || DEF_MEM; };
  // 명단 저장: 관리자면 공격대 데이터에도 (모든 PC·방문자가 같은 명단을 봄) · 아니면 이 PC에만 → { shared }
  async function setMembers(arr) {
    const v = [...new Set((arr || []).map(x => String(x).trim()).filter(Boolean))].slice(0, 40);
    lsSet(MEM_KEY, v);
    if (!D()) return { shared: false, ok: true };
    const X = sqXGet(); X.mem = v; lsSet(SQX_KEY, X);
    return { shared: true, ok: await sqSave({ mem: v }) };
  }
  // 예전 목록 줄에 파티 정보가 없으면 전투 파일을 읽어 채우고, 다 채우면 목록 파일도 갱신
  let fillP = null, fillH = null;
  /* 공격대: 「몇월 며칠 극 타이탄 3트~24트」처럼 트라이 묶음을 골라 담아 둠. 기록 저장소 squad.json (관리자) · 못 쓰면 이 PC에만 */
  const SQ_KEY = 'jamkeon.live.squad2', SQG_KEY = 'jamkeon.live.squadGroups', SQP_KEY = 'jamkeon.live.squadPend'; let sqList = null, sqGroups = null, sqAt = 0;
  const SQ_TTL = 60000; // 1분 지나면 저장소에서 다시 읽음 (다른 탭·PC가 담은 묶음도 보이게)
  /* 공격대 데이터에 같이 담는 것: ck = 1:1 과외 숙제 체크 { 칸 이름: [체크한 숙제 key] } · mem = 공대원 명단
   * 저장은 묶음과 같은 길(squad.json → 방문자용 squad-list.enc 암호문) · 이 PC에도 사본(SQX_KEY) */
  const SQX_KEY = 'jamkeon.live.squadX'; let sqX = null;
  /* 계정 모드: 공대마다 다른 열쇠 (auth.js squadKeys · 계정 서버가 내가 속한 공대 열쇠만 줌)
   * 사이트 파일: sq2-<공대id>-list.enc (그 공대 묶음 목록) · sq2-<공대id>-f-<전투id>.enc (전투) · sq2-<공대id>-diary.enc (공대 일지, diary.js)
   * 「공대 없음」 묶음과 숨긴 공대는 사이트에 안 올림 (주인만 관리자 연결로 봄) */
  const AU = () => (window.JamAuth && window.JamAuth.active ? window.JamAuth : null);
  const GID_OK = g => /^[A-Za-z0-9_-]{1,40}$/.test(String(g || ''));
  const SQ2 = g => `sq2-${g}-list.enc`, SQ2F = (g, id) => `sq2-${g}-f-${id}.enc`;
  const SQ2_RE = /^sq2-([A-Za-z0-9_-]+)-(list|diary|f-(.+))\.enc$/, LEG_RE = /^(squad-list\.enc|squad-f-.+\.enc|diary-list\.enc)$/;
  const SQF = new Map(); // 전투 id → 공대 id (내가 받은 공대 목록에서)
  async function sq2Read() {
    const au = AU(), V = window.JamVisitor; if (!au || !V || !V.readEncWith) return null;
    const K = au.squadKeys() || {}, ids = Object.keys(K).filter(GID_OK);
    const got = (await Promise.all(ids.map(g => V.readEncWith(SQ2(g), K[g]).then(j => (j ? [g, j] : null)).catch(() => null)))).filter(Boolean);
    if (!got.length) return null;
    const out = { v: 3, list: [], groups: [], ck: {}, mem: [] };
    got.forEach(([g, j]) => {
      (j.list || []).forEach(e => { const c = Object.assign({}, e, { g }); out.list.push(c); sqIdsOf(c).forEach(x => SQF.set(x.id, g)); });
      const gm = (j.groups || []).find(x => x.id === g); out.groups.push(Object.assign({ id: g, name: (gm && gm.name) || g }, gm && gm.sl ? { sl: gm.sl } : {}));
      Object.assign(out.ck, j.ck || {}); (j.mem || []).forEach(n => { if (!out.mem.includes(n)) out.mem.push(n); });
    });
    out.list.sort((a, b) => (b.k || 0) - (a.k || 0));
    return out;
  }
  /* 공대별 자리(T1·T2·H1·H2·D1~D4): 공대 정보(groups[].sl = { 이름: 'T1' })에 저장 → 다시보기·파티창 칸 이름이 이걸 따름 */
  const SLOTS = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'];
  function slotDlg(gid, gname, cur, save) {
    const inv = {}; Object.entries(cur || {}).forEach(([n, k]) => { inv[k] = n; });
    const names = [...new Set(members().concat(Object.keys(cur || {})))].filter(n => n && n !== '나' && n !== '전체');
    const dl = document.createElement('dialog'); dl.className = 'jsl';
    dl.innerHTML = `<style>dialog.jsl{border:0;border-radius:20px;padding:22px 22px 18px;width:min(380px,92vw);box-shadow:0 20px 60px rgba(30,20,80,.25);font-family:inherit;color:#1f1b2d}dialog.jsl::backdrop{background:rgba(20,16,40,.35);backdrop-filter:blur(4px)}
      dialog.jsl h3{margin:0 0 4px;font-size:17px;font-weight:900}dialog.jsl p{margin:0 0 14px;font-size:12px;color:#7a7690}dialog.jsl .r{display:grid;grid-template-columns:44px 1fr;gap:8px;align-items:center;margin-bottom:7px}
      dialog.jsl .r b{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:26px;padding-top:1.5px;border-radius:8px;font-size:12px;font-weight:900;color:#fff;white-space:nowrap;line-height:26px}dialog.jsl .r input{height:34px;border:1px solid #e3e1ee;border-radius:10px;padding:0 10px;font:inherit;font-size:13px;min-width:0}
      dialog.jsl .bt{display:flex;justify-content:flex-end;gap:8px;margin-top:12px}dialog.jsl .bt button{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:34px;padding:1.5px 16px 0;border-radius:10px;font-size:13px;font-weight:800;white-space:nowrap;line-height:34px}dialog.jsl .bt .c{background:#ecebf4;color:#3b3754}dialog.jsl .bt .o{background:#1f1d2b;color:#fff}</style>
      <h3>${esc(gname)} 자리 정하기</h3><p>캐릭터 이름을 적으면 다시보기와 파티창의 T1 · H1 · D1 이름이 이대로 붙어요. 비운 칸은 직업 순서대로 채워요.</p>
      <datalist id="jsl-n">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      ${SLOTS.map(k => `<div class="r"><b style="background:${k[0] === 'T' ? '#3f6fd0' : k[0] === 'H' ? '#3f9a56' : '#d0484a'}">${k}</b><input data-k="${k}" list="jsl-n" value="${esc(inv[k] || '')}" placeholder="캐릭터 이름" autocomplete="off"></div>`).join('')}
      <div class="bt"><button type="button" class="c">취소</button><button type="button" class="o">저장</button></div>`;
    document.body.appendChild(dl); dl.showModal();
    const close = () => { dl.close(); dl.remove(); };
    dl.querySelector('.c').addEventListener('click', close); dl.addEventListener('cancel', close);
    dl.querySelector('.o').addEventListener('click', () => { const sl = {}; dl.querySelectorAll('input[data-k]').forEach(i => { const n = i.value.trim().slice(0, 30); if (n) sl[n] = i.dataset.k; }); close(); save(sl); });
  }
  // 이 파티 이름들과 가장 많이 겹치는 공대의 자리표 (3명 이상 겹칠 때만)
  function slotMap(names) { let best = null, bn = 2; (sqGroups || lsGet(SQG_KEY, []) || []).forEach(g => { if (!g || !g.sl) return; const n = (names || []).filter(x => g.sl[x]).length; if (n > bn) { bn = n; best = g.sl; } }); return best; }
  function sqXGet() { if (!sqX) { const o = lsGet(SQX_KEY, null); sqX = { ck: (o && o.ck && typeof o.ck === 'object') ? o.ck : {}, mem: o && Array.isArray(o.mem) ? o.mem : null, xid: o && Array.isArray(o.xid) ? o.xid : [] }; } return sqX; }
  function sqXSet(j) { if (!j) return; sqX = { ck: (j.ck && typeof j.ck === 'object') ? j.ck : {}, mem: Array.isArray(j.mem) ? j.mem : null, xid: Array.isArray(j.xid) ? j.xid : [] }; lsSet(SQX_KEY, sqX); }
  // 묶음 하나의 전투 id 들 — 여러 페이즈 판이면 앞 페이즈(extra: [{ id, m }])까지
  const sqIdsOf = e => ((e && e.ids) || []).flatMap(x => (x && x.id ? [x].concat(x.extra || []) : [])).filter(x => x && x.id);
  const mergeById = (a, b) => { const M = new Map(); (a || []).concat(b || []).forEach(x => { if (x && x.id) M.set(x.id, Object.assign({}, M.get(x.id), x)); }); return [...M.values()]; };
  /* 공격대 목록 바꾸기 = 명령(op)으로 저장: { q: 명령 번호, add: [묶음], del: [묶음 k], groups: [공대(추가·수정)], delG: [공대 id] }
   * 저장할 때마다 저장소의 최신 목록 위에 명령을 다시 적용(합침) → 오래 열어 둔 탭에서 저장해도 다른 탭·PC가 담은 묶음이 안 지워짐
   * add: 같은 k 묶음이 이미 있으면 전투 id 는 합집합 (판을 빼는 건 del 로만) */
  function sqApply(base, ops) {
    let list = ((base && base.list) || []).map(e => Object.assign({}, e)), groups = ((base && base.groups) || []).map(g => Object.assign({}, g));
    const ck = Object.assign({}, (base && base.ck) || {}); let mem = base && Array.isArray(base.mem) ? base.mem.slice() : null;
    const xid = new Set(((base && base.xid) || []).map(String)); // 공격대에서 뺀 판 (조풀 등) · 자동 담기에서도 다시 안 담음
    (ops || []).forEach(op => { try { // 망가진 명령 하나가 나머지 저장·화면을 다 막지 않게 하나씩 (실패한 건 건너뜀)
      if (!op || typeof op !== 'object') return;
      // 숙제 체크: 칸마다 통째로 바꿈 (빈 칸은 지움) · 명단: 통째로 바꿈
      Object.entries(op.ck || {}).forEach(([k, v]) => { if (Array.isArray(v) && v.length) ck[k] = v.map(String).slice(0, 20); else delete ck[k]; });
      if (Array.isArray(op.mem)) mem = op.mem.map(String).slice(0, 40);
      (op.xid || []).forEach(id => { if (typeof id === 'string' && /^act-\d{10,16}$/.test(id)) xid.add(id); });
      if (op.del && op.del.length) { const ks = new Set(op.del); list = list.filter(e => !ks.has(e.k)); }
      (op.add || []).forEach(a0 => {
        const a = Object.assign({}, a0); delete a.pend;
        const i = list.findIndex(e => e.k === a.k); if (i < 0) { list.unshift(a); return; }
        const ex = list[i], M = new Map();
        (ex.ids || []).concat(a.ids || []).forEach(x => { if (!x || !x.id) return; const o = M.get(x.id); M.set(x.id, o ? Object.assign({}, o, x, { extra: mergeById(o.extra, x.extra) }) : x); });
        list[i] = Object.assign({}, ex, a, { ids: [...M.values()] });
      });
      if (op.delG && op.delG.length) { const gs = new Set(op.delG); groups = groups.filter(g => !gs.has(g.id)); list = list.map(e => (gs.has(e.g) ? Object.assign({}, e, { g: '' }) : e)); }
      (op.groups || []).forEach(g => { const i = groups.findIndex(x => x.id === g.id); if (i < 0) groups.push(Object.assign({}, g)); else groups[i] = Object.assign({}, groups[i], g); });
    } catch (e) { console.warn('공격대 명령 건너뜀', e); } });
    if (xid.size) list = list.map(e => { const ids = (e.ids || []).filter(x => x && !xid.has(x.id)); return ids.length === (e.ids || []).length ? e : Object.assign({}, e, { ids }); }).filter(e => (e.ids || []).length);
    return Object.assign({ v: 2, list, groups, ck }, mem ? { mem } : {}, xid.size ? { xid: [...xid].slice(-2000) } : {});
  }
  const SQST = { read: '', save: '', ok: 0 }; // 관리자 화면 상태 줄: 저장소 읽기/저장 실패 이유 · 마지막 저장
  // 저장 기다리는 명령: 브라우저 저장 공간이 꽉 차서 못 써도 메모리에 들고 있다가 저장 (예전엔 꽉 차면 조용히 사라져 빼기·자동 담기가 안 됐음)
  let SQP_MEM = null;
  // 꽉 찼으면: 다시 계산하면 되는 임시 보관(트라이 비교 점수 · 예전 버전 캐시 · 지형 캐시)부터 지우고 다시 씀 — 체크·설정·기록 같은 내 자료는 안 건드림
  const LS_CACHE = [/^jamkeon\.act\.cmp\d*$/, /^jamkeon\.act\.scores$/, /^jamkeon\.review\.scores[1-3]?$/, /^jamkeon\.fb\.d1$/, /^jamkeon\.actGeo\.v\d+$/, /^jamkeon\.mechStat\.v\d+$/, /^jamkeon\.unkAb$/];
  function lsFree() { let n = 0; try { Object.keys(localStorage).forEach(k => { if (LS_CACHE.some(rx => rx.test(k))) { n += (localStorage.getItem(k) || '').length; localStorage.removeItem(k); } }); } catch (e) {} return n; }
  function lsTop() { try { return Object.keys(localStorage).map(k => [k, (localStorage.getItem(k) || '').length]).sort((x, y) => y[1] - x[1]).slice(0, 4).map(x => x[0].replace(/^jamkeon\./, '') + ' ' + Math.round(x[1] / 1024) + 'KB').join(' · '); } catch (e) { return ''; } }
  const sqPendSet = v => { SQP_MEM = v; const w = () => localStorage.setItem(SQP_KEY, JSON.stringify(v));
    try { w(); SQST.full = 0; } catch (e) { SQST.top = lsTop(); SQST.freed = lsFree(); try { w(); SQST.full = 0; } catch (e2) { SQST.full = 1; } } };
  const sqPend = () => { const q = SQP_MEM || lsGet(SQP_KEY, []); return Array.isArray(q) ? q.filter(o => o && typeof o === 'object' && !Array.isArray(o)) : []; };
  // 화면에 쓸 목록: 저장소 목록 + 아직 저장 못 한 명령 (그 묶음엔 pend 표시)
  function sqSetView(base) {
    const ops = sqPend(), v = sqApply(base, ops), pk = new Set(ops.flatMap(op => (Array.isArray(op.add) ? op.add : []).map(a => a && a.k)));
    v.list.forEach(e => { if (pk.has(e.k)) e.pend = 1; });
    sqList = v.list; sqGroups = v.groups; lsSet(SQ_KEY, v.list); lsSet(SQG_KEY, v.groups); sqXSet(v);
    if (AU() && AU().isOwner()) AU().syncGroups(v.groups.filter(g => GID_OK(g.id))).catch(() => {}); // 계정 서버 공대 목록 맞추기 (관리 › 사람별에 보임)
    return v;
  }
  async function sqLoad(fresh) {
    if (sqList && !fresh && Date.now() - sqAt < SQ_TTL) return sqList;
    let L = null; const d = D();
    let G = null;
    if (d) { try { const j = await d.getJson('squad.json'); SQST.read = ''; sqSetView(j); sqAt = Date.now(); if (sqPend().length) sqFlush(); return sqList; } catch (e) { SQST.read = String(e && e.message || e); L = null; } }
    else if (AU()) { // 계정 모드: 내 공대 목록만 (못 읽으면 빈 목록 · 이 PC에 남은 예전 사본은 안 씀)
      let j = null; try { j = await sq2Read(); } catch (e) { j = null; }
      if (!j && AU().legacyKey() && window.JamVisitor && window.JamVisitor.has()) { try { j = await window.JamVisitor.readEnc('squad-list.enc'); } catch (e) { j = null; } } // 주인 · 옮기기 전
      L = (j && j.list) || []; G = (j && j.groups) || []; sqXSet(j || { ck: {}, mem: null });
    }
    else if (window.JamVisitor && window.JamVisitor.has()) { try { const j = await window.JamVisitor.readEnc('squad-list.enc'); L = (j && j.list) || []; G = (j && j.groups) || []; if (j) sqXSet(j); } catch (e) { L = null; } }
    if (!L) { if (sqList) return sqList; L = lsGet(SQ_KEY, []); G = lsGet(SQG_KEY, []); } else { lsSet(SQ_KEY, L); lsSet(SQG_KEY, G || []); }
    sqGroups = G || []; sqAt = Date.now();
    return (sqList = L);
  }
  // 명령 하나 저장. 저장소에 못 쓰면 이 PC에 남겨 두고(pend) 나중에 다시 저장 → false
  async function sqSave(op) {
    op = Object.assign({ q: Date.now().toString(36) + Math.random().toString(36).slice(2, 7) }, op);
    const d = D();
    if (!d) { const v = sqApply({ list: sqList || lsGet(SQ_KEY, []), groups: sqGroups || lsGet(SQG_KEY, []) }, [op]); sqList = v.list; sqGroups = v.groups; lsSet(SQ_KEY, v.list); lsSet(SQG_KEY, v.groups); return true; } // 관리자 아님: 이 PC에만 (예전과 같음)
    sqPendSet(sqPend().concat([op]));
    sqSetView(Object.assign({ list: (sqList || lsGet(SQ_KEY, [])).filter(e => !e.pend), groups: sqGroups || lsGet(SQG_KEY, []) }, sqXGet())); // 화면엔 바로 반영
    return op.later ? Promise.resolve(true) : sqFlush();
  }
  /* 숙제 체크 칸 { 칸 이름: [key] } — 관리자: 공격대 데이터에 저장(체크를 연달아 누를 수 있어 4초 모아서) · 방문자: 저장 안 함(false, 부른 쪽이 이 PC에) */
  let ckT = null;
  function ckSet(key, arr) {
    if (!D() || !key) return false;
    const X = sqXGet(), v = [...new Set((arr || []).map(String))];
    if (v.length) X.ck[key] = v; else delete X.ck[key]; lsSet(SQX_KEY, X);
    sqSave({ ck: { [key]: v }, later: 1 });
    clearTimeout(ckT); ckT = setTimeout(() => { sqFlush(); }, 4000);
    return true;
  }
  const ckGet = key => ((sqXGet().ck || {})[key] || []).slice();
  // 쌓인 명령을 저장소에 (최신 목록을 읽어 합친 뒤 저장 · 충돌하면 다시 읽어 다시 합침)
  let sqBusy = null;
  function sqFlush() {
    const d = D(); if (!d) return Promise.resolve(false);
    sqBusy = (sqBusy || Promise.resolve()).then(async () => {
      const ops = sqPend(); if (!ops.length) return true;
      let merged = null;
      try { await Promise.race([d.put('squad.json', null, '공격대 기록', cur => { merged = sqApply(cur, ops); return JSON.stringify(merged); }),
        new Promise((_, no) => setTimeout(() => no(new Error('저장소 응답 없음 (45초)')), 45000))]); if (!merged) throw new Error('저장이 안 됨'); SQST.save = ''; SQST.ok = Date.now(); }
      catch (e) { SQST.save = String(e && e.message || e); try { window.JamAdmin.toast('공격대 저장 실패: ' + (e && e.message || e) + ' · 5분 뒤 다시 저장해 볼게요', 9000); } catch (e2) {} return false; }
      const sent = new Set(ops.map(o => o.q)); sqPendSet(sqPend().filter(o => !sent.has(o.q))); // 그사이 새로 쌓인 명령만 남김
      sqSetView(merged); sqAt = Date.now();
      sqPublish(merged);
      return true;
    }).catch(() => false);
    return sqBusy;
  }
  setInterval(() => { if (D() && sqPend().length && !document.hidden) sqFlush(); }, 5 * 60000); // 저장 못 한 묶음은 5분마다 다시
  /* 방문자용 공개: 공격대 묶음 목록 + 그 전투 파일들을 방문자 열쇠로 암호화해서 사이트에 올림 (이미 올린 전투는 건너뜀)
   * 숨긴 공대 · 공격대에서 뺀 판의 암호문(squad-f-<id>.enc)은 사이트에서 지움
   * src = 방금 저장한 공격대 목록 { list, groups } — 없으면 저장소에서 새로 읽음 (못 읽으면 아무것도 안 함) */
  const PUB_KEY = 'jamkeon.squadPub'; let pubBusy = null;
  function sqPublish(src) {
    const A = window.JamAdmin, V = window.JamVisitor; if (!A || !A.on || !A.save || !V) return Promise.resolve(false);
    if (AU()) return (pubBusy = (pubBusy || Promise.resolve()).then(() => sq2Publish(src)).catch(() => false));
    pubBusy = (pubBusy || Promise.resolve()).then(async () => {
      if (!(await V.ensure())) return false;
      const data = D(); let j = src;
      if (!j) { try { j = await data.getJson('squad.json'); } catch (e) { return false; } }
      if (!j || !Array.isArray(j.list)) return false;
      // 숨긴 공대(hide)는 방문자 목록 · 전투 파일에서 뺌
      const Gs = j.groups || [], hid = new Set(Gs.filter(g => g.hide).map(g => g.id));
      const L = j.list.filter(e => !hid.has(e.g)).map(e => { const c = Object.assign({}, e); delete c.pend; return c; }), G = Gs.filter(g => !g.hide);
      const want = new Map(); L.forEach(e => sqIdsOf(e).forEach(x => want.set(x.id, x.m)));
      // 이미 올라가 있는지는 사이트 파일 목록으로 확인 (못 읽으면 이 브라우저 기록으로)
      let have = null; if (A.bulk) { try { await A.bulk(async o => { have = new Set(o.paths); return null; }); } catch (e) { have = null; } }
      const done = new Set(lsGet(PUB_KEY, []));
      for (const [id, m] of want) {
        if (have ? have.has(`squad-f-${id}.enc`) : done.has(id)) { done.add(id); continue; }
        try { const f = await data.getJson(`fights/${m}/${id}.json`); if (f) { await A.save(`squad-f-${id}.enc`, await V.encrypt(f), '공격대 기록(암호화) 공개', '공격대 기록 공개 중…'); done.add(id); lsSet(PUB_KEY, [...done]); } } catch (err) {}
      }
      try { await A.save('squad-list.enc', await V.encrypt(Object.assign({ v: 2, list: L, groups: G || [], ck: j.ck || {} }, Array.isArray(j.mem) ? { mem: j.mem } : {})),'공격대 목록(암호화) 공개', '공격대 기록 방문자 공개 완료 · 반영까지 1~2분'); } catch (err) { return false; }
      // 숨기거나 뺀 판의 암호문 지우기 (목록을 먼저 올린 뒤라 방문자 화면에서 깨진 링크가 안 생김)
      if (A.bulk) { try { await A.bulk(async o => { const del = o.paths.filter(p => { const m = /^squad-f-(.+)\.enc$/.exec(p); return !!m && !want.has(m[1]); }); return del.length ? { del } : null; }, null, '공격대 기록(암호화) 정리: 숨기거나 뺀 판 지움'); } catch (err) {} }
      lsSet(PUB_KEY, [...done].filter(id => want.has(id)));
      return true;
    }).catch(() => false);
    return pubBusy;
  }
  /* 계정 모드 공개: 공대마다 그 공대 열쇠로 (목록 · 전투) · 숨긴 공대 · 공대 없음은 안 올림 · 안 쓰는 sq2 파일은 지움 */
  const BATCH = 8; // 커밋 하나에 전투 파일 몇 개씩
  async function putBatch(A, put, msg) { if (Object.keys(put).length) await A.bulk([], put, msg); }
  function sq2Lists(j, K, names) {
    const out = {}, Gs = (j.groups || []).filter(g => g && GID_OK(g.id) && K[g.id]); // 숨김 공대도 올림: 주인은 모든 공대를 보고, 공대원은 자기 공대 열쇠로만 풂
    Gs.forEach(g => {
      const L = (j.list || []).filter(e => e.g === g.id).map(e => { const c = Object.assign({}, e); delete c.pend; return c; });
      const ids = [], zones = new Set(), nm = new Set(); L.forEach(e => { zones.add(e.zone); sqIdsOf(e).forEach(x => { ids.push(x.id); ((names && names.get(x.id)) || []).forEach(n => nm.add(n)); }); });
      // 숙제 체크 · 명단은 그 공대 것만 (tu|전투…|이름 · rl|지역|이름|날짜)
      const ck = {}; Object.entries(j.ck || {}).forEach(([k, v]) => { const p = k.split('|'); if ((p[0] === 'tu' && ids.some(id => k.includes(String(id)))) || (p[0] === 'rl' && zones.has(p[1]))) ck[k] = v; });
      const mem = Array.isArray(j.mem) && names ? j.mem.filter(n => nm.has(n)) : null;
      out[g.id] = { g, ids, body: Object.assign({ v: 3, g: g.id, list: L, groups: [{ id: g.id, name: g.name }], ck }, mem ? { mem } : {}) };
    });
    return out;
  }
  async function sq2Publish(src) {
    const A = window.JamAdmin, V = window.JamVisitor, au = AU(), data = D();
    let j = src; if (!j && data) { try { j = await data.getJson('squad.json'); } catch (e) { return false; } }
    if (!j || !Array.isArray(j.list)) return false;
    let K; try { K = ((await au.syncGroups((j.groups || []).filter(g => GID_OK(g.id)))) || {}).squad_keys || {}; } catch (e) { return false; }
    if (!Object.keys(K).length) return false; // SQUAD_SEED 가 없거나 공대가 없음
    let idx = []; try { idx = (await list()) || []; } catch (e) { idx = []; }
    const names = new Map(idx.map(r => [r.id, (r.pt || []).map(p => p[0])]));
    const LS2 = sq2Lists(j, K, names), want = new Map();
    Object.values(LS2).forEach(({ g, body }) => { body.list.forEach(e => sqIdsOf(e).forEach(x => want.set(SQ2F(g.id, x.id), { g: g.id, id: x.id, m: x.m }))); });
    let have = new Set(); try { await A.bulk(async o => { have = new Set(o.paths); return null; }); } catch (e) { return false; }
    let put = {};
    for (const [p, x] of want) {
      if (have.has(p)) continue;
      try { const f = await data.getJson(`fights/${x.m}/${x.id}.json`); if (f) put[p] = await V.encryptWith(f, K[x.g]); } catch (e) {}
      if (Object.keys(put).length >= BATCH) { try { await putBatch(A, put, '공격대 기록(공대별 암호화) 공개'); } catch (e) { return false; } put = {}; }
    }
    try { await putBatch(A, put, '공격대 기록(공대별 암호화) 공개'); } catch (e) { return false; }
    const lists = {}; for (const id of Object.keys(LS2)) lists[SQ2(id)] = await V.encryptWith(LS2[id].body, K[id]);
    try { await A.bulk(async o => { const del = o.paths.filter(p => { const m = SQ2_RE.exec(p); if (!m) return false; if (m[2] === 'diary') return !LS2[m[1]]; return m[2] === 'list' ? !LS2[m[1]] : !want.has(p); }); return { del, put: lists }; }, null, '공격대 목록(공대별 암호화) 공개 · 안 쓰는 파일 정리'); } catch (e) { return false; }
    if (A.toast) A.toast('공격대 기록을 공대별로 올렸어요 · 반영까지 1~2분', 3000);
    return true;
  }
  /* 주인: 예전 공용 열쇠 파일(squad-list.enc · squad-f-<id>.enc · diary-list.enc) → 공대별 열쇠로 다시 암호화 · 다 되면 예전 파일 지움
   * 중간에 끊겨도 다시 하면 이미 옮긴 파일은 건너뜀 (전투: 새 파일이 있으면 · 일지 사진: 공대 열쇠로 풀리면) */
  async function sq2Status() { const A = window.JamAdmin; if (!A || !A.on || !A.bulk) throw new Error('관리자(GitHub) 연결이 필요해요'); let n = 0; await A.bulk(async o => { n = o.paths.filter(p => LEG_RE.test(p)).length; return null; }); return { legacy: n }; }
  async function sq2Migrate(prog) {
    const A = window.JamAdmin, V = window.JamVisitor, au = AU(), data = D(), say = m => { try { prog && prog(m); } catch (e) {} };
    if (!au || !au.isOwner()) throw new Error('주인만 할 수 있어요');
    if (!A || !A.on || !A.bulk || !V) throw new Error('관리자(GitHub) 연결이 필요해요');
    if (!au.seedOk()) throw new Error('계정 서버에 SQUAD_SEED 가 없어요');
    say('사이트 파일 목록 읽는 중이에요…');
    let paths = []; await A.bulk(async o => { paths = o.paths; return null; });
    const have = new Set(paths), legacy = paths.filter(p => LEG_RE.test(p));
    const needOld = legacy.length > 0;
    if (needOld && !V.has()) throw new Error('예전 공용 열쇠가 이 브라우저에 없어요 · 다시 로그인해 주세요');
    let old = null; if (have.has('squad-list.enc')) { say('예전 공격대 목록 푸는 중이에요…'); old = await V.readEnc('squad-list.enc'); }
    let cur = null; if (data) { try { cur = await data.getJson('squad.json'); } catch (e) { cur = null; } }
    const src = cur && Array.isArray(cur.list) ? cur : old || { list: [], groups: [] };
    const Gs = [...(src.groups || []), ...((old && old.groups) || []), ...au.groups()].filter((g, i, a) => g && GID_OK(g.id) && a.findIndex(x => x.id === g.id) === i);
    const K = ((await au.syncGroups(Gs, true)) || {}).squad_keys || {};
    if (!Object.keys(K).length) throw new Error('공대 열쇠를 못 받았어요');
    // 1) 전투: 예전 목록(옛 공개본)에 있던 공대 묶음 → 새 공대 파일
    const L0 = (old || src).list || [], hid = new Set((src.groups || []).filter(g => g.hide).map(g => g.id));
    void hid; const todo = []; L0.forEach(e => { if (!K[e.g]) return; sqIdsOf(e).forEach(x => { const p = SQ2F(e.g, x.id); if (!todo.some(t => t.p === p)) todo.push({ p, g: e.g, id: x.id, m: x.m }); }); });
    let idx = []; if (data) { try { idx = (await list()) || []; } catch (e) { idx = []; } }
    const names = new Map(idx.map(r => [r.id, (r.pt || []).map(p => p[0])]));
    let put = {}, moved = 0, k = 0, lost = 0;
    for (const t of todo) {
      k++; say(`전투 옮기는 중이에요 · ${k} / ${todo.length}`);
      if (have.has(t.p) && names.has(t.id)) continue;
      let f = null;
      if (have.has(t.p)) { try { f = await V.readEncWith(t.p, K[t.g]); } catch (e) { f = null; } if (f) { names.set(t.id, (f.players || []).map(q => q.name)); continue; } }
      if (have.has(`squad-f-${t.id}.enc`)) { try { f = await V.readEnc(`squad-f-${t.id}.enc`); } catch (e) { f = null; } }
      if (!f && data) { try { f = await data.getJson(`fights/${t.m}/${t.id}.json`); } catch (e) { f = null; } }
      if (!f) { lost++; continue; } // 원본이 어디에도 없음 (예전에 지운 판)
      names.set(t.id, (f.players || []).map(q => q.name));
      put[t.p] = await V.encryptWith(f, K[t.g]); moved++;
      if (Object.keys(put).length >= BATCH) { await putBatch(A, put, '공격대 기록 옮기기 (공대별 암호화)'); put = {}; }
    }
    await putBatch(A, put, '공격대 기록 옮기기 (공대별 암호화)');
    // 2) 공대 목록 — 관리자 연결로 공격대 원본(squad.json)을 읽을 수 있으면 원본 기준으로 전부(목록 · 빠진 전투까지) 다시 올림
    say('공대 목록 올리는 중이에요…');
    let LS2 = {};
    if (cur && Array.isArray(cur.list)) { if (!(await sq2Publish(cur))) throw new Error('공대 목록을 올리지 못했어요'); LS2 = sq2Lists(cur, K, names); }
    else {
    const base = Object.assign({}, src, { list: L0.filter(e => K[e.g]), groups: Gs.map(g => Object.assign({}, (src.groups || []).find(x => x.id === g.id) || g)) });
    LS2 = sq2Lists(base, K, names); const lists = {};
    for (const id of Object.keys(LS2)) lists[SQ2(id)] = await V.encryptWith(LS2[id].body, K[id]);
    if (Object.keys(lists).length) await A.bulk([], lists, '공격대 목록 옮기기 (공대별 암호화)');
    }
    // 3) 공대 일지 (목록 · 사진은 같은 이름 그대로 공대 열쇠로 다시 암호화)
    let photos = 0;
    if (have.has('diary-list.enc')) {
      say('공대 일지 옮기는 중이에요…');
      const b = await V.readEnc('diary-list.enc'), dput = {}; const gs = Object.keys((b && b.g) || {}).filter(g => K[g]);
      for (const g of gs) {
        const book = b.g[g] || { days: {} };
        for (const E of Object.values(book.days || {})) for (const ph of (E.ph || [])) {
          if (!ph || !ph.f || !have.has(ph.f)) continue;
          const t = await V.readRaw(ph.f); if (t == null) continue;
          try { await V.decryptWith(t, K[g]); continue; } catch (e) {} // 이미 옮김
          let o; try { o = await V.decrypt(t); } catch (e) { continue; }
          await A.bulk([], { [ph.f]: await V.encryptWith(o, K[g]) }, '공대 일지 사진 옮기기 (공대별 암호화)'); photos++; say(`공대 일지 사진 옮기는 중이에요 · ${photos}장`);
        }
        dput[`sq2-${g}-diary.enc`] = await V.encryptWith({ v: 3, g, book }, K[g]);
      }
      if (Object.keys(dput).length) await A.bulk([], dput, '공대 일지 옮기기 (공대별 암호화)');
    }
    // 4) 예전 공용 열쇠 파일 지우기 (전부 옮긴 뒤에만)
    // 열쇠를 못 받은 공대가 있거나 못 옮긴 판이 있으면 예전 파일은 남겨 둠
    const skipped = L0.filter(e => !K[e.g]).length;
    let removed = 0;
    if (skipped || lost) { SQF.clear(); sqList = null; sqAt = 0; return { groups: Object.keys(LS2).length, fights: moved, photos, removed, kept: skipped + lost }; }
    say('예전 파일 지우는 중이에요…'); await A.bulk(async o => { const del = o.paths.filter(p => LEG_RE.test(p)); removed = del.length; return del.length ? { del } : null; }, null, '공격대 기록 옮기기: 예전 공용 열쇠 파일 지움');
    SQF.clear(); sqList = null; sqAt = 0;
    return { groups: Object.keys(LS2).length, fights: moved, photos, removed };
  }
  const isSq = r => { const id = r && r.id; return !!id && (sqList || lsGet(SQ_KEY, [])).some(e => sqIdsOf(e).some(x => x.id === id)); };
  const dayOf = t => { const d = new Date(t); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };
  // 던전 줄에 적 최대 HP(hp)가 없으면 전투 파일에서 채움 (보스만 보여 주려고). 뒤에서 돌리고 다 되면 다시 그림
  function fillHp(L) {
    const data = D(); const need = L.filter(r => r.hp == null && !r.local && (r.kind || zoneKind(r.zone)) === '던전');
    if (!data || !need.length || fillH) return;
    fillH = (async () => {
      const got = new Map();
      for (let i = 0; i < need.length; i += 6) await Promise.all(need.slice(i, i + 6).map(async r => { try { const f = await data.getJson(`fights/${r.month}/${r.id}.json`); if (f) got.set(r.id, hpOf(f)); } catch (e) {} }));
      if (!got.size) return;
      try { await idxUpdate(data, list => { let ch = 0; list.forEach(r => { if (got.has(r.id) && r.hp == null) { r.hp = got.get(r.id); ch++; } }); return ch ? list : null; }, '전투 목록: 적 HP 채움'); } catch (e) {}
      refreshViews();
    })();
  }
  function fillParty(L) {
    const data = D(); const need = L.filter(r => !r.pt && !r.local); if (!data || !need.length) return Promise.resolve(false);
    if (fillP) return fillP;
    fillP = (async () => {
      const got = new Map();
      for (let i = 0; i < need.length; i += 6) await Promise.all(need.slice(i, i + 6).map(async r => { try { const f = await data.getJson(`fights/${r.month}/${r.id}.json`); if (f) got.set(r.id, { pt: ptOf(f), mn: (f.players.find(p => p.me) || {}).name || f.me || '', deaths: (f.deaths || []).length }); } catch (e) {} }));
      L.forEach(r => { const g = got.get(r.id); if (g) Object.assign(r, g); });
      try { await idxUpdate(data, list => { let ch = 0; list.forEach(r => { const g = got.get(r.id); if (g && !r.pt) { Object.assign(r, g); ch++; } }); return ch ? list : null; }, '전투 목록: 파티 정보 채움'); } catch (e) {}
      return got.size > 0;
    })();
    return fillP;
  }
  async function list() {
    const data = D(); if (!data) return noField(lsGet(LOCAL_KEY, []).map(s2 => ({ id: s2.id, start: s2.start, dur: s2.dur, zone: s2.zone && s2.zone.name, boss: s2.boss, bossPct: s2.bossPct, result: s2.result, month: s2.month })));
    if (listCache && Date.now() - (listCache._t || 0) < 60000) return listCache;
    if (listP) return listP; // 여러 판을 같이 읽을 때(파티 피드백) 목록은 한 번만 받음
    listP = (async () => { const j = await data.getJson('index.json'); listCache = noField((j && j.list) || []); listCache._t = Date.now(); lastTop = (j && j.list && j.list[0] && j.list[0].id) || lastTop;
      await fillParty(listCache);
      fillHp(listCache);
      return listCache; })();
    try { return await listP; } finally { listP = null; }
  }
  let listP = null;
  // 「내 기록」 맨 위: ACT 기록을 지역별 카드로 묶어서
  // 저장되면 열려 있는 목록들을 바로 다시 그림 (내 기록 카드 · 실시간 목록)
  const MOUNTS = [];
  function refreshViews() {
    listCache = null;
    for (let i = MOUNTS.length - 1; i >= 0; i--) { const m = MOUNTS[i]; if (!m[0].isConnected) { MOUNTS.splice(i, 1); continue; } mountSummary(m[0], m[1], Object.assign({}, m[2], { _re: 1 })); }
    if (host && host.isConnected && view === 'list' && !S.importing) drawList();
  }
  // 다른 곳(ACT 오버레이)에서 저장한 것도 보이게: 탭으로 돌아오면 · 1분마다 새로 확인
  let lastTop = null;
  // 관리자(기록 주인) PC: 사이트가 어느 화면에 있든, 새 판이 들어오면(또는 처음 열 때) 공격대 자동 이어 담기를 바로 돌림
  //   (예전엔 공격대 화면을 열 때만 돌아서, 다른 화면에 있다가 끝낸 막트가 안 담기는 일이 있었음)
  let pollBusy = false;
  async function poll() {
    if (document.hidden || !D() || pollBusy) return; pollBusy = true;
    try { const j = await D().getJson('index.json'), top = j && j.list && j.list[0] && j.list[0].id;
      const changed = !!(lastTop && top && top !== lastTop), first = !poll._did; poll._did = 1; lastTop = top || lastTop;
      if (changed || first) { listCache = null; const L0 = await list(), L = (await sqLoad(true)) || []; if (await sqAutoFollow(L, L0)) changed || refreshViews(); }
      if (changed && (MOUNTS.some(m => m[0].isConnected) || (host && host.isConnected))) refreshViews(); } catch (e) {}
    pollBusy = false;
  }
  setTimeout(poll, 8000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
  setInterval(poll, 60000);
  // 공격대 탭: 공대(이름은 내가 만듦)별로 담아 둔 묶음(몇월 며칠 · 어디 · 몇트~몇트)을 카드로. 누르면 그 묶음의 가장 최근 트라이로 → 서랍엔 그 묶음만
  //   관리자: 공대 만들기·이름 바꾸기·지우기, 「＋ 전투 추가」(공대 · 어디 · 몇 트 ~ 몇 트), 카드 오른쪽 위 × 로 빼기
  const SQSEL_KEY = 'jamkeon.live.squadSel'; const SQV_KEY = 'jamkeon.live.squadView';
  // 한 카드(같은 공대 · 같은 곳) 묶음들 → 트라이 목록(최근 판부터) · 릴(오래된 판부터, 릴마다 1트부터 번호)
  // 릴 = 던전에 들어가서 나올 때까지 (나왔다 다시 들어가면 다음 릴). 입장 시각(zin)이 같으면 같은 릴
  //   입장 시각을 모르는 예전 기록만: 앞 트라이 끝나고 3시간 넘게 쉬면 다음 릴
  const PTM = new Map(), ZIN = new Map(), zinOf = x => x && (x.zin || ZIN.get(x.id) || (x.rows && x.rows[0] && x.rows[0].zin)) || null;
  async function fillZin() { try { ((await list()) || []).forEach(r => { if (!r || !r.id) return; if (r.zin) ZIN.set(r.id, r.zin); if (r.pt && r.pt.length) PTM.set(r.id, r.pt); }); } catch (e) {} }
  // 공략 N일차 = 그날 연달아 트라이한 총 묶음 (앞 트라이 끝나고 4시간 넘게 쉬면 다음 일차) · 릴과 따로 · 파티 피드백 · 장기집중반 · 트라이 비교는 일차 기준
  const dayLab = n => `공략 ${n}일차`, SORTIE_GAP = 4 * 3600e3;
  function newSortie(pv, x) { if (!pv) return true; if (!x.start || !pv.start) return true; return x.start - (pv.start + (pv.dur || 0)) > SORTIE_GAP; }
  // 시간순 목록 → 지금 트라이가 든 일차의 트라이들 (n = 출정 안 순번 · rn = 릴 번호 · rt = 그 릴 안 몇 트) + 「1릴 16트 + 2릴 1트」
  function sortieOf(list, id) {
    const asc = list.slice().sort((a, b) => (a.start || 0) - (b.start || 0)), G = []; let pv = null;
    asc.forEach(x => { if (newSortie(pv, x)) G.push([]); G[G.length - 1].push(x); pv = x; });
    const gi = Math.max(0, G.findIndex(g => g.some(x => x.id === id))), g = G[gi] || [];
    const out = []; let rn = 0, rt = 0; pv = null; g.forEach((x, i) => { if (newReel(pv, x)) { rn++; rt = 0; } rt++; out.push(Object.assign({}, x, { n: i + 1, rn, rt })); pv = x; });
    const cnt = []; out.forEach(x => { cnt[x.rn - 1] = (cnt[x.rn - 1] || 0) + 1; });
    return { G, gi, list: out, reels: cnt.length, rl: cnt.length >= 2 ? cnt.map((c, i) => `${i + 1}릴 ${c}트`).join(' + ') : `${out.length}트` };
  }
  function newReel(pv, x) { if (!pv) return true; const a = zinOf(pv), b = zinOf(x); if (a && b) return a !== b; if (!x.start || !pv.start) return true; return x.start - (pv.start + (pv.dur || 0)) > 3 * 3600e3; }
  function sqReels(es) {
    const M = new Map(), ph = new Set(); es.forEach(e => (e.ids || []).forEach(x => { if (!x || !x.id) return; (x.extra || []).forEach(q => q && q.id && q.id !== x.id && ph.add(q.id)); if (!M.has(x.id)) M.set(x.id, x); }));
    const asc = [...M.values()].filter(x => !ph.has(x.id)).sort((a, b) => (a.start || 0) - (b.start || 0) || String(a.id).localeCompare(String(b.id))), R = []; let pv = null;
    asc.forEach(x => { if (newReel(pv, x)) R.push([]); const g = R[R.length - 1]; g.push(Object.assign({}, x, { n: g.length + 1 })); pv = x; });
    return { ids: R.flat().reverse(), R };
  }
  // 공유 링크로 들어온 트라이: 공격대 카드에서 연 것처럼 그 던전 묶음(릴 · 트라이 번호)을 같이 실어서 엶
  async function openTry(el, id, month, who, mode) {
    let L = []; try { L = (await sqLoad()) || []; } catch (e) {} if (!ZIN.size) await fillZin();
    const e0 = L.find(e => (e.ids || []).some(x => x && x.id === id));
    if (e0) { const es = L.filter(e => (e.g || '') === (e0.g || '') && e.zone === e0.zone), { ids, R } = sqReels(es), it = ids.find(x => x.id === id);
      const gn = ((sqGroups || []).find(g => g.id === e0.g) || {}).name || '', d0 = R.length && R[0][0].start ? dayOf(R[0][0].start) : '', d1 = R.length && R[R.length - 1][0].start ? dayOf(R[R.length - 1][0].start) : '';
      if (it) { const ri = R.findIndex(g => g.some(x => x.id === id));
        S.tries = { zone: e0.zone, list: ids, sq: (e0.g || '') + '|' + e0.zone, sqName: `${gn ? gn + ' · ' : ''}${e0.zone}`, sqGn: gn || '공격대 기록', sqDay: d0 === d1 ? d0 : `${d0} ~ ${d1}`, sqRange: `${R.length}릴 · ${ids.length}트` };
        S.tries._rk = ids; S.tries.ril = R.length >= 2 ? ri : null; month = month || it.m; if (AU()) AU().setCtx(e0.g || null); } }
    openIn(el, id, month || null, who, mode);
  }
  // 그 지역 트라이 목록 (담기 폼 · 자동 이어 담기 공용) — 새 판부터
  function triesOf(L0, zn) { const rows = (L0 || []).filter(r => (r.zone || '기타') === zn); if (!rows.length) return [];
    const items = pullsOf(rows.slice().sort((a, b2) => b2.start - a.start)).reverse();
    return items.map((r, i) => ({ id: r.lastId || r.id, m: r.lastM || r.month, extra: r.rows && r.rows.length > 1 ? r.rows.slice(0, -1).map(x => ({ id: x.id, m: x.month })) : undefined, n: items.length - i, kill: r.result === 'kill', pct: r.bossPct, start: r.start, zin: zinOf(r) || undefined, pt: r.pt || (r.rows && r.rows.length ? r.rows[r.rows.length - 1].pt : undefined), dur: r.dur || (r.rows ? r.rows.reduce((a, x) => a + (x.dur || 0), 0) : 0), deaths: r.deaths })); }
  /* 자동 이어 담기: 공격대에 한 번 담은 곳(공대+지역)은, 그 뒤로 이어서 한 트라이를 따로 안 담아도 자동으로 들어감
     · 마지막으로 담긴 판 뒤 4시간 안에 이어진 판만 (사이가 4시간 넘게 비면 거기서 멈춤 → 다음 시작점은 직접 담기)
     · 같은 멤버 판만 (새 사람이 3명 넘게 섞이면 다른 파티로 보고 안 담음) · 관리자(기록 주인) PC에서만 */
  const AUTO_GAP = 4 * 3600e3;
  async function sqAutoFollow(L, L0) {
    SQST.af = { t: Date.now(), why: !D() ? '관리자 아님' : !L0 || !L0.length ? '전투 목록 비어 있음' : !L || !L.length ? '공격대 목록 비어 있음' : '', g: [] };
    if (!D() || !L0 || !L0.length || !L || !L.length) return false;
    const have = new Set((sqXGet().xid || []).map(String)); L.forEach(e => (e.ids || []).forEach(x => { if (x) { have.add(x.id); (x.extra || []).forEach(y => have.add(y.id)); } }));
    const names = x => Array.isArray(x.pt) ? x.pt.map(q => String(Array.isArray(q) ? q[0] : q).trim()).filter(Boolean) : [];
    const groups = new Map(); L.forEach(e => { if (!e.g || !e.zone) return; const k = e.g + '|' + e.zone; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); });
    const add = [];
    groups.forEach((es, k) => { const zone = es[0].zone, g = es[0].g;
      const inc = es.flatMap(e => e.ids || []).filter(x => x && x.start).sort((a, b) => a.start - b.start); if (!inc.length) return;
      let last = inc[inc.length - 1]; const T = triesOf(L0, zone).filter(x => x.start && x.start > last.start && !have.has(x.id)).sort((a, b) => a.start - b.start);
      const part = []; let stop = '';
      for (const x of T) {
        if (x.start - (last.start + (last.dur || 0)) > AUTO_GAP) { stop = '4시간 넘게 쉼'; break; }
        const a = names(last), b = names(x); if (a.length && b.length && b.filter(n => !a.includes(n)).length > 2) { stop = '멤버 3명 넘게 바뀜'; break; }
        part.push(x); last = x; }
      if (T.length) SQST.af.g.push(zone + ' 새 판 ' + T.length + '개 중 ' + part.length + '개 담음' + (stop ? ' (' + stop + ')' : ''));
      if (!part.length) return;
      const asc = part, neu = asc[asc.length - 1], old = asc[0];
      add.push({ k: Date.now() + add.length, g, zone, day: old.start ? dayOf(old.start) : '', from: old.n + '트', to: neu.n + '트', ids: asc.slice().reverse(), auto: 1 }); });
    if (!add.length) return false;
    await sqSave({ add }); return true;
  }
  async function mountSquad(el, go, L0) {
    let L = await sqLoad(); if (!ZIN.size) await fillZin();
    if (!mountSquad._af) { mountSquad._af = 1; try { if (await sqAutoFollow(L, L0)) L = await sqLoad(); } catch (e) {} setTimeout(() => { mountSquad._af = 0; }, 60e3); } (L || []).forEach(e => (e.ids || []).forEach(x => { if (x && !x.zin && ZIN.get(x.id)) x.zin = ZIN.get(x.id); })); if (!el.isConnected) return; // 예전에 담은 트라이도 이 PC 기록에 입장 시각이 있으면 채움 (다시 올리면 공개본에도 반영)
    const G = sqGroups || [], adm = !!D(), gName = id => (G.find(g => g.id === id) || {}).name || '';
    let sel = lsGet(SQSEL_KEY, 'all'); if (sel !== 'all' && sel !== 'none' && !G.some(g => g.id === sel)) sel = 'all';
    const hasNone = L.some(e => !e.g || !G.some(g => g.id === e.g));
    const shown = L.filter(e => sel === 'all' || (sel === 'none' ? (!e.g || !G.some(g => g.id === e.g)) : e.g === sel));
    const chip = (k, t, n) => `<button type="button" class="sq-chip" data-g="${esc(k)}" aria-pressed="${sel === k}" style="display:inline-flex;align-items:center;gap:5px;border:1.5px solid var(--line,#dddbe2);background:${sel === k ? 'var(--ink,#16151a)' : 'var(--bg,#f6f5f8)'};color:${sel === k ? '#fff' : 'inherit'};border-radius:999px;padding:5px 12px;font:inherit;font-size:13px;font-weight:700;cursor:pointer">${esc(t)} <small style="opacity:.7">${n}</small></button>`;
    // 공대 하나를 고르면: 「⚔️ 전투 기록 | 📔 공대 일지」 (일지는 diary.js · 공대마다 따로)
    const dv = sel !== 'all' && sel !== 'none' && window.JamDiary ? (lsGet(SQV_KEY, 'fights') === 'diary' ? 'diary' : 'fights') : null;
    const box = document.createElement('section'); box.className = 'lv-sum';
    box.innerHTML = `<div class="sq-head"><div class="sq-pn"><div class="sq-pi"><h3 class="sec" style="margin-top:4px">공격대 기록 <small>던전마다 카드 한 장 · 누르면 가장 최근 트라이부터 · 「일차별 진도」를 펼쳐 그 일차로</small></h3>
      <div class="sq-bar" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 12px"><span class="sq-seg">${chip('all', '전체', L.length)}${G.map(g => chip(g.id, g.name, L.filter(e => e.g === g.id).length)).join('')}${hasNone ? chip('none', '공대 없음', L.filter(e => !e.g || !G.some(g => g.id === e.g)).length) : ''}${adm ? `<button type="button" class="sq-new" title="공격대 만들기" style="border:1.5px dashed var(--line,#dddbe2);background:transparent;border-radius:999px;padding:5px 13px 5px 11px;font:inherit;font-size:13px;font-weight:700;cursor:pointer">＋ 공격대 만들기</button>` : ''}</span></div>
      <div class="sq-r2" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px">${dv !== null ? `<div class="sq-vw" role="tablist" style="display:inline-flex;gap:3px;padding:3px;border-radius:999px;background:var(--bg,#f6f5f8);border:1px solid var(--line,#dddbe2);margin:0 0 14px">${[['fights', '⚔️ 전투 기록'], ['diary', '📔 공대 일지']].map(([k, t]) => `<button type="button" role="tab" data-v="${k}" aria-selected="${dv === k}" style="border:0;border-radius:999px;padding:7px 16px;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer;background:${dv === k ? 'var(--card,#fff)' : 'transparent'};color:inherit;box-shadow:${dv === k ? '0 1px 4px rgba(0,0,0,.12)' : 'none'}">${t}</button>`).join('')}</div>` : ''}${adm ? `<span class="sq-act" style="display:inline-flex;flex-wrap:wrap;gap:6px;align-items:center;margin-left:auto">
        ${sel !== 'all' && sel !== 'none' ? `<button type="button" class="sq-ren" title="이 공격대 이름 바꾸기" style="border:0;background:transparent;font:inherit;font-size:12.5px;cursor:pointer;opacity:.7">✎ 이름 바꾸기</button><button type="button" class="sq-slot" style="border:0;background:transparent;font:inherit;font-size:12.5px;cursor:pointer;opacity:.7">⇄ 자리 정하기</button><button type="button" class="sq-rm" title="이 공격대 지우기" style="border:0;background:transparent;font:inherit;font-size:12.5px;cursor:pointer;opacity:.7">🗑 공대 지우기</button>` : ''}
        <button type="button" class="sq-pub" title="${AU() ? (sel !== 'all' && sel !== 'none' ? '이 공대를 공대원에게 보여 줄지 (바꾸면 바로 다시 올려요)' : '공격대 기록을 공대별 열쇠로 다시 올려요') : (sel !== 'all' && sel !== 'none' ? '이 공대를 방문자에게 보여 줄지 (바꾸면 바로 다시 올림)' : '공격대 기록을 방문자용으로 다시 올림') + ' · 방문자 비밀번호가 이 브라우저에 없으면 물어봄'}" style="margin-left:auto;border:1.5px solid var(--line,#dddbe2);background:transparent;border-radius:999px;padding:6px 12px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer">${(t => AU() ? t.replace('방문자에게', '공대원에게').replace('방문자용 다시 올리기', '공대별로 다시 올리기') : t)(sel !== 'all' && sel !== 'none' ? ((G.find(g => g.id === sel) || {}).hide ? '🙈 방문자에게 숨김 · 눌러서 공개' : '👁 방문자에게 공개 중 · 눌러서 숨기기') : '🔄 방문자용 다시 올리기')}</button>
        <button type="button" class="sq-add" style="border:0;border-radius:999px;padding:7px 15px 7px 13px;font:inherit;font-size:13px;font-weight:800;cursor:pointer;background:#e0a400;color:#fff">＋ 전투 추가</button></span>` : ''}</div>
</div></div></div>
      <div class="sq-diary"${dv === 'diary' ? '' : ' hidden'}></div>
      <div class="sq-form" hidden style="border:1px solid var(--line,#dddbe2);border-radius:14px;padding:12px;margin:0 0 14px;background:var(--card,#fff)"></div>
      <div class="dgrid"${dv === 'diary' ? ' hidden' : ''}></div>${shown.length || dv === 'diary' ? '' : `<p class="hint">${L.length ? '이 공격대에 담은 기록이 아직 없어요.' : '아직 담아 둔 기록이 없어요.'}${adm ? ' 오른쪽 「＋ 전투 추가」로 공대 · 장소 · 몇 트부터 몇 트까지를 골라 담아 주세요.' : ' 관리자가 전투를 담으면 여기에 보여요.'}</p>`}`;
    const redraw = () => mountSquad(el, go, L0);
    if (window.JamReview && window.JamReview.crumb) window.JamReview.crumb([sel === 'all' ? '전체' : sel === 'none' ? '공대 없음' : gName(sel), dv === 'diary' ? '공대 일지' : dv === 'fights' ? '전투 기록' : '']);
    box.querySelectorAll('.sq-vw [data-v]').forEach(b => b.addEventListener('click', async () => { if (b.dataset.v === dv) return; lsSet(SQV_KEY, b.dataset.v); const g = box.querySelector(dv === 'diary' ? '.sq-diary' : '.dgrid'); if (g && g.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) await g.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(6px)' }], { duration: 160, easing: 'ease-in', fill: 'both' }).finished.catch(() => {}); redraw(); }));
    if (dv === 'diary') { const sa = box.querySelector('.sq-add'); if (sa) sa.hidden = true; setTimeout(() => window.JamDiary.mount(box.querySelector('.sq-diary'), sel), 0); }
    box.querySelectorAll('.sq-chip').forEach(b => b.addEventListener('click', () => { lsSet(SQSEL_KEY, b.dataset.g); redraw(); }));
    const newG = async () => { const n = ((await JamUI.prompt('새 공격대 이름', '', { placeholder: '예: 목요 고정공대 · 극 파티', ok: '만들기' })) || '').trim(); if (!n) return null; const g = { id: 'g' + Date.now().toString(36), name: n.slice(0, 30) }; await sqSave({ groups: [g] }); return g; };
    { const b = box.querySelector('.sq-new'); if (b) b.addEventListener('click', async () => { const g = await newG(); if (g) { lsSet(SQSEL_KEY, g.id); redraw(); } }); }
    
    { const b = box.querySelector('.sq-pub'); if (b) b.addEventListener('click', async () => { b.disabled = true; b.textContent = '올리는 중…'; const one = sel !== 'all' && sel !== 'none'; let ok; if (one) { const g0 = G.find(g => g.id === sel) || {}; ok = (await sqSave({ groups: [{ id: sel, hide: !g0.hide }] })) && (await pubBusy); } else ok = await sqPublish(); redraw(); if (ok) (window.JamUI ? window.JamUI.alert : alert)(AU() ? '공대별로 올렸어요 · 사이트 반영까지 1~2분이에요' : '방문자 공개 완료 · 사이트 반영까지 1~2분'); }); }
    { const b = box.querySelector('.sq-slot'); if (b) b.addEventListener('click', () => slotDlg(sel, gName(sel), (G.find(g => g.id === sel) || {}).sl || {}, async sl => { await sqSave({ groups: [{ id: sel, sl }] }); redraw(); })); }
    { const b = box.querySelector('.sq-ren'); if (b) b.addEventListener('click', async () => { const n = ((await JamUI.prompt('공격대 이름 바꾸기', gName(sel), { ok: '바꾸기' })) || '').trim(); if (!n) return; await sqSave({ groups: [{ id: sel, name: n.slice(0, 30) }] }); redraw(); }); }
    { const b = box.querySelector('.sq-rm'); if (b) b.addEventListener('click', async () => { const n = L.filter(e => e.g === sel).length; if (!await JamUI.confirm(`「${gName(sel)}」 공격대를 지울까?` + (n ? `\n안에 담긴 ${n}묶음은 지워지지 않고 「공대 없음」으로 감.` : ''))) return; await sqSave({ delG: [sel] }); lsSet(SQSEL_KEY, 'all'); redraw(); }); }
    // ＋ 전투 추가: 공대 → 어디(토벌전·레이드) → 몇 트 ~ 몇 트
    { const b = box.querySelector('.sq-add'), F = box.querySelector('.sq-form'); if (b) b.addEventListener('click', () => {
      if (!F.hidden) { F.hidden = true; return; }
      const R = (L0 || []).slice(), Z = new Map(); R.forEach(r => { const k = r.zone || '기타'; if (!Z.has(k)) Z.set(k, []); Z.get(k).push(r); });
      const zones = [...Z.entries()].filter(([zn, a]) => { const k = (a.find(x => x.kind && x.kind !== '필드') || {}).kind || zoneKind(zn); return k === '토벌전' || k === '레이드' || k === '연합 레이드'; }).sort((x, y) => Math.max(...y[1].map(r => r.start)) - Math.max(...x[1].map(r => r.start)));
      if (!zones.length) { F.hidden = false; F.innerHTML = '<p class="hint" style="margin:0">담을 토벌전·레이드 ACT 기록이 아직 없음.</p>'; return; }
      const tries = zn => triesOf(R, zn);
      const lab = 'display:block;font-size:12px;font-weight:800;color:var(--sub,#6f6c78);margin:0 0 3px', inp = 'width:100%;font:inherit;font-size:13px;padding:6px 8px;border:1px solid var(--line,#dddbe2);border-radius:9px;background:var(--bg,#f6f5f8);color:inherit;box-sizing:border-box';
      F.hidden = false;
      F.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;align-items:end">
        <label><span style="${lab}">공격대</span><select class="f-g" style="${inp}">${G.map(g => `<option value="${esc(g.id)}"${g.id === sel ? ' selected' : ''}>${esc(g.name)}</option>`).join('')}<option value="+">＋ 새 공격대…</option></select></label>
        <label><span style="${lab}">어디</span><select class="f-z" style="${inp}">${zones.map(([zn]) => `<option>${esc(zn)}</option>`).join('')}</select></label>
        <label><span style="${lab}">부터</span><select class="f-a" style="${inp}"></select></label>
        <label><span style="${lab}">까지</span><select class="f-b" style="${inp}"></select></label>
        <button type="button" class="f-go" style="border:0;border-radius:9px;padding:8px 12px;font:inherit;font-size:13px;font-weight:800;cursor:pointer;background:#e0a400;color:#fff">담기</button></div>
        <p class="f-msg hint" style="margin:8px 0 0">같은 날 트라이가 자동으로 골라져 있음. 범위만 고치고 「담기」. 한 번 담은 곳은 그 뒤로 이어서 한 트라이(4시간 안 · 같은 멤버)가 자동으로 들어가요.</p>`;
      const fz = F.querySelector('.f-z'), fa = F.querySelector('.f-a'), fb = F.querySelector('.f-b'), fg = F.querySelector('.f-g');
      let T = [];
      const fill = () => { T = tries(fz.value); const asc = T.map((x, i) => [x, i]).reverse(), dd = T[0] && T[0].start ? dayOf(T[0].start) : '', same = asc.filter(([x]) => x.start && dayOf(x.start) === dd), a0 = same.length ? same[0][1] : asc[0][1], b0 = same.length ? same[same.length - 1][1] : asc[asc.length - 1][1];
        const opt = v => asc.map(([x, i]) => `<option value="${i}"${i === v ? ' selected' : ''}>${x.n}트${x.start ? ' · ' + dayOf(x.start) : ''}${x.kill ? ' · 클리어' : x.pct != null ? ' · ' + Math.round(x.pct * 10) / 10 + '%' : ''}</option>`).join('');
        fa.innerHTML = opt(a0); fb.innerHTML = opt(b0); };
      fz.addEventListener('change', fill); fill();
      fg.addEventListener('change', async () => { if (fg.value !== '+') return; const g = await newG(); if (!g) { fg.selectedIndex = 0; return; } G.push(g); fg.insertAdjacentHTML('afterbegin', `<option value="${esc(g.id)}">${esc(g.name)}</option>`); fg.value = g.id; });
      F.querySelector('.f-go').addEventListener('click', async ev => {
        let gid = fg.value; if (gid === '+' || !gid) { const g = await newG(); if (!g) return; gid = g.id; }
        let a = +fa.value, b2 = +fb.value; if (a < b2) [a, b2] = [b2, a];
        const part = T.slice(b2, a + 1), old = part[part.length - 1], neu = part[0];
        ev.target.disabled = true; F.querySelector('.f-msg').textContent = '담는 중…';
        const e = { k: Date.now(), g: gid, zone: fz.value, day: old.start ? dayOf(old.start) : '', from: old.n + '트', to: neu.n + '트', ids: part };
        const ok = await sqSave({ add: [e] }); lsSet(SQSEL_KEY, gid);
        if (!ok) alert('저장소 저장 실패 · 이 PC에만 담김 (⏳ 표시) · 잠시 뒤 자동으로 다시 저장해요'); redraw();
      });
    }); }
    const grid = box.querySelector('.dgrid');
    // 한 던전 = 한 카드: 같은 공대 · 같은 곳에 담은 묶음을 전부 합침 (트라이는 겹치면 하나로)
    // 릴 = 이 카드 트라이를 시간순으로 놓고 앞 트라이 끝나고 3시간 넘게 쉬면 다음 릴 (안쪽 트라이 목록과 같은 기준)
    const CM = new Map(); shown.forEach(e => { const key = (e.g || '') + '|' + e.zone; if (!CM.has(key)) CM.set(key, { key, g: e.g, zone: e.zone, es: [] }); CM.get(key).es.push(e); });
    // 트라이 번호(n)는 담을 때의 「그 지역 전체 기록 기준」 번호라, 다른 날 · 다른 때 담은 묶음끼리 겹침(1트가 둘) → 화면에선 릴마다 오래된 판부터 1트, 2트…로 다시 매김
    //   한 판의 앞 페이즈(extra)가 따로 담긴 예전 묶음은 그 판에 합침 (같은 판이 두 줄로 안 나오게)
    const CARDS = [...CM.values()].map(C => { const { ids, R } = sqReels(C.es);
      return Object.assign(C, { ids, R, last: ids.length ? ids[0].start || 0 : Math.max(...C.es.map(e => e.k || 0)) }); })
      // 같은 던전이라도 중간에 멤버(사람)가 바뀌면 바뀐 때부터 따로 카드 (이름 모르는 판은 앞 판 멤버로 봄)
      .flatMap(C => { const asc = C.ids.slice().reverse(); if (asc.length < 2) return [C];
        // 새 사람이 들어왔을 때만 나눔 · 몇 명이 빠진 판(중간에 끊긴 판 · 일부만 기록된 판)은 같은 멤버로 봄
        const who = x => { const p = x.pt || PTM.get(x.id); return Array.isArray(p) ? p.map(q => String(Array.isArray(q) ? q[0] : q).trim()).filter(Boolean) : []; };
        const SG = []; let seen = null; asc.forEach(x => { const w = who(x);
          if (!SG.length) { SG.push([]); seen = new Set(w); }
          else if (w.length && w.filter(n => !seen.has(n)).length && w.length >= seen.size - 1) { SG.push([]); seen = new Set(w); }
          else w.forEach(n => seen.add(n));
          SG[SG.length - 1].push(x); });
        if (SG.length < 2) return [C];
        return SG.map((g, i) => { const R = []; let pv = null; g.forEach(x => { if (newReel(pv, x)) R.push([]); const r = R[R.length - 1]; r.push(Object.assign({}, x, { n: r.length + 1 })); pv = x; });
          const ids = R.flat().reverse(), t0 = g[0].start ? new Date(g[0].start) : null;
          return Object.assign({}, C, { key: i ? C.key + '#' + i : C.key, ids, R, last: ids[0].start || 0, split: SG.length, mem: i ? (t0 ? `👥 ${t0.getMonth() + 1}/${t0.getDate()} ${String(t0.getHours()).padStart(2, '0')}:${String(t0.getMinutes()).padStart(2, '0')}부터 바뀐 멤버` : '👥 바뀐 멤버') : '👥 처음 멤버' }); }); })
      .sort((a, b) => b.last - a.last);
    const bestOf = A => A.some(x => x.kill) ? '클리어' : (() => { const v = A.map(x => x.pct).filter(x => x != null); return v.length ? Math.min(...v) + '%' : '-'; })();
    const openC = (C, ri, pt) => { const ids = C.ids; if (!ids.length) return; const gn = gName(C.g), R = C.R, d0 = R.length && R[0][0].start ? dayOf(R[0][0].start) : '', d1 = R.length && R[R.length - 1][0].start ? dayOf(R[R.length - 1][0].start) : '';
      const pick = pt || (ri != null && R[ri] ? R[ri][R[ri].length - 1] : ids[0]);
      S.tries = { zone: C.zone, list: ids, sq: C.key, sqName: `${gn ? gn + ' · ' : ''}${C.zone}`, sqGn: gn || '공격대 기록', sqDay: d0 === d1 ? d0 : `${d0} ~ ${d1}`, sqRange: `${R.length}릴 · ${ids.length}트` };
      S.tries._rk = ids; S.tries.ril = !pt && ri != null && R.length >= 2 ? ri : null; if (AU()) AU().setCtx(C.g || null); go(pick.id, pick.m, ''); };
    if (dv !== 'diary') CARDS.forEach(C => {
      const ids = C.ids, R = C.R, kills = ids.filter(x => x.kill).length, best = bestOf(ids);
      const kind = zoneKind(C.zone), zi = window.JamZoneImg && window.JamZoneImg(C.zone), gn = gName(C.g);
      const d0 = R.length && R[0][0].start ? dayOf(R[0][0].start) : (C.es[C.es.length - 1].day || ''), d1 = R.length && R[R.length - 1][0].start ? dayOf(R[R.length - 1][0].start) : (C.es[0].day || '');
      // 일차(4시간 넘게 쉬면 다음 일차) 묶음 · 안쪽 화면 「공략 N일차」와 같은 기준
      const DG = []; { let pv = null; ids.slice().reverse().forEach(x => { if (newSortie(pv, x)) DG.push([]); DG[DG.length - 1].push(x); pv = x; }); }
      const dayRow = (g, i) => { let rn = 0, pv = null; g.forEach(x => { if (newReel(pv, x)) rn++; pv = x; });
        const k = g.filter(x => x.kill).length, v = g.map(x => x.pct).filter(x => x != null), b = v.length ? Math.min(...v) : null, w = k ? 100 : b == null ? 0 : Math.max(2, 100 - b);
        const d = g[0].start ? (t => `${t.getMonth() + 1}/${t.getDate()} (${'일월화수목금토'[t.getDay()]})`)(new Date(g[0].start)) : '';
        return `<button type="button" class="sqn-day${k ? ' k' : ''}" data-di="${i}" title="그 일차 마지막 트라이 열기"><span class="dn"><b>${dayLab(i + 1)}</b><small>${esc(d)}</small></span><span class="dm"><span class="bar"><i style="width:${w}%"></i></span><small>${g.length}트 · ${rn}릴${k ? ` · ${k}번 클리어` : b != null ? ` · 최고 ${b}%` : ''}</small></span><span class="dv">${k ? '클리어' : b != null ? b + '%' : '-'}</span><span class="da" aria-hidden="true">›</span></button>`; };
      const c = document.createElement('article'); c.className = 'duty sqn t-' + kind; c.style.position = 'relative'; if (zi && window.JamTint) window.JamTint(c, zi);
      c.innerHTML = `<button type="button" class="dtop"><div class="sqn-ban"${zi ? ` style="background-image:url('${zi}')"` : ''}><div class="sqc-in"><span class="badge">⭐ ${esc(gn || '공대 없음')}</span><h4>${esc(C.zone)}</h4>${C.mem ? `<div class="sqc-mem">${esc(C.mem)}</div>` : ''}<div class="sqc-mt">${C.es.some(e => e.pend) ? '<span title="저장소에 아직 저장 못 함 · 이 PC에만 있음 · 자동으로 다시 저장해요">⏳ </span>' : ''}${esc(d0 === d1 ? d0 : d0 + ' ~ ' + d1)} · ${DG.length || 1}일 · ${ids.length}트</div></div>${(() => { const v = ids.map(x => x.pct).filter(x => x != null), bn = v.length ? Math.min(...v) : null, pr = kills ? 100 : bn == null ? 0 : Math.max(0, Math.min(100, 100 - bn)), r = 34, cc = 2 * Math.PI * r; return `<div class="sqc-rg${kills ? ' k' : ''}" title="${kills ? kills + '번 클리어' : bn != null ? '보스 남은 체력 ' + bn + '%' : ''}"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="${r}" class="tr"/><circle cx="40" cy="40" r="${r}" class="fg" stroke-dasharray="${(cc * pr / 100).toFixed(1)} ${cc.toFixed(1)}" transform="rotate(-90 40 40)"/></svg><span><b>${kills ? '클리어' : bn != null ? pr.toFixed(1) + '%' : '-'}</b><small>${kills ? kills + '번' : '진행도'}</small></span></div>`; })()}</div></button>
        <div class="sqc-ft">${DG.length ? `<div class="sqn-days"><button type="button" class="sqn-dt" aria-expanded="false"><b>일차별 진도</b><span>${DG.length}일 · ${ids.length}트<i aria-hidden="true">▾</i></span></button><div class="sqn-dl" hidden>${DG.map(dayRow).join('')}</div></div>` : ''}<div class="sqf"></div></div>`
        + (adm ? `<button type="button" class="sq-del" title="이 던전 기록을 공격대에서 빼기" aria-label="공격대에서 빼기" style="position:absolute;top:8px;right:8px;z-index:3;width:24px;height:24px;border:0;border-radius:50%;background:rgba(255,255,255,.75);color:#555;font:inherit;font-size:13px;line-height:24px;padding:0;cursor:pointer;opacity:.55;transition:opacity .2s">✕</button>` : '');
      watchTitle(c);
      c.querySelector('.dtop').addEventListener('click', () => openC(C));
      
      { const t = c.querySelector('.sqn-dt'), l = c.querySelector('.sqn-dl'); if (t) t.addEventListener('click', () => { const o = t.getAttribute('aria-expanded') !== 'true'; t.setAttribute('aria-expanded', o); l.hidden = !o; }); }
      c.querySelectorAll('.sqn-day').forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); const g = DG[+b.dataset.di]; if (g && g.length) openC(C, null, g[g.length - 1]); }));
      { const d = c.querySelector('.sq-del'); if (d) { d.addEventListener('mouseenter', () => d.style.opacity = '1'); d.addEventListener('mouseleave', () => d.style.opacity = '.55'); d.addEventListener('click', async ev => { ev.stopPropagation(); if (!await JamUI.confirm(`${gn ? gn + ' · ' : ''}${C.zone}\n${C.split ? `멤버가 바뀌어 나뉜 카드 ${C.split}장이 한 묶음이라 다 같이 빠져요.\n` : ''}이 던전 기록(${R.length}릴 · ${ids.length}트)을 공격대에서 뺄까?\nACT 기록 자체는 그대로 남아.`, { ok: '빼기' })) return; const pr = sqSave({ del: C.es.map(e => e.k) }); redraw(); pr.then(redraw); }); } }
      grid.appendChild(c);
      // 파티 피드백 미리 계산 (안 눌러도 뒤에서 하나씩) · 카드 아래 작은 표시
      if (window.JamFB && window.JamFB.warm && ids.length) { const st = document.createElement('span'); st.className = 'sq-fb'; (c.querySelector('.sqf') || c).appendChild(st);
        window.JamFB.warm(ids, (k, n) => { st.textContent = k >= n ? '✔ 파티 피드백 준비됨' : `피드백 계산 중 ${k}/${n}`; st.title = k >= n ? '파티 피드백 준비됨' : '파티 피드백 미리 계산 중'; st.classList.toggle('ok', k >= n); }); }
    });
    if (adm) { const n = sqPend().length, bad = SQST.read || SQST.save; const af = SQST.af, at = af ? new Date(af.t).toTimeString().slice(0, 5) : '';
      { const d2 = document.createElement('div'); d2.className = 'sq-af'; d2.style.cssText = 'margin:18px 0 0;text-align:right;font:500 10.5px/1.4 inherit;color:var(--muted,#8a8794);opacity:.55';
        d2.textContent = '자동 담기 확인: ' + (af ? at + ' · ' + (af.why || (af.g.length ? af.g.join(' · ') : '새로 담을 판 없음')) : '아직 안 함') + ' · 저장소 ' + (SQST.read ? '못 읽음' : '읽음') + (SQST.full ? ' · 브라우저 저장 공간 꽉 참' : '') + (SQST.freed ? ' · 임시 보관 ' + Math.round(SQST.freed / 1024) + 'KB 비움' : '') + (SQST.top ? ' · 큰 칸: ' + SQST.top : '') + (SQST.ok ? ' · 마지막 저장 ' + new Date(SQST.ok).toTimeString().slice(0, 5) : '');
        box.appendChild(d2); }
      if (bad || n) { const st = document.createElement('div'); st.className = 'sq-st';
      st.style.cssText = 'margin:0 0 10px;padding:8px 12px;border-radius:10px;font:600 12.5px/1.5 inherit;background:' + (bad ? '#fde8ea;color:#b4232f' : '#eef2ff;color:#3b4bb8');
      st.textContent = (SQST.read ? '공격대 기록을 못 읽음: ' + SQST.read + ' · ' : '') + (SQST.save ? '저장 실패: ' + SQST.save + ' · ' : '') + (n ? '저장 기다리는 변경 ' + n + '개' : '') + (bad ? ' (관리자 토큰·권한 확인)' : ' · 저장 중…');
      box.prepend(st); } }
    el.innerHTML = ''; el.appendChild(box);
  }
  async function mountSummary(el, go, opt) {
    opt = opt || {};
    if (!opt._re && !MOUNTS.some(m => m[0] === el)) MOUNTS.push([el, go, opt]);
    let L0 = []; try { L0 = await list(); } catch (e) { if (!opt.sq) { if (opt.only) el.innerHTML = `<p class="hint" style="color:#c0392b">ACT 기록을 못 읽음: ${esc(e.message)}</p>`; return; } L0 = []; }
    if (!el.isConnected) return;
    if (opt.sq) return mountSquad(el, go, L0); // 공격대는 내 기록이 없어도(방문자) 공개된 묶음으로 보여 줌
    if (!L0.length) { if (opt.only) el.innerHTML = '<p class="hint">아직 ACT 기록 없음. 게임 PC에서 「실시간」 탭으로 ACT에 연결하면 전투마다 쌓임.</p>'; return; }
    if (opt.sq) return mountSquad(el, go, L0);
    const who = '나'; // 사람별 보기는 대시보드에서
    const hasName = (r, n) => n === '전체' || (n === '나' ? true : (r.pt || []).some(p => p[0] === n));
    const jobIn = (r, n) => { const p = (r.pt || []).find(x => x[0] === (n === '나' ? r.mn : n)); return p ? (JOB_KO[p[1]] || p[1]) : ''; };
    const L = L0.filter(r => hasName(r, who));
    const Z = new Map(); L.forEach(r => { const k = r.zone || '기타'; if (!Z.has(k)) Z.set(k, []); Z.get(k).push(r); });
    const box = document.createElement('section'); box.className = 'lv-sum';
    const chips = ['나', ...members(), '전체'].map(n => `<button type="button" class="pl lv-who" data-w="${esc(n)}" aria-pressed="${n === who}" style="display:inline-flex;align-items:center;border:1.5px solid var(--line,#dddbe2);background:${n === who ? 'var(--ink,#16151a)' : 'var(--bg,#f6f5f8)'};color:${n === who ? '#fff' : 'inherit'};border-radius:999px;padding:5px 12px;font:inherit;font-size:13px;font-weight:700;cursor:pointer">${esc(n)}${n !== '나' && n !== '전체' ? ` <small style="opacity:.7;margin-left:4px">${L0.filter(r => hasName(r, n)).length}</small>` : ''}</button>`).join('');
    box.innerHTML = `<h3 class="sec" style="margin-top:4px">전투 기록 <small>${L.length}전투 · 누르면 바로 보기${who !== '나' && who !== '전체' ? ` · ${esc(who)} 기준으로 분석` : ''}</small></h3>
      <div class="dgrid"></div>${L.length ? '' : `<p class="hint">${esc(who)}이(가) 함께한 ACT 기록 없음.</p>`}${opt.only ? '' : '<h3 class="sec" style="margin-top:30px">FFLogs 기록</h3>'}`;
    box.querySelectorAll('.lv-who').forEach(b => b.addEventListener('click', () => { lsSet(WHO_KEY, b.dataset.w); mountSummary(el, go, opt); }));
    const grid = box.querySelector('.dgrid');
    [...Z.entries()].sort((a, b) => Math.max(...b[1].map(x => x.start)) - Math.max(...a[1].map(x => x.start))).forEach(([zn, arr], zi0) => {
      arr.sort((a, b) => b.start - a.start);
      const kind0 = arr.find(x => x.kind && x.kind !== '필드') ? arr.find(x => x.kind && x.kind !== '필드').kind : zoneKind(zn);
      const ally = kind0 === '연합 레이드' || arr.some(x => (x.pt || []).length > 8), kind = ally ? '연합 레이드' : kind0;
      const multi = !ally && (kind === '토벌전' || kind === '레이드'), dun = !multi, items = multi ? pullsOf(arr).reverse() : runsOf(arr).reverse();
      const kills = items.filter(x => x.result === 'kill').length, best = kills ? '클리어' : '최고 ' + Math.min(...items.map(x => x.bossPct != null ? x.bossPct : 100)) + '%';
      // 릴: 한 번 모여서 연달아 트라이한 묶음(앞 트라이 끝나고 3시간 넘게 쉬면 다음 릴)
      const RIL = new Map(), RIN = new Map(); let rils = 0; if (multi) { let pv = null, k = 0; items.slice().reverse().forEach(r => { if (newReel(pv, r)) { rils++; k = 0; } RIL.set(r, rils); RIN.set(r, ++k); pv = r; }); }
      const rilHd = (r, i) => { if (!multi || rils < 1) return ''; const k = RIL.get(r); if (i && RIL.get(items[i - 1]) === k) return ''; const g = items.filter(x => RIL.get(x) === k), gk = g.filter(x => x.result === 'kill').length, gb = gk ? `클리어 ${gk}번` : '최고 ' + Math.min(...g.map(x => x.bossPct != null ? x.bossPct : 100)) + '%', d0 = new Date(g[g.length - 1].start);
        return `<div class="lv-ril" style="display:flex;align-items:center;gap:8px;margin:${i ? 12 : 4}px 0 4px;padding:6px 10px;border-radius:10px;background:rgba(0,0,0,.05);font-size:12.5px"><b style="font-size:13.5px">${k}릴</b><span class="hint">${d0.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' })} ${d0.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })}~</span><span style="margin-left:auto;font-weight:800">${g.length}트 · ${gb}</span></div>`; };
      const c = document.createElement('article'); c.className = 'duty t-' + kind;
      const zi = window.JamZoneImg && window.JamZoneImg(zn); if (zi) { c.classList.add('hasimg'); if (window.JamTint) window.JamTint(c, zi); }
      c.innerHTML = `<button type="button" class="dtop" aria-expanded="false">${zi ? `<div class="dimg" style="background-image:url('${zi}')"></div>` : ''}<header><span class="badge">${kind || "기타"}</span><span class="when">${new Date(arr[0].start).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span></header><h4>${esc(zn)}</h4><p class="stat">${multi && rils ? `<span class="nb"><b>${rils}</b>릴</span> · ` : ''}<span class="nb">${multi ? '트라이' : '입장'} <b>${items.length}</b>번${dun && arr.length > items.length ? ` <small>(전투 ${arr.length})</small>` : ''}</span> · <span class="nb">클리어 <b>${kills}</b>번</span> · <span class="nb"><b>${best}</b></span></p><span class="more2">최신 트라이 열기 →</span></button><div class="dbody" hidden></div>`;
      watchTitle(c);
      const body = c.querySelector('.dbody');
      // 던전은 마지막이 클리어면 중간 잡몹 전투의 남은 체력은 의미 없어서 숨김 (토벌전·레이드는 트라이마다 남은 체력이 중요해서 그대로)
      const quiet = kind === '던전' && arr[0].result === 'kill';
      // 던전 보스 가르기: 이 던전 전투들의 적 최대 HP 하위 25% 값의 3배 이상이면 보스 (쫄 무리는 HP가 훨씬 낮음)
      const hps = arr.map(x => x.hp).filter(h => h > 0).sort((a, b) => a - b), cut = hps.length >= 3 ? hps[Math.floor(hps.length / 4)] * 3 : null;
      const isB = x => cut == null || !(x.hp > 0) || x.hp >= cut;
      const rowBtn = (r, big) => `<button type="button" class="lv-go2"${r._run ? ' data-run="1" aria-expanded="false"' : ''} data-id="${esc(r.lastId || r.id)}" data-m="${esc(r.lastM || r.month)}" style="display:block;width:100%;text-align:left;border:none;background:transparent;padding:${big ? '6px 4px' : '2px 4px 2px 22px'};cursor:pointer;font-size:${big ? 13.5 : 12.5}px${big ? '' : ';opacity:.8'}">${quiet && r.result !== 'kill' ? '' : `<b style="color:${r.result === 'kill' ? '#2e9e55' : '#c0392b'}">${r.result === 'kill' ? clearOf(r.rows ? r.rows.reduce((a, x) => a + (x.deaths || 0), 0) : r.deaths, sizeOf(r)) : (r.bossPct != null ? r.bossPct + '%' : '전멸')}</b>`} ${big ? '' : '└ '}${esc(r.boss || '')}${r._ph ? ` <small class="hint">${r._ph}</small>` : ''} <small class="hint">${new Date(r.start).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })} · ${mmss(r.fightDur || r.dur)}${r.phases > 1 ? ' · 페이즈 ' + r.phases + '개' : ''}${who !== '전체' && jobIn(r, who) ? ' · ' + esc(jobIn(r, who)) : ''}</small></button>`;
      // 페이즈가 여러 개인 판: 마지막(최종) 페이즈를 크게, 앞 페이즈는 아래에 작게 (던전 카드처럼)
      // 트라이 번호(오래된 판 = 1트) 를 왼쪽에 크게
      const num = (i, html) => items.length >= 2 ? html.replace('<button type="button" class="lv-go2"', `<button type="button" class="lv-go2" data-n="${items.length - i}"`).replace(/(<button type="button" class="lv-go2"[^>]*>)/, `$1<span style="display:inline-flex;align-items:center;justify-content:center;min-width:26px;height:22px;margin-right:8px;padding:0 6px;border-radius:8px;background:rgba(0,0,0,.07);font-weight:800;font-size:12px;color:var(--ink,#16151a);vertical-align:middle">${items.length - i}${dun ? '판' : '트'}${rils > 1 ? `<small style="font-weight:700;opacity:.6;margin-left:4px">${RIL.get(items[i])}릴 ${RIN.get(items[i])}트</small>` : ''}</span>`) : html;
      body.innerHTML = items.map((r, i) => rilHd(r, i) + num(i, r.rows && r.rows.length > 1
        ? (dun
          // 던전: 한 번 들어간 것 = 한 판. 맨 위는 마지막 전투(보통 막보), 아래에 그 판의 보스·쫄 전투를 작게
          // 쫄 전투는 빼고 보스만. 판 줄을 누르면 그 판의 보스 목록이 펼쳐지고, 보스를 누르면 그 전투로
          ? (() => { const last = r.rows[r.rows.length - 1], B = r.rows.filter(x => isB(x) || (x === last && x.result !== 'kill')); return rowBtn(Object.assign({}, r, { _run: 1, _ph: `보스 ${B.length} · 전체 시간 <span class="lv-car">▾</span>`, fightDur: r.dur }), true) + `<div class="lv-runb" hidden>${B.slice().reverse().map(x => rowBtn(x, false)).join('')}</div>`; })()
          : rowBtn(Object.assign({}, r, { _ph: `${r.rows.length}페 · 최종` }), true) + r.rows.slice(0, -1).reverse().map((x, k) => rowBtn(Object.assign({}, x, { _ph: `${r.rows.length - 1 - k}페` }), false)).join(''))
        : rowBtn(r, true))).join('');
      // 카드를 누르면 가장 최근 트라이로 바로 이동 → 왼쪽 트라이 서랍으로 옮겨 다님 (아래로 길게 펼치지 않음)
      // 던전은 판마다 보스 전투만 서랍에 (「3판 수전노의 아내」)
      const TL = dun ? items.flatMap((r, i) => { const rs = r.rows || [r], last = rs[rs.length - 1]; return rs.filter(x => isB(x) || (x === last && x.result !== 'kill')).slice().reverse().map(x => ({ id: x.id, m: x.month, n: items.length - i, boss: x.boss || '', lab: `${items.length - i}판 ${x.boss || ''}`, kill: x.result === 'kill', pct: x.bossPct, start: x.start, dur: x.dur })); })
        : items.map((r, i) => ({ id: r.lastId || r.id, m: r.lastM || r.month, n: items.length - i, kill: r.result === 'kill', pct: r.bossPct, start: r.start, zin: zinOf(r) || undefined, pt: r.pt || (r.rows && r.rows.length ? r.rows[r.rows.length - 1].pt : undefined), dur: r.dur || (r.rows ? r.rows.reduce((a, x) => a + (x.dur || 0), 0) : 0) }));
      c.querySelector('.dtop').addEventListener('click', () => { if (!TL.length) return; S.tries = { zone: zn, list: TL }; go(TL[0].id, TL[0].m, who === '나' || who === '전체' ? '' : who); });
      body.querySelectorAll('.lv-go2').forEach(b => b.addEventListener('click', () => { if (b.dataset.run) { const sub = b.nextElementSibling, o = sub.hidden; sub.hidden = !o; b.setAttribute('aria-expanded', o); const c2 = b.querySelector('.lv-car'); if (c2) c2.textContent = o ? '▴' : '▾'; return; } S.tries = { zone: zn, list: items.map((r, i) => ({ id: r.lastId || r.id, m: r.lastM || r.month, n: items.length - i, kill: r.result === 'kill', pct: r.bossPct, start: r.start, dur: r.dur || (r.rows ? r.rows.reduce((a, x) => a + (x.dur || 0), 0) : 0) })) }; go(b.dataset.id, b.dataset.m, who === '나' || who === '전체' ? '' : who); }));
      // 던전·연합 레이드: 같은 보스끼리 모아서 비교 (네임드 / 보스별)
      if (dun) {
        const BB = new Map();
        items.forEach(r => { const rs = r.rows || [r], last = rs[rs.length - 1]; const one = new Map(); rs.filter(x => isB(x) || (x === last && x.result !== 'kill')).forEach(x => one.set(x.boss || '?', x)); one.forEach((x, k) => { const g = BB.get(k) || BB.set(k, { n: k, L: [], off: [] }).get(k); g.L.push(x); g.off.push(x.start - rs[0].start); }); });
        const BL = [...BB.values()].filter(g => g.L.length >= 2).map(g => Object.assign(g, { o: g.off.slice().sort((a, b) => a - b)[Math.floor(g.off.length / 2)] })).sort((a, b) => a.o - b.o);
        if (BL.length && window.JamReview && window.JamReview.compareAct) {
          body.insertAdjacentHTML('afterbegin', `<div class="lv-bcmp" style="margin:6px 0 10px;padding:9px 10px;border-radius:12px;border:1px solid rgba(0,0,0,.08);background:rgba(255,255,255,.8)"><div style="font-size:12.5px;font-weight:800;margin:0 0 6px;color:var(--ac)">${ally ? '네임드' : '보스'}별 트라이 비교 →</div><div style="display:flex;flex-wrap:wrap;gap:5px">${BL.map((g, i) => `<button type="button" data-b="${i}" style="border:1px solid var(--line,#dddbe2);background:var(--card,#fff);border-radius:999px;padding:4px 10px;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;color:var(--ink,#16151a)">${i + 1}. ${esc(g.n)} <small style="opacity:.6">${g.L.length}번</small></button>`).join('')}</div></div>`);
          body.querySelectorAll('.lv-bcmp [data-b]').forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); const g = BL[+b.dataset.b]; const P = g.L.slice().sort((a, b2) => a.start - b2.start).map(x => ({ id: x.id, month: x.month, start: x.start, dur: x.dur, result: x.result, bossPct: x.bossPct, deaths: x.deaths })); window.JamReview.compareAct(`${zn} · ${g.n}`, P); }));
        }
      }
      if (multi && items.length >= 2) {
        body.insertAdjacentHTML('afterbegin', `<button type="button" class="lv-cmp" style="display:block;width:100%;margin:6px 0 8px;padding:9px 12px;border-radius:12px;border:1px solid rgba(0,0,0,.08);background:rgba(255,255,255,.8);font:inherit;font-size:13.5px;font-weight:800;color:var(--ac);cursor:pointer;text-align:left">트라이 ${items.length}번 비교 →</button>`);
        body.querySelector('.lv-cmp').addEventListener('click', () => {
          // FFLogs 비교와 같은 화면으로 (트라이 = 페이즈 묶은 한 판, 마지막 페이즈 기록으로 분석)
          if (window.JamReview && window.JamReview.compareAct) { const P = pullsOf(arr.slice()).sort((a, b) => a.start - b.start).map(r => { const last = r.rows ? r.rows[r.rows.length - 1] : r; return { id: last.id, month: last.month, start: r.start, dur: last.dur, result: r.result, bossPct: r.bossPct, deaths: r.rows ? r.rows.reduce((a, x) => a + (x.deaths || 0), 0) : r.deaths }; }); window.JamReview.compareAct(zn, P); return; }
          const bd = el.closest('.rv-bd') || el; backTo = null; compare(bd, zn, arr.slice(), () => { if (window.JamReview && window.JamReview.isOpen()) window.JamReview.open('logs'); });
        });
      }
      if (zi0 >= 12) { c.hidden = true; c.classList.add('lv-old'); }
      grid.appendChild(c);
    });
    // 최근 12곳만 먼저 · 나머지는 버튼으로 (지난 기록이 사라진 것처럼 보이지 않게)
    if (Z.size > 12) {
      const mb = document.createElement('button'); mb.type = 'button'; mb.className = 'dbtn lv-more';
      mb.style.cssText = 'display:block;margin:12px auto 0;padding:8px 18px;border-radius:999px;font-weight:700;cursor:pointer';
      mb.textContent = `지난 기록 더 보기 (${Z.size - 12}곳)`;
      mb.addEventListener('click', () => { const hid = grid.querySelectorAll('.lv-old[hidden]'); const open = hid.length > 0; grid.querySelectorAll('.lv-old').forEach(x => { x.hidden = !open; }); mb.textContent = open ? '지난 기록 접기' : `지난 기록 더 보기 (${Z.size - 12}곳)`; });
      grid.after(mb);
    }
    if (!el.isConnected) return;
    if (opt.only) { el.innerHTML = ''; el.appendChild(box); return; }
    el.querySelectorAll('.lv-sum').forEach(x => x.remove());
    el.prepend(box);
  }
  /* 한 판(트라이) 묶기: 토벌전·레이드에서 페이즈가 넘어갈 때 잠깐 전투가 끊겨 ACT 기록이 둘로 나뉜 경우,
   * 같은 인스턴스 안(들어온 시각이 같음 · 옛 기록은 15분 안)이고 앞 기록에서 전멸도 클리어도 안 했으면 같은 판(1페→2페, 사이 컷신 포함)으로 봄 */
  // 클리어 세분: 파티 사망 0 = 완벽, 인원의 1/4 이하 = 무난, 그 이상 = 간신히
  const clearOf = (deaths, size) => deaths == null ? '클리어' : deaths === 0 ? '완벽 클리어' : deaths / Math.max(1, size || 8) <= 0.25 ? '무난 클리어' : '간신히 클리어';
  const sizeOf = r => (r.pt && r.pt.length) || 8;
  /* 던전 한 판 묶기: 같은 입장(들어온 시각 zin이 같음). 옛 기록처럼 zin이 없으면 앞 전투가 끝나고 20분 안이면 같은 판 */
  function runsOf(rows) {
    const A = rows.slice().sort((a, b) => a.start - b.start), out = [];
    A.forEach(r => {
      const p = out[out.length - 1], pe = p ? p.start + p.dur : 0;
      const nm = (r.pt || []).map(q => q[0]);
      // 같은 입장 → 같은 판. 프라이토리움처럼 던전 안에서 맵이 바뀌면 입장 시각이 새로 찍히므로, 20분 안이고 파티가 거의 같으면 같은 판
      // (전투에 일부만 끼어 파티가 덜 찍힌 기록도 있어서: 이 전투 인원의 3/4 이상이 그 판 사람이면 같은 판)
      const samePt = p && (!nm.length || !p._nm.size || nm.filter(n => p._nm.has(n)).length >= Math.ceil(nm.length * 0.75));
      const same = p && ((p.zin != null && r.zin != null && p.zin === r.zin) || (r.start - pe < 20 * 60000 && samePt));
      if (same) { p.rows.push(r); p.dur = r.start + r.dur - p.start; p.result = r.result; p.bossPct = r.bossPct; p.boss = r.boss; p.deaths = (p.deaths || 0) + (r.deaths || 0); p.lastId = r.id; p.lastM = r.month; p.fightDur = (p.fightDur || 0) + r.dur; nm.forEach(n => p._nm.add(n)); }
      else out.push(Object.assign({}, r, { rows: [r], fightDur: r.dur, lastId: r.id, lastM: r.month, _nm: new Set(nm) }));
    });
    return out;
  }
  function pullsOf(rows) {
    const A = rows.slice().sort((a, b) => a.start - b.start), out = [];
    A.forEach(r => {
      const p = out[out.length - 1], pe = p ? p.start + p.dur : 0;
      const half = Math.ceil(((p && p.pt || []).length || 8) / 2);
      // 같은 판: 같은 인스턴스 · 또는 15분 안 (알테마 파괴작전처럼 1페가 끝나면 다른 맵으로 옮겨 2페를 하는 것 포함 — 아래에서 전멸 안 했을 때만)
      const sameInst = p && ((p.zin != null && r.zin != null && p.zin === r.zin) || r.start - pe < 15 * 60000);
      const notWiped = p && (p.lastWiped != null ? !p.lastWiped : (p.lastDeaths == null || p.lastDeaths < half));
      if (p && p.result !== 'kill' && r.start - pe >= -2000 && sameInst && notWiped) {
        p.rows.push(r); p.dur = r.start + r.dur - p.start; p.result = r.result; p.bossPct = r.bossPct; p.boss = r.boss; p.phases += (r.phases || 1); p.deaths = (p.deaths || 0) + (r.deaths || 0); p.lastId = r.id; p.lastM = r.month; p.lastDeaths = r.deaths; p.lastWiped = r.wiped; p.fightDur = (p.fightDur || 0) + r.dur;
      } else out.push(Object.assign({}, r, { rows: [r], fightDur: r.dur, phases: r.phases || 1, lastId: r.id, lastM: r.month, lastDeaths: r.deaths, lastWiped: r.wiped }));
    });
    return out;
  }
  /* ---------- 트라이 비교 (같은 지역 여러 판) ---------- */
  const hhmm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  async function loadAll(rows) {
    const out = new Array(rows.length);
    for (let i = 0; i < rows.length; i += 6) await Promise.all(rows.slice(i, i + 6).map(async (r, k) => { try { out[i + k] = await getSum(r.id, r.month); } catch (e) { out[i + k] = null; } }));
    return out;
  }
  function tryStats(sums) {
    const AB = new Map(), PP = new Map();
    const ab = n => AB.get(n) || AB.set(n, { n, d: 0, dBy: new Map(), s: 0, sBy: new Map() }).get(n);
    const pp = n => PP.get(n) || PP.set(n, { n, job: '', d: 0, first: 0, s: 0, tries: 0 }).get(n);
    sums.forEach(s => {
      if (!s) return;
      try { if (window.JamActFight && window.JamActFight.clean) window.JamActFight.clean(s); } catch (e) { } // 요정·힐러 기술은 사망 원인에서 뺌
      (s.players || []).forEach(p => { const q = pp(p.name); q.tries++; q.job = p.job || q.job; (p.taken || []).filter(x => (window.JAM_MECH ? JAM_MECH.soloMiss(s, x) : x.solo) && x.n && !/^(공격|attack|unknown_|이름 없는 기술)/i.test(x.n)).forEach(x => { const a = ab(x.n); a.s += x.hits; a.sBy.set(p.name, (a.sBy.get(p.name) || 0) + x.hits); q.s += x.hits; }); });
      const D = (s.deaths || []).slice().sort((a, b) => a.t - b.t);
      D.forEach((d, i) => { const a = ab(d.by || '?'); a.d++; a.dBy.set(d.name, (a.dBy.get(d.name) || 0) + 1); const q = pp(d.name); q.d++; if (!i) q.first++; });
    });
    return { AB: [...AB.values()].sort((a, b) => (b.d * 3 + b.s) - (a.d * 3 + a.s)), PP: [...PP.values()].sort((a, b) => (b.d * 3 + b.s + b.first * 2) - (a.d * 3 + a.s + a.first * 2)) };
  }
  /* 트라이 비교: 파티원 점수를 트라이마다 (대시보드와 같은 점수 · 저장해 둔 건 다시 안 셈) */
  // 점수 저장 칸 이름·버전은 review-fight.js(JamFight) 하나에서 (대시보드와 같은 값)
  async function partyScores(el, PU, sumOf, again) {
    const box = el.querySelector('.lv-psc'); if (!box || !window.JamFight || !window.JamFight.scoreAct || !window.JamActFight) { if (box) box.remove(); return; }
    const ACT_SC = window.JamFight.ACT_SC, ACT_V = window.JamFight.SCORE_V;
    const C = lsGet(ACT_SC, {}), msg = box.querySelector('.lv-pscm');
    const ids = PU.map(r => r.rows ? r.rows[r.rows.length - 1].id : r.id);
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i], c = C[id]; if (c && c.v === ACT_V && !c.err && c.party && c.party.length) continue; // 오류·빈 결과는 여기선 바로 다시 계산 (지금 이 판들을 보고 있으니까)
      const sum = sumOf.get(id); if (!sum) continue;
      if (msg) msg.textContent = `점수 계산하는 중… ${i + 1} / ${ids.length}`;
      try {
        const meN = ((sum.players || []).find(p => p.me) || {}).name || sum.me || '';
        const x = await window.JamFight.scoreAct(sum, meN);
        const kind = sum.kind || zoneKind(sum.zone);
        C[id] = { v: ACT_V, id, month: sum.month, at: sum.start, zone: sum.zone && sum.zone.name, kind, boss: (sum.zone && sum.zone.name) || '', fightBoss: sum.boss, kill: sum.result === 'kill', pct: sum.bossPct, dur: sum.dur, me: meN, party: x ? x.party : [] };
      } catch (e) { C[id] = { v: ACT_V, id, err: e.message, errAt: Date.now(), party: [] }; }
      if (!box.isConnected) return;
      await new Promise(r => setTimeout(r, 0));
    }
    lsSet(ACT_SC, C);
    if (!box.isConnected) return;
    // 사람(행) × 트라이(열)
    const people = new Map();
    ids.forEach((id, i) => ((C[id] && C[id].party) || []).forEach(q => { const m = people.get(q.name) || people.set(q.name, { name: q.name, job: q.job, role: q.role, me: q.me, s: [] }).get(q.name); m.s[i] = q; }));
    const P = [...people.values()].filter(m => m.me || !AU() || AU().seeScore(m.name)).sort((a, b) => ({ T: 0, H: 1, D: 2 }[a.role] - { T: 0, H: 1, D: 2 }[b.role]) || a.name.localeCompare(b.name));
    if (!P.length) { box.querySelector('.lv-pscm').textContent = '점수를 못 냄'; return; }
    const col = v => v == null ? '' : v >= 80 ? '#1f8a55' : v >= 60 ? '#b86b00' : '#c0283a';
    const avg = a => { const v = a.filter(x => x).map(x => x.score); return v.length ? Math.round(v.reduce((x, y) => x + y, 0) / v.length) : null; };
    const trend = a => { const v = a.filter(x => x).map(x => x.score); if (v.length < 4) return ''; const h = Math.floor(v.length / 2), f = v.slice(0, h).reduce((x, y) => x + y, 0) / h, l = v.slice(-h).reduce((x, y) => x + y, 0) / h, d = Math.round(l - f); return d >= 3 ? `<b style="color:#1f8a55">▲${d}</b>` : d <= -3 ? `<b style="color:#c0283a">▼${-d}</b>` : '<span class="hint">-</span>'; };
    box.innerHTML = `<h3 style="margin:0 0 6px">파티원 점수 <small class="hint">트라이마다 같은 기준(100점) · 칸을 누르면 그 판 그 사람 개인 코칭 · ✕ = 그 판에서 사망 · 회색 ✕ = 전멸이 시작된 뒤 사망(점수에서 안 셈)</small></h3>
      <div style="overflow-x:auto"><table style="border-collapse:collapse;font-size:13px;min-width:100%"><tr style="color:var(--sub,#6f6c78);font-size:11.5px"><th style="text-align:left;padding:4px 6px;position:sticky;left:0;background:var(--card,#fff)">이름</th><th style="padding:4px 6px">평균</th><th style="padding:4px 6px">흐름</th>${ids.map((id, i) => `<th style="padding:4px 4px;min-width:34px">${i + 1}${PU[i].result === 'kill' ? '<span style="color:#1f8a55">★</span>' : ''}</th>`).join('')}</tr>
      ${P.map(m => `<tr style="border-top:1px solid var(--line,#dddbe2)"><td style="padding:6px;white-space:nowrap;position:sticky;left:0;background:var(--card,#fff)"><b>${esc(m.name)}</b>${m.me ? ' <span class="hint">(나)</span>' : ''} <small class="hint">${esc(m.job || '')}</small></td><td style="text-align:center;font-weight:900;color:${col(avg(m.s))}">${avg(m.s) ?? '-'}</td><td style="text-align:center">${trend(m.s)}</td>
        ${ids.map((id, i) => { const q = m.s[i]; return `<td style="text-align:center;padding:2px"><button type="button" class="lv-ps" data-id="${esc(id)}" data-m="${esc((C[id] || {}).month || '')}" data-who="${esc(m.name)}" ${q ? '' : 'disabled'} style="border:0;border-radius:8px;padding:4px 2px;width:100%;min-width:30px;font:inherit;font-weight:800;cursor:pointer;background:${q ? col(q.score) + '1f' : 'transparent'};color:${q ? col(q.score) : 'var(--sub,#6f6c78)'}">${q ? q.score + (q.deaths ? '<sup style="color:#c0283a">✕</sup>' : q.tail ? '<sup style="color:#8a8796" title="전멸이 시작된 뒤 쓰러짐 · 점수에서 안 셈">✕</sup>' : '') : '·'}</button></td>`; }).join('')}</tr>`).join('')}</table></div>`;
    box.querySelectorAll('.lv-ps').forEach(b => b.addEventListener('click', () => { backTo = again; host = el; openFight(b.dataset.id, b.dataset.m, b.dataset.who); }));
  }
  async function compare(el, zone, rows, back) {
    rows.sort((a, b) => a.start - b.start);
    el.innerHTML = '<p class="hint">트라이 기록 불러오는 중…</p>';
    const sums = await loadAll(rows), st = tryStats(sums), nl = (a) => window.JamNoteLink ? window.JamNoteLink.btns(zone, a) : '';
    const PU = pullsOf(rows), sumOf = new Map(rows.map((r, i) => [r.id, sums[i]]));
    const top = PU.map((r, i) => ({ r, s: { deaths: r.rows.flatMap(x => { const sm = sumOf.get(x.id); return sm ? (sm.deaths || []).map(d => Object.assign({}, d, { t: d.t + (x.start - r.start) })) : []; }) }, i })), best = Math.min(...PU.map(r => r.result === 'kill' ? 0 : (r.bossPct != null ? r.bossPct : 100)));
    const W = 640, H = 150, bw = Math.max(6, Math.min(36, (W - 40) / PU.length - 4));
    const bars = top.map(({ r }, i) => { const v = r.result === 'kill' ? 100 : 100 - (r.bossPct != null ? r.bossPct : 100), h = v / 100 * (H - 30), x = 30 + i * (bw + 4); return `<rect x="${x}" y="${H - 20 - h}" width="${bw}" height="${Math.max(1, h)}" rx="3" fill="${r.result === 'kill' ? '#2e9e55' : '#7b68d6'}"><title>${i + 1}트 · ${r.result === 'kill' ? '클리어' : '보스 ' + r.bossPct + '% 남음'}</title></rect>${PU.length <= 24 ? `<text x="${x + bw / 2}" y="${H - 6}" text-anchor="middle" font-size="10" fill="currentColor" opacity=".6">${i + 1}</text>` : ''}`; }).join('');
    const topAb = st.AB[0];
    el.innerHTML = `<div class="row" style="margin:0 0 12px"><button type="button" class="dbtn lv-bk">← 내 기록</button></div>
      <h2 class="dtitle" style="margin:0">${esc(zone)} <small class="hint">트라이 ${PU.length}번 비교</small></h2>
      <p class="hint">${hhmm(rows[0].start)} ~ ${hhmm(rows[rows.length - 1].start + rows[rows.length - 1].dur)} · 클리어 ${PU.filter(r => r.result === 'kill').length}번 · 최고 ${best === 0 ? '클리어' : '보스 ' + best + '% 남음'}</p>
      ${topAb ? `<section class="fb" style="margin:14px 0"><h3 style="margin:0 0 6px">가장 많이 막힌 기믹: 「${esc(topAb.n)}」${nl(topAb.n)}</h3><p style="margin:0">사망 ${topAb.d}번${topAb.s ? ` · 혼자 맞음 ${topAb.s}번` : ''} · 주로 ${[...topAb.dBy, ...topAb.sBy].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, v]) => `${esc(n)} ${v}`).join(', ')}</p></section>` : ''}
      <section class="lv-psc" style="margin-top:14px"><h3 style="margin:0 0 6px">파티원 점수 <small class="hint">트라이마다 같은 기준(100점) · 칸을 누르면 그 판 그 사람 개인 코칭</small></h3><p class="hint lv-pscm">점수 계산하는 중…</p></section>
      <section style="margin-top:14px"><h3 style="margin:0 0 6px">트라이별 진행도 <small class="hint">막대가 높을수록 보스를 많이 깎음 · 초록 = 클리어</small></h3><svg viewBox="0 0 ${Math.max(W, 40 + PU.length * (bw + 4))} ${H}" style="width:100%;max-width:900px;height:auto;color:var(--ink,#16151a)">${[25, 50, 75, 100].map(v => `<line x1="26" x2="100%" y1="${H - 20 - v / 100 * (H - 30)}" y2="${H - 20 - v / 100 * (H - 30)}" stroke="currentColor" opacity=".08"/><text x="22" y="${H - 16 - v / 100 * (H - 30)}" text-anchor="end" font-size="9" fill="currentColor" opacity=".5">${v}</text>`).join('')}${bars}</svg></section>
      <section style="margin-top:14px"><h3 style="margin:0 0 6px">기믹별 <small class="hint">사망 × 3 + 혼자 맞은 횟수 순</small></h3><table style="width:100%;border-collapse:collapse;font-size:13.5px"><tr style="text-align:left;color:var(--sub,#6f6c78)"><th>공격</th><th>사망</th><th>혼자 맞음</th><th>누가</th></tr>
        ${st.AB.slice(0, 14).map(a => `<tr style="border-top:1px solid var(--line,#dddbe2)"><td style="padding:6px 4px"><b>${esc(a.n)}</b>${nl(a.n)}</td><td>${a.d || ''}</td><td>${a.s || ''}</td><td class="hint">${[...new Map([...a.dBy].concat([...a.sBy].map(([k, v]) => [k, (a.dBy.get(k) || 0) + v])))].sort((x, y) => y[1] - x[1]).slice(0, 4).map(([n, v]) => `${esc(n)} ${v}`).join(' · ')}</td></tr>`).join('')}</table></section>
      <section style="margin-top:14px"><h3 style="margin:0 0 6px">사람별</h3><table style="width:100%;border-collapse:collapse;font-size:13.5px"><tr style="text-align:left;color:var(--sub,#6f6c78)"><th>이름</th><th>사망</th><th>첫 번째로 쓰러짐</th><th>혼자 맞음</th><th>참여</th></tr>
        ${st.PP.map(q => `<tr style="border-top:1px solid var(--line,#dddbe2)"><td style="padding:6px 4px"><b>${esc(q.n)}</b> <small class="hint">${esc(JOB_KO[q.job] || q.job)}</small></td><td>${q.d || ''}</td><td>${q.first || ''}</td><td>${q.s || ''}</td><td>${q.tries}판</td></tr>`).join('')}</table></section>
      <section style="margin-top:14px"><h3 style="margin:0 0 6px">트라이 목록</h3>${top.slice().reverse().map(({ r, s, i }) => { const D = (s && s.deaths || []).slice().sort((a, b) => a.t - b.t); return `<button type="button" class="lv-go3" data-id="${esc(r.lastId || r.id)}" data-m="${esc(r.lastM || r.month)}" style="display:flex;gap:10px;width:100%;text-align:left;border:none;background:transparent;padding:7px 4px;cursor:pointer;font-size:13.5px;border-top:1px solid var(--line,#dddbe2)"><b style="min-width:34px">${i + 1}트</b><b style="min-width:64px;color:${r.result === 'kill' ? '#2e9e55' : '#c0392b'}">${r.result === 'kill' ? clearOf(r.rows ? r.rows.reduce((a, x) => a + (x.deaths || 0), 0) : r.deaths, sizeOf(r)) : (r.bossPct != null ? r.bossPct + '%' : '전멸')}</b><span class="hint">${hhmm(r.start)} · ${mmss(r.dur)}${r.phases > 1 ? ` · 페이즈 ${r.phases}개` : ''} · 사망 ${D.length}${D[0] ? ` · 첫 사망 ${mmss(D[0].t)} ${esc(D[0].name)} ← ${esc(D[0].by)}` : ''}</span></button>`; }).join('')}</section>`;
    el.querySelector('.lv-bk').addEventListener('click', back);
    partyScores(el, PU, sumOf, () => compare(el, zone, rows, back));
    el.querySelectorAll('.lv-go3').forEach(b => b.addEventListener('click', () => { backTo = () => compare(el, zone, rows, back); host = el; openFight(b.dataset.id, b.dataset.m); }));
    if (window.JamNoteLink) window.JamNoteLink.bind(el);
  }

  /* ---------- 내 기록 정리: 7일 지난 판은 지움 (공격대에 넣은 판은 영구 보관) · 관리자로 열 때 하루 한 번 ----------
   * 남기는 판: 저장소 공격대 목록 + 이 PC에만 있는(저장 못 한) 공격대 묶음 + 그 판들의 다른 페이즈
   * 하루 여유를 더 둠(8일 넘은 판만) · 공격대 「＋ 전투 추가」 칸이나 전투 화면이 열려 있으면 미룸
   * 지울 목록은 커밋 직전의 최신 목록·공격대로 다시 계산 (그사이 다른 PC가 담은 판을 지우지 않게) */
  const KEEP_DAYS = 7, PRUNE_KEY = 'jamkeon.act.pruneDay'; let pruneT = null;
  const pruneBusyUI = () => typeof document !== 'undefined' && !!document.querySelector('.sq-form:not([hidden]), .af-main, .lv-tr, .lv-back');
  function pruneKeep(list, squad, local) {
    const keep = new Set(local || []); (squad || []).forEach(e => sqIdsOf(e).forEach(x => keep.add(x.id)));
    // 여러 페이즈 판: 한 페이즈라도 남기면 같은 판 페이즈를 전부 남김 (예전에 마지막 페이즈 id만 담긴 묶음 포함)
    const Z = new Map(); list.forEach(r => { const k = r.zone || ''; (Z.get(k) || Z.set(k, []).get(k)).push(r); });
    Z.forEach(rs => pullsOf(rs).forEach(p => { if ((p.rows || []).some(r => keep.has(r.id))) p.rows.forEach(r => keep.add(r.id)); }));
    return keep;
  }
  async function pruneOld(force) {
    const data = D(); if (!data || !data.bulk) return 0;
    const today = dayKey(Date.now()); if (!force && lsGet(PRUNE_KEY, '') === today) return 0;
    if (pruneBusyUI()) { clearTimeout(pruneT); pruneT = setTimeout(() => { pruneOld(force).catch(() => {}); }, 10 * 60000); return 0; }
    if (sqPend().length) await sqFlush(); // 저장 못 한 공격대 묶음부터 다시 저장해 봄
    const local = new Set(); (lsGet(SQ_KEY, []) || []).forEach(e => sqIdsOf(e).forEach(x => local.add(x.id)));
    sqPend().forEach(op => (Array.isArray(op.add) ? op.add : []).forEach(e => sqIdsOf(e).forEach(x => local.add(x.id))));
    let n = 0;
    await data.bulk(async ({ get }) => {
      const sj = await get('squad.json'); if (!sj || !Array.isArray(sj.list)) return null; // 공격대 목록을 확실히 못 읽으면 아무것도 안 지움
      const cur = await get('index.json'), list = (cur && cur.list) || [];
      const keep = pruneKeep(list, sj.list, local), cut = Date.now() - (KEEP_DAYS + 1) * 864e5;
      const old = list.filter(r => (r.start || 0) + (r.dur || 0) < cut && !keep.has(r.id)); n = old.length; if (!n) return null;
      const ids = new Set(old.map(r => r.id));
      return { del: old.map(r => `fights/${r.month}/${r.id}.json`), put: { 'index.json': JSON.stringify({ v: 1, list: list.filter(r => !ids.has(r.id)) }) } };
    }, null, `내 기록 정리: ${KEEP_DAYS}일 지난 판 지움`);
    if (n) { listCache = null; refreshViews(); }
    lsSet(PRUNE_KEY, today); return n;
  }
  setTimeout(() => { pruneOld().catch(() => {}); }, 15000);


  function openIn(el, id, month, who, mode) { host = el; modeNext = mode || null; openFight(id, month, who); }

  window.JamLive = { slotMap, _sq: { apply: sqApply, idsOf: sqIdsOf, keep: pruneKeep, pend: sqPend, flush: sqFlush, save: sqSave, publish: sqPublish, summarize, idxUpdate }, pruneOld, PARSER_V, clearOf, useOverlay, importLog, compare, getSum, zoneKind, setBack: f => { backTo = f; }, members, setMembers, ckGet, ckSet, canShare: () => !!D(), openTry, sq2: { status: sq2Status, migrate: sq2Migrate, groupOf: id => SQF.get(id) || null, file: SQ2F }, render, feed, connect, stop, list, mountSummary, isSq, sqLoad, sqGroups: () => sqGroups || [], openIn, get state() { return S; }, _end: () => S.fight && endFight(S.fight.last, 'test'), _dmgOf: dmgOf };
})();
