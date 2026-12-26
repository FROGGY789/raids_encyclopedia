/* find.js — 🔍 검색 (어디서든 부르는 창)
 *
 * 누가 부르나: hub.js 가 처음 부를 때만 받음 (독 위 검색 막대 · 독 마지막 아이콘 · 어느 화면에서든 / 와 Ctrl+K)
 *   window.JamFind = { open(말), close(), isOpen() }
 * 자료: data/find/a.json (먼저) → data/find/b.json · data/mob/idx.json · data/mob/drop.json (바로 뒤이어) — tools/find-build.py 가 만듦
 *   재료 · 채집 자리 · 퀘스트 · 스킬 설명처럼 자세한 것은 고른 결과의 것만 게시판 자료(data/…)에서 그때 읽음 → need()
 * 시간제 알람 = 채집 도우미 알람(gath-alarm.js) 그대로 · 장터 값 = 고른 아이템 하나만 받음(10분 기억)
 * 바로 가기 = JamHub.open(화면, { 무엇 }) → window.JamOpenAt · 'jam:openat' 을 그 화면이 읽어서 그 항목까지 엶
 * 권한: 묶음 find (hub.js 가 막음) · 못 보는 게시판의 결과는 목록에서 빠짐 (can)
 * 최근에 찾은 것: localStorage 'jamkeon.find.rec' (이 브라우저에만)
 */
