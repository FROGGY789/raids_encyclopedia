/* book-card.js — 🃏 카드첩: 트리플 트라이어드 (수첩 → 카드첩)
 *   모으기 = 9칸 바인더 두 쪽 · 한 바퀴 = 상대를 지도별로 묶은 길 · 배우기 = 규칙 연습판 (book-card-learn.js · 그 탭을 열 때만 받음)
 *
 * 데이터: data/card/card.json (tools/card/build.py → sim.js → pack.py 가 만듦 · 이름 · 숫자 · 규칙 · 참가비 · 보상 · 자리는 한섭 게임 데이터)
 * 그림: assets/card/{c 카드, s 작은 그림, m 지도}/ (tools/card/img.py) — 보고 있는 쪽만 받음 · 큰 지도는 다른 수첩과 같은 주소에서
 *
 * ── 붙이는 법 ── window.JamBookCard.mount(el, { toast }) · unmount()   (book.js 가 처음 누를 때 받아 부름 · 권한 book.card)
 *
 * 저장: 로그인하면 가진 카드는 계정에도 (book.js 의 JamBookSync · 묶음 cd) · 이 브라우저: 'jamkeon.card' = { v: 1, o: [가진 카드 번호] } · 'jamkeon.card.ui' = 보던 탭 · 짜 둔 한 바퀴 · 배운 규칙
 * 모의 대결 %: tools/card/sim.js 의 가정으로 둔 추정값이라 화면에 늘 「추정」을 붙임 · 드랍 확률은 공개된 숫자가 없어 적지 않음
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => Number(n).toLocaleString('ko-KR');
  const KEY = 'jamkeon.card', UKEY = 'jamkeon.card.ui', IMG = './assets/card/', BIGMAP = m => 'https://v2.xivapi.com/api/asset/map/' + m;
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches, mob = () => innerWidth <= 760;
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } };
  const QN = s => s.replace(/[\ue000-\uf8ff]/g, '').trim();

  let C0 = {}, host = null, root = null, body = null, J = null, JP = null, tw = 0;
  const X = {}; // 배우기 탭(book-card-learn.js)과 같이 쓰는 것
  let C = {}, N = {}, RN = {}, RD = {}, LIST = [], EZ = {}, STEPS = [];
  let OWN = new Set(), U = {}, bad = false, badUi = false;
  const TABS = [['bind', '모으기'], ['tour', '한 바퀴'], ['learn', '배우기']];
  const toast = t => { if (C0.toast) C0.toast(t); };

  /* ---------- 저장 ---------- */
  function readOwn() { const v = rd(KEY, {}); OWN = new Set((Array.isArray(v.o) ? v.o : []).map(Number).filter(i => C[i])); }
  function readUi() { const v = rd(UKEY, {}); U = { t: TABS.some(t => t[0] === v.t) ? v.t : 'bind', lv: LV.includes(v.lv) ? v.lv : 50, k: v.k >= 3 && v.k <= 12 ? Math.floor(v.k) : 8, T: v.T && Array.isArray(v.T.m) ? v.T : null, ok: Array.isArray(v.ok) ? v.ok.map(String).slice(0, 40) : [] }; }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function saveOwn() { const ok = put(KEY, { v: 1, o: [...OWN].sort((a, b) => a - b) }); if (!ok) toast('저장 공간이 꽉 차 저장하지 못했어요'); if (bad !== !ok) { bad = !ok; note(); } if (SY) SY.save(); }
  let SY = null;
  function saveUi() { const ok = put(UKEY, U); if (!ok && !badUi) toast('저장 공간이 꽉 차 저장하지 못했어요'); if (badUi !== !ok) { badUi = !ok; note(); } }
  function note() { const e = root && root.querySelector('.znote'); if (!e) return; const b = bad || badUi; e.classList.toggle('bad', b); e.textContent = b ? '저장 공간이 꽉 차 저장하지 못했어요' : SY ? SY.text() : '💾 이 브라우저에만 저장돼요'; }

  /* ---------- 자료 ---------- */
  function load() {
    if (J) return Promise.resolve(J);
    return JP || (JP = fetch('./data/card/card.json?v=' + VER).then(r => { if (!r.ok) throw new Error('자료를 못 받았어요 (' + r.status + ')'); return r.json(); }).then(j => { J = j; index(); return j; }).catch(e => { JP = null; throw e; }));
  }
  function index() {
    J.cards.forEach(c => { C[c[0]] = { id: c[0], nm: c[1], s: c[2], n: c[3], t: c[4], sale: c[5], no: c[6], src: c[7] }; });
    J.npcs.forEach((n, i) => { N[n[0]] = { id: n[0], nm: n[1], z: n[2], x: n[3], y: n[4], m: n[5], rg: n[6], ru: n[7], rr: n[8], fee: n[9], q: n[10], join: n[11], fix: n[12], va: n[13], rw: n[14], sim: n[15], i, lv: n[16] }; });
    J.rules.forEach(r => { RN[r[0]] = r[1]; RD[r[0]] = r[2]; });
    LIST = Object.values(C).sort((a, b) => (a.no[0] === 'E') - (b.no[0] === 'E') || +a.no.replace(/\D/g, '') - +b.no.replace(/\D/g, ''));
    STEPS = J.ach.map(a => ({ nm: a[0], n: +(a[1].match(/카드 (\d+)종류/) || [])[1], card: a[2] })).sort((a, b) => a.n - b.n);
    LIST.forEach(c => { const h = hows(c); EZ[c.id] = h[0].e; c.q = norm([c.no.replace('No. ', ''), c.nm, J.types[c.t], ...h.map(z => z.t + ' ' + z.s)].join(' ')); c.ch = cho(c.nm); });
    Object.assign(X, { J, C, N, RN, LIST });
  }
  const norm = s => String(s || '').toLowerCase().replace(/\s+/g, '');
  const CH = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', cho = s => [...String(s).replace(/\s+/g, '')].map(c => { const k = c.charCodeAt(0) - 0xAC00; return k >= 0 && k < 11172 ? CH[Math.floor(k / 588)] : c; }).join('');

  // 얻는 곳 한 줄: {k 갈래, t 큰 글, s 작은 글, e 쉬움(작을수록 쉬움), g 거르기 칸}
  function how(s) {
    const R = J.ref;
    switch (s[0]) {
      case 'n': { const n = N[s[1]]; return { g: 'n', k: '대결', t: n.nm, s: `${n.z} · ${n.x}, ${n.y}`, e: 10 + n.lv + n.fee / 10, n }; }
      case 'm': return { g: 'm', k: 'MGP', t: num(s[1]) + ' MGP', s: '골드 소서 카드 교환원', e: 14 + Math.sqrt(s[1]) / 4 };
      case 'me': return { g: 'e', k: '행사', t: num(s[1]) + ' MGP', s: `골드 소서 행사 때 · ${s[2]}`, e: 95 };
      case 'p': { const p = J.packs.find(z => z[0] === s[1]); return { g: 'p', k: '카드팩', t: p[1], s: (p[2] ? num(p[2]) + ' MGP' : '대회 · 토너먼트 보상') + ` · ${p[3]}장 중 1장`, e: p[2] ? 26 + p[2] / 250 : 80 }; }
      case 'd': { const d = R.d[s[1]]; return { g: 'd', k: d[1] || '임무', t: d[0], s: `레벨 ${d[2]} · 확률 공개 안 됨`, e: 22 + d[2] + (/극|영웅/.test(d[0]) ? 14 : 0), duty: d[0] }; }
      case 'q': { const q = R.q[s[1]]; return { g: 'q', k: '퀘스트', t: `「${QN(q[0])}」`, s: `레벨 ${q[1]} · 한 번만`, e: s[1] === 65973 ? 0 : 12 + q[1] }; }
      case 'a': { const a = R.a[s[1]]; return { g: 'a', k: '업적', t: `「${a[0]}」`, s: a[1], e: 85 }; }
      case 'x': return { g: 'x', k: '교환', t: s[1].map(([i, q]) => `${R.i[i]} ${num(q)}개`).join(' + '), s: [s[2], s[3] && `${s[3]} · ${s[4]}, ${s[5]}`].filter(Boolean).join(' · ') || '교환하는 곳 확인 안 됨', e: 60 };
      case 'f': return { g: 'e', k: '돌발', t: s[1].map(i => R.f[i]).join(' / '), s: `${s[2]} · 돌발 임무 · 확률 공개 안 됨`, e: 70 };
      case 't': return { g: 'e', k: '대회', t: J.comp[s[1] - 1], s: '1~3위', e: 90 };
      case 'mog': return { g: 'e', k: '행사', t: '모그모그★컬렉션', s: '지난 행사 교환품', e: 96 };
      case 'ev': return { g: 'e', k: '행사', t: s[1], s: '지난 행사', e: 97 };
      default: return { g: 'e', k: '기타', t: s[1], s: '확률 공개 안 됨', e: 75 };
    }
  }
  const hows = c => c.src.map(how).sort((a, b) => a.e - b.e);

  /* ---------- 카드 그리기 ---------- */
  const A = v => v === 10 ? 'A' : v;
  const card = (c, cls = '') => `<span class="zc s${c.s} ${cls}"><img src="${IMG}c/${c.id}.webp" alt="" width="156" height="192" loading="lazy" decoding="async" draggable="false"><i class="st">${'★'.repeat(c.s)}</i>${c.t ? `<i class="ty">${esc(J.types[c.t])}</i>` : ''}<b class="nb"><u>${A(c.n[0])}</u><u>${A(c.n[1])}</u><u>${A(c.n[2])}</u><u>${A(c.n[3])}</u></b></span>`;
  const ic = c => `<img class="zic${OWN.has(c.id) ? ' y' : ''}" data-i="${c.id}" src="${IMG}s/${c.id}.webp" alt="${esc(c.nm)}" title="${esc(c.nm)}" width="56" height="56" loading="lazy" decoding="async" draggable="false">`;
  const josa = (w, a, b) => { const c = String(w).replace(/[^가-힣0-9]/g, '').slice(-1); if (/\d/.test(c)) return '013678'.includes(c) ? a : b; const k = c.charCodeAt(0) - 0xAC00; return k >= 0 && k % 28 ? a : b; };
  // 규칙 그림 (선 그림 24칸)
  const P = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.4" ${f ? 'fill="currentColor"' : 'fill="none"'}/>`;
  const RI = {
    1: P(4, 4, 16, 16) + '<circle cx="8.5" cy="8.5" r="1.3" class="f"/><circle cx="15.5" cy="8.5" r="1.3" class="f"/><circle cx="12" cy="12" r="1.3" class="f"/><circle cx="8.5" cy="15.5" r="1.3" class="f"/><circle cx="15.5" cy="15.5" r="1.3" class="f"/>',
    2: [1, 5.6, 10.2, 14.8, 19.4].map(x => P(x, 8, 3.4, 8, 1)).join(''),
    3: [1, 5.6, 10.2, 14.8, 19.4].map((x, i) => P(x, 8, 3.4, 8, i % 2 === 0)).join(''),
    4: P(1.5, 6, 7, 12) + P(15.5, 6, 7, 12) + '<path d="M10.3 10.4h3.4M10.3 13.6h3.4"/>',
    5: '<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5M17.6 2.6v4.2h-4.2"/>',
    6: P(1.5, 6, 7, 12) + P(15.5, 6, 7, 12) + '<path d="M10.2 12h3.6M12 10.2v3.6"/>',
    7: P(3, 7, 8, 11) + P(13, 7, 8, 11) + '<path d="M6 11.3q0-1.3 1.1-1.3t1.1 1.2q0 .8-1.2 1.6M7 15v.3M16 11.3q0-1.3 1.1-1.3t1.1 1.2q0 .8-1.2 1.6M17 15v.3"/>',
    8: '<path d="M2.5 12h17M15.5 8l4 4-4 4"/><path d="M5 7.5v9M9.5 7.5v9"/>',
    9: '<path d="M3 7.5h3.5l9 9H20M3 16.5h3.5l2.6-2.6M13 10l2.5-2.5H20M17.6 5l2.6 2.5-2.6 2.5M17.6 14l2.6 2.5-2.6 2.5"/>',
    10: '<path d="M7.5 19V5M4 8.5 7.5 5 11 8.5M16.5 5v14M13 15.5l3.5 3.5 3.5-3.5"/>',
    11: '<path d="M4 18 8 6l4 12M5.4 14h5.2M17.5 18V7l-2.6 2"/><path d="M2.5 20.5 21 3.5" class="t"/>',
    12: P(3, 9, 8, 11) + '<path d="M17 20V5M13.5 8.5 17 5l3.5 3.5"/>',
    13: P(3, 4, 8, 11) + '<path d="M17 4v15M13.5 15.5 17 19l3.5-3.5"/>',
    14: '<path d="M3 8.5h16M15.5 5 19 8.5 15.5 12M21 15.5H5M8.5 12 5 15.5 8.5 19"/>',
    15: P(2, 9, 5.4, 9) + P(9.3, 5, 5.4, 9, 1) + P(16.6, 9, 5.4, 9) + '<path d="M12 21v-4M10.2 18.6 12 16.8l1.8 1.8"/>' };
  const rico = r => `<svg class="zri" viewBox="0 0 24 24" aria-hidden="true">${RI[r]}</svg>`;
  const rules = n => { const k = [...new Set(n.ru)]; return k.map(r => `<span title="${esc(RD[r])}">${rico(r)}${esc(RN[r])}${n.ru.filter(x => x === r).length > 1 ? ' 2개' : ''}</span>`).join('') || '<span>규칙 없음</span>'; };
  const fit = (q, b) => { if (body) body.querySelectorAll(q).forEach(e => { e.style.fontSize = ''; if (e.firstElementChild && e.classList.contains('nm')) e.firstElementChild.hidden = false; if (e.scrollWidth <= e.clientWidth) return; for (let z = parseFloat(getComputedStyle(e).fontSize); e.scrollWidth > e.clientWidth && z > b;) e.style.fontSize = (z -= .5) + 'px'; const i = e.classList.contains('nm') && e.firstElementChild; if (i) i.hidden = e.scrollWidth > e.clientWidth; }); };
  const small = e => IMG + 'm/' + e.replace('/', '_') + '.webp';

  /* ---------- 가진 카드 ---------- */
  function setOwn(id, on) { if (on) OWN.add(id); else OWN.delete(id); }
  function toggle(id) { B.un = null; setOwn(id, !OWN.has(id)); saveOwn(); paint(); }
  // 다시 그리지 않고 표시만 바꿈 → 색이 스르륵 채워지고 취소선이 그어지는 게 보임
  function paint() {
    if (!body) return;
    body.querySelectorAll('.zpk[data-id]').forEach(e => { const id = +e.dataset.id, on = OWN.has(id); e.classList.toggle('off', !on); const b = e.querySelector('.zck'); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', ckL(id, on)); });
    body.querySelectorAll('.zgot[data-t]').forEach(e => { const on = OWN.has(+e.dataset.t); e.classList.toggle('y', on); e.setAttribute('aria-pressed', on); });
    body.querySelectorAll('.zic[data-i]').forEach(e => e.classList.toggle('y', OWN.has(+e.dataset.i)));
    if (U.t === 'bind') { head(); tabs(); side(); low(); } else if (U.t === 'tour') { say(); line(); bag(); rank(); }
  }
  const ckL = (id, on) => `${C[id].nm} ${on ? '가진 카드에서 빼기' : '가졌어요'}`;
  // 가진 카드로 덱 (별 제한 안에서 숫자 합 · 강한 두 면)
  function deckOwn() {
    const v = c => { const n = c.n, s = n.reduce((a, b) => a + b); let k = 0; for (let i = 0; i < 4; i++) k = Math.max(k, n[i] + n[(i + 1) % 4]); return s + k * .5; };
    const L = [...OWN].map(i => C[i]).sort((a, b) => v(b) - v(a)), o = []; let f = 0, q = 0;
    for (const c of L) { if (o.length === 5) break; if (c.s === 5 && f) continue; if (c.s >= 4 && q >= 2) continue; if (c.s === 5) f++; if (c.s >= 4) q++; o.push(c); } return o;
  }

  /* ================= 모으기 (바인더) ================= */
  const ORD = [['no', '번호순'], ['ez', '쉬운 순'], ['st', '별 많은 순']], FLT = [['all', '모두'], ['off', '빈 칸만'], ['on', '가진 것만']];
  const SRC = [['', '전체'], ['n', '대결'], ['d', '임무'], ['m', 'MGP'], ['p', '카드팩'], ['x', '교환'], ['q', '퀘스트'], ['a', '업적'], ['e', '행사 · 기타']];
  const B = { o: 'no', f: 'all', g: '', s: 0, q: '', p: 0, c: 0, L: [], un: null }; // un: 방금 「모두 체크」로 더한 카드 (되돌리기용)
  const per = () => mob() ? 9 : 18;
  // 거른 목록은 조건을 바꿀 때만 다시 만듦 → 「빈 칸만」에서 체크해도 카드가 자리를 옮기지 않음
  function relist() {
    let l = LIST.slice(); const q = norm(B.q), ch = q && /^[ㄱ-ㅎ]+$/.test(q);
    if (B.f !== 'all') l = l.filter(c => OWN.has(c.id) === (B.f === 'on'));
    if (B.g) l = l.filter(c => c.src.some(s => how(s).g === B.g));
    if (B.s) l = l.filter(c => c.s === B.s);
    if (q) l = l.filter(c => ch ? c.ch.includes(q) : c.q.includes(q));
    if (B.o === 'ez') l.sort((a, b) => EZ[a.id] - EZ[b.id]); if (B.o === 'st') l.sort((a, b) => b.s - a.s);
    B.L = l; B.p = Math.min(B.p, pages() - 1);
  }
  const pages = () => Math.max(1, Math.ceil(B.L.length / per())), spread = () => B.L.slice(B.p * per(), B.p * per() + per());
  function pocket(c) {
    if (!c) return '<div class="zpk no"></div>';
    const on = OWN.has(c.id), h = hows(c)[0];
    return `<div class="zpk ${on ? '' : 'off'} ${B.c === c.id ? 'on' : ''}" data-id="${c.id}"><button type="button" class="zop" data-c="${c.id}" title="${esc(c.nm)}">${card(c)}<span class="wy" aria-hidden="true"><b>${esc(h.t)}</b><span>${esc(h.n ? h.n.z : h.k)}</span></span><span class="nm"><i>${esc(c.no.replace('No. ', ''))} </i>${esc(c.nm)}</span></button><button type="button" class="zck" data-t="${c.id}" aria-pressed="${on}" aria-label="${esc(ckL(c.id, on))}"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2l2.3 2.3 4.7-5"/></svg></button></div>`;
  }
  const mapBox = n => `<div class="zmp jmz" data-m="${n.m}" data-x="${n.x}" data-y="${n.y}"><div class="jmz-l"><i></i></div><button type="button" class="jmz-0">원래 크기</button></div>`;
  const PT = (m, x, y) => { const w = 41 / (J.sf[m] || 1); return [(x - 1) / w, (y - 1) / w]; };
  function place() { body.querySelectorAll('.zmp').forEach(e => { const W = e.clientWidth, H = e.clientHeight; if (!W) return; const [x, y] = PT(e.dataset.m, +e.dataset.x, +e.dataset.y), z = Math.max(820, W, H), cl = (v, s) => Math.min(0, Math.max(s - z, v)), ox = cl(W / 2 - x * z, W), oy = cl(H / 2 - y * z, H), l = e.firstChild, i = l.querySelector('i');
    e.dataset.v = [-ox / z * 100, -oy / z * 100, W / z * 100, H / z * 100].map(n => n.toFixed(3)).join(); e.dataset.k = e.dataset.m + '|' + e.dataset.x + ',' + e.dataset.y + '|' + W; const MZ = window.JamMapZoom; if (MZ) { l.style.cssText = MZ.sty(e.dataset.k); e.classList.toggle('zd', !!MZ.cls(e.dataset.k)); }
    const p = v => v.toFixed(3) + '%'; if (!l.querySelector('img')) { l.insertAdjacentHTML('afterbegin', `<img alt="" src="${small(e.dataset.m)}"><img alt="" class="hi">`); const h = l.querySelector('.hi'); h.onload = () => h.classList.add('ok'); h.src = BIGMAP(e.dataset.m); }
    l.querySelectorAll('img').forEach(g => { g.style.cssText = `width:${p(z / W * 100)};height:${p(z / H * 100)};left:${p(ox / W * 100)};top:${p(oy / H * 100)}`; }); i.style.left = p((x * z + ox) / W * 100); i.style.top = p((y * z + oy) / H * 100); }); }
  const seg = (L, cur, k) => L.map(([v, t]) => `<button type="button" class="${cur === v ? 'on' : ''}" data-${k}="${v}" aria-pressed="${cur === v}">${t}</button>`).join('');

  function bind() {
    body.innerHTML = `<div class="ztop"><div class="zbig"></div><div class="zr"><div class="znx"><p></p><div class="zmt"></div></div><div class="zrw"><div class="zrl"></div></div></div></div>
      <div class="zbar"><div class="zseg" data-z="o"></div><div class="zseg" data-z="f"></div></div>
      <div class="zfil"><div class="zchs" data-z="g"></div><div class="zchs" data-z="s"></div><input type="search" class="zq" placeholder="이름 · 번호 · 상대 · 임무로 찾기" aria-label="카드 찾기" value="${esc(B.q)}"></div>
      <div class="zmain"><div class="zbk"><div class="zix"></div><div class="zsp"><div class="zpg l"></div><div class="zrg" aria-hidden="true">${[9, 48, 87].map(p => `<i style="top:${p}%"></i>`).join('')}</div><div class="zpg r"></div></div><div class="ztn"><button type="button" data-pv>앞장</button><span aria-live="polite"></span><button type="button" data-nx>뒷장</button></div></div><aside class="zsd"></aside></div>
      <div class="zlow"><section><h2>지금 카드로 짠 덱</h2><p>★5는 1장, ★4 이상은 모두 2장까지 넣을 수 있어요.</p><div class="zfan"></div></section><section><h2>처음이라면 이 순서로</h2><p>「도전! 트리플 트라이어드」(레벨 15, 골드 소서)부터 시작해요.</p>${[['퀘스트를 끝내요', '도도 · 사보텐더 · 봄 · 만드라고라 · 커얼 5장을 받아요.'], ['골드 소서 카드 광장에서 겨뤄요', '참가비는 5~40 MGP예요.'], ['메메룬 · 프호바스 · 피랄노를 찾아가요', '선행 퀘스트 없이 숫자 합 20짜리 ★2 카드를 줘요.'], ['남는 카드는 카드 교환원에게 팔아요', '★1 100 · ★2 300 · ★3 500 MGP. 카드팩 값에 보태요.']].map((s, i) => `<div class="zst"><b>${i + 1}</b><strong>${s[0]}</strong><span>${s[1]}</span></div>`).join('')}</section></div>`;
    relist(); head(); bars(); low(); book();
    const w = body.querySelector('.zrw'), me = w.querySelector('.me'); if (me && w.scrollWidth > w.clientWidth) w.scrollLeft = me.offsetLeft - 120;
  }
  function bars() {
    const q = k => body.querySelector(`[data-z="${k}"]`);
    q('o').innerHTML = seg(ORD, B.o, 'o'); q('f').innerHTML = seg(FLT, B.f, 'f');
    q('g').innerHTML = seg(SRC, B.g, 'g'); q('s').innerHTML = seg([[0, '별 전체'], ...[1, 2, 3, 4, 5].map(i => [i, '★' + i])], B.s, 's');
  }
  function tabs() { // 바인더 옆 색인 (번호순 · 전부일 때만)
    const n = per(), all = B.o === 'no' && B.L.length === LIST.length, el = body.querySelector('.zix');
    const T = all ? [['1', 0], ['55', 54], ['109', 108], ['163', 162], ['217', 216], ['271', 270], ['325', 324], ['379', 378], ['433', 432], ['Ex.', LIST.findIndex(c => c.no[0] === 'E')]] : [];
    el.innerHTML = T.map(([t, i], k) => { const p = Math.floor(i / n), q = k < T.length - 1 ? Math.floor(T[k + 1][1] / n) : 1e9, e = k < T.length - 1 ? T[k + 1][1] : LIST.length, h = LIST.slice(i, e).filter(c => OWN.has(c.id)).length; return `<button type="button" class="${B.p >= p && B.p < Math.max(q, p + 1) ? 'on' : ''}" data-p="${p}" aria-label="${t}번부터 · ${e - i}장 중 ${h}장">${t}<em>${h}/${e - i}</em></button>`; }).join('');
    const o = el.querySelector('.on'); if (o && el.scrollWidth > el.clientWidth) el.scrollLeft = o.offsetLeft - 60;
  }
  function book() {
    const a = spread(), L = body.querySelector('.zpg.l'), R = body.querySelector('.zpg.r'), n = pages();
    if (!B.L.length) { L.innerHTML = '<p class="zno">조건에 맞는 카드가 없어요.</p>'; R.innerHTML = ''; }
    else { L.innerHTML = Array.from({ length: 9 }, (_, i) => pocket(a[i])).join(''); R.innerHTML = mob() ? '' : Array.from({ length: 9 }, (_, i) => pocket(a[i + 9])).join(''); }
    fit('.zpk .nm', mob() ? 8.5 : 10); fit('.zpk .wy b', 10);
    body.querySelector('.ztn span').textContent = `${B.p + 1} / ${n}장`; body.querySelector('[data-pv]').disabled = !B.p; body.querySelector('[data-nx]').disabled = B.p >= n - 1;
    B.un = null; tabs(); side();
  }
  /* 책장 넘기기: 고리를 축으로 종이 한 장이 돌아감 (폰은 한 쪽이라 왼쪽 끝이 축) */
  let turnEnd = null;
  function turn(p) {
    p = Math.max(0, Math.min(pages() - 1, p)); if (p === B.p) return; if (turnEnd) turnEnd();
    const dir = p > B.p ? 1 : -1, sp = body.querySelector('.zsp'), L = sp.querySelector('.zpg.l'), R = sp.querySelector('.zpg.r'), m = mob();
    const cp = (e, c) => { const x = e.cloneNode(true); x.classList.add('cp', c); x.setAttribute('aria-hidden', 'true'); x.inert = true; x.style.left = e.offsetLeft + 'px'; x.style.top = e.offsetTop + 'px'; x.style.width = e.offsetWidth + 'px'; x.style.height = e.offsetHeight + 'px'; return x; };
    const o = { l: cp(L, 'cv'), r: cp(R, 'cv') };
    B.p = p; B.c = 0; book(); ahead(dir);
    if (RM() || !sp.animate) return;
    const nw = { l: cp(L, 'cv'), r: cp(R, 'cv') }, leaf = document.createElement('div'); leaf.className = 'zlf'; let cover = null, fr;
    const at = e => { leaf.style.cssText = `left:${e.offsetLeft}px;top:${e.offsetTop}px;width:${e.offsetWidth}px;height:${e.offsetHeight}px`; }, face = (x, c) => { x.classList.remove('cv'); x.classList.add('fc', c); x.style.left = x.style.top = '0'; leaf.appendChild(x); };
    if (m) { // 폰: 넘기면 왼쪽으로 젖혀지고, 되돌리면 다시 덮임
      at(L); leaf.style.transformOrigin = '0 50%'; face(dir > 0 ? o.l : nw.l, 'a'); if (dir < 0) cover = o.l;
      fr = [{ transform: 'rotateY(0deg)', opacity: 1 }, { transform: 'rotateY(-80deg)', opacity: 1, offset: .82 }, { transform: 'rotateY(-98deg)', opacity: 0 }]; if (dir < 0) fr = fr.reverse().map((f, i) => i === 1 ? Object.assign({}, f, { offset: .18 }) : f);
    } else {
      const gap = (R.offsetLeft - L.offsetLeft - L.offsetWidth) / 2;
      if (dir > 0) { at(R); leaf.style.transformOrigin = `${-gap}px 50%`; face(o.r, 'a'); face(nw.l, 'b'); cover = o.l; fr = [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-180deg)' }]; }
      else { at(L); leaf.style.transformOrigin = `calc(100% + ${gap}px) 50%`; face(o.l, 'a'); face(nw.r, 'b'); cover = o.r; fr = [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(180deg)' }]; }
    }
    if (cover) sp.appendChild(cover); sp.appendChild(leaf); sp.classList.add('go');
    const an = leaf.animate(fr, { duration: m ? 460 : 720, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'forwards' });
    turnEnd = () => { turnEnd = null; an.onfinish = null; an.cancel(); leaf.remove(); if (cover) cover.remove(); sp.classList.remove('go'); };
    an.onfinish = turnEnd;
  }
  // 한 번이라도 넘기면 그쪽 다음 장 그림을 미리 받아 둠 (넘길 때 빈 카드가 안 보이게)
  const pre = new Set();
  function ahead(dir) { const n = per(), p = B.p + dir; if (p < 0 || p >= pages()) return; B.L.slice(p * n, p * n + n).forEach(c => { if (!pre.has(c.id)) { pre.add(c.id); new Image().src = `${IMG}c/${c.id}.webp`; } }); }

  function head() {
    const k = OWN.size, nx = STEPS.find(s => s.n > k), at = n => Math.sqrt(n / LIST.length) * 100;
    body.querySelector('.zbig').innerHTML = `${k}<small>/ ${LIST.length}장</small>`;
    body.querySelector('.znx p').innerHTML = nx ? `<b>${nx.n - k}장 더</b> 모으면 업적 「${esc(nx.nm)}」${nx.card ? ` 보상 카드 <b>${esc(C[nx.card].nm)}</b>${josa(C[nx.card].nm, '을', '를')} 받아요.` : josa(nx.nm, '을', '를') + ' 이뤄요.'}` : '카드 수 업적을 모두 이뤘어요.';
    const r = body.querySelector('.zrl');
    if (!r.firstChild) r.innerHTML = `<div class="ln"></div><div class="fl"></div>${STEPS.map(s => `<div class="p" data-n="${s.n}" style="left:${at(s.n)}%" title="${esc(s.nm)}">${s.card ? ic(C[s.card]).replace(/ data-i="\d+"/, '').replace('zic y', 'zic') : '<i></i>'}${s.n}</div>`).join('')}<div class="me"></div>`;
    r.querySelector('.fl').style.width = r.querySelector('.me').style.left = at(k) + '%'; r.querySelectorAll('.p').forEach(e => e.classList.toggle('ok', +e.dataset.n <= k));
    const z = LIST.filter(c => c.no[0] === 'N' && +c.no.slice(4) <= 312), g = z.filter(c => OWN.has(c.id)).length;
    body.querySelector('.zmt').innerHTML = `<img src="${IMG}mount.webp" alt="" width="44" height="44"><span><b>탈것 「마법 카드」</b>1~312번을 모두 모으면 · <u>${g} / 312</u></span>`;
  }
  function low() { const d = deckOwn(); body.querySelector('.zfan').innerHTML = d.length ? d.map(c => card(c)).join('') : '<p class="zno">가진 카드를 체크하면 덱을 짜 드려요.</p>'; }
  function side() {
    const el = body.querySelector('.zsd'), c = C[B.c];
    if (!c) {
      const sp = spread(), l = sp.filter(x => !OWN.has(x.id)), g = {}; l.forEach(x => x.src.filter(s => s[0] === 'n').forEach(s => (g[s[1]] = g[s[1]] || []).push(x)));
      const k = Object.keys(g).map(i => [N[i], g[i]]).sort((a, b) => b[1].length - a[1].length || a[0].lv - b[0].lv).slice(0, 6), w = mob() ? '이 쪽' : '이 두 쪽';
      const rest = k.length ? [] : l.slice(0, 6);
      el.innerHTML = sp.length ? `<h3>${l.length ? `빈 칸 ${l.length}개` : '다 채웠어요'}</h3><p>${l.length ? (k.length ? `${w}을 빨리 채우는 상대예요.` : '여기는 대결 말고 다른 곳에서 얻어요.') : '다음 장으로 넘겨 보세요.'}</p><button type="button" class="zall" data-all>${l.length ? `${w} 모두 체크` : B.un ? '방금 한 모두 체크 되돌리기' : `${w} 체크 모두 지우기`}</button>${k[0] ? mapBox(k[0][0]) : ''}`
        + k.map(([n, cs]) => `<button type="button" class="zwho" data-n="${n.id}"><span class="a">${esc(n.nm)}</span><span class="b">${esc(n.z)} ${n.x}, ${n.y}${n.lv ? ` · 레벨 ${n.lv}` : ''}</span><span class="c">${cs.slice(0, 3).map(ic).join('')}</span></button>`).join('')
        + rest.map(x => { const h = hows(x)[0]; return `<button type="button" class="zwho" data-c="${x.id}"><span class="a">${esc(x.nm)}</span><span class="b">${esc(h.k)} · ${esc(h.t)}</span><span class="c">${ic(x)}</span></button>`; }).join('') : '';
      place(); fit('.zwho .a', 13); return;
    }
    const on = OWN.has(c.id), h = hows(c), n = (h.find(z => z.n) || {}).n, NL = window.JamNoteLink, nok = !(window.JamAuth && window.JamAuth.active && window.JamAuth.ready) || window.JamAuth.can('notes') !== 'h';
    el.innerHTML = `<button type="button" class="zbck" data-c="0">${mob() ? '바인더로' : '이 두 쪽 보기로'} 돌아가기</button><h3>${esc(c.nm)}</h3><p>${c.no} · ★${c.s}${c.t ? ' · ' + esc(J.types[c.t]) : ''}</p><div class="zpic">${card(c)}<dl><dt>숫자 합</dt><dd>${c.n.reduce((a, b) => a + b)}</dd><dt>남는 카드 팔기</dt><dd>${c.sale ? num(c.sale) + ' MGP' : '팔 수 없음'}</dd></dl></div><button type="button" class="zow ${on ? 'y' : ''}" data-t="${c.id}">${on ? '가진 카드에서 빼기' : '이 카드 있어요'}</button>${n ? mapBox(n) : ''}`
      + h.map(z => { const r = z.duty && nok && NL && window.JamOpenRaid && NL.raidOf(z.duty); return `<div class="zhw"><i>${esc(z.k)}</i><b>${esc(z.t)}</b><span>${esc(z.s)}${z.n ? ` · 참가비 ${z.n.fee} MGP` : ''}</span>${z.n ? `<span>${[...new Set(z.n.ru)].map(q => esc(RN[q])).join(' · ') || '규칙 없음'}${z.n.lv ? ` · 레벨 ${z.n.lv} 퀘스트 뒤` : ''}</span><button type="button" class="zln" data-n="${z.n.id}">상대 자세히</button>` : ''}${r ? `<button type="button" class="zln" data-gd="${esc(r)}">공략 보기</button>` : ''}</div>`; }).join('');
    place();
  }
  function pick(id, scroll) {
    B.c = id; body.querySelectorAll('.zpk').forEach(e => e.classList.toggle('on', +e.dataset.id === id && !!id)); side();
    if (scroll && innerWidth <= 1180) (id ? body.querySelector('.zsd') : body.querySelector('.zbk')).scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' });
  }

  // 통합검색 등에서 바로 올 때 (약속: hub.js 의 JamHub.open)
  function openAt() {
    const o = window.JamOpenAt; if (!o || o.k !== 'book' || o.tab !== 'card' || !J || !body) return; window.JamOpenAt = null; const id = +o.id, c = LIST.find(x => x.id === id); if (!c) return;
    Object.assign(B, { o: 'no', f: 'all', g: '', s: 0, q: '', c: 0, p: 0 }); relist(); B.p = Math.max(0, Math.floor(B.L.indexOf(c) / per())); const p = B.p; go('bind'); B.p = p; book(); pick(id, true);
    if (innerWidth > 1180) { const e = body.querySelector(`.zpk[data-id="${id}"]`); if (e) window.JamHub.flash(e); }
  }
  addEventListener('jam:openat', openAt);

  /* ================= 한 바퀴 ================= */
  const LV = [15, 50, 60, 70, 80, 90, 100], DK = l => l <= 15 ? 0 : l <= 50 ? 1 : l <= 70 ? 2 : 3, RG = ['다날란', '검은장막 숲', '라노시아', '커르다스', '모르도나'], IND = 'w1ee/00';
  const V = { one: 0, all: false, q: '' }; // one: 목록에서 고른 상대 하나만 보기
  let maps = [], done = new Set();
  const left = n => n.rw.filter(r => !OWN.has(r));
  const ae = n => { let b = null, bd = 1e9; (J.ae[n.m] || []).forEach(a => { if (/\n/.test(a[0])) return; const d = Math.hypot(a[1] - n.x, a[2] - n.y); if (d < bd) { bd = d; b = a; } }); return b && { nm: b[0], x: b[1], y: b[2], d: bd, big: b[3] }; };
  const near = ns => ns.sort((a, b) => (ae(a) || { d: 0 }).d - (ae(b) || { d: 0 }).d);
  // 레벨까지 열린 상대 가운데 없는 카드를 주는 사람 → 지도별로 묶어 새 카드가 많은 지도 K곳
  function plan() {
    const g = {}; Object.values(N).forEach(n => { if (n.lv <= U.lv && left(n).length) (g[n.m] = g[n.m] || []).push(n); });
    const have = new Set(), pk = [], ks = Object.keys(g), fresh = k => new Set(g[k].flatMap(left).filter(x => !have.has(x))).size, cnt = k => new Set(g[k].flatMap(left)).size;
    while (pk.length < U.k && ks.length) { ks.sort((a, b) => fresh(b) - fresh(a) || g[a][0].lv - g[b][0].lv || cnt(b) - cnt(a)); const k = ks.shift(); if (!fresh(k)) break; g[k].flatMap(left).forEach(x => have.add(x)); pk.push(k); }
    const ord = k => { const r = RG.indexOf(g[k][0].rg); return r < 0 ? 9 + g[k][0].i / 200 : r; };
    pk.sort((a, b) => ord(a) - ord(b) || g[a][0].i - g[b][0].i);
    U.T = { m: pk.map(k => [k, near(g[k]).map(n => n.id)]), n: have.size, i: 0, d: [] }; saveUi();
  }
  // 짜 둔 길은 저장해 두고 새로 고침해도 그대로 이어 감 (「새로 짜기」를 눌러야 바뀜)
  function openPlan() {
    const T = U.T; if (!T || !T.m.every(m => Array.isArray(m) && J.sf[m[0]] && Array.isArray(m[1]) && m[1].length && m[1].every(i => N[i]))) plan();
    maps = U.T.m.map(([m, ids]) => ({ m, ns: ids.map(i => N[i]), z: N[ids[0]].z, rg: N[ids[0]].rg })); done = new Set(U.T.d || []); U.T.i = Math.min(U.T.i || 0, Math.max(0, maps.length - 1));
  }
  function tour() {
    openPlan();
    body.innerHTML = `<div class="zsay"><h2></h2><div class="zctl"><div class="g" data-z="lv"></div><div class="g" data-z="kk"></div><button type="button" class="zre" data-replan>새로 짜기</button></div></div><div class="zlw"><div class="zline"></div></div><div class="zstop"></div>
      <div class="zbot"><section><h3>가방에 넣을 덱</h3><p class="zdk"></p><div class="zbag"></div></section><section><div class="zrh"><h3></h3><input type="search" class="zq" data-nq placeholder="상대 · 지역 · 규칙 · 카드로 찾기" aria-label="상대 찾기" value="${esc(V.q)}"></div><p class="zrp"></p><div class="zrk"></div></section></div>
      <p class="zft">길은 대륙과 이야기 순서로 이었고, 텔레포 요금까지 따진 가장 싼 길은 아니에요. 정해진 시간에만 나오는 상대는 게임 데이터에서 찾지 못했어요. 유행 규칙은 날마다 바뀌어 게임에서 확인해 주세요.</p>`;
    say(); line(); stop(); bag(); rank();
  }
  const zn = z => z.replace('검은장막 숲 ', '').replace('림사 로민사 ', '림사 ').replace('그리다니아 ', '');
  function say() {
    const n = maps.length; body.querySelector('.zsay h2').innerHTML = n ? `<b>${n}번</b> 이동하면 새 카드 <b>${U.T.n}장</b>` : '이 레벨에서 받을 카드를 다 모았어요';
    body.querySelector('[data-z="lv"]').innerHTML = '<span>내 레벨</span>' + LV.map(l => `<button type="button" class="${l === U.lv ? 'on' : ''}" data-lv="${l}" aria-pressed="${l === U.lv}">${l}</button>`).join('');
    body.querySelector('[data-z="kk"]').innerHTML = `<span>이동</span><button type="button" class="st" data-k="-1" aria-label="이동 줄이기" ${U.k <= 3 ? 'disabled' : ''}>−</button><b>${U.k}번</b><button type="button" class="st" data-k="1" aria-label="이동 늘리기" ${U.k >= 12 ? 'disabled' : ''}>+</button>`;
  }
  function line() {
    const el = body.querySelector('.zline'), n = maps.length; el.style.cssText = `--n:${n || 1};grid-template-columns:repeat(${n || 1},minmax(0,1fr))`; el.hidden = !n;
    el.innerHTML = maps.map((m, i) => { const l = new Set(m.ns.flatMap(left)).size; return `<button type="button" class="so ${i === U.T.i && !V.one ? 'on' : ''} ${done.has(i) ? 'dn' : ''}" data-i="${i}" aria-label="${i + 1}번째 ${esc(m.z)} · ${l ? `카드 ${l}장` : '다 받음'}"><span class="c">${l ? '카드 ' + l + '장' : '다 받음'}</span><span class="o"></span><span class="z">${esc(zn(m.z))}</span><span class="r">${esc(m.rg || '\u00a0')}</span></button>`; }).join('');
    fit('.so .z', 11); const w = body.querySelector('.zlw'), o = el.querySelector('.on'); if (o && w.scrollWidth > w.clientWidth) w.scrollLeft = o.offsetLeft - (w.clientWidth - o.offsetWidth) / 2;
  }
  function person(n, i, L) {
    const d = n.sim && n.sim[DK(U.lv)];
    return `<div class="znp"><div class="h"><strong>${L.length > 1 ? `<i class="no">${i + 1}</i>` : ''}${esc(n.nm)}</strong><span>참가비 ${n.fee} MGP</span></div>${n.q.length ? `<div class="q">「${esc(QN(J.ref.q[n.q[0]][0]))}」 ${n.q.length > 1 && n.join === 2 ? '등 총사령부 입대 퀘스트' : '퀘스트'} 뒤에</div>` : ''}<div class="zrs">${rules(n)}${n.rr ? '<span class="rr">+ 유행 규칙</span>' : ''}</div><div class="cw"><div class="cs">${n.rw.map(r => `<button type="button" class="zgot ${OWN.has(r) ? 'y' : ''}" data-t="${r}" aria-pressed="${OWN.has(r)}" title="누르면 받은 카드로 체크해요">${card(C[r])}<em>${esc(C[r].nm)}</em></button>`).join('')}</div><div class="wr">${d != null ? `<span>모의 대결 승률 <b>${d}%</b> 추정</span>` : ''}<button type="button" class="zln" data-vs="${n.id}">연습 대결</button></div></div></div>`;
  }
  function stop() {
    const el = body.querySelector('.zstop'), one = N[V.one], m = one ? { m: one.m, z: one.z, ns: [one] } : maps[U.T.i]; el.hidden = !m; if (!m) return;
    const nx = maps[U.T.i + 1], ns = m.ns; el.className = 'zstop' + (ns.length > 2 ? ' sm' : ns.length === 1 ? ' one' : '');
    el.innerHTML = `<div class="zmap"></div><div class="ppl">${ns.map(person).join('')}${one ? `<button type="button" class="zgo b" data-back>${maps.length ? '한 바퀴로 돌아가기' : '닫기'}</button>` : `<p class="zhint">받은 카드를 누르면 체크돼요.</p><button type="button" class="zgo" data-went>${nx ? `다녀왔어요 · 다음은 ${esc(nx.z)}` : '한 바퀴를 마쳤어요'}</button>`}</div>`;
    draw(el.firstChild, m); fit('.cs em', 9.5); fit('.ppl .h strong', 14);
  }
  function draw(e, m) {
    const sf = J.sf[m.m] || 1, ns = m.ns, AE = ns.map(ae).filter(Boolean), pt = (x, y) => PT(m.m, x, y), W = e.clientWidth, H = e.clientHeight, L = [...ns.map(n => pt(n.x, n.y)), ...AE.map(a => pt(a.x, a.y))];
    const x0 = Math.min(...L.map(p => p[0])), x1 = Math.max(...L.map(p => p[0])), y0 = Math.min(...L.map(p => p[1])), y1 = Math.max(...L.map(p => p[1]));
    const z = Math.max(Math.max(W, H) * (sf > 1 ? 1.45 : 1), Math.min(1700, (W - 200) / Math.max(x1 - x0, .02), (H - 190) / Math.max(y1 - y0, .02))), cl = (v, s) => Math.min(0, Math.max(s - z, v)), ox = cl(W / 2 - (x0 + x1) / 2 * z, W), oy = cl(H / 2 + 18 - (y0 + y1) / 2 * z, H), q = (x, y) => { const p = pt(x, y); return [p[0] * z + ox, p[1] * z + oy]; };
    const seen = {}; let sv = '', h = '';
    ns.forEach((n, k) => {
      const a = ae(n), p = q(n.x, n.y); let b = null;
      if (a) { b = q(a.x, a.y); const D = `M${b[0]} ${b[1]}Q${(p[0] + b[0]) / 2 + (p[1] - b[1]) * .16} ${(p[1] + b[1]) / 2 - (p[0] - b[0]) * .16} ${p[0]} ${p[1]}`; sv += `<path d="${D}" fill="none" stroke="#fff" stroke-width="7"/><path d="${D}" fill="none" stroke="#dd4f26" stroke-width="3.5" stroke-dasharray="8 6"/>`; if (!seen[a.nm]) { seen[a.nm] = 1; h += `<i class="pa" style="left:${b[0]}px;top:${b[1]}px"></i><span class="lb a ${b[1] < p[1] ? 'up' : ''}" style="left:${b[0]}px;top:${b[1]}px">${esc(a.nm.split('(')[0])}</span>`; } }
      h += `<i class="pn" style="left:${p[0]}px;top:${p[1]}px">${ns.length > 1 ? k + 1 : ''}</i><span class="lb n ${b && b[1] >= p[1] ? 'up' : ''}" style="left:${p[0]}px;top:${p[1]}px">${esc(n.nm)}</span>`;
    });
    const pos = `${ox}px ${oy}px/${z}px`;
    e.innerHTML = `<div class="bg" style="background:url(${small(m.m)}) ${pos}"></div><div class="bg hi"></div><svg>${sv}</svg>${h}<div class="tt">${esc(m.z)}<span>${m.m === IND ? '임무 찾기로 들어가요' : AE.length ? esc(AE[0].nm.split('(')[0]) + (AE[0].big ? ' 에테라이트' : ' (도시 안 에테라이트)') : ns.length === 1 ? `${ns[0].x}, ${ns[0].y}` : ''}</span></div>${AE.length ? '<span class="nt">점선은 방향만 보여 줘요</span>' : ''}`;
    // 큰 지도가 오면 작은 그림 위에 스르륵 덮음 (못 받아도 작은 그림으로 보임)
    const im = new Image(), hi = e.querySelector('.hi'); im.onload = () => { if (hi.isConnected) { hi.style.background = `url(${im.src}) ${pos}`; hi.classList.add('ok'); } }; im.src = BIGMAP(m.m);
    // 이름표: 화면 밖 · 서로 겹침 피하기
    const ls = [...e.querySelectorAll('.lb')], px = (l, k, d) => { l.style[k] = parseFloat(l.style[k]) + d + 'px'; };
    ls.forEach((l, i) => {
      const f = () => { const r = l.getBoundingClientRect(), E = e.getBoundingClientRect(); if (r.left < E.left + 6) px(l, 'left', E.left + 6 - r.left); if (r.right > E.right - 6) px(l, 'left', E.right - 6 - r.right); if (r.top < E.top + 6) px(l, 'top', E.top + 6 - r.top); if (r.bottom > E.bottom - 6) px(l, 'top', E.bottom - 6 - r.bottom); return l.getBoundingClientRect(); };
      const hits = () => [...ls.slice(0, i).filter(o => !o.hidden), ...e.querySelectorAll('.tt,.nt,.pn,.pa')].some(o => { const b = o.getBoundingClientRect(); return r.left < b.right + 3 && r.right > b.left - 3 && r.top < b.bottom + 3 && r.bottom > b.top - 3; });
      let r = f(); for (let k = 0; k < 14 && hits(); k++) { px(l, 'top', (k % 2 ? -1 : 1) * (k + 1) * 15); r = f(); }
      if (hits()) l.hidden = true; // 자리가 없으면 이름표를 빼고 번호로만 (목록 이름 앞에 같은 번호)
    });
  }
  function bag() {
    const D = J.decks[DK(U.lv)], no = D.ids.filter(i => !OWN.has(i)).length;
    body.querySelector('.zdk').textContent = `${D.how}${no ? ` · 아직 없는 카드 ${no}장` : ' · 다 있어요'}. 모의 대결로 고른 추정 덱이에요.`;
    const el = body.querySelector('.zbag');
    if (el.dataset.d !== String(DK(U.lv))) { el.dataset.d = DK(U.lv); el.innerHTML = D.ids.map(i => `<div data-b="${i}">${card(C[i])}<em>${esc(C[i].nm)}</em><span class="w"></span></div>`).join(''); }
    el.querySelectorAll('[data-b]').forEach(e => { const c = C[e.dataset.b], o = OWN.has(c.id); e.classList.toggle('no', !o); e.lastChild.textContent = o ? '있음' : hows(c)[0].t; }); fit('.zbag em', 9.5); fit('.zbag .w', 9.5);
  }
  function rank() {
    const q = norm(V.q), all = V.all || q; let L = Object.values(N).map(n => [n, left(n).length]);
    if (q) L = L.filter(([n]) => norm([n.nm, n.z, n.rg, ...n.ru.map(r => RN[r]), ...n.rw.map(r => C[r].nm)].join(' ')).includes(q)); else L = L.filter(([n, k]) => V.all || (n.lv <= U.lv && k));
    L.sort((a, b) => V.all || q ? a[0].lv - b[0].lv || a[0].i - b[0].i : b[1] - a[1] || a[0].lv - b[0].lv || a[0].fee - b[0].fee); const n = L.length; if (!all) L = L.slice(0, 6);
    body.querySelector('.zrh h3').textContent = q ? `찾은 상대 ${n}명` : V.all ? `상대 ${n}명` : '카드가 많이 남은 상대';
    body.querySelector('.zrp').textContent = q || V.all ? '누르면 위 지도에 자리와 규칙이 나와요. 색이 있는 그림이 가진 카드예요.' : '내 레벨에서 갈 수 있는 상대를 아직 못 받은 카드가 많은 순으로 보여요.';
    body.querySelector('.zrk').innerHTML = (L.map(([n]) => `<button type="button" class="rk" data-n="${n.id}"><strong>${esc(n.nm)}</strong><span class="is">${n.rw.map(r => ic(C[r])).join('')}</span><span class="w">${esc(n.z)}<i><s> · ${n.fee} MGP</s>${n.lv ? ` · 레벨 ${n.lv}` : ''}</i></span></button>`).join('') || `<p class="zno">${q ? '찾는 상대가 없어요.' : '이 레벨의 상대에게서 받을 카드를 다 받았어요.'}</p>`) + (q ? '' : `<button type="button" class="zmore" data-more>${V.all ? '접기' : `상대 ${J.npcs.length}명 모두 보기`}</button>`);
    fit('.rk strong', 11);
  }
  function showNpc(id) { V.one = id; if (U.t !== 'tour') go('tour'); else { line(); stop(); } const e = body.querySelector('.zstop'); e.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'center' }); }

  /* ================= 배우기 (따로 받음) ================= */
  let LP = null;
  function learn(o) {
    if (window.JamBookCardLearn) { window.JamBookCardLearn.mount(body, X, o); return; }
    body.innerHTML = '<div class="zem">연습판 불러오는 중…</div>';
    (LP = LP || new Promise((ok, no) => { const s = document.createElement('script'); s.src = './book-card-learn.js?v=' + VER; s.onload = ok; s.onerror = () => { LP = null; no(new Error('연습판을 못 받았어요')); }; document.head.appendChild(s); }))
      .then(() => { if (body && U.t === 'learn') window.JamBookCardLearn.mount(body, X, o); }, e => { if (body && U.t === 'learn') body.innerHTML = `<div class="zem"><b>${esc(e.message)}</b><button type="button" class="zre" data-retry>다시 시도</button></div>`; });
  }

  /* ---------- 틀 ---------- */
  // 고른 작은 탭 밑줄: 다음 탭으로 미끄러짐 (처음 · 창 크기가 바뀔 때는 바로)
  let lnRO = null;
  function lnGo(mv) { const u = root && root.querySelector('.zsub'), on = u && u.querySelector('.on'), l = u && u.querySelector('.zln'); if (!on || !on.offsetWidth) return; l.classList.toggle('mv', !!mv && !!l.offsetWidth); l.style.width = on.offsetWidth + 'px'; l.style.transform = `translateX(${on.offsetLeft}px)`; }
  function go(t, o) { if (turnEnd) turnEnd(); if (U.t === 'learn' && window.JamBookCardLearn) window.JamBookCardLearn.unmount(); if (t) { U.t = t; saveUi(); } root.querySelectorAll('[data-sub]').forEach(b => { const on = b.dataset.sub === U.t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); lnGo(!!t); body.className = 'zb z-' + U.t; if (U.t === 'bind') bind(); else if (U.t === 'tour') tour(); else learn(o); }
  function onClick(ev) {
    const b = ev.target.closest('button'); if (!b || !root.contains(b)) return; const d = b.dataset;
    if (d.sub) { if (d.sub !== U.t) { V.one = 0; go(d.sub); } return; }
    if (b.hasAttribute('data-retry')) { J ? go() : start(); return; }
    if (d.t) { toggle(+d.t); return; }
    if (d.vs && U.t !== 'learn') { go('learn', { vs: +d.vs }); body.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' }); return; }
    if (d.n) { showNpc(+d.n); return; }
    if (d.gd) { window.JamNoteLink.open(d.gd); return; }
    if (U.t === 'bind') {
      if (d.c != null) pick(+d.c, true); else if (b.hasAttribute('data-all')) { const l = spread().map(c => c.id), add = l.filter(i => !OWN.has(i)), un = B.un; if (add.length) { add.forEach(i => setOwn(i, true)); B.un = add; } else { (un || l).forEach(i => setOwn(i, false)); B.un = null; } saveOwn(); paint(); }
      else if (d.p) turn(+d.p); else if (b.hasAttribute('data-pv')) turn(B.p - 1); else if (b.hasAttribute('data-nx')) turn(B.p + 1);
      else if (d.o || d.f || d.g != null || d.s != null) { if (turnEnd) turnEnd(); if (d.o) B.o = d.o; if (d.f) B.f = d.f; if (d.g != null) B.g = d.g; if (d.s != null) B.s = +d.s; B.p = 0; B.c = 0; relist(); bars(); book(); }
    } else if (U.t === 'tour') {
      if (d.lv) { U.lv = +d.lv; plan(); V.one = 0; tour(); } else if (d.k) { U.k = Math.max(3, Math.min(12, U.k + +d.k)); plan(); V.one = 0; tour(); } else if (b.hasAttribute('data-replan')) { plan(); V.one = 0; tour(); toast('지금 가진 카드로 길을 새로 짰어요'); }
      else if (d.i) { U.T.i = +d.i; V.one = 0; saveUi(); line(); stop(); } else if (b.hasAttribute('data-back')) { V.one = 0; line(); stop(); }
      else if (b.hasAttribute('data-went')) { done.add(U.T.i); U.T.d = [...done]; if (U.T.i < maps.length - 1) U.T.i++; saveUi(); line(); stop(); }
      else if (b.hasAttribute('data-more')) { V.all = !V.all; rank(); if (!V.all) body.querySelector('.zrh').scrollIntoView({ block: 'center' }); }
    }
  }
  let qT = 0;
  function onInput(ev) { const e = ev.target; if (!e.matches('.zq')) return; clearTimeout(qT); qT = setTimeout(() => { if (!body || !e.isConnected) return; if (e.hasAttribute('data-nq')) { V.q = e.value; rank(); } else { if (turnEnd) turnEnd(); B.q = e.value; B.p = 0; B.c = 0; relist(); book(); } }, 120); }
  function onKey(ev) { if (U.t === 'bind' && ev.target.closest && ev.target.closest('.zbk') && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight')) { ev.preventDefault(); turn(B.p + (ev.key === 'ArrowRight' ? 1 : -1)); } }
  let tx = null;
  function onTs(ev) { const e = ev.target.closest('.zsp'); tx = e && ev.touches.length === 1 ? [ev.touches[0].clientX, ev.touches[0].clientY] : null; }
  function onTe(ev) { if (!tx) return; const t = ev.changedTouches[0], dx = t.clientX - tx[0], dy = t.clientY - tx[1]; tx = null; if (Math.abs(dx) > 50 && Math.abs(dy) < 40) turn(B.p + (dx < 0 ? 1 : -1)); }
  function onSize() { if (!root || !root.isConnected || innerWidth === tw) return; const n0 = tw <= 760 ? 9 : 18; tw = innerWidth; if (!J || U.t === 'learn') return; if (U.t === 'bind') { if (turnEnd) turnEnd(); B.p = Math.min(Math.floor(B.p * n0 / per()), pages() - 1); book(); } else { stop(); } }
  function onStore(ev) { if (!root || !root.isConnected || !J || (ev.key !== KEY && ev.key !== null)) return; readOwn(); paint(); }

  function start() {
    body.innerHTML = '<div class="zem">카드첩 불러오는 중…</div>';
    load().then(() => { if (!root) return; readOwn(); go(); openAt(); if (!SY && window.JamBookSync) { SY = window.JamBookSync('card', ['cd'], () => ({ cd: [...OWN] }), o => { OWN = new Set(o.cd.filter(i => C[i])); put(KEY, { v: 1, o: [...OWN].sort((a, b) => a - b) }); if (root) { if (U.t === 'learn') return; paint(); } }, note); note(); } if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (root && U.t === 'bind') { fit('.zpk .nm', mob() ? 8.5 : 10); fit('.zpk .wy b', 10); } }); },
      e => { if (body) body.innerHTML = `<div class="zem"><b>카드첩을 못 불러왔어요</b>${esc(e.message)}<button type="button" class="zre" data-retry>다시 시도</button></div>`; });
  }
  function mount(el, ctx) {
    C0 = ctx || {}; host = el; css(); readUi(); tw = innerWidth; B.c = 0; V.one = 0;
    host.innerHTML = `<div class="jtt"><div class="zhd"><div class="zsub" role="tablist" aria-label="카드첩">${TABS.map(([k, t]) => `<button type="button" role="tab" data-sub="${k}">${t}</button>`).join('')}<i class="zln" aria-hidden="true"></i></div><span class="znote"></span></div><div class="zb"></div></div>`;
    root = host.firstChild; body = root.lastChild; note(); if ('ResizeObserver' in window) { let w = 0; lnRO = new ResizeObserver(e => { const x = Math.round(e[0].contentRect.width); if (x !== w) { w = x; lnGo(false); } }); lnRO.observe(root.querySelector('.zsub')); }
    root.addEventListener('click', onClick); root.addEventListener('input', onInput); root.addEventListener('keydown', onKey); if (window.JamMapZoom) window.JamMapZoom.on(root); root.addEventListener('touchstart', onTs, { passive: true }); root.addEventListener('touchend', onTe, { passive: true });
    start();
  }
  function unmount() { if (lnRO) lnRO.disconnect(); lnRO = null; if (SY) SY.stop(); SY = null; if (turnEnd) turnEnd(); clearTimeout(qT); if (window.JamBookCardLearn) window.JamBookCardLearn.unmount(); root = body = null; }
  addEventListener('resize', onSize); addEventListener('storage', onStore);
  Object.assign(X, { esc, num, card, rico, josa, fit, mob, deckOwn, own: () => OWN, ui: () => U, saveUi, IMG, VER });

  /* ---------- 모양 ---------- */
  function css() {
    if (document.getElementById('jtt-css')) return; const st = document.createElement('style'); st.id = 'jtt-css'; st.textContent = `
.jtt{--cv:#24403d;--cv2:#1b312f;--cvt:#24403d;--pg:#e4e9e8;--pkb:#ffffff8c;--pkl:#c2cbc9;--wy:#26403d;--wys:#5f736f;--go:#c8892b;--ln:#dcd8e6;--pap:#fff;--rt:#dd4f26;--rtt:#c4431d;--dn:#8d87a3;--me:#2458c6;--met:#2458c6;--fo:#d0402f;--fot:#c23526;--pp:#eceff2;--ppl:#c3cad4;--cell:#f8f9fa;--grid:#cfd6de;font-size:15px;line-height:1.45;word-break:keep-all;color:var(--ink)}
.jtt *{box-sizing:border-box}
:where(.jtt) button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-align:inherit}
.jtt button:focus-visible,.jtt [role=button]:focus-visible{outline:2px solid #2f7fe4;outline-offset:2px}.jtt button:disabled{opacity:.4;cursor:default}
.jtt h2,.jtt h3,.jtt h4,.jtt p{margin:0}
.jtt .zhd{display:flex;align-items:center;justify-content:space-between;gap:12px 20px;flex-wrap:wrap;margin:4px 0 28px;border-bottom:1px solid var(--ln)}
.jtt .zsub{display:flex;gap:26px}.jtt .zsub button{height:44px;line-height:44px;padding-top:0;font-size:18px;color:var(--sub);white-space:nowrap;border-bottom:3px solid transparent;margin-bottom:-1px;transition:color .25s}.jtt .zsub button.on{color:var(--ink);font-weight:700}.jtt .zsub{position:relative}.jtt .zsub .zln{position:absolute;left:0;bottom:-1px;height:3px;width:0;background:var(--ink);pointer-events:none}.jtt .zsub .zln.mv{transition:transform .28s cubic-bezier(.3,.8,.3,1),width .28s cubic-bezier(.3,.8,.3,1)}@media(prefers-reduced-motion:reduce){.jtt .zsub .zln.mv{transition:none}}
.jtt .znote{font-size:13px;color:var(--sub);white-space:nowrap}.jtt .znote.bad{color:var(--fot);font-weight:700}
.jtt .zem{padding:60px 20px;text-align:center;color:var(--sub)}.jtt .zem b{display:block;color:var(--ink);font-size:17px;margin-bottom:6px}.jtt .zem .zre{display:block;margin:14px auto 0}
.jtt .zno{color:var(--sub)}
/* 카드: 그림(틀 + 그림) 위에 별 · 유형 · 숫자 — 크기는 --w, 글자는 카드 폭에 맞춰짐 */
.jtt .zc{--w:132px;position:relative;display:block;width:var(--w);aspect-ratio:156/192;border-radius:7%/5.7%;flex:none;user-select:none;container-type:inline-size;overflow:hidden}
.jtt .zc::before{content:"";position:absolute;inset:0;transition:opacity .45s}
.jtt .zc.s1::before{background:linear-gradient(#dfe3e6,#aeb6bd)}.jtt .zc.s2::before{background:linear-gradient(#d6e6d2,#93b294)}.jtt .zc.s3::before{background:linear-gradient(#d2e2f2,#86a8cb)}.jtt .zc.s4::before{background:linear-gradient(#e2d6ee,#a48bc2)}.jtt .zc.s5::before{background:linear-gradient(#fbecc0,#dcaa4c)}
.jtt .zc img{position:absolute;inset:0;width:100%;height:100%;display:block;transition:filter .5s,opacity .5s}
.jtt .zc .st,.jtt .zc .ty{position:absolute;left:9%;top:6%;font-style:normal;line-height:1;white-space:nowrap;transition:opacity .4s,color .4s}
.jtt .zc .st{font-size:8.2px;font-size:8.2cqw;letter-spacing:-.06em;color:#ffe9a8;text-shadow:0 0 2px #3a2400,0 1px 1px #3a2400,0 0 3px #3a2400}
.jtt .zc .ty{top:14%;left:9%;padding:1.5px 3px;border-radius:3px;background:#120e1ea6;font-size:9px;font-size:max(9px,7.8cqw);color:#fff;text-shadow:0 0 2px #000,0 0 3px #000,0 0 3px #000;font-weight:600}@container (max-width:64px){.jtt .zgot .ty,.jtt .dk .ty{display:none}}
.jtt .zc .nb{position:absolute;left:50%;bottom:5%;width:46%;aspect-ratio:46/36;transform:translateX(-50%);font-weight:700;font-size:15px;font-size:15cqw;line-height:1;color:#fff;background:radial-gradient(closest-side,rgba(18,14,30,.78) 62%,rgba(18,14,30,0));text-shadow:0 1px 2px #000;transition:opacity .4s}
.jtt .zc .nb u{position:absolute;text-decoration:none;transform:translate(-50%,-50%);font-variant-numeric:tabular-nums}
.jtt .zc .nb u:nth-child(1){left:50%;top:20%}.jtt .zc .nb u:nth-child(2){left:76%;top:51%}.jtt .zc .nb u:nth-child(3){left:50%;top:81%}.jtt .zc .nb u:nth-child(4){left:24%;top:51%}
.jtt .zic{width:28px;height:28px;border-radius:6px;display:block;flex:none;transition:filter .45s,opacity .45s}
.jtt .zri{width:24px;height:24px;flex:none;stroke:currentColor;fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}.jtt .zri .f{fill:currentColor;stroke:none}.jtt .zri .t{stroke-width:1.1}
.jtt .zsub .zln{height:29px;line-height:27px;padding:0 11px;box-sizing:border-box;border:1px solid var(--pkl);border-radius:7px;font-size:13px;font-weight:600;white-space:nowrap;color:var(--ink)}
.jtt .zq{height:36px;border:1px solid var(--ln);border-radius:8px;background:var(--pap);color:inherit;font:inherit;font-size:14px;padding:0 13px;min-width:0;width:290px;max-width:100%}
/* 모으기 */
.jtt .ztop{display:grid;grid-template-columns:auto minmax(0,1fr);gap:44px;align-items:end;margin-bottom:24px}
.jtt .zbig{font-size:84px;line-height:72px;font-weight:700;letter-spacing:-.05em;font-variant-numeric:tabular-nums;white-space:nowrap}.jtt .zbig small{font-size:26px;font-weight:400;letter-spacing:-.02em;color:var(--sub);margin-left:8px}
.jtt .zr{min-width:0}.jtt .znx{display:flex;justify-content:space-between;align-items:center;gap:20px;margin-bottom:22px}.jtt .znx p{font-size:17px}.jtt .znx p b{font-weight:700}
.jtt .zmt{display:flex;align-items:center;gap:12px;white-space:nowrap;color:var(--sub);font-size:13.5px}.jtt .zmt img{width:44px;height:44px;border-radius:9px}.jtt .zmt b{font-weight:600;display:block;font-size:15px;color:var(--ink)}.jtt .zmt u{text-decoration:none;color:var(--ink);font-variant-numeric:tabular-nums}
.jtt .zrl{position:relative;height:70px;margin-right:14px}
.jtt .zrl .ln,.jtt .zrl .fl{position:absolute;left:0;right:0;top:12px;height:4px;background:var(--ln);border-radius:4px}.jtt .zrl .fl{right:auto;background:var(--cvt);transition:width .6s cubic-bezier(.3,.7,.3,1)}
.jtt .zrl .me{position:absolute;top:5px;width:18px;height:18px;border-radius:50%;background:var(--cvt);border:4px solid var(--pap);box-shadow:0 0 0 2px var(--cvt);transform:translateX(-50%);transition:left .6s cubic-bezier(.3,.7,.3,1)}
.jtt .zrl .p{position:absolute;top:0;transform:translateX(-50%);text-align:center;font-size:12.5px;color:var(--sub);font-variant-numeric:tabular-nums}.jtt .zrl .p .zic,.jtt .zrl .p i{display:block;width:28px;height:28px;margin:0 auto 6px}.jtt .zrl .p .zic{filter:grayscale(1);opacity:.6;background:var(--pap);border-radius:8px}.jtt .zrl .p.ok .zic{filter:none;opacity:1}
.jtt .zrl .p i::after{content:"";display:block;width:10px;height:10px;border-radius:50%;background:var(--ln);position:relative;top:9px;left:9px}.jtt .zrl .p.ok i::after{background:var(--cvt)}
.jtt .zbar{display:flex;align-items:center;justify-content:space-between;gap:6px 16px;flex-wrap:wrap}
.jtt .zseg{display:flex;gap:18px}.jtt .zseg button{height:34px;line-height:33px;padding-top:1px;box-sizing:border-box;color:var(--sub);white-space:nowrap;border-bottom:2px solid transparent}.jtt .zseg button.on{color:var(--ink);font-weight:600;border-color:var(--cvt)}
.jtt .zfil{display:flex;align-items:center;gap:10px 22px;flex-wrap:wrap;margin:12px 0 14px}.jtt .zfil .zq{margin-left:auto}
.jtt .zchs{display:flex;gap:4px;flex-wrap:wrap}.jtt .zchs button{height:32px;line-height:32px;padding:0 11px;border-radius:7px;font-size:14px;white-space:nowrap;color:var(--sub);font-variant-numeric:tabular-nums}.jtt .zchs button[data-s]:not([data-s="0"]){padding-top:.5px}.jtt .zchs button:hover{background:var(--ln)}.jtt .zchs button.on{background:var(--cv);color:#fff;font-weight:600}
.jtt .zmain{display:grid;grid-template-columns:minmax(0,1fr) 316px;gap:42px;align-items:start}
.jtt .zbk{position:relative;background:var(--cv);border-radius:14px 14px 16px 16px;padding:16px 34px 18px 16px;box-shadow:inset 0 0 0 2px var(--cv2),inset 0 2px 0 3px #ffffff1c,0 18px 40px -18px #10201f88;scroll-margin-top:80px}
.jtt .zsp{position:relative;display:grid;grid-template-columns:minmax(0,1fr) 46px minmax(0,1fr);perspective:2400px;touch-action:pan-y}
.jtt .zpg{background:var(--pg);border-radius:6px;padding:12px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;min-width:0;box-shadow:0 1px 3px #0006;align-content:start}.jtt .zpg.l{border-radius:6px 2px 2px 6px}.jtt .zpg.r{border-radius:2px 6px 6px 2px}.jtt .zpg .zno{grid-column:1/-1;text-align:center;padding:120px 0;color:var(--wys)}
.jtt .zpg.cp{position:absolute;margin:0}.jtt .zpg.cv{z-index:2}.jtt .zlf{position:absolute;z-index:3;transform-style:preserve-3d;pointer-events:none;will-change:transform}.jtt .zpg.fc{backface-visibility:hidden;-webkit-backface-visibility:hidden}.jtt .zpg.fc.b{transform:rotateY(180deg)}.jtt .zpg.fc::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:linear-gradient(90deg,#0a1a1830,#0a1a1800 30%,#0a1a1800 70%,#0a1a1826)}
.jtt .zrg{position:relative;z-index:4;pointer-events:none;background:linear-gradient(90deg,#16292788,#2f524e,#16292788)}.jtt .zrg i{position:absolute;left:-13px;right:-13px;height:20px;border-radius:12px;border:4px solid #c9ced1;border-bottom-color:#8b9296;box-shadow:0 2px 2px #0005}.jtt .zrg i::before,.jtt .zrg i::after{content:"";position:absolute;top:2px;width:9px;height:9px;border-radius:50%;background:#1b312f}.jtt .zrg i::before{left:-9px}.jtt .zrg i::after{right:-9px}
.jtt .zpk{position:relative;background:var(--pkb);border-radius:5px;box-shadow:inset 0 0 0 1px var(--pkl);min-width:0;transition:box-shadow .2s}.jtt .zpk.no{visibility:hidden}.jtt .zpk.on{box-shadow:0 0 0 3px var(--go)}
.jtt .zpk::after{content:"";position:absolute;inset:0;border-radius:5px;background:linear-gradient(112deg,#fff0 38%,#ffffff59 46%,#fff0 53%);pointer-events:none}
.jtt .zop{display:block;width:100%;padding:7px 7px 5px;text-align:center;position:relative}.jtt .zop .zc{--w:100%}
.jtt .zop .nm{display:block;margin-top:5px;font-size:13px;line-height:18px;height:18px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;letter-spacing:-.02em;transition:color .4s}
.jtt .zop .nm i{font-style:normal}.jtt .zop .nm i[hidden]{display:none}.jtt .zop .wy{position:absolute;left:7px;right:7px;bottom:38px;font-size:12.5px;line-height:17px;color:var(--wys);opacity:0;transition:opacity .35s;pointer-events:none}.jtt .zop .wy b{display:block;font-weight:600;font-size:13.5px;color:var(--wy);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 2px}.jtt .zop .wy span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jtt .zpk .zc{box-shadow:inset 0 0 0 1.5px transparent}.jtt .zpk.off .zc{box-shadow:inset 0 0 0 1.5px #aab6b3}.jtt .zpk.off .zc::before{opacity:0}.jtt .zpk.off .zc img{filter:grayscale(1);opacity:.2}.jtt .zpk.off .zc .st{color:#8c9b98;text-shadow:none}.jtt .zpk.off .zc .ty,.jtt .zpk.off .zc .nb{opacity:0}.jtt .zpk.off .wy{opacity:1}.jtt .zpk.off .nm{color:var(--wys)}
.jtt .zck{position:absolute;right:1px;top:1px;width:36px;height:36px;display:flex;align-items:center;justify-content:center;z-index:2}.jtt .zck::before{content:"";position:absolute;width:23px;height:23px;border-radius:50%;background:var(--ok);border:2px solid #fff;box-shadow:0 1px 3px #0006;transition:background .3s,border-color .3s,box-shadow .3s}.jtt .zck svg{position:relative;width:13px;height:13px;fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.jtt .zck path{stroke-dasharray:12;stroke-dashoffset:0;transition:stroke-dashoffset .35s .08s}
.jtt .zpk.off .zck::before{background:#ffffffc8;border-color:#8fa09c;box-shadow:none}.jtt .zpk.off .zck path{stroke-dashoffset:12}.jtt .zpk.off .zck:hover::before{border-color:var(--ok)}
.jtt .zix{position:absolute;right:-22px;top:26px;display:flex;flex-direction:column;gap:3px;z-index:1}.jtt .zix button{width:52px;height:46px;border-radius:0 7px 7px 0;background:#cfd8d3;font-size:12.5px;line-height:16px;padding:0 2px 0 9px;text-align:center;font-variant-numeric:tabular-nums;color:#33504c;box-shadow:1px 2px 3px #0003;white-space:nowrap}.jtt .zix em{display:block;font-style:normal;font-size:11px;color:#566963}.jtt .zix button.on{background:#f3d38c;color:#3c2a05;width:58px}.jtt .zix button.on em{color:#6b4f14}
.jtt .ztn{display:flex;justify-content:space-between;align-items:center;color:#cfe0dc;font-size:14px;margin-top:12px;font-variant-numeric:tabular-nums}.jtt .ztn button{height:34px;line-height:34px;padding:0 16px;border-radius:6px;background:#ffffff1f;color:#fff;white-space:nowrap}.jtt .ztn button:not(:disabled):hover{background:#ffffff38}
.jtt .zsd{min-width:0;scroll-margin-top:80px}.jtt .zsd h3{margin:0 0 4px;font-size:22px;line-height:28px;font-weight:700;letter-spacing:-.02em}.jtt .zsd>p{margin:0 0 14px;color:var(--sub)}
.jtt .zall,.jtt .zow{display:block;width:100%;height:40px;line-height:38px;text-align:center;border-radius:8px;border:1px solid var(--cvt);color:var(--cvt);font-weight:600;font-size:14.5px;white-space:nowrap;margin-bottom:14px}.jtt .zow{height:44px;line-height:42px;font-size:15px;background:var(--cv);border-color:var(--cv);color:#fff;transition:background .3s,color .3s}.jtt .zow.y{background:none;border-color:var(--cvt);color:var(--cvt)}
.jtt .zwho{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;padding:12px 0;border-top:1px solid var(--ln);width:100%}.jtt .zwho .a{font-size:17px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jtt .zwho .b{grid-column:1;color:var(--sub);font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jtt .zwho .c{grid-row:1/3;grid-column:2;display:flex;gap:4px;align-items:center}.jtt .zwho .zic{width:38px;height:38px}.jtt .zwho:hover .a{text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px}
.jtt .zmp img{position:absolute;max-width:none;pointer-events:none}.jtt .zmp .hi{opacity:0;transition:opacity .3s}.jtt .zmp .hi.ok{opacity:1}.jtt .zmp i{scale:calc(1/var(--z,1))}.jtt .zmp{position:relative;height:300px;border-radius:8px;overflow:hidden;margin:0 0 10px;box-shadow:inset 0 0 0 1px #0002}.jtt .zmp i{position:absolute;width:18px;height:18px;margin:-9px;border-radius:50%;background:#d6452f;border:3px solid #fff;box-shadow:0 1px 4px #0008}
.jtt .zbck{color:var(--sub);font-size:14px;height:30px;margin-bottom:8px;white-space:nowrap;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px}
.jtt .zpic{display:flex;gap:18px;margin-bottom:16px}.jtt .zpic .zc{--w:136px}.jtt .zpic dl{margin:0;font-size:15px}.jtt .zpic dt{color:var(--sub);font-size:12.5px;margin-top:8px}.jtt .zpic dd{margin:0;white-space:nowrap}
.jtt .zhw{padding:10px 0;border-top:1px solid var(--ln);display:grid;grid-template-columns:58px minmax(0,1fr);gap:0 10px}.jtt .zhw i{font-style:normal;color:var(--sub);font-size:13px;line-height:22px;white-space:nowrap}.jtt .zhw b{font-weight:600}.jtt .zhw span{grid-column:2;color:var(--sub);font-size:13.5px}.jtt .zhw .zln{grid-column:2;justify-self:start;margin-top:7px}
.jtt .zlow{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:56px;margin-top:46px}.jtt .zlow h2,.jtt .zbot h3{font-size:24px;line-height:32px;font-weight:700;letter-spacing:-.02em;margin:0 0 4px}.jtt .zlow section>p{margin:0 0 16px;color:var(--sub)}
.jtt .zfan{display:flex;gap:10px}.jtt .zfan .zc{--w:108px;flex:0 1 108px}.jtt .zst{display:flex;align-items:center;gap:14px;padding:11px 0;border-top:1px solid var(--ln)}.jtt .zst b{font-size:26px;font-weight:300;color:var(--cvt);width:24px;flex:none}.jtt .zst strong{font-weight:600;font-size:16px;white-space:nowrap}.jtt .zst span{color:var(--sub);font-size:14px}
/* 한 바퀴 */
.jtt .zsay{display:flex;justify-content:space-between;align-items:flex-end;gap:16px 30px;flex-wrap:wrap}.jtt .zsay h2{font-size:46px;line-height:56px;font-weight:300;letter-spacing:-.045em}.jtt .zsay h2 b{font-weight:700;color:var(--rtt);font-variant-numeric:tabular-nums}
.jtt .zctl{display:flex;gap:12px 24px;align-items:center;color:var(--sub);flex-wrap:wrap}.jtt .zctl .g{display:flex;align-items:center;gap:4px}.jtt .zctl .g>span{margin-right:8px;white-space:nowrap}.jtt .zctl .g button{min-width:38px;height:34px;line-height:34px;padding:1px 8px 0;border-radius:6px;box-sizing:border-box;font-variant-numeric:tabular-nums;white-space:nowrap;text-align:center}.jtt .zctl .g button.on{background:var(--ink);color:var(--pap)}.jtt .zctl .g .st{padding:0 0 2px;line-height:28px;box-sizing:border-box;width:34px;min-width:34px;border:1px solid var(--ln);font-size:18px}.jtt .zctl b{min-width:38px;text-align:center;color:var(--ink);font-weight:600;font-size:17px;white-space:nowrap}
.jtt .zre{height:34px;line-height:32px;padding:0 13px;border:1px solid var(--ln);border-radius:6px;color:var(--ink);font-size:14px;font-weight:600;white-space:nowrap;background:var(--pap)}
.jtt .zline{position:relative;display:grid;margin:28px 0 28px;padding-top:4px}.jtt .zline[hidden]{display:none}.jtt .zline::before{content:"";position:absolute;left:calc(50%/var(--n));right:calc(50%/var(--n));top:42px;height:8px;background:var(--rt);border-radius:8px}
.jtt .so{position:relative;text-align:center;padding:0 4px;min-width:0}.jtt .so .c{display:block;height:28px;line-height:20px;color:var(--rtt);font-weight:600;white-space:nowrap}.jtt .so .o{display:block;width:28px;height:28px;margin:0 auto 9px;border-radius:50%;background:var(--pap);box-shadow:inset 0 0 0 5px var(--rt);position:relative;transition:box-shadow .3s,background .3s}.jtt .so.on .o{background:var(--rt);box-shadow:0 0 0 7px #dd4f2633}.jtt .so.dn .o{background:var(--pap);box-shadow:inset 0 0 0 5px #a9a3bc}.jtt .so.dn.on .o{box-shadow:inset 0 0 0 5px #a9a3bc,0 0 0 7px #dd4f2633}.jtt .so.dn .o::after{content:"";position:absolute;inset:0;background:var(--sub);-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M5.8 10.1 8.7 13 14.2 7' fill='none' stroke='%23000' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/22px 22px no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M5.8 10.1 8.7 13 14.2 7' fill='none' stroke='%23000' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/22px 22px no-repeat}
.jtt .so .z{display:block;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jtt .so.on .z{font-weight:700}.jtt .so.dn .z,.jtt .so.dn .c{color:var(--dn)}.jtt .so .r{display:block;font-size:12.5px;color:var(--sub);white-space:nowrap}
.jtt .zstop{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,1fr);background:var(--pap);border-radius:6px;box-shadow:0 1px 0 var(--ln),0 14px 34px -22px #2a1d4a66;overflow:hidden}.jtt .zstop[hidden]{display:none}
.jtt .zmap{position:relative;min-height:560px;background:#d9cda4;overflow:hidden}.jtt .zmap .bg{position:absolute;inset:0}.jtt .zmap .hi{opacity:0;transition:opacity .4s}.jtt .zmap .hi.ok{opacity:1}.jtt .zmap svg{position:absolute;inset:0;width:100%;height:100%}
.jtt .zmap .lb{position:absolute;transform:translate(-50%,16px);white-space:nowrap;font-size:14px;line-height:26px;height:26px;padding:0 10px;box-sizing:border-box;border-radius:4px;background:#221d3d;color:#fff;font-weight:600}.jtt .zmap .lb.up{transform:translate(-50%,-42px)}.jtt .zmap .lb.a{background:#fff;color:#1d5fa8}
.jtt .zmap .pn{position:absolute;width:26px;height:26px;margin:-13px;border-radius:50%;background:#dd4f26;border:4px solid #fff;box-shadow:0 2px 6px #0007;font-style:normal;font-size:12px;line-height:18px;font-weight:700;color:#fff;text-align:center;padding-top:1px;box-sizing:border-box}.jtt .zmap .lb[hidden]{display:none}.jtt .znp .no{display:inline-block;width:22px;height:22px;line-height:22px;margin-right:8px;border-radius:50%;background:#dd4f26;color:#fff;font-style:normal;font-size:12.5px;font-weight:700;letter-spacing:0;text-align:center;vertical-align:2px}.jtt .zmap .pa{position:absolute;width:22px;height:22px;margin:-11px;background:#2f8fe6;border:3px solid #fff;transform:rotate(45deg);border-radius:4px;box-shadow:0 1px 5px #0007}
.jtt .zmap .tt{position:absolute;left:22px;top:18px;font-size:30px;line-height:38px;font-weight:700;letter-spacing:-.03em;color:#2a2110;text-shadow:0 0 8px #f3e8c4,0 0 8px #f3e8c4,0 0 14px #f3e8c4;white-space:nowrap}.jtt .zmap .tt span{display:block;font-size:15px;line-height:22px;font-weight:600;letter-spacing:-.01em}.jtt .zmap .nt{position:absolute;left:22px;bottom:14px;font-size:13px;font-weight:600;color:#2a2110;text-shadow:0 0 6px #f3e8c4,0 0 6px #f3e8c4,0 0 6px #f3e8c4;white-space:nowrap}
.jtt .ppl{padding:8px 34px 24px;display:flex;flex-direction:column;min-width:0}.jtt .znp{padding:20px 0;border-bottom:1px solid var(--ln)}.jtt .znp .h{display:flex;justify-content:space-between;align-items:baseline;gap:12px}.jtt .znp .h strong{font-size:23px;line-height:30px;font-weight:700;letter-spacing:-.02em;white-space:nowrap}.jtt .znp .h span{color:var(--sub);font-size:14px;white-space:nowrap}.jtt .znp .q{color:var(--rtt);font-size:13.5px;margin-top:2px}
.jtt .zrs{display:flex;gap:6px 18px;margin:10px 0 14px;flex-wrap:wrap}.jtt .zrs span{display:flex;align-items:center;gap:7px;font-size:14.5px;white-space:nowrap}.jtt .zrs .rr{color:var(--sub)}
.jtt .znp .cs{display:flex;gap:10px;flex-wrap:wrap}.jtt .zgot{text-align:center;font-size:12.5px;line-height:18px;width:92px}.jtt .zgot .zc{--w:100%;margin-bottom:5px}.jtt .zgot em{font-style:normal;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.02em;background:linear-gradient(currentColor,currentColor) no-repeat left 0 top 56%/0% 1.5px;transition:background-size .35s ease,color .35s ease}
.jtt .zgot .zc{transition:opacity .45s,filter .45s}.jtt .zgot.y .zc{opacity:.34;filter:grayscale(1)}.jtt .zgot.y em{color:var(--dn);background-size:100% 1.5px}
.jtt .znp .cw{display:flex;align-items:flex-end;justify-content:space-between;gap:10px 14px;flex-wrap:wrap}.jtt .znp .wr{display:flex;align-items:center;gap:10px;margin-left:auto;color:var(--sub);font-size:13.5px;white-space:nowrap}.jtt .znp .wr b{font-size:17px;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums}
.jtt .one .zgot{width:108px;font-size:13.5px}.jtt .one .zmap{min-height:480px}.jtt .sm .znp{padding:13px 0}.jtt .sm .zgot{width:84px;font-size:12px}.jtt .sm .zrs{margin:4px 0 8px}.jtt .sm .znp .h strong{font-size:19px;line-height:25px}
.jtt .zhint{margin-top:auto;padding:14px 0 10px;color:var(--sub);font-size:13.5px}.jtt .zgo{height:50px;line-height:50px;border-radius:5px;background:#c9441c;color:#fff;font-size:16px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:100%;text-align:center;padding:.5px 10px 0;box-sizing:border-box}.jtt .zgo.b{margin-top:auto;background:none;border:1.5px solid var(--ink);color:var(--ink);line-height:47px}
.jtt .zbot{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.12fr);gap:64px;margin-top:48px}.jtt .zbot section>p{margin:0 0 18px;color:var(--sub);font-size:14.5px}.jtt .zrh{display:flex;align-items:center;justify-content:space-between;gap:8px 16px;flex-wrap:wrap}.jtt .zrh h3{white-space:nowrap}
.jtt .zbag{display:flex;gap:10px}.jtt .zbag div{flex:0 1 108px;min-width:0;text-align:center;font-size:13px}.jtt .zbag .zc{--w:100%;margin-bottom:6px;transition:opacity .45s}.jtt .zbag em,.jtt .zbag .w{font-style:normal;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.03em}.jtt .zbag .no .zc{opacity:.45}.jtt .zbag .w{font-size:12.5px;color:var(--sub)}.jtt .zbag .no .w{color:var(--rtt)}
.jtt .rk{display:grid;grid-template-columns:172px auto minmax(0,1fr);gap:0 16px;align-items:center;padding:8px 0;border-top:1px solid var(--ln);width:100%}.jtt .rk strong{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jtt .rk:hover strong{text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px}.jtt .rk .is{display:flex;gap:4px;min-width:148px}.jtt .rk .zic{width:34px;height:34px}.jtt .rk .zic:not(.y){filter:grayscale(1);opacity:.55}.jtt .rk .w{color:var(--sub);font-size:13.5px;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jtt .rk .w i{font-style:normal}.jtt .rk .w s{text-decoration:none}
.jtt .zmore{display:block;width:100%;height:42px;line-height:40px;border:1px solid var(--ln);border-radius:6px;text-align:center;font-weight:600;margin-top:12px;background:var(--pap);white-space:nowrap}.jtt .zft{margin-top:36px;color:var(--sub);font-size:13.5px}
@media(max-width:1180px){.jtt .zmain{grid-template-columns:minmax(0,1fr);gap:26px;padding-right:22px}.jtt .zstop,.jtt .zbot{grid-template-columns:minmax(0,1fr)}.jtt .zmap,.jtt .one .zmap{min-height:380px}.jtt .zbot{gap:36px}.jtt .zlow{gap:34px;grid-template-columns:minmax(0,1fr)}.jtt .zlw{overflow-x:auto;scrollbar-width:none}.jtt .zline{min-width:calc(var(--n)*112px)}}
@media(max-width:760px){.jtt .zhd{margin-bottom:20px;border:0;gap:6px}.jtt .zsub{gap:22px;width:100%;border-bottom:1px solid var(--ln)}.jtt .zsub button{font-size:17px;height:42px;line-height:42px}
.jtt .ztop{grid-template-columns:minmax(0,1fr);gap:16px}.jtt .zbig{font-size:60px;line-height:56px}.jtt .znx{flex-direction:column;align-items:flex-start;gap:12px;margin-bottom:16px}.jtt .znx p{font-size:15px}.jtt .zrw{overflow-x:auto;margin:0 -16px;padding:4px 24px 0;scrollbar-width:none}.jtt .zrl{width:900px}
.jtt .zseg{gap:15px}.jtt .zfil{gap:8px;margin:10px 0 12px}.jtt .zchs{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0 -16px;padding:0 16px;max-width:none;width:calc(100% + 32px)}.jtt .zchs button{flex:none;padding:0 10px}.jtt .zq{width:100%;font-size:16px;height:40px}
.jtt .zmain{padding:0;gap:22px}.jtt .zbk{padding:10px 10px 12px;margin:0 -8px}.jtt .zsp{grid-template-columns:minmax(0,1fr);perspective:1400px}.jtt .zpg.r,.jtt .zrg{display:none}.jtt .zpg.l{border-radius:6px}.jtt .zpg{padding:7px;gap:6px}.jtt .zop{padding:5px 5px 4px}.jtt .zop .nm{font-size:12px}.jtt .zop .wy{left:4px;right:4px;font-size:11px;line-height:15px;bottom:30px}.jtt .zop .wy b{font-size:12px}
.jtt .zix{position:static;flex-direction:row;overflow-x:auto;margin:0 0 9px;scrollbar-width:none}.jtt .zix button,.jtt .zix button.on{width:auto;padding:0 10px;border-radius:7px 7px 0 0;flex:none;height:42px}.jtt .ztn button{height:40px;line-height:40px;padding:0 22px}
.jtt .zfan{gap:5px}.jtt .zst{flex-wrap:wrap;gap:2px 12px}.jtt .zst span{flex-basis:100%;padding-left:36px}.jtt .zlow{margin-top:34px}
.jtt .zsay h2{font-size:30px;line-height:40px}.jtt .zctl{gap:10px;width:100%}.jtt .zctl .g{width:100%}.jtt .zctl .g button{min-width:36px;padding:1px 5px 0}@media(min-resolution:1.9dppx){.jtt .zctl .g button{padding-top:0}}.jtt .zctl .g>span{width:52px;margin:0}.jtt .zctl .g .st{width:38px;min-width:38px}.jtt .zctl [data-z=kk]{width:auto}.jtt .zre{margin-left:auto}
.jtt .zlw{margin:0 -16px;padding:0 6px}.jtt .zline{min-width:0;width:calc(var(--n)*108px);margin:18px 0}.jtt .so .z{font-size:14px}.jtt .zstop{margin:0 -16px;border-radius:0}.jtt .zmap,.jtt .one .zmap{min-height:280px}.jtt .zmap .nt{left:auto;right:14px;bottom:8px;font-size:12px}.jtt .zmap .tt{left:16px;top:12px;font-size:23px;line-height:30px}.jtt .ppl{padding:4px 16px 18px}.jtt .znp .cs{gap:7px}.jtt .zgot,.jtt .one .zgot,.jtt .sm .zgot{width:104px;font-size:12px}
.jtt .zbot{margin-top:34px}.jtt .zbag{gap:5px}.jtt .zbag div{font-size:12px}.jtt .zbag .w{font-size:12px}.jtt .rk{grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;padding:10px 0}.jtt .rk .is{min-width:0;grid-row:1/3;grid-column:2}.jtt .rk .w{grid-column:1;grid-row:2;text-align:left;font-size:12.5px}.jtt .rk .w s{display:none}}
@media(prefers-reduced-motion:reduce){.jtt *,.jtt *::before,.jtt *::after{transition:none!important;animation:none!important}}
@media(prefers-color-scheme:dark){.jtt{--cv:#2a4a46;--cv2:#16292788;--cvt:#8cc7bc;--pg:#26302f;--pkb:#ffffff0d;--pkl:#ffffff24;--wy:#dbe8e5;--wys:#9fb3ae;--go:#e0a548;--ln:#34313f;--pap:#1f1d28;--rt:#e2623b;--rtt:#ff9672;--dn:#857f97;--me:#3b6fe0;--met:#8fb2ff;--fot:#ff8f80;--pp:#20232c;--ppl:#383d4a;--cell:#2b303b;--grid:#3a404d}.jtt .zpk.off .zc{box-shadow:inset 0 0 0 1.5px #ffffff30}.jtt .zpk.off .zc img{opacity:.26}.jtt .zpk::after{background:linear-gradient(112deg,#fff0 38%,#ffffff12 46%,#fff0 53%)}.jtt .zpk.off .zck::before{background:#1f2927;border-color:#7f928e}.jtt .zbk{box-shadow:inset 0 0 0 2px #1b312f,0 18px 40px -18px #000}.jtt .zix button{background:#3b4b48;color:#dbe8e5}.jtt .zix em{color:#a9bbb7}.jtt .zst b{font-weight:400}.jtt .zmap .bg{filter:brightness(.86)}}
@media(max-width:350px){.jtt .zctl .g button{min-width:31px;padding:1px 3px 0}.jtt .zctl .g>span{width:46px}}
`; document.head.appendChild(st);
  }
  window.JamBookCard = { mount, unmount };
})();
