/* 🛡️ 장비 — 입구 「장비」 아이콘 페이지 (S2)
 *   window.JamGear.mount(el) / unmount() — hub.js 가 처음 누를 때 이 파일을 받아 부름 (quest.js 와 같은 구조 · open/hide 도 같은 뜻)
 *   탭: 🎓 직업 가이드(job.js) · 👑 BiS(① 콘텐츠: 현재 레이드 · 진행용 · 절 7개 · 파생 던전 → ② 직업 → ③ 세트 → 장비창 모양 자세히)
 *       · 📋 계산표(기본 = 게임 장비창 모양: 왼쪽 무기·머리·몸통·손·다리·발 / 가운데 능력치 / 오른쪽 방패·귀걸이·목걸이·팔찌·반지 · 「표로 보기」 = 부위 × 능력치 표 · 비교 열)
 *       · ⚖️ 비교(거울 장비창: A 와 B 를 마주 놓고 칸마다 「이 칸만 바꾸면 몇 %」 · 능력치 줄다리기 막대 · 이것부터 · 업그레이드 길)
 *       · 📚 강의(12강 = 기초반 1~4 · 중급반 5~8 · 고급반 9~12) — 옛 「단계별」 탭은 BiS · 계산표 · 비교 세 탭으로 나눔 (저장된 S.tab='wiz' 는 단계에 맞는 탭으로 옮김)
 *   직업 아이콘 순서: 방어 → 근거리 → 원거리 → 마법 → 회복
 *   데이터: data/gear/items.json · bis.json · jobs.json · materia.json · food.json · lectures.json (tools/gear-build.js — 수치는 게임 데이터, 이름은 한섭 번호로 맞춤)
 *   계산: 레벨 100 식 (MAIN 440 · SUB 420 · DIV 2780) — 아래 CORE (node 로 불러 검증할 수 있게 module.exports 도 함)
 *   저장: 로그인 + gear.save 면 계정(/api/gear · 본인 것만), 아니면 이 브라우저(localStorage 'jamkeon.gear')
 *   권한: gear(입구) · gear.calc(표 편집) · gear.bis(BiS 주소 불러오기) · gear.save(계정 저장)
 *   기대값: 한 방(r.dmg) × (속도 0 GCD ÷ 지금 GCD) = r.score (추정) — 세트 카드 · A−B · 「이것부터」 · 계산표가 이 값을 씀
 *   반지 두 칸은 묶음으로 비교(alignRings) · 유일 반지는 두 칸에 같이 못 낌 · 내 장비 덮어쓰기는 알림의 「되돌리기」로 한 벌 되돌림
 *   세트 묶음: BiS · 진행용(진행용 · 1주차) · 절(절마다) · 파생 던전 — 절 · 파생 던전 세트는 레벨 · 아이템 레벨 동기화로 계산(set.lv · set.sy)
 *     내 장비는 목표(비교 대상) 세트의 동기화 조건으로 같이 계산 · 세트 키는 원본 번호(s.id)로 고정
 *     절 칩은 7개 모두 늘 보임: 세트 없는 동기화 절은 「세트 없음」 안내 · 동기화 없는 절은 BiS 묶음 세트를 보여 줌(st.alt)
 *     set.cx === 2: 같은 방어구 직업(set.dj)의 원본 절 세트에서 무기만 바꾼 계산 세트 (tools/gear-build.js)
 *   내 장비 여러 벌: 직업마다 3벌까지(S.my[직업] = [{ n, it, f }] · 지금 고른 벌 S.mi) — 키 'm0'~'m2' 로 A/B · 비교 칩에 들어감
 *     옛 저장 모양(S.my[직업] = { it, f })은 읽을 때 한 벌짜리 목록으로 바꿈 · 서버(/api/gear)도 두 모양을 다 받음
 *   공유 주소: 내 장비 한 벌을 주소 뒤(?gear=…)에 담아 보냄 — 서버에 저장하지 않음 · 받은 사람은 「직업」을 열면 B 로 비교
 */
