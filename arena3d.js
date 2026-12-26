/* arena3d.js — 기믹 도식 3D 뷰어 + 편집기
 *
 * 평면도(SVG)를 그리는 draw(items) 와 같은 데이터를 받아서 Three.js 로 입체 필드를 그림.
 * - draw() 가 만든 <svg data-arena="N"> 옆에 "3D로 보기" 버튼을 자동으로 붙임.
 * - window.UWU({PH, RL, RN, raid}) 가 있으면 카드 정보(페이즈, 롤별 할 일, 시전 기술)를 같이 씀.
 * - 관리자(admin.js 로그인)는 3D 안에서 말·장판을 끌어서 옮기고 저장할 수 있음.
 *   편집 내용은 gh-pages 의 gimmick-edits.json 에 저장되고, 이력에서 이전 버전으로 되돌릴 수 있음.
 *
 * 좌표: SVG (x, y) → 3D (x, 0, y). 북쪽 = -z, 필드 반지름 = 100.
 *
 * 카드 데이터에 넣을 수 있는 추가 항목 (평면도에는 영향 없음)
 *   {seq:[{s:'설명', mv:{D1:[x,y]}, cast:'기술명', aggro:'T2'}, ...]}  재생 순서 직접 쓰기
 *   {aggro:'T2'}   어그로 잡는 탱커 (기본 T1). 머리 위 별 표시
 *   항목에 step:3   그 재생 단계(1부터)에서 나타남
 *   카드 자체의 cast:'기술명'  재생 때 시전 바에 뜨는 이름 (기본: 카드 영문 이름)
 */
(function () {
  'use strict';
  if (window.Arena3D) return;

  const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/+esm';
  const ORBIT_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js/+esm';
  const EDITS_FILE = 'gimmick-edits.json';

  const RC = { T: '#2f6fe4', H: '#2e9e55', D: '#d24545' };
  const BC = { '가루다': '#2f7d5b', '이프리트': '#d2552b', '타이탄': '#a07228', '알테마': '#14868c', '라하브레아': '#6b4bb0' };
  const RN0 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'];
  const FALLBACK = { '--lit': 'rgba(250,250,245,.85)', '--litS': 'rgba(200,200,190,.9)', '--shade': 'rgba(30,30,45,.80)', '--shadeS': 'rgba(10,10,20,.9)', '--warn': 'rgba(240,160,40,.30)', '--warnS': 'rgba(205,125,20,.85)',
    '--bad': 'rgba(226,64,52,.30)', '--badS': 'rgba(200,40,30,.8)',
    '--safe': 'rgba(40,170,90,.25)', '--safeS': 'rgba(30,140,70,.9)',
    '--buf': 'rgba(60,170,220,.25)', '--bufS': 'rgba(40,130,190,.9)',
    '--ink': '#141b2d', '--sub': '#525b70', '--card': '#ffffff', '--bg': '#fbfaf7',
    '--floor': '#ece7dc', '--rim': '#b9b1a1', '--line': '#dcd8cf'
  };
  const ZH = { bad: 10, safe: 5, buf: 7, warn: 4, lit: 0.6, shade: 0.6 }; // 장판 벽 높이
  // 애니메이션: 기본은 항상 켬 (회사 PC처럼 윈도우 '애니메이션 효과'가 꺼져 있어도 부드럽게).
  // 3D 화면 아래 '애니메이션' 스위치로 끌 수 있고, 끈 상태는 브라우저에 기억됨
  let REDUCED = false;
  try { REDUCED = localStorage.getItem('jamkeon.motion') === 'off'; } catch (e) {}

  /* ---------- 좌표 헬퍼 (평면도와 동일) ---------- */
  const P = (a, d) => { const r = a * Math.PI / 180; return [Math.sin(r) * d, -Math.cos(r) * d]; };
  const xy = v => (v.length === 2 && v.pol ? P(v[0], v[1]) : v);
  // at · xy 가 없는 항목(on:'H1' 로 사람을 따라다니는 장판 등): 따라가는 사람의 시작 자리(ON_AT) → 없으면 가운데
  let ON_AT = null;
  const at = o => (o.xy ? o.xy : o.at ? P(o.at[0], o.at[1]) : (ON_AT && (typeof o.on === 'string' || typeof o.chase === 'string') && ON_AT(typeof o.on === 'string' ? o.on : o.chase)) || [0, 0]);
  const strip = s => String(s == null ? '' : s).replace(/<[^>]+>/g, '');
  const htmlText = s => { const d = document.createElement('div'); d.innerHTML = String(s == null ? '' : s); return d.textContent.trim(); };
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const r1 = v => Math.round(v * 2) / 2;
  // 나침반 각도(북 0°, 시계방향). dx 동쪽+, dy 남쪽+
  const compass = (dx, dy) => (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360;

  /* ---------- 로딩 멘트 ---------- */
  const MEMBERS = ['초코보', '모그리', '뚱보 초코보', '카벙클', '톤베리', '나마즈', '선인장'];
  // 받침 있으면 a, 없으면 b (이/가, 을/를, 과/와). 영문 이름은 읽는 소리 기준
  const LATIN_BATCHIM = { ember: false };
  function josa(w, a, b) {
    const ch = w.charCodeAt(w.length - 1);
    let has;
    if (ch >= 0xAC00 && ch <= 0xD7A3) has = (ch - 0xAC00) % 28 !== 0;
    else has = !!LATIN_BATCHIM[w.toLowerCase()];
    return w + (has ? a : b);
  }
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const LINES = [
    (m, r) => `${josa(m, '이', '가')} ${r}에게 따귀를 때렸습니다!`,
    (m, r) => `${josa(m, '이', '가')} ${r} 장판을 밟고 누웠습니다!`,
    (m, r) => `${josa(m, '이', '가')} ${josa(r, '을', '를')} 보고 생존기를 전부 눌렀습니다!`,
    (m, r) => `${josa(m, '이', '가')} ${r} 앞에서 탱교를 까먹었습니다!`,
    (m, r) => `${josa(m, '이', '가')} ${r}에게 도발을 걸었습니다! (탱커 아님)`,
    (m, r) => `${josa(m, '이', '가')} 벽에 박혔습니다. ${josa(r, '이', '가')} 웃고 있습니다.`,
    (m, r) => `${josa(m, '이', '가')} ${r} 쉐어에서 혼자 도망쳤습니다!`,
    (m, r) => `${josa(m, '이', '가')} ${r} 전멸기 직전에 LB를 아꼈습니다!`,
    (m, r) => `${josa(m, '이', '가')} 오늘도 ${r}에게 전멸했습니다!`,
    (m, r, m2) => `${josa(m, '이', '가')} ${m2}에게 ${r} 장판을 넘겨줬습니다!`,
    (m, r, m2) => `${josa(m, '과', '와')} ${josa(m2, '이', '가')} ${r} 앞에서 같은 쪽으로 피했습니다!`
  ];
  function loadingLine(meta, items) {
    // 상대 = 이 카드(없으면 그 레이드 아무 카드)에 나오는 보스 이름 · 레이드 이름은 마지막 수단
    const bossOf = d => { const o = (d || []).find(x => x && x.b && (BC[x.b] || (x.r || 11) >= 9)); return o ? String(o.b).split(/[#:]/)[0].trim() : ''; };
    let raid = bossOf(items);
    if (!raid && meta && meta.ph) for (const c of meta.ph.cards || []) { raid = bossOf(c.d); if (raid) break; }
    raid = raid || (meta && meta.ph.raid) || (window.UWU && window.UWU.raid) || '보스';
    // 나 = 로그인한 사람 닉네임(없으면 공대원 중 아무나)
    let me = ''; try { const u = window.JamAuth && window.JamAuth.user; me = (u && u.nick) || ''; } catch (e) { me = ''; }
    const m = me || pick(MEMBERS); const pool = MEMBERS.filter(x => x !== m); const m2 = pick(pool.length ? pool : MEMBERS);
    return pick(LINES)(m, raid, m2);
  }

  /* ---------- 색 해석: var(--x), light-dark() 모두 실제 색으로 ---------- */
  let probe;
  function resolveColor(c, fb) {
    if (!c) return parseRGBA(fb || '#888');
    let raw = String(c).trim();
    const m = raw.match(/^var\((--[\w-]+)\s*(?:,\s*(.+))?\)$/);
    if (m) {
      const v = getComputedStyle(document.documentElement).getPropertyValue(m[1]).trim();
      raw = v || m[2] || FALLBACK[m[1]] || fb || '#888';
    }
    if (!probe) { probe = document.createElement('i'); probe.style.display = 'none'; document.body.appendChild(probe); }
    probe.style.color = '';
    probe.style.color = raw;
    if (!probe.style.color) probe.style.color = fb || (m && FALLBACK[m[1]]) || '#888';
    return parseRGBA(getComputedStyle(probe).color);
  }
  function parseRGBA(s) {
    const hx = String(s).trim().match(/^#([0-9a-f]{6}|[0-9a-f]{3})$/i); // '#3d8fe0' 같은 색도 바로 읽음 (전에는 숫자만 골라 읽어 징 빛 기둥이 검게 나옴)
    if (hx) { const h = hx[1].length === 3 ? hx[1].replace(/./g, '$&$&') : hx[1], v = i => parseInt(h.slice(i, i + 2), 16); s = `rgb(${v(0)},${v(2)},${v(4)})`; }
    const n = String(s).match(/[\d.]+/g) || [128, 128, 128];
    const r = +n[0], g = +n[1], b = +n[2], a = n[3] == null ? 1 : +n[3];
    return { r, g, b, a, hex: '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join(''), css: `rgba(${r},${g},${b},${a})` };
  }

  /* ---------- 레지스트리: draw() 에서 호출 ---------- */
  const REG = (window.__arena = window.__arena || []);
  window.Arena3D = { _stepSkill: (c, i, r) => stepSkill(c, i, r), _stepKind: (c, i, r) => stepKind(c, i, r),
    open: (items, opts) => open(items, opts), register: items => REG.push(items) - 1,
    // 페이즈 연속 재생: 그 페이즈 첫 기믹부터 끝까지 이어서
    // 레이드 전체 연속 재생: 첫 페이즈 첫 기믹부터 마지막 페이즈 끝까지
    playAll: pid => { const u = U(); const ph = u && u.PH.find(p => p.id === pid); if (!ph || !ph.cards.length) return; CONT = true; CONT_PHASE = null; CARRY = null; open(ph.cards[0].d, { autoplay: true }); goFull(); },
    playPhase: pid => { const u = U(); const ph = u && u.PH.find(p => p.id === pid); if (!ph || !ph.cards.length) return; CONT = true; CONT_PHASE = pid; CARRY = null; open(ph.cards[0].d, { autoplay: true }); goFull(); }
  };

  /* ---------- 시전 바 기술 이름: 한국 서버 표기 ---------- */
  const KO_CAST = {
    'incinerate': '소각', 'vulcan burst': '폭렬 난사', 'eruption': '용암 분출', 'searing wind': '열풍', 'hellfire': '지옥의 화염',
    'radiant plume': '광휘의 불기둥', 'crimson cyclone': '진홍 회오리', 'infernal nails': '염옥의 말뚝', 'infernal nail': '염옥의 말뚝', 'infernal fetters': '염옥의 사슬',
    'landslide': '산사태', 'weight of the land': '대지의 무게', 'geocrush': '대지 붕괴', 'earthen fury': '대지의 분노', 'upheaval': '대격진', 'tumult': '격진',
    'rock buster': '바위 쪼개기', 'mountain buster': '산 쪼개기', 'granite gaol': '화강암 감옥', 'bomb boulders': '바위폭탄', 'rock throw': '바위 던지기',
    'slipstream': '반동 기류', 'downburst': '하강 기류', 'mistral song': '삭풍의 노래', 'mistral shriek': '삭풍의 비명', 'friction': '바람의 칼날',
    'aerial blast': '대기 폭발', 'feather rain': '깃털비', 'wicked wheel': '마녀의 수레바퀴', 'wicked tornado': '마녀의 회오리', 'eye of the storm': '태풍의 눈',
    'flare': '플레어', 'holy': '홀리', 'meteor': '메테오'
  };
  // 'Crimson Cyclone ×4', 'Hellfire → Radiant Plume #1', 'Slipstream / Mistral Song' → 첫 기술을 한국어로. 모르면 카드 제목 첫 부분(한국어)
  function koCast(name, card) {
    const first = String(name || '').split(/\s*(?:\/|→|->)\s*/)[0].replace(/\(.*?\)|[×x]\s*\d+|#\d+/g, '').trim().toLowerCase();
    if (KO_CAST[first]) return KO_CAST[first];
    { const k = window.JamKoCast && window.JamKoCast(String(name || '').split(/\s*(?:\/|→|->)\s*/)[0]); if (k) return k; }
    if (/[가-힣]/.test(name)) return name;
    const h = card ? htmlText(card.h).split('·')[0].trim() : '';
    return h || name;
  }

  // 공략 순서 각 줄의 굵은 제목 앞에 붙일 [기술 이름]: 그 줄에 나오는 보스 기술 → 없으면 그 줄이 재생하는 장면의 시전 → 없으면 카드의 대표 기술
  const SKN = new Map();
  function skillNames() {
    if (SKN.size) return SKN;
    const AE = window.JAM_AB_EN || {}; Object.keys(AE).forEach(k => { if (/[가-힣]/.test(k)) SKN.set(String(AE[k]).toLowerCase(), k); });
    Object.keys(KO_CAST).forEach(k => SKN.set(k, KO_CAST[k]));
    const CK = window.JAM_CAST_KO || {}; Object.keys(CK).forEach(k => { if (!SKN.has(k)) SKN.set(k, CK[k]); }); return SKN;
  }
  function cardSkills(c) {
    const M = skillNames(), out = [];
    const add = n => { n = String(n || '').trim(); if (n && !out.includes(n)) out.push(n); };
    const enOf = t => String(t || '').split(/\s*(?:\/|→|->|·|,|\+)\s*/).map(x => x.replace(/\(.*?\)|[×x]\s*\d+|#\d+/g, '').trim().toLowerCase()).filter(Boolean);
    enOf(htmlText(c.cast)).concat(enOf(htmlText(c.en))).forEach(e => { if (M.get(e)) add(M.get(e)); });
    (c.d || []).forEach(o => (o.seq || []).forEach(f => { if (f.cast) { const k = koCast(f.cast, null); if (/[가-힣]/.test(k)) add(k); } }));
    return out;
  }
  function findSk(t, CS) { const M = skillNames(), all = CS.concat([...new Set(M.values())].filter(n => n.length >= 3 && !CS.includes(n)));
    let best = null, bp = 1e9; all.forEach(n => { const k = t.indexOf(n); if (k >= 0 && (k < bp || (k === bp && n.length > best.length))) { best = n; bp = k; } }); return best; }
  function stepSkill(c, i, raw) {
    if (c.cast === '' || /^(추천 |준비)/.test(htmlText(c.h))) return ''; // 준비·추천 징 카드: 기술 태그 안 붙임
    const CS = cardSkills(c), sp = window.JamMit && window.JamMit.splitStep ? window.JamMit.splitStep(raw) : { head: raw };
    const h = findSk(htmlText(sp.head), CS); if (h) return h; // 굵은 제목에 기술 이름이 있으면 그것
    const GIM = { '말뚝': '염옥의 말뚝' }, ht = htmlText(c.h); for (const k in GIM) if (ht.startsWith(k) || htmlText(sp.head).includes(k)) return GIM[k]; // 기술 이름 대신 물건 이름으로 부르는 기믹
    const sq = c.seqMap && c.seqMap[i]; if (sq != null) { let n = 0; for (const o of c.d || []) for (const f of o.seq || []) { n++; if (n === sq && f.cast) return koCast(f.cast, c); } }
    if (c._sk0 == null) { // 카드 대표: 시전 칸 → 카드에서 가장 많이 나오는 기술 → 장면 시전
      const M = skillNames(), en = String(htmlText(c.cast) || '').split(/\s*(?:\/|→|->)\s*/)[0].replace(/\(.*?\)|[×x]\s*\d+|#\d+/g, '').trim().toLowerCase();
      let k0 = M.get(en) || '';
      if (!k0) { const cnt = new Map(); [htmlText(c.h)].concat((c.steps || []).map(htmlText)).forEach(t => { const f = findSk(t, CS); if (f) cnt.set(f, (cnt.get(f) || 0) + 1); }); k0 = [...cnt].sort((x, y) => y[1] - x[1])[0]; k0 = k0 ? k0[0] : (CS[0] || ''); }
      // 기술이 안 잡히는 카드는 접두어를 안 붙임 (카드 제목 앞부분 「1단계 순서」 같은 게 기술처럼 붙던 문제)
      c._sk0 = k0; }
    return c._sk0;
  }
  // 그 줄이 기술이 터지는 순간(cast)인지, 그 전에 자리 잡는 준비(prep)인지
  const EFX = /피해|넉백|터지|터짐|폭발|떨어지|떨어짐|착지|맞으면|맞음|맞는|시전|탱버|전체 공격|장판이 (깔|생기|뜨|보)|덮음|돌진|직선|부채꼴|원형|쉐어|연속|\d+회|발동|날아|밀려|사라졌|솟아|부서질/;
  const PRP = /모여|모임|모이|서기|서 있|끌고|끌어|붙기|붙어|대기|기다|미리|전에|자리|이동|쪽으로|배치|정면은|위치|준비|대비|빠져|흩어|정함|맡고|담당|교대|돌림/;
  function stepKind(c, i, raw) {
    const sp = window.JamMit && window.JamMit.splitStep ? window.JamMit.splitStep(raw) : { head: raw }, sk = stepSkill(c, i, raw), hd = htmlText(sp.head).replace(/[\s.:]+$/, '');
    if (sk && hd.replace(/\s/g, '') === sk.replace(/\s/g, '')) return 'cast'; // 「산사태: …」처럼 기술 이름이 제목 = 기술 설명
    const e = EFX.test(hd), p = PRP.test(hd);
    if (e && !p) return 'cast'; if (p && !e) return 'prep'; if (e && p) return /전에|미리|대비|준비|기다|대기|있다가/.test(hd) || hd.search(PRP) < hd.search(EFX) ? 'prep' : 'cast';
    const sq = c.seqMap && c.seqMap[i]; if (sq != null) { let n = 0, f0 = null, castAt = []; for (const o of c.d || []) for (const f of o.seq || []) { n++; if (n === sq) f0 = f; if (f.cast) castAt.push(n); } if (f0 && f0.cast) return 'cast'; if (castAt.some(k => k > sq)) return 'prep'; }
    const all = (c.steps || []).map(x => { const s2 = window.JamMit && window.JamMit.splitStep ? window.JamMit.splitStep(x) : { head: x }; return EFX.test(htmlText(s2.head)); }), fc = all.indexOf(true);
    return fc >= 0 && i < fc ? 'prep' : 'cast';
  }
  /* ---------- 카드 정보 (window.UWU) ---------- */
  const U = () => (window.JamNotes && window.UWU && window.UWU.PH) ? window.JamNotes.all() : (window.UWU && window.UWU.PH ? window.UWU : null);
  function metaOf(items) {
    const u = U(); if (!u) return null;
    for (const ph of u.PH) {
      const ci = ph.cards.findIndex(c => c.d === items);
      if (ci >= 0) return { ph, ci, c: ph.cards[ci], key: ph.id + ':' + ci, roles: ((u.RL || {})[ph.id] || [])[ci] || null, rn: u.RN || RN0 };
    }
    return null;
  }
  // 같은 노트 묶음(절테마 / 극 이프리트 …) 안에서만 이전·다음·연속 재생
  const allCards = ref => { const u = U(); if (!u) return []; const m = ref && metaOf(ref), set = m ? m.ph.set : null; return u.PH.filter(ph => !set || ph.set === set).flatMap(ph => ph.cards.map(c => c.d)); };

  /* ---------- 편집 저장 (gimmick-edits.json) ----------
   * { "garuda:0": { "3": {xy:[x,y]}, "5": {a:[x,y], b:[x,y]}, "7": {ar:[[x,y],[x,y]]} } }
   * 키 = 페이즈id:카드번호, 그 안의 키 = d 배열 안의 항목 번호. 원본 데이터 위에 덮어씀. */
  let EDITS = {}, SAVED = {};
  const ORIG = new Map();
  const cloneItems = v => {
    if (Array.isArray(v)) { const a = v.map(cloneItems); if (v.pol) a.pol = 1; return a; }
    if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = cloneItems(v[k]); return o; }
    return v;
  };
  function snapshotOrig() {
    const u = U(); if (!u) return false;
    u.PH.forEach(ph => ph.cards.forEach((c, ci) => { const k = ph.id + ':' + ci; if (!ORIG.has(k)) ORIG.set(k, cloneItems(c.d)); }));
    return true;
  }
  function applyCard(ph, ci) {
    const k = ph.id + ':' + ci, d = ph.cards[ci].d, base = ORIG.get(k); if (!base) return;
    const patch = EDITS[k] || {};
    d.length = 0;
    cloneItems(base).forEach((o, i) => {
      const p = patch[i];
      if (p) {
        if (p.xy) { delete o.at; o.xy = p.xy.slice(); }
        if (p.a) { o.a = p.a.slice(); o.b = p.b.slice(); }
        if (p.ar) o.ar = p.ar.map(q => q.slice());
        if (p.te) o.te = p.te.map(q => q.slice());
        if (p.dir != null) o.dir = p.dir;
        ['len', 'r', 'w'].forEach(f => { if (p[f] != null) o[f] = p[f]; });
      }
      d.push(o);
    });
  }
  function applyAll() { const u = U(); if (!u) return; u.PH.forEach(ph => ph.cards.forEach((c, ci) => applyCard(ph, ci))); }
  // 평면도 다시 그리기
  function refresh2D() {
    const u = U(); if (!u || !u.draw) return;
    document.querySelectorAll('svg[data-arena]').forEach(svg => {
      const items = REG[+svg.getAttribute('data-arena')]; if (!items || !metaOf(items)) return;
      const t = document.createElement('template'); t.innerHTML = u.draw(items).trim();
      const n = t.content.firstElementChild; if (!n) return;
      const style = svg.getAttribute('style'); if (style) n.setAttribute('style', style);
      n.setAttribute('data-a3d', '1');
      svg.replaceWith(n);
    });
  }
  async function loadEdits() {
    try {
      const A = window.JamAdmin;
      let txt = null;
      if (A && A.on) txt = await A.get(EDITS_FILE);
      else { const r = await fetch(EDITS_FILE, { cache: 'no-cache' }); if (r.ok) txt = await r.text(); }
      const j = txt ? JSON.parse(txt) : {};
      EDITS = j && typeof j === 'object' ? j : {};
    } catch (e) { EDITS = {}; }
    SAVED = JSON.parse(JSON.stringify(EDITS));
    if (Object.keys(EDITS).length) { applyAll(); refresh2D(); }
  }
  (function bootEdits(n) {
    if (snapshotOrig()) loadEdits();
    else if (n < 100) setTimeout(() => bootEdits(n + 1), 100);
  })(0);

  /* ---------- 롤 정보 (할 일 · 주의 · 왜? · 관련 용어) ---------- */
  // 용어 풀이는 그 기믹이 속한 노트 묶음 것만 (절테마 용어가 극 토벌전에 섞이지 않게)
  function glFor(key) {
    const u = U(); if (!u) return [];
    const ph = key && u.PH.find(p => p.id === String(key).split(':')[0]);
    if (ph && ph.set && window.JamNotes && window.JamNotes.bySet) { const st = window.JamNotes.bySet(ph.set); if (st) return st.GL || []; }
    return key ? [] : (u.GL || []);
  }
  function whyFor(key, role) {
    const ed = (EDITS[key] || {})._why;
    if (ed && ed[role] != null) return ed[role];
    const u = U(); return ((u && u.RW || {})[key] || {})[role] || '';
  }
  function roleRow(key, role) {
    const u = U(); if (!u) return null;
    const [pid, ci] = key.split(':'), ph = u.PH.find(p => p.id === pid);
    const ri = (u.RN || RN0).indexOf(role);
    const row = ((u.RL || {})[pid] || [])[+ci];
    return { ph, row: row && ri >= 0 ? row[ri] : null };
  }
  const hasWhy = (key, role) => !!whyFor(key, role);
  function buildRoleInfo(key, role, { editable, onInput, compact } = {}) {
    const f = document.createDocumentFragment();
    const info = roleRow(key, role) || {};
    if (compact) return buildWhyOnly(key, role);
    const head = document.createElement('div');
    const t = document.createElement('b'); t.className = 't'; t.textContent = role; t.style.background = RC[role[0]] || '#666';
    const ph = document.createElement('span'); ph.style.cssText = 'font-size:12px;opacity:.7;font-weight:700';
    ph.textContent = info.ph ? `${info.ph.name} · 이 기믹에서 할 일` : '할 일';
    head.append(t, ph); f.appendChild(head);
    const duty = info.row ? htmlText(info.row[0]) : '', warn = info.row && info.row[1] ? htmlText(info.row[1]) : '';
    const p = document.createElement('p'); p.style.margin = '6px 0 0'; p.textContent = duty || '이 기믹에 따로 적힌 역할 없음'; f.appendChild(p);
    if (warn) { const w = document.createElement('div'); w.style.cssText = 'color:#c0392b;font-size:13px;margin-top:4px'; w.textContent = '⚠ ' + warn; f.appendChild(w); }
    const why = whyFor(key, role);
    const wb = document.createElement('div'); wb.className = 'a3d-why';
    const wt = document.createElement('b'); wt.textContent = '왜?'; wb.appendChild(wt);
    if (editable) {
      const ta = document.createElement('textarea'); ta.value = why; ta.placeholder = `${role}${(r => { const c = r.charCodeAt(r.length - 1); return c >= 0xAC00 && c <= 0xD7A3 ? ((c - 0xAC00) % 28 ? '이' : '가') : /[013678lmnr]$/i.test(r) ? '이' : '가'; })(String(role))} 이렇게 움직이는 이유를 적기 (저장을 눌러야 반영)`;
      ta.setAttribute('aria-label', `${role} 이유`);
      ta.addEventListener('input', () => onInput && onInput(ta.value));
      wb.appendChild(ta);
    } else {
      const wp = document.createElement('div'); wp.textContent = why || '아직 적힌 이유 없음'; if (!why) wp.className = 'none'; wb.appendChild(wp);
    }
    f.appendChild(wb);
    const gl = glFor(key);
    const text = duty + ' ' + warn + ' ' + why, hits = [];
    [...gl].sort((x, y) => y[0].length - x[0].length).forEach(g => { if (hits.length < 3 && text.includes(g[0]) && !hits.some(h => h[0].includes(g[0]))) hits.push(g); });
    if (hits.length) {
      const ul = document.createElement('ul'); ul.className = 'a3d-gl';
      hits.forEach(g => { const li = document.createElement('li'); const b = document.createElement('b'); b.textContent = htmlText(g[1]) + ': '; li.append(b, htmlText(g[2])); ul.appendChild(li); });
      f.appendChild(ul);
    }
    return f;
  }
  // 각주용: 할 일은 이미 보이니 "왜?"와 관련 용어만
  function buildWhyOnly(key, role) {
    const f = document.createDocumentFragment(), info = roleRow(key, role) || {};
    const why = whyFor(key, role);
    const p = document.createElement('div'); p.innerHTML = '<b class="lb">왜?</b> '; p.append(why || '아직 적힌 이유 없음'); f.appendChild(p);
    const duty = info.row ? htmlText(info.row[0]) + ' ' + htmlText(info.row[1] || '') : '';
    glossInto(f, duty + ' ' + why, key);
    return f;
  }
  function glossInto(f, text, key) {
    const gl = glFor(key), hits = [];
    [...gl].sort((x, y) => y[0].length - x[0].length).forEach(g => { if (hits.length < 3 && text.includes(g[0]) && !hits.some(h => h[0].includes(g[0]))) hits.push(g); });
    if (!hits.length) return;
    const ul = document.createElement('ul'); ul.className = 'a3d-gl';
    hits.forEach(g => { const li = document.createElement('li'); const b = document.createElement('b'); b.textContent = htmlText(g[1]) + ': '; li.append(b, htmlText(g[2])); ul.appendChild(li); });
    f.appendChild(ul);
  }
  // 공략 문장(번호) 하나에 대한 설명: 직접 적은 이유(SW) + 문장에 나온 롤의 "왜?" + 문장에 나온 용어
  function stepParts(key, idx) {
    const u = U(); if (!u) return null;
    const [pid, ci] = key.split(':'), ph = u.PH.find(p => p.id === pid), card = ph && ph.cards[+ci];
    if (!card || !card.steps || card.steps[idx] == null) return null;
    const text = htmlText(card.steps[idx]);
    const ed = (EDITS[key] || {})._swhy;
    const own = ed && ed[idx] != null ? ed[idx] : (((u.SW || {})[key] || {})[idx] || '');
    const roles = [...new Set(text.match(/\b[THD][1-4]\b/g) || [])];
    const byText = new Map();
    roles.forEach(r => { const w = whyFor(key, r); if (w) byText.set(w, (byText.get(w) || []).concat(r)); });
    const gl = glFor(key), hits = [];
    [...gl].sort((x, y) => y[0].length - x[0].length).forEach(g => { if (hits.length < 3 && text.includes(g[0]) && !hits.some(h => h[0].includes(g[0]))) hits.push(g); });
    return { ph, own, reasons: [], hits: [] };
  }
  // 줄의 「왜?」는 직접 적은 이유(sw)가 있을 때만: 롤 이유 · 용어 풀이를 자동으로 붙이지 않음
  const hasStepWhy = (key, idx) => { const s = stepParts(key, idx); return !!(s && s.own); };
  function buildStepInfo(key, idx) {
    const f = document.createDocumentFragment(), sp = stepParts(key, idx); if (!sp) return f;
    const head = document.createElement('b'); head.className = 'lb'; head.textContent = '왜?'; f.appendChild(head);
    if (sp.own) { const p = document.createElement('p'); p.style.margin = '6px 0 0'; p.textContent = sp.own; f.appendChild(p); }
    sp.reasons.forEach(([rs, w]) => {
      const d = document.createElement('div'); d.style.cssText = 'margin-top:8px';
      rs.forEach(r => { const t = document.createElement('b'); t.className = 't'; t.textContent = r; t.style.background = RC[r[0]] || '#666'; d.appendChild(t); });
      const p = document.createElement('div'); p.style.marginTop = '3px'; p.textContent = w; d.appendChild(p); f.appendChild(d);
    });
    if (sp.hits.length) {
      const ul = document.createElement('ul'); ul.className = 'a3d-gl'; ul.style.cssText = 'margin-top:8px;padding-top:8px;border-top:1px dashed var(--line,#dddbe2)';
      sp.hits.forEach(g => { const li = document.createElement('li'); const b = document.createElement('b'); b.textContent = htmlText(g[1]) + ': '; li.append(b, htmlText(g[2])); ul.appendChild(li); });
      f.appendChild(ul);
    }
    if (!sp.own && !sp.reasons.length && !sp.hits.length) { const p = document.createElement('p'); p.style.margin = '6px 0 0'; p.textContent = '아직 적힌 이유 없음'; f.appendChild(p); }
    return f;
  }
  // data-why="페이즈:카드|롤" 또는 "페이즈:카드|#문장번호" 를 누르면 그 아래로 각주가 펼쳐짐 (다시 누르면 접힘)
  function toggleNote(el) {
    const box = el.tagName === 'LI' ? el : (el.lastElementChild || el);
    const open = [...box.children].find(c => c.classList && c.classList.contains('jam-fn'));
    if (open) {
      open.classList.remove('open'); el.classList.remove('fn-open');
      const done = () => open.remove();
      if (REDUCED) done(); else { open.addEventListener('transitionend', done, { once: true }); setTimeout(done, 450); }
      return;
    }
    const [key, role] = (el.getAttribute('data-why') || '').split('|'); if (!key || !role || !/^\w+:\d+$/.test(key)) return;
    const fn = document.createElement('div'); fn.className = 'jam-fn';
    const inner = document.createElement('div'); inner.className = 'in';
    inner.appendChild(role[0] === '#' ? buildStepInfo(key, +role.slice(1)) : buildWhyOnly(key, role));
    fn.appendChild(inner); box.appendChild(fn); el.classList.add('fn-open');
    requestAnimationFrame(() => requestAnimationFrame(() => fn.classList.add('open')));
  }
  document.addEventListener('click', e => {
    const t = e.target;
    if (!t.closest || t.closest('button.why, a, button, input, textarea, select')) return;
    const el = t.closest('[data-why]');
    if (el && el.classList.contains('has-why')) toggleNote(el);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = e.target.closest && e.target.closest('[data-why].has-why');
    if (el && e.target === el && !el.closest('dialog.a3d')) { e.preventDefault(); toggleNote(el); }
  });
  const pageHide = () => {};
  // 노트 쪽 롤 표시에 별표(*) 붙이기: data-why 가 있고 이유가 적힌 롤
  function markStars() {
    document.querySelectorAll('[data-why]:not([data-star])').forEach(el => {
      const [key, role] = el.getAttribute('data-why').split('|');
      if (!U()) return;
      if (!key || !role || !/^\w+:\d+$/.test(key)) return; // 아직 값이 안 채워진 표시
      el.setAttribute('data-star', '1');
      if (role[0] === '#' ? hasStepWhy(key, +role.slice(1)) : hasWhy(key, role)) { el.classList.add('has-why'); if (!el.hasAttribute('tabindex')) el.tabIndex = 0; }
    });
  }

  /* ---------- 스타일 ---------- */
  const css = `
.a3d-btn{display:flex;align-items:center;gap:6px;margin:10px auto 0;padding:6px 14px;min-height:36px;border-radius:999px;
  border:1px solid color-mix(in srgb,currentColor 28%,transparent);background:transparent;color:inherit;font:inherit;font-size:13px;font-weight:700;cursor:pointer}
.a3d-btn:hover{background:color-mix(in srgb,currentColor 8%,transparent)}
.a3d-btn:focus-visible{outline:3px solid color-mix(in srgb,currentColor 50%,transparent);outline-offset:2px}
.a3d-btn svg{width:16px!important;height:16px!important;max-width:none!important;margin:0!important;display:inline!important}
dialog.a3d{border:0;padding:0;margin:auto;width:min(1200px,100vw - 24px);height:min(860px,100dvh - 24px);max-width:none;max-height:none;border-radius:18px;
  background:var(--a3d-bg);color:var(--a3d-ink);box-shadow:0 30px 80px rgba(0,0,0,.35);overflow:hidden;font-family:inherit}
dialog.a3d::backdrop{background:rgba(10,12,20,.55)}
.a3d-rz{position:absolute;right:2px;bottom:2px;width:18px;height:18px;cursor:nwse-resize;z-index:40;touch-action:none;opacity:.55;background:linear-gradient(135deg,transparent 50%,var(--a3d-sub) 50%,var(--a3d-sub) 58%,transparent 58%,transparent 70%,var(--a3d-sub) 70%,var(--a3d-sub) 78%,transparent 78%)}
.a3d-rz:hover{opacity:1}
.a3d-in:fullscreen~.a3d-rz,.a3d-in:fullscreen .a3d-rz{display:none}
@media(max-width:640px){.a3d-rz{display:none}}
.a3d-in:fullscreen{width:100vw;height:100vh;background:var(--a3d-bg);color:var(--a3d-ink);position:relative;grid-template-rows:auto minmax(0,1fr)}
.a3d-in:fullscreen .a3d-bar{position:absolute;left:0;right:0;bottom:0;z-index:20;background:color-mix(in srgb,var(--a3d-bg) 94%,transparent);transition:transform .4s cubic-bezier(.2,.8,.2,1),opacity .4s}
.a3d-in:fullscreen.idle .a3d-bar{transform:translateY(100%);opacity:0;pointer-events:none}
.a3d-in:fullscreen.barhide .a3d-bar{transform:translateY(100%);opacity:0;pointer-events:none}
.a3d-in.barhide:not(:fullscreen) .a3d-bar{display:none}
.a3d-in:fullscreen:not(.idle):not(.barhide) .a3d-side{bottom:calc(var(--a3d-barh,0px) + 12px)}
.a3d-in:fullscreen .a3d-side{transition:bottom .4s cubic-bezier(.2,.8,.2,1)}
.a3d-in:fullscreen.idle{cursor:none}
.a3d-in:fullscreen.idle .a3d-hint{opacity:0;transition:opacity .4s}
.a3d-in:-webkit-full-screen{width:100vw;height:100vh;background:var(--a3d-bg)}
.a3d-keys{position:absolute;left:50%;bottom:58px;z-index:6;display:flex;align-items:center;gap:8px;padding:8px 16px 8px 8px;border-radius:999px;transform:translate(-50%,10px);opacity:0;pointer-events:none;font:700 13px/1 "Pretendard Variable",Pretendard,system-ui,sans-serif;color:var(--a3d-ink,#16151a);background:color-mix(in srgb,var(--a3d-bg,#fff) 45%,transparent);border:1px solid rgba(255,255,255,.7);-webkit-backdrop-filter:blur(16px) saturate(1.6);backdrop-filter:blur(16px) saturate(1.6);box-shadow:0 16px 36px -18px rgba(20,30,70,.55),inset 0 1px 0 rgba(255,255,255,.6);transition:opacity .5s,transform .5s cubic-bezier(.2,.8,.2,1)}
.a3d-keys.on{opacity:1;transform:translate(-50%,0)}
.a3d-keys kbd{display:grid;place-items:center;width:28px;height:28px;padding:0;box-sizing:border-box;border-radius:8px;font:800 14px/1 system-ui,sans-serif;color:inherit;background:color-mix(in srgb,#fff 60%,transparent);border:1px solid rgba(255,255,255,.85);box-shadow:0 2px 0 rgba(20,30,70,.18)}
.a3d-keys kbd svg{display:block}.a3d-keys span{margin-left:4px;white-space:nowrap;line-height:28px;height:28px;display:block;padding-top:1px;box-sizing:border-box}
.a3d-in{display:grid;grid-template-rows:auto minmax(0,1fr) auto;height:100%}
.a3d-hd{display:flex;align-items:center;gap:8px;padding:12px 16px;border-bottom:1px solid var(--a3d-line)}
.a3d-hd h2{font-size:17px;line-height:1.3;margin:0;font-weight:800;flex:1;min-width:0}
.a3d-hd small{display:block;font-size:12px;font-weight:500;color:var(--a3d-sub)}
.a3d-x{flex:none;width:40px;height:40px;border-radius:10px;border:1px solid var(--a3d-line);background:transparent;color:inherit;font-size:20px;cursor:pointer}
.a3d-stage{position:relative;min-height:0;touch-action:none}.a3d-tint{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .5s,background .5s;mix-blend-mode:multiply;z-index:1}
.a3d-flash{position:absolute;inset:0;pointer-events:none;opacity:0;z-index:1}
.a3d-boltfl{position:absolute;inset:0;pointer-events:none;opacity:0;z-index:1;background:radial-gradient(ellipse at center,rgba(255,246,200,.55) 0%,rgba(255,226,120,.9) 100%)}
.a3d-flash.on.hit{background:radial-gradient(ellipse at center,transparent 45%,color-mix(in srgb,var(--a3d-fc) 55%,transparent) 100%);box-shadow:inset 0 0 90px 14px var(--a3d-fc);animation:a3dFlash .8s ease-out forwards}
.a3d-flash.on.flash{background:var(--a3d-fc);mix-blend-mode:screen;animation:a3dFlashW .8s ease-out forwards}
@keyframes a3dFlash{0%{opacity:0}18%{opacity:.9}100%{opacity:0}}@keyframes a3dFlashW{0%{opacity:0}12%{opacity:.75}100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.a3d-flash.on.hit,.a3d-flash.on.flash{animation-duration:.5s}}
.a3d-stage canvas{display:block;width:100%!important;height:100%!important;outline:none}
.a3d-stage.editing canvas{cursor:grab}
.a3d-handles{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:3}
.a3d-h{position:absolute;left:0;top:0;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:rgba(255,255,255,.92);border:2px solid #7b61ff;box-shadow:0 1px 4px rgba(0,0,0,.35);pointer-events:auto;cursor:grab;transition:width .15s,height .15s,margin .15s,background .15s;box-sizing:border-box;display:grid;place-items:center;font:700 11px/1 system-ui,sans-serif;color:#7b61ff}
.a3d-h:hover,.a3d-h.on{width:18px;height:18px;margin:-9px 0 0 -9px;background:#7b61ff;color:#fff}
.a3d-h.size{border-radius:3px;border-color:#e0533c}.a3d-h.size:hover,.a3d-h.size.on{background:#e0533c}
.a3d-h.rot{width:20px;height:20px;margin:-10px 0 0 -10px;border-color:#2a8f5f;color:#2a8f5f}.a3d-h.rot:hover,.a3d-h.rot.on{background:#2a8f5f;color:#fff;width:24px;height:24px;margin:-12px 0 0 -12px}
.a3d-h.end{border-radius:2px;transform-origin:center;border-color:#1f6fd1;width:13px;height:13px;margin:-6.5px 0 0 -6.5px}.a3d-h.end::after{content:"";position:absolute;inset:2px;background:#1f6fd1;border-radius:1px}.a3d-h.end:hover,.a3d-h.end.on{background:#cfe2ff}
.a3d-legend{position:absolute;left:12px;top:58px;z-index:3;display:flex;gap:10px;flex-wrap:wrap;font-size:11.5px;color:var(--a3d-sub);background:color-mix(in srgb,var(--a3d-bg) 80%,transparent);padding:5px 10px;border-radius:8px;pointer-events:none}
.a3d-legend i{display:inline-block;width:10px;height:10px;margin-right:4px;vertical-align:-1px;border:2px solid #7b61ff;border-radius:50%;background:#fff}.a3d-legend i.s{border-color:#e0533c;border-radius:2px}.a3d-legend i.r{border-color:#2a8f5f}.a3d-legend i.e{border-color:#1f6fd1;border-radius:1px;background:#1f6fd1}
.a3d-hint:empty{display:none}
.a3d-hint{position:absolute;left:12px;bottom:44px;font-size:12px;color:var(--a3d-sub);pointer-events:none;background:color-mix(in srgb,var(--a3d-bg) 75%,transparent);padding:3px 8px;border-radius:6px}
.a3d-load{position:absolute;inset:0;display:grid;place-items:center;align-content:center;gap:10px;font-size:15px;font-weight:700;color:var(--a3d-ink);text-align:center;padding:24px;background:var(--a3d-bg);z-index:3}
.a3d-load small{display:block;font-size:12px;font-weight:500;color:var(--a3d-sub)}
.a3d-cap{position:absolute;left:12px;top:12px;right:12px;display:flex;gap:10px;align-items:center;pointer-events:none}
.a3d-cap>div{background:color-mix(in srgb,var(--a3d-bg) 88%,transparent);border:1px solid var(--a3d-line);border-radius:12px;padding:8px 12px;font-size:14px;line-height:1.45;max-width:560px;box-shadow:0 4px 16px rgba(0,0,0,.08)}
.a3d-cap b{display:inline-block;margin-right:8px;font-weight:800}.a3d-cap .a3d-nxt{display:block;margin-top:6px;font-size:11.5px;font-weight:700;color:#7b4fd0;opacity:.85}
.a3d-cap .tgt{display:block;margin-top:4px;font-size:12px;font-weight:800;color:#e23b5a}.a3d-cap .mit{display:block;margin-top:3px;max-width:218px;font-size:12px;font-weight:800;color:#2f6fe4}.a3d-cap .mit span{white-space:nowrap}
.a3d-cap>div:has(.kp){max-width:min(400px,calc(50% - 190px))}
@media(max-width:900px){.a3d-cap>div:has(.kp){max-width:none}}
.a3d-cap .kp{margin-top:8px;padding-top:7px;border-top:1px dashed var(--a3d-line);font-size:13px;line-height:1.5}
.a3d-cap .kp em{display:block;font-style:normal;font:800 10px/1.4 'JetBrains Mono',monospace;letter-spacing:.16em;color:#7b61ff;margin-bottom:3px}
.a3d-cap .kp p{margin:0}.a3d-cap .kp p+p{margin-top:2px;font-weight:700}
.a3d-cap .kp p+p::before{content:'→ ';color:#7b61ff}
.a3d-cap i{font-style:normal;color:var(--a3d-sub);font-size:12px;font-weight:700;margin-right:6px}
.a3d-cast{position:absolute;left:50%;top:64px;translate:-50% 0;width:min(360px,calc(100% - 24px));pointer-events:none;display:none;text-align:center;
  font-weight:800;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.8),0 0 8px rgba(0,0,0,.5)}
.a3d-cast small{display:block;font-size:12px;font-weight:700;opacity:.9}
.a3d-cast .nm{font-size:16px;margin-top:2px}
.a3d-cast .bar{height:9px;margin-top:5px;border-radius:5px;background:rgba(20,20,30,.55);border:1px solid rgba(255,255,255,.55);overflow:hidden}
.a3d-cast .bar>i{display:block;height:100%;width:0;background:linear-gradient(90deg,#f5b547,#ffe08a)}
.a3d-cast.done .bar>i{background:#fff}
.a3d-hits{position:absolute;left:50%;top:64px;translate:-50% 0;display:none;align-items:center;justify-content:center;min-width:52px;height:28px;padding:0 12px;box-sizing:border-box;border-radius:999px;
  background:var(--a3d-hc,#ff5a5a);border:2px solid rgba(255,255,255,.95);color:#fff;font:800 15px/1 system-ui,sans-serif;text-align:center;white-space:nowrap;pointer-events:none;box-shadow:0 2px 8px rgba(0,0,0,.3);text-shadow:0 1px 2px rgba(0,0,0,.45);z-index:2;transform-origin:center}
.a3d-role{position:absolute;left:12px;bottom:12px;width:min(380px,calc(100% - 24px));background:var(--a3d-bg);border:1px solid var(--a3d-line);border-radius:14px;padding:10px 12px;font-size:14px;line-height:1.55;box-shadow:0 10px 30px rgba(0,0,0,.15);display:none}
.a3d-role.on{display:block}
.a3d-role b.t{display:inline-grid;place-items:center;min-width:34px;height:24px;border-radius:999px;color:#fff;font-size:12px;margin-right:6px}
.a3d-role .ph{font-size:12px;color:var(--a3d-sub);font-weight:700}
.a3d-role p{margin:6px 0 0}.a3d-role .w{color:#c0392b;font-size:13px;margin-top:4px}
.a3d-pop{position:absolute;z-index:4;width:min(320px,calc(100% - 24px));background:var(--a3d-bg);border:1px solid var(--a3d-line);border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.55;box-shadow:0 12px 30px rgba(0,0,0,.2);pointer-events:none;display:none}
.a3d-pop b.t,.a3d-role b.t{display:inline-grid;place-items:center;min-width:34px;height:22px;border-radius:999px;color:#fff;font-size:12px;margin-right:6px}
.a3d-why{margin-top:8px;padding-top:8px;border-top:1px dashed var(--a3d-line)}
.a3d-why>b{display:block;font-size:12px;color:var(--a3d-sub);margin-bottom:2px}
.a3d-why .none{color:var(--a3d-sub)}
.a3d-gl{margin:6px 0 0;padding:0;list-style:none;display:grid;gap:4px;font-size:12.5px}
.a3d-gl b{font-weight:800}
.a3d-role textarea{width:100%;box-sizing:border-box;margin-top:4px;min-height:70px;font:inherit;font-size:13px;padding:6px 8px;border-radius:8px;border:1px solid var(--a3d-line);background:transparent;color:inherit;resize:vertical}
.a3d-role{max-height:calc(100% - 24px);overflow:auto}
.jam-fn{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows .32s ease,opacity .32s ease,margin .32s ease;margin:0}
.jam-fn.open{grid-template-rows:1fr;opacity:1;margin:6px 0 4px}
.jam-fn>.in{overflow:hidden;min-height:0;font-size:12.5px;line-height:1.6;color:var(--sub,#6f6c78);font-weight:400;border-left:3px solid #f2c230;padding:0 0 0 10px}
.jam-fn .lb{font-size:11.5px;font-weight:800;color:#b07d00;margin-right:2px}
.jam-fn b.t{display:inline-grid;place-items:center;min-width:28px;height:18px;border-radius:999px;color:#fff;font-size:10.5px;margin:4px 4px 0 0}
.jam-fn .a3d-gl{margin:6px 0 0;padding:6px 0 0;list-style:none;display:grid;gap:3px;border-top:1px dashed var(--line,#dddbe2)}
.jam-fn .a3d-gl b{font-weight:800;color:var(--ink,#16151a)}
@media (prefers-reduced-motion: reduce){.jam-fn{transition:none}}
li[data-why].has-why::marker{content:counter(list-item) ".* ";color:#d49a00;font-weight:800}
[data-why].has-why{cursor:pointer}
[data-why].has-why:focus-visible{outline:2px solid #f2c230;outline-offset:2px;border-radius:6px}
[data-why].has-why:hover,[data-why].fn-open{background:color-mix(in srgb,#f2c230 16%,transparent);border-radius:6px}
.a3d-prog{position:absolute;left:0;right:0;bottom:0;height:3px;background:var(--a3d-line)}
.a3d-prog>i{display:block;height:100%;width:0;background:var(--a3d-ink)}
.a3d-side{position:absolute;top:12px;right:12px;bottom:12px;width:min(340px,calc(100% - 24px));overflow:auto;background:var(--a3d-bg);border:1px solid var(--a3d-line);border-radius:14px;padding:12px 14px;font-size:14px;line-height:1.55;box-shadow:0 10px 30px rgba(0,0,0,.15);display:none;z-index:2}
.a3d-side.on{display:block}
.a3d-side h3{font-size:14px;margin:0 0 6px;font-weight:800}
.a3d-side ol{margin:0;padding-inline-start:20px}.a3d-side li{margin:4px 0}
.a3d-side ol.go li{cursor:pointer;border-radius:8px;padding:3px 6px;margin:2px -6px}
.a3d-side ol.go li:hover{background:color-mix(in srgb,var(--a3d-ink) 7%,transparent)}ol.go li.clk:not(.on):hover{background:transparent}
.a3d-side ol.go li>b{display:block}.a3d-side ol.go .stx b{display:inline;font-weight:800;color:inherit}.a3d-side ol.go li b .stk{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:1.62em;line-height:1;vertical-align:middle;position:relative;top:-.08em;background:#d6113f;color:#fff;border-radius:6px;padding:.09em 7px 0;margin-right:6px;font-size:.92em}.a3d-side ol.go li b .stk.prep{background:transparent;color:#2a6fd0;box-shadow:inset 0 0 0 1.5px #2a6fd0}.a3d-side ol.go li b .stk.mob{background:#2f8f5b}.a3d-side ol.go li b .stk.gim{background:#7b4fd0}.a3d-side .gohint .stl{display:inline-flex;gap:4px;margin-top:4px;flex-wrap:wrap}.a3d-side .gohint .stk{font-style:normal;font-weight:700;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:18px;line-height:normal;padding:0 6px;vertical-align:middle;background:#d6113f;color:#fff;border-radius:6px;font-size:11px}.a3d-side .gohint .stk.prep{background:transparent;color:#2a6fd0;box-shadow:inset 0 0 0 1.5px #2a6fd0}.a3d-side .gohint .stk.mob{background:#2f8f5b}.a3d-side .gohint .stk.gim{background:#7b4fd0}.a3d-side ol.go li .stb{font-size:12.5px;line-height:1.5;margin:1px 0 0 2px;color:var(--a3d-sub)}.a3d-side ol.go li.on{background:color-mix(in srgb,#f2c230 30%,transparent)}
.a3d-side ol.go li .stx{font-size:14px;line-height:1.65;margin:5px 0 6px 2px;padding-left:9px;border-left:2px solid color-mix(in srgb,var(--a3d-ink) 18%,transparent);color:color-mix(in srgb,var(--a3d-ink) 90%,transparent);font-weight:450;letter-spacing:-.005em;text-wrap:pretty;word-break:keep-all}.a3d-side ol.go li .stx>div+div{margin-top:4px}
.a3d-side .gohint{font-size:12px;color:var(--a3d-sub);margin:0 0 6px}
.a3d-side .hist{list-style:none;padding:0;margin:8px 0 0;display:grid;gap:6px}
.a3d-side .hist li{border:1px solid var(--a3d-line);border-radius:10px;padding:8px 10px;margin:0}
.a3d-side .hist small{display:block;color:var(--a3d-sub);font-size:12px}
.a3d-side .hist button,.a3d-side .sbtn{margin-top:6px;font:inherit;font-size:12px;font-weight:700;padding:5px 10px;border-radius:8px;border:1px solid var(--a3d-line);background:transparent;color:inherit;cursor:pointer}
.a3d-hb{flex:none;min-height:40px;padding:0 12px;border-radius:10px;border:1px solid var(--a3d-line);background:transparent;color:inherit;font:inherit;font-size:13px;font-weight:700;cursor:pointer}
.a3d-hb[aria-pressed=true]{background:var(--a3d-ink);color:var(--a3d-bg)}
.a3d-hb:disabled{opacity:.35;cursor:default}
.a3d-bar button.play{min-width:92px}
.a3d-bar{display:flex;flex-wrap:wrap;gap:10px 18px;padding:10px 16px 12px;border-top:1px solid var(--a3d-line);font-size:13px}
.a3d-grp{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.a3d-grp>span{color:var(--a3d-sub);font-weight:700;margin-right:2px}
.a3d-bar button{white-space:nowrap;flex:none;font:inherit;font-size:13px;font-weight:700;min-height:34px;padding:4px 11px;border-radius:999px;border:1px solid var(--a3d-line);background:transparent;color:inherit;cursor:pointer}
.a3d-bar button[aria-pressed=true]{background:var(--a3d-ink);color:var(--a3d-bg);border-color:var(--a3d-ink)}
.a3d-bar button.role{color:#fff;border-color:transparent;min-width:42px}
.a3d-bar button.role[aria-pressed=true]{box-shadow:0 0 0 2px var(--a3d-bg),0 0 0 4px var(--a3d-ink)}
.a3d-bar button.warn{border-color:#c0392b;color:#c0392b}
.a3d-bar button:focus-visible,.a3d-x:focus-visible,.a3d-hb:focus-visible{outline:3px solid var(--a3d-sub);outline-offset:2px}
.a3d-dirty{color:#c0392b;font-weight:800}
.a3d-ink{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1}
.a3d-stage.pen canvas:not(.a3d-ink){cursor:crosshair}
.a3d-speed{display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:700;padding:0 6px;white-space:nowrap}
.a3d-speed span{min-width:62px;font-variant-numeric:tabular-nums}
.a3d-speed input{width:150px;accent-color:#7b61ff;cursor:pointer}
.a3d-bar button.a3d-sw{display:inline-flex;align-items:center;gap:8px;border-color:transparent;padding-left:4px}
.a3d-bar button.a3d-sw .tr{flex:none;position:relative;width:38px;height:22px;border-radius:999px;background:var(--a3d-line);transition:background .2s}
.a3d-bar button.a3d-sw .tr::after{content:'';position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform .2s}
.a3d-bar button.a3d-sw[aria-checked=true] .tr{background:#2e9e55}
.a3d-bar button.a3d-sw[aria-checked=true] .tr::after{transform:translateX(16px)}
/* 아래 메뉴: 얇게 */
.a3d-bar{gap:6px 14px;padding:6px 14px 8px;font-size:12px}
.a3d-grp{gap:4px}
.a3d-grp>span{font-size:11.5px;margin-right:1px}
.a3d-bar button{font-size:12px;min-height:28px;padding:2px 9px}
.a3d-bar button.role{min-width:34px}
.a3d-bar button.play{min-width:76px}
.a3d-bar button.a3d-sw{gap:6px}
.a3d-bar button.a3d-sw .tr{width:30px;height:18px}
.a3d-bar button.a3d-sw .tr::after{top:2px;left:2px;width:14px;height:14px}
.a3d-bar button.a3d-sw[aria-checked=true] .tr::after{transform:translateX(12px)}
.a3d-bar input[type=range]{max-width:140px}
/* 메뉴 접기 손잡이: 3D 화면 아래 가운데 (유리 알약) */
.a3d-bt{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:21;display:inline-flex;align-items:center;gap:6px;font:700 12px/1 "Pretendard Variable",Pretendard,system-ui,sans-serif;letter-spacing:-.01em;padding:7.75px 12px 6.25px 13px;border-radius:999px;border:1px solid rgba(255,255,255,.75);background:linear-gradient(180deg,rgba(255,255,255,.62),rgba(255,255,255,.28));-webkit-backdrop-filter:blur(14px) saturate(170%);backdrop-filter:blur(14px) saturate(170%);color:var(--a3d-ink);cursor:pointer;box-shadow:inset 0 1px 0 rgba(255,255,255,.9),inset 0 -1px 0 rgba(0,0,0,.04),0 6px 18px rgba(20,24,40,.14);transition:bottom .4s cubic-bezier(.2,.8,.2,1),box-shadow .2s,transform .2s}@media(min-resolution:1.9dppx){.a3d-bt{padding-top:7px;padding-bottom:7px}}
.a3d-bt::before{content:"";width:7px;height:7px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:translateY(-2px) rotate(45deg);transition:transform .3s}
.a3d-bt[aria-pressed=true]::before{transform:translateY(2px) rotate(-135deg)}
.a3d-bt:hover{box-shadow:inset 0 1px 0 rgba(255,255,255,.95),0 8px 22px rgba(20,24,40,.2);transform:translateX(-50%) translateY(-1px)}
.a3d-in:fullscreen:not(.barhide):not(.idle) .a3d-bt{bottom:calc(var(--a3d-barh,0px) + 8px)}
.a3d-in:fullscreen.idle .a3d-bt{opacity:0;pointer-events:none}
@media(max-width:640px){dialog.a3d{width:100vw;height:100dvh;border-radius:0}.a3d-hint{display:none}.a3d-bar{display:grid;gap:8px;padding:8px 12px 10px}.a3d-grp{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.a3d-grp>*{flex:none}.a3d-hd .a3d-hb.nav{display:none}}
`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const CUBE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2 3 7v10l9 5 9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/></svg>';

  /* ---------- 버튼 자동 부착 ---------- */
  function attach() {
    document.querySelectorAll('svg[data-arena]:not([data-a3d])').forEach(svg => {
      svg.setAttribute('data-a3d', '1');
      const items = REG[+svg.getAttribute('data-arena')];
      if (!items) return;
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'a3d-btn';
      btn.innerHTML = CUBE + '3D로 보기';
      btn.addEventListener('click', e => {
        e.stopPropagation();
        if (metaOf(items)) { open(items); return; }
        // 카드 정보가 없는 페이지: 화면에서 제목·공략 순서를 읽음
        let card = svg.parentElement, n = 0;
        while (card && n++ < 8 && !card.querySelector('ol li')) card = card.parentElement;
        if (!card || n > 8) card = svg.closest('article, .card');
        const h = card && card.querySelector('h3, h2');
        const steps = card ? [...card.querySelectorAll('ol li')].map(li => li.textContent.trim()).filter(Boolean) : [];
        open(items, { title: h ? strip(h.textContent) : '기믹 3D 보기', steps });
      });
      const after = svg.nextElementSibling && svg.nextElementSibling.classList.contains('cap') ? svg.nextElementSibling : svg;
      after.insertAdjacentElement('afterend', btn);
    });
  }
  const mo = new MutationObserver(() => { attach(); markStars(); });
  const boot = () => { attach(); markStars(); mo.observe(document.body, { childList: true, subtree: true }); };
  if (document.body) boot(); else addEventListener('DOMContentLoaded', boot);

  /* ---------- 다이얼로그 ---------- */
  let dlg, stage, bar, titleEl, subEl, loadEl, capEl, sideEl, sideBtn, progEl, castEl, roleEl, popEl, prevBtn, nextBtn;
  function ensureDialog() {
    if (dlg) return;
    dlg = document.createElement('dialog');
    dlg.className = 'a3d';
    dlg.setAttribute('aria-labelledby', 'a3d-title');
    dlg.innerHTML = `<div class="a3d-in">
  <div class="a3d-hd"><h2 id="a3d-title"><span></span><small></small></h2>
    <button class="a3d-hb nav" type="button" data-nav="-1" aria-label="이전 기믹">◀</button><button class="a3d-hb nav" type="button" data-nav="1" aria-label="다음 기믹">▶</button>
    <button class="a3d-hb side" type="button" aria-pressed="false" hidden>공략 순서</button><button class="a3d-hb fs" type="button" aria-label="전체화면" title="전체화면 (F)">⛶</button><button class="a3d-x" type="button" aria-label="닫기">✕</button></div>
  <div class="a3d-stage"><div class="a3d-load"></div><div class="a3d-cap" aria-live="polite"></div>
    <div class="a3d-cast" aria-live="polite"><small></small><div class="nm"></div><div class="bar"><i></i></div></div>
    <div class="a3d-keys" aria-hidden="true"><kbd><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 8H3M7 4 3 8l4 4"/></svg></kbd><kbd><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h10M9 4l4 4-4 4"/></svg></kbd><span>키보드 좌우로 한 단계씩 넘겨요</span></div>
    <div class="a3d-hint">드래그: 회전 · 휠/핀치: 확대 · 우클릭/두 손가락: 이동 · 말 클릭: 강조 + 할 일</div>
    <div class="a3d-role" aria-live="polite"></div><div class="a3d-pop" role="tooltip"></div><aside class="a3d-side"></aside><div class="a3d-prog"><i></i></div><button class="a3d-bt" type="button" aria-pressed="false" title="아래 메뉴 접기/펴기 (B)">메뉴 접기</button></div>
  <div class="a3d-bar"></div></div>`;
    document.body.appendChild(dlg);
    // 창 크기 조절: 오른쪽 아래 손잡이를 끌기 (크기는 기억됨)
    { const rz = document.createElement('div'); rz.className = 'a3d-rz'; rz.title = '끌어서 창 크기 조절'; dlg.appendChild(rz);
      try { const sz = JSON.parse(localStorage.getItem('jamkeon.a3dSize') || 'null'); if (sz && innerWidth > 640) { dlg.style.width = Math.min(sz.w, innerWidth - 16) + 'px'; dlg.style.height = Math.min(sz.h, innerHeight - 16) + 'px'; } } catch (e) {}
      let st = null;
      rz.addEventListener('pointerdown', e => { e.preventDefault(); const r = dlg.getBoundingClientRect(); st = { x: e.clientX, y: e.clientY, w: r.width, h: r.height }; rz.setPointerCapture(e.pointerId); });
      rz.addEventListener('pointermove', e => { if (!st) return; // 가운데 정렬이라 양쪽으로 커짐 → 움직인 만큼의 2배
        const w = Math.max(560, Math.min(innerWidth - 16, st.w + (e.clientX - st.x) * 2)), h = Math.max(420, Math.min(innerHeight - 16, st.h + (e.clientY - st.y) * 2));
        dlg.style.width = w + 'px'; dlg.style.height = h + 'px'; });
      const end = () => { if (!st) return; st = null; try { localStorage.setItem('jamkeon.a3dSize', JSON.stringify({ w: dlg.offsetWidth, h: dlg.offsetHeight })); } catch (e) {} };
      rz.addEventListener('pointerup', end); rz.addEventListener('pointercancel', end);
      rz.addEventListener('dblclick', () => { dlg.style.width = ''; dlg.style.height = ''; try { localStorage.removeItem('jamkeon.a3dSize'); } catch (e) {} }); }
    const q = s => dlg.querySelector(s);
    stage = q('.a3d-stage'); bar = q('.a3d-bar'); titleEl = q('#a3d-title span'); subEl = q('#a3d-title small');
    loadEl = q('.a3d-load'); capEl = q('.a3d-cap'); sideEl = q('.a3d-side'); sideBtn = q('.a3d-hb.side');
    progEl = q('.a3d-prog>i'); castEl = q('.a3d-cast'); roleEl = q('.a3d-role'); popEl = q('.a3d-pop');
    prevBtn = q('[data-nav="-1"]'); nextBtn = q('[data-nav="1"]');
    sideBtn.addEventListener('click', () => { if (sideEl.dataset.mode !== 'steps') showSteps(); const on = !sideEl.classList.contains('on'); sideEl.classList.toggle('on', on); sideBtn.setAttribute('aria-pressed', String(on)); });
    [prevBtn, nextBtn].forEach(b => b.addEventListener('click', () => { CONT = false; go(+b.dataset.nav, false); }));
    q('.a3d-x').addEventListener('click', () => dlg.close());
    q('.a3d-hb.fs').addEventListener('click', toggleFull);
    // 전체화면에서 마우스를 2.5초 안 움직이면 아래 바를 숨김 (움직이거나 바 위에 있으면 다시 보임)
    { const inner = q('.a3d-in'); let idleT = 0;
      const wake = () => {
        inner.classList.remove('idle'); clearTimeout(idleT);
        if (document.fullscreenElement !== inner && document.webkitFullscreenElement !== inner) return;
        idleT = setTimeout(() => { if (!inner.querySelector('.a3d-bar:hover, .a3d-bar :focus-visible, .a3d-side:hover')) inner.classList.add('idle'); else wake(); }, 2500);
      };
      ['pointermove', 'pointerdown', 'wheel'].forEach(t => inner.addEventListener(t, wake, { passive: true }));
      // 키보드(스페이스 · ←/→)로 재생을 조작하는 동안은 바를 바로 숨김 → 오른쪽 설명이 가려지지 않게 (마우스를 움직이면 다시 보임)
      inner.addEventListener('keydown', e => {
        const fs = document.fullscreenElement === inner || document.webkitFullscreenElement === inner;
        if (fs && (e.key === ' ' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !inner.querySelector('.a3d-bar :focus-visible')) { clearTimeout(idleT); inner.classList.add('idle'); }
        else wake();
      });
      // 바 높이를 기억해 두고(전체화면에서 설명 칸이 바 위까지만 내려오게) · 접기/펴기 버튼
      const barT = q('.a3d-bt');
      const setBH = () => inner.style.setProperty('--a3d-barh', bar.offsetHeight + 'px');
      if (window.ResizeObserver) new ResizeObserver(setBH).observe(bar);
      const setHide = on => { inner.classList.toggle('barhide', on); barT.setAttribute('aria-pressed', String(on)); barT.textContent = on ? '메뉴 펴기' : '메뉴 접기'; try { localStorage.setItem('jamkeon.a3dBarHide', on ? '1' : ''); } catch (e) {} setBH(); };
      try { if (localStorage.getItem('jamkeon.a3dBarHide')) setHide(true); } catch (e) {}
      barT.addEventListener('click', () => { setHide(!inner.classList.contains('barhide')); barT.blur(); });
      inner.addEventListener('keydown', e => { if ((e.key === 'b' || e.key === 'B') && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target.closest && e.target.closest('input, textarea, select'))) { e.preventDefault(); setHide(!inner.classList.contains('barhide')); } });
      document.addEventListener('fullscreenchange', wake); document.addEventListener('webkitfullscreenchange', wake); }
    // 단축키: 스페이스 재생/멈춤 · F 전체화면 · ←/→ 이전/다음 기믹
    document.addEventListener('keydown', e => {
      if (!dlg.open || e.defaultPrevented) return;
      if (e.target.closest && e.target.closest('input, textarea, select, dialog.adm, dialog.rm')) return;
      // 스페이스·좌우 화살표는 마지막으로 누른 버튼·문장과 상관없이 항상 재생 조작 (버튼이 다시 눌리지 않게 포커스도 풂)
      if ((e.key === ' ' || e.key === 'ArrowRight' || e.key === 'ArrowLeft') && document.activeElement && document.activeElement !== document.body && dlg.contains(document.activeElement) && !document.activeElement.matches('input, textarea, select')) document.activeElement.blur();
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key.toLowerCase() === 'z' || e.key.toLowerCase() === 'y') && OPTS.onUndo && CUR) {
        e.preventDefault();
        const redo = e.key.toLowerCase() === 'y' || e.shiftKey;
        const its = redo ? OPTS.onRedo() : OPTS.onUndo();
        if (its) { CUR.length = 0; its.forEach(o => CUR.push(o)); open(CUR, Object.assign({}, OPTS, { keepCam: true, autoplay: false })); }
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && EDIT && SEL >= 0 && CUR && !metaOf(CUR) && OPTS.onEdit) {
        e.preventDefault(); (MSEL.size > 1 ? [...MSEL].sort((a, b) => b - a) : [SEL]).forEach(j => CUR.splice(j, 1)); SEL = -1; MSEL.clear(); OPTS.onEdit(CUR); open(CUR, Object.assign({}, OPTS, { keepCam: true, autoplay: false })); return;
      }
      if (e.key === ' ' && R && R.togglePlay) { e.preventDefault(); R.togglePlay(); }
      else if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey) { e.preventDefault(); toggleFull(); }
      // ←/→: 이 기믹 안에서 한 단계씩 (부드럽게 앞뒤로), 끝에 닿으면 이전·다음 기믹으로
      else if (e.key === 'ArrowRight') { e.preventDefault(); if (CONT && R && R.contStep) R.contStep(1); else { CONT = false; if (R && R.stepBy) R.stepBy(1); else go(1, false); } }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); if (CONT && R && R.contStep) R.contStep(-1); else { CONT = false; if (R && R.stepBy) R.stepBy(-1); else go(-1, false); } }
    });
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('cancel', e => { if (EDIT && dirty()) { e.preventDefault(); JamUI.confirm('저장 안 한 편집이 있음. 닫을까?', { ok: '닫기' }).then(y => { if (y) { EDITS = JSON.parse(JSON.stringify(SAVED)); applyAll(); refresh2D(); dlg.close(); } }); } });
    dlg.addEventListener('close', () => { if (sideEl.dataset.mode === 'tools') { sideEl.dataset.mode = ''; sideEl.innerHTML = ''; sideEl.classList.remove('on'); if (OPTS.toolsClose) OPTS.toolsClose(); } if (document.fullscreenElement && dlg.contains(document.fullscreenElement)) document.exitFullscreen().catch(() => {}); CONT = false; CONT_PHASE = null; CARRY = null; EDIT = false; VIEWOFF = 0; SEL = -1; camState = null; CUR = null; if (dirty()) { EDITS = JSON.parse(JSON.stringify(SAVED)); applyAll(); refresh2D(); } teardown(); dropRenderer(); });
  }

  // 연속 재생은 바로 전체화면으로 (이미 전체화면이면 그대로)
  function goFull() {
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    const el = dlg && dlg.querySelector('.a3d-in'), rq = el && (el.requestFullscreen || el.webkitRequestFullscreen);
    if (!rq) return;
    try { const r = rq.call(el); if (r && r.catch) r.catch(() => {}); } catch (e) {}
  }
  function toggleFull() {
    const fe = document.fullscreenElement || document.webkitFullscreenElement;
    if (fe) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else {
      // dialog 는 전체화면이 안 돼서 안쪽 내용(.a3d-in)을 전체화면으로
      const el = dlg.querySelector('.a3d-in'), rq = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!rq) { alert('이 브라우저는 전체화면을 지원하지 않음'); return; }
      const r = rq.call(el); if (r && r.catch) r.catch(() => alert('전체화면으로 바꾸지 못함'));
    }
  }
  let libs, libsReady = false;
  function loadLibs() {
    if (!libs) libs = Promise.all([import(THREE_URL), import(ORBIT_URL)]).then(([T, O]) => { libsReady = true; return { T, OrbitControls: O.OrbitControls }; });
    return libs;
  }

  /* ---------- 상태 (카드를 넘겨도 유지) ---------- */
  let COVER = null;        // 표지(cover.js)용으로 장면만 만드는 중
  let R = null;            // 현재 장면
  let CUR = null;          // 현재 카드 items
  let OPTS = {};           // 메타 없을 때 넘겨받은 제목 등
  let FOCUS = null;        // 강조 중인 롤
  let CONT = false;        // 연속 재생 중
  let CONT_PHASE = null;   // 연속 재생 범위: 페이즈 id (null 이면 전체)
  let CARRY = null;        // 연속 재생 때 이전 기믹 끝 위치 (말·보스가 이어서 걸어감)
  let SEL = -1;            // 3D 편집에서 고른 항목 번호 (items 안의 위치)
  const MSEL = new Set();  // Ctrl(⌘)+클릭으로 같이 고른 항목들
  // 화질 단계: 0 기본 · 1 그림자 끔 · 2 해상도 낮춤 · 3 더 낮춤. 끊기면 자동으로 한 단계씩 내려감(이 탭에서 유지)
  let QLV = 0;
  const PX_BUDGET = [2.6e6, 2.0e6, 1.3e6, 0.85e6];
  const prFor = (w, h) => Math.max(0.5, Math.min(Math.min(devicePixelRatio || 1, 2), Math.sqrt(PX_BUDGET[QLV] / Math.max(1, w * h))));
  let LOWQ = false;        // = QLV >= 1 (그림자 끔)
  let VIEWOFF = 0;         // 옆 패널 때문에 화면을 민 정도 (다시 그려도 유지)
  let RENDERER = null;     // 화면 깜빡임 없게 기믹이 바뀌어도 같은 렌더러를 씀
  let SPEED = 1;           // 재생 배속 (0.1x ~ 2x, 슬라이더)
  try { const v = parseFloat(localStorage.getItem('jamkeon.speed')); if (v >= 0.1 && v <= 2) SPEED = v; } catch (e) {}
  let EDIT = false;        // 편집 모드
  let camState = null;     // 카드 넘길 때 카메라 유지
  let LMT = 0; const LMEM = new Map();   // 이름표 비켜 선 자리 (편집 · 같은 카드 다시 그릴 때 이어 써서 튀지 않게)
  const POP3D = false;        // 3D 안 설명 팝오버
  let PEN = false;         // 강조펜 버튼 (터치 기기용). Shift 누른 채 끌어도 됨
  const LOCKCAM = false;     // 시점 고정: 회전·이동 막음 (확대/축소는 됨)
  const dirty = () => JSON.stringify(EDITS) !== JSON.stringify(SAVED);

  function go(delta, autoplay, atEnd) {
    const list = allCards(CUR), i = list.indexOf(CUR);
    if (i < 0 || !list[i + delta]) return false;
    if (autoplay && CONT && CONT_PHASE) { const m = metaOf(list[i + delta]); if (!m || m.ph.id !== CONT_PHASE) return false; }
    open(list[i + delta], { autoplay, keepCam: true, oneStep: !!OPTS.oneStepNext, atEnd: !!atEnd });
    return true;
  }

  // 지금 보는 카드가 어느 공략 묶음인지 (극 이프리트 = ifex …) — 낙하·내려찍기 분류표(mech-rules.js FALLK)용
  function setKeyNow() { if (OPTS && OPTS.zone) return OPTS.zone; try { const N = window.JamNotes, u = N && N.all && N.all(); const ph = u && u.PH.find(p => (p.cards || []).some(c => c.d === CUR)); if (ph && ph.set) return ph.set; } catch (e) {} return (OPTS && OPTS.title) || ''; }
  async function open(items, opts = {}) {
    ensureDialog();
    if (EDIT && dirty() && items !== CUR && !await JamUI.confirm('저장 안 한 편집이 있음. 버리고 넘어갈까?', { ok: '버리기' })) return;
    if (items !== CUR && dirty()) { EDITS = JSON.parse(JSON.stringify(SAVED)); applyAll(); refresh2D(); }
    if (items !== CUR) { EDIT = EDIT && !!metaOf(items); SEL = -1; MSEL.clear(); }
    LMT = performance.now();
    if (!opts.keepCam) { camState = null; LMEM.clear(); }
    else if (R) camState = R.cam();
    CUR = items; OPTS = opts;
    const meta = metaOf(items);
    const pal = palette();
    dlg.style.setProperty('--a3d-bg', pal.card.hex);
    dlg.style.setProperty('--a3d-ink', pal.ink.hex);
    dlg.style.setProperty('--a3d-sub', pal.sub.hex);
    dlg.style.setProperty('--a3d-line', pal.line.css);
    const list = allCards(items), idx = list.indexOf(items);
    titleEl.textContent = meta ? htmlText(meta.c.h) : (opts.title || '기믹 3D 보기');
    subEl.textContent = meta ? `${meta.ph.name} · ${idx + 1}/${list.length}${meta.c.en ? ' · ' + ((window.JamKoCast && window.JamKoCast(htmlText(meta.c.en))) || koCast(meta.c.cast || htmlText(meta.c.en), meta.c)) : ''}` : '';
    prevBtn.hidden = nextBtn.hidden = idx < 0;
    prevBtn.disabled = idx <= 0; nextBtn.disabled = idx < 0 || idx >= list.length - 1;
    const steps = meta ? (meta.c.steps || []).map(htmlText) : (opts.steps || []);
    sideBtn.hidden = !steps.length;
    // 전체 · 연속 재생: 공략 순서를 처음부터 펼쳐 둠 (재생 따라 지금 줄이 켜짐)
    if (steps.length && sideEl.dataset.mode !== 'hist' && sideEl.dataset.mode !== 'tools') { showSteps(); sideEl.classList.add('on'); sideBtn.setAttribute('aria-pressed', 'true'); }
    else if (sideEl.classList.contains('on') && sideEl.dataset.mode === 'steps') showSteps();
    else if (sideEl.dataset.mode !== 'hist' && sideEl.dataset.mode !== 'tools') { sideEl.classList.remove('on'); sideBtn.setAttribute('aria-pressed', 'false'); }
    capEl.innerHTML = ''; castEl.style.display = 'none';
    if (!dlg.open) {
      dlg.showModal();
      // 열 때마다 잠깐: 키보드 ← → 로 넘긴다는 안내 (유리 알약)
      const kh = dlg.querySelector('.a3d-keys'); if (kh) { clearTimeout(kh._t); kh.classList.add('on'); kh._t = setTimeout(() => kh.classList.remove('on'), 4500); }
    }
    let L;
    if (!libsReady) {
      // 첫 로딩: 부대원 멘트를 돌려가며 보여줌 (최소 1.4초)
      const say = () => { loadEl.innerHTML = ''; const d = document.createElement('div'); d.textContent = loadingLine(metaOf(items), items); const s = document.createElement('small'); s.textContent = '3D 필드 준비 중…'; loadEl.append(d, s); };
      say(); loadEl.style.display = '';
      const tm = setInterval(say, 1600);
      try { [L] = await Promise.all([loadLibs(), new Promise(r => setTimeout(r, 1400))]); }
      catch (e) { clearInterval(tm); loadEl.textContent = '3D 엔진을 불러오지 못함. 인터넷 연결을 확인 바람.'; libs = null; return; }
      clearInterval(tm);
    } else L = await loadLibs();
    if (!dlg.open || CUR !== items) return;
    loadEl.style.display = 'none';
    teardown();
    bar.innerHTML = '';
    R = build(L, items, pal, { meta, autoplay: !!opts.autoplay, atEnd: !!opts.atEnd });
  }
  // 문장에서 가리키는 필드 마커(A~D, 1~4) 뽑기: "바닥징 A", "A = 서쪽", "숫자징 1·2", "B(동)". 1명·공격1·D3·A조 같은 건 제외
  let GLOW = new Set();
  function markRefs(raw) {
    const t = htmlText(String(raw || '')), out = new Set();
    if (!/징|마커|=/.test(t)) return out;
    const re = /(^|[\s·(,/「'"])([A-D1-4])(?=$|[\s·=(),/」'":]|(?:로|으로|에서|에|는|은|와|과|가|이|를|을|쪽|까지|부터|만)(?![가-힣]))/g;
    let m; while ((m = re.exec(t))) { out.add(m[2]); re.lastIndex = m.index + m[0].length; }
    return out;
  }
  // 줄 맨 앞 [키워드] 의 종류: 보스가 쓰는 기술(빨강) · 전조/대비(파랑 테두리) · 몹 이름(초록) · 그 밖의 기믹 이름(보라)
  function chipKind(meta, name) {
    if (!meta) return 'cast';
    const c = meta.c, items = c.d || [], base = x => String(x || '').replace(/\s*\d+$/, '').trim();
    const seq = (items.find(o => o && o.seq) || {}).seq || [];
    const casts = new Set([c.cast, ...seq.map(f => f.cast)].filter(Boolean).map(x => htmlText(String(x))));
    if (casts.has(name)) return 'cast';
    // 「기술 · 기술」로 묶은 키워드: 하나라도 이 카드에서 쓰는 기술이면 기술
    if (name.split(/\s*·\s*/).some(x => casts.has(x))) return 'cast';
    const isMob = n => (c.mobk || []).includes(n) || items.some(o => o && typeof o.b === 'string' && (o.b === n || base(o.b) === n));
    if (isMob(name)) return 'mob';
    // 몹 이름 여러 개를 「 · 」로 묶은 키워드도 몹
    const parts = name.split(/\s*·\s*/).filter(Boolean);
    if (parts.length > 1 && parts.every(isMob)) return 'mob';
    return 'gim';
  }
  function showSteps() {
    const meta = metaOf(CUR);
    const steps = meta ? (meta.c.steps || []).map(htmlText) : (OPTS.steps || []);
    sideEl.dataset.mode = 'steps'; sideEl.innerHTML = ''; sideEl._lastOn = null; sideEl._hold = true; sideEl.scrollTop = 0;
    const h = document.createElement('h3'); h.textContent = '공략 순서'; sideEl.appendChild(h);
    const hint = document.createElement('p'); hint.className = 'gohint'; hint.innerHTML = '문장을 누르면 그 장면으로 이동함<br><span class="stl"><i class="stk">기술</i><i class="stk prep">전조 · 대비</i><i class="stk mob">몹</i><i class="stk gim">기믹</i></span>'; sideEl.appendChild(hint);
    const ol = document.createElement('ol'); ol.className = 'go';
    steps.forEach((t, i) => {
      const li = document.createElement('li'); li.dataset.i = i; li.tabIndex = 0;
      { const raw = meta ? (meta.c.steps || [])[i] : t, sp = window.JamMit && window.JamMit.splitStep && raw != null ? window.JamMit.splitStep(raw) : null;
        // 줄 맨 앞에 [기술명] / [기술명 전조] 를 직접 적은 줄은 그대로 씀 (보스가 그 기술을 쓰는 줄만 [기술명], 미리 자리 잡는 줄은 [… 전조])
        const em = raw != null && String(raw).match(/^\s*\[([^\]]+)\]\s*/);
        if (em && sp) { const s2 = window.JamMit.splitStep(String(raw).slice(em[0].length)); sp.head = s2.head; sp.items = s2.items; li._sk = em[1].replace(/\s*(전조|대비)$/, ''); li._kd = /(전조|대비)$/.test(em[1]) ? 'prep' : chipKind(meta, li._sk); li._sx = (em[1].match(/(전조|대비)$/) || [])[1] || '전조'; }
        else if (sp && meta && !(meta.c.steps || []).some(x => /^\s*\[/.test(String(x)))) { const sk = stepSkill(meta.c, i, raw); if (sk && stepKind(meta.c, i, raw) === 'cast') { const hp = htmlText(sp.head).replace(/[\s.:]+$/, '');
            if (hp.startsWith(sk)) { let rest = hp.slice(sk.length).trim(); const pm = rest.match(/^\((.+)\)$/); if (pm) rest = pm[1]; if (!rest || pm) sp.head = rest || (sp.items.length ? sp.items.shift() : ''); }
            li._sk = sk; li._kd = stepKind(meta.c, i, raw); } }
        if (sp && meta && window.JamEx && window.JamEx(meta.c, meta.ph.id, meta.ci, i)) { const ht = htmlText(sp.head); let k = -1; for (let j = 0, dp = 0; j < ht.length; j++) { const ch = ht[j]; if (ch === '(' || ch === '（') dp++; else if (ch === ')' || ch === '）') dp = Math.max(0, dp - 1); else if (ch === ':' && !dp) { k = j; break; } } let hh = k > 0 ? ht.slice(0, k) : ht; const op = hh.lastIndexOf('('); if (op > 0 && hh.indexOf(')', op) < 0) hh = hh.slice(0, op); sp.head = hh.trim(); }
        if (sp) { const hb = document.createElement('b'); if (li._sk) { const tg = document.createElement('span'); tg.className = 'stk' + (li._kd && li._kd !== 'cast' ? ' ' + li._kd : ''); tg.textContent = li._sk + (li._kd === 'prep' ? ' ' + (li._sx || '전조') : ''); hb.appendChild(tg); } hb.appendChild(document.createTextNode(htmlText(sp.head))); li.appendChild(hb); const ex = meta && window.JamEx ? window.JamEx(meta.c, meta.ph.id, meta.ci, i) : ''; if (ex) { const d = document.createElement('div'); d.className = 'stx'; String(htmlText(ex)).split(/(?<=[.!?])\s+/).filter(Boolean).forEach(t => { const ln = document.createElement('div'); ln.innerHTML = window.JamEm ? window.JamEm(t) : t.replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m])); d.appendChild(ln); }); li.appendChild(d); } else sp.items.forEach(x => { const d = document.createElement('div'); d.className = 'stb'; d.textContent = '• ' + htmlText(x); li.appendChild(d); }); }
        else li.textContent = t; }
      if (meta) { li.setAttribute('data-why', meta.key + '|#' + i); if (hasStepWhy(meta.key, i)) li.classList.add('has-why'); li.setAttribute('data-star', '1'); }
      const go = () => R && R.gotoLine && R.gotoLine(i);
      li.addEventListener('click', () => { li.classList.add('clk'); go(); });
      li.addEventListener('pointerleave', () => li.classList.remove('clk'));
      li.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      ol.appendChild(li);
    });
    sideEl.appendChild(ol);
    if (R && R.syncLines) R.syncLines();
    if (meta && meta.c.tip) { const p = document.createElement('p'); p.style.cssText = 'margin:8px 0 0;font-size:13px;color:var(--a3d-sub)'; p.textContent = htmlText(meta.c.tip); sideEl.appendChild(p); }
  }

  function palette() {
    const g = k => resolveColor(`var(${k})`, FALLBACK[k]);
    return { card: g('--card'), ink: g('--ink'), sub: g('--sub'), line: g('--line'), floor: g('--floor'), rim: g('--rim'),
      bad: g('--bad'), badS: g('--badS'), safe: g('--safe'), safeS: g('--safeS'), buf: g('--buf'), bufS: g('--bufS'), warn: g('--warn'), warnS: g('--warnS'), lit: g('--lit'), litS: g('--litS'), shade: g('--shade'), shadeS: g('--shadeS') }; // lit · shade = 흰 · 검은 바닥(츠쿠요미) // warn = 금 간 바닥 · 예고(주황)
  }

  /* ---------- 장면 만들기 ---------- */
  function build({ T, OrbitControls }, items, pal, { meta, autoplay, atEnd }) {
    GLOW = new Set();
    const W = () => stage.clientWidth || 800, H = () => stage.clientHeight || 600;
    if (!COVER && !RENDERER) {
      RENDERER = new T.WebGLRenderer({ antialias: true, alpha: false });
      RENDERER.setPixelRatio(prFor(stage.clientWidth || 800, stage.clientHeight || 600));
      RENDERER.shadowMap.enabled = !LOWQ;
      RENDERER.shadowMap.type = T.PCFSoftShadowMap;
      RENDERER.domElement.tabIndex = 0;
      RENDERER.domElement.setAttribute('aria-label', '기믹 3D 필드. 드래그해서 회전');
    }
    const renderer = COVER ? COVER.fake() : RENDERER;
    { const sz = renderer.getSize(new T.Vector2()); if (sz.x !== W() || sz.y !== H()) renderer.setSize(W(), H(), false); } // 같은 크기면 캔버스를 비우지 않음
    if (renderer.domElement.parentElement !== stage) stage.prepend(renderer.domElement);
    // 연속 재생으로 넘어온 경우: 이전 기믹 끝 위치에서 이어서 움직임
    const carry = autoplay ? CARRY : null; CARRY = null;
    stage.classList.toggle('editing', EDIT);

    const dark = (pal.card.r + pal.card.g + pal.card.b) / 3 < 110;
    const scene = new T.Scene();
    scene.background = new T.Color(pal.card.hex);
    scene.fog = new T.Fog(pal.card.hex, 640, 1500); // 가장 멀리 뺀 시점(maxDistance)에서도 전장이 안개에 묻히지 않게

    const camera = new T.PerspectiveCamera(42, W() / H(), 1, 2000);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.minDistance = 90;
    controls.maxDistance = 620;
    controls.zoomSpeed = 0.45; // 휠 한 칸 · 트랙패드에서 확 멀어졌다 확 가까워지지 않게
    controls.target.set(0, 0, 0);
    const applyLock = () => { controls.enableRotate = !LOCKCAM && !PEN; controls.enablePan = !LOCKCAM; };
    applyLock();

    /* 조명 */
    scene.add(new T.HemisphereLight(0xffffff, dark ? 0x202530 : 0xb8b0a0, dark ? 1.4 : 1.6));
    const sun = new T.DirectionalLight(0xffffff, dark ? 1.6 : 1.9);
    sun.position.set(-80, 200, 120);
    sun.castShadow = !LOWQ;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140, near: 10, far: 500 });
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const G = { floor: new T.Group(), zones: new T.Group(), units: new T.Group(), guides: new T.Group(), labels: new T.Group() };
    // ROOT: 바닥과 그 위 모든 것을 한 덩어리로 기울이기 위한 받침 (seq 의 tilt · 소피아 저울 등)
    const ROOT = new T.Group(); scene.add(ROOT);
    Object.values(G).forEach(g => ROOT.add(g));
    const disposables = [];
    const track = o => { disposables.push(o); return o; };
    const animators = [];
    // 감전·마비 표시(zap): 장면에 zap:true(전원) 또는 [역할…]이면 그 말 둘레에 찌직찌직 번개가 튐
    let ZAPR = null; const zapOf = {};
    { const zf = t => { if (typeof pawns === "undefined") return; Object.keys(pawns).forEach(role => { const on = !!(ZAPR && (ZAPR === true || ZAPR.includes(role))); let z = zapOf[role];
        if (!z && on) { const pg = pawns[role] && (pawns[role].g || pawns[role]); if (!pg || !pg.add) return; z = zapOf[role] = new T.Group(); const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(new Float32Array(6 * 2 * 3 * 8), 3));
          const ln = new T.LineSegments(geo, new T.LineBasicMaterial({ color: 0xf0b000, transparent: true, opacity: 1, depthWrite: false })); const gl = new T.Mesh(new T.SphereGeometry(9, 12, 10), new T.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0.18, blending: T.AdditiveBlending, depthWrite: false }));
          gl.position.y = 11; z.add(ln, gl); z.userData = { ln, gl, nt: 0 }; pg.add(z); }
        if (!z) return; z.visible = on; if (!on) return; const u = z.userData; u.gl.material.opacity = 0.16 + 0.16 * Math.abs(Math.sin(t * 17 + role.length));
        if (t < u.nt) return; u.nt = t + 0.07; const a = u.ln.geometry.attributes.position.array; let k = 0;
        for (let b = 0; b < 8; b++) { const r0 = 4 + Math.random() * 6, a0 = Math.random() * Math.PI * 2, y0 = 4 + Math.random() * 16; let px = Math.cos(a0) * r0, py = y0, pz = Math.sin(a0) * r0;
          for (let sgm = 0; sgm < 6; sgm++) { const nx = px + (Math.random() - 0.5) * 5, ny = py + (Math.random() - 0.3) * 4, nz = pz + (Math.random() - 0.5) * 5; a[k++] = px; a[k++] = py; a[k++] = pz; a[k++] = nx; a[k++] = ny; a[k++] = nz; px = nx; py = ny; pz = nz; } }
        u.ln.geometry.attributes.position.needsUpdate = true; u.ln.geometry.computeBoundingSphere(); }); }; zf.always = 1; animators.push(zf); }

    /* --- 공통 재료 --- */
    const V = (x, y, z) => new T.Vector3(x, y, z);
    const W3 = (p, y = 0) => V(p[0], y, p[1]);

    const LBL = []; // label() 로 만든 글자 스프라이트 전부 (겹침 풀기용)
    function label(text, { color = pal.ink.hex, bg = null, halo = pal.floor.hex, size = 9, bold = 800 } = {}) {
      text = strip(text);
      const px = 64, pad = bg ? 22 : 14;
      const c = document.createElement('canvas'), x = c.getContext('2d');
      const font = `${bold} ${px}px "Noto Sans KR","Pretendard Variable",Pretendard,system-ui,sans-serif`;
      x.font = font;
      const LN = String(text).split('\n'), lh = px * 1.15;
      const w = Math.ceil(Math.max(...LN.map(q => x.measureText(q).width))) + pad * 2, h = Math.round(lh * (LN.length - 1) + px + pad * 1.4);
      c.width = w; c.height = h;
      x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
      if (bg) {
        x.fillStyle = bg; const r = h / 2;
        x.beginPath(); x.roundRect(2, 2, w - 4, h - 4, r); x.fill();
        x.lineWidth = 5; x.strokeStyle = 'rgba(255,255,255,.95)'; x.stroke();
      } else {
        x.lineWidth = 16; x.lineJoin = 'round'; x.strokeStyle = halo; x.strokeText(text, w / 2, h / 2 + 3);
      }
      const y0 = h / 2 + 3 - lh * (LN.length - 1) / 2;
      if (LN.length > 1 && !bg) LN.forEach((q, i) => x.strokeText(q, w / 2, y0 + i * lh));
      x.fillStyle = color; LN.forEach((q, i) => x.fillText(q, w / 2, y0 + i * lh));
      const tex = track(new T.CanvasTexture(c));
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 4;
      const mat = track(new T.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
      const s = new T.Sprite(mat);
      const hw = size * 1.35;
      const nl = LN.length, hh = hw * (h / (px + pad * 1.4)) * (nl > 1 ? 0.8 : 1);
      s.scale.set(hh * w / h, hh, 1);
      s.renderOrder = 10;
      s.userData.txt = text; s.userData.lbl = bg ? 0.9 : 0.8; // 겹침 판정에 쓰는 글자 부분 비율(테두리 여백 제외)
      LBL.push(s);
      return s;
    }

    /* 장판 벽(위로 갈수록 사라지는 홀로그램 막) */
    const wallMat = (col, op) => track(new T.ShaderMaterial({
      uniforms: { uColor: { value: new T.Color(col.hex) }, uOp: { value: op }, uPulse: { value: 1 } },
      vertexShader: 'varying float vH;void main(){vH=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: 'varying float vH;uniform vec3 uColor;uniform float uOp;uniform float uPulse;void main(){float a=uOp*uPulse*pow(1.0-vH,1.6);gl_FragColor=vec4(uColor,a);}',
      transparent: true, depthWrite: false, side: T.DoubleSide
    }));
    function wallGeo(loops, h, seg, nt) { // seg = 닫지 않은 선분([a, b] 두 점씩)
      const pos = [], uv = [];
      loops.forEach(pts => {
        for (let i = 0; i < (seg ? 1 : pts.length); i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length];
          pos.push(a.x, 0, a.y, b.x, 0, b.y, b.x, h, b.y, a.x, 0, a.y, b.x, h, b.y, a.x, h, a.y);
          uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
        }
      });
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      return nt ? g : track(g);
    }

    let CUTE = null; const cutEdges = (loops, skip) => { const out = []; loops.forEach(q => q.forEach((a, i) => { const b = q[(i + 1) % q.length], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3)); let run = null;
      for (let k = 0; k < n; k++) { const p0 = { x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n }, p1 = { x: a.x + (b.x - a.x) * (k + 1) / n, y: a.y + (b.y - a.y) * (k + 1) / n }; if (skip((p0.x + p1.x) / 2, (p0.y + p1.y) / 2)) { run = null; continue; } if (run) run[1] = p1; else out.push(run = [p0, p1]); } })); return out; };
    let NOLIFT = false, zIndex = 0, ZCOL = null; // ZCOL: 장판 하나에 c(색)를 따로 준 경우 (보라 장판 등)
    function zone(shape, kind, flat) {
      let fill = pal[kind] || pal.bad, stroke = pal[kind + 'S'] || pal.badS;
      if (ZCOL) { const c = resolveColor(ZCOL); fill = Object.assign({}, c, { a: Math.min(fill.a, 0.34) }); stroke = Object.assign({}, c, { a: 0.9 }); }
      const y = 0.25 + (zIndex++) * 0.03;
      const g = new T.Group();
      const baseOp = kind === 'warn' ? Math.min(0.32, fill.a * 1.1) : Math.min(0.75, fill.a * 1.9);
      const geo = track(new T.ShapeGeometry(shape, 48)); geo.rotateX(Math.PI / 2);
      const m = new T.Mesh(geo, track(new T.MeshBasicMaterial({ color: fill.hex, transparent: true, opacity: baseOp, depthWrite: false, side: T.DoubleSide })));
      m.position.y = y; m.renderOrder = 1;
      g.add(m);
      const ex = shape.extractPoints(48);
      const loops = [ex.shape, ...ex.holes];
      const lineOp = Math.max(0.6, stroke.a);
      // 예고(warn) 장판은 점선 테두리 + 옅은 채움 → 진짜 장판(bad)과 바로 구분
      const lineMat = track(kind === 'warn' ? new T.LineDashedMaterial({ color: stroke.hex, transparent: true, opacity: 1, dashSize: 2.2, gapSize: 1.6 }) : new T.LineBasicMaterial({ color: stroke.hex, transparent: true, opacity: lineOp }));
      const segs = CUTE ? cutEdges(loops, CUTE.skip) : null; // 이웃 발판과 맞닿은 안쪽 경계는 선 · 벽을 안 그림
      if (CUTE) [m.material].forEach(q => { q.stencilWrite = true; q.stencilRef = CUTE.ref; q.stencilFunc = T.NotEqualStencilFunc; q.stencilZPass = T.ReplaceStencilOp; });
      const lines = segs ? [new T.LineSegments(track(new T.BufferGeometry().setFromPoints(segs.flat().map(p => V(p.x, y + 0.05, p.y)))), lineMat)] : loops.map(pts => new T.Line(track(new T.BufferGeometry().setFromPoints(pts.concat([pts[0]]).map(p => V(p.x, y + 0.05, p.y)))), lineMat));
      lines.forEach(l => { if (kind === 'warn') l.computeLineDistances(); l.renderOrder = 2; g.add(l); });
      const wm = wallMat(stroke, kind === 'bad' ? 0.55 : 0.4);
      const wall = new T.Mesh(segs ? wallGeo(segs, ZH[kind] || 8, 1) : wallGeo(loops, ZH[kind] || 8), wm);
      wall.position.y = y; wall.renderOrder = 3;
      g.add(wall);
      if (kind === 'bad') animators.push(t => { wm.uniforms.uPulse.value = 0.75 + 0.25 * Math.sin(t * 3); });
      // 재생 때 장판 중심에서 퍼지도록 그룹 원점을 장판 중심으로 옮김
      const c = new T.Box3().setFromObject(g).getCenter(V(0, 0, 0));
      g.children.forEach(ch => { ch.position.x -= c.x; ch.position.z -= c.z; });
      let zy = !flat && typeof heightAt === 'function' ? heightAt(c.x, c.z) : 0; // flat = 가운데 발판이 있어도 바닥 높이(경기장 테두리 고리 등)
      // 낮은 발판(높이 2.6 이하)에 걸친 장판은 가운데가 발판 틈에 있어도 발판 위에 깔림(발판 밑에 숨지 않게) · flat:1 · 처음부터 있는 어두운 바닥(shade)은 그대로
      const sh = LOWP.length ? { o: ex.shape.map(p => [p.x, p.y]), h: ex.holes.map(q => q.map(p => [p.x, p.y])) } : null;
      if (sh && flat !== 1 && !NOLIFT) { const h = liftOf(sh); if (h > zy && zy >= 0) zy = h; }
      if (zy < 0) { const sz = new T.Box3().setFromObject(g).getSize(V(0, 0, 0)), rr = Math.max(sz.x, sz.z) / 2; if (PITS.some(p => Math.hypot(c.x - p.x, c.z - p.z) + rr > p.r * 0.62)) zy = 0; } // 구덩이보다 큰 장판은 바닥 높이
      g.position.set(c.x, zy, c.z);
      g.userData.z = { fill: m, baseOp, lineMat, lineOp, wall, home: g.position.clone(), lines, kind };
      if (sh && !NOLIFT && flat !== 1) { const n = sh.o.length, st = Math.max(1, Math.round(n / 14)); g.userData.z.smp = sh.o.filter((_, j) => j % st === 0).map(p => [(p[0] - c.x) * 0.86, (p[1] - c.z) * 0.86]); } // 움직이는 장판이 낮은 발판을 밟았는지 볼 점
      if (zy > 0 && TALLT.some(p => onPlat(p, c.x, c.z))) g.userData.z.live = 1; // 때가 있는 높은 발판 위 장판: 발판이 오기 전 · 사라진 뒤엔 바닥으로
      G.zones.add(g);
      return g;
    }

    /* --- 화살표 / 줄 --- */
    function tubeAlong(points, color, { dash = false, radius = 0.9, head = true } = {}) {
      const mat = track(new T.MeshStandardMaterial({ color, roughness: 0.5 }));
      const curve = new T.CatmullRomCurve3(points);
      const len = curve.getLength();
      const headLen = head ? Math.min(7, len * 0.35) : 0;
      const usable = 1 - headLen / len;
      const g = new T.Group();
      const piece = (u0, u1) => {
        const pts = []; const n = Math.max(2, Math.ceil((u1 - u0) * len / 2));
        for (let i = 0; i <= n; i++) pts.push(curve.getPointAt(u0 + (u1 - u0) * i / n));
        const tg = track(new T.TubeGeometry(new T.CatmullRomCurve3(pts), n * 2, radius, 8, false));
        const m = new T.Mesh(tg, mat); m.castShadow = true; m.userData.u = [u0, u1]; g.add(m);
      };
      if (dash) { const step = 5 / len; for (let u = 0; u < usable; u += step * 1.8) piece(u, Math.min(u + step, usable)); }
      else piece(0, usable);
      if (head) {
        const tip = curve.getPointAt(1), dir = curve.getTangentAt(1).normalize();
        const cone = new T.Mesh(track(new T.ConeGeometry(radius * 3, headLen, 16)), mat);
        cone.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
        cone.position.copy(tip).addScaledVector(dir, -headLen / 2);
        cone.castShadow = true;
        cone.userData.head = 1;
        g.add(cone);
      }
      g.userData.reveal = u => {
        g.children.forEach(m => {
          if (m.userData.head) { m.visible = u >= 0.98; return; }
          const [u0, u1] = m.userData.u, f = clamp01((u - u0) / (u1 - u0 || 1));
          m.visible = f > 0;
          m.geometry.setDrawRange(0, f >= 1 ? Infinity : Math.floor(m.geometry.index.count * f / 6) * 6);
        });
      };
      G.guides.add(g);
      return g;
    }

    /* --- 머리 위 표시: 보석(징표), 별(어그로) --- */
    function gem(color) {
      const g = new T.Group();
      const m = new T.Mesh(track(new T.OctahedronGeometry(4.0)), track(new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.3 })));
      m.scale.set(1, 1.5, 1); m.castShadow = true; g.add(m);
      const halo = new T.Mesh(track(new T.RingGeometry(3.9, 4.8, 32)), track(new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false })));
      g.add(halo);
      { const gf = t => { const mv = !REDUCED; if (mv) m.rotation.y = t * 2.2; const ic = g.parent && g.parent.userData && g.parent.userData.mitIcons, up = ic && Object.values(ic).some(x => x.visible) ? 16 : 0; g.position.y = g.userData.y + up + (mv ? Math.sin(t * 3) * 0.6 : 0); halo.lookAt(camera.position); if (mv) halo.scale.setScalar(1 + 0.15 * Math.sin(t * 4)); };
        gf.always = 1; animators.push(gf); } // 움직임 줄이기에서도 높이는 잡아 줌
      return g;
    }
    function star() {
      const s = new T.Shape();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 1.1 : 2.6, a = i / 10 * Math.PI * 2 - Math.PI / 2; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      const geo = track(new T.ExtrudeGeometry(s, { depth: 0.8, bevelEnabled: false })); geo.center();
      const m = new T.Mesh(geo, track(new T.MeshStandardMaterial({ color: '#f5c542', emissive: '#f5a623', emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.4 })));
      m.castShadow = true;
      m.scale.setScalar(1.35);
      const g = new T.Group(); g.add(m);
      animators.push(t => { m.rotation.y = t * 1.8; });
      return g;
    }

    /* --- 말(롤) / 보스 --- */
    const pawns = {};
    let DUCK = null; const duckKit = () => DUCK || (DUCK = { base: track(new T.CylinderGeometry(5.4, 5.8, 0.8, 36)), body: track(new T.CapsuleGeometry(4, 8, 6, 24)), beak: track(new T.ConeGeometry(2.05, 4.8, 16).rotateX(Math.PI / 2).translate(0, 0, 4.9)), eye: track(new T.SphereGeometry(1.25, 16, 12)), pupil: track(new T.SphereGeometry(0.62, 12, 10)), tip: track(new T.CylinderGeometry(3.1, 3.3, 0.8, 3).translate(0, 0, 6.2)),
      mBeak: track(new T.MeshStandardMaterial({ color: 0xffa928, roughness: 0.4 })), mEye: track(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })), mPupil: track(new T.MeshBasicMaterial({ color: 0x111111 })) });
    function pawn(role, p) {
      const col = RC[role[0]] || '#666';
      const g = new T.Group();
      const mat = track(new T.MeshStandardMaterial({ color: col, roughness: 0.45, metalness: 0.05, transparent: true }));
      // 다시보기(replay3d.js playerMesh)와 같은 오리: 둥근 몸 + 눈 + 부리(앞) + 발밑 고리
      const D = duckKit();
      const base = new T.Mesh(D.base, mat); base.position.y = 0.4;
      const body = new T.Mesh(D.body, mat); body.position.y = 8.4;
      const face = new T.Mesh(D.beak, D.mBeak); face.position.set(0, 10.1, 0); // 부리 + 눈 = 앞. 이 묶음이 바라보는 쪽으로 돎(몸은 둥글어서 그대로 둬도 됨)
      [-1, 1].forEach(sx => { const ew = new T.Mesh(D.eye, D.mEye); ew.position.set(sx * 1.6, 2.2, 3.15); face.add(ew); const pu = new T.Mesh(D.pupil, D.mPupil); pu.position.set(sx * 1.6, 2.3, 4.2); face.add(pu); });
      const tip = new T.Mesh(D.tip, mat); tip.position.y = -9.7; face.add(tip); // 발밑 고리의 앞 표시: 뒤에서 봐도 어디를 보는지 보임
      [base, body, face].forEach(m => { m.castShadow = true; m.userData.role = role; g.add(m); });
      const ringMat = track(new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false }));
      const ring = new T.Mesh(track(new T.RingGeometry(7, 9, 48)), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.6;
      g.add(ring);
      const tag = label(role, { color: '#fff', bg: col, size: 5.5 }); tag.position.y = 21; tag.userData.role = role; g.add(tag);
      g.userData.mitIcons = {};
      // 마우스로 잡기 쉽게 보이지 않는 넓은 영역
      const hit = new T.Mesh(track(new T.CylinderGeometry(8, 8, 30, 12)), track(new T.MeshBasicMaterial({ visible: false })));
      hit.position.y = 14; hit.userData.role = role; g.add(hit);
      g.position.copy(W3(p));
      G.units.add(g);
      pawns[role] = { g, mat, ring, ringMat, tag, topY: 27, body: [base, body, face], face };
      return g;
    }
    function boss(name, p, o) {
      const col = o.c || BC[name] || (o.sh === 'd' ? '#9bbf6a' : '#555');
      const r = o.r || (o.sh === 'd' ? 5 : 11);
      const g = new T.Group();
      const mat = track(new T.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.15 }));
      // md:'손' = 처음 모양(모형 '이름:손', 없으면 '손') · 단계마다 바꾸기는 seq 의 form
      const base = String(name || '').replace(/#\d+$/, ''), mdOf = v => !name || o.plain || !window.JamMD ? null : v ? (JamMD.build(T, base + ':' + v, r, col, p) || JamMD.build(T, String(v), r, col, p)) : JamMD.build(T, base, r, col, p);
      const md = mdOf(o.md != null && o.md !== '' ? String(o.md) : ''), sp = md && { top: md.top, ls: md.ls };
      if (md) { md.g.traverse(x => { if (x.geometry) track(x.geometry); if (x.material) track(x.material); }); g.add(md.g); md.anims.forEach(f => { const w = t => { if (!g.userData.still) f(t); }; if (f.always) w.always = f.always; animators.push(w); }); /* idle:'still' 이면 모형 움직임 멈춤 */ if (md.beast) g.userData.beast = md.beast; if (md.parts) g.userData.parts = md.parts; g.userData.mdg = md.g; g.userData.mdTop = md.top; g.userData.mdOf = mdOf; }
      if (sp) { if (!(o && o.nl)) { const l = label(String(name).replace(/#\d+$/, ''), { size: sp.ls || 6 }); l.position.y = sp.top + 6; l.userData.lpri = 2; g.add(l); g.userData.mdLab = l; g.userData.nameLab = l; g.userData.nameSz = sp.ls || 6; } }
      else if (o.sh === 'd') {
        // 오브젝트: 받침 위에 떠 있는 마름모(보스·몬스터·애드의 기둥 모양과 구별)
        const d = new T.Mesh(track(new T.OctahedronGeometry(r * 0.95)), track(new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.25, roughness: 0.3, metalness: 0.2 })));
        d.scale.set(1, 1.45, 1); d.position.y = r * 1.6 + 2; d.castShadow = true; g.add(d);
        const base = new T.Mesh(track(new T.CylinderGeometry(r * 0.9, r * 1.05, 1.2, 4)), mat); base.rotation.y = Math.PI / 4; base.position.y = 0.6; g.add(base);
        animators.push(t => { d.rotation.y = t * 1.2; d.position.y = r * 1.6 + 2 + Math.sin(t * 2 + p[0]) * 0.6; });
        if (name && !(o && o.nl)) { const l = label(String(name).replace(/#\d+$/, ""), { size: 5 }); l.position.y = r * 3.4 + 6; g.add(l); g.userData.nameLab = l; g.userData.nameSz = 5; }
      } else if (!name && r < 8) {
        const s = new T.Mesh(track(new T.IcosahedronGeometry(r * 0.9, 1)), mat); s.position.y = r + 2; s.castShadow = true; g.add(s);
        animators.push(t => { s.position.y = r + 2 + Math.sin(t * 2 + p[0]) * 0.8; s.rotation.y = t * 0.6; });
      } else {
        const h = r < 9 ? 14 : 24;
        const body = new T.Mesh(track(new T.CylinderGeometry(r * 0.55, r * 0.85, h, 8)), mat); body.position.y = h / 2; body.castShadow = true; g.add(body);
        const gm = new T.Mesh(track(new T.OctahedronGeometry(r * 0.55)), track(new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.2 })));
        gm.position.y = h + r * 0.75; gm.castShadow = true; g.add(gm);
        animators.push(t => { gm.rotation.y = t * 0.8; gm.position.y = h + r * 0.75 + Math.sin(t * 1.6) * 0.7; });
        const base = new T.Mesh(track(new T.CircleGeometry(r, 48)), track(new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.25, depthWrite: false })));
        base.rotation.x = -Math.PI / 2; base.position.y = 0.4; g.add(base);
        if (name && !(o && o.nl)) { const l = label(String(name).replace(/#\d+$/, ""), { size: 6 }); l.position.y = h + r * 1.6 + 6; g.add(l); g.userData.nameLab = l; g.userData.nameSz = 6; }
        g.userData.mdTop = h + r * 1.4;
      }
      // 몸 색(paint) · 테두리 빛(rim): 고를 때만 바뀜. 색 바꾸기(seq recolor)가 쓸 재료 목록도 여기서 만들어 둠
      g.userData.pmesh = paintPrep(g);
      { const P = paintOf(o, col); g.userData.paint0 = P; if (P) paintApply(g.userData.pmesh, P, null, 0); }
      if (o.rim) rimAdd(g, typeof o.rim === 'string' ? o.rim : '#d8ecff');
      g.position.copy(W3(p));
      G.units.add(g);
      return g;
    }
    /* --- 몸 색 입히기: 모형 재료 색을 c 의 색조로 (밝기 흐름은 살려서 무늬 · 그늘은 남음). 눈 같은 불투명 단색(MeshBasic)은 그대로
       항목 paint:1(=c) | '#색' | {c, k:세기 0~1} · seq recolor 가 같은 방법으로 바꿈. 원래 색은 재료 userData.pc0 (가림 풀기가 복제해도 따라감) */
    const pHs = {}, pTs = {}, pTmp = new T.Color(), pA = new T.Color(), pB = new T.Color();
    function paintPrep(g) { const ms = [];
      g.traverse(o => { if (o.isSprite || !o.isMesh || !o.material || o.userData.noPaint) return; let ok = false;
        [].concat(o.material).forEach(mt => { if (!mt || !mt.color || mt.visible === false) return; if (mt.isMeshBasicMaterial && !mt.transparent) return;
          if (!mt.userData.pc0) mt.userData.pc0 = [mt.color.getHex(), mt.emissive ? mt.emissive.getHex() : -1]; ok = true; });
        if (ok) ms.push(o); });
      return ms; }
    function paintOf(o, col) { const v = o && o.paint; if (!v) return null; const c = typeof v === 'string' ? v : v.c || o.c || col; return c ? { c: String(c), k: v.k != null ? clamp01(+v.k) : 1 } : null; }
    function paintHex(hex, P, out) { out.setHex(hex); if (!P || !(P.k > 0)) return out; out.getHSL(pHs); pTmp.set(P.c).getHSL(pTs);
      const w = 1 - Math.abs(2 * pHs.l - 1), l = pHs.l + (pTs.l - pHs.l) * (0.55 + 0.35 * w); pTmp.setHSL(pTs.h, pTs.s, Math.max(0, Math.min(1, l))); return out.lerp(pTmp, P.k); }
    // A → B 를 f 만큼 (A · B = {c, k} 또는 null = 원래 색)
    function paintApply(ms, A, B, f) { (ms || []).forEach(o => [].concat(o.material).forEach(mt => { const c0 = mt && mt.userData.pc0; if (!c0) return;
      paintHex(c0[0], A, pA); if (f > 0) pA.lerp(paintHex(c0[0], B, pB), f); mt.color.copy(pA);
      if (mt.emissive && c0[1] > 0) { paintHex(c0[1], A, pA); if (f > 0) pA.lerp(paintHex(c0[1], B, pB), f); mt.emissive.copy(pA); }
      else if (mt.emissive && c0[1] === 0 && mt.transparent) { pA.setRGB(0, 0, 0); if (A && A.c) pA.set(A.c).multiplyScalar(0.35 * A.k); if (f > 0) { pB.setRGB(0, 0, 0); if (B && B.c) pB.set(B.c).multiplyScalar(0.35 * B.k); pA.lerp(pB, f); } mt.emissive.copy(pA); } })); } // 유리 · 거품처럼 투명한 재료는 은은한 빛도 그 색으로
    // 테두리 빛(rim): 어두운 반투명 모형(검은 망토 유령 등)도 윤곽이 보이게 각 부품 뒤에 살짝 큰 밝은 뒷면 껍질
    function rimAdd(g, c) { const m = track(new T.MeshBasicMaterial({ color: c, side: T.BackSide, transparent: true, opacity: 0.5, depthWrite: false })), list = [];
      g.traverse(o => { if (o.isMesh && o.material && !o.userData.noPaint && [].concat(o.material).some(mt => mt && (mt.isMeshStandardMaterial || mt.isMeshPhongMaterial || mt.isMeshLambertMaterial) && mt.visible !== false)) list.push(o); });
      list.forEach(o => { const s = new T.Mesh(o.geometry, m); s.scale.setScalar(1.14); s.userData.noPaint = 1; s.castShadow = false; o.add(s); }); }
    // 필드 마커: 게임과 같은 색·모양 (A·1 빨강, B·2 노랑, C·3 파랑, D·4 보라 / 글자는 원, 숫자는 사각)
    const WM = { A: '#e8474d', B: '#f0b92c', C: '#3d8fe0', D: '#a65ee0', 1: '#e8474d', 2: '#f0b92c', 3: '#3d8fe0', 4: '#a65ee0' };
    function waymark(ch, p) {
      const m = strip(ch), col = WM[m] || '#f0b92c', sq = /^[1-4]$/.test(m), S = 7.5;
      const g = new T.Group();
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
      x.fillStyle = col; x.globalAlpha = .32; x.strokeStyle = col; x.lineWidth = 10;
      x.beginPath(); if (sq) x.roundRect(8, 8, 112, 112, 10); else x.arc(64, 64, 56, 0, Math.PI * 2); x.fill();
      x.globalAlpha = 1; x.stroke();
      x.font = '900 70px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.lineWidth = 10; x.strokeStyle = col; x.strokeText(m, 64, 70); x.fillStyle = '#fff'; x.fillText(m, 64, 70);
      const tex = track(new T.CanvasTexture(c)); tex.colorSpace = T.SRGBColorSpace;
      const tile = new T.Mesh(track(new T.PlaneGeometry(S * 2, S * 2)), track(new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })));
      tile.rotation.x = -Math.PI / 2; tile.position.y = 0.5; g.add(tile);
      // 빛 기둥: 원 마커는 원통, 숫자 마커는 사각
      const loop = sq ? [{ x: -S, y: -S }, { x: S, y: -S }, { x: S, y: S }, { x: -S, y: S }]
        : Array.from({ length: 32 }, (_, i) => ({ x: Math.cos(i / 32 * Math.PI * 2) * S, y: Math.sin(i / 32 * Math.PI * 2) * S }));
      const beam = new T.Mesh(wallGeo([loop], 26), wallMat(parseRGBA(col), 0.55));
      g.add(beam);
      const tag = label(m, { color: '#fff', bg: col, size: 4.5 }); tag.position.y = 30; tag.userData.lpri = 2; g.add(tag);
      // 공략 순서에서 이 징을 말하는 줄이면 반짝임 (빛 고리 + 기둥 출렁임)
      const ring = new T.Mesh(track(new T.RingGeometry(S * 1.15, S * 1.6, sq ? 4 : 40, 1, sq ? Math.PI / 4 : 0)), track(new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.7; ring.visible = false; g.add(ring);
      g.userData.wm = { m, ring, beam, tile, tag, ty: tag.position.y };
      g.position.copy(W3(p));
      G.units.add(g);
      return g;
    }

    /* --- 필드 --- */
    // 전장: {arena:'rect', w, h, rot} · {arena:'poly', pts:[[x,y],…]}(볼록한 모양: 마름모 · 세모 …) · {arena:'none'}(바닥 없이 발판만) · 없으면 둥근 판(반지름 100)
    // 장면 중간에 바꾸기: 전장 항목을 하나 더 적고 sq:N 을 줌 → N번째 장면부터 그 모양 (이때는 {arena:'circle', r} 도 됨). 새 모양 밖의 옛 바닥은 조각나 무너져 떨어지고(old:'sink' = 가라앉음 · 'gone' = 바로 사라짐), 새로 생기는 자리는 솟아올라 붙음 · dl:때(0~1)
    //   장판 clip · 넉백 가장자리 · 카드 이어 걷기도 그 장면의 전장 모양을 씀 · lay:'rect:100x100' = 다음 카드와 같은 전장으로 치고 이어 걷게 함
    const ring0 = (r, n) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; });
    const normA = o => { if (!o || (o.arena === 'rect' && !o.rot)) return o; const a = (o.rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), w0 = o.w || (o.arena === 'none' ? 100 : 64), h0 = o.h || (o.arena === 'none' ? 100 : 96), rd = /^(circle|round)$/.test(o.arena);
      const pts = o.arena === 'poly' ? o.pts.map(v => xy(v)) : o.arena === 'none' ? null : rd ? ring0(o.r || 100, 96) : [[-w0, -h0], [w0, -h0], [w0, h0], [-w0, h0]].map(([x, z]) => [x * c - z * s, x * s + z * c]);
      return Object.assign({}, o, { pts, rd, none: o.arena === 'none', w: pts ? Math.max(...pts.map(v => Math.abs(v[0]))) : w0, h: pts ? Math.max(...pts.map(v => Math.abs(v[1]))) : h0 }); };
    const AR = normA(items.find(o => o && /^(rect|poly|none)$/.test(o.arena) && !(+o.sq > 0)));
    const ARS = items.filter(o => o && o.arena && +o.sq > 0).map(normA).sort((a, b) => a.sq - b.sq), ARX = ARS.length > 0 || !!(AR && (AR.pts || AR.none));
    const arAt = n => { let a = AR; ARS.forEach(x => { if (+x.sq <= n) a = x; }); return a; }; // n번째 장면(sq 와 같은 셈)의 전장
    const arPts = a => !a ? ring0(100, 144) : a.none ? [[-400, -400], [400, -400], [400, 400], [-400, 400]] : a.pts || [[-(a.w || 64), -(a.h || 96)], [a.w || 64, -(a.h || 96)], [a.w || 64, a.h || 96], [-(a.w || 64), a.h || 96]];
    const arSig = a => a && a.lay ? a.lay : !a || (a.rd && (a.r || 100) === 100) ? 'round' : a.rd ? 'round:' + a.r : a.none ? 'none' : a.pts ? 'poly:' + a.pts.map(v => v.map(x => Math.round(x)).join()).join(' ') : 'rect:' + (a.w || 64) + 'x' + (a.h || 96);
    // 지형: {plat:'hex'|'round'|'box', at|xy, r, h, w?, d?} → 솟은 발판. 폰·보스·장판이 그 높이에 섬
    // path = 두 점(from, to) 사이 너비 w 통로 · box 의 rot = 시계 방향으로 돌린 각도 · poly = 꼭짓점 pts:[[x,y],…](볼록한 모양: 세모 · 마름모 …)
    const PLATS = items.filter(o => o && o.plat).map(o => {
      if (o.plat === 'path') { const a = xy(o.from), b = xy(o.to); return { o, a, b, x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, r: 0, h: o.h || 0, w: o.w || 12, len: Math.hypot(b[0] - a[0], b[1] - a[1]) }; }
      if (o.plat === 'poly') { const q = o.pts.map(v => xy(v)), X = q.map(v => v[0]), Z = q.map(v => v[1]), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z); return { o, pts: q, x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.max(x1 - x0, z1 - z0) / 2, h: o.h || 0 }; }
      const [x, z] = at(o); return { o, x, z, r: o.r || 20, h: o.h || 0, w: o.w, d: o.d }; });
    const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
    const PITS = PLATS.filter(p => p.o.plat === 'pit'); // pit = 움푹 파인 곳 {plat:'pit', at|xy, r, h(깊이)} · 바닥 r*0.55 안이 가장 깊고 둘레까지 비탈
    function pitAt(x, z) { let y = 0; PITS.forEach(p => { const d = Math.hypot(x - p.x, z - p.z), rb = p.r * 0.55; if (d >= p.r) return; const v = d <= rb ? -p.h : -p.h * (p.r - d) / (p.r - rb); if (v < y) y = v; }); return y; }
    const inPoly = (x, z, q) => { let s = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const a = q[i], b = q[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) s = !s; } return s; };
    const boxPts = p => { const a = (p.o.rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), w = p.w / 2, d = p.d / 2; return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, z]) => [p.x + x * c - z * s, p.z + x * s + z * c]); }; // 돌린 네모 발판의 꼭짓점
    PLATS.forEach(p => { if (p.o.plat === 'box' && p.o.rot) p.pts = boxPts(p); });
    const onPlat = (p, x, z) => { const k = p.o.plat; return k === 'path' ? segD(x, z, p.a, p.b) <= p.w / 2 : p.pts ? inPoly(x, z, p.pts) : k === 'box' ? Math.abs(x - p.x) <= p.w / 2 && Math.abs(z - p.z) <= p.d / 2 : Math.hypot(x - p.x, z - p.z) <= p.r * (k === 'hex' ? 0.88 : 1); };
    // p.now = 때(sq · gq)가 있는 발판의 지금 높이(아직 안 나왔거나 사라졌으면 -1) → 허공에 뜬 채로 서 있지 않게
    function heightAt(x, z) { let y = pitAt(x, z); PLATS.forEach(p => { const k = p.o.plat; if (k === 'pit' || p.o.topple != null) return; const h = p.now != null ? p.now : p.h; if (h > y && onPlat(p, x, z)) y = h; }); return y; }
    // 낮은 발판(LOWP)과 장판 모양이 겹치면 그 발판 높이 · 움직이는 장판은 둘레 점으로 잼
    const LOWP = PLATS.filter(p => p.o.plat !== 'pit' && p.o.topple == null && p.h > 0 && p.h <= 2.6).sort((a, b) => b.h - a.h), TALLT = PLATS.filter(p => p.o.plat !== 'pit' && p.o.topple == null && p.h > 2.6 && (+p.o.sq > 0 || p.o.gq != null));
    LOWP.forEach(p => { const q = p.a ? [p.a, p.b] : p.pts || [[p.x, p.z]], m = p.a ? p.w / 2 : p.pts ? 0 : p.w ? 0 : p.r, X = q.map(v => v[0]), Z = q.map(v => v[1]), w = p.w && !p.a && !p.pts ? p.w / 2 : m, d = p.w && !p.a && !p.pts ? p.d / 2 : m; p.bb = [Math.min(...X) - w, Math.min(...Z) - d, Math.max(...X) + w, Math.max(...Z) + d]; });
    function liftOf(sh) { const X = sh.o.map(p => p[0]), Z = sh.o.map(p => p[1]), b = [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)];
      for (const p of LOWP) { const B = p.bb; if (B[0] > b[2] || B[2] < b[0] || B[1] > b[3] || B[3] < b[1]) continue; let n = 0;
        for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) { const x = B[0] + (B[2] - B[0]) * (i + 0.5) / 7, z = B[1] + (B[3] - B[1]) * (j + 0.5) / 7; if (x < b[0] || x > b[2] || z < b[1] || z > b[3] || !onPlat(p, x, z) || !inPoly(x, z, sh.o) || sh.h.some(q => inPoly(x, z, q))) continue; if (++n >= 2) return p.h; } }
      return 0; }
    const moveY = (Z, x, z) => { let y = heightAt(x, z); if (Z && Z.smp && y >= 0) for (const p of LOWP) { const h = p.now != null ? p.now : p.h; if (h > y && Z.smp.some(q => onPlat(p, x + q[0], z + q[1]))) y = h; } return y; };
    const easeY = (g, y) => { const c = g.userData.hy; g.userData.hy = c == null ? y : c + (y - c) * 0.22; return g.userData.hy; };
    let FG = G.floor;
    const deckRect = AR => {
      // 직사각형 갑판 (극 리바이어선 등): 반폭 w, 반길이 h. 주변은 바다. rail:false 면 난간 없음
      const w = AR.w || 64, h = AR.h || 96;
      const sea = new T.Mesh(track(new T.PlaneGeometry(900, 900)), track(new T.MeshStandardMaterial({ color: dark ? 0x173a5c : 0x8fc3e8, roughness: 0.6 })));
      sea.rotation.x = -Math.PI / 2; sea.position.y = -8; sea.receiveShadow = true; FG.add(sea);
      const fm = track(new T.MeshStandardMaterial({ color: pal.floor.hex, roughness: 0.95 }));
      const deck = new T.Mesh(track(new T.BoxGeometry(w * 2, 4, h * 2)), fm); deck.position.y = -2; deck.receiveShadow = true; FG.add(deck);
      const hull = new T.Mesh(track(new T.BoxGeometry(w * 2 + 2, 10, h * 2 + 2)), track(new T.MeshStandardMaterial({ color: pal.rim.hex, roughness: 0.9 }))); hull.position.y = -9; FG.add(hull);
      if (AR.rail !== false) {
        const rm = track(new T.MeshStandardMaterial({ color: pal.rim.hex, roughness: 0.6 }));
        [[0, -h, w * 2, 1.6], [0, h, w * 2, 1.6], [-w, 0, 1.6, h * 2], [w, 0, 1.6, h * 2]].forEach(([x, z, sx, sz]) => { const r = new T.Mesh(track(new T.BoxGeometry(sx, 3, sz)), rm); r.position.set(x, 1.5, z); FG.add(r); });
      }
      // tiles: n → n×n 바둑판 발판(극 신룡 등). 칸마다 색을 번갈아 칠하고 칸 사이에 홈
      if (AR.tiles) {
        const n = AR.tiles, cw = w * 2 / n, ch = h * 2 / n, c0 = new T.Color(pal.floor.hex), c1 = c0.clone().lerp(new T.Color(pal.rim.hex), 0.28);
        for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
          const t = new T.Mesh(track(new T.PlaneGeometry(cw - 1.6, ch - 1.6)), track(new T.MeshStandardMaterial({ color: (a + b) % 2 ? c1 : c0, roughness: 0.9 })));
          t.rotation.x = -Math.PI / 2; t.position.set(-w + cw * (a + 0.5), 0.06, -h + ch * (b + 0.5)); t.receiveShadow = true; FG.add(t);
        }
      }
      // lift: 엘리베이터(해후편 4 등). 바다 대신 수직 통로 벽(북 · 서 · 동) + 가로대가 위로 흘러감 = 내려가는 중
      if (AR.lift) {
        sea.visible = false; hull.scale.y = 3; hull.position.y = -20;
        const g = w + 8, gh = h + 8, wm = track(new T.MeshStandardMaterial({ color: pal.rim.hex, roughness: 0.85, transparent: true, opacity: 0.55, side: T.DoubleSide }));
        const bm = track(new T.MeshStandardMaterial({ color: new T.Color(pal.rim.hex).lerp(new T.Color('#000000'), 0.25), roughness: 0.7 }));
        const walls = [[0, -gh, g * 2, 0, 0], [-g, 0, gh * 2, 0, Math.PI / 2], [g, 0, gh * 2, 0, Math.PI / 2]];
        const bars = [];
        walls.forEach(([x, z, len, , ry]) => {
          const wl = new T.Mesh(track(new T.PlaneGeometry(len, 120)), wm); wl.position.set(x, 10, z); wl.rotation.y = ry; FG.add(wl);
          for (let k = 0; k < 9; k++) { const b = new T.Mesh(track(new T.BoxGeometry(len, 1.6, 1.6)), bm); b.position.set(x, -50 + k * 14, z); b.rotation.y = ry; FG.add(b); bars.push(b); }
        });
        if (!REDUCED) animators.push(t => { bars.forEach((b, i) => { b.position.y = -50 + ((Math.floor(i % 9) * 14 + t * 9) % 126); }); });
      }
      // hall: 실내 통로(침공편 3 입장 등). 바다 대신 서 · 동 양옆에 높은 벽
      if (AR.hall) {
        sea.visible = false; hull.scale.y = 3; hull.position.y = -20;
        const hm = track(new T.MeshStandardMaterial({ color: pal.rim.hex, roughness: 0.85, transparent: true, opacity: 0.5, side: T.DoubleSide }));
        [-w - 1, w + 1].forEach(x => { const wl = new T.Mesh(track(new T.PlaneGeometry(h * 2, 34)), hm); wl.position.set(x, 15, 0); wl.rotation.y = Math.PI / 2; FG.add(wl); });
      }
      const dm = track(new T.LineDashedMaterial({ color: pal.rim.hex, dashSize: 2.5, gapSize: 3 }));
      if (!AR.tiles) [[V(0, .15, -h), V(0, .15, h)], [V(-w, .15, 0), V(w, .15, 0)]].forEach(pp => { const l = new T.LineSegments(track(new T.BufferGeometry().setFromPoints(pp)), dm); l.computeLineDistances(); FG.add(l); });
      [['북', 0, -h - 12], ['남', 0, h + 12], ['서', -w - 12, 0], ['동', w + 12, 0]].forEach(([t, x, z]) => { const lb = label(t, { color: pal.sub.hex, halo: pal.card.hex, size: 8 }); lb.position.set(x, 4, z); FG.add(lb); });
      return deck;
    };
    const deckRound = () => {
      const fm = track(new T.MeshStandardMaterial({ color: pal.floor.hex, roughness: 0.95 }));
      let disc;
      if (PITS.length) { // 구덩이가 있으면 바닥에 구멍을 뚫고 비탈 + 바닥을 따로
        const sh = new T.Shape(); sh.absarc(0, 0, 100, 0, Math.PI * 2, false);
        PITS.forEach(p => { const hl = new T.Path(); hl.absarc(p.x, -p.z, p.r, 0, Math.PI * 2, true); sh.holes.push(hl); });
        const eg = new T.ExtrudeGeometry(sh, { depth: 4, bevelEnabled: false, curveSegments: 96 }); eg.rotateX(-Math.PI / 2); eg.translate(0, -4, 0);
        disc = new T.Mesh(track(eg), fm); disc.receiveShadow = true; FG.add(disc);
        const pm = track(new T.MeshStandardMaterial({ color: new T.Color(pal.floor.hex).lerp(new T.Color(pal.rim.hex), 0.7), roughness: 0.95, side: T.DoubleSide }));
        PITS.forEach(p => {
          const wall = new T.Mesh(track(new T.CylinderGeometry(p.r, p.r * 0.55, p.h, 64, 1, true)), pm); wall.position.set(p.x, -p.h / 2, p.z); wall.receiveShadow = true; FG.add(wall);
          const bot = new T.Mesh(track(new T.CircleGeometry(p.r * 0.55, 64)), pm); bot.rotation.x = -Math.PI / 2; bot.position.set(p.x, -p.h + 0.02, p.z); bot.receiveShadow = true; FG.add(bot);
          const rimL = new T.Mesh(track(new T.TorusGeometry(p.r, 0.7, 8, 96)), track(new T.MeshStandardMaterial({ color: pal.rim.hex, roughness: 0.6 }))); rimL.rotation.x = Math.PI / 2; rimL.position.set(p.x, 0.2, p.z); FG.add(rimL);
          if (p.o.lb) { const lb = label(p.o.lb, { color: pal.sub.hex, halo: pal.card.hex, size: 7 }); lb.position.set(p.x, 4, p.z + p.r + 4); FG.add(lb); }
        });
      } else { disc = new T.Mesh(track(new T.CylinderGeometry(100, 100, 4, 128)), fm); disc.position.y = -2; disc.receiveShadow = true; FG.add(disc); }
      const rim = new T.Mesh(track(new T.TorusGeometry(100.5, 1.4, 12, 160)), track(new T.MeshStandardMaterial({ color: pal.rim.hex, roughness: 0.6 })));
      rim.rotation.x = Math.PI / 2; rim.position.y = 0.2; rim.renderOrder = -2; FG.add(rim); // 맨 먼저 그림 → 무대보다 넓은 바닥 모델(이면)이 덮을 수 있음
      const skirt = new T.Mesh(track(new T.CylinderGeometry(101, 96, 22, 128, 1, true)), track(new T.MeshStandardMaterial({ color: pal.rim.hex, roughness: 0.9, side: T.DoubleSide })));
      skirt.position.y = -13; FG.add(skirt);
      const dm = track(new T.LineDashedMaterial({ color: pal.rim.hex, dashSize: 2.5, gapSize: 3 }));
      const circ = []; for (let i = 0; i <= 128; i++) { const a = i / 128 * Math.PI * 2; circ.push(V(Math.cos(a) * 50, 0.15, Math.sin(a) * 50)); }
      const l1 = new T.Line(track(new T.BufferGeometry().setFromPoints(circ)), dm); l1.computeLineDistances(); FG.add(l1);
      [[V(0, .15, -100), V(0, .15, 100)], [V(-100, .15, 0), V(100, .15, 0)]].forEach(pp => {
        const l = new T.LineSegments(track(new T.BufferGeometry().setFromPoints(pp)), dm); l.computeLineDistances(); FG.add(l);
      });
      [['북', 0], ['동', 90], ['남', 180], ['서', 270]].forEach(([t, a]) => {
        const s = label(t, { color: pal.sub.hex, halo: pal.card.hex, size: 8 }); s.position.copy(W3(P(a, 114), 4)); FG.add(s);
      });
      return disc;
    };
    // 여러 각 · 돌린 네모 · 둥근(때를 준 것) 전장 · 바닥 없는 전장
    const deckPoly = (A, sea0) => {
      if (sea0 && A.sea !== 0) { const sea = new T.Mesh(track(new T.PlaneGeometry(900, 900)), track(new T.MeshStandardMaterial({ color: dark ? 0x173a5c : 0x8fc3e8, roughness: 0.6 }))); sea.rotation.x = -Math.PI / 2; sea.position.y = -8; sea.receiveShadow = true; FG.add(sea); }
      const rm = track(new T.MeshStandardMaterial({ color: pal.rim.hex, roughness: 0.9 })); let deck = null;
      if (A.pts) { const mk = (k, dep, y, m) => { const s = new T.Shape(); A.pts.forEach(([x, z], j) => { const L = Math.hypot(x, z) || 1, q = (L + k) / L; j ? s.lineTo(x * q, -z * q) : s.moveTo(x * q, -z * q); }); const g = new T.ExtrudeGeometry(s, { depth: dep, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y - dep, 0); const M = new T.Mesh(track(g), m); M.receiveShadow = true; M.userData.body = 1; FG.add(M); return M; };
        deck = mk(0, 4, 0, track(new T.MeshStandardMaterial({ color: A.c ? resolveColor(A.c).hex : pal.floor.hex, roughness: 0.95 }))); mk(1.2, 10, -4, rm);
        const e = new T.Line(track(new T.BufferGeometry().setFromPoints(A.pts.concat([A.pts[0]]).map(([x, z]) => V(x, 0.12, z)))), track(new T.LineBasicMaterial({ color: pal.rim.hex }))); e.userData.body = 1; FG.add(e);
        if (A.rail === true) A.pts.forEach((a, j) => { const c = A.pts[(j + 1) % A.pts.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]), r = new T.Mesh(track(new T.BoxGeometry(1.6, 3, L + 1.2)), rm); r.position.set((a[0] + c[0]) / 2, 1.5, (a[1] + c[1]) / 2); r.rotation.y = Math.atan2(c[0] - a[0], c[1] - a[1]); r.userData.body = 1; FG.add(r); }); }
      [['북', 0, -A.h - 12], ['남', 0, A.h + 12], ['서', -A.w - 12, 0], ['동', A.w + 12, 0]].forEach(([t, x, z]) => { const lb = label(t, { color: pal.sub.hex, halo: pal.card.hex, size: 8 }); lb.position.set(x, 4, z); FG.add(lb); });
      return deck; };
    const deckOf = (A, sea0) => !A ? deckRound() : A.pts || A.none ? deckPoly(A, sea0) : deckRect(A);
    // 전장 바뀜: 모양마다 바닥 한 벌 + 옛 바닥 조각(새 모양 밖 = 무너짐 · 새로 생기는 곳 = 솟음)
    const ARSW = [], FLOORS = []; let floorDisc = null;
    if (!ARS.length) floorDisc = deckOf(AR, true);
    else { [AR, ...ARS].forEach((A, k) => { FG = new T.Group(); G.floor.add(FG); FLOORS.push(FG); const d = deckOf(A, !!AR); if (!k) floorDisc = d; FG.children.forEach(c => { if (!c.isSprite && !(c.geometry && c.geometry.type === 'PlaneGeometry' && c.position.y === -8)) c.userData.body = 1; }); }); FG = G.floor;
      const at0 = (A, n) => { const P0 = A && A.none ? null : arPts(A), on = PLATS.filter(p => p.o.plat !== 'pit' && !(+p.o.sq > n) && !(p.o.gq != null && p.o.gq !== false && +p.o.gq < n)); return (x, z) => (P0 && inPoly(x, z, P0)) || on.some(p => onPlat(p, x, z)); };
      ARS.forEach((B, k) => { const A = k ? ARS[k - 1] : AR, n = +B.sq, a = at0(A, n - 1), b = at0(B, n), C = 12.5, ex = Math.max(100, ...[A, B].map(v => v ? Math.max(v.w || 0, v.h || 0) : 100)), cells = [];
        const pa = A && A.none ? () => false : (q => (x, z) => inPoly(x, z, q))(arPts(A));
        for (let x = -ex + C / 2; x < ex; x += C) for (let z = -ex + C / 2; z < ex; z += C) { const ia = a(x, z), ib = b(x, z); if (!ia && !ib) continue; if (ia && !pa(x, z)) continue; const h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1; cells.push({ x, z, m: ia && ib ? 0 : ia ? 1 : 2, h }); }
        const im = new T.InstancedMesh(track(new T.BoxGeometry(C - 0.3, 4, C - 0.3)), track(new T.MeshStandardMaterial({ color: B.c ? resolveColor(B.c).hex : pal.floor.hex, roughness: 0.95 })), Math.max(1, cells.length)); im.frustumCulled = false; im.visible = false; G.floor.add(im);
        ARSW.push({ sq: n, k, im, cells, old: B.old || 'fall', dl: B.dl != null ? clamp01(+B.dl) : 0.05, none0: !!(A && A.none), fall: cells.some(c => c.m === 1), rise: cells.some(c => c.m === 2) && !B.none }); }); }
    const FM4 = new T.Matrix4(), FQ = new T.Quaternion(), FE = new T.Euler(), FP = new T.Vector3(), FS = new T.Vector3();
    function floorStep(i, u) { const uu = u == null ? 1 : u; let cur = 0, tr = null; ARSW.forEach((S, k) => { S.im.visible = false; if (i > S.at) cur = k + 1; else if (i === S.at) { const q = clamp01((uu - S.dl) / 0.75); if (q >= 1 || (REDUCED && q > 0)) cur = k + 1; else if (q > 0) { cur = k; tr = [S, q]; } } });
      const S = tr && tr[0], q = tr && tr[1], show = !S ? cur : S.rise ? S.k : S.k + 1, body = !(S && S.rise && S.fall); FLOORS.forEach((g, k) => { g.visible = k === show; if (g.visible) g.children.forEach(c => { if (c.userData.body) c.visible = body; }); });
      if (!S) return; S.im.visible = true; S.cells.forEach((c, j) => { let y = 0, s = 1, r = 0;
        if (c.m === 0) s = body && !S.none0 ? 0 : 1;
        else if (c.m === 1) { const k = clamp01((q - c.h * 0.35) / 0.65); if (S.old === 'gone') s = 0; else if (S.old === 'sink') { y = -14 * easeIO(k); } else { y = -k * k * 190 - (k > 0 && k < 0.15 ? Math.sin(k * 90) * 0.6 : 0); r = k * k * (c.h - 0.5) * 2.4; } if (k >= 1) s = 0; }
        else { const k = easeO(clamp01((q - c.h * 0.35) / 0.65)); y = -34 * (1 - k); s = k > 0 ? 1 : 0; }
        FE.set(r, 0, r * 0.7); FQ.setFromEuler(FE); FP.set(c.x, y - 2.03, c.z); FS.setScalar(Math.max(0.0001, s)); FM4.compose(FP, FQ, FS); S.im.setMatrixAt(j, FM4); });
      S.im.instanceMatrix.needsUpdate = true; }
    // 지형 발판 그리기: 옆면은 테두리색, 윗면은 바닥색, 위 테두리에 밝은 선
    // sq 가 있는 발판(천지 붕괴 기둥 등): 그 단계에 하늘에서 떨어져 꽂힘 → 꿍
    // sq + gq 발판: gq 장면에서 사라짐. topple:각도(0 = 북 · 90 = 동)면 그쪽으로 쓰러짐, 없으면 바닥으로 가라앉음
    //   in:'rise' = 바닥 밑에서 솟아오름 · in:'slide'(+ dir:오는 쪽 나침반 각도 · dist:거리, 기본 160) = 옆에서 밀려와 붙음 · in:'grow' = 통로(path)는 from → to 로 뻗고 나머지는 가운데에서 펼쳐짐
    //   out:'fall' = 흔들리다 기울며 아래로 떨어짐 · out:'lift' = 뽑혀 위로 들려 올라감 · out:'slide'(+ dir) = 옆으로 밀려 나감 · out:'fade' = 작아지며 사라짐 · sq 없이 gq 만 주면 처음부터 있다가 그 장면에 사라짐
    //   c = 윗면 색(옆면은 같은 색을 어둡게)
    const PDROP = [], shadeC = (c, k) => new T.Color(c).lerp(new T.Color('#000000'), k);
    PLATS.forEach(p => { if (p.o.plat === 'pit') return;
      const TM = p.o.sq || (p.o.gq != null && p.o.gq !== false), PG = TM ? new T.Group() : G.floor, D0 = TM && { g: PG, p, sq: p.o.sq || 0, gq: p.o.gq, tp: p.o.topple, h: Math.max(0.6, p.h), x: p.x, z: p.z, r: p.r || 8 }; if (TM) { G.floor.add(PG); PDROP.push(D0); }
      const pc = p.o.c ? resolveColor(p.o.c).hex : null, top = track(new T.MeshStandardMaterial({ color: pc || new T.Color(pal.floor.hex).lerp(new T.Color('#ffffff'), 0.12), roughness: 0.9 }));
      const side = track(new T.MeshStandardMaterial({ color: pc ? shadeC(pc, 0.3) : pal.rim.hex, roughness: 0.8 }));
      const H = Math.max(0.6, p.h), dep = H + 6; let geo;
      if (p.o.plat === 'box') geo = new T.BoxGeometry(p.w, dep, p.d);
      else if (p.o.plat === 'path') geo = new T.BoxGeometry(p.w, dep, p.len);
      else if (p.o.plat === 'poly') { const s = new T.Shape(); p.pts.forEach(([x, z], j) => j ? s.lineTo(x - p.x, -(z - p.z)) : s.moveTo(x - p.x, -(z - p.z))); geo = new T.ExtrudeGeometry(s, { depth: dep, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geo.translate(0, -dep / 2, 0); }
      else geo = new T.CylinderGeometry(p.r, p.r, dep, p.o.plat === 'hex' ? 6 : 64);
      const m = new T.Mesh(track(geo), [side, top, side]); if (p.o.plat === 'box' || p.o.plat === 'path') m.material = [side, side, top, side, side, side]; if (p.o.plat === 'poly') m.material = [top, side];
      if (p.o.plat === 'box' && p.o.rot) m.rotation.y = -p.o.rot * Math.PI / 180;
      if (p.o.plat === 'path') m.rotation.y = Math.atan2(p.b[0] - p.a[0], p.b[1] - p.a[1]);
      m.position.set(p.x, H - dep / 2, p.z); if (p.o.plat === 'hex') m.rotation.y = Math.PI / 6 + (p.o.rot || 0) * Math.PI / 180;
      m.castShadow = true; m.receiveShadow = true; PG.add(m);
      const eg = new T.LineSegments(track(new T.EdgesGeometry(geo, 30)), track(new T.LineBasicMaterial({ color: pal.rim.hex })));
      eg.position.copy(m.position); eg.rotation.copy(m.rotation); PG.add(eg); if (TM) { D0.m = m; D0.eg = eg; }
      if (p.o.lb) { const lb = label(p.o.lb, { color: pal.sub.hex, halo: pal.card.hex, size: 7 }); lb.position.set(p.x, H + 3, p.z - p.r * 0.75); PG.add(lb); }
    });

    /* --- 데이터 → 오브젝트 --- */
    const ENT = []; // {kind, g, idx, at, delay, span, ...}
    const textItems = [];
    const add = (kind, g, extra) => { const e = Object.assign({ kind, g, delay: 0, span: 1 }, extra); g.userData.ent = e; ENT.push(e); return e; };
    ON_AT = k => { const st = (items.find(x => x && x.seq && x.start) || {}).start, v = st && st[k]; if (v) return !Array.isArray(v) && v.at ? P(v.at[0], v.at[1]) : xy(v);
      const q = items.find(x => x && (x.p === k || x.b === k) && (x.at || x.xy)); return q ? (q.xy || P(q.at[0], q.at[1])) : null; };
    /* 17-d P4 장판 모양 도우미
     *  clip:1 → 원 · 부채꼴 · 도넛 · 띠가 경기장 밖으로 넘치지 않게 바닥 모양(원 · 네모 갑판)으로 잘라 냄 · clip:80 = 반지름 80 원으로 자름
     *  z:'cone' + r1:안쪽 반지름 → 안쪽이 빈 부채꼴(고리 한 조각)
     *  z:'arrow' {a, b, w:폭(기본 10)} → 바닥에 그린 화살표(밀리는 방향 · 바닥 화살 표시). k 기본 'warn'
     *  z:'shadow' {from:'보스'|[x,y]|{at}, block:['바위', [x,y], …], len:반지름(기본 110), br:가리는 반지름} → from 에서 퍼지는 큰 장판에서
     *          가리는 것 뒤쪽 그림자만 도려냄(초록 = 숨는 자리) · safe:0 이면 초록 없이 구멍만
     *  z:'donut' n1:8 (clip 과 함께) → 안쪽 구멍이 여러 각(8 = 팔각형) · r1 = 가운데에서 변까지
     *  clip:1 → 전장 모양대로 자름 · clip:'plat' (원 · 부채꼴 · 띠 · 도넛) → 가운데 바닥과 발판(통로 · 돌린 네모 포함) 위에만 그림 · clip:'plats' → 가운데 바닥을 빼고 발판 위에만 · 바닥 없는 전장(arena:'none')에서 clip:1 은 발판 위에만
     *          on · aim · rot · chase · path 로 움직이는 장판도 지금 자리 · 지금 방향에서 다시 자름
     *  falloff:1 (원 · 도넛 · 부채꼴) → 가운데가 진하고 멀수록 옅어지는 장판(거리 감쇠) · 경계 벽 없음 · falloff:0.3 = 안쪽 30% 까지는 꽉 찬 색 */
    const pt0 = v => v && !Array.isArray(v) && v.at ? at(v) : xy(v);
    const clipArea = o => { const R = typeof o.clip === 'number' && o.clip > 1 ? o.clip : 100;
      if (ARX && !(typeof o.clip === 'number' && o.clip > 1)) return arPts(arAt(+o.sq || 0));
      if (AR && !(typeof o.clip === 'number' && o.clip > 1)) { const w = AR.w || 64, h = AR.h || 96; return [[-w, -h], [w, -h], [w, h], [-w, h]]; }
      return Array.from({ length: 144 }, (_, i) => { const a = i / 144 * Math.PI * 2; return [Math.cos(a) * R, Math.sin(a) * R]; }); };
    const clipPoly = (pts, C) => { // Sutherland–Hodgman: 볼록한 바닥 모양 C 안쪽만 남김
      const ar = C.reduce((s, p, i) => { const q = C[(i + 1) % C.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), sg = ar > 0 ? 1 : -1; let out = pts;
      for (let i = 0; i < C.length && out.length; i++) { const a = C[i], b = C[(i + 1) % C.length], ex = b[0] - a[0], ey = b[1] - a[1], cr = p => sg * (ex * (p[1] - a[1]) - ey * (p[0] - a[0]));
        const inp = out; out = [];
        for (let j = 0; j < inp.length; j++) { const P0 = inp[j], Q0 = inp[(j + 1) % inp.length], cp = cr(P0), cq = cr(Q0);
          if (cp >= 0) out.push(P0); if ((cp >= 0) !== (cq >= 0)) { const t = cp / (cp - cq); out.push([P0[0] + (Q0[0] - P0[0]) * t, P0[1] + (Q0[1] - P0[1]) * t]); } } }
      return out; };
    // clip:'plat' · 'plats' → (가운데 바닥과) 발판 위에만 그림(발판 사이 허공은 비움). 바닥마다 한 조각씩 · 그 장판이 나오는 장면에 없는 발판은 뺌
    const platPts = p => p.pts || (p.a ? (() => { const L = p.len || 1, nx = -(p.b[1] - p.a[1]) / L * p.w / 2, nz = (p.b[0] - p.a[0]) / L * p.w / 2; return [[p.a[0] + nx, p.a[1] + nz], [p.b[0] + nx, p.b[1] + nz], [p.b[0] - nx, p.b[1] - nz], [p.a[0] - nx, p.a[1] - nz]]; })() : p.o.plat === 'box' ? [[p.x - p.w / 2, p.z - p.d / 2], [p.x + p.w / 2, p.z - p.d / 2], [p.x + p.w / 2, p.z + p.d / 2], [p.x - p.w / 2, p.z + p.d / 2]] : p.o.plat === 'hex' ? Array.from({ length: 6 }, (_, i) => { const a = (30 + i * 60 - (p.o.rot || 0)) * Math.PI / 180 + Math.PI / 6; return [p.x + Math.cos(a) * p.r, p.z + Math.sin(a) * p.r]; }) : ringPts(p.x, p.z, p.r, 48));
    const platAreas = o => [...(o.clip === 'plats' || (arAt(+o.sq || 0) || {}).none ? [] : [clipArea({ clip: 1 })]), ...PLATS.filter(p => p.o.plat !== 'pit' && p.o.topple == null && !(+p.o.sq > (+o.sq || 0)) && !(p.o.gq != null && p.o.gq !== false && +p.o.gq < (+o.sq || 0))).map(p => Object.assign(platPts(p).slice(), { ah: p.h }))];
    const insetC = C => { const x = C.reduce((s, p) => s + p[0], 0) / C.length, z = C.reduce((s, p) => s + p[1], 0) / C.length; return C.map(p => [x + (p[0] - x) * 0.995, z + (p[1] - z) * 0.995]); };
    const polyArea = q => Math.abs(q.reduce((t, a, i) => { const b = q[(i + 1) % q.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
    let CREF = 0; const platZones = (o, pts, hole, k, idx, done) => { const A = platAreas(o), move = !!(o.on || o.aim != null || (o.rot && typeof o.rot === 'object') || typeof o.chase === 'string' || (o.path && typeof o.path === 'object')), ref = (CREF++ % 250) + 1;
      const bb = A.map(q => [Math.min(...q.map(v => v[0])), Math.min(...q.map(v => v[1])), Math.max(...q.map(v => v[0])), Math.max(...q.map(v => v[1]))]);
      A.forEach((C, ci) => { const q = clipPoly(pts, C), on = q.length > 2 && polyArea(q) > 1; if (!on && !move) return; const h = hole ? clipPoly(hole, insetC(C)) : null;
        const nb = A.filter((D, di) => di !== ci && bb[di][0] < bb[ci][2] && bb[di][2] > bb[ci][0] && bb[di][1] < bb[ci][3] && bb[di][3] > bb[ci][1] && polyArea(clipPoly(C, D).concat()) > 0.5);
        CUTE = nb.length ? { ref, skip: (x, z) => nb.some(D => inPoly(x, z, D)) } : null; if (CUTE) CUTE.nb = nb;
        const g = zone(polyShape(on ? q : [], on && h && h.length > 2 ? [h.reverse()] : null), k), e = add('zone', g, { idx, area: C, cut: CUTE, ah: C.ah || 0 }); g.position.y = g.userData.z.home.y = C.ah || 0; g.userData.z.live = 0; CUTE = null; if (done) done(g); return e; }); };
    const polyShape = (pts, holes) => { if (pts.length < 3) { pts = [[0, 0], [0.01, 0], [0, 0.01]]; holes = null; } /* 전장 밖이라 다 잘려 나간 장판: 안 보이는 점으로 (빈 모양이면 3D 가 안 열림) */ const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.lineTo(pts[0][0], pts[0][1]);
      (holes || []).forEach(h => { if (h.length < 3) return; const hp = new T.Path(); h.forEach((p, i) => i ? hp.lineTo(p[0], p[1]) : hp.moveTo(p[0], p[1])); hp.lineTo(h[0][0], h[0][1]); s.holes.push(hp); }); return s; };
    const ringPts = (x, y, r, n, rev) => Array.from({ length: n }, (_, i) => { const a = (rev ? -1 : 1) * i / n * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
    const nPts = (x, y, r, n) => ringPts(0, 0, r / Math.cos(Math.PI / n), n).map(([a, b]) => { const t = Math.PI / n, c = Math.cos(t), s = Math.sin(t); return [x + a * c - b * s, y + a * s + b * c]; }); // n각형: r = 가운데에서 변까지
    const conePts = o => { const [x, y] = at(o), n = Math.max(8, Math.ceil(o.w / 4)), pts = []; /* r1 = 안쪽이 빈 부채꼴(고리 한 조각) */ if (o.r1 > 0) for (let i = n; i >= 0; i--) { const [dx, dy] = P(o.dir - o.w / 2 + o.w * i / n, o.r1); pts.push([x + dx, y + dy]); } else pts.push([x, y]); for (let i = 0; i <= n; i++) { const [dx, dy] = P(o.dir - o.w / 2 + o.w * i / n, o.len); pts.push([x + dx, y + dy]); } return pts; };
    const bandPts = o => { const [x1, y1] = xy(o.a), [x2, y2] = xy(o.b), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L * o.w / 2, ny = dx / L * o.w / 2;
      return [[x1 + nx, y1 + ny], [x2 + nx, y2 + ny], [x2 - nx, y2 - ny], [x1 - nx, y1 - ny]]; };
    // z:'poly' {pts:[[x,y],…]} = 세모 · 마름모 등 여러 각 장판 · z:'curve' {pts:[[x,y],…], w} = 점들을 부드럽게 잇는 휘는 띠(곡선 길). 둘 다 clip · c · dl · til 됨 · on 으로 따라갈 때는 기준점 xy 를 같이 적음
    const curvePts = o => { const q = o.pts.map(v => xy(v)), n = q.length, at1 = i => q[Math.max(0, Math.min(n - 1, i))], c = []; for (let i = 0; i < n - 1; i++) { const [a, b, d, e] = [at1(i - 1), at1(i), at1(i + 1), at1(i + 2)]; for (let k = 0; k < 10; k++) { const t = k / 10, f1 = j => 0.5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t * t * t); c.push([f1(0), f1(1)]); } } c.push(q[n - 1]);
      const L = [], R = []; c.forEach((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = (o.w || 20) / 2; L.push([p[0] - dy / l * w, p[1] + dx / l * w]); R.push([p[0] + dy / l * w, p[1] - dx / l * w]); }); return L.concat(R.reverse()); };
    const freePts = o => o.z === 'curve' ? curvePts(o) : o.pts.map(v => xy(v));
    const arrowPts = o => { const [x1, y1] = xy(o.a), [x2, y2] = xy(o.b), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, w = (o.w || 10) / 2, hl = Math.min(L * 0.45, w * 3.2), hw = w * 2.1, mx = x2 - ux * hl, my = y2 - uy * hl;
      return [[x1 - uy * w, y1 + ux * w], [mx - uy * w, my + ux * w], [mx - uy * hw, my + ux * hw], [x2, y2], [mx + uy * hw, my - ux * hw], [mx + uy * w, my - ux * w], [x1 + uy * w, y1 - ux * w]]; };
    const unitXY = nm => { const q = items.find(x => x && x.b != null && (x.b === nm || String(x.b).replace(/#\d+$/, '') === nm) && (x.at || x.xy)); return q ? at(q) : null; };
    const shadowGeo = o => { const S = typeof o.from === 'string' ? (unitXY(o.from) || (ON_AT && ON_AT(o.from)) || [0, 0]) : o.from ? pt0(o.from) || [0, 0] : o.at || o.xy ? at(o) : [0, 0], len = o.len || 110, C = clipArea(o);
      const outer = clipPoly(ringPts(S[0], S[1], len, 144), C), holes = [];
      [].concat(o.block || []).forEach(bk => { const nm = typeof bk === 'string' ? bk : null, B = nm ? unitXY(nm) : pt0(bk); if (!B) return;
        const bo = nm ? items.find(x => x && (x.b === nm || String(x.b).replace(/#\d+$/, '') === nm)) : null, r = o.br || (bo && bo.r) || 8, D = Math.hypot(B[0] - S[0], B[1] - S[1]); if (D <= r + 1) return;
        const th = Math.atan2(B[1] - S[1], B[0] - S[0]), al = Math.asin(Math.min(0.95, r / D)), nx = -Math.sin(th), ny = Math.cos(th), far = len * 1.2, n = 10;
        const hp = [[B[0] + nx * r * 0.85, B[1] + ny * r * 0.85]]; for (let j = 0; j <= n; j++) { const a = th + al - 2 * al * j / n; hp.push([S[0] + Math.cos(a) * far, S[1] + Math.sin(a) * far]); } hp.push([B[0] - nx * r * 0.85, B[1] - ny * r * 0.85]);
        const hc = clipPoly(clipPoly(hp, ringPts(S[0], S[1], len * 0.985, 144)), C.map(p => [p[0] * 0.985, p[1] * 0.985])); if (hc.length >= 3) holes.push(hc); });
      return { outer, holes }; };
    // 거리 감쇠(falloff): 가운데에서 멀수록 옅어지는 채움(alphaMap)
    let FALLTEX = {}; const fallTex = k0 => { const key = Math.round(k0 * 20); if (FALLTEX[key]) return FALLTEX[key]; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c2 = cv.getContext('2d'), gr = c2.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, '#fff'); gr.addColorStop(Math.min(0.9, k0), '#fff'); gr.addColorStop(Math.min(0.95, k0 + (1 - k0) * 0.5), '#666'); gr.addColorStop(1, '#141414'); c2.fillStyle = gr; c2.fillRect(0, 0, 128, 128);
      const tx = new T.CanvasTexture(cv); track(tx); return (FALLTEX[key] = tx); };
    const falloffZone = (g, cx, cy, R, k0) => { const Z = g.userData.z, geo = Z.fill.geometry, pos = geo.attributes.position, uv = new Float32Array(pos.count * 2);
      for (let j = 0; j < pos.count; j++) { uv[j * 2] = 0.5 + (pos.getX(j) - cx) / (2 * R); uv[j * 2 + 1] = 0.5 + (pos.getZ(j) - cy) / (2 * R); }
      geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); Z.fill.material.alphaMap = fallTex(k0); Z.fill.material.needsUpdate = true;
      Z.wall.visible = false; Z.lineOp = Math.min(Z.lineOp, 0.3); Z.baseOp = Math.min(0.85, Z.baseOp * 1.25); };
    items.forEach((o, idx) => {
      if (!o || typeof o !== 'object' || o.plat) return;
      const k = o.k || 'bad';
      ZCOL = o.z && o.c ? o.c : null; NOLIFT = !!(o.env || o.flat || (o.k === 'shade' && !o.sq));
      const FO = o.falloff ? Math.max(0, Math.min(0.85, typeof o.falloff === 'number' && o.falloff < 1 ? o.falloff : 0.15)) : null;
      if ((/^plats?$/.test(o.clip) || (o.clip === 1 && ARX && (arAt(+o.sq || 0) || {}).none)) && /^(c|cone|band|donut|poly|curve)$/.test(o.z)) {
        const c0 = /^(band|poly|curve)$/.test(o.z) ? null : at(o); platZones(o, o.pts ? freePts(o) : o.z === 'c' ? ringPts(c0[0], c0[1], o.r, 96) : o.z === 'donut' ? ringPts(c0[0], c0[1], o.r2, 144) : o.z === 'cone' ? conePts(o) : bandPts(o), o.z === 'donut' ? ringPts(c0[0], c0[1], o.r1, 96) : null, k, idx, FO != null && c0 ? g => falloffZone(g, c0[0], c0[1], o.r2 || o.r || o.len, FO) : null);
      } else if (o.z === 'c') {
        const [x, y] = at(o); let s; if (o.clip) s = polyShape(clipPoly(ringPts(x, y, o.r, 96), clipArea(o))); else { s = new T.Shape(); s.absarc(x, y, o.r, 0, Math.PI * 2, false); } const g = zone(s, k); if (FO != null) falloffZone(g, x, y, o.r, FO); add('zone', g, { idx });
      } else if (o.z === 'donut') {
        const [x, y] = at(o); let s;
        if (o.clip) { const C = clipArea(o), out = clipPoly(ringPts(x, y, o.r2, 144), C), hole = clipPoly(o.n1 ? nPts(x, y, o.r1, o.n1) : ringPts(x, y, o.r1, 96), C.map(p => [p[0] * 0.995, p[1] * 0.995])); s = polyShape(out, [hole.reverse()]); }
        else { s = new T.Shape(); s.absarc(x, y, o.r2, 0, Math.PI * 2, false);
          const hole = new T.Path(); hole.absarc(x, y, o.r1, 0, Math.PI * 2, true); s.holes.push(hole); }
        const g = zone(s, k, o.flat ? 1 : o.r1 > 30 ? 2 : 0); if (FO != null) falloffZone(g, x, y, o.r2, FO); add('zone', g, { idx });
      } else if (o.z === 'cone') {
        const [x, y] = at(o); let s;
        if (o.clip) s = polyShape(clipPoly(conePts(o), clipArea(o)));
        else if (o.r1 > 0) s = polyShape(conePts(o));
        else { s = new T.Shape(); s.moveTo(x, y);
          const n = Math.max(8, Math.ceil(o.w / 4));
          for (let i = 0; i <= n; i++) { const [dx, dy] = P(o.dir - o.w / 2 + o.w * i / n, o.len); s.lineTo(x + dx, y + dy); }
          s.lineTo(x, y); }
        const g = zone(s, k); if (FO != null) falloffZone(g, x, y, o.len, FO); add('zone', g, { idx });
      } else if (o.z === 'band') {
        if (o.clip) { add('zone', zone(polyShape(clipPoly(bandPts(o), clipArea(o))), k), { idx }); }
        else {
        const [x1, y1] = xy(o.a), [x2, y2] = xy(o.b); const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L * o.w / 2, ny = dx / L * o.w / 2;
        const s = new T.Shape(); s.moveTo(x1 + nx, y1 + ny); s.lineTo(x2 + nx, y2 + ny); s.lineTo(x2 - nx, y2 - ny); s.lineTo(x1 - nx, y1 - ny); s.lineTo(x1 + nx, y1 + ny); add('zone', zone(s, k), { idx }); }
      } else if ((o.z === 'poly' || o.z === 'curve') && Array.isArray(o.pts)) {
        const q = freePts(o); add('zone', zone(polyShape(o.clip ? clipPoly(q, clipArea(o)) : q), k, o.flat ? 1 : 0), { idx });
      } else if (o.z === 'arrow') { // 바닥 화살표(밀리는 방향 등)
        ZCOL = o.c || null; const ap = arrowPts(o); add('zone', zone(polyShape(o.clip ? clipPoly(ap, clipArea(o)) : ap), o.k || 'warn', 2), { idx });
      } else if (o.z === 'shadow') { // 시야 그림자: 큰 장판에서 가리는 것 뒤쪽만 도려냄
        const SG = shadowGeo(o), g = zone(polyShape(SG.outer, SG.holes.map(h => h.slice().reverse())), k, 2);
        if (o.safe !== 0) SG.holes.forEach(h => { const ZC = ZCOL; ZCOL = null; const sg = zone(polyShape(h), 'safe', 2); ZCOL = ZC; G.zones.remove(sg); sg.position.sub(g.position); g.add(sg); });
        add('zone', g, { idx });
      } else if (o.ring) { // 공중에 뜬 고리: {ring:[x,z], y, r, dir(날아가는 방향 °, 북=0 시계)}
        const p = xy(o.ring), rm = new T.Mesh(track(new T.TorusGeometry(o.r || 7, 1.1, 10, 40)), track(new T.MeshStandardMaterial({ color: resolveColor(o.c || '#3d8fe0').hex, emissive: resolveColor(o.c || '#3d8fe0').hex, emissiveIntensity: 0.5, transparent: true, opacity: 1 })));
        rm.position.set(p[0], o.y || 20, p[1]); rm.rotation.y = -(o.dir || 0) * Math.PI / 180; G.labels.add(rm); add('label', rm, { idx });
      } else if (o.ar) {
        const a = xy(o.ar[0]), b = xy(o.ar[1]);
        const ha = heightAt(a[0], a[1]), hb = heightAt(b[0], b[1]), arcH = ha || hb ? 16 : 3; const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push(V(a[0] + (b[0] - a[0]) * u, ha + (hb - ha) * u + 2 + Math.sin(u * Math.PI) * arcH, a[1] + (b[1] - a[1]) * u)); }
        add('arrow', tubeAlong(pts, resolveColor(o.c || 'var(--ink)').hex, { dash: !!o.dash }), { idx, dash: !!o.dash, path: [a, b], reach: 20 });
      } else if (o.arc) {
        const { r, a1, a2 } = o.arc; const n = Math.max(12, Math.ceil(Math.abs(a2 - a1) / 5)); const pts = [], path = [];
        for (let i = 0; i <= n; i++) { const q = P(a1 + (a2 - a1) * i / n, r); path.push(q); pts.push(W3(q, 2)); }
        add('arrow', tubeAlong(pts, resolveColor(o.c || 'var(--ink)').hex, { dash: !!o.dash }), { idx, dash: !!o.dash, path, reach: 26, fixed: 1 });
      } else if (o.te && o.teP) { // 두 사람을 잇는 사슬: 말이 움직이면 따라감
        // 끝은 롤(T1~D4) 말고 보스 · 쫄 이름('어둠의 에테르#2')도 됨 → 그 유닛이 걸어가면 같이 따라감. 둘 다 아니면('' · null) te 의 고정점
        // pass:{3:'D2'} = seq 3번째 단계에 뒤쪽 끝을 D2에게 넘김(앞 줄이 걷히고 새 줄이 그려짐) · {3:['아바타','D2']} 처럼 두 끝을 다 바꿀 수도 있음 · passU = 넘기는 때(0~1, 기본 0.5)
        const col = resolveColor(o.c || '#27a35a').hex, g = new T.Group(); G.guides.add(g); let key = ''; // tubeAlong은 G.guides에 붙이지만 아래 g.add로 옮겨오므로 g 자체를 장면에 붙여야 보임
        const uEnd = r => { if (!r || typeof r !== 'string' || pawns[r]) return null; try { return unitBy(r) || null; } catch (err) { return null; } }; // unitBy 는 아래에서 만들어짐(그리기는 그 뒤라 괜찮음)
        const end = (r, f) => { if (pawns[r]) return [pawns[r].g.position.x, pawns[r].g.position.z]; const ue = uEnd(r); return ue ? [ue.g.position.x, ue.g.position.z] : xy(f); };
        const TE = { ends: o.teP.slice() }; TE.pos = () => [end(TE.ends[0], o.te[0]), end(TE.ends[1], o.te[1])]; // 두 끝 지금 자리(끊어짐 break 확인용)
        const upd = () => { const a = end(TE.ends[0], o.te[0]), b = end(TE.ends[1], o.te[1]), k = a.concat(b).map(v => v.toFixed(1)).join(); if (k === key) return; key = k;
          g.children.slice().forEach(c => { g.remove(c); c.geometry && c.geometry.dispose(); });
          const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(V(a[0] + (b[0] - a[0]) * u, 14 + Math.sin(u * Math.PI) * 8, a[1] + (b[1] - a[1]) * u)); }
          g.add(tubeAlong(pts, col, { dash: false, head: false, radius: 1.6 })); };
        g.userData.reveal = u => g.children.forEach(c => c.userData.reveal && c.userData.reveal(u)); // 나타날 때 줄이 그려지듯
        const upd0 = upd; let rv = 1; const upd2 = () => { upd0(); g.children.forEach(c => c.userData.reveal && c.userData.reveal(rv)); };
        g.userData.reveal = u => { rv = u; g.children.forEach(c => c.userData.reveal && c.userData.reveal(u)); };
        const pass = Object.entries(o.pass || {}).map(([k, v]) => ({ sq: +k, ends: Array.isArray(v) ? v.slice(0, 2) : [null, v] })).filter(p => p.sq > 0).sort((a, b) => a.sq - b.sq);
        // break:40 = 두 끝이 40 보다 멀어지면 그 순간 줄이 툭 끊어져 사라짐(17-d P3)
        add('tether', g, { idx, fixed: 1, uEnd, te: TE, pass: pass.length ? pass : null, passU: o.passU != null ? +o.passU : 0.5, brk: o.break != null && +o.break > 0 ? +o.break : null }); upd2.always = 1; animators.push(upd2); setTimeout(upd2, 0);
      } else if (o.te) {
        const a = xy(o.te[0]), b = xy(o.te[1]); const pts = [];
        for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(V(a[0] + (b[0] - a[0]) * u, 10 + Math.sin(u * Math.PI) * 8, a[1] + (b[1] - a[1]) * u)); }
        add('tether', tubeAlong(pts, resolveColor(o.c || '#27a35a').hex, { dash: true, head: false, radius: 0.7 }), { idx }); // 끝점 손잡이로 방향·거리 조절
      } else if (o.b != null) {
        add('unit', boss(o.b, at(o), o), { idx });
      } else if (o.p) {
        add('pawn', pawn(o.p, at(o)), { idx, role: o.p, p0: at(o) });
      } else if (o.t) {
        textItems.push([o, idx]);
      } else if (o.m) {
        add('unit', waymark(o.m, at(o)), { idx });
      }
    }); ZCOL = null;
    // 글자: "징표"는 가장 가까운 롤 머리 위 보석으로 바꿈
    textItems.forEach(([o, idx]) => {
      const txt = strip(o.t), p = at(o);
      if (/징표|표식/.test(txt)) {
        let best = null;
        ENT.forEach(e => { if (e.kind !== 'pawn') return; const d = Math.hypot(e.p0[0] - p[0], e.p0[1] - p[1]); if (d < 40 && (!best || d < best.d)) best = { e, d }; });
        const gm = gem('#c13cff');
        if (best) { const pw = pawns[best.e.role]; gm.userData.y = pw.topY; pw.topY += 7; best.e.g.add(gm); }
        else { gm.userData.y = 10; gm.position.copy(W3(p)); G.labels.add(gm); add('label', gm, { idx, gem: 1 }); }
        return;
      }
      const s = label(o.t, { color: resolveColor(o.c || 'var(--ink)').hex, halo: pal.floor.hex, size: (o.fs || 9) * 0.85 });
      s.position.copy(W3(p, 6 + heightAt(p[0], p[1]))); G.labels.add(s);
      add('label', s, { idx });
    });
    /* 퍼지는 고리 · 쓸고 지나가는 장판 (장판 항목에 붙이는 값 · 2D 그림은 원래 모양 그대로)
     *  grow:true → 나오는 단계 동안 원 · 도넛 · 부채꼴이 안쪽(도넛은 r1)에서 바깥으로 차오름 (차원 파괴처럼 커지는 원)
     *  grow:{t:0.5} → 차오르는 데 걸리는 몫(단계 길이 0~1 · 기본 = 등장(dl)부터 단계 끝까지)
 *  grow:{w:8, n:3, gap:0.18, from:0} → 폭 w 의 고리가 n 번 차례로 바깥까지 퍼져 나감(충격파) · 장판 자리는 옅게만
     *  sweep → 띠(band): 길이 len(기본 30)의 띠 조각이 a → b 로 쓸고 지나감 · 부채꼴(cone): 폭 w°(기본 30)의 조각이 시계 방향으로 돎 (rev:1 = 거꾸로)
     *          sweep:40 처럼 숫자만 주면 그 길이(띠) · 폭(부채꼴) · 장판 자리는 옅게 남음 */
    const sectorGeo = (a0, a1) => { // 나침반 각도 a0 → a1 부채꼴 고리. setR(안, 밖)으로 프레임마다 반지름만 바꿈
      const n = Math.max(8, Math.ceil(Math.abs(a1 - a0) / 4)), pos = new Float32Array((n + 1) * 6), idx = [], S = [], C = [];
      for (let k = 0; k < n; k++) { const p = k * 2; idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
      for (let k = 0; k <= n; k++) { const r = (a0 + (a1 - a0) * k / n) * Math.PI / 180; S.push(Math.sin(r)); C.push(-Math.cos(r)); }
      const geo = track(new T.BufferGeometry()); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setIndex(idx);
      geo.userData.setR = (r0, r1) => { for (let k = 0; k <= n; k++) { const j = k * 6; pos[j] = S[k] * r0; pos[j + 2] = C[k] * r0; pos[j + 3] = S[k] * r1; pos[j + 5] = C[k] * r1; } geo.attributes.position.needsUpdate = true; geo.computeBoundingSphere(); };
      return geo; };
    const crestWall = (a0, a1, col, h) => { const g = track(new T.CylinderGeometry(1, 1, h, Math.max(8, Math.ceil(Math.abs(a1 - a0) / 4)), 1, true, Math.PI - a1 * Math.PI / 180, (a1 - a0) * Math.PI / 180)); g.translate(0, h / 2, 0); return new T.Mesh(g, wallMat(col, 0.6)); };
    ENT.forEach(e => { if (e.kind !== 'zone') return; const o = items[e.idx] || {}, Z = e.g.userData.z; if (!Z) return;
      const fillC = '#' + Z.fill.material.color.getHexString(), lineC = '#' + Z.lineMat.color.getHexString(), y0 = e.g.position.y + 0.3;
      const mat = (c, op) => track(new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide }));
      if (o.grow && (o.z === 'c' || o.z === 'donut' || o.z === 'cone')) {
        const G0 = o.grow === true ? {} : o.grow, [cx, cz] = at(o), a0 = o.z === 'cone' ? o.dir - o.w / 2 : 0, a1 = o.z === 'cone' ? o.dir + o.w / 2 : 360;
        const rIn = o.z === 'donut' || (o.z === 'cone' && o.r1 > 0) ? o.r1 : 0, R = o.z === 'c' ? o.r : o.z === 'donut' ? o.r2 : o.len, from = G0.from != null ? +G0.from : rIn, w = G0.w != null ? +G0.w : 0, n = w ? Math.max(1, Math.min(6, +G0.n || 1)) : 1;
        const waves = Array.from({ length: n }, () => { const f = new T.Mesh(sectorGeo(a0, a1), mat(fillC, Math.min(0.85, Z.baseOp * 1.25))), cr = new T.Mesh(sectorGeo(a0, a1), mat(lineC, 0.95)), wl = crestWall(a0, a1, parseRGBA(lineC), ZH[o.k || 'bad'] || 8);
          [f, cr, wl].forEach(m => { m.position.set(cx, y0, cz); m.visible = false; m.renderOrder = 2; G.zones.add(m); }); return { f, cr, wl }; });
        e.grow = { waves, rIn, R, from, w, n, gap: G0.gap != null ? +G0.gap : 0.18, t: G0.t != null ? Math.max(0.05, +G0.t) : 0 }; }
      else if (o.sweep && (o.z === 'band' || o.z === 'cone')) {
        const S0 = typeof o.sweep === 'object' ? o.sweep : { len: +o.sweep || undefined, w: +o.sweep || undefined }, rev = !!S0.rev, H = ZH[o.k || 'bad'] || 8;
        if (o.z === 'band') { const A = xy(o.a), Bp = xy(o.b), L = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]) || 1, Ls = Math.min(L, S0.len || 30), yaw = Math.atan2(Bp[0] - A[0], Bp[1] - A[1]);
          const g = new T.Group(), sl = new T.Mesh(track(new T.PlaneGeometry(o.w, 1).rotateX(-Math.PI / 2)), mat(fillC, Math.min(0.85, Z.baseOp * 1.3))); sl.scale.z = Ls;
          const wg = track(new T.PlaneGeometry(o.w, H)); wg.translate(0, H / 2, 0); const wl = new T.Mesh(wg, wallMat(parseRGBA(lineC), 0.7)); wl.position.z = (rev ? -1 : 1) * Ls / 2;
          const eg = new T.Mesh(track(new T.PlaneGeometry(o.w, 1.6).rotateX(-Math.PI / 2)), mat(lineC, 0.95)); eg.position.set(0, 0.05, wl.position.z);
          g.add(sl, wl, eg); g.rotation.y = yaw; g.visible = false; g.renderOrder = 2; G.zones.add(g);
          const s = rev ? [Bp, A] : [A, Bp]; e.sweep = { g, from: [s[0][0] + (s[1][0] - s[0][0]) * Ls / 2 / L, s[0][1] + (s[1][1] - s[0][1]) * Ls / 2 / L], to: [s[1][0] - (s[1][0] - s[0][0]) * Ls / 2 / L, s[1][1] - (s[1][1] - s[0][1]) * Ls / 2 / L], y: y0 }; }
        else { const [cx, cz] = at(o), sw = Math.min(o.w, S0.w || 30), g = new T.Group(), geo = sectorGeo(-sw / 2, sw / 2); geo.userData.setR(0, o.len);
          const sc = new T.Mesh(geo, mat(fillC, Math.min(0.85, Z.baseOp * 1.3))), lead = (rev ? -sw / 2 : sw / 2) * Math.PI / 180;
          const wg = track(new T.PlaneGeometry(o.len, H)); wg.translate(o.len / 2, H / 2, 0); const wl = new T.Mesh(wg, wallMat(parseRGBA(lineC), 0.7)); wl.rotation.y = Math.PI / 2 - lead;
          g.add(sc, wl); g.position.set(cx, y0, cz); g.visible = false; G.zones.add(g);
          const d0 = o.dir - o.w / 2 + sw / 2, d1 = o.dir + o.w / 2 - sw / 2; e.sweep = { g, a: rev ? d1 : d0, b: rev ? d0 : d1 }; }
      }
      // 날아가는 것(17-d P4): 띠 항목에 missile:true | {c:색, r:굵기, t:출발(0~1), d:걸리는 몫, kind:'arrow'(가는 화살)} → 띠 a 에서 b 로 미사일 · 화살이 날아가 끝에서 터짐
      if (o.missile && o.z === 'band') { const M0 = typeof o.missile === 'object' ? o.missile : {}, A = xy(o.a), Bp = xy(o.b), col = resolveColor(M0.c || '#ffb040').hex, arrow = M0.kind === 'arrow', r = M0.r != null ? +M0.r : arrow ? 0.9 : Math.max(1.6, Math.min(4, (o.w || 10) * 0.18));
        const g = new T.Group(), ms = track(new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.6, roughness: 0.4 })), L = arrow ? r * 16 : r * 6;
        const body = new T.Mesh(track(new T.CylinderGeometry(r, r, L, 12)), ms); body.rotation.x = Math.PI / 2; g.add(body);
        const nose = new T.Mesh(track(new T.ConeGeometry(r * (arrow ? 2.4 : 1.15), r * (arrow ? 4 : 3), 12)), ms); nose.rotation.x = Math.PI / 2; nose.position.z = L / 2 + r * (arrow ? 2 : 1.5); g.add(nose);
        const glow = new T.Mesh(track(new T.CylinderGeometry(r * 0.2, r * 1.3, L * 1.6, 10, 1, true)), track(new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })));
        glow.rotation.x = -Math.PI / 2; glow.position.z = -L * 1.2; g.add(glow); g.rotation.y = Math.atan2(Bp[0] - A[0], Bp[1] - A[1]); g.visible = false; g.renderOrder = 5; G.zones.add(g);
        e.missile = { g, A, B: Bp, t: M0.t != null ? clamp01(+M0.t) : null, d: M0.d != null ? Math.max(0.05, +M0.d) : null, w: o.w || 10, arrow, hit: -1 }; }
    });
    // 어그로 탱커 별
    const aggroOf = f => (f && f.aggro) || (items.find(o => o && o.aggro) || {}).aggro || 'T1';
    const starG = star();
    function setAggro(role) {
      const pw = pawns[role];
      if (!pw) { starG.visible = false; return; }
      starG.visible = true;
      if (starG.parent !== pw.g) { pw.g.add(starG); starG.position.y = pw.topY + 0.5; }
    }
    setAggro(aggroOf());
    let agLocal = null; // 기믹 노트에서 바꾼 어그로 (저장 안 함, 보는 동안만)
    function toggleAggro(role) {
      const now = agLocal || aggroOf(), next = now === role ? 'none' : role;
      if (!meta && OPTS.onEdit) {
        for (let i = items.length - 1; i >= 0; i--) { const o = items[i]; if (o && o.aggro && !o.seq && o.xy == null && !o.p) items.splice(i, 1); }
        items.push({ aggro: next }); OPTS.onEdit(items);
      } else agLocal = next;
      setAggro(next);
      hintEl.textContent = next === 'none' ? '어그로 표시 끔 (탱커 오른쪽 클릭으로 다시 켬)' : `어그로: ${next}`;
    }

    /* --- 재생 타임라인 ---
     * 기본(자동): ① 배치 → ② 장판(시전 바 → 장판 퍼짐) → ③ 이동(실선 화살표) → ④ 이동(점선 화살표)
     * 직접 작성: d 안에 {seq:[{s, mv, cast, aggro}, ...]} */
    const castName = meta ? koCast(meta.c.cast || htmlText(meta.c.en), meta.c) : '';
    const bossName = (items.find(o => o && o.b && (BC[o.b] || (o.r || 11) >= 9)) || {}).b || '';
    const STEPS = [
      { name: '배치', cap: '보스와 각 롤의 시작 위치', dur: 0.8 },
      { name: '장판', cap: '시전 → 장판 · 줄 · 표시가 깔림', dur: 2.6, cast: castName ? { boss: bossName, name: castName } : null }
    ];
    const pawnsE = ENT.filter(e => e.kind === 'pawn');
    pawnsE.forEach(e => { e.pos = [e.p0, e.p0]; e.paths = []; });
    // 이어서 걷기 설정(17-d P5): 카드의 walkIn (seq 항목 · 또는 seq 첫 단계에 적음)
    //   walkIn:false = 앞 카드에서 이어 걷지 않고 새로 배치 · walkIn:'avoid' | {avoid:true, via:{T1:[[x,y],…], '*':[[x,y]], '보스':[[x,y]]}} = 보스 몸 · 처음부터 있는 즉사 원을 돌아서 / 들를 곳을 거쳐 걸음
    //   경기장 모양(원형 ↔ 사각 · 크기)이 앞 카드와 다르면 저절로 새로 배치(다른 방으로 넘어감)
    const WI = (() => { const o = items.find(x => x && x.seq) || {}; return o.walkIn !== undefined ? o.walkIn : o.seq && o.seq[0] && o.seq[0].walkIn !== undefined ? o.seq[0].walkIn : undefined; })();
    const zSig = o => JSON.stringify(['z', 'xy', 'at', 'r', 'r1', 'r2', 'a', 'b', 'w', 'dir', 'len', 'pts', 'k', 'c'].map(k => o[k] == null ? null : o[k]));
    if (carry && carry.zones && carry.zones.length) ENT.forEach(e => { if (e.kind === 'zone' && !items[e.idx].sq && carry.zones.includes(zSig(items[e.idx]))) e.kept = 1; }); // 앞 카드에서 이어진 장판: 새로 돋지 않고 처음부터 깔려 있음
    const LAYSIG = arSig(AR);
    const carryOK = !!carry && WI !== false && !(carry.lay && carry.lay !== LAYSIG);
    if (carryOK) {
      pawnsE.forEach(e => { if (carry.pawns[e.role]) e.carry = carry.pawns[e.role]; });
      // 같은 이름 물체(구체·지뢰 등)가 여럿이면 가장 가까운 것끼리 짝지음 → 제자리 물체는 안 움직임
      const used = new Set(), pairs = [];
      ENT.forEach(e => {
        if (e.kind !== 'unit') return;
        const o = items[e.idx]; e.home = [e.g.position.x, e.g.position.z];
        if (o.sq > 0 || o.step > 1) return; // 나중 단계에 새로 나오는 물체(다시 나오는 자매 등)는 이어받지 않음 → 앞 카드 것이 처음부터 보이지 않게
        const key = o.b ? 'b:' + o.b : o.m ? 'm:' + o.m : ''; if (!key) return;
        carry.units.forEach((c, ci) => { if (c.key === key) pairs.push({ e, ci, d: Math.hypot(c.pos[0] - e.home[0], c.pos[1] - e.home[1]) }); });
      });
      const done = new Set(); pairs.sort((x, y) => x.d - y.d).forEach(p => { if (used.has(p.ci) || done.has(p.e)) return; used.add(p.ci); done.add(p.e); p.e.carry = carry.units[p.ci].pos; });
      STEPS[0].name = '이어서'; STEPS[0].cap = '앞 기믹 자리에서 다음 위치로 이동'; STEPS[0].dur = 1.4;
    }
    ENT.forEach(e => { e.at = e.kind === 'pawn' || e.kind === 'unit' ? 0 : 1; });
    // 장판 단계: 시전 바가 먼저 차고(0~40%), 장판이 하나씩 이어서 퍼짐
    const CAST_END = STEPS[1].cast ? 0.4 : 0;
    let zj = 0;
    ENT.forEach(e => {
      if (e.at !== 1) return;
      if (e.kind === 'zone') { e.delay = CAST_END + Math.min(0.3, zj++ * 0.07); e.span = 0.3; }
      else { e.delay = CAST_END + 0.25; e.span = 0.3; }
    });
    const seq = (items.find(o => o && o.seq) || {}).seq;
    // 보스·쫄도 단계마다 움직일 수 있음: seq 항목의 bm:{'가루다':[x,y]} (같은 이름이 여럿이면 '이름#2')
    const unitsE = ENT.filter(e => e.kind === 'unit');
    unitsE.forEach(e => { e.home = e.home || [e.g.position.x, e.g.position.z]; e.upos = [e.home, e.home]; });
    const unitBy = key => { const exact = unitsE.find(e => { const o = items[e.idx]; return o && o.b === String(key); }); if (exact) return exact;   // '이름#2'로 직접 지은 유닛
      const m = String(key).match(/^(.*?)(?:#(\d+))?$/), n = +(m[2] || 1); return unitsE.filter(e => { const o = items[e.idx]; return o && (o.b === m[1] || o.m === m[1]); })[n - 1]; };
    const extend = () => { pawnsE.forEach(e => e.pos.push(e.pos[e.pos.length - 1])); unitsE.forEach(e => e.upos.push(e.upos[e.upos.length - 1])); };
    const ptOf = v => v && !Array.isArray(v) && v.at ? at(v) : xy(v); // [x,y] · 극좌표 pol · {at:[각도,거리]}
    // 넉백 가장자리: s 에서 (ux,uy) 쪽으로 경기장 끝(말 반지름만큼 안쪽)까지 갈 수 있는 거리. lim = 멈출 반경(원형)
    let KBN = 0; // 지금 읽는 장면 번호(전장이 중간에 바뀌는 카드의 넉백 가장자리)
    const edgeRun = (s, ux, uy, lim) => { const A = ARX && lim == null ? arAt(KBN) : null;
      if (A && A.none) return 1e6; if (A && A.rd) lim = (A.r || 100) - 5;
      else if (A && A.pts) { let t = Infinity; A.pts.forEach((a, i) => { const b = A.pts[(i + 1) % A.pts.length], ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez) || 1, sg = Math.sign(ex * -a[1] + ez * a[0]) || 1, nx = -ez / L * sg, nz = ex / L * sg, d = (s[0] - a[0]) * nx + (s[1] - a[1]) * nz - 5, v = ux * nx + uy * nz; if (v < -1e-6) t = Math.min(t, d / -v); }); return Math.max(0, t); }
      const AK = A || (ARX ? null : AR); if (AK && lim == null) { const Wd = (AK.w || 64) - 5, Hd = (AK.h || 96) - 5; let t = Infinity; if (Math.abs(ux) > 1e-6) t = Math.min(t, ((ux > 0 ? Wd : -Wd) - s[0]) / ux); if (Math.abs(uy) > 1e-6) t = Math.min(t, ((uy > 0 ? Hd : -Hd) - s[1]) / uy); return Math.max(0, t); }
      const R = lim != null ? lim : 95, b = s[0] * ux + s[1] * uy, c = s[0] * s[0] + s[1] * s[1] - R * R, dd = b * b - c; return dd < 0 ? 0 : Math.max(0, -b + Math.sqrt(dd)); };
    const seqItem = items.find(o => o && o.seq) || {};
    if (seq && seq.length && seqItem.start) {
      // 시작 위치(풀링 전 등): 배치·장판 단계는 여기서 시작
      Object.entries(seqItem.start).forEach(([k, v]) => {
        const q = !Array.isArray(v) && v.at ? at(v) : xy(v);
        const pe = pawnsE.find(x => x.role === k); if (pe) { pe.pos[0] = pe.pos[1] = q; pe.p0s = q; return; }
        const ue = unitBy(k); if (ue) { ue.upos[0] = ue.upos[1] = q; }
      });
    }
    // 이어서 걷는 길(walkIn): 들를 곳(via) → 돌아가기(avoid: 보스 · 쫄 몸 둘레, 처음부터 깔린 즉사 원)
    let walkRoute = null; // (a, b, 롤, 들를 곳 쓰기) → 길 · 이어 붙인 카드(chain)는 첫 단계 mv 가 앞 카드 끝 → 제자리 걷기라 그 걸음에도 씀
    if (WI && (WI === 'avoid' || typeof WI === 'object')) {
      const W = WI === 'avoid' ? { avoid: true } : WI, via = W.via || {}, avoid = W.avoid !== false;
      const obs = []; if (avoid) {
        unitsE.forEach(u => { const o = items[u.idx] || {}; if (o.sq > 0 || o.env) return; const r = o.r || (o.sh === 'd' ? 5 : 11); if (r < 6) return; obs.push({ u, c: u.upos[0], R: r + 6 }); });
        ENT.forEach(z => { const o = items[z.idx] || {}; if (z.kind !== 'zone' || o.z !== 'c' || o.k !== 'bad' || o.sq > 0 || o.on || o.chase) return; obs.push({ c: at(o), R: (o.r || 10) + 5 }); }); }
      const inside = (p, O) => Math.hypot(p[0] - O.c[0], p[1] - O.c[1]) < O.R;
      const detour = (a, b, me, dep) => { if (dep > 3) return [b]; let best = null;
        obs.forEach(O => { if (O.u && O.u === me) return; if (inside(a, O) || inside(b, O)) return; const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz; if (L2 < 1) return;
          const t = clamp01(((O.c[0] - a[0]) * dx + (O.c[1] - a[1]) * dz) / L2), q = [a[0] + dx * t, a[1] + dz * t], d = Math.hypot(q[0] - O.c[0], q[1] - O.c[1]);
          if (d < O.R && (!best || t < best.t)) best = { O, t, q, d }; });
        if (!best) return [b];
        const { O, q } = best; let nx = q[0] - O.c[0], nz = q[1] - O.c[1], nl = Math.hypot(nx, nz);
        if (nl < 0.5) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; nx = -(b[1] - a[1]) / L; nz = (b[0] - a[0]) / L; nl = 1; }
        const w = [O.c[0] + nx / nl * O.R * 1.12, O.c[1] + nz / nl * O.R * 1.12];
        return [...detour(a, w, me, dep + 1), ...detour(w, b, me, dep + 1)]; };
      const route = (a, b, vs, me) => { const pts = [a, ...vs.map(v => ptOf(v)).filter(Boolean), b], out = [a]; for (let k = 1; k < pts.length; k++) out.push(...(avoid ? detour(pts[k - 1], pts[k], me, 0) : [pts[k]])); return out; };
      const viaOf = k => { const v = via[k] !== undefined ? via[k] : via['*']; return v == null ? [] : Array.isArray(v) && v.length && (Array.isArray(v[0]) || (v[0] && v[0].at)) ? v : [v]; };
      walkRoute = (a, b, role, useVia) => route(a, b, useVia ? viaOf(role) : [], null);
      if (carryOK) pawnsE.forEach(e => { if (!e.carry) return; const P = route(e.carry, e.pos[0], viaOf(e.role), null); if (P.length > 2) e.cpath = P; if (Math.hypot(e.carry[0] - e.pos[0][0], e.carry[1] - e.pos[0][1]) > 2) e.viaUsed = 1; });
      if (carryOK) unitsE.forEach(e => { if (!e.carry) return; const n = (items[e.idx] || {}).b, v = n != null && via[n] !== undefined ? via[n] : null;
        const P = route(e.carry, e.upos[0], v == null ? [] : Array.isArray(v) && v.length && (Array.isArray(v[0]) || (v[0] && v[0].at)) ? v : [v], e); if (P.length > 2) e.cpath = P; });
    }
    // 사람에게 붙은 유닛(17-d P3): 유닛 항목 on:'H1' · seq carry/drop → 단계마다 들고 있는 사람(carS)
    const ZPATHE = ENT.filter(e => { const o = items[e.idx] || {}; return e.kind === 'zone' && o.path && typeof o.path === 'object' && !Array.isArray(o.path); });
    let CARRYST = new Map();
    unitsE.forEach(e => { const o = items[e.idx] || {}, pe = typeof o.on === 'string' && pawnsE.find(p => p.role === o.on); if (!pe) return;
      const off = o.off ? ptOf(o.off) : [0, 0]; CARRYST.set(e, { pe, y: o.y != null ? +o.y : null, off }); e.upos[0] = e.upos[1] = [pe.pos[0][0] + off[0], pe.pos[0][1] + off[1]]; });
    const HASCARRY = CARRYST.size > 0 || !!(seq && seq.some(f => f && (f.carry || f.drop)));
    if (HASCARRY) STEPS[0].carS = STEPS[1].carS = CARRYST;
    // 외생기: 그 공격 단계에 누를 사람 머리 위에 스킬 아이콘 (notes-mit.js · 최근 트라이 직업 기준)
    const MITS = (seq && seq.length && meta && window.JamMit && window.JamMit.mitSteps) ? window.JamMit.mitSteps(meta.key, seq, window.JAM_JOBS || null) : {};
    if (seq && seq.length) {
      seq.forEach((f, si) => { KBN = si + 1;
        STEPS.push({ name: String(STEPS.length + 1), cap: strip(f.s || ''), dur: f.dur || (f.cast ? 2 : 1.3), cast: f.cast ? { boss: f.by || bossName, name: koCast(f.cast, meta && meta.c) } : null, aggro: f.aggro, tg: f.tg, mk: f.mk, mkc: f.mkc, mvAfter: f.mvAfter === true || undefined, face: f.face, tint: f.tint, zap: f.zap, mit: MITS[si + 1] || null, tilt: f.tilt, hop: f.hop && typeof f.hop === 'object' ? (+f.hop.h || 28) : f.hop, hopPath: !!(f.hop && typeof f.hop === 'object' && f.hop.path), uface: f.uface, pface: f.pface, sqi: si + 1 });
        extend();
        const i = STEPS.length - 1;
        if (f.mv && f.mv['*'] === 'home') pawnsE.forEach(e => { e.pos[i] = e.p0; });
        if (f.bm && f.bm['*'] === 'home') unitsE.forEach(e => { e.upos[i] = e.home; });
        // 걷는 때 · 모양 (17-d): mvAfter:true = 사람 전원이 시전 뒤(45%)에 · mvAfter:['T2', '전령'] = 적힌 사람 · 유닛만 시전 뒤에 · bmAfter:true = 보스 · 쫄 전원이 시전 뒤에
        //   mv:{T1:{to:자리 | [[x,y],…], dl:출발(0~1), end:도착(0~1), slide:1(빙판: 걷지 않고 고른 빠르기로 미끄러짐), hop:높이(포물선 · 여러 지점이면 마지막 구간만), split:n(앞 n 구간은 시전 전, 나머지는 시전 뒤),
        //          tp:1(순간이동: 옛 자리에서 빛기둥과 함께 사라지고 새 자리에 나타남 · c:빛 색 · dl:때 · to 가 [[포탈],[도착]] 이면 포탈까지 걸어간 뒤 옮겨짐) — bm 의 tp 와 같음}}
        //   step slide:1 = 그 단계 mv 전원 미끄러짐 · step hop:{h:28, path:1} = 여러 지점 걷기도 마지막 구간을 뛰어 넘음
        //   bm:{'보스':{to:자리, dl:0.6, end, leap:1(포물선으로 뛰어 내려찍음 = fly jump · h:높이), tp:1(순간이동: 옛 자리에서 사라지고 새 자리에 번쩍 나타남 · c:빛 색)}}
        const MVA = Array.isArray(f.mvAfter) ? f.mvAfter.map(String) : null, isLate = k => !!(MVA && (MVA.includes(k) || MVA.includes(String(k).replace(/#\d+$/, ''))));
        const optOf = v => v && typeof v === 'object' && !Array.isArray(v) && v.to !== undefined ? v : null;
        const twin = (O, late, slide) => { const t0 = Math.min(0.95, O && O.dl != null ? clamp01(+O.dl) : late ? 0.45 : slide ? 0.1 : 0);
          const t1 = O && O.end != null ? Math.max(t0 + 0.05, Math.min(1, +O.end)) : slide ? Math.min(1, t0 + 0.5) : 1; return { t0, t1 }; };
        const isPathV = v => Array.isArray(v) && v.length > 1 && (Array.isArray(v[0]) || (v[0] && v[0].at));
        const ptE = new Map(), utE = new Map(), leapE = new Map(), tpE = new Map();
        Object.entries(f.mv || {}).forEach(([role, v0]) => {
          const e = pawnsE.find(x => x.role === role); if (!e || v0 === 'home') return; const O = optOf(v0), v = O ? O.to : v0; if (v == null || v === 'home') return;
          if (isPathV(v)) { // 여러 지점 거쳐 걷기: [[x,y],[x,y],...]
            const pts = v.map(p => !Array.isArray(p) && p.at ? at(p) : xy(p)); e.pos[i] = pts[pts.length - 1]; e.paths[i] = [e.pos[i - 1], ...pts]; }
          else { e.pos[i] = !Array.isArray(v) && v.at ? at(v) : xy(v); if (walkRoute && si === 0 && !O) { const R0 = walkRoute(e.pos[i - 1], e.pos[i], role, !e.viaUsed); if (R0.length > 2) e.paths[i] = R0; } } // walkIn: 첫 단계 걸음도 돌아감
          if (O && +O.tp) { tpE.set(e, { t: O.dl != null ? Math.min(0.95, clamp01(+O.dl)) : isLate(role) ? 0.5 : f.cast ? 0.45 : 0.25, c: O.c || '#c9a8ff', r: 6, W: e.paths[i] && e.paths[i].slice(0, -1) }); e.paths[i] = undefined; return; } // 순간이동(포탈 · 자리 바꾸기)
          const late = isLate(role), slide = O && O.slide != null ? !!+O.slide : !!f.slide;
          if (O || late || slide) ptE.set(e, Object.assign(twin(O, late && !(O && O.dl != null), slide), { slide, hop: O && O.hop ? (O.hop === true ? 28 : +O.hop || 28) : 0, split: O && O.split ? Math.max(1, Math.round(+O.split)) : 0 }));
        });
        Object.entries(f.bm || {}).forEach(([k, v0]) => { const e = k !== '*' && unitBy(k); if (!e) return; const O = optOf(v0), v = O ? O.to : v0; if (v == null) return;
          if (isPathV(v)) { const pts = v.map(p => !Array.isArray(p) && p.at ? at(p) : xy(p)); e.upos[i] = pts[pts.length - 1]; (e.upaths || (e.upaths = []))[i] = [e.upos[i - 1], ...pts]; }
          else { e.upos[i] = v === 'home' ? e.home : !Array.isArray(v) && v.at ? at(v) : xy(v); if (e.upaths) e.upaths[i] = undefined; }
          const late = isLate(k) || f.bmAfter === true, tw = twin(O, late && !(O && O.dl != null), false);
          if (O && +O.leap) { leapE.set(e, { m: 'jump', h: O.h, dl: tw.t0 > 0 ? tw.t0 : null }); if (e.upaths) e.upaths[i] = undefined; }
          else if (O && +O.tp) { tpE.set(e, { t: O.dl != null ? tw.t0 : late ? 0.5 : f.cast ? 0.45 : 0.25, c: O.c || '#c9a8ff' }); if (e.upaths) e.upaths[i] = undefined; }
          else if (O || late) utE.set(e, tw); });
        if (ptE.size) STEPS[i].ptE = ptE; if (utE.size) STEPS[i].utE = utE;
        // 쫓아가는 구슬 · 쫄: chase:{'어둠의 에테르':'D3', '투기탄#2':{to:'D2', k:0.5, gap:6}} → 그 단계 동안 대상(롤 · 유닛)의 지금 자리를 따라가 옆(gap, 기본 4)에서 멈춤
        //   k = 남은 거리 중 얼마나 따라붙나(0~1, 기본 1 = 끝까지 · 0.4 = 느려서 반도 못 옴)
        if (f.chase) { const chs = [];
          Object.entries(f.chase).forEach(([k, v]) => { const e = unitBy(k); const c = v && typeof v === 'object' && !Array.isArray(v) ? v : { to: v }; if (!e || !c.to) return;
            const pe = pawnsE.find(x => x.role === c.to), ue = !pe && unitBy(c.to); if (!pe && !ue) return;
            const a = e.upos[i - 1], q = pe ? pe.pos[i] : ue.upos[i], L = Math.hypot(q[0] - a[0], q[1] - a[1]), gap = c.gap != null ? +c.gap : 4, kk = c.k != null ? clamp01(+c.k) : 1;
            const reach = Math.max(0, Math.min(L * kk, L - gap)); e.upos[i] = L > 1e-6 ? [a[0] + (q[0] - a[0]) / L * reach, a[1] + (q[1] - a[1]) / L * reach] : a; if (e.upaths) e.upaths[i] = undefined;
            chs.push({ e, to: c.to, gap, k: kk }); });
          if (chs.length) STEPS[i].chs = chs; }
        // 날기: fly:{'트윈타니아':'up'} = 웅크렸다 하늘로 솟구쳐 떠남(다시 내려올 때까지 안 보임 · bm 을 같이 주면 그쪽으로 날아감)
        //   'hover' = 떠올라 공중에 머묾(반투명 · 대상 선 안 그림 = 타겟 불가) · 'down' = 하늘에서 그 단계 자리(bm)로 내려앉아 쿵
        //   'jump' 또는 {m:'jump', to:'T1'|'유닛'|[x,y], gap:0, h:80} = 포물선으로 뛰어 대상 자리에 내려찍음(그림자가 바닥을 따라감)
        if (f.fly) { const fm = new Map();
          Object.entries(f.fly).forEach(([k, v]) => { const e = unitBy(k); if (!e) return; const c = v && typeof v === 'object' && !Array.isArray(v) ? Object.assign({}, v) : { m: v };
            c.m = String(c.m || (c.to != null ? 'jump' : 'down'));
            if (c.to != null) { const pe = typeof c.to === 'string' && pawnsE.find(x => x.role === c.to), ue = !pe && typeof c.to === 'string' && unitBy(c.to), q = pe ? pe.pos[i] : ue ? ue.upos[i] : ptOf(c.to);
              if (q) { const a = e.upos[i - 1], L = Math.hypot(q[0] - a[0], q[1] - a[1]), gp = Math.min(L, +c.gap || 0); e.upos[i] = L > 1e-6 ? [q[0] - (q[0] - a[0]) / L * gp, q[1] - (q[1] - a[1]) / L * gp] : q; if (e.upaths) e.upaths[i] = undefined; } }
            if (c.dl == null && isLate(k) && c.m === 'jump') c.dl = 0.45;
            if (c.m === 'blink') { tpE.set(e, { t: c.dl != null ? Math.min(0.75, clamp01(+c.dl)) : isLate(k) ? 0.5 : f.cast ? 0.45 : 0.25, c: c.c || '#c9a8ff' }); if (e.upaths) e.upaths[i] = undefined; return; } // 순간이동(blink)
            fm.set(e, c); });
          if (fm.size) STEPS[i].flyE = fm; }
        // bm {to, leap:1} = fly jump 과 같음 (fly 로 직접 준 게 있으면 그쪽이 먼저)
        if (leapE.size) { const fm = STEPS[i].flyE || new Map(); leapE.forEach((c, e) => { if (!fm.has(e)) fm.set(e, c); }); if (fm.size) STEPS[i].flyE = fm; }
        if (tpE.size) { tpE.forEach((T0, e) => { const U = e.upos || e.pos; T0.A = T0.W ? T0.W[T0.W.length - 1] : U[i - 1]; T0.B = U[i]; T0.t = Math.min(0.62, T0.t); }); STEPS[i].tpE = tpE; }
        // 넉백: kb:{from:'라바나'|'T1'|[x,y](기본 = 그 단계 시전자 · 없으면 보스), d:20(음수 = 끌어당김), who:['D1',…](기본 전원), r:반경(이 안의 사람만),
        //   dir:각도(시작점 대신 한 방향으로), wall:true(기본 · 가장자리에서 멈춤) | false(그대로 밀려 나감) | 숫자(멈출 반경), t:밀리기 시작하는 때(0~1)}
        //   mv 가 같이 있으면 먼저 걸어간 자리에서 밀림 · 배열 [{…},{…}] 이면 차례로 두 번 밀림. 손으로 끝 자리를 적지 않아도 됨
        //   who 에 보스 · 쫄 이름을 넣으면 그 유닛도 같이 밀림(예: who:['*', '드레드노트'] = 사람 전원 + 드레드노트) · 밀리는 동안 그 유닛은 몸을 돌리지 않음
        //   arrow:true = 밀리는 사람마다 바닥에 밀리는 방향 화살표(밀리기 전부터 예고) · resist:['T1','T2'] = 그 롤은 안 밀리고 잠깐 방패(넉백 방지)
        if (f.kb) { const kbP = new Map(), kbU = new Map(); let src0 = null, reach = 0; const kbRes = new Set(); let kbArr = false;
          [].concat(f.kb).forEach(K => { if (!K || typeof K !== 'object') return; const RS = new Set([].concat(K.resist || [])); RS.forEach(r => kbRes.add(r)); if (K.arrow) kbArr = true;
            const W0 = K.who && K.who !== '*' ? [].concat(K.who) : null;
            if (W0) { const fr0 = K.from !== undefined ? K.from : (f.by || bossName); let src = null;
              if (typeof fr0 === 'string') { const pe = pawnsE.find(x => x.role === fr0), ue = !pe && unitBy(fr0); src = pe ? pe.pos[i] : ue ? ue.upos[i] : null; } else if (fr0 != null) src = ptOf(fr0);
              if (!src && K.dir == null) src = [0, 0];
              W0.filter(r => r !== fr0 && r !== '*' && !pawnsE.some(x => x.role === r)).forEach(r => { const ue = unitBy(r); if (!ue) return; const cur = kbU.get(ue), s0 = cur ? cur.pts[cur.pts.length - 1] : ue.upos[i];
                const L = src ? Math.hypot(s0[0] - src[0], s0[1] - src[1]) : 0; if (K.r != null && src && L > +K.r) return;
                let ux, uy; if (K.dir != null) [ux, uy] = P(+K.dir, 1); else if (L > 0.5) { ux = (s0[0] - src[0]) / L; uy = (s0[1] - src[1]) / L; } else [ux, uy] = [0, 1];
                let dist = K.d != null ? +K.d : 20; if (dist < 0 && src && K.dir == null) dist = -Math.min(-dist, Math.max(0, L - 4));
                if (dist > 0 && K.wall !== false) dist = Math.min(dist, Math.max(0, edgeRun(s0, ux, uy, typeof K.wall === 'number' ? K.wall : null) - Math.max(0, ((items[ue.idx] || {}).r || 6) - 5)));
                const q = [s0[0] + ux * dist, s0[1] + uy * dist]; if (!src0 && src) src0 = src; reach = Math.max(reach, L + Math.abs(dist));
                if (cur) cur.pts.push(q); else kbU.set(ue, { s: ue.upos[i], pts: [q] }); });
              if (!W0.includes('*') && W0.every(r => !pawnsE.some(x => x.role === r))) return; }
            const fr = K.from !== undefined ? K.from : (f.by || bossName); let src = null;
            if (typeof fr === 'string') { const pe = pawnsE.find(x => x.role === fr), ue = !pe && unitBy(fr); src = pe ? pe.pos[i] : ue ? ue.upos[i] : null; } else if (fr != null) src = ptOf(fr);
            if (!src && K.dir == null) src = [0, 0]; if (!src0 && src) src0 = src;
            const d = K.d != null ? +K.d : 20, who = (W0 && !W0.includes('*') ? W0 : pawnsE.map(x => x.role)).filter(r => r !== fr && !RS.has(r));
            who.forEach(r => { const pe = pawnsE.find(x => x.role === r); if (!pe) return; const cur = kbP.get(pe), s0 = cur ? cur.pts[cur.pts.length - 1] : pe.pos[i];
              const L = src ? Math.hypot(s0[0] - src[0], s0[1] - src[1]) : 0; if (K.r != null && src && L > +K.r) return;
              let ux, uy; if (K.dir != null) [ux, uy] = P(+K.dir, 1); else if (L > 0.5) { ux = (s0[0] - src[0]) / L; uy = (s0[1] - src[1]) / L; } else { const l0 = Math.hypot(s0[0], s0[1]); [ux, uy] = l0 > 0.5 ? [s0[0] / l0, s0[1] / l0] : [0, 1]; }
              let dist = d < 0 && src && K.dir == null ? -Math.min(-d, Math.max(0, L - 4)) : d;
              if (dist > 0 && K.wall !== false) dist = Math.min(dist, edgeRun(s0, ux, uy, typeof K.wall === 'number' ? K.wall : null));
              const q = [s0[0] + ux * dist, s0[1] + uy * dist]; reach = Math.max(reach, L + Math.abs(dist));
              if (cur) cur.pts.push(q); else kbP.set(pe, { s: pe.pos[i], pts: [q] }); }); });
          if (kbP.size || kbU.size) { kbP.forEach((v, pe) => { pe.pos[i] = v.pts[v.pts.length - 1]; }); kbU.forEach((v, ue) => { ue.upos[i] = v.pts[v.pts.length - 1]; if (ue.upaths) ue.upaths[i] = undefined; });
            const K0 = [].concat(f.kb)[0] || {}, walk = Object.keys(f.mv || {}).length > 0, t0 = K0.t != null ? clamp01(+K0.t) : walk ? 0.55 : f.cast ? 0.45 : 0.2;
            if (kbP.size) STEPS[i].kbP = kbP; if (kbU.size) STEPS[i].kbU = kbU; STEPS[i].kbS = { t0, t1: Math.min(1, t0 + Math.max(0.15, Math.min(0.4, 1 - t0))), src: src0, reach: Math.max(20, reach), pull: [].concat(f.kb).every(K => K && K.d != null && +K.d < 0), arrow: kbArr }; }
          if (kbRes.size) { const K0 = [].concat(f.kb)[0] || {}, walk = Object.keys(f.mv || {}).length > 0; STEPS[i].kbRes = { roles: [...kbRes].filter(r => pawnsE.some(x => x.role === r)), t0: STEPS[i].kbS ? STEPS[i].kbS.t0 : K0.t != null ? clamp01(+K0.t) : walk ? 0.55 : f.cast ? 0.45 : 0.2 }; } }
        // 번개 · 빛기둥: bolt:'D1' | ['D1', [x,y], {at:[각도,거리]}, '유닛', ['D3','D4']](안쪽 배열 = 같이 맞음 · 나머지는 차례로) |
        //   {on:[…], kind:'bolt'(번개, 기본) | 'beam'(빛기둥), c:색, t:첫 타격 때(0~1), gap:다음 타격까지(0.12), r:굵기(7)} → 하늘에서 내리꽂히며 번쩍 + 땅에 고리
        if (f.bolt) { const B0 = f.bolt, spec = B0 && typeof B0 === 'object' && !Array.isArray(B0) && B0.on != null ? B0 : { on: B0 }, ON = spec.on;
          const isPt = v => Array.isArray(v) && v.length === 2 && typeof v[0] === 'number' && typeof v[1] === 'number';
          const groups = (typeof ON === 'string' || isPt(ON) || (ON && !Array.isArray(ON)) ? [[ON]] : (ON || []).map(x => Array.isArray(x) && !isPt(x) ? x : [x])).filter(g => g.length);
          if (groups.length) { const kind = spec.kind === 'beam' ? 'beam' : 'bolt', len = kind === 'beam' ? 0.3 : 0.22; let t = spec.t != null ? clamp01(+spec.t) : f.cast ? 0.45 : 0.2, gap = spec.gap != null ? +spec.gap : 0.12;
            if (t + (groups.length - 1) * gap + len > 0.98) { gap = groups.length > 1 ? Math.max(0.03, (0.98 - len - t) / (groups.length - 1)) : gap; if (t + (groups.length - 1) * gap + len > 0.98) t = Math.max(0, 0.98 - len - (groups.length - 1) * gap); }
            STEPS[i].boltS = { groups, kind, len, t, gap, c: spec.c || (kind === 'beam' ? '#fff1a8' : '#ffe066'), r: spec.r != null ? +spec.r : 7, fl: spec.flash === false ? 0 : spec.flash != null ? Math.min(0.3, Math.max(0, +spec.flash || 0)) : kind === 'beam' ? 0.16 : 0.26 }; } }
        const isPt2 = v => Array.isArray(v) && v.length === 2 && typeof v[0] === 'number' && typeof v[1] === 'number';
        const spot = x => { if (x == null) return null; const pe = typeof x === 'string' && pawnsE.find(p => p.role === x), ue = !pe && typeof x === 'string' && unitBy(x); return pe ? pe.pos[i] : ue ? ue.upos[i] : typeof x === 'string' ? null : ptOf(x); };
        // 돌진: dash:{'트윈타니아#2': 대상} — 대상 = 'T1'(롤) | '유닛' | [x,y] | {at:[각도,거리]} |
        //   {to:대상, from:먼저 설 자리(그 자리로 옮겨 간 뒤 돌진), gap:대상 앞에서 멈춤, over:지나쳐 더 감, t:출발(0~1), w:자국 폭, c:자국 색}
        //   → 출발 직전 웅크렸다 일직선으로 빠르게 미끄러짐 · 지나간 길이 띠로 잠깐 남았다 사라짐 (bm 으로 끝 자리를 따로 안 적어도 됨)
        //   dl = t 와 같음 · mvAfter 에 유닛 이름이 있으면 시전 뒤(0.5)에 출발
        //   여러 번 돌진: dash:{'넬':[{to:'D1', t:0}, {to:'H1', t:0.3}, {to:'T1', t:0.6}]} → 한 단계 안에서 차례로 (앞 돌진 끝 자리에서 다음 출발 · t 를 빼면 고르게 나눔)
        if (f.dash) { const dm = new Map();
          const isLegs = v => Array.isArray(v) && v.length > 0 && v.every(x => x && typeof x === 'object' && !Array.isArray(x) && x.to != null);
          Object.entries(f.dash).forEach(([k, v]) => { const e = unitBy(k); if (!e) return;
            const tDef = isLate(k) ? 0.5 : f.cast ? 0.5 : 0.3, tOf = c => c.t != null ? clamp01(+c.t) : c.dl != null ? clamp01(+c.dl) : null;
            const leg = (c, A0, tt) => { const A = c.from != null ? spot(c.from) : A0, q = spot(c.to); if (!A || !q) return null;
              const L = Math.hypot(q[0] - A[0], q[1] - A[1]); if (L < 1e-6) return null; const ux = (q[0] - A[0]) / L, uy = (q[1] - A[1]) / L, d = Math.max(0, L - (+c.gap || 0) + (+c.over || 0));
              return { A, B: [A[0] + ux * d, A[1] + uy * d], pre: c.from != null ? A0 : null, t: Math.min(0.78, tt), w: c.w != null ? +c.w : null, c: c.c || '#ff8a4a' }; };
            if (isLegs(v)) { const n = v.length, t0 = tOf(v[0]) != null ? tOf(v[0]) : f.cast || isLate(k) ? 0.4 : 0.08, gap = n > 1 ? Math.min(0.25, Math.max(0.12, (0.78 - t0) / (n - 1))) : 0;
              let A0 = e.upos[i - 1], last = -1; const legs = [];
              v.forEach((c, j) => { let tt = tOf(c) != null ? tOf(c) : t0 + j * gap; tt = Math.max(tt, last + 0.1); const D = leg(c, A0, tt); if (!D) return; legs.push(D); A0 = D.B; last = D.t; });
              if (!legs.length) return; e.upos[i] = legs[legs.length - 1].B; if (e.upaths) e.upaths[i] = undefined;
              dm.set(e, Object.assign({}, legs[0], { B: e.upos[i], legs })); return; }
            const c = v && typeof v === 'object' && !Array.isArray(v) && !v.at && !v.xy ? Object.assign({}, v) : { to: v };
            const D = leg(c, e.upos[i - 1], tOf(c) != null ? tOf(c) : tDef); if (!D) return; D.t = Math.min(0.75, D.t);
            e.upos[i] = D.B; if (e.upaths) e.upaths[i] = undefined; dm.set(e, D); });
          if (dm.size) STEPS[i].dashE = dm; }
        // 여러 번 맞음: hits:3 | {n:3, on:'*'(기본 전원) | ['T1'] | '유닛' | [x,y], c:색, t:첫 타(0~1), gap:다음 타까지(0.12)}
        //   → 「×3」 배지(시전 막대 아래) + 맞을 때마다 대상 둘레가 번쩍 · 화면 가장자리도 번쩍
        if (f.hits) { const H = typeof f.hits === 'object' ? f.hits : { n: +f.hits }, n = Math.max(1, Math.min(12, Math.round(+H.n || 1))), len = 0.2;
          let t = H.t != null ? clamp01(+H.t) : f.cast ? 0.45 : 0.2, gap = H.gap != null ? +H.gap : 0.12;
          if (t + (n - 1) * gap + len > 0.98) { gap = n > 1 ? Math.max(0.03, (0.98 - len - t) / (n - 1)) : gap; if (t + (n - 1) * gap + len > 0.98) t = Math.max(0, 0.98 - len - (n - 1) * gap); }
          const on = H.on == null || H.on === '*' ? pawnsE.map(p => p.role) : isPt2(H.on) || typeof H.on === 'string' || !Array.isArray(H.on) ? [H.on] : H.on;
          STEPS[i].hitsS = { n, t, gap, len, on, c: H.c || '#ff5a5a' }; }
        // 이어지는 시전: cont:true = 앞 장면 시전 막대가 끊기지 않음 (같은 기술이면 한 막대가 여러 장면에 걸쳐 차고 · 다른 기술이면 앞 막대가 사라지지 않고 바로 다음 시전)
        if (f.cont) STEPS[i].cont = true;
        // 쓰러짐: down:['D4', '해골 드래곤'] | '*'(전원) → 사람은 옆으로 누워 회색 · 보스 · 쫄은 쓰러져 누운 채(사라지지 않음) · up:[…] = 다시 일어남(부활)
        ['down', 'up'].forEach(key => { if (!f[key]) return; const S = new Set();
          [].concat(f[key] === '*' ? pawnsE.map(p => p.role) : f[key]).forEach(k => { const pe = pawnsE.find(p => p.role === k), ue = !pe && unitBy(k); if (pe || ue) S.add(pe || ue); });
          if (S.size) STEPS[i][key + 'E'] = S; });
        // 먹기 · 흡수: eat:{'빨강 골렘':['별조각#3','별조각#4'], '카두케우스':{on:['슬라임'], g:1.05, t:0.5}}
        //   → 대상이 먹는 쪽으로 빨려 들어가며 작아져 사라짐(쓰러지는 연출 없음) · 먹은 쪽은 g 배로 커짐(기본: 하나당 +12%) · 대상엔 gq 를 안 줘도 됨
        if (f.eat) { const em = new Map(), walk = Object.keys(f.bm || {}).length || Object.keys(f.mv || {}).length;
          Object.entries(f.eat).forEach(([k, v]) => { const by = unitBy(k); if (!by) return; const c = v && typeof v === 'object' && !Array.isArray(v) ? v : { on: v };
            const tg = [].concat(c.on || []).map(x => unitBy(x)).filter(x => x && x !== by); if (!tg.length) return;
            em.set(by, { tg, g: c.g != null ? +c.g : 1 + 0.12 * tg.length, t: Math.min(0.55, c.t != null ? clamp01(+c.t) : walk ? 0.5 : f.cast ? 0.45 : 0.25) }); });
          if (em.size) STEPS[i].eatE = em; }
        // 모양 바뀜: form:{'살아있는 액체':'손', '니드호그':'인간'} → 그 단계에 몸이 물러지듯 줄어들고 새 모양이 솟아오름 · ''(또는 null) = 원래 모양
        //   새 모양 = 모형 '이름:모양'(models3d) · 없으면 '모양'이라는 이름의 모형 · 처음 모양은 항목의 md:'손' · {to:'손', t:바뀌는 때(0~1), c:물보라 색}
        if (f.form) { const fm = new Map();
          //   lb:'돌 르노' = 이름표도 바꿈(쓰러지지 않고 다른 유닛처럼 보이게) · to 를 빼고 lb 만 주면 모형은 그대로 두고 이름만 바뀜
          Object.entries(f.form).forEach(([k, v]) => { const pe = pawnsE.find(p => p.role === k); if (pe) { (STEPS[i].pformE || (STEPS[i].pformE = new Map())).set(pe, { to: v && typeof v === 'object' ? (v.to == null ? '' : String(v.to)) : v == null ? '' : String(v), t: v && typeof v === 'object' && v.t != null ? clamp01(+v.t) : f.cast ? 0.4 : 0.2, c: (v && typeof v === 'object' && v.c) || null }); return; } // 사람 변신(17-d P5)
            const e = unitBy(k); if (!e) return; const c = v && typeof v === 'object' ? v : { to: v }; fm.set(e, { to: c.to === undefined && c.lb != null ? undefined : c.to == null ? '' : String(c.to), t: c.t != null ? clamp01(+c.t) : f.cast ? 0.4 : 0.2, c: c.c || null, lb: c.lb != null ? String(c.lb) : null }); });
          if (fm.size) STEPS[i].formE = fm; }
        // 몸 색 바꾸기: recolor:{'골렘':'#4a8ad0', '츠쿠요미':{c:'#ffe9a0', lb:'보름달', t:바뀌는 때(0~1), k:세기}} → 그 단계에 몸 색이 서서히 바뀌고 다음에 바뀔 때까지 유지
        //   null · '' = 처음 색 · lb 를 주면 이름표도 바꿈(form 의 lb 와 같음) · 복사본(out:'swap') 없이 한 유닛으로
        if (f.recolor) { const rm = new Map();
          Object.entries(f.recolor).forEach(([k, v]) => { const e = unitBy(k); if (!e) return; const c = v && typeof v === 'object' ? v : { c: v }, t = c.t != null ? clamp01(+c.t) : f.cast ? 0.4 : 0.15;
            rm.set(e, { c: c.c ? String(c.c) : '', k: c.k != null ? clamp01(+c.k) : 1, t });
            if (c.lb != null) { const fm = STEPS[i].formE || (STEPS[i].formE = new Map()); if (!fm.has(e)) fm.set(e, { to: undefined, t, c: c.c || null, lb: String(c.lb) }); } });
          if (rm.size) STEPS[i].rcE = rm; }
        // 크기 바꾸기: size:{'에테르 폭뢰':0.6, '골렘':{s:1.4, t:0.3}} → 처음 크기의 몇 배로 서서히(살짝 튕김) · 다음에 바뀔 때까지 유지 · 1 = 원래 크기
        if (f.size) { const sm = new Map();
          Object.entries(f.size).forEach(([k, v]) => { const e = unitBy(k); if (!e) return; const c = v && typeof v === 'object' ? v : { s: v }; sm.set(e, { s: Math.max(0.05, c.s != null ? +c.s || 1 : 1), t: c.t != null ? clamp01(+c.t) : f.cast ? 0.4 : 0.15 }); });
          if (sm.size) STEPS[i].szE = sm; }
        // 제자리 돌기: spin:{'오메가':'h'(팽이처럼 옆으로) | 'v'(세로로 한 바퀴) | ['h','v'](차례로 두 번) | {ax:'h' 또는 ['h','v'], n:한 번에 바퀴 수(기본 1), t:시작(0~1), d:걸리는 비율}} → 그 단계에만
        if (f.spin) { const pm = new Map();
          Object.entries(f.spin).forEach(([k, v]) => { const e = unitBy(k); if (!e) return; const c = v && typeof v === 'object' && !Array.isArray(v) ? v : { ax: v }, axs = [].concat(c.ax || 'h').map(a => a === 'v' ? 'v' : 'h');
            const t = c.t != null ? clamp01(+c.t) : f.cast ? 0.3 : 0.1; pm.set(e, { axs, n: c.n != null ? +c.n || 1 : 1, t, d: Math.max(0.1, Math.min(1 - t, c.d != null ? +c.d : axs.length > 1 ? 0.6 : 0.45)) }); });
          if (pm.size) STEPS[i].spinE = pm; }
        // 몸짓: pose:{'산 사역귀':'raise'(몸 · 팔을 치켜들고 버팀) | 'windup'(뒤로 젖혀 힘을 모았다가 t 에 앞으로 휘두름) | {to:'windup', t:휘두르는 때}} → 그 단계에만
        if (f.pose) { const pm = new Map();
          Object.entries(f.pose).forEach(([k, v]) => { const e = unitBy(k); if (!e) return; const c = v && typeof v === 'object' ? v : { to: v }; if (!/^(raise|windup)$/.test(c.to)) return;
            pm.set(e, { to: c.to, t: c.t != null ? clamp01(+c.t) : f.cast ? 0.6 : 0.5 }); });
          if (pm.size) STEPS[i].poseE = pm; }
        // 가만히 · 꿈틀: idle:{'촉수':'still'(모형 움직임 멈춤) | 'wiggle'(꿈틀거림) | ''(원래대로)} → 다음에 바뀔 때까지 유지 · 처음 상태는 항목의 idle
        if (f.idle) { const im = new Map();
          Object.entries(f.idle).forEach(([k, v]) => { const e = unitBy(k); if (e) im.set(e, /^(still|wiggle)$/.test(v) ? v : ''); });
          if (im.size) STEPS[i].idleE = im; }
        // 보호막 돔: dome:'D4' | ['H1','H2'](사람마다 하나) | '유닛' | [x,y] | {at:[각도,거리]} | {on:…, r:반지름(사람 9 · 유닛 몸+4), c:색, t:생기는 때(0~1), brk:true(이 단계 안에 깨짐)}
        //   → 바닥에서 반투명 반구가 솟아 대상을 덮음(사람 · 유닛이면 따라다님) · 다음에 brk 가 올 때까지 남음
        //   brk:'D4' | ['D4'] | '*'(있는 돔 전부) | {on:…, t:깨지는 때} → 금이 번쩍이다 조각으로 깨져 흩어짐
        if (f.dome) { const D = f.dome && typeof f.dome === 'object' && !Array.isArray(f.dome) && f.dome.on != null ? f.dome : { on: f.dome };
          const on = typeof D.on === 'string' || isPt2(D.on) || (D.on && !Array.isArray(D.on)) ? [D.on] : D.on || [];
          if (on.length) STEPS[i].domeS = { on, r: D.r != null ? +D.r : null, c: D.c || '#7fd0ff', t: D.t != null ? clamp01(+D.t) : f.cast ? 0.45 : 0.2, brk: D.brk ? (D.brk === true ? {} : D.brk) : null }; }
        if (f.brk != null && f.brk !== false) { const B = f.brk && typeof f.brk === 'object' && !Array.isArray(f.brk) ? f.brk : { on: f.brk };
          STEPS[i].brkS = { on: B.on === '*' || B.on === true ? '*' : (isPt2(B.on) || (B.on && typeof B.on === 'object' && !Array.isArray(B.on)) ? [B.on] : [].concat(B.on)).map(x => typeof x === 'string' ? x : JSON.stringify(ptOf(x))), t: B.t != null ? clamp01(+B.t) : f.cast ? 0.5 : 0.35 }; }
        // 올라타기: ride:{'*':'비스마르크'} | {'T1':'보스', 'D1':{on:'보스', y:등 높이}} → 뛰어올라 유닛 등 위에 서서 같이 움직임
        //   등 위 자리 = 그 단계 mv 자리(그 뒤로는 유닛 기준으로 따라감) · null = 뛰어내림(그 단계 mv 자리로, 없으면 바로 밑)
        if (f.ride) { const rm = new Map(), all = f.ride['*'];
          pawnsE.forEach(pe => { const v = f.ride[pe.role] !== undefined ? f.ride[pe.role] : all; if (v === undefined) return; const c = v && typeof v === 'object' ? v : { on: v }, ue = c.on ? unitBy(c.on) : null;
            rm.set(pe, ue ? { ue, y: c.y === 'top' ? 'top' : c.y != null ? +c.y : null } : null); });
          // 보스 · 쫄도 올라탈 수 있음: ride:{'딱딱한 등껍질':'비스마르크'} → 등 위에 붙어 같이 움직임('*' 에는 안 들어감)
          Object.entries(f.ride).forEach(([k, v]) => { if (k === '*' || pawnsE.some(p => p.role === k)) return; const e = unitBy(k); if (!e) return;
            const c = v && typeof v === 'object' ? v : { on: v }, ue = c.on ? unitBy(c.on) : null; if (ue === e) return; rm.set(e, ue ? { ue, y: c.y === 'top' ? 'top' : c.y != null ? +c.y : null } : null); });
          if (rm.size) STEPS[i].rideE = rm; }
        // 타고 있는 동안: 따로 걷지 않으면 유닛이 움직인 만큼 같이 (2D · 다음 단계 시작 자리도 맞게)
        if (STEPS[i].rideE || pawnsE.some(pe => pe._ride) || unitsE.some(e => e._ride)) { const RR = new Map();
          pawnsE.forEach(pe => { let R = STEPS[i].rideE && STEPS[i].rideE.has(pe) ? STEPS[i].rideE.get(pe) : (pe._ride || null); const own = !!(f.mv && f.mv[pe.role] != null && f.mv[pe.role] !== 'home');
            if (R && pe._ride && pe._ride.ue === R.ue && !own) { R = pe._ride; pe.pos[i] = [R.ue.upos[i][0] + R.off[0], R.ue.upos[i][1] + R.off[1]]; pe.paths[i] = undefined; }
            else if (R) R = Object.assign({}, R, { off: [pe.pos[i][0] - R.ue.upos[i][0], pe.pos[i][1] - R.ue.upos[i][1]] });
            pe._ride = R; if (R) RR.set(pe, R); });
          unitsE.forEach(e => { let R = STEPS[i].rideE && STEPS[i].rideE.has(e) ? STEPS[i].rideE.get(e) : (e._ride || null); const own = !!(f.bm && f.bm[(items[e.idx] || {}).b] != null);
            if (R && e._ride && e._ride.ue === R.ue && !own) { R = e._ride; e.upos[i] = [R.ue.upos[i][0] + R.off[0], R.ue.upos[i][1] + R.off[1]]; if (e.upaths) e.upaths[i] = undefined; }
            else if (R) R = Object.assign({}, R, { off: [e.upos[i][0] - R.ue.upos[i][0], e.upos[i][1] - R.ue.upos[i][1]] });
            e._ride = R; if (R) RR.set(e, R); });
          STEPS[i].rideR = RR; }
        // 사람 상태(17-d P5) — 다음에 바뀔 때까지 유지
        //   float:'*' | ['T1','D1'] | {T1:true, D2:false, '*':true, h:12} → 바닥에서 10~15 떠오름(발밑에 그림자) · float:false = 모두 내려옴
        //   toss:'*' | ['T1'] | {on:[…], h:30, t:0.3} → 그 단계에만 제자리에서 위로 튕겨 올랐다 떨어짐
        //   hide:['T1','케투스'] | {on:[…], m:'fade'|'dive'(땅 · 물속으로 가라앉음), t} → 사라짐 · show:[…] = 같은 이름으로 다시 나타남(bm 자리에서)
        //   dim:['T1'] | {T1:false} → 반투명(포탈 · 열차 안 등 「안에 들어가 있음」)
        { const roleSet = v => { const S = new Set(); if (v === '*' || v === true) pawnsE.forEach(p => S.add(p)); else [].concat(v || []).forEach(r => { const pe = pawnsE.find(p => p.role === r); if (pe) S.add(pe); }); return S; };
          if (f.float !== undefined) { const M = new Map(), F = f.float, H = F && typeof F === 'object' && !Array.isArray(F) && F.h != null ? Math.max(4, +F.h || 12) : 12;
            if (F === false || F === null) pawnsE.forEach(p => M.set(p, 0));
            else if (F && typeof F === 'object' && !Array.isArray(F)) { if (F['*'] !== undefined) pawnsE.forEach(p => M.set(p, F['*'] ? H : 0)); pawnsE.forEach(p => { if (F[p.role] !== undefined) M.set(p, F[p.role] ? (typeof F[p.role] === 'number' ? +F[p.role] : H) : 0); }); }
            else roleSet(F).forEach(p => M.set(p, H));
            if (M.size) STEPS[i].flE = M; }
          if (f.toss) { const T0 = f.toss && typeof f.toss === 'object' && !Array.isArray(f.toss) ? f.toss : { on: f.toss }, S = roleSet(T0.on == null ? '*' : T0.on);
            if (S.size) STEPS[i].tossS = { S, h: T0.h != null ? +T0.h : 30, t: T0.t != null ? clamp01(+T0.t) : f.cast ? 0.45 : 0.2 }; }
          ['hide', 'show'].forEach(key => { if (!f[key]) return; const V = f[key], C = V && typeof V === 'object' && !Array.isArray(V) ? V : { on: V }, M = STEPS[i].hideE || new Map();
            const on = C.on === '*' ? pawnsE.map(p => p.role) : [].concat(C.on || []);
            on.forEach(k => { const pe = pawnsE.find(p => p.role === k), ue = !pe && unitBy(k); if (!pe && !ue) return; M.set(pe || ue, { h: key === 'hide' ? 1 : 0, m: C.m === 'dive' ? 'dive' : 'fade', t: C.t != null ? clamp01(+C.t) : f.cast ? 0.45 : 0.15 }); });
            if (M.size) STEPS[i].hideE = M; });
          if (f.dim) { const M = new Map(), D = f.dim; if (D && typeof D === 'object' && !Array.isArray(D)) { if (D['*'] !== undefined) pawnsE.forEach(p => M.set(p, !!D['*'])); pawnsE.forEach(p => { if (D[p.role] !== undefined) M.set(p, !!D[p.role]); }); } else roleSet(D).forEach(p => M.set(p, true));
            if (M.size) STEPS[i].dimE = M; }
          // pre:true (첫 단계에 적음) = 이 단계의 사람 상태(float · dim · form)를 배치 장면부터 (앞 카드에서 이어진 상태) · pre:['hide', 'dim'] = 적은 것만
          const PK = { float: 'flE', dim: 'dimE', hide: 'hideE', form: 'pformE' };
          if (f.pre && si === 0) (Array.isArray(f.pre) ? f.pre.map(k => PK[k]).filter(Boolean) : ['flE', 'dimE', 'pformE']).forEach(k => { const M = STEPS[i][k]; if (M) for (let j = 0; j < i; j++) if (!STEPS[j][k]) STEPS[j][k] = M; }); }
        // 장판 옮기기(17-d P3): 장판 항목 path:{3:[x,y] | [[x,y],[x,y]] | {at:[각도,거리]}} → seq 3번째 단계 동안 그 자리(길)로 미끄러져 감
        { const zm = new Map(); ZPATHE.forEach(e => { const v = items[e.idx].path[si + 1]; if (v == null) return; const pts = isPathV(v) ? v.map(p => ptOf(p)) : [ptOf(v)]; if (pts.every(Boolean)) zm.set(e, pts); });
          if (zm.size) STEPS[i].zmv = zm; }
        // 들고 다니기(17-d P3): carry:{T2:'발전기'} | {T2:['발전기','폭탄']} | {T2:{on:'발전기', y:머리 위 높이, off:[x,y]}} → 그 사람 머리 위에 붙어 같이 움직임(bm 을 단계마다 안 적어도 됨)
        //   drop:'발전기' | ['발전기'] | '*' → 그 단계 끝에 든 사람 발밑에 내려놓음 · carry:{T2:''} = T2 가 든 것 전부 내려놓음
        //   유닛 항목에 on:'H1'(+ y · off) = 처음부터 그 사람에게 붙어 있음
        if (HASCARRY) { const st = new Map(CARRYST);
          if (f.drop) (f.drop === '*' ? [...st.keys()] : [].concat(f.drop).map(k => unitBy(k)).filter(Boolean)).forEach(e => st.delete(e));
          if (f.carry) Object.entries(f.carry).forEach(([r, v]) => { const pe = pawnsE.find(p => p.role === r); if (!pe) return;
            if (v == null || v === '') { [...st].forEach(([e, c]) => { if (c.pe === pe) st.delete(e); }); return; }
            [].concat(v).forEach(x => { const c = x && typeof x === 'object' && !Array.isArray(x) ? x : { on: x }, e = c.on != null && unitBy(c.on); if (e) st.set(e, { pe, y: c.y != null ? +c.y : null, off: c.off ? ptOf(c.off) : [0, 0] }); }); });
          st.forEach((c, e) => { e.upos[i] = [c.pe.pos[i][0] + c.off[0], c.pe.pos[i][1] + c.off[1]]; if (e.upaths) e.upaths[i] = undefined; });
          CARRYST.forEach((c, e) => { if (!st.has(e)) { e.upos[i] = [c.pe.pos[i][0] + c.off[0], c.pe.pos[i][1] + c.off[1]]; if (e.upaths) e.upaths[i] = undefined; } });
          STEPS[i].carS = st; CARRYST = st; }
        // 광선: beam:{from:'아바타', to:'D1'} | [{…},{…}] | {'아바타':'D1'}(짧게) → 시전자에서 대상까지 곧은 빛줄기(둘이 움직이면 같이 따라감)
        //   {from, to, c:색(빨강), w:굵기(2.2), t:나오는 때(0~1), len:켜져 있는 몫(기본 = 단계 끝까지), y:시전자 쪽 높이, side:옆으로 비킴(+ = 시전자 오른손 쪽), part:'C'(모형 부위에서)}
        if (f.beam) { const L0 = Array.isArray(f.beam) ? f.beam : f.beam.to != null ? [f.beam] : Object.entries(f.beam).map(([a, b]) => ({ from: a, to: b }));
          const bs = L0.filter(b => b && b.to != null).map(b => { const t = b.t != null ? clamp01(+b.t) : f.cast ? 0.45 : 0.2; return { from: b.from != null ? b.from : (f.by || bossName), to: b.to, c: b.c || '#ff4a4a', w: b.w != null ? +b.w : 2.2, t, t1: b.len != null ? Math.min(1, t + Math.max(0.08, +b.len)) : 1.01, y: b.y, side: +b.side || 0, part: b.part || null }; });
          if (bs.length) STEPS[i].beamS = bs; }
        // 부위 빛: part:{'칼리야':'C' | ['L','R'] | {on:'C', c:'#3d8fe0', t:켜지는 때}} → 모형의 그 부위(칼리야 머리 L · C · R 등)에 불꽃 · 빛이 붙음(그 단계 동안)
        if (f.part) { const pm = new Map(); Object.entries(f.part).forEach(([k, v]) => { const e = unitBy(k); if (!e) return; const c = v && typeof v === 'object' && !Array.isArray(v) ? v : { on: v };
            pm.set(e, { on: [].concat(c.on || []).map(String), c: c.c || '#ff6a3a', t: c.t != null ? clamp01(+c.t) : f.cast ? 0.3 : 0.1 }); });
          if (pm.size) STEPS[i].partE = pm; }
        // 휘감기: coil:'리바이어선' | {on:'리바이어선', c:몸 색, t:솟는 때, n:굽이 수} → 긴 몸통이 경기장 가장자리를 한 바퀴 감싸며 물 위로 굽이침(그 단계 동안)
        if (f.coil) { const C = typeof f.coil === 'object' ? f.coil : { on: f.coil === true ? (f.by || bossName) : f.coil }, ue = C.on ? unitBy(C.on) : null;
          STEPS[i].coilS = { ue, c: C.c || (ue && ((items[ue.idx] || {}).c)) || '#1e4a8a', t: C.t != null ? clamp01(+C.t) : f.cast ? 0.25 : 0.1, n: Math.max(3, Math.min(12, +C.n || 7)) }; }
      });
      // 쫄 방향: uface:{'알라그 태엽거미#2': 0(북, 시계 방향 각도) | 'T1'(롤) | '유닛 이름' | [x,y] | 'away:T1'(등 돌림) | null(원래대로)} → 다음에 바뀔 때까지 유지 · 처음 방향은 항목의 look
      STEPS.forEach(x => { if (!x.uface) return; x.ufE = new Map(); Object.entries(x.uface).forEach(([k, v]) => { const e = unitBy(k); if (e) x.ufE.set(e, v); }); });
      // 사람 방향(시선 공격 등 돌리기 등): pface:{'*':'away:앙그라 마이뉴', H1:'르노', D4:90} → 각도(북 0 · 시계) | 롤 | 유닛 | [x,y] | 'away:이름'(등 돌림) | null(방향 표시 끔)
      //   다음에 바뀔 때까지 유지 · 쓰는 사람만 머리에 눈 · 발밑에 앞 표시가 생김('*' = 전원, 롤을 따로 적으면 그쪽이 먼저)
      STEPS.forEach(x => { if (!x.pface) return; x.pfE = new Map(); const all = x.pface['*'];
        pawnsE.forEach(pe => { const v = x.pface[pe.role] !== undefined ? x.pface[pe.role] : all; if (v !== undefined) x.pfE.set(pe.role, v); }); });
      ENT.forEach(e => { if (e.kind === 'arrow') e.at = STEPS.length - 1; });
    } else {
      const arrows = ENT.filter(e => e.kind === 'arrow');
      const groups = [arrows.filter(e => !e.dash), arrows.filter(e => e.dash)].filter(g => g.length);
      groups.forEach((grpA, gi) => {
        STEPS.push({ name: groups.length > 1 ? `이동 ${'①②'[gi]}` : '이동', cap: gi ? '점선 화살표: 다음 순서 이동' : '화살표 방향으로 이동', dur: 1.2 });
        extend();
        const i = STEPS.length - 1;
        grpA.forEach(a => { a.at = i; });
        pawnsE.forEach(e => {
          let best = null;
          grpA.forEach(a => {
            const S = a.path[0], E = a.path[a.path.length - 1];
            const dS = Math.hypot(e.p0[0] - S[0], e.p0[1] - S[1]), dE = Math.hypot(e.p0[0] - E[0], e.p0[1] - E[1]);
            const d = Math.min(dS, dE);
            if (d < a.reach && (!best || d < best.d)) best = { a, d, fromStart: dS <= dE, S, E };
          });
          if (!best) return;
          if (best.fromStart) {
            const off = [e.p0[0] - best.S[0], e.p0[1] - best.S[1]];
            e.paths[i] = best.a.path.map(q => [q[0] + off[0], q[1] + off[1]]);
            for (let j = i; j < e.pos.length; j++) e.pos[j] = e.paths[i][e.paths[i].length - 1];
          } else {
            const off = [e.p0[0] - best.E[0], e.p0[1] - best.E[1]];
            e.paths[i] = best.a.path.map(q => [q[0] + off[0], q[1] + off[1]]);
            for (let j = 0; j < i; j++) e.pos[j] = e.paths[i][0];
          }
        });
      });
    }
    // 날기(fly)를 쓰는 유닛: 바닥 그림자 + 흐리게 할 재료(다른 유닛과 같이 쓰는 재료면 복제해서 이 유닛만)
    const FLYU = [];
    { const set = new Set(); STEPS.forEach(x => { if (x.flyE) x.flyE.forEach((_, e) => set.add(e)); });
      const own = new Map(); if (set.size) unitsE.forEach(u => u.g.traverse(o => [].concat(o.material || []).forEach(m => { const s = own.get(m) || new Set(); s.add(u); own.set(m, s); })));
      set.forEach(e => { const mats = []; e.g.traverse(o => { if (!o.material) return; const ms = [].concat(o.material).map(m => { const c = own.get(m) && own.get(m).size > 1 ? track(m.clone()) : m; if (!mats.includes(c)) mats.push(c); return c; }); o.material = Array.isArray(o.material) ? ms : ms[0]; });
        const r = Math.max(6, Math.min(26, ((items[e.idx] || {}).r || 11) * 1.1)), sh = new T.Mesh(track(new T.CircleGeometry(r, 40)), track(new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false })));
        sh.rotation.x = -Math.PI / 2; sh.visible = false; sh.renderOrder = 3; G.zones.add(sh); FLYU.push({ e, mats, op: [], sh, r }); }); }
    // 돌진 자국(dash): 단계 · 유닛마다 띠 하나 (지나간 길을 따라 늘어났다가 옅어짐)
    STEPS.forEach(x => { if (x.dashE) x.dashE.forEach((D0, e) => (D0.legs || [D0]).forEach(D => { const w = D.w || Math.max(8, Math.min(28, ((items[e.idx] || {}).r || 11) * 1.5));
      const m = new T.Mesh(track(new T.PlaneGeometry(1, 1).translate(0, 0.5, 0)), track(new T.MeshBasicMaterial({ color: D.c, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })));
      m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2; m.rotation.y = Math.atan2(D.B[0] - D.A[0], D.B[1] - D.A[1]); m.scale.set(w, 1, 1); m.visible = false; m.renderOrder = 3; G.zones.add(m); D.trail = m; })); });
    // 순간이동(tp · blink): 옛 자리 · 새 자리에 빛기둥 + 바닥 고리 (단계 · 유닛마다 한 벌)
    STEPS.forEach(x => { if (x.tpE) x.tpE.forEach((P0, e) => { const r = P0.r || Math.max(6, Math.min(24, ((items[e.idx] || {}).r || 11) * 0.9)), col = resolveColor(P0.c).hex;
      P0.fx = [0, 1].map(() => { const g = new T.Group(), AB = op => track(new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
        const col1 = new T.Mesh(track(P0.r ? new T.CylinderGeometry(r * 0.7, r, 52, 20, 1, true).translate(0, 26, 0) : new T.CylinderGeometry(r * 0.7, r, 90, 28, 1, true).translate(0, 45, 0)), AB(0.5)), ring = new T.Mesh(track(new T.RingGeometry(r * 0.8, r * 1.15, 48)), AB(0.8));
        ring.rotation.x = -Math.PI / 2; ring.position.y = 0.6; g.add(col1, ring); g.userData.parts = [col1, ring]; g.visible = false; g.renderOrder = 6; G.zones.add(g); return g; }); }); });
    const airAt = (e, k) => { let s = null; for (let j = 0; j <= Math.min(k, STEPS.length - 1); j++) { const c = STEPS[j] && STEPS[j].flyE && STEPS[j].flyE.get(e); if (c) s = c.m === 'up' ? 'gone' : c.m === 'hover' ? 'hover' : null; } return s; };
    let LAST = STEPS.length - 1, FIRST_SEQ = 2;
    // 항목에 step:N 이 있으면 그 단계(1부터)에서 나타남. 예) 장판이 깔린 뒤 생기는 회오리
    ENT.forEach(e => { const o = items[e.idx]; if (o && o.sq) o.step = o.sq + 2; if (o && o.gq != null && o.gq !== false && +o.gq >= 0) { o.gone = +o.gq + 2; if (+o.gq === 0) e.gq0 = 1; } }); // gq:0 = 배치(· 장판) 단계 끝에 사라짐
    ENT.forEach(e => { if (e.pass) e.pass.forEach(p => { p.at = Math.min(LAST, p.sq + 1); }); }); // 줄 넘겨받기 단계(sq 와 같은 셈)
    ENT.forEach(e => { const o = items[e.idx]; if (o && o.step) { e.at = Math.min(LAST, Math.max(0, o.step - 1)); e.delay = 0; e.span = e.kind === 'zone' ? 0.6 : 1; } });
    ARSW.forEach(d => { d.at = Math.min(LAST, d.sq + 1); });
    PDROP.forEach(d => { d.at = d.sq ? Math.min(LAST, d.sq + 1) : -1; if (d.gq != null && d.gq !== false && +d.gq >= d.sq) d.goneAt = +d.gq + 1; }); // 떨어지는 발판도 sq → 단계 번호(장판 단계 빼기 · 강조 끼우기 때 같이 옮김)
    // 지형(env:1): 물·돌기둥처럼 처음부터 그대로 있음. 등장 애니메이션 없음, 연속 재생 때도 안 사라짐
    ENT.forEach(e => { const o = items[e.idx]; if (o && o.dl != null && !o.env) { e.delay = Math.min(0.9, +o.dl); e.span = Math.max(0.1, Math.min(e.span, 1 - e.delay)); } }); // 개별 등장 지연
    // 장면(seq)이 있는 카드에서 때(sq · gq …)를 안 적은 장판은 처음부터 끝까지 있는 바닥(가장자리 벽 · 지형 무늬 · 앞 카드에서 남은 장판) → 배치부터 보임(빈 「장판」 단계가 안 생김)
    const FLOOR = o => !!(seq && seq.length && o && o.z && !o.sq && o.gq == null && o.dl == null && o.til == null && o.at0 == null);
    ENT.forEach(e => { const o = items[e.idx]; if (o && (o.env || (e.kind === 'zone' && e.at === 1 && FLOOR(o)))) { e.env = true; e.at = -1; e.delay = 0; e.span = 1e-4; } });
    while ((pawnsE[0] || unitsE[0]) && (pawnsE[0] ? pawnsE[0].pos : unitsE[0].upos).length < STEPS.length) extend();
    ENT.forEach(e => { const o = items[e.idx]; if (o && o.gone) e.goneAt = o.gone - 1; });
    // til:0.6 = 그 단계 안에서 60% 때 사라짐(dl 의 반대 · 번쩍 터지고 걷힌 뒤 들어감). gq 가 있으면 gq 단계 안에서, 없으면 나온 단계 안에서
    ENT.forEach(e => { const o = items[e.idx]; if (!o || o.til == null || o.env || e.at < 0) return; e.til = Math.max(0.1, Math.min(1, +o.til || 0.6));
      if (e.goneAt == null || e.goneAt < e.at) e.goneAt = e.at; if (e.goneAt === e.at) e.span = Math.max(0.06, Math.min(e.span, (e.til - e.delay) * 0.5)); });
    /* 단계 하나 빼기 / 끼우기: STEPS 와 단계마다 값을 가진 것(말 위치 pos · 걷는 길 paths, 보스·쫄 위치 upos · 걷는 길 upaths,
     * 물건 등장 at · 사라짐 goneAt, 떨어지는 발판 at)을 한꺼번에 옮김 → 하나라도 빠지면 그 뒤 장면이 한 칸씩 밀려 재생됨.
     * stp 를 주면 idx 자리에 끼움(바로 앞 장면 그대로 복사), 안 주면 idx 단계를 뺌 */
    const spliceStep = (idx, stp) => {
      if (stp) {
        STEPS.splice(idx, 0, stp);
        pawnsE.forEach(e => { e.pos.splice(idx, 0, e.pos[idx - 1]); e.paths.splice(idx, 0, undefined); });
        unitsE.forEach(e => { e.upos.splice(idx, 0, e.upos[idx - 1]); if (e.upaths) e.upaths.splice(idx, 0, undefined); });
        ENT.forEach(e => { if (e.at >= idx) e.at++; if (e.goneAt != null && e.goneAt >= idx) e.goneAt++; if (e.pass) e.pass.forEach(p => { if (p.at >= idx) p.at++; }); });
        ARSW.forEach(d => { if (d.at >= idx) d.at++; });
        PDROP.forEach(d => { if (d.at >= idx) d.at++; if (d.goneAt != null && d.goneAt >= idx) d.goneAt++; });
      } else {
        STEPS.splice(idx, 1);
        pawnsE.forEach(e => { e.pos.splice(idx, 1); e.paths.splice(idx, 1); });
        unitsE.forEach(e => { e.upos.splice(idx, 1); if (e.upaths) e.upaths.splice(idx, 1); });
        ENT.forEach(e => { if (e.at > idx) e.at--; if (e.goneAt != null && e.goneAt >= idx) e.goneAt = e.gq0 && e.goneAt === idx ? idx - 1 : Math.max(idx, e.goneAt - 1); if (e.pass) e.pass.forEach(p => { if (p.at > idx) p.at--; }); });
        ARSW.forEach(d => { if (d.at > idx) d.at--; });
        PDROP.forEach(d => { if (d.at > idx) d.at--; if (d.goneAt != null && d.goneAt > idx) d.goneAt--; });
      }
    };
    // 직접 짠 동선(seq)에서 '장판' 단계에 나오는 게 없으면 그 단계를 빼서 동작이 끊기지 않게
    if (seq && seq.length && !ENT.some(e => e.at === 1)) {
      spliceStep(1); FIRST_SEQ = 1;
      STEPS.forEach((x, k) => { if (/^\d+$/.test(x.name)) x.name = String(k + 1); });
      LAST = STEPS.length - 1;
    }

    /* 원칙: 공략 순서의 모든 줄에는 자기 장면이 있음.
     * 같은 장면(같은 배치)에 줄이 여럿 걸리면, 두 번째 줄부터는 그 장면을 복사한 「강조 장면」을 끼워 넣고
     * 그 줄이 말하는 것(롤 · 보스/쫄 · 징 · 글자)을 빛나는 고리와 말풍선으로 짚어 줌 */
    const LINES0 = meta ? (meta.c.steps || []) : (OPTS.steps || []);
    const baseLine = i => {
      const sqm = meta && meta.c.seqMap; if (sqm && sqm[i] != null) return Math.min(LAST, Math.max(0, FIRST_SEQ + sqm[i] - 1));
      const m = meta && meta.c.stepMap; if (m && m[i] != null) return Math.min(LAST, Math.max(0, m[i] - 1));
      return LINES0.length > 1 ? Math.round(i * LAST / (LINES0.length - 1)) : LAST;
    };
    const LINEMAP = [];
    if (LINES0.length) {
      const grp = new Map(); LINES0.forEach((_, i) => { const b = baseLine(i); if (!grp.has(b)) grp.set(b, []); grp.get(b).push(i); });
      const insertAt = (idx, line) => spliceStep(idx, { name: '강조', cap: strip(htmlText(String(LINES0[line] || ''))).replace(/^\[[^\]]*\]\s*/, ''), dur: 1.6, emph: line });
      let off = 0;
      for (let st = 0; st <= LAST; st++) {
        const ls = grp.get(st); if (!ls) continue;
        const b = st + off; LINEMAP[ls[0]] = b;
        for (let j = 1; j < ls.length; j++) { insertAt(b + j, ls[j]); LINEMAP[ls[j]] = b + j; }
        off += ls.length - 1;
      }
      if (off) { LAST = STEPS.length - 1; STEPS.forEach((x, k) => { if (/^\d+$/.test(x.name)) x.name = String(k + 1); }); }
      // 강조 대상: 줄 글에서 롤 · 보스/쫄 이름 · 징 · 그림 속 글자 찾기
      const ROLEW = { '탱커': ['T1', 'T2'], '힐러': ['H1', 'H2'], '근딜': ['D1', 'D2'], '원딜': ['D3', 'D4'], '딜러': ['D1', 'D2', 'D3', 'D4'], 'MT': ['T1'], 'ST': ['T2'] };
      // 화면이 하나도 안 바뀌는 장면(이동·보스 이동·시전·새로 생기거나 사라지는 것 없음)도 그 줄을 강조로 보여 줌
      const moved = (a, b) => a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.5;
      const changed = k => !!(STEPS[k].cast || STEPS[k].flyE || STEPS[k].kbP || STEPS[k].boltS || STEPS[k].dashE || STEPS[k].tpE || STEPS[k].hitsS || STEPS[k].downE || STEPS[k].upE || STEPS[k].eatE || STEPS[k].formE || STEPS[k].domeS || STEPS[k].brkS || STEPS[k].rideE || STEPS[k].beamS || STEPS[k].partE || STEPS[k].coilS || STEPS[k].pfE || STEPS[k].rcE || STEPS[k].szE || STEPS[k].spinE || STEPS[k].poseE || STEPS[k].idleE || STEPS[k].flE || STEPS[k].tossS || STEPS[k].hideE || STEPS[k].dimE || STEPS[k].pformE || (STEPS[k].formE && [...STEPS[k].formE.values()].some(F => F.lb != null)) || pawnsE.some(e => moved(e.pos[k], e.pos[k - 1]) || e.paths[k]) || unitsE.some(e => moved(e.upos[k], e.upos[k - 1])) || ENT.some(e => e.at === k || e.goneAt === k || (e.pass && e.pass.some(p => p.at === k))));
      for (let k = 1; k <= LAST; k++) if (STEPS[k].emph == null && !changed(k)) { const li = LINEMAP.indexOf(k); if (li >= 0) STEPS[k].emph = li; }
      STEPS.forEach((x, k) => {
        const li = x.emph != null ? x.emph : null; if (li == null) return;
        const t = htmlText(String(LINES0[li] || '')), roles = new Set(), units = [];
        (t.match(/\b[THD][1-4]\b/g) || []).forEach(r => roles.add(r));
        Object.entries(ROLEW).forEach(([w, rs]) => { if (t.includes(w)) rs.forEach(r => roles.add(r)); });
        unitsE.forEach(e => { const o = items[e.idx]; const n = o && (o.b != null ? strip(String(o.b)).replace(/#\d+$/, '') : ''); if (n && n.length >= 2 && t.includes(n)) units.push(e); });
        ENT.forEach(e => { const o = items[e.idx]; if (e.kind !== 'unit' && o && o.t && strip(o.t).length >= 2 && t.includes(strip(o.t).slice(0, 6))) units.push(e); });
        x.hi = { roles: [...roles].filter(r => pawnsE.some(p => p.role === r)), units };
      });
    }
    /* 머리 위 징 · 땅에 박히는 물건 (원칙 1: 글에 나오면 3D에도 나옴)
     *  - 줄 글에 「징 · 표식 · 대상 · 디버프 · 머리 위 · 걸림 · 갇힘」과 롤 이름(T1~D4)이 같이 나오면 그 장면에서 그 롤 머리 위에 보석
     *  - seq 에 mk:['D3','H2'] 로 직접 적어도 됨
     *  - 중간에 생기는 물건: 「솟음」이면 땅에서 솟아오르고, 「박힘 · 떨어짐 · 낙하 · 폭탄 · 바위 · 운석」이면 하늘에서 떨어져 쿵 박힘 (항목에 fx:'drop'|'rise' 로 직접도 가능) */
    { const MKW = /징|표식|대상|디버프|머리 위|걸림|걸린|갇힘|갇혀|붙음|붙은|찍힘|찍힌/;
      const lineOf = k => { const li = LINEMAP.length ? LINEMAP.indexOf(k) : -1; return li >= 0 ? htmlText(String(LINES0[li] || '')) : String(STEPS[k] && STEPS[k].cap || ''); };
      STEPS.forEach((x, k) => { if (x.mk) return; const t = lineOf(k); if (!MKW.test(t)) return;
        const rs = [...new Set(t.match(/\b[THD][1-4]\b/g) || [])].filter(r => pawnsE.some(p => p.role === r)); if (rs.length && rs.length < 8) x.mk = rs; });
      // 징 색: 줄 글에 적힌 색(빨강 표식 → 빨간 보석). 없으면 보라
      const MKC = [[/빨강|빨간|붉은/, '#e5394b'], [/파랑|파란|푸른/, '#2f6fe4'], [/초록|녹색/, '#2e9e55'], [/노랑|노란/, '#f5c542'], [/주황/, '#ff8a3d'], [/분홍/, '#ff6fb5'], [/하늘/, '#5ac8fa'], [/보라/, '#a24bff']];
      STEPS.forEach((x, k) => { if (!x.mk || x.mkc) return; const t = lineOf(k); const c = MKC.find(([re]) => re.test(t)); x.mkc = c ? c[1] : '#c13cff'; });
      ENT.forEach(e => { if (e.kind !== 'unit' || e.carry || !(e.at > 0)) return; const o = items[e.idx] || {};
        if (o.fx) { e.fx = o.fx; return; } if (STEPS[e.at] && STEPS[e.at].flyE && STEPS[e.at].flyE.has(e)) return; // 등장 단계에 fly 가 있으면 날기 연출만
        const t = lineOf(e.at) + ' ' + strip(String(o.b || ''));
        e.fx = /솟/.test(t) ? 'rise' : /박|떨어|낙하|폭탄|바위|운석|말뚝/.test(t) ? 'drop' : null; }); }
    // 보스 · 쫄이 뛰어올라 다른 자리에 내려찍는 장면 (리플레이처럼): 그 줄이나 시전 이름에 강하 · 점프 · 도약 · 뛰어 · 내려찍 · 착지가 있으면 포물선으로 날아가서 쿵
    { const JW = /강하|점프|도약|뛰어|내려찍|착지|날아올|뛰어내/, lineOf = k => { const li = LINEMAP.length ? LINEMAP.indexOf(k) : -1; return li >= 0 ? htmlText(String(LINES0[li] || '')) : String(STEPS[k] && STEPS[k].cap || ''); };
      unitsE.forEach(e => { e.jumps = new Set(); for (let k = 1; k < STEPS.length; k++) { const a = e.upos[k - 1], b = e.upos[k]; if (!a || !b || Math.hypot(a[0] - b[0], a[1] - b[1]) < 3) continue; if (STEPS[k].flyE && STEPS[k].flyE.has(e)) continue; // fly 로 직접 준 단계는 아래 날기 연출이 맡음
        if (STEPS[k].dashE && STEPS[k].dashE.has(e)) continue; // 돌진(dash)도 따로 그림
        if (STEPS[k].tpE && STEPS[k].tpE.has(e)) continue; // 순간이동(tp)도 따로 그림
        const cn = (STEPS[k].cast && STEPS[k].cast.name) || '', M = window.JAM_MECH, fk = cn && M && M.fallKind ? M.fallKind(setKeyNow(), cn) : '', t = lineOf(k) + ' ' + cn; if (JW.test(t) || fk === 'leap' || fk === 'dive') e.jumps.add(k); } });
      // 점프 기술인데 공략에 이동이 없으면(대지 붕괴 · 공중 도약 · 슈퍼 점프 …): 시전자가 제자리에서 높이 뛰었다 쿵
      { const M = window.JAM_MECH; if (M && M.fallKind) for (let k = 0; k < STEPS.length; k++) { const c = STEPS[k] && STEPS[k].cast; if (!c || !c.name) continue; const fk = M.fallKind(setKeyNow(), c.name); if (fk !== 'leap' && fk !== 'dive') continue; if (STEPS[k].flyE || STEPS[k].dashE || STEPS[k].tpE) continue;
          if (unitsE.some(e => e.jumps && (e.jumps.has(k) || e.jumps.has(k + 1)))) continue;
          const nm = String(c.boss || (() => { try { const st = (window.JamNotes.sets || []).find(x => x.key === setKeyNow()); return (st && st.raid) || ''; } catch (er) { return ''; } })()).replace(/#\d+$/, ''), nmOf = e => strip(String((items[e.idx] || {}).b || '')).replace(/#\d+$/, '');
          const u = unitsE.find(e => nm && nmOf(e) === nm) || unitsE.find(e => (items[e.idx] || {}).b && ((items[e.idx] || {}).r || 11) >= 9); if (u) { (u.hops = u.hops || new Set()).add(k); continue; }
          // 공략에 보스 말이 없으면: 그 단계 착지 장판(원) 위로 시전자 모형이 하늘에서 쿵 내려앉음
          const z = ENT.find(e => e.kind === 'zone' && Math.abs(e.at - k) <= 1 && (items[e.idx] || {}).z === 'c' && !['safe', 'buf'].includes((items[e.idx] || {}).k) && !e.land);
          if (z && window.JamMD && nm) { const o = items[z.idx], r = Math.max(8, Math.min(14, (o.r || 10) * 0.5)), md = JamMD.build(T, nm, r, BC[nm] || '#8a5a6a', at(o)); if (md) { const g = new T.Group(); md.g.traverse(x => { if (x.geometry) track(x.geometry); if (x.material) { const ms = [].concat(x.material).map(m => { const q = m.clone(); q.transparent = true; return track(q); }); x.material = Array.isArray(x.material) ? ms : ms[0]; } }); g.add(md.g); g.visible = false; G.zones.add(g); z.land = { g, r: o.r || 10 }; } } } } }

    // 하늘에서 떨어지는 공격(운석 낙하 · 별조각 · 메가플레어 · 강하 …): 원형 장판이 깔리기 직전에 불붙은 바위가 떨어지고 → 섬광 · 충격파 · 파편 · 패인 자국 · 흔들림 (리플레이와 같은 방식)
    { const FW = /운석|낙하|메테오|유성|별조각|혜성|플레어|강하|낙석|천지붕괴|meteor|comet|flare|dive|plummet/i, FIRE = /플레어|화염|불|태양|flare|fire/i;
      const lineOf2 = k => { const li = LINEMAP.length ? LINEMAP.indexOf(k) : -1; return li >= 0 ? htmlText(String(LINES0[li] || '')) : String(STEPS[k] && STEPS[k].cap || ''); };
      ENT.forEach(e => { if (e.kind !== 'zone') return; const o = items[e.idx] || {}; if (o.z !== 'c' || o.fall === 0 || o.grow) return;
        const cnA = k => STEPS[k] && STEPS[k].cast && STEPS[k].cast.name, cn = cnA(e.at) || cnA(e.at + 1) || cnA(e.at - 1), t = o.fall ? 'x운석' : cn ? cn + ' ' + String(o.t || o.lb || '') : lineOf2(e.at), M0 = window.JAM_MECH, FK0 = !o.fall && cn && M0 && M0.fallKind ? M0.fallKind(setKeyNow(), cn) : ''; if (!FW.test(t) && FK0 !== 'sky' && FK0 !== 'swoop') return;
        // 다시보기와 같은 분류표(mech-rules.js): 전체 공격·바닥 장판·직접 뛰어 찍는 기술은 하늘에서 물체를 떨어뜨리지 않음 · 물체 모양(돌·불·얼음·결정·별·초코)도 같게
        const M = window.JAM_MECH, ZN = setKeyNow(); const FK = !o.fall && cn && M && M.fallKind ? M.fallKind(ZN, cn) : ''; if (/^(none|ground|leap|dive)$/.test(FK)) return; // dive(달라가브 강하)는 공략 3D에선 보스 모형이 직접 내려꽂힘
        // 날아와 꽂히는 새(유성 폭풍 등) · 하늘에서 수직으로 꽂히는 용(달라가브 강하): 다시보기와 같은 연출
        if (FK === 'swoop' || FK === 'dive') { const dv = FK === 'dive', bs = Math.max(5, Math.min(14, (o.r || 10) * 0.4)) * (dv ? 2.2 : 1), grp = new T.Group(), col = dv ? 0x9b1b30 : 0x8a5cf0, emi = dv ? 0x4a0010 : 0x5a2fd0;
          const mat = track(new T.MeshStandardMaterial({ color: col, emissive: emi, emissiveIntensity: 0.6, roughness: 0.6, flatShading: true, side: T.DoubleSide }));
          const body = new T.Mesh(track(new T.ConeGeometry(bs * 0.32, bs * 1.6, 8)), mat); body.rotation.x = Math.PI / 2; grp.add(body);
          const wg = track(new T.BufferGeometry()); wg.setAttribute('position', new T.Float32BufferAttribute([0, 0, bs * 0.5, bs * 1.6, 0, -bs * 0.2, 0, 0, -bs * 0.5], 3)); wg.computeVertexNormals();
          const wl = new T.Mesh(wg, mat), wr = new T.Mesh(wg, mat); wr.scale.x = -1; grp.add(wl, wr);
          const beak = new T.Mesh(track(new T.ConeGeometry(bs * 0.12, bs * 0.4, 6)), track(new T.MeshStandardMaterial({ color: 0xffc23f, emissive: 0x804000 }))); beak.rotation.x = Math.PI / 2; beak.position.z = bs * 0.95; grp.add(beak);
          grp.visible = false; G.zones.add(grp);
          const shadow = new T.Mesh(track(new T.CircleGeometry(bs * (dv ? 1 : 0.8), 40)), track(new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false })));
          shadow.rotation.x = -Math.PI / 2; shadow.visible = false; G.zones.add(shadow);
          e.fall = { grp, shadow, sz: bs, mode: FK, wl, wr, r: o.r || 10 }; return; }
        const LK = M && M.fallLook ? M.fallLook(ZN, o.fall ? '운석' : cn || t) : null;
        const fire = LK ? LK.k === 'fire' : FIRE.test(t), ice = LK ? LK.k === 'ice' : !fire && window.JamEL && JamEL.EL(t) === 'ice', sz = Math.max(5, Math.min(16, (o.r || 10) * 0.45)), grp = new T.Group();
        const rock = new T.Mesh(track(new T.IcosahedronGeometry(sz, 1)), track(new T.MeshStandardMaterial({ color: LK ? LK.body : fire ? 0xffb347 : ice ? 0xd8f6ff : 0x6b4a36, emissive: LK ? LK.glow : fire ? 0xff5a00 : ice ? 0x2a8fc8 : 0xff6a1a, emissiveIntensity: fire ? 1.4 : 0.8, roughness: 0.9, flatShading: true })));
        const trail = new T.Mesh(track(new T.ConeGeometry(sz * 0.95, sz * 5, 16, 1, true)), track(new T.MeshBasicMaterial({ color: LK ? LK.trail : ice ? 0x9fe6ff : 0xffa040, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })));
        trail.position.set(sz * 0.6, sz * 2.6, -sz * 0.2); trail.rotation.z = -0.22; grp.add(rock, trail); grp.visible = false; G.zones.add(grp);
        const shadow = new T.Mesh(track(new T.CircleGeometry(sz * 1.4, 40)), track(new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false })));
        shadow.rotation.x = -Math.PI / 2; shadow.visible = false; G.zones.add(shadow);
        e.fall = { grp, shadow, sz, fire, ice, r: o.r || 10 }; }); }
    // 속성 효과(불기둥·얼음 가시·회오리·낙뢰·물기둥·바위): 원형 '피할 장판'이 다 퍼지는 순간 한 번 터짐 — 리플레이와 같은 elfx.js
    { const lineOf3 = k => { const li = LINEMAP.length ? LINEMAP.indexOf(k) : -1; return li >= 0 ? htmlText(String(LINES0[li] || '')) : String(STEPS[k] && STEPS[k].cap || ''); };
      if (window.JamEL) ENT.forEach(e => { if (e.kind !== 'zone' || e.fall) return; const o = items[e.idx] || {}; if ((o.z !== 'c' && o.z !== 'band') || (o.k && o.k !== 'bad') || o.el === 0 || o.grow || o.sweep || o.aim || o.rot || o.chase || o.path) return;
        const cn = STEPS[e.at] && STEPS[e.at].cast && STEPS[e.at].cast.name, el = o.el || JamEL.EL(String(o.t || o.lb || '') + ' ' + (cn || '')) || (cn ? null : JamEL.EL(lineOf3(e.at)));
        if (!el) return; e.elx = { el, r: o.r || 10 };
        // 돌진(띠): 지나간 자리를 따라 불길 · 물보라 … 여러 군데서
        if (o.z === 'band') { const A = xy(o.a), Bp = xy(o.b), n = Math.max(3, Math.min(8, Math.round(Math.hypot(Bp[0] - A[0], Bp[1] - A[1]) / 22))); e.elx.r = Math.max(4, (o.w || 12) * 0.38);
          e.elx.pts = Array.from({ length: n }, (_, j) => { const f = (j + 0.5) / n; return [A[0] + (Bp[0] - A[0]) * f, A[1] + (Bp[1] - A[1]) * f, j * 70]; }); }
        // 필드를 거의 덮는 큰 원(광휘의 불기둥 등): 한 기둥 대신 필드 곳곳에서 솟음 · 안전 자리는 비움
        else if ((o.r || 0) >= 50) { const [cx, cz] = at(o), R = o.r, safe = items.filter(q => q && q.z === 'c' && q.k === 'safe').map(q => { const [x, z] = at(q); return [x, z, (q.r || 10) + 9]; }), pts = [];
          for (let ring = 0; ring < 4; ring++) { const rr = R * (0.12 + ring * 0.26), m = ring ? 5 + ring * 3 : 1; for (let j = 0; j < m; j++) { const a2 = j / m * Math.PI * 2 + ring * 0.7, x = cx + Math.cos(a2) * rr, z = cz + Math.sin(a2) * rr;
            if (!safe.some(q => Math.hypot(x - q[0], z - q[1]) < q[2])) pts.push([x, z, (ring * 90 + j * 37) % 420]); } }
          e.elx.pts = pts; e.elx.r = Math.min(14, R * 0.13); } }); }
    // 돌진(고속 돌진 · 진홍 회오리 · 분신 돌진 …): 띠 장판이 다 깔리면 시전자 모형(반투명 잔상)이 띠를 따라 한 번에 내달림 — 다시보기와 같은 분류표(mech-rules.js의 'charge')
    { ENT.forEach(e => { if (e.kind !== 'zone') return; const o = items[e.idx] || {}; if (o.z !== 'band' || (o.k && o.k !== 'bad') || o.rush === 0 || o.sweep || o.aim || o.rot || o.chase || o.path || !window.JamMD) return;
        const M = window.JAM_MECH, cA = k => STEPS[k] && STEPS[k].cast, c = cA(e.at) || cA(e.at + 1) || cA(e.at - 1) || cA(e.at - 2) || cA(e.at - 3); if (!c || !c.name || !M || !M.fallKind) return;
        if (!o.rush && M.fallKind(setKeyNow(), c.name) !== 'charge') return;
        if (STEPS.some((x, k) => x.dashE && Math.abs(k - e.at) <= 2)) return; // 돌진(dash)으로 진짜 유닛이 달리면 잔상은 안 띄움
        const who = (M.chargeOf && M.chargeOf(setKeyNow(), c.name)) || {}, nm = String(who.who || c.boss || '').replace(/#\d+$/, ''), A = xy(o.a), Bp = xy(o.b);
        { const dx = Bp[0] - A[0], dy = Bp[1] - A[1], L0 = Math.hypot(dx, dy) || 1; // 공략에 이미 보스·분신 말이 그 줄을 따라 움직이면 잔상은 안 띄움(겹침 방지)
          if (unitsE.some(u => u.upos && [e.at, e.at + 1, e.at + 2].some(k => { const p = u.upos[k - 1], q = u.upos[k]; if (!p || !q) return false; const mx = q[0] - p[0], my = q[1] - p[1], m = Math.hypot(mx, my); return m > L0 * 0.45 && Math.abs(mx * dx + my * dy) / (m * L0) > 0.8; }))) return; }
        const r = Math.max(7, Math.min(14, (o.w || 12) * 0.45)), md = (nm ? JamMD.build(T, nm, r, BC[nm] || '#8a5a6a', A) : null) || (() => { const g = new T.Group(), bm = new T.MeshStandardMaterial({ color: 0xb0283a, roughness: 0.6 }), b = new T.Mesh(new T.CylinderGeometry(r * 0.55, r * 0.85, 24, 12), bm), h = new T.Mesh(new T.SphereGeometry(r * 0.6, 18, 12), bm); b.position.y = 12; h.position.y = 24 + r * 0.5; g.add(b, h); return { g, anims: [] }; })(); // 모형이 없으면 기본 몸통 잔상
        const grp = new T.Group(); md.g.traverse(x => { if (x.geometry) track(x.geometry); if (x.material) { const ms = [].concat(x.material).map(m => { const q = m.clone(); q.transparent = true; q.opacity = who.clone ? 0.5 : 0.85; q.depthWrite = false; if (q.emissive) { q.emissive.setHex(0xff4a2a); q.emissiveIntensity = 0.35; } return track(q); }); x.material = Array.isArray(x.material) ? ms : ms[0]; } });
        grp.add(md.g); grp.visible = false; G.zones.add(grp);
        const L = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]) || 1, st = new T.Mesh(track(new T.PlaneGeometry(r * 1.4, 1).translate(0, 0.5, 0)), track(new T.MeshBasicMaterial({ color: 0xffc27a, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })));
        st.rotation.order = 'YXZ'; st.rotation.x = -Math.PI / 2; st.rotation.y = Math.atan2(Bp[0] - A[0], Bp[1] - A[1]); st.visible = false; G.zones.add(st);
        e.rush = { grp, st, A, B: Bp, L, r, anims: md.anims || [], fly: !!who.fly }; }); }
    function rushGo(R) { if (REDUCED || R.go) return; R.go = 1; const t0 = performance.now(), yaw = Math.atan2(R.B[0] - R.A[0], R.B[1] - R.A[1]); R.grp.rotation.y = yaw; R.grp.visible = R.st.visible = true; let dust = 0;
      const f = () => { const ms = performance.now() - t0, k = clamp01(ms / 650), w = k * k * (3 - 2 * k), x = R.A[0] + (R.B[0] - R.A[0]) * w, z = R.A[1] + (R.B[1] - R.A[1]) * w, y = heightAt(x, z);
        R.grp.position.set(x, y + (R.fly ? 16 + Math.sin(ms / 120) * 2 : Math.abs(Math.sin(ms / 45)) * 1.2), z); R.grp.rotation.x = 0.18 * Math.sin(Math.PI * k); R.anims.forEach(a => { try { a(ms / 1000); } catch (er) {} });
        const tail = Math.max(1, R.L * w); R.st.scale.set(1, tail, 1); R.st.position.set(x, y + 0.6, z); R.st.material.opacity = ms < 650 ? 0.55 : 0.55 * (1 - (ms - 650) / 400);
        if (w * 4 > dust + 1 && dust < 4) { dust++; thud(x, z); }
        if (ms > 650) R.grp.traverse(m => { if (m.material && !Array.isArray(m.material)) m.material.opacity = Math.max(0, m.material.opacity - 0.05); });
        if (ms >= 1050) { R.grp.visible = R.st.visible = false; R.grp.traverse(m => { if (m.material && !Array.isArray(m.material) && m.userData.op0 != null) m.material.opacity = m.userData.op0; }); thud(R.B[0], R.B[1], 1); return; }
        requestAnimationFrame(f); }; R.grp.traverse(m => { if (m.material && !Array.isArray(m.material)) { if (m.userData.op0 == null) m.userData.op0 = m.material.opacity; m.material.opacity = m.userData.op0; } }); requestAnimationFrame(f); }
    // 충격: 섬광 기둥 + 충격파(thud) + 파편 + 패인 자국
    function boom(x, z, r, fire) { if (REDUCED) return; thud(x, z, 1); const t0 = performance.now(), objs = [];
      const fl = new T.Mesh(new T.CylinderGeometry(r * 0.25, r, r * 2.2, 40, 1, true).translate(0, r * 1.1, 0), new T.MeshBasicMaterial({ color: fire ? 0xffd27a : 0xffb070, transparent: true, opacity: 0.9, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); fl.position.set(x, 0.5, z); scene.add(fl); objs.push(fl);
      const cr = new T.Mesh(new T.CircleGeometry(Math.max(4, r * 0.55), 40), new T.MeshBasicMaterial({ color: 0x1a1210, transparent: true, opacity: 0.75, depthWrite: false })); cr.rotation.x = -Math.PI / 2; cr.position.set(x, 0.45, z); scene.add(cr); objs.push(cr);
      const deb = []; for (let k = 0; k < 12; k++) { const m = new T.Mesh(new T.DodecahedronGeometry(Math.max(1.2, r * 0.07), 0), new T.MeshStandardMaterial({ color: fire ? 0xffa040 : 0x7a5a42, roughness: 1, flatShading: true })); m.position.set(x, 1, z); scene.add(m); objs.push(m); deb.push([m, k / 12 * Math.PI * 2 + (k % 3) * 0.4, 25 + (k * 7 % 5) * 8, 35 + (k * 5 % 4) * 10]); }
      const f = () => { const ms = performance.now() - t0, k = ms / 1300; if (k >= 1) { objs.forEach(m => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); return; }
        fl.visible = ms < 420; fl.material.opacity = 0.9 * (1 - ms / 420); fl.scale.set(0.5 + ms / 500, 1 - ms / 600, 0.5 + ms / 500);
        cr.material.opacity = 0.75 * Math.min(1, (1300 - ms) / 400);
        const tt = ms / 1000; deb.forEach(([m, a, sp, vy]) => { const y = vy * tt - 90 * tt * tt; m.visible = y > -1; const d0 = r * 0.25 + sp * tt; m.position.set(x + Math.sin(a) * d0, Math.max(0.6, y), z + Math.cos(a) * d0); m.rotation.set(tt * 9 + a, tt * 7, a); });
        requestAnimationFrame(f); }; requestAnimationFrame(f); }

    const easeO = t => 1 - Math.pow(1 - t, 3);
    const easeIO = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const backO = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
    function alongPath(path, u) {
      if (path.length < 2) return path[0];
      const seg = []; let tot = 0;
      for (let k = 1; k < path.length; k++) { const l = Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]); seg.push(l); tot += l; }
      let d = u * tot;
      for (let k = 0; k < seg.length; k++) {
        if (d <= seg[k] || k === seg.length - 1) { const f = seg[k] ? Math.min(1, d / seg[k]) : 1; return [path[k][0] + (path[k + 1][0] - path[k][0]) * f, path[k][1] + (path[k + 1][1] - path[k][1]) * f]; }
        d -= seg[k];
      }
    }
    // 걷는 때 · 모양(ptE): t0~t1 사이에만 움직임 · slide = 고른 빠르기(빙판) · split = 앞 n 구간은 시전 전(~0.4) · 나머지는 시전 뒤(0.55~)
    //   돌려주는 s = 길 전체에서 지금 몇 %까지 왔나(뛰어넘기 높이 계산용)
    function ptMove(e, i, PT, u) { const uu = u == null ? 1 : u, P = e.paths[i] || [e.pos[i - 1], e.pos[i]], ez = k => PT.slide ? k : easeIO(k), win = (a, b) => clamp01((uu - a) / Math.max(0.05, b - a));
      const lenOf = Q => { let t = 0; for (let k = 1; k < Q.length; k++) t += Math.hypot(Q[k][0] - Q[k - 1][0], Q[k][1] - Q[k - 1][1]); return t; };
      if (PT.split && P.length > PT.split + 1) { const A = P.slice(0, PT.split + 1), B = P.slice(PT.split), la = lenOf(A), lb = lenOf(B), tot = la + lb || 1;
        const m1 = Math.max(PT.t0 + 0.05, 0.4), m2 = Math.min(Math.max(0.55, m1 + 0.05), PT.t1 - 0.05);
        if (uu < m2) { const k = ez(win(PT.t0, m1)); return { q: alongPath(A, k), s: k * la / tot }; }
        const k = ez(win(m2, PT.t1)); return { q: alongPath(B, k), s: (la + k * lb) / tot }; }
      const k = ez(win(PT.t0, PT.t1)); return { q: alongPath(P, k), s: k }; }
    let KBRING = null; // 넉백 시작점에서 퍼지는 고리(하나를 다시 씀)
    const KBARR = [], KBSH = {}, MISS = ENT.filter(e => e.missile); // 넉백 화살표 · 넉백 방지 방패 · 날아가는 미사일 (17-d P4)
    // 번개 · 빛기둥(bolt): 단계 안 시간 u 로만 정해짐 → 느린 재생 · 뒤로 가기 · 다시 보기에도 같은 모습. 물체는 모아 두고 다시 씀
    const BOLTP = [], BOLT_H = 150;
    function boltObj(k) { if (BOLTP[k]) return BOLTP[k];
      const g = new T.Group(), add = m => { m.renderOrder = 30; g.add(m); return m; }, AB = (c, op) => track(new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
      // 갈지자 번개 줄기(굵은 빛 + 가는 흰 심) · 늘 같은 모양이 되게 k 로 흔듦
      const pts = []; for (let j = 0; j <= 9; j++) { const y = BOLT_H * (1 - j / 9), s = j === 0 || j === 9 ? 0 : 1; pts.push(V(Math.sin(k * 2.3 + j * 1.7) * 5 * s, y, Math.cos(k * 1.1 + j * 2.9) * 5 * s)); }
      const path = new T.CurvePath(); for (let j = 1; j < pts.length; j++) path.add(new T.LineCurve3(pts[j - 1], pts[j]));
      const glow = add(new T.Mesh(track(new T.TubeGeometry(path, 54, 2.4, 6, false)), AB('#ffe066', 0.5))), core = add(new T.Mesh(track(new T.TubeGeometry(path, 54, 0.75, 5, false)), AB('#ffffff', 1)));
      const beamG = track(new T.CylinderGeometry(1, 1, BOLT_H, 28, 1, true)); beamG.translate(0, BOLT_H / 2, 0); const beam = add(new T.Mesh(beamG, AB('#fff1a8', 0.8)));
      const flash = add(new T.Mesh(track(new T.CircleGeometry(1, 40)), AB('#ffe066', 0.8))); flash.rotation.x = -Math.PI / 2; flash.position.y = 0.6;
      const ring = add(new T.Mesh(track(new T.RingGeometry(0.82, 1, 56)), AB('#ffe066', 0.9))); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.7;
      g.visible = false; ROOT.add(g); return (BOLTP[k] = { g, glow, core, beam, flash, ring }); }
    function drawBolts(i, u) {
      const B = i > 0 && STEPS[i] && STEPS[i].boltS, uu = u == null ? 1 : u; let n = 0, fl = 0;
      // 화면 전체 살짝 번쩍(flash: 세기 0~0.3 · false = 끔): 칠 때마다 짧게 밝아졌다 바로 잦아듦 · 움직임 줄이기 설정이면 안 함
      if (B && B.fl && !REDUCED) B.groups.forEach((_, gk) => { const p = (uu - (B.t + gk * B.gap)) / B.len; if (p >= 0 && p < 0.35) fl = Math.max(fl, p < 0.05 ? p / 0.05 : 1 - (p - 0.05) / 0.3); });
      { let el = stage && stage.querySelector('.a3d-boltfl'); if (!el && fl > 0 && stage) { el = document.createElement('i'); el.className = 'a3d-boltfl'; stage.appendChild(el); } if (el) el.style.opacity = fl > 0 ? (B.fl * fl).toFixed(3) : '0'; }
      if (B) B.groups.forEach((grp, gk) => { const p = (uu - (B.t + gk * B.gap)) / B.len; if (p < 0 || p >= 1) return;
        grp.forEach(tgt => { let x, z; if (typeof tgt === 'string') { const g = pawns[tgt] ? pawns[tgt].g : (unitBy(tgt) || {}).g; if (!g || !g.visible) return; x = g.position.x; z = g.position.z; } else { const q = ptOf(tgt); if (!q) return; [x, z] = q; }
          const O = boltObj(n++), c = B.c, r = B.r; O.g.visible = true; O.g.position.set(x, heightAt(x, z), z); O.g.rotation.y = gk * 1.3;
          [O.glow, O.flash, O.ring, O.beam].forEach(m => m.material.color.set(c));
          const isB = B.kind === 'bolt'; O.glow.visible = O.core.visible = isB && (p < 0.12 || (p > 0.2 && p < 0.5)); O.beam.visible = !isB;
          if (isB) { O.glow.material.opacity = 0.55 * (1 - p); O.core.material.opacity = 1 - p * 0.6; }
          else { const d = clamp01(p / 0.18), k = clamp01((p - 0.18) / 0.82); O.beam.scale.set(r * (1 - 0.65 * k), d, r * (1 - 0.65 * k)); O.beam.position.y = BOLT_H * (1 - d); O.beam.material.opacity = 0.8 * (1 - k); }
          O.flash.scale.setScalar(r * 1.7 * (1 + p * 0.6)); O.flash.material.opacity = 0.85 * (1 - p) * (p < 0.05 ? p / 0.05 : 1);
          O.ring.scale.setScalar(3 + p * r * 3.2); O.ring.material.opacity = 0.9 * (1 - p); }); });
      for (let k = n; k < BOLTP.length; k++) BOLTP[k].g.visible = false; }
    // 맞을 때 번쩍(hits) · 먹힐 때 번쩍(eat): 땅 고리 + 몸 빛. 모아 두고 다시 씀
    const FXP = [];
    function fxObj(k) { if (FXP[k]) return FXP[k];
      const g = new T.Group(), ring = new T.Mesh(track(new T.RingGeometry(0.76, 1, 56)), track(new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.8;
      const glow = new T.Mesh(track(new T.SphereGeometry(1, 18, 12)), track(new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })));
      [ring, glow].forEach(m => { m.renderOrder = 30; g.add(m); }); g.visible = false; ROOT.add(g); return (FXP[k] = { g, ring, glow }); }
    const fxAt = (n, x, z, c, rs, op, gs, gy) => { const O = fxObj(n); O.g.visible = true; O.g.position.set(x, heightAt(x, z), z); O.ring.material.color.set(c); O.glow.material.color.set(c);
      O.ring.scale.setScalar(rs); O.ring.material.opacity = op; O.glow.visible = gs > 0; if (gs > 0) { O.glow.scale.set(gs, gs * 1.5, gs); O.glow.position.y = gy; O.glow.material.opacity = op * 0.55; } };
    // 쓰러짐(down/up) · 먹힘(eat): 단계마다 상태를 앞에서부터 셈 (강조 장면을 끼워도 STEPS 를 따라감)
    // 처음부터 누워 있음: 항목에 dead:1 (벤누 시체처럼 카드 시작부터 쓰러진 채 · up 으로 일어남)
    // 사람 상태(17-d P5): float · hide · dim · 사람 변신(form) — 단계마다 앞에서부터 셈 (강조 장면은 앞 장면 상태 그대로)
    const HASPST = STEPS.some(x => x.flE || x.tossS || x.hideE || x.dimE || x.pformE), HASDIM = STEPS.some(x => x.dimE), PSHAD = new Map(), PFORM = new Map();
    const pShadow = pe => { let m = PSHAD.get(pe); if (m) return m; m = new T.Mesh(track(new T.CircleGeometry(5.5, 28)), track(new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false })));
      m.rotation.x = -Math.PI / 2; m.renderOrder = 3; m.visible = false; G.zones.add(m); PSHAD.set(pe, m); return m; };
    // 사람 변신 모양: models3d 에 그 이름 모형이 있으면 그것 · 없으면 개구리 · 돼지 · 물 정령 · 그 밖(동글동글한 덩어리) + 이름표
    const pFormObj = (pe, nm) => { const C = PFORM.get(pe) || new Map(); PFORM.set(pe, C); if (C.has(nm)) return C.get(nm);
      const W = new T.Group(), col = RC[pe.role[0]] || '#666', S = (c, o) => track(new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.5 }, o || {})));
      const add = (geo, m, x, y, z) => { const me = new T.Mesh(track(geo), m); me.position.set(x, y, z); me.castShadow = true; W.add(me); return me; };
      const md = window.JamMD ? JamMD.build(T, nm, 5, col, [0, 0]) : null; let top = 14;
      if (md) { md.g.traverse(x => { if (x.geometry) track(x.geometry); if (x.material) track(x.material); }); const k = Math.min(1.2, 16 / Math.max(6, md.top || 16)); md.g.scale.setScalar(k); W.add(md.g); top = (md.top || 16) * k; md.anims.forEach(f => animators.push(f)); }
      else if (/개구리|frog/i.test(nm)) { const gr = S('#4fae4a'), wh = S('#f4f4e8'), bk = S('#111'); const b = add(new T.SphereGeometry(5.5, 20, 14), gr, 0, 4.2, 0); b.scale.set(1.15, 0.75, 1.1);
        [-1, 1].forEach(sx => { add(new T.SphereGeometry(1.8, 12, 10), wh, sx * 2.4, 8, 2.6); add(new T.SphereGeometry(0.9, 10, 8), bk, sx * 2.5, 8.3, 4.1); const l = add(new T.SphereGeometry(2, 10, 8), gr, sx * 5, 1.4, -2); l.scale.set(1, 0.5, 1.6); }); top = 10; }
      else if (/돼지|pig/i.test(nm)) { const pk = S('#f2a0b4'), dk = S('#c86c84'); const b = add(new T.SphereGeometry(5.5, 20, 14), pk, 0, 6, 0); b.scale.set(1, 0.9, 1.25);
        const sn = add(new T.CylinderGeometry(1.8, 1.8, 1.6, 14), dk, 0, 6, 6.9); sn.rotation.x = Math.PI / 2; [-1, 1].forEach(sx => { add(new T.ConeGeometry(1.3, 2.6, 8), pk, sx * 2.6, 11, 2); [-1, 1].forEach(sz => add(new T.CylinderGeometry(0.9, 0.9, 2.6, 8), pk, sx * 2.8, 1.3, sz * 3.2)); }); top = 12; }
      else if (/물|정령|sprite|water/i.test(nm)) { const wm = S('#5ab0f0', { transparent: true, opacity: 0.8, emissive: '#1a5a9a', emissiveIntensity: 0.4 }); add(new T.SphereGeometry(5, 20, 14), wm, 0, 6, 0); add(new T.ConeGeometry(3.6, 7, 16), wm, 0, 12.5, 0); top = 16; }
      else { const m = S(col, { emissive: col, emissiveIntensity: 0.25 }); [[0, 7, 0, 5.2], [3.6, 10, 0.6, 3.2], [-3.4, 10.6, -0.4, 3], [0.4, 12.6, -1.6, 2.8]].forEach(([x, y, z, r]) => add(new T.SphereGeometry(r, 16, 12), m, x, y, z)); top = 15; }
      const lb = label(nm, { size: 4.2 }); lb.position.y = Math.max(top + 2, 15.5); W.add(lb); W.visible = false; pe.g.add(W); const O = { W, top }; C.set(nm, O); return O; };
    const downAt = (e, k) => { let s = !!(items[e.idx] || {}).dead; for (let j = 0; j <= Math.min(k, STEPS.length - 1); j++) { const x = STEPS[j]; if (x.downE && x.downE.has(e)) s = true; if (x.upE && x.upE.has(e)) s = false; } return s; };
    const HASDOWN = STEPS.some(x => x.downE || x.upE) || ENT.some(e => (e.kind === 'unit' || e.kind === 'pawn') && (items[e.idx] || {}).dead), EATS = []; STEPS.forEach((x, k) => { if (x.eatE) x.eatE.forEach((E, by) => E.tg.forEach(t => EATS.push({ k, by, t, E }))); });
    const GRAY = new T.Color('#9aa0a8');
    // 몸만 움직이는 안쪽 묶음(쓰러짐 · 돌기 · 몸짓이 같이 씀): 말 = 받침 · 몸통 · 머리, 유닛 = 이름표 말고 전부 → 이름표 · 징은 곧게 서 있음
    const poseG = (g, pw) => { const ud = g.userData; if (ud.pose) return ud.pose; const q = new T.Group(); (pw ? g.children.filter(c => c.isMesh && c.castShadow) : g.children.filter(c => !c.isSprite)).forEach(c => q.add(c)); g.add(q); return (ud.pose = q); };
    // 단계마다 이어지는 상태(색 recolor · 크기 size · 가만히 idle): 그 단계까지 마지막으로 준 값 · 없으면 def
    const stAt = (key, e, k, def) => { let s = def; for (let j = 0; j <= Math.min(k, STEPS.length - 1); j++) { const x = STEPS[j][key]; if (x && x.has(e)) s = x.get(e); } return s; };
    const HAS17 = { rc: STEPS.some(x => x.rcE), sz: STEPS.some(x => x.szE), mo: STEPS.some(x => x.spinE || x.poseE || x.idleE) || unitsE.some(e => /^(still|wiggle)$/.test((items[e.idx] || {}).idle || '')) };
    if (HAS17.rc) unitsE.forEach(e => { e.rc0 = e.g.userData.paint0 || null; }); // 처음 색 = 만들 때 입힌 paint 그대로(paint:1 에 c 가 없어도 같은 색)
    const v17 = new T.Vector3();
    // 모양 바뀜(form): 쓰는 유닛만 모양마다 모형을 하나씩 미리 만들어 감춰 둠(크기는 감싸는 묶음이 맡음)
    const formAt = (e, k) => { let s = (items[e.idx] || {}).md; s = s == null ? '' : String(s); for (let j = 0; j <= Math.min(k, STEPS.length - 1); j++) { const x = STEPS[j].formE; if (x && x.has(e) && x.get(e).to !== undefined) s = x.get(e).to; } return s; };
    // 이름표 바꾸기(form 의 lb): 그 단계까지 마지막으로 준 이름 · 없으면 null(처음 이름)
    const formLbAt = (e, k) => { let s = null; for (let j = 0; j <= Math.min(k, STEPS.length - 1); j++) { const x = STEPS[j].formE; if (x && x.has(e) && x.get(e).lb != null) s = x.get(e).lb; } return s; };
    // 이름표 글자 바꾸기: 새 이름표를 만들어 재료(글자 그림)만 옮겨 씀 · null = 처음 이름
    const relabel = (g, txt) => { const ud = g.userData, nl = ud.nameLab; if (!nl) return; if (ud.lab0 == null) ud.lab0 = { m: nl.material, s: nl.scale.clone(), t: nl.userData.txt }; const key = txt == null ? '' : txt; if (ud.labNow === key) return; ud.labNow = key;
      if (!key) { nl.material = ud.lab0.m; nl.scale.copy(ud.lab0.s); nl.userData.txt = ud.lab0.t; return; }
      const C = ud.labC || (ud.labC = new Map()); let q = C.get(key); if (!q) { const s2 = label(key, { size: ud.nameSz || 6 }), j = LBL.indexOf(s2); if (j >= 0) LBL.splice(j, 1); q = { m: s2.material, s: s2.scale.clone() }; C.set(key, q); }
      nl.material = q.m; nl.scale.copy(q.s); nl.userData.txt = key; };
    const FORMS = new Map();
    STEPS.forEach(x => { if (x.formE) x.formE.forEach((F, e) => { const g = e.g, ud = g.userData, o = items[e.idx] || {};
      let M = FORMS.get(e); if (!M) { M = new Map(); FORMS.set(e, M); const W = new T.Group(), s0 = o.md == null ? '' : String(o.md);
        (ud.mdg ? [ud.mdg] : g.children.filter(c => !c.isSprite)).forEach(c => W.add(c)); g.add(W); M.set(s0, { W, top: ud.mdTop || 24 }); }
      if (F.to === undefined || M.has(F.to)) return; const base = String(o.b || '').replace(/#\d+$/, ''), md = ud.mdOf ? ud.mdOf(F.to) : window.JamMD ? (F.to ? JamMD.build(T, base + ':' + F.to, o.r || 11, o.c || BC[base] || '#555', [0, 0]) || JamMD.build(T, F.to, o.r || 11, o.c || BC[base] || '#555', [0, 0]) : JamMD.build(T, base, o.r || 11, o.c || BC[base] || '#555', [0, 0])) : null;
      if (!md) return; md.g.traverse(q => { if (q.geometry) track(q.geometry); if (q.material) track(q.material); }); md.anims.forEach(f => animators.push(f));
      const W = new T.Group(); W.add(md.g); W.visible = false; g.add(W); M.set(F.to, { W, top: md.top }); }); });
    // 보호막 돔(dome · brk): 생기는 단계 k0 · 깨지는 단계 k1(없으면 끝까지)
    const DOMES = [];
    STEPS.forEach((x, k) => { if (!x.domeS) return; const S = x.domeS;
      S.on.forEach(t => { const key = typeof t === 'string' ? t : JSON.stringify(ptOf(t)); let k1 = Infinity, tb = 0.35;
        if (S.brk) { k1 = k; tb = S.brk.t != null ? clamp01(+S.brk.t) : Math.min(0.92, S.t + 0.45); }
        else for (let j = k + 1; j < STEPS.length; j++) { const B = STEPS[j].brkS; if (B && (B.on === '*' || B.on.includes(key))) { k1 = j; tb = B.t; break; } }
        const pg = typeof t === 'string' && pawns[t] ? pawns[t].g : null, ue = typeof t === 'string' && !pg ? unitBy(t) : null, pt = typeof t === 'string' ? null : ptOf(t);
        if (!pg && !ue && !pt) return;
        DOMES.push({ k0: k, t0: S.t, k1, tb, key, g: pg || (ue && ue.g), pt, r: S.r != null ? S.r : pg ? 9 : ue ? ((items[ue.idx] || {}).r || 11) + 4 : 12, c: S.c }); }); });
    function domeObj(D) { if (D.o) return D.o;
      const g = new T.Group(), col = new T.Color(D.c), mk = (geo, op, o2) => { const m = new T.Mesh(track(geo), track(new T.MeshBasicMaterial(Object.assign({ color: col.clone(), transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide }, o2 || {})))); m.renderOrder = 6; g.add(m); return m; };
      const shell = mk(new T.SphereGeometry(1, 40, 18, 0, Math.PI * 2, 0, Math.PI / 2), 0.24), wire = mk(new T.SphereGeometry(1.004, 18, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0.62, { wireframe: true });
      const rim = mk(new T.RingGeometry(0.93, 1.04, 72), 0.75); rim.rotation.x = -Math.PI / 2;
      const shards = Array.from({ length: 16 }, (_, j) => { const m = mk(new T.CircleGeometry(1, 3), 0.9); const a = j * 2.399, el = 0.25 + (j % 4) * 0.33; m.userData.dir = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)]; m.userData.s = 1.2 + (j % 3) * 0.6; m.visible = false; return m; });
      g.visible = false; G.zones.add(g); return (D.o = { g, shell, wire, rim, shards, op: [0.24, 0.62, 0.8] }); }
    // 올라타기(ride): 단계마다 타고 있는 유닛 · 등 위 자리(유닛 기준 off)
    const rideAt = (pe, k) => { for (let j = Math.min(k, STEPS.length - 1); j >= 0; j--) { const m = STEPS[j].rideR; if (m) return m.get(pe) || null; } return null; };
    const HASRIDE = STEPS.some(x => x.rideR);
    // ride y:'top' (17-d P5): 탄 자리 바로 밑 모형 윗면 높이(위에서 아래로 광선) · 못 찾으면 예전 등 높이(머리 높이의 85%)
    const RAYC = new T.Raycaster(), RDN = new T.Vector3(0, -1, 0), RV = new T.Vector3();
    const roofY = R => { if (R.ty != null) return R.ty; const g = R.ue.g, x = g.position.x + R.off[0], z = g.position.z + R.off[1]; g.updateMatrixWorld(true); const ms = [];
      g.traverse(o => { if (!o.isMesh || !o.visible || o.userData.role) return; const m = [].concat(o.material)[0]; if (!m || m.visible === false || (m.transparent && m.opacity < 0.6) || m.blending === T.AdditiveBlending) return; ms.push(o); });
      RAYC.set(RV.set(x, g.position.y + 400, z), RDN); const hit = RAYC.intersectObjects(ms, false)[0];
      R.ty = hit ? Math.max(0, (hit.point.y - g.position.y) / (g.scale.y || 1)) + 0.3 : (g.userData.mdTop || 20) * 0.85; return R.ty; };
    // 들고 다니기(carry): 단계 k 에 이 유닛을 든 사람 {pe, y, off} | null (강조 장면은 앞 장면 것)
    const carryAt = (e, k) => { for (let j = Math.min(k, STEPS.length - 1); j >= 0; j--) { const m = STEPS[j].carS; if (m) return m.get(e) || null; } return null; };
    const MKG = {}, MKU = new Map(); // 롤별 머리 위 징(보석) · 유닛 머리 위 징
    // 징 색: mkc 가 글자 하나면 모두 그 색, {롤: 색, '*': 나머지} 이면 사람마다 (없으면 보라)
    const mkColOf = (x, r) => { const M = x && x.mkc; return M && typeof M === 'object' ? (M[r] || M['*'] || '#c13cff') : (M || '#c13cff'); };
    // 땅에 박힐 때 먼지 고리
    function thud(x, z, big) { if (REDUCED) return;
      if (big) { const el = renderer.domElement, t1 = performance.now(); const sh = () => { const k = (performance.now() - t1) / 320; if (k >= 1) { el.style.transform = ''; return; } const a = (1 - k) * 5; el.style.transform = `translate(${(Math.random() - .5) * a}px,${(Math.random() - .5) * a}px)`; requestAnimationFrame(sh); }; requestAnimationFrame(sh);
        [0, 140].forEach(d => setTimeout(() => { const r = new T.Mesh(new T.RingGeometry(10, 13, 64), new T.MeshBasicMaterial({ color: d ? 0xffd7a8 : 0xff8a3d, transparent: true, opacity: 0.9, side: T.DoubleSide, depthWrite: false }));
          r.rotation.x = -Math.PI / 2; r.position.set(x, 0.5, z); scene.add(r); const t0 = performance.now();
          const f = () => { const k = (performance.now() - t0) / 700; if (k >= 1) { scene.remove(r); r.geometry.dispose(); r.material.dispose(); return; } r.scale.setScalar(1 + k * 3); r.material.opacity = 0.9 * (1 - k); requestAnimationFrame(f); }; requestAnimationFrame(f); }, d));
        return; }
      const m = new T.Mesh(new T.RingGeometry(2, 3.2, 40), new T.MeshBasicMaterial({ color: 0x8a6a4a, transparent: true, opacity: 0.8, side: T.DoubleSide, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, 0.4, z); scene.add(m); const t0 = performance.now();
      const f = () => { const k = (performance.now() - t0) / 600; if (k >= 1) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); return; } m.scale.setScalar(1 + k * 5); m.material.opacity = 0.8 * (1 - k); requestAnimationFrame(f); }; requestAnimationFrame(f); }
    // 바닥 기울기: tilt = 숫자(동쪽이 내려감 +도) 또는 [동서, 남북(북쪽이 내려감 +도)]. 안 쓰면 앞 단계 기울기 유지
    let TILTS = null;
    const tiltAt = k => { if (!TILTS) { TILTS = []; let c = (AR && AR.tilt) || 0; STEPS.forEach((x, j) => { if (x.tilt != null) c = x.tilt; TILTS[j] = c; }); }
      const t = TILTS[Math.max(0, Math.min(k, TILTS.length - 1))] || 0; return Array.isArray(t) ? [+t[0] || 0, +t[1] || 0] : [+t || 0, 0]; };
    // 유닛 방향: 그 단계까지 마지막으로 준 uface, 없으면 항목의 look
    const ufaceAt = (e, i) => { for (let j = Math.min(i, STEPS.length - 1); j >= 0; j--) { const m = STEPS[j] && STEPS[j].ufE; if (m && m.has(e)) return m.get(e); } const o = items[e.idx]; return o && o.look != null ? o.look : null; };
    const yawTo = (g, F) => { if (F == null || F === '') return null;
      if (typeof F === 'number') { const r = F * Math.PI / 180; return Math.atan2(Math.sin(r), -Math.cos(r)); }
      let away = false; if (typeof F === 'string' && /^away:/.test(F)) { away = true; F = F.slice(5); }
      let q = null; if (Array.isArray(F)) q = { x: F[0], z: F[1] }; else if (typeof F === 'string') { if (pawns[F]) q = pawns[F].g.position; else { const ue = unitBy(F); if (ue && ue.g !== g) q = ue.g.position; } }
      if (!q) return null; const dx = q.x - g.position.x, dz = q.z - g.position.z; if (dx * dx + dz * dz < 1) return null; return Math.atan2(dx, dz) + (away ? Math.PI : 0); };
    /* 광선(beam) · 부위 빛(part) · 휘감기(coil) · 사람 방향(pface) · 사람을 따라다니는 장판(on) — 쓰는 카드에만 물체가 생김 */
    const HASBEAM = STEPS.some(x => x.beamS), HASPART = STEPS.some(x => x.partE), HASCOIL = STEPS.some(x => x.coilS);
    const PFROLES = new Set(); STEPS.forEach(x => { if (x.pfE) x.pfE.forEach((v, r) => { if (v != null) PFROLES.add(r); }); });
    const pfaceAt = (r, k) => { for (let j = Math.min(k, STEPS.length - 1); j >= 0; j--) { const m = STEPS[j] && STEPS[j].pfE; if (m && m.has(r)) return m.get(r); } return null; };
    // 바라보는 쪽을 카드가 정한 사람(pface): 발밑 앞쪽에 삼각(롤 색)을 더해 또렷하게
    PFROLES.forEach(r => { const pw = pawns[r]; if (!pw) return; const fg = new T.Group(), col = RC[r[0]] || '#666';
      const ts = new T.Shape(); ts.moveTo(0, 4.2); ts.lineTo(-3.2, 0); ts.lineTo(3.2, 0); ts.lineTo(0, 4.2);
      const tri = new T.Mesh(track(new T.ShapeGeometry(ts)), track(new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, depthWrite: false, side: T.DoubleSide })));
      tri.rotation.x = -Math.PI / 2; tri.position.set(0, 0.9, 6.8); tri.renderOrder = 4; fg.add(tri);
      fg.visible = false; pw.g.add(fg); pw.fg = fg; });
    /* 사람(오리)이 보는 쪽: 카드가 정한 pface → 걷는 중이면 가는 쪽 → 그 사람의 대상(tg) → 가장 큰 보스. 시선 피하기는 카드에 pface:'away:이름' 으로 적음 */
    const mainUnit = () => { let b = null, br = -1; ENT.forEach(e => { if (e.kind !== 'unit' || !e.g.visible || e.g.userData.down) return; const R = (items[e.idx] || {}).r || 0; if (R > br) { br = R; b = e; } }); return b; };
    const DUCKS = Object.keys(pawns), turnBy = d => { while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
    const setYaw = pw => { pw.face.rotation.y = pw.g.userData.pyaw; if (pw.fg) pw.fg.rotation.y = pw.g.userData.pyaw; };
    function duckFace(i, u) { let M; DUCKS.forEach(r => { const pw = pawns[r], g = pw.g, ud = g.userData; if (!g.visible) { ud.lpx = null; if (pw.fg) pw.fg.visible = false; return; }
        const v = PFROLES.has(r) ? pfaceAt(r, i) : null, dx = ud.lpx == null ? 0 : g.position.x - ud.lpx, dz = ud.lpx == null ? 0 : g.position.z - ud.lpz, d2 = dx * dx + dz * dz; ud.lpx = g.position.x; ud.lpz = g.position.z;
        if (pw.fg) pw.fg.visible = v != null && !ud.down;
        let want = v != null ? yawTo(g, v) : null;
        if (want == null && ud.down) return;
        if (want == null && ud.kbLean) return; // 밀려나는 중엔 몸을 안 돌림
        if (want == null && d2 > 0.0025 && d2 < 400 && u != null && u < 0.97) want = Math.atan2(dx, dz);
        else if (want == null) { const TG = tgAt(i), t = TG && TG[r], te = typeof t === 'string' ? unitBy(t) : null;
          const e = te && te.g.visible && !te.g.userData.down ? te : (M === undefined ? (M = mainUnit()) : M); if (e) { const ex = e.g.position.x - g.position.x, ez = e.g.position.z - g.position.z; if (ex * ex + ez * ez > 1) want = Math.atan2(ex, ez); } }
        if (want == null) { if (ud.pyaw == null) { ud.pyaw = Math.atan2(-g.position.x, -g.position.z || 1e-6); setYaw(pw); } return; }
        ud.pyWant = want; if (ud.pyaw == null || REDUCED) { ud.pyaw = want; setYaw(pw); } }); }
    /* 장판 움직임(17-d P3) ─ 장판 항목에 붙이는 값 (2D 그림은 원래 자리 그대로)
     *  aim:'D3' | '유닛' → 띠(a 쪽 끝) · 부채꼴(꼭짓점)을 축으로 매 순간 대상 쪽으로 돎 (on 과 같이 쓰면 축도 그 유닛 · 사람을 따라감)
     *  rot:{from:0, to:180} | {by:90} → 띠 · 부채꼴 방향(나침반 각도)이 보이는 동안(gq 없으면 나온 단계 동안) from → to 로 돎 · by = 처음 방향에서 시계 방향으로
     *      n:1 = 나온 뒤 몇 단계 동안 돌지(그 뒤엔 to 방향으로 멈춤) · mid:1 = 띠 가운데를 축으로 돎(기본은 a 쪽 끝)
     *  chase:'D4' | '유닛', lag:0.35 → 대상이 지나간 길을 lag(단계 몫)만큼 늦게 따라감 (at · xy 가 있으면 거기서 출발해 따라붙음)
     *  path:[[x,y],…] → 보이는 동안 그 길을 고르게 따라감 · path:{3:[x,y] | [[x,y],[x,y]]} → seq 3번째 단계 동안 그 자리(길)로 옮겨 감
     *  trail:true | {every:0.25(단계 몫), life:1.5(단계), r} → 지나간 자리에 작은 장판이 남았다가 사라짐 (chase · path 장판) */
    const yawOfC = c => { const r = c * Math.PI / 180; return Math.atan2(Math.sin(r), -Math.cos(r)); };
    const zAnchor = o => o.z === 'band' ? xy(o.a) : at(o);
    ENT.forEach(e => { if (e.kind !== 'zone') return; const o = items[e.idx] || {}, Z = e.g.userData.z; if (!Z || o.sweep || o.grow) return;
      const turn = (o.aim != null || (o.rot && typeof o.rot === 'object')) && (o.z === 'band' || o.z === 'cone'), mv = !o.on && (typeof o.chase === 'string' || (o.path && typeof o.path === 'object'));
      if (!turn && !mv) return;
      if (turn) { const an = o.z === 'band' && o.rot && o.rot.mid ? (A => (B => [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2])(xy(o.b)))(xy(o.a)) : zAnchor(o), dx = an[0] - Z.home.x, dz = an[1] - Z.home.z; e.g.children.forEach(ch => { ch.position.x -= dx; ch.position.z -= dz; }); e.g.position.x = an[0]; e.g.position.z = an[1]; Z.home = e.g.position.clone();
        const d0 = o.z === 'band' ? (b => compass(b[0] - an[0], b[1] - an[1]))(xy(o.b)) : +o.dir || 0, R = o.rot && typeof o.rot === 'object' ? o.rot : null, f0 = R && R.from != null ? +R.from : d0;
        e.turn = { aim: o.aim != null ? String(o.aim) : null, yaw0: yawOfC(d0), rot: R ? { from: f0, to: R.to != null ? +R.to : f0 + (+R.by || 0), n: R.n != null ? Math.max(0.1, +R.n) : null } : null }; }
      if (mv) { const an = zAnchor(o); e.zmove = { off: [Z.home.x - an[0], Z.home.z - an[1]], an, has: !!(o.at || o.xy || o.a), chase: typeof o.chase === 'string' ? o.chase : null, lag: o.lag != null ? Math.max(0, +o.lag) : 0.35,
        path: Array.isArray(o.path) ? [an, ...o.path.map(p => ptOf(p)).filter(Boolean)] : null, trail: o.trail ? Object.assign({ every: 0.25, life: 1.5, r: Math.max(3, (o.r || o.w || 10) * 0.6) }, o.trail === true ? {} : o.trail) : null }; } });
    const ZMOVE = ENT.filter(e => e.zmove), TURNZ = ENT.filter(e => e.turn), TRAILP = [], TETHB = ENT.filter(e => e.kind === 'tether' && e.brk && e.te);
    // 데이터로 본 롤 · 유닛 자리(단계 k 의 u 순간 · 걷는 길 포함) → 늦게 따라가는 장판이 씀
    const posKU = (key, k, u) => { k = Math.max(0, Math.min(k, STEPS.length - 1)); const pe = pawnsE.find(p => p.role === key), ue = !pe && unitBy(key); if (!pe && !ue) return null;
      const A = pe ? pe.pos : ue.upos, PA = pe ? pe.paths : ue.upaths; if (!A || !A[k]) return null; if (k === 0) return A[0];
      const f = easeIO(clamp01(u)); if (PA && PA[k]) return alongPath(PA[k], f); const a = A[k - 1], b = A[k]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
    const posT = (key, T) => { const k = Math.floor(T); return posKU(key, k, T - k); };
    const zEnd = e => e.goneAt != null ? e.goneAt + 1 : LAST + 1;
    const zoneAt = (e, T) => { const M = e.zmove, Ta = e.at + e.delay;
      if (M.chase) { const L = M.lag; if (!M.has) return posT(M.chase, Math.max(T, Ta) - L) || M.an;
        const q = posT(M.chase, Math.max(Ta, T - L)); if (!q) return M.an; if (L <= 0 || T >= Ta + L) return q; const f = easeIO(clamp01((T - Ta) / L)); return [M.an[0] + (q[0] - M.an[0]) * f, M.an[1] + (q[1] - M.an[1]) * f]; }
      if (M.path) return alongPath(M.path, clamp01((T - Ta) / Math.max(0.05, zEnd(e) - Ta)));
      let p = M.an; const kT = Math.floor(T); for (let k = 0; k <= Math.min(kT, STEPS.length - 1); k++) { const zm = STEPS[k].zmv && STEPS[k].zmv.get(e); if (!zm) continue; if (k === kT) return alongPath([p, ...zm], easeIO(clamp01(T - k))); p = zm[zm.length - 1]; }
      return p; };
    function trailObj(n, e) { if (TRAILP[n]) return TRAILP[n]; const Z = e.g.userData.z, mt = c => track(new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }));
      const g = new T.Group(), disc = new T.Mesh(track(new T.CircleGeometry(1, 32)), mt(Z.fill.material.color.clone())), ring = new T.Mesh(track(new T.RingGeometry(0.86, 1, 32)), mt(Z.lineMat.color.clone()));
      [disc, ring].forEach(m => { m.rotation.x = -Math.PI / 2; m.renderOrder = 2; g.add(m); }); ring.position.y = 0.05; g.visible = false; G.zones.add(g); return (TRAILP[n] = { g, disc, ring }); }
    // 사람을 따라다니는 장판: 장판 항목에 on:'H1'(롤) | '유닛 이름' → 장판 기준점(at · a)이 그 사람 지금 자리에 붙어 같이 움직임
    ENT.forEach(e => { if (e.kind !== 'zone') return; const o = items[e.idx] || {}; if (!o.on || typeof o.on !== 'string') return; const Z = e.g.userData.z; if (!Z) return;
      const an = o.at || o.xy ? at(o) : o.a ? xy(o.a) : [Z.home.x, Z.home.z]; e.follow = { key: o.on, off: [Z.home.x - an[0], Z.home.z - an[1]] }; });
    const FOLLOWZ = ENT.filter(e => e.follow);
    // 움직이는(on · chase · path · aim · rot) 장판의 clip: 지금 자리 · 방향에서 다시 자름. 전장 안에 다 들어와 있는 동안은 원래 모양 그대로라 아무것도 안 함
    const swapGeo = (m, g2) => { const g = m.geometry; g.dispose(); Object.keys(g2.attributes).forEach(k => g.setAttribute(k, g2.attributes[k])); g.setIndex(g2.index); g.computeBoundingSphere(); };
    const RECLIP = ENT.filter(e => { const o = items[e.idx] || {}, Z = e.g.userData.z; if (e.kind !== 'zone' || !o.clip || !Z || e.grow || e.sweep || !(e.follow || e.turn || e.zmove) || !/^(c|cone|band|donut|poly|curve)$/.test(o.z)) return false;
      const c0 = /^(band|poly|curve)$/.test(o.z) ? null : at(o), base = o.pts ? freePts(o) : o.z === 'c' ? ringPts(c0[0], c0[1], o.r, 96) : o.z === 'donut' ? ringPts(c0[0], c0[1], o.r2, 144) : o.z === 'cone' ? conePts(o) : bandPts(o), hole = o.z === 'donut' ? (o.n1 ? nPts(c0[0], c0[1], o.r1, o.n1) : ringPts(c0[0], c0[1], o.r1, 96)) : null;
      const C = e.area || clipArea(o), q = Z.fill.position, off = v => [v[0] + q.x, v[1] + q.z], sg = Math.sign(C.reduce((s, p, i) => { const n = C[(i + 1) % C.length]; return s + p[0] * n[1] - n[0] * p[1]; }, 0)) || 1;
      const inside = P0 => P0.every(p => C.every((a, i) => { const b = C[(i + 1) % C.length]; return sg * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) >= -0.02; }));
      e.rc = { base: base.map(off), hole: hole && hole.map(off), C, inside, full: inside(base), key: '', fo: o.falloff ? c0 && { c: off(c0), R: o.r2 || o.r || o.len } : null }; return true; });
    function reclip(e) { const R = e.rc, g = e.g, Z = g.userData.z, th = g.rotation.y, c = Math.cos(th), s = Math.sin(th), key = g.position.x.toFixed(2) + ',' + g.position.z.toFixed(2) + ',' + th.toFixed(3); if (R.key === key) return; R.key = key;
      const W = p => [g.position.x + p[0] * c + p[1] * s, g.position.z - p[0] * s + p[1] * c], w = R.base.map(W), full = R.inside(w); if (full && R.full) return; R.full = full; // 계속 다 들어와 있으면 그대로
      const q = Z.fill.position, L = p => { const x = p[0] - g.position.x, z = p[1] - g.position.z; return [x * c - z * s - q.x, x * s + z * c - q.z]; };
      const out = full ? w : clipPoly(w, R.C), hole = R.hole ? clipPoly(R.hole.map(W), insetC(R.C)) : null, ok = out.length > 2 && polyArea(out) > 0.3, hs = ok && hole && hole.length > 2 ? [hole.map(L).reverse()] : null;
      const sh = polyShape(ok ? out.map(L) : [], hs), ex = sh.extractPoints(48), loops = [ex.shape, ...ex.holes], y = Z.fill.position.y, geo = new T.ShapeGeometry(sh, 48); geo.rotateX(Math.PI / 2);
      if (R.fo) { const pos = geo.attributes.position, uv = geo.attributes.uv; for (let j = 0; j < pos.count; j++) uv.setXY(j, 0.5 + (pos.getX(j) + q.x - R.fo.c[0]) / (2 * R.fo.R), 0.5 + (pos.getZ(j) + q.z - R.fo.c[1]) / (2 * R.fo.R)); }
      swapGeo(Z.fill, geo);
      const segs = e.cut ? cutEdges(loops, (x, z) => { const [a, b] = W([x + q.x, z + q.z]); return e.cut.nb.some(D => inPoly(a, b, D)); }) : null;
      if (segs) swapGeo(Z.lines[0], new T.BufferGeometry().setFromPoints(segs.flat().map(p => V(p.x, y + 0.05, p.y)))); else { while (Z.lines.length < loops.length) { const l = new T.Line(track(new T.BufferGeometry()), Z.lineMat); l.position.copy(Z.lines[0].position); l.renderOrder = 2; g.add(l); Z.lines.push(l); }
        Z.lines.forEach((l, j) => { l.visible = j < loops.length; if (l.visible) { const pts = loops[j]; swapGeo(l, new T.BufferGeometry().setFromPoints(pts.concat([pts[0]]).map(p => V(p.x, y + 0.05, p.y)))); } }); }
      if (Z.kind === 'warn') Z.lines.forEach(l => { if (l.visible) l.computeLineDistances(); });
      swapGeo(Z.wall, segs ? wallGeo(segs, ZH[Z.kind] || 8, 1, 1) : wallGeo(loops, ZH[Z.kind] || 8, 0, 1)); }
    const BEAMP = [];
    function beamObj(k) { if (BEAMP[k]) return BEAMP[k];
      const g = new T.Group(), AB = (op) => track(new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
      const cg = track(new T.CylinderGeometry(1, 1, 1, 14, 1, true)); cg.translate(0, 0.5, 0);
      const glow = new T.Mesh(cg, AB(0.45)), core = new T.Mesh(cg, AB(0.95)); core.material.color.set('#ffffff');
      const src = new T.Mesh(track(new T.SphereGeometry(1, 16, 12)), AB(0.8)), hit = new T.Mesh(track(new T.RingGeometry(0.75, 1, 48)), AB(0.9)); hit.rotation.x = -Math.PI / 2;
      [glow, core, src, hit].forEach(m => { m.renderOrder = 31; g.add(m); }); g.visible = false; ROOT.add(g); return (BEAMP[k] = { g, glow, core, src, hit }); }
    const v3a = V(0, 0, 0), v3b = V(0, 0, 0), vUp = V(0, 1, 0);
    const partPos = (e, key, out) => { const P0 = e.g.userData.parts, q = P0 && P0[key]; if (!q) return null; q.getWorldPosition(out); ROOT.worldToLocal(out); return out; };
    const endPos = (x, out, part, isSrc) => { if (x == null) return null;
      if (typeof x === 'string') { const pw = pawns[x]; if (pw) { if (!pw.g.visible) return null; out.set(pw.g.position.x, pw.g.position.y + 9, pw.g.position.z); return out; }
        const ue = unitBy(x); if (!ue || !ue.g.visible) return null; if (part && partPos(ue, part, out)) return out;
        out.set(ue.g.position.x, ue.g.position.y + (ue.g.userData.mdTop || 20) * (isSrc ? 0.55 : 0.4) * ue.g.scale.y, ue.g.position.z); return out; }
      const q = ptOf(x); if (!q) return null; out.set(q[0], heightAt(q[0], q[1]) + 1.2, q[1]); return out; };
    const PARTP = [];
    const WHITE_C = new T.Color('#ffffff'); // 부위 빛: 불꽃(fl)은 보통 섞기 → 밝은 바닥에서도 색이 하얗게 날아가지 않음
    function partObj(k) { if (PARTP[k]) return PARTP[k];
      const g = new T.Group(), AB = (op, nb) => track(new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: op, depthWrite: false, blending: nb ? T.NormalBlending : T.AdditiveBlending, side: T.DoubleSide }));
      const glow = new T.Mesh(track(new T.SphereGeometry(1, 16, 12)), AB(0.5)), fl = new T.Mesh(track(new T.ConeGeometry(1, 2.6, 12, 1, true).translate(0, 1.3, 0)), AB(0.85, 1)), core = new T.Mesh(track(new T.SphereGeometry(0.45, 10, 8)), AB(1));
      [glow, fl, core].forEach(m => { m.renderOrder = 31; g.add(m); }); g.visible = false; ROOT.add(g); return (PARTP[k] = { g, glow, fl, core }); }
    const COILS = new Map();
    function coilObj(S) { const key = S.c + '|' + S.n; if (COILS.has(key)) return COILS.get(key);
      // 경기장 둘레 길: 직사각형 갑판이면 둥근 모서리 사각 · 원형이면 원 (가장자리보다 조금 바깥)
      const pts = [], N = 132; if (AR) { const W2 = (AR.w || 64) + 11, H2 = (AR.h || 96) + 11; for (let j = 0; j < N; j++) { const a = j / N * Math.PI * 2, cx = Math.sin(a), cz = -Math.cos(a), k = 1 / Math.max(Math.abs(cx) / W2, Math.abs(cz) / H2); pts.push([cx * k, cz * k, a]); } }
      else for (let j = 0; j < N; j++) { const a = j / N * Math.PI * 2; pts.push([Math.sin(a) * 109, -Math.cos(a) * 109, a]); }
      const m = track(new T.MeshStandardMaterial({ color: S.c, roughness: 0.35, metalness: 0.2 })), fm = track(new T.MeshStandardMaterial({ color: new T.Color(S.c).lerp(new T.Color('#9fe0ff'), 0.45), roughness: 0.3, side: T.DoubleSide }));
      const sg = track(new T.SphereGeometry(1, 12, 9)), fg2 = track(new T.ConeGeometry(1, 1, 4)); const g = new T.Group(), segs = pts.map(([x, z, a], j) => { const b = new T.Mesh(sg, m); b.position.set(x, 0, z); b.castShadow = true; g.add(b);
        let fin = null; if (j % 6 === 0) { fin = new T.Mesh(fg2, fm); fin.scale.set(1.8, 5, 0.5); fin.rotation.y = -a; g.add(fin); } return { b, fin, x, z, a }; });
      g.visible = false; ROOT.add(g); const O = { g, segs }; COILS.set(key, O); return O; }
    function drawFx2(i, u) { const uu = u == null ? 1 : u;
      // 따라다니는 장판
      FOLLOWZ.forEach(e => { if (!e.g.visible && !(e.grow)) return; const k = e.follow.key, pw = pawns[k], ue = !pw && unitBy(k), tp = pw ? pw.g.position : ue && ue.g.position; if (!tp) return;
        const x = tp.x + e.follow.off[0], z = tp.z + e.follow.off[1]; e.g.position.x = x; e.g.position.z = z; e.g.position.y = e.ah != null ? e.ah : moveY(e.g.userData.z, x, z);
        if (e.grow) e.grow.waves.forEach(W => [W.f, W.cr, W.wl].forEach(m => { m.position.x = x; m.position.z = z; })); });
      // 쫓아가는 · 길 따라 움직이는 장판(chase · path) + 지나간 자리 자국(trail) · 도는 띠 · 부채꼴(aim · rot)  (17-d P3)
      if (ZMOVE.length || TURNZ.length) { const TT = i + uu; let nt = 0;
        ZMOVE.forEach(e => { const M = e.zmove;
          if (e.g.visible) { const q = zoneAt(e, TT); if (q) { const x = q[0] + M.off[0], z = q[1] + M.off[1]; e.g.position.x = x; e.g.position.z = z; e.g.position.y = e.ah != null ? e.ah : moveY(e.g.userData.z, x, z); } }
          const Tr = M.trail; if (!Tr || e.at < 0) return; const Ta = e.at + e.delay, end = Math.min(TT, zEnd(e)), ev = Math.max(0.05, +Tr.every || 0.25), life = Math.max(0.1, +Tr.life || 1.5), Z = e.g.userData.z;
          for (let s = Ta + ev, j = 0; s <= end && j < 48; s += ev, j++) { const age = (TT - s) / life; if (age >= 1) continue; const q = zoneAt(e, s); if (!q) continue; const O = trailObj(nt++, e);
            O.disc.material.color.copy(Z.fill.material.color); O.ring.material.color.copy(Z.lineMat.color); const a = clamp01((1 - age) / 0.35), g0 = clamp01((TT - s) / 0.08);
            O.g.visible = true; O.g.position.set(q[0], heightAt(q[0], q[1]) + 0.2, q[1]); O.g.scale.setScalar(Tr.r * (0.35 + 0.65 * easeO(g0))); O.disc.material.opacity = Z.baseOp * 0.8 * a; O.ring.material.opacity = 0.85 * a; } });
        for (let k = nt; k < TRAILP.length; k++) TRAILP[k].g.visible = false;
        TURNZ.forEach(e => { if (!e.g.visible) return; const Tn = e.turn;
          if (Tn.aim) { const pw = pawns[Tn.aim], ue = !pw && unitBy(Tn.aim), tp = pw ? pw.g.position : ue && ue.g.visible !== false && ue.g.position; if (tp) { const dx = tp.x - e.g.position.x, dz = tp.z - e.g.position.z; if (dx * dx + dz * dz > 0.25) { e.g.rotation.y = Math.atan2(dx, dz) - Tn.yaw0; return; } } }
          if (Tn.rot) { const Ta = e.at + e.delay, end = Tn.rot.n ? e.at + Tn.rot.n : e.goneAt != null ? e.goneAt + 1 : e.at + 1, s = clamp01((TT - Ta) / Math.max(0.05, end - Ta)); e.g.rotation.y = yawOfC(Tn.rot.from + (Tn.rot.to - Tn.rot.from) * s) - Tn.yaw0; } }); }
      RECLIP.forEach(e => { if (e.g.visible) reclip(e); });
      // 끊어지는 줄(teP + break:n): 두 끝이 n 보다 멀어지는 순간 툭 끊겨 사라짐 · 앞 장면으로 돌아가면 다시 이어짐
      TETHB.forEach(e => { const TT = i + uu; if (e.brkAt != null && TT < e.brkAt - 1e-6) e.brkAt = null; if (!e.g.visible) return;
        if (e.brkAt == null) { const [a, b] = e.te.pos(); if (a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) > e.brk) e.brkAt = TT; }
        if (e.brkAt != null) { const q = clamp01((TT - e.brkAt) / 0.12); if (q >= 1) e.g.visible = false; else e.g.userData.reveal(1 - q); } });
      duckFace(i, u);
      // 광선
      let nb = 0; const BS = HASBEAM && i > 0 && STEPS[i] && STEPS[i].beamS;
      if (BS) BS.forEach(B => { if (uu < B.t || uu > B.t1) return; const A = endPos(B.from, v3a, B.part, true), Bp = endPos(B.to, v3b, null, false); if (!A || !Bp) return;
        if (B.y != null && typeof B.from === 'string' && !pawns[B.from]) { const ue = unitBy(B.from); if (ue) A.y = ue.g.position.y + +B.y; }
        if (B.side) { const dx = Bp.x - A.x, dz = Bp.z - A.z, L = Math.hypot(dx, dz) || 1; A.x += -dz / L * B.side; A.z += dx / L * B.side; }
        const O = beamObj(nb++), p = clamp01((uu - B.t) / 0.1), fo = B.t1 <= 1 ? clamp01((B.t1 - uu) / 0.08) : 1, fl = REDUCED ? 1 : 0.85 + 0.15 * Math.sin(performance.now() / 45 + nb);
        const dir = v3b.clone().sub(v3a), L = dir.length(); if (L < 0.5) return; dir.divideScalar(L);
        O.g.visible = true; [O.glow, O.src, O.hit].forEach(m => m.material.color.set(B.c));
        [O.glow, O.core].forEach((m, j) => { m.position.copy(v3a); m.quaternion.setFromUnitVectors(vUp, dir); const w = B.w * (j ? 0.32 : 1) * (j ? 1 : fl); m.scale.set(w, Math.max(0.01, L * easeO(p)), w); m.material.opacity = (j ? 0.95 : 0.5) * fo; });
        O.src.position.copy(v3a); O.src.scale.setScalar(B.w * 1.6 * fl); O.src.material.opacity = 0.75 * fo;
        O.hit.visible = p >= 1; O.hit.position.set(v3b.x, heightAt(v3b.x, v3b.z) + 0.9, v3b.z); const hq = ((uu - B.t - 0.1) * 3) % 1; O.hit.scale.setScalar(4 + hq * 6); O.hit.material.opacity = 0.85 * (1 - hq) * fo; });
      for (let k = nb; k < BEAMP.length; k++) BEAMP[k].g.visible = false;
      // 부위 빛
      let np = 0; const PE = HASPART && i > 0 && STEPS[i] && STEPS[i].partE;
      if (PE) PE.forEach((S, e) => { if (!e.g.visible || uu < S.t) return; const q = easeO(clamp01((uu - S.t) / 0.25)), keys = S.on.includes('*') ? Object.keys(e.g.userData.parts || {}) : S.on;
        keys.forEach(key => { if (!partPos(e, key, v3a)) return; const O = partObj(np++), fl = REDUCED ? 1 : 1 + 0.18 * Math.sin(performance.now() / 70 + np * 2), sz = Math.max(2.2, ((items[e.idx] || {}).r || 11) * 0.28);
          O.g.visible = true; O.g.position.copy(v3a); [O.glow, O.fl].forEach(m => m.material.color.set(S.c)); O.core.material.color.set(S.c).lerp(WHITE_C, 0.45);
          O.glow.scale.setScalar(sz * 1.5 * q * fl); O.glow.material.opacity = 0.5 * q; O.fl.scale.set(sz * 0.7 * q, sz * 1.5 * q * fl, sz * 0.7 * q); O.fl.position.y = sz * 0.4; O.fl.material.opacity = 0.8 * q; O.core.scale.setScalar(sz * 0.9 * q); }); });
      for (let k = np; k < PARTP.length; k++) PARTP[k].g.visible = false;
      // 휘감기
      if (HASCOIL) { const S = i > 0 && STEPS[i] && STEPS[i].coilS; COILS.forEach(O => { O.g.visible = false; });
        if (S) { const O = coilObj(S), q = easeO(clamp01((uu - S.t) / 0.35)), ph = (REDUCED ? 0 : performance.now() / 900) + uu * 2.2, sea = AR ? -8 : -2; O.g.visible = q > 0;
          O.segs.forEach(sg => { const w = Math.sin(sg.a * S.n - ph), y = sea + (-5 + (13 + 9 * w) * q), r = 5.2 + 1.2 * w; sg.b.position.y = y; sg.b.scale.set(r, r * 0.9, r); sg.b.visible = y + r > sea + 0.5;
            if (sg.fin) { sg.fin.position.set(sg.x, y + r + 1.5, sg.z); sg.fin.visible = sg.b.visible && w > 0.2; } }); } }
    }
    function renderStep(i, u) {
      if (ARSW.length) floorStep(i, u);
      PDROP.forEach(d => { const at = d.at, q = i > at ? 1 : i === at ? clamp01((u == null ? 1 : u) / 0.5) : 0, PI = d.p.o.in, P0 = d.p.o;
        d.g.visible = q > 0;
        if (PI === 'rise') d.g.position.y = -(d.h + 7) * (1 - easeO(q));
        else if (PI === 'slide') { const a = (P0.dir || 0) * Math.PI / 180, s = (P0.dist != null ? +P0.dist : 160) * (1 - easeIO(q)); d.sx = Math.sin(a) * s; d.sz = -Math.cos(a) * s; d.g.position.set(d.sx, 0, d.sz); }
        else if (PI === 'grow') { d.g.position.y = 0; const s = Math.max(0.001, easeIO(q)); [d.m, d.eg].forEach(m => { if (d.p.a) { m.scale.z = s; m.position.x = d.p.a[0] + (d.p.b[0] - d.p.a[0]) * s / 2; m.position.z = d.p.a[1] + (d.p.b[1] - d.p.a[1]) * s / 2; } else m.scale.x = m.scale.z = s; }); }
        else d.g.position.y = Math.pow(1 - q, 2) * 170;
        if (at === at) d.p.now = PI === 'rise' ? (q > 0 ? d.p.h + d.g.position.y : -1) : q >= (PI ? 0.96 : 1) ? d.p.h : -1; // 지금 높이(아직 안 왔으면 없는 셈)
        if (i === at && q >= 1 && !d.hit) { d.hit = 1; if (!PI) boom(d.x, d.z, Math.max(14, d.r * 2.4), false); else if (PI !== 'grow') thud(d.x, d.z, 1); } if (i < at || (i === at && q < 1)) d.hit = 0;
        if (d.goneAt == null) return;
        const f = i > d.goneAt ? 1 : i === d.goneAt && i > at ? clamp01(((u == null ? 1 : u) - 0.05) / 0.5) : 0, g = d.g; g.position.x = g.position.z = 0; g.quaternion.identity();
        if (!f && P0.out === 'fade' && PI !== 'grow') [d.m, d.eg].forEach(m => { m.scale.x = m.scale.z = 1; });
        if (!f) return; if (i > d.goneAt) { g.visible = false; d.p.now = -1; return; }
        if (f > 0.25) d.p.now = -1;
        const PO = P0.out;
        if (PO === 'fall') { const s = f < 0.2 && !REDUCED ? Math.sin(f * 160) * 0.7 : 0, k = clamp01((f - 0.18) / 0.82), t = d.x < -1 ? 1 : d.x > 1 ? -1 : 0, tz = d.z < -1 ? -1 : d.z > 1 ? 1 : 0; // 떨다가 바깥쪽부터 기울며 떨어짐
          g.quaternion.setFromEuler(new T.Euler(tz * k * k * 0.22, 0, t * k * k * 0.22)); const c = new T.Vector3(-d.x, 0, -d.z).applyQuaternion(g.quaternion); g.position.set(d.x + c.x + s, c.y - k * k * 170, d.z + c.z); if (k >= 1) g.visible = false; return; }
        if (PO === 'lift') { const k = easeIO(f); g.quaternion.setFromEuler(new T.Euler(0, 0, (d.x < 0 ? -1 : 1) * k * 0.35)); const c = new T.Vector3(-d.x, 0, -d.z).applyQuaternion(g.quaternion); g.position.set(d.x + c.x, c.y + k * 150, d.z + c.z); if (f >= 1) g.visible = false; return; } // 뽑혀 올라감
        if (PO === 'slide') { const a = (P0.dir || 0) * Math.PI / 180, s = (P0.dist != null ? +P0.dist : 160) * f * f; g.position.set(Math.sin(a) * s, 0, -Math.cos(a) * s); if (f >= 1) g.visible = false; return; }
        if (PO === 'fade') { const s = Math.max(0.001, 1 - easeIO(f)); [d.m, d.eg].forEach(m => { m.scale.x = m.scale.z = s; }); if (f >= 1) g.visible = false; return; }
        if (d.tp == null) { g.position.y = -(d.h + 7) * easeIO(f); return; }
        const a = d.tp * Math.PI / 180, ax = new T.Vector3(-Math.cos(a), 0, -Math.sin(a)), px = d.x + Math.sin(a) * d.r, pz = d.z - Math.cos(a) * d.r; // 쓰러지는 쪽 밑동을 축으로 눕힘
        g.quaternion.setFromAxisAngle(ax, f * f * Math.PI / 2); const o = new T.Vector3(-px, 0, -pz).applyQuaternion(g.quaternion); g.position.set(px + o.x, o.y, pz + o.z); });
      ENT.forEach(e => { if (e.fall && !e.fall.adj) { e.fall.adj = 1; if (e.delay < 0.24) e.delay += 0.24; } }); // 떨어지는 시간 확보
      { const a = tiltAt(i - 1), b = tiltAt(i), f = i > 0 ? easeIO(clamp01(u == null ? 1 : u)) : 1, D = Math.PI / 180;
        ROOT.rotation.z = -(a[0] + (b[0] - a[0]) * f) * D; ROOT.rotation.x = -(a[1] + (b[1] - a[1]) * f) * D; }
      ENT.forEach(e => {
        const v = i > e.at || (e.kept && i === e.at) ? 1 : i === e.at ? clamp01((u - e.delay) / e.span) : 0;
        if (e.kind === 'pawn') {
          e.g.visible = v > 0 || !!e.carry;
          e.g.scale.setScalar(Math.max(0.001, i > 0 || e.carry ? 1 : backO(v)));
          let q, PS = null; const PT = i > 0 && STEPS[i] && STEPS[i].ptE && STEPS[i].ptE.get(e);
          if (i === 0 && e.carry) { const f = easeIO(u); q = e.cpath ? alongPath(e.cpath, f) : [e.carry[0] + (e.pos[0][0] - e.carry[0]) * f, e.carry[1] + (e.pos[0][1] - e.carry[1]) * f]; }
          else if (i === 0) q = e.pos[0];
          else if (PT) { const M = ptMove(e, i, PT, u); q = M.q; PS = M.s; }
          else if (e.paths[i]) q = alongPath(e.paths[i], easeIO(STEPS[i] && STEPS[i].mvAfter ? clamp01((u - 0.45) / 0.55) : u));
          else { const a = e.pos[i - 1], b = e.pos[i], f = easeIO(STEPS[i] && STEPS[i].mvAfter ? clamp01((u - 0.45) / 0.55) : u); q = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
          // 넉백(kb): t0 까지는 걸어가고(mv) → 그 자리에서 밀려 미끄러짐(빨리 출발해 서서히 멈춤) · 밀리는 동안 몸이 뒤로 젖혀짐
          const KB = i > 0 && STEPS[i] && STEPS[i].kbP && STEPS[i].kbP.get(e);
          if (KB) { const S = STEPS[i].kbS, uu = u == null ? 1 : u;
            if (uu < S.t0) { if (e.paths[i]) q = alongPath(e.paths[i], easeIO(uu / S.t0)); else { const a = e.pos[i - 1], f = easeIO(clamp01(uu / Math.max(0.05, S.t0))); q = [a[0] + (KB.s[0] - a[0]) * f, a[1] + (KB.s[1] - a[1]) * f]; } e.g.rotation.x = e.g.rotation.z = 0; }
            else { const k = clamp01((uu - S.t0) / Math.max(0.05, S.t1 - S.t0)), b = KB.pts[KB.pts.length - 1], dx = b[0] - KB.s[0], dz = b[1] - KB.s[1], L = Math.hypot(dx, dz) || 1, a = REDUCED ? 0 : 0.38 * Math.sin(Math.PI * k);
              q = alongPath([KB.s, ...KB.pts], easeO(k)); e.g.rotation.z = dx / L * a; e.g.rotation.x = -dz / L * a; }
            e.g.userData.kbLean = 1; }
          else if (e.g.userData.kbLean) { e.g.rotation.x = e.g.rotation.z = 0; e.g.userData.kbLean = 0; }
          { const hop = i > 0 && STEPS[i] && STEPS[i].hop && !(e.paths[i]) && !KB && !PT, HP = !KB && PT ? (PT.hop || (STEPS[i].hop && (!e.paths[i] || STEPS[i].hopPath) ? (STEPS[i].hop === true ? 28 : +STEPS[i].hop || 28) : 0)) : !KB && i > 0 && e.paths[i] && STEPS[i] && STEPS[i].hopPath && STEPS[i].hop ? (STEPS[i].hop === true ? 28 : +STEPS[i].hop || 28) : 0;
            if (HP && PS == null && e.paths[i]) { const M = ptMove(e, i, { t0: STEPS[i].mvAfter ? 0.45 : 0, t1: 1 }, u); PS = M.s; }
            if (HP && (e.pos[i - 1][0] !== e.pos[i][0] || e.pos[i - 1][1] !== e.pos[i][1])) { // 뛰어넘기(17-d): 여러 지점 걷기면 마지막 구간에서만 포물선
              const P = e.paths[i] || [e.pos[i - 1], e.pos[i]], n = P.length - 1, ls = []; let tot = 0; for (let k = 1; k <= n; k++) { const l = Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); ls.push(l); tot += l; }
              const fs = tot > 0 ? (tot - ls[n - 1]) / tot : 0, sN = PS != null ? PS : easeIO(clamp01(((u == null ? 1 : u) - PT.t0) / Math.max(0.05, PT.t1 - PT.t0))), k2 = clamp01((sN - fs) / Math.max(1e-3, 1 - fs));
              const a = P[n - 1], b = P[n], ya = heightAt(a[0], a[1]), yb = heightAt(b[0], b[1]), y = sN <= fs ? heightAt(q[0], q[1]) : ya + (yb - ya) * k2 + Math.sin(Math.PI * k2) * HP;
              e.g.userData.hy = y; e.g.position.set(q[0], y, q[1]); }
            else if (hop && (e.pos[i - 1][0] !== e.pos[i][0] || e.pos[i - 1][1] !== e.pos[i][1])) { // 점프대: 포물선으로 날아감
              const a = e.pos[i - 1], b = e.pos[i], f = easeIO(u), ya = heightAt(a[0], a[1]), yb = heightAt(b[0], b[1]);
              const y = ya + (yb - ya) * f + Math.sin(Math.PI * f) * (STEPS[i].hop === true ? 28 : STEPS[i].hop); e.g.userData.hy = y; e.g.position.set(q[0], y, q[1]);
            } else e.g.position.set(q[0], easeY(e.g, heightAt(q[0], q[1])), q[1]); }
        } else if (e.kind === 'unit') {
          if (e.carry) {
            e.g.visible = true; e.g.scale.setScalar(1);
            const f = i > 0 ? 1 : easeIO(u), H0 = WI !== undefined && e.upos ? e.upos[0] : e.home; // walkIn 을 쓰는 카드는 start 에 적은 유닛 자리로 걸어감
            if (e.cpath) { const q = alongPath(e.cpath, f); e.g.position.set(q[0], 0, q[1]); } else e.g.position.set(e.carry[0] + (H0[0] - e.carry[0]) * f, 0, e.carry[1] + (H0[1] - e.carry[1]) * f);
          } else if (e.fx && i === e.at) { // 떨어져 박힘 / 솟아오름
            e.g.visible = v > 0; e.g.scale.setScalar(1);
            const y = e.fx === 'drop' ? 60 * Math.pow(1 - clamp01(v / 0.7), 2) : -14 * (1 - easeO(v));
            e.g.userData.fy = y; if (e.fx === 'drop' && v >= 0.7 && !e.g.userData.thud) { e.g.userData.thud = 1; thud(e.g.position.x, e.g.position.z, ((items[e.idx] || {}).r || 0) >= 12 ? 1 : 0); }
            if (v < 0.7) e.g.userData.thud = 0;
          } else { e.g.visible = v > 0; e.g.scale.setScalar(Math.max(0.001, backO(v))); e.g.userData.fy = 0; }
          const UT = i > 0 && STEPS[i] && STEPS[i].utE && STEPS[i].utE.get(e), uw = UT ? clamp01(((u == null ? 1 : u) - UT.t0) / Math.max(0.05, UT.t1 - UT.t0)) : u; // 걷는 때(bm dl · mvAfter)
          if (e.upos && i > 0 && e.jumps && e.jumps.has(i)) { // 뛰어올라 → 공중 → 쿵
            const a = e.upos[i - 1], b = e.upos[i], f = clamp01(uw / 0.8), h = Math.sin(Math.PI * f) * 70; e.g.position.set(a[0] + (b[0] - a[0]) * f, h, a[1] + (b[1] - a[1]) * f);
            e.g.scale.setScalar(1 + 0.25 * Math.sin(Math.PI * f));
            if (f >= 1 && e.g.userData.jl !== i) { e.g.userData.jl = i; thud(b[0], b[1], 1); }
            if (f < 1 && e.g.userData.jl === i) e.g.userData.jl = null; }
          else if (e.upos && i > 0 && e.upaths && e.upaths[i]) { const q = alongPath(e.upaths[i], easeIO(uw)); e.g.position.set(q[0], 0, q[1]); }
          else if (e.upos && i > 0 && (e.upos[i] !== e.upos[i - 1])) { const a = e.upos[i - 1], b = e.upos[i], f = easeIO(uw); e.g.position.set(a[0] + (b[0] - a[0]) * f, 0, a[1] + (b[1] - a[1]) * f); }
          else if (e.upos && (i > 0 || !e.carry)) e.g.position.set(e.upos[i][0], 0, e.upos[i][1]);
          { const hy = easeY(e.g, heightAt(e.g.position.x, e.g.position.z)); if (!(e.upos && i > 0 && e.jumps && e.jumps.has(i))) e.g.position.y = hy; else e.g.position.y += hy; }
          if (e.g.userData.fy) e.g.position.y += e.g.userData.fy;
          if (e.hops && i > 0 && e.hops.has(i) && !(e.jumps && e.jumps.has(i))) { const f = clamp01(u / 0.8); e.g.position.y += Math.sin(Math.PI * Math.pow(f, 0.8)) * 60; // 제자리 점프
            if (f >= 1 && e.g.userData.hl !== i) { e.g.userData.hl = i; thud(e.g.position.x, e.g.position.z, 1); } if (f < 1 && e.g.userData.hl === i) e.g.userData.hl = null; }
        } else if (e.kind === 'zone') {
          // 장판: 테두리가 먼저 번쩍 → 바닥이 중심에서 퍼지며 차오름 → 벽이 솟음
          if (e.fall) { const F = e.fall, FD = 0.24, fs = Math.max(0, e.delay - FD), q = i > e.at ? 1 : i === e.at ? clamp01((u - fs) / Math.max(0.05, e.delay - fs)) : 0, x0 = e.g.position.x, z0 = e.g.position.z, y0 = e.g.position.y;
            const fly = i === e.at && q > 0 && q < 1; F.grp.visible = F.shadow.visible = fly;
            if (fly && F.mode) { const fl = Math.sin(performance.now() / 60) * 0.6; F.wl.rotation.z = fl; F.wr.rotation.z = -fl;
              if (F.mode === 'dive') { F.grp.position.set(x0, y0 + Math.pow(1 - q, 1.3) * 160 + F.sz * 0.6, z0); F.grp.rotation.set(Math.PI / 2 - 0.3, 0, 0); } // 용: 머리부터 수직으로 꽂힘
              else { const L = Math.hypot(x0, z0), ux = L > 1 ? x0 / L : 0.6, uz = L > 1 ? z0 / L : -0.8, D0 = 160 * (1 - q); F.grp.position.set(x0 + ux * D0, y0 + 10 + (1 - q) * (1 - q) * 50, z0 + uz * D0); F.grp.rotation.set(0.25 * (1 - q), Math.atan2(-ux, -uz), 0); } // 새: 바깥에서 낮게 날아와 머리를 침
              F.shadow.position.set(x0, y0 + 0.4, z0); F.shadow.scale.setScalar(0.4 + q * 0.9); F.shadow.material.opacity = 0.2 + q * 0.4; }
            else if (fly) { const h = Math.pow(1 - q, 1.6) * 110, off = (1 - q) * 30; F.grp.position.set(x0 + off, y0 + h + F.sz, z0 - off * 0.3); F.grp.rotation.set(q * 6, q * 4, 0); F.shadow.position.set(x0, y0 + 0.4, z0); F.shadow.scale.setScalar(0.4 + q * 0.9); F.shadow.material.opacity = 0.2 + q * 0.4; }
            if (i === e.at && q >= 1 && !F.hit && F.mode) { F.hit = 1; if (F.mode === 'dive') boom(x0, z0, F.r, false); else thud(x0, z0, 1); }
            if (i === e.at && q >= 1 && !F.hit) { F.hit = 1; if (F.ice) { thud(x0, z0, 1); if (!REDUCED) JamEL.burst3D(T, scene, x0, y0 + 0.5, z0, F.r, 'ice', 5); } else boom(x0, z0, F.r, F.fire); } if (i < e.at || (i === e.at && q < 1)) F.hit = 0; }
          if (e.rush) { if (i === e.at && v >= 1) rushGo(e.rush); if (i !== e.at || v < 1) e.rush.go = 0; }
          if (e.land) { const Lg = e.land.g, q = i === e.at ? clamp01((v - 0.35) / 0.65) : i > e.at ? 1 : 0; Lg.visible = q > 0 && !(e.land.done && performance.now() - e.land.done > 900 && i === e.at && v >= 1) && i === e.at; // 하늘에서 내려앉아 잠깐 서 있다 사라짐
            if (Lg.visible) { const x0 = e.g.position.x, z0 = e.g.position.z; Lg.position.set(x0, e.g.position.y + Math.pow(1 - q, 2) * 140, z0); if (q >= 1 && !e.land.done) { e.land.done = performance.now(); boom(x0, z0, e.land.r, false); } }
            if (i !== e.at || v < 1) e.land.done = 0; }
          if (e.elx) { if (i === e.at && v >= 1 && !e.elx.hit && !REDUCED) { e.elx.hit = 1; const X = e.elx; if (X.pts) X.pts.forEach(q => setTimeout(() => { JamEL.burst3D(T, scene, q[0], heightAt(q[0], q[1]) + 0.5, q[1], X.r, X.el, X.pts.length > 10 ? 4 : 3.5); }, q[2])); else JamEL.burst3D(T, scene, e.g.position.x, e.g.position.y + 0.5, e.g.position.z, X.r, X.el, 5); } if (i < e.at || (i === e.at && v < 1)) e.elx.hit = 0; }
          const z = e.g.userData.z, w = easeO(v);
          e.g.visible = v > 0; if (z.live) e.g.position.y = Math.max(0, heightAt(z.home.x, z.home.z));
          e.g.scale.set(0.12 + 0.88 * w, 1, 0.12 + 0.88 * w);
          z.lineMat.opacity = z.lineOp * Math.min(1, v * 4);
          z.fill.material.opacity = z.baseOp * (w + 0.7 * Math.sin(Math.PI * v));
          z.wall.scale.y = Math.max(0.001, clamp01((v - 0.35) / 0.65));
          const uu = u == null ? 1 : u;
          if (e.grow) { const Gr = e.grow, q = i > e.at ? 1 : i === e.at ? clamp01((uu - e.delay) / Math.max(0.05, Gr.t || 1 - e.delay)) : 0;
            if (!Gr.w) { // 차오름: 다 찰 때까지는 원래 장판 대신 안쪽에서 바깥으로 커지는 장판
              const W0 = Gr.waves[0], on = i === e.at && q > 0 && q < 1, fr = Gr.from + (Gr.R - Gr.from) * easeIO(q);
              if (i === e.at && q < 1) e.g.visible = false; else if (i === e.at) { e.g.scale.set(1, 1, 1); z.fill.material.opacity = z.baseOp; z.lineMat.opacity = z.lineOp; z.wall.scale.y = 1; } // 다 차면 바로 원래 장판 모습
              [W0.f, W0.cr, W0.wl].forEach(m => { m.visible = on; });
              if (on) { W0.f.geometry.userData.setR(Gr.rIn, Math.max(Gr.rIn + 0.05, fr)); W0.cr.geometry.userData.setR(Math.max(Gr.rIn, fr - 1.4), Math.max(Gr.rIn + 0.05, fr)); W0.wl.scale.set(Math.max(0.05, fr), clamp01(q * 6), Math.max(0.05, fr)); } }
            else { // 고리 충격파: 폭 w 고리가 n 번 차례로 바깥까지 · 장판 자리는 그 단계에만 옅게
              e.g.visible = v > 0 && i === e.at; z.fill.material.opacity *= 0.3; z.lineMat.opacity *= 0.5; z.wall.scale.y = 0.001;
              Gr.waves.forEach((W, k) => { const qk = clamp01((q - k * Gr.gap) / Math.max(0.05, 1 - (Gr.n - 1) * Gr.gap)), fr = Gr.from + (Gr.R + Gr.w - Gr.from) * qk, r0 = Math.max(Gr.rIn, fr - Gr.w), r1 = Math.min(Gr.R, fr), on = i === e.at && qk > 0 && qk < 1 && r1 > r0 + 0.2;
                [W.f, W.cr, W.wl].forEach(m => { m.visible = on; }); if (!on) return; const a = Math.min(1, qk * 10, (1 - qk) * 10);
                W.f.geometry.userData.setR(r0, r1); W.cr.geometry.userData.setR(Math.max(r0, r1 - 1.4), r1); W.wl.scale.set(r1, a, r1);
                W.f.material.opacity = Math.min(0.85, z.baseOp * 1.25) * a; W.cr.material.opacity = 0.95 * a; }); } }
          if (e.sweep) { const Sw = e.sweep, ap = Math.min(e.span, 0.15), v2 = i > e.at ? 1 : i === e.at ? clamp01((uu - e.delay) / ap) : 0, q = i > e.at ? 1 : i === e.at ? clamp01((uu - e.delay - ap) / Math.max(0.05, 1 - e.delay - ap)) : 0, w2 = easeO(v2);
            // 장판 자리는 옅게 깔리고 → 진한 조각이 그 위를 쓸고 지나감
            e.g.visible = v2 > 0; e.g.scale.set(0.12 + 0.88 * w2, 1, 0.12 + 0.88 * w2); z.lineMat.opacity = z.lineOp * Math.min(1, v2 * 4); z.fill.material.opacity = z.baseOp * 0.3 * w2; z.wall.scale.y = 0.001;
            Sw.g.visible = i === e.at && q > 0 && q < 1;
            if (Sw.g.visible) { const f = easeIO(q); if (Sw.from) Sw.g.position.set(Sw.from[0] + (Sw.to[0] - Sw.from[0]) * f, Sw.y, Sw.from[1] + (Sw.to[1] - Sw.from[1]) * f); else Sw.g.rotation.y = -(Sw.a + (Sw.b - Sw.a) * f) * Math.PI / 180; } }
        } else if (e.kind === 'tether' && e.pass) { // 줄 넘겨받기: 넘기는 단계 passU 앞에서 옛 줄이 걷히고 → 뒤에서 새 끝으로 다시 그려짐
          const o = items[e.idx] || {}, uu = u == null ? 1 : u, E = e.te.ends; E[0] = o.teP[0]; E[1] = o.teP[1]; let ov = 1;
          e.pass.forEach(p => { if (p.at < i || (p.at === i && uu >= e.passU)) { if (p.ends[0] != null) E[0] = p.ends[0]; if (p.ends[1] != null) E[1] = p.ends[1]; } });
          if (i > e.at && e.pass.some(p => p.at === i)) { const U0 = e.passU; ov = uu < U0 ? 1 - clamp01((uu - Math.max(0, U0 - 0.25)) / Math.min(0.25, U0 || 1e-3)) : clamp01((uu - U0 - 0.05) / 0.3); }
          e.g.visible = v > 0 && ov > 0.001; e.g.userData.reveal(Math.min(easeO(v), ov));
        } else if (e.kind === 'arrow' || e.kind === 'tether') {
          e.g.visible = v > 0; e.g.userData.reveal(easeO(v));
        } else if (e.kind === 'label') {
          e.g.visible = v > 0; if (e.g.material) e.g.material.opacity = v;
        }
      });
      // 쫓아가기(chase): 말 위치가 이번 프레임 값으로 정해진 뒤에 → 출발점에서 대상의 지금 자리 쪽으로 (끝나면 대상 옆)
      { const CH = i > 0 && STEPS[i] && STEPS[i].chs; if (CH) { const f = easeIO(clamp01(u == null ? 1 : u));
        CH.forEach(c => { const e = c.e, a = e.upos[i - 1], ue = !pawns[c.to] && unitBy(c.to), tg = pawns[c.to] ? pawns[c.to].g.position : ue && ue.g.position; if (!a || !tg) return;
          const dx = tg.x - a[0], dz = tg.z - a[1], L = Math.hypot(dx, dz), reach = Math.max(0, Math.min(L * c.k, L - c.gap)) * f;
          if (L > 1e-6) { e.g.position.x = a[0] + dx / L * reach; e.g.position.z = a[1] + dz / L * reach; } }); } }
      // 무기 바꾸기(시바 등): 모델에 setForm 이 있으면 그 단계까지 쓴 「얼어붙은 ○○」 무기를 들고, 바뀌는 단계에선 떠올라 한 바퀴 돌며 갈아 끼움
      ENT.forEach(e => { if (e.kind !== "unit") return; let m = e.fm; if (m === undefined) { m = null; e.g.traverse(x => { if (!m && x.userData && x.userData.setForm) m = x; }); e.fm = m; } if (!m) return;
        const o = items[e.idx] || {}, nm = o.b && String(o.b).replace(/#\d+$/, ""), ud = m.userData, re = ud.forms; if (ud.form0 == null) { ud.form0 = ud.form; ud.y0 = m.position.y; }
        const anyW = STEPS.some(x => x && x.cast && x.cast.boss === nm && re.test(x.cast.name || "")); const formAt = k => { for (let j = k; j >= 0; j--) { const c = STEPS[j] && STEPS[j].cast; if (c && c.boss === nm) { const r = re.exec(c.name || ""); if (r) return r[1]; } } return anyW ? "" : ud.form0; };
        const cur = formAt(i), prev = i > 0 ? formAt(i - 1) : cur, sw = cur !== prev && !REDUCED, f = sw ? clamp01(u / 0.75) : 1;
        m.position.y = ud.y0 + (sw ? Math.sin(Math.PI * f) * 12 : 0); m.rotation.y = sw ? (1 - Math.pow(1 - f, 2)) * Math.PI * 2 : 0;
        const want = sw && f < 0.5 ? prev : cur; if (ud.form !== want) ud.setForm(want); });
      // gone:N 항목(먹은 구슬 등)은 N번째 단계 끝에서 작아지며 사라짐
      const U0 = u;
      ENT.forEach(e => { if (e.goneAt == null) return; const g = e.goneAt, TU = e.til != null && e.kind === 'unit', gone1 = g !== e.at || TU; let u = U0; // til 을 준 유닛은 그 때에 맞춰 쓰러짐 · 사라짐(나온 장면 안에서도 됨)
        if (TU && i === g) { u = clamp01(((U0 == null ? 1 : U0) - Math.max(0, e.til - 0.3)) / 0.3); if (u <= 0.3) return; }
        if (i > g) e.g.visible = false;
        else if (i === g && gone1 && e.kind === 'unit' && /^(fade|swap)$/.test(String((items[e.idx] || {}).out || ''))) { // 쓰러지지 않고 사라짐(out:'fade' · 'swap'): 살짝 떠오르며 돌다가 작아져 빛으로 흩어짐 (먼지 · 넘어짐 없음)
          const f = clamp01((u - 0.4) / 0.45); e.g.position.y += Math.sin(Math.PI * Math.min(1, f * 1.4)) * 3; e.g.scale.setScalar(Math.max(0.001, 1 - easeIO(f))); if (f >= 1) e.g.visible = false; }
        else if (i === g && gone1 && e.kind === 'unit' && (() => { const o = items[e.idx] || {}, st = STEPS[g]; const nm = o.b && String(o.b).replace(/#\d+$/, ''), by = x => x && x.cast && x.cast.boss === nm; return o.leave || (nm && (by(st) || by(STEPS[g + 1]))); })()) { // 스스로 떠남(점프·비행): 웅크렸다 하늘로 솟구쳐 사라짐
          const f = clamp01((u - 0.3) / 0.6); e.g.position.y += f < 0.15 ? -f * 8 : Math.pow((f - 0.15) / 0.85, 1.6) * 160;
          e.g.scale.setScalar(Math.max(0.001, 1 - Math.max(0, f - 0.8) / 0.2)); if (f >= 1) e.g.visible = false; }
        else if (i === g && gone1 && e.kind === 'unit') { // 쓰러짐: 비틀 → 옆으로 넘어지며 가라앉음 → 먼지
          const f = clamp01((u - 0.35) / 0.55), ud = e.g.userData; e.g.rotation.z = (ud.fallDir || (ud.fallDir = e.idx % 2 ? 1 : -1)) * f * 1.25 + Math.sin(u * 40) * 0.04 * (1 - f);
          e.g.position.y -= f * f * 10; e.g.scale.setScalar(Math.max(0.001, 1 - Math.max(0, f - 0.7) / 0.3));
          if (f >= 0.75 && ud.dust !== i) { ud.dust = i; thud(e.g.position.x, e.g.position.z); } if (f < 0.75 && ud.dust === i) ud.dust = null;
          if (f >= 1) e.g.visible = false; }
        else if (i === g && e.til != null && e.kind !== 'unit') { const uu = u == null ? 1 : u, k = 1 - clamp01((uu - Math.max(e.delay + 0.05, e.til - 0.12)) / 0.12); // til: 단계 안 그 때에 걷힘
          e.g.scale.setScalar(Math.max(0.001, k)); if (k <= 0.01) e.g.visible = false; if (e.missile && k <= 0.01) e.missile.g.visible = false; }
        else if (i === g && g !== e.at) { const k = 1 - clamp01((u - 0.7) / 0.3); e.g.scale.setScalar(Math.max(0.001, k)); if (k <= 0.01) e.g.visible = false; }
        else if (e.kind === 'unit' && i < g && e.g.rotation.z) e.g.rotation.z = 0; });
      // 날기(fly): 위에서 정한 땅 위치에 높이 · 크기 · 흐림 · 그림자를 덮어씀 (떠 있는 동안 = 반투명 · 대상 선 없음)
      FLYU.forEach(F => { const e = F.e, g = e.g, ud = g.userData, uu = u == null ? 1 : u, sp = i > 0 && STEPS[i] && STEPS[i].flyE && STEPS[i].flyE.get(e), st0 = i > 0 ? airAt(e, i - 1) : null, st = airAt(e, i), HH = 46;
        let y = null, op = 1, sc = null, air = !!st, land = false; const a = e.upos[Math.max(0, i - 1)], b = e.upos[i];
        const setXZ = f => { g.position.x = a[0] + (b[0] - a[0]) * f; g.position.z = a[1] + (b[1] - a[1]) * f; };
        if (sp && sp.m === 'up') { const f = clamp01((uu - 0.08) / 0.8), k = clamp01((f - 0.18) / 0.82), y0 = st0 === 'hover' ? HH : 0; setXZ(easeIO(k)); // 웅크림 → 솟구쳐 날아감 → 작아지며 사라짐
          y = y0 + (f < 0.18 && !y0 ? -Math.sin(Math.PI * f / 0.18) * 4 : 0) + Math.pow(k, 1.7) * 190; sc = 1 - clamp01((f - 0.8) / 0.2) * 0.999; op = st0 === 'hover' ? 0.45 : 1; air = f > 0.18 && f < 1; if (f >= 1) g.visible = false; }
        else if (sp && sp.m === 'hover') { const f = easeIO(clamp01((uu - 0.1) / 0.7)); setXZ(f); y = (st0 === 'hover' ? HH : 0) * (1 - f) + HH * f + (REDUCED ? 0 : Math.sin(performance.now() / 400) * 1.5 * f); op = 1 - 0.55 * f; air = f > 0.05; }
        else if (sp && sp.m === 'down') { const f = clamp01((uu - 0.08) / 0.62), y0 = st0 === 'gone' ? 190 : st0 === 'hover' ? HH : 70; // 하늘에서 내려앉아 쿵
          if (st0 === 'gone') { g.position.x = b[0]; g.position.z = b[1]; } else setXZ(easeIO(f)); y = y0 * Math.pow(1 - f, 2); op = st0 === 'hover' ? 0.45 + 0.55 * f : 1; sc = st0 === 'gone' ? Math.max(0.001, Math.min(1, f * 4)) : 1; air = f < 1; land = f >= 1;
          if (i < e.at || (i === e.at && uu <= 0)) g.visible = false; else if (!(e.goneAt != null && i > e.goneAt)) g.visible = true; }
        else if (sp && sp.m === 'jump') { const j0 = sp.dl != null ? Math.min(0.8, clamp01(+sp.dl)) : 0.08, f = clamp01((uu - j0) / (sp.dl != null ? Math.max(0.15, Math.min(0.72, 0.97 - j0)) : 0.72)), L = Math.hypot(b[0] - a[0], b[1] - a[1]), Hj = sp.h != null ? +sp.h : Math.max(40, Math.min(110, L * 0.7)), y0 = st0 === 'hover' ? HH : 0; // 포물선으로 뛰어 내려찍음
          setXZ(f); y = y0 * (1 - f) + Math.sin(Math.PI * f) * Hj; sc = 1 + 0.18 * Math.sin(Math.PI * f); air = f > 0 && f < 1; land = f >= 1; }
        else if (st === 'gone') { if (i > 0) g.visible = false; }
        else if (st === 'hover') { y = HH + (REDUCED ? 0 : Math.sin(performance.now() / 400) * 1.5); op = 0.45; }
        if (y != null) g.position.y = heightAt(g.position.x, g.position.z) + y; if (sc != null) g.scale.setScalar(sc);
        ud.airOp = op; ud.air = air || st === 'hover';
        if (land && ud.fland !== i) { ud.fland = i; thud(g.position.x, g.position.z, 1); } if (!land && ud.fland === i) ud.fland = null;
        const hgt = y != null ? Math.max(0, y) : 0, shOn = g.visible && hgt > 1 && hgt < 185; F.sh.visible = shOn;
        if (shOn) { F.sh.position.set(g.position.x, heightAt(g.position.x, g.position.z) + 0.35, g.position.z); const k = clamp01(hgt / 190); F.sh.scale.setScalar(1 - 0.6 * k); F.sh.material.opacity = 0.42 * (1 - k * 0.8); } });
      // 넉백 고리: 밀리기 시작하는 순간 시작점에서 퍼짐
      { const S = i > 0 && STEPS[i] && STEPS[i].kbS, uu = u == null ? 1 : u; let R = KBRING; const p = S && S.src ? (uu - S.t0) / 0.45 : -1, on = p >= 0 && p < 1 && !REDUCED;
        if (on && !R) { R = KBRING = new T.Group(); [[0.86, 1, 0.9], [0.6, 0.66, 0.5]].forEach(([r0, r1, op]) => { const m = new T.Mesh(track(new T.RingGeometry(r0, r1, 64)), track(new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide }))); m.rotation.x = -Math.PI / 2; m.userData.op = op; R.add(m); }); R.renderOrder = 4; G.zones.add(R); }
        if (R) { R.visible = on; if (on) { R.position.set(S.src[0], heightAt(S.src[0], S.src[1]) + 0.9, S.src[1]); if (S.pull) { R.scale.setScalar(4 + (1 - easeO(p)) * S.reach * 0.6); R.children.forEach(m => { m.material.opacity = m.userData.op * 0.7 * (p < 0.15 ? p / 0.15 : 1 - p); }); } // 끌어당김: 고리가 바깥에서 안으로 좁혀 듦
          else { R.scale.setScalar(4 + easeO(p) * S.reach); R.children.forEach(m => { m.material.opacity = m.userData.op * (1 - p); }); } } } }
      // 넉백 예고 화살표(kb arrow:true) · 넉백 방지 방패(kb resist) · 띠를 따라 날아가는 미사일(missile)  (17-d P4)
      { const St = i > 0 && STEPS[i], S = St && St.kbS, uu = u == null ? 1 : u;
        KBARR.forEach(m => { m.visible = false; });
        if (S && S.arrow && St.kbP) St.kbP.forEach((KB, e) => { const b = KB.pts[KB.pts.length - 1], a = KB.s; if (!a || !b || Math.hypot(b[0] - a[0], b[1] - a[1]) < 3) return;
          if (!KB.arrM) { const ap = arrowPts({ a, b, w: 5 }), sh = new T.Shape(); ap.forEach((q, j) => j ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1])); const gm = track(new T.ShapeGeometry(sh)); gm.rotateX(Math.PI / 2);
            KB.arrM = new T.Mesh(gm, track(new T.MeshBasicMaterial({ color: S.pull ? '#7fd0ff' : '#ffe14a', transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }))); KB.arrM.renderOrder = 4; G.zones.add(KB.arrM); KBARR.push(KB.arrM); }
          const m = KB.arrM, op = Math.min(clamp01(uu / 0.12), 1 - clamp01((uu - S.t1) / 0.15)); if (op <= 0.01) return;
          m.visible = true; m.position.y = heightAt(a[0], a[1]) + 0.6; m.material.opacity = 0.75 * op; });
        const RS = St && St.kbRes; Object.values(KBSH).forEach(m => { m.visible = false; });
        if (RS) RS.roles.forEach(r => { const pw = pawns[r]; if (!pw || !pw.g.visible) return; const p = (uu - RS.t0 + 0.12) / 0.6; if (p < 0 || p >= 1) return;
          let m = KBSH[r]; if (!m) { m = KBSH[r] = new T.Mesh(track(new T.SphereGeometry(6.5, 24, 16)), track(new T.MeshBasicMaterial({ color: '#2f9be8', transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }))); m.renderOrder = 30; G.zones.add(m); }
          m.visible = true; m.position.set(pw.g.position.x, pw.g.position.y + 5, pw.g.position.z); m.scale.setScalar(0.7 + 0.3 * easeO(Math.min(1, p * 3))); m.material.opacity = 0.38 * Math.min(1, p * 6, (1 - p) * 4); });
        MISS.forEach(e => { const M = e.missile, g = M.g; if (i !== e.at || !e.g.visible && !e.sweep) { g.visible = false; if (i < e.at) M.hit = -1; return; }
          const t0 = M.t != null ? M.t : Math.min(0.6, e.delay + 0.1), d = M.d != null ? M.d : Math.max(0.15, Math.min(0.45, 0.97 - t0)), k = (uu - t0) / d;
          g.visible = k >= 0 && k < 1; if (k < 1 && M.hit === i) M.hit = -1;
          if (g.visible) { const x = M.A[0] + (M.B[0] - M.A[0]) * k, z = M.A[1] + (M.B[1] - M.A[1]) * k; g.position.set(x, heightAt(x, z) + 6 + Math.sin(Math.PI * k) * (M.arrow ? 3 : 5), z); }
          if (k >= 1 && M.hit !== i) { M.hit = i; if (M.arrow) thud(M.B[0], M.B[1], 0); else boom(M.B[0], M.B[1], Math.max(10, M.w * 1.2), false); } }); }
      drawBolts(i, u);
      { const uu = u == null ? 1 : u; let fxn = 0;
        // 돌진(dash): t 전에는 제자리(웅크림) 또는 from 자리로 옮겨 감 → 0.2 동안 일직선으로 빠르게 → 지나간 길에 띠가 남았다 옅어짐
        STEPS.forEach((x, k) => { if (x.dashE) x.dashE.forEach((D0, e) => { const LG = D0.legs || [D0]; if (k !== i || i === 0) { LG.forEach(D => { D.trail.visible = false; }); return; }
          const g = e.g, ud = g.userData; let ai = 0; LG.forEach((D, j) => { if (uu >= D.t) ai = j; }); // 여러 번 돌진이면 지금 달리는 구간
          LG.forEach((D, j) => { const tr = D.trail, t0 = D.t, t1 = t0 + 0.2, f = clamp01((uu - t0) / 0.2), w = f * f * (3 - 2 * f), L = Math.hypot(D.B[0] - D.A[0], D.B[1] - D.A[1]); let p;
            if (uu < t0 && D.pre) { const k2 = easeIO(clamp01(uu / Math.max(0.05, t0 - 0.06))); p = [D.pre[0] + (D.A[0] - D.pre[0]) * k2, D.pre[1] + (D.A[1] - D.pre[1]) * k2]; }
            else p = [D.A[0] + (D.B[0] - D.A[0]) * w, D.A[1] + (D.B[1] - D.A[1]) * w];
            if (j === ai) { g.position.y += heightAt(p[0], p[1]) - heightAt(g.position.x, g.position.z); g.position.x = p[0]; g.position.z = p[1]; // 높이는 지형 차이만 (떠나기 · 날기 높이는 그대로)
              const cr = uu < t0 && uu > t0 - 0.16 && !REDUCED ? Math.sin(Math.PI * (uu - t0 + 0.16) / 0.16) : 0; if (cr) g.scale.y *= 1 - 0.12 * cr; } // 출발 직전 움츠림
            tr.visible = uu >= t0 && w * L > 0.5; if (tr.visible) { tr.position.set(p[0], heightAt(p[0], p[1]) + 0.45, p[1]); tr.scale.y = Math.max(0.5, w * L); tr.material.opacity = uu < t1 ? 0.55 : 0.55 * (1 - clamp01((uu - t1) / 0.4)); tr.visible = tr.material.opacity > 0.01; }
            const key = j ? i + j / 100 : i; if (f >= 1 && !(ud.dashL || (ud.dashL = {}))[key]) { ud.dashL[key] = 1; if (j === 0) ud.dashl = i; thud(D.B[0], D.B[1], ((items[e.idx] || {}).r || 11) >= 9 ? 1 : 0); } if (f < 1 && ud.dashL && ud.dashL[key]) { ud.dashL[key] = 0; if (j === 0 && ud.dashl === i) ud.dashl = null; } }); }); });
        // 순간이동(tp · blink): t 부터 옛 자리에서 빛기둥과 함께 작아져 사라짐 → 잠깐 뒤 새 자리에서 빛기둥과 함께 나타남
        STEPS.forEach((x, k) => { if (x.tpE) x.tpE.forEach((P0, e) => { const [fa, fb] = P0.fx; if (k !== i || i === 0) { fa.visible = fb.visible = false; return; }
          const g = e.g, t = P0.t, k1 = clamp01((uu - t) / 0.16), k2 = clamp01((uu - t - 0.22) / 0.16), at2 = uu < t && P0.W ? alongPath(P0.W, easeIO(clamp01(uu / Math.max(0.05, t - 0.04)))) : uu < t + 0.19 ? P0.A : P0.B;
          g.position.y += heightAt(at2[0], at2[1]) - heightAt(g.position.x, g.position.z); g.position.x = at2[0]; g.position.z = at2[1];
          const sc = uu < t ? 1 : uu < t + 0.19 ? 1 - easeIO(k1) : easeIO(k2); if (g.visible) g.scale.multiplyScalar(Math.max(0.001, sc));
          const flash = (G2, p, xz) => { G2.visible = !REDUCED && p > 0 && p < 1; if (!G2.visible) return; const a = Math.sin(Math.PI * p); G2.position.set(xz[0], heightAt(xz[0], xz[1]), xz[1]);
            const [c1, rg] = G2.userData.parts; c1.material.opacity = (P0.r ? 0.32 : 0.55) * a; c1.scale.set(1 - 0.5 * p, 0.4 + 0.8 * a, 1 - 0.5 * p); rg.material.opacity = 0.85 * a; rg.scale.setScalar(0.6 + 0.9 * p); };
          flash(fa, (uu - t + 0.04) / 0.3, P0.A); flash(fb, (uu - t - 0.18) / 0.32, P0.B);
          const ud = g.userData; if (k2 >= 1 && ud.tpl !== i) { ud.tpl = i; thud(P0.B[0], P0.B[1], 0); } if (k2 < 1 && ud.tpl === i) ud.tpl = null; }); });
        // 유닛 넉백(kb who 에 유닛 이름): t0 까지는 원래 걸음(bm) → 그 자리에서 밀려 미끄러짐(빨리 출발해 서서히 멈춤) · 몸이 살짝 뒤로 젖혀짐 · 그동안 몸을 돌리지 않음
        unitsE.forEach(e => { const KB = i > 0 && STEPS[i] && STEPS[i].kbU && STEPS[i].kbU.get(e), g = e.g, ud = g.userData;
          if (!KB) { if (ud.kbNow) { ud.kbNow = 0; g.rotation.x = 0; if (!ud.dpose) g.rotation.z = 0; } return; }
          const S = STEPS[i].kbS; let p;
          if (uu < S.t0) { const a = e.upos[i - 1], f = easeIO(clamp01(uu / Math.max(0.05, S.t0))); p = [a[0] + (KB.s[0] - a[0]) * f, a[1] + (KB.s[1] - a[1]) * f]; ud.kbNow = 0; g.rotation.x = 0; }
          else { const k = clamp01((uu - S.t0) / Math.max(0.05, S.t1 - S.t0)), b = KB.pts[KB.pts.length - 1], dx = b[0] - KB.s[0], dz = b[1] - KB.s[1], L = Math.hypot(dx, dz) || 1, a = REDUCED ? 0 : 0.22 * Math.sin(Math.PI * k), c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y);
            p = alongPath([KB.s, ...KB.pts], easeO(k)); ud.kbNow = k < 1 ? 1 : 0; // 미는 쪽 반대로 젖힘(몸 기준 앞뒤 · 좌우로 나눠서)
            const fx = dx / L * a, fz = dz / L * a; g.rotation.x = -(fx * s + fz * c); if (!ud.dpose) g.rotation.z = fx * c - fz * s; }
          g.position.y += heightAt(p[0], p[1]) - heightAt(g.position.x, g.position.z); g.position.x = p[0]; g.position.z = p[1]; });
        // 여러 번 맞음(hits): 타마다 대상 둘레 고리가 퍼지고 몸이 번쩍
        { const H = i > 0 && STEPS[i] && STEPS[i].hitsS; if (H) for (let k = 0; k < H.n; k++) { const p = (uu - (H.t + k * H.gap)) / H.len; if (p < 0 || p >= 1) continue;
          H.on.forEach(tg => { let x, z, big = 1; if (typeof tg === 'string') { const pw = pawns[tg], ue = !pw && unitBy(tg), g = pw ? pw.g : ue && ue.g; if (!g || !g.visible) return; x = g.position.x; z = g.position.z; if (ue) big = Math.max(1, ((items[ue.idx] || {}).r || 11) / 7); } else { const q = ptOf(tg); if (!q) return; [x, z] = q; }
            fxAt(fxn++, x, z, H.c, (5 + p * 8) * big, 0.95 * (1 - p), 6 * big * (1 + p * 0.3), 8 * big); }); } }
        // 쓰러짐(down) · 일어남(up): 옆으로 넘어가 누운 채 · 사람은 회색 · 이름표는 누운 몸 위에 바로 서 있게
        if (HASDOWN) ENT.forEach(e => { if (e.kind !== 'pawn' && e.kind !== 'unit') return; const g = e.g, ud = g.userData, s0 = i > 0 ? downAt(e, i - 1) : downAt(e, -1), s1 = downAt(e, i);
          let k = s1 && !s0 ? easeO(clamp01((uu - 0.15) / 0.45)) : !s1 && s0 ? 1 - easeIO(clamp01((uu - 0.2) / 0.5)) : s1 ? 1 : 0;
          if (!g.visible) k = 0; if (!k && !ud.dpose) return;
          const pw = e.kind === 'pawn', dir = ud.fallDir || (ud.fallDir = e.idx % 2 ? 1 : -1), th = dir * k * (pw ? 1.45 : 1.3);
          // 몸만 눕힘: 몸(말 = 받침 · 몸통 · 머리, 유닛 = 이름표 말고 전부)을 안쪽 묶음으로 옮겨 그 묶음만 돌림 → 이름표 · 징 · 외생기 아이콘은 곧게 서 있음
          const PG = poseG(g, pw);
          PG.rotation.z = th; PG.position.y = pw ? Math.sin(Math.abs(th)) * 4.2 : -k * 1.5;
          g.children.forEach(c => { if (!c.isSprite) return; const q = c.userData.dp0 || (c.userData.dp0 = c.position.clone()); c.position.set(q.x, q.y * (1 - (pw ? 0.3 : 0.35) * k), q.z); });
          if (pw) { const P0 = pawns[e.role]; if (P0) { const m = P0.mat, c0 = ud.col0 || (ud.col0 = m.color.clone()); m.color.copy(c0).lerp(GRAY, 0.8 * k); } }
          if (!pw && s1 !== s0 && i > 0) { const land = s1 ? k >= 1 : k <= 0; if (land && ud.dthud !== i) { ud.dthud = i; thud(g.position.x, g.position.z, s1 ? 0 : 1); } if (!land && ud.dthud === i) ud.dthud = null; }
          ud.dpose = k > 0 ? 1 : 0; ud.down = k >= 0.5;
          if (!k) { PG.rotation.z = 0; PG.position.y = 0; g.children.forEach(c => { if (c.isSprite && c.userData.dp0) c.position.copy(c.userData.dp0); }); if (ud.col0 && pawns[e.role]) pawns[e.role].mat.color.copy(ud.col0); } });
        // 먹힘(eat): 대상이 먹는 쪽 지금 자리로 빨려 들어가며 작아져 사라짐 → 먹은 쪽이 꿀꺽 커짐(그 뒤 단계에도 큰 채로)
        if (EATS.length) { const grown = new Map();
          EATS.forEach(({ k, by, t, E }) => { if (i > k) { t.g.visible = false; if (!grown.has(E)) grown.set(E, [by, E.g]); return; } if (i < k) return;
            const p = clamp01((uu - E.t) / 0.4); if (p <= 0) return; const a = t.g.position, b = by.g.position, q = p * p;
            const x = a.x + (b.x - a.x) * q, z = a.z + (b.z - a.z) * q; t.g.position.set(x, a.y + Math.sin(Math.PI * p) * 6, z); t.g.scale.multiplyScalar(Math.max(0.001, Math.pow(1 - p, 1.3)));
            t.g.rotation.y += p * 4; if (p >= 1) t.g.visible = false;
            const fz = clamp01((uu - E.t - 0.4) / 0.25); if (!grown.has(E)) grown.set(E, [by, 1 + (E.g - 1) * (fz > 0 ? backO(fz) : 0)]);
            if (fz > 0 && fz < 1 && E.tg[0] === t) { const r = ((items[by.idx] || {}).r || 11); fxAt(fxn++, b.x, b.z, '#ffd36a', r * (0.9 + fz * 1.2), 0.85 * (1 - fz), 0, 0); } });
          const mul = new Map(); grown.forEach(([by, m]) => mul.set(by, (mul.get(by) || 1) * m)); mul.forEach((m, by) => { if (m !== 1) by.g.scale.multiplyScalar(m); }); }
        // 몸 색 바꾸기(recolor): 앞 단계 색 → 이번 단계 색 (t 부터 0.35 동안 · 바뀔 때 그 색 고리가 퍼짐)
        if (HAS17.rc) unitsE.forEach(e => { const g = e.g, ud = g.userData; const A = i > 0 ? stAt('rcE', e, i - 1, e.rc0) : e.rc0, B = stAt('rcE', e, i, e.rc0), F = i > 0 && STEPS[i].rcE && STEPS[i].rcE.get(e);
          const cOf = P => P && P.c ? P : null, a = cOf(A), b = cOf(B), q = F && (a ? a.c + a.k : '') !== (b ? b.c + b.k : '') ? clamp01((uu - F.t) / 0.35) : 1, key = (a ? a.c + a.k : '-') + '|' + (b ? b.c + b.k : '-') + '|' + q.toFixed(3);
          if (ud.rcKey !== key) { ud.rcKey = key; paintApply(ud.pmesh, a, b, q); }
          if (F && q > 0 && q < 1 && g.visible) { const r = (items[e.idx] || {}).r || 11; fxAt(fxn++, g.position.x, g.position.z, (b && b.c) || '#ffffff', r * (0.8 + q * 1.3), 0.75 * (1 - q), r * 0.6 * Math.sin(Math.PI * q), r * 0.7); } });
        // 크기 바꾸기(size): 앞 단계 크기 → 이번 단계 크기 (t 부터 0.45 동안 · 살짝 튕김)
        if (HAS17.sz) unitsE.forEach(e => { const g = e.g; if (!g.visible) return; const A = i > 0 ? stAt('szE', e, i - 1, null) : null, B = stAt('szE', e, i, null), sa = A ? A.s : 1, sb = B ? B.s : 1; if (sa === 1 && sb === 1) return;
          const F = i > 0 && STEPS[i].szE && STEPS[i].szE.get(e), q = F && sa !== sb ? clamp01((uu - F.t) / 0.45) : 1; g.scale.multiplyScalar(Math.max(0.05, sa + (sb - sa) * (q < 1 ? backO(q) : 1))); });
        // 돌기(spin) · 몸짓(pose) · 가만히 · 꿈틀(idle): 몸 묶음만 돌림 (쓰러져 있는 동안은 안 함)
        if (HAS17.mo) unitsE.forEach(e => { const g = e.g, ud = g.userData, o = items[e.idx] || {};
          const idl = stAt('idleE', e, i, /^(still|wiggle)$/.test(o.idle || '') ? o.idle : ''); ud.still = idl === 'still' && !REDUCED;
          const S = i > 0 && STEPS[i].spinE && STEPS[i].spinE.get(e), P = i > 0 && STEPS[i].poseE && STEPS[i].poseE.get(e);
          if (ud.dpose || !g.visible || (!S && !P && idl !== 'wiggle') || REDUCED) { if (ud.mo17 && !ud.dpose) { const PG = ud.pose; if (PG) { PG.rotation.set(0, 0, 0); PG.position.set(0, 0, 0); } } ud.mo17 = 0; return; }
          const PG = poseG(g, false), top = ud.mdTop || 24; let rx = 0, ry = 0, rz = 0, lift = 0, hc = 0;
          if (S) { const L = S.axs.length, q = clamp01((uu - S.t) / S.d) * L; S.axs.forEach((ax, k) => { const a = easeIO(clamp01(q - k)) * S.n * Math.PI * 2; if (ax === 'v') { rx += a; hc = top * 0.5; } else ry += a; }); }
          if (P && P.to === 'windup') { const t0 = Math.max(0.1, P.t), a = uu < t0 ? easeO(uu / t0) : 0, b = uu >= t0 ? clamp01((uu - t0) / 0.12) : 0, c2 = uu >= t0 + 0.12 ? easeIO(clamp01((uu - t0 - 0.12) / Math.max(0.05, 0.98 - t0 - 0.12))) : 0;
            const back = uu < t0 ? a : 1 - b; rx += -0.32 * back + (b > 0 ? 0.3 * Math.sin(Math.PI * 0.5 * b) * (1 - c2) : 0); ry += -0.55 * back + (b > 0 ? 0.3 * b * (1 - c2) : 0); }
          if (P && P.to === 'raise') { const nx = STEPS[i + 1] && STEPS[i + 1].poseE && STEPS[i + 1].poseE.get(e), up = easeO(clamp01(uu / 0.3)) * (nx && nx.to === 'raise' ? 1 : 1 - easeIO(clamp01((uu - 0.86) / 0.14)));
            rx += -0.28 * up; lift += top * 0.14 * up; }
          if (idl === 'wiggle') { const t = performance.now() / 1000 + e.idx; rz += Math.sin(t * 6.5) * 0.08; rx += Math.sin(t * 4.3 + 1) * 0.05; }
          PG.rotation.set(rx, ry, rz); v17.set(0, hc, 0).applyEuler(PG.rotation); PG.position.set(-v17.x, hc - v17.y + lift, -v17.z); ud.mo17 = 1; });
        // 모양 바뀜(form): 옛 모양이 옆으로 퍼지며 주저앉고 → 물보라 고리 → 새 모양이 솟아오름 · 이름표도 새 키에 맞춰 오르내림
        FORMS.forEach((M, e) => { const g = e.g, a = formAt(e, Math.max(0, i - 1)), b = formAt(e, i), F = i > 0 && STEPS[i].formE && STEPS[i].formE.get(e), lab = g.userData.mdLab;
          const A = M.get(a) || M.get(''), Bf = M.get(b) || A; let top;
          M.forEach(m => { m.W.visible = false; m.W.scale.set(1, 1, 1); m.W.rotation.y = 0; });
          if (!F || A === Bf) { Bf.W.visible = true; top = Bf.top;
            if (F && F.lb != null && F.to === undefined && g.visible) { const p = clamp01((uu - F.t) / 0.45); if (p > 0 && p < 1) { const r = (items[e.idx] || {}).r || 11; fxAt(fxn++, g.position.x, g.position.z, F.c || '#ffe08a', r * (0.9 + p * 1.2), 0.8 * (1 - p), r * 0.7 * Math.sin(Math.PI * p), r * 0.8); } } } // 이름만 바뀜: 반짝 고리만
          else { const p = clamp01((uu - F.t) / 0.55), p1 = easeIO(clamp01(p / 0.5)), q = clamp01((p - 0.32) / 0.68), s = backO(q);
            if (p1 < 1) { A.W.visible = true; A.W.scale.set(1 + 0.35 * p1, Math.max(0.001, 1 - p1), 1 + 0.35 * p1); A.W.rotation.y = p1 * 1.2; }
            if (q > 0) { Bf.W.visible = true; Bf.W.scale.set(Math.max(0.001, s), Math.max(0.001, s), Math.max(0.001, s)); Bf.W.rotation.y = -(1 - q) * 1.2; }
            top = A.top + (Bf.top - A.top) * easeIO(q);
            if (p > 0 && p < 1 && g.visible) { const r = (items[e.idx] || {}).r || 11; fxAt(fxn++, g.position.x, g.position.z, F.c || '#9ad8ff', r * (0.8 + p * 1.5), 0.85 * (1 - p), r * 0.9 * Math.sin(Math.PI * p), r * 0.8); } }
          if (lab) lab.position.y = top + 6;
          { const nl = g.userData.nameLab, la = formLbAt(e, Math.max(0, i - 1)), lb2 = formLbAt(e, i); if (nl && (la != null || lb2 != null)) { const pq = F && la !== lb2 ? clamp01((uu - F.t) / 0.55) : 1; relabel(g, pq < 0.5 ? la : lb2); } } });
        // 보호막 돔(dome): 바닥 고리 → 반구가 솟음(사람 · 유닛을 따라감) · 깨지는 단계엔 금이 번쩍이다 조각이 흩어짐
        DOMES.forEach(D => { if (i < D.k0 || i > D.k1 || (D.g && !D.g.visible)) { if (D.o) D.o.g.visible = false; return; }
          const q = i === D.k0 ? easeO(clamp01((uu - D.t0) / 0.3)) : 1, p = i === D.k1 ? (uu - D.tb) / 0.5 : -1; if (q <= 0 || p >= 1) { if (D.o) D.o.g.visible = false; return; }
          const O = domeObj(D), x = D.g ? D.g.position.x : D.pt[0], z = D.g ? D.g.position.z : D.pt[1], r = D.r; O.g.visible = true; O.g.position.set(x, heightAt(x, z) + 0.3, z);
          const whole = p < 0, crack = i === D.k1 && p < 0 && uu > D.tb - 0.18 && !REDUCED ? 0.5 + 0.5 * Math.sin((uu - D.tb) * 90) : 0;
          [O.shell, O.wire, O.rim].forEach((m, j) => { m.visible = whole; m.material.opacity = O.op[j] * (j === 2 ? 1 : q) * (1 + crack * (j === 1 ? 1 : 0.6)); });
          O.shell.scale.set(r, r * q, r); O.wire.scale.set(r, r * q, r); O.rim.scale.setScalar(r * (0.6 + 0.4 * q));
          O.shards.forEach(m => { m.visible = !whole; if (whole) return; const d = m.userData.dir, e2 = easeO(p), k = r * (0.75 + 0.9 * e2);
            m.position.set(d[0] * k, r * d[1] * 0.85 + p * r * 0.5 - p * p * r * 1.3, d[2] * k); m.scale.setScalar(m.userData.s * (1 - 0.4 * p)); m.rotation.set(p * 6 + d[0] * 3, p * 5, d[2] * 4); m.material.opacity = 0.9 * (1 - p); });
          if (!whole) fxAt(fxn++, x, z, D.c, r * (1 + p * 0.8), 0.9 * (1 - p), r * 0.7 * (1 - p), r * 0.5); });
        // 올라타기(ride): 등 위에선 유닛 지금 자리 + off · 오르내리는 단계엔 포물선으로 뛰어오름 / 뛰어내림
        //   등 위 자리(off)는 탄 순간 유닛 방향 기준 → 유닛이 몸을 돌리면 탄 사람 · 물건도 등 위에서 같이 돎
        //   유닛(등껍질 등)은 그 단계에 처음 나타나면 바로 등 위에 생김(뛰어오르지 않음)
        if (HASRIDE) [...pawnsE, ...unitsE].forEach(pe => { const R1 = rideAt(pe, i), R0 = i > 0 ? rideAt(pe, i - 1) : null; if (!R1 && !R0) return; const g = pe.g, isU = pe.kind === 'unit';
          const yawOf = R => R.ue.g.userData.yaw != null ? R.ue.g.userData.yaw : R.ue.g.rotation.y;
          const dYaw = R => { if (R.yaw0 == null) R.yaw0 = yawOf(R); return yawOf(R) - R.yaw0; };
          const backY = R => R.ue.g.position.y + (R.y === 'top' ? roofY(R) : R.y != null ? R.y : (R.ue.g.userData.mdTop || 20) * 0.85) * R.ue.g.scale.y, at2 = R => { const d = dYaw(R), c = Math.cos(d), s = Math.sin(d); return [R.ue.g.position.x + R.off[0] * c + R.off[1] * s, R.ue.g.position.z + R.off[1] * c - R.off[0] * s]; };
          const P0 = isU ? e2 => e2.upos : e2 => e2.pos;
          if (R1 && (!R0 || R0.ue !== R1.ue)) R1.yaw0 = yawOf(R1); // 오르는 단계 동안엔 기준 방향을 계속 새로 잡음 → 다 올라선 뒤부터 유닛 회전을 따라감
          let x, y, z;
          if (R1 && R0 && R1.ue === R0.ue) { const s0 = at2(R0), s1 = at2(R1), f = R1 === R0 ? 1 : easeIO(uu); x = s0[0] + (s1[0] - s0[0]) * f; z = s0[1] + (s1[1] - s0[1]) * f; y = backY(R1); }
          else if (isU && R1 && !R0 && pe.at === i) { [x, z] = at2(R1); y = backY(R1); }
          else { const f = easeIO(clamp01((uu - 0.1) / 0.6)), pa = R0 ? at2(R0) : P0(pe)[i - 1] || P0(pe)[i], pb = R1 ? at2(R1) : P0(pe)[i], ya = R0 ? backY(R0) : heightAt(pa[0], pa[1]), yb = R1 ? backY(R1) : heightAt(pb[0], pb[1]);
            x = pa[0] + (pb[0] - pa[0]) * f; z = pa[1] + (pb[1] - pa[1]) * f; y = ya + (yb - ya) * f + Math.sin(Math.PI * f) * 14; }
          if (isU) y += g.userData.fy || 0; // 처음 나타날 때 솟아오름 · 떨어짐 효과는 등 높이 위에서
          g.position.set(x, y, z); g.userData.hy = y; });
        // 사람 상태(17-d P5): 변신(form) · 떠오름(float) · 튕겨 오름(toss) · 사라짐/다시 나타남(hide/show) · 반투명(dim)
        if (HASPST) { const tNow = REDUCED ? 0 : performance.now() / 1000;
          pawnsE.forEach(pe => { const P = pawns[pe.role]; if (!P) return; const g = pe.g;
            // 변신: 몸(받침 · 몸통 · 머리)을 감추고 변신 모양 · 바뀌는 단계엔 옛 모양이 줄고 → 연기 고리 → 새 모양이 커짐
            const fa = i > 0 ? stAt('pformE', pe, i - 1, null) : stAt('pformE', pe, 0, null), fb = stAt('pformE', pe, i, null), na = fa ? fa.to : '', nb = fb ? fb.to : '';
            if (na || nb || PFORM.has(pe)) { const F = i > 0 && STEPS[i].pformE && STEPS[i].pformE.get(pe); (PFORM.get(pe) || new Map()).forEach(O => { O.W.visible = false; });
              const show = (nm, k) => { if (k <= 0.001) return; if (!nm) { P.body.forEach(m => { m.visible = true; m.scale.setScalar(k); }); return; } const O = pFormObj(pe, nm); O.W.visible = true; O.W.scale.setScalar(k); };
              P.body.forEach(m => { m.visible = false; m.scale.setScalar(1); });
              if (!F || na === nb) show(nb, 1);
              else { const p = clamp01((uu - F.t) / 0.5); show(na, 1 - easeIO(clamp01(p / 0.45))); show(nb, backO(clamp01((p - 0.35) / 0.65)));
                if (p > 0 && p < 1 && g.visible) fxAt(fxn++, g.position.x, g.position.z, F.c || '#e8d8ff', 6 + p * 9, 0.85 * (1 - p), 7 * Math.sin(Math.PI * p), 8); } }
            // 떠오름 · 튕겨 오름
            const h0 = i > 0 ? stAt('flE', pe, i - 1, 0) : stAt('flE', pe, 0, 0), h1 = stAt('flE', pe, i, 0), fh = h0 + (h1 - h0) * easeIO(clamp01((uu - 0.1) / 0.5));
            const TS = i > 0 && STEPS[i].tossS && STEPS[i].tossS.S.has(pe) ? STEPS[i].tossS : null, tp = TS ? clamp01((uu - TS.t) / 0.5) : 0, th = TS ? Math.sin(Math.PI * tp) * TS.h : 0;
            const lift = fh > 0 ? fh + Math.sin(tNow * 2.2 + pe.idx) * 0.8 * Math.min(1, fh / 10) : 0;
            if (lift + th > 0.01) g.position.y += lift + th;
            if (TS && g.userData.tossL !== i && tp >= 1) { g.userData.tossL = i; thud(g.position.x, g.position.z, 0); } if (TS && tp < 1 && g.userData.tossL === i) g.userData.tossL = null;
            if (fh > 0.01 || th > 0.01 || PSHAD.has(pe)) { const m = pShadow(pe), up = lift + th; m.visible = g.visible && up > 0.5; if (m.visible) { m.position.set(g.position.x, heightAt(g.position.x, g.position.z) + 0.35, g.position.z); m.scale.setScalar(Math.max(0.45, 1 - up / 60)); m.material.opacity = 0.42 * Math.min(1, up / 6); } }
            // 반투명(안에 들어가 있음)
            if (HASDIM) { const d0 = i > 0 ? stAt('dimE', pe, i - 1, false) : stAt('dimE', pe, 0, false), d1 = stAt('dimE', pe, i, false), dk = d0 === d1 ? (d1 ? 1 : 0) : d1 ? easeIO(clamp01((uu - 0.2) / 0.5)) : 1 - easeIO(clamp01((uu - 0.2) / 0.5));
              const on = !FOCUS || pe.role === FOCUS; P.mat.opacity = (on ? 1 : 0.22) * (1 - 0.68 * dk); P.tag.material.opacity = (on ? 1 : 0.3) * (1 - 0.45 * dk); } });
          // 사라짐 · 다시 나타남(사람 · 유닛 같이): fade = 작아지며 빛 고리 · dive = 땅 · 물속으로 가라앉음(물보라 고리)
          [...pawnsE, ...unitsE].forEach(e => { const H1 = stAt('hideE', e, i, null), H0 = i > 0 ? stAt('hideE', e, i - 1, null) : H1, s1 = !!(H1 && H1.h), s0 = !!(H0 && H0.h); if (!s0 && !s1) return;
            const g = e.g, M = (s1 !== s0 ? H1 : H0) || H1, p = s1 !== s0 ? clamp01((uu - M.t) / 0.45) : 1, k = s1 && s0 ? 0 : s1 ? 1 - easeIO(p) : easeIO(p);
            const isU = e.kind === 'unit', depth = isU ? (g.userData.mdTop || 24) * 1.15 : 26, r = isU ? ((items[e.idx] || {}).r || 11) : 6;
            if (M.m === 'dive') g.position.y -= (1 - k) * depth; else g.scale.multiplyScalar(Math.max(0.001, 0.15 + 0.85 * k));
            if (s1 !== s0 && p > 0 && p < 1 && (g.visible || k > 0)) fxAt(fxn++, g.position.x, g.position.z, M.m === 'dive' ? '#8ad0ff' : '#e8e0ff', r * (0.9 + p * 1.2), 0.8 * Math.sin(Math.PI * p), M.m === 'dive' ? 0 : r * 0.6 * Math.sin(Math.PI * p), r * 0.6);
            if (k <= 0.002) g.visible = false; if (!g.visible && PSHAD.has(e)) PSHAD.get(e).visible = false; }); }
        for (let k = fxn; k < FXP.length; k++) FXP[k].g.visible = false; }
      // 들고 다니기(carry · 유닛 on:'H1'): 머리 위에 붙어 같이 감 · 집는 단계엔 끝 무렵 들어 올리고 · 내려놓는 단계엔 끝 무렵 발밑에 내려놓음 (17-d P3)
      if (HASCARRY) { const uu = u == null ? 1 : u, top = c => c.pe.g.position.y + (c.y != null ? c.y : ((pawns[c.pe.role] || {}).topY || 27) + 1), onP = c => [c.pe.g.position.x + c.off[0], c.pe.g.position.z + c.off[1]];
        unitsE.forEach(e => { const C1 = carryAt(e, i), C0 = i > 0 ? carryAt(e, i - 1) : C1; if (!C1 && !C0) return; let x, y, z;
          if (C1 && C0 && C1.pe === C0.pe) { [x, z] = onP(C1); y = top(C1); }
          else { const f = easeIO(clamp01((uu - 0.55) / 0.4)), a = C0 ? onP(C0) : (e.upos[i - 1] || e.upos[i]), b = C1 ? onP(C1) : e.upos[i], ya = C0 ? top(C0) : heightAt(a[0], a[1]), yb = C1 ? top(C1) : heightAt(b[0], b[1]);
            x = a[0] + (b[0] - a[0]) * f; z = a[1] + (b[1] - a[1]) * f; y = ya + (yb - ya) * f + (C0 && C1 ? Math.sin(Math.PI * f) * 10 : 0); }
          e.g.userData.hy = y; e.g.position.set(x, y + (e.g.userData.fy || 0), z); }); }
      // 어그로: 그 단계까지 마지막으로 지정된 탱커
      let ag = agLocal || aggroOf();
      for (let j = 0; j <= i; j++) if (STEPS[j].aggro) ag = STEPS[j].aggro;
      setAggro(ag);
      // 짐승 모양 보스: 움직이는 중이면 가는 쪽, 서 있으면 어그로 탱커 쪽을 봄 (분신은 돌진 방향)
      ENT.forEach(e => { const B = e.kind === 'unit' && e.g.userData.beast; if (!B || e.g.userData.dpose) return; const g = e.g, lp = g.userData.lp || (g.userData.lp = g.position.clone());
        const dx = g.position.x - lp.x, dz = g.position.z - lp.z; lp.copy(g.position); let want = null; if (g.userData.kbNow) return; // 밀려 나는 중엔 몸을 돌리지 않음
        const FC = STEPS[i] && STEPS[i].face; // 장면별 보스 방향 고정: 각도(0=북, 시계방향) · 역할 · [x,y]
        const UF = ufaceAt(e, i); if (UF != null && !B.ghost && !(dx * dx + dz * dz > 0.01)) want = yawTo(g, UF); // 이 유닛만 따로(uface · look)
        // face:{'미완성 억압자':'T2', '억압자':'T1'} = 이 장면만 유닛마다 따로(적힌 유닛만 · 값은 uface 와 같음: 각도 · 롤 · 유닛 · [x,y] · 'away:이름')
        const FCo = FC && typeof FC === 'object' && !Array.isArray(FC) ? FC : null;
        if (FCo) { const o = items[e.idx] || {}, v = FCo[o.b] !== undefined ? FCo[o.b] : FCo[String(o.b || '').replace(/#\d+$/, '')]; if (v != null && !B.ghost && !(dx * dx + dz * dz > 0.01)) want = yawTo(g, v); }
        else if (want == null && FC != null && !B.ghost && !(dx * dx + dz * dz > 0.01)) {
          if (typeof FC === 'number') { const r = FC * Math.PI / 180; want = Math.atan2(Math.sin(r), -Math.cos(r)); }
          else if (typeof FC === 'string' && pawns[FC]) { const q = pawns[FC].g.position; want = Math.atan2(q.x - g.position.x, q.z - g.position.z); }
          else if (Array.isArray(FC)) want = Math.atan2(FC[0] - g.position.x, FC[1] - g.position.z);
        }
        if (want != null) {}
        else if (dx * dx + dz * dz > 0.01) want = Math.atan2(dx, dz);
        else if (!B.ghost && pawns[ag] && HASRIDE && [i, i - 1].some(k => { const pa = pawnsE.find(p => p.role === ag), R = pa && k >= 0 && rideAt(pa, k); return R && R.ue === e; })) {} // 어그로 탱커가 내 등 위에 있으면 그쪽으로 돌지 않음(타고 있는 사람과 같이 빙빙 도는 것 막기)
        else if (!B.ghost && pawns[ag]) { const q = pawns[ag].g.position; if (Math.hypot(q.x - g.position.x, q.z - g.position.z) > 2) want = Math.atan2(q.x - g.position.x, q.z - g.position.z); }
        else if (B.ghost && g.userData.yaw == null) want = Math.atan2(-g.position.x, -g.position.z);
        if (want == null) return; const cur = g.userData.yaw == null ? want : g.userData.yaw; let d = want - cur; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
        g.userData.yaw = u >= 1 && !B.ghost ? cur + d * 0.35 : cur + d * 0.2; g.rotation.y = g.userData.yaw; g.userData.yawWant = want; });
      // 짐승 모양이 아닌 쫄 · 구슬도 uface/look 이 있으면 그쪽으로 천천히 돎(프레임마다 조금씩 · 아래 그리기 루프)
      ENT.forEach(e => { if (e.kind !== 'unit' || e.g.userData.beast) return; const ud = e.g.userData, FC1 = STEPS[i] && STEPS[i].face, o1 = items[e.idx] || {},
          FV = FC1 && typeof FC1 === 'object' && !Array.isArray(FC1) ? (FC1[o1.b] !== undefined ? FC1[o1.b] : FC1[String(o1.b || '').replace(/#\d+$/, '')]) : undefined, UF = FV != null ? FV : ufaceAt(e, i);
        if (UF == null) { if (ud.uyaw) ud.yawWant = 0; return; } const want = yawTo(e.g, UF); if (want == null) return;
        ud.uyaw = 1; if (ud.yaw == null) { ud.yaw = want; e.g.rotation.y = want; } ud.yawWant = want; });
      { const M0 = (STEPS[i] && STEPS[i].mk) || [];
        const mk = Array.isArray(M0) ? M0 : Object.keys(M0), cnt = Array.isArray(M0) ? {} : M0; // mk:{T1:3} = 겹침 숫자 · mk:{D1:'+',D4:'−'} = 보석 옆 글자(자석 극 등)
        Object.keys(pawns).forEach(r => { const on = mk.includes(r), col = mkColOf(STEPS[i], r); let g = MKG[r + col]; // mkc:{D1:'#d24545',D4:'#3d8fe0'} = 사람마다 다른 색
          if (on && !g) { const pw = pawns[r]; g = MKG[r + col] = gem(col); g.userData.y = pw.topY + 3; pw.g.add(g); }
          Object.keys(MKG).forEach(k => { if (k.startsWith(r + '#')) MKG[k].visible = on && k === r + col; });
          const pw = pawns[r], n = on && cnt[r] ? String(cnt[r]) : ''; // 겹침 숫자: 보석 옆에 작게
          if (pw.stk && pw.stk.userData.n !== n + col) { pw.g.remove(pw.stk); pw.stk = null; }
          if (n && !pw.stk) { pw.stk = label(n, { color: '#fff', bg: col, size: 8 }); pw.stk.userData.n = n + col; pw.stk.position.set(7, pw.topY + 5, 4); pw.g.add(pw.stk); pw.stk.updateWorldMatrix(true, false); } });
        // 쫄 · 보스 머리 위 징(17-d P3): mk:['에테르 쫄'] | {'민달팽이#2':2} + mkc → 이름표 위에 보석(색) + 옆에 숫자 · 다음 단계 mk 에 없으면 사라짐
        const um = new Map(); mk.forEach(k => { if (pawns[k]) return; const e = unitBy(k); if (e) um.set(e, k); });
        unitsE.forEach(e => { const k = um.get(e); let S = MKU.get(e); if (k == null && !S) return; if (!S) MKU.set(e, S = { gems: {}, stk: null });
          const on = k != null, col = on ? mkColOf(STEPS[i], k) : '', top = (e.g.userData.mdTop || 20) + 13;
          if (on && !S.gems[col]) { const g = gem(col); g.userData.y = top; e.g.add(g); S.gems[col] = g; }
          Object.entries(S.gems).forEach(([c, g]) => { g.visible = on && c === col; });
          const n = on && cnt[k] != null && cnt[k] !== '' && typeof cnt[k] !== 'boolean' ? String(cnt[k]) : '';
          if (S.stk && S.stk.userData.n !== n + col) { e.g.remove(S.stk); S.stk = null; }
          if (n && !S.stk) { S.stk = label(n, { color: '#fff', bg: col, size: 8 }); S.stk.userData.n = n + col; S.stk.position.set(7, top + 2, 0); e.g.add(S.stk); S.stk.updateWorldMatrix(true, false); } }); }
      drawFx2(i, u);
      showMit(STEPS[i] && STEPS[i].mit, u);
      // 딜 대상: seq 의 tg:'가루다' 또는 {D1:'흑마', '*':'왕'} → 롤에서 대상까지 빨간 점선. 다음 tg 가 나올 때까지 유지('' = 끔)
      drawTargets(tgAt(i));
    }
    // 외생기 아이콘: 머리 위(이름표보다 위)에 떠서 살짝 통통 튐
    const mitTex = {};
    function mitIcon(g, k) {
      if (g.userData.mitIcons[k]) return g.userData.mitIcons[k];
      const tex = mitTex[k] || (mitTex[k] = track(new T.TextureLoader().load('./assets/skills/' + k + '.png')));
      tex.colorSpace = T.SRGBColorSpace;
      const sp = new T.Sprite(track(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true })));
      sp.scale.set(9, 9, 1); sp.renderOrder = 20; sp.visible = false; g.add(sp);
      return (g.userData.mitIcons[k] = sp);
    }
    function showMit(list, u) {
      const by = {}; (list || []).forEach(m => (by[m.who] = by[m.who] || []).push(m.k));
      pawnsE.forEach(e => {
        const ic = e.g.userData.mitIcons; if (!ic) return;
        Object.values(ic).forEach(sp => { sp.visible = false; });
        (by[e.role] || []).forEach((k, n, arr) => { const sp = mitIcon(e.g, k); sp.visible = true; sp.position.set((n - (arr.length - 1) / 2) * 10, 30 + Math.sin(performance.now() / 180) * 0.8, 0); const sc = 9 * (0.6 + 0.4 * Math.min(1, (u == null ? 1 : u) * 3)); sp.scale.set(sc, sc, 1); });
      });
    }
    /* 딜 대상은 롤마다 이어짐: 그 단계 tg 에 적힌 롤만 바꾸고 나머지 롤은 앞 단계 대상을 그대로 유지
     *  tg:'가루다' = 딜러 넷(D1~D4)만 · {T2:'간수', '*':'왕'} = 적힌 롤 + '*'는 따로 안 적힌 딜러 · tg:'' / null = 전부 끔 · {D1:''} = D1만 끔 */
    let TGS = null;
    const tgAt = k => { if (!TGS) { TGS = []; let now = null; const DR = pawnsE.map(e => e.role).filter(r => /^D/.test(r));
        STEPS.forEach((x, j) => { const t = x.tg;
          if (t !== undefined) { if (!t) now = null;
            else { const add = typeof t === 'string' ? Object.fromEntries(DR.map(r => [r, t])) : t, nx = Object.assign({}, now);
              if (add['*'] !== undefined) DR.forEach(r => { if (!(r in add)) { if (add['*']) nx[r] = add['*']; else delete nx[r]; } });
              Object.entries(add).forEach(([r, v]) => { if (r === '*') return; if (v) nx[r] = v; else delete nx[r]; });
              now = Object.keys(nx).length ? nx : null; } }
          // 대상 유닛이 사라졌으면(gq · out · 앞 단계에 처치) 그 롤의 대상 선 · 딜 대상 글자도 끔 (17-d P3)
          if (now) { const nx = Object.assign({}, now); let ch = 0; Object.entries(nx).forEach(([r, v]) => { const ue = v && unitBy(v); if (ue && ue.goneAt != null && j > ue.goneAt) { delete nx[r]; ch = 1; } }); if (ch) now = Object.keys(nx).length ? nx : null; }
          TGS[j] = now; }); }
      return TGS[Math.max(0, Math.min(k, TGS.length - 1))] || null; };
    const tgPos = new Float32Array(16 * 6);
    const tgGeo = track(new T.BufferGeometry()); tgGeo.setAttribute('position', new T.BufferAttribute(tgPos, 3));
    const tgLine = new T.LineSegments(tgGeo, track(new T.LineDashedMaterial({ color: 0xff2d55, dashSize: 3, gapSize: 1.4, transparent: true, opacity: .95, depthTest: false })));
    tgLine.renderOrder = 5; G.floor.add(tgLine);
    function drawTargets(tg) {
      let n = 0;
      if (tg) {
        const map = typeof tg === 'string' ? { D1: tg, D2: tg, D3: tg, D4: tg } : tg;
        pawnsE.forEach(e => {
          const nm = map[e.role] != null ? map[e.role] : (map['*'] != null && /^D/.test(e.role) ? map['*'] : null);
          if (!nm || n >= 16 || !e.g.visible || e.g.userData.down) return;
          const u = unitBy(nm); if (!u || !u.g.visible || u.g.userData.air || u.g.userData.down) return; // 떠 있는 유닛(fly) · 쓰러진 유닛(down)은 대상 불가
          const a = e.g.position, b = u.g.position, k = n * 6;
          tgPos[k] = a.x; tgPos[k + 1] = 1.2; tgPos[k + 2] = a.z; tgPos[k + 3] = b.x; tgPos[k + 4] = 1.2; tgPos[k + 5] = b.z; n++;
        });
      }
      tgGeo.setDrawRange(0, n * 2); tgGeo.attributes.position.needsUpdate = true; tgLine.computeLineDistances(); tgLine.visible = n > 0;
    }
    // 이어지는 시전(cont): 강조 장면은 건너뛰고 앞뒤 공략 장면끼리 이음
    const HASCONT = STEPS.some(x => x.cont), realStep = k => STEPS[k] && STEPS[k].name !== '강조';
    const prevReal = k => { for (let j = k - 1; j >= 0; j--) if (realStep(j)) return j; return -1; }, nextReal = k => { for (let j = k + 1; j < STEPS.length; j++) if (realStep(j)) return j; return -1; };
    const castOf = k => k < 0 ? null : STEPS[k].cast || (STEPS[k].cont ? castOf(prevReal(k)) : null), sameCast = (a, b) => !!(a && b && a.name === b.name && a.boss === b.boss);
    function castView(i, u) { // → { c, f(막대 0~1), done, op }
      let k = i, uu = u;
      if (!realStep(i)) { const p = prevReal(i), nx = nextReal(i); if (p >= 0 && nx >= 0 && STEPS[nx].cont && castOf(p)) { k = p; uu = 1e9; } else return null; } // 사이에 낀 강조 장면: 앞 막대 그대로
      const c = castOf(k); if (!c) return null;
      let j0 = k; while (STEPS[j0].cont && prevReal(j0) >= 0 && sameCast(castOf(prevReal(j0)), c)) j0 = prevReal(j0);
      let j1 = k; for (let nx = nextReal(j1); nx >= 0 && STEPS[nx].cont && sameCast(castOf(nx), c); nx = nextReal(j1)) j1 = nx;
      let L = 1, pos = 0; for (let j = j0; j !== j1; j = nextReal(j)) L++; for (let j = j0; j !== k; j = nextReal(j)) pos++;
      const last = k === j1, end = k === 1 ? CAST_END || 0.4 : 0.45, fl = last ? clamp01(uu / end) : clamp01(uu), done = last && fl >= 1;
      const nx = nextReal(k), hold = last && nx >= 0 && !!STEPS[nx].cont && !!castOf(nx); // 다음 장면이 다른 시전으로 이어지면 막대가 사라지지 않음
      return { c, f: (pos + fl) / L, done, op: done && !hold ? clamp01(1 - (uu - end) / 0.5) : 1 }; }
    function renderCast(i, u, active) {
      let V = null;
      if (active && HASCONT) V = castView(i, u);
      else { const c = active && STEPS[i] && STEPS[i].cast; if (c) { const end = i === 1 ? CAST_END || 0.4 : 0.45, f = clamp01(u / end); V = { c, f, done: f >= 1, op: f >= 1 ? clamp01(1 - (u - end) / 0.5) : 1 }; } }
      if (!V) castEl.style.display = 'none';
      else {
        const c = V.c;
        castEl.style.display = 'block';
        castEl.classList.toggle('done', V.done);
        castEl.querySelector('small').textContent = c.boss ? `${String(c.boss).replace(/#\d+$/, "")} 시전` : '시전';
        castEl.querySelector('.nm').textContent = c.name;
        castEl.querySelector('.bar>i').style.width = (V.f * 100) + '%';
        castEl.style.opacity = V.op < 1 ? String(V.op) : '1';
      }
      hitsUI(i, u, active, !!V);
    }
    // 여러 번 맞음 배지: 처음엔 「×3」 → 맞을 때마다 「1 / 3」 「2 / 3」 … 하고 톡 커짐 · 시전 막대가 있으면 그 아래 · 화면 가장자리도 타마다 번쩍
    let hitsEl = null, hitsFired = { i: -1, k: 0 };
    function hitsUI(i, u, active, castOn) {
      const H = active && i > 0 && STEPS[i] && STEPS[i].hitsS; hitsEl = hitsEl || (stage && stage.querySelector('.a3d-hits')); // 다른 카드에서 만든 배지도 다시 씀
      if (!H || H.n < 2) { if (hitsEl) hitsEl.style.display = 'none'; }
      if (!H) { hitsFired = { i: -1, k: 0 }; return; }
      const uu = Math.min(1, u); let k = 0; for (let j = 0; j < H.n; j++) if (uu >= H.t + j * H.gap) k = j + 1;
      if (H.n >= 2) {
        if (!hitsEl) { hitsEl = document.createElement('b'); hitsEl.className = 'a3d-hits'; stage.appendChild(hitsEl); }
        hitsEl.style.display = 'flex'; hitsEl.style.setProperty('--a3d-hc', H.c);
        hitsEl.textContent = k ? `${k} / ${H.n}` : `×${H.n}`;
        hitsEl.style.top = castOn ? (castEl.offsetTop + castEl.offsetHeight + 8) + 'px' : '64px';
        const pk = k ? clamp01((uu - (H.t + (k - 1) * H.gap)) / 0.1) : 1; hitsEl.style.scale = String(1 + 0.28 * (1 - pk));
        hitsEl.style.marginLeft = castEl.style.marginLeft || '';
      }
      // 화면 가장자리 번쩍: 앞으로 재생할 때 새 타가 들어간 순간만 (첫 타는 tint 가 있으면 tint 가 맡음)
      if (hitsFired.i !== i || k < hitsFired.k) hitsFired = { i, k: 0 };
      if (k > hitsFired.k) { const tk = tintKind(STEPS[i].tint); if (!(k === 1 && (tk === 'hit' || tk === 'flash'))) flashPulse(tk === 'hit' ? (typeof STEPS[i].tint === 'string' ? STEPS[i].tint : STEPS[i].tint.c) : H.c); hitsFired.k = k; }
    }
    function flashPulse(c) { if (!stage) return; let fl = stage.querySelector('.a3d-flash'); if (!fl) { fl = document.createElement('i'); fl.className = 'a3d-flash'; stage.appendChild(fl); }
      const SP = Math.max(0.25, SPEED); fl.style.setProperty('--a3d-fc', c); fl.style.animationDuration = (0.6 / SP).toFixed(2) + 's'; fl.className = 'a3d-flash'; void fl.offsetWidth; fl.className = 'a3d-flash on hit'; }

    /* --- 카메라 시점 --- */
    let tween = null, zoomWant = null;
    function moveCam(pos, target, instant) {
      { const d = pos.distanceTo(target); controls.maxDistance = Math.max(620, d * 1.35); if (scene.fog) { scene.fog.near = controls.maxDistance + 20; scene.fog.far = controls.maxDistance + 880; } } // 폰 세로 화면처럼 기본 시점이 멀 때도 휠로 안 깨지게
      if (instant || REDUCED) { camera.position.copy(pos); controls.target.copy(target); controls.update(); return; }
      tween = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: target, s: performance.now(), d: 700 };
    }
    const fit = ([pos, tg]) => { const k = Math.max(1, 0.95 / camera.aspect); return [tg.clone().add(pos.clone().sub(tg).multiplyScalar(k)), tg]; };
    const VIEWS = {
      top: () => fit([V(0, 345, 0.01), V(0, 0, 0)]),
      quarter: () => fit([V(0, 185, 235), V(0, -6, 12)]),
      low: () => fit([V(-150, 55, 150), V(0, 8, 0)])
    };

    /* --- 롤 강조 (시점은 그대로) + 할 일 --- */
    function roleInfo(role, { editable } = {}) {
      if (!meta) return buildRoleInfo('', role);
      return buildRoleInfo(meta.key, role, { editable, onInput: v => {
        const cur = Object.assign({}, EDITS[meta.key]);
        cur._why = Object.assign({}, cur._why, { [role]: v });
        EDITS[meta.key] = cur; syncUI();
      } });
    }
    function applyFocus() {
      Object.entries(pawns).forEach(([r, o]) => {
        const on = !FOCUS || r === FOCUS;
        o.mat.opacity = on ? 1 : 0.22;
        o.tag.material.opacity = on ? 1 : 0.3;
        o.ringMat.opacity = r === FOCUS ? 0.9 : 0;
      });
      bar.querySelectorAll('button.role').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.role === FOCUS)));
      roleEl.innerHTML = '';
      // 왼쪽 아래 설명 칸은 노트 편집 중에만 ("왜?" 고치는 곳). 평소엔 팝오버·오른쪽 설명으로 충분
      const card = !!FOCUS && EDIT && !!meta;
      roleEl.classList.toggle('on', card);
      stage.querySelector('.a3d-hint').style.visibility = card ? 'hidden' : '';
      if (!card) return;
      roleEl.appendChild(roleInfo(FOCUS, { editable: EDIT && !!meta }));
    }
    // 마우스를 올리면 팝오버
    function showPop(role, x, y) {
      if (!role || !POP3D || !meta) { popEl.style.display = 'none'; popEl.dataset.role = ''; return; } // 시뮬레이터 전략엔 롤 설명이 없어서 팝오버 안 띄움
      if (popEl.dataset.role !== role) { popEl.innerHTML = ''; popEl.appendChild(roleInfo(role)); popEl.dataset.role = role; }
      popEl.style.display = 'block';
      const r = stage.getBoundingClientRect(), w = popEl.offsetWidth, h = popEl.offsetHeight;
      let lx = x - r.left + 16, ly = y - r.top + 16;
      if (lx + w > r.width - 8) lx = x - r.left - w - 16;
      if (ly + h > r.height - 8) ly = Math.max(8, r.height - h - 8);
      popEl.style.left = Math.max(8, lx) + 'px'; popEl.style.top = ly + 'px';
    }
    function setFocus(role) { FOCUS = FOCUS === role ? null : role; applyFocus(); }

    /* --- 툴바 --- */
    const btn = (txt, on, fn, cls) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; if (cls) b.className = cls; if (on != null) b.setAttribute('aria-pressed', String(on)); b.addEventListener('click', () => fn(b)); return b; };
    const grp = name => { const d = document.createElement('div'); d.className = 'a3d-grp'; d.innerHTML = `<span>${name}</span>`; bar.appendChild(d); return d; };

    /* 재생 */
    const BASE_MS = () => REDUCED ? 1 : 1000, HOLD_MS = () => REDUCED ? 700 : 450; // 스위치를 바꾸면 바로 반영
    let cur = 0, anim = null, playing = false; // 카드에서 3D를 열면 첫 장면부터
    const stepMs = i => BASE_MS() * (STEPS[i].dur || 1) / SPEED;
    const gp = grp('재생');
    let paused = 0, exiting = null;
    function togglePlay() {
      if (playing && !paused) {
        // 멈춤: 그 자리에서 정지. 연속 재생 중이면 공략 순서를 펼쳐서 지금 기믹 설명을 보여줌
        paused = performance.now();
        if (CONT && lineCount) { showSteps(); sideEl.classList.add('on'); sideBtn.setAttribute('aria-pressed', 'true'); }
        syncUI(); return;
      }
      if (paused) { const d = performance.now() - paused; if (anim) anim.s += d; if (exiting) exiting.s += d; paused = 0; syncUI(); return; }
      if (CONT) { contStep(1); return; }
      playing = true; startStep(cur >= LAST ? 0 : cur + 1);
    }
    // 전체·연속 재생: → 다음 장면 (기믹 끝이면 다음 기믹으로 이어서) · ← 이전 장면
    function contStep(d) {
      paused = 0;
      if (d > 0) {
        if (exiting) return;
        if (cur < LAST) { playing = true; startStep(cur + 1); return; }
        playing = true; exiting = { s: performance.now() }; syncUI(); return;
      }
      exiting = null; playing = false;
      if (cur > 0) { if (anim && !anim.rev) renderStep(cur, 1); pickLine = -1; anim = { i: cur, s: performance.now(), el: 0, rev: true }; cur -= 1; renderCast(0, 0, false); syncUI(); return; }
      go(-1, false, true);
    }
    const playBtn = btn('▶ 재생', null, togglePlay, 'play');
    gp.appendChild(playBtn);
    const stepBtns = STEPS.map((stp, i) => {
      const b = btn(`${i + 1} ${stp.name === String(i + 1) ? '' : stp.name}`.trim(), i === cur, () => { playing = false; paused = 0; exiting = null; CONT = false; startStep(i); });
      b.title = stp.cap; gp.appendChild(b); return b;
    });
    // 재생 속도 슬라이더: 로그 눈금이라 느린 쪽(0.1x~1x)이 절반 넘게 차지함 → 천천히 볼 때 세밀하게 조절
    const LMIN = Math.log10(0.1), LMAX = Math.log10(2);
    const spWrap = document.createElement('label'); spWrap.className = 'a3d-speed'; spWrap.title = '재생 속도 (0.1x ~ 2x) · 두 번 누르면 1x';
    const spLab = document.createElement('span'), sp = document.createElement('input');
    sp.type = 'range'; sp.min = '0'; sp.max = '1000'; sp.step = '1'; sp.setAttribute('aria-label', '재생 속도');
    const fmt = v => (v < 1 ? v.toFixed(2).replace(/0$/, '') : v.toFixed(1).replace(/\.0$/, '')) + 'x';
    const toPos = v => Math.round((Math.log10(v) - LMIN) / (LMAX - LMIN) * 1000);
    const setSpeed = v => {
      v = Math.max(0.1, Math.min(2, v)); if (Math.abs(v - 1) < 0.04) v = 1; // 1x 근처는 1x 에 붙음
      SPEED = +v.toFixed(3); if (anim) anim.s = performance.now() - anim.el / SPEED;
      spLab.textContent = '속도 ' + fmt(SPEED); sp.value = toPos(SPEED); sp.setAttribute('aria-valuetext', fmt(SPEED));
      try { localStorage.setItem('jamkeon.speed', String(SPEED)); } catch (e) {}
    };
    sp.addEventListener('input', () => { const old = anim ? anim.el : 0; if (anim) anim.el = old; setSpeed(Math.pow(10, LMIN + sp.value / 1000 * (LMAX - LMIN))); });
    sp.addEventListener('dblclick', () => setSpeed(1));
    sp.addEventListener('keydown', e => e.stopPropagation()); // 화살표 키는 슬라이더 조절 (기믹 넘기기 X)
    spWrap.append(spLab, sp); setSpeed(SPEED);
    gp.appendChild(spWrap);
    let contBtn = null, phBtn = null;
    if (allCards(items).length && meta) {
      const startCont = pid => {
        if (CONT && (CONT_PHASE || null) === pid) { CONT = false; CONT_PHASE = null; syncUI(); return; }
        CONT = true; CONT_PHASE = pid; CARRY = null;
        const first = pid ? U().PH.find(p => p.id === pid).cards[0].d : allCards(items)[0];
        if (first === items) { playing = true; paused = 0; exiting = null; startStep(0); syncUI(); }
        else open(first, { autoplay: true, keepCam: true });
      };
      phBtn = btn('', null, () => startCont(meta.ph.id));
      phBtn.title = '이 페이즈 첫 기믹부터 끝까지 이어서 재생';
      contBtn = btn('', null, () => startCont(null));
      contBtn.title = '처음 기믹부터 마지막까지 이어서 재생';
      gp.append(phBtn, contBtn);
    }
    // 공략 순서 문장 ↔ 재생 단계: 카드에 stepMap:[단계번호,...] 이 있으면 그걸 쓰고, 없으면 순서대로 고르게 나눔
    const lineCount = meta ? (meta.c.steps || []).length : (OPTS.steps || []).length;
    const lineStep = i => {
      if (LINEMAP[i] != null) return LINEMAP[i];
      const sqm = meta && meta.c.seqMap;
      if (sqm && sqm[i] != null) return Math.min(LAST, Math.max(0, FIRST_SEQ + sqm[i] - 1));
      const m = meta && meta.c.stepMap;
      if (m && m[i] != null) return Math.min(LAST, Math.max(0, m[i] - 1));
      return lineCount > 1 ? Math.round(i * LAST / (lineCount - 1)) : LAST;
    };
    let pickLine = -1;
    // 그 장면에서 켜지는 줄: 그 장면에 걸린 첫 줄, 없으면 그 앞 장면들에 걸린 마지막 줄
    const lineOnAt = (k, pick = -1) => {
      let on = -1;
      if (pick >= 0 && lineStep(pick) === k) on = pick;
      else { for (let i = 0; i < lineCount; i++) if (lineStep(i) === k) { on = i; break; } }
      if (on < 0) for (let i = 0; i < lineCount; i++) if (lineStep(i) <= k) on = i;
      return on;
    };
    function syncLines() {
      const on = lineOnAt(cur, pickLine);
      GLOW = on >= 0 && meta ? markRefs((meta.c.steps || [])[on]) : new Set();
      if (sideEl.dataset.mode !== 'steps') return;
      sideEl.querySelectorAll('ol.go li').forEach(li => li.classList.toggle('on', +li.dataset.i === on));
      const onLi = on >= 0 && sideEl.querySelector(`ol.go li[data-i="${on}"]`);
      if (onLi && !sideEl._hold && sideEl._lastOn !== on) { sideEl._lastOn = on; const sr = sideEl.getBoundingClientRect(), lr = onLi.getBoundingClientRect(); const top = sideEl.scrollTop + (lr.top - sr.top) - Math.max(16, (sr.height - lr.height) / 3); sideEl.scrollTo({ top: Math.max(0, top), behavior: REDUCED ? 'auto' : 'smooth' }); }
    }
    /* --- 단계 색(tint): 지금 보이는 단계(cur)에 맞춰 매 프레임 맞춤 → ← · → · ◀ · ▶ · 줄 클릭 · 되감기 어느 길로 와도 앞 단계 색이 안 남음
       색 = 피해(빨강 #f44 · 물 #9cf · 보라 #a6f · 흙 #c86 · 파랑 신호 등): 화면 가장자리 번쩍(0.7초, ×N 이면 N번)만 하고 사라짐 (계속 덮지 않음)
         시전이 있으면 + 시전자에게서 경기장 끝까지 퍼지는 충격파 + 맞는 사람마다 타격 · 전원이면 「전체 피해」 칩
         맞는 사람 = 머리 위 징(mk)이 이 색과 같으면 그 사람들만, 아니면 전원 (mk 가 힐 표시 같은 다른 뜻일 때)
       아주 밝은 색(#ffd · #ffe) = 하얀 번쩍(리밋 · 메가플레어 · 석화 빛): 짧게 밝아졌다 사라짐
       아주 어두운 색(암전 #300) = 그 단계 동안 계속 덮음
       거꾸로 돌아갈 때(← · ◀)는 번쩍 · 충격파를 다시 터뜨리지 않고, 계속 덮는 색만 그 단계에 맞춤 */
    var tintCur = -2, tintFx = [], tintChip = {}; // var: startStep 이 이 줄보다 먼저 불려도 됨
    const tintKind = T0 => { if (!T0) return null; const c = typeof T0 === 'string' ? T0 : T0.c; if (!c) return null; const col = new T.Color(); try { col.setStyle(c); } catch (e) { return 'wash'; }
      const hsl = {}; col.getHSL(hsl); return hsl.l > 0.82 ? 'flash' : hsl.l < 0.25 ? 'wash' : 'hit'; };
    // 「전체 피해」 칩 · 충격파는 장면 글이 정말 모두 맞는 기술일 때만 (피하는 기술에 색만 준 장면은 가장자리 번쩍만). 글이 없으면 그대로 띄움
    const WHOLE = /전체 피해|모두에게|전원|파티 피해|광역|경감|치유|회복|버팀|버팁|체력|힐러|리미트|피해를 줄|피해가 적|피해가 작|덜 아|버틴|버틸|쓰러졌다|모여 받|전멸|격노|피할 수 없|강한 피해|큰 피해|보호막|방어막/, DODGE = /안전|무사|등 뒤로|맞지 않|비킴|비킵|피함|피합/;
    const isWhole = i => { const own = LINES0.filter((_, k) => LINEMAP.length && LINEMAP[k] === i).map(htmlText).join(' '), t = own || String((STEPS[i] || {}).cap || ''); return !t.trim() || /전체/.test(t) || (WHOLE.test(t) && !DODGE.test(t)); };
    function stopTintFx() { tintFx.forEach(f => f.stop()); tintFx = []; }
    function applyTint(i, quiet) {
      tintCur = i; stopTintFx();
      const T0 = STEPS[i] && STEPS[i].tint, kind = tintKind(T0), c = T0 ? (typeof T0 === 'string' ? T0 : T0.c) : null, a = typeof T0 === 'object' && T0 && T0.a != null ? T0.a : 0.28;
      let t = stage.querySelector('.a3d-tint');
      if (kind === 'wash' && !t) { t = document.createElement('i'); t.className = 'a3d-tint'; stage.appendChild(t); }
      if (t) { t.style.background = kind === 'wash' ? c : 'transparent'; t.style.opacity = kind === 'wash' ? String(a) : '0'; }
      let fl = stage.querySelector('.a3d-flash');
      if (fl) fl.className = 'a3d-flash';
      if (quiet || (kind !== 'hit' && kind !== 'flash')) return;
      if (!fl) { fl = document.createElement('i'); fl.className = 'a3d-flash'; stage.appendChild(fl); }
      const sx = STEPS[i], SP = Math.max(0.25, SPEED), hitAt = sx.cast ? Math.min(1100, BASE_MS() * (sx.dur || 1) * 0.45) / SPEED : 120 / SP; // 시전 막대 반쯤에서 맞음
      const reps = sx.hitsS ? 1 : Math.min(3, +((/[×x]\s*([2-3])\b/.exec(sx.cap || '') || [])[1] || 1)); // '물장구 ×3' → 세 번 (hits 가 있으면 둘째 타부터는 hits 가 번쩍)
      const hitAt2 = sx.hitsS ? stepMs(i) * sx.hitsS.t : hitAt;
      const pulse = () => { fl.style.setProperty('--a3d-fc', kind === 'hit' ? c : '#fff8dc'); fl.style.animationDuration = (0.8 / SP).toFixed(2) + 's'; fl.className = 'a3d-flash'; void fl.offsetWidth; fl.className = 'a3d-flash on ' + kind; };
      const go = () => {
        pulse();
        for (let r = 1; r < reps; r++) { const tr = setTimeout(pulse, r * 520 / SP); tintFx.push({ stop: () => clearTimeout(tr) }); }
        if (kind !== 'hit') return;
        const sameC = (x, y) => { try { return !!x && new T.Color(x).equals(new T.Color(y)); } catch (e) { return false; } };
        const sub = Array.isArray(sx.mk) && sx.mk.length && (sx.mkc && typeof sx.mkc === 'object' ? sx.mk.some(r => sameC(mkColOf(sx, r), c)) : sameC(sx.mkc, c)) ? sx.mk.filter(r => pawns[r] && sameC(mkColOf(sx, r), c)) : null; // 이 색 징을 단 사람만 맞음
        if (!sub && sx.cast && !isWhole(i)) return; // 피하는 기술 · 한 명 대상 = 가장자리 번쩍만
        if (!sx.cast && !sub) return; // 시전 없는 신호 · 바닥 폭발: 가장자리 번쩍만
        // 시전자 위치(보스 · 말), 없으면 가운데
        const by = sx.cast && sx.cast.boss; let src = null, srcG = null;
        if (by) { const e = ENT.find(e => e.kind === 'unit' && e.g.visible && String((items[e.idx] || {}).b || '').replace(/#\d+$/, '') === by); if (e) srcG = e.g; else if (pawns[by]) srcG = pawns[by].g; if (srcG) src = srcG.position; }
        const sxz = src ? [src.x, src.z] : [0, 0];
        const who = sub || Object.keys(pawns), all = !sub;
        const objs = [], col = new T.Color(c), t0 = performance.now(), REACH = 100 + Math.hypot(sxz[0], sxz[1]), DUR = REDUCED ? 500 : 800; // ms 를 배속으로 늘려 재서 느린 재생이면 효과도 느리게 · 충격파는 경기장 끝까지
        const mk = (geo, op) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: T.DoubleSide, depthWrite: false })); m.renderOrder = 4; scene.add(m); objs.push(m); return m; };
        const wave = REDUCED || !all ? null : mk(new T.RingGeometry(0.8, 1, 96), 0.9); if (wave) { wave.rotation.x = -Math.PI / 2; wave.position.set(sxz[0], 0.8, sxz[1]); }
        const hits = who.map(r => { const g = pawns[r].g, d = Math.hypot(g.position.x - sxz[0], g.position.z - sxz[1]); const rg = mk(new T.RingGeometry(5, 7.5, 40), 0); rg.rotation.x = -Math.PI / 2; const bl = mk(new T.SphereGeometry(6, 16, 12), 0); return { g, rg, bl, at: REDUCED || !all ? 0 : Math.min(1, d / REACH) * DUR * 0.8 }; });
        let chip = null, cy = 44;
        if (all && who.length) { // 칩은 색마다 하나 만들어 다시 씀 · 시전자 머리(이름표) 위
          if (srcG) { const bb = new T.Box3().setFromObject(srcG); if (!bb.isEmpty()) cy = Math.max(cy, bb.max.y + 8); }
          chip = tintChip[c] || (tintChip[c] = label('전체 피해', { color: '#fff', bg: c, size: 6 })); chip.userData.lfix = 1; chip.material.depthTest = false; chip.renderOrder = 41; chip.visible = true; chip.position.set(sxz[0], cy, sxz[1]); scene.add(chip); }
        let raf2 = 0, dead = false;
        const stop = () => { if (dead) return; dead = true; cancelAnimationFrame(raf2); objs.forEach(m => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); if (chip) { scene.remove(chip); chip.visible = false; } };
        const f = () => { const ms = (performance.now() - t0) * SP;
          if (wave) { const k = Math.min(1, ms / DUR); wave.scale.setScalar(2 + k * REACH); wave.material.opacity = 0.9 * (1 - k * k); wave.visible = k < 1; }
          hits.forEach(h => { const q = (ms - h.at) / 650; const on = q >= 0 && q < 1; h.rg.visible = h.bl.visible = on; if (!on) return;
            const p = h.g.position; h.rg.position.set(p.x, p.y + 0.7, p.z); h.rg.scale.setScalar(1 + q * 1.6); h.rg.material.opacity = 0.9 * (1 - q);
            h.bl.position.set(p.x, p.y + 9, p.z); h.bl.scale.set(1 + q * 0.6, 1.5 + q, 1 + q * 0.6); h.bl.material.opacity = 0.55 * (1 - q); });
          if (chip) { const q = Math.min(1, ms / 1600); chip.position.y = cy + (REDUCED ? 0 : q * 10); chip.material.opacity = q < 0.7 ? 1 : 1 - (q - 0.7) / 0.3; }
          if (ms > 1800) { stop(); return; } raf2 = requestAnimationFrame(f); };
        raf2 = requestAnimationFrame(f); tintFx.push({ stop });
      };
      const tm = setTimeout(go, kind === 'hit' ? hitAt2 : 0); tintFx.push({ stop: () => clearTimeout(tm) });
    }
    function startStep(i, keepPick) {
      if (!keepPick) pickLine = -1;
      cur = i; sideEl._hold = false; // 새 기믹을 연 직후엔 1번 줄(맨 위)에 두고, 재생이 시작되면 따라 내려감
      anim = { i, s: performance.now(), el: 0 };
      ZAPR = (STEPS[i] && STEPS[i].zap) || null;
      applyTint(i); // 장면 전체 색 (암전·번쩍·전체 피해) — 다른 길로 단계가 바뀌면 loop 에서 다시 맞춤
      syncUI();
    }
    function syncUI() {
      playBtn.textContent = playing && !paused ? '⏸ 멈춤' : paused ? '▶ 계속' : (cur >= LAST && !anim ? '▶ 처음부터' : '▶ 재생');
      if (contBtn) {
        const onPh = CONT && CONT_PHASE === meta.ph.id, onAll = CONT && !CONT_PHASE;
        phBtn.setAttribute('aria-pressed', String(onPh)); contBtn.setAttribute('aria-pressed', String(onAll));
        phBtn.textContent = onPh ? '■ 연속 중지' : `▶▶ ${meta.ph.name} 연속`;
        contBtn.textContent = onAll ? '■ 연속 중지' : '▶▶ 전체';
      }
      stepBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === cur)));
      const stp = STEPS[cur];
      capEl.innerHTML = '';
      const box = document.createElement('div');
      const i1 = document.createElement('i'); i1.textContent = `${cur + 1} / ${STEPS.length}`;
      const b1 = document.createElement('b'); b1.textContent = stp.name === String(cur + 1) ? '' : stp.name;
      box.append(i1, b1, document.createTextNode(stp.cap));
      if (CONT) { const h = document.createElement('span'); h.className = 'a3d-nxt'; h.textContent = '← → 키로 장면 넘기기'; box.appendChild(h); }
      { const tg = tgAt(cur);
        if (tg) { const t = document.createElement('span'); t.className = 'tgt'; t.textContent = '딜 대상: ' + (typeof tg === 'string' ? tg : [...new Set(Object.values(tg))].map(v => String(v).replace(/#\d+$/, '')).join(' · ')); box.appendChild(t); } }
      if (stp.mit && stp.mit.length) { const t = document.createElement('span'); t.className = 'mit'; t.append('🛡 외생기: '); stp.mit.forEach((m, i) => { const s = document.createElement('span'); s.textContent = m.who + ' ' + m.name + (i < stp.mit.length - 1 ? ' ·' : ''); t.append(s, ' '); }); box.appendChild(t); } // 이름은 안 쪼개고 좁게 접음(보스 안 가리게)
      // KEY POINT: 이 기믹의 핵심 패턴(첫 줄)과 처리(둘째 줄)
      const kp = meta && window.JamNotes && window.JamNotes.keyPoint && window.JamNotes.keyPoint(meta.key);
      if (kp) { const k = document.createElement('div'); k.className = 'kp'; const em = document.createElement('em'); em.textContent = 'KEY POINT'; k.appendChild(em); kp.forEach(t => { const p = document.createElement('p'); p.textContent = t; k.appendChild(p); }); box.appendChild(k); }
      syncLines();
      if (EDIT) { const d = document.createElement('span'); d.className = 'a3d-dirty'; d.textContent = dirty() ? '  · 저장 안 됨' : ''; box.appendChild(d); }
      capEl.appendChild(box);
    }
    function tickPlay(now) {
      if (paused) return;
      if (exiting) { tickExit(now); return; }
      if (!anim) return;
      const ms = stepMs(anim.i);
      anim.el = (now - anim.s) * SPEED;
      const u = (now - anim.s) / ms;
      if (anim.rev) { // 뒤로 한 단계: 이 단계를 거꾸로 재생 → 이전 단계 끝 모습
        const v = 1 - Math.min(1, u * 1.6);
        renderStep(anim.i, v); progEl.style.width = ((anim.i + v) / STEPS.length * 100) + '%';
        if (v <= 0) { anim = null; renderStep(cur, 1); renderCast(0, 0, false); syncUI(); }
        return;
      }
      renderStep(anim.i, Math.min(1, u));
      renderCast(anim.i, Math.min(1.5, u), true);
      progEl.style.width = ((anim.i + Math.min(1, u)) / STEPS.length * 100) + '%';
      if (u >= 1 + HOLD_MS() / ms) {
        // 전체·연속 재생은 장면마다 멈추고 → 키로 넘김 (자동으로 안 넘어감)
        if (playing && anim.i < LAST && !CONT) startStep(anim.i + 1);
        else {
          anim = null; renderCast(0, 0, false);
          playing = false;
          syncUI();
        }
      }
    }

    // 연속 재생: 기믹이 끝나면 장판·화살표·글자를 서서히 지우고, 말·보스 위치를 넘겨서 다음 기믹으로
    const EXIT_MS = 550;
    function tickExit(now) {
      const u = clamp01((now - exiting.s) * SPEED / EXIT_MS);
      // 다음 카드에도 처음부터 깔려 있는 같은 장판(자리 · 크기 · 색이 같음)은 걷지 않고 이어 보임 — 데이터는 장판에 keep 을 주면 notes-hw.js 의 chain 이 다음 카드에 옮겨 적음
      if (!exiting.stay) { const nx = (L => L[L.indexOf(items) + 1])(allCards(items)) || [], q = (nx.find(x => x && x.seq) || {}).seq, S0 = new Set(q ? nx.filter(o => o && o.z && !o.sq && o.dl == null && o.til == null && o.at0 == null).map(zSig) : []); exiting.stay = new Set(ENT.filter(e => e.kind === 'zone' && e.g.visible && S0.has(zSig(items[e.idx])))); }
      ENT.forEach(e => {
        if (e.env || exiting.stay.has(e)) return;
        if (e.kind === 'zone') { const z = e.g.userData.z; z.fill.material.opacity = z.baseOp * (1 - u); z.lineMat.opacity = z.lineOp * (1 - u); z.wall.scale.y = Math.max(0.001, 1 - u); }
        else if (e.kind === 'arrow' || e.kind === 'tether') e.g.visible = u < 0.5;
        else if (e.kind === 'label' && e.g.material) e.g.material.opacity = 1 - u;
      });
      if (u >= 1) {
        const exiting0 = exiting; exiting = null;
        const stay = exiting0 && exiting0.stay; CARRY = snapshot(); if (stay && stay.size) CARRY.zones = [...stay].map(e => zSig(items[e.idx]));
        if (!go(1, true)) { CARRY = null; CONT = false; CONT_PHASE = null; playing = false; syncUI(); }
      }
    }
    function snapshot() {
      return {
        pawns: Object.fromEntries(Object.entries(pawns).map(([r, o]) => [r, [o.g.position.x, o.g.position.z]])), lay: arSig(arAt(1e9)),
        units: ENT.filter(e => e.kind === 'unit' && e.g.visible).map(e => { const o = items[e.idx]; return { key: o.b ? 'b:' + o.b : o.m ? 'm:' + o.m : '', pos: [e.g.position.x, e.g.position.z] }; }).filter(x => x.key)
      };
    }

    const gv = grp('시점');
    const viewBtns = [['위에서', 'top'], ['쿼터뷰', 'quarter'], ['낮게', 'low']].map(([t, k]) => btn(t, false, b => {
      viewBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      const [p, tg] = VIEWS[k](); moveCam(p, tg);
    }));
    viewBtns.forEach(b => gv.appendChild(b));
    const roles = RN0.filter(r => pawns[r]).concat(Object.keys(pawns).filter(r => !RN0.includes(r)));
    if (roles.length) {
      const gr = grp('롤');
      roles.forEach(r => { const b = btn(r + (meta && hasWhy(meta.key, r) ? '*' : ''), false, () => setFocus(r), 'role'); b.dataset.role = r; b.style.background = RC[r[0]] || '#666'; if (meta && hasWhy(meta.key, r)) b.title = `${r}: 이 기믹에서 '왜 이렇게 하는지' 설명이 있음 (* 표시). 말에 마우스를 올리면 보임`; gr.appendChild(b); });
      // 롤 버튼에 마우스를 올려도 팝오버 (버튼 위쪽에 표시)
      gr.addEventListener('pointerover', e => { const b = e.target.closest('button.role'); if (!b || e.pointerType !== 'mouse') return; const rr = b.getBoundingClientRect(), sr = stage.getBoundingClientRect(); showPop(b.dataset.role, rr.left, sr.bottom - 10); popEl.style.top = Math.max(8, sr.height - popEl.offsetHeight - 12) + 'px'; });
      gr.addEventListener('pointerout', e => { if (e.target.closest('button.role')) showPop(null); });
    }
    const gl = grp('표시');
    const mo = document.createElement('button'); mo.type = 'button'; mo.className = 'a3d-sw'; mo.setAttribute('role', 'switch');
    mo.setAttribute('aria-checked', String(!REDUCED)); mo.innerHTML = '<span class="tr" aria-hidden="true"></span>애니메이션';
    mo.title = '끄면 장판·이동이 바로 결과로 넘어감 (느린 PC용)';
    mo.addEventListener('click', () => { REDUCED = !REDUCED; mo.setAttribute('aria-checked', String(!REDUCED)); try { localStorage.setItem('jamkeon.motion', REDUCED ? 'off' : 'on'); } catch (e) {} });
    gl.appendChild(mo);
    const penBtn = btn('✎ 강조펜', PEN, b => { PEN = !PEN; b.setAttribute('aria-pressed', String(PEN)); stage.classList.toggle('pen', PEN); applyLock(); });
    penBtn.title = '켜면 끌어서 그리기 (Shift 누른 채 끌어도 됨). 떼면 사라짐';
    gl.appendChild(penBtn); stage.classList.toggle('pen', PEN);
    [['장판', 'zones'], ['롤·보스', 'units'], ['화살표·줄', 'guides'], ['글자', 'labels']].forEach(([t, k]) => {
      if (!G[k].children.length) return;
      gl.appendChild(btn(t, true, b => { G[k].visible = !G[k].visible; b.setAttribute('aria-pressed', String(G[k].visible)); }));
    });

    /* --- 편집 (관리자) --- */
    if (!meta && OPTS.onEdit) {
      // 시뮬레이터에서 연 3D: 로그인 없이 편집, 바뀐 내용은 시뮬레이터 판에 바로 반영
      const ge = grp('편집');
      const b = btn(EDIT ? '편집 끝내기' : '✎ 3D에서 편집', EDIT, () => { EDIT = !EDIT; rebuild(); });
      b.title = '끌어서 옮기기 · 오른쪽 도구로 추가·수정 · Ctrl+Z 되돌리기'; ge.appendChild(b);
      if (OPTS.tools) {
        // 오른쪽 패널에 평면도와 같은 편집 도구
        if (EDIT && sideEl.dataset.mode !== 'tools') {
          sideEl.dataset.mode = 'tools'; sideEl.innerHTML = ''; sideEl.classList.add('on'); sideBtn.setAttribute('aria-pressed', 'false');
          OPTS.tools(sideEl, {
            refresh: (its, sel, multi) => {
              const mk = [...MSEL].sort().join(), nk = (multi || []).slice().sort().join();
              if (multi && mk !== nk) { MSEL.clear(); multi.forEach(x => MSEL.add(x)); }
              if (sel != null && (sel !== SEL || (multi && mk !== nk))) { SEL = sel; if (R && R.select) R.select(sel); }
              if (!CUR || JSON.stringify(its) === JSON.stringify(CUR)) return;
              CUR.length = 0; its.forEach(o => CUR.push(o));
              open(CUR, Object.assign({}, OPTS, { keepCam: true, autoplay: false }));
            }
          });
        } else if (!EDIT && sideEl.dataset.mode === 'tools') {
          sideEl.dataset.mode = ''; sideEl.innerHTML = ''; sideEl.classList.remove('on'); if (OPTS.toolsClose) OPTS.toolsClose();
        }
        if (sideEl.dataset.mode === 'tools') sideBtn.hidden = true;
      }
      if (EDIT && !OPTS.tools) {
        // ＋ 추가: 고르면 판 가장자리 쪽에 놓임 (이름은 시뮬레이터 판 오른쪽 칸에서 바꿈)
        const sel = document.createElement('select'); sel.setAttribute('aria-label', '기물 추가');
        sel.style.cssText = 'font:inherit;font-size:13px;font-weight:700;min-height:34px;padding:4px 8px;border-radius:999px;border:1px solid var(--a3d-line);background:transparent;color:inherit';
        const ADD = [['', '＋ 추가'], ...RN0.filter(r => !items.some(o => o && o.p === r)).map(r => ['p:' + r, '롤 ' + r]),
          ['boss', '보스'], ['mon', '몬스터'], ['add', '애드'], ['obj', '◆ 오브젝트'], ['c', '● 원형 장판'], ['donut', '◎ 도넛 장판'], ['cone', '◤ 부채꼴 장판'], ['band', '▬ 직선 장판'],
          ['safe', '● 안전지대'], ['ar', '→ 화살표'], ['t', '글자'], ...'ABCD1234'.split('').filter(m => !items.some(o => o && o.m === m)).map(m => ['m:' + m, '마커 ' + m])];
        ADD.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; sel.appendChild(o); });
        sel.addEventListener('change', () => {
          const v = sel.value; if (!v) return;
          const a = Math.random() * 360, q = P(a, 25 + Math.random() * 40).map(r1);
          const WMA = { A: 0, B: 90, C: 180, D: 270, 1: 45, 2: 135, 3: 225, 4: 315 };
          const o = v.startsWith('p:') ? { p: v.slice(2), xy: q } : v.startsWith('m:') ? { m: v.slice(2), xy: P(WMA[v.slice(2)], 82).map(r1) }
            : { boss: { b: '보스', xy: q }, mon: { b: '몬스터', xy: q, r: 8, c: '#b0662a' }, add: { b: '애드', xy: q, r: 5.5, c: '#7a5fb0' }, obj: { b: '오브젝트', xy: q, r: 5, c: '#9bbf6a', sh: 'd' },
                c: { z: 'c', xy: q, r: 20, k: 'bad' }, safe: { z: 'c', xy: q, r: 14, k: 'safe' }, donut: { z: 'donut', xy: [0, 0], r1: 30, r2: 100, k: 'bad' }, cone: { z: 'cone', xy: [0, 0], dir: 0, w: 90, len: 90, k: 'bad' },
                band: { z: 'band', a: [0, -100], b: [0, 100], w: 30, k: 'bad' }, ar: { ar: [[q[0] - 20, q[1]], [q[0] + 20, q[1]]] }, t: { t: '글자', xy: q } }[v];
          items.push(o); OPTS.onEdit(items); rebuild();
        });
        ge.appendChild(sel);
      }
      if (OPTS.onSave && !OPTS.tools) {
        const sv = btn('저장', null, async b2 => { b2.disabled = true; b2.textContent = '저장 중…'; try { await OPTS.onSave(); b2.textContent = '저장됨 ✓'; } catch (e) { b2.textContent = '저장 실패'; } setTimeout(() => { b2.textContent = '저장'; b2.disabled = false; }, 1500); });
        sv.title = '시뮬레이터 전략으로 저장 (이름이 없으면 자동으로 붙음)'; ge.appendChild(sv);
      }
    }
    function rebuild() { open(items, Object.assign({}, OPTS, { keepCam: true, autoplay: false })); }

    /* --- 강조펜: Shift+끌기 또는 펜 버튼. 떼면 서서히 사라짐 (Ctrl/⌘+클릭은 여러 개 고르기) --- */
    const ink = document.createElement('canvas'); ink.className = 'a3d-ink'; stage.appendChild(ink);
    const ictx = ink.getContext('2d');
    const strokes = []; let curStroke = null;
    const FADE_MS = 700;
    function sizeInk() { const d = Math.min(devicePixelRatio || 1, 2); ink.width = W() * d; ink.height = H() * d; ictx.setTransform(d, 0, 0, d, 0, 0); }
    sizeInk();
    const inkPt = e => { const r = renderer.domElement.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const penDown = e => {
      if (!(e.shiftKey || PEN) || e.button > 0) return;
      // 편집 중 장판·말 위에서 Shift+끌기는 원래 기능(직선 장판 회전·보스만 옮기기)
      if (!PEN && EDIT) { setRay(e); if (ray.intersectObjects([G.units, G.labels, G.guides, G.zones], true).some(h => { const en = entOf(h.object); return en && !en.fixed; })) return; }
      e.preventDefault(); e.stopImmediatePropagation();
      controls.enabled = false; showPop(null);
      curStroke = { pts: [inkPt(e)], end: 0 }; strokes.push(curStroke);
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const penMove = e => { if (!curStroke) return; e.stopImmediatePropagation(); const p = inkPt(e), l = curStroke.pts[curStroke.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 1.5) curStroke.pts.push(p); };
    const penUp = e => { if (!curStroke) return; e.stopImmediatePropagation(); curStroke.end = performance.now(); curStroke = null; controls.enabled = true; down = null; };
    const noMenu = e => { if (e.ctrlKey) e.preventDefault(); };
    renderer.domElement.addEventListener('pointerdown', penDown, true);
    renderer.domElement.addEventListener('pointermove', penMove, true);
    renderer.domElement.addEventListener('pointerup', penUp, true);
    renderer.domElement.addEventListener('pointercancel', penUp, true);
    renderer.domElement.addEventListener('contextmenu', noMenu);
    function drawInk(now) {
      ictx.clearRect(0, 0, W(), H());
      for (let i = strokes.length - 1; i >= 0; i--) {
        const st = strokes[i], a = st.end ? 1 - (now - st.end) / FADE_MS : 1;
        if (a <= 0) { strokes.splice(i, 1); continue; }
        if (st.pts.length < 2) { const [x, y] = st.pts[0]; ictx.globalAlpha = a; ictx.fillStyle = '#ff3b30'; ictx.beginPath(); ictx.arc(x, y, 4, 0, Math.PI * 2); ictx.fill(); continue; }
        const path = () => { ictx.beginPath(); ictx.moveTo(st.pts[0][0], st.pts[0][1]); for (let k = 1; k < st.pts.length - 1; k++) { const mx = (st.pts[k][0] + st.pts[k + 1][0]) / 2, my = (st.pts[k][1] + st.pts[k + 1][1]) / 2; ictx.quadraticCurveTo(st.pts[k][0], st.pts[k][1], mx, my); } const l = st.pts[st.pts.length - 1]; ictx.lineTo(l[0], l[1]); };
        ictx.lineCap = ictx.lineJoin = 'round';
        ictx.globalAlpha = a * 0.9; ictx.shadowColor = 'rgba(255,59,48,.9)'; ictx.shadowBlur = 14; ictx.strokeStyle = '#ff3b30'; ictx.lineWidth = 6; path(); ictx.stroke();
        ictx.shadowBlur = 0; ictx.globalAlpha = a; ictx.strokeStyle = 'rgba(255,255,255,.85)'; ictx.lineWidth = 2; path(); ictx.stroke();
      }
      ictx.globalAlpha = 1; ictx.shadowBlur = 0;
    }

    /* --- 마우스: 클릭 = 롤 강조 / 편집 모드에서 드래그 = 옮기기 --- */
    const hintEl = stage.querySelector('.a3d-hint');
    const HINT = EDIT
      ? '편집 중: 끌어서 옮김 · Ctrl(⌘)+클릭: 여러 개 고르기 → 같이 옮기기 · 빈 곳 Shift+끌기: 강조펜 · 직선 장판 끝을 끌면 길이 · 부채꼴: 꼭짓점 쪽을 끌면 이동 · 가운데는 회전 · 바깥쪽은 길이+방향 · 원형 장판 테두리를 끌면 크기 · 직선 장판 Shift+끌기: 회전 · 보스를 옮기면 장판도 같이(Shift: 보스만) · 탱커 우클릭: 어그로 별'
      : '';
    const ray = new T.Raycaster(), ndc = new T.Vector2();
    const ground = new T.Plane(new T.Vector3(0, 1, 0), 0);
    const setRay = e => { const r = renderer.domElement.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera); };
    const groundAt = e => { setRay(e); const p = new T.Vector3(); return ray.ray.intersectPlane(ground, p) ? p : null; };
    const entOf = obj => { while (obj) { if (obj.userData && obj.userData.ent) return obj.userData.ent; obj = obj.parent; } return null; };
    let down = null, drag = null;
    const onDown = e => {
      down = [e.clientX, e.clientY];
      if (!EDIT || e.button !== 0) return; // 오른쪽 버튼은 어그로 토글·시점 이동용
      setRay(e);
      const hits = ray.intersectObjects([G.units, G.labels, G.guides, G.zones], true);
      // 커서 아래 겹친 것들: 지금 골라 둔 게 있으면 그걸 잡음 (말 위의 화살표도 계속 조작 가능)
      const cands = []; hits.forEach(h => { const en = entOf(h.object); if (en && !en.fixed && !cands.some(c => c.idx === en.idx)) cands.push(en); });
      const pref = cands.find(c => c.idx === SEL) || cands[0];
      for (const ent of pref ? [pref] : []) {
        const p0 = groundAt(e); if (!p0) break;
        const o = items[ent.idx] || {};
        // Ctrl(⌘)+클릭: 여러 개 고르기 (다시 누르면 빼기)
        if (e.ctrlKey || e.metaKey) {
          if (!MSEL.size && SEL >= 0) MSEL.add(SEL);
          if (MSEL.has(ent.idx)) { MSEL.delete(ent.idx); pick(MSEL.size ? [...MSEL].pop() : -1, true); }
          else { MSEL.add(ent.idx); pick(ent.idx, true); }
          hintEl.textContent = MSEL.size > 1 ? `${MSEL.size}개 선택 · 끌면 같이 옮겨짐 · Delete: 같이 지우기` : HINT;
          e.stopImmediatePropagation(); down = null; break;
        }
        if (!(MSEL.size > 1 && MSEL.has(ent.idx))) MSEL.clear();
        drag = { ent, p0, home: ent.g.position.clone(), mode: 'move', followers: [], cands, wasSel: ent.idx === SEL };
        if (MSEL.size > 1) { // 고른 것 전부 같이 옮기기
          drag.followers = ENT.filter(f => MSEL.has(f.idx) && f !== ent && !f.fixed).map(f => ({ ent: f, home: f.g.position.clone() }));
          drag.group = true;
        }
        // 보스를 옮기면 보스 자리에서 시작하는 장판(부채꼴 꼭짓점, 원·도넛 중심)도 같이 따라감
        if (!drag.group && o.b != null && !o.z && !e.shiftKey) drag.followers = followersOf(o).map(f => ({ ent: f, home: f.g.position.clone() }));
        // 부채꼴: 그냥 끌면 시전 위치(꼭짓점) 기준 회전 / 직선 장판: Shift+끌기로 가운데 기준 회전
        // 크기 조절: 직선 장판 끝 / 부채꼴 바깥쪽 / 원형 장판 테두리
        if (!drag.group && !e.shiftKey && ent.kind === 'zone') {
          const q = [p0.x, p0.z];
          if (o.z === 'band') {
            const a = xy(o.a), b = xy(o.b), L = Math.hypot(b[0] - a[0], b[1] - a[1]), near = Math.max(12, L * 0.2);
            const da = Math.hypot(q[0] - a[0], q[1] - a[1]), db = Math.hypot(q[0] - b[0], q[1] - b[1]);
            if (Math.min(da, db) < near) { drag.mode = 'size'; drag.end = da < db ? 'a' : 'b'; }
          } else if (o.z === 'cone') {
            const c = at(o); if (Math.hypot(q[0] - c[0], q[1] - c[1]) > o.len * 0.7) drag.mode = 'size';
          } else if (o.z === 'c') {
            const c = at(o); if (Math.hypot(q[0] - c[0], q[1] - c[1]) > o.r * 0.65) drag.mode = 'size';
          }
        }
        // 부채꼴: 꼭짓점 근처(안쪽 30%)를 잡으면 통째로 이동, 가운데는 회전, 바깥쪽은 길이+방향
        if (!drag.group && (o.ar || o.te) && !e.shiftKey) { const A = xy((o.ar || o.te)[0]), B = xy((o.ar || o.te)[1]), L = Math.hypot(B[0] - A[0], B[1] - A[1]), da = Math.hypot(p0.x - A[0], p0.z - A[1]), db = Math.hypot(p0.x - B[0], p0.z - B[1]); if (Math.min(da, db) < Math.max(6, L * 0.25)) { drag.mode = 'aend'; drag.end = da < db ? 0 : 1; } }
        const nearApex = o.z === 'cone' && (() => { const c = at(o); return Math.hypot(p0.x - c[0], p0.z - c[1]) < Math.max(10, o.len * 0.3); })();
        const rotCone = !drag.group && drag.mode === 'move' && o.z === 'cone' && !e.shiftKey && !nearApex, rotBand = !drag.group && o.z === 'band' && e.shiftKey;
        if (rotCone || rotBand) {
          const piv = rotCone ? at(o) : (() => { const a = xy(o.a), b = xy(o.b); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; })();
          drag.mode = 'rot'; drag.piv = piv; drag.a0 = compass(p0.x - piv[0], p0.z - piv[1]); drag.delta = 0;
        }
        controls.enabled = false; stage.style.cursor = 'grabbing';
        e.stopImmediatePropagation(); // 시점 회전(OrbitControls)까지 같이 움직이지 않게
        renderer.domElement.setPointerCapture(e.pointerId);
        break;
      }
    };
    const onMove = e => {
      if (!drag) {
        if (e.pointerType === 'mouse' && !e.buttons) {
          setRay(e);
          const hit = ray.intersectObjects(G.units.children, true).find(h => h.object.userData.role && h.object.parent.visible);
          showPop(hit ? hit.object.userData.role : null, e.clientX, e.clientY);
          renderer.domElement.style.cursor = hit && !EDIT ? 'help' : '';
        } else showPop(null);
        return;
      }
      const p = groundAt(e); if (!p) return;
      if (drag.mode === 'aend') {
        const o = items[drag.ent.idx], LN = o.ar || o.te, q = [r1(p.x), r1(p.z)], A = xy(LN[0]), B = xy(LN[1]);
        const ar = drag.end === 0 ? [q, [r1(B[0]), r1(B[1])]] : [[r1(A[0]), r1(A[1])], q];
        if (Math.hypot(ar[1][0] - ar[0][0], ar[1][1] - ar[0][1]) < 4) return;
        drag.patch = o.ar ? { ar } : { te: ar }; showArrowPreview(ar[0], ar[1]); ENT.filter(f => f.idx === drag.ent.idx).forEach(f => { f.g.visible = false; });
        hintEl.textContent = `${o.ar ? '화살표' : '줄'} 길이 ${Math.round(Math.hypot(ar[1][0] - ar[0][0], ar[1][1] - ar[0][1]))} · 방향 ${Math.round(compass(ar[1][0] - ar[0][0], ar[1][1] - ar[0][1]))}°`;
        return;
      }
      if (drag.mode === 'size') {
        const o = items[drag.ent.idx], q = [r1(p.x), r1(p.z)], patch = {};
        if (o.z === 'band') { const a = xy(o.a), b = xy(o.b); patch.a = drag.end === 'a' ? q : [r1(a[0]), r1(a[1])]; patch.b = drag.end === 'b' ? q : [r1(b[0]), r1(b[1])]; }
        else if (o.z === 'cone') { const c = at(o); patch.len = Math.max(8, Math.round(Math.hypot(q[0] - c[0], q[1] - c[1]))); patch.dir = Math.round(compass(q[0] - c[0], q[1] - c[1]) / 5) * 5 % 360; }
        else if (o.z === 'c') { const c = at(o); patch.r = Math.max(3, Math.round(Math.hypot(q[0] - c[0], q[1] - c[1]))); }
        if (o.z === 'band') { const L = Math.hypot(patch.b[0] - patch.a[0], patch.b[1] - patch.a[1]); if (L < 6) return; }
        drag.patch = patch; showSizePreview(Object.assign({}, o, patch), o.k || 'bad'); drag.ent.g.visible = false;
        hintEl.textContent = o.z === 'band' ? `길이 ${Math.round(Math.hypot(patch.b[0] - patch.a[0], patch.b[1] - patch.a[1]))}` : o.z === 'cone' ? `길이 ${patch.len} · 방향 ${patch.dir}°` : `반지름 ${patch.r}`;
        return;
      }
      if (drag.mode === 'rot') {
        let d = compass(p.x - drag.piv[0], p.z - drag.piv[1]) - drag.a0;
        d = Math.round(((d + 540) % 360 - 180) / 5) * 5; // -180~180, 5도 단위
        drag.delta = d;
        const th = -d * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th);
        const hx = drag.home.x - drag.piv[0], hz = drag.home.z - drag.piv[1];
        drag.ent.g.position.set(drag.piv[0] + hx * c + hz * sn, drag.home.y, drag.piv[1] - hx * sn + hz * c);
        drag.ent.g.rotation.y = th;
        const o = items[drag.ent.idx];
        hintEl.textContent = o.z === 'cone' ? `방향 ${((o.dir + d) % 360 + 360) % 360}° (${d > 0 ? '+' : ''}${d}°)` : `회전 ${d > 0 ? '+' : ''}${d}°`;
        return;
      }
      drag.ent.g.position.set(drag.home.x + (p.x - drag.p0.x), drag.home.y, drag.home.z + (p.z - drag.p0.z));
      drag.followers.forEach(f => f.ent.g.position.set(f.home.x + (p.x - drag.p0.x), f.home.y, f.home.z + (p.z - drag.p0.z)));
    };
    const onUp = e => {
      if (drag) {
        const ent = drag.ent, dx = r1(ent.g.position.x - drag.home.x), dz = r1(ent.g.position.z - drag.home.z);
        const dd = drag;
        drag = null; controls.enabled = true; stage.style.cursor = ''; hintEl.textContent = HINT;
        if (dd.mode === 'size' || dd.mode === 'aend') { clearSizePreview(); ENT.filter(f => f.idx === ent.idx).forEach(f => { f.g.visible = true; }); pick(ent.idx, true); if (dd.patch) applyPatches({ [ent.idx]: dd.patch }); return; }
        pick(ent.idx);
        if (dd.mode === 'rot' && dd.delta) commitRotate(ent, dd.delta, dd.piv);
        else if (dd.mode !== 'rot' && Math.abs(dx) + Math.abs(dz) >= 0.5) commitMove(ent, dx, dz, dd.followers.map(f => f.ent));
        else { ent.g.position.copy(dd.home); ent.g.rotation.y = 0; if (dd.wasSel && dd.cands && dd.cands.length > 1) { const L = dd.cands, nx = L[(L.findIndex(c => c.idx === ent.idx) + 1) % L.length]; pick(nx.idx, true); hintEl.textContent = '겹친 것 중 다음 것을 고름 · 한 번 더 누르면 또 다음 것'; } } // 그냥 누름 = 선택
        return;
      }
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
      setRay(e);
      const hit = ray.intersectObjects(G.units.children, true).find(h => h.object.userData.role);
      if (EDIT && e.button === 0 && SEL >= 0) pick(-1); // 빈 곳 누름 = 선택 해제
      if (e.button === 2) { // 탱커 오른쪽 클릭 = 어그로 별 켜기/끄기 (전략게시판에서만 · 공략 보기에선 못 바꿈)
        const role = hit && hit.object.userData.role;
        if (!meta && (role === 'T1' || role === 'T2')) toggleAggro(role);
        return;
      }
      if (hit) setFocus(hit.object.userData.role);
    };
    // 고른 항목 표시: 바닥에 점선 테두리 + 살짝 깜빡임
    let selBox = null;
    function clearSel() { if (!selBox) return; scene.remove(selBox); selBox.traverse(c => { if (c.geometry) c.geometry.dispose(); if (c.material) c.material.dispose(); }); selBox = null; }
    function showSel() {
      clearSel();
      if (!EDIT || SEL < 0) return;
      const ents = ENT.filter(f => (f.idx === SEL || MSEL.has(f.idx)) && f.g.visible !== false); if (!ents.length) return;
      const box = new T.Box3(); ents.forEach(f => box.expandByObject(f.g)); if (box.isEmpty()) return;
      const pad = 3, x0 = box.min.x - pad, x1 = box.max.x + pad, z0 = box.min.z - pad, z1 = box.max.z + pad, y = Math.max(0.9, box.min.y + 0.9);
      const geo = new T.BufferGeometry().setFromPoints([V(x0, y, z0), V(x1, y, z0), V(x1, y, z1), V(x0, y, z1), V(x0, y, z0)]);
      const line = new T.Line(geo, new T.LineDashedMaterial({ color: 0x7b61ff, dashSize: 3, gapSize: 2, transparent: true, depthTest: false }));
      line.computeLineDistances(); line.renderOrder = 10;
      const pg = new T.PlaneGeometry(x1 - x0, z1 - z0); pg.rotateX(-Math.PI / 2);
      const fill = new T.Mesh(pg, new T.MeshBasicMaterial({ color: 0x7b61ff, transparent: true, opacity: 0.16, depthWrite: false, depthTest: false }));
      fill.position.set((x0 + x1) / 2, y - 0.1, (z0 + z1) / 2); fill.renderOrder = 9;
      selBox = new T.Group(); selBox.add(fill, line); selBox.userData.line = line; scene.add(selBox);
    }
    animators.push(t => { if (selBox) selBox.userData.line.material.opacity = 0.6 + 0.4 * Math.sin(t * 5); });
    function pick(i, keep) { SEL = i; if (i < 0 || !keep && !MSEL.has(i)) MSEL.clear(); showSel(); if (OPTS.onSelect) OPTS.onSelect(i, MSEL.size > 1 ? [...MSEL] : []); }
    // 크기 조절 미리보기 (가벼운 윤곽 + 반투명 면)
    let sizePrev = null;
    function shapeOf(o) {
      const s = new T.Shape();
      if (o.z === 'c') { const [x, y] = at(o); s.absarc(x, y, o.r, 0, Math.PI * 2, false); }
      else if (o.z === 'cone') { const [x, y] = at(o); s.moveTo(x, y); const n = Math.max(8, Math.ceil(o.w / 4)); for (let i = 0; i <= n; i++) { const [dx, dy] = P(o.dir - o.w / 2 + o.w * i / n, o.len); s.lineTo(x + dx, y + dy); } s.lineTo(x, y); }
      else if (o.z === 'band') { const [x1, y1] = xy(o.a), [x2, y2] = xy(o.b); const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L * o.w / 2, ny = dx / L * o.w / 2; s.moveTo(x1 + nx, y1 + ny); s.lineTo(x2 + nx, y2 + ny); s.lineTo(x2 - nx, y2 - ny); s.lineTo(x1 - nx, y1 - ny); s.lineTo(x1 + nx, y1 + ny); }
      return s;
    }
    function clearSizePreview() { if (!sizePrev) return; scene.remove(sizePrev.g); sizePrev.g.traverse(c => { if (c.geometry) c.geometry.dispose(); if (c.material) c.material.dispose(); }); sizePrev = null; }
    function showSizePreview(o, kind) {
      clearSizePreview();
      const fill = pal[kind] || pal.bad, stroke = pal[kind + 'S'] || pal.badS, sh = shapeOf(o), g = new T.Group();
      const geo = new T.ShapeGeometry(sh, 48); geo.rotateX(Math.PI / 2);
      const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: fill.hex, transparent: true, opacity: 0.55, depthWrite: false, side: T.DoubleSide })); m.position.y = 0.6; g.add(m);
      const pts = sh.extractPoints(48).shape; const lg = new T.BufferGeometry().setFromPoints(pts.concat([pts[0]]).map(q => V(q.x, 0.7, q.y)));
      g.add(new T.Line(lg, new T.LineBasicMaterial({ color: stroke.hex })));
      scene.add(g); sizePrev = { g };
    }
    // 옮긴 결과를 데이터(EDITS)에 반영하고 다시 그림
    function followersOf(bossItem) {
      const b = at(bossItem);
      return ENT.filter(f => {
        if (f.kind !== 'zone') return false;
        const z = items[f.idx];
        if (!z || !['c', 'donut', 'cone'].includes(z.z) || !(z.xy || z.at)) return false;
        const c = at(z);
        return Math.hypot(c[0] - b[0], c[1] - b[1]) < 4;
      });
    }
    // 편집 반영: 기믹 노트(meta)는 EDITS 에, 시뮬레이터 등에서 연 장면은 items 를 직접 고치고 onEdit 로 알려줌
    function applyPatches(patches) {
      if (meta) {
        const cur = Object.assign({}, EDITS[meta.key]);
        for (const k in patches) cur[k] = Object.assign({}, cur[k], patches[k]);
        EDITS[meta.key] = cur; applyCard(meta.ph, meta.ci); refresh2D();
      } else {
        for (const k in patches) {
          const o = items[k], p = patches[k]; if (!o) continue;
          if (p.xy) { delete o.at; o.xy = p.xy; }
          if (p.a) { o.a = p.a; o.b = p.b; }
          if (p.ar) o.ar = p.ar;
          if (p.te) o.te = p.te;
          if (p.dir != null) o.dir = p.dir;
          ['len', 'r', 'w'].forEach(f => { if (p[f] != null) o[f] = p[f]; });
        }
        if (OPTS.onEdit) OPTS.onEdit(items);
      }
      rebuild();
    }
    function commitMove(ent, dx, dz, followers = []) {
      const cur = {};
      const one = e2 => {
        const o = items[e2.idx]; if (!o) return;
        const patch = Object.assign({}, cur[e2.idx]);
        const mv = q => { const v = xy(q); return [r1(v[0] + dx), r1(v[1] + dz)]; };
        if (o.ar) patch.ar = [mv(o.ar[0]), mv(o.ar[1])];
        else if (o.te) patch.te = [mv(o.te[0]), mv(o.te[1])];
        else if (o.z === 'band') { patch.a = mv(o.a); patch.b = mv(o.b); }
        else if (o.xy || o.at) { const c = at(o); patch.xy = [r1(c[0] + dx), r1(c[1] + dz)]; }
        else return;
        cur[e2.idx] = patch;
      };
      one(ent); followers.forEach(one);
      applyPatches(cur);
    }
    function commitRotate(ent, deg, piv) {
      const o = items[ent.idx]; if (!o) return;
      const patch = {};
      if (o.z === 'cone') patch.dir = ((o.dir + deg) % 360 + 360) % 360;
      else if (o.z === 'band') {
        const th = deg * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th);
        // 나침반 시계방향 회전: x' = x cos - y sin, y' = x sin + y cos (y 아래가 남쪽)
        const rot = q => { const v = xy(q), x = v[0] - piv[0], y = v[1] - piv[1]; return [r1(piv[0] + x * c - y * sn), r1(piv[1] + x * sn + y * c)]; };
        patch.a = rot(o.a); patch.b = rot(o.b);
      } else return;
      applyPatches({ [ent.idx]: patch });
    }
    /* --- 편집 손잡이: 어디를 잡으면 무엇이 되는지 화면에 표시 (손잡이를 직접 끌어도 됨) --- */
    stage.querySelectorAll('.a3d-handles').forEach(x => x.remove()); // 다시 그릴 때 이전 손잡이 지우기
    const hwrap = document.createElement('div'); hwrap.className = 'a3d-handles'; stage.appendChild(hwrap);
    const HL = { move: '끌어서 옮기기', size: '크기·길이', rot: '돌리기', end: '끝점: 방향·길이', rotS: 'Shift+끌기: 돌리기' };
    function handlesOf(o) {
      const L = []; if (!o) return L;
      const c = (o.xy || o.at) ? at(o) : null, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (o.ar || (o.te && !o.teP)) { const LN = o.ar || o.te, a = xy(LN[0]), b = xy(LN[1]); L.push(['end', a, 0], ['end', b, 1], ['move', mid(a, b)]); }
      else if (o.z === 'c') L.push(['size', [c[0] + o.r * 0.9, c[1]]]);
      else if (o.z === 'cone') { const m = P(o.dir, o.len * 0.5), t = P(o.dir, o.len * 0.88); L.push(['rot', [c[0] + m[0], c[1] + m[1]]], ['size', [c[0] + t[0], c[1] + t[1]]]); }
      else if (o.z === 'band') { const a = xy(o.a), b = xy(o.b); L.push(['size', a, 'a'], ['size', b, 'b']); }
      // 말·보스·마커·글자는 그대로 잡아 끌면 되니 손잡이 없음
      return L;
    }
    let HN = [];
    function buildHandles() {
      hwrap.innerHTML = ''; HN = [];
      if (!EDIT) return;
      hwrap.insertAdjacentHTML('beforeend', '<div class="a3d-legend"><span>말·장판은 그대로 끌기</span><span><i class="s"></i>크기·길이</span><span><i class="r"></i>돌리기</span><span><i class="e"></i>화살표·줄 끝(방향·거리)</span><span><i></i>화살표·줄 옮기기</span><span>겹치면 한 번 더 눌러 다음 것</span><span>Ctrl+클릭: 여러 개</span></div>');
      items.forEach((o, i) => {
        if (!o || !ENT.some(f => f.idx === i && !f.fixed)) return;
        handlesOf(o).forEach(([k, q, x]) => {
          const el = document.createElement('span'); el.className = 'a3d-h ' + k; el.style.visibility = 'hidden'; el.title = k === 'move' && o.z === 'band' ? HL.move + ' · ' + HL.rotS : HL[k];
          if (k === 'rot') el.textContent = '↻';
          el.addEventListener('pointerdown', e => handleDown(e, i, k, x));
          hwrap.appendChild(el); HN.push({ el, i, k, q, y: o.p || o.b != null ? 1 : 0.6 });
        });
      });
    }
    const hv = new T.Vector3();
    function placeHandles() {
      if (!HN.length) return;
      const w = W(), h = H(), live = drag && drag.ent ? drag.ent.idx : -1;
      HN.forEach(n => {
        hv.set(n.q[0], n.y, n.q[1]).project(camera);
        const on = n.i === SEL || MSEL.has(n.i);
        n.el.style.transform = `translate(${((hv.x + 1) / 2 * w).toFixed(1)}px,${((1 - hv.y) / 2 * h).toFixed(1)}px)`;
        n.el.classList.toggle('on', on); n.el.style.visibility = n.i === live || hv.z > 1 ? 'hidden' : '';
      });
    }
    // 손잡이를 직접 누르면 그 동작으로 끌기 시작
    function handleDown(e, idx, k, x) {
      if (e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      const ent = ENT.find(f => f.idx === idx && !f.fixed); if (!ent) return;
      if (e.ctrlKey || e.metaKey) { if (!MSEL.size && SEL >= 0) MSEL.add(SEL); if (MSEL.has(idx)) { MSEL.delete(idx); pick(MSEL.size ? [...MSEL].pop() : -1, true); } else { MSEL.add(idx); pick(idx, true); } hintEl.textContent = MSEL.size > 1 ? `${MSEL.size}개 선택 · 끌면 같이 옮겨짐 · Delete: 같이 지우기` : HINT; return; }
      const p0 = groundAt(e); if (!p0) return;
      const o = items[idx] || {};
      if (!(MSEL.size > 1 && MSEL.has(idx))) MSEL.clear();
      drag = { ent, p0, home: ent.g.position.clone(), mode: 'move', followers: [] };
      if (k === 'move' && MSEL.size > 1) { drag.followers = ENT.filter(f => MSEL.has(f.idx) && f !== ent && !f.fixed).map(f => ({ ent: f, home: f.g.position.clone() })); drag.group = true; }
      else if (k === 'move') {
        ENT.filter(f => f.idx === idx && f !== ent && !f.fixed).forEach(f => drag.followers.push({ ent: f, home: f.g.position.clone() }));
        if (o.b != null && !o.z && !e.shiftKey) followersOf(o).forEach(f => drag.followers.push({ ent: f, home: f.g.position.clone() }));
        if (o.z === 'band' && e.shiftKey) { const a = xy(o.a), b = xy(o.b), piv = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; drag.mode = 'rot'; drag.piv = piv; drag.a0 = compass(p0.x - piv[0], p0.z - piv[1]); drag.delta = 0; }
      }
      else if (k === 'size') { drag.mode = 'size'; if (o.z === 'band') drag.end = x; }
      else if (k === 'rot') { const piv = at(o); drag.mode = 'rot'; drag.piv = piv; drag.a0 = compass(p0.x - piv[0], p0.z - piv[1]); drag.delta = 0; }
      else if (k === 'end') { drag.mode = 'aend'; drag.end = x; }
      pick(idx, true);
      controls.enabled = false; stage.style.cursor = 'grabbing';
      const mv = ev => onMove(ev), up = ev => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); down = null; onUp(ev); };
      addEventListener('pointermove', mv); addEventListener('pointerup', up);
    }
    // 화살표 끝을 끌 때 미리보기 (선 + 화살촉)
    function showArrowPreview(a, b) {
      clearSizePreview();
      const g = new T.Group(), y = 2.2;
      g.add(new T.Line(new T.BufferGeometry().setFromPoints([V(a[0], y, a[1]), V(b[0], y, b[1])]), new T.LineBasicMaterial({ color: 0x7b61ff })));
      const head = new T.Mesh(new T.ConeGeometry(2.2, 5, 14), new T.MeshBasicMaterial({ color: 0x7b61ff }));
      head.position.set(b[0], y, b[1]); head.rotation.order = 'YXZ'; head.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); head.rotation.x = Math.PI / 2; g.add(head);
      scene.add(g); sizePrev = { g };
    }
    buildHandles();
    renderer.domElement.addEventListener('pointerdown', onDown, true);
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerup', onUp);
    const onLeave = () => showPop(null);
    renderer.domElement.addEventListener('pointerleave', onLeave);

    /* --- 처음 상태 --- */
    applyFocus();
    if (atEnd && LAST > 0) { cur = LAST; renderStep(LAST, 1); progEl.style.width = '100%'; syncUI(); } // 키보드 ← 로 앞 기믹에 돌아오면 그 기믹의 마지막 장면부터
    else if (autoplay) { playing = false; startStep(0); renderStep(0, 0); } // 첫 장면만 보여주고 멈춤 (▶ · → 로 다음 장면) // oneStep: 키보드로 넘어온 경우 첫 단계(말이 이어서 걸어옴)만 재생하고 멈춤
    else { renderStep(0, 1); progEl.style.width = (1 / STEPS.length * 100) + '%'; syncUI(); }
    renderCast(0, 0, false);
    showSel();
    // 점검용(주소에 ?a3ddebug 가 있을 때만): 단계 이름 · 말/보스 위치 · 걷는 길 · 켜지는 줄 · 딜 대상 · 징을 꺼내 봄 (tools 회귀 비교용)
    // 점검용: 유닛 겉모습(크기 · 몸 묶음 돌기 · 첫 재료 색 · 멈춤) — paint · recolor · size · spin · pose · idle 확인
    if (/a3ddebug/.test(location.search)) window.__a3dLook = () => unitsE.map(e => { const g = e.g, ud = g.userData, P = ud.pose, m = (ud.pmesh || [])[0], mt = m && [].concat(m.material)[0];
      return { b: (items[e.idx] || {}).b, vis: g.visible, sc: +g.scale.x.toFixed(3), rot: P ? [P.rotation.x, P.rotation.y, P.rotation.z].map(v => +v.toFixed(2)) : null, lift: P ? +P.position.y.toFixed(2) : 0, col: mt ? '#' + mt.color.getHexString() : null, still: !!ud.still }; });
    if (/a3ddebug/.test(location.search)) window.__a3dAt = (i, u) => { if (anim) return false; renderStep(i, u); return true; }; // 디버그: 단계 i 의 u(0~1) 순간 모습
    if (/a3ddebug/.test(location.search)) { window.__a3dOcc = () => OCC.dbg(); window.__a3dLbl = () => LBL.map(s => [s.userData.txt, s.visible, +s.center.x.toFixed(2), +s.center.y.toFixed(2)]); }
    if (/a3ddebug/.test(location.search)) window.__a3dDump = () => { const r1 = v => v ? [Math.round(v[0] * 10) / 10, Math.round(v[1] * 10) / 10] : null;
      return { key: meta && meta.key, n: STEPS.length, FIRST_SEQ, names: STEPS.map(x => x.name), sqi: STEPS.map(x => x.sqi == null ? null : x.sqi), emph: STEPS.map(x => x.emph == null ? null : x.emph),
        lineOn: STEPS.map((_, k) => lineOnAt(k)), lineStep: Array.from({ length: lineCount }, (_, i) => lineStep(i)), seqMap: (meta && meta.c.seqMap) || null,
        tg: STEPS.map((_, k) => tgAt(k)), mk: STEPS.map(x => x.mk == null ? null : x.mk), pdrop: PDROP.map(d => d.at != null ? d.at : Math.min(LAST, d.sq + 1)),
        pawns: Object.fromEntries(pawnsE.map(e => [e.role, { pos: e.pos.map(r1), paths: STEPS.map((_, k) => e.paths[k] ? r1(e.paths[k][e.paths[k].length - 1]) : null) }])),
        units: unitsE.map(e => ({ b: (items[e.idx] || {}).b || (items[e.idx] || {}).m || '', upos: e.upos.map(r1), upaths: STEPS.map((_, k) => e.upaths && e.upaths[k] ? r1(e.upaths[k][e.upaths[k].length - 1]) : null) })),
        ent: ENT.map(e => [e.kind, e.at, e.goneAt == null ? null : e.goneAt]),
        // 줄 끝(p:롤 · u:유닛 · f:고정점)과 넘겨받기 · 장면별 징 색(롤별) · 유닛 방향(uface/look)
        te: ENT.filter(e => e.kind === 'tether').map(e => { const o = items[e.idx] || {}, ds = r => pawns[r] ? 'p:' + r : (e.uEnd && e.uEnd(r) ? 'u:' + r : 'f');
          return { at: e.at, gone: e.goneAt == null ? null : e.goneAt, ends: o.teP ? o.teP.map(ds) : null, pass: (e.pass || []).map(p => [p.at].concat(p.ends.map(ds))) }; }),
        mkc: STEPS.map(x => { if (!x.mk) return null; const rs = Array.isArray(x.mk) ? x.mk : Object.keys(x.mk); const M = x.mkc;
          return Object.fromEntries(rs.map(r => [r, M && typeof M === 'object' ? (M[r] || M['*'] || '#c13cff') : (M || '#c13cff')])); }),
        uface: STEPS.map(x => x.uface || null), look: unitsE.map(e => (items[e.idx] || {}).look == null ? null : (items[e.idx] || {}).look),
        // 날기 · 넉백 · 번개 · 퍼지는 고리 · 쓸기 (쓰는 카드에만 칸이 생김 → 안 쓰는 카드 덤프는 예전과 똑같음)
        ...(STEPS.some(x => x.flyE) ? { fly: STEPS.map(x => x.flyE ? [...x.flyE].map(([e, c]) => [(items[e.idx] || {}).b, c.m]) : null) } : {}),
        ...(STEPS.some(x => x.kbP) ? { kb: STEPS.map(x => x.kbP ? [...x.kbP].map(([e, v]) => [e.role, r1(v.pts[v.pts.length - 1])]) : null) } : {}),
        ...(STEPS.some(x => x.kbU) ? { kbu: STEPS.map(x => x.kbU ? [...x.kbU].map(([e, v]) => [(items[e.idx] || {}).b, r1(v.pts[v.pts.length - 1])]) : null) } : {}),
        ...(STEPS.some(x => x.boltS) ? { bolt: STEPS.map(x => x.boltS ? [x.boltS.kind, x.boltS.groups.map(g => g.length)] : null) } : {}),
        // 돌진 · 여러 번 맞음 · 이어지는 시전 · 쓰러짐 · 먹기 (역시 쓰는 카드에만)
        ...(STEPS.some(x => x.dashE) ? { dash: STEPS.map(x => x.dashE ? [...x.dashE].map(([e, D]) => [(items[e.idx] || {}).b, r1(D.A), r1(D.B)]) : null) } : {}),
        ...(STEPS.some(x => x.hitsS) ? { hits: STEPS.map(x => x.hitsS ? [x.hitsS.n, x.hitsS.on.map(v => typeof v === 'string' ? v : r1(ptOf(v)))] : null) } : {}),
        ...(HASCONT ? { cont: STEPS.map(x => x.cont ? 1 : 0) } : {}),
        ...(HASDOWN ? { down: STEPS.map(x => x.downE || x.upE ? [[...(x.downE || [])].map(e => e.role || (items[e.idx] || {}).b), [...(x.upE || [])].map(e => e.role || (items[e.idx] || {}).b)] : null) } : {}),
        ...(FORMS.size ? { form: STEPS.map(x => x.formE ? [...x.formE].map(([e, F]) => [(items[e.idx] || {}).b, F.to]) : null) } : {}),
        ...(DOMES.length ? { dome: DOMES.map(D => [D.k0, D.k1 === Infinity ? -1 : D.k1, D.key, D.r]) } : {}),
        ...(HASRIDE ? { ride: STEPS.map(x => x.rideR ? [...x.rideR].map(([pe, R]) => [pe.role || (items[pe.idx] || {}).b,(items[R.ue.idx] || {}).b, R.off.map(v => Math.round(v * 10) / 10)]) : null) } : {}),
        ...(EATS.length ? { eat: EATS.map(q => [q.k, (items[q.by.idx] || {}).b, (items[q.t.idx] || {}).b, Math.round(q.E.g * 100) / 100]) } : {}),
        // 사람 방향 · 광선 · 부위 빛 · 휘감기 · 따라다니는 장판 · 처음부터 누움 · 쓰러지지 않고 사라짐 (17-c · 역시 쓰는 카드에만)
        ...(PFROLES.size ? { pface: STEPS.map(x => x.pfE ? [...x.pfE].map(([r, v]) => [r, v]) : null) } : {}),
        ...(HASBEAM ? { beam: STEPS.map(x => x.beamS ? x.beamS.map(b => [b.from, b.to]) : null) } : {}),
        ...(HASPART ? { part: STEPS.map(x => x.partE ? [...x.partE].map(([e, S]) => [(items[e.idx] || {}).b, S.on]) : null) } : {}),
        ...(HASCOIL ? { coil: STEPS.map(x => x.coilS ? 1 : 0) } : {}),
        // 사람 상태 · 이어 걷기 길(17-d P5 · 쓰는 카드에만)
        ...(HASPST ? { pst: STEPS.map(x => { const o = {}; const nm = e => e.role || (items[e.idx] || {}).b; if (x.flE) o.float = [...x.flE].map(([e, h]) => [nm(e), h]); if (x.tossS) o.toss = [...x.tossS.S].map(nm); if (x.hideE) o.hide = [...x.hideE].map(([e, H]) => [nm(e), H.h, H.m]); if (x.dimE) o.dim = [...x.dimE].map(([e, v]) => [nm(e), v]); if (x.pformE) o.form = [...x.pformE].map(([e, F]) => [nm(e), F.to]); return Object.keys(o).length ? o : null; }) } : {}),
        ...(ENT.some(e => e.cpath) ? { cwalk: ENT.filter(e => e.cpath).map(e => [e.role || (items[e.idx] || {}).b, e.cpath.map(r1)]) } : {}),
        ...(FOLLOWZ.length ? { zon: FOLLOWZ.map(e => [e.at, e.goneAt == null ? null : e.goneAt, e.follow.key]) } : {}),
        ...(ENT.some(e => (items[e.idx] || {}).dead) ? { dead: ENT.filter(e => (items[e.idx] || {}).dead).map(e => e.role || (items[e.idx] || {}).b) } : {}),
        ...(ENT.some(e => e.kind === 'unit' && (items[e.idx] || {}).out) ? { out: ENT.filter(e => e.kind === 'unit' && (items[e.idx] || {}).out).map(e => [(items[e.idx] || {}).b, e.goneAt == null ? null : e.goneAt]) } : {}),
        ...(ENT.some(e => e.grow || e.sweep) ? { zfx: ENT.filter(e => e.grow || e.sweep).map(e => [e.at, e.grow ? 'grow' + (e.grow.w ? ':' + e.grow.n : '') : 'sweep']) } : {}) }; };
    if (camState) { camera.position.copy(camState.pos); controls.target.copy(camState.target); controls.update(); }
    else {
      const [qp, qt] = VIEWS.quarter();
      if (REDUCED) moveCam(qp, qt, true);
      else { camera.position.set(0, 330, 40); controls.target.set(0, 0, 0); controls.update(); moveCam(qp, qt); tween.d = 1100; }
    }
    hintEl.textContent = HINT;
    camera.updateMatrixWorld(); placeHandles();

    const ro = new ResizeObserver(() => { renderer.setPixelRatio(prFor(W(), H())); renderer.setSize(W(), H(), false); fpsT0 = 0; fpsN = 0; camera.aspect = W() / H(); camera.updateProjectionMatrix(); sizeInk(); });
    ro.observe(stage);

    let fpsT0 = 0, fpsN = 0;
    let raf = 0, viewOff = dlg.open ? VIEWOFF : 0; // 편집으로 다시 그릴 때 화면이 옆으로 튀지 않게 이전 값 유지
    const clock = new T.Clock();
    // 강조 장면: 줄이 말하는 대상 밑에 금색 고리 + 위에 말풍선 (같은 배치에서 설명만 늘어난 줄도 눈에 보이게)
    const HLX = { rings: [], cap: new Map() };
    const hlRing = () => { const m = new T.Mesh(track(new T.RingGeometry(9, 12.5, 48)), track(new T.MeshBasicMaterial({ color: '#ffc21a', transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }))); m.rotation.x = -Math.PI / 2; m.position.y = 0.9; m.visible = false; m.renderOrder = 5; G.units.add(m); return m; };
    const hlCap = i => { if (HLX.cap.has(i)) return HLX.cap.get(i); const raw = String(STEPS[i].cap || ''); const sp = window.JamMit && window.JamMit.splitStep ? window.JamMit.splitStep(raw) : { head: raw };
      let t = strip(htmlText(sp.head || raw)).replace(/[\s.:]+$/, '');
      // 자르지 않고 여러 줄로: 한 줄 18자 안팎에서 띄어쓰기 기준으로 줄바꿈
      { const words = ('★ ' + t).split(' '), rows = ['']; words.forEach(wd => { const cur = rows[rows.length - 1]; if (cur && (cur + ' ' + wd).length > 18) rows.push(wd); else rows[rows.length - 1] = cur ? cur + ' ' + wd : wd; }); t = rows.join('\n'); }
      const l = label(t, { color: '#1a1406', bg: '#ffd34d', size: 5.2 }); l.visible = false; l.material.depthTest = false; l.renderOrder = 40; l.userData.lfix = 1; G.units.add(l); HLX.cap.set(i, l); return l; };
    function drawHL(t) {
      const sx = STEPS[cur], hi = sx && sx.hi; let n = 0;
      HLX.cap.forEach((l, i) => { if (i !== cur) l.visible = false; });
      if (hi) {
        const tg = hi.roles.map(r => pawns[r] && pawns[r].g).filter(Boolean).concat(hi.units.map(e => e.g).filter(g => g && g.visible !== false));
        const k = REDUCED ? 0.6 : (Math.sin(t * 5) + 1) / 2;
        tg.slice(0, 8).forEach(g => { const r = HLX.rings[n] || (HLX.rings[n] = hlRing()); r.visible = true; r.position.x = g.position.x; r.position.z = g.position.z; const sc = 1 + 0.3 * k; r.scale.set(sc, sc, 1); r.material.opacity = 0.45 + 0.5 * k; n++; });
        const l = hlCap(cur); l.visible = true; const g0 = tg[0];
        // 이름표·징 위로 올려서 가리지 않게
        let top = 0; if (g0) g0.traverse(o => { if (o.visible === false) return; const y = o.isSprite ? o.position.y + o.scale.y / 2 : (o.geometry && (o.geometry.boundingBox || (o.geometry.computeBoundingBox(), 1)) ? o.position.y + o.geometry.boundingBox.max.y * o.scale.y : 0); if (y > top && o.parent === g0) top = y; });
        l.position.set(g0 ? g0.position.x : 0, (g0 ? Math.max(36, top + l.scale.y / 2 + 3) : 30) + (REDUCED ? 0 : Math.sin(t * 2.5) * 1.5), g0 ? g0.position.z : 0);
      }
      for (let j = n; j < HLX.rings.length; j++) HLX.rings[j].visible = false;
    }
    /* --- 가림 풀기: 큰 보스(넬 · 바하무트 · 트윈타니아 …)가 말 · 징 · 장판 · 글자를 가리면 그 보스만 반투명하게 ---
       5프레임마다 카메라 → 대상 중심으로 광선을 쏴서 (유닛 상자 → 부품 상자 → 실제 면 순서로) 막는 큰 유닛을 찾음. 그리기 직전에만 투명도를 곱하고
       그린 뒤 바로 되돌려서, 모델 애니메이션이 매 프레임 바꾸는 opacity · 정리(dispose)는 그대로 둠 */
    const OCCT = /a3ddebug/.test(location.search) ? (window.__a3dOccT = { occ: 0, dcl: 0, mx: 0, n: 0 }) : null; // 디버그: 가림 · 겹침 처리에 쓴 시간
    const OCC = (() => {
      const FADE = 0.3, FADE1 = 0.55, info = new Map(), owner = new Map(), rc = new T.Raycaster(), ray = rc.ray, wb = new T.Box3(), tb = new T.Box3(), hit = V(0, 0, 0), P = V(0, 0, 0), m4 = new T.Matrix4(), lr = new T.Ray(), hits = [];
      let fr = 0, faded = [];
      function infoOf(e) {
        const g = e.g; let I = info.get(g); if (I) return I;
        I = { big: false, lb: new T.Box3(), mats: [], meshes: [], op: [], f: 1, want: 1, hold: 0, on: false };
        info.set(g, I);
        if (g.userData.wm) return I;
        g.updateMatrixWorld(true);
        g.traverse(o => {
          if (o === g || o.isSprite || !o.geometry || !(o.isMesh || o.isLine || o.isPoints)) return;
          if (o.isMesh && o.material && o.material.visible !== false) {
            o.geometry.boundingBox || o.geometry.computeBoundingBox();
            m4.copy(o.matrix); for (let q = o.parent; q && q !== g; q = q.parent) m4.premultiply(q.matrix); // 유닛 기준 좌표 (등장 때 크기 0 이어도 됨)
            I.lb.union(tb.copy(o.geometry.boundingBox).applyMatrix4(m4)); I.meshes.push(o);
          }
          const ms = [].concat(o.material || []).map(mt => { if (owner.has(mt) && owner.get(mt) !== g) { const c = track(mt.clone()); return c; } owner.set(mt, g); return mt; }); // 다른 유닛과 같이 쓰는 재료면 이 유닛 것으로 복제
          if (ms.length) { o.material = Array.isArray(o.material) ? ms : ms[0]; ms.forEach(mt => { owner.set(mt, g); if (!I.mats.includes(mt)) I.mats.push(mt); }); }
        });
        const sz = I.lb.isEmpty() ? null : I.lb.getSize(V(0, 0, 0));
        I.big = !!sz && (sz.y >= 24 || Math.max(sz.x, sz.z) >= 28);
        // 항목 occ: 0(false) = 흐리게 하지 않음 · 0.6 = 가려도 그만큼까지만 흐림 · 안 주면 작은 쫄(r 10 미만)은 흐리게 하지 않음
        { const o = items[e.idx] || {}; if (o.occ === 0 || o.occ === false) I.big = false; else if (typeof o.occ === 'number') I.min = Math.max(0.05, Math.min(1, o.occ)); else if (o.r != null && +o.r < 10) I.big = false; }
        I.lb.expandByScalar(1);
        return I;
      }
      const visUp = o => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === scene) return true; } return false; };
      function check(t) {
        const bigs = [];
        ENT.forEach(e => { if (e.kind !== 'unit' || !e.g.visible || !G.units.visible) return; const I = infoOf(e); if (I.big && e.g.scale.x > 0.05) bigs.push([e.g, I]); });
        if (!bigs.length) return;
        // 대상: 말(몸 · 이름표), 작은 유닛 · 징, 장판 중심, 글자
        const pts = []; const push = (x, y, z, g, u) => pts.push([x, y, z, g, u]);
        ENT.forEach(e => {
          const g = e.g; if (!g.visible) return;
          if (e.kind === 'pawn') { push(g.position.x, g.position.y + 8, g.position.z, g); push(g.position.x, g.position.y + 21, g.position.z, g); }
          else if (e.kind === 'unit') { const I = infoOf(e); if (!I.big) push(g.position.x, g.position.y + (g.userData.wm ? 1 : 6), g.position.z, g, 1); }
          else if (e.kind === 'zone' && G.zones.visible) push(g.position.x, g.position.y + 0.5, g.position.z, g);
          else if (e.kind === 'label' && G.labels.visible) push(g.position.x, g.position.y, g.position.z, g);
        });
        const cam = camera.position;
        bigs.forEach(([g, I]) => {
          wb.copy(I.lb).applyMatrix4(g.matrixWorld);
          const foot = 2 + 0.3 * Math.min(wb.max.x - wb.min.x, wb.max.z - wb.min.z), gx = g.position.x, gz = g.position.z; // 같은 자리에 겹쳐 놓인 작은 유닛(탑 위 칸 · 보스 몸 안 표식)은 가림으로 안 침
          const cand = [];
          for (let k = 0; k < pts.length; k++) { // 1) 유닛 전체 상자에 걸리는 대상만
            const q = pts[k]; if (q[3] === g || (q[4] && Math.hypot(q[0] - gx, q[2] - gz) < foot)) continue;
            P.set(q[0], q[1], q[2]); const d = P.distanceTo(cam); if (d < 1) continue;
            ray.origin.copy(cam); ray.direction.subVectors(P, cam).divideScalar(d);
            if (ray.intersectBox(wb, hit) && hit.distanceTo(cam) < d - 1) cand.push([ray.direction.clone(), d, q[3]]);
          }
          let blk = false, nb = 0; // nb = 가려진 대상 수(둘까지만 셈): 하나만 가리면 덜 흐리게
          if (cand.length) {
            // 2) 부품마다 자기 좌표의 상자로 거르고 3) 걸린 부품만 실제 면 검사
            const meshes = I.meshes.filter(visUp);
            const hitK = new Set();
            for (let m = 0; m < meshes.length && nb < 2; m++) {
              const o = meshes[m], bb = o.geometry.boundingBox; if (!bb) continue;
              m4.copy(o.matrixWorld).invert();
              for (let k = 0; k < cand.length && nb < 2; k++) {
                if (hitK.has(cand[k][2])) continue;
                const [dv, d] = cand[k];
                lr.origin.copy(cam); lr.direction.copy(dv); lr.applyMatrix4(m4);
                if (!lr.intersectBox(bb, hit)) continue;
                if (hit.applyMatrix4(o.matrixWorld).distanceTo(cam) > d - 1.5) continue;
                ray.origin.copy(cam); ray.direction.copy(dv); rc.near = 0; rc.far = d - 1.5; hits.length = 0;
                o.raycast(rc, hits); if (hits.length) { blk = true; hitK.add(cand[k][2]); nb++; }
              }
            }
          }
          if (blk) { I.want = I.min != null ? I.min : nb >= 2 ? FADE : FADE1; I.hold = t + 0.45; } else if (t >= I.hold) I.want = 1;
        });
      }
      function setOn(I, on) {
        if (I.on === on) return; I.on = on;
        I.mats.forEach(mt => { if (on) { mt.userData.occ = [mt.transparent, mt.depthWrite]; mt.transparent = true; mt.depthWrite = false; } else if (mt.userData.occ) { mt.transparent = mt.userData.occ[0]; mt.depthWrite = mt.userData.occ[1]; delete mt.userData.occ; } mt.needsUpdate = true; });
        I.meshes.forEach(o => { if (on) { o.userData.occRO = o.renderOrder; o.renderOrder = Math.max(o.renderOrder, 6); } else if (o.userData.occRO != null) { o.renderOrder = o.userData.occRO; delete o.userData.occRO; } }); // 반투명일 땐 장판 · 말 다음에 그려서 밑의 장판이 비쳐 보이게
      }
      return {
        pre(t) {
          if (fr++ % 5 === 0) check(t);
          faded = [];
          info.forEach(I => {
            if (!I.big) return;
            I.f = REDUCED ? I.want : I.f + (I.want - I.f) * 0.18; if (Math.abs(I.f - I.want) < 0.01) I.f = I.want;
            setOn(I, I.f < 0.995);
            if (!I.on) return;
            I.mats.forEach((mt, k) => { I.op[k] = mt.opacity; mt.opacity *= I.f; }); faded.push(I);
          });
        },
        post() { faded.forEach(I => I.mats.forEach((mt, k) => { mt.opacity = I.op[k]; })); faded = []; },
        dbg: () => ENT.filter(e => e.kind === 'unit').map(e => { const I = info.get(e.g) || {}; return [(items[e.idx] || {}).b || (items[e.idx] || {}).m, e.g.visible, +e.g.position.x.toFixed(1), +e.g.position.y.toFixed(1), +e.g.position.z.toFixed(1), I.big, I.f, I.lb && I.lb.getSize(V(0, 0, 0)).toArray().map(v => +v.toFixed(1))]; })
      };
    })();
    /* --- 이름표 겹침 풀기: 화면에 투영한 글자 상자가 겹치면 뒤 순위 글자를 비켜 놓음 (위로 먼저, 필요하면 옆으로 조금). sprite.center 로만 옮겨서 위치 · 덤프는 그대로
       순위(역할 이름표 → 보스 이름 · 징 → 나머지)와 만든 순서로 늘 같은 순서로 놓아 프레임마다 뒤바뀌지 않게 하고, 지난 자리가 비어 있으면 유지 · 부드럽게 따라감 */
    const DCL = (() => {
      const wp = V(0, 0, 0), vp = V(0, 0, 0), up = V(0, 0, 0), rt = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), MAXL = 48;
      const lg = track(new T.BufferGeometry()); lg.setAttribute('position', new T.BufferAttribute(new Float32Array(MAXL * 6), 3)); lg.setDrawRange(0, 0);
      const lines = new T.LineSegments(lg, track(new T.LineBasicMaterial({ color: pal.sub.hex, transparent: true, opacity: 0.75, depthTest: false, depthWrite: false })));
      lines.renderOrder = 9; lines.frustumCulled = false; scene.add(lines);
      let order = null;
      const inFloor = o => { for (; o; o = o.parent) if (o === G.floor) return true; return false; };
      return function () {
        // 편집 화면에서 말을 끄는 동안엔 다시 계산하지 않음 (다른 이름표가 프레임마다 흔들리던 것) — 놓으면 그때 한 번 정리
        if (drag) { if (lg.drawRange.count) lg.setDrawRange(0, 0); return; }
        if (!order || order.n !== LBL.length) order = LBL.map((s, i) => [s, i]).filter(([s]) => !s.userData.lfix && !inFloor(s)).sort((x, y) => ((x[0].userData.role ? 1 : x[0].userData.lpri || 3) - (y[0].userData.role ? 1 : y[0].userData.lpri || 3)) || x[1] - y[1]).map(x => x[0]), order.n = LBL.length;
        const Wd = W(), Ht = H(), th = 2 * Math.tan(camera.fov * Math.PI / 360);
        const placed = []; let nl = 0; const la = lg.attributes.position.array;
        up.setFromMatrixColumn(camera.matrixWorld, 1); rt.setFromMatrixColumn(camera.matrixWorld, 0);
        const rest = s => { s.userData.lx = s.userData.ly = s.userData.tx = s.userData.ty = 0; s.center.set(0.5, 0.5); };
        for (let i = 0; i < order.length; i++) {
          const s = order[i], ud = s.userData, mk = i + '|' + ud.txt;
          if (ud.tx === undefined && LMEM.has(mk)) { const m = LMEM.get(mk); ud.tx = ud.lx = m[0]; ud.ty = ud.ly = m[1]; }
          let ok = s.parent && (s.material.opacity > 0.05 || (performance.now() - LMT < 1500 && LMEM.has(mk))); // 다시 그린 직후 나타나는 중에도 지난 자리 지킴
          if (ok) { for (let o = s; o; o = o.parent) { if (!o.visible) { ok = false; break; } if (o === scene) break; if (!o.parent) ok = false; } }
          if (!ok) { rest(s); continue; }
          wp.setFromMatrixPosition(s.matrixWorld);
          vp.copy(wp).applyMatrix4(camera.matrixWorldInverse); const depth = -vp.z;
          if (depth < 2) { rest(s); continue; }
          const e = s.matrixWorld.elements, ppu = Ht / (depth * th);
          const hW = Math.hypot(e[4], e[5], e[6]), wW = Math.hypot(e[0], e[1], e[2]), hP = hW * ppu * ud.lbl, wP = wW * ppu * (ud.lbl + 0.08);
          vp.copy(wp).project(camera); if (vp.z > 1) { rest(s); continue; }
          const cx = (vp.x + 1) / 2 * Wd, cy = (1 - vp.y) / 2 * Ht, x0 = cx - wP / 2, y0 = cy - hP / 2;
          const moved = ud.tx || ud.ty, gap = 1.5 + (moved ? 4 : 0); // 한 번 비켜선 글자는 여유를 더 둬서 경계에서 들락날락 안 하게
          // dx: 오른쪽 +, dy: 위로 + (화면 px)
          const free = (dx, dy, g0) => { const g = g0 == null ? gap : g0, a0 = x0 + dx, a1 = a0 + wP, b0 = y0 - dy, b1 = b0 + hP; for (let k = 0; k < placed.length; k++) { const q = placed[k]; if (a1 + g > q[0] && a0 < q[1] + g && b1 + g > q[2] && b0 < q[3] + g) return false; } return true; };
          let dx = 0, dy = 0;
          const pdx = (ud.tx || 0) * wW * ppu, pdy = (ud.ty || 0) * hW * ppu;
          if (!free(0, 0)) {
            const near = placed.filter(q => q[0] < x0 + wP * 3.5 && q[1] > x0 - wP * 2.5 && q[2] < y0 + hP * 1.5 && q[3] > y0 - hP * 7);
            const xs = [0], ys = [0];
            near.forEach(q => { xs.push(q[1] - x0 + gap, q[0] - (x0 + wP) - gap); const c = y0 + hP - q[2] + gap; if (c > 0) ys.push(c); });
            let best = null, bc = Infinity;
            if ((pdx || pdy) && free(pdx, pdy)) { best = [pdx, pdy]; bc = (Math.abs(pdx) * 1.6 + pdy) * 0.8; } // 지난 자리가 아직 비어 있으면 그대로 (바뀌는 순간만 이동)
            const cs = []; xs.forEach(x => { if (Math.abs(x) > wP * 2.2) return; ys.forEach(y => { if (y > hP * 6) return; const c = Math.abs(x) * 1.6 + y; if (c < bc) cs.push([c, x, y]); }); });
            cs.sort((p, q) => p[0] - q[0]); for (let k = 0; k < cs.length; k++) if (free(cs[k][1], cs[k][2])) { best = [cs[k][1], cs[k][2]]; break; } // 싼 자리부터 → 처음 빈 곳
            if (best) { dx = best[0]; dy = best[1]; } else { dy = Math.min(hP * 6, Math.max(0, ...ys)); }
          }
          // 떨림 막기: 새 자리가 지난 자리와 다르면, 지난 자리가 거의 비어 있는 동안(2px 겹침까지)은 그대로 두고 · 계속 막힐 때(10프레임)만 옮김
          if (Math.abs(dx - pdx) > 1 || Math.abs(dy - pdy) > 1) {
            const keep = (pdx || pdy) ? free(pdx, pdy, -2) : free(0, 0, -2);
            const home = !dx && !dy; // 제자리로 돌아가는 건 10프레임 기다렸다가, 다른 빈 자리로 옮기는 건 지난 자리가 막혔을 때만
            if (keep && (!home || (ud.hold = (ud.hold || 0) + 1) < 10)) { dx = pdx; dy = pdy; } else ud.hold = 0;
          } else ud.hold = 0;
          ud.tx = dx / (wW * ppu); ud.ty = dy / (hW * ppu); LMEM.set(mk, [ud.tx, ud.ty]);
          const ez = (c, t) => REDUCED || c == null ? t : (Math.abs(c + (t - c) * 0.14 - t) < 0.004 ? t : c + (t - c) * 0.14);
          ud.lx = ez(ud.lx, ud.tx); ud.ly = ez(ud.ly, ud.ty);
          s.center.set(0.5 - ud.lx, 0.5 - ud.ly);
          placed.push([x0 + dx, x0 + dx + wP, y0 - dy, y0 - dy + hP]);
          // 많이 옮긴 글자: 원래 자리에서 글자 쪽으로 가는 가는 줄
          const ox = ud.lx * wW, oy = ud.ly * hW, L = Math.hypot(ox, oy);
          if (L > hW * 1.4 && nl < MAXL) { const k = 1 - hW * 0.5 / L; a.copy(wp).addScaledVector(up, -hW * 0.2); b.copy(wp).addScaledVector(rt, ox * k).addScaledVector(up, oy * k); la.set([a.x, a.y, a.z, b.x, b.y, b.z], nl * 6); nl++; }
        }
        lg.setDrawRange(0, nl * 2); lg.attributes.position.needsUpdate = nl > 0; lines.visible = nl > 0;
      };
    })();
    // 떠 있는 유닛(fly hover · 오르내리는 중) 흐리게: 그리기 직전에 투명도를 곱하고 그린 뒤 되돌림 (가림 풀기 OCC 와 같은 방식)
    const airPre = () => FLYU.forEach(F => { const k = F.e.g.userData.airOp, on = k != null && k < 0.999 && F.e.g.visible;
      if (on !== !!F.on) { F.on = on; F.mats.forEach(m => { if (on) { m.userData.airT = m.transparent; m.transparent = true; } else if (m.userData.airT != null) { m.transparent = m.userData.airT; delete m.userData.airT; } m.needsUpdate = true; }); }
      if (on) { F.mats.forEach((m, j) => { F.op[j] = m.opacity; m.opacity *= k; }); F.faded = 1; } });
    const airPost = () => FLYU.forEach(F => { if (!F.faded) return; F.faded = 0; F.mats.forEach((m, j) => { m.opacity = F.op[j]; }); });
    if (COVER) return { scene, G, ENT, STEPS, LBL, items, lineOnAt, renderStep,
      tick(t, dt) { const k = f => 1 - Math.pow(1 - f, dt * 60), turn = (d, f) => { while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d * k(f); };
        DUCKS.forEach(r => { const pw = pawns[r], ud = pw.g.userData; if (ud.pyWant == null || ud.pyaw == null) return; ud.pyaw += turn(ud.pyWant - ud.pyaw, 0.14); setYaw(pw); });
        ENT.forEach(e => { if (e.kind !== 'unit') return; const ud = e.g.userData; if (!(ud.beast || ud.uyaw) || ud.yawWant == null || ud.yaw == null) return; ud.yaw += turn(ud.yawWant - ud.yaw, 0.12); e.g.rotation.y = ud.yaw; });
        animators.forEach(f => { if (!REDUCED || f.always) f(t); }); },
      settle() { DUCKS.forEach(r => { const ud = pawns[r].g.userData; if (ud.pyWant != null) { ud.pyaw = ud.pyWant; setYaw(pawns[r]); } }); ENT.forEach(e => { const ud = e.g.userData; if (e.kind === 'unit' && ud.yawWant != null) { ud.yaw = ud.yawWant; if (ud.beast || ud.uyaw) e.g.rotation.y = ud.yaw; } }); },
      dispose() { ro.disconnect(); controls.dispose(); disposables.forEach(d => d.dispose && d.dispose()); } };
    (function loop() {
      raf = requestAnimationFrame(loop);
      const t = clock.getElapsedTime();
      if (tween) {
        const u = Math.min(1, (performance.now() - tween.s) / tween.d), e = easeO(u);
        camera.position.lerpVectors(tween.p0, tween.p1, e);
        controls.target.lerpVectors(tween.t0, tween.t1, e);
        if (u >= 1) tween = null;
      }
      if (zoomWant != null) { if (tween) zoomWant = null; else { const off = camera.position.clone().sub(controls.target), d = off.length(), nd = REDUCED ? zoomWant : d + (zoomWant - d) * 0.14; camera.position.copy(controls.target).add(off.setLength(nd)); if (Math.abs(zoomWant - nd) < 0.3) zoomWant = null; } }
      // 오른쪽 패널(공략 순서·편집 이력)이 열리면 화면을 왼쪽으로 밀어서 안 겹치게
      const wantOff = sideEl.classList.contains('on') && W() > 640 ? (sideEl.offsetWidth + 24) / 2 : 0;
      viewOff += (wantOff - viewOff) * (REDUCED ? 1 : 0.15);
      if (Math.abs(wantOff - viewOff) < 0.5) viewOff = wantOff;
      VIEWOFF = viewOff;
      if (viewOff > 0.5) camera.setViewOffset(W(), H(), viewOff, 0, W(), H()); else if (camera.view && camera.view.enabled) camera.clearViewOffset();
      castEl.style.marginLeft = viewOff ? (-viewOff) + 'px' : '';
      tickPlay(performance.now());
      if (tintCur !== cur) applyTint(cur, !!(anim && anim.rev)); // ← · ◀ (cur 만 줄고 startStep 을 안 거침): 계속 덮는 색만 맞추고 번쩍은 다시 안 터뜨림
      // 보스 얼굴: 장면이 멈춰 있어도 어그로 탱커(또는 가는 쪽)로 끝까지 돌아감
      DUCKS.forEach(r => { const pw = pawns[r], ud = pw.g.userData; if (ud.pyWant == null || ud.pyaw == null) return; const d = turnBy(ud.pyWant - ud.pyaw); if (Math.abs(d) < 0.002) return; ud.pyaw += REDUCED ? d : d * 0.14; setYaw(pw); }); // 사람(오리)도 천천히 돎
      ENT.forEach(e => { if (e.kind !== 'unit') return; const ud = e.g.userData; if (!(ud.beast || ud.uyaw) || ud.yawWant == null || ud.yaw == null) return; let d = ud.yawWant - ud.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; if (Math.abs(d) < 0.002) return; ud.yaw += REDUCED ? d : d * 0.12; e.g.rotation.y = ud.yaw; });
      if (strokes.length) drawInk(performance.now()); else if (ink._dirty !== 0) { ictx.clearRect(0, 0, W(), H()); ink._dirty = 0; }
      if (strokes.length) ink._dirty = 1;
      animators.forEach(f => { if (!REDUCED || f.always) f(t); }); // 줄(teP)은 움직임 줄이기에서도 말을 따라가야 함
      if (FOCUS && pawns[FOCUS]) { const s = 1 + 0.15 * Math.sin(t * 4); pawns[FOCUS].ring.scale.set(s, s, s); }
      drawHL(t);
      ENT.forEach(e => { const w = e.kind === 'unit' && e.g.userData.wm; if (!w) return; const on = GLOW.has(w.m);
        w.ring.visible = on;
        if (on) { const k = REDUCED ? 0.5 : (Math.sin(t * 6) + 1) / 2, sc = 1 + 0.35 * k; w.ring.scale.set(sc, sc, 1); w.ring.material.opacity = 0.35 + 0.55 * k;
          w.tile.scale.set(1 + 0.18 * k, 1 + 0.18 * k, 1); w.beam.scale.y = 1 + 0.6 * k; w.tag.position.y = w.ty + 6 * k; }
        else if (w.beam.scale.y !== 1) { w.tile.scale.set(1, 1, 1); w.beam.scale.y = 1; w.tag.position.y = w.ty; } });
      controls.update();
      { const q0 = OCCT && performance.now(); camera.updateMatrixWorld(); airPre(); OCC.pre(t); const q1 = OCCT && performance.now(); DCL(); if (OCCT) { const q2 = performance.now(); OCCT.occ += q1 - q0; OCCT.dcl += q2 - q1; OCCT.mx = Math.max(OCCT.mx, q2 - q0); OCCT.n++; } }
      renderer.render(scene, camera);
      OCC.post(); airPost();
      if (EDIT) placeHandles();
      // 계속 프레임을 재서(60프레임마다) 평균 40fps 아래면 화질을 한 단계씩 내림 → 전체화면·연속 재생에서도 안 끊기게
      if (QLV < 3) {
        const now = performance.now();
        if (fpsT0 === 0) { fpsT0 = now; fpsN = 0; } else if (++fpsN === 60) {
          const avg = (now - fpsT0) / 60; fpsT0 = now; fpsN = 0;
          if (avg > 25 && !document.hidden) {
            QLV++; LOWQ = QLV >= 1;
            if (renderer.shadowMap.enabled) { renderer.shadowMap.enabled = false; sun.castShadow = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }
            renderer.setPixelRatio(prFor(W(), H())); renderer.setSize(W(), H(), false);
          }
        }
      }
    })();
    controls.addEventListener('start', () => { tween = null; });
    // 휠 확대·축소: OrbitControls 기본 휠은 한 번에 확 튀어서, 휠은 직접 받아 목표 거리만 조금씩 바꾸고 매 프레임 부드럽게 따라감
    renderer.domElement.parentElement.addEventListener('wheel', ev => { if (ev.target !== renderer.domElement) return; ev.preventDefault(); ev.stopPropagation(); tween = null;
      let dy = ev.deltaY * (ev.deltaMode === 1 ? 33 : ev.deltaMode === 2 ? 400 : 1); dy = Math.max(-100, Math.min(100, dy));
      const cur = zoomWant != null ? zoomWant : camera.position.distanceTo(controls.target); zoomWant = Math.max(controls.minDistance, Math.min(controls.maxDistance, cur * (1 + dy / 100 * 0.07))); }, { passive: false, capture: true });
    void floorDisc;

    return {
      cam: () => ({ pos: camera.position.clone(), target: controls.target.clone() }),
      select: i => { SEL = i; showSel(); },
      gotoLine: i => { CONT = false; playing = false; paused = 0; exiting = null; pickLine = i; startStep(lineStep(i), true); },
      togglePlay,
      contStep,
      stepBy(d) {
        playing = false; paused = 0; exiting = null;
        if (d > 0) {
          if (cur < LAST) { startStep(cur + 1); return; }
          // 마지막 단계에서 → : 말·보스가 지금 자리에서 다음 기믹 시작 자리로 걸어감
          CARRY = snapshot(); OPTS.oneStepNext = true;
          const ok = go(1, true); OPTS.oneStepNext = false; if (!ok) CARRY = null;
        } else {
          if (cur > 0) { if (anim && !anim.rev) renderStep(cur, 1); pickLine = -1; anim = { i: cur, s: performance.now(), el: 0, rev: true }; cur -= 1; renderCast(0, 0, false); syncUI(); return; }
          go(-1, false, true);
        }
      },
      syncLines,
      dispose() {
        cancelAnimationFrame(raf); ro.disconnect(); controls.dispose();
        renderer.domElement.removeEventListener('pointerdown', onDown, true); clearSizePreview(); clearSel();
        renderer.domElement.removeEventListener('pointermove', onMove);
        renderer.domElement.removeEventListener('pointerup', onUp);
        renderer.domElement.removeEventListener('pointerleave', onLeave);
        ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach((t, i) => renderer.domElement.removeEventListener(t, [penDown, penMove, penUp, penUp][i], true));
        renderer.domElement.removeEventListener('contextmenu', noMenu); ink.remove(); stage.classList.remove('pen');
        popEl.style.display = 'none'; popEl.dataset.role = '';
        stopTintFx(); { const t = stage.querySelector('.a3d-tint'), fl = stage.querySelector('.a3d-flash'); if (t) t.style.opacity = '0'; if (fl) fl.className = 'a3d-flash'; }
        disposables.forEach(d => d.dispose && d.dispose());
        castEl.style.display = 'none'; castEl.style.marginLeft = '';
      }
    };
  }

  /* ---------- 표지: 카드 하나를 재생창 없이 「장면 덩어리」로 돌려줌 (cover.js · tools/cover-build.js 가 씀) ----------
   * const S = await Arena3D.sceneOf(items, { pal }) → S.scene 을 다른 three 장면에 붙이고 S.renderStep(i, u) · S.tick(t, dt) 로 움직임.
   * 재생창이 쓰는 값(stage · bar · CUR …)은 부르는 동안만 바꿨다가 그대로 돌려놓음 */
  const coverCall = (items, sv, fn) => { const k = [stage, bar, CUR, OPTS, camState, EDIT, GLOW, CARRY]; stage = sv.stage; bar = sv.bar; CUR = items; OPTS = {}; camState = null; EDIT = false; GLOW = sv.glow || GLOW;
    try { return fn(); } finally { sv.glow = GLOW; [stage, bar, CUR, OPTS, camState, EDIT, GLOW, CARRY] = k; } };
  window.Arena3D.libs = () => loadLibs().then(L => L, e => { libs = null; throw e; });
  window.Arena3D.isOpen = () => !!(dlg && dlg.open);
  window.Arena3D.sceneOf = async (items, o = {}) => {
    const L = await loadLibs(), pal = Object.assign({}, palette()); ensureDialog(); Object.keys(o.pal || {}).forEach(k => { pal[k] = parseRGBA(o.pal[k]); });
    const sv = { stage: document.createElement('div'), bar: document.createElement('div') }; sv.stage.innerHTML = '<div class="a3d-hint"></div><div class="a3d-cast"></div>';
    const fake = () => { const c = document.createElement('canvas'); sv.stage.appendChild(c); return { domElement: c, getSize: v => v.set(800, 600), setSize() {}, setPixelRatio() {}, render() {}, shadowMap: {} }; };
    const S = coverCall(items, sv, () => { COVER = { fake }; try { return build(L, items, pal, { meta: metaOf(items), autoplay: false }); } finally { COVER = null; } });
    ['renderStep', 'tick'].forEach(k => { const f = S[k]; S[k] = (...a) => coverCall(items, sv, () => f(...a)); });
    S.STEPS.forEach(x => { x.mit = null; }); // 외생기 아이콘은 표지에 안 그림
    S.scene.background = null; S.scene.fog = null; S.scene.children.filter(c => c.isLight).forEach(l => S.scene.remove(l));
    return S;
  };

  function teardown() { if (R) { R.dispose(); R = null; } }
  function dropRenderer() { if (RENDERER) { RENDERER.dispose(); RENDERER.forceContextLoss && RENDERER.forceContextLoss(); RENDERER.domElement.remove(); RENDERER = null; } }
})();
