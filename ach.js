/* ach.js — 🏆 업적 백과 (입구 단축바 7번)
 *
 * 모든 업적을 항목별로 · 내가 한 것 체크(이 브라우저 + 로그인하면 내 계정 · 권한 ach.sync) · 이용자 달성 비율 · 태그 검색(이름에 없어도 찾기)
 * · 단계 업적 묶음 · 어디서 하는지(사이트 안 도우미로 바로 가기) · 다음 목표 추천
 * 데이터: data/ach.json (tools/ach-build.js 로 만듦 · 이름은 한섭 게임 데이터)
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const LS = 'jamkeon.ach', LSF = 'jamkeon.ach.fav', LSO = 'jamkeon.ach.opt', LSS = 'jamkeon.ach.sum', LST = 'jamkeon.ach.t', LSM = 'jamkeon.ach.sync';
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  /* ---------- 태그 (이름·설명·항목·보상에서 자동으로) ---------- */
  const TAGS = [
    ['먼바다', /먼바다|원양|선상|환해류|해류/],
    ['낚시', /낚|물고기|어부|터주|어종|어장/],
    ['보물지도', /보물|아쿠아폴리스|우즈네어|보물고|지하 수로/],
    ['채집', /채집|광부|원예가|채굴|벌채/],
    ['제작', /제작|목수|대장장이|갑주제작|보석공예|가죽공예|재봉|연금술|요리사|명품/],
    ['마물', /마물|토벌수첩|사냥 수첩/],
    ['돌발', /돌발/],
    ['딥던전', /망자의 궁전|천궁탑|오르쿠스|딥 ?던전|에우레카 오르소스|필멸의 길/],
    ['특수 필드', /에우레카|보즈야|자트고|남부 보즈야|오미크론|초승달|크레센트|특수 필드/],
    ['골드 소서', /골드 소서|트리플 트라이어드|초코보 경주|로드 오브 버민|미니 ?게임|MGP|점프 펀치|사보텐더|잭팟|패션 체크|마작/],
    ['트리플 트라이어드', /트리플 트라이어드|카드/],
    ['하우징', /하우스|주택|정원|개인실|가구|부대 주택/],
    ['우호부족', /우호부족/],
    ['PvP', /PvP|전장|투기장|크리스탈라인 컨플릭트|크리스탈 컨플릭트|더 피스트|프론트라인|경쟁의 날개|대인전|라이벌 윙즈/],
    ['청마도사', /청마도사|청마법|가면무투회/],
    ['고대무기', /고대 무기|조디악|아니마|에우레카 웨폰|레지스탕스 웨폰|맨더빌|팬텀 웨폰|하늘강철|모웬|우주 도구/],
    ['절', /(^|[\s'「"])절 [가-힣]/],
    ['극', /(^|[\s'「"])극 [가-힣]/],
    ['레이드', /레이드|대미궁|기공성|차원의 틈새|에덴|판데모니움|아르카디아|연합|크리스탈 타워|리턴 투 이발리스|요르하/],
    ['토벌전', /토벌전/],
    ['던전', /던전/],
    ['총사령부', /총사령부|흑와단|쌍사당|불멸대|군표|소대/],
    ['탐험수첩', /탐험수첩/],
    ['초코보', /초코보/],
    ['메인 퀘스트', /메인 퀘스트|주요 퀘스트|메인 스토리/],
    ['잡 퀘스트', /잡 퀘스트|역할 퀘스트|직업 퀘스트/],
    ['레벨', /레벨 \d+/],
    ['영식', /\(영웅\)/],
    ['무인도', /무인도/],
    ['변형 던전', /변형 던전|변이 던전/],
    ['무작위 임무', /무작위 임무/],
    ['우주 개척', /우주 도구|우주 개척|코스모/],
    ['부흥', /부흥|재건/]
  ];
  const RWT = { m: '탈것', p: '꼬마 친구', t: '칭호', o: '오케스트리온', c: '카드', e: '장비', b: '초코보 갑주', i: '아이템' };
  const RWI = { m: '🐎', p: '🐣', t: '🎖️', o: '🎵', c: '🃏', e: '🛡️', b: '🐤', i: '🎁' };
  // 검색어 → 태그 (줄임말 · 다른 이름)
  // 검색어 → 태그 또는 원래 이름 (줄임말 · 다른 이름 · 띄어쓰기 없이 쳐도 됨)
  const SYN0 = {
    '골드 소서': '골드소서 골소 소서 mgp 엠지피 골드',
    '패션 체크': '패체 패션체크 패션',
    '초코보 경주': '초경 초코경주 초코보레이스 경주',
    '트리플 트라이어드': 'tt 트트 트리플 카드',
    '낚시': '물고기 어부 터주 터주왕 대물 고기',
    '먼바다': '원양 원양어선 환해류 해류 오션 배낚시',
    '탈것': '마운트 탈것 탈 것',
    '꼬마 친구': '미니언 꼬친 펫 꼬마',
    '칭호': '타이틀 호칭',
    '보물지도': '보물 지도 보물찾기',
    '딥던전': '딥던 망궁 망자의궁전 천궁탑 오르쿠스 죽궁 필멸',
    '하우징': '하우스 집 주택 정원 부대집',
    'PvP': 'pvp 전장 대인전 피스트 프라인 프론트 프론트라인 라이벌윙즈',
    '크리스탈라인 컨플릭트': '크컨 크리컨 cc 크리스탈컨플릭트',
    '청마도사': '청마 청마법 블루',
    '고대무기': '유물 고무 조디악 아니마 렐릭',
    '돌발': '특돌 fate 페이트',
    '기간 한정': '이벤트 시즌 기간한정 시즌이벤트',
    '극': '극만신 만신 익스트림',
    '절': '절만신 울티 얼티밋',
    '영식': '영식 영웅 사베지 savage',
    '마물': '마물런 헌팅 사냥 토벌수첩 사냥수첩 마물사냥',
    '총사령부': '총사 gc 군표 소대',
    '채집': '채광 벌목 채집가 개더러',
    '제작': '크래프터 제작자 명품',
    '오케스트리온': '악보 오케',
    '메인 퀘스트': '메퀘 메인 메인스토리',
    '잡 퀘스트': '잡퀘 직업퀘 역할퀘',
    '특수 필드': '특필 에우레카 보즈야 자트고 오미크론 초승달',
    '탐험수첩': '탐수 탐험',
    '우호부족': '우부 우호 비스트',
    '무인도': '섬 아일랜드 무인도개척',
    '변형 던전': '변던 변형던전',
    '무작위 임무': '룰렛 무작위',
    '우주 개척': '우주 코스모 우주탐사 코스믹',
    '부흥': '재건 도마부흥 이슈가르드부흥',
    '나이트': '나잇 검술사', '전사': '도끼술사', '몽크': '격투사', '닌자': '쌍검사', '암흑기사': '암기 다크나이트', '건브레이커': '건브', '백마도사': '백마 환술사', '점성술사': '점성 점술', '용기사': '용기 용딱',
    '사무라이': '사무', '음유시인': '음유 바드 궁술사', '흑마도사': '흑마 주술사', '소환사': '소환 서머너 비술사', '학자': '학잣', '적마도사': '적마', '픽토맨서': '픽토', '기공사': '기공',
    '무도가': '무도 댄서', '연금술사': '연금', '대장장이': '대장', '갑주제작사': '갑주', '보석공예가': '보석', '가죽공예가': '가죽'
  };
  const NS = x => String(x).toLowerCase().replace(/\s+/g, '');
  // 직업 → 같이 찾을 이름 (기본 클래스 · 게임에 적힌 다른 이름)
  const ALT = { 나이트: ['검술사'], 전사: ['도끼술사'], 몽크: ['격투사'], 용기사: ['창술사'], 음유시인: ['궁술사'], 닌자: ['쌍검사'], 백마도사: ['환술사'], 흑마도사: ['주술사', '검은 마도사'], 소환사: ['비술사'], 학자: ['비술사'] };
  const SYN = {};
  for (const [to, al] of Object.entries(SYN0)) { SYN[NS(to)] = to; for (const w of al.split(' ')) SYN[NS(w)] = SYN[NS(w)] || to; }

  let D = null, root = null, host = null, loading = null;
  let DONE = new Set(rd(LS, [])), FAV = new Set(rd(LSF, []));
  const S = Object.assign({ view: 'ach', q: '', cat: 'all', undone: false, sort: 'def', rw: '', near: false, noS: false, noL: true }, rd(LSO, {}));
  S.q = '';
  let LIST = [], shown = 0, IO = null;

  function load() {
    return loading || (loading = fetch('./data/ach.json?v=' + VER).then(r => { if (!r.ok) throw new Error('업적 데이터를 못 받았어요'); return r.json(); }).then(prep));
  }
  function prep(raw) {
    const C = raw.C.map(([n, k], i) => ({ i, n, k, kn: raw.K[k] }));
    const A = raw.A.map(a => ({ id: a[0], c: a[1], n: a[2], d: a[3], p: a[4], pct: a[5] < 0 ? null : a[5] / 10, ic: a[6], rw: a[7], rn: a[8], ri: a[9], L: a[10].includes('L'), S: a[10].includes('S') }));
    // 「지금 못 얻는 것」: 게임 데이터의 제6성력(L) + 끝난 대회 · 없어진 콘텐츠 · 지난 시즌 순위 (gone 참고)
    const lastS = Math.max(0, ...A.map(ccSeason));
    for (const a of A) if (!a.L && gone(a, lastS)) a.L = true;
    const R = (window.JAM_RAIDS || []).slice().sort((x, y) => y.name.length - x.name.length);
    for (const a of A) {
      const dm = a.d.split(/\s*※/)[0], cat = C[a.c], txt = `${a.n} ${dm} ${cat.n}`; // ※ 단서 조항(「전사로 한 날은 빼요」 같은)은 검색·태그에서 뺌 // 큰 항목 이름(「제작 및 채집」)은 빼야 낚시 업적에 제작·채집 태그가 안 붙음
      a.cn = cat.n; a.kn = cat.kn; a.k = cat.k;
      const t = new Set([cat.n, cat.kn]);
      const roul = /^우리들의 /.test(a.n); // 「우리들의 ○○」: 무작위 임무 목록에 극·절이 적혀 있을 뿐이라 극·절 태그는 안 붙임
      for (const [tag, re] of TAGS) if (re.test(txt) && !(roul && (tag === '극' || tag === '절'))) t.add(tag);
      for (const ch of a.rw) t.add(RWT[ch]);
      if (a.S) t.add('기간 한정'); if (a.L) t.add('옛 업적');
      if (cat.n === '어부') t.add('낚시');
      if (cat.n === '광부' || cat.n === '원예가') t.add('채집');
      a.tags = [...t];
      a.raid = cat.kn === '전투' || cat.kn === '캐릭터' ? (R.find(r => r.name && (a.n.includes(r.name) || a.d.includes(r.name))) || null) : null;
      a.low = `${a.n} ${dm} ${a.rn} ${cat.n} ${cat.kn}`.toLowerCase(); a.lowN = NS(a.low); a.tagsN = a.tags.map(NS);
      // 단계 업적: 「…: 3단계」 「… 3단계」 · 「… III」 같은 묶음 (같은 항목 안)
      const m = /^(.*?)[\s:：]*(\d+)단계$/.exec(a.n) || /^(.*?)\s+(I{1,3}|IV|V|VI{0,3}|IX|X)$/.exec(a.n);
      if (m) { a.sk = a.c + '|' + m[1].trim(); a.st = /^\d+$/.test(m[2]) ? +m[2] : ROM[m[2]] || 0; }
    }
    const SER = new Map();
    for (const a of A) if (a.sk) { if (!SER.has(a.sk)) SER.set(a.sk, []); SER.get(a.sk).push(a); }
    for (const [k, l] of SER) { if (l.length < 2) { l.forEach(a => { a.sk = null; }); SER.delete(k); continue; } l.sort((x, y) => x.st - y.st); l.forEach(a => { a.ser = l; }); }
    D = { C, A, K: raw.K, byId: new Map(A.map(a => [a.id, a])) };
    saveSum();
    return D;
  }
  /* 지금은 못 얻는 업적 — 게임 데이터에 따로 표시가 없어서 이유별 규칙 + 번호 목록으로 거름
   * ① 한 번 열린 대회 · 콘테스트 결과 (FRC · CCRC · ○○ 챔피언십 2018 · 리미트 브레이커스 · 2025 가구 디자인 콘테스트)
   * ② 없어진 콘텐츠: 더 피스트 (6.1 에서 크리스탈라인 컨플릭트로 바뀜) — 크리스탈라인 · 전장 등과 같이 세는 업적은 지금도 얻으니 남김
   * ③ 지난 시즌 순위: 「크리스탈라인 컨플릭트 시즌 n」 순위는 자료의 가장 마지막 시즌(지금 진행 중일 수 있음)만 남김
   * GONE: 위 규칙과 같은 이유인데 글이 달라 규칙에 안 걸릴 때 번호로 넣는 곳 (지금은 규칙이 다 잡아서 대회 결과만 이중으로) */
  const GONE = new Set([2110, 2111, 2112, 2113, 2114, 2421, 2422, 2423, 3276, 3277, 3278, 3279, 3280, 3837, 3838, 3839, 3840, 3841, 3900]);
  const ccSeason = a => { const m = /크리스탈라인 컨플릭트 시즌 (\d+)에서/.exec(a.d); return m ? +m[1] : 0; };
  function gone(a, lastS) {
    const t = a.n + ' ' + a.d;
    if (GONE.has(a.id)) return true;
    if (/FRC ?\d{4}|CCRC ?\d{4}|챔피언십 ?\d{4}|리미트 브레이커스 시즌|\d{4} [^'"]*콘테스트에서 입상/.test(t)) return true;
    if (/더 피스트/.test(a.d) && !/크리스탈라인|전장|경쟁의 날개|더 폴드/.test(a.d)) return true;
    const sn = ccSeason(a); return sn > 0 && sn < lastS;
  }
  const ROM = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10 };

  function saveSum() { if (!D) return; wr(LSS, summary()); }
  function summary() {
    if (!D) return rd(LSS, null);
    let done = 0; for (const a of D.A) if (DONE.has(a.id)) done++;
    return { done, total: D.A.length };
  }

  /* ---------- 어디서 (사이트 안 도우미로) ---------- */
  function where(a) {
    const t = a.tags;
    if (a.raid) return { t: `공략일지 · ${a.raid.name}`, b: [['📖 공략 보기', 'raid:' + a.raid.id]] };
    if (t.includes('먼바다')) return { t: '먼바다 낚시 · 한국 시간 홀수 정각 승선', b: [['🚢 먼바다 낚시 도우미', 'gath:ocean'], ['📖 낚시 도감', 'gath:log']] };
    if (t.includes('낚시')) return { t: '채집 도우미 · 낚시', b: [['🎣 낚시 도감', 'gath:log'], ['⏰ 시간제', 'gath:now']] };
    if (t.includes('보물지도')) return { t: '보물지도 · 상자 위치와 보상', b: [['🗺️ 보물지도 열기', 'tmap']] };
    if (t.includes('채집')) return { t: '채집 도우미 · 시간제 채집물', b: [['⏰ 채집 도우미', 'gath:now'], ['💎 크리스탈 루트', 'gath:crystal']] };
    if (a.kn === '제작 및 채집' || t.includes('제작')) return { t: '장터 · 제작 수익', b: [['💰 장터 열기', 'market']] };
    return { t: a.kn === a.cn ? a.kn : `${a.kn} › ${a.cn}`, b: [] };
  }
  function goTo(k) {
    const H = window.JamHub; if (!H) return;
    if (k.startsWith('raid:')) { const id = k.slice(5); H.show('notes'); setTimeout(() => { if (window.JamOpenRaid) window.JamOpenRaid(id); }, 150); return; }
    const [p, tab] = k.split(':');
    if (H.open) H.open(p, tab ? { tab } : null); else H.show(p);
  }

  /* ---------- 거르기 · 정렬 ---------- */
  function tokens() { return S.q.trim().toLowerCase().split(/\s+/).filter(Boolean); }
  function tagOf(tok) { const n = NS(tok), s = SYN[n]; if (s) return s; const t = TAGS.find(x => NS(x[0]) === n); if (t) return t[0]; const r = Object.entries(RWT).find(([, v]) => NS(v) === n); return r ? r[1] : null; }
  function hit(a, toks) {
    const tg = [];
    for (const tok of toks) {
      const tn = NS(tok), tag = tagOf(tok), byTag = tag && a.tags.includes(tag), one = tag && NS(tag).length < 2, byTxt = (!one && a.lowN.includes(tn)) || (tag && ((!one && a.lowN.includes(NS(tag))) || (ALT[tag] || []).some(x => a.lowN.includes(NS(x))))), byTagTxt = a.tagsN.some(x => x.includes(tn));
      if (!byTag && !byTxt && !byTagTxt) return null;
      if (byTag) tg.push(tag); else if (byTagTxt) tg.push(a.tags[a.tagsN.findIndex(x => x.includes(tn))]);
    }
    return tg;
  }
  const nearOk = a => a.ser && !DONE.has(a.id) && a.ser.indexOf(a) > 0 && DONE.has(a.ser[a.ser.indexOf(a) - 1].id);
  function filt(opt) {
    const o = Object.assign({}, S, opt || {}), toks = o.q === S.q ? tokens() : [];
    const out = [];
    for (const a of D.A) {
      if (o.noL && a.L && !DONE.has(a.id)) continue;
      if (o.cat === 'fav') { if (!FAV.has(a.id)) continue; }
      else if (o.cat !== 'all' && !toks.length) { if (o.cat[0] === 'k' ? a.k !== +o.cat.slice(1) : a.c !== +o.cat) continue; }
      if (o.undone && DONE.has(a.id)) continue;
      if (o.noS && a.S) continue;
      if (o.rw && ![...o.rw].some(ch => ch === 'i' ? /[poceib]/.test(a.rw) : a.rw.includes(ch))) continue; // 보상: 고른 것 중 하나라도 (여러 개)
      if (o.near && !nearOk(a)) continue;
      let tg = [];
      if (toks.length) { tg = hit(a, toks); if (!tg) continue; }
      out.push({ a, tg });
    }
    const P = x => x.a.pct == null ? -1 : x.a.pct;
    if (o.sort === 'easy') out.sort((x, y) => P(y) - P(x));
    if (o.sort === 'rare') out.sort((x, y) => (P(x) < 0 ? 999 : P(x)) - (P(y) < 0 ? 999 : P(y)));
    return out;
  }
  // 다음 목표: 한 단계만 남은 묶음 → 그 다음 이용자가 많이 깬(쉬운) 것
  function recommend() {
    const pool = D.A.filter(a => !DONE.has(a.id) && !a.L && !a.S && a.pct != null && (S.cat === 'all' || S.cat === 'fav' || (S.cat[0] === 'k' ? a.k === +S.cat.slice(1) : a.c === +S.cat)));
    const near = pool.filter(nearOk).sort((x, y) => y.pct - x.pct);
    const easy = pool.filter(a => !nearOk(a) && (!a.ser || a.ser.indexOf(a) === 0)).sort((x, y) => y.pct - x.pct);
    return near.slice(0, 2).concat(easy).slice(0, 3);
  }

  /* ---------- 그리기 ---------- */
  const pctTxt = v => v == null ? '–' : v >= 10 ? v.toFixed(1) : v.toFixed(1);
  const pctCol = v => v == null ? '#b9b6c4' : v < 1 ? '#e5484d' : v < 5 ? '#c84fd8' : v < 10 ? '#3b82f6' : v < 50 ? '#22b07d' : '#8b8a99';
  const rare = v => v == null ? '' : v < 1 ? '매우 희귀' : v < 5 ? '희귀' : '';
  // 단서 조항(※ …)은 줄을 바꿔 작게
  const dsHtml = d => { const [m, ...n] = String(d).split(/\s*※\s*/); return esc(m) + n.map(t => `<span class="nt">※ ${esc(t)}</span>`).join(''); };
  function card(x) {
    const a = x.a, on = DONE.has(a.id), w = where(a), fv = FAV.has(a.id);
    const tagShow = a.tags.filter(t => t !== a.kn && t !== a.cn && t !== '레벨').slice(0, 5);
    x.tg.forEach(t => { if (t && !tagShow.includes(t)) tagShow.unshift(t); });
    const ser = a.ser ? `<div class="sr" aria-label="단계 업적 ${a.ser.filter(s => DONE.has(s.id)).length} / ${a.ser.length}">${a.ser.map(s => `<i class="${DONE.has(s.id) ? 'on' : ''}${s === a ? ' me' : ''}"></i>`).join('')}<span>단계 ${a.ser.indexOf(a) + 1} / ${a.ser.length} · ${a.ser.filter(s => DONE.has(s.id)).length}단계 달성</span></div>` : '';
    const rw = a.rw ? [...new Set(a.rw.split(''))].map(ch => `<span class="rw r${ch}" title="${esc(a.rn)}">${RWI[ch]} ${RWT[ch]}</span>`).join('') : '';
    return `<article class="it${on ? ' on' : ''}${a.L ? ' lg' : ''}" data-id="${a.id}">
      <div class="ic"><img src="${ICO(a.ic)}" alt="" loading="lazy" width="48" height="48"></div>
      <div class="bd"><div class="h"><b class="nm">${esc(a.n)}</b><span class="pt">${a.p}</span>${rw}${a.S ? '<span class="fl s">기간 한정</span>' : ''}${a.L ? '<span class="fl l">지금은 못 얻음</span>' : ''}</div>
        <p class="ds">${dsHtml(a.d)}</p>${a.rn ? `<p class="rn">보상 · ${esc(a.rn)}</p>` : ''}
        <div class="tg">${tagShow.map(t => `<button type="button" class="t${x.tg.includes(t) ? ' hl' : ''}" data-tag="${esc(t)}">${esc(t)}</button>`).join('')}</div>${ser}</div>
      <div class="wh"><small>어디서</small><span>${esc(w.t)}</span>${w.b.length ? `<div class="wb">${w.b.map(([t, k]) => `<button type="button" data-go="${k}">${t}</button>`).join('')}</div>` : ''}</div>
      <div class="pc"><b style="color:${pctCol(a.pct)}">${pctTxt(a.pct)}<em>%</em></b><small>이용자 달성률${rare(a.pct) ? ' · ' + rare(a.pct) : ''}</small><i class="bar"><i style="width:${Math.max(a.pct || 0, a.pct ? 1.5 : 0)}%;background:${pctCol(a.pct)}"></i></i></div>
      <div class="ck"><button type="button" class="fv${fv ? ' on' : ''}" data-fav aria-pressed="${fv}" title="${fv ? '즐겨찾기에서 빼기' : '즐겨찾기'}">★</button><button type="button" class="cb" data-ck aria-pressed="${on}" aria-label="${on ? '한 것 지우기' : '했어요'}"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
    </article>`;
  }
  // 칭호: 같은 이름을 주는 업적끼리 묶음 (예: 시즌마다 같은 칭호) · 하나라도 했으면 받은 것
  function groups(L) {
    const M = new Map();
    for (const a of L) { if (!a.rn) continue; let g = M.get(a.rn); if (!g) { g = { rn: a.rn, L: [], on: false, pct: null }; M.set(a.rn, g); } g.L.push(a); if (DONE.has(a.id)) g.on = true; if (a.pct != null && (g.pct == null || a.pct > g.pct)) g.pct = a.pct; }
    return [...M.values()];
  }
  const CKI = '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function tcard(g) {
    const L = g.L.slice().sort((x, y) => DONE.has(y.id) - DONE.has(x.id) || (y.pct || 0) - (x.pct || 0)), sh = L.slice(0, 3);
    return `<article class="tc${g.on ? ' on' : ''}"><div class="th"><b class="tn">「${esc(g.rn)}」</b>${g.on ? '<span class="tg2">✓ 받음</span>' : ''}</div>
      <div class="tsrc">${sh.map(a => { const on = DONE.has(a.id); return `<div class="ta${on ? ' on' : ''}" data-id="${a.id}"><button type="button" class="tgo" data-goach="${a.id}" data-jtip="업적 칸으로 가기"><img src="${ICO(a.ic)}" alt="" loading="lazy" width="28" height="28"><span class="tx"><span class="an">${esc(a.n)}</span><small>${esc(a.cn)} · <em style="color:${pctCol(a.pct)}">${pctTxt(a.pct)}%</em>${a.L ? ' · 지금은 못 얻음' : a.S ? ' · 기간 한정' : ''}</small></span></button><button type="button" class="cbs" data-ck aria-pressed="${on}" aria-label="${on ? '한 것 지우기' : '했어요'}">${CKI}</button></div>`; }).join('')}
      ${L.length > 3 ? `<button type="button" class="tmo" data-tq="${esc(g.rn)}">같은 칭호 업적 ${L.length - 3}개 더 · 업적으로 보기</button>` : ''}</div></article>`;
  }
  function side() {
    const cnt = new Map(), dn = new Map();
    const tv = S.view === 'ttl';
    for (const a of D.A) { if (S.noL && a.L && !DONE.has(a.id)) continue; if (tv && !a.rw.includes('t')) continue; cnt.set(a.c, (cnt.get(a.c) || 0) + 1); if (DONE.has(a.id)) dn.set(a.c, (dn.get(a.c) || 0) + 1); }
    const row = (key, name, d, n, cls) => `<button type="button" class="sc${S.cat === key && !S.q ? ' on' : ''}${cls || ''}" data-cat="${key}"><span class="sn">${esc(name)}</span>${n != null ? `<i class="mb"><i style="width:${n ? d / n * 100 : 0}%"></i></i><span class="nn">${d}/${n}</span>` : ''}</button>`;
    const KS = { '전투': ['⚔️', '#e5484d'], 'PvP': ['🏆', '#7b4fd6'], '캐릭터': ['👤', '#2a6fd0'], '아이템': ['🎁', '#d9822b'], '제작 및 채집': ['🔨', '#2e9e55'], '퀘스트': ['📜', '#b8860b'], '탐험': ['🧭', '#0e9aa7'], '총사령부': ['🎖️', '#8a5a2b'], '제6성력': ['✨', '#c2418a'] };
    let h = row('all', '전체', null, null) + row('fav', `⭐ 즐겨찾기 ${FAV.size || ''}`, null, null);
    D.K.forEach((kn, ki) => {
      const cs = D.C.filter(c => c.k === ki && cnt.get(c.i)); if (!cs.length) return;
      const kd = cs.reduce((s, c) => s + (dn.get(c.i) || 0), 0), kc = cs.reduce((s, c) => s + cnt.get(c.i), 0);
      const ks = KS[kn] || ['📁', '#7b72a8'];
      h += `<div class="sk" style="--kc:${ks[1]}"><button type="button" class="skh${S.cat === 'k' + ki && !S.q ? ' on' : ''}" data-cat="k${ki}"><span class="ki" aria-hidden="true">${ks[0]}</span><span class="sn">${esc(kn)}</span><span class="nn">${kd}/${kc}</span></button><i class="kb"><i style="width:${kc ? kd / kc * 100 : 0}%"></i></i><div class="skl">${cs.map(c => row(String(c.i), c.n, dn.get(c.i) || 0, cnt.get(c.i))).join('')}</div></div>`;
    });
    return h;
  }
  function stats() {
    if (S.view === 'ttl') {
      const G = groups(D.A.filter(a => a.rw.includes('t'))), got = G.filter(g => g.on).length, rareN = G.filter(g => g.on && g.pct != null && g.pct < 1).length;
      return `<div class="st"><small>받은 칭호</small><b>${got.toLocaleString()}<em> / ${G.length.toLocaleString()}</em></b><i class="bar"><i style="width:${G.length ? got / G.length * 100 : 0}%"></i></i></div>
      <div class="st"><small>매우 희귀한 칭호 (1% 미만)</small><b>${rareN.toLocaleString()}</b></div>`;
    }
    let d = 0, pts = 0, m = 0, t = 0; const tot = D.A.length;
    for (const a of D.A) { if (DONE.has(a.id)) { d++; pts += a.p; } else if (!a.L) { if (a.rw.includes('m')) m++; if (a.rw.includes('t')) t++; } }
    return `<div class="st"><small>달성</small><b>${d.toLocaleString()}<em> / ${tot.toLocaleString()}</em></b><i class="bar"><i style="width:${d / tot * 100}%"></i></i></div>
      <div class="st"><small>업적 점수</small><b>${pts.toLocaleString()}</b></div>
      <div class="st"><small>보상 남은 것</small><b>탈것 ${m} · 칭호 ${t}</b></div>`;
  }
  // 거르기 묶음: [이름표, 묶음 키, 칸들] — 정렬은 하나만(또는 없음) · 보상 · 숨기기는 여러 개
  const CHIPS = [['', 'undone', [['undone', '안 한 것만']]], ['정렬', 'sort', [['sort:easy', '쉬운 것부터'], ['sort:rare', '희귀한 것부터']]], ['보상', 'rw', [['rw:m', '탈것'], ['rw:t', '칭호'], ['rw:i', '아이템']]], ['', 'hide', [['noS', '기간 한정 빼기'], ['noL', '지금 못 얻는 것 숨기기']]], ['', 'near', [['near', '한 단계만 남은 것']]]];
  const chipOn = k => { const [a, b] = k.split(':'); return a === 'rw' ? String(S.rw || '').includes(b) : b ? S[a] === b : !!S[a]; };
  // 미끄러지는 알약 — 묶음 안 선택된 칸 아래로 바탕이 미끄러져 감 (움직임 줄이기 설정이면 바로 · 선택 없으면 숨김)
  const SLM = {};
  function slide(scope, gs, on) {
    const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scope.querySelectorAll(gs).forEach((g, gi) => {
      let k = g.querySelector(':scope>.sld'); if (!k) { k = document.createElement('i'); k.className = 'sld'; k.setAttribute('aria-hidden', 'true'); g.prepend(k); }
      const b = g.querySelector(on), key = gs + gi;
      if (!b || !b.offsetWidth) { k.style.opacity = '0'; delete SLM[key]; return; }
      const to = [b.offsetLeft, b.offsetTop, b.offsetWidth, b.offsetHeight], fr = SLM[key], mv = fr && !rm && fr.join() !== to.join();
      const put = p => { k.style.transform = `translate(${p[0]}px,${p[1]}px)`; k.style.width = p[2] + 'px'; k.style.height = p[3] + 'px'; };
      k.style.transition = 'none'; put(mv ? fr : to); void k.offsetWidth; k.style.transition = ''; if (mv) put(to);
      k.style.opacity = '1'; SLM[key] = to;
      if (mv) { b.classList.remove('sld-go'); void b.offsetWidth; b.classList.add('sld-go'); }
    });
  }
  const slideAll = () => { if (root && root.isConnected) { slide(root, '.vw', 'button.on'); slide(root, '.cg.sg', 'button.on'); } };
  addEventListener('resize', slideAll);
  // 실제로 굴러가는 칸 (사이트 덮개 안 · 아니면 문서)
  const scroller = () => { for (let e = host; e && e !== document.body; e = e.parentElement) { const o = getComputedStyle(e).overflowY; if ((o === 'auto' || o === 'scroll') && e.scrollHeight > e.clientHeight) return e; } return document.scrollingElement || document.documentElement; };
  function shell() {
    root = document.createElement('div'); root.className = 'jac';
    root.innerHTML = `<div class="jac-in">
      <header class="hd"><div class="tt"><h1>🏆 업적 백과</h1><p>모든 업적 ${D.A.length.toLocaleString()}개 · 항목별 · 내가 한 것 체크 · 이용자 달성률 · 어디서 하는지</p><span class="sy lo" data-sy></span></div><div class="sts" data-stats></div></header>
      <div class="vw" role="group" aria-label="보기">${[['ach', '🏆', '업적'], ['ttl', '🏷️', '칭호']].map(([k, e, t]) => `<button type="button" data-vw="${k}"><span aria-hidden="true">${e}</span>${t}</button>`).join('')}</div>
      <label class="sb"><span class="mg" aria-hidden="true">🔍</span><input type="search" data-q placeholder="" autocomplete="off" spellcheck="false"><small data-qh></small></label>
      <div class="chips" role="group" aria-label="거르기">${CHIPS.map(([lb, g, L]) => L.length > 1 ? `<div class="cg${g === 'sort' ? ' sg' : ''}" data-cg="${g}" role="group" aria-label="${lb || '숨기기'}">${lb ? `<span class="cgl">${lb}</span>` : ''}${L.map(([k, t]) => `<button type="button" class="ch" data-ch="${k}">${t}</button>`).join('')}</div>` : `<button type="button" class="ch" data-ch="${L[0][0]}">${L[0][1]}</button>`).join('')}</div>
      <div class="lay"><nav class="side" data-side aria-label="업적 항목"></nav>
        <select class="msel" data-msel aria-label="업적 항목"></select>
        <main class="main"><div class="rec" data-rec></div><div class="cnt" data-cnt></div><div class="list" data-list></div><div class="more" data-more></div></main></div></div>`;
    host.innerHTML = ''; host.appendChild(root);
    const q = root.querySelector('[data-q]');
    let tq = 0; q.addEventListener('input', () => { clearTimeout(tq); tq = setTimeout(() => { S.q = q.value; draw(); }, 140); });
    root.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      if (b.dataset.vw) { if (S.view !== b.dataset.vw) { S.view = b.dataset.vw; saveOpt(); draw(); } return; }
      if (b.dataset.ch) { const [k, v] = b.dataset.ch.split(':');
        if (k === 'rw') { const c = String(S.rw || ''); S.rw = c.includes(v) ? c.replace(v, '') : 'mti'.split('').filter(x => x === v || c.includes(x)).join(''); }
        else if (v) S[k] = S[k] === v ? (k === 'sort' ? 'def' : '') : v; else S[k] = !S[k];
        saveOpt(); draw(); return; }
      // 항목 누름: 화면 · 왼쪽 목록이 굴러간 자리 그대로 (예전엔 scrollIntoView 로 화면이 내려갔음)
      if (b.dataset.cat) { const sc = scroller(), sd = root.querySelector('[data-side]'), y = sc.scrollTop, wy = window.scrollY, sy = sd.scrollTop;
        S.cat = b.dataset.cat; if (S.q) { S.q = ''; q.value = ''; } saveOpt(); draw();
        sd.scrollTop = sy; sc.scrollTop = y; if (window.scrollY !== wy) window.scrollTo(0, wy);
        const nb = sd.querySelector(`[data-cat="${CSS.escape(b.dataset.cat)}"]`); if (nb) nb.focus({ preventScroll: true }); return; }
      if (b.dataset.goach) { const a = D.byId.get(+b.dataset.goach); if (!a) return; S.view = 'ach'; S.cat = 'all'; S.q = a.n; q.value = S.q; saveOpt(); draw();
        const el = root.querySelector(`.it[data-id="${a.id}"]`); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); } return; }
      if (b.dataset.tq) { S.view = 'ach'; S.q = b.dataset.tq; q.value = S.q; saveOpt(); draw(); return; }
      if (b.dataset.tag) { S.q = b.dataset.tag; q.value = S.q; draw(); window.scrollTo({ top: 0, behavior: 'smooth' }); host.scrollTo && host.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      if (b.dataset.go) { goTo(b.dataset.go); return; }
      const it = b.closest('[data-id]'); if (!it) return; const a = D.byId.get(+it.dataset.id);
      if (b.hasAttribute('data-ck')) { toggle(a); return; }
      if (b.hasAttribute('data-fav')) { FAV.has(a.id) ? FAV.delete(a.id) : FAV.add(a.id); wr(LSF, [...FAV]); touched(); b.classList.toggle('on', FAV.has(a.id)); b.setAttribute('aria-pressed', FAV.has(a.id)); { const sd = root.querySelector('[data-side]'), sy = sd.scrollTop; sd.innerHTML = side(); sd.scrollTop = sy; } return; }
    });
    root.querySelector('[data-msel]').addEventListener('change', e => { S.cat = e.target.value; saveOpt(); draw(); });
  }
  function saveOpt() { wr(LSO, { view: S.view, cat: S.cat, undone: S.undone, sort: S.sort, rw: S.rw, near: S.near, noS: S.noS, noL: S.noL }); }
  // 체크: 단계 업적은 앞 단계도 같이 (게임에서도 앞 단계를 깨야 다음 단계)
  function toggle(a) {
    const on = !DONE.has(a.id);
    if (on) { DONE.add(a.id); if (a.ser) for (const s of a.ser) { if (s === a) break; DONE.add(s.id); } }
    else { DONE.delete(a.id); if (a.ser) { let after = false; for (const s of a.ser) { if (after) DONE.delete(s.id); if (s === a) after = true; } } }
    wr(LS, [...DONE]); saveSum(); touched();
    const keep = window.scrollY; draw(true); window.scrollTo(0, keep);
  }
  function draw(soft) {
    if (!root) return;
    root.querySelector('[data-stats]').innerHTML = stats();
    const tv = S.view === 'ttl';
    root.querySelectorAll('[data-vw]').forEach(b => { const on = b.dataset.vw === S.view; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    root.querySelectorAll('.ch').forEach(b => { const on = chipOn(b.dataset.ch); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.hidden = tv && /^near/.test(b.dataset.ch); });
    root.querySelectorAll('[data-cg]').forEach(g => { g.hidden = tv && g.dataset.cg === 'rw'; });
    slideAll();
    { const qi = root.querySelector('[data-q]'), qh = root.querySelector('[data-qh]'); qi.placeholder = tv ? '칭호 · 업적 이름으로 찾기 (예: 먼바다, 영웅)' : '업적 이름 · 설명 · 태그로 찾기 (예: 먼바다, 탈것, 망궁)'; qh.textContent = tv ? '칭호 ' + groups(D.A.filter(a => a.rw.includes('t'))).length.toLocaleString() + '개 · 어느 업적에서 받는지' : '이름에 없어도 태그로 찾아요'; }
    root.querySelector('[data-list]').classList.toggle('tgrid', tv);
    { const sd = root.querySelector('[data-side]'), sy = sd.scrollTop; sd.innerHTML = side(); sd.scrollTop = sy; }
    const ms = root.querySelector('[data-msel]');
    ms.innerHTML = `<option value="all">전체</option><option value="fav">⭐ 즐겨찾기</option>` + D.K.map((kn, ki) => { const cs = D.C.filter(c => c.k === ki); return cs.length ? `<optgroup label="${esc(kn)}"><option value="k${ki}">${esc(kn)} 전체</option>${cs.map(c => `<option value="${c.i}">${esc(c.n)}</option>`).join('')}</optgroup>` : ''; }).join('');
    ms.value = S.cat;
    const rec = recommend();
    root.querySelector('[data-rec]').innerHTML = rec.length && !S.q && !tv ? `<div class="rc"><span class="ri" aria-hidden="true">🎯</span><div class="rt"><b>다음 목표 추천</b><span>${rec.map((a, i) => `<button type="button" class="rl" data-jump="${a.id}">${i ? '' : ''}「${esc(a.n)}」 <em>${pctTxt(a.pct)}%</em></button>`).join('<i>·</i>')}</span></div></div>` : '';
    root.querySelectorAll('[data-jump]').forEach(b => b.addEventListener('click', () => { const a = D.byId.get(+b.dataset.jump); S.q = a.n; root.querySelector('[data-q]').value = a.n; draw(); }));
    LIST = filt(tv ? { rw: 't' } : null);
    if (tv) { const G = groups(LIST.map(x => x.a)); LIST = S.undone ? G.filter(g => !g.on) : G; if (S.sort === 'easy') LIST.sort((x, y) => (y.pct ?? -1) - (x.pct ?? -1)); if (S.sort === 'rare') LIST.sort((x, y) => (x.pct ?? 999) - (y.pct ?? 999)); }
    const tc = tokens(), unit = tv ? '칭호' : '업적';
    root.querySelector('[data-cnt]').textContent = tc.length ? `「${S.q.trim()}」 찾은 ${unit} ${LIST.length.toLocaleString()}개` : `${unit} ${LIST.length.toLocaleString()}개`;
    const keep = soft ? Math.max(shown, 40) : 40;
    shown = 0; root.querySelector('[data-list]').innerHTML = ''; more(keep);
  }
  function more(n) {
    const L = root.querySelector('[data-list]'), part = LIST.slice(shown, shown + (n || 40));
    if (!shown && !part.length) L.innerHTML = `<div class="emp">조건에 맞는 ${S.view === 'ttl' ? '칭호가' : '업적이'} 없어요.</div>`;
    L.insertAdjacentHTML('beforeend', part.map(S.view === 'ttl' ? tcard : card).join('')); shown += part.length;
    const m = root.querySelector('[data-more]');
    m.innerHTML = shown < LIST.length ? `<button type="button" class="mo">더 보기 · ${(LIST.length - shown).toLocaleString()}개 남음</button>` : '';
    const btn = m.querySelector('button'); if (btn) btn.onclick = () => more(60);
    if (IO) IO.disconnect();
    if (btn && 'IntersectionObserver' in window) { IO = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) more(60); }, { rootMargin: '600px' }); IO.observe(m); }
  }

  /* ---------- CSS ---------- */
  const css = `
.jac{--ac:#5b4be0;--ac2:#efedff;--ink:#17161d;--sub:#6f6c7b;--line:#e6e4ec;--card:#fff;--bg2:#f6f5f8;--ok:#21a56b;--okb:#f1fbf6;color:var(--ink);font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
@media(prefers-color-scheme:dark){.jac{--ac:#8b80ff;--ac2:#2a2748;--ink:#ecebf3;--sub:#a3a0b2;--line:#2f2e38;--card:#1c1b22;--bg2:#141319;--ok:#3ccf8e;--okb:#16261f}}
.jac-in{max-width:1500px;margin:0 auto;padding:78px clamp(16px,4vw,48px) 60px}
.jac .hd{display:flex;align-items:flex-end;justify-content:space-between;gap:18px 24px;flex-wrap:wrap}
.jac h1{margin:0;font:900 clamp(30px,3.4vw,44px)/1.05 "Pretendard Variable",Pretendard,system-ui,sans-serif;letter-spacing:-.04em;white-space:nowrap}
.jac .sy{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:26px;margin-top:9px;padding:0px 12px 0;border-radius:999px;font-size:12.5px;font-weight:800;line-height:26px;white-space:nowrap;word-break:keep-all;background:rgba(127,127,140,.14);color:var(--sub)}
.jac .sy.ok{background:var(--okb);color:var(--ok)}.jac .sy.wt{background:rgba(80,120,255,.14);color:#4f74e0}.jac .sy.er{background:rgba(220,70,70,.14);color:#d04848}
.jac .tt p{margin:8px 0 0;color:var(--sub);font-size:13.5px;line-height:1.5;word-break:keep-all}
.jac .sts{display:flex;gap:12px;flex-wrap:wrap}
.jac .st{min-width:150px;padding:13px 16px 14px;border-radius:16px;background:var(--card);border:1px solid var(--line);box-shadow:0 8px 24px -18px rgba(30,20,80,.25)}
.jac .st small{display:block;font-size:12px;font-weight:700;color:var(--sub);white-space:nowrap}
.jac .st b{display:block;margin-top:5px;font-size:22px;font-weight:900;letter-spacing:-.02em;white-space:nowrap;font-variant-numeric:tabular-nums}
.jac .st b em{font-style:normal;font-size:13px;color:var(--sub);font-weight:700}
.jac .bar{display:block;height:5px;margin-top:8px;border-radius:9px;background:var(--line);overflow:hidden}.jac .bar>i{display:block;height:100%;border-radius:9px;background:var(--ac)}
.jac .sb{position:relative;display:flex;align-items:center;gap:10px;margin-top:20px;height:54px;padding:0 16px;border-radius:16px;background:var(--card);border:1px solid var(--line);box-shadow:0 8px 24px -20px rgba(30,20,80,.3)}
.jac .sb:focus-within{border-color:var(--ac);box-shadow:0 0 0 3px color-mix(in srgb,var(--ac) 22%,transparent)}
.jac .sb input{flex:1;min-width:0;border:0;outline:0;background:none;font:600 16px "Pretendard Variable",Pretendard,system-ui,sans-serif;color:var(--ink)}
.jac .sb small{flex:none;color:var(--sub);font-size:12px;white-space:nowrap}
.jac .vw{position:relative;display:inline-flex;gap:4px;margin-top:20px;padding:4px;border-radius:999px;background:var(--card);border:1px solid var(--line)}
.jac .vw button{all:unset;position:relative;z-index:1;cursor:pointer;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;padding:0 16px;border-radius:999px;font-size:14px;font-weight:800;line-height:34px;white-space:nowrap;color:var(--sub);transition:color .25s ease}
.jac .vw button>span{margin-top:-1px}
.jac .vw button.on{color:var(--card)}.jac .vw button:hover:not(.on){color:var(--ink)}
.jac .sld{position:absolute;left:0;top:0;z-index:0;border-radius:999px;pointer-events:none;transition:transform .25s ease,width .25s ease,height .25s ease,opacity .2s}
.jac .vw>.sld{background:var(--ink)}.jac .sld-go{animation:jacSc .25s ease}@keyframes jacSc{from{color:var(--sub)}}
@media(prefers-reduced-motion:reduce){.jac .sld{transition:none}.jac .sld-go{animation:none}}
.jac .vw+.sb{margin-top:12px}.jac .ch[hidden]{display:none}
.jac .list.tgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:12px;align-items:start}
.jac .tc{padding:14px 14px 10px;border-radius:16px;background:var(--card);border:1px solid var(--line);box-shadow:0 8px 24px -20px rgba(30,20,80,.3)}
.jac .tc.on{background:var(--okb);border-color:color-mix(in srgb,var(--ok) 35%,var(--line))}
.jac .th{display:flex;align-items:flex-start;gap:8px}.jac .tn{flex:1;min-width:0;font-size:17px;line-height:24px;font-weight:900;letter-spacing:-.02em;word-break:keep-all}.jac .tc.on .tn{color:var(--ok)}
.jac .tg2{flex:none;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;height:22px;margin-top:1px;padding:0 9px;border-radius:11px;background:var(--ok);color:#fff;font-size:11.5px;font-weight:800;line-height:22px;white-space:nowrap}
.jac .tsrc{margin-top:8px;display:flex;flex-direction:column}
.jac .ta{display:flex;align-items:center;gap:9px;padding:7px 0;border-top:1px dashed var(--line)}
.jac .ta img{flex:none;width:28px;height:28px;border-radius:7px}.jac .ta .tgo{flex:1;min-width:0;display:flex;align-items:center;gap:9px;background:none;border:0;padding:0;margin:0;font:inherit;color:inherit;text-align:left;cursor:pointer;border-radius:8px}.jac .ta .tgo:hover .an{color:var(--ac);text-decoration:underline;text-underline-offset:3px}.jac .ta .tgo:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.jac .ta .tx{display:block;flex:1;min-width:0}
.jac .it.flash{animation:jacFl 1.6s ease}@keyframes jacFl{0%,40%{box-shadow:0 0 0 3px var(--ac)}100%{box-shadow:0 0 0 0 transparent}}
.jac .ta .an{display:block;font-size:13px;line-height:18px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jac .ta small{display:block;font-size:11.5px;line-height:16px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jac .ta small em{font-style:normal;font-weight:800}
.jac .cbs{all:unset;cursor:pointer;box-sizing:border-box;flex:none;width:30px;height:30px;display:grid;place-items:center;border-radius:9px;border:2px solid var(--line);color:transparent;background:var(--card)}
.jac .cbs:hover{border-color:var(--ok);color:color-mix(in srgb,var(--ok) 45%,transparent)}.jac .ta.on .cbs{background:var(--ok);border-color:var(--ok);color:#fff}
.jac .tmo{all:unset;cursor:pointer;display:block;margin-top:4px;padding:6px 0 2px;font-size:12px;font-weight:700;color:var(--ac)}
.jac .chips{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:14px 0 18px}
.jac .cg{position:relative;display:inline-flex;align-items:stretch;flex:none;height:32px;box-sizing:border-box;border-radius:16px;background:var(--card);border:1px solid var(--line);overflow:hidden}
.jac .cg[hidden]{display:none}
.jac .cgl{display:inline-flex;align-items:center;padding:.5px 10px 0 12px;box-shadow:inset -1px 0 0 var(--line);margin-right:0;font-size:12px;font-weight:800;color:var(--sub);white-space:nowrap;line-height:1}
.jac [data-cg=rw] .cgl{padding-top:0}
.jac .cg .ch{position:relative;z-index:1;height:30px;border:0;border-radius:0;background:none;padding:1px 12px 0}
.jac .cg .ch+.ch{box-shadow:-1px 0 0 var(--line)}
.jac .cg .ch:hover:not(.on){background:var(--bg2)}.jac .cg .ch.on{background:var(--ac);color:#fff;box-shadow:none}.jac .cg .ch.on+.ch{box-shadow:none}.jac .cg .ch.on+.ch.on{box-shadow:-1px 0 0 rgba(255,255,255,.4)}.jac .cg .cgl+.ch{margin-left:1px}
.jac .cg.sg .ch.on{background:none}.jac .cg.sg>.sld{border-radius:0;background:var(--ac)}
.jac .cg .ch:focus-visible{outline-offset:-3px}
.jac .ch{all:unset;cursor:pointer;box-sizing:border-box;height:32px;padding:1px 13px 0;display:inline-flex;align-items:center;justify-content:center;border-radius:16px;background:var(--card);border:1px solid var(--line);font-size:13px;font-weight:700;color:var(--ink);white-space:nowrap;line-height:32px;transition:background .15s,color .15s,border-color .15s}
.jac .ch:hover{border-color:var(--ac)}.jac .ch.on{background:var(--ac);border-color:var(--ac);color:#fff}
.jac .ch:focus-visible,.jac button:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.jac .lay{display:grid;grid-template-columns:286px minmax(0,1fr);gap:18px;align-items:start}
.jac .side{position:sticky;top:70px;max-height:calc(100vh - 90px);overflow:auto;padding:10px;border-radius:18px;background:var(--card);border:1px solid var(--line)}
.jac .msel{display:none}
.jac .sk{margin-top:12px;padding-top:10px;border-top:1px solid var(--line)}
.jac .skh{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:8px;width:100%;height:36px;padding:0 10px 0 4px;border-radius:10px}
.jac .skh:hover{background:var(--bg2)}.jac .skh.on{background:color-mix(in srgb,var(--kc) 10%,transparent)}
.jac .skh .ki{flex:none;width:26px;height:26px;border-radius:8px;background:color-mix(in srgb,var(--kc) 15%,transparent);display:inline-flex;align-items:center;justify-content:center;font-size:14px;line-height:1}
.jac .skh .sn{font-size:15.5px;font-weight:850;color:var(--kc);white-space:nowrap;word-break:keep-all;letter-spacing:-.01em}
.jac .skh .nn{margin-left:auto;font-size:12.5px;font-weight:850;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}
.jac .sk>.kb{display:block;height:4px;margin:2px 6px 6px;border-radius:9px;background:var(--line);overflow:hidden}.jac .sk>.kb>i{display:block;height:100%;background:color-mix(in srgb,var(--kc) 55%,#fff);border-radius:9px}
.jac .skl{margin-left:16px;padding-left:8px;border-left:2px solid var(--line)}
.jac .skl .sc{font-weight:600;color:color-mix(in srgb,var(--ink) 80%,var(--sub))}.jac .skl .sc.on{color:var(--ink);font-weight:750}
.jac .skl .mb>i{background:color-mix(in srgb,var(--kc) 50%,#fff)}
.jac .sc{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:max-content minmax(18px,1fr) 58px;align-items:center;gap:8px;width:100%;height:32px;padding:0px 10px 0;border-radius:10px;font-size:13.5px;font-weight:650;color:var(--ink);line-height:32px}
.jac .sc:hover{background:var(--bg2)}.jac .sc.on{background:var(--ac2);color:var(--ac)}
.jac .sc.kh{font-weight:850;font-size:12.5px;color:var(--sub)}.jac .sc.kh.on{color:var(--ac)}
.jac .sc .sn{white-space:nowrap;word-break:keep-all}
.jac .sc:not(:has(.nn)){grid-template-columns:1fr}
.jac .mb{display:block;height:4px;border-radius:9px;background:var(--line);overflow:hidden}.jac .mb>i{display:block;height:100%;background:var(--ac);border-radius:9px}
.jac .nn{text-align:right;font-size:11.5px;color:var(--sub);font-variant-numeric:tabular-nums;white-space:nowrap}
.jac .rc{display:flex;align-items:center;gap:14px;padding:15px 20px;border-radius:18px;background:linear-gradient(110deg,#5b4be0,#8a63f0 60%,#b06ff2);color:#fff;box-shadow:0 14px 30px -18px rgba(70,40,200,.6);margin-bottom:12px}
.jac .ri{font-size:26px}.jac .rt b{display:block;font-size:15px;font-weight:850;white-space:nowrap}
.jac .rt span{display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px;margin-top:4px;font-size:13px}.jac .rt span>i{opacity:.6;font-style:normal}
.jac .rl{all:unset;cursor:pointer;font-weight:700;word-break:keep-all;border-bottom:1px dashed rgba(255,255,255,.5)}.jac .rl:hover{border-bottom-color:#fff}.jac .rl em{font-style:normal;opacity:.8;font-weight:600;font-size:12px}
.jac .cnt{margin:2px 4px 10px;color:var(--sub);font-size:12.5px;font-weight:700}
.jac .list{display:flex;flex-direction:column;gap:10px}
.jac .it{display:grid;grid-template-columns:52px minmax(0,1fr) 220px 150px 44px;gap:16px;align-items:center;padding:14px 16px;border-radius:18px;background:var(--card);border:1px solid var(--line);box-shadow:0 8px 22px -20px rgba(30,20,80,.3)}
.jac .it.on{background:var(--okb);border-color:color-mix(in srgb,var(--ok) 35%,var(--line))}
.jac .it.lg{opacity:.75}
.jac .it .ic img{display:block;width:48px;height:48px;border-radius:11px;background:var(--bg2)}
.jac .it .h{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.jac .nm{font-size:16px;font-weight:850;letter-spacing:-.02em;word-break:keep-all}
.jac .it.on .nm{color:var(--ok)}
.jac .pt,.jac .rw,.jac .fl,.jac .t{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;line-height:1;font-weight:800}
.jac .pt{height:20px;min-width:24px;padding:0px 6px 0;border-radius:6px;background:#fff3c4;color:#8a6200;font-size:11.5px;line-height:20px}
.jac .rw{height:21px;padding:0.5px 8px 0;border-radius:11px;background:var(--ac2);color:var(--ac);font-size:11.5px;line-height:21px}
.jac .rw.rm{background:#e6f6ff;color:#0b6fa8}.jac .rw.rt{background:#fff0e0;color:#a35a00}
.jac .fl{height:20px;padding:1.5px 7px 0;border-radius:6px;font-size:11px;line-height:20px}.jac .fl.s{background:#ffe9f0;color:#b8326a}.jac .fl.l{background:var(--line);color:var(--sub)}
@media(prefers-color-scheme:dark){.jac .pt{background:#3a3112;color:#ffd668}.jac .rw.rm{background:#12303f;color:#7dd3ff}.jac .rw.rt{background:#3a2810;color:#ffbb6b}.jac .fl.s{background:#3d1828;color:#ff8fbb}}
.jac .ds{margin:5px 0 0;font-size:13.5px;line-height:1.5;color:var(--ink);opacity:.86;word-break:keep-all}
.jac .ds .nt{display:block;margin-top:3px;font-size:12.5px;color:var(--sub)}
.jac .rn{margin:3px 0 0;font-size:12.5px;color:var(--sub);word-break:keep-all}
.jac .tg{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}
.jac .t{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;height:22px;padding:0 8px;border-radius:11px;background:var(--ac2);color:var(--ac);font-size:11.5px;font-weight:750;line-height:22px;white-space:nowrap}
.jac .t:hover{filter:brightness(.95)}.jac .t.hl{background:#ffe066;color:#5c4400}
.jac .sr{display:flex;align-items:center;gap:4px;margin-top:9px}.jac .sr i{width:22px;height:5px;border-radius:9px;background:var(--line)}.jac .sr i.on{background:var(--ac)}.jac .sr i.me{outline:1.5px solid var(--ac);outline-offset:1px}
.jac .sr span{margin-left:6px;font-size:11.5px;color:var(--sub);white-space:nowrap}
.jac .wh small{display:block;font-size:11px;font-weight:800;color:var(--sub)}.jac .wh>span{display:block;margin-top:3px;font-size:12.5px;line-height:1.45;word-break:keep-all}
.jac .wb{display:flex;flex-wrap:wrap;gap:4px 10px;margin-top:5px}.jac .wb button{all:unset;cursor:pointer;font-size:12.5px;font-weight:800;color:var(--ac);white-space:nowrap}.jac .wb button:hover{text-decoration:underline}
.jac .pc{text-align:right}.jac .pc b{font-size:22px;font-weight:900;letter-spacing:-.02em;font-variant-numeric:tabular-nums;white-space:nowrap}.jac .pc b em{font-style:normal;font-size:14px}
.jac .pc small{display:block;font-size:11px;color:var(--sub);white-space:nowrap}.jac .pc .bar{margin-top:7px}
.jac .ck{display:flex;flex-direction:column;align-items:center;gap:6px}
.jac .cb{all:unset;cursor:pointer;box-sizing:border-box;width:42px;height:42px;display:grid;place-items:center;border-radius:12px;border:2px solid var(--line);color:transparent;background:var(--card);transition:background .15s,border-color .15s,color .15s}
.jac .cb:hover{border-color:var(--ok);color:color-mix(in srgb,var(--ok) 45%,transparent)}
.jac .it.on .cb{background:var(--ok);border-color:var(--ok);color:#fff}
.jac .fv{all:unset;cursor:pointer;font-size:14px;line-height:1;color:var(--line)}.jac .fv:hover{color:#f5b301}.jac .fv.on{color:#f5b301}
.jac .emp{padding:50px 20px;text-align:center;color:var(--sub);border:1.5px dashed var(--line);border-radius:18px}
.jac .mo{all:unset;cursor:pointer;box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:100%;height:46px;margin-top:12px;padding-top:1px;border-radius:14px;background:var(--card);border:1px solid var(--line);font-weight:800;font-size:13.5px;color:var(--ac)}
@media(max-width:1180px){.jac .it{grid-template-columns:52px minmax(0,1fr) 130px 44px}.jac .it .wh{grid-column:2/3;grid-row:2}}
@media(max-width:860px){.jac .lay{grid-template-columns:1fr}.jac .side{display:none}.jac .msel{display:block;width:100%;height:44px;padding:0 12px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:700 15px "Pretendard Variable",Pretendard,system-ui,sans-serif;margin-bottom:12px}.jac .sb small{display:none}}
@media(max-width:620px){.jac .it{grid-template-columns:44px minmax(0,1fr) 44px;gap:10px 12px;padding:12px}.jac .it .ic img{width:42px;height:42px}.jac .it .pc{grid-column:2/3;grid-row:3;text-align:left;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.jac .it .pc .bar{flex-basis:100%;margin-top:2px}.jac .it .wh{grid-column:2/3;grid-row:2}.jac .it .ck{grid-column:3;grid-row:1}.jac .st{min-width:0;flex:1 1 140px}.jac .st b{font-size:18px}}
`;
  let st = null;
  function addCss() { if (st) return; st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }

  /* ---------- ☁️ 계정 저장 (본인 것만 · 권한 ach.sync 가 쓰기일 때) ----------
   * 이 브라우저(LS) 가 먼저 · 바뀐 때(LST)와 마지막으로 맞춘 때(LSM {u, t})를 비교해 더 새로운 쪽으로 맞춤 */
  const AUa = () => window.JamAuth && window.JamAuth.active;
  const canSync = () => !!(AUa() && window.JamAuth.ready && window.JamAuth.can('ach.sync') === 'w' && window.JamAuth.achGet);
  const enc = set => [...set].map(n => (+n).toString(36)).join(',');
  const dec = str => new Set(String(str || '').split(',').filter(Boolean).map(x => parseInt(x, 36)).filter(n => n > 0));
  let SY = 'local', syT = null, syBusy = false, syMe = null;
  function syShow() {
    const el = root && root.querySelector('[data-sy]'); if (!el) return;
    const T = { local: ['lo', AUa() ? '💻 이 브라우저에만 저장' : '💻 이 브라우저에만 저장돼요'], wait: ['wt', '☁️ 계정에 저장하는 중'], ok: ['ok', '☁️ 내 계정에 저장됨'], err: ['er', '⚠️ 계정 저장 실패 · 다시 할게요'] }[SY];
    el.className = 'sy ' + T[0]; el.textContent = T[1];
    el.setAttribute('data-jtip', SY === 'local' ? (AUa() ? '계정 저장 권한이 없어요' : '로그인하면 폰·PC 어디서든 같은 체크가 보여요') : '폰·PC 어디서든 같은 체크가 보여요');
  }
  function push() {
    if (!canSync()) return; clearTimeout(syT); SY = 'wait'; syShow();
    syT = setTimeout(async () => {
      if (syBusy) { push(); return; } syBusy = true;
      try { const r = await window.JamAuth.achSave({ d: enc(DONE), f: enc(FAV) }); wr(LSM, { u: syMe, t: r.t }); SY = 'ok'; }
      catch (e) { SY = 'err'; setTimeout(push, 15000); }
      syBusy = false; syShow();
    }, 1200);
  }
  const touched = () => { wr(LST, Date.now()); push(); };
  async function pull() {
    if (!canSync()) { SY = 'local'; syShow(); return; }
    const u = window.JamAuth.user; syMe = u ? (u.id || (u.nick + '@' + u.server)) : null;
    try {
      SY = 'wait'; syShow();
      const r = await window.JamAuth.achGet(), m = rd(LSM, {}), lt = rd(LST, 0);
      const take = () => { DONE = dec(r.d); FAV = dec(r.f); wr(LS, [...DONE]); wr(LSF, [...FAV]); wr(LSM, { u: syMe, t: r.t }); wr(LST, 0); saveSum(); if (root && root.isConnected) draw(true); SY = 'ok'; };
      if (!r.t) { if (DONE.size || FAV.size) { push(); return; } SY = 'ok'; }          // 계정에 아직 없음 → 이 브라우저 것을 올림
      else if (!m.u && (DONE.size || FAV.size)) { const a = new Set(DONE), b = new Set(FAV); take(); a.forEach(x => DONE.add(x)); b.forEach(x => FAV.add(x)); wr(LS, [...DONE]); wr(LSF, [...FAV]); saveSum(); if (root && root.isConnected) draw(true); if (enc(DONE).length !== enc(dec(r.d)).length || enc(FAV).length !== enc(dec(r.f)).length) { push(); return; } } // 로그인 전에 체크한 것 + 계정 것
      else if (m.u !== syMe) take();                                                       // 다른 계정이 쓰던 브라우저 → 계정 것으로
      else if (lt > (m.t || 0)) { push(); return; }                                        // 맞춘 뒤 이 브라우저에서 바꿈 → 올림
      else if (r.t > (m.t || 0)) take();                                                   // 다른 기기에서 바꿈 → 받아옴
      else SY = 'ok';
    } catch (e) { SY = 'err'; }
    syShow();
  }
  addEventListener('jam:auth', () => { if (root && root.isConnected) pull(); });
  addEventListener('focus', () => { if (root && root.isConnected && canSync() && !syBusy && SY !== 'wait') pull(); });

  // 통합검색 등에서 바로 올 때 (약속: hub.js 의 JamHub.open)
  function openAt() {
    const o = window.JamOpenAt; if (!o || o.k !== 'ach' || !D || !root || !root.isConnected) return; window.JamOpenAt = null; const a = o.id && D.byId.get(+o.id); if (!a) return;
    Object.assign(S, { view: 'ach', cat: 'all', q: a.n, undone: false, rw: '', near: false, noS: false, noL: false }); const q = root.querySelector('input[type="search"]'); if (q) q.value = S.q; draw();
    const el = root.querySelector(`.it[data-id="${a.id}"]`); if (el) window.JamHub.flash(el);
  }
  addEventListener('jam:openat', openAt);
  function mount(el) {
    addCss(); DONE = new Set(rd(LS, [])); // 먼바다 업적 가이드에서 완료를 바꿨을 수 있어요
    if (host === el && root && root.isConnected) { draw(true); pull(); openAt(); return; }
    host = el;
    load().then(() => { shell(); draw(); pull(); openAt(); }).catch(e => { el.innerHTML = `<div class="jb-in"><div class="jb-empty">${esc(e.message)} — 새로고침 해 주세요.</div></div>`; });
  }
  /* 다른 화면(돌발 · 먼바다)에서 업적 하나를 켜고 끔 → 업적 백과를 열지 않아도 계정에 바로 올림
   * 다른 기기에서 바뀐 것이 있으면 계정 것을 먼저 받고 그 위에 바꾼 업적만 얹음 (덮어쓰지 않음) */
  const MK = new Map(); let mkT = null, mkB = false, mkP = false;
  async function mkSend() {
    if (!MK.size || mkB) return; if (!canSync()) { DONE = new Set(rd(LS, [])); if (root && root.isConnected) draw(true); MK.clear(); return; }
    mkB = true; const L = [...MK]; MK.clear(); const u = window.JamAuth.user, me = u ? (u.id || (u.nick + '@' + u.server)) : null;
    try {
      const r = await window.JamAuth.achGet(), m = rd(LSM, {}); let a = new Set(rd(LS, [])), f = new Set(rd(LSF, []));
      if (r.t && m.u !== me) { const own = m.u ? [] : [a, f]; a = dec(r.d); f = dec(r.f); if (own.length) { own[0].forEach(x => a.add(x)); own[1].forEach(x => f.add(x)); } } else if (r.t > (m.t || 0)) { const o = mkP ? [a, f] : null; a = dec(r.d); f = dec(r.f); if (o) { o[0].forEach(x => a.add(x)); o[1].forEach(x => f.add(x)); } }
      L.concat([...MK]).forEach(([i, on]) => { if (on) a.add(i); else a.delete(i); });
      const z = await window.JamAuth.achSave({ d: enc(a), f: enc(f) }); syMe = me; DONE = a; FAV = f; wr(LS, [...a]); wr(LSF, [...f]); wr(LSM, { u: me, t: z.t }); wr(LST, 0); mkP = false; saveSum(); SY = 'ok'; syShow(); if (root && root.isConnected) draw(true);
      dispatchEvent(new CustomEvent('jam:ach-saved', { detail: { ok: 1 } }));
    } catch (e) { L.forEach(([i, on]) => { if (!MK.has(i)) MK.set(i, on); }); clearTimeout(mkT); mkT = setTimeout(() => { mkT = null; mkSend(); }, 15000); dispatchEvent(new CustomEvent('jam:ach-saved', { detail: { ok: 0 } })); }
    mkB = false; if (MK.size && !mkT) mkT = setTimeout(() => { mkT = null; mkSend(); }, 900);
  }
  function mark(i, on, pend) { if (pend) mkP = true; MK.set(+i, !!on); clearTimeout(mkT); mkT = setTimeout(() => { mkT = null; mkSend(); }, 700); }
  window.JamAch = { mount, summary, load, mark };
})();