(() => {
  'use strict';
  /* ================= 계산 (화면 없이도 돌아감) ================= */
  const CORE = (() => {
    const fl = Math.floor;
    const SUBK = ['crt', 'dh', 'det', 'sks', 'sps', 'ten', 'pie'], MAINK = ['str', 'dex', 'vit', 'int', 'mnd'];
    function mk(D) {
      const C = D.jobs.c, I = {}, M = {}, MI = {}, F = {}, J = {};
      for (const x of D.items.it) I[x.i] = x;
      for (const m of D.materia.m) { M[m.k] = m; MI[m.i] = m; }
      for (const f of D.food.f) F[f.i] = f;
      for (const j of D.jobs.j) J[j.a] = j;
      // 레벨별 상수 (C.lv[레벨] = { MAIN, SUB, DIV, apT, ap }) · 없으면 레벨 100 (C 그대로)
      const LV = C.lv || {};
      const LC = lv => (lv && LV[lv]) ? Object.assign({}, C, LV[lv], { lv }) : C;
      // 상시 가속은 레벨에 따라 다를 수 있음 (job.hl[레벨] — 예: 몽크는 레벨 76 특성 전까지 15%) · 없으면 job.hs
      const hsOf = (job, L) => (job.hl && L && L.lv && job.hl[L.lv] != null) ? job.hl[L.lv] : (job.hs || 0);
      // 아이템 레벨 동기화 상한 (D.items.sc[동기화 아이템 레벨][칸 번호:BaseParamModifier] = { 능력치: 상한 })
      const SCT = D.items.sc || {};
      const SLOTN = { oh: 2, hd: 3, bd: 4, hn: 5, lg: 7, ft: 8, ea: 9, nk: 10, wr: 11, rg: 12 };
      const slotN = x => x.s === 'wp' ? (x.h2 ? 13 : 1) : SLOTN[x.s];
      const isSynced = (x, cx) => !!(cx && cx.sy && (x.l > cx.sy || (x.e || 100) > (cx.lv || 100)));
      const syncCap = (x, cx) => { const t = SCT[cx.sy]; return (t && t[slotN(x) + ':' + (x.bm || 0)]) || null; };
      const cap = (x, k) => x ? (typeof x.cp === 'number' ? x.cp : (x.cp && x.cp[k]) || 0) : 0;
      const critRate = (c, L) => { L = L || C; return fl(200 * (c - L.SUB) / L.DIV + 50) / 1000; };
      const critMult = (c, L) => { L = L || C; return (1400 + fl(200 * (c - L.SUB) / L.DIV)) / 1000; };
      const dhRate = (d, L) => { L = L || C; return fl(550 * (d - L.SUB) / L.DIV) / 1000; };
      const autoDh = (d, L) => { L = L || C; return fl(140 * (d - L.SUB) / L.DIV) / 1000; };
      const detMult = (d, L) => { L = L || C; return (1000 + fl(140 * (d - L.MAIN) / L.DIV)) / 1000; };
      const tenMult = (t, L) => { L = L || C; return (1000 + fl(112 * (t - L.SUB) / L.DIV)) / 1000; };
      const gcd = (spd, hs, L) => { L = L || C; return fl(fl(fl((1000 - fl(130 * (spd - L.SUB) / L.DIV)) * 2500 / 1000) * (100 - (hs || 0)) / 100) / 10) / 100; };
      const wdMult = (job, wd, L) => { L = L || C; return fl(L.MAIN * job.mod[job.ms] / 1000 + wd) / 100; };
      const apMult = (job, ap, L) => { L = L || C; return (Math.trunc((job.r === 't' ? L.apT : L.ap) * (ap - L.MAIN) / L.MAIN) + 100) / 100; };
      // 다음 GCD 계단까지 더 필요한 속도
      const nextTier = (spd, hs, L) => { const g = gcd(spd, hs, L); for (let d = 1; d <= 600; d++) if (gcd(spd + d, hs, L) < g) return d; return 0; };
      // 보조 능력치 계단: 다음 계단까지 더 필요한 값(next) · 지금 계단을 넘고 남는 값(over = 빼도 효과가 그대로인 점수)
      //   계수는 각 식의 버림 단위(극대 200 · 직격 550 · 의지 140 · 불굴 112 · 신앙 150) · 속도는 GCD 계단
      const TIERC = { crt: 200, dh: 550, det: 140, ten: 112, pie: 150 };
      function tier(job, k, v, L) {
        L = L || C;
        const f = k === job.sp ? (x => gcd(x, hsOf(job, L), L)) : TIERC[k] ? (x => fl(TIERC[k] * (x - ((k === 'det' || k === 'pie') ? L.MAIN : L.SUB)) / L.DIV)) : null;
        if (!f) return null;
        const f0 = f(v); let next = 0, over = 0;
        for (let d = 1; d <= 800; d++) if (f(v + d) !== f0) { next = d; break; }
        for (let d = 1; d <= 800 && v - d >= 0; d++) { if (f(v - d) !== f0) break; over = d; }
        return { next, over };
      }
      // 세트·조건의 동기화: { lv: 레벨, sy: 아이템 레벨 } — 없으면 레벨 100 · 동기화 없음
      const ctxOf = s => (s && (s.lv || s.sy)) ? { lv: s.lv || 100, sy: s.sy || 0 } : null;
      // 한 칸의 실제 능력치: 동기화되면 상한까지 깎이고 마테리아는 효과가 없음 (게임 규칙)
      function slotStats(x, e, cx) {
        const base = Object.assign({}, x.p);
        if (e.rs) for (const k in e.rs) base[k] = (base[k] || 0) + (e.rs[k] | 0);
        let wd = x.wd ? x.wd.slice() : null;
        if (isSynced(x, cx)) {
          const t = syncCap(x, cx) || {};
          for (const k in base) if (t[k] != null) base[k] = Math.min(base[k], t[k]);
          if (wd) wd = [t.wdP != null ? Math.min(wd[0], t.wdP) : wd[0], t.wdM != null ? Math.min(wd[1], t.wdM) : wd[1]];
          return { base, wd, add: {}, waste: 0, sync: true };
        }
        const add = {};
        for (const c of e.m || []) { const m = M[c]; if (m) add[m.p] = (add[m.p] || 0) + m.v; }
        let w = 0; const real = {};
        for (const k in add) { const r = Math.max(0, Math.min(add[k], cap(x, k) - (base[k] || 0))); w += add[k] - r; real[k] = r; }
        return { base, wd, add: real, waste: w, sync: false };
      }
      // 세트 = { it:{ 부위:{ i, m:['crt12',...], rs:{crt..} } }, f:음식 번호, lv?, sy? } · o = { race:{str..}, pb, cx:{lv,sy} }
      function calc(job, set, o) {
        o = o || {};
        const cx = o.cx !== undefined ? o.cx : ctxOf(set);
        const L = LC(cx && cx.lv);
        const pb = o.pb != null ? o.pb : C.pb, race = o.race || {};
        const g = {}; for (const k of MAINK.concat(SUBK)) g[k] = 0;
        let wd = 0, waste = 0, ilSum = 0, ilN = 0, two = false, hasOh = false; const wslot = {}, sst = {}, synced = {};
        const it = (set && set.it) || {};
        for (const sl in it) {
          const e = it[sl]; const x = e && I[e.i]; if (!x) continue;
          const q = slotStats(x, e, cx);
          for (const k in q.base) if (k in g) g[k] += q.base[k];
          for (const k in q.add) g[k] += q.add[k];
          if (sl === 'wp') { wd = q.wd ? q.wd[job.wd === 'mag' ? 1 : 0] : 0; two = !!x.h2; }
          if (sl === 'oh') hasOh = true;
          const il = q.sync ? Math.min(x.l, cx.sy) : x.l;
          ilSum += il; ilN++;
          waste += q.waste; wslot[sl] = q.waste;
          const tot = {}; for (const k of SUBK.concat(MAINK)) { const v = (q.base[k] || 0) + (q.add[k] || 0); if (v) tot[k] = v; }
          sst[sl] = tot; if (q.sync) synced[sl] = 1;
        }
        if (it.wp && I[it.wp.i] && two && !hasOh) { const x = I[it.wp.i]; ilSum += isSynced(x, cx) ? Math.min(x.l, cx.sy) : x.l; ilN++; } // 두손 무기는 방패 칸까지 셈
        const t = {};
        for (const k in g) t[k] = MAINK.includes(k) ? fl(L.MAIN * (job.mod[k] || 0) / 100) + g[k] : (k === 'det' || k === 'pie') ? L.MAIN + g[k] : L.SUB + g[k];
        // 음식: % 는 파티 보너스 전 (장비+기본) 값 기준. 활력은 파티 보너스를 먼저 곱한 뒤 음식 몫을 더함 (공개 계산 순서)
        const f = set && F[set.f]; const fb = {};
        if (f) for (const e of f.e) { const hq = f.hq && e[3] != null; const pc = hq ? e[3] : e[1], mx = hq ? e[4] : e[2]; fb[e[0]] = Math.min(mx, fl(t[e[0]] * pc / 100)); }
        const vit0 = t.vit;
        for (const k in fb) t[k] += fb[k];
        const fin = Object.assign({}, t);
        fin[job.ms] = fl((t[job.ms] + (race[job.ms] || 0)) * (1 + pb / 100));
        fin.vit = fl((vit0 + (race.vit || 0)) * (1 + pb / 100)) + (fb.vit || 0);
        const spd = t[job.sp];
        const r = {
          st: fin, raw: t, food: fb, waste, wslot, sst, synced, wd, cx, lv: (cx && cx.lv) || 100,
          il: ilN ? Math.floor(ilSum / 12) : 0, ilN,
          critRate: critRate(t.crt, L), critMult: critMult(t.crt, L), dhRate: dhRate(t.dh, L), autoDh: autoDh(t.dh, L), detMult: detMult(t.det, L), tenMult: tenMult(t.ten, L),
          gcd: gcd(spd, hsOf(job, L), L), gcd25: gcd(spd, 0, L), next: nextTier(spd, hsOf(job, L), L), spd,
          wdMult: wdMult(job, wd, L), apMult: apMult(job, fin[job.ms], L)
        };
        // 기대 대미지(위력 100 한 방 · 비교용 상대값)
        r.dmg = 100 * r.apMult * r.detMult * r.wdMult * (job.r === 't' ? r.tenMult : 1) * (job.tm || 1) * (1 + r.critRate * (r.critMult - 1)) * (1 + r.dhRate * 0.25);
        // 속도 반영 점수(추정): 같은 시간에 GCD 를 몇 번 더 누르는지만 곱함 = 한 방 × (그 직업 속도 0 일 때 GCD ÷ 지금 GCD)
        //   직업마다 실제 사이클(도트 · 버프 정렬 · 계단)은 넣지 않은 대략값 → 화면에 「추정」으로 밝힘
        r.gcd0 = gcd(L.SUB, hsOf(job, L), L);
        r.score = r.gcd > 0 ? r.dmg * r.gcd0 / r.gcd : r.dmg;
        return r;
      }
      // 반지 두 칸은 한 묶음: B 의 반지 1·2 를 바꿔 끼웠을 때 A 와 같은 칸이 더 많으면 바꾼 B 를 돌려줌 (비교용 · 원본은 그대로)
      const sameE = (a, b) => (!a && !b) || !!(a && b && a.i === b.i && (a.m || []).join() === (b.m || []).join() && JSON.stringify(a.rs || {}) === JSON.stringify(b.rs || {}));
      function alignRings(A, B) {
        if (!A || !B || !B.it) return B;
        const a = A.it || {}, b = B.it;
        const now = (sameE(a.r1, b.r1) ? 1 : 0) + (sameE(a.r2, b.r2) ? 1 : 0), sw = (sameE(a.r1, b.r2) ? 1 : 0) + (sameE(a.r2, b.r1) ? 1 : 0);
        if (sw <= now) return B;
        const it = Object.assign({}, b); it.r1 = b.r2; it.r2 = b.r1; if (!it.r1) delete it.r1; if (!it.r2) delete it.r2;
        return Object.assign({}, B, { it });
      }
      return { C, I, M, MI, F, J, LC, hsOf, cap, calc, ctxOf, isSynced, slotStats, gcd, nextTier, tier, critRate, critMult, dhRate, autoDh, detMult, tenMult, wdMult, apMult, sameE, alignRings };
    }
    return { mk, SUBK, MAINK };
  })();
  if (typeof window === 'undefined' || typeof document === 'undefined') { if (typeof module === 'object' && module.exports) module.exports = CORE; return; }
  if (window.JamGear) return;

  /* ================= 화면 ================= */
  const SRC = (document.currentScript && document.currentScript.src) || '';
  const VER = (SRC.match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const BASE = SRC ? SRC.replace(/[?#].*$/, '').replace(/[^/]*$/, '') : './';
  const KEY = 'jamkeon.gear';
  const ICO = n => { if (!n) return ''; const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Math.round(n).toLocaleString('ko-KR');
  const pct1 = v => (v * 100).toFixed(1) + '%';
  const sgn = (v, d) => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v).toFixed(d == null ? 0 : d);
  // 비율 차이(0.012 = +1.2%) — 0.05% 미만은 계산 오차 안쪽이라 「같음」
  const SAMEP = 0.0005;
  const pctT = v => Math.abs(v) < SAMEP ? '같음' : sgn(v * 100, Math.abs(v) < 0.01 ? 2 : 1) + '%';
  const pctC = v => Math.abs(v) < SAMEP ? '' : v > 0 ? 'up' : 'dn';
  const SCORE_TIP = '기대값 = 위력 100 한 방의 평균 대미지 × (속도 0 일 때 GCD ÷ 지금 GCD). 직업마다 다른 사이클 · 도트 · 버프 정렬은 넣지 않은 추정값입니다.';
  const AU = () => !!(window.JamAuth && window.JamAuth.active);
  const can = k => !AU() || !window.JamAuth.ready ? 'w' : window.JamAuth.can(k);
  const vis = k => can(k) !== 'h';
  const edit = () => can('gear.calc') === 'w';
  const sync = () => AU() && window.JamAuth.ready && window.JamAuth.user && window.JamAuth.can('gear.save') === 'w';
  const TABS = [['guide', '🎓', '직업 가이드'], ['bis', '👑', 'BiS'], ['calc', '📋', '계산표'], ['cmp', '⚖️', '비교'], ['lect', '📚', '강의'], ['macro', '🧾', '매크로']];
  const SL = [['wp', '무기'], ['oh', '방패'], ['hd', '머리'], ['bd', '몸통'], ['hn', '손'], ['lg', '다리'], ['ft', '발'], ['ea', '귀걸이'], ['nk', '목걸이'], ['wr', '팔찌'], ['r1', '반지 1'], ['r2', '반지 2']];
  const SLN = Object.fromEntries(SL);
  const ISL = s => (s === 'r1' || s === 'r2') ? 'rg' : s;
  const SN = { crt: '극대화', dh: '직격', det: '의지력', sks: '기술 속도', sps: '마법 속도', ten: '불굴', pie: '신앙', str: '힘', dex: '민첩성', vit: '활력', int: '지능', mnd: '정신력' };
  const SS = { crt: '극대', dh: '직격', det: '의지', sks: '속도', sps: '속도', ten: '불굴', pie: '신앙' };
  const ROLE = [['t', '방어 역할(탱커)'], ['m', '근거리 공격'], ['r', '원거리 물리 공격'], ['c', '마법 공격'], ['h', '회복 역할(힐러)']]; // 아이콘 순서: 방어 → 근거리 → 원거리 → 마법 → 회복
  const RSN = { t: '방어', m: '근거리', r: '원거리', c: '마법', h: '회복' };
  const SRCN = { sv: '영식', tm: '석판 교환', ta: '석판 보강', cr: '제작', ca: '제작 보강', ex: '극 토벌전', ul: '절', rl: '유물 무기', al: '연합 레이드', fd: '특수 필드', nr: '일반 레이드', dg: '던전', dd: '딥던전', vd: '파생 던전' };
  const SRCC = { sv: 'gold', ul: 'gold', ex: 'pri', al: 'pri', fd: 'pri', rl: 'pri', vd: 'pri', tm: 'sea', ta: 'sea', nr: 'sea', cr: 'ok', ca: 'ok', dg: '', dd: '' };
  // 「얻기 쉬운 순」 대략 순서: 거래소에서 살 수 있는 제작 → 매주 모으는 석판 → 일반 레이드 → 보강 → 토벌전 · 필드 → 영식(층이 낮을수록) → 유물 → 절
  const EASE = { cr: 1, tm: 2, nr: 3, ca: 4, ta: 5, ex: 6, al: 6, fd: 7, vd: 7, sv: 8, rl: 12, ul: 14, dg: 2, dd: 9 };
  const ease = x => !x ? 99 : (EASE[x.src] || 10) + (x.src === 'sv' ? (x.f || 4) * 0.5 : 0);

  let D = null, dP = null, K = null, host = null, root = null, S = null, saveT = 0, toastT = 0, dlgId = 0, lecOpen = 0, busy = false;

  /* ---------- 저장 ---------- */
  // S = { v:1, tab:'guide'|'bis'|'calc'|'cmp'|'lect', bu:BiS 탭 콘텐츠('bis'|'prog'|'u:절 키'|'v:파생 키'|'imp'), bv:{직업:BiS 탭에서 펼친 세트}, cv:'arm'(장비창)|'tbl'(표), step(옛 단계), job, b:{직업:세트 키}, cmp:{직업:[키]}, my:{직업:[{n,it,f}]}, mi:{직업:지금 벌}, imp:{직업:[세트]}, read:[강 번호], ord:'eff'|'easy', det:0|1, race:종족 번호,
  //       va:{직업:키}, vb:{직업:키}, sg:{직업:묶음}, su:{직업:절 · 파생 던전 키}, wf:{직업:무기 거르개}, hs:같은 칸 숨기기, ce:비교 칩 모두 보기 }
  function load() {
    let j = null; try { j = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    const o = Object.assign({ v: 1, tab: 'bis', step: 1, job: '', b: {}, cmp: {}, my: {}, mi: {}, imp: {}, read: [], ord: 'eff', det: 0, race: 0, va: {}, vb: {}, sg: {}, su: {}, wf: {}, hs: 1, ce: 0, bu: 'bis', bv: {}, cv: 'arm' }, j && j.v === 1 ? j : {});
    for (const k of ['sg', 'su', 'mi', 'wf', 'my', 'bv']) if (!o[k] || typeof o[k] !== 'object' || Array.isArray(o[k])) o[k] = {};
    // 옛 「단계별」 탭: 단계 2 → BiS · 3 → 계산표 · 4 → 비교
    if (o.tab === 'wiz') o.tab = o.step === 3 ? 'calc' : o.step === 4 ? 'cmp' : 'bis';
    if (!TABS.some(t => t[0] === o.tab)) o.tab = 'bis';
    if (typeof o.bu !== 'string') o.bu = 'bis'; if (o.cv !== 'tbl') o.cv = 'arm';
    for (const a in o.my) o.my[a] = normMy(o.my[a]);
    return o;
  }
  // 내 장비 저장 모양 맞추기: 옛 모양 { it, f } → [{ n:'내 장비 1', it, f }] · 3벌까지 · 이름 12자
  const MYN = 3, MYL = 12;
  function normMy(v) {
    const L = Array.isArray(v) ? v : v && typeof v === 'object' && v.it ? [v] : [];
    return L.filter(s => s && typeof s === 'object').slice(0, MYN).map((s, i) => ({ n: cleanN(s.n) || '내 장비 ' + (i + 1), it: s.it && typeof s.it === 'object' ? s.it : {}, f: +s.f || 0 }));
  }
  function cleanN(n) { return String(n == null ? '' : n).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, MYL); }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    if (!sync()) return;
    clearTimeout(saveT); saveT = setTimeout(push, 1500);
  }
  // 서버 모양 (워커가 모양 · 크기를 다시 검사): { my:{ 직업:[{ n:이름, it:{ 부위:{ i, m:[코드], rs? } }, f }] (3벌까지) }, read:[1..10] }
  function enc() {
    const my = {};
    for (const a in S.my) { if (!K.J[a]) continue;
      my[a] = normMy(S.my[a]).map(s => { const it = {};
        for (const sl in s.it || {}) { const e = s.it[sl]; if (!e || !K.I[e.i] || !SLN[sl]) continue; const o = { i: e.i, m: (e.m || []).filter(c => K.M[c]).slice(0, 5) }; /* 서버는 I~XII 를 받음 (절 · 동기화 세트의 옛 등급 마테리아) */ if (e.rs) { o.rs = {}; for (const k in e.rs) if (CORE.SUBK.includes(k)) o.rs[k] = Math.max(0, Math.min(2000, e.rs[k] | 0)); } it[sl] = o; }
        return { n: s.n, it, f: s.f && K.F[s.f] ? s.f : 0 }; }); }
    return { my, read: S.read.filter(n => n >= 1 && n <= 10) };
  }
  const tok = () => { try { return (JSON.parse(localStorage.getItem('jamkeon.auth') || 'null') || {}).t || ''; } catch (e) { return ''; } };
  function call(method, path, data) {
    const A = window.JamAuth;
    if (path === '/api/gear' && A) { if (method === 'GET' && A.gearGet) return A.gearGet(); if (method === 'PUT' && A.gearSave) return A.gearSave(data); }
    const t = tok();
    return fetch(String(window.JAM_AUTH_URL || '') + path, { method, headers: Object.assign({}, data ? { 'Content-Type': 'application/json' } : {}, t ? { Authorization: 'Bearer ' + t } : {}), body: data ? JSON.stringify(data) : undefined, cache: 'no-store' })
      .then(r => r.json().catch(() => ({})).then(j => { if (!r.ok) { const e = new Error((j && j.message) || '서버 응답 ' + r.status); e.status = r.status; throw e; } return j; }));
  }
  function push() { if (!sync() || !K) return; call('PUT', '/api/gear', enc()).then(() => badge()).catch(() => badge('저장 실패 — 이 브라우저에는 남아 있어요')); }
  function pull() {
    if (!sync()) { badge(); return; }
    call('GET', '/api/gear').then(o => {
      if (!o || !o.my) { badge(); return; }
      for (const a in o.my) if (K.J[a]) { const L = normMy(o.my[a]); if (L.length) S.my[a] = L; } // 서버에 있는 직업은 서버 것을 씀 (옛 한 벌 모양도 읽음)
      for (const n of o.read || []) if (!S.read.includes(n)) S.read.push(n);
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
      draw(); badge();
      if (K && (Object.keys(S.my).some(a => K.J[a] && S.my[a].some(s => Object.keys(s.it).length) && !normMy(o.my[a]).length) || S.read.some(n => n >= 1 && n <= 10 && !(o.read || []).includes(n)))) { clearTimeout(saveT); saveT = setTimeout(push, 600); } // 이 브라우저에만 있던 것(가입 전에 넣은 것)을 계정에도
    }).catch(() => badge());
  }
  function badge(err) {
    const b = root && root.querySelector('.jgr .sv'); if (!b) return;
    if (err) { b.className = 'sv pl warn'; b.textContent = err; return; }
    if (sync()) { b.className = 'sv pl ok'; b.innerHTML = '<i class="em">☁️</i>계정에 저장'; }
    else { b.className = 'sv pl'; b.innerHTML = '<i class="em">💾</i>' + (AU() && window.JamAuth.user ? '이 브라우저에만 저장 · 권한 없음' : '이 브라우저에만 저장'); }
  }

  /* ---------- 데이터 ---------- */
  function data() {
    if (D) return Promise.resolve(D);
    const g = f => fetch(BASE + 'data/gear/' + f + '.json?v=' + VER).then(r => { if (!r.ok) throw new Error('장비 자료를 못 받았어요 (' + r.status + ')'); return r.json(); });
    return dP || (dP = Promise.all(['items', 'bis', 'jobs', 'materia', 'food', 'lectures'].map(g)).then(([items, bis, jobs, materia, food, lect]) => {
      D = { items, bis, jobs, materia, food, lect }; K = CORE.mk(D); return D;
    }).catch(e => { dP = null; throw e; }));
  }
  const job = () => K.J[S.job] || null;
  const jobName = a => (K.J[a] && K.J[a].n) || a;
  const cols = j => ['crt', 'dh', 'det', j.sp].concat(j.r === 't' ? ['ten'] : j.r === 'h' ? ['pie'] : []);
  const okFor = (x, a) => { const l = D.items.jc[x.c]; return !!(l && l.includes(a)); };
  const slotsOf = j => SL.filter(([s]) => s !== 'oh' || j.oh);
  // 세트 키: 원본 번호(s.id)로 고정 → 목록 순서가 바뀌어도 저장한 목표가 다른 세트를 가리키지 않음
  const sets = () => (D.bis.s[S.job] || []).map((s, i) => Object.assign({ key: s.id ? 'b:' + s.id : 'b' + i }, s)).concat((S.imp[S.job] || []).map((s, i) => Object.assign({ key: 'i' + i, imp: 1 }, s)));
  // 묶음: bis · prog(진행용 · 1주차) · ult(절) · var(파생 던전) · imp(불러온 세트)
  const GRPN = { bis: 'BiS', prog: '진행용', ult: '절', var: '파생 던전', imp: '불러온 세트' };
  const grpOf = s => s.imp ? 'imp' : !s.k ? 'bis' : (s.k === 'prog' || s.k === 'w1') ? 'prog' : s.k === 'ult' ? 'ult' : s.k === 'var' ? 'var' : 'bis';
  const gInfo = (g, k) => ((D.bis.g && D.bis.g[g]) || []).find(x => x.k === k) || null;
  const subN = s => s.u ? ((gInfo(s.k, s.u) || {}).n || '') : '';
  const cxTxt = c => c && (c.lv || c.sy) ? `Lv.${c.lv || 100}${c.sy ? ' · 아이템 레벨 ' + c.sy : ''}` : '';
  const cxKey = c => c ? (c.lv || 100) + ':' + (c.sy || 0) : '100:0';
  // 내 장비 여러 벌: myList() = 이 직업의 벌 목록 · myIdx() = 지금 고른 벌 · mySet() = 그 벌 (표 · 단계 3 이 고치는 것)
  const myList = () => { let L = S.my[S.job]; if (!Array.isArray(L)) L = S.my[S.job] = normMy(L); if (!L.length) L.push({ n: '내 장비 1', it: {}, f: 0 }); return L; };
  const myIdx = () => { const L = myList(); const i = S.mi[S.job] | 0; return i >= 0 && i < L.length ? i : 0; };
  const mySet = () => { const s = myList()[myIdx()]; if (!s.it || typeof s.it !== 'object') s.it = {}; return s; };
  const myKey = () => 'm' + myIdx();
  const isMyK = k => k === 'my' || k === 'sh' || /^m\d$/.test(k || '');
  const hasIt = s => !!(s && s.it && Object.keys(s.it).length);
  // 받은 공유 장비(S.shared · 저장하지 않음) = 키 'sh'
  const getSet = k => {
    if (k === 'my') k = myKey();
    if (/^m\d$/.test(k || '')) { const i = +k.slice(1), s = myList()[i]; return s ? Object.assign({}, s, { key: k, my: 1, n: s.n }) : null; }
    if (k === 'sh') return shared && shared.job === S.job ? Object.assign({}, shared, { key: 'sh', my: 1 }) : null;
    return sets().find(s => s.key === k) || null;
  };
  // 기본 목표 = 첫 진짜 BiS (진행용 · 제작 장비 세트는 기본으로 고르지 않음)
  const bKey = () => { const k = S.b[S.job]; if (getSet(k)) return k; const L = sets(); return (L.find(s => !s.k) || L[0] || {}).key || ''; };
  const raceAdd = () => { const t = D.jobs.tr.find(x => x.id === S.race); return t || {}; };
  // 계산: BiS 세트는 자기 동기화 조건으로, 내 장비 · 복사본(키 없음)은 ref(비교 대상)의 조건으로
  const own = s => s && s.key && !isMyK(s.key) ? K.ctxOf(s) : undefined;
  const cxFor = (s, ref) => { const c = own(s); if (c !== undefined) return c; const r = own(ref); return r === undefined ? null : r; };
  const C = (s, ref) => K.calc(job(), s, { race: raceAdd(), cx: cxFor(s, ref) });
  const relicRs = id => { for (const a in D.bis.s) for (const s of D.bis.s[a]) for (const sl in s.it) if (s.it[sl].i === id && s.it[sl].rs) return Object.assign({}, s.it[sl].rs); return null; };
  const clone = s => JSON.parse(JSON.stringify({ it: s.it || {}, f: s.f || 0 }));
  // 계산표 비교 열 · 나란히 보기에서 장비 이름 줄이기: 「그랜드 챔피언 치유사 머리보호구」 → 「그랜드 챔피언」 (부위는 줄 머리에 있음 · 전체 이름은 title)
  const ROLEW = ['마술사', '치유사', '수호자', '유격대', '타격대', '공격대', '정찰대', '학살자', '마법사'];
  const shortItem = x => { if (!x) return ''; if (x.s === 'wp' || x.s === 'oh') return x.n; const w = x.n.split(' '); return w.length >= 3 && ROLEW.includes(w[w.length - 2]) ? w.slice(0, -2).join(' ') : x.n; };
  const sameE = (a, b) => K.sameE(a, b);
  const al = (A, B) => K.alignRings(A, B); // 반지 두 칸은 한 묶음으로 맞춘 뒤 비교
  // 절 세트의 「동기화 장비」 칸(set.ax): 원본이 「이 보조 능력치 둘을 가진 지금 장비면 아무거나」로 둔 칸 — 같은 능력치의 실제 장비 하나로 채움
  //   반지는 두 칸을 맞바꿔 비교할 수 있어서(alignRings) 원본 세트의 그 칸 장비 번호로 찾음
  const axHas = (s, sl) => {
    if (!s || !s.ax || !s.it || !s.it[sl]) return false;
    if (!/^r[12]$/.test(sl)) return s.ax.includes(sl);
    const o = (D.bis.s[S.job] || []).find(z => z.id === s.id) || s;
    return s.ax.some(k => /^r[12]$/.test(k) && o.it[k] && o.it[k].i === s.it[sl].i);
  };
  const AXT = '같은 능력치면 아무 장비';
  // 알림. undo 를 주면 알림 안에 「되돌리기」 단추 (6초)
  //   알림은 body 바로 아래 따로 둠 (페이지 틀의 흐림 효과 안에서는 position:fixed 가 화면이 아니라 틀에 붙어 화면 밖으로 나감)
  let undoF = null, tw = null, shared = null;
  function doUndo() { if (!undoF || !K) return; const f = undoF; undoF = null; f(); save(); draw(); toast('바로 전으로 되돌렸습니다.'); }
  // undo = 되돌릴 때 부를 함수 (있으면 알림 안에 「되돌리기」)
  function toast(t, undo) {
    const el = tw && tw.querySelector('.toast'); if (!el) return;
    undoF = typeof undo === 'function' ? undo : null;
    el.innerHTML = esc(t) + (undo ? ' <button type="button" class="ub" data-a="undo">되돌리기</button>' : '');
    el.classList.toggle('act', !!undo); el.classList.add('on'); clearTimeout(toastT);
    toastT = setTimeout(() => { el.classList.remove('on', 'act'); }, undo ? 6000 : 2400);
  }
  // 내 장비를 통째로 바꾸기 전에 바로 전 한 벌을 보관 → 알림의 「되돌리기」
  function replaceMy(next, msg) {
    const a = S.job, i = myIdx(), L = myList(), old = JSON.parse(JSON.stringify(L[i]));
    L[i] = Object.assign({ n: old.n }, next); save(); draw();
    toast(msg, () => { const M = S.my[a]; if (Array.isArray(M) && M[i]) M[i] = old; S.job = a; S.mi[a] = i; });
  }
  // 벌 늘리기 · 복제 · 지우기 · 고르기
  function myAct(a) {
    const L = myList(), i = myIdx(), job0 = S.job;
    if (a === 'mynew' || a === 'mydup') {
      if (L.length >= MYN) { toast(`내 장비는 직업마다 ${MYN}벌까지입니다. 하나를 지운 뒤 더해 주세요.`); return; }
      const src = L[i], n = a === 'mydup' ? cleanN(src.n + ' 복사') : '내 장비 ' + (L.length + 1);
      L.push(a === 'mydup' ? Object.assign({ n }, clone(src)) : { n, it: {}, f: 0 }); S.mi[S.job] = L.length - 1; save(); draw();
      toast(a === 'mydup' ? `「${src.n}」 벌을 복제했습니다. 이 벌을 고쳐도 원래 벌은 그대로입니다.` : '새 벌을 만들었습니다. 장비를 넣어 주세요.');
      return;
    }
    if (a === 'mydel') {
      if (L.length <= 1) { replaceMy({ it: {}, f: 0 }, '내 장비를 모두 비웠습니다.'); return; }
      const old = L.splice(i, 1)[0]; S.mi[S.job] = Math.max(0, i - 1);
      for (const t of ['va', 'vb']) if (S[t][S.job] && /^m\d$/.test(S[t][S.job])) delete S[t][S.job];
      S.cmp[S.job] = (S.cmp[S.job] || []).filter(k => !/^m\d$/.test(k));
      save(); draw();
      toast(`「${old.n}」 벌을 지웠습니다.`, () => { const M = S.my[job0]; if (Array.isArray(M) && M.length < MYN) { M.splice(i, 0, old); S.mi[job0] = i; } S.job = job0; });
    }
  }

  /* ---------- 조각 ---------- */
  const pl = (t, c, a) => `<span class="pl ${c || ''}"${a || ''}>${esc(t)}</span>`;
  const srcPl = x => x && x.src ? `<button type="button" class="pl ${SRCC[x.src] || ''} lk" data-src="${x.i}" title="어디서 얻나요">${esc(SRCN[x.src] || '기타')}${x.src === 'sv' && x.f ? ' ' + x.f + '층' : ''}</button>` : (x ? `<button type="button" class="pl lk" data-src="${x.i}">얻는 곳</button>` : '');
  const ico = (x, cls) => x && x.ic ? `<img class="${cls || 'ic'}" src="${ICO(x.ic)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : `<span class="${cls || 'ic'} no"></span>`;
  const matTxt = c => { const m = K.M[c]; return m ? SS[m.p] + ' +' + m.v : c; };
  // 고를 수 있는 장비: 동기화 없는 조건 = 이번 단계(minIl 이상) · 동기화 조건 = 그 레벨에 낄 수 있는 장비 전부 (높은 것은 깎여서 계산)
  const inCx = (x, cx) => !cx || !cx.sy ? x.l >= (D.items.minIl || 0) && !x.e : (x.e || 100) <= (cx.lv || 100);
  function itemOpts(j, sl, cur, cx) {
    const L = D.items.it.filter(x => x.s === ISL(sl) && okFor(x, j.a) && (inCx(x, cx) || x.i === cur)).sort((a, b) => b.l - a.l || a.n.localeCompare(b.n, 'ko'));
    const oe = ISL(sl) === 'rg' ? (mySet().it[sl === 'r1' ? 'r2' : 'r1'] || {}) : {};
    return `<option value="0">— 비어 있음 —</option>` + L.map(x => { const lock = x.u && oe.i === x.i && cur !== x.i; return `<option value="${x.i}"${cur === x.i ? ' selected' : ''}${lock ? ' disabled' : ''}>${x.l} · ${esc(x.n)}${lock ? ' (다른 반지 칸에 있음 · 하나만)' : ''}</option>`; }).join('');
  }
  function matSlots(x) { if (!x) return 0; return x.ov ? 5 : (x.ms || 0); }
  const MG = { 100: [12, 11], 90: [10, 9], 80: [8, 7], 70: [6, 5] };
  function matOpts(j, x, p, cur, lv) {
    const g2 = MG[lv || 100] || MG[100];
    const G = (x.ov && p > x.ms) ? [g2[1]] : g2;
    const ks = cols(j); let o = '<option value="">빈 칸</option>', seen = false;
    for (const g of G) for (const k of ks) { const c = k + g, m = K.M[c]; if (!m) continue; if (c === cur) seen = true; o += `<option value="${c}"${c === cur ? ' selected' : ''}>${SS[k]} +${m.v}</option>`; }
    if (cur && !seen && K.M[cur]) o += `<option value="${cur}" selected>${matTxt(cur)}</option>`;
    return o;
  }
  function matRow(j, key, sl, e, ro, r) {
    const x = e && K.I[e.i]; const n = matSlots(x); if (!n) return x && x.rl ? `<span class="mut sm">유물 무기 · 마테리아 칸 없음</span>` : '';
    const syn = r && r.synced && r.synced[sl] ? `<span class="mut sm nw">동기화로 능력치가 깎이고 마테리아 효과가 없습니다</span>` : '';
    let h = '';
    for (let p = 0; p < n; p++) {
      const c = (e.m || [])[p] || '';
      h += ro ? (c ? pl(matTxt(c), 'mp ' + (K.M[c] ? 'c-' + K.M[c].p : '')) : pl('빈 칸', 'mp em'))
        : `<select class="msel ed${c && K.M[c] ? ' c-' + K.M[c].p : ''}${p >= (x.ms || 0) ? ' ov' : ''}" data-mt="${sl}:${p}" aria-label="${SLN[sl]} 마테리아 ${p + 1}${p >= (x.ms || 0) ? ' (금단)' : ''}"${edit() ? '' : ' disabled'}>${matOpts(j, x, p, c, r && r.lv)}</select>`;
    }
    return h + syn;
  }
  // 막대 길이: 레벨마다 기본값 · 폭이 다르므로 레벨 상수로 줄임 (레벨 100 = 400 ~ 3800)
  const statBars = (r, j) => { const L = K.LC(r.lv), lo = L.SUB - 20, mx = L.SUB + 3380 * L.DIV / 2780; return cols(j).map(k => `<div class="sb"><span class="k c-${k}">${SS[k]}</span><span class="bar"><i class="b-${k}" style="width:${Math.max(2, Math.min(100, (r.st[k] - lo) / (mx - lo) * 100)).toFixed(1)}%"></i></span><b class="num">${r.st[k]}</b></div>`).join(''); };
  const lectDone = n => S.read.includes(n);
  // 내 장비 벌 고르기 줄: 벌 칩(누르면 그 벌을 고침) · 새 벌 · 복제 · 이름 · 지우기 · 공유 주소
  function myBar() {
    const L = myList(), i = myIdx(), ed = edit() ? '' : ' disabled';
    return `<div class="myb" role="group" aria-label="내 장비 벌"><span class="k">내 장비</span>${L.map((s, k) => `<button type="button" class="ck${k === i ? ' on' : ''}" data-myi="${k}" aria-pressed="${k === i}"><span class="nw">${esc(s.n)}</span>${hasIt(s) ? '' : '<span class="cn">빈 벌</span>'}</button>`).join('')}
      <span class="nmw"><span class="k">이름</span><input class="inp nmi ed" data-myname value="${esc(L[i].n)}" maxlength="${MYL}" aria-label="이 벌 이름" title="이 벌 이름 (${MYL}자까지)" autocomplete="off" spellcheck="false"${ed}></span>
      <button type="button" class="bt sm ed" data-a="mynew"${ed}${L.length >= MYN ? ' title="3벌까지입니다"' : ''}>+ 새 벌</button><button type="button" class="bt sm ed" data-a="mydup"${ed}>복제</button><button type="button" class="bt sm ed" data-a="mydel"${ed} title="알림에서 되돌릴 수 있습니다">지우기</button>
      <button type="button" class="bt sm" data-a="share"${hasIt(L[i]) ? '' : ' disabled'} title="이 벌을 주소에 담아 복사합니다 (서버에 저장하지 않음)">공유 주소 복사</button></div>`;
  }
  // 보조 능력치 계단 띠: 지금 값이 계단 사이 어디쯤인지 · 다음 계단까지 · 남는 값
  function tierBand(r, j) {
    const L = K.LC(r.lv);
    return `<div class="tbd">${cols(j).map(k => { const t = K.tier(j, k, r.st[k], L); if (!t) return ''; const w = t.next + t.over ? t.over / (t.next + t.over) * 100 : 0;
      return `<div class="trw" title="${esc(SN[k])} ${r.st[k]} — 다음 계단까지 +${t.next}, 지금 계단을 넘고 남는 값 ${t.over}"><span class="k c-${k} nw">${SS[k]}</span><span class="tb2"><i class="b-${k}" style="width:${w.toFixed(1)}%"></i></span><span class="num sm nw">다음 +${t.next}</span><span class="num sm nw mut">남는 ${t.over}</span></div>`; }).join('')}</div>`;
  }

  /* ---------- 미끄러지는 바탕 ---------- */
  //   고르기 줄(탭 · 직업 · 레벨)에서 고른 칸 아래로 바탕이 미끄러져 감 · 다시 그려도 아까 자리에서 이어 감 · 움직임 줄이기면 바로 (job.js 도 같이 씀)
  const SLM = {};
  function slide(el, still) {
    if (!el) return; SLE.add(el);
    const rm = still || matchMedia('(prefers-reduced-motion: reduce)').matches;
    [...(el.matches('.seg,.lvp,.pk') ? [el] : []), ...el.querySelectorAll('.seg,.lvp,.pk')].forEach(g => {
      const b1 = g.querySelector('button'); if (!b1) return;
      const key = (g.getAttribute('aria-label') || '') + '|' + Object.keys(b1.dataset)[0], b = g.querySelector('button.on');
      let k = g.querySelector(':scope>.sld'); const had = !!k;
      if (!b || !b.offsetWidth) { if (k) k.remove(); delete SLM[key]; return; }
      const to = [b.offsetLeft, b.offsetTop, b.offsetWidth, b.offsetHeight], fr = SLM[key];
      if (had && fr && fr.join() === to.join()) return;
      if (!had) { k = document.createElement('i'); k.className = 'sld'; k.setAttribute('aria-hidden', 'true'); g.prepend(k); }
      const cs = getComputedStyle(b), mv = fr && !rm && fr.join() !== to.join();
      const put = p => { k.style.transform = `translate(${p[0]}px,${p[1]}px)`; k.style.width = p[2] + 'px'; k.style.height = p[3] + 'px'; };
      k.style.borderRadius = cs.borderRadius; k.style.setProperty('--rc', cs.getPropertyValue('--rc'));
      if (!had || !mv) { k.style.transition = 'none'; put(mv ? fr : to); void k.offsetWidth; k.style.transition = ''; }
      if (mv) { put(to); b.classList.remove('sld-go'); void b.offsetWidth; b.classList.add('sld-go'); }
      SLM[key] = to;
    });
  }
  window.JamGearSlide = slide;
  const SLE = new Set();   // 창 크기 · 글꼴이 바뀌면 자리만 다시 맞춤
  let slT = 0; const slAgain = () => { cancelAnimationFrame(slT); slT = requestAnimationFrame(() => { SLE.forEach(e => { if (!e.isConnected) SLE.delete(e); else slide(e, true); }); }); };
  addEventListener('resize', slAgain); if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', slAgain);

  /* ---------- 큰 틀 ---------- */
  function shell() {
    const tabs = TABS.map(([k, e, t]) => `<button type="button" data-gt="${k}" class="${S.tab === k ? 'on' : ''}" aria-pressed="${S.tab === k}"><span>${e}</span>${t}</button>`).join('');
    return `<div class="jgr"><div class="hd"><div><h1>직업</h1><p>직업 가이드 · BiS · 내 장비 계산 · 세트 비교 · 장비 강의 · 매크로</p></div><div class="hr"><span class="sv pl"><i class="em">💾</i>이 브라우저에만 저장</span></div></div>
      <div class="seg" role="tablist">${tabs}</div><div class="bd"></div><div class="dlgw"></div></div>`;
  }
  function draw() {
    if (!root) return;
    if (!root.querySelector('.jgr')) root.innerHTML = shell();
    const bd = root.querySelector('.jgr .bd');
    if (S.tab === 'calc' && D && !vis('gear.calc')) S.tab = 'bis';
    if (S.tab === 'macro' && AU() && window.JamAuth.ready && !vis('gear.macro')) S.tab = 'bis';
    if (S.tab !== 'macro') mcEnd();
    root.querySelectorAll('.jgr .seg [data-gt]').forEach(b => { const on = b.dataset.gt === S.tab; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    slide(root.querySelector('.jgr>.seg'));
    { const on = root.querySelector('.jgr>.seg [data-gt].on'), sg = on && on.parentElement; if (sg && sg.scrollWidth > sg.clientWidth + 1) sg.scrollLeft = on.offsetLeft - (sg.clientWidth - on.offsetWidth) / 2; } // 폰: 고른 탭이 보이게
    if (S.tab === 'guide') { guideView(bd); return; }
    if (window.JamJob) try { window.JamJob.unmount(); } catch (e) {}
    if (S.tab === 'macro') { macroView(bd); return; }
    if (!D) { bd.innerHTML = '<div class="card emp">장비 자료를 불러오는 중입니다…</div>'; return; }
    bd.innerHTML = S.tab === 'lect' ? lectView() : S.tab === 'bis' ? bisView() : !job() ? needJob() : S.tab === 'calc' ? calcView() : cmpView();
    fit(); badge(); slide(bd);
    if (window.JamAuth && window.JamAuth.apply) try { window.JamAuth.apply(root); } catch (e) {}
  }

  /* ---------- 🎓 직업 가이드 (job.js · 처음 누를 때만 받음) ---------- */
  //   고른 직업은 장비 탭과 같이 씀 (가이드에서 바꾸면 BiS · 계산표 · 비교도 그 직업)
  let jobP = null;
  const jobOpt = () => ({ job: S && S.job, onJob: a => { if (S && K && K.J[a] && S.job !== a) { S.job = a; save(); } } });
  function guideView(bd) {
    if (window.JamJob) { window.JamJob.mount(bd, jobOpt()); return; }
    bd.innerHTML = '<div class="card emp">직업 가이드를 불러오는 중입니다…</div>';
    jobP = jobP || new Promise((ok, no) => { const s = document.createElement('script'); s.src = './job.js?v=20270122a'; s.onload = ok; s.onerror = () => { jobP = null; no(); }; document.head.appendChild(s); });
    jobP.then(() => { if (S.tab === 'guide' && root) guideView(root.querySelector('.jgr .bd')); }).catch(() => { bd.innerHTML = '<div class="card emp">불러오지 못했어요. 탭을 다시 눌러 주세요.</div>'; });
  }

  /* ---------- 🧾 매크로 (book-macro.js · 처음 누를 때만 받음 · 권한 gear.macro) — 한 번 붙이면 다른 탭으로 갈 때까지 다시 그리지 않음 ---------- */
  let mcP = null, mcOn = null;
  function mcEnd() { if (!mcOn) return; const h = mcOn; mcOn = null; if (window.JamBookMacro) try { window.JamBookMacro.unmount(); } catch (e) {} h.remove(); }
  function macroView(bd) {
    if (mcOn && mcOn.isConnected) return;
    if (window.JamBookMacro) { bd.innerHTML = ''; mcOn = document.createElement('div'); mcOn.className = 'mch'; root.appendChild(mcOn); window.JamBookMacro.mount(mcOn); return; } // .jgr 밖에 붙임: 직업 화면 모양이 섞이지 않게
    bd.innerHTML = '<div class="card emp">매크로를 불러오는 중입니다…</div>';
    mcP = mcP || new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + 'book-macro.js?v=' + VER; s.onload = ok; s.onerror = () => { mcP = null; s.remove(); no(); }; document.head.appendChild(s); });
    mcP.then(() => { if (S && S.tab === 'macro' && root && root.isConnected) draw(); }).catch(() => { if (S && S.tab === 'macro') bd.innerHTML = '<div class="card emp">불러오지 못했어요. 탭을 다시 눌러 주세요.</div>'; });
  }

  /* ---------- 직업 고르기 ---------- */
  // 큰 카드(처음 · 직업을 안 골랐을 때) — 방어 → 근거리 → 원거리 → 마법 → 회복
  function jobPick() {
    return ROLE.map(([r, rn]) => `<div class="rl"><span class="k">${rn}</span><div class="jobs">${D.jobs.j.filter(x => x.r === r).map(x => `<button type="button" class="job in${S.job === x.a ? ' on' : ''}" data-job="${x.a}"><span class="ico r-${x.r} im"><img src="./assets/jobs/r/${x.a}.png" alt="" width="36" height="36" loading="lazy"></span><span class="nw jn">${esc(x.n)}</span><span class="k">${SN[x.ms]}</span></button>`).join('')}</div></div>`).join('');
  }
  function needJob() {
    return `<section class="card pad"><h2 class="h2">먼저 직업을 골라 주세요</h2><p class="mut lead2">직업마다 쓰는 주능력치와 속도 종류가 다릅니다. 고른 직업의 장비만 보여 드립니다.</p>${jobPick()}</section>`;
  }
  // 작은 아이콘 줄 (BiS · 계산표 · 비교 맨 위) — cnt 를 주면 직업마다 세트 수 (0 = 흐리게 · -2 = 동기화 없는 절이라 BiS 그대로)
  function jobBar(cnt) {
    const j = job();
    return `<div class="jbar" role="group" aria-label="직업 고르기">${ROLE.map(([r]) => `<div class="jgp"><span class="k">${RSN[r]}</span><div class="jrow">${D.jobs.j.filter(x => x.r === r).map(x => {
      const n = cnt ? (cnt[x.a] | 0) : -1, on = S.job === x.a;
      const tt = esc(x.n) + (n > 0 ? ` · 세트 ${n}개` : n === 0 ? ' · 세트 없음' : n === -2 ? ' · 동기화 없음 · BiS 그대로' : '');
      return `<button type="button" class="jb${on ? ' on' : ''}${n === 0 ? ' z' : ''}" data-job="${x.a}" aria-pressed="${on}" aria-label="${tt}" title="${tt}"><img src="./assets/jobs/r/${x.a}.png" alt="" width="30" height="30" loading="lazy">${n > 0 ? `<i class="jc">${n > 99 ? 99 : n}</i>` : ''}</button>`; }).join('')}</div></div>`).join('')}
      ${j ? `<span class="jnm"><b class="nw">${esc(j.n)}</b><span class="k">${SN[j.ms]} · ${SN[j.sp]}</span></span>` : ''}</div>`;
  }
  const jobCard = () => `<div class="card jbw">${jobBar()}</div>`;
  // 묶음 고르기: 지금 고른 묶음(S.sg) · 절 / 파생 던전이면 그 안의 콘텐츠(S.su) — 처음에는 목표 세트가 든 묶음
  function grpState() {
    const L = sets(), has = {}; for (const s of L) { const g = grpOf(s); (has[g] = has[g] || []).push(s); }
    // 절 묶음은 세트가 없어도 늘 보임 — 절마다 고를 수 있게 (세트 없는 절은 안내 · 동기화 없는 절은 BiS 묶음 세트를 보여 줌)
    if (!has.ult && D.bis.g && D.bis.g.ult && D.bis.g.ult.length && L.length) has.ult = [];
    const t = getSet(bKey());
    let g = S.sg[S.job]; if (!has[g]) { g = t ? grpOf(t) : 'bis'; if (!has[g]) g = Object.keys(has)[0] || 'bis'; }
    let u = null, subs = [], list, alt = '';
    if (g === 'ult' || g === 'var') {
      subs = ((D.bis.g && D.bis.g[g]) || []).map(x => x.k).filter(k => g === 'ult' || has[g].some(s => s.u === k));
      const withSet = subs.filter(k => has[g].some(s => s.u === k));
      u = S.su[S.job]; if (!subs.includes(u)) u = t && grpOf(t) === g && subs.includes(t.u) ? t.u : (withSet[0] || subs[0]);
    }
    list = (has[g] || []).filter(s => !u || s.u === u);
    if (g === 'ult' && !list.length) { const gi = gInfo('ult', u); if (gi && !gi.sy && (gi.lv || 100) === 100) { list = has.bis || []; alt = 'free'; } else alt = 'none'; }
    return { g, u, has, subs, list, alt };
  }
  function grpBar(st, noNote) {
    const order = ['bis', 'prog', 'ult', 'var', 'imp'].filter(g => st.has[g]);
    const top = `<div class="seg sm gseg" role="group" aria-label="세트 묶음">${order.map(g => `<button type="button" data-sg="${g}" class="${st.g === g ? 'on' : ''}" aria-pressed="${st.g === g}">${GRPN[g]}<span class="cn">${st.has[g].length}</span></button>`).join('')}</div>`;
    const sub = st.subs.length ? `<div class="uchips" role="group" aria-label="${st.g === 'ult' ? '절' : '파생 던전'} 고르기">${st.subs.map(k => { const gi = gInfo(st.g, k), n = st.has[st.g].filter(s => s.u === k).length; return `<button type="button" class="ck${st.u === k ? ' on' : ''}${n ? '' : ' z'}" data-su="${k}" aria-pressed="${st.u === k}"${n ? '' : ` title="${gi.sy ? '이 직업 세트 없음' : '동기화 없음 · BiS 세트 그대로'}"`}><span class="nw">${esc(gi.n)}</span><span class="cn">${n}</span></button>`; }).join('')}</div>` : '';
    const gi = st.u ? gInfo(st.g, st.u) : null;
    const note = gi ? `<p class="mut sm cxn">${pl(gi.sy ? cxTxt(gi) + ' 동기화' : '동기화 없음', 'sea')} ${gi.sy ? '이보다 높은 장비는 능력치가 깎이고, 깎인 장비의 마테리아는 효과가 없습니다. 내 장비도 같은 조건으로 계산합니다.' : (st.alt === 'free' ? '' : '지금 장비가 그대로 들어가는 곳이라, 이 곳에 맞춘 GCD · 조합만 따로 모았습니다.')}</p>`
      : st.g === 'prog' ? '<p class="mut sm cxn">BiS 로 가는 길목의 세트입니다. 제작 장비 · 석판 몇 주차처럼 지금 모을 수 있는 만큼으로 맞춘 조합입니다.</p>' : '';
    // 절: 「동기화 장비」 칸 안내 · 이 직업에 아직 세트가 없는 절 (동기화 없는 절은 BiS 묶음을 그대로 씀)
    let note2 = '';
    if (st.g === 'ult' && !noNote) {
      if (st.list.some(s => s.ax)) note2 += `<p class="mut sm cxn">${pl('동기화 장비', 'sea')} 이 표시가 붙은 칸은 동기화되면 값이 같아지므로, 같은 보조 능력치 두 개를 가진 장비면 무엇이든 됩니다. 예시로 하나를 넣어 두었습니다.</p>`;
      // 받침 있으면 「은」, 없으면 「는」
      const eun = t => { const c = t.charCodeAt(t.length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 ? '은' : '는'; };
      const lent = st.list.filter(s => s.cx === 2);
      if (lent.length) note2 += `<p class="mut sm cxn">${pl('무기 바꿈', 'sea')} <span>이 직업 원본 세트가 없어, 같은 방어구를 쓰는 <span class="nw">${[...new Set(lent.map(s => jobName(s.dj)))].map(esc).join(' · ')}</span> 원본 절 세트에서 방어구 · 마테리아 · 음식은 그대로 두고 무기만 이 직업 것으로 바꿔 계산한 참고 세트입니다.</span></p>`;
      if (gi && st.alt === 'free') note2 += `<p class="mut sm cxn"><span><span class="nw">${esc(gi.n)}${eun(gi.n)}</span> 동기화가 없어 지금 BiS 세트를 그대로 씁니다. 아래는 「BiS」 묶음 세트입니다.</span></p>`;
      if (gi && st.alt === 'none') note2 += `<p class="mut sm cxn">${pl('세트 없음', 'warn')} <span>이 직업의 <span class="nw">${esc(gi.n)}</span> 세트는 아직 공개된 것이 없고, 같은 방어구를 쓰는 직업에도 없어 비워 두었습니다. 아이템 레벨 ${gi.sy} 보다 높은 장비는 모두 ${gi.sy} 로 깎이니, 같은 보조 능력치끼리는 무엇을 껴도 값이 같습니다.</span></p>`;
    }
    return `<div class="gbar">${top}${sub}${noNote ? '' : note}${note2}</div>`;
  }
  // 세트 카드: 기대값(속도 반영 · 추정) + 목표 세트 대비 % · GCD 가 다르면 「속도 다름」 태그와 GCD 차이
  //   동기화 조건이 다른 세트끼리는 % 를 보여 주지 않음 (같은 조건이 아니라 견줄 수 없음)
  // 무기 종류 (거르개): 유물 · 영식 · 절 · 극 · 그 밖
  const WK = [['rl', '유물'], ['sv', '영식'], ['ul', '절'], ['ex', '극']];
  const wKind = s => { const x = s.it && s.it.wp && K.I[s.it.wp.i]; const k = x && x.src; return WK.some(w => w[0] === k) ? k : 'etc'; };
  // 얻는 곳 구성: 영식(층별) · 석판 · 보강 · 제작 · 유물 · 절 · 극 · 그 밖 — 막대 색과 짧은 글
  const MIXK = [['sv4', '영식 4층'], ['sv3', '영식 3층'], ['sv2', '영식 2층'], ['sv1', '영식 1층'], ['tm', '석판'], ['ta', '보강'], ['cr', '제작'], ['rl', '유물'], ['ul', '절'], ['ex', '극'], ['ax', '동기화 장비'], ['etc', '그 밖']];
  function srcMix(s) {
    const c = {};
    for (const sl in s.it || {}) { const x = K.I[s.it[sl].i]; if (!x) continue; const k = axHas(s, sl) ? 'ax' : x.src === 'sv' ? 'sv' + Math.min(4, Math.max(1, x.f || 4)) : x.src === 'ca' ? 'cr' : ['tm', 'ta', 'cr', 'rl', 'ul', 'ex'].includes(x.src) ? x.src : 'etc'; c[k] = (c[k] || 0) + 1; }
    const L = MIXK.filter(([k]) => c[k]).map(([k, t]) => [k, t, c[k]]);
    const sv = L.filter(z => /^sv/.test(z[0])).reduce((a, z) => a + z[2], 0);
    const short = (sv ? ['영식 ' + sv] : []).concat(L.filter(z => !/^sv/.test(z[0])).map(z => z[1] + ' ' + z[2]));
    return `<span class="mix" title="${esc(L.map(z => z[1] + ' ' + z[2]).join(' · '))}"><span class="mb">${L.map(z => `<i class="m-${z[0]}" style="flex:${z[2]}"></i>`).join('')}</span><span class="mut sm nw ml">${esc(short.join(' · '))}</span></span>`;
  }
  // best = 같은 동기화 조건 안에서 가장 센 기대값 · rM = 내 장비(이 세트 조건으로) 계산값
  // on = BiS 탭에서 펼친 세트 · isT = 목표 세트
  function setCard(s, on, j, rB, best, rM, isT) {
    const r = C(s);
    const nm = s.n.match(/^(.*?)\s*\(([^()]*)\)\s*$/) || [0, s.n, ''];
    const same = rB && cxKey(r.cx) === cxKey(rB.cx);
    const dg = rB ? +(r.gcd - rB.gcd).toFixed(2) : 0, dv = rB ? r.score / rB.score - 1 : 0;
    const rel = rB && !isT ? (same ? `<span class="r3">${dg ? pl('속도 다름 · GCD ' + sgn(dg, 2), 'sea') : ''}<span class="rv"><span class="k">목표 대비</span> <b class="num ${pctC(dv)}">${pctT(dv)}</b></span></span>` : `<span class="r3"><span class="mut sm">목표와 동기화 조건이 달라 견주지 않습니다</span></span>`) : '';
    const sy = r.cx && r.cx.sy ? pl('동기화 ' + r.cx.sy, 'sea', ` title="${esc(cxTxt(r.cx))} 동기화"`) : '';
    const bs = best && best[cxKey(r.cx)], db = bs ? r.score / bs - 1 : 0;
    const r4 = `<span class="r3">${bs ? (Math.abs(db) < SAMEP ? pl('가장 셈', 'gold') : `<span class="rv"><span class="k">가장 센 세트 대비</span> <b class="num dn">${pctT(db)}</b></span>`) : ''}${rM ? `<span class="rv"><span class="k">내 장비보다</span> <b class="num ${pctC(r.score / rM.score - 1)}">${pctT(r.score / rM.score - 1)}</b></span>` : ''}</span>`;
    return `<button type="button" class="sc in${on ? ' on' : ''}" data-bview="${esc(s.key)}" aria-pressed="${!!on}" title="${esc(s.n)}"><span class="r1"><b class="nm">${esc(nm[1])}</b>${s.k === 'prog' || s.k === 'w1' ? pl(s.k === 'w1' ? '1주차' : '진행용', '') : ''}${sy}${s.imp ? pl('불러옴', 'sea') : ''}${isT ? pl('목표', 'pri') : ''}</span>${nm[2] ? `<span class="nm mut sm sub2">${esc(nm[2])}</span>` : ''}
      <span class="r2"><span class="pr"><span class="k">GCD</span><b class="num">${r.gcd.toFixed(2)}</b></span><span class="pr" title="${esc(SCORE_TIP)}"><span class="k">기대값</span><b class="num">${fmt(r.score)}</b></span><span class="pr"><span class="k">평균 아이템 레벨</span><b class="num">${r.il}</b></span></span>${(rel + r4).replace('</span></span><span class="r3">', '</span>')}
      ${srcMix(s)}</button>`;
  }
  /* ---------- 👑 BiS (① 콘텐츠 → ② 직업 → ③ 세트) ---------- */
  //   콘텐츠 키(S.bu): 'bis' 현재 레이드 BiS · 'prog' 진행용 · 'u:절 키' · 'v:파생 던전 키' · 'imp' 불러온 세트 — 직업을 바꿔도 콘텐츠는 그대로
  function BUL() {
    const g = D.bis.g || {}, L = [{ k: 'bis', n: '현재 레이드 BiS', d: 'Lv.100 · 동기화 없음', t: 'cur' }, { k: 'prog', n: '진행용 · 1주차', d: '제작 · 석판 몇 주차', t: 'cur' }];
    for (const x of g.ult || []) L.push({ k: 'u:' + x.k, n: x.n, d: x.sy ? `Lv.${x.lv} · 아이템 레벨 ${x.sy}` : '동기화 없음', t: 'ult', gi: x });
    for (const x of g.var || []) L.push({ k: 'v:' + x.k, n: x.n, d: `Lv.${x.lv} · 아이템 레벨 ${x.sy}`, t: 'var', gi: x });
    if (job() && (S.imp[S.job] || []).length) L.push({ k: 'imp', n: '불러온 세트', d: '공유 주소로 더한 세트', t: 'imp' });
    return L;
  }
  const inBu = (s, bu) => bu === 'imp' ? !!s.imp : s.imp ? false : bu === 'bis' ? grpOf(s) === 'bis' : bu === 'prog' ? grpOf(s) === 'prog'
    : bu.slice(0, 2) === 'u:' ? s.k === 'ult' && s.u === bu.slice(2) : bu.slice(0, 2) === 'v:' ? s.k === 'var' && s.u === bu.slice(2) : false;
  const isFree = bu => { if (String(bu).slice(0, 2) !== 'u:') return false; const g = gInfo('ult', bu.slice(2)); return !!g && !g.sy && (g.lv || 100) === 100; };
  // 직업마다 세트 수 (원본 + 계산) · 동기화 없는 절에 따로 세트가 없으면 -2 (BiS 그대로)
  const buCnt = (a, bu) => { const n = (D.bis.s[a] || []).filter(s => inBu(s, bu)).length; return n || !isFree(bu) ? n : -2; };
  function buList(bu) {
    let L = sets().filter(s => inBu(s, bu)), alt = '';
    if (!L.length && isFree(bu)) { L = sets().filter(s => inBu(s, 'bis')); alt = 'free'; } else if (!L.length) alt = 'none';
    return { L, alt };
  }
  // 받침 있으면 「은」, 없으면 「는」
  const jong = t => { const c = String(t).charCodeAt(String(t).length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 > 0; };
  const eun = t => jong(t) ? '은' : '는', eul = t => jong(t) ? '을' : '를';
  function buNotes(b, L, alt) {
    const gi = b.gi; let h = '';
    if (gi) h += `<p class="mut sm cxn">${pl(gi.sy ? cxTxt(gi) + ' 동기화' : '동기화 없음', 'sea')} <span>${gi.sy ? '이보다 높은 장비는 능력치가 깎이고, 깎인 장비의 마테리아는 효과가 없습니다. 내 장비도 같은 조건으로 계산합니다.' : alt === 'free' ? '' : '지금 장비가 그대로 들어가는 곳이라, 이곳에 맞춘 GCD · 조합만 따로 모았습니다.'}</span></p>`;
    else if (b.k === 'prog') h += '<p class="mut sm cxn">BiS 로 가는 길목의 세트입니다. 제작 장비 · 석판 몇 주차처럼 지금 모을 수 있는 만큼으로 맞춘 조합입니다.</p>';
    if (L.some(s => s.ax)) h += `<p class="mut sm cxn">${pl('동기화 장비', 'sea')} <span>이 표시가 붙은 칸은 동기화되면 값이 같아지므로, 같은 보조 능력치 두 개를 가진 장비면 무엇이든 됩니다. 예시로 하나를 넣어 두었습니다.</span></p>`;
    const lent = L.filter(s => s.cx === 2);
    if (lent.length) h += `<p class="mut sm cxn">${pl('무기 바꿈', 'sea')} <span>이 직업 원본 세트가 없어, 같은 방어구를 쓰는 <span class="nw">${[...new Set(lent.map(s => jobName(s.dj)))].map(esc).join(' · ')}</span> 원본 절 세트에서 방어구 · 마테리아 · 음식은 그대로 두고 무기만 이 직업 것으로 바꿔 계산한 참고 세트입니다.</span></p>`;
    if (gi && alt === 'free') h += `<p class="mut sm cxn"><span><span class="nw">${esc(gi.n)}${eun(gi.n)}</span> 동기화가 없어 지금 BiS 세트를 그대로 씁니다. 아래는 「현재 레이드 BiS」 세트입니다.</span></p>`;
    if (alt === 'none') h += gi ? `<p class="mut sm cxn">${pl('세트 없음', 'warn')} <span>이 직업의 <span class="nw">${esc(gi.n)}</span> 세트는 아직 공개된 것이 없고, 같은 방어구를 쓰는 직업에도 없어 비워 두었습니다.${gi.sy ? ` 아이템 레벨 ${gi.sy} 보다 높은 장비는 모두 ${gi.sy} 로 깎이니, 같은 보조 능력치끼리는 무엇을 껴도 값이 같습니다.` : ''}</span></p>`
      : `<p class="mut sm cxn">${pl('세트 없음', 'warn')} <span>이 직업은 이 묶음의 세트가 없습니다.</span></p>`;
    return h;
  }
  function bisView() {
    const BL = BUL(); if (!BL.some(b => b.k === S.bu)) S.bu = 'bis';
    const bu = S.bu, cur = BL.find(b => b.k === bu), NJ = D.jobs.j.length;
    const cnt = {}; for (const x of D.jobs.j) cnt[x.a] = bu === 'imp' ? (x.a === S.job ? (S.imp[S.job] || []).length : 0) : buCnt(x.a, bu);
    const grpH = { cur: '레이드', ult: '절', var: '파생 던전', imp: '불러옴' };
    const chip = b => { const c = b.t === 'imp' ? -1 : D.jobs.j.filter(x => buCnt(x.a, b.k) !== 0).length, on = b.k === bu;
      return `<button type="button" class="ub2 t-${b.t}${on ? ' on' : ''}" data-bu="${b.k}" aria-pressed="${on}" title="${esc(b.n)} · ${esc(b.d)}"><b class="nw">${esc(b.n)}</b><span class="mut sm nw">${esc(b.d)}</span>${c >= 0 ? pl(isFree(b.k) ? 'BiS 그대로' : c + ' / ' + NJ + ' 직업', c < NJ && !isFree(b.k) ? 'warn' : '') : ''}</button>`; };
    const groups = ['cur', 'ult', 'var', 'imp'].map(t => { const xs = BL.filter(b => b.t === t); return xs.length ? `<div class="ugp g-${t}"><span class="k">${grpH[t]}</span><div class="ugr">${xs.map(chip).join('')}</div></div>` : ''; }).join('');
    const top = `<section class="card pad bsel"><div class="hrow"><h2 class="h2">BiS 세트</h2><span class="mut sm nw">① 콘텐츠 → ② 직업 → ③ 세트</span><span class="sp"></span><span class="mut sm nw">자료 기준일 ${esc(D.bis.dt || D.bis.v || '')}</span></div>
      <div class="ugs">${groups}</div><div class="jbw2">${jobBar(cnt)}</div></section>`;
    const j = job();
    if (!j) return top + `<section class="card pad"><h3 class="h3">② 직업을 골라 주세요</h3><p class="mut lead2">위 아이콘 줄에서 직업을 누르면 그 직업의 「${esc(cur.n)}」 세트가 나옵니다. 아이콘의 숫자는 세트 수이고, 흐린 직업은 아직 세트가 없습니다.</p>${jobPick()}</section>`;
    const { L: L0, alt } = buList(bu);
    const kinds = WK.filter(([k]) => L0.some(s => wKind(s) === k)); let wf = S.wf[S.job] || '';
    if (wf && !L0.some(s => wKind(s) === wf)) wf = '';
    const L = wf ? L0.filter(s => wKind(s) === wf) : L0;
    const wfBar = kinds.length > 1 ? `<div class="wfr"><span class="k">무기</span><div class="seg sm" role="group" aria-label="무기 종류">${[['', '모두']].concat(kinds).map(([k, t]) => `<button type="button" data-wf="${k}" class="${wf === k ? 'on' : ''}" aria-pressed="${wf === k}">${t}${k ? `<span class="cn">${L0.filter(s => wKind(s) === k).length}</span>` : ''}</button>`).join('')}</div></div>` : '';
    const bk = bKey(), tB = getSet(bk), rB = tB ? C(tB) : null;
    const best = {}; for (const s of L) { const r = C(s), ck = cxKey(r.cx); if (!best[ck] || r.score > best[ck]) best[ck] = r.score; }
    const my = mySet(), myOn = hasIt(my);
    let vk = S.bv[S.job]; if (!L.some(s => s.key === vk)) vk = (L.find(s => s.key === bk) || L[0] || {}).key;
    const V = vk ? getSet(vk) : null;
    const imp = vis('gear.bis') ? `<div class="imp in bisurl"><div class="hrow"><b class="h4">BiS 주소 붙여 넣기</b><span class="mut sm">공개 장비 계획 사이트에서 「공유」로 받은 주소를 넣으면 「불러온 세트」에 더해 드립니다.</span></div>
      <div class="ir"><input type="url" class="inp" data-bisu placeholder="https://… 공유 주소" autocomplete="off" spellcheck="false"><button type="button" class="pb" data-a="bisload"${busy ? ' disabled' : ''}>${busy ? '불러오는 중…' : '불러오기'}</button></div><div class="imsg mut sm" aria-live="polite"></div></div>` : '';
    const list = `<section class="card pad"><div class="hrow"><h3 class="h3">③ ${esc(j.n)} · ${esc(cur.n)}</h3>${pl(L.length + '세트', 'pri')}<span class="sp"></span>${wfBar}</div>${buNotes(cur, L, alt)}
      ${L.length ? `<p class="mut sm cxn">이름 앞 숫자는 GCD 입니다. 카드를 누르면 아래에 장비창 모양으로 펼쳐집니다. 기대값은 속도까지 넣은 추정값이라 0.5% 안쪽 차이는 손에 맞는 GCD 로 고르셔도 됩니다. <button type="button" class="tl" data-lec="10">10강 · BiS 읽는 법</button></p>` : ''}
      ${L.length ? `<div class="scs">${L.map(s => setCard(s, s.key === vk, j, rB, L.length > 1 ? best : null, myOn ? C(my, s) : null, s.key === bk)).join('')}</div>` : ''}
      ${myOn || !L.length ? '' : '<p class="mut sm cxn">계산표에 내 장비를 넣으면 카드마다 「내 장비보다 몇 %」가 나옵니다.</p>'}</section>`;
    return top + list + (V ? bisDetail(j, V) : '') + (imp ? `<section class="card pad">${imp}</section>` : '');
  }
  // 펼친 세트: 장비창 모양(읽기 전용) + 목표로 · 계산표에 넣기 · 비교하기
  function bisDetail(j, s) {
    const r = C(s), isT = s.key === bKey(), my = mySet(), rM = hasIt(my) ? C(my, s) : null;
    const rsTxt = e => Object.keys(e.rs || {}).map(k => pl(SS[k] + ' +' + e.rs[k], 'mp c-' + k)).join('');
    const cell = (sl, rt) => { const e = s.it[sl], x = e && K.I[e.i];
      const ms = !x ? '' : e.rs ? rsTxt(e) : matSlots(x) ? ((e.m || []).length ? e.m.map(c => pl(matTxt(c), 'mp c-' + ((K.M[c] || {}).p || ''))).join('') : '<span class="mut sm">마테리아 없음</span>') : '<span class="mut sm">마테리아 칸 없음</span>';
      return `<div class="asl in ro${rt ? ' rt' : ''}"><div class="ah">${ico(x)}<div class="at"><span class="k">${SLN[sl]}</span><b class="nm" title="${esc(x ? x.n : '')}">${x ? esc(x.n) : '비어 있음'}</b></div></div>
        ${x ? `<div class="ab2">${pl(String(x.l), 'nb')}${srcPl(x)}${axHas(s, sl) ? pl('동기화 장비', 'sea', ` title="${esc(AXT)}"`) : ''}</div><div class="mats">${ms}</div>` : ''}</div>`; };
    const f = K.F[s.f];
    const extra = `<div class="hrow ms2"><span class="k">음식</span><span class="nw">${f ? esc(f.n) : '없음'}</span></div>
      ${rM ? `<div class="tgs"><span class="k">내 장비보다</span><b class="num ${pctC(r.score / rM.score - 1)}">${pctT(r.score / rM.score - 1)}</b></div>` : ''}`;
    const ed = edit() ? '' : ' disabled';
    return `<section class="card pad bdet"><div class="hrow"><h3 class="h3 nm" title="${esc(s.n)}">${esc(s.n)}</h3>${isT ? pl('목표', 'pri') : ''}<span class="sp"></span>
      <button type="button" class="bt sm" data-a="tgt" data-k="${esc(s.key)}"${isT ? ' disabled' : ''}>목표로 삼기</button><button type="button" class="bt sm ed" data-a="tocalc" data-k="${esc(s.key)}"${ed} title="내 장비(지금 고른 벌)를 이 세트로 덮어씁니다. 알림에서 되돌릴 수 있습니다.">계산표에 넣기</button><button type="button" class="pb" data-a="tocmp" data-k="${esc(s.key)}">내 장비와 비교 →</button></div>
      ${armGrid(j, cell, heroStats(j, r, esc(j.n), extra))}</section>`;
  }
  /* ---------- 장비창 틀 (게임 캐릭터 창과 같은 자리) ---------- */
  const ARM_L = ['wp', 'hd', 'bd', 'hn', 'lg', 'ft'], ARM_R = ['oh', 'ea', 'nk', 'wr', 'r1', 'r2'];
  const ohNone = () => `<div class="asl in none rt"><div class="ah"><span class="ic no"></span><div class="at"><span class="k">방패</span><span class="mut sm nw">두손 무기라 비는 칸</span></div></div></div>`;
  function armGrid(j, cell, hero) {
    return `<div class="arm"><div class="acol">${ARM_L.map(sl => cell(sl, 0)).join('')}</div>${hero}<div class="acol r">${ARM_R.map(sl => sl === 'oh' && !j.oh ? ohNone() : cell(sl, 1)).join('')}</div></div>`;
  }
  // 가운데 능력치 칸
  function heroStats(j, r, title, extra) {
    return `<div class="ahero in"><div class="hrow"><b class="h3">${title}</b><span class="sp"></span>${pl('평균 ' + (r.il || '—'), 'pri')}${r.cx && r.cx.sy ? pl('동기화 ' + r.cx.sy, 'sea', ` title="${esc(cxTxt(r.cx))} 동기화"`) : ''}</div>
      <div class="g4"><div class="in"><span class="k">GCD</span><b class="big num">${r.gcd.toFixed(2)}</b><span class="mut sm nw">다음 계단까지 +${r.next}</span></div><div class="in" title="${esc(SCORE_TIP)}"><span class="k">기대값 · 추정</span><b class="big num">${fmt(r.score)}</b><span class="mut sm nw">한 방 ${fmt(r.dmg)}</span></div>
      <div class="in"><span class="k">극대화</span><b class="big num">${pct1(r.critRate)}</b><span class="mut sm nw">배율 ×${r.critMult.toFixed(3)}</span></div><div class="in"><span class="k">직격 · 의지력</span><b class="big num">${pct1(r.dhRate)}</b><span class="mut sm nw">의지 ×${r.detMult.toFixed(3)}${j.r === 't' ? ' · 불굴 ×' + r.tenMult.toFixed(3) : ''}</span></div></div>
      <div class="sbw">${statBars(r, j)}</div><div class="hrow ms2"><span class="k">${SN[j.ms]}</span><b class="num">${fmt(r.st[j.ms])}</b><span class="k">활력</span><b class="num">${fmt(r.st.vit)}</b>${S.race ? '' : '<span class="mut sm nw">종족 보정 제외</span>'}</div>${extra || ''}</div>`;
  }
  function foodOpts(cur, cx) { return `<option value="0">음식 없음</option>` + D.food.f.filter(f => f.i === cur || f.l >= 740 || (cx && cx.sy)).sort((a, b) => b.l - a.l).map(f => `<option value="${f.i}"${cur === f.i ? ' selected' : ''}>${f.l} · ${esc(f.n)} (${f.e.map(e => SS[e[0]] || SN[e[0]]).join('·')})</option>`).join(''); }
  // 세트 고르기 상자: 묶음(BiS · 진행용 · 절 이름 · 파생 던전 이름)마다 optgroup
  const grpLabel = s => { const g = grpOf(s); return (g === 'ult' || g === 'var') ? subN(s) + (cxTxt(K.ctxOf(s)) ? ' (' + cxTxt(K.ctxOf(s)) + ')' : '') : GRPN[g]; };
  function setOpts(cur, withMy) {
    const L = sets(), grp = []; for (const s of L) { const g = grpLabel(s); let o = grp.find(x => x.g === g); if (!o) grp.push(o = { g, l: [] }); o.l.push(s); }
    const mine = withMy ? myList().map((s, i) => [ 'm' + i, s.n + (hasIt(s) ? '' : ' (빈 벌)') ]).concat(getSet('sh') ? [['sh', shared.n]] : []) : [];
    return (mine.length ? `<optgroup label="내 장비">${mine.map(([k, n]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${esc(n)}</option>`).join('')}</optgroup>` : '') + grp.map(o => `<optgroup label="${esc(o.g)}">${o.l.map(s => `<option value="${s.key}"${s.key === cur ? ' selected' : ''}>${esc(s.n)}</option>`).join('')}</optgroup>`).join('');
  }
  function setSel(attr, cur) { const s0 = getSet(cur); return `<select class="isel" ${attr} title="${esc(s0 ? s0.n : '내 장비')}" aria-label="${attr.indexOf('vsa') >= 0 ? 'A' : 'B'} 고르기">${setOpts(cur, true)}</select>`; }
  // 「이것부터 바꾸세요」: A 의 한 칸만 B 로 바꿨을 때 기대값(속도 반영) 이득
  //   GCD 가 바뀌는 칸은 따로 「속도 계단 맞춤」 묶음(spd) — B 의 GCD 에 가까워지는 칸을 앞에
  //   반지는 묶음으로 맞춘 뒤 비교 · 유일 반지가 겹치면 두 칸을 함께 바꿈
  function todo(A, B0, lim) {
    const j = job(), B = al(A, B0) || B0; const rA = C(A, B), rB = C(B, A); const out = []; let rgDone = false;
    const refT = own(A) !== undefined ? A : B; // 한 칸 바꾼 복사본은 A 의 조건(A 가 내 장비면 B 의 조건)으로
    for (const [sl] of slotsOf(j)) {
      const a = A.it[sl], b = B.it[sl]; if (sameE(a, b) || !b) continue;
      const T = clone(A); T.it[sl] = JSON.parse(JSON.stringify(b)); let key = sl;
      const isR = sl === 'r1' || sl === 'r2', os = sl === 'r1' ? 'r2' : 'r1';
      if (isR && K.I[b.i] && K.I[b.i].u && T.it[os] && T.it[os].i === b.i) { if (rgDone) continue; rgDone = true; key = 'rg'; if (B.it[os]) T.it[os] = JSON.parse(JSON.stringify(B.it[os])); else delete T.it[os]; }
      const rT = C(T, refT), dg = +(rT.gcd - rA.gcd).toFixed(2);
      out.push({ sl: key, x: K.I[b.i], gain: rT.score / rA.score - 1, dg, near: dg !== 0 && Math.abs(rT.gcd - rB.gcd) < Math.abs(rA.gcd - rB.gcd) - 1e-9 });
    }
    const ord = S.ord === 'easy' ? (p, q) => ease(p.x) - ease(q.x) || q.gain - p.gain : (p, q) => q.gain - p.gain;
    const main = out.filter(t => !t.dg).sort(ord), spd = out.filter(t => t.dg).sort((p, q) => (q.near - p.near) || ord(p, q));
    return { main: main.slice(0, lim || 12), spd: spd.slice(0, lim || 12), gA: rA.gcd, gB: rB.gcd };
  }
  const SLN2 = sl => sl === 'rg' ? '반지 두 칸' : SLN[sl];
  function ordSeg() { return `<div class="seg sm">${[['eff', '효율 순'], ['easy', '얻기 쉬운 순']].map(([k, t]) => `<button type="button" data-ord="${k}" class="${S.ord === k ? 'on' : ''}">${t}</button>`).join('')}</div>`; }
  // 차이 숫자 색: good=true(클수록 좋음) · false(작을수록 좋음 = GCD) · null(좋고 나쁨이 정해지지 않음 = 속도 → 회색)
  const dCls = (v, good) => v === 0 || good == null ? 'nt' : (good ? v > 0 : v < 0) ? 'up' : 'dn';
  // 「이것부터 바꾸세요」 카드 (비교 탭)
  function tdCard(t, i, top) {
    return `<div class="td in${top ? ' top' : ''}"><div class="r1"><span class="dot${top ? ' cur' : ''}">${i + 1}</span><b class="nw">${SLN2(t.sl)}</b><span class="sp"></span><b class="num nw ${pctC(t.gain)}">${pctT(t.gain)}</b></div>
      <div class="nm">${esc(t.x ? t.x.n : '')}</div><div class="r1 tg">${srcPl(t.x)}${t.x ? pl(String(t.x.l), 'nb') : ''}${t.dg ? pl('GCD ' + sgn(t.dg, 2), t.near ? 'sea' : '') : ''}${t.near ? pl('B 의 GCD 쪽', 'sea') : ''}</div></div>`;
  }
  // 마테리아 두 줄 견주기: 서로 짝이 없는 알만 true (같은 알은 흐리게, 다른 알만 색)
  function matDiff(ma, mb) { const cnt = {}; for (const c of mb) cnt[c] = (cnt[c] || 0) + 1; return ma.map(c => { if (cnt[c]) { cnt[c]--; return false; } return true; }); }
  const matPills = (m, df) => m.length ? m.map((c, k) => pl(matTxt(c), 'mp ' + (df[k] ? 'mx c-' + ((K.M[c] || {}).p || '') : 'mq'))).join('') : '<span class="mut sm">마테리아 없음</span>';
  // 업그레이드 길: 「이것부터」 1위를 바꾼 뒤 다시 1위를 고르는 차례(탐욕 순서)로 B 까지 · 누적 기대값과 그때 GCD
  function upPath(A, B0) {
    const j = job(), B = al(A, B0) || B0, rA = C(A, B); const ck = s => Object.assign(clone(s), { key: A.key, lv: A.lv, sy: A.sy }); let T = ck(A); const out = [];
    for (let n = 0; n < 12; n++) {
      const t = todo(T, B, 12), all = t.main.concat(t.spd); if (!all.length) break;
      const top = all.reduce((p, q) => q.gain > p.gain ? q : p);
      const N = ck(T);
      if (top.sl === 'rg') { for (const z of ['r1', 'r2']) { if (B.it[z]) N.it[z] = JSON.parse(JSON.stringify(B.it[z])); else delete N.it[z]; } }
      else N.it[top.sl] = JSON.parse(JSON.stringify(B.it[top.sl]));
      const r = C(N, B); out.push({ sl: top.sl, x: top.x, cum: r.score / rA.score - 1, gcd: r.gcd }); T = N;
    }
    return out;
  }
  function pathView(P) {
    if (!P.length) return '';
    const mx = Math.max(0.0001, ...P.map(p => Math.abs(p.cum)));
    return `<div class="hrow mt"><h3 class="h3">업그레이드 길</h3><span class="mut sm">한 칸씩 이어 바꿀 때 · 바꿀 때마다 그다음 이득이 가장 큰 칸</span></div>
      <div class="upg in">${P.map((p, i) => `<div class="upr"><span class="dot${i === 0 ? ' cur' : ''}">${i + 1}</span><b class="nw">${SLN2(p.sl)}</b><span class="nm mut sm" title="${esc(p.x ? p.x.n : '')}">${esc(p.x ? shortItem(p.x) : '')}</span><span class="bar"><i style="width:${(Math.abs(p.cum) / mx * 100).toFixed(1)}%"></i></span><b class="num nw ${pctC(p.cum)}">${pctT(p.cum)}</b><span class="num sm nw mut">GCD ${p.gcd.toFixed(2)}</span></div>`).join('')}</div>`;
  }
  /* ---------- ⚖️ 비교 (거울 장비창) ---------- */
  //   A 와 B 를 장비창처럼 마주 놓음 · 가운데 등뼈 = 부위 · 칸 상태 · 「이 칸만 B 로 바꾸면 몇 %」(todo 와 같은 계산)
  //   A 가 내 장비 벌이면 칸마다 「A 에 껴 보기」 (알림에서 되돌리기) · 위에는 결론 띠와 능력치 줄다리기 막대
  function cmpKeys() {
    let ka = S.va[S.job] || myKey(); if (ka === 'my') ka = myKey();
    const kb0 = S.vb[S.job] || bKey();
    const A = getSet(ka) || getSet(myKey()), B0 = getSet(kb0 === 'my' ? myKey() : kb0) || getSet(bKey()) || getSet(myKey());
    return { ka: A.key, kb: B0.key, A, B0 };
  }
  function cmpView() {
    const j = job(), { ka, kb, A, B0 } = cmpKeys(), B = al(A, B0);
    const ra = C(A, B), rb = C(B, A), dg = +(rb.gcd - ra.gcd).toFixed(2), dv = rb.score / ra.score - 1, cxd = cxKey(ra.cx) !== cxKey(rb.cx);
    const aOn = hasIt(A), bOn = hasIt(B);
    const T = todo(A, B, 99), G = {}; for (const t of T.main.concat(T.spd)) { if (t.sl === 'rg') { G.r1 = t; G.r2 = t; } else G[t.sl] = t; }
    const canTry = /^m\d$/.test(ka) && edit();
    let nD = 0, nM = 0, nS = 0;
    const st = {}; for (const [sl] of slotsOf(j)) { const a = A.it[sl], b = B.it[sl], same = sameE(a, b), mo = !same && a && b && a.i === b.i; st[sl] = same ? 's' : mo ? 'm' : 'd'; if (same) nS++; else if (mo) nM++; else nD++; }
    // 결론 띠
    const vtxt = !aOn || !bOn ? `<b class="vbig">—</b><span>${!aOn ? 'A 가 비어 있습니다. 계산표에서 장비를 넣거나 A 를 다른 세트로 골라 주세요.' : 'B 가 비어 있습니다.'}</span>`
      : Math.abs(dv) < SAMEP ? `<b class="vbig">같음</b><span>두 세트의 기대값이 같습니다.</span>`
      : `<span class="vk">B 가 A 보다</span><b class="vbig num ${pctC(dv)}">${pctT(dv)}</b><span>${dv > 0 ? '셉니다' : '약합니다'} <span class="mut">(기대값 · 속도 반영 추정)</span></span>`;
    const verdict = `<div class="vd"><div class="vl">${vtxt}</div><div class="vr">${pl('GCD ' + ra.gcd.toFixed(2) + ' → ' + rb.gcd.toFixed(2), dg ? 'sea' : '')}${pl('장비 다름 ' + nD, nD ? 'warn' : '')}${pl('마테리아만 ' + nM, nM ? 'gold' : '')}${pl('같음 ' + nS, 'ok')}${cxd ? pl('동기화 조건 다름', 'warn') : ''}</div></div>`;
    // 능력치 줄다리기: B − A · 왼쪽(빨강) = A 쪽이 많음 · 오른쪽(초록) = B 쪽이 많음 · 속도는 회색 (좋고 나쁨 없음)
    const ks = cols(j).concat([j.ms]), dd = ks.map(k => rb.st[k] - ra.st[k]), mx = Math.max(1, ...dd.map(Math.abs));
    const tug = `<div class="tug" role="table" aria-label="능력치 차이 (B − A)"><div class="tgh" role="row"><span></span><span class="k">A 가 많음</span><span class="k r">B 가 많음</span><span class="k r">B − A</span></div>${ks.map((k, i) => { const v = dd[i], w = (Math.abs(v) / mx * 100).toFixed(1), nt = k === j.sp, c = nt ? 'z' : v > 0 ? 'p' : 'm';
      return `<div class="tgr" role="row"><span class="k c-${k} nw">${SN[k]}</span><span class="tl3">${v < 0 ? `<i class="${c}" style="width:${w}%"></i>` : ''}</span><span class="tr3">${v > 0 ? `<i class="${c}" style="width:${w}%"></i>` : ''}</span><b class="num nw ${dCls(v, nt ? null : true)}">${sgn(v)}</b></div>`; }).join('')}</div>`;
    const top = `<section class="card pad"><div class="hrow"><h2 class="h2">두 세트 비교</h2><span class="mut sm">장비창처럼 마주 놓고 칸마다 차이를 봅니다</span></div>
      <div class="cpk"><div class="cpa"><span class="dot">A</span>${setSel('data-vsa', ka)}</div><button type="button" class="bt sm" data-a="swap" title="A 와 B 를 맞바꿉니다" aria-label="A 와 B 맞바꾸기">⇄ 맞바꾸기</button><div class="cpa"><span class="dot cur">B</span>${setSel('data-vsb', kb)}</div></div>
      ${cxd ? `<p class="mut sm cxn">${pl('동기화 조건 다름', 'warn')} A 는 ${esc(cxTxt(ra.cx) || '동기화 없음')}, B 는 ${esc(cxTxt(rb.cx) || '동기화 없음')} 조건입니다. 같은 조건끼리 견주어야 차이가 맞습니다.</p>` : (ra.cx && ra.cx.sy ? `<p class="mut sm cxn">${pl(cxTxt(ra.cx) + ' 동기화', 'sea')} 두 세트 모두 이 조건으로 계산했습니다.</p>` : '')}
      ${B0 && B0.key === 'sh' ? `<p class="mut sm cxn">${pl('받은 장비', 'sea')} 공유 주소로 받은 장비입니다. 이 브라우저를 닫으면 사라집니다. <button type="button" class="tl ed" data-a="shkeep"${edit() ? '' : ' disabled'}>내 벌로 저장</button></p>` : ''}
      ${verdict}<div class="vg"><div class="vnum">${[['GCD', ra.gcd.toFixed(2), rb.gcd.toFixed(2)], ['기대값', fmt(ra.score), fmt(rb.score)], ['극대화', pct1(ra.critRate), pct1(rb.critRate)], ['직격', pct1(ra.dhRate), pct1(rb.dhRate)], ['평균 아이템 레벨', String(ra.il || '—'), String(rb.il || '—')]].map(z => `<div class="vn"><span class="k">${z[0]}</span><span class="num nw"><b>${z[1]}</b> <span class="mut">→</span> <b>${z[2]}</b></span></div>`).join('')}</div>${tug}</div></section>`;
    // 거울 장비창
    const side = (e, x, df, cls) => `<div class="mc2 in ${cls}">${ico(x, 'ic sm')}<div class="mt2"><span class="nm" title="${esc(x ? x.n : '')}">${x ? esc(x.n) : '<span class="mut">비어 있음</span>'}</span>${x ? `<span class="mats">${pl(String(x.l), 'nb')}${e.rs ? Object.keys(e.rs).map(k => pl(SS[k] + ' +' + e.rs[k], 'mp mq')).join('') : matSlots(x) ? matPills((e && e.m) || [], df) : ''}</span>` : ''}</div></div>`;
    const rows = slotsOf(j).map(([sl]) => {
      const a = A.it[sl], b = B.it[sl], s0 = st[sl]; if (s0 === 's' && S.hs) return '';
      const xa = a && K.I[a.i], xb = b && K.I[b.i], ma = (a && a.m) || [], mb = (b && b.m) || [];
      const da = s0 === 's' ? ma.map(() => false) : matDiff(ma, mb), db = s0 === 's' ? mb.map(() => false) : matDiff(mb, ma);
      const g = G[sl], tk = g && g.sl === 'rg' ? 'rg' : sl;
      const spine = `<div class="spn"><b class="nw">${SLN[sl]}</b>${s0 === 's' ? pl('같음', 'ok') : s0 === 'm' ? pl('마테리아만', 'gold') : pl('장비 다름', 'warn')}${g && aOn ? `<b class="num nw sg ${pctC(g.gain)}" title="A 의 이 칸만 B 것으로 바꾸면 (GCD ${sgn(g.dg, 2)})">${pctT(g.gain)}</b>` : ''}${canTry && s0 !== 's' && b ? `<button type="button" class="tl ed" data-try="${tk}" title="A 의 이 칸만 B 것으로 바꿉니다 (알림에서 되돌리기)">A 에 껴 보기</button>` : ''}</div>`;
      return `<div class="mrw s-${s0}">${side(a, xa, da, 'a')}${spine}${side(b, xb, db, 'b')}</div>`;
    }).join('');
    const mir = `<section class="card pad"><div class="hrow"><h3 class="h3">거울 장비창</h3><span class="mut sm">가운데 % = 그 칸 하나만 B 로 바꿀 때</span><span class="sp"></span><button type="button" class="bt sm" data-a="hs" aria-pressed="${!!S.hs}">${S.hs ? '같은 칸도 보기' : '같은 칸 숨기기'}</button></div>
      <div class="mrh"><span class="k nm"><span class="dot">A</span> ${esc(A.n || '')}</span><span class="k c">부위</span><span class="k nm r">${esc(B.n || '')} <span class="dot cur">B</span></span></div>
      <div class="mir">${rows || '<div class="mut">모든 칸이 같습니다.</div>'}</div></section>`;
    // 이것부터 · 속도 계단 · 업그레이드 길 (예전 4단계 그대로)
    const T8 = todo(A, B, 8);
    const td = T8.main.length ? T8.main.map((t, i) => tdCard(t, i, i === 0)).join('') : `<div class="mut" style="grid-column:1/-1">${T8.spd.length ? 'GCD 를 그대로 두고 바꿀 칸은 없습니다. 아래 「속도 계단 맞춤」을 보세요.' : 'A 와 B 가 모든 칸이 같습니다. 바꿀 것이 없습니다.'}</div>`;
    const sp = T8.spd.length ? `<div class="hrow mt"><h3 class="h3">속도 계단 맞춤</h3><span class="mut sm">GCD 가 바뀌는 칸 · 지금 ${T8.gA.toFixed(2)} → B ${T8.gB.toFixed(2)}</span></div>
      <p class="mut sm">속도를 바꾸면 손에 익은 사이클이 달라집니다. B 의 GCD 쪽으로 가는 칸을 앞에 두었고, 이득 % 는 속도를 넣은 추정값입니다.</p><div class="tds">${T8.spd.map((t, i) => tdCard(t, i, false)).join('')}</div>` : '';
    const nxt = `<section class="card pad"><div class="hrow"><h3 class="h3">이것부터 바꾸세요</h3><span class="mut sm">A 의 한 칸만 B 로 바꿨을 때 · GCD 그대로</span><span class="sp"></span>${ordSeg()}</div>
      ${S.ord === 'easy' ? '<p class="mut sm">얻기 쉬운 순: 거래소에서 살 수 있는 제작 장비와 매주 모으는 석판을 앞에, 영식 위층 · 유물 · 절을 뒤에 둔 대략의 순서입니다.</p>' : ''}
      <div class="tds">${td}</div>${sp}${pathView(upPath(A, B0))}</section>`;
    return jobCard() + top + mir + nxt;
  }
  // 「A 에 껴 보기」: A(내 장비 벌)의 그 칸만 B 것으로 · 유일 반지가 겹치면 두 칸을 같이
  function tryOn(sl) {
    const { ka, kb } = cmpKeys(); if (!/^m\d$/.test(ka)) return;
    const a = S.job, i = +ka.slice(1), L = myList(), s = L[i]; if (!s) return;
    const B = al(s, getSet(kb)); if (!B) return;
    const old = JSON.parse(JSON.stringify(s.it)); let zs = sl === 'rg' ? ['r1', 'r2'] : [sl];
    if (zs.length === 1 && /^r[12]$/.test(sl)) { const os = sl === 'r1' ? 'r2' : 'r1', b = B.it[sl], x = b && K.I[b.i]; if (x && x.u && s.it[os] && s.it[os].i === b.i) zs = ['r1', 'r2']; }
    for (const z of zs) { if (B.it[z]) s.it[z] = JSON.parse(JSON.stringify(B.it[z])); else delete s.it[z]; }
    save(); draw(); const nm = zs.length > 1 ? '반지 두 칸' : SLN[sl];
    toast(`A(${s.n})의 ${nm}${eul(nm)} B 것으로 바꿨습니다.`, () => { const M = S.my[a]; if (Array.isArray(M) && M[i]) M[i].it = old; S.job = a; });
  }

  /* ---------- 📋 계산표 ---------- */
  //   기본 = 장비창 모양(armView) · 「표로 보기」 = 부위 × 능력치 표(tblView, 비교 열 3개까지)
  function calcView() {
    const ed = edit() ? '' : ' disabled';
    const rsel = `<select class="isel rsel" data-race aria-label="종족 (주능력치 보정)"><option value="0">종족 고르기 (보정 제외)</option>${D.jobs.tr.map(t => `<option value="${t.id}"${S.race === t.id ? ' selected' : ''}>${esc(t.n)}</option>`).join('')}</select>`;
    const load = `<select class="isel ed lsel" data-loadleft aria-label="세트로 덮어쓰기" title="고른 세트로 내 장비 전체를 덮어씁니다. 알림의 「되돌리기」로 바로 전 장비로 돌아갈 수 있습니다."${ed}><option value="">세트로 덮어쓰기…</option>${setOpts('', false)}</select>`;
    const vw = `<div class="seg sm" role="group" aria-label="보기 방식">${[['arm', '장비창'], ['tbl', '표로 보기']].map(([k, t]) => `<button type="button" data-cv="${k}" class="${S.cv === k ? 'on' : ''}" aria-pressed="${S.cv === k}">${t}</button>`).join('')}</div>`;
    const bar = `<div class="tb">${rsel}<button type="button" class="bt sm ed" data-a="copyb"${ed} title="지금 내 장비를 목표 세트로 덮어씁니다 (알림에서 되돌릴 수 있음)">목표와 같게 시작</button><button type="button" class="bt sm ed" data-a="clear"${ed} title="알림에서 되돌릴 수 있습니다">모두 비우기</button>${load}<span class="sp"></span>${vw}</div>`;
    return jobCard() + `<div class="card tbx">${myBar()}${bar}${S.cv === 'tbl' ? tblView() : armView()}${edit() ? '' : '<p class="mut sm">보기 권한이라 표를 바꿀 수 없습니다.</p>'}</div>`;
  }
  function armView() {
    const j = job(), my = mySet(), t0 = getSet(bKey()), ref = t0 ? al(my, t0) : null, r = C(my, t0), rt = t0 ? C(t0) : null, on = hasIt(my);
    const cell = (sl, rgt) => { const e = my.it[sl], x = e && K.I[e.i], o = ref && ref.it[sl], diff = !!(ref && on && !sameE(e, o)), w = r.wslot[sl] || 0, ox = o && K.I[o.i];
      return `<div class="asl in${diff ? ' diff' : ''}${rgt ? ' rt' : ''}"><div class="ah">${ico(x)}<div class="at"><span class="k">${SLN[sl]}</span>${x ? `<span class="ab2">${pl(String(x.l), 'nb')}${srcPl(x)}</span>` : '<span class="mut sm nw">비어 있음</span>'}</div></div>
        <select class="isel ed" data-sl="${sl}" aria-label="${SLN[sl]} 장비"${edit() ? '' : ' disabled'}>${itemOpts(j, sl, e ? e.i : 0, r.cx)}</select>
        ${x && (matSlots(x) || x.rl || w) ? `<div class="mats">${matRow(j, 'my', sl, e, !edit(), r)}${w ? `<span class="waste">${w} 낭비</span>` : ''}</div>` : ''}
        ${diff ? `<div class="tob nm" title="${esc(ox ? ox.n : '')}">→ 목표: ${ox ? esc(shortItem(ox)) : '비어 있음'}</div>` : ''}</div>`; };
    const nd = ref ? slotsOf(j).filter(([sl]) => !sameE(my.it[sl], ref.it[sl])).length : 0;
    const dv = rt && on ? r.score / rt.score - 1 : 0, dg = rt && on ? +(r.gcd - rt.gcd).toFixed(2) : 0;
    const extra = `<div class="fr2"><span class="k">음식</span><select class="isel fsel ed" data-food="my" aria-label="음식"${edit() ? '' : ' disabled'}>${foodOpts(my.f, r.cx)}</select></div>
      <div class="fr2"><span class="k">목표</span><select class="isel" data-tgt aria-label="목표 세트" title="${esc(t0 ? t0.n : '')}">${setOpts(bKey(), false)}</select></div>
      ${rt ? `<div class="tgs">${on ? `<span class="k">목표 대비</span><b class="num ${pctC(dv)}">${pctT(dv)}</b>${dg ? pl('GCD ' + sgn(dg, 2), 'sea') : ''}${pl(nd ? nd + '칸 다름' : '모두 같음', nd ? 'warn' : 'ok')}` : '<span class="mut sm">장비를 넣으면 목표와 견줍니다. 「목표와 같게 시작」을 누른 뒤 다른 칸만 고치면 빠릅니다.</span>'}</div>` : ''}
      ${r.waste ? `<p class="waste">마테리아 ${r.waste}점이 상한을 넘어 버려지고 있습니다. <button type="button" class="tl" data-lec="7">7강 · 마테리아 기초</button></p>` : ''}
      <details class="tdt"><summary>보조 능력치 계단 보기 <span class="mut sm">다음 계단까지 · 남는 값</span></summary>${tierBand(r, j)}<p class="mut sm">남는 값은 지금 계단을 넘고 남은 점수라, 그만큼 다른 능력치로 옮겨도 이 능력치 효과는 그대로입니다.</p></details>`;
    const cxBar = r.cx && r.cx.sy ? `<p class="mut sm cxn">${pl(cxTxt(r.cx) + ' 동기화', 'sea')} 목표가 「${esc(grpLabel(t0))}」 세트라 내 장비도 그 조건으로 계산합니다. 높은 장비는 능력치가 깎이고 마테리아 효과가 없습니다.</p>` : '';
    let todoH = '';
    if (rt && on) {
      const TD = todo(my, t0, 6), all = TD.main.concat(TD.spd), mx = Math.max(0.0001, ...all.map(z => Math.abs(z.gain)));
      const row = (t, i, cur) => `<div class="tr2"><span class="dot${cur ? ' cur' : ''}">${i + 1}</span><b class="nw">${SLN2(t.sl)}</b>${srcPl(t.x)}<span class="bar"><i style="width:${(Math.abs(t.gain) / mx * 100).toFixed(1)}%"></i></span><b class="num nw ${pctC(t.gain)}">${pctT(t.gain)}</b></div>`;
      todoH = `<section class="in tdo"><div class="hrow"><h3 class="h3">목표까지 이것부터</h3><span class="mut sm">한 칸만 목표 것으로 바꿀 때 · GCD 그대로</span><span class="sp"></span>${ordSeg()}<button type="button" class="tl" data-gt="cmp">비교 탭에서 자세히 →</button></div>
        <div class="tdg"><div class="tl2">${TD.main.map((t, i) => row(t, i, i === 0)).join('') || `<div class="mut sm">${TD.spd.length ? 'GCD 를 그대로 두고 바꿀 칸은 없습니다.' : '목표와 모든 칸이 같습니다.'}</div>`}</div>
        ${TD.spd.length ? `<div class="tl2"><div class="hrow"><b class="h4">속도 계단 맞춤</b><span class="mut sm">GCD ${TD.gA.toFixed(2)} → ${TD.gB.toFixed(2)}</span></div>${TD.spd.map((t, i) => row(t, i, false).replace('</b><', `</b>${pl('GCD ' + sgn(t.dg, 2), t.near ? 'sea' : '')}<`)).join('')}</div>` : ''}</div></section>`;
    }
    return `${cxBar}${armGrid(j, cell, heroStats(j, r, esc(j.n) + ' · ' + esc(mySet().n), extra))}${todoH}`;
  }
  // 표로 보기 (부위 × 능력치 · 비교 열 3개까지 · 오른쪽 한눈에 · 이것부터)
  function tblView() {
    const j = job(), my = mySet(), cs = cols(j);
    const cmp = (S.cmp[S.job] || [bKey()]).filter(k => getSet(k) && k !== myKey()).slice(0, 3);
    const cS = cmp.map(k => al(my, getSet(k))); // 반지 두 칸은 내 장비에 맞춰 짝지은 뒤 비교
    const first = cS[0] || null, rf = first ? C(first) : null;
    const r = C(my, first); // 내 장비는 비교 1 의 동기화 조건으로 (절 세트를 비교 1 로 고르면 그 절 조건)
    const gst = grpState(); // 칩은 고른 묶음 것만 + 이미 고른 것 · 내 장비의 다른 벌도 칩으로
    const others = myList().map((s, i) => 'm' + i).filter(k => k !== myKey() && hasIt(getSet(k))).map(getSet);
    const pool = others.concat(sets().filter(s => gst.list.some(z => z.key === s.key) || cmp.includes(s.key)));
    const chip = s => { const ci = cmp.indexOf(s.key); return `<button type="button" class="ck${ci >= 0 ? ' on' : ''}${s.my ? ' myc' : ''}" data-cmp="${s.key}" aria-pressed="${ci >= 0}" title="${esc(s.n)}">${ci >= 0 ? (ci + 1) + ' · ' : ''}${grpOf(s) === 'ult' || grpOf(s) === 'var' ? esc(subN(s)) + ' · ' : ''}${esc(s.n.replace(/\s*\(([^()]*)\)\s*$/, ' · $1'))}</button>`; };
    // 칩이 많으면(8개 넘음) 고른 것만 칩으로 · 나머지는 고르기 상자 (「모두 보기」로 펼침)
    const many = pool.length > 8, fold = many && !S.ce;
    const addSel = fold ? `<select class="isel csel" data-cmpadd aria-label="비교할 세트 더하기"><option value="">세트 더하기… (${pool.length - cmp.length}개)</option>${pool.filter(s => !cmp.includes(s.key)).map(s => `<option value="${s.key}">${esc((s.my ? '내 장비 · ' : '') + s.n)}</option>`).join('')}</select>` : '';
    const chips = (fold ? pool.filter(s => cmp.includes(s.key)) : pool).map(chip).join('') + addSel
      + (many ? `<button type="button" class="tl" data-a="ce" aria-expanded="${!fold}">${fold ? '모두 보기 ' + pool.length : '접기'}</button>` : '')
      + (cmp.length >= 3 ? `<span class="mut sm nw cfull">3개까지 · 더 고르면 1번이 빠집니다</span>` : '');
    const rows = slotsOf(j).map(([sl]) => {
      const e = my.it[sl], x = e && K.I[e.i];
      // 그 칸의 실제 능력치 (마테리아로 오른 값 · 동기화로 깎인 값까지) = CORE 가 계산한 r.sst
      const tot = r.sst[sl] || {};
      const dif = first && !sameE(e, first.it[sl]); // 줄 강조는 비교 1 기준 (「한눈에」의 N칸 다름과 같은 기준) · 비교 2·3 은 칸 안쪽 표시
      const w = r.wslot[sl] || 0;
      return `<tr class="${dif ? 'df' : ''}"><th class="slt" scope="row"><span class="nw">${SLN[sl]}</span></th>
        <td class="itc"><div class="itw">${ico(x, 'ic sm')}<select class="isel ed" data-sl="${sl}" aria-label="${SLN[sl]} 장비"${edit() ? '' : ' disabled'}>${itemOpts(j, sl, e ? e.i : 0, r.cx)}</select></div></td>
        <td class="srcc" data-l="얻는 곳">${srcPl(x)}</td>
        ${cs.map(k => `<td class="n st" data-l="${SS[k]}"><span class="c-${k}">${x && tot[k] ? tot[k] : '–'}</span></td>`).join('')}
        <td class="mc" data-l="마테리아"><div class="mats">${matRow(j, 'my', sl, e, !edit(), r)}${w ? `<span class="waste">${w} 낭비</span>` : ''}</div></td>
        ${cS.map((s, ci) => { const o = s && s.it[sl], ox = o && K.I[o.i]; return `<td class="cc${sameE(e, o) ? '' : ' x'}" data-l="비교 ${ci + 1}" title="${esc(s ? s.n : '')}${ox ? ' — ' + esc(ox.n) : ''}"><span class="nm">${ox ? `<span class="il">${ox.l}</span> ${esc(shortItem(ox))}` : '—'}</span>${o && o.m && o.m.length ? `<span class="mut sm nw">${o.m.map(matTxt).join(' · ')}</span>` : ''}${axHas(s, sl) ? `<span class="mut sm nw" title="동기화되면 같은 보조 능력치 장비는 모두 같은 값이 됩니다">${AXT}</span>` : ''}</td>`; }).join('')}</tr>`;
    }).join('');
    const foot = `<tr class="ft"><th scope="row">합계</th><td class="itc"><div class="itw"><span class="k">음식</span><select class="isel fsel ed" data-food="my"${edit() ? '' : ' disabled'}>${foodOpts(my.f, r.cx)}</select></div></td>
      <td class="srcc" data-l="평균 아이템 레벨"><b class="num">${r.il || '—'}</b></td>
      ${cs.map(k => `<td class="n st" data-l="${SS[k]}"><b class="c-${k}">${r.st[k]}</b></td>`).join('')}<td class="mc" data-l="낭비">${r.waste ? `<span class="waste">${r.waste}점 낭비</span>` : '<span class="mut sm">낭비 없음</span>'}</td>
      ${cS.map((s, ci) => { const rr = C(s), dg = +(rr.gcd - r.gcd).toFixed(2), dv = rr.score / r.score - 1, same = cxKey(rr.cx) === cxKey(r.cx); return `<td class="cc" data-l="비교 ${ci + 1}"><span class="cf"><b class="num nw">GCD ${rr.gcd.toFixed(2)} · ${fmt(rr.score)}</b><span class="cfr">${!same ? pl('조건 다름', 'warn', ` title="${esc(cxTxt(rr.cx) || '동기화 없음')} — 내 장비는 비교 1 조건으로 계산"`) : `${dg ? pl('속도 다름 ' + sgn(dg, 2), 'sea') : ''}<span class="num sm nw ${pctC(dv)}">${pctT(dv)}</span>`}</span></span></td>`; }).join('')}</tr>`;
    const head = `<tr><th>부위</th><th>내 장비 (고르기)</th><th>얻는 곳</th>${cs.map(k => `<th class="n c-${k}">${SS[k]}</th>`).join('')}<th>마테리아</th>${cmp.map((k, ci) => `<th class="cch" title="${esc(getSet(k).n)}">${(n => { const i = n.indexOf(' · '), h = i < 0 ? n : n.slice(0, i), t = i < 0 ? '' : n.slice(i + 3).replace(/\s*\(([^()]*)\)\s*$/, ' · $1'); return `<span class="nm">비교 ${ci + 1} · ${esc(h)}</span>${t ? `<span class="nm mut sm">${esc(t)}</span>` : ''}`; })(getSet(k).n)}</th>`).join('')}</tr>`;
    const nd = rf ? slotsOf(j).filter(([sl]) => !sameE(my.it[sl], first.it[sl])).length : 0;
    const raceN = S.race ? '' : ' <span class="mut sm nw">종족 보정 제외</span>';
    const TD = rf ? todo(my, first, 6) : null;
    const tdMx = TD ? Math.max(0.0001, ...TD.main.concat(TD.spd).map(z => Math.abs(z.gain))) : 1;
    const tdRow = (t, i, cur) => `<div class="tr2"><span class="dot${cur ? ' cur' : ''}">${i + 1}</span><b class="nw">${SLN2(t.sl)}</b>${srcPl(t.x)}<span class="bar"><i style="width:${(Math.abs(t.gain) / tdMx * 100).toFixed(1)}%"></i></span><b class="num nw ${pctC(t.gain)}">${pctT(t.gain)}</b></div>`;
    const side = `<aside class="side"><section class="card pad"><div class="hrow"><h3 class="h3">한눈에</h3><span class="sp"></span>${rf ? pl(nd ? nd + '칸 다름' : '모두 같음', nd ? 'warn' : 'ok') : ''}</div>
      <table class="mini"><tr><th></th><th class="n">내 장비</th>${rf ? '<th class="n">비교 1</th>' : ''}</tr>
      <tr><td>GCD</td><td class="n"><b>${r.gcd.toFixed(2)}</b></td>${rf ? `<td class="n"><b>${rf.gcd.toFixed(2)}</b></td>` : ''}</tr>
      ${j.hs ? `<tr><td class="mut">가속 없는 GCD</td><td class="n">${r.gcd25.toFixed(2)}</td>${rf ? `<td class="n">${rf.gcd25.toFixed(2)}</td>` : ''}</tr>` : ''}
      <tr><td>극대화 확률</td><td class="n"><b>${pct1(r.critRate)}</b></td>${rf ? `<td class="n"><b>${pct1(rf.critRate)}</b></td>` : ''}</tr>
      <tr><td>극대화 배율</td><td class="n">×${r.critMult.toFixed(3)}</td>${rf ? `<td class="n">×${rf.critMult.toFixed(3)}</td>` : ''}</tr>
      <tr><td>직격 확률</td><td class="n"><b>${pct1(r.dhRate)}</b></td>${rf ? `<td class="n"><b>${pct1(rf.dhRate)}</b></td>` : ''}</tr>
      <tr><td>의지력 배율</td><td class="n"><b>×${r.detMult.toFixed(3)}</b></td>${rf ? `<td class="n"><b>×${rf.detMult.toFixed(3)}</b></td>` : ''}</tr>
      ${j.r === 't' ? `<tr><td>불굴 배율</td><td class="n">×${r.tenMult.toFixed(3)}</td>${rf ? `<td class="n">×${rf.tenMult.toFixed(3)}</td>` : ''}</tr>` : ''}
      <tr><td>${SN[j.ms]}${raceN}</td><td class="n">${fmt(r.st[j.ms])}</td>${rf ? `<td class="n">${fmt(rf.st[j.ms])}</td>` : ''}</tr>
      <tr><td class="mut">한 방 기대값 (위력 100)</td><td class="n">${fmt(r.dmg)}</td>${rf ? `<td class="n">${fmt(rf.dmg)}</td>` : ''}</tr>
      <tr title="${esc(SCORE_TIP)}"><td>기대값 <span class="mut sm">속도 반영 · 추정</span></td><td class="n"><b>${fmt(r.score)}</b></td>${rf ? `<td class="n"><b>${fmt(rf.score)}</b></td>` : ''}</tr></table>
      ${rf && Math.abs(rf.gcd - r.gcd) > 0.001 ? `<p class="mut sm tier">${pl('속도 다름', 'sea')} 비교 1 과 GCD 가 ${sgn(+(r.gcd - rf.gcd).toFixed(2), 2)} 다릅니다. 기대값 차이는 추정입니다.</p>` : ''}
      <p class="mut sm tier">GCD 다음 계단까지 ${SN[j.sp]} <b>+${r.next}</b> 필요합니다.</p>
      <div class="hrow"><b class="h4">계단 띠</b><span class="mut sm">내 장비 · 다음 계단까지 · 남는 값</span></div>${tierBand(r, j)}
      ${rf ? `<div class="dbar">${cs.map(k => { const d = r.st[k] - rf.st[k], w = Math.min(100, Math.abs(d) / 8), nt = k === j.sp; return `<div class="drow"><span class="k c-${k} nw">${SN[k]}</span><span class="num sm nw">${fmt(r.st[k])} / ${fmt(rf.st[k])}</span><span class="dtr"><i class="${nt ? 'z' : d >= 0 ? 'p' : 'm'}" style="width:${w.toFixed(1)}%${nt && d < 0 ? ';left:auto;right:0' : ''}"></i></span><b class="num nw ${dCls(d, nt ? null : true)}">${sgn(d)}</b></div>`; }).join('')}</div>
      <p class="mut sm tier">속도는 많고 적음에 좋고 나쁨이 없어 회색으로 보여 드립니다. GCD 로 판단해 주세요.</p>` : ''}</section>
      ${rf ? `<section class="card pad"><div class="hrow"><h3 class="h3">이것부터 바꾸세요</h3><span class="sp"></span>${ordSeg()}</div><div class="tl2">${TD.main.map((t, i) => tdRow(t, i, i === 0)).join('') || `<div class="mut sm">${TD.spd.length ? 'GCD 를 그대로 두고 바꿀 칸은 없습니다.' : '비교 1 과 모든 칸이 같습니다.'}</div>`}</div>
      ${TD.spd.length ? `<div class="hrow mt"><b class="h4">속도 계단 맞춤</b><span class="mut sm">GCD ${TD.gA.toFixed(2)} → ${TD.gB.toFixed(2)}</span></div><div class="tl2">${TD.spd.map((t, i) => tdRow(t, i, false).replace('</b><', `</b>${pl('GCD ' + sgn(t.dg, 2), t.near ? 'sea' : '')}<`)).join('')}</div>` : ''}</section>` : ''}</aside>`;
    const cxBar = r.cx && r.cx.sy ? `<p class="mut sm cxn">${pl(cxTxt(r.cx) + ' 동기화', 'sea')} 비교 1 이 「${esc(grpLabel(getSet(cmp[0])))}」 세트라, 내 장비도 그 조건으로 계산합니다. 높은 장비는 능력치가 깎이고 마테리아 효과가 없습니다.</p>` : '';
    return `<div class="tb"><span class="k">비교할 세트</span>${grpBar(gst, true)}<div class="cks">${chips}</div></div>${cxBar}
      <div class="main${cmp.length > 1 ? ' wide' : ''}" data-w="${cmp.length > 1 ? 1 : 0}"><div class="tcol"><div class="tw"><table class="gt"><thead>${head}</thead><tbody>${rows}</tbody><tfoot>${foot}</tfoot></table></div>
</div>${side}</div>`;
  }
  /* ---------- 📚 강의 ---------- */
  // 강의 목록 · 「강의 시작」 → 전체 화면 슬라이드(lecDeck) · 데이터: data/gear/lectures.json
  //   [{ n, t, a:강 색, sum, cover:그림, slides:[{ k:짧은 이름, h:제목, p:그림, c:그림 설명, pts:[[이모지, 낱말, 한 줄]], sum:한 줄 정리 }], quiz:[{ q, o:[보기], a:정답 번호, e:설명 }] }]
  //   그림(p.t): item 장비 카드 · vs 두 장비 · icons 아이콘 모음 · gear 장비 창 · big 큰 숫자 · bars 막대 · stair 계단 · flow 흐름 · tbl 표 · cap 상한 막대 · slots 마테리아 칸 · mul 곱하기 · time GCD 시간줄 · jobs 직업 · ladder 레벨 사다리 · img 화면 사진
  //   반 나누기(내용 난이도): 기초반 1~4 장비 · 아이템 레벨 · 주능력치 · 무기 / 중급반 5~8 보조능력치 · GCD 계단 · 마테리아 · 금단 / 고급반 9~12 얻는 곳 · BiS · 요리 · 계산기
  const LVL = [
    { n: '기초반', t: '장비 첫걸음', d: '장비 칸 · 아이템 레벨 · 주능력치 · 무기 — 장비를 처음 맞추는 분께', c: 'ok', e: '🌱', L: [1, 2, 3, 4] },
    { n: '중급반', t: '능력치와 마테리아', d: '보조능력치 · GCD 와 속도 계단 · 마테리아 · 금단 장착 — 숫자를 읽고 고르는 법', c: 'sea', e: '⚙️', L: [5, 6, 7, 8] },
    { n: '고급반', t: 'BiS 완성하기', d: '얻는 곳 · BiS 읽는 법 · 요리와 약 · 계산기로 비교 — 레이드 준비 마무리', c: 'gold', e: '👑', L: [9, 10, 11, 12] }];
  const lvOf = n => LVL.find(v => v.L.includes(n)) || null;
  function lectView() {
    const L = D.lect, done = L.filter(x => lectDone(x.n)).length, nx = (L.find(x => !lectDone(x.n)) || L[0]).n;
    const card = x => `<button type="button" class="lcard in${lectDone(x.n) ? ' done' : ''}" data-lec="${x.n}"><span class="r1"><span class="dot${lectDone(x.n) ? ' done' : ''}">${x.n}</span>${pl(`${(x.slides || []).length}장 · 퀴즈 ${(x.quiz || []).length}문제`, '')}<span class="sp"></span>${lectDone(x.n) ? pl('읽음', 'ok') : x.n === nx ? pl('다음', 'pri') : ''}</span><b>${esc(x.t)}</b><span class="mut sm">${esc(x.sum)}</span><span class="lgo2 nw">▶ 강의 시작</span></button>`;
    const rest = L.filter(x => !lvOf(x.n));
    const G = LVL.map(v => Object.assign({}, v, { xs: v.L.map(n => L.find(x => x.n === n)).filter(Boolean) })).filter(v => v.xs.length).concat(rest.length ? [{ n: '더 보기', t: '그 밖의 강의', d: '', c: '', e: '📎', xs: rest }] : []);
    const prog = v => { const dn = v.xs.filter(x => lectDone(x.n)).length; return { dn, nx2: v.xs.find(x => !lectDone(x.n)) || v.xs[0] }; };
    const map = `<div class="lmap">${G.map((v, i) => { const { dn } = prog(v); return `${i ? '<i class="la" aria-hidden="true">→</i>' : ''}<button type="button" class="lstep in lv-${v.c}" data-lvj="${i}"><span class="le" aria-hidden="true">${v.e}</span><span class="lt2"><b class="nw">${esc(v.n)}</b><span class="mut sm nw">${esc(v.t)}</span></span><span class="lpg" aria-hidden="true"><i style="width:${(dn / v.xs.length * 100).toFixed(0)}%"></i></span>${pl(dn + ' / ' + v.xs.length, dn === v.xs.length ? 'ok' : '')}</button>`; }).join('')}</div>`;
    const secs = G.map((v, i) => { const { dn, nx2 } = prog(v);
      return `<section class="lvs lv-${v.c}" data-lv="${i}"><div class="hrow lvh">${pl(v.n, v.c)}<h3 class="h3">${esc(v.t)}</h3><span class="mut sm nw">${v.xs[0].n}~${v.xs[v.xs.length - 1].n}강</span><span class="sp"></span><button type="button" class="bt sm" data-lec="${nx2.n}">${dn === v.xs.length ? '처음부터 다시' : dn ? nx2.n + '강 이어 보기' : '이 반 시작'}</button></div>${v.d ? `<p class="mut sm lvd">${esc(v.d)}</p>` : ''}<div class="lgrid">${v.xs.map(card).join('')}</div></section>`; }).join('');
    return `<div class="card pad"><div class="hrow"><h2 class="h2">장비 강의 ${L.length}강</h2>${pl(done + ' / ' + L.length + '강 마침', 'pri')}<span class="sp"></span><button type="button" class="pb" data-lec="${nx}">▶ ${nx}강 ${done && done < L.length ? '이어서 ' : ''}시작</button></div>
      <p class="mut lead2">기초반 → 중급반 → 고급반 차례로 들으시면 됩니다. 장비를 하나도 모르셔도 괜찮습니다. 강의를 누르면 전체 화면 슬라이드가 열리고, 클릭 · → · 스페이스(휴대폰은 옆으로 밀기)로 넘깁니다. 강의 끝의 퀴즈까지 풀면 「읽음」으로 표시됩니다.</p>${map}${secs}</div>`;
  }

  /* 강의 슬라이드 — 왼쪽 그림 + 오른쪽 번호 단계 · 조작: 클릭 · → · 스페이스 · 밀기로 넘김 · ← 이전 · Esc 닫기 · F 전체 화면 · 퀴즈는 1~4 키 */
  let lecEl = null;
  const LMD = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/「[^」]{1,26}」/g, m => `<span class="nw">${m}</span>`);
  const LIMG = (s, c) => `<img class="${c || 'li'}" src="./${esc(s)}" alt="" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">`;
  const LFIT = (t, w, mx) => `style="--fs:${Math.min(mx, w / Math.max(1, [...String(t)].length * 0.92)).toFixed(2)}"`; // 한 줄 글자 크기 (u 단위) — 긴 이름은 작게
  const LGRP = { m: '주능력치', v: '활력', s: '보조능력치', w: '무기' };
  function lecPic(p) {
    if (!p) return '';
    const T = p.t;
    if (T === 'img') return `<div class="pimg">${LIMG(p.src, 'shot')}</div>`;
    if (T === 'item') {
      let last = '';
      const rows = p.m.map((r, i) => { const g = r[2] === 'w' ? 'm' : r[2], head = p.grp && g !== last ? `<div class="gh g-${g}">${LGRP[g]}</div>` : ''; last = g;
        return `${head}<div class="ir g-${r[2]}${p.hl.includes(i) ? ' hl' : ''}${p.grp ? ' grp' : ''}"><span class="nw">${esc(r[0])}</span><b class="nw">${esc(r[1])}</b></div>`; }).join('');
      const n = p.mt && p.mt.length ? p.mt.length : (p.slots || 2);
      const mats = `<div class="ims">${Array.from({ length: n }, (_, i) => { const m = p.mt && p.mt[i]; return m ? `<span class="im on">${LIMG(m[2], 'mi')}<span class="nw">${esc(m[0])} +${m[1]}</span></span>` : `<span class="im"><i></i></span>`; }).join('')}<span class="iml nw">마테리아 칸 ${n}</span></div>`;
      return `<div class="icard${p.mini ? ' mini' : ''}${p.mid ? ' mid' : ''}">${p.tag ? `<span class="itag nw">${esc(p.tag)}</span>` : ''}<div class="ihd">${LIMG(p.src, 'iic')}<div><b class="inm nw" ${LFIT(p.n, p.mini ? 28 : 47, p.mini ? 2.2 : p.mid ? 2.6 : 3)}>${esc(p.n)}</b><div class="ipl"><span class="ilv nw">아이템 레벨 ${p.l}</span>${p.from ? `<span class="ifr nw">${esc(p.from)}</span>` : ''}</div></div></div><div class="irs">${rows}</div>${p.mini || p.mid ? '' : mats}</div>`;
    }
    if (T === 'vs') return `<div class="pvs">${lecPic(Object.assign({}, p.a, { mini: false, mid: true }))}<span class="vsm nw">${esc(p.mid || 'vs')}</span>${lecPic(Object.assign({}, p.b, { mini: false, mid: true }))}</div>`;
    if (T === 'icons' && (p.c || 3) <= 3 && p.r.length <= 4 && !p.big) return `<div class="prow">${p.r.map(r => `<div class="pr1 ${esc(r[3] || '')}">${r[0] ? LIMG(r[0], 'pri') : `<span class="pie">${r[4] || ''}</span>`}<div><b class="nw" ${LFIT(r[1], 40, 3)}>${esc(r[1])}</b>${r[2] ? `<span class="nw" ${LFIT(r[2], 40, 2.3)}>${esc(r[2])}</span>` : ''}</div></div>`).join('')}</div>`;
    if (T === 'icons') return `<div class="picons c${p.c || 3}${p.big ? ' big' : ''}">${p.r.map(r => `<div class="pic1 ${esc(r[3] || '')}">${r[0] ? LIMG(r[0], 'pii') : `<span class="pie">${r[4] || ''}</span>`}<b class="nw" ${LFIT(r[1], p.c >= 4 ? 14.5 : p.c === 3 ? 20 : 31, p.big ? 3.4 : 2.6)}>${esc(r[1])}</b>${r[2] ? `<span class="nw" ${LFIT(r[2], p.c >= 4 ? 14.5 : p.c === 3 ? 20 : 31, p.big ? 2.4 : 2)}>${esc(r[2])}</span>` : ''}</div>`).join('')}</div>`;
    if (T === 'gear') {
      const cell = k => { const s = p.s[k]; if (!s) return '<div class="gs ph"><i></i></div>';
        const g = k === 'wp' ? 'w' : ['ea', 'nk', 'wr', 'r1', 'r2'].includes(k) ? 'a' : 'r';
        return `<div class="gs${s.c ? ' s-' + s.c : ''}${p.groups ? ' g-' + g : ''}" aria-label="${esc(s.l)} ${esc(s.n)}">${LIMG(s.src, 'gi')}<span class="nw">${esc(s.l)}</span>${s.mt ? `<em>${'<i></i>'.repeat(s.mt)}</em>` : ''}</div>`; };
      return `<div class="pgear"><div class="gc">${['wp', 'hd', 'bd', 'hn', 'lg', 'ft'].map(cell).join('')}</div>
        <div class="gm"><span class="gj">${LIMG(p.job, 'gji')}</span><b class="nw">용기사</b>${p.avg ? `<span class="gav nw">${esc(p.avg)}</span>` : ''}${p.groups ? '<span class="glg"><i class="g-w"></i><span class="nw">무기</span><i class="g-r"></i><span class="nw">방어구</span><i class="g-a"></i><span class="nw">장신구</span></span>' : ''}${p.leg ? `<span class="glg">${p.leg.map(l => `<i class="s-${l[0]}"></i><span class="nw">${esc(l[1])}</span>`).join('')}</span>` : ''}</div>
        <div class="gc">${['', 'ea', 'nk', 'wr', 'r1', 'r2'].map(cell).join('')}</div></div>`;
    }
    if (T === 'big') return `<div class="pbig">${p.r.map(r => `<div><b class="nw">${esc(r[0])}<small>${esc(r[1])}</small></b><span class="nw">${esc(r[2])}</span></div>`).join('')}</div>`;
    if (T === 'bars') { const b = p.base || 0;
      return `<div class="pbars">${p.r.map(r => `<div class="pb1"><span class="nw">${esc(r[0])}</span><span class="tk"><i style="width:${Math.max(2, Math.min(100, (r[1] - b) / ((r[2] - b) || 1) * 100)).toFixed(1)}%"></i></span><b class="nw">${esc(r[3])}</b></div>`).join('')}</div>`; }
    if (T === 'stair') { const g = p.r.map(s => parseFloat(s[1])), lo = Math.min(...g), hi = Math.max(...g);
      return `<div class="pstair">${p.r.map((s, i) => `<div class="${i === p.hl ? 'on' : ''}"><b class="nw">${esc(s[1])}</b><span class="col"><i style="height:${(12 + (g[i] - lo) / ((hi - lo) || 1) * 88).toFixed(0)}%"></i></span><span class="nw">${esc(s[0])}</span></div>`).join('')}<p class="nw">⬅ 속도가 적을수록 GCD가 길어요</p></div>`; }
    if (T === 'flow') { const nodes = p.r.filter(x => typeof x !== 'string').length, v = p.v || nodes > 3;
      return `<div class="pflow${v ? ' v' : ''}">${p.r.map(x => typeof x === 'string' ? `<span class="fo nw">${v && x === '→' ? '↓' : esc(x)}</span>` : `<div class="fn">${/^assets\//.test(x[0]) ? LIMG(x[0], 'fi') : `<span class="fe">${x[0]}</span>`}<div><b class="nw" ${LFIT(x[1], v ? 44 : 19, 2.7)}>${esc(x[1])}</b>${x[2] ? `<span class="nw">${esc(x[2])}</span>` : ''}</div></div>`).join('')}</div>`; }
    if (T === 'tbl') { const cl = c => Array.isArray(c) ? `<span class="tcx">${/^assets\//.test(c[0]) ? LIMG(c[0], 'ti') : ''}<span class="nw">${esc(c[1])}</span></span>` : `<span class="nw">${esc(c)}</span>`;
      const len = Math.max(...[p.h].concat(p.r).map(r => r.reduce((t, c) => t + [...String(Array.isArray(c) ? c[1] : c)].length * 0.95 + (Array.isArray(c) && /^assets\//.test(c[0]) ? 2.9 : 0) + 2.9, 0)));
      return `<div class="ptbl" style="--fs:${Math.min(2.7, 62 / len).toFixed(2)}"><table><thead><tr>${p.h.map(h => `<th class="nw">${esc(h)}</th>`).join('')}</tr></thead><tbody>${p.r.map((r, i) => `<tr${i === p.hl ? ' class="hl"' : ''}>${r.map(cl).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
    if (T === 'cap') {
      const lo = p.lo || 0, tot = p.base + p.add.reduce((s, v) => s + v, 0), mx = Math.max(p.cap, tot) * 1.04 + (p.cap - lo) * 0.06, X = v => ((v - lo) / (mx - lo) * 100).toFixed(2);
      let cur = p.base, seg = '', inT = 0, outT = 0;
      p.add.forEach(v => { const a = Math.max(0, Math.min(v, p.cap - cur)), o = v - a;
        if (a) seg += `<i class="in" style="left:${X(cur)}%;width:${(X(cur + a) - X(cur)).toFixed(2)}%"></i>`;
        if (o) seg += `<i class="out" style="left:${X(cur + a)}%;width:${(X(cur + v) - X(cur + a)).toFixed(2)}%"></i>`;
        cur += v; inT += a; outT += o; });
      const fmtN = v => Number(v).toLocaleString('en-US');
      return `<div class="pcap"><div class="ck nw">${esc(p.k)}</div><div class="ctr"><i class="base" style="width:${X(p.base)}%"></i>${seg}<span class="cl" style="left:${X(p.cap)}%"><em class="nw">${esc(p.capl || '상한 ' + fmtN(p.cap))}</em></span></div>
        <div class="clg"><span class="nw"><i class="base"></i>${esc(p.basel || '원래 ' + fmtN(p.base))}</span>${inT ? `<span class="nw"><i class="in"></i>${esc(p.addl || '들어감 +' + inT)}</span>` : ''}${outT ? `<span class="nw"><i class="out"></i>버려짐 ${outT}</span>` : ''}</div><b class="clab nw">${esc(p.lab || '')}</b></div>`;
    }
    if (T === 'slots') return `<div class="pslots">${p.r.map(r => `<div class="sr"><span class="nw">${esc(r.l)}</span><div>${r.s.map(s => { const k = Array.isArray(s) ? s[0] : s, t = Array.isArray(s) ? s[1] : (k === 'n' ? '기본' : '금단'); return `<i class="${k}"><span class="nw">${esc(t)}</span></i>`; }).join('')}</div></div>`).join('')}<div class="slg"><span class="nw"><i class="n"></i>기본 칸 · 실패 없음</span><span class="nw"><i class="o"></i>금단 칸 · 실패할 수 있음</span></div></div>`;
    if (T === 'mul') return `<div class="pmul${p.r.length > 2 ? ' v' : ''}">${p.r.map((r, i) => `${i ? '<span class="mo nw">×</span>' : ''}<div class="mb"><span class="me nw">${esc(r[1])}</span><b class="nw">${esc(r[0])}</b></div>`).join('')}<span class="mo nw">=</span><div class="mb res"><b class="nw">${esc(p.res)}</b></div></div>`;
    if (T === 'time') return `<div class="ptime">${p.r.map(r => { const n = Math.ceil(p.sec / r.g - 1e-9); return `<div class="tl"><div class="th"><b class="nw">${esc(r.l)}</b><span class="nw">${p.sec}초에 ${n}번</span></div><div class="tt">${Array.from({ length: n }, (_, i) => `<i style="left:${(i * r.g / p.sec * 100).toFixed(2)}%;width:${(Math.min(r.g, p.sec - i * r.g) / p.sec * 100).toFixed(2)}%"><span class="nw">${i + 1}</span></i>`).join('')}</div></div>`; }).join('')}<div class="tx2">${[0, 5, 10, 15].filter(s => s <= p.sec).map(s => `<span class="nw" style="left:${(s / p.sec * 100).toFixed(1)}%">${s}초</span>`).join('')}</div></div>`;
    if (T === 'jobs') {
      const rows = p.row ? `<div class="jrow">${p.r.map(r => `<div class="jc">${r[1].map(a => LIMG(`assets/jobs/r/${a}.png`, 'ji')).join('')}<span class="nw">${esc(r[0])}</span></div>`).join('')}</div>`
        : p.r.map((r, i) => `<div class="jr"><span class="jl nw">${p.mats && p.mats[i] ? LIMG(p.mats[i][0], 'jm') : ''}${esc(r[0])}${p.mats && p.mats[i] ? `<small class="nw">${esc(p.mats[i][1])}</small>` : ''}</span><div class="jis">${r[1].map(a => LIMG(`assets/jobs/r/${a}.png`, 'ji')).join('')}</div></div>`).join('');
      return `<div class="pjobs${p.big ? ' big' : ''}">${rows}${p.note ? `<div class="jn">${p.note.map(n => `<div><b class="nw">${esc(n[0])}</b><span class="nw">${esc(n[1])}</span></div>`).join('')}</div>` : ''}</div>`;
    }
    if (T === 'ladder') { const vals = p.r.map(r => r[3]).filter(v => v != null), mx = vals.length ? Math.max(...vals) : 0;
      return `<div class="pladder">${p.r.map(r => `<div class="ld">${LIMG(r[0], 'ldi')}<div class="ldb"><div class="ldt"><span class="ldl nw">${r[2]}</span><b class="nw" ${LFIT(r[1], 34, 2.5)}>${esc(r[1])}</b></div>${r[3] != null ? `<div class="ldv"><span class="tk"><i style="width:${(r[3] / mx * 100).toFixed(1)}%"></i></span><b class="nw">${esc(p.k)} ${r[3]}</b></div>` : ''}</div></div>`).join('')}</div>`; }
    return '';
  }
  const lecPts = pts => `<ol class="pts">${(pts || []).map((r, i) => `<li><span class="pn">${i + 1}</span><span class="pe" aria-hidden="true">${r[0]}</span><div><b class="nw">${esc(r[1])}</b><span>${LMD(r[2])}</span></div></li>`).join('')}</ol>`;
  function lecDeck(n) {
    const l = D && D.lect.find(x => x.n === n); if (!l) return;
    const Q = l.quiz || [], ans = [], NS = (l.slides || []).length;
    const SL = [{ t: 'c', k: `${l.n}강`, art: lecPic(l.cover), cap: `${l.n}강에서 배우는 것`, body: `<span class="k nw">${lvOf(l.n) ? lvOf(l.n).n + ' · ' : ''}${l.n}강 · 시작</span><h2>${esc(l.t)}</h2><p class="lead">${LMD(l.sum)}</p>
      <div class="cst">${[[NS, '장', '그림 설명'], [Q.length, '문제', '마지막 퀴즈'], [Math.max(3, Math.round((NS + Q.length) * 0.5)), '분', '걸리는 시간 (대략)']].map(s => `<div><b class="nw">${s[0]}<small>${s[1]}</small></b><span class="nw">${s[2]}</span></div>`).join('')}</div>
      <span class="tch nw">오늘 배울 것 · 누르면 바로 가요</span><div class="toc">${(l.slides || []).map((x, i) => `<button type="button" class="tc" data-go="${i + 1}"><span class="tn">${i + 1}</span><b class="nw">${esc(x.k)}</b></button>`).join('')}<button type="button" class="tc q" data-go="${NS + 1}"><span class="tn">?</span><b class="nw">퀴즈 ${Q.length}문제</b></button></div>` }];
    // 시안 B: 왼쪽 그림(칠판) · 오른쪽 선생님 말풍선이 하나씩 나옴
    const TCH = '<span class="av" aria-hidden="true">🐱</span>';
    const bub = (d, cls, inner) => `<div class="bb ${cls}" style="--d:${d}">${cls.includes('me') ? '' : TCH}<div class="bu">${inner}</div></div>`;
    const ptsB = pts => (pts || []).length ? (Array.isArray(pts[0]) ? lecPts(pts) : `<ul class="bl">${pts.map(t => `<li>${LMD(t)}</li>`).join('')}</ul>`) : '';
    (l.slides || []).forEach((x, i) => { let d = 0;
      const chat = [bub(d++, 't', `<b class="bh">${LMD(x.h)}</b>${x.say ? `<p>${LMD(x.say)}</p>` : ''}`)];
      if ((x.pts || []).length) chat.push(bub(d++, 't c', ptsB(x.pts)));
      if (x.ex) chat.push(bub(d++, 't ex', `<span class="bt nw">🍎 예를 들면</span><p>${LMD(x.ex)}</p>`));
      if (x.tip) chat.push(bub(d++, 't tip', `<span class="bt nw">💡 꿀팁</span><p>${LMD(x.tip)}</p>`));
      if (x.sum) chat.push(bub(d++, 't sum2', `<span class="bt nw">👉 한 줄 정리</span><p><b>${LMD(x.sum)}</b></p>`));
      SL.push({ t: 's', k: x.k, art: lecPic(x.p), cap: x.c, body: `<span class="k nw">${l.n}강 · ${i + 1}/${NS} ${esc(x.k)}</span><div class="chat">${chat.join('')}</div><div class="pg"><i style="width:${((i + 1) / NS * 100).toFixed(1)}%"></i></div>` }); });
    Q.forEach((q, i) => SL.push({ t: 'q', qi: i, k: `퀴즈 ${i + 1} / ${Q.length}`, art: `<div class="qart"><b class="nw">Q${i + 1}</b><span class="qe" aria-hidden="true">🤔</span><span class="nw">퀴즈 ${i + 1} / ${Q.length}</span></div>`, cap: '정답을 눌러 보세요 (키보드 1~4)',
      body: `<span class="k nw">${l.n}강 · 퀴즈 ${i + 1} / ${Q.length}</span><div class="chat">${bub(0, 't', `<span class="bt nw">🤔 문제!</span><b class="bh qh">${LMD(q.q)}</b>`)}</div><div class="qos" role="group" aria-label="보기">${q.o.map((o, k) => `<button type="button" class="qo" data-qo="${k}"><span class="qn">${k + 1}</span><span class="qt">${LMD(o)}</span></button>`).join('')}</div><div class="qf" aria-live="polite"></div>` }));
    SL.push({ t: 'r', k: '결과', art: '', cap: '', body: '' });
    let cur = 0;
    const nL = D.lect.find(x => x.n === n + 1);
    if (!lecEl) {
      const ov = document.createElement('div'); ov.className = 'jgl'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.tabIndex = -1;
      lecEl = ov; ov._back = document.activeElement;
      document.body.appendChild(ov);
      document.addEventListener('keydown', lecKey, true);
      ov.addEventListener('click', e => ov._click && ov._click(e));
      let tx = 0, ty = 0, tt = 0;
      ov.addEventListener('touchstart', e => { const t = e.touches[0]; tx = t.clientX; ty = t.clientY; tt = Date.now(); }, { passive: true });
      ov.addEventListener('touchend', e => { const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty;
        if (!e.target.closest('.lst') || e.target.closest('.ptbl') || Date.now() - tt > 800 || Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        ov._swiped = Date.now(); if (dx < 0) ov._next && ov._next(); else ov._prev && ov._prev(); }, { passive: true });
      try { if (ov.requestFullscreen) ov.requestFullscreen().catch(() => {}); } catch (e) {}
    }
    const ov = lecEl;
    ov.style.setProperty('--a', l.a || '#a78bfa'); ov.setAttribute('aria-label', `${l.n}강 ${l.t}`);
    ov.innerHTML = `<style>${LEC_CSS()}</style>
      <div class="lt"><b class="nw lti">📚 ${l.n}강<span class="lt2"> · ${esc(l.t)}</span></b><div class="seg">${SL.map((x, i) => `<button type="button" data-go="${i}" class="${x.t === 'q' ? 'q' : ''}" title="${esc(x.k)}" aria-label="${i + 1}장 ${esc(x.k)}"></button>`).join('')}</div><span class="lpg nw"></span><button type="button" class="lb lf" title="전체 화면 (F)" aria-label="전체 화면">⛶</button><button type="button" class="lb lx2" title="닫기 (Esc)" aria-label="닫기">✕</button></div>
      <div class="lst">${SL.map((x, i) => `<section class="ls ${x.t}" data-i="${i}" aria-hidden="true"><div class="sl"><div class="art"><div class="pic">${x.art}</div>${x.cap ? `<p class="cap">${esc(x.cap)}</p>` : ''}</div><div class="tx">${x.body}</div></div></section>`).join('')}</div>
      <div class="lnv"><button type="button" class="lbn lp">‹ 이전</button><span class="lhint nw">클릭 · → · 스페이스로 넘깁니다</span><button type="button" class="lbn ln2 p"></button></div>`;
    const S2 = [...ov.querySelectorAll('.ls')];
    const score = () => Q.reduce((s, q, i) => s + (ans[i] === q.a ? 1 : 0), 0);
    const fillR = () => { const sc = score(), sec = S2[S2.length - 1];
      sec.querySelector('.pic').innerHTML = `<div class="qart res"><b class="nw">${sc}<small> / ${Q.length}</small></b><span class="qe" aria-hidden="true">${sc === Q.length ? '🎉' : sc >= Q.length - 1 ? '👏' : '💪'}</span><span class="nw">${l.n}강 퀴즈 결과</span></div>`;
      sec.querySelector('.tx').innerHTML = `<span class="k nw">${l.n}강 · 결과</span><h2>${Q.length}문제 가운데 ${sc}문제를 맞혔어요</h2><p class="lead">${sc === Q.length ? '모두 맞혔어요. 다음 강의로 넘어가셔도 좋아요.' : sc >= Q.length - 1 ? '거의 다 맞혔어요. 틀린 문제의 설명만 한 번 더 읽어 보세요.' : '괜찮아요. 틀린 문제의 설명을 읽고 다시 풀어 보세요.'}</p>
        <ul class="rv">${Q.map((q, i) => { const ok = ans[i] === q.a; return `<li class="${ok ? 'ok' : 'bad'}"><span class="rm nw">${ok ? '맞음' : ans[i] == null ? '건너뜀' : '틀림'}</span><div><b>${LMD(q.q)}</b>${ok ? '' : `<p>정답: ${LMD(q.o[q.a])} — ${LMD(q.e)}</p>`}</div></li>`; }).join('')}</ul>
        <div class="rbt"><button type="button" class="lgo" data-lr="next">${nL ? `▶ ${nL.n}강 시작` : '계산기로 가기'}</button><button type="button" class="lgo g" data-lr="again">퀴즈 다시 풀기</button><button type="button" class="lgo g" data-lr="list">강의 목록</button></div>
        <p class="sm2">${lectDone(n) ? '이 강의는 「읽음」으로 표시했어요.' : ''}</p>`; };
    const lbl = i => i === SL.length - 1 ? '마치기 ✓' : SL[i].t === 'q' && ans[SL[i].qi] == null ? '넘기기 →' : `${SL[i + 1].t === 'q' && SL[i].t !== 'q' ? '퀴즈' : SL[i + 1].k} →`;
    const go = i => { i = Math.max(0, Math.min(SL.length - 1, i)); cur = i;
      if (SL[i].t === 'r') { if (!lectDone(n)) { S.read.push(n); save(); try { draw(); } catch (e) {} } fillR(); }
      S2.forEach((s, k) => { s.classList.toggle('cur', k === i); s.classList.toggle('past', k < i); s.setAttribute('aria-hidden', k === i ? 'false' : 'true'); s.inert = k !== i; if (k === i) { s.scrollTop = 0; const tx = s.querySelector('.tx'); if (tx) tx.scrollTop = 0; } });
      ov.querySelectorAll('.seg button').forEach((d, k) => d.classList.toggle('on', k <= i));
      ov.querySelector('.lpg').textContent = `${i + 1} / ${SL.length}`;
      ov.querySelector('.lp').disabled = i === 0;
      ov.querySelector('.ln2').textContent = lbl(i); };
    const pick = (qi, k) => { if (ans[qi] != null) return; const q = Q[qi]; ans[qi] = k;
      const sec = S2.find(s => +s.dataset.i === SL.findIndex(x => x.qi === qi && x.t === 'q')); if (!sec) return;
      sec.querySelectorAll('.qo').forEach((b, j) => { b.disabled = true; b.classList.toggle('ok', j === q.a); b.classList.toggle('bad', j === k && k !== q.a); b.classList.toggle('dim', j !== q.a && j !== k); });
      sec.querySelector('.qf').innerHTML = `${bub(0, 'me', LMD(q.o[k]))}${bub(1, 't ' + (k === q.a ? 'okb' : 'badb'), `<b class="nw">${k === q.a ? '딩동댕! 🎉 정답이에요' : `아쉬워요 · 정답은 ${q.a + 1}번이에요`}</b><p>${LMD(q.e)}</p>`)}`;
      sec.querySelector('.qe').textContent = k === q.a ? '😄' : '🧐';
      ov.querySelector('.ln2').textContent = lbl(cur); };
    ov._go = go; ov._prev = () => go(cur - 1);
    ov._next = () => { if (cur === SL.length - 1) lecClose(); else go(cur + 1); };
    ov._pick = k => { const x = SL[cur]; if (x.t === 'q' && k < Q[x.qi].o.length) pick(x.qi, k); };
    ov._click = e => { const t = e.target;
      if (t.closest('.lx2')) return lecClose(); if (t.closest('.lf')) return lecFs();
      if (t.closest('.lp')) return go(cur - 1); if (t.closest('.ln2')) return ov._next();
      const g = t.closest('[data-go]'); if (g) return go(+g.dataset.go);
      const o = t.closest('[data-qo]'); if (o) { const x = SL[cur]; if (x.t === 'q') pick(x.qi, +o.dataset.qo); return; }
      const r = t.closest('[data-lr]');
      if (r) { const a = r.dataset.lr;
        if (a === 'again') { ans.length = 0; S2.forEach(s => { if (!s.classList.contains('q')) return; s.querySelectorAll('.qo').forEach(b => { b.disabled = false; b.classList.remove('ok', 'bad', 'dim'); }); s.querySelector('.qf').innerHTML = ''; s.querySelector('.qe').textContent = '🤔'; }); return go(SL.findIndex(x => x.t === 'q')); }
        if (a === 'next' && nL) return lecDeck(nL.n);
        if (a === 'next') { lecClose(); S.tab = 'calc'; save(); draw(); return; }
        return lecClose(); }
      if (ov._swiped && Date.now() - ov._swiped < 400) return;
      const x = SL[cur]; if (x.t === 'r' || (x.t === 'q' && ans[x.qi] == null)) return; // 퀴즈는 답을 고른 뒤에만 화면 클릭으로 넘김
      if (t.closest('.lst') && !t.closest('a,button,input,.ptbl')) ov._next(); };
    go(0); ov.focus({ preventScroll: true });
  }
  function lecKey(e) {
    const ov = lecEl; if (!ov || !ov.isConnected) return; const k = e.key;
    if (k === 'Escape') { if (document.fullscreenElement) return; e.preventDefault(); lecClose(); }
    else if (k === 'ArrowRight' || k === 'PageDown' || k === ' ') { if (k === ' ' && e.target.closest && e.target.closest('button') && e.target !== ov) return; e.preventDefault(); e.stopPropagation(); ov._next(); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); e.stopPropagation(); ov._prev(); }
    else if (k === 'Home') { e.preventDefault(); ov._go(0); } else if (k === 'End') { e.preventDefault(); ov._go(1e3); }
    else if (k === 'f' || k === 'F') { e.preventDefault(); lecFs(); }
    else if (/^[1-9]$/.test(k)) { e.preventDefault(); ov._pick(+k - 1); }
  }
  function lecFs() { const ov = lecEl; if (!ov) return; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (ov.requestFullscreen) ov.requestFullscreen().catch(() => {}); }
  function lecClose(now) {
    const ov = lecEl; if (!ov) return; lecEl = null;
    document.removeEventListener('keydown', lecKey, true);
    if (document.fullscreenElement === ov) document.exitFullscreen().catch(() => {});
    const back = ov._back;
    if (now) ov.remove(); else { ov.classList.add('bye'); setTimeout(() => ov.remove(), 260); }
    if (back && back.isConnected && back.focus) try { back.focus({ preventScroll: true }); } catch (e) {}
  }
  // 슬라이드 모양 — 글자 크기는 슬라이드 높이(cqh) 기준 · 그림 크기는 --u(그림 칸 기준 한 단위)
  //   알약 · 단추: 높이 = 줄 높이, 글자만 padding-top 으로 반 픽셀 내림 (숫자만 든 것은 0)
  const LEC_CSS = () => `.jgl{--a:#a78bfa;position:fixed;inset:0;z-index:2147483000;background:#08090f;color:#fff;display:flex;flex-direction:column;padding:8px 12px 8px;gap:6px;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:16px;line-height:1.5;animation:glIn .32s ease both;overflow:hidden;overscroll-behavior:contain;-webkit-font-smoothing:antialiased}
.jgl.bye{animation:glOut .26s ease both}@keyframes glIn{from{opacity:0}to{opacity:1}}@keyframes glOut{to{opacity:0}}
.jgl *{box-sizing:border-box}.jgl .nw{white-space:nowrap;word-break:keep-all}.jgl b{font-weight:800}
.jgl :focus-visible{outline:2px solid var(--a);outline-offset:2px}
.jgl .lt{display:flex;align-items:center;gap:12px;color:#8b90a8;min-width:0;padding:0 4px}.jgl .lt>b{font-size:13.5px;color:#c9cde0;margin-right:auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
.jgl .seg{display:flex;gap:4px}.jgl .seg button{all:unset;cursor:pointer;width:20px;height:5px;border-radius:4px;background:#ffffff24;transition:background .4s}.jgl .seg button.q{background:#ffffff14;width:12px}.jgl .seg button.on{background:var(--a)}.jgl .seg button:focus-visible{outline:2px solid #fff;outline-offset:3px}
.jgl .lpg{font-size:12.5px;font-weight:700;color:#8b90a8;min-width:44px;text-align:right;font-variant-numeric:tabular-nums}
.jgl .lb{all:unset;cursor:pointer;width:32px;height:32px;line-height:32px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;color:#c9cde0;font-size:15px;flex:none}.jgl .lb:hover{background:#ffffff14}
.jgl .lst{flex:1;min-height:0;position:relative;cursor:pointer}
.jgl .ls{position:absolute;inset:0;opacity:0;transform:translateX(48px);transition:opacity .45s ease,transform .45s cubic-bezier(.2,.7,.2,1);pointer-events:none;container-type:size;overflow:hidden}
.jgl .ls.past{transform:translateX(-48px)}.jgl .ls.cur{opacity:1;transform:none;pointer-events:auto}.jgl .ls.q,.jgl .ls.r{cursor:default}
.jgl .sl{--u:min(1cqh,.6cqw);height:100%;display:grid;grid-template-columns:42% 1fr;border-radius:18px;overflow:hidden;background:#14121f;border:1px solid #ffffff12}
.jgl .art{position:relative;min-width:0;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--u)*1.6);padding:calc(var(--u)*3) calc(var(--u)*2.4) calc(var(--u)*2);background:radial-gradient(90% 70% at 30% 20%,color-mix(in srgb,var(--a) 34%,#1c1833),#16132a 70%);overflow:hidden}
.jgl .art::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(135deg,#ffffff05 0 2px,transparent 2px 14px)}
.jgl .pic{position:relative;z-index:1;flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center}
.jgl .cap{position:relative;z-index:1;margin:0;max-width:100%;font-size:clamp(12.5px,1.75cqh,17px);line-height:1.45;color:#d6d3ee;text-align:center;word-break:keep-all;background:#0000002e;border-radius:10px;padding:5.75px 12px 4.25px}@media(min-resolution:1.9dppx){.jgl .cap{padding-top:5px;padding-bottom:5px}}
.jgl .tx{min-width:0;min-height:0;display:flex;flex-direction:column;gap:clamp(8px,1.5cqh,16px);padding:clamp(14px,3.2cqh,34px) clamp(16px,2.6cqw,40px) clamp(12px,2.4cqh,26px);overflow:auto;scrollbar-width:thin;scrollbar-color:#ffffff22 transparent}
.jgl .k{display:block;color:var(--a);font-weight:800;font-size:clamp(13px,1.9cqh,19px);letter-spacing:.02em}
.jgl h2{font-size:clamp(22px,min(5cqh,3.1cqw),54px);line-height:1.22;letter-spacing:-.03em;margin:0 0 clamp(2px,.6cqh,8px);font-weight:900;word-break:keep-all}
.jgl h2.qh{font-size:clamp(20px,min(4.5cqh,2.9cqw),46px);line-height:1.3}
.jgl .ls.cur .tx>*{animation:glUp .5s cubic-bezier(.2,.7,.2,1) both}.jgl .ls.cur .tx>*:nth-child(2){animation-delay:.04s}.jgl .ls.cur .tx>*:nth-child(3){animation-delay:.08s}.jgl .ls.cur .tx>*:nth-child(n+4){animation-delay:.12s}.jgl .ls.cur .pic{animation:glPop .55s cubic-bezier(.2,.7,.2,1) both}@keyframes glUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}@keyframes glPop{from{opacity:0;transform:scale(.96)}to{opacity:1;transform:none}}
.jgl .lead{font-size:clamp(15px,2.4cqh,23px);line-height:1.6;color:#c9cde0;margin:0;word-break:keep-all}
.jgl .pts{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:clamp(6px,1.3cqh,14px);flex:1 1 auto;min-height:0}
.jgl .pts li{flex:1 1 auto;max-height:19cqh;display:flex;align-items:center;gap:clamp(10px,1.8cqh,20px);background:#ffffff0b;border:1px solid #ffffff10;border-radius:16px;padding:clamp(8px,1.6cqh,18px) clamp(12px,2cqh,24px)}
.jgl .pn{flex:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:clamp(24px,4.4cqh,46px);height:clamp(24px,4.4cqh,46px);line-height:clamp(24px,4.4cqh,46px);padding:0;border-radius:50%;background:var(--a);color:#14121f;font-weight:900;font-size:clamp(13px,2.4cqh,24px);font-variant-numeric:tabular-nums}
.jgl .pe{flex:none;font-size:clamp(20px,4cqh,42px);line-height:1;width:1.2em;text-align:center}
.jgl .pts li>div{display:flex;flex-direction:column;gap:2px;min-width:0}.jgl .pts li b{font-size:clamp(15.5px,3.3cqh,33px);line-height:1.3;color:#fff}.jgl .pts li>div>span{font-size:clamp(14px,2.75cqh,27px);line-height:1.5;color:#c9cde0;word-break:keep-all}.jgl .pts li>div>span b{font-size:inherit}
.jgl .sum{margin-top:auto;display:flex;flex-direction:column;gap:2px;background:#fde68a;color:#3b2f00;border-radius:14px;padding:clamp(9px,1.6cqh,16px) clamp(14px,2cqh,22px)}.jgl .sum>span{font-size:clamp(12.5px,1.9cqh,18px);font-weight:800;color:#7a5b00}.jgl .sum b{font-size:clamp(16px,3cqh,30px);line-height:1.35;word-break:keep-all;color:#2a2100}
.jgl .pg{flex:none;height:4px;border-radius:4px;background:#ffffff14;overflow:hidden}.jgl .pg i{display:block;height:100%;background:var(--a);border-radius:4px}
.jgl .cst{display:flex;gap:clamp(18px,3.4cqw,48px);flex-wrap:wrap}.jgl .cst div{display:flex;flex-direction:column;gap:2px}.jgl .cst b{font-size:clamp(28px,5.4cqh,56px);font-weight:900;letter-spacing:-.03em;line-height:1.1}.jgl .cst small{font-size:.42em;color:#9ca1b8;margin-left:3px}.jgl .cst span{font-size:clamp(13px,1.8cqh,16px);color:#9ca1b8}
.jgl .tch{font-size:clamp(13px,1.9cqh,18px);font-weight:800;color:#9ca1b8;margin-top:clamp(2px,1cqh,12px)}
.jgl .toc{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(round(clamp(38px,5.6cqh,56px),2px),round(8.4cqh,2px));gap:round(clamp(6px,1.1cqh,12px),1px);flex:1 1 auto;align-content:start}
.jgl .tc{all:unset;display:flex;align-items:center;gap:12px;box-sizing:border-box;cursor:pointer;padding:6px 14px;border-radius:14px;background:#ffffff0b;border:1px solid #ffffff14;min-width:0}.jgl .tc b{font-size:clamp(14.5px,2.4cqh,23px);overflow:hidden;text-overflow:ellipsis}.jgl .tc:hover{background:#ffffff1a;border-color:var(--a)}.jgl .tc.q{border-color:var(--a)}.jgl .tc.q b{color:var(--a)}
.jgl .tn{flex:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:30px;height:30px;line-height:30px;padding:1px 0 0;border-radius:50%;background:color-mix(in srgb,var(--a) 30%,transparent);color:#fff;font-weight:900;font-size:16px;font-variant-numeric:tabular-nums}
.jgl .qart{display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*1.4)}.jgl .qart b{font-size:calc(var(--u)*16);line-height:1;font-weight:900;letter-spacing:-.04em;color:#fff}.jgl .qart b small{font-size:.4em;color:#c9c5e8}.jgl .qart .qe{font-size:calc(var(--u)*10);line-height:1}.jgl .qart>span:last-child{font-size:calc(var(--u)*2.4);font-weight:800;color:#e4e1f7}
.jgl .qos{display:flex;flex-direction:column;gap:clamp(6px,1.3cqh,14px);flex:1 1 auto;min-height:0}
.jgl .qo{all:unset;cursor:pointer;display:flex;align-items:center;gap:14px;box-sizing:border-box;flex:1 1 auto;min-height:clamp(46px,7cqh,68px);max-height:13cqh;padding:8px clamp(14px,2cqh,22px);border-radius:16px;gap:clamp(12px,1.8cqh,20px);background:#ffffff0d;border:1.5px solid #ffffff1c;transition:background .2s,border-color .2s,opacity .2s}.jgl .qo:hover:not(:disabled){background:#ffffff18;border-color:var(--a)}.jgl .qo:disabled{cursor:default}
.jgl .qn{flex:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:clamp(28px,4.4cqh,44px);height:clamp(28px,4.4cqh,44px);line-height:clamp(28px,4.4cqh,44px);padding:0;border-radius:50%;background:#ffffff18;color:#fff;font-weight:900;font-size:clamp(14px,2.3cqh,22px);font-variant-numeric:tabular-nums}
.jgl .qt{font-size:clamp(15px,3cqh,29px);line-height:1.45;color:#e4e7f2;word-break:keep-all;font-weight:600}
.jgl .qo.ok{border-color:#34d399;background:#34d39922}.jgl .qo.ok .qn{background:#34d399;color:#08090f}.jgl .qo.bad{border-color:#f87171;background:#f8717122}.jgl .qo.bad .qn{background:#f87171;color:#08090f}.jgl .qo.dim{opacity:.45}
.jgl .qf{flex:none;display:flex;flex-direction:column;gap:4px;min-height:clamp(64px,14cqh,150px)}.jgl .qf:not(:empty){background:#fde68a;border-radius:14px;padding:10px 16px}.jgl .qf b{font-size:clamp(16px,2.9cqh,28px)}.jgl .qf b.ok{color:#047857}.jgl .qf b.bad{color:#b91c1c}.jgl .qf span{font-size:clamp(14px,2.5cqh,24px);line-height:1.55;color:#3b2f00;word-break:keep-all}
.jgl .rv{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}.jgl .rv li{display:flex;gap:12px;align-items:flex-start;background:#ffffff0b;border-radius:12px;padding:8px 12px}.jgl .rv li>div{display:flex;flex-direction:column;gap:2px;min-width:0}.jgl .rv b{font-size:clamp(14.5px,2.1cqh,19px);line-height:1.45;word-break:keep-all}.jgl .rv p{margin:0;font-size:clamp(13px,1.85cqh,16px);line-height:1.55;color:#9ca1b8;word-break:keep-all}
.jgl .rm{flex:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:24px;line-height:24px;padding:1px 10px 0;border-radius:999px;font-size:13px;font-weight:800;white-space:nowrap;word-break:keep-all;margin-top:1px}.jgl .rv .ok .rm{background:#34d39926;color:#6ee7b7}.jgl .rv .bad .rm{background:#f8717126;color:#fca5a5}
.jgl .rbt{display:flex;flex-wrap:wrap;gap:10px}
.jgl .lgo{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:44px;line-height:44px;padding:1px 22px 0;border-radius:999px;background:var(--a);color:#08090f;font-weight:800;font-size:15px;white-space:nowrap;word-break:keep-all}.jgl .lgo.g{background:#ffffff14;color:#e4e7f2}.jgl .lgo:hover{filter:brightness(1.08)}.jgl .lgo.g:hover{background:#ffffff22}
.jgl .sm2{color:#7d8299;font-size:14px;margin:0;word-break:keep-all}
.jgl .lnv{display:flex;justify-content:space-between;align-items:center;gap:10px}.jgl .lhint{color:#5d6280;font-size:12.5px}
.jgl .lbn{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:40px;line-height:40px;padding:0 18px;border-radius:999px;color:#c9cde0;font-weight:800;font-size:14.5px;white-space:nowrap;word-break:keep-all}.jgl .lbn:hover{background:#ffffff10}.jgl .lbn.p{color:#fff;background:#ffffff14}.jgl .lbn.p:hover{background:#ffffff22}.jgl .lbn:disabled{opacity:.3;cursor:default;background:none}
/* 그림 */
.jgl .pic img{-webkit-user-drag:none;user-select:none}
.jgl .pimg{width:100%;height:100%;display:flex;align-items:center;justify-content:center}.jgl .pimg .shot{max-width:100%;max-height:100%;object-fit:contain;border-radius:12px;box-shadow:0 10px 30px #0008;border:1px solid #ffffff1c}
.jgl .icard{position:relative;width:calc(var(--u)*66);max-width:100%;background:linear-gradient(180deg,#1b1f33,#11131f);border:1px solid #ffffff26;border-radius:calc(var(--u)*1.6);padding:calc(var(--u)*2.4);box-shadow:0 12px 30px #0007;display:flex;flex-direction:column;gap:calc(var(--u)*1.6)}
.jgl .icard.mini{width:calc(var(--u)*33);padding:calc(var(--u)*1.6);gap:calc(var(--u)*1.1)}
.jgl .itag{position:absolute;top:calc(var(--u)*-1.6);right:calc(var(--u)*1.4);display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:calc(var(--u)*3.2);line-height:calc(var(--u)*3.2);padding:calc(var(--u)*.2) calc(var(--u)*1.3) 0;border-radius:999px;background:#fde68a;color:#3b2f00;font-weight:800;font-size:calc(var(--u)*1.7)}
.jgl .ihd{display:flex;gap:calc(var(--u)*1.6);align-items:center}.jgl .ihd>div{min-width:0;display:flex;flex-direction:column;gap:calc(var(--u)*.8)}
.jgl .iic{width:calc(var(--u)*11);height:calc(var(--u)*11);border-radius:calc(var(--u)*1.2);flex:none;box-shadow:0 0 0 1px #ffffff30}
.jgl .mini .ihd{flex-direction:column;text-align:center}.jgl .mini .ihd>div{align-items:center}.jgl .mini .iic{width:calc(var(--u)*9);height:calc(var(--u)*9)}
.jgl .inm{font-size:calc(var(--u)*var(--fs,2.4));line-height:1.25;color:#f3e8c8}
.jgl .ipl{display:flex;gap:calc(var(--u)*.8);flex-wrap:wrap}.jgl .mini .ipl{justify-content:center}
.jgl .ilv,.jgl .ifr{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:calc(var(--u)*3.3);line-height:calc(var(--u)*3.3);padding:calc(var(--u)*.1) calc(var(--u)*1.2) 0;border-radius:999px;font-size:calc(var(--u)*1.85);font-weight:800}
.jgl .ilv{background:#ffffff1a;color:#fff}.jgl .ifr{background:color-mix(in srgb,var(--a) 30%,transparent);color:#fff}
.jgl .irs{display:flex;flex-direction:column;gap:calc(var(--u)*.45)}
.jgl .ir{display:flex;justify-content:space-between;align-items:center;gap:calc(var(--u)*2);font-size:calc(var(--u)*2.5);line-height:1.35;padding:calc(var(--u)*.65) calc(var(--u)*1.3);border-radius:calc(var(--u)*.7);color:#d9dcec}.jgl .mini .ir{font-size:calc(var(--u)*2);padding:calc(var(--u)*.45) calc(var(--u)*.9)}
.jgl .ir b{font-variant-numeric:tabular-nums}.jgl .ir.g-m b,.jgl .ir.g-w b{color:#fcd34d}.jgl .ir.g-v b{color:#fca5a5}.jgl .ir.g-s b{color:#93c5fd}
.jgl .ir.hl{background:color-mix(in srgb,var(--a) 32%,transparent);box-shadow:inset 3px 0 0 var(--a)}
.jgl .ir.grp{border-left:4px solid}.jgl .ir.grp.g-m,.jgl .ir.grp.g-w{border-color:#fbbf24;background:#fbbf2414}.jgl .ir.grp.g-v{border-color:#f87171;background:#f8717114}.jgl .ir.grp.g-s{border-color:#60a5fa;background:#60a5fa14}
.jgl .gh{font-size:calc(var(--u)*1.8);font-weight:800;margin:calc(var(--u)*.5) 0 0 calc(var(--u)*.4)}.jgl .gh.g-m{color:#fbbf24}.jgl .gh.g-v{color:#f87171}.jgl .gh.g-s{color:#60a5fa}
.jgl .ims{display:flex;align-items:center;gap:calc(var(--u)*1);flex-wrap:wrap;border-top:1px solid #ffffff1a;padding-top:calc(var(--u)*1.4)}
.jgl .im{display:inline-flex;align-items:center;gap:calc(var(--u)*.7);font-size:calc(var(--u)*1.9);font-weight:700;color:#cfe9ff}.jgl .im>i{display:block;width:calc(var(--u)*4.2);height:calc(var(--u)*4.2);border-radius:50%;border:2px dashed #ffffff40;background:#00000040}.jgl .im.on{background:#22d3ee1a;border:1px solid #22d3ee55;border-radius:999px;padding:calc(var(--u)*.3) calc(var(--u)*1.2) calc(var(--u)*.3) calc(var(--u)*.3)}
.jgl .mi{width:calc(var(--u)*4.2);height:calc(var(--u)*4.2)}.jgl .iml{margin-left:auto;font-size:calc(var(--u)*1.75);color:#8d92ad}
.jgl .pvs{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--u)*1.2);width:100%}.jgl .icard.mid{width:calc(var(--u)*60);padding:calc(var(--u)*1.8) calc(var(--u)*2.2);gap:calc(var(--u)*1.1)}.jgl .mid .iic{width:calc(var(--u)*8.5);height:calc(var(--u)*8.5)}.jgl .mid .ir{font-size:calc(var(--u)*2.15);padding:calc(var(--u)*.4) calc(var(--u)*1.2)}
.jgl .prow{display:flex;flex-direction:column;gap:calc(var(--u)*1.8);width:calc(var(--u)*60);max-width:100%}.jgl .pr1{display:flex;align-items:center;gap:calc(var(--u)*2.4);background:#ffffff0d;border:1.5px solid #ffffff1a;border-radius:calc(var(--u)*1.8);padding:calc(var(--u)*1.6) calc(var(--u)*2.4)}.jgl .pr1>div{display:flex;flex-direction:column;gap:calc(var(--u)*.5);min-width:0}.jgl .pr1 b{font-size:calc(var(--u)*var(--fs,3));line-height:1.25}.jgl .pr1 span.nw{font-size:calc(var(--u)*var(--fs,2.2));color:#c9c5e8}.jgl .pri{width:calc(var(--u)*13);height:calc(var(--u)*13);border-radius:calc(var(--u)*1.5);flex:none;box-shadow:0 4px 14px #0006}.jgl .pr1 .pie{font-size:calc(var(--u)*9);flex:none}.jgl .pr1.hl{border-color:var(--a);background:color-mix(in srgb,var(--a) 20%,transparent)}.jgl .pr1.ok{border-color:#34d399;background:#34d3991a}.jgl .pr1.bad{border-color:#f87171;background:#f871711a}
.jgl .vsm{flex:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:calc(var(--u)*6);height:calc(var(--u)*6);line-height:calc(var(--u)*6);padding:0;border-radius:50%;background:var(--a);color:#14121f;font-weight:900;font-size:calc(var(--u)*2.6)}
.jgl .picons{display:grid;gap:calc(var(--u)*1.8);width:100%;justify-content:center}.jgl .picons.c1{grid-template-columns:minmax(0,calc(var(--u)*48))}.jgl .picons.c2{grid-template-columns:repeat(2,minmax(0,calc(var(--u)*33)))}.jgl .picons.c3{grid-template-columns:repeat(3,minmax(0,calc(var(--u)*22.5)))}.jgl .picons.c4{grid-template-columns:repeat(4,minmax(0,calc(var(--u)*16.8)))}
.jgl .pic1{display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*1);background:#ffffff0d;border:1.5px solid #ffffff1a;border-radius:calc(var(--u)*1.6);padding:calc(var(--u)*1.8) calc(var(--u)*.8);text-align:center;min-width:0}
.jgl .pic1 b{font-size:calc(var(--u)*var(--fs,2.1));line-height:1.3}.jgl .pic1>span:not(.pie){font-size:calc(var(--u)*var(--fs,1.6));color:#c9c5e8;line-height:1.3}
.jgl .pii{width:calc(var(--u)*13);height:calc(var(--u)*13);border-radius:calc(var(--u)*1.4);box-shadow:0 4px 14px #0006}.jgl .c1 .pii,.jgl .big .pii{width:calc(var(--u)*24);height:calc(var(--u)*24);border-radius:calc(var(--u)*2.6)}.jgl .c2 .pii{width:calc(var(--u)*16);height:calc(var(--u)*16)}.jgl .c4 .pii{width:calc(var(--u)*10.5);height:calc(var(--u)*10.5)}
.jgl .pie{font-size:calc(var(--u)*11);line-height:1.1}
.jgl .pic1.hl{border-color:var(--a);background:color-mix(in srgb,var(--a) 20%,transparent)}.jgl .pic1.ok{border-color:#34d399;background:#34d3991a}.jgl .pic1.bad{border-color:#f87171;background:#f871711a}
.jgl .pgear{display:grid;grid-template-columns:auto 1fr auto;gap:calc(var(--u)*1.4);align-items:stretch;width:calc(var(--u)*62);max-width:100%;background:linear-gradient(180deg,#1b1f33,#11131f);border:1px solid #ffffff26;border-radius:calc(var(--u)*1.8);padding:calc(var(--u)*1.8);box-shadow:0 12px 30px #0007}
.jgl .gc{display:flex;flex-direction:column;gap:calc(var(--u)*.9)}
.jgl .gs{position:relative;display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*.3);width:calc(var(--u)*10.6);padding:calc(var(--u)*.6) 0 calc(var(--u)*.5);border-radius:calc(var(--u)*1);background:#ffffff0a;border:2px solid transparent}
.jgl .gs .gi{width:calc(var(--u)*7);height:calc(var(--u)*7);border-radius:calc(var(--u)*.9)}.jgl .gs>span{font-size:calc(var(--u)*1.45);font-weight:700;color:#d7d9ea;line-height:1.2}
.jgl .gs em{position:absolute;top:calc(var(--u)*.5);right:calc(var(--u)*.5);display:flex;flex-direction:column;gap:2px}.jgl .gs em i{display:block;width:calc(var(--u)*1.1);height:calc(var(--u)*1.1);border-radius:50%;background:#22d3ee;box-shadow:0 0 6px #22d3ee}
.jgl .gs.ph{background:none}.jgl .gs.ph i{display:block;width:calc(var(--u)*7);height:calc(var(--u)*7)}
.jgl .gs.g-w{border-color:#fbbf24}.jgl .gs.g-r{border-color:#60a5fa}.jgl .gs.g-a{border-color:#f472b6}.jgl .gs.s-sv{border-color:#a78bfa;background:#a78bfa22}.jgl .gs.s-ta{border-color:#34d399;background:#34d39922}
.jgl .gm{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--u)*1.2);border-radius:calc(var(--u)*1.4);background:radial-gradient(closest-side,color-mix(in srgb,var(--a) 30%,transparent),transparent);min-width:0}
.jgl .gj{display:flex;width:calc(var(--u)*15);height:calc(var(--u)*15);border-radius:50%;align-items:center;justify-content:center;background:#ffffff12;box-shadow:0 0 0 2px #ffffff22}.jgl .gji{width:72%;height:72%}
.jgl .gm>b{font-size:calc(var(--u)*2.4)}
.jgl .gav{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:calc(var(--u)*3.6);line-height:calc(var(--u)*3.6);padding:0 calc(var(--u)*1.4);border-radius:999px;background:#fde68a;color:#3b2f00;font-weight:900;font-size:calc(var(--u)*1.8)}
.jgl .glg{display:grid;grid-template-columns:auto auto;gap:calc(var(--u)*.6) calc(var(--u)*.8);align-items:center;font-size:calc(var(--u)*1.55);color:#d7d9ea;font-weight:700}.jgl .glg i{display:block;width:calc(var(--u)*1.8);height:calc(var(--u)*1.8);border-radius:4px;border:2px solid}.jgl .glg .g-w{border-color:#fbbf24}.jgl .glg .g-r{border-color:#60a5fa}.jgl .glg .g-a{border-color:#f472b6}.jgl .glg .s-sv{border-color:#a78bfa;background:#a78bfa55}.jgl .glg .s-ta{border-color:#34d399;background:#34d39955}
.jgl .pbig{display:flex;flex-direction:column;gap:calc(var(--u)*3);align-items:center;text-align:center}.jgl .pbig div{display:flex;flex-direction:column;gap:calc(var(--u)*.4)}.jgl .pbig b{font-size:calc(var(--u)*10);line-height:1;font-weight:900;letter-spacing:-.03em;font-variant-numeric:tabular-nums}.jgl .pbig small{font-size:.38em;color:#c9c5e8;margin-left:4px}.jgl .pbig span{font-size:calc(var(--u)*2.6);color:#d6d3ee;font-weight:700}
.jgl .pbars{display:flex;flex-direction:column;gap:calc(var(--u)*4);width:calc(var(--u)*66);max-width:100%}
.jgl .pb1{display:grid;grid-template-columns:calc(var(--u)*16) 1fr;grid-template-rows:auto auto;gap:calc(var(--u)*.7) calc(var(--u)*1.8);align-items:center}.jgl .pb1>span.nw{grid-column:1;grid-row:1/3;font-size:calc(var(--u)*2.5);font-weight:800;text-align:right;font-variant-numeric:tabular-nums}.jgl .pb1>.tk{grid-column:2;grid-row:1;height:calc(var(--u)*4)}
.jgl .tk{display:block;height:calc(var(--u)*3.4);border-radius:999px;background:#ffffff14;overflow:hidden}.jgl .tk i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,color-mix(in srgb,var(--a) 60%,#fff 0%),var(--a))}
.jgl .pb1>b{grid-column:2;grid-row:2;font-size:calc(var(--u)*2.3);color:#f1effa;font-variant-numeric:tabular-nums}
.jgl .pstair{display:grid;grid-template-columns:repeat(10,1fr);gap:calc(var(--u)*.8);align-items:end;width:calc(var(--u)*64);max-width:100%}.jgl .pstair>div{display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*.6)}
.jgl .pstair b{font-size:calc(var(--u)*1.7);font-variant-numeric:tabular-nums}.jgl .pstair .col{width:100%;height:calc(var(--u)*30);display:flex;align-items:flex-end}.jgl .pstair .col i{display:block;width:100%;border-radius:calc(var(--u)*.7) calc(var(--u)*.7) 0 0;background:linear-gradient(180deg,#93c5fd,color-mix(in srgb,var(--a) 50%,transparent))}
.jgl .pstair>div>span:last-child{font-size:calc(var(--u)*1.35);color:#c9c5e8;font-variant-numeric:tabular-nums}.jgl .pstair .on b{color:#fde68a}.jgl .pstair .on .col i{background:linear-gradient(180deg,#fde68a,#f59e0b)}.jgl .pstair p{grid-column:1/-1;margin:calc(var(--u)*1) 0 0;font-size:calc(var(--u)*1.6);color:#c9c5e8;text-align:center}
.jgl .pflow{display:flex;align-items:center;justify-content:center;gap:calc(var(--u)*1.2);width:100%}.jgl .pflow.v{flex-direction:column;gap:calc(var(--u)*.6)}
.jgl .fn{display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*.8);text-align:center;background:#ffffff0d;border:1.5px solid #ffffff1a;border-radius:calc(var(--u)*1.6);padding:calc(var(--u)*2) calc(var(--u)*1);width:calc(var(--u)*21);min-width:0}
.jgl .fn>div{display:flex;flex-direction:column;gap:calc(var(--u)*.3);min-width:0}.jgl .fn b{font-size:calc(var(--u)*var(--fs,2.1));line-height:1.3}.jgl .fn span.nw{font-size:calc(var(--u)*1.95);color:#c9c5e8}
.jgl .fi{width:calc(var(--u)*10);height:calc(var(--u)*10);border-radius:calc(var(--u)*1.2)}.jgl .fe{font-size:calc(var(--u)*7.4);line-height:1.2}
.jgl .pflow.v .fn{flex-direction:row;width:calc(var(--u)*58);text-align:left;padding:calc(var(--u)*1.2) calc(var(--u)*1.8);gap:calc(var(--u)*1.8)}.jgl .pflow.v .fi{width:calc(var(--u)*8.6);height:calc(var(--u)*8.6)}.jgl .pflow.v .fe{font-size:calc(var(--u)*6)}
.jgl .fo{font-size:calc(var(--u)*3.4);font-weight:900;color:var(--a);line-height:1}
.jgl .ptbl{max-width:100%;overflow:hidden;background:#0000002a;border:1px solid #ffffff18;border-radius:calc(var(--u)*1.6);padding:calc(var(--u)*1) calc(var(--u)*1.4)}
.jgl .ptbl table{border-collapse:collapse;font-size:calc(var(--u)*var(--fs,1.9))}.jgl .ptbl th{text-align:left;color:var(--a);font-size:.82em;font-weight:800;padding:calc(var(--u)*.8) calc(var(--u)*1.4);border-bottom:2px solid color-mix(in srgb,var(--a) 50%,transparent)}
.jgl .ptbl td{padding:calc(var(--u)*.75) calc(var(--u)*1.4);border-bottom:1px solid #ffffff12;color:#e4e7f2;font-variant-numeric:tabular-nums}.jgl .ptbl tr:last-child td{border-bottom:0}.jgl .ptbl td:first-child{font-weight:800;color:#fff}.jgl .ptbl tr.hl td{background:color-mix(in srgb,var(--a) 22%,transparent)}
.jgl .tcx{display:inline-flex;align-items:center;gap:calc(var(--u)*1)}.jgl .ti{width:2.4em;height:2.4em;border-radius:calc(var(--u)*.6);flex:none}
.jgl .pcap{display:flex;flex-direction:column;gap:calc(var(--u)*2.2);width:calc(var(--u)*62);max-width:100%;padding-top:calc(var(--u)*5)}
.jgl .ck{font-size:calc(var(--u)*2.4);font-weight:900}
.jgl .ctr{position:relative;height:calc(var(--u)*7);border-radius:calc(var(--u)*1.2);background:#ffffff12;box-shadow:inset 0 0 0 1px #ffffff1c}
.jgl .ctr i{position:absolute;top:0;bottom:0;left:0}.jgl .ctr i.base{background:#64748b;border-radius:calc(var(--u)*1.2) 0 0 calc(var(--u)*1.2)}.jgl .ctr i.in{background:#34d399;box-shadow:inset 2px 0 0 #0004}.jgl .ctr i.out{background:repeating-linear-gradient(135deg,#f87171 0 6px,#b91c1c 6px 12px);box-shadow:inset 2px 0 0 #0004}
.jgl .cl{position:absolute;top:calc(var(--u)*-1.2);bottom:calc(var(--u)*-1.2);width:0;border-left:3px dashed #fde68a}.jgl .cl em{position:absolute;bottom:100%;left:0;transform:translateX(-50%);font-style:normal;font-weight:900;font-size:calc(var(--u)*1.9);color:#fde68a;padding-bottom:calc(var(--u)*.4)}
.jgl .clg{display:flex;flex-wrap:wrap;gap:calc(var(--u)*1) calc(var(--u)*2.2);font-size:calc(var(--u)*1.8);font-weight:700;color:#e4e1f7}.jgl .clg span{display:inline-flex;align-items:center;gap:calc(var(--u)*.7)}.jgl .clg i{display:block;width:calc(var(--u)*2);height:calc(var(--u)*2);border-radius:4px}.jgl .clg i.base{background:#64748b}.jgl .clg i.in{background:#34d399}.jgl .clg i.out{background:repeating-linear-gradient(135deg,#f87171 0 4px,#b91c1c 4px 8px)}
.jgl .clab{font-size:calc(var(--u)*3.4);font-weight:900;color:#fff;text-align:center}
.jgl .pslots{display:flex;flex-direction:column;gap:calc(var(--u)*2.4);align-items:flex-start}
.jgl .sr{display:flex;flex-direction:column;gap:calc(var(--u)*.9)}.jgl .sr>span{font-size:calc(var(--u)*2.2);font-weight:800}.jgl .sr>div{display:flex;gap:calc(var(--u)*1.2)}
.jgl .sr i{display:flex;align-items:center;justify-content:center;width:calc(var(--u)*10.4);height:calc(var(--u)*10.4);border-radius:50%;font-style:normal;font-weight:900;font-size:calc(var(--u)*1.9)}.jgl .sr i.n{background:radial-gradient(circle at 35% 30%,#c4b5fd,#7c3aed);box-shadow:0 0 0 3px #a78bfa55}.jgl .sr i.o{border:3px dashed #fb923c;background:#fb923c22;color:#fed7aa}
.jgl .slg{display:flex;flex-direction:column;gap:calc(var(--u)*.6);font-size:calc(var(--u)*1.75);color:#e4e1f7;font-weight:700}.jgl .slg span{display:inline-flex;align-items:center;gap:calc(var(--u)*.8)}.jgl .slg i{display:block;width:calc(var(--u)*2.2);height:calc(var(--u)*2.2);border-radius:50%}.jgl .slg i.n{background:#7c3aed}.jgl .slg i.o{border:2px dashed #fb923c}
.jgl .pmul{display:flex;align-items:center;justify-content:center;gap:calc(var(--u)*1.4)}.jgl .pmul.v{flex-direction:column;gap:calc(var(--u)*.5)}
.jgl .mb{display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*.4);background:#ffffff0f;border:1.5px solid #ffffff1f;border-radius:calc(var(--u)*1.6);padding:calc(var(--u)*1.4) calc(var(--u)*2.4);min-width:calc(var(--u)*16)}.jgl .pmul.v .mb{flex-direction:row;gap:calc(var(--u)*2);width:calc(var(--u)*50);padding:calc(var(--u)*1) calc(var(--u)*2.4)}
.jgl .me{font-size:calc(var(--u)*4.4);line-height:1.2;font-weight:900;color:#fde68a}.jgl .mb b{font-size:calc(var(--u)*2.9)}.jgl .mb.res{background:#fde68a;border-color:#fde68a}.jgl .mb.res b{color:#2a2100;font-size:calc(var(--u)*3.6)}.jgl .pmul.v .mb.res{justify-content:center}
.jgl .mo{font-size:calc(var(--u)*3.4);font-weight:900;color:var(--a);line-height:1}
.jgl .ptime{display:flex;flex-direction:column;gap:calc(var(--u)*2.6);width:calc(var(--u)*64);max-width:100%}
.jgl .th{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:calc(var(--u)*.8)}.jgl .th b{font-size:calc(var(--u)*2.8)}.jgl .th span{font-size:calc(var(--u)*2.4);font-weight:800;color:#fde68a}
.jgl .tt{position:relative;height:calc(var(--u)*7);border-radius:calc(var(--u)*1);background:#ffffff0f}.jgl .tt i{position:absolute;top:0;bottom:0;display:flex;align-items:center;justify-content:center;border-radius:calc(var(--u)*.8);background:linear-gradient(180deg,color-mix(in srgb,var(--a) 85%,#fff 0%),color-mix(in srgb,var(--a) 60%,#000 0%));box-shadow:inset -2px 0 0 #14121f;font-style:normal;font-weight:900;font-size:calc(var(--u)*2);color:#fff}
.jgl .tx2{position:relative;height:calc(var(--u)*2.6)}.jgl .tx2 span{position:absolute;transform:translateX(-50%);font-size:calc(var(--u)*1.6);color:#c9c5e8}.jgl .tx2 span:first-child{transform:none}.jgl .tx2 span:last-child{transform:translateX(-100%)}
.jgl .pjobs{display:flex;flex-direction:column;gap:calc(var(--u)*2.2);width:calc(var(--u)*64);max-width:100%}
.jgl .jr{display:flex;flex-direction:column;gap:calc(var(--u)*.8)}.jgl .jl{display:inline-flex;align-items:center;gap:calc(var(--u)*.8);font-size:calc(var(--u)*2.6);font-weight:900}.jgl .jl small{font-size:.75em;color:#c9c5e8;font-weight:700}.jgl .jm{width:calc(var(--u)*3.6);height:calc(var(--u)*3.6)}
.jgl .jis{display:flex;flex-wrap:wrap;gap:calc(var(--u)*.9)}.jgl .ji{width:calc(var(--u)*6.6);height:calc(var(--u)*6.6);border-radius:calc(var(--u)*1.2);background:#ffffff12;padding:calc(var(--u)*.6)}.jgl .pjobs.big .ji{width:calc(var(--u)*13);height:calc(var(--u)*13)}.jgl .pjobs.big .jis{gap:calc(var(--u)*1.6)}
.jgl .jrow{display:flex;justify-content:space-between;gap:calc(var(--u)*1)}.jgl .jc{display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*.6);font-size:calc(var(--u)*1.7);font-weight:800}.jgl .jc .ji{width:calc(var(--u)*10);height:calc(var(--u)*10)}
.jgl .jn{display:flex;flex-direction:column;gap:calc(var(--u)*.9)}.jgl .jn div{display:flex;justify-content:space-between;gap:calc(var(--u)*2);background:#ffffff0f;border:1px solid #ffffff1a;border-radius:calc(var(--u)*1.2);padding:calc(var(--u)*1.3) calc(var(--u)*2);font-size:calc(var(--u)*2.4)}.jgl .jn b{color:#fde68a}
.jgl .pladder{display:flex;flex-direction:column;gap:calc(var(--u)*1.8);width:calc(var(--u)*62);max-width:100%}
.jgl .ld{display:flex;align-items:center;gap:calc(var(--u)*1.6);background:#ffffff0b;border:1px solid #ffffff17;border-radius:calc(var(--u)*1.4);padding:calc(var(--u)*1.1) calc(var(--u)*1.6)}.jgl .ldi{width:calc(var(--u)*12);height:calc(var(--u)*12);border-radius:calc(var(--u)*.9);flex:none}
.jgl .ldb{flex:1;min-width:0;display:flex;flex-direction:column;gap:calc(var(--u)*.8)}.jgl .ldt{display:flex;align-items:center;gap:calc(var(--u)*1.2);min-width:0}.jgl .ldt b{font-size:calc(var(--u)*var(--fs,2.4))}
.jgl .ldl{flex:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:calc(var(--u)*3.6);line-height:calc(var(--u)*3.6);padding:1px calc(var(--u)*1.2) 0;border-radius:999px;background:var(--a);color:#14121f;font-weight:900;font-size:calc(var(--u)*2.2);font-variant-numeric:tabular-nums}
.jgl .ldv{display:grid;grid-template-columns:1fr auto;gap:calc(var(--u)*1.2);align-items:center}.jgl .ldv .tk{height:calc(var(--u)*2.8)}.jgl .ldv b{font-size:calc(var(--u)*2.2);color:#fcd34d;font-variant-numeric:tabular-nums}
@media(max-width:760px){.jgl{padding:8px 10px 8px;gap:6px}.jgl .lt{flex-wrap:wrap;gap:6px 10px}.jgl .lt2{display:none}.jgl .seg{order:9;flex:1 0 100%;gap:3px}.jgl .seg button,.jgl .seg button.q{flex:1;width:auto}
.jgl .ls{overflow:auto;overscroll-behavior:contain;scrollbar-width:none}.jgl .sl{--u:calc(min(100cqw,620px)/72);height:auto;min-height:100%;display:flex;flex-direction:column;border-radius:14px}
.jgl .art{flex:none;padding:calc(var(--u)*3.4) 10px 10px;min-height:min(300px,48cqh)}.jgl .pic{flex:none}.jgl .cap{font-size:12.5px}
.jgl .tx{overflow:visible;padding:14px 14px 16px;gap:10px}.jgl .k{font-size:13px}.jgl h2{font-size:23px}.jgl h2.qh{font-size:20px}.jgl .lead{font-size:15px}
.jgl .pts li{padding:9px 11px;gap:9px;max-height:none}.jgl .toc{grid-template-columns:1fr}.jgl .tn{width:24px;height:24px;line-height:24px;font-size:13px;padding-top:1.5px}.jgl .tc b{font-size:14.5px}.jgl .pn{width:24px;height:24px;line-height:24px;font-size:13px}.jgl .pe{font-size:20px}.jgl .pts li b{font-size:15.5px}.jgl .pts li>div>span{font-size:14px}
.jgl .sum{margin-top:4px}.jgl .sum>span{font-size:12.5px}.jgl .sum b{font-size:16px}.jgl .qt{font-size:15px}.jgl .qo{min-height:48px}.jgl .qf span{font-size:14px}.jgl .qf b{font-size:16px}
.jgl .cst b{font-size:30px}.jgl .lhint{display:none}.jgl .lgo{height:40px;line-height:40px;padding:0 16px;font-size:14px}.jgl .rv b{font-size:14.5px}.jgl .rv p{font-size:13px}.jgl .qart b{font-size:calc(var(--u)*12)}.jgl .qart .qe{font-size:calc(var(--u)*8)}}
@media(prefers-reduced-motion:reduce){.jgl,.jgl .ls,.jgl .ls.cur *{animation:none!important;transition:none!important}}
.jgl .chat{display:flex;flex-direction:column;gap:calc(1.4cqh);margin:1.2cqh 0 1cqh}
.jgl .bb{display:flex;gap:1.2cqh;align-items:flex-end;opacity:0;transform:translateY(1.4cqh)}
.jgl .ls.cur .bb{animation:bbIn .45s cubic-bezier(.2,.7,.2,1) both;animation-delay:calc(var(--d) * .42s + .15s)}
@keyframes bbIn{to{opacity:1;transform:none}}
.jgl .bb .av{flex:none;width:5.4cqh;height:5.4cqh;border-radius:50%;background:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:3.2cqh;line-height:1}
.jgl .bb+.bb.t .av{visibility:hidden}
.jgl .bu{background:#ffffff;color:#1d2030;border-radius:2.4cqh 2.4cqh 2.4cqh .7cqh;padding:1.6cqh 2.2cqh;font-size:2.55cqh;line-height:1.55;max-width:100%}
.jgl .bu p{margin:.4cqh 0 0}.jgl .bu .bh{display:block;font-size:3.3cqh;line-height:1.35;letter-spacing:-.02em}
.jgl .bu .bt.bt{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:24px;line-height:24px;padding:1.5px 10px 0;border-radius:99px;background:#f1edff;color:#5b3fd1;font-size:13px;font-weight:800;margin-bottom:.4cqh}
.jgl .bb.ex .bu{background:#fff8e6}.jgl .bb.ex .bt{background:#ffe9b8;color:#8a5a00}
.jgl .bb.tip .bu{background:#eafaf2}.jgl .bb.tip .bt{background:#c9f0dc;color:#11704a}
.jgl .bb.sum2 .bu{background:#f1edff}
.jgl .bu .bl{margin:0;padding-left:2.6cqh}.jgl .bu .bl li{margin:.3cqh 0}
.jgl .bu .pts{margin:0}
.jgl .bb.me{justify-content:flex-end}.jgl .bb.me .bu{background:var(--a);color:#fff;border-radius:2.4cqh 2.4cqh .7cqh 2.4cqh;font-weight:700}
.jgl .bb.okb .bu{background:#e6f8ee}.jgl .bb.badb .bu{background:#fff0f0}
.jgl .qf{display:flex;flex-direction:column;gap:1.2cqh;margin-top:1.4cqh}.jgl .qf .bb{animation:bbIn .45s cubic-bezier(.2,.7,.2,1) both;animation-delay:calc(var(--d) * .5s)}
.jgl .ls .qf{background:none;border:0;padding:0;box-shadow:none}
@media (prefers-reduced-motion:reduce){.jgl .bb{opacity:1;transform:none;animation:none!important}}`;

  /* ---------- 얻는 곳 · 교환처 ---------- */
  function npcTxt(p) { return [p.n, p.t].filter(Boolean).map(esc).join(' · ') + (p.z ? ` <span class="mut">· ${esc(p.z)}${p.x != null ? ` (${Number(p.x).toFixed(1)}, ${Number(p.y).toFixed(1)})` : ''}</span>` : ' <span class="mut">· 위치 자료 없음</span>'); }
  function xTree(id, depth, seen) {
    const e = K.I[id] || D.items.cur[id]; if (!e || !e.x || depth > 8 || seen.has(id)) return '';
    seen = new Set(seen); seen.add(id);
    return e.x.map(([si, costs, q], k) => {
      const sh = D.items.shop[si] || {};
      return `<div class="xs${k ? ' alt' : ''}">${k ? '<div class="or">또는</div>' : ''}<div class="xh"><span class="k">교환처</span><b>${esc(sh.n || '상점 이름 자료 없음')}</b>${q > 1 ? pl('한 번에 ' + q + '개', '') : ''}</div>
        ${(sh.np || []).map(p => `<div class="np">🧑 ${npcTxt(p)}</div>`).join('')}
        <ul class="xc">${costs.map(([cid, n]) => { const c = K.I[cid] || D.items.cur[cid] || {}; const sub = xTree(cid, depth + 1, seen);
          return `<li><div class="cr">${ico(c, 'ic xs2')}<span class="nm">${esc(c.n || '알 수 없는 아이템')}</span><b class="num nw">×${n}</b>${c.s ? pl('장비', 'pri') : ''}</div>${sub ? `<details class="sub"${depth < 2 ? ' open' : ''}><summary>이것은 어디서 얻나요</summary>${sub}</details>` : (c.s ? '' : `<div class="mut sm nx">이 재료를 얻는 곳은 아직 자료에 없습니다.</div>`)}</li>`; }).join('')}</ul></div>`;
    }).join('');
  }
  function dlg() {
    const w = root && root.querySelector('.jgr .dlgw'); if (!w) return;
    if (!dlgId) { w.innerHTML = ''; return; }
    const x = K.I[dlgId] || D.items.cur[dlgId]; if (!x) { dlgId = 0; w.innerHTML = ''; return; }
    const tree = xTree(dlgId, 0, new Set());
    const how = x.src ? `<p><b>${esc(SRCN[x.src] || '')}</b>${x.src === 'sv' && x.f ? ` — 교환에 「헤비급 낱장: 제${x.f}편」을 씁니다 (영식 ${x.f}층).` : ''}${x.src === 'cr' || x.src === 'ca' ? (x.tr ? ' — 거래소에서 사고팔 수 있습니다.' : '') : ''}</p>` : '';
    const stats = x.p ? `<div class="mats">${Object.keys(x.p).map(k => pl((SN[k] || k) + ' ' + x.p[k], CORE.SUBK.includes(k) ? 'c-' + k : '')).join('')}</div>` : '';
    w.innerHTML = `<div class="dlg" role="dialog" aria-modal="true" aria-label="${esc(x.n)} 얻는 곳"><div class="dp card"><div class="hrow">${ico(x)}<div class="dt"><b class="nm">${esc(x.n)}</b><span class="mut sm">${x.l ? x.l + ' · ' : ''}${esc(SLN[x.s === 'rg' ? 'r1' : x.s] || '').replace(' 1', '')}${x.ms != null ? ` · 마테리아 ${x.ov ? '5칸(금단 가능)' : x.ms ? x.ms + '칸' : '칸 없음'}` : ''}</span></div><span class="sp"></span><button type="button" class="bt" data-a="x" aria-label="닫기">닫기</button></div>
      ${stats}${x.rl ? '<p class="mut sm">유물 무기는 보조 능력치를 직접 골라 붙입니다. 계산에는 같은 무기를 쓰는 BiS 세트의 값을 따랐습니다.</p>' : ''}
      <h3 class="h3 mt">얻는 곳</h3>${how}${tree || (x.src ? '' : '<p class="mut">얻는 곳 자료가 아직 없습니다.</p>')}
      ${tree ? '<p class="mut sm mt">교환에 필요한 것 가운데 장비가 있으면 그 장비를 얻는 곳까지 이어서 보여 드립니다.</p>' : ''}</div></div>`;
    const b = w.querySelector('[data-a="x"]'); if (b) b.focus();
  }

  /* ---------- BiS 주소 불러오기 ---------- */
  const XGS = { Weapon: 'wp', OffHand: 'oh', Head: 'hd', Body: 'bd', Hand: 'hn', Legs: 'lg', Feet: 'ft', Ears: 'ea', Neck: 'nk', Wrist: 'wr', RingLeft: 'r1', RingRight: 'r2' };
  const XGK = { crit: 'crt', dhit: 'dh', determination: 'det', skillspeed: 'sks', spellspeed: 'sps', tenacity: 'ten', piety: 'pie' };
  const ETS = { weapon: 'wp', offHand: 'oh', head: 'hd', body: 'bd', hands: 'hn', legs: 'lg', feet: 'ft', ears: 'ea', neck: 'nk', wrists: 'wr', fingerL: 'r1', fingerR: 'r2' };
  function parseBis(j) {
    const out = []; let miss = 0, d0 = null;
    const mat = id => (K.MI[id] || {}).k;
    const one = (s, name) => { const it = {};
      for (const k in s.items || {}) { const sl = XGS[k], e = s.items[k]; if (!sl || !e) continue; if (!K.I[e.id]) { miss++; continue; }
        const o = { i: e.id, m: (e.materia || []).map(m => mat(m.id)).filter(Boolean) }; if (e.relicStats) { o.rs = {}; for (const q in e.relicStats) if (XGK[q] && e.relicStats[q]) o.rs[XGK[q]] = e.relicStats[q] | 0; } it[sl] = o; }
      if (Object.keys(it).length) { const o = { n: String(name || s.name || '불러온 세트').slice(0, 40), it, f: K.F[s.food] ? s.food : 0 };
        // 레벨 · 아이템 레벨 동기화가 있는 표(절 등)는 그 조건을 같이 담음 (계산식에 있는 레벨만)
        const lv = +(d0 && d0.level) || 100, sy = +(d0 && d0.ilvlSync) || 0;
        if (lv !== 100 && K.C.lv && K.C.lv[lv]) o.lv = lv; if (sy && sy < (D.items.maxIl || 9999) && (lv === 100 || o.lv)) o.sy = sy;
        out.push(o); } };
    if (j && j.kind === 'etro' && j.data) { const s = j.data, it = {}, mm = s.materia || {};
      for (const k in ETS) { const id = s[k]; if (!id) continue; if (!K.I[id]) { miss++; continue; } const sfx = k === 'fingerL' ? 'L' : k === 'fingerR' ? 'R' : ''; const mo = mm[id + sfx] || mm[id] || {}; it[ETS[k]] = { i: id, m: Object.keys(mo).sort().map(q => mat(mo[q])).filter(Boolean) }; const rs = relicRs(id); if (K.I[id].rl && rs) it[ETS[k]].rs = rs; }
      if (Object.keys(it).length) out.push({ n: String(s.name || '불러온 세트').slice(0, 40), it, f: K.F[s.food] ? s.food : 0 });
      return { job: s.jobAbbrev || '', sets: out, miss }; }
    const d = j && j.data ? j.data : j; d0 = d;
    if (d && Array.isArray(d.sets)) d.sets.forEach(s => { if (s && !s.isSeparator && s.items) one(s); });
    else if (d && d.items) one(d, d.name);
    return { job: (d && d.job) || '', sets: out, miss };
  }
  function bisLoad() {
    const inp = root.querySelector('[data-bisu]'), msg = root.querySelector('.jgr .imsg');
    const u = (inp && inp.value || '').trim(); const say = t => { if (msg) msg.textContent = t; };
    const sm = u.match(/[#?&]gear=([A-Za-z0-9_-]{8,4000})(?:&|#|$)/); if (sm) { if (!openShare(sm[1])) say('공유 주소를 읽지 못했습니다.'); return; } // 이 화면의 공유 주소는 서버 없이 바로 엶
    if (!/^https:\/\/[^\s]{8,400}$/.test(u)) { say('https:// 로 시작하는 공유 주소를 넣어 주세요.'); return; }
    if (can('gear.bis') !== 'w' && AU()) { say('주소로 불러오기는 권한이 있어야 쓸 수 있습니다.'); return; }
    const BASEA = String(window.JAM_AUTH_URL || '');
    if (!BASEA) { say('지금은 불러올 수 없어요. 아래 목록의 세트를 써 주세요.'); return; }
    busy = true; draw();
    call('GET', '/api/gear/bis?u=' + encodeURIComponent(u)).then(j => {
      busy = false; const p = parseBis(j);
      if (!p.sets.length) throw new Error('세트를 찾지 못했어요');
      if (p.job && p.job !== S.job && K.J[p.job]) { S.job = p.job; }
      const L = (S.imp[S.job] = S.imp[S.job] || []); for (const s of p.sets) { L.push(s); if (L.length > 6) L.shift(); }
      S.b[S.job] = 'i' + (L.length - 1); save(); draw();
      const m2 = root.querySelector('.jgr .imsg'); if (m2) m2.textContent = `${p.sets.length}개 세트를 더했습니다.${p.miss ? ` 목록에 없는 장비 ${p.miss}칸은 비워 두었습니다.` : ''}`;
    }).catch(() => { busy = false; draw(); const m2 = root.querySelector('.jgr .imsg'); if (m2) m2.textContent = '지금은 불러올 수 없어요. 주소를 확인하시거나, 아래 목록의 세트를 써 주세요.'; });
  }

  /* ---------- 공유 주소 (서버 저장 없음) ---------- */
  //   ?gear=<base64url( { v:1, j:직업, n:이름, f:음식, it:{ 부위:[장비 번호, 마테리아 코드…] } } )> — 받은 쪽에서 장비 · 마테리아 · 직업을 다시 검사
  const b64e = t => btoa(unescape(encodeURIComponent(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const b64d = t => decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/'))));
  function shareMy() {
    const s = mySet(), it = {};
    for (const sl in s.it) { const e = s.it[sl]; if (!e || !K.I[e.i] || !SLN[sl]) continue; it[sl] = [e.i].concat((e.m || []).filter(c => K.M[c]).slice(0, 5)); }
    if (!Object.keys(it).length) { toast('이 벌이 비어 있습니다. 장비를 넣은 뒤 복사해 주세요.'); return; }
    const q = new URLSearchParams(location.search); q.delete('gear'); q.set('gear', '');
    const url = location.origin + location.pathname + '?' + q.toString() + b64e(JSON.stringify({ v: 1, j: S.job, n: s.n, f: s.f || 0, it }));
    const ok = () => toast('공유 주소를 복사했습니다. 받은 분이 주소를 연 뒤 「직업」을 누르면 B 로 견줄 수 있습니다.');
    const fb = () => { try { const ta = document.createElement('textarea'); ta.value = url; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); const r = document.execCommand('copy'); ta.remove(); if (r) ok(); else toast('복사하지 못했습니다. 브라우저의 복사 권한을 확인해 주세요.'); } catch (e) { toast('복사하지 못했습니다.'); } };
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, fb); else fb(); } catch (e) { fb(); }
  }
  function readShare(code) {
    let o; try { o = JSON.parse(b64d(String(code).slice(0, 4000))); } catch (e) { return null; }
    if (!o || o.v !== 1 || !K.J[o.j] || !o.it || typeof o.it !== 'object') return null;
    const j = K.J[o.j], it = {};
    for (const sl in o.it) { const v = o.it[sl]; if (!SLN[sl] || !Array.isArray(v)) continue; const x = K.I[v[0]]; if (!x || x.s !== ISL(sl) || !okFor(x, j.a)) continue;
      const e = { i: x.i, m: v.slice(1, 1 + Math.max(0, matSlots(x))).filter(c => typeof c === 'string' && K.M[c]) }; if (x.rl) { const rs = relicRs(x.i); if (rs) e.rs = rs; } it[sl] = e; }
    if (!Object.keys(it).length) return null;
    return { job: o.j, n: '받은 장비 · ' + (cleanN(o.n) || '이름 없음'), it, f: K.F[o.f] ? o.f : 0 };
  }
  function openShare(code) {
    const r = readShare(code); if (!r) { toast('공유 주소를 읽지 못했습니다. 주소 끝까지 복사됐는지 확인해 주세요.'); return false; }
    shared = r; S.job = r.job; S.tab = 'cmp'; S.vb[r.job] = 'sh'; S.va[r.job] = myKey(); save(); draw();
    toast('받은 장비를 B 로 열었습니다. 저장하려면 「내 벌로 저장」을 눌러 주세요.'); return true;
  }
  // 주소의 ?gear=… (입구가 화면을 바꿀 때 # 뒤는 지워지고 ? 뒤는 남으므로 ? 를 씀) · 읽은 뒤 주소에서 지움
  function checkHash() {
    const q = new URLSearchParams(location.search), v = q.get('gear') || '';
    const m = v.match(/^[A-Za-z0-9_-]{8,4000}$/) || String(location.hash || '').match(/^#gear=([A-Za-z0-9_-]{8,4000})$/); if (!m) return;
    q.delete('gear'); const qs = q.toString();
    try { history.replaceState(history.state, '', location.pathname + (qs ? '?' + qs : '') + (/^#gear=/.test(location.hash) ? '' : location.hash)); } catch (e) {}
    openShare(m[1] || m[0]);
  }

  /* ---------- 입력 ---------- */
  function setItem(sl, id) {
    const my = mySet(); if (!id) { delete my.it[sl]; return true; }
    const x = K.I[id]; if (!x) return false; const old = my.it[sl] || {}; const n = matSlots(x);
    const os = sl === 'r1' ? 'r2' : sl === 'r2' ? 'r1' : ''; // 유일 반지는 두 칸에 같이 낄 수 없음
    if (os && x.u && my.it[os] && my.it[os].i === id) { toast('이 반지는 하나만 낄 수 있습니다. 다른 반지 칸에 이미 있습니다.'); return false; }
    const e = { i: id, m: (old.m || []).slice(0, n) };
    if (x.rl) { const rs = relicRs(id); if (rs) e.rs = rs; }
    my.it[sl] = e; return true;
  }
  function onClick(ev) {
    if (ev.target.closest('.mch')) return; // 매크로 안쪽은 book-macro.js 가 따로 받음
    const t = ev.target.closest('button,[data-src]'); if (!t || !root.contains(t) || t.disabled) return;
    const d = t.dataset;
    if (d.gt) { S.tab = d.gt; if (d.gt === 'lect') lecOpen = 0; save(); draw(); if (t.closest('.bd') && root.scrollIntoView) root.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (d.job) { S.job = d.job; save(); draw(); return; }
    if (d.bu) { S.bu = d.bu; save(); draw(); return; }
    if (d.bview) { S.bv[S.job] = d.bview; save(); draw(); const el = root.querySelector('.jgr .bdet'); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; }
    if (d.a === 'tgt' && d.k && getSet(d.k)) { S.b[S.job] = d.k; S.vb[S.job] = d.k; save(); draw(); toast(`「${getSet(d.k).n}」 세트를 목표로 삼았습니다. 계산표 · 비교가 이 세트와 견줍니다.`); return; }
    if (d.a === 'tocmp' && d.k && getSet(d.k)) { S.va[S.job] = myKey(); S.vb[S.job] = d.k; S.tab = 'cmp'; save(); draw(); return; }
    if (d.cv) { S.cv = d.cv === 'tbl' ? 'tbl' : 'arm'; save(); draw(); return; }
    if (d.a === 'swap') { const { ka, kb } = cmpKeys(); S.va[S.job] = kb; S.vb[S.job] = ka; save(); draw(); return; }
    if (d.lvj != null) { const el = root.querySelector(`.jgr .lvs[data-lv="${+d.lvj}"]`); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (d.sg || d.su) { if (d.sg) S.sg[S.job] = d.sg; else S.su[S.job] = d.su;
      // 고른 묶음이 지금 목표와 동기화 조건이 다르면 (예: 절 묶음 · 목표는 Lv100 BiS) 목표를 그 묶음에서 가장 센 세트로 바꿈
      try { const L = grpState().list || [], t = getSet(bKey()), tk = t ? cxKey(C(t).cx) : '';
        if (L.length && !L.some(x => cxKey(C(x).cx) === tk)) { let bs = null, bv = -1; for (const x of L) { const v = C(x).score; if (v > bv) { bv = v; bs = x; } } if (bs) S.b[S.job] = bs.key; } } catch (er) {}
      save(); draw(); return; }
    if (d.cmp) { cmpToggle(d.cmp); return; }
    if (d.myi != null) { S.mi[S.job] = +d.myi; save(); draw(); return; }
    if (d.wf != null) { S.wf[S.job] = d.wf; save(); draw(); return; }
    if (d.a === 'hs') { S.hs = S.hs ? 0 : 1; save(); draw(); return; }
    if (d.a === 'ce') { S.ce = S.ce ? 0 : 1; save(); draw(); return; }
    if (d.a === 'share') { shareMy(); return; }
    if (d.ord) { S.ord = d.ord; save(); draw(); return; }
    if (d.src != null && d.src !== '') { dlgId = +d.src; dlg(); return; }
    if (d.lec != null) { if (+d.lec) lecDeck(+d.lec); else { S.tab = 'lect'; save(); draw(); } return; }
    if (d.a === 'x') { dlgId = 0; dlg(); return; }
    if (d.a === 'read') { const n = +d.n, i = S.read.indexOf(n); if (i >= 0) S.read.splice(i, 1); else S.read.push(n); save(); draw(); return; }
    if (d.a === 'bisload') { bisLoad(); return; }
    if (!edit()) return;
    if (d.a === 'tocalc' && d.k) { const b = getSet(d.k); if (b) { S.tab = 'calc'; S.b[S.job] = d.k; replaceMy(clone(b), `「${b.n}」 세트를 내 장비(${mySet().n})에 넣고 목표로 삼았습니다.`); } return; }
    if (d.try) { tryOn(d.try); return; }
    if (d.a === 'copyb') { const b = getSet(bKey()); if (b) replaceMy(clone(b), 'BiS 세트를 그대로 넣었습니다. 다른 칸만 고쳐 주세요.'); return; }
    if (d.a === 'clear') { replaceMy({ it: {}, f: 0 }, '내 장비를 모두 비웠습니다.'); return; }
    if (d.a === 'mynew' || d.a === 'mydup' || d.a === 'mydel') { myAct(d.a); return; }
    if (d.a === 'shkeep' && shared) { const L = myList(); if (L.length >= MYN) { toast(`내 장비는 직업마다 ${MYN}벌까지입니다. 하나를 지운 뒤 저장해 주세요.`); return; } L.push(Object.assign({ n: cleanN(shared.n.replace(/^받은 장비 · /, '받은 ')) }, clone(shared))); S.mi[S.job] = L.length - 1; S.vb[S.job] = myKey(); save(); draw(); toast('받은 장비를 내 벌로 저장했습니다.'); return; }
  }
  // 비교 세트 넣고 빼기 (3개까지 · 넘치면 1번을 빼고 무엇이 빠졌는지 알림)
  function cmpToggle(k) {
    const L = (S.cmp[S.job] || [bKey()]).filter(x => getSet(x) && x !== myKey()); const i = L.indexOf(k);
    let out = null; if (i >= 0) L.splice(i, 1); else { L.push(k); if (L.length > 3) out = L.shift(); }
    S.cmp[S.job] = L; save(); draw();
    if (out) { const o = getSet(out), n = getSet(k); toast(`비교는 3개까지라 「${o ? o.n : ''}」 세트를 빼고 「${n ? n.n : ''}」 세트를 넣었습니다.`, () => { S.cmp[S.job] = (S.cmp[S.job] || []).filter(x => x !== k); S.cmp[S.job].unshift(out); }); }
  }
  function onChange(ev) {
    if (ev.target.closest && ev.target.closest('.mch')) return;
    const t = ev.target, d = t.dataset;
    if (d.vsa != null) { S.va[S.job] = t.value; save(); draw(); return; }
    if (d.vsb != null) { S.vb[S.job] = t.value; save(); draw(); return; }
    if (d.jobsel != null) { S.job = t.value; save(); draw(); return; }
    if (d.tgt != null) { if (getSet(t.value)) { S.b[S.job] = t.value; S.vb[S.job] = t.value; save(); draw(); } return; }
    if (d.race != null) { S.race = +t.value; save(); draw(); return; }
    if (d.cmpadd != null) { if (t.value) cmpToggle(t.value); return; }
    if (!edit()) return;
    if (d.sl) { if (setItem(d.sl, +t.value)) save(); draw(); return; }
    if (d.mt) { const [sl, p] = d.mt.split(':'); const e = mySet().it[sl]; if (!e) return; const m = (e.m || []).slice(); while (m.length < +p) m.push(''); m[+p] = t.value; while (m.length && !m[m.length - 1]) m.pop(); e.m = m; save(); draw(); return; }
    if (d.food) { mySet().f = +t.value; save(); draw(); return; }
    if (d.myname != null) { const s = mySet(); s.n = cleanN(t.value) || '내 장비 ' + (myIdx() + 1); save(); draw(); return; }
    if (d.loadleft != null && t.value) { const s = getSet(t.value); if (s) replaceMy(clone(s), `「${s.n}」로 내 장비를 덮어썼습니다.`); return; }
  }
  function onKey(ev) {
    if (ev.key === 'Escape' && dlgId) { dlgId = 0; dlg(); }
    if (ev.key === 'Enter' && ev.target.matches && ev.target.matches('[data-bisu]')) bisLoad();
    if (ev.key === 'Enter' && ev.target.matches && ev.target.matches('[data-myname]')) ev.target.blur();
  }
  function onBg(ev) { if (ev.target.classList && ev.target.classList.contains('dlg')) { dlgId = 0; dlg(); } }

  /* ---------- 스타일 ---------- */
  // 표를 줄마다 카드로 바꾸는 규칙 (좁은 화면 @media 와, 표가 칸보다 넓을 때 붙는 .cards 가 같이 씀)
  const TCARD = p => `
${p} .tw{overflow:visible;border:0;background:none}
${p} .gt,${p} .gt tbody,${p} .gt tfoot,${p} .gt tr{display:block;width:100%}
${p} .gt thead{display:none}
${p} .gt tr{display:flex;flex-wrap:wrap;gap:6px 10px;padding:10px 12px;margin-bottom:8px;border:1px solid var(--line);border-radius:14px;background:var(--row)}
${p} .gt tbody tr.df{background:var(--dfb);box-shadow:inset 0 0 0 1.5px var(--warn)}${p} .gt tbody tr.df th{box-shadow:none}
${p} .gt th,${p} .gt td{display:flex;align-items:center;gap:5px;padding:0;border:0;background:none!important;min-width:0}
${p} .gt th.slt{width:100%}
${p} .gt .itc{width:100%;min-width:0}
${p} .gt td[data-l]::before{content:attr(data-l);font-size:11px;color:var(--sub);font-weight:650;white-space:nowrap}
${p} .gt .mc,${p} .gt .cc{width:100%;max-width:none}${p} .gt .mats{flex-wrap:wrap}
${p} .gt .cc .nm{flex:0 1 auto;max-width:none}${p} .gt .cc .mut{max-width:none}
${p} .gt tfoot tr{background:var(--th)}`;
  const CSS = `
.jgr-host{background:radial-gradient(60% 50% at 0% 0%,#efe9ff,transparent 70%),radial-gradient(50% 50% at 100% 10%,#e3f1ff,transparent 70%),#f6f5f8!important}
.jgr{--ink:#221d3d;--sub:#6b6585;--line:#e7e3f3;--card:#ffffffd0;--row:#fff;--pri:#6d4fe0;--ok:#16a36a;--okb:#e3f6ec;--okt:#137a4c;--warn:#c9572f;--warnb:#ffeadf;--sea:#2a7fd4;--sea2:#1a5fb0;--seab:#e3f0fd;--gold:#9a6b00;--goldb:#fff4d6;--prib:#ece7ff;--pill:#f1eff8;--pillt:#4b4760;--bd:#fff;--th:#faf9fd;--dfb:#fff8f3;
--c-crt:#c98a00;--c-dh:#d63c72;--c-det:#6d4fe0;--c-sks:#2a7fd4;--c-sps:#2a7fd4;--c-ten:#16a36a;--c-pie:#159a9a;color:var(--ink);font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:14px;line-height:20px;-webkit-font-smoothing:antialiased}
.jgr *{box-sizing:border-box}
.jgr .hd{display:flex;align-items:flex-end;justify-content:space-between;gap:12px 16px;flex-wrap:wrap;margin-bottom:16px}
.jgr h1{margin:0;font:700 clamp(34px,4vw,50px)/1 'Gowun Batang',serif;letter-spacing:-.04em;white-space:nowrap}
.jgr h1{line-height:round(up,1em,1px)} /* 제목 높이를 정수 px 로 — 4vw 소수 높이가 아래 카드 알약을 반 픽셀 밀어 125% 배율에서 글씨가 어긋나던 것 */
.jgr .hd p{margin:10px 0 0;color:var(--sub);font-size:14px;line-height:22px}
.jgr .card{background:var(--card);border:1px solid var(--bd);border-radius:22px;box-shadow:0 18px 44px -30px #2a2a6a88;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.jgr .in{background:var(--row);border:1px solid var(--line);border-radius:14px}
.jgr .pad{padding:16px}
.jgr .emp{padding:40px 20px;text-align:center;color:var(--sub)}
.jgr .nw{white-space:nowrap;word-break:keep-all}
.jgr .nm{display:block;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;min-width:0}
.jgr .mut{color:var(--sub)}.jgr .sm{font-size:12px}
.jgr .num{font-variant-numeric:tabular-nums}
.jgr .up{color:var(--ok)}.jgr .dn{color:var(--warn)}.jgr .nt{color:var(--sub)}
.jgr .sp{flex:1}
.jgr .mt{margin-top:16px}
.jgr .k{font-size:11.5px;color:var(--sub);font-weight:650;white-space:nowrap;word-break:keep-all}
.jgr .big{display:block;font-size:22px;line-height:28px;font-weight:850;letter-spacing:-.3px;white-space:nowrap}
.jgr .h2{display:flex;align-items:center;gap:8px;margin:0;font-size:18px;line-height:26px;font-weight:800;word-break:keep-all}
.jgr .h3{margin:0;font-size:15px;line-height:22px;font-weight:800;white-space:nowrap;word-break:keep-all}
.jgr .h4{font-size:14px;font-weight:800;white-space:nowrap}
.jgr .lead2{margin:6px 0 14px;line-height:23px;word-break:keep-all}
.jgr .lead2 .tl{vertical-align:top} /* 글줄 안 단추가 줄 높이를 소수점만큼 늘려 아래 알약이 반 픽셀 밀리지 않게 */
.jgr .hrow{display:flex;align-items:center;flex-wrap:wrap;gap:8px;min-width:0}
.jgr .r1{display:flex;align-items:center;gap:6px;min-width:0}
/* 알약 · 버튼 (가운데 맞춤: height + inline-flex + padding-top) */
.jgr .pl,.jgr .bt,.jgr .pb,.jgr .seg button,.jgr .dot,.jgr .ico,.jgr .ck,.jgr .tl{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;line-height:1;white-space:nowrap;word-break:keep-all;flex:none}
.jgr .pl{height:22px;padding:0 9px;border-radius:999px;font-size:11.5px;font-weight:700;background:var(--pill);color:var(--pillt);border:0;font-family:inherit}
.jgr .pl.gold{background:var(--goldb);color:var(--gold)}.jgr .pl.sea{background:var(--seab);color:var(--sea2)}.jgr .pl.ok{background:var(--okb);color:var(--okt)}.jgr .pl.warn{background:var(--warnb);color:var(--warn)}.jgr .pl.pri{background:var(--prib);color:var(--pri)}
.jgr .pl.lk{cursor:pointer}.jgr .pl.lk:hover{filter:brightness(.96);box-shadow:inset 0 0 0 1px currentColor}
.jgr .pl.mp{height:22px;font-size:11px;padding-top:1px}.jgr .sv .em{font-style:normal;font-size:12px;margin-right:4px;position:relative;top:1px}.jgr .pl.em{color:var(--sub);opacity:.75}
.jgr .bt{all:unset;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;line-height:1;white-space:nowrap;height:30px;padding:0.5px 12px 0;border-radius:999px;font-size:12.5px;font-weight:650;background:var(--row);color:var(--ink);box-shadow:inset 0 0 0 1px var(--line);cursor:pointer}
.jgr .pb{all:unset;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;line-height:1;white-space:nowrap;height:32px;padding:1px 14px 0;border-radius:999px;background:var(--ink);color:#fff;font-weight:700;font-size:13px;cursor:pointer}
.jgr .tl{all:unset;display:inline-flex;align-items:center;box-sizing:border-box;line-height:1;height:22px;padding:1px 8px 0;border-radius:999px;font-size:12px;font-weight:700;color:var(--pri);cursor:pointer;white-space:nowrap;vertical-align:middle}
.jgr .tl:hover{background:var(--prib)}
.jgr button:disabled,.jgr select:disabled{opacity:.5;cursor:not-allowed}
.jgr button:focus-visible,.jgr select:focus-visible,.jgr input:focus-visible,.jgr summary:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jgr .seg{display:flex;width:max-content;max-width:100%;overflow-x:auto;scrollbar-width:none;gap:3px;padding:4px;border-radius:999px;background:#ffffff80;border:1px solid var(--bd);box-shadow:0 10px 30px -22px #2a2a6a;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);margin-bottom:14px}
.jgr .seg::-webkit-scrollbar{display:none}
.jgr .seg{position:relative}.jgr .sld{position:absolute;left:0;top:0;z-index:0;pointer-events:none;background:var(--ink);box-shadow:0 8px 18px -10px var(--ink);transition:transform .28s cubic-bezier(.3,.9,.35,1),width .28s cubic-bezier(.3,.9,.35,1),height .28s}
.jgr .seg:has(>.sld) button{position:relative;z-index:1}.jgr .seg>.sld~button.on.on{background:transparent;box-shadow:none}
.jgr .sld-go{animation:jgrSl .28s ease}@keyframes jgrSl{from{color:var(--pillt)}}@media(prefers-reduced-motion:reduce){.jgr .sld{transition:none}.jgr .sld-go{animation:none}}
@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) .jgr .sld{background:#eceaf3}}
.jgr .seg button{all:unset;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;box-sizing:border-box;padding:1.5px 16px 0;line-height:1;border-radius:999px;font-size:13.5px;font-weight:650;color:var(--pillt);cursor:pointer;white-space:nowrap;flex:none}
.jgr .seg button span{font-size:14px;margin-top:-1px}
.jgr .seg button.on{background:var(--ink);color:#fff;box-shadow:0 8px 18px -10px var(--ink)}
.jgr .seg.sm{margin:0;box-shadow:none;padding:3px}.jgr .seg.sm button{height:26px;font-size:12px;padding:1px 11px 0}
.jgr .dot{width:22px;height:22px;padding-top:0;border-radius:50%;font-size:11.5px;font-weight:800;background:var(--pill);color:var(--pillt)}
.jgr .dot.done{background:var(--ok);color:#fff}.jgr .dot.cur{background:var(--pri);color:#fff}
.jgr .ico{width:36px;height:36px;border-radius:10px;padding-top:0;color:#fff;font-weight:800;font-size:14px;background:radial-gradient(circle at 50% 30%,#66b9ff,#0f3784)}
.jgr .ico.r-t{background:radial-gradient(circle at 50% 30%,#7fb6ff,#1d4fa8)}.jgr .ico.r-h{background:radial-gradient(circle at 50% 30%,#8fe3b0,#17704a)}.jgr .ico.r-m{background:radial-gradient(circle at 50% 30%,#ff9d8a,#a3311f)}.jgr .ico.r-r{background:radial-gradient(circle at 50% 30%,#ffd27a,#a8670b)}.jgr .ico.r-c{background:radial-gradient(circle at 50% 30%,#d3b6ff,#4b2a99)}.jgr .ico.im{background:none;padding:0;display:inline-flex;align-items:center;justify-content:center;flex:none}.jgr .ico.im img{width:36px;height:36px;object-fit:contain;display:block}
.jgr img.ic,.jgr .ic.no{width:36px;height:36px;border-radius:9px;flex:none;object-fit:cover;background:var(--pill)}
.jgr .ic.sm{width:28px;height:28px;border-radius:7px}.jgr .ic.xs2{width:24px;height:24px;border-radius:6px}
.jgr .c-crt{color:var(--c-crt)}.jgr .c-dh{color:var(--c-dh)}.jgr .c-det{color:var(--c-det)}.jgr .c-sks,.jgr .c-sps{color:var(--c-sks)}.jgr .c-ten{color:var(--c-ten)}.jgr .c-pie{color:var(--c-pie)}
.jgr select{font:inherit;color:inherit}
.jgr .isel{appearance:none;-webkit-appearance:none;width:100%;min-width:0;height:32px;border-radius:10px;border:1px solid var(--line);background:var(--row) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23888' fill='none' stroke-width='1.6'/%3E%3C/svg%3E") no-repeat right 9px center;padding:0 23px 0 9px;font-size:13px;font-weight:650;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;cursor:pointer}
.jgr .msel{appearance:none;-webkit-appearance:none;height:24px;border-radius:999px;border:0;padding:0 9px;font-size:11.5px;font-weight:700;background:var(--pill);color:var(--pillt);cursor:pointer;flex:none;max-width:110px}
.jgr .msel.ov{box-shadow:inset 0 0 0 1px #c9b8ff}
.jgr .mats{display:flex;gap:4px;flex-wrap:wrap;align-items:center;min-width:0}
.jgr .waste{color:var(--warn);font-size:11.5px;font-weight:700;white-space:nowrap}.jgr p.waste{white-space:normal;word-break:keep-all;line-height:1.7}
.jgr .bar{display:block;height:8px;border-radius:99px;background:#eceaf3;overflow:hidden}
.jgr .bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#6d4fe0,#2a7fd4)}
.jgr .bar i.b-crt{background:var(--c-crt)}.jgr .bar i.b-dh{background:var(--c-dh)}.jgr .bar i.b-det{background:var(--c-det)}.jgr .bar i.b-sks,.jgr .bar i.b-sps{background:var(--c-sks)}.jgr .bar i.b-ten{background:var(--c-ten)}.jgr .bar i.b-pie{background:var(--c-pie)}
.jgr .sb{display:grid;grid-template-columns:34px minmax(0,1fr) 44px;gap:8px;align-items:center;font-size:12.5px}
.jgr .sb b{text-align:right}
.jgr .diff{box-shadow:inset 0 0 0 1.5px var(--warn)!important}
.jgr .toast{position:fixed;left:50%;bottom:28px;transform:translate(-50%,20px);opacity:0;pointer-events:none;padding:10px 16px;border-radius:999px;background:var(--ink);color:#fff;font-weight:650;font-size:13px;transition:.25s;z-index:80;width:max-content;max-width:calc(100vw - 32px);text-align:center;word-break:keep-all}
.jgr .toast.on{opacity:1;transform:translate(-50%,0)}.jgr .toast.act{pointer-events:auto;display:flex;align-items:center;gap:10px;padding:6px 6px 6px 16px}
.jgr .toast .ub{all:unset;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:28px;padding:0 12px;line-height:1;border-radius:999px;background:#ffffff26;color:inherit;font-weight:800;font-size:12.5px;cursor:pointer;white-space:nowrap;flex:none}.jgr .toast .ub:hover{background:#ffffff40}
.jgr .bd.in{animation:jgrIn .4s cubic-bezier(.2,1,.3,1)}
@keyframes jgrIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.jgr .rl{margin-bottom:12px}.jgr .rl>.k{display:block;margin-bottom:6px}
.jgr .jobs{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:8px}
.jgr .job{all:unset;display:flex;align-items:center;gap:9px;padding:8px 12px 8px 8px;cursor:pointer;min-width:0;box-sizing:border-box}
.jgr .job.on{box-shadow:inset 0 0 0 2px var(--sea)}.jgr .job:hover{border-color:#cfc6f0}
.jgr .job .jn{font-weight:750;font-size:14px}
.jgr .scs{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}
.jgr .sc{all:unset;display:flex;flex-direction:column;gap:8px;padding:12px 14px;cursor:pointer;min-width:0;box-sizing:border-box}
.jgr .sc.on{box-shadow:inset 0 0 0 2px var(--sea)}
.jgr .sc .r1 b{font-size:14px;font-weight:800;flex:1}.jgr .sc .sub2{margin-top:-4px;font-size:11.5px}
.jgr .sc .r2{display:flex;align-items:baseline;gap:4px 12px;flex-wrap:wrap}.jgr .sc .r2 .pr{display:inline-flex;align-items:baseline;gap:5px;white-space:nowrap;height:22px;line-height:22px}.jgr .sc .r2 b{font-weight:800}
.jgr .sc .bars{display:flex;flex-direction:column;gap:5px}
.jgr .sc .r3{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:-2px}.jgr .sc .r3 b{font-weight:800;font-size:13px}.sc .r3 .rv{white-space:nowrap;word-break:keep-all}
.jgr .imp{margin-top:14px;padding:14px}
.jgr .ir{display:flex;gap:8px;margin-top:10px}
.jgr .inp{flex:1;min-width:0;height:36px;border-radius:10px;border:1px solid var(--line);background:var(--row);color:var(--ink);padding:0 12px;font:inherit;font-size:13px}
.jgr .imsg{margin-top:8px;min-height:18px}
.jgr .tob{font-size:11.5px;color:var(--warn);font-weight:650}
.jgr .g2{display:grid;grid-template-columns:1fr 1fr;gap:12px 14px}.jgr .g2 .k{display:block}
.jgr .tds{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px;margin-top:10px}
.jgr .td{padding:12px;display:flex;flex-direction:column;gap:8px;min-width:0}.jgr .td.top{box-shadow:inset 0 0 0 1.5px var(--warn)}
.jgr .td .r1 b.num{font-size:15px;font-weight:850}.jgr .td>.r1.tg{flex-wrap:wrap;row-gap:6px}
/* 계산표 */
.jgr .tbx{padding:16px}
.jgr .tb{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;margin-bottom:12px}
.jgr .lsel{width:200px;flex:none}
.jgr .cks{display:flex;flex-wrap:wrap;gap:4px;min-width:0}
.jgr .ck{all:unset;display:inline-flex;align-items:center;box-sizing:border-box;height:28px;padding:0.5px 11px 0;line-height:1;border-radius:999px;font-size:12.5px;font-weight:650;color:var(--pillt);cursor:pointer;white-space:nowrap;box-shadow:inset 0 0 0 1px var(--line);background:var(--row)}
.jgr .ck.on{background:var(--ink);color:#fff;box-shadow:none}
.jgr .main{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:14px;align-items:start}
.jgr .tcol{min-width:0}
.jgr .tw{overflow-x:auto;border-radius:14px;border:1px solid var(--line);background:var(--row)}
.jgr .gt{border-collapse:collapse;width:100%;font-size:12.5px}
.jgr .gt th,.jgr .gt td{padding:7px 8px;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap;vertical-align:middle}
.jgr .gt thead th{font-size:11.5px;color:var(--sub);font-weight:700;background:var(--th)}
.jgr .gt thead th.c-crt,.jgr .gt thead th.c-dh,.jgr .gt thead th.c-det,.jgr .gt thead th.c-sks,.jgr .gt thead th.c-sps,.jgr .gt thead th.c-ten,.jgr .gt thead th.c-pie{color:inherit}
.jgr .gt .n{text-align:right;font-variant-numeric:tabular-nums}
.jgr .gt tbody tr.df{background:var(--dfb)}.jgr .gt tbody tr.df th{box-shadow:inset 3px 0 0 var(--warn)}
.jgr .gt th.slt{font-weight:800;font-size:13px}
.jgr .gt .itc{min-width:286px;width:32%}.jgr .itw{display:flex;align-items:center;gap:6px;min-width:0}.jgr .itw .isel{flex:1}
.jgr .gt td.st{font-weight:700}
.jgr .gt .mats{flex-wrap:nowrap}
.jgr .gt .cc{max-width:172px;color:var(--sub)}.jgr .gt .cc .nm,.jgr .gt .cc .mut,.jgr .gt .cch .nm{display:block;max-width:156px;overflow:hidden;text-overflow:ellipsis}.jgr .gt .cc.x{color:var(--ink);font-weight:650}
.jgr .gt .cch{max-width:172px}
.jgr .gt tfoot th,.jgr .gt tfoot td{background:var(--th);border-bottom:0;font-weight:800}
.jgr .gt .cf{display:flex;flex-direction:column;gap:3px;align-items:flex-start}.jgr .gt .cfr{display:flex;align-items:center;gap:5px}
.jgr .rsel{width:160px;flex:none}.jgr .gt .fsel{min-width:0}
.jgr .side{display:flex;flex-direction:column;gap:12px;min-width:0}.jgr .main.wide{grid-template-columns:minmax(0,1fr)}.jgr .main.wide .gt .itc .isel{font-size:12.5px}.jgr .main.wide .gt .mats{flex-wrap:wrap;row-gap:4px;max-width:160px}.jgr .main.wide .gt .mc{min-width:146px}.jgr .main.wide .side{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));align-items:start}
.jgr .mini{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px}
.jgr .mini th{font-size:11.5px;color:var(--sub);font-weight:700;text-align:right;padding:4px 6px}
.jgr .mini td{padding:5px 6px;white-space:nowrap}.jgr .mini .n{text-align:right;font-variant-numeric:tabular-nums}
.jgr .tier{margin:8px 0 10px}
.jgr .drow{display:grid;grid-template-columns:62px minmax(0,1fr) 54px 46px;gap:8px;align-items:center;font-size:12.5px;margin:6px 0}
.jgr .drow .num.sm{text-align:right}.jgr .drow b{text-align:right}
.jgr .dtr{display:block;height:8px;position:relative}
.jgr .dtr i{position:absolute;top:0;height:8px;border-radius:99px}.jgr .dtr i.p{left:0;background:var(--ok)}.jgr .dtr i.m{right:0;background:var(--warn)}.jgr .dtr i.z{left:0;background:#a9a4bb}
.jgr .drow{grid-template-columns:62px 92px minmax(0,1fr) 50px}
.jgr .tl2{display:flex;flex-direction:column;gap:2px;margin-top:8px}
.jgr .tr2{display:flex;gap:8px;align-items:center;padding:6px 0;border-top:1px solid var(--line);min-width:0}.jgr .tr2>*{flex:none}.jgr .tr2>.bar{flex:1 1 20px;min-width:20px}.jgr .tr2>b.num{min-width:52px}
.jgr .tr2:first-child{border-top:0}.jgr .tr2 b.num{text-align:right}
.jgr .g4{display:grid;grid-template-columns:1fr 1fr;gap:8px}.jgr .g4 .in{padding:10px 12px;display:flex;flex-direction:column}
.jgr .sbw{display:flex;flex-direction:column;gap:7px}
/* 강의 */
.jgr .lgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}
.jgr .lcard{all:unset;display:flex;flex-direction:column;gap:8px;padding:14px;cursor:pointer;min-width:0;box-sizing:border-box}
.jgr .job.in,.jgr .sc.in,.jgr .lcard.in{background:var(--row);border:1px solid var(--line);border-radius:14px}
.jgr .lcard b{font-size:15px;word-break:keep-all}.jgr .lcard.done{opacity:.85}
.jgr .lcard .lgo2{margin-top:auto;font-size:12.5px;font-weight:750;color:var(--pri)}.jgr .lcard:hover{box-shadow:inset 0 0 0 1.5px var(--pri)}
.jgr .lr{max-width:860px;padding:20px 22px}
.jgr .lt{margin-top:14px;font-size:21px;line-height:30px}
.jgr .lb{margin-top:18px}.jgr .lb p{margin:6px 0 0;line-height:1.75;word-break:keep-all}
.jgr .lb ul{margin:8px 0 0;padding-left:20px;line-height:1.75;word-break:keep-all}
.jgr .ex{margin-top:8px;padding:10px 14px;border-radius:12px;background:var(--pill);font-size:13px;line-height:1.8}
.jgr .tip{margin-top:8px;padding:10px 14px;border-radius:12px;background:var(--goldb);color:#6b4d00;line-height:1.65;word-break:keep-all}
/* 얻는 곳 창 */
.jgr .dlg{position:fixed;inset:0;z-index:60;background:#14122080;display:flex;align-items:flex-start;justify-content:center;padding:60px 16px 30px;overflow:auto}
.jgr .dp{width:100%;max-width:600px;padding:18px;background:var(--row);-webkit-backdrop-filter:none;backdrop-filter:none}
.jgr .dp>.hrow{flex-wrap:nowrap;margin-bottom:10px}.jgr .dt{display:flex;flex-direction:column;min-width:0}.jgr .dt b{font-size:16px;font-weight:800}
.jgr .dp p{margin:6px 0;line-height:1.6;word-break:keep-all}
.jgr .xs{margin-top:8px;padding:10px 12px;border-radius:12px;background:var(--pill)}
.jgr .xs .xs{background:var(--row)}
.jgr .or{font-size:12px;font-weight:800;color:var(--sub);margin-bottom:6px}
.jgr .xh{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.jgr .xh b{word-break:keep-all}
.jgr .np{font-size:12.5px;margin-top:4px;word-break:keep-all}
.jgr .xc{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:6px}
.jgr .cr{display:flex;align-items:center;gap:8px;min-width:0}.jgr .cr .nm{flex:0 1 auto}
.jgr .sub{margin:6px 0 0 14px;padding-left:10px;border-left:2px solid var(--line)}
.jgr .sub summary{cursor:pointer;font-size:12px;font-weight:700;color:var(--pri);list-style-position:inside}
.jgr .nx{margin:2px 0 0 32px}
/* 알약 · 단추 글씨 가운데 맞춤 (CLAUDE.md): 줄 높이 = 높이로 두고 padding-top 으로 조금 내림 · 앞의 line-height:1 을 이기게 선택자를 두 번
   이 화면 글씨(Pretendard 11.5~13.5px 굵게)는 잉크 측정(배율 80 · 90 · 100 · 125%)으로 0.4px(번호 점 0.25px) 이 한글 · 숫자 모두 위아래 차이가 가장 작았음 (1.5px 은 한글이 1.5px 아래로, 0 은 숫자가 1.5px 위로) */
.jgr .pl.pl,.jgr .tl.tl{line-height:22px;padding-top:0;padding-bottom:0}.jgr .pl.mp.mp{padding-top:1.5px}.jgr .dot.dot{line-height:22px;padding-top:.25px;padding-bottom:0}
.jgr .bt.bt{line-height:30px;padding-top:0;padding-bottom:0}.jgr .pb.pb{line-height:32px;padding-top:1.5px;padding-bottom:0}@media(min-resolution:1.9dppx){.jgr .pb.pb{padding-top:.25px}}
.jgr .seg.seg button{line-height:34px;padding-top:0;padding-bottom:0}.jgr .seg.sm.sm button{line-height:26px;padding-top:1px}
.jgr .ck.ck,.jgr .toast .ub.ub{line-height:28px;padding-top:.4px;padding-bottom:0}
/* 세트 묶음 고르기 (BiS · 진행용 · 절 · 파생 던전) · 절 이름 칩 · 동기화 안내 */
.jgr .gbar{display:flex;flex-direction:column;gap:8px;margin:4px 0 12px;min-width:0}
.jgr .tb .gbar{margin:0;flex:1 1 100%}
.jgr .gseg{flex-wrap:nowrap}
.jgr .seg button .cn,.jgr .ck .cn{font-size:10.5px;font-weight:700;opacity:.6;margin:0 0 0 5px}
.jgr .seg.sm.sm button .cn{margin-top:0}
.jgr .uchips{display:flex;flex-wrap:wrap;gap:4px;min-width:0}
.jgr .uchips .ck.z:not(.on){opacity:.62;box-shadow:inset 0 0 0 1px var(--line)}
.jgr .cxn{margin:0;display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;line-height:20px}
/* 내 장비 벌 줄 · 계단 띠 · 무기 거르개 · 얻는 곳 구성 막대 */
.jgr .myb{display:flex;flex-wrap:wrap;align-items:center;gap:6px 6px;margin:0 0 12px;min-width:0}
.jgr .myb .ck .cn{margin-left:5px}
.jgr .nmw{display:inline-flex;align-items:center;gap:6px;flex:0 1 200px;min-width:0}.jgr .nmi{flex:1 1 150px;width:150px;height:28px;border-radius:999px;font-size:12.5px;font-weight:650;padding:0 12px}
.jgr .bt.sm{height:28px;font-size:12px;padding:0 11px}.jgr .bt.sm.bt{line-height:28px;padding-top:1px}
.jgr .tdt{margin:-4px 0 12px}.jgr .tdt summary{cursor:pointer;font-size:12.5px;font-weight:750;color:var(--pri);line-height:22px}
.jgr .tbd{display:flex;flex-direction:column;gap:6px;margin:8px 0}
.jgr .trw{display:grid;grid-template-columns:34px minmax(40px,1fr) 66px 58px;gap:8px;align-items:center;font-size:12.5px}
.jgr .trw .num{text-align:right}
.jgr .tb2{display:block;height:8px;border-radius:99px;background:#eceaf3;overflow:hidden;position:relative}
.jgr .tb2 i{display:block;height:100%;border-radius:99px;opacity:.85}
.jgr .tb2 i.b-crt{background:var(--c-crt)}.jgr .tb2 i.b-dh{background:var(--c-dh)}.jgr .tb2 i.b-det{background:var(--c-det)}.jgr .tb2 i.b-sks,.jgr .tb2 i.b-sps{background:var(--c-sks)}.jgr .tb2 i.b-ten{background:var(--c-ten)}.jgr .tb2 i.b-pie{background:var(--c-pie)}
.jgr .wfr{display:flex;align-items:center;gap:8px;margin:-4px 0 12px;flex-wrap:wrap}
.jgr .mix{display:flex;flex-direction:column;gap:4px;min-width:0}
.jgr .mb{display:flex;gap:2px;height:7px;border-radius:99px;overflow:hidden}
.jgr .mb i{display:block;height:100%;min-width:4px}
.jgr .m-sv4{background:#8a5a00}.jgr .m-sv3{background:#b98200}.jgr .m-sv2{background:#dca72e}.jgr .m-sv1{background:#efcd78}
.jgr .m-tm{background:#2a7fd4}.jgr .m-ta{background:#7db5ea}.jgr .m-cr{background:#16a36a}.jgr .m-rl{background:#6d4fe0}.jgr .m-ul{background:#d63c72}.jgr .m-ex{background:#9a8fc4}.jgr .m-etc{background:#b9b4c8}.jgr .m-ax{background:repeating-linear-gradient(135deg,#8fa3b8 0 3px,#c3cfdb 3px 6px)}
.jgr .ml{overflow:hidden;text-overflow:ellipsis}
.jgr .sc .r3 .rv .k{font-size:11px}
.jgr .pl.mq{background:none;color:var(--sub);box-shadow:inset 0 0 0 1px var(--line);font-weight:600}
.jgr .pl.mx{background:var(--row);box-shadow:inset 0 0 0 1.5px currentColor}
/* 업그레이드 길 */
.jgr .upg{display:flex;flex-direction:column;margin-top:10px;padding:4px 12px}
.jgr .upr{display:grid;grid-template-columns:22px 74px minmax(0,150px) minmax(30px,1fr) 64px 70px;gap:8px;align-items:center;padding:7px 0;border-top:1px solid var(--line);font-size:12.5px}
.jgr .upr:first-child{border-top:0}.jgr .upr b.num,.jgr .upr .num.sm{text-align:right}
/* 계산표 비교 칩 · 이름 */
.jgr .csel{width:auto;max-width:240px;height:28px;border-radius:999px;font-size:12.5px}
.jgr .cfull{align-self:center}
.jgr .ck.myc:not(.on){box-shadow:inset 0 0 0 1.5px var(--sea)}
.jgr .gt .cc .il{font-size:11px;color:var(--sub);font-weight:700;margin-right:2px}
/* ===== 새 구조: 탭 사이 간격 · 직업 아이콘 줄 ===== */
.jgr .bd>*+*{margin-top:12px}
.jgr .jbw{padding:10px 14px}
.jgr .jbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;min-width:0}
.jgr .jgp{display:flex;align-items:center;gap:6px;flex:none}
.jgr .jgp>.k{font-size:11px}
.jgr .jrow{display:flex;gap:4px}
.jgr .jb{all:unset;position:relative;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:38px;height:38px;border-radius:50%;cursor:pointer;background:var(--row);box-shadow:inset 0 0 0 1px var(--line);flex:none}
.jgr .jb img{width:30px;height:30px;display:block}
.jgr .jb:hover{box-shadow:inset 0 0 0 1.5px #cfc6f0}
.jgr .jb.on{background:var(--prib);box-shadow:0 0 0 2.5px var(--pri)}
.jgr .jb.z img{opacity:.35;filter:grayscale(1)}
.jgr .jb .jc{position:absolute;top:-5px;right:-6px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:18px;height:18px;line-height:18px;padding:0 4px;border-radius:999px;background:var(--ink);color:#fff;font-size:10px;font-weight:800;font-style:normal;font-variant-numeric:tabular-nums;box-shadow:0 0 0 2px var(--row)}
.jgr .jb.on .jc{background:var(--pri)}
.jgr .jnm{display:inline-flex;flex-direction:column;align-items:flex-end;margin-left:auto;line-height:18px}.jgr .jnm b{font-size:15px;font-weight:850}
/* BiS: 콘텐츠 고르기 */
.jgr .ugs{display:flex;flex-direction:column;gap:10px;margin:12px 0 14px}
.jgr .ugp{display:grid;grid-template-columns:62px minmax(0,1fr);gap:8px;align-items:start}
.jgr .ugp>.k{padding-top:11px}
.jgr .ugr{display:grid;grid-template-columns:repeat(auto-fill,minmax(204px,1fr));gap:8px}
.jgr .g-var .ugr{grid-template-columns:repeat(auto-fill,minmax(262px,1fr))}
.jgr .ub2{all:unset;display:flex;flex-direction:column;gap:2px;padding:9px 12px 10px;border-radius:14px;background:var(--row);border:1px solid var(--line);cursor:pointer;min-width:0;box-sizing:border-box}
.jgr .ub2 b{font-size:13.5px;font-weight:800;line-height:20px}
.jgr .ub2 .pl{align-self:flex-start;margin-top:5px}
.jgr .ub2:hover{border-color:#cfc6f0}
.jgr .ub2.on{border-color:var(--pri);box-shadow:inset 0 0 0 1px var(--pri);background:var(--prib)}
.jgr .ub2.t-ult b::before{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--c-dh);margin-right:6px;vertical-align:1px}
.jgr .jbw2{padding-top:12px;border-top:1px solid var(--line)}
.jgr .bdet>.hrow{margin-bottom:10px;flex-wrap:nowrap}.jgr .bdet>.hrow .h3{min-width:0;flex:0 1 auto}
/* 장비창 틀 (왼쪽 무기 · 머리 · 몸통 · 손 · 다리 · 발 / 가운데 능력치 / 오른쪽 방패 · 귀걸이 · 목걸이 · 팔찌 · 반지 둘) */
.jgr .arm{display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,340px) minmax(0,1fr);gap:10px;align-items:start}
.jgr .acol{display:grid;grid-auto-rows:minmax(0,1fr);gap:8px;min-width:0}
.jgr .asl{display:flex;flex-direction:column;gap:7px;padding:9px 10px;min-width:0}
.jgr .ah{display:flex;align-items:center;gap:9px;min-width:0}
.jgr .at{display:flex;flex-direction:column;gap:3px;min-width:0;flex:1}
.jgr .at>.k{line-height:16px}.jgr .at b.nm{font-size:13px;font-weight:750;line-height:18px}
.jgr .ab2{display:flex;align-items:center;gap:4px;flex-wrap:wrap;min-width:0}
.jgr .asl .tob{line-height:16px}
.jgr .rt .ah{flex-direction:row-reverse;text-align:right}.jgr .rt .at{align-items:flex-end}.jgr .rt .ab2,.jgr .rt>.mats{justify-content:flex-end}.jgr .rt .tob{text-align:right}
.jgr .asl.none{opacity:.62;border-style:dashed;background:transparent}
.jgr .ahero{padding:14px;display:flex;flex-direction:column;gap:12px;min-width:0;background:linear-gradient(180deg,var(--row) 30%,var(--prib))}
.jgr .ahero .g4 .in{padding:9px 11px;display:flex;flex-direction:column;min-width:0}
.jgr .ms2{gap:4px 8px}.jgr .ms2 b{margin-right:6px}
.jgr .fr2{display:grid;grid-template-columns:34px minmax(0,1fr);gap:8px;align-items:center}
.jgr .tgs{display:flex;align-items:center;flex-wrap:wrap;gap:6px}.jgr .tgs b{font-size:17px;font-weight:850;margin-right:4px}
.jgr .ahero .tdt{margin:0}.jgr .ahero p.waste{margin:0}
.jgr .tdo{margin-top:12px;padding:12px 14px}
.jgr .tdg{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(330px,100%),1fr));gap:4px 28px}
.jgr .tbx>.tb{margin-top:2px}
/* 비교: 고르기 · 결론 띠 · 줄다리기 · 거울 장비창 */
.jgr .cpk{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:10px;align-items:center;margin:12px 0 10px}
.jgr .cpa{display:flex;align-items:center;gap:8px;min-width:0}.jgr .cpa .isel{flex:1}
.jgr .vd{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px 16px;padding:14px 18px;border-radius:16px;background:var(--ink);color:#fff;margin-top:6px}
.jgr .vd .vl{display:flex;align-items:baseline;gap:6px 10px;flex-wrap:wrap;min-width:0;word-break:keep-all}.jgr .vd .vk{font-weight:700;white-space:nowrap}
.jgr .vd .vbig{font-size:30px;line-height:34px;font-weight:900;letter-spacing:-.5px;white-space:nowrap}
.jgr .vd .vbig.up{color:#7ee2a8}.jgr .vd .vbig.dn{color:#ffab8a}.jgr .vd .mut{color:#c9c5e8}
.jgr .vd .vr{display:flex;gap:6px;flex-wrap:wrap}
.jgr .vg{display:grid;grid-template-columns:minmax(250px,320px) minmax(0,1fr);gap:22px;margin-top:14px;align-items:start}
.jgr .vnum{display:flex;flex-direction:column}.jgr .vn{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:6px 2px;border-bottom:1px solid var(--line);font-size:13px}.jgr .vn:last-child{border-bottom:0}
.jgr .tug{display:flex;flex-direction:column;gap:7px}
.jgr .tgh,.jgr .tgr{display:grid;grid-template-columns:72px minmax(0,1fr) minmax(0,1fr) 60px;gap:0 2px;align-items:center;font-size:12.5px}
.jgr .tgh .r,.jgr .tgr b{text-align:right}.jgr .tgh>span:nth-child(2){text-align:left}
.jgr .tl3,.jgr .tr3{display:flex;height:10px;background:#eceaf3;overflow:hidden}.jgr .tl3{justify-content:flex-end;border-radius:99px 0 0 99px}.jgr .tr3{border-radius:0 99px 99px 0;box-shadow:inset 1px 0 0 var(--sub)}
.jgr .tug i{display:block;height:100%}.jgr .tug i.p{background:var(--ok)}.jgr .tug i.m{background:var(--warn)}.jgr .tug i.z{background:#a9a4bb}
.jgr .mrh,.jgr .mrw{display:grid;grid-template-columns:minmax(0,1fr) 136px minmax(0,1fr);gap:8px;align-items:stretch}
.jgr .mrh{margin:12px 0 6px;padding:0 4px}.jgr .mrh .k{display:flex;align-items:center;gap:6px;min-width:0}.jgr .mrh .c{justify-content:center}.jgr .mrh .r{justify-content:flex-end}
.jgr .mir{display:flex;flex-direction:column;gap:6px}
.jgr .mc2{display:flex;align-items:center;gap:9px;padding:8px 10px;min-width:0}
.jgr .mc2.b{flex-direction:row-reverse;text-align:right}.jgr .mc2.b .mats{justify-content:flex-end}
.jgr .mt2{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}.jgr .mt2 .nm{font-size:12.5px;font-weight:700;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;word-break:keep-all}
.jgr .spn{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;text-align:center;min-width:0}.jgr .spn>b.nw{font-size:13px;font-weight:800}.jgr .spn .sg{font-size:14px;font-weight:850}
.jgr .mrw.s-s{opacity:.55}.jgr .mrw.s-d .mc2.b{box-shadow:inset 0 0 0 1.5px var(--warn)}.jgr .mrw.s-m .mc2.b{box-shadow:inset 0 0 0 1.5px #e3b84f}
/* 강의: 반 지도 · 반 묶음 */
.jgr .lmap{display:flex;align-items:center;gap:8px;margin:2px 0 4px;flex-wrap:wrap}
.jgr .lstep{all:unset;display:flex;align-items:center;gap:10px;padding:10px 14px;cursor:pointer;flex:1 1 230px;min-width:0;box-sizing:border-box}
.jgr .lstep:hover{border-color:#cfc6f0}.jgr .lstep .le{font-size:20px;line-height:1}
.jgr .lt2{display:flex;flex-direction:column;min-width:0;flex:1}.jgr .lt2 b{font-size:14px}
.jgr .lpg{display:block;width:56px;height:6px;border-radius:99px;background:#eceaf3;overflow:hidden;flex:none}.jgr .lpg i{display:block;height:100%;border-radius:99px;background:var(--ok)}
.jgr .la{font-style:normal;color:var(--sub);font-weight:800}
.jgr .lvs{padding:14px;border-radius:18px;border:1px solid var(--line);background:var(--th);margin-top:12px}
.jgr .lvs.lv-ok{background:linear-gradient(180deg,var(--okb),var(--th) 140px)}.jgr .lvs.lv-sea{background:linear-gradient(180deg,var(--seab),var(--th) 140px)}.jgr .lvs.lv-gold{background:linear-gradient(180deg,var(--goldb),var(--th) 140px)}
.jgr .lvh .h3{font-size:16px}.jgr .lvd{margin:4px 0 12px;line-height:20px;word-break:keep-all}
@media (max-width:1180px){.jgr .main{grid-template-columns:minmax(0,1fr)}
.jgr .arm{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.jgr .arm>.ahero{grid-column:1/-1;order:-1}.jgr .vg{grid-template-columns:minmax(0,1fr)}}
/* 표가 칸보다 넓을 때(비교 세트가 많을 때) 스크립트가 붙이는 단계: tight = 칸 좁히기, cards = 줄마다 카드 */
.jgr .main.tight .gt .mats{flex-wrap:wrap;row-gap:4px;max-width:164px}.jgr .main.tight .gt .msel{max-width:80px;padding:1px 7px 0;font-size:11px}.jgr .main.tight .gt .itc{min-width:240px}
.jgr .main.tight .gt .cch,.jgr .main.tight .gt .cc{max-width:160px}.jgr .main.tight .gt .cc .nm,.jgr .main.tight .gt .cc .mut,.jgr .main.tight .gt .cch .nm{max-width:146px}.jgr .main.tight .gt th,.jgr .main.tight .gt td{padding:7px 6px}
${TCARD('.jgr .main.cards')}
@media (max-width:860px){
${TCARD('.jgr')}
.jgr .rsel,.jgr .lsel{width:100%}
}
@media (max-width:720px){.jgr .arm{grid-template-columns:minmax(0,1fr)}.jgr .rt .ah{flex-direction:row;text-align:left}.jgr .rt .at{align-items:flex-start}.jgr .rt .ab2,.jgr .rt>.mats{justify-content:flex-start}.jgr .rt .tob{text-align:left}
.jgr .cpk{grid-template-columns:minmax(0,1fr)}.jgr .cpk>.bt{justify-self:start}
.jgr .mrh{display:none}.jgr .mrw{grid-template-columns:minmax(0,1fr);gap:4px}.jgr .mrw+.mrw{margin-top:6px}.jgr .mrw .spn{grid-column:1/-1;grid-row:1;flex-direction:row;justify-content:flex-start;gap:6px;padding:2px 2px 0}
.jgr .mc2.b{flex-direction:row;text-align:left}.jgr .mc2.b .mats{justify-content:flex-start}.jgr .mc2{padding:7px 8px;gap:7px;align-items:center}
.jgr .mc2.a::before{content:'A';font-size:11px;font-weight:800;color:var(--sub);flex:none}.jgr .mc2.b::before{content:'B';font-size:11px;font-weight:800;color:var(--pri);flex:none}
.jgr .jnm{margin-left:0;align-items:flex-start;flex-basis:100%}.jgr .ugp{grid-template-columns:minmax(0,1fr);gap:4px}.jgr .ugp>.k{padding-top:0}
.jgr .lsel{width:100%}.jgr .tgh,.jgr .tgr{grid-template-columns:58px minmax(0,1fr) minmax(0,1fr) 50px}
.jgr .arm .asl.none{display:none}.jgr .bdet>.hrow{flex-wrap:wrap}.jgr .bdet>.hrow .h3{flex:1 1 100%}
.jgr .ugr,.jgr .g-var .ugr{grid-template-columns:minmax(0,1fr)}.jgr .ub2{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:0 8px;padding:7px 10px 8px}.jgr .ub2 b{grid-column:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jgr .ub2 .pl{grid-column:2;grid-row:1/3;margin-top:0;align-self:center}.jgr .ub2>.mut{grid-column:1}}
@media (max-width:560px){.jgr .tbx{padding:12px}.jgr .pad{padding:14px}.jgr .jobs{grid-template-columns:repeat(2,minmax(0,1fr))}.jgr .job{padding:7px 8px 7px 7px;gap:7px}.jgr .job .k{display:none}
.jgr .ir{flex-direction:column}.jgr .ir .pb{align-self:flex-start}
.jgr .scs,.jgr .tds,.jgr .lgrid{grid-template-columns:1fr}.jgr .sc .r1{flex-wrap:wrap;row-gap:6px}.jgr .sc .r1 b{flex:1 0 100%;font-size:13.5px}.jgr .g2{gap:10px}.jgr .big{font-size:19px}
.jgr .lr{padding:16px}.jgr .drow{grid-template-columns:56px 84px minmax(0,1fr) 46px;gap:6px}
.jgr .upr{grid-template-columns:22px auto minmax(30px,1fr) 58px;gap:6px}.jgr .upr .nm,.jgr .upr .num.sm{display:none}
.jgr .nmw{flex:1 1 100%}}
@media (prefers-color-scheme:dark){
:root:not([data-theme="light"]) .jgr-host{background:radial-gradient(60% 50% at 0% 0%,#231d3a,transparent 70%),radial-gradient(50% 50% at 100% 10%,#16233a,transparent 70%),#15141b!important}
:root:not([data-theme="light"]) .jgr{--ink:#eceaf3;--sub:#a09cb0;--line:#34313f;--card:#1f1d28d8;--row:#1d1b26;--okb:#173a28;--okt:#6fd3a0;--warn:#f08a5d;--warnb:#3d2419;--seab:#16283d;--sea2:#8cc2f5;--goldb:#3a3016;--gold:#ffd56b;--prib:#2b2450;--pill:#2a2734;--pillt:#c9c5d8;--bd:#34313f;--th:#23212d;--dfb:#2a1f1c;--c-crt:#f0b93a;--c-dh:#f07aa3;--c-det:#a993ff;--c-sks:#6fb3f2;--c-sps:#6fb3f2;--c-ten:#55cf95;--c-pie:#4fd0d0}
:root:not([data-theme="light"]) .jgr .pl.pri{color:#b9a9ff}
:root:not([data-theme="light"]) .jgr .seg{background:#1f1d2880}
:root:not([data-theme="light"]) .jgr .seg button.on,:root:not([data-theme="light"]) .jgr .pb,:root:not([data-theme="light"]) .jgr .ck.on{background:#eceaf3;color:#15141b}
:root:not([data-theme="light"]) .jgr .toast{background:#eceaf3;color:#15141b}
:root:not([data-theme="light"]) .jgr .toast .ub{background:#15141b1f}:root:not([data-theme="light"]) .jgr .toast .ub:hover{background:#15141b33}
:root:not([data-theme="light"]) .jgr .bar,:root:not([data-theme="light"]) .jgr .tb2{background:#2a2734}
:root:not([data-theme="light"]) .jgr .tip{color:#f0d79a}
:root:not([data-theme="light"]) .jgr .tl{color:#b9a9ff}
:root:not([data-theme="light"]) .jgr .isel{background-color:#1d1b26}
:root:not([data-theme="light"]) .jgr .dlg{background:#000a}}
`;
  let cssEl = null;
  // 계산표가 칸보다 넓으면(가로로 밀리면) ① 칸 좁히기 + 마테리아 두 줄(tight) → ② 오른쪽 칸을 표 아래로(wide) → ③ 그래도 넓으면 줄마다 카드
  function fit() {
    const m = root && root.querySelector('.jgr .main'); if (!m) return;
    const w0 = m.dataset.w === '1';
    m.classList.remove('tight', 'cards'); m.classList.toggle('wide', w0);
    const tw = m.querySelector('.tw'); if (!tw || getComputedStyle(tw).overflowX === 'visible') return;
    const over = () => tw.scrollWidth > tw.clientWidth + 1;
    if (!over()) return;
    m.classList.add('tight'); if (!over()) return;
    if (!w0) { m.classList.add('wide'); if (!over()) return; }
    m.classList.remove('tight'); m.classList.add('cards');
  }
  let fitT = 0; const onResize = () => { clearTimeout(fitT); fitT = setTimeout(fit, 80); };
  function mount(el) {
    host = el; S = load();
    if (!cssEl) { cssEl = document.createElement('style'); cssEl.id = 'jgr-css'; cssEl.textContent = CSS; document.head.appendChild(cssEl); }
    if (el.classList) el.classList.add('jgr-host');
    el.innerHTML = '<div class="jb-in jgr-root"></div>'; root = el.firstChild;
    window.addEventListener('resize', onResize); window.addEventListener('hashchange', onHash);
    if (!tw) { tw = document.createElement('div'); tw.className = 'jgr jgr-tw'; tw.innerHTML = '<div class="toast" role="status"></div>'; tw.addEventListener('click', ev => { if (ev.target.closest('[data-a="undo"]')) doUndo(); }); }
    if (!tw.isConnected) document.body.appendChild(tw);
    root.addEventListener('click', onClick); root.addEventListener('change', onChange); root.addEventListener('keydown', onKey); root.addEventListener('mousedown', onBg);
    draw();
    data().then(() => { draw(); pull(); checkHash(); openAt(); }).catch(e => { root.innerHTML = `<div class="jgr"><div class="card emp">${esc(e.message)} — 새로고침 해 주세요.</div></div>`; });
  }
  function onHash() { if (K && root) checkHash(); }
  // 통합검색 등에서 바로 올 때 (약속: hub.js 의 JamHub.open)
  // 직업 가이드(guide) 안쪽은 job.js 가 이어서 엶
  function openAt() {
    const o = window.JamOpenAt; if (!o || o.k !== 'gear' || !root || !root.isConnected || !K) return; const t = o.tab || 'guide';
    if (t === 'macro') { if (o.job && K.J[o.job]) S.job = o.job; if (S.tab !== 'macro') { S.tab = t; save(); draw(); } return; } // 어느 직업 줄인지는 book-macro.js 가 이어서 엶
    if (t !== 'guide') window.JamOpenAt = null; else if (S.tab === 'guide' && root.querySelector('.jjb-host')) return; // 이미 가이드면 job.js 가 받음
    S.tab = t; if (o.job && K.J[o.job]) S.job = o.job; if (t === 'lect') lecOpen = 0; save(); draw();
  }
  addEventListener('jam:openat', openAt);
  function unmount() { mcEnd(); window.removeEventListener('resize', onResize); window.removeEventListener('hashchange', onHash); clearTimeout(fitT); if (saveT) { clearTimeout(saveT); push(); } clearTimeout(toastT); if (tw) { tw.remove(); const el = tw.querySelector('.toast'); if (el) el.classList.remove('on', 'act'); } undoF = null; dlgId = 0; lecClose(1); host = null; root = null; }
  window.JamGear = { mount, unmount, open: mount, hide: unmount, calc: () => K };
})();
