/* book-card-learn.js — 카드첩 「배우기」: 규칙 연습판 + 연습 대결 (그 탭을 열 때만 받음 · book-card.js 가 부름)
 *   앞부분 = 규칙 판정 (tools/card 의 시험 · 문제 만들기 · 모의 대결도 이 파일의 판정을 그대로 씀) · 뒷부분 = 화면
 *   문제: data/card/lessons.json (tools/card/lessons.js 가 답이 딱 한 곳인지 확인하고 만듦)
 *
 * 규칙 판정
 * 카드 = { n:[위,오른,아래,왼] (A=10), t: 유형 번호 0~4, id }
 * 규칙 = 게임 데이터 번호의 묶음(Set): 4 동수 · 5 연장전 · 6 합산 · 8 순서대로 · 9 무작위 순서 · 10 역전 · 11 에이스 약화 · 12 유형 강화 · 13 유형 약화
 * (1 무작위 규칙 · 2/3 공개 · 7 무작위 패 · 14 카드 교환 · 15 카드 선발 은 대결 전에 정해지는 것이라 판정에는 안 들어감)
 * 판 칸 번호: 0 1 2 / 3 4 5 / 6 7 8 · 주인 1 = 나 · 2 = 상대 */
(function (root) {
  'use strict';
  const NB = [[-1, 1, 3, -1], [-1, 2, 4, 0], [-1, -1, 5, 1], [0, 4, 6, -1], [1, 5, 7, 3], [2, -1, 8, 4], [3, 7, -1, -1], [4, 8, -1, 6], [5, -1, -1, 7]]; // 위 오른 아래 왼
  const OP = [2, 3, 0, 1];
  const fresh = rules => ({ b: Array(9).fill(null), tm: [0, 0, 0, 0, 0], r: rules instanceof Set ? rules : new Set(rules || []) });
  const copy = s => ({ b: s.b.map(c => c && { c: c.c, o: c.o }), tm: s.tm.slice(), r: s.r });
  // 유형 강화/약화까지 더한 숫자 (1 ~ 10)
  function val(s, c, d) { const v = c.n[d] + (c.t ? s.tm[c.t] : 0); return v > 10 ? 10 : v < 1 ? 1 : v; }
  // a 가 b 를 지배하는가
  function beats(r, a, b) {
    const rev = r.has(10);
    if (r.has(11)) { if (!rev && a === 1 && b === 10) return true; if (rev && a === 10 && b === 1) return true; }
    return rev ? a < b : a > b;
  }
  // 놓기: s 를 바꾸고 뒤집힌 목록을 돌려줌 [{p, k:'basic'|'same'|'plus'|'combo', w: 연쇄 순번}]
  function place(s, p, card, own) {
    if (s.b[p]) throw new Error('이미 카드가 있는 칸');
    s.b[p] = { c: card, o: own }; const out = [], q = [];
    const near = [];
    for (let d = 0; d < 4; d++) { const n = NB[p][d]; if (n >= 0 && s.b[n]) near.push([d, n, val(s, card, d), val(s, s.b[n].c, OP[d])]); }
    const take = (n, k, w) => { if (s.b[n].o === own) return; s.b[n].o = own; out.push({ p: n, k, w }); if (k !== 'basic') q.push([n, w]); };
    const same = new Set(), plus = new Set();
    if (s.r.has(4)) { const m = near.filter(x => x[2] === x[3]); if (m.length >= 2) m.forEach(x => same.add(x[1])); }
    if (s.r.has(6)) near.forEach(x => { if (near.some(y => y !== x && x[2] + x[3] === y[2] + y[3])) plus.add(x[1]); });
    near.forEach(x => { if (same.has(x[1])) take(x[1], 'same', 0); else if (plus.has(x[1])) take(x[1], 'plus', 0); });
    near.forEach(x => { if (s.b[x[1]].o !== own && beats(s.r, x[2], x[3])) take(x[1], 'basic', 0); });
    while (q.length) { // 연쇄: 동수 · 합산으로 뒤집힌 카드가 다시 놓인 것처럼 옆을 잡음 (숫자 비교만)
      const [a, w] = q.shift();
      for (let d = 0; d < 4; d++) { const n = NB[a][d]; if (n >= 0 && s.b[n] && s.b[n].o !== own && beats(s.r, val(s, s.b[a].c, d), val(s, s.b[n].c, OP[d]))) take(n, 'combo', w + 1); }
    }
    if (card.t) { if (s.r.has(12)) s.tm[card.t]++; if (s.r.has(13)) s.tm[card.t]--; }
    return out;
  }
  // 점수: 판 위 + 손에 남은 카드 (모두 10장)
  function score(s, h1, h2) { let a = h1.length, b = h2.length; s.b.forEach(c => { if (c) c.o === 1 ? a++ : b++; }); return [a, b]; }
  const empt = s => { const o = []; for (let i = 0; i < 9; i++) if (!s.b[i]) o.push(i); return o; };
  // 낼 수 있는 카드 번호 (순서대로 = 맨 앞 하나 · 무작위 순서 = 정해 준 하나)
  function legal(s, hand, forced) { if (s.r.has(8)) return [0]; if (s.r.has(9) && forced != null) return [forced]; return hand.map((_, i) => i); }
  // 내 카드가 다음 수에 뒤집힐 위험 (상대 손을 모를 때 = 드러난 면의 약함)
  function risk(s, own) {
    let v = 0; const rev = s.r.has(10);
    for (let p = 0; p < 9; p++) { const c = s.b[p]; if (!c) continue; for (let d = 0; d < 4; d++) { const n = NB[p][d]; if (n >= 0 && !s.b[n]) { const x = val(s, c.c, d), weak = rev ? x / 10 : (10 - x) / 10; v += (c.o === own ? 1 : -1) * weak; } } }
    return v;
  }
  // 상대 고르기: lv 0 아무거나 · 1 지금 많이 뒤집기 · 2 뒤집기 + 약한 면 숨기기 + 상대 다음 수 (손이 보일 때)
  function pick(s, own, me, foe, lv, rnd, forced) {
    const E = empt(s), L = legal(s, me, forced); let best = null, bv = -1e9;
    if (lv === 0) return { i: L[Math.floor(rnd() * L.length)], p: E[Math.floor(rnd() * E.length)] };
    for (const i of L) for (const p of E) {
      const t = copy(s), g = place(t, p, me[i], own).length;
      let v = g * 1 + rnd() * 1e-3;
      if (lv >= 2) {
        v -= .35 * risk(t, own);
        if (foe && foe.length && E.length > 1) { let w = 0; const E2 = empt(t); for (const fc of (s.r.has(8) ? foe.slice(0, 1) : foe)) for (const q of E2) { const u = copy(t); const k = place(u, q, fc, 3 - own).length; if (k > w) w = k; } v -= .9 * w; }
      }
      if (v > bv) { bv = v; best = { i, p }; }
    }
    return best;
  }
  // 한 판 끝까지 (모의 대결용)
  function play(h1, h2, rules, first, lv1, lv2, rnd, open) {
    let R = new Set(rules), a = h1.slice(), b = h2.slice();
    for (let g = 0; g < 5; g++) {
      const s = fresh(R); let t = first;
      for (let k = 0; k < 9; k++) {
        const me = t === 1 ? a : b, foe = t === 1 ? b : a, f = R.has(9) ? Math.floor(rnd() * me.length) : null;
        const m = pick(s, t, me, t === 1 ? (open ? foe : null) : foe, t === 1 ? lv1 : lv2, rnd, f);
        place(s, m.p, me[m.i], t); me.splice(m.i, 1); t = 3 - t;
      }
      const [x, y] = score(s, a, b);
      if (x !== y || !R.has(5)) return x > y ? 1 : x < y ? -1 : 0;
      const na = a.slice(), nb = b.slice(); s.b.forEach(c => (c.o === 1 ? na : nb).push(c.c)); a = na; b = nb; first = t; // 연장전: 지배한 카드로 다시
    }
    return 0;
  }
  // 덱 제한: 5성 1장 · 4성 이상 2장 · 같은 카드 2장 안 됨 · 5장
  function deckOk(stars, ids) {
    if (stars.length !== 5) return '5장이 필요해요'; if (ids && new Set(ids).size !== ids.length) return '같은 카드는 한 장만 넣을 수 있어요';
    if (stars.filter(x => x === 5).length > 1) return '★5 카드는 1장까지예요'; if (stars.filter(x => x >= 4).length > 2) return '★4 이상은 2장까지예요'; return '';
  }
  const X = { NB, OP, fresh, copy, val, beats, place, score, empt, legal, pick, play, deckOk };
  if (typeof module !== 'undefined' && module.exports) module.exports = X; else root.TTEngine = X;
})(typeof window !== 'undefined' ? window : globalThis);

