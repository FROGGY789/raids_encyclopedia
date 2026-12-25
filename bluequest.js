/* bluequest.js — 🔷 중요 퀘스트 (게임 속 파란 「+」 아이콘 퀘스트 · 확장팩별 · 전제 → 이 퀘스트 → 다음)
 *
 * 데이터: data/bq/bq.json (tools/bq-build.js 가 만듦)
 *   X[확장팩] · Z[지역] = [이름, 지방, 지도 번호, 크기 비율] · G{장르} · C{클래스 묶음} · T{임무 종류}
 *   Q = [id, 이름, 확장팩, 레벨, 클래스 묶음, 장르, 분류 비트, 시작 NPC, 지역, x, y, [앞 퀘스트], 앞 퀘스트 조건(1 모두 · 2 하나),
 *        [다음 퀘스트], [[종류, 임무 종류, 이름]...], [필요한 주요 퀘스트], 총사령부, 기간 한정]
 *     종류: d 열리는 임무 · v 퀘스트 중 들르는 임무 · j 클래스 · s 기능 · a 기술 · e 감정 표현 · o 해금
 *   QX = 파란 아이콘이 아닌 직업 퀘스트 (직업 이름으로 찾을 때만 보임 · Q 와 같은 모양 + 끝에 1)
 *   J = [직업, 바탕 클래스, 시작 퀘스트, 직업을 얻는 퀘스트, [순서대로 모든 퀘스트]]
 *     분류 비트: 1 임무 해금 · 2 시스템·기능 · 4 직업 · 8 우호부족 · 16 그 외
 *   data/bq/chain.json (펼칠 때만 받음) P{id: [이름, 확장팩, 레벨, 종류(1 주요 · 3 우호부족 · 4 직업 · 0 그 외), [앞 퀘스트], 조건]}
 *
 * ── 붙이는 법 ──
 *   window.JamBlueQuest.mount(el, ctx) — ctx 는 비워도 됨 ({ base: './' } 로 데이터 위치를 바꿀 수 있음)
 *   window.JamBlueQuest.unmount()
 * 찾아보기 전용 (체크 · 저장 없음)
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const EXS = ['신생', '창천', '홍련', '칠흑', '효월', '황금'];
  const XCOL = ['#7fb2f0', '#7cc7e6', '#ef9aa0', '#b99ae8', '#7fd1b4', '#f0c070'];
  const CATS = [[0, '전체'], [1, '임무 해금'], [2, '시스템·기능'], [4, '직업'], [8, '우호부족'], [16, '그 외']];
  const UK = { j: '클래스', s: '기능', a: '기술', e: '감정 표현', o: '해금' };
  const KIND = { 1: ['주요', 'kms'], 3: ['우호부족', 'ktr'], 4: ['직업', 'kjb'], 0: ['부가', 'ksd'], b: ['중요', 'kbq'] };
  const MAPURL = m => 'https://v2.xivapi.com/api/asset/map/' + m;
  const PAGE = 250;
  // 퀘스트 이름에 없는 말로도 찾기: 이름 → 함께 걸릴 말 (게임 데이터에 「열리는 것」이 비어 있는 기능 퀘스트 위주)
  const ALIAS = [
    [/투영/, '투영 장비투영 외형 투영세트'], [/환영을 입은 남자/, '투영 장비투영 외형'], [/염색/, '염색 염료 색'],
    [/집사의 모험/, '집사 리테이너 집사고용 장터 판매'], [/드디어 내 초코보를/, '초코보 탈것 동행 초코보 동행'], [/초코보 육성/, '초코보 동행 육성 레벨'],
    [/마테리아/, '마테리아 금단 정제 장착'], [/추억을 푸는 힘/, '분해 아이템 분해'], [/보물과 낭만/, '보물지도 지도 탐색'],
    [/마물 사냥/, '마물 수배서 마물 사냥 총사령부'], [/길드 작전/, '길드 작전 집단전 훈련'], [/길드 의뢰/, '길드 의뢰 길드리브 리브'],
    [/주인 잃은 탐험수첩/, '탐험수첩 탐험'], [/천재 미용사/, '미용실 헤어 미용 외모'], [/격전의|늑대우리|무법지대/, 'PvP 대인전 늑대우리 전장'],
    [/하늘잔 마루|안갯빛 마을|라벤더 안식처|하얀 은빛 해안|시로가네|엠피레움/, '하우징 집 개인집 부대집 주택'],
    [/수호천절|발렌티온|알 사냥|별빛축제|골드 소서|금접/, '계절 이벤트 축제'], [/황도십이문서|그릇에 담긴 영혼|천공의 빛/, '고대무기 조디악 아트마'],
  ];
  let host = null, root = null, body = null, C = {}, D = null, dP = null, dErr = null, P = null, pP = null, pErr = null;
  let BY = new Map(), SRCH = new Map();
  const S = { exp: 0, cat: 0, q: '', open: 0, more: 0, ex: new Set(), back: null, etc: false };
  // 직업 줄임말로도 찾기
  const JOBA = { 나이트: '나이트 기사', 음유시인: '음유 바드', 백마도사: '백마', 흑마도사: '흑마', 적마도사: '적마', 청마도사: '청마', 암흑기사: '암기 닥나', 건브레이커: '건브 총검사', 픽토맨서: '픽토 화가', 점성술사: '점성 점쟁이', 용기사: '용기사', 마수조련사: '마조 비스트마스터', 갑주제작사: '갑주사', 보석공예가: '보석사', 가죽공예가: '가죽사' };
  const OWN = new Map(); // 여러 직업이 함께 쓰는 묶음 → 짧은 이름
  const isDone = () => false; // 찾아보기 전용 — 체크 기능 없음
  const base = () => C.base || './';

  /* ---------- 데이터 ---------- */
  function load() {
    if (D) return Promise.resolve(D);
    return dP || (dP = fetch(base() + 'data/bq/bq.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => { D = j; dErr = null; index(); return j; }, e => { dErr = e; dP = null; throw e; }));
  }
  function loadChain() {
    if (P) return Promise.resolve(P);
    return pP || (pP = fetch(base() + 'data/bq/chain.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => { P = j.P || {}; pErr = null; return P; }, e => { pErr = e; pP = null; throw e; }));
  }
  const norm = s => String(s || '').toLowerCase().replace(/\s+/g, '');
  function index() {
    BY = new Map(); SRCH = new Map();
    OWN.clear();
    const JN = (D.J || []).map(j => j[0]);
    Object.keys(D.C).forEach(k => { const w = D.C[k].split(/[,\s]+/).filter(x => JN.includes(x)); if (w.length > 3) OWN.set(k, `전투 직업 ${w.length}개`); else if (w.length > 1) OWN.set(k, w.join(' · ')); });
    [...D.Q, ...(D.QX || [])].forEach(q => {
      BY.set(q[0], q);
      const z = D.Z[q[8]] || [];
      const gj = (D.J || []).find(j => j[3] === q[0]); if (gj && !q[14].some(u => u[0] === 'j')) q[14].unshift(['j', 0, gj[0]]); // 증표를 주는 퀘스트 = 그 직업이 열림
      SRCH.set(q[0], norm([q[1], q[7], z[0], z[1], D.G[q[5]], OWN.has(String(q[4])) ? '' : D.C[q[4]], q[16], ...q[14].map(u => u[2]), ...ALIAS.filter(x => x[0].test(q[1])).map(x => x[1])].join(' ')));
    });
  }
  const clsName = c => OWN.get(String(c)) || D.C[c];
  // 검색말이 직업 이름이면 그 직업(들) — 너무 넓은 말(「술사」 등 넷 이상 걸림)은 보통 검색으로
  function jobsOf() {
    const q = norm(S.q); if (q.length < 2 || !D.J) return [];
    const core = q.replace(/(퀘스트|퀘|해금|직업|잡)$/, ''); if (core.length < 2) return [];
    const ex = D.J.filter(j => j[0] === core); if (ex.length) return ex;
    const L = D.J.filter(j => j[0].includes(core) || (JOBA[j[0]] || '').split(' ').some(a => a === core));
    return L.length <= 3 ? L : [];
  }
  // 사슬 마디: 파란 퀘스트면 목록에서, 아니면 chain.json 에서
  function nodeOf(id) {
    const q = BY.get(id);
    if (q) return { id, nm: q[1], ex: q[2], lv: q[3], k: q[18] ? 4 : 'b', pv: q[11], jn: q[12] };
    const p = P && P[id];
    if (p) return { id, nm: p[0], ex: p[1], lv: p[2], k: p[3], pv: p[4], jn: p[5] };
    return null;
  }

  /* ---------- 거르기 ---------- */
  function visible(ignoreCat) {
    const q = norm(S.q);
    return D.Q.filter(x => (S.exp < 0 || x[2] === S.exp) && (ignoreCat || !S.cat || (x[6] & S.cat)) && (!q || SRCH.get(x[0]).includes(q)));
  }

  /* ---------- 그리기 ---------- */
  const ctName = ct => (D.T[ct] || '임무');
  const ctCls = ct => ({ 2: 'cdn', 4: 'ctr', 5: 'crd', 21: 'cdd', 6: 'cpv' }[ct] || 'cot');
  const genericCls = n => !n || /^투사 마법사/.test(n);
  function unlockTags(q, max, inJob) {
    const o = [], L = q[14].filter(u => u[0] !== 'v' && !(inJob && u[0] === 'j'));
    L.slice(0, max).forEach(u => {
      if (u[0] === 'd') o.push(`<span class="bt ${ctCls(u[1])}" title="${esc(ctName(u[1]))} 해금">${esc(ctName(u[1]))} · ${esc(u[2])}</span>`);
      else o.push(`<span class="bt cun">${esc(UK[u[0]] || '해금')} · ${esc(u[2])}</span>`);
    });
    if (L.length > max) o.push(`<span class="bt bn0 cmo">+${L.length - max}</span>`);
    return o.join('');
  }
  function catTag(q) {
    // 이미 클래스 · 기능 태그가 붙어 같은 말이 되풀이되면 분류 태그는 뺌
    const c = q[6], hasCls = !genericCls(D.C[q[4]]) || q[14].some(u => u[0] === 'j'), hasFn = q[14].some(u => 'saeo'.includes(u[0]));
    if (c & 4) return hasCls ? '' : '<span class="bt kjb">직업</span>';
    if (c & 8) return '<span class="bt ktr">우호부족</span>';
    if ((c & 2) && !(c & 1) && !hasFn) return '<span class="bt csy">시스템·기능</span>';
    return '';
  }
  const place = q => { const z = D.Z[q[8]]; return z ? `${z[0]}${q[9] ? ` ( ${q[9].toFixed(1)} , ${q[10].toFixed(1)} )` : ''}` : ''; };
  function row(q, no, mark) {
    const id = q[0], on = S.open === id, cj = clsName(q[4]);
    return `<article class="br${on ? ' bop' : ''}" data-bid="${id}">
      <div class="brw">
      <span class="blv bn0" title="필요 레벨">${q[3] || '-'}</span>
      <button type="button" class="bnm" data-bqop="${id}" aria-expanded="${on}"><b>${mark ? `<i class="bno">${no}</i>` : ''}${esc(q[1])}</b><span class="bsb">${esc(q[7] || '')}${q[7] && q[8] >= 0 ? ' · ' : ''}${esc(place(q))}</span></button>
      <span class="btg">${mark ? mark : ''}${mark == null && !genericCls(cj) ? `<span class="bt kcl">${esc(cj)}</span>` : ''}${q[16] ? `<span class="bt kgc">${esc(q[16])}</span>` : ''}${q[17] ? '<span class="bt kfe">기간 한정</span>' : ''}${mark ? '' : catTag(q)}${unlockTags(q, 2, !!mark)}</span>
      <span class="bcv" aria-hidden="true">${on ? '▾' : '▸'}</span></div>
      ${on ? detail(q) : ''}</article>`;
  }
  function kindTag(k) { const x = KIND[k] || KIND[0]; return `<span class="bt ${x[1]}">${x[0]}</span>`; }
  function chainNode(id, path, depth) {
    const n = nodeOf(id);
    if (!n) return '';
    const key = path + '>' + id, open = S.ex.has(key), has = n.pv && n.pv.length, cyc = path.split('>').includes(String(id));
    const blue = n.k === 'b', dn = blue && isDone(id);
    const nm = blue ? `<button type="button" class="bjl" data-bqjump="${id}">${esc(n.nm)}</button>` : `<span class="bcn">${esc(n.nm)}</span>`;
    let kids = '';
    if (open && has && !cyc) kids = `<ul class="bch">${n.pv.length > 1 ? `<li class="bjn">${n.jn === 2 ? '아래 가운데 하나만 마치면 돼요' : '아래를 모두 마쳐야 해요'}</li>` : ''}${n.pv.map(p => chainNode(p, key, depth + 1)).join('')}</ul>`;
    return `<li><div class="bnd${dn ? ' bndn' : ''}">${has && !cyc ? `<button type="button" class="btw" data-bqex="${esc(key)}" aria-expanded="${open}" aria-label="${esc(n.nm)}의 앞 퀘스트 ${open ? '접기' : '펼치기'}">${open ? '−' : '+'}</button>` : '<span class="btw0"></span>'}
      ${kindTag(n.k)}${nm}<span class="bmeta">${EXS[n.ex] || ''} · Lv ${n.lv || '-'}</span>${dn ? '<span class="bdk">✓</span>' : ''}</div>${kids}</li>`;
  }
  function detail(q) {
    const id = q[0], z = D.Z[q[8]], cj = OWN.has(String(q[4])) && D.C[q[4]].indexOf(',') < 0 ? D.C[q[4]].split(' ').join(' · ') : D.C[q[4]];
    const need = [`<dt>레벨</dt><dd>${q[3] || '-'} 이상</dd>`];
    if (cj) need.push(`<dt>클래스</dt><dd>${esc(cj)}</dd>`);
    if (q[16]) need.push(`<dt>총사령부</dt><dd>${esc(q[16])} 소속</dd>`);
    if (q[17]) need.push('<dt>기간</dt><dd>기간 한정 이벤트 퀘스트예요</dd>');
    if (D.G[q[5]]) need.push(`<dt>분류</dt><dd>${esc(D.G[q[5]])}</dd>`);
    const un = q[14].filter(u => u[0] !== 'v'), vis = q[14].filter(u => u[0] === 'v');
    const unl = un.length ? `<ul class="bul">${un.map(u => `<li>${u[0] === 'd' ? `<span class="bt ${ctCls(u[1])}">${esc(ctName(u[1]))}</span>` : `<span class="bt cun">${esc(UK[u[0]] || '해금')}</span>`}<span>${esc(u[2])}</span></li>`).join('')}</ul>` : '<p class="bmt">게임 데이터에서 열리는 것을 찾지 못했어요.</p>';
    const visH = vis.length ? `<h5>퀘스트 중 들르는 임무</h5><ul class="bul">${vis.map(u => `<li><span class="bt ${ctCls(u[1])}">${esc(ctName(u[1]))}</span><span>${esc(u[2])}</span></li>`).join('')}</ul>` : '';
    let mp = '';
    if (z && z[2] && q[9]) {
      const px = ((q[9] - 1) * z[3] / 100 / 41 * 100).toFixed(2), py = ((q[10] - 1) * z[3] / 100 / 41 * 100).toFixed(2);
      mp = `<div class="bmp"><img src="${MAPURL(z[2])}" alt="${esc(z[0])} 지도" loading="lazy" onerror="this.parentNode.classList.add('bmpx')"><i style="left:${px}%;top:${py}%"></i></div>`;
    }
    let flow;
    if (!P) flow = `<div class="bmt">${pErr ? '전제 퀘스트를 못 불러왔어요. 다시 열어 주세요.' : '전제 퀘스트 불러오는 중…'}</div>`;
    else {
      const pv = q[11], nx = q[13];
      const msq = q[15].map(m => nodeOf(m)).filter(Boolean);
      const prev = pv.length ? `${pv.length > 1 ? `<p class="bjn">${q[12] === 2 ? '아래 가운데 하나만 마치면 돼요' : '아래를 모두 마쳐야 해요'}</p>` : ''}<ul class="btr">${pv.map(p => chainNode(p, String(id), 0)).join('')}</ul>` : '<p class="bmt">앞 퀘스트가 없어요.</p>';
      const next = nx.length ? `<ul class="btr">${nx.map(n => { const m = nodeOf(n); if (!m) return ''; const blue = m.k === 'b'; return `<li><div class="bnd${blue && isDone(n) ? ' bndn' : ''}"><span class="btw0"></span>${kindTag(m.k)}${blue ? `<button type="button" class="bjl" data-bqjump="${n}">${esc(m.nm)}</button>` : `<span class="bcn">${esc(m.nm)}</span>`}<span class="bmeta">${EXS[m.ex] || ''} · Lv ${m.lv || '-'}</span></div></li>`; }).join('')}</ul>` : '<p class="bmt">이 퀘스트를 앞 퀘스트로 두는 퀘스트가 없어요.</p>';
      flow = `${msq.length ? `<div class="bmq"><b>먼저 마칠 주요 퀘스트</b>${msq.map(m => `<span class="bt kms">${EXS[m.ex] || ''}</span><span class="bmqn">${esc(m.nm)}</span>`).join('<span class="bor">또는</span>')}</div>` : ''}
        <div class="bfl"><section class="bfc"><h5>전제 <small>＋ 를 누르면 더 앞으로 펼쳐져요</small></h5>${prev}</section>
        <div class="bfa" aria-hidden="true">→</div><section class="bfc bfm"><h5>이 퀘스트</h5><div class="bnd bme">${kindTag(q[18] ? 4 : 'b')}<b>${esc(q[1])}</b></div></section>
        <div class="bfa" aria-hidden="true">→</div><section class="bfc"><h5>깨면 열리는 다음 퀘스트</h5>${next}</section></div>`;
    }
    return `<div class="bdt"><div class="bdg">
      <div class="bdx"><h5>받는 곳</h5><p class="bpl"><b>${esc(q[7] || '-')}</b>${z ? `<span>${esc(z[1] ? z[1] + ' · ' : '')}${esc(z[0])}${q[9] ? ` ( ${q[9].toFixed(1)} , ${q[10].toFixed(1)} )` : ''}</span>` : ''}</p>${mp}</div>
      <div class="bdx"><h5>조건</h5><dl>${need.join('')}</dl></div>
      <div class="bdx"><h5>열리는 것</h5>${unl}${visH}</div></div>${flow}</div>`;
  }
  function counts() {
    const ex = EXS.map(() => 0); let all = 0;
    D.Q.forEach(q => { ex[q[2]]++; all++; });
    return { ex, all };
  }
  // 직업 이름으로 찾았을 때: 처음 받는 곳 → 그 직업 퀘스트를 순서대로
  function jobHtml(j) {
    const L = j[4].map(i => BY.get(i)).filter(Boolean), st = BY.get(j[2]), z = D.Z[st[8]];
    const show = L.map((q, i) => [q, i + 1]).filter(([q]) => q[0] !== j[2] && (S.exp < 0 || q[2] === S.exp) && (!S.cat || (q[6] & S.cat)));
    const msq = st[15].map(m => nodeOf(m)).filter(Boolean), pq = st[11].map(p => BY.get(p)).filter(q => q && (q[6] & 4) && q[5] && j[1] && D.G[q[5]] === j[1] + ' 퀘스트')[0];
    const nd = [`<span>레벨 ${st[3]} 이상</span>`];
    if (pq) nd.push(`<span>${esc(j[1])} 퀘스트 「${esc(pq[1])}」까지</span>`);
    if (msq.length) nd.push(`<span>주요 퀘스트 「${esc(msq[0].nm)}」까지</span>`);
    return `<section class="bjg"><div class="bjh"><h3>${esc(j[0])}</h3><span class="bjn2">퀘스트 ${L.length}개 · 받는 순서대로</span></div>
      <article class="br bjst${S.open === st[0] ? ' bop' : ''}" data-bid="${st[0]}"><button type="button" class="bjs" data-bqop="${st[0]}" aria-expanded="${S.open === st[0]}"><span class="bt bfs">처음 받는 곳</span><span class="bjt"><b>${esc(st[1])}</b><span>${esc(st[7] || '')}${z ? ' · ' + esc(place(st)) : ''}</span></span><span class="bjc">${nd.join('')}</span></button>${S.open === st[0] ? detail(st) : ''}</article>
      ${show.map(([q, n]) => row(q, n, q[0] === j[3] ? `<span class="bt bgt">마치면 ${esc(j[0])}</span>` : ' ')).join('')}</section>`;
  }
  function listHtml() {
    const JB = jobsOf();
    if (JB.length) {
      if (!P && !pErr) loadChain().then(drawList, () => {}); // 「주요 퀘스트 어디까지」 이름을 알려고
      const mine = new Set(JB.flatMap(j => j[4])), nm0 = new Set([...mine].map(i => (BY.get(i) || [])[1])), E = visible(false).filter(q => !mine.has(q[0]) && !nm0.has(q[1]));
      return JB.map(jobHtml).join('') + (E.length ? `<button type="button" class="bmo" data-bqetc aria-expanded="${S.etc}">${S.etc ? '접기' : '이 말이 들어간 다른 퀘스트'} <span class="bn0">${E.length}</span></button>${S.etc ? `<div class="bet">${E.slice(0, PAGE).map(q => row(q)).join('')}</div>` : ''}` : '');
    }
    const L = visible(false);
    if (!L.length) return '<div class="bem">조건에 맞는 퀘스트가 없어요</div>';
    const n = Math.min(L.length, PAGE + S.more);
    return `${L.slice(0, n).map(q => row(q)).join('')}${n < L.length ? `<button type="button" class="bmo" data-bqmore>더 보기 <span class="bn0">${L.length - n}</span></button>` : ''}`;
  }
  function chipBase() { const JB = jobsOf(); return JB.length ? [...new Set(JB.flatMap(j => j[4]))].map(i => BY.get(i)).filter(q => q && (S.exp < 0 || q[2] === S.exp)) : visible(true); }
  // 확장팩 버튼: 찾는 중이면 찾은 개수로
  function tabN() {
    if (!norm(S.q)) { const c = counts(); return [c.all, ...c.ex]; }
    const JB = jobsOf(), q = norm(S.q), L = JB.length ? [...new Set(JB.flatMap(j => j[4]))].map(i => BY.get(i)).filter(Boolean) : D.Q.filter(x => SRCH.get(x[0]).includes(q));
    return [L.length, ...EXS.map((t, i) => L.filter(x => x[2] === i).length)];
  }
  function draw() {
    if (!body) return;
    if (!D) { body.innerHTML = dErr ? `<div class="bem"><b>중요 퀘스트를 못 불러왔어요</b> ${esc(dErr.message)}</div>` : '<div class="bem">중요 퀘스트 불러오는 중…</div>'; return; }
    const c = counts();
    const tn = tabN(), tabs = [[-1, '전체', tn[0]], ...EXS.map((t, i) => [i, t, tn[i + 1]])].map(([k, t, v]) => `<button type="button" class="bex${S.exp === k ? ' on' : ''}" data-bqx="${k}" style="--c:${XCOL[k] || '#9aa9c4'}" title="${esc(k < 0 ? '전체 확장팩' : D.X[k])}" aria-pressed="${S.exp === k}"><span>${t}</span><span class="bxc">${v}</span></button>`).join('');
    const base = chipBase();
    const chips = CATS.map(([k, t]) => { const n = k ? base.filter(q => q[6] & k).length : base.length; return `<button type="button" class="bcp${S.cat === k ? ' on' : ''}" data-bqc="${k}" aria-pressed="${S.cat === k}"${!n && k ? ' disabled' : ''}>${t}<span class="bcc">${n}</span></button>`; }).join('');
    body.innerHTML = `<div class="bhd"><h2><img class="bqi" src="${C.base || './'}assets/icons/bq-quest.png" alt="" aria-hidden="true">중요 퀘스트 <small><b>${c.all}</b>개</small></h2></div>
      <p class="bin">게임에서 파란 「+」 아이콘이 붙는 퀘스트예요. 기능 · 임무 · 클래스를 열어 줘요. 퀘스트를 누르면 받는 곳과 전제 · 다음 퀘스트가 보여요.</p>
      <div class="bxs" role="group" aria-label="확장팩">${tabs}</div>
      <div class="bfl2"><div class="bcs" role="group" aria-label="분류">${chips}</div>
      <input type="search" class="bq" data-bqq placeholder="직업 · 퀘스트 · NPC · 지역" value="${esc(S.q)}" aria-label="검색"></div>
      <div data-bqlist>${listHtml()}</div>`;
  }
  function drawList() { const el = body && body.querySelector('[data-bqlist]'); if (!el) return draw(); el.innerHTML = listHtml(); }
  function redrawKeep() { const y = host.scrollTop, wy = window.scrollY; draw(); host.scrollTop = y; if (window.scrollY !== wy) window.scrollTo(0, wy); }
  function refreshChipsAndList() {
    // 검색 칸 포커스를 지키려고 목록과 칩만 바꿈
    const base = chipBase(), tn = tabN();
    body.querySelectorAll('[data-bqx]').forEach(b => { const k = +b.dataset.bqx; b.classList.toggle('on', S.exp === k); b.setAttribute('aria-pressed', S.exp === k); b.querySelector('.bxc').textContent = tn[k + 1]; });
    body.querySelectorAll('[data-bqc]').forEach(b => { const k = +b.dataset.bqc, n = k ? base.filter(q => q[6] & k).length : base.length; b.querySelector('.bcc').textContent = n; b.disabled = !n && !!k; });
    drawList();
  }
  function openQuest(id, far) {
    S.open = S.open === id ? 0 : id; S.ex = new Set();
    if (S.open && !P) loadChain().then(() => drawList(), () => drawList());
    drawList();
    const go = () => { const el = body && body.querySelector(`.br[data-bid="${id}"]`); if (el && S.open === id && el.scrollIntoView) el.scrollIntoView(far ? { block: 'start' } : { block: 'nearest', behavior: 'smooth' }); };
    go();
    // 멀리 뛸 때: 위쪽 줄이 그려지며 높이가 바뀌므로 한 번 더 맞춤
    if (far) { requestAnimationFrame(() => requestAnimationFrame(go)); setTimeout(go, 250); }
  }
  function jump(id) {
    const q = BY.get(id); if (!q) return;
    if (body.querySelector(`.br[data-bid="${id}"]`)) { S.open = 0; openQuest(id, true); return; } // 지금 목록에 있으면 그 자리에서
    S.exp = q[2]; S.cat = 0; S.q = ''; S.back = null; S.more = 0;
    const L = visible(false), i = L.indexOf(q); if (i >= PAGE) S.more = i - PAGE + 20;
    S.open = 0; draw(); openQuest(id, true);
  }
  function onClick(ev) {
    const t = ev.target;
    const x = t.closest('[data-bqx]'); if (x) { S.exp = +x.dataset.bqx; S.more = 0; S.open = 0; draw(); return; }
    const c = t.closest('[data-bqc]'); if (c) { S.cat = +c.dataset.bqc; S.more = 0; draw(); return; }
    if (t.closest('[data-bqetc]')) { S.etc = !S.etc; drawList(); return; }
    if (t.closest('[data-bqmore]')) { S.more += PAGE; drawList(); return; }
    const ex = t.closest('[data-bqex]'); if (ex) { const k = ex.dataset.bqex; if (S.ex.has(k)) S.ex.delete(k); else S.ex.add(k); drawList(); return; }
    const jp = t.closest('[data-bqjump]'); if (jp) { jump(+jp.dataset.bqjump); return; }
    const op = t.closest('[data-bqop]'); if (op) { openQuest(+op.dataset.bqop); return; }
  }
  let qT = 0;
  function onInput(ev) { if (ev.target.matches('[data-bqq]')) {
    const had = !!norm(S.q); S.q = ev.target.value; S.more = 0; S.etc = false; const has = !!norm(S.q);
    if (has && !had) { S.back = S.exp; S.exp = -1; S.open = 0; } else if (!has && had) { if (S.back != null) S.exp = S.back; S.back = null; S.open = 0; } // 찾을 때는 확장팩 전체에서
    clearTimeout(qT); qT = setTimeout(refreshChipsAndList, 120); } }

  let css = null;
  function addCss() {
    if (css || document.getElementById('jbq-css')) return; css = document.createElement('style'); css.id = 'jbq-css'; css.textContent = `
.jbq{--bg:#fff;--bg2:#f5f7fc;--ink:#1f2433;--sub:#667085;--line:#e3e8f2;--pri:#2f6fe4;--pri2:#e8f0ff;--prib:#c9daff;--ok:#16a36a;--okb:#eefaf3;--okl:#bfe7d0;--sh:0 4px 14px rgba(30,60,140,.10);color:var(--ink);font-size:14px;line-height:20px}
.jbq *{box-sizing:border-box}.jbq .bqi{width:24px;height:24px;vertical-align:-5px;margin-right:6px}
.jbq .bhd{display:flex;align-items:center;gap:10px;margin:2px 0 4px;flex-wrap:wrap}.jbq .bhd h2{margin:0;font-size:19px;white-space:nowrap}.jbq .bhd h2 small{font-size:13px;color:var(--sub);font-weight:700;margin-left:6px}.jbq .bhd h2 small b{color:var(--pri)}.jbq .bsp{flex:1}
.jbq .bsv{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:1.5px 10px 0;border-radius:999px;background:var(--bg2);color:var(--sub);font-size:11.5px;font-weight:700;white-space:nowrap;word-break:keep-all}
.jbq .bin{margin:0 0 12px;font-size:12.5px;color:var(--sub);line-height:1.6}
.jbq .bxs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
@property --p{syntax:'<percentage>';inherits:true;initial-value:0%}
.jbq .bex{position:relative;isolation:isolate;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;gap:7px;box-sizing:border-box;height:34px;line-height:34px;padding:1.5px 14px 0;border-radius:999px;border:1px solid var(--line);background:var(--bg);color:inherit;font-family:inherit;font-size:13.5px;font-weight:800;white-space:nowrap;word-break:keep-all;cursor:pointer}

.jbq .bex .bxc{font-size:11px;color:var(--sub);font-weight:700;font-variant-numeric:tabular-nums;padding-top:0}
.jbq .bex.on{border-color:var(--pri);box-shadow:inset 0 0 0 1px var(--pri);color:var(--pri)}.jbq .bex.on .bxc{color:var(--pri)}
.jbq .bfl2{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:12px}.jbq .bcs{display:flex;flex-wrap:wrap;gap:6px}
.jbq .bcp{display:inline-flex;align-items:center;justify-content:center;gap:6px;box-sizing:border-box;height:29px;line-height:29px;padding:.5px 12px 0;border-radius:999px;border:1px solid var(--line);background:var(--bg);color:inherit;font-family:inherit;font-size:12.5px;font-weight:700;white-space:nowrap;word-break:keep-all;cursor:pointer}
.jbq .bcp.on{background:var(--pri2);border-color:var(--prib);color:var(--pri)}.jbq .bcp:disabled{opacity:.45;cursor:default}
.jbq .bcp .bcc{font-size:11px;color:var(--sub);font-variant-numeric:tabular-nums}.jbq .bcp.on .bcc{color:var(--pri)}
.jbq .bq{height:29px;border-radius:999px;border:1px solid var(--line);padding:0 14px;font-family:inherit;font-size:13px;min-width:200px;flex:1;max-width:320px;background:var(--bg);color:inherit}

.jbq .br{background:var(--bg);border:1px solid var(--line);border-radius:12px;margin-bottom:6px;overflow:hidden;content-visibility:auto;contain-intrinsic-size:auto 58px}
.jbq .br.bdn{background:var(--okb)}.jbq .br.bop{box-shadow:var(--sh);content-visibility:visible}
.jbq .brw{display:grid;grid-template-columns:34px minmax(220px,1.1fr) minmax(0,1.6fr) 14px;gap:10px;align-items:center;padding:9px 12px}

.jbq .blv{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;min-width:30px;padding:0 6px;border-radius:999px;background:var(--pri2);color:var(--pri);font-size:11.5px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}
.jbq .bnm{display:flex;flex-direction:column;align-items:flex-start;gap:2px;background:none;border:0;padding:0;font-family:inherit;color:inherit;text-align:left;cursor:pointer;min-width:0}
.jbq .bnm b{font-size:14px;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;max-width:100%}.jbq .bnm .bsb{font-size:12px;color:var(--sub);white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;max-width:100%}.jbq .bnm:hover b{color:var(--pri)}
.jbq .btg{display:flex;flex-wrap:wrap;gap:4px;align-items:center;justify-content:flex-end;min-width:0}
.jbq .bcv{color:var(--sub);font-size:11px;text-align:center}
.jbq .bt{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:1.5px 8px 0;border-radius:999px;font-size:11.5px;font-weight:700;white-space:nowrap;word-break:keep-all;background:var(--bg2);color:var(--sub);max-width:100%;overflow:hidden;text-overflow:ellipsis}
.jbq .bt.bn0,.jbq .bn0{padding-top:0}
.jbq .cdn{background:#e4f6ec;color:#11804f}.jbq .ctr{background:#fde8ea;color:#c0353f}.jbq .crd{background:#efe8fd;color:#6a43c8}.jbq .cdd{background:#e7eefb;color:#3c5d9c}.jbq .cpv{background:#fff1df;color:#a8620a}.jbq .cot{background:#eef1f6;color:#4d5a73}
.jbq .cun,.jbq .csy{background:#e6f4fb;color:#1f6f99}.jbq .cmo{background:var(--bg2);color:var(--sub)}
.jbq .kms{background:#fff4d9;color:#9a6a00}.jbq .kbq{background:var(--pri2);color:var(--pri)}.jbq .ktr{background:#fbeaf4;color:#a8387a}.jbq .kjb{background:#ecebff;color:#5446c9}.jbq .ksd{background:#f1f2f5;color:#5d6578}.jbq .kcl{background:#f3efe6;color:#7a5f2a}.jbq .kgc{background:#eef3ea;color:#4e6b33}.jbq .kfe{background:#ffe9e0;color:#b04a1d}
.jbq .bdt{padding:4px 14px 14px;animation:jbqIn .2s ease}@keyframes jbqIn{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}
.jbq .bdg{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr) minmax(0,1fr);gap:14px;margin-bottom:12px}
.jbq h5{margin:0 0 6px;font-size:12.5px;color:var(--sub);font-weight:800;white-space:nowrap}.jbq h5 small{font-weight:600;margin-left:6px;font-size:11px}
.jbq .bdx{background:var(--bg2);border-radius:10px;padding:10px 12px;min-width:0}
.jbq .bpl{margin:0 0 8px;display:flex;flex-direction:column;gap:2px}.jbq .bpl b{white-space:nowrap;word-break:keep-all}.jbq .bpl span{font-size:12.5px;color:var(--sub)}
.jbq .bmp{position:relative;width:100%;max-width:220px;aspect-ratio:1;border-radius:8px;overflow:hidden;background:#dfe5ef}.jbq .bmp img{width:100%;height:100%;display:block;object-fit:cover}.jbq .bmp i{position:absolute;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:var(--pri);border:2px solid #fff;box-shadow:0 0 0 3px rgba(47,111,228,.35)}.jbq .bmp.bmpx{display:none}
.jbq dl{display:grid;grid-template-columns:auto 1fr;gap:5px 12px;margin:0;font-size:13px}.jbq dt{color:var(--sub);white-space:nowrap}.jbq dd{margin:0;min-width:0}
.jbq .bul{list-style:none;margin:0 0 8px;padding:0;display:grid;gap:5px}.jbq .bul li{display:flex;align-items:center;gap:6px;font-size:13px;min-width:0}.jbq .bul li>span:last-child{min-width:0}
.jbq .bmt{margin:0;font-size:12.5px;color:var(--sub)}
.jbq .bmq{display:flex;flex-wrap:wrap;align-items:center;gap:6px;background:#fffaf0;border:1px solid #f3e3bd;border-radius:10px;padding:8px 12px;margin-bottom:10px;font-size:13px}.jbq .bmq>b{font-size:12.5px;color:#8a5f00;margin-right:4px;white-space:nowrap}.jbq .bmqn{font-weight:700;white-space:nowrap;word-break:keep-all}.jbq .bor{font-size:11.5px;color:var(--sub)}
.jbq .bfl{display:grid;grid-template-columns:minmax(0,1.3fr) 22px minmax(0,.8fr) 22px minmax(0,1fr);gap:8px;align-items:start}
.jbq .bfa{align-self:center;text-align:center;color:var(--pri);font-weight:900;font-size:16px}
.jbq .bfc{background:var(--bg2);border-radius:10px;padding:10px 12px;min-width:0}.jbq .bfm{background:var(--pri2)}
.jbq .btr,.jbq .bch{list-style:none;margin:0;padding:0}.jbq .bch{margin-left:11px;padding-left:12px;border-left:1.5px dashed #c6d0e2}
.jbq .bnd{display:flex;align-items:center;gap:6px;min-height:30px;min-width:0}.jbq .bnd.bndn .bjl,.jbq .bnd.bndn .bcn{color:var(--ok)}
.jbq .bnd.bme b{white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis}
.jbq .btw{width:22px;height:22px;flex:none;border-radius:6px;border:1px solid var(--line);background:var(--bg);color:var(--pri);font-weight:900;font-size:14px;line-height:22px;padding:0;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}.jbq .btw0{width:22px;flex:none}
.jbq .bjl{background:none;border:0;padding:0;font-family:inherit;font-size:13px;font-weight:700;color:var(--pri);cursor:pointer;text-align:left;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;min-width:0}.jbq .bjl:hover{text-decoration:underline}
.jbq .bcn{font-size:13px;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;min-width:0}
.jbq .bmeta{font-size:11px;color:var(--sub);white-space:nowrap;margin-left:auto;padding-left:6px}.jbq .bdk{color:var(--ok);font-weight:900;font-size:12px}
.jbq .bjn{list-style:none;margin:2px 0 4px;font-size:11.5px;color:var(--sub)}
.jbq .bmo{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;height:36px;line-height:36px;padding-top:1.5px;margin-top:4px;border-radius:12px;border:1px dashed var(--line);background:var(--bg);color:var(--pri);font-family:inherit;font-size:13px;font-weight:800;cursor:pointer}
.jbq .bem{padding:30px;text-align:center;color:var(--sub)}
@media(max-width:1100px){.jbq .bfl{grid-template-columns:minmax(0,1fr)}.jbq .bfa{transform:rotate(90deg);height:16px}}
@media(max-width:900px){.jbq .bdg{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.jbq .bdg .bdx:last-child{grid-column:1/3}}
@media(max-width:760px){.jbq .bxs,.jbq .bcs{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-left:-2px;padding:2px;max-width:100%}.jbq .bxs::-webkit-scrollbar,.jbq .bcs::-webkit-scrollbar{display:none}.jbq .bex,.jbq .bcp{flex:none}.jbq .brw{grid-template-columns:34px minmax(0,1fr) 14px;gap:6px 8px}.jbq .btg{grid-column:2/4;grid-row:2;justify-content:flex-start}.jbq .bcv{grid-column:4;grid-row:1}.jbq .bdg{grid-template-columns:minmax(0,1fr)}.jbq .bdg .bdx:last-child{grid-column:auto}.jbq .bq{max-width:none;min-width:0;flex-basis:100%}.jbq .bex{height:33px;line-height:33px;padding:.5px 11px 0;font-size:13px}.jbq .bcs{padding-bottom:3px}.jbq .bsv{order:3}}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .jbq{--bg:#22232e;--bg2:#2a2c39;--ink:#e8eaf2;--sub:#a3a9bb;--line:#383b4c;--pri:#7fa8ff;--pri2:#26314d;--prib:#3b4f80;--okb:#1b3229;--sh:0 4px 14px rgba(0,0,0,.35)}
:root:not([data-theme=light]) 
:root:not([data-theme=light]) .jbq .cdn{background:#1d3a2b;color:#7fdcaa}:root:not([data-theme=light]) .jbq .ctr{background:#3d2226;color:#f39aa1}:root:not([data-theme=light]) .jbq .crd{background:#30264a;color:#c4aaf7}:root:not([data-theme=light]) .jbq .cdd{background:#243149;color:#9fbcf0}:root:not([data-theme=light]) .jbq .cpv{background:#3a2c18;color:#f0c27a}:root:not([data-theme=light]) .jbq .cot{background:#2c303c;color:#b6bfd2}
:root:not([data-theme=light]) .jbq .cun,:root:not([data-theme=light]) .jbq .csy{background:#1d3442;color:#8fd0f0}
:root:not([data-theme=light]) .jbq .kms{background:#3a301a;color:#f0cd78}:root:not([data-theme=light]) .jbq .ktr{background:#3b2232;color:#f0a2cf}:root:not([data-theme=light]) .jbq .kjb{background:#2b2950;color:#b7b0ff}:root:not([data-theme=light]) .jbq .ksd{background:#2c2f3a;color:#b3b9c8}:root:not([data-theme=light]) .jbq .kcl{background:#352f22;color:#dcc596}:root:not([data-theme=light]) .jbq .kgc{background:#29331f;color:#b6d39a}:root:not([data-theme=light]) .jbq .kfe{background:#3d261c;color:#f3a786}
:root:not([data-theme=light]) .jbq .bmq{background:#332b1a;border-color:#56482a}:root:not([data-theme=light]) .jbq .bmq>b{color:#f0cd78}:root:not([data-theme=light]) .jbq .bch{border-left-color:#4a4f66}:root:not([data-theme=light]) .jbq .bmp{background:#2f3342}:root:not([data-theme=light]) .jbq .bmp i{border-color:#22232e}}
:root[data-theme=dark] .jbq{--bg:#22232e;--bg2:#2a2c39;--ink:#e8eaf2;--sub:#a3a9bb;--line:#383b4c;--pri:#7fa8ff;--pri2:#26314d;--prib:#3b4f80;--okb:#1b3229;--sh:0 4px 14px rgba(0,0,0,.35)}
:root[data-theme=dark] 
:root[data-theme=dark] .jbq .cdn{background:#1d3a2b;color:#7fdcaa}:root[data-theme=dark] .jbq .ctr{background:#3d2226;color:#f39aa1}:root[data-theme=dark] .jbq .crd{background:#30264a;color:#c4aaf7}:root[data-theme=dark] .jbq .cdd{background:#243149;color:#9fbcf0}:root[data-theme=dark] .jbq .cpv{background:#3a2c18;color:#f0c27a}:root[data-theme=dark] .jbq .cot{background:#2c303c;color:#b6bfd2}
:root[data-theme=dark] .jbq .cun,:root[data-theme=dark] .jbq .csy{background:#1d3442;color:#8fd0f0}
:root[data-theme=dark] .jbq .kms{background:#3a301a;color:#f0cd78}:root[data-theme=dark] .jbq .ktr{background:#3b2232;color:#f0a2cf}:root[data-theme=dark] .jbq .kjb{background:#2b2950;color:#b7b0ff}:root[data-theme=dark] .jbq .ksd{background:#2c2f3a;color:#b3b9c8}:root[data-theme=dark] .jbq .kcl{background:#352f22;color:#dcc596}:root[data-theme=dark] .jbq .kgc{background:#29331f;color:#b6d39a}:root[data-theme=dark] .jbq .kfe{background:#3d261c;color:#f3a786}
:root[data-theme=dark] .jbq .bmq{background:#332b1a;border-color:#56482a}:root[data-theme=dark] .jbq .bmq>b{color:#f0cd78}:root[data-theme=dark] .jbq .bch{border-left-color:#4a4f66}:root[data-theme=dark] .jbq .bmp{background:#2f3342}:root[data-theme=dark] .jbq .bmp i{border-color:#22232e}
.jbq .bjg{margin-bottom:16px}.jbq .bjh{display:flex;align-items:baseline;gap:8px;margin:2px 2px 8px}.jbq .bjh h3{margin:0;font-size:17px;white-space:nowrap}.jbq .bjn2{font-size:12.5px;color:var(--sub);white-space:nowrap}
.jbq .br.bjst{border:1.5px solid var(--prib);margin-bottom:8px}.jbq .br.bjst .bdt{padding-top:12px}.jbq .bjs{display:flex;align-items:center;gap:12px;width:100%;padding:12px 14px;border:0;background:var(--pri2);color:inherit;font-family:inherit;text-align:left;cursor:pointer}
.jbq .bjt{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}.jbq .bjt b{font-size:15px;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis}.jbq .bjt span{font-size:12.5px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jbq .bjc{display:flex;flex-direction:column;gap:2px;font-size:12.5px;color:var(--sub);text-align:right}.jbq .bjc span{white-space:nowrap;word-break:keep-all}
.jbq .bt.bfs{background:var(--pri);color:#fff;flex:none}.jbq .bt.bgt{background:#fff1cf;color:#8a5f00}.jbq .bno{font-style:normal;font-weight:700;color:var(--sub);font-size:12px;margin-right:6px;font-variant-numeric:tabular-nums}.jbq .bet{margin-top:8px}
@media(max-width:760px){.jbq .bjs{flex-wrap:wrap;gap:8px 10px}.jbq .bjt{flex:1 1 60%}.jbq .bjc{flex-basis:100%;text-align:left}}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .jbq .bt.bfs{color:#16203a}:root:not([data-theme=light]) .jbq .bt.bgt{background:#3a301a;color:#f0cd78}}
:root[data-theme=dark] .jbq .bt.bfs{color:#16203a}:root[data-theme=dark] .jbq .bt.bgt{background:#3a301a;color:#f0cd78}
/* 알약 글씨 가운데: 줄 높이 = 알약 높이 · 위 0.5px (Pretendard 로 80·90·100·125% 에서 잉크를 재서 정함 — 1.5px 은 1.2~1.6px 아래로 처짐) */
.jbq .bt.bt,.jbq .bsv.bsv{padding-top:.5px;padding-bottom:0}.jbq .bt.bn0.bn0,.jbq .blv.blv{padding-top:0}.jbq .bex.bex{padding-top:.5px}
`; document.head.appendChild(css);
  }
  function mount(el, ctx) {
    C = Object.assign({}, ctx || {}); addCss(); host = el;
    host.innerHTML = '<div class="jbq"><div class="bd" aria-live="polite"></div></div>';
    root = host.firstChild; body = root.querySelector('.bd');
    root.addEventListener('click', onClick); root.addEventListener('input', onInput);
    draw();
    if (!D) load().then(() => { draw(); openAt(); }, () => draw()); else openAt();
  }
  // 통합검색 등에서 바로 올 때 (약속: hub.js 의 JamHub.open)
  function openAt() {
    const o = window.JamOpenAt; if (!o || o.k !== 'quest' || o.tab !== 'bq' || !D || !body) return; window.JamOpenAt = null; const id = +o.q || 0, q = BY.get(id), j = (D.J || []).find(x => o.job ? x[0] === o.job : q && q[18] && x[4].includes(id));
    if (j) { S.back = 0; S.exp = -1; S.cat = 0; S.q = j[0]; S.open = 0; S.etc = false; draw(); if (id) openQuest(id, true); } // 직업 퀘스트: 그 직업 줄에서
    else if (id && D.Q.includes(q)) { S.q = ''; jump(id); } else if (o.job || q) { S.back = 0; S.exp = -1; S.cat = 0; S.q = o.job || q[1]; S.open = 0; draw(); }
    if (id) setTimeout(() => { const e = body && body.querySelector(`.br[data-bid="${id}"]`); if (e) window.JamHub.flash(e); }, 320);
  }
  addEventListener('jam:openat', openAt);
  function unmount() { clearTimeout(qT); if (root) { root.removeEventListener('click', onClick); root.removeEventListener('input', onInput); } root = body = null; }
  window.JamBlueQuest = { mount, unmount, load, _data: () => D };
})();