(function () {
  'use strict';
  if (window.JamFind) return;
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const RKEY = 'jamkeon.find.rec';
  const wide = () => innerWidth > 760, huge = () => innerWidth >= 1180;
  const CLS = ['목수', '대장장이', '갑주제작사', '보석공예가', '가죽공예가', '재봉사', '연금술사', '요리사', '부대 제작'];
  const KIND = { item: '아이템', mob: '마물', quest: '퀘스트', raid: '공략', open: '여는 방법', coll: '수집', job: '직업', ach: '업적', etc: '그 외' };
  const RK = { ult: '절', ex: '토벌전', raid: '레이드', ally: '연합 레이드', dun: '던전' };
  const CK = { m: '탈것', c: '꼬마 친구', o: '오케스트리온' }, CF = { m: 'mount', c: 'minion', o: 'orch' };
  const CRK = { j: '서포트 잡', c: '비상 조우', f: '돌발 임무', m: '마물', n: '탐사기록', r: '포크 타워' };
  const BZK = { a: '로스트 기술', f: '돌발 교전', c: '비상 교전', m: '마물', n: '전과기록', r: '공성전' };

  /* ---------- 권한 ---------- */
  const can = k => { const A = window.JamAuth; return !(A && A.active) || A.can(k) !== 'h'; };

  /* ---------- 자료 받기 ---------- */
  const V = {}, W = {};
  const fetchJ = p => W[p] || (W[p] = fetch('./' + p + '?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(j => (V[p] = j), e => { delete W[p]; throw e; }));
  // 있으면 바로 주고, 없으면 받아 오면서 다 받으면 답만 다시 그림
  const bad = {};
  const need = p => V[p] || ((bad[p] || 0) < 2 && fetchJ(p).then(soon, () => { bad[p] = (bad[p] || 0) + 1; soon(); }), null);
  const undelta = l => { let p = 0; return l.map(v => (p += v)); };
  let A = null, B = null, EVJ = null, MI = null, DR = null, GA = null, TN = null, stage = 0, bootP = null, bootErr = null;
  const E = [], BY = new Map(), IT = new Map(), DROPM = new Map(), HAS = [new Set(), new Set()], ZN = new Map(), EV = new Map(); // EV 퀘스트 아이템: 번호 → [번호, 이름, 아이콘, 퀘스트, 자리, 의뢰] (data/find/ev.json)
  let MD = {}; // 돌발 · 마물 지역 번호 → Z 순서

  /* ---------- 낱말 맞추기 ---------- */
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JONG = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
  const norm = s => String(s || '').toLowerCase().replace(/[\s·'’"“”\-:：,.()（）「」『』\[\]!?~&/]/g, '');
  const cho = s => { let o = ''; for (const ch of s) { const c = ch.charCodeAt(0); o += c >= 0xAC00 && c <= 0xD7A3 ? CHO[Math.floor((c - 0xAC00) / 588)] : ch; } return o; };
  const isCho = n => n.length > 1 && /^[ㄱ-ㅎ]+$/.test(n);
  const rxE = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // 치는 중인 끝 글자(받침이 아직 없거나 다음 글자 첫소리일 때)까지 맞춤
  function rx(n) {
    const last = n[n.length - 1], c = last.charCodeAt(0), head = rxE(n.slice(0, -1)), S = String.fromCharCode;
    if (CHO.includes(last)) { const i = 0xAC00 + CHO.indexOf(last) * 588; return new RegExp(`${head}[${last}${S(i)}-${S(i + 587)}]`); }
    if (c >= 0xAC00 && c <= 0xD7A3) {
      const j = (c - 0xAC00) % 28; if (!j) return new RegExp(`${head}[${last}-${S(c + 27)}]`);
      const k = CHO.indexOf(JONG[j]); if (k >= 0) { const a = 0xAC00 + k * 588; return new RegExp(`${head}(?:${last}|${S(c - j)}[${S(a)}-${S(a + 587)}])`); }
    }
    return new RegExp(rxE(n));
  }
  // 이름에서 p 번째 글자가 낱말의 첫 글자인지 (띄어쓰기를 뺀 자리)
  const wordAt = (name, p) => { let i = 0, st = true; for (const ch of name) { const x = norm(ch); if (!x) { st = true; continue; } if (i === p) return st; if (i > p) return false; i += x.length; st = false; } return false; };
  let fQ = null, fL = null;
  function find(q) {
    const n = norm(q); if (!n) return []; const key = n + '|' + q.trim() + '|' + E.length + '|' + permSig(); if (fQ === key) return fL;
    const all = isCho(n), R = all ? null : rx(n), tk = q.trim().split(/\s+/).map(norm).filter(Boolean), T = tk.length > 1 ? tk.map(rx) : null, out = [];
    for (const e of E) {
      let s = 0;
      if (all) { const p = (e.c || (e.c = cho(e.m))).indexOf(n); if (p < 0) continue; s = p ? 230 : 420; }
      else {
        const p = e.m.search(R);
        if (p < 0) { if (T ? !T.every(t => t.test(e.m) || t.test(e.x)) : !(e.x && e.xo && R.test(e.x))) continue; s = T ? 300 : 260; }
        else s = e.m === n ? 1000 : p === 0 ? 700 : wordAt(e.n, p) ? 560 : 380;
      }
      if (!seen(e)) continue;
      out.push([s + e.w - Math.min(110, (e.m.length - n.length) * 5), e]);
    }
    out.sort((a, b) => b[0] - a[0] || a[1].m.length - b[1].m.length || (a[1].n < b[1].n ? -1 : 1));
    fQ = key; return (fL = out.map(x => x[1]));
  }
  // 없을 때: 글자가 가장 비슷한 이름
  function near(q, k = 3) {
    const n = norm(q); if (n.length < 2) return []; const g = s => { const r = new Set(); for (let i = 0; i < s.length - 1; i++) r.add(s.slice(i, i + 2)); return r; }, a = [...g(n)], ca = cho(n), out = [];
    for (const e of E) {
      const d = e.m.length - n.length; if (d > 3 || d < -3 || e.w < -30) continue;
      let h = 0; for (const x of a) if (e.m.includes(x)) h++;
      let s = 2 * h / (a.length + e.m.length - 1 || 1);
      if (!d) { let f = 0; for (let i = 0; i < n.length && f < 2; i++) if (e.m[i] !== n[i]) f++; if (f === 1) s = Math.max(s, .62); }
      if (!d && (e.c || (e.c = cho(e.m))) === ca) s += .25;
      if (s > .34 && seen(e)) out.push([s + e.w / 1000, e]);
    }
    const u = new Set(); return out.sort((x, y) => y[0] - x[0]).map(x => x[1]).filter(e => !u.has(e.n) && u.add(e.n)).slice(0, k);
  }
  function mark(t, q) {
    const n = norm(q); if (!n) return esc(t); const pos = []; let m = '', i = 0;
    for (const ch of t) { const x = norm(ch); for (let j = 0; j < x.length; j++) pos.push(i); m += x; i++; }
    let p, l; if (isCho(n)) { p = cho(m).indexOf(n); l = n.length; } else { const r = rx(n).exec(m); p = r ? r.index : -1; l = r ? r[0].length : 0; }
    if (p < 0) return esc(t); const c = [...t], a = pos[p], b = pos[p + l - 1] + 1;
    return `${esc(c.slice(0, a).join(''))}<mark>${esc(c.slice(a, b).join(''))}</mark>${esc(c.slice(b).join(''))}`;
  }
  const jong = w => { const c = String(w || '가').charCodeAt(String(w).length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28; };
  const won = v => v >= 1e4 ? (v / 1e4).toFixed(v >= 1e5 ? 0 : 1).replace(/\.0$/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '만' : v.toLocaleString('ko-KR');

  /* ---------- 목차 ---------- */
  const zn = i => A.Z[i] ? A.Z[i][0] : '';
  
  function put(k, g, id, n, ic, s, w, x, d, xo) {
    n = String(n).replace(/[\ue000-\uf8ff]\s*/g, ''); const m = norm(n); if (!m) return null; const e = { k, g, id, n, ic, s, w, m, x: x ? norm(x) : '', xo: !!xo, d, key: k + ':' + id };
    if (BY.has(e.key)) return BY.get(e.key); E.push(e); BY.set(e.key, e); return e;
  }
  // 화면 자체로 가는 줄: [화면, 이름표, 게시판, 옵션, 권한, 찾는 말]
  const PG = () => [
    ['gath', '시간제', '채집 도우미', { tab: 'now' }, 'gath.timed', '시간제 채집 알람'], ['gath', '전체 목록', '채집 도우미', { tab: 'all' }, 'gath.timed', '채집'], ['gath', '채집 도감', '채집 도우미', { tab: 'log' }, 'gath.fish', '낚시 광부 원예가 어부'],
    ['gath', '크리스탈 루트', '채집 도우미', { tab: 'crystal' }, 'gath.crystal', ''], ['gath', '암흑물질', '채집 도우미', { tab: 'dmc' }, 'gath.dmc', ''], ['gath', '먼바다 낚시', '채집 도우미', { tab: 'ocean' }, 'gath.ocean', '배 출항'], ['gath', '직감 낚시', '채집 도우미', { tab: 'intu' }, 'gath.intu', ''],
    ['etc', '보물지도', '기타', { tab: 'tmap' }, 'tmap', '상자 위치'], ['etc', '초코보 염색', '기타', { tab: 'dye' }, 'etc.dye', '초코보 색 과일 먹이기'], ['etc', '날씨', '기타', { tab: 'wx' }, 'gath.wx', '에오르제아 날씨'], ['etc', '상용구 사전', '기타', { tab: 'phr' }, 'etc.phr', '웃긴 상용구 자동 번역 채팅'], ...(A.help ? [['craft', '제작 도우미', '제작 도우미', {}, 'gath.craft', '제작']] : []),
    ['market', '시세 검색', '장터', { go: 'price' }, 'market.price', '장터 시세'], ['market', '제작 수익', '장터', { go: 'craft' }, 'market.craft', ''], ['market', '장바구니', '장터', { go: 'cart' }, 'market.favcart', ''], ['market', '재료 트래킹', '장터', { go: 'track' }, 'market.track', ''],
    ['mob', '마물 검색', '마물', { tab: 'find' }, 'mob.find', '마물사전'], ['mob', 'A·B급', '마물', { tab: 'ab' }, 'mob.find', 'a급 b급 현상수배'], ['mob', 'S급 소환', '마물', { tab: 's' }, 'mob.hunt', ''], ['mob', '돌발', '마물', { tab: 'fate' }, 'mob.zone', '돌발 임무'],
    ['quest', '고대무기', '퀘스트', { tab: 'relic' }, 'quest.relic', ''], ['quest', '채집 제작 전설도구', '퀘스트', { tab: 'tool' }, 'quest.tool', '채제작 고대무기 채집 제작 도구 하늘강철 찬란한 모웬 우주 도구'], ['quest', '절 무기', '퀘스트', { tab: 'ult' }, 'quest.ult', ''], ['quest', '잡룩', '퀘스트', { tab: 'jobgear' }, 'quest.jobgear', '직업 전용 장비'], ['quest', '중요 퀘스트', '퀘스트', { tab: 'bq' }, 'quest.bq', '직업 퀘스트 잡퀘'], ['quest', '콘텐츠 해금', '퀘스트', { tab: 'unlock' }, 'quest.unlock', ''], ['quest', '메인퀘스트', '퀘스트', { tab: 'msq' }, 'quest.msq', '메인퀘 스토리 줄거리 시나리오'], ['quest', '우호부족', '퀘스트', { tab: 'tribe' }, 'quest.tribe', ''], ['quest', '채집·제작 퀘스트', '퀘스트', { tab: 'dol' }, 'quest.dol', ''],
    ['book', '탐험수첩', '수첩', { tab: 'sslog' }, 'book.sslog', ''], ['book', '토벌수첩', '수첩', { tab: 'hunt' }, 'book.hunt', ''], ['book', '제작수첩', '수첩', { tab: 'craft' }, 'book.craft', ''], ['book', '수집 도감', '수첩', { tab: 'coll' }, 'book.coll', '탈것 꼬마 친구 오케스트리온'], ['book', '카드첩', '수첩', { tab: 'card' }, 'book.card', '트리플 트라이어드'], ['etc', '매크로', '기타', { tab: 'macro' }, 'etc.macro', ''],
    ['field', '딥던전', '특수필드', { tab: 'dd' }, 'field.dd', ''], ['field', '에우레카', '특수필드', { tab: 'eureka' }, 'field.eureka', ''], ['field', '상자 확률', '특수필드', { tab: 'eureka', box: 1 }, 'field.eureka', '잠긴 상자 행운토끼 상자 까기 확률 에우레카'], ['field', '보즈야 상자 확률', '특수필드', { tab: 'bz', box: 1 }, 'field.bz', '잠긴 상자 남부 전선 고원'], ['field', '초승달 상자 확률', '특수필드', { tab: 'cr', box: 1 }, 'field.cr', '보물상자 마법 항아리 재물당근'], ['field', '발데시온 무기고', '특수필드', { tab: 'eureka', arm: 1 }, 'field.eureka', '무기고 아르트 오와인 라이딘 절대미덕 프로토 오즈마'], ['field', '초승달 섬', '특수필드', { tab: 'cr' }, 'field.cr', '포크 타워 서포트 잡 비상 조우 지식 레벨 탐사기록 은화 금화 팬텀'], ['field', '보즈야', '특수필드', { tab: 'bz' }, 'field.bz', '세이브 더 퀸'],
    ['gear', '직업 가이드', '직업', { tab: 'guide' }, 'gear', '스킬 사이클'], ['gear', 'BiS', '직업', { tab: 'bis' }, 'gear', '추천 장비'], ['gear', '장비 계산표', '직업', { tab: 'calc' }, 'gear', '능력치'], ['gear', '장비 강의', '직업', { tab: 'lect' }, 'gear', ''],
    ['sub', '잠수함 해역 정보', '잠수함', { tab: 'sea' }, 'sub.route', ''], ['sub', '잠수함 루트', '잠수함', { tab: 'route' }, 'sub.route', ''], ['sub', '잠수함 제작', '잠수함', { tab: 'make' }, 'sub', ''],
    ['hw', '숙제', '숙제', { tab: 'mine' }, 'hw.view', '일일 주간'], ['hw', '패션체크', '숙제', { tab: 'fc' }, 'hw.fc', ''], ['ach', '업적 백과', '업적', {}, 'ach.view', ''], ['notes', '공략일지', '공략', {}, 'notes.view', '공략 기믹']
  ];
  const starT = n => '★'.repeat(n);
  // 아이템 묶음 풀기 (a.json · b.json 이 같은 모양)
  function items(T, late) {
    const id = undelta(T.i), nm = T.k.split('|'), ic = undelta(T.c), lv = undelta(T.l || []); let r = 0, z = 0;
    const cut = new Set(); for (const k of ['m', 'c', 'o']) { const c = late ? B && B[k] : A[k]; if (c) c.t.forEach(i => i && cut.add(i)); }
    id.forEach((i, n) => {
      const f = T.f.charCodeAt(n) - 48, d = { f }; if (f & 33) { d.j = parseInt(T.r[r * 4], 16); d.st = +T.r[r * 4 + 1]; d.n = parseInt(T.r.substr(r * 4 + 2, 2), 16); d.lv = lv[r++]; }
      if (f & 18) d.z = T.z[z++];
      const o = []; if (f & 4) o.push('시간제 채집'); else if (f & 2) o.push('채집'); if (f & 33) o.push(d.j > 7 ? CLS[8] : `제작 · ${CLS[d.j]} Lv${d.lv}${starT(d.st)}`); if (f & 16) o.push('낚시'); if (!o.length && f & 8) o.push('상점');
      const e = { k: 'item', g: 'item', id: i, n: nm[n], ic: ic[n], s: o.join(' · '), d, w: 30 + (f & 1 ? 8 : f & 32 ? 4 : 0) + (f & 4 ? 14 : 0) + (i < 20 ? -20 : 0) + (o.length ? 0 : -14), key: 'item:' + i, x: '' };
      if (IT.has(i)) return; IT.set(i, e);
      // 수집 도감 · 카드 · 보물지도에 따로 나오는 것은 그쪽 줄만 보이게
      if (cut.has(i) || /^카드: /.test(e.n) || TMI.has(i)) return;
      e.m = norm(e.n); if (!e.m || BY.has(e.key)) return; E.push(e); BY.set(e.key, e);
    });
  }
  let TMI = new Set();
  function build1() {
    A.Z.forEach((z, i) => ZN.set(z[0], i)); TMI = new Set(A.tm.map(t => t[0]));
    PG().forEach((p, i) => { const e = put('page', 'etc', p[0] + ':' + p[1], p[1], 0, p[2] + ' 화면', 92, p[2] + ' ' + p[5], p, 1); if (e) e.dk = p[0]; });
    (A.mc || []).forEach(m => { const e = put('page', 'etc', 'etc:macro:' + m[0], m[1] + ' 매크로', 0, `기타 · 매크로 ${m[2].length}개`, 30, '매크로 ' + m[2].join(' '), ['etc', m[1] + ' 매크로', '기타', { tab: 'macro', job: m[0] }, 'etc.macro', '', m[2]]); if (e) e.dk = 'etc'; });
    items(A.it);
    { const q = A.q, id = undelta(q.i), nm = q.k.split('|'), lv = undelta(q.l); id.forEach((i, n) => { const c = A.C[q.c[n]] || '', t = +q.t[n]; put('quest', 'quest', i, nm[n], 0, [['퀘스트', '직업 퀘스트', '우호부족', '콘텐츠 해금', '메인 퀘스트'][t], c && c.length < 9 ? c : '', lv[n] ? 'Lv' + lv[n] : ''].filter(Boolean).join(' · '), t === 1 ? 30 : 24, c, { s: +q.s[n], t, c, b: +((q.b || '')[n] || 0), lv: lv[n], z: q.z[n] }); }); }
    if (A.ud) { const u = A.ud, id = undelta(u.i); u.k.split('|').forEach((n, i) => put('duty', 'open', id[i], n, 0, `여는 방법${u.l[i] > 1 ? ' · Lv' + u.l[i] : ''}`, 26, '해금 퀘스트 여는 법', { n, lv: u.l[i] })); }
    A.ra.forEach((r, i) => put('raid', 'raid', r[0], r[1], 0, [r[3], RK[r[2]], r[4]].filter(Boolean).join(' · '), r[2] === 'ult' ? 66 : 58, [r[4], r[5], ...r[9], RK[r[2]]].join(' '), { r, i }, 1));
    for (const k of ['m', 'c']) colls(k, A[k]);
    { const c = A.cd, id = undelta(c.i); c.k.split('|').forEach((n, i) => put('card', 'coll', id[i], n, 0, '트리플 트라이어드 카드 · ' + starT(+c.s[i]), -6, '카드', { s: +c.s[i] })); }
    { const s = A.sk, id = undelta(s.i), ic = undelta(s.c); s.k.split('|').forEach((n, i) => { const J = [...s.j[i]].map(c => A.J[c.charCodeAt(0) - 97]).filter(Boolean), tr = i >= s.t; put(tr ? 'trait' : 'skill', 'job', id[i], n, ic[i], `${tr ? '특성' : '기술'} · ${J.slice(0, 3).map(j => j[1]).join(' · ')}${J.length > 3 ? ` 외 ${J.length - 3}` : ''}`, tr ? -2 : 12, J.map(j => j[1]).join(' '), { J, lv: s.l[i] }); }); }
    A.jb.forEach(j => put('job', 'job', j[0], j[0], 0, j[1] ? '직업 가이드' : `직업 퀘스트 ${j[4].length}개`, 64, '', j));
    A.eu.forEach(e => put('eu', 'mob', e[0], e[1], 0, '에우레카 · ' + zn(A.ez[e[3]]).replace('에우레카: ', ''), 44, e[2] + ' ' + e[8], e, 1));
    A.bz.forEach(b => put('bz', b[0] === 'm' ? 'mob' : 'etc', b[0] + b[1] + (b[3] >= 0 ? '_' + b[3] : ''), b[2], b[4], '보즈야 · ' + (b[0] === 'a' && b[5] ? b[5] : BZK[b[0]]), b[0] === 'a' ? 26 : b[0] === 'm' ? 14 : 18, b[5] + ' ' + BZK[b[0]] + (b[3] >= 0 ? ' ' + zn(A.bn[b[3]]) : ''), b, b[0] === 'c'));
    (A.cr || []).forEach(b => put('cr', b[0] === 'm' ? 'mob' : 'etc', b[0] + b[1] + (b[3] >= 0 ? '_' + b[3] : ''), b[2], b[4], '초승달 섬 · ' + CRK[b[0]], b[0] === 'j' ? 24 : b[0] === 'm' ? 14 : 18, b[5] + ' ' + CRK[b[0]] + (b[3] >= 0 ? ' ' + zn(A.cn[b[3]]) : ''), b, b[0] === 'c'));
    A.dd.forEach((d, i) => put('dd', 'mob', i, d[3], 0, `${A.dk[d[0]][1]} ${d[2]}층${d[1] === 'b' ? ' 보스' : ''}`, d[1] === 'b' ? 42 : 20, A.dk[d[0]][1], d));
    A.dk.forEach(d => put('dk', 'etc', d[0], d[1], 0, `딥던전 · ${d[2]}층`, 60, '딥던전', d));
    A.tm.forEach(t => put('tmap', 'etc', t[0], t[1], t[2], '보물지도 · Lv' + t[3], 26, '보물지도', t));
    A.rl.forEach(r => put('relic', 'quest', r[0], r[1], 0, '고대무기 · ' + r[2], 40, '고대무기', r));
    (A.tl || []).forEach(r => put('dtool', 'quest', r[0], r[1], 0, '채집 제작 전설도구 · ' + r[2], 39, '채집 제작 전설도구 채제작 고대무기', r));
    A.ul.forEach(u => put('ultw', 'quest', u[0], u[1] + ' 무기', 0, '절 무기 · ' + u[2], 34, '절 무기', u));
    A.tr.forEach(t => put('tribe', 'quest', t[0], t[1], t[4], '우호부족 · Lv' + t[3], 38, '우호부족', t));
    A.su.forEach(s => put('sub', 'etc', s[0], s[1], 0, `잠수함 해역 · 랭크 ${s[2]}`, 2, '잠수함 ' + (A.sm[s[3]] || ''), s));
    A.hw.forEach(h => put('hw', 'etc', h[0], h[1], h[3], '숙제 · ' + h[2], 16, '숙제', h));
    A.Z.forEach((z, i) => { if (z[1]) put('zone', 'etc', i, z[0], 0, '지역', 4, '', i); });
    stage = 1;
  }
  function colls(k, c) { const id = undelta(c.i), ic = undelta(c.c); c.k.split('|').forEach((n, i) => put('coll', 'coll', k + id[i], n, ic[i], CK[k], k === 'o' ? 6 : 22, CK[k], { k, id: id[i], t: c.t[i], n: i })); }
  const turn = () => new Promise(ok => setTimeout(ok, 0)); // 두 번째 묶음은 나눠서 만듦 (치는 동안 안 멈추게)
  async function build2() {
    undelta(B.ph[0]).forEach(i => HAS[0].add(i)); undelta(B.ph[1]).forEach(i => HAS[1].add(i));
    B.mz[0].forEach((z, i) => (MD[z] = B.mz[1][i]));
    colls('o', B.o); await turn();
    items(B.it, 1); await turn();
    { const w = B.nt[0]; undelta(B.nt[1]).forEach((i, n) => { const e = IT.get(i); if (e) { e.s = w[B.nt[2][n]]; e.d.nt = e.s; e.w += 10; } }); }
    // 퀘스트 아이템: 목차에 없던 것은 새로 넣고, 있던 것은 얻는 곳만 이음
    if (EVJ) EVJ.I.forEach(r => {
      EV.set(r[0], r); const q = evQ(r)[0], z = r[4].find(s => s[1]), t = ['퀘스트 아이템', q && `「${q[1]}」`, z && EVJ.N[z[1]]].filter(Boolean).join(' · '); let e = IT.get(r[0]);
      if (e) { if (!e.s) { e.s = t; e.w += 10; } return; }
      e = { k: 'item', g: 'item', id: r[0], n: r[1], ic: r[2], s: t, d: { f: 0, ev: 1 }, w: 4, key: 'item:' + r[0], x: '퀘스트아이템', m: norm(r[1]) }; IT.set(r[0], e); if (e.m && !BY.has(e.key)) { E.push(e); BY.set(e.key, e); }
    });
    for (const i in B.db) { const e = IT.get(+i); if (e) { e.d.db = B.db[i]; if (!e.s) { e.s = '공략 드랍'; e.w += 8; } } }
    if (DR) for (const m in DR) DR[m].forEach(x => { (DROPM.get(x[0]) || DROPM.set(x[0], []).get(x[0])).push(+m); });
    for (const [i] of DROPM) { const e = IT.get(i); if (e && !e.s) { e.s = '마물이 떨어뜨려요'; e.w += 6; } }
    IT.forEach(e => { if (!e.s) e.s = '아이템'; });
    await turn();
    if (MI) {
      const eu = new Set(A.eu.map(e => e[1])), F = MI.F, id = undelta(MI.i), nm = MI.k.split('|'), lv = MI.l.split('|'), z = MI.z.split('|');
      id.forEach((i, n) => {
        if (eu.has(nm[n])) return; const f = MI.f[n], rk = f & F.S ? 'S' : f & F.A ? 'A' : f & F.B ? 'B' : '', zs = z[n] ? z[n].split('.').map(x => MI.ZI[parseInt(x, 36)]) : [], z0 = zs.length ? zn(MD[zs[0]]) : '';
        put('mob', 'mob', i, nm[n], Math.abs(MI.c[n] || 0), [rk ? rk + '급 마물' : '', z0, lv[n] ? 'Lv' + lv[n] : ''].filter(Boolean).join(' · ') || '마물', rk === 'S' ? 48 : rk === 'A' ? 32 : rk ? 24 : 4, z0, { rk, lv: lv[n], zs });
      });
      await turn();
    }
    { const a = B.ac, id = undelta(a.i); a.k.split('|').forEach((n, i) => put('ach', 'ach', id[i], n, 0, `업적 · ${a.p[i]}점`, -34, '업적 ' + (a.t && a.t[i] || ''), { p: a.p[i] }, !!(a.t && a.t[i]))); }
    await turn();
    B.ft.forEach(([z, L, k]) => k.split('|').forEach((n, i) => put('fate', 'etc', L[i][0], n, 0, `돌발 · ${zn(MD[z])} · Lv${L[i][1]}`, -16, '돌발', { z, lv: L[i][1] })));
    B.sp.forEach(s => put('spot', 'etc', s[0], s[1], 0, '낚시터 · ' + zn(s[2]), 8, '낚시터', s));
    B.ss.forEach(s => put('ss', 'etc', s[0], s[3], 0, `탐험수첩 ${s[1]}번 · ${zn(s[4])}`, 0, '탐험수첩', s));
    stage = 2; fQ = null;
  }
  function boot() {
    return bootP || (bootP = (async () => {
      bootErr = null;
      const ga = window.JamHub && window.JamHub.gathAlarm ? window.JamHub.gathAlarm().then(g => g.index().then(ix => { GA = g; TN = ix; })) : Promise.resolve();
      A = await fetchJ('data/find/a.json'); build1(); soon(1);
      ga.then(() => soon(1), () => {});
      const [b, ev, mi, dr] = await Promise.all([fetchJ('data/find/b.json'), fetchJ('data/find/ev.json').catch(() => null), fetchJ('data/mob/idx.json').catch(() => null), fetchJ('data/mob/drop.json').catch(() => null)]);
      B = b; EVJ = ev; MI = mi; DR = dr; await build2(); soon(1);
    })().catch(e => { bootP = null; bootErr = e; soon(1); }));
  }

  /* ---------- 어느 화면으로 가는지 (앞에서부터 볼 수 있는 첫 곳) ---------- */
  // [권한, 화면, 옵션, 버튼 글]
  const FID = 1000000, LID = 2000000;
  const toolOf = nt => /^채집 제작 전설도구/.test(nt || '') ? (A.tl || []).find(r => nt.endsWith(' · ' + r[1])) : null; // 도구 · 재료 → 전설도구 묶음
  function dests(e) {
    const d = e.d, o = [];
    switch (e.k) {
      case 'item': {
        o.push(['find', 'find', { item: e.id }, '자세히 보기']); // 아이템은 「검색」 화면의 그 아이템 장으로 (wiki.js)
        const f = d.f, nt = d.nt || '', mk = ['market.price', 'market', { go: 'price', data: { id: e.id, n: e.n } }, '장터에서 보기'];
        if (f & 4) { const x = nextOf(e.id); o.push(['gath.timed', 'gath', x ? { tab: 'now', id: x.n.id } : { tab: 'now' }, '채집 도우미에서 보기']); }
        if (f & 1) o.push(['book.craft', 'book', { tab: 'craft', item: e.id }, '제작수첩에서 보기']);
        if (A.help && f & 33) o.push(['gath.craft', 'craft', { item: e.id }, '제작 도우미에서 보기']);
        if (f & 16) o.push(['gath.fish', 'gath', { tab: 'log', job: 'fsh', id: FID + e.id }, '채집 도우미에서 보기']);
        if (f & 2 && !(f & 4)) o.push(['gath.fish', 'gath', { tab: 'log', item: e.id }, '채집 도우미에서 보기']);
        if (/^고대무기/.test(nt)) { const r = A.rl.find(r => nt.includes(r[1])); o.push(['quest.relic', 'quest', { tab: 'relic', ser: r && r[0] }, '고대무기에서 보기']); }
        else if (toolOf(nt)) o.push(['quest.tool', 'quest', { tab: 'tool', ser: toolOf(nt)[0] }, '전설도구에서 보기']);
        else if (/^절 무기/.test(nt)) { const u = A.ul.find(u => nt.includes(u[1].replace(/^절 /, '')) || nt.includes(u[1])); o.push(['quest.ult', 'quest', { tab: 'ult', ult: u && u[0] }, '절 무기에서 보기']); }
        else if (/^잡룩/.test(nt)) o.push(['quest.jobgear', 'quest', { tab: 'jobgear', job: nt.split(' · ')[1] }, '잡룩에서 보기']);
        else if (/^우호부족/.test(nt)) o.push(['quest.tribe', 'quest', { tab: 'tribe' }, '우호부족에서 보기']);
        else if (/^에우레카/.test(nt)) o.push(['field.eureka', 'field', { tab: 'eureka' }, '에우레카에서 보기']);
        else if (/^보즈야/.test(nt)) o.push(['field.bz', 'field', { tab: 'bz' }, '보즈야에서 보기']);
        else if (/^초승달/.test(nt)) o.push(['field.cr', 'field', { tab: 'cr' }, '초승달 섬에서 보기']);
        if (d.db && !DROPM.has(e.id) && !(f & 11)) o.push(['notes.view', 'notes', { raid: A.ra[d.db[0]][0] }, '공략 보기']);
        if (d.ev) { const q = (EV.get(e.id)[3] || []).find(i => shown('quest:' + i)); if (q) { const x = dests(BY.get('quest:' + q))[0]; if (x) o.push([x[0], x[1], x[2], '퀘스트로 바로 가기']); } } else o.push(mk); break;
      }
      case 'mob': if (d.rk === 'S') o.push(['mob.hunt', 'mob', { tab: 's', mob: e.id }, '마물에서 보기']); else if (d.rk && d.zs[0]) o.push(['mob.find', 'mob', { tab: 'ab', zone: d.zs[0], mob: e.id }, '마물에서 보기']); o.push(['mob.find', 'mob', { tab: 'find', mob: e.id, q: e.n }, '마물에서 보기']); break;
      case 'eu': o.push(['field.eureka', 'field', { tab: 'eureka', z: d[3], fate: e.id }, '에우레카에서 보기']); break;
      case 'bz': o.push(['field.bz', 'field', { tab: 'bz', kind: d[0], id: d[1], z: d[3], n: e.n }, '보즈야에서 보기']); break;
      case 'cr': o.push(['field.cr', 'field', { tab: 'cr', kind: d[0], id: d[1], z: d[3], n: e.n }, '초승달 섬에서 보기']); break;
      case 'dd': o.push(['field.dd', 'field', { tab: 'dd', dd: A.dk[d[0]][0], floor: parseInt(d[2], 10) }, '딥던전에서 보기']); break;
      case 'dk': o.push(['field.dd', 'field', { tab: 'dd', dd: e.id, floor: 1 }, '딥던전에서 보기']); break;
      case 'quest': { const t = ['bq', 'dol', 'unlock', 'tribe'][d.s]; o.push(['quest.' + t, 'quest', { tab: t, q: e.id }, d.t === 4 ? '다음에 열리는 곳 보기' : '퀘스트로 바로 가기']); break; }
      case 'raid': o.push(['notes.view', 'notes', { raid: e.id }, '공략 보기']); if (d.r[10]) o.push(['quest.unlock', 'quest', { tab: 'unlock', duty: d.r[10] }, '여는 방법 보기']); break;
      case 'duty': o.push(['quest.unlock', 'quest', { tab: 'unlock', duty: e.id }, '가는 길 전부 보기']); { const r = A.ra.find(r => r[10] === e.id); if (r) o.push(['notes.view', 'notes', { raid: r[0] }, '공략 보기']); } break;
      case 'coll': o.push(['book.coll', 'book', { tab: 'coll', t: d.k, id: d.id }, '수집 도감에서 보기']); break;
      case 'card': o.push(['book.card', 'book', { tab: 'card', id: e.id }, '카드첩에서 보기']); break;
      case 'ach': o.push(['ach.view', 'ach', { id: e.id }, '업적에서 보기']); break;
      case 'skill': case 'trait': o.push(['gear', 'gear', { tab: 'guide', job: d.J[0] && d.J[0][0], skill: e.id, trait: e.k === 'trait' ? 1 : 0 }, '직업 가이드에서 보기']); break;
      case 'job': if (d[1]) o.push(['gear', 'gear', { tab: 'guide', job: d[1] }, '직업 가이드 열기']); { const dl = CLS.includes(e.n) || /^(광부|원예가|어부)$/.test(e.n); o.push([dl ? 'quest.dol' : 'quest.bq', 'quest', { tab: dl ? 'dol' : 'bq', job: e.n }, '퀘스트로 바로 가기']); } break;
      case 'spot': o.push(['gath.fish', 'gath', { tab: 'log', job: 'fsh', q: e.n }, '채집 도우미에서 보기']); break;
      case 'fate': o.push(['mob.zone', 'mob', { tab: 'fate', zone: d.z, fate: e.id }, '돌발에서 보기']); break;
      case 'zone': { const z = B && B.mz[0][B.mz[1].indexOf(e.id)]; if (z) o.push(['mob.find', 'mob', { tab: 'ab', zone: z }, '지역 지도 보기']); break; }
      case 'tmap': o.push(['tmap', 'etc', { tab: 'tmap', map: e.id }, '보물지도에서 보기']); break;
      case 'relic': o.push(['quest.relic', 'quest', { tab: 'relic', ser: e.id }, '고대무기에서 보기']); break;
      case 'dtool': o.push(['quest.tool', 'quest', { tab: 'tool', ser: e.id }, '전설도구에서 보기']); break;
      case 'ultw': o.push(['quest.ult', 'quest', { tab: 'ult', ult: e.id }, '절 무기에서 보기']); break;
      case 'tribe': o.push(['quest.tribe', 'quest', { tab: 'tribe', tribe: e.id }, '우호부족에서 보기']); break;
      case 'sub': o.push(['sub.route', 'sub', { tab: 'sea', pt: e.id }, '잠수함에서 보기']); break;
      case 'ss': o.push(['book.sslog', 'book', { tab: 'sslog', id: e.id }, '탐험수첩에서 보기']); break;
      case 'hw': o.push(['hw.view', 'hw', { id: e.id }, '숙제에서 보기']); break;
      case 'page': o.push([d[4], d[0], d[3], '화면 열기']); break;
    }
    return o;
  }
  const dest = e => dests(e).find(x => can(x[0])) || null;
  // 못 보는 게시판의 것은 목록에서 빠짐 · 권한이 바뀌면 다시 셈
  const PK = ['gath.timed', 'gath.fish', 'market.price', 'book.craft', 'gath.craft', 'mob.find', 'quest.bq', 'notes.view'];
  const permSig = () => { const a = window.JamAuth; return a && a.active ? (a.ready ? 1 : 0) + PK.map(k => a.can(k)[0]).join('') : ''; };
  const free = () => !(window.JamAuth && window.JamAuth.active);
  const seen = e => free() || (e.k === 'item' ? !!dest(e) : e.k === 'zone' ? can('mob.find') : !!dest(e));

  /* ---------- 에오르제아 시각 · 시간제 채집 ---------- */
  const HR = 175000, DAY = HR * 24, etNow = t => t % DAY / HR;
  function win(T, up, now) { let b = null; for (const h of T) { const s = Math.floor(now / DAY) * DAY + h * HR; for (const k of [-1, 0, 1]) { const a = s + k * DAY, z = a + up / 60 * HR; if (z > now && (!b || a < b.a)) b = { a, b: z, open: a <= now }; } } return b; }
  const lt = t => { const d = new Date(t), h = d.getHours(); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const left = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : m >= 1 ? `${m}분 ${String(s % 60).padStart(2, '0')}초` : `${s}초`; };
  const nodes = id => (TN && TN.get(+id)) || [];
  function nextOf(id) { const now = Date.now(); let b = null; for (const n of nodes(id)) { const w = win(n.t, n.up, now); if (w && (!b || w.a < b.w.a)) b = { n, w }; } return b; }
  const timeTxt = id => { const x = nextOf(id); return x ? x.w.open ? `<b class="opn">지금 열림</b> <span data-left="${x.w.b}">${left(x.w.b - Date.now())}</span> 남음` : `<span data-left="${x.w.a}">${left(x.w.a - Date.now())}</span> 뒤 열려요` : ''; };
  const hoursOf = id => [...new Set(nodes(id).flatMap(n => n.t))].sort((a, b) => a - b);
  function strip(id) {
    const T = hoursOf(id); if (!T.length) return ''; const up = nodes(id)[0].up / 60, seg = T.flatMap(h => h + up > 24 ? [[h, 24], [0, h + up - 24]] : [[h, h + up]]);
    return `<div class="ets" role="img" aria-label="에오르제아 시간 ${T.join('시, ')}시에 열려요"><div class="bar">${seg.map(([a, b]) => `<i style="left:${a / 24 * 100}%;width:${(b - a) / 24 * 100}%"></i>`).join('')}<u class="now" style="left:${etNow(Date.now()) / 24 * 100}%"></u></div><div class="hh">${[0, 6, 12, 18, 24].map(h => `<span style="left:${h / 24 * 100}%">${h}시</span>`).join('')}</div></div>`;
  }
  const jobK = j => j === 'min' ? '광부' : '원예가';
  const zK = z => { const D = V['data/gather/nodes.json'] || GD(); const o = D && D.zones && D.zones[z]; return o ? o.ko : ''; };
  let gd = null; const GD = () => { if (!gd && GA && GA.data) GA.data().then(j => { gd = j; }); return gd; };
  // 지금 열려 있거나 곧 열리는 것 몇 개 (채집터가 겹치지 않게)
  function openNow(n) {
    if (!TN || !can('gath.timed')) return []; const s = new Set(), l = [];
    TN.forEach((_, id) => { const e = IT.get(id); if (!e || !e.m || e.n.startsWith('소장용')) return; const x = nextOf(id); if (x) l.push([x.w.open ? 0 : 1, x.w.open ? x.w.b : x.w.a, id, x.n]); });
    return l.sort((a, b) => a[0] - b[0] || (a[0] ? a[1] - b[1] : b[1] - a[1]) || b[2] - a[2]).filter(x => { const z = x[3].z + '|' + (x[3].name && x[3].name.ko); return !s.has(z) && s.add(z); }).slice(0, n).map(x => IT.get(x[2]));
  }

  /* ---------- 알람 (채집 도우미 알람 그대로) ---------- */
  const BELL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5a1.6 1.6 0 0 1 1.600 1.600v.600a6.200 6.200 0 0 1 4.600 6v3.900l1.700 2.300c.500.700 0 1.600-.800 1.600H4.900c-.800 0-1.300-.900-.800-1.600l1.700-2.300v-3.900a6.200 6.200 0 0 1 4.600-6v-.600A1.600 1.600 0 0 1 12 2.500zM9.600 19.600h4.800a2.400 2.400 0 0 1-4.800 0z"/></svg>';
  const alOk = id => !!GA && can('gath.alarm') && nodes(id).length > 0;
  const alOn = id => !!GA && nodes(id).some(n => GA.has(n.id));
  const alBtn = (id, c, tx) => !alOk(id) ? '' : `<button type="button" class="${c} al${alOn(id) ? ' on' : ''}" data-al="${id}" data-tx="${esc(tx || '알람 추가')}" aria-pressed="${alOn(id)}"${tx === '' ? ` aria-label="${esc(IT.get(+id).n)} 알람"` : ''}>${BELL}${tx === '' ? '' : `<span class="tx">${alOn(id) ? (tx ? tx.replace(/알람$/, '알람 켜짐') : '알람 켜짐') : esc(tx || '알람 추가')}</span>`}</button>`;
  function alarm(id) {
    id = +id; if (!alOk(id)) return; const on = !alOn(id), x = nextOf(id), n = IT.get(id).n;
    if (on) { GA.add(x.n, null, id); toast(`🔔 ${n} 알람을 넣었어요`, x.w.open ? '지금 열려 있어요' : `${lt(x.w.a)}에 열리면 알려 드려요`); }
    else { nodes(id).filter(k => GA.has(k.id)).forEach(k => GA.remove(k.id)); toast(`${n} 알람을 뺐어요`, ''); }
  }
  function paintAl() { if (!R) return; R.querySelectorAll('[data-al]').forEach(b => { const on = alOn(+b.dataset.al), t = b.querySelector('.tx'), x = b.dataset.tx; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (t) t.textContent = on ? (x === '알람 추가' ? '알람 켜짐' : x.replace(/알람$/, '알람 켜짐')) : x; }); }
  let toT = 0;
  let tell = null; // 창이 닫혀 있을 때 알림을 대신 띄울 곳 (wiki.js)
  function toast(a, b) { if (!R) { if (tell) tell(a, b); return; } let t = R.querySelector('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); R.appendChild(t); void t.offsetWidth; } t.innerHTML = `<b>${esc(a)}</b>${b ? `<span>${esc(b)}</span>` : ''}`; t.classList.add('on'); clearTimeout(toT); toT = setTimeout(() => t.classList.remove('on'), 2600); }

  /* ---------- 장터 값 (고른 것 하나만 · 10분 기억) ---------- */
  const PC = new Map(); let prT = 0, prW = 0;
  function scope() {
    let t = {}; try { t = JSON.parse(localStorage.getItem('jamkeon.mkt.set')) || {}; } catch (e) {} const M = window.JamMarket && window.JamMarket.meta && window.JamMarket.meta();
    return t.server && t.server !== 'dc' ? String(t.server) : (M && M.dc) || '한국';
  }
  const avg = L => { const p = (L || []).map(l => l.pricePerUnit).filter(v => v > 0).sort((a, b) => a - b); if (!p.length) return null; const k = p.filter(v => v <= p[p.length >> 1] * 3); return Math.round(k.reduce((a, v) => a + v, 0) / k.length); };
  const pOf = id => { const c = PC.get(scope() + '|' + id); return c && Date.now() - c.t < 6e5 ? c : null; };
  function wantPrice(id) {
    if (id < 2 || id >= 2e6 || !can('market.price') || pOf(id)) return; if (prW === id) return; prW = id; clearTimeout(prT);
    prT = setTimeout(async () => { // 치는 동안에는 받지 않고, 잠깐 멈춘 뒤 고른 것만
      const sc = scope(), key = sc + '|' + id, ac = new AbortController(), to = setTimeout(() => ac.abort(), 15000); let c;
      try {
        const r = await fetch(`https://universalis.app/api/v2/${encodeURIComponent(sc)}/${id}?listings=20&entries=20`, { signal: ac.signal });
        if (r.status === 404) c = { na: 1 };
        else if (!r.ok) c = { er: 1 };
        else { const j = await r.json(), l = j.listings || [], h = avg(j.recentHistory); c = { min: l.length ? Math.min(...l.map(x => x.pricePerUnit)) : null, avg: h == null ? avg(l) : h, n: l.length, w: j.worldName || '' }; }
      } catch (e) { c = { er: 1 }; } finally { clearTimeout(to); }
      c.t = c.er ? Date.now() - 57e4 : Date.now(); PC.set(key, c); if (prW === id) prW = 0; soon();
    }, 500);
  }
  function priceH(id) {
    if (id < 2 || id >= 2e6 || !can('market.price')) return null; const c = pOf(id); if (!c) { wantPrice(id); return { big: '', ds: '장터 값을 불러오는 중이에요' }; }
    if (c.na) return { big: '', ds: '장터에서 거래할 수 없어요', na: 1 }; if (c.er) return { big: '', ds: '장터 값을 불러오지 못했어요', na: 1 }; if (c.min == null && c.avg == null) return { big: '', ds: '장터에 올라온 것이 없어요', na: 1 };
    return { v: c.min == null ? c.avg : c.min, big: c.min == null ? `${won(c.avg)}<small>길 · 최근 평균</small>` : `${won(c.min)}<small>길 · 지금 가장 싼 것</small>`, ds: c.min == null ? '지금 올라온 것은 없어요' : `${c.avg != null ? `최근 평균 ${won(c.avg)}길 · ` : ''}올라온 것 ${c.n >= 20 ? '20개 이상' : c.n + '개'}` };
  }

  /* ---------- 제작 재료 ---------- */
  let REC = null, USED = null;
  function recs() {
    if (REC) return REC; const L = CLS.slice(0, 8).map((_, i) => need(`data/craft/r-${i}.json`)); if (L.some(x => !x)) return null;
    REC = new Map(); USED = new Map();
    L.forEach((f, j) => f.R.forEach(r => { if (!REC.has(r[2])) REC.set(r[2], { j, lv: r[3], st: r[4], y: r[5] || 1, in: r.slice(6) }); }));
    REC.forEach((r, id) => { for (let i = 0; i < r.in.length; i += 2) if (r.in[i] >= 20) (USED.get(r.in[i]) || USED.set(r.in[i], []).get(r.in[i])).push(id); });
    return REC;
  }
  // 한 물건의 레시피: 제작수첩에 있으면 거기서, 아니면(32) 제작 도우미 조각에서 그 물건 것만
  const mkOk = e => e.d.f & 1 ? can('book.craft') : e.d.f & 32 ? !!A.help && can('gath.craft') : false;
  function recOf(id) {
    id = +id; const e = IT.get(id), f = e ? e.d.f : 0; if (f & 1) { const m = recs(); return m && m.get(id); } if (!(f & 32) || !B || !A.help) return null;
    let k = B.cp.findIndex(x => x > id); k = (k < 0 ? B.cp.length : k) - 1; const P = need(`data/craftall/p-${k}.json`), x = P && P[id] && P[id].r; return x ? { j: x.j, lv: x.l, st: x.s || 0, y: x.y || 1, in: x.i } : null;
  }
  const isRec = id => { const e = IT.get(+id); return !!(e && e.d.f & 33); };
  const ings = id => { const r = recOf(id), o = []; if (!r) return o; for (let i = 0; i < r.in.length; i += 2) o.push([r.in[i], r.in[i + 1]]); return o.sort((a, b) => (a[0] < 20) - (b[0] < 20)); };
  // 중간 재료까지 풀어서 처음부터 모을 것
  function base(id) { const o = new Map(), f = (i, n, d) => { const r = recOf(i); if (!r || d > 5) { o.set(i, (o.get(i) || 0) + n); return; } const m = Math.ceil(n / r.y); ings(i).forEach(([a, q]) => f(a, q * m, d + 1)); }; f(id, 1, 0); return [...o].sort((a, b) => (a[0] < 20) - (b[0] < 20) || !!nodes(b[0]).length - !!nodes(a[0]).length); }
  function srcTag(id) {
    if (id < 20) return ['크리스탈', '']; const e = IT.get(+id), f = e ? e.d.f : 0;
    if (f & 4) return ['시간제', 'tm']; if (f & 33) return [CLS[e.d.j], 'mk']; if (B && B.sh[id] && B.pr[id]) return ['상점 ' + B.pr[id].toLocaleString('ko-KR') + '길', 'sh']; if (f & 2) return ['채집', 'ga']; if (f & 16) return ['낚시', 'ga']; if (DROPM.has(+id)) return ['마물', 'mo']; if (B && B.pr[id]) return ['상점', 'sh']; return ['', ''];
  }

  /* ---------- 그림 조각 ---------- */
  const LENS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.8"/><path d="M20 20l-4.6-4.6"/></svg>';
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const GL = {
    job: '<path d="M12 3.5 19 6v5.5c0 4.500-3 7.500-7 9-4-1.500-7-4.500-7-9V6z"/><path d="M12 8v7M9 11h6"/>', item: '<path d="M12 3l7.500 4.200v9.600L12 21l-7.500-4.200V7.200z"/><path d="M4.800 7.400 12 11.500l7.200-4.100M12 11.500V21"/>',
    mob: '<path d="M12 13c3 0 5.400 2 5.400 4.200 0 2-1.900 2.600-3.400 2.200-1.300-.4-2.700-.4-4 0-1.500.4-3.400-.2-3.400-2.200C6.600 15 9 13 12 13z"/><circle cx="6.300" cy="10.300" r="1.500"/><circle cx="17.700" cy="10.300" r="1.500"/><circle cx="9.700" cy="6.800" r="1.600"/><circle cx="14.300" cy="6.800" r="1.600"/>',
    open: '<circle cx="8" cy="15.5" r="4.5"/><path d="M11.3 12.200 20 3.500M16 7.500l3 3M13.500 10l2.200 2.200"/>',
    quest: '<path d="M7 4h11v13a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3h9"/><path d="M10 8h5M10 12h5"/>', raid: '<path d="M12 5.500C10 4 7 3.700 4 4v14c3-.3 6 0 8 1.500 2-1.500 5-1.800 8-1.500V4c-3-.3-6 0-8 1.500zM12 5.500V19"/>',
    coll: '<path d="M12 4l2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.700 9.600 9z"/>', ach: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM12 14v4M8 20h8M7 6H4c0 3 1 4.500 3.500 5M17 6h3c0 3-1 4.500-3.500 5"/>', etc: '<circle cx="12" cy="10" r="3"/><path d="M12 21c-4-4.500-6.500-7.500-6.500-11a6.500 6.500 0 0 1 13 0c0 3.500-2.500 6.500-6.500 11z"/>'
  };
  const glyph = g => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${GL[g] || GL.etc}</svg>`;
  const ico = (src, z, g, c) => `<span class="ic${c ? ' ' + c : ''}" style="--z:${z}px">${glyph(g || 'item')}${src ? `<img src="${src}" alt="" decoding="async" onerror="this.remove()">` : ''}</span>`;
  // 퀘스트 표시: 일반 = 금색 느낌표 · 중요 = 파란 느낌표에 더하기 (게임에서 머리 위에 뜨는 색 그대로 · 그림은 직접 그린 것)
  const QK = b => { const [d, m, s, l] = b ? ['#0d2c66', '#2f7ff0', '#1c5bc4', '#a9d2ff'] : ['#5a3504', '#f7b928', '#d98a10', '#fff0b0'], X = b ? -1.6 : 0;
    return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11.4" fill="${d}"/><circle cx="12" cy="12" r="10.1" fill="${m}"/><path d="M2.300 14.500A10.100 10.100 0 0 0 21.700 14.500 12.600 12.600 0 0 1 2.300 14.500z" fill="${s}"/><circle cx="12" cy="12" r="8.700" fill="none" stroke="${l}" stroke-width=".9" opacity=".75"/><path d="M5.600 7.600A7.800 7.800 0 0 1 14 4.400" fill="none" stroke="#fff" stroke-width="1.500" stroke-linecap="round" opacity=".8"/><g transform="translate(${X} 0)" fill="#fff" stroke="${d}" stroke-width="2.200" stroke-linejoin="round" paint-order="stroke"><path d="M10.100 5.600h3.800l-.8 8h-2.200z"/><circle cx="12" cy="16.900" r="1.850"/></g>${b ? `<path d="M17.300 12.300v6.400M14.100 15.500h6.400" stroke="${d}" stroke-width="4.600" stroke-linecap="round"/><path d="M17.300 12.300v6.400M14.100 15.500h6.400" stroke="#fff" stroke-width="2.300" stroke-linecap="round"/>` : ''}</svg>`; };
  const iIco = (id, z) => { const e = IT.get(+id); return ico(e && e.ic ? ICO(e.ic) : '', z, 'item'); };
  let artN = 0;
  function photo(e) {
    if (e.k === 'raid') return `./assets/raids/${e.id}.webp`; if (e.k === 'eu') return e.d[10] ? `./assets/eumob/${e.id}.webp` : ''; if (e.k === 'dd') return e.d[4] ? `./assets/ddmob/${e.d[4]}.webp` : '';
    if (e.k !== 'mob') return ''; if (HAS[0].has(e.id)) return `./assets/mob/h/${e.id}.webp`; if (HAS[1].has(e.id)) return `./assets/mob/s/${e.id}.jpg`;
    // 사진 없는 보스는 그 보스의 공략 그림 (공략 이름이 보스 이름으로 끝나는 것만)
    if (e.b === undefined) { const r = A.ra.find(r => r[9].includes(e.n) && norm(r[1]).endsWith(e.m)); e.b = r ? r[0] : ''; } return e.b ? `./assets/raids/${e.b}.webp` : '';
  }
  function eIco(e, z = 40) {
    if (e.k === 'page' || e.k === 'dk') { const a = window.JamHub && window.JamHub.art; return `<span class="ic pg" style="--z:${z}px">${a ? a(e.k === 'dk' ? 'field' : e.dk, '_f' + (artN = (artN + 1) % 999)) : ''}</span>`; }
    if (e.k === 'job') return e.d[1] ? ico(`./assets/jobs/r/${e.d[1]}.png`, z, 'job', 'jb') : ico('', z, 'job', 'jb');
    if (e.k === 'quest') return `<span class="ic pg qk" style="--z:${z}px">${QK(e.d.b)}</span>`;
    const p = photo(e); if (p) return ico(p, z, e.g, 'ph');
    return ico(e.ic ? ICO(e.ic) : '', z, e.g);
  }

  /* ---------- 지도 (확대 · 끌기는 공용 지도 확대 JamMapZoom) ---------- */
  const MAPU = m => 'https://v2.xivapi.com/api/asset/map/' + m;
  let mzP = null; const loadMZ = () => { if (window.JamMapZoom || mzP) return; mzP = new Promise(ok => { const s = document.createElement('script'); s.src = './book.js?v=' + VER; s.onload = s.onerror = ok; document.head.appendChild(s); }).then(() => { if (R && window.JamMapZoom) { window.JamMapZoom.on(R.querySelector('.pal')); soon(); } }); };
  // z = [이름, 그림, 배율, 에테라이트] · pts [[x, y]…] · r 세로/가로 · s 몇 배로 당겨 보일지
  function map(z, pts, o = {}) {
    if (!z || !z[1]) return ''; loadMZ(); const MZ = window.JamMapZoom, r = o.r || .7; let s = o.s || (pts.length > 1 ? 1.05 : 2.1); const f = v => (v - 1) * (z[2] / 100) / 41 * 100;
    const P = pts.filter(p => p[0]).map(p => [f(p[0]), f(p[1])]); if (!P.length && !o.any) return '';
    // 자리가 하나면: 가장 가까운 에테라이트까지 같이 보이게 잡고 길을 이음
    const a0 = P.length === 1 && (z[3] || []).map(a => [f(a[1]), f(a[2])]).sort((a, b) => Math.hypot(a[0] - P[0][0], a[1] - P[0][1]) - Math.hypot(b[0] - P[0][0], b[1] - P[0][1]))[0], Q = a0 ? [P[0], a0] : P;
    if (a0) s = Math.max(1, Math.min(s, 100 / Math.max(Math.abs(a0[0] - P[0][0]) * 1.6 + 10, (Math.abs(a0[1] - P[0][1]) * 1.6 + 10) / r)));
    const cx = Q.length ? Q.reduce((a, p) => a + p[0], 0) / Q.length : 50, cy = Q.length ? Q.reduce((a, p) => a + p[1], 0) / Q.length : 50, sx = 100 / s, sy = sx * r, cl = (v, m) => Math.max(0, Math.min(m, v)), x0 = cl(cx - sx / 2, 100 - sx), y0 = cl(cy - sy / 2, 100 - sy);
    const X = x => (x - x0) / sx * 100, Y = y => (y - y0) / sy * 100, v = [x0, y0, sx, sy].map(n => n.toFixed(3)).join(','), k = 'find|' + z[1] + '|' + v, n = v => v.toFixed(2) + '%';
    const ae = (z[3] || []).map(a => [X(f(a[1])), Y(f(a[2])), a[0]]).filter(a => a[0] > -40 && a[0] < 140 && a[1] > -40 && a[1] < 140);
    return `<figure class="mp jmz${MZ ? MZ.cls(k) : ''}" data-k="${esc(k)}" data-v="${v}" style="aspect-ratio:${1 / r}"><div class="jmz-l" style="${MZ ? MZ.sty(k) : ''}"><img src="${MAPU(z[1])}" alt="${esc(z[0])} 지도" draggable="false" style="width:${n(1e4 / sx)};left:${n(-x0 / sx * 100)};top:${n(-y0 / sy * 100)}" onerror="this.remove()">${ae.map(a => `<i class="ae${(a0 && a[0] === X(a0[0]) && a[1] === Y(a0[1]) ? X(P[0][0]) > a[0] && a[0] > a[2].length * 4 + 6 : a[0] > 62) ? ' l' : ''}" style="left:${n(a[0])};top:${n(a[1])}"><em>${esc(a[2])}</em></i>`).join('')}${a0 ? `<svg class="rt" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${['a', 'b'].map(c => `<path class="${c}" d="M${X(a0[0]).toFixed(2)} ${Y(a0[1]).toFixed(2)}L${X(P[0][0]).toFixed(2)} ${Y(P[0][1]).toFixed(2)}"/>`).join('')}</svg>` : ''}${P.map(p => `<i class="pin${P.length > 1 ? ' sm' : ''}" style="left:${n(X(p[0]))};top:${n(Y(p[1]))}"></i>`).join('')}</div><figcaption><b>${esc(z[0])}</b>${pts.length === 1 && pts[0][0] ? `<span>X ${pts[0][0]} · Y ${pts[0][1]}</span>` : pts.length > 1 ? `<span>나오는 자리 ${pts.length}곳</span>` : ''}</figcaption><button type="button" class="jmz-0">원래 크기</button></figure>`;
  }
  const zz = i => A.Z[i] ? [A.Z[i][0], A.Z[i][1], A.Z[i][2], A.Z[i][3]] : null;
  const zName = n => ZN.has(n) ? zz(ZN.get(n)) : null;

  /* ---------- 답 조각 ---------- */
  const line = (a, b) => [a, b]; // [왼쪽 글, 오른쪽 html]
  // 퀘스트 아이템 한 자리의 [무엇으로, 어디서] · 쓰는 퀘스트와 의뢰 [번호, 이름, 레벨]
  const evT = s => s[0] === 'g' ? `${s[4]} 채집` : s[0] === 'f' ? s[6] || '낚시' : s[0] === 'm' ? '마물' : s[0] === 'n' ? '건네받기' : s[0] === 'd' ? '임무 공략' : s[0] === 'e' ? '돌발 임무' : '줍기 · 조사';
  const evN = s => s[0] === 'g' || s[0] === 'f' || s[6] === '지정 지점' ? '' : s[6];
  const evQ = r => r[3].map(i => { const q = EVJ.Q[i], e = BY.get('quest:' + i); return q ? [i, q[0], q[1]] : e ? [i, e.n, e.d.lv] : null; }).filter(Boolean).concat((r[5] || []).map(i => EVJ.L[i] && [0, '의뢰 · ' + EVJ.L[i][0].replace(/^획득 임무: /, ''), EVJ.L[i][1]]).filter(Boolean));
  // 아이템: { pos, near, get:[[왼, 오른]], mobs:[id], raids:[순서], quest:[[퀘스트, 개수]], use:[아이템], mate:[아이템] }
  function itemP(e) {
    const id = e.id, f = e.d.f, P = { get: [], mobs: [], raids: [], quest: [], use: [], mate: [] };
    if (f & 4 && can('gath.timed')) {
      const x = nextOf(id); if (x) {
        const z = zK(x.n.z), Z = zName(z); P.near = x; P.pos = [Z || [z, null, 100, []], [[x.n.x, x.n.y]]];
        const u = new Set(); nodes(id).forEach(n => { const k = n.z + '|' + (n.name && n.name.ko); if (!u.has(k)) { u.add(k); P.get.push(line(`${jobK(n.job)} 채집`, `${esc(zK(n.z))} <i>${n.x}, ${n.y}</i>`)); } });
        P.mate = (x.n.items || []).filter(i => i.id !== id && i.id >= 20 && IT.has(i.id)).map(i => i.id).slice(0, 4);
      }
    } else if (f & 2 && can('gath.fish')) {
      const g = need('data/gather/log.json'); if (g) {
        const u = new Set(); g.items.filter(i => i[1] === id).forEach(i => i[9].forEach(k => { const n = g.nodes[k]; if (!n || u.has(n[0]) || u.size > 2) return; u.add(n[0]); const z = g.zones[n[0]] ? g.zones[n[0]].ko : ''; P.get.push(line(`${i[0] ? '원예가' : '광부'} 채집`, `${esc(z)} <i>${n[1]}, ${n[2]}</i>`)); if (!P.pos) P.pos = [zName(z), [[n[1], n[2]]]]; }));
      }
    }
    if (B) {
      const fi = f & 16 && can('gath.fish') && B.fi[id]; if (fi) fi.slice(0, 3).forEach(x => { P.get.push(line('낚시', `${esc(x[0])}${x[4] ? ` <i>미끼 ${esc(x[4])}</i>` : ''}`)); if (!P.pos && x[2]) P.pos = [zz(x[1]), [[x[2], x[3]]]]; });
      const s = B.sh[id], pr = B.pr[id]; if (s && pr) { P.get.push(line(`상점 ${pr.toLocaleString('ko-KR')}길`, `${esc(s[1])} <i>${esc(zn(s[2]))} ${s[3]}, ${s[4]}</i>`)); if (!P.pos) P.pos = [zz(s[2]), [[s[3], s[4]]]]; } else if (pr && !P.get.length) P.get.push(line('상점', `${pr.toLocaleString('ko-KR')}길`));
      if (can('notes.view')) P.raids = B.db[id] || []; P.quest = (B.nq[id] || []).filter(x => shown('quest:' + x[0]));
    }
    if (can('mob.find')) P.mobs = (DROPM.get(id) || []).filter(m => BY.has('mob:' + m));
    if (can('book.craft')) { recs(); P.use = (USED && USED.get(id)) || []; }
    if (e.d.nt) P.get.push(line('얻는 곳', esc(toolOf(e.d.nt) ? '채집 제작 전설도구' : e.d.nt)));
    const ev = EV.get(id); if (ev && !P.get.length) {
      ev[4].slice(0, 5).forEach(s => P.get.push(line(evT(s), s[1] ? `${esc([evN(s), EVJ.N[s[1]]].filter(Boolean).join(' · '))} <i>${s[2]}, ${s[3]}</i>` : esc(s[6])))); if (ev[4].length > 5) P.get.push(line('', `그 밖에 ${ev[4].length - 5}곳`));
      const p = ev[4].find(s => s[1]); if (p && !P.pos) { const Z = EVJ.Z[p[1]] || zName(EVJ.N[p[1]]); if (Z) P.pos = [Z, ev[4].filter(s => s[1] === p[1]).map(s => [s[2], s[3]])]; }
    }
    if (ev) P.eq = evQ(ev);
    return P;
  }
  const shown = k => { const e = BY.get(k); return e && seen(e) ? e : null; };
  const RN = {};
  // 퀘스트: { facts, pos, prev, next, open, need }
  function questP(e) {
    const d = e.d, P = { facts: [], prev: [], next: [], open: [], need: [] }, fact = (a, b) => b && P.facts.push([a, b]); fact('레벨', d.lv);
    const lk = i => shown('quest:' + i), at = (npc, z, x, y, Z) => { fact('주는 사람', npc); fact('곳', z); if (x) P.pos = [Z || zName(z), [[x, y]]]; };
    if (d.s === 0 || d.s === 3) {
      const j = need('data/bq/bq.json'); if (!j) { P.wait = 1; return P; } RN.b = RN.b || new Map(j.Q.concat(j.QX).map(q => [q[0], q])); const q = RN.b.get(e.id);
      if (q) { const z = j.Z[q[8]] || [], c = j.C[q[4]] || ''; if (c) fact('직업', c.length > 16 ? '여러 직업' : c); at(q[7], z[0], q[9], q[10], z[2] ? [z[0], z[2], z[3], (zName(z[0]) || [])[3] || []] : null); P.prev = q[11].filter(lk); P.next = q[13].filter(lk); P.open = q[14].map(u => u[2]).filter(Boolean); }
      else if (d.s === 3) fact('곳', zn(d.z));
    } else if (d.s === 1) {
      const j = need('data/quest/dol.json'); if (!j) { P.wait = 1; return P; } RN.d = RN.d || new Map(j.Q.map(q => [q.id, q])); const q = RN.d.get(e.id);
      if (q) { fact('직업', d.c); at(q.npc, j.Z[q.p && q.p[0]], q.p && q.p[1], q.p && q.p[2]); P.prev = (q.prev || []).filter(lk); P.next = j.Q.filter(x => (x.prev || []).includes(e.id)).map(x => x.id).filter(lk); P.need = (q.need || []).map(x => [x.i, x.n]); if (q.msq) P.msq = q.msq; }
    } else {
      const j = need('data/unlock/unlock.json'); if (!j) { P.wait = 1; return P; } const q = j.Q[e.id];
      if (q) { at(j.N[q[3]], j.P[q[4]], q[5], q[6]); P.prev = (q[7] || []).filter(lk); for (const k in j.Q) if ((j.Q[k][7] || []).includes(e.id) && lk(k)) P.next.push(+k); P.open = j.D.filter(x => x[6] === e.id).map(x => x[1]); }
    }
    if (B && !P.need.length) for (const i in B.nq) for (const x of B.nq[i]) if (x[0] === e.id) P.need.push([+i, x[1]]);
    P.prev = P.prev.slice(0, 2); P.next = P.next.slice(0, 3); P.need = P.need.filter(x => IT.has(x[0])); return P;
  }
  // 마물(에우레카 · 보즈야 · 딥던전 보스도): { photo, facts, how, pos, drop, raids }
  function mobP(e) {
    const P = { photo: photo(e), facts: [], drop: [], raids: [] }, d = e.d, fact = (a, b) => b && P.facts.push([a, b]);
    if (e.k === 'eu') { const z = A.ez[d[3]]; fact('레벨', String(d[6]).split('~').filter((x, i, a) => a.indexOf(x) === i).join('~')); fact('속성', d[7]); fact('지역', zn(z).replace('에우레카: ', '')); if (d[4]) P.pos = [zz(z), [[d[4], d[5]]]]; if (d[8]) P.how = [`근처의 「${d[8]}」${jong(d[8]) ? '을' : '를'} 많이 잡으면 돌발 「${d[2]}」${jong(d[2]) ? '이' : '가'} 열려요`]; P.drop = d[9].filter(x => IT.has(x[0])); return P; }
    if (e.k === 'dd') { const k = A.dk[d[0]], j = need(`data/field/dd/${k[0]}.json`); fact('딥던전', k[1]); fact('층', d[2] + '층'); if (j) { const b = d[1] === 'b' ? j.bosses.find(x => x.name === e.n && String(x.floor) === String(d[2])) : j.dangers.find(x => x.name === e.n && x.floors === d[2]); if (b) P.how = b.mech ? b.mech.slice(0, 4).map(m => `${m.name}: ${m.how}`) : [b.why, b.how].filter(Boolean); } P.howT = d[1] === 'b' ? '주의할 기술' : '왜 위험해요'; return P; }
    fact('등급', d.rk && d.rk + '급'); fact('레벨', d.lv); const z = d.zs.length ? MD[d.zs[0]] : -1; fact('지역', zn(z)); P.zs = d.zs.map(x => zn(MD[x]));
    const j = d.zs.length && z >= 0 ? need(`data/mob/z/${d.zs[0]}.json`) : null;
    if (j) { let p = []; if (d.rk) { const by = (j[d.rk + 'by'] || {})[e.id]; p = (j[d.rk] || []).filter((_, i) => !by || by.includes(i)); } else p = (j.m || []).filter(m => m[0] === e.id && m[1]).map(m => [m[1], m[2]]); if (p.length) P.pos = [[j.ko, j.map, +j.sf, (zz(z) || [])[3] || []], p.map(x => [x[0], x[1]])]; }
    if (d.rk === 'S') { const s = need('data/mob/srank.json'), r = s && s.S.find(x => x.i === e.id); if (r) { P.how = r.st && r.st.length ? r.st : [r.h]; if (r.r && r.r[0]) fact('다시 나와요', r.r[0] === r.r[1] ? r.r[0] + '시간 뒤' : `${r.r[0]}~${r.r[1]}시간 뒤`); } }
    if (DR && DR[e.id]) P.drop = DR[e.id].filter(x => IT.has(x[0])).map(x => [x[0], 0]);
    if (can('notes.view')) P.raids = A.ra.map((r, i) => r[9].includes(e.n) ? i : -1).filter(i => i >= 0).slice(0, 4);
    return P;
  }
  // 여는 방법 (콘텐츠 해금 자료): { st 할 것 차례, no 도움말, pos, prev, wait }
  function dutyP(id) {
    const P = { st: [], no: '', prev: [], facts: [] }; if (!can('quest.unlock')) return P; const j = need('data/unlock/unlock.json'); if (!j) { P.wait = 1; return P; }
    const d = j.D.find(x => x[0] === id); if (!d) return P; const k = d[6], q = j.Q[k], nm = c => (j.D.find(x => x[0] === c) || [])[1];
    P.facts = [['종류', j.T[d[3]] || '콘텐츠'], d[4] > 1 ? ['레벨', d[4]] : 0, d[5] ? ['아이템 레벨', d[5]] : 0].filter(Boolean); if (!q) { P.no = (j.H || {})[id] || ''; return P; }
    const talk = k >= 9e5, at = q[4] >= 0 ? `${j.P[q[4]]}${q[5] ? ` X ${q[5]} · Y ${q[6]}` : ''}` : '';
    if (talk) q[7].forEach(i => { const p = j.Q[i]; if (p) P.st.push([`「${p[0]}」 ${p[9] ? '메인 퀘스트' : '퀘스트'} 마치기`, p[3] >= 0 && p[4] >= 0 ? `${j.N[p[3]]} · ${j.P[p[4]]}${p[5] ? ` X ${p[5]} · Y ${p[6]}` : ''}` : '']); });
    (j.R[k] || []).forEach(c => { if (nm(c)) P.st.push([`「${nm(c)}」 깨기`, '']); });
    P.st.push(talk ? [q[0], at] : [`「${q[0]}」 ${q[9] ? '메인 퀘스트' : '퀘스트'} 하기`, [q[3] >= 0 ? j.N[q[3]] : '', at].filter(Boolean).join(' · ')]);
    P.no = (j.K || {})[k] || ''; if (q[5] && q[4] >= 0) P.pos = [zName(j.P[q[4]]), [[q[5], q[6]]]]; P.prev = (talk ? q[7] : [k]).filter(i => shown('quest:' + i)); return P;
  }
  // 그 콘텐츠의 업적 (업적 설명에 콘텐츠 이름이 있는 것)
  function achOf(id) { if (!A.ud || !can('ach.view')) return []; const x = BY.get('duty:' + id); if (!x) return []; const n = norm(x.n.replace(/(편(?:\(영웅\))?)\s*\d+$/, '$1')); return E.filter(e => { if (e.k !== 'ach' || !e.xo) return false; const p = e.x.indexOf(n); return p >= 0 && !/^영웅/.test(e.x.slice(p + n.length)) && !(/[진극절멸]$/.test(e.x.slice(0, p)) && !/^[진극절멸]/.test(n)); }); }
  const dutyH = P => (P.st.length ? `<ol class="stp ud">${P.st.map(s => `<li><b>${esc(s[0])}</b>${s[1] ? `<span>${esc(s[1])}</span>` : ''}</li>`).join('')}</ol>` : '') + (P.no ? `<p class="ds">${esc(P.no)}</p>` : '');
  function raidP(e) { const r = e.d.r, P = { photo: photo(e), facts: [['시대', r[3]], ['종류', RK[r[2]]]], boss: r[9], n: r[8], drop: [], uq: r[7] && shown('quest:' + r[7]) ? r[7] : 0 }; if (r[6]) P.facts.push(['레벨', r[6]]); if (r[8]) { const j = need(`data/drops/${e.id}.json`); if (j) P.drop = Object.keys(j.it).map(Number).filter(i => IT.has(i)); } return P; }
  // 그 밖: { t 글, l 줄, pos, items, raw }
  function otherP(e) {
    const d = e.d; let j;
    switch (e.k) {
      case 'coll': { const h = B && B.how[d.k][d.n]; j = d.k !== 'o' && need(`data/coll/${CF[d.k]}-lore.json`); return { t: j && j[d.id] ? [].concat(j[d.id])[0] : '', h: '이렇게 얻어요', l: h ? h.map(i => B.how.T[i]) : [] }; }
      case 'card': { j = need('data/card/card.json'); const c = j && j.cards.find(x => x[0] === e.id); if (!c) return { t: '', l: [] }; const n = c[3].map(v => v === 10 ? 'A' : v), np = c[7].filter(s => s[0] === 'n').map(s => j.npcs.find(x => x[0] === s[1])).filter(Boolean); return { t: `위 ${n[0]} · 오른쪽 ${n[1]} · 아래 ${n[2]} · 왼쪽 ${n[3]}`, h: '이기면 얻어요', l: np.slice(0, 4).map(x => `${x[1]} · ${x[2]} ${x[3]}, ${x[4]}`), pos: np[0] ? [[np[0][2], np[0][5], (j.sf[np[0][5]] || 1) * 100, (zName(np[0][2]) || [])[3] || []], [[np[0][3], np[0][4]]]] : null }; }
      case 'ach': { j = need('data/ach.json'); const a = j && j.A.find(x => x[0] === e.id); return { t: a ? a[3] : '', l: [] }; }
      case 'skill': case 'trait': { j = need('data/job/skills.json'); const s = j && (j[e.k === 'skill' ? 'a' : 't'][d.J[0] && d.J[0][0]] || []).find(x => x.i === e.id); return { t: s ? s.d : '', l: [], f: [['레벨', d.lv], s && s.c ? ['시전', s.c + '초'] : null, s && s.r ? ['재사용', s.r + '초'] : null].filter(Boolean) }; }
      case 'spot': return { t: `${zn(d[2])} · 어부 Lv${d[5]}`, pos: [zz(d[2]), [[d[3], d[4]]]], l: [], items: d[6], ih: '낚이는 물고기' };
      case 'fate': { j = need(`data/mob/fate/${d.z}.json`); const f = j && j.f.find(x => x[0] === e.id); return { t: f && f[6] || `${zn(MD[d.z])}에서 열리는 돌발이에요`, l: [], f: [['레벨', d.lv], ['지역', zn(MD[d.z])]], pos: f ? [zz(MD[d.z]), [[f[4], f[5]]]] : null }; }
      case 'zone': return { t: '이 지역에 있는 것이에요', pos: [zz(e.id), []], l: [] };
      case 'tmap': return { t: '채집 · 낚시로 얻어서 풀면 보물상자 자리가 나와요', l: [] };
      case 'relic': case 'dtool': return { t: d[3], l: [] };
      case 'ultw': return { t: `${d[1]}에서 얻은 징표로 바꾸는 무기예요`, l: [], f: [['레벨', d[3]]] };
      case 'tribe': return { t: `첫 퀘스트는 「${d[2]}」${jong(d[2]) ? '이에요' : '예요'}`, l: [] };
      case 'sub': return { t: `잠수함 랭크 ${d[2]}부터 갈 수 있어요`, l: [], f: [['해역', A.sm[d[3]]]] };
      case 'ss': return { t: `${zn(d[4])}의 탐험수첩 자리예요`, l: [] };
      case 'hw': return { t: d[4] || d[2], l: d[5] ? [d[5]] : [], h: '여는 곳' };
      case 'dk': return { t: `모두 ${d[2]}층이에요. 층마다 조심할 것과 보스를 볼 수 있어요`, l: [] };
      case 'page': return { t: d[6] ? d[6].join(' · ') : '이 화면을 바로 열어요', l: [] };
      case 'bz': {
        j = need('data/field/bozja.json'); const [k, id, , z] = d, o = { t: '', l: [], f: z >= 0 ? [['지역', zn(A.bn[z])]] : [] }; if (!j) return o;
        if (k === 'a') { const a = j.acts.find(x => x.i === id); if (a) { o.t = a.d.join('\n'); o.f = [['시전', a.cast ? a.cast + '초' : '바로'], ['재사용', a.cd + '초'], ['무게', a.w]]; } }
        else if (k === 'n') { const a = j.notes.find(x => x.i === id); if (a) o.t = a.d; }
        else if (k === 'r') { const a = j.raids.find(x => x.k === id); if (a) { o.t = a.l[0]; o.l = a.l.slice(1, 3); o.f = [['지역', a.w], ['정원', a.max + '명'], ['랭크', a.rk]]; } }
        else {
          const Z = j.zones[z], x = Z && (k === 'm' ? Z.mobs[id] : Z[k === 'f' ? 'fates' : 'ces'].find(x => x.id === id)); if (!x) return o;
          if (k === 'm') { o.t = '보즈야에 나오는 마물이에요'; if (x.p && x.p.length) o.pos = [zz(A.bn[z]), x.p]; }
          else { o.t = x.d; if (x.b) o.f.push(['보스', x.b]); if (x.x) o.pos = [zz(A.bn[z]), [[x.x, x.y]]]; }
        }
        return o;
      }
      case 'cr': {
        j = need('data/field/cres.json'); const [k, id, , z] = d, o = { t: '', l: [], f: z >= 0 ? [['지역', zn(A.cn[z])]] : [] }; if (!j) return o;
        if (k === 'j') { const a = j.jobs.find(x => x.i === id); if (a) { o.t = a.t; o.l = a.a.map(x => `레벨 ${x[0]} ${x[1]}`); o.f = [['가장 높은 레벨', a.mx]]; } }
        else if (k === 'n') o.t = '초승달 섬에서 모으는 탐사기록이에요';
        else if (k === 'r') { const a = j.raids.find(x => x.k === id); if (a) { o.t = a.l[0][1]; o.f = [['정원', a.p], ['지식 레벨', a.lv]]; o.l = a.b.map(b => b.n); } }
        else {
          const Z = j.zones[z], x = Z && (k === 'm' ? Z.mobs.find(m => m.b === id) : Z[k === 'f' ? 'fates' : 'ces'].find(m => m.id === id)); if (!x) return o;
          o.t = k === 'm' ? '초승달 섬에 나오는 마물이에요' : x.d; if (k === 'm') o.f.push(['레벨', x.l[0] === x.l[1] ? x.l[0] : x.l.join('~')]); else if (x.b) o.f.push(['보스', x.b]);
          if (x.x && !x.u) o.pos = [zz(A.cn[z]), [[x.x, x.y]]];
        }
        return o;
      }
    }
    return { t: '', l: [] };
  }

  /* ---------- 한 줄 답 · 안에 든 것 ---------- */
  function ans(e) {
    const d = e.d;
    if (e.k === 'item') {
      const f = d.f, id = e.id; if (f & 4 && can('gath.timed') && TN) return timeTxt(id); if (mkOk(e)) return `재료 ${d.n}가지`; if (f & 18 && d.z >= 0) return esc(zn(d.z));
      if (B && f & 8 && B.pr[id]) return B.pr[id].toLocaleString('ko-KR') + '길'; if (DROPM.has(id) && can('mob.find')) return `마물 ${DROPM.get(id).length}종`; if (d.db && can('notes.view')) return esc(A.ra[d.db[0]][1]); if (B && B.pr[id]) return B.pr[id].toLocaleString('ko-KR') + '길'; return '';
    }
    if (e.k === 'mob') return d.zs.length ? esc(zn(MD[d.zs[0]])) : ''; if (e.k === 'eu') return esc(zn(A.ez[d[3]]).replace('에우레카: ', '')); if (e.k === 'quest') return d.z >= 0 ? esc(zn(d.z)) : ''; if (e.k === 'raid') return d.r[8] ? `드랍템 ${d.r[8]}개` : '';
    if (e.k === 'coll') { const h = B && B.how[d.k][d.n]; return h && h.length ? esc(B.how.T[h[0]].split(' · ')[0]) : ''; } if (e.k === 'bz' || e.k === 'cr' || e.k === 'dd') return ''; return '';
  }
  const withN = (e, n) => e && Object.assign(Object.create(e), { qn: n });
  function inside(e) {
    const o = [], add = (t, l) => { l = l.filter(x => x && x.key && (x.k !== 'item' || x.m)); if (l.length) o.push([t, l]); }, I = i => IT.get(+i), Q = i => shown('quest:' + i), d = e.d;
    if (e.k === 'item') { const P = itemP(e), dt = toolOf(d.nt); if (dt) add('전설도구', [shown('dtool:' + dt[0])]); if (mkOk(e)) add('재료', ings(e.id).map(x => withN(I(x[0]), x[1]))); add('떨어뜨리는 마물', P.mobs.slice(0, 8).map(i => shown('mob:' + i))); add('나오는 공략', P.raids.map(i => BY.get('raid:' + A.ra[i][0]))); add('퀘스트에 내요', P.quest.map(x => withN(Q(x[0]), x[1]))); add('이걸로 만들어요', P.use.slice(0, 30).map(I)); }
    else if (e.k === 'mob' || e.k === 'eu') { const P = mobP(e); add('공략', P.raids.map(i => BY.get('raid:' + A.ra[i][0]))); add('떨어뜨려요', P.drop.map(x => withN(I(x[0]), x[1]))); const z = e.k === 'mob' ? d.zs[0] : d[3]; if (z !== undefined) add(`${e.k === 'mob' ? zn(MD[z]) : zn(A.ez[z])}의 다른 마물`, E.filter(x => x !== e && x.k === e.k && (e.k === 'mob' ? x.d.rk && x.d.zs[0] === z : x.d[3] === z)).slice(0, 8)); }
    else if (e.k === 'quest') { const P = questP(e); add('먼저 할 퀘스트', P.prev.map(Q)); add('다음 퀘스트', P.next.map(Q)); add('내야 하는 것', P.need.map(x => withN(I(x[0]), x[1]))); }
    else if (e.k === 'duty') { const P = dutyP(e.id); add('먼저 할 퀘스트', P.prev.map(Q)); add('공략', [A.ra.find(r => r[10] === e.id)].filter(Boolean).map(r => shown('raid:' + r[0]))); }
    else if (e.k === 'raid') { const P = raidP(e); if (P.uq) add('여는 퀘스트', [Q(P.uq)]); add('여는 방법', [shown('duty:' + d.r[10])]); add('업적', achOf(d.r[10])); add('드랍템', P.drop.slice(0, 60).map(I)); }
    else if (e.k === 'job') { add('직업 퀘스트', d[4].map(Q)); if (d[1]) add('기술', E.filter(x => x.k === 'skill' && x.d.J.some(j => j[0] === d[1]))); add('매크로', [macroE(d)]); }
    else if (e.k === 'spot') add('낚이는 물고기', d[6].map(I));
    else if (e.k === 'zone') { const z = B && B.mz[0][B.mz[1].indexOf(e.id)]; if (z) add('마물', E.filter(x => x.k === 'mob' && x.d.rk && x.d.zs[0] === z)); if (B) add('낚시터', B.sp.filter(s => s[2] === e.id).map(s => shown('spot:' + s[0]))); }
    else if (e.k === 'tribe') add('첫 퀘스트', [Q(d[5])]); else if (e.k === 'dk') { const n = A.dk.indexOf(d); add('보스', E.filter(x => x.k === 'dd' && x.d[0] === n && x.d[1] === 'b')); add('조심할 마물', E.filter(x => x.k === 'dd' && x.d[0] === n && x.d[1] !== 'b')); if (d[3]) add('여는 퀘스트', [Q(d[3])]); }
    else if (e.k === 'ultw' && d[4]) add('공략', [shown('raid:' + d[4])]);
    return o;
  }
  const macroE = d => { const m = (A.mc || []).find(x => x[1] === d[0]); return m && shown('page:etc:macro:' + m[0]); };

  /* ---------- 펼친 답 (B · 좁은 화면) ---------- */
  const fcs = l => l.length ? `<div class="fcs">${l.map(f => `<div><span>${esc(f[0])}</span>${f[2] ? f[1] : esc(f[1])}</div>`).join('')}</div>` : '';
  const mats = l => l.length ? `<div class="mt">${l.map(([i, n]) => { const x = IT.get(+i); return x ? `<button type="button" class="m${x.d.f & 4 ? ' t' : ''}" data-in="${x.m ? x.key : ''}"${x.m ? '' : ' disabled'}>${iIco(i, 28)}<span class="nmx">${esc(x.n)}</span>${n ? `<i>${n}</i>` : ''}</button>` : ''; }).join('')}</div>` : '';
  const shot = (p, n) => `<img class="shot" src="${p}" alt="${esc(n)} 생김새" onerror="this.parentNode.classList.add('nop');this.remove()">`;
  const posOf = e => e.k === 'item' ? itemP(e).pos : ['mob', 'eu', 'dd'].includes(e.k) ? mobP(e).pos : e.k === 'quest' ? questP(e).pos : e.k === 'duty' ? dutyP(e.id).pos : e.k === 'raid' || e.k === 'job' ? null : otherP(e).pos;
  function body(e) {
    let h = '', pos = null; const wait = '<p class="ds">불러오는 중이에요…</p>';
    if (e.k === 'item') {
      const P = itemP(e); pos = P.pos; const mk = mkOk(e);
      if (P.near) h += strip(e.id) + `<p class="ds">${esc(zK(P.near.n.z))} ${P.near.n.x}, ${P.near.n.y} · ${jobK(P.near.n.job)} Lv${P.near.n.lv}${starT(P.near.n.stars || 0)}</p>`;
      if (mk) h += recOf(e.id) ? mats(ings(e.id)) : wait; if (!P.near && !mk) h += fcs(P.get.slice(0, 3).map(x => [x[0], x[1].replace(/<\/?i>/g, ''), 1]));
      const p = priceH(e.id); if (p && !(p.na && h)) h += `<p class="ds pr">${p.big ? `장터 ${p.big.replace(/<small>|<\/small>/g, '')}` : p.ds}</p>`;
    } else if (['mob', 'eu', 'dd'].includes(e.k)) { const P = mobP(e); pos = P.pos; const i = (P.how ? P.how.map(s => `<p>${esc(s)}</p>`).join('') : fcs(P.facts)) + mats(P.drop.slice(0, 4)); h = P.photo ? `<div class="two">${shot(P.photo, e.n)}<div>${i}</div></div>` : i; }
    else if (e.k === 'quest') { const P = questP(e); pos = P.pos; h = P.wait ? wait : fcs(P.facts) + (P.open.length ? `<p class="ds">하면 열려요 · ${P.open.slice(0, 3).map(esc).join(', ')}</p>` : '') + (P.need.length ? mats(P.need.slice(0, 4)) : ''); }
    else if (e.k === 'duty') { const P = dutyP(e.id); pos = P.pos; h = P.wait ? wait : dutyH(P); }
    else if (e.k === 'raid') { const P = raidP(e); h = `<div class="two">${shot(P.photo, e.n)}<div><p>${P.boss.map(esc).join(' · ') || esc(e.s)}</p>${mats(P.drop.slice(0, 3).map(i => [i, 0]))}</div></div>`; }
    else if (e.k === 'job') h = `<p>${esc(e.d[2] || `직업 퀘스트 ${e.d[4].length}개가 이어져요`)}</p>`;
    else { const t = otherP(e); pos = t.pos; h = (t.t ? `<p>${esc(t.t).replace(/\n/g, '<br>')}</p>` : '') + (t.f && t.f.length ? fcs(t.f) : '') + (t.l.length ? `<p class="ds">${t.l.slice(0, 3).map(esc).join(' · ')}</p>` : ''); }
    const ins = inside(e).reduce((a, x) => a + x[1].length, 0), g = dest(e), ok = pos && pos[0] && pos[0][1];
    return `<div class="ex">${h}${mapOn && ok ? map(pos[0], pos[1], { r: wide() ? .46 : .7, s: pos[1].length > 1 ? 1 : 1.7, any: 1 }) : ''}<div class="ax">${g ? `<button type="button" class="ab p" data-go="1">${g[3]}<i class="key kv" aria-label="↵"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 3.5v4a2 2 0 0 1-2 2H3.5M6.5 6.2 3.2 9.5l3.3 3.3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></i></button>` : ''}${e.k === 'item' ? alBtn(e.id, 'ab') + ings(e.id).filter(x => nodes(x[0]).length).slice(0, 2).map(x => alBtn(x[0], 'ab', IT.get(+x[0]).n + ' 알람')).join('') : ''}${ok ? `<button type="button" class="ab" data-map="1" aria-expanded="${!!mapOn}">${mapOn ? '지도 접기' : '지도'}</button>` : ''}${ins ? `<button type="button" class="ab" data-dv="1">안에 든 것 ${ins}</button>` : ''}</div></div>`;
  }

  /* ---------- 큰 답 카드 (PC 넓은 화면) ---------- */
  const lk = (e, h, c) => `<button type="button" class="lk${c ? ' ' + c : ''}" data-in="${e && e.key && (e.k !== 'item' || e.m) ? e.key : ''}"${e && e.key && (e.k !== 'item' || e.m) ? '' : ' disabled'}>${h}</button>`;
  const itRow = (id, q, tag) => { const e = IT.get(+id); if (!e) return ''; const [t, c] = tag === false ? ['', ''] : srcTag(+id); return `<div class="lr">${lk(e, `${iIco(id, 32)}<span class="nm">${esc(e.n)}</span>${q ? `<span class="q">×${q}</span>` : ''}${t ? `<span class="tg ${c}">${esc(t)}</span>` : ''}`)}${tag === false ? '' : alBtn(id, 'ba', '')}</div>`; };
  const eRow = (e, wh, wf) => e ? lk(e, `${wf ? `<span class="wh">${esc(wf)}</span>` : ''}${eIco(e, 32)}<span class="nm">${esc(e.n)}</span>${wh ? `<span class="wh">${esc(wh)}</span>` : ''}`) : '';
  function tree(id, mul, dep, seenI) { const r = recOf(id); if (!r || dep > 2 || seenI.includes(id)) return ''; const n = Math.ceil(mul / r.y); return `<ul class="tr d${dep}">${ings(id).map(([i, q]) => `<li>${itRow(i, q * n)}${tree(i, q * n, dep + 1, [...seenI, id])}</li>`).join('')}</ul>`; }
  const bk = (t, h, m, c) => h ? `<section class="bk${c ? ' ' + c : ''}"><h3>${t}${m ? `<small>${m}</small>` : ''}</h3>${h}</section>` : '';
  const uic = (l, n, more) => `<div class="uic">${l.slice(0, n).map(e => lk(e, `${eIco(e, 40)}<span class="sr">${esc(e.n)}</span>`, 'io').replace('<button', `<button title="${esc(e.n)}"`)).join('')}${l.length > n && more !== false ? `<span class="mr">+${l.length - n}</span>` : ''}</div>`;
  const facts = l => l.length ? `<section class="bk"><dl class="fc">${l.map(x => `<div><dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd></div>`).join('')}</dl></section>` : '';
  const lns = l => `<div class="lns">${l.map(x => `<div class="ln"><span>${x[0]}</span><b>${x[1]}</b></div>`).join('')}</div>`;
  const rows = h => h ? `<div class="rows">${h}</div>` : '';
  const jobTxt = r => r.j > 7 ? CLS[8] : `${CLS[r.j]} Lv${r.lv}${starT(r.st)}`;
  function card(e) {
    let L = '', Q = '', x = '', w = ''; const mapH = (p, o) => p && p[0] ? map(p[0], p[1], o) : '';
    if (e.k === 'item') {
      const P = itemP(e), mk = mkOk(e), r = mk && recOf(e.id); x = alBtn(e.id, 'btn');
      if (P.near) { const n = P.near, T = hoursOf(e.id); L += bk('언제 열려요', `<p class="big">${n.w.open ? `지금 열려 있어요 <small><span data-left="${n.w.b}">${left(n.w.b - Date.now())}</span> 남음</small>` : `<span data-left="${n.w.a}">${left(n.w.a - Date.now())}</span> 뒤 <small>${lt(n.w.a)}</small>`}</p>${strip(e.id)}<p class="ds">에오르제아 시간 ${T.join('시 · ')}시 · ${jobK(n.n.job)} Lv${n.n.lv}${starT(n.n.stars || 0)}</p>`); }
      if (mk) L += r ? bk('만드는 재료', tree(e.id, 1, 0, []), jobTxt(r) + (r.y > 1 ? ` · 한 번에 ${r.y}개` : '')) : bk('만드는 재료', '<p class="ds">불러오는 중이에요…</p>');
      const g = bk('어디서 구해요', (P.get.length ? lns(P.get) : '') + rows(P.mobs.slice(0, 4).map(i => eRow(BY.get('mob:' + i), BY.get('mob:' + i).d.zs.length ? zn(MD[BY.get('mob:' + i).d.zs[0]]) : '')).join('') + P.raids.slice(0, 4).map(i => eRow(BY.get('raid:' + A.ra[i][0]), RK[A.ra[i][2]])).join('') + (toolOf(e.d.nt) ? eRow(shown('dtool:' + toolOf(e.d.nt)[0]), '전설도구') : '')));
      const use = P.use.length ? bk('어디에 써요', uic(P.use.map(i => IT.get(i)).filter(Boolean), mk ? 10 : 14), P.use.length + '가지') : '', p = priceH(e.id), pr = p ? bk('장터 값', (p.big ? `<p class="big">${p.big}</p>` : '') + `<p class="ds">${p.ds}</p>`, '', 'pr') : '';
      const bs = r && ings(e.id).some(i => isRec(i[0])) ? bk('처음부터 모으면', `<div class="bs">${base(e.id).map(([i, q]) => lk(IT.get(i), `${iIco(i, 36)}<span class="q">${q}</span><span class="sr">${esc(IT.get(i) ? IT.get(i).n : '')}</span>`, 'io').replace('<button', `<button title="${esc(IT.get(i) ? IT.get(i).n : '')}"`)).join('')}</div>`) : '';
      const side = mk && !P.near; L += (side ? '' : g) + bk('같은 자리에서 나와요', rows(P.mate.slice(0, 3).map(i => itRow(i, 0)).join(''))) + bk('퀘스트에 내요', rows(P.quest.slice(0, 4).map(q => eRow(BY.get('quest:' + q[0]), q[1] + '개')).join(''))) + bk('이 퀘스트에서 써요', rows((P.eq || []).filter(q => !P.quest.some(x => x[0] === q[0])).slice(0, 4).map(q => { const x = q[0] && shown('quest:' + q[0]); return x ? eRow(x, q[2] ? 'Lv' + q[2] : '') : `<div class="lk"><span class="nm">${esc(q[1])}</span><span class="wh">${q[2] ? 'Lv' + q[2] : ''}</span></div>`; }).join(''))) + (mk ? '' : use);
      Q = (side ? g : '') + mapH(P.pos, { r: mk ? .62 : .72 }) + bs + pr + (mk ? use : ''); if (!L) { L = Q; Q = ''; }
    } else if (['mob', 'eu', 'dd'].includes(e.k)) {
      const P = mobP(e); w = ' wide'; L = (P.photo ? shot(P.photo, e.n) : '') + facts(P.facts) + bk(P.howT || '어떻게 나와요', P.how ? `<ol class="stp">${P.how.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : '');
      Q = mapH(P.pos, { r: .68 }) + bk('공략', P.raids.map(i => eRow(BY.get('raid:' + A.ra[i][0]), RK[A.ra[i][2]])).join('')) + bk('떨어뜨려요', rows(P.drop.slice(0, 6).map(x => itRow(x[0], x[1], false)).join(''))) + (P.zs && P.zs.length > 1 ? bk('다른 곳에도 있어요', `<p class="tx1">${P.zs.slice(1, 6).filter(Boolean).map(esc).join(' · ')}</p>`) : '');
    } else if (e.k === 'quest') {
      const P = questP(e), q = i => BY.get('quest:' + i); L = facts(P.facts) + (P.wait ? '<p class="ds">불러오는 중이에요…</p>' : bk('앞뒤 순서', `<div class="chain">${P.prev.map(i => eRow(q(i), '먼저')).join('')}<div class="me lk">${eIco(e, 32)}<span class="nm">${esc(e.n)}</span><span class="wh">이 퀘스트</span></div>${P.next.map(i => eRow(q(i), '다음')).join('')}</div>`)) + bk('하면 열려요', P.open.length ? `<p class="tx1">${P.open.map(esc).join(' · ')}</p>` : '') + bk('내야 하는 것', rows(P.need.map(x => itRow(x[0], x[1])).join('')));
      Q = mapH(P.pos, { r: .9 });
    } else if (e.k === 'duty') {
      const P = dutyP(e.id); L = facts(P.facts) + (P.wait ? '<p class="ds">불러오는 중이에요…</p>' : bk('이렇게 열어요', dutyH(P))) + bk('공략', [A.ra.find(r => r[10] === e.id)].filter(Boolean).map(r => shown('raid:' + r[0])).filter(Boolean).map(x => eRow(x, '')).join(''));
      Q = mapH(P.pos, { r: .9 });
    } else if (e.k === 'raid') {
      const P = raidP(e); w = ' wide'; L = shot(P.photo, e.n) + facts(P.facts); Q = bk('나오는 보스', P.boss.length ? `<p class="tx1">${P.boss.map(esc).join(' · ')}</p>` : '') + (() => { if (!e.d.r[10]) return ''; const u = dutyP(e.d.r[10]); return bk('업적', rows(achOf(e.d.r[10]).slice(0, 4).map(x => eRow(x, x.d.p + '점')).join(''))) + bk('이렇게 열어요', u.wait ? '<p class="ds">불러오는 중이에요…</p>' : dutyH(u)); })() + bk('드랍템', P.drop.length ? uic(P.drop.map(i => IT.get(i)), 18) : '', P.n + '개');
    } else if (e.k === 'job') {
      const d = e.d, i = Math.max(0, d[4].indexOf(d[3])), l = d[4].slice(i, i + 6).map(i => shown('quest:' + i)).filter(Boolean); L = (d[2] ? `<p class="tx1">${esc(d[2])}</p>` : '') + bk('직업 퀘스트', l.length ? `<div class="chain">${l.map((q, n) => eRow(q, n ? '' : '처음')).join('')}</div>` : '', d[4].length + '개');
      const q = l[0] && questP(l[0]); Q = (q ? mapH(q.pos, { r: .7 }) : '') + (d[1] ? bk('기술', uic(E.filter(x => x.k === 'skill' && x.d.J.some(j => j[0] === d[1])), 24)) + '' : '') + bk('매크로', rows(eRow(macroE(d), '')));
    } else {
      const t = otherP(e); L = (t.t ? `<p class="tx1">${esc(t.t).replace(/\n/g, '<br>')}</p>` : '') + (t.f && t.f.length ? facts(t.f) : '') + (t.l.length ? bk(t.h || '자세히', `<div class="lns">${t.l.slice(0, 5).map(s => `<div class="ln"><b>${esc(s)}</b></div>`).join('')}</div>`) : '') + (t.items ? bk(t.ih, uic(t.items.map(i => IT.get(i)).filter(Boolean), 14)) : '');
      if (!t.items) L += inside(e).map(g => bk(esc(g[0]), rows(g[1].slice(0, 8).map(x => eRow(x, '')).join('')), g[1].length > 1 ? g[1].length + '개' : '')).join('');
      Q = t.pos ? mapH(t.pos, { r: .8, any: 1, s: t.pos[1].length ? 2 : 1 }) : '';
    }
    const g = dest(e);
    return `<div class="hd">${eIco(e, 68)}<div class="tt"><h2>${esc(e.n)}</h2><p><b>${KIND[e.g]}</b> · ${esc(String(e.s || '').replace(KIND[e.g] + ' · ', ''))}</p></div><div class="act">${x}${g ? `<button type="button" class="btn p" data-go="1">${g[3]}<i class="key kv" aria-label="↵"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 3.5v4a2 2 0 0 1-2 2H3.5M6.5 6.2 3.2 9.5l3.3 3.3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></i></button>` : ''}</div></div><div class="g2${w}${Q ? '' : ' one'}"><div>${L}</div>${Q ? `<div>${Q}</div>` : ''}</div>`;
  }

  /* ---------- 최근에 찾은 것 ---------- */
  let REC8 = []; try { REC8 = JSON.parse(localStorage.getItem(RKEY)) || []; } catch (e) {} if (!Array.isArray(REC8)) REC8 = [];
  const recent = e => { if (!e || !e.key || !BY.has(e.key)) return; REC8 = [e.key, ...REC8.filter(k => k !== e.key)].slice(0, 8); try { localStorage.setItem(RKEY, JSON.stringify(REC8)); } catch (x) {} };

  /* ---------- 창 ---------- */
  let R = null, IN = null, q = '', stack = [], L = [], sel = 0, mapOn = 0, keyed = 0, last = null, big = false, HIS = [];
  const $ = s => R.querySelector(s);
  const SKIP = '.fbppt,.fbrp,.jdpp,.jlec,.jgl,.tppt,.jgate,.jauth'; // 강의 · 발표 화면 · 로그인 화면이 떠 있을 때는 안 엶
  function open(q0) {
    if (R) { close(); return; } if (!can('find') || [...document.querySelectorAll(SKIP)].some(x => x.offsetWidth)) return;
    addCss(); if (window.JamHub && window.JamHub.bellClose) window.JamHub.bellClose(); last = document.activeElement;
    const ds = [...document.querySelectorAll('dialog[open]')].filter(d => { try { return d.matches(':modal'); } catch (e) { return false; } });
    IN = bar(); if (IN && ds.length && !ds[ds.length - 1].contains(IN)) IN = null; // 입구에서는 창을 띄우지 않고 검색 막대 자리에서 아래로 펼침
    R = document.createElement('div'); R.className = 'jfn' + (IN ? ' inl' : ''); R.innerHTML = `${IN ? '' : '<div class="veil"></div>'}<div class="pal" role="${IN ? 'search' : 'dialog'}"${IN ? '' : ' aria-modal="true"'} aria-label="${esc((window.JamHub && window.JamHub.findName) || '검색')}"><div class="qr">${LENS}<span class="crs"></span><input type="text" role="combobox" aria-expanded="true" aria-controls="jfn-bd" aria-label="찾을 말" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button type="button" class="xx" aria-label="닫기">${wide() ? 'Esc' : '✕'}</button></div><div class="kd" role="tablist" aria-label="종류" hidden></div><div class="mid"><div class="bd" id="jfn-bd" role="listbox" aria-label="결과"></div><div class="ans" aria-live="polite"></div></div><div class="ft"><span><i class="key kv" aria-label="↑"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3.5M4 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></i><i class="key kv" aria-label="↓"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v9.5M4 9l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></i>고르기</span><span><i class="key kv" aria-label="→"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9.5M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></i>안으로 들어가기</span><span><i class="key">Tab</i>버튼으로</span><span class="r"></span></div></div>`;
    (IN || ds[ds.length - 1] || document.body).appendChild(R); if (IN) { IN.classList.add('on'); room(); sz = [IN.offsetWidth, IN.offsetHeight]; const b = topB(IN); if (b) { from0 = b.getBoundingClientRect(); b.classList.add('on'); const n = document.querySelector('.jnav'); if (n) n.classList.add('sf'); } }
    q = typeof q0 === 'string' ? q0 : ''; stack = []; HIS = []; sel = 0; mapOn = 0; keyed = 0; KD = ''; kPos = null;
    const i = $('input'); i.value = q; i.addEventListener('input', () => { q = i.value; sel = stack.length && big ? -1 : 0; mapOn = 0; clearTimeout(inT); inT = setTimeout(draw, E.length > 2e4 ? 30 : 0); });
    if (!IN) $('.veil').addEventListener('click', close); $('.xx').addEventListener('click', close); R.addEventListener('click', onClick);
    if (window.JamMapZoom) window.JamMapZoom.on($('.pal')); draw(); i.focus({ preventScroll: true }); boot(); clearInterval(tkT); tkT = setInterval(tick, 500);
  }
  let inT = 0, tkT = 0;
  function close() { if (!R) return; clearInterval(tkT); clearTimeout(inT); clearTimeout(prT); prW = 0; const w = IN, from = w && $('.pal').getBoundingClientRect(), P = R; from0 = null; R = null; IN = null; if (topB(w)) tuck(w, P, from); else { P.remove(); if (w) fold(w, from); } if (last && last.isConnected && last !== document.body) last.focus({ preventScroll: true }); }
  // 위쪽 메뉴 옆 검색 아이콘: 그 자리에서 검색 막대로 쭉 펴지고, 닫으면 도로 들어감
  let from0 = null; const topB = w => w && w.classList.contains('jnf-h') ? document.querySelector('.jnf') : null;
  const atB = (r, w, p) => { const h = w.getBoundingClientRect(), c = getComputedStyle(p).transform !== 'none'; return `${c ? r.left + r.width / 2 - h.left - h.width / 2 : r.left - h.left}px ${r.top - h.top}px`; }; // 폰은 가운데 기준이 아님
  function tuck(w, P, f) {
    const b = topB(w), n = document.querySelector('.jnav'), end = () => { P.remove(); if (R && IN === w) return; w.classList.remove('on'); b.classList.remove('on'); if (n) n.classList.remove('sf'); };
    if (calm.matches || b.hidden) return end(); const r = b.getBoundingClientRect(), p = P.querySelector('.pal'); P.style.pointerEvents = 'none'; p.getAnimations().forEach(a => a.cancel());
    [...p.children].forEach(c => c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: 'forwards' }));
    p.animate([{ width: f.width + 'px', height: f.height + 'px', translate: '0 0', borderRadius: '20px' }, { width: r.width + 'px', height: r.height + 'px', translate: atB(r, w, p), borderRadius: '20px' }], { duration: 240, easing: EZ, fill: 'forwards' }).onfinish = end;
  }
  // 입구의 검색 막대: 보이고, 위에 다른 것이 안 떠 있을 때만
  function bar() {
    const w = document.querySelector('.jh .jh-fw'), b = w && w.querySelector('.jh-find'); if (!b || !b.offsetWidth) { const t = document.querySelector('.jnf'), h = document.querySelector('.jnf-h'); return t && h && t.offsetWidth && getComputedStyle(t).visibility !== 'hidden' ? h : null; }
    const r = b.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t && w.contains(t) ? w : null;
  }
  // 아래로 펼칠 수 있는 높이: 단축바 바로 위까지 (너무 좁으면 단축바를 덮고 화면 끝까지)
  function room() {
    if (!IN) return; const t = IN.getBoundingClientRect().top, d = document.querySelector('.jh .jh-dock'), y = d && d.offsetWidth ? d.getBoundingClientRect().top - 16 : innerHeight - 16;
    IN.style.setProperty('--mh', Math.round(Math.min(860, y - t > 520 ? y - t : innerHeight - t - 16)) + 'px');
  }
  // 크기가 바뀔 때 뚝 끊기지 않고 펴지고 접힘
  let sz = null; const calm = matchMedia('(prefers-reduced-motion:reduce)'), EZ = 'cubic-bezier(.2,.9,.25,1)';
  function grow() {
    if (!IN) return; const P = $('.pal'), a = sz, w = P.offsetWidth, h = P.offsetHeight; sz = [w, h];
    if (from0) { const r = from0; from0 = null; if (calm.matches) return; P.animate([{ width: r.width + 'px', height: r.height + 'px', translate: atB(r, IN, P), borderRadius: '20px' }, { width: w + 'px', height: '57px', translate: '0 0', borderRadius: '20px', offset: .55 }, { width: w + 'px', height: h + 'px', translate: '0 0', borderRadius: '20px' }], { duration: 460, easing: EZ, id: 'grow' }); return; }
    if (!a || calm.matches || Math.abs(a[0] - w) < 3 && Math.abs(a[1] - h) < 3) return;
    const c = P.getAnimations().find(x => x.id === 'grow'), f = c ? P.getBoundingClientRect() : null; if (c) { a[0] = f.width; a[1] = f.height; c.cancel(); }
    P.animate([{ width: a[0] + 'px', height: a[1] + 'px' }, { width: w + 'px', height: h + 'px' }], { duration: 300, easing: EZ, id: 'grow' });
  }
  function fold(w, f) {
    w.classList.remove('on'); const b = w.querySelector('.jh-find'); if (!b || !f || calm.matches || !b.offsetWidth) return; const r = b.getBoundingClientRect();
    b.animate([{ width: f.width + 'px', height: Math.min(f.height, 320) + 'px', marginLeft: (r.width - f.width) / 2 + 'px', alignItems: 'flex-start', opacity: .5 }, { width: r.width + 'px', height: r.height + 'px', marginLeft: 0, opacity: 1 }], { duration: 200, easing: EZ });
  }
  addEventListener('pointerdown', e => { if (R && IN && !R.contains(e.target)) close(); }, true);
  const cur = () => sel >= 0 && L[sel] ? BY.get(L[sel].key) || L[sel] : stack[stack.length - 1] || null;
  // 종류 고르기 줄 (전체 · 공략 · 여는 방법 · 퀘스트 · 업적 …): 누르면 그 종류만
  const ORD = ['raid', 'open', 'quest', 'ach', 'mob', 'item', 'coll', 'job', 'etc']; let KD = '', CN = {}, kPos = null;
  function kinds() {
    const b = $('.kd'), n = norm(q), ks = !stack.length && n && A ? ORD.filter(g => CN[g]) : [], on = ks.length > 1 || KD; b.hidden = !on; if (!on) { kPos = null; b.dataset.h = ''; b.innerHTML = ''; return; }
    const h = [['', '전체', Object.values(CN).reduce((a, v) => a + v, 0)], ...ks.map(g => [g, KIND[g], CN[g]])].map(([g, t, c]) => `<button type="button" role="tab" data-kd="${g}">${t}<small>${c.toLocaleString('ko-KR')}</small></button>`).join('');
    if (b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = '<i class="sl" aria-hidden="true"></i>' + h; }
    let o = null; b.querySelectorAll('[data-kd]').forEach(x => { const y = x.dataset.kd === KD; x.classList.toggle('on', y); x.setAttribute('aria-selected', y); if (y) o = x; }); if (!o) return;
    const s = b.querySelector('.sl'), to = [o.offsetLeft, o.offsetWidth], put = p => { s.style.transform = `translateX(${p[0]}px)`; s.style.width = p[1] + 'px'; }; s.style.transition = 'none'; put(kPos || to); void s.offsetWidth; s.style.transition = ''; put(to); kPos = to;
    const l = o.offsetLeft - 14, r = o.offsetLeft + o.offsetWidth + 14; if (l < b.scrollLeft || r > b.scrollLeft + b.clientWidth) b.scrollTo({ left: l < b.scrollLeft ? l : r - b.clientWidth, behavior: calm.matches ? 'auto' : 'smooth' });
  }
  function groups() {
    const top = stack[stack.length - 1], n = norm(q); if (!A) return [];
    if (top) return inside(top).map(g => [g[0], n ? g[1].filter(e => rx(n).test(e.m) || isCho(n) && cho(e.m).includes(n)) : g[1]]).filter(g => g[1].length);
    if (!n) {
      const gs = [], r = REC8.map(k => BY.get(k)).filter(e => e && seen(e)).slice(0, 4); if (r.length) gs.push(['최근에 찾은 것', r]); const o = openNow(4); if (o.length) gs.push(['지금 캘 수 있는 시간제', o]);
      const p = ['page:gath:시간제', 'page:mob:S급 소환', 'page:book:제작수첩', 'page:quest:중요 퀘스트'].map(k => shown(k)).filter(Boolean); if (p.length) gs.push(['자주 여는 화면', p]); return gs;
    }
    const f = find(q), m = new Map(), gs = []; f.forEach((e, i) => { if (i) (m.get(e.g) || m.set(e.g, []).get(e.g)).push(e); }); if (f.length) gs.push(['가장 가까운 것', [f[0]]]);
    CN = f.reduce((o, e) => { o[e.g] = (o[e.g] || 0) + 1; return o; }, {}); if (KD && !CN[KD]) KD = ''; if (KD) return [[KIND[KD], f.filter(e => e.g === KD).slice(0, big ? 60 : 30), CN[KD]]];
    // 공략이나 여는 방법이 있는 이름(이프리트 등)이면 공략 → 여는 방법 → 퀘스트 → 업적 차례로
    if (m.has('raid') || m.has('open')) { const o = ORD.map(g => [g, m.get(g)]).filter(x => x[1]); m.clear(); o.forEach(x => m.set(x[0], x[1])); }
    m.forEach((l, g) => gs.push([KIND[g], l.slice(0, big ? (m.size === 1 ? 24 : m.size < 4 ? 8 : 5) : (m.size === 1 ? 9 : m.size < 4 ? 5 : 4)), l.length])); return gs;
  }
  function rowH(e, k, on, hl) {
    const a = ans(e), s = e.s || ''; // 넓은 화면은 왼쪽 목록이 좁아서 두 줄 (이름 / 한 줄 답)
    return `<div class="it${on ? ' on' : ''}" data-i="${k}"><button type="button" class="rw" id="jfn-o${k}" role="option" aria-selected="${on}" tabindex="-1">${eIco(e, 40)}<b>${mark(e.n, hl)}${e.qn ? ` ×${e.qn}` : ''}</b><small>${esc(s)}</small><span class="an" data-an="${esc(e.key)}">${a}</span></button>`;
  }
  function draw() {
    if (!R) return; const top = stack[stack.length - 1], n = norm(q), P = $('.pal'), bd = $('.bd'), an = $('.ans');
    big = huge() && !!(top || n) && !!A; const gs = groups(); kinds(); L = gs.flatMap(g => g[1]); if (!L.length && !(top && big)) big = false; if (sel >= L.length) sel = 0; if (sel < 0 && !(top && big)) sel = 0;
    P.classList.toggle('big', big);
    $('.crs').innerHTML = stack.map((e, i) => `<button type="button" class="cr" data-cr="${i}" aria-label="${esc(e.n)}까지 돌아가기">${eIco(e, 24)}<em>${esc(e.n)}</em></button>`).slice(wide() ? -3 : -1).join(''); $('.crs').hidden = !stack.length;
    $('input').placeholder = top ? '이 안에서 찾기' : '아이템, 마물, 퀘스트, 공략';
    if (!A) bd.innerHTML = bootErr ? '<div class="nn"><b>자료를 못 받았어요</b><p>인터넷을 확인하고 다시 열어 주세요</p><div class="ax mid0"><button type="button" class="ab" data-retry="1">다시 받기</button></div></div>' : '<div class="nn"><p>찾을 준비를 하고 있어요…</p></div>';
    else if (!L.length && !(top && !n)) {
      const w = stage < 2 && !bootErr, s = w || top ? [] : near(q);
      bd.innerHTML = w && !top ? '<div class="nn"><p>더 찾아보고 있어요…</p></div>' : `<div class="nn"><b>「${esc(q.trim())}」${jong(q.trim()) ? '은' : '는'} 못 찾았어요</b><p>글자를 줄이거나 첫소리로 쳐 보세요<br>예) ㅈㅁㄴ → 줄마노</p>${s.length ? `<div class="ax mid0">${s.map(e => `<button type="button" class="ab" data-in0="${esc(e.n)}">혹시 ${esc(e.n)}?</button>`).join('')}</div>` : ''}</div>`;
    } else {
      const exp = n || top; let i = 0;
      bd.innerHTML = gs.map(g => `<h4>${esc(g[0])}${g[2] > g[1].length ? `<i>${g[2].toLocaleString('ko-KR')}</i>` : ''}</h4>` + g[1].map(e => { const k = i++, on = k === sel; return rowH(e, k, on, top && !n ? '' : q) + (on && !big && (exp || mapOn || keyed) ? body(BY.get(e.key) || e) : '') + '</div>'; }).join('')).join('') || '<div class="nn"><p>안에 든 것을 불러오고 있어요…</p></div>';
    }
    an.hidden = !big; const c = big && cur(); if (c) { const same = an.dataset.k === c.key, y = an.scrollTop; an.innerHTML = card(c); an.scrollTop = same ? y : 0; an.dataset.k = c.key; } else { an.innerHTML = ''; an.dataset.k = ''; }
    $('.ft .r').textContent = A && !top && n ? (stage < 2 ? '더 찾아보고 있어요' : `${find(q).length.toLocaleString('ko-KR')}개 찾았어요`) : '';
    const ip = $('input'); if (sel >= 0 && L.length) ip.setAttribute('aria-activedescendant', 'jfn-o' + sel); else ip.removeAttribute('aria-activedescendant');
    const o = bd.querySelector('.it.on'); if (o && sel > 0) o.scrollIntoView({ block: 'nearest' }); else bd.scrollTop = 0; grow();
  }
  // 자료가 늦게 오면: 치는 것 · 고른 것 · 굴린 자리는 그대로 두고 답만 다시
  let snT = 0, snA = 0; const LS = new Set(); // 자료가 새로 오면 알려 줄 곳 (wiki.js)
  function soon(all) {
    if (all) snA = 1; LS.forEach(f => f(all)); if (!R || snT) return;
    snT = setTimeout(() => {
      snT = 0; if (!R) return; const a = snA; snA = 0; const bd = $('.bd'), an = $('.ans'), y = bd.scrollTop, y2 = an.scrollTop, F = document.activeElement, bs = [...R.querySelectorAll('.ex button,.ans button')], fi = bs.indexOf(F);
      const key = sel >= 0 && L[sel] && (sel > 0 || keyed) ? L[sel].key : ''; if (a || (stack.length && !L.length) || big !== (huge() && !!(stack.length || norm(q)))) { if (key) { const g = groups().flatMap(x => x[1]), k = g.findIndex(e => e.key === key); if (k >= 0) sel = k; } draw(); }
      else {
        const c = cur(); if (big) { if (stack.length) draw(); else if (c) an.innerHTML = card(c); } else { const x = bd.querySelector('.it.on .ex'); if (x && c) x.outerHTML = body(c); }
        bd.querySelectorAll('[data-an]').forEach(e => { const b = BY.get(e.dataset.an), h = b ? ans(b) : ''; if (e.innerHTML !== h) e.innerHTML = h; });
      }
      bd.scrollTop = y; an.scrollTop = y2; if (fi >= 0) { const b = [...R.querySelectorAll('.ex button,.ans button')][fi]; if (b) b.focus({ preventScroll: true }); }
    }, 60);
  }
  function tick() {
    if (!R) return; const n = Date.now(); let flip = false;
    R.querySelectorAll('[data-left]').forEach(e => { const d = +e.dataset.left - n; if (d <= 0) { e.removeAttribute('data-left'); flip = true; } else { const t = left(d); if (e.textContent !== t) e.textContent = t; } });
    const x = etNow(n) / 24 * 100 + '%'; R.querySelectorAll('.ets .now').forEach(e => { e.style.left = x; }); if (flip) soon();
  }
  function into(e) {
    if (!e || !e.key) return; const r = BY.get(e.key) || e; recent(r);
    const pend = !A || stage < 2 || !inside(r).length && (r.k === 'raid' && r.d.r[8] || r.k === 'item' && mkOk(r) && !recOf(r.id) || r.k === 'quest' && questP(r).wait);
    if (!inside(r).length && !pend) { stack = []; q = $('input').value = r.n; sel = 0; draw(); const k = L.findIndex(x => x.key === r.key); if (k > 0) { sel = k; draw(); } return; }
    stack.push(r); q = $('input').value = ''; sel = huge() ? -1 : 0; mapOn = 0; draw(); $('input').focus({ preventScroll: true });
  }
  function up() { stack.pop(); q = ''; sel = stack.length && huge() ? -1 : 0; mapOn = 0; draw(); }
  function goTo(e) { const g = e && dest(e); if (!g) return; recent(e); close(); const o = Object.assign({}, g[2]); window.JamHub.open(g[1], o); }

  function onClick(ev) {
    const t = s => ev.target.closest(s); let x;
    if ((x = t('[data-al]'))) { alarm(x.dataset.al); return; }
    if ((x = t('[data-cr]'))) { const all = stack.length, sh = Math.min(wide() ? 3 : 1, all), k = all - sh + [...x.parentNode.children].indexOf(x) + 1; stack = stack.slice(0, k); q = $('input').value = ''; sel = huge() ? -1 : 0; mapOn = 0; draw(); $('input').focus({ preventScroll: true }); return; }
    if (t('[data-retry]')) { boot(); draw(); return; }
    if ((x = t('[data-kd]'))) { KD = x.dataset.kd; sel = 0; mapOn = 0; draw(); $('.bd').scrollTop = 0; if (matchMedia('(hover:hover)').matches) $('input').focus({ preventScroll: true }); return; }
    if ((x = t('[data-in0]'))) { q = $('input').value = x.dataset.in0; sel = 0; draw(); $('input').focus({ preventScroll: true }); return; }
    if ((x = t('[data-in]'))) { if (x.dataset.in) into(BY.get(x.dataset.in)); return; }
    if (t('[data-go]')) { goTo(cur()); return; } if (t('[data-map]')) { mapOn = mapOn ? 0 : 1; draw(); const m = $('[data-map]'); if (m) m.focus({ preventScroll: true }); const f = $('.ex .mp'); if (f) f.scrollIntoView({ block: 'nearest' }); return; }
    if (t('[data-dv]')) { into(cur()); return; }
    if ((x = t('.it')) && t('.rw')) { keyed = 1; const i = +x.dataset.i, y = $('.bd').scrollTop; if (sel !== i || (!big && !x.querySelector('.ex'))) { sel = i; mapOn = 0; draw(); $('.bd').scrollTop = y; const o = $('.it.on'); if (o) o.scrollIntoView({ block: 'nearest' }); if (big) recent(cur()); } if (wide()) $('input').focus({ preventScroll: true }); }
  }
  // 창이 떠 있는 동안 키는 여기서만 받음 (뒤 화면의 단축키 · Esc 와 안 부딪히게)
  addEventListener('keydown', e => {
    if (!R) return; const inp = $('input'), ae = document.activeElement, at = ae === inp; if (ae && ae !== document.body && !R.contains(ae)) { if (e.key !== 'Escape') return; }
    const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { eat(); inp.focus(); inp.select(); return; }
    if (e.isComposing && e.key !== 'Escape') { e.stopPropagation(); return; }
    if (e.key === 'Escape') { eat(); if (e.isComposing) return; if (stack.length || q) { stack = []; q = inp.value = ''; sel = 0; mapOn = 0; keyed = 0; draw(); inp.focus(); } else close(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { eat(); keyed = 1; mapOn = 0; const n = L.length || 1; sel = sel < 0 ? (e.key === 'ArrowDown' ? 0 : n - 1) : (sel + (e.key === 'ArrowDown' ? 1 : -1) + n) % n; draw(); inp.focus({ preventScroll: true }); return; }
    if (at && e.key === 'ArrowRight' && inp.selectionStart === inp.value.length && L[sel]) { eat(); into(L[sel]); return; }
    if (at && stack.length && !q && (e.key === 'Backspace' || e.key === 'ArrowLeft')) { eat(); up(); return; }
    if (at && e.key === 'Enter') { eat(); const c = cur(); if (c) goTo(c); return; }
    if (e.key === 'Tab') { const f = [inp, ...R.querySelectorAll('.it.on .ex button:not(:disabled),.ans button:not(:disabled)')].filter(b => b.offsetWidth), i = f.indexOf(ae); eat(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); return; }
    e.stopPropagation();
  }, true);
  addEventListener('popstate', close); addEventListener('jam:gath-alarm', paintAl); addEventListener('jam:auth', () => { fQ = null; if (R) draw(); });
  let rsW = innerWidth; addEventListener('resize', () => { if (R) room(); if (R && innerWidth !== rsW) { rsW = innerWidth; draw(); } });

  /* ---------- 모양 ---------- */
  let st = null;
  function addCss() {
    if (st) return; st = document.createElement('style'); st.id = 'jfn-css'; st.textContent = `
.jfn{--ink:#f2f4fd;--sub:#a7b0d2;--line:rgba(255,255,255,.1);--soft:rgba(255,255,255,.08);--y:#ffd96b;position:fixed;inset:0;z-index:2147483200;color:var(--ink);font:500 14px/1.5 "Pretendard Variable",Pretendard,system-ui,sans-serif;letter-spacing:-.01em;word-break:keep-all;text-align:left;-webkit-font-smoothing:antialiased;color-scheme:dark}
.jfn *,.jfn *::before,.jfn *::after{box-sizing:border-box}.jfn [hidden]{display:none!important}
.jfn button{all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent}.jfn button:focus-visible{outline:2.5px solid var(--y);outline-offset:2px}.jfn button:disabled{cursor:default}
.jfn h2,.jfn h3,.jfn h4,.jfn p,.jfn ul,.jfn ol,.jfn dl,.jfn dd,.jfn dt,.jfn figure{margin:0;padding:0}.jfn ul,.jfn ol{list-style:none}.jfn em,.jfn i,.jfn u{font-style:normal;text-decoration:none}
.jfn mark{background:none;color:var(--y);font-weight:inherit}.jfn .opn{color:#7be0ae;font-weight:800}
.jfn .key.key.kv{padding:0 5px}.jfn .key.key.kv svg{width:12px;height:12px;display:block}.jfn .key{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;line-height:22px;padding:0 6px;border-radius:7px;background:rgba(255,255,255,.13);color:#dfe6fb;font-size:11.5px;font-weight:700;white-space:nowrap;box-shadow:inset 0 -1.5px 0 rgba(0,0,0,.3)}
.jfn .veil{position:absolute;inset:0;background:rgba(6,10,26,.42);animation:jfnF .16s}@keyframes jfnF{from{opacity:0}}
.jfn .pal{position:absolute;left:50%;top:clamp(64px,12vh,150px);width:min(780px,calc(100vw - 28px));transform:translateX(-50%);display:flex;flex-direction:column;max-height:calc(100vh - clamp(64px,12vh,150px) - 28px);border-radius:22px;background:rgba(19,25,52,.95);border:1px solid rgba(255,255,255,.17);-webkit-backdrop-filter:blur(26px) saturate(1.4);backdrop-filter:blur(26px) saturate(1.4);box-shadow:0 40px 90px -24px rgba(0,2,20,.85),inset 0 1px 0 rgba(255,255,255,.16);overflow:hidden;animation:jfnP .2s cubic-bezier(.2,.9,.3,1)}@keyframes jfnP{from{opacity:0;transform:translateX(-50%) translateY(-10px) scale(.985)}}
.jfn .qr{display:flex;align-items:center;gap:10px;height:64px;padding:0 14px 0 22px;border-bottom:1px solid var(--line);flex:none}.jfn .qr>svg{width:22px;height:22px;flex:none;color:var(--y)}
.jfn .qr input{all:unset;box-sizing:border-box;flex:1;min-width:0;height:100%;color:#fff;font:650 19px/1.4 "Pretendard Variable",Pretendard,system-ui,sans-serif;letter-spacing:-.02em;padding:2px 0 0 4px;caret-color:var(--y);cursor:text}.jfn .qr input::placeholder{color:#8f99c0;font-weight:500;opacity:1}
.jfn .xx{display:inline-flex;align-items:center;justify-content:center;height:28px;line-height:28px;padding:2.5px 9px 0;border-radius:8px;background:rgba(255,255,255,.11);font-size:12px;font-weight:700;color:#cdd5f1;white-space:nowrap;flex:none}.jfn .xx:hover{background:rgba(255,255,255,.2)}
.jfn .crs{display:flex;gap:6px;flex:none}.jfn .cr{display:inline-flex;align-items:center;gap:7px;height:34px;padding:0 11px 0 5px;border-radius:10px;background:rgba(255,217,107,.16);color:#ffe7a6;font-size:14px;font-weight:700;white-space:nowrap;max-width:200px;flex:none}.jfn .cr em{line-height:34px;overflow:hidden;text-overflow:ellipsis}.jfn .cr:hover{background:rgba(255,217,107,.26)}
.jfn .kd{position:relative;display:flex;gap:4px;flex:none;padding:9px 14px;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid var(--line)}.jfn .kd[hidden]{display:none}.jfn .kd::-webkit-scrollbar{display:none}
.jfn .kd button{all:unset;position:relative;z-index:1;flex:none;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-sizing:border-box;height:30px;line-height:30px;padding:1px 12px 0;border-radius:15px;font-size:13px;font-weight:650;color:#cdd5f1;white-space:nowrap;word-break:keep-all;cursor:pointer;transition:color .2s}.jfn .kd button small{font-size:11.5px;line-height:30px;opacity:.65;font-weight:600}.jfn .kd button:hover{color:#fff}.jfn .kd button.on{color:#ffe7a6}.jfn .kd button:focus-visible{box-shadow:inset 0 0 0 2px var(--y)}
.jfn .kd .sl{position:absolute;left:0;top:9px;height:30px;border-radius:15px;background:rgba(255,217,107,.18);transition:transform .26s cubic-bezier(.3,.9,.3,1),width .26s cubic-bezier(.3,.9,.3,1)}@media(prefers-reduced-motion:reduce){.jfn .kd .sl{transition:none}}
.jfn .mid{display:flex;flex-direction:column;min-height:0}
.jfn .bd{overflow:auto;overscroll-behavior:contain;padding:6px 8px 10px;scrollbar-width:thin;scrollbar-color:#46507c transparent;min-height:0}.jfn .bd h4{margin:12px 14px 5px;font-size:12.5px;line-height:18px;font-weight:700;color:var(--sub);display:flex;gap:7px;white-space:nowrap}.jfn .bd h4 i{opacity:.7}
.jfn .it{border-radius:14px}.jfn .it.on{background:rgba(255,255,255,.1)}.jfn .rw{display:flex;align-items:center;gap:13px;width:100%;height:52px;padding:0 14px;border-radius:14px}.jfn .rw:hover{background:rgba(255,255,255,.05)}.jfn .it.on .rw:hover{background:none}
.jfn .rw b{font-size:15.5px;line-height:22px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:0 1 auto}.jfn .rw small{font-size:12.5px;line-height:18px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1 1 0;padding-top:1px}.jfn .rw .an{margin-left:auto;font-size:13px;line-height:18px;font-weight:650;color:#cdd5f1;white-space:nowrap;flex:none;font-variant-numeric:tabular-nums;padding-top:1px}.jfn .rw .an b{font-size:inherit;line-height:inherit}
.jfn .ic{position:relative;flex:none;display:inline-flex;align-items:center;justify-content:center;width:var(--z);height:var(--z);border-radius:calc(var(--z)*.22);background:#2f3352;color:#b9c3ea;overflow:hidden;box-shadow:0 1px 3px rgba(20,20,60,.28)}.jfn .ic>svg{width:58%;height:58%}.jfn .ic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#2a2740}.jfn .ic.jb{background:#23305c}.jfn .ic.jb img{inset:9%;width:82%;height:82%;background:none;object-fit:contain}.jfn .ic.pg{background:none;box-shadow:none;overflow:visible}.jfn .ic.pg>svg{width:100%;height:100%}
.jfn .ex{padding:2px 14px 14px 67px}.jfn .ex p{font-size:14px;line-height:1.6;color:#dbe1f6}.jfn .ex .ds{font-size:13px;color:var(--sub);margin-top:4px}.jfn .ex .pr{margin-top:9px}
.jfn .fcs{display:flex;flex-wrap:wrap;gap:4px 18px;font-size:13.5px;line-height:21px;color:#dbe1f6}.jfn .fcs span{color:var(--sub);margin-right:6px}.jfn .fcs+.mt,.jfn .ex p+.mt{margin-top:11px}.jfn p+.fcs{margin-top:8px}
.jfn .mt{display:flex;flex-wrap:wrap;gap:6px}.jfn .ets+.ds+.mt{margin-top:10px}.jfn .mt .m{display:inline-flex;align-items:center;gap:7px;height:36px;padding:0 11px 0 4px;border-radius:10px;background:var(--soft);font-size:13.5px;font-weight:650;white-space:nowrap}.jfn .mt .m:not(:disabled):hover{background:rgba(255,255,255,.17)}.jfn .mt .m i{color:var(--sub);font-weight:700}.jfn .mt .m.t{box-shadow:inset 0 0 0 1.5px rgba(255,211,77,.55)}.jfn .mt .m .nmx,.jfn .mt .m i{line-height:36px}
.jfn .ax{display:flex;flex-wrap:wrap;gap:7px;margin-top:13px}.jfn .ax.mid0{justify-content:center}.jfn .ab{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:36px;line-height:36px;padding:0 13px;border-radius:10px;background:rgba(255,255,255,.11);font-size:13.5px;font-weight:700;white-space:nowrap;color:#eef1fd}.jfn .ab:hover{background:rgba(255,255,255,.2)}.jfn .ab svg{width:16px;height:16px}.jfn .ab.p,.jfn .btn.p{background:var(--y);color:#2b2000}.jfn .ab.p:hover,.jfn .btn.p:hover{background:#ffe594}.jfn .p .key{height:20px;min-width:20px;line-height:20px;padding:1px 5px 0;font-size:11px;background:rgba(43,32,0,.16);color:inherit;box-shadow:none}
.jfn .al{background:rgba(255,211,77,.17);color:#ffe08a}.jfn .al:hover{background:rgba(255,211,77,.28)}.jfn .al.on{background:#ffe9b0;color:#4d3400}
.jfn .two{display:grid;grid-template-columns:230px minmax(0,1fr);gap:16px;align-items:start}.jfn .two.nop{grid-template-columns:minmax(0,1fr)}.jfn .shot{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:12px;background:#0c1130;display:block}.jfn .two .mt{margin-top:10px}
.jfn .ets{position:relative;padding-bottom:20px}.jfn .ex .ets{margin:12px 0 0;max-width:470px}.jfn .ets .bar{position:relative;height:16px;border-radius:8px;box-shadow:0 0 0 1px rgba(255,255,255,.2);background:linear-gradient(90deg,#27305e 0,#27305e 16%,#f0b27a 23%,#a9d3f2 32%,#a9d3f2 66%,#ef9f74 76%,#27305e 84%,#27305e 100%)}.jfn .ets .bar i{position:absolute;top:-3px;bottom:-3px;border-radius:5px;background:#ffd34d;border:2px solid #fff;box-shadow:0 1px 4px rgba(60,30,0,.4)}.jfn .ets .now{position:absolute;top:-7px;bottom:-7px;width:3px;margin-left:-1.5px;border-radius:2px;background:#e5484d;box-shadow:0 0 0 1.5px #fff}.jfn .ets .hh span{position:absolute;bottom:0;transform:translateX(-50%);font-size:11px;line-height:14px;font-weight:600;color:var(--sub);white-space:nowrap}.jfn .ets .hh span:first-child{transform:none}.jfn .ets .hh span:last-child{transform:translateX(-100%)}
.jfn .mp{position:relative;width:100%;overflow:hidden;border-radius:14px;background:#d9cda9}.jfn .ex .mp{margin-top:12px}.jfn .mp .jmz-l{position:absolute;inset:0;transform-origin:0 0}.jfn .mp img{position:absolute;max-width:none;height:auto;aspect-ratio:1}.jfn .mp .pin,.jfn .mp .ae{scale:calc(1/var(--z,1))}.jfn .mp .pin{position:absolute;width:20px;height:20px;margin:-20px 0 0 -10px;border-radius:50% 50% 50% 0;rotate:-45deg;transform-origin:50% 100%;background:#e5484d;border:2.5px solid #fff;box-shadow:-2px 3px 6px rgba(0,0,0,.4);pointer-events:none}.jfn .mp .pin::after{content:"";position:absolute;inset:4px;border-radius:50%;background:#fff}.jfn .mp .pin.sm{width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;border-width:2px;rotate:none;transform-origin:50% 50%;box-shadow:0 1px 4px rgba(0,0,0,.5)}.jfn .mp .pin.sm::after{display:none}
.jfn .mp .rt{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}.jfn .mp .rt path{fill:none;vector-effect:non-scaling-stroke;stroke-linecap:round}.jfn .mp .rt .a{stroke:#fff;stroke-width:calc(5.5px/var(--z,1));opacity:.85}.jfn .mp .rt .b{stroke:#2a2346;stroke-width:calc(2.4px/var(--z,1));stroke-dasharray:calc(1px/var(--z,1)) calc(6.5px/var(--z,1))}.jfn .mp .ae{z-index:1}.jfn .mp .pin{z-index:2}
.jfn .mp .ae{position:absolute;width:10px;height:10px;margin:-5px 0 0 -5px;rotate:45deg;background:#5fc3f5;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.4);pointer-events:none}.jfn .mp .ae em{position:absolute;left:50%;top:50%;transform:rotate(-45deg) translate(11px,-50%);transform-origin:0 0;font-size:11.5px;line-height:16px;font-weight:700;white-space:nowrap;color:#1c2b3c;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff}.jfn .mp .ae.l em{transform:rotate(-45deg) translate(calc(-100% - 11px),-50%)}
.jfn .mp figcaption{position:absolute;left:8px;bottom:8px;display:flex;align-items:center;gap:8px;height:28px;line-height:28px;padding:0 11px;border-radius:9px;background:rgba(18,24,44,.84);color:#fff;font-size:12.5px;white-space:nowrap;max-width:calc(100% - 16px);pointer-events:none}.jfn .mp figcaption b{font-weight:750}.jfn .mp figcaption span{opacity:.82;font-variant-numeric:tabular-nums}
.jfn .ft{display:flex;align-items:center;gap:16px;height:44px;padding:0 20px;border-top:1px solid var(--line);font-size:12.5px;line-height:18px;color:var(--sub);white-space:nowrap;flex:none}.jfn .ft span{display:inline-flex;align-items:center;gap:6px}.jfn .ft .r{margin-left:auto}
.jfn .nn{padding:34px 24px 30px;text-align:center}.jfn .nn b{display:block;font-size:18px;line-height:1.45;font-weight:800}.jfn .nn p{margin:8px 0 18px;color:var(--sub);font-size:14px;line-height:1.6}
.jfn .toast{position:absolute;left:50%;top:18px;z-index:3;transform:translate(-50%,-14px);display:flex;gap:10px;align-items:center;height:46px;padding:0 20px;border-radius:14px;background:#fdfdff;color:#221d3d;font-size:14px;line-height:20px;white-space:nowrap;box-shadow:0 16px 36px -12px rgba(0,0,20,.7);opacity:0;pointer-events:none;transition:.22s}.jfn .toast.on{opacity:1;transform:translate(-50%,0)}.jfn .toast b{font-weight:750}.jfn .toast span{opacity:.72}
.jfn .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
/* 큰 답 카드 (넓은 화면) */
.jfn .pal.big{top:clamp(56px,8vh,110px);width:min(1280px,calc(100vw - 48px));max-height:none;height:min(880px,calc(100vh - clamp(56px,8vh,110px) - 28px))}
.jfn .big .mid{flex:1;display:grid;grid-template-columns:392px minmax(0,1fr)}.jfn .big .bd{border-right:1px solid var(--line);padding:4px 8px 12px}
.jfn .big .rw{display:grid;grid-template-columns:40px minmax(0,1fr);grid-template-rows:20px 18px;align-content:center;column-gap:12px;row-gap:1px;height:56px;padding:0 10px}.jfn .big .rw .ic{grid-row:1/3}.jfn .big .rw b{font-size:15px;line-height:20px}.jfn .big .rw small{grid-column:2;grid-row:2;padding:0}.jfn .big .rw .an{display:none}.jfn .big .rw .an:has([data-left]){display:block;grid-column:2;grid-row:2;margin:0;padding:0 0 0 0;justify-self:end;background:none}.jfn .big .rw .an b{font-size:inherit;line-height:inherit;display:inline}
.jfn .ans{overflow:auto;overscroll-behavior:contain;padding:26px 28px;min-width:0;min-height:0;scrollbar-width:thin;scrollbar-color:#46507c transparent}
.jfn .hd{display:flex;align-items:center;gap:18px}.jfn .hd .tt{flex:1;min-width:0}.jfn .hd h2{font-size:27px;font-weight:850;letter-spacing:-.035em;line-height:1.25;overflow-wrap:anywhere}.jfn .hd p{margin-top:4px;font-size:14px;line-height:21px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jfn .hd p b{font-weight:750;color:var(--y)}.jfn .act{display:flex;gap:8px;flex:none}
.jfn .btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:40px;line-height:40px;padding:0 16px;border-radius:12px;background:rgba(255,255,255,.11);font-size:14px;font-weight:750;white-space:nowrap}.jfn .btn svg{width:17px;height:17px;flex:none}.jfn .btn.al{background:rgba(255,211,77,.17)}.jfn .btn.al:hover{background:rgba(255,211,77,.28)}.jfn .btn.al.on{background:#ffe9b0}
.jfn .g2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,390px);gap:26px;margin-top:22px}.jfn .g2>div{min-width:0}.jfn .g2.wide{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr)}.jfn .g2.one{grid-template-columns:minmax(0,1fr)}
.jfn .bk+.bk,.jfn .tx1+.bk,.jfn .mp+.bk,.jfn .shot+.bk{margin-top:22px}.jfn .bk h3{display:flex;align-items:baseline;gap:8px;font-size:15px;line-height:21px;font-weight:800;margin-bottom:9px;white-space:nowrap}.jfn .bk h3 small{font-size:12.5px;font-weight:600;color:var(--sub);overflow:hidden;text-overflow:ellipsis}
.jfn .big .big,.jfn .ans .big{font-size:21px;line-height:1.4;font-weight:800;letter-spacing:-.03em;margin-bottom:14px;font-variant-numeric:tabular-nums;white-space:nowrap}.jfn .ans .big small{font-size:13.5px;font-weight:600;color:var(--sub);letter-spacing:-.01em;margin-left:5px}.jfn .ans .ds{font-size:13px;color:var(--sub);margin-top:8px;line-height:1.5}.jfn .ans .pr .big{margin-bottom:2px}.jfn .ans .pr .ds{margin-top:2px}
.jfn .lr{position:relative;display:flex;align-items:center;gap:4px}.jfn .lr .lk{flex:1;min-width:0}.jfn .ba{flex:none;display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:10px}.jfn .ba svg{width:16px;height:16px}
.jfn .lk{display:flex;align-items:center;gap:10px;width:100%;min-height:42px;padding:4px 8px;border-radius:11px}.jfn .lk:not(:disabled):hover{background:var(--soft)}.jfn .lk .nm{min-width:0;font-size:14.5px;line-height:21px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jfn .lk .q{font-size:13.5px;line-height:20px;font-weight:700;color:var(--sub);font-variant-numeric:tabular-nums;flex:none}.jfn .lk .tg,.jfn .lk .nm~.wh{margin-left:auto}.jfn .lk .wh{font-size:12.5px;line-height:18px;color:var(--sub);white-space:nowrap;flex:none}
.jfn .tg{display:inline-flex;align-items:center;justify-content:center;height:20px;line-height:20px;padding:0 7px;border-radius:6px;font-size:11.5px;font-weight:700;white-space:nowrap;flex:none;background:rgba(255,255,255,.11);color:#c4cbe6}.jfn .tg.tm{background:rgba(255,211,77,.2);color:#ffdc82}.jfn .tg.mk{background:rgba(104,168,255,.2);color:#a9cdff}.jfn .tg.sh{background:rgba(88,214,155,.18);color:#92e6bf}.jfn .tg.ga{background:rgba(178,220,98,.18);color:#cfe796}.jfn .tg.mo{background:rgba(255,128,98,.2);color:#ffb7a3}
.jfn .tr{margin-left:-8px}.jfn .tr .tr{margin:0 0 4px 23px;padding-left:12px;border-left:2px solid var(--line)}.jfn .tr .tr .lk{min-height:34px;padding-block:2px}.jfn .tr .tr .ic{--z:26px!important}.jfn .tr .tr .nm{font-size:13.5px;font-weight:600}
.jfn .bs{display:flex;flex-wrap:wrap;gap:9px 8px}.jfn .bs .lk{position:relative;width:auto;min-height:0;padding:0;overflow:visible}.jfn .bs .lk:hover{background:none}.jfn .bs .q{position:absolute;right:-3px;bottom:-4px;min-width:20px;height:18px;line-height:18px;padding:0 5px;border-radius:7px;background:#0b1026;color:#fff;font-size:11.5px;font-weight:800;text-align:center;box-shadow:0 0 0 2px #1a2146}
.jfn .lns{border-top:1px solid var(--line)}.jfn .ln{display:flex;justify-content:space-between;gap:14px;padding:9px 0;border-bottom:1px solid var(--line);font-size:13.5px;line-height:20px;white-space:nowrap}.jfn .ln span{color:var(--sub);flex:none}.jfn .ln b{font-weight:700;overflow:hidden;text-overflow:ellipsis;min-width:0}.jfn .ln i{font-weight:550;color:var(--sub);margin-left:4px}.jfn .rows{margin:6px -8px 0}
.jfn .uic{display:flex;flex-wrap:wrap;gap:7px;align-items:center}.jfn .uic .lk{width:auto;min-height:0;padding:0;border-radius:9px}.jfn .uic .lk:hover{background:none;transform:translateY(-2px)}.jfn .uic .mr{font-size:13px;line-height:20px;font-weight:700;color:var(--sub);margin-left:3px;white-space:nowrap}
.jfn .ans .shot{aspect-ratio:16/10;border-radius:14px}
.jfn .fc{display:flex;flex-wrap:wrap;gap:12px 26px}.jfn .fc dt{font-size:12.5px;line-height:18px;color:var(--sub);white-space:nowrap}.jfn .fc dd{margin:2px 0 0;font-size:15px;line-height:21px;font-weight:750;white-space:nowrap}
.jfn .stp.ud b{display:block;font-weight:700}.jfn .stp.ud span{display:block;font-size:13px;opacity:.72}.jfn .stp.ud+.ds{margin-top:8px}
.jfn .stp{counter-reset:s}.jfn .stp li{counter-increment:s;position:relative;padding:3px 0 3px 28px;font-size:14px;line-height:1.5}.jfn .stp li::before{content:counter(s);position:absolute;left:0;top:4px;width:20px;height:20px;border-radius:7px;background:rgba(255,217,107,.2);color:#ffe7a6;font-size:12px;font-weight:800;line-height:20px;text-align:center}
.jfn .tx1{font-size:14.5px;line-height:1.65;color:#dbe1f6}.jfn .chain{display:grid;gap:2px;margin:0 -8px}.jfn .chain .me{background:rgba(255,255,255,.1)}.jfn .chain .wh:first-child{width:30px}
@media(max-width:760px){.jfn .pal{inset:0;width:auto;max-height:none;height:100dvh;transform:none;border:0;border-radius:0;background:#131934;animation:jfnF .15s}.jfn .mid{flex:1}.jfn .qr{height:62px;padding:0 8px 0 16px}.jfn .qr input{font-size:17px}.jfn .cr{max-width:124px}.jfn .ft{display:none}.jfn .bd{flex:1;padding-bottom:calc(24px + env(safe-area-inset-bottom,0px))}.jfn .ex{padding:2px 12px 14px}.jfn .ab{height:42px;line-height:42px;flex:1 1 auto}.jfn .ax.mid0 .ab{flex:0 1 auto}.jfn .ab .key{display:none}.jfn .rw{height:56px;padding:0 10px}.jfn .rw b{flex:1 1 auto}.jfn .rw .an b{flex:none}.jfn .two{grid-template-columns:minmax(0,1fr)}.jfn .two .shot{aspect-ratio:16/9}.jfn .rw small{display:none}.jfn .rw .an{font-size:12.5px}.jfn .xx{width:42px;height:42px;line-height:42px;padding:0;background:none;font-size:15px;color:var(--sub)}.jfn .toast{max-width:calc(100vw - 24px);height:auto;padding:10px 16px;flex-direction:column;gap:2px;top:70px;white-space:normal;text-align:center}}
/* 입구: 막대 자리에서 아래로 펼침 */
.jh-fw.on>.jh-find{visibility:hidden}.jfn.inl{position:absolute;inset:0;z-index:7}
.jfn.inl .pal,.jfn.inl .pal.big{top:0;bottom:auto;height:auto;max-height:var(--mh,70vh);border-radius:20px;background:rgba(16,24,50,.86);border-color:rgba(255,255,255,.34);animation:none}
.jfn.inl .pal{width:100%}.jfn.inl .pal.big{width:min(1240px,calc(100vw - 48px));height:var(--mh,70vh)}
.jfn.inl .qr{height:57px;padding:0 12px 0 18px;gap:12px}.jfn.inl .qr>svg{width:20px;height:20px}.jfn.inl .qr input{font-size:17px;padding-left:0}
@media(max-width:760px){.jfn.inl .pal{height:auto;max-height:var(--mh,70vh);border:1px solid rgba(255,255,255,.34);border-radius:18px;background:rgba(16,24,50,.94)}.jfn.inl .qr{height:52px;padding:0 4px 0 18px}.jfn.inl .pal>.mid{flex:0 1 auto}.jfn.inl .mid>.bd{flex:0 1 auto;padding-bottom:12px}}
@media(prefers-reduced-motion:reduce){.jfn *{animation:none!important;transition:none!important}}`; document.head.appendChild(st);
  }

  // 「검색」 화면(wiki.js)이 같은 목차 · 권한 · 알람을 그대로 씀
  const api = { boot, find, near, mark, norm, jong, dests, dest, can, seen, shown, ans, inside, eIco, ICO, MAPU, nodes, nextOf, hoursOf, etNow, lt, left, zK, jobK, starT, alOk, alOn, alarm, recent, openNow, need, E, BY, IT, EV, evT, evN, evQ, DROPM, KIND, CLS, RK, LENS, BELL,
    get A() { return A; }, get B() { return B; }, get EVJ() { return EVJ; }, get stage() { return stage; }, get err() { return bootErr; }, get rec() { return REC8.map(k => BY.get(k)).filter(e => e && seen(e)); }, boost(l) { l.forEach(([i, v]) => { const e = IT.get(i); if (e) e.w += v; }); fQ = null; }, on(f, t) { LS.add(f); tell = t || null; }, off(f) { LS.delete(f); tell = null; } };
  window.JamFind = { open, close, isOpen: () => !!R, api };
})();