(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  const T = window.TTEngine; let X = null, el = null, LS = null, LP = null, N, C, esc, tm = 0;
  const NM = { base: '기본', chain: '이어서 뒤집기' }, DN = ['첫날 덱', '레벨 50 덱', '레벨 60 덱', '레벨 100 덱'], DH = ['선행 퀘스트가 없는 상대에게서 모두 나와요', '★5 한 장을 넣는 첫 덱이에요', '레벨 60까지 만나는 상대와 MGP 교환', '임무 · 업적 카드 없이 짠 덱이에요'];
  // 규칙 번호: r숫자 = 시작 전 규칙 · 나머지 = 판 위 규칙(문제)
  const G = [['판에서 쓰는 규칙', ['base', 'same', 'plus', 'chain', 'rev', 'ace', 'up', 'down', 'order', 'chaos', 'r5']], ['시작 전에 정하는 규칙', ['r2', 'r3', 'r7', 'r14', 'r15', 'r1']]], ALL = G.flatMap(g => g[1]);
  const S = { k: 'base', s: null, h: [], sel: 0, res: null, n: 2293762, d: 0, g: null, hint: null, P: null, pre: null };
  const rnd = Math.random, ri = k => Math.floor(rnd() * k), shuf = a => { a = a.slice(); for (let i = a.length; i > 1;) { const j = ri(i--); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const $ = q => el.querySelector(q), CC = i => ({ id: i, n: C[i].n, t: C[i].t }), pre = k => /^r\d/.test(k), les = () => LS.find(l => l.k === S.k), rid = k => pre(k) ? +k.slice(1) : (LS.find(l => l.k === k) || {}).rule, nm = k => NM[k] || X.RN[rid(k)];
  const BI = '<svg class="zri" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="1.6"/><path d="M12 7v3M12 14v3M7.5 12h3M13.5 12h3"/></svg>', CI = '<svg class="zri" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="8" width="5" height="8" rx="1"/><rect x="9.5" y="8" width="5" height="8" rx="1"/><rect x="17" y="8" width="5" height="8" rx="1"/><path d="M4.5 5.5h15l-2-2M4.5 18.5h15l-2 2"/></svg>', GI = '<svg class="zri" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="1"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/></svg>';
  const deck = q => X.J.decks[q].ids.slice(), foeD = n => { const f = n.fix.slice(), v = shuf(n.va); while (f.length < 5 && v.length) f.push(v.pop()); return f; };
  const okS = () => new Set(X.ui().ok), learned = k => { const u = X.ui(); if (!u.ok.includes(k)) { u.ok.push(k); X.saveUi(); } };

  const own = (i, o, x = '', at = '') => { const c = C[i], m = c.t && S.s && !pre(S.k) ? S.s.tm[c.t] : 0; return `<span class="own o${o} ${x}" ${at}>${X.card(c)}${m ? `<em class="pm">${m > 0 ? '+' : '−'}${Math.abs(m)}</em>` : ''}</span>`; };
  const hand = (i, q, x) => own(i, 1, x, `role="button" tabindex="0" data-h="${q}" aria-label="${esc(C[i].nm)}" ${/\bno\b/.test(x) ? 'aria-disabled="true"' : ''}`);
  function menu() {
    const ok = okS(), L = $('.L'), x = L.scrollLeft;
    L.innerHTML = G.map(([t, a]) => `<h4>${t}</h4>` + a.map(k => `<button type="button" class="${S.k === k ? 'on' : ''} ${ok.has(k) ? 'ok' : ''}" data-k="${k}">${k === 'base' ? BI : k === 'chain' ? CI : X.rico(rid(k))}${esc(nm(k))}</button>`).join('')).join('') + `<h4>다 배웠다면</h4><button type="button" class="${S.k === 'play' ? 'on' : ''}" data-k="play">${GI}연습 대결</button>`; L.scrollLeft = x;
  }

  /* ── 규칙 문제 ── */
  function load() {
    clearTimeout(tm); S.res = null; S.sel = 0; S.g = null; S.s = null; const l = les();
    if (l) { S.s = T.fresh(l.r); l.b.forEach(([p, c, o]) => { S.s.b[p] = { c: CC(c), o }; }); if (l.tm) S.s.tm = l.tm.slice(); S.h = l.hand.slice(); S.sel = l.force != null ? l.force : 0; } else if (S.k === 'play') start(); else pre0();
    draw();
  }
  // 두 카드가 맞닿은 곳의 계산을 이음매 위에 얹기
  function eqs(s, p, fl) {
    return fl.map(f => {
      const from = f.k === 'combo' ? T.NB[f.p].find(q => q >= 0 && s.b[q] && fl.some(g => g.p === q && g.k !== 'basic' && g.w < f.w)) : p; if (from == null) return '';
      const d = T.NB[from].indexOf(f.p), a = T.val(S.pre, s.b[from].c, d), b = T.val(S.pre, s.b[f.p].c, T.OP[d]), A = v => v === 10 ? 'A' : v, sy = f.k === 'same' ? '=' : f.k === 'plus' ? '+' : a > b ? '>' : '<', c = q => [(q % 3 + .5) / 3 * 100, (Math.floor(q / 3) + .5) / 3 * 100], m = c(from), n = c(f.p);
      return `<span class="eq" style="left:${(m[0] + n[0]) / 2}%;top:${(m[1] + n[1]) / 2}%"><i>${A(a)}</i> ${sy} <em>${A(b)}</em>${f.k === 'plus' ? ' = ' + (a + b) : ''}</span>`;
    }).join('');
  }
  const board = (can, hint) => { const s = S.s; return `<div class="bdg">${s.b.map((c, p) => c ? own(c.c.id, c.o, S.res && S.res.fl.some(f => f.p === p) ? 'fl' : S.res && S.res.p === p ? 'nw' : '') : `<button type="button" class="cl ${can ? 'can' : ''} ${hint === p ? 'hint' : ''}" data-p="${p}" ${can ? '' : 'disabled'} aria-label="${Math.floor(p / 3) + 1}줄 ${p % 3 + 1}칸에 놓기"></button>`).join('')}${S.res ? eqs(s, S.res.p, S.res.fl) : ''}</div>`; };
  function draw() {
    if (!el) return; menu(); if (S.k === 'play') return play(); const l = les(); if (!l) return prep(); const r = S.res;
    $('.M').innerHTML = `<h2>${esc(nm(S.k))}</h2><p class="why">${esc(l.why)}</p>${r ? '' : `<p class="ask">${esc(l.ask)}</p>`}<div class="tbl">${board(!r, S.hint)}</div><div class="hand l">${S.h.map((i, q) => hand(i, q, (q === S.sel && !r ? 'sel ' : '') + (l.force != null && q !== l.force ? 'no' : ''))).join('')}</div>`;
    const nx = ALL[ALL.indexOf(S.k) + 1], ti = l.tm ? l.tm.findIndex(x => x) : 0, tv = l.tm ? l.tm[ti] : 0;
    $('.R').innerHTML = (r ? (r.ok ? `<h3 class="yes">맞아요!</h3><p>${txt(r)}</p><button type="button" class="bt" data-k="${nx}">다음 규칙 · ${esc(nm(nx))}</button><button type="button" class="bt g" data-re>다시 해 보기</button>` : `<h3 class="non">${r.fl.length ? '한 장만 뒤집었어요' : '아직 뒤집지 못했어요'}</h3><p>다른 카드나 다른 칸을 골라 보세요.</p><button type="button" class="bt" data-re>다시 놓기</button><button type="button" class="bt g" data-hint>자리 알려 주기</button>`)
      : `<h3>이렇게 해요</h3><div class="st"><b>1</b><span>아래에서 낼 카드를 골라요.</span></div><div class="st"><b>2</b><span>빈칸을 눌러 카드를 놓아요.</span></div><div class="st"><b>3</b><span>파란 테두리로 바뀐 카드가 내 카드예요.</span></div>${l.tm ? `<div class="st"><b>${tv > 0 ? '+' : '−'}</b><span>지금 판에서 ${esc(X.J.types[ti])} 카드는 숫자가 모두 ${Math.abs(tv)} ${tv > 0 ? '올라' : '내려가'} 있어요.</span></div>` : ''}<button type="button" class="bt g" data-hint>자리 알려 주기</button>`) + (l.rule ? who(l.rule) : '');
  }
  function who(r) { const a = Object.values(N).filter(n => n.ru.includes(r)).sort((a, b) => a.lv - b.lv || a.fee - b.fee); return a.length ? `<div class="wh"><h4>이 규칙을 쓰는 상대 ${a.length}명</h4>${a.slice(0, X.mob() ? 3 : 5).map(n => `<button type="button" data-vs="${n.id}"><b>${esc(n.nm)}</b><span>${esc(n.z)}</span></button>`).join('')}</div>` : ''; }
  function txt(r) { const n = k => r.fl.filter(x => x.k === k).length, [b, s, p, c] = ['basic', 'same', 'plus', 'combo'].map(n); return [s && `같은 숫자로 ${s}장`, p && `같은 합으로 ${p}장`, b && `숫자 비교로 ${b}장`, c && `이어서 ${c}장`].filter(Boolean).join(', ') + '을 뒤집었어요.'; }
  function putAt(p) {
    if (S.g) return mine(p); const l = les(); if (!l || S.res || S.s.b[p]) return; const c = CC(S.h[S.sel]); S.pre = T.copy(S.s);
    const fl = T.place(S.s, p, c, 1), good = S.sel === l.ans[0] && p === l.ans[1]; S.h.splice(S.sel, 1); S.res = { p, fl, ok: good }; S.hint = null; if (good) learned(S.k); draw();
  }

  /* ── 시작 전 규칙 ── */
  function pre0() { S.P = { me: deck(0), fo: foeD(N[2293803] || N[2293762]), step: 0, got: [], off: null }; }
  const PRE = { 2: ['상대 카드 5장이 모두 보여요. 다음 수를 미리 읽을 수 있어요.', ''], 3: ['서로 카드 3장만 보여요. 어느 3장이 보일지는 무작위예요.', '3장 다시 뽑기'], 7: ['짜 둔 덱을 쓰지 못하고, 내가 가진 모든 카드에서 5장이 무작위로 나와요.', '5장 다시 뽑기'], 14: ['시작하기 전에 서로 카드 1장씩을 무작위로 주고받아요.', '한 장 바꿔 보기'], 15: ['내 덱 대신, 3가지 가운데 하나를 고르는 일을 세 번 해서 덱을 만들어요. 한 번에 몇 장씩 묶이는지는 확인하지 못해 여기서는 한 장씩 보여 줘요.', ''], 1: ['이번 판의 규칙이 무작위로 정해져요.', '규칙 뽑기'], 5: ['비기면 끝나지 않고, 끝났을 때 자기 색이던 카드로 덱을 만들어 다시 겨뤄요.', ''] };
  const TIP = { 2: '상대의 가장 센 카드가 놓일 자리를 미리 막아 보세요.', 3: '가려진 2장이 더 셀 수 있으니 약한 면은 벽 쪽으로 숨겨 두세요.', 7: '★1 카드도 섞여 나와요. 센 카드를 많이 모을수록 유리해요.', 14: '아끼는 카드가 상대에게 갈 수 있어요. 빼앗기는 것은 아니고 그 판에서만 바뀌어요.', 15: '카드를 많이 모으지 않았어도 똑같은 조건으로 겨룰 수 있어요.', 1: '어떤 규칙이 나와도 버티는, 네 면이 고른 덱이 편해요.', 5: '비길 것 같으면 센 카드를 내 색으로 남겨 두세요.' };
  function prep() {
    const r = rid(S.k), P = S.P, D = PRE[r]; let h = ''; if (r !== 15 || P.step === 3) learned(S.k);
    const fo = (a, op, x) => `<div class="hand f">${a.map((i, q) => op.includes(q) ? own(i, 2, x === q ? 'fl' : '') : '<span class="bk"></span>').join('')}</div>`, me = (a, x) => `<div class="hand">${a.map((i, q) => own(i, 1, x === q ? 'fl' : '')).join('')}</div>`, cap = t => `<p class="cap">${t}</p>`;
    if (r === 2) h = cap('상대') + fo(P.fo, [0, 1, 2, 3, 4]) + cap('나') + me(P.me);
    else if (r === 3) h = cap('상대') + fo(P.fo, P.op3 || (P.op3 = shuf([0, 1, 2, 3, 4]).slice(0, 3))) + cap('나') + me(P.me);
    else if (r === 7) { const o = [...X.own()], few = o.length < 5; h = cap(few ? '★1 · ★2 카드로 보여 줘요 (카드 5장을 체크하면 내 카드로 바뀌어요)' : `가진 카드 ${o.length}장 가운데`) + me(P.rd || (P.rd = shuf(few ? X.LIST.filter(c => c.s < 3).map(c => c.id) : o).slice(0, 5))); }
    else if (r === 14) h = cap('상대') + fo(P.fo, P.sw ? [P.sw[1]] : [], P.sw ? P.sw[1] : -1) + cap('나') + me(P.me, P.sw ? P.sw[0] : -1);
    else if (r === 15) { if (P.step < 3 && !P.off) P.off = shuf(X.LIST.filter(c => [[1, 2], [3], [4, 5]][P.step].includes(c.s))).slice(0, 3).map(c => c.id); h = (P.step < 3 ? cap(`카드 고르기 ${P.step + 1} / 3`) + `<div class="off3">${P.off.map(i => `<button type="button" data-pk="${i}" aria-label="${esc(C[i].nm)} 고르기">${own(i, 1)}</button>`).join('')}</div>` : cap('고른 카드')) + (P.got.length ? me(P.got) : ''); }
    else if (r === 1) { P.rr = P.rr || shuf([2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14]).slice(0, 2); h = `<div class="rol">${P.rr.map(q => `<div>${X.rico(q)}${esc(X.RN[q])}</div>`).join('')}</div>`; }
    else if (r === 5) { const z = P.z || (P.z = shuf([...P.me, ...P.fo])), s = T.fresh([]); z.slice(0, 9).forEach((i, p) => { s.b[p] = { c: CC(i), o: [1, 2, 1, 2, 1, 2, 2, 1, 2][p] }; }); S.s = s; S.res = null; h = `<div class="tbl">${board(false)}</div>` + cap('5 : 5로 비기면, 파란 5장이 다음 판의 내 덱이 돼요.') + me([...s.b.filter(c => c.o === 1).map(c => c.c.id), z[9]]); }
    $('.M').innerHTML = `<h2>${esc(X.RN[r])}</h2><p class="why">${D[0]}</p>${h}`; const nx = ALL[ALL.indexOf(S.k) + 1]; menu();
    $('.R').innerHTML = `<h3>이렇게 대비해요</h3><p>${TIP[r]}</p>${D[1] ? `<button type="button" class="bt" data-pre="${r}">${D[1]}</button>` : ''}${r === 15 && P.step === 3 ? '<button type="button" class="bt" data-pre="15">처음부터 다시 고르기</button>' : ''}<button type="button" class="bt ${D[1] || r === 15 ? 'g' : ''}" data-k="${nx || 'play'}">${nx ? '다음 규칙 · ' + esc(nm(nx)) : '연습 대결 하기'}</button>${who(r)}`;
  }
  function preDo(r) { const P = S.P; if (r === 3) P.op3 = null; if (r === 7) P.rd = null; if (r === 1) P.rr = null; if (r === 15) { P.step = 0; P.got = []; P.off = null; } if (r === 14) { const a = ri(5), b = ri(5);[P.me[a], P.fo[b]] = [P.fo[b], P.me[a]]; P.sw = [a, b]; } draw(); }

  /* ── 연습 대결 ── */
  function start() {
    const n = N[S.n], R = n.ru.map(r => { while (r === 1) { r = 2 + ri(13); if (r === 7) r = 1; } return r; }); if (S.d === 4 && X.deckOwn().length < 5) S.d = 0;
    const me = S.d < 4 ? deck(S.d) : X.deckOwn().map(c => c.id), fo = foeD(n); let sw = null; if (R.includes(14)) { const a = ri(5), b = ri(5); sw = [fo[b], me[a]];[me[a], fo[b]] = sw; }
    S.g = { R: [...new Set(R)], me, fo, t: 1 + ri(2), open: R.includes(2) ? fo.slice() : R.includes(3) ? shuf(fo).slice(0, 3) : [], sw, log: [], end: 0 }; S.s = T.fresh(S.g.R); turn();
  }
  function turn() {
    const g = S.g; if (!T.empt(S.s).length) return fin(); g.f = g.R.includes(9) ? ri((g.t === 1 ? g.me : g.fo).length) : null;
    if (g.t === 1) { S.sel = g.R.includes(8) ? 0 : g.f != null ? g.f : Math.min(S.sel, g.me.length - 1); return; }
    tm = setTimeout(() => { if (S.g !== g || !el) return; const m = T.pick(S.s, 2, g.fo.map(CC), null, 1, rnd, g.f), i = g.fo[m.i]; lay(m.p, i, 2); g.fo.splice(m.i, 1); const q = g.open.indexOf(i); if (q >= 0) g.open.splice(q, 1); g.t = 1; turn(); draw(); }, 900);
  }
  function lay(p, i, o) { S.pre = T.copy(S.s); const fl = T.place(S.s, p, CC(i), o); S.res = { p, fl }; S.g.log.unshift([o, i, fl]); S.g.msg = ''; }
  function mine(p) { const g = S.g; if (g.t !== 1 || g.end || S.s.b[p]) return; const i = g.me[S.sel]; lay(p, i, 1); g.me.splice(S.sel, 1); S.sel = 0; g.t = 2; turn(); draw(); }
  function fin() {
    const g = S.g, [a, b] = T.score(S.s, g.me, g.fo);
    if (a === b && g.R.includes(5) && (g.sd = (g.sd || 0) + 1) <= 5) { const A = S.s.b.filter(c => c.o === 1).map(c => c.c.id).concat(g.me), Z = S.s.b.filter(c => c.o === 2).map(c => c.c.id).concat(g.fo); g.me = A; g.fo = Z; g.open = Z.slice(); S.s = T.fresh(g.R); S.res = null; g.log = []; g.msg = '비겨서 연장전을 시작해요.'; turn(); return; }
    g.end = a > b ? 1 : a < b ? 2 : 3;
  }
  function play() {
    const g = S.g, [a, b] = T.score(S.s, g.me, g.fo), op = g.open.slice(), my = g.t === 1 && !g.end, l = g.log[0], J = (i, a, b) => `「${esc(C[i].nm)}」${X.josa(C[i].nm, a, b)}`, od = X.deckOwn().length;
    $('.M').innerHTML = `<div class="sc"><span style="flex:${a}">나 ${a}</span><span style="flex:${b}">${b} 상대</span></div><div class="hand f">${g.fo.map(i => { const q = op.indexOf(i); if (q >= 0) { op.splice(q, 1); return own(i, 2); } return '<span class="bk"></span>'; }).join('')}</div>${board(my)}<div class="hand">${g.me.map((i, q) => hand(i, q, (q === S.sel && my ? 'sel ' : '') + ((g.R.includes(8) && q) || (g.f != null && g.t === 1 && q !== g.f) ? 'no' : ''))).join('')}</div>`;
    $('.R').innerHTML = `<h3 class="${g.end === 1 ? 'yes' : g.end === 2 ? 'non' : ''}" aria-live="polite">${g.end ? ['', '이겼어요!', '졌어요', '비겼어요'][g.end] : my ? '내 차례예요' : '상대 차례예요'}</h3><p>${l ? `${l[0] === 1 ? '내' : '상대'} 카드 ${l[2].length ? `${J(l[1], '으로', '로')} ${l[2].length}장을 뒤집었어요.` : `「${esc(C[l[1]].nm)}」. 뒤집은 카드는 없어요.`}` : g.msg || (g.sw ? `시작 전에 ${J(g.sw[1], '을', '를')} 주고 ${J(g.sw[0], '을', '를')} 받았어요.` : '카드를 고르고 빈칸을 눌러 보세요.')}</p><div class="lab">상대</div><select data-sn aria-label="상대 고르기">${Object.values(N).sort((a, b) => a.lv - b.lv || a.fee - b.fee).map(z => `<option value="${z.id}" ${z.id === S.n ? 'selected' : ''}>${esc(z.nm)} · ${esc(z.z)}</option>`).join('')}</select><div class="zrs">${g.R.map(r => `<span>${X.rico(r)}${esc(X.RN[r])}</span>`).join('') || '<span>규칙 없음</span>'}</div><div class="lab">내 덱</div><select data-sd aria-label="덱 고르기">${DN.map((d, i) => `<option value="${i}" ${i === S.d ? 'selected' : ''}>${d}</option>`).join('')}<option value="4" ${S.d === 4 ? 'selected' : ''} ${od < 5 ? 'disabled' : ''}>내가 가진 카드로${od < 5 ? ' (5장부터)' : ''}</option></select><button type="button" class="bt ${g.end ? '' : 'g'}" data-new>새로 시작하기</button><p class="nt2">상대가 두는 방식은 연습용이라 실제와 달라요. 그날의 유행 규칙은 넣지 않았어요.</p>`;
  }

  /* ---------- 손 · 틀 ---------- */
  function go(k) { S.k = k; S.hint = null; load(); show(); const y = el.querySelector('.sheet').getBoundingClientRect().top; if (y < 0 || X.mob()) el.querySelector('.sheet').scrollIntoView({ block: 'start' }); }
  function show() { const L = $('.L'), o = L.querySelector('.on'); if (o && L.scrollWidth > L.clientWidth) L.scrollLeft = o.offsetLeft - (L.clientWidth - o.offsetWidth) / 2; }
  function onClick(e) {
    const b = e.target.closest('[data-k],[data-p],[data-h],[data-re],[data-hint],[data-pk],[data-pre],[data-new],[data-vs]'); if (!b || !el.contains(b)) return; const d = b.dataset;
    if (d.k) go(d.k); else if (d.p) putAt(+d.p); else if (d.h) { if (b.classList.contains('no') || (S.res && !S.g) || (S.g && (S.g.end || S.g.t !== 1))) return; S.sel = +d.h; el.querySelectorAll('.hand [data-h]').forEach(x => x.classList.toggle('sel', x === b)); }
    else if (d.vs) { S.n = +d.vs; go('play'); } else if (b.hasAttribute('data-re')) { S.hint = null; load(); } else if (b.hasAttribute('data-hint')) { const l = les(); load(); S.sel = l.ans[0]; S.hint = l.ans[1]; draw(); }
    else if (d.pk) { S.P.got.push(+d.pk); S.P.step++; S.P.off = null; draw(); } else if (d.pre) preDo(+d.pre); else if (b.hasAttribute('data-new')) load();
  }
  function onKey(e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.h) { e.preventDefault(); e.target.click(); } }
  function onChange(e) { if (e.target.matches('[data-sn]')) { S.n = +e.target.value; load(); } else if (e.target.matches('[data-sd]')) { S.d = +e.target.value; load(); } }
  function mount(e, x, o) {
    unmount(); X = x; N = x.N; C = x.C; esc = x.esc; css(); const w = document.createElement('div'); e.innerHTML = ''; e.appendChild(w); el = w; w.innerHTML = '<div class="zem">연습판 불러오는 중…</div>';
    (LP = LP || fetch('./data/card/lessons.json?v=' + x.VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(j => { LS = j; }).catch(er => { LP = null; throw er; })).then(() => {
      if (el !== w) return;
      w.innerHTML = `<div class="sheet"><div class="L"></div><div class="M"></div><div class="R"></div></div><div class="llow"><div><h2>덱에 넣는 규칙</h2><p>5장으로 짜고, 같은 카드는 한 장만 넣어요.</p><div class="lim"><i>★★★★★</i><b>1장까지</b><i>★★★★</i><b>★5와 합쳐 2장까지</b><i>★★★</i><b>★3 이하는 몇 장이든</b></div></div><div><h2>쉽게 모으는 추천 덱</h2><p>숫자는 모의 대결로 계산한 승률이고 추정값이에요. 실제 게임에서는 다를 수 있어요.</p>${X.J.decks.map((d, i) => `<div class="dk"><h3>${DN[i]}<span>${DH[i]}</span></h3><div class="cs">${d.ids.map(q => X.card(C[q])).join('')}</div><div class="r"><b>${d.rate}%</b>추정 · 상대 ${d.foes}명 기준</div></div>`).join('')}</div></div>`;
      w.addEventListener('click', onClick); w.addEventListener('keydown', onKey); w.addEventListener('change', onChange);
      if (o && N[o.vs]) { S.n = o.vs; S.k = 'play'; } load(); show();
    }).catch(() => { if (el === w) w.innerHTML = '<div class="zem"><b>연습판을 못 불러왔어요</b><button type="button" class="zre" data-retry>다시 시도</button></div>'; });
  }
  function unmount() { clearTimeout(tm); S.g = null; el = null; }

  function css() {
    if (document.getElementById('jttl-css')) return; const st = document.createElement('style'); st.id = 'jttl-css'; st.textContent = `
.jtt .sheet{background:var(--pp);display:grid;grid-template-columns:236px minmax(0,1fr) 316px;box-shadow:0 1px 0 var(--ppl),0 18px 40px -26px #1c223077;scroll-margin-top:70px}
.jtt .L{padding:28px 0 28px 26px;border-right:1px solid var(--ppl);min-width:0}.jtt .L h4{margin:20px 0 6px;font-size:13.5px;font-weight:500;color:var(--sub)}.jtt .L h4:first-child{margin-top:0}
.jtt .L button{display:flex;align-items:center;gap:11px;width:100%;height:36px;line-height:36px;box-sizing:border-box;padding-top:1px;font-size:15.5px;white-space:nowrap;position:relative}.jtt .L .zri{color:var(--sub)}.jtt .L button.on,.jtt .L button.on .zri{color:var(--met)}.jtt .L button.on{font-weight:700}.jtt .L button.on::after{content:"";position:absolute;right:-1px;top:0;bottom:0;width:4px;background:var(--met)}
.jtt .L button.ok::before{content:"";position:absolute;right:9px;top:50%;width:22px;height:22px;margin-top:-11px;background:var(--met);-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M5.8 10.1 8.7 13 14.2 7' fill='none' stroke='%23000' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/100% 100% no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M5.8 10.1 8.7 13 14.2 7' fill='none' stroke='%23000' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/100% 100% no-repeat}
.jtt .M{padding:28px 34px 34px;min-width:0}.jtt .M h2{font-size:42px;line-height:52px;font-weight:700;letter-spacing:-.04em}.jtt .M .why{margin:4px 0 0;font-size:17.5px;line-height:27px}.jtt .M .ask{margin:8px 0 0;color:var(--met);font-size:17px;font-weight:600}.jtt .M .cap{text-align:center;margin:18px 0 0;color:var(--sub)}
.jtt .tbl{margin-top:24px}.jtt .bdg{position:relative;display:grid;grid-template-columns:repeat(3,var(--c));gap:6px;padding:6px;background:var(--grid);--c:136px;width:max-content;margin:0 auto}
.jtt .cl{width:var(--c);aspect-ratio:156/192;background:var(--cell);display:block}.jtt .cl:disabled{opacity:1}.jtt .cl.can:hover,.jtt .cl.hint{box-shadow:inset 0 0 0 3px var(--me);background:color-mix(in srgb,var(--me) 16%,var(--cell))}
.jtt .own{position:relative;display:block;width:var(--c);aspect-ratio:156/192;overflow:hidden;flex:none}.jtt .own .zc{--w:100%;border-radius:0}.jtt .own .zc::before{display:none}.jtt .own.o1{background:linear-gradient(#7fa3ee,#2458c6)}.jtt .own.o2{background:linear-gradient(#f19a8d,#d0402f)}.jtt .own::after{content:"";position:absolute;inset:0;box-shadow:inset 0 0 0 4px #d0402f}.jtt .own.o1::after{box-shadow:inset 0 0 0 4px #2458c6}
.jtt .pm{position:absolute;right:7px;top:7px;font-style:normal;height:22px;line-height:22px;padding:0 6px;background:#fff;color:#1c2230;font-weight:700;font-size:14px;z-index:2;white-space:nowrap}
.jtt .own.fl{animation:jttF .55s}@keyframes jttF{0%{transform:perspective(700px) rotateY(180deg)}100%{transform:perspective(700px)}}.jtt .own.nw{animation:jttN .28s cubic-bezier(.2,.9,.3,1)}@keyframes jttN{from{transform:translateY(-10px) scale(1.06)}to{transform:none}}
.jtt .eq{position:absolute;transform:translate(-50%,-50%);z-index:3;height:30px;line-height:30px;padding:0 9px;background:#fff;color:#1c2230;font-size:17px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap;box-shadow:0 0 0 2px #2458c6,0 3px 8px #0004;border-radius:3px;animation:jttE .3s .3s both}@keyframes jttE{from{opacity:0}to{opacity:1}}.jtt .eq i{font-style:normal;color:#2458c6}.jtt .eq em{font-style:normal;color:#d0402f}
.jtt .hand{display:flex;align-items:flex-start;justify-content:center;gap:10px;margin-top:22px;min-height:128px}.jtt .hand .own{--c:104px;transition:transform .16s,box-shadow .16s}.jtt .hand [data-h]{cursor:pointer}.jtt .hand .own.sel{transform:translateY(-8px);box-shadow:0 10px 16px -8px #0007;outline:3px solid var(--ink);outline-offset:2px}.jtt .hand .own.no{opacity:.4;cursor:default}.jtt .hand.f{margin:14px 0 18px;min-height:0}.jtt .hand.f .own,.jtt .hand.f .bk{--c:64px}
.jtt .bk{display:block;flex:none;width:var(--c);aspect-ratio:156/192;background:repeating-linear-gradient(45deg,#d0402f 0 6px,#bb3626 6px 12px);box-shadow:inset 0 0 0 4px #fff,inset 0 0 0 5px #d0402f}
.jtt .off3{display:flex;gap:16px;justify-content:center;margin-top:14px}.jtt .off3 .own{--c:136px;transition:transform .16s}.jtt .off3 button:hover .own{transform:translateY(-4px)}
.jtt .rol{display:flex;gap:44px;justify-content:center;padding:70px 0}.jtt .rol div{text-align:center;font-size:24px;font-weight:700;white-space:nowrap}.jtt .rol .zri{width:96px;height:96px;stroke-width:1.1;color:var(--met);display:block;margin:0 auto 12px}
.jtt .R{padding:28px 28px 28px 26px;border-left:1px solid var(--ppl);display:flex;flex-direction:column;min-width:0}.jtt .R h3{margin:0 0 8px;font-size:22px;line-height:29px;font-weight:700;letter-spacing:-.02em}.jtt .R p{margin:0 0 14px}.jtt .R .st{display:grid;grid-template-columns:26px 1fr;gap:0 8px;padding:10px 0;border-top:1px solid var(--ppl)}.jtt .R .st b{font-size:20px;line-height:22px;font-weight:400;color:var(--met)}
.jtt .bt{height:45px;line-height:45px;padding-top:1px;box-sizing:border-box;width:100%;font-weight:600;white-space:nowrap;background:var(--me);color:#fff;margin-top:8px;text-align:center}.jtt .bt[data-hint]{padding-top:.5px}@media(min-resolution:1.9dppx){.jtt .bt.bt{padding-top:0}}.jtt .bt.g{background:none;box-shadow:inset 0 0 0 1.5px var(--ink);color:var(--ink)}
.jtt .wh{margin-top:auto;padding-top:26px}.jtt .wh h4{margin:0 0 6px;font-size:16px;font-weight:600}.jtt .wh button{display:flex;justify-content:space-between;gap:10px;width:100%;padding:9px 0;border-top:1px solid var(--ppl);white-space:nowrap;font-size:14.5px}.jtt .wh b{font-weight:600}.jtt .wh span{color:var(--sub);overflow:hidden;text-overflow:ellipsis}.jtt .wh button:hover b{color:var(--met)}
.jtt .yes{color:var(--met)}.jtt .non{color:var(--fot)}
.jtt .sc{display:flex;height:40px;margin:0 auto 16px;width:436px;max-width:100%;font-weight:700;font-size:20px;line-height:40px;font-variant-numeric:tabular-nums;color:#fff}.jtt .sc span{padding:0 14px;white-space:nowrap}.jtt .sc span:first-child{background:#2458c6}.jtt .sc span:last-child{background:#d0402f;text-align:right}
.jtt .R select{font:inherit;font-size:16px;width:100%;height:42px;border:1.5px solid var(--ink);background:var(--pap);color:inherit;padding:0 10px;border-radius:0}.jtt .lab{font-size:13.5px;color:var(--sub);margin:12px 0 5px}.jtt .R .zrs{margin:12px 0 2px}.jtt .R .nt2{margin:14px 0 0;color:var(--sub);font-size:13.5px}
.jtt .llow{display:grid;grid-template-columns:330px minmax(0,1fr);gap:56px;margin-top:46px}.jtt .llow h2{margin:0 0 4px;font-size:24px;line-height:32px;font-weight:700;letter-spacing:-.02em}.jtt .llow p{margin:0 0 16px;color:var(--sub)}
.jtt .lim{display:grid;grid-template-columns:86px 1fr;gap:12px 14px;align-items:center;font-size:16px}.jtt .lim i{font-style:normal;color:#b37a12;font-size:18px;letter-spacing:-.04em;white-space:nowrap}.jtt .lim b{font-weight:600;white-space:nowrap}
.jtt .dk{display:grid;grid-template-columns:minmax(0,1fr) auto 150px;gap:0 24px;align-items:center;padding:12px 0;border-top:1px solid var(--ln)}.jtt .dk h3{font-size:18px;line-height:24px;font-weight:600;white-space:nowrap}.jtt .dk h3 span{display:block;color:var(--sub);font-size:13px;font-weight:400;line-height:18px;white-space:normal;margin-top:3px}.jtt .dk .cs{display:flex;gap:6px}.jtt .dk .zc{--w:74px}.jtt .dk .r{text-align:right;color:var(--sub);font-size:13px;white-space:nowrap}.jtt .dk .r b{display:block;font-size:28px;line-height:34px;font-weight:400;color:var(--ink);font-variant-numeric:tabular-nums}
@media(max-width:1240px){.jtt .sheet{grid-template-columns:200px minmax(0,1fr)}.jtt .R{grid-column:1/3;border-left:0;border-top:1px solid var(--ppl)}.jtt .llow{grid-template-columns:minmax(0,1fr);gap:34px}}
@media(max-width:760px){.jtt .sheet{grid-template-columns:minmax(0,1fr);margin:0 -16px}.jtt .L{padding:8px 10px;border:0;border-bottom:1px solid var(--ppl);display:flex;overflow-x:auto;gap:4px;scrollbar-width:none}.jtt .L h4{display:none}.jtt .L button{width:auto;flex:none;padding:.5px 9px 0;gap:6px;font-size:14px;height:40px;line-height:40px}.jtt .L button.on::after{left:8px;right:8px;top:auto;bottom:0;width:auto;height:3px}.jtt .L button.ok::before{position:static;order:9;flex:none;width:18px;height:18px;margin:0 -3px 0 -4px}.jtt .L .zri{width:20px;height:20px}
.jtt .M{padding:18px 14px}.jtt .M h2{font-size:30px;line-height:38px}.jtt .M .why{font-size:15.5px;line-height:23px}.jtt .M .ask{font-size:15.5px}.jtt .bdg{--c:100px}.jtt .hand{gap:6px;min-height:86px}.jtt .hand .own{--c:66px}.jtt .hand.l .own{--c:92px}.jtt .hand.f .own,.jtt .hand.f .bk{--c:46px}.jtt .eq{font-size:14px;height:26px;line-height:26px;padding:0 6px}.jtt .R{grid-column:auto;padding:18px 16px}.jtt .tbl{margin-top:16px}.jtt .off3{gap:8px}.jtt .off3 .own{--c:104px}.jtt .rol{gap:26px;padding:40px 0}.jtt .rol div{font-size:20px}
.jtt .llow{margin-top:34px}.jtt .dk{grid-template-columns:minmax(0,1fr) auto;gap:8px 10px}.jtt .dk .cs{grid-row:2;grid-column:1/3}.jtt .dk .cs .zc{--w:auto;flex:1 1 0;min-width:0}}
@media(max-width:350px){.jtt .bdg{--c:86px}}
@media(prefers-color-scheme:dark){.jtt .lim i{color:#e0a548}}
`; document.head.appendChild(st);
  }
  window.JamBookCardLearn = { mount, unmount, _S: S, _T: T };
})();
